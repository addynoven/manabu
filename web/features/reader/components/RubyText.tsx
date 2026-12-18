'use client';

import React from 'react';
import type { ReaderToken } from '../models/reader.types';

interface RubyTextProps {
  tokens: ReaderToken[];
  knownIds: ReadonlySet<string>;
  showFurigana: boolean;
  onSelectToken: (token: ReaderToken) => void;
}

function tokenTone(token: ReaderToken, knownIds: ReadonlySet<string>): string {
  if (token.isUnresolvedKanji) return 'underline decoration-dotted decoration-text-muted';
  if (!token.entry) return '';
  return knownIds.has(token.entry.id)
    ? 'text-text-primary'
    : 'text-accent-gold underline decoration-accent-gold/40 underline-offset-4';
}

export function RubyText({ tokens, knownIds, showFurigana, onSelectToken }: RubyTextProps) {
  return (
    <span lang="ja" className="text-xl sm:text-2xl leading-[2.4] text-text-primary">
      {tokens.map((token, tokenIdx) => {
        const content = token.segments.map((segment, segIdx) =>
          segment.ruby && showFurigana ? (
            <ruby key={segIdx}>
              {segment.text}
              <rt className="text-[0.5em] text-text-secondary">{segment.ruby}</rt>
            </ruby>
          ) : (
            <React.Fragment key={segIdx}>{segment.text}</React.Fragment>
          )
        );
        if (!token.entry) return <span key={tokenIdx} className={tokenTone(token, knownIds)}>{content}</span>;
        return (
          <button
            key={tokenIdx}
            type="button"
            onClick={() => onSelectToken(token)}
            className={`cursor-pointer rounded px-0.5 hover:bg-surface-highlight focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-gold ${tokenTone(token, knownIds)}`}
          >
            {content}
          </button>
        );
      })}
    </span>
  );
}
