'use client';

import React from 'react';
import { DuelGameType } from '@/features/duels/repositories/duelClient';
import { Swords, Bot, Zap, Gamepad2, Flame } from 'lucide-react';

interface ArcadeGameCatalogProps {
  activeTab: 'all' | 'battles' | 'survival' | 'classics';
  onSelectTab: (tab: 'all' | 'battles' | 'survival' | 'classics') => void;
  onOpenSolo: (game: DuelGameType | string) => void;
  onOpenLobby: (game: DuelGameType) => void;
}

export function ArcadeGameCatalog({
  activeTab,
  onSelectTab,
  onOpenSolo,
  onOpenLobby,
}: ArcadeGameCatalogProps) {
  return (
    <div className="space-y-6">
      <div className="flex gap-2 border-b border-border-hairline pb-3">
        <button
          onClick={() => onSelectTab('all')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'all'
              ? 'bg-primary-container text-text-primary'
              : 'text-text-secondary hover:text-white bg-surface-base border border-border-hairline'
          }`}
        >
          All Games (9)
        </button>
        <button
          onClick={() => onSelectTab('battles')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            activeTab === 'battles'
              ? 'bg-primary-container text-text-primary'
              : 'text-text-secondary hover:text-white bg-surface-base border border-border-hairline'
          }`}
        >
          <Swords size={13} /> Battles (3)
        </button>
        <button
          onClick={() => onSelectTab('survival')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            activeTab === 'survival'
              ? 'bg-primary-container text-text-primary'
              : 'text-text-secondary hover:text-white bg-surface-base border border-border-hairline'
          }`}
        >
          <Zap size={13} /> Survival (2)
        </button>
        <button
          onClick={() => onSelectTab('classics')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            activeTab === 'classics'
              ? 'bg-primary-container text-text-primary'
              : 'text-text-secondary hover:text-white bg-surface-base border border-border-hairline'
          }`}
        >
          <Gamepad2 size={13} /> Classics (4)
        </button>
      </div>

      {/* 1. Live PvP Battles */}
      {(activeTab === 'all' || activeTab === 'battles') && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-soft">
            <Swords size={14} className="text-primary" /> 対戦バトル • Battle Arena (Solo vs AI &amp; Live PvP)
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-6 rounded-xl bg-surface-base/60 border border-border-hairline flex flex-col justify-between space-y-4 hover:border-border-hairline transition">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-text-primary">しりとり • Shiritori Arena</h3>
                <p className="text-xs text-text-secondary">
                  Authentic Japanese word-chain duel! 15s turn timer, dictionary verification, &apos;ん&apos; loss rule, and TTS recitation.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => onOpenSolo('shiritori')}
                  className="flex-1 py-2 rounded-xl bg-surface-muted hover:bg-border-hairline text-xs font-bold text-text-primary transition flex items-center justify-center gap-1"
                >
                  <Bot size={13} /> Solo
                </button>
                <button
                  onClick={() => onOpenLobby('shiritori')}
                  className="flex-1 py-2 rounded-xl bg-primary-container hover:bg-primary-hover text-xs font-bold text-text-primary transition flex items-center justify-center gap-1 shadow-soft shadow-red-950/40"
                >
                  <Swords size={13} /> Live PvP
                </button>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-surface-base/60 border border-border-hairline flex flex-col justify-between space-y-4 hover:border-border-hairline transition">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-text-primary">競技かるた • Competitive Karuta</h3>
                <p className="text-xs text-text-secondary">
                  Tatami mat reaction slap battle! Yomite reader recites poems or vocabulary. Slap the matching card before your opponent.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => onOpenSolo('karuta')}
                  className="flex-1 py-2 rounded-xl bg-surface-muted hover:bg-border-hairline text-xs font-bold text-text-primary transition flex items-center justify-center gap-1"
                >
                  <Bot size={13} /> Solo
                </button>
                <button
                  onClick={() => onOpenLobby('karuta')}
                  className="flex-1 py-2 rounded-xl bg-primary-container hover:bg-primary-hover text-xs font-bold text-text-primary transition flex items-center justify-center gap-1 shadow-soft shadow-red-950/40"
                >
                  <Swords size={13} /> Live PvP
                </button>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-surface-base/60 border border-border-hairline flex flex-col justify-between space-y-4 hover:border-border-hairline transition">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-text-primary">漢字決闘 • Kanji Duel</h3>
                <p className="text-xs text-text-secondary">
                  1000 HP speed strike combat across Onyomi, Kunyomi, and radicals! Correct answers strike your opponent.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => onOpenSolo('kanjiDuel')}
                  className="flex-1 py-2 rounded-xl bg-surface-muted hover:bg-border-hairline text-xs font-bold text-text-primary transition flex items-center justify-center gap-1"
                >
                  <Bot size={13} /> Solo
                </button>
                <button
                  onClick={() => onOpenLobby('kanjiDuel')}
                  className="flex-1 py-2 rounded-xl bg-primary-container hover:bg-primary-hover text-xs font-bold text-text-primary transition flex items-center justify-center gap-1 shadow-soft shadow-red-950/40"
                >
                  <Swords size={13} /> Live PvP
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. High-Speed Survival Drills */}
      {(activeTab === 'all' || activeTab === 'survival') && (
        <div className="space-y-4 pt-4 border-t border-border-hairline">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <Zap size={14} /> サバイバル • High-Speed Survival Drills
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-6 rounded-xl bg-surface-base/60 border border-border-hairline flex flex-col justify-between space-y-4 hover:border-border-hairline transition">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-text-primary">武士サバイバル • Bushido Survival</h3>
                <p className="text-xs text-text-secondary">
                  3-life sudden death reaction blitz! Answer JLPT N5–N1 grammar and vocabulary before the 5-second katana timer runs out.
                </p>
              </div>

              <button
                onClick={() => onOpenSolo('bushidoSurvival')}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs transition shadow-soft shadow-amber-950/40 flex items-center justify-center gap-2"
              >
                <Flame size={14} />
                <span>Launch Survival Challenge</span>
              </button>
            </div>

            <div className="p-6 rounded-xl bg-surface-base/60 border border-border-hairline flex flex-col justify-between space-y-4 hover:border-border-hairline transition">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-text-primary">仮面雨 • Kana Rain Strike</h3>
                <p className="text-xs text-text-secondary">
                  Falling kana matrix! Type the romaji translation before hiragana and katakana glyphs land on the bottom threshold.
                </p>
              </div>

              <button
                onClick={() => onOpenSolo('kanaRain')}
                className="w-full py-2.5 rounded-xl bg-surface-muted hover:bg-border-hairline text-text-primary font-bold text-xs transition border border-border-hairline flex items-center justify-center gap-2"
              >
                <Zap size={14} className="text-cyan-400" />
                <span>Launch Kana Rain</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Classic Arcade Mini-Games */}
      {(activeTab === 'all' || activeTab === 'classics') && (
        <div className="space-y-4 pt-4 border-t border-border-hairline">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-400">
            <Gamepad2 size={14} /> レトロゲーム • Classic Arcade Mini-Games
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-6 rounded-xl bg-surface-base/60 border border-border-hairline flex flex-col justify-between space-y-4 hover:border-border-hairline transition">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-text-primary">蛇言葉 • Kana Snake Blitz</h3>
                <p className="text-xs text-text-secondary">
                  Guide the arcade snake to eat correct phonetic kana food pellets while avoiding incorrect distractor blocks.
                </p>
              </div>

              <button
                onClick={() => onOpenSolo('kanaSnake')}
                className="w-full py-2.5 rounded-xl bg-surface-muted hover:bg-border-hairline text-text-primary font-bold text-xs transition border border-border-hairline flex items-center justify-center gap-2"
              >
                <Gamepad2 size={14} className="text-emerald-400" />
                <span>Play Kana Snake</span>
              </button>
            </div>

            <div className="p-6 rounded-xl bg-surface-base/60 border border-border-hairline flex flex-col justify-between space-y-4 hover:border-border-hairline transition">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-text-primary">言葉パズル • Japanese Wordle</h3>
                <p className="text-xs text-text-secondary">
                  5-letter Japanese word puzzle! Guess the target JLPT vocabulary word in 6 tries with color-coded feedback.
                </p>
              </div>

              <button
                onClick={() => onOpenSolo('wordle')}
                className="w-full py-2.5 rounded-xl bg-surface-muted hover:bg-border-hairline text-text-primary font-bold text-xs transition border border-border-hairline flex items-center justify-center gap-2"
              >
                <Gamepad2 size={14} className="text-amber-400" />
                <span>Play Wordle</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
