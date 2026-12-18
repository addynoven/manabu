import { describe, expect, test } from 'bun:test';
import {
  DAILY_GAME_REVIEW_CAP, DAILY_GAME_XP_CAP, emptyLedger, grantXp, ledgerForDay, planGameReview,
  xpForGauntlet, xpForRun,
} from '../engine/gameRewards';

const dueCard = { cardId: 'vocab:犬', correct: true, isLearnerCard: true, isDue: true };

describe('planGameReview', () => {
  test('a miss is Again and a clean answer is Good', () => {
    const miss = planGameReview(emptyLedger('d'), { ...dueCard, correct: false });
    const clean = planGameReview(emptyLedger('d'), dueCard);
    expect(miss.record && miss.grade).toBe(1);
    expect(clean.record && clean.grade).toBe(3);
  });

  test('each card counts once per day', () => {
    const first = planGameReview(emptyLedger('d'), dueCard);
    if (!first.record) throw new Error('expected a record');
    expect(planGameReview(first.ledger, dueCard)).toEqual({ record: false, reason: 'already-counted' });
  });

  test('stops at the daily cap', () => {
    const full = { ...emptyLedger('d'), reviews: DAILY_GAME_REVIEW_CAP };
    expect(planGameReview(full, dueCard)).toEqual({ record: false, reason: 'cap-reached' });
  });

  test('clean answers on cards that are not due do not count, misses still do', () => {
    const early = { ...dueCard, isDue: false };
    expect(planGameReview(emptyLedger('d'), early)).toEqual({ record: false, reason: 'not-due' });
    expect(planGameReview(emptyLedger('d'), { ...early, correct: false }).record).toBe(true);
  });

  test('fallback words never produce a review', () => {
    expect(planGameReview(emptyLedger('d'), { ...dueCard, isLearnerCard: false })).toEqual({ record: false, reason: 'not-a-card' });
  });

  test('a new day resets the ledger', () => {
    const old = { ...emptyLedger('yesterday'), reviews: 30 };
    expect(ledgerForDay(old, 'today')).toEqual(emptyLedger('today'));
  });
});

describe('xp', () => {
  test('random tapping earns nothing', () => {
    expect(xpForRun({ game: 'catch', correct: 2, total: 10 })).toBe(0);
  });
  test('a run is capped and paid by clean answers', () => {
    expect(xpForRun({ game: 'survival', correct: 8, total: 10 })).toBe(21);
    expect(xpForRun({ game: 'survival', correct: 500, total: 500 })).toBe(45);
  });
  test('gauntlet pays for correct, finishing and perfect, not score', () => {
    expect(xpForGauntlet({ correct: 10, total: 10 })).toBe(100);
    expect(xpForGauntlet({ correct: 6, total: 10 })).toBe(55);
  });
  test('daily xp cap holds', () => {
    const near = { ...emptyLedger('d'), xp: DAILY_GAME_XP_CAP - 10 };
    expect(grantXp(near, 100).granted).toBe(10);
    expect(grantXp(grantXp(near, 100).ledger, 100).granted).toBe(0);
  });
});
