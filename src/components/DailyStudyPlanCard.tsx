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
import { readNiHidden, subscribeNiVisibility, writeNiHidden } from "../lib/niCompanion";
import { usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";
import { HowToUseButton } from "./SectionHowToUseGuide";

type GoalsHookResult = ReturnType<typeof useGoals>;

interface DailyStudyPlanCardProps {
  goals: GoalsHookResult;
  className?: string;
}

const TASK_ICON_MAP: Record<GoalTaskKey, { icon: typeof Route; badge?: string; darkCircle?: boolean }> = {
  stages: { icon: Route, darkCircle: true },
  stories: { icon: BookOpen, darkCircle: true },
  podcasts: { icon: Headphones, darkCircle: false },
  words: { icon: BookOpen, badge: "ab", darkCircle: false },
  sentences: { icon: MessageSquareText, darkCircle: true },
};

/**
 * Matches the user's exact "خطة الدراسة اليومية" design:
 * - Warm cream card with bronze compass emblem, level pill, and "تعديل المستوى ⌄" toggle
 * - Deep espresso XP progress banner with warm caramel progress bar fill
 * - Stacked rounded cream task rows joined along the right side by a dashed bronze line
 *   and circular task emblems, each with a dark espresso "تعلّم ←" pill button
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

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[26px] border border-[#9E6E46]/35 bg-[#F7F1E3] p-4 shadow-[0_14px_32px_-20px_rgba(59,37,24,0.28)] sm:p-5",
        className,
      )}
    >
      {/* Top Row: Compass Emblem + Title + Level Badge + Compact Aligned Toggles */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* Compact Chocolate Compass Icon Tile */}
          <div className="grid size-10 shrink-0 place-items-center rounded-[13px] border border-[#C99B63]/50 bg-gradient-to-br from-[#6B462B] to-[#362014] text-[#F1CFA0] shadow-[0_6px_14px_-8px_rgba(59,37,24,0.55),inset_0_1px_0_rgba(255,255,255,0.18)]">
            <Compass className="size-5" strokeWidth={1.9} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate font-display text-[13.5px] font-extrabold leading-tight text-[#3B2518] sm:text-[15.5px]">
                خطة الدراسة اليومية
              </h3>
              <span
                dir="ltr"
                className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#A8764A] px-2 py-[2px] font-display text-[10px] font-extrabold leading-none text-[#FAF6EE]"
              >
                {levelCode}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[10.5px] font-medium leading-tight text-[#755B4A]">
              {activePlan ? activePlan.titleAr : isAr ? "خطة مخصصة حسب مستواك" : "Custom daily plan"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-stretch gap-1">
          <HowToUseButton sectionId="daily-plan" className="h-[26px] justify-center text-[10px]" />
          <button
            type="button"
            aria-pressed={!niHidden}
            onClick={() => writeNiHidden(!niHidden)}
            className={cn(
              "inline-flex h-[26px] items-center justify-center gap-1 rounded-full border px-2.5 text-[10px] font-bold leading-none transition active:scale-95 whitespace-nowrap",
              niHidden
                ? "border-[#9E6E46]/50 bg-[#EFE3CC] text-[#3B2518] hover:border-[#4A3222]"
                : "border-[#C9A27C]/70 bg-[#FAF6EE] text-[#6B462B] hover:border-[#4A3222]",
            )}
          >
            {niHidden ? (
              <>
                <Eye className="size-3 shrink-0" />
                <span>{isAr ? "إظهار نا وني" : "Show Ni & Na"}</span>
              </>
            ) : (
              <>
                <EyeOff className="size-3 shrink-0" />
                <span>{isAr ? "إخفاء نا وني" : "Hide Ni & Na"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            aria-expanded={pickerOpen}
            onClick={() => setPickerOpen((prev) => !prev)}
            className={cn(
              "inline-flex h-[26px] items-center justify-center gap-1 rounded-full border px-2.5 text-[10px] font-bold leading-none transition active:scale-95 whitespace-nowrap",
              pickerOpen
                ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                : "border-[#C9A27C]/70 bg-[#FAF6EE] text-[#3B2518] hover:border-[#4A3222]",
            )}
          >
            <span>تعديل المستوى</span>
            {pickerOpen ? (
              <ChevronUp className="size-3 shrink-0" />
            ) : (
              <ChevronDown className="size-3 shrink-0" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Inline Level & Plan Switcher (A1..C2) */}
      {pickerOpen && (
        <div className="relative z-10 mt-3 rounded-2xl border border-[#9E6E46]/30 bg-[#FAF6EE] p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-[#3B2518]">
            <Sparkles className="size-3.5 text-[#9E6E46]" />
            <span>اختر مستواك وتتحدّث مهمات اليوم تلقائياً</span>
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
                    "flex flex-col items-center rounded-xl border px-2 py-1.5 text-center transition active:scale-95",
                    isSelected
                      ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE] shadow-xs"
                      : "border-[#9E6E46]/30 bg-[#F7F1E3] text-[#3B2518] hover:border-[#4A3222]",
                  )}
                >
                  <span dir="ltr" className="font-display text-[12px] font-extrabold leading-none">
                    {plan.levelCode}
                  </span>
                  <span
                    className={cn(
                      "mt-1 font-mono text-[9.5px] font-semibold tabular-nums",
                      isSelected ? "text-[#FAF6EE]/85" : "text-[#755B4A]",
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

      {/* Deep Espresso Progress Container */}
      <div className="relative z-10 mt-3.5 rounded-[18px] bg-gradient-to-l from-[#362014] via-[#452A1B] to-[#523320] px-4 py-3.5 text-[#FAF6EE] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
        <div className="mb-2.5 flex items-center justify-between gap-2 text-[12px] font-extrabold sm:text-[13px]">
          <span className="tabular-nums">
            {isAr
              ? `أنجزت ${goals.completedTasksCount} من ${goals.totalTasksCount} مهمات اليوم`
              : `Completed ${goals.completedTasksCount} of ${goals.totalTasksCount} tasks today`}
          </span>
          <span dir="ltr" className="font-display text-[#F7F1E3] tabular-nums">
            {goals.activeXp} / {goals.activeXpTarget} XP
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#24140B]/70 ring-1 ring-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-l from-[#E8B67A] via-[#C98E52] to-[#9E6E46] shadow-[0_0_10px_rgba(232,182,122,0.5)] transition-all duration-700"
              style={{ width: `${Math.max(overallPct > 0 ? 6 : 3, overallPct)}%` }}
            />
          </div>
          <span
            dir="ltr"
            className="inline-flex min-w-[42px] items-center justify-center rounded-full bg-[#A8764A] px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#FAF6EE] tabular-nums"
          >
            {overallPct}%
          </span>
        </div>
      </div>

      {/* Stacked Daily Plan Task Rows with Right Vertical Dashed Timeline */}
      {taskItems.length > 0 && (
        <div className="relative z-10 mt-3.5 space-y-2.5">
          {/* Connecting vertical dashed bronze line running through the circular task icons */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-7 bottom-7 start-[23px] border-s-2 border-dashed border-[#9E6E46]/55 sm:start-[25px]"
          />

          {taskItems.slice(0, 4).map((task) => {
            const meta = TASK_ICON_MAP[task.key] ?? { icon: Route, darkCircle: true };
            const Icon = meta.icon;
            return (
              <div
                key={task.key}
                className="relative flex items-center gap-2.5 sm:gap-3"
              >
                {/* Circular Node Icon Sitting on the Dashed Connector */}
                <span
                  className={cn(
                    "relative z-10 grid size-12 shrink-0 place-items-center rounded-full border-2 shadow-xs sm:size-[52px]",
                    task.done
                      ? "border-[#3E7B58] bg-[#3E7B58] text-[#FAF6EE]"
                      : meta.darkCircle
                        ? "border-[#FAF6EE] bg-[#4A3222] text-[#FAF6EE] ring-2 ring-[#4A3222]/85"
                        : "border-[#FAF6EE] bg-[#A8764A] text-[#FAF6EE] ring-2 ring-[#9E6E46]/80",
                  )}
                >
                  {task.done ? (
                    <CheckCircle2 className="size-5" strokeWidth={2.3} />
                  ) : meta.badge ? (
                    <span className="border-b-2 border-[#FAF6EE] pb-0.5 font-display text-[13px] font-extrabold leading-none">
                      {meta.badge}
                    </span>
                  ) : (
                    <Icon className="size-5" strokeWidth={2} />
                  )}
                </span>

                {/* Rounded Cream Task Pill Container */}
                <div
                  className={cn(
                    "flex min-w-0 flex-1 items-center justify-between gap-2.5 rounded-[18px] border px-3.5 py-2.5 transition sm:px-4 sm:py-3",
                    task.done
                      ? "border-[#3E7B58]/40 bg-[#EDF4EE]"
                      : "border-[#C9A27C]/55 bg-[#FAF6EE]",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[13.5px] font-extrabold text-[#3B2518] sm:text-[15px]">
                      {task.target} {task.unitLabel}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E5D7C0]">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-500",
                            task.done ? "bg-[#3E7B58]" : "bg-[#9E6E46]",
                          )}
                          style={{ width: `${Math.max(task.pct > 0 ? 8 : 0, task.pct)}%` }}
                        />
                      </div>
                      <span
                        dir="ltr"
                        className="shrink-0 font-mono text-[10.5px] font-bold text-[#755B4A] tabular-nums"
                      >
                        {task.current}/{task.target}
                      </span>
                    </div>
                  </div>

                  {/* Dark Chocolate "تعلّم ←" CTA Button */}
                  <Link
                    to={task.href}
                    className={cn(
                      "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[11.5px] font-extrabold transition active:scale-95 sm:px-4 sm:text-[12.5px]",
                      task.done
                        ? "bg-[#3E7B58] text-[#FAF6EE] hover:bg-[#326447]"
                        : "bg-[#4A3222] text-[#FAF6EE] hover:bg-[#3B2518]",
                    )}
                  >
                    <span className="whitespace-nowrap">{task.done ? "مكتمل" : "تعلّم"}</span>
                    {!task.done && <ArrowLeft className="size-3.5" strokeWidth={2.4} />}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer Link */}
      <div className="relative z-10 mt-3.5 flex items-center justify-between gap-2 border-t border-[#9E6E46]/25 pt-2.5">
        <Link
          to="/goals"
          className="inline-flex items-center gap-1 text-[12px] font-extrabold text-[#3B2518] transition hover:text-[#9E6E46]"
        >
          <span>تخصيص الخطة الكاملة</span>
          <ChevronLeft className="size-3.5 text-[#9E6E46]" strokeWidth={2.4} />
        </Link>

        {taskItems.length > 4 && (
          <span className="truncate text-[10.5px] font-medium text-[#755B4A]">
            + {taskItems[4].target} {taskItems[4].unitLabel}
          </span>
        )}
      </div>
    </div>
  );
}
