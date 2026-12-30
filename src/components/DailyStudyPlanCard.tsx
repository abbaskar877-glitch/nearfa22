import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  Headphones,
  MessageSquareText,
  Route,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  CURATED_STUDY_PLANS,
  type GoalTaskKey,
  type useGoals,
} from "../lib/goals";
import { useDailyMissionClaims } from "../lib/goalsRewards";
import { readNiHidden, subscribeNiVisibility, writeNiHidden } from "../lib/niCompanion";
import { usePrefs } from "../lib/prefs";
import { getEventRewardAssetSrc } from "../lib/eventsStore";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";
import { HowToUseButton } from "./SectionHowToUseGuide";

type GoalsHookResult = ReturnType<typeof useGoals>;

interface DailyStudyPlanCardProps {
  goals: GoalsHookResult;
  className?: string;
}

const TASK_ICON_MAP: Record<GoalTaskKey, { icon: typeof Route; badge?: string }> = {
  stages: { icon: Route },
  stories: { icon: BookOpen },
  podcasts: { icon: Headphones },
  words: { icon: BookOpen, badge: "ab" },
  sentences: { icon: MessageSquareText },
};

/**
 * Clean, standalone "أهداف اليوم" card (daily tasks only — Events & Top now
 * live in their own separate sections on the Home page).
 */
export function DailyStudyPlanCard({ goals, className }: DailyStudyPlanCardProps) {
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const [pickerOpen, setPickerOpen] = useState(false);
  const [niHidden, setNiHidden] = useState<boolean>(() => readNiHidden());

  useEffect(() => {
    setNiHidden(readNiHidden());
    return subscribeNiVisibility(setNiHidden);
  }, []);

  const activePlan = goals.activePlan;
  const levelCode = goals.config.levelCode;
  const overallPct = Math.max(0, Math.min(100, goals.overallPct));
  const taskItems = goals.taskItems;
  const claims = useDailyMissionClaims(taskItems);

  return (
    <section
      aria-label={isAr ? "أهداف اليوم" : "Daily Goals"}
      className={cn(
        "glass-panel relative overflow-hidden rounded-[24px] border border-[#9E6E46]/35 bg-[#FAF6EE] p-4 shadow-[0_14px_30px_-20px_rgba(59,37,24,0.28)]",
        className,
      )}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="glass-dark-chip grid size-10 shrink-0 place-items-center rounded-[13px] bg-gradient-to-br from-[#5A3A24] to-[#341E12] text-[#F1CFA0] shadow-[0_8px_16px_-10px_rgba(59,37,24,0.65)]">
            <Compass className="size-5" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-[15.5px] font-extrabold leading-tight text-[#3B2518]">
              {isAr ? "أهداف اليوم" : "Daily Goals"}
            </h2>
            <p className="mt-0.5 truncate text-[11px] font-medium text-[#755B4A]">
              <span dir="ltr" className="font-mono font-bold text-[#9E6E46]">
                {levelCode}
              </span>
              <span aria-hidden="true"> · </span>
              <span>
                {claims.todaySpec.isWeeklySchedule
                  ? `جدول الأسبوع · ${claims.todaySpec.dayLabelAr}`
                  : activePlan
                    ? activePlan.titleAr
                    : isAr
                      ? "خطة مخصصة حسب مستواك"
                      : "Custom daily plan"}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-expanded={pickerOpen}
          onClick={() => setPickerOpen((prev) => !prev)}
          className={cn(
            "inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-extrabold transition active:scale-95 whitespace-nowrap",
            pickerOpen
              ? "glass-dark-btn border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
              : "glass-pill border-[#C9A27C]/65 bg-[#F4ECE0] text-[#3B2518] hover:border-[#4A3222]",
          )}
        >
          <span>{isAr ? "المستوى" : "Level"}</span>
          {pickerOpen ? (
            <ChevronUp className="size-3.5 shrink-0" />
          ) : (
            <ChevronDown className="size-3.5 shrink-0" />
          )}
        </button>
      </div>

      {/* Subtle Secondary Controls */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-[#9E6E46]/15 pb-2.5">
        <HowToUseButton
          sectionId="daily-plan"
          className="h-[28px] justify-center px-2.5 text-[10px]"
        />
        <button
          type="button"
          aria-pressed={!niHidden}
          onClick={() => writeNiHidden(!niHidden)}
          className="inline-flex min-h-[28px] items-center gap-1 text-[10.5px] font-bold text-[#6B462B] transition hover:text-[#3B2518] whitespace-nowrap"
        >
          {niHidden ? (
            <>
              <Eye className="size-3.5 shrink-0" />
              <span>{isAr ? "إظهار نا وني" : "Show Ni & Na"}</span>
            </>
          ) : (
            <>
              <EyeOff className="size-3.5 shrink-0" />
              <span>{isAr ? "إخفاء نا وني" : "Hide Ni & Na"}</span>
            </>
          )}
        </button>
      </div>

      {/* Expandable Level & Plan Switcher (A1..C2) */}
      {pickerOpen && (
        <div className="glass-soft-panel mt-3 rounded-2xl bg-[#F2E9DA] p-2.5">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-[#3B2518]">
            <Sparkles className="size-3.5 text-[#9E6E46]" />
            <span>
              {isAr
                ? "اختر مستواك وتتحدّث أهداف اليوم تلقائياً"
                : "Choose your level to update today's goals"}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {CURATED_STUDY_PLANS.map((plan) => {
              const isSelected =
                goals.config.planPresetId === plan.id ||
                (!activePlan && goals.config.levelCode === plan.levelCode);
              return (
                <button
                  key={plan.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    goals.selectPlanPreset(plan.id);
                    setPickerOpen(false);
                  }}
                  className={cn(
                    "flex min-h-[46px] flex-col items-center justify-center rounded-xl px-2 py-1.5 text-center transition active:scale-95",
                    isSelected
                      ? "glass-dark-btn bg-[#4A3222] text-[#FAF6EE]"
                      : "glass-pill bg-[#FAF6EE] text-[#3B2518] hover:bg-white",
                  )}
                >
                  <span dir="ltr" className="font-display text-[12px] font-extrabold leading-none">
                    {plan.levelCode}
                  </span>
                  <span
                    className={cn(
                      "mt-1 font-mono text-[9.5px] font-semibold tabular-nums",
                      isSelected ? "text-[#F3C37A]" : "text-[#755B4A]",
                    )}
                  >
                    {plan.dailyXp} XP
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Overall Daily Progress Summary Strip */}
      <div className="glass-dark-panel mt-3 rounded-[16px] bg-gradient-to-l from-[#362014] via-[#452A1B] to-[#563521] px-3.5 py-3 text-[#FAF6EE]">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[12px] font-extrabold tabular-nums">
            {isAr
              ? `${goals.completedTasksCount} من ${goals.totalTasksCount} مهام مكتملة`
              : `${goals.completedTasksCount} of ${goals.totalTasksCount} completed`}
          </span>
          <span dir="ltr" className="font-mono text-[11px] font-extrabold text-[#F3C37A] tabular-nums">
            {goals.activeXp} / {goals.activeXpTarget} XP · {overallPct}%
          </span>
        </div>

        <div className="glass-dark-track mt-2 h-2 overflow-hidden rounded-full bg-[#21120A]/75">
          <div
            className="h-full rounded-full bg-gradient-to-l from-[#F3C37A] via-[#D2954E] to-[#9E6E46] transition-all duration-500"
            style={{ width: `${Math.max(overallPct > 0 ? 6 : 2, overallPct)}%` }}
          />
        </div>
      </div>

      {/* Daily Tasks Rows */}
      {taskItems.length > 0 && (
        <ul className="mt-2.5 divide-y divide-[#9E6E46]/15">
          {taskItems.slice(0, 4).map((task) => {
            const meta = TASK_ICON_MAP[task.key] ?? { icon: Route };
            const Icon = meta.icon;
            const isClaimed = claims.claimedTaskKeys.includes(task.key);
            const rewardSpec = claims.todaySpec.taskRewards[task.key];
            const totalTaskXp =
              (rewardSpec?.xp ?? 0) +
              (rewardSpec?.bonusKind === "xp" ? rewardSpec.bonusAmount : 0);
            const hasBonusAsset =
              rewardSpec &&
              rewardSpec.bonusKind !== "none" &&
              rewardSpec.bonusKind !== "xp" &&
              rewardSpec.bonusAmount > 0;
            const targetHref = task.done && !isClaimed ? "/goals" : task.href;

            return (
              <li
                key={task.key}
                className="flex min-h-[60px] items-center gap-2.5 py-2.5"
              >
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full",
                    task.done
                      ? "bg-[#3E7B58] text-[#FAF6EE]"
                      : "glass-icon-chip bg-[#EFE4D0] text-[#4A3222]",
                  )}
                >
                  {task.done ? (
                    <CheckCircle2 className="size-4.5" strokeWidth={2.2} />
                  ) : meta.badge ? (
                    <span className="font-display text-[11px] font-extrabold leading-none">
                      {meta.badge}
                    </span>
                  ) : (
                    <Icon className="size-4" strokeWidth={2} />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-display text-[13px] font-extrabold text-[#3B2518]">
                      {task.target} {task.unitLabel}
                    </p>
                    <span
                      dir="ltr"
                      className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-bold text-[#755B4A] tabular-nums"
                    >
                      {hasBonusAsset && (
                        <img
                          src={getEventRewardAssetSrc(rewardSpec.bonusKind)}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="size-3.5 object-contain"
                        />
                      )}
                      {totalTaskXp > 0 ? `+${totalTaskXp} XP` : `${task.current}/${task.target}`}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="glass-track h-1.5 flex-1 overflow-hidden rounded-full bg-[#E8DBC6]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          task.done
                            ? "bg-[#3E7B58]"
                            : "bg-gradient-to-l from-[#D99B4E] to-[#9E6E46]",
                        )}
                        style={{ width: `${Math.max(task.pct > 0 ? 8 : 0, task.pct)}%` }}
                      />
                    </div>
                    <span
                      dir="ltr"
                      className="shrink-0 font-mono text-[10px] font-bold text-[#755B4A] tabular-nums"
                    >
                      {task.current}/{task.target}
                    </span>
                  </div>
                </div>

                <Link
                  to={targetHref}
                  onMouseEnter={() => prefetchRoute(targetHref)}
                  onTouchStart={() => prefetchRoute(targetHref)}
                  className={cn(
                    "inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-extrabold transition active:scale-95 whitespace-nowrap",
                    task.done && !isClaimed
                      ? "glass-gold-btn bg-[#C98A32] text-[#FFF8EC] hover:bg-[#B27725]"
                      : task.done
                        ? "glass-pill bg-[#3E7B58]/14 text-[#2F6346] hover:bg-[#3E7B58]/22"
                        : "glass-dark-btn bg-[#4A3222] text-[#FAF6EE] hover:bg-[#3B2518]",
                  )}
                >
                  <span>
                    {task.done && !isClaimed
                      ? isAr
                        ? "إجمع"
                        : "Claim"
                      : task.done
                        ? isAr
                          ? "مكتمل"
                          : "Done"
                        : isAr
                          ? "تعلّم"
                          : "Learn"}
                  </span>
                  {!task.done && <ArrowLeft className="size-3" strokeWidth={2.4} />}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {/* Claimable Reward Strip */}
      {claims.hasClaimable && (
        <div className="mt-2.5 flex items-center justify-between gap-2.5 rounded-[15px] bg-gradient-to-l from-[#FDEFC9] via-[#FAF0D8] to-[#F6E2AE] px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <img
              src={REWARD_ASSETS.xpBadge}
              alt=""
              referrerPolicy="no-referrer"
              className="size-6 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <p className="truncate font-display text-[11.5px] font-black text-[#4A2B12]">
                {claims.claimableTotalXp > 0
                  ? isAr
                    ? `+${claims.claimableTotalXp} XP جاهز للاستلام`
                    : `+${claims.claimableTotalXp} XP ready`
                  : isAr
                    ? "مكافآت يومية جاهزة للاستلام"
                    : "Daily rewards ready"}
              </p>
            </div>
          </div>
          <Link
            to="/goals"
            className="glass-dark-btn inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl bg-[#4A3222] px-3 text-[11px] font-extrabold text-[#FFF8EC] transition hover:bg-[#3B2518] active:scale-95 whitespace-nowrap"
          >
            <span>{isAr ? "إجمع" : "Claim"}</span>
            <ArrowLeft className="size-3" strokeWidth={2.4} />
          </Link>
        </div>
      )}

      {/* Footer Link */}
      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#9E6E46]/18 pt-2.5">
        <Link
          to="/goals"
          onMouseEnter={() => prefetchRoute("/goals")}
          onTouchStart={() => prefetchRoute("/goals")}
          className="inline-flex min-h-[32px] items-center gap-1 text-[11.5px] font-extrabold text-[#3B2518] transition hover:text-[#9E6E46]"
        >
          <span>{isAr ? "صفحة المهام وتخصيص الخطة" : "Missions & full plan"}</span>
          <ChevronLeft className="size-3.5 text-[#9E6E46]" strokeWidth={2.4} />
        </Link>

        {taskItems.length > 4 && (
          <span className="truncate text-[10.5px] font-medium text-[#755B4A]">
            + {taskItems[4].target} {taskItems[4].unitLabel}
          </span>
        )}
      </div>
    </section>
  );
}
