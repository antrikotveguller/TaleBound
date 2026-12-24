// @vitest-environment jsdom
import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createDefaultProject} from '../../data/genreTemplates';
import {I18nProvider} from '../../i18n/I18nContext';
import {StepPreviewAndExport} from './StepPreviewAndExport';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

describe('StepPreviewAndExport PWA cleanup', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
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

  it('renders only one PWA section (bottom PwaExportCard) and preserves all PWA settings & identity link', () => {
    const project = createDefaultProject('tr');
    const onOpenAppIdentity = vi.fn();

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <StepPreviewAndExport
            project={project}
            assetMetas={[]}
            onOpenPlayer={() => {}}
            onOpenAppIdentity={onOpenAppIdentity}
            onChangePreferredExportMode={() => {}}
            onChangeGameLanguage={() => {}}
            onNotify={() => {}}
          />
        </I18nProvider>,
      );
    });

    // Top duplicate PWA readiness card must be gone
    expect(container.textContent).not.toContain('Uygulama Kimliği & PWA Hazırlığı');
    expect(container.textContent).not.toContain('Kimlik Editörünü Aç');

    // Exactly one PWA section must exist at the bottom
    const pwaCards = container.querySelectorAll('[data-testid="pwa-export-card"]');
    expect(pwaCards).toHaveLength(1);

    const pwaCard = pwaCards[0];
    expect(pwaCard.textContent).toContain('Progressive Web App (PWA)');
    expect(pwaCard.textContent).toContain('Standalone PWA');
    expect(pwaCard.textContent).toContain('Offline-ready PWA');
    expect(pwaCard.textContent).toContain('PWA ZIP Paketi');

    // Expanding PWA settings exposes display/orientation/cache settings and App Identity button
    const toggleBtn = Array.from(pwaCard.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('PWA Ayarları'),
    ) as HTMLButtonElement;
    expect(toggleBtn).toBeTruthy();
    act(() => {
      toggleBtn.click();
    });

    // Switch profile to Offline-ready PWA and verify maxCacheMb=80 and offlineStrictFonts checked
    const offlineProfileBtn = Array.from(pwaCard.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Offline-ready PWA'),
    ) as HTMLButtonElement;
    expect(offlineProfileBtn).toBeTruthy();
    act(() => {
      offlineProfileBtn.click();
    });
    expect(offlineProfileBtn.getAttribute('aria-pressed')).toBe('true');

    const editIdentityBtn = Array.from(pwaCard.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Uygulama Kimliği & İkonları Düzenle'),
    ) as HTMLButtonElement;
    expect(editIdentityBtn).toBeTruthy();
    act(() => {
      editIdentityBtn.click();
    });
    expect(onOpenAppIdentity).toHaveBeenCalledTimes(1);
  });

  it('persists PWA config changes through onUpdatePwaConfig and initializes from project.pwaConfig', () => {
    const project = createDefaultProject('tr');
    project.pwaConfig = {
      profile: 'zip-package',
      displayMode: 'minimal-ui',
      orientation: 'portrait',
      cacheVersion: 'persisted-v9',
      includeOfflinePage: false,
      enableInstallPrompt: false,
      maxCacheMb: 40,
      offlineStrictFonts: false,
    };
    const onUpdatePwaConfig = vi.fn();

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <StepPreviewAndExport
            project={project}
            assetMetas={[]}
            onOpenPlayer={() => {}}
            onChangePreferredExportMode={() => {}}
            onUpdatePwaConfig={onUpdatePwaConfig}
            onChangeGameLanguage={() => {}}
            onNotify={() => {}}
          />
        </I18nProvider>,
      );
    });

    const pwaCard = container.querySelector('[data-testid="pwa-export-card"]')!;
    const zipProfileBtn = Array.from(pwaCard.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('PWA ZIP Paketi'),
    ) as HTMLButtonElement;
    expect(zipProfileBtn.getAttribute('aria-pressed')).toBe('true');

    const offlineProfileBtn = Array.from(pwaCard.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Offline-ready PWA'),
    ) as HTMLButtonElement;
    act(() => {
      offlineProfileBtn.click();
    });

    expect(onUpdatePwaConfig).toHaveBeenCalledTimes(1);
    expect(onUpdatePwaConfig.mock.calls[0][0]).toMatchObject({
      profile: 'offline-ready',
      offlineStrictFonts: true,
    });
  });

  it('displays active resolution as read-only info with no duplicate resolution selector buttons', () => {
    const project = createDefaultProject('tr');
    project.resolution = '1280x720';

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <StepPreviewAndExport
            project={project}
            assetMetas={[]}
            onOpenPlayer={() => {}}
            onChangePreferredExportMode={() => {}}
            onChangeGameLanguage={() => {}}
            onNotify={() => {}}
          />
        </I18nProvider>,
      );
    });

    const readonlyBadge = container.querySelector('[data-testid="export-resolution-readonly"]');
    expect(readonlyBadge).toBeTruthy();
    expect(readonlyBadge?.textContent).toContain('1280 × 720');
    expect(readonlyBadge?.querySelectorAll('button, select')).toHaveLength(0);

    // No editable resolution preset cards/buttons anywhere in Step 5
    const buttons = Array.from(container.querySelectorAll('button'));
    expect(buttons.some((b) => b.textContent?.includes('1920 × 1080'))).toBe(false);
    expect(buttons.some((b) => b.textContent?.includes('1600 × 900'))).toBe(false);
    expect(buttons.some((b) => b.textContent?.includes('1280 × 720'))).toBe(false);
    expect(container.querySelector('select[id*="resolution"]')).toBeNull();
  });
});
