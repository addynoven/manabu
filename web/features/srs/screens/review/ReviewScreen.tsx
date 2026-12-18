'use client';

import React, { useState } from 'react';
import { StitchHeader } from '@/features/shell';
import { speakJapanese } from '@/features/content';
import { Zap, RefreshCw } from 'lucide-react';
import type { SrsGrade } from '@manabu/core';
import { FsrsRetentionGraph, LeechList, SrsSettingsPanel } from '../../components';
import { useSrsQueue, type SrsItem } from '../../hooks/useSrsQueue';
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
  'Burned 🏆',
];

const STAGE_COLORS = [
  'text-text-muted bg-surface-base border-border-hairline',
  'text-pink-400 bg-pink-500/10 border-pink-500/30',
  'text-pink-400 bg-pink-500/10 border-pink-500/30',
  'text-pink-400 bg-pink-500/10 border-pink-500/30',
  'text-pink-400 bg-pink-500/10 border-pink-500/30',
  'text-purple-400 bg-purple-500/10 border-purple-500/30',
  'text-purple-400 bg-purple-500/10 border-purple-500/30',
  'text-blue-400 bg-blue-500/10 border-blue-500/30',
  'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  'text-amber-400 bg-amber-500/10 border-amber-500/30',
];

export function ReviewScreen() {
  const {
    dueQueue, allCards, stageSummary, streak, goal, leeches, settings, updateSettings, fixLeech,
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
          <ReviewHeader
            dueCount={dueQueue.length}
            loading={queueLoading}
            onAddMoreVocab={() => {}}
            onStartSession={startSession}
          />

          <p className="text-xs font-mono text-[#8fa2aa]" data-testid="srs-daily-stats">
            {streak.current}-day streak · daily goal {Math.min(goal.done, goal.goal)}/{goal.goal}
            {goal.reached ? ' ✓' : ''}
          </p>

          <SrsSettingsPanel settings={settings} onChange={updateSettings} />
          <LeechList leeches={leeches} onFix={fixLeech} />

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

          <div className="space-y-4 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-base border border-border-hairline p-4 rounded-xl">
              <div>
                <h3 className="text-base font-bold text-white tracking-wide">
                  Active Items in SRS Dojo ({queueLoading ? '...' : allCards.length})
                </h3>
                <p className="text-xs text-text-secondary">
                  {dueQueue.length > 0
                    ? `You have ${dueQueue.length} items due for review right now.`
                    : 'All caught up for today!'}
                </p>
              </div>

              <button
                onClick={startSession}
                disabled={queueLoading || dueQueue.length === 0}
                className="px-5 py-2.5 rounded-xl bg-primary-container hover:bg-primary-hover disabled:opacity-40 text-white font-bold text-xs transition shadow-md shadow-red-950/50 flex items-center justify-center gap-2 shrink-0"
              >
                <Zap size={14} fill="white" />
                <span>{queueLoading ? 'Syncing...' : `Launch Review Session (${dueQueue.length} Due)`}</span>
              </button>
            </div>

            {queueLoading ? (
              <div className="p-8 text-center text-xs text-text-muted bg-surface-base/40 border border-border-hairline rounded-2xl flex items-center justify-center gap-2 font-mono">
                <RefreshCw size={14} className="animate-spin text-emerald-400" />
                <span>Loading SRS Dojo items...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {allCards.slice(0, 30).map((item) => {
                  const isDue = item.dueAt <= renderedAtMs && item.stage < 9;
                  return (
                    <div
                      key={item.id}
                      className="bg-surface-base/60 border border-border-hairline p-4 rounded-2xl flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-mono text-text-secondary">{item.kana}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${STAGE_COLORS[item.stage]}`}>
                            {STAGE_NAMES[item.stage]}
                          </span>
                        </div>
                        <h4 className="text-lg font-bold text-white font-serif">{item.kanji || item.kana}</h4>
                        <p className="text-xs text-text-secondary truncate max-w-[180px]">{item.meaning}</p>
                      </div>

                      <div className="text-right">
                        {isDue ? (
                          <span className="text-[10px] font-bold text-primary bg-red-500/10 border border-red-500/30 px-2 py-1 rounded-lg">
                            Ready
                          </span>
                        ) : (
                          <span className="text-[10px] text-text-muted">
                            {item.stage === 9 ? 'Mastered' : 'Scheduled'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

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
