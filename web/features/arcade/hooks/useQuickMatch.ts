'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { duelClient, type DuelGameType } from '@/features/duels';
import { buildDuelDeck, shouldFallBackToBot } from '../engine/duelDeck';

const POLL_INTERVAL_MS = 1500;

interface QuickMatchResponse {
  ok: boolean;
  data?: { matched?: boolean; id?: string };
  error?: { message?: string };
}

interface UseQuickMatchOptions {
  game: DuelGameType | null;
  onMatched: (game: DuelGameType, matchId: string) => void;
  onBotFallback: (game: DuelGameType) => void;
}

export function useQuickMatch({ game, onMatched, onBotFallback }: UseQuickMatchOptions) {
  const [isSearching, setIsSearching] = useState(false);
  const [searchElapsed, setSearchElapsed] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  const isSearchingRef = useRef(false);
  const clockRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = useCallback(() => {
    isSearchingRef.current = false;
    setIsSearching(false);
    setSearchElapsed(0);
    if (clockRef.current) clearInterval(clockRef.current);
    if (pollRef.current) clearTimeout(pollRef.current);
    if (game) void duelClient.cancelQuickMatch(game);
  }, [game]);

  useEffect(() => stop, [stop]);

  const start = useCallback(async () => {
    if (!game || isSearchingRef.current) return;
    isSearchingRef.current = true;
    setIsSearching(true);
    setSearchElapsed(0);
    setErrorMessage('');

    const deck = buildDuelDeck(game);
    const startedAt = Date.now();
    clockRef.current = setInterval(() => setSearchElapsed((seconds) => seconds + 1), 1000);

    const attempt = async (): Promise<void> => {
      if (!isSearchingRef.current) return;
      const res = (await duelClient.quickMatch(game, deck)) as QuickMatchResponse;
      if (!isSearchingRef.current) return;

      if (res.ok && res.data?.matched && res.data.id) {
        const matchId = res.data.id;
        stop();
        onMatched(game, matchId);
        return;
      }
      if (!res.ok) {
        stop();
        setErrorMessage(res.error?.message || 'Matchmaking failed. Please try again.');
        return;
      }
      if (shouldFallBackToBot(startedAt, Date.now())) {
        stop();
        onBotFallback(game);
        return;
      }
      pollRef.current = setTimeout(attempt, POLL_INTERVAL_MS);
    };

    await attempt();
  }, [game, onMatched, onBotFallback, stop]);

  return { isSearching, searchElapsed, errorMessage, start, stop };
}
