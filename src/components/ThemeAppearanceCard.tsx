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
          <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-white/15 text-current">
            <Palette className="size-4" />
          </span>
          <div className="min-w-0">
            <span className="block truncate text-[13px] font-extrabold">
              ألوان التطبيق والمظهر
            </span>
            <span className="block truncate text-[10.5px] font-medium opacity-80">
              {activePalette.name} · {flipped ? "خلفية ملوّنة + كتابة بيضاء" : "خلفية كريمية + بطاقات ملوّنة"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleFlipped}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-current/25 bg-white/15 px-3 text-[11px] font-extrabold transition hover:bg-white/25 active:scale-95 whitespace-nowrap"
        >
          <ArrowLeftRight className="size-3.5" />
          <span>قلب الألوان</span>
        </button>
      </div>

      {/* Polarity Segmented Switch */}
      <div
        role="group"
        aria-label="نمط الخلفية والألوان"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-current/15 bg-black/15 p-1"
      >
        <button
          type="button"
          onClick={() => setFlipped(false)}
          aria-pressed={!flipped}
          className={cn(
            "flex h-9 items-center justify-center gap-1.5 rounded-xl text-[11.5px] font-extrabold transition",
            !flipped
              ? "bg-[#FAF6EE] text-[#1E1813] shadow-xs"
              : "opacity-80 hover:opacity-100",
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
              ? "bg-[#FAF6EE] text-[#1E1813] shadow-xs"
              : "opacity-80 hover:opacity-100",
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
          const previewOuter = flipped ? pal.flippedBg : pal.creamBg;
          const previewCard = flipped ? pal.swatchColor : pal.creamAccent;

          return (
            <button
              key={pal.id}
              type="button"
              onClick={() => selectPalette(pal.id, pal.isOled && !flipped ? true : flipped)}
              aria-pressed={isSelected}
              className={cn(
                "keep-cream-ink group relative flex flex-col gap-1.5 overflow-hidden rounded-2xl border p-2 text-right transition active:scale-[0.98]",
                isSelected
                  ? "border-2 border-[#FAF6EE] bg-[#FAF6EE] shadow-md ring-2 ring-[#FAF6EE]/40"
                  : "border-[#D9CEBC]/70 bg-[#FAF6EE] hover:border-[#FAF6EE]",
              )}
            >
              {/* Miniature guaranteed-contrast live preview strip */}
              <div
                className="flex h-10 w-full items-center justify-center rounded-xl border border-black/10 p-1.5"
                style={{ backgroundColor: previewOuter }}
              >
                <div
                  className="flex h-full w-full items-center justify-between rounded-lg px-2 text-white"
                  style={{ backgroundColor: previewCard }}
                >
                  <span className="truncate text-[10px] font-black text-white">نيرفا</span>
                  <span className="h-2 w-5 rounded-full bg-white/80" />
                </div>
              </div>

              <div className="flex items-center justify-between gap-1 px-0.5">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="size-3 shrink-0 rounded-full border border-black/15"
                    style={{ backgroundColor: pal.swatchColor }}
                  />
                  <span className="truncate text-[11px] font-extrabold text-[#221A14]">
                    {pal.name}
                  </span>
                </span>
                {isSelected && (
                  <span
                    className="grid size-4 shrink-0 place-items-center rounded-full text-white"
                    style={{ backgroundColor: pal.swatchColor }}
                  >
                    <Check className="size-2.5" strokeWidth={3} />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-[10.5px] font-medium leading-relaxed opacity-85">
        في وضع الخلفية الكريمية تتلوّن جميع البطاقات والأزرار والشريط السفلي بالكامل باللون المختار مع كتابة بيضاء واضحة، وعند قلب الألوان تصبح الخلفية باللون المختار مع نص أبيض نقي في كل الصفحات.
      </p>
    </div>
  );
}
