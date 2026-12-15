import { GAME_CONFIG } from './config';
import { createEmptyGrid } from './engine';
import { PIECE_CATALOG } from './pieces';
import { createRng, dateKeyToSeed, hashString } from './prng';
import {
  BLOCK_COLORS,
  BlockColor,
  Grid,
  LevelConfig,
  LevelObjective,
  ObjectiveType,
} from './types';

function hasAnyFullLine(grid: Grid): boolean {
  const size = grid.length;
  for (let r = 0; r < size; r++) {
    if (grid[r].every((cell) => cell !== null)) return true;
  }
  for (let c = 0; c < size; c++) {
    let full = true;
    for (let r = 0; r < size; r++) {
      if (grid[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) return true;
  }
  return false;
}

/**
 * Builds structured, puzzle-friendly prefill patterns (partial lines, corners, symmetric citadels)
 * rather than chaotic random noise, leaving clear open zones for fair openings.
 */
function buildPrefilledGrid(
  size: number,
  density: number,
  isBoss: boolean,
  isBreather: boolean,
  rng: ReturnType<typeof createRng>,
  itemCount: number,
  preferredColor?: BlockColor
): Grid {
  const grid = createEmptyGrid(size);
  if (density <= 0 && itemCount === 0) return grid;

  const targetFill = Math.min(
    Math.floor(size * size * density),
    Math.floor(size * size * 0.28)
  );

  // Guaranteed 4x4 open landing zone
  const openR = rng.nextInt(1, size - 4);
  const openC = rng.nextInt(1, size - 4);
  const isInSafeOpen = (r: number, c: number) =>
    r >= openR && r < openR + 4 && c >= openC && c < openC + 4;

  let placed = 0;

  const trySet = (r: number, c: number, color: BlockColor): boolean => {
    if (r < 0 || r >= size || c < 0 || c >= size) return false;
    if (isInSafeOpen(r, c) || grid[r][c] !== null) return false;
    grid[r][c] = { color };
    if (hasAnyFullLine(grid)) {
      grid[r][c] = null;
      return false;
    }
    placed++;
    return true;
  };

  if (isBoss) {
    // Symmetric partial-row / corner citadel blocks
    const rows = rng.shuffle(Array.from({ length: size }, (_, i) => i));
    for (const r of rows) {
      if (placed >= targetFill) break;
      const color =
        preferredColor && rng.next() < 0.55
          ? preferredColor
          : BLOCK_COLORS[rng.nextInt(0, BLOCK_COLORS.length)];
      const segLen = rng.nextInt(2, 4);
      for (let c = 0; c < segLen && placed < targetFill; c++) {
        trySet(r, c, color);
        trySet(r, size - 1 - c, color);
      }
    }
  } else if (isBreather) {
    // Light, tidy partial lines along edges
    const edgeRows = [0, size - 1];
    for (const r of edgeRows) {
      const startC = rng.nextInt(0, size - 3);
      for (let c = startC; c < startC + 3 && placed < Math.min(targetFill, 6); c++) {
        trySet(r, c, BLOCK_COLORS[rng.nextInt(0, BLOCK_COLORS.length)]);
      }
    }
  } else {
    // Partial line segments along rows or columns (easy to set up clears!)
    const rowOrder = rng.shuffle(Array.from({ length: size }, (_, i) => i));
    for (const r of rowOrder) {
      if (placed >= targetFill) break;
      const color =
        preferredColor && rng.next() < 0.5
          ? preferredColor
          : BLOCK_COLORS[rng.nextInt(0, BLOCK_COLORS.length)];
      const startC = rng.nextInt(0, size - 2);
      const len = rng.nextInt(2, 5);
      for (let c = startC; c < Math.min(size, startC + len) && placed < targetFill; c++) {
        trySet(r, c, color);
      }
    }
  }

  // Embed collectible items cleanly on the same 1-2 rows/cols when possible so clearing lines collects them fairly
  if (itemCount > 0) {
    const filledPositions: { r: number; c: number }[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] !== null) {
          filledPositions.push({ r, c });
        }
      }
    }
    let embedded = 0;
    for (const pos of filledPositions) {
      if (embedded >= itemCount) break;
      const cell = grid[pos.r][pos.c];
      if (cell && !cell.item) {
        cell.item = embedded % 2 === 0 ? 'gem' : 'star_crystal';
        embedded++;
      }
    }
    if (embedded < itemCount) {
      const candidates: { r: number; c: number }[] = [];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isInSafeOpen(r, c) && grid[r][c] === null) {
            candidates.push({ r, c });
          }
        }
      }
      for (const pos of candidates) {
        if (embedded >= itemCount) break;
        grid[pos.r][pos.c] = {
          color: BLOCK_COLORS[rng.nextInt(0, BLOCK_COLORS.length)],
          item: embedded % 2 === 0 ? 'gem' : 'star_crystal',
        };
        if (!hasAnyFullLine(grid)) {
          embedded++;
        } else {
          grid[pos.r][pos.c] = null;
        }
      }
    }
  }

  return grid;
}

function getAllowedPiecesForLevel(
  levelNumber: number,
  isBreather: boolean,
  isBoss: boolean
): string[] {
  if (levelNumber <= 12 || isBreather) {
    return PIECE_CATALOG.filter(
      (p) => p.tier === 'easy' || p.id === 'line_4h' || p.id === 'line_4v'
    ).map((p) => p.id);
  }
  if (levelNumber <= 50 && !isBoss) {
    return PIECE_CATALOG.filter((p) => p.tier !== 'hard').map((p) => p.id);
  }
  return PIECE_CATALOG.map((p) => p.id);
}

const COLOR_LABELS: Record<BlockColor, string> = {
  amber: 'Amber',
  coral: 'Coral',
  mint: 'Mint',
  cerulean: 'Cerulean',
  tangerine: 'Tangerine',
  violet: 'Violet',
  cyan: 'Cyan',
};

export function generateLevel(
  levelNumberRaw: number,
  gridSize: 8 | 10 = GAME_CONFIG.defaultGridSize
): LevelConfig {
  const levelNumber = Math.max(
    1,
    Math.min(GAME_CONFIG.totalAdventureLevels, Math.floor(levelNumberRaw))
  );
  const seed = hashString(`prismblock-level-${levelNumber}-g${gridSize}`);
  const rng = createRng(seed);

  const isBoss = levelNumber % 50 === 0;
  const isBreather = !isBoss && levelNumber % 10 === 0;

  // Gentle scaling for 1..50, gradual scaling for 51..10000
  const earlyFactor = Math.min(1, (levelNumber - 1) / 50);
  const lateFactor =
    levelNumber > 50 ? Math.min(1, Math.log10(1 + (levelNumber - 50) / 250) / 2.2) : 0;
  const difficulty = isBreather
    ? Math.max(0.1, earlyFactor * 0.35)
    : Math.min(1.25, earlyFactor * 0.55 + lateFactor * 0.55 + (isBoss ? 0.15 : 0));

  let objType: ObjectiveType;
  if (levelNumber === 1) {
    objType = 'score';
  } else if (levelNumber === 2) {
    objType = 'lines';
  } else if (levelNumber === 3) {
    objType = 'collect';
  } else if (isBreather) {
    objType = rng.pick(['score', 'lines']);
  } else if (isBoss) {
    objType = rng.pick(['score', 'lines', 'collect', 'color']);
  } else {
    const cycle: ObjectiveType[] = ['score', 'lines', 'color', 'collect', 'survive'];
    objType = cycle[(levelNumber - 1) % cycle.length];
  }

  let objective: LevelObjective;
  let prefillDensity = 0;
  let itemCount = 0;
  let moveLimit: number | null = null;
  let preferredColor: BlockColor | undefined;

  if (objType === 'score') {
    const baseScore = isBreather
      ? 240 + Math.round(difficulty * 320)
      : isBoss
      ? 680 + Math.round(difficulty * 680)
      : 280 + Math.round(difficulty * 640);
    const rounded = Math.round(baseScore / 20) * 20;
    objective = {
      type: 'score',
      target: rounded,
      label: `Reach ${rounded.toLocaleString()} pts`,
    };
    prefillDensity = levelNumber <= 3 ? 0.08 : isBreather ? 0.08 : 0.12 + difficulty * 0.08;
    moveLimit = isBreather ? null : levelNumber <= 12 ? null : 28 + Math.round(difficulty * 10);
  } else if (objType === 'lines') {
    const targetLines = isBreather
      ? 2 + Math.round(difficulty * 2)
      : isBoss
      ? 5 + Math.round(difficulty * 3)
      : 2 + Math.round(difficulty * 4);
    objective = {
      type: 'lines',
      target: targetLines,
      label: `Clear ${targetLines} ${targetLines === 1 ? 'line' : 'lines'}`,
    };
    prefillDensity = isBreather ? 0.1 : 0.14 + difficulty * 0.08;
    moveLimit = isBreather ? null : 24 + targetLines * 3;
  } else if (objType === 'color') {
    preferredColor = BLOCK_COLORS[rng.nextInt(0, BLOCK_COLORS.length)];
    const targetColorCount = isBoss
      ? 10 + Math.round(difficulty * 6)
      : 6 + Math.round(difficulty * 6);
    objective = {
      type: 'color',
      target: targetColorCount,
      targetColor: preferredColor,
      label: `Clear ${targetColorCount} ${COLOR_LABELS[preferredColor]} blocks`,
    };
    prefillDensity = 0.16 + difficulty * 0.07;
    moveLimit = 28 + Math.round(difficulty * 10);
  } else if (objType === 'collect') {
    itemCount = isBoss ? 4 + Math.round(difficulty * 2) : 2 + Math.round(difficulty * 3);
    objective = {
      type: 'collect',
      target: itemCount,
      label: `Collect ${itemCount} Prism Gems`,
    };
    prefillDensity = 0.14 + difficulty * 0.07;
    moveLimit = 28 + itemCount * 3;
  } else {
    const surviveMoves = 8 + Math.round(difficulty * 8);
    objective = {
      type: 'survive',
      target: surviveMoves,
      label: `Survive ${surviveMoves} moves`,
    };
    prefillDensity = 0.14 + difficulty * 0.08;
    moveLimit = surviveMoves;
  }

  const prefilledGrid = buildPrefilledGrid(
    gridSize,
    prefillDensity,
    isBoss,
    isBreather,
    rng,
    itemCount,
    preferredColor
  );

  const allowedPieceIds = getAllowedPiecesForLevel(levelNumber, isBreather, isBoss);

  const baseStar1 = objType === 'score' ? objective.target : 240 + Math.round(difficulty * 420);
  const starThresholds: [number, number, number] = [
    baseStar1,
    Math.round((baseStar1 * 1.35) / 10) * 10,
    Math.round((baseStar1 * 1.75) / 10) * 10,
  ];

  const title = isBoss
    ? `Citadel Boss ${levelNumber}`
    : isBreather
    ? `Prism Oasis ${levelNumber}`
    : `Stage ${levelNumber}`;

  return {
    levelNumber,
    seed,
    gridSize,
    objective,
    prefilledGrid,
    allowedPieceIds,
    moveLimit,
    starThresholds,
    isBreather,
    isBoss,
    title,
  };
}

export function generateDailyChallenge(
  dateKey: string,
  gridSize: 8 | 10 = GAME_CONFIG.defaultGridSize
): LevelConfig {
  const seed = dateKeyToSeed(dateKey);
  const rng = createRng(seed);
  const targetLines = 5 + rng.nextInt(0, 3);
  const prefilledGrid = buildPrefilledGrid(gridSize, 0.16, false, false, rng, 0);

  return {
    levelNumber: 0,
    seed,
    gridSize,
    objective: {
      type: 'lines',
      target: targetLines,
      label: `Daily Goal: Clear ${targetLines} lines`,
    },
    prefilledGrid,
    allowedPieceIds: PIECE_CATALOG.map((p) => p.id),
    moveLimit: 30,
    starThresholds: [600, 1000, 1500],
    isBreather: false,
    isBoss: false,
    title: `Daily Prism · ${dateKey}`,
  };
}
