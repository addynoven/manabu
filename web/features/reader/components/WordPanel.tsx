'use client';

import React, { useState } from 'react';
import type { AddWordOutcome, DictionaryEntry } from '../models/reader.types';

interface WordPanelProps {
  entry: DictionaryEntry;
  isKnown: boolean;
  onAdd: (entry: DictionaryEntry) => Promise<AddWordOutcome>;
  onClose: () => void;
}

const OUTCOME_LABEL: Record<AddWordOutcome, string> = {
  added: 'Added to your deck',
  'queued-offline': 'Saved here; it joins your deck when you are signed in and online',
  'already-saved': 'Already in your deck',
};

export function WordPanel({ entry, isKnown, onAdd, onClose }: WordPanelProps) {
  const [outcome, setOutcome] = useState<AddWordOutcome | null>(null);
  const [busy, setBusy] = useState(false);

  const handleAdd = async (): Promise<void> => {
    setBusy(true);
    setOutcome(await onAdd(entry));
    setBusy(false);
  };

  return (
    <aside
      aria-label="Word details"
      className="fixed bottom-0 inset-x-0 sm:static sm:rounded-2xl bg-surface-elevated border border-border-hairline p-5 shadow-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p lang="ja" className="text-3xl font-bold text-text-primary">{entry.word}</p>
          <p lang="ja" className="text-sm text-text-secondary mt-1">{entry.reading} · N{entry.jlpt}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close word details" className="text-text-muted hover:text-text-primary">
          ✕
        </button>
      </div>
      <p className="mt-3 text-sm text-text-primary">{entry.meaning}</p>
      <button
        type="button"
        disabled={busy || isKnown || outcome !== null}
        onClick={handleAdd}
        className="mt-4 w-full rounded-xl bg-primary px-4 py-2 text-sm font-bold text-on-primary-fixed disabled:opacity-50"
      >
        {isKnown && !outcome ? OUTCOME_LABEL['already-saved'] : outcome ? OUTCOME_LABEL[outcome] : 'Add to deck'}
      </button>
    </aside>
  );
}
