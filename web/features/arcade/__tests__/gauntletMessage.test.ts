import { describe, expect, test } from 'bun:test';
import { gauntletResultMessage } from '../engine/gauntletMessage';

describe('gauntletResultMessage', () => {
  test('never promises XP or review write-back to guests', () => {
    const message = gauntletResultMessage({ isSubmitting: false, xpEarned: 40, isSignedIn: false });
    expect(message).not.toContain('+40');
    expect(message).toContain('Sign in');
  });

  test('reports earned XP for signed-in learners', () => {
    expect(gauntletResultMessage({ isSubmitting: false, xpEarned: 40, isSignedIn: true })).toContain('+40 XP earned');
  });

  test('explains a zero grant when signed in', () => {
    expect(gauntletResultMessage({ isSubmitting: false, xpEarned: 0, isSignedIn: true })).toContain('already claimed');
  });
});
