import { describe, it, expect } from 'bun:test';
import { transitionFsrs6, type CardState } from '../engine/fsrs6Engine';

const NOW = new Date('2026-01-01T00:00:00Z');
const DAY_MS = 86_400_000;

const newCard = (): CardState => ({
  stability: 0,
  difficulty: 0,
  state: 'new',
  reps: 0,
  lapses: 0,
  lastReview: null,
  dueAt: NOW,
});

describe('FSRS wrapper: transitionFsrs6', () => {
  it('moves a new card into a scheduled state and sets a future due date', () => {
    const { nextState, nextInterval, log } = transitionFsrs6(newCard(), 3, NOW);
    expect(nextState.state).not.toBe('new');
    expect(nextState.reps).toBe(1);
    expect(nextState.dueAt.getTime()).toBeGreaterThan(NOW.getTime());
    expect(nextInterval).toBeGreaterThanOrEqual(1);
    expect(log.rating).toBe(3);
    expect(log.state).toBe('new');
  });

  it('schedules a longer first interval for Easy than for Good, and Good than Again', () => {
    const interval = (rating: 1 | 3 | 4) => transitionFsrs6(newCard(), rating, NOW).nextInterval;
    expect(interval(4)).toBeGreaterThanOrEqual(interval(3));
    expect(interval(3)).toBeGreaterThanOrEqual(interval(1));
  });

  it('grows stability when a review card is answered Good on time', () => {
    const first = transitionFsrs6(newCard(), 3, NOW).nextState;
    const reviewAt = first.dueAt;
    const second = transitionFsrs6(first, 3, reviewAt).nextState;
    expect(second.stability).toBeGreaterThan(first.stability);
    expect(second.reps).toBe(2);
  });

  it('counts a lapse and lowers stability when a review card is forgotten', () => {
    const first = transitionFsrs6(newCard(), 4, NOW).nextState;
    const reviewAt = new Date(first.dueAt.getTime());
    const secondGood = transitionFsrs6(first, 3, reviewAt).nextState;
    const forgot = transitionFsrs6(secondGood, 1, new Date(secondGood.dueAt.getTime()));
    expect(forgot.nextState.lapses).toBe(secondGood.lapses + 1);
    expect(forgot.nextState.stability).toBeLessThan(secondGood.stability);
    expect(forgot.nextState.state).not.toBe('new');
  });

  it('keeps difficulty inside the FSRS 1..10 bounds across repeated ratings', () => {
    let card = newCard();
    let at = NOW;
    for (const rating of [1, 1, 1, 1, 1, 1, 1, 1] as const) {
      card = transitionFsrs6(card, rating, at).nextState;
      at = new Date(card.dueAt.getTime() + DAY_MS);
    }
    expect(card.difficulty).toBeLessThanOrEqual(10);
    for (const rating of [4, 4, 4, 4, 4, 4, 4, 4] as const) {
      card = transitionFsrs6(card, rating, at).nextState;
      at = new Date(card.dueAt.getTime());
    }
    expect(card.difficulty).toBeGreaterThanOrEqual(1);
  });

  it('schedules shorter intervals for a higher desired retention', () => {
    const base = transitionFsrs6(newCard(), 4, NOW).nextState;
    const reviewAt = new Date(NOW.getTime() + 10 * DAY_MS);
    const relaxed = transitionFsrs6(base, 3, reviewAt, 0.8).nextInterval;
    const strict = transitionFsrs6(base, 3, reviewAt, 0.97).nextInterval;
    expect(strict).toBeLessThanOrEqual(relaxed);
  });

  it('is deterministic for identical input', () => {
    const a = transitionFsrs6(newCard(), 3, NOW);
    const b = transitionFsrs6(newCard(), 3, NOW);
    expect(a.nextState).toEqual(b.nextState);
  });

  it('never returns a zero interval for same-day repeat reviews', () => {
    const first = transitionFsrs6(newCard(), 3, NOW).nextState;
    const again = transitionFsrs6(first, 3, new Date(NOW.getTime() + 60_000));
    expect(again.nextInterval).toBeGreaterThanOrEqual(1);
  });
});
