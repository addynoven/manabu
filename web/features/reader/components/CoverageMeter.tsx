import React from 'react';
import type { CoverageResult } from '../models/reader.types';

export function CoverageMeter({ coverage }: { coverage: CoverageResult }) {
  const { percent, knownCount, totalCount } = coverage;
  return (
    <div className="rounded-xl border border-border-hairline bg-background-deep px-4 py-3" role="status">
      <p className="text-[10px] uppercase font-mono text-text-muted">Known-word coverage</p>
      <p className="text-2xl font-bold font-mono text-accent-gold">{percent}%</p>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-surface-muted" aria-hidden>
        <div className="h-full bg-accent-gold" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1 text-xs text-text-secondary">
        You know {knownCount} of {totalCount} words in this text.
      </p>
    </div>
  );
}
