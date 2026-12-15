import { describe, expect, it } from 'vitest';
import { generateDailyChallenge, generateLevel } from './levels';
import { verifyLevelSolvability } from './solver';

describe('PrismBlock Adventure & Daily Level Generator', () => {
  it('generates deterministic levels across repeated calls and distinct levels per index', () => {
    const l1a = generateLevel(1, 8);
    const l1b = generateLevel(1, 8);
    const l250 = generateLevel(250, 8);
    const l10000 = generateLevel(10000, 8);

    expect(l1a).toEqual(l1b);
    expect(l1a.seed).not.toBe(l250.seed);
    expect(l10000.levelNumber).toBe(10000);
    expect(generateLevel(15000, 8).levelNumber).toBe(10000);
    expect(generateLevel(0, 8).levelNumber).toBe(1);
  });

  it('marks breather levels every 10th and boss levels every 50th', () => {
    const l10 = generateLevel(10, 8);
    const l50 = generateLevel(50, 8);
    const l100 = generateLevel(100, 8);

    expect(l10.isBreather).toBe(true);
    expect(l10.isBoss).toBe(false);

    expect(l50.isBoss).toBe(true);
    expect(l50.isBreather).toBe(false);

    expect(l100.isBoss).toBe(true);
    expect(l100.isBreather).toBe(false);
  });

  it('generates identical daily challenge for the same date key', () => {
    const d1 = generateDailyChallenge('2026-12-15', 8);
    const d2 = generateDailyChallenge('2026-12-15', 8);
    const d3 = generateDailyChallenge('2026-12-16', 8);

    expect(d1).toEqual(d2);
    expect(d1.seed).not.toBe(d3.seed);
  });

  it('passes solvability simulation across sampled early, breather, boss, and late stages', () => {
    const sample = [1, 2, 3, 5, 10, 20, 44, 50, 100, 500, 882, 2500, 5037, 7500, 10000];
    for (const lvlNum of sample) {
      const config = generateLevel(lvlNum, 8);
      const report = verifyLevelSolvability(config, 120);
      expect(report.solvable, `Level ${lvlNum} failed: ${report.reason}`).toBe(true);
    }
  });
});
