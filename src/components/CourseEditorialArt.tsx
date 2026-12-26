import { useId, useState } from "react";
import type { CourseArtVariant } from "../lib/coursesStore";
import { cn } from "../lib/utils";

/**
 * Original bespoke inline SVG editorial artwork for course covers.
 * Warm architectural geometry, acoustic horizons, open folios, and harmonic curves —
 * zero external image dependencies and zero copied artwork.
 */
export function CourseEditorialArt({
  variant = "arches",
  tone = "light",
  className,
}: {
  variant?: CourseArtVariant;
  tone?: "light" | "dark" | "compact";
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const isDark = tone === "dark";

  if (variant === "waves") {
    return (
      <svg
        viewBox="0 0 400 225"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={cn("size-full", className)}
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isDark ? "#231A15" : "#F3ECE3"} />
            <stop offset="100%" stopColor={isDark ? "#3A281E" : "#E6D7C5"} />
          </linearGradient>
          <linearGradient id={`accent-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#B86A3D" stopOpacity="0.18" />
            <stop offset="50%" stopColor="#C97C4B" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#E4B48C" stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <rect width="400" height="225" fill={`url(#bg-${uid})`} />
        <circle
          cx="290"
          cy="112"
          r="92"
          fill="none"
          stroke={isDark ? "#D9A37A" : "#9E5A32"}
          strokeOpacity="0.16"
          strokeWidth="1.2"
        />
        <circle
          cx="290"
          cy="112"
          r="62"
          fill="none"
          stroke={isDark ? "#D9A37A" : "#9E5A32"}
          strokeOpacity="0.24"
          strokeWidth="1.2"
        />
        <circle
          cx="290"
          cy="112"
          r="30"
          fill={isDark ? "#B86A3D" : "#C97C4B"}
          fillOpacity="0.22"
        />
        {[
          "M0,118 C48,70 86,158 140,108 C192,60 236,154 290,112 C332,80 364,128 400,102",
          "M0,136 C56,96 98,172 152,126 C204,82 246,162 298,122 C340,92 372,144 400,120",
          "M0,98 C50,52 90,140 148,92 C196,52 242,138 292,98 C332,68 366,112 400,88",
        ].map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={i === 0 ? `url(#accent-${uid})` : isDark ? "#E5BE9E" : "#8F512D"}
            strokeOpacity={i === 0 ? 1 : 0.25}
            strokeWidth={i === 0 ? 3.2 : 1.4}
            strokeLinecap="round"
          />
        ))}
        {[82, 118, 154, 190, 226, 262].map((x, i) => {
          const heights = [20, 38, 56, 30, 48, 24];
          const h = heights[i];
          return (
            <rect
              key={x}
              x={x}
              y={112 - h / 2}
              width="5"
              height={h}
              rx="2.5"
              fill={isDark ? "#E5B885" : "#A65E34"}
              fillOpacity={i === 2 || i === 4 ? 0.55 : 0.22}
            />
          );
        })}
      </svg>
    );
  }

  if (variant === "folio") {
    return (
      <svg
        viewBox="0 0 400 225"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={cn("size-full", className)}
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isDark ? "#201814" : "#F5EFE6"} />
            <stop offset="100%" stopColor={isDark ? "#33251D" : "#E8DAC9"} />
          </linearGradient>
        </defs>
        <rect width="400" height="225" fill={`url(#bg-${uid})`} />
        <g opacity={isDark ? 0.24 : 0.35}>
          {[42, 68, 94, 120, 146, 172].map((y) => (
            <line
              key={y}
              x1="46"
              y1={y}
              x2="354"
              y2={y}
              stroke={isDark ? "#D9B89C" : "#9E785D"}
              strokeWidth="0.9"
            />
          ))}
        </g>
        {/* Sculptural layered open pages */}
        <path
          d="M200 184 C162 172 122 172 86 184 L86 64 C124 52 162 52 200 66 Z"
          fill={isDark ? "#3B2B22" : "#FAF6F0"}
          stroke={isDark ? "#D8A67F" : "#B0724B"}
          strokeOpacity="0.45"
          strokeWidth="1.4"
        />
        <path
          d="M200 184 C238 172 278 172 314 184 L314 64 C276 52 238 52 200 66 Z"
          fill={isDark ? "#2D211A" : "#EFE3D3"}
          stroke={isDark ? "#D8A67F" : "#B0724B"}
          strokeOpacity="0.45"
          strokeWidth="1.4"
        />
        <rect x="198" y="60" width="4" height="128" rx="2" fill="#B86A3D" fillOpacity="0.65" />
        {/* Stylized reading lines */}
        <g fill={isDark ? "#E5C6A8" : "#8D5636"} fillOpacity="0.45">
          <rect x="108" y="88" width="68" height="4" rx="2" />
          <rect x="108" y="102" width="54" height="4" rx="2" opacity="0.65" />
          <rect x="108" y="116" width="64" height="4" rx="2" opacity="0.5" />
          <rect x="108" y="130" width="46" height="4" rx="2" opacity="0.35" />
          <rect x="224" y="88" width="66" height="4" rx="2" />
          <rect x="224" y="102" width="58" height="4" rx="2" opacity="0.7" />
          <rect x="224" y="116" width="42" height="4" rx="2" fill="#B86A3D" fillOpacity="0.85" />
        </g>
        <circle cx="326" cy="52" r="24" fill="#B86A3D" fillOpacity="0.2" />
      </svg>
    );
  }

  if (variant === "horizon") {
    return (
      <svg
        viewBox="0 0 400 225"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={cn("size-full", className)}
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isDark ? "#1E1612" : "#F3EAE0"} />
            <stop offset="65%" stopColor={isDark ? "#3E291D" : "#E5CBB1"} />
            <stop offset="100%" stopColor={isDark ? "#5A3825" : "#C98F67"} />
          </linearGradient>
        </defs>
        <rect width="400" height="225" fill={`url(#bg-${uid})`} />
        <circle cx="200" cy="128" r="56" fill="#E39E6D" fillOpacity={isDark ? 0.35 : 0.45} />
        <circle cx="200" cy="128" r="34" fill="#FAF1E6" fillOpacity={isDark ? 0.2 : 0.65} />
        <path
          d="M0 164 Q100 124 200 156 T400 144 L400 225 L0 225 Z"
          fill={isDark ? "#241812" : "#A6653E"}
          fillOpacity={isDark ? 0.78 : 0.32}
        />
        <path
          d="M0 184 Q120 146 240 176 T400 172 L400 225 L0 225 Z"
          fill={isDark ? "#17100C" : "#6B3F26"}
          fillOpacity={isDark ? 0.92 : 0.42}
        />
      </svg>
    );
  }

  if (variant === "monolith") {
    return (
      <svg
        viewBox="0 0 400 225"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={cn("size-full", className)}
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isDark ? "#1E1815" : "#EFE9E2"} />
            <stop offset="100%" stopColor={isDark ? "#2E241E" : "#DFD3C5"} />
          </linearGradient>
        </defs>
        <rect width="400" height="225" fill={`url(#bg-${uid})`} />
        <rect
          x="52"
          y="46"
          width="74"
          height="179"
          rx="4"
          fill={isDark ? "#33261E" : "#CDB9A5"}
          fillOpacity="0.65"
        />
        <rect
          x="140"
          y="24"
          width="92"
          height="201"
          rx="4"
          fill={isDark ? "#4A3326" : "#8F5736"}
          fillOpacity={isDark ? 0.8 : 0.28}
        />
        <rect
          x="246"
          y="74"
          width="102"
          height="151"
          rx="4"
          fill={isDark ? "#29201B" : "#FAF5EE"}
          fillOpacity="0.9"
        />
        {/* Rising crisp growth beam */}
        <path
          d="M44 176 L142 128 L224 140 L346 62"
          fill="none"
          stroke="#B86A3D"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="142" cy="128" r="5" fill="#B86A3D" />
        <circle cx="346" cy="62" r="6" fill={isDark ? "#F3C39C" : "#3E2618"} />
      </svg>
    );
  }

  if (variant === "compass") {
    return (
      <svg
        viewBox="0 0 400 225"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={cn("size-full", className)}
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isDark ? "#1C1816" : "#F3EDE4"} />
            <stop offset="100%" stopColor={isDark ? "#302620" : "#E1D4C4"} />
          </linearGradient>
        </defs>
        <rect width="400" height="225" fill={`url(#bg-${uid})`} />
        <g transform="translate(210 112)">
          {[86, 62, 36].map((r, i) => (
            <circle
              key={r}
              r={r}
              fill="none"
              stroke={isDark ? "#D9AC87" : "#8A5636"}
              strokeOpacity={0.18 + i * 0.14}
              strokeWidth="1.2"
              strokeDasharray={i === 1 ? "4 5" : undefined}
            />
          ))}
          <line x1="-110" y1="0" x2="110" y2="0" stroke={isDark ? "#E5C1A1" : "#9E6A47"} strokeOpacity="0.24" />
          <line x1="0" y1="-98" x2="0" y2="98" stroke={isDark ? "#E5C1A1" : "#9E6A47"} strokeOpacity="0.24" />
          <polygon points="0,-54 11,0 0,54 -11,0" fill="#B86A3D" fillOpacity="0.82" />
          <polygon points="-44,0 0,-9 44,0 0,9" fill={isDark ? "#E9D2BC" : "#4A3122"} fillOpacity="0.65" />
          <circle r="5" fill={isDark ? "#1C1816" : "#FAF6F0"} />
        </g>
      </svg>
    );
  }

  // Default: "arches" — sunlit architectural vaults & warm light shafts
  return (
    <svg
      viewBox="0 0 400 225"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={cn("size-full", className)}
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={isDark ? "#1F1612" : "#F3ECE3"} />
          <stop offset="55%" stopColor={isDark ? "#332219" : "#E8D8C6"} />
          <stop offset="100%" stopColor={isDark ? "#4D3122" : "#D5B89B"} />
        </linearGradient>
        <linearGradient id={`shaft-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E9B88E" stopOpacity={isDark ? "0.38" : "0.45"} />
          <stop offset="100%" stopColor="#B86A3D" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      <rect width="400" height="225" fill={`url(#bg-${uid})`} />
      {/* Diagonal warm sunlight beam */}
      <polygon points="0,0 160,0 320,225 110,225" fill={`url(#shaft-${uid})`} />
      {/* Outer colonnade arch */}
      <path
        d="M52,225 L52,118 A82,82 0 0 1 216,118 L216,225 Z"
        fill={isDark ? "#281C16" : "#FAF5EE"}
        fillOpacity={isDark ? 0.8 : 0.72}
      />
      {/* Mid recessed terracotta arch */}
      <path
        d="M156,225 L156,112 A76,76 0 0 1 308,112 L308,225 Z"
        fill="#B86A3D"
        fillOpacity={isDark ? 0.36 : 0.28}
      />
      {/* Deep inner shadow vault */}
      <path
        d="M238,225 L238,132 A60,60 0 0 1 358,132 L358,225 Z"
        fill={isDark ? "#130D0A" : "#5D3925"}
        fillOpacity={isDark ? 0.82 : 0.36}
      />
      {/* Subtle geometric arch outlines */}
      <path
        d="M52,225 L52,118 A82,82 0 0 1 216,118 L216,225"
        fill="none"
        stroke={isDark ? "#E6BA93" : "#8F5736"}
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />
      <path
        d="M156,225 L156,112 A76,76 0 0 1 308,112 L308,225"
        fill="none"
        stroke={isDark ? "#E6BA93" : "#8F5736"}
        strokeOpacity="0.28"
        strokeWidth="1.1"
      />
    </svg>
  );
}

/**
 * Clean circular progress ring with tabular centered percentage.
 */
export function CourseCircularRing({
  percent,
  size = 132,
  strokeWidth = 10,
  label,
  sublabel,
  compact = false,
  className,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  compact?: boolean;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent || 0)));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/85"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#B86A3D"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          dir="ltr"
          className={cn(
            "font-mono font-extrabold tabular-nums leading-none",
            compact ? "text-[11px] text-foreground" : "text-2xl text-[#9E522B] dark:text-[#E5B089] sm:text-[30px]",
          )}
        >
          {label ?? `${clamped}%`}
        </span>
        {sublabel && !compact && (
          <span className="mt-1.5 text-[11px] font-semibold text-muted-foreground">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Interactive smooth SVG spline growth chart for the dark-espresso Instructor Studio card.
 */
export function InstructorGrowthChart({
  points,
}: {
  points: Array<{ label: string; value: number }>;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [selectedIdx, setSelectedIdx] = useState<number>(Math.max(0, points.length - 1));

  if (points.length < 2) return null;

  const W = 380;
  const H = 104;
  const padX = 16;
  const padTop = 18;
  const padBottom = 16;

  const values = points.map((p) => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = Math.max(10, maxVal - minVal);

  const coords = points.map((p, idx) => {
    const x = padX + (idx / (points.length - 1)) * (W - padX * 2);
    const norm = (p.value - minVal) / span;
    const y = H - padBottom - norm * (H - padTop - padBottom);
    return { ...p, x, y };
  });

  // Smooth cubic bezier path
  let linePath = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const curr = coords[i];
    const next = coords[i + 1];
    const midX = (curr.x + next.x) / 2;
    linePath += ` C ${midX} ${curr.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
  }
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${H} L ${coords[0].x} ${H} Z`;
  const active = coords[Math.min(selectedIdx, coords.length - 1)] ?? coords[coords.length - 1];

  return (
    <div dir="ltr" className="w-full">
      <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-[#E5D3C2]/75">
        <span className="tabular-nums">
          {active.label}: <strong className="font-mono text-[#FAF4EC]">{active.value}</strong>
        </span>
        <span className="text-[10.5px] text-[#E5D3C2]/55">اضغط على أي نقطة</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[104px] w-full overflow-visible">
        <defs>
          <linearGradient id={`stroke-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9A5C38" />
            <stop offset="65%" stopColor="#E4A372" />
            <stop offset="100%" stopColor="#F8E2CD" />
          </linearGradient>
          <linearGradient id={`fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C97C4B" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#C97C4B" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Subtle reference midline */}
        <line
          x1={padX}
          y1={H * 0.52}
          x2={W - padX}
          y2={H * 0.52}
          stroke="#FAF4EC"
          strokeOpacity="0.16"
          strokeDasharray="4 5"
          strokeWidth="1"
        />

        <path d={areaPath} fill={`url(#fill-${uid})`} />
        <path
          d={linePath}
          fill="none"
          stroke={`url(#stroke-${uid})`}
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {coords.map((pt, idx) => {
          const isActive = idx === selectedIdx;
          return (
            <g
              key={pt.label}
              onClick={() => setSelectedIdx(idx)}
              onMouseEnter={() => setSelectedIdx(idx)}
              className="cursor-pointer"
            >
              <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
              {isActive && (
                <circle cx={pt.x} cy={pt.y} r="8" fill="#E4A372" fillOpacity="0.28" />
              )}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 4.2 : 2.6}
                fill={isActive ? "#FAF4EC" : "#C97C4B"}
                stroke="#231914"
                strokeWidth="1.5"
              />
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex items-center justify-between px-2 text-[10px] font-medium text-[#E5D3C2]/55">
        {coords.map((pt, idx) => (
          <button
            key={pt.label}
            type="button"
            onClick={() => setSelectedIdx(idx)}
            className={cn(
              "transition-colors",
              idx === selectedIdx ? "font-bold text-[#FAF4EC]" : "hover:text-[#FAF4EC]/80",
            )}
          >
            {pt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
