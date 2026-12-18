'use client';

import React, { useCallback, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { speakJapanese } from '@/features/content';
import { Volume2 } from 'lucide-react';
import { GRADE_LABELS, type SrsGrade } from '@manabu/core';
import type { SrsItem } from '../../../hooks/useSrsQueue';

const PHASE_LABELS: Record<SrsItem['phase'], string> = {
  new: 'New',
  learning: 'Learning',
  review: 'Review',
  relearning: 'Relearning',
};

interface ReviewSessionModalProps {
  isReviewing: boolean;
  dueItems: SrsItem[];
  currentIndex: number;
  showAnswer: boolean;
  sessionResults: { correct: number; incorrect: number };
  onClose: () => void;
  onShowAnswer: () => void;
  onRate: (grade: SrsGrade) => void;
  /** Next-interval label per grade for the card on screen. */
  intervalLabels?: Record<SrsGrade, string> | null;
}

const GRADE_STYLES: Record<SrsGrade, string> = {
  1: 'bg-red-950/40 hover:bg-red-950/70 border-red-500/40 text-red-300',
  2: 'bg-amber-950/40 hover:bg-amber-950/70 border-amber-500/40 text-amber-300',
  3: 'bg-success/40 hover:bg-success/70 border-success/40 text-success',
  4: 'bg-sky-950/40 hover:bg-sky-950/70 border-sky-500/40 text-sky-300',
};

export function ReviewSessionModal({
  isReviewing,
  dueItems,
  currentIndex,
  showAnswer,
  sessionResults,
  onClose,
  onShowAnswer,
  onRate,
  intervalLabels = null,
}: ReviewSessionModalProps) {
  const currentItem = dueItems[currentIndex];
  const hasCard = isReviewing && currentIndex < dueItems.length && Boolean(currentItem);

  const handleRatingSubmit = useCallback((grade: SrsGrade) => {
    if (grade >= 3 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      confetti({ particleCount: 40, spread: 50, origin: { y: 0.7 } });
    }
    onRate(grade);
  }, [onRate]);

  useEffect(() => {
    if (!isReviewing) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') return onClose();
      if (!hasCard || !showAnswer) return;
      const grade = Number(event.key);
      if (grade >= 1 && grade <= 4) handleRatingSubmit(grade as SrsGrade);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isReviewing, hasCard, showAnswer, onClose, handleRatingSubmit]);

  if (!isReviewing) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Review session" className="fixed inset-0 z-50 bg-background-deep/95 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-surface-base border border-border-hairline rounded-xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-6">
        {currentIndex < dueItems.length && currentItem ? (
          <>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-text-secondary">
                  Review {currentIndex + 1} of {dueItems.length}
                </span>
                <div className="text-xs font-bold text-primary mt-0.5">
                  {PHASE_LABELS[currentItem.phase]} card
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Close review session"
                className="p-2 text-text-secondary hover:text-white rounded-xl hover:bg-surface-muted"
              >
                ✕
              </button>
            </div>

            {/* 3D Perspective Card Container */}
            <div className="[perspective:1000px] w-full">
              <div
                className={`bg-background-deep border border-border-hairline rounded-2xl p-8 text-center min-h-[220px] flex flex-col items-center justify-center shadow-inner transition-transform duration-300 [transform-style:preserve-3d] ${
                  showAnswer ? '[transform:rotateX(0deg)]' : ''
                }`}
              >
                <span className="text-xs text-text-muted font-bold uppercase tracking-wider mb-2">
                  Prompt: What is the meaning?
                </span>
                <h2 className="text-5xl font-black text-white font-serif mb-4">
                  {currentItem.kanji || currentItem.kana}
                </h2>
                <button
                  onClick={() => speakJapanese(currentItem.kanji || currentItem.kana)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-muted hover:bg-surface-elevated text-xs text-text-soft transition border border-border-hairline"
                >
                  <Volume2 size={14} aria-hidden="true" /> Listen
                </button>

                {showAnswer && (
                  <div className="mt-6 pt-6 border-t border-border-hairline w-full animate-in fade-in zoom-in-95 duration-200">
                    <p className="text-sm font-mono text-primary mb-1">Kana: {currentItem.kana}</p>
                    <h3 className="text-xl font-bold text-white">{currentItem.meaning}</h3>
                  </div>
                )}
              </div>
            </div>

            {!showAnswer ? (
              <button
                onClick={onShowAnswer}
                autoFocus
                className="w-full py-3.5 rounded-xl bg-primary-container hover:bg-primary-hover text-white font-bold text-sm transition shadow-lg shadow-red-950/50"
              >
                Show answer
              </button>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {([1, 2, 3, 4] as const).map((grade) => (
                  <button
                    key={grade}
                    onClick={() => handleRatingSubmit(grade)}
                    className={`py-3 rounded-xl border font-bold text-xs transition flex flex-col items-center gap-0.5 ${GRADE_STYLES[grade]}`}
                  >
                    <span>{GRADE_LABELS[grade]} <kbd className="font-mono opacity-70">{grade}</kbd></span>
                    <span className="font-mono text-[10px] opacity-80">{intervalLabels?.[grade] ?? ''}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto text-3xl">
              🥋
            </div>
            <h3 className="text-2xl font-black text-white">SRS Review Complete!</h3>
            <p className="text-xs text-text-soft max-w-sm mx-auto">
              You reviewed all due items:{' '}
              <span className="font-bold text-success">{sessionResults.correct} recalled</span> and{' '}
              <span className="font-bold text-primary">{sessionResults.incorrect} to see again</span>.
            </p>
            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-primary-container hover:bg-primary-hover text-white font-bold text-xs transition"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
