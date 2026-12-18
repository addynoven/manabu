import { describe, expect, test } from 'bun:test';
import fc from 'fast-check';
import { mergeCards, mergeSnapshots, type SrsSnapshot } from '../src';
import { snapshotArb } from './arbitraries';

// logs may repeat an id with different payloads in random data; real logs never do, so normalise.
function canonical(snapshot: SrsSnapshot): SrsSnapshot {
  const seen = new Set<string>();
  return { ...snapshot, logs: snapshot.logs.filter((log) => !seen.has(log.id) && seen.add(log.id)) };
}
const snapshots = snapshotArb.map(canonical);
const comparable = (s: SrsSnapshot) => JSON.stringify(mergeSnapshots(s, { cards: [], logs: [], activityDays: [] }));

describe('snapshot merge', () => {
  test('is commutative', () => {
    fc.assert(fc.property(snapshots, snapshots, (a, b) => comparable(mergeSnapshots(a, b)) === comparable(mergeSnapshots(b, a))));
  });
  test('is associative', () => {
    fc.assert(
      fc.property(snapshots, snapshots, snapshots, (a, b, c) =>
        comparable(mergeSnapshots(mergeSnapshots(a, b), c)) === comparable(mergeSnapshots(a, mergeSnapshots(b, c))),
      ),
    );
  });
  test('is idempotent', () => {
    fc.assert(fc.property(snapshots, (a) => comparable(mergeSnapshots(a, a)) === comparable(a)));
  });
  test('any delivery order of device pushes converges', () => {
    fc.assert(
      fc.property(fc.array(snapshots, { minLength: 1, maxLength: 5 }), fc.nat(), (pushes, seed) => {
        const empty: SrsSnapshot = { cards: [], logs: [], activityDays: [] };
        const inOrder = pushes.reduce(mergeSnapshots, empty);
        const rotated = [...pushes.slice(seed % pushes.length), ...pushes.slice(0, seed % pushes.length)].reverse();
        return comparable(rotated.reduce(mergeSnapshots, empty)) === comparable(inOrder);
      }),
    );
  });
});

describe('per-card last-write-wins', () => {
  const base = {
    cardId: 'vocab:a', cardType: 'vocab' as const, suspended: false,
    card: { phase: 'review' as const, due: '2026-03-01T00:00:00.000Z', stability: 3, difficulty: 5, scheduledDays: 3, learningSteps: 0, reps: 2, lapses: 0, lastReview: null },
  };
  test('newer write wins', () => {
    const older = { ...base, deleted: false, updatedAt: '2026-02-01T00:00:00.000Z' };
    const newer = { ...base, card: { ...base.card, reps: 9 }, deleted: false, updatedAt: '2026-02-02T00:00:00.000Z' };
    expect(mergeCards([older], [newer])[0].card.reps).toBe(9);
  });
  test('tombstone wins a tie and a newer live copy revives the card', () => {
    const live = { ...base, deleted: false, updatedAt: '2026-02-01T00:00:00.000Z' };
    const tomb = { ...live, deleted: true };
    expect(mergeCards([live], [tomb])[0].deleted).toBe(true);
    const revived = { ...live, updatedAt: '2026-02-05T00:00:00.000Z' };
    expect(mergeCards([tomb], [revived])[0].deleted).toBe(false);
  });
});
