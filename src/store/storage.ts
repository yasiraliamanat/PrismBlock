import { GAME_CONFIG } from '../game/config';
import { GameSession } from '../game/types';

export const STORAGE_KEY = 'prismblock.save.v1';
export const CURRENT_SCHEMA_VERSION = 1;

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  gridSize: 8 | 10;
}

export interface DailyProgressState {
  streakCount: number;
  lastLoginDateKey: string | null;
  lastRewardClaimDateKey: string | null;
  completedDailyDates: string[];
  dailyBestScore: number;
}

export interface PersistedPlayerState {
  version: number;
  coins: number;
  lives: number;
  lastLifeLostAt: number | null;
  bestClassicScore: number;
  classicGamesPlayed: number;
  highestUnlockedLevel: number;
  starsByLevel: Record<number, number>;
  chestStars: number;
  settings: GameSettings;
  daily: DailyProgressState;
  activeSession: GameSession | null;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const memoryFallbackStore = new Map<string, string>();

function getSafeStorage(customStorage?: StorageLike): StorageLike {
  if (customStorage) return customStorage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Blocked third-party storage or SSR
  }
  return {
    getItem: (k) => memoryFallbackStore.get(k) ?? null,
    setItem: (k, v) => {
      memoryFallbackStore.set(k, v);
    },
    removeItem: (k) => {
      memoryFallbackStore.delete(k);
    },
  };
}

export function createDefaultState(): PersistedPlayerState {
  return {
    version: CURRENT_SCHEMA_VERSION,
    coins: GAME_CONFIG.startingCoins,
    lives: GAME_CONFIG.maxLives,
    lastLifeLostAt: null,
    bestClassicScore: 0,
    classicGamesPlayed: 0,
    highestUnlockedLevel: 1,
    starsByLevel: {},
    chestStars: 0,
    settings: {
      soundEnabled: true,
      musicEnabled: false,
      vibrationEnabled: true,
      gridSize: GAME_CONFIG.defaultGridSize,
    },
    daily: {
      streakCount: 0,
      lastLoginDateKey: null,
      lastRewardClaimDateKey: null,
      completedDailyDates: [],
      dailyBestScore: 0,
    },
    activeSession: null,
  };
}

function isValidGridSize(val: unknown): val is 8 | 10 {
  return val === 8 || val === 10;
}

export function migrateState(raw: unknown): PersistedPlayerState {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') return base;

  const obj = raw as Record<string, unknown>;

  // Support v0 legacy keys if encountered during migration
  const version = typeof obj.version === 'number' ? obj.version : 0;

  const coins =
    typeof obj.coins === 'number' && Number.isFinite(obj.coins) && obj.coins >= 0
      ? Math.floor(obj.coins)
      : base.coins;

  const lives =
    typeof obj.lives === 'number' && Number.isFinite(obj.lives)
      ? Math.max(0, Math.min(GAME_CONFIG.maxLives, Math.floor(obj.lives)))
      : base.lives;

  const lastLifeLostAt =
    typeof obj.lastLifeLostAt === 'number' && Number.isFinite(obj.lastLifeLostAt)
      ? obj.lastLifeLostAt
      : null;

  const bestClassicScore =
    typeof obj.bestClassicScore === 'number' && Number.isFinite(obj.bestClassicScore)
      ? Math.max(0, Math.floor(obj.bestClassicScore))
      : typeof obj.bestScore === 'number' && version === 0
      ? Math.max(0, Math.floor(obj.bestScore))
      : base.bestClassicScore;

  const classicGamesPlayed =
    typeof obj.classicGamesPlayed === 'number' && Number.isFinite(obj.classicGamesPlayed)
      ? Math.max(0, Math.floor(obj.classicGamesPlayed))
      : 0;

  const highestUnlockedLevel =
    typeof obj.highestUnlockedLevel === 'number' && Number.isFinite(obj.highestUnlockedLevel)
      ? Math.max(1, Math.min(GAME_CONFIG.totalAdventureLevels, Math.floor(obj.highestUnlockedLevel)))
      : 1;

  const starsByLevel: Record<number, number> = {};
  if (obj.starsByLevel && typeof obj.starsByLevel === 'object') {
    for (const [k, v] of Object.entries(obj.starsByLevel as Record<string, unknown>)) {
      const lvl = Number(k);
      if (Number.isInteger(lvl) && lvl >= 1 && typeof v === 'number' && v >= 1 && v <= 3) {
        starsByLevel[lvl] = Math.floor(v);
      }
    }
  }

  const chestStars =
    typeof obj.chestStars === 'number' && Number.isFinite(obj.chestStars) && obj.chestStars >= 0
      ? Math.floor(obj.chestStars)
      : 0;

  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Record<
    string,
    unknown
  >;
  const settings: GameSettings = {
    soundEnabled:
      typeof rawSettings.soundEnabled === 'boolean'
        ? rawSettings.soundEnabled
        : base.settings.soundEnabled,
    musicEnabled:
      typeof rawSettings.musicEnabled === 'boolean'
        ? rawSettings.musicEnabled
        : base.settings.musicEnabled,
    vibrationEnabled:
      typeof rawSettings.vibrationEnabled === 'boolean'
        ? rawSettings.vibrationEnabled
        : base.settings.vibrationEnabled,
    gridSize: isValidGridSize(rawSettings.gridSize)
      ? rawSettings.gridSize
      : base.settings.gridSize,
  };

  const rawDaily = (obj.daily && typeof obj.daily === 'object' ? obj.daily : {}) as Record<
    string,
    unknown
  >;
  const daily: DailyProgressState = {
    streakCount:
      typeof rawDaily.streakCount === 'number' && rawDaily.streakCount >= 0
        ? Math.floor(rawDaily.streakCount)
        : 0,
    lastLoginDateKey:
      typeof rawDaily.lastLoginDateKey === 'string' ? rawDaily.lastLoginDateKey : null,
    lastRewardClaimDateKey:
      typeof rawDaily.lastRewardClaimDateKey === 'string'
        ? rawDaily.lastRewardClaimDateKey
        : null,
    completedDailyDates: Array.isArray(rawDaily.completedDailyDates)
      ? rawDaily.completedDailyDates.filter((d): d is string => typeof d === 'string').slice(-60)
      : [],
    dailyBestScore:
      typeof rawDaily.dailyBestScore === 'number' && rawDaily.dailyBestScore >= 0
        ? Math.floor(rawDaily.dailyBestScore)
        : 0,
  };

  let activeSession: GameSession | null = null;
  if (obj.activeSession && typeof obj.activeSession === 'object') {
    const s = obj.activeSession as Record<string, unknown>;
    if (
      Array.isArray(s.grid) &&
      Array.isArray(s.tray) &&
      typeof s.score === 'number' &&
      (s.mode === 'classic' || s.mode === 'adventure' || s.mode === 'daily')
    ) {
      activeSession = obj.activeSession as GameSession;
    }
  }

  return {
    version: CURRENT_SCHEMA_VERSION,
    coins,
    lives,
    lastLifeLostAt,
    bestClassicScore,
    classicGamesPlayed,
    highestUnlockedLevel,
    starsByLevel,
    chestStars,
    settings,
    daily,
    activeSession,
  };
}

export function loadPersistedState(customStorage?: StorageLike): PersistedPlayerState {
  const storage = getSafeStorage(customStorage);
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as unknown;
    return migrateState(parsed);
  } catch {
    return createDefaultState();
  }
}

export function savePersistedState(
  state: PersistedPlayerState,
  customStorage?: StorageLike
): boolean {
  const storage = getSafeStorage(customStorage);
  try {
    const payload: PersistedPlayerState = {
      ...state,
      version: CURRENT_SCHEMA_VERSION,
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearPersistedState(customStorage?: StorageLike): boolean {
  const storage = getSafeStorage(customStorage);
  try {
    storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function computeRegeneratedLives(
  lives: number,
  lastLifeLostAt: number | null,
  nowMs: number = Date.now()
): { lives: number; lastLifeLostAt: number | null } {
  if (lives >= GAME_CONFIG.maxLives || lastLifeLostAt === null) {
    return { lives: Math.min(GAME_CONFIG.maxLives, lives), lastLifeLostAt: null };
  }
  const elapsed = Math.max(0, nowMs - lastLifeLostAt);
  const gained = Math.floor(elapsed / GAME_CONFIG.lifeRegenMs);
  if (gained <= 0) return { lives, lastLifeLostAt };
  const nextLives = Math.min(GAME_CONFIG.maxLives, lives + gained);
  if (nextLives >= GAME_CONFIG.maxLives) {
    return { lives: GAME_CONFIG.maxLives, lastLifeLostAt: null };
  }
  return {
    lives: nextLives,
    lastLifeLostAt: lastLifeLostAt + gained * GAME_CONFIG.lifeRegenMs,
  };
}
