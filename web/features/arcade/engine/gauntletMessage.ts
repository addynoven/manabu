interface GauntletMessageInput {
  isSubmitting: boolean;
  xpEarned: number;
  isSignedIn: boolean;
}

/** Only promises XP and review write-back when the run really granted XP to a signed-in learner. */
export function gauntletResultMessage({ isSubmitting, xpEarned, isSignedIn }: GauntletMessageInput): string {
  if (isSubmitting) return 'Saving your result...';
  if (!isSignedIn) return 'Sign in to earn XP and send missed cards back to your review queue.';
  if (xpEarned > 0) return `+${xpEarned} XP earned. Misses on your own cards are back in your review queue.`;
  return "No XP this time: today's Gauntlet XP is already claimed.";
}
