import { newCardState, previewIntervals, type SrsGrade } from '@manabu/core';
import { useSrsStore } from '../store/useSrsStore';
import { cardIdForMastery, type MasteryCategory } from './cardMapping';

/** Interval each answer button would schedule, e.g. { 1: '10m', 2: '1d', 3: '3d', 4: '7d' }. */
export function gradeIntervalLabels(
  characterKey: string,
  category: MasteryCategory,
  now: Date = new Date(),
): Record<SrsGrade, string> {
  const cardId = cardIdForMastery(characterKey, category);
  const record = useSrsStore.getState().snapshot.cards.find(candidate => candidate.cardId === cardId && !candidate.deleted);
  return previewIntervals(record?.card ?? newCardState(now), now);
}
