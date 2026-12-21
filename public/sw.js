const CACHE_PREFIX = 'talebound-';
const STATIC_CACHE_PREFIX = 'talebound-v1-';
const STATIC_CACHE = '__TALEBOUND_CACHE_VERSION__';
const FONT_CACHE = 'talebound-v1-fonts';
const MAX_FONT_CACHE_ENTRIES = 60;

const RAW_CRITICAL_PRECACHE = ['__TALEBOUND_CRITICAL_PRECACHE_URLS__'];
const RAW_OPTIONAL_PRECACHE = ['__TALEBOUND_OPTIONAL_PRECACHE_URLS__'];

const SCOPE_URL = new URL('./', self.registration ? self.registration.scope : self.location.href);
const SCOPE_PATH = SCOPE_URL.pathname;
const INDEX_URL = new URL('index.html', SCOPE_URL).pathname;
const SW_URL = new URL('sw.js', SCOPE_URL).pathname;

const DEFAULT_CRITICAL_PRECACHE = [
  SCOPE_PATH,
  INDEX_URL,
  `${SCOPE_PATH}theme-init.js`,
  `${SCOPE_PATH}boot-guard.js`,
];

const DEFAULT_OPTIONAL_PRECACHE = [
  `${SCOPE_PATH}manifest.webmanifest`,
  `${SCOPE_PATH}icons/icon-192.png`,
  `${SCOPE_PATH}icons/icon-512.png`,
];

function resolveInjectedList(raw, placeholder, fallback) {
  if (!Array.isArray(raw)) return fallback;
  if (raw.length === 1 && raw[0] === placeholder) return fallback;
  return raw.filter((item) => typeof item === 'string' && item.length > 0);
}

const CRITICAL_PRECACHE_URLS = resolveInjectedList(
  RAW_CRITICAL_PRECACHE,
  '__TALEBOUND_CRITICAL_PRECACHE_URLS__',
  DEFAULT_CRITICAL_PRECACHE,
);

const OPTIONAL_PRECACHE_URLS = resolveInjectedList(
  RAW_OPTIONAL_PRECACHE,
  '__TALEBOUND_OPTIONAL_PRECACHE_URLS__',
  DEFAULT_OPTIONAL_PRECACHE,
);

const STATIC_CACHE_KEY =
  STATIC_CACHE && STATIC_CACHE !== '__TALEBOUND_CACHE_VERSION__'
    ? STATIC_CACHE
    : `${STATIC_CACHE_PREFIX}dev`;

const STATIC_ASSET_EXT_RE =
  /\.(?:js|mjs|css|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|otf|webmanifest|json|wasm)$/i;
const SCRIPT_EXT_RE = /\.(?:js|mjs)$/i;
const STYLE_EXT_RE = /\.css$/i;
const MANIFEST_OR_JSON_EXT_RE = /\.(?:webmanifest|json)$/i;

function isTaleBoundOwnedCache(key) {
  return typeof key === 'string' && key.startsWith(CACHE_PREFIX);
}

function isCacheableResponse(response) {
  if (!response || !response.ok || response.status !== 200) return false;
  if (response.redirected) return false;
  if (response.type !== 'basic' && response.type !== 'default') return false;
  const cacheControl = response.headers ? response.headers.get('cache-control') || '' : '';
  if (/\bno-store\b/i.test(cacheControl)) return false;
  return true;
}

function hasExpectedContentType(urlPathname, destination, response) {
  const ct = (response.headers && response.headers.get('content-type')) || '';
  const lower = ct.toLowerCase();
  if (destination === 'script' || SCRIPT_EXT_RE.test(urlPathname)) {
    return !lower.includes('text/html');
  }
  if (destination === 'style' || STYLE_EXT_RE.test(urlPathname)) {
    return !lower.includes('text/html');
  }
  if (MANIFEST_OR_JSON_EXT_RE.test(urlPathname)) {
    return !lower.includes('text/html');
  }
  if (destination === 'document' || urlPathname.endsWith('.html') || urlPathname === SCOPE_PATH) {
    return lower === '' || lower.includes('text/html');
  }
  return true;
}

async function trimCacheEntries(cache, maxEntries) {
  if (!cache || typeof cache.keys !== 'function' || typeof cache.delete !== 'function') {
    return;
  }
  try {
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const overflow = keys.length - maxEntries;
    for (let i = 0; i < overflow; i += 1) {
      await cache.delete(keys[i]);
    }
  } catch {
    // Non-fatal cache pruning error
  }
}

async function safeOpenCache(cacheName) {
  if (typeof caches === 'undefined' || typeof caches.open !== 'function') {
    return null;
  }
  try {
    return await caches.open(cacheName);
  } catch {
    return null;
  }
}

async function safeCachePut(cache, key, response) {
  if (!cache || typeof cache.put !== 'function' || !response) {
    return false;
  }
  try {
    await cache.put(key, response);
    return true;
  } catch {
    // Non-fatal: QuotaExceededError or private browsing cache restriction must not break responses
    return false;
  }
}

function escapeHtmlAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function createOfflineNavigationResponse() {
  const safeScopeHref = escapeHtmlAttr(SCOPE_PATH);
  const html = `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>TaleBound — Çevrimdışı</title>
    <style>
      body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0f172a;color:#e2e8f0;font-family:system-ui,-apple-system,sans-serif;padding:24px;text-align:center}
      main{max-width:420px;background:#1e293b;border:1px solid #334155;border-radius:16px;padding:28px}
      h1{font-size:18px;margin:0 0 8px}
      p{font-size:14px;line-height:1.5;color:#cbd5e1;margin:0 0 18px}
      a{display:inline-block;padding:10px 18px;border-radius:10px;background:#38bdf8;color:#082f49;text-decoration:none;font-weight:600;font-size:14px}
    </style>
  </head>
  <body>
    <main>
      <h1>Çevrimdışı Bağlantı</h1>
      <p>TaleBound henüz bu cihazda çevrimdışı kullanım için önbelleğe alınmamış. İnternet bağlantınız geldiğinde tekrar deneyin.</p>
      <a href="${safeScopeHref}">Yeniden Dene</a>
    </main>
  </body>
</html>`;
  return new Response(html, {
    status: 503,
    statusText: 'Service Unavailable',
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function fetchAndStorePrecacheAsset(cache, assetUrl, isCritical) {
  const resolved = new URL(assetUrl, SCOPE_URL);
  if (resolved.origin !== self.location.origin) {
    if (isCritical) {
      throw new Error(`Critical precache URL origin mismatch: ${assetUrl}`);
    }
    return;
  }

  const request = new Request(resolved.toString(), {cache: 'reload'});
  const response = await fetch(request);

  if (!isCacheableResponse(response)) {
    throw new Error(`Precache fetch failed (${response ? response.status : 'no-response'}): ${assetUrl}`);
  }
  if (!hasExpectedContentType(resolved.pathname, '', response)) {
    throw new Error(`Precache content-type mismatch: ${assetUrl}`);
  }

  await cache.put(resolved.pathname, response.clone());
}

self.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return;
  if (event.data.type === 'SKIP_WAITING' && event.source) {
    void self.skipWaiting();
    return;
  }
  if (event.data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({
      cacheVersion: STATIC_CACHE_KEY,
      scope: SCOPE_PATH,
    });
  }
});

self.addEventListener('install', (event) => {
  const isFirstInstall = !self.registration || !self.registration.active;

  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE_KEY);
      try {
        // Critical app shell & JS/CSS bundles MUST all succeed; otherwise abort & remove partial cache
        await Promise.all(
          CRITICAL_PRECACHE_URLS.map((url) => fetchAndStorePrecacheAsset(cache, url, true)),
        );
      } catch (err) {
        await caches.delete(STATIC_CACHE_KEY).catch(() => false);
        throw err;
      }

      // Optional media/icon assets are best-effort and never break installation
      await Promise.allSettled(
        OPTIONAL_PRECACHE_URLS.map((url) => fetchAndStorePrecacheAsset(cache, url, false)),
      );

      // Activate automatically ONLY on initial install; updates wait for controlled SKIP_WAITING or tab close
      if (isFirstInstall) {
        await self.skipWaiting();
      }
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      let hasMultipleWindowClients = false;
      let windowClients = [];
      try {
        if (self.clients && typeof self.clients.matchAll === 'function') {
          const allClients = await self.clients.matchAll({
            type: 'window',
            includeUncontrolled: true,
          });
          windowClients = Array.isArray(allClients)
            ? allClients.filter((client) => {
                try {
                  const clientUrl = new URL(client.url);
                  return (
                    clientUrl.origin === self.location.origin &&
                    clientUrl.pathname.startsWith(SCOPE_PATH)
                  );
                } catch {
                  return false;
                }
              })
            : [];
          hasMultipleWindowClients = windowClients.length > 1;
        }
      } catch {
        hasMultipleWindowClients = false;
        windowClients = [];
      }

      try {
        const keys = await caches.keys();
        const outdatedStaticKeys = keys.filter(
          (key) => isTaleBoundOwnedCache(key) && key !== STATIC_CACHE_KEY && key !== FONT_CACHE,
        );
        // When other tabs are still running an older JS bundle, keep the most recent
        // previous static cache so their lazy chunk imports do not break until reload.
        const preserveKey =
          hasMultipleWindowClients && outdatedStaticKeys.length > 0
            ? outdatedStaticKeys[outdatedStaticKeys.length - 1]
            : null;
        await Promise.all(
          outdatedStaticKeys
            .filter((key) => key !== preserveKey)
            .map((key) => caches.delete(key).catch(() => false)),
        );
      } catch {
        // Non-fatal cache enumeration/cleanup failure; never abort activation or touch IndexedDB
      }
      if (self.clients && typeof self.clients.claim === 'function') {
        await self.clients.claim().catch(() => {});
      }
      if (hasMultipleWindowClients && Array.isArray(windowClients)) {
        for (const client of windowClients) {
          try {
            if (client && typeof client.postMessage === 'function') {
              client.postMessage({type: 'SW_UPDATED', cacheVersion: STATIC_CACHE_KEY});
            }
          } catch {
            // Ignore closed/unreachable client
          }
        }
      }
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const {request} = event;
  if (request.method !== 'GET') return;
  if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') return;
  if (request.headers && request.headers.has('range')) return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Optional external Google Fonts: bounded stale-while-revalidate cache, graceful offline fallback
  if (
    url.protocol === 'https:' &&
    (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com')
  ) {
    event.respondWith(
      (async () => {
        const cache = await safeOpenCache(FONT_CACHE);
        let cached = undefined;
        if (cache) {
          try {
            cached = await cache.match(request);
          } catch {
            cached = undefined;
          }
        }
        const networkPromise = fetch(request)
          .then(async (response) => {
            if (cache && response && (response.status === 200 || response.type === 'opaque')) {
              const cc = response.headers ? response.headers.get('cache-control') || '' : '';
              if (!/\bno-store\b/i.test(cc)) {
                const stored = await safeCachePut(cache, request, response.clone());
                if (stored) {
                  await trimCacheEntries(cache, MAX_FONT_CACHE_ENTRIES);
                }
              }
            }
            return response;
          })
          .catch(
            () =>
              cached ||
              new Response('', {
                status: 504,
                statusText: 'Offline font fallback',
                headers: {'Cache-Control': 'no-store'},
              }),
          );

        if (cached) {
          if (typeof event.waitUntil === 'function') {
            event.waitUntil(networkPromise.catch(() => {}));
          }
          return cached;
        }
        return networkPromise;
      })(),
    );
    return;
  }

  // Strictly isolate fetch handling to TaleBound's own origin & registration scope
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(SCOPE_PATH)) return;
  // Never intercept or cache the Service Worker script itself or Vite dev server internals
  if (url.pathname === SW_URL) return;
  if (/\/(?:@vite|@fs|@react-refresh|node_modules)\/|\/src\/(?!assets\/)/.test(url.pathname)) return;

  // Navigation requests: network-first, fallback to cached index.html, or clean offline HTML if uncached
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (isCacheableResponse(response) && hasExpectedContentType(url.pathname, 'document', response)) {
            const cache = await safeOpenCache(STATIC_CACHE_KEY);
            if (cache) {
              await safeCachePut(cache, INDEX_URL, response.clone());
            }
          }
          return response;
        })
        .catch(async () => {
          const cache = await safeOpenCache(STATIC_CACHE_KEY);
          if (cache) {
            try {
              const cached =
                (await cache.match(INDEX_URL)) || (await cache.match(SCOPE_PATH));
              if (cached) return cached;
            } catch {
              // Fall through to clean offline navigation response
            }
          }
          return createOfflineNavigationResponse();
        }),
    );
    return;
  }

  // Only handle static assets at runtime; never cache arbitrary unknown endpoints or user payloads
  const isKnownStaticPath =
    STATIC_ASSET_EXT_RE.test(url.pathname) ||
    url.pathname.startsWith(`${SCOPE_PATH}assets/`);
  if (!isKnownStaticPath) return;

  event.respondWith(
    (async () => {
      const cache = await safeOpenCache(STATIC_CACHE_KEY);
      if (cache) {
        try {
          const cached =
            (await cache.match(url.pathname)) || (await cache.match(request));
          if (cached) {
            return cached;
          }
        } catch {
          // Proceed to network fetch if Cache API read fails
        }
      }
      try {
        const response = await fetch(request);
        if (
          cache &&
          isCacheableResponse(response) &&
          hasExpectedContentType(url.pathname, request.destination || '', response)
        ) {
          await safeCachePut(cache, url.pathname, response.clone());
        }
        return response;
      } catch {
        return Response.error();
      }
    })(),
  );
});
