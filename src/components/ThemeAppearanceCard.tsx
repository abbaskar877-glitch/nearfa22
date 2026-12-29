import { ArrowLeftRight, Check, Lock, Moon, Palette, Sun } from "lucide-react";
import { toast } from "sonner";
import { APP_COLOR_PALETTES, useAppPalette } from "../lib/themes";
import { cn } from "../lib/utils";

const USER_UNLOCKED_SWATCH_IDS = new Set(["brown-cream", "oled-black"]);

/**
 * User-facing color theme & polarity switcher.
 * Regular users (`!isDev`) are locked to White/Default Light and Black/OLED only;
 * colored palettes & colored canvas flips remain unlocked exclusively for developers.
 */
export function ThemeAppearanceCard({ isDev = false }: { isDev?: boolean }) {
  const { paletteId, flipped, activePalette, selectPalette, toggleFlipped, setFlipped } =
    useAppPalette();

  const effectiveIsBlack = paletteId === "oled-black" && flipped;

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
              {isDev
                ? `${activePalette.name} · ${flipped ? "خلفية ملوّنة + كتابة بيضاء" : "خلفية كريمية + بطاقات ملوّنة"}`
                : effectiveIsBlack
                  ? "الوضع الأسود (ليلي) · الألوان المخصّصة مقفلة"
                  : "الوضع الأبيض (فاتح) · الألوان المخصّصة مقفلة"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isDev) {
              toggleFlipped();
            } else if (effectiveIsBlack) {
              selectPalette("brown-cream", false);
            } else {
              selectPalette("oled-black", true);
            }
          }}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-current/25 bg-white/15 px-3 text-[11px] font-extrabold transition hover:bg-white/25 active:scale-95 whitespace-nowrap"
        >
          <ArrowLeftRight className="size-3.5" />
          <span>{isDev ? "قلب الألوان" : effectiveIsBlack ? "أبيض" : "أسود"}</span>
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
          onClick={() => {
            if (isDev) setFlipped(false);
            else selectPalette("brown-cream", false);
          }}
          aria-pressed={isDev ? !flipped : !effectiveIsBlack}
          className={cn(
            "flex h-9 items-center justify-center gap-1.5 rounded-xl text-[11.5px] font-extrabold transition",
            (isDev ? !flipped : !effectiveIsBlack)
              ? "bg-[#FAF6EE] text-[#1E1813] shadow-xs"
              : "opacity-80 hover:opacity-100",
          )}
        >
          <Sun className="size-3.5 shrink-0" />
          <span>{isDev ? "خلفية كريمية" : "الوضع الأبيض"}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (isDev) setFlipped(true);
            else selectPalette("oled-black", true);
          }}
          aria-pressed={isDev ? flipped : effectiveIsBlack}
          className={cn(
            "flex h-9 items-center justify-center gap-1.5 rounded-xl text-[11.5px] font-extrabold transition",
            (isDev ? flipped : effectiveIsBlack)
              ? "bg-[#FAF6EE] text-[#1E1813] shadow-xs"
              : "opacity-80 hover:opacity-100",
          )}
        >
          <Moon className="size-3.5 shrink-0" />
          <span>{isDev ? "الخلفية باللون المختار" : "الوضع الأسود"}</span>
        </button>
      </div>

      {/* Live Color Swatches Grid */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {APP_COLOR_PALETTES.map((pal) => {
          const isUnlocked = isDev || USER_UNLOCKED_SWATCH_IDS.has(pal.id);
          const isSelected = pal.id === paletteId;
          const useFlippedPreview = isDev ? flipped : Boolean(pal.isOled);
          const previewOuter = useFlippedPreview ? pal.flippedBg : pal.creamBg;
          const previewCard = useFlippedPreview ? pal.swatchColor : pal.creamAccent;
          const displayLabel =
            !isDev && pal.id === "brown-cream"
              ? "أبيض نقي (الأساسي)"
              : !isDev && pal.id === "oled-black"
                ? "أسود ليلي"
                : pal.name;

          return (
            <button
              key={pal.id}
              type="button"
              onClick={() => {
                if (!isUnlocked) {
                  toast.info("هذا اللون مقفل حالياً — المتاح الأبيض والأسود فقط");
                  return;
                }
                if (isDev) {
                  selectPalette(pal.id, pal.isOled && !flipped ? true : flipped);
                } else {
                  selectPalette(pal.id, Boolean(pal.isOled));
                }
              }}
              aria-pressed={isSelected}
              aria-disabled={!isUnlocked}
              className={cn(
                "keep-cream-ink group relative flex flex-col gap-1.5 overflow-hidden rounded-2xl border p-2 text-right transition",
                !isUnlocked
                  ? "cursor-not-allowed border-[#D9CEBC]/50 bg-[#FAF6EE]/65 opacity-60"
                  : isSelected
                    ? "border-2 border-[#FAF6EE] bg-[#FAF6EE] shadow-md ring-2 ring-[#FAF6EE]/40 active:scale-[0.98]"
                    : "border-[#D9CEBC]/70 bg-[#FAF6EE] hover:border-[#FAF6EE] active:scale-[0.98]",
              )}
            >
              {/* Miniature guaranteed-contrast live preview strip */}
              <div
                className="relative flex h-10 w-full items-center justify-center rounded-xl border border-black/10 p-1.5"
                style={{ backgroundColor: previewOuter }}
              >
                <div
                  className="flex h-full w-full items-center justify-between rounded-lg px-2 text-white"
                  style={{ backgroundColor: previewCard }}
                >
                  <span className="truncate text-[10px] font-black text-white">نيرفا</span>
                  <span className="h-2 w-5 rounded-full bg-white/80" />
                </div>
                {!isUnlocked && (
                  <span className="absolute inset-0 grid place-items-center rounded-xl bg-black/30 text-white">
                    <Lock className="size-3.5" />
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-1 px-0.5">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="size-3 shrink-0 rounded-full border border-black/15"
                    style={{ backgroundColor: pal.swatchColor }}
                  />
                  <span className="truncate text-[11px] font-extrabold text-[#221A14]">
                    {displayLabel}
                  </span>
                </span>
                {isSelected && isUnlocked ? (
                  <span
                    className="grid size-4 shrink-0 place-items-center rounded-full text-white"
                    style={{ backgroundColor: pal.swatchColor }}
                  >
                    <Check className="size-2.5" strokeWidth={3} />
                  </span>
                ) : !isUnlocked ? (
                  <Lock className="size-3 shrink-0 text-[#755B4A]" />
                ) : null}
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-[10.5px] font-medium leading-relaxed opacity-85">
        {isDev
          ? "في وضع الخلفية الكريمية تتلوّن جميع البطاقات والأزرار والشريط السفلي بالكامل باللون المختار مع كتابة بيضاء واضحة، وعند قلب الألوان تصبح الخلفية باللون المختار مع نص أبيض نقي في كل الصفحات."
          : "المظهر المتاح حالياً للمستخدمين هو الوضع الأبيض (الافتراضي) أو الوضع الأسود الليلي، وبقية الألوان مقفلة مؤقتاً."}
      </p>
    </div>
  );
}
