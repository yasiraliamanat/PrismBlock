# PrismBlock Android AdMob Integration Guide

PrismBlock separates ad presentation behind the `AdService` interface in `src/ads/adService.ts` (`showRewardedAd()` and `showBanner()`). On the web PWA, `WebNoOpAdService` is a strict no-op placeholder that never simulates ad views or revenue.

## 1. Install the Capacitor AdMob Plugin

After adding Android with Capacitor (`npx cap add android`):

```bash
npm install @capacitor-community/admob
npx cap sync android
```

## 2. Configure `AndroidManifest.xml`

Add your AdMob Application ID inside `<application>` in `android/app/src/main/AndroidManifest.xml` (use Google's official test App ID during development):

```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-3940256099942544~3347511713"/>
```

> Replace `ca-app-pub-3940256099942544~3347511713` with your production AdMob App ID before releasing to Google Play.

## 3. Official Google Test Ad Unit IDs (Android)

Never test with live production ad unit IDs during development:

- **Rewarded Ad (Test)**: `ca-app-pub-3940256099942544/5224354917`
- **Banner Ad (Test)**: `ca-app-pub-3940256099942544/6300978111`

## 4. Implementing the Native `AdService`

Create a native implementation (e.g., `src/ads/nativeAdService.ts`) that checks `Capacitor.isNativePlatform()` and delegates to `@capacitor-community/admob`:

```typescript
import { AdMob, BannerAdPosition, BannerAdSize, RewardAdPluginEvents } from '@capacitor-community/admob';
import { Capacitor } from '@capacitor/core';
import type { AdService, BannerAdOptions, RewardedAdPlacement, RewardedAdResult } from './adService';

export async function initNativeAdMob() {
  if (!Capacitor.isNativePlatform()) return;
  await AdMob.initialize({
    initializeForTesting: true,
  });
}
```

Wait for `RewardAdPluginEvents.Rewarded` before granting the revive or bonus coins, and handle `FailedToLoad` / `Dismissed` gracefully without rewarding uncompleted views.

## 5. User Messaging Platform (UMP) Consent & Policy Notes

- **EEA / UK / US State Privacy**: Call `AdMob.requestConsentInfo()` and `AdMob.showConsentForm()` via the UMP SDK before loading ads for users in regions requiring GDPR/UMP consent.
- **Families / COPPA Policy**: If targeting children, configure `tagForChildDirectedTreatment` and `maxAdContentRating: 'G'` in `AdMob.initialize()`.
- **No Incentivized Clicks**: Rewarded placements (`revive`, `bonus_coins`) must always be strictly opt-in, clearly labeled, and never triggered unexpectedly during gameplay.
