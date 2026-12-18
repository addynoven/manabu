import type { SrsGrade } from '@manabu/core';

export type GameId =
  | 'catch' | 'rain' | 'kanjiDuel' | 'karuta' | 'shiritori'
  | 'survival' | 'daily' | 'wordle' | 'snake';

/** A miss is Again, a clean answer is Good; the games never hand out Hard or Easy. */
export function gradeForAnswer(correct: boolean): SrsGrade {
  return correct ? 3 : 1;
}

export const DAILY_GAME_REVIEW_CAP = 30;
export const DAILY_GAME_XP_CAP = 200;

/** What games have already granted today; reset whenever the day key changes. */
export interface GameLedger {
  day: string;
  reviews: number;
  reviewedCardIds: string[];
  xp: number;
  gauntletClaimed: boolean;
}

export function emptyLedger(day: string): GameLedger {
  return { day, reviews: 0, reviewedCardIds: [], xp: 0, gauntletClaimed: false };
}

export function ledgerForDay(ledger: GameLedger | null, day: string): GameLedger {
  return ledger && ledger.day === day ? ledger : emptyLedger(day);
}

export interface ReviewAttempt {
  cardId: string;
  correct: boolean;
  /** Only real review cards can be written back. */
  isLearnerCard: boolean;
  isDue: boolean;
}

export type ReviewPlan =
  | { record: false; reason: 'not-a-card' | 'cap-reached' | 'already-counted' | 'not-due' }
  | { record: true; grade: SrsGrade; ledger: GameLedger };

/**
 * Anti-farming rules: one game review per card per day, a daily total cap, and a clean answer only counts
 * when the card is actually due. A miss always counts, because a forgotten card should come back sooner.
 */
export function planGameReview(ledger: GameLedger, attempt: ReviewAttempt): ReviewPlan {
  if (!attempt.isLearnerCard) return { record: false, reason: 'not-a-card' };
  if (ledger.reviews >= DAILY_GAME_REVIEW_CAP) return { record: false, reason: 'cap-reached' };
  if (ledger.reviewedCardIds.includes(attempt.cardId)) return { record: false, reason: 'already-counted' };
  if (attempt.correct && !attempt.isDue) return { record: false, reason: 'not-due' };
  return {
    record: true,
    grade: gradeForAnswer(attempt.correct),
    ledger: {
      ...ledger,
      reviews: ledger.reviews + 1,
      reviewedCardIds: [...ledger.reviewedCardIds, attempt.cardId],
    },
  };
}

export interface RunResult {
  game: GameId;
  correct: number;
  total: number;
}

const XP_PER_CLEAN_ANSWER = 2;
const XP_RUN_CAP = 40;
const XP_COMPLETION_BONUS = 5;

/** The one XP formula for every arcade game except the Daily Gauntlet. Accuracy-gated so button mashing earns nothing. */
export function xpForRun({ correct, total }: RunResult): number {
  if (total <= 0 || correct <= 0) return 0;
  const accuracy = correct / total;
  if (accuracy < 0.5) return 0;
  return Math.min(XP_RUN_CAP, correct * XP_PER_CLEAN_ANSWER) + XP_COMPLETION_BONUS;
}

const GAUNTLET_XP_PER_CORRECT = 5;
const GAUNTLET_COMPLETION_XP = 25;
const GAUNTLET_PERFECT_XP = 25;

/** Daily Gauntlet pays for correct answers, finishing, and a perfect run, never for raw score or speed. */
export function xpForGauntlet({ correct, total }: { correct: number; total: number }): number {
  if (total <= 0) return 0;
  const perfect = correct === total ? GAUNTLET_PERFECT_XP : 0;
  return correct * GAUNTLET_XP_PER_CORRECT + GAUNTLET_COMPLETION_XP + perfect;
}

export interface XpGrant {
  granted: number;
  ledger: GameLedger;
}

/** Applies the daily XP cap so games cannot be looped for XP. */
export function grantXp(ledger: GameLedger, requested: number): XpGrant {
  const granted = Math.max(0, Math.min(requested, DAILY_GAME_XP_CAP - ledger.xp));
  return { granted, ledger: { ...ledger, xp: ledger.xp + granted } };
}
