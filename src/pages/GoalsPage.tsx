import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Flame,
  Headphones,
  MessageSquareText,
  Route,
  SlidersHorizontal,
  Sparkles,
  Target,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Goals } from "../components/Goals";
import { useAchievements } from "../lib/achievements";
import { useGoals, type GoalTaskKey } from "../lib/goals";
import {
  DAILY_TASK_MILESTONES,
  getTaskXpReward,
  useDailyMissionClaims,
} from "../lib/goalsRewards";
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

/**
 * Dedicated Daily Missions & Plan page designed in the warm parchment language
 * — cleaner, tighter, and richer than the Events view, with working XP & milestone claims
 *   plus a tabbed full plan customizer.
 */
export function GoalsPage() {
  const [searchParams] = useSearchParams();
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const goals = useGoals(prefs.active);
  const { summary } = useAchievements(prefs.active);
  const claims = useDailyMissionClaims(goals.taskItems);
  const [tab, setTab] = useState<"missions" | "settings">(() =>
    searchParams.get("tab") === "settings" ? "settings" : "missions",
  );
  const [wallet, setWallet] = useState(() => readAndSyncStageKeys());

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
  const maxMilestoneTarget = DAILY_TASK_MILESTONES[DAILY_TASK_MILESTONES.length - 1]?.tasksRequired ?? 3;
  const trackPct = Math.min(100, Math.round((completedCount / maxMilestoneTarget) * 100));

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
              {isAr ? "أنجز مهامك واجمع مكافآتك اليومية" : "Complete tasks & claim rewards"}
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
              {claims.hasClaimable && (
                <span className="events-shimmer inline-flex items-center gap-1 rounded-full bg-[#F3C37A] px-2 py-[2px] text-[9.5px] font-black text-[#3B2518] tabular-nums">
                  <Sparkles className="relative z-10 size-2.5" />
                  <span className="relative z-10">+{claims.claimableTotalXp} XP</span>
                </span>
              )}
            </div>

            <h2 className="mt-1.5 font-display text-[17px] font-black leading-tight text-[#FFF8EC]">
              {isAr
                ? `أنجزت ${completedCount} من ${goals.totalTasksCount} مهمات اليوم`
                : `${completedCount} of ${goals.totalTasksCount} completed today`}
            </h2>
            <p className="mt-0.5 text-[10.5px] font-medium text-[#F1DFC7]/85">
              {goals.activePlan ? goals.activePlan.titleAr : isAr ? "خطة الدراسة المخصّصة" : "Custom daily plan"}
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

      {/* Clean 2-Tab Switcher: المهام والمكافآت | تخصيص الخطة */}
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl border border-[#C9A27C]/45 bg-[#EAE0CE] p-1">
        <button
          type="button"
          onClick={() => setTab("missions")}
          className={cn(
            "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl text-[11.5px] font-extrabold transition",
            tab === "missions"
              ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs"
              : "text-[#6E5442] hover:bg-[#FAF6EE]/50",
          )}
        >
          <Target className="size-3.5" />
          <span>{isAr ? "المهام والمكافآت" : "Missions & Rewards"}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("settings")}
          className={cn(
            "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl text-[11.5px] font-extrabold transition",
            tab === "settings"
              ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs"
              : "text-[#6E5442] hover:bg-[#FAF6EE]/50",
          )}
        >
          <SlidersHorizontal className="size-3.5" />
          <span>{isAr ? "تخصيص الخطة" : "Customize Plan"}</span>
        </button>
      </div>

      {tab === "missions" ? (
        <div className="space-y-4">
          {/* Daily Missions List (Ultra-clean compact rows) */}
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
                const xpReward = getTaskXpReward(task.key);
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
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#EFE3CC] px-1.5 py-[2px] font-mono text-[9.5px] font-extrabold text-[#6E4212] tabular-nums">
                          <img src={REWARD_ASSETS.xpBadge} alt="" className="size-3 object-contain" />
                          +{xpReward}
                        </span>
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
                          const xp = claims.claimTask(task.key);
                          if (xp > 0) {
                            toast.success(
                              isAr ? `تم استلام +${xp} XP بنجاح!` : `Claimed +${xp} XP!`,
                            );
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
              {DAILY_TASK_MILESTONES.map((ms) => {
                const reached = completedCount >= ms.tasksRequired;
                const claimed = claims.claimedMilestoneIds.includes(ms.id);
                const asset =
                  ms.bonusKind === "cardGreen"
                    ? REWARD_ASSETS.cardGreen
                    : ms.bonusKind === "normalKey"
                      ? REWARD_ASSETS.keyNormal
                      : REWARD_ASSETS.xpBadge;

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
                    <p className="mt-1 text-[10px] font-extrabold leading-tight text-[#3B2518]">
                      {ms.labelAr}
                    </p>
                    <p className="font-mono text-[9px] font-bold text-[#8D5B34] tabular-nums">
                      +{ms.xp} XP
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
                            if (res.xp > 0 || res.bonusLabelAr) {
                              toast.success(
                                isAr
                                  ? `تم جمع +${res.xp} XP ${res.bonusLabelAr}`.trim()
                                  : `Claimed +${res.xp} XP!`,
                              );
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
      ) : (
        <Goals initialMode="settings" />
      )}
    </main>
  );
}
