import type pg from 'pg';
import {
  computeStreak,
  mergeCardRecord,
  type SrsCardRecord,
  type SrsCardPhase,
  type SrsCardType,
  type SyncRequest,
  type SyncResponse,
} from '@manabu/core';
import { getDbPool } from '@/core/db/postgres';
import { invalidateSrsCache } from './srsCache';

interface CardRow {
  card_id: string;
  card_type: SrsCardType;
  state: SrsCardPhase;
  stability: string | number;
  difficulty: string | number;
  reps: number;
  lapses: number;
  learning_steps: number;
  scheduled_days: string | number;
  last_review: Date | null;
  due_at: Date;
  suspended: boolean;
  deleted: boolean;
  updated_at: Date;
}

const CARD_COLUMNS = `card_id, card_type, state, stability, difficulty, reps, lapses, learning_steps,
  scheduled_days, last_review, due_at, suspended, deleted, updated_at`;

/** Learning XP per grade, same scale the review screen advertises. */
const XP_BY_GRADE: Record<number, number> = { 1: 5, 2: 10, 3: 15, 4: 20 };

function rowToRecord(row: CardRow): SrsCardRecord {
  return {
    cardId: row.card_id,
    cardType: row.card_type,
    card: {
      phase: row.state,
      due: row.due_at.toISOString(),
      stability: Number(row.stability),
      difficulty: Number(row.difficulty),
      scheduledDays: Number(row.scheduled_days),
      learningSteps: row.learning_steps,
      reps: row.reps,
      lapses: row.lapses,
      lastReview: row.last_review ? row.last_review.toISOString() : null,
    },
    suspended: row.suspended,
    deleted: row.deleted,
    updatedAt: row.updated_at.toISOString(),
  };
}

async function mergeIncomingCards(client: pg.PoolClient, uid: string, incoming: SrsCardRecord[]): Promise<void> {
  if (incoming.length === 0) return;
  const existing = await client.query<CardRow>(
    `SELECT ${CARD_COLUMNS} FROM manabu.card_states WHERE uid = $1 AND card_id = ANY($2) FOR UPDATE`,
    [uid, incoming.map((record) => record.cardId)],
  );
  const stored = new Map(existing.rows.map((row) => [row.card_id, rowToRecord(row)]));

  for (const record of incoming) {
    const previous = stored.get(record.cardId);
    const winner = previous ? mergeCardRecord(previous, record) : record;
    stored.set(record.cardId, winner);
    if (previous === winner) continue;
    await client.query(
      `INSERT INTO manabu.card_states
         (uid, card_id, card_type, state, stability, difficulty, reps, lapses, learning_steps, scheduled_days,
          last_review, due_at, suspended, deleted, updated_at, synced_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15, now())
       ON CONFLICT (uid, card_id) DO UPDATE SET
         card_type = EXCLUDED.card_type, state = EXCLUDED.state, stability = EXCLUDED.stability,
         difficulty = EXCLUDED.difficulty, reps = EXCLUDED.reps, lapses = EXCLUDED.lapses,
         learning_steps = EXCLUDED.learning_steps, scheduled_days = EXCLUDED.scheduled_days,
         last_review = EXCLUDED.last_review, due_at = EXCLUDED.due_at, suspended = EXCLUDED.suspended,
         deleted = EXCLUDED.deleted, updated_at = EXCLUDED.updated_at, synced_at = now()`,
      [
        uid, winner.cardId, winner.cardType, winner.card.phase, winner.card.stability, winner.card.difficulty,
        winner.card.reps, winner.card.lapses, winner.card.learningSteps, winner.card.scheduledDays,
        winner.card.lastReview, winner.card.due, winner.suspended, winner.deleted, winner.updatedAt,
      ],
    );
  }
}

/** Inserts unseen logs only; returns the XP earned by the logs that were actually new. */
async function appendLogs(client: pg.PoolClient, uid: string, logs: SyncRequest['logs']): Promise<number> {
  let xp = 0;
  for (const log of logs) {
    const result = await client.query(
      `INSERT INTO manabu.review_logs
         (uid, card_id, rating, state, elapsed_days, scheduled_days, reviewed_at, client_id, device_id)
       VALUES ($1,$2,$3,$4,0,$5,$6,$7,$8)
       ON CONFLICT (uid, client_id) WHERE client_id IS NOT NULL DO NOTHING`,
      [uid, log.cardId, log.grade, log.phaseBefore, log.scheduledDays, log.reviewedAt, log.id, log.deviceId],
    );
    if (result.rowCount) xp += XP_BY_GRADE[log.grade];
  }
  return xp;
}

async function recordActivityDays(client: pg.PoolClient, uid: string, days: string[]): Promise<string[]> {
  if (days.length > 0) {
    await client.query(
      `INSERT INTO manabu.activity_days (uid, day) SELECT $1, unnest($2::date[]) ON CONFLICT DO NOTHING`,
      [uid, days],
    );
  }
  const all = await client.query<{ day: string }>(
    `SELECT to_char(day, 'YYYY-MM-DD') AS day FROM manabu.activity_days WHERE uid = $1 ORDER BY day`,
    [uid],
  );
  return all.rows.map((row) => row.day);
}

/** Applies one device's push and returns what that device is missing; safe to retry. */
export async function syncSrsState(uid: string, request: SyncRequest): Promise<SyncResponse> {
  const client = await getDbPool().connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO manabu.profiles (uid, display_name, week_id, friend_code)
       VALUES ($1, 'Manabu Student', $2, $3) ON CONFLICT (uid) DO NOTHING`,
      [uid, '2026-W40', uid.replace(/[^A-HJ-NP-Z2-9]/gi, '').slice(0, 8).padEnd(8, '7').toUpperCase()],
    );

    await mergeIncomingCards(client, uid, request.cards);
    const xpEarned = await appendLogs(client, uid, request.logs);
    const activityDays = await recordActivityDays(client, uid, request.activityDays);
    const streak = computeStreak(activityDays, request.today);

    await client.query(
      `UPDATE manabu.profiles
         SET total_xp = total_xp + $2, weekly_xp = weekly_xp + $2, current_streak = $3,
             last_active_date = $4::date, updated_at = now()
       WHERE uid = $1`,
      [uid, xpEarned, streak.current, activityDays.at(-1) ?? null],
    );

    const changed = await client.query<CardRow>(
      `SELECT ${CARD_COLUMNS} FROM manabu.card_states
        WHERE uid = $1 AND ($2::timestamptz IS NULL OR synced_at > $2::timestamptz)`,
      [uid, request.cursor],
    );
    // Cursor trails by a few seconds so a concurrent transaction that commits late is still picked up next time.
    const clock = await client.query<{ now: Date }>(`SELECT now() - interval '5 seconds' AS now`);
    await client.query('COMMIT');
    await invalidateSrsCache(uid);

    return {
      cards: changed.rows.map(rowToRecord),
      activityDays,
      streak,
      serverTime: clock.rows[0].now.toISOString(),
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
