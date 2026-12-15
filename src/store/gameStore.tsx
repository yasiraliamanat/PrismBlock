import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { adService, RewardedAdPlacement, RewardedAdResult } from '../ads/adService';
import { soundEngine } from '../audio/soundEngine';
import { GAME_CONFIG } from '../game/config';
import {
  applyBombAt,
  cloneGrid,
  createEmptyGrid,
  generateSmartTray,
  isGameOver,
  placePiece,
} from '../game/engine';
import { generateDailyChallenge, generateLevel } from '../game/levels';
import { rotateTrayPieceCW } from '../game/pieces';
import { createRng, hashString } from '../game/prng';
import { checkObjectiveComplete, findBestMove } from '../game/solver';
import {
  BlockColor,
  GameMode,
  GameSession,
  HintMove,
  PowerUpType,
  UndoSnapshot,
} from '../game/types';
import { triggerHaptic } from '../hooks/useHaptics';
import { daysBetweenDateKeys, getLocalDateKey } from '../utils/date';
import {
  clearPersistedState,
  computeRegeneratedLives,
  createDefaultState,
  loadPersistedState,
  PersistedPlayerState,
  savePersistedState,
} from './storage';

export type ScreenName = 'home' | 'map' | 'play' | 'daily';

export interface FloatingEvent {
  id: number;
  text: string;
  subtext?: string;
  row: number;
  col: number;
  accent: 'gold' | 'mint' | 'coral' | 'sky';
}

export interface ClearEffect {
  id: number;
  cells: { row: number; col: number; color: BlockColor }[];
  comboCount: number;
}

export interface GameOutcome {
  type: 'victory' | 'gameover';
  mode: GameMode;
  levelNumber: number | null;
  score: number;
  bestScore: number;
  starsEarned: number;
  coinsEarned: number;
  reason: string;
}

interface GameContextValue {
  state: PersistedPlayerState;
  screen: ScreenName;
  setScreen: (screen: ScreenName) => void;
  isPaused: boolean;
  setIsPaused: (paused: boolean) => void;
  showSettings: boolean;
  setShowSettings: (show: boolean) => void;
  showTrophies: boolean;
  setShowTrophies: (show: boolean) => void;
  adModalInfo: { placement: RewardedAdPlacement; result: RewardedAdResult } | null;
  closeAdModal: () => void;
  outcome: GameOutcome | null;
  activeHint: HintMove | null;
  bombArmed: boolean;
  setBombArmed: (armed: boolean) => void;
  recentPlacedCells: Set<string>;
  clearEffect: ClearEffect | null;
  floatingEvents: FloatingEvent[];
  totalStars: number;
  startClassicGame: (forceNew?: boolean) => void;
  startAdventureLevel: (levelNumber: number) => void;
  startDailyChallenge: () => void;
  resumeSavedSession: () => void;
  placeTrayPieceOnBoard: (pieceUid: string, row: number, col: number) => boolean;
  detonateBombAt: (row: number, col: number) => boolean;
  usePowerUp: (type: PowerUpType) => boolean;
  reviveWithCoins: () => boolean;
  requestRewardedAd: (placement: RewardedAdPlacement) => Promise<void>;
  claimDailyReward: () => { claimed: boolean; amount: number };
  openStarChest: () => { opened: boolean; amount: number };
  toggleSetting: (key: 'soundEnabled' | 'musicEnabled' | 'vibrationEnabled') => void;
  setGridSizeSetting: (size: 8 | 10) => void;
  resetAllProgress: () => void;
  exitToMenu: (destination?: ScreenName) => void;
  nextAdventureLevel: () => void;
  restartCurrentGame: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function createClassicSession(gridSize: 8 | 10, seedOffset: number): GameSession {
  const grid = createEmptyGrid(gridSize);
  const rng = createRng((Date.now() ^ seedOffset) >>> 0);
  const tray = generateSmartTray(grid, rng, { uidPrefix: `c-${Date.now()}` });
  return {
    mode: 'classic',
    levelNumber: null,
    dailyDateKey: null,
    gridSize,
    grid,
    tray,
    score: 0,
    streak: 0,
    linesCleared: 0,
    colorCleared: 0,
    itemsCollected: 0,
    movesUsed: 0,
    moveLimit: null,
    objective: null,
    starThresholds: null,
    allowedPieceIds: null,
    rngState: rng.getState(),
    revivedOnce: false,
    undoStack: [],
  };
}

function createLevelSession(
  mode: 'adventure' | 'daily',
  levelNumber: number | null,
  dailyDateKey: string | null,
  gridSize: 8 | 10
): GameSession {
  const config =
    mode === 'daily' && dailyDateKey
      ? generateDailyChallenge(dailyDateKey, gridSize)
      : generateLevel(levelNumber ?? 1, gridSize);

  const grid = cloneGrid(config.prefilledGrid);
  const rng = createRng(config.seed ^ 0x13579bdf);
  const maxTier = config.isBreather
    ? 'easy'
    : config.levelNumber > 0 && config.levelNumber <= 50 && !config.isBoss
    ? 'medium'
    : 'hard';

  const tray = generateSmartTray(grid, rng, {
    allowedPieceIds: config.allowedPieceIds,
    maxTier,
    preferredColor: config.objective.targetColor,
    uidPrefix: mode === 'daily' ? `d-${dailyDateKey}` : `a-${config.levelNumber}`,
  });

  return {
    mode,
    levelNumber: mode === 'adventure' ? config.levelNumber : null,
    dailyDateKey,
    gridSize,
    grid,
    tray,
    score: 0,
    streak: 0,
    linesCleared: 0,
    colorCleared: 0,
    itemsCollected: 0,
    movesUsed: 0,
    moveLimit: config.moveLimit,
    objective: config.objective,
    starThresholds: config.starThresholds,
    allowedPieceIds: config.allowedPieceIds,
    rngState: rng.getState(),
    revivedOnce: false,
    undoStack: [],
  };
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedPlayerState>(() => {
    const loaded = loadPersistedState();
    const regen = computeRegeneratedLives(loaded.lives, loaded.lastLifeLostAt);
    // Sync daily streak login check
    const today = getLocalDateKey();
    let streak = loaded.daily.streakCount;
    if (loaded.daily.lastLoginDateKey) {
      const diff = daysBetweenDateKeys(loaded.daily.lastLoginDateKey, today);
      if (diff > 1) {
        streak = 0;
      }
    }
    return {
      ...loaded,
      lives: regen.lives,
      lastLifeLostAt: regen.lastLifeLostAt,
      daily: {
        ...loaded.daily,
        streakCount: streak,
        lastLoginDateKey: today,
      },
    };
  });

  const [screen, setScreen] = useState<ScreenName>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'play';
      }
    }
    return 'home';
  });

  const [isPaused, setIsPaused] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTrophies, setShowTrophies] = useState(false);
  const [adModalInfo, setAdModalInfo] = useState<{
    placement: RewardedAdPlacement;
    result: RewardedAdResult;
  } | null>(null);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const [activeHint, setActiveHint] = useState<HintMove | null>(null);
  const [bombArmed, setBombArmed] = useState(false);
  const [recentPlacedCells, setRecentPlacedCells] = useState<Set<string>>(() => new Set());
  const [clearEffect, setClearEffect] = useState<ClearEffect | null>(null);
  const [floatingEvents, setFloatingEvents] = useState<FloatingEvent[]>([]);

  // Ensure ?autostart=1 immediately guarantees a ready game session
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !state.activeSession) {
      setState((prev) => ({
        ...prev,
        activeSession: createClassicSession(prev.settings.gridSize, 42),
      }));
    }
  }, [state.activeSession]);

  // Persist every state change safely
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Sync audio preferences
  useEffect(() => {
    soundEngine.setPreferences(state.settings.soundEnabled, state.settings.musicEnabled);
  }, [state.settings.soundEnabled, state.settings.musicEnabled]);

  // Life regeneration ticker every 30s
  useEffect(() => {
    const id = window.setInterval(() => {
      setState((prev) => {
        const regen = computeRegeneratedLives(prev.lives, prev.lastLifeLostAt);
        if (regen.lives === prev.lives && regen.lastLifeLostAt === prev.lastLifeLostAt) {
          return prev;
        }
        return { ...prev, lives: regen.lives, lastLifeLostAt: regen.lastLifeLostAt };
      });
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Mirror state machine to document.body.dataset.state for accessibility & testing
  useEffect(() => {
    let bodyState = 'title';
    if (screen === 'play') {
      if (outcome) bodyState = 'gameover';
      else if (isPaused) bodyState = 'paused';
      else bodyState = 'playing';
    } else if (screen === 'map' || screen === 'daily') {
      bodyState = 'menu';
    }
    document.body.dataset.state = bodyState;
  }, [screen, isPaused, outcome]);

  // Global keyboard shortcuts (Escape / P for Pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'play' || outcome) return;
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, outcome]);

  const spawnFloating = useCallback(
    (text: string, row: number, col: number, accent: FloatingEvent['accent'], subtext?: string) => {
      const id = Date.now() + Math.floor(Math.random() * 10000);
      setFloatingEvents((prev) => [...prev.slice(-4), { id, text, subtext, row, col, accent }]);
      window.setTimeout(() => {
        setFloatingEvents((prev) => prev.filter((item) => item.id !== id));
      }, 900);
    },
    []
  );

  const triggerClearAnimation = useCallback(
    (cells: { row: number; col: number; color: BlockColor }[], comboCount: number) => {
      if (cells.length === 0) return;
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setClearEffect({ id, cells, comboCount });
      window.setTimeout(() => {
        setClearEffect((curr) => (curr?.id === id ? null : curr));
      }, 420);
    },
    []
  );

  const totalStars = useMemo(
    () => Object.values(state.starsByLevel).reduce((sum, s) => sum + s, 0),
    [state.starsByLevel]
  );

  const startClassicGame = useCallback((forceNew = false) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setOutcome(null);
    setIsPaused(false);
    setActiveHint(null);
    setBombArmed(false);
    setState((prev) => {
      if (!forceNew && prev.activeSession && prev.activeSession.mode === 'classic') {
        return prev;
      }
      return {
        ...prev,
        activeSession: createClassicSession(prev.settings.gridSize, hashString(String(Date.now()))),
      };
    });
    setScreen('play');
  }, []);

  const startAdventureLevel = useCallback((levelNumber: number) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setOutcome(null);
    setIsPaused(false);
    setActiveHint(null);
    setBombArmed(false);
    setState((prev) => {
      const clamped = Math.max(1, Math.min(prev.highestUnlockedLevel, levelNumber));
      return {
        ...prev,
        activeSession: createLevelSession('adventure', clamped, null, prev.settings.gridSize),
      };
    });
    setScreen('play');
  }, []);

  const startDailyChallenge = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setOutcome(null);
    setIsPaused(false);
    setActiveHint(null);
    setBombArmed(false);
    const today = getLocalDateKey();
    setState((prev) => ({
      ...prev,
      activeSession: createLevelSession('daily', null, today, prev.settings.gridSize),
    }));
    setScreen('play');
  }, []);

  const resumeSavedSession = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setOutcome(null);
    setIsPaused(false);
    setActiveHint(null);
    setBombArmed(false);
    setScreen('play');
  }, []);

  const finalizeVictory = useCallback(
    (session: GameSession, finalScore: number) => {
      soundEngine.playVictory();
      triggerHaptic(state.settings.vibrationEnabled, 'victory');

      let stars = 1;
      if (session.starThresholds) {
        if (finalScore >= session.starThresholds[2]) stars = 3;
        else if (finalScore >= session.starThresholds[1]) stars = 2;
      }

      const isBoss = session.levelNumber !== null && session.levelNumber % 50 === 0;
      const baseCoins =
        session.mode === 'daily' ? 120 : isBoss ? 140 : 35 + stars * 15;

      setState((prev) => {
        const nextStarsByLevel = { ...prev.starsByLevel };
        let newStarsDelta = 0;
        let nextHighest = prev.highestUnlockedLevel;

        if (session.mode === 'adventure' && session.levelNumber !== null) {
          const oldStars = nextStarsByLevel[session.levelNumber] ?? 0;
          if (stars > oldStars) {
            newStarsDelta = stars - oldStars;
            nextStarsByLevel[session.levelNumber] = stars;
          }
          if (
            session.levelNumber >= prev.highestUnlockedLevel &&
            session.levelNumber < GAME_CONFIG.totalAdventureLevels
          ) {
            nextHighest = session.levelNumber + 1;
          }
        }

        const nextCompletedDaily =
          session.mode === 'daily' &&
          session.dailyDateKey &&
          !prev.daily.completedDailyDates.includes(session.dailyDateKey)
            ? [...prev.daily.completedDailyDates, session.dailyDateKey]
            : prev.daily.completedDailyDates;

        return {
          ...prev,
          coins: prev.coins + baseCoins,
          highestUnlockedLevel: nextHighest,
          starsByLevel: nextStarsByLevel,
          chestStars: prev.chestStars + (session.mode === 'daily' ? 3 : newStarsDelta),
          daily: {
            ...prev.daily,
            completedDailyDates: nextCompletedDaily,
            dailyBestScore:
              session.mode === 'daily'
                ? Math.max(prev.daily.dailyBestScore, finalScore)
                : prev.daily.dailyBestScore,
          },
          activeSession: null,
        };
      });

      setOutcome({
        type: 'victory',
        mode: session.mode,
        levelNumber: session.levelNumber,
        score: finalScore,
        bestScore: Math.max(finalScore, state.bestClassicScore),
        starsEarned: stars,
        coinsEarned: baseCoins,
        reason: session.objective?.label ?? 'Stage complete!',
      });
    },
    [state.bestClassicScore, state.settings.vibrationEnabled]
  );

  const finalizeGameOver = useCallback(
    (session: GameSession, reason: string) => {
      soundEngine.playGameOver();
      triggerHaptic(state.settings.vibrationEnabled, 'error');

      setState((prev) => {
        const deductLife = session.mode === 'adventure';
        const nextLives = deductLife ? Math.max(0, prev.lives - 1) : prev.lives;
        const nextLostAt =
          deductLife && prev.lastLifeLostAt === null && nextLives < GAME_CONFIG.maxLives
            ? Date.now()
            : prev.lastLifeLostAt;

        return {
          ...prev,
          lives: nextLives,
          lastLifeLostAt: nextLostAt,
          bestClassicScore:
            session.mode === 'classic'
              ? Math.max(prev.bestClassicScore, session.score)
              : prev.bestClassicScore,
          classicGamesPlayed:
            session.mode === 'classic' ? prev.classicGamesPlayed + 1 : prev.classicGamesPlayed,
        };
      });

      setOutcome({
        type: 'gameover',
        mode: session.mode,
        levelNumber: session.levelNumber,
        score: session.score,
        bestScore: Math.max(session.score, state.bestClassicScore),
        starsEarned: 0,
        coinsEarned: 0,
        reason,
      });
    },
    [state.bestClassicScore, state.settings.vibrationEnabled]
  );

  const placeTrayPieceOnBoard = useCallback(
    (pieceUid: string, row: number, col: number): boolean => {
      const session = state.activeSession;
      if (!session || outcome || isPaused) return false;

      const pieceIdx = session.tray.findIndex((p) => p.uid === pieceUid && !p.placed);
      if (pieceIdx === -1) return false;
      const piece = session.tray[pieceIdx];

      let result;
      try {
        result = placePiece(session.grid, piece, row, col, session.streak);
      } catch {
        return false;
      }

      soundEngine.unlock();
      const placedCellKeys = new Set<string>();
      for (let r = 0; r < piece.matrix.length; r++) {
        for (let c = 0; c < piece.matrix[0].length; c++) {
          if (piece.matrix[r][c] === 1) {
            placedCellKeys.add(`${row + r},${col + c}`);
          }
        }
      }
      setRecentPlacedCells(placedCellKeys);
      window.setTimeout(() => setRecentPlacedCells(new Set()), 220);

      if (result.comboCount > 0) {
        soundEngine.playClear(result.comboCount);
        triggerHaptic(state.settings.vibrationEnabled, 'clear');
        triggerClearAnimation(result.clearedCells, result.comboCount);
        const label =
          result.comboCount > 1
            ? `${result.comboCount}x COMBO! +${result.pointsEarned}`
            : `+${result.pointsEarned}`;
        const sub = result.newStreak > 1 ? `STREAK x${result.newStreak}` : undefined;
        spawnFloating(label, row, col, result.comboCount > 1 ? 'gold' : 'mint', sub);
      } else {
        soundEngine.playPlace(placedCellKeys.size);
        triggerHaptic(state.settings.vibrationEnabled, 'place');
        spawnFloating(`+${result.pointsEarned}`, row, col, 'sky');
      }

      setActiveHint(null);
      setBombArmed(false);

      const snapshot: UndoSnapshot = {
        grid: cloneGrid(session.grid),
        tray: session.tray.map((p) => ({ ...p, matrix: p.matrix.map((r) => [...r]) })),
        score: session.score,
        streak: session.streak,
        linesCleared: session.linesCleared,
        colorCleared: session.colorCleared,
        itemsCollected: session.itemsCollected,
        movesUsed: session.movesUsed,
        rngState: session.rngState,
      };

      const nextScore = session.score + result.pointsEarned;
      const nextLines = session.linesCleared + result.comboCount;
      const nextColorCleared =
        session.colorCleared +
        (session.objective?.targetColor
          ? result.clearedColorCounts[session.objective.targetColor]
          : 0);
      const nextItems = session.itemsCollected + result.collectedItems;
      const nextMoves = session.movesUsed + 1;

      let nextTray = session.tray.map((p, idx) =>
        idx === pieceIdx ? { ...p, placed: true } : p
      );
      let nextRngState = session.rngState;

      if (nextTray.every((p) => p.placed)) {
        const rng = createRng(session.rngState);
        const maxTier =
          session.levelNumber !== null && session.levelNumber <= 50 && session.levelNumber % 50 !== 0
            ? 'medium'
            : 'hard';
        nextTray = generateSmartTray(result.grid, rng, {
          allowedPieceIds: session.allowedPieceIds,
          maxTier,
          preferredColor: session.objective?.targetColor,
          uidPrefix: `m-${nextMoves}`,
        });
        nextRngState = rng.getState();
      }

      const updatedSession: GameSession = {
        ...session,
        grid: result.grid,
        tray: nextTray,
        score: nextScore,
        streak: result.newStreak,
        linesCleared: nextLines,
        colorCleared: nextColorCleared,
        itemsCollected: nextItems,
        movesUsed: nextMoves,
        rngState: nextRngState,
        undoStack: [...session.undoStack.slice(-7), snapshot],
      };

      setState((prev) => ({
        ...prev,
        bestClassicScore:
          updatedSession.mode === 'classic'
            ? Math.max(prev.bestClassicScore, nextScore)
            : prev.bestClassicScore,
        activeSession: updatedSession,
      }));

      // Check win condition first (for Adventure / Daily)
      if (
        updatedSession.objective &&
        checkObjectiveComplete(updatedSession.objective, {
          score: nextScore,
          linesCleared: nextLines,
          colorCleared: nextColorCleared,
          itemsCollected: nextItems,
          movesUsed: nextMoves,
        })
      ) {
        finalizeVictory(updatedSession, nextScore);
        return true;
      }

      // Check move limit reached without completing objective
      if (updatedSession.moveLimit !== null && nextMoves >= updatedSession.moveLimit) {
        finalizeGameOver(updatedSession, 'Out of moves!');
        return true;
      }

      // Check no remaining moves
      if (isGameOver(updatedSession.grid, updatedSession.tray)) {
        finalizeGameOver(updatedSession, 'No more valid placements!');
        return true;
      }

      return true;
    },
    [
      finalizeGameOver,
      finalizeVictory,
      isPaused,
      outcome,
      spawnFloating,
      state.activeSession,
      state.settings.vibrationEnabled,
      triggerClearAnimation,
    ]
  );

  const detonateBombAt = useCallback(
    (row: number, col: number): boolean => {
      const session = state.activeSession;
      if (!session || !bombArmed || outcome || isPaused) return false;
      const cost = GAME_CONFIG.powerUpCosts.bomb;
      if (state.coins < cost) {
        setBombArmed(false);
        return false;
      }

      const res = applyBombAt(session.grid, row, col);
      soundEngine.playBomb();
      triggerHaptic(state.settings.vibrationEnabled, 'clear');
      triggerClearAnimation(res.clearedCells, 2);
      spawnFloating('3×3 BLAST!', row, col, 'coral');
      setBombArmed(false);
      setActiveHint(null);

      const nextColorCleared =
        session.colorCleared +
        (session.objective?.targetColor ? res.clearedColorCounts[session.objective.targetColor] : 0);
      const nextItems = session.itemsCollected + res.collectedItems;
      const bonusScore = res.clearedCells.length * 15;
      const nextScore = session.score + bonusScore;

      const updatedSession: GameSession = {
        ...session,
        grid: res.grid,
        score: nextScore,
        colorCleared: nextColorCleared,
        itemsCollected: nextItems,
      };

      setState((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        activeSession: updatedSession,
      }));

      if (
        updatedSession.objective &&
        checkObjectiveComplete(updatedSession.objective, {
          score: nextScore,
          linesCleared: updatedSession.linesCleared,
          colorCleared: nextColorCleared,
          itemsCollected: nextItems,
          movesUsed: updatedSession.movesUsed,
        })
      ) {
        finalizeVictory(updatedSession, nextScore);
      }

      return true;
    },
    [
      bombArmed,
      finalizeVictory,
      isPaused,
      outcome,
      spawnFloating,
      state.activeSession,
      state.coins,
      state.settings.vibrationEnabled,
      triggerClearAnimation,
    ]
  );

  const usePowerUp = useCallback(
    (type: PowerUpType): boolean => {
      const session = state.activeSession;
      if (!session || outcome || isPaused) return false;
      const cost = GAME_CONFIG.powerUpCosts[type];
      if (state.coins < cost) return false;

      if (type === 'bomb') {
        soundEngine.playClick();
        setBombArmed((prev) => !prev);
        return true;
      }

      if (type === 'undo') {
        if (session.undoStack.length === 0) return false;
        const last = session.undoStack[session.undoStack.length - 1];
        soundEngine.playPowerUp();
        triggerHaptic(state.settings.vibrationEnabled, 'tap');
        setActiveHint(null);
        setBombArmed(false);
        setState((prev) => ({
          ...prev,
          coins: prev.coins - cost,
          activeSession: prev.activeSession
            ? {
                ...prev.activeSession,
                grid: last.grid,
                tray: last.tray,
                score: last.score,
                streak: last.streak,
                linesCleared: last.linesCleared,
                colorCleared: last.colorCleared,
                itemsCollected: last.itemsCollected,
                movesUsed: last.movesUsed,
                rngState: last.rngState,
                undoStack: prev.activeSession.undoStack.slice(0, -1),
              }
            : null,
        }));
        return true;
      }

      if (type === 'hint') {
        const best = findBestMove(session.grid, session.tray, session.objective ?? undefined);
        if (!best) return false;
        soundEngine.playPowerUp();
        triggerHaptic(state.settings.vibrationEnabled, 'tap');
        setBombArmed(false);
        setActiveHint(best);
        setState((prev) => ({ ...prev, coins: prev.coins - cost }));
        return true;
      }

      if (type === 'shuffle') {
        soundEngine.playPowerUp();
        triggerHaptic(state.settings.vibrationEnabled, 'tap');
        setActiveHint(null);
        setBombArmed(false);
        const rng = createRng(session.rngState ^ Date.now());
        const freshTray = generateSmartTray(session.grid, rng, {
          allowedPieceIds: session.allowedPieceIds,
          preferredColor: session.objective?.targetColor,
          uidPrefix: `sh-${Date.now()}`,
        });
        setState((prev) => ({
          ...prev,
          coins: prev.coins - cost,
          activeSession: prev.activeSession
            ? {
                ...prev.activeSession,
                tray: freshTray,
                rngState: rng.getState(),
              }
            : null,
        }));
        return true;
      }

      if (type === 'rotate') {
        soundEngine.playPowerUp();
        triggerHaptic(state.settings.vibrationEnabled, 'tap');
        setActiveHint(null);
        setBombArmed(false);
        setState((prev) => ({
          ...prev,
          coins: prev.coins - cost,
          activeSession: prev.activeSession
            ? {
                ...prev.activeSession,
                tray: prev.activeSession.tray.map((p) => (p.placed ? p : rotateTrayPieceCW(p))),
              }
            : null,
        }));
        return true;
      }

      return false;
    },
    [isPaused, outcome, state.activeSession, state.coins, state.settings.vibrationEnabled]
  );

  const reviveWithCoins = useCallback((): boolean => {
    const session = state.activeSession;
    if (!session || session.revivedOnce || state.coins < GAME_CONFIG.reviveCoinCost) {
      return false;
    }
    soundEngine.playPowerUp();
    triggerHaptic(state.settings.vibrationEnabled, 'clear');

    // Clear a central 4x4 safety zone and deal a fresh smart tray (+5 moves if move-limited)
    const cleared = cloneGrid(session.grid);
    const mid = Math.floor(cleared.length / 2);
    for (let r = mid - 2; r < mid + 2; r++) {
      for (let c = mid - 2; c < mid + 2; c++) {
        if (r >= 0 && r < cleared.length && c >= 0 && c < cleared.length) {
          cleared[r][c] = null;
        }
      }
    }
    const rng = createRng(session.rngState ^ 0xabcdef1);
    const freshTray = generateSmartTray(cleared, rng, {
      allowedPieceIds: session.allowedPieceIds,
      preferredColor: session.objective?.targetColor,
      uidPrefix: `rev-${Date.now()}`,
    });

    setOutcome(null);
    setState((prev) => ({
      ...prev,
      coins: prev.coins - GAME_CONFIG.reviveCoinCost,
      activeSession: prev.activeSession
        ? {
            ...prev.activeSession,
            grid: cleared,
            tray: freshTray,
            moveLimit:
              prev.activeSession.moveLimit !== null ? prev.activeSession.moveLimit + 6 : null,
            revivedOnce: true,
            rngState: rng.getState(),
          }
        : null,
    }));
    return true;
  }, [state.activeSession, state.coins, state.settings.vibrationEnabled]);

  const requestRewardedAd = useCallback(async (placement: RewardedAdPlacement) => {
    soundEngine.playClick();
    const result = await adService.showRewardedAd(placement);
    setAdModalInfo({ placement, result });
  }, []);

  const closeAdModal = useCallback(() => {
    setAdModalInfo(null);
  }, []);

  const claimDailyReward = useCallback((): { claimed: boolean; amount: number } => {
    const today = getLocalDateKey();
    if (state.daily.lastRewardClaimDateKey === today) {
      return { claimed: false, amount: 0 };
    }
    const nextStreak =
      state.daily.lastRewardClaimDateKey &&
      daysBetweenDateKeys(state.daily.lastRewardClaimDateKey, today) === 1
        ? state.daily.streakCount + 1
        : 1;
    const rewardIdx = (nextStreak - 1) % GAME_CONFIG.dailyStreakRewards.length;
    const amount = GAME_CONFIG.dailyStreakRewards[rewardIdx];

    soundEngine.playCoin();
    triggerHaptic(state.settings.vibrationEnabled, 'victory');

    setState((prev) => ({
      ...prev,
      coins: prev.coins + amount,
      daily: {
        ...prev.daily,
        streakCount: nextStreak,
        lastLoginDateKey: today,
        lastRewardClaimDateKey: today,
      },
    }));

    return { claimed: true, amount };
  }, [state.daily, state.settings.vibrationEnabled]);

  const openStarChest = useCallback((): { opened: boolean; amount: number } => {
    if (state.chestStars < GAME_CONFIG.chestRequiredStars) {
      return { opened: false, amount: 0 };
    }
    soundEngine.playCoin();
    triggerHaptic(state.settings.vibrationEnabled, 'victory');
    setState((prev) => ({
      ...prev,
      coins: prev.coins + GAME_CONFIG.chestCoinReward,
      chestStars: prev.chestStars - GAME_CONFIG.chestRequiredStars,
    }));
    return { opened: true, amount: GAME_CONFIG.chestCoinReward };
  }, [state.chestStars, state.settings.vibrationEnabled]);

  const toggleSetting = useCallback((key: 'soundEnabled' | 'musicEnabled' | 'vibrationEnabled') => {
    soundEngine.unlock();
    soundEngine.playClick();
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        [key]: !prev.settings[key],
      },
    }));
  }, []);

  const setGridSizeSetting = useCallback((size: 8 | 10) => {
    soundEngine.playClick();
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        gridSize: size,
      },
    }));
  }, []);

  const resetAllProgress = useCallback(() => {
    clearPersistedState();
    setOutcome(null);
    setIsPaused(false);
    setActiveHint(null);
    setBombArmed(false);
    setState(createDefaultState());
    setScreen('home');
  }, []);

  const exitToMenu = useCallback((destination: ScreenName = 'home') => {
    soundEngine.playClick();
    setIsPaused(false);
    setOutcome(null);
    setActiveHint(null);
    setBombArmed(false);
    setScreen(destination);
  }, []);

  const nextAdventureLevel = useCallback(() => {
    if (outcome?.levelNumber) {
      startAdventureLevel(Math.min(GAME_CONFIG.totalAdventureLevels, outcome.levelNumber + 1));
    } else {
      startAdventureLevel(state.highestUnlockedLevel);
    }
  }, [outcome, startAdventureLevel, state.highestUnlockedLevel]);

  const restartCurrentGame = useCallback(() => {
    const mode = outcome?.mode ?? state.activeSession?.mode ?? 'classic';
    const levelNumber = outcome?.levelNumber ?? state.activeSession?.levelNumber ?? 1;
    if (mode === 'classic') startClassicGame(true);
    else if (mode === 'daily') startDailyChallenge();
    else startAdventureLevel(levelNumber);
  }, [outcome, startAdventureLevel, startClassicGame, startDailyChallenge, state.activeSession]);

  const value: GameContextValue = {
    state,
    screen,
    setScreen,
    isPaused,
    setIsPaused,
    showSettings,
    setShowSettings,
    showTrophies,
    setShowTrophies,
    adModalInfo,
    closeAdModal,
    outcome,
    activeHint,
    bombArmed,
    setBombArmed,
    recentPlacedCells,
    clearEffect,
    floatingEvents,
    totalStars,
    startClassicGame,
    startAdventureLevel,
    startDailyChallenge,
    resumeSavedSession,
    placeTrayPieceOnBoard,
    detonateBombAt,
    usePowerUp,
    reviveWithCoins,
    requestRewardedAd,
    claimDailyReward,
    openStarChest,
    toggleSetting,
    setGridSizeSetting,
    resetAllProgress,
    exitToMenu,
    nextAdventureLevel,
    restartCurrentGame,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
