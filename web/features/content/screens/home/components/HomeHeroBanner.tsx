'use client';

import React from 'react';
import { Compass } from 'lucide-react';

interface HomeHeroBannerProps {
  completedCount: number;
  totalCount?: number;
}

export function HomeHeroBanner({ completedCount, totalCount = 450 }: HomeHeroBannerProps) {
  return (
    <div className="bg-surface-base border border-border-hairline rounded-xl p-6 md:p-8 relative overflow-hidden shadow-2xl">
      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-secondary font-mono">Dojo Learning Path</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-text-primary tracking-tight flex items-center gap-3 font-serif">
            <span>学習ロードマップ</span>
            <span className="text-text-secondary font-sans font-medium text-2xl">Dojo Curriculum</span>
          </h1>
          <p className="text-sm text-text-secondary max-w-xl">
            Master Japanese across 30 comprehensive study units with 450 structured interactive lessons, authentic pronunciation, vocabulary, and checkpoint revision gates.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="bg-background-deep border border-border-hairline rounded-xl px-5 py-3 text-center shadow-lg">
            <span className="text-[10px] text-text-secondary uppercase font-mono block">Lessons Cleared</span>
            <span className="text-2xl font-bold font-mono text-success">
              {completedCount} <span className="text-text-muted text-sm">/ {totalCount}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
