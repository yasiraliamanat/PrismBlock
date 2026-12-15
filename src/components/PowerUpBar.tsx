import React from 'react';
import { Bomb, Lightbulb, RotateCw, Shuffle, Undo2 } from 'lucide-react';
import { GAME_CONFIG } from '../game/config';
import { PowerUpType } from '../game/types';

interface PowerUpBarProps {
  coins: number;
  canUndo: boolean;
  bombArmed: boolean;
  onUsePowerUp: (type: PowerUpType) => void;
}

const ITEMS: {
  type: PowerUpType;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  { type: 'undo', label: 'Undo', Icon: Undo2, accent: 'text-sky-300' },
  { type: 'hint', label: 'Hint', Icon: Lightbulb, accent: 'text-amber-300' },
  { type: 'bomb', label: '3×3', Icon: Bomb, accent: 'text-rose-300' },
  { type: 'shuffle', label: 'Shuffle', Icon: Shuffle, accent: 'text-emerald-300' },
  { type: 'rotate', label: 'Rotate', Icon: RotateCw, accent: 'text-violet-300' },
];

export const PowerUpBar: React.FC<PowerUpBarProps> = ({
  coins,
  canUndo,
  bombArmed,
  onUsePowerUp,
}) => {
  return (
    <div className="w-full max-w-[min(94vw,460px)] mx-auto grid grid-cols-5 gap-1.5 sm:gap-2">
      {ITEMS.map(({ type, label, Icon, accent }) => {
        const cost = GAME_CONFIG.powerUpCosts[type];
        const affordable = coins >= cost;
        const disabled = !affordable || (type === 'undo' && !canUndo);
        const isArmed = type === 'bomb' && bombArmed;

        return (
          <button
            key={type}
            type="button"
            disabled={disabled}
            onClick={() => onUsePowerUp(type)}
            aria-label={`${label} power-up (${cost} coins)`}
            className={`min-h-[46px] rounded-xl px-1 py-1.5 flex flex-col items-center justify-center border transition ${
              isArmed
                ? 'bg-rose-500/30 border-rose-400 text-white shadow-[0_0_12px_rgba(244,63,94,0.4)]'
                : disabled
                ? 'bg-[#121B36]/60 border-slate-700/40 text-slate-500 opacity-55 cursor-not-allowed'
                : 'bg-[#172347] hover:bg-[#1F2F5E] border-indigo-400/25 text-slate-100 active:translate-y-[1px]'
            }`}
          >
            <div className="flex items-center gap-1">
              <Icon className={`w-4 h-4 ${disabled ? 'text-slate-500' : accent}`} />
              <span className="text-[11px] font-bold leading-none">{label}</span>
            </div>
            <span className="mt-1 font-mono-num text-[10px] font-semibold text-amber-300 leading-none">
              {cost}c
            </span>
          </button>
        );
      })}
    </div>
  );
};
