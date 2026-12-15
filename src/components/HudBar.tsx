import React from 'react';
import { Coins, Crown, Heart, Pause, Settings, Target } from 'lucide-react';
import { GAME_CONFIG } from '../game/config';
import { GameSession } from '../game/types';
import { formatInt } from '../utils/format';

interface HudBarProps {
  session: GameSession;
  bestClassicScore: number;
  lives: number;
  coins: number;
  onPause: () => void;
  onOpenSettings: () => void;
}

export const HudBar: React.FC<HudBarProps> = ({
  session,
  bestClassicScore,
  lives,
  coins,
  onPause,
  onOpenSettings,
}) => {
  const bestToShow =
    session.mode === 'classic' ? Math.max(bestClassicScore, session.score) : bestClassicScore;

  let objectiveCurrent = 0;
  let objectiveTarget = 1;
  if (session.objective) {
    objectiveTarget = session.objective.target;
    switch (session.objective.type) {
      case 'score':
        objectiveCurrent = session.score;
        break;
      case 'lines':
        objectiveCurrent = session.linesCleared;
        break;
      case 'color':
        objectiveCurrent = session.colorCleared;
        break;
      case 'collect':
        objectiveCurrent = session.itemsCollected;
        break;
      case 'survive':
        objectiveCurrent = session.movesUsed;
        break;
    }
  }
  const progressPct = Math.min(100, Math.round((objectiveCurrent / objectiveTarget) * 100));
  const movesLeft =
    session.moveLimit !== null ? Math.max(0, session.moveLimit - session.movesUsed) : null;

  return (
    <header className="w-full max-w-[min(94vw,460px)] mx-auto flex flex-col gap-1.5 pt-safe">
      {/* Top perimeter utility + currency row */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onPause}
          aria-label="Pause game"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#172347] hover:bg-[#203060] border border-indigo-400/25 flex items-center justify-center text-slate-100 transition active:scale-95"
        >
          <Pause className="w-5 h-5" />
        </button>

        {/* Lives & Coins cluster */}
        <div className="flex items-center gap-3 text-xs font-bold">
          <div className="flex items-center gap-1" aria-label={`Lives: ${lives} of ${GAME_CONFIG.maxLives}`}>
            <Heart className="w-4 h-4 text-rose-400 fill-rose-400" />
            <span className="font-mono-num text-slate-100">
              {lives}/{GAME_CONFIG.maxLives}
            </span>
          </div>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <div className="flex items-center gap-1" aria-label={`Coins: ${coins}`}>
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono-num text-amber-300">{formatInt(coins)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#172347] hover:bg-[#203060] border border-indigo-400/25 flex items-center justify-center text-slate-100 transition active:scale-95"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {/* Score & Objective row */}
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#121B38] border border-indigo-400/20 px-3.5 py-2">
        {session.mode === 'classic' ? (
          <>
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400 shrink-0" />
              <div className="leading-tight">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Best
                </div>
                <div className="font-mono-num text-base sm:text-lg font-bold text-amber-300">
                  {formatInt(bestToShow)}
                </div>
              </div>
            </div>
            <div className="text-right leading-tight">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Score {session.streak > 1 ? `· ${session.streak}x Streak` : ''}
              </div>
              <div
                data-testid="hud-score"
                className="font-mono-num text-xl sm:text-2xl font-extrabold text-white"
              >
                {formatInt(session.score)}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-bold text-white truncate">
                  <Target className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="truncate">{session.objective?.label}</span>
                </span>
                <span className="font-mono-num font-bold text-emerald-300 shrink-0">
                  {Math.min(objectiveCurrent, objectiveTarget)}/{objectiveTarget}
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-transform duration-200 origin-left"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0 pl-2 border-l border-slate-700/60">
              {movesLeft !== null && (
                <div className="text-center leading-tight">
                  <div className="text-[10px] font-semibold uppercase text-slate-400">Moves</div>
                  <div
                    className={`font-mono-num text-base font-extrabold ${
                      movesLeft <= 4 ? 'text-rose-400' : 'text-sky-300'
                    }`}
                  >
                    {movesLeft}
                  </div>
                </div>
              )}
              <div className="text-right leading-tight">
                <div className="text-[10px] font-semibold uppercase text-slate-400">
                  {session.levelNumber ? `Lv.${session.levelNumber}` : 'Score'}
                </div>
                <div data-testid="hud-score" className="font-mono-num text-base font-extrabold text-white">
                  {formatInt(session.score)}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  );
};
