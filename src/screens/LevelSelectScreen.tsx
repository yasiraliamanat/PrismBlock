import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Crown, Lock, Play, Sparkles, Star } from 'lucide-react';
import { GAME_CONFIG } from '../game/config';
import { useGame } from '../store/gameStore';
import { formatInt } from '../utils/format';

export const LevelSelectScreen: React.FC = () => {
  const { state, setScreen, startAdventureLevel } = useGame();
  const perPage = GAME_CONFIG.levelsPerMapPage; // 96 levels per page
  const totalPages = Math.ceil(GAME_CONFIG.totalAdventureLevels / perPage);

  const currentPageIndex = Math.floor((state.highestUnlockedLevel - 1) / perPage);
  const [page, setPage] = useState(currentPageIndex);
  const [selectedLevel, setSelectedLevel] = useState<number>(state.highestUnlockedLevel);

  const pageLevels = useMemo(() => {
    const start = page * perPage + 1;
    const end = Math.min(GAME_CONFIG.totalAdventureLevels, start + perPage - 1);
    const list: number[] = [];
    for (let n = start; n <= end; n++) list.push(n);
    return list;
  }, [page, perPage]);

  // Arrange into pyramid-inspired staggered rows (top starts narrower, widening into 4-column path)
  const rows = useMemo(() => {
    const result: number[][] = [];
    let idx = 0;
    const pattern = [1, 2, 3, 4];
    let pIdx = 0;
    while (idx < pageLevels.length) {
      const count = pattern[Math.min(pIdx, pattern.length - 1)];
      result.push(pageLevels.slice(idx, idx + count));
      idx += count;
      pIdx++;
    }
    return result;
  }, [pageLevels]);

  const progressPct = Math.min(
    100,
    Math.max(1, (state.highestUnlockedLevel / GAME_CONFIG.totalAdventureLevels) * 100)
  );

  const jumpToCurrent = () => {
    setPage(currentPageIndex);
    setSelectedLevel(state.highestUnlockedLevel);
  };

  return (
    <main className="h-dvh w-screen bg-[radial-gradient(ellipse_at_top,#1B2B5C_0%,#0A1022_75%)] text-slate-100 flex flex-col overflow-hidden">
      {/* Top Bar */}
      <header className="w-full max-w-4xl mx-auto px-4 pt-safe py-3 flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setScreen('home')}
          aria-label="Back to Home"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#172347] hover:bg-[#203060] border border-indigo-400/25 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex-1 max-w-md">
          <div className="flex items-center justify-between text-xs font-bold mb-1">
            <span className="font-display text-sm text-white">Adventure Map</span>
            <span className="font-mono-num text-emerald-300">
              {formatInt(state.highestUnlockedLevel)} / {formatInt(GAME_CONFIG.totalAdventureLevels)}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-900 border border-slate-700/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={jumpToCurrent}
          className="min-h-[44px] rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 px-3 text-xs font-bold text-amber-200 whitespace-nowrap"
        >
          Current ({state.highestUnlockedLevel})
        </button>
      </header>

      {/* Pagination Bar */}
      <div className="w-full max-w-4xl mx-auto px-4 pb-2 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          aria-label="Previous 96 levels"
          className="min-h-[44px] px-3 rounded-xl bg-[#152042] border border-indigo-400/20 disabled:opacity-40 flex items-center gap-1 text-xs font-bold"
        >
          <ChevronLeft className="w-4 h-4" />
          Prev
        </button>

        <div className="text-xs font-bold text-slate-300 font-mono-num">
          Levels {page * perPage + 1}–{Math.min(GAME_CONFIG.totalAdventureLevels, (page + 1) * perPage)} · Page {page + 1}/{totalPages}
        </div>

        <button
          type="button"
          disabled={page >= totalPages - 1}
          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          aria-label="Next 96 levels"
          className="min-h-[44px] px-3 rounded-xl bg-[#152042] border border-indigo-400/20 disabled:opacity-40 flex items-center gap-1 text-xs font-bold"
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Pyramid / Path Map */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        <div className="max-w-2xl mx-auto flex flex-col items-center gap-3 pb-6">
          {rows.map((rowLevels, rIdx) => (
            <div key={rIdx} className="flex items-center justify-center gap-2.5 sm:gap-3.5 flex-wrap">
              {rowLevels.map((lvl) => {
                const unlocked = lvl <= state.highestUnlockedLevel;
                const isCurrent = lvl === state.highestUnlockedLevel;
                const isSelected = lvl === selectedLevel;
                const stars = state.starsByLevel[lvl] ?? 0;
                const isBoss = lvl % 50 === 0;
                const isBreather = !isBoss && lvl % 10 === 0;

                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      setSelectedLevel(lvl);
                      if (lvl <= state.highestUnlockedLevel) {
                        startAdventureLevel(lvl);
                      }
                    }}
                    aria-label={`Level ${lvl}${unlocked ? `, ${stars} stars` : ', locked'}`}
                    className={`relative w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl flex flex-col items-center justify-center transition border ${
                      !unlocked
                        ? 'bg-[#101830] border-slate-800 text-slate-600 cursor-not-allowed'
                        : isCurrent
                        ? 'bg-gradient-to-b from-amber-300 to-orange-500 border-amber-100 text-slate-950 shadow-[0_5px_0_#B45309,0_0_18px_rgba(245,158,11,0.5)] scale-105'
                        : isBoss
                        ? 'bg-gradient-to-b from-rose-400 to-rose-600 border-rose-200 text-white shadow-[0_4px_0_#9F1239]'
                        : isBreather
                        ? 'bg-gradient-to-b from-teal-400 to-emerald-600 border-teal-200 text-slate-950 shadow-[0_4px_0_#065F46]'
                        : isSelected
                        ? 'bg-indigo-500 border-sky-300 text-white shadow-[0_4px_0_#3730A3]'
                        : 'bg-[#1C2A57] hover:bg-[#253770] border-indigo-300/35 text-white shadow-[0_4px_0_#0E1733]'
                    }`}
                  >
                    {isBoss && (
                      <Crown className="w-3.5 h-3.5 absolute -top-2 right-1 text-amber-300 fill-amber-300 drop-shadow" />
                    )}
                    {isBreather && (
                      <Sparkles className="w-3.5 h-3.5 absolute -top-2 right-1 text-teal-200 drop-shadow" />
                    )}
                    {isCurrent && (
                      <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-white text-slate-950 text-[9px] font-extrabold px-1.5 py-0.2 shadow">
                        NOW
                      </span>
                    )}
                    {unlocked ? (
                      <>
                        <span className="font-mono-num font-extrabold text-sm sm:text-base leading-none">
                          {lvl}
                        </span>
                        <div className="flex items-center gap-0.5 mt-1">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                s <= stars
                                  ? 'text-amber-300 fill-amber-300'
                                  : isCurrent
                                  ? 'text-amber-950/35'
                                  : 'text-slate-900/50'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 mb-0.5" />
                        <span className="font-mono-num text-[11px] font-bold">{lvl}</span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Start Level CTA Dock */}
      <footer className="w-full max-w-md mx-auto px-4 py-3 pb-safe shrink-0">
        <button
          type="button"
          data-start="true"
          onClick={() => startAdventureLevel(selectedLevel)}
          className="w-full min-h-[56px] rounded-2xl bg-gradient-to-b from-emerald-400 to-teal-600 hover:brightness-105 text-slate-950 font-display font-extrabold text-xl shadow-[0_5px_0_#0F766E] active:translate-y-[2px] transition flex items-center justify-center gap-2.5"
        >
          <Play className="w-5 h-5 fill-slate-950" />
          <span>Level {selectedLevel}</span>
        </button>
      </footer>
    </main>
  );
};
