import {lazy, type LazyExoticComponent} from 'react';

const CHUNK_ERROR_PATTERNS = [
  /ChunkLoadError/i,
  /Failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /Importing a module script failed/i,
  /Loading chunk [\w-]+ failed/i,
];

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const name = typeof error === 'object' && 'name' in error ? String(error.name ?? '') : '';
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && 'message' in error
        ? String(error.message ?? '')
        : String(error);
  return CHUNK_ERROR_PATTERNS.some((re) => re.test(name) || re.test(message));
}

export interface LazyRetryOptions {
  retries?: number;
  retryDelayMs?: number;
}

/**
 * Wraps dynamic imports so transient network glitches or stale chunk races
 * retry once cleanly before propagating to an ErrorBoundary (never auto-reloads).
 */
export async function importWithRetry<T>(
  factory: () => Promise<T>,
  options: LazyRetryOptions = {},
): Promise<T> {
  const retries = Math.max(0, Math.min(3, options.retries ?? 1));
  const retryDelayMs = Math.max(0, options.retryDelayMs ?? 250);

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await factory();
    } catch (err) {
      lastError = err;
      if (attempt >= retries) break;
      if (retryDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

type LazyComponentConstraint =
  Parameters<typeof lazy>[0] extends () => Promise<{default: infer C}> ? C : never;

export function lazyWithRetry<T extends LazyComponentConstraint>(
  factory: () => Promise<{default: T}>,
  options?: LazyRetryOptions,
): LazyExoticComponent<T> {
  return lazy(() => importWithRetry(factory, options));
}
