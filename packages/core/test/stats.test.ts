import { describe, expect, test } from 'bun:test';
import { addCards, applyReview, computeSrsStats, emptySnapshot } from '../src';

const NOW = new Date('2026-03-10T09:00:00Z');
const DAY = 86_400_000;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => ({ cardId: `vocab:w${i}`, cardType: 'vocab' as const }));
const review = (snapshot: ReturnType<typeof emptySnapshot>, cardId: string, grade: 1 | 2 | 3 | 4, at: Date, n: number) =>
  applyReview(snapshot, { cardId, grade, now: at, deviceId: 'd', logId: `d:${n}`, dayKey: at.toISOString().slice(0, 10) });

describe('computeSrsStats', () => {
  test('an empty deck reports zeros and no retention, never an invented figure', () => {
    const stats = computeSrsStats({ cards: [], logs: [], now: NOW, offsetMinutes: 0 });
    expect(stats.totalCards).toBe(0);
    expect(stats.retention).toBeNull();
    expect(stats.forecast).toHaveLength(7);
    expect(stats.forecast.every((day) => day.due === 0)).toBe(true);
  });

  test('new cards are counted as new and are not forecast as due', () => {
    const snapshot = addCards(emptySnapshot(), seeds(4), NOW);
    const stats = computeSrsStats({ cards: snapshot.cards, logs: snapshot.logs, now: NOW, offsetMinutes: 0 });
    expect(stats.phases).toEqual({ new: 4, learning: 0, review: 0 });
    expect(stats.dueNow).toBe(0);
  });

  test('forecast buckets real due dates and folds overdue cards into today', () => {
    let snapshot = addCards(emptySnapshot(), seeds(2), NOW);
    snapshot = review(snapshot, 'vocab:w0', 4, NOW, 1);
    snapshot = review(snapshot, 'vocab:w1', 4, NOW, 2);
    const later = new Date(NOW.getTime() + 40 * DAY);
    const stats = computeSrsStats({ cards: snapshot.cards, logs: snapshot.logs, now: later, offsetMinutes: 0 });
    expect(stats.dueNow).toBe(2);
    expect(stats.dueToday).toBe(2);
    expect(stats.phases.review + stats.phases.learning).toBe(2);
    const total = stats.forecast.reduce((sum, day) => sum + day.due, 0);
    expect(total).toBe(2);
  });

  test('retention counts only review-phase attempts and treats Again as a miss', () => {
    let snapshot = addCards(emptySnapshot(), seeds(1), NOW);
    snapshot = review(snapshot, 'vocab:w0', 4, NOW, 1);
    expect(computeSrsStats({ cards: snapshot.cards, logs: snapshot.logs, now: NOW, offsetMinutes: 0 }).retention).toBeNull();
    const t2 = new Date(NOW.getTime() + 30 * DAY);
    snapshot = review(snapshot, 'vocab:w0', 3, t2, 2);
    const t3 = new Date(t2.getTime() + 10 * DAY);
    snapshot = review(snapshot, 'vocab:w0', 1, t3, 3);
    const stats = computeSrsStats({ cards: snapshot.cards, logs: snapshot.logs, now: t3, offsetMinutes: 0 });
    expect(stats.retention).toEqual({ rate: 0.5, sampleSize: 2 });
  });
});
