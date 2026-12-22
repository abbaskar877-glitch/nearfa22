import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Headphones, Trophy, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import {
  formatLeaderboardHours,
  subscribeTodayTop300,
  type LeaderboardEntry,
} from "../lib/realStudyTracker";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";
import { UserAvatar } from "./UserAvatar";

interface LeaderboardGaugeCardProps {
  className?: string;
  reduceMotion?: boolean;
}

const MAX_RANK = 25;
const MILESTONES = [1, 5, 10, 15, 20, 25];
const MILESTONE_SET = new Set(MILESTONES);

// Symmetrical quadratic Bézier arch coordinates (viewBox: 0 0 360 104)
const P0 = { x: 26, y: 78 };
const P1 = { x: 180, y: 4 };
const P2 = { x: 334, y: 78 };

function arcPoint(t: number): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * P0.x + 2 * u * t * P1.x + t * t * P2.x,
    y: u * u * P0.y + 2 * u * t * P1.y + t * t * P2.y,
  };
}

function buildPartialArcPath(endT: number, steps = 32): string {
  if (endT <= 0.001) return "";
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const p = arcPoint((endT * i) / steps);
    pts.push(`${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  return pts.join(" ");
}

function formatRankNum(rank: number): string {
  return String(rank).padStart(2, "0");
}

function getFallbackRankLabel(rank: number): string {
  if (rank === 1) return "الأول";
  if (rank === 2) return "الثاني";
  if (rank === 3) return "الثالث";
  return `#${rank}`;
}

/**
 * Interactive "المتصدرون" card featuring:
 * - Warm cream bronze-bordered frame with Trophy header & "عرض الكل" link
 * - 3 angled parallelogram cards dynamically showing ranks 01..25
 * - Curved / arched tasbih ("سبحة مقوّسة") with 25 sculpted 3D beads along a
 *   bronze cord — drag left/right or tap any bead to browse ranks 01 to 25.
 */
export function LeaderboardGaugeCard({
  className,
  reduceMotion = false,
}: LeaderboardGaugeCardProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [selectedRank, setSelectedRank] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const arcRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeTodayTop300((res) => {
      setEntries(res.entries.slice(0, MAX_RANK));
    });
    return () => unsubscribe();
  }, []);

  const clampRank = (r: number) => Math.max(1, Math.min(MAX_RANK, Math.round(r)));

  const beads = useMemo(() => {
    return Array.from({ length: MAX_RANK }, (_, i) => {
      const rank = i + 1;
      const t = i / (MAX_RANK - 1);
      const { x, y } = arcPoint(t);
      // Outward normal angle to tuck milestone labels neatly under/above the curve
      const dx = 2 * (1 - t) * (P1.x - P0.x) + 2 * t * (P2.x - P1.x);
      const dy = 2 * (1 - t) * (P1.y - P0.y) + 2 * t * (P2.y - P1.y);
      const len = Math.hypot(dx, dy) || 1;
      // Inward/below normal points downward (+y)
      const nx = -dy / len;
      const ny = dx / len;
      return {
        rank,
        t,
        x,
        y,
        labelX: x + nx * 19,
        labelY: y + ny * 19,
      };
    });
  }, []);

  const updateRankFromPointerX = useCallback((clientX: number) => {
    const el = arcRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    // Map inner horizontal range [P0.x/360 .. P2.x/360] cleanly to [0..1]
    const minPx = rect.left + (P0.x / 360) * rect.width;
    const maxPx = rect.left + (P2.x / 360) * rect.width;
    const ratio = Math.max(0, Math.min(1, (clientX - minPx) / Math.max(1, maxPx - minPx)));
    setSelectedRank(clampRank(1 + ratio * (MAX_RANK - 1)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateRankFromPointerX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateRankFromPointerX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  // Shift the 3-card podium window smoothly across ranks 1..25
  const windowStart = Math.max(0, Math.min(MAX_RANK - 3, selectedRank - 1));
  const visibleRanks = [windowStart + 1, windowStart + 2, windowStart + 3];
  const progressArc = useMemo(
    () => buildPartialArcPath((selectedRank - 1) / (MAX_RANK - 1)),
    [selectedRank],
  );
  const activeEntry = entries[selectedRank - 1];

  return (
    <section
      aria-label="المتصدرون"
      className={cn(
        "relative overflow-hidden rounded-[26px] border border-[#9E6E46]/70 bg-[#F7F1E3] p-4 shadow-[0_14px_30px_-20px_rgba(59,37,24,0.28)] sm:p-5",
        className,
      )}
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Trophy className="size-5 text-[#B48148]" strokeWidth={2.2} />
          <h3 className="font-display text-[17px] font-extrabold text-[#3B2518] sm:text-[19px]">
            المتصدرون
          </h3>
        </div>

        <Link
          to="/top-300"
          onMouseEnter={() => prefetchRoute("/top-300")}
          onTouchStart={() => prefetchRoute("/top-300")}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#9E6E46]/45 bg-[#FAF6EE] px-3 py-1 text-[11.5px] font-bold text-[#3B2518] transition hover:border-[#4A3222] hover:bg-white active:scale-95"
        >
          <span>عرض الكل</span>
          <ArrowLeft className="size-3.5 text-[#4A3222]" strokeWidth={2.2} />
        </Link>
      </div>

      {/* 3 Skewed Parallelogram Rank Cards shifting dynamically from 01 to 25 */}
      <div className="mt-4 grid grid-cols-3 gap-2 px-1 sm:gap-3 sm:px-2">
        {visibleRanks.map((rank) => {
          const entry = entries[rank - 1];
          const isFocused = rank === selectedRank;
          return (
            <Link
              key={rank}
              to="/top-300"
              onMouseEnter={() => prefetchRoute("/top-300")}
              className={cn(
                "group relative flex min-h-[96px] -skew-x-[10deg] flex-col justify-between overflow-hidden rounded-[12px] border px-2.5 py-2.5 transition duration-200 hover:-translate-y-0.5 active:scale-[0.98] sm:min-h-[104px] sm:px-3.5 sm:py-3",
                isFocused
                  ? "border-[#C99B63] bg-gradient-to-br from-[#4A301F] to-[#2C1A10] text-[#FAF6EE] shadow-[0_10px_20px_-10px_rgba(59,37,24,0.65)]"
                  : "border-[#4A3222]/65 bg-[#FAF6EE] text-[#3B2518] hover:border-[#9E6E46]",
                !reduceMotion && "transition-all duration-300",
              )}
            >
              <div className="flex h-full skew-x-[10deg] flex-col items-center justify-between gap-1.5 sm:flex-row sm:gap-2">
                <div className="flex w-full items-center justify-between sm:w-auto sm:flex-col sm:items-start sm:self-start">
                  <span
                    dir="ltr"
                    className={cn(
                      "inline-flex items-center justify-center rounded-[7px] border px-1.5 py-0.5 font-mono text-[10px] font-extrabold tabular-nums sm:text-[11px]",
                      isFocused
                        ? "border-[#C99B63]/80 bg-[#3B2518]/70 text-[#F4D3A3]"
                        : "border-[#9E6E46]/55 bg-[#F7F1E3] text-[#9E6E46]",
                    )}
                  >
                    {formatRankNum(rank)}
                  </span>
                </div>

                <div
                  className={cn(
                    "grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border-2 sm:size-12",
                    isFocused
                      ? "border-[#FAF6EE]/90 bg-[#3B2518] text-[#FAF6EE]"
                      : "border-[#3B2518]/80 bg-[#F7F1E3] text-[#3B2518]",
                  )}
                >
                  {entry?.avatarUrl ? (
                    <UserAvatar
                      src={entry.avatarUrl}
                      name={entry.displayName}
                      className="size-full"
                    />
                  ) : isFocused ? (
                    <Headphones className="size-5 sm:size-6" strokeWidth={2} />
                  ) : (
                    <UserRound className="size-5 sm:size-6" strokeWidth={2} />
                  )}
                </div>

                <div className="min-w-0 text-center sm:flex-1 sm:text-start">
                  <p
                    className={cn(
                      "truncate font-display text-[12px] font-extrabold leading-tight sm:text-[14px]",
                      isFocused ? "text-[#FAF6EE]" : "text-[#3B2518]",
                    )}
                  >
                    {entry ? entry.displayName : getFallbackRankLabel(rank)}
                  </p>
                  {entry && (
                    <p
                      className={cn(
                        "mt-0.5 truncate font-mono text-[9px] font-semibold tabular-nums sm:text-[10px]",
                        isFocused ? "text-[#F4D3A3]" : "text-[#755B4A]",
                      )}
                    >
                      {formatLeaderboardHours(entry.activeSeconds)}
                    </p>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Curved / Arched Interactive Tasbih ("سبحة مقوّسة") Slider — Zero Knob */}
      <div className="relative mt-2 pt-1">
        <div
          ref={arcRef}
          dir="ltr"
          role="slider"
          tabIndex={0}
          aria-label="حرّك السبحة المقوّسة لاختيار المركز"
          aria-valuemin={1}
          aria-valuemax={MAX_RANK}
          aria-valuenow={selectedRank}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowUp") {
              e.preventDefault();
              setSelectedRank((r) => clampRank(r + 1));
            } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
              e.preventDefault();
              setSelectedRank((r) => clampRank(r - 1));
            }
          }}
          style={{ touchAction: "pan-y" }}
          className={cn(
            "relative mx-auto w-full max-w-[400px] select-none outline-none",
            isDragging ? "cursor-grabbing" : "cursor-grab",
          )}
        >
          <svg
            viewBox="0 0 360 106"
            className="block h-auto w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="tasbihBeadActive" cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#FFF2D6" />
                <stop offset="42%" stopColor="#C48844" />
                <stop offset="100%" stopColor="#3B2518" />
              </radialGradient>
              <radialGradient id="tasbihBeadPassed" cx="34%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#E6C396" />
                <stop offset="60%" stopColor="#8F5F37" />
                <stop offset="100%" stopColor="#3B2518" />
              </radialGradient>
              <radialGradient id="tasbihBeadIdle" cx="34%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFF9EF" />
                <stop offset="58%" stopColor="#D8BD9B" />
                <stop offset="100%" stopColor="#946842" />
              </radialGradient>
              <filter id="tasbihBeadShadow" x="-40%" y="-40%" width="180%" height="180%">
                <feDropShadow dx="0" dy="1.8" stdDeviation="1.6" floodColor="#2C1A10" floodOpacity="0.32" />
              </filter>
            </defs>

            {/* Soft decorative double-arc frame echoing the original gauge curvature */}
            <path
              d="M 14 82 Q 180 -6 346 82"
              fill="none"
              stroke="#C9A27C"
              strokeOpacity="0.32"
              strokeWidth="1"
              strokeDasharray="2 4"
            />

            {/* Braided bronze cord carrying the 25 curved beads */}
            <path
              d={`M ${P0.x} ${P0.y} Q ${P1.x} ${P1.y} ${P2.x} ${P2.y}`}
              fill="none"
              stroke="#A37449"
              strokeOpacity="0.55"
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* Warm golden cord shine up to the active bead */}
            {progressArc && (
              <path
                d={progressArc}
                fill="none"
                stroke="#4A301F"
                strokeWidth="3"
                strokeLinecap="round"
              />
            )}

            {/* Small braided tassel knots at both ends of the tasbih */}
            <circle cx={P0.x - 7} cy={P0.y + 4} r="3" fill="#7C502E" opacity="0.85" />
            <circle cx={P2.x + 7} cy={P2.y + 4} r="3" fill="#7C502E" opacity="0.85" />

            {/* 25 Sculpted Beads along the Curved Arch */}
            {beads.map((b) => {
              const dist = Math.abs(b.rank - selectedRank);
              const isActive = b.rank === selectedRank;
              const isNear = dist === 1;
              const isPassed = b.rank < selectedRank;
              const isMilestone = MILESTONE_SET.has(b.rank);
              const radius = isActive
                ? 10.5
                : isNear
                  ? 7.2
                  : isMilestone
                    ? 6.4
                    : 4.5;

              return (
                <g
                  key={b.rank}
                  className={cn(!isDragging && !reduceMotion && "transition-all duration-200 ease-out")}
                  style={{ cursor: "pointer" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedRank(b.rank);
                  }}
                >
                  {/* Soft halo ring behind active bead */}
                  {isActive && (
                    <circle
                      cx={b.x}
                      cy={b.y}
                      r={14.5}
                      fill="#C99B63"
                      fillOpacity="0.26"
                      stroke="#9E6E46"
                      strokeWidth="1"
                      strokeOpacity="0.55"
                    />
                  )}

                  {/* Sculpted 3D Tasbih Bead */}
                  <circle
                    cx={b.x}
                    cy={b.y}
                    r={radius}
                    fill={
                      isActive
                        ? "url(#tasbihBeadActive)"
                        : isPassed || isNear
                          ? "url(#tasbihBeadPassed)"
                          : "url(#tasbihBeadIdle)"
                    }
                    stroke={isActive ? "#F4D3A3" : isPassed ? "#4A301F" : "#8A623F"}
                    strokeWidth={isActive ? 1.5 : 0.9}
                    filter="url(#tasbihBeadShadow)"
                  />

                  {/* Crisp specular dot on larger beads */}
                  {(isActive || isNear || isMilestone) && (
                    <circle
                      cx={b.x - radius * 0.3}
                      cy={b.y - radius * 0.3}
                      r={Math.max(1.1, radius * 0.2)}
                      fill="#FFF8EB"
                      fillOpacity={isActive ? 0.88 : 0.6}
                    />
                  )}

                  {/* Milestone rank label tucked cleanly beneath the arc */}
                  {isMilestone && (
                    <g
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRank(b.rank);
                      }}
                    >
                      <text
                        x={b.labelX}
                        y={b.labelY + 3.5}
                        textAnchor="middle"
                        className="font-mono text-[9.5px] font-extrabold tabular-nums"
                        fill={isActive ? "#3B2518" : "#755B4A"}
                      >
                        {formatRankNum(b.rank)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Minimal inline counter & gentle left/right steppers tucked under the arch */}
        <div className="mt-1 flex items-center justify-center gap-2.5">
          <button
            type="button"
            aria-label="السابق"
            onClick={() => setSelectedRank((r) => clampRank(r - 1))}
            disabled={selectedRank <= 1}
            className="grid size-7 place-items-center rounded-full border border-[#9E6E46]/45 bg-[#FAF6EE] text-[#3B2518] shadow-xs transition hover:bg-white active:scale-90 disabled:opacity-35"
          >
            <ChevronRight className="size-3.5" strokeWidth={2.4} />
          </button>

          <span
            dir="ltr"
            className="inline-flex min-w-[78px] items-center justify-center gap-1 rounded-full border border-[#9E6E46]/45 bg-[#3B2518] px-3 py-0.5 font-mono text-[10.5px] font-extrabold tabular-nums text-[#F4D3A3] shadow-sm"
          >
            #{formatRankNum(selectedRank)} / {MAX_RANK}
          </span>

          {activeEntry && (
            <span className="max-w-[120px] truncate text-[11px] font-bold text-[#3B2518]">
              {activeEntry.displayName}
            </span>
          )}

          <button
            type="button"
            aria-label="التالي"
            onClick={() => setSelectedRank((r) => clampRank(r + 1))}
            disabled={selectedRank >= MAX_RANK}
            className="grid size-7 place-items-center rounded-full border border-[#9E6E46]/45 bg-[#FAF6EE] text-[#3B2518] shadow-xs transition hover:bg-white active:scale-90 disabled:opacity-35"
          >
            <ChevronLeft className="size-3.5" strokeWidth={2.4} />
          </button>
        </div>
      </div>
    </section>
  );
}
