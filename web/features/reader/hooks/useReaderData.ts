'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { useAuth } from '@/features/auth';
import { buildDictionaryIndex, type DictionaryIndex } from '../models/tokenizer';
import type { AddWordOutcome, DictionaryEntry, Story } from '../models/reader.types';
import {
  addWordToDeck,
  flushPendingAdds,
  loadDictionary,
  loadKnownWordIds,
  loadStories,
} from '../repositories/readerRepository';

export interface ReaderData {
  index: DictionaryIndex | null;
  stories: Story[];
  knownIds: ReadonlySet<string>;
  loadError: string | null;
  addWord: (entry: DictionaryEntry) => Promise<AddWordOutcome>;
}

export function useReaderData(): ReaderData {
  const { user, loading: authLoading } = useAuth();
  const [entries, setEntries] = useState<DictionaryEntry[] | null>(null);
  const [stories, setStories] = useState<Story[]>([]);
  const [knownIds, setKnownIds] = useState<ReadonlySet<string>>(new Set());
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([loadDictionary(), loadStories()])
      .then(([dictionary, loadedStories]) => {
        setEntries(dictionary);
        setStories(loadedStories);
      })
      .catch(() => setLoadError('Could not load the reading data. Connect once to cache it for offline use.'));
  }, []);

  useEffect(() => {
    if (authLoading) return;
    const refreshKnownWords = async (): Promise<void> => {
      if (user) await flushPendingAdds();
      setKnownIds(await loadKnownWordIds(Boolean(user)));
    };
    void refreshKnownWords();
    window.addEventListener('online', refreshKnownWords);
    return () => window.removeEventListener('online', refreshKnownWords);
  }, [user, authLoading]);

  const index = useMemo(() => (entries ? buildDictionaryIndex(entries) : null), [entries]);

  const addWord = useCallback(
    async (entry: DictionaryEntry): Promise<AddWordOutcome> => {
      const outcome = await addWordToDeck(entry.id, knownIds);
      if (outcome !== 'already-saved') setKnownIds((prev) => new Set(prev).add(entry.id));
      return outcome;
    },
    [knownIds]
  );

  return { index, stories, knownIds, loadError, addWord };
}
