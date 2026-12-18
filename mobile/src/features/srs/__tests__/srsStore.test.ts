import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useSrsStore } from '../store/useSrsStore';
import { useProgressStore } from '../../progress/store/useProgressStore';
import { buildSyncRequest, syncSrsWithServer } from '../services/srsSync.service';
import { apiClient } from '../../../core/api/httpClient';

vi.mock('../../../core/api/httpClient', () => ({ apiClient: { post: vi.fn() } }));

describe('useSrsStore', () => {
  beforeEach(() => {
    useProgressStore.getState().resetAllStats();
    useSrsStore.setState({ stageMigrationDone: false });
    vi.mocked(apiClient.post).mockReset();
  });

  it('writes one review-log entry per review with unique ids and marks the day active', () => {
    const store = useSrsStore.getState();
    store.recordReview({ characterKey: '水', category: 'kanji', grade: 3 });
    store.recordReview({ characterKey: '水', category: 'kanji', grade: 4 });
    const { snapshot } = useSrsStore.getState();
    expect(snapshot.logs).toHaveLength(2);
    expect(new Set(snapshot.logs.map(log => log.id)).size).toBe(2);
    expect(snapshot.activityDays).toHaveLength(1);
  });

  it('migrates existing stage state exactly once', () => {
    const mastery = {
      水: {
        character: '水', category: 'kanji' as const, correct: 3, incorrect: 0, total: 3, accuracy: 100,
        masteryLevel: 'learning' as const, lastPracticedAt: '2026-09-25T00:00:00.000Z', srsStage: 'master' as const,
        nextReviewAt: '2026-11-01T00:00:00.000Z', intervalDays: 30, streak: 3,
      },
    };
    expect(useSrsStore.getState().migrateStageState(mastery)).toBe(true);
    expect(useSrsStore.getState().migrateStageState(mastery)).toBe(false);
    expect(useSrsStore.getState().snapshot.cards).toHaveLength(1);
  });

  it('pushes new work, then only newer work after a successful sync', async () => {
    useSrsStore.getState().recordReview({ characterKey: '火', category: 'kanji', grade: 3 });
    expect(buildSyncRequest(new Date()).request.cards).toHaveLength(1);

    vi.mocked(apiClient.post).mockImplementation(async (_path, body) => ({
      ok: true,
      data: { cards: [], activityDays: (body as { activityDays: string[] }).activityDays, streak: { current: 1, longest: 1 }, serverTime: '2026-10-01T00:00:00.000Z' },
    }) as never);
    const result = await syncSrsWithServer();
    expect(result).toEqual({ status: 'synced', pushedCards: 1, pushedLogs: 1 });
    expect(useSrsStore.getState().cursor).toBe('2026-10-01T00:00:00.000Z');
    expect(useSrsStore.getState().serverStreak).toEqual({ current: 1, longest: 1 });
  });

  it('reports a failed sync without losing local reviews', async () => {
    useSrsStore.getState().recordReview({ characterKey: '木', category: 'kanji', grade: 3 });
    vi.mocked(apiClient.post).mockResolvedValue({ ok: false, error: { message: 'offline' } } as never);
    expect(await syncSrsWithServer()).toEqual({ status: 'failed', message: 'offline' });
    expect(useSrsStore.getState().snapshot.logs).toHaveLength(1);
  });
});
