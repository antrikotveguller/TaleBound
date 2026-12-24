// @vitest-environment jsdom
import fs from 'fs';
import path from 'path';
import {JSDOM} from 'jsdom';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createDefaultProject} from '../data/genreTemplates';
import {sanitizeExternalUrl} from '../data/aboutDefaults';
import {verifyMediaMagicBytes} from './backupSecurityConfig';
import {DEFAULT_VISUAL_EFFECT} from './ditherCatalog';
import {
  clearProcessedVisualCache,
  getDitherCacheStats,
  getOrComputeProcessedVisualUrl,
  terminateDitherWorker,
} from './ditherCache';
import {buildInlineDitherWorkerSource} from './ditherKernelScript';
import {
  buildExportCspContent,
  isSafeRuntimeMediaUrl,
  MAX_RUNTIME_MEDIA_DATA_URI_LENGTH,
} from './exportSecurity';
import {buildStandaloneGameHtml} from './gameExporter';
import {dataUrlToBlob} from '../db/indexedDb';

const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

function loadWorkerHarness() {
  const posted: Array<{msg: unknown; transfer?: unknown[]}> = [];
  const fakeSelf: {
    onmessage: ((ev: {data: unknown}) => void) | null;
    postMessage: (msg: unknown, transfer?: unknown[]) => void;
  } = {
    onmessage: null,
    postMessage(msg: unknown, transfer?: unknown[]) {
      posted.push({msg, transfer});
    },
  };
  const src = buildInlineDitherWorkerSource();
  const factory = new Function('self', src) as (s: typeof fakeSelf) => void;
  factory(fakeSelf);
  return {fakeSelf, posted};
}

describe('Phase 3 application security hardening', () => {
  const originalWorker = globalThis.Worker;
  const originalImage = globalThis.Image;
  const originalImageData = globalThis.ImageData;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    clearProcessedVisualCache();
    terminateDitherWorker();
  });

  afterEach(() => {
    clearProcessedVisualCache();
    terminateDitherWorker();
    globalThis.Worker = originalWorker;
    globalThis.Image = originalImage;
    globalThis.ImageData = originalImageData;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    vi.restoreAllMocks();
  });

  it('rejects dangerous URL schemes, SVG data URIs, and foreign blob origins', () => {
    expect(isSafeRuntimeMediaUrl('javascript:alert(1)', 'image')).toBe(false);
    expect(isSafeRuntimeMediaUrl('vbscript:msgbox(1)', 'image')).toBe(false);
    expect(isSafeRuntimeMediaUrl('data:text/html;base64,PHNjcmlwdD48L3NjcmlwdD4=', 'image')).toBe(false);
    expect(isSafeRuntimeMediaUrl('data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+', 'image')).toBe(false);
    expect(isSafeRuntimeMediaUrl('blob:https://evil.example/1234', 'image')).toBe(false);
    expect(isSafeRuntimeMediaUrl(`blob:${window.location.origin}/safe-id`, 'image')).toBe(true);
    expect(isSafeRuntimeMediaUrl('blob:null/sandbox-id', 'image')).toBe(true);
    expect(isSafeRuntimeMediaUrl(VALID_PNG_DATA_URL, 'image')).toBe(true);
    expect(isSafeRuntimeMediaUrl('assets/safe_bg.png', 'image')).toBe(true);

    const oversizedDataUri = `data:image/png;base64,${'A'.repeat(MAX_RUNTIME_MEDIA_DATA_URI_LENGTH)}`;
    expect(isSafeRuntimeMediaUrl(oversizedDataUri, 'image')).toBe(false);
  });

  it('blocks SVG/HTML payloads and spoofed MIME signatures in media verification and dataUrlToBlob', async () => {
    const svgPayload = new TextEncoder().encode('<svg onload="alert(1)"><script>alert(1)</script></svg>');
    expect(() => verifyMediaMagicBytes(svgPayload, 'image/png', 'image', 'trap.png')).toThrow();
    expect(() => verifyMediaMagicBytes(svgPayload, 'image/svg+xml', 'image', 'trap.svg')).toThrow();

    const htmlPayload = new TextEncoder().encode('<!doctype html><script>alert(1)</script>');
    expect(() => verifyMediaMagicBytes(htmlPayload, 'image/jpeg', 'image', 'trap.jpg')).toThrow();
    expect(() => verifyMediaMagicBytes(htmlPayload, 'audio/mpeg', 'audio', 'trap.mp3')).toThrow();

    const svgDataUrl = `data:image/svg+xml;base64,${btoa('<svg onload="alert(1)"></svg>')}`;
    await expect(dataUrlToBlob(svgDataUrl, 'image/svg+xml', 'image')).rejects.toThrow();

    const emptyDataUrl = 'data:image/png;base64,';
    await expect(dataUrlToBlob(emptyDataUrl, 'image/png', 'image')).rejects.toThrow();

    const validBlob = await dataUrlToBlob(VALID_PNG_DATA_URL, 'image/png', 'image');
    expect(validBlob.type).toBe('image/png');
    expect(validBlob.size).toBeGreaterThan(0);
  });

  it('validates incoming messages, bounds, effect config, and palette in the inline dither Worker', () => {
    const {fakeSelf, posted} = loadWorkerHarness();
    expect(typeof fakeSelf.onmessage).toBe('function');

    // Non-object / array / bad ID messages must be silently ignored
    fakeSelf.onmessage!({data: null});
    fakeSelf.onmessage!({data: []});
    fakeSelf.onmessage!({data: {id: -1}});
    fakeSelf.onmessage!({data: {id: Number.NaN}});
    fakeSelf.onmessage!({data: {id: '1'}});
    expect(posted).toHaveLength(0);

    // Invalid / oversized dimensions
    fakeSelf.onmessage!({data: {id: 1, width: 0, height: 10, buffer: new ArrayBuffer(0), effect: {}}});
    fakeSelf.onmessage!({data: {id: 2, width: 9000, height: 2, buffer: new ArrayBuffer(0), effect: {}}});
    fakeSelf.onmessage!({data: {id: 3, width: 5000, height: 5000, buffer: new ArrayBuffer(0), effect: {}}});
    expect(posted).toHaveLength(3);
    for (const p of posted) {
      expect((p.msg as {error?: string}).error).toMatch(/dimensions/i);
    }

    // Buffer type / byteLength mismatch
    posted.length = 0;
    fakeSelf.onmessage!({data: {id: 4, width: 2, height: 2, buffer: 'not-a-buffer', effect: {}}});
    fakeSelf.onmessage!({data: {id: 5, width: 2, height: 2, buffer: new ArrayBuffer(8), effect: {}}});
    expect(posted).toHaveLength(2);
    for (const p of posted) {
      expect((p.msg as {error?: string}).error).toMatch(/buffer/i);
    }

    // Invalid effect object
    posted.length = 0;
    fakeSelf.onmessage!({data: {id: 6, width: 2, height: 2, buffer: new ArrayBuffer(16), effect: null}});
    expect(posted).toHaveLength(1);
    expect((posted[0].msg as {error?: string}).error).toMatch(/effect/i);

    // Valid payload with extreme effect values & malicious palette strings is safely clamped and processed
    posted.length = 0;
    const pixels = new Uint8ClampedArray([
      255, 0, 0, 255, 0, 255, 0, 255,
      0, 0, 255, 255, 255, 255, 255, 255,
    ]);
    fakeSelf.onmessage!({
      data: {
        id: 7,
        width: 2,
        height: 2,
        buffer: pixels.buffer,
        effect: {
          algorithm: 'bayer4x4',
          paletteId: 'custom',
          pixelSize: 999999,
          chromaticShift: 999999,
          scanlineSpacing: 0,
          rgbLevels: 999,
        },
        paletteHexList: ['#000000', 'javascript:alert(1)', '#FFFFFF'],
      },
    });
    expect(posted).toHaveLength(1);
    const okMsg = posted[0].msg as {id: number; width: number; height: number; buffer: ArrayBuffer; error?: string};
    expect(okMsg.error).toBeUndefined();
    expect(okMsg.id).toBe(7);
    expect(okMsg.width).toBe(2);
    expect(okMsg.height).toBe(2);
    expect(okMsg.buffer).toBeInstanceOf(ArrayBuffer);
    expect(okMsg.buffer.byteLength).toBe(16);
  });

  it('rejects malformed worker replies and falls back safely without crashing ditherCache', async () => {
    const createObjSpy = vi.fn(() => 'blob:mock-fallback/1');
    const revokeObjSpy = vi.fn();
    URL.createObjectURL = createObjSpy;
    URL.revokeObjectURL = revokeObjSpy;

    class MockBadReplyWorker {
      onmessage: ((ev: {data: unknown}) => void) | null = null;
      onerror: (() => void) | null = null;
      onmessageerror: (() => void) | null = null;
      postMessage(msg: {id: number}) {
        queueMicrotask(() => {
          // Malformed reply: mismatched dimensions and short ArrayBuffer
          this.onmessage?.({
            data: {id: msg.id, width: 99, height: 99, buffer: new ArrayBuffer(4)},
          });
        });
      }
      terminate() {}
    }

    globalThis.Worker = MockBadReplyWorker as unknown as typeof Worker;

    class OkImage {
      crossOrigin = '';
      naturalWidth = 2;
      naturalHeight = 2;
      width = 2;
      height = 2;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    globalThis.Image = OkImage as unknown as typeof Image;

    globalThis.ImageData = class FakeImageData {
      data: Uint8ClampedArray;
      width: number;
      height: number;
      constructor(data: Uint8ClampedArray, width: number, height: number) {
        this.data = data;
        this.width = width;
        this.height = height;
      }
    } as unknown as typeof ImageData;

    const fakeCtx = {
      imageSmoothingEnabled: true,
      drawImage: vi.fn(),
      getImageData: vi.fn(() => ({
        data: new Uint8ClampedArray(16).fill(128),
        width: 2,
        height: 2,
      })),
      putImageData: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      fakeCtx as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (cb) {
      cb(new Blob([new Uint8Array([1, 2, 3])], {type: 'image/png'}));
    });

    const url = await getOrComputeProcessedVisualUrl({
      sourceKey: 'bad_reply_test',
      sourceUrl: VALID_PNG_DATA_URL,
      effect: {...DEFAULT_VISUAL_EFFECT, algorithm: 'bayer4x4'},
    });
    expect(url).toBe('blob:mock-fallback/1');
    expect(fakeCtx.putImageData).toHaveBeenCalledTimes(1);
    const outArg = fakeCtx.putImageData.mock.calls[0][0] as {width: number; height: number; data: Uint8ClampedArray};
    expect(outArg.width).toBe(2);
    expect(outArg.height).toBe(2);
    expect(outArg.data.byteLength).toBe(16);
    clearProcessedVisualCache();
    expect(revokeObjSpy).toHaveBeenCalledWith('blob:mock-fallback/1');
    expect(getDitherCacheStats().entries).toBe(0);
  });

  it('rejects unsafe image sources and oversized decoded dimensions in ditherCache', async () => {
    await expect(
      getOrComputeProcessedVisualUrl({
        sourceKey: 'unsafe_src',
        sourceUrl: 'javascript:alert(1)',
        effect: {...DEFAULT_VISUAL_EFFECT, pixelSize: 2},
      }),
    ).rejects.toThrow(/Güvensiz|desteklenmeyen/i);

    await expect(
      getOrComputeProcessedVisualUrl({
        sourceKey: 'svg_src',
        sourceUrl: 'data:image/svg+xml;base64,PHN2Zy8+',
        effect: {...DEFAULT_VISUAL_EFFECT, pixelSize: 2},
      }),
    ).rejects.toThrow(/Güvensiz|desteklenmeyen/i);

    class HugeImage {
      crossOrigin = '';
      naturalWidth = 20000;
      naturalHeight = 20000;
      width = 20000;
      height = 20000;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    globalThis.Image = HugeImage as unknown as typeof Image;

    await expect(
      getOrComputeProcessedVisualUrl({
        sourceKey: 'huge_img',
        sourceUrl: VALID_PNG_DATA_URL,
        effect: {...DEFAULT_VISUAL_EFFECT, algorithm: 'bayer4x4'},
      }),
    ).rejects.toThrow(/sınırını aşıyor/i);
  });

  it('enforces hardened CSP and security headers across hosting configs, vite config, and exports', () => {
    const rootDir = process.cwd();
    const headersFile = fs.readFileSync(path.join(rootDir, 'public/_headers'), 'utf8');
    const vercelFile = JSON.parse(fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8')) as {
      headers: Array<{source: string; headers: Array<{key: string; value: string}>}>;
    };
    const viteConfig = fs.readFileSync(path.join(rootDir, 'vite.config.ts'), 'utf8');

    for (const cspSource of [headersFile, viteConfig]) {
      expect(cspSource).toContain("frame-src 'none'");
      expect(cspSource).toContain("object-src 'none'");
      expect(cspSource).not.toContain("'unsafe-eval'");
      expect(cspSource).not.toContain("'unsafe-inline'");
    }
    expect(headersFile).toContain('Cross-Origin-Opener-Policy: same-origin');
    expect(headersFile).toContain('Cross-Origin-Resource-Policy: same-origin');
    expect(headersFile).toContain("frame-ancestors 'none'");

    const rootHeaders = vercelFile.headers.find((h) => h.source === '/(.*)')?.headers ?? [];
    const headerMap = new Map(rootHeaders.map((h) => [h.key, h.value]));
    expect(headerMap.get('Cross-Origin-Opener-Policy')).toBe('same-origin');
    expect(headerMap.get('Cross-Origin-Resource-Policy')).toBe('same-origin');
    expect(headerMap.get('Content-Security-Policy')).toContain("frame-src 'none'");
    expect(headerMap.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
    expect(headerMap.get('Content-Security-Policy')).not.toContain("'unsafe-inline'");
    expect(headerMap.get('Content-Security-Policy')).not.toContain("'unsafe-eval'");

    const exportCsp = buildExportCspContent({mode: 'zip-package', allowGoogleFonts: false});
    expect(exportCsp).toContain("worker-src 'none'");
    expect(exportCsp).toContain("frame-src 'none'");
    expect(exportCsp).toContain("default-src 'none'");
    expect(exportCsp).not.toContain("'unsafe-inline'");
    expect(exportCsp).not.toContain("'unsafe-eval'");
  });

  it('rejects prototype-polluting language keys and malicious blob URLs inside exported runtime', () => {
    const project = createDefaultProject('tr');
    project.mainMenu.backgroundAssetId = 'bad_foreign_blob';
    project.scenes[0].speakerName = '__proto__';
    project.scenes[0].dialogueText = '<img src=x onerror="window.__xss=99">';

    const html = buildStandaloneGameHtml(project, {
      bad_foreign_blob: {url: 'blob:https://evil.example/payload', pixelArt: false},
    });
    expect(html).not.toContain('evil.example');

    const dom = new JSDOM(html, {
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      url: 'https://talebound.local/game.html',
      beforeParse(win: Window & Record<string, unknown>) {
        win.__xss = 0;
        const proto = (win.HTMLMediaElement as {prototype?: {pause?: () => void; play?: () => Promise<void>}})
          ?.prototype;
        if (proto) {
          proto.pause = () => {};
          proto.play = () => Promise.resolve();
        }
      },
    });
    try {
      const win = dom.window as unknown as {__xss?: number};
      expect(win.__xss).toBe(0);
      expect(dom.window.document.querySelectorAll('img[src="x"]')).toHaveLength(0);
    } finally {
      dom.window.close();
    }
  });

  it('sanitizes external links and enforces safe target=_blank rel attributes in modal sources', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(sanitizeExternalUrl('https://user:pass@example.com')).toBe('');
    expect(sanitizeExternalUrl('https://github.com/antrikotveguller')).toBe(
      'https://github.com/antrikotveguller',
    );
    expect(sanitizeExternalUrl('mailto:team@example.com')).toBe('mailto:team@example.com');

    const rootDir = process.cwd();
    const legalSrc = fs.readFileSync(path.join(rootDir, 'src/components/LegalModal.tsx'), 'utf8');
    const aboutSrc = fs.readFileSync(
      path.join(rootDir, 'src/components/AboutContactModal.tsx'),
      'utf8',
    );
    expect(legalSrc).toContain('rel="noopener noreferrer"');
    expect(aboutSrc).toContain("noopener noreferrer");
  });
});
