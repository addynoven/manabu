import type { ReviewLogEntry, SrsCardRecord, SrsSnapshot } from '@manabu/core';

export interface SyncMeta {
  deviceId: string;
  cursor: string | null;
  /** Everything at or before this instant has already been pushed. */
  pushedThrough: string | null;
}

/** Local-first persistence shared by guests and signed-in users; `namespace` is "guest" or the account uid. */
export interface SrsLocalStore {
  loadSnapshot(namespace: string): Promise<SrsSnapshot>;
  putCards(namespace: string, cards: readonly SrsCardRecord[]): Promise<void>;
  putLogs(namespace: string, logs: readonly ReviewLogEntry[]): Promise<void>;
  putActivityDays(namespace: string, days: readonly string[]): Promise<void>;
  loadMeta(namespace: string): Promise<SyncMeta | null>;
  saveMeta(namespace: string, meta: SyncMeta): Promise<void>;
  clear(namespace: string): Promise<void>;
}

export class MemorySrsStore implements SrsLocalStore {
  private cards = new Map<string, SrsCardRecord>();
  private logs = new Map<string, ReviewLogEntry>();
  private days = new Set<string>();
  private metas = new Map<string, SyncMeta>();

  private key(namespace: string, id: string): string {
    return `${namespace}\u0000${id}`;
  }

  async loadSnapshot(namespace: string): Promise<SrsSnapshot> {
    const prefix = `${namespace}\u0000`;
    return {
      cards: [...this.cards].filter(([k]) => k.startsWith(prefix)).map(([, v]) => v),
      logs: [...this.logs].filter(([k]) => k.startsWith(prefix)).map(([, v]) => v),
      activityDays: [...this.days].filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length)),
    };
  }
  async putCards(namespace: string, cards: readonly SrsCardRecord[]) {
    for (const card of cards) this.cards.set(this.key(namespace, card.cardId), card);
  }
  async putLogs(namespace: string, logs: readonly ReviewLogEntry[]) {
    for (const log of logs) this.logs.set(this.key(namespace, log.id), log);
  }
  async putActivityDays(namespace: string, days: readonly string[]) {
    for (const day of days) this.days.add(this.key(namespace, day));
  }
  async loadMeta(namespace: string) {
    return this.metas.get(namespace) ?? null;
  }
  async saveMeta(namespace: string, meta: SyncMeta) {
    this.metas.set(namespace, meta);
  }
  async clear(namespace: string) {
    const prefix = `${namespace}\u0000`;
    for (const map of [this.cards, this.logs]) for (const k of [...map.keys()]) if (k.startsWith(prefix)) map.delete(k);
    for (const k of [...this.days]) if (k.startsWith(prefix)) this.days.delete(k);
    this.metas.delete(namespace);
  }
}
