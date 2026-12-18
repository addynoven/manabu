'use client';

import React from 'react';
import { Gem } from 'lucide-react';
import { Users, Flame } from 'lucide-react';

export interface FriendUser {
  uid: string;
  displayName: string;
  avatarEmoji: string;
  beltRank: string;
  level: number;
  currentStreak: number;
  weeklyXp: number;
  lastActiveDate: string | null;
}

interface SapphireLeagueBoardProps {
  loading: boolean;
  weeklyBoard: FriendUser[];
  currentWeekId: string;
  profileUid?: string;
}

export function SapphireLeagueBoard({
  loading,
  weeklyBoard,
  currentWeekId,
  profileUid,
}: SapphireLeagueBoardProps) {
  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-950/60 via-indigo-950/40 to-neutral-900 border border-blue-500/30 rounded-2xl p-5 shadow-lift">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-soft shadow-blue-500/20 text-text-primary font-semibold text-xl">
              <Gem size={22} aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-text-secondary">Tier V • Sapphire League (Cohort #42)</span>
              </div>
              <h3 className="text-lg font-semibold text-text-primary mt-1">Study Circle Weekly Standings</h3>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="bg-surface-base/80 px-3 py-1.5 rounded-xl border border-border-hairline text-text-soft flex items-center gap-1.5">
              <span className="text-emerald-400 font-bold">Top 3:</span>
              <span>Promote to Diamond </span>
            </div>
            <div className="bg-surface-base/80 px-3 py-1.5 rounded-xl border border-border-hairline text-text-secondary flex items-center gap-1.5">
              <span className="text-rose-400 font-bold">Bottom 3:</span>
              <span>Relegate</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-text-secondary px-2">
        <span>Weekly Standings • Resets Sunday 23:59 UTC</span>
        <span className="font-mono text-text-muted">{currentWeekId}</span>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-text-muted">Loading cohort standings...</div>
      ) : weeklyBoard.length === 0 ? (
        <div className="p-12 text-center bg-surface-base/40 border border-border-hairline rounded-xl space-y-2">
          <Users size={28} className="mx-auto text-text-faint" />
          <p className="text-xs text-text-secondary font-bold">No cohort activity yet this week.</p>
          <p className="text-xs text-text-muted">Practice vocabulary or duels to earn XP for your study circle!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {weeklyBoard.map((item, idx) => {
            const isMe = item.uid === profileUid;
            const isPromotion = idx < 3;
            const isRelegation = weeklyBoard.length >= 6 && idx >= weeklyBoard.length - 3;

            return (
              <div
                key={item.uid}
                className={`flex items-center justify-between p-4 rounded-2xl border transition ${
                  isMe
                    ? 'bg-gradient-to-r from-blue-950/40 to-neutral-900 border-blue-500/50 shadow-soft shadow-blue-950/30 ring-1 ring-blue-500/30'
                    : isPromotion
                    ? 'bg-emerald-950/15 border-emerald-500/30 hover:border-emerald-500/50'
                    : isRelegation
                    ? 'bg-rose-950/10 border-rose-500/20 hover:border-rose-500/40'
                    : 'bg-surface-base/60 border-border-hairline hover:border-border-hairline'
                }`}
              >
                <div className="flex items-center gap-4">
                  <span
                    className={`w-7 text-center font-semibold text-sm font-mono ${
                      idx === 0
                        ? 'text-amber-400'
                        : idx === 1
                        ? 'text-text-soft'
                        : idx === 2
                        ? 'text-amber-600'
                        : 'text-text-muted'
                    }`}
                  >
                    #{idx + 1}
                  </span>

                  <div className="w-10 h-10 rounded-xl bg-surface-muted flex items-center justify-center text-xl shadow-inner">
                    {item.avatarEmoji || '🥋'}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-text-primary">{item.displayName}</span>
                      {isMe && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-[10px] font-bold">
                          YOU
                        </span>
                      )}
                      {isPromotion && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[9px] font-semibold uppercase border border-emerald-500/20">
                          Promotion Zone
                        </span>
                      )}
                      {isRelegation && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 text-[9px] font-semibold uppercase border border-rose-500/20">
                          Relegation Zone
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-text-secondary mt-0.5">
                      <span className="capitalize">{item.beltRank} Belt</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-orange-400">
                        <Flame size={11} /> {item.currentStreak}d streak
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-base font-semibold text-amber-400 font-mono">
                    {item.weeklyXp.toLocaleString()} XP
                  </div>
                  <div className="text-[10px] text-text-muted uppercase tracking-widest font-semibold">
                    Weekly Effort
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
