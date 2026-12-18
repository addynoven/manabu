'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/features/auth';
import { addGrammarPoints, listGrammarPointIds } from '@/features/srs';
import { GrammarPointCard } from '../../../components/GrammarPointCard';
import { GRAMMAR_POINTS, grammarPointsAtLevel } from '../../../models/grammarPoints';
import { speakJapanese } from '../../../models/kana';

const LEVEL_FILTERS = ['all', 5, 4, 3] as const;

export function AcademyGrammarPoints() {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? null;
  const [level, setLevel] = useState<(typeof LEVEL_FILTERS)[number]>('all');
  const [deckIds, setDeckIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (authLoading) return;
    void listGrammarPointIds(uid).then(setDeckIds);
  }, [uid, authLoading]);

  const addToDeck = useCallback(
    async (pointId: string) => {
      await addGrammarPoints([pointId], uid);
      setDeckIds((previous) => new Set(previous).add(pointId));
    },
    [uid],
  );

  const visible = grammarPointsAtLevel(GRAMMAR_POINTS, level);

  return (
    <section className="col-span-12 space-y-4" aria-labelledby="grammar-points-heading">
      <div className="flex items-center justify-between gap-3">
        <h2 id="grammar-points-heading" className="text-lg font-bold text-text-primary">
          Grammar points from real sentences
        </h2>
        <div className="flex gap-1">
          {LEVEL_FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={level === option}
              onClick={() => setLevel(option)}
              className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${
                level === option ? 'border-accent-gold text-accent-gold' : 'border-border-hairline text-text-secondary'
              }`}
            >
              {option === 'all' ? 'All' : `N${option}`}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {visible.map((point) => (
          <GrammarPointCard
            key={point.id}
            point={point}
            isInDeck={deckIds.has(point.id)}
            onAddToDeck={addToDeck}
            onSpeak={speakJapanese}
          />
        ))}
      </div>
    </section>
  );
}
