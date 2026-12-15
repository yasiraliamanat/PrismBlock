import React from 'react';
import {
  Award,
  CalendarDays,
  Coins,
  Compass,
  Crown,
  Flame,
  Gift,
  Heart,
  Play,
  RotateCcw,
  Settings,
  Star,
} from 'lucide-react';
import { PrismMascot, PrismWordmark } from '../components/MascotLogo';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { GAME_CONFIG } from '../game/config';
import { useGame } from '../store/gameStore';
import { getLocalDateKey } from '../utils/date';
import { formatInt } from '../utils/format';

export const HomeScreen: React.FC = () => {
  const {
    state,
    totalStars,
    setScreen,
    setShowSettings,
    setShowTrophies,
    startClassicGame,
    resumeSavedSession,
    openStarChest,
  } = useGame();

  const todayKey = getLocalDateKey();
  const dailyDone = state.daily.completedDailyDates.includes(todayKey);
  const chestReady = state.chestStars >= GAME_CONFIG.chestRequiredStars;
  const chestPct = Math.min(
    100,
    Math.round((state.chestStars / GAME_CONFIG.chestRequiredStars) * 100)
  );
  const hasSavedClassic = state.activeSession?.mode === 'classic';

  return (
    <main className="h-dvh w-screen overflow-y-auto bg-[radial-gradient(ellipse_at_top,#1E2D5F_0%,#0B1124_70%)] text-slate-100 flex flex-col">
      {/* Top perimeter bar */}
      <header className="w-full max-w-5xl mx-auto px-4 pt-safe py-3 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 text-xs sm:text-sm font-bold">
          <div className="flex items-center gap-1.5">
            <Heart className="w-4 h-4 text-rose-400 fill-rose-400" />
            <span className="font-mono-num">
              {state.lives}/{GAME_CONFIG.maxLives}
            </span>
          </div>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <div className="flex items-center gap-1.5">
            <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
            <span className="font-mono-num">{formatInt(totalStars)}</span>
          </div>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <div className="flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono-num text-amber-300">{formatInt(state.coins)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => setShowTrophies(true)}
            aria-label="Medals and milestones"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#172347] hover:bg-[#203060] border border-indigo-400/25 flex items-center justify-center text-amber-300 transition active:scale-95"
          >
            <Award className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            aria-label="Open settings"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#172347] hover:bg-[#203060] border border-indigo-400/25 flex items-center justify-center text-slate-100 transition active:scale-95"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main focal stage */}
      <div className="flex-1 w-full max-w-5xl mx-auto px-4 pb-6 flex flex-col lg:grid lg:grid-cols-12 lg:items-center gap-5 lg:gap-10 justify-center">
        {/* Left/Top hero lockup & mascot */}
        <section className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left gap-4">
          <div className="animate-prism-bob">
            <PrismWordmark />
          </div>
          <p className="text-sm sm:text-base text-slate-300 max-w-md text-balance leading-relaxed">
            Snap jewel polyominoes onto the grid, clear rows and columns in cascading combos, and conquer 10,000 procedural puzzle stages.
          </p>

          {/* Daily victory streak & Star Chest card */}
          <div className="w-full max-w-md rounded-3xl bg-[#131E3E] border border-indigo-400/25 p-4 shadow-xl flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
                  <Flame className="w-5 h-5 text-amber-400" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-semibold text-slate-400">Daily Victory Streak</div>
                  <div className="font-display font-bold text-base text-white">
                    {state.daily.streakCount} {state.daily.streakCount === 1 ? 'Day' : 'Days'} ·{' '}
                    <span className={dailyDone ? 'text-emerald-300' : 'text-amber-300'}>
                      {dailyDone ? 'Today Cleared' : 'Today Ready'}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScreen('daily')}
                className="min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs px-3.5 shadow-[0_3px_0_#B45309] active:translate-y-[1px] transition whitespace-nowrap"
              >
                Daily Hub
              </button>
            </div>

            <div className="pt-2 border-t border-indigo-400/15 flex items-center justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-300">
                    <Gift className="w-3.5 h-3.5 text-emerald-400" />
                    Star Chest
                  </span>
                  <span className="font-mono-num font-bold text-amber-300">
                    {state.chestStars}/{GAME_CONFIG.chestRequiredStars}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400"
                    style={{ width: `${chestPct}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={!chestReady}
                onClick={() => openStarChest()}
                className={`min-h-[44px] rounded-xl px-3 text-xs font-bold transition whitespace-nowrap ${
                  chestReady
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-[0_3px_0_#047857]'
                    : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                }`}
              >
                {chestReady ? `Open +${GAME_CONFIG.chestCoinReward}c` : 'Locked'}
              </button>
            </div>
          </div>
        </section>

        {/* Right/Bottom primary mode CTA buttons */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto flex flex-col gap-3.5">
          {hasSavedClassic && (
            <button
              type="button"
              onClick={resumeSavedSession}
              className="w-full min-h-[56px] rounded-2xl bg-gradient-to-b from-sky-400 to-blue-600 hover:from-sky-300 hover:to-blue-500 text-white font-display font-extrabold text-lg px-5 py-3 shadow-[0_5px_0_#1D4ED8] active:translate-y-[2px] transition flex items-center justify-between"
            >
              <span className="flex items-center gap-2.5">
                <Play className="w-5 h-5 fill-current" />
                Resume Classic
              </span>
              <span className="font-mono-num text-sm text-sky-100">
                {formatInt(state.activeSession?.score ?? 0)} pts
              </span>
            </button>
          )}

          {/* Adventure CTA */}
          <button
            type="button"
            onClick={() => setScreen('map')}
            className="w-full min-h-[76px] rounded-3xl bg-gradient-to-b from-emerald-400 via-emerald-500 to-teal-600 hover:brightness-105 text-slate-950 px-6 py-4 shadow-[0_6px_0_#0F766E,0_14px_28px_rgba(16,185,129,0.28)] active:translate-y-[3px] transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5 text-left">
              <div className="w-12 h-12 rounded-2xl bg-white/25 flex items-center justify-center shrink-0">
                <Compass className="w-7 h-7 text-slate-950" />
              </div>
              <div>
                <div className="font-display font-extrabold text-2xl leading-none">Adventure</div>
                <div className="mt-1 text-xs font-bold text-emerald-950/85">
                  Level {state.highestUnlockedLevel} of {formatInt(GAME_CONFIG.totalAdventureLevels)}
                </div>
              </div>
            </div>
            <PrismMascot size={42} mood="excited" className="shrink-0" />
          </button>

          {/* Classic CTA */}
          <button
            type="button"
            data-start="true"
            onClick={() => startClassicGame(true)}
            className="w-full min-h-[76px] rounded-3xl bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 hover:brightness-105 text-slate-950 px-6 py-4 shadow-[0_6px_0_#B45309,0_14px_28px_rgba(245,158,11,0.28)] active:translate-y-[3px] transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5 text-left">
              <div className="w-12 h-12 rounded-2xl bg-white/30 flex items-center justify-center shrink-0">
                {hasSavedClassic ? (
                  <RotateCcw className="w-6 h-6 text-slate-950" />
                ) : (
                  <Crown className="w-7 h-7 text-slate-950" />
                )}
              </div>
              <div>
                <div className="font-display font-extrabold text-2xl leading-none">
                  {hasSavedClassic ? 'New Classic' : 'Classic'}
                </div>
                <div className="mt-1 text-xs font-bold text-amber-950/85">
                  Best: {formatInt(state.bestClassicScore)} · {state.settings.gridSize}×{state.settings.gridSize}
                </div>
              </div>
            </div>
            <Play className="w-6 h-6 fill-slate-950 text-slate-950 shrink-0" />
          </button>

          {/* Daily Challenge CTA */}
          <button
            type="button"
            onClick={() => setScreen('daily')}
            className="w-full min-h-[60px] rounded-2xl bg-[#18254B] hover:bg-[#1F2F5E] border border-indigo-400/30 text-white px-5 py-3 shadow-[0_4px_0_#0D142B] active:translate-y-[2px] transition flex items-center justify-between"
          >
            <span className="flex items-center gap-3 font-display font-bold text-lg">
              <CalendarDays className="w-5 h-5 text-violet-300" />
              Daily Challenge
            </span>
            <span className="text-xs font-semibold text-violet-200">{todayKey}</span>
          </button>

          <p className="text-center text-xs text-slate-400 pt-1">
            Drag or tap blocks to place · Enter or Space to start Classic
          </p>
        </section>
      </div>
    </main>
  );
};
