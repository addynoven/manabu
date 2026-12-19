'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { duelClient, type DuelState } from '@/features/duels';
import { isDuelOver } from '../engine/liveDuelView';

/**
 * Polls a live match and exposes its state, deck and an answer submitter.
 * `roundStartedAt` is reset whenever the server moves to a new round, so callers
 * can measure reaction time from when the question became visible.
 */
export function useLiveDuel<TDeck>(matchId: string) {
  const [state, setState] = useState<DuelState | null>(null);
  const [deck, setDeck] = useState<TDeck | null>(null);
  const deckRef = useRef<TDeck | null>(null);
  const roundStartedAtRef = useRef(Date.now());
  const lastRoundRef = useRef<number | null>(null);
  const stateRef = useRef<DuelState | null>(null);

  useEffect(() => {
    return duelClient.pollDuel(
      matchId,
      (next) => {
        if (next.round !== lastRoundRef.current) {
          lastRoundRef.current = next.round ?? 0;
          roundStartedAtRef.current = Date.now();
        }
        if (next.deck && !deckRef.current) {
          deckRef.current = next.deck as TDeck;
          setDeck(next.deck as TDeck);
        }
        stateRef.current = next;
        setState({ ...next, deck: undefined });
      },
      700,
      () => deckRef.current === null
    );
  }, [matchId]);

  useEffect(() => {
    const forfeitOnUnload = () => {
      if (stateRef.current && !isDuelOver(stateRef.current)) {
        void duelClient.forfeitDuel(matchId);
      }
    };
    window.addEventListener('beforeunload', forfeitOnUnload);
    return () => window.removeEventListener('beforeunload', forfeitOnUnload);
  }, [matchId]);

  const submitAnswer = useCallback(
    async (round: number, correct: boolean, reactionMs: number | null): Promise<void> => {
      const res = await duelClient.submitAnswer(matchId, round, correct, reactionMs);
      if (res.ok && res.data?.state) setState({ ...res.data.state, deck: undefined });
    },
    [matchId]
  );

  const leaveMatch = useCallback(async (): Promise<void> => {
    if (stateRef.current && !isDuelOver(stateRef.current)) {
      await duelClient.forfeitDuel(matchId);
    }
  }, [matchId]);

  const reactionMsSinceRoundStart = useCallback(() => Date.now() - roundStartedAtRef.current, []);

  return { state, deck, submitAnswer, leaveMatch, reactionMsSinceRoundStart };
}
