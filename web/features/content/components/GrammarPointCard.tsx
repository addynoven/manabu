'use client';

import { DraftBadge } from './DraftBadge';
import { isDraftExplanation, type GrammarPoint } from '../models/grammarPoints';

interface GrammarPointCardProps {
  point: GrammarPoint;
  isInDeck: boolean;
  onAddToDeck: (pointId: string) => void;
  onSpeak: (text: string) => void;
}

export function GrammarPointCard({ point, isInDeck, onAddToDeck, onSpeak }: GrammarPointCardProps) {
  return (
    <article className="bg-surface-base border border-border-hairline rounded-xl p-5 space-y-3">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-accent-gold">N{point.level} Grammar</p>
          <h3 className="text-xl font-bold text-white font-serif">{point.pattern}</h3>
          <p className="text-sm text-text-secondary">{point.meaning}</p>
        </div>
        <button
          type="button"
          disabled={isInDeck}
          onClick={() => onAddToDeck(point.id)}
          className="shrink-0 px-3 py-1.5 rounded-lg border border-border-hairline text-xs font-bold text-text-primary disabled:opacity-60 hover:bg-surface-elevated"
        >
          {isInDeck ? 'In your deck' : 'Add to review'}
        </button>
      </header>

      <p className="text-xs font-mono text-text-muted">{point.formation}</p>

      {point.explanation && (
        <div className="space-y-1">
          {isDraftExplanation(point.explanationStatus) && <DraftBadge />}
          <p className="text-sm text-text-secondary leading-relaxed">{point.explanation}</p>
        </div>
      )}

      <ul className="space-y-2">
        {point.examples.map((example) => (
          <li key={example.sentenceId} className="border-l-2 border-border-hairline pl-3">
            <button type="button" onClick={() => onSpeak(example.jp)} className="text-left text-base font-serif text-text-primary hover:text-accent-gold">
              {example.jp}
            </button>
            <p className="text-xs text-text-muted">{example.reading}</p>
            <p className="text-xs text-text-secondary">{example.en}</p>
            <p className="text-[10px] text-text-muted">Tatoeba #{example.sentenceId} by {example.author}</p>
          </li>
        ))}
      </ul>
    </article>
  );
}
