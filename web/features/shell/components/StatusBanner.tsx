'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth';

type BackendState = 'checking' | 'online' | 'offline';

/** Pings /api/health once; the server answers 503 when the database or a configured cache is down. */
function useBackendState(): BackendState {
  const [state, setState] = useState<BackendState>('checking');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/health', { signal: controller.signal, cache: 'no-store' })
      .then((res) => setState(res.ok ? 'online' : 'offline'))
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError')) setState('offline');
      });
    return () => controller.abort();
  }, []);

  return state;
}

export function StatusBanner() {
  const backend = useBackendState();
  const { isGuest, user } = useAuth();

  if (backend === 'offline') {
    return (
      <div role="status" className="w-full bg-amber-900/80 text-amber-100 text-xs px-4 py-2 text-center">
        Backend offline: sign-in, cloud sync, friends and duels are unavailable. Lessons, kana, kanji and vocabulary still work.
      </div>
    );
  }
  if (isGuest && !user) {
    return (
      <div role="status" className="w-full bg-surface-muted text-text-soft text-xs px-4 py-2 text-center">
        Guest mode: learning pages work, but progress, reviews and friends need an account.
      </div>
    );
  }
  return null;
}
