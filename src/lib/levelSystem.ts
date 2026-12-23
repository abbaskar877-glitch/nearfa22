import { useEffect, useState } from "react";

const PATH_STORE_KEY = "lugha-path";
const BONUS_XP_KEY = "nearfa-bonus-xp-v1";
export const LEVEL_XP_EVENT = "nearfa-xp-level-change";

export const MAX_ACCOUNT_LEVEL = 50;
export const BEAST_TIER_LEVEL = 25;

export interface LevelRankTier {
  minLevel: number;
  maxLevel: number;
  titleAr: string;
  subtitleAr: string;
  accent: string;
  isBeast?: boolean;
}

export const LEVEL_RANK_TIERS: LevelRankTier[] = [
  {
    minLevel: 1,
    maxLevel: 2,
    titleAr: "مبتدئ الخطوة",
    subtitleAr: "بداية تأسيس قوية",
    accent: "#38BDF8",
  },
  {
    minLevel: 3,
    maxLevel: 5,
    titleAr: "متعلّم صاعد",
    subtitleAr: "إيقاع يومي ثابت",
    accent: "#2DD4BF",
  },
  {
    minLevel: 6,
    maxLevel: 9,
    titleAr: "مثابر طموح",
    subtitleAr: "تراكم مفردات وجمل",
    accent: "#34D399",
  },
  {
    minLevel: 10,
    maxLevel: 14,
    titleAr: "متحدّث متمكّن",
    subtitleAr: "ثقة عالية في الفهم والنطق",
    accent: "#818CF8",
  },
  {
    minLevel: 15,
    maxLevel: 19,
    titleAr: "محترف اللغات",
    subtitleAr: "إنجاز متقدم عبر المسارات",
    accent: "#A78BFA",
  },
  {
    minLevel: 20,
    maxLevel: 24,
    titleAr: "خبير متفرّد",
    subtitleAr: "على بُعد خطوات من رتبة الوحش",
    accent: "#F59E0B",
  },
  {
    minLevel: 25,
    maxLevel: 34,
    titleAr: "وحش اللغات",
    subtitleAr: "نخبة المتعلّمين · إنجاز أسطوري حقيقي",
    accent: "#F97316",
    isBeast: true,
  },
  {
    minLevel: 35,
    maxLevel: 44,
    titleAr: "سيّد الطلاقة",
    subtitleAr: "إتقان شامل ومثابرة نادرة",
    accent: "#FB7185",
    isBeast: true,
  },
  {
    minLevel: 45,
    maxLevel: 50,
    titleAr: "أسطورة نيرفا",
    subtitleAr: "أعلى رتبة في المنصّة",
    accent: "#EAB308",
    isBeast: true,
  },
];

export interface XpRewardRule {
  id: string;
  labelAr: string;
  xpText: string;
  xpValue: number;
  noteAr: string;
}

/**
 * Smart, balanced XP distribution across all real learning actions.
 * Calibrated so casual learners progress smoothly early on, while reaching
 * Level 25 ("وحش اللغات", ~260,550 XP) requires genuine, sustained mastery.
 */
export const SMART_XP_REWARDS: XpRewardRule[] = [
  {
    id: "stage",
    labelAr: "إتمام مرحلة في المسار",
    xpText: "+120 XP",
    xpValue: 120,
    noteAr: "للمرحلة الجديدة · +30 XP عند الإعادة",
  },
  {
    id: "daily_bonus",
    labelAr: "تحقيق هدفك اليومي بالكامل",
    xpText: "+150 XP",
    xpValue: 150,
    noteAr: "مكافأة استمرارية يومية",
  },
  {
    id: "unit_specialty",
    labelAr: "درس تخصص مهني أو أوكسفورد",
    xpText: "+90 XP",
    xpValue: 90,
    noteAr: "مصطلحات تخصصية وملفات أكاديمية",
  },
  {
    id: "story",
    labelAr: "قصة من المسار أو المكتبة",
    xpText: "+75 XP",
    xpValue: 75,
    noteAr: "قصص مصوّرة وروايات مقروءة",
  },
  {
    id: "audio",
    labelAr: "حلقة بودكاست أو كرتون أو استماع",
    xpText: "+65 XP",
    xpValue: 65,
    noteAr: "انغماس سمعي ومحادثة حيّة",
  },
  {
    id: "drill",
    labelAr: "جلسة مراجعة أو إملاء أو قواعد",
    xpText: "+45 XP",
    xpValue: 45,
    noteAr: "تدريب سريع لتثبيت الذاكرة",
  },
  {
    id: "word",
    labelAr: "إتقان كلمة أو جملة جديدة",
    xpText: "+15 XP",
    xpValue: 15,
    noteAr: "لكل كلمة أو تركيب تُتقنه",
  },
];

/**
 * Progressive XP curve tuned for smooth early momentum & deep late-game challenge:
 * - Lv 1 → 2:   240 XP (exact 2 path stages at 120 XP each!)
 * - Lv 2 → 3:   360 XP (3 stages)
 * - Lv 3 → 4:   480 XP (4 stages)
 * - Lv 4 → 5:   620 XP (Cum: 1,700 XP — smooth & enjoyable)
 * - Lv 5 → 6:   800 XP
 * - Lv 6 → 7: 1,000 XP
 * - Lv 7 → 8: 1,250 XP (Cum: 4,750 XP — all app features unlocked!)
 * - Lv 8 → 9+: Steep quadratic climb up to Lv 50 (Beast Tier at Lv 25)
 */
const EARLY_LEVEL_STEP_XP: Record<number, number> = {
  1: 240,
  2: 360,
  3: 480,
  4: 620,
  5: 800,
  6: 1000,
  7: 1250,
};

export function xpRequiredForLevelStep(level: number): number {
  const safeLv = Math.max(1, Math.min(MAX_ACCOUNT_LEVEL, Math.floor(level)));
  const early = EARLY_LEVEL_STEP_XP[safeLv];
  if (early) return early;
  const d = safeLv - 7;
  return Math.round((1900 + d * 1100 + d * d * 160) / 50) * 50;
}

/**
 * Cumulative XP threshold required to reach `targetLevel` (Lv 1 starts at 0 XP).
 */
export function totalXpForLevel(targetLevel: number): number {
  const safeTarget = Math.max(1, Math.min(MAX_ACCOUNT_LEVEL, Math.floor(targetLevel)));
  let total = 0;
  for (let lv = 1; lv < safeTarget; lv++) {
    total += xpRequiredForLevelStep(lv);
  }
  return total;
}

export const BEAST_LEVEL_XP_THRESHOLD = totalXpForLevel(BEAST_TIER_LEVEL);

export function getRankTierForLevel(level: number): LevelRankTier {
  const safeLv = Math.max(1, Math.min(MAX_ACCOUNT_LEVEL, Math.floor(level)));
  return (
    LEVEL_RANK_TIERS.find((t) => safeLv >= t.minLevel && safeLv <= t.maxLevel) ??
    LEVEL_RANK_TIERS[LEVEL_RANK_TIERS.length - 1]
  );
}

export interface LevelProgressSnapshot {
  totalXp: number;
  level: number;
  isMaxLevel: boolean;
  isBeastTier: boolean;
  rank: LevelRankTier;
  currentLevelFloorXp: number;
  nextLevelThresholdXp: number;
  stepXpRequired: number;
  xpIntoCurrentLevel: number;
  xpToNextLevel: number;
  progressPct: number;
  xpToBeastLevel: number;
  beastProgressPct: number;
}

export function computeLevelProgress(rawTotalXp: number): LevelProgressSnapshot {
  const totalXp = Math.max(0, Math.floor(Number(rawTotalXp) || 0));

  let level = 1;
  let floorXp = 0;
  while (level < MAX_ACCOUNT_LEVEL) {
    const step = xpRequiredForLevelStep(level);
    if (totalXp < floorXp + step) {
      break;
    }
    floorXp += step;
    level += 1;
  }

  const isMaxLevel = level >= MAX_ACCOUNT_LEVEL;
  const stepXpRequired = isMaxLevel ? 0 : xpRequiredForLevelStep(level);
  const nextLevelThresholdXp = floorXp + stepXpRequired;
  const xpIntoCurrentLevel = Math.max(0, totalXp - floorXp);
  const xpToNextLevel = isMaxLevel ? 0 : Math.max(0, nextLevelThresholdXp - totalXp);
  const progressPct = isMaxLevel
    ? 100
    : Math.max(0, Math.min(100, Math.round((xpIntoCurrentLevel / Math.max(1, stepXpRequired)) * 100)));

  const xpToBeastLevel = Math.max(0, BEAST_LEVEL_XP_THRESHOLD - totalXp);
  const beastProgressPct = Math.max(
    0,
    Math.min(100, Math.round((totalXp / Math.max(1, BEAST_LEVEL_XP_THRESHOLD)) * 100)),
  );

  return {
    totalXp,
    level,
    isMaxLevel,
    isBeastTier: level >= BEAST_TIER_LEVEL,
    rank: getRankTierForLevel(level),
    currentLevelFloorXp: floorXp,
    nextLevelThresholdXp,
    stepXpRequired,
    xpIntoCurrentLevel,
    xpToNextLevel,
    progressPct,
    xpToBeastLevel,
    beastProgressPct,
  };
}

interface BonusXpLedger {
  totalBonusXp: number;
  dailyGoalBonuses: string[];
  updatedAt: number;
}

function readBonusXpLedger(): BonusXpLedger {
  if (typeof window === "undefined") {
    return { totalBonusXp: 0, dailyGoalBonuses: [], updatedAt: 0 };
  }
  try {
    const raw = localStorage.getItem(BONUS_XP_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BonusXpLedger>;
      return {
        totalBonusXp: Math.max(0, Math.floor(Number(parsed.totalBonusXp) || 0)),
        dailyGoalBonuses: Array.isArray(parsed.dailyGoalBonuses)
          ? parsed.dailyGoalBonuses.filter((x): x is string => typeof x === "string").slice(-90)
          : [],
        updatedAt: Math.max(0, Math.floor(Number(parsed.updatedAt) || 0)),
      };
    }

    // Start fresh with zero unverified bonus XP (prevents inflated levels from old unverified counts)
    const seeded: BonusXpLedger = {
      totalBonusXp: 0,
      dailyGoalBonuses: [],
      updatedAt: Date.now(),
    };
    localStorage.setItem(BONUS_XP_KEY, JSON.stringify(seeded));
    return seeded;
  } catch {
    return { totalBonusXp: 0, dailyGoalBonuses: [], updatedAt: 0 };
  }
}

function writeBonusXpLedger(ledger: BonusXpLedger) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(BONUS_XP_KEY, JSON.stringify(ledger));
    window.dispatchEvent(new Event(LEVEL_XP_EVENT));
  } catch {
    // ignore storage errors
  }
}

/**
 * Adds verified non-path XP (stories, podcasts, words, specialties, grammar, reviews, daily goal bonus)
 * into the persistent account XP ledger and notifies listeners live.
 */
export function addAccountBonusXp(amount: number) {
  const clean = Math.min(5000, Math.floor(Number(amount) || 0));
  if (clean <= 0 || typeof window === "undefined") return;
  const ledger = readBonusXpLedger();
  writeBonusXpLedger({
    ...ledger,
    totalBonusXp: Math.max(0, ledger.totalBonusXp + clean),
    updatedAt: Date.now(),
  });
}

/**
 * Awards the once-per-day +150 XP Daily Goal Completion bonus cleanly without duplicates.
 */
export function awardDailyGoalBonusOnce(dateKey: string): boolean {
  if (typeof window === "undefined" || !dateKey) return false;
  const ledger = readBonusXpLedger();
  if (ledger.dailyGoalBonuses.includes(dateKey)) return false;
  writeBonusXpLedger({
    totalBonusXp: ledger.totalBonusXp + 150,
    dailyGoalBonuses: [...ledger.dailyGoalBonuses, dateKey].slice(-90),
    updatedAt: Date.now(),
  });
  return true;
}

/**
 * Reads total account XP across ALL learning languages' path progress plus global activity bonus XP.
 */
export function readTotalAccountXp(): number {
  if (typeof window === "undefined") return 0;
  let pathXpTotal = 0;
  try {
    const raw = localStorage.getItem(PATH_STORE_KEY);
    if (raw) {
      const store = JSON.parse(raw) as Record<string, { xp?: number }>;
      if (store && typeof store === "object") {
        for (const entry of Object.values(store)) {
          pathXpTotal += Math.max(0, Math.floor(Number(entry?.xp) || 0));
        }
      }
    }
  } catch {
    // ignore parse errors
  }

  const bonus = readBonusXpLedger().totalBonusXp;
  return pathXpTotal + bonus;
}

function readEffectiveOverrideLevel(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("nearfa-user-overrides-v1");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { overrideLevel?: unknown };
    const lv = Number(parsed?.overrideLevel);
    if (
      parsed?.overrideLevel !== null &&
      parsed?.overrideLevel !== undefined &&
      Number.isFinite(lv) &&
      lv >= 1 &&
      lv <= MAX_ACCOUNT_LEVEL
    ) {
      return Math.floor(lv);
    }
    return null;
  } catch {
    return null;
  }
}

function buildEffectiveLevelSnapshot(): LevelProgressSnapshot {
  const base = computeLevelProgress(readTotalAccountXp());
  const overrideLv = readEffectiveOverrideLevel();
  if (overrideLv !== null && overrideLv > base.level) {
    const overrideFloor = totalXpForLevel(overrideLv);
    const isMax = overrideLv >= MAX_ACCOUNT_LEVEL;
    const step = isMax ? 0 : xpRequiredForLevelStep(overrideLv);
    return {
      ...base,
      level: overrideLv,
      isMaxLevel: isMax,
      isBeastTier: overrideLv >= BEAST_TIER_LEVEL,
      rank: getRankTierForLevel(overrideLv),
      currentLevelFloorXp: overrideFloor,
      nextLevelThresholdXp: overrideFloor + step,
      stepXpRequired: step,
      xpIntoCurrentLevel: 0,
      xpToNextLevel: step,
      progressPct: 0,
    };
  }
  return base;
}

export function useLevelProgress(): LevelProgressSnapshot {
  const [snapshot, setSnapshot] = useState<LevelProgressSnapshot>(() =>
    buildEffectiveLevelSnapshot(),
  );

  useEffect(() => {
    const sync = () => {
      setSnapshot(buildEffectiveLevelSnapshot());
    };
    sync();
    window.addEventListener(LEVEL_XP_EVENT, sync);
    window.addEventListener("nearfa-user-overrides-change", sync);
    window.addEventListener("lugha-sync", sync);
    window.addEventListener("nearfa-goals-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LEVEL_XP_EVENT, sync);
      window.removeEventListener("nearfa-user-overrides-change", sync);
      window.removeEventListener("lugha-sync", sync);
      window.removeEventListener("nearfa-goals-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return snapshot;
}
