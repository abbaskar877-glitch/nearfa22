import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { getLocalAdDateKey, MAX_KEYS } from "./stageKeys";

export const REWARDED_AD_TARGET_URL =
  "https://araplhn.org/4/d34338c2a73632e22bfe619b7744931e";
export const REWARDED_AD_MIN_DURATION_MS = 15_000;
export const REWARDED_AD_SESSION_KEY = "nearfa-rewarded-ad-session-v1";

export interface RewardedAdClickRecord {
  startedAt: number;
  dateKey: string;
}

export type RewardedAdReturnCheck =
  | { status: "none" }
  | { status: "too_short"; elapsedMs: number }
  | { status: "ready"; elapsedMs: number; dateKey: string };

export function readRewardedAdClick(): RewardedAdClickRecord | null {
  try {
    const raw = localStorage.getItem(REWARDED_AD_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RewardedAdClickRecord>;
    if (
      !parsed ||
      typeof parsed.startedAt !== "number" ||
      !Number.isFinite(parsed.startedAt) ||
      typeof parsed.dateKey !== "string"
    ) {
      return null;
    }
    return {
      startedAt: parsed.startedAt,
      dateKey: parsed.dateKey,
    };
  } catch {
    return null;
  }
}

export function clearRewardedAdClick(): void {
  try {
    localStorage.removeItem(REWARDED_AD_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Saves current timestamp to localStorage and immediately opens the ad URL
 * synchronously inside the click handler so browsers do not block the popup.
 */
export function startRewardedAdClick(dateKey: string): void {
  const record: RewardedAdClickRecord = {
    startedAt: Date.now(),
    dateKey,
  };
  try {
    localStorage.setItem(REWARDED_AD_SESSION_KEY, JSON.stringify(record));
  } catch {
    // ignore storage quota errors
  }

  try {
    window.open(REWARDED_AD_TARGET_URL, "_blank", "noopener,noreferrer");
  } catch {
    // ignore window.open errors
  }
}

export function consumeRewardedAdOnReturn(now = Date.now()): RewardedAdReturnCheck {
  const record = readRewardedAdClick();
  if (!record) return { status: "none" };

  clearRewardedAdClick();

  const elapsedMs = Math.max(0, now - record.startedAt);
  if (elapsedMs < REWARDED_AD_MIN_DURATION_MS) {
    return { status: "too_short", elapsedMs };
  }
  return {
    status: "ready",
    elapsedMs,
    dateKey: record.dateKey,
  };
}

export function useRewardedAdWatch({
  isDailyAdLimitReached,
  maxDailyAds,
  rewardFromAd,
}: {
  isDailyAdLimitReached: boolean;
  maxDailyAds: number;
  rewardFromAd: () => {
    state: { keys: number };
    added: number;
    limitReached: boolean;
  };
}) {
  const rewardRef = useRef(rewardFromAd);
  rewardRef.current = rewardFromAd;

  const maxDailyRef = useRef(maxDailyAds);
  maxDailyRef.current = maxDailyAds;

  useEffect(() => {
    clearRewardedAdClick();

    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;

      const check = consumeRewardedAdOnReturn();
      if (check.status === "none") return;

      if (check.status === "too_short") {
        toast.error("ابقَ مدة أطول وارجع");
        return;
      }

      const res = rewardRef.current();
      if (res.limitReached) {
        toast.error(
          `وصلت للحد الأقصى لمشاهدة الإعلانات اليوم (${maxDailyRef.current}/${maxDailyRef.current}).`,
        );
        return;
      }

      if (res.added > 0) {
        toast.success("حصلت على مفتاحين");
      } else {
        toast.info(`حصلت على مفتاحين (رصيدك ممتلئ ${MAX_KEYS}/${MAX_KEYS})`);
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return useCallback(() => {
    if (isDailyAdLimitReached) {
      toast.error(
        `وصلت للحد الأقصى لمشاهدة الإعلانات اليوم (${maxDailyAds}/${maxDailyAds}). حاول غداً أو انتظر المفتاح المجاني كل 15 دقيقة.`,
      );
      return;
    }
    startRewardedAdClick(getLocalAdDateKey());
  }, [isDailyAdLimitReached, maxDailyAds]);
}
