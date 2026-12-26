// @vitest-environment jsdom
import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {getGuideSections, GUIDE_SECTION_ORDER} from '../data/guideContent';
import '../i18n';
import {I18nProvider} from '../i18n/I18nContext';
import type {UiLanguageCode} from '../types/project';
import {GuideModal} from '../components/GuideModal';

const ALL_LANGS: UiLanguageCode[] = ['tr', 'az', 'en', 'es', 'fr', 'ru', 'ja'];

const STALE_PHRASES = [
  'Tür & Tema Şablonu',
  'Tür ve Tema Şablonu',
  'Hazır Tür Şablonları',
  'Şablon Varsayılanına Sıfırla',
  '150 MB',
  'Uygulama Kategorisi seçin',
  'Hazır şablon kartı seç',
];

function setInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', {bubbles: true}));
  input.dispatchEvent(new Event('change', {bubbles: true}));
}

describe('Guide content & GuideModal', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    HTMLElement.prototype.scrollTo = vi.fn();
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('provides all 13 ordered sections with rich non-empty cards in every supported language', () => {
    for (const lang of ALL_LANGS) {
      const sections = getGuideSections(lang);
      expect(sections.map((s) => s.id), `section order mismatch for ${lang}`).toEqual([
        ...GUIDE_SECTION_ORDER,
      ]);
      expect(sections).toHaveLength(13);

      for (const sec of sections) {
        expect(sec.number).toMatch(/^\d{2}$/);
        expect(sec.shortTitle.trim().length).toBeGreaterThan(0);
        expect(sec.title.trim().length).toBeGreaterThan(0);
        expect(sec.intro.trim().length).toBeGreaterThan(0);
        expect(sec.cards.length).toBeGreaterThanOrEqual(2);

        const serialized = JSON.stringify(sec);
        for (const stale of STALE_PHRASES) {
          expect(serialized, `stale phrase "${stale}" found in ${lang}/${sec.id}`).not.toContain(
            stale,
          );
        }
      }
    }
  });

  it('keeps Azerbaijani guide free of Turkishisms', () => {
    const azText = JSON.stringify(getGuideSections('az'));
    expect(azText).not.toMatch(/Ana Menü/i);
    expect(azText).not.toMatch(/Səs Düzeyi/i);
    expect(azText).not.toMatch(/sehirbaz/i);
    expect(azText).not.toMatch(/hovuz/i);
    expect(azText).not.toMatch(/\bbuton/i);
    expect(azText).not.toMatch(/\bKarakter\b/i);
  });

  it('navigates sections via TOC and Prev/Next buttons, supports jumpToStep and live search', () => {
    const onJumpToStep = vi.fn();
    const onClose = vi.fn();

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <GuideModal isOpen onJumpToStep={onJumpToStep} onClose={onClose} />
        </I18nProvider>,
      );
    });

    // Starts on Section 01
    expect(container.textContent).toContain('TaleBound Hakkında');

    // Click Section 03 in desktop TOC sidebar
    const sec3Btn = Array.from(container.querySelectorAll('aside nav button')).find((b) =>
      b.textContent?.includes('Görsel Tasarım'),
    ) as HTMLButtonElement;
    expect(sec3Btn).toBeTruthy();
    act(() => {
      sec3Btn.click();
    });
    expect(container.textContent).toContain('Oyun Çözünürlüğü ve En-Boy Oranı (Tek Merkez)');

    // Jump to Step 1 button works
    const jumpBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Adım 1’e Git'),
    ) as HTMLButtonElement;
    expect(jumpBtn).toBeTruthy();
    act(() => {
      jumpBtn.click();
    });
    expect(onJumpToStep).toHaveBeenCalledWith(1);
    expect(onClose).toHaveBeenCalled();

    // Search filters across all sections
    const searchInput = container.querySelector('aside input[role="searchbox"]') as HTMLInputElement;
    act(() => {
      setInputValue(searchInput, 'offlineStrict');
    });
    expect(container.textContent).toContain('Çevrimdışı Katı Mod');

    // Non-matching search shows empty state & clear button
    act(() => {
      setInputValue(searchInput, 'zzz-nonexistent-term-999');
    });
    expect(container.textContent).toContain('Aramanızla eşleşen rehber bölümü bulunamadı.');

    const clearBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Aramayı Temizle'),
    ) as HTMLButtonElement;
    act(() => {
      clearBtn.click();
    });
    expect(searchInput.value).toBe('');
  });

  it('updates headings and content immediately when UI language switches', () => {
    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <GuideModal isOpen onClose={() => {}} />
        </I18nProvider>,
      );
    });
    expect(container.textContent).toContain('TaleBound Kullanım Kılavuzu');

    act(() => {
      root.render(
        <I18nProvider lang="en" onChangeLang={() => {}}>
          <GuideModal isOpen onClose={() => {}} />
        </I18nProvider>,
      );
    });
    expect(container.textContent).toContain('TaleBound User Guide');
    expect(container.textContent).toContain('About TaleBound');

    act(() => {
      root.render(
        <I18nProvider lang="az" onChangeLang={() => {}}>
          <GuideModal isOpen onClose={() => {}} />
        </I18nProvider>,
      );
    });
    expect(container.textContent).toContain('TaleBound İstifadə Bələdçisi');
    expect(container.textContent).toContain('TaleBound Haqqında');
  });
});
