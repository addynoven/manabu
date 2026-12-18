import { addVocabWords, listVocabWords } from '@/features/srs';
import type { AddWordOutcome, DictionaryEntry, Story } from '../models/reader.types';
import { PUBLIC_DOMAIN_STORIES } from '../models/publicDomainStories';

const KNOWN_IDS_KEY = 'manabu.reader.knownIds';
const PENDING_ADDS_KEY = 'manabu.reader.pendingAdds';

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

/**
 * Dictionary ids of words the learner already has a card for. Cards live in the local-first SRS store,
 * so this works for guests and offline.
 */
export async function loadKnownWordIds(uid: string | null, entries: readonly DictionaryEntry[]): Promise<Set<string>> {
  await migrateLegacyAdds(uid, entries);
  const ownedWords = await listVocabWords(uid);
  return new Set(entries.filter((entry) => ownedWords.has(entry.word)).map((entry) => entry.id));
}

/** Words queued by the old server-only flow become local cards once, then the legacy keys are dropped. */
async function migrateLegacyAdds(uid: string | null, entries: readonly DictionaryEntry[]): Promise<void> {
  const legacyIds = new Set([...readIdList(PENDING_ADDS_KEY), ...readIdList(KNOWN_IDS_KEY)]);
  if (legacyIds.size === 0) return;
  const words = entries.filter((entry) => legacyIds.has(entry.id)).map((entry) => entry.word);
  if (words.length > 0) await addVocabWords(words, uid);
  localStorage.removeItem(PENDING_ADDS_KEY);
  localStorage.removeItem(KNOWN_IDS_KEY);
}

export async function addWordToDeck(entry: DictionaryEntry, knownIds: ReadonlySet<string>, uid: string | null): Promise<AddWordOutcome> {
  if (knownIds.has(entry.id)) return 'already-saved';
  await addVocabWords([entry.word], uid);
  return 'added';
}
