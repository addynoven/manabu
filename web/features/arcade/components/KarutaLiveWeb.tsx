'use client';

import React, { useEffect, useState } from 'react';
import type { KarutaCard } from '../engine/karutaEngine';
import { speakJapanese } from '@/data/kana';
import { useLiveDuel } from '../hooks/useLiveDuel';
import { describeRoundWinner, findFinishedRound, isDuelOver } from '../engine/liveDuelView';
import { LiveDuelResultCard, LiveDuelWaitingBanner } from './LiveDuelStatus';

interface KarutaDeck {
  matCards: KarutaCard[];
  readingQueue: KarutaCard[];
}

interface KarutaLiveWebProps {
  matchId: string;
  onExit: () => void;
  onRematch: () => void;
}

/** Live 1-on-1 Karuta: both players hear the same reading, the server scores who slapped the right card first. */
export function KarutaLiveWeb({ matchId, onExit, onRematch }: KarutaLiveWebProps) {
  const { state, deck, submitAnswer, leaveMatch, reactionMsSinceRoundStart } = useLiveDuel<KarutaDeck>(matchId);
  const [attempt, setAttempt] = useState<{ round: number; cardId: string; correct: boolean } | null>(null);

  const round = state?.round ?? 0;
  const target = deck?.readingQueue?.[round];
  const opponentName = state?.opponent?.displayName || 'Opponent';
  const isLive = state?.status === 'live';
  const hasSlapped = Boolean(state?.mySubmitted) || attempt?.round === round;
  const previousRound = findFinishedRound(state, round - 1);

  useEffect(() => {
    if (isLive && target) speakJapanese(target.audioText);
  }, [isLive, target]);

  const handleSlap = (card: KarutaCard): void => {
    if (!target || hasSlapped || !isLive) return;
    const correct = card.id === target.id;
    setAttempt({ round, cardId: card.id, correct });
    void submitAnswer(round, correct, correct ? reactionMsSinceRoundStart() : null);
  };

  const handleExit = async (): Promise<void> => {
    await leaveMatch();
    onExit();
  };

  const showBoard = state && deck && (isLive || isDuelOver(state));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between bg-surface-base border border-border-hairline p-4 rounded-2xl">
        <div>
          <h1 className="font-display text-sm font-semibold text-white">競技かるた • Karuta • LIVE</h1>
          <p className="text-[11px] text-text-secondary">
            vs {state?.opponent?.avatarEmoji} {opponentName} • you {state?.winsMe ?? 0} - {state?.winsThem ?? 0}
          </p>
        </div>
        <button onClick={handleExit} className="px-3 py-1.5 rounded-xl bg-surface-muted hover:bg-border-hairline text-xs font-bold text-text-soft">
          {isDuelOver(state) ? 'Exit' : 'Forfeit & exit'}
        </button>
      </div>

      {!showBoard && <LiveDuelWaitingBanner state={state} deckReady={Boolean(deck)} />}

      {state?.opponentGone && isLive && (
        <p className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold text-center">
          {opponentName} seems to have disconnected. They forfeit if they do not return.
        </p>
      )}

      {showBoard && isDuelOver(state) && <LiveDuelResultCard state={state} onExit={onExit} onRematch={onRematch} />}

      {showBoard && isLive && target && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-amber-950/40 via-neutral-900 to-neutral-950 border border-amber-500/30 p-5 rounded-xl">
            <div className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">
              Round {round + 1} / {state.totalRounds}
              {previousRound ? ` • ${describeRoundWinner(previousRound, opponentName)}` : ''}
            </div>
            <div className="text-base md:text-lg font-serif font-black text-white">
              {target.kamiNoKu || target.english}
            </div>
            <button onClick={() => speakJapanese(target.audioText)} className="mt-2 text-xs text-amber-400 underline">
              Hear it again
            </button>
          </div>

          <p className="text-center text-xs text-text-secondary">
            {attempt?.round === round && !attempt.correct
              ? 'Wrong card (otetsuki). You are out of this round.'
              : hasSlapped
                ? `Slap registered. Waiting for ${opponentName}...`
                : state.opponentSubmitted
                  ? `${opponentName} has already slapped. Be quick!`
                  : 'Slap the card that matches the reading.'}
          </p>

          <div className="bg-success-subtle border-4 border-border-hairline rounded-xl p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            {deck.matCards.map((card) => (
              <button
                key={card.id}
                onClick={() => handleSlap(card)}
                disabled={hasSlapped}
                className="bg-washi-card text-washi-text border-2 border-washi-card rounded-xl p-4 min-h-[110px] text-left font-serif font-black text-lg disabled:opacity-60"
              >
                {card.japanese}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
