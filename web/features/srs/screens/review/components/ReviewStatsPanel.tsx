import React from 'react';
import Link from 'next/link';
import type { DailyGoalProgress, ForecastDay, SrsStats, StreakSummary } from '@manabu/core';

interface ReviewStatsPanelProps {
  stats: SrsStats;
  streak: StreakSummary;
  goal: DailyGoalProgress;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function forecastLabel({ day, offset }: ForecastDay): string {
  if (offset === 0) return 'Today';
  return WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()];
}

function Figure({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="bg-surface-base px-4 py-4">
      <dt className="text-xs font-medium uppercase tracking-[0.14em] text-text-muted">{label}</dt>
      <dd className="mt-1 font-display text-3xl font-semibold tabular-nums text-text-primary">{value}</dd>
      <p className="mt-1 text-xs text-text-secondary">{hint}</p>
    </div>
  );
}

function EmptyDeck() {
  return (
    <section aria-labelledby="stats-heading" className="rounded-lg border border-dashed border-border-strong px-6 py-10 text-center">
      <h2 id="stats-heading" className="font-display text-xl font-semibold text-text-primary">Your deck is empty</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-text-secondary">
        Finish a lesson and its words become review cards. Your due counts, streak and forecast will appear here.
      </p>
      <Link href="/" className="press mt-5 inline-flex h-11 items-center rounded-md bg-primary-container px-5 text-sm font-medium text-on-primary-container hover:bg-primary-hover">
        Start a lesson
      </Link>
    </section>
  );
}

function GoalBar({ goal }: { goal: DailyGoalProgress }) {
  const done = Math.min(goal.done, goal.goal);
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-text-primary">Daily goal</span>
        <span className="tabular-nums text-text-secondary">{done} / {goal.goal}{goal.reached ? ' · done for today' : ''}</span>
      </div>
      <div
        role="progressbar"
        aria-label="Daily goal progress"
        aria-valuemin={0}
        aria-valuemax={goal.goal}
        aria-valuenow={done}
        className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted"
      >
        <div className="h-full rounded-full bg-primary-container" style={{ width: `${(done / goal.goal) * 100}%` }} />
      </div>
    </div>
  );
}

function Forecast({ days }: { days: readonly ForecastDay[] }) {
  const peak = Math.max(...days.map((entry) => entry.due), 1);
  const empty = days.every((entry) => entry.due === 0);
  return (
    <div>
      <h3 className="text-sm font-medium text-text-primary">Next 7 days</h3>
      {empty ? (
        <p className="mt-2 text-sm text-text-secondary">Nothing scheduled this week. Reviews you finish today will show up here.</p>
      ) : (
        <ol className="mt-3 grid grid-cols-7 gap-2">
          {days.map((entry) => (
            <li key={entry.day} aria-label={`${forecastLabel(entry)}: ${entry.due} due`} className="flex flex-col items-center gap-1.5">
              <span className="text-xs tabular-nums text-text-secondary">{entry.due}</span>
              <div className="flex h-24 w-full items-end rounded-sm bg-surface-muted/60">
                <div className="w-full rounded-sm bg-accent-gold" style={{ height: `${(entry.due / peak) * 100}%` }} />
              </div>
              <span className="text-xs text-text-muted">{forecastLabel(entry)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function DeckMix({ stats }: { stats: SrsStats }) {
  const parts = [
    { label: 'New', count: stats.phases.new, bar: 'bg-info' },
    { label: 'Learning', count: stats.phases.learning, bar: 'bg-accent-gold' },
    { label: 'Review', count: stats.phases.review, bar: 'bg-success' },
  ];
  return (
    <div>
      <h3 className="text-sm font-medium text-text-primary">Your {stats.totalCards} cards</h3>
      <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
        {parts.map((part) => (
          <div key={part.label} className={part.bar} style={{ width: `${(part.count / stats.totalCards) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-text-secondary">
        {parts.map((part) => (
          <li key={part.label} className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${part.bar}`} aria-hidden="true" />
            {part.label} <span className="tabular-nums text-text-primary">{part.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ReviewStatsPanel({ stats, streak, goal }: ReviewStatsPanelProps) {
  if (stats.totalCards === 0) return <EmptyDeck />;
  const retention = stats.retention;
  return (
    <section aria-labelledby="stats-heading" className="space-y-6">
      <h2 id="stats-heading" className="sr-only">Your progress</h2>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border-hairline bg-border-hairline md:grid-cols-4">
        <Figure label="Due now" value={String(stats.dueNow)} hint="learning and review cards" />
        <Figure label="Due today" value={String(stats.dueToday)} hint="including anything overdue" />
        <Figure
          label="Retention"
          value={retention ? `${Math.round(retention.rate * 100)}%` : '–'}
          hint={retention ? `${retention.sampleSize} recalls, last 30 days` : 'shows after you review a known card'}
        />
        <Figure label="Streak" value={`${streak.current}`} hint={streak.current === 1 ? 'day' : `days · best ${streak.longest}`} />
      </dl>
      <GoalBar goal={goal} />
      <div className="grid gap-8 md:grid-cols-2">
        <Forecast days={stats.forecast} />
        <DeckMix stats={stats} />
      </div>
    </section>
  );
}
