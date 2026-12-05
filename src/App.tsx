import React, { useCallback, useRef, useState } from 'react';
import {
  Crosshair,
  Heart,
  MapPin,
  RotateCcw,
  Shield,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ArenaCanvas, type SoldierSummary } from './components/ArenaCanvas';
import {
  CAMO_OPTIONS,
  MAP_THEMES,
  MAX_HP,
  POINTS_PER_HIT,
  SURVIVAL_BONUS,
  type CamoId,
  type MapThemeId,
} from './game/shootersEngine';

type GamePhase = 'START' | 'PLAYING' | 'GAME_OVER';
type EndReason = 'eliminated' | 'last_standing' | null;

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('START');
  const [playerNameInput, setPlayerNameInput] = useState('');
  const [activePlayerName, setActivePlayerName] = useState('');
  const [selectedCamo, setSelectedCamo] = useState<CamoId>('forest');
  const [selectedMap, setSelectedMap] = useState<MapThemeId>('jungle');
  const [nameError, setNameError] = useState<string | null>(null);

  const [matchId, setMatchId] = useState(1);
  const [soldiers, setSoldiers] = useState<SoldierSummary[]>([]);
  const [endReason, setEndReason] = useState<EndReason>(null);
  const [muted, setMuted] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);

  const handleStartGame = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = playerNameInput.trim();
    if (!trimmed) {
      setNameError('Please enter your soldier name before starting.');
      nameInputRef.current?.focus();
      return;
    }
    setNameError(null);
    setActivePlayerName(trimmed);
    setEndReason(null);
    setMatchId((id) => id + 1);
    setPhase('PLAYING');
  };

  const handlePlayAgain = () => {
    setEndReason(null);
    setMatchId((id) => id + 1);
    setPhase('PLAYING');
  };

  const handleBackToSetup = () => {
    setPhase('START');
    setEndReason(null);
    window.setTimeout(() => nameInputRef.current?.focus(), 20);
  };

  const handleSoldiersSync = useCallback((summaries: SoldierSummary[]) => {
    setSoldiers(summaries);
  }, []);

  const handleMatchEnd = useCallback(
    (finalSummaries: SoldierSummary[], reason: 'eliminated' | 'last_standing') => {
      setSoldiers(finalSummaries);
      setEndReason(reason);
      setPhase('GAME_OVER');
    },
    []
  );

  const playerSoldier = soldiers.find((s) => s.isPlayer) ?? null;
  const aliveCount = soldiers.filter((s) => s.alive).length;

  // Rank all 4 soldiers by Total Points (hits + survival bonus), then survivor status
  const rankedSoldiers = [...soldiers].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    return b.hitsLanded - a.hitsLanded;
  });

  const overallWinner = rankedSoldiers[0] ?? null;
  const activeMapInfo =
    MAP_THEMES.find((m) => m.id === selectedMap) ?? MAP_THEMES[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#111614] text-slate-100">
      {/* Top Bar */}
      <header className="w-full border-b border-slate-800 bg-[#161D1A]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            Shooters
          </span>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {phase !== 'START' && (
              <button
                type="button"
                onClick={handlePlayAgain}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400"
              >
                <RotateCcw className="w-4 h-4" />
                <span>New Match</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col justify-center">
        {phase === 'START' && (
          <section
            aria-label="Match setup"
            className="max-w-2xl mx-auto w-full bg-[#19211E] border border-slate-800 rounded-2xl shadow-lg p-6 sm:p-10"
          >
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
              Shooters
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed">
              Four uniformed soldiers compete in a free-for-all arena. Use trees, boulders, and sandbags for cover, score +{POINTS_PER_HIT} points per hit, and earn a +{SURVIVAL_BONUS} Survival Bonus as the last soldier standing.
            </p>

            <form onSubmit={handleStartGame} className="mt-7 space-y-6">
              {/* 1. Soldier Name */}
              <div>
                <label
                  htmlFor="soldier-name-input"
                  className="block text-sm font-semibold text-slate-200 mb-2"
                >
                  Soldier Name
                </label>
                <input
                  ref={nameInputRef}
                  id="soldier-name-input"
                  type="text"
                  maxLength={18}
                  value={playerNameInput}
                  onChange={(e) => {
                    setPlayerNameInput(e.target.value);
                    if (nameError) setNameError(null);
                  }}
                  autoFocus
                  placeholder="Enter your name (e.g., Alex)"
                  className="w-full h-12 px-4 rounded-xl bg-[#111614] border border-slate-700 text-white placeholder:text-slate-500 text-base focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/20"
                />
                {nameError && (
                  <p className="mt-2 text-xs font-medium text-rose-400" role="alert">
                    {nameError}
                  </p>
                )}
              </div>

              {/* 2. Uniform Camo Colour */}
              <div>
                <span className="block text-sm font-semibold text-slate-200 mb-2.5">
                  Uniform Colour
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {CAMO_OPTIONS.map((camo) => {
                    const isSelected = selectedCamo === camo.id;
                    return (
                      <button
                        key={camo.id}
                        type="button"
                        onClick={() => setSelectedCamo(camo.id)}
                        aria-pressed={isSelected}
                        className={`px-3 py-2.5 rounded-xl border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400 ${
                          isSelected
                            ? 'border-lime-400 bg-lime-500/10 text-white'
                            : 'border-slate-700/90 bg-[#131917] hover:border-slate-600 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-4 h-4 rounded-sm border border-black/30 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${camo.jacket} 55%, ${camo.camoSpot} 55%)`,
                            }}
                            aria-hidden="true"
                          />
                          <span className="text-xs font-semibold truncate">
                            {camo.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Map Theme */}
              <div>
                <span className="block text-sm font-semibold text-slate-200 mb-2.5">
                  Map Theme
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {MAP_THEMES.map((theme) => {
                    const isSelected = selectedMap === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setSelectedMap(theme.id)}
                        aria-pressed={isSelected}
                        className={`p-3 rounded-xl border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400 ${
                          isSelected
                            ? 'border-lime-400 bg-lime-500/10 text-white'
                            : 'border-slate-700/90 bg-[#131917] hover:border-slate-600 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-4 h-4 rounded-full border border-white/20 shrink-0"
                            style={{ backgroundColor: theme.ground }}
                            aria-hidden="true"
                          />
                          <span className="text-sm font-semibold truncate">
                            {theme.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-snug">
                          {theme.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-12 px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-lime-500 hover:bg-lime-400 active:translate-y-px text-slate-950 font-semibold text-sm transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400"
              >
                <Crosshair className="w-4 h-4" />
                <span>Start Game</span>
              </button>
            </form>
          </section>
        )}

        {(phase === 'PLAYING' || phase === 'GAME_OVER') && (
          <div className="space-y-4">
            {/* Primary Player HUD: Name, Score, Remaining Lives (3 hearts), Alive Count */}
            <section
              aria-label="Player status HUD"
              className="bg-[#19211E] border border-slate-800 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: playerSoldier?.trimColor ?? '#A3E635' }}
                    aria-hidden="true"
                  />
                  <span className="text-slate-400">Soldier:</span>
                  <strong className="text-white font-semibold">
                    {activePlayerName}
                  </strong>
                </div>

                <span aria-hidden="true" className="text-slate-700 hidden sm:inline">
                  ·
                </span>

                <div>
                  <span className="text-slate-400">Score: </span>
                  <strong className="font-mono tabular-nums text-lg text-amber-300">
                    {playerSoldier?.score ?? 0}
                  </strong>
                </div>

                <span aria-hidden="true" className="text-slate-700 hidden sm:inline">
                  ·
                </span>

                <div
                  className="flex items-center gap-2"
                  aria-label={`Remaining Lives: ${playerSoldier?.hp ?? MAX_HP} of ${MAX_HP}`}
                >
                  <span className="text-slate-400">Lives:</span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: MAX_HP }).map((_, idx) => {
                      const alive = idx < (playerSoldier?.hp ?? MAX_HP);
                      return (
                        <Heart
                          key={idx}
                          className={`w-4 h-4 transition-colors ${
                            alive
                              ? 'text-rose-500 fill-rose-500'
                              : 'text-slate-600 fill-slate-800'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <span className="font-mono tabular-nums text-xs text-slate-300">
                    {playerSoldier?.hp ?? MAX_HP}/{MAX_HP}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-5 text-sm">
                <div className="flex items-center gap-1.5 text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{activeMapInfo.label}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-lime-400" />
                  <strong className="font-mono tabular-nums text-white">
                    {aliveCount}/{soldiers.length || 4}
                  </strong>
                  <span className="text-slate-400">Alive</span>
                </div>
              </div>
            </section>

            {/* Compact 4-Soldier Match Strip */}
            <section
              aria-label="All soldiers status"
              className="grid grid-cols-2 lg:grid-cols-4 gap-2.5"
            >
              {soldiers.map((soldier) => (
                <div
                  key={soldier.id}
                  className={`rounded-xl border px-3.5 py-2.5 transition-opacity ${
                    soldier.alive
                      ? 'bg-[#171E1B] border-slate-800'
                      : 'bg-[#131816] border-slate-800/50 opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: soldier.jacketColor }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-white truncate">
                        {soldier.name}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-bold text-amber-300 shrink-0">
                      {soldier.score} pts
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate">{soldier.uniformLabel}</span>
                    <span className={soldier.alive ? 'text-slate-300' : 'text-rose-400 font-semibold'}>
                      {soldier.alive ? `${soldier.hp} ♥` : 'OUT'}
                    </span>
                  </div>
                </div>
              ))}
            </section>

            {/* Arena Battlefield Canvas */}
            <ArenaCanvas
              playerName={activePlayerName}
              playerCamo={selectedCamo}
              mapTheme={selectedMap}
              matchId={matchId}
              muted={muted}
              active={phase === 'PLAYING'}
              onSoldiersSync={handleSoldiersSync}
              onMatchEnd={handleMatchEnd}
            />

            {/* Final Leaderboard on Game Over */}
            {phase === 'GAME_OVER' && (
              <section
                aria-label="Final Leaderboard"
                className="bg-[#19211E] border border-slate-700 rounded-2xl shadow-xl p-6 sm:p-8"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
                  <div>
                    <p className="text-xs font-medium text-slate-400">
                      {endReason === 'last_standing'
                        ? `${activePlayerName} is the last soldier standing (+${SURVIVAL_BONUS} Survival Bonus)`
                        : `${activePlayerName} was eliminated (3 hits)`}
                    </p>
                    <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
                      <Trophy className="w-6 h-6 text-amber-400 shrink-0" />
                      <span>
                        Winner: {overallWinner?.name ?? activePlayerName} ({overallWinner?.score ?? 0} pts)
                      </span>
                    </h1>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={handleBackToSetup}
                      className="h-11 px-4 rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-slate-200 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400"
                    >
                      Change Setup
                    </button>
                    <button
                      type="button"
                      onClick={handlePlayAgain}
                      className="h-11 px-6 inline-flex items-center gap-2 rounded-xl bg-lime-500 hover:bg-lime-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Play Again</span>
                    </button>
                  </div>
                </div>

                {/* Final Leaderboard Table */}
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="text-xs text-slate-400 border-b border-slate-800">
                        <th className="pb-2.5 font-medium">Rank</th>
                        <th className="pb-2.5 font-medium">Soldier</th>
                        <th className="pb-2.5 font-medium">Status</th>
                        <th className="pb-2.5 font-medium text-right">Hit Pts</th>
                        <th className="pb-2.5 font-medium text-right">Survival</th>
                        <th className="pb-2.5 font-medium text-right">Total Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {rankedSoldiers.map((soldier, idx) => {
                        const isWinner = idx === 0;
                        return (
                          <tr
                            key={soldier.id}
                            className={isWinner ? 'bg-amber-500/5' : undefined}
                          >
                            <td className="py-3 font-mono tabular-nums text-slate-300 font-semibold">
                              #{idx + 1}
                            </td>
                            <td className="py-3 font-semibold text-white">
                              <span className="inline-flex items-center gap-2">
                                <span
                                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                                  style={{ backgroundColor: soldier.jacketColor }}
                                  aria-hidden="true"
                                />
                                <span>{soldier.name}</span>
                                {isWinner && (
                                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300">
                                    <Shield className="w-3.5 h-3.5" />
                                    <span>Winner</span>
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="py-3 text-xs">
                              <span
                                className={
                                  soldier.alive
                                    ? 'text-lime-400 font-medium'
                                    : 'text-rose-400'
                                }
                              >
                                {soldier.alive ? 'Survived' : 'Eliminated'}
                              </span>
                            </td>
                            <td className="py-3 font-mono tabular-nums text-right text-slate-300">
                              {soldier.hitScore}
                            </td>
                            <td className="py-3 font-mono tabular-nums text-right text-slate-300">
                              {soldier.survivalBonus > 0
                                ? `+${soldier.survivalBonus}`
                                : '0'}
                            </td>
                            <td className="py-3 font-mono tabular-nums text-right font-bold text-amber-300">
                              {soldier.score}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {phase === 'PLAYING' && (
              <p className="text-center text-xs text-slate-400">
                Move: WASD or Arrow keys · Aim: Mouse · Shoot: Left-click or Spacebar · Trees, boulders, and sandbags block bullets
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
