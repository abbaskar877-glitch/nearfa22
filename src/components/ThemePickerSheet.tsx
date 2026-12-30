import { useRef, useState } from "react";
import { ArrowLeftRight, Check, Lock, Palette, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { canUseGlassMode, usePrefs } from "../lib/prefs";
import { getFlippedThemePair, THEMES, useTheme, type ThemeOption } from "../lib/themes";
import { cn } from "../lib/utils";

type FilterTab = "all" | "light" | "dark" | "custom";

const USER_ALLOWED_LEGACY_THEMES = new Set(["blobs-ink", "white", "obsidian", "night"]);
const GLASS_CLARITY_PRESETS = [25, 50, 70, 100];

export function ThemePickerSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const [prefs, updatePrefs] = usePrefs();
  const glassUnlocked = canUseGlassMode(user?.id, isDev);
  const [theme, setTheme, customColors, setCustomColors] = useTheme();
  const [tab, setTab] = useState<FilterTab>(isDev && theme === "custom" ? "custom" : "all");
  const lastTapRef = useRef<{ id: string; at: number } | null>(null);

  const flipPair = (opt?: ThemeOption) => {
    const flipped = getFlippedThemePair(theme, customColors, opt);
    setCustomColors(flipped);
    toast.success(opt ? `تم قلب ألوان «${opt.name}»` : "تم قلب ألوان المظهر");
  };

  if (!open) return null;

  const filteredThemes = THEMES.filter((opt) => {
    if (tab === "light") return opt.mode === "فاتح";
    if (tab === "dark") return opt.mode === "داكن";
    return true;
  });

  const tabs: Array<{ id: FilterTab; label: string }> = [
    { id: "all", label: "الكل" },
    { id: "light", label: "فاتح" },
    { id: "dark", label: "داكن" },
    ...(isDev ? [{ id: "custom" as const, label: "مخصّص" }] : []),
  ];

  const handleToggleGlass = () => {
    if (!glassUnlocked) {
      toast.info("وضع الزجاج مقفل حالياً — يتاح لحسابات مفعّلة فقط");
      return;
    }
    const next = !prefs.glassMode;
    updatePrefs({ glassMode: next });
    toast.success(next ? "تم تفعيل الوضع الزجاجي" : "تم إيقاف الوضع الزجاجي");
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-end bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      dir="rtl"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="الألوان والوضع الزجاجي"
        onClick={(e) => e.stopPropagation()}
        className="surface glass-panel mx-auto flex max-h-[90vh] w-full max-w-md animate-rise flex-col overflow-hidden rounded-t-[28px] border border-border/70 sm:rounded-[28px]"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-muted-foreground/35 sm:hidden" />

        {/* Clean Header */}
        <div className="flex items-center justify-between px-5 pb-3 pt-3.5">
          <div className="flex items-center gap-2.5">
            <span className="glass-icon-chip grid size-9 place-items-center rounded-xl bg-muted">
              <Palette className="size-4" />
            </span>
            <div>
              <h2 className="text-[15px] font-extrabold leading-tight">الألوان والمظهر</h2>
              <p className="text-[11px] text-muted-foreground">مرتّبة وبسيطة بلمسة واحدة</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="glass-pill grid size-9 place-items-center rounded-full bg-muted transition active:scale-95"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Single Scrollable Body: Glass Card + Clean Tabs + Color Grid */}
        <div className="flex-1 overflow-y-auto px-5 pb-8 space-y-4">
          {/* Sleek Liquid Glass Mode Card */}
          <div className="glass-soft-panel rounded-[20px] border border-border/70 bg-muted/45 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-[12px]",
                    prefs.glassMode && glassUnlocked
                      ? "bg-[linear-gradient(145deg,#A5D8FF_0%,#4F86F7_100%)] text-white shadow-sm"
                      : "bg-card text-muted-foreground border border-border/60",
                  )}
                >
                  {glassUnlocked ? (
                    <Sparkles className="size-4" strokeWidth={2.2} />
                  ) : (
                    <Lock className="size-4" strokeWidth={2.2} />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-extrabold leading-tight">
                    الوضع الزجاجي
                  </p>
                  <p className="truncate text-[10.5px] text-muted-foreground">
                    {!glassUnlocked
                      ? "مقفل حالياً"
                      : prefs.glassMode
                        ? `مفعّل · شفافية ${prefs.glassClarity}% · لمعان ${prefs.glassShine}%`
                        : "اضغط لتفعيل الزجاج السائل"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={glassUnlocked && prefs.glassMode}
                onClick={handleToggleGlass}
                className={cn(
                  "relative h-7 w-12 shrink-0 rounded-full border transition-colors",
                  glassUnlocked && prefs.glassMode
                    ? "border-sky-400/70 bg-sky-500"
                    : "border-border bg-muted-foreground/25",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 size-[22px] rounded-full bg-white shadow-sm transition-all",
                    glassUnlocked && prefs.glassMode ? "start-0.5" : "end-0.5",
                  )}
                />
              </button>
            </div>

            {glassUnlocked && prefs.glassMode && (
              <div className="space-y-2.5 border-t border-border/50 pt-2.5">
                {/* Quick clarity presets */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-muted-foreground">دقة الزجاج</span>
                  <div className="flex items-center gap-1" dir="ltr">
                    {GLASS_CLARITY_PRESETS.map((val) => {
                      const active = prefs.glassClarity === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => updatePrefs({ glassClarity: val })}
                          className={cn(
                            "rounded-lg px-2 py-1 text-[10px] font-extrabold tabular-nums transition",
                            active
                              ? "bg-primary text-primary-foreground shadow-xs"
                              : "bg-card/80 text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {val}%
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Shine slider */}
                <label className="flex items-center gap-3">
                  <span className="w-14 shrink-0 text-[11px] font-bold text-muted-foreground">
                    اللمعان
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={prefs.glassShine}
                    onChange={(e) => updatePrefs({ glassShine: Number(e.target.value) })}
                    className="h-1.5 flex-1 cursor-pointer accent-primary"
                  />
                  <span dir="ltr" className="w-9 text-end font-mono text-[10.5px] font-bold tabular-nums">
                    {prefs.glassShine}%
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* Clean Minimal Filter Tabs */}
          <div className="flex items-center justify-between gap-2">
            <div className="glass-soft-panel flex items-center gap-1 rounded-xl bg-muted/60 p-1">
              {tabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  aria-pressed={tab === item.id}
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[11.5px] font-bold transition",
                    tab === item.id
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {tab !== "custom" && (
              <button
                type="button"
                onClick={() => flipPair()}
                title="قلب اللون فاتح ⇄ داكن"
                className="glass-pill inline-flex shrink-0 items-center gap-1 rounded-xl bg-muted/80 px-2.5 py-2 text-[11px] font-bold text-foreground transition active:scale-95"
              >
                <ArrowLeftRight className="size-3.5" />
                <span>قلب</span>
              </button>
            )}
          </div>

          {tab === "custom" ? (
            <div className="space-y-3.5">
              <div className="overflow-hidden rounded-2xl border border-border shadow-sm">
                <div
                  className="flex items-center justify-between px-4 py-4"
                  style={{ backgroundColor: customColors.accent, color: customColors.bg }}
                >
                  <span className="text-sm font-bold">معاينة الواجهة</span>
                  <span className="font-mono text-xs opacity-85" dir="ltr">
                    {customColors.accent.toUpperCase()}
                  </span>
                </div>
                <div
                  className="flex items-center justify-between px-4 py-4"
                  style={{ backgroundColor: customColors.bg, color: customColors.accent }}
                >
                  <span className="text-sm font-bold">لون الخلفية</span>
                  <span className="font-mono text-xs opacity-85" dir="ltr">
                    {customColors.bg.toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="glass-soft-panel flex cursor-pointer items-center gap-2.5 rounded-2xl border border-border bg-muted/60 p-3">
                  <input
                    type="color"
                    value={customColors.bg}
                    onChange={(e) => setCustomColors({ ...customColors, bg: e.target.value })}
                    className="size-9 shrink-0 cursor-pointer overflow-hidden rounded-xl border-0 bg-transparent p-0"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-bold">الخلفية</span>
                    <span className="block font-mono text-[10.5px] text-muted-foreground" dir="ltr">
                      {customColors.bg.toUpperCase()}
                    </span>
                  </span>
                </label>

                <label className="glass-soft-panel flex cursor-pointer items-center gap-2.5 rounded-2xl border border-border bg-muted/60 p-3">
                  <input
                    type="color"
                    value={customColors.accent}
                    onChange={(e) => setCustomColors({ ...customColors, accent: e.target.value })}
                    className="size-9 shrink-0 cursor-pointer overflow-hidden rounded-xl border-0 bg-transparent p-0"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-bold">الأساسي</span>
                    <span className="block font-mono text-[10.5px] text-muted-foreground" dir="ltr">
                      {customColors.accent.toUpperCase()}
                    </span>
                  </span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCustomColors({
                      bg: customColors.accent,
                      accent: customColors.bg,
                    })
                  }
                  className="glass-pill flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-muted px-3 py-2.5 text-xs font-bold transition active:scale-[0.98]"
                >
                  <ArrowLeftRight className="size-3.5" />
                  <span>عكس اللونين</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCustomColors(customColors)}
                  className="glass-dark-btn flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground transition active:scale-[0.98]"
                >
                  <SlidersHorizontal className="size-3.5" />
                  <span>تفعيل</span>
                </button>
              </div>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-2.5">
              {filteredThemes.map((opt) => {
                const isUnlocked = isDev || USER_ALLOWED_LEGACY_THEMES.has(opt.id);
                const active = theme === opt.id;
                return (
                  <li key={opt.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      aria-disabled={!isUnlocked}
                      onClick={() => {
                        if (!isUnlocked) {
                          toast.info("هذا اللون مقفل حالياً — المتاح الأبيض والأسود فقط");
                          return;
                        }
                        if (isDev) {
                          const now = Date.now();
                          const prev = lastTapRef.current;
                          if (prev && prev.id === opt.id && now - prev.at < 380) {
                            lastTapRef.current = null;
                            flipPair(opt);
                            return;
                          }
                          lastTapRef.current = { id: opt.id, at: now };
                        }
                        setTheme(opt.id);
                      }}
                      className={cn(
                        "group w-full overflow-hidden rounded-2xl border-2 text-right transition",
                        !isUnlocked
                          ? "cursor-not-allowed border-border/40 opacity-50"
                          : active
                            ? "border-primary ring-2 ring-primary/25 active:scale-[0.98]"
                            : "border-border/55 hover:border-border active:scale-[0.98]",
                      )}
                    >
                      <span
                        className="flex h-10 items-center justify-between px-3 text-[10.5px] font-bold"
                        style={{ backgroundColor: opt.pair[0], color: opt.pair[1] }}
                      >
                        <span>{opt.mode}</span>
                        {!isUnlocked ? (
                          <Lock className="size-3.5" />
                        ) : active ? (
                          <span
                            className="grid size-5 place-items-center rounded-full"
                            style={{ backgroundColor: opt.pair[1], color: opt.pair[0] }}
                          >
                            <Check className="size-3" strokeWidth={3} />
                          </span>
                        ) : null}
                      </span>
                      <span
                        className="flex h-10 items-center justify-between px-3"
                        style={{ backgroundColor: opt.pair[1], color: opt.pair[0] }}
                      >
                        <span className="truncate text-[12px] font-extrabold">{opt.name}</span>
                        <span className="flex shrink-0 -space-x-1 space-x-reverse">
                          <span
                            className="size-3 rounded-full border border-black/15"
                            style={{ backgroundColor: opt.pair[0] }}
                          />
                          <span
                            className="size-3 rounded-full border border-black/15"
                            style={{ backgroundColor: opt.pair[1] }}
                          />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
