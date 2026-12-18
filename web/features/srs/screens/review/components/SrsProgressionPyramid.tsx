'use client';

import React from 'react';

interface SrsProgressionPyramidProps {
  apprenticeCount: number;
  guruCount: number;
  masterCount: number;
  enlightenedCount: number;
  burnedCount: number;
}

export function SrsProgressionPyramid({
  apprenticeCount,
  guruCount,
  masterCount,
  enlightenedCount,
  burnedCount,
}: SrsProgressionPyramidProps) {
  const tiers = [
    { name: 'Apprentice', count: apprenticeCount, bar: 'bg-primary-container/60' },
    { name: 'Guru', count: guruCount, bar: 'bg-accent-gold/70' },
    { name: 'Master', count: masterCount, bar: 'bg-info/70' },
    { name: 'Enlightened', count: enlightenedCount, bar: 'bg-success/70' },
    { name: 'Burned', count: burnedCount, bar: 'bg-text-muted' },
  ];
  const total = tiers.reduce((sum, tier) => sum + tier.count, 0);

  return (
    <section aria-label="Cards by memory stage" className="space-y-4">
      <div className="flex h-1.5 overflow-hidden rounded-full bg-surface-elevated" aria-hidden="true">
        {tiers.map((tier) => (
          <span
            key={tier.name}
            className={`${tier.bar} transition-[width] duration-[240ms]`}
            style={{ width: total ? `${(tier.count / total) * 100}%` : '0%' }}
          />
        ))}
      </div>
      <dl className="grid grid-cols-3 gap-y-5 sm:grid-cols-5 sm:divide-x sm:divide-border-hairline">
        {tiers.map((tier) => (
          <div key={tier.name} className="sm:px-4 sm:first:pl-0">
            <dt className="flex items-center gap-2 text-xs text-text-muted">
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${tier.bar}`} />
              {tier.name}
            </dt>
            <dd className="font-display mt-1 text-3xl font-semibold text-text-primary">{tier.count}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
