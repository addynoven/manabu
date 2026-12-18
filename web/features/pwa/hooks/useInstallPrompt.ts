'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  INSTALL_DISMISSED_KEY,
  shouldOfferInstall,
  type BeforeInstallPromptEvent,
} from '../models/installPrompt';

export function useInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(INSTALL_DISMISSED_KEY);
    setDismissedAt(stored ? Number(stored) : null);
    setIsStandalone(window.matchMedia('(display-mode: standalone)').matches);

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setPromptEvent(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismiss = useCallback(() => {
    const now = Date.now();
    localStorage.setItem(INSTALL_DISMISSED_KEY, String(now));
    setDismissedAt(now);
  }, []);

  const install = useCallback(async () => {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    setPromptEvent(null);
    if (outcome === 'dismissed') dismiss();
  }, [promptEvent, dismiss]);

  const canInstall = shouldOfferInstall({
    hasPromptEvent: promptEvent !== null,
    isStandalone,
    dismissedAt,
    now: Date.now(),
  });

  return { canInstall, install, dismiss };
}
