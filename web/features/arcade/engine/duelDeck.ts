import type { DuelGameType } from '@/features/duels';
import { generateDuelMatch } from './kanjiDuelEngine';
import { generateKarutaMatch } from './karutaEngine';

/** Seconds a player waits for a human before the lobby starts a bot match instead. */
export const BOT_FALLBACK_SECONDS = 15;

export function shouldFallBackToBot(searchStartedAtMs: number, nowMs: number): boolean {
  return nowMs - searchStartedAtMs >= BOT_FALLBACK_SECONDS * 1000;
}

/**
 * Deck shape the duel server stores for a live match.
 * Kanji Duel: array of questions. Karuta: { matCards, readingQueue }. Shiritori: server seeds its own word.
 */
export function buildDuelDeck(game: DuelGameType): unknown {
  if (game === 'kanjiDuel') return generateDuelMatch(true);
  if (game === 'karuta') return generateKarutaMatch(8, 'poem');
  return undefined;
}
