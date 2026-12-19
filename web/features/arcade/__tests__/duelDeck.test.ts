import { describe, it, expect } from 'bun:test';
import { BOT_FALLBACK_SECONDS, buildDuelDeck, shouldFallBackToBot } from '../engine/duelDeck';

describe('duel deck and bot fallback', () => {
  it('falls back to a bot only after the wait window', () => {
    expect(shouldFallBackToBot(0, (BOT_FALLBACK_SECONDS - 1) * 1000)).toBe(false);
    expect(shouldFallBackToBot(0, BOT_FALLBACK_SECONDS * 1000)).toBe(true);
  });

  it('builds a non-empty deck for question games and none for shiritori', () => {
    expect((buildDuelDeck('kanjiDuel') as unknown[]).length).toBeGreaterThan(0);
    const karuta = buildDuelDeck('karuta') as { readingQueue: unknown[] };
    expect(karuta.readingQueue.length).toBeGreaterThan(0);
    expect(buildDuelDeck('shiritori')).toBeUndefined();
  });
});
