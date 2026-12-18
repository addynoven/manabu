'use client';

import { useMemo, useState } from 'react';
import { computeCoverage } from '../models/coverage';
import { splitIntoSentences } from '../models/splitText';
import { tokenize, type DictionaryIndex } from '../models/tokenizer';
import type { CoverageResult, ReaderToken, Story } from '../models/reader.types';

export interface ReadingSentence {
  tokens: ReaderToken[];
  translation?: string;
}

export interface ReadingSession {
  story: Story | null;
  pastedText: string;
  sentences: ReadingSentence[];
  coverage: CoverageResult;
  openStory: (story: Story) => void;
  usePastedText: (text: string) => void;
}

const emptyCoverage = (): CoverageResult => ({ percent: 100, knownCount: 0, totalCount: 0, unknownEntries: [] });

export function useReadingSession(index: DictionaryIndex | null, knownIds: ReadonlySet<string>): ReadingSession {
  const [story, setStory] = useState<Story | null>(null);
  const [pastedText, setPastedText] = useState('');

  const sentences = useMemo<ReadingSentence[]>(() => {
    if (!index) return [];
    const source = story
      ? story.sentences.map((s) => ({ jp: s.jp, en: s.en }))
      : splitIntoSentences(pastedText).map((jp) => ({ jp, en: undefined }));
    return source.map(({ jp, en }) => ({ tokens: tokenize(jp, index), translation: en }));
  }, [index, story, pastedText]);

  const coverage = useMemo(
    () => (sentences.length === 0 ? emptyCoverage() : computeCoverage(sentences.flatMap((s) => s.tokens), knownIds)),
    [sentences, knownIds]
  );

  return {
    story,
    pastedText,
    sentences,
    coverage,
    openStory: (next) => {
      setPastedText('');
      setStory(next);
    },
    usePastedText: (text) => {
      setStory(null);
      setPastedText(text);
    },
  };
}
