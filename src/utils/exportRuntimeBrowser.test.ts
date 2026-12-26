import {JSDOM} from 'jsdom';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {createDefaultCharacter, createDefaultProject} from '../data/genreTemplates';
import {fetchEngineIntroLogoBlob} from './export/assetProcessor';
import {buildStandaloneGameHtml} from './gameExporter';
import {computeCspSha256Source} from './exportSecurity';

const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

describe('exportRuntime real DOM + script execution (JSDOM)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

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
    let fakeNow = 10000;
    const dom = new JSDOM(html, {
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      url: 'https://talebound.local/index.html',
      beforeParse(win: Window & Record<string, unknown>) {
        win.__xss = 0;
        const winDate = win.Date as DateConstructor;
        winDate.now = () => fakeNow;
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

      const introEl = doc.querySelector('.tb-intro-screen') as HTMLElement | null;
      expect(introEl).not.toBeNull();
      expect(introEl?.textContent).toContain('TaleBound');
      expect(introEl?.textContent).not.toContain('Developer:');
      expect(introEl?.textContent).not.toContain('Arif Kılıç');
      expect(introEl?.textContent).not.toContain('Google AI Studio');
      expect(html).not.toContain('Developer: Arif Kılıç');
      expect(html).not.toContain('Google AI Studio');
      introEl?.click();

      const stage = doc.getElementById('stage');
      expect(stage).not.toBeNull();
      expect(doc.querySelector('.menu-title')?.textContent).toContain('TaleBound Test');
      expect(doc.querySelectorAll('script')).toHaveLength(2);
      expect(doc.querySelectorAll('img[src="x"]')).toHaveLength(0);
      expect(doc.querySelectorAll('svg[onload]')).toHaveLength(0);

      const secondaryBtns = Array.from(doc.querySelectorAll('.menu-secondary-btn')) as HTMLButtonElement[];
      expect(secondaryBtns).toHaveLength(2);
      secondaryBtns[0].click();
      expect(doc.querySelector('.panel-card')).not.toBeNull();
      (doc.querySelector('.panel-head .nav-btn') as HTMLButtonElement)?.click();
      expect(doc.querySelector('.menu-title')).not.toBeNull();

      const secondaryBtns2 = Array.from(doc.querySelectorAll('.menu-secondary-btn')) as HTMLButtonElement[];
      secondaryBtns2[1].click();
      expect(doc.querySelector('.panel-card')?.textContent).toContain('<script>window.__xss=3</script>');
      (doc.querySelector('.panel-head .nav-btn') as HTMLButtonElement)?.click();

      const bgmEl = doc.getElementById('bgm');
      expect(bgmEl).not.toBeNull();
      bgmEl?.dispatchEvent(new win.Event('error'));

      const menuImg = doc.querySelector('img.bg-layer') as HTMLImageElement | null;
      expect(menuImg).not.toBeNull();
      menuImg?.dispatchEvent(new win.Event('error'));
      expect(doc.querySelector('img.bg-layer')).toBeNull();
      expect(doc.querySelector('.bg-layer')).not.toBeNull();

      const startBtn = doc.querySelector('.start-btn') as HTMLButtonElement | null;
      expect(startBtn).not.toBeNull();
      startBtn?.click();

      const sceneBgImg = doc.querySelector('img.bg-layer') as HTMLImageElement | null;
      sceneBgImg?.dispatchEvent(new win.Event('error'));
      expect(doc.querySelector('img.bg-layer')).toBeNull();
      expect(doc.querySelector('.bg-layer')).not.toBeNull();

      const charImg = doc.querySelector('img.char-sprite') as HTMLImageElement | null;
      expect(charImg).not.toBeNull();
      charImg?.dispatchEvent(new win.Event('error'));
      expect(doc.querySelector('img.char-sprite')).toBeNull();
      expect(doc.querySelector('.char-node svg')).not.toBeNull();

      const dialogueBox = doc.querySelector('.dialogue-box') as HTMLElement | null;
      expect(dialogueBox).not.toBeNull();
      dialogueBox?.click();

      const choiceBtn = doc.querySelector('.choice-btn') as HTMLButtonElement | null;
      expect(choiceBtn).not.toBeNull();
      expect(choiceBtn?.textContent).toContain('Devam Et <img src=x onerror="window.__xss=8">');

      choiceBtn?.click();
      expect(doc.querySelector('.speaker')?.textContent).toBe('Anlatıcı');

      // Click 1 completes typewriter; immediate 0ms double-click must be ignored by anti-skip guard;
      // clicking after 220ms advances cleanly to Ending screen.
      (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
      (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
      expect(doc.querySelector('h2.menu-title')).toBeNull();

      fakeNow += 220;
      (doc.querySelector('.dialogue-box') as HTMLElement)?.click();

      const endingHeading = doc.querySelector('h2.menu-title');
      expect(endingHeading?.textContent).toBe('Hikâye Tamamlandı');

      const replayBtn = doc.querySelector('.start-btn') as HTMLButtonElement | null;
      expect(replayBtn?.textContent).toBe('Baştan Oyna');
      replayBtn?.click();
      expect(doc.querySelector('.speaker')?.textContent).toContain('Kahraman');

      expect(win.__xss).toBe(0);
      expect(runtimeErrors).toEqual([]);
    } finally {
      dom.window.close();
    }
  });

  it('enforces Bugs A/B/C fixes, anti-skip, variable branching, rollback history, dialogue backlog, and save/load persistence', () => {
    const project = createDefaultProject('tr');
    project.mainMenu.gameTitle = 'VN Engine Test';

    const s1 = {
      ...project.scenes[0],
      id: 'scene_1',
      title: 'Gizli Teknik Başlık 1',
      speakerName: '',
      dialogueText: 'İlk anlatıcı satırı burada başlıyor ve uzunca devam ediyor.',
      choices: [
        {
          id: 'blank_choice',
          label: '   ',
          targetSceneId: 'scene_2',
        },
        {
          id: 'key_choice',
          label: 'Anahtarı Al',
          targetSceneId: 'scene_2',
          variableEffects: [{variable: 'has_key', op: 'set' as const, value: true}],
        },
      ],
      nextSceneId: null,
    };

    const s2 = {
      ...project.scenes[0],
      id: 'scene_2',
      title: 'Gizli Teknik Başlık 2',
      speakerName: 'Rehber',
      dialogueText: 'Kapının önündesin.',
      choices: [
        {
          id: 'locked_door',
          label: 'Anahtarla Aç',
          targetSceneId: 'scene_3',
          condition: {variable: 'has_key', operator: 'truthy' as const},
        },
        {
          id: 'walk_away',
          label: 'Uzaklaş',
          targetSceneId: null,
        },
      ],
      nextSceneId: null,
    };

    const s3 = {
      ...project.scenes[0],
      id: 'scene_3',
      title: 'Hazine Odası',
      speakerName: 'Rehber',
      dialogueText: 'Hazine odasına girdin!',
      choices: [],
      nextSceneId: null,
    };

    project.scenes = [s1, s2, s3];
    const html = buildStandaloneGameHtml(project, {});
    const sharedStorage = new Map<string, string>();
    let fakeNow = 50000;

    const createTestDom = () => {
      const dom = new JSDOM(html, {
        runScripts: 'dangerously',
        pretendToBeVisual: true,
        url: 'https://talebound.local/index.html',
        beforeParse(win: Window & Record<string, unknown>) {
          const winDate = win.Date as DateConstructor;
          winDate.now = () => fakeNow;
          const proto = (win.HTMLMediaElement as {prototype?: {pause?: () => void; play?: () => Promise<void>}})
            ?.prototype;
          if (proto) {
            proto.pause = () => {};
            proto.play = () => Promise.resolve();
          }
          Object.defineProperty(win, 'localStorage', {
            configurable: true,
            value: {
              getItem: (k: string) => sharedStorage.get(k) ?? null,
              setItem: (k: string, v: string) => sharedStorage.set(k, String(v)),
              removeItem: (k: string) => sharedStorage.delete(k),
              clear: () => sharedStorage.clear(),
            },
          });
        },
      });
      return dom;
    };

    const dom1 = createTestDom();
    try {
      const doc = dom1.window.document;
      (doc.querySelector('.tb-intro-screen') as HTMLElement)?.click();
      (doc.querySelector('.start-btn') as HTMLElement)?.click();

      // Bug A: zero "1 / 3" or "Sahne 1 / 3" counters anywhere in rendered stage
      const stageEl = doc.getElementById('stage') as HTMLElement;
      expect(doc.querySelector('.counter')).toBeNull();
      expect(stageEl.textContent).not.toMatch(/1\s*\/\s*3/);
      expect(stageEl.textContent).not.toContain('Gizli Teknik Başlık');

      // Narration scene has no fake speaker badge using scene.title
      expect(doc.querySelector('.speaker')).toBeNull();

      // Bug C: dialogue-nav must have disabled "Geri" at scene 0 and NEVER "Ana Menüye Dön"
      const navBtns = Array.from(doc.querySelectorAll('.dialogue-nav button')) as HTMLButtonElement[];
      expect(navBtns.some((b) => b.textContent?.includes('Ana Menüye Dön'))).toBe(false);
      expect(navBtns[0].textContent).toBe('Geri');
      expect(navBtns[0].disabled).toBe(true);

      // Complete typewriter using "Metni Tamamla" -> verify NO "1" ghost choice is rendered!
      const completeBtn = navBtns[navBtns.length - 1];
      expect(completeBtn.textContent).toBe('Metni Tamamla');
      completeBtn.click();

      const choices = Array.from(doc.querySelectorAll('.choice-btn')) as HTMLButtonElement[];
      expect(choices).toHaveLength(1);
      expect(choices[0].textContent).toContain('Anahtarı Al');
      expect(choices.some((c) => c.textContent?.trim() === '1')).toBe(false);

      // Pick "Anahtarı Al" -> sets has_key=true and advances to scene_2
      choices[0].click();
      expect(doc.querySelector('.speaker')?.textContent).toBe('Rehber');

      // Complete typewriter on scene_2 -> both conditional "Anahtarla Aç" and "Uzaklaş" are visible
      (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
      const s2Choices = Array.from(doc.querySelectorAll('.choice-btn')) as HTMLButtonElement[];
      expect(s2Choices.map((b) => b.textContent?.replace(/[→←]/g, '').trim())).toEqual([
        'Anahtarla Aç',
        'Uzaklaş',
      ]);

      // Go Back from scene_2 -> scene_1 rolls back variables (`has_key` cleared)
      const backBtn = doc.querySelector('.dialogue-nav .nav-btn') as HTMLButtonElement;
      expect(backBtn.disabled).toBe(false);
      backBtn.click();
      expect(doc.querySelector('.speaker')).toBeNull();

      // Re-pick "Anahtarı Al" to enter scene_2 and enter scene_3 ("Hazine Odası")
      (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
      (doc.querySelector('.choice-btn') as HTMLButtonElement)?.click();
      (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
      (doc.querySelector('.choice-btn') as HTMLButtonElement)?.click();
      (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
      expect(doc.querySelector('.dialogue-text')?.textContent).toContain('Hazine');

      // Open Dialogue History (Geçmiş) -> shows previous lines & selected choices
      const quickBtns = Array.from(doc.querySelectorAll('.vn-action-btn')) as HTMLButtonElement[];
      const historyBtn = quickBtns.find((b) => b.textContent === 'Geçmiş');
      expect(historyBtn).toBeDefined();
      historyBtn?.click();
      expect(doc.querySelector('.vn-modal-card')?.textContent).toContain('Anahtarı Al');
      expect(doc.querySelector('.vn-modal-card')?.textContent).toContain('Anahtarla Aç');
      (doc.querySelector('.vn-modal-card .panel-head .nav-btn') as HTMLButtonElement)?.click();

      // Verify dialogue-nav has NO Menü button and ONLY ONE top-right HUD Menü button exists
      const navBtnsAfter = Array.from(doc.querySelectorAll('.dialogue-nav button')) as HTMLButtonElement[];
      expect(navBtnsAfter.some((b) => b.textContent?.trim() === 'Menü')).toBe(false);
      const hudMenuBtn = doc.querySelector('[data-hud-menu="1"]') as HTMLButtonElement;
      expect(hudMenuBtn).not.toBeNull();
      expect(hudMenuBtn.textContent).toBe('Menü');
      hudMenuBtn.click();
      expect(doc.querySelector('.vn-modal-card')?.textContent).toContain('Ana Menüye Dön');

      const saveMenuBtn = Array.from(doc.querySelectorAll('.vn-modal-card button')).find(
        (b) => b.textContent === 'Kaydet',
      ) as HTMLButtonElement;
      saveMenuBtn.click();

      const slotSaveBtn = Array.from(doc.querySelectorAll('.vn-slot-card button')).find(
        (b) => b.textContent === 'Kaydet',
      ) as HTMLButtonElement;
      slotSaveBtn.click();

      // Verify origin-isolated talebound_vn_saves_ key was written
      const saveKey = Array.from(sharedStorage.keys()).find((k) =>
        k.startsWith('talebound_vn_saves_'),
      );
      expect(saveKey).toBeDefined();
    } finally {
      dom1.window.close();
    }

    // Boot fresh JSDOM session sharing localStorage -> Load button appears on Main Menu and restores Scene 3!
    const dom2 = createTestDom();
    try {
      const doc2 = dom2.window.document;
      (doc2.querySelector('.tb-intro-screen') as HTMLElement)?.click();
      const loadMenuBtn = doc2.querySelector('.menu-load-btn') as HTMLButtonElement | null;
      expect(loadMenuBtn).not.toBeNull();
      expect(loadMenuBtn?.textContent).toBe('Yükle');
      loadMenuBtn?.click();

      const slotLoadBtn = Array.from(doc2.querySelectorAll('.vn-slot-card button')).find(
        (b) => b.textContent === 'Yükle' && !b.hasAttribute('disabled'),
      ) as HTMLButtonElement;
      expect(slotLoadBtn).toBeDefined();
      slotLoadBtn.click();

      (doc2.querySelector('.dialogue-box') as HTMLElement)?.click();
      expect(doc2.querySelector('.dialogue-text')?.textContent).toContain('Hazine');
    } finally {
      dom2.window.close();
    }
  });

  it('renders embedded TaleBound PNG intro logo image instead of .tb-intro-fallback in exported runtime', async () => {
    const project = createDefaultProject('tr');
    const logoBlob = await fetchEngineIntroLogoBlob();
    expect(logoBlob).not.toBeNull();
    const logoBase64 = Buffer.from(await logoBlob!.arrayBuffer()).toString('base64');
    const logoDataUrl = `data:image/png;base64,${logoBase64}`;
    const html = buildStandaloneGameHtml(project, {}, logoDataUrl);

    const dom = new JSDOM(html, {
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      url: 'https://talebound.local/index.html',
    });

    try {
      const doc = dom.window.document;
      const logoImg = doc.querySelector('.tb-intro-screen img.tb-intro-logo-img') as HTMLImageElement | null;
      expect(logoImg).not.toBeNull();
      expect(logoImg?.getAttribute('src')?.startsWith('data:image/png;base64,')).toBe(true);
      expect(doc.querySelector('.tb-intro-fallback')).toBeNull();
      const styleText = doc.querySelector('style')?.textContent ?? '';
      expect(styleText).not.toContain('mix-blend-mode: lighten');
    } finally {
      dom.window.close();
    }
  });

  it('exports custom menu coordinates without rulers/guides and enforces Continue, Auto-Save, Overwrite Confirm, and JSON Import validation', () => {
    const project = createDefaultProject('tr');
    project.mainMenu.gameTitle = 'Menu & Save Studio';
    project.mainMenu.showContinueButton = true;
    project.mainMenu.showNewGameButton = true;
    project.mainMenu.showLoadButton = true;
    project.mainMenu.showGalleryButton = true;
    project.mainMenu.menuLayout = {
      enabled: true,
      snapToGrid: true,
      gridSizePx: 20,
      showGrid: true,
      showRulers: true,
      showGuides: true,
      elements: [
        {id: 'title', kind: 'title', label: '', anchor: 'top-center', unit: 'percent', x: 0, y: 12, z: 12, widthPct: 60, heightPct: 12, visible: true, locked: false},
        {id: 'play', kind: 'play', label: 'Oyna', anchor: 'top-left', unit: 'px', x: 120, y: 200, z: 30, widthPct: 24, heightPct: 8, visible: true, locked: false},
        {id: 'continue', kind: 'continue', label: '', anchor: 'top-left', unit: 'px', x: 120, y: 290, z: 25, widthPct: 24, heightPct: 8, visible: true, locked: false},
        {id: 'new-game', kind: 'new-game', label: '', anchor: 'top-left', unit: 'px', x: 120, y: 380, z: 20, widthPct: 24, heightPct: 8, visible: true, locked: false},
        {id: 'load', kind: 'load', label: '', anchor: 'top-left', unit: 'px', x: 120, y: 470, z: 18, widthPct: 24, heightPct: 8, visible: true, locked: false},
        {id: 'gallery', kind: 'gallery', label: '', anchor: 'top-left', unit: 'px', x: 120, y: 560, z: 15, widthPct: 24, heightPct: 8, visible: true, locked: false},
        {id: 'custom_cta', kind: 'custom', label: 'Özel Öğe', anchor: 'bottom-right', unit: 'percent', x: 5, y: 6, z: 42, widthPct: 18, heightPct: 7, visible: true, locked: false, action: 'about'},
      ],
    };
    project.scenes = [
      {...project.scenes[0], id: 's1', speakerName: 'Ela', dialogueText: 'İlk sahne.', choices: [{id: 'c1', label: 'İlerle', targetSceneId: 's2'}], nextSceneId: null},
      {...project.scenes[0], id: 's2', speakerName: 'Kerem', dialogueText: 'İkinci sahne.', choices: [], nextSceneId: null},
    ];

    const html = buildStandaloneGameHtml(project, {
      gallery_img_1: {url: VALID_PNG_DATA_URL, pixelArt: false},
    });
    const sharedStorage = new Map<string, string>();
    let confirmCalls = 0;

    const createDom = () =>
      new JSDOM(html, {
        runScripts: 'dangerously',
        pretendToBeVisual: true,
        url: 'https://talebound.local/index.html',
        beforeParse(win: Window & Record<string, unknown>) {
          win.confirm = () => {
            confirmCalls += 1;
            return true;
          };
          const proto = (win.HTMLMediaElement as {prototype?: {pause?: () => void; play?: () => Promise<void>}})?.prototype;
          if (proto) {
            proto.pause = () => {};
            proto.play = () => Promise.resolve();
          }
          Object.defineProperty(win, 'localStorage', {
            configurable: true,
            value: {
              getItem: (k: string) => sharedStorage.get(k) ?? null,
              setItem: (k: string, v: string) => sharedStorage.set(k, String(v)),
              removeItem: (k: string) => sharedStorage.delete(k),
              clear: () => sharedStorage.clear(),
            },
          });
        },
      });

    const dom1 = createDom();
    try {
      const doc = dom1.window.document;
      (doc.querySelector('.tb-intro-screen') as HTMLElement)?.click();

      // Custom menu stage present, NO rulers/grid/guides leaked
      const customStage = doc.querySelector('[data-custom-menu-stage="1"]') as HTMLElement | null;
      expect(customStage).not.toBeNull();
      expect(doc.querySelector('.ruler, [data-editor-ruler], [data-editor-grid]')).toBeNull();
      const customItem = doc.querySelector('[data-menu-item-id="custom_cta"]') as HTMLElement | null;
      expect(customItem?.style.zIndex).toBe('42');

      // Continue must be disabled when there are no saves
      const contBtn = doc.querySelector('[data-menu-item-id="continue"]') as HTMLButtonElement | null;
      expect(contBtn?.disabled).toBe(true);

      // Start game -> choose "İlerle" -> triggers Auto-Save in slot 0
      (doc.querySelector('[data-menu-item-id="play"]') as HTMLButtonElement)?.click();
      (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
      (doc.querySelector('.choice-btn') as HTMLButtonElement)?.click();
      expect(doc.querySelector('.speaker')?.textContent).toBe('Kerem');

      const saveKey = Array.from(sharedStorage.keys()).find((k) => k.startsWith('talebound_vn_saves_'))!;
      const afterAuto = JSON.parse(sharedStorage.get(saveKey)!);
      expect(afterAuto['0']?.autoSave).toBe(true);
      expect(afterAuto['0']?.sceneId).toBe('s2');

      // Manual save to slot 1 via top-right HUD Menü button (dialogue bar has no Menü button)
      expect(
        Array.from(doc.querySelectorAll('.dialogue-nav button')).some((b) => b.textContent === 'Menü'),
      ).toBe(false);
      const menuBtn = doc.querySelector('[data-hud-menu="1"]') as HTMLButtonElement;
      expect(menuBtn).not.toBeNull();
      menuBtn.click();
      const openSave = Array.from(doc.querySelectorAll('.vn-modal-card button')).find((b) => b.textContent === 'Kaydet') as HTMLButtonElement;
      openSave.click();
      const nameInput = doc.querySelector('.vn-save-name-input') as HTMLInputElement;
      nameInput.value = 'Deneme Kaydı';
      nameInput.dispatchEvent(new dom1.window.Event('input'));
      const slot1Card = doc.querySelector('[data-save-slot="1"]') as HTMLElement;
      (Array.from(slot1Card.querySelectorAll('button')).find((b) => b.textContent === 'Kaydet') as HTMLButtonElement).click();

      // Verify overwrite confirmation bar appears without window.confirm
      (doc.querySelector('[data-hud-menu="1"]') as HTMLButtonElement).click();
      (Array.from(doc.querySelectorAll('.vn-modal-card button')).find((b) => b.textContent === 'Kaydet') as HTMLButtonElement).click();
      const slot1Again = doc.querySelector('[data-save-slot="1"]') as HTMLElement;
      (Array.from(slot1Again.querySelectorAll('button')).find((b) => b.textContent === 'Kaydet') as HTMLButtonElement).click();
      expect(doc.querySelector('.vn-overwrite-bar')).not.toBeNull();
      expect(confirmCalls).toBe(0);
      (doc.querySelector('[data-overwrite-confirm="1"]') as HTMLButtonElement).click();
      expect(doc.querySelector('.vn-overwrite-bar')).toBeNull();
    } finally {
      dom1.window.close();
    }

    // Boot fresh session -> Continue is now enabled and New Game does NOT wipe saves
    const dom2 = createDom();
    try {
      const doc2 = dom2.window.document;
      (doc2.querySelector('.tb-intro-screen') as HTMLElement)?.click();
      const contBtn2 = doc2.querySelector('[data-menu-item-id="continue"]') as HTMLButtonElement;
      expect(contBtn2.disabled).toBe(false);

      // Gallery modal renders safe embedded image
      (doc2.querySelector('[data-menu-item-id="gallery"]') as HTMLButtonElement).click();
      expect(doc2.querySelectorAll('.vn-gallery-img').length).toBeGreaterThan(0);
      (doc2.querySelector('.vn-modal-card .panel-head .nav-btn') as HTMLButtonElement).click();

      // Load modal shows Auto-Save slot 0 and manual slot 1 with JSON export button
      (doc2.querySelector('[data-menu-item-id="load"]') as HTMLButtonElement).click();
      expect(doc2.querySelector('[data-save-slot="0"]')).not.toBeNull();
      expect(doc2.querySelector('[data-export-slot="1"]')).not.toBeNull();
      (doc2.querySelector('.vn-modal-card .panel-head .nav-btn') as HTMLButtonElement).click();

      // Clicking New Game starts scene 1 while preserving manual save slot 1
      (doc2.querySelector('[data-menu-item-id="new-game"]') as HTMLButtonElement).click();
      expect(doc2.querySelector('.speaker')?.textContent).toBe('Ela');
      const saveKey = Array.from(sharedStorage.keys()).find((k) => k.startsWith('talebound_vn_saves_'))!;
      const savedAfterNew = JSON.parse(sharedStorage.get(saveKey)!);
      expect(savedAfterNew['1']?.sceneId).toBe('s2');
    } finally {
      dom2.window.close();
    }
  });

  it('uses unique storyUid gameId, recovers saves from IndexedDB when localStorage is empty, and handles full-slot JSON import overwrite confirmation', async () => {
    const project = createDefaultProject('tr');
    project.storyUid = 'story_unique_42';
    project.mainMenu.gameTitle = 'IDB ve İçe Aktar Testi';
    project.mainMenu.showContinueButton = true;
    project.mainMenu.showLoadButton = true;
    project.mainMenu.menuLayout = {
      enabled: true,
      snapToGrid: true,
      gridSizePx: 20,
      showGrid: false,
      showRulers: false,
      showGuides: false,
      elements: [
        {id: 'play', kind: 'play', label: 'Oyna', anchor: 'center', unit: 'percent', x: 0, y: 0, z: 10, widthPct: 26, heightPct: 8, visible: true, locked: false},
        {id: 'continue', kind: 'continue', label: '', anchor: 'center', unit: 'percent', x: 0, y: 12, z: 11, widthPct: 26, heightPct: 8, visible: true, locked: false},
        {id: 'load', kind: 'load', label: '', anchor: 'center', unit: 'percent', x: 0, y: 24, z: 12, widthPct: 26, heightPct: 8, visible: true, locked: false},
      ],
    };
    project.scenes = [
      {...project.scenes[0], id: 's1', speakerName: 'Ela', dialogueText: 'Sahne 1', choices: [], nextSceneId: 's2'},
      {...project.scenes[0], id: 's2', speakerName: 'Kerem', dialogueText: 'Sahne 2', choices: [], nextSceneId: null},
    ];

    const html = buildStandaloneGameHtml(project, {}, VALID_PNG_DATA_URL);
    expect(html).toContain('"gameId":"story_unique_42"');
    expect(html).not.toContain('"gameId":"active-project"');

    // Mock synchronous-async IndexedDB in JSDOM storing mirrored snapshot for s2 in slot 2
    const mirroredSave = JSON.stringify({
      2: {
        slot: 2,
        autoSave: false,
        saveName: 'IDB Yedeği',
        sceneId: 's2',
        sceneIndex: 1,
        activeAudioId: null,
        dialogueCompleted: true,
        history: [],
        dialogueLog: [],
        variables: {},
        speaker: 'Kerem',
        excerpt: 'Sahne 2',
        savedAt: 1735000000000,
      },
    });

    const createIdbMock = (storedJson: string | null) => ({
      open: () => {
        const req: Record<string, unknown> = {
          result: {
            objectStoreNames: {contains: (name: string) => name === 'slots'},
            close: () => {},
            transaction: () => ({
              objectStore: () => ({
                put: () => ({}),
                get: (k: string) => {
                  const getReq: Record<string, unknown> = {
                    result: k === 'all' ? storedJson : null,
                  };
                  queueMicrotask(() => {
                    if (typeof getReq.onsuccess === 'function') (getReq.onsuccess as () => void)();
                  });
                  return getReq;
                },
              }),
              oncomplete: null,
              onerror: null,
            }),
          },
        };
        queueMicrotask(() => {
          if (typeof req.onsuccess === 'function') (req.onsuccess as () => void)();
        });
        return req;
      },
    });

    const dom1 = new JSDOM(html, {
      runScripts: 'dangerously',
      url: 'https://talebound.example/idb-recovery',
      beforeParse(win) {
        Object.defineProperty(win, 'indexedDB', {
          configurable: true,
          value: createIdbMock(mirroredSave),
        });
      },
    });

    try {
      const doc = dom1.window.document;
      await new Promise((r) => setTimeout(r, 15));
      (doc.querySelector('.tb-intro-screen') as HTMLElement)?.click();
      await new Promise((r) => setTimeout(r, 15));

      // Recovered from IndexedDB even though localStorage started empty!
      const contBtn = doc.querySelector('[data-menu-item-id="continue"]') as HTMLButtonElement;
      expect(contBtn).not.toBeNull();
      expect(contBtn.disabled).toBe(false);
      contBtn.click();
      expect(doc.querySelector('.speaker')?.textContent).toBe('Kerem');
    } finally {
      dom1.window.close();
    }

    // Now test full-slot JSON import overwrite prompt
    const dom2 = new JSDOM(html, {
      runScripts: 'dangerously',
      url: 'https://talebound.example/full-slots',
      beforeParse(win) {
        const storage = new Map<string, string>();
        const fullSlots: Record<string, unknown> = {};
        for (let s = 1; s <= 6; s += 1) {
          fullSlots[String(s)] = {
            slot: s,
            autoSave: false,
            sceneId: 's1',
            sceneIndex: 0,
            activeAudioId: null,
            dialogueCompleted: true,
            history: [],
            dialogueLog: [],
            variables: {},
            speaker: 'Ela',
            excerpt: `Slot ${s}`,
            savedAt: 1735000000000 + s,
          };
        }
        // Compute same save key by reading DATA later or pre-seeding via post-script
        Object.defineProperty(win, 'localStorage', {
          value: {
            getItem: (k: string) => storage.get(k) ?? null,
            setItem: (k: string, v: string) => storage.set(k, String(v)),
            removeItem: (k: string) => storage.delete(k),
            clear: () => storage.clear(),
          },
        });
        Object.defineProperty(win, '__seedFullSlots', {
          value: fullSlots,
        });
      },
    });

    try {
      const doc2 = dom2.window.document;
      const dataEl = doc2.getElementById('talebound-data');
      const gameData = JSON.parse(dataEl?.textContent || '{}');
      const saveKey = `talebound_vn_saves_${gameData.gameKey}`;
      dom2.window.localStorage.setItem(
        saveKey,
        JSON.stringify((dom2.window as unknown as {__seedFullSlots: unknown}).__seedFullSlots),
      );

      (doc2.querySelector('.tb-intro-screen') as HTMLElement)?.click();
      (doc2.querySelector('[data-menu-item-id="load"]') as HTMLButtonElement).click();

      const importBtn = doc2.querySelector('[data-import-save-btn="1"]') as HTMLButtonElement;
      const fileInput = doc2.querySelector('input[type="file"]') as HTMLInputElement;
      expect(importBtn).not.toBeNull();
      expect(fileInput).not.toBeNull();

      const validImportEnv = {
        format: 'talebound-vn-save',
        formatVersion: 1,
        gameId: 'story_unique_42',
        gameName: 'IDB ve İçe Aktar Testi',
        gameVersion: '1.0.0',
        savedAt: 1735000100000,
        save: {
          slot: 3,
          autoSave: false,
          saveName: 'İçe Aktarılan',
          gameId: 'story_unique_42',
          sceneId: 's2',
          sceneIndex: 1,
          activeAudioId: null,
          dialogueCompleted: true,
          history: [],
          dialogueLog: [],
          variables: {},
          speaker: 'Kerem',
          excerpt: 'Sahne 2',
          savedAt: 1735000100000,
        },
      };

      const fakeFile = {
        text: async () => JSON.stringify(validImportEnv),
      };
      Object.defineProperty(fileInput, 'files', {
        configurable: true,
        value: [fakeFile],
      });
      fileInput.dispatchEvent(new dom2.window.Event('change'));
      await new Promise((r) => setTimeout(r, 15));

      // Overwrite bar with slot select must appear instead of silently discarding/overwriting
      const slotSelect = doc2.querySelector('[data-overwrite-slot-select="1"]') as HTMLSelectElement;
      expect(slotSelect).not.toBeNull();
      expect(slotSelect.value).toBe('3');
      slotSelect.value = '5';
      slotSelect.dispatchEvent(new dom2.window.Event('change'));

      (doc2.querySelector('[data-overwrite-confirm="1"]') as HTMLButtonElement).click();
      expect(doc2.querySelector('.speaker')?.textContent).toBe('Kerem');

      const updatedSaves = JSON.parse(dom2.window.localStorage.getItem(saveKey) || '{}');
      expect(updatedSaves['5']?.sceneId).toBe('s2');
      expect(updatedSaves['5']?.saveName).toBe('İçe Aktarılan');
    } finally {
      dom2.window.close();
    }
  });

  it('clears stale choiceTaken on Back rewind and sanitizes corrupted localStorage save slots cleanly', () => {
    const project = createDefaultProject('tr');
    project.storyUid = 'story_rewind_sanitization';
    project.mainMenu.gameTitle = 'Geri Alma & Güvenlik';
    project.mainMenu.showContinueButton = true;
    project.mainMenu.showLoadButton = true;
    project.scenes = [
      {
        ...project.scenes[0],
        id: 's1',
        speakerName: 'Ela',
        dialogueText: 'Birinci sahne.',
        choices: [{id: 'c_pick', label: 'Sol Yola Gir', targetSceneId: 's2'}],
        nextSceneId: null,
      },
      {
        ...project.scenes[0],
        id: 's2',
        speakerName: 'Kerem',
        dialogueText: 'İkinci sahne.',
        choices: [],
        nextSceneId: null,
      },
    ];

    const html = buildStandaloneGameHtml(project, {});
    const dom = new JSDOM(html, {
      runScripts: 'dangerously',
      url: 'https://talebound.local/rewind',
      beforeParse(win) {
        const storage = new Map<string, string>();
        Object.defineProperty(win, 'localStorage', {
          configurable: true,
          value: {
            getItem: (k: string) => storage.get(k) ?? null,
            setItem: (k: string, v: string) => storage.set(k, String(v)),
            removeItem: (k: string) => storage.delete(k),
            clear: () => storage.clear(),
          },
        });
      },
    });

    try {
      const doc = dom.window.document;
      const dataEl = doc.getElementById('talebound-data');
      const gameData = JSON.parse(dataEl?.textContent || '{}');
      const saveKey = `talebound_vn_saves_${gameData.gameKey}`;

      // Pre-seed corrupted slots (negative sceneIndex, array slot, polluted __proto__, invalid history)
      dom.window.localStorage.setItem(
        saveKey,
        JSON.stringify({
          1: {
            slot: 1,
            sceneId: 's1',
            sceneIndex: -5,
            variables: {},
          },
          2: ['not-an-object'],
          3: {
            slot: 3,
            sceneId: 's2',
            sceneIndex: 1,
            activeAudioId: 123,
            history: 'corrupt-history',
            dialogueLog: [{id: 'x', sceneId: 's2', speaker: 'Kerem', text: 'Kurtarıldı'}],
            excerpt: 'Kurtarıldı',
            variables: {['__proto__']: 'bad', safeKey: 'ok', fnObj: {nested: true}},
            savedAt: 1735000000000,
          },
        }),
      );

      (doc.querySelector('.tb-intro-screen') as HTMLElement)?.click();
      // Slot 3 should be sanitized and playable, whereas invalid slots 1 & 2 are dropped
      (doc.querySelector('.menu-load-btn') as HTMLButtonElement)?.click();
      const slot1Card = doc.querySelector('[data-save-slot="1"]');
      const slot3Card = doc.querySelector('[data-save-slot="3"]');
      expect(slot1Card?.querySelector('[data-export-slot="1"]')).toBeNull();
      expect(slot3Card?.textContent).toContain('Kurtarıldı');
      expect(slot3Card?.querySelector('[data-export-slot="3"]')).not.toBeNull();
      (doc.querySelector('.vn-modal-card .panel-head .nav-btn') as HTMLButtonElement)?.click();

      // Start fresh game -> choose "Sol Yola Gir" -> Back -> open Geçmiş
      (doc.querySelector('.start-btn') as HTMLButtonElement)?.click();
      (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
      (doc.querySelector('.choice-btn') as HTMLButtonElement)?.click();
      expect(doc.querySelector('.speaker')?.textContent).toBe('Kerem');

      const backBtn = doc.querySelector('.dialogue-nav .nav-btn') as HTMLButtonElement;
      backBtn.click();
      expect(doc.querySelector('.speaker')?.textContent).toBe('Ela');

      const historyBtn = Array.from(doc.querySelectorAll('.vn-action-btn')).find(
        (b) => b.textContent === 'Geçmiş',
      ) as HTMLButtonElement;
      historyBtn.click();
      expect(doc.querySelector('.vn-modal-card')?.textContent).not.toContain('Sol Yola Gir');
    } finally {
      dom.window.close();
    }
  });

  it('merges concurrent save slots across tabs without clobbering (COMPAT-03) and persists audio preferences across reloads (BUG-12)', () => {
    const project = createDefaultProject('tr');
    project.audioSettings = {muted: false, volume: 80};
    const html = buildStandaloneGameHtml(project, {});
    const sharedStorage = new Map<string, string>();
    let fakeNow = 100000;

    const createDom = () =>
      new JSDOM(html, {
        runScripts: 'dangerously',
        pretendToBeVisual: true,
        url: 'https://talebound.local/sync',
        beforeParse(win) {
          (win.Date as DateConstructor).now = () => fakeNow;
          const proto = (win.HTMLMediaElement as {prototype?: {pause?: () => void; play?: () => Promise<void>}})
            ?.prototype;
          if (proto) {
            proto.pause = () => {};
            proto.play = () => Promise.resolve();
          }
          Object.defineProperty(win, 'localStorage', {
            configurable: true,
            value: {
              getItem: (k: string) => sharedStorage.get(k) ?? null,
              setItem: (k: string, v: string) => sharedStorage.set(k, String(v)),
              removeItem: (k: string) => sharedStorage.delete(k),
              clear: () => sharedStorage.clear(),
            },
          });
        },
      });

    const domA = createDom();
    const domB = createDom();
    try {
      const docA = domA.window.document;
      const docB = domB.window.document;

      // Tab A & Tab B both enter gameplay
      (docA.querySelector('.tb-intro-screen') as HTMLElement)?.click();
      (docA.querySelector('.start-btn') as HTMLButtonElement)?.click();
      (docB.querySelector('.tb-intro-screen') as HTMLElement)?.click();
      (docB.querySelector('.start-btn') as HTMLButtonElement)?.click();

      // Tab A saves to Slot 1 via top-right HUD Menü
      fakeNow = 100100;
      const menuBtnA = docA.querySelector('[data-hud-menu="1"]') as HTMLButtonElement;
      expect(menuBtnA).not.toBeNull();
      menuBtnA.click();
      const saveTabBtnA = Array.from(docA.querySelectorAll('.vn-modal-card button')).find(
        (b) => b.textContent === 'Kaydet',
      ) as HTMLButtonElement;
      saveTabBtnA.click();
      (docA.querySelector('[data-save-slot="1"] button') as HTMLButtonElement)?.click();

      // Tab B saves to Slot 2 via top-right HUD Menü (without reloading Slot 1 first in memory) -> Slot 1 must remain!
      fakeNow = 100200;
      const menuBtnB = docB.querySelector('[data-hud-menu="1"]') as HTMLButtonElement;
      expect(menuBtnB).not.toBeNull();
      menuBtnB.click();
      const saveTabBtnB = Array.from(docB.querySelectorAll('.vn-modal-card button')).find(
        (b) => b.textContent === 'Kaydet',
      ) as HTMLButtonElement;
      saveTabBtnB.click();
      (docB.querySelector('[data-save-slot="2"] button') as HTMLButtonElement)?.click();

      const saveKey = Array.from(sharedStorage.keys()).find((k) =>
        k.startsWith('talebound_vn_saves_'),
      )!;
      const savedObj = JSON.parse(sharedStorage.get(saveKey) || '{}');
      expect(savedObj['1']).toBeDefined();
      expect(savedObj['2']).toBeDefined();

      // Toggle Mute via HUD in Tab B and persist Settings volume
      const homeBtnB = Array.from(docB.querySelectorAll('.vn-modal-card button')).find(
        (b) => b.textContent === 'Ana Menüye Dön',
      );
      if (!homeBtnB) {
        (docB.querySelector('[data-hud-menu="1"]') as HTMLButtonElement).click();
      }
      const hudMuteB = docB.querySelector('[data-hud-mute]') as HTMLButtonElement;
      hudMuteB?.click();

      const prefsKey = Array.from(sharedStorage.keys()).find((k) =>
        k.startsWith('talebound_vn_prefs_'),
      )!;
      const prefsAfterMute = JSON.parse(sharedStorage.get(prefsKey) || '{}');
      expect(prefsAfterMute.muted).toBe(true);
    } finally {
      domA.window.close();
      domB.window.close();
    }

    // Boot fresh Tab C: verify muted=true restored from localStorage and adjust volume slider
    const domC = createDom();
    try {
      const docC = domC.window.document;
      (docC.querySelector('.tb-intro-screen') as HTMLElement)?.click();
      const hudMuteC = docC.querySelector('[data-hud-mute]') as HTMLButtonElement;
      expect(hudMuteC?.textContent).toBe('Sesi Aç');

      const settingsBtn = Array.from(docC.querySelectorAll('.tb-menu-btn')).find(
        (b) => b.textContent?.includes('Ayarlar'),
      ) as HTMLButtonElement;
      settingsBtn?.click();
      const volSlider = docC.querySelector('.volume-range') as HTMLInputElement;
      expect(volSlider).not.toBeNull();
      volSlider.value = '35';
      volSlider.dispatchEvent(new domC.window.Event('input', {bubbles: true}));

      const prefsKey = Array.from(sharedStorage.keys()).find((k) =>
        k.startsWith('talebound_vn_prefs_'),
      )!;
      const savedPrefs = JSON.parse(sharedStorage.get(prefsKey) || '{}');
      expect(savedPrefs.volumePct).toBe(35);
      expect(savedPrefs.muted).toBe(false);
    } finally {
      domC.window.close();
    }
  });

  function buildSixSceneExportDom() {
    const project = createDefaultProject('tr');
    project.mainMenu.gameTitle = 'Altı Sahneli Export Test';
    project.scenes = [
      {
        ...project.scenes[0],
        id: 'e1',
        title: 'Sahne 1',
        speakerName: 'Ela',
        dialogueText: 'Birinci exported diyalog metni.',
        choices: [{id: 'blank_e1', label: '   ', targetSceneId: 'e2'}],
        nextSceneId: 'e2',
      },
      {
        ...project.scenes[0],
        id: 'e2',
        title: 'Sahne 2',
        speakerName: 'Kerem',
        dialogueText: 'İkinci exported diyalog metni.',
        choices: [],
        nextSceneId: 'e3',
      },
      {
        ...project.scenes[0],
        id: 'e3',
        title: 'Sahne 3',
        speakerName: '',
        dialogueText: 'Üçüncü anlatıcı satırı.',
        choices: [],
        nextSceneId: 'e4',
      },
      {
        ...project.scenes[0],
        id: 'e4',
        title: 'Sahne 4',
        speakerName: 'Ela',
        dialogueText: 'Dördüncü exported diyalog metni.',
        choices: [{id: 'blank_e4', label: '\t\n', targetSceneId: 'e5'}],
        nextSceneId: 'e5',
      },
      {
        ...project.scenes[0],
        id: 'e5',
        title: 'Sahne 5',
        speakerName: 'Kerem',
        dialogueText: 'Beşinci exported diyalog metni.',
        choices: [],
        nextSceneId: 'e6',
      },
      {
        ...project.scenes[0],
        id: 'e6',
        title: 'Sahne 6',
        speakerName: 'Ela',
        dialogueText: 'Altıncı son diyalog metni.',
        choices: [],
        nextSceneId: null,
      },
    ];
    const html = buildStandaloneGameHtml(project, {});
    let fakeNow = 90000;
    const dom = new JSDOM(html, {
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      url: 'https://talebound.local/six-scenes.html',
      beforeParse(win: Window & Record<string, unknown>) {
        const winDate = win.Date as DateConstructor;
        winDate.now = () => fakeNow;
        const proto = (win.HTMLMediaElement as {prototype?: {pause?: () => void; play?: () => Promise<void>}})
          ?.prototype;
        if (proto) {
          proto.pause = () => {};
          proto.play = () => Promise.resolve();
        }
      },
    });
    const doc = dom.window.document;
    (doc.querySelector('.tb-intro-screen') as HTMLElement)?.click();
    (doc.querySelector('.start-btn') as HTMLElement)?.click();
    return {
      dom,
      doc,
      advanceClock: (ms: number) => {
        fakeNow += ms;
      },
    };
  }

  it('Issue 1 (Export HTML): first click completes dialogue with NO stray "1", rapid/double-click blocked, second click advances', () => {
    const {dom, doc, advanceClock} = buildSixSceneExportDom();
    try {
      const dlgBox = doc.querySelector('.dialogue-box') as HTMLElement;
      dlgBox.dispatchEvent(new dom.window.MouseEvent('click', {bubbles: true, detail: 1}));

      expect(doc.querySelector('.dialogue-text')?.textContent).toContain('Birinci exported diyalog metni.');
      expect(doc.querySelector('.dialogue-box')?.textContent).not.toMatch(/\b1\b/);
      expect(doc.querySelectorAll('.choice-btn')).toHaveLength(0);

      // Double-click and rapid click (< 180ms) must not skip
      dlgBox.dispatchEvent(new dom.window.MouseEvent('click', {bubbles: true, detail: 2}));
      expect(doc.querySelector('.speaker')?.textContent).toBe('Ela');
      advanceClock(100);
      dlgBox.dispatchEvent(new dom.window.MouseEvent('click', {bubbles: true, detail: 1}));
      expect(doc.querySelector('.speaker')?.textContent).toBe('Ela');

      // Second deliberate click (>= 180ms) advances cleanly to Scene 2
      advanceClock(250);
      dlgBox.dispatchEvent(new dom.window.MouseEvent('click', {bubbles: true, detail: 1}));
      expect(doc.querySelector('.speaker')?.textContent).toBe('Kerem');

      // Complete Scene 2 -> zero stray "1"
      (doc.querySelector('.dialogue-box') as HTMLElement).dispatchEvent(
        new dom.window.MouseEvent('click', {bubbles: true, detail: 1}),
      );
      expect(doc.querySelector('.dialogue-text')?.textContent).toContain('İkinci exported diyalog metni.');
      expect(doc.querySelector('.dialogue-box')?.textContent).not.toMatch(/\b1\b/);
    } finally {
      dom.window.close();
    }
  });

  it('Issue 2 (Export HTML): zero dialogue/scene counters ("1 / 6", etc.) across all 6 scenes', () => {
    const {dom, doc, advanceClock} = buildSixSceneExportDom();
    try {
      for (let i = 1; i <= 6; i += 1) {
        const stageText = doc.getElementById('stage')?.textContent ?? '';
        expect(doc.querySelector('.counter')).toBeNull();
        expect(stageText).not.toMatch(/\b\d+\s*\/\s*6\b/);
        expect(stageText).not.toMatch(/Sahne\s*\d+/i);

        (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
        expect(doc.getElementById('stage')?.textContent ?? '').not.toMatch(/\b\d+\s*\/\s*6\b/);

        if (i < 6) {
          advanceClock(250);
          (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
        }
      }
    } finally {
      dom.window.close();
    }
  });

  it('Issue 3 (Export HTML): zero "Ana Menüye Dön" in dialogue bar or playing HUD across all 6 scenes', () => {
    const {dom, doc, advanceClock} = buildSixSceneExportDom();
    try {
      for (let i = 1; i <= 6; i += 1) {
        const navBtns = Array.from(doc.querySelectorAll('.dialogue-nav button')) as HTMLButtonElement[];
        expect(navBtns.some((b) => b.textContent?.includes('Ana Menüye Dön'))).toBe(false);
        expect(doc.getElementById('stage')?.textContent ?? '').not.toContain('Ana Menüye Dön');

        (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
        expect(doc.getElementById('stage')?.textContent ?? '').not.toContain('Ana Menüye Dön');

        if (i < 6) {
          advanceClock(250);
          (doc.querySelector('.dialogue-box') as HTMLElement)?.click();
        }
      }
    } finally {
      dom.window.close();
    }
  });

  it('Top-right HUD Menu button opens System Menu, supports all options/close/resume, and no Menu button exists in dialogue-nav', () => {
    const {dom, doc} = buildSixSceneExportDom();
    try {
      expect(
        Array.from(doc.querySelectorAll('.dialogue-nav button')).some((b) => b.textContent === 'Menü'),
      ).toBe(false);
      const hudMenuBtn = doc.querySelector('[data-hud-menu="1"]') as HTMLButtonElement;
      expect(hudMenuBtn).not.toBeNull();
      expect(hudMenuBtn.textContent).toBe('Menü');
      expect(
        Array.from(doc.querySelectorAll('button')).filter((b) => b.textContent === 'Menü'),
      ).toHaveLength(1);

      // Open System Menu from top-right HUD button
      hudMenuBtn.click();
      expect(doc.querySelector('.vn-modal-card')?.textContent).toContain('Oyun Menüsü');

      // Open Settings and close back to gameplay
      const settingsBtn = Array.from(doc.querySelectorAll('.vn-modal-card button')).find(
        (b) => b.textContent === 'Ayarlar',
      ) as HTMLButtonElement;
      settingsBtn.click();
      expect(doc.querySelector('.vn-modal-card')?.textContent).toContain('Metin Hızı');
      (doc.querySelector('.vn-modal-card .panel-head .nav-btn') as HTMLButtonElement).click();
      expect(doc.querySelector('.vn-modal-card')).toBeNull();
      expect(doc.querySelector('.dialogue-text')?.textContent).toBeDefined();

      // Re-open via HUD Menu and close via Escape key
      (doc.querySelector('[data-hud-menu="1"]') as HTMLButtonElement).click();
      expect(doc.querySelector('.vn-modal-card')?.textContent).toContain('Oyun Menüsü');
      dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key: 'Escape'}));
      expect(doc.querySelector('.vn-modal-card')).toBeNull();

      // Re-open via HUD Menu -> Devam Et closes back to gameplay
      (doc.querySelector('[data-hud-menu="1"]') as HTMLButtonElement).click();
      const resumeBtn = Array.from(doc.querySelectorAll('.vn-modal-card button')).find(
        (b) => b.textContent === 'Devam Et',
      ) as HTMLButtonElement;
      resumeBtn.click();
      expect(doc.querySelector('.vn-modal-card')).toBeNull();
    } finally {
      dom.window.close();
    }
  });

  it('preserves stage DOM nodes across modal/toast cycles, sets decoding=async on images, coalesces resize, and pauses/resumes on visibilitychange', () => {
    const project = createDefaultProject('tr');
    project.scenes = [
      {
        ...project.scenes[0],
        id: 'p4_s1',
        speakerName: 'Ela',
        dialogueText: 'Birinci sahne metni.',
        backgroundAssetId: 'bg_1',
        musicMode: 'custom',
        musicAssetId: 'bgm_1',
        characters: [
          {
            ...createDefaultCharacter(1, 'tr'),
            assetId: 'char_1',
          },
        ],
        choices: [],
        nextSceneId: null,
      },
    ];

    const html = buildStandaloneGameHtml(project, {
      bg_1: {url: VALID_PNG_DATA_URL, pixelArt: false},
      char_1: {url: VALID_PNG_DATA_URL, pixelArt: false},
      bgm_1: {url: 'assets/theme.mp3', pixelArt: false},
    });

    let rafCalls = 0;
    let bgmPauseCalls = 0;
    let bgmPlayCalls = 0;
    let visState: 'visible' | 'hidden' = 'visible';

    const dom = new JSDOM(html, {
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      url: 'https://talebound.local/phase4.html',
      beforeParse(win: Window & Record<string, unknown>) {
        win.requestAnimationFrame = (cb: FrameRequestCallback) => {
          rafCalls += 1;
          return win.setTimeout(() => cb(16), 0) as unknown as number;
        };
        win.cancelAnimationFrame = (id: number) => {
          win.clearTimeout(id);
        };
        Object.defineProperty(win.document, 'visibilityState', {
          configurable: true,
          get: () => visState,
        });
        const proto = (win.HTMLMediaElement as {prototype?: Record<string, unknown>})?.prototype;
        if (proto) {
          let isPaused = true;
          Object.defineProperty(proto, 'paused', {
            configurable: true,
            get: () => isPaused,
          });
          proto.pause = function () {
            isPaused = true;
            bgmPauseCalls += 1;
          };
          proto.play = function () {
            isPaused = false;
            bgmPlayCalls += 1;
            return Promise.resolve();
          };
        }
      },
    });

    try {
      const doc = dom.window.document;
      (doc.querySelector('.tb-intro-screen') as HTMLElement)?.click();
      (doc.querySelector('.start-btn') as HTMLElement)?.click();

      const bgImgBefore = doc.querySelector('img.bg-layer') as HTMLImageElement;
      const charImgBefore = doc.querySelector('img.char-sprite') as HTMLImageElement;
      const dlgBoxBefore = doc.querySelector('.dialogue-box') as HTMLElement;
      expect(bgImgBefore?.decoding).toBe('async');
      expect(charImgBefore?.decoding).toBe('async');

      // Opening and closing System Menu + History must NOT recreate stage image or dialogue box nodes
      (doc.querySelector('[data-hud-menu="1"]') as HTMLButtonElement).click();
      expect(doc.querySelector('.vn-modal-card')).not.toBeNull();
      expect(doc.querySelector('img.bg-layer')).toBe(bgImgBefore);
      expect(doc.querySelector('.dialogue-box')).toBe(dlgBoxBefore);

      // Save triggers toast while closing modal, STILL preserving stage DOM nodes
      const saveTab = Array.from(doc.querySelectorAll('.vn-modal-card button')).find(
        (b) => b.textContent === 'Kaydet',
      ) as HTMLButtonElement;
      saveTab.click();
      const slot1Btn = Array.from(doc.querySelectorAll('[data-save-slot="1"] button')).find(
        (b) => b.textContent === 'Kaydet',
      ) as HTMLButtonElement;
      slot1Btn.click();
      expect(doc.querySelector('.vn-modal-card')).toBeNull();
      expect(doc.querySelector('.vn-toast')).not.toBeNull();
      expect(doc.querySelector('img.bg-layer')).toBe(bgImgBefore);
      expect(doc.querySelector('img.char-sprite')).toBe(charImgBefore);

      // Resize events coalesce through requestAnimationFrame
      const rafBeforeResize = rafCalls;
      dom.window.dispatchEvent(new dom.window.Event('resize'));
      dom.window.dispatchEvent(new dom.window.Event('resize'));
      dom.window.dispatchEvent(new dom.window.Event('resize'));
      expect(rafCalls - rafBeforeResize).toBe(1);

      // Background visibility pauses playing BGM and resumes when visible again
      const playsBeforeHide = bgmPlayCalls;
      const pausesBeforeHide = bgmPauseCalls;
      visState = 'hidden';
      doc.dispatchEvent(new dom.window.Event('visibilitychange'));
      expect(bgmPauseCalls).toBeGreaterThan(pausesBeforeHide);

      visState = 'visible';
      doc.dispatchEvent(new dom.window.Event('visibilitychange'));
      expect(bgmPlayCalls).toBeGreaterThan(playsBeforeHide);
    } finally {
      dom.window.close();
    }
  });
});

