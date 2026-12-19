'use client';

import React from 'react';
import type { DuelState } from '@/features/duels';
import { describeDuelResult } from '../engine/liveDuelView';

interface LiveDuelBannerProps {
  state: DuelState | null;
  deckReady: boolean;
}

/** Shown instead of the board until the match is live; null means the board can render. */
export function LiveDuelWaitingBanner({ state, deckReady }: LiveDuelBannerProps) {
  if (!state || !deckReady) {
    return <p className="p-6 text-center text-xs text-text-secondary">Connecting to match...</p>;
  }
  if (state.status === 'waiting') {
    return (
      <p className="p-6 text-center text-xs text-text-secondary">
        Waiting for {state.opponent?.displayName || 'your opponent'} to accept the challenge...
      </p>
    );
  }
  if (state.status === 'declined' || state.status === 'expired') {
    return <p className="p-6 text-center text-xs text-primary">The challenge was {state.status}.</p>;
  }
  return null;
}

export function LiveDuelResultCard({
  state,
  onExit,
  onRematch,
}: {
  state: DuelState;
  onExit: () => void;
  onRematch: () => void;
}) {
  const opponentName = state.opponent?.displayName || 'Opponent';
  return (
    <div className="bg-surface-base border border-border-hairline p-8 rounded-xl text-center space-y-4 shadow-2xl">
      <div className="text-4xl">{state.result?.winner === 'me' ? '🏆' : state.result?.winner === 'draw' ? '🤝' : '💀'}</div>
      <h2 className="text-xl font-black text-white">{describeDuelResult(state, opponentName)}</h2>
      <p className="text-xs text-text-secondary">
        Rounds won: you {state.winsMe ?? 0} - {state.winsThem ?? 0} {opponentName}
      </p>
      <div className="flex gap-3 justify-center">
        <button onClick={onRematch} className="px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-black text-white">
          Find another match
        </button>
        <button onClick={onExit} className="px-5 py-3 rounded-xl bg-surface-muted hover:bg-border-hairline text-xs font-bold text-text-soft">
          Back to arcade
        </button>
      </div>
    </div>
  );
}
