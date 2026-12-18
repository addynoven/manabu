import { describe, it, expect, vi, beforeEach } from 'vitest';

const deleteUserMock = vi.fn();
const signOutMock = vi.fn();
const apiDelete = vi.fn();

vi.mock('firebase/auth', () => ({ deleteUser: (...args: unknown[]) => deleteUserMock(...args) }));
vi.mock('../../../core/api/firebase', () => ({ firebaseAuth: { currentUser: { uid: 'u1' } } }));
vi.mock('../../../core/api/httpClient', () => ({ apiClient: { delete: (...args: unknown[]) => apiDelete(...args) } }));
vi.mock('../services/auth.service', () => ({ authService: { signOut: () => signOutMock() } }));
vi.mock('../../notifications/services/notifications.service', () => ({ cancelAllReminders: vi.fn().mockResolvedValue(undefined) }));

import { deleteAccount } from '../services/accountDeletion';

describe('deleteAccount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('keeps the login when the server refuses', async () => {
    apiDelete.mockResolvedValue({ ok: false, error: { message: 'boom' } });
    expect(await deleteAccount()).toEqual({ status: 'server_failed', message: 'boom' });
    expect(deleteUserMock).not.toHaveBeenCalled();
    expect(signOutMock).not.toHaveBeenCalled();
  });

  it('deletes server data, firebase user, then signs out', async () => {
    apiDelete.mockResolvedValue({ ok: true, data: {} });
    deleteUserMock.mockResolvedValue(undefined);
    expect(await deleteAccount()).toEqual({ status: 'deleted' });
    expect(signOutMock).toHaveBeenCalled();
  });

  it('reports reauth when firebase needs a recent login', async () => {
    apiDelete.mockResolvedValue({ ok: true, data: {} });
    deleteUserMock.mockRejectedValue({ code: 'auth/requires-recent-login' });
    expect(await deleteAccount()).toEqual({ status: 'reauth_required' });
    expect(signOutMock).toHaveBeenCalled();
  });
});
