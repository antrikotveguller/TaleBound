export interface SwUpdateHandle {
  applyUpdate: () => boolean;
  checkForUpdates: () => Promise<void>;
  dispose: () => void;
}

export interface RegisterSwOptions {
  baseUrl?: string;
  minUpdateIntervalMs?: number;
  applyTimeoutMs?: number;
  onUpdateAvailable?: (waitingWorker: ServiceWorker) => void;
  onUpdateFailed?: () => void;
  onRegisterError?: (error: unknown) => void;
  onControllerReload?: () => void;
}

const DEFAULT_MIN_UPDATE_INTERVAL_MS = 5 * 60 * 1000;
const DEFAULT_APPLY_TIMEOUT_MS = 7000;

export function resolveTaleBoundScopePath(raw?: string): string {
  const trimmed = (raw ?? '/').trim();
  if (!trimmed || trimmed === '/') return '/';

  if (trimmed === '.' || trimmed === './') {
    if (typeof document !== 'undefined') {
      const manifestLink = document.querySelector?.('link[rel="manifest"]') as HTMLLinkElement | null;
      const manifestHref = manifestLink?.href;
      if (manifestHref) {
        try {
          const resolved = new URL('./', manifestHref).pathname;
          return resolved.endsWith('/') ? resolved : `${resolved}/`;
        } catch {
          // Fall through to window.location
        }
      }
    }
    if (typeof window !== 'undefined' && window.location?.href) {
      try {
        const resolved = new URL('./', window.location.href).pathname;
        return resolved.endsWith('/') ? resolved : `${resolved}/`;
      } catch {
        return '/';
      }
    }
    return '/';
  }

  if (!trimmed.startsWith('/') && typeof window !== 'undefined' && window.location?.href) {
    try {
      const resolved = new URL(trimmed, window.location.href).pathname;
      return resolved.endsWith('/') ? resolved : `${resolved}/`;
    } catch {
      // Fall back to path normalization
    }
  }

  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

/**
 * Unregisters ONLY Service Worker registrations scoped to TaleBound so sibling apps
 * sharing the same GitHub Pages origin remain completely untouched.
 */
export async function unregisterTaleBoundServiceWorkers(baseUrl?: string): Promise<void> {
  if (!isServiceWorkerSupported() || typeof navigator.serviceWorker.getRegistrations !== 'function') {
    return;
  }
  const targetScopePath = resolveTaleBoundScopePath(baseUrl);
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      regs
        .filter((reg) => {
          if (!reg?.scope) return false;
          try {
            const scopePath = new URL(reg.scope).pathname;
            const normalized = scopePath.endsWith('/') ? scopePath : `${scopePath}/`;
            return normalized === targetScopePath;
          } catch {
            return false;
          }
        })
        .map((reg) => reg.unregister().catch(() => false)),
    );
  } catch {
    // Ignore cleanup errors in restricted environments
  }
}

export function isServiceWorkerSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    Boolean(navigator.serviceWorker) &&
    window.location.protocol !== 'file:'
  );
}

/**
 * Registers TaleBound's Service Worker with controlled update lifecycle.
 * Never forces auto-reload; waits for explicit user confirmation via `applyUpdate()`.
 */
export function registerTaleBoundServiceWorker(options: RegisterSwOptions = {}): SwUpdateHandle {
  const noopHandle: SwUpdateHandle = {
    applyUpdate: () => false,
    checkForUpdates: async () => {},
    dispose: () => {},
  };

  if (!isServiceWorkerSupported()) {
    return noopHandle;
  }

  const baseUrl = resolveTaleBoundScopePath(options.baseUrl);
  const minInterval = options.minUpdateIntervalMs ?? DEFAULT_MIN_UPDATE_INTERVAL_MS;
  const applyTimeoutMs = options.applyTimeoutMs ?? DEFAULT_APPLY_TIMEOUT_MS;
  const swContainer = navigator.serviceWorker;

  let disposed = false;
  let registration: ServiceWorkerRegistration | null = null;
  let waitingWorker: ServiceWorker | null = null;
  let userRequestedUpdate = false;
  let externalUpdateActivated = false;
  let reloadedForUpdate = false;
  let lastUpdateCheckAt = 0;
  let attachedInstalling: ServiceWorker | null = null;
  let applyTimerId: ReturnType<typeof globalThis.setTimeout> | null = null;
  let trackedApplyingWorker: ServiceWorker | null = null;

  const clearApplyWatchers = () => {
    if (applyTimerId !== null) {
      globalThis.clearTimeout(applyTimerId);
      applyTimerId = null;
    }
    if (trackedApplyingWorker) {
      trackedApplyingWorker.removeEventListener?.('statechange', handleApplyingStateChange);
      trackedApplyingWorker = null;
    }
  };

  const failPendingApply = () => {
    if (!userRequestedUpdate || reloadedForUpdate) return;
    userRequestedUpdate = false;
    clearApplyWatchers();
    if (!disposed) {
      options.onUpdateFailed?.();
    }
  };

  const handleApplyingStateChange = () => {
    if (!trackedApplyingWorker) return;
    if (trackedApplyingWorker.state === 'redundant') {
      if (waitingWorker === trackedApplyingWorker) {
        waitingWorker = null;
      }
      failPendingApply();
    }
  };

  const notifyWaiting = (worker: ServiceWorker | null | undefined) => {
    if (disposed || !worker || !swContainer.controller) return;
    if (waitingWorker === worker) return;
    waitingWorker = worker;
    options.onUpdateAvailable?.(worker);
  };

  const handleInstallingStateChange = () => {
    if (!attachedInstalling) return;
    if (attachedInstalling.state === 'installed' && swContainer.controller) {
      notifyWaiting(attachedInstalling);
    }
  };

  const watchInstalling = (worker: ServiceWorker | null) => {
    if (attachedInstalling) {
      attachedInstalling.removeEventListener('statechange', handleInstallingStateChange);
      attachedInstalling = null;
    }
    if (!worker) return;
    attachedInstalling = worker;
    worker.addEventListener('statechange', handleInstallingStateChange);
    if (worker.state === 'installed' && swContainer.controller) {
      notifyWaiting(worker);
    }
  };

  const handleUpdateFound = () => {
    if (!registration || disposed) return;
    watchInstalling(registration.installing);
  };

  const handleControllerChange = () => {
    if (disposed || !userRequestedUpdate || reloadedForUpdate) return;
    reloadedForUpdate = true;
    clearApplyWatchers();
    if (options.onControllerReload) {
      options.onControllerReload();
    } else {
      window.location.reload();
    }
  };

  const checkForUpdates = async () => {
    if (disposed || !registration) return;
    if (typeof navigator.onLine === 'boolean' && !navigator.onLine) return;
    const now = Date.now();
    if (now - lastUpdateCheckAt < minInterval) return;
    lastUpdateCheckAt = now;
    try {
      await registration.update();
    } catch {
      // Offline or transient update check failure is non-fatal
    }
  };

  const handleVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      void checkForUpdates();
    }
  };

  const handleSwMessage = (event: MessageEvent) => {
    if (disposed || userRequestedUpdate) return;
    const data = event.data as {type?: unknown} | null | undefined;
    if (data && data.type === 'SW_UPDATED') {
      externalUpdateActivated = true;
      options.onUpdateAvailable?.(swContainer.controller ?? ({} as ServiceWorker));
    }
  };

  swContainer.addEventListener('controllerchange', handleControllerChange);
  swContainer.addEventListener('message', handleSwMessage);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  const doRegister = () => {
    if (disposed) return;
    swContainer
      .register(`${baseUrl}sw.js`, {scope: baseUrl, updateViaCache: 'none'})
      .then((reg) => {
        if (disposed) return;
        registration = reg;
        lastUpdateCheckAt = Date.now();

        if (reg.waiting && swContainer.controller) {
          notifyWaiting(reg.waiting);
        }
        if (reg.installing) {
          watchInstalling(reg.installing);
        }
        reg.addEventListener('updatefound', handleUpdateFound);
      })
      .catch((err) => {
        if (disposed) return;
        options.onRegisterError?.(err);
      });
  };

  let loadListenerAttached = false;
  if (typeof document !== 'undefined' && document.readyState === 'complete') {
    doRegister();
  } else {
    loadListenerAttached = true;
    window.addEventListener('load', doRegister, {once: true});
  }

  const applyUpdate = (): boolean => {
    const target = waitingWorker ?? registration?.waiting ?? null;
    if (!target) {
      if (externalUpdateActivated && !reloadedForUpdate) {
        reloadedForUpdate = true;
        if (options.onControllerReload) {
          options.onControllerReload();
        } else {
          window.location.reload();
        }
        return true;
      }
      return false;
    }
    if (target.state === 'redundant') return false;
    clearApplyWatchers();
    userRequestedUpdate = true;
    trackedApplyingWorker = target;
    target.addEventListener?.('statechange', handleApplyingStateChange);
    applyTimerId = globalThis.setTimeout(failPendingApply, applyTimeoutMs);
    try {
      target.postMessage({type: 'SKIP_WAITING'});
      return true;
    } catch {
      userRequestedUpdate = false;
      clearApplyWatchers();
      return false;
    }
  };

  const dispose = () => {
    disposed = true;
    clearApplyWatchers();
    if (loadListenerAttached) {
      window.removeEventListener('load', doRegister);
    }
    swContainer.removeEventListener('controllerchange', handleControllerChange);
    swContainer.removeEventListener('message', handleSwMessage);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    if (registration) {
      registration.removeEventListener('updatefound', handleUpdateFound);
    }
    if (attachedInstalling) {
      attachedInstalling.removeEventListener('statechange', handleInstallingStateChange);
      attachedInstalling = null;
    }
  };

  return {
    applyUpdate,
    checkForUpdates,
    dispose,
  };
}
