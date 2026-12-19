'use client';

import { useCallback, useMemo, useRef } from 'react';
import { dayKeyOf, type SrsGrade } from '@manabu/core';
import { useAuth } from '@/features/auth';
import { useSrsQueue } from '@/features/srs';
import { FALLBACK_WORDS } from '../data/fallbackWords';
import { buildLearnerDeck, isReviewableCardId, type GameWord } from '../engine/learnerDeck';
import {
  grantXp, planGameReview, xpForGauntlet, xpForRun, type GameId,
} from '../engine/gameRewards';
import { loadLedger, saveLedger, submitHighScore } from '../repositories/gameLedgerStore';
import { postGameXp } from '../services/gameXpService';

export interface RunSummary {
  correct: number;
  total: number;
  score: number;
  /** Seconds, used by the Daily Gauntlet leaderboard entry. */
  timeSeconds?: number;
}

export interface RunOutcome {
  xpGranted: number;
  newHighScore: boolean;
}

/**
 * Shared bridge between the arcade games and the learner's SRS cards.
 * `deck` lists words to play with (due and weak cards first, M1 vocabulary as fallback),
 * `reportAnswer` writes a miss as Again and a clean answer as Good (capped per day),
 * `finishRun` awards XP through the one shared formula.
 */
export function useGameLearning(game: GameId) {
  const { user, profile, refreshProfile } = useAuth();
  const { allCards, loading, submitReview } = useSrsQueue();
  const uid = user?.uid ?? null;

  const deck = useMemo<GameWord[]>(
    () => buildLearnerDeck({ cards: allCards, fallback: FALLBACK_WORDS, nowMs: Date.now() }),
    [allCards],
  );
  const cardsById = useRef(new Map<string, number>());
  cardsById.current = new Map(allCards.map((card) => [card.id, card.dueAt]));

  const reportAnswer = useCallback(
    async (cardId: string | undefined, correct: boolean): Promise<boolean> => {
      if (!cardId || !isReviewableCardId(cardId)) return false;
      const dueAt = cardsById.current.get(cardId);
      const now = new Date();
      const day = dayKeyOf(now, -now.getTimezoneOffset());
      const ledger = loadLedger(uid, day);
      const plan = planGameReview(ledger, {
        cardId,
        correct,
        isLearnerCard: dueAt !== undefined,
        isDue: dueAt !== undefined && dueAt <= now.getTime(),
      });
      if (!plan.record) return false;
      saveLedger(uid, plan.ledger);
      await submitReview(cardId, plan.grade as SrsGrade);
      return true;
    },
    [uid, submitReview],
  );

  const finishRun = useCallback(
    async (summary: RunSummary): Promise<RunOutcome> => {
      const now = new Date();
      const day = dayKeyOf(now, -now.getTimezoneOffset());
      const newHighScore = submitHighScore(game, summary.score);
      // Guests have no profile to credit, so they must not consume the daily XP cap or the Gauntlet claim.
      if (!profile) return { xpGranted: 0, newHighScore };
      const isGauntlet = game === 'daily';
      const ledger = loadLedger(uid, day);
      if (isGauntlet && ledger.gauntletClaimed) return { xpGranted: 0, newHighScore };

      const requested = isGauntlet
        ? xpForGauntlet(summary)
        : xpForRun({ game, correct: summary.correct, total: summary.total });
      const grant = grantXp(ledger, requested);
      saveLedger(uid, { ...grant.ledger, gauntletClaimed: ledger.gauntletClaimed || isGauntlet });
      if (grant.granted > 0) {
        const accuracy = summary.total > 0 ? Math.round((summary.correct / summary.total) * 100) : 0;
        const posted = await postGameXp({
          profile,
          xp: grant.granted,
          now,
          dailyResult: isGauntlet
            ? { score: summary.score, timeSeconds: summary.timeSeconds ?? 0, accuracy }
            : undefined,
        });
        if (posted) void refreshProfile?.();
      }
      return { xpGranted: grant.granted, newHighScore };
    },
    [game, uid, profile, refreshProfile],
  );

  return { deck, loading, reportAnswer, finishRun };
}
