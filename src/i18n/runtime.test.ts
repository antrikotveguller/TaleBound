import {describe, expect, it} from 'vitest';
import {ensureLocaleLoaded, isLocaleLoaded, translate} from './runtime';
import {loadJsZip} from '../utils/loadJsZip';

describe('lazy i18n runtime and lazy JSZip loader', () => {
  it('loads Turkish synchronously and dynamically loads requested locales on demand', async () => {
    expect(isLocaleLoaded('tr')).toBe(true);
    expect(translate('tr', 'steps.next')).toBe('İleri');

    const [loadedFirst, loadedSecond] = await Promise.all([
      ensureLocaleLoaded('en'),
      ensureLocaleLoaded('en'),
    ]);
    expect(loadedFirst).toBe(true);
    expect(loadedSecond).toBe(true);
    expect(isLocaleLoaded('en')).toBe(true);
    expect(translate('en', 'steps.next')).toBe('Next');
    expect(await ensureLocaleLoaded('unknown-code' as never)).toBe(false);
  });

  it('loads and caches JSZip constructor dynamically', async () => {
    const [Ctor1, Ctor2] = await Promise.all([loadJsZip(), loadJsZip()]);
    expect(Ctor1).toBe(Ctor2);
    const zip = new Ctor1();
    zip.file('hello.txt', 'ok');
    expect(zip.file('hello.txt')).not.toBeNull();
  });
});
