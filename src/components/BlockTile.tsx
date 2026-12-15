import React from 'react';
import { BlockColor, CellItem } from '../game/types';

export const COLOR_THEMES: Record<
  BlockColor,
  {
    bg: string;
    border: string;
    shadow: string;
    ghostValid: string;
    hex: string;
  }
> = {
  amber: {
    bg: 'bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500',
    border: 'border-amber-200/70',
    shadow: 'shadow-[inset_0_3px_0_rgba(255,255,255,0.45),inset_0_-3px_0_rgba(146,64,14,0.5)]',
    ghostValid: 'bg-amber-400/35 border-amber-300/80',
    hex: '#F59E0B',
  },
  coral: {
    bg: 'bg-gradient-to-br from-rose-300 via-rose-500 to-red-600',
    border: 'border-rose-200/70',
    shadow: 'shadow-[inset_0_3px_0_rgba(255,255,255,0.45),inset_0_-3px_0_rgba(159,18,57,0.5)]',
    ghostValid: 'bg-rose-400/35 border-rose-300/80',
    hex: '#F43F5E',
  },
  mint: {
    bg: 'bg-gradient-to-br from-emerald-300 via-emerald-500 to-teal-600',
    border: 'border-emerald-200/70',
    shadow: 'shadow-[inset_0_3px_0_rgba(255,255,255,0.45),inset_0_-3px_0_rgba(6,95,70,0.5)]',
    ghostValid: 'bg-emerald-400/35 border-emerald-300/80',
    hex: '#10B981',
  },
  cerulean: {
    bg: 'bg-gradient-to-br from-sky-300 via-blue-500 to-indigo-600',
    border: 'border-sky-200/70',
    shadow: 'shadow-[inset_0_3px_0_rgba(255,255,255,0.45),inset_0_-3px_0_rgba(30,58,138,0.5)]',
    ghostValid: 'bg-sky-400/35 border-sky-300/80',
    hex: '#3B82F6',
  },
  tangerine: {
    bg: 'bg-gradient-to-br from-orange-300 via-orange-500 to-red-500',
    border: 'border-orange-200/70',
    shadow: 'shadow-[inset_0_3px_0_rgba(255,255,255,0.45),inset_0_-3px_0_rgba(154,52,18,0.5)]',
    ghostValid: 'bg-orange-400/35 border-orange-300/80',
    hex: '#F97316',
  },
  violet: {
    bg: 'bg-gradient-to-br from-fuchsia-300 via-purple-500 to-indigo-700',
    border: 'border-purple-200/70',
    shadow: 'shadow-[inset_0_3px_0_rgba(255,255,255,0.45),inset_0_-3px_0_rgba(88,28,135,0.5)]',
    ghostValid: 'bg-purple-400/35 border-purple-300/80',
    hex: '#A855F7',
  },
  cyan: {
    bg: 'bg-gradient-to-br from-cyan-200 via-cyan-400 to-teal-600',
    border: 'border-cyan-100/70',
    shadow: 'shadow-[inset_0_3px_0_rgba(255,255,255,0.45),inset_0_-3px_0_rgba(14,116,144,0.5)]',
    ghostValid: 'bg-cyan-400/35 border-cyan-300/80',
    hex: '#06B6D4',
  },
};

interface BlockTileProps {
  color: BlockColor;
  item?: CellItem;
  isRecent?: boolean;
  isClearing?: boolean;
  isLinePreview?: boolean;
  sizeClass?: string;
}

export const BlockTile: React.FC<BlockTileProps> = ({
  color,
  item,
  isRecent = false,
  isClearing = false,
  isLinePreview = false,
  sizeClass = 'w-full h-full',
}) => {
  const theme = COLOR_THEMES[color];
  return (
    <div
      className={`relative ${sizeClass} rounded-[22%] border ${theme.bg} ${theme.border} ${theme.shadow} flex items-center justify-center overflow-hidden ${
        isClearing ? 'animate-prism-clear' : isRecent ? 'animate-prism-pop' : ''
      } ${isLinePreview ? 'brightness-125 ring-2 ring-white/80' : ''}`}
    >
      {/* Inner facet gloss */}
      <div className="pointer-events-none absolute inset-[12%] rounded-[16%] border border-white/25 bg-gradient-to-b from-white/25 to-transparent" />
      {item && (
        <svg
          viewBox="0 0 24 24"
          className="relative z-10 w-[56%] h-[56%] drop-shadow-[0_2px_3px_rgba(15,23,42,0.6)]"
          aria-label={item === 'gem' ? 'Prism Gem' : 'Star Crystal'}
        >
          {item === 'gem' ? (
            <polygon
              points="12,2 21,9 17,21 7,21 3,9"
              fill="#FFFFFF"
              fillOpacity="0.95"
              stroke="#0F172A"
              strokeWidth="1.5"
            />
          ) : (
            <polygon
              points="12,2 14.9,8.5 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.5"
              fill="#FEF08A"
              stroke="#0F172A"
              strokeWidth="1.4"
            />
          )}
        </svg>
      )}
    </div>
  );
};
