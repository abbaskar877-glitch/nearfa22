import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Flame,
  Headphones,
  LoaderCircle,
  MessageSquareText,
  RotateCcw,
  Route,
  Save,
  SlidersHorizontal,
  Sparkles,
  Target,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Goals } from "../components/Goals";
import { useAchievements } from "../lib/achievements";
import { useAuth } from "../lib/auth";
import { sanitizeUserFacingErrorAr } from "../lib/firebase";
import { isDeveloperAdmin } from "../lib/communityStories";
import {
  EVENT_REWARD_OPTIONS,
  formatEventRewardLabel,
  getEventRewardAssetSrc,
  type EventRewardKind,
} from "../lib/eventsStore";
import { useGoals, type GoalTaskKey } from "../lib/goals";
import {
  DAILY_DAY_LABELS_AR,
  DAILY_TASK_KEYS_ORDER,
  DAILY_TASK_LABELS_AR,
  getDefaultDailyMissionsConfig,
  saveDailyMissionsConfig,
  useDailyMissionClaims,
  useDailyMissionsConfig,
  type DailyGoalRewardKey,
  type DailyMilestoneDef,
  type DailyMissionsGlobalConfig,
  type DailyTaskRewardSpec,
} from "../lib/goalsRewards";
import type { ChestLootOutcome } from "../lib/nirPass";
import { usePrefs } from "../lib/prefs";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import { readAndSyncStageKeys, STAGE_KEYS_EVENT } from "../lib/stageKeys";
import { cn } from "../lib/utils";

const MISSION_ICON_MAP: Record<GoalTaskKey, { icon: typeof Route; badge?: string }> = {
  stages: { icon: Route },
  stories: { icon: BookOpen },
  podcasts: { icon: Headphones },
  words: { icon: BookOpen, badge: "ab" },
  sentences: { icon: MessageSquareText },
};

function DailyChestLootModal({
  loot,
  onClose,
}: {
  loot: ChestLootOutcome;
  onClose: () => void;
}) {
  const chestSrc =
    loot.chestTier === "golden"
      ? REWARD_ASSETS.chestGolden
      : loot.chestTier === "epic"
        ? REWARD_ASSETS.chestEpic
        : REWARD_ASSETS.chestStandard;

  const rewardSrc =
    loot.primaryKind === "gems"
      ? getEventRewardAssetSrc("gem")
      : loot.primaryKind === "golden_keys"
        ? REWARD_ASSETS.keyGolden
        : loot.primaryKind === "normal_keys"
          ? REWARD_ASSETS.keyNormal
          : REWARD_ASSETS.xpBadge;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm animate-rise rounded-[26px] border border-[#D8B480]/70 bg-[#FAF6EE] p-5 text-center shadow-2xl"
      >
        <img src={chestSrc} alt="" className="mx-auto size-24 object-contain drop-shadow-md" />
        <h3 className="mt-2 font-display text-lg font-black text-[#3B2518]">{loot.headlineAr}</h3>
        <p className="mt-1 text-xs font-semibold text-[#755B4A]">مبروك! حصلت من الصندوق على:</p>
        <div className="mt-3 flex items-center justify-center gap-2 rounded-2xl border border-[#E3C184] bg-[#FDF1D4] px-4 py-3">
          <img src={rewardSrc} alt="" className="size-7 object-contain" />
          <span className="font-display text-base font-black text-[#3B2518]">
            {loot.items.join(" · ")}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-4 h-10 w-full rounded-full bg-[#4A3222] text-xs font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-95"
        >
          حسناً
        </button>
      </div>
    </div>
  );
}

/**
 * Dedicated Daily Missions & Plan page designed in the warm parchment language:
 * - Developer-configurable task & milestone rewards (uniform or 7-day rotating weekly schedule)
 * - Developer-configurable required XP target across all users
 * - Full support for XP, Keys, Gems, Cards & Mystery Chests + Plan Customizer
 */
export function GoalsPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const goals = useGoals(prefs.active);
  const { summary } = useAchievements(prefs.active);
  const liveDevConfig = useDailyMissionsConfig();
  const claims = useDailyMissionClaims(goals.taskItems);
  const [tab, setTab] = useState<"missions" | "settings" | "dev">(() => {
    const q = searchParams.get("tab");
    if (q === "settings") return "settings";
    if (q === "dev") return "dev";
    return "missions";
  });
  const [wallet, setWallet] = useState(() => readAndSyncStageKeys());
  const [chestLoot, setChestLoot] = useState<ChestLootOutcome | null>(null);

  // Developer Editor Draft State
  const [draft, setDraft] = useState<DailyMissionsGlobalConfig>(() => liveDevConfig);
  const [selectedDayNum, setSelectedDayNum] = useState<number>(() => claims.todaySpec.dayNumber);
  const [savingDev, setSavingDev] = useState(false);

  useEffect(() => {
    setDraft(liveDevConfig);
  }, [liveDevConfig]);

  useEffect(() => {
    const sync = () => setWallet(readAndSyncStageKeys());
    window.addEventListener(STAGE_KEYS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STAGE_KEYS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const overallPct = Math.max(0, Math.min(100, goals.overallPct));
  const completedCount = claims.completedCount;
  const activeMilestones = claims.todaySpec.milestones;
  const maxMilestoneTarget =
    activeMilestones[activeMilestones.length - 1]?.tasksRequired ?? 3;
  const trackPct = Math.min(100, Math.round((completedCount / Math.max(1, maxMilestoneTarget)) * 100));

  // Helpers for Developer Editor mutations
  const isWeeklyDraft = draft.scheduleMode === "weekly_7_days";
  const activeDayPlan =
    draft.weeklyDays[selectedDayNum - 1] ?? draft.weeklyDays[0];
  const editedTaskRewards = isWeeklyDraft
    ? activeDayPlan.taskRewards
    : draft.uniformTaskRewards;
  const editedMilestones = isWeeklyDraft
    ? activeDayPlan.milestones
    : draft.uniformMilestones;

  const updateEditedTaskReward = (
    taskKey: DailyGoalRewardKey,
    patch: Partial<DailyTaskRewardSpec>,
  ) => {
    setDraft((prev) => {
      if (prev.scheduleMode === "weekly_7_days") {
        return {
          ...prev,
          weeklyDays: prev.weeklyDays.map((d) => {
            if (d.dayNumber !== selectedDayNum) return d;
            const curr = d.taskRewards[taskKey];
            const nextSpec: DailyTaskRewardSpec = { ...curr, ...patch };
            if (nextSpec.bonusKind === "none") nextSpec.bonusAmount = 0;
            else if (nextSpec.bonusAmount <= 0) nextSpec.bonusAmount = 1;
            return {
              ...d,
              taskRewards: { ...d.taskRewards, [taskKey]: nextSpec },
            };
          }),
        };
      }
      const curr = prev.uniformTaskRewards[taskKey];
      const nextSpec: DailyTaskRewardSpec = { ...curr, ...patch };
      if (nextSpec.bonusKind === "none") nextSpec.bonusAmount = 0;
      else if (nextSpec.bonusAmount <= 0) nextSpec.bonusAmount = 1;
      return {
        ...prev,
        uniformTaskRewards: { ...prev.uniformTaskRewards, [taskKey]: nextSpec },
      };
    });
  };

  const updateEditedMilestone = (
    index: number,
    patch: Partial<DailyMilestoneDef>,
  ) => {
    setDraft((prev) => {
      const applyList = (list: DailyMilestoneDef[]) =>
        list.map((m, idx) => {
          if (idx !== index) return m;
          const nextMs: DailyMilestoneDef = { ...m, ...patch };
          if (nextMs.bonusKind === "none") nextMs.bonusAmount = 0;
          else if (nextMs.bonusAmount <= 0) nextMs.bonusAmount = 1;
          return nextMs;
        });

      if (prev.scheduleMode === "weekly_7_days") {
        return {
          ...prev,
          weeklyDays: prev.weeklyDays.map((d) =>
            d.dayNumber === selectedDayNum
              ? { ...d, milestones: applyList(d.milestones) }
              : d,
          ),
        };
      }
      return {
        ...prev,
        uniformMilestones: applyList(prev.uniformMilestones),
      };
    });
  };

  const copySelectedDayToAllDays = () => {
    setDraft((prev) => {
      const src =
        prev.weeklyDays.find((d) => d.dayNumber === selectedDayNum) ?? prev.weeklyDays[0];
      return {
        ...prev,
        weeklyDays: prev.weeklyDays.map((d) => ({
          ...d,
          requiredXpOverride: src.requiredXpOverride,
          taskRewards: {
            stages: { ...src.taskRewards.stages },
            stories: { ...src.taskRewards.stories },
            podcasts: { ...src.taskRewards.podcasts },
            words: { ...src.taskRewards.words },
            sentences: { ...src.taskRewards.sentences },
          },
          milestones: src.milestones.map((m) => ({ ...m })),
        })),
      };
    });
    toast.success("تم نسخ جوائز اليوم إلى باقي أيام الأسبوع");
  };

  const handleSaveDevConfig = async () => {
    setSavingDev(true);
    try {
      const res = await saveDailyMissionsConfig(user, draft);
      setDraft(res.config);
      if (res.source === "cloud") {
        toast.success("تم حفظ ونشر جوائز المهام اليومية وXP المطلوب لجميع المستخدمين!");
      } else {
        toast.warning(res.errorMessage || "تم الحفظ محلياً فقط.");
      }
    } catch (err) {
      toast.error(sanitizeUserFacingErrorAr(err, "تعذّر حفظ الإعدادات."));
    } finally {
      setSavingDev(false);
    }
  };

  const handleResetDevConfig = async () => {
    const def = getDefaultDailyMissionsConfig();
    setDraft(def);
    setSavingDev(true);
    try {
      await saveDailyMissionsConfig(user, def);
      toast.success("تمت استعادة الإعدادات الافتراضية");
    } catch (err) {
      toast.error(sanitizeUserFacingErrorAr(err, "تعذّر الاستعادة."));
    } finally {
      setSavingDev(false);
    }
  };

  return (
    <main className="keep-cream-ink mx-auto min-h-screen max-w-2xl bg-[#FAF6EE] px-4 pb-28 pt-4 text-[#3B2518] sm:px-5">
      {/* Compact Header with real reward pills */}
      <header className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            to="/"
            aria-label="رجوع"
            className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#C9A27C]/55 bg-[#F7F1E3] text-[#3B2518] transition hover:border-[#4A3222] active:scale-95"
          >
            <ArrowRight className="size-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate font-display text-[15px] font-black leading-tight text-[#3B2518]">
              {isAr ? "مهام اليوم والخطة" : "Daily Missions"}
            </h1>
            <p className="truncate text-[10px] font-semibold text-[#755B4A]">
              {claims.todaySpec.isWeeklySchedule
                ? `جدول الأسبوع · ${claims.todaySpec.dayLabelAr}`
                : isAr
                  ? "أنجز مهامك واجمع مكافآتك اليومية"
                  : "Complete tasks & claim rewards"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex h-7 items-center gap-1 rounded-full border border-[#C9A27C]/55 bg-[#F7F1E3] px-2 text-[10px] font-extrabold text-[#4A3222] tabular-nums">
            <img src={REWARD_ASSETS.keyNormal} alt="" className="size-3.5 object-contain" />
            {wallet.keys}
          </span>
          <span className="inline-flex h-7 items-center gap-1 rounded-full border border-[#C9A27C]/55 bg-[#F7F1E3] px-2 text-[10px] font-extrabold text-[#4A3222] tabular-nums">
            <img src={REWARD_ASSETS.cardGreen} alt="" className="size-3.5 object-contain" />
            {wallet.vouchers ?? 0}
          </span>
        </div>
      </header>

      {/* Curved Warm Espresso & Bronze Hero Summary Banner */}
      <section className="relative mb-4 overflow-hidden rounded-[22px] border border-[#C99B63]/45 bg-gradient-to-br from-[#3B2416] via-[#543420] to-[#7A4B26] px-4 py-4 text-[#FAF6EE] shadow-[0_14px_30px_-18px_rgba(59,37,24,0.65)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -start-10 size-36 rounded-full bg-[#F3C37A]/15 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -end-8 size-40 rounded-full bg-[#D99B4E]/15 blur-2xl"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                dir="ltr"
                className="inline-flex items-center rounded-full bg-[#F3C37A]/20 px-2 py-[2px] font-mono text-[9.5px] font-extrabold text-[#F3C37A]"
              >
                {goals.config.levelCode}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-[2px] text-[9.5px] font-bold text-[#FAF6EE]/90 tabular-nums">
                <Flame className="size-3 text-[#F3C37A]" />
                {isAr ? `${summary.streakDays} يوم` : `${summary.streakDays}d`}
              </span>
              {claims.todaySpec.isWeeklySchedule && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-[2px] text-[9.5px] font-bold text-[#FCEBD0]">
                  <CalendarDays className="size-2.5" />
                  {claims.todaySpec.dayLabelAr}
                </span>
              )}
              {claims.hasClaimable && (
                <span className="events-shimmer inline-flex items-center gap-1 rounded-full bg-[#F3C37A] px-2 py-[2px] text-[9.5px] font-black text-[#3B2518] tabular-nums">
                  <Sparkles className="relative z-10 size-2.5" />
                  <span className="relative z-10">
                    {claims.claimableTotalXp > 0
                      ? `+${claims.claimableTotalXp} XP`
                      : `${claims.claimableTasks.length + claims.claimableMilestones.length} مكافأة`}
                  </span>
                </span>
              )}
            </div>

            <h2 className="mt-1.5 font-display text-[17px] font-black leading-tight text-[#FFF8EC]">
              {isAr
                ? `أنجزت ${completedCount} من ${goals.totalTasksCount} مهمات اليوم`
                : `${completedCount} of ${goals.totalTasksCount} completed today`}
            </h2>
            <p className="mt-0.5 text-[10.5px] font-medium text-[#F1DFC7]/85">
              {goals.hasDevXpOverride
                ? `هدف XP اليومي: ${goals.activeXpTarget} XP (محدّد للجميع)`
                : goals.activePlan
                  ? goals.activePlan.titleAr
                  : isAr
                    ? "خطة الدراسة المخصّصة"
                    : "Custom daily plan"}
            </p>
          </div>

          <img
            src={REWARD_ASSETS.xpBadge}
            alt=""
            className="size-12 shrink-0 object-contain drop-shadow-md"
          />
        </div>

        {/* Hero XP Progress Bar */}
        <div className="relative z-10 mt-3">
          <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-[#F3DFC2] tabular-nums">
            <span>{isAr ? "تقدّم اليوم" : "Today's progress"}</span>
            <span dir="ltr">
              {goals.activeXp} / {goals.activeXpTarget} XP · {overallPct}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-black/30 ring-1 ring-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-l from-[#FFE2A8] via-[#E8B67A] to-[#C28640] transition-all duration-700"
              style={{ width: `${Math.max(overallPct > 0 ? 6 : 3, overallPct)}%` }}
            />
          </div>
        </div>
      </section>

      {/* Switcher: 2 tabs for normal users | 3 tabs when developer */}
      <div
        className={cn(
          "mb-4 grid gap-1 rounded-2xl border border-[#C9A27C]/45 bg-[#EAE0CE] p-1",
          isDev ? "grid-cols-3" : "grid-cols-2",
        )}
      >
        <button
          type="button"
          onClick={() => setTab("missions")}
          className={cn(
            "inline-flex h-9 items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-extrabold transition whitespace-nowrap",
            tab === "missions"
              ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs"
              : "text-[#6E5442] hover:bg-[#FAF6EE]/50",
          )}
        >
          <Target className="size-3.5 shrink-0" />
          <span className="truncate">{isAr ? "المهام والمكافآت" : "Missions"}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("settings")}
          className={cn(
            "inline-flex h-9 items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-extrabold transition whitespace-nowrap",
            tab === "settings"
              ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs"
              : "text-[#6E5442] hover:bg-[#FAF6EE]/50",
          )}
        >
          <SlidersHorizontal className="size-3.5 shrink-0" />
          <span className="truncate">{isAr ? "تخصيص الخطة" : "Plan"}</span>
        </button>
        {isDev && (
          <button
            type="button"
            onClick={() => setTab("dev")}
            className={cn(
              "inline-flex h-9 items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-extrabold transition whitespace-nowrap",
              tab === "dev"
                ? "bg-[#8D4325] text-[#FFF8EC] shadow-xs"
                : "text-[#6E2F1A] hover:bg-[#FAF6EE]/60",
            )}
          >
            <Crown className="size-3.5 shrink-0" />
            <span className="truncate">إدارة الجوائز</span>
          </button>
        )}
      </div>

      {tab === "missions" ? (
        <div className="space-y-4">
          {/* Daily Missions List */}
          <section className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h3 className="font-display text-[13px] font-black text-[#3B2518]">
                {isAr ? "مهام اليوم" : "Today's Tasks"}
              </h3>
              <span className="text-[10.5px] font-bold text-[#755B4A] tabular-nums">
                {completedCount}/{goals.totalTasksCount}
              </span>
            </div>

            <div className="space-y-2">
              {goals.taskItems.map((task) => {
                const meta = MISSION_ICON_MAP[task.key] ?? { icon: Route };
                const Icon = meta.icon;
                const spec = claims.todaySpec.taskRewards[task.key];
                const totalTaskXp =
                  (spec?.xp ?? 0) + (spec?.bonusKind === "xp" ? spec.bonusAmount : 0);
                const hasBonus =
                  spec && spec.bonusKind !== "none" && spec.bonusKind !== "xp" && spec.bonusAmount > 0;
                const bonusLabel = hasBonus
                  ? formatEventRewardLabel({ kind: spec.bonusKind, amount: spec.bonusAmount })
                  : "";
                const claimed = claims.claimedTaskKeys.includes(task.key);

                return (
                  <div
                    key={task.key}
                    className={cn(
                      "flex items-center gap-2.5 rounded-[16px] border p-2.5 transition",
                      claimed
                        ? "border-[#3E7B58]/35 bg-[#EDF4EE]"
                        : task.done
                          ? "border-[#D8A559]/75 bg-[#FDF5E2] shadow-[0_6px_16px_-12px_rgba(184,114,32,0.45)]"
                          : "border-[#C9A27C]/45 bg-[#F7F1E3]",
                    )}
                  >
                    <div
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-[11px] border",
                        task.done
                          ? "border-[#3E7B58]/40 bg-[#3E7B58] text-[#FAF6EE]"
                          : "border-[#C9A27C]/45 bg-[#FAF6EE] text-[#4A3222]",
                      )}
                    >
                      {task.done ? (
                        <CheckCircle2 className="size-4.5" strokeWidth={2.2} />
                      ) : meta.badge ? (
                        <span className="border-b border-[#4A3222] pb-[1px] font-display text-[11px] font-extrabold leading-none">
                          {meta.badge}
                        </span>
                      ) : (
                        <Icon className="size-4" strokeWidth={2} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-display text-[12px] font-extrabold leading-tight text-[#3B2518]">
                          {task.target} {task.unitLabel}
                        </p>
                        <div className="flex shrink-0 items-center gap-1">
                          {hasBonus && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE3CC] px-1.5 py-[2px] text-[9px] font-extrabold text-[#6E4212] whitespace-nowrap">
                              <img
                                src={getEventRewardAssetSrc(spec.bonusKind)}
                                alt=""
                                className="size-3 object-contain"
                              />
                              <span>{bonusLabel}</span>
                            </span>
                          )}
                          {totalTaskXp > 0 && (
                            <span
                              dir="ltr"
                              className="inline-flex items-center gap-0.5 rounded-full bg-[#EFE3CC] px-1.5 py-[2px] font-mono text-[9.5px] font-extrabold text-[#6E4212] tabular-nums"
                            >
                              <img src={REWARD_ASSETS.xpBadge} alt="" className="size-3 object-contain" />
                              +{totalTaskXp}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E5D7C0]">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-500",
                              task.done
                                ? "bg-[#3E7B58]"
                                : "bg-gradient-to-l from-[#E8B67A] to-[#A87035]",
                            )}
                            style={{ width: `${Math.max(task.pct > 0 ? 8 : 0, task.pct)}%` }}
                          />
                        </div>
                        <span
                          dir="ltr"
                          className="shrink-0 font-mono text-[9.5px] font-bold text-[#755B4A] tabular-nums"
                        >
                          {task.current}/{task.target}
                        </span>
                      </div>
                    </div>

                    {claimed ? (
                      <span className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-[#3E7B58]/15 px-2.5 text-[10px] font-extrabold text-[#2F6445]">
                        <Check className="size-3" strokeWidth={2.6} />
                        {isAr ? "تم" : "Claimed"}
                      </span>
                    ) : task.done ? (
                      <button
                        type="button"
                        onClick={() => {
                          const res = claims.claimTask(task.key);
                          if (res.chestLoot) {
                            setChestLoot(res.chestLoot);
                          } else if (res.xpGranted > 0 || res.bonusLabelAr) {
                            const parts = [
                              res.xpGranted > 0 ? `+${res.xpGranted} XP` : "",
                              res.bonusLabelAr,
                            ].filter(Boolean);
                            toast.success(`تم استلام ${parts.join(" · ")} بنجاح!`);
                          }
                        }}
                        className="events-shimmer inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-gradient-to-l from-[#C98A32] to-[#9E651B] px-3 text-[10.5px] font-extrabold text-[#FFF8EC] transition active:scale-95"
                      >
                        <span className="relative z-10">{isAr ? "إجمع" : "Claim"}</span>
                      </button>
                    ) : (
                      <Link
                        to={task.href}
                        className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-[#4A3222] px-2.5 text-[10.5px] font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-95 whitespace-nowrap"
                      >
                        <span>{isAr ? "ابدأ" : "Go"}</span>
                        <ArrowLeft className="size-3" strokeWidth={2.3} />
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3-Node Horizontal Daily Reward Track */}
          <section className="rounded-[20px] border border-[#C9A27C]/50 bg-[#F7F1E3] p-3.5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-[13px] font-black text-[#3B2518]">
                {isAr ? "مسار مكافآت اليوم" : "Daily Reward Track"}
              </h3>
              <span className="rounded-full bg-[#EFE3CC] px-2 py-0.5 text-[10px] font-extrabold text-[#5E3B22] tabular-nums">
                {completedCount} / {maxMilestoneTarget}
              </span>
            </div>

            {/* Track Connector Line */}
            <div className="relative mb-3 px-4">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5D7C0]">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#E8B67A] to-[#9E651B] transition-all duration-700"
                  style={{ width: `${Math.max(trackPct > 0 ? 10 : 0, trackPct)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {activeMilestones.map((ms) => {
                const reached = completedCount >= ms.tasksRequired;
                const claimed = claims.claimedMilestoneIds.includes(ms.id);
                const asset =
                  ms.bonusKind !== "none"
                    ? getEventRewardAssetSrc(ms.bonusKind)
                    : REWARD_ASSETS.xpBadge;
                const computedBonusText =
                  ms.bonusKind !== "none" && ms.bonusAmount > 0
                    ? formatEventRewardLabel({ kind: ms.bonusKind, amount: ms.bonusAmount })
                    : "";

                return (
                  <div
                    key={ms.id}
                    className={cn(
                      "flex flex-col items-center rounded-[15px] border px-2 py-2.5 text-center transition",
                      claimed
                        ? "border-[#3E7B58]/35 bg-[#EDF4EE]"
                        : reached
                          ? "border-[#D8A559] bg-[#FDF5E2] shadow-xs"
                          : "border-[#C9A27C]/40 bg-[#FAF6EE]",
                    )}
                  >
                    <span className="mb-1 rounded-full bg-[#EFE3CC] px-1.5 py-[1px] text-[9px] font-extrabold text-[#5E3B22] tabular-nums">
                      {isAr ? `${ms.tasksRequired} مهام` : `${ms.tasksRequired} tasks`}
                    </span>
                    <img
                      src={asset}
                      alt=""
                      className={cn(
                        "size-9 object-contain transition",
                        !reached && "opacity-65 grayscale-[30%]",
                      )}
                    />
                    <p className="mt-1 line-clamp-1 text-[10px] font-extrabold leading-tight text-[#3B2518]">
                      {ms.labelAr || computedBonusText || `+${ms.xp} XP`}
                    </p>
                    <p className="font-mono text-[9px] font-bold text-[#8D5B34] tabular-nums">
                      {ms.xp > 0 ? `+${ms.xp} XP` : computedBonusText}
                    </p>

                    <div className="mt-1.5 w-full">
                      {claimed ? (
                        <span className="inline-flex h-6 w-full items-center justify-center gap-0.5 rounded-full bg-[#3E7B58]/15 text-[9.5px] font-extrabold text-[#2F6445]">
                          <Check className="size-3" />
                          {isAr ? "تم" : "Done"}
                        </span>
                      ) : reached ? (
                        <button
                          type="button"
                          onClick={() => {
                            const res = claims.claimMilestone(ms);
                            if (res.chestLoot) {
                              setChestLoot(res.chestLoot);
                            } else if (res.xp > 0 || res.bonusLabelAr) {
                              const parts = [
                                res.xp > 0 ? `+${res.xp} XP` : "",
                                res.bonusLabelAr,
                              ].filter(Boolean);
                              toast.success(`تم جمع ${parts.join(" · ")}!`);
                            }
                          }}
                          className="events-shimmer inline-flex h-6 w-full items-center justify-center rounded-full bg-[#4A3222] text-[9.5px] font-extrabold text-[#FFF8EC] active:scale-95"
                        >
                          <span className="relative z-10">{isAr ? "إجمع" : "Claim"}</span>
                        </button>
                      ) : (
                        <span className="inline-flex h-6 w-full items-center justify-center rounded-full bg-[#EFE4D0] text-[9px] font-bold text-[#8D715B]">
                          {isAr ? "قريباً" : "Locked"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : tab === "settings" ? (
        <Goals initialMode="settings" />
      ) : isDev ? (
        /* Developer Daily & Weekly Rewards + Required XP Controller */
        <div className="space-y-4">
          <section className="space-y-3 rounded-[20px] border border-[#C99B63]/60 bg-[#F7F1E3] p-4 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 font-display text-[14px] font-black text-[#3B2518]">
                  <Crown className="size-4 text-[#9E651B]" />
                  <span>إعدادات المطوّر · جوائز المهام اليومية</span>
                </h3>
                <p className="mt-0.5 text-[11px] font-semibold text-[#755B4A]">
                  تُطبَّق الجوائز و XP المطلوب على جميع المستخدمين فور الحفظ والنشر.
                </p>
              </div>
            </div>

            {/* Schedule Mode Switcher */}
            <div>
              <label className="mb-1.5 block text-[11px] font-extrabold text-[#4A3222]">
                نظام الجوائز الأسبوعي
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#C9A27C]/45 bg-[#EAE0CE] p-1">
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, scheduleMode: "uniform" }))}
                  className={cn(
                    "h-8 rounded-lg text-[11px] font-extrabold transition",
                    draft.scheduleMode === "uniform"
                      ? "bg-[#4A3222] text-[#FAF6EE]"
                      : "text-[#6E5442] hover:bg-[#FAF6EE]/60",
                  )}
                >
                  متشابهة كل يوم
                </button>
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, scheduleMode: "weekly_7_days" }))}
                  className={cn(
                    "h-8 rounded-lg text-[11px] font-extrabold transition",
                    draft.scheduleMode === "weekly_7_days"
                      ? "bg-[#4A3222] text-[#FAF6EE]"
                      : "text-[#6E5442] hover:bg-[#FAF6EE]/60",
                  )}
                >
                  مختلفة لمدة أسبوع (7 أيام)
                </button>
              </div>
            </div>

            {/* Global Required XP Target for All Users */}
            <div className="rounded-2xl border border-[#C9A27C]/45 bg-[#FAF6EE] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[12px] font-extrabold text-[#3B2518]">
                    XP المطلوب يومياً للجميع
                  </p>
                  <p className="text-[10px] font-medium text-[#755B4A]">
                    حدّد رقم XP موحّد لجميع المتعلّمين أو اتركه حسب خطة كل متعلّم.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      requiredXpOverride: p.requiredXpOverride === null ? 100 : null,
                    }))
                  }
                  className={cn(
                    "h-8 rounded-full border px-3 text-[10.5px] font-extrabold transition",
                    draft.requiredXpOverride !== null
                      ? "border-[#8D4325] bg-[#8D4325] text-[#FFF8EC]"
                      : "border-[#C9A27C]/60 bg-[#EFE4D0] text-[#4A3222]",
                  )}
                >
                  {draft.requiredXpOverride !== null
                    ? "محدّد من المطوّر"
                    : "حسب خطة المتعلّم"}
                </button>
              </div>

              {draft.requiredXpOverride !== null && (
                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="number"
                    min={10}
                    max={5000}
                    step={10}
                    value={draft.requiredXpOverride}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        requiredXpOverride: Math.max(10, Math.min(5000, Number(e.target.value) || 10)),
                      }))
                    }
                    className="h-9 w-28 rounded-xl border border-[#C9A27C] bg-white px-2.5 text-center font-mono text-xs font-extrabold text-[#3B2518]"
                  />
                  <span className="text-[11px] font-bold text-[#6E5442]">XP يومياً لكل المستخدمين</span>
                </div>
              )}
            </div>

            {/* 7-Day Selector in Weekly Mode */}
            {isWeeklyDraft && (
              <div className="rounded-2xl border border-[#D8A559]/65 bg-[#FDF5E2] p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-black text-[#4A2B12]">
                    اختر اليوم للتعديل (يوم {selectedDayNum} من 7)
                  </span>
                  <button
                    type="button"
                    onClick={copySelectedDayToAllDays}
                    className="inline-flex h-7 items-center gap-1 rounded-full border border-[#C99B63] bg-white px-2.5 text-[10px] font-extrabold text-[#4A3222] transition hover:bg-[#FAF6EE]"
                  >
                    <Copy className="size-3" />
                    <span>نسخ لباقي الأيام</span>
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {DAILY_DAY_LABELS_AR.map((lbl, idx) => {
                    const dayNum = idx + 1;
                    const active = selectedDayNum === dayNum;
                    const isToday = claims.todaySpec.dayNumber === dayNum;
                    return (
                      <button
                        key={dayNum}
                        type="button"
                        onClick={() => setSelectedDayNum(dayNum)}
                        className={cn(
                          "flex flex-col items-center rounded-xl border py-1.5 text-center transition",
                          active
                            ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                            : "border-[#C9A27C]/50 bg-white/80 text-[#4A3222]",
                        )}
                      >
                        <span className="text-[9.5px] font-extrabold">{lbl}</span>
                        {isToday && (
                          <span
                            className={cn(
                              "mt-0.5 text-[8px] font-bold",
                              active ? "text-[#F3C37A]" : "text-[#8D4325]",
                            )}
                          >
                            اليوم
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Optional Per-Day Required XP Override */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#D8A559]/40 pt-2">
                  <span className="text-[10.5px] font-bold text-[#5E3B22]">
                    XP خاص لـ {activeDayPlan.dayLabelAr} (اختياري):
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={10}
                      max={5000}
                      step={10}
                      placeholder="الموحّد"
                      value={activeDayPlan.requiredXpOverride ?? ""}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setDraft((p) => ({
                          ...p,
                          weeklyDays: p.weeklyDays.map((d) =>
                            d.dayNumber === selectedDayNum
                              ? {
                                  ...d,
                                  requiredXpOverride:
                                    raw === "" ? null : Math.max(10, Math.min(5000, Number(raw) || 10)),
                                }
                              : d,
                          ),
                        }));
                      }}
                      className="h-8 w-24 rounded-lg border border-[#C9A27C] bg-white px-2 text-center font-mono text-[11px] font-bold text-[#3B2518]"
                    />
                    {activeDayPlan.requiredXpOverride !== null && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            weeklyDays: p.weeklyDays.map((d) =>
                              d.dayNumber === selectedDayNum
                                ? { ...d, requiredXpOverride: null }
                                : d,
                            ),
                          }))
                        }
                        className="text-[10px] font-bold text-[#8D4325] underline"
                      >
                        مسح
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Task Rewards Editor */}
            <div className="space-y-2">
              <h4 className="text-[12px] font-black text-[#3B2518]">
                جوائز المهام اليومية {isWeeklyDraft ? `· ${activeDayPlan.dayLabelAr}` : ""}
              </h4>
              <div className="space-y-2">
                {DAILY_TASK_KEYS_ORDER.map((key) => {
                  const spec = editedTaskRewards[key];
                  return (
                    <div
                      key={key}
                      className="space-y-2 rounded-2xl border border-[#C9A27C]/45 bg-[#FAF6EE] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11.5px] font-extrabold text-[#3B2518]">
                          {DAILY_TASK_LABELS_AR[key]}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-[#755B4A]">XP:</span>
                          <input
                            type="number"
                            min={0}
                            max={2000}
                            value={spec.xp}
                            onChange={(e) =>
                              updateEditedTaskReward(key, {
                                xp: Math.max(0, Math.min(2000, Number(e.target.value) || 0)),
                              })
                            }
                            className="h-7 w-16 rounded-lg border border-[#C9A27C] bg-white px-1.5 text-center font-mono text-[11px] font-extrabold text-[#3B2518]"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={spec.bonusKind}
                          onChange={(e) =>
                            updateEditedTaskReward(key, {
                              bonusKind: e.target.value as EventRewardKind,
                            })
                          }
                          className="h-8 flex-1 rounded-xl border border-[#C9A27C] bg-white px-2 text-[11px] font-bold text-[#3B2518]"
                        >
                          {EVENT_REWARD_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.labelAr}
                            </option>
                          ))}
                        </select>
                        {spec.bonusKind !== "none" && (
                          <input
                            type="number"
                            min={1}
                            max={500}
                            value={spec.bonusAmount}
                            onChange={(e) =>
                              updateEditedTaskReward(key, {
                                bonusAmount: Math.max(1, Math.min(500, Number(e.target.value) || 1)),
                              })
                            }
                            className="h-8 w-16 rounded-xl border border-[#C9A27C] bg-white px-1.5 text-center font-mono text-[11px] font-extrabold text-[#3B2518]"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Milestones Editor */}
            <div className="space-y-2 pt-1">
              <h4 className="text-[12px] font-black text-[#3B2518]">
                مسار المكافآت (3 محطات) {isWeeklyDraft ? `· ${activeDayPlan.dayLabelAr}` : ""}
              </h4>
              <div className="space-y-2">
                {editedMilestones.map((ms, idx) => (
                  <div
                    key={ms.id}
                    className="space-y-2 rounded-2xl border border-[#C9A27C]/45 bg-[#FAF6EE] p-2.5"
                  >
                    <div className="grid grid-cols-3 gap-1.5">
                      <div>
                        <span className="block text-[9.5px] font-bold text-[#755B4A]">اسم الجائزة</span>
                        <input
                          type="text"
                          maxLength={48}
                          value={ms.labelAr}
                          onChange={(e) => updateEditedMilestone(idx, { labelAr: e.target.value })}
                          className="mt-0.5 h-8 w-full rounded-lg border border-[#C9A27C] bg-white px-2 text-[11px] font-bold text-[#3B2518]"
                        />
                      </div>
                      <div>
                        <span className="block text-[9.5px] font-bold text-[#755B4A]">مهام مطلوبة</span>
                        <input
                          type="number"
                          min={1}
                          max={5}
                          value={ms.tasksRequired}
                          onChange={(e) =>
                            updateEditedMilestone(idx, {
                              tasksRequired: Math.max(1, Math.min(5, Number(e.target.value) || 1)),
                            })
                          }
                          className="mt-0.5 h-8 w-full rounded-lg border border-[#C9A27C] bg-white px-2 text-center font-mono text-[11px] font-extrabold text-[#3B2518]"
                        />
                      </div>
                      <div>
                        <span className="block text-[9.5px] font-bold text-[#755B4A]">+ XP</span>
                        <input
                          type="number"
                          min={0}
                          max={5000}
                          value={ms.xp}
                          onChange={(e) =>
                            updateEditedMilestone(idx, {
                              xp: Math.max(0, Math.min(5000, Number(e.target.value) || 0)),
                            })
                          }
                          className="mt-0.5 h-8 w-full rounded-lg border border-[#C9A27C] bg-white px-2 text-center font-mono text-[11px] font-extrabold text-[#3B2518]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={ms.bonusKind}
                        onChange={(e) =>
                          updateEditedMilestone(idx, {
                            bonusKind: e.target.value as EventRewardKind,
                          })
                        }
                        className="h-8 flex-1 rounded-xl border border-[#C9A27C] bg-white px-2 text-[11px] font-bold text-[#3B2518]"
                      >
                        {EVENT_REWARD_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.labelAr}
                          </option>
                        ))}
                      </select>
                      {ms.bonusKind !== "none" && (
                        <input
                          type="number"
                          min={1}
                          max={500}
                          value={ms.bonusAmount}
                          onChange={(e) =>
                            updateEditedMilestone(idx, {
                              bonusAmount: Math.max(1, Math.min(500, Number(e.target.value) || 1)),
                            })
                          }
                          className="h-8 w-16 rounded-xl border border-[#C9A27C] bg-white px-1.5 text-center font-mono text-[11px] font-extrabold text-[#3B2518]"
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Save & Reset Actions */}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={savingDev}
                onClick={() => void handleSaveDevConfig()}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#4A3222] px-4 text-xs font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-95 disabled:opacity-60"
              >
                {savingDev ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                <span>حفظ ونشر لجميع المستخدمين</span>
              </button>
              <button
                type="button"
                disabled={savingDev}
                onClick={() => void handleResetDevConfig()}
                className="inline-flex h-10 items-center justify-center gap-1 rounded-full border border-[#C9A27C] bg-[#FAF6EE] px-3.5 text-xs font-bold text-[#4A3222] transition hover:bg-[#EFE4D0] active:scale-95"
              >
                <RotateCcw className="size-3.5" />
                <span>الافتراضي</span>
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {chestLoot && <DailyChestLootModal loot={chestLoot} onClose={() => setChestLoot(null)} />}
    </main>
  );
}
