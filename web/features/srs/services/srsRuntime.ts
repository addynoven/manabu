import { cardSeedsForLesson, dayKeyOf, grammarCardId, grammarCardSeeds, kanjiCardId, vocabCardId, SyncResponseSchema, type CardSeed, type SrsSnapshot } from '@manabu/core';
import { fetchWithAuth } from '@/core/api/httpClient';
import { recordLessonCompletion } from '../repositories/srsPreferences';
import { loadCardContent } from '../data/cardFaceIndex';
import { IndexedDbSrsStore } from '../repositories/srsIndexedDbStore';
import {
  createCards,
  loadSnapshot,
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
  const context = srsContext(uid);
  recordLessonCompletion(dayKeyOf(context.now(), context.offsetMinutes), lesson.id);
  const keywords = lesson.vocabKeywords ?? [];
  if (keywords.length === 0) return;
  const { kanjiCharacters } = await loadCardContent();
  const kanjiSeeds: CardSeed[] = [...new Set(keywords.join('').split(''))]
    .filter((character) => kanjiCharacters.has(character))
    .map((character) => ({ cardId: kanjiCardId(character), cardType: 'kanji' }));
  const seeds = [...cardSeedsForLesson({ lessonId: lesson.id, vocabKeywords: keywords }), ...kanjiSeeds];
  await createCards(context, seeds);
  void syncIfSignedIn(uid);
}

/** Vocab words the learner already has a card for, for example to colour known words in the Reader. */
export async function listVocabWords(uid: string | null): Promise<Set<string>> {
  const snapshot = await loadSnapshot(srsContext(uid));
  const prefix = 'vocab:';
  return new Set(
    snapshot.cards.filter((card) => !card.deleted && card.cardId.startsWith(prefix)).map((card) => card.cardId.slice(prefix.length)),
  );
}

export async function addVocabWords(words: readonly string[], uid: string | null): Promise<void> {
  await createCards(srsContext(uid), words.map((word) => ({ cardId: vocabCardId(word), cardType: 'vocab' as const })));
  void syncIfSignedIn(uid);
}

/** Grammar point ids the learner already has a card for. */
export async function listGrammarPointIds(uid: string | null): Promise<Set<string>> {
  const snapshot = await loadSnapshot(srsContext(uid));
  const prefix = grammarCardId('');
  return new Set(
    snapshot.cards.filter((card) => !card.deleted && card.cardId.startsWith(prefix)).map((card) => card.cardId.slice(prefix.length)),
  );
}

export async function addGrammarPoints(pointIds: readonly string[], uid: string | null): Promise<void> {
  await createCards(srsContext(uid), grammarCardSeeds(pointIds));
  void syncIfSignedIn(uid);
}
