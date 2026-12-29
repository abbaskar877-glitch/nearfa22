import { useMemo } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Globe2,
  Headphones,
  Lock,
  MessageSquareText,
  Play,
  RefreshCw,
  Route,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { LearningSummary } from "../lib/achievements";
import {
  computeEventMetricValue,
  EVENT_CATEGORY_META,
  EVENT_METRIC_OPTIONS,
  EVENT_THEME_PALETTES,
  formatEventCountdownAr,
  formatEventRewardLabel,
  getEventRewardAssetSrc,
  type AppEventConfig,
  type CollectiveStats,
  type EventMilestoneConfig,
  type EventMissionConfig,
  type EventMissionMetric,
  type UserEventProgress,
} from "../lib/eventsStore";
import { cn } from "../lib/utils";
import { EventBannerFrame } from "./EventBannerArt";

interface EventDetailViewProps {
  event: AppEventConfig;
  progress: UserEventProgress;
  summary: LearningSummary;
  collectiveStats?: CollectiveStats | null;
  showDevVisibilityNotice?: boolean;
  onRefreshCollective?: () => void;
  nowMs?: number;
  previewMode?: boolean;
  previewSimPct?: number;
  onBack?: () => void;
  onClaimMission?: (mission: EventMissionConfig) => void;
  onClaimMilestone?: (milestone: EventMilestoneConfig) => void;
  onCheckin?: () => void;
  busyId?: string | null;
}

function getMissionIcon(metric: EventMissionMetric) {
  switch (metric) {
    case "stories":
      return BookOpen;
    case "words":
      return MessageSquareText;
    case "reviews":
      return Headphones;
    case "stages":
    case "tasks":
      return Route;
    case "xp":
    case "streak":
      return Sparkles;
    case "checkin":
    default:
      return Target;
  }
}

/**
 * Refined, compact Event Detail view with crisp smaller mission typography,
 * customizable banner layouts, and a sleek 3-node milestone reward track.
 */
export function EventDetailView({
  event,
  progress,
  summary,
  collectiveStats,
  showDevVisibilityNotice = false,
  onRefreshCollective,
  nowMs = Date.now(),
  previewMode = false,
  previewSimPct,
  onBack,
  onClaimMission,
  onClaimMilestone,
  onCheckin,
  busyId,
}: EventDetailViewProps) {
  const pal = EVENT_THEME_PALETTES[event.theme] ?? EVENT_THEME_PALETTES.terracotta;
  const countdown = formatEventCountdownAr(event.startsAt, event.endsAt, nowMs);
  const categoryMeta = EVENT_CATEGORY_META[event.eventType] ?? EVENT_CATEGORY_META.weekly;

  const missionStates = useMemo(() => {
    return event.missions.map((mission, idx) => {
      const unitAr =
        EVENT_METRIC_OPTIONS.find((o) => o.id === mission.metric)?.unitAr ?? "";
      const simOverride =
        typeof previewSimPct === "number"
          ? Math.round(
              Math.min(1, Math.max(0, (previewSimPct - idx * 15) / 70)) *
                mission.target,
            )
          : null;
      const current =
        simOverride !== null
          ? simOverride
          : computeEventMetricValue(mission.metric, summary, progress.checkins);
      const clamped = Math.min(current, mission.target);
      const pct = Math.max(
        0,
        Math.min(100, Math.round((clamped / Math.max(1, mission.target)) * 100)),
      );
      const claimed = progress.claimedMissionIds.includes(mission.id);
      const completed = claimed || current >= mission.target;
      const claimable = completed && !claimed && countdown.state !== "upcoming";
      return { mission, unitAr, current: clamped, pct, completed, claimed, claimable };
    });
  }, [event.missions, progress, summary, previewSimPct, countdown.state]);

  const completedCount = missionStates.filter((m) => m.completed).length;
  const totalMissions = missionStates.length;

  const totalMaxPoints = useMemo(() => {
    const msMax =
      event.milestones.length > 0
        ? Math.max(...event.milestones.map((m) => m.pointsRequired))
        : 0;
    const mSum = event.missions.reduce((acc, m) => acc + Math.max(0, m.points), 0);
    return Math.max(1, msMax, mSum);
  }, [event.milestones, event.missions]);

  const effectivePoints =
    typeof previewSimPct === "number"
      ? Math.round((Math.max(0, Math.min(100, previewSimPct)) / 100) * totalMaxPoints)
      : progress.earnedEventPoints;

  const trackPct = Math.max(
    0,
    Math.min(100, Math.round((effectivePoints / totalMaxPoints) * 100)),
  );

  const nextIncompleteMission = missionStates.find((m) => !m.completed);
  const firstClaimableMission = missionStates.find((m) => m.claimable);

  return (
    <div className="space-y-3 text-[#3B2518]">
      {onBack && !previewMode && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#9E6E46]/35 bg-[#F7F1E3] px-3 text-[11.5px] font-bold text-[#3B2518] transition hover:border-[#4A3222] active:scale-95"
          >
            <ArrowRight className="size-3.5" />
            <span>الأحداث</span>
          </button>

          <span className="rounded-full border border-[#C99B63]/45 bg-[#EFE3CC] px-2.5 py-0.5 text-[10px] font-bold text-[#6B462B]">
            {event.decor.badgeText || categoryMeta.labelAr}
          </span>
        </div>
      )}

      {/* Compact Themed Event Banner */}
      <EventBannerFrame
        theme={event.theme}
        decor={event.decor}
        className="px-4 py-4 text-center sm:px-5 sm:py-5"
      >
        <span
          className="inline-flex rounded-full px-2.5 py-0.5 text-[9.5px] font-bold"
          style={{ backgroundColor: pal.chipBg, color: pal.accentSoft }}
        >
          {event.decor.badgeText || categoryMeta.labelAr}
        </span>

        <h1 className="mt-1.5 font-display text-[17px] font-black leading-snug drop-shadow-xs sm:text-[19px]">
          {event.title || "عنوان الحدث"}
        </h1>

        <div className="mt-2 flex justify-center">
          <span
            className="inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[10.5px] font-bold tabular-nums"
            style={{ backgroundColor: "rgba(250, 244, 232, 0.9)", color: "#3B2518" }}
          >
            <Clock className="size-3 text-[#8D5B34]" />
            <span>{countdown.text}</span>
          </span>
        </div>
      </EventBannerFrame>

      {/* Compact Description Callout */}
      {event.subtitle && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#C9A27C]/40 bg-[#F5EDE0] px-3 py-2.5">
          <img
            src={getEventRewardAssetSrc(event.decor.coverAsset)}
            alt=""
            className="size-8 shrink-0 object-contain drop-shadow-xs"
          />
          <p className="min-w-0 flex-1 text-[11.5px] font-semibold leading-relaxed text-[#4A3222]">
            {event.subtitle}
          </p>
        </div>
      )}

      {/* Global / Collective Community Challenge Progress */}
      {event.collective?.enabled && (() => {
        const col = event.collective;
        const unitAr =
          EVENT_METRIC_OPTIONS.find((o) => o.id === col.metric)?.unitAr ?? "";
        const globalTotal = previewMode
          ? Math.round(col.globalTarget * 0.42)
          : (collectiveStats?.total ?? 0);
        const participants = previewMode
          ? 28
          : (collectiveStats?.participantsCount ?? 0);
        const myVal = previewMode
          ? Math.max(col.minUserContribution, 2)
          : (collectiveStats?.myContribution ?? 0);
        const myQualified = previewMode
          ? true
          : (collectiveStats?.myQualified ?? myVal >= col.minUserContribution);
        const globalPct = Math.max(
          0,
          Math.min(100, Math.round((globalTotal / Math.max(1, col.globalTarget)) * 100)),
        );
        const rewardLabel = formatEventRewardLabel(col.reward);
        return (
          <div className="events-shimmer events-shimmer-soft space-y-2.5 rounded-2xl border border-[#C99B63]/60 bg-gradient-to-br from-[#FDF5E3] via-[#F6E8CC] to-[#EFE0C2] p-3.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-xl bg-[#4A3222] text-[#F3C37A]">
                  <Globe2 className="size-4" />
                </span>
                <div>
                  <h2 className="font-display text-[12.5px] font-black text-[#3B2518]">
                    تحدّي المجتمع العالمي
                  </h2>
                  <p className="text-[10.5px] font-semibold text-[#755B4A]">
                    مجموع مشاركات جميع المستخدمين معاً
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {onRefreshCollective && !previewMode && (
                  <button
                    type="button"
                    onClick={onRefreshCollective}
                    aria-label="تحديث تقدّم المجتمع"
                    className="grid size-7 place-items-center rounded-full border border-[#C9A27C]/45 bg-[#FFF8EB] text-[#4A3222] transition hover:border-[#4A3222] active:scale-95"
                  >
                    <RefreshCw className="size-3.5" />
                  </button>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-[#4A3222]/10 px-2.5 py-0.5 text-[10px] font-extrabold text-[#4A3222] tabular-nums">
                  <Users className="size-3" />
                  <span>{participants} مشارك</span>
                </span>
              </div>
            </div>

            {showDevVisibilityNotice && (event.status !== "published" || event.visibility !== "all") && (
              <p className="rounded-xl border border-[#D49A3E]/50 bg-[#FFF4DC] px-2.5 py-1.5 text-[10.5px] font-bold text-[#6E4412]">
                تنبيه للمطوّر: هذا الحدث مضبوط حالياً كـ
                {event.status !== "published" ? " مسودة/موقوف" : ""}
                {event.status !== "published" && event.visibility !== "all" ? " و" : ""}
                {event.visibility !== "all" ? " غير ظاهر للجميع" : ""}
                — لن يُحتسب تقدّم باقي المستخدمين حتى تنشره وتضبط الظهور على «الجميع».
              </p>
            )}

            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] font-extrabold text-[#3B2518] tabular-nums">
                <span>
                  {globalTotal.toLocaleString("en-US")} / {col.globalTarget.toLocaleString("en-US")} {unitAr}
                </span>
                <span>{globalPct}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#DFCEB1]">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#D99B4E] via-[#B4773A] to-[#4A3222] transition-all duration-500"
                  style={{ width: `${Math.max(globalPct > 0 ? 5 : 0, globalPct)}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#C9A27C]/35 pt-2 text-[10.5px]">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-extrabold",
                  myQualified
                    ? "bg-[#3E7B58]/15 text-[#2F6445]"
                    : "bg-[#EFE3CC] text-[#6E5442]",
                )}
              >
                {myQualified ? (
                  <CheckCircle2 className="size-3" />
                ) : (
                  <Target className="size-3" />
                )}
                <span>
                  مساهمتك: {myVal}
                  {col.minUserContribution > 0
                    ? myQualified
                      ? " · مؤهّل كمشارك"
                      : ` · الحد الأدنى ${col.minUserContribution}`
                    : ""}
                </span>
              </span>
              {rewardLabel && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E3C184] bg-[#FFF8EB] px-2 py-0.5 font-bold text-[#6B462B]">
                  <img
                    src={getEventRewardAssetSrc(col.reward.kind)}
                    alt=""
                    className="size-3.5 object-contain"
                  />
                  <span>{rewardLabel}</span>
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* Missions Header */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <h2 className="font-display text-[13px] font-extrabold text-[#3B2518]">
          مهام الحدث
        </h2>
        <span
          dir="ltr"
          className="font-mono text-[11.5px] font-bold text-[#6E5442] tabular-nums"
        >
          {completedCount}/{totalMissions}
        </span>
      </div>

      {/* Sleek Compact Mission Rows */}
      <div className="space-y-2">
        {missionStates.map(({ mission, unitAr, current, pct, completed, claimed, claimable }) => {
          const Icon = getMissionIcon(mission.metric);
          const bonusLabel = formatEventRewardLabel(mission.bonusReward);
          const isBusy = busyId === `m:${mission.id}`;

          return (
            <div
              key={mission.id}
              className={cn(
                "flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 transition",
                claimed
                  ? "border-[#3E7B58]/35 bg-[#EEF5EE]"
                  : claimable
                    ? "border-[#C99B63] bg-[#FFF8EB]"
                    : "border-[#C9A27C]/45 bg-[#FAF6EE]",
              )}
            >
              <div
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-xl border",
                  claimed
                    ? "border-[#3E7B58]/35 bg-[#3E7B58]/10 text-[#3E7B58]"
                    : "border-[#D6BD9B]/65 bg-[#F1E6D2] text-[#5E3B22]",
                )}
              >
                <Icon className="size-4" strokeWidth={2} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[12px] font-bold leading-tight text-[#3B2518]">
                  {mission.title}
                </p>

                <div className="mt-1.5 flex items-center gap-1.5">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E5D7C0]">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        completed
                          ? "bg-[#3E7B58]"
                          : "bg-gradient-to-l from-[#D99B4E] to-[#9E6E46]",
                      )}
                      style={{ width: `${Math.max(pct > 0 ? 8 : 0, pct)}%` }}
                    />
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    {completed && (
                      <CheckCircle2 className="size-3 text-[#3E7B58]" strokeWidth={2.5} />
                    )}
                    <span
                      dir="ltr"
                      className="font-mono text-[10px] font-bold text-[#6E5442] tabular-nums"
                      title={unitAr}
                    >
                      {current}/{mission.target}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-0.5">
                {claimable && !previewMode && onClaimMission ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onClaimMission(mission)}
                    className="inline-flex h-7 items-center gap-1 rounded-full bg-[#4A3222] px-2.5 text-[10px] font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-95 disabled:opacity-60 whitespace-nowrap"
                  >
                    <img
                      src={
                        mission.bonusReward.kind !== "none"
                          ? getEventRewardAssetSrc(mission.bonusReward.kind)
                          : getEventRewardAssetSrc("xp")
                      }
                      alt=""
                      className="size-3.5 object-contain"
                    />
                    <span>{isBusy ? "..." : "استلم"}</span>
                  </button>
                ) : (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold whitespace-nowrap",
                      claimed
                        ? "border-[#3E7B58]/30 bg-[#E3F1E6] text-[#2F6445]"
                        : "border-[#E3C184] bg-[#FDF1D4] text-[#6B462B]",
                    )}
                  >
                    {mission.bonusReward.kind !== "none" && (
                      <img
                        src={getEventRewardAssetSrc(mission.bonusReward.kind)}
                        alt=""
                        className="size-3.5 object-contain"
                      />
                    )}
                    <span dir="ltr" className="tabular-nums">
                      {claimed ? "تم" : bonusLabel || `+${mission.points} XP`}
                    </span>
                  </span>
                )}

                {mission.metric === "checkin" && !completed && !previewMode && onCheckin ? (
                  <button
                    type="button"
                    onClick={onCheckin}
                    className="text-[9.5px] font-bold text-[#8D4325] hover:underline"
                  >
                    سجّل حضور
                  </button>
                ) : !completed && mission.points > 0 && bonusLabel ? (
                  <span
                    dir="ltr"
                    className="font-mono text-[9px] font-semibold text-[#755B4A] tabular-nums"
                  >
                    +{mission.points} XP
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}

        {missionStates.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#C9A27C]/60 bg-[#FAF6EE] p-4 text-center text-[11.5px] font-semibold text-[#755B4A]">
            لم تُضف مهام لهذا الحدث بعد.
          </div>
        )}
      </div>

      {/* Horizontal Milestone Reward Track */}
      {event.milestones.length > 0 && (
        <section className="pt-1">
          <h2 className="mb-2 font-display text-[13px] font-extrabold text-[#3B2518]">
            مسار التقدم والمكافآت
          </h2>

          <div className="rounded-2xl border border-[#C9A27C]/45 bg-[#F5EDE0] px-3.5 py-3.5">
            <div className="relative mx-4 mb-4 mt-1.5 h-1.5 rounded-full bg-[#DFCEB2]">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#D9A154] to-[#8C5B2E] transition-all duration-700"
                style={{ width: `${trackPct}%` }}
              />
              {event.milestones.map((ms, idx) => {
                const posPct =
                  event.milestones.length === 1
                    ? 50
                    : Math.round((idx / (event.milestones.length - 1)) * 100);
                const msMetric = ms.metric || "points";
                const msCurrent =
                  msMetric === "points"
                    ? effectivePoints
                    : typeof previewSimPct === "number"
                      ? Math.round((Math.max(0, Math.min(100, previewSimPct)) / 100) * ms.pointsRequired)
                      : computeEventMetricValue(msMetric, summary, progress.checkins);
                const reached = msCurrent >= ms.pointsRequired;
                const claimed = progress.claimedMilestoneIds.includes(ms.id);

                return (
                  <span
                    key={ms.id}
                    aria-hidden="true"
                    style={{ insetInlineStart: `${posPct}%` }}
                    className={cn(
                      "absolute top-1/2 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 shadow-xs transition rtl:translate-x-1/2",
                      claimed
                        ? "border-[#3E7B58] bg-[#3E7B58] text-white"
                        : reached
                          ? "border-[#FAF6EE] bg-[#C98838] text-white"
                          : "border-[#C9A27C]/70 bg-[#EAE0CE] text-[#8A715D]",
                    )}
                  >
                    {claimed ? (
                      <CheckCircle2 className="size-3.5" />
                    ) : reached ? (
                      <span className="size-2 rounded-full bg-white" />
                    ) : (
                      <Lock className="size-3" />
                    )}
                  </span>
                );
              })}
            </div>

            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${Math.min(event.milestones.length, 3)}, minmax(0, 1fr))`,
              }}
            >
              {event.milestones.map((ms) => {
                const msMetric = ms.metric || "points";
                const msCurrent =
                  msMetric === "points"
                    ? effectivePoints
                    : typeof previewSimPct === "number"
                      ? Math.round((Math.max(0, Math.min(100, previewSimPct)) / 100) * ms.pointsRequired)
                      : computeEventMetricValue(msMetric, summary, progress.checkins);
                const unitLabel =
                  msMetric === "points"
                    ? "XP"
                    : EVENT_METRIC_OPTIONS.find((o) => o.id === msMetric)?.unitAr || "";
                const reached = msCurrent >= ms.pointsRequired;
                const claimed = progress.claimedMilestoneIds.includes(ms.id);
                const claimable = reached && !claimed && countdown.state !== "upcoming";
                const isBusy = busyId === `ms:${ms.id}`;

                return (
                  <button
                    key={ms.id}
                    type="button"
                    disabled={previewMode || !claimable || isBusy}
                    onClick={() => onClaimMilestone?.(ms)}
                    className={cn(
                      "flex flex-col items-center rounded-xl border px-1.5 py-2 text-center transition",
                      claimed
                        ? "border-[#3E7B58]/35 bg-[#EAF4EC]"
                        : claimable
                          ? "border-[#C99B63] bg-[#FFF8EB] hover:border-[#4A3222] active:scale-95"
                          : "border-[#D6BD9B]/45 bg-[#FAF6EE]/85",
                    )}
                  >
                    <img
                      src={getEventRewardAssetSrc(ms.reward.kind)}
                      alt=""
                      className={cn(
                        "size-7 object-contain",
                        !reached && !claimed && "opacity-75 grayscale-[25%]",
                      )}
                    />
                    <span
                      className="mt-1 text-[10px] font-extrabold text-[#3B2518] tabular-nums"
                    >
                      {msMetric === "points"
                        ? `${ms.pointsRequired} XP`
                        : `${ms.pointsRequired} ${unitLabel}`}
                    </span>
                    <span className="mt-0.5 line-clamp-1 text-[9.5px] font-semibold text-[#6E5442]">
                      {ms.label || formatEventRewardLabel(ms.reward)}
                    </span>
                    {ms.targetPath && !claimed && !claimable && !previewMode && (
                      <Link
                        to={ms.targetPath}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1 rounded-full border border-[#C9A27C]/60 bg-white px-2 py-0.5 text-[9px] font-bold text-[#4A3222]"
                      >
                        اذهب
                      </Link>
                    )}
                    {claimed && (
                      <span className="mt-0.5 text-[9px] font-bold text-[#3E7B58]">مُستلم</span>
                    )}
                    {claimable && !previewMode && (
                      <span className="mt-1 rounded-full bg-[#4A3222] px-2 py-0.5 text-[9px] font-bold text-[#FAF6EE]">
                        {isBusy ? "..." : "استلم"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex justify-center">
              <span
                dir="ltr"
                className="rounded-full bg-[#E5D7C0] px-3 py-0.5 font-mono text-[10.5px] font-bold text-[#4A3222] tabular-nums"
              >
                {effectivePoints} / {totalMaxPoints} XP
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Primary Bottom Espresso CTA */}
      <div className="pt-0.5">
        {firstClaimableMission && !previewMode && onClaimMission ? (
          <button
            type="button"
            disabled={busyId === `m:${firstClaimableMission.mission.id}`}
            onClick={() => onClaimMission(firstClaimableMission.mission)}
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-[#4A3222] px-4 font-display text-[12.5px] font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-[0.985]"
          >
            <span>استلم «{firstClaimableMission.mission.title}»</span>
          </button>
        ) : nextIncompleteMission && !previewMode ? (
          <Link
            to={nextIncompleteMission.mission.href}
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-[#4A3222] px-4 font-display text-[12.5px] font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-[0.985]"
          >
            <Play className="size-3.5 fill-current" />
            <span>ابدأ المهمة التالية</span>
            <ArrowLeft className="size-3.5" />
          </Link>
        ) : (
          <div className="flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-[#4A3222] px-4 font-display text-[12.5px] font-extrabold text-[#FAF6EE]">
            <CheckCircle2 className="size-3.5 text-[#F3C37A]" />
            <span>
              {previewMode
                ? "معاينة زر بدء المهمة"
                : countdown.state === "upcoming"
                  ? "سيفتح الحدث قريباً"
                  : "أكملت جميع مهام الحدث"}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
