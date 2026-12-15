import { GAME_CONFIG } from './config';
import { createTrayPiece, getPieceCellCount, PIECE_BY_ID, PIECE_CATALOG } from './pieces';
import { SeededRng } from './prng';
import {
  BLOCK_COLORS,
  BlockColor,
  BombResult,
  CellContent,
  CellItem,
  Grid,
  PieceShape,
  PlacementResult,
  TrayPiece,
} from './types';

export function createEmptyGrid(size: number = GAME_CONFIG.defaultGridSize): Grid {
  return Array.from({ length: size }, () => Array<CellContent | null>(size).fill(null));
}

export function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function canPlacePiece(
  grid: Grid,
  piece: Pick<PieceShape, 'matrix'>,
  startRow: number,
  startCol: number
): boolean {
  const size = grid.length;
  const rows = piece.matrix.length;
  const cols = piece.matrix[0]?.length ?? 0;

  if (startRow < 0 || startCol < 0 || startRow + rows > size || startCol + cols > size) {
    return false;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (piece.matrix[r][c] === 1 && grid[startRow + r][startCol + c] !== null) {
        return false;
      }
    }
  }

  return true;
}

export function findValidPlacements(
  grid: Grid,
  piece: Pick<PieceShape, 'matrix'>
): { row: number; col: number }[] {
  const size = grid.length;
  const rows = piece.matrix.length;
  const cols = piece.matrix[0]?.length ?? 0;
  const positions: { row: number; col: number }[] = [];

  for (let r = 0; r <= size - rows; r++) {
    for (let c = 0; c <= size - cols; c++) {
      if (canPlacePiece(grid, piece, r, c)) {
        positions.push({ row: r, col: c });
      }
    }
  }
  return positions;
}

export function hasAnyValidPlacement(grid: Grid, piece: Pick<PieceShape, 'matrix'>): boolean {
  const size = grid.length;
  const rows = piece.matrix.length;
  const cols = piece.matrix[0]?.length ?? 0;

  for (let r = 0; r <= size - rows; r++) {
    for (let c = 0; c <= size - cols; c++) {
      if (canPlacePiece(grid, piece, r, c)) {
        return true;
      }
    }
  }
  return false;
}

export function isGameOver(grid: Grid, tray: readonly TrayPiece[]): boolean {
  const remaining = tray.filter((p) => !p.placed);
  if (remaining.length === 0) return false;
  return remaining.every((piece) => !hasAnyValidPlacement(grid, piece));
}

function emptyColorCounts(): Record<BlockColor, number> {
  return {
    amber: 0,
    coral: 0,
    mint: 0,
    cerulean: 0,
    tangerine: 0,
    violet: 0,
    cyan: 0,
  };
}

export function placePiece(
  grid: Grid,
  piece: Pick<PieceShape, 'matrix' | 'color'>,
  startRow: number,
  startCol: number,
  currentStreak: number = 0
): PlacementResult {
  if (!canPlacePiece(grid, piece, startRow, startCol)) {
    throw new Error(`Invalid placement at (${startRow}, ${startCol})`);
  }

  const size = grid.length;
  const nextGrid = cloneGrid(grid);

  for (let r = 0; r < piece.matrix.length; r++) {
    for (let c = 0; c < piece.matrix[0].length; c++) {
      if (piece.matrix[r][c] === 1) {
        nextGrid[startRow + r][startCol + c] = { color: piece.color };
      }
    }
  }

  const clearedRows: number[] = [];
  const clearedCols: number[] = [];

  for (let r = 0; r < size; r++) {
    if (nextGrid[r].every((cell) => cell !== null)) {
      clearedRows.push(r);
    }
  }

  for (let c = 0; c < size; c++) {
    let full = true;
    for (let r = 0; r < size; r++) {
      if (nextGrid[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) {
      clearedCols.push(c);
    }
  }

  const clearedSet = new Set<string>();
  const clearedCells: { row: number; col: number; color: BlockColor; item?: CellItem }[] = [];
  const clearedColorCounts = emptyColorCounts();
  let collectedItems = 0;

  for (const r of clearedRows) {
    for (let c = 0; c < size; c++) {
      const key = `${r},${c}`;
      if (!clearedSet.has(key)) {
        clearedSet.add(key);
        const cell = nextGrid[r][c];
        if (cell) {
          clearedCells.push({ row: r, col: c, color: cell.color, item: cell.item });
          clearedColorCounts[cell.color]++;
          if (cell.item) collectedItems++;
        }
      }
    }
  }

  for (const c of clearedCols) {
    for (let r = 0; r < size; r++) {
      const key = `${r},${c}`;
      if (!clearedSet.has(key)) {
        clearedSet.add(key);
        const cell = nextGrid[r][c];
        if (cell) {
          clearedCells.push({ row: r, col: c, color: cell.color, item: cell.item });
          clearedColorCounts[cell.color]++;
          if (cell.item) collectedItems++;
        }
      }
    }
  }

  for (const cell of clearedCells) {
    nextGrid[cell.row][cell.col] = null;
  }

  const comboCount = clearedRows.length + clearedCols.length;
  const newStreak = comboCount > 0 ? currentStreak + 1 : 0;

  const placementPoints = getPieceCellCount(piece.matrix) * 10;
  let clearPoints = 0;
  if (comboCount > 0) {
    // Multi-line combo bonus + streak multiplier
    const baseLineBonus = comboCount * 100;
    const comboMultiplier = comboCount === 1 ? 1 : 1 + (comboCount - 1) * 0.65;
    const streakMultiplier = 1 + Math.min(newStreak - 1, 6) * 0.25;
    clearPoints = Math.round(baseLineBonus * comboMultiplier * streakMultiplier);
  }

  // Board clear bonus!
  const isBoardEmpty =
    comboCount > 0 && nextGrid.every((row) => row.every((cell) => cell === null));
  const boardClearBonus = isBoardEmpty ? 300 : 0;

  return {
    grid: nextGrid,
    clearedRows,
    clearedCols,
    clearedCells,
    pointsEarned: placementPoints + clearPoints + boardClearBonus,
    comboCount,
    newStreak,
    collectedItems,
    clearedColorCounts,
  };
}

export function applyBombAt(grid: Grid, centerRow: number, centerCol: number): BombResult {
  const size = grid.length;
  const nextGrid = cloneGrid(grid);
  const clearedCells: { row: number; col: number; color: BlockColor; item?: CellItem }[] = [];
  const clearedColorCounts = emptyColorCounts();
  let collectedItems = 0;

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = centerRow + dr;
      const c = centerCol + dc;
      if (r >= 0 && r < size && c >= 0 && c < size) {
        const cell = nextGrid[r][c];
        if (cell) {
          clearedCells.push({ row: r, col: c, color: cell.color, item: cell.item });
          clearedColorCounts[cell.color]++;
          if (cell.item) collectedItems++;
          nextGrid[r][c] = null;
        }
      }
    }
  }

  return {
    grid: nextGrid,
    clearedCells,
    collectedItems,
    clearedColorCounts,
  };
}

export function countFilledCells(grid: Grid): number {
  let filled = 0;
  for (const row of grid) {
    for (const cell of row) {
      if (cell !== null) filled++;
    }
  }
  return filled;
}

/**
 * Generates 3 pieces with smart solvability/fairness guarantees:
 * - Filters by allowedPieceIds if provided.
 * - Adapts tier weights to board fill ratio so crowded boards get fairer shapes.
 * - Guarantees at least 1 piece in the 3-piece tray fits on the current board (when any shape in the pool fits).
 */
export function generateSmartTray(
  grid: Grid,
  rng: SeededRng,
  options?: {
    allowedPieceIds?: string[] | null;
    maxTier?: 'easy' | 'medium' | 'hard';
    uidPrefix?: string;
    preferredColor?: BlockColor;
  }
): TrayPiece[] {
  const totalCells = grid.length * grid.length;
  const fillRatio = countFilledCells(grid) / totalCells;

  let pool: PieceShape[] =
    options?.allowedPieceIds && options.allowedPieceIds.length > 0
      ? options.allowedPieceIds
          .map((id) => PIECE_BY_ID[id])
          .filter((p): p is PieceShape => Boolean(p))
      : [...PIECE_CATALOG];

  if (pool.length === 0) {
    pool = [...PIECE_CATALOG];
  }

  if (options?.maxTier === 'easy') {
    const easyOnly = pool.filter((p) => p.tier === 'easy');
    if (easyOnly.length > 0) pool = easyOnly;
  } else if (options?.maxTier === 'medium') {
    const upToMed = pool.filter((p) => p.tier !== 'hard');
    if (upToMed.length > 0) pool = upToMed;
  }

  const pickWeightedPiece = (): PieceShape => {
    const easy = pool.filter((p) => p.tier === 'easy');
    const medium = pool.filter((p) => p.tier === 'medium');
    const hard = pool.filter((p) => p.tier === 'hard');

    const roll = rng.next();
    // Crowded board -> favor easier/smaller pieces
    const easyChance = fillRatio > 0.48 ? 0.72 : fillRatio > 0.3 ? 0.52 : 0.38;
    const hardChance = fillRatio > 0.45 ? 0.0 : fillRatio > 0.3 ? 0.1 : 0.2;

    if (roll < easyChance && easy.length > 0) return rng.pick(easy);
    if (roll > 1 - hardChance && hard.length > 0) return rng.pick(hard);
    if (medium.length > 0) return rng.pick(medium);
    return rng.pick(pool);
  };

  const prefix = options?.uidPrefix ?? `p-${rng.getState()}`;
  const tray: TrayPiece[] = [];
  let hardCount = 0;

  for (let i = 0; i < 3; i++) {
    let shape = pickWeightedPiece();
    // Avoid giving 2+ hard/mega pieces in the same tray
    if (shape.tier === 'hard' && hardCount >= 1) {
      const nonHard = pool.filter((p) => p.tier !== 'hard');
      if (nonHard.length > 0) {
        shape = rng.pick(nonHard);
      }
    }
    if (shape.tier === 'hard') hardCount++;

    const usePreferredColor =
      options?.preferredColor && rng.next() < 0.36
        ? options.preferredColor
        : BLOCK_COLORS[rng.nextInt(0, BLOCK_COLORS.length)];
    tray.push(createTrayPiece(shape, `${prefix}-${i}-${rng.nextInt(1000, 9999)}`, usePreferredColor));
  }

  // Smart guarantee: ensure at least one piece fits, and verify a playable 3-piece sequence when board isn't heavily crowded
  const canPlayAllThree = (testGrid: Grid, pieces: TrayPiece[]): boolean => {
    const step = (g: Grid, remaining: TrayPiece[]): boolean => {
      if (remaining.length === 0) return true;
      for (let idx = 0; idx < remaining.length; idx++) {
        const p = remaining[idx];
        const rows = p.matrix.length;
        const cols = p.matrix[0]?.length ?? 0;
        const size = g.length;
        for (let r = 0; r <= size - rows; r++) {
          for (let c = 0; c <= size - cols; c++) {
            if (canPlacePiece(g, p, r, c)) {
              const nextG = placePiece(g, p, r, c, 0).grid;
              const rest = remaining.filter((_, j) => j !== idx);
              if (step(nextG, rest)) return true;
            }
          }
        }
      }
      return false;
    };
    return step(testGrid, pieces);
  };

  const fittingIndices = tray.map((piece) => hasAnyValidPlacement(grid, piece));
  const fitCount = fittingIndices.filter(Boolean).length;

  if (fitCount === 0 || (fillRatio < 0.7 && !canPlayAllThree(grid, tray))) {
    const fittingFromPool = pool.filter((shape) => hasAnyValidPlacement(grid, shape));
    const fallbackPool =
      fittingFromPool.length > 0
        ? fittingFromPool
        : PIECE_CATALOG.filter((shape) => hasAnyValidPlacement(grid, shape));

    if (fallbackPool.length > 0) {
      const sorted = [...fallbackPool].sort(
        (a, b) => getPieceCellCount(a.matrix) - getPieceCellCount(b.matrix)
      );
      // Replace largest/unfitting pieces until either all 3 fit in sequence or we used smaller pieces
      const orderBySize = [0, 1, 2].sort(
        (a, b) => getPieceCellCount(tray[b].matrix) - getPieceCellCount(tray[a].matrix)
      );
      for (const slot of orderBySize) {
        if (fittingIndices[slot] && canPlayAllThree(grid, tray)) break;
        const chosen = sorted[rng.nextInt(0, Math.min(3, sorted.length))];
        const color = options?.preferredColor ?? BLOCK_COLORS[rng.nextInt(0, BLOCK_COLORS.length)];
        tray[slot] = createTrayPiece(chosen, `${prefix}-smart-${slot}-${rng.nextInt(1000, 9999)}`, color);
        if (canPlayAllThree(grid, tray)) break;
      }
    }
  }

  return tray;
}
