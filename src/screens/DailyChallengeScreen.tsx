import React, { useMemo, useState } from 'react';
import { ArrowLeft, CalendarCheck, Coins, Flame, Gift, Play, Sparkles } from 'lucide-react';
import { GAME_CONFIG } from '../game/config';
import { generateDailyChallenge } from '../game/levels';
import { useGame } from '../store/gameStore';
import { getLocalDateKey } from '../utils/date';
import { formatInt } from '../utils/format';

export const DailyChallengeScreen: React.FC = () => {
  const { state, setScreen, startDailyChallenge, claimDailyReward, openStarChest } = useGame();
  const todayKey = getLocalDateKey();
  const dailyConfig = useMemo(
    () => generateDailyChallenge(todayKey, state.settings.gridSize),
    [state.settings.gridSize, todayKey]
  );

  const alreadyClaimedToday = state.daily.lastRewardClaimDateKey === todayKey;
  const completedToday = state.daily.completedDailyDates.includes(todayKey);
  const chestReady = state.chestStars >= GAME_CONFIG.chestRequiredStars;
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleClaim = () => {
    const res = claimDailyReward();
    if (res.claimed) {
      setFeedback(`Claimed +${res.amount} coins for your daily streak!`);
    }
  };

  const handleChest = () => {
    const res = openStarChest();
    if (res.opened) {
      setFeedback(`Star Chest opened: +${res.amount} coins!`);
    }
  };

  return (
    <main className="h-dvh w-screen overflow-y-auto bg-[radial-gradient(ellipse_at_top,#261F58_0%,#0B1124_75%)] text-slate-100 flex flex-col">
      <header className="w-full max-w-2xl mx-auto px-4 pt-safe py-3 flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setScreen('home')}
          aria-label="Back to Home"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#172347] hover:bg-[#203060] border border-indigo-400/25 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display font-extrabold text-xl text-white">Daily Hub</h1>
        <div className="flex items-center gap-1.5 font-mono-num text-sm font-bold text-amber-300">
          <Coins className="w-4 h-4 text-amber-400" />
          {formatInt(state.coins)}
        </div>
      </header>

      <div className="flex-1 w-full max-w-2xl mx-auto px-4 pb-6 flex flex-col gap-4">
        {feedback && (
          <div className="rounded-2xl bg-emerald-500/20 border border-emerald-400/40 px-4 py-2.5 text-sm font-bold text-emerald-200 text-center">
            {feedback}
          </div>
        )}

        {/* Today's Seeded Challenge Card */}
        <section className="rounded-3xl bg-[#152044] border border-violet-400/30 p-5 shadow-xl">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-violet-300">{todayKey} · Shared Seed</div>
              <h2 className="font-display font-extrabold text-2xl text-white mt-0.5">
                {dailyConfig.objective.label}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {dailyConfig.moveLimit} moves · Everyone worldwide gets this exact board today.
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-6 h-6 text-violet-300" />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 pt-3 border-t border-indigo-400/15 text-xs">
            <span className="text-slate-300 font-semibold">
              Daily Best: <strong className="font-mono-num text-amber-300">{formatInt(state.daily.dailyBestScore)}</strong>
            </span>
            <span className={`font-bold ${completedToday ? 'text-emerald-300' : 'text-amber-300'}`}>
              {completedToday ? 'Completed Today (+120c earned)' : 'Reward: +120 Coins'}
            </span>
          </div>

          <button
            type="button"
            onClick={startDailyChallenge}
            className="mt-4 w-full min-h-[52px] rounded-2xl bg-gradient-to-b from-violet-400 to-indigo-600 hover:brightness-110 text-white font-display font-extrabold text-lg shadow-[0_5px_0_#3730A3] active:translate-y-[2px] transition flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{completedToday ? 'Replay Daily Challenge' : 'Play Daily Challenge'}</span>
          </button>
        </section>

        {/* 7-Day Login Streak Card */}
        <section className="rounded-3xl bg-[#131E3E] border border-indigo-400/25 p-5 shadow-xl">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-400" />
              <h2 className="font-display font-bold text-lg text-white">7-Day Login Streak</h2>
            </div>
            <span className="font-mono-num text-xs font-bold text-amber-300">
              Day {state.daily.streakCount}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {GAME_CONFIG.dailyStreakRewards.map((amt, idx) => {
              const dayNum = idx + 1;
              const activeDay = ((Math.max(1, state.daily.streakCount) - 1) % 7) + 1;
              const isCollected =
                alreadyClaimedToday
                  ? dayNum <= activeDay
                  : dayNum <= state.daily.streakCount % 7;

              return (
                <div
                  key={dayNum}
                  className={`rounded-xl py-2 px-1 text-center border ${
                    isCollected
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-[#18254B] border-indigo-400/20 text-slate-300'
                  }`}
                >
                  <div className="text-[10px] font-bold">D{dayNum}</div>
                  <div className="font-mono-num text-xs font-extrabold text-amber-300 mt-0.5">
                    {amt}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={alreadyClaimedToday}
            onClick={handleClaim}
            className={`mt-4 w-full min-h-[48px] rounded-2xl font-display font-bold text-base transition ${
              alreadyClaimedToday
                ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-[0_4px_0_#B45309] active:translate-y-[2px]'
            }`}
          >
            {alreadyClaimedToday ? 'Today’s Streak Reward Claimed' : 'Claim Daily Login Reward'}
          </button>
        </section>

        {/* Star Chest Card */}
        <section className="rounded-3xl bg-[#131E3E] border border-indigo-400/25 p-5 shadow-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <Gift className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <div className="font-display font-bold text-base text-white flex items-center gap-1.5">
                Star Chest <Sparkles className="w-4 h-4 text-amber-300" />
              </div>
              <div className="text-xs text-slate-300 font-mono-num">
                {state.chestStars}/{GAME_CONFIG.chestRequiredStars} stars · Reward: +{GAME_CONFIG.chestCoinReward}c
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!chestReady}
            onClick={handleChest}
            className={`min-h-[46px] rounded-2xl px-4 font-bold text-sm transition ${
              chestReady
                ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-[0_4px_0_#047857]'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            Open
          </button>
        </section>
      </div>
    </main>
  );
};
