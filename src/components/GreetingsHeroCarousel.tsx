import React, { useRef, useState } from "react";
import { ArrowLeft, BookOpen, Flame, MessageCircleMore, RefreshCw } from "lucide-react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import { Link } from "react-router-dom";
import { assetUrl } from "../lib/assetUrl";
import { useDailyCheckIn } from "../lib/dailyCheckIn";
import { usePrefs } from "../lib/prefs";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";
import { DailyCheckInModal } from "./DailyCheckInModal";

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

interface GreetingsHeroCarouselProps {
  /** Destination for the real clickable "ابدأ الدرس الآن" button */
  lessonHref?: string;
  /** Optional click callback triggered alongside lesson navigation */
  onStartLesson?: () => void;
  /** Respect user prefers-reduced-motion */
  reduceMotion?: boolean;
  /** Developer-only infinite daily check-in notch & detached circle */
  showDailyCheckIn?: boolean;
  /** Extra wrapper classes */
  className?: string;
}

/**
 * Living Interactive Greetings Hero Card:
 * - Restores the EXACT original Girl & Cat artwork pixels untouched (no redrawn SVG faces or shapes).
 * - NO image flipping or slideshow cycling — one calm, beloved living scene.
 * - Gentle, natural motion: her real original hand softly waves hello from inside the cuff,
 *   cozy breathing float & subtle sway, delicate floating musical note & warm bronze sparkles,
 *   smooth pointer 3D tilt/parallax, and a joyful little bounce when tapped.
 * - Pure crisp stationary HTML/CSS typography & CTA button on the right (RTL start),
 *   connected by softly pulsing SVG branches to القاموس / الجمل / المراجعة.
 */
export function GreetingsHeroCarousel({
  lessonHref = "/oxford-path",
  onStartLesson,
  reduceMotion = false,
  showDailyCheckIn = false,
  className,
}: GreetingsHeroCarouselProps) {
  const [hoveredBranch, setHoveredBranch] = useState<string | null>(null);
  const [waveBoost, setWaveBoost] = useState(0);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const checkIn = useDailyCheckIn();
  const displayStreak = checkIn.claimedToday
    ? checkIn.effectiveStreak
    : Math.max(1, checkIn.nextClaimDay);

  // Smooth spring-driven 3D tilt + subtle character parallax
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 200, damping: 24, mass: 0.55 });
  const smoothY = useSpring(pointerY, { stiffness: 200, damping: 24, mass: 0.55 });

  const tiltRotateY = useTransform(smoothX, [-0.5, 0.5], [-2.8, 2.8]);
  const tiltRotateX = useTransform(smoothY, [-0.5, 0.5], [2.2, -2.2]);
  const charParallaxX = useTransform(smoothX, [-0.5, 0.5], [-6, 6]);
  const charParallaxY = useTransform(smoothY, [-0.5, 0.5], [-4, 4]);
  const glowShiftX = useTransform(smoothX, [-0.5, 0.5], ["32%", "68%"]);
  const glowShiftY = useTransform(smoothY, [-0.5, 0.5], ["28%", "72%"]);
  const glowBg = useTransform(
    [glowShiftX, glowShiftY],
    ([x, y]) =>
      `radial-gradient(circle at ${x} ${y}, rgba(255,252,244,0.75) 0%, rgba(247,241,227,0) 58%)`,
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const handleCheerTap = () => {
    if (reduceMotion) return;
    setWaveBoost((prev) => prev + 1);
  };

  return (
    <div
      className={cn("relative mx-auto w-full", className)}
      onMouseLeave={handlePointerLeave}
      style={{ perspective: "1100px" }}
    >
      {/* Interactive 3D Tilt Wrapper around Main Sculpted Card */}
      <motion.div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={
          reduceMotion
            ? undefined
            : {
                rotateX: tiltRotateX,
                rotateY: tiltRotateY,
                transformStyle: "preserve-3d",
              }
        }
        className="relative mx-auto w-full"
      >
        {/* Soft Animated Outer Bronze / Caramel Shimmer Border (carved notch when dev daily check-in is active) */}
        <div
          style={
            showDailyCheckIn
              ? {
                  WebkitMaskImage:
                    "radial-gradient(circle 43px at 28px 28px, transparent 0, transparent 42px, #000 43px)",
                  maskImage:
                    "radial-gradient(circle 43px at 28px 28px, transparent 0, transparent 42px, #000 43px)",
                }
              : undefined
          }
          className={cn(
            "relative overflow-hidden rounded-[28px] bg-[#9E6E46]/30 p-[2px]",
            !showDailyCheckIn &&
              "shadow-[0_18px_40px_-24px_rgba(59,37,24,0.34),0_2px_8px_-4px_rgba(158,110,70,0.22)] transition-shadow duration-500 hover:shadow-[0_24px_48px_-22px_rgba(59,37,24,0.42)]",
          )}
        >
          {/* Continuous rotating warm bronze/gold shimmer light beam */}
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute -inset-[85%] z-0",
              !reduceMotion && "warm-shimmer-spin",
            )}
            style={{
              background:
                "conic-gradient(from 0deg, rgba(158,110,70,0.28) 0deg, rgba(158,110,70,0.28) 60deg, rgba(226,184,135,0.95) 105deg, rgba(250,246,238,1) 122deg, rgba(158,110,70,0.92) 142deg, rgba(158,110,70,0.22) 210deg, rgba(158,110,70,0.26) 275deg, rgba(212,165,116,0.85) 318deg, rgba(158,110,70,0.28) 360deg)",
            }}
          />

          {/* Pure Warm Cream HTML Card Surface (#F9F2E2 matches original illustration seamlessly) */}
          <div className="relative z-10 overflow-hidden rounded-[26px] bg-[#F9F2E2] px-4 py-4 sm:px-7 sm:py-5">
            {/* Subtle sculpted inner bronze hairline frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[7px] z-20 rounded-[20px] border border-[#9E6E46]/28"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[10px] z-20 rounded-[17px] border border-[#9E6E46]/12"
            />

            {/* Soft pointer-following ambient parchment sheen */}
            {!reduceMotion && (
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 opacity-50"
                style={{ background: glowBg }}
              />
            )}

            {/* Clean Two-Zone RTL Layout: Right = Crisp Stationary HTML Text | Left = Original Girl & Cat */}
            <div
              dir="rtl"
              className="relative z-20 grid grid-cols-[minmax(0,1.02fr)_minmax(148px,0.98fr)] items-center gap-2 sm:grid-cols-[minmax(0,1.08fr)_minmax(210px,0.92fr)] sm:gap-5"
            >
              {/* RIGHT SIDE: 100% Real, Crisp, Stationary HTML Typography & CTA */}
              <div className="keep-cream-ink flex min-w-0 flex-col items-start pe-1 py-1 text-right">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#9E6E46]/35 bg-[#EADBBE]/80 px-3 py-1 text-[10.5px] font-bold text-[#4A3222] sm:px-3.5 sm:text-[11.5px]">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-[#9E6E46]" />
                  <span>مسار التعلم</span>
                </span>

                <h2 className="mt-3 font-display text-[21px] font-black leading-[1.22] tracking-tight text-[#3B2518] sm:mt-3.5 sm:text-[28px] lg:text-[31px]">
                  التحيات والمحادثات اليومية
                </h2>

                <p className="mt-1.5 text-[12.5px] font-bold text-[#755B4A] sm:text-[14px]">
                  المرحلة 1
                </p>

                <Link
                  to={lessonHref}
                  onClick={() => onStartLesson?.()}
                  onMouseEnter={() => prefetchRoute(lessonHref)}
                  onTouchStart={() => prefetchRoute(lessonHref)}
                  className={cn(
                    "group/cta relative mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 overflow-hidden rounded-full sm:mt-5 sm:min-h-[46px]",
                    "bg-[#4A3222] px-5 py-2.5 text-[13px] font-extrabold text-[#FAF6EE] sm:px-6 sm:text-[14px]",
                    "shadow-[0_10px_22px_-10px_rgba(59,37,24,0.65),inset_0_1px_0_rgba(255,255,255,0.16)]",
                    "transition-all duration-200 ease-out",
                    "hover:-translate-y-0.5 hover:bg-[#3B2518] hover:shadow-[0_14px_26px_-10px_rgba(59,37,24,0.72)]",
                    "active:translate-y-0 active:scale-[0.97]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E6E46] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F2E2]",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover/cta:translate-x-full"
                  />
                  <span className="relative z-10 whitespace-nowrap">ابدأ الدرس الآن</span>
                  <ArrowLeft
                    className="relative z-10 size-4 shrink-0 transition-transform duration-200 group-hover/cta:-translate-x-1"
                    strokeWidth={2.4}
                  />
                </Link>
              </div>

              {/* LEFT SIDE: Exact Original Girl & Cat Artwork with Gentle Living Motion */}
              <motion.div
                style={
                  reduceMotion
                    ? undefined
                    : {
                        x: charParallaxX,
                        y: charParallaxY,
                      }
                }
                className="relative flex items-end justify-center self-end"
              >
                <button
                  type="button"
                  onClick={handleCheerTap}
                  aria-label="الفتاة والقط يلوّحان بالتحية. اضغط للتحية"
                  className="group/stage relative block w-full max-w-[196px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E6E46] sm:max-w-[260px]"
                >
                  {/* Gentle happy hop on tap */}
                  <motion.div
                    key={waveBoost}
                    initial={waveBoost > 0 && !reduceMotion ? { y: 0, scale: 1 } : false}
                    animate={
                      waveBoost > 0 && !reduceMotion
                        ? { y: [0, -9, 0, -4, 0], scale: [1, 1.045, 0.99, 1.02, 1] }
                        : undefined
                    }
                    transition={{ duration: 0.72, ease: "easeOut" }}
                    className="relative w-full"
                  >
                    {/* Continuous soft cozy breathing float & slight natural sway */}
                    <motion.div
                      animate={
                        reduceMotion
                          ? undefined
                          : {
                              y: [0, -3.5, 0],
                              scaleY: [1, 1.012, 1],
                              rotate: [-0.45, 0.45, -0.45],
                            }
                      }
                      transition={{
                        duration: 4.4,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      style={{ transformOrigin: "50% 94%" }}
                      className="relative aspect-[820/740] w-full select-none"
                    >
                      {/* Soft outer feathered mask so edges vanish seamlessly into #F9F2E2 */}
                      <div
                        className="relative size-full"
                        style={{
                          WebkitMaskImage:
                            "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 7%, black 100%)",
                          WebkitMaskComposite: "source-in",
                          maskImage:
                            "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 7%, black 100%)",
                          maskComposite: "intersect",
                        }}
                      >
                        {/* Exact original Girl & Cat artwork (only the moving hand slot is cleared cleanly) */}
                        <img
                          src={assetUrl("/assets/greetings/girl-cat-base.jpg")}
                          alt="الفتاة ترتدي السماعة وتلوّح مع القط بالتحية"
                          draggable={false}
                          className="pointer-events-none block size-full object-contain"
                        />

                        {/* Exact original waving hand gently rotating from inside her ribbed cuff */}
                        <motion.img
                          src={assetUrl("/assets/greetings/girl-wave-hand.png")}
                          alt=""
                          aria-hidden="true"
                          draggable={false}
                          animate={
                            reduceMotion
                              ? undefined
                              : { rotate: [-4.2, 4.8, -4.2] }
                          }
                          transition={{
                            duration: 2.8,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                          style={{
                            left: "76.34146%",
                            top: "34.32432%",
                            width: "21.70732%",
                            height: "26.75676%",
                            transformOrigin: "41.57% 95.96%",
                          }}
                          className="pointer-events-none absolute block max-w-none"
                        />
                      </div>

                      {/* Delicate floating musical note & warm sparkles in the empty cream air around them */}
                      {!reduceMotion && (
                        <>
                          <motion.svg
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                            className={cn(
                              "pointer-events-none absolute size-4 text-[#9E6E46] sm:size-5",
                              showDailyCheckIn
                                ? "left-[24%] top-[16%]"
                                : "left-[12%] top-[10%]",
                            )}
                            animate={{
                              y: [4, -8, -14],
                              opacity: [0, 0.85, 0],
                              rotate: [-10, 8, -4],
                            }}
                            transition={{
                              duration: 3.4,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }}
                          >
                            <path
                              d="M9 18V6l9-2v12"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
                            <circle cx="15.5" cy="16" r="2.5" fill="currentColor" />
                          </motion.svg>

                          {/* Soft twinkle near the girl's waving hand */}
                          <motion.svg
                            viewBox="0 0 20 20"
                            aria-hidden="true"
                            className="pointer-events-none absolute right-[2%] top-[24%] size-3.5 text-[#C99B63] sm:size-4"
                            animate={{
                              opacity: [0, 0.9, 0],
                              scale: [0.55, 1.12, 0.55],
                              y: [2, -4, -8],
                            }}
                            transition={{
                              duration: 2.8,
                              delay: 0.4,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }}
                          >
                            <path
                              d="M10 1l2 6.2L18 9l-6 1.8L10 17l-2-6.2L2 9l6-1.8L10 1z"
                              fill="currentColor"
                            />
                          </motion.svg>

                          {/* Tiny warm sparkle above the cat's raised paw */}
                          <motion.svg
                            viewBox="0 0 20 20"
                            aria-hidden="true"
                            className="pointer-events-none absolute left-[44%] top-[56%] size-2.5 text-[#9E6E46] sm:size-3"
                            animate={{
                              opacity: [0, 0.8, 0],
                              scale: [0.5, 1.1, 0.5],
                              y: [2, -5, -9],
                            }}
                            transition={{
                              duration: 3.1,
                              delay: 1.2,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }}
                          >
                            <path
                              d="M10 1l2 6.2L18 9l-6 1.8L10 17l-2-6.2L2 9l6-1.8L10 1z"
                              fill="currentColor"
                            />
                          </motion.svg>
                        </>
                      )}
                    </motion.div>
                  </motion.div>
                </button>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Developer-only sculpted double-rim notch frame + jeweled Daily Check-In medallion */}
        {showDailyCheckIn && (() => {
          const cycleSlot = ((displayStreak - 1) % 7) + 1;
          const rRing = 28.5;
          const circumference = 2 * Math.PI * rRing;
          const segGap = 3.2;
          const segLen = circumference / 7 - segGap;
          return (
            <>
              {/* Double concentric carved bronze arc hugging the concave cutout edge + anchor dots */}
              <svg
                aria-hidden="true"
                width="80"
                height="80"
                viewBox="0 0 80 80"
                className="pointer-events-none absolute left-0 top-0 z-20"
              >
                <path
                  d="M 60.6 0.9 A 43 43 0 0 1 0.9 60.6"
                  fill="none"
                  stroke="#9E6E46"
                  strokeOpacity="0.62"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
                <path
                  d="M 68.5 7.5 A 49.5 49.5 0 0 1 7.5 68.5"
                  fill="none"
                  stroke="#9E6E46"
                  strokeOpacity="0.28"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
                <circle cx="60.6" cy="2.2" r="2.2" fill="#9E6E46" fillOpacity="0.72" />
                <circle cx="2.2" cy="60.6" r="2.2" fill="#9E6E46" fillOpacity="0.72" />
              </svg>

              {/* Sculpted double-framed Daily Check-In medallion (same 68px size & exact notch position) */}
              <button
                type="button"
                onClick={() => setCheckInOpen(true)}
                aria-label={
                  isAr
                    ? `التسجيل اليومي · اليوم ${displayStreak}`
                    : `Daily Check-In · Day ${displayStreak}`
                }
                className={cn(
                  "keep-cream-ink group/checkin absolute -left-[6px] -top-[6px] z-30 grid size-[68px] place-items-center rounded-full p-[3px] text-center transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E6E46]",
                  checkIn.claimedToday
                    ? "bg-gradient-to-br from-[#C9A882] via-[#9E6E46]/70 to-[#6B462B]/80 shadow-[0_10px_22px_-10px_rgba(59,37,24,0.48),inset_0_1px_1px_rgba(255,255,255,0.45)]"
                    : "bg-gradient-to-br from-[#E9C98E] via-[#B77E3C] to-[#5D381C] shadow-[0_14px_26px_-10px_rgba(59,37,24,0.58),0_0_0_2.5px_rgba(250,246,238,0.9),0_0_0_4px_rgba(158,110,70,0.28)]",
                )}
              >
                {/* Live shimmer spin on the bronze outer bezel when reward is ready to claim */}
                {!checkIn.claimedToday && !reduceMotion && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
                  >
                    <span
                      className="warm-shimmer-spin absolute -inset-[55%] block"
                      style={{
                        background:
                          "conic-gradient(from 0deg, transparent 0deg, transparent 80deg, rgba(255,244,214,0.92) 115deg, transparent 150deg, transparent 360deg)",
                      }}
                    />
                  </span>
                )}

                {/* Inner recessed espresso hairline + warm parchment medal face */}
                <span
                  className={cn(
                    "relative z-10 flex size-full flex-col items-center justify-center rounded-full border border-[#4A3222]/35",
                    checkIn.claimedToday
                      ? "bg-[radial-gradient(circle_at_35%_28%,#FFFDF7_0%,#F6ECDA_68%,#E8D6BA_100%)]"
                      : "bg-[radial-gradient(circle_at_35%_26%,#FFFBF0_0%,#F6E3BE_66%,#E7C896_100%)]",
                    "shadow-[inset_0_2px_4px_rgba(255,255,255,0.65),inset_0_-3px_6px_rgba(93,56,28,0.14)]",
                  )}
                >
                  {/* 7-day cycle segmented progress bezel arc */}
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
                          stroke={
                            isFilled
                              ? "#4A3222"
                              : isCurrent
                                ? "#C05A1C"
                                : "#9E6E46"
                          }
                          strokeOpacity={isFilled ? 0.72 : isCurrent ? 0.92 : 0.24}
                          strokeWidth={isCurrent ? 2.1 : 1.7}
                          strokeLinecap="round"
                          strokeDasharray={`${segLen} ${circumference - segLen}`}
                          strokeDashoffset={-idx * (circumference / 7)}
                        />
                      );
                    })}
                  </svg>

                  {/* Tiny unclaimed notification dot */}
                  {!checkIn.claimedToday && (
                    <span
                      aria-hidden="true"
                      className="absolute right-[5px] top-[5px] z-20 size-2.5 rounded-full bg-[#C85319] ring-2 ring-[#FFFBF0] animate-pulse"
                    />
                  )}

                  <Flame
                    className={cn(
                      "relative z-10 size-3.5 shrink-0",
                      checkIn.claimedToday ? "text-[#9E6E46]" : "text-[#C05A1C]",
                    )}
                    strokeWidth={2.3}
                  />
                  <span className="relative z-10 mt-[1px] font-display text-[15px] font-black leading-none tabular-nums text-[#3B2518]">
                    {displayStreak}
                  </span>
                  <span className="relative z-10 mt-[2px] whitespace-nowrap text-[6.8px] font-extrabold leading-none tracking-tight text-[#5E3B22]">
                    {isAr ? "التسجيل اليومي" : "Daily"}
                  </span>
                </span>
              </button>
            </>
          );
        })()}
      </motion.div>

      {/* Responsive Animated Branching Stem SVG */}
      <div className="relative z-20 px-1.5 sm:px-3">
        <div className="relative h-[28px] w-full sm:h-[36px]">
          <svg
            aria-hidden="true"
            viewBox="0 0 360 36"
            preserveAspectRatio="none"
            className="pointer-events-none block h-full w-full"
          >
            {/* Base espresso structural paths */}
            <path
              d="M 180 0 L 180 35"
              fill="none"
              stroke="#4A3222"
              strokeOpacity="0.65"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M 180 2 C 180 17, 200 17, 245 17 L 280 17 C 296 17, 300 22, 300 35"
              fill="none"
              stroke="#4A3222"
              strokeOpacity="0.65"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M 180 2 C 180 17, 160 17, 115 17 L 80 17 C 64 17, 60 22, 60 35"
              fill="none"
              stroke="#4A3222"
              strokeOpacity="0.65"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Soft animated light pulses flowing gently toward each of the 3 sections */}
            <path
              d="M 180 2 C 180 17, 200 17, 245 17 L 280 17 C 296 17, 300 22, 300 35"
              fill="none"
              stroke={hoveredBranch === "words" ? "#C58D56" : "#D6A874"}
              strokeWidth={hoveredBranch === "words" ? "3.2" : "2.4"}
              strokeLinecap="round"
              className={cn(!reduceMotion && "warm-branch-pulse")}
            />
            <path
              d="M 180 0 L 180 35"
              fill="none"
              stroke={hoveredBranch === "sentences" ? "#C58D56" : "#D6A874"}
              strokeWidth={hoveredBranch === "sentences" ? "3.2" : "2.4"}
              strokeLinecap="round"
              className={cn(!reduceMotion && "warm-branch-pulse warm-branch-pulse-delay-1")}
            />
            <path
              d="M 180 2 C 180 17, 160 17, 115 17 L 80 17 C 64 17, 60 22, 60 35"
              fill="none"
              stroke={hoveredBranch === "review" ? "#C58D56" : "#D6A874"}
              strokeWidth={hoveredBranch === "review" ? "3.2" : "2.4"}
              strokeLinecap="round"
              className={cn(!reduceMotion && "warm-branch-pulse warm-branch-pulse-delay-2")}
            />

            {/* Subtle bronze anchor nodes */}
            <circle cx="180" cy="2.5" r="2.6" fill="#9E6E46" />
            <circle cx="180" cy="17" r="2.4" fill="#9E6E46" />
            <circle
              cx="60"
              cy="33.5"
              r="2.5"
              fill={hoveredBranch === "review" ? "#4A3222" : "#9E6E46"}
            />
            <circle
              cx="180"
              cy="33.5"
              r="2.5"
              fill={hoveredBranch === "sentences" ? "#4A3222" : "#9E6E46"}
            />
            <circle
              cx="300"
              cy="33.5"
              r="2.5"
              fill={hoveredBranch === "words" ? "#4A3222" : "#9E6E46"}
            />
          </svg>
        </div>

        {/* 3 Real Responsive Branch Buttons (RTL: Right=القاموس, Center=الجمل, Left=المراجعة) */}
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
                  "group relative flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-[16px] sm:min-h-[56px] sm:flex-row sm:gap-1.5",
                  "border-[1.5px] bg-[#F7F1E3] px-1.5 py-2 text-[#3B2518] sm:px-3",
                  isHovered ? "border-[#9E6E46]" : "border-[#4A3222]/80",
                  "shadow-[0_6px_16px_-10px_rgba(59,37,24,0.34),inset_0_0_0_2px_rgba(158,110,70,0.12)]",
                  "transition-all duration-200 ease-out",
                  "hover:-translate-y-0.5 hover:bg-[#FAF6EE] hover:shadow-[0_12px_22px_-12px_rgba(74,50,34,0.45),inset_0_0_0_2px_rgba(158,110,70,0.28)]",
                  "active:translate-y-0 active:scale-[0.97]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E6E46]",
                )}
              >
                <Icon
                  className={cn(
                    "size-3.5 shrink-0 text-[#9E6E46] transition-transform duration-200 sm:size-4",
                    iconHoverClass,
                  )}
                  strokeWidth={2.1}
                />
                <span className="whitespace-nowrap font-display text-[11.5px] font-extrabold leading-tight text-[#3B2518] sm:text-[13.5px]">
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
