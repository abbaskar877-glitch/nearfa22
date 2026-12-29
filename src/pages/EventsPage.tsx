import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Crown,
  LoaderCircle,
  Lock,
  Palette,
  RefreshCw,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { EventBannerFrame } from "../components/EventBannerArt";
import { EventDetailView } from "../components/EventDetailView";
import { useAchievements } from "../lib/achievements";
import { useAuth } from "../lib/auth";
import { sanitizeUserFacingErrorAr } from "../lib/firebase";
import { useDevUserPreview, useNirPassVisibility } from "../lib/communityStories";
import {
  APP_EVENTS_CHANGE_EVENT,
  claimEventMilestone,
  claimEventMission,
  computeEventMetricValue,
  EVENT_THEME_PALETTES,
  formatEventCountdownAr,
  formatEventRewardLabel,
  getCachedAppEvents,
  getCachedEventProgress,
  getEventRewardAssetSrc,
  joinAppEvent,
  listAppEvents,
  loadUserEventProgress,
  pushCollectiveContributionIfNeeded,
  recordEventCheckin,
  resolveEventForToday,
  syncAndLoadCollectiveStats,
  type AppEventConfig,
  type CollectiveStats,
  type EventMilestoneConfig,
  type EventMissionConfig,
  type UserEventProgress,
} from "../lib/eventsStore";
import { useLevelProgress } from "../lib/levelSystem";
import type { ChestLootOutcome } from "../lib/nirPass";
import { usePrefs } from "../lib/prefs";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import { useStageKeys } from "../lib/stageKeys";
import { cn } from "../lib/utils";

const LazyWardrobeSheet = lazy(() =>
  import("../components/CompanionWardrobeSheet").then((m) => ({
    default: m.CompanionWardrobeSheet,
  })),
);

function ChestRevealModal({
  loot,
  onClose,
}: {
  loot: ChestLootOutcome;
  onClose: () => void;
}) {
  const chestSrc =
    loot.chestTier === "golden" || loot.chestTier === "legend_vault"
      ? REWARD_ASSETS.chestGolden
      : loot.chestTier === "epic"
        ? REWARD_ASSETS.chestEpic
        : REWARD_ASSETS.chestStandard;

  const rewardSrc =
    loot.primaryKind === "gems"
      ? "/assets/aistudio/1798115625759_cd0aa159.webp"
      : loot.primaryKind === "golden_keys"
        ? REWARD_ASSETS.keyGolden
        : loot.primaryKind === "normal_keys"
          ? REWARD_ASSETS.keyNormal
          : REWARD_ASSETS.xpBadge;

  return (
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-[#1F120A]/65 p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="فتح الصندوق"
    >
      <div className="keep-cream-ink relative w-full max-w-xs overflow-hidden rounded-[26px] border border-[#C99B63]/60 bg-[#FAF6EE] p-6 text-center shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute end-3 top-3 grid size-8 place-items-center rounded-full bg-[#EFE3CC] text-[#4A3222]"
        >
          <X className="size-4" />
        </button>

        <img src={chestSrc} alt="" className="mx-auto size-24 object-contain drop-shadow-md" />
        <p className="mt-2 font-display text-base font-black text-[#3B2518]">{loot.headlineAr}</p>
        <p className="mt-1 text-xs font-semibold text-[#755B4A]">مبروك! حصلت من الصندوق على:</p>

        <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-[#E3C184] bg-[#FDF1D4] px-4 py-3">
          <img src={rewardSrc} alt="" className="size-8 object-contain" />
          <span className="font-display text-lg font-black text-[#3B2518]">
            {loot.items.join(" · ")}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 h-11 w-full rounded-full bg-[#4A3222] text-sm font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-95"
        >
          حسناً
        </button>
      </div>
    </div>
  );
}

/**
 * Redesigned Events Hub + Event Detail Screen (currently developer-only).
 * Driven entirely by live Firestore events configured in /dev/events.
 */
export function EventsPage() {
  const { eventId } = useParams<{ eventId?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [prefs] = usePrefs();
  const { summary } = useAchievements(prefs.active);
  const keys = useStageKeys();
  const levelProgress = useLevelProgress();

  const { isDev } = useDevUserPreview(user);
  const { visible: showNirPass } = useNirPassVisibility(user);

  const [tab, setTab] = useState<"current" | "upcoming">("current");
  const [events, setEvents] = useState<AppEventConfig[]>(() =>
    getCachedAppEvents(isDev, user),
  );
  const [progressMap, setProgressMap] = useState<Record<string, UserEventProgress>>({});
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [chestLoot, setChestLoot] = useState<ChestLootOutcome | null>(null);
  const [collectiveStats, setCollectiveStats] = useState<CollectiveStats | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const { events: list } = await listAppEvents(user, isDev);
      setEvents(list);
      const entries = await Promise.all(
        list.map(async (ev) => [ev.id, await loadUserEventProgress(user, ev.id)] as const),
      );
      setProgressMap(Object.fromEntries(entries));
    } finally {
      setLoading(false);
    }
  }, [isDev, user]);

  useEffect(() => {
    if (events.length === 0) return;
    for (const ev of events) {
      if (ev.collective?.enabled && ev.status === "published") {
        const prog = progressMap[ev.id] ?? getCachedEventProgress(ev.id, user);
        void pushCollectiveContributionIfNeeded(ev, summary, prog);
      }
    }
  }, [events, progressMap, summary, user]);

  useEffect(() => {
    void loadAll();
    const onChange = () => {
      const cached = getCachedAppEvents(isDev, user);
      setEvents(cached);
      setProgressMap((prev) => {
        const next = { ...prev };
        for (const ev of cached) {
          next[ev.id] = getCachedEventProgress(ev.id, user);
        }
        return next;
      });
    };
    window.addEventListener(APP_EVENTS_CHANGE_EVENT, onChange);
    return () => window.removeEventListener(APP_EVENTS_CHANGE_EVENT, onChange);
  }, [isDev, loadAll, user]);

  const currentEvents = useMemo(
    () =>
      events.filter(
        (e) => e.status !== "paused" && e.startsAt <= nowMs && e.endsAt > nowMs,
      ),
    [events, nowMs],
  );

  const upcomingEvents = useMemo(
    () => events.filter((e) => e.startsAt > nowMs || e.status === "paused"),
    [events, nowMs],
  );

  const featuredEvent = useMemo(() => {
    return (
      currentEvents.find((e) => e.featured) ??
      currentEvents[0] ??
      events.find((e) => e.featured) ??
      null
    );
  }, [currentEvents, events]);

  const selectedEvent = useMemo(
    () => (eventId ? events.find((e) => e.id === eventId) ?? null : null),
    [eventId, events],
  );

  const getProgress = useCallback(
    (evId: string): UserEventProgress =>
      progressMap[evId] ?? getCachedEventProgress(evId, user),
    [progressMap, user],
  );

  useEffect(() => {
    if (!selectedEvent?.collective?.enabled) {
      setCollectiveStats(null);
      return;
    }
    let active = true;
    const prog = progressMap[selectedEvent.id] ?? getCachedEventProgress(selectedEvent.id, user);
    void syncAndLoadCollectiveStats(user, selectedEvent, summary, prog).then((stats) => {
      if (active) setCollectiveStats(stats);
    });
    return () => {
      active = false;
    };
  }, [selectedEvent, user, summary, progressMap]);

  const handleJoinAndOpen = async (ev: AppEventConfig) => {
    const prog = await joinAppEvent(user, ev.id);
    setProgressMap((prev) => ({ ...prev, [ev.id]: prog }));
    navigate(`/events/${encodeURIComponent(ev.id)}`);
  };

  const handleCheckin = async (ev: AppEventConfig) => {
    setBusyId(`checkin:${ev.id}`);
    try {
      const next = await recordEventCheckin(user, ev.id);
      setProgressMap((prev) => ({ ...prev, [ev.id]: next }));
      toast.success("تم تسجيل حضورك في الحدث!");
    } catch (err) {
      toast.error(sanitizeUserFacingErrorAr(err, "تعذّر تسجيل الحضور."));
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimMission = async (ev: AppEventConfig, mission: EventMissionConfig) => {
    setBusyId(`m:${mission.id}`);
    try {
      const { progress: next, granted } = await claimEventMission(user, ev, mission);
      setProgressMap((prev) => ({ ...prev, [ev.id]: next }));
      if (granted.chestLoot) {
        setChestLoot(granted.chestLoot);
      } else {
        const parts = [
          mission.points > 0 ? `+${mission.points} نقطة` : "",
          granted.labelAr,
        ].filter(Boolean);
        toast.success(`أحسنت! ${parts.join(" · ")}`);
      }
    } catch (err) {
      toast.error(sanitizeUserFacingErrorAr(err, "تعذّر استلام المكافأة."));
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimMilestone = async (
    ev: AppEventConfig,
    milestone: EventMilestoneConfig,
  ) => {
    setBusyId(`ms:${milestone.id}`);
    try {
      const { progress: next, granted } = await claimEventMilestone(user, ev, milestone, summary);
      setProgressMap((prev) => ({ ...prev, [ev.id]: next }));
      if (granted.chestLoot) {
        setChestLoot(granted.chestLoot);
      } else {
        toast.success(`مبروك! استلمت: ${granted.labelAr || milestone.label}`);
      }
    } catch (err) {
      toast.error(sanitizeUserFacingErrorAr(err, "تعذّر استلام الجائزة."));
    } finally {
      setBusyId(null);
    }
  };

  // DETAIL VIEW (/events/:eventId)
  if (eventId) {
    const resolvedSelected = selectedEvent ? resolveEventForToday(selectedEvent, nowMs) : null;
    const effectiveSelected = resolvedSelected?.effectiveEvent ?? null;
    return (
      <main className="keep-cream-ink mx-auto min-h-screen max-w-xl bg-[#FAF6EE] px-4 pb-24 pt-5 sm:px-5">
        {loading && !selectedEvent ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#C9A27C]/45 bg-[#F7F1E3] p-10 text-sm font-bold text-[#6E5442]">
            <LoaderCircle className="size-5 animate-spin text-[#8D4325]" />
            <span>جارٍ تحميل الحدث...</span>
          </div>
        ) : !effectiveSelected || !selectedEvent ? (
          <div className="rounded-[24px] border border-[#C9A27C]/45 bg-[#F7F1E3] p-8 text-center">
            <p className="font-display text-base font-black text-[#3B2518]">
              لم يُعثر على هذا الحدث
            </p>
            <Link
              to="/events"
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#4A3222] px-5 text-xs font-extrabold text-[#FAF6EE]"
            >
              <ArrowRight className="size-4" />
              <span>رجوع للأحداث</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {resolvedSelected?.cycleLabelAr && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D8A559]/65 bg-[#FDF1D4] px-3 py-1 text-[11px] font-extrabold text-[#6E3B16]">
                <Clock className="size-3.5" />
                <span>{resolvedSelected.cycleLabelAr}</span>
              </div>
            )}
            <EventDetailView
              event={effectiveSelected}
              progress={getProgress(selectedEvent.id)}
              summary={summary}
              collectiveStats={collectiveStats}
              showDevVisibilityNotice={isDev}
              onRefreshCollective={() => {
                const prog = progressMap[selectedEvent.id] ?? getCachedEventProgress(selectedEvent.id, user);
                void syncAndLoadCollectiveStats(user, selectedEvent, summary, prog, true).then((stats) => {
                  setCollectiveStats(stats);
                  toast.success("تم تحديث تقدّم المجتمع.");
                });
              }}
              nowMs={nowMs}
              busyId={busyId}
              onBack={() => navigate("/events")}
              onCheckin={() => void handleCheckin(effectiveSelected)}
              onClaimMission={(m) => void handleClaimMission(effectiveSelected, m)}
              onClaimMilestone={(ms) => void handleClaimMilestone(effectiveSelected, ms)}
            />
          </div>
        )}

        {chestLoot && (
          <ChestRevealModal loot={chestLoot} onClose={() => setChestLoot(null)} />
        )}
      </main>
    );
  }

  const displayedList =
    tab === "current"
      ? currentEvents.filter((e) => e.id !== featuredEvent?.id)
      : upcomingEvents;

  // HUB VIEW (/events)
  return (
    <main className="keep-cream-ink mx-auto min-h-screen max-w-xl bg-[#FAF6EE] px-4 pb-24 pt-5 text-[#3B2518] sm:px-5">
      {/* Top Compact Balance Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link
            to="/"
            aria-label="رجوع"
            className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#C9A27C]/50 bg-[#F7F1E3] text-[#3B2518] transition hover:border-[#4A3222]"
          >
            <ArrowRight className="size-4" />
          </Link>

          <div className="flex items-center gap-1.5 rounded-full border border-[#C9A27C]/45 bg-[#EFE3CC] px-2.5 py-1 text-[11px] font-extrabold text-[#3B2518] tabular-nums">
            <img src={REWARD_ASSETS.keyNormal} alt="" className="size-4 object-contain" />
            <span dir="ltr">{keys.keys}</span>
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-[#C9A27C]/45 bg-[#EFE3CC] px-2.5 py-1 text-[11px] font-extrabold text-[#3B2518] tabular-nums">
            <img src={REWARD_ASSETS.cardRed} alt="" className="size-4 object-contain" />
            <span dir="ltr">{keys.vouchers}</span>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-[#C9A27C]/45 bg-[#EFE3CC] px-2.5 py-1 text-[11px] font-extrabold text-[#3B2518] tabular-nums">
            <span dir="ltr">{levelProgress.totalXp.toLocaleString("en")} XP</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {showNirPass && (
            <Link
              to="/nir-pass"
              title="نير باس"
              className="grid size-9 place-items-center rounded-xl border border-[#C9A27C]/50 bg-[#F7F1E3] text-[#9E6E46] transition hover:border-[#4A3222]"
            >
              <Crown className="size-4" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setWardrobeOpen(true)}
            title="خزانة نا وني"
            className="grid size-9 place-items-center rounded-xl border border-[#C9A27C]/50 bg-[#F7F1E3] text-[#6B462B] transition hover:border-[#4A3222]"
          >
            <Palette className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => void loadAll()}
            aria-label="تحديث"
            className="grid size-9 place-items-center rounded-xl border border-[#C9A27C]/50 bg-[#F7F1E3] text-[#6B462B] transition hover:border-[#4A3222]"
          >
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* Title + Dev Manage Button */}
      <header className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-2xl font-black tracking-tight text-[#3B2518]">
            الأحداث
          </h1>
          {isDev && (
            <span className="rounded-full bg-[#EFE3CC] px-2 py-0.5 text-[10px] font-extrabold text-[#8D4325]">
              وضع المطوّر
            </span>
          )}
        </div>
        {isDev && (
          <Link
            to="/dev/events"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#4A3222] px-3.5 text-xs font-extrabold text-[#FAF6EE] shadow-xs transition hover:bg-[#3B2518] active:scale-95 whitespace-nowrap"
          >
            <Shield className="size-3.5" />
            <span>مصمّم الأحداث</span>
          </Link>
        )}
      </header>

      {/* 2-Tab Switcher: الأحداث الحالية | الأحداث القادمة */}
      <div
        role="tablist"
        aria-label="تصنيف الأحداث"
        className="mb-4 grid grid-cols-2 gap-1 rounded-full border border-[#C9A27C]/45 bg-[#EAE0CE] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "current"}
          onClick={() => setTab("current")}
          className={cn(
            "min-h-[40px] rounded-full text-[13px] font-extrabold transition whitespace-nowrap",
            tab === "current"
              ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs"
              : "text-[#6E5442] hover:text-[#3B2518]",
          )}
        >
          الأحداث الحالية ({currentEvents.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "upcoming"}
          onClick={() => setTab("upcoming")}
          className={cn(
            "min-h-[40px] rounded-full text-[13px] font-extrabold transition whitespace-nowrap",
            tab === "upcoming"
              ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs"
              : "text-[#6E5442] hover:text-[#3B2518]",
          )}
        >
          الأحداث القادمة ({upcomingEvents.length})
        </button>
      </div>

      {/* Empty State with Direct Link to Dev Event Builder */}
      {loading && events.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-[24px] border border-[#C9A27C]/45 bg-[#F7F1E3] p-10 text-sm font-bold text-[#6E5442]">
          <LoaderCircle className="size-5 animate-spin text-[#8D4325]" />
          <span>جارٍ تحميل الأحداث...</span>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-[26px] border border-dashed border-[#C99B63]/75 bg-[#F7F1E3] p-8 text-center">
          <Sparkles className="mx-auto size-10 text-[#B07A3F]" />
          <h2 className="mt-3 font-display text-base font-black text-[#3B2518]">
            {isDev ? "جاهز لإطلاق أول حدث لك" : "لا توجد أحداث متاحة حالياً"}
          </h2>
          <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#755B4A]">
            {isDev
              ? "من مصمّم الأحداث يمكنك اختيار الاسم والشكل والألوان واللمسات والمهام اليومية والأسبوعية المتجددة، أو إرسال حدث مخصّص لمستخدم واحد."
              : "ستظهر هنا الأحداث اليومية والأسبوعية والموسمية وجوائزها فور إطلاقها. ترقّب التحدي القادم!"}
          </p>
          {isDev && (
            <Link
              to="/dev/events"
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-[#4A3222] px-6 text-xs font-extrabold text-[#FAF6EE] shadow-xs transition hover:bg-[#3B2518] active:scale-95"
            >
              <Shield className="size-4" />
              <span>فتح مصمّم الأحداث</span>
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Featured Hero Event Banner (Current Tab) */}
          {tab === "current" && featuredEvent && (() => {
            const pal = EVENT_THEME_PALETTES[featuredEvent.theme] ?? EVENT_THEME_PALETTES.terracotta;
            const cd = formatEventCountdownAr(featuredEvent.startsAt, featuredEvent.endsAt, nowMs);
            const prog = getProgress(featuredEvent.id);
            const maxPts = Math.max(
              1,
              featuredEvent.milestones.length > 0
                ? Math.max(...featuredEvent.milestones.map((m) => m.pointsRequired))
                : featuredEvent.missions.reduce((s, m) => s + m.points, 0),
            );
            const pct = Math.max(0, Math.min(100, Math.round((prog.earnedEventPoints / maxPts) * 100)));
            const firstMission = featuredEvent.missions[0];
            const firstVal = firstMission
              ? computeEventMetricValue(firstMission.metric, summary, prog.checkins)
              : 0;
            const firstPct = firstMission
              ? Math.min(100, Math.round((firstVal / Math.max(1, firstMission.target)) * 100))
              : pct;

            return (
              <EventBannerFrame
                theme={featuredEvent.theme}
                decor={featuredEvent.decor}
                className="p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10.5px] font-extrabold tabular-nums"
                    style={{ backgroundColor: "rgba(250,244,232,0.92)", color: "#3B2518" }}
                  >
                    <Clock className="size-3 text-[#8D5B34]" />
                    <span>{cd.text}</span>
                  </span>
                  {featuredEvent.status === "draft" && (
                    <span className="rounded-full bg-black/35 px-2.5 py-0.5 text-[10px] font-extrabold text-[#FCEBD0]">
                      مسودة خاصة
                    </span>
                  )}
                </div>

                <h2 className="mt-2.5 font-display text-2xl font-black leading-tight drop-shadow-xs">
                  {featuredEvent.title}
                </h2>
                <p className="mt-1 text-[12.5px] font-semibold opacity-95">
                  {featuredEvent.subtitle}
                </p>

                <div className="mt-3 flex items-center justify-between text-[12px] font-extrabold">
                  <span dir="ltr" className="tabular-nums">
                    {firstMission
                      ? `${Math.min(firstVal, firstMission.target)} / ${firstMission.target} (${firstPct}%)`
                      : `${pct}%`}
                  </span>
                </div>

                {/* Golden Progress Track with Milestone Mini-Icons */}
                <div className="relative mt-2 h-3 rounded-full bg-black/25 ring-1 ring-white/20">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.max((firstMission ? firstPct : pct) > 0 ? 8 : 4, firstMission ? firstPct : pct)}%`,
                      background: `linear-gradient(90deg, ${pal.accent}, #FFE9B8)`,
                    }}
                  />
                </div>

                {featuredEvent.milestones.length > 0 && (
                  <div className="mt-3 flex items-center justify-end gap-2">
                    {featuredEvent.milestones.slice(0, 3).map((ms) => (
                      <div
                        key={ms.id}
                        className="grid size-9 place-items-center rounded-xl border border-white/25 bg-[#FAF4E8]/90 shadow-xs"
                        title={`${ms.pointsRequired} XP · ${ms.label}`}
                      >
                        <img
                          src={getEventRewardAssetSrc(ms.reward.kind)}
                          alt=""
                          className="size-6 object-contain"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3.5">
                  <button
                    type="button"
                    onClick={() => void handleJoinAndOpen(featuredEvent)}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#F3C37A]/55 bg-[#3D2415] px-5 text-[13px] font-extrabold text-[#FFF8EC] shadow-md transition hover:bg-[#2B180D] active:scale-95"
                  >
                    <span>{prog.joinedAt ? "متابعة الحدث" : "انضم الآن"}</span>
                    <ArrowLeft className="size-3.5" />
                  </button>
                </div>
              </EventBannerFrame>
            );
          })()}

          {/* Section Heading */}
          <div className="flex items-center justify-between pt-1">
            <h3 className="font-display text-lg font-black text-[#3B2518]">
              {tab === "current" ? "الأحداث النشطة" : "القادمة والموقوفة"}
            </h3>
            {isDev && (
              <Link
                to="/dev/events"
                className="text-xs font-extrabold text-[#755B4A] transition hover:text-[#3B2518]"
              >
                إدارة الكل
              </Link>
            )}
          </div>

          {/* Event Cards List */}
          {displayedList.length === 0 && (tab === "upcoming" || !featuredEvent) ? (
            <div className="rounded-[22px] border border-[#C9A27C]/40 bg-[#F5EDE0] p-6 text-center text-xs font-bold text-[#755B4A]">
              {tab === "current"
                ? "لا توجد أحداث نشطة إضافية حالياً."
                : "لا توجد أحداث مجدولة أو موقوفة حالياً."}
            </div>
          ) : (
            <div className="space-y-3">
              {(tab === "current" && displayedList.length === 0 && featuredEvent
                ? [featuredEvent]
                : displayedList
              ).map((ev) => {
                const cd = formatEventCountdownAr(ev.startsAt, ev.endsAt, nowMs);
                const isLocked = cd.state === "upcoming" || ev.status === "paused";
                const prog = getProgress(ev.id);
                const firstMission = ev.missions[0];
                const rawVal = firstMission
                  ? computeEventMetricValue(firstMission.metric, summary, prog.checkins)
                  : 0;
                const pct = firstMission
                  ? Math.min(100, Math.round((rawVal / Math.max(1, firstMission.target)) * 100))
                  : 0;
                const rewardPreview = ev.milestones[0]?.reward;

                return (
                  <article
                    key={ev.id}
                    className={cn(
                      "flex items-center gap-3 rounded-[22px] border p-3.5 transition",
                      isLocked
                        ? "border-[#D4C3AE] bg-[#EFE6D8]/75 opacity-85"
                        : "border-[#C9A27C]/50 bg-[#FAF6EE] shadow-[0_10px_22px_-18px_rgba(59,37,24,0.35)] hover:border-[#9E6E46]",
                    )}
                  >
                    {/* Reward Artwork Tile */}
                    <div
                      className={cn(
                        "grid size-16 shrink-0 place-items-center rounded-[18px] border",
                        isLocked
                          ? "border-[#CFC0AC] bg-[#E3D8C8]"
                          : "border-[#E0C7A1] bg-[#F3E9D8]",
                      )}
                    >
                      {isLocked ? (
                        <Lock className="size-7 text-[#8C7A68]" />
                      ) : (
                        <img
                          src={getEventRewardAssetSrc(ev.decor.coverAsset)}
                          alt=""
                          className="size-12 object-contain drop-shadow-xs"
                        />
                      )}
                    </div>

                    {/* Center Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <h4 className="truncate font-display text-[14.5px] font-black text-[#3B2518]">
                          {ev.title}
                        </h4>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EFE3CC] px-2 py-0.5 text-[10px] font-bold text-[#6E5442] tabular-nums">
                          <Clock className="size-2.5" />
                          {cd.text}
                        </span>
                      </div>

                      {!isLocked && firstMission ? (
                        <div className="mt-2 flex items-center gap-2">
                          <span dir="ltr" className="font-mono text-[11px] font-extrabold text-[#5E3B22] tabular-nums">
                            {Math.min(rawVal, firstMission.target)} / {firstMission.target}
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E5D7C0]">
                            <div
                              className="h-full rounded-full bg-gradient-to-l from-[#D99B4E] to-[#9E6E46]"
                              style={{ width: `${Math.max(pct > 0 ? 8 : 0, pct)}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <p className="mt-1 line-clamp-1 text-[11.5px] font-medium text-[#755B4A]">
                          {ev.status === "paused" ? "موقوف مؤقتاً من المطوّر" : ev.subtitle}
                        </p>
                      )}

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {ev.missions[0]?.points ? (
                            <span
                              dir="ltr"
                              className="inline-flex items-center gap-1 rounded-full border border-[#E3C184] bg-[#FDF1D4] px-2 py-0.5 text-[10px] font-extrabold text-[#6B462B]"
                            >
                              +{ev.missions[0].points} XP
                            </span>
                          ) : null}
                          {rewardPreview && rewardPreview.kind !== "none" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE3CC] px-2 py-0.5 text-[10px] font-extrabold text-[#5E3B22]">
                              <img
                                src={getEventRewardAssetSrc(rewardPreview.kind)}
                                alt=""
                                className="size-3.5 object-contain"
                              />
                              <span>{formatEventRewardLabel(rewardPreview)}</span>
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleJoinAndOpen(ev)}
                          className={cn(
                            "h-8 shrink-0 rounded-full px-3.5 text-[11.5px] font-extrabold transition active:scale-95 whitespace-nowrap",
                            isLocked
                              ? "border border-[#BFA88F] bg-[#E8DEC9] text-[#5E4936]"
                              : "bg-[#4A3222] text-[#FAF6EE] hover:bg-[#3B2518]",
                          )}
                        >
                          {isLocked ? "معاينة" : prog.joinedAt ? "تابع" : "بدء التحدي"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {wardrobeOpen && (
        <Suspense fallback={null}>
          <LazyWardrobeSheet open={wardrobeOpen} onClose={() => setWardrobeOpen(false)} />
        </Suspense>
      )}
      {chestLoot && (
        <ChestRevealModal loot={chestLoot} onClose={() => setChestLoot(null)} />
      )}
    </main>
  );
}
