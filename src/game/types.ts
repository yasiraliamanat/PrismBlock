export type BlockColor =
  | 'amber'
  | 'coral'
  | 'mint'
  | 'cerulean'
  | 'tangerine'
  | 'violet'
  | 'cyan';

export const BLOCK_COLORS: readonly BlockColor[] = [
  'amber',
  'coral',
  'mint',
  'cerulean',
  'tangerine',
  'violet',
  'cyan',
] as const;

export type CellItem = 'gem' | 'star_crystal';

export interface CellContent {
  color: BlockColor;
  item?: CellItem;
}

export type Grid = (CellContent | null)[][];

export type PieceTier = 'easy' | 'medium' | 'hard';

export interface PieceShape {
  id: string;
  name: string;
  matrix: number[][];
  color: BlockColor;
  tier: PieceTier;
}

export interface TrayPiece extends PieceShape {
  uid: string;
  placed: boolean;
  rotation: number;
}

export type ObjectiveType = 'score' | 'lines' | 'color' | 'collect' | 'survive';

export interface LevelObjective {
  type: ObjectiveType;
  target: number;
  targetColor?: BlockColor;
  label: string;
}

export interface LevelConfig {
  levelNumber: number;
  seed: number;
  gridSize: 8 | 10;
  objective: LevelObjective;
  prefilledGrid: Grid;
  allowedPieceIds: string[];
  moveLimit: number | null;
  starThresholds: [number, number, number];
  isBreather: boolean;
  isBoss: boolean;
  title: string;
}

export interface PlacementResult {
  grid: Grid;
  clearedRows: number[];
  clearedCols: number[];
  clearedCells: { row: number; col: number; color: BlockColor; item?: CellItem }[];
  pointsEarned: number;
  comboCount: number;
  newStreak: number;
  collectedItems: number;
  clearedColorCounts: Record<BlockColor, number>;
}

export interface BombResult {
  grid: Grid;
  clearedCells: { row: number; col: number; color: BlockColor; item?: CellItem }[];
  collectedItems: number;
  clearedColorCounts: Record<BlockColor, number>;
}

export type GameMode = 'classic' | 'adventure' | 'daily';

export type PowerUpType = 'undo' | 'hint' | 'bomb' | 'shuffle' | 'rotate';

export interface HintMove {
  pieceUid: string;
  pieceIndex: number;
  row: number;
  col: number;
  scoreEstimate: number;
}

export interface ObjectiveProgress {
  score: number;
  linesCleared: number;
  colorCleared: number;
  itemsCollected: number;
  movesUsed: number;
}

export interface UndoSnapshot {
  grid: Grid;
  tray: TrayPiece[];
  score: number;
  streak: number;
  linesCleared: number;
  colorCleared: number;
  itemsCollected: number;
  movesUsed: number;
  rngState: number;
}

export interface GameSession {
  mode: GameMode;
  levelNumber: number | null;
  dailyDateKey: string | null;
  gridSize: 8 | 10;
  grid: Grid;
  tray: TrayPiece[];
  score: number;
  streak: number;
  linesCleared: number;
  colorCleared: number;
  itemsCollected: number;
  movesUsed: number;
  moveLimit: number | null;
  objective: LevelObjective | null;
  starThresholds: [number, number, number] | null;
  allowedPieceIds: string[] | null;
  rngState: number;
  revivedOnce: boolean;
  undoStack: UndoSnapshot[];
}
