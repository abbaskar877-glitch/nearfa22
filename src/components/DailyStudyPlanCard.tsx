import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Clock,
  Compass,
  Crown,
  Eye,
  EyeOff,
  Globe,
  Headphones,
  LoaderCircle,
  MessageSquareText,
  Route,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAchievements } from "../lib/achievements";
import { useAuth } from "../lib/auth";
import { isDeveloperAdmin } from "../lib/communityStories";
import {
  APP_EVENTS_CHANGE_EVENT,
  computeEventMetricValue,
  EVENT_CATEGORY_META,
  EVENT_THEME_PALETTES,
  formatEventCountdownAr,
  formatEventRewardLabel,
  getCachedAppEvents,
  getCachedEventProgress,
  getEventRewardAssetSrc,
  listAppEvents,
  type AppEventConfig,
} from "../lib/eventsStore";
import {
  CURATED_STUDY_PLANS,
  type GoalTaskKey,
  type useGoals,
} from "../lib/goals";
import { useDailyMissionClaims } from "../lib/goalsRewards";
import { readNiHidden, subscribeNiVisibility, writeNiHidden } from "../lib/niCompanion";
import { usePrefs } from "../lib/prefs";
import {
  fetchTodayTop300,
  formatLeaderboardHours,
  type LeaderboardEntry,
} from "../lib/realStudyTracker";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import { cn } from "../lib/utils";
import { EventBannerFrame } from "./EventBannerArt";
import { HowToUseButton } from "./SectionHowToUseGuide";
import { UserAvatar } from "./UserAvatar";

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
 * Compact, refined "خطة الدراسة اليومية" hub:
 * - Full-width title + level badge + subtitle with utility pills cleanly below
 * - 3 shimmering tabs (dev mode): المهام اليومية | الأحداث (max 3) | التوب (Top 100 real profiles)
 * - Compact XP progress bar and crisp daily task rows with claim prompt bar → /goals
 */
export function DailyStudyPlanCard({ goals, className }: DailyStudyPlanCardProps) {
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const { summary } = useAchievements(prefs.active);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [activeSlot, setActiveSlot] = useState<"daily" | "events" | "top">("daily");
  const [niHidden, setNiHidden] = useState<boolean>(() => readNiHidden());
  const [devEvents, setDevEvents] = useState<AppEventConfig[]>(() =>
    getCachedAppEvents(isDev, user),
  );

  // Lazy Top 100 leaderboard preview state
  const [topEntries, setTopEntries] = useState<LeaderboardEntry[]>([]);
  const [myTopEntry, setMyTopEntry] = useState<LeaderboardEntry | null>(null);
  const [topLoaded, setTopLoaded] = useState(false);
  const [topLoading, setTopLoading] = useState(false);
  const [topError, setTopError] = useState<string | null>(null);

  useEffect(() => {
    setNiHidden(readNiHidden());
    return subscribeNiVisibility(setNiHidden);
  }, []);

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (active) setDevEvents(getCachedAppEvents(isDev, user));
    };
    void listAppEvents(user, isDev).then(({ events }) => {
      if (active) setDevEvents(events);
    });
    window.addEventListener(APP_EVENTS_CHANGE_EVENT, sync);
    return () => {
      active = false;
      window.removeEventListener(APP_EVENTS_CHANGE_EVENT, sync);
    };
  }, [isDev, user]);

  useEffect(() => {
    if (activeSlot !== "top" || topLoaded || topLoading) return;
    let active = true;
    setTopLoading(true);
    setTopError(null);
    void fetchTodayTop300()
      .then((res) => {
        if (!active) return;
        setTopEntries(res.entries.slice(0, 100));
        setMyTopEntry(res.myEntry);
        setTopLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setTopError(isAr ? "تعذّر تحميل الترتيب الآن" : "Couldn't load leaderboard");
      })
      .finally(() => {
        if (active) setTopLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeSlot, topLoaded, topLoading, isAr]);

  const activePlan = goals.activePlan;
  const levelCode = goals.config.levelCode;
  const overallPct = Math.max(0, Math.min(100, goals.overallPct));
  const taskItems = goals.taskItems;
  const claims = useDailyMissionClaims(taskItems);
  const nowMs = Date.now();
  const activeEvents = devEvents.filter(
    (e) => e.status === "published" && e.endsAt > nowMs,
  );
  const previewEvents = (activeEvents.length > 0 ? activeEvents : devEvents).slice(0, 3);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[24px] border border-[#9E6E46]/35 bg-[#F7F1E3] p-3.5 shadow-[0_14px_32px_-20px_rgba(59,37,24,0.28)] sm:p-4",
        className,
      )}
    >
      {/* Top Row: Full-Width Compass Emblem + Title + Level Badge + Subtitle (Zero Truncation) */}
      <div className="relative z-10 flex items-center gap-2.5">
        <div className="grid size-9 shrink-0 place-items-center rounded-[12px] border border-[#C99B63]/50 bg-gradient-to-br from-[#6B462B] to-[#362014] text-[#F1CFA0] shadow-[0_6px_14px_-8px_rgba(59,37,24,0.55),inset_0_1px_0_rgba(255,255,255,0.18)] sm:size-10">
          <Compass className="size-4.5 sm:size-5" strokeWidth={1.9} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="font-display text-[14px] font-extrabold leading-tight text-[#3B2518] sm:text-[15.5px]">
              {isAr ? "خطة الدراسة اليومية" : "Daily Study Plan"}
            </h3>
            <span
              dir="ltr"
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#A8764A] px-2 py-[2px] font-display text-[9.5px] font-extrabold leading-none text-[#FAF6EE]"
            >
              {levelCode}
            </span>
          </div>
          <p className="mt-0.5 text-[10.5px] font-medium leading-tight text-[#755B4A]">
            {claims.todaySpec.isWeeklySchedule
              ? `جدول الأسبوع · ${claims.todaySpec.dayLabelAr}`
              : activePlan
                ? activePlan.titleAr
                : isAr
                  ? "خطة مخصصة حسب مستواك"
                  : "Custom daily plan"}
          </p>
        </div>
      </div>

      {/* Horizontal Utility Pills Row cleanly placed BELOW Title/Subtitle */}
      <div className="relative z-10 mt-2.5 flex flex-wrap items-center gap-1.5 border-b border-[#9E6E46]/15 pb-2.5">
        <HowToUseButton
          sectionId="daily-plan"
          className="h-[25px] justify-center px-2.5 text-[9.5px]"
        />
        <button
          type="button"
          aria-pressed={!niHidden}
          onClick={() => writeNiHidden(!niHidden)}
          className={cn(
            "inline-flex h-[25px] items-center justify-center gap-1 rounded-full border px-2.5 text-[9.5px] font-bold leading-none transition active:scale-95 whitespace-nowrap",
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
            "inline-flex h-[25px] items-center justify-center gap-1 rounded-full border px-2.5 text-[9.5px] font-bold leading-none transition active:scale-95 whitespace-nowrap",
            pickerOpen
              ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
              : "border-[#C9A27C]/70 bg-[#FAF6EE] text-[#3B2518] hover:border-[#4A3222]",
          )}
        >
          <span>{isAr ? "تعديل المستوى" : "Level"}</span>
          {pickerOpen ? (
            <ChevronUp className="size-3 shrink-0" />
          ) : (
            <ChevronDown className="size-3 shrink-0" />
          )}
        </button>
      </div>

      {/* Expandable Inline Level & Plan Switcher (A1..C2) */}
      {pickerOpen && (
        <div className="relative z-10 mt-2.5 rounded-2xl border border-[#9E6E46]/30 bg-[#FAF6EE] p-2.5">
          <div className="mb-2 flex items-center gap-1.5 text-[10.5px] font-bold text-[#3B2518]">
            <Sparkles className="size-3 text-[#9E6E46]" />
            <span>
              {isAr
                ? "اختر مستواك وتتحدّث مهمات اليوم تلقائياً"
                : "Choose your level to update today's tasks"}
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
                    "flex flex-col items-center rounded-xl border px-2 py-1.5 text-center transition active:scale-95",
                    isSelected
                      ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE] shadow-xs"
                      : "border-[#9E6E46]/30 bg-[#F7F1E3] text-[#3B2518] hover:border-[#4A3222]",
                  )}
                >
                  <span dir="ltr" className="font-display text-[11.5px] font-extrabold leading-none">
                    {plan.levelCode}
                  </span>
                  <span
                    className={cn(
                      "mt-1 font-mono text-[9px] font-semibold tabular-nums",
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

      {/* 3-Slot Shimmering Bar: المهام اليومية | الأحداث | التوب */}
      <div
        role="tablist"
        aria-label="المهام والأحداث والتوب"
        className="relative z-10 mt-2.5 grid grid-cols-3 gap-1.5 rounded-[16px] border border-[#9E6E46]/30 bg-[#EFE4D0] p-1"
      >
          <button
            type="button"
            role="tab"
            aria-selected={activeSlot === "daily"}
            onClick={() => setActiveSlot("daily")}
            className={cn(
              "events-shimmer inline-flex min-h-[36px] items-center justify-center gap-1 rounded-[12px] border px-1.5 text-[10.5px] font-extrabold transition active:scale-[0.98] whitespace-nowrap",
              activeSlot === "daily"
                ? "border-[#6A4A32] bg-[#4A3222] text-[#FAF6EE] shadow-xs"
                : "border-[#C9A27C]/60 bg-[#FAF6EE] text-[#4A3222] hover:border-[#4A3222]",
            )}
          >
            <Compass className="relative z-10 size-3.5 shrink-0" />
            <span className="relative z-10 truncate">
              {isAr ? "المهام اليومية" : "Daily"}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSlot === "events"}
            onClick={() => setActiveSlot("events")}
            className={cn(
              "events-shimmer inline-flex min-h-[36px] items-center justify-center gap-1 rounded-[12px] border px-1.5 text-[10.5px] font-extrabold transition active:scale-[0.98] whitespace-nowrap",
              activeSlot === "events"
                ? "border-[#E3B56C] bg-gradient-to-l from-[#8D4325] via-[#A85630] to-[#6E2F1A] text-[#FFF8EC] shadow-[0_8px_18px_-10px_rgba(141,67,37,0.75)]"
                : "border-[#D8A559]/75 bg-gradient-to-l from-[#FDE8BA] via-[#FBE09F] to-[#F7D286] text-[#5C2D12] shadow-[0_6px_14px_-10px_rgba(184,114,32,0.5)] hover:brightness-[1.03]",
            )}
          >
            <CalendarClock className="relative z-10 size-3.5 shrink-0" />
            <span className="relative z-10 truncate">{isAr ? "الأحداث" : "Events"}</span>
            {activeEvents.length > 0 && (
              <span
                dir="ltr"
                className={cn(
                  "relative z-10 inline-flex h-[16px] min-w-[16px] shrink-0 items-center justify-center rounded-full px-1 font-mono text-[9px] font-black leading-none tabular-nums",
                  activeSlot === "events"
                    ? "bg-[#FCEBD0] text-[#6E2F1A]"
                    : "bg-[#6E2F1A] text-[#FFF8EC]",
                )}
              >
                {activeEvents.length}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSlot === "top"}
            onClick={() => setActiveSlot("top")}
            className={cn(
              "events-shimmer inline-flex min-h-[36px] items-center justify-center gap-1 rounded-[12px] border px-1.5 text-[10.5px] font-extrabold transition active:scale-[0.98] whitespace-nowrap",
              activeSlot === "top"
                ? "border-[#C99B63] bg-gradient-to-l from-[#7C4F20] via-[#9C6828] to-[#5E3A14] text-[#FFF8EC] shadow-xs"
                : "border-[#C9A27C]/65 bg-gradient-to-l from-[#F6ECD7] via-[#FAF3E4] to-[#EFE2C6] text-[#4A3222] hover:border-[#9E6E46]",
            )}
          >
            <Trophy className="relative z-10 size-3.5 shrink-0" />
            <span className="relative z-10 truncate">{isAr ? "التوب" : "Top 100"}</span>
          </button>
        </div>

      {/* TAB: EVENTS (max 3 compact cards on HomePage) */}
      {activeSlot === "events" ? (
        <div className="relative z-10 mt-3 space-y-2">
          {previewEvents.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-[#C99B63]/70 bg-[#FAF6EE] px-4 py-5 text-center">
              <Sparkles className="mx-auto size-6 text-[#B07A3F]" />
              <p className="mt-1.5 font-display text-[12.5px] font-extrabold text-[#3B2518]">
                {isDev ? "لا توجد أحداث مضافة بعد" : "لا توجد أحداث حالياً"}
              </p>
              <p className="mt-0.5 text-[10.5px] font-medium text-[#755B4A]">
                {isDev
                  ? "افتح مصمّم الأحداث لإنشاء حدث مخصّص واختيار شكله وجوائزه."
                  : "ستظهر هنا الأحداث اليومية والأسبوعية فور إطلاقها!"}
              </p>
              {isDev && (
                <Link
                  to="/dev/events"
                  className="mt-3 inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-[#4A3222] px-3.5 text-[11px] font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-95"
                >
                  <span>تصميم أول حدث</span>
                  <ArrowLeft className="size-3" />
                </Link>
              )}
            </div>
          ) : (
            previewEvents.map((ev) => {
              const pal = EVENT_THEME_PALETTES[ev.theme] ?? EVENT_THEME_PALETTES.terracotta;
              const cd = formatEventCountdownAr(ev.startsAt, ev.endsAt, nowMs);
              const prog = getCachedEventProgress(ev.id, user);
              const maxPts = Math.max(
                1,
                ev.milestones.length > 0
                  ? Math.max(...ev.milestones.map((m) => m.pointsRequired))
                  : ev.missions.reduce((s, m) => s + m.points, 0),
              );
              const pct = Math.max(
                0,
                Math.min(100, Math.round((prog.earnedEventPoints / maxPts) * 100)),
              );
              const firstMission = ev.missions[0];
              const missionVal = firstMission
                ? computeEventMetricValue(firstMission.metric, summary, prog.checkins)
                : 0;
              const firstReward = ev.milestones[0]?.reward;
              const accentColor = ev.decor.customAccent || pal.accent;

              return (
                <Link
                  key={ev.id}
                  to={`/events/${encodeURIComponent(ev.id)}`}
                  className="block transition active:scale-[0.99]"
                >
                  <EventBannerFrame
                    theme={ev.theme}
                    decor={ev.decor}
                    className="rounded-[18px] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-1.5 py-[2px] text-[9px] font-extrabold"
                            style={{ backgroundColor: "rgba(250,244,232,0.9)", color: "#3B2518" }}
                          >
                            <Clock className="size-2.5 text-[#8D5B34]" />
                            {cd.text}
                          </span>
                          {ev.eventType === "global" && (
                            <span
                              className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-[2px] text-[9px] font-extrabold"
                              style={{ backgroundColor: accentColor, color: "#3B2518" }}
                            >
                              <Globe className="size-2.5" />
                              {EVENT_CATEGORY_META.global.shortAr}
                            </span>
                          )}
                          {ev.status === "draft" && (
                            <span className="rounded-full bg-black/35 px-1.5 py-[2px] text-[9px] font-bold text-[#FCEBD0]">
                              مسودة
                            </span>
                          )}
                        </div>
                        <h4 className="mt-1 truncate font-display text-[13px] font-black leading-snug drop-shadow-xs">
                          {ev.title}
                        </h4>
                        <p className="mt-0.5 line-clamp-1 text-[10px] font-semibold opacity-90">
                          {ev.subtitle}
                        </p>
                      </div>
                      <img
                        src={getEventRewardAssetSrc(ev.decor.coverAsset)}
                        alt=""
                        className="size-10 shrink-0 object-contain drop-shadow-md"
                      />
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/25 ring-1 ring-white/15">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.max(pct > 0 ? 8 : 4, pct)}%`,
                            backgroundColor: accentColor,
                          }}
                        />
                      </div>
                      <span dir="ltr" className="font-mono text-[9.5px] font-extrabold tabular-nums">
                        {firstMission
                          ? `${Math.min(missionVal, firstMission.target)}/${firstMission.target}`
                          : `${pct}%`}
                      </span>
                      {firstReward && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-1.5 py-[2px] text-[9px] font-extrabold whitespace-nowrap"
                          style={{ backgroundColor: pal.chipBg, color: pal.accentSoft }}
                        >
                          {formatEventRewardLabel(firstReward)}
                        </span>
                      )}
                    </div>
                  </EventBannerFrame>
                </Link>
              );
            })
          )}

          {/* Bottom links in Events preview */}
          <div className="flex items-center justify-between gap-2 border-t border-[#9E6E46]/25 pt-2">
            <Link
              to="/events"
              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#3B2518] transition hover:text-[#9E6E46]"
            >
              <span>{isDev ? "عرض كل الأحداث وتخصيصها" : "عرض كل الأحداث"}</span>
              <ChevronLeft className="size-3.5 text-[#9E6E46]" strokeWidth={2.4} />
            </Link>
            {isDev && (
              <Link
                to="/dev/events"
                className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#8D4325] transition hover:text-[#3B2518]"
              >
                <span>إدارة الأحداث</span>
                <ChevronLeft className="size-3" strokeWidth={2.4} />
              </Link>
            )}
          </div>
        </div>
      ) : activeSlot === "top" ? (
        /* TAB: TOP 100 LIVE PREVIEW */
        <div className="relative z-10 mt-3 space-y-2">
          <div className="flex items-center justify-between rounded-[14px] bg-gradient-to-l from-[#3B2518] via-[#4E3120] to-[#633E25] px-3 py-2 text-[#FAF6EE]">
            <div className="flex items-center gap-1.5">
              <Crown className="size-3.5 text-[#F3C37A]" />
              <span className="text-[11px] font-extrabold">
                {isAr ? "أفضل 100 متعلّم اليوم" : "Top 100 Today"}
              </span>
            </div>
            {myTopEntry && (
              <span className="rounded-full bg-[#F3C37A]/20 px-2 py-0.5 text-[9.5px] font-extrabold text-[#F3C37A] tabular-nums">
                {isAr ? `مركزك #${myTopEntry.rank}` : `Rank #${myTopEntry.rank}`}
              </span>
            )}
          </div>

          {topLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-[16px] border border-[#C9A27C]/45 bg-[#FAF6EE] py-8 text-[11px] font-bold text-[#755B4A]">
              <LoaderCircle className="size-4 animate-spin text-[#9E6E46]" />
              <span>{isAr ? "جارٍ تحميل التوب 100..." : "Loading Top 100..."}</span>
            </div>
          ) : topError ? (
            <div className="rounded-[16px] border border-dashed border-[#C9A27C]/60 bg-[#FAF6EE] px-4 py-6 text-center text-[11px] font-bold text-[#755B4A]">
              {topError}
            </div>
          ) : topEntries.length === 0 ? (
            <div className="rounded-[16px] border border-dashed border-[#C9A27C]/60 bg-[#FAF6EE] px-4 py-6 text-center text-[11px] font-bold text-[#755B4A]">
              {isAr ? "لا توجد مشاركات مسجّلة اليوم بعد" : "No entries yet today"}
            </div>
          ) : (
            <div className="max-h-[290px] space-y-1.5 overflow-y-auto pe-0.5">
              {topEntries.map((entry) => {
                const isMe = myTopEntry && entry.userId === myTopEntry.userId;
                const medalClass =
                  entry.rank === 1
                    ? "bg-[#E6B44C] text-[#3B2518] border-[#C99124]"
                    : entry.rank === 2
                      ? "bg-[#D8D6D0] text-[#3B2518] border-[#A8A49B]"
                      : entry.rank === 3
                        ? "bg-[#D09563] text-[#FAF6EE] border-[#A66E3E]"
                        : "bg-[#EFE4D0] text-[#5E3B22] border-[#C9A27C]/40";

                return (
                  <div
                    key={`${entry.userId}-${entry.rank}`}
                    className={cn(
                      "flex items-center gap-2 rounded-[13px] border px-2.5 py-1.5 transition",
                      isMe
                        ? "border-[#9E6E46] bg-[#EFE3CC]"
                        : "border-[#C9A27C]/40 bg-[#FAF6EE]",
                    )}
                  >
                    <span
                      dir="ltr"
                      className={cn(
                        "inline-flex h-6 min-w-[26px] shrink-0 items-center justify-center rounded-full border px-1 font-mono text-[9.5px] font-black tabular-nums",
                        medalClass,
                      )}
                    >
                      #{entry.rank}
                    </span>

                    <UserAvatar
                      src={entry.avatarUrl}
                      name={entry.displayName}
                      className="size-7 border border-[#C9A27C]/50"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1 truncate text-[11.5px] font-extrabold text-[#3B2518]">
                        <span className="truncate">{entry.displayName}</span>
                        {isMe && (
                          <span className="shrink-0 rounded-full bg-[#4A3222] px-1.5 py-[1px] text-[8.5px] font-bold text-[#FAF6EE]">
                            {isAr ? "أنت" : "You"}
                          </span>
                        )}
                      </p>
                    </div>

                    <span
                      dir="ltr"
                      className="shrink-0 rounded-full bg-[#EFE4D0] px-2 py-0.5 font-mono text-[9.5px] font-extrabold text-[#5E3B22] tabular-nums"
                    >
                      {formatLeaderboardHours(entry.activeSeconds)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-[#9E6E46]/25 pt-2">
            <Link
              to="/top-300"
              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#3B2518] transition hover:text-[#9E6E46]"
            >
              <span>{isAr ? "فتح قائمة التوب الكاملة" : "Open full leaderboard"}</span>
              <ChevronLeft className="size-3.5 text-[#9E6E46]" strokeWidth={2.4} />
            </Link>
            <span className="text-[10px] font-semibold text-[#755B4A] tabular-nums">
              {topEntries.length > 0 ? `${topEntries.length} / 100` : ""}
            </span>
          </div>
        </div>
      ) : (
        /* TAB: DAILY TASKS (Refined compact typography + bottom claim prompt) */
        <>
          <div className="relative z-10 mt-3 rounded-[15px] bg-gradient-to-l from-[#362014] via-[#452A1B] to-[#523320] px-3.5 py-2.5 text-[#FAF6EE] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-extrabold">
              <span className="tabular-nums">
                {isAr
                  ? `أنجزت ${goals.completedTasksCount} من ${goals.totalTasksCount} مهمات اليوم`
                  : `Completed ${goals.completedTasksCount} of ${goals.totalTasksCount} today`}
              </span>
              <span dir="ltr" className="font-mono text-[10.5px] text-[#F3C37A] tabular-nums">
                {goals.activeXp} / {goals.activeXpTarget} XP
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#24140B]/70 ring-1 ring-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#E8B67A] via-[#C98E52] to-[#9E6E46] shadow-[0_0_8px_rgba(232,182,122,0.45)] transition-all duration-700"
                  style={{ width: `${Math.max(overallPct > 0 ? 6 : 3, overallPct)}%` }}
                />
              </div>
              <span
                dir="ltr"
                className="inline-flex min-w-[36px] items-center justify-center rounded-full bg-[#A8764A] px-2 py-[2px] font-mono text-[9.5px] font-extrabold text-[#FAF6EE] tabular-nums"
              >
                {overallPct}%
              </span>
            </div>
          </div>

          {taskItems.length > 0 && (
            <div className="relative z-10 mt-2.5 space-y-2">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-5 bottom-5 start-[17.5px] border-s-[1.5px] border-dashed border-[#9E6E46]/50"
              />

              {taskItems.slice(0, 4).map((task) => {
                const meta = TASK_ICON_MAP[task.key] ?? { icon: Route, darkCircle: true };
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
                return (
                  <div key={task.key} className="relative flex items-center gap-2">
                    <span
                      className={cn(
                        "relative z-10 grid size-9 shrink-0 place-items-center rounded-full border-[1.5px] shadow-xs",
                        task.done
                          ? "border-[#3E7B58] bg-[#3E7B58] text-[#FAF6EE]"
                          : meta.darkCircle
                            ? "border-[#FAF6EE] bg-[#4A3222] text-[#FAF6EE] ring-1 ring-[#4A3222]/75"
                            : "border-[#FAF6EE] bg-[#A8764A] text-[#FAF6EE] ring-1 ring-[#9E6E46]/70",
                      )}
                    >
                      {task.done ? (
                        <CheckCircle2 className="size-4" strokeWidth={2.3} />
                      ) : meta.badge ? (
                        <span className="border-b border-[#FAF6EE] pb-[1px] font-display text-[11px] font-extrabold leading-none">
                          {meta.badge}
                        </span>
                      ) : (
                        <Icon className="size-4" strokeWidth={2} />
                      )}
                    </span>

                    <div
                      className={cn(
                        "flex min-w-0 flex-1 items-center justify-between gap-2 rounded-[14px] border px-2.5 py-2 transition",
                        task.done
                          ? "border-[#3E7B58]/35 bg-[#EDF4EE]"
                          : "border-[#C9A27C]/50 bg-[#FAF6EE]",
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="truncate font-display text-[12px] font-extrabold leading-tight text-[#3B2518]">
                            {task.target} {task.unitLabel}
                          </p>
                          {(totalTaskXp > 0 || hasBonusAsset) && (
                            <span
                              dir="ltr"
                              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EFE3CC] px-1.5 py-[1px] font-mono text-[9px] font-extrabold text-[#6E4212] tabular-nums"
                            >
                              {hasBonusAsset && (
                                <img
                                  src={getEventRewardAssetSrc(rewardSpec.bonusKind)}
                                  alt=""
                                  className="size-3 object-contain"
                                />
                              )}
                              {totalTaskXp > 0 ? `+${totalTaskXp} XP` : `×${rewardSpec.bonusAmount}`}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E5D7C0]">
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
                            className="shrink-0 font-mono text-[9.5px] font-bold text-[#755B4A] tabular-nums"
                          >
                            {task.current}/{task.target}
                          </span>
                        </div>
                      </div>

                      <Link
                        to={task.done && !isClaimed ? "/goals" : task.href}
                        className={cn(
                          "inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-full px-2.5 text-[10.5px] font-extrabold transition active:scale-95 whitespace-nowrap",
                          task.done && !isClaimed
                            ? "events-shimmer bg-gradient-to-l from-[#C98A32] to-[#9E651B] text-[#FFF8EC]"
                            : task.done
                              ? "bg-[#3E7B58] text-[#FAF6EE] hover:bg-[#326447]"
                              : "bg-[#4A3222] text-[#FAF6EE] hover:bg-[#3B2518]",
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
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Compact Bottom XP / Reward Claim Prompt Bar → /goals */}
          {claims.hasClaimable && (
            <div className="relative z-10 mt-2.5 flex items-center justify-between gap-2 rounded-[14px] border border-[#D8A559]/75 bg-gradient-to-l from-[#FDF0D1] via-[#FAF2DE] to-[#F7E3B4] px-2.5 py-2 shadow-xs">
              <div className="flex min-w-0 items-center gap-2">
                <img
                  src={REWARD_ASSETS.xpBadge}
                  alt=""
                  className="size-6 shrink-0 object-contain drop-shadow-xs"
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-[11px] font-black leading-tight text-[#4A2B12]">
                    {claims.claimableTotalXp > 0
                      ? isAr
                        ? `+${claims.claimableTotalXp} XP جاهز للاستلام`
                        : `+${claims.claimableTotalXp} XP ready`
                      : isAr
                        ? "مكافآت يومية جاهزة للاستلام"
                        : "Daily rewards ready"}
                  </p>
                  <p className="truncate text-[9.5px] font-semibold text-[#7A542B]">
                    {isAr
                      ? `${claims.claimableTasks.length + claims.claimableMilestones.length} مكافأة بانتظارك`
                      : "Open missions to claim"}
                  </p>
                </div>
              </div>
              <Link
                to="/goals"
                className="events-shimmer inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-[#4A3222] px-3 text-[10.5px] font-extrabold text-[#FFF8EC] transition hover:bg-[#3B2518] active:scale-95 whitespace-nowrap"
              >
                <span className="relative z-10">{isAr ? "إجمع" : "Claim"}</span>
                <ArrowLeft className="relative z-10 size-3" strokeWidth={2.4} />
              </Link>
            </div>
          )}

          {/* Footer Link */}
          <div className="relative z-10 mt-2.5 flex items-center justify-between gap-2 border-t border-[#9E6E46]/25 pt-2">
            <Link
              to="/goals"
              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#3B2518] transition hover:text-[#9E6E46]"
            >
              <span>{isAr ? "صفحة المهام وتخصيص الخطة" : "Missions & full plan"}</span>
              <ChevronLeft className="size-3.5 text-[#9E6E46]" strokeWidth={2.4} />
            </Link>

            {taskItems.length > 4 && (
              <span className="truncate text-[10px] font-medium text-[#755B4A]">
                + {taskItems[4].target} {taskItems[4].unitLabel}
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
