import { useCallback, useEffect, useState } from "react";
import {
  addBonusNormalKeys,
  addGems,
  addGoldenKeys,
  addVouchers,
  getLocalAdDateKey,
} from "./stageKeys";

export type DailyRewardType = "normalKey" | "goldenKey" | "gem" | "voucher";

export interface DailyRewardSpec {
  day: number;
  type: DailyRewardType;
  amount: number;
  labelAr: string;
  shortAr: string;
  labelEn: string;
  shortEn: string;
  isMilestone?: boolean;
}

export interface DailyCheckInState {
  streak: number;
  lastClaimDate: string | null;
  totalClaims: number;
}

export const DAILY_CHECKIN_STORAGE_KEY = "nearfa-daily-checkin-v1";
export const DAILY_CHECKIN_EVENT = "nearfa-daily-checkin-change";

const REWARD_CYCLE: Array<Omit<DailyRewardSpec, "day" | "isMilestone">> = [
  {
    type: "normalKey",
    amount: 2,
    labelAr: "مفتاحان عاديان",
    shortAr: "2 مفتاح",
    labelEn: "2 Normal Keys",
    shortEn: "2 Keys",
  },
  {
    type: "gem",
    amount: 1,
    labelAr: "جوهرة واحدة",
    shortAr: "1 جوهرة",
    labelEn: "1 Gem",
    shortEn: "1 Gem",
  },
  {
    type: "voucher",
    amount: 1,
    labelAr: "قسيمة واحدة",
    shortAr: "1 قسيمة",
    labelEn: "1 Voucher",
    shortEn: "1 Voucher",
  },
  {
    type: "normalKey",
    amount: 1,
    labelAr: "مفتاح عادي",
    shortAr: "1 مفتاح",
    labelEn: "1 Normal Key",
    shortEn: "1 Key",
  },
  {
    type: "gem",
    amount: 2,
    labelAr: "جوهرتان",
    shortAr: "2 جوهرة",
    labelEn: "2 Gems",
    shortEn: "2 Gems",
  },
  {
    type: "voucher",
    amount: 2,
    labelAr: "قسيمتان",
    shortAr: "2 قسيمة",
    labelEn: "2 Vouchers",
    shortEn: "2 Vouchers",
  },
  {
    type: "goldenKey",
    amount: 1,
    labelAr: "مفتاح ذهبي!",
    shortAr: "1 ذهبي",
    labelEn: "1 Golden Key!",
    shortEn: "1 Gold",
  },
];

/**
 * Infinite reward schedule: works for day 1, day 7, day 365, day 10,000+ forever.
 */
export function getRewardForDay(day: number): DailyRewardSpec {
  const safeDay = Math.max(1, Math.floor(day));
  const slot = REWARD_CYCLE[(safeDay - 1) % REWARD_CYCLE.length];
  return {
    ...slot,
    day: safeDay,
    isMilestone: safeDay % 7 === 0,
  };
}

function getYesterdayDateKey(now = Date.now()): string {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  return getLocalAdDateKey(d.getTime());
}

export function readDailyCheckIn(now = Date.now()): {
  state: DailyCheckInState;
  claimedToday: boolean;
  effectiveStreak: number;
  nextClaimDay: number;
  todayReward: DailyRewardSpec;
} {
  let state: DailyCheckInState = { streak: 0, lastClaimDate: null, totalClaims: 0 };
  try {
    const raw = localStorage.getItem(DAILY_CHECKIN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyCheckInState>;
      const s = Number(parsed.streak);
      const t = Number(parsed.totalClaims);
      state = {
        streak: Number.isFinite(s) && s >= 0 ? Math.floor(s) : 0,
        lastClaimDate: typeof parsed.lastClaimDate === "string" ? parsed.lastClaimDate : null,
        totalClaims: Number.isFinite(t) && t >= 0 ? Math.floor(t) : 0,
      };
    }
  } catch {
    state = { streak: 0, lastClaimDate: null, totalClaims: 0 };
  }

  const todayKey = getLocalAdDateKey(now);
  const yesterdayKey = getYesterdayDateKey(now);

  const claimedToday = state.lastClaimDate === todayKey;
  const keptAlive = claimedToday || state.lastClaimDate === yesterdayKey;
  const effectiveStreak = keptAlive ? state.streak : 0;
  const nextClaimDay = claimedToday ? Math.max(1, effectiveStreak) : effectiveStreak + 1;
  const todayReward = getRewardForDay(nextClaimDay);

  return {
    state,
    claimedToday,
    effectiveStreak,
    nextClaimDay,
    todayReward,
  };
}

function writeDailyCheckIn(next: DailyCheckInState) {
  try {
    localStorage.setItem(DAILY_CHECKIN_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(DAILY_CHECKIN_EVENT));
  }
}

export function claimDailyCheckIn(now = Date.now()): {
  ok: boolean;
  reward: DailyRewardSpec | null;
  newStreak: number;
} {
  const snap = readDailyCheckIn(now);
  if (snap.claimedToday) {
    return { ok: false, reward: null, newStreak: snap.effectiveStreak };
  }

  const newStreak = snap.effectiveStreak + 1;
  const reward = getRewardForDay(newStreak);

  if (reward.type === "normalKey") {
    addBonusNormalKeys(reward.amount, now);
  } else if (reward.type === "goldenKey") {
    addGoldenKeys(reward.amount, now);
  } else if (reward.type === "gem") {
    addGems(reward.amount, now);
  } else if (reward.type === "voucher") {
    addVouchers(reward.amount, now);
  }

  writeDailyCheckIn({
    streak: newStreak,
    lastClaimDate: getLocalAdDateKey(now),
    totalClaims: snap.state.totalClaims + 1,
  });

  return { ok: true, reward, newStreak };
}

export function useDailyCheckIn() {
  const [snap, setSnap] = useState(() => readDailyCheckIn());

  const refresh = useCallback(() => {
    setSnap(readDailyCheckIn());
  }, []);

  useEffect(() => {
    const onSync = () => refresh();
    window.addEventListener(DAILY_CHECKIN_EVENT, onSync);
    window.addEventListener("storage", onSync);
    return () => {
      window.removeEventListener(DAILY_CHECKIN_EVENT, onSync);
      window.removeEventListener("storage", onSync);
    };
  }, [refresh]);

  const claim = useCallback(() => {
    const res = claimDailyCheckIn();
    refresh();
    return res;
  }, [refresh]);

  // Rolling 7-day infinite strip anchored to the current cycle block
  const cycleStartDay =
    Math.floor((Math.max(1, snap.nextClaimDay) - 1) / 7) * 7 + 1;
  const upcomingDays: Array<DailyRewardSpec & { status: "claimed" | "today" | "future" }> = [];
  for (let i = 0; i < 7; i++) {
    const day = cycleStartDay + i;
    const spec = getRewardForDay(day);
    let status: "claimed" | "today" | "future" = "future";
    if (snap.claimedToday) {
      status = day <= snap.effectiveStreak ? "claimed" : "future";
    } else if (day <= snap.effectiveStreak) {
      status = "claimed";
    } else if (day === snap.nextClaimDay) {
      status = "today";
    }
    upcomingDays.push({ ...spec, status });
  }

  return {
    ...snap,
    upcomingDays,
    claim,
    refresh,
  };
}
