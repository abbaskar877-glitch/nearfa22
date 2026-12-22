import { useState } from "react";
import {
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  GraduationCap,
  Headphones,
  Layers,
  ListChecks,
  MessageSquare,
  Minus,
  Plus,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Target,
  Trash2,
  Tv,
  Type,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  adjustCustomGoalProgress,
  adjustExtraGoalProgress,
  adjustGoalTaskProgress,
  CURATED_STUDY_PLANS,
  DAILY_XP_PRESETS,
  EXTRA_GOAL_SECTIONS,
  TASK_LIMITS,
  updateCustomGoalTarget,
  useGoals,
  WEEKLY_XP_PRESETS,
  type ExtraGoalKey,
  type GoalPeriod,
  type GoalTaskKey,
} from "../lib/goals";
import { getLocalizedCefrLevel } from "../lib/path";
import { usePrefs } from "../lib/prefs";
import { useRealStudyTrackerState } from "../lib/realStudyTracker";
import { computeConsecutiveStreak, readActivityDays } from "../lib/studyActivity";
import { cn } from "../lib/utils";

const TASK_ICONS: Record<GoalTaskKey, typeof Layers> = {
  stages: Layers,
  stories: BookOpen,
  podcasts: Radio,
  words: Type,
  sentences: MessageSquare,
};

const COMPACT_TASK_LABELS: Record<GoalTaskKey, string> = {
  stages: "المسار",
  stories: "قصص",
  podcasts: "بودكاست",
  words: "كلمات",
  sentences: "جمل",
};

const EXTRA_ICONS: Record<ExtraGoalKey, typeof Layers> = {
  oxford: BookOpen,
  cartoons: Tv,
  listening: Headphones,
  grammar: Sparkles,
  review: RotateCcw,
  specialties: Stethoscope,
  aiCoach: Bot,
  school: GraduationCap,
};

const SHORTCUT_OPTIONS: Array<{ label: string; href: string }> = [
  { label: "بدون ربط بقسم (هدف حر)", href: "" },
  { label: "المسار", href: "/learn" },
  { label: "مسار أوكسفورد", href: "/oxford-path" },
  { label: "المفردات", href: "/words" },
  { label: "الجمل", href: "/words?tab=sentences" },
  { label: "القصص", href: "/stories" },
  { label: "البودكاست", href: "/podcasts" },
  { label: "الكرتون", href: "/cartoons" },
  { label: "الاستماع", href: "/listening" },
  { label: "القواعد", href: "/grammar" },
  { label: "المراجعة", href: "/review" },
  { label: "التخصصات", href: "/specialties" },
  { label: "المناهج العربية (22 دولة)", href: "/school" },
];

export function Goals({
  initialMode = "overview",
  className,
}: {
  initialMode?: "overview" | "settings";
  className?: string;
}) {
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const isEnglishLang = lang === "en" || lang === "en-gb";
  const uiLang = prefs.uiLang || "ar";
  const [mode, setMode] = useState<"overview" | "settings">(initialMode);
  const [showAll, setShowAll] = useState(false);

  // Quick custom goal form state (shared between View All & Settings)
  const [customTitle, setCustomTitle] = useState("");
  const [customTarget, setCustomTarget] = useState(1);
  const [customUnit, setCustomUnit] = useState("مرة");
  const [customHref, setCustomHref] = useState("");
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const {
    config,
    activePlan,
    weeklyTotals,
    isWeekly,
    activeXp,
    activeXpTarget,
    xpPct,
    xpDone,
    taskItems,
    extraItems,
    customItems,
    completedTasksCount,
    totalTasksCount,
    overallPct,
    allDone,
    updateConfig,
    updateTaskTarget,
    updateExtraTaskTarget,
    addCustomGoal,
    removeCustomGoal,
    selectPlanPreset,
  } = useGoals(lang);

  const studyTracker = useRealStudyTrackerState();
  const todayMinutes = Math.floor(Math.max(0, studyTracker.todayActiveSeconds) / 60);
  const streakDays = computeConsecutiveStreak(readActivityDays(lang));

  // Compact Progress Ring SVG math
  const ringSize = 60;
  const strokeWidth = 5.5;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.max(0, Math.min(100, overallPct));
  const strokeDashoffset = circumference - (clampedPct / 100) * circumference;

  const setPeriod = (period: GoalPeriod) => {
    if (config.period !== period) {
      updateConfig({ period });
    }
  };

  const handleCreateCustomGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customTitle.trim();
    if (!trimmed) return;
    addCustomGoal({
      title: trimmed,
      target: customTarget,
      unit: customUnit.trim() || "مرة",
      href: customHref || undefined,
    });
    setCustomTitle("");
    setCustomTarget(1);
    setCustomUnit("مرة");
    setCustomHref("");
    setQuickAddOpen(false);
    toast.success("تمت إضافة الهدف");
  };

  const xpPresets = isWeekly ? WEEKLY_XP_PRESETS : DAILY_XP_PRESETS;
  const xpStep = isWeekly ? 50 : 10;

  return (
    <section
      aria-label="الأهداف ودروس اليوم"
      className={cn("surface overflow-hidden rounded-2xl", className)}
    >
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 pt-3 pb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Target className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <h2 className="text-xs font-bold leading-tight text-foreground sm:text-sm">
              {mode === "settings"
                ? "إعدادات الأهداف ودروس اليوم"
                : isWeekly
                  ? "أهداف الأسبوع"
                  : "دروس اليوم والأهداف"}
            </h2>
            <span className="text-[11px] font-semibold text-muted-foreground" dir="ltr">
              · {config.levelCode}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Daily / Weekly segmented control */}
          <div
            role="group"
            aria-label="فترة الهدف"
            className="flex items-center rounded-lg bg-muted/80 p-0.5"
          >
            <button
              type="button"
              aria-pressed={!isWeekly}
              onClick={() => setPeriod("daily")}
              className={cn(
                "min-h-[30px] rounded-md px-2 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0",
                !isWeekly
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              يومي
            </button>
            <button
              type="button"
              aria-pressed={isWeekly}
              onClick={() => setPeriod("weekly")}
              className={cn(
                "min-h-[30px] rounded-md px-2 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0",
                isWeekly
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              أسبوعي
            </button>
          </div>

          {/* Inline Settings toggle inside the same card */}
          <button
            type="button"
            aria-expanded={mode === "settings"}
            onClick={() => setMode((m) => (m === "overview" ? "settings" : "overview"))}
            className={cn(
              "inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition active:scale-95 whitespace-nowrap shrink-0",
              mode === "settings"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background/70 text-foreground hover:bg-muted/60",
            )}
          >
            {mode === "settings" ? (
              <>
                <Check className="size-3.5" aria-hidden="true" />
                <span>تم</span>
              </>
            ) : (
              <>
                <SlidersHorizontal className="size-3.5 text-primary" aria-hidden="true" />
                <span>إعدادات</span>
              </>
            )}
          </button>

          {/* View All button placed directly beside Settings */}
          {mode === "overview" && (
            <button
              type="button"
              aria-expanded={showAll}
              onClick={() => setShowAll((v) => !v)}
              className={cn(
                "inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition active:scale-95 whitespace-nowrap shrink-0",
                showAll
                  ? "border-primary bg-primary/12 text-primary"
                  : "border-border bg-background/70 text-foreground hover:bg-muted/60",
              )}
            >
              <span>عرض الكل</span>
              {showAll ? (
                <ChevronUp className="size-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {mode === "overview" ? (
        <>
          {/* Compact Progress Ring + XP Summary */}
          <div className="flex items-center gap-3 border-t border-border/70 px-3.5 py-2.5">
            {/* Circular Progress Ring */}
            <div
              className="relative grid shrink-0 place-items-center"
              style={{ width: ringSize, height: ringSize }}
              role="progressbar"
              aria-valuenow={clampedPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`نسبة إنجاز ${isWeekly ? "الأسبوع" : "اليوم"} ${clampedPct}%`}
            >
              <svg
                width={ringSize}
                height={ringSize}
                viewBox={`0 0 ${ringSize} ${ringSize}`}
                className="block"
                aria-hidden="true"
              >
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={strokeWidth}
                  className="text-foreground/10"
                />
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                  className={cn(
                    "transition-all duration-500 motion-reduce:transition-none",
                    allDone ? "text-success" : "text-primary",
                  )}
                />
              </svg>
              <span className="pointer-events-none absolute inset-0 grid place-items-center font-display text-sm font-bold leading-none tabular-nums text-foreground">
                {clampedPct}%
              </span>
            </div>

            {/* XP & Quick Stats */}
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span dir="ltr" className="font-display font-bold tabular-nums text-foreground">
                  {activeXp.toLocaleString("en")} / {activeXpTarget.toLocaleString("en")} XP
                </span>
                <span
                  className={cn(
                    "text-[11px] font-semibold tabular-nums",
                    allDone || xpDone ? "text-success" : "text-muted-foreground",
                  )}
                >
                  {allDone ? "مكتمل" : xpDone ? "اكتمل XP" : `${xpPct}%`}
                </span>
              </div>

              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500 motion-reduce:transition-none",
                    xpDone ? "bg-success" : "bg-bar",
                  )}
                  style={{ width: `${xpPct}%` }}
                />
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[10.5px] text-muted-foreground tabular-nums">
                {totalTasksCount > 0 && (
                  <span>
                    {completedTasksCount}/{totalTasksCount} مهام
                  </span>
                )}
                {totalTasksCount > 0 && <span aria-hidden="true">·</span>}
                <span className="inline-flex items-center gap-0.5">
                  <Clock className="size-3" aria-hidden="true" />
                  <span>{todayMinutes} د</span>
                </span>
                {streakDays > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5">
                      <Flame className="size-3 text-amber-500" aria-hidden="true" />
                      <span>{streakDays} ي</span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Slim 7-Day Activity Strip in Weekly Mode */}
          {isWeekly && (
            <div className="border-t border-border/60 px-3.5 py-2">
              <div className="grid grid-cols-7 gap-1">
                {weeklyTotals.days.map((d) => (
                  <div key={d.dateKey} className="flex flex-col items-center gap-0.5">
                    <div className="flex h-6 w-full items-end overflow-hidden rounded-md bg-foreground/8 p-0.5">
                      <div
                        className={cn(
                          "w-full rounded-sm transition-all duration-300",
                          d.pct >= 100
                            ? "bg-success"
                            : d.xp > 0
                              ? "bg-primary"
                              : "bg-transparent",
                        )}
                        style={{ height: `${Math.max(d.xp > 0 ? 18 : 0, d.pct)}%` }}
                      />
                    </div>
                    <span
                      className={cn(
                        "text-[9.5px] tabular-nums",
                        d.isToday ? "font-bold text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {d.dayShortAr}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Expandable View All Panel (shown only when user clicks "عرض الكل") */}
          {showAll && (
            <div
              aria-label={isWeekly ? "جميع مهام الأسبوع" : "جميع دروس اليوم والأهداف"}
              className="space-y-3 border-t border-border/70 px-3.5 py-3"
            >
              {totalTasksCount > 0 ? (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {/* Core 5 lesson tasks */}
                  {taskItems.map((task) => {
                    const Icon = TASK_ICONS[task.key];
                    return (
                      <div
                        key={`core-${task.key}`}
                        className={cn(
                          "flex min-h-[46px] items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 transition-colors",
                          task.done
                            ? "border-success/30 bg-success/10"
                            : "border-border/70 bg-background/60 hover:bg-muted/40",
                        )}
                      >
                        <Link
                          to={task.href}
                          className="flex min-w-0 flex-1 items-center gap-2 py-0.5 text-start"
                        >
                          <span
                            className={cn(
                              "grid size-7 shrink-0 place-items-center rounded-lg",
                              task.done ? "text-success" : "text-primary",
                            )}
                          >
                            {task.done ? (
                              <CheckCircle2 className="size-4" aria-hidden="true" />
                            ) : (
                              <Icon className="size-4" aria-hidden="true" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              className={cn(
                                "block truncate text-xs font-bold leading-tight",
                                task.done ? "text-muted-foreground line-through" : "text-foreground",
                              )}
                            >
                              {COMPACT_TASK_LABELS[task.key]}
                            </span>
                            <span className="block text-[10.5px] font-medium text-muted-foreground tabular-nums">
                              {task.current}/{task.target} {task.unitLabel}
                            </span>
                          </span>
                        </Link>

                        <div className="flex shrink-0 items-center gap-1">
                          {task.current > 0 && (
                            <button
                              type="button"
                              onClick={() => adjustGoalTaskProgress(lang, task.key, -1)}
                              aria-label={`إنقاص 1 من ${task.labelAr}`}
                              className="grid size-7 place-items-center rounded-lg border border-border/80 bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95"
                            >
                              <Minus className="size-3" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => adjustGoalTaskProgress(lang, task.key, 1)}
                            aria-label={`تسجيل +1 في ${task.labelAr}`}
                            title="تسجيل +1"
                            className="grid size-7 place-items-center rounded-lg border border-border/80 bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95"
                          >
                            <Plus className="size-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Extra App Sections enabled by user */}
                  {extraItems.map((extra) => {
                    const Icon = EXTRA_ICONS[extra.key] ?? Sparkles;
                    return (
                      <div
                        key={`extra-${extra.key}`}
                        className={cn(
                          "flex min-h-[46px] items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 transition-colors",
                          extra.done
                            ? "border-success/30 bg-success/10"
                            : "border-border/70 bg-background/60 hover:bg-muted/40",
                        )}
                      >
                        <Link
                          to={extra.href}
                          className="flex min-w-0 flex-1 items-center gap-2 py-0.5 text-start"
                        >
                          <span
                            className={cn(
                              "grid size-7 shrink-0 place-items-center rounded-lg",
                              extra.done ? "text-success" : "text-primary",
                            )}
                          >
                            {extra.done ? (
                              <CheckCircle2 className="size-4" aria-hidden="true" />
                            ) : (
                              <Icon className="size-4" aria-hidden="true" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              className={cn(
                                "block truncate text-xs font-bold leading-tight",
                                extra.done ? "text-muted-foreground line-through" : "text-foreground",
                              )}
                            >
                              {extra.compactLabelAr}
                            </span>
                            <span className="block text-[10.5px] font-medium text-muted-foreground tabular-nums">
                              {extra.current}/{extra.target} {extra.unitLabel}
                            </span>
                          </span>
                        </Link>

                        <div className="flex shrink-0 items-center gap-1">
                          {extra.current > 0 && (
                            <button
                              type="button"
                              onClick={() => adjustExtraGoalProgress(lang, extra.key, -1)}
                              aria-label={`إنقاص 1 من ${extra.labelAr}`}
                              className="grid size-7 place-items-center rounded-lg border border-border/80 bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95"
                            >
                              <Minus className="size-3" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => adjustExtraGoalProgress(lang, extra.key, 1)}
                            aria-label={`تسجيل +1 في ${extra.labelAr}`}
                            title="تسجيل +1"
                            className="grid size-7 place-items-center rounded-lg border border-border/80 bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95"
                          >
                            <Plus className="size-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Free-form User Custom Goals */}
                  {customItems.map((cg) => {
                    const isCheckMode = cg.target === 1;
                    return (
                      <div
                        key={cg.id}
                        className={cn(
                          "flex min-h-[46px] items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 transition-colors",
                          cg.done
                            ? "border-success/30 bg-success/10"
                            : "border-border/70 bg-background/60 hover:bg-muted/40",
                        )}
                      >
                        {cg.href ? (
                          <Link
                            to={cg.href}
                            className="flex min-w-0 flex-1 items-center gap-2 py-0.5 text-start"
                          >
                            <span
                              className={cn(
                                "grid size-7 shrink-0 place-items-center rounded-lg",
                                cg.done ? "text-success" : "text-primary",
                              )}
                            >
                              {cg.done ? (
                                <CheckCircle2 className="size-4" aria-hidden="true" />
                              ) : (
                                <ListChecks className="size-4" aria-hidden="true" />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={cn(
                                  "block truncate text-xs font-bold leading-tight",
                                  cg.done ? "text-muted-foreground line-through" : "text-foreground",
                                )}
                              >
                                {cg.title}
                              </span>
                              <span className="block text-[10.5px] font-medium text-muted-foreground tabular-nums">
                                {cg.current}/{cg.target} {cg.unit}
                              </span>
                            </span>
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              adjustCustomGoalProgress(
                                lang,
                                cg.id,
                                isCheckMode ? (cg.done ? -1 : 1) : 1,
                              )
                            }
                            className="flex min-w-0 flex-1 items-center gap-2 py-0.5 text-start"
                          >
                            <span
                              className={cn(
                                "grid size-7 shrink-0 place-items-center rounded-lg",
                                cg.done ? "text-success" : "text-primary",
                              )}
                            >
                              {cg.done ? (
                                <CheckCircle2 className="size-4" aria-hidden="true" />
                              ) : (
                                <ListChecks className="size-4" aria-hidden="true" />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={cn(
                                  "block truncate text-xs font-bold leading-tight",
                                  cg.done ? "text-muted-foreground line-through" : "text-foreground",
                                )}
                              >
                                {cg.title}
                              </span>
                              <span className="block text-[10.5px] font-medium text-muted-foreground tabular-nums">
                                {cg.current}/{cg.target} {cg.unit}
                              </span>
                            </span>
                          </button>
                        )}

                        <div className="flex shrink-0 items-center gap-1">
                          {!isCheckMode && cg.current > 0 && (
                            <button
                              type="button"
                              onClick={() => adjustCustomGoalProgress(lang, cg.id, -1)}
                              aria-label={`إنقاص 1 من ${cg.title}`}
                              className="grid size-7 place-items-center rounded-lg border border-border/80 bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95"
                            >
                              <Minus className="size-3" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              adjustCustomGoalProgress(
                                lang,
                                cg.id,
                                isCheckMode ? (cg.done ? -cg.current : 1) : 1,
                              )
                            }
                            aria-label={isCheckMode ? `إكمال ${cg.title}` : `تسجيل +1 في ${cg.title}`}
                            className={cn(
                              "grid size-7 place-items-center rounded-lg border transition active:scale-95",
                              isCheckMode && cg.done
                                ? "border-success/50 bg-success/15 text-success"
                                : "border-border/80 bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                            )}
                          >
                            {isCheckMode ? (
                              <Check className="size-3.5" aria-hidden="true" />
                            ) : (
                              <Plus className="size-3" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              removeCustomGoal(cg.id);
                              toast.success("تم حذف الهدف");
                            }}
                            aria-label={`حذف ${cg.title}`}
                            className="grid size-7 place-items-center rounded-lg text-muted-foreground/70 transition hover:bg-destructive/10 hover:text-destructive active:scale-95"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-1 text-center text-[11px] text-muted-foreground">
                  لا توجد مهام محددة حالياً — يمكنك تفعيل الخطة من الإعدادات أو إضافة هدف حر أدناه.
                </p>
              )}

              {/* Quick Free Custom Goal Adder right inside View All */}
              {quickAddOpen ? (
                <form
                  onSubmit={handleCreateCustomGoal}
                  className="space-y-2 rounded-xl border border-border bg-muted/40 p-2.5"
                >
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder="اكتب أي هدف تريده (مثلاً: مشاهدة فيديو، قراءة مقال، مراجعة...)"
                      maxLength={80}
                      autoFocus
                      className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 text-xs outline-none placeholder:text-muted-foreground focus:border-primary"
                    />
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={customTarget}
                        onChange={(e) =>
                          setCustomTarget(Math.max(1, Math.min(200, Number(e.target.value) || 1)))
                        }
                        aria-label="العدد"
                        className="h-9 w-16 rounded-lg border border-border bg-background px-2 text-center font-display text-xs font-bold tabular-nums outline-none"
                      />
                      <input
                        type="text"
                        value={customUnit}
                        onChange={(e) => setCustomUnit(e.target.value)}
                        placeholder="الوحدة"
                        maxLength={20}
                        aria-label="الوحدة"
                        className="h-9 w-20 rounded-lg border border-border bg-background px-2 text-xs outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      value={customHref}
                      onChange={(e) => setCustomHref(e.target.value)}
                      aria-label="ربط بقسم من التطبيق"
                      className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-2 text-[11px] text-foreground outline-none sm:max-w-[220px]"
                    >
                      {SHORTCUT_OPTIONS.map((opt) => (
                        <option key={opt.href || "none"} value={opt.href}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setQuickAddOpen(false)}
                        className="h-9 rounded-lg border border-border bg-background px-3 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                      >
                        إلغاء
                      </button>
                      <button
                        type="submit"
                        disabled={!customTitle.trim()}
                        className="h-9 rounded-lg bg-primary px-3.5 text-[11px] font-bold text-primary-foreground transition disabled:opacity-45"
                      >
                        إضافة الهدف
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setQuickAddOpen(true)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-dashed border-primary/50 bg-primary/5 px-3 text-[11.5px] font-semibold text-primary transition hover:bg-primary/10 active:scale-95"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>إضافة هدف أو مهمة حرة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode("settings")}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  >
                    <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                    <span>تخصيص الأقسام والخطط</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        /* Inline Settings Mode (Inside the exact same Goals card) */
        <div className="space-y-4 border-t border-border/70 px-3.5 py-3.5">
          {/* 1. App-Curated Level Plans A1–C2 */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                <h3 className="text-xs font-bold text-foreground">
                  خطط التطبيق الجاهزة حسب مستواك (A1 – C2)
                </h3>
              </div>
              <span className="text-[10.5px] text-muted-foreground">للمتعلم الجديد والمتقدم</span>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {CURATED_STUDY_PLANS.map((plan) => {
                const isLevelActive = config.levelCode === plan.levelCode;
                const isPlanSelected = config.planPresetId === plan.id;
                const localized = getLocalizedCefrLevel(plan.levelIndex, uiLang);
                return (
                  <button
                    key={plan.id}
                    type="button"
                    aria-pressed={isLevelActive}
                    onClick={() => {
                      selectPlanPreset(plan.id);
                      toast.success(`تم تفعيل ${plan.titleAr} (${plan.levelCode})`);
                    }}
                    className={cn(
                      "flex min-h-[50px] flex-col items-center justify-center rounded-xl border px-2 py-1 text-center transition active:scale-95",
                      isPlanSelected
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : isLevelActive
                          ? "border-primary/60 bg-primary/10 text-foreground"
                          : "border-border bg-background/60 text-foreground hover:bg-muted/60",
                    )}
                  >
                    <span className="font-display text-xs font-bold leading-none" dir="ltr">
                      {plan.levelCode}
                    </span>
                    <span
                      className={cn(
                        "mt-1 max-w-full truncate text-[10px] leading-none",
                        isPlanSelected ? "text-primary-foreground/90" : "text-muted-foreground",
                      )}
                    >
                      {localized.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {activePlan ? (
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">{activePlan.titleAr}:</span>{" "}
                {activePlan.subtitleAr}
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span>خطة مخصّصة على مستوى {config.levelCode}</span>
                <button
                  type="button"
                  onClick={() => {
                    const match = CURATED_STUDY_PLANS.find((p) => p.levelCode === config.levelCode);
                    if (match) {
                      selectPlanPreset(match.id);
                      toast.success(`تمت استعادة خطة ${match.levelCode} المقترحة`);
                    }
                  }}
                  className="font-semibold text-primary hover:underline"
                >
                  استعادة خطة {config.levelCode} المقترحة
                </button>
              </div>
            )}
          </div>

          {/* 2. Daily Study Capacity Customization (Core 5) */}
          <div className="border-t border-border/70 pt-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-foreground">قدرتك اليومية على الدراسة</h3>
              <span className="text-[10.5px] text-muted-foreground">
                {isWeekly ? "الهدف الأسبوعي = اليومي × 7" : "تظهر في عرض الكل"}
              </span>
            </div>

            <ul className="mt-2 divide-y divide-border/60 border-y border-border/60">
              {(Object.keys(TASK_LIMITS) as GoalTaskKey[]).map((key) => {
                const meta = TASK_LIMITS[key];
                const Icon = TASK_ICONS[key];
                const val = config.tasks[key];
                const effectiveWeekly = val * 7;
                return (
                  <li key={key} className="flex min-h-[48px] items-center justify-between gap-2.5 py-1.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-muted text-foreground/80">
                        <Icon className="size-3.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-foreground">{meta.labelAr}</p>
                        <p className="text-[10.5px] text-muted-foreground tabular-nums">
                          {val === 0
                            ? "غير مفعّل"
                            : isWeekly
                              ? `${val} يومياً · ${effectiveWeekly} أسبوعياً`
                              : `${val} ${val === 1 ? meta.unitSingular : meta.unitPlural} يومياً`}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={val <= meta.min}
                        onClick={() => updateTaskTarget(key, val - meta.step)}
                        aria-label={`إنقاص ${meta.labelAr}`}
                        className="grid size-9 place-items-center rounded-lg border border-border bg-background text-foreground transition hover:bg-muted active:scale-95 disabled:opacity-35"
                      >
                        <Minus className="size-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-7 text-center font-display text-xs font-bold tabular-nums text-foreground">
                        {val}
                      </span>
                      <button
                        type="button"
                        disabled={val >= meta.max}
                        onClick={() => updateTaskTarget(key, val + meta.step)}
                        aria-label={`زيادة ${meta.labelAr}`}
                        className="grid size-9 place-items-center rounded-lg border border-border bg-background text-foreground transition hover:bg-muted active:scale-95 disabled:opacity-35"
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* 3. Extra App Sections user can optionally add */}
          <div className="border-t border-border/70 pt-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-foreground">أقسام إضافية من التطبيق</h3>
              <span className="text-[10.5px] text-muted-foreground">أضف ما يناسبك بحرية</span>
            </div>

            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {EXTRA_GOAL_SECTIONS.filter((sec) => isEnglishLang || sec.key !== "school").map((sec) => {
                const Icon = EXTRA_ICONS[sec.key];
                const val = config.extraTasks[sec.key] ?? 0;
                return (
                  <div
                    key={sec.key}
                    className={cn(
                      "flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5",
                      val > 0
                        ? "border-primary/40 bg-primary/5"
                        : "border-border/70 bg-background/60",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Icon
                        className={cn("size-3.5 shrink-0", val > 0 ? "text-primary" : "text-muted-foreground")}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[11.5px] font-semibold text-foreground">{sec.labelAr}</p>
                        {val > 0 && (
                          <p className="text-[10px] text-muted-foreground tabular-nums">
                            {val} {val === 1 ? sec.unitSingular : sec.unitPlural} يومياً
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {val > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateExtraTaskTarget(sec.key, val - sec.step)}
                            aria-label={`إنقاص ${sec.labelAr}`}
                            className="grid size-7 place-items-center rounded-lg border border-border bg-background text-foreground transition hover:bg-muted active:scale-95"
                          >
                            <Minus className="size-3" aria-hidden="true" />
                          </button>
                          <span className="w-5 text-center font-display text-[11px] font-bold tabular-nums">
                            {val}
                          </span>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={val >= sec.max}
                        onClick={() => updateExtraTaskTarget(sec.key, val + sec.step)}
                        aria-label={`إضافة ${sec.labelAr}`}
                        className={cn(
                          "grid size-7 place-items-center rounded-lg border transition active:scale-95 disabled:opacity-35",
                          val === 0
                            ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
                            : "border-border bg-background text-foreground hover:bg-muted",
                        )}
                      >
                        <Plus className="size-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Free Custom User Goals ("المستخدم حر") */}
          <div className="border-t border-border/70 pt-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-foreground">إضافة أهداف أو أشياء أخرى بحرية</h3>
              <span className="text-[10.5px] text-muted-foreground">اكتب أي شيء يناسب خطتك</span>
            </div>

            <form onSubmit={handleCreateCustomGoal} className="mt-2 space-y-2 rounded-xl border border-border/80 bg-muted/30 p-2.5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="مثال: مشاهدة فيديو تعليمي، قراءة صفحة، كتابة 3 جمل..."
                  maxLength={80}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 text-xs outline-none placeholder:text-muted-foreground focus:border-primary"
                />
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={customTarget}
                    onChange={(e) =>
                      setCustomTarget(Math.max(1, Math.min(200, Number(e.target.value) || 1)))
                    }
                    aria-label="الهدف اليومي"
                    className="h-9 w-16 rounded-lg border border-border bg-background px-2 text-center font-display text-xs font-bold tabular-nums outline-none"
                  />
                  <input
                    type="text"
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value)}
                    placeholder="الوحدة"
                    maxLength={20}
                    aria-label="الوحدة"
                    className="h-9 w-20 rounded-lg border border-border bg-background px-2 text-xs outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <select
                  value={customHref}
                  onChange={(e) => setCustomHref(e.target.value)}
                  aria-label="ربط بقسم"
                  className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-2 text-[11px] text-foreground outline-none sm:max-w-[220px]"
                >
                  {SHORTCUT_OPTIONS.filter((opt) => isEnglishLang || opt.href !== "/school").map((opt) => (
                    <option key={opt.href || "none"} value={opt.href}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!customTitle.trim()}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground transition active:scale-95 disabled:opacity-45"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span>إضافة</span>
                </button>
              </div>
            </form>

            {config.customGoals.length > 0 && (
              <ul className="mt-2 divide-y divide-border/60 rounded-xl border border-border/60 px-2.5">
                {config.customGoals.map((cg) => (
                  <li key={cg.id} className="flex min-h-[44px] items-center justify-between gap-2 py-1.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">{cg.title}</p>
                      <p className="text-[10.5px] text-muted-foreground tabular-nums">
                        {cg.target} {cg.unit} يومياً
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={cg.target <= 1}
                        onClick={() => updateCustomGoalTarget(cg.id, cg.target - 1)}
                        aria-label={`إنقاص ${cg.title}`}
                        className="grid size-7 place-items-center rounded-lg border border-border bg-background text-foreground disabled:opacity-35"
                      >
                        <Minus className="size-3" aria-hidden="true" />
                      </button>
                      <span className="w-6 text-center font-display text-[11px] font-bold tabular-nums">
                        {cg.target}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCustomGoalTarget(cg.id, cg.target + 1)}
                        aria-label={`زيادة ${cg.title}`}
                        className="grid size-7 place-items-center rounded-lg border border-border bg-background text-foreground"
                      >
                        <Plus className="size-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          removeCustomGoal(cg.id);
                          toast.success("تم حذف الهدف");
                        }}
                        aria-label={`حذف ${cg.title}`}
                        className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 5. Daily / Weekly XP Target */}
          <div className="border-t border-border/70 pt-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-foreground">
                {isWeekly ? "هدف نقاط الخبرة الأسبوعي (XP)" : "هدف نقاط الخبرة اليومي (XP)"}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateConfig(
                      isWeekly
                        ? { weeklyXpTarget: Math.max(100, config.weeklyXpTarget - xpStep) }
                        : { dailyXpTarget: Math.max(20, config.dailyXpTarget - xpStep) },
                    )
                  }
                  aria-label="إنقاص هدف XP"
                  className="grid size-8 place-items-center rounded-lg border border-border bg-background text-foreground transition hover:bg-muted active:scale-95"
                >
                  <Minus className="size-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-[62px] text-center font-display text-xs font-bold tabular-nums text-foreground" dir="ltr">
                  {activeXpTarget} XP
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateConfig(
                      isWeekly
                        ? { weeklyXpTarget: Math.min(7000, config.weeklyXpTarget + xpStep) }
                        : { dailyXpTarget: Math.min(1000, config.dailyXpTarget + xpStep) },
                    )
                  }
                  aria-label="زيادة هدف XP"
                  className="grid size-8 place-items-center rounded-lg border border-border bg-background text-foreground transition hover:bg-muted active:scale-95"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {xpPresets.map((preset) => {
                const active = activeXpTarget === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      updateConfig(
                        isWeekly ? { weeklyXpTarget: preset } : { dailyXpTarget: preset },
                      )
                    }
                    className={cn(
                      "min-h-[34px] rounded-lg border px-2.5 font-display text-[11px] font-semibold tabular-nums transition active:scale-95 whitespace-nowrap",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background/60 text-foreground hover:bg-muted/60",
                    )}
                    dir="ltr"
                  >
                    {preset.toLocaleString("en")} XP
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setMode("overview");
              setShowAll(true);
              toast.success("تم حفظ خطة دروس اليوم وأهدافك");
            }}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition hover:opacity-95 active:scale-[0.99]"
          >
            <Check className="size-4" aria-hidden="true" />
            <span>حفظ وعرض الخيارات</span>
          </button>
        </div>
      )}
    </section>
  );
}
