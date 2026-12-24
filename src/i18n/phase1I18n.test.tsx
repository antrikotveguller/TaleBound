// @vitest-environment jsdom
import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {GameLanguageSelector} from '../components/GameLanguageSelector';
import {IntroSplash} from '../components/IntroSplash';
import {LegalModal} from '../components/LegalModal';
import {useSceneActions} from '../hooks/project/useSceneActions';
import type {TaleboundProject} from '../types/project';
import {formatBytesTr, formatTimestampTr, resolveIntlLocale} from '../utils/formatters';
import {I18nProvider} from './I18nContext';
import {translate} from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

function SceneActionsProbe({
  onReady,
}: {
  onReady: (api: ReturnType<typeof useSceneActions>) => void;
}) {
  const api = useSceneActions({
    setProject: (() => {}) as React.Dispatch<React.SetStateAction<TaleboundProject | null>>,
  });
  onReady(api);
  return null;
}

describe('i18n Phase 1 fixes', () => {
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
  });

  it('IntroSplash switches localized dialog label, skip button, and alt text while keeping the required credit', () => {
    for (const [lang, expectedSkip] of [
      ['tr', 'Atla'],
      ['en', 'Skip'],
      ['ru', 'Пропустить'],
      ['es', 'Omitir'],
      ['fr', 'Passer'],
      ['ja', 'スキップ'],
    ] as const) {
      act(() => {
        root.render(
          <I18nProvider lang={lang} onChangeLang={() => {}}>
            <IntroSplash onComplete={() => {}} />
          </I18nProvider>,
        );
      });

      const dialog = container.querySelector('[role="dialog"]');
      expect(dialog?.getAttribute('aria-label')).toBe(translate(lang, 'splash.dialogLabel'));

      const skipBtn = container.querySelector('button');
      expect(skipBtn?.textContent?.trim()).toBe(expectedSkip);
      expect(skipBtn?.getAttribute('aria-label')).toBe(expectedSkip);

      const img = container.querySelector('img');
      expect(img?.getAttribute('alt')).toBe(translate(lang, 'splash.logoAlt'));
      expect(container.textContent).toContain('Developed by Arif Kılıç · Built with Google AI Studio');
      expect(container.textContent).not.toContain('Devam etmek için tıklayın');
    }
  });

  it('LegalModal localizes Last Updated and Effective Date labels without modifying document body', () => {
    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <LegalModal isOpen onClose={() => {}} />
        </I18nProvider>,
      );
    });
    expect(container.textContent).toContain('Son Güncelleme Tarihi:');
    expect(container.textContent).toContain('Yürürlük Tarihi:');

    for (const [lang, expectedUpdated, expectedEffective, expectedSection] of [
      ['en', 'Last Updated:', 'Effective Date:', 'PART 1 — TERMS OF USE & LICENSE'],
      ['ru', 'Дата последнего обновления:', 'Дата вступления в силу:', 'РАЗДЕЛ 1 — УСЛОВИЯ ИСПОЛЬЗОВАНИЯ И ЛИЦЕНЗИЯ'],
      ['es', 'Última actualización:', 'Fecha de entrada en vigor:', 'PARTE 1 — CONDICIONES DE USO Y LICENCIA'],
      ['fr', 'Dernière mise à jour :', 'Date d’entrée en vigueur :', 'PARTIE 1 — CONDITIONS D’UTILISATION ET LICENCE'],
      ['ja', '最終更新日:', '発効日:', '第1部 — 利用規約およびライセンス'],
    ] as const) {
      act(() => {
        root.render(
          <I18nProvider lang={lang} onChangeLang={() => {}}>
            <LegalModal isOpen onClose={() => {}} />
          </I18nProvider>,
        );
      });
      expect(container.textContent).toContain(expectedUpdated);
      expect(container.textContent).toContain(expectedEffective);
      expect(container.textContent).toContain(expectedSection);
      expect(container.textContent).not.toContain('Son Güncelleme Tarihi:');
      expect(container.textContent).not.toContain('Yürürlük Tarihi:');
      expect(container.textContent).not.toContain('BÖLMƏ 1');
      expect(container.textContent).not.toContain('BÖLÜM 1');
    }
  });

  it('GameLanguageSelector prefers autonym and adapts secondary language names to active UI language', () => {
    const renderSelector = (uiLang: 'tr' | 'en' | 'ru', gameLang: string) => {
      act(() => {
        root.render(
          <I18nProvider lang={uiLang} onChangeLang={() => {}}>
            <GameLanguageSelector
              idPrefix="test"
              label="Language"
              gameLanguage={gameLang}
              onChangeGameLanguage={() => {}}
              t={(k, p) => translate(uiLang, k, p)}
            />
          </I18nProvider>,
        );
      });
      const toggleBtn = Array.from(container.querySelectorAll('button')).find(
        (b) => b.getAttribute('aria-expanded') === 'false',
      );
      if (toggleBtn) {
        act(() => {
          toggleBtn.dispatchEvent(new MouseEvent('click', {bubbles: true}));
        });
      }
    };

    renderSelector('tr', 'az');
    expect(container.textContent).toContain('Türkçe');
    expect(container.textContent).toContain('Azərbaycan dili');
    expect(container.textContent).toContain('Русский');
    expect(container.textContent).not.toContain('Саха тыла');
    expect(container.textContent).not.toContain('Göktürkçe');

    renderSelector('en', 'es');
    expect(container.textContent).toContain('Español');
    expect(container.textContent).toContain('Français');
    expect(container.textContent).toContain('日本語');
    expect(container.textContent).not.toContain('Kazakh');
    expect(container.textContent).not.toContain('Old Turkic');
  });

  it('localizes Custom Location fallback label across core locales and useSceneActions', () => {
    expect(translate('tr', 'locations.customLabel')).toBe('Özel Konum');
    expect(translate('en', 'locations.customLabel')).toBe('Custom Location');
    expect(translate('es', 'locations.customLabel')).toBe('Ubicación personalizada');
    expect(translate('fr', 'locations.customLabel')).toBe('Position personnalisée');
    expect(translate('ja', 'locations.customLabel')).toBe('カスタム位置');
    expect(translate('ru', 'locations.customLabel')).toBe('Пользовательская позиция');

    let api: ReturnType<typeof useSceneActions> | null = null;
    act(() => {
      root.render(
        <SceneActionsProbe
          onReady={(next) => {
            api = next;
          }}
        />,
      );
    });

    document.documentElement.lang = 'en';
    expect(api!.addStageLocation('', '', 50, 50).label).toBe('Custom Location');

    document.documentElement.lang = 'ru';
    expect(api!.addStageLocation('   ', '', 50, 50).label).toBe('Пользовательская позиция');

    document.documentElement.lang = 'tr';
    expect(api!.addStageLocation('', '', 50, 50).label).toBe('Özel Konum');
  });

  it('resolves verified Intl locales and formats timestamps and byte sizes accurately without substituting Bulgarian for Pomak', () => {
    const sampleTs = Date.UTC(2026, 11, 18, 12, 0, 0);

    expect(resolveIntlLocale('ru')).toBe('ru-RU');
    expect(formatTimestampTr(sampleTs, 'ru')).toMatch(/дек/i);

    expect(resolveIntlLocale('az')).toBe('az-AZ');
    expect(resolveIntlLocale('sah')).toBe('tr-TR');
    expect(resolveIntlLocale('tyv')).toBe('tr-TR');
    expect(resolveIntlLocale('bg-x-pomak')).toBe('tr-TR');

    // Unsupported/removed tags safely fall back to Turkish (`tr-TR`) without throwing
    for (const code of ['ar', 'ug', 'azb', 'klj', 'otk', 'crh', 'gag', 'kaa']) {
      const resolved = resolveIntlLocale(code);
      expect(resolved).toBe('tr-TR');
      expect(Intl.DateTimeFormat.supportedLocalesOf([resolved]).length).toBeGreaterThan(0);
      expect(formatTimestampTr(sampleTs, code).length).toBeGreaterThan(0);
    }

    // Decimal separators in byte formatting
    expect(formatBytesTr(1536, 'tr')).toBe('1,5 KB');
    expect(formatBytesTr(1536, 'ru')).toBe('1,5 KB');
    expect(formatBytesTr(1536, 'sah')).toBe('1,5 KB');
    expect(formatBytesTr(1536, 'en')).toBe('1.5 KB');
    expect(formatBytesTr(1536, 'ja')).toBe('1.5 KB');
    expect(formatBytesTr(1536, 'bg-x-pomak')).toBe('1,5 KB');
  });
});
