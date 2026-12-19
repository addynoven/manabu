'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { duelClient, type DuelState } from '@/features/duels';
import { isDuelOver } from '../engine/liveDuelView';

/**
 * Polls a live match and exposes its state, deck and an answer submitter.
 * Answers are sent as a choice; the server scores them and measures reaction time itself.
 */
export function useLiveDuel<TDeck>(matchId: string) {
  const [state, setState] = useState<DuelState | null>(null);
  const [deck, setDeck] = useState<TDeck | null>(null);
  const deckRef = useRef<TDeck | null>(null);
  const stateRef = useRef<DuelState | null>(null);

  useEffect(() => {
    return duelClient.pollDuel(
      matchId,
      (next) => {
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
    async (round: number, choice: number | string | null): Promise<void> => {
      const res = await duelClient.submitAnswer(matchId, round, choice, null);
      if (res.ok && res.data?.state) setState({ ...res.data.state, deck: undefined });
    },
    [matchId]
  );

  const leaveMatch = useCallback(async (): Promise<void> => {
    if (stateRef.current && !isDuelOver(stateRef.current)) {
      await duelClient.forfeitDuel(matchId);
    }
  }, [matchId]);

  return { state, deck, submitAnswer, leaveMatch };
}
