import {
  ChildDirectedAdPolicy,
  STRICT_CHILD_AD_POLICY,
  isSchoolAdFreeMode,
} from '../config/appConfig';

export type AdPlacement = 'map_banner' | 'grade_transition_interstitial';

export interface ContextualAdCreative {
  id: string;
  placement: AdPlacement;
  sponsorLabel: string;
  headline: string;
  body: string;
  badge: string;
  policy: ChildDirectedAdPolicy;
}

/**
 * Isolated Child-Safe Ad Provider Interface.
 *
 * To connect a certified Google Play Families / Apple Kids / COPPA SDK
 * (e.g., Google AdMob Families, SuperAwesome, or Kidoz), implement this interface
 * and pass `STRICT_CHILD_AD_POLICY` verbatim to the SDK request config:
 *   - npa = 1 (non-personalized ads only)
 *   - tagForChildDirectedTreatment = true
 *   - tagForUnderAgeOfConsent = true
 *   - maxAdContentRating = 'G'
 *   - No IDFA / AAID / persistent device identifiers
 */
export interface ChildSafeAdAdapter {
  readonly providerName: string;
  initialize(policy: ChildDirectedAdPolicy): void;
  getBannerCreative(placement: 'map_banner'): ContextualAdCreative | null;
  requestGradeTransitionInterstitial(completedGradeNumber: number): ContextualAdCreative | null;
  destroy(): void;
}

/**
 * No-Op Adapter used automatically in Ad-Free School Builds (`VITE_SCHOOL_BUILD=true`
 * or Parent-Gated School Mode). Zero network requests, zero UI slots rendered.
 */
class NoOpSchoolAdapter implements ChildSafeAdAdapter {
  public readonly providerName = 'SchoolBuild-NoOp';
  public initialize(): void {}
  public getBannerCreative(): null { return null; }
  public requestGradeTransitionInterstitial(): null { return null; }
  public destroy(): void {}
}

/**
 * Contextual, Non-Personalized, Child-Directed Web Adapter.
 * Zero tracking, zero cookies, zero device IDs; strictly contextual family/education creatives.
 * Never interrupts active quizzes or boss exams — interstitials only fire between grade transitions.
 */
class ContextualKidsAdapter implements ChildSafeAdAdapter {
  public readonly providerName = 'COPPA-Contextual-Wrapper';
  private policy: ChildDirectedAdPolicy = STRICT_CHILD_AD_POLICY;
  private lastInterstitialAt = 0;
  private readonly minCooldownMs = 45_000;

  private readonly bannerPool: Omit<ContextualAdCreative, 'placement' | 'policy'>[] = [
    {
      id: 'ctx_banner_1',
      sponsorLabel: 'Contextual Family Ad · G-Rated',
      headline: 'Explore Historic National Parks & Living Museums',
      body: 'Contextual educational message — no tracking or personalized data used.',
      badge: 'COPPA-SAFE'
    },
    {
      id: 'ctx_banner_2',
      sponsorLabel: 'Contextual Family Ad · G-Rated',
      headline: 'Family Library Week: Discover Biographies & History Atlases',
      body: 'Non-personalized contextual placement configured for child-directed compliance.',
      badge: 'NON-PERSONALIZED'
    }
  ];

  private readonly interstitialPool: Omit<ContextualAdCreative, 'placement' | 'policy'>[] = [
    {
      id: 'ctx_inter_1',
      sponsorLabel: 'Between-Grade Contextual Break · G-Rated',
      headline: 'Family History Trivia & Educational Books',
      body: 'Shown only between completed grade levels—never during active lessons or exams. Zero device IDs or behavioral tracking.',
      badge: 'COPPA & FAMILIES COMPLIANT'
    },
    {
      id: 'ctx_inter_2',
      sponsorLabel: 'Between-Grade Contextual Break · G-Rated',
      headline: 'Support Ad-Free Classroom Learning',
      body: 'Schools and families can toggle Ad-Free School Build mode via Parent Settings or VITE_SCHOOL_BUILD=true.',
      badge: 'CONTEXTUAL ONLY'
    }
  ];

  public initialize(policy: ChildDirectedAdPolicy): void {
    // Enforce invariant policy flags regardless of caller
    this.policy = {
      ...policy,
      childDirectedTreatment: true,
      tagUnderAgeOfConsent: true,
      nonPersonalizedOnly: true,
      maxAdContentRating: 'G',
      collectPersistentDeviceIds: false,
      behavioralTracking: false,
      interruptActiveGameplay: false,
    };
  }

  public getBannerCreative(placement: 'map_banner'): ContextualAdCreative | null {
    const pick = this.bannerPool[0];
    return { ...pick, placement, policy: this.policy };
  }

  public requestGradeTransitionInterstitial(completedGradeNumber: number): ContextualAdCreative | null {
    const now = Date.now();
    if (now - this.lastInterstitialAt < this.minCooldownMs) {
      return null;
    }
    this.lastInterstitialAt = now;
    const pick = this.interstitialPool[completedGradeNumber % this.interstitialPool.length];
    return {
      ...pick,
      placement: 'grade_transition_interstitial',
      policy: this.policy,
    };
  }

  public destroy(): void {}
}

class AdManager {
  private adapter: ChildSafeAdAdapter;

  constructor() {
    this.adapter = this.resolveAdapter();
    this.adapter.initialize(STRICT_CHILD_AD_POLICY);
  }

  private resolveAdapter(): ChildSafeAdAdapter {
    return isSchoolAdFreeMode() ? new NoOpSchoolAdapter() : new ContextualKidsAdapter();
  }

  public refreshConfig(): void {
    this.adapter.destroy();
    this.adapter = this.resolveAdapter();
    this.adapter.initialize(STRICT_CHILD_AD_POLICY);
  }

  public isAdsActive(): boolean {
    return !isSchoolAdFreeMode();
  }

  public getProviderName(): string {
    return this.adapter.providerName;
  }

  public getMapBanner(): ContextualAdCreative | null {
    if (isSchoolAdFreeMode()) return null;
    return this.adapter.getBannerCreative('map_banner');
  }

  /**
   * Interstitials may ONLY be requested on grade completion transitions — NEVER mid-question or mid-boss.
   */
  public requestPostGradeInterstitial(completedGradeNumber: number, isActiveGameplay: boolean): ContextualAdCreative | null {
    if (isActiveGameplay || isSchoolAdFreeMode()) return null;
    return this.adapter.requestGradeTransitionInterstitial(completedGradeNumber);
  }
}

export const adManager = new AdManager();
