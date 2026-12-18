import {
  emptySnapshot,
  type SrsCardRecord,
  type SrsCardState,
  type SrsSnapshot,
} from '@manabu/core';
import type { CharacterMastery, SrsStage } from '../../progress/models/progress.model';
import { cardIdForMastery, cardTypeForCategory } from './cardMapping';

/** Memory strength (days) a stage implies; this seeds FSRS stability so migrated cards keep their spacing. */
const STABILITY_DAYS_BY_STAGE: Record<SrsStage, number> = {
  'apprentice-1': 0.17,
  'apprentice-2': 0.33,
  'apprentice-3': 1,
  'apprentice-4': 2,
  'guru-1': 7,
  'guru-2': 14,
  master: 30,
  enlightened: 120,
  burned: 365,
};

const STARTING_DIFFICULTY = 5;
/** Below the leech threshold on purpose: migration must not suspend cards the old scheduler never suspended. */
const MAX_MIGRATED_LAPSES = 7;

function migratedCardState(item: CharacterMastery, dueAt: string): SrsCardState {
  const learning = item.srsStage === 'apprentice-1' || item.srsStage === 'apprentice-2';
  return {
    phase: learning ? 'learning' : 'review',
    due: dueAt,
    stability: STABILITY_DAYS_BY_STAGE[item.srsStage],
    difficulty: STARTING_DIFFICULTY,
    scheduledDays: item.intervalDays,
    learningSteps: 0,
    reps: Math.max(1, item.total),
    lapses: Math.min(item.incorrect, MAX_MIGRATED_LAPSES),
    lastReview: item.lastPracticedAt,
  };
}

/**
 * One-time conversion of the old stage scheduler's mastery map into shared-core cards.
 * Items that were never scheduled get no card; they are created on their first review.
 */
export function migrateMasteryToSnapshot(
  mastery: Record<string, CharacterMastery>,
  now: Date,
  existing: SrsSnapshot = emptySnapshot(),
): SrsSnapshot {
  const known = new Set(existing.cards.map((record) => record.cardId));
  const created: SrsCardRecord[] = [];
  for (const [key, item] of Object.entries(mastery)) {
    const cardId = cardIdForMastery(item.character || key, item.category);
    if (known.has(cardId) || !item.nextReviewAt || item.total === 0) continue;
    created.push({
      cardId,
      cardType: cardTypeForCategory(item.category),
      card: migratedCardState(item, item.nextReviewAt),
      suspended: false,
      deleted: false,
      updatedAt: now.toISOString(),
    });
  }
  return { ...existing, cards: [...existing.cards, ...created] };
}
