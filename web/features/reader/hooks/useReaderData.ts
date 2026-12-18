'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { useAuth } from '@/features/auth';
import { buildDictionaryIndex, type DictionaryIndex } from '../models/tokenizer';
import type { AddWordOutcome, DictionaryEntry, Story } from '../models/reader.types';
import {
  addWordToDeck,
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

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (authLoading || !entries) return;
    void loadKnownWordIds(uid, entries).then(setKnownIds);
  }, [uid, authLoading, entries]);

  const index = useMemo(() => (entries ? buildDictionaryIndex(entries) : null), [entries]);

  const addWord = useCallback(
    async (entry: DictionaryEntry): Promise<AddWordOutcome> => {
      const outcome = await addWordToDeck(entry, knownIds, uid);
      if (outcome !== 'already-saved') setKnownIds((prev) => new Set(prev).add(entry.id));
      return outcome;
    },
    [knownIds, uid]
  );

  return { index, stories, knownIds, loadError, addWord };
}
