import React from 'react';
import type { SrsItem } from '../../../hooks/useSrsQueue';

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const SHOWN_LIMIT = 30;

function dueLabel(item: SrsItem, nowMs: number): { text: string; ready: boolean } {
  if (item.phase === 'new') return { text: 'New', ready: false };
  const wait = item.dueAt - nowMs;
  if (wait <= 0) return { text: 'Due now', ready: true };
  if (wait < HOUR_MS) return { text: 'in under an hour', ready: false };
  if (wait < DAY_MS) return { text: `in ${Math.round(wait / HOUR_MS)} h`, ready: false };
  const days = Math.round(wait / DAY_MS);
  return { text: `in ${days} ${days === 1 ? 'day' : 'days'}`, ready: false };
}

interface ReviewCardListProps {
  cards: readonly SrsItem[];
  loading: boolean;
  nowMs: number;
}

export function ReviewCardList({ cards, loading, nowMs }: ReviewCardListProps) {
  if (loading || cards.length === 0) return null;
  const shown = [...cards].sort((a, b) => a.dueAt - b.dueAt).slice(0, SHOWN_LIMIT);
  return (
    <section aria-labelledby="card-list-heading">
      <h2 id="card-list-heading" className="text-sm font-medium text-text-primary">
        Coming up <span className="text-text-secondary">· showing {shown.length} of {cards.length}</span>
      </h2>
      <ul className="mt-3 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border-hairline bg-border-hairline sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((item) => {
          const due = dueLabel(item, nowMs);
          return (
            <li key={item.id} className="flex items-center justify-between gap-3 bg-surface-base px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-serif text-lg text-text-primary">{item.kanji || item.kana}</p>
                <p className="truncate text-xs text-text-secondary">{[item.kana, item.meaning].filter(Boolean).join(' · ')}</p>
              </div>
              <span className={`shrink-0 text-xs ${due.ready ? 'font-medium text-primary' : 'text-text-muted'}`}>{due.text}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
