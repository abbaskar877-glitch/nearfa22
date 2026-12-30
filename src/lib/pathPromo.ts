/**
 * 48-Hour Launch Open-Access Rule for learning paths.
 *
 * For 48 hours from launch (`2026-12-30T14:40:40Z` -> `2027-01-01T14:40:40Z`),
 * the first 18 stages (1..18, 0-based indices 0..17) are unlocked for everyone.
 * Any user who accesses the app during this window gets a permanent grant saved
 * locally (and scoped per signed-in user id if available) so their first 18
 * stages remain open forever even after the 48-hour window closes.
 *
 * Brand-new users joining AFTER the 48-hour window closes start at stage 1
 * and unlock stages progressively based on their real completion progress.
 * Anyone who reaches stage 19, 20, etc. always keeps their progress permanently.
 */

export const PROMO_OPEN_STAGES_COUNT = 18;
export const PROMO_WINDOW_START_MS = Date.parse("2026-12-30T14:40:40.000Z");
export const PROMO_WINDOW_DURATION_MS = 48 * 60 * 60 * 1000;
export const PROMO_WINDOW_END_MS = PROMO_WINDOW_START_MS + PROMO_WINDOW_DURATION_MS;

const PROMO_STORAGE_KEY = "nearfa-path-promo18-v1";

interface PromoGrantRecord {
  granted: boolean;
  grantedAt: number;
  stages: number;
}

function getScopedPromoKey(userId?: string | null): string {
  const safeUid = typeof userId === "string" && userId.trim() ? userId.trim() : "guest";
  return `${PROMO_STORAGE_KEY}:${safeUid}`;
}

function readGrantRecord(key: string): PromoGrantRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PromoGrantRecord>;
    if (parsed && parsed.granted === true) {
      return {
        granted: true,
        grantedAt: Number(parsed.grantedAt) || Date.now(),
        stages: Math.max(PROMO_OPEN_STAGES_COUNT, Number(parsed.stages) || PROMO_OPEN_STAGES_COUNT),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveGrantRecord(key: string): void {
  if (typeof window === "undefined") return;
  try {
    const record: PromoGrantRecord = {
      granted: true,
      grantedAt: Date.now(),
      stages: PROMO_OPEN_STAGES_COUNT,
    };
    window.localStorage.setItem(key, JSON.stringify(record));
  } catch {
    // ignore storage errors
  }
}

export function isPromoWindowActive(nowMs = Date.now()): boolean {
  return nowMs <= PROMO_WINDOW_END_MS;
}

export function getPromoRemainingHours(nowMs = Date.now()): number {
  const diff = PROMO_WINDOW_END_MS - nowMs;
  if (diff <= 0) return 0;
  return Math.max(1, Math.ceil(diff / (60 * 60 * 1000)));
}

/**
 * Checks whether the current user is eligible for the permanent 18-stage unlock.
 * Automatically stamps the permanent grant if called while the 48h window is open.
 */
export function hasPromo18Unlock(userId?: string | null, nowMs = Date.now()): boolean {
  const scopedKey = getScopedPromoKey(userId);
  const existingScoped = readGrantRecord(scopedKey);
  if (existingScoped?.granted) return true;

  // Also honor legacy/device-wide grant recorded during the 48h window
  const existingDevice = readGrantRecord(PROMO_STORAGE_KEY);
  if (existingDevice?.granted) {
    if (userId) saveGrantRecord(scopedKey);
    return true;
  }

  // Within the 48-hour launch window: grant & lock in permanently!
  if (isPromoWindowActive(nowMs)) {
    saveGrantRecord(PROMO_STORAGE_KEY);
    if (userId) saveGrantRecord(scopedKey);
    return true;
  }

  return false;
}

export function getPromoUnlockedStageCount(userId?: string | null): number {
  return hasPromo18Unlock(userId) ? PROMO_OPEN_STAGES_COUNT : 0;
}

export function getPromoRemainingLabelAr(nowMs = Date.now()): string | null {
  const diff = PROMO_WINDOW_END_MS - nowMs;
  if (diff <= 0) return null;
  const totalHours = Math.floor(diff / (60 * 60 * 1000));
  const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
  if (totalHours >= 24) {
    const days = Math.floor(totalHours / 24);
    const hrs = totalHours % 24;
    return hrs > 0 ? `${days}ي ${hrs}س` : `${days} يوم`;
  }
  if (totalHours >= 1) {
    return `${totalHours}س ${mins}د`;
  }
  return `${Math.max(1, mins)} دقيقة`;
}
