import { describe, expect, it, afterAll } from 'bun:test';
import { addCards, applyReview, emptySnapshot, type SyncRequest } from '@manabu/core';
import { query } from '../../../core/db/postgres';
import { syncSrsState } from '../repositories/srsSyncRepository';

// Needs a real Postgres (DATABASE_URL) with `bun run migrate` applied; skipped cleanly otherwise.
const describeWithDb = process.env.DATABASE_URL ? describe : describe.skip;

describeWithDb('SRS sync against Postgres', () => {
  const uid = 'srs_sync_test_uid';
  const now = new Date('2026-03-10T09:00:00Z');
  afterAll(async () => {
    await query(`DELETE FROM manabu.profiles WHERE uid = $1`, [uid]);
  });

  function pushOf(snapshot = emptySnapshot(), cursor: string | null = null): SyncRequest {
    return { deviceId: 'dev1', cursor, cards: snapshot.cards, logs: snapshot.logs, activityDays: snapshot.activityDays, today: '2026-03-10' };
  }

  it('stores cards, appends each log once and derives the streak from activity days', async () => {
    const created = addCards(emptySnapshot(), [{ cardId: 'vocab:テスト', cardType: 'vocab' }], now);
    const reviewed = applyReview(created, { cardId: 'vocab:テスト', grade: 3, now, deviceId: 'dev1', logId: 'dev1:1', dayKey: '2026-03-10' });
    const withDays = { ...reviewed, activityDays: ['2026-03-09', '2026-03-10'] };

    const first = await syncSrsState(uid, pushOf(withDays));
    expect(first.cards).toHaveLength(1);
    expect(first.streak.current).toBe(2);

    await syncSrsState(uid, pushOf(withDays));
    const logs = await query(`SELECT 1 FROM manabu.review_logs WHERE uid = $1`, [uid]);
    expect(logs.rows).toHaveLength(1);

    const pulled = await syncSrsState(uid, pushOf(emptySnapshot(), first.serverTime));
    expect(pulled.cards.length).toBeLessThanOrEqual(1);
  });

  it('keeps the newer write when an older device pushes late', async () => {
    const created = addCards(emptySnapshot(), [{ cardId: 'vocab:late', cardType: 'vocab' }], now);
    const newer = applyReview(created, { cardId: 'vocab:late', grade: 4, now: new Date('2026-03-11T09:00:00Z'), deviceId: 'dev2', logId: 'dev2:1', dayKey: '2026-03-11' });
    await syncSrsState(uid, pushOf(newer));
    const result = await syncSrsState(uid, pushOf(created));
    const card = result.cards.find((c) => c.cardId === 'vocab:late');
    expect(card?.card.reps).toBe(1);
  });
});
