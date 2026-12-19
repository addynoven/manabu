'use client';

import React, { useEffect, useState } from 'react';
import { duelClient, DuelGameType } from '@/features/duels';
import { Zap, Layers, MessageSquare, Swords, Bot, UserPlus, RefreshCw, X, Shield } from 'lucide-react';
import type { ApiResponse } from '@/core/api/httpClient';
import { useQuickMatch } from '../hooks/useQuickMatch';
import { buildDuelDeck, BOT_FALLBACK_SECONDS } from '../engine/duelDeck';

interface BattleLobbyModalProps {
  isOpen: boolean;
  game: DuelGameType | null;
  onClose: () => void;
  onStartSolo: (game: DuelGameType) => void;
  onStartLiveDuel: (game: DuelGameType, matchId: string) => void;
  onStartBotFallback: (game: DuelGameType) => void;
}

export function BattleLobbyModalWeb({
  isOpen,
  game,
  onClose,
  onStartSolo,
  onStartLiveDuel,
  onStartBotFallback,
}: BattleLobbyModalProps) {
  const [tab, setTab] = useState<'pvp' | 'solo'>('pvp');
  const [directCode, setDirectCode] = useState('');
  const [isSubmittingCode, setIsSubmittingCode] = useState(false);
  const [challengeError, setChallengeError] = useState('');

  const {
    isSearching,
    searchElapsed,
    errorMessage: matchmakingError,
    start: handleStartQuickMatch,
    stop: stopMatchmaking,
  } = useQuickMatch({
    game,
    onMatched: onStartLiveDuel,
    onBotFallback: onStartBotFallback,
  });
  useEffect(() => {
    if (!isOpen) stopMatchmaking();
  }, [isOpen, stopMatchmaking]);

  const errorMsg = challengeError || matchmakingError;
  const setErrorMsg = setChallengeError;

  const handleChallengeByCode = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!game || isSubmittingCode) return;
    const rawCode: string = directCode;
    const clean: string = rawCode.trim().replace(/[\s-]/g, '').toUpperCase();
    if (clean.length !== 8) {
      setErrorMsg('Friend code must be 8 characters (e.g. K7MQ-2XRD)');
      return;
    }

    setIsSubmittingCode(true);
    setErrorMsg('');

    const res = (await duelClient.createDuel(clean, game, buildDuelDeck(game))) as ApiResponse<{ id?: string }>;
    setIsSubmittingCode(false);

    if (res.ok && res.data?.id) {
      onStartLiveDuel(game, res.data.id);
    } else {
      setErrorMsg(res.error?.message || 'Failed to challenge friend. Check code.');
    }
  };

  if (!isOpen || !game) return null;

  const gameTitles: Record<
    DuelGameType,
    { title: string; subtitle: string; icon: React.ComponentType<{ size?: number; className?: string }>; color: string }
  > = {
    shiritori: {
      title: 'しりとり • Shiritori Arena',
      subtitle: 'Authentic Japanese Word-Chain Duel',
      icon: MessageSquare,
      color: 'text-primary',
    },
    karuta: {
      title: '競技かるた • Competitive Karuta',
      subtitle: 'Tatami Mat Reaction Slap Battle',
      icon: Layers,
      color: 'text-amber-400',
    },
    kanjiDuel: {
      title: '漢字決闘 • Kanji Duel',
      subtitle: '1000 HP Speed Strike Combat',
      icon: Zap,
      color: 'text-purple-400',
    },
  };

  const currentInfo = gameTitles[game];
  const IconComp = currentInfo.icon;

  return (
    <div className="fixed inset-0 bg-background-deep/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-surface-base border border-border-hairline rounded-xl max-w-lg w-full p-6 md:p-8 space-y-6 relative overflow-hidden shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-text-secondary hover:text-white p-2 rounded-xl bg-surface-muted/60 transition"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-surface-muted flex items-center justify-center text-2xl shadow-inner">
            <IconComp size={24} className={currentInfo.color} />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">{currentInfo.title}</h2>
            <p className="text-xs text-text-secondary">{currentInfo.subtitle}</p>
          </div>
        </div>

        <div className="flex bg-background-deep p-1.5 rounded-2xl border border-border-hairline">
          <button
            onClick={() => setTab('pvp')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              tab === 'pvp'
                ? 'bg-primary-container text-white shadow-md shadow-red-950/40'
                : 'text-text-secondary hover:text-white'
            }`}
          >
            <Swords size={14} /> ⚔️ Live PvP Duel
          </button>
          <button
            onClick={() => setTab('solo')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              tab === 'solo'
                ? 'bg-primary-container text-white shadow-md shadow-red-950/40'
                : 'text-text-secondary hover:text-white'
            }`}
          >
            <Bot size={14} /> 🤖 Solo vs AI Bot
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-primary text-xs font-bold">
            {errorMsg}
          </div>
        )}

        {tab === 'pvp' ? (
          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-gradient-to-b from-neutral-950 to-neutral-900 border border-border-hairline space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Zap size={14} /> Instant Online Matchmaking
                </span>
                {isSearching && (
                  <span className="text-xs font-mono text-text-secondary">{searchElapsed}s elapsed</span>
                )}
              </div>
              <p className="text-xs text-text-secondary">
                Looks for another online learner. If nobody joins within {BOT_FALLBACK_SECONDS} seconds, you will play against a bot instead.
              </p>

              {isSearching ? (
                <div className="flex items-center gap-3 pt-2">
                  <div className="flex-1 py-3 px-4 rounded-xl bg-surface-base border border-border-hairline flex items-center justify-center gap-3 text-xs font-bold text-text-soft">
                    <RefreshCw size={14} className="animate-spin text-amber-400" />
                    Searching for opponent...
                  </div>
                  <button
                    onClick={stopMatchmaking}
                    className="py-3 px-5 rounded-xl bg-surface-muted hover:bg-border-hairline text-xs font-bold text-text-soft transition"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleStartQuickMatch}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-xs font-black text-black transition shadow-lg shadow-amber-950/40 flex items-center justify-center gap-2"
                >
                  <Swords size={16} /> Find Match
                </button>
              )}
            </div>

            <div className="p-5 rounded-2xl bg-background-deep border border-border-hairline space-y-3">
              <span className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-1.5">
                <UserPlus size={14} /> Challenge by Friend Code
              </span>
              <p className="text-xs text-text-secondary">
                Duel anyone on Android, iOS, or Web by entering their 8-character code.
              </p>

              <form onSubmit={handleChallengeByCode} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={directCode}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDirectCode(e.target.value)}
                  placeholder="e.g. K7MQ-2XRD"
                  maxLength={10}
                  className="flex-1 bg-surface-base border border-border-hairline rounded-xl px-4 py-2.5 text-xs font-mono text-white placeholder-neutral-600 uppercase focus:outline-none focus:border-red-500"
                />
                <button
                  type="submit"
                  disabled={isSubmittingCode || !directCode.trim()}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-xs font-bold text-white transition flex items-center gap-1.5"
                >
                  {isSubmittingCode ? 'Connecting...' : 'Send Duel'}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-background-deep border border-border-hairline space-y-3">
              <span className="text-xs font-bold text-text-soft uppercase tracking-wider flex items-center gap-1.5">
                <Bot size={14} className="text-success" /> Offline Practice Arena
              </span>
              <p className="text-xs text-text-secondary">
                Practice against authentic AI bots with adaptive reaction delays, custom mistake chances, and full TTS recitation.
              </p>

              <button
                onClick={() => onStartSolo(game)}
                className="w-full py-3.5 px-4 rounded-xl bg-success hover:bg-success text-xs font-black text-white transition shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-2"
              >
                <Bot size={16} /> Start Solo Game vs Bot
              </button>
            </div>
          </div>
        )}

        <div className="text-[11px] text-text-muted text-center flex items-center justify-center gap-1.5">
          <Shield size={12} /> Live matches sync over HTTP polling
        </div>
      </div>
    </div>
  );
}
