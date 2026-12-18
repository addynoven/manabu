'use client';

import React from 'react';
import { Icon } from '@/core/components/Icon';

interface ArcadeHeaderRibbonProps {
  rainHigh: number;
  snakeHigh: number;
  catchHigh: number;
  survivalHigh: number;
}

export function ArcadeHeaderRibbon({
  rainHigh,
  snakeHigh,
  catchHigh,
  survivalHigh,
}: ArcadeHeaderRibbonProps) {
  return (
    <section className="w-full bg-surface-base border border-border-hairline rounded-xl p-6 relative overflow-hidden shadow-sm">
      <div className="absolute -right-16 -top-16 w-80 h-80 bg-primary-container/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute right-4 bottom-0 text-[120px] font-bold text-border-hairline/25 select-none leading-none pointer-events-none font-mono">
        闘
      </div>

      <div className="relative z-10 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Icon name="sports_esports" className="text-primary-container text-[20px]" />
            <span className="font-mono text-[11px] text-text-secondary tracking-widest uppercase font-bold">
              MANABU ARCADE • LINGUISTIC BATTLE STATIONS
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-text-muted font-mono">
            <Icon name="schedule" className="text-sm" />
            <span>Games play your due cards</span>
          </div>
        </div>

        <div className="max-w-3xl">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-text-primary tracking-tight flex items-center gap-3">
            <span>The Dojo Arcade &amp; Linguistic Colosseum</span>
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Arcade rounds draw words from your due and weak cards. A miss sends the card back to review as Again, a clean answer on a due card counts as Good, and each card counts once a day (30 game reviews a day at most).
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 mt-2 border-t border-border-subtle">
          <div className="bg-background-deep border border-border-subtle rounded-lg px-3.5 py-2.5 flex items-center gap-3">
            <div className="p-2 rounded bg-surface-muted text-info">
              <Icon name="check_circle" className="text-[20px]" />
            </div>
            <div>
              <div className="text-[11px] text-text-muted uppercase font-semibold">Rain High</div>
              <div className="text-sm font-bold text-text-primary font-mono">{rainHigh} pts</div>
            </div>
          </div>
          <div className="bg-background-deep border border-border-subtle rounded-lg px-3.5 py-2.5 flex items-center gap-3">
            <div className="p-2 rounded bg-accent-gold-subtle text-accent-gold border border-accent-gold/20">
              <Icon name="local_fire_department" className="text-[20px]" />
            </div>
            <div>
              <div className="text-[11px] text-text-muted uppercase font-semibold">Snake High</div>
              <div className="text-sm font-bold text-accent-gold font-mono">{snakeHigh} pts</div>
            </div>
          </div>
          <div className="bg-background-deep border border-border-subtle rounded-lg px-3.5 py-2.5 flex items-center gap-3">
            <div className="p-2 rounded bg-surface-muted text-primary-fixed-dim">
              <Icon name="bolt" className="text-[20px]" />
            </div>
            <div>
              <div className="text-[11px] text-text-muted uppercase font-semibold">Catch High</div>
              <div className="text-sm font-bold text-text-primary font-mono">{catchHigh} pts</div>
            </div>
          </div>
          <div className="bg-background-deep border border-border-subtle rounded-lg px-3.5 py-2.5 flex items-center gap-3">
            <div className="p-2 rounded bg-surface-muted text-secondary">
              <Icon name="military_tech" className="text-[20px]" />
            </div>
            <div>
              <div className="text-[11px] text-text-muted uppercase font-semibold">Survival High</div>
              <div className="text-sm font-bold text-secondary font-mono">{survivalHigh} pts</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
