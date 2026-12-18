'use client';

import React, { useState } from 'react';
import { StitchHeader } from '@/core/components/StitchHeader';
import { AuthGate } from '@/features/auth';
import { speakJapanese } from '@/features/content';
import { Zap, RefreshCw } from 'lucide-react';
import { FsrsRetentionGraph } from '../../components/FsrsRetentionGraph';
import { useSrsQueue } from '../../hooks/useSrsQueue';
import {
  ReviewHeader,
  SrsProgressionPyramid,
  ReviewSessionModal,
} from './components';

const STAGE_NAMES = [
  'Locked',
  'Apprentice I',
  'Apprentice II',
  'Apprentice III',
  'Apprentice IV',
  'Guru I',
  'Guru II',
  'Master',
  'Enlightened',
  'Burned',
];

const STAGE_COLORS = [
  'text-text-muted border-border-hairline',
  'text-primary border-primary-container/30',
  'text-primary border-primary-container/30',
  'text-primary border-primary-container/30',
  'text-primary border-primary-container/30',
  'text-accent-gold border-accent-gold/30',
  'text-accent-gold border-accent-gold/30',
  'text-info border-info/30',
  'text-success border-success/30',
  'text-text-secondary border-border-strong',
];

export function ReviewScreen() {
  const { dueQueue, allCards, stageSummary, loading: queueLoading, submitReview, refetch } = useSrsQueue();

  const [isReviewing, setIsReviewing] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [sessionResults, setSessionResults] = useState<{ correct: number; incorrect: number }>({
    correct: 0,
    incorrect: 0,
  });

  const startSession = () => {
    if (dueQueue.length === 0) return;
    setCurrentIndex(0);
    setShowAnswer(false);
    setSessionResults({ correct: 0, incorrect: 0 });
    setIsReviewing(true);
    speakJapanese(dueQueue[0].kanji || dueQueue[0].kana);
  };

  const currentItem = dueQueue[currentIndex];

  const handleRate = async (promoted: boolean) => {
    if (!currentItem) return;

    const rating = promoted ? 3 : 1;
    await submitReview(currentItem.id, 'vocab', rating);

    if (promoted) {
      setSessionResults((r) => ({ ...r, correct: r.correct + 1 }));
    } else {
      setSessionResults((r) => ({ ...r, incorrect: r.incorrect + 1 }));
    }

    if (currentIndex + 1 < dueQueue.length) {
      setCurrentIndex((i) => i + 1);
      setShowAnswer(false);
      speakJapanese(dueQueue[currentIndex + 1].kanji || dueQueue[currentIndex + 1].kana);
    } else {
      setShowAnswer(false);
      setCurrentIndex(dueQueue.length);
      refetch();
    }
  };

  return (
    <AuthGate>
      <div className="flex min-h-screen flex-col">
        <StitchHeader />

        <main className="flex-1 max-w-5xl w-full mx-auto px-5 md:px-8 pb-24 pt-4 space-y-10">
          <ReviewHeader
            dueCount={dueQueue.length}
            loading={queueLoading}
            onStartSession={startSession}
          />

          <SrsProgressionPyramid
            apprenticeCount={stageSummary.apprenticeCount}
            guruCount={stageSummary.guruCount}
            masterCount={stageSummary.masterCount}
            enlightenedCount={stageSummary.enlightenedCount}
            burnedCount={stageSummary.burnedCount}
          />

          <FsrsRetentionGraph
            cards={allCards}
            stability={
              allCards.length > 0
                ? Number(
                    (
                      allCards.reduce((sum, item) => sum + (item.stability || item.stage * 1.8), 0) /
                      allCards.length
                    ).toFixed(1)
                  )
                : 14.8
            }
            difficulty={
              allCards.length > 0
                ? Number(
                    (
                      allCards.reduce((sum, item) => sum + (item.difficulty || 4.2), 0) /
                      allCards.length
                    ).toFixed(1)
                  )
                : 4.2
            }
            efficiencyAdvantage={14.2}
          />

          <section aria-labelledby="queue-heading" className="space-y-3">
            <div className="flex items-baseline justify-between border-b border-border-hairline pb-3">
              <h2 id="queue-heading" className="font-display text-2xl font-semibold text-text-primary">Your cards</h2>
              <span className="font-mono text-xs text-text-muted">{queueLoading ? '…' : allCards.length} active</span>
            </div>

            {queueLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-text-muted">
                <RefreshCw size={14} aria-hidden="true" className="animate-spin" />
                <span>Loading your cards…</span>
              </div>
            ) : allCards.length === 0 ? (
              <p className="py-12 text-center text-sm text-text-muted">
                No cards yet. Finish a lesson in the Dojo and its words will appear here.
              </p>
            ) : (
              <ul className="divide-y divide-border-hairline">
                {allCards.slice(0, 30).map((item) => {
                  const isDue = item.dueAt <= Date.now() && item.stage < 9;
                  return (
                    <li key={item.id} className="flex items-center gap-4 py-3">
                      <span className="font-display w-14 shrink-0 text-2xl font-semibold text-text-primary">{item.kanji || item.kana}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-text-primary">{item.meaning}</span>
                        <span className="block truncate text-xs text-text-muted">{item.kana}</span>
                      </span>
                      <span className={`hidden rounded-md border px-2 py-0.5 text-xs sm:block ${STAGE_COLORS[item.stage]}`}>
                        {STAGE_NAMES[item.stage]}
                      </span>
                      <span className={`w-20 shrink-0 text-right text-xs ${isDue ? 'font-medium text-primary' : 'text-text-muted'}`}>
                        {isDue ? 'Ready' : item.stage === 9 ? 'Mastered' : 'Scheduled'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <ReviewSessionModal
            isReviewing={isReviewing}
            dueItems={dueQueue}
            currentIndex={currentIndex}
            showAnswer={showAnswer}
            sessionResults={sessionResults}
            onClose={() => {
              setIsReviewing(false);
              refetch();
            }}
            onShowAnswer={() => setShowAnswer(true)}
            onRate={handleRate}
          />
        </main>
      </div>
    </AuthGate>
  );
}
