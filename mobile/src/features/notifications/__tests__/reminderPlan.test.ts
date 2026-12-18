import { describe, it, expect } from 'vitest';
import { clampReminderTime, planReviewsDueReminder, reviewsDueMessage } from '../services/reminderPlan';
import type { CharacterMastery } from '../../progress/models/progress.model';

const now = new Date('2026-01-10T10:00:00Z');

function item(overrides: Partial<CharacterMastery>): CharacterMastery {
  return { total: 3, correct: 2, srsStage: 'apprentice-1', ...overrides } as CharacterMastery;
}

describe('planReviewsDueReminder', () => {
  it('returns null with no scheduled items', () => {
    expect(planReviewsDueReminder({}, now)).toBeNull();
  });

  it('fires soon when items are already due', () => {
    const plan = planReviewsDueReminder(
      { a: item({ nextReviewAt: '2026-01-10T09:00:00Z' }), b: item({ nextReviewAt: '2026-01-11T09:00:00Z' }) },
      now,
    );
    expect(plan?.dueCount).toBe(1);
    expect(plan!.fireAt.getTime()).toBeGreaterThan(now.getTime());
  });

  it('waits for the earliest upcoming item', () => {
    const plan = planReviewsDueReminder(
      { a: item({ nextReviewAt: '2026-01-12T00:00:00Z' }), b: item({ nextReviewAt: '2026-01-11T00:00:00Z' }) },
      now,
    );
    expect(plan?.fireAt.toISOString()).toBe('2026-01-11T00:00:00.000Z');
  });

  it('ignores burned items', () => {
    const plan = planReviewsDueReminder(
      { a: item({ srsStage: 'burned', nextReviewAt: '2026-01-12T00:00:00Z' }) },
      now,
    );
    expect(plan).toBeNull();
  });
});

describe('reminder helpers', () => {
  it('clamps invalid times', () => {
    expect(clampReminderTime(99, -4)).toEqual({ hour: 23, minute: 0 });
    expect(clampReminderTime(NaN, 30)).toEqual({ hour: 0, minute: 30 });
  });

  it('pluralises the message', () => {
    expect(reviewsDueMessage(1).body).toContain('1 review is');
    expect(reviewsDueMessage(5).body).toContain('5 reviews are');
  });
});
