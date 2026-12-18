import { describe, expect, test } from 'bun:test';
import { buildLearnerDeck, type GameWord, type LearnerCardInput } from '../engine/learnerDeck';
import { buildGauntletQuestions } from '../engine/gauntletEngine';

const NOW = Date.parse('2026-12-18T10:00:00Z');
const card = (id: string, dueAt: number, extra: Partial<LearnerCardInput> = {}): LearnerCardInput => ({
  id, kanji: id.split(':')[1], kana: 'かな', meaning: `meaning of ${id}`, dueAt, ...extra,
});
const fallbackWord = (n: number, kind: GameWord['kind'] = 'vocab'): GameWord => ({
  cardId: `${kind}:f${n}`, front: `f${n}`, reading: 'ふ', meaning: `fallback ${kind} ${n}`, kind, fromLearner: false,
});
const fallback = [
  ...Array.from({ length: 12 }, (_, n) => fallbackWord(n)),
  ...Array.from({ length: 12 }, (_, n) => fallbackWord(n, 'kanji')),
];

describe('buildLearnerDeck', () => {
  test('orders due cards before weak before the rest, then fallback', () => {
    const deck = buildLearnerDeck({
      nowMs: NOW,
      fallback,
      cards: [
        card('vocab:rested', NOW + 9e9, { reps: 5, stability: 90 }),
        card('vocab:weak', NOW + 9e9, { reps: 2, stability: 2 }),
        card('vocab:due', NOW - 1000),
        card('exercise-12', NOW - 5000),
      ],
    });
    expect(deck.slice(0, 3).map((word) => word.cardId)).toEqual(['vocab:due', 'vocab:weak', 'vocab:rested']);
    expect(deck.slice(0, 3).every((word) => word.fromLearner)).toBe(true);
    expect(deck.some((word) => word.cardId === 'exercise-12')).toBe(false);
    expect(deck.at(-1)?.fromLearner).toBe(false);
  });

  test('fallback skips words the learner already owns', () => {
    const deck = buildLearnerDeck({ nowMs: NOW, fallback, cards: [card('vocab:f0', NOW)] });
    expect(deck.filter((word) => word.cardId === 'vocab:f0')).toHaveLength(1);
  });
});

describe('buildGauntletQuestions', () => {
  const kana = Array.from({ length: 10 }, (_, n) => ({ kana: `k${n}`, romaji: `r${n}` }));
  const deck = buildLearnerDeck({ nowMs: NOW, fallback, cards: [card('vocab:犬', NOW - 1)] });

  test('same day gives the same ten questions, another day differs', () => {
    const a = buildGauntletQuestions({ dayKey: '2026-12-18', deck, kana });
    const b = buildGauntletQuestions({ dayKey: '2026-12-18', deck, kana });
    const c = buildGauntletQuestions({ dayKey: '2026-12-19', deck, kana });
    expect(a).toHaveLength(10);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  test('every question has four options including the answer', () => {
    for (const question of buildGauntletQuestions({ dayKey: 'x', deck, kana })) {
      expect(question.options).toHaveLength(4);
      expect(question.options).toContain(question.correct);
    }
  });
});
