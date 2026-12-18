import { describe, expect, test } from 'bun:test';
import {
  addCards, applyReview, buildSession, cardSeedsForLesson, computeStreak, countToday, dayKeyOf, emptySnapshot,
  mergeSnapshots, migrateGuestSnapshot, resolveCardFace, type SrsSnapshot,
} from '../src';

const NOW = new Date('2026-03-10T09:00:00Z');
const seedsFor = (n: number) => Array.from({ length: n }, (_, i) => ({ cardId: `vocab:w${i}`, cardType: 'vocab' as const }));

describe('lessons create cards', () => {
  test('one deduplicated vocab card per taught word, and re-completing creates nothing', () => {
    const seeds = cardSeedsForLesson({ lessonId: 'u1_l1', vocabKeywords: ['はい', 'はい', 'いいえ', ' '] });
    expect(seeds.map((s) => s.cardId)).toEqual(['vocab:はい', 'vocab:いいえ']);
    const once = addCards(emptySnapshot(), seeds, NOW);
    expect(once.cards).toHaveLength(2);
    expect(addCards(once, seeds, NOW)).toBe(once);
  });
});

describe('daily limits', () => {
  test('new cards are capped per day, counting those already introduced today', () => {
    const snapshot = addCards(emptySnapshot(), seedsFor(30), NOW);
    const limits = { newCardsPerDay: 5, reviewsPerDay: 100 };
    expect(buildSession({ cards: snapshot.cards, now: NOW, limits, today: { newIntroduced: 0, reviewed: 0, total: 0 } })).toHaveLength(5);
    expect(buildSession({ cards: snapshot.cards, now: NOW, limits, today: { newIntroduced: 5, reviewed: 0, total: 5 } })).toHaveLength(0);
  });
  test('review cap leaves learning-step cards alone', () => {
    let snapshot = addCards(emptySnapshot(), seedsFor(3), NOW);
    snapshot = applyReview(snapshot, { cardId: 'vocab:w0', grade: 4, now: NOW, deviceId: 'd', logId: 'd:1', dayKey: '2026-03-10' });
    snapshot = applyReview(snapshot, { cardId: 'vocab:w1', grade: 3, now: NOW, deviceId: 'd', logId: 'd:2', dayKey: '2026-03-10' });
    const later = new Date(NOW.getTime() + 3 * 86_400_000);
    const session = buildSession({ cards: snapshot.cards, now: later, limits: { newCardsPerDay: 0, reviewsPerDay: 0 }, today: { newIntroduced: 0, reviewed: 0, total: 0 } });
    expect(session.map((r) => r.cardId)).toEqual(['vocab:w1']);
  });
  test('countToday uses the learner local day', () => {
    const snapshot = applyReview(addCards(emptySnapshot(), seedsFor(1), NOW), { cardId: 'vocab:w0', grade: 3, now: NOW, deviceId: 'd', logId: 'd:1', dayKey: '2026-03-10' });
    expect(countToday(snapshot.logs, '2026-03-10', 0).newIntroduced).toBe(1);
    expect(countToday(snapshot.logs, '2026-03-11', 900).newIntroduced).toBe(1);
  });
  test('dayKeyOf honours the timezone offset', () => {
    expect(dayKeyOf('2026-03-10T20:00:00Z', 330)).toBe('2026-03-11');
  });
});

describe('streak', () => {
  test('counts consecutive days and stays alive until the end of tomorrow', () => {
    const days = ['2026-03-07', '2026-03-08', '2026-03-09'];
    expect(computeStreak(days, '2026-03-09')).toEqual({ current: 3, longest: 3 });
    expect(computeStreak(days, '2026-03-10').current).toBe(3);
  });
  test('resets after a missed day', () => {
    expect(computeStreak(['2026-03-07', '2026-03-08'], '2026-03-10')).toEqual({ current: 0, longest: 2 });
  });
});

describe('guest to account migration', () => {
  test('guest progress and account progress both survive', () => {
    const guest: SrsSnapshot = applyReview(addCards(emptySnapshot(), seedsFor(2), NOW), { cardId: 'vocab:w0', grade: 3, now: NOW, deviceId: 'guest', logId: 'guest:1', dayKey: '2026-03-10' });
    const account = addCards(emptySnapshot(), [{ cardId: 'vocab:other', cardType: 'vocab' }], NOW);
    const merged = migrateGuestSnapshot(guest, account);
    expect(merged.cards.map((r) => r.cardId).sort()).toEqual(['vocab:other', 'vocab:w0', 'vocab:w1']);
    expect(merged.logs).toHaveLength(1);
    expect(mergeSnapshots(account, guest)).toEqual(merged);
  });
});

describe('card faces', () => {
  test('unknown ids fall back to readable text, not the raw prefix', () => {
    expect(resolveCardFace('kanji:日', new Map()).front).toBe('日');
  });
});

describe('stageOfCard', () => {
  test('new cards are stage 1 and stability raises the stage up to 9', async () => {
    const { stageOfCard, newCardState } = await import('../src');
    const fresh = newCardState(NOW);
    expect(stageOfCard(fresh)).toBe(1);
    expect(stageOfCard({ ...fresh, phase: 'review', stability: 1 })).toBe(3);
    expect(stageOfCard({ ...fresh, phase: 'review', stability: 500 })).toBe(9);
  });
});

describe('settings and goal', () => {
  test('lessons count towards the daily goal', async () => {
    const { dailyGoalProgress, sanitizeSrsSettings, DEFAULT_SRS_SETTINGS } = await import('../src');
    expect(dailyGoalProgress(5, 1, 20)).toEqual({ done: 15, goal: 20, reached: false });
    expect(dailyGoalProgress(10, 1, 20).reached).toBe(true);
    expect(sanitizeSrsSettings({ newCardsPerDay: 9999, reviewsPerDay: 'x', dailyGoal: -3 })).toEqual({
      ...DEFAULT_SRS_SETTINGS, newCardsPerDay: 200, dailyGoal: 1,
    });
    expect(sanitizeSrsSettings(null)).toEqual(DEFAULT_SRS_SETTINGS);
  });
  test('resetLeech clears lapses and suspension, deleteCard tombstones', async () => {
    const { resetLeech, deleteCard } = await import('../src');
    const base = addCards(emptySnapshot(), seedsFor(1), NOW);
    const leech = { ...base, cards: base.cards.map((r) => ({ ...r, suspended: true, card: { ...r.card, lapses: 9 } })) };
    const later = new Date(NOW.getTime() + 1000);
    const fixed = resetLeech(leech, 'vocab:w0', later);
    expect(fixed.cards[0].card.lapses).toBe(0);
    expect(fixed.cards[0].suspended).toBe(false);
    expect(deleteCard(fixed, 'vocab:w0', later).cards[0].deleted).toBe(true);
  });
});
