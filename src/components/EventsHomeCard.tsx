import { useEffect, useState } from "react";
import { ArrowLeft, CalendarClock, ChevronLeft, Clock, Globe, Sparkles, Trophy } from "lucide-react";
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
  pushCollectiveContributionIfNeeded,
  type AppEventConfig,
} from "../lib/eventsStore";
import { usePrefs } from "../lib/prefs";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";
import { EventBannerFrame } from "./EventBannerArt";

interface EventsHomeCardProps {
  className?: string;
}

export function EventsHomeCard({ className }: EventsHomeCardProps) {
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const { summary } = useAchievements(prefs.active);
  const [events, setEvents] = useState<AppEventConfig[]>(() =>
    getCachedAppEvents(isDev, user),
  );

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (active) setEvents(getCachedAppEvents(isDev, user));
    };
    void listAppEvents(user, isDev).then((res) => {
      if (active) setEvents(res.events);
    });
    window.addEventListener(APP_EVENTS_CHANGE_EVENT, sync);
    return () => {
      active = false;
      window.removeEventListener(APP_EVENTS_CHANGE_EVENT, sync);
    };
  }, [isDev, user]);

  useEffect(() => {
    for (const ev of events) {
      if (ev.collective?.enabled && ev.status === "published") {
        void pushCollectiveContributionIfNeeded(ev, summary, getCachedEventProgress(ev.id, user));
      }
    }
  }, [events, summary, user]);

  const nowMs = Date.now();
  const activeEvents = events.filter(
    (e) => e.status === "published" && e.endsAt > nowMs,
  );
  const previewEvents = (activeEvents.length > 0 ? activeEvents : events).slice(0, 3);

  return (
    <section
      aria-label={isAr ? "الأحداث والفعاليات" : "Events"}
      className={cn(
        "glass-panel relative overflow-hidden rounded-[24px] border border-[#C99B63]/45 bg-[#FAF6EE] p-4 shadow-[0_14px_30px_-20px_rgba(59,37,24,0.28)]",
        className,
      )}
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-gradient-to-br from-[#8D4325] to-[#4A2515] text-[#FCEBD0] shadow-[0_8px_16px_-10px_rgba(110,47,26,0.65)]">
            <CalendarClock className="size-5" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-[15.5px] font-extrabold leading-tight text-[#3B2518] dark:text-[#FFF6E5]">
              {isAr ? "الأحداث والفعاليات" : "Seasonal Events"}
            </h2>
            <p className="mt-0.5 truncate text-[11px] font-medium text-[#755B4A] dark:text-[#E2D4BD]">
              {activeEvents.length > 0
                ? isAr
                  ? `${activeEvents.length} فعالية نشطة · مهام وجوائز موسمية`
                  : `${activeEvents.length} active · seasonal quests & rewards`
                : isAr
                  ? "تحديات وجوائز موسمية مجانية"
                  : "Free seasonal challenges & rewards"}
            </p>
          </div>
        </div>

        <Link
          to="/events"
          onMouseEnter={() => prefetchRoute("/events")}
          onTouchStart={() => prefetchRoute("/events")}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1 text-[11.5px] font-extrabold text-[#4A3222] transition hover:text-[#9E6E46] whitespace-nowrap dark:text-[#FFF6E5] dark:hover:text-[#F5C978]"
        >
          <span>{isAr ? "عرض الكل" : "View all"}</span>
          <ChevronLeft className="size-3.5 text-[#9E6E46] dark:text-[#F5C978]" strokeWidth={2.4} />
        </Link>
      </div>

      {/* Events Content */}
      <div className="mt-3.5 space-y-2.5">
        {previewEvents.length === 0 ? (
          <Link
            to="/events"
            onMouseEnter={() => prefetchRoute("/events")}
            onTouchStart={() => prefetchRoute("/events")}
            className="group flex min-h-[76px] items-center justify-between gap-3 rounded-[18px] bg-gradient-to-l from-[#3D2417] via-[#51311F] to-[#6B3E24] px-4 py-3 text-[#FAF6EE] transition hover:brightness-[1.04] active:scale-[0.99]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F3C37A]/18 text-[#F3C37A]">
                <Trophy className="size-5" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-[13.5px] font-extrabold text-[#FFF8EC]">
                  {isAr ? "مهام وتحديات موسمية" : "Seasonal Quests & Rewards"}
                </p>
                <p className="mt-0.5 truncate text-[11px] font-medium text-[#EBD8C0]/90">
                  {isAr
                    ? "تابع التحديات واربح مفاتيح وصناديق مجاناً"
                    : "Explore quests and earn free keys & chests"}
                </p>
              </div>
            </div>
            <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-[#F3C37A] px-3 text-[11px] font-extrabold text-[#3B2518] transition group-hover:bg-[#FCEBD0] whitespace-nowrap">
              <span>{isAr ? "افتح" : "Open"}</span>
              <ArrowLeft className="size-3.5" strokeWidth={2.4} />
            </span>
          </Link>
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
                onMouseEnter={() => prefetchRoute(`/events/${encodeURIComponent(ev.id)}`)}
                onTouchStart={() => prefetchRoute(`/events/${encodeURIComponent(ev.id)}`)}
                className="block transition active:scale-[0.99]"
              >
                <EventBannerFrame
                  theme={ev.theme}
                  decor={ev.decor}
                  className="rounded-[18px] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                        <span className="inline-flex items-center gap-1 opacity-95">
                          <Clock className="size-3" />
                          <span>{cd.text}</span>
                        </span>
                        {ev.eventType === "global" && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5 opacity-95">
                              <Globe className="size-3" />
                              <span>{EVENT_CATEGORY_META.global.shortAr}</span>
                            </span>
                          </>
                        )}
                        {ev.status === "draft" && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="opacity-85">مسودة</span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1 truncate font-display text-[14px] font-black leading-snug">
                        {ev.title}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-[11px] font-medium opacity-90">
                        {ev.subtitle}
                      </p>
                    </div>
                    <img
                      src={getEventRewardAssetSrc(ev.decor.coverAsset)}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="size-11 shrink-0 object-contain drop-shadow-md"
                    />
                  </div>

                  <div className="mt-2.5 flex items-center gap-2.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/25">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(pct > 0 ? 8 : 4, pct)}%`,
                          backgroundColor: accentColor,
                        }}
                      />
                    </div>
                    <span dir="ltr" className="font-mono text-[10px] font-extrabold tabular-nums">
                      {firstMission
                        ? `${Math.min(missionVal, firstMission.target)}/${firstMission.target}`
                        : `${pct}%`}
                    </span>
                    {firstReward && (
                      <span className="truncate text-[10px] font-extrabold opacity-95 whitespace-nowrap">
                        · {formatEventRewardLabel(firstReward)}
                      </span>
                    )}
                  </div>
                </EventBannerFrame>
              </Link>
            );
          })
        )}
      </div>

      {isDev && (
        <div className="mt-3 flex items-center justify-end border-t border-[#9E6E46]/18 pt-2.5">
          <Link
            to="/dev/events"
            className="inline-flex min-h-[32px] items-center gap-1 text-[11px] font-extrabold text-[#8D4325] transition hover:text-[#3B2518]"
          >
            <Sparkles className="size-3.5" />
            <span>إدارة وتصميم الأحداث</span>
            <ChevronLeft className="size-3.5" strokeWidth={2.4} />
          </Link>
        </div>
      )}
    </section>
  );
}
