import type JSZip from 'jszip';

type JsZipConstructor = typeof JSZip;

let cachedJsZipPromise: Promise<JsZipConstructor> | null = null;

/**
 * Lazily loads JSZip so initial studio/player boot never downloads or parses
 * ZIP compression/decompression machinery until backup or export requires it.
 */
export async function loadJsZip(): Promise<JsZipConstructor> {
  if (!cachedJsZipPromise) {
    cachedJsZipPromise = import('jszip')
      .then((mod) => (mod.default ?? mod) as JsZipConstructor)
      .catch((err) => {
        cachedJsZipPromise = null;
        throw err;
      });
  }
  return cachedJsZipPromise;
}
