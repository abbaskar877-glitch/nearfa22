import React, { useId } from "react";
import { cn } from "../lib/utils";

export type NovaCatMood = "idle" | "wave" | "megaphone" | "notebook" | "happy" | "peek";

interface NovaCatMascotProps {
  mood?: NovaCatMood;
  size?: number;
  lookX?: number;
  lookY?: number;
  blink?: boolean;
  /** True 3D Y-axis rotation in degrees when driven externally or hovered */
  turnY?: number;
  external3d?: boolean;
  className?: string;
}

/**
 * "فاس" (Fas) — Crisp white-outlined dark-navy & white mascot figurine:
 * - Whisker-free friendly face with soft rosy cheeks and glassy expressive eyes.
 * - Clearly defined white die-cut outline wrapping the entire silhouette
 *   (ears, body, tail, feet, arms, and waving paw) so Fas stands out boldly.
 * - Zero SVG <filter>s for silky-smooth 60fps performance on mobile.
 */
export const NovaCatMascot = React.memo(function NovaCatMascot({
  mood = "idle",
  size = 64,
  lookX = 0,
  lookY = 0,
  blink = false,
  turnY = 0,
  external3d = false,
  className,
}: NovaCatMascotProps) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const bodyGradId = `fas-body-${uid}`;
  const earGradId = `fas-ear-${uid}`;
  const earInnerId = `fas-earin-${uid}`;
  const limbGradId = `fas-limb-${uid}`;
  const eyeShadeId = `fas-eye-${uid}`;

  const clampLookX = Math.max(-2.6, Math.min(2.6, lookX));
  const clampLookY = Math.max(-2.2, Math.min(2.2, lookY));

  if (mood === "peek") {
    return (
      <svg
        width={size}
        height={Math.round(size * 0.66)}
        viewBox="0 0 120 78"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <defs>
          <radialGradient id={bodyGradId} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#2A315B" />
            <stop offset="44%" stopColor="#141830" />
            <stop offset="100%" stopColor="#080A15" />
          </radialGradient>
        </defs>

        {/* Crisp white outer contour */}
        <path
          d="M27 36 L21 13 C20 8 24 6 28 9 L47 23 C53 21 67 21 73 23 L92 9 C96 6 100 8 99 13 L93 36 C101 44 105 56 105 71 L15 71 C15 56 19 44 27 36 Z"
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth="6.5"
          strokeLinejoin="round"
        />
        {/* Sculpted peeking head & ears */}
        <path
          d="M27 36 L21 13 C20 8 24 6 28 9 L47 23 C53 21 67 21 73 23 L92 9 C96 6 100 8 99 13 L93 36 C101 44 105 56 105 71 L15 71 C15 56 19 44 27 36 Z"
          fill={`url(#${bodyGradId})`}
        />
        <ellipse cx="47" cy="33" rx="18" ry="6" fill="rgba(255,255,255,0.1)" />
        <path d="M27 28 L25 15 L38 24 Z" fill="#F1F5F9" />
        <path d="M93 28 L95 15 L82 24 Z" fill="#F1F5F9" />

        {/* Glossy eyes */}
        <ellipse cx="45" cy="52" rx="12" ry="12.5" fill="#FFFFFF" />
        <ellipse cx="75" cy="52" rx="12" ry="12.5" fill="#FFFFFF" />
        <circle cx={46 + clampLookX * 0.7} cy={52 + clampLookY * 0.6} r="7.8" fill="#05060B" />
        <circle cx={74 + clampLookX * 0.7} cy={52 + clampLookY * 0.6} r="7.8" fill="#05060B" />
        <circle cx={43.2 + clampLookX * 0.7} cy={48.8 + clampLookY * 0.6} r="2.7" fill="#FFFFFF" />
        <circle cx={71.2 + clampLookX * 0.7} cy={48.8 + clampLookY * 0.6} r="2.7" fill="#FFFFFF" />
        <ellipse cx="60" cy="60" rx="2.6" ry="1.8" fill="#FFFFFF" />
      </svg>
    );
  }

  const isNotebook = mood === "notebook";
  const isMegaphone = mood === "megaphone";
  const isWave = mood === "wave";
  const isHappy = mood === "happy";

  const tailD = "M104 94 C117 93 125 84 122 75";
  const leftEarD = "M35 46 L27 20 C26 15 31 13 36 17 L56 32 Z";
  const rightEarD = "M105 46 L113 20 C114 15 109 13 104 17 L84 32 Z";
  const leftFootD = "M44 106 L44 118 C44 122 57 122 57 117 L57 107 Z";
  const rightFootD = isNotebook
    ? "M83 106 L89 116 C92 120 102 115 99 110 L93 101 Z"
    : "M83 107 L83 117 C83 122 96 122 96 118 L96 106 Z";

  const leftArmD = isMegaphone
    ? "M32 76 L15 74 C9 73 8 84 15 86 L32 88 Z"
    : isHappy
      ? "M32 67 L17 55 C11 50 5 59 11 66 L27 78 Z"
      : isWave
        ? "M31 75 L15 87 C10 91 16 100 23 95 L36 84 Z"
        : "M31 73 L14 82 C8 85 13 96 20 92 L35 84 Z";

  const rightArmD = isWave
    ? "M105 70 L121 53 C126 47 135 55 129 62 L113 79 Z"
    : isNotebook
      ? "M106 72 L120 64 C126 61 130 70 124 75 L110 82 Z"
      : isHappy
        ? "M108 67 L123 55 C129 50 135 59 129 66 L113 78 Z"
        : "M109 73 L126 82 C132 85 127 96 120 92 L105 84 Z";

  const groupTransform = isNotebook ? "rotate(-4 70 74) translate(0 -2)" : undefined;

  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center select-none",
        className,
      )}
      style={{
        width: size,
        height: size,
        perspective: external3d ? undefined : "520px",
        transformStyle: "preserve-3d",
      }}
      aria-hidden="true"
    >
      <div
        className="relative"
        style={{
          width: size,
          height: size,
          transformStyle: "preserve-3d",
          transform: external3d ? undefined : `rotateY(${turnY.toFixed(1)}deg)`,
        }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 140 140"
          fill="none"
          className="relative overflow-visible"
        >
          <defs>
            <radialGradient id={bodyGradId} cx="34%" cy="26%" r="74%" fx="30%" fy="20%">
              <stop offset="0%" stopColor="#181A2F" />
              <stop offset="48%" stopColor="#0E101E" />
              <stop offset="100%" stopColor="#080912" />
            </radialGradient>
            <linearGradient id={earGradId} x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#181A2F" />
              <stop offset="58%" stopColor="#0E101E" />
              <stop offset="100%" stopColor="#080912" />
            </linearGradient>
            <linearGradient id={earInnerId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E6E9F2" />
            </linearGradient>
            <radialGradient id={limbGradId} cx="35%" cy="28%" r="75%">
              <stop offset="0%" stopColor="#181A2F" />
              <stop offset="58%" stopColor="#0E101E" />
              <stop offset="100%" stopColor="#080912" />
            </radialGradient>
            <radialGradient id={eyeShadeId} cx="40%" cy="32%" r="70%">
              <stop offset="72%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#EDF0F7" />
            </radialGradient>
          </defs>

          <g transform={groupTransform}>
            {/* Crisp Die-Cut White Outline Behind Entire Silhouette */}
            <g stroke="#FFFFFF" strokeLinejoin="round" strokeLinecap="round" fill="#FFFFFF">
              <path d={tailD} strokeWidth="14" fill="none" />
              <path d={leftEarD} strokeWidth="6.8" />
              <path d={rightEarD} strokeWidth="6.8" />
              <path d={leftFootD} strokeWidth="6.4" />
              <path d={rightFootD} strokeWidth="6.4" />
              <ellipse cx="70" cy="72" rx="45.5" ry="42.5" strokeWidth="6.8" />
              <path d={leftArmD} strokeWidth="6.6" />
              <path d={rightArmD} strokeWidth="6.6" />
            </g>

            {/* Sculpted 3D Dark-Navy Figurine Fill */}
            <path
              d={tailD}
              stroke={`url(#${limbGradId})`}
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
            />
            <path d={leftEarD} fill={`url(#${earGradId})`} />
            <path d={rightEarD} fill={`url(#${earGradId})`} />
            <path d="M35 40 L31 22 L47 33 Z" fill={`url(#${earInnerId})`} />
            <path d="M105 40 L109 22 L93 33 Z" fill={`url(#${earInnerId})`} />

            <path d={leftFootD} fill={`url(#${limbGradId})`} />
            <path d={rightFootD} fill={`url(#${limbGradId})`} />

            <ellipse
              cx="70"
              cy="72"
              rx="45"
              ry="42"
              fill={`url(#${bodyGradId})`}
            />

            <ellipse
              cx="53"
              cy="43"
              rx="23"
              ry="10"
              transform="rotate(-14 53 43)"
              fill="rgba(255,255,255,0.12)"
            />
            <ellipse
              cx="89"
              cy="94"
              rx="18"
              ry="6.5"
              transform="rotate(-24 89 94)"
              fill="rgba(165,180,252,0.09)"
            />

            {/* Visible arms with crisp white inner rim separator so hands stand out cleanly */}
            <path
              d={leftArmD}
              fill={`url(#${limbGradId})`}
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d={rightArmD}
              fill={`url(#${limbGradId})`}
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />

            {isWave ? (
              <g fill="#F8FAFC">
                <circle cx="124.5" cy="58.5" r="2.6" />
                <circle cx="121.6" cy="54.2" r="1.4" />
                <circle cx="125.6" cy="53.6" r="1.4" />
                <circle cx="128.4" cy="56" r="1.4" />
                <circle cx="19.5" cy="91" r="2.1" opacity="0.88" />
              </g>
            ) : isHappy ? (
              <g fill="#F8FAFC" opacity="0.92">
                <circle cx="14.5" cy="60.5" r="2.2" />
                <circle cx="125.5" cy="60.5" r="2.2" />
              </g>
            ) : !isMegaphone && !isNotebook ? (
              <g fill="#F8FAFC" opacity="0.86">
                <circle cx="17.5" cy="87" r="2" />
                <circle cx="122.5" cy="87" r="2" />
              </g>
            ) : null}

            {/* Crisp curved white whiskers matching character sheet */}
            <g stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" fill="none" opacity="0.96">
              {!isMegaphone && (
                <>
                  <path d="M44 76 Q36 74 30 75" />
                  <path d="M44 80 Q36 80 29 82.5" />
                  <path d="M45 84 Q38 86 33 90" />
                </>
              )}
              <path d="M96 76 Q104 74 110 75" />
              <path d="M96 80 Q104 80 111 82.5" />
              <path d="M95 84 Q102 86 107 90" />
            </g>

            <ellipse cx="51" cy="61.5" rx="15.6" ry="15.8" fill="rgba(4,6,14,0.34)" />
            <ellipse cx="89" cy="61.5" rx="15.6" ry="15.8" fill="rgba(4,6,14,0.34)" />

            {blink ? (
              <g stroke="#F8FAFC" strokeWidth="3.2" strokeLinecap="round">
                <path d="M40 61 Q51 54 61 61" fill="none" />
                <path d="M79 61 Q89 54 100 61" fill="none" />
              </g>
            ) : isHappy ? (
              <g>
                <ellipse cx="51" cy="60" rx="14.5" ry="15" fill={`url(#${eyeShadeId})`} />
                <ellipse cx="89" cy="60" rx="14.5" ry="15" fill={`url(#${eyeShadeId})`} />
                <path
                  d="M42 61 Q51 50 60 61"
                  fill="none"
                  stroke="#05060B"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                <path
                  d="M80 61 Q89 50 98 61"
                  fill="none"
                  stroke="#05060B"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <g>
                <ellipse cx="51" cy="60" rx="14.5" ry="15.2" fill={`url(#${eyeShadeId})`} />
                <ellipse cx="89" cy="60" rx="14.5" ry="15.2" fill={`url(#${eyeShadeId})`} />
                <circle cx={52.2 + clampLookX} cy={60.5 + clampLookY} r="10.2" fill="#171C36" />
                <circle cx={87.8 + clampLookX} cy={60.5 + clampLookY} r="10.2" fill="#171C36" />
                <circle cx={52.2 + clampLookX} cy={60.5 + clampLookY} r="8.6" fill="#04050A" />
                <circle cx={87.8 + clampLookX} cy={60.5 + clampLookY} r="8.6" fill="#04050A" />
                <circle cx={48.6 + clampLookX} cy={56.2 + clampLookY} r="3.4" fill="#FFFFFF" />
                <circle cx={84.2 + clampLookX} cy={56.2 + clampLookY} r="3.4" fill="#FFFFFF" />
                <circle cx={55.5 + clampLookX} cy={64.6 + clampLookY} r="1.35" fill="#FFFFFF" opacity="0.92" />
                <circle cx={91.1 + clampLookX} cy={64.6 + clampLookY} r="1.35" fill="#FFFFFF" opacity="0.92" />
              </g>
            )}

            <path
              d="M67 68.5 C67 67 73 67 73 68.5 C73 70.6 71.2 72 70 72 C68.8 72 67 70.6 67 68.5 Z"
              fill="#FFFFFF"
            />

            {isMegaphone || isNotebook ? (
              <g>
                <path d="M64 74 Q67 76.5 70 74 Q73 76.5 76 74" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                <path d="M65.5 75.5 C65.5 82 74.5 82 74.5 75.5 Z" fill="#05060B" stroke="#FFFFFF" strokeWidth="1.4" strokeLinejoin="round" />
                <ellipse cx="70" cy="79.2" rx="2.7" ry="1.4" fill="#F28B9F" />
              </g>
            ) : (
              <path
                d="M64.8 74.2 Q67.4 77.6 70 74.4 Q72.6 77.6 75.2 74.2"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            )}

            {isMegaphone && (
              <g>
                {/* Expressive comic sound waves */}
                <g stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.92">
                  <path d="M8 58 C1 52 2 43 7 40" />
                  <path d="M5 72 L-3 69" />
                  <path d="M8 86 C1 92 2 99 7 101" />
                </g>
                <g stroke="#080912" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.8">
                  <path d="M8 58 C1 52 2 43 7 40" />
                  <path d="M5 72 L-3 69" />
                  <path d="M8 86 C1 92 2 99 7 101" />
                </g>
                <path
                  d="M23 89 L21 100 C20.5 102.5 26.5 103.5 27.5 100 L30 88 Z"
                  fill="#FFFFFF"
                  stroke="#080912"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M44 66 L13 53 L14 96 L44 83 Z"
                  fill="#FFFFFF"
                  stroke="#080912"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <ellipse cx="13.5" cy="74.5" rx="6.2" ry="20.5" fill="#181A2F" stroke="#FFFFFF" strokeWidth="1.8" />
                <ellipse cx="14.2" cy="74.5" rx="3.4" ry="13.5" fill="#080912" />
                <path d="M36 69 L36 80 L43 82 L43 67 Z" fill="#181A2F" />
              </g>
            )}

            {isNotebook && (
              <g transform="rotate(-14 118 51)">
                <rect
                  x="105"
                  y="34"
                  width="27"
                  height="34"
                  rx="4"
                  fill="#F8FAFC"
                  stroke="#1E293B"
                  strokeWidth="1.8"
                />
                <g stroke="#0E101E" strokeWidth="1.9" strokeLinecap="round">
                  <path d="M110 31.5 C109 34 111.5 36.5 112.5 34" fill="none" />
                  <path d="M116 31.5 C115 34 117.5 36.5 118.5 34" fill="none" />
                  <path d="M122 31.5 C121 34 123.5 36.5 124.5 34" fill="none" />
                  <path d="M128 31.5 C127 34 129.5 36.5 130.5 34" fill="none" />
                </g>
                <g stroke="#94A3B8" strokeWidth="1.7" strokeLinecap="round">
                  <line x1="110" y1="43" x2="127" y2="43" />
                  <line x1="110" y1="49" x2="125" y2="49" />
                  <line x1="110" y1="55" x2="122" y2="55" />
                </g>
              </g>
            )}
          </g>
        </svg>
      </div>
    </div>
  );
});

interface FasAvatarBadgeProps {
  mood?: NovaCatMood;
  size?: number;
  blink?: boolean;
  external3d?: boolean;
  className?: string;
}

/**
 * Circular dual-layer medallion framing "فاس" (Fas):
 * - Layer 1 (outer circle): Vivid warm amber → coral gradient with crisp white rim.
 * - Layer 2 (inner circle): Vivid cyan/sky → royal indigo gradient with crisp white rim.
 */
export const FasAvatarBadge = React.memo(function FasAvatarBadge({
  mood = "wave",
  size = 68,
  blink = false,
  external3d = false,
  className,
}: FasAvatarBadgeProps) {
  const mascotSize = Math.round(size * 0.78);
  const outerPad = Math.max(4, Math.round(size * 0.08));

  return (
    <span
      role="img"
      aria-label="فاس"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FBBF24] via-[#F97316] to-[#EC4899] ring-2 ring-white shadow-[0_8px_22px_rgba(249,115,22,0.4)]",
        className,
      )}
      style={{ width: size, height: size, padding: outerPad }}
    >
      <span className="relative flex size-full items-center justify-center overflow-visible rounded-full bg-gradient-to-br from-[#38BDF8] via-[#2563EB] to-[#312E81] ring-2 ring-white shadow-inner">
        <NovaCatMascot
          mood={mood}
          size={mascotSize}
          blink={blink}
          external3d={external3d}
        />
      </span>
    </span>
  );
});
