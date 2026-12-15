import React, { useMemo, useState } from 'react';
import { canPlacePiece } from '../game/engine';
import { BlockColor, Grid, HintMove, TrayPiece } from '../game/types';
import { DragState } from '../hooks/useDragPiece';
import { ClearEffect, FloatingEvent } from '../store/gameStore';
import { BlockTile, COLOR_THEMES } from './BlockTile';

interface GameBoardProps {
  grid: Grid;
  boardRef: React.RefObject<HTMLDivElement | null>;
  dragState: DragState | null;
  selectedPiece: TrayPiece | null;
  activeHint: HintMove | null;
  hintPiece: TrayPiece | null;
  bombArmed: boolean;
  recentPlacedCells: Set<string>;
  clearEffect: ClearEffect | null;
  floatingEvents: FloatingEvent[];
  onCellClick: (row: number, col: number) => void;
}

const PARTICLE_VECTORS = [
  { tx: '-26px', ty: '-32px' },
  { tx: '24px', ty: '-34px' },
  { tx: '-34px', ty: '10px' },
  { tx: '34px', ty: '14px' },
  { tx: '0px', ty: '-40px' },
  { tx: '-16px', ty: '28px' },
];

export const GameBoard: React.FC<GameBoardProps> = ({
  grid,
  boardRef,
  dragState,
  selectedPiece,
  activeHint,
  hintPiece,
  bombArmed,
  recentPlacedCells,
  clearEffect,
  floatingEvents,
  onCellClick,
}) => {
  const size = grid.length;
  const [bombHover, setBombHover] = useState<{ row: number; col: number } | null>(null);
  const [tapHover, setTapHover] = useState<{ row: number; col: number } | null>(null);

  // Determine ghost cells from drag or selected-piece hover
  const ghostInfo = useMemo(() => {
    const activePiece = dragState?.piece ?? (!bombArmed ? selectedPiece : null);
    const r0 = dragState ? dragState.hoverRow : tapHover?.row ?? null;
    const c0 = dragState ? dragState.hoverCol : tapHover?.col ?? null;
    if (!activePiece || r0 === null || c0 === null) {
      return {
        cells: new Set<string>(),
        valid: false,
        color: 'amber' as BlockColor,
        previewClearRows: new Set<number>(),
        previewClearCols: new Set<number>(),
      };
    }

    const cells = new Set<string>();
    for (let r = 0; r < activePiece.matrix.length; r++) {
      for (let c = 0; c < activePiece.matrix[0].length; c++) {
        if (activePiece.matrix[r][c] === 1) {
          const gr = r0 + r;
          const gc = c0 + c;
          if (gr >= 0 && gr < size && gc >= 0 && gc < size) {
            cells.add(`${gr},${gc}`);
          }
        }
      }
    }

    const valid = canPlacePiece(grid, activePiece, r0, c0);
    const previewClearRows = new Set<number>();
    const previewClearCols = new Set<number>();

    if (valid) {
      for (let r = 0; r < size; r++) {
        let full = true;
        for (let c = 0; c < size; c++) {
          if (grid[r][c] === null && !cells.has(`${r},${c}`)) {
            full = false;
            break;
          }
        }
        if (full) previewClearRows.add(r);
      }
      for (let c = 0; c < size; c++) {
        let full = true;
        for (let r = 0; r < size; r++) {
          if (grid[r][c] === null && !cells.has(`${r},${c}`)) {
            full = false;
            break;
          }
        }
        if (full) previewClearCols.add(c);
      }
    }

    return {
      cells,
      valid,
      color: activePiece.color,
      previewClearRows,
      previewClearCols,
    };
  }, [bombArmed, dragState, grid, selectedPiece, size, tapHover]);

  // Determine hint cells if Hint power-up active
  const hintCells = useMemo(() => {
    const cells = new Set<string>();
    if (!activeHint || !hintPiece) return cells;
    for (let r = 0; r < hintPiece.matrix.length; r++) {
      for (let c = 0; c < hintPiece.matrix[0].length; c++) {
        if (hintPiece.matrix[r][c] === 1) {
          cells.add(`${activeHint.row + r},${activeHint.col + c}`);
        }
      }
    }
    return cells;
  }, [activeHint, hintPiece]);

  const clearingSet = useMemo(() => {
    const map = new Map<string, BlockColor>();
    if (clearEffect) {
      for (const c of clearEffect.cells) {
        map.set(`${c.row},${c.col}`, c.color);
      }
    }
    return map;
  }, [clearEffect]);

  const isBoardShaking = (clearEffect?.comboCount ?? 0) >= 2;

  return (
    <div
      className={`relative w-full max-w-[min(92vw,420px)] sm:max-w-[min(56vh,460px)] aspect-square mx-auto select-none ${
        isBoardShaking ? 'animate-prism-shake' : ''
      }`}
    >
      {/* Outer recessed bezel */}
      <div
        className={`w-full h-full rounded-2xl sm:rounded-3xl p-2 sm:p-2.5 bg-[#0E1630] border-2 ${
          bombArmed ? 'border-rose-400 shadow-[0_0_24px_rgba(244,63,94,0.35)]' : 'border-indigo-400/30'
        } shadow-2xl`}
      >
        <div
          ref={boardRef}
          data-testid="game-board"
          data-grid-size={size}
          className="relative w-full h-full grid gap-[3px] sm:gap-[4px]"
          style={{
            gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
          }}
          onMouseLeave={() => {
            setBombHover(null);
            setTapHover(null);
          }}
        >
          {grid.map((rowArr, r) =>
            rowArr.map((cell, c) => {
              const key = `${r},${c}`;
              const isGhost = ghostInfo.cells.has(key);
              const isLinePreview =
                ghostInfo.previewClearRows.has(r) || ghostInfo.previewClearCols.has(c);
              const clearingColor = clearingSet.get(key);
              const isBombZone =
                bombArmed &&
                bombHover !== null &&
                Math.abs(r - bombHover.row) <= 1 &&
                Math.abs(c - bombHover.col) <= 1;

              return (
                <button
                  key={key}
                  type="button"
                  data-cell={`${r}-${c}`}
                  aria-label={`Grid cell row ${r + 1} column ${c + 1}${cell ? ` ${cell.color}` : ' empty'}`}
                  onMouseEnter={() => {
                    if (bombArmed) setBombHover({ row: r, col: c });
                    else if (selectedPiece) setTapHover({ row: r, col: c });
                  }}
                  onClick={() => onCellClick(r, c)}
                  className={`relative w-full h-full rounded-[6px] sm:rounded-[8px] transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-amber-300 ${
                    isBombZone
                      ? 'bg-rose-500/35 ring-2 ring-rose-400'
                      : isGhost
                      ? ghostInfo.valid
                        ? `${COLOR_THEMES[ghostInfo.color].ghostValid} border-2`
                        : 'bg-rose-500/25 border-2 border-rose-400/70'
                      : isLinePreview
                      ? 'bg-amber-300/20 border border-amber-300/50'
                      : 'bg-[#19254A] border border-indigo-300/10'
                  }`}
                >
                  {cell && (
                    <BlockTile
                      color={cell.color}
                      item={cell.item}
                      isRecent={recentPlacedCells.has(key)}
                      isLinePreview={isLinePreview}
                    />
                  )}
                  {!cell && clearingColor && (
                    <div className="absolute inset-0 pointer-events-none">
                      <BlockTile color={clearingColor} isClearing />
                      {PARTICLE_VECTORS.slice(0, 3).map((vec, idx) => (
                        <span
                          key={idx}
                          className="absolute left-1/2 top-1/2 w-2 h-2 rounded-sm animate-prism-particle"
                          style={
                            {
                              backgroundColor: COLOR_THEMES[clearingColor].hex,
                              '--tx': vec.tx,
                              '--ty': vec.ty,
                            } as React.CSSProperties
                          }
                        />
                      ))}
                    </div>
                  )}
                  {hintCells.has(key) && (
                    <span className="absolute inset-0 rounded-[6px] border-2 border-amber-300 animate-pulse pointer-events-none" />
                  )}
                </button>
              );
            })
          )}

          {/* Floating score & combo callouts */}
          {floatingEvents.map((ev) => (
            <div
              key={ev.id}
              className="pointer-events-none absolute z-30 animate-prism-float text-center whitespace-nowrap"
              style={{
                left: `${((ev.col + 0.8) / size) * 100}%`,
                top: `${((ev.row + 0.3) / size) * 100}%`,
              }}
            >
              <span
                className={`font-display font-extrabold text-base sm:text-xl drop-shadow-[0_3px_6px_rgba(0,0,0,0.85)] ${
                  ev.accent === 'gold'
                    ? 'text-amber-300'
                    : ev.accent === 'coral'
                    ? 'text-rose-300'
                    : ev.accent === 'mint'
                    ? 'text-emerald-300'
                    : 'text-sky-200'
                }`}
              >
                {ev.text}
              </span>
              {ev.subtext && (
                <div className="font-display font-bold text-xs text-amber-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                  {ev.subtext}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {bombArmed && (
        <div className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-rose-500 px-3 py-0.5 text-[11px] font-bold text-white shadow-lg">
          Tap any cell to blast 3×3
        </div>
      )}
    </div>
  );
};
