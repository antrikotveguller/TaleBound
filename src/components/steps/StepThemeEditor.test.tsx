// @vitest-environment jsdom
import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createDefaultProject} from '../../data/genreTemplates';
import {I18nProvider} from '../../i18n/I18nContext';
import {buildStandaloneGameHtml} from '../../utils/export/htmlBuilder';
import {buildPwaManifest, createDefaultPwaExportConfig} from '../../utils/export/pwaBuilder';
import {validateProject} from '../../utils/projectValidation';
import {StepSceneEditor} from './StepSceneEditor';
import {StepThemeEditor} from './StepThemeEditor';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

describe('Visual Design cleanup & centralized resolution', () => {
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

  it('renders Step 1 as "Görsel Tasarım" without preset genre templates or reset button and preserves custom theme settings', () => {
    const project = createDefaultProject('tr');
    project.theme = {
      ...project.theme,
      fontFamily: 'Courier Prime',
      dialogueBgColor: '#112233',
      borderColor: '#445566',
      textColor: '#ddeeff',
      accentColor: '#ffaa00',
      dialogueOpacity: 0.84,
      dialogueBorderStyle: 'double-frame',
      typewriterSound: 'classic-typewriter',
      typewriterSpeedMs: 36,
    };

    const onUpdateTheme = vi.fn();
    const onChangeResolution = vi.fn();

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <StepThemeEditor
            theme={project.theme}
            resolution={project.resolution}
            onUpdateTheme={onUpdateTheme}
            onChangeResolution={onChangeResolution}
          />
        </I18nProvider>,
      );
    });

    // Exact new heading and description
    expect(container.querySelector('#step-1-heading')?.textContent).toBe('Görsel Tasarım');
    expect(container.textContent).toContain(
      'Hikâyenizin görsel kimliğini oluşturun. Yazı tipini, diyalog kutusunu ve renkleri kendi tasarımınıza göre düzenleyin.',
    );

    // Resolution selector now lives inside Step 1 Visual Design
    const resSection = container.querySelector('[data-testid="visual-design-resolution"]');
    expect(resSection).toBeTruthy();
    const res1600Btn = Array.from(resSection!.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('1600 × 900'),
    ) as HTMLButtonElement;
    expect(res1600Btn).toBeTruthy();
    act(() => {
      res1600Btn.click();
    });
    expect(onChangeResolution).toHaveBeenCalledWith('1600x900');

    // Preset templates heading, cards, and reset button must be completely gone
    expect(container.textContent).not.toContain('Hazır Tür Şablonları');
    expect(container.textContent).not.toContain('Şablon Varsayılanına Sıfırla');
    expect(container.textContent).not.toContain('Korku');
    expect(container.textContent).not.toContain('Komedi');
    expect(container.textContent).not.toContain('Dram');

    // All real customization controls remain present with the user's saved values
    const fontSelect = container.querySelector('#theme-font-select') as HTMLSelectElement;
    expect(fontSelect).toBeTruthy();
    expect(fontSelect.value).toBe('Courier Prime');

    const bgColorInput = container.querySelector(
      'input[aria-label="Diyalog Kutusu Zemini renk kodu"]',
    ) as HTMLInputElement;
    expect(bgColorInput.value.toUpperCase()).toBe('#112233');

    const borderColorInput = container.querySelector(
      'input[aria-label="Kenarlık Rengi renk kodu"]',
    ) as HTMLInputElement;
    expect(borderColorInput.value.toUpperCase()).toBe('#445566');

    const textColorInput = container.querySelector(
      'input[aria-label="Metin Rengi renk kodu"]',
    ) as HTMLInputElement;
    expect(textColorInput.value.toUpperCase()).toBe('#DDEEFF');

    const accentColorInput = container.querySelector(
      'input[aria-label="Vurgu Rengi renk kodu"]',
    ) as HTMLInputElement;
    expect(accentColorInput.value.toUpperCase()).toBe('#FFAA00');

    const opacityInput = container.querySelector('#dialogue-opacity') as HTMLInputElement;
    expect(Number(opacityInput.value)).toBeCloseTo(0.84, 2);

    const speedInput = container.querySelector('#theme-typewriter-speed') as HTMLInputElement;
    expect(Number(speedInput.value)).toBe(36);

    // Updating font sends only a partial patch without resetting other theme properties
    act(() => {
      const nativeValueSetter = Object.getOwnPropertyDescriptor(
        HTMLSelectElement.prototype,
        'value',
      )?.set;
      nativeValueSetter?.call(fontSelect, 'Silkscreen');
      fontSelect.dispatchEvent(new Event('change', {bubbles: true}));
    });
    expect(onUpdateTheme).toHaveBeenCalledWith({fontFamily: 'Silkscreen'});
  });

  it('renders Step 3 scene resolution as a read-only badge with no editable dropdown', () => {
    const project = createDefaultProject('tr');
    project.resolution = '1600x900';

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <StepSceneEditor
            theme={project.theme}
            resolution={project.resolution}
            gameLanguage={project.gameLanguage}
            additionalLanguages={project.additionalLanguages}
            languageSwitcherLayout={project.languageSwitcherLayout}
            scenes={project.scenes}
            selectedSceneId={project.selectedSceneId}
            assetMetas={[]}
            assetUrls={{}}
            mediaSettings={project.mediaSettings}
            locations={project.locations ?? []}
            activeCharacterId={null}
            pointPickTarget={null}
            isMotionTesting={false}
            compareState={{holdOriginal: false, splitEnabled: false, splitPercent: 50}}
            onChangeCompareState={() => {}}
            onSetLanguageSwitcherLayout={() => {}}
            onAddAdditionalLanguage={() => false}
            onRemoveAdditionalLanguage={() => {}}
            onSelectCharacter={() => {}}
            onSetPointPickTarget={() => {}}
            onTriggerMotionTest={() => {}}
            onStopMotionTest={() => {}}
            onSelectScene={() => {}}
            onAddScene={() => {}}
            onAddChildScene={() => null}
            onDuplicateScene={() => {}}
            onDeleteScene={() => {}}
            onMoveScene={() => {}}
            onUpdateScene={() => {}}
            onUpdateSceneTranslation={() => {}}
            onAddCharacter={() => null}
            onUpdateCharacter={() => {}}
            onRemoveCharacter={() => {}}
            onAddStageLocation={() => ({
              id: 'loc-1',
              label: 'Test',
              path: 'test/',
              x: 50,
              y: 50,
              builtin: false,
            })}
            onUpdateStageLocation={() => {}}
            onDeleteStageLocation={() => {}}
            onUploadAssetToPool={async () => null}
            onTogglePixelArt={() => {}}
            onUpdateMediaSettings={() => {}}
            onApplyEffect={() => {}}
          />
        </I18nProvider>,
      );
    });

    const badge = container.querySelector('[data-testid="scene-resolution-readonly"]');
    expect(badge).toBeTruthy();
    expect(badge?.textContent).toContain('1600×900 · 16:9');
    expect(container.querySelector('#scene-editor-resolution')).toBeNull();
  });

  it('preserves saved resolution across project validation and propagates into HTML and PWA exports', () => {
    const project = createDefaultProject('tr');
    project.resolution = '1024x768';
    project.mainMenu.gameTitle = 'Kayıp Ada';

    const validated = validateProject(project);
    expect(validated).not.toBeNull();
    expect(validated!.resolution).toBe('1024x768');

    const html = buildStandaloneGameHtml(validated!, {});
    expect(html).toContain('1024');
    expect(html).toContain('768');

    const pwaConfig = createDefaultPwaExportConfig(validated!, 'standalone');
    const manifest = buildPwaManifest({
      project: validated!,
      config: pwaConfig,
      icons: [],
    });
    expect(manifest.name).toBe('Kayıp Ada');
    expect(manifest.orientation).toBeTruthy();

    const pwaHtml = buildStandaloneGameHtml(validated!, {}, '', {}, {mode: 'pwa-package'});
    expect(pwaHtml).toContain('1024');
    expect(pwaHtml).toContain('768');
  });
});
