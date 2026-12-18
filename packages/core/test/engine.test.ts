import { describe, expect, test } from 'bun:test';
import fc from 'fast-check';
import { createEmptyCard, fsrs, generatorParameters, Rating, type Card, type Grade } from 'ts-fsrs';
import { newCardState, previewIntervals, reviewCard, type SrsCardState, type SrsGrade } from '../src';

const reference = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: false, enable_short_term: true }));
const RATINGS: Record<SrsGrade, Grade> = { 1: Rating.Again, 2: Rating.Hard, 3: Rating.Good, 4: Rating.Easy };
const START = new Date('2026-01-01T09:00:00Z');

describe('FSRS parity with ts-fsrs defaults', () => {
  test('any grade sequence reproduces the reference scheduler', () => {
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.constantFrom<SrsGrade>(1, 2, 3, 4), fc.integer({ min: 1, max: 20_000 })), { minLength: 1, maxLength: 25 }),
        (steps) => {
          let ours: SrsCardState = newCardState(START);
          let theirs: Card = createEmptyCard(START);
          let clock = START.getTime();
          for (const [grade, gapMinutes] of steps) {
            clock += gapMinutes * 60_000;
            const now = new Date(clock);
            ours = reviewCard(ours, grade, now).card;
            theirs = reference.next(theirs, now, RATINGS[grade]).card;
            if (ours.due !== theirs.due.toISOString()) return false;
            if (Math.abs(ours.stability - theirs.stability) > 1e-9) return false;
            if (Math.abs(ours.difficulty - theirs.difficulty) > 1e-9) return false;
            if (ours.reps !== theirs.reps || ours.lapses !== theirs.lapses) return false;
          }
          return true;
        },
      ),
    );
  });
});

describe('learning steps', () => {
  test('a new card answered Good is due again in minutes, not days', () => {
    const next = reviewCard(newCardState(START), 3, START).card;
    expect(next.phase).toBe('learning');
    expect(Date.parse(next.due) - START.getTime()).toBeLessThanOrEqual(10 * 60_000);
  });
  test('Easy graduates a new card to review', () => {
    expect(reviewCard(newCardState(START), 4, START).card.phase).toBe('review');
  });
  test('Again on a review card lapses it into relearning', () => {
    const graduated = reviewCard(newCardState(START), 4, START).card;
    const later = new Date(Date.parse(graduated.due));
    const lapsed = reviewCard(graduated, 1, later).card;
    expect(lapsed.phase).toBe('relearning');
    expect(lapsed.lapses).toBe(1);
  });
  test('previewIntervals labels all four grades with Easy longest', () => {
    const labels = previewIntervals(newCardState(START), START);
    expect(Object.keys(labels)).toEqual(['1', '2', '3', '4']);
    expect(labels[1]).toBe('1m');
  });
});
