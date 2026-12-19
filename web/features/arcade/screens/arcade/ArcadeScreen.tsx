'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { StitchHeader } from '@/features/shell';
import { AuthGate } from '@/features/auth';
import { BattleLobbyModalWeb } from '../../components/BattleLobbyModalWeb';
import { ShiritoriArenaWeb } from '../../components/ShiritoriArenaWeb';
import { KarutaBattleWeb } from '../../components/KarutaBattleWeb';
import { KanjiDuelWeb } from '../../components/KanjiDuelWeb';
import { KanjiDuelLiveWeb } from '../../components/KanjiDuelLiveWeb';
import { KarutaLiveWeb } from '../../components/KarutaLiveWeb';
import { JapaneseWordleWeb } from '../../components/JapaneseWordleWeb';
import { KanaSnakeWeb } from '../../components/KanaSnakeWeb';
import { KanaCatchWeb } from '../../components/KanaCatchWeb';
import { BushidoSurvivalWeb } from '../../components/BushidoSurvivalWeb';
import { DailyGauntletWeb } from '../../components/DailyGauntletWeb';
import { DuelGameType } from '@/features/duels';
import { ArcadeHeaderRibbon, ArcadeGameCatalog, ArcadeGamePicker } from './components';

type ActiveGame =
  | null
  | 'shiritori'
  | 'karuta'
  | 'kanjiDuel'
  | 'wordle'
  | 'rain'
  | 'snake'
  | 'catch'
  | 'survival'
  | 'match'
  | 'daily';

function ArcadeContent() {
  const searchParams = useSearchParams();

  const [activeGame, setActiveGame] = useState<ActiveGame>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'battles' | 'survival' | 'classics'>('all');

  const [lobbyModalGame, setLobbyModalGame] = useState<DuelGameType | null>(null);
  const [liveMatchId, setLiveMatchId] = useState<string | null>(null);
  const [isBotFallback, setIsBotFallback] = useState(false);

  const [rainHigh, setRainHigh] = useState(0);
  const [snakeHigh, setSnakeHigh] = useState(0);
  const [catchHigh, setCatchHigh] = useState(0);
  const [survivalHigh, setSurvivalHigh] = useState(0);

  useEffect(() => {
    try {
      setRainHigh(Number(localStorage.getItem('manabu_arcade_rain_high') || 0));
      setSnakeHigh(Number(localStorage.getItem('manabu_arcade_snake_high') || 0));
      setCatchHigh(Number(localStorage.getItem('manabu_arcade_catch_high') || 0));
      setSurvivalHigh(Number(localStorage.getItem('manabu_arcade_survival_high') || 0));
    } catch {}

    const duelId = searchParams.get('duelId');
    const gameParam = searchParams.get('game') as DuelGameType;
    if (duelId && gameParam) {
      setLiveMatchId(duelId);
      setActiveGame(gameParam);
    }
  }, [searchParams]);

  const leaveGame = () => {
    setActiveGame(null);
    setLiveMatchId(null);
    setIsBotFallback(false);
  };

  const handleOpenLobby = (game: DuelGameType) => {
    setLobbyModalGame(game);
  };

  const handleStartBotFallback = (game: DuelGameType) => {
    setLobbyModalGame(null);
    setLiveMatchId(null);
    setIsBotFallback(true);
    setActiveGame(game);
  };

  const handleStartSoloFromLobby = (game: DuelGameType) => {
    setLobbyModalGame(null);
    setLiveMatchId(null);
    setIsBotFallback(false);
    setActiveGame(game);
  };

  const handleStartLiveDuelFromLobby = (game: DuelGameType, matchId: string) => {
    setLobbyModalGame(null);
    setIsBotFallback(false);
    setLiveMatchId(matchId);
    setActiveGame(game);
  };

  return (
    <AuthGate>
      <div className="bg-background-canvas text-text-primary min-h-screen flex flex-col font-body-md antialiased selection:bg-primary-container selection:text-white">
        <StitchHeader />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
          {isBotFallback && activeGame && (
            <div
              role="status"
              className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold text-center"
            >
              No opponent was online, so you are playing against a bot. Nothing here counts as a live match.
            </div>
          )}

          {activeGame === 'shiritori' && (
            <ShiritoriArenaWeb
              isMultiplayer={!!liveMatchId}
              matchId={liveMatchId || undefined}
              onExit={() => {
                setActiveGame(null);
                setLiveMatchId(null);
                setIsBotFallback(false);
              }}
              onRematch={() => {
                setActiveGame(null);
                setLiveMatchId(null);
                handleOpenLobby('shiritori');
              }}
            />
          )}

          {activeGame === 'karuta' && liveMatchId && (
            <KarutaLiveWeb
              matchId={liveMatchId}
              onExit={leaveGame}
              onRematch={() => {
                leaveGame();
                handleOpenLobby('karuta');
              }}
            />
          )}

          {activeGame === 'kanjiDuel' && liveMatchId && (
            <KanjiDuelLiveWeb
              matchId={liveMatchId}
              onExit={leaveGame}
              onRematch={() => {
                leaveGame();
                handleOpenLobby('kanjiDuel');
              }}
            />
          )}

          {activeGame === 'karuta' && !liveMatchId && (
            <KarutaBattleWeb
              onExit={() => {
                setActiveGame(null);
                setLiveMatchId(null);
                setIsBotFallback(false);
              }}
            />
          )}

          {activeGame === 'kanjiDuel' && !liveMatchId && (
            <KanjiDuelWeb
              onExit={() => {
                setActiveGame(null);
                setLiveMatchId(null);
                setIsBotFallback(false);
              }}
            />
          )}

          {activeGame === 'wordle' && <JapaneseWordleWeb onExit={() => setActiveGame(null)} />}
          {activeGame === 'snake' && <KanaSnakeWeb onExit={() => setActiveGame(null)} />}
          {activeGame === 'catch' && <KanaCatchWeb onExit={() => setActiveGame(null)} />}
          {activeGame === 'survival' && <BushidoSurvivalWeb onExit={() => setActiveGame(null)} />}
          {activeGame === 'daily' && <DailyGauntletWeb onExit={() => setActiveGame(null)} />}

          {activeGame === null && (
            <div className="space-y-6">
              <ArcadeHeaderRibbon
                rainHigh={rainHigh}
                snakeHigh={snakeHigh}
                catchHigh={catchHigh}
                survivalHigh={survivalHigh}
              />

              <ArcadeGamePicker
                onPick={game => {
                  setLiveMatchId(null);
                  setActiveGame(game as ActiveGame);
                }}
              />

              <ArcadeGameCatalog
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                onOpenSolo={(game) => {
                  setLiveMatchId(null);
                  if (game === 'bushidoSurvival') setActiveGame('survival');
                  else if (game === 'kanaRain') setActiveGame('rain');
                  else if (game === 'kanaSnake') setActiveGame('snake');
                  else if (game === 'kanaCatch') setActiveGame('catch');
                  else setActiveGame(game as ActiveGame);
                }}
                onOpenLobby={handleOpenLobby}
              />
            </div>
          )}

          <BattleLobbyModalWeb
            isOpen={!!lobbyModalGame}
            game={lobbyModalGame}
            onClose={() => setLobbyModalGame(null)}
            onStartSolo={handleStartSoloFromLobby}
            onStartLiveDuel={handleStartLiveDuelFromLobby}
            onStartBotFallback={handleStartBotFallback}
          />
        </main>
      </div>
    </AuthGate>
  );
}

export function ArcadeScreen() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-text-primary">Loading Arcade...</div>}>
      <ArcadeContent />
    </Suspense>
  );
}
