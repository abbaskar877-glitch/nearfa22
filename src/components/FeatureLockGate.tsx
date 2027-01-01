import React from "react";
import { ArrowRight, Compass, Lock, Sparkles, Unlock } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { isKidsSafePath, useKidsMode } from "../lib/kidsMode";
import {
  FEATURE_UNLOCK_RULES,
  useDevUnlockBypass,
  useRouteUnlockStatus,
} from "../lib/levelUnlocks";
import { useSpecialFullLearningAccess } from "../lib/userHandle";
import { cn } from "../lib/utils";

export function FeatureLockGate({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { isKidsMode } = useKidsMode();
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasFullLearningAccess = useSpecialFullLearningAccess(user);
  const [devBypass, setDevBypass] = useDevUnlockBypass();
  const {
    rule,
    requiredLevel,
    currentLevel,
    totalXp,
    requiredXp,
    xpRemaining,
    isUnlocked,
  } = useRouteUnlockStatus(pathname);

  if ((isKidsMode && isKidsSafePath(pathname)) || isUnlocked || isDev || hasFullLearningAccess || !rule) {
    return <>{children}</>;
  }

  const pct =
    requiredXp > 0
      ? Math.max(4, Math.min(100, Math.round((totalXp / requiredXp) * 100)))
      : 0;

  return (
    <main
      dir="rtl"
      className="mx-auto flex min-h-[calc(100dvh-5rem)] max-w-lg flex-col justify-center px-5 py-8 text-foreground"
    >
      <div className="surface rounded-[28px] border border-border/80 p-6 shadow-sm">
        <div className="flex items-start gap-3.5">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary">
            <Lock className="size-5.5" strokeWidth={2.1} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-primary">
              يُفتح في المستوى {requiredLevel}
            </p>
            <h1 className="mt-0.5 font-display text-xl font-extrabold leading-snug text-foreground">
              {rule.titleAr}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              {rule.summaryAr}
            </p>
          </div>
        </div>

        {/* Clean Progress Toward Unlock */}
        <div className="mt-5 border-t border-border/70 pt-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-muted-foreground">
              مستواك الحالي: <span className="text-foreground">المستوى {currentLevel}</span>
            </span>
            <span dir="ltr" className="font-mono text-[11px] text-primary tabular-nums">
              {totalXp.toLocaleString("en-US")} / {requiredXp.toLocaleString("en-US")} XP
            </span>
          </div>

          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>

          <p className="mt-2 text-[11.5px] font-semibold text-muted-foreground">
            {requiredLevel === 2
              ? "أكمل أول مرحلتين فقط في المسار التعليمي لفتح هذا القسم فوراً."
              : `متبقّي لك ${xpRemaining.toLocaleString("en-US")} XP للوصول إلى المستوى ${requiredLevel} وفتح هذا القسم.`}
          </p>
        </div>

        {/* Primary Action */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <Link
            to="/learn"
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-xs font-extrabold text-primary-foreground shadow-sm transition hover:opacity-95 active:scale-[0.98]"
          >
            <Sparkles className="size-4" />
            <span>متابعة المسار لرفع المستوى</span>
          </Link>
          <Link
            to="/"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-border bg-background/70 px-4 text-xs font-bold text-foreground transition hover:bg-muted/60 active:scale-[0.98]"
          >
            <ArrowRight className="size-3.5" />
            <span>الرئيسية</span>
          </Link>
        </div>

        {isDev && (
          <div className="mt-4 border-t border-border/70 pt-3">
            <button
              type="button"
              onClick={() => setDevBypass(true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-primary/45 bg-primary/8 px-3 py-2 text-[11.5px] font-bold text-primary transition hover:bg-primary/14"
            >
              <Unlock className="size-3.5" />
              <span>تخطي القفل للمعاينة (حساب المطوّر فقط)</span>
            </button>
          </div>
        )}
      </div>

      {/* Upcoming Unlock Roadmap (Levels 1 -> 8) */}
      <div className="mt-5 px-1">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
          <Compass className="size-3.5" />
          <span>خريطة فتح المميزات (المستوى ١ إلى ٨)</span>
        </div>
        <div className="divide-y divide-border/60 rounded-2xl border border-border/70 bg-card/70">
          {FEATURE_UNLOCK_RULES.map((item) => {
            const done = currentLevel >= item.requiredLevel;
            const isCurrentTarget = item.id === rule.id;
            return (
              <div
                key={item.id}
                className={cn(
                  "flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs",
                  isCurrentTarget && "bg-primary/6",
                )}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-lg text-[10.5px] font-extrabold tabular-nums",
                      done
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : isCurrentTarget
                          ? "bg-primary/15 text-primary"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {item.requiredLevel}
                  </span>
                  <span
                    className={cn(
                      "truncate",
                      done
                        ? "font-semibold text-foreground"
                        : isCurrentTarget
                          ? "font-extrabold text-foreground"
                          : "text-muted-foreground",
                    )}
                  >
                    {item.titleAr}
                  </span>
                </div>
                <span
                  className={cn(
                    "shrink-0 text-[10.5px] font-bold",
                    done ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground",
                  )}
                >
                  {done ? "مفتوح" : `المستوى ${item.requiredLevel}`}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
