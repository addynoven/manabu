'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';

interface ReviewHeaderProps {
  dueCount: number;
  loading?: boolean;
  onAddMoreVocab?: () => void;
  onStartSession: () => void;
}

export function ReviewHeader({ dueCount, loading = false, onAddMoreVocab, onStartSession }: ReviewHeaderProps) {
  return (
    <section aria-labelledby="review-heading" className="animate-rise pt-4 md:pt-8">
      <p className="mb-4 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.2em] text-text-muted">
        <span className="h-px w-8 bg-primary-container" /> 復習
      </p>
      <h1 id="review-heading" className="font-display text-4xl font-semibold leading-[1.1] tracking-tight text-text-primary md:text-5xl">
        Review
      </h1>
      <div className="mt-6 flex flex-col gap-5 border-y border-border-hairline py-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-display text-2xl font-semibold text-text-primary">
            {loading ? 'Syncing your queue…' : dueCount > 0 ? `${dueCount} ${dueCount === 1 ? 'card is' : 'cards are'} ready` : 'All caught up'}
          </p>
          <p className="mt-1 max-w-xl text-sm text-text-secondary">
            FSRS-6 schedules each card just before you would forget it, so a few minutes a day keeps readings and vocabulary.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {onAddMoreVocab && (
            <button
              type="button"
              onClick={onAddMoreVocab}
              className="press h-12 rounded-md border border-border-strong px-5 text-sm font-medium text-text-primary hover:bg-surface-muted"
            >
              Add 10 words
            </button>
          )}
          <button
            type="button"
            onClick={onStartSession}
            disabled={loading || dueCount === 0}
            className="press group flex h-12 items-center gap-2.5 rounded-md bg-primary-container px-6 text-base font-medium text-on-primary-container shadow-soft hover:bg-primary-hover disabled:opacity-40 disabled:active:scale-100"
          >
            Start review
            <ArrowRight size={18} aria-hidden="true" className="transition-transform duration-150 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
