import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  LayoutGrid,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Type,
  Wallpaper,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  compressWallpaperFile,
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  FONT_SCALE_PRESETS,
  getHomeDesignPreset,
  HOME_BLOCK_LABELS,
  HOME_GROUP_LABELS,
  HOME_ITEM_CATALOG,
  HOME_LAYOUT_DESIGNS,
  isStudioAppDesign,
  STUDIO_APP_DESIGNS,
  useCustomization,
  type HomeDesignPresetId,
  type HomeGroupId,
  type HomeItemId,
  type StudioAppDesignId,
} from "../lib/customization";
import { useAuth } from "../lib/auth";
import { isDeveloperAdmin } from "../lib/communityStories";
import { getFlippedThemePair, THEMES, useTheme, type ThemeOption } from "../lib/themes";
import { cn } from "../lib/utils";

export type CustomizeTab = "colors" | "font" | "layout" | "wallpaper";
type ThemeFilterTab = "all" | "new" | "light" | "dark" | "custom";

const ITEM_TITLE_MAP = new Map<HomeItemId, string>(
  HOME_ITEM_CATALOG.map((item) => [item.id, item.title]),
);

const GROUP_IDS: HomeGroupId[] = ["review", "start", "media", "special"];

export function CustomizationSheet({
  open,
  onClose,
  initialTab = "colors",
}: {
  open: boolean;
  onClose: () => void;
  initialTab?: CustomizeTab;
}) {
  const [tab, setTab] = useState<CustomizeTab>(initialTab);
  const [theme, setTheme, customColors, setCustomColors] = useTheme();
  const [themeFilter, setThemeFilter] = useState<ThemeFilterTab>(
    theme === "custom" ? "custom" : "all",
  );
  const [uploadingWallpaper, setUploadingWallpaper] = useState(false);
  const lastTapRef = useRef<{ id: string; at: number } | null>(null);

  const {
    customization,
    updateFontScale,
    updateWallpaper,
    applyHomeDesignPreset,
    setUseDesignPalette,
    moveSectionBlock,
    toggleSectionVisibility,
    moveHomeItemWithinOrAcross,
    moveHomeItemToGroup,
    toggleHomeItemVisibility,
    resetHomeLayout,
  } = useCustomization();
  const [applyPresetOrder, setApplyPresetOrder] = useState(true);
  const activeDesignId = customization.homeLayout.designId;
  const activeStudioDesign = isStudioAppDesign(activeDesignId)
    ? getHomeDesignPreset(activeDesignId)
    : null;
  const useStudioPalette = customization.homeLayout.useDesignPalette !== false;

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);

  if (!open || !isDev) return null;

  const filteredThemes = THEMES.filter((opt) => {
    if (themeFilter === "new") return Boolean(opt.isNew);
    if (themeFilter === "light") return opt.mode === "فاتح";
    if (themeFilter === "dark") return opt.mode === "داكن";
    return true;
  });

  const featuredCount = THEMES.filter((t) => Boolean(t.isNew)).length;
  const themeTabs: Array<{ id: ThemeFilterTab; label: string }> = [
    { id: "all", label: `الكل (${THEMES.length})` },
    { id: "new", label: `المختارة (${featuredCount})` },
    { id: "light", label: "فاتح" },
    { id: "dark", label: "داكن" },
    { id: "custom", label: "لون مخصص" },
  ];

  const mainTabs: Array<{
    id: CustomizeTab;
    label: string;
    icon: typeof Palette;
  }> = [
    { id: "colors", label: "الألوان", icon: Palette },
    { id: "font", label: "حجم الخط", icon: Type },
    { id: "layout", label: "الواجهة", icon: LayoutGrid },
    { id: "wallpaper", label: "الخلفية", icon: Wallpaper },
  ];

  const handleWallpaperPick = async (file?: File) => {
    if (!file) return;
    setUploadingWallpaper(true);
    try {
      const dataUrl = await compressWallpaperFile(file);
      const res = updateWallpaper({ dataUrl });
      if (!res.ok) {
        toast.error(res.error ?? "تعذّر حفظ الخلفية");
      } else {
        toast.success("تم تعيين خلفية التطبيق بنجاح");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تحميل الصورة");
    } finally {
      setUploadingWallpaper(false);
    }
  };

  const fontPct = Math.round(customization.fontScale * 100);
  const activeFontPreset = FONT_SCALE_PRESETS.find(
    (p) => Math.abs(p.value - customization.fontScale) < 0.025,
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end bg-background/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="تخصيص التطبيق"
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex max-h-[90dvh] w-full max-w-lg animate-rise flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl sm:border sm:border-border/70 sm:shadow-2xl"
      >
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-muted-foreground/40 sm:hidden" />

        <div className="flex shrink-0 items-center justify-between px-5 pb-3 pt-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-muted">
              <SlidersHorizontal className="size-4" />
            </span>
            <div>
              <h2 className="text-base font-bold leading-tight">تخصيص</h2>
              <p className="text-[11px] text-muted-foreground">
                الألوان، حجم الخط، ترتيب الرئيسية، وخلفية التطبيق
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid min-h-[44px] min-w-[44px] place-items-center rounded-full bg-muted transition active:scale-95"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="grid shrink-0 grid-cols-4 gap-1.5 border-b border-border/70 px-4 pb-3">
          {mainTabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-1.5 text-[11px] font-semibold transition active:scale-95",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted/70 text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4">
          {tab === "colors" && (
            <div className="space-y-3.5">
              {activeStudioDesign && (
                <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-border bg-background/70 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-foreground">
                      تصميم «{activeStudioDesign.name}» مفعّل
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {useStudioPalette
                        ? "يستخدم ألوانه الأصلية — اختر أي لون أدناه لتغييره بحرية"
                        : "يستخدم لونك المخصص مع الحفاظ على شكل التصميم"}
                    </p>
                  </div>
                  {!useStudioPalette && (
                    <button
                      type="button"
                      onClick={() => {
                        setUseDesignPalette(true);
                        toast.success(`تمت استعادة ألوان «${activeStudioDesign.name}» الأصلية`);
                      }}
                      className="shrink-0 rounded-xl bg-primary px-3 py-1.5 text-[11px] font-semibold text-primary-foreground transition active:scale-95"
                    >
                      ألوان التصميم
                    </button>
                  )}
                </div>
              )}

              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
                {themeTabs.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setThemeFilter(item.id)}
                    aria-pressed={themeFilter === item.id}
                    className={cn(
                      "min-h-[36px] shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-medium transition",
                      themeFilter === item.id
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-muted text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {themeFilter === "custom" ? (
                <div className="space-y-4">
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
                      <span className="text-sm font-bold">لون الخلفية والقراءة</span>
                      <span className="font-mono text-xs opacity-85" dir="ltr">
                        {customColors.bg.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex min-h-[56px] cursor-pointer items-center gap-2.5 rounded-2xl border border-border bg-muted/60 p-3">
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

                    <label className="flex min-h-[56px] cursor-pointer items-center gap-2.5 rounded-2xl border border-border bg-muted/60 p-3">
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
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-muted px-4 py-2 text-xs font-semibold transition active:scale-[0.98]"
                    >
                      <ArrowLeftRight className="size-4" />
                      <span>عكس اللونين</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeStudioDesign && useStudioPalette) {
                          setUseDesignPalette(false);
                        }
                        setCustomColors(customColors);
                        toast.success("تم تفعيل اللون المخصص");
                      }}
                      className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground transition active:scale-[0.98]"
                    >
                      <Check className="size-4" />
                      <span>تفعيل</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <p className="text-[11px] text-muted-foreground">
                      اضغط مرتين على أي لون لقلبه (فاتح ⇄ داكن)
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeStudioDesign && useStudioPalette) {
                          setUseDesignPalette(false);
                        }
                        setCustomColors(getFlippedThemePair(theme, customColors));
                        toast.success("تم قلب ألوان المظهر");
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-muted px-2.5 py-1.5 text-[11px] font-semibold text-foreground transition hover:bg-muted/80 active:scale-95"
                    >
                      <ArrowLeftRight className="size-3.5" />
                      <span>قلب اللون</span>
                    </button>
                  </div>
                  <ul className="grid grid-cols-2 gap-3">
                    {filteredThemes.map((opt: ThemeOption) => {
                      const active = theme === opt.id && !(activeStudioDesign && useStudioPalette);
                      return (
                        <li key={opt.id}>
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              if (activeStudioDesign && useStudioPalette) {
                                setUseDesignPalette(false);
                              }
                              const now = Date.now();
                              const prev = lastTapRef.current;
                              if (prev && prev.id === opt.id && now - prev.at < 380) {
                                lastTapRef.current = null;
                                setCustomColors(getFlippedThemePair(theme, customColors, opt));
                                toast.success(`تم قلب ألوان «${opt.name}»`);
                                return;
                              }
                              lastTapRef.current = { id: opt.id, at: now };
                              setTheme(opt.id);
                            }}
                            className={cn(
                              "group w-full overflow-hidden rounded-2xl border-2 text-right transition active:scale-[0.98]",
                              active
                                ? "border-primary ring-2 ring-primary/25"
                                : "border-border/60 hover:border-border",
                            )}
                          >
                          <span className="relative block overflow-hidden">
                            <span
                              className="flex h-10 items-center justify-between px-3 text-[11px] font-bold"
                              style={{ backgroundColor: opt.pair[0], color: opt.pair[1] }}
                            >
                              <span>أهلاً بك</span>
                              {active ? (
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
                              className="flex h-10 items-center justify-between px-3"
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
          )}

          {tab === "font" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">معاينة مباشرة</span>
                  <span className="font-display text-xs font-bold tabular-nums text-primary">
                    {activeFontPreset ? `${activeFontPreset.label} · ` : ""}
                    {fontPct}%
                  </span>
                </div>
                <div className="mt-3 space-y-1.5">
                  <p className="text-base font-bold text-foreground">
                    تعلّم لغة جديدة بوضوح وراحة
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    يمكنك تصغير الخط أو تكبيره ليناسب نظرك وحجم شاشتك في كل صفحات التطبيق.
                  </p>
                  <p className="pt-1 font-display text-sm font-semibold text-foreground" dir="ltr">
                    Practice every day and speak with confidence.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold">درجة التكبير / التصغير</span>
                  <button
                    type="button"
                    onClick={() => {
                      updateFontScale(1.0);
                      toast.success("تم إرجاع حجم الخط للوضع العادي");
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="size-3" />
                    <span>عادي</span>
                  </button>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <span className="text-xs font-bold text-muted-foreground">أ</span>
                  <input
                    type="range"
                    min={FONT_SCALE_MIN}
                    max={FONT_SCALE_MAX}
                    step={0.02}
                    value={customization.fontScale}
                    onChange={(e) => updateFontScale(Number(e.target.value))}
                    aria-label="حجم الخط"
                    className="h-2 flex-1 cursor-pointer accent-primary"
                  />
                  <span className="text-lg font-bold text-foreground">أ</span>
                </div>

                <div className="mt-3.5 grid grid-cols-5 gap-1.5">
                  {FONT_SCALE_PRESETS.map((preset) => {
                    const selected = Math.abs(preset.value - customization.fontScale) < 0.02;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => updateFontScale(preset.value)}
                        className={cn(
                          "min-h-[44px] rounded-xl border px-1.5 py-2 text-center text-[11px] font-semibold transition active:scale-95",
                          selected
                            ? "border-primary bg-primary text-primary-foreground shadow-xs"
                            : "border-border bg-muted/60 text-foreground hover:bg-muted",
                        )}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === "layout" && (
            <div className="space-y-5">
              {/* 6 Flagship Full-App Studio Designs */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div>
                    <h3 className="text-xs font-bold text-foreground">
                      تصاميم تطبيقات متكاملة · طابع شركات عالمية ({STUDIO_APP_DESIGNS.length})
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      تغيّر التطبيق بالكامل: الألوان، الخطوط، البطاقات، الشريط السفلي والواجهة
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      resetHomeLayout();
                      toast.success("تم إرجاع التصميم والترتيب الافتراضي");
                    }}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-border bg-muted/70 px-3 text-[11px] font-semibold transition hover:bg-muted active:scale-95"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>افتراضي</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {STUDIO_APP_DESIGNS.map((preset) => {
                    const selected = activeDesignId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          applyHomeDesignPreset(preset.id, {
                            applyPresetOrder,
                            useDesignPalette: true,
                          });
                          toast.success(`تم تحويل التطبيق بالكامل إلى تصميم «${preset.name}»`);
                        }}
                        className={cn(
                          "group flex flex-col overflow-hidden rounded-2xl border-2 bg-background/75 p-2.5 text-right transition active:scale-[0.98]",
                          selected
                            ? "border-primary bg-primary/8 ring-2 ring-primary/20"
                            : "border-border/70 hover:border-border",
                        )}
                      >
                        <div className="relative mb-2 w-full overflow-hidden rounded-xl border border-black/10">
                          <StudioDesignMiniMockup
                            id={preset.id as StudioAppDesignId}
                            swatches={preset.paletteSwatches ?? ["#F5F5F7", "#FFFFFF", "#0071E3", "#1D1D1F"]}
                          />
                          {selected && (
                            <span className="absolute left-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
                              <Check className="size-3" strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-xs font-bold text-foreground">
                            {preset.name}
                          </span>
                          {preset.id === "nova" ? (
                            <span className="shrink-0 font-display text-[10px] font-bold text-primary">
                              افتراضي · جديد
                            </span>
                          ) : (preset.id === "raycast" || preset.id === "stripe") ? (
                            <span className="shrink-0 font-display text-[10px] font-bold text-primary">
                              جديد · {preset.brandHint?.replace("طابع ", "")}
                            </span>
                          ) : preset.brandHint ? (
                            <span className="shrink-0 text-[10px] font-medium text-muted-foreground">
                              {preset.brandHint}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-muted-foreground">
                          {preset.tagline}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {activeStudioDesign && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={useStudioPalette}
                    onClick={() => {
                      setUseDesignPalette(!useStudioPalette);
                    }}
                    className="flex min-h-[42px] w-full items-center justify-between rounded-xl border border-border/70 bg-background/60 px-3 py-2 text-right"
                  >
                    <span className="text-[11px] font-medium text-foreground">
                      استخدام ألوان «{activeStudioDesign.name}» الأصلية في كل التطبيق
                    </span>
                    <span
                      className={cn(
                        "relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors",
                        useStudioPalette ? "bg-primary" : "bg-muted-foreground/30",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 size-4 rounded-full bg-background shadow transition-transform",
                          useStudioPalette ? "-translate-x-4" : "-translate-x-0.5",
                        )}
                      />
                    </span>
                  </button>
                )}
              </div>

              {/* 12 Ready-made Home Screen Layout Designs */}
              <div className="space-y-2.5 border-t border-border/70 pt-4">
                <div className="px-1">
                  <h3 className="text-xs font-bold text-foreground">
                    أشكال الشاشة الرئيسية ({HOME_LAYOUT_DESIGNS.length})
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    تخطيطات مختلفة للبطاقات تحافظ على لون التطبيق المختار
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {HOME_LAYOUT_DESIGNS.map((preset) => {
                    const selected = activeDesignId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          applyHomeDesignPreset(preset.id, { applyPresetOrder });
                          toast.success(`تم تطبيق تصميم «${preset.name}»`);
                        }}
                        className={cn(
                          "group flex flex-col overflow-hidden rounded-2xl border-2 bg-background/70 p-2.5 text-right transition active:scale-[0.98]",
                          selected
                            ? "border-primary bg-primary/8 ring-2 ring-primary/20"
                            : "border-border/70 hover:border-border",
                        )}
                      >
                        <div className="relative mb-2 w-full overflow-hidden rounded-xl border border-border/60 bg-muted/40 p-2">
                          <DesignWireframePreview id={preset.id} active={selected} />
                          {selected && (
                            <span className="absolute left-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shadow-xs">
                              <Check className="size-3" strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-xs font-bold text-foreground">
                            {preset.name}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-muted-foreground">
                          {preset.tagline}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={applyPresetOrder}
                  onClick={() => setApplyPresetOrder((v) => !v)}
                  className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-border/60 bg-background/50 px-3 py-2 text-right"
                >
                  <span className="text-[11px] font-medium text-muted-foreground">
                    تغيير ترتيب الأقسام تلقائياً عند اختيار تصميم
                  </span>
                  <span
                    className={cn(
                      "relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors",
                      applyPresetOrder ? "bg-primary" : "bg-muted-foreground/30",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 size-4 rounded-full bg-background shadow transition-transform",
                        applyPresetOrder ? "-translate-x-4" : "-translate-x-0.5",
                      )}
                    />
                  </span>
                </button>
              </div>

              <div className="space-y-2">
                <h3 className="px-1 text-xs font-bold text-foreground">ترتيب الأقسام الرئيسية</h3>
                <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border/70 bg-background/60">
                  {customization.homeLayout.sectionOrder.map((blockId, idx, arr) => {
                    const isHidden = customization.homeLayout.hiddenSections.includes(blockId);
                    return (
                      <li
                        key={blockId}
                        className="flex min-h-[52px] items-center justify-between gap-2 px-3 py-2"
                      >
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-xs font-semibold",
                            isHidden && "text-muted-foreground line-through",
                          )}
                        >
                          {HOME_BLOCK_LABELS[blockId]}
                        </span>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveSectionBlock(blockId, "up")}
                            disabled={idx === 0}
                            aria-label="تحريك للأعلى"
                            className="grid size-9 place-items-center rounded-xl border border-border bg-muted/60 text-foreground transition active:scale-95 disabled:opacity-35"
                          >
                            <ArrowUp className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSectionBlock(blockId, "down")}
                            disabled={idx === arr.length - 1}
                            aria-label="تحريك للأسفل"
                            className="grid size-9 place-items-center rounded-xl border border-border bg-muted/60 text-foreground transition active:scale-95 disabled:opacity-35"
                          >
                            <ArrowDown className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSectionVisibility(blockId)}
                            aria-label={isHidden ? "إظهار القسم" : "إخفاء القسم"}
                            className={cn(
                              "grid size-9 place-items-center rounded-xl border transition active:scale-95",
                              isHidden
                                ? "border-border bg-muted text-muted-foreground"
                                : "border-primary/30 bg-primary/10 text-primary",
                            )}
                          >
                            {isHidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="px-1 text-xs font-bold text-foreground">
                  ترتيب الخانات داخل الأقسام ونقلها
                </h3>
                {GROUP_IDS.map((gid) => {
                  const items = customization.homeLayout.groupItems[gid] ?? [];
                  return (
                    <div
                      key={gid}
                      className="overflow-hidden rounded-2xl border border-border/70 bg-background/60"
                    >
                      <div className="flex items-center justify-between border-b border-border/60 bg-muted/40 px-3.5 py-2">
                        <span className="text-xs font-bold text-foreground">
                          {HOME_GROUP_LABELS[gid]}
                        </span>
                        <span className="font-display text-[11px] font-medium tabular-nums text-muted-foreground">
                          {items.length}
                        </span>
                      </div>
                      {items.length === 0 ? (
                        <p className="px-3.5 py-4 text-center text-xs text-muted-foreground">
                          لا توجد خانات هنا — يمكنك نقل أي خانة لهذا القسم من القوائم الأخرى.
                        </p>
                      ) : (
                        <ul className="divide-y divide-border/70">
                          {items.map((itemId) => {
                            const isHidden = customization.homeLayout.hiddenItems.includes(itemId);
                            return (
                              <li
                                key={itemId}
                                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                              >
                                <span
                                  className={cn(
                                    "min-w-[120px] flex-1 truncate text-xs font-semibold",
                                    isHidden && "text-muted-foreground line-through",
                                  )}
                                >
                                  {ITEM_TITLE_MAP.get(itemId) ?? itemId}
                                </span>
                                <div className="flex shrink-0 items-center gap-1">
                                  <select
                                    aria-label={`نقل ${ITEM_TITLE_MAP.get(itemId) ?? itemId} إلى قسم`}
                                    value={gid}
                                    onChange={(e) => {
                                      const target = e.target.value as HomeGroupId;
                                      if (target !== gid) {
                                        moveHomeItemToGroup(itemId, target);
                                        toast.success(`نُقلت إلى «${HOME_GROUP_LABELS[target]}»`);
                                      }
                                    }}
                                    className="h-9 max-w-[106px] rounded-xl border border-border bg-muted/60 px-2 text-[11px] font-medium text-foreground outline-none focus:border-primary"
                                  >
                                    {GROUP_IDS.map((optGid) => (
                                      <option key={optGid} value={optGid}>
                                        {HOME_GROUP_LABELS[optGid]}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => moveHomeItemWithinOrAcross(itemId, "up")}
                                    aria-label="تحريك للأعلى"
                                    className="grid size-9 place-items-center rounded-xl border border-border bg-muted/60 text-foreground transition active:scale-95"
                                  >
                                    <ArrowUp className="size-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveHomeItemWithinOrAcross(itemId, "down")}
                                    aria-label="تحريك للأسفل"
                                    className="grid size-9 place-items-center rounded-xl border border-border bg-muted/60 text-foreground transition active:scale-95"
                                  >
                                    <ArrowDown className="size-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleHomeItemVisibility(itemId)}
                                    aria-label={isHidden ? "إظهار الخانة" : "إخفاء الخانة"}
                                    className={cn(
                                      "grid size-9 place-items-center rounded-xl border transition active:scale-95",
                                      isHidden
                                        ? "border-border bg-muted text-muted-foreground"
                                        : "border-primary/30 bg-primary/10 text-primary",
                                    )}
                                  >
                                    {isHidden ? (
                                      <EyeOff className="size-3.5" />
                                    ) : (
                                      <Eye className="size-3.5" />
                                    )}
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "wallpaper" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-border/70 bg-background/60 p-3.5">
                <p className="text-xs font-semibold text-foreground">خلفية التطبيق فقط</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  تظهر الصورة كخلفية لشاشات التطبيق فقط، ولا تغيّر صورة غلاف حسابك الشخصي.
                </p>
              </div>

              <div className="overflow-hidden rounded-2xl border border-border/70 bg-background/60">
                {customization.wallpaper.dataUrl ? (
                  <div className="relative h-44 w-full overflow-hidden">
                    <img
                      src={customization.wallpaper.dataUrl}
                      alt="معاينة خلفية التطبيق"
                      className={cn(
                        "size-full object-cover transition",
                        customization.wallpaper.blur && "scale-105 blur-[4px]",
                      )}
                    />
                    <div
                      className="absolute inset-0 bg-background"
                      style={{ opacity: customization.wallpaper.dim }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center p-4">
                      <div className="surface rounded-2xl px-4 py-2.5 text-center shadow-sm">
                        <p className="text-xs font-bold">شكل البطاقات فوق الخلفية</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          تبقى النصوص واضحة ومقروءة دائماً
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-36 flex-col items-center justify-center gap-2 px-4 text-center">
                    <Wallpaper className="size-8 text-muted-foreground/70" />
                    <p className="text-xs font-medium text-muted-foreground">
                      لم يتم اختيار خلفية بعد — يستخدم التطبيق لون المظهر الحالي
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-2 border-t border-border/60 p-3">
                  <label className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground transition active:scale-[0.98]">
                    <ImagePlus className="size-4" />
                    <span>
                      {uploadingWallpaper
                        ? "جاري المعالجة..."
                        : customization.wallpaper.dataUrl
                          ? "تغيير الخلفية"
                          : "اختيار صورة خلفية"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingWallpaper}
                      className="sr-only"
                      onChange={(e) => {
                        void handleWallpaperPick(e.target.files?.[0]);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>
                  {customization.wallpaper.dataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        updateWallpaper({ dataUrl: null });
                        toast.success("تمت إزالة خلفية التطبيق");
                      }}
                      className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 text-xs font-semibold text-destructive transition active:scale-[0.98]"
                    >
                      <Trash2 className="size-4" />
                      <span>إزالة</span>
                    </button>
                  )}
                </div>
              </div>

              {customization.wallpaper.dataUrl && (
                <div className="space-y-3 rounded-2xl border border-border/70 bg-background/60 p-4">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">تخفيف سطوع الخلفية لوضوح القراءة</span>
                      <span className="font-display font-bold tabular-nums text-muted-foreground">
                        {Math.round(customization.wallpaper.dim * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={0.85}
                      step={0.05}
                      value={customization.wallpaper.dim}
                      onChange={(e) => updateWallpaper({ dim: Number(e.target.value) })}
                      aria-label="درجة شفافية الخلفية"
                      className="mt-2.5 h-2 w-full cursor-pointer accent-primary"
                    />
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={customization.wallpaper.blur}
                    onClick={() => updateWallpaper({ blur: !customization.wallpaper.blur })}
                    className="flex min-h-[44px] w-full items-center justify-between border-t border-border/60 pt-3 text-right"
                  >
                    <span className="text-xs font-semibold">تغبيش ناعم للخلفية</span>
                    <span
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors",
                        customization.wallpaper.blur ? "bg-primary" : "bg-muted-foreground/30",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 size-5 rounded-full bg-background shadow transition-transform",
                          customization.wallpaper.blur ? "-translate-x-5" : "-translate-x-0.5",
                        )}
                      />
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function DesignWireframePreview({
  id,
  active,
}: {
  id: HomeDesignPresetId;
  active: boolean;
}) {
  const accent = active ? "bg-primary/75" : "bg-primary/45";
  const block = active ? "bg-foreground/18" : "bg-foreground/12";
  const soft = active ? "bg-foreground/10" : "bg-foreground/8";

  switch (id) {
    case "signature":
      return (
        <div
          className="flex h-[68px] flex-col justify-between rounded-lg p-1.5"
          style={{ backgroundColor: "#0B1122" }}
        >
          <div
            className="grid grid-cols-4 gap-0.5 rounded-md p-0.5"
            style={{ backgroundColor: "#162242" }}
          >
            <span className="h-2 rounded-sm bg-[#0A1123]" />
            <span className="h-2 rounded-sm bg-white/10" />
            <span className="h-2 rounded-sm bg-white/10" />
            <span className="h-2 rounded-sm bg-white/10" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 border-b border-white/10 pb-1">
              <span className="size-3 shrink-0 rounded-sm bg-[#2DD4BF]/25 ring-1 ring-[#2DD4BF]/50" />
              <span className="h-1.5 flex-1 rounded-full bg-white/75" />
            </div>
            <div className="flex items-center gap-1.5 border-b border-white/10 pb-1">
              <span className="size-3 shrink-0 rounded-sm bg-[#F0B429]/25 ring-1 ring-[#F0B429]/50" />
              <span className="h-1.5 w-3/4 rounded-full bg-white/60" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="size-3 shrink-0 rounded-sm bg-[#F26D5B]/25 ring-1 ring-[#F26D5B]/50" />
              <span className="h-1.5 w-2/3 rounded-full bg-white/50" />
            </div>
          </div>
        </div>
      );
    case "classic":
      return (
        <div className="flex h-[68px] flex-col gap-1.5">
          <div className={cn("h-5 w-full rounded-lg", accent)} />
          <div className="flex gap-1">
            <span className={cn("h-1.5 w-6 rounded-full", accent)} />
            <span className={cn("h-1.5 w-6 rounded-full", soft)} />
            <span className={cn("h-1.5 w-6 rounded-full", soft)} />
          </div>
          <div className="flex flex-1 flex-col gap-1">
            <div className={cn("h-2.5 w-full rounded-md", block)} />
            <div className={cn("h-2.5 w-full rounded-md", block)} />
            <div className={cn("h-2.5 w-full rounded-md", block)} />
          </div>
        </div>
      );
    case "bento":
      return (
        <div className="flex h-[68px] flex-col gap-1.5">
          <div className="flex gap-1.5">
            <div className={cn("h-4 flex-1 rounded-lg", accent)} />
            <div className={cn("h-4 w-7 rounded-lg", soft)} />
          </div>
          <div className="grid flex-1 grid-cols-2 gap-1.5">
            <div className={cn("col-span-2 h-4 rounded-lg", block)} />
            <div className={cn("h-5 rounded-lg", block)} />
            <div className={cn("h-5 rounded-lg", accent)} />
          </div>
        </div>
      );
    case "tiles":
      return (
        <div className="flex h-[68px] flex-col gap-1.5">
          <div className="flex flex-col items-center gap-1">
            <span className={cn("size-3.5 rounded-full", accent)} />
            <span className={cn("h-2 w-12 rounded-md", accent)} />
          </div>
          <div className="grid flex-1 grid-cols-2 gap-1.5">
            <div className={cn("rounded-lg", block)} />
            <div className={cn("rounded-lg", block)} />
            <div className={cn("rounded-lg", block)} />
            <div className={cn("rounded-lg", block)} />
          </div>
        </div>
      );
    case "compact":
      return (
        <div className="flex h-[68px] flex-col gap-1">
          <div className={cn("h-3 w-full rounded-md", accent)} />
          <div className="grid flex-1 grid-cols-2 gap-1">
            <div className={cn("h-2.5 rounded-sm", block)} />
            <div className={cn("h-2.5 rounded-sm", block)} />
            <div className={cn("h-2.5 rounded-sm", block)} />
            <div className={cn("h-2.5 rounded-sm", block)} />
            <div className={cn("h-2.5 rounded-sm", block)} />
            <div className={cn("h-2.5 rounded-sm", block)} />
          </div>
        </div>
      );
    case "focus":
      return (
        <div className="flex h-[68px] flex-col gap-2">
          <div className={cn("h-7 w-full rounded-xl", accent)} />
          <div className="grid flex-1 grid-cols-1 gap-1.5">
            <div className={cn("h-4 rounded-xl", block)} />
            <div className={cn("h-4 rounded-xl", block)} />
          </div>
        </div>
      );
    case "editorial":
      return (
        <div className="flex h-[68px] flex-col gap-1.5">
          <div className={cn("h-4 w-full rounded-sm", accent)} />
          <div className="flex flex-1 gap-1.5 overflow-hidden">
            <div className={cn("h-full w-9 shrink-0 rounded-sm", block)} />
            <div className={cn("h-full w-9 shrink-0 rounded-sm", block)} />
            <div className={cn("h-full w-6 shrink-0 rounded-sm", soft)} />
          </div>
          <div className="grid grid-cols-2 gap-1">
            <div className={cn("h-3 rounded-sm", block)} />
            <div className={cn("h-3 rounded-sm", block)} />
          </div>
        </div>
      );
    case "dock":
      return (
        <div className="flex h-[68px] flex-col gap-1.5">
          <div className={cn("h-3.5 w-full rounded-full", accent)} />
          <div className="grid flex-1 grid-cols-3 gap-1.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center justify-center gap-0.5">
                <span className={cn("size-4 rounded-lg", i === 0 ? accent : block)} />
                <span className={cn("h-1 w-5 rounded-full", soft)} />
              </div>
            ))}
          </div>
        </div>
      );
    case "magazine":
      return (
        <div className="flex h-[68px] flex-col gap-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className={cn("h-2.5 w-10 rounded-sm", accent)} />
            <span className={cn("h-1.5 w-6 rounded-sm", soft)} />
          </div>
          <div className={cn("h-6 w-full rounded-xl", accent)} />
          <div className="grid flex-1 grid-cols-2 gap-1.5">
            <div className={cn("rounded-lg", block)} />
            <div className={cn("rounded-lg", block)} />
          </div>
        </div>
      );
    case "capsule":
      return (
        <div className="flex h-[68px] flex-col gap-1.5">
          <div className={cn("h-5 w-full rounded-full", accent)} />
          <div className="flex flex-1 flex-col gap-1">
            <div className={cn("h-3 w-full rounded-full", block)} />
            <div className="grid grid-cols-2 gap-1">
              <div className={cn("h-3 rounded-full", block)} />
              <div className={cn("h-3 rounded-full", soft)} />
            </div>
            <div className={cn("h-3 w-full rounded-full", block)} />
          </div>
        </div>
      );
    case "dashboard":
      return (
        <div className="flex h-[68px] flex-col gap-1.5">
          <div className="grid grid-cols-4 gap-1">
            <div className={cn("h-4 rounded-md", accent)} />
            <div className={cn("h-4 rounded-md", block)} />
            <div className={cn("h-4 rounded-md", block)} />
            <div className={cn("h-4 rounded-md", soft)} />
          </div>
          <div className="grid flex-1 grid-cols-2 gap-1.5">
            <div className={cn("rounded-lg", block)} />
            <div className={cn("rounded-lg", block)} />
            <div className={cn("rounded-lg", soft)} />
            <div className={cn("rounded-lg", soft)} />
          </div>
        </div>
      );
    case "showcase":
      return (
        <div className="flex h-[68px] flex-col gap-1.5">
          <div className={cn("h-6 w-full rounded-xl", accent)} />
          <div className="grid flex-1 grid-cols-2 gap-1.5">
            <div className={cn("flex flex-col justify-end rounded-xl p-1", block)}>
              <span className={cn("h-1.5 w-8 rounded-full", accent)} />
            </div>
            <div className={cn("flex flex-col justify-end rounded-xl p-1", block)}>
              <span className={cn("h-1.5 w-8 rounded-full", soft)} />
            </div>
          </div>
        </div>
      );
    case "minimal":
      return (
        <div className="flex h-[68px] flex-col justify-between py-0.5">
          <div className="space-y-1">
            <div className={cn("h-2 w-10 rounded-full", accent)} />
            <div className={cn("h-[2px] w-full rounded-full", accent)} />
          </div>
          <div className="space-y-1.5">
            <div className={cn("h-1.5 w-4/5 rounded-full", block)} />
            <div className="h-[1px] w-full bg-border" />
            <div className={cn("h-1.5 w-3/5 rounded-full", block)} />
            <div className="h-[1px] w-full bg-border" />
            <div className={cn("h-1.5 w-2/3 rounded-full", soft)} />
          </div>
        </div>
      );
    default:
      return null;
  }
}

function StudioDesignMiniMockup({
  id,
  swatches,
}: {
  id: StudioAppDesignId;
  swatches: [string, string, string, string];
}) {
  const [canvas, surface, accent, ink] = swatches;

  if (id === "nova") {
    return (
      <div
        className="flex h-[84px] flex-col justify-between p-2"
        style={{
          backgroundColor: canvas,
          backgroundImage: `radial-gradient(85% 45% at 60% 0%, rgba(148,163,184,0.18), transparent)`,
        }}
      >
        {/* Top wave hero */}
        <div
          className="relative flex h-6 items-center justify-between overflow-hidden rounded-lg border px-1.5"
          style={{ backgroundColor: surface, borderColor: "rgba(255,255,255,0.12)" }}
        >
          <span className="h-1.5 w-10 rounded-full bg-white/85" />
          <span className="h-2.5 w-7 rounded-full bg-white" />
        </div>
        {/* 3-card row: Voice Call + Compact Orange Translator + AI Coach */}
        <div className="grid grid-cols-[1fr_1.3fr_1fr] gap-1">
          <div
            className="h-4 rounded-md border"
            style={{ backgroundColor: "#141F3A", borderColor: "rgba(129,140,248,0.3)" }}
          />
          <div
            className="h-4 rounded-md"
            style={{ background: `linear-gradient(135deg, ${accent}, #EA580C)` }}
          />
          <div
            className="h-4 rounded-md border"
            style={{ backgroundColor: "#102528", borderColor: "rgba(52,211,153,0.3)" }}
          />
        </div>
        {/* Crisp white shelf cards */}
        <div className="grid grid-cols-3 gap-1">
          <span className="h-3 rounded-sm" style={{ backgroundColor: ink }} />
          <span className="h-3 rounded-sm" style={{ backgroundColor: ink }} />
          <span className="h-3 rounded-sm" style={{ backgroundColor: ink, opacity: 0.9 }} />
        </div>
      </div>
    );
  }

  if (id === "raycast") {
    return (
      <div
        className="flex h-[84px] flex-col justify-between p-2"
        style={{
          backgroundColor: canvas,
          backgroundImage: `radial-gradient(80% 45% at 75% 0%, ${accent}38, transparent)`,
        }}
      >
        {/* Raycast spotlight command bar */}
        <div
          className="flex h-4 items-center justify-between rounded-md border px-1.5"
          style={{ backgroundColor: surface, borderColor: "rgba(255,255,255,0.12)" }}
        >
          <div className="flex items-center gap-1">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: accent }} />
            <span className="h-1.5 w-9 rounded-xs" style={{ backgroundColor: ink, opacity: 0.85 }} />
          </div>
          <span className="h-2 w-4 rounded-xs" style={{ backgroundColor: "rgba(255,255,255,0.14)" }} />
        </div>
        <div className="grid grid-cols-2 gap-1">
          <div
            className="h-5 rounded-md border p-1"
            style={{ backgroundColor: surface, borderColor: "rgba(255,255,255,0.09)" }}
          >
            <span className="block h-1.5 w-6 rounded-xs" style={{ backgroundColor: accent }} />
          </div>
          <div
            className="h-5 rounded-md border p-1"
            style={{ backgroundColor: surface, borderColor: "rgba(255,255,255,0.09)" }}
          >
            <span className="block h-1.5 w-6 rounded-xs bg-white/30" />
          </div>
        </div>
        <div
          className="mx-auto flex h-3 w-4/5 items-center justify-around rounded-md border"
          style={{ backgroundColor: surface, borderColor: "rgba(255,255,255,0.12)" }}
        >
          <span className="h-[2px] w-3.5 rounded-full" style={{ backgroundColor: accent }} />
          <span className="size-1 rounded-full bg-white/30" />
          <span className="size-1 rounded-full bg-white/30" />
        </div>
      </div>
    );
  }

  if (id === "stripe") {
    return (
      <div className="flex h-[84px] flex-col justify-between p-2" style={{ backgroundColor: canvas }}>
        {/* Stripe deep-navy metric banner */}
        <div
          className="flex items-center justify-between rounded-lg px-2 py-1.5"
          style={{ background: "linear-gradient(135deg, #0A2540 0%, #143B61 100%)" }}
        >
          <div className="space-y-1">
            <span className="block h-1.5 w-9 rounded-full bg-white/85" />
            <span className="block h-1 w-6 rounded-full" style={{ backgroundColor: "#00D4B6" }} />
          </div>
          <span className="h-3 w-5 rounded-md" style={{ backgroundColor: accent }} />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div
            className="h-5 rounded-lg border shadow-xs"
            style={{ backgroundColor: surface, borderColor: "rgba(10,37,64,0.09)" }}
          />
          <div
            className="h-5 rounded-lg border shadow-xs"
            style={{ backgroundColor: surface, borderColor: "rgba(10,37,64,0.09)" }}
          />
        </div>
        <div className="flex h-2.5 items-center justify-around border-t" style={{ borderColor: "rgba(10,37,64,0.09)" }}>
          <span className="h-[2px] w-3 rounded-full" style={{ backgroundColor: accent }} />
          <span className="size-1 rounded-full" style={{ backgroundColor: ink, opacity: 0.28 }} />
          <span className="size-1 rounded-full" style={{ backgroundColor: ink, opacity: 0.28 }} />
        </div>
      </div>
    );
  }

  if (id === "cupertino") {
    return (
      <div className="flex h-[84px] flex-col justify-between p-2" style={{ backgroundColor: canvas }}>
        <div className="flex items-center justify-between">
          <span className="h-2 w-10 rounded-full" style={{ backgroundColor: ink }} />
          <span className="size-3 rounded-full" style={{ backgroundColor: accent }} />
        </div>
        <div
          className="flex items-center justify-between rounded-xl px-2 py-1.5 shadow-xs"
          style={{ backgroundColor: surface }}
        >
          <div className="space-y-1">
            <span className="block h-1.5 w-11 rounded-full" style={{ backgroundColor: ink, opacity: 0.75 }} />
            <span className="block h-2 w-9 rounded-full" style={{ backgroundColor: accent }} />
          </div>
          <span
            className="size-5 rounded-full border-[2.5px]"
            style={{ borderColor: accent }}
          />
        </div>
        {/* Floating glass dock */}
        <div
          className="mx-auto flex h-3 w-4/5 items-center justify-around rounded-full px-1 shadow-xs"
          style={{ backgroundColor: surface }}
        >
          <span className="h-1.5 w-3 rounded-full" style={{ backgroundColor: accent }} />
          <span className="size-1 rounded-full" style={{ backgroundColor: ink, opacity: 0.28 }} />
          <span className="size-1 rounded-full" style={{ backgroundColor: ink, opacity: 0.28 }} />
        </div>
      </div>
    );
  }

  if (id === "duolingo") {
    return (
      <div className="flex h-[84px] flex-col justify-between p-2" style={{ backgroundColor: canvas }}>
        <div
          className="flex items-center justify-between rounded-xl px-2 py-1.5"
          style={{ backgroundColor: accent, boxShadow: "0 2px 0 0 #3E8E00" }}
        >
          <span className="h-1.5 w-10 rounded-full bg-white" />
          <span className="h-2.5 w-6 rounded-md bg-white" />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div
            className="h-5 rounded-lg border"
            style={{ backgroundColor: surface, borderColor: "#E5E5E5", boxShadow: "0 2px 0 0 #E5E5E5" }}
          />
          <div
            className="h-5 rounded-lg border"
            style={{ backgroundColor: surface, borderColor: "#E5E5E5", boxShadow: "0 2px 0 0 #E5E5E5" }}
          />
        </div>
        <div className="flex h-3 items-center justify-around border-t" style={{ borderColor: "#E5E5E5" }}>
          <span className="h-2 w-3.5 rounded-sm border" style={{ borderColor: accent, backgroundColor: `${accent}22` }} />
          <span className="size-1.5 rounded-sm" style={{ backgroundColor: ink, opacity: 0.22 }} />
          <span className="size-1.5 rounded-sm" style={{ backgroundColor: ink, opacity: 0.22 }} />
        </div>
      </div>
    );
  }

  if (id === "linear") {
    return (
      <div
        className="flex h-[84px] flex-col justify-between p-2"
        style={{
          backgroundColor: canvas,
          backgroundImage: `radial-gradient(80% 45% at 50% 0%, ${accent}38, transparent)`,
        }}
      >
        <div
          className="rounded-md border px-2 py-1.5"
          style={{ backgroundColor: surface, borderColor: "rgba(255,255,255,0.1)" }}
        >
          <div className="flex items-center justify-between">
            <span className="h-1.5 w-9 rounded-xs" style={{ backgroundColor: ink, opacity: 0.85 }} />
            <span className="h-2 w-5 rounded-xs" style={{ backgroundColor: accent }} />
          </div>
          <span className="mt-1.5 block h-[2px] w-full rounded-full bg-white/10">
            <span className="block h-full w-2/3 rounded-full" style={{ backgroundColor: accent }} />
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1">
          <div className="h-3.5 rounded-sm border" style={{ backgroundColor: surface, borderColor: "rgba(255,255,255,0.08)" }} />
          <div className="h-3.5 rounded-sm border" style={{ backgroundColor: surface, borderColor: "rgba(255,255,255,0.08)" }} />
        </div>
        <div
          className="mx-auto flex h-3 w-4/5 items-center justify-around rounded-md border"
          style={{ backgroundColor: surface, borderColor: "rgba(255,255,255,0.12)" }}
        >
          <span className="h-[2px] w-3 rounded-full" style={{ backgroundColor: accent }} />
          <span className="size-1 rounded-full bg-white/30" />
          <span className="size-1 rounded-full bg-white/30" />
        </div>
      </div>
    );
  }

  if (id === "notion") {
    return (
      <div className="flex h-[84px] flex-col justify-between p-2" style={{ backgroundColor: canvas }}>
        <div className="space-y-1">
          <span className="block h-2 w-12 rounded-xs" style={{ backgroundColor: ink }} />
          <div className="h-[1px] w-full" style={{ backgroundColor: "#E6E0D4" }} />
        </div>
        <div
          className="flex items-center justify-between rounded-sm border px-1.5 py-1"
          style={{ backgroundColor: surface, borderColor: "#E6E0D4" }}
        >
          <span className="h-1.5 w-10 rounded-xs" style={{ backgroundColor: ink, opacity: 0.6 }} />
          <span className="h-2 w-5 rounded-xs" style={{ backgroundColor: ink }} />
        </div>
        <div className="space-y-1">
          <span className="block h-1 w-4/5 rounded-xs" style={{ backgroundColor: ink, opacity: 0.3 }} />
          <div className="h-[1px] w-full" style={{ backgroundColor: "#E6E0D4" }} />
          <span className="block h-1 w-3/5 rounded-xs" style={{ backgroundColor: accent, opacity: 0.7 }} />
        </div>
      </div>
    );
  }

  if (id === "spotify") {
    return (
      <div className="flex h-[84px] flex-col justify-between p-2" style={{ backgroundColor: canvas }}>
        <div className="grid grid-cols-2 gap-1">
          <div className="flex h-4 items-center gap-1 overflow-hidden rounded-xs" style={{ backgroundColor: "#242424" }}>
            <span className="size-4 shrink-0" style={{ backgroundColor: accent }} />
            <span className="h-1 w-6 rounded-full bg-white/80" />
          </div>
          <div className="flex h-4 items-center gap-1 overflow-hidden rounded-xs" style={{ backgroundColor: "#242424" }}>
            <span className="size-4 shrink-0 bg-[#E13300]" />
            <span className="h-1 w-6 rounded-full bg-white/80" />
          </div>
        </div>
        <div className="flex gap-1.5 overflow-hidden">
          <div className="flex w-8 shrink-0 flex-col gap-0.5 rounded-sm p-1" style={{ backgroundColor: surface }}>
            <span className="h-5 w-full rounded-xs bg-[#1E3A2A]" />
            <span className="h-1 w-4 rounded-full bg-white/75" />
          </div>
          <div className="flex w-8 shrink-0 flex-col gap-0.5 rounded-sm p-1" style={{ backgroundColor: surface }}>
            <span className="h-5 w-full rounded-xs bg-[#2D46B9]" />
            <span className="h-1 w-4 rounded-full bg-white/75" />
          </div>
          <div className="flex w-8 shrink-0 flex-col gap-0.5 rounded-sm p-1" style={{ backgroundColor: surface }}>
            <span className="h-5 w-full rounded-xs bg-[#8D67AB]" />
            <span className="h-1 w-4 rounded-full bg-white/75" />
          </div>
        </div>
        <div className="flex items-center justify-around pt-0.5">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: accent }} />
          <span className="size-1.5 rounded-full bg-white/30" />
          <span className="size-1.5 rounded-full bg-white/30" />
        </div>
      </div>
    );
  }

  // airbnb
  return (
    <div className="flex h-[84px] flex-col justify-between p-2" style={{ backgroundColor: canvas }}>
      <div
        className="flex h-4 items-center gap-1.5 rounded-full border px-1.5 shadow-xs"
        style={{ backgroundColor: surface, borderColor: "#EBEBEB" }}
      >
        <span className="size-2.5 rounded-full" style={{ backgroundColor: accent }} />
        <span className="h-1 w-10 rounded-full" style={{ backgroundColor: ink, opacity: 0.65 }} />
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <div
          className="h-6 rounded-lg border p-1 shadow-xs"
          style={{ backgroundColor: surface, borderColor: "#EBEBEB" }}
        >
          <span className="block size-2 rounded-xs" style={{ backgroundColor: accent, opacity: 0.85 }} />
          <span className="mt-1 block h-1 w-7 rounded-full" style={{ backgroundColor: ink, opacity: 0.45 }} />
        </div>
        <div
          className="h-6 rounded-lg border p-1 shadow-xs"
          style={{ backgroundColor: surface, borderColor: "#EBEBEB" }}
        >
          <span className="block size-2 rounded-xs" style={{ backgroundColor: ink, opacity: 0.25 }} />
          <span className="mt-1 block h-1 w-7 rounded-full" style={{ backgroundColor: ink, opacity: 0.45 }} />
        </div>
      </div>
      <div className="flex h-2.5 items-center justify-around border-t" style={{ borderColor: "#EBEBEB" }}>
        <span className="size-1.5 rounded-full" style={{ backgroundColor: accent }} />
        <span className="size-1.5 rounded-full" style={{ backgroundColor: ink, opacity: 0.25 }} />
        <span className="size-1.5 rounded-full" style={{ backgroundColor: ink, opacity: 0.25 }} />
      </div>
    </div>
  );
}
