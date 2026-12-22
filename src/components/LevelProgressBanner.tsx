import { useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { Link } from "react-router-dom";
import {
  MAX_ACCOUNT_LEVEL,
  SMART_XP_REWARDS,
  totalXpForLevel,
  useLevelProgress,
  xpRequiredForLevelStep,
} from "../lib/levelSystem";
import { cn } from "../lib/utils";

interface LevelProgressBannerProps {
  variant?: "compact" | "full";
  className?: string;
}

const KEY_LEVEL_MILESTONES = [5, 10, 15, 20, 25, 35, 50] as const;

type PanelTab = "milestones" | "rewards";

/**
 * Refined, title-free Account Level & XP progress display.
 * - `compact`: quiet single-surface card with circular level ring and clean XP track for HomePage.
 * - `full`: calm, hairline-divided Profile panel with radial level ring, next-level meter,
 *   and clean segmented tabs for Level Milestones (1–50) and XP Distribution.
 */
export function LevelProgressBanner({
  variant = "compact",
  className,
}: LevelProgressBannerProps) {
  const lv = useLevelProgress();
  const [activeTab, setActiveTab] = useState<PanelTab>("milestones");

  if (variant === "compact") {
    const ringSize = 44;
    const stroke = 3.5;
    const radius = (ringSize - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const clampedPct = Math.max(0, Math.min(100, lv.progressPct));
    const dashOffset = circumference - (Math.max(clampedPct, lv.totalXp > 0 ? 4 : 0) / 100) * circumference;

    return (
      <Link
        to="/profile#level-system"
        className={cn(
          "surface group flex min-h-[64px] items-center gap-3.5 rounded-2xl px-4 py-3 transition duration-150 hover:bg-muted/35 active:scale-[0.99]",
          className,
        )}
      >
        {/* Minimal Precision Radial Level Ring */}
        <div className="relative grid size-11 shrink-0 place-items-center">
          <svg
            width={ringSize}
            height={ringSize}
            viewBox={`0 0 ${ringSize} ${ringSize}`}
            className="-rotate-90"
            aria-hidden="true"
          >
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={stroke}
              className="text-foreground/10"
            />
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="text-primary transition-all duration-500"
            />
          </svg>
          <span className="absolute font-display text-[15px] font-extrabold tabular-nums text-foreground">
            {lv.level}
          </span>
        </div>

        {/* Clean Typographic Metadata + Slim Track */}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[13.5px] font-bold text-foreground">
              المستوى {lv.level}
            </span>
            <span
              dir="ltr"
              className="shrink-0 font-display text-[11.5px] font-semibold tabular-nums text-muted-foreground"
            >
              {lv.totalXp.toLocaleString("en-US")} XP
            </span>
          </div>

          <div className="mt-1.5 h-[4px] w-full overflow-hidden rounded-full bg-foreground/10">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${Math.max(lv.totalXp > 0 ? 3 : 0, lv.progressPct)}%` }}
            />
          </div>

          <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground tabular-nums">
            <span className="truncate">
              {lv.isMaxLevel
                ? `اكتمل المستوى ${MAX_ACCOUNT_LEVEL}`
                : `متبقي ${lv.xpToNextLevel.toLocaleString("en-US")} XP للمستوى ${lv.level + 1}`}
            </span>
            <span className="shrink-0 font-medium text-foreground/75">{lv.progressPct}%</span>
          </div>
        </div>

        <ArrowLeft className="size-4 shrink-0 text-muted-foreground/70 transition-transform duration-150 group-hover:-translate-x-0.5 group-hover:text-foreground" />
      </Link>
    );
  }

  // Full Profile View
  const heroRingSize = 78;
  const heroStroke = 5;
  const heroRadius = (heroRingSize - heroStroke) / 2;
  const heroCirc = 2 * Math.PI * heroRadius;
  const heroPct = Math.max(0, Math.min(100, lv.progressPct));
  const heroDashOffset = heroCirc - (Math.max(heroPct, lv.totalXp > 0 ? 3 : 0) / 100) * heroCirc;

  return (
    <section
      id="level-system"
      aria-label="المستوى ونقاط الخبرة"
      className={cn("surface overflow-hidden rounded-3xl", className)}
    >
      {/* Top Level Overview */}
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            {/* Precision Radial Ring */}
            <div className="relative grid size-[78px] shrink-0 place-items-center">
              <svg
                width={heroRingSize}
                height={heroRingSize}
                viewBox={`0 0 ${heroRingSize} ${heroRingSize}`}
                className="-rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx={heroRingSize / 2}
                  cy={heroRingSize / 2}
                  r={heroRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={heroStroke}
                  className="text-foreground/10"
                />
                <circle
                  cx={heroRingSize / 2}
                  cy={heroRingSize / 2}
                  r={heroRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={heroStroke}
                  strokeLinecap="round"
                  strokeDasharray={heroCirc}
                  strokeDashoffset={heroDashOffset}
                  className="text-primary transition-all duration-500"
                />
              </svg>
              <div className="absolute flex flex-col items-center leading-none">
                <span className="font-display text-[26px] font-extrabold tabular-nums text-foreground">
                  {lv.level}
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">مستوى الحساب</p>
              <div className="mt-0.5 flex items-baseline gap-2">
                <h3 className="font-display text-2xl font-extrabold tracking-tight text-foreground tabular-nums">
                  المستوى {lv.level}
                </h3>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  / {MAX_ACCOUNT_LEVEL}
                </span>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
                <span className="font-semibold text-foreground" dir="ltr">
                  {lv.totalXp.toLocaleString("en-US")} XP
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {lv.isMaxLevel
                    ? "وصلت إلى أعلى مستوى"
                    : `متبقي ${lv.xpToNextLevel.toLocaleString("en-US")} XP للمستوى ${lv.level + 1}`}
                </span>
              </p>
            </div>
          </div>

          <div className="hidden text-left sm:block">
            <p className="text-[11px] font-medium text-muted-foreground">التقدّم الحالي</p>
            <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-foreground">
              {lv.progressPct}%
            </p>
          </div>
        </div>

        {/* Clean Progress Bar to Next Level */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs tabular-nums">
            <span className="font-medium text-muted-foreground">
              {lv.isMaxLevel
                ? `المستوى ${MAX_ACCOUNT_LEVEL}`
                : `المستوى ${lv.level} ← المستوى ${lv.level + 1}`}
            </span>
            <span dir="ltr" className="font-display font-semibold text-foreground">
              {lv.isMaxLevel
                ? "MAX"
                : `${lv.xpIntoCurrentLevel.toLocaleString("en-US")} / ${lv.stepXpRequired.toLocaleString("en-US")} XP`}
            </span>
          </div>
          <div className="h-[6px] w-full overflow-hidden rounded-full bg-foreground/10">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${Math.max(lv.totalXp > 0 ? 2 : 0, lv.progressPct)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Segmented Switcher Bar */}
      <div className="border-t border-border/70 px-5 pt-4 pb-2 sm:px-6">
        <div
          role="tablist"
          aria-label="تفاصيل نظام المستوى"
          className="grid grid-cols-2 gap-1 rounded-xl bg-muted/70 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "milestones"}
            onClick={() => setActiveTab("milestones")}
            className={cn(
              "min-h-[38px] rounded-lg px-3 text-xs font-bold transition whitespace-nowrap",
              activeTab === "milestones"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            محطات المستويات
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "rewards"}
            onClick={() => setActiveTab("rewards")}
            className={cn(
              "min-h-[38px] rounded-lg px-3 text-xs font-bold transition whitespace-nowrap",
              activeTab === "rewards"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            توزيع نقاط XP
          </button>
        </div>
      </div>

      {/* Hairline-Divided Content List (Zero Nested Card Clutter) */}
      <div className="px-5 pb-4 sm:px-6">
        {activeTab === "milestones" ? (
          <ul className="divide-y divide-border/60">
            {KEY_LEVEL_MILESTONES.map((targetLv) => {
              const requiredTotal = totalXpForLevel(targetLv);
              const stepSize = xpRequiredForLevelStep(Math.max(1, targetLv - 1));
              const reached = lv.level >= targetLv;
              const pct = Math.max(
                0,
                Math.min(100, Math.round((lv.totalXp / Math.max(1, requiredTotal)) * 100)),
              );
              const remaining = Math.max(0, requiredTotal - lv.totalXp);

              return (
                <li
                  key={targetLv}
                  className="flex min-h-[54px] items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-full font-display text-xs font-extrabold tabular-nums",
                        reached
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground",
                      )}
                    >
                      {reached ? <Check className="size-4" /> : targetLv}
                    </span>

                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-foreground tabular-nums">
                        المستوى {targetLv}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                        {reached
                          ? "مكتمل"
                          : `متبقي ${remaining.toLocaleString("en-US")} XP · قفزة المرحلة ${stepSize.toLocaleString("en-US")} XP`}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-left">
                    <p
                      dir="ltr"
                      className="font-display text-xs font-bold tabular-nums text-foreground"
                    >
                      {requiredTotal.toLocaleString("en-US")} XP
                    </p>
                    <p className="mt-0.5 text-[10.5px] font-medium tabular-nums text-muted-foreground">
                      {reached ? "100%" : `${pct}%`}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="divide-y divide-border/60">
            {SMART_XP_REWARDS.map((rule) => (
              <li
                key={rule.id}
                className="flex min-h-[54px] items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-foreground">{rule.labelAr}</p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{rule.noteAr}</p>
                </div>
                <span
                  dir="ltr"
                  className="shrink-0 font-display text-xs font-extrabold tabular-nums text-primary"
                >
                  {rule.xpText}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
