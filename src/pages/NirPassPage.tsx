import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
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
import { NiRobot } from "../components/NiRobot";
import { assetUrl } from "../lib/assetUrl";
import { useAuth } from "../lib/auth";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import {
  isDeveloperAdmin,
  setNirPassPublishedForAllAdmin,
  useNirPassVisibility,
} from "../lib/communityStories";
import { useLevelProgress } from "../lib/levelSystem";
import {
  BOOST_MULTIPLIER,
  type ChestLootOutcome,
  claimAllCompletedMissions,
  claimAllUnlockedNirPassTiers,
  claimDailyComboBonus,
  claimLegendVaultChest,
  claimNirPassMission,
  claimNirPassTier,
  DAILY_COMBO_BONUS_POINTS,
  developerGrantPassPoints,
  developerResetPassProgress,
  GOLD_BOOST_MULTIPLIER,
  GREEN_CARD_BURST_POINTS,
  NIR_PASS_SEASON_DAYS,
  NIR_PASS_TOTAL_TIERS,
  type NirPassChoiceOption,
  type NirPassMissionStatus,
  type NirPassTierStatus,
  POST_30_VAULT_STEP_POINTS,
  redeemGreenChineseCardForPoints,
  rerollDailyMission,
  useNirPass,
} from "../lib/nirPass";
import { prefetchRoute } from "../lib/routePrefetch";
import { MAX_KEYS, useStageKeys } from "../lib/stageKeys";
import { cn } from "../lib/utils";

type NirPassPageTab = "track" | "missions";

const MILESTONE_JUMPS = [1, 5, 15, 30];

const GEM_IMG = assetUrl("/assets/aistudio/1798115625759_cd0aa159.png");

function getChestAsset(mysteryTier?: string) {
  if (mysteryTier === "golden" || mysteryTier === "legend_vault") {
    return REWARD_ASSETS.chestGolden;
  }
  if (mysteryTier === "epic") {
    return REWARD_ASSETS.chestEpic;
  }
  return REWARD_ASSETS.chestStandard;
}

function getRewardBadgeIcon(tier: NirPassTierStatus, className = "size-8") {
  const r = tier.reward;
  if (r.choiceOptions && r.choiceOptions.length > 0) {
    return <Sparkles className={cn("size-5", "text-[#B57B2E]")} />;
  }
  if (r.mysteryTier) {
    return (
      <img
        src={getChestAsset(r.mysteryTier)}
        alt={tier.titleAr}
        className={cn(className, "object-contain drop-shadow-sm")}
      />
    );
  }
  if ((r.goldenKeys ?? 0) > 0) {
    return (
      <img
        src={REWARD_ASSETS.keyGolden}
        alt="مفتاح ذهبي"
        className={cn(className, "object-contain drop-shadow-xs")}
      />
    );
  }
  if ((r.gems ?? 0) > 0) {
    return (
      <img
        src={GEM_IMG}
        alt="جوهرة"
        className={cn(className, "object-contain drop-shadow-xs")}
      />
    );
  }
  if (r.chineseCardColor === "gold") {
    return (
      <img
        src={REWARD_ASSETS.cardGold}
        alt="بطاقة ذهبية"
        className={cn(className, "object-contain drop-shadow-xs")}
      />
    );
  }
  if (r.chineseCardColor === "yellow") {
    return (
      <img
        src={REWARD_ASSETS.cardRed}
        alt="بطاقة حمراء"
        className={cn(className, "object-contain drop-shadow-xs")}
      />
    );
  }
  if (r.chineseCardColor === "green") {
    return (
      <img
        src={REWARD_ASSETS.cardGreen}
        alt="بطاقة خضراء"
        className={cn(className, "object-contain drop-shadow-xs")}
      />
    );
  }
  if ((r.normalKeys ?? 0) > 0) {
    return (
      <img
        src={REWARD_ASSETS.keyNormal}
        alt="مفتاح عادي"
        className={cn(className, "object-contain drop-shadow-xs")}
      />
    );
  }
  return (
    <img
      src={REWARD_ASSETS.xpBadge}
      alt="XP"
      className={cn(className, "object-contain drop-shadow-xs")}
    />
  );
}

function getRailShortValue(tier: NirPassTierStatus): string {
  const r = tier.reward;
  if (r.choiceOptions && r.choiceOptions.length > 0) {
    if (tier.tier === 5) return "قبعة";
    if (tier.tier === 15) return "إكسسوار";
    return "شعر/قلادة";
  }
  if (r.mysteryTier === "golden") return "ذهبي";
  if (r.mysteryTier === "epic") return "إبك";
  if (r.mysteryTier === "standard") return "صندوق";
  if ((r.goldenKeys ?? 0) > 0) return `${r.goldenKeys} ذهبي`;
  if ((r.gems ?? 0) > 0) return `${r.gems} جوهرة`;
  if (r.chineseCardColor === "gold") return "×2";
  if (r.chineseCardColor === "yellow") return "×1.5";
  if (r.chineseCardColor === "green") return "تبديل";
  if ((r.normalKeys ?? 0) > 0) return `${r.normalKeys} مفتاح`;
  return `${r.xp ?? 0} XP`;
}

function getMissionIcon(mission: NirPassMissionStatus) {
  const href = mission.href;
  if (href.includes("stories")) return <BookOpen className="size-4 text-[#9E6E46]" />;
  if (href.includes("review")) return <Layers className="size-4 text-[#7D6551]" />;
  if (href.includes("words")) return <Sparkles className="size-4 text-[#9E6E46]" />;
  if (mission.unitAr.includes("دقيق")) return <Clock className="size-4 text-[#9E6E46]" />;
  return <Trophy className="size-4 text-[#8C6138]" />;
}

function MissionRow({
  mission,
  onClaim,
  onReroll,
  boostCharges,
  goldBoostCharges,
  compact = false,
}: {
  mission: NirPassMissionStatus;
  onClaim: (key: string, opts?: { useBoost?: boolean; useGoldBoost?: boolean }) => void;
  onReroll?: (slotIdx: number) => void;
  boostCharges: number;
  goldBoostCharges: number;
  compact?: boolean;
}) {
  const canYellow = !compact && mission.claimable && boostCharges > 0;
  const canGold = !compact && mission.claimable && goldBoostCharges > 0;

  return (
    <div className={cn("flex items-center gap-3", compact ? "py-2.5" : "py-3.5")}>
      <div
        className={cn(
          "grid shrink-0 place-items-center rounded-xl border",
          compact ? "size-9" : "size-10",
          mission.claimed
            ? "border-[#D9CCB7] bg-[#EFE6D6] opacity-60"
            : mission.claimable
              ? "border-[#C9944A] bg-[#FBF2DC]"
              : "border-[#E3D6C3] bg-[#F6EFE3]",
        )}
      >
        {mission.claimed ? (
          <Check className="size-4 text-[#6B5747]" />
        ) : (
          getMissionIcon(mission)
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              "truncate text-[13.5px] font-bold text-[#3B2518]",
              mission.claimed && "line-through opacity-55",
            )}
          >
            {mission.titleAr}
          </p>
          <span className="shrink-0 text-[11px] font-bold text-[#9E6E46]">
            +{mission.points} ن
          </span>
        </div>

        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E8DCCA]">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                mission.claimed
                  ? "bg-[#9B8572]"
                  : mission.claimable
                    ? "bg-[#C9944A]"
                    : "bg-[#8C6138]",
              )}
              style={{ width: `${mission.progressPct}%` }}
            />
          </div>
          <span className="shrink-0 text-[10.5px] font-semibold tabular-nums text-[#755B4A]">
            {mission.current}/{mission.target}
          </span>
        </div>

        {(canYellow || canGold) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {canYellow && (
              <button
                type="button"
                onClick={() => onClaim(mission.key, { useBoost: true })}
                className="rounded-lg border border-[#D48686] bg-[#FDECEC] px-2 py-0.5 text-[10.5px] font-bold text-[#8B1E1E] transition hover:bg-[#F9D8D8]"
              >
                بطاقة حمراء ×{BOOST_MULTIPLIER}
              </button>
            )}
            {canGold && (
              <button
                type="button"
                onClick={() => onClaim(mission.key, { useGoldBoost: true })}
                className="rounded-lg border border-[#C9944A] bg-[#F5E2B2] px-2 py-0.5 text-[10.5px] font-bold text-[#5C3A0B] transition hover:bg-[#EDD089]"
              >
                بطاقة ذهبية ×{GOLD_BOOST_MULTIPLIER}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {!compact && mission.canReroll && typeof mission.slotIdx === "number" && onReroll && (
          <button
            type="button"
            onClick={() => onReroll(mission.slotIdx!)}
            aria-label="تبديل المهمة"
            title="تبديل ببطاقة خضراء"
            className="grid size-8 place-items-center rounded-lg border border-[#D6C7B2] bg-[#FAF4E8] text-[#5E8262] transition hover:bg-[#EDF3EB]"
          >
            <RefreshCw className="size-3.5" />
          </button>
        )}

        {mission.claimed ? (
          <span className="px-2 text-[11px] font-bold text-[#8A7563]">تم</span>
        ) : mission.claimable ? (
          <button
            type="button"
            onClick={() => onClaim(mission.key)}
            className="rounded-xl bg-[#3B2518] px-3 py-1.5 text-[11.5px] font-bold text-[#FAF6EE] transition hover:bg-[#523422] active:scale-95"
          >
            استلام
          </button>
        ) : mission.expired ? (
          <span className="px-2 text-[11px] font-semibold text-[#9E8B7A]">منتهية</span>
        ) : (
          <Link
            to={mission.href}
            onMouseEnter={() => prefetchRoute(mission.href)}
            className="rounded-xl border border-[#D4C0A5] bg-[#FCF8EF] px-3 py-1.5 text-[11.5px] font-bold text-[#4A2D18] transition hover:bg-[#F2E7D3]"
          >
            ابدأ
          </Link>
        )}
      </div>
    </div>
  );
}

export function NirPassPage() {
  const { user } = useAuth();
  const isPrimaryDev = isDeveloperAdmin(user);
  const { visible: canViewNirPass, publishedForAll } = useNirPassVisibility(user);
  const snapshot = useNirPass();
  const levelProgress = useLevelProgress();
  const keysState = useStageKeys();

  const [activeTab, setActiveTab] = useState<NirPassPageTab>("track");
  const [selectedTierNum, setSelectedTierNum] = useState<number>(() => {
    const firstClaimable = snapshot.tiers.find((t) => t.claimable);
    if (firstClaimable) return firstClaimable.tier;
    const firstChoice = snapshot.tiers.find((t) => t.reward.choiceOptions?.length && !t.claimed);
    if (firstChoice) return firstChoice.tier;
    return Math.max(1, snapshot.currentTier || 1);
  });
  const [pickedOptionByTier, setPickedOptionByTier] = useState<Record<number, string>>({});
  const [showUpcoming, setShowUpcoming] = useState(false);
  const [showExpired, setShowExpired] = useState(false);
  const [togglingPublish, setTogglingPublish] = useState(false);
  const [lootModal, setLootModal] = useState<ChestLootOutcome | null>(null);

  const railRef = useRef<HTMLDivElement | null>(null);
  const tierBtnRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const selectedTier = useMemo(
    () => snapshot.tiers.find((t) => t.tier === selectedTierNum) ?? snapshot.tiers[0],
    [snapshot.tiers, selectedTierNum],
  );

  const choiceOptions = selectedTier?.reward.choiceOptions ?? [];
  const hasChoices = choiceOptions.length > 0;
  const activeChoiceId =
    (selectedTier?.claimed ? selectedTier.chosenOptionId : undefined) ??
    pickedOptionByTier[selectedTierNum] ??
    choiceOptions[0]?.id;
  const activeChoiceOption: NirPassChoiceOption | undefined = choiceOptions.find(
    (c) => c.id === activeChoiceId,
  );

  const activeWaves = useMemo(
    () => snapshot.weeklyWaves.filter((w) => w.status === "active"),
    [snapshot.weeklyWaves],
  );
  const upcomingWaves = useMemo(
    () => snapshot.weeklyWaves.filter((w) => w.status === "upcoming"),
    [snapshot.weeklyWaves],
  );
  const expiredWaves = useMemo(
    () => snapshot.weeklyWaves.filter((w) => w.status === "expired"),
    [snapshot.weeklyWaves],
  );

  const nonChoiceClaimableCount = useMemo(
    () =>
      snapshot.tiers.filter(
        (t) => t.claimable && !(t.reward.choiceOptions && t.reward.choiceOptions.length > 0),
      ).length,
    [snapshot.tiers],
  );

  useEffect(() => {
    const btn = tierBtnRefs.current[selectedTierNum];
    if (btn && railRef.current) {
      btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [selectedTierNum]);

  if (!canViewNirPass) {
    return <Navigate to="/" replace />;
  }

  const handleClaimTier = (tier: NirPassTierStatus) => {
    const opts: { isAdmin?: boolean; chosenOptionId?: string } = {
      isAdmin: snapshot.isDeveloperUnlocked,
    };
    if (tier.reward.choiceOptions && tier.reward.choiceOptions.length > 0) {
      opts.chosenOptionId = pickedOptionByTier[tier.tier] ?? tier.reward.choiceOptions[0].id;
    }
    const res = claimNirPassTier(tier.tier, opts);
    if (!res.ok) {
      toast.error(res.messageAr);
      return;
    }
    if (res.chestLoot) {
      setLootModal(res.chestLoot);
    }
    toast.success(res.messageAr);
  };

  const handleClaimAllTiers = () => {
    const res = claimAllUnlockedNirPassTiers({ isAdmin: snapshot.isDeveloperUnlocked });
    if (res.claimedTiers.length === 0) {
      toast.info("لا توجد جوائز تلقائية متاحة (الجوائز الاختيارية تُستلم يدوياً).");
      return;
    }
    toast.success(`تم استلام ${res.claimedTiers.length} محطة بنجاح.`);
  };

  const handleClaimMission = (
    key: string,
    opts?: { useBoost?: boolean; useGoldBoost?: boolean },
  ) => {
    const res = claimNirPassMission(key, opts);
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
      toast.info("لا توجد مهام مكتملة للاستلام حالياً.");
      return;
    }
    toast.success(`تم استلام ${res.claimedCount} مهمة (+${res.pointsGranted} ن).`);
  };

  const handleReroll = (slotIdx: number) => {
    const res = rerollDailyMission(slotIdx);
    if (!res.ok) {
      toast.error(res.messageAr);
      return;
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

  const handleClaimVault = () => {
    const res = claimLegendVaultChest();
    if (!res.ok) {
      toast.error(res.messageAr);
      return;
    }
    if (res.loot) setLootModal(res.loot);
    toast.success(res.messageAr);
  };

  const handleTogglePublish = async () => {
    if (!isPrimaryDev || togglingPublish) return;
    setTogglingPublish(true);
    try {
      const nextPublished = !publishedForAll;
      await setNirPassPublishedForAllAdmin(user, nextPublished);
      toast.success(
        nextPublished ? "تم نشر نير باس للمستخدمين." : "أصبح نير باس للمطور فقط.",
      );
    } catch {
      toast.error("تعذّر تحديث حالة النشر.");
    } finally {
      setTogglingPublish(false);
    }
  };

  const scrollRail = (dir: "prev" | "next") => {
    if (!railRef.current) return;
    const delta = dir === "next" ? -220 : 220;
    railRef.current.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#FAF6EE] pb-24 pt-3 text-[#3B2518]">
      <main className="mx-auto max-w-2xl px-4">
        {/* Clean Minimal Header */}
        <header className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              aria-label="العودة"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#DFD1BC] bg-[#F4ECDF] text-[#3B2518] transition hover:bg-[#EBDFCB] active:scale-95"
            >
              <ArrowRight className="size-4" />
            </Link>
            <div>
              <h1 className="font-display text-lg font-black leading-tight text-[#3B2518]">
                نير باس
              </h1>
              <p className="text-[11.5px] font-semibold text-[#755B4A]">
                اليوم {snapshot.seasonDayNumber}/{NIR_PASS_SEASON_DAYS} · {snapshot.claimedCount}/
                {NIR_PASS_TOTAL_TIERS}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#4A3222]">
            <span className="rounded-lg bg-[#F1E7D7] px-2 py-1 tabular-nums">
              Lv {levelProgress.level}
            </span>
            <span className="flex items-center gap-1 rounded-lg bg-[#F1E7D7] px-2 py-1 tabular-nums">
              <img src={GEM_IMG} alt="جواهر" className="size-4 object-contain" />
              {keysState.gems}
            </span>
            <span className="flex items-center gap-1 rounded-lg bg-[#F1E7D7] px-2 py-1 tabular-nums">
              <img src={REWARD_ASSETS.keyNormal} alt="مفاتيح" className="size-4 object-contain" />
              {keysState.keys}/{MAX_KEYS}
            </span>
            <span className="flex items-center gap-1 rounded-lg bg-[#F5E7C8] px-2 py-1 tabular-nums text-[#7C5314]">
              <img src={REWARD_ASSETS.keyGolden} alt="مفاتيح ذهبية" className="size-4 object-contain" />
              {keysState.goldenKeys}
            </span>
          </div>
        </header>

        {/* Slim Overall Season Progress */}
        <section className="mb-3 rounded-2xl border border-[#E5D7C2] bg-[#FCF8EF] px-4 py-3">
          <div className="mb-1.5 flex items-center justify-between text-[12px]">
            <span className="font-bold text-[#3B2518]">
              {snapshot.seasonRank.titleAr}
            </span>
            <span className="font-bold tabular-nums text-[#755B4A]">
              {snapshot.passPoints.toLocaleString("en-US")} /{" "}
              {snapshot.maxPassPoints.toLocaleString("en-US")} ن
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#E9DEC9]">
            <div
              className="h-full rounded-full bg-[#C9944A] transition-all duration-500"
              style={{ width: `${snapshot.overallProgressPct}%` }}
            />
          </div>
        </section>

        {/* Compact Developer Controls (Single Clean Row) */}
        {isPrimaryDev && (
          <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#E3D3BA] bg-[#F4ECDF] p-2">
            <button
              type="button"
              onClick={handleClaimAllTiers}
              className="rounded-xl bg-[#3B2518] px-2.5 py-1.5 text-[11px] font-bold text-[#FAF6EE] transition hover:bg-[#523422]"
            >
              استلام الكل ({nonChoiceClaimableCount})
            </button>
            <button
              type="button"
              onClick={() => {
                developerGrantPassPoints(600);
                toast.success("أُضيفت +600 نقطة للمعاينة.");
              }}
              className="rounded-xl border border-[#D4BFA2] bg-[#FCF8EF] px-2.5 py-1.5 text-[11px] font-bold text-[#4A2D18] transition hover:bg-[#EFE4D0]"
            >
              +600 ن
            </button>
            <button
              type="button"
              onClick={() => {
                developerResetPassProgress();
                setPickedOptionByTier({});
                toast.success("تم تصفير التقدم التجريبي.");
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#D4BFA2] bg-[#FCF8EF] px-2.5 py-1.5 text-[11px] font-bold text-[#6E5340] transition hover:bg-[#EFE4D0]"
            >
              <RotateCcw className="size-3" />
              تصفير
            </button>
            <button
              type="button"
              disabled={togglingPublish}
              onClick={handleTogglePublish}
              className={cn(
                "ms-auto inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition",
                publishedForAll
                  ? "border-[#6C8C6E] bg-[#E8F1E8] text-[#2F5232]"
                  : "border-[#C9A27C] bg-[#FBF2DC] text-[#6B4A1B]",
              )}
            >
              {publishedForAll ? (
                <>
                  <Unlock className="size-3" />
                  منشور للجميع
                </>
              ) : (
                <>
                  <Lock className="size-3" />
                  للمطور فقط
                </>
              )}
            </button>
          </div>
        )}

        {/* Simple 2-Tab Switcher */}
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl border border-[#E3D5BF] bg-[#F2E9DA] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("track")}
            className={cn(
              "rounded-xl py-2 text-[13px] font-black transition",
              activeTab === "track"
                ? "bg-[#3B2518] text-[#FAF6EE] shadow-sm"
                : "text-[#6D523E] hover:text-[#3B2518]",
            )}
          >
            الجوائز
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("missions")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[13px] font-black transition",
              activeTab === "missions"
                ? "bg-[#3B2518] text-[#FAF6EE] shadow-sm"
                : "text-[#6D523E] hover:text-[#3B2518]",
            )}
          >
            المهام
            {snapshot.claimableMissionsCount > 0 && (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#C9944A] text-[10.5px] font-black text-white">
                {snapshot.claimableMissionsCount}
              </span>
            )}
          </button>
        </div>

        {/* ================================================================= */}
        {/* TAB 1: REWARDS                                                    */}
        {/* ================================================================= */}
        {activeTab === "track" && (
          <div className="space-y-4">
            {/* Milestone Jump Buttons */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {MILESTONE_JUMPS.map((num) => {
                  const isActive = selectedTierNum === num;
                  const isChoiceTier = num === 5 || num === 15 || num === 30;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setSelectedTierNum(num)}
                      className={cn(
                        "rounded-xl border px-3 py-1 text-[12px] font-black transition tabular-nums",
                        isActive
                          ? "border-[#3B2518] bg-[#3B2518] text-[#FAF6EE]"
                          : isChoiceTier
                            ? "border-[#C9944A]/75 bg-[#FBF2DC] text-[#7A5114] hover:bg-[#F5E5BF]"
                            : "border-[#DFD1BC] bg-[#FCF8EF] text-[#6B5342] hover:bg-[#F4ECDF]",
                      )}
                    >
                      {num}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setSelectedTierNum(Math.max(1, snapshot.currentTier || 1))}
                  className="rounded-xl border border-[#DFD1BC] bg-[#F4ECDF] px-2.5 py-1 text-[11.5px] font-bold text-[#4A2D18] hover:bg-[#EBDFCB]"
                >
                  الحالية
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollRail("prev")}
                  aria-label="السابق"
                  className="grid size-7 place-items-center rounded-lg border border-[#DFD1BC] bg-[#FCF8EF] text-[#5C4332]"
                >
                  <ChevronRight className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRail("next")}
                  aria-label="التالي"
                  className="grid size-7 place-items-center rounded-lg border border-[#DFD1BC] bg-[#FCF8EF] text-[#5C4332]"
                >
                  <ChevronLeft className="size-4" />
                </button>
              </div>
            </div>

            {/* Clean Horizontal Reward Rail */}
            <div
              ref={railRef}
              className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2 pt-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {snapshot.tiers.map((tier) => {
                const isSelected = tier.tier === selectedTierNum;
                const isChoice = Boolean(tier.reward.choiceOptions?.length);
                return (
                  <button
                    key={tier.tier}
                    ref={(el) => {
                      tierBtnRefs.current[tier.tier] = el;
                    }}
                    type="button"
                    onClick={() => setSelectedTierNum(tier.tier)}
                    className={cn(
                      "relative flex w-[76px] shrink-0 snap-center flex-col items-center gap-1.5 rounded-2xl border px-1.5 py-2.5 text-center transition",
                      isSelected
                        ? "border-[#3B2518] bg-[#F4ECDF] shadow-sm"
                        : isChoice
                          ? "border-[#C9944A] bg-[#FCF5E4]"
                          : tier.claimed
                            ? "border-[#DFD1BC] bg-[#EFE7D8]/75 opacity-75"
                            : tier.claimable
                              ? "border-[#C9944A]/80 bg-[#FCF8EF]"
                              : "border-[#E5D7C2] bg-[#FCF8EF]",
                    )}
                  >
                    <span
                      className={cn(
                        "text-[10.5px] font-black tabular-nums",
                        isSelected
                          ? "text-[#3B2518]"
                          : isChoice
                            ? "text-[#9A6818]"
                            : "text-[#8A735F]",
                      )}
                    >
                      {tier.tier}
                    </span>

                    <div
                      className={cn(
                        "grid size-11 place-items-center rounded-xl",
                        isChoice
                          ? "border border-[#C9944A]/70 bg-[#FDF6E3]"
                          : tier.claimed
                            ? "opacity-55"
                            : "",
                      )}
                    >
                      {tier.claimed ? (
                        <Check className="size-5 text-[#5E4635]" />
                      ) : (
                        getRewardBadgeIcon(tier, "size-10")
                      )}
                    </div>

                    <span className="line-clamp-1 text-[10px] font-bold text-[#4A3222]">
                      {getRailShortValue(tier)}
                    </span>

                    {isChoice && !tier.claimed && (
                      <span className="text-[9px] font-black text-[#A66F1B]">اختيار</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Spacious Selected Reward Card */}
            {selectedTier && (
              <section className="rounded-3xl border border-[#E2D2BA] bg-[#FCF8EF] p-5">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={cn(
                        "grid size-16 shrink-0 place-items-center rounded-2xl border",
                        hasChoices
                          ? "border-[#C9944A] bg-[#FBF2DC]"
                          : "border-[#E6D9C5] bg-[#F4ECDF]/70",
                      )}
                    >
                      {getRewardBadgeIcon(selectedTier, "size-14")}
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-[#9E6E46]">
                        مستوى {selectedTier.tier} · {selectedTier.requiredPoints.toLocaleString("en-US")} ن
                      </p>
                      <h2 className="font-display text-lg font-black text-[#3B2518]">
                        {selectedTier.titleAr}
                      </h2>
                      <p className="text-[12px] font-semibold text-[#755B4A]">
                        {selectedTier.subtitleAr}
                      </p>
                    </div>
                  </div>

                  {selectedTier.claimed && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#EAE0CF] px-2.5 py-1 text-[11px] font-bold text-[#5C4332]">
                      <Check className="size-3.5" />
                      مُستلمة
                    </span>
                  )}
                </div>

                {/* Live Side-by-Side Choice Preview Cards (Tiers 5, 15, 30) */}
                {hasChoices && (
                  <div className="mb-4 space-y-2.5">
                    <p className="text-[12px] font-bold text-[#6E5340]">
                      {selectedTier.claimed
                        ? `تم اختيار: ${activeChoiceOption?.labelAr ?? ""}`
                        : "اختر جائزة واحدة فقط من الاثنتين:"}
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {choiceOptions.map((opt) => {
                        const isPicked = activeChoiceId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={selectedTier.claimed}
                            onClick={() =>
                              setPickedOptionByTier((prev) => ({
                                ...prev,
                                [selectedTier.tier]: opt.id,
                              }))
                            }
                            className={cn(
                              "relative flex flex-col items-center rounded-2xl border-2 p-3 text-center transition",
                              isPicked
                                ? "border-[#3B2518] bg-[#F5ECDC]"
                                : "border-[#E3D5BF] bg-[#FAF6EE] hover:border-[#C9A27C]",
                              selectedTier.claimed && !isPicked && "opacity-45",
                            )}
                          >
                            {isPicked && (
                              <span className="absolute left-2 top-2 grid size-5 place-items-center rounded-full bg-[#3B2518] text-[#FAF6EE]">
                                <Check className="size-3" />
                              </span>
                            )}
                            <div className="mb-1.5">
                              <NiRobot
                                character={opt.character}
                                mood="happy"
                                size={72}
                                appearanceOverride={opt.previewPatch}
                              />
                            </div>
                            <span className="text-[12px] font-black text-[#3B2518]">
                              {opt.shortLabelAr}
                            </span>
                            <span className="mt-0.5 text-[10.5px] font-semibold text-[#755B4A]">
                              {opt.character === "na" ? "لـ نا" : "لـ ني"}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Quiet Extras Line */}
                    {((selectedTier.reward.goldenKeys ?? 0) > 0 ||
                      (selectedTier.reward.xp ?? 0) > 0) && (
                      <p className="text-center text-[11.5px] font-bold text-[#9E6E46]">
                        {[
                          (selectedTier.reward.goldenKeys ?? 0) > 0
                            ? `+${selectedTier.reward.goldenKeys} مفتاح ذهبي`
                            : null,
                          (selectedTier.reward.xp ?? 0) > 0
                            ? `+${selectedTier.reward.xp} XP`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                )}

                {/* Progress when locked */}
                {!selectedTier.unlocked && (
                  <div className="mb-3">
                    <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#755B4A]">
                      <span>التقدّم</span>
                      <span className="tabular-nums">
                        متبقٍ {selectedTier.pointsRemaining.toLocaleString("en-US")} ن
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#E9DEC9]">
                      <div
                        className="h-full rounded-full bg-[#8C6138]"
                        style={{ width: `${selectedTier.progressPct}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Single Clear CTA */}
                {selectedTier.claimable ? (
                  <button
                    type="button"
                    onClick={() => handleClaimTier(selectedTier)}
                    className="w-full rounded-2xl bg-[#3B2518] py-3 text-[13.5px] font-black text-[#FAF6EE] transition hover:bg-[#523422] active:scale-[0.99]"
                  >
                    {hasChoices
                      ? `اختيار واستلام: ${activeChoiceOption?.shortLabelAr ?? ""}`
                      : "استلام الجائزة"}
                  </button>
                ) : selectedTier.claimed ? (
                  <div className="rounded-2xl bg-[#EFE6D6] py-2.5 text-center text-[12.5px] font-bold text-[#6E5340]">
                    تم الاستلام
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab("missions")}
                    className="w-full rounded-2xl border border-[#D4BFA2] bg-[#F4ECDF] py-2.5 text-[13px] font-bold text-[#3B2518] transition hover:bg-[#EBDDC6]"
                  >
                    أنجز المهام لفتحها
                  </button>
                )}
              </section>
            )}

            {/* Compact 3-Row Daily Missions Preview */}
            <section className="rounded-3xl border border-[#E2D2BA] bg-[#FCF8EF] px-4 py-3.5">
              <div className="mb-1 flex items-center justify-between">
                <h3 className="text-[13.5px] font-black text-[#3B2518]">
                  مهام اليوم ({snapshot.dailyCombo.completedCount}/{snapshot.dailyCombo.totalDaily})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab("missions")}
                  className="text-[12px] font-bold text-[#9E6E46] hover:text-[#3B2518]"
                >
                  كل المهام ←
                </button>
              </div>
              <div className="divide-y divide-[#EBE0CF]">
                {snapshot.dailyMissions.map((m) => (
                  <MissionRow
                    key={m.key}
                    mission={m}
                    compact
                    onClaim={handleClaimMission}
                    boostCharges={snapshot.boostCharges}
                    goldBoostCharges={snapshot.goldBoostCharges}
                  />
                ))}
              </div>
            </section>

            {/* Legend Vault (shown cleanly only when Tier 30 reached) */}
            {snapshot.legendVault.maxTierReached && (
              <section className="flex items-center justify-between gap-3 rounded-2xl border border-[#C9944A]/70 bg-[#FBF2DC] px-4 py-3">
                <div>
                  <p className="text-[13px] font-black text-[#5C3A0B]">صندوق الأساطير</p>
                  <p className="text-[11px] font-semibold text-[#8A6126]">
                    كل {POST_30_VAULT_STEP_POINTS} ن · {snapshot.legendVault.extraPointsIntoNext}/
                    {POST_30_VAULT_STEP_POINTS}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={snapshot.legendVault.availableCount <= 0}
                  onClick={handleClaimVault}
                  className={cn(
                    "rounded-xl px-3.5 py-2 text-[12px] font-black transition",
                    snapshot.legendVault.availableCount > 0
                      ? "bg-[#3B2518] text-[#FAF6EE]"
                      : "bg-[#E9DBBC] text-[#8D7350]",
                  )}
                >
                  {snapshot.legendVault.availableCount > 0
                    ? `فتح (${snapshot.legendVault.availableCount})`
                    : "قريباً"}
                </button>
              </section>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: MISSIONS (Calm, Spacious, Crisp Vertical Checklist)        */}
        {/* ================================================================= */}
        {activeTab === "missions" && (
          <div className="space-y-4">
            {/* Compact Summary + Claim All */}
            <section className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2D2BA] bg-[#FCF8EF] px-4 py-3">
              <div>
                <p className="text-[13.5px] font-black text-[#3B2518]">
                  اليوم: {snapshot.dailyCombo.completedCount}/{snapshot.dailyCombo.totalDaily} مكتملة
                </p>
                <p className="text-[11.5px] font-semibold text-[#755B4A]">
                  {snapshot.claimableMissionsCount > 0
                    ? `${snapshot.claimableMissionsCount} جاهزة للاستلام (+${snapshot.claimableMissionsPoints} ن)`
                    : "أكمل أي مهمة لرفع مستواك"}
                </p>
              </div>
              {snapshot.claimableMissionsCount > 0 && (
                <button
                  type="button"
                  onClick={handleClaimAllMissions}
                  className="shrink-0 rounded-xl bg-[#3B2518] px-3.5 py-2 text-[12px] font-black text-[#FAF6EE] transition hover:bg-[#523422] active:scale-95"
                >
                  استلام الكل
                </button>
              )}
            </section>

            {/* Chinese Cards Bar (Real Artwork) */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={snapshot.rerollCharges <= 0}
                onClick={handleRedeemGreenCard}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-2xl border px-2 py-2.5 text-center transition",
                  snapshot.rerollCharges > 0
                    ? "border-[#7EA886] bg-[#EDF5EE] text-[#2F5232] hover:bg-[#E1EDE1]"
                    : "border-[#E3D6C3] bg-[#F7F1E6] text-[#8E7A68]",
                )}
              >
                <img
                  src={REWARD_ASSETS.cardGreen}
                  alt="بطاقة خضراء"
                  className={cn("h-11 w-auto object-contain", snapshot.rerollCharges <= 0 && "opacity-60")}
                />
                <span className="text-[14px] font-black tabular-nums leading-none">
                  {snapshot.rerollCharges}
                </span>
                <span className="text-[10px] font-bold">خضراء (+{GREEN_CARD_BURST_POINTS}ن)</span>
              </button>

              <div className="flex flex-col items-center gap-1 rounded-2xl border border-[#DFB0B0] bg-[#FDF1F1] px-2 py-2.5 text-center text-[#8B1E1E]">
                <img
                  src={REWARD_ASSETS.cardRed}
                  alt="بطاقة حمراء"
                  className={cn("h-11 w-auto object-contain", snapshot.boostCharges <= 0 && "opacity-60")}
                />
                <span className="text-[14px] font-black tabular-nums leading-none">
                  {snapshot.boostCharges}
                </span>
                <span className="text-[10px] font-bold">حمراء (×{BOOST_MULTIPLIER})</span>
              </div>

              <div className="flex flex-col items-center gap-1 rounded-2xl border border-[#D4A95B] bg-[#FBF2DC] px-2 py-2.5 text-center text-[#5C3A0B]">
                <img
                  src={REWARD_ASSETS.cardGold}
                  alt="بطاقة ذهبية"
                  className={cn("h-11 w-auto object-contain", snapshot.goldBoostCharges <= 0 && "opacity-60")}
                />
                <span className="text-[14px] font-black tabular-nums leading-none">
                  {snapshot.goldBoostCharges}
                </span>
                <span className="text-[10px] font-bold">ذهبية (×{GOLD_BOOST_MULTIPLIER})</span>
              </div>
            </div>

            {/* Daily Missions Section */}
            <section className="rounded-3xl border border-[#E2D2BA] bg-[#FCF8EF] px-4 py-4">
              <h2 className="mb-1 text-[14px] font-black text-[#3B2518]">المهام اليومية</h2>
              <div className="divide-y divide-[#EBE0CF]">
                {snapshot.dailyMissions.map((m) => (
                  <MissionRow
                    key={m.key}
                    mission={m}
                    onClaim={handleClaimMission}
                    onReroll={handleReroll}
                    boostCharges={snapshot.boostCharges}
                    goldBoostCharges={snapshot.goldBoostCharges}
                  />
                ))}
              </div>

              {/* Clean Single-Row Daily Triple Bonus */}
              <div className="mt-2 flex items-center justify-between gap-3 border-t border-[#E3D5BF] pt-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-[#C9944A]" />
                  <span className="text-[13px] font-black text-[#3B2518]">بونص الثلاثي</span>
                  <span className="text-[11.5px] font-bold text-[#9E6E46]">
                    +{DAILY_COMBO_BONUS_POINTS} ن
                  </span>
                </div>
                {snapshot.dailyCombo.claimed ? (
                  <span className="text-[11.5px] font-bold text-[#8A7563]">تم</span>
                ) : snapshot.dailyCombo.claimable ? (
                  <button
                    type="button"
                    onClick={handleClaimDailyCombo}
                    className="rounded-xl bg-[#C9944A] px-3 py-1.5 text-[11.5px] font-black text-white"
                  >
                    استلام
                  </button>
                ) : (
                  <span className="text-[11.5px] font-bold tabular-nums text-[#755B4A]">
                    {snapshot.dailyCombo.completedCount}/{snapshot.dailyCombo.totalDaily}
                  </span>
                )}
              </div>
            </section>

            {/* Active Weekly Waves */}
            {activeWaves.length > 0 && (
              <div className="space-y-3">
                <h2 className="px-1 text-[14px] font-black text-[#3B2518]">المهام الأسبوعية</h2>
                {activeWaves.map((wave) => (
                  <section
                    key={wave.waveIndex}
                    className="rounded-3xl border border-[#E2D2BA] bg-[#FCF8EF] px-4 py-3.5"
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <h3 className="text-[13px] font-black text-[#3B2518]">{wave.titleAr}</h3>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#755B4A]">
                        <Clock className="size-3" />
                        متبقٍ {wave.daysLeft} يوم
                      </span>
                    </div>
                    <div className="divide-y divide-[#EBE0CF]">
                      {wave.missions.map((m) => (
                        <MissionRow
                          key={m.key}
                          mission={m}
                          onClaim={handleClaimMission}
                          boostCharges={snapshot.boostCharges}
                          goldBoostCharges={snapshot.goldBoostCharges}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {/* Quiet Collapsible Upcoming Waves */}
            {upcomingWaves.length > 0 && (
              <section className="rounded-2xl border border-[#E3D6C3] bg-[#F5EFE2]">
                <button
                  type="button"
                  onClick={() => setShowUpcoming((v) => !v)}
                  className="flex w-full items-center justify-between px-4 py-3 text-[12.5px] font-bold text-[#6E5340]"
                >
                  <span>القادمة ({upcomingWaves.length})</span>
                  <ChevronDown
                    className={cn("size-4 transition-transform", showUpcoming && "rotate-180")}
                  />
                </button>
                {showUpcoming && (
                  <div className="space-y-2 border-t border-[#E5D7C2] px-4 py-3">
                    {upcomingWaves.map((wave) => (
                      <div
                        key={wave.waveIndex}
                        className="flex items-center justify-between text-[12px] text-[#755B4A]"
                      >
                        <span className="font-bold">{wave.titleAr}</span>
                        <span>بعد {wave.daysUntilUnlock} يوم</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Quiet Collapsible Expired Waves */}
            {expiredWaves.length > 0 && (
              <section className="rounded-2xl border border-[#E3D6C3] bg-[#F5EFE2]">
                <button
                  type="button"
                  onClick={() => setShowExpired((v) => !v)}
                  className="flex w-full items-center justify-between px-4 py-3 text-[12.5px] font-bold text-[#8A7563]"
                >
                  <span>المنتهية ({expiredWaves.length})</span>
                  <ChevronDown
                    className={cn("size-4 transition-transform", showExpired && "rotate-180")}
                  />
                </button>
                {showExpired && (
                  <div className="space-y-2 border-t border-[#E5D7C2] px-4 py-3">
                    {expiredWaves.map((wave) => (
                      <div
                        key={wave.waveIndex}
                        className="flex items-center justify-between text-[12px] text-[#9A8572]"
                      >
                        <span className="font-bold">{wave.titleAr}</span>
                        <span>انتهت</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>

      {/* Clean Mystery Chest Result Modal */}
      {lootModal && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#2A1A10]/55 p-4 backdrop-blur-sm"
          onClick={() => setLootModal(null)}
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-3xl border border-[#D8C2A2] bg-[#FCF8EF] p-5 text-center shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[12px] font-bold text-[#9E6E46]">مكافأة الصندوق</span>
              <button
                type="button"
                onClick={() => setLootModal(null)}
                className="grid size-8 place-items-center rounded-xl bg-[#F2E9DA] text-[#4A2D18]"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="mx-auto mb-2 flex h-24 w-24 items-center justify-center">
              <img
                src={getChestAsset(lootModal.chestTier)}
                alt={lootModal.headlineAr}
                className="h-24 w-24 object-contain drop-shadow-md"
              />
            </div>
            <h3 className="font-display text-lg font-black text-[#3B2518]">
              {lootModal.headlineAr}
            </h3>
            <div className="my-4 flex flex-col items-center gap-2 rounded-2xl border border-[#E5D5BC] bg-[#F5ECDC] p-3">
              <img
                src={
                  lootModal.primaryKind === "gems"
                    ? GEM_IMG
                    : lootModal.primaryKind === "golden_keys"
                      ? REWARD_ASSETS.keyGolden
                      : lootModal.primaryKind === "normal_keys"
                        ? REWARD_ASSETS.keyNormal
                        : REWARD_ASSETS.xpBadge
                }
                alt="الجائزة"
                className="size-12 object-contain drop-shadow-sm"
              />
              <ul className="space-y-1 text-[14px] font-black text-[#3B2518]">
                {lootModal.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => setLootModal(null)}
              className="w-full rounded-2xl bg-[#3B2518] py-2.5 text-[13px] font-black text-[#FAF6EE]"
            >
              حسناً
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
