import { describe, expect, it } from 'vitest';
import {
  applyBombAt,
  canPlacePiece,
  createEmptyGrid,
  generateSmartTray,
  isGameOver,
  placePiece,
} from './engine';
import { createTrayPiece, PIECE_BY_ID, rotateMatrixCW } from './pieces';
import { createRng } from './prng';

describe('PrismBlock Game Engine', () => {
  it('validates piece placement bounds and collision accurately', () => {
    const grid = createEmptyGrid(8);
    const quad = PIECE_BY_ID.square_2x2;

    expect(canPlacePiece(grid, quad, 0, 0)).toBe(true);
    expect(canPlacePiece(grid, quad, 6, 6)).toBe(true);
    expect(canPlacePiece(grid, quad, 7, 6)).toBe(false);
    expect(canPlacePiece(grid, quad, -1, 0)).toBe(false);

    grid[1][1] = { color: 'amber' };
    expect(canPlacePiece(grid, quad, 0, 0)).toBe(false);
    expect(canPlacePiece(grid, quad, 0, 2)).toBe(true);
  });

  it('clears full rows and columns simultaneously and calculates combo + streak scoring', () => {
    const grid = createEmptyGrid(8);
    // Fill row 0 except col 0 and col 1
    for (let c = 2; c < 8; c++) {
      grid[0][c] = { color: 'mint' };
    }
    // Fill col 0 except row 0
    for (let r = 1; r < 8; r++) {
      grid[r][0] = { color: 'cerulean' };
    }

    const duoH = PIECE_BY_ID.domino_h; // 1x2 placed at (0, 0) completes BOTH row 0 and col 0!
    const res1 = placePiece(grid, duoH, 0, 0, 0);

    expect(res1.clearedRows).toEqual([0]);
    expect(res1.clearedCols).toEqual([0]);
    expect(res1.comboCount).toBe(2);
    expect(res1.newStreak).toBe(1);
    // 2 cells * 10 = 20 + 2 * 100 * 1.65 * 1 = 330 + empty board bonus 300 = 650
    expect(res1.pointsEarned).toBe(650);
    expect(res1.grid[0][0]).toBeNull();
    expect(res1.grid[7][0]).toBeNull();
    expect(res1.grid[0][7]).toBeNull();

    // Verify streak multiplier increments on consecutive clear
    const grid2 = createEmptyGrid(8);
    for (let c = 1; c < 8; c++) {
      grid2[3][c] = { color: 'coral' };
    }
    const res2 = placePiece(grid2, PIECE_BY_ID.dot, 3, 0, 2);
    expect(res2.comboCount).toBe(1);
    expect(res2.newStreak).toBe(3);
    // 10 + 100 * 1 * (1 + 2 * 0.25) = 160 + 300 board clear = 460
    expect(res2.pointsEarned).toBe(460);
  });

  it('detects game over only when none of the unplaced tray pieces fit', () => {
    const grid = createEmptyGrid(8);
    // Checkerboard fill leaving only isolated 1x1 holes at (0,0) and (7,7)
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        grid[r][c] = { color: 'amber' };
      }
    }
    grid[0][0] = null;

    const trayCantFit = [
      createTrayPiece(PIECE_BY_ID.domino_h, 'u1'),
      createTrayPiece(PIECE_BY_ID.square_2x2, 'u2'),
      createTrayPiece(PIECE_BY_ID.tri_v, 'u3'),
    ];
    expect(isGameOver(grid, trayCantFit)).toBe(true);

    const trayCanFit = [
      createTrayPiece(PIECE_BY_ID.domino_h, 'u1'),
      createTrayPiece(PIECE_BY_ID.dot, 'u2'),
    ];
    expect(isGameOver(grid, trayCanFit)).toBe(false);
  });

  it('smart tray generator guarantees at least one placeable piece on tight boards', () => {
    const grid = createEmptyGrid(8);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        grid[r][c] = { color: 'violet' };
      }
    }
    grid[4][4] = null; // Only a 1x1 space remains

    const rng = createRng(12345);
    const tray = generateSmartTray(grid, rng);
    expect(tray).toHaveLength(3);
    expect(isGameOver(grid, tray)).toBe(false);
  });

  it('applies 3x3 bomb blast and rotates matrices clockwise', () => {
    const grid = createEmptyGrid(8);
    grid[3][3] = { color: 'amber', item: 'gem' };
    grid[4][4] = { color: 'coral' };
    grid[0][0] = { color: 'mint' };

    const bomb = applyBombAt(grid, 3, 3);
    expect(bomb.clearedCells).toHaveLength(2);
    expect(bomb.collectedItems).toBe(1);
    expect(bomb.grid[3][3]).toBeNull();
    expect(bomb.grid[4][4]).toBeNull();
    expect(bomb.grid[0][0]?.color).toBe('mint');

    const rotated = rotateMatrixCW([
      [1, 0],
      [1, 1],
    ]);
    expect(rotated).toEqual([
      [1, 1],
      [1, 0],
    ]);
  });
});
