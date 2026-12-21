import {JSDOM} from 'jsdom';
import {describe, expect, it} from 'vitest';
import {createDefaultCharacter, createDefaultProject} from '../data/genreTemplates';
import {buildStandaloneGameHtml} from './gameExporter';
import {computeCspSha256Source} from './exportSecurity';

const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

describe('exportRuntime real DOM + script execution (JSDOM)', () => {
  it('executes exported Single-File HTML runtime end-to-end with XSS payloads, choices, long dialogue, and broken asset error fallbacks', () => {
    const project = createDefaultProject('tr');
    project.mainMenu.gameTitle = '</script><img src=x onerror="window.__xss=1">TaleBound Test';
    project.mainMenu.gameSubtitle = '<svg onload="window.__xss=2">Alt Başlık</svg>';
    project.mainMenu.backgroundAssetId = 'asset_broken_bg';
    project.mainMenu.creditsAuthorText = '<script>window.__xss=3</script>Yazar';
    project.theme.fontFamily = 'Lora; background:url(https://evil.test)';
    project.theme.accentColor = '#ff0; background:url(https://evil.test)';

    const scene1 = project.scenes[0];
    scene1.id = 'scene_1';
    scene1.title = 'Sahne <img src=x onerror="window.__xss=4">';
    scene1.speakerName = '<script>window.__xss=5</script>Kahraman';
    scene1.dialogueText = `${'<img src=x onerror="window.__xss=6">'} ` + 'Uzun diyalog metni. '.repeat(25);
    scene1.backgroundAssetId = 'asset_broken_bg';
    scene1.musicMode = 'custom';
    scene1.musicAssetId = 'asset_broken_bgm';
    scene1.characters = [
      {
        ...createDefaultCharacter(1, 'tr'),
        name: '<svg onload="window.__xss=7">Karakter</svg>',
        assetId: 'asset_broken_char',
      },
    ];
    scene1.choices = [
      {
        id: 'choice_1',
        label: 'Devam Et <img src=x onerror="window.__xss=8">',
        targetSceneId: 'scene_2',
      },
    ];

    const scene2 = {
      ...project.scenes[0],
      id: 'scene_2',
      title: 'İkinci Sahne',
      speakerName: 'Anlatıcı',
      dialogueText: 'Son sahneye ulaşıldı.',
      backgroundAssetId: 'asset_valid_bg',
      musicMode: 'continue' as const,
      musicAssetId: null,
      characters: [],
      choices: [],
      nextSceneId: null,
    };
    project.scenes = [scene1, scene2];

    const html = buildStandaloneGameHtml(project, {
      asset_broken_bg: {url: 'assets/nonexistent_bg.png', pixelArt: false},
      asset_broken_char: {url: 'assets/nonexistent_char.png', pixelArt: false},
      asset_broken_bgm: {url: 'assets/nonexistent_bgm.mp3', pixelArt: false},
      asset_valid_bg: {url: VALID_PNG_DATA_URL, pixelArt: false},
    });

    const runtimeErrors: Error[] = [];
    const dom = new JSDOM(html, {
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      url: 'https://talebound.local/index.html',
      beforeParse(win: Window & Record<string, unknown>) {
        win.__xss = 0;
        const proto = (win.HTMLMediaElement as {prototype?: {pause?: () => void; play?: () => Promise<void>}})
          ?.prototype;
        if (proto) {
          proto.pause = () => {};
          proto.play = () => Promise.resolve();
        }
        win.addEventListener('error', (ev: ErrorEvent) => {
          if (ev.error instanceof Error) {
            runtimeErrors.push(ev.error);
          }
        });
      },
    });

    const doc = dom.window.document;
    const win = dom.window as unknown as {
      __xss?: number;
      Event: typeof Event;
    };

    try {
      expect(runtimeErrors).toEqual([]);
      expect(win.__xss).toBe(0);

      // Verify CSP SHA-256 hashes match exact inline style and runtime script text in DOM
      const cspContent =
        doc.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') ?? '';
      expect(cspContent).not.toContain("'unsafe-inline'");
      expect(cspContent).not.toContain("'unsafe-eval'");
      const styleText = doc.querySelector('style')?.textContent ?? '';
      const runtimeScriptEl = Array.from(doc.querySelectorAll('script')).find(
        (s: HTMLScriptElement) => s.getAttribute('type') !== 'application/json',
      );
      expect(cspContent).toContain(computeCspSha256Source(styleText));
      expect(cspContent).toContain(computeCspSha256Source(runtimeScriptEl?.textContent ?? ''));

      // Boot renders engine-intro splash with TaleBound logo/fallback and no developer credit text; click to skip into Main Menu
      const introEl = doc.querySelector('.tb-intro-screen') as HTMLElement | null;
      expect(introEl).not.toBeNull();
      expect(introEl?.textContent).toContain('TaleBound');
      expect(introEl?.textContent).not.toContain('Developer:');
      expect(introEl?.textContent).not.toContain('Arif Kılıç');
      expect(introEl?.textContent).not.toContain('Google AI Studio');
      expect(html).not.toContain('Developer: Arif Kılıç');
      expect(html).not.toContain('Google AI Studio');
      introEl?.click();

      // Main Menu renders with escaped text (zero injected DOM elements)
      const stage = doc.getElementById('stage');
      expect(stage).not.toBeNull();
      expect(doc.querySelector('.menu-title')?.textContent).toContain('TaleBound Test');
      expect(doc.querySelectorAll('script')).toHaveLength(2); // only talebound-data + runtime script
      expect(doc.querySelectorAll('img[src="x"]')).toHaveLength(0);
      expect(doc.querySelectorAll('svg[onload]')).toHaveLength(0);

      // Open Settings & Credits screens on Main Menu cleanly and return
      const secondaryBtns = Array.from(doc.querySelectorAll('.menu-secondary-btn')) as HTMLButtonElement[];
      expect(secondaryBtns).toHaveLength(2);
      secondaryBtns[0].click(); // Settings
      expect(doc.querySelector('.panel-card')).not.toBeNull();
      (doc.querySelector('.panel-head .nav-btn') as HTMLButtonElement)?.click();
      expect(doc.querySelector('.menu-title')).not.toBeNull();

      const secondaryBtns2 = Array.from(doc.querySelectorAll('.menu-secondary-btn')) as HTMLButtonElement[];
      secondaryBtns2[1].click(); // Credits
      expect(doc.querySelector('.panel-card')?.textContent).toContain('<script>window.__xss=3</script>');
      (doc.querySelector('.panel-head .nav-btn') as HTMLButtonElement)?.click();

      // Trigger broken BGM audio error safely
      const bgmEl = doc.getElementById('bgm');
      expect(bgmEl).not.toBeNull();
      bgmEl?.dispatchEvent(new win.Event('error'));

      // Trigger broken menu background image error fallback safely
      const menuImg = doc.querySelector('img.bg-layer') as HTMLImageElement | null;
      expect(menuImg).not.toBeNull();
      menuImg?.dispatchEvent(new win.Event('error'));
      expect(doc.querySelector('img.bg-layer')).toBeNull();
      expect(doc.querySelector('.bg-layer')).not.toBeNull();

      // Start the game -> enters Scene 1
      const startBtn = doc.querySelector('.start-btn') as HTMLButtonElement | null;
      expect(startBtn).not.toBeNull();
      startBtn?.click();

      // Scene 1 renders broken background & broken character; simulate decode errors on both
      const sceneBgImg = doc.querySelector('img.bg-layer') as HTMLImageElement | null;
      sceneBgImg?.dispatchEvent(new win.Event('error'));
      expect(doc.querySelector('img.bg-layer')).toBeNull();
      expect(doc.querySelector('.bg-layer')).not.toBeNull();

      const charImg = doc.querySelector('img.char-sprite') as HTMLImageElement | null;
      expect(charImg).not.toBeNull();
      charImg?.dispatchEvent(new win.Event('error'));
      expect(doc.querySelector('img.char-sprite')).toBeNull();
      expect(doc.querySelector('.char-node svg')).not.toBeNull();

      // Click dialogue box to skip typewriter animation and show choices
      const dialogueBox = doc.querySelector('.dialogue-box') as HTMLElement | null;
      expect(dialogueBox).not.toBeNull();
      dialogueBox?.click();

      const choiceBtn = doc.querySelector('.choice-btn') as HTMLButtonElement | null;
      expect(choiceBtn).not.toBeNull();
      expect(choiceBtn?.textContent).toContain('Devam Et <img src=x onerror="window.__xss=8">');

      // Pick choice -> navigates to Scene 2
      choiceBtn?.click();
      expect(doc.querySelector('.speaker')?.textContent).toBe('Anlatıcı');

      // Advance dialogue to complete typewriter -> then click Continue to reach Ending screen
      (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
      (doc.querySelector('.dialogue-box') as HTMLElement)?.click();

      const endingHeading = doc.querySelector('h2.menu-title');
      expect(endingHeading?.textContent).toBe('Hikâye Tamamlandı');

      // Click Replay from Start and verify clean transition back to Scene 1
      const replayBtn = doc.querySelector('.start-btn') as HTMLButtonElement | null;
      expect(replayBtn?.textContent).toBe('Baştan Oyna');
      replayBtn?.click();
      expect(doc.querySelector('.speaker')?.textContent).toContain('Kahraman');

      // Verify zero XSS execution and zero runtime errors throughout the full game loop
      expect(win.__xss).toBe(0);
      expect(runtimeErrors).toEqual([]);
    } finally {
      dom.window.close();
    }
  });
});
