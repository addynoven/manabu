import { describe, expect, test } from 'bun:test';
import { addCards, emptySnapshot, grammarCardFace, grammarCardId, grammarCardSeeds, resolveCardFace } from '../src';

const NOW = new Date('2026-03-10T09:00:00Z');

describe('grammar cards', () => {
  test('seeds are deduplicated grammar-typed cards that add once', () => {
    const seeds = grammarCardSeeds(['g4_20', 'g4_20', 'g5_01']);
    expect(seeds).toEqual([
      { cardId: 'grammar:g4_20', cardType: 'grammar' },
      { cardId: 'grammar:g5_01', cardType: 'grammar' },
    ]);
    const once = addCards(emptySnapshot(), seeds, NOW);
    expect(once.cards.map((c) => c.cardType)).toEqual(['grammar', 'grammar']);
    expect(addCards(once, seeds, NOW)).toBe(once);
  });

  test('face shows the pattern, never the raw id', () => {
    const face = grammarCardFace({ pattern: '〜つもり', formation: 'dictionary form + つもり', meaning: 'intend to' });
    const index = new Map([[grammarCardId('g4_20'), face]]);
    expect(resolveCardFace('grammar:g4_20', index).front).toBe('〜つもり');
    expect(resolveCardFace('grammar:missing', index).front).toBe('missing');
  });
});
