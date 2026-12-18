import { cardSeedsForLesson, kanjiCardId, SyncResponseSchema, type CardSeed, type SrsSnapshot } from '@manabu/core';
import { fetchWithAuth } from '@/core/api/httpClient';
import { loadCardContent } from '../data/cardFaceIndex';
import { IndexedDbSrsStore } from '../repositories/srsIndexedDbStore';
import {
  createCards,
  GUEST_NAMESPACE,
  migrateGuestToAccount,
  syncNamespace,
  type SrsContext,
} from './srsService';

const store = new IndexedDbSrsStore();

export function srsContext(uid: string | null): SrsContext {
  return {
    store,
    namespace: uid ?? GUEST_NAMESPACE,
    now: () => new Date(),
    offsetMinutes: -new Date().getTimezoneOffset(),
    newId: () => crypto.randomUUID(),
  };
}

/** Returns null while offline or signed out; local state is still authoritative. */
export async function syncIfSignedIn(uid: string | null): Promise<SrsSnapshot | null> {
  if (!uid) return null;
  const context = srsContext(uid);
  return syncNamespace(context, async (request) => {
    const response = await fetchWithAuth('/api/v1/srs/sync', { method: 'POST', body: JSON.stringify(request) });
    if (!response.ok) return null;
    const parsed = SyncResponseSchema.safeParse(response.data);
    return parsed.success ? parsed.data : null;
  }).catch(() => null);
}

export async function adoptGuestProgress(uid: string): Promise<void> {
  await migrateGuestToAccount(store, uid);
}

export interface CompletedLesson {
  id: string;
  vocabKeywords?: readonly string[];
}

/** Lesson completion explicitly creates the cards for the words (and the kanji inside them) it taught. */
export async function completeLessonCards(lesson: CompletedLesson, uid: string | null): Promise<void> {
  const keywords = lesson.vocabKeywords ?? [];
  if (keywords.length === 0) return;
  const { kanjiCharacters } = await loadCardContent();
  const kanjiSeeds: CardSeed[] = [...new Set(keywords.join('').split(''))]
    .filter((character) => kanjiCharacters.has(character))
    .map((character) => ({ cardId: kanjiCardId(character), cardType: 'kanji' }));
  const seeds = [...cardSeedsForLesson({ lessonId: lesson.id, vocabKeywords: keywords }), ...kanjiSeeds];
  await createCards(srsContext(uid), seeds);
  void syncIfSignedIn(uid);
}
