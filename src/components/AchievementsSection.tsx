import { useState } from "react";
import {
  Award,
  BookOpen,
  Briefcase,
  Check,
  ChevronLeft,
  Flame,
  GraduationCap,
  Lock,
  Palette,
  Sparkles,
  Star,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import {
  ACHIEVEMENT_TIERS,
  useAchievements,
  type AchievementBadge,
  type AchievementIconKind,
  type AchievementTier,
} from "../lib/achievements";
import { useAuth } from "../lib/auth";
import { isDeveloperAdmin } from "../lib/communityStories";
import { getLangInfo, getLocalizedLangName, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";
import { lazy, Suspense } from "react";

const LazyWardrobeSheet = lazy(() =>
  import("./CompanionWardrobeSheet").then((m) => ({
    default: m.CompanionWardrobeSheet,
  })),
);

const BADGE_ICONS: Record<AchievementIconKind, typeof Award> = {
  sparkles: Sparkles,
  flame: Flame,
  trophy: Trophy,
  book: BookOpen,
  award: Award,
  star: Star,
  briefcase: Briefcase,
  graduation: GraduationCap,
  zap: Zap,
};

function AchievementBadgeIcon3D({
  kind,
  unlocked,
  size = "md",
}: {
  kind: AchievementIconKind;
  unlocked: boolean;
  size?: "sm" | "md";
}) {
  const Icon = BADGE_ICONS[kind] ?? Award;
  const boxDims = size === "sm" ? "size-10 rounded-xl" : "size-11 rounded-2xl";
  const iconDims = size === "sm" ? "size-[18px]" : "size-5";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden border transition-transform duration-200",
        boxDims,
        unlocked
          ? "border-primary/40 text-primary-foreground group-hover:scale-[1.05] group-active:scale-95"
          : "border-border/70 bg-muted/70 text-muted-foreground",
      )}
      style={
        unlocked
          ? {
              background:
                "linear-gradient(160deg, color-mix(in oklab, var(--primary) 88%, white 18%) 0%, var(--primary) 65%, color-mix(in oklab, var(--primary) 84%, black 16%) 100%)",
              boxShadow:
                "0 3px 0 color-mix(in oklab, var(--primary) 62%, black 38%), 0 6px 14px -6px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.3)",
            }
          : {
              background:
                "linear-gradient(160deg, color-mix(in oklab, var(--secondary) 92%, white 8%) 0%, var(--secondary) 100%)",
              boxShadow:
                "inset 0 2px 4px rgba(0, 0, 0, 0.14), 0 1px 0 rgba(255, 255, 255, 0.08)",
            }
      }
    >
      {unlocked && (
        <span
          className="pointer-events-none absolute inset-x-1 top-0.5 h-1/2 rounded-t-xl opacity-25"
          style={{
            background: "linear-gradient(180deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 100%)",
          }}
        />
      )}
      <span className="relative z-10 grid place-items-center">
        <Icon
          className={cn(
            iconDims,
            "absolute translate-y-[1.5px]",
            unlocked ? "opacity-20" : "opacity-10",
          )}
          strokeWidth={2.4}
        />
        <Icon
          className={cn(
            iconDims,
            "relative",
            unlocked ? "drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.22)]" : "opacity-55",
          )}
          fill="currentColor"
          fillOpacity={unlocked ? 0.16 : 0.06}
          strokeWidth={2}
        />
      </span>
      <span
        className={cn(
          "absolute bottom-0.5 left-0.5 grid size-3.5 place-items-center rounded-full",
          unlocked
            ? "bg-primary-foreground/20 text-primary-foreground"
            : "bg-background/70 text-muted-foreground",
        )}
      >
        {unlocked ? <Check className="size-2.5" strokeWidth={3} /> : <Lock className="size-2" />}
      </span>
    </span>
  );
}

export function AchievementsSection({ variant = "card" }: { variant?: "card" | "row" } = {}) {
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const [prefs] = usePrefs();
  const { badges, unlockedCount, totalCount } = useAchievements(prefs.active);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<AchievementBadge | null>(null);

  const langInfo = getLangInfo(prefs.active);
  const localizedLangName = getLocalizedLangName(prefs.active, prefs.uiLang);

  const previewBadges = [...badges]
    .sort((a, b) => {
      if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
      const ratioA = Math.min(1, a.current / a.target);
      const ratioB = Math.min(1, b.current / b.target);
      return ratioB - ratioA;
    })
    .slice(0, 3);

  const openBadge = (badge: AchievementBadge) => {
    setSelectedBadge(badge);
    setSheetOpen(true);
  };

  if (variant === "row") {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            setSelectedBadge(null);
            setSheetOpen(true);
          }}
          className="flex w-full items-center gap-3 px-4 py-3.5 text-right transition hover:bg-muted/40 active:bg-muted"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-foreground">
            <Award className="size-4" />
          </span>
          <span className="flex-1 text-sm">الأوسمة الـ 5 مستويات</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {unlockedCount}/{totalCount} وسام
          </span>
          <ChevronLeft className="size-4 text-muted-foreground" />
        </button>

        {sheetOpen && (
          <AchievementsModal
            badges={badges}
            unlockedCount={unlockedCount}
            langLabel={`${langInfo.flag} ${localizedLangName}`}
            initialSelected={selectedBadge}
            onOpenWardrobe={() => {
              setSheetOpen(false);
              setWardrobeOpen(true);
            }}
            onClose={() => setSheetOpen(false)}
          />
        )}
        {isDev && wardrobeOpen && (
          <Suspense fallback={null}>
            <LazyWardrobeSheet open={wardrobeOpen} onClose={() => setWardrobeOpen(false)} />
          </Suspense>
        )}
      </>
    );
  }

  return (
    <section aria-label="الأوسمة" className="mt-6">
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-semibold text-muted-foreground">الأوسمة (5 مستويات)</h3>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            · {unlockedCount}/{totalCount}
          </span>
        </div>
        {isDev && (
          <button
            type="button"
            onClick={() => setWardrobeOpen(true)}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-primary"
          >
            <Palette className="size-3.5" />
            <span>خزانة نا وني</span>
          </button>
        )}
      </div>

      <div className="surface rounded-2xl p-3">
        <ul className="grid grid-cols-3 gap-2" aria-label="أبرز الأوسمة">
          {previewBadges.map((badge) => {
            const pct = Math.min(100, Math.round((badge.current / badge.target) * 100));
            return (
              <li key={badge.id}>
                <button
                  type="button"
                  onClick={() => openBadge(badge)}
                  className={cn(
                    "group flex min-h-[120px] w-full flex-col items-center justify-between rounded-2xl border p-2.5 text-center transition active:scale-[0.97]",
                    badge.unlocked
                      ? "border-primary/35 bg-background/55"
                      : "border-border/70 bg-background/25",
                  )}
                >
                  <AchievementBadgeIcon3D kind={badge.icon} unlocked={badge.unlocked} size="md" />

                  <span className="mt-1.5 w-full">
                    <span
                      className={cn(
                        "line-clamp-2 block text-[10.5px] font-bold leading-snug",
                        badge.unlocked ? "text-foreground" : "text-foreground/75",
                      )}
                    >
                      {badge.titleAr}
                    </span>
                    <span className="mt-0.5 block text-[9px] font-semibold text-primary line-clamp-1">
                      {badge.rewardLabelAr.replace(/^يفتح:\s*/, "")}
                    </span>
                    {!badge.unlocked && (
                      <span className="mt-1 block h-1 w-full overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-primary/70 transition-all"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          onClick={() => {
            setSelectedBadge(null);
            setSheetOpen(true);
          }}
          className="mt-2.5 flex h-8 w-full items-center justify-center gap-1 rounded-xl border border-border/70 bg-background/40 text-[11px] font-semibold text-foreground transition active:scale-[0.98]"
        >
          <span>عرض جميع المستويات الـ 5 ({totalCount} وساماً)</span>
          <ChevronLeft className="size-3.5 text-muted-foreground" />
        </button>
      </div>

      {sheetOpen && (
        <AchievementsModal
          badges={badges}
          unlockedCount={unlockedCount}
          langLabel={`${langInfo.flag} ${localizedLangName}`}
          initialSelected={selectedBadge}
          onOpenWardrobe={() => {
            setSheetOpen(false);
            setWardrobeOpen(true);
          }}
          onClose={() => setSheetOpen(false)}
        />
      )}
      {isDev && wardrobeOpen && (
        <Suspense fallback={null}>
          <LazyWardrobeSheet open={wardrobeOpen} onClose={() => setWardrobeOpen(false)} />
        </Suspense>
      )}
    </section>
  );
}

type TierFilter = "all" | AchievementTier;

function AchievementsModal({
  badges,
  unlockedCount,
  langLabel,
  initialSelected,
  onOpenWardrobe,
  onClose,
}: {
  badges: AchievementBadge[];
  unlockedCount: number;
  langLabel: string;
  initialSelected: AchievementBadge | null;
  onOpenWardrobe: () => void;
  onClose: () => void;
}) {
  const [tierFilter, setTierFilter] = useState<TierFilter>(
    initialSelected ? initialSelected.tier : "all",
  );
  const [focused, setFocused] = useState<AchievementBadge | null>(initialSelected);

  const visibleTiers =
    tierFilter === "all"
      ? ACHIEVEMENT_TIERS
      : ACHIEVEMENT_TIERS.filter((t) => t.tier === tierFilter);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-background/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="الأوسمة الـ 5 مستويات"
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex max-h-[88dvh] w-full max-w-lg animate-rise flex-col rounded-t-3xl px-4 pb-6 pt-3 sm:rounded-3xl sm:border sm:border-border/70"
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/40 sm:hidden" />
        <div className="mt-2 flex items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-base font-extrabold">الأوسمة (5 مستويات متدرّجة)</h2>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              مفتوح {unlockedCount}/{badges.length} · بدون تخصص إجباري · {langLabel}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenWardrobe}
              className="inline-flex h-8 items-center gap-1 rounded-xl bg-primary px-2.5 text-[11px] font-bold text-primary-foreground transition active:scale-95"
            >
              <Palette className="size-3.5" />
              <span>خزانة نا وني</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="grid size-8 place-items-center rounded-full bg-muted"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {focused && (
          <div className="mt-3 flex items-start gap-3 rounded-2xl border border-primary/35 bg-background/60 p-3">
            <AchievementBadgeIcon3D kind={focused.icon} unlocked={focused.unlocked} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{focused.titleAr}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{focused.descriptionAr}</p>
              <p className="mt-1 text-[11px] font-bold text-primary">{focused.rewardLabelAr}</p>
              <p className="mt-0.5 text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                {focused.unlocked
                  ? `تم الإنجاز (${focused.target.toLocaleString("en")} ${focused.unitAr})`
                  : `التقدّم: ${focused.current.toLocaleString("en")} من ${focused.target.toLocaleString("en")} ${focused.unitAr}`}
              </p>
            </div>
          </div>
        )}

        <nav className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setTierFilter("all")}
            className={cn(
              "h-8 shrink-0 rounded-xl px-3 text-[11px] font-bold transition",
              tierFilter === "all"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            كل المستويات (5)
          </button>
          {ACHIEVEMENT_TIERS.map((t) => (
            <button
              key={t.tier}
              type="button"
              onClick={() => setTierFilter(t.tier)}
              className={cn(
                "h-8 shrink-0 rounded-xl px-3 text-[11px] font-bold transition whitespace-nowrap",
                tierFilter === t.tier
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              المستوى {t.tier} · {t.difficultyAr}
            </button>
          ))}
        </nav>

        <div className="mt-2.5 flex-1 space-y-4 overflow-y-auto pb-2">
          {visibleTiers.map((tierMeta) => {
            const tierBadges = badges.filter((b) => b.tier === tierMeta.tier);
            const tierDone = tierBadges.filter((b) => b.unlocked).length;
            return (
              <div key={tierMeta.tier} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: tierMeta.accentHex }}
                    />
                    <h3 className="text-xs font-extrabold text-foreground">{tierMeta.titleAr}</h3>
                  </div>
                  <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                    {tierMeta.difficultyAr} · {tierDone}/{tierBadges.length}
                  </span>
                </div>

                <ul className="grid grid-cols-2 gap-2">
                  {tierBadges.map((badge) => {
                    const pct = Math.min(100, Math.round((badge.current / badge.target) * 100));
                    return (
                      <li key={badge.id}>
                        <button
                          type="button"
                          onClick={() => setFocused(badge)}
                          className={cn(
                            "group flex h-full w-full flex-col justify-between rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                            focused?.id === badge.id
                              ? "border-primary bg-secondary"
                              : badge.unlocked
                                ? "border-primary/35 bg-background/60"
                                : "border-border bg-background/30",
                          )}
                        >
                          <div className="flex items-start gap-2">
                            <AchievementBadgeIcon3D kind={badge.icon} unlocked={badge.unlocked} size="sm" />
                            <div className="min-w-0 flex-1">
                              <span className="line-clamp-2 block text-[11px] font-bold leading-snug text-foreground">
                                {badge.titleAr}
                              </span>
                              <span className="mt-0.5 block text-[10px] font-semibold text-primary line-clamp-1">
                                {badge.rewardLabelAr.replace(/^يفتح:\s*/, "")}
                              </span>
                            </div>
                          </div>
                          <div className="mt-2">
                            <div className="flex items-center justify-between text-[9.5px] text-muted-foreground tabular-nums">
                              <span>{badge.unlocked ? "مكتمل" : `${pct}%`}</span>
                              <span>
                                {Math.min(badge.current, badge.target).toLocaleString("en")}/
                                {badge.target.toLocaleString("en")}
                              </span>
                            </div>
                            <span className="mt-1 block h-1 w-full overflow-hidden rounded-full bg-muted">
                              <span
                                className="block h-full rounded-full bg-primary transition-all"
                                style={{ width: `${badge.unlocked ? 100 : Math.max(4, pct)}%` }}
                              />
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
