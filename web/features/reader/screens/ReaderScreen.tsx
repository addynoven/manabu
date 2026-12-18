'use client';

import React, { useState } from 'react';
import { StitchHeader } from '@/features/shell';
import { useReaderData } from '../hooks/useReaderData';
import { useReadingSession } from '../hooks/useReadingSession';
import { CoverageMeter, RubyText, StoryPicker, WordPanel } from '../components';
import type { ReaderToken } from '../models/reader.types';

type SourceMode = 'stories' | 'paste';

export function ReaderScreen() {
  const { index, stories, knownIds, loadError, addWord } = useReaderData();
  const session = useReadingSession(index, knownIds);
  const [mode, setMode] = useState<SourceMode>('stories');
  const [draft, setDraft] = useState('');
  const [showFurigana, setShowFurigana] = useState(true);
  const [showTranslation, setShowTranslation] = useState(false);
  const [selected, setSelected] = useState<ReaderToken | null>(null);

  const hasText = session.sentences.length > 0;

  return (
    <div className="min-h-screen bg-background-canvas text-text-primary">
      <StitchHeader />
      <main className="mx-auto max-w-6xl px-4 py-6 grid gap-6 lg:grid-cols-[18rem_1fr]">
        <section aria-label="Choose text" className="space-y-3">
          <h1 className="text-2xl font-bold tracking-tight">Reader</h1>
          <div className="flex gap-2" role="tablist">
            {(['stories', 'paste'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={mode === tab}
                onClick={() => setMode(tab)}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${mode === tab ? 'bg-primary text-on-primary-fixed' : 'bg-surface-base text-text-secondary'}`}
              >
                {tab === 'stories' ? 'Graded stories' : 'Paste text'}
              </button>
            ))}
          </div>
          {mode === 'stories' ? (
            <StoryPicker stories={stories} selectedId={session.story?.id ?? null} onSelect={session.openStory} />
          ) : (
            <div className="space-y-2">
              <label htmlFor="reader-paste" className="text-xs text-text-secondary">Paste any Japanese text</label>
              <textarea
                id="reader-paste"
                lang="ja"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={8}
                className="w-full rounded-xl border border-border-hairline bg-surface-base p-3 text-base"
              />
              <button
                type="button"
                onClick={() => session.usePastedText(draft)}
                disabled={!draft.trim()}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-on-primary-fixed disabled:opacity-50"
              >
                Read this text
              </button>
            </div>
          )}
        </section>

        <section aria-label="Reading area" className="space-y-4">
          {loadError && <p role="alert" className="text-sm text-error">{loadError}</p>}
          {!index && !loadError && <p className="text-sm text-text-secondary">Loading dictionary…</p>}
          {index && !hasText && <p className="text-text-secondary">Pick a story or paste your own text to start reading.</p>}
          {hasText && (
            <>
              <div className="grid gap-3 sm:grid-cols-[14rem_1fr] items-start">
                <CoverageMeter coverage={session.coverage} />
                <div className="flex flex-wrap gap-3 text-sm">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={showFurigana} onChange={(e) => setShowFurigana(e.target.checked)} /> Furigana
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={showTranslation} onChange={(e) => setShowTranslation(e.target.checked)} /> Translation
                  </label>
                  {session.story && (
                    <p className="w-full text-xs text-text-muted">
                      {session.story.source} · {session.story.credits.join(', ')}
                    </p>
                  )}
                </div>
              </div>
              <article className="rounded-2xl border border-border-hairline bg-surface-base p-5 space-y-3">
                {session.sentences.map((sentence, sentenceIdx) => (
                  <p key={sentenceIdx}>
                    <RubyText tokens={sentence.tokens} knownIds={knownIds} showFurigana={showFurigana} onSelectToken={setSelected} />
                    {showTranslation && sentence.translation && (
                      <span className="block text-sm text-text-secondary">{sentence.translation}</span>
                    )}
                  </p>
                ))}
              </article>
            </>
          )}
          {selected?.entry && (
            <WordPanel
              key={selected.entry.id}
              entry={selected.entry}
              isKnown={knownIds.has(selected.entry.id)}
              onAdd={addWord}
              onClose={() => setSelected(null)}
            />
          )}
        </section>
      </main>
    </div>
  );
}
