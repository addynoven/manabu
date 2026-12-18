'use client';

import React, { useEffect, useState } from 'react';
import { dayKeyOf } from '@manabu/core';
import { useAuth } from '@/features/auth';
import { DAILY_GAME_REVIEW_CAP, DAILY_GAME_XP_CAP, type GameId } from '../../../engine/gameRewards';
import { loadHighScores, loadLedger } from '../../../repositories/gameLedgerStore';

export interface PickerGame {
  id: GameId;
  label: string;
  hint: string;
}

/** Order is the recommended order: the Daily Gauntlet first, then the games that quiz your own cards. */
export const PICKER_GAMES: readonly PickerGame[] = [
  { id: 'daily', label: 'Daily Gauntlet', hint: 'Same ten questions all day' },
  { id: 'survival', label: 'Bushido Survival', hint: 'Time attack on your cards' },
  { id: 'kanjiDuel', label: 'Kanji Duel', hint: 'Best of 1000 HP' },
  { id: 'catch', label: 'Kana Catch', hint: 'Catch the right glyph' },
  { id: 'karuta', label: 'Karuta', hint: 'Slap the matching card' },
  { id: 'shiritori', label: 'Shiritori', hint: 'Word chain vs a bot' },
  { id: 'wordle', label: 'Wordle', hint: 'Guess the three-kana word' },
];

interface ArcadeGamePickerProps {
  onPick: (game: GameId) => void;
}

export function ArcadeGamePicker({ onPick }: ArcadeGamePickerProps) {
  const { user } = useAuth();
  const [scores, setScores] = useState<Partial<Record<GameId, number>>>({});
  const [today, setToday] = useState({ reviews: 0, xp: 0, gauntletClaimed: false });

  useEffect(() => {
    setScores(loadHighScores());
    const now = new Date();
    const ledger = loadLedger(user?.uid ?? null, dayKeyOf(now, -now.getTimezoneOffset()));
    setToday({ reviews: ledger.reviews, xp: ledger.xp, gauntletClaimed: ledger.gauntletClaimed });
  }, [user?.uid]);

  return (
    <section aria-label="Quick play" className="w-full bg-surface-base border border-border-hairline rounded-xl p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="text-sm font-bold text-text-primary">Quick play</h2>
        <p className="font-mono text-[11px] text-text-muted">
          Today: {today.reviews}/{DAILY_GAME_REVIEW_CAP} card reviews • {today.xp}/{DAILY_GAME_XP_CAP} XP
        </p>
      </div>
      <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {PICKER_GAMES.map(game => (
          <li key={game.id}>
            <button
              type="button"
              onClick={() => onPick(game.id)}
              className="w-full text-left bg-background-deep border border-border-subtle rounded-lg px-3 py-2 hover:border-primary-container transition"
            >
              <span className="block text-sm font-semibold text-text-primary">{game.label}</span>
              <span className="block text-[11px] text-text-muted">
                {game.id === 'daily' && today.gauntletClaimed ? 'XP claimed today' : game.hint}
              </span>
              <span className="block font-mono text-[11px] text-accent-gold mt-1">Best {scores[game.id] ?? 0}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
