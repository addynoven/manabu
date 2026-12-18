import fc from 'fast-check';
import { CARD_PHASES, CARD_TYPES, type ReviewLogEntry, type SrsCardRecord, type SrsSnapshot } from '../src';

const BASE = Date.parse('2026-01-01T00:00:00Z');
const isoInstant = fc.integer({ min: 0, max: 400 * 24 * 60 }).map((minutes) => new Date(BASE + minutes * 60_000).toISOString());

export const cardRecordArb: fc.Arbitrary<SrsCardRecord> = fc.record({
  cardId: fc.constantFrom('vocab:a', 'vocab:b', 'vocab:c', 'kanji:日'),
  cardType: fc.constantFrom(...CARD_TYPES),
  card: fc.record({
    phase: fc.constantFrom(...CARD_PHASES),
    due: isoInstant,
    stability: fc.double({ min: 0, max: 400, noNaN: true }),
    difficulty: fc.double({ min: 1, max: 10, noNaN: true }),
    scheduledDays: fc.integer({ min: 0, max: 400 }),
    learningSteps: fc.integer({ min: 0, max: 2 }),
    reps: fc.integer({ min: 0, max: 50 }),
    lapses: fc.integer({ min: 0, max: 10 }),
    lastReview: fc.option(isoInstant, { nil: null }),
  }),
  suspended: fc.boolean(),
  deleted: fc.boolean(),
  // Few distinct instants so ties are common and the tie-break is exercised.
  updatedAt: fc.constantFrom('2026-02-01T00:00:00.000Z', '2026-02-02T00:00:00.000Z', '2026-02-03T00:00:00.000Z'),
});

/** A log id fully determines its payload, as in production where ids are unique per review. */
const LOGS: ReviewLogEntry[] = [
  { id: 'd1:1', deviceId: 'd1', cardId: 'vocab:a', grade: 1, phaseBefore: 'new', scheduledDays: 0, reviewedAt: '2026-01-01T00:00:00.000Z' },
  { id: 'd1:2', deviceId: 'd1', cardId: 'vocab:a', grade: 3, phaseBefore: 'learning', scheduledDays: 1, reviewedAt: '2026-01-02T00:00:00.000Z' },
  { id: 'd2:1', deviceId: 'd2', cardId: 'vocab:b', grade: 4, phaseBefore: 'new', scheduledDays: 4, reviewedAt: '2026-01-03T00:00:00.000Z' },
  { id: 'd2:2', deviceId: 'd2', cardId: 'vocab:b', grade: 2, phaseBefore: 'review', scheduledDays: 6, reviewedAt: '2026-01-09T00:00:00.000Z' },
  { id: 'd3:1', deviceId: 'd3', cardId: 'vocab:a', grade: 3, phaseBefore: 'review', scheduledDays: 9, reviewedAt: '2026-01-11T00:00:00.000Z' },
];
export const logArb: fc.Arbitrary<ReviewLogEntry> = fc.constantFrom(...LOGS);

export const snapshotArb: fc.Arbitrary<SrsSnapshot> = fc.record({
  cards: fc.array(cardRecordArb, { maxLength: 6 }),
  logs: fc.array(logArb, { maxLength: 6 }),
  activityDays: fc.array(fc.constantFrom('2026-03-01', '2026-03-02', '2026-03-04'), { maxLength: 3 }),
});
