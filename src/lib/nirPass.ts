import { useCallback, useEffect, useRef, useState } from "react";
import { getTodayDateKey } from "./analytics";
import {
  readCompanionAppearance,
  unlockCustomRewards,
} from "./companionAppearance";
import { DAILY_ROUTINE_EVENT, readAllDailyRoutines } from "./dailyRoutine";
import { GOALS_CHANGE_EVENT, readAllGoalsProgress } from "./goals";
import { addAccountBonusXp } from "./levelSystem";
import { playNiCheerSfx } from "./niSounds";
import { getRealStudyTrackerState } from "./realStudyTracker";
import {
  addGems,
  addGoldenKeys,
  addNormalKeys,
  MAX_GOLDEN_KEYS,
  MAX_KEYS,
  readAndSyncStageKeys,
  spendGems,
  STAGE_KEYS_EVENT,
} from "./stageKeys";
import {
  diffDateKeysInclusiveDays,
  NIR_PASS_CONFIG_EVENT,
  readCachedNirPassConfig,
  type NirPassCustomMission,
  type NirPassEditableRewardKind,
} from "./nirPassConfig";

export const NIR_PASS_STORAGE_KEY = "nearfa-nir-pass-v1";
export const NIR_PASS_EVENT = "nearfa-nir-pass-change";
export const NIR_PASS_SEASON_ID = "s1-free";
export const NIR_PASS_SEASON_TITLE = "الموسم الأول · نير باس المجاني";
export const NIR_PASS_DEFAULT_START_DATE = "2026-12-25";
export const NIR_PASS_DEFAULT_END_DATE = "2027-02-01";
export const NIR_PASS_SEASON_DAYS = 39;
export const NIR_PASS_TOTAL_TIERS = 30;
export const DAILY_MISSION_POINTS = 180;
export const DAILY_COMBO_BONUS_POINTS = 60;
export const WEEKLY_MISSION_POINTS = 1200;
export const FINAL_WEEK_MISSION_POINTS = 1200;
export const WEEKLY_WAVE_CADENCE_DAYS = 7;
export const WEEKLY_WAVE_DURATION_DAYS = 7;
export const BOOST_MULTIPLIER = 1.5;
export const GOLD_BOOST_MULTIPLIER = 2.0;
export const GREEN_CARD_BURST_POINTS = 200;
export const POST_30_VAULT_STEP_POINTS = 1500;

export type ChineseCardColor = "green" | "yellow" | "gold";
export type MysteryChestTier = "standard" | "epic" | "golden";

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

export interface NirPassChoiceOption {
  id: string;
  cosmeticId: string;
  character: "na" | "ni";
  labelAr: string;
  shortLabelAr: string;
  previewPatch: Record<string, string>;
}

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
  choiceOptions?: NirPassChoiceOption[];
  boostCharges?: number;
  goldBoostCharges?: number;
  rerollCharges?: number;
  chineseCardColor?: ChineseCardColor;
  mysteryTier?: MysteryChestTier;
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
  skippedTiers?: number[];
  claimedAtByTier: Record<number, number>;
  chosenOptionByTier: Record<number, string>;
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
  skipped?: boolean;
  claimed: boolean;
  claimable: boolean;
  claimedAt?: number;
  chosenOptionId?: string;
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
  chestTier: MysteryChestTier | "legend_vault";
  headlineAr: string;
  items: string[];
  xpGranted: number;
  normalKeysGranted: number;
  goldenKeysGranted: number;
  gemsGranted: number;
  passPointsGranted: number;
  boostChargesGranted: number;
  goldBoostChargesGranted: number;
  rerollChargesGranted: number;
  primaryKind:
    | "gems"
    | "normal_keys"
    | "golden_keys"
    | "xp"
    | "card_green"
    | "card_red"
    | "card_gold";
  primaryAmount: number;
}

export interface ClaimTierResult {
  ok: boolean;
  reason?:
    | "invalid_tier"
    | "locked"
    | "already_claimed"
    | "choice_required"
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
  choiceOptions?: NirPassChoiceOption[];
  boostCharges?: number;
  goldBoostCharges?: number;
  rerollCharges?: number;
  mysteryTier?: MysteryChestTier;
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
  const hasChoices = Boolean(parts.choiceOptions && parts.choiceOptions.length > 0);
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
    hasCosmetic || hasChoices,
    boostCharges > 0,
    goldBoostCharges > 0,
    rerollCharges > 0,
    Boolean(mysteryTier),
  ].filter(Boolean).length;

  const kind: NirPassRewardKind =
    mysteryTier
      ? "mystery_chest"
      : (hasCosmetic || hasChoices) && activeKinds > 1
        ? "cosmetic"
        : activeKinds > 1
          ? "combo"
          : goldenKeys > 0
            ? "golden_keys"
            : gems > 0
              ? "gems"
              : hasCosmetic || hasChoices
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
    const label =
      mysteryTier === "golden"
        ? "صندوق ذهبي"
        : mysteryTier === "epic"
          ? "صندوق مميز"
          : "صندوق عادي";
    longParts.push(label);
    shortParts.push(label);
  }
  if (hasChoices && parts.choiceOptions) {
    const joined = parts.choiceOptions.map((c) => c.shortLabelAr).join(" أو ");
    longParts.push(`اختيار: ${joined}`);
    shortParts.push(joined);
  } else if (hasCosmetic && parts.cosmeticNameAr) {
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
        ? "البطاقة الذهبية (×2)"
        : `${goldBoostCharges} بطاقات ذهبية (×2)`,
    );
    shortParts.push(`+${goldBoostCharges} مضاعفة ×2`);
  }
  if (boostCharges > 0) {
    longParts.push(
      boostCharges === 1
        ? "بطاقة مضاعفة (×1.5)"
        : `${boostCharges} بطاقات مضاعفة (×1.5)`,
    );
    shortParts.push(`+${boostCharges} مضاعفة ×1.5`);
  }
  if (rerollCharges > 0) {
    longParts.push(
      rerollCharges === 1
        ? "بطاقة تغيير مهمة"
        : `${rerollCharges} بطاقات تغيير مهمة`,
    );
    shortParts.push(`+${rerollCharges} تغيير مهمة`);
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
    ...(parts.choiceOptions ? { choiceOptions: parts.choiceOptions } : {}),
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
 * 30 Balanced Tiers (1,000 → 30,000 XP across 39 Days: 2026-12-25 → 2027-02-01):
 * - 1,000 XP per tier · 9 tiers = 9,000 XP/week (4,200 daily + 4,800 weekly = 9,000/week).
 * - Standard Chests at 3 & 16 include Green Reroll Card option.
 * - Epic Chests at 8 & 20 include Red x1.5 Boost Card option.
 * - Golden Chest at 25 includes Gold x2 Card option.
 * - Choice Milestones at Tiers 5 (Na/Ni Hat), 15 (Na/Ni Rose Accessories), 30 (Na Pink Hair / Ni Floral Necklace).
 */
export const NIR_PASS_TIERS: NirPassTierDef[] = [
  {
    tier: 1,
    requiredPoints: 1000,
    titleAr: "انطلاقة الموسم",
    subtitleAr: "+100 خبرة",
    reward: buildReward({ xp: 100 }),
  },
  {
    tier: 2,
    requiredPoints: 2000,
    titleAr: "مفتاحان عاديان",
    subtitleAr: "لفتح المراحل",
    reward: buildReward({ normalKeys: 2 }),
  },
  {
    tier: 3,
    requiredPoints: 3000,
    titleAr: "الصندوق العادي",
    subtitleAr: "جوهرتان · ٣ مفاتيح · 100 XP · بطاقة تغيير",
    reward: buildReward({ mysteryTier: "standard" }),
  },
  {
    tier: 4,
    requiredPoints: 4000,
    titleAr: "بطاقة تغيير مهمة",
    subtitleAr: "بدّل أي مهمة أو +200 XP",
    reward: buildReward({ rerollCharges: 1 }),
  },
  {
    tier: 5,
    requiredPoints: 5000,
    titleAr: "اختيار القبعة",
    subtitleAr: "اختر قبعة واحدة فقط",
    reward: buildReward({
      xp: 150,
      choiceOptions: [
        {
          id: "na-hat",
          cosmeticId: "na-hat-season1",
          character: "na",
          labelAr: "قبعة نا الياقوتية",
          shortLabelAr: "قبعة نا",
          previewPatch: { naHatStyle: "season1" },
        },
        {
          id: "ni-hat",
          cosmeticId: "crimson-flame",
          character: "ni",
          labelAr: "قبعة ني الياقوتية",
          shortLabelAr: "قبعة ني",
          previewPatch: { niHatStyle: "straw", niHatColorId: "crimson-flame" },
        },
      ],
    }),
    isMilestone: true,
  },
  {
    tier: 6,
    requiredPoints: 6000,
    titleAr: "بطاقة مضاعفة ×1.5",
    subtitleAr: "ضاعف نقاط مهمتك",
    reward: buildReward({ boostCharges: 1 }),
  },
  {
    tier: 7,
    requiredPoints: 7000,
    titleAr: "دفعة خبرة",
    subtitleAr: "+150 خبرة",
    reward: buildReward({ xp: 150 }),
  },
  {
    tier: 8,
    requiredPoints: 8000,
    titleAr: "الصندوق الإبك",
    subtitleAr: "٥ جواهر · ٥ مفاتيح · 500 XP · بطاقة ×1.5",
    reward: buildReward({ mysteryTier: "epic" }),
    isMilestone: true,
  },
  {
    tier: 9,
    requiredPoints: 9000,
    titleAr: "مفتاحان عاديان",
    subtitleAr: "لعبور المسار",
    reward: buildReward({ normalKeys: 2 }),
  },
  {
    tier: 10,
    requiredPoints: 10000,
    titleAr: "جواهر المحطة ١٠",
    subtitleAr: "5 جواهر + 200 خبرة",
    reward: buildReward({ gems: 5, xp: 200 }),
    isMilestone: true,
  },
  {
    tier: 11,
    requiredPoints: 11000,
    titleAr: "بطاقة تغيير مهمة",
    subtitleAr: "بدّل أي مهمة أو +200 XP",
    reward: buildReward({ rerollCharges: 1 }),
  },
  {
    tier: 12,
    requiredPoints: 12000,
    titleAr: "رصيد الخبرة",
    subtitleAr: "+180 خبرة",
    reward: buildReward({ xp: 180 }),
  },
  {
    tier: 13,
    requiredPoints: 13000,
    titleAr: "بطاقة مضاعفة ×1.5",
    subtitleAr: "ضاعف نقاط مهمتك",
    reward: buildReward({ boostCharges: 1 }),
  },
  {
    tier: 14,
    requiredPoints: 14000,
    titleAr: "مفتاحان عاديان",
    subtitleAr: "لفتح نقطتين",
    reward: buildReward({ normalKeys: 2 }),
  },
  {
    tier: 15,
    requiredPoints: 15000,
    titleAr: "إكسسوارات وردية",
    subtitleAr: "اختر شخصية واحدة",
    reward: buildReward({
      goldenKeys: 1,
      xp: 200,
      choiceOptions: [
        {
          id: "na-acc",
          cosmeticId: "na-accessories-rose",
          character: "na",
          labelAr: "إكسسوارات نا الوردية",
          shortLabelAr: "إكسسوارات نا",
          previewPatch: { naOutfitId: "outfit-crimson" },
        },
        {
          id: "ni-acc",
          cosmeticId: "ni-accessories-rose",
          character: "ni",
          labelAr: "إكسسوارات ني الوردية",
          shortLabelAr: "إكسسوارات ني",
          previewPatch: { niOutfitId: "outfit-crimson" },
        },
      ],
    }),
    isMilestone: true,
  },
  {
    tier: 16,
    requiredPoints: 16000,
    titleAr: "الصندوق العادي",
    subtitleAr: "جوهرتان · ٣ مفاتيح · 100 XP · بطاقة تغيير",
    reward: buildReward({ mysteryTier: "standard" }),
  },
  {
    tier: 17,
    requiredPoints: 17000,
    titleAr: "البطاقة الذهبية ×2",
    subtitleAr: "مضاعفة كاملة لنقاط المهمة",
    reward: buildReward({ goldBoostCharges: 1 }),
  },
  {
    tier: 18,
    requiredPoints: 18000,
    titleAr: "خبرة النصف",
    subtitleAr: "+220 خبرة",
    reward: buildReward({ xp: 220 }),
  },
  {
    tier: 19,
    requiredPoints: 19000,
    titleAr: "بطاقة تغيير مهمة",
    subtitleAr: "بدّل أي مهمة أو +200 XP",
    reward: buildReward({ rerollCharges: 1 }),
  },
  {
    tier: 20,
    requiredPoints: 20000,
    titleAr: "الصندوق الإبك",
    subtitleAr: "٥ جواهر · ٥ مفاتيح · 500 XP · بطاقة ×1.5",
    reward: buildReward({ mysteryTier: "epic" }),
    isMilestone: true,
  },
  {
    tier: 21,
    requiredPoints: 21000,
    titleAr: "مفتاحان عاديان",
    subtitleAr: "للمراحل التالية",
    reward: buildReward({ normalKeys: 2 }),
  },
  {
    tier: 22,
    requiredPoints: 22000,
    titleAr: "شحنة النخبة",
    subtitleAr: "+250 خبرة",
    reward: buildReward({ xp: 250 }),
  },
  {
    tier: 23,
    requiredPoints: 23000,
    titleAr: "بطاقة مضاعفة ×1.5",
    subtitleAr: "ضاعف نقاط مهمتك",
    reward: buildReward({ boostCharges: 1 }),
  },
  {
    tier: 24,
    requiredPoints: 24000,
    titleAr: "بطاقة تغيير مهمة",
    subtitleAr: "بدّل أي مهمة أو +200 XP",
    reward: buildReward({ rerollCharges: 1 }),
  },
  {
    tier: 25,
    requiredPoints: 25000,
    titleAr: "الصندوق الذهبي",
    subtitleAr: "١٠ جواهر · ٣ ذهبية · 2000 XP · بطاقة ×2",
    reward: buildReward({ mysteryTier: "golden" }),
    isMilestone: true,
  },
  {
    tier: 26,
    requiredPoints: 26000,
    titleAr: "مفتاحان عاديان",
    subtitleAr: "آخر مفتاحين",
    reward: buildReward({ normalKeys: 2 }),
  },
  {
    tier: 27,
    requiredPoints: 27000,
    titleAr: "عتبة التتويج",
    subtitleAr: "+300 خبرة",
    reward: buildReward({ xp: 300 }),
  },
  {
    tier: 28,
    requiredPoints: 28000,
    titleAr: "البطاقة الذهبية ×2",
    subtitleAr: "مضاعفة كاملة لنقاط المهمة",
    reward: buildReward({ goldBoostCharges: 1 }),
  },
  {
    tier: 29,
    requiredPoints: 29000,
    titleAr: "الخطوة الأخيرة",
    subtitleAr: "+350 خبرة",
    reward: buildReward({ xp: 350 }),
  },
  {
    tier: 30,
    requiredPoints: 30000,
    titleAr: "الجائزة الكبرى",
    subtitleAr: "شعر نا الوردي أو قلادة ني",
    reward: buildReward({
      xp: 500,
      goldenKeys: 1,
      choiceOptions: [
        {
          id: "na-hair",
          cosmeticId: "na-hair-rose",
          character: "na",
          labelAr: "شعر نا الوردي",
          shortLabelAr: "شعر نا",
          previewPatch: { naHairPresetId: "na-hair-rose" },
        },
        {
          id: "ni-neck",
          cosmeticId: "ni-necklace-rose",
          character: "ni",
          labelAr: "قلادة ني الزهرية",
          shortLabelAr: "قلادة ني",
          previewPatch: { niNecklaceStyle: "rose-flowers" },
        },
      ],
    }),
    isMilestone: true,
    isGrandFinale: true,
  },
];

// ---------- Seasonal Competitive Rank Ladder ----------

const SEASON_RANKS: Array<{ id: string; titleAr: string; minPoints: number }> = [
  { id: "starter", titleAr: "مبتدئ السكة", minPoints: 0 },
  { id: "runner", titleAr: "عدّاء المسار", minPoints: 5000 },
  { id: "hunter", titleAr: "صيّاد الموجات", minPoints: 10000 },
  { id: "elite", titleAr: "نخبة المحطات", minPoints: 15000 },
  { id: "master", titleAr: "سيّد الموسم", minPoints: 22000 },
  { id: "legend", titleAr: "أسطورة نير باس", minPoints: 30000 },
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
  let goalReviews = 0;
  const activeDatesSet = new Set<string>();

  for (const rec of Object.values(goalsMap)) {
    if (!rec || rec.dateKey < startDateKey || rec.dateKey > endDateKey) continue;
    stages += rec.stages;
    stories += rec.stories;
    podcasts += rec.podcasts;
    words += rec.words;
    sentences += rec.sentences;
    xp += rec.xp;
    goalReviews += rec.reviews ?? 0;
    if (
      rec.stages > 0 ||
      rec.stories > 0 ||
      rec.podcasts > 0 ||
      rec.words > 0 ||
      rec.sentences > 0 ||
      (rec.reviews ?? 0) > 0 ||
      rec.xp > 0
    ) {
      activeDatesSet.add(rec.dateKey);
    }
  }

  let routineReviews = 0;
  for (const routine of Object.values(readAllDailyRoutines())) {
    if (!routine || routine.dateKey < startDateKey || routine.dateKey > endDateKey) continue;
    routineReviews += routine.reviewsCount ?? 0;
    if (routine.lessonDone || routine.immersionDone || routine.reviewsCount > 0) {
      activeDatesSet.add(routine.dateKey);
    }
  }

  const startMs = dateKeyToDayStartMs(startDateKey);
  const endMs = dateKeyToDayEndMs(endDateKey);

  let srsReviews = 0;
  try {
    const rawReviews = JSON.parse(localStorage.getItem("lugha-srs-review-v1") ?? "[]");
    if (Array.isArray(rawReviews)) {
      for (const item of rawReviews) {
        if (!item || typeof item !== "object") continue;
        const ts = Number((item as { lastReviewedAt?: unknown }).lastReviewedAt);
        if (Number.isFinite(ts) && ts >= startMs && ts <= endMs) {
          srsReviews += 1;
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
    reviews: Math.max(srsReviews, goalReviews, routineReviews),
    activeDays: activeDatesSet.size,
    todayMinutes,
  };
}

// ---------- Daily Missions (3 Easy Rotating Missions/Day · 180 XP each + 60 Combo = 600 XP/Day = 4,200 XP/Week) ----------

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
  [
    {
      id: "d-stage-1",
      metric: "stages",
      titleAr: "أكمل مرحلة واحدة",
      descriptionAr: "أي مرحلة في المسار أو أوكسفورد",
      target: 1,
      unitAr: "مرحلة",
      href: "/learn",
    },
    {
      id: "d-study-3m",
      metric: "study_minutes",
      titleAr: "تعلّم ٣ دقائق اليوم",
      descriptionAr: "وقت تعلّم فعّال",
      target: 3,
      unitAr: "دقيقة",
      href: "/learn",
    },
    {
      id: "d-stage-2",
      metric: "stages",
      titleAr: "أكمل مرحلتين سريعتين",
      descriptionAr: "تقدّم خطوتين بالمسار",
      target: 2,
      unitAr: "مرحلة",
      href: "/learn",
    },
    {
      id: "d-study-5m",
      metric: "study_minutes",
      titleAr: "تعلّم ٥ دقائق متواصلة",
      descriptionAr: "تركيز يومي سريع",
      target: 5,
      unitAr: "دقيقة",
      href: "/oxford-path",
    },
    {
      id: "d-stage-oxford",
      metric: "stages",
      titleAr: "مرحلة في مسار أوكسفورد",
      descriptionAr: "تدرّب على مرحلة جديدة",
      target: 1,
      unitAr: "مرحلة",
      href: "/oxford-path",
    },
  ],
  [
    {
      id: "d-words-10",
      metric: "words_sentences",
      titleAr: "١٠ كلمات أو جمل جديدة",
      descriptionAr: "مفردات أو جمل يومية",
      target: 10,
      unitAr: "كلمة",
      href: "/words",
    },
    {
      id: "d-story-1",
      metric: "stories_podcasts",
      titleAr: "اقرأ قصة واحدة",
      descriptionAr: "قصة أو حلقة بودكاست",
      target: 1,
      unitAr: "محتوى",
      href: "/stories",
    },
    {
      id: "d-words-8",
      metric: "words_sentences",
      titleAr: "٨ كلمات سريعة",
      descriptionAr: "احفظ أو راجع كلماتك",
      target: 8,
      unitAr: "كلمة",
      href: "/words",
    },
    {
      id: "d-story-2",
      metric: "stories_podcasts",
      titleAr: "قصتان أو حلقتان",
      descriptionAr: "قراءة أو استماع ممتع",
      target: 2,
      unitAr: "محتوى",
      href: "/stories",
    },
    {
      id: "d-words-12",
      metric: "words_sentences",
      titleAr: "١٢ كلمة أو جملة",
      descriptionAr: "توسيع الرصيد اللغوي",
      target: 12,
      unitAr: "كلمة",
      href: "/sentences",
    },
  ],
  [
    {
      id: "d-review-6",
      metric: "reviews",
      titleAr: "راجع ٦ بطاقات سريعة",
      descriptionAr: "مراجعة ذكية لثبيت الحفظ",
      target: 6,
      unitAr: "بطاقة",
      href: "/review",
    },
    {
      id: "d-xp-80",
      metric: "daily_xp",
      titleAr: "اجمع ٨٠ XP اليوم",
      descriptionAr: "من أي نشاط تعليمي",
      target: 80,
      unitAr: "XP",
      href: "/learn",
    },
    {
      id: "d-review-10",
      metric: "reviews",
      titleAr: "راجع ١٠ بطاقات ذكية",
      descriptionAr: "جلسة تنشيط الذاكرة",
      target: 10,
      unitAr: "بطاقة",
      href: "/review",
    },
    {
      id: "d-xp-120",
      metric: "daily_xp",
      titleAr: "اجمع ١٢٠ XP اليوم",
      descriptionAr: "تقدّم عبر المسار أو القصص",
      target: 120,
      unitAr: "XP",
      href: "/learn",
    },
    {
      id: "d-words-6",
      metric: "words_sentences",
      titleAr: "تدرّب على ٦ جمل",
      descriptionAr: "قراءة واستماع سريع",
      target: 6,
      unitAr: "جملة",
      href: "/sentences",
    },
  ],
];

function hashSeedStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function selectDailySlotTemplates(dateKey: string, excludeIds?: Set<string>): DailyMissionTemplate[] {
  const usedMetrics = new Set<DailyMetricId>();
  const picked: DailyMissionTemplate[] = [];

  for (let slotIdx = 0; slotIdx < DAILY_MISSION_GROUPS.length; slotIdx++) {
    const group = DAILY_MISSION_GROUPS[slotIdx];
    const seed = hashSeedStr(`${NIR_PASS_SEASON_ID}::${dateKey}::slot${slotIdx}`);
    let candidates = group.filter(
      (g) => !excludeIds?.has(g.id) && !usedMetrics.has(g.metric),
    );
    if (candidates.length === 0) {
      candidates = group.filter((g) => !excludeIds?.has(g.id));
    }
    if (candidates.length === 0) {
      candidates = group;
    }
    const chosen = candidates[seed % candidates.length];
    usedMetrics.add(chosen.metric);
    picked.push(chosen);
  }

  return picked;
}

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
  _dayNumber: number,
  claimedSet: Set<string>,
  dailyOverrides: Record<string, string>,
  rerollCharges: number,
): NirPassMissionStatus[] {
  const totals = readRangeActivityTotals(todayKey, todayKey, todayKey);
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const yesterdayPicks = new Set(selectDailySlotTemplates(yesterdayKey).map((m) => m.id));
  const defaultPicks = selectDailySlotTemplates(todayKey, yesterdayPicks);

  return DAILY_MISSION_GROUPS.map((group, slotIdx) => {
    const defaultTpl = defaultPicks[slotIdx];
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

// ---------- Challenging Weekly Waves (4 Missions × 1,200 XP = 4,800 XP/Week; + 4,200 Daily = 9,000 XP/Week) ----------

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
  missions: WeeklyMissionTemplate[];
}

const WEEKLY_WAVE_DEFS: WeeklyWaveDef[] = [
  {
    waveIndex: 1,
    titleAr: "الأسبوع ١ · تحدّي الانطلاق",
    unlockDay: 1,
    expireDay: 7,
    pointsPerMission: 1200,
    missions: [
      {
        id: "w1-stages-5",
        metric: "stages",
        titleAr: "أكمل ٥ مراحل مسار",
        descriptionAr: "المسار العام أو مسار أوكسفورد",
        target: 5,
        unitAr: "مرحلة",
        href: "/learn",
      },
      {
        id: "w1-words-80",
        metric: "words_sentences",
        titleAr: "تعلّم ٨٠ كلمة أو جملة",
        descriptionAr: "مفردات وجمل خلال الأسبوع",
        target: 80,
        unitAr: "كلمة",
        href: "/words",
      },
      {
        id: "w1-stories-2",
        metric: "stories_podcasts",
        titleAr: "اقرأ قصتين كاملتين",
        descriptionAr: "قصص أو حلقات صوتية",
        target: 2,
        unitAr: "محتوى",
        href: "/stories",
      },
      {
        id: "w1-reviews-30",
        metric: "reviews",
        titleAr: "راجع ٣٠ بطاقة ذكية",
        descriptionAr: "تثبيت المفردات الصعبة",
        target: 30,
        unitAr: "بطاقة",
        href: "/review",
      },
    ],
  },
  {
    waveIndex: 2,
    titleAr: "الأسبوع ٢ · تسريع الخطى",
    unlockDay: 8,
    expireDay: 14,
    pointsPerMission: 1200,
    missions: [
      {
        id: "w2-stages-6",
        metric: "stages",
        titleAr: "أكمل ٦ مراحل مسار",
        descriptionAr: "تقدّم جديد بالمسار",
        target: 6,
        unitAr: "مرحلة",
        href: "/learn",
      },
      {
        id: "w2-words-90",
        metric: "words_sentences",
        titleAr: "تعلّم ٩٠ كلمة أو جملة",
        descriptionAr: "إتقان ومفردات متقدمة",
        target: 90,
        unitAr: "كلمة",
        href: "/words",
      },
      {
        id: "w2-stories-3",
        metric: "stories_podcasts",
        titleAr: "٣ قصص أو حلقات",
        descriptionAr: "قراءة أو بودكاست",
        target: 3,
        unitAr: "محتوى",
        href: "/stories",
      },
      {
        id: "w2-days-5",
        metric: "active_days",
        titleAr: "٥ أيام دراسة نشطة",
        descriptionAr: "استمرار أسبوعي منتظم",
        target: 5,
        unitAr: "يوم",
        href: "/learn",
      },
    ],
  },
  {
    waveIndex: 3,
    titleAr: "الأسبوع ٣ · تحدّي النخبة",
    unlockDay: 15,
    expireDay: 21,
    pointsPerMission: 1200,
    missions: [
      {
        id: "w3-stages-7",
        metric: "stages",
        titleAr: "أكمل ٧ مراحل مسار",
        descriptionAr: "سباق المنتصف القوي",
        target: 7,
        unitAr: "مرحلة",
        href: "/learn",
      },
      {
        id: "w3-words-100",
        metric: "words_sentences",
        titleAr: "تعلّم ١٠٠ كلمة أو جملة",
        descriptionAr: "مئة كلمة وجملة في ٧ أيام",
        target: 100,
        unitAr: "كلمة",
        href: "/words",
      },
      {
        id: "w3-stories-3",
        metric: "stories_podcasts",
        titleAr: "٣ قصص أو حلقات صوتية",
        descriptionAr: "فهم القراءة والاستماع",
        target: 3,
        unitAr: "محتوى",
        href: "/stories",
      },
      {
        id: "w3-xp-1200",
        metric: "xp",
        titleAr: "اجمع ١٢٠٠ XP هذا الأسبوع",
        descriptionAr: "خبرة من نشاطك التعلّمي",
        target: 1200,
        unitAr: "XP",
        href: "/learn",
      },
    ],
  },
  {
    waveIndex: 4,
    titleAr: "الأسبوع ٤ · قمة المسار",
    unlockDay: 22,
    expireDay: 28,
    pointsPerMission: 1200,
    missions: [
      {
        id: "w4-stages-7",
        metric: "stages",
        titleAr: "أكمل ٧ مراحل مسار",
        descriptionAr: "تقدّم متواصل نحو النهاية",
        target: 7,
        unitAr: "مرحلة",
        href: "/oxford-path",
      },
      {
        id: "w4-words-90",
        metric: "words_sentences",
        titleAr: "تعلّم ٩٠ كلمة أو جملة",
        descriptionAr: "تعزيز المعجم الشخصي",
        target: 90,
        unitAr: "كلمة",
        href: "/words",
      },
      {
        id: "w4-reviews-40",
        metric: "reviews",
        titleAr: "راجع ٤٠ بطاقة ذكية",
        descriptionAr: "تثبيت الذاكرة طويلة المدى",
        target: 40,
        unitAr: "بطاقة",
        href: "/review",
      },
      {
        id: "w4-days-5",
        metric: "active_days",
        titleAr: "٥ أيام دراسة",
        descriptionAr: "التزام أسبوعي مميّز",
        target: 5,
        unitAr: "يوم",
        href: "/learn",
      },
    ],
  },
  {
    waveIndex: 5,
    titleAr: "الأسبوع ٥ · الختام الأسطوري",
    unlockDay: 29,
    expireDay: 39,
    pointsPerMission: 1200,
    missions: [
      {
        id: "w5-stages-8",
        metric: "stages",
        titleAr: "أكمل ٨ مراحل مسار",
        descriptionAr: "دفعة الختام الأخيرة",
        target: 8,
        unitAr: "مرحلة",
        href: "/learn",
      },
      {
        id: "w5-words-110",
        metric: "words_sentences",
        titleAr: "تعلّم ١١٠ كلمة أو جملة",
        descriptionAr: "التحدي النهائي للمفردات",
        target: 110,
        unitAr: "كلمة",
        href: "/words",
      },
      {
        id: "w5-stories-4",
        metric: "stories_podcasts",
        titleAr: "٤ قصص أو حلقات صوتية",
        descriptionAr: "ختام القراءة والاستماع",
        target: 4,
        unitAr: "محتوى",
        href: "/stories",
      },
      {
        id: "w5-xp-1500",
        metric: "xp",
        titleAr: "اجمع ١٥٠٠ XP إضافية",
        descriptionAr: "لوصول ٣٠ أو صندوق ما بعد ٣٠",
        target: 1500,
        unitAr: "XP",
        href: "/learn",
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

function createDefaultState(startDateKey = NIR_PASS_DEFAULT_START_DATE): NirPassStoreState {
  return {
    seasonId: NIR_PASS_SEASON_ID,
    seasonStartDateKey: startDateKey,
    passPoints: 0,
    claimedTiers: [],
    skippedTiers: [],
    claimedAtByTier: {},
    chosenOptionByTier: {},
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
  const defaultStart = NIR_PASS_DEFAULT_START_DATE;
  if (!raw || typeof raw !== "object") return createDefaultState(defaultStart);
  const obj = raw as Partial<NirPassStoreState>;

  const seasonStartDateKey =
    typeof obj.seasonStartDateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.seasonStartDateKey)
      ? obj.seasonStartDateKey
      : defaultStart;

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

  const chosenOptionByTier: Record<number, string> = {};
  if (obj.chosenOptionByTier && typeof obj.chosenOptionByTier === "object") {
    for (const [k, v] of Object.entries(obj.chosenOptionByTier as Record<string, unknown>)) {
      const n = Math.floor(Number(k));
      if (Number.isInteger(n) && n >= 1 && n <= NIR_PASS_TOTAL_TIERS && typeof v === "string" && v.trim()) {
        chosenOptionByTier[n] = v.trim().slice(0, 40);
      }
    }
  }

  const skippedSet = new Set<number>();
  if (Array.isArray(obj.skippedTiers)) {
    for (const val of obj.skippedTiers) {
      const n = Math.floor(Number(val));
      if (Number.isInteger(n) && n >= 1 && n <= NIR_PASS_TOTAL_TIERS) {
        skippedSet.add(n);
      }
    }
  }
  const skippedTiers = Array.from(skippedSet).sort((a, b) => a - b);

  return {
    seasonId: NIR_PASS_SEASON_ID,
    seasonStartDateKey,
    passPoints: Math.min(500_000, rawPoints),
    claimedTiers,
    skippedTiers,
    claimedAtByTier,
    chosenOptionByTier,
    claimedMissionKeys: Array.from(missionKeysSet).slice(-350),
    boostCharges: Math.min(30, Math.max(0, Math.floor(Number(obj.boostCharges) || 0))),
    goldBoostCharges: Math.min(30, Math.max(0, Math.floor(Number(obj.goldBoostCharges) || 0))),
    rerollCharges: Math.min(30, Math.max(0, Math.floor(Number(obj.rerollCharges) || 0))),
    dailyOverrides,
    bonusVaultClaimedCount: Math.min(
      100,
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
  _options?: { isAdmin?: boolean },
): NirPassSnapshot {
  const liveCfg = readCachedNirPassConfig();
  const isDevUnlocked = false;
  const todayKey = getTodayDateKey();
  const effectiveStartKey = liveCfg.startDateKey || state.seasonStartDateKey;
  const effectiveTotalDays = liveCfg.startDateKey && liveCfg.endDateKey
    ? diffDateKeysInclusiveDays(liveCfg.startDateKey, liveCfg.endDateKey)
    : NIR_PASS_SEASON_DAYS;
  const rawDayDiff = diffDaysBetweenDateKeys(effectiveStartKey, todayKey);
  const seasonDayNumber = Math.max(1, rawDayDiff + 1);
  const clampedDay = Math.min(effectiveTotalDays, seasonDayNumber);
  const daysRemaining = Math.max(0, effectiveTotalDays - (seasonDayNumber - 1));
  const seasonEnded = seasonDayNumber > effectiveTotalDays;

  const claimedTierSet = new Set(state.claimedTiers);
  const claimedMissionSet = new Set(state.claimedMissionKeys);
  const passPoints = state.passPoints;

  let prevThreshold = 0;
  let currentTier = 0;
  let unlockedCount = 0;
  let claimableCount = 0;

  const mapRewardOverride = (
    base: NirPassReward,
    kind?: NirPassEditableRewardKind,
    amount?: number,
  ): NirPassReward => {
    if (!kind) return base;
    const qty = Math.max(1, Math.floor(amount || 1));
    switch (kind) {
      case "xp":
        return buildReward({ xp: qty });
      case "normal_keys":
        return buildReward({ normalKeys: qty });
      case "golden_keys":
        return buildReward({ goldenKeys: qty });
      case "gems":
        return buildReward({ gems: qty });
      case "reroll":
        return buildReward({ rerollCharges: qty });
      case "boost":
        return buildReward({ boostCharges: qty });
      case "gold_card":
        return buildReward({ goldBoostCharges: qty });
      case "chest_standard":
        return buildReward({ mysteryTier: "standard" });
      case "chest_epic":
        return buildReward({ mysteryTier: "epic" });
      case "chest_golden":
        return buildReward({ mysteryTier: "golden" });
      default:
        return base;
    }
  };

  const effectiveTierDefs: NirPassTierDef[] = NIR_PASS_TIERS.map((baseDef) => {
    const ov = liveCfg.tierOverrides[baseDef.tier];
    if (!ov) return baseDef;
    const nextReward = mapRewardOverride(baseDef.reward, ov.rewardKind, ov.amount);
    return {
      ...baseDef,
      titleAr: ov.titleAr || baseDef.titleAr,
      subtitleAr: ov.subtitleAr || (ov.rewardKind ? nextReward.labelAr : baseDef.subtitleAr),
      requiredPoints: ov.requiredPoints ?? baseDef.requiredPoints,
      reward: nextReward,
    };
  });

  const skippedTierSet = new Set<number>(state.skippedTiers ?? []);
  const tiers: NirPassTierStatus[] = effectiveTierDefs.map((def) => {
    const isSkipped = skippedTierSet.has(def.tier);
    const unlocked = isDevUnlocked || isSkipped || passPoints >= def.requiredPoints;
    const claimed = claimedTierSet.has(def.tier);
    const claimable = unlocked && !claimed;

    if (unlocked) {
      currentTier = Math.max(currentTier, def.tier);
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
    const pointsRemaining =
      isDevUnlocked || isSkipped ? 0 : Math.max(0, def.requiredPoints - passPoints);

    prevThreshold = def.requiredPoints;

    return {
      ...def,
      unlocked,
      skipped: isSkipped,
      claimed,
      claimable,
      claimedAt: state.claimedAtByTier[def.tier],
      chosenOptionId: state.chosenOptionByTier[def.tier],
      progressPct,
      pointsRemaining,
    };
  });

  const nextTier = tiers.find((t) => !t.unlocked) ?? null;
  const maxPassPoints = effectiveTierDefs[effectiveTierDefs.length - 1].requiredPoints;
  const overallProgressPct = Math.max(
    0,
    Math.min(100, Math.round((passPoints / Math.max(1, maxPassPoints)) * 100)),
  );

  const todayTotals = readRangeActivityTotals(todayKey, todayKey, todayKey);
  const seasonTotals = readRangeActivityTotals(effectiveStartKey, todayKey, todayKey);
  const goalsByDateMap = readAllGoalsProgress();
  const countCompletedTasksInRange = (startKey: string, endKey: string): number => {
    let total = 0;
    for (const rec of Object.values(goalsByDateMap)) {
      if (!rec || rec.dateKey < startKey || rec.dateKey > endKey) continue;
      const inferredTasks =
        (rec.stages || 0) +
        (rec.stories || 0) +
        (rec.podcasts || 0) +
        (rec.reviews ?? 0) +
        ((rec.words || 0) >= 5 ? 1 : 0) +
        ((rec.sentences || 0) >= 5 ? 1 : 0);
      total += Math.max(rec.completedKeys?.length || 0, inferredTasks);
    }
    return total;
  };
  const todayTasksCount = countCompletedTasksInRange(todayKey, todayKey);
  const seasonTasksCount = countCompletedTasksInRange(effectiveStartKey, todayKey);

  const mapCustomMission = (
    m: NirPassCustomMission,
    category: NirPassMissionCategory,
    keyPrefix: string,
    totals: RangeActivityTotals,
    tasksCount: number,
  ): NirPassMissionStatus => {
    const key = `${keyPrefix}:${m.id}`;
    let current = 0;
    switch (m.metric) {
      case "xp":
        current = Math.max(0, Math.floor(totals.xp || 0));
        break;
      case "words":
        current = Math.max(0, Math.floor((totals.words || 0) + (totals.sentences || 0)));
        break;
      case "stories":
        current = Math.max(0, Math.floor((totals.stories || 0) + (totals.podcasts || 0)));
        break;
      case "stages":
        current = Math.max(0, Math.floor(totals.stages || 0));
        break;
      case "reviews":
        current = Math.max(0, Math.floor(totals.reviews || 0));
        break;
      case "tasks":
        current = Math.max(0, Math.floor(tasksCount || 0));
        break;
      case "streak":
        current = Math.max(0, Math.floor(totals.activeDays || 0));
        break;
    }
    const target = Math.max(1, m.target);
    const completed = current >= target;
    const claimed = claimedMissionSet.has(key);
    return {
      key,
      id: m.id,
      category,
      titleAr: m.titleAr,
      descriptionAr: m.descriptionAr || `أكمل ${target}`,
      points: m.points,
      current: Math.min(current, target),
      target,
      unitAr: "",
      progressPct: Math.max(0, Math.min(100, Math.round((current / target) * 100))),
      completed,
      claimed,
      claimable: completed && !claimed,
      href: m.href || "/learn",
    };
  };

  const baseDailyMissions = buildDailyMissions(
    todayKey,
    clampedDay,
    claimedMissionSet,
    state.dailyOverrides,
    state.rerollCharges,
  );
  const customDaily = liveCfg.customDailyMissions.map((m) =>
    mapCustomMission(m, "daily", `custom-daily:${todayKey}`, todayTotals, todayTasksCount),
  );
  const dailyMissions = [...baseDailyMissions, ...customDaily];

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

  const baseWeeklyWaves = buildWeeklyWaves(
    effectiveStartKey,
    todayKey,
    seasonDayNumber,
    claimedMissionSet,
  );
  const customWeekly = liveCfg.customWeeklyMissions.map((m) =>
    mapCustomMission(m, "weekly", `custom-weekly:${effectiveStartKey}`, seasonTotals, seasonTasksCount),
  );
  const customSpecial = liveCfg.customSpecialMissions.map((m) =>
    mapCustomMission(m, "weekly", `custom-special:${effectiveStartKey}`, seasonTotals, seasonTasksCount),
  );
  const extraWaves: NirPassWeeklyWaveStatus[] =
    customWeekly.length > 0 || customSpecial.length > 0
      ? [
          {
            waveIndex: 99,
            titleAr: "مهام الموسم الخاصة",
            unlockDay: 1,
            expireDay: effectiveTotalDays,
            startDateKey: effectiveStartKey,
            endDateKey: liveCfg.endDateKey,
            status: "active",
            daysLeft: daysRemaining,
            daysUntilUnlock: 0,
            missions: [...customWeekly, ...customSpecial],
          },
        ]
      : [];
  const weeklyWaves = [...extraWaves, ...baseWeeklyWaves];

  // Post-30 Endless Legend Vault math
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
    seasonId: liveCfg.seasonId || NIR_PASS_SEASON_ID,
    seasonTitle: liveCfg.seasonTitle || NIR_PASS_SEASON_TITLE,
    seasonStartDateKey: effectiveStartKey,
    todayDateKey: todayKey,
    seasonDayNumber: Math.min(effectiveTotalDays, seasonDayNumber),
    totalSeasonDays: effectiveTotalDays,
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
        ? `تم تفعيل البطاقة الصينية الحمراء (×1.5)! أُضيفت +${pointsGranted} نقطة نير باس`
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

export function rollMysteryChestLoot(
  tierOrVault: MysteryChestTier | "legend_vault",
  _keysCurrent: number,
): ChestLootOutcome {
  const roll = Math.random();

  if (tierOrVault === "legend_vault") {
    // Post-30 Overflow Vault (every 1,500 overflow XP): modest & useful luck-based rewards
    const headlineAr = "صندوق ما بعد ٣٠";
    if (roll < 0.22) {
      return {
        chestTier: "legend_vault",
        headlineAr,
        items: ["+1 مفتاح ذهبي"],
        xpGranted: 0,
        normalKeysGranted: 0,
        goldenKeysGranted: 1,
        gemsGranted: 0,
        passPointsGranted: 0,
        boostChargesGranted: 0,
        goldBoostChargesGranted: 0,
        rerollChargesGranted: 0,
        primaryKind: "golden_keys",
        primaryAmount: 1,
      };
    }
    if (roll < 0.47) {
      return {
        chestTier: "legend_vault",
        headlineAr,
        items: ["+2 جواهر"],
        xpGranted: 0,
        normalKeysGranted: 0,
        goldenKeysGranted: 0,
        gemsGranted: 2,
        passPointsGranted: 0,
        boostChargesGranted: 0,
        goldBoostChargesGranted: 0,
        rerollChargesGranted: 0,
        primaryKind: "gems",
        primaryAmount: 2,
      };
    }
    if (roll < 0.67) {
      return {
        chestTier: "legend_vault",
        headlineAr,
        items: ["+2 بطاقة تغيير مهمة (خضراء)"],
        xpGranted: 0,
        normalKeysGranted: 0,
        goldenKeysGranted: 0,
        gemsGranted: 0,
        passPointsGranted: 0,
        boostChargesGranted: 0,
        goldBoostChargesGranted: 0,
        rerollChargesGranted: 2,
        primaryKind: "card_green",
        primaryAmount: 2,
      };
    }
    if (roll < 0.82) {
      return {
        chestTier: "legend_vault",
        headlineAr,
        items: ["+1 البطاقة الذهبية (×2)"],
        xpGranted: 0,
        normalKeysGranted: 0,
        goldenKeysGranted: 0,
        gemsGranted: 0,
        passPointsGranted: 0,
        boostChargesGranted: 0,
        goldBoostChargesGranted: 1,
        rerollChargesGranted: 0,
        primaryKind: "card_gold",
        primaryAmount: 1,
      };
    }
    return {
      chestTier: "legend_vault",
      headlineAr,
      items: ["+350 XP"],
      xpGranted: 350,
      normalKeysGranted: 0,
      goldenKeysGranted: 0,
      gemsGranted: 0,
      passPointsGranted: 0,
      boostChargesGranted: 0,
      goldBoostChargesGranted: 0,
      rerollChargesGranted: 0,
      primaryKind: "xp",
      primaryAmount: 350,
    };
  }

  if (tierOrVault === "golden") {
    // Golden Chest (Tier 25): 25% 10 gems | 20% 3 golden keys | 30% 2000 XP | 25% 1 gold ×2 card
    const headlineAr = "الصندوق الذهبي";
    if (roll < 0.25) {
      return {
        chestTier: "golden",
        headlineAr,
        items: ["+10 جواهر"],
        xpGranted: 0,
        normalKeysGranted: 0,
        goldenKeysGranted: 0,
        gemsGranted: 10,
        passPointsGranted: 0,
        boostChargesGranted: 0,
        goldBoostChargesGranted: 0,
        rerollChargesGranted: 0,
        primaryKind: "gems",
        primaryAmount: 10,
      };
    }
    if (roll < 0.45) {
      return {
        chestTier: "golden",
        headlineAr,
        items: ["+3 مفاتيح ذهبية"],
        xpGranted: 0,
        normalKeysGranted: 0,
        goldenKeysGranted: 3,
        gemsGranted: 0,
        passPointsGranted: 0,
        boostChargesGranted: 0,
        goldBoostChargesGranted: 0,
        rerollChargesGranted: 0,
        primaryKind: "golden_keys",
        primaryAmount: 3,
      };
    }
    if (roll < 0.7) {
      return {
        chestTier: "golden",
        headlineAr,
        items: ["+1 البطاقة الذهبية (×2)"],
        xpGranted: 0,
        normalKeysGranted: 0,
        goldenKeysGranted: 0,
        gemsGranted: 0,
        passPointsGranted: 0,
        boostChargesGranted: 0,
        goldBoostChargesGranted: 1,
        rerollChargesGranted: 0,
        primaryKind: "card_gold",
        primaryAmount: 1,
      };
    }
    return {
      chestTier: "golden",
      headlineAr,
      items: ["+2,000 XP"],
      xpGranted: 2000,
      normalKeysGranted: 0,
      goldenKeysGranted: 0,
      gemsGranted: 0,
      passPointsGranted: 0,
      boostChargesGranted: 0,
      goldBoostChargesGranted: 0,
      rerollChargesGranted: 0,
      primaryKind: "xp",
      primaryAmount: 2000,
    };
  }

  if (tierOrVault === "epic") {
    // Epic Chest (Tiers 8 & 20): 25% 5 gems | 25% 5 normal keys | 25% 500 XP | 25% 1 ×1.5 boost card
    const headlineAr = "الصندوق الإبك";
    if (roll < 0.25) {
      return {
        chestTier: "epic",
        headlineAr,
        items: ["+5 جواهر"],
        xpGranted: 0,
        normalKeysGranted: 0,
        goldenKeysGranted: 0,
        gemsGranted: 5,
        passPointsGranted: 0,
        boostChargesGranted: 0,
        goldBoostChargesGranted: 0,
        rerollChargesGranted: 0,
        primaryKind: "gems",
        primaryAmount: 5,
      };
    }
    if (roll < 0.5) {
      return {
        chestTier: "epic",
        headlineAr,
        items: ["+5 مفاتيح عادية"],
        xpGranted: 0,
        normalKeysGranted: 5,
        goldenKeysGranted: 0,
        gemsGranted: 0,
        passPointsGranted: 0,
        boostChargesGranted: 0,
        goldBoostChargesGranted: 0,
        rerollChargesGranted: 0,
        primaryKind: "normal_keys",
        primaryAmount: 5,
      };
    }
    if (roll < 0.75) {
      return {
        chestTier: "epic",
        headlineAr,
        items: ["+1 بطاقة مضاعفة ×1.5 (حمراء)"],
        xpGranted: 0,
        normalKeysGranted: 0,
        goldenKeysGranted: 0,
        gemsGranted: 0,
        passPointsGranted: 0,
        boostChargesGranted: 1,
        goldBoostChargesGranted: 0,
        rerollChargesGranted: 0,
        primaryKind: "card_red",
        primaryAmount: 1,
      };
    }
    return {
      chestTier: "epic",
      headlineAr,
      items: ["+500 XP"],
      xpGranted: 500,
      normalKeysGranted: 0,
      goldenKeysGranted: 0,
      gemsGranted: 0,
      passPointsGranted: 0,
      boostChargesGranted: 0,
      goldBoostChargesGranted: 0,
      rerollChargesGranted: 0,
      primaryKind: "xp",
      primaryAmount: 500,
    };
  }

  // Standard Chest (Tiers 3 & 16): 25% 2 gems | 25% 3 normal keys | 25% 100 XP | 25% 1 green reroll card
  const headlineAr = "الصندوق العادي";
  if (roll < 0.25) {
    return {
      chestTier: "standard",
      headlineAr,
      items: ["+2 جواهر"],
      xpGranted: 0,
      normalKeysGranted: 0,
      goldenKeysGranted: 0,
      gemsGranted: 2,
      passPointsGranted: 0,
      boostChargesGranted: 0,
      goldBoostChargesGranted: 0,
      rerollChargesGranted: 0,
      primaryKind: "gems",
      primaryAmount: 2,
    };
  }
  if (roll < 0.5) {
    return {
      chestTier: "standard",
      headlineAr,
      items: ["+3 مفاتيح عادية"],
      xpGranted: 0,
      normalKeysGranted: 3,
      goldenKeysGranted: 0,
      gemsGranted: 0,
      passPointsGranted: 0,
      boostChargesGranted: 0,
      goldBoostChargesGranted: 0,
      rerollChargesGranted: 0,
      primaryKind: "normal_keys",
      primaryAmount: 3,
    };
  }
  if (roll < 0.75) {
    return {
      chestTier: "standard",
      headlineAr,
      items: ["+1 بطاقة تغيير مهمة (خضراء)"],
      xpGranted: 0,
      normalKeysGranted: 0,
      goldenKeysGranted: 0,
      gemsGranted: 0,
      passPointsGranted: 0,
      boostChargesGranted: 0,
      goldBoostChargesGranted: 0,
      rerollChargesGranted: 1,
      primaryKind: "card_green",
      primaryAmount: 1,
    };
  }
  return {
    chestTier: "standard",
    headlineAr,
    items: ["+100 XP"],
    xpGranted: 100,
    normalKeysGranted: 0,
    goldenKeysGranted: 0,
    gemsGranted: 0,
    passPointsGranted: 0,
    boostChargesGranted: 0,
    goldBoostChargesGranted: 0,
    rerollChargesGranted: 0,
    primaryKind: "xp",
    primaryAmount: 100,
  };
}

export function claimLegendVaultChest(): ClaimVaultResult {
  const snapshot = computeNirPassSnapshot();
  if (!snapshot.legendVault.maxTierReached || snapshot.legendVault.availableCount <= 0) {
    return {
      ok: false,
      messageAr: `اجمع ${snapshot.legendVault.pointsUntilNextVault} نقطة إضافية لفتح الصندوق التالي.`,
    };
  }

  const state = ensureNirPassSeasonInitialized();
  const keysState = readAndSyncStageKeys();
  const loot = rollMysteryChestLoot("legend_vault", keysState.keys);
  const now = Date.now();

  writeNirPassState({
    ...state,
    passPoints: state.passPoints + loot.passPointsGranted,
    boostCharges: Math.min(30, state.boostCharges + loot.boostChargesGranted),
    goldBoostCharges: Math.min(30, state.goldBoostCharges + loot.goldBoostChargesGranted),
    rerollCharges: Math.min(30, state.rerollCharges + loot.rerollChargesGranted),
    bonusVaultClaimedCount: state.bonusVaultClaimedCount + 1,
    updatedAt: now,
  });

  if (loot.xpGranted > 0) addAccountBonusXp(loot.xpGranted);
  if (loot.normalKeysGranted > 0) addNormalKeys(loot.normalKeysGranted, now);
  if (loot.goldenKeysGranted > 0) addGoldenKeys(loot.goldenKeysGranted, now);
  if (loot.gemsGranted > 0) addGems(loot.gemsGranted, now);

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
  options?: { isAdmin?: boolean; chosenOptionId?: string },
): ClaimTierResult {
  const def = NIR_PASS_TIERS.find((t) => t.tier === tierNumber);
  if (!def) {
    return { ok: false, reason: "invalid_tier", messageAr: "المحطة غير موجودة." };
  }

  const state = ensureNirPassSeasonInitialized();
  if (state.claimedTiers.includes(tierNumber)) {
    return { ok: false, reason: "already_claimed", messageAr: "تم استلام هذه الجائزة مسبقاً." };
  }

  const isTierSkipped = Boolean(state.skippedTiers?.includes(tierNumber));
  if (state.passPoints < def.requiredPoints && !isTierSkipped) {
    const rem = (def.requiredPoints - state.passPoints).toLocaleString("en-US");
    return {
      ok: false,
      reason: "locked",
      messageAr: `تحتاج ${rem} نقطة إضافية لفتح المحطة ${tierNumber}.`,
    };
  }

  const choiceOptions = def.reward.choiceOptions;
  let selectedChoice: NirPassChoiceOption | undefined;
  if (choiceOptions && choiceOptions.length > 0) {
    selectedChoice = choiceOptions.find((c) => c.id === options?.chosenOptionId);
    if (!selectedChoice) {
      return {
        ok: false,
        reason: "choice_required",
        messageAr: "اختر إحدى الجائزتين أولاً.",
      };
    }
  }

  const keysState = readAndSyncStageKeys();
  const normalKeys = def.reward.normalKeys ?? 0;
  const goldenKeys = def.reward.goldenKeys ?? 0;
  const gemsAmount = def.reward.gems ?? 0;
  const xpAmount = def.reward.xp ?? 0;
  const boostCharges = def.reward.boostCharges ?? 0;
  const goldBoostCharges = def.reward.goldBoostCharges ?? 0;
  const rerollCharges = def.reward.rerollCharges ?? 0;
  const cosmeticIds = selectedChoice
    ? [selectedChoice.cosmeticId]
    : [
        ...(def.reward.cosmeticId ? [def.reward.cosmeticId] : []),
        ...(def.reward.extraCosmeticIds ?? []),
      ];
  const mysteryTier = def.reward.mysteryTier;

  const grantableNormalKeys = normalKeys;
  const overflowKeyXp = 0;

  if (normalKeys > 0) {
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
  }

  if (goldenKeys > 0 && keysState.goldenKeys + goldenKeys > MAX_GOLDEN_KEYS) {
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
  const extraGoldBoost = goldBoostCharges + (chestLoot?.goldBoostChargesGranted ?? 0);
  const extraReroll = rerollCharges + (chestLoot?.rerollChargesGranted ?? 0);

  const nextChosenOptionByTier = selectedChoice
    ? { ...state.chosenOptionByTier, [tierNumber]: selectedChoice.id }
    : state.chosenOptionByTier;

  writeNirPassState({
    ...state,
    passPoints: state.passPoints + extraPassPoints,
    boostCharges: Math.min(30, state.boostCharges + extraBoost),
    goldBoostCharges: Math.min(30, state.goldBoostCharges + extraGoldBoost),
    rerollCharges: Math.min(30, state.rerollCharges + extraReroll),
    claimedTiers: nextClaimed,
    claimedAtByTier: nextClaimedAt,
    chosenOptionByTier: nextChosenOptionByTier,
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
  const totalGoldenKeys = goldenKeys + (chestLoot?.goldenKeysGranted ?? 0);
  if (totalGoldenKeys > 0) {
    addGoldenKeys(totalGoldenKeys, now);
  }
  const totalGems = gemsAmount + (chestLoot?.gemsGranted ?? 0);
  if (totalGems > 0) {
    addGems(totalGems, now);
  }

  playNiCheerSfx(def.isMilestone || mysteryTier ? 5 : 3);

  const claimedRewardLabel = selectedChoice ? selectedChoice.labelAr : def.reward.labelAr;
  const msg = chestLoot
    ? `${chestLoot.headlineAr} (المحطة ${def.tier}): ${chestLoot.items.join(" · ")}`
    : duplicateCosmeticXp > 0
      ? `تم استلام المحطة ${def.tier}: ${claimedRewardLabel} + ${duplicateCosmeticXp} XP`
      : `تم استلام المحطة ${def.tier}: ${claimedRewardLabel}`;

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
  const claimable = snapshot.tiers.filter(
    (t) => t.claimable && !(t.reward.choiceOptions && t.reward.choiceOptions.length > 0),
  );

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
      goldenKeysGranted +=
        (res.tier.reward.goldenKeys ?? 0) + (res.chestLoot?.goldenKeysGranted ?? 0);
      gemsGranted +=
        (res.tier.reward.gems ?? 0) + (res.chestLoot?.gemsGranted ?? 0);
      if (res.tier.reward.cosmeticNameAr) {
        cosmeticsUnlocked.push(res.tier.reward.cosmeticNameAr);
      }
      if (res.tier.reward.extraCosmeticNamesAr) {
        cosmeticsUnlocked.push(...res.tier.reward.extraCosmeticNamesAr);
      }
      boostsGranted +=
        (res.tier.reward.boostCharges ?? 0) + (res.chestLoot?.boostChargesGranted ?? 0);
      goldBoostsGranted +=
        (res.tier.reward.goldBoostCharges ?? 0) + (res.chestLoot?.goldBoostChargesGranted ?? 0);
      rerollsGranted +=
        (res.tier.reward.rerollCharges ?? 0) + (res.chestLoot?.rerollChargesGranted ?? 0);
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

export function grantNirPassCardCharges(input: {
  boost?: number;
  goldBoost?: number;
  reroll?: number;
}): void {
  const addBoost = Math.max(0, Math.floor(input.boost ?? 0));
  const addGoldBoost = Math.max(0, Math.floor(input.goldBoost ?? 0));
  const addReroll = Math.max(0, Math.floor(input.reroll ?? 0));
  if (addBoost === 0 && addGoldBoost === 0 && addReroll === 0) return;
  const state = ensureNirPassSeasonInitialized();
  writeNirPassState({
    ...state,
    boostCharges: Math.min(30, state.boostCharges + addBoost),
    goldBoostCharges: Math.min(30, state.goldBoostCharges + addGoldBoost),
    rerollCharges: Math.min(30, state.rerollCharges + addReroll),
    updatedAt: Date.now(),
  });
}

export function developerGrantPassPoints(deltaPoints = 1000): void {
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
  const fresh = createDefaultState(NIR_PASS_DEFAULT_START_DATE);
  fresh.updatedAt = Date.now();
  writeNirPassState(fresh);
}

export const NIR_PASS_TIER_SKIP_GEM_COST = 10;

/**
 * Unlocks a single Nir Pass tier for 10 gems while keeping accumulated passPoints (XP) untouched.
 */
export function skipNirPassTierWithGems(tierNumber: number): {
  ok: boolean;
  messageAr: string;
  tierNumber?: number;
  reason?: "invalid_tier" | "already_unlocked" | "insufficient_gems";
} {
  const def = NIR_PASS_TIERS.find((t) => t.tier === tierNumber);
  if (!def) {
    return { ok: false, reason: "invalid_tier", messageAr: "المرحلة غير موجودة في النير باس." };
  }

  const state = ensureNirPassSeasonInitialized();
  const alreadySkipped = Boolean(state.skippedTiers?.includes(tierNumber));
  const alreadyClaimed = state.claimedTiers.includes(tierNumber);
  const alreadyEarned = state.passPoints >= def.requiredPoints;

  if (alreadyClaimed || alreadySkipped || alreadyEarned) {
    return {
      ok: false,
      reason: "already_unlocked",
      messageAr: `المرحلة ${tierNumber} مفتوحة مسبقاً.`,
    };
  }

  const spend = spendGems(NIR_PASS_TIER_SKIP_GEM_COST);
  if (!spend.ok) {
    return {
      ok: false,
      reason: "insufficient_gems",
      messageAr: `تحتاج ${NIR_PASS_TIER_SKIP_GEM_COST} جواهر لتخطي المرحلة ${tierNumber}.`,
    };
  }

  const nextSkipped = Array.from(new Set([...(state.skippedTiers ?? []), tierNumber])).sort(
    (a, b) => a - b,
  );
  writeNirPassState({
    ...state,
    skippedTiers: nextSkipped,
    updatedAt: Date.now(),
  });
  playNiCheerSfx(3);

  return {
    ok: true,
    tierNumber,
    messageAr: `تم تخطي المرحلة ${tierNumber} مع حفظ نقاط الخبرة بالكامل! يمكنك استلام جائزتها الآن.`,
  };
}

/**
 * Grants loot from a purchased mystery chest (standard / epic / golden) using real Nir Pass loot tables.
 */
export function openStoreMysteryChest(tier: MysteryChestTier): ChestLootOutcome {
  const now = Date.now();
  const keysState = readAndSyncStageKeys(now);
  const loot = rollMysteryChestLoot(tier, keysState.keys);

  if (
    loot.passPointsGranted > 0 ||
    loot.boostChargesGranted > 0 ||
    loot.goldBoostChargesGranted > 0 ||
    loot.rerollChargesGranted > 0
  ) {
    const state = ensureNirPassSeasonInitialized();
    writeNirPassState({
      ...state,
      passPoints: state.passPoints + loot.passPointsGranted,
      boostCharges: Math.min(30, state.boostCharges + loot.boostChargesGranted),
      goldBoostCharges: Math.min(30, state.goldBoostCharges + loot.goldBoostChargesGranted),
      rerollCharges: Math.min(30, state.rerollCharges + loot.rerollChargesGranted),
      updatedAt: now,
    });
  }

  if (loot.xpGranted > 0) addAccountBonusXp(loot.xpGranted);
  if (loot.normalKeysGranted > 0) addNormalKeys(loot.normalKeysGranted, now);
  if (loot.goldenKeysGranted > 0) addGoldenKeys(loot.goldenKeysGranted, now);
  if (loot.gemsGranted > 0) addGems(loot.gemsGranted, now);
  playNiCheerSfx(tier === "golden" ? 5 : tier === "epic" ? 4 : 3);
  return loot;
}

export function useNirPass(): NirPassSnapshot {
  const [snapshot, setSnapshot] = useState<NirPassSnapshot>(() =>
    computeNirPassSnapshot(readNirPassState()),
  );
  const lastStudyMinuteRef = useRef<number>(
    Math.floor(Math.max(0, getRealStudyTrackerState().todayActiveSeconds) / 60),
  );

  const refresh = useCallback(() => {
    lastStudyMinuteRef.current = Math.floor(
      Math.max(0, getRealStudyTrackerState().todayActiveSeconds) / 60,
    );
    setSnapshot(computeNirPassSnapshot(readNirPassState()));
  }, []);

  useEffect(() => {
    ensureNirPassSeasonInitialized();
    refresh();
    const onStudyTick = () => {
      const nextMin = Math.floor(Math.max(0, getRealStudyTrackerState().todayActiveSeconds) / 60);
      if (nextMin !== lastStudyMinuteRef.current) {
        lastStudyMinuteRef.current = nextMin;
        setSnapshot(computeNirPassSnapshot(readNirPassState()));
      }
    };
    window.addEventListener(NIR_PASS_EVENT, refresh);
    window.addEventListener(NIR_PASS_CONFIG_EVENT, refresh);
    window.addEventListener(GOALS_CHANGE_EVENT, refresh);
    window.addEventListener(STAGE_KEYS_EVENT, refresh);
    window.addEventListener("lugha-sync", refresh);
    window.addEventListener("lugha-review-sync", refresh);
    window.addEventListener("lugha-activity-change", refresh);
    window.addEventListener(DAILY_ROUTINE_EVENT, refresh);
    window.addEventListener("nearfa-real-study-update", onStudyTick);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(NIR_PASS_EVENT, refresh);
      window.removeEventListener(NIR_PASS_CONFIG_EVENT, refresh);
      window.removeEventListener(GOALS_CHANGE_EVENT, refresh);
      window.removeEventListener(STAGE_KEYS_EVENT, refresh);
      window.removeEventListener("lugha-sync", refresh);
      window.removeEventListener("lugha-review-sync", refresh);
      window.removeEventListener("lugha-activity-change", refresh);
      window.removeEventListener(DAILY_ROUTINE_EVENT, refresh);
      window.removeEventListener("nearfa-real-study-update", onStudyTick);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  return snapshot;
}
