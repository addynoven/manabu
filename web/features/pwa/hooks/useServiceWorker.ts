'use client';

import { useCallback, useEffect, useState } from 'react';
import { LOCAL_STROKES_URL, syncContentWithBackend } from '@/features/content';
import { warmableUrls } from '../sw/routing';

function watchForWaitingWorker(
  registration: ServiceWorkerRegistration,
  onWaiting: (worker: ServiceWorker) => void,
) {
  if (registration.waiting && navigator.serviceWorker.controller) onWaiting(registration.waiting);
  registration.addEventListener('updatefound', () => {
    const installing = registration.installing;
    installing?.addEventListener('statechange', () => {
      if (installing.state === 'installed' && navigator.serviceWorker.controller) onWaiting(installing);
    });
  });
}

function warmOfflineCaches(registration: ServiceWorkerRegistration) {
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
  registration.active?.postMessage({
    type: 'CACHE_URLS',
    urls: [...warmableUrls(loaded, location.origin), LOCAL_STROKES_URL],
  });
  void syncContentWithBackend();
}

export function useServiceWorker() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    let reloading = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return;
      reloading = true;
      location.reload();
    });

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        watchForWaitingWorker(registration, setWaitingWorker);
        return navigator.serviceWorker.ready.then(warmOfflineCaches);
      })
      .catch((err) => console.warn('[pwa] service worker registration failed:', err));
  }, []);

  const applyUpdate = useCallback(() => {
    waitingWorker?.postMessage({ type: 'SKIP_WAITING' });
  }, [waitingWorker]);

  return { updateReady: waitingWorker !== null, applyUpdate };
}
