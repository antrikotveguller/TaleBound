// @vitest-environment jsdom
import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {EditorSettingsModal} from '../components/EditorSettingsModal';
import {GameLanguageSelector} from '../components/GameLanguageSelector';
import {
  getLanguageDirection,
  getLanguageScriptHint,
  isRtlLanguageCode,
} from '../data/turkicLanguages';
import {ALLOWED_GAME_FONT_FAMILIES, sanitizeGameFontFamily} from '../utils/exportSecurity';
import {
  EXPORT_RUNTIME_LABELS,
  resolveExportGameLanguage,
  resolveExportRuntimeLabels,
} from '../utils/export/runtimeLabels';
import {resolveIntlLocale} from '../utils/formatters';
import {
  getPrimaryLanguageOption,
  MAIN_MENU_FACTORY_DEFAULTS,
  WORLD_PRESET_GAME_LANGUAGES,
} from '../utils/gameLanguages';
import {validateProject} from '../utils/projectValidation';
import {
  auditAllUiLanguages,
  extractPlaceholderTokens,
  getAllRegisteredUiLanguageCodes,
  getTotalUiKeys,
  getTranslatableCoreUiKeys,
  getUiFallbackChain,
  getUiLanguageMetadata,
  getUiLanguageVerificationInfo,
  resolveTranslationWithTrace,
  translate,
} from './index';
import {I18nProvider} from './I18nContext';
import {
  clearSavedManualUiLanguage,
  CORE_UI_LANGUAGES,
  detectSystemUiLanguage,
  getInitialUiLanguage,
  getSavedManualUiLanguage,
  isValidUiLanguage,
  resolveCoreUiFallback,
  saveManualUiLanguage,
  sortUiLanguagesWithTurkishFirst,
} from './languageDetection';

const EXPECTED_7_CODES = ['tr', 'az', 'en', 'es', 'fr', 'ru', 'ja'] as const;

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

describe('7-language cleanup and compatibility', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    window.localStorage.clear();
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

  it('registers strictly the 7 active languages with Turkish first and others alphabetical by nativeName', () => {
    const codes = CORE_UI_LANGUAGES.map((l) => l.code);
    expect(codes).toEqual([...EXPECTED_7_CODES]);
    expect(getAllRegisteredUiLanguageCodes()).toEqual([...EXPECTED_7_CODES]);

    const sorted = sortUiLanguagesWithTurkishFirst([...CORE_UI_LANGUAGES].reverse());
    expect(sorted[0].code).toBe('tr');
    expect(sorted.map((item) => item.code)).toEqual([...EXPECTED_7_CODES]);

    expect(WORLD_PRESET_GAME_LANGUAGES.map((l) => l.code)).toEqual([...EXPECTED_7_CODES]);
    expect(Object.keys(MAIN_MENU_FACTORY_DEFAULTS).sort()).toEqual([...EXPECTED_7_CODES].sort());
    expect(Object.keys(EXPORT_RUNTIME_LABELS).sort()).toEqual([...EXPECTED_7_CODES].sort());
  });

  it('rejects all removed/legacy language codes as active UI languages', () => {
    const removedCodes = [
      'otk',
      'bg-x-pomak',
      'sah',
      'ba',
      'cv',
      'crh',
      'gag',
      'kaa',
      'krc',
      'kk',
      'ky',
      'tt',
      'tk',
      'uz',
      'kum',
      'nog',
      'tyv',
      'alt',
      'kjh',
      'de',
      'it',
      'pt',
      'ko',
      'ar',
      'ug',
      'azb',
      'qxq',
      'kmz',
      'klj',
      'aib',
    ];
    for (const code of removedCodes) {
      expect(isValidUiLanguage(code)).toBe(false);
      expect(resolveCoreUiFallback(code)).toBe('tr');
      expect(getUiFallbackChain(code)[0]).toBe('tr');
      expect(resolveIntlLocale(code)).toBe('tr-TR');
      expect(resolveExportRuntimeLabels(code)).toEqual(EXPORT_RUNTIME_LABELS.tr);
      expect(resolveExportGameLanguage(code)).toBe('tr');
    }
  });

  it('defaults system detection and initial language to Turkish', () => {
    expect(detectSystemUiLanguage({})).toBe('tr');
    expect(detectSystemUiLanguage({languages: ['de-DE', 'it-IT']})).toBe('tr');
    expect(detectSystemUiLanguage({languages: ['az-AZ']})).toBe('az');
    expect(detectSystemUiLanguage({languages: ['ru-RU']})).toBe('ru');
    expect(detectSystemUiLanguage({languages: ['en-US']})).toBe('en');
    expect(detectSystemUiLanguage({languages: ['ja-JP']})).toBe('ja');

    clearSavedManualUiLanguage();
    expect(getSavedManualUiLanguage()).toBeNull();
    saveManualUiLanguage('az');
    expect(getInitialUiLanguage()).toBe('az');
    window.localStorage.setItem('talebound_manual_ui_language', 'otk');
    expect(getSavedManualUiLanguage()).toBeNull();
  });

  it('verifies all 7 dictionaries have 100% direct key parity, zero extra keys, and matching placeholders', () => {
    const totalKeys = getTotalUiKeys().length;
    const translatableKeys = getTranslatableCoreUiKeys();
    expect(totalKeys).toBeGreaterThan(900);
    expect(translatableKeys.length).toBeGreaterThan(900);

    const audits = auditAllUiLanguages();
    expect(audits.length).toBe(7);

    for (const info of audits) {
      expect(info.missingKeys).toBe(0);
      expect(info.emptyKeys).toBe(0);
      expect(info.invalidOrExtraKeys).toBe(0);
      expect(info.presentDirectKeys).toBe(translatableKeys.length);
      expect(info.verifiedCoveragePct).toBe(100);
      expect(info.status).toBe('verified');
    }

    for (const code of EXPECTED_7_CODES) {
      if (code === 'tr') continue;
      for (const key of translatableKeys) {
        const src = translate('tr', key);
        const target = translate(code, key);
        expect(extractPlaceholderTokens(target)).toEqual(extractPlaceholderTokens(src));
      }
      const trace = resolveTranslationWithTrace(code, 'steps.next');
      expect(trace.source).toBe('direct');
      expect(trace.resolvedLang).toBe(code);
    }
  });

  it('keeps all 7 active languages LTR with accurate script metadata', () => {
    for (const code of EXPECTED_7_CODES) {
      expect(getLanguageDirection(code)).toBe('ltr');
      expect(isRtlLanguageCode(code)).toBe(false);
    }
    expect(getLanguageScriptHint('tr')).toBe('Latn');
    expect(getLanguageScriptHint('az')).toBe('Latn');
    expect(getLanguageScriptHint('en')).toBe('Latn');
    expect(getLanguageScriptHint('es')).toBe('Latn');
    expect(getLanguageScriptHint('fr')).toBe('Latn');
    expect(getLanguageScriptHint('ru')).toBe('Cyrl');
    expect(getLanguageScriptHint('ja')).toBe('Jpan');
    expect(getUiLanguageMetadata('az').nativeName).toBe('Azərbaycan dili');
    expect(getUiLanguageVerificationInfo('otk').status).toBe('fallback');
    expect(ALLOWED_GAME_FONT_FAMILIES).not.toContain('Noto Sans Old Turkic');
    expect(sanitizeGameFontFamily('Noto Sans Old Turkic')).toBe('Pixelify Sans');
  });

  it('opens legacy projects with removed language codes safely using Turkish UI fallback while preserving user stories and translations', () => {
    const legacy = {
      schemaVersion: 2,
      id: 'active_project',
      currentStep: 3,
      uiLanguage: 'otk',
      gameLanguage: 'sah',
      additionalLanguages: [{code: 'otk', name: 'Göktürkçe'}],
      theme: {fontFamily: 'Noto Sans Old Turkic'},
      scenes: [
        {
          id: 'scene_1',
          title: 'Eski Hikâye',
          speakerName: 'Anlatıcı',
          dialogueText: 'Kullanıcı içeriği korunmalı.',
          translations: {
            otk: {speakerName: 'Bilge', dialogueText: 'Eski çeviri metni'},
            sah: {speakerName: 'Кэпсээччи', dialogueText: 'Сахалыы тиэкис'},
          },
          choices: [
            {
              id: 'c1',
              label: 'Devam et',
              translations: {otk: 'Eski seçenek'},
            },
          ],
        },
      ],
    };

    const validated = validateProject(legacy);
    expect(validated.uiLanguage).toBe('tr');
    expect(validated.theme.fontFamily).toBe('Pixelify Sans');
    expect(validated.scenes[0].dialogueText).toBe('Kullanıcı içeriği korunmalı.');
    expect(validated.scenes[0].translations?.otk?.dialogueText).toBe('Eski çeviri metni');
    expect(validated.scenes[0].translations?.sah?.dialogueText).toBe('Сахалыы тиэкис');
    expect(validated.scenes[0].choices?.[0]?.translations?.otk).toBe('Eski seçenek');
    expect(getPrimaryLanguageOption('sah').code).toBe('sah');
  });

  it('renders only the 7 languages inside EditorSettingsModal dropdown with Turkish first', () => {
    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <EditorSettingsModal
            isOpen
            uiLanguage="tr"
            uiTheme="dark"
            onChangeUiLanguage={() => {}}
            onResetUiLanguageToSystem={() => {}}
            onChangeUiTheme={() => {}}
            onClose={() => {}}
          />
        </I18nProvider>,
      );
    });

    const toggleBtn = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.getAttribute('aria-haspopup') === 'listbox',
    );
    expect(toggleBtn).toBeTruthy();
    act(() => {
      toggleBtn!.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    });

    const options = Array.from(container.querySelectorAll('[role="option"]'));
    expect(options).toHaveLength(7);
    expect(options[0].textContent).toContain('Türkçe');
    expect(options[1].textContent).toContain('Azərbaycan dili');
    expect(options[2].textContent).toContain('English');
    expect(options[3].textContent).toContain('Español');
    expect(options[4].textContent).toContain('Français');
    expect(options[5].textContent).toContain('Русский');
    expect(options[6].textContent).toContain('日本語');
    expect(container.textContent).not.toMatch(/Göktürkçe|Pomak|Саха/i);
  });

  it('renders only the 7 languages inside GameLanguageSelector picker', () => {
    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <GameLanguageSelector
            idPrefix="test"
            label="Oyun Dili"
            gameLanguage="tr"
            onChangeGameLanguage={() => {}}
            t={(key) => translate('tr', key)}
          />
        </I18nProvider>,
      );
    });

    const toggleBtn = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.getAttribute('aria-expanded') === 'false',
    );
    expect(toggleBtn).toBeTruthy();
    act(() => {
      toggleBtn!.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    });

    expect(container.textContent).toContain('Azərbaycan dili');
    expect(container.textContent).toContain('Русский');
    expect(container.textContent).not.toMatch(/Göktürkçe|Deutsch|Pomak|Саха/i);
  });
});
