import React from "react";
import { getCoverPalette } from "../lib/communityStories";
import { usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";
import {
  resolveStoryBookDesign,
  STORY_BOOK_PALETTES,
  StoryBookFrame,
  StoryLinocutArt,
} from "./StoryLinocutArt";

export const STORY_LEVEL_CODES = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function estimateStoryMinutes(wordCount?: number, parts?: number): number {
  if (wordCount && wordCount > 0) {
    return Math.max(2, Math.min(90, Math.round(wordCount / 110)));
  }
  if (parts && parts > 0) {
    return Math.max(2, Math.round(parts * 0.6));
  }
  return 5;
}

export function pickStoryGlyph(
  id: string,
  title: string,
  alt: string,
  _lang = "en",
): { glyph: string; isLong: boolean } {
  const design = resolveStoryBookDesign(id, title, alt);
  return { glyph: design.mono, isLong: false };
}

interface StoryCoverProps {
  id: string;
  title: string;
  level: number;
  alt: string;
  lang?: string;
  wordCount?: number;
  parts?: number;
  variant?: "card" | "compact";
  size?: "sm" | "md";
  className?: string;
  showBadge?: boolean;
  coverType?: "preset" | "image";
  coverPreset?: string;
  coverImage?: string;
  coverShowTitle?: boolean;
  coverGlyph?: string;
  authorName?: string;
  uiLang?: string;
}

/**
 * Matte clothbound printmaker book cover inspired by hand-pulled linocut editions:
 * - Authentic earthy woven linen hues (terracotta, deep indigo, olive sage, dusty teal, burnt mustard, raw umber).
 * - Bespoke woodcut/linocut SVG artwork unique per story, classic Amiri Arabic title typography,
 *   subtle engraved Arabic monogram letter, rotating bookplate frames, and a delicate bottom ribbon tab.
 * - Strictly flat & matte: zero gloss, zero 3D bevels, zero CGI glows.
 */
export const StoryCover = React.memo(function StoryCover(props: StoryCoverProps) {
  if (props.uiLang) {
    return <StoryCoverPure {...props} uiLang={props.uiLang} />;
  }
  return <StoryCoverWithPrefs {...props} />;
});

function StoryCoverWithPrefs(props: StoryCoverProps) {
  const [prefs] = usePrefs();
  return <StoryCoverPure {...props} uiLang={prefs.uiLang || "ar"} />;
}

const StoryCoverPure = React.memo(function StoryCoverPure({
  id,
  title,
  level,
  alt,
  wordCount,
  parts,
  variant = "card",
  size = "md",
  className,
  coverType = "preset",
  coverPreset,
  coverImage,
  coverShowTitle = true,
  coverGlyph,
  authorName,
  uiLang = "ar",
}: StoryCoverProps) {
  const effectiveUiLang = uiLang.trim().toLowerCase() || "ar";
  const uiBase = effectiveUiLang.split("-")[0] || "ar";
  const isNonAr = uiBase !== "ar";
  const isArabicScriptUi =
    uiBase === "ar" || uiBase === "fa" || uiBase === "ur" || uiBase === "ps" || uiBase === "ckb";
  const design = resolveStoryBookDesign(id, title, alt);
  const basePalette = STORY_BOOK_PALETTES[design.palette];
  const customPreset = coverPreset ? getCoverPalette(coverPreset) : null;
  const levelCode = STORY_LEVEL_CODES[level] ?? "A1";
  const minutes = estimateStoryMinutes(wordCount, parts);
  const altTrim = (alt || "").trim();
  const titleTrim = (title || "").trim();
  const hasArabicAlt = /[\u0600-\u06FF]/.test(altTrim);
  const displayTitle = isNonAr
    ? !hasArabicAlt && altTrim
      ? altTrim
      : titleTrim || altTrim
    : altTrim || titleTrim;
  const firstDisplayChar = displayTitle.replace(/^[\s"'«»“”‘’()[\]]+/, "").trim()[0];
  const monoLetter = coverGlyph?.trim()
    ? coverGlyph.trim().slice(0, 2)
    : isNonAr
      ? firstDisplayChar?.toUpperCase() || design.mono
      : design.mono;
  const titleFont = isArabicScriptUi
    ? '"Amiri", "Cairo", Georgia, serif'
    : 'Georgia, "Times New Roman", serif';
  const hasPhoto = coverType === "image" && Boolean(coverImage);

  // Use matte linen palette for curated/default books; honor custom community photo/preset when set
  const bookBg = customPreset && hasPhoto ? customPreset.bg : basePalette.cloth;
  const ribbonBg = basePalette.ribbon;

  if (variant === "compact") {
    return (
      <div className={cn("relative shrink-0 pb-1.5", className)}>
        {/* Minimal notched fabric bookmark ribbon tab peeking below book edge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-[12%] z-0 h-2.5 w-[7px]"
          style={{
            backgroundColor: ribbonBg,
            clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)",
          }}
        />
        <div
          className="relative z-10 flex aspect-[3/4] w-full flex-col items-center justify-between overflow-hidden rounded-l-[3px] rounded-r-[7px] px-1.5 py-2 text-center shadow-[0_6px_14px_-6px_rgba(0,0,0,0.65)]"
          style={{
            backgroundColor: bookBg,
            border: `1px solid ${basePalette.border}`,
          }}
        >
          {hasPhoto && coverImage ? (
            <>
              <img
                src={coverImage}
                alt={displayTitle}
                className="absolute inset-0 size-full object-cover"
              />
              {coverShowTitle && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/35"
                />
              )}
            </>
          ) : (
            <>
              <div aria-hidden="true" className="book-cloth-linen pointer-events-none absolute inset-0" />
              <div aria-hidden="true" className="book-spine-crease pointer-events-none absolute inset-0" />
              <StoryBookFrame style={design.frame} stroke={basePalette.frameInk} />
            </>
          )}

          <span
            dir="ltr"
            className="relative z-10 self-end font-mono text-[8.5px] font-bold tracking-wider opacity-85"
            style={{ color: basePalette.ink }}
          >
            {levelCode}
          </span>

          {!hasPhoto && (
            <div className="relative z-10 flex w-full flex-1 flex-col items-center justify-end gap-0.5 pb-0.5">
              <span
                dir="auto"
                className="font-serif text-[13px] font-bold leading-none opacity-90"
                style={{ color: basePalette.accentInk }}
              >
                {monoLetter}
              </span>
              <StoryLinocutArt
                design={design}
                palette={basePalette}
                className="h-[54%] w-[92%]"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  const isSm = size === "sm";

  return (
    <div className={cn("relative shrink-0 pb-2", className)}>
      {/* Minimal notched cloth bookmark ribbon tab at bottom-left */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute bottom-0 left-[11%] z-0 transition-transform duration-200 group-hover:translate-y-0.5",
          isSm ? "h-3 w-[8px]" : "h-3.5 w-[10px]",
        )}
        style={{
          backgroundColor: ribbonBg,
          clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)",
          boxShadow: "0 2px 3px rgba(0,0,0,0.35)",
        }}
      />

      <div
        className={cn(
          "relative z-10 flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-l-[4px] rounded-r-[8px] text-center shadow-[0_8px_18px_-8px_rgba(0,0,0,0.72)]",
          isSm ? "px-2.5 pb-2 pt-3" : "px-3.5 pb-3 pt-4",
        )}
        style={{
          backgroundColor: bookBg,
          border: `1px solid ${basePalette.border}`,
        }}
      >
        {hasPhoto && coverImage ? (
          <>
            <img
              src={coverImage}
              alt={displayTitle}
              className="absolute inset-0 size-full object-cover"
            />
            {coverShowTitle && (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/22 to-black/38"
              />
            )}
          </>
        ) : (
          <>
            {/* Woven linen texture + subtle left spine hinge crease */}
            <div aria-hidden="true" className="book-cloth-linen pointer-events-none absolute inset-0" />
            <div aria-hidden="true" className="book-spine-crease pointer-events-none absolute inset-0" />
            <StoryBookFrame style={design.frame} stroke={basePalette.frameInk} />
          </>
        )}

        {/* TOP: Classic literary Arabic typography title (Amiri serif) */}
        {(!hasPhoto || coverShowTitle) && (
          <div className="relative z-10 flex flex-col items-center px-1">
            <p
              dir="auto"
              style={{
                color: hasPhoto ? "#FFFFFF" : basePalette.ink,
                fontFamily: titleFont,
              }}
              className={cn(
                "line-clamp-2 font-bold leading-[1.22] tracking-normal text-balance",
                isSm ? "text-[12.5px]" : "text-[15.5px]",
              )}
            >
              {displayTitle}
            </p>
            <span
              className={cn(
                "mt-0.5 truncate font-medium opacity-75 tabular-nums",
                isSm ? "text-[8.5px]" : "text-[10px]",
              )}
              style={{ color: hasPhoto ? "rgba(255,255,255,0.88)" : basePalette.ink }}
            >
              {authorName
                ? `${authorName} · ${levelCode}`
                : isNonAr
                  ? `${levelCode} · ${minutes} min`
                  : `${levelCode} · ${minutes} د`}
            </span>
          </div>
        )}

        {/* BOTTOM: Bespoke hand-carved woodcut/linocut illustration + subtle engraved letter monogram */}
        {!hasPhoto && (
          <div className="relative z-10 mt-auto flex w-full flex-col items-center justify-end">
            <span
              aria-hidden="true"
              style={{
                color: basePalette.accentInk,
                fontFamily: titleFont,
              }}
              className={cn(
                "mb-0.5 select-none font-bold leading-none opacity-85",
                isSm ? "text-[11px]" : "text-[13px]",
              )}
            >
              {monoLetter}
            </span>
            <StoryLinocutArt
              design={design}
              palette={basePalette}
              className={cn(
                "w-full",
                isSm ? "h-[60px]" : "h-[82px]",
              )}
            />
          </div>
        )}
      </div>
    </div>
  );
});
