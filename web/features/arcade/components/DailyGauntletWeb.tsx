'use client';

import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { dayKeyOf } from '@manabu/core';
import { HIRAGANA_DATA, speakJapanese } from '@/features/content';
import { buildGauntletQuestions, type GauntletQuestion } from '../engine/gauntletEngine';
import { useGameLearning } from '../hooks/useGameLearning';
import { Trophy, Timer, CheckCircle, XCircle, RotateCcw, Sparkles, Flame, ArrowRight } from 'lucide-react';

interface DailyGauntletWebProps {
  onExit: () => void;
}

type Question = GauntletQuestion;

export function DailyGauntletWeb({ onExit }: DailyGauntletWebProps) {
  const { deck, loading, reportAnswer, finishRun } = useGameLearning('daily');

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeSeconds, setTimeSeconds] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [xpEarned, setXpEarned] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (loading || startedRef.current) return;
    startedRef.current = true;

    const today = dayKeyOf(new Date(), -new Date().getTimezoneOffset());
    const finalDeck = buildGauntletQuestions({ dayKey: today, deck, kana: HIRAGANA_DATA });
    setQuestions(finalDeck);

    if (finalDeck[0]?.audio) {
      speakJapanese(finalDeck[0].audio);
    }

    timerRef.current = setInterval(() => {
      setTimeSeconds(s => s + 1);
    }, 1000);
  }, [loading, deck]);

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const handleSelectOption = (opt: string) => {
    if (selectedOption || isCompleted) return;
    setSelectedOption(opt);

    const question = questions[currentIndex];
    const isCorrect = opt === question.correct;
    if (isCorrect) setCorrectCount(c => c + 1);
    void reportAnswer(question.cardId, isCorrect);

    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        const next = currentIndex + 1;
        setCurrentIndex(next);
        setSelectedOption(null);
        if (questions[next]?.audio) {
          speakJapanese(questions[next].audio);
        }
      } else {
        finishGauntlet(correctCount + (isCorrect ? 1 : 0));
      }
    }, 600);
  };

  const finishGauntlet = async (finalCorrect: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsCompleted(true);
    confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });

    const speedBonus = Math.max(0, 180 - timeSeconds) * 2;
    const leaderboardScore = finalCorrect * 50 + speedBonus;

    setIsSubmitting(true);
    const outcome = await finishRun({
      correct: finalCorrect,
      total: questions.length,
      score: leaderboardScore,
      timeSeconds,
    });
    setXpEarned(outcome.xpGranted);
    setIsSubmitting(false);
  };

  const currentQ = questions[currentIndex];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between bg-surface-base border border-border-hairline p-4 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-lg">
            🏆
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">今日の挑戦 • Daily Challenge Gauntlet</h1>
            <p className="text-[11px] text-text-secondary">10 Daily Curated Questions across Kana, Kanji & Vocab.</p>
          </div>
        </div>

        <button
          onClick={onExit}
          className="px-3 py-1.5 rounded-xl bg-[#0f3947] hover:bg-border-hairline text-xs font-bold text-text-soft transition"
        >
          Exit Gauntlet
        </button>
      </div>

      {/* Progress & Timer Bar */}
      <div className="bg-surface-base border border-border-hairline p-4 rounded-2xl flex items-center justify-between">
        <div className="text-xs font-bold text-text-secondary">
          Question <span className="text-white font-mono">{currentIndex + 1}</span> of {questions.length}
        </div>

        <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-400">
          <Timer size={14} /> {timeSeconds}s
        </div>
      </div>

      {/* Arena Card */}
      <div className="bg-gradient-to-b from-neutral-900 to-neutral-950 border border-border-hairline rounded-xl p-6 md:p-10 space-y-6 min-h-[380px] flex flex-col justify-center">
        {isCompleted ? (
          <div className="text-center space-y-4">
            <Trophy size={48} className="mx-auto text-amber-400" />
            <h2 className="text-2xl font-black text-white">Daily Gauntlet Completed!</h2>
            <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto bg-background-canvas p-4 rounded-2xl border border-border-hairline">
              <div>
                <div className="text-[10px] text-text-muted uppercase font-bold">Accuracy</div>
                <div className="text-xl font-black text-success font-mono">
                  {Math.round((correctCount / questions.length) * 100)}%
                </div>
              </div>
              <div>
                <div className="text-[10px] text-text-muted uppercase font-bold">Time</div>
                <div className="text-xl font-black text-white font-mono">{timeSeconds}s</div>
              </div>
              <div>
                <div className="text-[10px] text-text-muted uppercase font-bold">Score</div>
                <div className="text-xl font-black text-amber-400 font-mono">{correctCount * 50}</div>
              </div>
            </div>

            <p className="text-xs text-text-secondary">
              {isSubmitting
                ? 'Saving your result...'
                : xpEarned > 0
                  ? `+${xpEarned} XP earned. Misses are back in your review queue.`
                  : 'No XP this time: today\'s Gauntlet XP is already claimed or you are not signed in.'}
            </p>

            <button
              onClick={onExit}
              className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black transition mx-auto"
            >
              Return to Arcade
            </button>
          </div>
        ) : (
          currentQ && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <span className="text-xs font-bold text-text-secondary">{currentQ.sub}</span>
                <div className="text-6xl md:text-7xl font-serif font-black text-white py-2 tracking-tight">
                  {currentQ.prompt}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-lg mx-auto">
                {currentQ.options.map((opt, idx) => {
                  const isSelected = selectedOption === opt;
                  const isCorrect = opt === currentQ.correct;

                  let style = 'bg-surface-base hover:bg-[#0f3947] border-border-hairline text-white';
                  if (selectedOption) {
                    if (isCorrect) style = 'bg-success border-success text-white';
                    else if (isSelected) style = 'bg-primary-container border-red-500 text-white';
                    else style = 'bg-background-canvas border-border-hairline text-[#455a64]';
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(opt)}
                      disabled={!!selectedOption}
                      className={`p-4 rounded-2xl border text-sm font-bold text-left transition ${style}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
