export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const INSTALL_DISMISSED_KEY = 'manabu_install_dismissed_at';
const REPROMPT_AFTER_MS = 14 * 24 * 60 * 60 * 1000;

/** After a dismissal the banner stays away for two weeks so it never nags. */
export function shouldOfferInstall(input: {
  hasPromptEvent: boolean;
  isStandalone: boolean;
  dismissedAt: number | null;
  now: number;
}): boolean {
  if (!input.hasPromptEvent || input.isStandalone) return false;
  if (input.dismissedAt === null) return true;
  return input.now - input.dismissedAt > REPROMPT_AFTER_MS;
}
