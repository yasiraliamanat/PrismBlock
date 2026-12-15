import React from 'react';
import { hasAnyValidPlacement } from '../game/engine';
import { Grid, HintMove, TrayPiece } from '../game/types';
import { BlockTile } from './BlockTile';

interface PieceTrayProps {
  tray: readonly TrayPiece[];
  grid: Grid;
  draggingUid: string | null;
  selectedUid: string | null;
  activeHint: HintMove | null;
  onPointerDownPiece: (piece: TrayPiece, e: React.PointerEvent) => void;
  onSelectPiece: (piece: TrayPiece) => void;
}

export const PieceTray: React.FC<PieceTrayProps> = ({
  tray,
  grid,
  draggingUid,
  selectedUid,
  activeHint,
  onPointerDownPiece,
  onSelectPiece,
}) => {
  return (
    <div
      data-testid="piece-tray"
      className="w-full max-w-[min(94vw,460px)] mx-auto grid grid-cols-3 gap-2 sm:gap-3 px-2 py-2 rounded-2xl bg-[#111A36]/90 border border-indigo-400/20 shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
    >
      {tray.map((piece) => {
        const isDragging = draggingUid === piece.uid;
        const isSelected = selectedUid === piece.uid;
        const isHinted = activeHint?.pieceUid === piece.uid;
        const canFit = !piece.placed && hasAnyValidPlacement(grid, piece);
        const rows = piece.matrix.length;
        const cols = piece.matrix[0]?.length ?? 1;
        const maxDim = Math.max(rows, cols);
        const tilePx = maxDim >= 5 ? 14 : maxDim === 4 ? 17 : maxDim === 3 ? 21 : 24;

        return (
          <button
            key={piece.uid}
            type="button"
            disabled={piece.placed}
            data-testid={`tray-piece-${piece.id}`}
            aria-label={
              piece.placed
                ? `${piece.name} placed`
                : `Piece ${piece.name}${canFit ? '' : ' (no space)'}`
            }
            onPointerDown={(e) => onPointerDownPiece(piece, e)}
            onClick={() => {
              if (!piece.placed) onSelectPiece(piece);
            }}
            style={{ touchAction: 'none' }}
            className={`relative h-[78px] sm:h-[88px] rounded-xl flex items-center justify-center transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-amber-300 ${
              piece.placed
                ? 'opacity-0 pointer-events-none'
                : isDragging
                ? 'opacity-25 scale-90'
                : isHinted
                ? 'bg-amber-400/15 ring-2 ring-amber-300 scale-[1.03]'
                : isSelected
                ? 'bg-indigo-400/15 ring-2 ring-sky-400'
                : canFit
                ? 'bg-[#182449]/70 hover:bg-[#1E2C59] active:scale-95'
                : 'bg-slate-900/50 opacity-50 grayscale-[35%]'
            }`}
          >
            {!piece.placed && (
              <div
                className="grid gap-[2px]"
                style={{
                  gridTemplateColumns: `repeat(${cols}, ${tilePx}px)`,
                  gridTemplateRows: `repeat(${rows}, ${tilePx}px)`,
                }}
              >
                {piece.matrix.map((rowArr, r) =>
                  rowArr.map((val, c) =>
                    val === 1 ? (
                      <BlockTile key={`${r}-${c}`} color={piece.color} />
                    ) : (
                      <div key={`${r}-${c}`} />
                    )
                  )
                )}
              </div>
            )}
            {isHinted && !piece.placed && (
              <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-md bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shadow">
                HINT
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
