import { useCallback, useEffect, useId, useRef, useState, type RefObject } from "react";
import { cn } from "../lib/utils";

export type MascotBallMode = "idle" | "roll" | "bounce";

export type MascotExpression =
  | "normal"
  | "happy_wink"
  | "happy_arcs"
  | "sleep"
  | "yawn"
  | "dizzy"
  | "squint"
  | "surprised";

export type MascotBallVariant = "navy" | "white";

export interface MascotBallSvgProps {
  /** Color theme: dark navy "navy" (Ramo / رامو) or pure porcelain white "white" (Ran / رآن) */
  variant?: MascotBallVariant;
  /** Whether eyes are mid-blink */
  blink?: boolean;
  /** Happy wink & wider smile (legacy tap reaction prop) */
  happy?: boolean;
  /** Calm sleeping pose with closed curved eyes (legacy prop) */
  sleeping?: boolean;
  /** Full expressive face override */
  expression?: MascotExpression;
  /** Optional ref for GPU-accelerated pupil gaze translate3d */
  pupilsRef?: RefObject<SVGGElement | null>;
  /** Optional ref for GPU-accelerated arm swing/tuck */
  armsRef?: RefObject<SVGGElement | null>;
  /** Optional ref for GPU-accelerated leg swing/tuck */
  legsRef?: RefObject<SVGGElement | null>;
  /** Static fallback gaze offset when not animating via ref */
  gazeX?: number;
  gazeY?: number;
  /** Optional explicit arm rotations (degrees around shoulder joints) for pointing/waving gestures */
  leftArmDeg?: number;
  rightArmDeg?: number;
  /** Optional ref to outer SVG element for high-DPI raster export */
  svgRef?: RefObject<SVGSVGElement | null>;
  className?: string;
}

/**
 * Pure reusable 3D-shaded spherical cat mascot SVG.
 * - `variant="navy"`: "رامو" (Ramo) — dark navy `#0E101E` sphere with `#FFFFFF` details
 * - `variant="white"`: "رآن" (Ran) — exact same shape & size in pearl white with `#181A2F` details
 * Zero flat <img> stickers, zero white sticker border, zero background box.
 */
export function MascotBallSvg({
  variant = "navy",
  blink = false,
  happy = false,
  sleeping = false,
  expression,
  pupilsRef,
  armsRef,
  legsRef,
  gazeX = 0,
  gazeY = 0,
  leftArmDeg,
  rightArmDeg,
  svgRef,
  className,
}: MascotBallSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const isWhite = variant === "white";
  const featureStroke = isWhite ? "#181A2F" : "#FFFFFF";
  const outlineStroke = isWhite ? "#C4CCDC" : "none";
  const expr: MascotExpression =
    expression ?? (sleeping ? "sleep" : happy ? "happy_wink" : "normal");

  const isWideOpen = expr === "surprised";
  const isWink = expr === "happy_wink";
  const showPupils =
    expr === "normal" || expr === "happy_wink" || expr === "surprised";

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 120 120"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("block size-full overflow-visible", className)}
      aria-hidden="true"
    >
      <defs>
        {/* Main 3D spherical gradient (dark navy Ramo or pearl-white Ran) */}
        <radialGradient id={`${uid}-body`} cx="32%" cy="28%" r="76%" fx="28%" fy="24%">
          {isWhite ? (
            <>
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="46%" stopColor="#FAFBFD" />
              <stop offset="80%" stopColor="#E6EAF4" />
              <stop offset="100%" stopColor="#CDD4E4" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#262B4A" />
              <stop offset="28%" stopColor="#181A2F" />
              <stop offset="68%" stopColor="#0E101E" />
              <stop offset="100%" stopColor="#080912" />
            </>
          )}
        </radialGradient>

        {/* Soft glossy upper-left specular sheen */}
        <radialGradient id={`${uid}-gloss`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={isWhite ? "0.78" : "0.24"} />
          <stop offset="55%" stopColor={isWhite ? "#FFFFFF" : "#8E97C9"} stopOpacity={isWhite ? "0.22" : "0.08"} />
          <stop offset="100%" stopColor={isWhite ? "#FFFFFF" : "#181A2F"} stopOpacity="0" />
        </radialGradient>

        {/* Outer ear & limb shading */}
        <linearGradient id={`${uid}-ear-l`} x1="20%" y1="0%" x2="80%" y2="100%">
          {isWhite ? (
            <>
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="62%" stopColor="#ECEFF7" />
              <stop offset="100%" stopColor="#D3DAE8" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#232744" />
              <stop offset="60%" stopColor="#0E101E" />
              <stop offset="100%" stopColor="#080912" />
            </>
          )}
        </linearGradient>
        <linearGradient id={`${uid}-ear-r`} x1="80%" y1="0%" x2="20%" y2="100%">
          {isWhite ? (
            <>
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="60%" stopColor="#E9EDF6" />
              <stop offset="100%" stopColor="#CDD4E4" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#2A2F50" />
              <stop offset="55%" stopColor="#121526" />
              <stop offset="100%" stopColor="#080912" />
            </>
          )}
        </linearGradient>

        {/* Subtle 3D shading inside white eye sclera */}
        <radialGradient id={`${uid}-sclera`} cx="42%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="78%" stopColor="#F5F7FC" />
          <stop offset="100%" stopColor="#DCE1EE" />
        </radialGradient>

        {/* Deep glossy pupil */}
        <radialGradient id={`${uid}-pupil`} cx="36%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#1B1F38" />
          <stop offset="48%" stopColor="#0E101E" />
          <stop offset="100%" stopColor="#05060C" />
        </radialGradient>

        {/* Ambient bottom-right dark rim */}
        <radialGradient id={`${uid}-rim`} cx="74%" cy="76%" r="52%">
          <stop offset="0%" stopColor={isWhite ? "#B6C0D6" : "#080912"} stopOpacity={isWhite ? "0.38" : "0.58"} />
          <stop offset="100%" stopColor={isWhite ? "#B6C0D6" : "#080912"} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Tiny stubby rounded legs */}
      <g ref={legsRef} style={{ transformOrigin: "60px 96px", willChange: "transform" }}>
        <rect
          x="35"
          y="93"
          width="17"
          height="16"
          rx="8.5"
          fill={`url(#${uid}-ear-l)`}
          stroke={outlineStroke}
          strokeWidth={isWhite ? 1.15 : 0}
        />
        <rect
          x="68"
          y="93"
          width="17"
          height="16"
          rx="8.5"
          fill={`url(#${uid}-ear-r)`}
          stroke={outlineStroke}
          strokeWidth={isWhite ? 1.15 : 0}
        />
      </g>

      {/* Tiny stubby rounded arms */}
      <g ref={armsRef} style={{ transformOrigin: "60px 66px", willChange: "transform" }}>
        <g transform={leftArmDeg !== undefined ? `rotate(${leftArmDeg} 22 68)` : undefined}>
          <ellipse
            cx="14.5"
            cy="68"
            rx="11.5"
            ry="7.5"
            transform="rotate(-24 14.5 68)"
            fill={`url(#${uid}-ear-l)`}
            stroke={outlineStroke}
            strokeWidth={isWhite ? 1.15 : 0}
          />
        </g>
        <g transform={rightArmDeg !== undefined ? `rotate(${rightArmDeg} 98 68)` : undefined}>
          <ellipse
            cx="105.5"
            cy="68"
            rx="11.5"
            ry="7.5"
            transform="rotate(24 105.5 68)"
            fill={`url(#${uid}-ear-r)`}
            stroke={outlineStroke}
            strokeWidth={isWhite ? 1.15 : 0}
          />
        </g>
      </g>

      {/* Pointy triangular cat ears with soft rounded tips & inner detail */}
      <g>
        <path
          d="M 24 44 C 21 30, 23 14, 29 12 C 34 10, 44 20, 49 27 Z"
          fill={`url(#${uid}-ear-l)`}
          stroke={outlineStroke}
          strokeWidth={isWhite ? 1.2 : 0}
        />
        <path
          d="M 28.5 39 C 27 30, 27.8 20.5, 31.2 19 C 34.2 17.8, 40.5 23.8, 43.2 28.5 Z"
          fill={isWhite ? "#F4C5D3" : "#FFFFFF"}
        />
        <path
          d="M 96 44 C 99 30, 97 14, 91 12 C 86 10, 76 20, 71 27 Z"
          fill={`url(#${uid}-ear-r)`}
          stroke={outlineStroke}
          strokeWidth={isWhite ? 1.2 : 0}
        />
        <path
          d="M 91.5 39 C 93 30, 92.2 20.5, 88.8 19 C 85.8 17.8, 79.5 23.8, 76.8 28.5 Z"
          fill={isWhite ? "#F4C5D3" : "#FFFFFF"}
        />
      </g>

      {/* Main spherical chubby body */}
      <circle
        cx="60"
        cy="63"
        r="44"
        fill={`url(#${uid}-body)`}
        stroke={outlineStroke}
        strokeWidth={isWhite ? 1.3 : 0}
      />

      {/* Subtle soft ambient bottom-right shadow veil */}
      <circle cx="60" cy="63" r="44" fill={`url(#${uid}-rim)`} />

      {/* Top-left glossy specular highlight for vinyl 3D sphere depth */}
      <ellipse
        cx="45"
        cy="34"
        rx="20"
        ry="10"
        transform="rotate(-20 45 34)"
        fill={`url(#${uid}-gloss)`}
      />
      <ellipse
        cx="37"
        cy="28.5"
        rx="6.2"
        ry="3"
        transform="rotate(-26 37 28.5)"
        fill="#FFFFFF"
        fillOpacity={isWhite ? "0.65" : "0.16"}
      />

      {/* Expressive eyes per MascotExpression */}
      {expr === "sleep" ? (
        <g fill="none" stroke={featureStroke} strokeWidth="4.4" strokeLinecap="round">
          <path d="M 30 58 C 35 65.5, 47 65.5, 52 58" />
          <path d="M 68 58 C 73 65.5, 85 65.5, 90 58" />
        </g>
      ) : expr === "happy_arcs" ? (
        <g fill="none" stroke={featureStroke} strokeWidth="4.8" strokeLinecap="round">
          <path d="M 29.5 60 C 34 48.5, 48 48.5, 52.5 60" />
          <path d="M 67.5 60 C 72 48.5, 86 48.5, 90.5 60" />
        </g>
      ) : expr === "squint" ? (
        <g fill="none" stroke={featureStroke} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 31 51 L 46 58 L 31 64.5" />
          <path d="M 89 51 L 74 58 L 89 64.5" />
        </g>
      ) : expr === "dizzy" ? (
        <g fill="none" stroke={featureStroke} strokeWidth="3.6" strokeLinecap="round">
          {/* Left swirl eye */}
          <path d="M 41 58 m -2 0 a 2 2 0 1 0 4 0 a 4.5 4.5 0 1 0 -9 0 a 7.2 7.2 0 1 0 14.4 0" />
          {/* Right swirl eye */}
          <path d="M 79 58 m -2 0 a 2 2 0 1 0 4 0 a 4.5 4.5 0 1 0 -9 0 a 7.2 7.2 0 1 0 14.4 0" />
        </g>
      ) : expr === "yawn" ? (
        <g fill="none" stroke={featureStroke} strokeWidth="4" strokeLinecap="round">
          <path d="M 31 56 C 36 60.5, 46 60.5, 51 56" />
          <path d="M 69 56 C 74 60.5, 84 60.5, 89 56" />
        </g>
      ) : (
        <g>
          {/* Left eye */}
          <g
            style={{
              transformOrigin: "41px 58px",
              transform: blink ? "scaleY(0.08)" : isWideOpen ? "scale(1.09)" : "scaleY(1)",
              transition: "transform 110ms ease-out",
            }}
          >
            <ellipse
              cx="41"
              cy="58"
              rx="16.5"
              ry="18.2"
              transform="rotate(-6 41 58)"
              fill={`url(#${uid}-sclera)`}
              stroke={isWhite ? "#C4CCDC" : "none"}
              strokeWidth={isWhite ? 1.15 : 0}
            />
          </g>

          {/* Right eye (winks happily on tap!) */}
          {isWink && !blink ? (
            <path
              d="M 67 60 C 71 49, 86 49, 91 60"
              fill="none"
              stroke={featureStroke}
              strokeWidth="5.2"
              strokeLinecap="round"
            />
          ) : (
            <g
              style={{
                transformOrigin: "79px 58px",
                transform: blink ? "scaleY(0.08)" : isWideOpen ? "scale(1.09)" : "scaleY(1)",
                transition: "transform 110ms ease-out",
              }}
            >
              <ellipse
                cx="79"
                cy="58"
                rx="16.5"
                ry="18.2"
                transform="rotate(6 79 58)"
                fill={`url(#${uid}-sclera)`}
                stroke={isWhite ? "#C4CCDC" : "none"}
                strokeWidth={isWhite ? 1.15 : 0}
              />
            </g>
          )}

          {/* Pupils with live gaze shift */}
          {showPupils && (
            <g
              ref={pupilsRef}
              style={{
                transformOrigin: "60px 58px",
                opacity: blink ? 0 : 1,
                transform: pupilsRef ? undefined : `translate3d(${gazeX}px, ${gazeY}px, 0)`,
                transition: "opacity 70ms linear",
                willChange: "transform, opacity",
              }}
            >
              <circle cx="43" cy="59.2" r={isWideOpen ? 10 : 11.2} fill={`url(#${uid}-pupil)`} />
              <ellipse
                cx="39.2"
                cy="54.2"
                rx="3.9"
                ry="4.5"
                transform="rotate(-22 39.2 54.2)"
                fill="#FFFFFF"
              />
              <circle cx="46.8" cy="64.2" r="1.7" fill="#FFFFFF" fillOpacity="0.9" />

              {!isWink && (
                <>
                  <circle cx="77" cy="59.2" r={isWideOpen ? 10 : 11.2} fill={`url(#${uid}-pupil)`} />
                  <ellipse
                    cx="73.2"
                    cy="54.2"
                    rx="3.9"
                    ry="4.5"
                    transform="rotate(-22 73.2 54.2)"
                    fill="#FFFFFF"
                  />
                  <circle cx="80.8" cy="64.2" r="1.7" fill="#FFFFFF" fillOpacity="0.9" />
                </>
              )}
            </g>
          )}
        </g>
      )}

      {/* Cute tiny oval nose */}
      <ellipse cx="60" cy="65.5" rx="3.3" ry="2.2" fill={featureStroke} />

      {/* Mouth per expression */}
      {expr === "happy_wink" || expr === "happy_arcs" ? (
        <path
          d="M 52.5 70.5 C 55.2 78.2, 64.8 78.2, 67.5 70.5"
          fill="none"
          stroke={featureStroke}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      ) : expr === "yawn" ? (
        <ellipse cx="60" cy="74.5" rx="5.2" ry="6.2" fill={featureStroke} />
      ) : expr === "surprised" ? (
        <circle cx="60" cy="74" r="3.8" fill="none" stroke={featureStroke} strokeWidth="2.4" />
      ) : expr === "dizzy" ? (
        <path
          d="M 53.5 73.5 Q 56.8 70.5, 60 73.5 T 66.5 73.5"
          fill="none"
          stroke={featureStroke}
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      ) : expr === "sleep" ? (
        <path
          d="M 56.5 71.2 C 58 73.6, 62 73.6, 63.5 71.2"
          fill="none"
          stroke={featureStroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.9"
        />
      ) : expr === "squint" ? (
        <path
          d="M 55.5 73.2 C 57.5 71.2, 62.5 71.2, 64.5 73.2"
          fill="none"
          stroke={featureStroke}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M 55.4 71 C 57.3 75, 62.7 75, 64.6 71"
          fill="none"
          stroke={featureStroke}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}

      {/* Three short crisp whiskers on each cheek */}
      <g fill="none" stroke={featureStroke} strokeWidth="2.2" strokeLinecap="round">
        <path d="M 27 72.5 Q 20 71 14.5 72" />
        <path d="M 28.5 77.2 Q 21.5 77.5 15.8 79.2" />
        <path d="M 30.8 81.8 Q 25 83.8 20.5 86.2" />
        <path d="M 93 72.5 Q 100 71 105.5 72" />
        <path d="M 91.5 77.2 Q 98.5 77.5 104.2 79.2" />
        <path d="M 89.2 81.8 Q 95 83.8 99.5 86.2" />
      </g>
    </svg>
  );
}

export interface MascotBallProps {
  /** Color theme: dark navy "navy" (Ramo / رامو) or pure porcelain white "white" (Ran / رآن) */
  variant?: MascotBallVariant;
  /** Diameter of the spherical cat body in pixels. */
  size?: number;
  /** Animation behavior: idle breathing/blinking, rolling across its track, or playful hopping. */
  mode?: MascotBallMode;
  /** Explicit horizontal track travel distance in pixels (auto-measured from container when omitted). */
  rollRange?: number;
  /** Whether to render the dynamic grounded elliptical shadow underneath. */
  showShadow?: boolean;
  /** Optional click callback fired after triggering the bouncy jump & wink reaction. */
  onTap?: () => void;
  /** Accessible button label. */
  label?: string;
  /** Extra classes for the outer track container (in roll mode) or root wrapper (in idle/bounce mode). */
  className?: string;
}

/**
 * Reusable, transparent 3D-shaded spherical cat mascot (`<MascotBall />`).
 * GPU-accelerated CSS transforms & opacity only (60fps smooth on mobile).
 */
export function MascotBall({
  variant = "navy",
  size = 64,
  mode = "roll",
  rollRange,
  showShadow = true,
  onTap,
  label,
  className,
}: MascotBallProps) {
  const resolvedLabel =
    label ?? (variant === "white" ? "رآن — اضغط للقفز واللعب" : "رامو — اضغط للقفز واللعب");
  const trackRef = useRef<HTMLDivElement>(null);
  const ballBtnRef = useRef<HTMLButtonElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const pupilsRef = useRef<SVGGElement>(null);
  const armsRef = useRef<SVGGElement>(null);
  const legsRef = useRef<SVGGElement>(null);

  const [blink, setBlink] = useState(false);
  const [happy, setHappy] = useState(false);
  const happyTimerRef = useRef<number | null>(null);
  const pressedRef = useRef(false);

  const physRef = useRef({
    x: 0,
    vx: 0,
    targetX: 0,
    rotDeg: 0,
    y: 0,
    vy: 0,
    sx: 1,
    sy: 1,
    vsx: 0,
    vsy: 0,
    tiltDeg: 0,
    gazeX: 0,
    gazeY: 0,
    targetGazeX: 0,
    targetGazeY: 0,
    phase: "pause" as "pause" | "roll",
    dir: 1 as 1 | -1,
    nextSwitchAt: 0,
    nextGazeAt: 0,
    nextBounceAt: 0,
    tuck: 0,
  });

  useEffect(() => {
    let alive = true;
    let t1 = 0;
    let t2 = 0;
    const schedule = () => {
      t1 = window.setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        t2 = window.setTimeout(() => {
          if (!alive) return;
          setBlink(false);
          schedule();
        }, 140);
      }, 2600 + Math.random() * 2600);
    };
    schedule();
    return () => {
      alive = false;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (happyTimerRef.current) window.clearTimeout(happyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    const radius = Math.max(10, size * 0.44);
    let rafId = 0;
    let lastTs = performance.now();
    const startTs = lastTs;
    const p = physRef.current;
    p.nextSwitchAt = lastTs + 1100;
    p.nextGazeAt = lastTs + 1600;
    p.nextBounceAt = lastTs + 1400;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden) {
        lastTs = now;
        return;
      }
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const elapsed = (now - startTs) / 1000;

      const measuredMax =
        mode === "roll"
          ? rollRange !== undefined
            ? Math.max(0, rollRange)
            : Math.max(0, (trackRef.current?.clientWidth || size) - size)
          : 0;

      if (!reduced && now >= p.nextGazeAt) {
        p.targetGazeX = (Math.random() - 0.5) * 4.4;
        p.targetGazeY = (Math.random() - 0.5) * 2.4;
        p.nextGazeAt = now + 2200 + Math.random() * 2600;
      }

      if (!reduced && mode === "roll" && measuredMax > 6) {
        if (now >= p.nextSwitchAt) {
          if (p.phase === "pause") {
            p.phase = "roll";
            const goRight = p.x < measuredMax * 0.5;
            p.dir = goRight ? 1 : -1;
            p.targetX = goRight ? measuredMax : 0;
            p.nextSwitchAt = now + 2400 + Math.random() * 1400;
          } else {
            p.phase = "pause";
            p.nextSwitchAt = now + 1500 + Math.random() * 1400;
          }
        }

        if (p.phase === "roll" && !pressedRef.current) {
          const dist = p.targetX - p.x;
          const desiredVx =
            Math.abs(dist) > 2
              ? Math.sign(dist) * Math.min(92, Math.max(40, Math.abs(dist) * 2.2))
              : 0;
          p.vx += (desiredVx - p.vx) * Math.min(1, dt * 6.5);
          if (Math.abs(dist) <= 1.5 && Math.abs(p.vx) < 8) {
            p.x = p.targetX;
            p.vx = 0;
            p.phase = "pause";
            p.nextSwitchAt = now + 1500 + Math.random() * 1100;
          }
        } else {
          p.vx *= Math.pow(0.06, dt);
          if (Math.abs(p.vx) < 0.8) p.vx = 0;
        }
      } else {
        p.vx *= Math.pow(0.05, dt);
        if (Math.abs(p.vx) < 0.5) p.vx = 0;
        p.targetX = 0;
        p.x += (0 - p.x) * Math.min(1, dt * 8);
      }

      const prevX = p.x;
      p.x = Math.max(0, Math.min(measuredMax, p.x + p.vx * dt));
      const dx = p.x - prevX;
      if (Math.abs(dx) > 0.001) {
        p.rotDeg += (dx / radius) * (180 / Math.PI);
      } else if (Math.abs(p.vx) < 1 && p.y === 0) {
        const nearestTurn = Math.round(p.rotDeg / 360) * 360;
        p.rotDeg += (nearestTurn - p.rotDeg) * Math.min(1, dt * 6.2);
      }

      if (!reduced && mode === "bounce" && !pressedRef.current && p.y === 0 && now >= p.nextBounceAt) {
        p.vy = -245;
        p.sx = 0.86;
        p.sy = 1.16;
        p.nextBounceAt = now + 1800 + Math.random() * 1400;
      }

      if (!pressedRef.current && (p.y < 0 || p.vy < 0)) {
        p.vy += 1080 * dt;
        p.y += p.vy * dt;
        if (p.y >= 0) {
          const impact = Math.abs(p.vy);
          p.y = 0;
          if (impact > 180) {
            p.sx = Math.min(1.22, 1 + impact / 1450);
            p.sy = Math.max(0.78, 1 - impact / 1600);
            p.vy = impact > 290 ? -impact * 0.28 : 0;
          } else {
            p.vy = 0;
            p.sx = 1.09;
            p.sy = 0.92;
          }
        }
      }

      const breathe = reduced ? 0 : Math.sin(elapsed * 2.7);
      const targetSx = pressedRef.current ? 1.18 : 1 - breathe * 0.028;
      const targetSy = pressedRef.current ? 0.82 : 1 + breathe * 0.032;
      const k = pressedRef.current ? 240 : 195;
      const damp = pressedRef.current ? 20 : 14;
      p.vsx += ((targetSx - p.sx) * k - p.vsx * damp) * dt;
      p.vsy += ((targetSy - p.sy) * k - p.vsy * damp) * dt;
      p.sx += p.vsx * dt;
      p.sy += p.vsy * dt;

      const targetTilt =
        reduced || Math.abs(p.vx) > 6
          ? 0
          : Math.sin(elapsed * 1.15) * 4.2 + p.targetGazeX * 0.5;
      p.tiltDeg += (targetTilt - p.tiltDeg) * Math.min(1, dt * 4.5);

      p.gazeX += (p.targetGazeX - p.gazeX) * Math.min(1, dt * 7);
      p.gazeY += (p.targetGazeY - p.gazeY) * Math.min(1, dt * 7);

      const speedNorm = Math.min(1, Math.abs(p.vx) / 72);
      p.tuck += (speedNorm - p.tuck) * Math.min(1, dt * 10);

      const idleFloat =
        reduced || Math.abs(p.vx) > 4 || p.y < -0.5 ? 0 : -Math.max(0, Math.sin(elapsed * 2.7)) * 2.2;
      const posY = p.y + idleFloat;
      const heightFactor = Math.min(1, Math.max(0, -posY / (size * 0.72)));

      if (ballBtnRef.current) {
        ballBtnRef.current.style.transform = `translate3d(${p.x.toFixed(2)}px, ${posY.toFixed(2)}px, 0) scale(${p.sx.toFixed(3)}, ${p.sy.toFixed(3)})`;
      }
      if (spinRef.current) {
        spinRef.current.style.transform = `rotate(${(p.rotDeg + p.tiltDeg).toFixed(2)}deg)`;
      }
      if (shadowRef.current) {
        const shScaleX =
          (pressedRef.current ? 1.18 : 1) * (1 - heightFactor * 0.48) * (0.94 + breathe * 0.03);
        const shScaleY = 1 - heightFactor * 0.42;
        const shOpacity = (pressedRef.current ? 0.44 : 0.32) * (1 - heightFactor * 0.65);
        shadowRef.current.style.transform = `translate3d(${p.x.toFixed(2)}px, 0, 0) scale(${shScaleX.toFixed(3)}, ${shScaleY.toFixed(3)})`;
        shadowRef.current.style.opacity = shOpacity.toFixed(3);
      }
      if (pupilsRef.current) {
        const gx = Math.abs(p.vx) > 6 ? Math.sign(p.vx) * 2.2 : p.gazeX;
        const gy = p.y < -2 ? -1.2 : p.gazeY;
        pupilsRef.current.style.transform = `translate3d(${gx.toFixed(2)}px, ${gy.toFixed(2)}px, 0)`;
      }
      if (armsRef.current) {
        const armSwing = reduced ? 0 : Math.sin(elapsed * 4.2) * 3.5;
        const armScale = 1 - p.tuck * 0.18;
        armsRef.current.style.transform = `scale(${armScale.toFixed(3)}) rotate(${armSwing.toFixed(2)}deg)`;
      }
      if (legsRef.current) {
        const legScaleY = 1 - p.tuck * 0.24;
        legsRef.current.style.transform = `scaleY(${legScaleY.toFixed(3)})`;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, rollRange, size]);

  const handlePointerDown = useCallback(() => {
    pressedRef.current = true;
  }, []);

  const handlePointerCancel = useCallback(() => {
    pressedRef.current = false;
  }, []);

  const handleTap = useCallback(() => {
    pressedRef.current = false;
    const p = physRef.current;
    p.vy = -310 - Math.min(90, size * 0.9);
    p.sx = 0.84;
    p.sy = 1.2;
    p.vsx = 0;
    p.vsy = 0;
    setHappy(true);
    if (happyTimerRef.current) window.clearTimeout(happyTimerRef.current);
    happyTimerRef.current = window.setTimeout(() => setHappy(false), 1150);
    onTap?.();
  }, [onTap, size]);

  const isRollingLayout = mode === "roll";
  const trackMinHeight = Math.round(size + Math.max(18, size * 0.34));

  return (
    <div
      ref={trackRef}
      dir="ltr"
      className={cn(
        "relative flex select-none items-end overflow-visible bg-transparent",
        isRollingLayout ? "w-full min-w-[64px]" : "inline-flex w-fit justify-center",
        className,
      )}
      style={{
        height: isRollingLayout ? trackMinHeight : size + 10,
        minWidth: isRollingLayout ? size : undefined,
      }}
    >
      {showShadow && (
        <div
          ref={shadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[2px] left-0 rounded-full"
          style={{
            width: Math.round(size * 0.72),
            height: Math.max(6, Math.round(size * 0.14)),
            marginLeft: Math.round(size * 0.14),
            background:
              "radial-gradient(ellipse at center, rgba(8,9,18,0.55) 0%, rgba(14,16,30,0.22) 56%, rgba(14,16,30,0) 76%)",
            opacity: 0.32,
            transformOrigin: "center center",
            willChange: "transform, opacity",
          }}
        />
      )}

      <button
        ref={ballBtnRef}
        type="button"
        aria-label={resolvedLabel}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerCancel}
        onPointerLeave={handlePointerCancel}
        onPointerCancel={handlePointerCancel}
        onClick={handleTap}
        className="relative z-10 cursor-pointer rounded-full border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#181A2F]/40 focus-visible:ring-offset-2"
        style={{
          width: size,
          height: size,
          transformOrigin: "center bottom",
          willChange: "transform",
          filter:
            variant === "white"
              ? "drop-shadow(0 5px 8px rgba(62, 54, 72, 0.2))"
              : "drop-shadow(0 5px 8px rgba(8, 9, 18, 0.24))",
          WebkitTapHighlightColor: "transparent",
        }}
      >
        <div
          ref={spinRef}
          className="size-full"
          style={{
            transformOrigin: "center center",
            willChange: "transform",
          }}
        >
          <MascotBallSvg
            variant={variant}
            blink={blink}
            happy={happy}
            pupilsRef={pupilsRef}
            armsRef={armsRef}
            legsRef={legsRef}
          />
        </div>
      </button>
    </div>
  );
}
