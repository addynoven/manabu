export type CacheStrategy = 'network-only' | 'cache-first' | 'stale-while-revalidate' | 'navigation';

export interface RouteRequest {
  method: string;
  url: string;
  mode: string;
  selfOrigin: string;
}

const CONTENT_API_PREFIX = '/api/v1/content/';

/** Decides how the worker answers a request. Everything not listed stays on the network (auth, sync, duels). */
export function pickStrategy(req: RouteRequest): CacheStrategy {
  if (req.method !== 'GET') return 'network-only';
  const url = new URL(req.url);
  if (url.origin !== req.selfOrigin) return 'network-only';

  const { pathname } = url;
  if (pathname.startsWith('/_next/static/')) return 'cache-first';
  if (pathname.startsWith('/icons/')) return 'cache-first';
  if (pathname.startsWith(CONTENT_API_PREFIX) || pathname.startsWith('/content/')) {
    return 'stale-while-revalidate';
  }
  if (pathname.startsWith('/api/')) return 'network-only';
  if (req.mode === 'navigate') return 'navigation';
  return 'network-only';
}

export function cacheNames(buildId: string) {
  return {
    shell: `manabu-shell-${buildId}`,
    runtime: 'manabu-runtime-v1',
  };
}

/** Caches from older builds are dropped on activate; the runtime cache survives so offline content is kept. */
export function staleCacheKeys(existing: string[], buildId: string): string[] {
  const current = cacheNames(buildId);
  return existing.filter(
    (key) => key.startsWith('manabu-') && key !== current.shell && key !== current.runtime,
  );
}

/** The first visit loads before the worker controls the page, so the page reports what it already fetched for the worker to keep. */
export function warmableUrls(resourceUrls: string[], selfOrigin: string): string[] {
  const urls = resourceUrls.filter((raw) => {
    try {
      const url = new URL(raw);
      return url.origin === selfOrigin && url.pathname.startsWith('/_next/static/');
    } catch {
      return false;
    }
  });
  return [...new Set(urls)];
}
