import { describe, expect, test } from 'bun:test';
import { addCards, applyReview, emptySnapshot } from '@manabu/core';
import { emptyLedger, planGameReview } from '../engine/gameRewards';

describe('game results written through the core engine', () => {
  test('a game miss becomes an Again review log entry and a clean answer a Good one', () => {
    const now = new Date('2026-12-18T10:00:00Z');
    let snapshot = addCards(emptySnapshot(), [
      { cardId: 'vocab:犬', cardType: 'vocab' },
      { cardId: 'vocab:猫', cardType: 'vocab' },
    ], now);

    let ledger = emptyLedger('2026-12-18');
    for (const [cardId, correct] of [['vocab:犬', false], ['vocab:猫', true]] as const) {
      const plan = planGameReview(ledger, { cardId, correct, isLearnerCard: true, isDue: true });
      if (!plan.record) throw new Error('expected the review to be recorded');
      ledger = plan.ledger;
      snapshot = applyReview(snapshot, {
        cardId, grade: plan.grade, now, deviceId: 'test-device', logId: `log-${cardId}`, dayKey: '2026-12-18',
      });
    }

    expect(snapshot.logs.map(log => [log.cardId, log.grade])).toEqual([['vocab:犬', 1], ['vocab:猫', 3]]);
    expect(snapshot.activityDays).toEqual(['2026-12-18']);
    expect(ledger.reviews).toBe(2);
  });
});
