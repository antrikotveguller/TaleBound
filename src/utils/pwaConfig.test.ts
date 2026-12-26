import fs from 'fs';
import path from 'path';
import vm from 'vm';
import zlib from 'zlib';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {UI_THEMES} from './uiThemes';
import {
  registerTaleBoundServiceWorker,
  unregisterTaleBoundServiceWorkers,
} from './swRegistration';

function readPngMetadata(filePath: string): {
  width: number;
  height: number;
  colorType: number;
  cornerPixel: [number, number, number, number];
} {
  const buf = fs.readFileSync(filePath);
  const pngSig = '89504e470d0a1a0a';
  expect(buf.subarray(0, 8).toString('hex')).toBe(pngSig);
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idat: Buffer[] = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === 'IDAT') {
      idat.push(data);
    }
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = colorType === 6 ? 4 : 3;
  // Filter byte at raw[0] === 0 for row 0
  const r = raw[1];
  const g = raw[2];
  const b = raw[3];
  const a = bpp === 4 ? raw[4] : 255;
  return {
    width,
    height,
    colorType,
    cornerPixel: [r, g, b, a],
  };
}

describe('PWA manifest, icons, hosting config, theme-init parity, and SW update flow', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('manifest.webmanifest is valid JSON with separated any/maskable icons and real PNG dimensions', () => {
    const manifestPath = path.resolve(process.cwd(), 'public/manifest.webmanifest');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      id?: string;
      name?: string;
      short_name?: string;
      description?: string;
      start_url?: string;
      scope?: string;
      lang?: string;
      display?: string;
      orientation?: string;
      theme_color?: string;
      background_color?: string;
      icons?: Array<{src: string; sizes: string; type: string; purpose?: string}>;
    };

    expect(manifest.id).toBe('/TaleBound/');
    expect(manifest.start_url).toBe('/TaleBound/');
    expect(manifest.scope).toBe('/TaleBound/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.name).toBe('TaleBound');
    expect(manifest.short_name).toBe('TaleBound');
    expect(manifest.short_name!.length).toBeLessThanOrEqual(12);
    expect(manifest.description?.length).toBeGreaterThan(0);
    expect(manifest.lang).toBe('tr');
    expect(manifest.theme_color).toBe('#090B11');
    expect(manifest.background_color).toBe('#090B11');

    const icons = manifest.icons ?? [];
    expect(icons.length).toBeGreaterThanOrEqual(3);
    for (const icon of icons) {
      expect(icon.purpose).not.toBe('any maskable');
      expect(icon.type).toBe('image/png');
      expect(icon.src.startsWith('/TaleBound/icons/')).toBe(true);
      const relSrc = icon.src.replace(/^\/TaleBound\//, '');
      const fullPath = path.resolve(process.cwd(), 'public', relSrc);
      expect(fs.existsSync(fullPath), `Missing icon file: ${icon.src}`).toBe(true);
      const meta = readPngMetadata(fullPath);
      expect(`${meta.width}x${meta.height}`).toBe(icon.sizes);
      if (icon.purpose === 'any') {
        expect(meta.colorType).toBe(6);
        expect(meta.cornerPixel[3]).toBe(0);
      } else if (icon.purpose === 'maskable') {
        expect(meta.cornerPixel).toEqual([9, 11, 17, 255]);
      }
    }

    expect(icons.some((i) => i.purpose === 'any' && i.sizes === '192x192')).toBe(true);
    expect(icons.some((i) => i.purpose === 'any' && i.sizes === '512x512')).toBe(true);
    expect(icons.some((i) => i.purpose === 'maskable' && i.sizes === '512x512')).toBe(true);

    const appleIconPath = path.resolve(process.cwd(), 'public/icons/apple-touch-icon.png');
    const appleMeta = readPngMetadata(appleIconPath);
    expect({width: appleMeta.width, height: appleMeta.height}).toEqual({width: 180, height: 180});
    expect(appleMeta.cornerPixel).toEqual([9, 11, 17, 255]);

    const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(indexHtml).toContain('viewport-fit=cover');
    expect(indexHtml).toContain('<meta name="theme-color" content="#090B11" />');
    expect(indexHtml).toContain('%BASE_URL%manifest.webmanifest');
    expect(indexHtml).toContain('%BASE_URL%icons/apple-touch-icon.png');
    expect(indexHtml).toContain('%BASE_URL%theme-init.js');
    expect(indexHtml).toContain('%BASE_URL%boot-guard.js');
  });

  it('hosting configs preserve Phase 3 security headers and add SPA fallback + Cache-Control rules', () => {
    const redirects = fs.readFileSync(path.resolve(process.cwd(), 'public/_redirects'), 'utf8');
    expect(redirects).toMatch(/\/\*\s+\/index\.html\s+200/);

    const headers = fs.readFileSync(path.resolve(process.cwd(), 'public/_headers'), 'utf8');
    expect(headers).toContain("frame-src 'none'");
    expect(headers).toContain('Cross-Origin-Opener-Policy: same-origin');
    expect(headers).toContain('Cross-Origin-Resource-Policy: same-origin');
    expect(headers).toContain('Cache-Control: no-cache, no-store, must-revalidate');
    expect(headers).toContain('/assets/*');
    expect(headers).toContain('public, max-age=31536000, immutable');
    expect(headers).toContain('/manifest.webmanifest');
    expect(headers).toContain('/theme-init.js');
    expect(headers).toContain('/boot-guard.js');

    const vercel = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8')) as {
      headers: Array<{source: string; headers: Array<{key: string; value: string}>}>;
      rewrites?: Array<{source: string; destination: string}>;
    };
    const rootHeaders = vercel.headers.find((h) => h.source === '/(.*)')?.headers ?? [];
    const csp = rootHeaders.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
    expect(csp).toContain("frame-src 'none'");
    expect(csp).toContain("worker-src 'self' blob:");
    expect(rootHeaders.some((h) => h.key === 'Cross-Origin-Opener-Policy' && h.value === 'same-origin')).toBe(true);
    expect(vercel.headers.some((h) => h.source === '/assets/(.*)')).toBe(true);
    expect(vercel.headers.some((h) => h.source === '/manifest.webmanifest')).toBe(true);
    expect(vercel.headers.some((h) => h.source === '/boot-guard.js')).toBe(true);
    expect(vercel.rewrites?.some((r) => r.destination === '/index.html')).toBe(true);
    const rewriteSource = vercel.rewrites?.[0]?.source ?? '';
    expect(rewriteSource).toContain('assets/');
    expect(rewriteSource).toContain('sw\\.js');
  });

  it('public/theme-init.js darkMap stays in 1:1 sync with UI_THEMES', () => {
    const source = fs.readFileSync(path.resolve(process.cwd(), 'public/theme-init.js'), 'utf8');
    const storage = new Map<string, string>();
    for (const theme of UI_THEMES) {
      storage.set('talebound_ui_theme', theme.id);
      const classSet = new Set<string>();
      const root = {
        dataset: {} as Record<string, string>,
        lang: 'tr',
        classList: {
          toggle: (name: string, force: boolean) => {
            if (force) classSet.add(name);
            else classSet.delete(name);
          },
        },
      };
      vm.runInNewContext(source, {
        document: {documentElement: root},
        window: {
          localStorage: {
            getItem: (k: string) => storage.get(k) ?? null,
          },
        },
      });
      expect(root.dataset.tbBooting).toBe('1');
      expect(root.dataset.uiTheme).toBe(theme.id);
      expect(classSet.has('dark')).toBe(theme.isDark);
    }
  });

  it('registerTaleBoundServiceWorker resolves relative ./ baseUrl to GitHub Pages subdirectory scope cleanly', async () => {
    const registerMock = vi.fn(async () => ({
      waiting: null,
      installing: null,
      update: vi.fn(async () => {}),
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    vi.stubGlobal('window', {
      location: {
        protocol: 'https:',
        href: 'https://antrikotveguller.github.io/TaleBound/',
        reload: vi.fn(),
      },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('navigator', {
      onLine: true,
      serviceWorker: {
        controller: null,
        register: registerMock,
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    });
    vi.stubGlobal('document', {
      readyState: 'complete',
      visibilityState: 'visible',
      querySelector: (selector: string) =>
        selector === 'link[rel="manifest"]'
          ? {href: 'https://antrikotveguller.github.io/TaleBound/manifest.webmanifest'}
          : null,
      addEventListener: () => {},
      removeEventListener: () => {},
    });

    const handle = registerTaleBoundServiceWorker({baseUrl: './'});
    await Promise.resolve();
    await Promise.resolve();

    expect(registerMock).toHaveBeenCalledWith('/TaleBound/sw.js', {
      scope: '/TaleBound/',
      updateViaCache: 'none',
    });
    handle.dispose();
  });

  it('registerTaleBoundServiceWorker handles unsupported/error safely and only reloads after explicit applyUpdate()', async () => {
    const swListeners = new Map<string, Array<() => void>>();
    const regListeners = new Map<string, Array<() => void>>();
    const workerListeners = new Map<string, Array<() => void>>();
    const postMessage = vi.fn();

    const waitingWorker = {
      state: 'installed',
      postMessage,
      addEventListener: (ev: string, cb: () => void) => {
        workerListeners.set(ev, [...(workerListeners.get(ev) ?? []), cb]);
      },
      removeEventListener: () => {},
    } as unknown as ServiceWorker;

    const fakeReg = {
      waiting: waitingWorker,
      installing: null,
      update: vi.fn(async () => {}),
      addEventListener: (ev: string, cb: () => void) => {
        regListeners.set(ev, [...(regListeners.get(ev) ?? []), cb]);
      },
      removeEventListener: () => {},
    } as unknown as ServiceWorkerRegistration;

    const registerMock = vi.fn(async () => fakeReg);
    const swContainer = {
      controller: {},
      register: registerMock,
      addEventListener: (ev: string, cb: () => void) => {
        swListeners.set(ev, [...(swListeners.get(ev) ?? []), cb]);
      },
      removeEventListener: () => {},
    };

    vi.stubGlobal('window', {
      location: {protocol: 'https:', reload: vi.fn()},
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('navigator', {
      onLine: true,
      serviceWorker: swContainer,
    });
    vi.stubGlobal('document', {
      readyState: 'complete',
      visibilityState: 'visible',
      addEventListener: () => {},
      removeEventListener: () => {},
    });

    const onUpdateAvailable = vi.fn();
    const onControllerReload = vi.fn();

    const handle = registerTaleBoundServiceWorker({
      baseUrl: '/app/',
      onUpdateAvailable,
      onControllerReload,
    });

    await Promise.resolve();
    await Promise.resolve();

    expect(registerMock).toHaveBeenCalledWith('/app/sw.js', {scope: '/app/', updateViaCache: 'none'});
    expect(onUpdateAvailable).toHaveBeenCalledTimes(1);
    expect(onControllerReload).not.toHaveBeenCalled();

    // Unprompted controllerchange must NOT auto-reload
    for (const cb of swListeners.get('controllerchange') ?? []) cb();
    expect(onControllerReload).not.toHaveBeenCalled();

    // Explicit user applyUpdate posts SKIP_WAITING and allows exactly one reload
    expect(handle.applyUpdate()).toBe(true);
    expect(postMessage).toHaveBeenCalledWith({type: 'SKIP_WAITING'});
    for (const cb of swListeners.get('controllerchange') ?? []) cb();
    for (const cb of swListeners.get('controllerchange') ?? []) cb();
    expect(onControllerReload).toHaveBeenCalledTimes(1);

    handle.dispose();

    // Registration failure must NOT throw or block app boot
    const onRegisterError = vi.fn();
    registerMock.mockRejectedValueOnce(new Error('SW denied'));
    const failHandle = registerTaleBoundServiceWorker({
      baseUrl: '/',
      onRegisterError,
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(onRegisterError).toHaveBeenCalledTimes(1);
    failHandle.dispose();
  });

  it('unregisterTaleBoundServiceWorkers only unregisters /TaleBound/ and never touches sibling GitHub Pages apps', async () => {
    const taleboundUnreg = vi.fn(async () => true);
    const biteGrindUnreg = vi.fn(async () => true);
    const pairWireUnreg = vi.fn(async () => true);
    const scratchBoxUnreg = vi.fn(async () => true);

    vi.stubGlobal('window', {
      location: {protocol: 'https:', href: 'https://antrikotveguller.github.io/TaleBound/'},
    });
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistrations: vi.fn(async () => [
          {scope: 'https://antrikotveguller.github.io/TaleBound/', unregister: taleboundUnreg},
          {scope: 'https://antrikotveguller.github.io/BiteGrind/', unregister: biteGrindUnreg},
          {scope: 'https://antrikotveguller.github.io/PairWire-P2P/', unregister: pairWireUnreg},
          {scope: 'https://antrikotveguller.github.io/ScratchBox/', unregister: scratchBoxUnreg},
        ]),
      },
    });

    await unregisterTaleBoundServiceWorkers('/TaleBound/');
    expect(taleboundUnreg).toHaveBeenCalledTimes(1);
    expect(biteGrindUnreg).not.toHaveBeenCalled();
    expect(pairWireUnreg).not.toHaveBeenCalled();
    expect(scratchBoxUnreg).not.toHaveBeenCalled();
  });

  it('public/boot-guard.js clearCachesAndReload isolates SW unregister and cache deletion to TaleBound', async () => {
    const source = fs.readFileSync(path.resolve(process.cwd(), 'public/boot-guard.js'), 'utf8');
    const taleboundUnreg = vi.fn(async () => true);
    const biteGrindUnreg = vi.fn(async () => true);
    const deletedCaches: string[] = [];
    const reload = vi.fn();

    const sandboxWindow: Record<string, unknown> = {
      location: {
        origin: 'https://antrikotveguller.github.io',
        href: 'https://antrikotveguller.github.io/TaleBound/',
        reload,
      },
      addEventListener: () => {},
      setTimeout: () => 1,
      clearTimeout: () => {},
    };

    vm.runInNewContext(source, {
      window: sandboxWindow,
      document: {
        readyState: 'complete',
        documentElement: {lang: 'tr', classList: {contains: () => true}, style: {}},
        querySelector: (selector: string) =>
          selector === 'link[rel="manifest"]'
            ? {href: 'https://antrikotveguller.github.io/TaleBound/manifest.webmanifest'}
            : null,
        addEventListener: () => {},
      },
      navigator: {
        serviceWorker: {
          getRegistrations: async () => [
            {scope: 'https://antrikotveguller.github.io/TaleBound/', unregister: taleboundUnreg},
            {scope: 'https://antrikotveguller.github.io/BiteGrind/', unregister: biteGrindUnreg},
          ],
        },
      },
      caches: {
        keys: async () => ['talebound-v1-abc', 'bitegrind-v1', 'scratchbox-cache'],
        delete: async (k: string) => {
          deletedCaches.push(k);
          return true;
        },
      },
      URL,
      console,
    });

    const bootApi = sandboxWindow.__TALEBOUND_BOOT__ as {
      clearCachesAndReload: () => Promise<void>;
    };
    await bootApi.clearCachesAndReload();

    expect(taleboundUnreg).toHaveBeenCalledTimes(1);
    expect(biteGrindUnreg).not.toHaveBeenCalled();
    expect(deletedCaches).toEqual(['talebound-v1-abc']);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('public/boot-guard.js retries a failed same-origin boot script once before failing fatally', () => {
    const source = fs.readFileSync(path.resolve(process.cwd(), 'public/boot-guard.js'), 'utf8');
    const errorListeners: Array<(ev: unknown) => void> = [];
    const timers: Array<() => void> = [];
    const appendedScripts: Array<{attrs: Record<string, string>; src: string}> = [];
    const loggedErrors: unknown[][] = [];

    const makeMockScript = () => {
      const attrs: Record<string, string> = {};
      const el = {
        tagName: 'SCRIPT',
        src: '',
        noModule: false,
        attrs,
        setAttribute: (k: string, v: string) => {
          attrs[k] = v;
        },
        getAttribute: (k: string) => attrs[k] ?? null,
      };
      return el;
    };

    const sandboxWindow: Record<string, unknown> = {
      location: {
        origin: 'https://example.test',
        href: 'https://example.test/',
        reload: vi.fn(),
      },
      addEventListener: (type: string, cb: (ev: unknown) => void) => {
        if (type === 'error') errorListeners.push(cb);
      },
      setTimeout: (cb: () => void, ms?: number) => {
        if (ms === 700) timers.push(cb);
        return timers.length;
      },
      clearTimeout: () => {},
    };

    vm.runInNewContext(source, {
      window: sandboxWindow,
      document: {
        readyState: 'complete',
        documentElement: {lang: 'en', classList: {contains: () => true}, style: {}},
        head: {
          appendChild: (node: {attrs: Record<string, string>; src: string}) => {
            appendedScripts.push(node);
          },
        },
        createElement: (tag: string) => (tag === 'script' ? makeMockScript() : {}),
        getElementById: () => null,
        addEventListener: () => {},
      },
      navigator: {},
      URL,
      console: {
        error: (...args: unknown[]) => {
          loggedErrors.push(args);
        },
      },
    });

    const originalScript = {
      tagName: 'SCRIPT',
      src: 'https://example.test/src/main.tsx',
      noModule: false,
      getAttribute: (k: string) => (k === 'type' ? 'module' : null),
    };

    errorListeners[0]({target: originalScript});
    expect(loggedErrors).toHaveLength(0);
    expect(timers).toHaveLength(1);

    timers[0]();
    expect(appendedScripts).toHaveLength(1);
    expect(appendedScripts[0].attrs.type).toBe('module');
    expect(appendedScripts[0].attrs['data-tb-retry']).toBe('1');
    expect(appendedScripts[0].attrs['data-tb-origin-url']).toBe('https://example.test/src/main.tsx');
    expect(appendedScripts[0].src).toMatch(/^https:\/\/example\.test\/src\/main\.tsx\?tb-retry=\d+$/);

    // Second failure on the retried script must record fatal boot error with the original URL
    errorListeners[0]({
      target: {
        tagName: 'SCRIPT',
        src: appendedScripts[0].src,
        getAttribute: (k: string) => appendedScripts[0].attrs[k] ?? null,
      },
    });
    expect(loggedErrors).toHaveLength(1);
    expect(String(loggedErrors[0][1])).toContain('Asset load failed (SCRIPT): https://example.test/src/main.tsx');
    expect(appendedScripts).toHaveLength(1);
  });
});
