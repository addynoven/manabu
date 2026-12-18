import { describe, expect, test } from 'bun:test';
import { mergeSnapshots, type SyncRequest, type SyncResponse } from '@manabu/core';
import { MemorySrsStore } from '../repositories/srsLocalStore';
import {
  createCards, GUEST_NAMESPACE, loadSnapshot, migrateGuestToAccount, reviewCardNow, syncNamespace, type SrsContext,
} from '../services/srsService';

let counter = 0;
function device(store: MemorySrsStore, namespace: string, clock: { at: Date }): SrsContext {
  return { store, namespace, now: () => clock.at, offsetMinutes: 0, newId: () => `id${++counter}` };
}

/** In-memory stand-in for the server: merges pushes with the same core functions the route uses. */
function fakeServer() {
  let state = { cards: [] as SyncResponse['cards'], logs: [] as SyncRequest['logs'], days: [] as string[] };
  let tick = 0;
  return async (request: SyncRequest): Promise<SyncResponse> => {
    const merged = mergeSnapshots(
      { cards: state.cards, logs: state.logs, activityDays: state.days },
      { cards: request.cards, logs: request.logs, activityDays: request.activityDays },
    );
    state = { cards: merged.cards, logs: merged.logs, days: merged.activityDays };
    tick += 1;
    return { cards: merged.cards, activityDays: merged.activityDays, streak: { current: 0, longest: 0 }, serverTime: `t${tick}` };
  };
}

const seeds = [
  { cardId: 'vocab:a', cardType: 'vocab' as const },
  { cardId: 'vocab:b', cardType: 'vocab' as const },
];
const byId = <T extends { cardId: string }>(items: T[]) => [...items].sort((x, y) => x.cardId.localeCompare(y.cardId));

describe('guest local SRS', () => {
  test('a guest can create cards, review them and migrate to an account on sign-up', async () => {
    const store = new MemorySrsStore();
    const clock = { at: new Date('2026-03-10T09:00:00Z') };
    const guest = device(store, GUEST_NAMESPACE, clock);
    await createCards(guest, seeds);
    await reviewCardNow(guest, 'vocab:a', 3);

    expect(await migrateGuestToAccount(store, 'uid-1')).toBe(true);
    const account = await loadSnapshot(device(store, 'uid-1', clock));
    expect(account.cards).toHaveLength(2);
    expect(account.logs).toHaveLength(1);
    expect((await loadSnapshot(guest)).cards).toHaveLength(0);
  });
});

describe('two devices, offline then online', () => {
  test('reviews made offline on both devices all survive and the devices converge', async () => {
    const server = fakeServer();
    const clockA = { at: new Date('2026-03-10T09:00:00Z') };
    const clockB = { at: new Date('2026-03-10T09:00:00Z') };
    const a = device(new MemorySrsStore(), 'u', clockA);
    const b = device(new MemorySrsStore(), 'u', clockB);

    await createCards(a, seeds);
    await syncNamespace(a, server);
    await syncNamespace(b, server);

    clockA.at = new Date('2026-03-10T10:00:00Z');
    await reviewCardNow(a, 'vocab:a', 3);
    clockB.at = new Date('2026-03-10T11:00:00Z');
    await reviewCardNow(b, 'vocab:b', 4);
    await reviewCardNow(b, 'vocab:a', 2);

    await syncNamespace(a, server);
    await syncNamespace(b, server);
    await syncNamespace(a, server);

    const finalA = await loadSnapshot(a);
    const finalB = await loadSnapshot(b);
    expect(byId(finalA.cards)).toEqual(byId(finalB.cards));
    expect(finalA.cards.find((c) => c.cardId === 'vocab:a')?.updatedAt).toBe('2026-03-10T11:00:00.000Z');
    expect(finalA.cards.find((c) => c.cardId === 'vocab:b')?.card.reps).toBe(1);
  });
});
