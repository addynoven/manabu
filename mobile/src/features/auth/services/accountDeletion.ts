import { deleteUser } from 'firebase/auth';
import { apiClient } from '../../../core/api/httpClient';
import { firebaseAuth } from '../../../core/api/firebase';
import { authService } from './auth.service';
import { cancelAllReminders } from '../../notifications/services/notifications.service';

export type AccountDeletionResult =
  | { status: 'deleted' }
  | { status: 'server_failed'; message: string }
  /** Server data is gone but Firebase wants a fresh sign-in before removing the login itself. */
  | { status: 'reauth_required' };

/**
 * Permanently deletes the account: server data first (so a failure leaves the login intact and
 * retryable), then the Firebase user, then local data.
 */
export async function deleteAccount(): Promise<AccountDeletionResult> {
  const serverResult = await apiClient.delete('/api/v1/account');
  if (!serverResult.ok) {
    return { status: 'server_failed', message: serverResult.error.message };
  }

  await cancelAllReminders().catch(() => {});

  const firebaseUser = firebaseAuth.currentUser;
  let needsReauth = false;
  if (firebaseUser) {
    try {
      await deleteUser(firebaseUser);
    } catch (error) {
      needsReauth = (error as { code?: string }).code === 'auth/requires-recent-login';
    }
  }

  await authService.signOut();
  return needsReauth ? { status: 'reauth_required' } : { status: 'deleted' };
}
