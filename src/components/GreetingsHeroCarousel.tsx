import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Flame, MessageCircleMore, RefreshCw, Star } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useDailyCheckIn } from "../lib/dailyCheckIn";
import { oxfordLevelsQuery, useOxfordProgress } from "../lib/oxfordData";
import { usePrefs } from "../lib/prefs";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";
import { DailyCheckInModal } from "./DailyCheckInModal";
import { WaveCatActor } from "./WaveCatActor";

const BRANCH_ITEMS = [
  {
    id: "words",
    to: "/words",
    label: "القاموس",
    Icon: BookOpen,
    iconHoverClass: "group-hover:scale-110 group-hover:-rotate-6",
  },
  {
    id: "sentences",
    to: "/sentences",
    label: "الجمل",
    Icon: MessageCircleMore,
    iconHoverClass: "group-hover:scale-110",
  },
  {
    id: "review",
    to: "/review",
    label: "المراجعة",
    Icon: RefreshCw,
    iconHoverClass: "group-hover:rotate-180",
  },
] as const;

// Coordinate space matches the SVG golden ribbon canvas inside the card.
const WAVE_VB_W = 420;
const WAVE_VB_H = 260;

// Upper silky ribbon guide curve: sweeps from top-left near the check-in badge down across mid-left
const UPPER_WAVE_D =
  "M 72 14 C 98 66, 84 118, 132 114 C 170 110, 184 68, 228 74 C 282 82, 326 128, 396 124";

// Lower silky ribbon guide curve: graceful swirling ribbon arc on the lower-left margin
const LOWER_WAVE_D =
  "M 8 214 C 58 176, 114 222, 162 204 C 194 190, 212 162, 248 172";

interface GreetingsHeroCarouselProps {
  /** Destination for the real clickable "ابدأ الدرس الآن" button */
  lessonHref?: string;
  /** Optional click callback triggered alongside lesson navigation */
  onStartLesson?: () => void;
  /** Respect user prefers-reduced-motion */
  reduceMotion?: boolean;
  /** Overlapping Daily Check-In streak badge on top-left corner */
  showDailyCheckIn?: boolean;
  /** Extra wrapper classes */
  className?: string;
}

/**
 * Oxford Path Hero Card matching the exact warm cream & golden-wave reference design,
 * with our living 3D spherical `<MascotBall />` playing through 12+ smart-randomized
 * behaviors and responsive touch/click combos along the SVG ribbon curves.
 */
export function GreetingsHeroCarousel({
  lessonHref = "/oxford-path",
  onStartLesson,
  reduceMotion = false,
  showDailyCheckIn = false,
  className,
}: GreetingsHeroCarouselProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const navigate = useNavigate();
  const [hoveredBranch, setHoveredBranch] = useState<string | null>(null);
  const [checkInOpen, setCheckInOpen] = useState(false);

  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";

  const checkIn = useDailyCheckIn();
  const displayStreak = checkIn.claimedToday
    ? checkIn.effectiveStreak
    : Math.max(1, checkIn.nextClaimDay);

  const oxford = useOxfordProgress(lang);
  const oxfordMeta = useQuery(oxfordLevelsQuery());
  const totalStages = oxfordMeta.data?.totalUnits || 1000;
  const currentStage = Math.min(totalStages, Math.max(0, oxford.completedUnitCount));

  // Shared SVG wave curve refs for both Ramo (navy) and Ran (white)
  const stageRef = useRef<HTMLDivElement | null>(null);
  const upperPathRef = useRef<SVGPathElement | null>(null);
  const lowerPathRef = useRef<SVGPathElement | null>(null);

  const handleCardClick = () => {
    onStartLesson?.();
    navigate(lessonHref);
  };

  const cycleSlot = ((displayStreak - 1) % 7) + 1;
  const rRing = 28.5;
  const circumference = 2 * Math.PI * rRing;
  const segGap = 3.2;
  const segLen = circumference / 7 - segGap;

  return (
    <div className={cn("relative mx-auto w-full pt-2", className)}>
      {/* Main Card with Double Thin Soft Gold / Beige Rounded Border (EXACT design preserved) */}
      <div
        role="link"
        tabIndex={0}
        onClick={handleCardClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleCardClick();
          }
        }}
        onMouseEnter={() => prefetchRoute(lessonHref)}
        onTouchStart={() => prefetchRoute(lessonHref)}
        style={
          showDailyCheckIn
            ? {
                WebkitMaskImage:
                  "radial-gradient(circle 42px at 26px 26px, transparent 0, transparent 41px, #000 42px)",
                maskImage:
                  "radial-gradient(circle 42px at 26px 26px, transparent 0, transparent 41px, #000 42px)",
              }
            : undefined
        }
        className="glass-panel group relative cursor-pointer overflow-hidden rounded-3xl border-[1.5px] border-[#C8B69E] bg-[#FAF6F0] shadow-[0_18px_38px_-22px_rgba(62,39,35,0.28),0_2px_8px_-4px_rgba(212,163,89,0.22)] transition-shadow duration-300 hover:shadow-[0_24px_46px_-22px_rgba(62,39,35,0.34)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A359]"
      >
        {/* Inner thin gold rounded border completing the double-border frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[7px] z-20 rounded-[19px] border border-[#D4A359]/45"
        />

        {/* Living playground stage */}
        <div
          ref={stageRef}
          className="relative min-h-[214px] w-full overflow-hidden rounded-3xl px-5 py-5 sm:min-h-[246px] sm:px-7 sm:py-6"
        >
          {/* Ultra-Smooth Silky Translucent Layered Golden-Cream Ribbon Waves SVG */}
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${WAVE_VB_W} ${WAVE_VB_H}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 size-full"
          >
            <defs>
              {/* Soft feathered glow for silky ribbon depth */}
              <filter id={`${uid}-silk-blur`} x="-15%" y="-15%" width="130%" height="130%">
                <feGaussianBlur stdDeviation="3.4" />
              </filter>
              <filter id={`${uid}-silk-soft`} x="-10%" y="-10%" width="120%" height="120%">
                <feGaussianBlur stdDeviation="1.35" />
              </filter>

              {/* Soft right-side opacity fade so Arabic text & CTA stay razor-sharp */}
              <linearGradient id={`${uid}-fade-mask-grad`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="56%" stopColor="#FFFFFF" stopOpacity="0.96" />
                <stop offset="78%" stopColor="#FFFFFF" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
              </linearGradient>
              <mask id={`${uid}-right-fade`}>
                <rect x="0" y="0" width={WAVE_VB_W} height={WAVE_VB_H} fill={`url(#${uid}-fade-mask-grad)`} />
              </mask>

              {/* Translucent champagne-to-gold brushed silk gradients */}
              <linearGradient id={`${uid}-ribbon-wash`} x1="0%" y1="0%" x2="100%" y2="35%">
                <stop offset="0%" stopColor="#D4A359" stopOpacity="0.28" />
                <stop offset="32%" stopColor="#E6C58D" stopOpacity="0.36" />
                <stop offset="68%" stopColor="#F5E6C8" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#FAF6F0" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${uid}-ribbon-body`} x1="0%" y1="0%" x2="100%" y2="20%">
                <stop offset="0%" stopColor="#C9964B" stopOpacity="0.34" />
                <stop offset="28%" stopColor="#E5C58A" stopOpacity="0.44" />
                <stop offset="55%" stopColor="#F8ECDA" stopOpacity="0.52" />
                <stop offset="82%" stopColor="#D4A359" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#FAF6F0" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${uid}-strand-gold`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#C58E3F" stopOpacity="0.52" />
                <stop offset="38%" stopColor="#E2BC76" stopOpacity="0.62" />
                <stop offset="72%" stopColor="#F5E6C8" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#D4A359" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${uid}-strand-pearl`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FFFDF8" stopOpacity="0.88" />
                <stop offset="48%" stopColor="#F8E9CE" stopOpacity="0.64" />
                <stop offset="100%" stopColor="#FAF6F0" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${uid}-lower-body`} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#CFA056" stopOpacity="0.38" />
                <stop offset="45%" stopColor="#EAD2A4" stopOpacity="0.46" />
                <stop offset="84%" stopColor="#F5E6C8" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#FAF6F0" stopOpacity="0" />
              </linearGradient>
              <radialGradient id={`${uid}-glow-dot`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFFDF6" stopOpacity="0.95" />
                <stop offset="40%" stopColor="#E7C178" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#D4A359" stopOpacity="0" />
              </radialGradient>
            </defs>

            <g mask={`url(#${uid}-right-fade)`}>
              {/* --- Upper sweeping silky ribbon (feathered wide wash) --- */}
              <path
                d="M 52 -6 C 84 62, 68 126, 130 120 C 174 116, 186 56, 238 66 C 304 78, 344 134, 418 126 L 418 152 C 338 156, 294 98, 232 92 C 192 88, 178 134, 126 136 C 58 138, 66 64, 40 -6 Z"
                fill={`url(#${uid}-ribbon-wash)`}
                filter={`url(#${uid}-silk-blur)`}
              />

              {/* Tapered sculpted upper translucent silk ribbon body */}
              <path
                d="M 60 0 C 90 64, 76 122, 132 117 C 172 113, 186 64, 234 72 C 292 82, 338 132, 408 126 C 334 140, 286 94, 230 85 C 190 79, 176 126, 130 128 C 68 130, 74 62, 48 0 Z"
                fill={`url(#${uid}-ribbon-body)`}
                filter={`url(#${uid}-silk-soft)`}
              />

              {/* Secondary crossing upper sheen ribbon */}
              <path
                d="M 96 -2 C 114 48, 108 106, 146 108 C 180 110, 198 70, 250 78 C 302 86, 354 128, 414 118 C 350 132, 296 94, 246 86 C 198 78, 182 118, 142 115 C 98 112, 100 50, 84 -2 Z"
                fill={`url(#${uid}-strand-pearl)`}
                opacity="0.65"
                filter={`url(#${uid}-silk-soft)`}
              />

              {/* Invisible exact SVG guide curve for Ramo's getPointAtLength() */}
              <path ref={upperPathRef} d={UPPER_WAVE_D} fill="none" stroke="none" />

              {/* Multi-strand hair-thin brushed gold silk filaments (Upper) */}
              <g fill="none" strokeLinecap="round">
                <path d="M 58 2 C 88 64, 76 120, 132 115 C 170 111, 186 64, 234 71 C 292 80, 338 128, 408 122" stroke={`url(#${uid}-strand-gold)`} strokeWidth="1.45" />
                <path d="M 66 4 C 94 64, 82 116, 134 112 C 172 109, 188 67, 234 74 C 290 83, 334 126, 402 121" stroke={`url(#${uid}-strand-pearl)`} strokeWidth="1.15" />
                <path d="M 74 8 C 100 66, 88 112, 136 109 C 174 106, 190 71, 235 78 C 288 86, 330 124, 396 120" stroke={`url(#${uid}-strand-gold)`} strokeWidth="0.9" />
                <path d="M 80 10 C 105 68, 94 110, 138 106 C 175 103, 192 75, 236 81 C 286 89, 326 123, 390 120" stroke={`url(#${uid}-strand-gold)`} strokeWidth="0.65" opacity="0.72" />
                <path d="M 52 10 C 82 70, 70 126, 130 122 C 170 118, 184 60, 234 68 C 294 78, 342 132, 412 128" stroke={`url(#${uid}-strand-pearl)`} strokeWidth="0.85" opacity="0.78" />
                <path d="M 88 2 C 110 56, 102 106, 144 104 C 180 102, 196 64, 244 74 C 294 84, 346 126, 410 118" stroke={`url(#${uid}-strand-gold)`} strokeWidth="0.7" opacity="0.62" />
                <path d="M 46 20 C 76 74, 66 132, 128 128 C 172 124, 184 74, 234 80 C 292 88, 336 138, 404 134" stroke={`url(#${uid}-strand-gold)`} strokeWidth="0.6" opacity="0.52" />
              </g>

              {/* --- Lower swirling silky ribbon loop (left margin) --- */}
              <path
                d="M -12 232 C 44 176, 114 236, 174 208 C 216 188, 224 146, 178 142 C 142 139, 122 158, 118 176 C 128 156, 152 146, 180 150 C 212 155, 206 186, 168 202 C 114 224, 52 164, -12 212 Z"
                fill={`url(#${uid}-lower-body)`}
                filter={`url(#${uid}-silk-soft)`}
              />
              <path
                d="M -8 242 C 52 184, 122 244, 182 212 C 224 190, 236 154, 198 142 C 224 158, 212 188, 174 206 C 120 232, 54 174, -8 226 Z"
                fill={`url(#${uid}-ribbon-wash)`}
                filter={`url(#${uid}-silk-blur)`}
              />

              {/* Invisible exact SVG guide curve for lower wave */}
              <path ref={lowerPathRef} d={LOWER_WAVE_D} fill="none" stroke="none" />

              {/* Multi-strand hair-thin brushed gold silk filaments (Lower) */}
              <g fill="none" strokeLinecap="round">
                <path d="M -6 220 C 50 174, 114 224, 168 202 C 204 186, 210 156, 178 148 C 148 141, 126 156, 120 172" stroke={`url(#${uid}-strand-gold)`} strokeWidth="1.4" />
                <path d="M -4 225 C 52 178, 116 229, 170 206 C 208 189, 214 156, 182 147 C 152 138, 130 154, 122 170" stroke={`url(#${uid}-strand-pearl)`} strokeWidth="1.1" />
                <path d="M -6 213 C 48 168, 110 218, 164 197 C 198 182, 206 158, 176 152 C 148 146, 132 160, 126 174" stroke={`url(#${uid}-strand-gold)`} strokeWidth="0.85" opacity="0.72" />
                <path d="M -2 232 C 56 184, 122 234, 176 210 C 216 192, 224 156, 188 144" stroke={`url(#${uid}-strand-gold)`} strokeWidth="0.7" opacity="0.58" />
                <path d="M 6 208 C 58 176, 114 216, 162 198 C 192 186, 208 164, 242 172" stroke={`url(#${uid}-strand-pearl)`} strokeWidth="0.8" opacity="0.65" />
              </g>

              {/* Soft ambient ribbon shimmer stardust dots */}
              <circle cx="178" cy="54" r="6" fill={`url(#${uid}-glow-dot)`} opacity="0.7" />
              <circle cx="132" cy="118" r="7" fill={`url(#${uid}-glow-dot)`} opacity="0.55" />
              <circle cx="196" cy="196" r="6" fill={`url(#${uid}-glow-dot)`} opacity="0.6" />
              <circle cx="192" cy="52" r="1.2" fill="#C9964B" fillOpacity="0.62" />
              <circle cx="212" cy="46" r="0.9" fill="#D4A359" fillOpacity="0.5" />
              <circle cx="154" cy="136" r="1.15" fill="#C9964B" fillOpacity="0.52" />
              <circle cx="114" cy="160" r="1" fill="#D4A359" fillOpacity="0.48" />
              <circle cx="96" cy="144" r="0.85" fill="#C9964B" fillOpacity="0.42" />
              <circle cx="218" cy="166" r="1.1" fill="#D4A359" fillOpacity="0.48" />
              <circle cx="62" cy="176" r="1" fill="#C9964B" fillOpacity="0.42" />
              <path d="M 164 62 L 165.1 65.1 L 168.2 66.2 L 165.1 67.3 L 164 70.4 L 162.9 67.3 L 159.8 66.2 L 162.9 65.1 Z" fill="#D4A359" fillOpacity="0.58" />
              <path d="M 108 188 L 108.9 191 L 111.9 191.9 L 108.9 192.8 L 108 195.8 L 107.1 192.8 L 104.1 191.9 L 107.1 191 Z" fill="#D4A359" fillOpacity="0.52" />
            </g>

          </svg>

          {/* Dark navy spherical cat — رامو (Ramo) */}
          <WaveCatActor
            variant="navy"
            label="رامو — اضغط للعب أو انقر مرتين لحركة خاصة"
            stageRef={stageRef}
            upperPathRef={upperPathRef}
            lowerPathRef={lowerPathRef}
            vbW={WAVE_VB_W}
            vbH={WAVE_VB_H}
            initialWave="upper"
            initialBehavior="roll_wave"
            initialU={0.08}
            preferWave="upper"
            zIndex={21}
            reduceMotion={reduceMotion}
          />

          {/* Identical white spherical cat — رآن (Ran) */}
          <WaveCatActor
            variant="white"
            label="رآن — اضغط للعب أو انقر مرتين لحركة خاصة"
            stageRef={stageRef}
            upperPathRef={upperPathRef}
            lowerPathRef={lowerPathRef}
            vbW={WAVE_VB_W}
            vbH={WAVE_VB_H}
            initialWave="lower"
            initialBehavior="hop_series"
            initialU={0.22}
            preferWave="lower"
            zIndex={22}
            reduceMotion={reduceMotion}
          />

          {/* Right-aligned Arabic RTL Content (EXACT design preserved) */}
          <div
            dir="rtl"
            className="pointer-events-none relative z-30 flex h-full min-h-[174px] flex-col items-start justify-center sm:min-h-[198px]"
          >
            <div
              data-mascot-safe-zone="true"
              className="flex max-w-[62%] flex-col items-start text-right sm:max-w-[58%]"
            >
              <span className="glass-pill inline-flex items-center gap-1.5 rounded-full border border-[#C8B69E]/85 bg-[#EFE5D8] px-3 py-1 text-[11px] font-bold text-[#3E2723] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] dark:text-[#FFF6E5] sm:px-3.5 sm:text-[12px]">
                <Star className="size-3.5 fill-[#D4A359] text-[#D4A359]" />
                <span>مسار أوكسفورد</span>
              </span>

              <h2 className="mt-2.5 font-display text-[32px] font-black leading-[1.06] tracking-tight text-[#3E2723] dark:text-[#FFF6E5] dark:drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] sm:mt-3 sm:text-[40px]">
                <span className="block">مسار</span>
                <span className="block">أوكسفورد</span>
              </h2>

              <p className="mt-2 text-[13px] font-bold text-[#5E4639] tabular-nums dark:text-[#E8D8C2] sm:text-[14.5px]">
                المرحلة {currentStage.toLocaleString("en-US")} من{" "}
                {totalStages.toLocaleString("en-US")}
              </p>

              <Link
                to={lessonHref}
                onClick={(e) => {
                  e.stopPropagation();
                  onStartLesson?.();
                }}
                onMouseEnter={() => prefetchRoute(lessonHref)}
                onTouchStart={() => prefetchRoute(lessonHref)}
                className="glass-dark-btn pointer-events-auto group/cta mt-3.5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#3E2723] px-5 py-2.5 text-[13px] font-extrabold text-white shadow-[0_12px_22px_-12px_rgba(62,39,35,0.68),inset_0_1px_0_rgba(255,255,255,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2F1D19] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A359] sm:mt-4 sm:min-h-[48px] sm:px-7 sm:text-[14.5px]"
              >
                <span className="whitespace-nowrap">ابدأ الدرس الآن</span>
                <ArrowLeft
                  className="size-4 shrink-0 transition-transform duration-200 group-hover/cta:-translate-x-1"
                  strokeWidth={2.5}
                />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Overlapping circular "التسجيل اليومي" Daily Check-In streak badge on top-left corner */}
      {showDailyCheckIn && (
        <>
          <svg
            aria-hidden="true"
            width="80"
            height="80"
            viewBox="0 0 80 80"
            className="pointer-events-none absolute left-0 top-2 z-20"
          >
            <path
              d="M 60.6 0.9 A 43 43 0 0 1 0.9 60.6"
              fill="none"
              stroke="#C8B69E"
              strokeOpacity="0.72"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <path
              d="M 68.5 7.5 A 49.5 49.5 0 0 1 7.5 68.5"
              fill="none"
              stroke="#D4A359"
              strokeOpacity="0.34"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
            <circle cx="60.6" cy="2.2" r="2.2" fill="#9E6E46" fillOpacity="0.75" />
            <circle cx="2.2" cy="60.6" r="2.2" fill="#9E6E46" fillOpacity="0.75" />
          </svg>

          <button
            type="button"
            onClick={() => setCheckInOpen(true)}
            aria-label={
              isAr
                ? `التسجيل اليومي · اليوم ${displayStreak}`
                : `Daily Check-In · Day ${displayStreak}`
            }
            className={cn(
              "glass-checkin-badge absolute -left-[6px] top-[2px] z-30 grid size-[68px] place-items-center rounded-full p-[3px] text-center transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A359]",
              checkIn.claimedToday
                ? "bg-gradient-to-br from-[#C9A882] via-[#9E6E46]/70 to-[#6B462B]/80 shadow-[0_10px_22px_-10px_rgba(59,37,24,0.48),inset_0_1px_1px_rgba(255,255,255,0.45)]"
                : "bg-gradient-to-br from-[#E9C98E] via-[#B77E3C] to-[#5D381C] shadow-[0_14px_26px_-10px_rgba(59,37,24,0.58),0_0_0_2.5px_rgba(250,246,240,0.92),0_0_0_4px_rgba(212,163,89,0.3)]",
            )}
          >
            <span
              className={cn(
                "glass-checkin-inner relative z-10 flex size-full flex-col items-center justify-center rounded-full border border-[#3E2723]/30",
                checkIn.claimedToday
                  ? "bg-[radial-gradient(circle_at_35%_28%,#FFFDF7_0%,#F6ECDA_68%,#E8D6BA_100%)]"
                  : "bg-[radial-gradient(circle_at_35%_26%,#FFFBF0_0%,#F6E3BE_66%,#E7C896_100%)]",
                "shadow-[inset_0_2px_4px_rgba(255,255,255,0.65),inset_0_-3px_6px_rgba(93,56,28,0.14)]",
              )}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 64 64"
                className="pointer-events-none absolute inset-0 size-full -rotate-90"
              >
                {Array.from({ length: 7 }).map((_, idx) => {
                  const isFilled = checkIn.claimedToday
                    ? idx < cycleSlot
                    : idx < cycleSlot - 1;
                  const isCurrent = !checkIn.claimedToday && idx === cycleSlot - 1;
                  return (
                    <circle
                      key={idx}
                      cx="32"
                      cy="32"
                      r={rRing}
                      fill="none"
                      stroke={isFilled ? "#3E2723" : isCurrent ? "#C05A1C" : "#D4A359"}
                      strokeOpacity={isFilled ? 0.72 : isCurrent ? 0.92 : 0.28}
                      strokeWidth={isCurrent ? 2.2 : 1.75}
                      strokeLinecap="round"
                      strokeDasharray={`${segLen} ${circumference - segLen}`}
                      strokeDashoffset={-idx * (circumference / 7)}
                    />
                  );
                })}
              </svg>

              {!checkIn.claimedToday && (
                <span
                  aria-hidden="true"
                  className="absolute right-[5px] top-[5px] z-20 size-2.5 animate-pulse rounded-full bg-[#C85319] ring-2 ring-[#FFFBF0]"
                />
              )}

              <Flame
                className={cn(
                  "relative z-10 size-3.5 shrink-0",
                  checkIn.claimedToday
                    ? "text-[#9E6E46] dark:text-[#F5C978]"
                    : "text-[#C05A1C] dark:text-[#FF9E5D]",
                )}
                strokeWidth={2.3}
              />
              <span className="relative z-10 mt-[1px] font-display text-[15px] font-black leading-none tabular-nums text-[#3E2723] dark:text-[#FFF6E5]">
                {displayStreak}
              </span>
              <span className="relative z-10 mt-[2px] whitespace-nowrap text-[6.8px] font-extrabold leading-none tracking-tight text-[#5E3B22] dark:text-[#F0DFC2]">
                {isAr ? "التسجيل اليومي" : "Daily"}
              </span>
            </span>
          </button>
        </>
      )}

      {/* Preserved 3 bottom branch links (القاموس / الجمل / المراجعة) */}
      <div className="relative z-20 px-1.5 sm:px-3">
        <div className="relative h-[28px] w-full sm:h-[34px]">
          <svg
            aria-hidden="true"
            viewBox="0 0 360 36"
            preserveAspectRatio="none"
            className="pointer-events-none block h-full w-full"
          >
            <path
              d="M 180 0 L 180 35"
              fill="none"
              stroke="#3E2723"
              strokeOpacity="0.6"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M 180 2 C 180 17, 200 17, 245 17 L 280 17 C 296 17, 300 22, 300 35"
              fill="none"
              stroke="#3E2723"
              strokeOpacity="0.6"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M 180 2 C 180 17, 160 17, 115 17 L 80 17 C 64 17, 60 22, 60 35"
              fill="none"
              stroke="#3E2723"
              strokeOpacity="0.6"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="180" cy="2.5" r="2.6" fill="#D4A359" />
            <circle cx="180" cy="17" r="2.4" fill="#D4A359" />
            <circle cx="60" cy="33.5" r="2.5" fill={hoveredBranch === "review" ? "#3E2723" : "#D4A359"} />
            <circle cx="180" cy="33.5" r="2.5" fill={hoveredBranch === "sentences" ? "#3E2723" : "#D4A359"} />
            <circle cx="300" cy="33.5" r="2.5" fill={hoveredBranch === "words" ? "#3E2723" : "#D4A359"} />
          </svg>
        </div>

        <div dir="rtl" className="grid grid-cols-3 gap-1.5 sm:gap-3">
          {BRANCH_ITEMS.map(({ id, to, label, Icon, iconHoverClass }) => {
            const isHovered = hoveredBranch === id;
            return (
              <Link
                key={id}
                to={to}
                onMouseEnter={() => {
                  setHoveredBranch(id);
                  prefetchRoute(to);
                }}
                onMouseLeave={() => setHoveredBranch(null)}
                onTouchStart={() => prefetchRoute(to)}
                className={cn(
                  "glass-branch-btn group relative flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-[16px] sm:min-h-[56px] sm:flex-row sm:gap-1.5",
                  "border-[1.5px] bg-[#FAF6F0] px-1.5 py-2 text-[#3E2723] sm:px-3",
                  isHovered ? "border-[#D4A359]" : "border-[#C8B69E]",
                  "shadow-[0_6px_16px_-10px_rgba(62,39,35,0.28),inset_0_0_0_1px_rgba(212,163,89,0.18)]",
                  "transition-all duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#FFFDF9] active:scale-[0.97]",
                )}
              >
                <Icon
                  className={cn(
                    "size-3.5 shrink-0 text-[#B8843B] transition-transform duration-200 sm:size-4",
                    iconHoverClass,
                  )}
                  strokeWidth={2.1}
                />
                <span className="whitespace-nowrap font-display text-[11.5px] font-extrabold leading-tight text-[#3E2723] sm:text-[13.5px]">
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {showDailyCheckIn && (
        <DailyCheckInModal open={checkInOpen} onClose={() => setCheckInOpen(false)} />
      )}
    </div>
  );
}
