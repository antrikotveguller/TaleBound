// @vitest-environment jsdom
import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createDefaultProject} from '../data/genreTemplates';
import {I18nProvider} from '../i18n/I18nContext';
import {GamePlayerModal} from './GamePlayerModal';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

describe('GamePlayerModal Visual Novel Engine parity', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    window.localStorage.clear();
    if (!Element.prototype.scrollTo) {
      Element.prototype.scrollTo = vi.fn();
    }
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  function renderPlayer() {
    const project = createDefaultProject('tr');
    project.mainMenu.gameTitle = 'React VN Denemesi';
    project.scenes = [
      {
        ...project.scenes[0],
        id: 's_1',
        title: 'Gizli Editör Başlığı',
        speakerName: '',
        dialogueText: 'Karanlık koridorda tek başına ilerliyorsun.',
        choices: [
          {id: 'empty_ch', label: '   ', targetSceneId: 's_2'},
          {
            id: 'take_torch',
            label: 'Meşaleyi Yak',
            targetSceneId: 's_2',
            variableEffects: [{variable: 'torch_lit', op: 'set', value: true}],
          },
        ],
        nextSceneId: null,
      },
      {
        ...project.scenes[0],
        id: 's_2',
        title: 'İkinci Sahne',
        speakerName: 'Muhafız',
        dialogueText: 'Kim var orada?',
        choices: [
          {
            id: 'show_torch',
            label: 'Meşaleyi Göster',
            targetSceneId: null,
            condition: {variable: 'torch_lit', operator: 'truthy'},
          },
        ],
        nextSceneId: null,
      },
    ];

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <GamePlayerModal
            isOpen
            project={project}
            assetMetas={[]}
            assetUrls={{}}
            onClose={() => {}}
          />
        </I18nProvider>,
      );
    });
  }

  it('eliminates Bugs A/B/C, helper captions, speaker leaks, and supports History, System Menu, and variable branching', () => {
    vi.useFakeTimers();
    try {
      renderPlayer();

      // Skip engine intro
      const introSkipBtn = container.querySelector('[data-testid="engine-intro-screen"]') as HTMLElement | null;
      expect(introSkipBtn).not.toBeNull();
      act(() => {
        introSkipBtn!.click();
      });

      // Start game
      const startBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Oyuna Başla'),
      );
      expect(startBtn).toBeDefined();
      act(() => {
        startBtn!.click();
      });

      // Bug A: no scene counter anywhere ("1 / 2" or "Sahne 1 / 2")
      expect(container.textContent).not.toMatch(/1\s*\/\s*2/);
      expect(container.textContent).not.toContain('Sahne 1');
      // No technical scene.title leak or helper text captions
      expect(container.textContent).not.toContain('Gizli Editör Başlığı');
      expect(container.textContent).not.toContain('Tamamlamak için tıklayın');
      expect(container.textContent).not.toContain('İlerlemek için tıklayın');

      // Bug C: dialogue bar must have disabled "Geri" button and NOT "Ana Menüye Dön"
      const buttons = Array.from(container.querySelectorAll('button'));
      const backBtn = buttons.find((b) => b.textContent?.trim() === 'Geri');
      expect(backBtn).toBeDefined();
      expect(backBtn?.disabled).toBe(true);
      expect(buttons.some((b) => b.textContent?.includes('Ana Menüye Dön'))).toBe(false);

      // Click "Metni Tamamla" -> shows ONLY "Meşaleyi Yak" (no "1" blank fallback)
      const completeBtn = buttons.find((b) => b.textContent?.includes('Metni Tamamla'));
      expect(completeBtn).toBeDefined();
      act(() => {
        completeBtn!.click();
      });

      const afterCompleteButtons = Array.from(container.querySelectorAll('button'));
      expect(afterCompleteButtons.some((b) => b.textContent?.trim() === '1')).toBe(false);
      const torchBtn = afterCompleteButtons.find((b) => b.textContent?.includes('Meşaleyi Yak'));
      expect(torchBtn).toBeDefined();

      // Choose "Meşaleyi Yak" -> sets torch_lit=true and navigates to Scene 2
      act(() => {
        torchBtn!.click();
      });
      expect(container.textContent).toContain('Muhafız');

      // Complete Scene 2 typewriter -> conditional "Meşaleyi Göster" appears
      const completeBtn2 = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Metni Tamamla'),
      );
      act(() => {
        completeBtn2!.click();
      });
      expect(container.textContent).toContain('Meşaleyi Göster');

      // Open Dialogue History modal
      const historyBtn = Array.from(container.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Geçmiş',
      );
      act(() => {
        historyBtn!.click();
      });
      expect(container.textContent).toContain('Diyalog Geçmişi');
      expect(container.textContent).toContain('Meşaleyi Yak');

      // Close History -> verify ONLY ONE "Menü" button exists (top-right PlayerTopBar, none in dialogue bar or mobile dock)
      const resumeBtn = Array.from(container.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Devam Et',
      );
      act(() => {
        resumeBtn!.click();
      });

      const allMenuButtons = Array.from(container.querySelectorAll('button')).filter(
        (b) => b.textContent?.trim() === 'Menü' || b.getAttribute('aria-label') === 'Menü',
      );
      expect(allMenuButtons).toHaveLength(1);
      const topBarMenuBtn = container.querySelector('[data-testid="player-topbar-menu-btn"]') as HTMLButtonElement;
      expect(topBarMenuBtn).not.toBeNull();
      expect(allMenuButtons[0]).toBe(topBarMenuBtn);
      expect(container.querySelector('[data-testid="mobile-player-dock"]')?.textContent ?? '').not.toContain('Menü');

      act(() => {
        topBarMenuBtn.click();
      });
      expect(container.textContent).toContain('Oyun Menüsü');
      expect(container.textContent).toContain('Devam Et');
      expect(container.textContent).toContain('Kaydet');
      expect(container.textContent).toContain('Yükle');
      expect(container.textContent).toContain('Geçmiş');
      expect(container.textContent).toContain('Ayarlar');
      expect(container.textContent).toContain('Baştan Başlat');
      expect(container.textContent).toContain('Ana Menüye Dön');

      // Close via "Devam Et" -> returns to active scene dialogue ("Muhafız")
      const resumeFromMenuBtn = Array.from(container.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Devam Et',
      ) as HTMLButtonElement;
      act(() => {
        resumeFromMenuBtn.click();
      });
      expect(container.textContent).not.toContain('Oyun Menüsü');
      expect(container.textContent).toContain('Muhafız');

      // Re-open via top-right Menu button and toggle closed via top-right Menu button
      act(() => {
        topBarMenuBtn.click();
      });
      expect(container.textContent).toContain('Oyun Menüsü');
      act(() => {
        topBarMenuBtn.click();
      });
      expect(container.textContent).not.toContain('Oyun Menüsü');
      expect(container.textContent).toContain('Muhafız');
    } finally {
      vi.useRealTimers();
    }
  });

  it('supports custom menu layout Z-order, disabled Continue when empty, New Game preserving saves, and inline overwrite confirm', () => {
    vi.useFakeTimers();
    try {
      const project = createDefaultProject('tr');
      project.mainMenu.gameTitle = 'Özel Menü Test';
      project.mainMenu.showContinueButton = true;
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
          {id: 'title', kind: 'title', label: '', anchor: 'center', unit: 'percent', x: 0, y: -20, z: 12, widthPct: 60, heightPct: 12, visible: true, locked: false},
          {id: 'play', kind: 'play', label: 'Oyna', anchor: 'center', unit: 'percent', x: 0, y: 0, z: 33, widthPct: 26, heightPct: 8, visible: true, locked: false},
          {id: 'continue', kind: 'continue', label: '', anchor: 'center', unit: 'percent', x: 0, y: 12, z: 25, widthPct: 26, heightPct: 8, visible: true, locked: false},
          {id: 'gallery', kind: 'gallery', label: '', anchor: 'center', unit: 'percent', x: 0, y: 24, z: 18, widthPct: 26, heightPct: 8, visible: true, locked: false},
        ],
      };
      project.scenes = [
        {...project.scenes[0], id: 's1', speakerName: 'Ela', dialogueText: 'Merhaba', choices: [], nextSceneId: 's2'},
        {...project.scenes[0], id: 's2', speakerName: 'Kerem', dialogueText: 'Devam', choices: [], nextSceneId: null},
      ];

      act(() => {
        root.render(
          <I18nProvider lang="tr" onChangeLang={() => {}}>
            <GamePlayerModal
              isOpen
              project={project}
              assetMetas={[]}
              assetUrls={{}}
              onClose={() => {}}
            />
          </I18nProvider>,
        );
      });

      act(() => {
        (container.querySelector('[data-testid="engine-intro-screen"]') as HTMLElement).click();
      });

      expect(container.querySelector('[data-testid="custom-menu-stage"]')).not.toBeNull();
      const playEl = container.querySelector('[data-menu-item-id="play"]') as HTMLButtonElement;
      expect(playEl.style.zIndex).toBe('33');
      const continueEl = container.querySelector('[data-menu-item-id="continue"]') as HTMLButtonElement;
      expect(continueEl.disabled).toBe(true);

      // Open gallery
      act(() => {
        (container.querySelector('[data-menu-item-id="gallery"]') as HTMLButtonElement).click();
      });
      expect(container.textContent).toContain('Galeri');
      act(() => {
        (container.querySelector('[aria-label="Devam Et"]') as HTMLButtonElement).click();
      });

      // Start game -> save slot 1 -> open save modal again -> confirm overwrite inline
      act(() => {
        playEl.click();
      });
      act(() => {
        (Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Menü') as HTMLButtonElement).click();
      });
      act(() => {
        (Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Kaydet') as HTMLButtonElement).click();
      });
      const firstSaveSlotBtn = Array.from(container.querySelectorAll('[role="dialog"] button')).find(
        (b) => b.textContent?.trim() === 'Kaydet',
      ) as HTMLButtonElement;
      act(() => {
        firstSaveSlotBtn.click();
      });

      // Re-open save modal and click same slot 1 -> inline alertdialog confirmation appears
      act(() => {
        (Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Menü') as HTMLButtonElement).click();
      });
      act(() => {
        (Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Kaydet') as HTMLButtonElement).click();
      });
      const overwriteTrigger = Array.from(container.querySelectorAll('[role="dialog"] button')).find(
        (b) => b.textContent?.trim() === 'Kaydet',
      ) as HTMLButtonElement;
      act(() => {
        overwriteTrigger.click();
      });
      expect(container.querySelector('[role="alertdialog"]')).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses unique storyUid gameId (never active-project) and prompts before overwriting full slots on JSON import', async () => {
    const project = createDefaultProject('tr');
    project.projectId = 'active-project';
    project.storyUid = 'story_studio_test_7';
    project.mainMenu.gameTitle = 'Studio Save Import Test';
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
        {id: 'play', kind: 'play', label: 'Oyuna Başla', anchor: 'center', unit: 'percent', x: 0, y: 0, z: 10, widthPct: 26, heightPct: 8, visible: true, locked: false},
        {id: 'continue', kind: 'continue', label: '', anchor: 'center', unit: 'percent', x: 0, y: 12, z: 11, widthPct: 26, heightPct: 8, visible: true, locked: false},
        {id: 'load', kind: 'load', label: '', anchor: 'center', unit: 'percent', x: 0, y: 24, z: 12, widthPct: 26, heightPct: 8, visible: true, locked: false},
      ],
    };
    project.scenes = [
      {...project.scenes[0], id: 'sc_1', speakerName: 'Ela', dialogueText: 'Başlangıç', choices: [], nextSceneId: 'sc_2'},
      {...project.scenes[0], id: 'sc_2', speakerName: 'Deniz', dialogueText: 'Hedef Sahne', choices: [], nextSceneId: null},
    ];

    // Pre-seed slots 1..6 under story gameKey so import triggers overwrite prompt
    const allSlots: Record<string, unknown> = {};
    for (let s = 1; s <= 6; s += 1) {
      allSlots[String(s)] = {
        slot: s,
        autoSave: false,
        sceneId: 'sc_1',
        sceneIndex: 0,
        activeAudioId: null,
        history: [],
        dialogueLog: [],
        variables: {},
        excerpt: `Kayıt ${s}`,
        speaker: 'Ela',
        savedAt: 1735000000000 + s,
        gameId: 'story_studio_test_7',
      };
    }

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <GamePlayerModal
            isOpen
            project={project}
            assetMetas={[]}
            assetUrls={{}}
            onClose={() => {}}
          />
        </I18nProvider>,
      );
    });

    // Save slot 1 once via UI to discover storage key and verify effective gameId !== 'active-project'
    act(() => {
      (container.querySelector('[data-testid="engine-intro-screen"]') as HTMLElement).click();
    });
    const startBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Oyuna Başla'),
    ) as HTMLButtonElement;
    act(() => {
      startBtn.click();
    });
    act(() => {
      (Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Menü') as HTMLButtonElement).click();
    });
    act(() => {
      (Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Kaydet') as HTMLButtonElement).click();
    });
    act(() => {
      (Array.from(container.querySelectorAll('[role="dialog"] button')).find((b) => b.textContent?.trim() === 'Kaydet') as HTMLButtonElement).click();
    });

    const saveKey = Array.from({length: window.localStorage.length}, (_, i) => window.localStorage.key(i)!)
      .find((k) => k.startsWith('talebound_vn_saves_'))!;
    expect(saveKey).toBeTruthy();
    const written = JSON.parse(window.localStorage.getItem(saveKey)!);
    expect(written['1']?.gameId).toBe('story_studio_test_7');
    expect(written['1']?.gameId).not.toBe('active-project');

    // Fill all 6 slots and remount to load them
    window.localStorage.setItem(saveKey, JSON.stringify(allSlots));
    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <GamePlayerModal
            isOpen={false}
            project={project}
            assetMetas={[]}
            assetUrls={{}}
            onClose={() => {}}
          />
        </I18nProvider>,
      );
    });
    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <GamePlayerModal
            isOpen
            project={project}
            assetMetas={[]}
            assetUrls={{}}
            onClose={() => {}}
          />
        </I18nProvider>,
      );
    });

    act(() => {
      (container.querySelector('[data-testid="engine-intro-screen"]') as HTMLElement).click();
    });
    act(() => {
      (container.querySelector('[data-menu-item-id="load"]') as HTMLButtonElement).click();
    });

    const fileInput = container.querySelector('input[type="file"][accept=".json,application/json"]') as HTMLInputElement;
    expect(fileInput).not.toBeNull();

    const importEnv = {
      format: 'talebound-vn-save',
      formatVersion: 1,
      gameId: 'story_studio_test_7',
      gameName: 'Studio Save Import Test',
      gameVersion: '1.0.0',
      savedAt: 1735000200000,
      save: {
        slot: 2,
        autoSave: false,
        saveName: 'İçe Aktarılan Slot',
        gameId: 'story_studio_test_7',
        sceneId: 'sc_2',
        sceneIndex: 1,
        activeAudioId: null,
        dialogueCompleted: true,
        history: [],
        dialogueLog: [],
        variables: {},
        speaker: 'Deniz',
        excerpt: 'Hedef Sahne',
        savedAt: 1735000200000,
      },
    };
    const fakeFile = new File([JSON.stringify(importEnv)], 'save.json', {type: 'application/json'});
    Object.defineProperty(fakeFile, 'text', {
      value: async () => JSON.stringify(importEnv),
    });
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      value: [fakeFile],
    });

    await act(async () => {
      fileInput.dispatchEvent(new Event('change', {bubbles: true}));
      await new Promise((r) => setTimeout(r, 0));
    });

    const owDialog = container.querySelector('[role="alertdialog"]');
    expect(owDialog).not.toBeNull();
    const slotSelect = owDialog?.querySelector('select') as HTMLSelectElement;
    expect(slotSelect).not.toBeNull();
    act(() => {
      slotSelect.value = '4';
      slotSelect.dispatchEvent(new Event('change', {bubbles: true}));
    });
    const confirmBtn = Array.from(owDialog?.querySelectorAll('button') ?? []).find((b) =>
      b.textContent?.includes('Onayla'),
    ) as HTMLButtonElement;
    act(() => {
      confirmBtn.click();
    });

    expect(container.textContent).toContain('Deniz');
    const persisted = JSON.parse(window.localStorage.getItem(saveKey)!);
    expect(persisted['4']?.sceneId).toBe('sc_2');
    expect(persisted['4']?.saveName).toBe('İçe Aktarılan Slot');
  });

  function buildSixSceneProject() {
    const project = createDefaultProject('tr');
    project.mainMenu.gameTitle = 'Altı Sahneli Test';
    project.scenes = [
      {
        ...project.scenes[0],
        id: 's1',
        title: 'Sahne Bir',
        speakerName: 'Ela',
        dialogueText: 'Birinci diyalog metni burada bitiyor.',
        choices: [{id: 'blank_1', label: '   ', targetSceneId: 's2'}],
        nextSceneId: 's2',
      },
      {
        ...project.scenes[0],
        id: 's2',
        title: 'Sahne İki',
        speakerName: 'Kerem',
        dialogueText: 'İkinci diyalog metni.',
        choices: [],
        nextSceneId: 's3',
      },
      {
        ...project.scenes[0],
        id: 's3',
        title: 'Sahne Üç',
        speakerName: '',
        dialogueText: 'Üçüncü anlatıcı diyalogu.',
        choices: [],
        nextSceneId: 's4',
      },
      {
        ...project.scenes[0],
        id: 's4',
        title: 'Sahne Dört',
        speakerName: 'Ela',
        dialogueText: 'Dördüncü diyalog metni.',
        choices: [{id: 'blank_4', label: '\t\n', targetSceneId: 's5'}],
        nextSceneId: 's5',
      },
      {
        ...project.scenes[0],
        id: 's5',
        title: 'Sahne Beş',
        speakerName: 'Kerem',
        dialogueText: 'Beşinci diyalog metni.',
        choices: [],
        nextSceneId: 's6',
      },
      {
        ...project.scenes[0],
        id: 's6',
        title: 'Sahne Altı',
        speakerName: 'Ela',
        dialogueText: 'Son diyalog metni.',
        choices: [],
        nextSceneId: null,
      },
    ];
    return project;
  }

  function startSixScenePlayer() {
    const project = buildSixSceneProject();
    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <GamePlayerModal
            isOpen
            project={project}
            assetMetas={[]}
            assetUrls={{}}
            onClose={() => {}}
          />
        </I18nProvider>,
      );
    });
    act(() => {
      (container.querySelector('[data-testid="engine-intro-screen"]') as HTMLElement).click();
    });
    const startBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Oyuna Başla'),
    ) as HTMLButtonElement;
    act(() => {
      startBtn.click();
    });
  }

  it('Issue 1: first click completes dialogue with NO stray "1" and second click after guard advances cleanly', () => {
    vi.useFakeTimers();
    try {
      startSixScenePlayer();

      const getDialogueBox = () =>
        Array.from(container.querySelectorAll('div.cursor-pointer')).find((el) =>
          el.querySelector('p'),
        ) as HTMLDivElement;

      // Scene 1: first click while typing completes text without rendering "1"
      act(() => {
        getDialogueBox().dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}));
      });
      const textAfterFirstClick = getDialogueBox().textContent ?? '';
      expect(textAfterFirstClick).toContain('Birinci diyalog metni burada bitiyor.');
      expect(textAfterFirstClick).not.toMatch(/\b1\b/);
      const buttonsAfterFirstClick = Array.from(container.querySelectorAll('button'));
      expect(buttonsAfterFirstClick.some((b) => b.textContent?.trim() === '1')).toBe(false);

      // Double-click (detail: 2) or rapid click (< 180ms) must NOT skip Scene 1
      act(() => {
        getDialogueBox().dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 2}));
      });
      expect(container.textContent).toContain('Birinci diyalog metni burada bitiyor.');
      act(() => {
        vi.advanceTimersByTime(100);
        getDialogueBox().dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}));
      });
      expect(container.textContent).toContain('Birinci diyalog metni burada bitiyor.');

      // Second deliberate click (>= 180ms later) advances to Scene 2
      act(() => {
        vi.advanceTimersByTime(250);
        getDialogueBox().dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}));
      });
      expect(container.textContent).toContain('Kerem');

      // Scene 2 first click completes text with NO stray "1"
      act(() => {
        getDialogueBox().dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}));
      });
      expect(getDialogueBox().textContent).toContain('İkinci diyalog metni.');
      expect(getDialogueBox().textContent).not.toMatch(/\b1\b/);
    } finally {
      vi.useRealTimers();
    }
  });

  it('Issue 2: shows NO dialogue or scene counter ("1 / 6", "2 / 6", etc.) across all 6 scenes', () => {
    vi.useFakeTimers();
    try {
      startSixScenePlayer();

      for (let i = 1; i <= 6; i += 1) {
        const text = container.textContent ?? '';
        expect(text).not.toMatch(/\b\d+\s*\/\s*6\b/);
        expect(text).not.toMatch(/Sahne\s*\d+/i);
        expect(container.querySelector('.counter')).toBeNull();

        // Complete typing
        const completeBtn = Array.from(container.querySelectorAll('button')).find((b) =>
          b.textContent?.includes('Metni Tamamla'),
        );
        if (completeBtn) {
          act(() => {
            completeBtn.click();
          });
        }
        expect(container.textContent ?? '').not.toMatch(/\b\d+\s*\/\s*6\b/);

        if (i < 6) {
          const nextBtn = Array.from(container.querySelectorAll('button')).find((b) =>
            b.textContent?.includes('Sonraki Sahne'),
          );
          expect(nextBtn).toBeDefined();
          act(() => {
            vi.advanceTimersByTime(250);
            nextBtn!.click();
          });
        }
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('Issue 3: never renders "Ana Menüye Dön" in the dialogue area, top bar, or mobile dock while playing', () => {
    vi.useFakeTimers();
    try {
      startSixScenePlayer();

      for (let i = 1; i <= 6; i += 1) {
        const visibleButtons = Array.from(container.querySelectorAll('button')).filter(
          (b) => !b.closest('[role="dialog"] [role="dialog"]'),
        );
        expect(
          visibleButtons.some((b) => b.textContent?.includes('Ana Menüye Dön')),
        ).toBe(false);
        expect(container.querySelector('[data-testid="mobile-player-dock"]')?.textContent ?? '').not.toContain(
          'Ana Menüye Dön',
        );

        const completeBtn = Array.from(container.querySelectorAll('button')).find((b) =>
          b.textContent?.includes('Metni Tamamla'),
        );
        if (completeBtn) {
          act(() => {
            completeBtn.click();
          });
        }
        expect(container.textContent ?? '').not.toContain('Ana Menüye Dön');

        if (i < 6) {
          const nextBtn = Array.from(container.querySelectorAll('button')).find((b) =>
            b.textContent?.includes('Sonraki Sahne'),
          );
          act(() => {
            vi.advanceTimersByTime(250);
            nextBtn!.click();
          });
        }
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('Top-right Menu button opens System Menu, executes options, closes cleanly, and returns to gameplay or Main Menu with zero bottom-bar Menu button', () => {
    vi.useFakeTimers();
    try {
      startSixScenePlayer();

      // Verify exactly 1 Menu button exists (in top bar), and dialogue bar + mobile dock have 0 Menu buttons
      const topBarMenu = container.querySelector('[data-testid="player-topbar-menu-btn"]') as HTMLButtonElement;
      expect(topBarMenu).not.toBeNull();
      const allMenuBtns = Array.from(container.querySelectorAll('button')).filter(
        (b) => b.textContent?.trim() === 'Menü' || b.getAttribute('aria-label') === 'Menü',
      );
      expect(allMenuBtns).toHaveLength(1);
      expect(allMenuBtns[0]).toBe(topBarMenu);

      // Advance to Scene 2 so restart & resume preservation are visibly verifiable
      const complete1 = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Metni Tamamla'),
      ) as HTMLButtonElement;
      act(() => complete1.click());
      const next1 = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Sonraki Sahne'),
      ) as HTMLButtonElement;
      act(() => {
        vi.advanceTimersByTime(250);
        next1.click();
      });
      expect(container.textContent).toContain('Kerem');

      // Open via top-right Menu -> open Settings -> close -> returns to Scene 2 ("Kerem")
      act(() => topBarMenu.click());
      expect(container.textContent).toContain('Oyun Menüsü');
      const settingsBtn = Array.from(container.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Ayarlar',
      ) as HTMLButtonElement;
      act(() => settingsBtn.click());
      expect(container.textContent).toContain('Metin Hızı');
      const closeSettingsBtn = Array.from(container.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Devam Et',
      ) as HTMLButtonElement;
      act(() => closeSettingsBtn.click());
      expect(container.textContent).not.toContain('Oyun Menüsü');
      expect(container.textContent).toContain('Kerem');

      // Open via top-right Menu -> close via Escape key -> returns to Scene 2
      act(() => topBarMenu.click());
      expect(container.textContent).toContain('Oyun Menüsü');
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
      });
      expect(container.textContent).not.toContain('Oyun Menüsü');
      expect(container.textContent).toContain('Kerem');

      // Open via top-right Menu -> Baştan Başlat -> returns to Scene 1 ("Ela")
      act(() => topBarMenu.click());
      const restartBtn = Array.from(container.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Baştan Başlat',
      ) as HTMLButtonElement;
      act(() => restartBtn.click());
      expect(container.textContent).toContain('Ela');

      // Open via top-right Menu -> Ana Menüye Dön -> returns to Main Menu ("Oyuna Başla")
      act(() => topBarMenu.click());
      const backMenuBtn = Array.from(container.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Ana Menüye Dön',
      ) as HTMLButtonElement;
      act(() => backMenuBtn.click());
      expect(container.textContent).toContain('Oyuna Başla');
    } finally {
      vi.useRealTimers();
    }
  });
});
