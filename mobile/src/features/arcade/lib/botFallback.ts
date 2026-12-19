/** Seconds a player waits for a human before the lobby starts a bot match instead. */
export const BOT_FALLBACK_SECONDS = 15;

export function shouldFallBackToBot(searchStartedAtMs: number, nowMs: number): boolean {
  return nowMs - searchStartedAtMs >= BOT_FALLBACK_SECONDS * 1000;
}
