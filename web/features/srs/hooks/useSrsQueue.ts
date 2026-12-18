'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildSession,
  computeStreak,
  countToday,
  dailyGoalProgress,
  dayKeyOf,
  isLeech,
  type SrsSettings,
  previewIntervals,
  resolveCardFace,
  computeSrsStats,
  type CardFaceIndex,
  type SrsCardPhase,
  type SrsCardRecord,
  type SrsGrade,
  type SrsSnapshot,
} from '@manabu/core';
import { useAuth } from '@/features/auth';
import { loadCardContent } from '../data/cardFaceIndex';
import { adoptGuestProgress, srsContext, syncIfSignedIn } from '../services/srsRuntime';
import { lessonsCompletedOn, loadSrsSettings, saveSrsSettings } from '../repositories/srsPreferences';
import { loadSnapshot, removeCard, resetLeechCard, reviewCardNow } from '../services/srsService';

export interface SrsItem {
  id: string;
  kanji: string;
  kana: string;
  meaning: string;
  phase: SrsCardPhase;
  dueAt: number;
  stability?: number;
  difficulty?: number;
  reps?: number;
}

const EMPTY_SNAPSHOT: SrsSnapshot = { cards: [], logs: [], activityDays: [] };

function toItem(record: SrsCardRecord, faces: CardFaceIndex): SrsItem {
  const face = resolveCardFace(record.cardId, faces);
  return {
    id: record.cardId,
    kanji: face.front,
    kana: face.reading,
    meaning: face.meaning,
    phase: record.card.phase,
    dueAt: Date.parse(record.card.due),
    stability: record.card.stability,
    difficulty: record.card.difficulty,
    reps: record.card.reps,
  };
}

/** Local-first review queue: guests and signed-in users read the same IndexedDB state; signed-in users also sync. */
export function useSrsQueue() {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? null;

  const [snapshot, setSnapshot] = useState<SrsSnapshot>(EMPTY_SNAPSHOT);
  const [faces, setFaces] = useState<CardFaceIndex>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clock, setClock] = useState(() => new Date());
  const [settings, setSettings] = useState<SrsSettings>(() => loadSrsSettings());

  const refetch = useCallback(async () => {
    if (authLoading) return;
    setError(null);
    try {
      if (uid) await adoptGuestProgress(uid);
      const context = srsContext(uid);
      const [local, content] = await Promise.all([loadSnapshot(context), loadCardContent()]);
      setFaces(content.faces);
      setSnapshot(local);
      setClock(new Date());
      setLoading(false);
      const synced = await syncIfSignedIn(uid);
      if (synced) setSnapshot(await loadSnapshot(context));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load review queue');
      setLoading(false);
    }
  }, [authLoading, uid]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const offsetMinutes = -new Date().getTimezoneOffset();
  const today = dayKeyOf(clock, offsetMinutes);

  const derived = useMemo(() => {
    const live = snapshot.cards.filter((record) => !record.deleted);
    const counts = countToday(snapshot.logs, today, offsetMinutes);
    const session = buildSession({ cards: live, now: clock, limits: settings, today: counts });
    const allCards = live.map((record) => toItem(record, faces));
    return {
      dueQueue: session.map((record) => toItem(record, faces)),
      allCards,
      stats: computeSrsStats({ cards: live, logs: snapshot.logs, now: clock, offsetMinutes }),
      streak: computeStreak(snapshot.activityDays, today),
      leeches: live.filter((record) => isLeech(record.card)).map((record) => toItem(record, faces)),
      goal: dailyGoalProgress(counts.total, lessonsCompletedOn(today), settings.dailyGoal),
    };
  }, [snapshot, faces, clock, today, offsetMinutes, settings]);

  /** Applies the grade locally, then syncs in the background. Returns the card's next due time in ms. */
  const submitReview = useCallback(
    async (cardId: string, grade: SrsGrade): Promise<number | null> => {
      try {
        const next = await reviewCardNow(srsContext(uid), cardId, grade);
        setSnapshot(next);
        setClock(new Date());
        void syncIfSignedIn(uid);
        const updated = next.cards.find((record) => record.cardId === cardId);
        return updated ? Date.parse(updated.card.due) : null;
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to save review');
        return null;
      }
    },
    [uid],
  );

  const updateSettings = useCallback((next: SrsSettings) => {
    saveSrsSettings(next);
    setSettings(loadSrsSettings());
  }, []);

  const fixLeech = useCallback(
    async (cardId: string, action: 'reset' | 'remove') => {
      const context = srsContext(uid);
      setSnapshot(await (action === 'reset' ? resetLeechCard(context, cardId) : removeCard(context, cardId)));
      void syncIfSignedIn(uid);
    },
    [uid],
  );

  const intervalLabels = useCallback(
    (cardId: string) => {
      const record = snapshot.cards.find((candidate) => candidate.cardId === cardId);
      return record ? previewIntervals(record.card, new Date()) : null;
    },
    [snapshot],
  );

  return {
    ...derived,
    loading: authLoading || loading,
    error,
    refetch,
    submitReview,
    intervalLabels,
    settings,
    updateSettings,
    fixLeech,
  };
}
