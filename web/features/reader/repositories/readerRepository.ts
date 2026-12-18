import { fetchWithAuth } from '@/core/api/httpClient';
import type { AddWordOutcome, DictionaryEntry, Story } from '../models/reader.types';
import { PUBLIC_DOMAIN_STORIES } from '../models/publicDomainStories';

const KNOWN_IDS_KEY = 'manabu.reader.knownIds';
const PENDING_ADDS_KEY = 'manabu.reader.pendingAdds';

interface QueueResponse {
  allCards: Array<{ cardId: string }>;
}

function readIdList(storageKey: string): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeIdList(storageKey: string, ids: Iterable<string>): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(storageKey, JSON.stringify([...new Set(ids)]));
}

/** Bundles are static chunks, so the service worker / HTTP cache serves them offline. */
export async function loadDictionary(): Promise<DictionaryEntry[]> {
  const mod = await import('../data/dictionary.json');
  return mod.default as DictionaryEntry[];
}

export async function loadStories(): Promise<Story[]> {
  const mod = await import('../data/stories.json');
  return [...(mod.default as Story[]), ...PUBLIC_DOMAIN_STORIES];
}

/** Card ids the learner owns: server cards when online, last cached copy offline, plus words queued offline. */
export async function loadKnownWordIds(isSignedIn: boolean): Promise<Set<string>> {
  const known = new Set<string>(readIdList(KNOWN_IDS_KEY));
  for (const id of readIdList(PENDING_ADDS_KEY)) known.add(id);
  if (!isSignedIn) return known;

  const res = await fetchWithAuth<QueueResponse>('/api/v1/srs/queue');
  if (res.ok && res.data) {
    const serverIds = res.data.allCards.map((card) => card.cardId);
    writeIdList(KNOWN_IDS_KEY, serverIds);
    for (const id of serverIds) known.add(id);
  }
  return known;
}

async function postCards(cardIds: string[]): Promise<boolean> {
  const res = await fetchWithAuth('/api/v1/srs/cards', {
    method: 'POST',
    body: JSON.stringify({ cards: cardIds.map((cardId) => ({ cardId, cardType: 'vocab' })) }),
  });
  return res.ok;
}

/** Sends words queued while offline or signed out; call after sign-in or reconnect. */
export async function flushPendingAdds(): Promise<void> {
  const pending = readIdList(PENDING_ADDS_KEY);
  if (pending.length === 0) return;
  if (await postCards(pending)) writeIdList(PENDING_ADDS_KEY, []);
}

export async function addWordToDeck(wordId: string, knownIds: ReadonlySet<string>): Promise<AddWordOutcome> {
  if (knownIds.has(wordId)) return 'already-saved';
  if (await postCards([wordId])) {
    writeIdList(KNOWN_IDS_KEY, [...readIdList(KNOWN_IDS_KEY), wordId]);
    return 'added';
  }
  writeIdList(PENDING_ADDS_KEY, [...readIdList(PENDING_ADDS_KEY), wordId]);
  return 'queued-offline';
}
