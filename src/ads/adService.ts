export type RewardedAdPlacement = 'revive' | 'bonus_coins';

export interface RewardedAdResult {
  completed: boolean;
  placement: RewardedAdPlacement;
  provider: 'web-noop' | 'capacitor-admob';
  message: string;
}

export interface BannerAdOptions {
  position: 'top' | 'bottom';
  visible: boolean;
}

export interface AdService {
  readonly isNativeAvailable: boolean;
  showRewardedAd(placement: RewardedAdPlacement): Promise<RewardedAdResult>;
  showBanner(options: BannerAdOptions): Promise<void>;
}

/**
 * Web no-op AdService implementation.
 * Never simulates fake ad impressions or fake ad revenue.
 * On native Android builds, swap this instance with a Capacitor AdMob bridge
 * following README-ADMOB.md.
 */
class WebNoOpAdService implements AdService {
  readonly isNativeAvailable = false;

  async showRewardedAd(placement: RewardedAdPlacement): Promise<RewardedAdResult> {
    return {
      completed: false,
      placement,
      provider: 'web-noop',
      message:
        'Rewarded ads are only served in native Android builds via AdMob. Web preview uses a no-op placeholder.',
    };
  }

  async showBanner(_options: BannerAdOptions): Promise<void> {
    // Intentional no-op on web PWA
  }
}

export const adService: AdService = new WebNoOpAdService();
