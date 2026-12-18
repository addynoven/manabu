'use client';

import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { useServiceWorker } from '../hooks/useServiceWorker';

const BANNER_CLASS =
  'fixed bottom-4 left-1/2 z-[100] flex w-[min(92vw,28rem)] -translate-x-1/2 items-center gap-3 rounded-xl border border-border-hairline bg-surface-elevated px-4 py-3 text-sm text-text-primary shadow-lg';
const ACTION_CLASS = 'rounded-lg bg-primary-container px-3 py-1.5 font-semibold text-on-primary-container';

export function PwaProvider() {
  const { updateReady, applyUpdate } = useServiceWorker();
  const { canInstall, install, dismiss } = useInstallPrompt();

  if (updateReady) {
    return (
      <div role="status" className={BANNER_CLASS}>
        <span className="flex-1">A new version of Manabu is ready.</span>
        <button type="button" className={ACTION_CLASS} onClick={applyUpdate}>
          Reload
        </button>
      </div>
    );
  }

  if (canInstall) {
    return (
      <div role="dialog" aria-label="Install Manabu" className={BANNER_CLASS}>
        <span className="flex-1">Install Manabu to study offline.</span>
        <button type="button" className="px-2 text-text-secondary" onClick={dismiss}>
          Not now
        </button>
        <button type="button" className={ACTION_CLASS} onClick={install}>
          Install
        </button>
      </div>
    );
  }

  return null;
}
