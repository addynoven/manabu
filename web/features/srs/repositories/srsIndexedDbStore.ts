import type { ReviewLogEntry, SrsCardRecord, SrsSnapshot } from '@manabu/core';
import type { SrsLocalStore, SyncMeta } from './srsLocalStore';

const DB_NAME = 'manabu_srs_db';
const DB_VERSION = 1;
const STORES = ['cards', 'logs', 'days', 'meta'] as const;
type StoreName = (typeof STORES)[number];

interface Keyed<T> {
  key: string;
  namespace: string;
  value: T;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      for (const name of STORES) {
        if (!request.result.objectStoreNames.contains(name)) {
          const store = request.result.createObjectStore(name, { keyPath: 'key' });
          store.createIndex('namespace', 'namespace');
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function settle(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export class IndexedDbSrsStore implements SrsLocalStore {
  private database: Promise<IDBDatabase> | null = null;

  private db(): Promise<IDBDatabase> {
    this.database ??= openDatabase();
    return this.database;
  }

  private async put<T>(store: StoreName, namespace: string, entries: ReadonlyArray<readonly [string, T]>) {
    if (entries.length === 0) return;
    const tx = (await this.db()).transaction(store, 'readwrite');
    for (const [id, value] of entries) {
      const row: Keyed<T> = { key: `${namespace}\u0000${id}`, namespace, value };
      tx.objectStore(store).put(row);
    }
    await settle(tx);
  }

  private async all<T>(store: StoreName, namespace: string): Promise<T[]> {
    const tx = (await this.db()).transaction(store, 'readonly');
    const rows = await request<Keyed<T>[]>(tx.objectStore(store).index('namespace').getAll(namespace));
    return rows.map((row) => row.value);
  }

  async loadSnapshot(namespace: string): Promise<SrsSnapshot> {
    const [cards, logs, activityDays] = await Promise.all([
      this.all<SrsCardRecord>('cards', namespace),
      this.all<ReviewLogEntry>('logs', namespace),
      this.all<string>('days', namespace),
    ]);
    return { cards, logs, activityDays };
  }
  putCards(namespace: string, cards: readonly SrsCardRecord[]) {
    return this.put('cards', namespace, cards.map((card) => [card.cardId, card] as const));
  }
  putLogs(namespace: string, logs: readonly ReviewLogEntry[]) {
    return this.put('logs', namespace, logs.map((log) => [log.id, log] as const));
  }
  putActivityDays(namespace: string, days: readonly string[]) {
    return this.put('days', namespace, days.map((day) => [day, day] as const));
  }
  async loadMeta(namespace: string): Promise<SyncMeta | null> {
    const tx = (await this.db()).transaction('meta', 'readonly');
    const row = await request<Keyed<SyncMeta> | undefined>(tx.objectStore('meta').get(`${namespace}\u0000meta`));
    return row?.value ?? null;
  }
  saveMeta(namespace: string, meta: SyncMeta) {
    return this.put('meta', namespace, [['meta', meta] as const]);
  }
  async clear(namespace: string) {
    const tx = (await this.db()).transaction([...STORES], 'readwrite');
    for (const name of STORES) {
      const keys = await request<IDBValidKey[]>(tx.objectStore(name).index('namespace').getAllKeys(namespace));
      for (const key of keys) tx.objectStore(name).delete(key);
    }
    await settle(tx);
  }
}
