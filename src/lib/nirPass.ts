import { useCallback, useEffect, useState } from "react";
import { getTodayDateKey } from "./analytics";
import { useAuth } from "./auth";
import {
  readCompanionAppearance,
  unlockCustomRewards,
} from "./companionAppearance";
import { GOALS_CHANGE_EVENT, readAllGoalsProgress } from "./goals";
import { addAccountBonusXp } from "./levelSystem";
import { checkIsModeratorAdmin } from "./moderationAdmin";
import { playNiCheerSfx } from "./niSounds";
import { getRealStudyTrackerState } from "./realStudyTracker";
import {
  addGems,
  addGoldenKeys,
  addNormalKeys,
  MAX_GOLDEN_KEYS,
  MAX_KEYS,
  readAndSyncStageKeys,
  STAGE_KEYS_EVENT,
} from "./stageKeys";

export const NIR_PASS_STORAGE_KEY = "nearfa-nir-pass-v1";
export const NIR_PASS_EVENT = "nearfa-nir-pass-change";
export const NIR_PASS_SEASON_ID = "s1-free";
export const NIR_PASS_SEASON_TITLE = "الموسم الأول · نير باس المجاني";
export const NIR_PASS_SEASON_DAYS = 28;
export const NIR_PASS_TOTAL_TIERS = 30;
export const DAILY_MISSION_POINTS = 40;
export const DAILY_COMBO_BONUS_POINTS = 30;
export const WEEKLY_MISSION_POINTS = 200;
export const FINAL_WEEK_MISSION_POINTS = 300;
export const WEEKLY_WAVE_CADENCE_DAYS = 3;
export const WEEKLY_WAVE_DURATION_DAYS = 7;
export const BOOST_MULTIPLIER = 1.5;
export const GOLD_BOOST_MULTIPLIER = 2.0;
export const GREEN_CARD_BURST_POINTS = 40;
export const POST_30_VAULT_STEP_POINTS = 450;

export type ChineseCardColor = "green" | "yellow" | "gold";

export type NirPassRewardKind =
  | "xp"
  | "normal_keys"
  | "golden_keys"
  | "gems"
  | "cosmetic"
  | "boost"
  | "gold_card"
  | "reroll"
  | "mystery_chest"
  | "combo";

export interface NirPassReward {
  kind: NirPassRewardKind;
  xp?: number;
  normalKeys?: number;
  goldenKeys?: number;
  gems?: number;
  cosmeticId?: string;
  cosmeticNameAr?: string;
  extraCosmeticIds?: string[];
  extraCosmeticNamesAr?: string[];
  boostCharges?: number;
  goldBoostCharges?: number;
  rerollCharges?: number;
  chineseCardColor?: ChineseCardColor;
  mysteryTier?: "standard" | "heroic";
  labelAr: string;
  shortLabelAr: string;
}

export interface NirPassTierDef {
  tier: number;
  requiredPoints: number;
  titleAr: string;
  subtitleAr: string;
  reward: NirPassReward;
  isMilestone?: boolean;
  isGrandFinale?: boolean;
}

export interface NirPassSeasonRank {
  id: string;
  titleAr: string;
  minPoints: number;
  nextRankTitleAr?: string;
  pointsToNextRank: number;
}

export interface NirPassStoreState {
  seasonId: string;
  seasonStartDateKey: string;
  passPoints: number;
  claimedTiers: number[];
  claimedAtByTier: Record<number, number>;
  claimedMissionKeys: string[];
  boostCharges: number;
  goldBoostCharges: number;
  rerollCharges: number;
  dailyOverrides: Record<string, string>;
  bonusVaultClaimedCount: number;
  updatedAt: number;
}

export interface NirPassTierStatus extends NirPassTierDef {
  unlocked: boolean;
  claimed: boolean;
  claimable: boolean;
  claimedAt?: number;
  progressPct: number;
  pointsRemaining: number;
}

export type NirPassMissionCategory = "daily" | "weekly";

export interface NirPassMissionStatus {
  key: string;
  id: string;
  slotIdx?: number;
  category: NirPassMissionCategory;
  titleAr: string;
  descriptionAr: string;
  points: number;
  current: number;
  target: number;
  unitAr: string;
  progressPct: number;
  completed: boolean;
  claimed: boolean;
  claimable: boolean;
  canReroll?: boolean;
  href: string;
  waveIndex?: number;
  unlockDay?: number;
  expireDay?: number;
  lockedUntilDateKey?: string;
  expired?: boolean;
  daysLeft?: number;
  daysUntilUnlock?: number;
}

export interface NirPassWeeklyWaveStatus {
  waveIndex: number;
  titleAr: string;
  unlockDay: number;
  expireDay: number;
  startDateKey: string;
  endDateKey: string;
  status: "active" | "upcoming" | "expired";
  daysLeft: number;
  daysUntilUnlock: number;
  missions: NirPassMissionStatus[];
}

export interface NirPassDailyComboStatus {
  key: string;
  completedCount: number;
  totalDaily: number;
  bonusPoints: number;
  unlocked: boolean;
  claimed: boolean;
  claimable: boolean;
}

export interface NirPassLegendVaultStatus {
  maxTierReached: boolean;
  stepPoints: number;
  claimedCount: number;
  availableCount: number;
  extraPointsIntoNext: number;
  pointsUntilNextVault: number;
  progressPct: number;
}

export interface NirPassSnapshot {
  seasonId: string;
  seasonTitle: string;
  seasonStartDateKey: string;
  todayDateKey: string;
  seasonDayNumber: number;
  totalSeasonDays: number;
  daysRemaining: number;
  seasonEnded: boolean;
  passPoints: number;
  maxPassPoints: number;
  currentTier: number;
  unlockedCount: number;
  claimedCount: number;
  claimableCount: number;
  totalTiers: number;
  nextTier: NirPassTierStatus | null;
  overallProgressPct: number;
  seasonRank: NirPassSeasonRank;
  boostCharges: number;
  goldBoostCharges: number;
  rerollCharges: number;
  tiers: NirPassTierStatus[];
  dailyMissions: NirPassMissionStatus[];
  dailyCombo: NirPassDailyComboStatus;
  weeklyWaves: NirPassWeeklyWaveStatus[];
  legendVault: NirPassLegendVaultStatus;
  claimableMissionsCount: number;
  claimableMissionsPoints: number;
  isDeveloperUnlocked: boolean;
}

export interface ChestLootOutcome {
  headlineAr: string;
  items: string[];
  xpGranted: number;
  normalKeysGranted: number;
  passPointsGranted: number;
  boostChargesGranted: number;
}

export interface ClaimTierResult {
  ok: boolean;
  reason?:
    | "invalid_tier"
    | "locked"
    | "already_claimed"
    | "keys_full"
    | "golden_keys_full";
  messageAr: string;
  tier?: NirPassTierDef;
  chestLoot?: ChestLootOutcome;
  duplicateCosmeticXp?: number;
}

export interface ClaimAllResult {
  claimedTiers: NirPassTierDef[];
  skippedKeysFullCount: number;
  xpGranted: number;
  normalKeysGranted: number;
  goldenKeysGranted: number;
  gemsGranted: number;
  cosmeticsUnlocked: string[];
  boostsGranted: number;
  goldBoostsGranted: number;
  rerollsGranted: number;
  chestsOpened: number;
}

export interface ClaimMissionResult {
  ok: boolean;
  messageAr: string;
  pointsGranted: number;
  boostUsed: boolean;
  goldBoostUsed?: boolean;
}

export interface RerollMissionResult {
  ok: boolean;
  messageAr: string;
}

export interface ClaimVaultResult {
  ok: boolean;
  messageAr: string;
  loot?: ChestLootOutcome;
}

function buildReward(parts: {
  xp?: number;
  normalKeys?: number;
  goldenKeys?: number;
  gems?: number;
  cosmeticId?: string;
  cosmeticNameAr?: string;
  extraCosmeticIds?: string[];
  extraCosmeticNamesAr?: string[];
  boostCharges?: number;
  goldBoostCharges?: number;
  rerollCharges?: number;
  mysteryTier?: "standard" | "heroic";
}): NirPassReward {
  const xp = parts.xp && parts.xp > 0 ? Math.floor(parts.xp) : 0;
  const normalKeys = parts.normalKeys && parts.normalKeys > 0 ? Math.floor(parts.normalKeys) : 0;
  const goldenKeys = parts.goldenKeys && parts.goldenKeys > 0 ? Math.floor(parts.goldenKeys) : 0;
  const gems = parts.gems && parts.gems > 0 ? Math.floor(parts.gems) : 0;
  const boostCharges =
    parts.boostCharges && parts.boostCharges > 0 ? Math.floor(parts.boostCharges) : 0;
  const goldBoostCharges =
    parts.goldBoostCharges && parts.goldBoostCharges > 0 ? Math.floor(parts.goldBoostCharges) : 0;
  const rerollCharges =
    parts.rerollCharges && parts.rerollCharges > 0 ? Math.floor(parts.rerollCharges) : 0;
  const hasCosmetic = Boolean(parts.cosmeticId && parts.cosmeticNameAr);
  const mysteryTier = parts.mysteryTier;

  const chineseCardColor: ChineseCardColor | undefined =
    goldBoostCharges > 0
      ? "gold"
      : boostCharges > 0
        ? "yellow"
        : rerollCharges > 0
          ? "green"
          : undefined;

  const activeKinds = [
    xp > 0,
    normalKeys > 0,
    goldenKeys > 0,
    gems > 0,
    hasCosmetic,
    boostCharges > 0,
    goldBoostCharges > 0,
    rerollCharges > 0,
    Boolean(mysteryTier),
  ].filter(Boolean).length;

  const kind: NirPassRewardKind =
    mysteryTier
      ? "mystery_chest"
      : hasCosmetic && activeKinds > 1
        ? "cosmetic"
        : activeKinds > 1
          ? "combo"
          : goldenKeys > 0
            ? "golden_keys"
            : gems > 0
              ? "gems"
              : hasCosmetic
                ? "cosmetic"
                : goldBoostCharges > 0
                  ? "gold_card"
                  : boostCharges > 0
                    ? "boost"
                    : rerollCharges > 0
                      ? "reroll"
                      : normalKeys > 0
                        ? "normal_keys"
                        : "xp";

  const longParts: string[] = [];
  const shortParts: string[] = [];

  if (mysteryTier) {
    const label = mysteryTier === "heroic" ? "صندوق الأبطال الغامض" : "صندوق حظ الموسم";
    longParts.push(label);
    shortParts.push(mysteryTier === "heroic" ? "صندوق أبطال" : "صندوق حظ");
  }
  if (hasCosmetic && parts.cosmeticNameAr) {
    longParts.push(parts.cosmeticNameAr);
    shortParts.push(parts.cosmeticNameAr);
  }
  if (parts.extraCosmeticNamesAr && parts.extraCosmeticNamesAr.length > 0) {
    longParts.push(...parts.extraCosmeticNamesAr);
    shortParts.push(...parts.extraCosmeticNamesAr);
  }
  if (gems > 0) {
    longParts.push(gems === 1 ? "جوهرة واحدة" : `${gems} جواهر`);
    shortParts.push(`+${gems} جوهرة`);
  }
  if (goldenKeys > 0) {
    longParts.push(
      goldenKeys === 1
        ? "مفتاح ذهبي نادر"
        : goldenKeys === 2
          ? "مفتاحان ذهبيان"
          : `${goldenKeys} مفاتيح ذهبية`,
    );
    shortParts.push(`+${goldenKeys} ذهبي`);
  }
  if (normalKeys > 0) {
    longParts.push(
      normalKeys === 1
        ? "مفتاح عادي"
        : normalKeys === 2
          ? "مفتاحان عاديان"
          : `${normalKeys} مفاتيح عادية`,
    );
    shortParts.push(`+${normalKeys} مفتاح`);
  }
  if (goldBoostCharges > 0) {
    longParts.push(
      goldBoostCharges === 1
        ? "بطاقة صينية ذهبية (×2)"
        : `${goldBoostCharges} بطاقات صينية ذهبية (×2)`,
    );
    shortParts.push(`+${goldBoostCharges} بطاقة ذهبية`);
  }
  if (boostCharges > 0) {
    longParts.push(
      boostCharges === 1
        ? "بطاقة صينية صفراء (×1.5)"
        : `${boostCharges} بطاقات صينية صفراء (×1.5)`,
    );
    shortParts.push(`+${boostCharges} بطاقة صفراء`);
  }
  if (rerollCharges > 0) {
    longParts.push(
      rerollCharges === 1
        ? "بطاقة صينية خضراء"
        : `${rerollCharges} بطاقات صينية خضراء`,
    );
    shortParts.push(`+${rerollCharges} بطاقة خضراء`);
  }
  if (xp > 0) {
    const f = xp.toLocaleString("en-US");
    longParts.push(`${f} XP`);
    shortParts.push(`+${f} XP`);
  }

  return {
    kind,
    ...(xp > 0 ? { xp } : {}),
    ...(normalKeys > 0 ? { normalKeys } : {}),
    ...(goldenKeys > 0 ? { goldenKeys } : {}),
    ...(gems > 0 ? { gems } : {}),
    ...(parts.cosmeticId ? { cosmeticId: parts.cosmeticId } : {}),
    ...(parts.cosmeticNameAr ? { cosmeticNameAr: parts.cosmeticNameAr } : {}),
    ...(parts.extraCosmeticIds ? { extraCosmeticIds: parts.extraCosmeticIds } : {}),
    ...(parts.extraCosmeticNamesAr ? { extraCosmeticNamesAr: parts.extraCosmeticNamesAr } : {}),
    ...(boostCharges > 0 ? { boostCharges } : {}),
    ...(goldBoostCharges > 0 ? { goldBoostCharges } : {}),
    ...(rerollCharges > 0 ? { rerollCharges } : {}),
    ...(chineseCardColor ? { chineseCardColor } : {}),
    ...(mysteryTier ? { mysteryTier } : {}),
    labelAr: longParts.join(" + "),
    shortLabelAr: shortParts.slice(0, 2).join(" · "),
  };
}

/**
 * 30 Balanced Tiers (100 → 6,400 Pass Points across 28 Days / 4 Weeks):
 * - Gems: Exactly 10 total (+5 at Tier 10, +5 at Tier 20).
 * - Golden Keys: Strictly 3 total (+1 at Tier 15, +1 at Tier 25, +1 at Tier 30).
 * - Normal Keys: Modest 10 total across 5 stations (+2 each at Tiers 2, 7, 13, 19, 26).
 * - Chinese Cards: 4 Green (Tiers 3, 9, 16, 23), 2 Yellow (Tiers 4, 21), 2 Gold (Tiers 17, 28).
 * - XP: Good, balanced amounts without inflation.
 * - Season 1 Grand Finale (Tier 30): Hat for Na ("قبعة نا") + Yellow Flower Necklace for Ni ("قلادة الزهور الصفراء").
 */
export const NIR_PASS_TIERS: NirPassTierDef[] = [
  {
    tier: 1,
    requiredPoints: 100,
    titleAr: "تذكرة الانطلاق",
    subtitleAr: "أكمل مهامك الأولى لدخول المسار",
    reward: buildReward({ xp: 100 }),
  },
  {
    tier: 2,
    requiredPoints: 220,
    titleAr: "عدة العبور",
    subtitleAr: "مفتاحان عاديان لفتح مرحلة جديدة",
    reward: buildReward({ normalKeys: 2 }),
  },
  {
    tier: 3,
    requiredPoints: 350,
    titleAr: "البطاقة الخضراء ١",
    subtitleAr: "بطاقة صينية خضراء لتبديل مهمة أو شحن +40 نقطة مسار",
    reward: buildReward({ rerollCharges: 1 }),
  },
  {
    tier: 4,
    requiredPoints: 500,
    titleAr: "البطاقة الصفراء ١",
    subtitleAr: "بطاقة صينية صفراء تضاعف مكافأة المهمة القادمة ×1.5",
    reward: buildReward({ boostCharges: 1 }),
  },
  {
    tier: 5,
    requiredPoints: 675,
    titleAr: "محطة الانطلاق ٥",
    subtitleAr: "مئتا نقطة خبرة لدعم تقدّمك الأولي",
    reward: buildReward({ xp: 200 }),
    isMilestone: true,
  },
  {
    tier: 6,
    requiredPoints: 860,
    titleAr: "دفعة التركيز",
    subtitleAr: "مئة وعشرون نقطة خبرة إضافية",
    reward: buildReward({ xp: 120 }),
  },
  {
    tier: 7,
    requiredPoints: 1060,
    titleAr: "مفاتيح العبور",
    subtitleAr: "مفتاحان عاديان لتسهيل التقدّم في المراحل",
    reward: buildReward({ normalKeys: 2 }),
  },
  {
    tier: 8,
    requiredPoints: 1275,
    titleAr: "خطوة المثابرة",
    subtitleAr: "مئة وخمسون نقطة خبرة لحسابك",
    reward: buildReward({ xp: 150 }),
  },
  {
    tier: 9,
    requiredPoints: 1500,
    titleAr: "البطاقة الخضراء ٢",
    subtitleAr: "بطاقة صينية خضراء ثانية لتبديل أو تنشيط المهام",
    reward: buildReward({ rerollCharges: 1 }),
  },
  {
    tier: 10,
    requiredPoints: 1750,
    titleAr: "جواهر المحطة ١٠",
    subtitleAr: "أول خمس جواهر في الموسم مع 200 نقطة خبرة",
    reward: buildReward({ gems: 5, xp: 200 }),
    isMilestone: true,
  },
  {
    tier: 11,
    requiredPoints: 1980,
    titleAr: "إيقاع ثابت",
    subtitleAr: "مئة وأربعون نقطة خبرة لتسريع المستوى",
    reward: buildReward({ xp: 140 }),
  },
  {
    tier: 12,
    requiredPoints: 2220,
    titleAr: "صندوق الحظ الأول",
    subtitleAr: "صندوق موسمي بمزيج متوازن من الخبرة ونقاط المسار",
    reward: buildReward({ mysteryTier: "standard" }),
  },
  {
    tier: 13,
    requiredPoints: 2470,
    titleAr: "مفاتيح المسار",
    subtitleAr: "مفتاحان عاديان لفتح نقطتين مغلقتين",
    reward: buildReward({ normalKeys: 2 }),
  },
  {
    tier: 14,
    requiredPoints: 2730,
    titleAr: "رصيد الخبرة",
    subtitleAr: "مئة وثمانون نقطة خبرة صافية",
    reward: buildReward({ xp: 180 }),
  },
  {
    tier: 15,
    requiredPoints: 3000,
    titleAr: "المفتاح الذهبي ١",
    subtitleAr: "أول مفتاح ذهبي في الموسم (1/3) مع 250 نقطة خبرة",
    reward: buildReward({ goldenKeys: 1, xp: 250 }),
    isMilestone: true,
  },
  {
    tier: 16,
    requiredPoints: 3250,
    titleAr: "البطاقة الخضراء ٣",
    subtitleAr: "بطاقة صينية خضراء ثالثة لتسهيل مهامك اليومية",
    reward: buildReward({ rerollCharges: 1 }),
  },
  {
    tier: 17,
    requiredPoints: 3510,
    titleAr: "البطاقة الذهبية ١",
    subtitleAr: "بطاقة صينية ذهبية تضاعف نقاط المهمة القادمة ×2",
    reward: buildReward({ goldBoostCharges: 1 }),
  },
  {
    tier: 18,
    requiredPoints: 3780,
    titleAr: "تقدّم النصف الثاني",
    subtitleAr: "مئتا نقطة خبرة لدخول الثلث الأخير",
    reward: buildReward({ xp: 200 }),
  },
  {
    tier: 19,
    requiredPoints: 4050,
    titleAr: "عبور المراحل",
    subtitleAr: "مفتاحان عاديان لمتابعة مسارك",
    reward: buildReward({ normalKeys: 2 }),
  },
  {
    tier: 20,
    requiredPoints: 4325,
    titleAr: "جواهر المحطة ٢٠",
    subtitleAr: "ثاني خمس جواهر لإكمال 10 جواهر بالموسم + 250 XP",
    reward: buildReward({ gems: 5, xp: 250 }),
    isMilestone: true,
  },
  {
    tier: 21,
    requiredPoints: 4550,
    titleAr: "البطاقة الصفراء ٢",
    subtitleAr: "ثاني بطاقة صينية صفراء (×1.5) للسباق الأخير",
    reward: buildReward({ boostCharges: 1 }),
  },
  {
    tier: 22,
    requiredPoints: 4775,
    titleAr: "شحنة النخبة",
    subtitleAr: "مئتان وعشرون نقطة خبرة حقيقية",
    reward: buildReward({ xp: 220 }),
  },
  {
    tier: 23,
    requiredPoints: 5000,
    titleAr: "البطاقة الخضراء ٤",
    subtitleAr: "رابع بطاقة صينية خضراء في الموسم",
    reward: buildReward({ rerollCharges: 1 }),
  },
  {
    tier: 24,
    requiredPoints: 5225,
    titleAr: "صندوق الحظ الثاني",
    subtitleAr: "صندوق موسمي بمكافآت النصف الأخير",
    reward: buildReward({ mysteryTier: "standard" }),
  },
  {
    tier: 25,
    requiredPoints: 5450,
    titleAr: "المفتاح الذهبي ٢",
    subtitleAr: "ثاني مفتاح ذهبي (2/3) مع 300 نقطة خبرة",
    reward: buildReward({ goldenKeys: 1, xp: 300 }),
    isMilestone: true,
  },
  {
    tier: 26,
    requiredPoints: 5640,
    titleAr: "مفاتيح القمة",
    subtitleAr: "آخر مفتاحين عاديين في المسار",
    reward: buildReward({ normalKeys: 2 }),
  },
  {
    tier: 27,
    requiredPoints: 5830,
    titleAr: "عتبة التتويج",
    subtitleAr: "مئتان وخمسون نقطة خبرة قبل الختام",
    reward: buildReward({ xp: 250 }),
  },
  {
    tier: 28,
    requiredPoints: 6020,
    titleAr: "البطاقة الذهبية ٢",
    subtitleAr: "ثاني بطاقة صينية ذهبية (×2) لمضاعفة الختام",
    reward: buildReward({ goldBoostCharges: 1 }),
  },
  {
    tier: 29,
    requiredPoints: 6210,
    titleAr: "الخطوة الأخيرة",
    subtitleAr: "ثلاثمئة نقطة خبرة على أعتاب الجائزة النهائية",
    reward: buildReward({ xp: 300 }),
  },
  {
    tier: 30,
    requiredPoints: 6400,
    titleAr: "الجائزة النهائية الكبرى",
    subtitleAr: "تتويج الموسم الأول: قبعة نا + قلادة الزهور الصفراء لـ ني + مفتاح ذهبي + 500 XP",
    reward: buildReward({
      xp: 500,
      goldenKeys: 1,
      cosmeticId: "na-hat-season1",
      cosmeticNameAr: "قبعة نا الموسمية",
      extraCosmeticIds: ["ni-necklace-flowers"],
      extraCosmeticNamesAr: ["قلادة الزهور الصفراء لـ ني"],
    }),
    isMilestone: true,
    isGrandFinale: true,
  },
];

// ---------- Seasonal Competitive Rank Ladder ----------

const SEASON_RANKS: Array<{ id: string; titleAr: string; minPoints: number }> = [
  { id: "starter", titleAr: "مبتدئ السكة", minPoints: 0 },
  { id: "runner", titleAr: "عدّاء المسار", minPoints: 675 },
  { id: "hunter", titleAr: "صيّاد الموجات", minPoints: 1750 },
  { id: "elite", titleAr: "نخبة المحطات", minPoints: 3000 },
  { id: "master", titleAr: "سيّد الموسم", minPoints: 4775 },
  { id: "legend", titleAr: "أسطورة نير باس", minPoints: 6400 },
];

export function computeSeasonRank(passPoints: number): NirPassSeasonRank {
  let current = SEASON_RANKS[0];
  let next: (typeof SEASON_RANKS)[number] | null = null;
  for (let i = 0; i < SEASON_RANKS.length; i++) {
    if (passPoints >= SEASON_RANKS[i].minPoints) {
      current = SEASON_RANKS[i];
      next = SEASON_RANKS[i + 1] ?? null;
    }
  }
  return {
    id: current.id,
    titleAr: current.titleAr,
    minPoints: current.minPoints,
    nextRankTitleAr: next?.titleAr,
    pointsToNextRank: next ? Math.max(0, next.minPoints - passPoints) : 0,
  };
}

// ---------- Date Helpers ----------

function parseDateKeyLocal(dateKey: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return new Date();
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
}

function formatDateKeyLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const d = parseDateKeyLocal(dateKey);
  d.setDate(d.getDate() + days);
  return formatDateKeyLocal(d);
}

export function diffDaysBetweenDateKeys(startKey: string, endKey: string): number {
  const a = parseDateKeyLocal(startKey);
  const b = parseDateKeyLocal(endKey);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

function dateKeyToDayStartMs(dateKey: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return 0;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0).getTime();
}

function dateKeyToDayEndMs(dateKey: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return Date.now();
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999).getTime();
}

// ---------- Real Activity Readers ----------

interface RangeActivityTotals {
  stages: number;
  stories: number;
  podcasts: number;
  words: number;
  sentences: number;
  xp: number;
  reviews: number;
  activeDays: number;
  todayMinutes: number;
}

function readRangeActivityTotals(
  startDateKey: string,
  endDateKey: string,
  todayKey: string,
): RangeActivityTotals {
  const goalsMap = readAllGoalsProgress();
  let stages = 0;
  let stories = 0;
  let podcasts = 0;
  let words = 0;
  let sentences = 0;
  let xp = 0;
  const activeDatesSet = new Set<string>();

  for (const rec of Object.values(goalsMap)) {
    if (!rec || rec.dateKey < startDateKey || rec.dateKey > endDateKey) continue;
    stages += rec.stages;
    stories += rec.stories;
    podcasts += rec.podcasts;
    words += rec.words;
    sentences += rec.sentences;
    xp += rec.xp;
    if (
      rec.stages > 0 ||
      rec.stories > 0 ||
      rec.podcasts > 0 ||
      rec.words > 0 ||
      rec.sentences > 0 ||
      rec.xp > 0
    ) {
      activeDatesSet.add(rec.dateKey);
    }
  }

  const startMs = dateKeyToDayStartMs(startDateKey);
  const endMs = dateKeyToDayEndMs(endDateKey);

  let reviews = 0;
  try {
    const rawReviews = JSON.parse(localStorage.getItem("lugha-srs-review-v1") ?? "[]");
    if (Array.isArray(rawReviews)) {
      for (const item of rawReviews) {
        if (!item || typeof item !== "object") continue;
        const ts = Number((item as { lastReviewedAt?: unknown }).lastReviewedAt);
        if (Number.isFinite(ts) && ts >= startMs && ts <= endMs) {
          reviews += 1;
          activeDatesSet.add(formatDateKeyLocal(new Date(ts)));
        }
      }
    }
  } catch {
    // ignore
  }

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith("lugha-activity-days")) continue;
      const arr = JSON.parse(localStorage.getItem(k) ?? "[]");
      if (!Array.isArray(arr)) continue;
      for (const dk of arr) {
        if (typeof dk === "string" && dk >= startDateKey && dk <= endDateKey) {
          activeDatesSet.add(dk);
        }
      }
    }
  } catch {
    // ignore
  }

  const todaySec = getRealStudyTrackerState().todayActiveSeconds;
  const todayMinutes = Math.floor(todaySec / 60);
  if (todayKey >= startDateKey && todayKey <= endDateKey && todaySec >= 60) {
    activeDatesSet.add(todayKey);
  }

  return {
    stages,
    stories,
    podcasts,
    words,
    sentences,
    xp,
    reviews,
    activeDays: activeDatesSet.size,
    todayMinutes,
  };
}

// ---------- Daily Missions (3 challenging missions/day · 50 pts each + 40 Triple Bonus) ----------

type DailyMetricId =
  | "stages"
  | "words_sentences"
  | "stories_podcasts"
  | "study_minutes"
  | "reviews"
  | "daily_xp";

interface DailyMissionTemplate {
  id: string;
  metric: DailyMetricId;
  titleAr: string;
  descriptionAr: string;
  target: number;
  unitAr: string;
  href: string;
}

const DAILY_MISSION_GROUPS: [
  DailyMissionTemplate[],
  DailyMissionTemplate[],
  DailyMissionTemplate[],
] = [
  // Slot 1: Core Stage / Deep Study Time
  [
    {
      id: "d-stage-2",
      metric: "stages",
      titleAr: "أكمل مرحلتين في المسار",
      descriptionAr: "أتمّ مرحلتين كاملتين من المسار العام أو أوكسفورد اليوم",
      target: 2,
      unitAr: "مرحلة",
      href: "/learn",
    },
    {
      id: "d-study-6m",
      metric: "study_minutes",
      titleAr: "تعلّم ٦ دقائق متواصلة",
      descriptionAr: "اقضِ ٦ دقائق من الدراسة الفعّالة اليوم في أي قسم",
      target: 6,
      unitAr: "دقيقة",
      href: "/learn",
    },
  ],
  // Slot 2: Vocabulary / Reading / Listening
  [
    {
      id: "d-words-10",
      metric: "words_sentences",
      titleAr: "تعلّم ١٠ كلمات أو جمل",
      descriptionAr: "أضف أو تدرّب على ١٠ كلمات وجمل جديدة اليوم",
      target: 10,
      unitAr: "كلمة",
      href: "/words",
    },
    {
      id: "d-story-2",
      metric: "stories_podcasts",
      titleAr: "أتمّ قصتين أو حلقتين",
      descriptionAr: "اقرأ قصتين أو استمع لحلقتي بودكاست خلال اليوم",
      target: 2,
      unitAr: "محتوى",
      href: "/stories",
    },
  ],
  // Slot 3: SRS Memory / Daily XP Grind
  [
    {
      id: "d-review-12",
      metric: "reviews",
      titleAr: "راجع ١٢ بطاقة ذكية",
      descriptionAr: "أنجز مراجعة ١٢ بطاقة في نظام التكرار المتباعد اليوم",
      target: 12,
      unitAr: "بطاقة",
      href: "/review",
    },
    {
      id: "d-xp-200",
      metric: "daily_xp",
      titleAr: "احصد ٢٠٠ XP من تعلّمك اليوم",
      descriptionAr: "اجمع ٢٠٠ نقطة خبرة من نشاطك الفعلي داخل التطبيق اليوم",
      target: 200,
      unitAr: "XP",
      href: "/learn",
    },
  ],
];

function evaluateDailyMetric(metric: DailyMetricId, totals: RangeActivityTotals): number {
  switch (metric) {
    case "stages":
      return totals.stages;
    case "words_sentences":
      return totals.words + totals.sentences;
    case "stories_podcasts":
      return totals.stories + totals.podcasts;
    case "study_minutes":
      return totals.todayMinutes;
    case "reviews":
      return totals.reviews;
    case "daily_xp":
      return totals.xp;
  }
}

function buildDailyMissions(
  todayKey: string,
  dayNumber: number,
  claimedSet: Set<string>,
  dailyOverrides: Record<string, string>,
  rerollCharges: number,
): NirPassMissionStatus[] {
  const totals = readRangeActivityTotals(todayKey, todayKey, todayKey);
  const rot = Math.max(0, dayNumber - 1);

  return DAILY_MISSION_GROUPS.map((group, slotIdx) => {
    const defaultTpl = group[(rot + slotIdx) % group.length];
    const overrideKey = `${todayKey}:${slotIdx}`;
    const overrideId = dailyOverrides[overrideKey];
    const tpl = (overrideId ? group.find((g) => g.id === overrideId) : undefined) ?? defaultTpl;

    const key = `daily:${todayKey}:${tpl.id}`;
    const rawVal = evaluateDailyMetric(tpl.metric, totals);
    const current = Math.min(tpl.target, rawVal);
    const completed = rawVal >= tpl.target;
    const claimed = claimedSet.has(key);
    const claimable = completed && !claimed;
    const progressPct = Math.max(
      0,
      Math.min(100, Math.round((current / Math.max(1, tpl.target)) * 100)),
    );

    return {
      key,
      id: tpl.id,
      slotIdx,
      category: "daily",
      titleAr: tpl.titleAr,
      descriptionAr: tpl.descriptionAr,
      points: DAILY_MISSION_POINTS,
      current,
      target: tpl.target,
      unitAr: tpl.unitAr,
      progressPct,
      completed,
      claimed,
      claimable,
      canReroll: !claimed && !completed && rerollCharges > 0 && group.length > 1,
      href: tpl.href,
    };
  });
}

// ---------- Weekly Waves (Drops every 3 days · Valid 7 days · 300 pts · Challenging) ----------

type WeeklyMetricId =
  | "stages"
  | "words_sentences"
  | "stories_podcasts"
  | "active_days"
  | "reviews"
  | "xp";

interface WeeklyMissionTemplate {
  id: string;
  metric: WeeklyMetricId;
  titleAr: string;
  descriptionAr: string;
  target: number;
  unitAr: string;
  href: string;
}

interface WeeklyWaveDef {
  waveIndex: number;
  titleAr: string;
  unlockDay: number;
  expireDay: number;
  pointsPerMission?: number;
  missions: [WeeklyMissionTemplate, WeeklyMissionTemplate];
}

const WEEKLY_WAVE_DEFS: WeeklyWaveDef[] = [
  {
    waveIndex: 1,
    titleAr: "الموجة ١ · اختبار البداية",
    unlockDay: 1,
    expireDay: 7,
    pointsPerMission: 200,
    missions: [
      {
        id: "w1-stages",
        metric: "stages",
        titleAr: "أكمل ٥ مراحل تعليمية",
        descriptionAr: "أتمّ ٥ مراحل في المسار العام أو أوكسفورد خلال ٧ أيام",
        target: 5,
        unitAr: "مرحلة",
        href: "/learn",
      },
      {
        id: "w1-words",
        metric: "words_sentences",
        titleAr: "تعلّم ٢٥ كلمة أو جملة",
        descriptionAr: "اجمع وأتقن ٢٥ كلمة وجملة خلال أيام الموجة الأولى",
        target: 25,
        unitAr: "كلمة",
        href: "/words",
      },
    ],
  },
  {
    waveIndex: 2,
    titleAr: "الموجة ٢ · إيقاع المثابرة",
    unlockDay: 4,
    expireDay: 10,
    pointsPerMission: 200,
    missions: [
      {
        id: "w2-stories",
        metric: "stories_podcasts",
        titleAr: "أتمّ ٣ قصص أو حلقات صوتية",
        descriptionAr: "اقرأ ٣ قصص أو استمع لـ ٣ حلقات بودكاست خلال أسبوع الموجة",
        target: 3,
        unitAr: "محتوى",
        href: "/stories",
      },
      {
        id: "w2-days",
        metric: "active_days",
        titleAr: "تعلّم في ٤ أيام مختلفة",
        descriptionAr: "سجّل نشاطاً حقيقياً في ٤ أيام متفرقة ضمن فترة الموجة",
        target: 4,
        unitAr: "يوم",
        href: "/learn",
      },
    ],
  },
  {
    waveIndex: 3,
    titleAr: "الموجة ٣ · صلابة الذاكرة",
    unlockDay: 8,
    expireDay: 14,
    pointsPerMission: 200,
    missions: [
      {
        id: "w3-stages",
        metric: "stages",
        titleAr: "أكمل ٦ مراحل في المسار",
        descriptionAr: "تقدّم ٦ مراحل جديدة خلال فترة الموجة الثالثة",
        target: 6,
        unitAr: "مرحلة",
        href: "/learn",
      },
      {
        id: "w3-reviews",
        metric: "reviews",
        titleAr: "أنجز ٢٥ مراجعة ذكية",
        descriptionAr: "ثبّت ٢٥ بطاقة مراجعة متباعدة خلال ٧ أيام",
        target: 25,
        unitAr: "بطاقة",
        href: "/review",
      },
    ],
  },
  {
    waveIndex: 4,
    titleAr: "الموجة ٤ · حصاد المفردات",
    unlockDay: 11,
    expireDay: 17,
    pointsPerMission: 200,
    missions: [
      {
        id: "w4-words",
        metric: "words_sentences",
        titleAr: "أتقن ٣٥ كلمة أو جملة",
        descriptionAr: "ارفع حصيلتك بمقدار ٣٥ كلمة أو جملة خلال الموجة الرابعة",
        target: 35,
        unitAr: "كلمة",
        href: "/words",
      },
      {
        id: "w4-xp",
        metric: "xp",
        titleAr: "احصد ٨٠٠ XP خلال الموجة",
        descriptionAr: "اجمع ٨٠٠ نقطة خبرة من جميع أقسام التعلّم خلال ٧ أيام",
        target: 800,
        unitAr: "XP",
        href: "/learn",
      },
    ],
  },
  {
    waveIndex: 5,
    titleAr: "الموجة ٥ · سباق المنتصف",
    unlockDay: 15,
    expireDay: 21,
    pointsPerMission: 200,
    missions: [
      {
        id: "w5-stages",
        metric: "stages",
        titleAr: "أكمل ٧ مراحل تعليمية",
        descriptionAr: "حافظ على تصاعد التحدي بإتمام ٧ مراحل خلال ٧ أيام",
        target: 7,
        unitAr: "مرحلة",
        href: "/learn",
      },
      {
        id: "w5-days",
        metric: "active_days",
        titleAr: "تعلّم في ٥ أيام مختلفة",
        descriptionAr: "انضبط لـ ٥ أيام من أصل ٧ أيام خلال فترة الموجة",
        target: 5,
        unitAr: "يوم",
        href: "/learn",
      },
    ],
  },
  {
    waveIndex: 6,
    titleAr: "الموجة ٦ · تحدّي النخبة",
    unlockDay: 18,
    expireDay: 24,
    pointsPerMission: 200,
    missions: [
      {
        id: "w6-words",
        metric: "words_sentences",
        titleAr: "تعلّم ٤٠ كلمة أو جملة",
        descriptionAr: "مهمة عالية العائد لتوسيع معجمك اللغوي بقوة",
        target: 40,
        unitAr: "كلمة",
        href: "/words",
      },
      {
        id: "w6-reviews",
        metric: "reviews",
        titleAr: "راجع ٣٠ بطاقة ذكية",
        descriptionAr: "تجاوز حاجز ٣٠ مراجعة ذكية خلال فترة الموجة السادسة",
        target: 30,
        unitAr: "بطاقة",
        href: "/review",
      },
    ],
  },
  {
    waveIndex: 7,
    titleAr: "الموجة ٧ · الأسبوع الأخير",
    unlockDay: 22,
    expireDay: 28,
    pointsPerMission: 300,
    missions: [
      {
        id: "w7-stages",
        metric: "stages",
        titleAr: "أكمل ٨ مراحل في المسار",
        descriptionAr: "دفعة الأسبوع الأخير الكبيرة لإكمال الجوائز الكبرى",
        target: 8,
        unitAr: "مرحلة",
        href: "/learn",
      },
      {
        id: "w7-stories",
        metric: "stories_podcasts",
        titleAr: "أتمّ ٤ قصص أو حلقات صوتية",
        descriptionAr: "أربع قصص أو حلقات بودكاست خلال الأسبوع الأخير للموسم",
        target: 4,
        unitAr: "محتوى",
        href: "/stories",
      },
    ],
  },
  {
    waveIndex: 8,
    titleAr: "الموجة ٨ · الاندفاع الختامي",
    unlockDay: 25,
    expireDay: 28,
    pointsPerMission: 300,
    missions: [
      {
        id: "w8-xp",
        metric: "xp",
        titleAr: "احصد ١,٠٠٠ XP ختامية",
        descriptionAr: "دفعة الختام الحاسمة في آخر أيام الموسم لحسم الجائزة النهائية",
        target: 1000,
        unitAr: "XP",
        href: "/learn",
      },
      {
        id: "w8-words",
        metric: "words_sentences",
        titleAr: "تعلّم ٣٠ كلمة أو جملة ختامية",
        descriptionAr: "أضف ٣٠ كلمة وجملة في آخر ٤ أيام للموسم",
        target: 30,
        unitAr: "كلمة",
        href: "/words",
      },
    ],
  },
];

function evaluateWeeklyMetric(metric: WeeklyMetricId, totals: RangeActivityTotals): number {
  switch (metric) {
    case "stages":
      return totals.stages;
    case "words_sentences":
      return totals.words + totals.sentences;
    case "stories_podcasts":
      return totals.stories + totals.podcasts;
    case "active_days":
      return totals.activeDays;
    case "reviews":
      return totals.reviews;
    case "xp":
      return totals.xp;
  }
}

function buildWeeklyWaves(
  seasonStartDateKey: string,
  todayKey: string,
  seasonDayNumber: number,
  claimedSet: Set<string>,
): NirPassWeeklyWaveStatus[] {
  return WEEKLY_WAVE_DEFS.map((wave) => {
    const startDateKey = addDaysToDateKey(seasonStartDateKey, wave.unlockDay - 1);
    const endDateKey = addDaysToDateKey(seasonStartDateKey, wave.expireDay - 1);

    const status: NirPassWeeklyWaveStatus["status"] =
      seasonDayNumber < wave.unlockDay
        ? "upcoming"
        : seasonDayNumber > wave.expireDay
          ? "expired"
          : "active";

    const daysUntilUnlock = Math.max(0, wave.unlockDay - seasonDayNumber);
    const daysLeft = status === "active" ? Math.max(1, wave.expireDay - seasonDayNumber + 1) : 0;

    const totals =
      status === "upcoming"
        ? {
            stages: 0,
            stories: 0,
            podcasts: 0,
            words: 0,
            sentences: 0,
            xp: 0,
            reviews: 0,
            activeDays: 0,
            todayMinutes: 0,
          }
        : readRangeActivityTotals(startDateKey, endDateKey, todayKey);

    const missions: NirPassMissionStatus[] = wave.missions.map((tpl) => {
      const key = `weekly:${NIR_PASS_SEASON_ID}:${tpl.id}`;
      const rawVal = status === "upcoming" ? 0 : evaluateWeeklyMetric(tpl.metric, totals);
      const current = Math.min(tpl.target, rawVal);
      const completed = status !== "upcoming" && rawVal >= tpl.target;
      const claimed = claimedSet.has(key);
      const claimable = status === "active" && completed && !claimed;
      const progressPct = Math.max(
        0,
        Math.min(100, Math.round((current / Math.max(1, tpl.target)) * 100)),
      );

      return {
        key,
        id: tpl.id,
        category: "weekly",
        titleAr: tpl.titleAr,
        descriptionAr: tpl.descriptionAr,
        points: wave.pointsPerMission ?? WEEKLY_MISSION_POINTS,
        current,
        target: tpl.target,
        unitAr: tpl.unitAr,
        progressPct,
        completed,
        claimed,
        claimable,
        href: tpl.href,
        waveIndex: wave.waveIndex,
        unlockDay: wave.unlockDay,
        expireDay: wave.expireDay,
        lockedUntilDateKey: status === "upcoming" ? startDateKey : undefined,
        expired: status === "expired",
        daysLeft,
        daysUntilUnlock,
      };
    });

    return {
      waveIndex: wave.waveIndex,
      titleAr: wave.titleAr,
      unlockDay: wave.unlockDay,
      expireDay: wave.expireDay,
      startDateKey,
      endDateKey,
      status,
      daysLeft,
      daysUntilUnlock,
      missions,
    };
  });
}

// ---------- State Persistence & Claims ----------

function createDefaultState(startDateKey = getTodayDateKey()): NirPassStoreState {
  return {
    seasonId: NIR_PASS_SEASON_ID,
    seasonStartDateKey: startDateKey,
    passPoints: 0,
    claimedTiers: [],
    claimedAtByTier: {},
    claimedMissionKeys: [],
    boostCharges: 0,
    goldBoostCharges: 0,
    rerollCharges: 0,
    dailyOverrides: {},
    bonusVaultClaimedCount: 0,
    updatedAt: 0,
  };
}

export function sanitizeNirPassState(raw: unknown): NirPassStoreState {
  const today = getTodayDateKey();
  if (!raw || typeof raw !== "object") return createDefaultState(today);
  const obj = raw as Partial<NirPassStoreState>;

  const seasonStartDateKey =
    typeof obj.seasonStartDateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.seasonStartDateKey)
      ? obj.seasonStartDateKey
      : today;

  const claimedSet = new Set<number>();
  if (Array.isArray(obj.claimedTiers)) {
    for (const val of obj.claimedTiers) {
      const n = Math.floor(Number(val));
      if (Number.isInteger(n) && n >= 1 && n <= NIR_PASS_TOTAL_TIERS) {
        claimedSet.add(n);
      }
    }
  }
  const claimedTiers = Array.from(claimedSet).sort((a, b) => a - b);

  const claimedAtByTier: Record<number, number> = {};
  if (obj.claimedAtByTier && typeof obj.claimedAtByTier === "object") {
    for (const tierNum of claimedTiers) {
      const ts = Number((obj.claimedAtByTier as Record<string, unknown>)[String(tierNum)]);
      if (Number.isFinite(ts) && ts > 0) {
        claimedAtByTier[tierNum] = Math.floor(ts);
      }
    }
  }

  const missionKeysSet = new Set<string>();
  if (Array.isArray(obj.claimedMissionKeys)) {
    for (const mk of obj.claimedMissionKeys) {
      if (typeof mk === "string" && mk.trim()) {
        missionKeysSet.add(mk.trim().slice(0, 80));
      }
    }
  }

  const dailyOverrides: Record<string, string> = {};
  if (obj.dailyOverrides && typeof obj.dailyOverrides === "object") {
    const entries = Object.entries(obj.dailyOverrides as Record<string, unknown>).slice(-30);
    for (const [k, v] of entries) {
      if (typeof v === "string" && v.trim() && /^\d{4}-\d{2}-\d{2}:[012]$/.test(k)) {
        dailyOverrides[k] = v.trim().slice(0, 40);
      }
    }
  }

  const rawPoints = Math.max(0, Math.floor(Number(obj.passPoints) || 0));

  return {
    seasonId: NIR_PASS_SEASON_ID,
    seasonStartDateKey,
    passPoints: Math.min(80_000, rawPoints),
    claimedTiers,
    claimedAtByTier,
    claimedMissionKeys: Array.from(missionKeysSet).slice(-350),
    boostCharges: Math.min(20, Math.max(0, Math.floor(Number(obj.boostCharges) || 0))),
    goldBoostCharges: Math.min(20, Math.max(0, Math.floor(Number(obj.goldBoostCharges) || 0))),
    rerollCharges: Math.min(20, Math.max(0, Math.floor(Number(obj.rerollCharges) || 0))),
    dailyOverrides,
    bonusVaultClaimedCount: Math.min(
      50,
      Math.max(0, Math.floor(Number(obj.bonusVaultClaimedCount) || 0)),
    ),
    updatedAt: Math.max(0, Math.floor(Number(obj.updatedAt) || 0)),
  };
}

export function readNirPassState(): NirPassStoreState {
  if (typeof window === "undefined") return createDefaultState();
  try {
    const raw = localStorage.getItem(NIR_PASS_STORAGE_KEY);
    if (!raw) return createDefaultState();
    return sanitizeNirPassState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

function writeNirPassState(state: NirPassStoreState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(NIR_PASS_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event(NIR_PASS_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function ensureNirPassSeasonInitialized(): NirPassStoreState {
  if (typeof window === "undefined") return createDefaultState();
  try {
    const raw = localStorage.getItem(NIR_PASS_STORAGE_KEY);
    if (!raw) {
      const initial = createDefaultState(getTodayDateKey());
      initial.updatedAt = Date.now();
      localStorage.setItem(NIR_PASS_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
  } catch {
    // ignore
  }
  return readNirPassState();
}

export function computeNirPassSnapshot(
  state = readNirPassState(),
  options?: { isAdmin?: boolean },
): NirPassSnapshot {
  const isDevUnlocked = Boolean(options?.isAdmin);
  const todayKey = getTodayDateKey();
  const rawDayDiff = diffDaysBetweenDateKeys(state.seasonStartDateKey, todayKey);
  const seasonDayNumber = Math.max(1, rawDayDiff + 1);
  const clampedDay = Math.min(NIR_PASS_SEASON_DAYS, seasonDayNumber);
  const daysRemaining = Math.max(0, NIR_PASS_SEASON_DAYS - (seasonDayNumber - 1));
  const seasonEnded = seasonDayNumber > NIR_PASS_SEASON_DAYS;

  const claimedTierSet = new Set(state.claimedTiers);
  const claimedMissionSet = new Set(state.claimedMissionKeys);
  const passPoints = state.passPoints;

  let prevThreshold = 0;
  let currentTier = 0;
  let unlockedCount = 0;
  let claimableCount = 0;

  const tiers: NirPassTierStatus[] = NIR_PASS_TIERS.map((def) => {
    const unlocked = isDevUnlocked || passPoints >= def.requiredPoints;
    const claimed = claimedTierSet.has(def.tier);
    const claimable = unlocked && !claimed;

    if (unlocked) {
      currentTier = def.tier;
      unlockedCount += 1;
    }
    if (claimable) {
      claimableCount += 1;
    }

    const span = Math.max(1, def.requiredPoints - prevThreshold);
    const intoSpan = Math.max(0, passPoints - prevThreshold);
    const progressPct = unlocked
      ? 100
      : Math.max(0, Math.min(99, Math.round((intoSpan / span) * 100)));
    const pointsRemaining = isDevUnlocked ? 0 : Math.max(0, def.requiredPoints - passPoints);

    prevThreshold = def.requiredPoints;

    return {
      ...def,
      unlocked,
      claimed,
      claimable,
      claimedAt: state.claimedAtByTier[def.tier],
      progressPct,
      pointsRemaining,
    };
  });

  const nextTier = tiers.find((t) => !t.unlocked) ?? null;
  const maxPassPoints = NIR_PASS_TIERS[NIR_PASS_TIERS.length - 1].requiredPoints;
  const overallProgressPct = Math.max(
    0,
    Math.min(100, Math.round((passPoints / Math.max(1, maxPassPoints)) * 100)),
  );

  const dailyMissions = buildDailyMissions(
    todayKey,
    clampedDay,
    claimedMissionSet,
    state.dailyOverrides,
    state.rerollCharges,
  );

  const dailyCompletedCount = dailyMissions.filter((m) => m.completed).length;
  const comboKey = `daily-combo:${todayKey}`;
  const comboUnlocked = dailyCompletedCount >= dailyMissions.length;
  const comboClaimed = claimedMissionSet.has(comboKey);
  const dailyCombo: NirPassDailyComboStatus = {
    key: comboKey,
    completedCount: dailyCompletedCount,
    totalDaily: dailyMissions.length,
    bonusPoints: DAILY_COMBO_BONUS_POINTS,
    unlocked: comboUnlocked,
    claimed: comboClaimed,
    claimable: comboUnlocked && !comboClaimed,
  };

  const weeklyWaves = buildWeeklyWaves(
    state.seasonStartDateKey,
    todayKey,
    seasonDayNumber,
    claimedMissionSet,
  );

  // Post-30 Endless Legend Vault math (every +400 pts past 5,600)
  const maxTierReached = passPoints >= maxPassPoints;
  const overflowPoints = Math.max(0, passPoints - maxPassPoints);
  const totalEarnedVaults = Math.floor(overflowPoints / POST_30_VAULT_STEP_POINTS);
  const availableVaults = Math.max(0, totalEarnedVaults - state.bonusVaultClaimedCount);
  const extraIntoNext = overflowPoints % POST_30_VAULT_STEP_POINTS;
  const legendVault: NirPassLegendVaultStatus = {
    maxTierReached,
    stepPoints: POST_30_VAULT_STEP_POINTS,
    claimedCount: state.bonusVaultClaimedCount,
    availableCount: availableVaults,
    extraPointsIntoNext: extraIntoNext,
    pointsUntilNextVault: maxPassPoints > passPoints
      ? maxPassPoints - passPoints + POST_30_VAULT_STEP_POINTS
      : POST_30_VAULT_STEP_POINTS - extraIntoNext,
    progressPct: maxTierReached
      ? Math.round((extraIntoNext / POST_30_VAULT_STEP_POINTS) * 100)
      : 0,
  };

  const claimableMissions = [
    ...dailyMissions.filter((m) => m.claimable),
    ...weeklyWaves.flatMap((w) => w.missions.filter((m) => m.claimable)),
  ];
  const claimableMissionsCount =
    claimableMissions.length + (dailyCombo.claimable ? 1 : 0);
  const claimableMissionsPoints =
    claimableMissions.reduce((sum, m) => sum + m.points, 0) +
    (dailyCombo.claimable ? dailyCombo.bonusPoints : 0);

  return {
    seasonId: NIR_PASS_SEASON_ID,
    seasonTitle: NIR_PASS_SEASON_TITLE,
    seasonStartDateKey: state.seasonStartDateKey,
    todayDateKey: todayKey,
    seasonDayNumber: Math.min(NIR_PASS_SEASON_DAYS, seasonDayNumber),
    totalSeasonDays: NIR_PASS_SEASON_DAYS,
    daysRemaining,
    seasonEnded,
    passPoints,
    maxPassPoints,
    currentTier,
    unlockedCount,
    claimedCount: state.claimedTiers.length,
    claimableCount,
    totalTiers: NIR_PASS_TOTAL_TIERS,
    nextTier,
    overallProgressPct,
    seasonRank: computeSeasonRank(passPoints),
    boostCharges: state.boostCharges,
    goldBoostCharges: state.goldBoostCharges,
    rerollCharges: state.rerollCharges,
    tiers,
    dailyMissions,
    dailyCombo,
    weeklyWaves,
    legendVault,
    claimableMissionsCount,
    claimableMissionsPoints,
    isDeveloperUnlocked: isDevUnlocked,
  };
}

// ---------- Mission Actions (Claim, Boost, Reroll, Daily Combo) ----------

export function claimNirPassMission(
  missionKey: string,
  options?: { useBoost?: boolean; useGoldBoost?: boolean },
): ClaimMissionResult {
  const snapshot = computeNirPassSnapshot();
  const allMissions: NirPassMissionStatus[] = [
    ...snapshot.dailyMissions,
    ...snapshot.weeklyWaves.flatMap((w) => w.missions),
  ];
  const mission = allMissions.find((m) => m.key === missionKey);

  if (!mission) {
    return { ok: false, messageAr: "المهمة غير موجودة.", pointsGranted: 0, boostUsed: false };
  }
  if (mission.claimed) {
    return {
      ok: false,
      messageAr: "تم استلام نقاط هذه المهمة مسبقاً.",
      pointsGranted: 0,
      boostUsed: false,
    };
  }
  if (!mission.claimable) {
    return {
      ok: false,
      messageAr: mission.expired
        ? "انتهت مدة هذه الموجة الأسبوعية."
        : "أكمل المهمة أولاً لاستلام نقاطها.",
      pointsGranted: 0,
      boostUsed: false,
    };
  }

  const state = ensureNirPassSeasonInitialized();
  const canUseGoldBoost = Boolean(options?.useGoldBoost) && state.goldBoostCharges > 0;
  const canUseYellowBoost = !canUseGoldBoost && Boolean(options?.useBoost) && state.boostCharges > 0;
  const pointsGranted = canUseGoldBoost
    ? Math.round(mission.points * GOLD_BOOST_MULTIPLIER)
    : canUseYellowBoost
      ? Math.round(mission.points * BOOST_MULTIPLIER)
      : mission.points;

  const nextClaimedMissions = Array.from(
    new Set([...state.claimedMissionKeys, mission.key]),
  ).slice(-350);

  writeNirPassState({
    ...state,
    passPoints: state.passPoints + pointsGranted,
    boostCharges: canUseYellowBoost ? Math.max(0, state.boostCharges - 1) : state.boostCharges,
    goldBoostCharges: canUseGoldBoost
      ? Math.max(0, state.goldBoostCharges - 1)
      : state.goldBoostCharges,
    claimedMissionKeys: nextClaimedMissions,
    updatedAt: Date.now(),
  });

  playNiCheerSfx(canUseGoldBoost || canUseYellowBoost || mission.category === "weekly" ? 5 : 3);

  return {
    ok: true,
    pointsGranted,
    boostUsed: canUseYellowBoost,
    goldBoostUsed: canUseGoldBoost,
    messageAr: canUseGoldBoost
      ? `تم تفعيل البطاقة الصينية الذهبية (×2)! أُضيفت +${pointsGranted} نقطة نير باس`
      : canUseYellowBoost
        ? `تم تفعيل البطاقة الصينية الصفراء (×1.5)! أُضيفت +${pointsGranted} نقطة نير باس`
        : `أحسنت! أُضيفت +${pointsGranted} نقطة نير باس إلى مسارك`,
  };
}

export function redeemGreenChineseCardForPoints(): RerollMissionResult {
  const state = ensureNirPassSeasonInitialized();
  if (state.rerollCharges <= 0) {
    return { ok: false, messageAr: "لا تملك بطاقة صينية خضراء حالياً — افتحها من المحطات." };
  }
  writeNirPassState({
    ...state,
    rerollCharges: Math.max(0, state.rerollCharges - 1),
    passPoints: state.passPoints + GREEN_CARD_BURST_POINTS,
    updatedAt: Date.now(),
  });
  playNiCheerSfx(3);
  return {
    ok: true,
    messageAr: `تم تفعيل البطاقة الصينية الخضراء! أُضيفت +${GREEN_CARD_BURST_POINTS} نقطة نير باس`,
  };
}

export function claimDailyComboBonus(): ClaimMissionResult {
  const snapshot = computeNirPassSnapshot();
  const combo = snapshot.dailyCombo;
  if (combo.claimed) {
    return {
      ok: false,
      messageAr: "تم استلام مكافأة الثلاثي اليومي اليوم بالفعل.",
      pointsGranted: 0,
      boostUsed: false,
    };
  }
  if (!combo.claimable) {
    return {
      ok: false,
      messageAr: "أكمل جميع المهام اليومية الـ 3 اليوم لفتح مكافأة الثلاثي.",
      pointsGranted: 0,
      boostUsed: false,
    };
  }

  const state = ensureNirPassSeasonInitialized();
  const nextKeys = Array.from(new Set([...state.claimedMissionKeys, combo.key])).slice(-350);

  writeNirPassState({
    ...state,
    passPoints: state.passPoints + combo.bonusPoints,
    claimedMissionKeys: nextKeys,
    updatedAt: Date.now(),
  });

  playNiCheerSfx(5);

  return {
    ok: true,
    pointsGranted: combo.bonusPoints,
    boostUsed: false,
    messageAr: `إنجاز يومي كامل! أُضيفت +${combo.bonusPoints} نقطة بونص`,
  };
}

export function claimAllCompletedMissions(): {
  claimedCount: number;
  pointsGranted: number;
} {
  const snapshot = computeNirPassSnapshot();
  const claimable = [
    ...snapshot.dailyMissions.filter((m) => m.claimable),
    ...snapshot.weeklyWaves.flatMap((w) => w.missions.filter((m) => m.claimable)),
  ];
  const comboReady = snapshot.dailyCombo.claimable;
  if (claimable.length === 0 && !comboReady) {
    return { claimedCount: 0, pointsGranted: 0 };
  }

  const state = ensureNirPassSeasonInitialized();
  const missionPts = claimable.reduce((sum, m) => sum + m.points, 0);
  const pointsGranted = missionPts + (comboReady ? snapshot.dailyCombo.bonusPoints : 0);
  const nextKeys = Array.from(
    new Set([
      ...state.claimedMissionKeys,
      ...claimable.map((m) => m.key),
      ...(comboReady ? [snapshot.dailyCombo.key] : []),
    ]),
  ).slice(-350);

  writeNirPassState({
    ...state,
    passPoints: state.passPoints + pointsGranted,
    claimedMissionKeys: nextKeys,
    updatedAt: Date.now(),
  });

  playNiCheerSfx(5);

  return {
    claimedCount: claimable.length + (comboReady ? 1 : 0),
    pointsGranted,
  };
}

export function rerollDailyMission(slotIdx: number): RerollMissionResult {
  const state = ensureNirPassSeasonInitialized();
  if (state.rerollCharges <= 0) {
    return { ok: false, messageAr: "لا تملك بطاقات تبديل حالياً — افتحها من المحطات." };
  }
  const group = DAILY_MISSION_GROUPS[slotIdx];
  if (!group || group.length < 2) {
    return { ok: false, messageAr: "لا يتوفر بديل لهذه المهمة." };
  }

  const snapshot = computeNirPassSnapshot(state);
  const currentMission = snapshot.dailyMissions.find((m) => m.slotIdx === slotIdx);
  if (!currentMission || currentMission.claimed || currentMission.completed) {
    return { ok: false, messageAr: "لا يمكن تبديل مهمة مكتملة أو مستلمة." };
  }

  const currentIdx = group.findIndex((g) => g.id === currentMission.id);
  const nextTpl = group[(Math.max(0, currentIdx) + 1) % group.length];
  const overrideKey = `${snapshot.todayDateKey}:${slotIdx}`;

  writeNirPassState({
    ...state,
    rerollCharges: Math.max(0, state.rerollCharges - 1),
    dailyOverrides: {
      ...state.dailyOverrides,
      [overrideKey]: nextTpl.id,
    },
    updatedAt: Date.now(),
  });

  return {
    ok: true,
    messageAr: `تم تبديل المهمة إلى: ${nextTpl.titleAr}`,
  };
}

// ---------- Mystery Chests & Endless Legend Vault ----------

function rollMysteryChestLoot(
  tierOrVault: "standard" | "heroic" | "legend_vault",
  keysCurrent: number,
): ChestLootOutcome {
  const roll = Math.random();
  const isHeroic = tierOrVault === "heroic" || tierOrVault === "legend_vault";
  const baseXp = isHeroic ? 320 : 180;
  const bonusXp = roll < 0.35 ? (isHeroic ? 120 : 80) : 0;

  // Modest key reward (only +1 normal key if space exists; otherwise clean +75 XP)
  const desiredKeys = 1;
  const availableKeyRoom = Math.max(0, MAX_KEYS - keysCurrent);
  const grantedNormalKeys = Math.min(desiredKeys, availableKeyRoom);
  const overflowKeyXp = (desiredKeys - grantedNormalKeys) * 75;

  // Strategic roll: either Pass Points boost OR Yellow Boost Charge (×1.5)
  const grantBoost = roll >= 0.72;
  const passPts = grantBoost ? (isHeroic ? 100 : 60) : isHeroic ? 140 : 90;
  const boostCharges = grantBoost ? 1 : 0;

  const totalXp = baseXp + bonusXp + overflowKeyXp;
  const items: string[] = [`+${totalXp.toLocaleString("en-US")} نقطة خبرة (XP)`];
  if (grantedNormalKeys > 0) {
    items.push(`+${grantedNormalKeys} مفتاح عادي`);
  }
  if (passPts > 0) {
    items.push(`+${passPts} نقطة نير باس`);
  }
  if (boostCharges > 0) {
    items.push(`+1 بطاقة صينية صفراء (×1.5)`);
  }

  return {
    headlineAr:
      tierOrVault === "legend_vault"
        ? "مكافأة صندوق الأساطير"
        : tierOrVault === "heroic"
          ? "كنز صندوق الأبطال"
          : "مفاجأة صندوق الموسم",
    items,
    xpGranted: totalXp,
    normalKeysGranted: grantedNormalKeys,
    passPointsGranted: passPts,
    boostChargesGranted: boostCharges,
  };
}

export function claimLegendVaultChest(): ClaimVaultResult {
  const snapshot = computeNirPassSnapshot();
  if (!snapshot.legendVault.maxTierReached || snapshot.legendVault.availableCount <= 0) {
    return {
      ok: false,
      messageAr: `اجمع ${snapshot.legendVault.pointsUntilNextVault} نقطة إضافية لفتح صندوق الأساطير التالي.`,
    };
  }

  const state = ensureNirPassSeasonInitialized();
  const keysState = readAndSyncStageKeys();
  const loot = rollMysteryChestLoot("legend_vault", keysState.keys);
  const now = Date.now();

  writeNirPassState({
    ...state,
    passPoints: state.passPoints + loot.passPointsGranted,
    boostCharges: Math.min(20, state.boostCharges + loot.boostChargesGranted),
    bonusVaultClaimedCount: state.bonusVaultClaimedCount + 1,
    updatedAt: now,
  });

  if (loot.xpGranted > 0) addAccountBonusXp(loot.xpGranted);
  if (loot.normalKeysGranted > 0) addNormalKeys(loot.normalKeysGranted, now);

  playNiCheerSfx(5);

  return {
    ok: true,
    loot,
    messageAr: `${loot.headlineAr}: ${loot.items.join(" · ")}`,
  };
}

// ---------- Tier Claim Logic ----------

export function claimNirPassTier(
  tierNumber: number,
  options?: { isAdmin?: boolean },
): ClaimTierResult {
  const def = NIR_PASS_TIERS.find((t) => t.tier === tierNumber);
  if (!def) {
    return { ok: false, reason: "invalid_tier", messageAr: "المحطة غير موجودة." };
  }

  const isDev = Boolean(options?.isAdmin);
  const state = ensureNirPassSeasonInitialized();
  if (state.claimedTiers.includes(tierNumber)) {
    return { ok: false, reason: "already_claimed", messageAr: "تم استلام هذه الجائزة مسبقاً." };
  }

  if (!isDev && state.passPoints < def.requiredPoints) {
    const rem = (def.requiredPoints - state.passPoints).toLocaleString("en-US");
    return {
      ok: false,
      reason: "locked",
      messageAr: `تحتاج ${rem} نقطة نير باس إضافية من المهام لفتح المحطة ${tierNumber}.`,
    };
  }

  const keysState = readAndSyncStageKeys();
  const normalKeys = def.reward.normalKeys ?? 0;
  const goldenKeys = def.reward.goldenKeys ?? 0;
  const gemsAmount = def.reward.gems ?? 0;
  const xpAmount = def.reward.xp ?? 0;
  const boostCharges = def.reward.boostCharges ?? 0;
  const goldBoostCharges = def.reward.goldBoostCharges ?? 0;
  const rerollCharges = def.reward.rerollCharges ?? 0;
  const cosmeticIds = [
    ...(def.reward.cosmeticId ? [def.reward.cosmeticId] : []),
    ...(def.reward.extraCosmeticIds ?? []),
  ];
  const mysteryTier = def.reward.mysteryTier;

  let grantableNormalKeys = normalKeys;
  let overflowKeyXp = 0;

  if (normalKeys > 0) {
    if (!isDev) {
      if (keysState.keys >= MAX_KEYS) {
        return {
          ok: false,
          reason: "keys_full",
          messageAr: `رصيد المفاتيح العادية ممتلئ (${MAX_KEYS}/${MAX_KEYS}) — افتح مرحلة أولاً حتى لا تضيع الجائزة.`,
        };
      }
      if (keysState.keys + normalKeys > MAX_KEYS) {
        return {
          ok: false,
          reason: "keys_full",
          messageAr: `رصيدك الحالي ${keysState.keys}/${MAX_KEYS} مفتاحاً — افتح مرحلة أولاً لتتسع لـ +${normalKeys} مفاتيح كاملة.`,
        };
      }
    } else {
      const room = Math.max(0, MAX_KEYS - keysState.keys);
      grantableNormalKeys = Math.min(normalKeys, room);
      overflowKeyXp = (normalKeys - grantableNormalKeys) * 80;
    }
  }

  if (!isDev && goldenKeys > 0 && keysState.goldenKeys + goldenKeys > MAX_GOLDEN_KEYS) {
    return {
      ok: false,
      reason: "golden_keys_full",
      messageAr: `وصلت إلى الحد الأقصى للمفاتيح الذهبية (${MAX_GOLDEN_KEYS}).`,
    };
  }

  const now = Date.now();
  const nextClaimed = [...state.claimedTiers, tierNumber].sort((a, b) => a - b);
  const nextClaimedAt = { ...state.claimedAtByTier, [tierNumber]: now };

  let chestLoot: ChestLootOutcome | undefined;
  if (mysteryTier) {
    chestLoot = rollMysteryChestLoot(mysteryTier, keysState.keys);
  }

  let duplicateCosmeticXp = 0;
  if (cosmeticIds.length > 0) {
    const appearance = readCompanionAppearance();
    const unowned = cosmeticIds.filter((cid) => !appearance.unlockedRewardIds.includes(cid));
    if (unowned.length === 0) {
      duplicateCosmeticXp = 200;
    }
    unlockCustomRewards(cosmeticIds);
  }

  const extraPassPoints = chestLoot?.passPointsGranted ?? 0;
  const extraBoost = boostCharges + (chestLoot?.boostChargesGranted ?? 0);

  writeNirPassState({
    ...state,
    passPoints: state.passPoints + extraPassPoints,
    boostCharges: Math.min(20, state.boostCharges + extraBoost),
    goldBoostCharges: Math.min(20, state.goldBoostCharges + goldBoostCharges),
    rerollCharges: Math.min(20, state.rerollCharges + rerollCharges),
    claimedTiers: nextClaimed,
    claimedAtByTier: nextClaimedAt,
    updatedAt: now,
  });

  const totalXp = xpAmount + duplicateCosmeticXp + overflowKeyXp + (chestLoot?.xpGranted ?? 0);
  if (totalXp > 0) {
    addAccountBonusXp(totalXp);
  }
  const totalNormalKeys = grantableNormalKeys + (chestLoot?.normalKeysGranted ?? 0);
  if (totalNormalKeys > 0) {
    addNormalKeys(totalNormalKeys, now);
  }
  if (goldenKeys > 0) {
    addGoldenKeys(goldenKeys, now);
  }
  if (gemsAmount > 0) {
    addGems(gemsAmount, now);
  }

  playNiCheerSfx(def.isMilestone || mysteryTier ? 5 : 3);

  const msg = chestLoot
    ? `${chestLoot.headlineAr} (المحطة ${def.tier}): ${chestLoot.items.join(" · ")}`
    : duplicateCosmeticXp > 0
      ? `تم استلام المحطة ${def.tier}: ${def.reward.labelAr} + ${duplicateCosmeticXp} XP تعويض زينة مملوكة`
      : `تم استلام جائزة المحطة ${def.tier}: ${def.reward.labelAr}`;

  return {
    ok: true,
    tier: def,
    chestLoot,
    duplicateCosmeticXp,
    messageAr: msg,
  };
}

export function claimAllUnlockedNirPassTiers(options?: {
  isAdmin?: boolean;
}): ClaimAllResult {
  const snapshot = computeNirPassSnapshot(readNirPassState(), options);
  const claimable = snapshot.tiers.filter((t) => t.claimable);

  const claimedTiers: NirPassTierDef[] = [];
  let skippedKeysFullCount = 0;
  let xpGranted = 0;
  let normalKeysGranted = 0;
  let goldenKeysGranted = 0;
  let gemsGranted = 0;
  const cosmeticsUnlocked: string[] = [];
  let boostsGranted = 0;
  let goldBoostsGranted = 0;
  let rerollsGranted = 0;
  let chestsOpened = 0;

  for (const tier of claimable) {
    const res = claimNirPassTier(tier.tier, options);
    if (res.ok && res.tier) {
      claimedTiers.push(res.tier);
      xpGranted +=
        (res.tier.reward.xp ?? 0) +
        (res.duplicateCosmeticXp ?? 0) +
        (res.chestLoot?.xpGranted ?? 0);
      normalKeysGranted +=
        (res.tier.reward.normalKeys ?? 0) + (res.chestLoot?.normalKeysGranted ?? 0);
      goldenKeysGranted += res.tier.reward.goldenKeys ?? 0;
      gemsGranted += res.tier.reward.gems ?? 0;
      if (res.tier.reward.cosmeticNameAr) {
        cosmeticsUnlocked.push(res.tier.reward.cosmeticNameAr);
      }
      if (res.tier.reward.extraCosmeticNamesAr) {
        cosmeticsUnlocked.push(...res.tier.reward.extraCosmeticNamesAr);
      }
      boostsGranted +=
        (res.tier.reward.boostCharges ?? 0) + (res.chestLoot?.boostChargesGranted ?? 0);
      goldBoostsGranted += res.tier.reward.goldBoostCharges ?? 0;
      rerollsGranted += res.tier.reward.rerollCharges ?? 0;
      if (res.chestLoot) chestsOpened += 1;
    } else if (res.reason === "keys_full") {
      skippedKeysFullCount += 1;
    }
  }

  return {
    claimedTiers,
    skippedKeysFullCount,
    xpGranted,
    normalKeysGranted,
    goldenKeysGranted,
    gemsGranted,
    cosmeticsUnlocked,
    boostsGranted,
    goldBoostsGranted,
    rerollsGranted,
    chestsOpened,
  };
}

export function developerGrantPassPoints(deltaPoints = 600): void {
  const state = ensureNirPassSeasonInitialized();
  writeNirPassState({
    ...state,
    passPoints: state.passPoints + Math.max(0, Math.floor(deltaPoints)),
    boostCharges: Math.max(state.boostCharges, 2),
    goldBoostCharges: Math.max(state.goldBoostCharges, 2),
    rerollCharges: Math.max(state.rerollCharges, 4),
    updatedAt: Date.now(),
  });
}

export function developerResetPassProgress(): void {
  const fresh = createDefaultState(getTodayDateKey());
  fresh.updatedAt = Date.now();
  writeNirPassState(fresh);
}

export function useNirPass(): NirPassSnapshot {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    void checkIsModeratorAdmin(user).then((ok) => {
      if (active) setIsAdmin(ok);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const [snapshot, setSnapshot] = useState<NirPassSnapshot>(() =>
    computeNirPassSnapshot(readNirPassState(), { isAdmin: false }),
  );

  const refresh = useCallback(() => {
    setSnapshot(computeNirPassSnapshot(readNirPassState(), { isAdmin }));
  }, [isAdmin]);

  useEffect(() => {
    ensureNirPassSeasonInitialized();
    refresh();
    window.addEventListener(NIR_PASS_EVENT, refresh);
    window.addEventListener(GOALS_CHANGE_EVENT, refresh);
    window.addEventListener(STAGE_KEYS_EVENT, refresh);
    window.addEventListener("lugha-sync", refresh);
    window.addEventListener("lugha-review-sync", refresh);
    window.addEventListener("lugha-activity-change", refresh);
    window.addEventListener("nearfa-real-study-update", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(NIR_PASS_EVENT, refresh);
      window.removeEventListener(GOALS_CHANGE_EVENT, refresh);
      window.removeEventListener(STAGE_KEYS_EVENT, refresh);
      window.removeEventListener("lugha-sync", refresh);
      window.removeEventListener("lugha-review-sync", refresh);
      window.removeEventListener("lugha-activity-change", refresh);
      window.removeEventListener("nearfa-real-study-update", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  return snapshot;
}
