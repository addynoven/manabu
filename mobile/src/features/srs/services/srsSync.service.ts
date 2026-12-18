import {
  dayKeyOf,
  SyncRequestSchema,
  SyncResponseSchema,
  SYNC_MAX_CARDS,
  SYNC_MAX_LOGS,
  type SyncRequest,
  type SyncResponse,
} from '@manabu/core';
import { apiClient } from '../../../core/api/httpClient';
import { useSrsStore } from '../store/useSrsStore';

export type SrsSyncResult =
  | { status: 'synced'; pushedCards: number; pushedLogs: number }
  | { status: 'skipped'; reason: 'in-flight' }
  | { status: 'failed'; message: string };

const SYNC_PATH = '/api/v1/srs/sync';
let inFlight = false;

function latestInstant(instants: readonly string[], fallback: string | null): string | null {
  return [...instants, ...(fallback ? [fallback] : [])].sort().at(-1) ?? null;
}

/** Builds the next push from local state; exported for tests. */
export function buildSyncRequest(now: Date): { request: SyncRequest; pushedThrough: string | null } {
  const { snapshot, deviceId, cursor, pushedThrough } = useSrsStore.getState();
  const isNew = (instant: string) => pushedThrough === null || instant >= pushedThrough;
  const cards = snapshot.cards.filter(record => isNew(record.updatedAt)).slice(0, SYNC_MAX_CARDS);
  const logs = snapshot.logs.filter(log => isNew(log.reviewedAt)).slice(0, SYNC_MAX_LOGS);
  const request = SyncRequestSchema.parse({
    deviceId,
    cursor,
    cards,
    logs,
    activityDays: snapshot.activityDays,
    today: dayKeyOf(now, -now.getTimezoneOffset()),
  });
  const reached = latestInstant([...cards.map(c => c.updatedAt), ...logs.map(l => l.reviewedAt)], pushedThrough);
  return { request, pushedThrough: reached };
}

/** Per-card last-write-wins plus an append-only review log, merged on the server. Safe to retry. */
export async function syncSrsWithServer(now: Date = new Date()): Promise<SrsSyncResult> {
  if (inFlight) return { status: 'skipped', reason: 'in-flight' };
  inFlight = true;
  try {
    const { request, pushedThrough } = buildSyncRequest(now);
    const result = await apiClient.post<SyncResponse>(SYNC_PATH, request);
    if (!result.ok) return { status: 'failed', message: result.error.message };
    const parsed = SyncResponseSchema.safeParse(result.data);
    if (!parsed.success) return { status: 'failed', message: 'Unexpected sync response' };
    useSrsStore.getState().applySyncResponse(parsed.data, pushedThrough);
    return { status: 'synced', pushedCards: request.cards.length, pushedLogs: request.logs.length };
  } catch (error: unknown) {
    return { status: 'failed', message: error instanceof Error ? error.message : 'Sync failed' };
  } finally {
    inFlight = false;
  }
}
