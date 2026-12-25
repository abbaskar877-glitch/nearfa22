import { type ReactNode } from "react";
import {
  EVENT_THEME_PALETTES,
  type EventDecorConfig,
  type EventThemeId,
} from "../lib/eventsStore";
import { cn } from "../lib/utils";

interface EventBannerFrameProps {
  theme: EventThemeId;
  decor: EventDecorConfig;
  className?: string;
  children: ReactNode;
}

/**
 * Multi-style customizable Event Banner component.
 * Supports 6 distinct visual layouts, custom gradient colors, clouds, lanterns,
 * stars, corner ornamental border, and subtle warm shimmer. (DIY robot mascot removed.)
 */
export function EventBannerFrame({
  theme,
  decor,
  className,
  children,
}: EventBannerFrameProps) {
  const pal = EVENT_THEME_PALETTES[theme] ?? EVENT_THEME_PALETTES.terracotta;
  const style = decor.bannerStyle || "classic";
  const from = decor.customFrom || pal.from;
  const to = decor.customTo || pal.to;
  const via = decor.customFrom || decor.customTo ? from : pal.via;
  const accent = decor.customAccent || pal.accent;

  const backgroundImage =
    style === "diagonal_glow"
      ? `radial-gradient(circle at 85% 15%, ${accent}48 0%, transparent 46%), linear-gradient(125deg, ${from} 0%, ${via} 52%, ${to} 100%)`
      : style === "royal_arch"
        ? `radial-gradient(120% 90% at 50% 0%, ${accent}33 0%, transparent 56%), linear-gradient(180deg, ${from} 0%, ${to} 100%)`
        : style === "editorial"
          ? `linear-gradient(160deg, ${from} 0%, ${to} 100%)`
          : style === "minimal"
            ? `linear-gradient(135deg, ${from} 0%, ${to} 100%)`
            : style === "night_stars"
              ? `radial-gradient(circle at 20% 25%, ${accent}35 0%, transparent 40%), linear-gradient(165deg, ${from} 0%, ${to} 100%)`
              : `linear-gradient(135deg, ${from} 0%, ${via} 52%, ${to} 100%)`;

  return (
    <div
      className={cn(
        "relative overflow-hidden border shadow-[0_12px_26px_-18px_rgba(42,20,10,0.48)]",
        style === "editorial"
          ? "rounded-[18px]"
          : style === "royal_arch"
            ? "rounded-t-[32px] rounded-b-[18px]"
            : style === "minimal"
              ? "rounded-[20px]"
              : "rounded-[22px]",
        decor.shimmer && "events-shimmer events-shimmer-soft",
        className,
      )}
      style={{
        backgroundImage: decor.bannerImageUrl ? undefined : backgroundImage,
        backgroundColor: decor.bannerImageUrl ? from : undefined,
        borderColor: `${accent}66`,
        color: pal.text,
      }}
    >
      {/* Custom uploaded banner image (free aspect ratio, preserved shimmer) */}
      {decor.bannerImageUrl && (
        <>
          <img
            src={decor.bannerImageUrl}
            alt=""
            className="pointer-events-none absolute inset-0 size-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/72 via-black/38 to-black/28"
          />
        </>
      )}

      {/* Royal arch inner frame */}
      {(style === "royal_arch" || decor.ribbon) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-[inherit] border border-dashed opacity-40"
          style={{ borderColor: accent }}
        />
      )}

      {/* Editorial side accent bar */}
      {style === "editorial" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-3 start-0 w-1 rounded-e-full opacity-90"
          style={{ backgroundColor: accent }}
        />
      )}

      {/* Diagonal light beam */}
      {style === "diagonal_glow" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 end-10 h-44 w-20 rotate-[24deg] opacity-20 blur-md"
          style={{ backgroundColor: accent }}
        />
      )}

      {/* Warm subtle clouds */}
      {decor.clouds && style !== "minimal" && (
        <>
          <svg
            aria-hidden="true"
            viewBox="0 0 180 80"
            className="pointer-events-none absolute -top-2 -start-3 h-14 w-32 opacity-85"
            fill="none"
          >
            <path
              d="M12 50c-8 0-12-8-6-15 3-4 9-5 14-3 4-11 19-16 30-9 6-8 20-8 26 1 9-4 21 2 22 12 8 1 13 10 8 17H12Z"
              fill={pal.cloudFill}
            />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 190 90"
            className="pointer-events-none absolute -bottom-3 -end-4 h-16 w-36 opacity-90"
            fill="none"
          >
            <path
              d="M18 76c-11 0-17-12-9-22 4-5 12-7 19-4 5-15 24-21 39-12 8-11 26-11 35 1 12-6 28 3 29 17 11 1 18 14 10 24H18Z"
              fill={pal.cloudFill}
            />
          </svg>
        </>
      )}

      {/* Subtle hanging lanterns */}
      {decor.lanterns && style !== "minimal" && (
        <svg
          aria-hidden="true"
          viewBox="0 0 110 110"
          className="pointer-events-none absolute -top-1 end-2 h-20 w-20 opacity-75 sm:end-4"
          fill="none"
        >
          <line x1="28" y1="0" x2="28" y2="22" stroke={accent} strokeOpacity="0.6" strokeWidth="1.2" />
          <ellipse cx="28" cy="36" rx="9" ry="11" fill={accent} fillOpacity="0.24" stroke={accent} strokeOpacity="0.7" strokeWidth="1.2" />
          <line x1="72" y1="0" x2="72" y2="14" stroke={accent} strokeOpacity="0.65" strokeWidth="1.2" />
          <ellipse cx="72" cy="30" rx="11" ry="13.5" fill={accent} fillOpacity="0.3" stroke={accent} strokeOpacity="0.75" strokeWidth="1.2" />
          <line x1="72" y1="44" x2="72" y2="58" stroke={accent} strokeOpacity="0.55" strokeWidth="1.2" />
        </svg>
      )}

      {/* Subtle sparkling stars */}
      {(decor.stars || style === "night_stars") && (
        <svg
          aria-hidden="true"
          viewBox="0 0 220 90"
          className="pointer-events-none absolute inset-0 size-full opacity-70"
          fill="none"
        >
          <path d="M26 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill={accent} fillOpacity="0.7" />
          <path d="M182 22l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6 1.6-4z" fill={accent} fillOpacity="0.65" />
          <circle cx="58" cy="64" r="1.8" fill={accent} fillOpacity="0.5" />
          <circle cx="144" cy="18" r="1.5" fill={accent} fillOpacity="0.55" />
          <circle cx="204" cy="68" r="2" fill={accent} fillOpacity="0.45" />
          <circle cx="110" cy="72" r="1.3" fill={accent} fillOpacity="0.4" />
        </svg>
      )}

      {/* Minimal corner ring accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 70 70"
        className="pointer-events-none absolute -bottom-3 -start-3 h-14 w-14 opacity-20"
        fill="none"
      >
        <circle cx="14" cy="56" r="28" stroke={accent} strokeWidth="1.1" strokeDasharray="3 3" />
      </svg>

      <div className="relative z-10">{children}</div>
    </div>
  );
}
