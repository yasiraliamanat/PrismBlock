# PrismBlock — Tactile Block Puzzle PWA

PrismBlock is a mobile-first block puzzle game built with Vite, React, TypeScript (strict mode), Tailwind CSS, Web Audio API synthesis, and `vite-plugin-pwa`.

## Features

- **Classic Mode**: Endless play on an 8×8 (or 10×10 in Settings) grid with best score tracking, multi-line combos, streak multipliers, and in-progress save/restore on reload.
- **Adventure Mode (10,000 Procedural Levels)**: Deterministically generated from a Mulberry32 PRNG (`generateLevel(n)`), featuring 5 objective types (`score`, `lines`, `color`, `collect`, `survive`), breather stages every 10th level, boss stages every 50th level, 1–3 star ratings, and a paginated pyramid map (96 levels per page).
- **Daily Challenge & Streak**: Date-seeded puzzle shared globally per local calendar day, plus a 7-day login streak reward and Star Chest.
- **Power-Ups**: Undo, Hint (heuristic best-move solver), 3×3 Bomb, Shuffle Tray, and Rotate Pieces.
- **Audio & Haptics**: Procedural Web Audio API sound effects, ambient music loop, mute toggles, and `navigator.vibrate` haptics.
- **PWA & Offline Support**: Web App Manifest, Service Worker precaching via Workbox, iOS Safari `apple-touch-icon.png`, offline mode indicator, and in-app install prompt.

## Scripts

```bash
# Install dependencies
npm install

# Run development server (port 3000)
npm run dev

# Run TypeScript strict type-check
npm run lint

# Run Vitest unit tests
npm test

# Verify solvability across sampled Adventure & Daily levels
npm run verify:levels

# Build production bundle & PWA Service Worker
npm run build
```

## Capacitor & Android APK Packaging

A `capacitor.config.ts` file is included at the repository root (`appId: com.prismblock.puzzle`, `webDir: dist`).

1. Install Capacitor packages locally:
   ```bash
   npm install @capacitor/core
   npm install -D @capacitor/cli
   ```
2. Build the web bundle:
   ```bash
   npm run build
   ```
3. Add and sync the Android project:
   ```bash
   npx cap add android
   npx cap sync android
   ```
4. Open in Android Studio to sign and build an APK or AAB:
   ```bash
   npx cap open android
   ```
5. For rewarded and banner ads on native Android, follow [README-ADMOB.md](./README-ADMOB.md).

## Known Limitations

- **Web AdMob Placeholder**: `src/ads/adService.ts` intentionally provides a no-op web implementation (`WebNoOpAdService`) and never simulates ad impressions or fake revenue. Real rewarded ads require compiling the Android wrapper with `@capacitor-community/admob`.
- **Client-Only Storage**: Progress, coins, stars, and high scores are stored locally in `localStorage` (`prismblock.save.v1`). Clearing browser site data removes local progress unless backed up.
- **Audio Unlock**: Browsers require a user tap/click before Web Audio API playback begins; sound and ambient music automatically unlock on your first interaction.
