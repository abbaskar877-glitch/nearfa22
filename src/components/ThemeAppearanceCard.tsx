import { ArrowLeftRight, Check, Moon, Palette, Sun } from "lucide-react";
import { APP_COLOR_PALETTES, useAppPalette } from "../lib/themes";
import { cn } from "../lib/utils";

/**
 * User-facing color theme & polarity switcher.
 * Supports:
 * - Warm cream canvas + chosen accent color (normal mode)
 * - Flipped polarity: chosen color becomes the canvas + crisp cream/ivory ink (flipped/dark mode)
 * - One-tap pure OLED black night mode
 */
export function ThemeAppearanceCard() {
  const { paletteId, flipped, activePalette, selectPalette, toggleFlipped, setFlipped } =
    useAppPalette();

  return (
    <div className="space-y-3.5 px-3.5 py-3.5 text-right">
      {/* Header row + Quick Flip button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
            <Palette className="size-4" />
          </span>
          <div className="min-w-0">
            <span className="block truncate text-[13px] font-extrabold text-foreground">
              ألوان التطبيق والمظهر
            </span>
            <span className="block truncate text-[10.5px] font-medium text-muted-foreground">
              {activePalette.name} · {flipped ? "خلفية ملوّنة (مقلوب)" : "خلفية كريمية"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleFlipped}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-extrabold transition active:scale-95 whitespace-nowrap",
            flipped
              ? "border-primary/60 bg-primary text-primary-foreground shadow-xs"
              : "border-border bg-secondary text-foreground hover:border-primary/60",
          )}
        >
          <ArrowLeftRight className="size-3.5" />
          <span>قلب الألوان</span>
        </button>
      </div>

      {/* Polarity Segmented Switch */}
      <div
        role="group"
        aria-label="نمط الخلفية والألوان"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border bg-muted/70 p-1"
      >
        <button
          type="button"
          onClick={() => setFlipped(false)}
          aria-pressed={!flipped}
          className={cn(
            "flex h-9 items-center justify-center gap-1.5 rounded-xl text-[11.5px] font-extrabold transition",
            !flipped
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Sun className="size-3.5 shrink-0" />
          <span>خلفية كريمية</span>
        </button>
        <button
          type="button"
          onClick={() => setFlipped(true)}
          aria-pressed={flipped}
          className={cn(
            "flex h-9 items-center justify-center gap-1.5 rounded-xl text-[11.5px] font-extrabold transition",
            flipped
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Moon className="size-3.5 shrink-0" />
          <span>الخلفية باللون المختار</span>
        </button>
      </div>

      {/* Live Color Swatches Grid */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {APP_COLOR_PALETTES.map((pal) => {
          const isSelected = pal.id === paletteId;
          const previewBg = flipped ? pal.flippedBg : pal.creamBg;
          const previewAccent = flipped ? pal.flippedAccent : pal.creamAccent;
          const previewText = flipped ? "#F7F3EA" : "#221C16";
          const previewBtnText = flipped ? "#181410" : "#FAF6EE";

          return (
            <button
              key={pal.id}
              type="button"
              onClick={() => selectPalette(pal.id, pal.isOled && !flipped ? true : flipped)}
              aria-pressed={isSelected}
              className={cn(
                "group relative flex flex-col gap-2 overflow-hidden rounded-2xl border p-2 text-right transition active:scale-[0.98]",
                isSelected
                  ? "border-2 border-primary bg-card shadow-sm ring-2 ring-primary/20"
                  : "border-border bg-card/70 hover:border-primary/45",
              )}
            >
              {/* Miniature guaranteed-contrast live preview strip */}
              <div
                className="flex h-9 w-full items-center justify-between gap-1.5 rounded-xl border border-black/10 px-2"
                style={{ backgroundColor: previewBg, color: previewText }}
              >
                <span className="truncate text-[10.5px] font-black">نيرفا</span>
                <span
                  className="inline-flex h-5 shrink-0 items-center rounded-md px-1.5 text-[9px] font-extrabold"
                  style={{ backgroundColor: previewAccent, color: previewBtnText }}
                >
                  {flipped ? "مقلوب" : "كريمي"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-1 px-0.5">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="size-3 shrink-0 rounded-full border border-black/15"
                    style={{ backgroundColor: pal.swatchColor }}
                  />
                  <span className="truncate text-[11px] font-bold text-foreground">{pal.name}</span>
                </span>
                {isSelected && (
                  <span className="grid size-4 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-2.5" strokeWidth={3} />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-[10.5px] font-medium leading-relaxed text-muted-foreground">
        كل لون تم ضبطه تلقائياً بتباين عالٍ حتى تبقى جميع الكتابات والأزرار واضحة تماماً سواء على الخلفية الكريمية أو بعد قلب الألوان.
      </p>
    </div>
  );
}
