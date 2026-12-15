export const GAME_CONFIG = {
  /** Default grid dimension (8x8). Change to 10 for 10x10 default, or toggle in Settings. */
  defaultGridSize: 8 as 8 | 10,
  supportedGridSizes: [8, 10] as const,
  totalAdventureLevels: 10_000,
  levelsPerMapPage: 96,
  maxLives: 5,
  lifeRegenMs: 20 * 60 * 1000, // 20 minutes per heart
  startingCoins: 250,
  reviveCoinCost: 100,
  reviveAdRewardCoins: 80,
  chestRequiredStars: 15,
  chestCoinReward: 120,
  powerUpCosts: {
    undo: 35,
    hint: 25,
    bomb: 60,
    shuffle: 30,
    rotate: 20,
  },
  dailyStreakRewards: [40, 60, 80, 100, 140, 180, 300] as const,
} as const;
