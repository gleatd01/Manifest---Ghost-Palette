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
 * Isolated Child-Safe Ad Provider Interface for COPPA / Google Play Families / Apple Kids.
 * Plug in any certified families SDK adapter by implementing this interface using `STRICT_CHILD_AD_POLICY`.
 */
export interface ChildSafeAdAdapter {
  readonly providerName: string;
  initialize(policy: ChildDirectedAdPolicy): void;
  getBannerCreative(placement: 'map_banner'): ContextualAdCreative | null;
  requestGradeTransitionInterstitial(completedGradeNumber: number): ContextualAdCreative | null;
  destroy(): void;
}

class NoOpSchoolAdapter implements ChildSafeAdAdapter {
  public readonly providerName = 'SchoolBuild-NoOp';
  public initialize(): void {}
  public getBannerCreative(): null { return null; }
  public requestGradeTransitionInterstitial(): null { return null; }
  public destroy(): void {}
}

class ContextualKidsAdapter implements ChildSafeAdAdapter {
  public readonly providerName = 'COPPA-Contextual-Wrapper';
  private policy: ChildDirectedAdPolicy = STRICT_CHILD_AD_POLICY;
  private lastInterstitialAt = 0;
  private readonly minCooldownMs = 45_000;

  private readonly banners: Omit<ContextualAdCreative, 'placement' | 'policy'>[] = [
    {
      id: 'math_banner_1',
      sponsorLabel: 'Contextual Family Ad · G-Rated',
      headline: 'Hands-On STEM Kits & Family Logic Puzzles',
      body: 'Contextual educational placement — zero device IDs or behavioral tracking.',
      badge: 'COPPA-SAFE'
    }
  ];

  private readonly interstitials: Omit<ContextualAdCreative, 'placement' | 'policy'>[] = [
    {
      id: 'math_inter_1',
      sponsorLabel: 'Between-Grade Contextual Break · G-Rated',
      headline: 'Family Math Games & Graphing Tools for Young Learners',
      body: 'Shown only between completed grade levels—never during active problem solving or boss exams.',
      badge: 'COPPA & FAMILIES COMPLIANT'
    },
    {
      id: 'math_inter_2',
      sponsorLabel: 'Between-Grade Contextual Break · G-Rated',
      headline: 'Ad-Free Classroom Mode Available',
      body: 'Schools can disable all ads via Parent Settings or build with VITE_SCHOOL_BUILD=true.',
      badge: 'CONTEXTUAL ONLY'
    }
  ];

  public initialize(policy: ChildDirectedAdPolicy): void {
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
    return { ...this.banners[0], placement, policy: this.policy };
  }

  public requestGradeTransitionInterstitial(completedGradeNumber: number): ContextualAdCreative | null {
    const now = Date.now();
    if (now - this.lastInterstitialAt < this.minCooldownMs) return null;
    this.lastInterstitialAt = now;
    const pick = this.interstitials[completedGradeNumber % this.interstitials.length];
    return { ...pick, placement: 'grade_transition_interstitial', policy: this.policy };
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

  public getProviderName(): string {
    return this.adapter.providerName;
  }

  public getMapBanner(): ContextualAdCreative | null {
    if (isSchoolAdFreeMode()) return null;
    return this.adapter.getBannerCreative('map_banner');
  }

  public requestPostGradeInterstitial(completedGradeNumber: number, isActiveGameplay: boolean): ContextualAdCreative | null {
    if (isActiveGameplay || isSchoolAdFreeMode()) return null;
    return this.adapter.requestGradeTransitionInterstitial(completedGradeNumber);
  }
}

export const adManager = new AdManager();
