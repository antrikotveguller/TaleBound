// @vitest-environment jsdom
import {act, type ReactElement} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {ErrorBoundary} from '../components/ErrorBoundary';
import {LegalModal} from '../components/LegalModal';
import {createDefaultAboutProfile} from '../data/aboutDefaults';
import {createDefaultProject} from '../data/genreTemplates';
import {getGuideSections} from '../data/guideContent';
import {getLegalDocument} from '../data/legalContent';
import {getLanguageDirection} from '../data/turkicLanguages';
import {resolveExportRuntimeLabels} from '../utils/export/runtimeLabels';
import {formatBytesTr, formatNumberTr, formatTimestampTr, resolveIntlLocale} from '../utils/formatters';
import {BUILTIN_STAGE_LOCATIONS, getLocalizedLocationLabel} from '../utils/virtualFs';
import {az} from './az';
import {INVARIANT_TECHNICAL_KEYS, getTotalUnboundUiStrings} from './coverageAudit';
import {I18nProvider} from './I18nContext';
import {
  extractPlaceholderTokens,
  getTotalUiKeys,
  getTranslatableCoreUiKeys,
  getUiLanguageMetadata,
  getUiLanguageVerificationInfo,
  translate,
  type TranslationTree,
} from './index';
import {tr} from './tr';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

function flattenLeaves(node: unknown, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  if (!node || typeof node !== 'object') return out;
  for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      out[path] = v;
    } else if (v && typeof v === 'object') {
      Object.assign(out, flattenLeaves(v, path));
    }
  }
  return out;
}

function ThrowingChild(): ReactElement {
  throw new Error('Test xətası');
}

describe('Complete Azerbaijani (az) localization', () => {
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
    document.documentElement.lang = 'tr';
    document.documentElement.dir = 'ltr';
  });

  it('covers 100% of tr.ts keys (1201 raw, 1181 translatable + 20 invariants) with identical placeholders and zero empties/extras', () => {
    const trFlat = flattenLeaves(tr as unknown as TranslationTree);
    const azFlat = flattenLeaves(az);
    const rawKeys = getTotalUiKeys();
    const translatableKeys = getTranslatableCoreUiKeys();

    expect(rawKeys.length).toBe(1201);
    expect(translatableKeys.length).toBe(1181);
    expect(Object.keys(azFlat).length).toBe(rawKeys.length);

    for (const key of rawKeys) {
      expect(key in azFlat, `Missing Azerbaijani key: ${key}`).toBe(true);
      expect(azFlat[key].trim().length, `Empty Azerbaijani value: ${key}`).toBeGreaterThan(0);
      expect(extractPlaceholderTokens(azFlat[key])).toEqual(extractPlaceholderTokens(trFlat[key]));
    }

    for (const key of Object.keys(azFlat)) {
      expect(key in trFlat, `Unexpected extra key in az.ts: ${key}`).toBe(true);
    }

    for (const inv of INVARIANT_TECHNICAL_KEYS) {
      expect(azFlat[inv.key]).toBe(inv.value);
    }

    expect(translate('az', 'stepTheme.resetPreset')).toBe('Şablonun İlkin Vəziyyətinə Sıfırla');
  });

  it('registers verified metadata (100% direct) and authentic Azerbaijani orthography', () => {
    const meta = getUiLanguageMetadata('az');
    expect(meta.nativeName).toBe('Azərbaycan dili');
    expect(meta.code).toBe('az');
    expect(meta.intlLocale).toBe('az-AZ');
    expect(meta.primaryScript).toBe('Latn');
    expect(meta.direction).toBe('ltr');

    const info = getUiLanguageVerificationInfo('az');
    expect(info.totalCoreKeys).toBe(1201);
    expect(info.invariantKeys).toBe(20);
    expect(info.totalTranslatableCoreKeys).toBe(1181);
    expect(info.presentDirectKeys).toBe(1181);
    expect(info.missingKeys).toBe(0);
    expect(info.emptyKeys).toBe(0);
    expect(info.invalidOrExtraKeys).toBe(0);
    expect(info.fallbackKeys).toBe(0);
    expect(info.verifiedCoveragePct).toBe(100);
    expect(info.status).toBe('verified');
    expect(getTotalUnboundUiStrings('az')).toBe(206);

    const azFlat = flattenLeaves(az);
    const allAzText = Object.values(azFlat).join('\n');
    expect(allAzText).toContain('ə');
    expect(allAzText).toContain('Ə');
    expect(/[\u0400-\u04FF\u0600-\u06FF\u0C00-\u0C7F]/.test(allAzText)).toBe(false);

    for (const [key, val] of Object.entries(azFlat)) {
      expect(val, `Turkishism "Ana Menü" found at ${key}`).not.toContain('Ana Menü');
      expect(val, `Turkishism "Səs Düzeyi" found at ${key}`).not.toContain('Səs Düzeyi');
      expect(val, `Turkishism "Karakter" found at ${key}`).not.toContain('Karakter');
      expect(val, `Turkishism "Güncəl" found at ${key}`).not.toContain('Güncəl');
      expect(val, `Turkishism "sehirbaz" found at ${key}`).not.toMatch(/sehirbaz/i);
      expect(val, `Turkishism "hovuz" found at ${key}`).not.toMatch(/hovuz/i);
      expect(val, `Turkishism "buton" found at ${key}`).not.toMatch(/\bbuton/i);
    }
  });

  it('resolves az-AZ locale and formats timestamps, numbers, and byte sizes accurately', () => {
    expect(resolveIntlLocale('az')).toBe('az-AZ');
    expect(resolveIntlLocale('az-AZ')).toBe('az-AZ');
    expect(resolveIntlLocale('az-Latn-AZ')).toBe('az-AZ');

    const sampleTs = Date.UTC(2026, 11, 18, 12, 0, 0);
    const formattedTs = formatTimestampTr(sampleTs, 'az');
    expect(formattedTs).toContain('18');
    expect(formattedTs).toMatch(/dek/i);

    expect(formatNumberTr(1234.5, 'az')).toBe('1.234,5');
    expect(formatBytesTr(1536, 'az')).toBe('1,5 KB');
  });

  it('localizes runtime labels, default projects, guides, about defaults, stage locations, legal docs, and ErrorBoundary', () => {
    const rtAz = resolveExportRuntimeLabels('az');
    expect(rtAz.homeBtn).toBe('Əsas Menyu');
    expect(rtAz.volumeLabel).toBe('Səs Səviyyəsi');
    expect(rtAz.waitingMotion).toBe('Personaj hərəkəti tamamlanır...');
    expect(rtAz.clickToContinue).toBe('Davam etmək üçün klikləyin');
    expect(rtAz.noCreditsEntered).toBe('Müəlliflər barədə məlumat hələ daxil edilməyib.');
    expect(rtAz.defaultStartBtn).toBe('Oyuna Başla');

    const azProject = createDefaultProject('az');
    expect(azProject.gameLanguage).toBe('az');
    expect(azProject.mainMenu.settingsButtonText).toBe('Parametrlər');
    expect(azProject.mainMenu.creditsTitle).toBe('Müəlliflər');
    expect(azProject.mainMenu.gameTitle).toBe('');

    const guideAz = getGuideSections('az');
    expect(guideAz).toHaveLength(4);
    expect(guideAz.reduce((sum, sec) => sum + sec.cards.length, 0)).toBe(15);
    expect(guideAz[0].title).toContain('Sürətli Başlanğıc');

    const aboutAz = createDefaultAboutProfile('az');
    expect(aboutAz.badge).toBe('TaleBound Yaradıcısı');
    expect(aboutAz.role).toBe('Tərtibatçı və Vizual Rəssam');
    expect(aboutAz.productionAreas).toHaveLength(4);

    const locLabels = BUILTIN_STAGE_LOCATIONS.map((loc) => getLocalizedLocationLabel(loc, 'az'));
    expect(locLabels).toEqual([
      'Sol',
      'Mərkəz',
      'Sağ',
      'Ön plan',
      'Arxa plan',
      'Səhnədən kənar (Sol)',
      'Səhnədən kənar (Sağ)',
    ]);

    const legalAz = getLegalDocument('az');
    expect(legalAz.metadata.lastUpdatedDate).toBe('18 dekabr 2026');
    expect(legalAz.metadata.jurisdiction).toBe('İstanbul, Türkiyə');
    expect(legalAz.tabSections).toHaveLength(4);

    act(() => {
      root.render(
        <I18nProvider lang="az" onChangeLang={() => {}}>
          <LegalModal isOpen onClose={() => {}} />
        </I18nProvider>,
      );
    });
    expect(container.textContent).toContain('BÖLMƏ 1 — İSTİFADƏ ŞƏRTLƏRİ VƏ LİSENZİYA');
    expect(container.textContent).toContain('18 dekabr 2026');

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    document.documentElement.lang = 'az';
    act(() => {
      root.render(
        <ErrorBoundary>
          <ThrowingChild />
        </ErrorBoundary>,
      );
    });
    consoleErrorSpy.mockRestore();
    expect(container.textContent).toContain('Bu bölmə yüklənərkən xəta yarandı');
    expect(container.textContent).toContain('Yenidən Cəhd Et');
  });

  it('preserves LTR across all 7 active languages and verifies core status', () => {
    expect(getLanguageDirection('az')).toBe('ltr');
    expect(getLanguageDirection('tr')).toBe('ltr');
    expect(getLanguageDirection('ru')).toBe('ltr');
    expect(getLanguageDirection('en')).toBe('ltr');
    expect(getLanguageDirection('es')).toBe('ltr');
    expect(getLanguageDirection('fr')).toBe('ltr');
    expect(getLanguageDirection('ja')).toBe('ltr');

    expect(getUiLanguageVerificationInfo('tr').status).toBe('verified');
    expect(getUiLanguageVerificationInfo('az').status).toBe('verified');
    expect(getUiLanguageVerificationInfo('en').status).toBe('verified');
    expect(getUiLanguageVerificationInfo('ru').status).toBe('verified');
    expect(getUiLanguageVerificationInfo('otk').status).toBe('fallback');
  });
});
