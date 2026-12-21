import fs from 'fs';
import path from 'path';
import vm from 'vm';
import {describe, expect, it} from 'vitest';

const SW_SOURCE = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8');

interface MockResponseInit {
  status?: number;
  statusText?: string;
  headers?: Record<string, string>;
  type?: ResponseType;
}

class MockCache {
  private entries = new Map<string, Response>();

  private normalizeKey(req: Request | string): string {
    return typeof req === 'string' ? req : new URL(req.url).pathname;
  }

  async put(req: Request | string, res: Response): Promise<void> {
    this.entries.set(this.normalizeKey(req), res);
  }

  async match(req: Request | string): Promise<Response | undefined> {
    const key = this.normalizeKey(req);
    const hit = this.entries.get(key);
    return hit ? hit.clone() : undefined;
  }

  async delete(req: Request | string): Promise<boolean> {
    return this.entries.delete(this.normalizeKey(req));
  }

  async keys(): Promise<string[]> {
    return Array.from(this.entries.keys());
  }

  has(key: string): boolean {
    return this.entries.has(key);
  }

  size(): number {
    return this.entries.size;
  }
}

class MockCacheStorage {
  stores = new Map<string, MockCache>();

  async open(name: string): Promise<MockCache> {
    let cache = this.stores.get(name);
    if (!cache) {
      cache = new MockCache();
      this.stores.set(name, cache);
    }
    return cache;
  }

  async keys(): Promise<string[]> {
    return Array.from(this.stores.keys());
  }

  async delete(name: string): Promise<boolean> {
    return this.stores.delete(name);
  }

  has(name: string): boolean {
    return this.stores.has(name);
  }
}

function makeResponse(body: string, init: MockResponseInit = {}): Response {
  const res = new Response(body, {
    status: init.status ?? 200,
    statusText: init.statusText ?? 'OK',
    headers: init.headers ?? {},
  });
  Object.defineProperty(res, 'type', {
    value: init.type ?? 'basic',
    configurable: true,
  });
  return res;
}

interface SwHarnessOptions {
  scope?: string;
  origin?: string;
  hasActiveSw?: boolean;
  cacheVersion?: string;
  criticalUrls?: string[];
  optionalUrls?: string[];
  fetchImpl?: (input: Request | string) => Promise<Response>;
  initialCaches?: MockCacheStorage;
}

function createSwHarness(options: SwHarnessOptions = {}) {
  const origin = options.origin ?? 'https://example.com';
  const scope = options.scope ?? `${origin}/`;
  const caches = options.initialCaches ?? new MockCacheStorage();
  const listeners = new Map<string, Array<(event: unknown) => void>>();

  let skipWaitingCalls = 0;
  let clientsClaimCalls = 0;

  let source = SW_SOURCE;
  if (options.cacheVersion) {
    source = source.replace("'__TALEBOUND_CACHE_VERSION__'", JSON.stringify(options.cacheVersion));
  }
  if (options.criticalUrls) {
    source = source.replace(
      "['__TALEBOUND_CRITICAL_PRECACHE_URLS__']",
      JSON.stringify(options.criticalUrls),
    );
  }
  if (options.optionalUrls) {
    source = source.replace(
      "['__TALEBOUND_OPTIONAL_PRECACHE_URLS__']",
      JSON.stringify(options.optionalUrls),
    );
  }

  const selfObj = {
    location: new URL(`${scope}sw.js`),
    registration: {
      scope,
      active: options.hasActiveSw ? {} : null,
    },
    clients: {
      claim: async () => {
        clientsClaimCalls += 1;
      },
      matchAll: async () => [],
    },
    skipWaiting: async () => {
      skipWaitingCalls += 1;
    },
    addEventListener: (type: string, cb: (event: unknown) => void) => {
      const list = listeners.get(type) ?? [];
      list.push(cb);
      listeners.set(type, list);
    },
  };

  const sandbox = {
    self: selfObj,
    caches,
    URL,
    Request,
    Response,
    Headers,
    fetch: options.fetchImpl ?? (async () => makeResponse('ok')),
    console,
  };

  vm.runInNewContext(source, sandbox, {filename: 'public/sw.js'});

  async function dispatchInstall() {
    const promises: Promise<unknown>[] = [];
    for (const cb of listeners.get('install') ?? []) {
      cb({
        waitUntil: (p: Promise<unknown>) => promises.push(p),
      });
    }
    await Promise.all(promises);
  }

  async function dispatchActivate() {
    const promises: Promise<unknown>[] = [];
    for (const cb of listeners.get('activate') ?? []) {
      cb({
        waitUntil: (p: Promise<unknown>) => promises.push(p),
      });
    }
    await Promise.all(promises);
  }

  async function dispatchFetch(
    url: string,
    init?: {
      method?: string;
      mode?: RequestMode;
      headers?: Record<string, string>;
      cache?: RequestCache;
      waitUntilPromises?: Promise<unknown>[];
    },
  ): Promise<Response | undefined> {
    let handledPromise: Promise<Response> | undefined;
    const req = new Request(url, {
      method: init?.method ?? 'GET',
      mode: init?.mode === 'navigate' ? undefined : init?.mode,
      headers: init?.headers,
      cache: init?.cache,
    });
    if (init?.mode === 'navigate') {
      Object.defineProperty(req, 'mode', {
        value: 'navigate',
        configurable: true,
      });
    }
    for (const cb of listeners.get('fetch') ?? []) {
      cb({
        request: req,
        respondWith: (p: Promise<Response>) => {
          handledPromise = p;
        },
        waitUntil: (p: Promise<unknown>) => {
          init?.waitUntilPromises?.push(p);
        },
      });
    }
    return handledPromise ? await handledPromise : undefined;
  }

  function dispatchMessage(data: unknown, opts?: {withSource?: boolean; port?: {postMessage: (d: unknown) => void}}) {
    for (const cb of listeners.get('message') ?? []) {
      cb({
        data,
        source: opts?.withSource === false ? null : {},
        ports: opts?.port ? [opts.port] : [],
      });
    }
  }

  return {
    caches,
    dispatchInstall,
    dispatchActivate,
    dispatchFetch,
    dispatchMessage,
    getSkipWaitingCalls: () => skipWaitingCalls,
    getClientsClaimCalls: () => clientsClaimCalls,
  };
}

describe('Service Worker lifecycle, cache isolation, offline behavior, and security', () => {
  it('1) first install caches critical & optional assets and calls skipWaiting automatically', async () => {
    const sw = createSwHarness({
      cacheVersion: 'talebound-static-v1',
      criticalUrls: ['/', '/index.html', '/assets/app-abc.js', '/assets/app-abc.css'],
      optionalUrls: ['/assets/logo.png'],
      hasActiveSw: false,
      fetchImpl: async (input) => {
        const pathname = new URL(typeof input === 'string' ? input : input.url).pathname;
        if (pathname.endsWith('.js')) {
          return makeResponse('console.log(1)', {headers: {'Content-Type': 'application/javascript'}});
        }
        if (pathname.endsWith('.css')) {
          return makeResponse('body{}', {headers: {'Content-Type': 'text/css'}});
        }
        if (pathname.endsWith('.png')) {
          return makeResponse('png', {headers: {'Content-Type': 'image/png'}});
        }
        return makeResponse('<html>ok</html>', {headers: {'Content-Type': 'text/html'}});
      },
    });

    await sw.dispatchInstall();
    expect(sw.getSkipWaitingCalls()).toBe(1);
    const cache = await sw.caches.open('talebound-static-v1');
    expect(cache.has('/')).toBe(true);
    expect(cache.has('/index.html')).toBe(true);
    expect(cache.has('/assets/app-abc.js')).toBe(true);
    expect(cache.has('/assets/app-abc.css')).toBe(true);
    expect(cache.has('/assets/logo.png')).toBe(true);
  });

  it('2) offline first launch (no cache) returns a clean 503 offline HTML fallback page', async () => {
    const sw = createSwHarness({
      cacheVersion: 'talebound-static-empty',
      fetchImpl: async () => {
        throw new TypeError('Failed to fetch');
      },
    });

    const res = await sw.dispatchFetch('https://example.com/', {mode: 'navigate'});
    expect(res).toBeDefined();
    expect(res?.status).toBe(503);
    expect(res?.headers.get('content-type')).toContain('text/html');
    const html = await res?.text();
    expect(html).toContain('Çevrimdışı Bağlantı');
  });

  it('3) offline subsequent launch serves cached index.html and static bundles cleanly', async () => {
    const caches = new MockCacheStorage();
    const staticCache = await caches.open('talebound-static-v2');
    await staticCache.put('/index.html', makeResponse('<html>cached shell</html>', {headers: {'Content-Type': 'text/html'}}));
    await staticCache.put('/assets/main-v2.js', makeResponse('window.__ok=true;', {headers: {'Content-Type': 'application/javascript'}}));

    const sw = createSwHarness({
      cacheVersion: 'talebound-static-v2',
      initialCaches: caches,
      fetchImpl: async () => {
        throw new TypeError('Network offline');
      },
    });

    const navRes = await sw.dispatchFetch('https://example.com/studio', {mode: 'navigate'});
    expect(await navRes?.text()).toBe('<html>cached shell</html>');

    const jsRes = await sw.dispatchFetch('https://example.com/assets/main-v2.js');
    expect(await jsRes?.text()).toBe('window.__ok=true;');
  });

  it('4) critical file returning 404 fails install, deletes partial cache, and does not skipWaiting', async () => {
    const sw = createSwHarness({
      cacheVersion: 'talebound-static-broken404',
      criticalUrls: ['/', '/index.html', '/assets/missing-404.js'],
      optionalUrls: ['/assets/logo.png'],
      hasActiveSw: false,
      fetchImpl: async (input) => {
        const pathname = new URL(typeof input === 'string' ? input : input.url).pathname;
        if (pathname.includes('missing-404.js')) {
          return makeResponse('Not Found', {status: 404, statusText: 'Not Found'});
        }
        return makeResponse('<html>ok</html>', {headers: {'Content-Type': 'text/html'}});
      },
    });

    await expect(sw.dispatchInstall()).rejects.toThrow(/404/);
    expect(sw.caches.has('talebound-static-broken404')).toBe(false);
    expect(sw.getSkipWaitingCalls()).toBe(0);
  });

  it('5) optional file failure does NOT fail SW install when all critical files succeed', async () => {
    const sw = createSwHarness({
      cacheVersion: 'talebound-static-optfail',
      criticalUrls: ['/', '/index.html', '/assets/core.js'],
      optionalUrls: ['/assets/splash-missing.png'],
      hasActiveSw: false,
      fetchImpl: async (input) => {
        const pathname = new URL(typeof input === 'string' ? input : input.url).pathname;
        if (pathname.includes('splash-missing.png')) {
          throw new TypeError('Image CDN offline');
        }
        if (pathname.endsWith('.js')) {
          return makeResponse('export default 1;', {headers: {'Content-Type': 'application/javascript'}});
        }
        return makeResponse('<html>ok</html>', {headers: {'Content-Type': 'text/html'}});
      },
    });

    await sw.dispatchInstall();
    const cache = await sw.caches.open('talebound-static-optfail');
    expect(cache.has('/index.html')).toBe(true);
    expect(cache.has('/assets/core.js')).toBe(true);
    expect(cache.has('/assets/splash-missing.png')).toBe(false);
    expect(sw.getSkipWaitingCalls()).toBe(1);
  });

  it('6 & 7) activate cleans ONLY outdated TaleBound caches and preserves foreign app & font caches', async () => {
    const caches = new MockCacheStorage();
    await caches.open('bitegrind-v1');
    await caches.open('other-app-static-v99');
    await caches.open('workbox-precache-v2');
    await caches.open('talebound-static-old111');
    await caches.open('talebound-v1-old222');
    await caches.open('talebound-v1-fonts');
    await caches.open('talebound-v1-current333');

    const sw = createSwHarness({
      cacheVersion: 'talebound-v1-current333',
      initialCaches: caches,
    });

    await sw.dispatchActivate();
    const remaining = await sw.caches.keys();
    expect(remaining).toContain('bitegrind-v1');
    expect(remaining).toContain('other-app-static-v99');
    expect(remaining).toContain('workbox-precache-v2');
    expect(remaining).toContain('talebound-v1-fonts');
    expect(remaining).toContain('talebound-v1-current333');
    expect(remaining).not.toContain('talebound-static-old111');
    expect(remaining).not.toContain('talebound-v1-old222');
    expect(sw.getClientsClaimCalls()).toBe(1);
  });

  it('8) update while tab is already open waits for explicit SKIP_WAITING message', async () => {
    const sw = createSwHarness({
      cacheVersion: 'talebound-static-next',
      criticalUrls: ['/', '/index.html'],
      optionalUrls: [],
      hasActiveSw: true,
      fetchImpl: async () => makeResponse('<html>v2</html>', {headers: {'Content-Type': 'text/html'}}),
    });

    await sw.dispatchInstall();
    expect(sw.getSkipWaitingCalls()).toBe(0);

    // Untrusted message without source is ignored
    sw.dispatchMessage({type: 'SKIP_WAITING'}, {withSource: false});
    expect(sw.getSkipWaitingCalls()).toBe(0);

    // Valid client message triggers controlled skipWaiting
    sw.dispatchMessage({type: 'SKIP_WAITING'}, {withSource: true});
    expect(sw.getSkipWaitingCalls()).toBe(1);

    // GET_VERSION replies via MessageChannel port
    let reply: unknown = null;
    sw.dispatchMessage(
      {type: 'GET_VERSION'},
      {port: {postMessage: (d) => (reply = d)}},
    );
    expect(reply).toEqual({cacheVersion: 'talebound-static-next', scope: '/'});
  });

  it('9) network disconnect mid-precache aborts install cleanly and removes partial cache', async () => {
    let callCount = 0;
    const sw = createSwHarness({
      cacheVersion: 'talebound-static-midcut',
      criticalUrls: ['/', '/index.html', '/assets/chunk-a.js'],
      optionalUrls: [],
      fetchImpl: async () => {
        callCount += 1;
        if (callCount === 2) {
          throw new TypeError('Connection reset');
        }
        return makeResponse('<html>ok</html>', {headers: {'Content-Type': 'text/html'}});
      },
    });

    await expect(sw.dispatchInstall()).rejects.toThrow(/Connection reset/);
    expect(sw.caches.has('talebound-static-midcut')).toBe(false);
  });

  it('enforces scope isolation, skips sw.js/Range/no-store, and rejects HTML disguised as JS', async () => {
    const sw = createSwHarness({
      scope: 'https://example.com/talebound/',
      cacheVersion: 'talebound-static-sec',
      fetchImpl: async (input) => {
        const pathname = new URL(typeof input === 'string' ? input : input.url).pathname;
        if (pathname.endsWith('bad-spa-fallback.js')) {
          return makeResponse('<html>oops</html>', {headers: {'Content-Type': 'text/html'}});
        }
        if (pathname.endsWith('secret.json')) {
          return makeResponse('{"k":1}', {
            headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'},
          });
        }
        return makeResponse('console.log(1)', {headers: {'Content-Type': 'application/javascript'}});
      },
    });

    // Out-of-scope same-origin app ignored
    expect(await sw.dispatchFetch('https://example.com/other-app/app.js')).toBeUndefined();
    // Cross-origin non-font ignored
    expect(await sw.dispatchFetch('https://evil.example/tracker.js')).toBeUndefined();
    // sw.js itself never intercepted/cached
    expect(await sw.dispatchFetch('https://example.com/talebound/sw.js')).toBeUndefined();
    // Range request ignored
    expect(
      await sw.dispatchFetch('https://example.com/talebound/assets/audio.mp3', {
        headers: {Range: 'bytes=0-1023'},
      }),
    ).toBeUndefined();

    // SPA HTML fallback for missing JS must NOT poison cache
    await sw.dispatchFetch('https://example.com/talebound/assets/bad-spa-fallback.js');
    // no-store must NOT be cached
    await sw.dispatchFetch('https://example.com/talebound/secret.json');
    // Valid JS IS cached
    await sw.dispatchFetch('https://example.com/talebound/assets/good.js');

    const cache = await sw.caches.open('talebound-static-sec');
    expect(cache.has('/talebound/assets/bad-spa-fallback.js')).toBe(false);
    expect(cache.has('/talebound/secret.json')).toBe(false);
    expect(cache.has('/talebound/assets/good.js')).toBe(true);
  });

  it('10) verifies built dist/sw.js, dist/index.html, and dist/manifest.webmanifest stay isolated to /TaleBound/', () => {
    const distSwPath = path.resolve(process.cwd(), 'dist/sw.js');
    if (!fs.existsSync(distSwPath)) {
      return;
    }
    expect(fs.existsSync(path.resolve(process.cwd(), 'dist/.nojekyll'))).toBe(true);

    const builtSw = fs.readFileSync(distSwPath, 'utf8');
    expect(builtSw).not.toContain("const STATIC_CACHE = '__TALEBOUND_CACHE_VERSION__'");
    expect(builtSw).not.toContain("['__TALEBOUND_CRITICAL_PRECACHE_URLS__']");
    expect(builtSw).not.toContain("['__TALEBOUND_OPTIONAL_PRECACHE_URLS__']");

    const versionMatch = builtSw.match(/const STATIC_CACHE = "(talebound-v1-[a-f0-9]{12})"/);
    expect(versionMatch).not.toBeNull();

    const criticalMatch = builtSw.match(/const RAW_CRITICAL_PRECACHE = (\[[^\]]*\])/);
    expect(criticalMatch).not.toBeNull();
    const optionalMatch = builtSw.match(/const RAW_OPTIONAL_PRECACHE = (\[[^\]]*\])/);
    expect(optionalMatch).not.toBeNull();
    const criticalList = JSON.parse(criticalMatch![1]) as string[];
    const optionalList = JSON.parse(optionalMatch![1]) as string[];
    expect(criticalList.some((u) => u.endsWith('index.html'))).toBe(true);
    expect(criticalList.some((u) => /assets\/.*\.js$/.test(u))).toBe(true);
    expect(criticalList.some((u) => /assets\/.*\.css$/.test(u))).toBe(true);
    expect(optionalList.length).toBeGreaterThan(0);

    // Every precached URL must stay inside /TaleBound/ (never bare /assets/, /icons/, etc.) and exist in dist/
    for (const urlPath of [...criticalList, ...optionalList]) {
      expect(urlPath.startsWith('/TaleBound/'), `Leaked non-TaleBound precache path: ${urlPath}`).toBe(
        true,
      );
      if (urlPath === '/TaleBound/') continue;
      const rel = urlPath.replace(/^\/TaleBound\//, '');
      const diskPath = path.resolve(process.cwd(), 'dist', rel);
      expect(fs.existsSync(diskPath), `Missing precache asset on disk: ${urlPath}`).toBe(true);
    }

    const builtHtml = fs.readFileSync(path.resolve(process.cwd(), 'dist/index.html'), 'utf8');
    expect(builtHtml).not.toMatch(/(?:src|href)="\/(?!TaleBound\/)/);

    const builtManifest = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'dist/manifest.webmanifest'), 'utf8'),
    ) as {id: string; scope: string; start_url: string; icons: Array<{src: string}>};
    expect(builtManifest.id).toBe('/TaleBound/');
    expect(builtManifest.scope).toBe('/TaleBound/');
    expect(builtManifest.start_url).toBe('/TaleBound/');
    for (const icon of builtManifest.icons) {
      expect(icon.src.startsWith('/TaleBound/')).toBe(true);
    }
  });

  it('11) QuotaExceededError on cache.put never breaks online navigation, static asset, or font responses', async () => {
    const quotaCaches = new MockCacheStorage();
    const originalOpen = quotaCaches.open.bind(quotaCaches);
    quotaCaches.open = async (name: string) => {
      const cache = await originalOpen(name);
      cache.put = async () => {
        const err = new Error('Quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      };
      return cache;
    };

    const sw = createSwHarness({
      cacheVersion: 'talebound-static-quota',
      initialCaches: quotaCaches,
      fetchImpl: async (input) => {
        const url = new URL(typeof input === 'string' ? input : input.url);
        if (url.pathname.endsWith('.js')) {
          return makeResponse('export const ok = true;', {
            headers: {'Content-Type': 'application/javascript'},
          });
        }
        if (url.origin === 'https://fonts.googleapis.com') {
          return makeResponse('/* font css */', {headers: {'Content-Type': 'text/css'}});
        }
        return makeResponse('<html>online ok</html>', {headers: {'Content-Type': 'text/html'}});
      },
    });

    const navRes = await sw.dispatchFetch('https://example.com/', {mode: 'navigate'});
    expect(navRes?.status).toBe(200);
    expect(await navRes?.text()).toBe('<html>online ok</html>');

    const jsRes = await sw.dispatchFetch('https://example.com/assets/chunk.js');
    expect(jsRes?.status).toBe(200);
    expect(await jsRes?.text()).toBe('export const ok = true;');

    const fontRes = await sw.dispatchFetch('https://fonts.googleapis.com/css2?family=Inter');
    expect(fontRes?.status).toBe(200);
    expect(await fontRes?.text()).toBe('/* font css */');
  });

  it('12) caches.open failure during offline navigation still returns clean 503 offline HTML', async () => {
    const brokenCaches = new MockCacheStorage();
    brokenCaches.open = async () => {
      throw new Error('Cache API unavailable in restricted context');
    };

    const sw = createSwHarness({
      cacheVersion: 'talebound-static-broken-cache-api',
      initialCaches: brokenCaches,
      fetchImpl: async () => {
        throw new TypeError('Offline');
      },
    });

    const res = await sw.dispatchFetch('https://example.com/deep/link', {mode: 'navigate'});
    expect(res?.status).toBe(503);
    expect(await res?.text()).toContain('Çevrimdışı Bağlantı');
  });

  it('13) font SWR cache hit schedules background refresh via event.waitUntil and keeps IndexedDB untouched', async () => {
    const caches = new MockCacheStorage();
    const fontCache = await caches.open('talebound-v1-fonts');
    const fontUrl = 'https://fonts.googleapis.com/css2?family=Lora';
    await fontCache.put(
      new Request(fontUrl),
      makeResponse('/* cached font */', {headers: {'Content-Type': 'text/css'}}),
    );

    const sw = createSwHarness({
      cacheVersion: 'talebound-static-font-swr',
      initialCaches: caches,
      fetchImpl: async () =>
        makeResponse('/* updated font */', {headers: {'Content-Type': 'text/css'}}),
    });

    const waitUntilPromises: Promise<unknown>[] = [];
    const res = await sw.dispatchFetch(fontUrl, {waitUntilPromises});
    expect(await res?.text()).toBe('/* cached font */');
    expect(waitUntilPromises.length).toBe(1);
    await Promise.all(waitUntilPromises);

    const updated = await fontCache.match(new Request(fontUrl));
    expect(await updated?.text()).toBe('/* updated font */');
    const executableSw = SW_SOURCE.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    expect(executableSw).not.toMatch(/\bindexedDB\b/i);
  });

  it('14) offline deep-link navigation falls back to cached index.html and activate survives partial delete failure', async () => {
    const caches = new MockCacheStorage();
    const staticCache = await caches.open('talebound-static-v3');
    await staticCache.put(
      '/index.html',
      makeResponse('<html>studio shell</html>', {headers: {'Content-Type': 'text/html'}}),
    );
    await caches.open('talebound-static-stuck');
    await caches.open('talebound-static-old');
    await caches.open('foreign-cache');

    const originalDelete = caches.delete.bind(caches);
    caches.delete = async (name: string) => {
      if (name === 'talebound-static-stuck') {
        throw new Error('Locked cache');
      }
      return originalDelete(name);
    };

    const sw = createSwHarness({
      cacheVersion: 'talebound-static-v3',
      initialCaches: caches,
      fetchImpl: async () => {
        throw new TypeError('Offline');
      },
    });

    await sw.dispatchActivate();
    expect(caches.has('talebound-static-old')).toBe(false);
    expect(caches.has('foreign-cache')).toBe(true);
    expect(sw.getClientsClaimCalls()).toBe(1);

    const deepLinkRes = await sw.dispatchFetch('https://example.com/editor/scene-1/branch', {
      mode: 'navigate',
    });
    expect(deepLinkRes?.status).toBe(200);
    expect(await deepLinkRes?.text()).toBe('<html>studio shell</html>');
  });

  it('15) resolves relative ./ precache URLs cleanly inside a GitHub Pages subdirectory scope and serves offline', async () => {
    const sw = createSwHarness({
      origin: 'https://antrikotveguller.github.io',
      scope: 'https://antrikotveguller.github.io/TaleBound/',
      cacheVersion: 'talebound-static-ghp',
      criticalUrls: [
        './',
        './index.html',
        './theme-init.js',
        './boot-guard.js',
        './manifest.webmanifest',
        './assets/index-ghp.js',
        './assets/index-ghp.css',
      ],
      optionalUrls: ['./icons/icon-192.png'],
      hasActiveSw: false,
      fetchImpl: async (input) => {
        const pathname = new URL(typeof input === 'string' ? input : input.url).pathname;
        if (pathname.endsWith('.js')) {
          return makeResponse('console.log("ghp")', {headers: {'Content-Type': 'application/javascript'}});
        }
        if (pathname.endsWith('.css')) {
          return makeResponse('body{color:#fff}', {headers: {'Content-Type': 'text/css'}});
        }
        if (pathname.endsWith('.webmanifest')) {
          return makeResponse('{"name":"TaleBound"}', {headers: {'Content-Type': 'application/manifest+json'}});
        }
        if (pathname.endsWith('.png')) {
          return makeResponse('png', {headers: {'Content-Type': 'image/png'}});
        }
        return makeResponse('<html>ghp ok</html>', {headers: {'Content-Type': 'text/html'}});
      },
    });

    await sw.dispatchInstall();
    const cache = await sw.caches.open('talebound-static-ghp');
    expect(cache.has('/TaleBound/')).toBe(true);
    expect(cache.has('/TaleBound/index.html')).toBe(true);
    expect(cache.has('/TaleBound/manifest.webmanifest')).toBe(true);
    expect(cache.has('/TaleBound/assets/index-ghp.js')).toBe(true);
    expect(cache.has('/TaleBound/icons/icon-192.png')).toBe(true);

    const jsRes = await sw.dispatchFetch('https://antrikotveguller.github.io/TaleBound/assets/index-ghp.js');
    expect(await jsRes?.text()).toBe('console.log("ghp")');
  });
});
