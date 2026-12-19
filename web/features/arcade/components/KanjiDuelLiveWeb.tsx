'use client';

import React, { useEffect, useState } from 'react';
import type { KanjiDuelQuestion } from '../engine/kanjiDuelEngine';
import { speakJapanese } from '@/data/kana';
import { useLiveDuel } from '../hooks/useLiveDuel';
import { describeRoundWinner, findFinishedRound, isDuelOver } from '../engine/liveDuelView';
import { LiveDuelResultCard, LiveDuelWaitingBanner } from './LiveDuelStatus';

interface KanjiDuelLiveWebProps {
  matchId: string;
  onExit: () => void;
  onRematch: () => void;
}

/** Live 1-on-1 Kanji Duel: the server scores each round; this component only shows and submits answers. */
export function KanjiDuelLiveWeb({ matchId, onExit, onRematch }: KanjiDuelLiveWebProps) {
  const { state, deck, submitAnswer, leaveMatch, reactionMsSinceRoundStart } =
    useLiveDuel<KanjiDuelQuestion[]>(matchId);
  const [chosen, setChosen] = useState<{ round: number; index: number } | null>(null);

  const round = state?.round ?? 0;
  const question = deck?.[round];
  const opponentName = state?.opponent?.displayName || 'Opponent';
  const isLive = state?.status === 'live';
  const hasAnswered = Boolean(state?.mySubmitted) || chosen?.round === round;
  const previousRound = findFinishedRound(state, round - 1);

  useEffect(() => {
    if (isLive && question) speakJapanese(question.ttsAudio);
  }, [isLive, question]);

  const handleChoose = (index: number): void => {
    if (!question || hasAnswered || !isLive) return;
    setChosen({ round, index });
    void submitAnswer(round, index === question.correctIndex, reactionMsSinceRoundStart());
  };

  const handleExit = async (): Promise<void> => {
    await leaveMatch();
    onExit();
  };

  const waiting = <LiveDuelWaitingBanner state={state} deckReady={Boolean(deck)} />;
  const showBoard = state && deck && (isLive || isDuelOver(state));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between bg-surface-base border border-border-hairline p-4 rounded-2xl">
        <div>
          <h1 className="font-display text-sm font-semibold text-white">漢字決闘 • Kanji Duel • LIVE</h1>
          <p className="text-[11px] text-text-secondary">
            vs {state?.opponent?.avatarEmoji} {opponentName} • you {state?.winsMe ?? 0} - {state?.winsThem ?? 0}
          </p>
        </div>
        <button onClick={handleExit} className="px-3 py-1.5 rounded-xl bg-surface-muted hover:bg-border-hairline text-xs font-bold text-text-soft">
          {isDuelOver(state) ? 'Exit' : 'Forfeit & exit'}
        </button>
      </div>

      {!showBoard && waiting}

      {state?.opponentGone && isLive && (
        <p className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold text-center">
          {opponentName} seems to have disconnected. They forfeit if they do not return.
        </p>
      )}

      {showBoard && isDuelOver(state) && (
        <LiveDuelResultCard state={state} onExit={onExit} onRematch={onRematch} />
      )}

      {showBoard && isLive && question && (
        <div className="bg-gradient-to-b from-neutral-900 to-neutral-950 border border-border-hairline rounded-xl p-6 md:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="text-xs text-text-secondary">
              Round {round + 1} / {state.totalRounds}
              {previousRound ? ` • ${describeRoundWinner(previousRound, opponentName)}` : ''}
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-purple-400">{question.questionTitle}</div>
            <div className="text-7xl md:text-8xl font-serif font-black text-white py-2">{question.kanjiChar}</div>
            <div className="text-xs text-text-secondary">{question.questionSubtitle}</div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-lg mx-auto">
            {question.options.map((option, index) => {
              const isChosen = chosen?.round === round && chosen.index === index;
              return (
                <button
                  key={index}
                  onClick={() => handleChoose(index)}
                  disabled={hasAnswered}
                  className={`p-4 rounded-2xl border text-sm font-bold transition ${
                    isChosen
                      ? 'bg-purple-600 border-purple-400 text-white'
                      : 'bg-surface-base hover:bg-surface-muted border-border-hairline text-white disabled:opacity-60'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          <p className="text-center text-xs text-text-secondary">
            {hasAnswered
              ? state.opponentSubmitted
                ? 'Scoring the round...'
                : `Answer locked in. Waiting for ${opponentName}...`
              : state.opponentSubmitted
                ? `${opponentName} has answered. Hurry!`
                : 'Faster correct answers win ties.'}
          </p>
        </div>
      )}
    </div>
  );
}
