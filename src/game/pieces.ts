import { BLOCK_COLORS, BlockColor, PieceShape, TrayPiece } from './types';

export const PIECE_CATALOG: readonly PieceShape[] = [
  // Easy (small, versatile)
  { id: 'dot', name: 'Dot', matrix: [[1]], color: 'amber', tier: 'easy' },
  { id: 'domino_h', name: 'Duo H', matrix: [[1, 1]], color: 'mint', tier: 'easy' },
  { id: 'domino_v', name: 'Duo V', matrix: [[1], [1]], color: 'mint', tier: 'easy' },
  { id: 'tri_h', name: 'Line 3H', matrix: [[1, 1, 1]], color: 'cerulean', tier: 'easy' },
  { id: 'tri_v', name: 'Line 3V', matrix: [[1], [1], [1]], color: 'cerulean', tier: 'easy' },
  { id: 'corner_tl', name: 'Corner TL', matrix: [[1, 1], [1, 0]], color: 'coral', tier: 'easy' },
  { id: 'corner_tr', name: 'Corner TR', matrix: [[1, 1], [0, 1]], color: 'coral', tier: 'easy' },
  { id: 'corner_bl', name: 'Corner BL', matrix: [[1, 0], [1, 1]], color: 'tangerine', tier: 'easy' },
  { id: 'corner_br', name: 'Corner BR', matrix: [[0, 1], [1, 1]], color: 'tangerine', tier: 'easy' },
  { id: 'square_2x2', name: 'Quad 2x2', matrix: [[1, 1], [1, 1]], color: 'amber', tier: 'easy' },

  // Medium (tetrominoes & 4-lines)
  { id: 'line_4h', name: 'Line 4H', matrix: [[1, 1, 1, 1]], color: 'cyan', tier: 'medium' },
  { id: 'line_4v', name: 'Line 4V', matrix: [[1], [1], [1], [1]], color: 'cyan', tier: 'medium' },
  { id: 't_up', name: 'Tee Up', matrix: [[0, 1, 0], [1, 1, 1]], color: 'violet', tier: 'medium' },
  { id: 't_down', name: 'Tee Down', matrix: [[1, 1, 1], [0, 1, 0]], color: 'violet', tier: 'medium' },
  { id: 't_left', name: 'Tee Left', matrix: [[1, 0], [1, 1], [1, 0]], color: 'violet', tier: 'medium' },
  { id: 't_right', name: 'Tee Right', matrix: [[0, 1], [1, 1], [0, 1]], color: 'violet', tier: 'medium' },
  { id: 'l_1', name: 'L-Shape', matrix: [[1, 0], [1, 0], [1, 1]], color: 'tangerine', tier: 'medium' },
  { id: 'l_2', name: 'J-Shape', matrix: [[0, 1], [0, 1], [1, 1]], color: 'cerulean', tier: 'medium' },
  { id: 'l_3', name: 'L-Flat', matrix: [[1, 1, 1], [1, 0, 0]], color: 'tangerine', tier: 'medium' },
  { id: 'l_4', name: 'J-Flat', matrix: [[1, 1, 1], [0, 0, 1]], color: 'cerulean', tier: 'medium' },
  { id: 'z_h', name: 'Zig H', matrix: [[1, 1, 0], [0, 1, 1]], color: 'coral', tier: 'medium' },
  { id: 's_h', name: 'Zag H', matrix: [[0, 1, 1], [1, 1, 0]], color: 'mint', tier: 'medium' },
  { id: 'rect_2x3', name: 'Rect 2x3', matrix: [[1, 1, 1], [1, 1, 1]], color: 'amber', tier: 'medium' },
  { id: 'rect_3x2', name: 'Rect 3x2', matrix: [[1, 1], [1, 1], [1, 1]], color: 'amber', tier: 'medium' },

  // Hard (large pentominoes, 3x3, big Ls, 5-lines)
  { id: 'line_5h', name: 'Line 5H', matrix: [[1, 1, 1, 1, 1]], color: 'cyan', tier: 'hard' },
  { id: 'line_5v', name: 'Line 5V', matrix: [[1], [1], [1], [1], [1]], color: 'cyan', tier: 'hard' },
  { id: 'big_l_1', name: 'Big L 1', matrix: [[1, 0, 0], [1, 0, 0], [1, 1, 1]], color: 'coral', tier: 'hard' },
  { id: 'big_l_2', name: 'Big L 2', matrix: [[0, 0, 1], [0, 0, 1], [1, 1, 1]], color: 'coral', tier: 'hard' },
  { id: 'big_l_3', name: 'Big L 3', matrix: [[1, 1, 1], [1, 0, 0], [1, 0, 0]], color: 'violet', tier: 'hard' },
  { id: 'big_l_4', name: 'Big L 4', matrix: [[1, 1, 1], [0, 0, 1], [0, 0, 1]], color: 'violet', tier: 'hard' },
  { id: 'square_3x3', name: 'Mega 3x3', matrix: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], color: 'amber', tier: 'hard' },
  { id: 'plus', name: 'Plus', matrix: [[0, 1, 0], [1, 1, 1], [0, 1, 0]], color: 'mint', tier: 'hard' },
];

export const PIECE_BY_ID: Readonly<Record<string, PieceShape>> = Object.fromEntries(
  PIECE_CATALOG.map((p) => [p.id, p])
);

export function rotateMatrixCW(matrix: number[][]): number[][] {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  const out: number[][] = Array.from({ length: cols }, () => Array<number>(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      out[c][rows - 1 - r] = matrix[r][c];
    }
  }
  return out;
}

export function rotateTrayPieceCW(piece: TrayPiece): TrayPiece {
  return {
    ...piece,
    matrix: rotateMatrixCW(piece.matrix),
    rotation: (piece.rotation + 90) % 360,
  };
}

export function getPieceCellCount(matrix: number[][]): number {
  let count = 0;
  for (const row of matrix) {
    for (const val of row) {
      if (val === 1) count++;
    }
  }
  return count;
}

export function createTrayPiece(
  shape: PieceShape,
  uid: string,
  overrideColor?: BlockColor
): TrayPiece {
  return {
    ...shape,
    matrix: shape.matrix.map((row) => [...row]),
    color: overrideColor ?? shape.color,
    uid,
    placed: false,
    rotation: 0,
  };
}

export function pickRandomColor(nextInt: (min: number, max: number) => number): BlockColor {
  return BLOCK_COLORS[nextInt(0, BLOCK_COLORS.length)];
}
