import { describe, it, expect } from 'vitest';
import { applyReview, addCards, emptySnapshot, DEFAULT_SRS_SETTINGS } from '@manabu/core';
import { limitDueRecords } from '../services/dailyLimits';
import { gradeIntervalLabels } from '../services/intervalLabels';
import { useSrsStore } from '../store/useSrsStore';
import type { CharacterMastery } from '../../progress/models/progress.model';

const now = new Date('2026-10-01T12:00:00.000Z');

function item(character: string): CharacterMastery {
  return {
    character, category: 'kanji', correct: 0, incorrect: 0, total: 0, accuracy: 0, masteryLevel: 'learning',
    lastPracticedAt: null, srsStage: 'apprentice-1', nextReviewAt: null, intervalDays: 0, streak: 0,
  };
}

describe('limitDueRecords', () => {
  it('caps new cards but not cards already in learning steps', () => {
    let snapshot = addCards(emptySnapshot(), [{ cardId: 'kanji:学', cardType: 'kanji' }], now);
    snapshot = applyReview(snapshot, { cardId: 'kanji:学', grade: 3, now, deviceId: 'd', logId: 'l1', dayKey: '2026-10-01' });
    const records = [item('学'), item('日'), item('月')];
    const limited = limitDueRecords(records, { settings: { ...DEFAULT_SRS_SETTINGS, newCardsPerDay: 2 }, snapshot, now });
    expect(limited.map(r => r.character)).toEqual(['学', '日']);
  });

  it('removes new cards once today is spent', () => {
    let snapshot = addCards(emptySnapshot(), [{ cardId: 'kanji:火', cardType: 'kanji' }], now);
    snapshot = applyReview(snapshot, { cardId: 'kanji:火', grade: 3, now, deviceId: 'd', logId: 'l2', dayKey: '2026-10-01' });
    const limited = limitDueRecords([item('日')], { settings: { ...DEFAULT_SRS_SETTINGS, newCardsPerDay: 1 }, snapshot, now });
    expect(limited).toEqual([]);
  });
});

describe('gradeIntervalLabels', () => {
  it('labels all four grades for an unseen card', () => {
    useSrsStore.getState().resetSrs();
    const labels = gradeIntervalLabels('水', 'kanji', now);
    expect(Object.keys(labels)).toEqual(['1', '2', '3', '4']);
    expect(labels[1]).toMatch(/^\d+m$/);
  });
});

describe('settings', () => {
  it('clamps updates the way web does', () => {
    useSrsStore.getState().updateSettings({ newCardsPerDay: 9999, dailyGoal: -5 });
    const { settings } = useSrsStore.getState();
    expect(settings.newCardsPerDay).toBe(200);
    expect(settings.dailyGoal).toBe(1);
    useSrsStore.getState().updateSettings(DEFAULT_SRS_SETTINGS);
  });
});
