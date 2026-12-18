import {
  addCards,
  applyReview,
  dayKeyOf,
  emptySnapshot,
  mergeCards,
  mergeActivityDays,
  migrateGuestSnapshot,
  recordActivityDay,
  resetLeech,
  deleteCard,
  type CardSeed,
  type SrsCardRecord,
  type SrsGrade,
  type SrsSnapshot,
  type SyncRequest,
  type SyncResponse,
} from '@manabu/core';
import type { SrsLocalStore, SyncMeta } from '../repositories/srsLocalStore';

export const GUEST_NAMESPACE = 'guest';

export interface SrsContext {
  store: SrsLocalStore;
  namespace: string;
  now: () => Date;
  /** `-new Date().getTimezoneOffset()`: minutes the learner's local time is ahead of UTC. */
  offsetMinutes: number;
  newId: () => string;
}

export type PostSync = (request: SyncRequest) => Promise<SyncResponse | null>;

async function ensureMeta(context: SrsContext): Promise<SyncMeta> {
  const existing = await context.store.loadMeta(context.namespace);
  if (existing) return existing;
  const created: SyncMeta = { deviceId: context.newId().slice(0, 36), cursor: null, pushedThrough: null };
  await context.store.saveMeta(context.namespace, created);
  return created;
}

export function loadSnapshot(context: SrsContext): Promise<SrsSnapshot> {
  return context.store.loadSnapshot(context.namespace);
}

/** Completing a lesson explicitly creates its cards and counts as activity for the streak. */
export async function createCards(
  context: SrsContext,
  seeds: readonly CardSeed[],
): Promise<SrsSnapshot> {
  const before = await loadSnapshot(context);
  const now = context.now();
  const withCards = addCards(before, seeds, now);
  const after = recordActivityDay(withCards, dayKeyOf(now, context.offsetMinutes));
  await persistChanges(context, before, after);
  return after;
}

export async function reviewCardNow(
  context: SrsContext,
  cardId: string,
  grade: SrsGrade,
): Promise<SrsSnapshot> {
  const before = await loadSnapshot(context);
  const meta = await ensureMeta(context);
  const now = context.now();
  const after = applyReview(before, {
    cardId,
    grade,
    now,
    deviceId: meta.deviceId,
    logId: `${meta.deviceId}:${context.newId()}`,
    dayKey: dayKeyOf(now, context.offsetMinutes),
  });
  await persistChanges(context, before, after);
  return after;
}

export async function resetLeechCard(context: SrsContext, cardId: string): Promise<SrsSnapshot> {
  const before = await loadSnapshot(context);
  const after = resetLeech(before, cardId, context.now());
  await persistChanges(context, before, after);
  return after;
}

export async function removeCard(context: SrsContext, cardId: string): Promise<SrsSnapshot> {
  const before = await loadSnapshot(context);
  const after = deleteCard(before, cardId, context.now());
  await persistChanges(context, before, after);
  return after;
}

async function persistChanges(context: SrsContext, before: SrsSnapshot, after: SrsSnapshot): Promise<void> {
  const knownCards = new Map(before.cards.map((card) => [card.cardId, card]));
  const knownLogs = new Set(before.logs.map((log) => log.id));
  const knownDays = new Set(before.activityDays);
  await Promise.all([
    context.store.putCards(context.namespace, after.cards.filter((card) => knownCards.get(card.cardId) !== card)),
    context.store.putLogs(context.namespace, after.logs.filter((log) => !knownLogs.has(log.id))),
    context.store.putActivityDays(context.namespace, after.activityDays.filter((day) => !knownDays.has(day))),
  ]);
}

function newerThan(since: string | null) {
  return (instant: string) => since === null || instant >= since;
}

function latest(instants: readonly string[], fallback: string | null): string | null {
  return [...instants, ...(fallback ? [fallback] : [])].sort().at(-1) ?? null;
}

/** Pushes what changed since the last sync and folds the server's answer into local state. Returns null while offline. */
export async function syncNamespace(context: SrsContext, post: PostSync): Promise<SrsSnapshot | null> {
  const meta = await ensureMeta(context);
  const local = await loadSnapshot(context);
  const isNew = newerThan(meta.pushedThrough);
  const cards = local.cards.filter((card) => isNew(card.updatedAt));
  const logs = local.logs.filter((log) => isNew(log.reviewedAt));

  const response = await post({
    deviceId: meta.deviceId,
    cursor: meta.cursor,
    cards,
    logs,
    activityDays: local.activityDays,
    today: dayKeyOf(context.now(), context.offsetMinutes),
  });
  if (!response) return null;

  const mergedCards = mergeCards(local.cards, response.cards);
  const known = new Map(local.cards.map((card) => [card.cardId, card]));
  const changed = mergedCards.filter((card) => JSON.stringify(known.get(card.cardId)) !== JSON.stringify(card));
  await context.store.putCards(context.namespace, changed);
  await context.store.putActivityDays(context.namespace, response.activityDays);
  await context.store.saveMeta(context.namespace, {
    ...meta,
    cursor: response.serverTime,
    pushedThrough: latest([...cards.map((c) => c.updatedAt), ...logs.map((l) => l.reviewedAt)], meta.pushedThrough),
  });
  return {
    cards: mergedCards,
    logs: local.logs,
    activityDays: mergeActivityDays(local.activityDays, response.activityDays),
  };
}

/** On sign-in the guest's local progress folds into the account namespace; nothing the guest did is lost. */
export async function migrateGuestToAccount(store: SrsLocalStore, uid: string): Promise<boolean> {
  if (uid === GUEST_NAMESPACE) return false;
  const guest = await store.loadSnapshot(GUEST_NAMESPACE);
  if (guest.cards.length + guest.logs.length + guest.activityDays.length === 0) return false;
  const account = await store.loadSnapshot(uid);
  const merged = migrateGuestSnapshot(guest, account);
  await store.putCards(uid, merged.cards);
  await store.putLogs(uid, merged.logs);
  await store.putActivityDays(uid, merged.activityDays);
  // Everything is new to the account's server copy, so force a full push.
  const meta = await store.loadMeta(uid);
  if (meta) await store.saveMeta(uid, { ...meta, pushedThrough: null });
  await store.clear(GUEST_NAMESPACE);
  return true;
}

export { emptySnapshot };
export type { SrsCardRecord };
