'use client';

import React from 'react';
import type { SrsSettings } from '@manabu/core';

interface SrsSettingsPanelProps {
  settings: SrsSettings;
  onChange: (next: SrsSettings) => void;
}

const FIELDS: Array<{ key: keyof SrsSettings; label: string; hint: string }> = [
  { key: 'newCardsPerDay', label: 'New cards per day', hint: 'How many unseen cards enter your reviews each day' },
  { key: 'reviewsPerDay', label: 'Review cap per day', hint: 'Due reviews beyond this wait until tomorrow' },
  { key: 'dailyGoal', label: 'Daily goal', hint: 'Points: 1 per review, 10 per lesson' },
];

export function SrsSettingsPanel({ settings, onChange }: SrsSettingsPanelProps) {
  return (
    <section aria-label="Study settings" className="bg-surface-base/60 border border-border-hairline rounded-2xl p-4">
      <h3 className="text-sm font-bold text-white mb-3">Study settings</h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {FIELDS.map(({ key, label, hint }) => (
          <label key={key} className="flex flex-col gap-1 text-xs text-text-soft">
            <span className="font-semibold">{label}</span>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={settings[key]}
              onChange={(event) => {
                const value = event.target.valueAsNumber;
                if (Number.isFinite(value)) onChange({ ...settings, [key]: value });
              }}
              className="bg-background-canvas border border-border-hairline rounded-lg px-3 py-2 text-white font-mono"
            />
            <span className="text-[10px] text-text-muted">{hint}</span>
          </label>
        ))}
      </div>
    </section>
  );
}
