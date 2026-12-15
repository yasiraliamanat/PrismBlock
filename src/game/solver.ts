import {
  canPlacePiece,
  cloneGrid,
  generateSmartTray,
  hasAnyValidPlacement,
  isGameOver,
  placePiece,
} from './engine';
import { createRng } from './prng';
import {
  Grid,
  HintMove,
  LevelConfig,
  LevelObjective,
  ObjectiveProgress,
  TrayPiece,
} from './types';

function scoreGridHeuristic(
  grid: Grid,
  remainingPieces: readonly TrayPiece[],
  clearedCount: number,
  comboCount: number,
  collectedItems: number,
  clearedTargetColor: number,
  objective?: LevelObjective
): number {
  const size = grid.length;
  let filled = 0;
  let nearFullLines = 0;
  let isolatedHoles = 0;
  let gemLineAlignment = 0;

  const rowCounts = new Array<number>(size).fill(0);
  const colCounts = new Array<number>(size).fill(0);
  const rowHasGem = new Array<boolean>(size).fill(false);
  const colHasGem = new Array<boolean>(size).fill(false);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = grid[r][c];
      if (cell !== null) {
        filled++;
        rowCounts[r]++;
        colCounts[c]++;
        if (cell.item) {
          rowHasGem[r] = true;
          colHasGem[c] = true;
        }
      } else {
        const up = r === 0 || grid[r - 1][c] !== null;
        const down = r === size - 1 || grid[r + 1][c] !== null;
        const left = c === 0 || grid[r][c - 1] !== null;
        const right = c === size - 1 || grid[r][c + 1] !== null;
        if (up && down && left && right) isolatedHoles++;
      }
    }
  }

  for (let i = 0; i < size; i++) {
    if (rowCounts[i] >= size - 2) nearFullLines++;
    if (colCounts[i] >= size - 2) nearFullLines++;
    if (objective?.type === 'collect') {
      if (rowHasGem[i]) gemLineAlignment += rowCounts[i] * 26;
      if (colHasGem[i]) gemLineAlignment += colCounts[i] * 26;
    }
  }

  // Ensure remaining pieces in tray still have room
  let remainingMobility = 0;
  let unplaceablePenalty = 0;
  for (const p of remainingPieces) {
    if (hasAnyValidPlacement(grid, p)) {
      remainingMobility += 80;
    } else {
      unplaceablePenalty += 900;
    }
  }

  return (
    comboCount * 260 +
    clearedCount * 22 +
    collectedItems * 360 +
    clearedTargetColor * 85 +
    nearFullLines * 26 +
    gemLineAlignment +
    remainingMobility -
    unplaceablePenalty -
    filled * 3 -
    isolatedHoles * 38
  );
}

function canFinishTray(grid: Grid, remaining: readonly TrayPiece[]): boolean {
  if (remaining.length === 0) return true;
  const size = grid.length;
  for (let i = 0; i < remaining.length; i++) {
    const p = remaining[i];
    const rows = p.matrix.length;
    const cols = p.matrix[0]?.length ?? 0;
    for (let r = 0; r <= size - rows; r++) {
      for (let c = 0; c <= size - cols; c++) {
        if (canPlacePiece(grid, p, r, c)) {
          const next = placePiece(grid, p, r, c, 0).grid;
          const rest = remaining.filter((_, j) => j !== i);
          if (canFinishTray(next, rest)) return true;
        }
      }
    }
  }
  return false;
}

export function findBestMove(
  grid: Grid,
  tray: readonly TrayPiece[],
  objective?: LevelObjective
): HintMove | null {
  let best: HintMove | null = null;
  const size = grid.length;
  const targetColor = objective?.targetColor;

  for (let i = 0; i < tray.length; i++) {
    const piece = tray[i];
    if (piece.placed) continue;

    const remainingOthers = tray.filter((p, idx) => !p.placed && idx !== i);
    const rows = piece.matrix.length;
    const cols = piece.matrix[0]?.length ?? 0;

    for (let r = 0; r <= size - rows; r++) {
      for (let c = 0; c <= size - cols; c++) {
        if (!canPlacePiece(grid, piece, r, c)) continue;

        const res = placePiece(grid, piece, r, c, 0);
        const colorBonus = targetColor ? res.clearedColorCounts[targetColor] : 0;
        const sequenceOk = canFinishTray(res.grid, remainingOthers) ? 600 : -1500;
        const scoreEstimate =
          scoreGridHeuristic(
            res.grid,
            remainingOthers,
            res.clearedCells.length,
            res.comboCount,
            res.collectedItems,
            colorBonus,
            objective
          ) + sequenceOk;

        if (!best || scoreEstimate > best.scoreEstimate) {
          best = {
            pieceUid: piece.uid,
            pieceIndex: i,
            row: r,
            col: c,
            scoreEstimate,
          };
        }
      }
    }
  }

  return best;
}

export function checkObjectiveComplete(
  objective: LevelObjective,
  progress: ObjectiveProgress
): boolean {
  switch (objective.type) {
    case 'score':
      return progress.score >= objective.target;
    case 'lines':
      return progress.linesCleared >= objective.target;
    case 'color':
      return progress.colorCleared >= objective.target;
    case 'collect':
      return progress.itemsCollected >= objective.target;
    case 'survive':
      return progress.movesUsed >= objective.target;
  }
}

export interface LevelValidationReport {
  levelNumber: number;
  solvable: boolean;
  movesTaken: number;
  scoreReached: number;
  reason?: string;
}

export function verifyLevelSolvability(
  level: LevelConfig,
  maxTurns: number = 90
): LevelValidationReport {
  const rng = createRng(level.seed ^ 0x9e3779b9);
  let grid = cloneGrid(level.prefilledGrid);
  const maxTier = level.isBreather
    ? 'easy'
    : level.levelNumber <= 50 && !level.isBoss
    ? 'medium'
    : 'hard';

  let tray = generateSmartTray(grid, rng, {
    allowedPieceIds: level.allowedPieceIds,
    maxTier,
    preferredColor: level.objective.targetColor,
  });

  if (isGameOver(grid, tray)) {
    return {
      levelNumber: level.levelNumber,
      solvable: false,
      movesTaken: 0,
      scoreReached: 0,
      reason: 'Initial tray has no valid moves',
    };
  }

  let score = 0;
  let streak = 0;
  let linesCleared = 0;
  let colorCleared = 0;
  let itemsCollected = 0;
  let movesUsed = 0;

  const limit = level.moveLimit ?? maxTurns;

  for (let step = 0; step < limit; step++) {
    const move = findBestMove(grid, tray, level.objective);
    if (!move) {
      return {
        levelNumber: level.levelNumber,
        solvable: false,
        movesTaken: movesUsed,
        scoreReached: score,
        reason: `No valid move at move ${movesUsed}`,
      };
    }

    const piece = tray[move.pieceIndex];
    const res = placePiece(grid, piece, move.row, move.col, streak);
    grid = res.grid;
    score += res.pointsEarned;
    streak = res.newStreak;
    linesCleared += res.comboCount;
    itemsCollected += res.collectedItems;
    if (level.objective.targetColor) {
      colorCleared += res.clearedColorCounts[level.objective.targetColor];
    }
    movesUsed++;

    tray = tray.map((p, idx) => (idx === move.pieceIndex ? { ...p, placed: true } : p));

    if (
      checkObjectiveComplete(level.objective, {
        score,
        linesCleared,
        colorCleared,
        itemsCollected,
        movesUsed,
      })
    ) {
      return {
        levelNumber: level.levelNumber,
        solvable: true,
        movesTaken: movesUsed,
        scoreReached: score,
      };
    }

    if (tray.every((p) => p.placed)) {
      tray = generateSmartTray(grid, rng, {
        allowedPieceIds: level.allowedPieceIds,
        maxTier,
        preferredColor: level.objective.targetColor,
      });
    }
  }

  return {
    levelNumber: level.levelNumber,
    solvable: false,
    movesTaken: movesUsed,
    scoreReached: score,
    reason: `Objective (${level.objective.label}) not reached within ${limit} moves`,
  };
}
