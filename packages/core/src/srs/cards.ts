import { newCardState } from './engine';
import type { DayKey, ReviewLogEntry, SrsCardRecord, SrsCardType, SrsGrade, SrsSnapshot } from './model';
import { reviewCard } from './engine';

export function vocabCardId(word: string): string {
  return `vocab:${word}`;
}
export function kanjiCardId(character: string): string {
  return `kanji:${character}`;
}

/** Grammar cards are keyed by the stable point id from the content bundle (e.g. "g4_20"). */
export function grammarCardId(pointId: string): string {
  return `grammar:${pointId}`;
}

export interface GrammarFaceSource {
  pattern: string;
  formation: string;
  meaning: string;
}

/** Front is the pattern, reading line is how it is formed, meaning is the English gloss. */
export function grammarCardFace(point: GrammarFaceSource): CardFace {
  return { front: point.pattern, reading: point.formation, meaning: point.meaning };
}

export function grammarCardSeeds(pointIds: readonly string[]): CardSeed[] {
  return [...new Set(pointIds)].map((pointId) => ({ cardId: grammarCardId(pointId), cardType: 'grammar' }));
}

export interface CardSeed {
  cardId: string;
  cardType: SrsCardType;
}

export interface LessonCardSource {
  lessonId: string;
  vocabKeywords: readonly string[];
}

/** Completing a lesson explicitly creates one vocab card per taught word. */
export function cardSeedsForLesson(lesson: LessonCardSource): CardSeed[] {
  const unique = [...new Set(lesson.vocabKeywords.map((word) => word.trim()).filter(Boolean))];
  return unique.map((word) => ({ cardId: vocabCardId(word), cardType: 'vocab' }));
}

/** What the learner sees on a card; resolved from content, never from raw ids. */
export interface CardFace {
  front: string;
  reading: string;
  meaning: string;
}

export type CardFaceIndex = ReadonlyMap<string, CardFace>;

/** Falls back to the id's own text so a card is never shown as an opaque identifier. */
export function resolveCardFace(cardId: string, index: CardFaceIndex): CardFace {
  const known = index.get(cardId);
  if (known) return known;
  const separator = cardId.indexOf(':');
  const text = separator === -1 ? cardId : cardId.slice(separator + 1);
  return { front: text, reading: '', meaning: '' };
}

export function emptySnapshot(): SrsSnapshot {
  return { cards: [], logs: [], activityDays: [] };
}

/** Adds only the cards that do not exist yet; a tombstoned card is revived by the newer `updatedAt`. */
export function addCards(snapshot: SrsSnapshot, seeds: readonly CardSeed[], now: Date): SrsSnapshot {
  const live = new Set(snapshot.cards.filter((record) => !record.deleted).map((record) => record.cardId));
  const created: SrsCardRecord[] = [];
  for (const seed of seeds) {
    if (live.has(seed.cardId)) continue;
    live.add(seed.cardId);
    created.push({
      cardId: seed.cardId,
      cardType: seed.cardType,
      card: newCardState(now),
      suspended: false,
      deleted: false,
      updatedAt: now.toISOString(),
    });
  }
  if (created.length === 0) return snapshot;
  const replaced = new Set(created.map((record) => record.cardId));
  return { ...snapshot, cards: [...snapshot.cards.filter((r) => !replaced.has(r.cardId)), ...created] };
}

export interface ReviewRequest {
  cardId: string;
  grade: SrsGrade;
  now: Date;
  deviceId: string;
  logId: string;
  desiredRetention?: number;
  /** Offset used to file the review under the learner's local day. */
  dayKey: DayKey;
}

export class UnknownCardError extends Error {
  constructor(cardId: string) {
    super(`No active card with id ${cardId}`);
    this.name = 'UnknownCardError';
  }
}

export function applyReview(snapshot: SrsSnapshot, request: ReviewRequest): SrsSnapshot {
  const record = snapshot.cards.find((candidate) => candidate.cardId === request.cardId && !candidate.deleted);
  if (!record) throw new UnknownCardError(request.cardId);
  const outcome = reviewCard(record.card, request.grade, request.now, request.desiredRetention);
  const log: ReviewLogEntry = {
    id: request.logId,
    deviceId: request.deviceId,
    cardId: request.cardId,
    ...outcome.log,
  };
  const updated: SrsCardRecord = { ...record, card: outcome.card, updatedAt: request.now.toISOString() };
  return {
    cards: snapshot.cards.map((candidate) => (candidate === record ? updated : candidate)),
    logs: [...snapshot.logs, log],
    activityDays: snapshot.activityDays.includes(request.dayKey)
      ? snapshot.activityDays
      : [...snapshot.activityDays, request.dayKey],
  };
}

export function recordActivityDay(snapshot: SrsSnapshot, day: DayKey): SrsSnapshot {
  if (snapshot.activityDays.includes(day)) return snapshot;
  return { ...snapshot, activityDays: [...snapshot.activityDays, day] };
}

/** Removes a card by writing a tombstone, so the deletion also wins on other devices. */
export function deleteCard(snapshot: SrsSnapshot, cardId: string, now: Date): SrsSnapshot {
  return {
    ...snapshot,
    cards: snapshot.cards.map((record) =>
      record.cardId === cardId ? { ...record, deleted: true, updatedAt: now.toISOString() } : record,
    ),
  };
}

/** Leech recovery: wipe the lapse count and unsuspend so the card gets another chance. */
export function resetLeech(snapshot: SrsSnapshot, cardId: string, now: Date): SrsSnapshot {
  return {
    ...snapshot,
    cards: snapshot.cards.map((record) =>
      record.cardId === cardId
        ? { ...record, suspended: false, card: { ...record.card, lapses: 0 }, updatedAt: now.toISOString() }
        : record,
    ),
  };
}
