/**
 * Application & Commercial Compliance Configuration
 *
 * School Build / Ad-Free Toggle:
 *   - Build-time env flags:
 *       VITE_SCHOOL_BUILD=true   -> forces ad-free school build (all ad adapters replaced by NoOpSchoolAdapter)
 *       VITE_ADS_ENABLED=false   -> disables ads cleanly
 *   - Runtime Parent-Gated Override:
 *       Parents/teachers can also toggle School (Ad-Free) Mode inside Parent Settings (behind Parental Gate).
 */

export interface ChildDirectedAdPolicy {
  readonly childDirectedTreatment: true;
  readonly tagUnderAgeOfConsent: true;
  readonly nonPersonalizedOnly: true;
  readonly maxAdContentRating: 'G';
  readonly collectPersistentDeviceIds: false;
  readonly behavioralTracking: false;
  readonly interruptActiveGameplay: false;
}

export const STRICT_CHILD_AD_POLICY: ChildDirectedAdPolicy = Object.freeze({
  childDirectedTreatment: true,
  tagUnderAgeOfConsent: true,
  nonPersonalizedOnly: true,
  maxAdContentRating: 'G',
  collectPersistentDeviceIds: false,
  behavioralTracking: false,
  interruptActiveGameplay: false,
});

const SCHOOL_OVERRIDE_KEY = 'liberty_quest_school_mode_v1';

function readBoolEnv(val: unknown, fallback: boolean): boolean {
  if (val === undefined || val === null || val === '') return fallback;
  const s = String(val).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(s)) return true;
  if (['0', 'false', 'no', 'off'].includes(s)) return false;
  return fallback;
}

export function isBuildTimeSchoolMode(): boolean {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  const schoolBuild = readBoolEnv(env.VITE_SCHOOL_BUILD, false);
  const adsEnabled = readBoolEnv(env.VITE_ADS_ENABLED, true);
  return schoolBuild || !adsEnabled;
}

export function isSchoolAdFreeMode(): boolean {
  if (isBuildTimeSchoolMode()) return true;
  try {
    return localStorage.getItem(SCHOOL_OVERRIDE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSchoolAdFreeMode(enabled: boolean): void {
  try {
    localStorage.setItem(SCHOOL_OVERRIDE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}
