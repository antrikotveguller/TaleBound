(function () {
  var booted = false;
  var firstError = null;
  var watchdogTimer = null;
  var retriedScriptUrls = {};

  var COPY = {
    tr: {
      title: 'TaleBound Yüklenemedi',
      body: 'Uygulama başlatılırken kritik bir yükleme veya önbellek hatası oluştu. Projeleriniz IndexedDB üzerinde güvende tutulur.',
      retry: 'Yeniden Dene',
      clearCache: 'Önbelleği Temizle ve Yeniden Yükle',
      clearing: 'Önbellek temizleniyor…',
      unknown: 'Başlangıç modülü yüklenemedi veya zaman aşımına uğradı.',
    },
    az: {
      title: 'TaleBound Yüklənmədi',
      body: 'Tətbiq başladılarkən kritik yükləmə və ya keş xətası baş verdi. Layihələriniz IndexedDB-də təhlükəsiz saxlanılır.',
      retry: 'Yenidən Cəhd Et',
      clearCache: 'Keşi Təmizlə və Yenidən Yüklə',
      clearing: 'Keş təmizlənir…',
      unknown: 'Başlanğıc modulu yüklənmədi və ya vaxt aşımına uğradı.',
    },
    en: {
      title: 'TaleBound Failed to Load',
      body: 'A critical startup or cache error prevented TaleBound from starting. Your saved projects remain safe in IndexedDB.',
      retry: 'Try Again',
      clearCache: 'Clear Cache & Reload',
      clearing: 'Clearing cache…',
      unknown: 'Application entry script failed to load or timed out.',
    },
    es: {
      title: 'No se pudo cargar TaleBound',
      body: 'Un error crítico de inicio o caché impidió cargar TaleBound. Tus proyectos guardados siguen seguros en IndexedDB.',
      retry: 'Reintentar',
      clearCache: 'Limpiar Caché y Recargar',
      clearing: 'Limpiando caché…',
      unknown: 'El módulo de inicio no se pudo cargar o superó el tiempo de espera.',
    },
    fr: {
      title: 'Impossible de charger TaleBound',
      body: 'Une erreur critique de démarrage ou de cache a empêché le lancement. Vos projets restent protégés dans IndexedDB.',
      retry: 'Réessayer',
      clearCache: 'Vider le cache et recharger',
      clearing: 'Nettoyage du cache…',
      unknown: 'Le script de démarrage n’a pas pu se charger ou a expiré.',
    },
    ru: {
      title: 'Не удалось загрузить TaleBound',
      body: 'Критическая ошибка запуска или кэша помешала открытию приложения. Ваши проекты сохранены в IndexedDB.',
      retry: 'Повторить',
      clearCache: 'Очистить кэш и перезагрузить',
      clearing: 'Очистка кэша…',
      unknown: 'Не удалось загрузить стартовый модуль или истекло время ожидания.',
    },
    ja: {
      title: 'TaleBound を読み込めませんでした',
      body: '起動時またはキャッシュの重大なエラーにより開始できませんでした。保存されたプロジェクトは IndexedDB に安全に保持されています。',
      retry: '再試行',
      clearCache: 'キャッシュを削除して再読み込み',
      clearing: 'キャッシュを削除中…',
      unknown: '起動スクリプトの読み込みに失敗したか、タイムアウトしました。',
    },
  };

  function getLang() {
    try {
      var raw = (document.documentElement.lang || 'tr').trim().toLowerCase().split('-')[0];
      return Object.prototype.hasOwnProperty.call(COPY, raw) ? raw : 'tr';
    } catch (e) {
      return 'tr';
    }
  }

  function isSameOriginUrl(rawUrl) {
    if (!rawUrl) return false;
    try {
      var resolved = new URL(rawUrl, window.location.href);
      return resolved.origin === window.location.origin;
    } catch (e) {
      return false;
    }
  }

  function formatErrorDetail(err) {
    if (!err) return '';
    if (typeof err === 'string') return err;
    if (err.message) return err.name ? err.name + ': ' + err.message : err.message;
    return String(err);
  }

  function resolveTaleBoundScopeUrl() {
    try {
      var manifestLink = document.querySelector && document.querySelector('link[rel="manifest"]');
      if (manifestLink && manifestLink.href) {
        return new URL('./', manifestLink.href).href;
      }
    } catch (e) {}
    try {
      return new URL('./', window.location.href).href;
    } catch (e) {
      return '';
    }
  }

  async function clearCachesAndReload() {
    try {
      if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
        var taleboundScopeUrl = resolveTaleBoundScopeUrl();
        var regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          regs
            .filter(function (reg) {
              if (!reg || !reg.scope || !taleboundScopeUrl) return false;
              try {
                return new URL(reg.scope).href === taleboundScopeUrl;
              } catch (e) {
                return false;
              }
            })
            .map(function (reg) {
              return reg.unregister().catch(function () {
                return false;
              });
            }),
        );
      }
    } catch (e) {
      console.error('[TaleBound Boot] Service Worker unregister failed:', e);
    }

    try {
      if (typeof caches !== 'undefined' && caches.keys) {
        var keys = await caches.keys();
        await Promise.all(
          keys
            .filter(function (k) {
              return k.indexOf('talebound-') === 0;
            })
            .map(function (k) {
              return caches.delete(k).catch(function () {
                return false;
              });
            }),
        );
      }
    } catch (e) {
      console.error('[TaleBound Boot] Cache deletion failed:', e);
    }

    window.location.reload();
  }

  function renderFallbackScreen(detail) {
    if (booted) return;
    var root = document.getElementById('root');
    if (!root || root.childElementCount > 0) return;

    var copy = COPY[getLang()] || COPY.tr;
    var isDark = true;
    try {
      isDark = document.documentElement.classList.contains('dark');
    } catch (e) {}

    var bg = isDark ? '#111317' : '#f3f4f6';
    var surface = isDark ? '#181b20' : '#ffffff';
    var surface2 = isDark ? '#20242b' : '#f7f8fa';
    var border = isDark ? '#ef4444' : '#dc2626';
    var mutedBorder = isDark ? '#2c313a' : '#d5d9e2';
    var text = isDark ? '#eceff4' : '#161a22';
    var muted = isDark ? '#9ba4b4' : '#525c6d';
    var accentBg = isDark ? '#d99b26' : '#2563eb';
    var accentText = isDark ? '#111317' : '#ffffff';

    try {
      delete document.documentElement.dataset.tbBooting;
    } catch (e) {}
    document.documentElement.style.backgroundColor = bg;
    if (document.body) {
      document.body.style.backgroundColor = bg;
      document.body.style.color = text;
      document.body.style.margin = '0';
      document.body.style.fontFamily =
        '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    }

    var wrap = document.createElement('div');
    wrap.setAttribute('role', 'alert');
    wrap.style.minHeight = '100vh';
    wrap.style.display = 'flex';
    wrap.style.alignItems = 'center';
    wrap.style.justifyContent = 'center';
    wrap.style.padding = '24px';
    wrap.style.boxSizing = 'border-box';
    wrap.style.backgroundColor = bg;

    var card = document.createElement('div');
    card.style.width = '100%';
    card.style.maxWidth = '520px';
    card.style.backgroundColor = surface;
    card.style.color = text;
    card.style.border = '1px solid ' + border;
    card.style.borderRadius = '16px';
    card.style.padding = '24px';
    card.style.boxSizing = 'border-box';
    card.style.boxShadow = '0 20px 45px rgba(0, 0, 0, 0.35)';

    var titleEl = document.createElement('h1');
    titleEl.textContent = copy.title;
    titleEl.style.margin = '0 0 8px 0';
    titleEl.style.fontSize = '18px';
    titleEl.style.fontWeight = '700';

    var bodyEl = document.createElement('p');
    bodyEl.textContent = copy.body;
    bodyEl.style.margin = '0 0 14px 0';
    bodyEl.style.fontSize = '13px';
    bodyEl.style.lineHeight = '1.55';
    bodyEl.style.color = muted;

    var codeBox = document.createElement('div');
    var trimmedDetail = String(detail || copy.unknown).slice(0, 280);
    codeBox.textContent = trimmedDetail;
    codeBox.style.margin = '0 0 18px 0';
    codeBox.style.padding = '10px 12px';
    codeBox.style.borderRadius = '10px';
    codeBox.style.border = '1px solid ' + mutedBorder;
    codeBox.style.backgroundColor = surface2;
    codeBox.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
    codeBox.style.fontSize = '12px';
    codeBox.style.wordBreak = 'break-word';
    codeBox.style.color = text;

    var actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.flexWrap = 'wrap';
    actions.style.gap = '10px';

    var retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.textContent = copy.retry;
    retryBtn.style.cursor = 'pointer';
    retryBtn.style.border = 'none';
    retryBtn.style.borderRadius = '10px';
    retryBtn.style.padding = '10px 16px';
    retryBtn.style.fontSize = '13px';
    retryBtn.style.fontWeight = '600';
    retryBtn.style.backgroundColor = accentBg;
    retryBtn.style.color = accentText;
    retryBtn.addEventListener('click', function () {
      window.location.reload();
    });

    var clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.textContent = copy.clearCache;
    clearBtn.style.cursor = 'pointer';
    clearBtn.style.border = '1px solid ' + mutedBorder;
    clearBtn.style.borderRadius = '10px';
    clearBtn.style.padding = '10px 16px';
    clearBtn.style.fontSize = '13px';
    clearBtn.style.fontWeight = '500';
    clearBtn.style.backgroundColor = surface2;
    clearBtn.style.color = text;
    clearBtn.addEventListener('click', function () {
      clearBtn.disabled = true;
      clearBtn.textContent = copy.clearing;
      void clearCachesAndReload();
    });

    actions.appendChild(retryBtn);
    actions.appendChild(clearBtn);
    card.appendChild(titleEl);
    card.appendChild(bodyEl);
    card.appendChild(codeBox);
    card.appendChild(actions);
    wrap.appendChild(card);
    root.appendChild(wrap);
  }

  function recordFatalBootError(detail, rawError) {
    if (booted) return;
    var text = formatErrorDetail(detail) || COPY[getLang()].unknown;
    if (!firstError) {
      firstError = text;
    }
    console.error('[TaleBound Boot Error]', text, rawError || '');
    if (document.readyState === 'loading') {
      document.addEventListener(
        'DOMContentLoaded',
        function () {
          renderFallbackScreen(firstError);
        },
        {once: true},
      );
    } else {
      renderFallbackScreen(firstError);
    }
  }

  function tryRetryFailedScript(target, rawUrl) {
    if (!target || !rawUrl || !document.createElement) return false;
    var parent = document.head || document.body || document.documentElement;
    if (!parent || !parent.appendChild) return false;
    var alreadyRetried = false;
    try {
      alreadyRetried = Boolean(
        (target.getAttribute && target.getAttribute('data-tb-retry')) ||
          retriedScriptUrls[rawUrl],
      );
    } catch (e) {
      return false;
    }
    if (alreadyRetried) return false;

    var retryUrl = '';
    try {
      var parsed = new URL(rawUrl, window.location.href);
      if (parsed.origin !== window.location.origin) return false;
      parsed.searchParams.set('tb-retry', String(Date.now()));
      retryUrl = parsed.toString();
    } catch (e) {
      return false;
    }

    retriedScriptUrls[rawUrl] = true;
    var scriptType = target.getAttribute ? target.getAttribute('type') : target.type;
    var crossOrigin = target.getAttribute ? target.getAttribute('crossorigin') : target.crossOrigin;
    var referrerPolicy = target.getAttribute
      ? target.getAttribute('referrerpolicy')
      : target.referrerPolicy;
    var integrity = target.getAttribute ? target.getAttribute('integrity') : target.integrity;
    var noModule = Boolean(target.noModule);

    window.setTimeout(function () {
      if (booted) return;
      try {
        var retryEl = document.createElement('script');
        if (scriptType) retryEl.setAttribute('type', scriptType);
        if (crossOrigin !== null && crossOrigin !== undefined && crossOrigin !== '') {
          retryEl.setAttribute('crossorigin', crossOrigin);
        }
        if (referrerPolicy) retryEl.setAttribute('referrerpolicy', referrerPolicy);
        if (integrity) retryEl.setAttribute('integrity', integrity);
        if (noModule) retryEl.noModule = true;
        retryEl.setAttribute('data-tb-retry', '1');
        retryEl.setAttribute('data-tb-origin-url', rawUrl);
        retryEl.src = retryUrl;
        parent.appendChild(retryEl);
      } catch (e) {
        recordFatalBootError('Asset load failed (SCRIPT): ' + rawUrl, e);
      }
    }, 700);
    return true;
  }

  window.addEventListener(
    'error',
    function (event) {
      if (booted) return;
      var target = event && event.target;
      if (target && target !== window && target.tagName) {
        var tag = String(target.tagName).toUpperCase();
        var rel = target.getAttribute ? String(target.getAttribute('rel') || '').toLowerCase() : '';
        var url = target.src || target.href || '';
        // Ignore optional cross-origin fonts/icons; fail fast on same-origin JS or stylesheet load failure
        if ((tag === 'SCRIPT' || (tag === 'LINK' && (rel === 'stylesheet' || rel === 'modulepreload'))) && isSameOriginUrl(url)) {
          if (tag === 'SCRIPT' && tryRetryFailedScript(target, url)) {
            return;
          }
          var displayUrl =
            (target.getAttribute && target.getAttribute('data-tb-origin-url')) || url;
          recordFatalBootError('Asset load failed (' + tag + '): ' + displayUrl, event);
        }
        return;
      }

      if (event && event.message) {
        if (/ResizeObserver loop/i.test(event.message)) return;
        if (event.message === 'Script error.' && !event.filename) return;
        if (event.filename && !isSameOriginUrl(event.filename)) return;
        recordFatalBootError(event.message, event.error || event);
      }
    },
    true,
  );

  function isLikelyFatalBootRejection(reason, detail) {
    if (!reason && !detail) return false;
    if (reason && reason.name === 'AbortError') return false;
    var text = String(detail || '');
    if (/service\s*worker|serviceworker|updatefound|skipwaiting/i.test(text)) {
      return false;
    }
    if (/ChunkLoadError|Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk [\w-]+ failed|SyntaxError|ReferenceError|TypeError/i.test(text)) {
      if (reason && typeof reason.stack === 'string' && /(chrome|moz|safari)-extension:\/\//i.test(reason.stack)) {
        return false;
      }
      return true;
    }
    return false;
  }

  window.addEventListener('unhandledrejection', function (event) {
    if (booted) return;
    var reason = event ? event.reason : null;
    var detail = formatErrorDetail(reason) || '';
    if (!isLikelyFatalBootRejection(reason, detail)) return;
    recordFatalBootError(detail || 'Unhandled startup promise rejection', reason);
  });

  function scheduleWatchdog() {
    if (booted || watchdogTimer) return;
    watchdogTimer = window.setTimeout(function () {
      if (booted) return;
      var root = document.getElementById('root');
      if (root && root.childElementCount === 0) {
        var reason = firstError || COPY[getLang()].unknown;
        console.error('[TaleBound Boot Watchdog]', reason);
        renderFallbackScreen(reason);
      }
    }, 10000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleWatchdog, {once: true});
  } else {
    scheduleWatchdog();
  }

  window.__TALEBOUND_BOOT__ = {
    markOk: function () {
      booted = true;
      if (watchdogTimer) {
        window.clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
    },
    reportError: function (err) {
      recordFatalBootError(formatErrorDetail(err), err);
    },
    clearCachesAndReload: clearCachesAndReload,
  };
})();
