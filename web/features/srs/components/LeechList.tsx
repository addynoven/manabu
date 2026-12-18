'use client';

import React from 'react';
import type { SrsItem } from '../hooks/useSrsQueue';

interface LeechListProps {
  leeches: readonly SrsItem[];
  onFix: (cardId: string, action: 'reset' | 'remove') => void;
}

/** Cards failed 8+ times are paused so they stop dragging sessions down; the learner decides what happens next. */
export function LeechList({ leeches, onFix }: LeechListProps) {
  if (leeches.length === 0) return null;
  return (
    <section aria-label="Leech cards" className="bg-surface-base/60 border border-border-hairline rounded-2xl p-4 space-y-3">
      <div>
        <h3 className="text-sm font-bold text-white">Leeches ({leeches.length})</h3>
        <p className="text-xs text-text-secondary">These cards keep slipping and are paused. Reset one to try again, or remove it.</p>
      </div>
      <ul className="space-y-2">
        {leeches.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 bg-background-canvas border border-border-hairline rounded-xl p-3">
            <div className="min-w-0">
              <div className="text-lg font-bold text-white font-serif">{item.kanji}</div>
              <div className="text-xs text-text-secondary truncate">{[item.kana, item.meaning].filter(Boolean).join(' · ')}</div>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => onFix(item.id, 'reset')} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-success/40 text-success hover:bg-success/50">
                Reset
              </button>
              <button onClick={() => onFix(item.id, 'remove')} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-500/40 text-red-300 hover:bg-red-950/50">
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
