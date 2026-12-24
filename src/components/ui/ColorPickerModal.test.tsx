// @vitest-environment jsdom
import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {I18nProvider} from '../../i18n/I18nContext';
import {ColorPickerField} from './ColorPickerField';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

function setInputValue(input: HTMLInputElement, nextValue: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, nextValue);
  input.dispatchEvent(new Event('input', {bubbles: true}));
  input.dispatchEvent(new Event('change', {bubbles: true}));
}

describe('ColorPickerField & ColorPickerModal', () => {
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
    document.body.style.overflow = '';
  });

  it('opens custom modal, preserves original color on Cancel/Escape, and commits on Apply', () => {
    const onChange = vi.fn();

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <ColorPickerField
            id="test-color"
            label="Diyalog Rengi"
            value="#112233"
            onChange={onChange}
          />
        </I18nProvider>,
      );
    });

    // Zero native OS color input
    expect(container.querySelector('input[type="color"]')).toBeNull();

    // Open modal
    const swatchBtn = container.querySelector('#test-color') as HTMLButtonElement;
    act(() => {
      swatchBtn.click();
    });

    const modal = document.body.querySelector('[data-testid="color-picker-modal"]');
    expect(modal).toBeTruthy();
    expect(modal?.textContent).toContain('#112233');

    // Change HEX inside modal and click Cancel — must NOT call onChange
    const hexInput = modal!.querySelector('input[type="text"]') as HTMLInputElement;
    act(() => {
      setInputValue(hexInput, '#AA5500');
    });
    expect(modal!.querySelector('[data-testid="color-picker-new"]')?.textContent).toContain('#AA5500');
    expect(modal!.querySelector('[data-testid="color-picker-previous"]')?.textContent).toContain(
      '#112233',
    );
    expect(onChange).not.toHaveBeenCalled();

    // Revert via Previous swatch button
    const prevBtn = modal!.querySelector('[data-testid="color-picker-previous"]') as HTMLButtonElement;
    act(() => {
      prevBtn.click();
    });
    expect(modal!.querySelector('[data-testid="color-picker-new"]')?.textContent).toContain('#112233');

    // Set a new value via RGB tab and Cancel
    const rgbTab = Array.from(modal!.querySelectorAll('[role="tab"]')).find((b) =>
      b.textContent?.toLowerCase().includes('rgb'),
    ) as HTMLButtonElement;
    act(() => {
      rgbTab.click();
    });
    const rgbInputs = modal!.querySelectorAll<HTMLInputElement>('input[type="number"]');
    expect(rgbInputs).toHaveLength(3);
    act(() => {
      setInputValue(rgbInputs[0], '255');
      setInputValue(rgbInputs[1], '0');
      setInputValue(rgbInputs[2], '0');
    });
    expect(modal!.querySelector('[data-testid="color-picker-new"]')?.textContent).toContain('#FF0000');

    const cancelBtn = Array.from(modal!.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'İptal',
    ) as HTMLButtonElement;
    act(() => {
      cancelBtn.click();
    });
    expect(document.body.querySelector('[data-testid="color-picker-modal"]')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();

    // Re-open, select a curated palette swatch, switch to HSL tab, and Apply
    act(() => {
      swatchBtn.click();
    });
    const modal2 = document.body.querySelector('[data-testid="color-picker-modal"]')!;
    const presetSwatch = modal2.querySelector('button[aria-label="#D99B26"]') as HTMLButtonElement;
    expect(presetSwatch).toBeTruthy();
    act(() => {
      presetSwatch.click();
    });

    const hslTab = Array.from(modal2.querySelectorAll('[role="tab"]')).find((b) =>
      b.textContent?.toLowerCase().includes('hsl'),
    ) as HTMLButtonElement;
    act(() => {
      hslTab.click();
    });
    expect(modal2.querySelectorAll('input[type="number"]')).toHaveLength(3);

    const applyBtn = modal2.querySelector('[data-testid="color-picker-apply"]') as HTMLButtonElement;
    act(() => {
      applyBtn.click();
    });
    expect(onChange).toHaveBeenCalledWith('#D99B26');
    expect(document.body.querySelector('[data-testid="color-picker-modal"]')).toBeNull();
  });

  it('closes on Escape key without mutating the color', () => {
    const onChange = vi.fn();

    act(() => {
      root.render(
        <I18nProvider lang="tr" onChangeLang={() => {}}>
          <ColorPickerField id="esc-color" label="Vurgu" value="#224466" onChange={onChange} />
        </I18nProvider>,
      );
    });

    act(() => {
      (container.querySelector('#esc-color') as HTMLButtonElement).click();
    });
    expect(document.body.querySelector('[data-testid="color-picker-modal"]')).toBeTruthy();

    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    });
    expect(document.body.querySelector('[data-testid="color-picker-modal"]')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});
