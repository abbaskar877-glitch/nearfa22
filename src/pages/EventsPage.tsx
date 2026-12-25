import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Check,
  Clock,
  Crown,
  Gift,
  LoaderCircle,
  Palette,
  RefreshCw,
  Shield,
  Trophy,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { useAchievements, type LearningSummary } from "../lib/achievements";
import { useAuth } from "../lib/auth";
import { equipCustomCosmetic } from "../lib/companionAppearance";
import {
  checkinEventApi,
  claimEventRewardApi,
  fetchEventsFeed,
  type AppEventMetric,
  type AppEventType,
  type ClientAppEvent,
} from "../lib/eventsClient";
import { addAccountBonusXp, useLevelProgress } from "../lib/levelSystem";
import { isDeveloperAdmin, useNirPassVisibility } from "../lib/communityStories";
import { usePrefs } from "../lib/prefs";
import { addGoldenKeys, addNormalKeys, useStageKeys } from "../lib/stageKeys";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import { cn } from "../lib/utils";

const LazyWardrobeSheet = lazy(() =>
  import("../components/CompanionWardrobeSheet").then((m) => ({
    default: m.CompanionWardrobeSheet,
  })),
);

const EVENT_TYPE_META: Record<
  AppEventType,
  { labelAr: string; accentClass: string }
> = {
  daily: { labelAr: "يومي", accentClass: "text-sky-500 border-sky-500/30 bg-sky-500/10" },
  weekly: { labelAr: "أسبوعي", accentClass: "text-emerald-500 border-emerald-500/30 bg-emerald-500/10" },
  monthly: { labelAr: "شهري", accentClass: "text-indigo-500 border-indigo-500/30 bg-indigo-500/10" },
  coop: { labelAr: "تعاوني", accentClass: "text-amber-500 border-amber-500/30 bg-amber-500/10" },
  personal: { labelAr: "شخصي", accentClass: "text-rose-500 border-rose-500/30 bg-rose-500/10" },
  goal: { labelAr: "هدف", accentClass: "text-teal-500 border-teal-500/30 bg-teal-500/10" },
  public: { labelAr: "عام", accentClass: "text-violet-500 border-violet-500/30 bg-violet-500/10" },
};

const METRIC_UNITS: Record<AppEventMetric, string> = {
  tasks: "مهمة",
  xp: "XP",
  words: "كلمة",
  reviews: "مراجعة",
  stories: "قصة",
  streak: "يوم",
  checkin: "مشاركة",
};

function computeMetricValue(
  metric: AppEventMetric,
  summary: LearningSummary,
  userCheckins: number,
): number {
  switch (metric) {
    case "xp":
      return summary.xp;
    case "tasks":
      return summary.completedTasks;
    case "words":
      return summary.wordsLearned;
    case "reviews":
      return summary.reviewsDone;
    case "stories":
      return summary.cartoonScenesDone + summary.levelZeroDone;
    case "streak":
      return summary.streakDays;
    case "checkin":
      return userCheckins;
  }
}

function formatCountdownAr(endsAt: number, now: number): string {
  const diff = endsAt - now;
  if (diff <= 0) return "انتهى الوقت";
  const mins = Math.floor(diff / 60_000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `متبقي ${days}ي ${hours % 24}س`;
  if (hours > 0) return `متبقي ${hours}س ${mins % 60}د`;
  return `متبقي ${Math.max(1, mins)} دقيقة`;
}

/**
 * Ultra-lightweight User Events Hub (~8KB).
 * Contains ZERO developer/AI builder code so regular users get instant load speed.
 */
export function EventsPage() {
  const { user } = useAuth();
  const [prefs] = usePrefs();
  const { summary } = useAchievements(prefs.active);
  const keys = useStageKeys();
  const levelProgress = useLevelProgress();

  const isDev = isDeveloperAdmin(user);
  const { visible: showNirPass } = useNirPassVisibility(user);
  const [typeFilter, setTypeFilter] = useState<"all" | AppEventType>("all");
  const [events, setEvents] = useState<ClientAppEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const feed = await fetchEventsFeed(user, false);
      setEvents(feed.events);
    } catch {
      // keep existing
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  const filteredEvents = useMemo(() => {
    if (typeFilter === "all") return events;
    return events.filter((e) => e.eventType === typeFilter);
  }, [events, typeFilter]);

  const handleCheckin = async (ev: ClientAppEvent) => {
    setBusyId(ev.id);
    try {
      const { event: updated } = await checkinEventApi(user, ev.id);
      setEvents((prev) => prev.map((x) => (x.id === ev.id ? updated : x)));
      toast.success("تم تسجيل مشاركتك في الفعالية!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تسجيل المشاركة.");
    } finally {
      setBusyId(null);
    }
  };

  const handleClaim = async (ev: ClientAppEvent, metricValue: number) => {
    setBusyId(ev.id);
    try {
      const { event: updated, reward } = await claimEventRewardApi(user, ev.id, metricValue);
      setEvents((prev) => prev.map((x) => (x.id === ev.id ? updated : x)));
      const parts: string[] = [];
      if (reward.xp && reward.xp > 0) {
        addAccountBonusXp(reward.xp);
        parts.push(`+${reward.xp} XP`);
      }
      if (reward.normalKeys && reward.normalKeys > 0) {
        addNormalKeys(reward.normalKeys);
        parts.push(`+${reward.normalKeys} مفتاح`);
      }
      if (reward.goldenKeys && reward.goldenKeys > 0) {
        addGoldenKeys(reward.goldenKeys);
        parts.push(`+${reward.goldenKeys} مفتاح ذهبي`);
      }
      if (reward.cosmeticId) {
        equipCustomCosmetic(reward.cosmeticId, true);
        parts.push("إكسسوار مخصّص لـ ني/نا");
      }
      toast.success(`مبروك! استلمت: ${parts.join(" · ") || "جائزة الفعالية"}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر استلام الجائزة.");
    } finally {
      setBusyId(null);
    }
  };

  if (!isDev) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="text-lg font-extrabold text-foreground">الأحداث والفعاليات غير متاحة حالياً</h1>
        <p className="mt-2 text-xs text-muted-foreground">
          هذا القسم مخفي مؤقتاً للمستخدمين وسيتم تفعيله قريباً.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-xs font-bold text-primary-foreground"
        >
          <ArrowRight className="size-4" />
          <span>العودة للرئيسية</span>
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-24 pt-5 sm:px-5">
      <header className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            to="/"
            aria-label="رجوع"
            className="surface grid size-10 shrink-0 place-items-center rounded-xl text-foreground transition hover:bg-muted/60"
          >
            <ArrowRight className="size-4" />
          </Link>
          <div>
            <h1 className="text-lg font-extrabold text-foreground">الأحداث والفعاليات</h1>
            <p className="text-[11px] text-muted-foreground">مهام متجددة وجوائز حقيقية</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {showNirPass && (
            <Link
              to="/nir-pass"
              className="surface inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-reward transition hover:border-reward/40 whitespace-nowrap"
            >
              <Crown className="size-3.5" />
              <span>نير باس</span>
            </Link>
          )}
          <Link
            to="/dev/events"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-extrabold text-primary-foreground shadow-xs transition hover:bg-primary/90"
          >
            <Shield className="size-3.5" />
            <span>إدارة الأحداث</span>
          </Link>
          <button
            type="button"
            onClick={() => setWardrobeOpen(true)}
            className="surface inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-primary transition hover:border-primary/40"
          >
            <Palette className="size-3.5" />
            <span>خزانة نا وني</span>
          </button>
          <button
            type="button"
            onClick={() => void loadFeed()}
            aria-label="تحديث"
            className="surface grid size-9 place-items-center rounded-xl text-muted-foreground transition hover:text-foreground"
          >
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          </button>
        </div>
      </header>

      {/* Compact Stats Bar */}
      <section className="surface mb-4 grid grid-cols-3 divide-x divide-x-reverse divide-border overflow-hidden rounded-2xl">
        <div className="p-3 text-center">
          <p className="font-display text-base font-extrabold text-foreground tabular-nums">
            {levelProgress.totalXp.toLocaleString("en")}
          </p>
          <p className="text-[11px] text-muted-foreground">XP · مستوى {levelProgress.level}</p>
        </div>
        <div className="p-3 text-center">
          <p className="font-display text-base font-extrabold text-amber-500 tabular-nums">
            {keys.goldenKeys} ذهبي · {keys.keys} عادي
          </p>
          <p className="text-[11px] text-muted-foreground">مفاتيحك</p>
        </div>
        <div className="p-3 text-center">
          <p className="font-display text-base font-extrabold text-primary tabular-nums">
            {events.length}
          </p>
          <p className="text-[11px] text-muted-foreground">فعالية نشطة</p>
        </div>
      </section>

      {/* Filter Tabs */}
      <nav aria-label="تصفية الفعاليات" className="no-scrollbar mb-4 flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setTypeFilter("all")}
          className={cn(
            "h-9 shrink-0 rounded-xl px-3.5 text-xs font-bold transition",
            typeFilter === "all"
              ? "bg-primary text-primary-foreground"
              : "surface text-muted-foreground hover:text-foreground",
          )}
        >
          الكل ({events.length})
        </button>
        {(Object.keys(EVENT_TYPE_META) as AppEventType[]).map((t) => {
          const count = events.filter((e) => e.eventType === t).length;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={cn(
                "h-9 shrink-0 rounded-xl px-3 text-xs font-bold transition",
                typeFilter === t
                  ? "bg-primary text-primary-foreground"
                  : "surface text-muted-foreground hover:text-foreground",
              )}
            >
              {EVENT_TYPE_META[t].labelAr} {count > 0 ? `(${count})` : ""}
            </button>
          );
        })}
      </nav>

      {/* Events List */}
      {loading && events.length === 0 ? (
        <div className="surface flex items-center justify-center gap-2 rounded-2xl p-10 text-sm text-muted-foreground">
          <LoaderCircle className="size-5 animate-spin text-primary" />
          <span>جارٍ تحميل الفعاليات...</span>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="surface rounded-2xl p-8 text-center">
          <Trophy className="mx-auto size-9 text-muted-foreground/40" />
          <p className="mt-2 text-sm font-bold text-foreground">لا توجد فعاليات في هذا القسم حالياً</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEvents.map((ev) => {
            const meta = EVENT_TYPE_META[ev.eventType] ?? EVENT_TYPE_META.public;
            const unitAr = METRIC_UNITS[ev.metric] ?? "";
            const rawVal =
              ev.eventType === "coop" && ev.coopGoal
                ? ev.coopProgress
                : computeMetricValue(ev.metric, summary, ev.userCheckins);
            const target = ev.eventType === "coop" && ev.coopGoal ? ev.coopGoal : ev.targetCount;
            const pct = Math.max(0, Math.min(100, Math.round((rawVal / Math.max(1, target)) * 100)));
            const reached = rawVal >= target;
            const canCheckin = ev.metric === "checkin" || ev.eventType === "coop";
            const expired = ev.endsAt <= nowMs;

            return (
              <article key={ev.id} className="surface rounded-2xl p-4 transition hover:border-primary/35">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={cn("rounded-lg border px-2 py-0.5 text-[10px] font-extrabold", meta.accentClass)}>
                        {meta.labelAr}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground tabular-nums">
                        <Clock className="size-3" />
                        {formatCountdownAr(ev.endsAt, nowMs)}
                      </span>
                      {ev.participantsCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                          <Users className="size-3" />
                          {ev.participantsCount}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1.5 text-sm font-extrabold text-foreground sm:text-base">
                      {ev.titleAr}
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {ev.descriptionAr}
                    </p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
                    <span className="text-muted-foreground">
                      {Math.min(rawVal, target).toLocaleString("en")} / {target.toLocaleString("en")} {unitAr}
                    </span>
                    <span className="text-primary tabular-nums">{pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        reached ? "bg-emerald-500" : "bg-primary",
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Rewards + Actions */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    {ev.reward.xp ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-primary">
                        <img src={REWARD_ASSETS.xpBadge} alt="" className="size-3.5 object-contain" />+{ev.reward.xp} XP
                      </span>
                    ) : null}
                    {ev.reward.normalKeys ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-1 text-amber-600 dark:text-amber-300">
                        <img src={REWARD_ASSETS.keyNormal} alt="" className="size-3.5 object-contain" />+{ev.reward.normalKeys} مفتاح
                      </span>
                    ) : null}
                    {ev.reward.goldenKeys ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-yellow-500/15 px-2 py-1 text-yellow-600 dark:text-yellow-300">
                        <img src={REWARD_ASSETS.keyGolden} alt="" className="size-3.5 object-contain" />+{ev.reward.goldenKeys} ذهبي
                      </span>
                    ) : null}
                    {ev.reward.badgeTitleAr ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-foreground">
                        <Award className="size-3 text-primary" />
                        {ev.reward.badgeTitleAr}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    {canCheckin && !ev.userClaimedAt && !expired && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === ev.id}
                        onClick={() => void handleCheckin(ev)}
                        className="h-8 rounded-xl px-3 text-xs font-bold"
                      >
                        سجّل مشاركتك
                      </Button>
                    )}

                    {ev.userClaimedAt ? (
                      <span className="inline-flex h-8 items-center gap-1 rounded-xl bg-emerald-500/15 px-3 text-xs font-extrabold text-emerald-600 dark:text-emerald-300">
                        <Check className="size-3.5" />
                        تم الاستلام
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        disabled={!reached || expired || busyId === ev.id}
                        onClick={() => void handleClaim(ev, rawVal)}
                        className="h-8 rounded-xl px-3.5 text-xs font-extrabold"
                      >
                        <Gift className="size-3.5" />
                        <span>{reached ? "استلام الجائزة" : "أكمل الهدف"}</span>
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {wardrobeOpen && (
        <Suspense fallback={null}>
          <LazyWardrobeSheet open={wardrobeOpen} onClose={() => setWardrobeOpen(false)} />
        </Suspense>
      )}
    </main>
  );
}
