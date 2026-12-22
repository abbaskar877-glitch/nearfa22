import { useEffect, useState } from "react";
import { ArrowLeft, Headphones, Trophy, UserRound } from "lucide-react";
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

const PODIUM_SLOTS = [
  { rank: 1, num: "01", label: "الأول", dark: true },
  { rank: 2, num: "02", label: "الثاني", dark: false },
  { rank: 3, num: "03", label: "الثالث", dark: false },
] as const;

const GAUGE_LABELS = [
  { val: "01", x: 54, y: 120 },
  { val: "05", x: 112, y: 80 },
  { val: "10", x: 178, y: 58 },
  { val: "15", x: 262, y: 58 },
  { val: "20", x: 328, y: 80 },
  { val: "25", x: 386, y: 120 },
] as const;

/**
 * Matches the user's exact "المتصدرون" preview card design:
 * - Warm cream bronze-bordered frame
 * - Trophy header + "عرض الكل ←" outlined pill
 * - 3 angled parallelogram podium cards (01 dark espresso, 02 & 03 cream)
 * - Semicircular bronze gauge dial with live needle position based on top entries
 */
export function LeaderboardGaugeCard({
  className,
  reduceMotion = false,
}: LeaderboardGaugeCardProps) {
  const [topEntries, setTopEntries] = useState<LeaderboardEntry[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    const unsubscribe = subscribeTodayTop300((res) => {
      setTopEntries(res.entries.slice(0, 3));
      setTotalCount(res.entries.length);
    });
    return () => unsubscribe();
  }, []);

  // Real progress needle sweeps smoothly from left (-58deg) to right (+58deg) based on daily leaderboard activity
  const clampedCount = Math.max(0, Math.min(25, totalCount > 0 ? totalCount : 13));
  const needleAngle = -58 + (clampedCount / 25) * 116;

  return (
    <section
      aria-label="المتصدرون"
      className={cn(
        "relative overflow-hidden rounded-[26px] border border-[#9E6E46]/70 bg-[#F7F1E3] p-4 shadow-[0_14px_30px_-20px_rgba(59,37,24,0.28)] sm:p-5",
        className,
      )}
    >
      {/* Header Row: Right = Trophy + Title | Left = Outlined "عرض الكل ←" */}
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

      {/* 3 Skewed Parallelogram Podium Cards (01 Dark Espresso, 02 & 03 Cream) */}
      <div className="mt-4 grid grid-cols-3 gap-2 px-1 sm:gap-3 sm:px-2">
        {PODIUM_SLOTS.map((slot) => {
          const entry = topEntries[slot.rank - 1];
          return (
            <Link
              key={slot.rank}
              to="/top-300"
              onMouseEnter={() => prefetchRoute("/top-300")}
              className={cn(
                "group relative flex min-h-[96px] -skew-x-[10deg] flex-col justify-between overflow-hidden rounded-[12px] border px-2.5 py-2.5 transition duration-200 hover:-translate-y-0.5 active:scale-[0.98] sm:min-h-[104px] sm:px-3.5 sm:py-3",
                slot.dark
                  ? "border-[#9E6E46]/80 bg-gradient-to-br from-[#4A301F] to-[#2C1A10] text-[#FAF6EE] shadow-[0_10px_20px_-10px_rgba(59,37,24,0.65)]"
                  : "border-[#4A3222]/75 bg-[#FAF6EE] text-[#3B2518] hover:border-[#9E6E46]",
              )}
            >
              {/* Un-skew inner content so text & avatars remain razor-sharp */}
              <div className="flex h-full skew-x-[10deg] flex-col items-center justify-between gap-1.5 sm:flex-row sm:gap-2">
                {/* Rank Badge (Top-Start / Right in RTL) */}
                <div className="flex w-full items-center justify-between sm:w-auto sm:flex-col sm:items-start sm:self-start">
                  <span
                    dir="ltr"
                    className={cn(
                      "inline-flex items-center justify-center rounded-[7px] border px-1.5 py-0.5 font-mono text-[10px] font-extrabold tabular-nums sm:text-[11px]",
                      slot.dark
                        ? "border-[#C99B63]/75 bg-[#3B2518]/60 text-[#F4D3A3]"
                        : "border-[#9E6E46]/55 bg-[#F7F1E3] text-[#9E6E46]",
                    )}
                  >
                    {slot.num}
                  </span>
                </div>

                {/* Circular Avatar Silhouette or Real UserAvatar */}
                <div
                  className={cn(
                    "grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border-2 sm:size-12",
                    slot.dark
                      ? "border-[#FAF6EE]/90 bg-[#3B2518] text-[#FAF6EE]"
                      : "border-[#3B2518]/85 bg-[#F7F1E3] text-[#3B2518]",
                  )}
                >
                  {entry?.avatarUrl ? (
                    <UserAvatar
                      src={entry.avatarUrl}
                      name={entry.displayName}
                      className="size-full"
                    />
                  ) : slot.dark ? (
                    <Headphones className="size-5 sm:size-6" strokeWidth={2} />
                  ) : (
                    <UserRound className="size-5 sm:size-6" strokeWidth={2} />
                  )}
                </div>

                {/* Label & Optional Real Hours */}
                <div className="min-w-0 text-center sm:flex-1 sm:text-start">
                  <p
                    className={cn(
                      "truncate font-display text-[12px] font-extrabold leading-tight sm:text-[14px]",
                      slot.dark ? "text-[#FAF6EE]" : "text-[#3B2518]",
                    )}
                  >
                    {entry ? entry.displayName : slot.label}
                  </p>
                  {entry && (
                    <p
                      className={cn(
                        "mt-0.5 truncate font-mono text-[9px] font-semibold tabular-nums sm:text-[10px]",
                        slot.dark ? "text-[#F4D3A3]" : "text-[#755B4A]",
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

      {/* Curved Bronze Semicircular Gauge Dial */}
      <div className="relative -mx-4 -mb-4 mt-3 sm:-mx-5 sm:-mb-5">
        <svg
          aria-hidden="true"
          viewBox="0 0 440 156"
          className="block h-auto w-full select-none"
        >
          <defs>
            <linearGradient id="lbGaugeBand" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E6D2B5" stopOpacity="0.25" />
              <stop offset="50%" stopColor="#C9A27C" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#E6D2B5" stopOpacity="0.25" />
            </linearGradient>
            <linearGradient id="lbNeedleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#D7A770" />
              <stop offset="100%" stopColor="#5C3A21" />
            </linearGradient>
            <radialGradient id="lbKnobGrad" cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="70%" stopColor="#F0E3CC" />
              <stop offset="100%" stopColor="#CBB08E" />
            </radialGradient>
          </defs>

          {/* Soft curved recessed track */}
          <path
            d="M 16 140 Q 220 10 424 140"
            fill="none"
            stroke="url(#lbGaugeBand)"
            strokeWidth="20"
            strokeLinecap="round"
          />
          {/* Crisp top bronze arc */}
          <path
            d="M 14 118 Q 220 -10 426 118"
            fill="none"
            stroke="#C99E72"
            strokeOpacity="0.55"
            strokeWidth="1.8"
          />
          {/* Main scale arc */}
          <path
            d="M 24 134 Q 220 16 416 134"
            fill="none"
            stroke="#9E6E46"
            strokeOpacity="0.72"
            strokeWidth="2"
          />

          {/* Fine calibration ticks along the arc */}
          {Array.from({ length: 41 }).map((_, idx) => {
            const t = idx / 40;
            const x = (1 - t) * (1 - t) * 44 + 2 * (1 - t) * t * 220 + t * t * 396;
            const y = (1 - t) * (1 - t) * 124 + 2 * (1 - t) * t * 22 + t * t * 124;
            const isMajor = idx % 8 === 0;
            return (
              <line
                key={idx}
                x1={x}
                y1={y + 4}
                x2={x}
                y2={y + (isMajor ? 14 : 10)}
                stroke="#9E6E46"
                strokeOpacity={isMajor ? 0.75 : 0.45}
                strokeWidth={isMajor ? 1.4 : 1}
              />
            );
          })}

          {/* Numbered scale pills: 01, 05, 10, 15, 20, 25 */}
          {GAUGE_LABELS.map((item) => (
            <g key={item.val} transform={`translate(${item.x}, ${item.y})`}>
              <circle
                cx="0"
                cy="0"
                r="13"
                fill="#FAF6EE"
                stroke="#C9A27C"
                strokeWidth="1.4"
              />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fill="#5C3E2B"
                fontSize="10"
                fontWeight="700"
                fontFamily="monospace"
              >
                {item.val}
              </text>
            </g>
          ))}

          {/* Raised Central Dial Knob Housing */}
          <circle cx="220" cy="116" r="34" fill="none" stroke="#C9A27C" strokeOpacity="0.45" strokeWidth="1.2" />
          <circle cx="220" cy="116" r="26" fill="url(#lbKnobGrad)" stroke="#C9A27C" strokeWidth="1.6" />
          <circle cx="220" cy="116" r="19" fill="#FAF6EE" stroke="#E0CAAE" strokeWidth="1" />

          {/* Animated Metallic Bronze Pointer Needle */}
          <g
            style={{
              transformBox: "view-box",
              transformOrigin: "220px 116px",
              transform: `rotate(${needleAngle}deg)`,
              transition: reduceMotion ? "none" : "transform 0.9s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <path
              d="M 215.5 116 L 220 44 L 224.5 116 Z"
              fill="url(#lbNeedleGrad)"
              stroke="#3B2518"
              strokeWidth="0.6"
              strokeLinejoin="round"
            />
          </g>

          {/* Center Pin */}
          <circle cx="220" cy="116" r="6" fill="#5C3A21" stroke="#E2B887" strokeWidth="1.4" />
        </svg>
      </div>
    </section>
  );
}
