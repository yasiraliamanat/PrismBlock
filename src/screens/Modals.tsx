import React, { useState } from 'react';
import {
  Award,
  Coins,
  Crown,
  Film,
  Grid,
  Home,
  Music,
  Play,
  RotateCcw,
  Star,
  Trash2,
  Vibrate,
  Volume2,
  X,
} from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { GAME_CONFIG } from '../game/config';
import { useGame } from '../store/gameStore';
import { formatInt } from '../utils/format';

export const PauseModal: React.FC = () => {
  const { isPaused, setIsPaused, state, toggleSetting, restartCurrentGame, exitToMenu } = useGame();
  if (!isPaused) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-[#152044] border border-indigo-400/30 p-6 shadow-2xl">
        <h2 id="pause-title" className="font-display font-extrabold text-2xl text-white text-center">
          Game Paused
        </h2>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => toggleSetting('soundEnabled')}
            className={`min-h-[52px] rounded-2xl border flex flex-col items-center justify-center text-xs font-bold ${
              state.settings.soundEnabled
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-slate-900/60 border-slate-700 text-slate-400'
            }`}
          >
            <Volume2 className="w-4 h-4 mb-1" />
            Sound
          </button>
          <button
            type="button"
            onClick={() => toggleSetting('musicEnabled')}
            className={`min-h-[52px] rounded-2xl border flex flex-col items-center justify-center text-xs font-bold ${
              state.settings.musicEnabled
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-slate-900/60 border-slate-700 text-slate-400'
            }`}
          >
            <Music className="w-4 h-4 mb-1" />
            Music
          </button>
          <button
            type="button"
            onClick={() => toggleSetting('vibrationEnabled')}
            className={`min-h-[52px] rounded-2xl border flex flex-col items-center justify-center text-xs font-bold ${
              state.settings.vibrationEnabled
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-slate-900/60 border-slate-700 text-slate-400'
            }`}
          >
            <Vibrate className="w-4 h-4 mb-1" />
            Haptics
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => setIsPaused(false)}
            className="w-full min-h-[50px] rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-extrabold text-base shadow-[0_4px_0_#047857] flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume
          </button>
          <button
            type="button"
            onClick={restartCurrentGame}
            className="w-full min-h-[48px] rounded-2xl bg-[#1D2D5E] hover:bg-[#253A78] text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Restart
          </button>
          <button
            type="button"
            onClick={() =>
              exitToMenu(state.activeSession?.mode === 'adventure' ? 'map' : 'home')
            }
            className="w-full min-h-[48px] rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 font-bold text-sm flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            Exit to Menu
          </button>
        </div>
      </div>
    </div>
  );
};

export const OutcomeModal: React.FC = () => {
  const {
    outcome,
    state,
    reviveWithCoins,
    requestRewardedAd,
    restartCurrentGame,
    nextAdventureLevel,
    exitToMenu,
  } = useGame();

  if (!outcome) return null;

  if (outcome.type === 'victory') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="victory-title"
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
      >
        <div className="w-full max-w-sm rounded-3xl bg-[#152044] border border-amber-400/40 p-6 shadow-2xl text-center">
          <div className="flex justify-center gap-2 mb-3">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-10 h-10 transition-transform duration-300 ${
                  s <= outcome.starsEarned
                    ? 'text-amber-300 fill-amber-300 scale-110 drop-shadow-[0_4px_10px_rgba(251,191,36,0.5)]'
                    : 'text-slate-700'
                }`}
              />
            ))}
          </div>

          <h2 id="victory-title" className="font-display font-extrabold text-3xl text-white">
            {outcome.mode === 'daily' ? 'Daily Cleared!' : `Level ${outcome.levelNumber} Clear!`}
          </h2>
          <p className="mt-1 text-xs text-emerald-300 font-semibold">{outcome.reason}</p>

          <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-[#0F1733] p-3 border border-indigo-400/20">
            <div>
              <div className="text-[11px] text-slate-400 font-semibold">Score</div>
              <div className="font-mono-num text-xl font-extrabold text-white">
                {formatInt(outcome.score)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-semibold">Reward</div>
              <div className="font-mono-num text-xl font-extrabold text-amber-300 flex items-center justify-center gap-1">
                <Coins className="w-4 h-4 text-amber-400" />+{outcome.coinsEarned}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            {outcome.mode === 'adventure' && (
              <button
                type="button"
                data-start="true"
                onClick={nextAdventureLevel}
                className="w-full min-h-[52px] rounded-2xl bg-gradient-to-b from-emerald-400 to-teal-600 text-slate-950 font-display font-extrabold text-lg shadow-[0_4px_0_#0F766E]"
              >
                Next Level
              </button>
            )}
            <button
              type="button"
              onClick={restartCurrentGame}
              className="w-full min-h-[48px] rounded-2xl bg-[#1D2D5E] hover:bg-[#253A78] text-white font-bold text-sm"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={() => exitToMenu(outcome.mode === 'adventure' ? 'map' : 'home')}
              className="w-full min-h-[46px] rounded-2xl bg-slate-800 text-slate-200 font-bold text-sm"
            >
              {outcome.mode === 'adventure' ? 'Adventure Map' : 'Home'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const canCoinRevive =
    !state.activeSession?.revivedOnce && state.coins >= GAME_CONFIG.reviveCoinCost;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-[#152044] border border-rose-400/35 p-6 shadow-2xl text-center">
        <h2 id="gameover-title" className="font-display font-extrabold text-3xl text-white">
          Game Over
        </h2>
        <p className="mt-1 text-xs text-rose-300 font-semibold">{outcome.reason}</p>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-[#0F1733] p-3 border border-indigo-400/20">
          <div>
            <div className="text-[11px] text-slate-400 font-semibold">Score</div>
            <div className="font-mono-num text-xl font-extrabold text-white">
              {formatInt(outcome.score)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-semibold flex items-center justify-center gap-1">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              Best
            </div>
            <div className="font-mono-num text-xl font-extrabold text-amber-300">
              {formatInt(outcome.bestScore)}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          {!state.activeSession?.revivedOnce && (
            <>
              <button
                type="button"
                disabled={!canCoinRevive}
                onClick={reviveWithCoins}
                className={`w-full min-h-[50px] rounded-2xl font-display font-extrabold text-base flex items-center justify-center gap-2 ${
                  canCoinRevive
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-[0_4px_0_#B45309]'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Coins className="w-4 h-4" />
                Revive ({GAME_CONFIG.reviveCoinCost}c)
              </button>
              <button
                type="button"
                onClick={() => void requestRewardedAd('revive')}
                className="w-full min-h-[46px] rounded-2xl bg-[#1D2D5E] hover:bg-[#253A78] border border-sky-400/30 text-sky-200 font-bold text-xs flex items-center justify-center gap-2"
              >
                <Film className="w-4 h-4" />
                Rewarded Ad Revive (Native Placeholder)
              </button>
            </>
          )}
          <button
            type="button"
            data-start="true"
            onClick={restartCurrentGame}
            className="w-full min-h-[50px] rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-extrabold text-base shadow-[0_4px_0_#047857]"
          >
            Try Again
          </button>
          <button
            type="button"
            onClick={() => exitToMenu(outcome.mode === 'adventure' ? 'map' : 'home')}
            className="w-full min-h-[46px] rounded-2xl bg-slate-800 text-slate-200 font-bold text-sm"
          >
            Home
          </button>
        </div>
      </div>
    </div>
  );
};

export const SettingsModal: React.FC = () => {
  const {
    showSettings,
    setShowSettings,
    state,
    toggleSetting,
    setGridSizeSetting,
    resetAllProgress,
    requestRewardedAd,
  } = useGame();
  const [confirmReset, setConfirmReset] = useState(false);

  if (!showSettings) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-[#152044] border border-indigo-400/30 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 id="settings-title" className="font-display font-extrabold text-2xl text-white">
            Settings
          </h2>
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              setShowSettings(false);
            }}
            aria-label="Close settings"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          {[
            { key: 'soundEnabled' as const, label: 'Sound Effects', Icon: Volume2 },
            { key: 'musicEnabled' as const, label: 'Ambient Music', Icon: Music },
            { key: 'vibrationEnabled' as const, label: 'Vibration Haptics', Icon: Vibrate },
          ].map(({ key, label, Icon }) => {
            const on = state.settings[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleSetting(key)}
                className="w-full min-h-[48px] rounded-2xl bg-[#101936] border border-indigo-400/20 px-4 flex items-center justify-between"
              >
                <span className="flex items-center gap-2.5 text-sm font-bold text-slate-100">
                  <Icon className="w-4 h-4 text-sky-300" />
                  {label}
                </span>
                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                    on ? 'bg-emerald-400 text-slate-950' : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {on ? 'ON' : 'OFF'}
                </span>
              </button>
            );
          })}

          {/* Board size config */}
          <div className="rounded-2xl bg-[#101936] border border-indigo-400/20 px-4 py-2.5 flex items-center justify-between">
            <span className="flex items-center gap-2.5 text-sm font-bold text-slate-100">
              <Grid className="w-4 h-4 text-amber-300" />
              New Game Grid
            </span>
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl">
              {GAME_CONFIG.supportedGridSizes.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setGridSizeSetting(sz)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    state.settings.gridSize === sz
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {sz}×{sz}
                </button>
              ))}
            </div>
          </div>

          <PWAInstallButton variant="card" />

          <button
            type="button"
            onClick={() => void requestRewardedAd('bonus_coins')}
            className="w-full min-h-[46px] rounded-2xl bg-[#1D2D5E] hover:bg-[#253A78] border border-sky-400/30 text-sky-200 font-bold text-xs flex items-center justify-center gap-2"
          >
            <Film className="w-4 h-4" />
            Rewarded Ad Coins (Native AdMob Placeholder)
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="mt-1 w-full min-h-[46px] rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 font-bold text-sm flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Reset Progress
            </button>
          ) : (
            <div className="rounded-2xl bg-rose-950/60 border border-rose-400/40 p-3 text-center">
              <p className="text-xs font-bold text-rose-200">
                Reset all stars, coins, levels, and high scores?
              </p>
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 min-h-[40px] rounded-xl bg-slate-800 text-xs font-bold text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetAllProgress();
                    setConfirmReset(false);
                    setShowSettings(false);
                  }}
                  className="flex-1 min-h-[40px] rounded-xl bg-rose-500 text-xs font-bold text-white"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const TrophiesModal: React.FC = () => {
  const { showTrophies, setShowTrophies, state, totalStars } = useGame();
  if (!showTrophies) return null;

  const clearedCount = Object.keys(state.starsByLevel).length;
  const rows = [
    { label: 'Classic Best Score', value: formatInt(state.bestClassicScore) },
    { label: 'Adventure Level Reached', value: `${state.highestUnlockedLevel} / 10,000` },
    { label: 'Stages Cleared', value: formatInt(clearedCount) },
    { label: 'Total Stars Earned', value: formatInt(totalStars) },
    { label: 'Daily Streak', value: `${state.daily.streakCount} days` },
    { label: 'Daily Challenges Won', value: formatInt(state.daily.completedDailyDates.length) },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="trophies-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-[#152044] border border-amber-400/30 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 id="trophies-title" className="font-display font-extrabold text-2xl text-white flex items-center gap-2">
            <Award className="w-6 h-6 text-amber-400" />
            Medals & Stats
          </h2>
          <button
            type="button"
            onClick={() => setShowTrophies(false)}
            aria-label="Close medals"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 divide-y divide-indigo-400/15">
          {rows.map((r) => (
            <div key={r.label} className="py-2.5 flex items-center justify-between text-sm">
              <span className="text-slate-300 font-medium">{r.label}</span>
              <span className="font-mono-num font-bold text-amber-300">{r.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AdPlaceholderModal: React.FC = () => {
  const { adModalInfo, closeAdModal } = useGame();
  if (!adModalInfo) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-placeholder-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-[#152044] border border-sky-400/35 p-6 shadow-2xl text-center">
        <h2 id="ad-placeholder-title" className="font-display font-extrabold text-xl text-white">
          Rewarded Ad Placeholder
        </h2>
        <p className="mt-2 text-xs text-slate-300 leading-relaxed">
          {adModalInfo.result.message}
        </p>
        <p className="mt-2 text-[11px] text-slate-400">
          No fake impressions or rewards are simulated on web. See <code>README-ADMOB.md</code> for Capacitor AdMob setup.
        </p>
        <button
          type="button"
          onClick={closeAdModal}
          className="mt-5 w-full min-h-[46px] rounded-2xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm"
        >
          Close
        </button>
      </div>
    </div>
  );
};
