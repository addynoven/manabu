import type { ReviewLogEntry, SrsCardRecord, SrsSnapshot } from '../srs/model';

/**
 * Per-card last-write-wins. Ties on `updatedAt` are broken by a total order
 * (tombstone first, then canonical JSON) so the result never depends on argument order.
 */
export function mergeCardRecord(a: SrsCardRecord, b: SrsCardRecord): SrsCardRecord {
  const timeA = Date.parse(a.updatedAt);
  const timeB = Date.parse(b.updatedAt);
  if (timeA !== timeB) return timeA > timeB ? a : b;
  if (a.deleted !== b.deleted) return a.deleted ? a : b;
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
}

function sortedKeys<T>(map: Map<string, T>): string[] {
  return [...map.keys()].sort();
}

export function mergeCards(left: readonly SrsCardRecord[], right: readonly SrsCardRecord[]): SrsCardRecord[] {
  const merged = new Map<string, SrsCardRecord>();
  for (const record of [...left, ...right]) {
    const existing = merged.get(record.cardId);
    merged.set(record.cardId, existing ? mergeCardRecord(existing, record) : record);
  }
  return sortedKeys(merged).map((key) => merged.get(key) as SrsCardRecord);
}

/** Logs are append-only and keyed by id, so the merge is a set union. */
export function mergeLogs(left: readonly ReviewLogEntry[], right: readonly ReviewLogEntry[]): ReviewLogEntry[] {
  const merged = new Map<string, ReviewLogEntry>();
  for (const entry of [...left, ...right]) {
    if (!merged.has(entry.id)) merged.set(entry.id, entry);
  }
  return sortedKeys(merged).map((key) => merged.get(key) as ReviewLogEntry);
}

export function mergeActivityDays(left: readonly string[], right: readonly string[]): string[] {
  return [...new Set([...left, ...right])].sort();
}

export function mergeSnapshots(left: SrsSnapshot, right: SrsSnapshot): SrsSnapshot {
  return {
    cards: mergeCards(left.cards, right.cards),
    logs: mergeLogs(left.logs, right.logs),
    activityDays: mergeActivityDays(left.activityDays, right.activityDays),
  };
}

/** Guest progress folds into the new account with the same merge, so signing up loses nothing. */
export function migrateGuestSnapshot(guest: SrsSnapshot, account: SrsSnapshot): SrsSnapshot {
  return mergeSnapshots(guest, account);
}
