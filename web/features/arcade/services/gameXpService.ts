import { fetchWithAuth } from '@/core/api/httpClient';
import type { UserProfile } from '@/features/auth';

export interface DailyResult {
  score: number;
  timeSeconds: number;
  accuracy: number;
}

/** Adds game XP to the profile through the same PUT every other XP source uses; the server still caps the gain. */
export async function postGameXp(input: {
  profile: UserProfile;
  xp: number;
  dailyResult?: DailyResult;
  now: Date;
}): Promise<boolean> {
  const { profile, xp, dailyResult, now } = input;
  const response = await fetchWithAuth('/api/v1/profile', {
    method: 'PUT',
    body: JSON.stringify({
      displayName: profile.displayName,
      avatarEmoji: profile.avatarEmoji,
      beltRank: profile.beltRank,
      level: profile.level,
      totalXp: profile.totalXp + xp,
      weeklyXp: profile.weeklyXp + xp,
      weekId: profile.weekId,
      currentStreak: profile.currentStreak,
      lastActiveDate: now.toISOString(),
      daily: dailyResult ? { date: now.toISOString().split('T')[0], ...dailyResult } : undefined,
    }),
  });
  return response.ok;
}
