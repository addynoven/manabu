/// <reference lib="webworker" />
import { cacheNames, pickStrategy, staleCacheKeys } from './routing';

declare const BUILD_ID: string;
declare const PRECACHE_URLS: string[];
declare const self: ServiceWorkerGlobalScope;

const names = cacheNames(BUILD_ID);
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(names.shell).then((cache) => cache.addAll(PRECACHE_URLS)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const stale = staleCacheKeys(await caches.keys(), BUILD_ID);
      await Promise.all(stale.map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

// The page asks for activation only after the learner accepts the update prompt.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
  if (event.data?.type === 'CACHE_URLS' && Array.isArray(event.data.urls)) {
    const urls = event.data.urls as string[];
    event.waitUntil(
      caches.open(names.runtime).then((cache) => Promise.all(urls.map((url) => cache.add(url).catch(() => undefined)))),
    );
  }
});

async function cacheFirst(request: Request): Promise<Response> {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(names.runtime)).put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request: Request, event: FetchEvent): Promise<Response> {
  const cache = await caches.open(names.runtime);
  const cached = await cache.match(request);
  const refresh = fetch(request).then((response) => {
    if (response.ok) void cache.put(request, response.clone());
    return response;
  });
  if (cached) {
    event.waitUntil(refresh.catch(() => undefined));
    return cached;
  }
  return refresh;
}

async function navigation(request: Request): Promise<Response> {
  const cache = await caches.open(names.runtime);
  try {
    const response = await fetch(request);
    if (response.ok) void cache.put(request, response.clone());
    return response;
  } catch {
    const cached = (await cache.match(request)) ?? (await caches.match(request)) ?? (await cache.match('/'));
    return cached ?? (await caches.match(OFFLINE_URL)) ?? Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const strategy = pickStrategy({
    method: request.method,
    url: request.url,
    mode: request.mode,
    selfOrigin: self.location.origin,
  });
  if (strategy === 'network-only') return;
  if (strategy === 'cache-first') event.respondWith(cacheFirst(request));
  else if (strategy === 'stale-while-revalidate') event.respondWith(staleWhileRevalidate(request, event));
  else event.respondWith(navigation(request));
});
