'use client';

import React, { useState } from 'react';
import { StitchHeader } from '@/features/shell';
import { speakJapanese } from '@/features/content';
import type { SrsGrade } from '@manabu/core';
import { LeechList, SrsSettingsPanel } from '../../components';
import { useSrsQueue, type SrsItem } from '../../hooks/useSrsQueue';
import { ReviewCardList, ReviewHeader, ReviewSessionModal, ReviewStatsPanel } from './components';

export function ReviewScreen() {
  const {
    dueQueue, allCards, stats, streak, goal, leeches, settings, updateSettings, fixLeech,
    loading: queueLoading, submitReview, refetch, intervalLabels,
  } = useSrsQueue();

  const [renderedAtMs] = useState(() => Date.now());
  const [isReviewing, setIsReviewing] = useState(false);
  // Frozen at session start so the list does not reshuffle while the learner rates cards.
  const [sessionItems, setSessionItems] = useState<SrsItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [sessionResults, setSessionResults] = useState<{ correct: number; incorrect: number }>({
    correct: 0,
    incorrect: 0,
  });

  const startSession = () => {
    if (dueQueue.length === 0) return;
    setSessionItems(dueQueue);
    setCurrentIndex(0);
    setShowAnswer(false);
    setSessionResults({ correct: 0, incorrect: 0 });
    setIsReviewing(true);
    speakJapanese(dueQueue[0].kanji || dueQueue[0].kana);
  };

  const currentItem = sessionItems[currentIndex];
  const LEARNING_REQUEUE_MS = 10 * 60 * 1000;

  const handleRate = async (grade: SrsGrade) => {
    if (!currentItem) return;

    const nextDue = await submitReview(currentItem.id, grade);
    const recalled = grade >= 3;
    setSessionResults((r) => (recalled ? { ...r, correct: r.correct + 1 } : { ...r, incorrect: r.incorrect + 1 }));

    // Learning-step cards come back within this session instead of tomorrow.
    const comesBackSoon = nextDue !== null && nextDue - Date.now() <= LEARNING_REQUEUE_MS;
    const queue = comesBackSoon ? [...sessionItems, currentItem] : sessionItems;
    if (comesBackSoon) setSessionItems(queue);

    setShowAnswer(false);
    if (currentIndex + 1 < queue.length) {
      setCurrentIndex((i) => i + 1);
      speakJapanese(queue[currentIndex + 1].kanji || queue[currentIndex + 1].kana);
    } else {
      setCurrentIndex(queue.length);
      refetch();
    }
  };

  return (
    <>
      <div className="bg-background-canvas text-text-primary min-h-screen flex flex-col font-body-md antialiased selection:bg-primary-container selection:text-white">
        <StitchHeader />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          <ReviewHeader dueCount={dueQueue.length} loading={queueLoading} onStartSession={startSession} />

          {!queueLoading && <ReviewStatsPanel stats={stats} streak={streak} goal={goal} />}

          <LeechList leeches={leeches} onFix={fixLeech} />
          <ReviewCardList cards={allCards} loading={queueLoading} nowMs={renderedAtMs} />
          <SrsSettingsPanel settings={settings} onChange={updateSettings} />

          <ReviewSessionModal
            isReviewing={isReviewing}
            dueItems={sessionItems}
            intervalLabels={currentItem ? intervalLabels(currentItem.id) : null}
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
    </>
  );
}
