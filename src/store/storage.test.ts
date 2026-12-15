import { describe, expect, it } from 'vitest';
import { createEmptyGrid } from '../game/engine';
import {
  clearPersistedState,
  computeRegeneratedLives,
  createDefaultState,
  loadPersistedState,
  migrateState,
  savePersistedState,
  StorageLike,
} from './storage';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe('PrismBlock Persistence & Migration', () => {
  it('saves and loads player state including active session', () => {
    const storage = createMemoryStorage();
    const state = createDefaultState();
    state.coins = 777;
    state.bestClassicScore = 4320;
    state.highestUnlockedLevel = 14;
    state.starsByLevel = { 1: 3, 2: 2 };
    state.activeSession = {
      mode: 'classic',
      levelNumber: null,
      dailyDateKey: null,
      gridSize: 8,
      grid: createEmptyGrid(8),
      tray: [],
      score: 340,
      streak: 1,
      linesCleared: 2,
      colorCleared: 0,
      itemsCollected: 0,
      movesUsed: 4,
      moveLimit: null,
      objective: null,
      starThresholds: null,
      allowedPieceIds: null,
      rngState: 999,
      revivedOnce: false,
      undoStack: [],
    };

    expect(savePersistedState(state, storage)).toBe(true);
    const loaded = loadPersistedState(storage);
    expect(loaded.coins).toBe(777);
    expect(loaded.bestClassicScore).toBe(4320);
    expect(loaded.highestUnlockedLevel).toBe(14);
    expect(loaded.starsByLevel[1]).toBe(3);
    expect(loaded.activeSession?.score).toBe(340);

    clearPersistedState(storage);
    expect(loadPersistedState(storage).coins).toBe(createDefaultState().coins);
  });

  it('migrates legacy v0 payload and falls back gracefully on corrupted data or throwing storage', () => {
    const migrated = migrateState({
      version: 0,
      bestScore: 1850,
      coins: 400,
      starsByLevel: { '1': 3, bad: 9 },
    });
    expect(migrated.bestClassicScore).toBe(1850);
    expect(migrated.coins).toBe(400);
    expect(migrated.starsByLevel).toEqual({ 1: 3 });

    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error('Blocked');
      },
      setItem: () => {
        throw new Error('QuotaExceeded');
      },
      removeItem: () => {
        throw new Error('Blocked');
      },
    };
    expect(loadPersistedState(throwingStorage).coins).toBe(createDefaultState().coins);
    expect(savePersistedState(createDefaultState(), throwingStorage)).toBe(false);
  });

  it('regenerates lives over elapsed intervals up to maxLives', () => {
    const start = 1_000_000;
    const oneIntervalLater = start + 20 * 60 * 1000;
    const regen1 = computeRegeneratedLives(2, start, oneIntervalLater);
    expect(regen1.lives).toBe(3);

    const fullLater = start + 5 * 20 * 60 * 1000;
    const regenFull = computeRegeneratedLives(2, start, fullLater);
    expect(regenFull.lives).toBe(5);
    expect(regenFull.lastLifeLostAt).toBeNull();
  });
});
