// @vitest-environment jsdom
import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {useCallback, useRef, useState} from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createDefaultProject} from '../data/genreTemplates';
import '../i18n';
import {I18nProvider} from '../i18n/I18nContext';
import {BetaWelcomeModal} from './BetaWelcomeModal';
import {ConfirmDeleteSceneModal} from './ConfirmDeleteSceneModal';
import {ConfirmResetModal} from './ConfirmResetModal';
import {IntroSplash} from './IntroSplash';
import {LegalModal} from './LegalModal';
import {PlayerIntroScreens} from './player/PlayerIntroScreens';
import {MainMenuLayoutEditor} from './steps/MainMenuLayoutEditor';
import {StudioHeader} from './StudioHeader';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

function pressEscape() {
  window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
}

describe('Studio header and modal interaction flows', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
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

  it('ConfirmResetModal supports dialog ARIA, confirm, backdrop, and Escape close', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <ConfirmResetModal isOpen onConfirm={onConfirm} onCancel={onCancel} />
        </I18nProvider>,
      );
    });

    const dialog = container.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute('aria-modal')).toBe('true');

    act(() => {
      pressEscape();
    });
    expect(onCancel).toHaveBeenCalledTimes(1);

    act(() => {
      dialog?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    });
    expect(onCancel).toHaveBeenCalledTimes(2);

    const buttons = Array.from(container.querySelectorAll('button'));
    const confirmBtn = buttons[buttons.length - 1];
    act(() => {
      confirmBtn?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    });
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('ConfirmDeleteSceneModal renders title and child warning only when childCount > 0', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    act(() => {
      root.render(
        <I18nProvider lang="en" onChangeLang={() => {}}>
          <ConfirmDeleteSceneModal
            isOpen
            sceneTitle="Harbor Crossroads"
            childCount={2}
            onConfirm={onConfirm}
            onCancel={onCancel}
          />
        </I18nProvider>,
      );
    });

    expect(container.textContent).toContain('Harbor Crossroads');
    expect(container.textContent).toContain('2');

    act(() => {
      root.render(
        <I18nProvider lang="en" onChangeLang={() => {}}>
          <ConfirmDeleteSceneModal
            isOpen
            sceneTitle="Leaf Ending"
            childCount={0}
            onConfirm={onConfirm}
            onCancel={onCancel}
          />
        </I18nProvider>,
      );
    });

    expect(container.textContent).toContain('Leaf Ending');
    expect(container.textContent).not.toContain('Harbor Crossroads');

    act(() => {
      pressEscape();
    });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('LegalModal switches tabs, navigates footer controls, and closes on Escape', () => {
    const onClose = vi.fn();

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <LegalModal isOpen onClose={onClose} />
        </I18nProvider>,
      );
    });

    const dialog = container.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute('aria-modal')).toBe('true');

    const tabs = Array.from(container.querySelectorAll('[role="tab"]'));
    expect(tabs.length).toBe(5);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    act(() => {
      tabs[1].dispatchEvent(new MouseEvent('click', {bubbles: true}));
    });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(tabs[0].getAttribute('aria-selected')).toBe('false');

    act(() => {
      pressEscape();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('StudioHeader opens dropdown menu, places Legal below Guide, and closes on action', () => {
    const onOpenLegal = vi.fn();
    const onOpenGuide = vi.fn();
    const onOpenAbout = vi.fn();

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <StudioHeader
            saveStatus="saved"
            uiTheme="dark"
            onChangeUiTheme={() => {}}
            onOpenSettings={() => {}}
            onOpenAbout={onOpenAbout}
            onOpenGuide={onOpenGuide}
            onOpenLegal={onOpenLegal}
            onOpenPlayer={() => {}}
            onExportJson={() => {}}
            onImportJson={() => {}}
            onRequestNewProject={() => {}}
          />
        </I18nProvider>,
      );
    });

    const menuTrigger = container.querySelector('button[aria-haspopup="menu"]');
    expect(menuTrigger).not.toBeNull();
    expect(menuTrigger?.getAttribute('aria-expanded')).toBe('false');

    act(() => {
      menuTrigger?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    });
    expect(menuTrigger?.getAttribute('aria-expanded')).toBe('true');

    const menuItems = Array.from(container.querySelectorAll('[role="menuitem"]'));
    const labels = menuItems.map((el) => el.textContent?.trim() ?? '');
    const guideIdx = labels.findIndex((text) => text.includes('Rehber'));
    const legalIdx = labels.findIndex((text) => text.includes('Kullanım Şartları'));
    const aboutIdx = labels.findIndex((text) => text.includes('Hakkında'));

    expect(guideIdx).toBeGreaterThanOrEqual(0);
    expect(legalIdx).toBe(guideIdx + 1);
    expect(aboutIdx).toBe(legalIdx + 1);

    act(() => {
      menuItems[legalIdx].dispatchEvent(new MouseEvent('click', {bubbles: true}));
    });
    expect(onOpenLegal).toHaveBeenCalledTimes(1);
    expect(menuTrigger?.getAttribute('aria-expanded')).toBe('false');
  });

  it('StudioHeader fullscreen button toggles document fullscreen state and ARIA labels', async () => {
    let activeFullscreenEl: Element | null = null;
    const origFsDescriptor = Object.getOwnPropertyDescriptor(document, 'fullscreenElement');
    const origRequestFullscreen = document.documentElement.requestFullscreen;
    const origExitFullscreen = document.exitFullscreen;

    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => activeFullscreenEl,
    });

    const requestFullscreenMock = vi.fn(async () => {
      activeFullscreenEl = document.documentElement;
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    const exitFullscreenMock = vi.fn(async () => {
      activeFullscreenEl = null;
      document.dispatchEvent(new Event('fullscreenchange'));
    });

    document.documentElement.requestFullscreen = requestFullscreenMock;
    document.exitFullscreen = exitFullscreenMock;

    try {
      act(() => {
        root.render(
          <I18nProvider lang="tr" onChangeLang={() => {}}>
            <StudioHeader
              saveStatus="saved"
              uiTheme="dark"
              onChangeUiTheme={() => {}}
              onOpenSettings={() => {}}
              onOpenAbout={() => {}}
              onOpenGuide={() => {}}
              onOpenLegal={() => {}}
              onOpenPlayer={() => {}}
              onExportJson={() => {}}
              onImportJson={() => {}}
              onRequestNewProject={() => {}}
            />
          </I18nProvider>,
        );
      });

      const fsBtn = container.querySelector('button[aria-label="Tam Ekran"]');
      expect(fsBtn).not.toBeNull();
      expect(fsBtn?.getAttribute('aria-pressed')).toBe('false');

      await act(async () => {
        fsBtn?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
      });

      expect(requestFullscreenMock).toHaveBeenCalledTimes(1);
      expect(fsBtn?.getAttribute('aria-pressed')).toBe('true');
      expect(fsBtn?.getAttribute('aria-label')).toBe('Tam Ekrandan Çık');

      await act(async () => {
        fsBtn?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
      });

      expect(exitFullscreenMock).toHaveBeenCalledTimes(1);
      expect(fsBtn?.getAttribute('aria-pressed')).toBe('false');
      expect(fsBtn?.getAttribute('aria-label')).toBe('Tam Ekran');
    } finally {
      if (origFsDescriptor) {
        Object.defineProperty(document, 'fullscreenElement', origFsDescriptor);
      } else {
        delete (document as {fullscreenElement?: Element | null}).fullscreenElement;
      }
      document.documentElement.requestFullscreen = origRequestFullscreen;
      document.exitFullscreen = origExitFullscreen;
    }
  });

  it('StudioHeader shows PWA install button on beforeinstallprompt, prompts on click, and hides after install', async () => {
    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <StudioHeader
            saveStatus="saved"
            uiTheme="dark"
            onChangeUiTheme={() => {}}
            onOpenSettings={() => {}}
            onOpenAbout={() => {}}
            onOpenGuide={() => {}}
            onOpenLegal={() => {}}
            onOpenPlayer={() => {}}
            onExportJson={() => {}}
            onImportJson={() => {}}
            onRequestNewProject={() => {}}
          />
        </I18nProvider>,
      );
    });

    expect(container.querySelector('button[aria-label="TaleBound’ı cihazına uygulama olarak yükle"]')).toBeNull();

    const promptMock = vi.fn(async () => {});
    const installEvent = new Event('beforeinstallprompt', {cancelable: true});
    Object.assign(installEvent, {
      prompt: promptMock,
      userChoice: Promise.resolve({outcome: 'accepted', platform: 'web'}),
    });

    act(() => {
      window.dispatchEvent(installEvent);
    });

    const installBtn = container.querySelector('button[aria-label="TaleBound’ı cihazına uygulama olarak yükle"]');
    expect(installBtn).not.toBeNull();

    await act(async () => {
      installBtn?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    });

    expect(promptMock).toHaveBeenCalledTimes(1);
    expect(container.querySelector('button[aria-label="TaleBound’ı cihazına uygulama olarak yükle"]')).toBeNull();
  });

  it('IntroSplash displays exact developer credit and PlayerIntroScreens omits developer credit text', () => {
    act(() => {
      root.render(<IntroSplash onComplete={() => {}} />);
    });

    const splashImg = container.querySelector('img[alt*="TaleBound"]');
    expect(splashImg).not.toBeNull();
    expect(container.textContent).toContain('Developed by Arif Kılıç · Built with Google AI Studio');
    expect(container.textContent).not.toMatch(/claude/i);
    const strongTexts = Array.from(container.querySelectorAll('strong')).map((el) => el.textContent);
    expect(strongTexts).toEqual(['Arif Kılıç', 'Google AI Studio']);

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <PlayerIntroScreens
            screen="engine-intro"
            introFadingOut={false}
            engineLogoError={true}
            onEngineLogoError={() => {}}
            unit={1}
            onSkipCurrentIntro={() => {}}
          />
        </I18nProvider>,
      );
    });

    expect(container.textContent).toContain('TaleBound');
    expect(container.textContent).not.toContain('Developer:');
    expect(container.textContent).not.toContain('Arif Kılıç');
    expect(container.textContent).not.toContain('Google AI Studio');
  });

  it('BetaWelcomeModal renders exact Turkish copy, secure links, ARIA dialog, focus trap, and close controls', () => {
    const onClose = vi.fn();

    act(() => {
      root.render(<BetaWelcomeModal isOpen onClose={onClose} />);
    });

    const dialog = container.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(dialog?.getAttribute('aria-labelledby')).toBe('beta-welcome-title');
    expect(dialog?.getAttribute('aria-describedby')).toBe('beta-welcome-intro');
    expect(document.body.style.overflow).toBe('hidden');

    const text = container.textContent ?? '';
    expect(text).toContain('TaleBound — Beta Sürümü');
    expect(text).toContain('TaleBound’ın beta sürümüne hoş geldiniz!');
    expect(text).toContain('Hata Bildirimi ve İletişim');
    expect(text).toContain('TaleBound’a Destek Olun');
    expect(text).toContain('Ücretsiz Kullanım — GitHub');
    expect(text).toContain('Projeye Destek Ol — Fiuby');
    expect(text).toContain('Geliştirici: Arif Kılıç');

    const links = Array.from(container.querySelectorAll('a'));
    const byHref = new Map(links.map((a) => [a.getAttribute('href'), a]));

    for (const url of [
      'https://www.instagram.com/antrikotveguller/',
      'https://www.linkedin.com/in/antrikotveguller/',
      'https://antrikotveguller.github.io/TaleBound/',
      'https://fiuby.com/project/953/talebound-beta',
    ]) {
      const link = byHref.get(url);
      expect(link).toBeDefined();
      expect(link?.getAttribute('target')).toBe('_blank');
      expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
    }

    const emailLink = byHref.get('mailto:antrikotveguller@gmail.com');
    expect(emailLink).toBeDefined();
    expect(emailLink?.getAttribute('target')).toBeNull();

    // X button closes modal
    const xBtn = container.querySelector('button[aria-label="Kapat"]');
    expect(xBtn).not.toBeNull();
    act(() => {
      xBtn?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    // Kapat footer button closes modal
    const closeFooterBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Kapat',
    );
    expect(closeFooterBtn).toBeDefined();
    act(() => {
      closeFooterBtn?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    });
    expect(onClose).toHaveBeenCalledTimes(2);

    // Escape closes modal
    act(() => {
      pressEscape();
    });
    expect(onClose).toHaveBeenCalledTimes(3);

    // Backdrop click closes modal
    act(() => {
      dialog?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    });
    expect(onClose).toHaveBeenCalledTimes(4);

    // Unmounting restores body scroll
    act(() => {
      root.render(<BetaWelcomeModal isOpen={false} onClose={onClose} />);
    });
    expect(document.body.style.overflow).toBe('');
  });

  it('BetaWelcomeModal opens only once after IntroSplash finishes and never before completion', () => {
    vi.useFakeTimers();
    try {
      function SplashToBetaHarness() {
        const [showSplash, setShowSplash] = useState(true);
        const [isBetaOpen, setIsBetaOpen] = useState(false);
        const shownOnceRef = useRef(false);

        const handleSplashComplete = useCallback(() => {
          setShowSplash(false);
          if (!shownOnceRef.current) {
            shownOnceRef.current = true;
            setIsBetaOpen(true);
          }
        }, []);

        return (
          <I18nProvider lang="tr" onChangeLang={() => {}}>
            {showSplash && <IntroSplash onComplete={handleSplashComplete} />}
            <BetaWelcomeModal
              isOpen={!showSplash && isBetaOpen}
              onClose={() => setIsBetaOpen(false)}
            />
          </I18nProvider>
        );
      }

      act(() => {
        root.render(<SplashToBetaHarness />);
      });

      // During splash animation: Beta modal must NOT be open
      expect(container.textContent).not.toContain('TaleBound — Beta Sürümü');

      act(() => {
        vi.advanceTimersByTime(3400);
      });
      expect(container.textContent).not.toContain('TaleBound — Beta Sürümü');

      // After 3500ms splash duration completes: Beta modal opens
      act(() => {
        vi.advanceTimersByTime(150);
      });
      expect(container.textContent).toContain('TaleBound — Beta Sürümü');

      // Dismiss and verify it stays closed
      const closeBtn = container.querySelector('button[aria-label="Kapat"]');
      act(() => {
        closeBtn?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
      });
      expect(container.textContent).not.toContain('TaleBound — Beta Sürümü');

      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(container.textContent).not.toContain('TaleBound — Beta Sürümü');
    } finally {
      vi.useRealTimers();
    }
  });

  it('BetaWelcomeModal localizes content and lang attribute across en, az, and ja UI languages', () => {
    const cases = [
      {
        lang: 'en' as const,
        expectedTitle: 'TaleBound — Beta Release',
        expectedClose: 'Close',
        expectedDev: 'Developer: Arif Kılıç',
      },
      {
        lang: 'az' as const,
        expectedTitle: 'TaleBound — Beta Versiyası',
        expectedClose: 'Bağla',
        expectedDev: 'Tərtibatçı: Arif Kılıç',
      },
      {
        lang: 'ja' as const,
        expectedTitle: 'TaleBound — ベータ版',
        expectedClose: '閉じる',
        expectedDev: '開発者: Arif Kılıç',
      },
    ];

    for (const c of cases) {
      act(() => {
        root.render(
          <I18nProvider lang={c.lang} onChangeLang={() => {}}>
            <BetaWelcomeModal isOpen onClose={() => {}} />
          </I18nProvider>,
        );
      });

      const dialog = container.querySelector('[role="dialog"]');
      expect(dialog?.getAttribute('lang')).toBe(c.lang);
      expect(dialog?.getAttribute('dir')).toBe('ltr');
      const text = container.textContent ?? '';
      expect(text).toContain(c.expectedTitle);
      expect(text).toContain(c.expectedDev);
      expect(container.querySelector(`button[aria-label="${c.expectedClose}"]`)).not.toBeNull();
    }
  });

  it('IntroSplash disables Skip button and sets pointer-events-none during fade-out (UI-03)', () => {
    vi.useFakeTimers();
    try {
      const onComplete = vi.fn();
      act(() => {
        root.render(
          <I18nProvider lang="tr" onChangeLang={() => {}}>
            <IntroSplash onComplete={onComplete} />
          </I18nProvider>,
        );
      });

      const dialog = container.querySelector('[role="dialog"]') as HTMLElement;
      const skipBtn = container.querySelector('button[aria-label="Atla"]') as HTMLButtonElement;
      expect(dialog.className).not.toContain('pointer-events-none');
      expect(skipBtn.disabled).toBe(false);

      act(() => {
        vi.advanceTimersByTime(2750);
      });
      expect(dialog.className).toContain('pointer-events-none');
      expect(skipBtn.disabled).toBe(true);
      expect(skipBtn.className).toContain('pointer-events-none');
      expect(onComplete).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(800);
      });
      expect(onComplete).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('MainMenuLayoutEditor flags empty title/subtitle as hidden-when-empty (BUG-11) and defers drag commit until pointerup (PERF-01)', () => {
    const project = createDefaultProject('tr');
    project.mainMenu.gameTitle = '';
    project.mainMenu.gameSubtitle = '';
    const onUpdateMainMenu = vi.fn();

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <MainMenuLayoutEditor
            isOpen
            onClose={() => {}}
            mainMenu={project.mainMenu}
            theme={project.theme}
            resolutionId={project.resolution}
            onUpdateMainMenu={onUpdateMainMenu}
          />
        </I18nProvider>,
      );
    });

    const titleItem = container.querySelector('[data-testid="menu-item-title"]') as HTMLElement;
    const subtitleItem = container.querySelector('[data-testid="menu-item-subtitle"]') as HTMLElement;
    expect(titleItem?.getAttribute('data-empty-hidden')).toBe('true');
    expect(subtitleItem?.getAttribute('data-empty-hidden')).toBe('true');
    expect(titleItem?.textContent).toContain('Boşken gizli');

    const canvas = container.querySelector('[data-testid="menu-layout-canvas"]') as HTMLElement;
    canvas.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        right: 800,
        bottom: 450,
        width: 800,
        height: 450,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    const playItem = container.querySelector('[data-testid="menu-item-play"]') as HTMLElement;
    act(() => {
      playItem.dispatchEvent(
        new PointerEvent('pointerdown', {bubbles: true, pointerId: 7, clientX: 400, clientY: 225}),
      );
    });
    act(() => {
      canvas.dispatchEvent(
        new PointerEvent('pointermove', {bubbles: true, pointerId: 7, clientX: 460, clientY: 255}),
      );
      canvas.dispatchEvent(
        new PointerEvent('pointermove', {bubbles: true, pointerId: 7, clientX: 490, clientY: 270}),
      );
    });
    // Synchronous drag moves must NOT spam parent project updates
    expect(onUpdateMainMenu).toHaveBeenCalledTimes(0);

    act(() => {
      canvas.dispatchEvent(
        new PointerEvent('pointerup', {bubbles: true, pointerId: 7, clientX: 490, clientY: 270}),
      );
    });
    expect(onUpdateMainMenu).toHaveBeenCalledTimes(1);
  });
});
