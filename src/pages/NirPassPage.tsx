import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trophy,
  Unlock,
  X,
} from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import {
  isDeveloperAdmin,
  setNirPassPublishedForAllAdmin,
  useNirPassVisibility,
} from "../lib/communityStories";
import goldenKeyArtwork from "../assets/images/nir_pass_golden_key_1797448837059.jpg";
import grandChestArtwork from "../assets/images/nir_pass_grand_chest_1797448840364.jpg";
import mysteryCrateArtwork from "../assets/images/nir_pass_mystery_crate_1797448835963.jpg";
import wardrobePackArtwork from "../assets/images/nir_pass_wardrobe_pack_1797448838892.jpg";
import { NiRobot } from "../components/NiRobot";
import { useLevelProgress } from "../lib/levelSystem";
import {
  BOOST_MULTIPLIER,
  type ChestLootOutcome,
  type ChineseCardColor,
  claimAllCompletedMissions,
  claimAllUnlockedNirPassTiers,
  claimDailyComboBonus,
  claimLegendVaultChest,
  claimNirPassMission,
  claimNirPassTier,
  DAILY_COMBO_BONUS_POINTS,
  DAILY_MISSION_POINTS,
  developerGrantPassPoints,
  developerResetPassProgress,
  GOLD_BOOST_MULTIPLIER,
  GREEN_CARD_BURST_POINTS,
  NIR_PASS_SEASON_DAYS,
  NIR_PASS_TOTAL_TIERS,
  type NirPassMissionStatus,
  type NirPassReward,
  type NirPassTierStatus,
  POST_30_VAULT_STEP_POINTS,
  redeemGreenChineseCardForPoints,
  rerollDailyMission,
  useNirPass,
  WEEKLY_MISSION_POINTS,
  WEEKLY_WAVE_CADENCE_DAYS,
  WEEKLY_WAVE_DURATION_DAYS,
} from "../lib/nirPass";
import { prefetchRoute } from "../lib/routePrefetch";
import { MAX_KEYS, useStageKeys } from "../lib/stageKeys";
import { cn } from "../lib/utils";

type NirPassPageTab = "track" | "missions";

const MILESTONE_JUMPS = [1, 5, 10, 15, 20, 25, 30];

/* -------------------------------------------------------------------------- */
/* Warm Cream & Espresso Decorative Helpers                                   */
/* -------------------------------------------------------------------------- */

function FourPointSparkle({
  className,
  color = "#C99B5E",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <path
        d="M12 1.5C12.8 7.6 16.4 11.2 22.5 12C16.4 12.8 12.8 16.4 12 22.5C11.2 16.4 7.6 12.8 1.5 12C7.6 11.2 11.2 7.6 12 1.5Z"
        fill={color}
      />
    </svg>
  );
}

/**
 * Circular bronze medallion icons matching the reference S-curve board:
 * 0 -> Stopwatch + Flame
 * 1 -> Chat Bubbles
 * 2 -> Lightning Bolt + XP Badge
 * 3 -> Compass Scroll
 * 4 -> Headphones + Waveform
 */
function QuestMedallionIcon({
  mission,
  index,
}: {
  mission: NirPassMissionStatus;
  index: number;
}) {
  const txt = `${mission.titleAr} ${mission.unitAr} ${mission.href}`.toLowerCase();
  let kind: "timer" | "chat" | "xp" | "scroll" | "audio";

  if (txt.includes("دقيق") || txt.includes("وقت") || txt.includes("متواصل")) {
    kind = "timer";
  } else if (
    txt.includes("كلمات") ||
    txt.includes("كلمة") ||
    txt.includes("جمل") ||
    txt.includes("محادث") ||
    txt.includes("words")
  ) {
    kind = "chat";
  } else if (txt.includes("xp") || txt.includes("خبر") || txt.includes("نقط")) {
    kind = "xp";
  } else if (
    txt.includes("قص") ||
    txt.includes("صوت") ||
    txt.includes("بودكاست") ||
    txt.includes("استماع") ||
    txt.includes("stories") ||
    txt.includes("cartoon")
  ) {
    kind = "audio";
  } else if (txt.includes("مراحل") || txt.includes("مرحلة") || txt.includes("دروس") || txt.includes("learn")) {
    kind = "scroll";
  } else {
    const cycle: Array<"timer" | "chat" | "xp" | "scroll" | "audio"> = [
      "timer",
      "chat",
      "xp",
      "scroll",
      "audio",
    ];
    kind = cycle[index % cycle.length];
  }

  if (kind === "timer") {
    return (
      <svg viewBox="0 0 64 64" className="size-10 sm:size-11" aria-hidden="true">
        <path
          d="M44 13c2.5 3.6 6 5.2 6 10.5 0 4.5-3.2 7.5-7 7.5-3.1 0-5.4-2.1-5.4-5.2 0-3.2 2.4-5 3.1-7.4.4-1.5-.2-3.2-1-4.3 1.7-.7 3.2-.9 4.3-1.1Z"
          fill="#E5AE66"
          stroke="#4A2D18"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <rect x="24" y="10" width="12" height="4.5" rx="2" fill="#B57E48" stroke="#4A2D18" strokeWidth="2.3" />
        <path d="M30 14.5v4" stroke="#4A2D18" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="29" cy="36" r="18" fill="#B57E48" stroke="#4A2D18" strokeWidth="2.6" />
        <circle cx="29" cy="36" r="13.5" fill="#FBF5E8" stroke="#4A2D18" strokeWidth="2.2" />
        <path d="M29 25v2.2M29 44.8V47M18 36h2.2M37.8 36H40" stroke="#4A2D18" strokeWidth="2" strokeLinecap="round" />
        <path d="M29 36l6-7.5M29 36l-4.5-3.5" stroke="#4A2D18" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="29" cy="36" r="2.2" fill="#4A2D18" />
      </svg>
    );
  }

  if (kind === "chat") {
    return (
      <svg viewBox="0 0 64 64" className="size-10 sm:size-11" aria-hidden="true">
        <path
          d="M27 28h23a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-3l2 6-8-6H27a4 4 0 0 1-4-4V32a4 4 0 0 1 4-4Z"
          fill="#C99660"
          stroke="#4A2D18"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M14 16h24a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H25l-8 6 1.8-6H14a4 4 0 0 1-4-4V20a4 4 0 0 1 4-4Z"
          fill="#FBF5E8"
          stroke="#4A2D18"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M16 23h19M16 29h14" stroke="#8F633C" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "xp") {
    return (
      <svg viewBox="0 0 64 64" className="size-10 sm:size-11" aria-hidden="true">
        <path
          d="M29 9L14 33h11l-3 22 17-26H27l2-20Z"
          fill="#F1CB8E"
          stroke="#4A2D18"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M42 26l3.4 2.8 4.4-.5.9 4.3 3.7 2.4-2 3.9 1 4.3-4.2 1.4-2.1 3.9-4.1-1.6-4.1 1.6-2.1-3.9-4.2-1.4 1-4.3-2-3.9 3.7-2.4.9-4.3 4.4.5L42 26Z"
          fill="#FBF5E8"
          stroke="#4A2D18"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <text
          x="42"
          y="42"
          textAnchor="middle"
          fill="#4A2D18"
          fontSize="11.5"
          fontWeight="900"
          fontFamily="sans-serif"
        >
          XP
        </text>
      </svg>
    );
  }

  if (kind === "scroll") {
    return (
      <svg viewBox="0 0 64 64" className="size-10 sm:size-11" aria-hidden="true">
        <path
          d="M19 14h24a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4Z"
          fill="#F5E8CE"
          stroke="#4A2D18"
          strokeWidth="2.4"
        />
        <rect x="37" y="10" width="12" height="6" rx="3" fill="#C99660" stroke="#4A2D18" strokeWidth="2.1" />
        <rect x="13" y="46" width="14" height="6" rx="3" fill="#C99660" stroke="#4A2D18" strokeWidth="2.1" />
        <circle cx="29" cy="27" r="7.5" fill="#FBF5E8" stroke="#4A2D18" strokeWidth="2.1" />
        <path d="M29 22l2.1 5-2.1 5-2.1-5L29 22Z" fill="#9E6E46" />
        <path d="M21 39h13" stroke="#9E6E46" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="43" cy="44" r="6.5" fill="#E3B372" stroke="#4A2D18" strokeWidth="2.1" />
        <path d="M40 49.5l-2.2 6 5.2-2.8 5.2 2.8-2.2-6" fill="#C48F57" stroke="#4A2D18" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className="size-10 sm:size-11" aria-hidden="true">
      <path
        d="M16 34v-4a16 16 0 0 1 32 0v4"
        fill="none"
        stroke="#4A2D18"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <rect x="11" y="31" width="9" height="17" rx="4.5" fill="#C99660" stroke="#4A2D18" strokeWidth="2.3" />
      <rect x="44" y="31" width="9" height="17" rx="4.5" fill="#C99660" stroke="#4A2D18" strokeWidth="2.3" />
      <path
        d="M24 39v-5M28 43V30M32 41v-9M36 44V29M40 39v-4"
        stroke="#9E6E46"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <circle cx="40" cy="48" r="2.8" fill="#4A2D18" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Chinese Ornamental Card & Faceted Gem SVG Artworks                         */
/* -------------------------------------------------------------------------- */

function GemArtwork({ className }: { className?: string }) {
  const gradId = useId();
  return (
    <svg viewBox="0 0 48 48" className={cn("shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id={`${gradId}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#93E5FF" />
          <stop offset="48%" stopColor="#26A4DC" />
          <stop offset="100%" stopColor="#0E5A8A" />
        </linearGradient>
        <linearGradient id={`${gradId}-facet`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E6FAFF" />
          <stop offset="100%" stopColor="#42BDF0" />
        </linearGradient>
      </defs>
      {/* Outer faceted sapphire-turquoise gem */}
      <polygon
        points="15,8 33,8 42,19 24,41 6,19"
        fill={`url(#${gradId}-body)`}
        stroke="#F6E2B3"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Crown facets */}
      <polygon points="15,8 33,8 30,19 18,19" fill={`url(#${gradId}-facet)`} opacity="0.92" />
      <polygon points="15,8 18,19 6,19" fill="#BCEFFF" opacity="0.7" />
      <polygon points="33,8 42,19 30,19" fill="#1D8CC2" opacity="0.85" />
      {/* Pavilion facets */}
      <polygon points="18,19 30,19 24,41" fill="#6FD6FF" opacity="0.78" />
      <polygon points="6,19 18,19 24,41" fill="#177BB0" opacity="0.88" />
      <polygon points="30,19 42,19 24,41" fill="#0B4F7A" opacity="0.9" />
      {/* Sparkle glints */}
      <path d="M18 11.5 L20 14 L22.5 14.5 L20 15.5 L18 18 L16.8 15.5 L14.5 14.5 L16.8 14 Z" fill="#FFFFFF" />
    </svg>
  );
}

function ChineseCardArtwork({
  color,
  className,
}: {
  color: ChineseCardColor;
  className?: string;
}) {
  const gradId = useId();

  const palette =
    color === "gold"
      ? {
          bgStart: "#F8D878",
          bgMid: "#D49B35",
          bgEnd: "#7A4C16",
          border: "#FFF0B8",
          innerFrame: "#5D350C",
          sealBg: "#FCEAB0",
          sealStroke: "#7A4410",
          tassel: "#B93829",
          charLabel: "×2",
        }
      : color === "yellow"
        ? {
            bgStart: "#FFE885",
            bgMid: "#E6A928",
            bgEnd: "#A46910",
            border: "#FFF7CC",
            innerFrame: "#7C4B08",
            sealBg: "#FFF4C2",
            sealStroke: "#9E5B08",
            tassel: "#C4422B",
            charLabel: "×1.5",
          }
        : {
            bgStart: "#76D8A4",
            bgMid: "#2A8C5F",
            bgEnd: "#134D33",
            border: "#D5FBE4",
            innerFrame: "#0E3C27",
            sealBg: "#E3FCEB",
            sealStroke: "#175E3E",
            tassel: "#D99A3A",
            charLabel: "+40",
          };

  return (
    <svg viewBox="0 0 48 56" className={cn("shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.bgStart} />
          <stop offset="55%" stopColor={palette.bgMid} />
          <stop offset="100%" stopColor={palette.bgEnd} />
        </linearGradient>
      </defs>
      {/* Top silk knot loop */}
      <circle cx="24" cy="4.2" r="2.1" fill="none" stroke={palette.border} strokeWidth="1.6" />
      {/* Card body */}
      <rect
        x="10"
        y="6"
        width="28"
        height="40"
        rx="4.5"
        fill={`url(#${gradId})`}
        stroke={palette.border}
        strokeWidth="2"
      />
      {/* Traditional Chinese inner fretwork frame */}
      <rect
        x="13.5"
        y="9.5"
        width="21"
        height="33"
        rx="2.5"
        fill="none"
        stroke={palette.innerFrame}
        strokeWidth="1.2"
        opacity="0.7"
      />
      {/* Corner meander flourishes */}
      <path
        d="M14 14 H17.5 V10.5 M34 14 H30.5 V10.5 M14 38 H17.5 V41.5 M34 38 H30.5 V41.5"
        fill="none"
        stroke={palette.border}
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.95"
      />
      {/* Central auspicious circular seal */}
      <circle
        cx="24"
        cy="26"
        r="8.4"
        fill={palette.sealBg}
        stroke={palette.sealStroke}
        strokeWidth="1.6"
      />
      <circle
        cx="24"
        cy="26"
        r="6.2"
        fill="none"
        stroke={palette.sealStroke}
        strokeWidth="0.9"
        strokeDasharray="2 1.4"
      />
      <text
        x="24"
        y="28.6"
        textAnchor="middle"
        fill={palette.sealStroke}
        fontSize={palette.charLabel.length > 3 ? "5.8" : "7.2"}
        fontWeight="900"
        fontFamily="sans-serif"
      >
        {palette.charLabel}
      </text>
      {/* Decorative hanging Chinese tassel at bottom */}
      <circle cx="24" cy="46.5" r="2" fill={palette.border} stroke={palette.innerFrame} strokeWidth="0.8" />
      <path
        d="M22.4 48.2 L21 54.5 M24 48.5 L24 55 M25.6 48.2 L27 54.5"
        stroke={palette.tassel}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Warm Bronze Circular Reward Medallions (Tab 1 Track)                       */
/* -------------------------------------------------------------------------- */

function RewardMedallion({
  reward,
  isMilestone,
  isGrandFinale,
  size = "md",
}: {
  reward: NirPassReward;
  isMilestone?: boolean;
  isGrandFinale?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const gradId = useId();
  const dim =
    size === "lg" ? "size-14" : size === "sm" ? "size-10" : "size-[54px]";

  const isArtwork =
    isGrandFinale ||
    ((reward.goldenKeys ?? 0) > 0 && (reward.gems ?? 0) === 0 && !reward.chineseCardColor) ||
    reward.kind === "mystery_chest" ||
    Boolean(reward.cosmeticId);

  if (isArtwork) {
    const imgSrc = isGrandFinale
      ? grandChestArtwork
      : (reward.goldenKeys ?? 0) > 0
        ? goldenKeyArtwork
        : reward.kind === "mystery_chest"
          ? reward.mysteryTier === "heroic"
            ? grandChestArtwork
            : mysteryCrateArtwork
          : wardrobePackArtwork;

    return (
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-full border-[2.5px] p-[2px] shadow-[0_6px_14px_-6px_rgba(59,37,24,0.45)]",
          isGrandFinale || (reward.goldenKeys ?? 0) > 0
            ? "border-[#D4A257] bg-[#3B2518]"
            : "border-[#9E6E46] bg-[#3B2518]",
          dim,
        )}
      >
        <img
          src={imgSrc}
          alt={reward.shortLabelAr}
          referrerPolicy="no-referrer"
          className="h-full w-full rounded-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full border-[2px] shadow-[0_6px_14px_-6px_rgba(59,37,24,0.48),inset_0_2px_6px_rgba(244,211,150,0.3)]",
        reward.chineseCardColor === "gold" || (reward.gems ?? 0) > 0 || isMilestone
          ? "border-[#D8A85C]"
          : "border-[#C49B68]/85",
        dim,
      )}
      style={{
        background:
          "radial-gradient(circle at 32% 28%, #6B4A31 0%, #3E2718 65%, #27160C 100%)",
      }}
      aria-hidden="true"
    >
      {reward.chineseCardColor ? (
        <ChineseCardArtwork color={reward.chineseCardColor} className="size-9" />
      ) : (reward.gems ?? 0) > 0 ? (
        <GemArtwork className="size-8" />
      ) : reward.kind === "normal_keys" ? (
        <svg viewBox="0 0 48 48" className="size-7">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5DCAB" />
              <stop offset="100%" stopColor="#B9884A" />
            </linearGradient>
          </defs>
          <circle cx="17" cy="24" r="8.2" fill="none" stroke={`url(#${gradId})`} strokeWidth="4" />
          <circle cx="17" cy="24" r="2.2" fill="#F5DCAB" />
          <path
            d="M25.5 24 H40 M33 24 V30 M38 24 V28.5"
            stroke={`url(#${gradId})`}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : reward.kind === "combo" ? (
        <svg viewBox="0 0 48 48" className="size-7">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FCE4B6" />
              <stop offset="100%" stopColor="#C18D48" />
            </linearGradient>
          </defs>
          <rect x="10" y="19" width="28" height="20" rx="3.5" fill="none" stroke={`url(#${gradId})`} strokeWidth="3" />
          <rect x="8" y="13" width="32" height="7" rx="2.2" fill={`url(#${gradId})`} />
          <rect x="21.5" y="13" width="5" height="26" fill="#FDE6B7" />
        </svg>
      ) : (
        <svg viewBox="0 0 48 48" className="size-7">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFE9B5" />
              <stop offset="100%" stopColor="#C99242" />
            </linearGradient>
          </defs>
          <path d="M27.5 8 L15.5 26 H24.5 L20.5 40 L33.5 21 H24.5 Z" fill={`url(#${gradId})`} />
        </svg>
      )}
    </div>
  );
}

function getRewardKindLabel(reward: NirPassReward): string {
  if (reward.kind === "mystery_chest") {
    return reward.mysteryTier === "heroic" ? "صندوق أبطال غامض" : "صندوق حظ الموسم";
  }
  if (reward.cosmeticId) return "تتويج الموسم ١ (نا وني)";
  if ((reward.gems ?? 0) > 0) return "جواهر نير باس";
  if (reward.chineseCardColor === "gold" || (reward.goldBoostCharges ?? 0) > 0) {
    return "بطاقة صينية ذهبية ×2";
  }
  if (reward.chineseCardColor === "yellow" || (reward.boostCharges ?? 0) > 0) {
    return "بطاقة صينية صفراء ×1.5";
  }
  if (reward.chineseCardColor === "green" || (reward.rerollCharges ?? 0) > 0) {
    return "بطاقة صينية خضراء";
  }
  if ((reward.goldenKeys ?? 0) > 0) return "مفتاح ذهبي نادر";
  switch (reward.kind) {
    case "combo":
      return "حزمة مزدوجة";
    case "normal_keys":
      return "مفاتيح عادية";
    default:
      return "نقاط خبرة";
  }
}

function formatClaimDateAr(ts?: number): string | null {
  if (!ts || !Number.isFinite(ts)) return null;
  try {
    return new Intl.DateTimeFormat("ar", {
      month: "short",
      day: "numeric",
    }).format(new Date(ts));
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Tab 1 Compact Daily Quest Row (matching bottom of Image 2)                 */
/* -------------------------------------------------------------------------- */

function CompactDailyQuestRow({
  mission,
  boostArmed,
  goldBoostArmed,
  onClaim,
  onReroll,
}: {
  mission: NirPassMissionStatus;
  boostArmed: boolean;
  goldBoostArmed: boolean;
  onClaim: (mission: NirPassMissionStatus) => void;
  onReroll?: (slotIdx: number) => void;
}) {
  const effectivePoints = goldBoostArmed
    ? Math.round(mission.points * GOLD_BOOST_MULTIPLIER)
    : boostArmed
      ? Math.round(mission.points * BOOST_MULTIPLIER)
      : mission.points;

  return (
    <div className="px-3.5 py-3 sm:px-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 text-right">
          <h4 className="truncate font-display text-[13.5px] font-extrabold text-[#3B2518]">
            {mission.titleAr}
          </h4>
        </div>

        <div className="flex shrink-0 flex-col items-end text-left leading-tight">
          <span className="font-display text-[11.5px] font-extrabold text-[#9E6E46] tabular-nums">
            +{effectivePoints} ن
          </span>
          <span className="mt-0.5 text-[10.5px] font-medium text-[#755B4A] tabular-nums">
            {mission.current}/{mission.target} {mission.unitAr}
          </span>
        </div>
      </div>

      {/* Slim Golden-Bronze Progress Bar */}
      <div className="mt-2 h-[5px] w-full overflow-hidden rounded-full bg-[#EFE3CF]">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${Math.max(mission.current > 0 ? 5 : 0, mission.progressPct)}%`,
            background:
              "linear-gradient(90deg, #9E6E46 0%, #D4A45B 65%, #ECCE95 100%)",
          }}
        />
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        {mission.claimable ? (
          <button
            type="button"
            onClick={() => onClaim(mission)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#A5763B]/75 font-display text-[12.5px] font-extrabold text-[#3B2518] shadow-[0_3px_10px_-5px_rgba(122,82,36,0.55),inset_0_1px_0_rgba(255,248,230,0.7)] transition hover:brightness-[1.03] active:scale-[0.99]"
            style={{
              background: goldBoostArmed
                ? "linear-gradient(180deg, #FFE8A3 0%, #C88A29 100%)"
                : boostArmed
                  ? "linear-gradient(180deg, #FBE4AF 0%, #D59A46 100%)"
                  : "linear-gradient(180deg, #EED6A8 0%, #C69253 100%)",
            }}
          >
            <Trophy className="size-3.5 text-[#5E3818]" />
            <span>استلام +{effectivePoints} ن</span>
          </button>
        ) : mission.claimed ? (
          <span className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#C9A27C]/50 bg-[#F2E7D3] text-xs font-extrabold text-[#7B5230]">
            <Check className="size-3.5" strokeWidth={2.6} />
            <span>تم الاستلام</span>
          </span>
        ) : (
          <Link
            to={mission.href}
            onMouseEnter={() => prefetchRoute(mission.href)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#C9A27C]/75 bg-[#FAF6EE] font-display text-[12.5px] font-extrabold text-[#3B2518] transition hover:bg-[#F2E7D3] active:scale-[0.99]"
          >
            <span>ابدأ</span>
            <ArrowLeft className="size-3.5" />
          </Link>
        )}

        {mission.canReroll && typeof mission.slotIdx === "number" && onReroll && (
          <button
            type="button"
            onClick={() => onReroll(mission.slotIdx!)}
            title="استخدام بطاقة تبديل مهمة"
            aria-label="تبديل المهمة"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#C9A27C]/70 bg-[#FAF6EE] text-[#755B4A] transition hover:bg-[#F2E7D3] hover:text-[#3B2518]"
          >
            <RefreshCw className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Tab 2 S-Curve Timeline Card Row (exact match to Image 1)                   */
/* -------------------------------------------------------------------------- */

function SCurveMissionRow({
  mission,
  index,
  total,
  subtitleTag,
  boostArmed,
  goldBoostArmed,
  onClaim,
  onReroll,
}: {
  mission: NirPassMissionStatus;
  index: number;
  total: number;
  subtitleTag?: string;
  boostArmed: boolean;
  goldBoostArmed: boolean;
  onClaim: (mission: NirPassMissionStatus) => void;
  onReroll?: (slotIdx: number) => void;
}) {
  const isLeftCream = index % 2 === 0;
  const displayNum = String(index + 1).padStart(2, "0");
  const effectivePoints = goldBoostArmed
    ? Math.round(mission.points * GOLD_BOOST_MULTIPLIER)
    : boostArmed
      ? Math.round(mission.points * BOOST_MULTIPLIER)
      : mission.points;

  const isFirst = index === 0;
  const isLast = index === total - 1;

  const cardBody = (
    <div
      dir="rtl"
      className={cn(
        "relative flex h-full min-h-[126px] flex-col justify-center gap-1.5 py-3.5",
        isLeftCream ? "pl-3.5 pr-7 text-right sm:pl-4 sm:pr-9" : "pl-7 pr-3.5 text-right sm:pl-9 sm:pr-4",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "font-display text-[11.5px] font-black tracking-wide tabular-nums",
            isLeftCream ? "text-[#9E6E46]" : "text-[#DFB985]",
          )}
        >
          • {displayNum}
        </span>

        {mission.canReroll && typeof mission.slotIdx === "number" && onReroll && (
          <button
            type="button"
            onClick={() => onReroll(mission.slotIdx!)}
            title="تبديل المهمة"
            aria-label="تبديل المهمة"
            className={cn(
              "inline-flex h-6 items-center gap-1 rounded-full px-2 text-[10px] font-bold transition",
              isLeftCream
                ? "border border-[#C9A27C]/60 bg-[#FAF6EE] text-[#755B4A] hover:text-[#3B2518]"
                : "border border-[#C9A27C]/40 bg-[#4E3321] text-[#EBD7BC] hover:bg-[#5E3E29]",
            )}
          >
            <RefreshCw className="size-2.5" />
            <span>تبديل</span>
          </button>
        )}
      </div>

      <h3
        className={cn(
          "font-display text-[14.5px] font-black leading-snug sm:text-[16.5px]",
          isLeftCream ? "text-[#3B2518]" : "text-[#FAF6EE]",
        )}
      >
        {subtitleTag ? `${subtitleTag} • ` : ""}
        {mission.titleAr}
      </h3>

      <p
        className={cn(
          "text-[11px] font-semibold leading-relaxed tabular-nums sm:text-[11.5px]",
          isLeftCream ? "text-[#5C4434]" : "text-[#E7D4BA]",
        )}
      >
        {mission.current}/{mission.target} {mission.unitAr}
        {mission.claimed
          ? ` • مستلمة ✓`
          : mission.claimable
            ? ` • مكتملة (+${effectivePoints} نقطة)`
            : ` (+${effectivePoints} نقطة)`}
      </p>

      <div className="mt-1 flex flex-wrap items-center gap-2">
        {mission.claimable ? (
          <button
            type="button"
            onClick={() => onClaim(mission)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-[11px] font-extrabold shadow-xs transition hover:brightness-105 active:scale-95",
              isLeftCream
                ? "border border-[#C99B63]/65 bg-[#EFE1C6] text-[#3B2518]"
                : "border border-[#E7C389]/75 bg-[#D9A75E] text-[#3B2518]",
            )}
          >
            <Trophy className="size-3 text-[#7D4F24]" />
            <span>استلام +{effectivePoints} ن</span>
          </button>
        ) : mission.claimed ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold",
              isLeftCream
                ? "bg-[#EFE2CB] text-[#7B5230]"
                : "bg-[#4F3423] text-[#EED5AE]",
            )}
          >
            <Check className="size-3" strokeWidth={2.6} />
            <span>تم الاستلام</span>
          </span>
        ) : mission.expired ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 text-[10.5px] font-semibold",
              isLeftCream ? "text-[#8A7160]" : "text-[#BEA790]",
            )}
          >
            <Clock className="size-3" />
            <span>منتهية</span>
          </span>
        ) : (
          <Link
            to={mission.href}
            onMouseEnter={() => prefetchRoute(mission.href)}
            className={cn(
              "inline-flex items-center gap-1 font-display text-[11.5px] font-extrabold underline-offset-4 transition hover:underline",
              isLeftCream ? "text-[#8F5D34]" : "text-[#F2D19C]",
            )}
          >
            <span>ابدأ</span>
            <ArrowLeft className="size-3.5" />
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div dir="ltr" className="relative grid grid-cols-[1fr_92px_1fr] items-center sm:grid-cols-[1fr_132px_1fr]">
      {/* LEFT SLOT */}
      <div className={cn("relative z-10 min-w-0", isLeftCream ? "col-span-1" : "")}>
        {isLeftCream && (
          <div className="relative w-full">
            <svg
              viewBox="0 0 220 130"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <path
                d="M1 2 H214 Q178 65 214 128 H1 Z"
                fill="#FBF5E8"
                stroke="#9E6E46"
                strokeWidth="1.6"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {cardBody}
          </div>
        )}
      </div>

      {/* CENTER S-CURVE MEDALLION & THICK CARAMEL/ESPRESSO ARC */}
      <div className="relative flex h-[142px] items-center justify-center sm:h-[152px]">
        {/* Sweeping thick C-curve band wrapping around each medallion */}
        <svg
          viewBox="0 0 120 152"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          {isLeftCream ? (
            <>
              {/* Upper-to-lower sweeping caramel arc wrapping LEFT side of medallion */}
              <path
                d={
                  isFirst
                    ? "M 88 22 A 54 54 0 1 0 72 134"
                    : "M 72 18 A 54 54 0 1 0 72 134"
                }
                fill="none"
                stroke="#9E6E46"
                strokeWidth="13"
                strokeLinecap={isFirst ? "round" : "butt"}
              />
              {!isLast && (
                <path
                  d="M 60 127 C 76 135 88 143 96 154"
                  fill="none"
                  stroke="#9E6E46"
                  strokeWidth="13"
                  strokeLinecap="round"
                />
              )}
            </>
          ) : (
            <>
              {/* Sweeping deep espresso arc wrapping RIGHT side of medallion */}
              <path
                d="M 48 18 A 54 54 0 1 1 48 134"
                fill="none"
                stroke="#3B2518"
                strokeWidth="13"
                strokeLinecap={isLast ? "round" : "butt"}
              />
              {!isFirst && (
                <path
                  d="M 24 -2 C 32 9 44 17 60 25"
                  fill="none"
                  stroke="#3B2518"
                  strokeWidth="13"
                  strokeLinecap="round"
                />
              )}
            </>
          )}
        </svg>

        {/* Cream Circular Medallion */}
        <div
          className={cn(
            "relative z-10 grid size-[66px] place-items-center rounded-full border-[2.5px] bg-[#FAF6EE] shadow-[0_6px_16px_-8px_rgba(59,37,24,0.45)] sm:size-[76px]",
            isLeftCream
              ? "border-[#D4AA72] -translate-x-1"
              : "border-[#E3C290] translate-x-1",
          )}
        >
          <QuestMedallionIcon mission={mission} index={index} />
        </div>
      </div>

      {/* RIGHT SLOT */}
      <div className={cn("relative z-10 min-w-0", !isLeftCream ? "col-span-1" : "")}>
        {!isLeftCream && (
          <div className="relative w-full">
            <svg
              viewBox="0 0 220 130"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <path
                d="M6 2 H219 V128 H6 Q42 65 6 2 Z"
                fill="#3B2518"
                stroke="#2C1A10"
                strokeWidth="1.4"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {cardBody}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Compact Secondary Row (for Expired / Upcoming Waves)                       */
/* -------------------------------------------------------------------------- */

function SecondaryWaveRow({
  mission,
  boostArmed,
  goldBoostArmed,
  onClaim,
}: {
  mission: NirPassMissionStatus;
  boostArmed: boolean;
  goldBoostArmed: boolean;
  onClaim: (mission: NirPassMissionStatus) => void;
}) {
  const effectivePoints = goldBoostArmed
    ? Math.round(mission.points * GOLD_BOOST_MULTIPLIER)
    : boostArmed
      ? Math.round(mission.points * BOOST_MULTIPLIER)
      : mission.points;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold text-[#3B2518]">{mission.titleAr}</p>
        <p className="text-[10.5px] text-[#755B4A] tabular-nums">
          {mission.current}/{mission.target} {mission.unitAr} · +{effectivePoints} نقطة
        </p>
      </div>
      {mission.claimable ? (
        <button
          type="button"
          onClick={() => onClaim(mission)}
          className="rounded-lg bg-[#9E6E46] px-3 py-1.5 text-[11px] font-bold text-[#FAF6EE]"
        >
          استلام
        </button>
      ) : mission.claimed ? (
        <span className="inline-flex items-center gap-1 font-bold text-[#9E6E46]">
          <Check className="size-3.5" />
          مستلمة
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 text-[#8D7462]">
          <Clock className="size-3.5" />
          منتهية
        </span>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main Page                                                                  */
/* -------------------------------------------------------------------------- */

export function NirPassPage() {
  const { user } = useAuth();
  const isPrimaryDev = isDeveloperAdmin(user);
  const { visible: canViewNirPass, publishedForAll } = useNirPassVisibility(user);
  const pass = useNirPass();
  const levelProgress = useLevelProgress();
  const keysState = useStageKeys();

  const [activeTab, setActiveTab] = useState<NirPassPageTab>("track");
  const [showUpcomingWaves, setShowUpcomingWaves] = useState(false);
  const [showExpiredWaves, setShowExpiredWaves] = useState(false);
  const [justClaimedTier, setJustClaimedTier] = useState<number | null>(null);
  const [boostArmed, setBoostArmed] = useState(false);
  const [goldBoostArmed, setGoldBoostArmed] = useState(false);
  const [openedChest, setOpenedChest] = useState<ChestLootOutcome | null>(null);
  const [togglingPublic, setTogglingPublic] = useState(false);

  const firstClaimableTier = useMemo(
    () => pass.tiers.find((t) => t.claimable) ?? null,
    [pass.tiers],
  );
  const defaultFocusTier =
    firstClaimableTier?.tier ?? pass.nextTier?.tier ?? NIR_PASS_TOTAL_TIERS;

  const [selectedTierNum, setSelectedTierNum] = useState<number>(defaultFocusTier);

  const railRef = useRef<HTMLDivElement | null>(null);
  const stationRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const didInitialScrollRef = useRef(false);

  const selectedTier = useMemo(
    () =>
      pass.tiers.find((t) => t.tier === selectedTierNum) ??
      pass.tiers[pass.tiers.length - 1],
    [pass.tiers, selectedTierNum],
  );

  useEffect(() => {
    if (pass.boostCharges <= 0 && boostArmed) {
      setBoostArmed(false);
    }
  }, [pass.boostCharges, boostArmed]);

  useEffect(() => {
    if (pass.goldBoostCharges <= 0 && goldBoostArmed) {
      setGoldBoostArmed(false);
    }
  }, [pass.goldBoostCharges, goldBoostArmed]);

  useEffect(() => {
    if (activeTab !== "track" || didInitialScrollRef.current) return;
    didInitialScrollRef.current = true;
    const raf = window.requestAnimationFrame(() => {
      stationRefs.current[defaultFocusTier]?.scrollIntoView({
        behavior: "auto",
        inline: "center",
        block: "nearest",
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeTab, defaultFocusTier]);

  const jumpToStation = (tierNum: number) => {
    setSelectedTierNum(tierNum);
    setActiveTab("track");
    window.requestAnimationFrame(() => {
      stationRefs.current[tierNum]?.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    });
  };

  const scrollRailBy = (direction: "prev" | "next") => {
    const el = railRef.current;
    if (!el) return;
    const isRtl = window.getComputedStyle(el).direction === "rtl";
    const step = 280;
    const delta =
      direction === "next" ? (isRtl ? -step : step) : isRtl ? step : -step;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  const handleClaimTier = (tier: NirPassTierStatus) => {
    const res = claimNirPassTier(tier.tier, { isAdmin: pass.isDeveloperUnlocked });
    if (!res.ok) {
      toast.error(res.messageAr);
      return;
    }
    setJustClaimedTier(tier.tier);
    window.setTimeout(() => {
      setJustClaimedTier((curr) => (curr === tier.tier ? null : curr));
    }, 1500);

    if (res.chestLoot) {
      setOpenedChest(res.chestLoot);
    }
    toast.success(res.messageAr);
  };

  const handleClaimAllTiers = () => {
    const res = claimAllUnlockedNirPassTiers({ isAdmin: pass.isDeveloperUnlocked });
    if (res.claimedTiers.length === 0) {
      if (res.skippedKeysFullCount > 0) {
        toast.error(
          `رصيد المفاتيح العادية ممتلئ (${keysState.keys}/${MAX_KEYS}) — افتح مرحلة أولاً حتى لا تضيع مفاتيح الجائزة.`,
        );
      } else {
        toast.info("لا توجد جوائز جاهزة للاستلام حالياً.");
      }
      return;
    }

    const parts: string[] = [];
    if (res.xpGranted > 0) parts.push(`+${res.xpGranted.toLocaleString("en-US")} XP`);
    if (res.gemsGranted > 0) parts.push(`+${res.gemsGranted} جوهرة`);
    if (res.normalKeysGranted > 0) parts.push(`+${res.normalKeysGranted} مفتاح`);
    if (res.goldenKeysGranted > 0) parts.push(`+${res.goldenKeysGranted} ذهبي`);
    if (res.cosmeticsUnlocked.length > 0) parts.push(`${res.cosmeticsUnlocked.length} زينة`);
    if (res.goldBoostsGranted > 0) parts.push(`+${res.goldBoostsGranted} بطاقة ذهبية`);
    if (res.boostsGranted > 0) parts.push(`+${res.boostsGranted} بطاقة صفراء`);
    if (res.rerollsGranted > 0) parts.push(`+${res.rerollsGranted} بطاقة خضراء`);
    if (res.chestsOpened > 0) parts.push(`${res.chestsOpened} صندوق حظ`);

    toast.success(`تم استلام ${res.claimedTiers.length} محطة (${parts.join(" · ")})`);
    if (res.skippedKeysFullCount > 0) {
      toast.info(
        `تبقّت ${res.skippedKeysFullCount} جائزة مفاتيح بانتظار توفر مساحة في رصيدك (الحد ${MAX_KEYS}).`,
      );
    }
  };

  const handleDevGrantPoints = () => {
    developerGrantPassPoints(600);
    toast.success("تمت إضافة +600 نقطة نير باس مع شحن البطاقات الصينية الثلاث.");
  };

  const handleDevResetProgress = () => {
    developerResetPassProgress();
    setSelectedTierNum(1);
    toast.info("تم تصفير مسار نير باس للمعاينة من الصفر.");
  };

  const handleToggleNirPassPublic = async () => {
    if (!isPrimaryDev || togglingPublic) return;
    setTogglingPublic(true);
    try {
      const nextPublished = !publishedForAll;
      await setNirPassPublishedForAllAdmin(user, nextPublished);
      toast.success(
        nextPublished
          ? "تم نشر نير باس لجميع المستخدمين من داخل التطبيق"
          : "تم إخفاء نير باس عن المستخدمين (مقتصر على المطوّر والمشرف فقط)",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تحديث حالة نشر نير باس");
    } finally {
      setTogglingPublic(false);
    }
  };

  const handleClaimMission = (mission: NirPassMissionStatus) => {
    const shouldGoldBoost = goldBoostArmed && pass.goldBoostCharges > 0;
    const shouldBoost = !shouldGoldBoost && boostArmed && pass.boostCharges > 0;
    const res = claimNirPassMission(mission.key, {
      useBoost: shouldBoost,
      useGoldBoost: shouldGoldBoost,
    });
    if (!res.ok) {
      toast.error(res.messageAr);
      return;
    }
    if (res.goldBoostUsed) {
      setGoldBoostArmed(false);
    }
    if (res.boostUsed) {
      setBoostArmed(false);
    }
    toast.success(res.messageAr);
  };

  const handleRedeemGreenCard = () => {
    const res = redeemGreenChineseCardForPoints();
    if (!res.ok) {
      toast.error(res.messageAr);
      return;
    }
    toast.success(res.messageAr);
  };

  const handleClaimDailyCombo = () => {
    const res = claimDailyComboBonus();
    if (!res.ok) {
      toast.error(res.messageAr);
      return;
    }
    toast.success(res.messageAr);
  };

  const handleClaimAllMissions = () => {
    const res = claimAllCompletedMissions();
    if (res.claimedCount === 0) {
      toast.info("أكمل مهمة واحدة على الأقل لاستلام نقاطها.");
      return;
    }
    toast.success(
      `تم استلام ${res.claimedCount} مكافأة (+${res.pointsGranted.toLocaleString("en-US")} نقطة نير باس)`,
    );
  };

  const handleRerollMission = (slotIdx: number) => {
    const res = rerollDailyMission(slotIdx);
    if (!res.ok) {
      toast.error(res.messageAr);
      return;
    }
    toast.success(res.messageAr);
  };

  const handleClaimLegendVault = () => {
    const res = claimLegendVaultChest();
    if (!res.ok) {
      toast.error(res.messageAr);
      return;
    }
    if (res.loot) {
      setOpenedChest(res.loot);
    }
    toast.success(res.messageAr);
  };

  const dailyDoneCount = pass.dailyCombo.completedCount;
  const activeWaves = useMemo(
    () => pass.weeklyWaves.filter((w) => w.status === "active"),
    [pass.weeklyWaves],
  );
  const upcomingWaves = useMemo(
    () => pass.weeklyWaves.filter((w) => w.status === "upcoming"),
    [pass.weeklyWaves],
  );
  const expiredWaves = useMemo(
    () => pass.weeklyWaves.filter((w) => w.status === "expired"),
    [pass.weeklyWaves],
  );

  // Unified S-curve entries: all daily missions followed by active wave missions
  const sCurveMissions = useMemo(() => {
    const items: Array<{ mission: NirPassMissionStatus; subtitleTag?: string; isDaily: boolean }> = [];
    for (const m of pass.dailyMissions) {
      items.push({ mission: m, isDaily: true });
    }
    for (const w of activeWaves) {
      for (const m of w.missions) {
        items.push({ mission: m, subtitleTag: w.titleAr, isDaily: false });
      }
    }
    return items;
  }, [pass.dailyMissions, activeWaves]);

  const selectedNormalKeys = selectedTier.reward.normalKeys ?? 0;
  const selectedNeedsKeyRoom =
    !pass.isDeveloperUnlocked &&
    selectedTier.claimable &&
    selectedNormalKeys > 0 &&
    keysState.keys + selectedNormalKeys > MAX_KEYS;

  const getSegmentFillPct = (leftTier: NirPassTierStatus, rightTier: NirPassTierStatus) => {
    if (pass.isDeveloperUnlocked || pass.passPoints >= rightTier.requiredPoints) return 100;
    if (pass.passPoints <= leftTier.requiredPoints) return 0;
    const span = Math.max(1, rightTier.requiredPoints - leftTier.requiredPoints);
    return Math.round(((pass.passPoints - leftTier.requiredPoints) / span) * 100);
  };

  const selectedXpValueText = useMemo(() => {
    if ((selectedTier.reward.gems ?? 0) > 0) {
      return `${selectedTier.reward.gems} جواهر`;
    }
    if ((selectedTier.reward.goldBoostCharges ?? 0) > 0) {
      return `بطاقة ذهبية ×2`;
    }
    if ((selectedTier.reward.boostCharges ?? 0) > 0) {
      return `بطاقة صفراء ×1.5`;
    }
    if ((selectedTier.reward.rerollCharges ?? 0) > 0) {
      return `بطاقة خضراء`;
    }
    if (selectedTier.reward.xp) {
      return `${selectedTier.reward.xp.toLocaleString("en-US")} XP`;
    }
    if ((selectedTier.reward.goldenKeys ?? 0) > 0) {
      return `${selectedTier.reward.goldenKeys} ذهبي`;
    }
    if ((selectedTier.reward.normalKeys ?? 0) > 0) {
      return `${selectedTier.reward.normalKeys} مفتاح`;
    }
    return selectedTier.reward.shortLabelAr;
  }, [selectedTier]);

  if (!canViewNirPass) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-[#FAF6EE] pb-24 pt-2.5 text-[#3B2518]">
      <main className="mx-auto max-w-3xl px-3 sm:px-5">
        {/* Compact Top Navigation Header */}
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to="/"
              aria-label="العودة إلى الرئيسية"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#C9A27C]/65 bg-[#F7F1E3] text-[#3B2518] transition hover:bg-[#EFE2CB] active:scale-95"
            >
              <ArrowRight className="size-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate font-display text-[17px] font-black leading-tight text-[#3B2518]">
                نير باس
              </h1>
              <p className="truncate text-[10.5px] font-medium text-[#755B4A] tabular-nums">
                {pass.seasonEnded
                  ? "الموسم الأول · انتهت المدة"
                  : `اليوم ${pass.seasonDayNumber}/${NIR_PASS_SEASON_DAYS} · ${pass.passPoints.toLocaleString("en-US")} ن`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-[#C9A27C]/55 bg-[#F7F1E3] px-2.5 py-1.5 text-[11px] font-extrabold tabular-nums text-[#3B2518] whitespace-nowrap">
            <Link to="/profile#level-system" className="hover:text-[#9E6E46]">
              <span className="text-[#9E6E46]">Lv</span> {levelProgress.level}
            </Link>
            <span className="h-3 w-px bg-[#C9A27C]/50" aria-hidden="true" />
            <span className="inline-flex items-center gap-1 text-[#0E5A8A]">
              <GemArtwork className="size-3.5" />
              <span>{keysState.gems}</span>
            </span>
            <span className="h-3 w-px bg-[#C9A27C]/50" aria-hidden="true" />
            <span>
              <span className="text-[#755B4A]">مفاتيح </span>
              {keysState.keys}/{MAX_KEYS}
            </span>
            <span className="h-3 w-px bg-[#C9A27C]/50" aria-hidden="true" />
            <span className="text-[#9E6E46]">ذهبي {keysState.goldenKeys}</span>
          </div>
        </header>

        {/* Admin / Developer Strip */}
        {pass.isDeveloperUnlocked && (
          <section
            aria-label="أدوات المطور لفتح كل الجوائز"
            className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C99B63]/65 bg-[#F4E8D2] px-3.5 py-2"
          >
            <div className="flex items-center gap-1.5 text-[11.5px] font-extrabold text-[#3B2518]">
              <Unlock className="size-3.5 text-[#9E6E46]" />
              <span>وضع المطور · المحطات مفتوحة</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {pass.claimableCount > 0 && (
                <button
                  type="button"
                  onClick={handleClaimAllTiers}
                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#3B2518] px-2.5 text-[10.5px] font-bold text-[#FAF6EE]"
                >
                  <Sparkles className="size-3" />
                  <span>استلام الكل ({pass.claimableCount})</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleDevGrantPoints}
                className="inline-flex h-7 items-center rounded-lg border border-[#9E6E46]/60 bg-[#FAF6EE] px-2.5 text-[10.5px] font-bold text-[#3B2518]"
              >
                +600 ن
              </button>
              <button
                type="button"
                onClick={handleDevResetProgress}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#C9A27C]/70 bg-[#FAF6EE] px-2 text-[10.5px] font-bold text-[#755B4A]"
              >
                <RotateCcw className="size-3" />
                <span>تصفير</span>
              </button>
              {isPrimaryDev && (
                <button
                  type="button"
                  disabled={togglingPublic}
                  onClick={() => void handleToggleNirPassPublic()}
                  className={cn(
                    "inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-[10.5px] font-bold transition disabled:opacity-60",
                    publishedForAll
                      ? "border-emerald-600/50 bg-emerald-600 text-white"
                      : "border-[#9E6E46]/60 bg-[#FAF6EE] text-[#3B2518]",
                  )}
                >
                  {togglingPublic
                    ? "جارٍ التحديث..."
                    : publishedForAll
                      ? "منشور للجميع · إخفاء"
                      : "نشر للجميع"}
                </button>
              )}
            </div>
          </section>
        )}

        {/* ================================================================= */}
        {/* SCULPTED WARM CREAM OUTER FRAME (matching Reference Image 2)       */}
        {/* ================================================================= */}
        <div className="relative rounded-[26px] border border-[#C9A27C]/75 bg-[#FAF4E8] p-2 shadow-[0_14px_30px_-22px_rgba(59,37,24,0.35)] sm:p-3">
          {/* Decorative Inner Double Hairline Frame */}
          <div className="relative rounded-[20px] border border-[#D4B48C]/75 bg-[#FCF8EF] px-2.5 pb-4 pt-3 sm:px-4">
            {/* Corner Flourish Accents */}
            <span aria-hidden="true" className="pointer-events-none absolute right-2 top-2 size-3 rounded-tr-md border-r-2 border-t-2 border-[#B88B59]/70" />
            <span aria-hidden="true" className="pointer-events-none absolute left-2 top-2 size-3 rounded-tl-md border-l-2 border-t-2 border-[#B88B59]/70" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2 right-2 size-3 rounded-br-md border-b-2 border-r-2 border-[#B88B59]/70" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2 left-2 size-3 rounded-bl-md border-b-2 border-l-2 border-[#B88B59]/70" />

            {/* Top 2-Pill Switcher: سكة الجوائز (30) | المهام (N) */}
            <div
              role="tablist"
              aria-label="أقسام نير باس"
              className="grid grid-cols-2 gap-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "track"}
                onClick={() => setActiveTab("track")}
                className={cn(
                  "flex h-10 items-center justify-center gap-1.5 rounded-xl border font-display text-[12.5px] font-extrabold transition active:scale-[0.99] sm:text-[13px]",
                  activeTab === "track"
                    ? "border-[#2D1A10] bg-gradient-to-b from-[#4F3220] to-[#362014] text-[#FAF6EE] shadow-[0_6px_14px_-8px_rgba(59,37,24,0.65)]"
                    : "border-[#C9A27C]/70 bg-[#F3E9D8] text-[#3B2518] hover:bg-[#ECE0C9]",
                )}
              >
                <Trophy
                  className={cn(
                    "size-3.5",
                    activeTab === "track" ? "text-[#E4BA73]" : "text-[#9E6E46]",
                  )}
                />
                <span>سكة الجوائز ({pass.totalTiers})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "missions"}
                onClick={() => setActiveTab("missions")}
                className={cn(
                  "flex h-10 items-center justify-center gap-1.5 rounded-xl border font-display text-[12.5px] font-extrabold transition active:scale-[0.99] sm:text-[13px]",
                  activeTab === "missions"
                    ? "border-[#2D1A10] bg-gradient-to-b from-[#4F3220] to-[#362014] text-[#FAF6EE] shadow-[0_6px_14px_-8px_rgba(59,37,24,0.65)]"
                    : "border-[#C9A27C]/70 bg-[#F3E9D8] text-[#3B2518] hover:bg-[#ECE0C9]",
                )}
              >
                <span>
                  {pass.claimableMissionsCount > 0
                    ? `المهام (${pass.claimableMissionsCount})`
                    : "المهام"}
                </span>
              </button>
            </div>

            {activeTab === "track" ? (
              /* ============================================================= */
              /* TAB 1: WARM CREAM HORIZONTAL REWARDS TRACK (Image 2)          */
              /* ============================================================= */
              <div className="mt-3 space-y-3">
                {/* Jump Row: الحالية (X) | 1 • 5 • 10 • 15 • 20 • 25 • 30 */}
                <div className="flex flex-wrap items-center justify-start gap-1.5 px-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => jumpToStation(defaultFocusTier)}
                    className="h-7 rounded-lg border border-[#B98E59]/70 bg-gradient-to-b from-[#F5E7CE] to-[#E6CEAA] px-2.5 font-display text-[11px] font-extrabold text-[#3B2518] shadow-xs transition hover:brightness-105 whitespace-nowrap"
                  >
                    الحالية ({defaultFocusTier})
                  </button>

                  <div className="flex flex-wrap items-center gap-1">
                    {MILESTONE_JUMPS.map((m, idx) => {
                      const active = selectedTierNum === m;
                      return (
                        <div key={m} className="flex items-center gap-1">
                          {idx > 0 && (
                            <span aria-hidden="true" className="text-[10px] text-[#C4A173]">
                              •
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => jumpToStation(m)}
                            className={cn(
                              "grid h-6 min-w-[24px] place-items-center rounded-md px-1 font-display text-[11px] font-extrabold tabular-nums transition",
                              active
                                ? "bg-[#A97B4F] text-[#FAF6EE] shadow-xs"
                                : "text-[#4A3222] hover:bg-[#EFE2CB]",
                            )}
                          >
                            {m}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Horizontal Track Box: المسار المجاني • 30 محطة */}
                <section
                  aria-label="سكة محطات نير باس"
                  className="rounded-2xl border border-[#D4B48C]/75 bg-[#FAF5EA] py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2 px-3 sm:px-4">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display text-[13.5px] font-black text-[#3B2518] sm:text-[14.5px]">
                        المسار المجاني • {pass.totalTiers} محطة
                      </h2>
                      <FourPointSparkle className="size-3.5" color="#C49456" />
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => scrollRailBy("prev")}
                        aria-label="المحطات السابقة"
                        className="grid size-7 place-items-center rounded-lg border border-[#D4B48C]/70 bg-[#FCF8EF] text-[#4A3222] transition hover:bg-[#EFE2CB]"
                      >
                        <ChevronRight className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollRailBy("next")}
                        aria-label="المحطات التالية"
                        className="grid size-7 place-items-center rounded-lg border border-[#D4B48C]/70 bg-[#FCF8EF] text-[#4A3222] transition hover:bg-[#EFE2CB]"
                      >
                        <ChevronLeft className="size-4" />
                      </button>
                    </div>
                  </div>

                  {/* Horizontal Snap Rail */}
                  <div
                    ref={railRef}
                    className="no-scrollbar flex snap-x snap-mandatory items-stretch overflow-x-auto px-2.5 pb-1 pt-1 sm:px-3.5"
                  >
                    {pass.tiers.map((tier, idx) => {
                      const isSelected = selectedTierNum === tier.tier;
                      const isJustClaimed = justClaimedTier === tier.tier;
                      const normalKeysNeeded = tier.reward.normalKeys ?? 0;
                      const keyRoomBlocked =
                        !pass.isDeveloperUnlocked &&
                        tier.claimable &&
                        normalKeysNeeded > 0 &&
                        keysState.keys + normalKeysNeeded > MAX_KEYS;

                      const prevTier = idx > 0 ? pass.tiers[idx - 1] : null;
                      const nextTierOnTrack =
                        idx < pass.tiers.length - 1 ? pass.tiers[idx + 1] : null;

                      const entryFillPct = prevTier
                        ? getSegmentFillPct(prevTier, tier)
                        : pass.isDeveloperUnlocked || pass.passPoints >= tier.requiredPoints
                          ? 100
                          : Math.round((pass.passPoints / Math.max(1, tier.requiredPoints)) * 100);

                      const exitFillPct = nextTierOnTrack
                        ? getSegmentFillPct(tier, nextTierOnTrack)
                        : pass.isDeveloperUnlocked || pass.legendVault.maxTierReached
                          ? 100
                          : 0;

                      return (
                        <div
                          key={tier.tier}
                          ref={(el) => {
                            stationRefs.current[tier.tier] = el;
                          }}
                          className="flex w-[114px] shrink-0 snap-center flex-col items-center sm:w-[126px]"
                        >
                          {/* Upright Cream Reward Tile */}
                          <div className="relative flex w-full flex-col items-center">
                            <div
                              onClick={() => setSelectedTierNum(tier.tier)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  setSelectedTierNum(tier.tier);
                                }
                              }}
                              className={cn(
                                "relative mx-1 flex min-h-[144px] w-[104px] cursor-pointer flex-col items-center justify-between rounded-2xl border px-2 py-2.5 text-center transition-all duration-150 sm:min-h-[152px] sm:w-[114px]",
                                isSelected
                                  ? "border-[2px] border-[#C9944A] bg-[#FFFCF5] shadow-[0_8px_18px_-10px_rgba(165,112,48,0.5)]"
                                  : tier.claimable
                                    ? "border-[1.6px] border-[#B68449] bg-[#FCF7EC]"
                                    : tier.claimed
                                      ? "border-[#D4B894]/70 bg-[#F4ECE0]/85 opacity-85"
                                      : "border-[#D8C1A0]/80 bg-[#FBF7EE]",
                                isJustClaimed && "scale-[1.03]",
                              )}
                            >
                              <RewardMedallion
                                reward={tier.reward}
                                isMilestone={tier.isMilestone}
                                isGrandFinale={tier.isGrandFinale}
                                size="md"
                              />

                              <div className="mt-1.5 min-w-0 w-full">
                                <p className="line-clamp-1 font-display text-[10.5px] font-black text-[#3B2518] sm:text-[11px]">
                                  {tier.titleAr}
                                </p>
                                <p
                                  dir="auto"
                                  className="mt-0.5 line-clamp-2 text-[9.5px] font-semibold leading-tight text-[#755B4A] tabular-nums sm:text-[10px]"
                                >
                                  {tier.reward.shortLabelAr}
                                </p>
                              </div>

                              {tier.claimable ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleClaimTier(tier);
                                  }}
                                  className="mt-1.5 inline-flex h-6 w-full items-center justify-center rounded-lg border border-[#A5763B]/70 bg-gradient-to-b from-[#EED5A4] to-[#C69253] px-1.5 text-[9.5px] font-extrabold text-[#3B2518] whitespace-nowrap"
                                >
                                  {keyRoomBlocked
                                    ? "افتح مرحلة"
                                    : tier.reward.kind === "mystery_chest"
                                      ? "افتح"
                                      : "استلام"}
                                </button>
                              ) : tier.claimed ? (
                                <span className="mt-1 inline-flex h-5 items-center justify-center gap-0.5 text-[9.5px] font-bold text-[#9E6E46]">
                                  <Check className="size-3" strokeWidth={2.6} />
                                  <span>مستلمة</span>
                                </span>
                              ) : null}
                            </div>

                            {/* Selected Pointer Caret pointing to the rail node */}
                            {isSelected && (
                              <span
                                aria-hidden="true"
                                className="relative z-10 -mt-[5px] size-2.5 rotate-45 border-b-2 border-r-2 border-[#C9944A] bg-[#FFFCF5]"
                              />
                            )}
                          </div>

                          {/* Horizontal Bronze Progress Rail + Numbered Node */}
                          <div className="relative mt-1.5 flex h-9 w-full items-center justify-center">
                            <div className="flex w-full items-center" aria-hidden="true">
                              <div className="h-[3.5px] flex-1 bg-[#E5D4BA]">
                                <div
                                  className="h-full bg-gradient-to-r from-[#A5763B] to-[#D8AE6C] transition-all duration-300"
                                  style={{ width: `${entryFillPct}%` }}
                                />
                              </div>
                              <div className="w-7 shrink-0" />
                              <div className="h-[3.5px] flex-1 bg-[#E5D4BA]">
                                <div
                                  className="h-full bg-gradient-to-r from-[#A5763B] to-[#D8AE6C] transition-all duration-300"
                                  style={{ width: `${exitFillPct}%` }}
                                />
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setSelectedTierNum(tier.tier)}
                              aria-label={`محطة ${tier.tier}: ${tier.titleAr}`}
                              className={cn(
                                "absolute z-10 grid size-7 place-items-center rounded-full border-[1.8px] font-display text-[10.5px] font-extrabold tabular-nums transition active:scale-95",
                                tier.claimed
                                  ? "border-[#9E6E46] bg-[#3B2518] text-[#F5DCAB]"
                                  : isSelected || tier.claimable
                                    ? "border-[#C48F43] bg-[#F7E5C2] text-[#3B2518] ring-2 ring-[#C9944A]/35"
                                    : "border-[#D1B58C] bg-[#FAF6EE] text-[#755B4A]",
                              )}
                            >
                              {tier.claimed ? (
                                <Check className="size-3.5" strokeWidth={2.8} />
                              ) : (
                                String(tier.tier).padStart(2, "0")
                              )}
                            </button>
                          </div>

                          <p className="mt-0.5 font-display text-[10px] font-bold text-[#6E5341] tabular-nums">
                            {tier.requiredPoints.toLocaleString("en-US")} XP
                          </p>
                        </div>
                      );
                    })}

                    {/* 30+ Legend Vault Node */}
                    <div className="flex w-[118px] shrink-0 snap-center flex-col items-center sm:w-[130px]">
                      <div
                        className={cn(
                          "mx-1 flex min-h-[144px] w-[108px] flex-col items-center justify-between rounded-2xl border border-dashed px-2 py-2.5 text-center sm:min-h-[152px] sm:w-[118px]",
                          pass.legendVault.availableCount > 0
                            ? "border-[#C9944A] bg-[#FBF2E0]"
                            : "border-[#C9A27C]/75 bg-[#F6EFE2]",
                        )}
                      >
                        <div className="size-[54px] overflow-hidden rounded-full border-[2px] border-[#C9944A] bg-[#3B2518] p-[2px]">
                          <img
                            src={grandChestArtwork}
                            alt="خزنة الأساطير"
                            referrerPolicy="no-referrer"
                            className="h-full w-full rounded-full object-cover"
                          />
                        </div>
                        <div className="mt-1">
                          <p className="font-display text-[10.5px] font-black text-[#3B2518]">
                            خزنة الأساطير
                          </p>
                          <p className="text-[9.5px] font-semibold text-[#755B4A] tabular-nums">
                            كل +{POST_30_VAULT_STEP_POINTS} ن
                          </p>
                        </div>
                        {pass.legendVault.availableCount > 0 ? (
                          <button
                            type="button"
                            onClick={handleClaimLegendVault}
                            className="mt-1 inline-flex h-6 w-full items-center justify-center rounded-lg bg-[#3B2518] px-1.5 text-[9.5px] font-bold text-[#FAF6EE]"
                          >
                            فتح ({pass.legendVault.availableCount})
                          </button>
                        ) : (
                          <span className="mt-1 text-[9.5px] font-semibold text-[#755B4A] tabular-nums">
                            مفتوحة: {pass.legendVault.claimedCount}
                          </span>
                        )}
                      </div>

                      <div className="relative mt-1.5 flex h-9 w-full items-center justify-center">
                        <div className="flex w-full items-center" aria-hidden="true">
                          <div className="h-[3.5px] flex-1 bg-[#E5D4BA]">
                            <div
                              className="h-full bg-[#C48F43] transition-all duration-300"
                              style={{
                                width: `${pass.legendVault.maxTierReached ? Math.max(12, pass.legendVault.progressPct) : 0}%`,
                              }}
                            />
                          </div>
                          <div className="w-7 shrink-0" />
                          <div className="flex-1" />
                        </div>
                        <div className="absolute z-10 grid size-7 place-items-center rounded-full border border-dashed border-[#B98B56] bg-[#FAF6EE] font-display text-[9.5px] font-extrabold text-[#9E6E46]">
                          +30
                        </div>
                      </div>
                      <p className="mt-0.5 font-display text-[10px] font-bold text-[#9E6E46]">
                        مكافأة
                      </p>
                    </div>
                  </div>
                </section>

                {/* Selected Station Details Card */}
                <section
                  aria-label="تفاصيل المحطة المختارة"
                  className="space-y-3 rounded-2xl border border-[#D4B48C]/75 bg-[#FAF5EA] px-3.5 py-3 sm:px-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[12px] font-black text-[#3B2518] tabular-nums sm:text-[13px]">
                        المحطة {selectedTier.tier} • {getRewardKindLabel(selectedTier.reward)} •{" "}
                        {selectedTier.requiredPoints.toLocaleString("en-US")} ن
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[10.5px] font-medium text-[#755B4A] sm:text-[11px]">
                        {selectedTier.subtitleAr}
                        {selectedTier.claimed && formatClaimDateAr(selectedTier.claimedAt)
                          ? ` • استُلمت ${formatClaimDateAr(selectedTier.claimedAt)}`
                          : !selectedTier.unlocked
                            ? ` • متبقي ${selectedTier.pointsRemaining} نقطة`
                            : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <div className="flex items-center gap-1" dir="ltr">
                        <span className="font-display text-[14px] font-black text-[#9E6E46] tabular-nums sm:text-[15px]">
                          {selectedXpValueText}
                        </span>
                        {(selectedTier.reward.gems ?? 0) > 0 ? (
                          <GemArtwork className="size-4" />
                        ) : selectedTier.reward.chineseCardColor ? (
                          <ChineseCardArtwork
                            color={selectedTier.reward.chineseCardColor}
                            className="size-4"
                          />
                        ) : (
                          <span aria-hidden="true" className="text-[14px]">
                            ⚡
                          </span>
                        )}
                      </div>

                      {selectedTier.claimable ? (
                        <button
                          type="button"
                          onClick={() => handleClaimTier(selectedTier)}
                          className="rounded-lg border border-[#A5763B]/75 bg-gradient-to-b from-[#EED5A4] to-[#C69253] px-3 py-1 font-display text-[10.5px] font-extrabold text-[#3B2518] whitespace-nowrap"
                        >
                          {selectedNeedsKeyRoom
                            ? `افتح مرحلة (${keysState.keys}/${MAX_KEYS})`
                            : selectedTier.reward.kind === "mystery_chest"
                              ? "فتح الصندوق"
                              : "استلام الجائزة"}
                        </button>
                      ) : selectedTier.reward.cosmeticId && selectedTier.claimed ? (
                        <Link
                          to="/profile"
                          className="text-[10.5px] font-bold text-[#9E6E46] underline underline-offset-2"
                        >
                          الخزانة ←
                        </Link>
                      ) : !selectedTier.unlocked ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8A7160]">
                          <Lock className="size-3" />
                          <span>مقفلة</span>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Season 1 Grand Finale Live Preview: Na Hat + Ni Yellow Flower Necklace */}
                  {selectedTier.isGrandFinale && (
                    <div className="grid grid-cols-2 gap-2.5 border-t border-[#E3D1B7] pt-3">
                      <div className="flex items-center gap-2 rounded-xl border border-[#D4B48C]/75 bg-[#FCF8EF] px-2.5 py-2">
                        <div className="shrink-0">
                          <NiRobot
                            character="na"
                            mood="happy"
                            size={54}
                            appearanceOverride={{ naHatStyle: "season1" }}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-display text-[11px] font-black text-[#3B2518]">
                            قبعة نا الموسمية
                          </p>
                          <p className="text-[9.5px] font-semibold text-[#755B4A]">
                            هدية حصرية لـ نا
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 rounded-xl border border-[#D4B48C]/75 bg-[#FCF8EF] px-2.5 py-2">
                        <div className="shrink-0">
                          <NiRobot
                            character="ni"
                            mood="happy"
                            size={54}
                            appearanceOverride={{ niNecklaceStyle: "yellow-flowers" }}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-display text-[11px] font-black text-[#3B2518]">
                            قلادة الزهور الصفراء
                          </p>
                          <p className="text-[9.5px] font-semibold text-[#755B4A]">
                            حول عنق ني
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* Embedded Compact "مهام اليوم" Panel */}
                <section
                  aria-label="مهام اليوم"
                  className="overflow-hidden rounded-2xl border border-[#D4B48C]/75 bg-[#FAF5EA]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3D1B7] px-3.5 py-2.5 sm:px-4">
                    <div className="flex items-baseline gap-1.5">
                      <h2 className="font-display text-[14px] font-black text-[#3B2518]">
                        مهام اليوم
                      </h2>
                      <span className="font-display text-[11px] font-bold text-[#755B4A] tabular-nums">
                        • {dailyDoneCount}/{pass.dailyMissions.length} • +{DAILY_MISSION_POINTS} ن
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab("missions")}
                      className="inline-flex items-center gap-1 font-display text-[11px] font-extrabold text-[#9E6E46] transition hover:text-[#3B2518] whitespace-nowrap"
                    >
                      <span>كل المهام والموجات</span>
                      <ArrowLeft className="size-3" />
                    </button>
                  </div>

                  {/* Quick Chinese Cards Row if user owns any */}
                  {(pass.goldBoostCharges > 0 || pass.boostCharges > 0 || pass.rerollCharges > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E7D8C0] bg-[#F7EEDF] px-3.5 py-2 sm:px-4">
                      <span className="text-[10px] font-extrabold text-[#755B4A]">
                        البطاقات الصينية:
                      </span>
                      {pass.goldBoostCharges > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setGoldBoostArmed((v) => !v);
                            setBoostArmed(false);
                          }}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-extrabold transition",
                            goldBoostArmed
                              ? "border-[#A5763B] bg-[#DFAA42] text-[#3B2518]"
                              : "border-[#C9A27C]/70 bg-[#FAF6EE] text-[#3B2518]",
                          )}
                        >
                          <ChineseCardArtwork color="gold" className="size-3.5" />
                          <span>ذهبية ×2 ({pass.goldBoostCharges})</span>
                        </button>
                      )}
                      {pass.boostCharges > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setBoostArmed((v) => !v);
                            setGoldBoostArmed(false);
                          }}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-extrabold transition",
                            boostArmed
                              ? "border-[#B9852E] bg-[#F0CA6C] text-[#3B2518]"
                              : "border-[#C9A27C]/70 bg-[#FAF6EE] text-[#3B2518]",
                          )}
                        >
                          <ChineseCardArtwork color="yellow" className="size-3.5" />
                          <span>صفراء ×1.5 ({pass.boostCharges})</span>
                        </button>
                      )}
                      {pass.rerollCharges > 0 && (
                        <button
                          type="button"
                          onClick={handleRedeemGreenCard}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#3B825D]/40 bg-[#EBF7F0] px-2 py-0.5 text-[10px] font-extrabold text-[#175E3E] transition hover:bg-[#DCF1E4]"
                        >
                          <ChineseCardArtwork color="green" className="size-3.5" />
                          <span>خضراء +{GREEN_CARD_BURST_POINTS}ن ({pass.rerollCharges})</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="divide-y divide-[#E7D8C0]">
                    {pass.dailyMissions.map((m) => (
                      <CompactDailyQuestRow
                        key={m.key}
                        mission={m}
                        boostArmed={boostArmed}
                        goldBoostArmed={goldBoostArmed}
                        onClaim={handleClaimMission}
                        onReroll={handleRerollMission}
                      />
                    ))}
                  </div>
                </section>
              </div>
            ) : (
              /* ============================================================= */
              /* TAB 2: S-CURVE "لوحة المهام والموجات" (Image 1)               */
              /* ============================================================= */
              <div className="mt-3 space-y-4">
                {/* S-Curve Title Header (Right-aligned with warm sparkles) */}
                <div className="relative overflow-hidden px-2 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative">
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-[24px] font-black leading-[1.15] text-[#3B2518] sm:text-[28px]">
                          لوحة المهام
                          <br />
                          والموجات
                        </h2>
                        <div className="flex flex-col gap-1">
                          <FourPointSparkle className="size-5" color="#D6A962" />
                          <FourPointSparkle className="mr-3 size-3.5" color="#C4924F" />
                        </div>
                      </div>
                      <p className="mt-1 text-[12px] font-semibold text-[#6F5443]">
                        تحديات يومية وموجات تُكمل الجائزة النهائية بالأسبوع الأخير
                      </p>
                    </div>

                    {pass.claimableMissionsCount > 0 && (
                      <button
                        type="button"
                        onClick={handleClaimAllMissions}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#3B2518] px-3.5 font-display text-[11.5px] font-extrabold text-[#FAF6EE] shadow-xs whitespace-nowrap"
                      >
                        <Trophy className="size-3.5 text-[#E4BA73]" />
                        <span>استلام الكل ({pass.claimableMissionsCount})</span>
                      </button>
                    )}
                  </div>

                  {/* Three Chinese Cards Showcase & Tactical Bar */}
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl border border-[#D4B48C]/75 bg-[#FAF5EA] p-2">
                    <button
                      type="button"
                      disabled={pass.rerollCharges <= 0}
                      onClick={handleRedeemGreenCard}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-right transition",
                        pass.rerollCharges > 0
                          ? "border-[#2A8C5F]/45 bg-[#EDF8F1] text-[#134D33] hover:bg-[#DFF3E6]"
                          : "cursor-not-allowed border-[#E2D6C3] bg-[#F5EFE4] text-[#9E8B7A]",
                      )}
                    >
                      <ChineseCardArtwork color="green" className="size-7 sm:size-8" />
                      <div className="min-w-0">
                        <p className="truncate font-display text-[10.5px] font-black">
                          خضراء ({pass.rerollCharges})
                        </p>
                        <p className="truncate text-[9px] font-bold opacity-80">
                          تبديل أو +{GREEN_CARD_BURST_POINTS}ن
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={pass.boostCharges <= 0}
                      onClick={() => {
                        setBoostArmed((v) => !v);
                        setGoldBoostArmed(false);
                      }}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-right transition",
                        pass.boostCharges <= 0
                          ? "cursor-not-allowed border-[#E2D6C3] bg-[#F5EFE4] text-[#9E8B7A]"
                          : boostArmed
                            ? "border-[#B9852E] bg-[#F3CF70] text-[#3B2518] ring-2 ring-[#D59A46]/40"
                            : "border-[#D4A446]/55 bg-[#FCF4D9] text-[#5C3D0C] hover:bg-[#F9EBC2]",
                      )}
                    >
                      <ChineseCardArtwork color="yellow" className="size-7 sm:size-8" />
                      <div className="min-w-0">
                        <p className="truncate font-display text-[10.5px] font-black">
                          صفراء ({pass.boostCharges})
                        </p>
                        <p className="truncate text-[9px] font-bold opacity-85">
                          {boostArmed ? "مفعّلة ×1.5" : "تعزيز ×1.5"}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={pass.goldBoostCharges <= 0}
                      onClick={() => {
                        setGoldBoostArmed((v) => !v);
                        setBoostArmed(false);
                      }}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-right transition",
                        pass.goldBoostCharges <= 0
                          ? "cursor-not-allowed border-[#E2D6C3] bg-[#F5EFE4] text-[#9E8B7A]"
                          : goldBoostArmed
                            ? "border-[#8F5A12] bg-[#E2AD46] text-[#3B2518] ring-2 ring-[#B87D20]/45"
                            : "border-[#C49240]/65 bg-[#F9EDD2] text-[#4A2D18] hover:bg-[#F3DFB4]",
                      )}
                    >
                      <ChineseCardArtwork color="gold" className="size-7 sm:size-8" />
                      <div className="min-w-0">
                        <p className="truncate font-display text-[10.5px] font-black">
                          ذهبية ({pass.goldBoostCharges})
                        </p>
                        <p className="truncate text-[9px] font-bold opacity-85">
                          {goldBoostArmed ? "مفعّلة ×2" : "مضاعفة ×2"}
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Alternating S-Curve Connected Timeline */}
                <section aria-label="سلسلة المهام والموجات" className="-mx-2.5 overflow-x-clip py-2 sm:-mx-4">
                  {sCurveMissions.map((item, idx) => (
                    <SCurveMissionRow
                      key={item.mission.key}
                      mission={item.mission}
                      index={idx}
                      total={sCurveMissions.length}
                      subtitleTag={item.subtitleTag}
                      boostArmed={boostArmed}
                      goldBoostArmed={goldBoostArmed}
                      onClaim={handleClaimMission}
                      onReroll={item.isDaily ? handleRerollMission : undefined}
                    />
                  ))}
                </section>

                {/* Daily Triple Combo Bonus Card */}
                <section
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3",
                    pass.dailyCombo.claimable
                      ? "border-[#C9944A] bg-[#F7E9CE]"
                      : "border-[#D4B48C]/75 bg-[#FAF5EA]",
                  )}
                >
                  <div>
                    <p className="font-display text-[13px] font-black text-[#3B2518] tabular-nums">
                      بونص الثلاثي اليومي • +{DAILY_COMBO_BONUS_POINTS} نقطة
                    </p>
                    <p className="text-[11px] font-medium text-[#755B4A] tabular-nums">
                      أكمل المهام اليومية الثلاث · {pass.dailyCombo.completedCount}/3 · بطاقات خضراء: {pass.rerollCharges}
                    </p>
                  </div>
                  {pass.dailyCombo.claimable ? (
                    <button
                      type="button"
                      onClick={handleClaimDailyCombo}
                      className="rounded-xl bg-[#3B2518] px-4 py-1.5 font-display text-xs font-extrabold text-[#FAF6EE]"
                    >
                      استلام
                    </button>
                  ) : pass.dailyCombo.claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#9E6E46]">
                      <Check className="size-3.5" />
                      مكتمل
                    </span>
                  ) : (
                    <span className="font-display text-xs font-extrabold text-[#9E6E46] tabular-nums">
                      {pass.dailyCombo.completedCount}/3
                    </span>
                  )}
                </section>

                {/* Collapsible Upcoming & Expired Waves */}
                {(upcomingWaves.length > 0 || expiredWaves.length > 0) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-bold text-[#755B4A]">
                    <span>
                      موجة جديدة كل {WEEKLY_WAVE_CADENCE_DAYS} أيام لمدة {WEEKLY_WAVE_DURATION_DAYS} أيام (+{WEEKLY_MISSION_POINTS}–300 ن)
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      {upcomingWaves.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowUpcomingWaves((v) => !v)}
                          className="text-[#9E6E46] underline underline-offset-2 hover:text-[#3B2518]"
                        >
                          {showUpcomingWaves
                            ? `إخفاء القادمة (${upcomingWaves.length})`
                            : `القادمة (${upcomingWaves.length})`}
                        </button>
                      )}
                      {expiredWaves.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowExpiredWaves((v) => !v)}
                          className="text-[#755B4A] underline underline-offset-2 hover:text-[#3B2518]"
                        >
                          {showExpiredWaves
                            ? `إخفاء المنتهية (${expiredWaves.length})`
                            : `المنتهية (${expiredWaves.length})`}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {showUpcomingWaves && upcomingWaves.length > 0 && (
                  <div className="divide-y divide-[#E7D8C0] overflow-hidden rounded-2xl border border-[#D4B48C]/75 bg-[#FAF5EA]">
                    {upcomingWaves.map((wave) => (
                      <div
                        key={wave.waveIndex}
                        className="flex items-center justify-between gap-3 px-4 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#3B2518]">{wave.titleAr}</p>
                          <p className="truncate text-[10.5px] text-[#755B4A]">
                            {wave.missions.map((m) => m.titleAr).join(" · ")}
                          </p>
                        </div>
                        <span className="shrink-0 font-display text-[10.5px] font-bold text-[#9E6E46] tabular-nums">
                          اليوم {wave.unlockDay}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {showExpiredWaves && expiredWaves.length > 0 && (
                  <div className="divide-y divide-[#E7D8C0] overflow-hidden rounded-2xl border border-[#D4B48C]/60 bg-[#F4ECE0]/85 opacity-85">
                    {expiredWaves.map((wave) => (
                      <div key={wave.waveIndex}>
                        <div className="flex items-center justify-between bg-[#EDE1CE] px-4 py-1.5 text-[10.5px] font-bold text-[#6E5341] tabular-nums">
                          <span>{wave.titleAr}</span>
                          <span>
                            الأيام {wave.unlockDay}–{wave.expireDay}
                          </span>
                        </div>
                        <div className="divide-y divide-[#E5D4BA]">
                          {wave.missions.map((m) => (
                            <SecondaryWaveRow
                              key={m.key}
                              mission={m}
                              boostArmed={boostArmed}
                              goldBoostArmed={goldBoostArmed}
                              onClaim={handleClaimMission}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Mystery Chest / Legend Vault Loot Reveal Modal */}
        {openedChest && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={openedChest.headlineAr}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A190E]/65 p-4 backdrop-blur-sm"
            onClick={() => setOpenedChest(null)}
          >
            <div
              className="w-full max-w-md rounded-3xl border-[1.8px] border-[#C9944A] bg-[#FAF5EA] p-6 text-center shadow-2xl animate-rise"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setOpenedChest(null)}
                  aria-label="إغلاق"
                  className="grid size-8 place-items-center rounded-lg text-[#755B4A] hover:bg-[#EFE2CB] hover:text-[#3B2518]"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="mx-auto size-20 overflow-hidden rounded-full border-[3px] border-[#C9944A] shadow-lg">
                <img
                  src={
                    openedChest.headlineAr.includes("أساطير") ||
                    openedChest.headlineAr.includes("أبطال")
                      ? grandChestArtwork
                      : mysteryCrateArtwork
                  }
                  alt={openedChest.headlineAr}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>

              <h3 className="mt-4 font-display text-lg font-black text-[#3B2518]">
                {openedChest.headlineAr}
              </h3>

              <ul className="mt-4 divide-y divide-[#E7D8C0] rounded-2xl border border-[#D4B48C]/70 bg-[#FCF9F2] text-start">
                {openedChest.items.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between px-4 py-2.5 text-sm font-extrabold text-[#3B2518] tabular-nums"
                  >
                    <span>{item}</span>
                    <Check className="size-4 text-[#9E6E46]" strokeWidth={2.8} />
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setOpenedChest(null)}
                className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#3B2518] px-5 font-display text-sm font-extrabold text-[#FAF6EE] hover:bg-[#4F3220]"
              >
                متابعة
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
