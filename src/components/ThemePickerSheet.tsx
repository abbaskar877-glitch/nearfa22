import { useRef, useState } from "react";
import { ArrowLeftRight, Check, Lock, Palette, SlidersHorizontal, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { getFlippedThemePair, THEMES, useTheme, type ThemeOption } from "../lib/themes";
import { cn } from "../lib/utils";

type FilterTab = "all" | "new" | "light" | "dark" | "custom";

const USER_ALLOWED_LEGACY_THEMES = new Set(["blobs-ink", "white", "obsidian", "night"]);

export function ThemePickerSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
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
    if (tab === "new") return Boolean(opt.isNew);
    if (tab === "light") return opt.mode === "فاتح";
    if (tab === "dark") return opt.mode === "داكن";
    return true;
  });

  const featuredCount = THEMES.filter((t) => Boolean(t.isNew)).length;
  const tabs: Array<{ id: FilterTab; label: string }> = [
    { id: "all", label: `الكل (${THEMES.length})` },
    { id: "new", label: `المختارة (${featuredCount})` },
    { id: "light", label: "فاتح" },
    { id: "dark", label: "داكن" },
    ...(isDev ? [{ id: "custom" as const, label: "لون مخصص" }] : []),
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-background/70 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="اختيار ألوان التطبيق"
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex max-h-[88vh] w-full max-w-md animate-rise flex-col rounded-t-3xl sm:rounded-3xl"
      >
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-muted-foreground/40 sm:hidden" />

        <div className="flex items-center justify-between px-5 pb-3 pt-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-muted">
              <Palette className="size-4" />
            </span>
            <div>
              <h2 className="text-base font-bold leading-tight">الألوان والمظهر</h2>
              <p className="text-[11px] text-muted-foreground">اختر اللون المناسب بلمسة واحدة</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-9 place-items-center rounded-full bg-muted transition active:scale-95"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Single-line filter tabs */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-5 pb-3">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-pressed={tab === item.id}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-medium transition",
                tab === item.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === "custom" ? (
          <div className="space-y-4 overflow-y-auto px-5 pb-8 pt-1">
            {/* Live preview card */}
            <div className="overflow-hidden rounded-2xl border border-border shadow-sm">
              <div
                className="flex items-center justify-between px-4 py-5"
                style={{ backgroundColor: customColors.accent, color: customColors.bg }}
              >
                <span className="text-sm font-bold">معاينة الواجهة</span>
                <span className="text-xs font-mono opacity-85" dir="ltr">
                  {customColors.accent.toUpperCase()}
                </span>
              </div>
              <div
                className="flex items-center justify-between px-4 py-5"
                style={{ backgroundColor: customColors.bg, color: customColors.accent }}
              >
                <span className="text-sm font-bold">لون الخلفية والقراءة</span>
                <span className="text-xs font-mono opacity-85" dir="ltr">
                  {customColors.bg.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-border bg-muted/60 p-3">
                <input
                  type="color"
                  value={customColors.bg}
                  onChange={(e) =>
                    setCustomColors({ ...customColors, bg: e.target.value })
                  }
                  className="size-10 shrink-0 cursor-pointer overflow-hidden rounded-xl border-0 bg-transparent p-0"
                />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold">لون الخلفية</span>
                  <span className="block font-mono text-[11px] text-muted-foreground" dir="ltr">
                    {customColors.bg.toUpperCase()}
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-border bg-muted/60 p-3">
                <input
                  type="color"
                  value={customColors.accent}
                  onChange={(e) =>
                    setCustomColors({ ...customColors, accent: e.target.value })
                  }
                  className="size-10 shrink-0 cursor-pointer overflow-hidden rounded-xl border-0 bg-transparent p-0"
                />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold">اللون الأساسي</span>
                  <span className="block font-mono text-[11px] text-muted-foreground" dir="ltr">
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
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-muted px-4 py-2.5 text-xs font-semibold transition active:scale-[0.98]"
              >
                <ArrowLeftRight className="size-4" />
                عكس اللونين (فاتح / داكن)
              </button>
              <button
                type="button"
                onClick={() => setCustomColors(customColors)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition active:scale-[0.98]"
              >
                <SlidersHorizontal className="size-3.5" />
                تفعيل
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-y-auto">
            <div className="flex items-center justify-between gap-2 px-5 pb-2 pt-0.5">
              <p className="text-[11px] text-muted-foreground">
                اضغط مرتين على أي لون لقلبه (فاتح ⇄ داكن)
              </p>
              <button
                type="button"
                onClick={() => flipPair()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-muted px-2.5 py-1.5 text-[11px] font-semibold text-foreground transition hover:bg-muted/80 active:scale-95"
              >
                <ArrowLeftRight className="size-3.5" />
                <span>قلب اللون</span>
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-3 px-5 pb-8 pt-1">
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
                          ? "cursor-not-allowed border-border/40 opacity-55"
                          : active
                            ? "border-primary ring-2 ring-primary/25 active:scale-[0.98]"
                            : "border-border/60 hover:border-border active:scale-[0.98]",
                      )}
                    >
                    {/* Two-tone swatch preview matching uploaded aesthetic cards */}
                    <span className="relative block overflow-hidden">
                      <span
                        className="flex h-11 items-center justify-between px-3 text-[11px] font-bold"
                        style={{ backgroundColor: opt.pair[0], color: opt.pair[1] }}
                      >
                        <span>أهلاً بك</span>
                        {!isUnlocked ? (
                          <Lock className="size-3.5" />
                        ) : active ? (
                          <span
                            className="grid size-5 place-items-center rounded-full"
                            style={{ backgroundColor: opt.pair[1], color: opt.pair[0] }}
                          >
                            <Check className="size-3" strokeWidth={3} />
                          </span>
                        ) : (
                          <span className="text-[10px] opacity-80">{opt.mode}</span>
                        )}
                      </span>
                      <span
                        className="flex h-11 items-center justify-between px-3"
                        style={{ backgroundColor: opt.pair[1], color: opt.pair[0] }}
                      >
                        <span className="truncate text-xs font-bold">{opt.name}</span>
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
                    </span>
                  </button>
                </li>
              );
            })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
