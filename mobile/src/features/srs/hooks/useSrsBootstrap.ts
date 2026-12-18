import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { useProgressStore } from '../../progress/store/useProgressStore';
import { useSrsStore } from '../store/useSrsStore';
import { syncSrsWithServer } from '../services/srsSync.service';
import { applyCardsToMastery } from '../services/applyCardsToMastery';

/** Runs the one-time stage-to-FSRS migration, then syncs while signed in (on sign-in and each time the app returns to the foreground). */
export function useSrsBootstrap(): void {
  const uid = useAuthStore(state => state.currentUser?.uid ?? null);

  useEffect(() => {
    const migrated = useSrsStore.getState().migrateStageState(useProgressStore.getState().mastery);
    if (migrated) applyCardsToMastery(useSrsStore.getState().snapshot.cards);
  }, []);

  useEffect(() => {
    if (!uid) return;
    const sync = async () => {
      const result = await syncSrsWithServer();
      if (result.status === 'synced') applyCardsToMastery(useSrsStore.getState().snapshot.cards);
    };
    void sync();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void sync();
    });
    return () => subscription.remove();
  }, [uid]);
}
