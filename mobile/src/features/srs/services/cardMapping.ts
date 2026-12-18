import { stageOfCard, type SrsCardState, type SrsCardType, type SrsGrade } from '@manabu/core';
import type { CharacterMastery, SrsStage } from '../../progress/models/progress.model';

export type MasteryCategory = CharacterMastery['category'];

const STAGE_BY_NUMBER: readonly SrsStage[] = [
  'apprentice-1',
  'apprentice-2',
  'apprentice-3',
  'apprentice-4',
  'guru-1',
  'guru-2',
  'master',
  'enlightened',
  'burned',
];

const DAY_MS = 86_400_000;

/** Kana have no card type of their own in the shared protocol, so they travel as `vocab` cards under a `kana:` id. */
export function cardIdForMastery(characterKey: string, category: MasteryCategory): string {
  return `${category}:${characterKey}`;
}

export function cardTypeForCategory(category: MasteryCategory): SrsCardType {
  return category === 'kanji' ? 'kanji' : 'vocab';
}

export function gradeForAnswer(isCorrect: boolean): SrsGrade {
  return isCorrect ? 3 : 1;
}

export function displayStageOfCard(card: SrsCardState): SrsStage {
  return STAGE_BY_NUMBER[stageOfCard(card) - 1];
}

export interface MasterySchedule {
  srsStage: SrsStage;
  nextReviewAt: string;
  intervalDays: number;
}

/** The progress store keeps these three fields as a read model of the shared scheduler's card. */
export function scheduleOfCard(card: SrsCardState): MasterySchedule {
  const intervalDays = card.lastReview
    ? Math.max(0, (Date.parse(card.due) - Date.parse(card.lastReview)) / DAY_MS)
    : 0;
  return {
    srsStage: displayStageOfCard(card),
    nextReviewAt: card.due,
    intervalDays: Number(intervalDays.toFixed(4)),
  };
}
