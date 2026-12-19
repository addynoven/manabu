'use client';

import React from 'react';

export function DuelsScreen() {
  return (
    <div className="p-8 max-w-5xl mx-auto text-text-primary space-y-6">
      <h1 className="font-display text-3xl font-semibold tracking-tight">PvP Matchmaking Duels</h1>
      <p className="text-zinc-400 text-sm">
        Real-time multi-round Japanese speed duels with live state kept in Valkey and synced by HTTP polling.
      </p>
    </div>
  );
}
