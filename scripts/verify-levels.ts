import { generateDailyChallenge, generateLevel } from '../src/game/levels';
import { verifyLevelSolvability } from '../src/game/solver';

function runBatch() {
  const sampleLevels = [
    1, 2, 3, 4, 5, 10, 15, 20, 25, 30, 40, 50,
    75, 100, 150, 250, 500, 1000, 2500, 5000, 7500, 9999, 10000,
  ];

  // Also test 50 sequential levels 1..50 and 30 random seeds across 1..10000
  const allLevels = new Set<number>(sampleLevels);
  for (let i = 1; i <= 50; i++) allLevels.add(i);
  for (let i = 51; i <= 10000; i += 277) allLevels.add(i);

  let passed = 0;
  let failed = 0;
  const failures: string[] = [];

  for (const n of Array.from(allLevels).sort((a, b) => a - b)) {
    const lvl = generateLevel(n, 8);
    const report = verifyLevelSolvability(lvl, 120);
    if (report.solvable) {
      passed++;
    } else {
      failed++;
      failures.push(`Level ${n} (${lvl.objective.label}, limit=${lvl.moveLimit}): ${report.reason}`);
    }
  }

  // Test Daily Challenge seeds
  const dailyDates = ['2026-12-15', '2026-12-16', '2027-01-01', '2027-06-15'];
  for (const dateKey of dailyDates) {
    const daily = generateDailyChallenge(dateKey, 8);
    const report = verifyLevelSolvability(daily, 120);
    if (report.solvable) {
      passed++;
    } else {
      failed++;
      failures.push(`Daily ${dateKey}: ${report.reason}`);
    }
  }

  console.log(`Level solvability batch: ${passed} passed, ${failed} failed.`);
  if (failures.length > 0) {
    console.error('Failures:\n' + failures.join('\n'));
    process.exit(1);
  }
}

runBatch();
