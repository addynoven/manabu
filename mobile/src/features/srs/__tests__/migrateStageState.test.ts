import { describe, it, expect } from 'vitest';
import { migrateMasteryToSnapshot } from '../services/migrateStageState';
import { cardIdForMastery, scheduleOfCard } from '../services/cardMapping';
import type { CharacterMastery } from '../../progress/models/progress.model';

const now = new Date('2026-10-01T00:00:00.000Z');

function mastery(overrides: Partial<CharacterMastery>): CharacterMastery {
  return {
    character: '日',
    category: 'kanji',
    correct: 5,
    incorrect: 2,
    total: 7,
    accuracy: 71,
    masteryLevel: 'learning',
    lastPracticedAt: '2026-09-25T00:00:00.000Z',
    srsStage: 'guru-1',
    nextReviewAt: '2026-10-02T00:00:00.000Z',
    intervalDays: 7,
    streak: 1,
    ...overrides,
  };
}

describe('migrateMasteryToSnapshot', () => {
  it('turns scheduled items into cards that keep their due date and spacing', () => {
    const snapshot = migrateMasteryToSnapshot({ 日: mastery({}) }, now);
    expect(snapshot.cards).toHaveLength(1);
    const [record] = snapshot.cards;
    expect(record.cardId).toBe('kanji:日');
    expect(record.cardType).toBe('kanji');
    expect(record.card.phase).toBe('review');
    expect(record.card.due).toBe('2026-10-02T00:00:00.000Z');
    expect(record.card.stability).toBe(7);
    expect(scheduleOfCard(record.card).srsStage).toBe('guru-1');
  });

  it('skips items that were never scheduled and does not duplicate existing cards', () => {
    const items = { 日: mastery({}), あ: mastery({ character: 'あ', category: 'kana', nextReviewAt: null }) };
    const first = migrateMasteryToSnapshot(items, now);
    expect(first.cards.map(card => card.cardId)).toEqual(['kanji:日']);
    expect(migrateMasteryToSnapshot(items, now, first).cards).toHaveLength(1);
  });

  it('never migrates a card straight into leech suspension', () => {
    const snapshot = migrateMasteryToSnapshot({ 日: mastery({ incorrect: 40, total: 45 }) }, now);
    expect(snapshot.cards[0].card.lapses).toBeLessThan(8);
  });

  it('files kana as vocab-typed cards under a kana id', () => {
    expect(cardIdForMastery('あ', 'kana')).toBe('kana:あ');
  });
});
