import { useEffect, useState } from "react";
import { cn } from "../lib/utils";

export interface CuteStudyMiceDuoProps {
  /** Increments when the user taps the cloud so the mice react with a new pose immediately */
  pulseKey?: number;
  reduceMotion?: boolean;
  className?: string;
}

/**
 * Adorable animated White & Black Study Mice duo holding a notebook for the «هل تعلم / تعلّم بأن» cloud.
 * Automatically cycles through 3 expressive storybook poses every ~5.5s with gentle ear/tail/pencil motion.
 */
export function CuteStudyMiceDuo({
  pulseKey = 0,
  reduceMotion = false,
  className,
}: CuteStudyMiceDuoProps) {
  const [autoScene, setAutoScene] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const id = window.setInterval(() => {
      setAutoScene((prev) => (prev + 1) % 3);
    }, 5500);
    return () => window.clearInterval(id);
  }, [reduceMotion]);

  const scene = (autoScene + pulseKey) % 3;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex items-center justify-center select-none",
        className,
      )}
    >
      <style>{`
        @keyframes miceFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-3.5px); }
        }
        @keyframes mouseBobAlt {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-2.6px) rotate(-1.5deg); }
        }
        @keyframes mouseEarTwitch {
          0%, 82%, 100% { transform: rotate(0deg); }
          88% { transform: rotate(-6deg); }
          94% { transform: rotate(4deg); }
        }
        @keyframes mouseBlink {
          0%, 91%, 100% { transform: scaleY(1); }
          95% { transform: scaleY(0.1); }
        }
        @keyframes mouseTailWag {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(7deg); }
        }
        @keyframes mousePencilWrite {
          0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
          25% { transform: translate(-2px, 1.5px) rotate(-5deg); }
          50% { transform: translate(1.5px, 0.5px) rotate(3deg); }
          75% { transform: translate(-1px, 2px) rotate(-4deg); }
        }
        @keyframes mouseSparkle {
          0%, 100% { transform: scale(0.86) rotate(0deg); opacity: 0.72; }
          50% { transform: scale(1.12) rotate(12deg); opacity: 1; }
        }
        @keyframes mouseScenePop {
          0% { opacity: 0.65; transform: scale(0.95) translateY(3px); }
          100% { opacity: 1; transform: scale(1) translateY(0px); }
        }
      `}</style>

      <svg
        key={scene}
        viewBox="0 0 176 156"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="size-full overflow-visible drop-shadow-[0_10px_16px_rgba(59,37,24,0.16)]"
        style={
          reduceMotion
            ? undefined
            : { animation: "mouseScenePop 320ms cubic-bezier(0.22, 1, 0.36, 1)" }
        }
      >
        <defs>
          <radialGradient id="whiteMouseFur" cx="38%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#FDF7EC" />
            <stop offset="100%" stopColor="#E9DACA" />
          </radialGradient>
          <radialGradient id="blackMouseFur" cx="36%" cy="26%" r="74%">
            <stop offset="0%" stopColor="#52433E" />
            <stop offset="56%" stopColor="#2D2320" />
            <stop offset="100%" stopColor="#191210" />
          </radialGradient>
          <linearGradient id="earPink" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFD3DF" />
            <stop offset="100%" stopColor="#F89CB8" />
          </linearGradient>
          <linearGradient id="notebookCover" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#B87E4E" />
            <stop offset="100%" stopColor="#7C4E2B" />
          </linearGradient>
          <linearGradient id="notebookPage" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFDF8" />
            <stop offset="100%" stopColor="#F4EBD9" />
          </linearGradient>
        </defs>

        {/* Ground soft shadow */}
        <ellipse cx="88" cy="143" rx="64" ry="8" fill="#3B2518" opacity="0.14" />

        {/* Decorative floating study accents depending on active scene */}
        {scene === 0 && (
          <g
            style={
              reduceMotion
                ? undefined
                : { transformOrigin: "88px 18px", animation: "mouseSparkle 2.4s ease-in-out infinite" }
            }
          >
            <path
              d="M88 6 L90.2 12.2 L96.4 14.4 L90.2 16.6 L88 22.8 L85.8 16.6 L79.6 14.4 L85.8 12.2 Z"
              fill="#F3C37A"
              stroke="#9E6E46"
              strokeWidth="0.9"
            />
            <circle cx="24" cy="24" r="3" fill="#FDE047" opacity="0.85" />
            <circle cx="152" cy="28" r="2.5" fill="#F4A5BA" opacity="0.85" />
          </g>
        )}

        {scene === 1 && (
          <g
            style={
              reduceMotion
                ? undefined
                : { transformOrigin: "88px 16px", animation: "mouseSparkle 2s ease-in-out infinite" }
            }
          >
            {/* Glowing idea lightbulb above the duo */}
            <circle cx="88" cy="16" r="10" fill="#FEF08A" opacity="0.45" />
            <path
              d="M88 7 C82.8 7 79.2 10.8 79.2 15.2 C79.2 18.2 81.2 20.4 83.2 22.2 L83.8 25 H92.2 L92.8 22.2 C94.8 20.4 96.8 18.2 96.8 15.2 C96.8 10.8 93.2 7 88 7 Z"
              fill="#FDE047"
              stroke="#925F22"
              strokeWidth="1.5"
            />
            <rect x="84.5" y="25" width="7" height="3.2" rx="1.4" fill="#9E6E46" />
            <path d="M74 14 H70 M106 14 H102 M88 2 V4.5 M77 6 L79 8 M99 6 L97 8" stroke="#D99B38" strokeWidth="1.7" strokeLinecap="round" />
          </g>
        )}

        {scene === 2 && (
          <g
            style={
              reduceMotion
                ? undefined
                : { transformOrigin: "88px 18px", animation: "mouseSparkle 2.2s ease-in-out infinite" }
            }
          >
            {/* Cute floating warm heart between the two mice */}
            <path
              d="M88 24 C88 24 77 17.4 77 11.2 C77 7.8 79.8 5.4 83.2 5.4 C85.3 5.4 87 6.5 88 8.1 C89 6.5 90.7 5.4 92.8 5.4 C96.2 5.4 99 7.8 99 11.2 C99 17.4 88 24 88 24 Z"
              fill="#FB7185"
              stroke="#9F1239"
              strokeWidth="1.3"
            />
            <circle cx="82.5" cy="10" r="1.6" fill="#FFFFFF" opacity="0.8" />
          </g>
        )}

        {/* === BLACK MOUSE (LEFT) === */}
        <g
          transform={
            scene === 1
              ? "translate(-3, -2) rotate(-3 52 92)"
              : scene === 2
                ? "translate(2, 1) rotate(2 52 92)"
                : undefined
          }
          style={
            reduceMotion
              ? undefined
              : { transformOrigin: "50px 110px", animation: "miceFloat 3.3s ease-in-out infinite" }
          }
        >
          {/* Playful curled black tail */}
          <path
            d={scene === 2 ? "M25 118 C10 116 6 101 16 94 C22 90 24 98 18 102" : "M25 120 C12 122 5 110 13 99 C18 93 25 99 19 105"}
            stroke="#2B211E"
            strokeWidth="3.8"
            strokeLinecap="round"
            fill="none"
            style={
              reduceMotion
                ? undefined
                : { transformOrigin: "25px 120px", animation: "mouseTailWag 2.8s ease-in-out infinite" }
            }
          />

          {/* Chubby little sitting body */}
          <ellipse cx="51" cy="112" rx="26" ry="25" fill="url(#blackMouseFur)" stroke="#1A120E" strokeWidth="1.8" />
          {/* Soft warm cream tummy patch */}
          <ellipse cx="53" cy="115" rx="14" ry="15" fill="#4E403B" opacity="0.72" />

          {/* Big round ears */}
          <g
            style={
              reduceMotion
                ? undefined
                : { transformOrigin: "34px 55px", animation: "mouseEarTwitch 4.2s ease-in-out infinite" }
            }
          >
            <circle cx="30" cy="49" r="15.5" fill="url(#blackMouseFur)" stroke="#1A120E" strokeWidth="1.8" />
            <circle cx="30" cy="49.5" r="9.5" fill="url(#earPink)" />
          </g>
          <circle cx="67" cy="47" r="14.8" fill="url(#blackMouseFur)" stroke="#1A120E" strokeWidth="1.8" />
          <circle cx="66.5" cy="47.5" r="9" fill="url(#earPink)" />

          {/* Cute round head */}
          <ellipse cx="50" cy="74" rx="26" ry="22.5" fill="url(#blackMouseFur)" stroke="#1A120E" strokeWidth="1.8" />
          {/* Gentle muzzle puff */}
          <ellipse cx="52" cy="82" rx="13" ry="8.5" fill="#4E403B" opacity="0.6" />

          {/* Expressive kawaii eyes */}
          <g
            style={
              reduceMotion
                ? undefined
                : { transformOrigin: "51px 72px", animation: "mouseBlink 4.6s ease-in-out infinite" }
            }
          >
            {scene === 2 ? (
              <g stroke="#FFFDF8" strokeWidth="2.4" strokeLinecap="round" fill="none">
                <path d="M36 72 Q40.5 67 45 72" />
                <path d="M55 72 Q59.5 67 64 72" />
              </g>
            ) : (
              <>
                <circle cx="40.5" cy="71" r="4.4" fill="#FFFDF8" />
                <circle cx="41.2" cy="71.2" r="2.9" fill="#120D0B" />
                <circle cx="39.8" cy="69.5" r="1.4" fill="#FFFFFF" />
                <circle cx="60.5" cy="71" r="4.4" fill="#FFFDF8" />
                <circle cx="59.8" cy="71.2" r="2.9" fill="#120D0B" />
                <circle cx="58.5" cy="69.5" r="1.4" fill="#FFFFFF" />
              </>
            )}
          </g>

          {/* Optional cute round study glasses in Scene 1 */}
          {scene === 1 && (
            <g stroke="#F3C37A" strokeWidth="1.6" fill="none">
              <circle cx="40.5" cy="71" r="6.4" />
              <circle cx="60.5" cy="71" r="6.4" />
              <path d="M47 71 H54" />
            </g>
          )}

          {/* Blushing pink cheeks */}
          <ellipse cx="33" cy="79.5" rx="4.4" ry="2.6" fill="#FB7185" opacity="0.62" />
          <ellipse cx="67.5" cy="79.5" rx="4.4" ry="2.6" fill="#FB7185" opacity="0.62" />

          {/* Tiny pink triangle nose & happy mouse smile */}
          <ellipse cx="51" cy="79.2" rx="3.2" ry="2.3" fill="#FB7185" stroke="#9F1239" strokeWidth="0.6" />
          <path d="M47.5 83.2 Q51 86.2 54.5 83.2" stroke="#FCE7F3" strokeWidth="1.5" strokeLinecap="round" fill="none" />

          {/* Delicate whiskers */}
          <g stroke="#D6C7B8" strokeWidth="1" strokeLinecap="round" opacity="0.72">
            <path d="M29 76 L20 74 M29 80 L19 81" />
            <path d="M72 76 L81 74 M72 80 L82 81" />
          </g>

          {/* Cute rounded feet */}
          <ellipse cx="37" cy="136" rx="8.5" ry="4.5" fill="#FBB6CE" stroke="#3B2518" strokeWidth="1.3" />
          <ellipse cx="61" cy="136" rx="8.5" ry="4.5" fill="#FBB6CE" stroke="#3B2518" strokeWidth="1.3" />
        </g>

        {/* === WHITE MOUSE (RIGHT) === */}
        <g
          transform={
            scene === 1
              ? "translate(2, -1) rotate(3 125 92)"
              : scene === 2
                ? "translate(-2, 0) rotate(-2 125 92)"
                : undefined
          }
          style={
            reduceMotion
              ? undefined
              : { transformOrigin: "124px 110px", animation: "mouseBobAlt 3.1s ease-in-out 0.35s infinite" }
          }
        >
          {/* Playful curled white tail */}
          <path
            d={scene === 1 ? "M149 118 C163 114 169 98 159 91 C153 87 151 96 157 99" : "M149 120 C163 122 170 110 162 98 C157 92 150 98 156 104"}
            stroke="#DFCBB5"
            strokeWidth="3.8"
            strokeLinecap="round"
            fill="none"
            style={
              reduceMotion
                ? undefined
                : { transformOrigin: "149px 120px", animation: "mouseTailWag 2.6s ease-in-out 0.4s infinite" }
            }
          />
          <path
            d={scene === 1 ? "M149 118 C163 114 169 98 159 91 C153 87 151 96 157 99" : "M149 120 C163 122 170 110 162 98 C157 92 150 98 156 104"}
            stroke="#3B2518"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.6"
          />

          {/* Chubby white sitting body */}
          <ellipse cx="123" cy="112" rx="26" ry="25" fill="url(#whiteMouseFur)" stroke="#3B2518" strokeWidth="1.8" />

          {/* Big round white ears with blush pink interior */}
          <circle cx="107" cy="48" r="14.8" fill="url(#whiteMouseFur)" stroke="#3B2518" strokeWidth="1.8" />
          <circle cx="107.5" cy="48.5" r="9" fill="url(#earPink)" />
          <g
            style={
              reduceMotion
                ? undefined
                : { transformOrigin: "142px 54px", animation: "mouseEarTwitch 3.8s ease-in-out 0.8s infinite" }
            }
          >
            <circle cx="144" cy="49" r="15.5" fill="url(#whiteMouseFur)" stroke="#3B2518" strokeWidth="1.8" />
            <circle cx="144" cy="49.5" r="9.5" fill="url(#earPink)" />
          </g>

          {/* White mouse head */}
          <ellipse cx="124" cy="74" rx="26" ry="22.5" fill="url(#whiteMouseFur)" stroke="#3B2518" strokeWidth="1.8" />

          {/* Sparkly eyes */}
          <g
            style={
              reduceMotion
                ? undefined
                : { transformOrigin: "123px 72px", animation: "mouseBlink 4.1s ease-in-out 1.4s infinite" }
            }
          >
            {scene === 1 ? (
              <g stroke="#3B2518" strokeWidth="2.4" strokeLinecap="round" fill="none">
                <path d="M108 72 Q112.5 66.5 117 72" />
                <path d="M128 72 Q132.5 66.5 137 72" />
              </g>
            ) : (
              <>
                <circle cx="113" cy="71" r="4.1" fill="#2A1B12" />
                <circle cx="111.7" cy="69.4" r="1.5" fill="#FFFFFF" />
                <circle cx="114.2" cy="72.4" r="0.7" fill="#FFFFFF" />
                <circle cx="133" cy="71" r="4.1" fill="#2A1B12" />
                <circle cx="131.7" cy="69.4" r="1.5" fill="#FFFFFF" />
                <circle cx="134.2" cy="72.4" r="0.7" fill="#FFFFFF" />
              </>
            )}
          </g>

          {/* Cute rosy cheeks */}
          <ellipse cx="106" cy="79.5" rx="4.5" ry="2.6" fill="#FDA4AF" opacity="0.72" />
          <ellipse cx="140" cy="79.5" rx="4.5" ry="2.6" fill="#FDA4AF" opacity="0.72" />

          {/* Sweet pink nose + tiny smile */}
          <ellipse cx="123" cy="79.2" rx="3.2" ry="2.3" fill="#F472B6" stroke="#9D174D" strokeWidth="0.6" />
          <path d="M119.5 83.2 Q123 86.2 126.5 83.2" stroke="#3B2518" strokeWidth="1.5" strokeLinecap="round" fill="none" />

          {/* Whiskers */}
          <g stroke="#8C715D" strokeWidth="1" strokeLinecap="round" opacity="0.72">
            <path d="M101 76 L92 74 M101 80 L91 81" />
            <path d="M144 76 L153 74 M144 80 L154 81" />
          </g>

          {/* Cute pink feet */}
          <ellipse cx="113" cy="136" rx="8.5" ry="4.5" fill="#FBB6CE" stroke="#3B2518" strokeWidth="1.3" />
          <ellipse cx="137" cy="136" rx="8.5" ry="4.5" fill="#FBB6CE" stroke="#3B2518" strokeWidth="1.3" />
        </g>

        {/* === CENTER NOTEBOOK & CUTE PAWS HOLDING IT (Changes per Scene!) === */}
        {scene === 2 ? (
          /* Scene 2: Closed cozy stitched hardcover study notebook hugged between them */
          <g>
            <g transform="translate(65, 96) rotate(-5 23 20)">
              <rect x="0" y="0" width="46" height="40" rx="6" fill="url(#notebookCover)" stroke="#3B2518" strokeWidth="1.8" />
              <rect x="5" y="4" width="36" height="32" rx="3.5" fill="#FAF6EE" stroke="#9E6E46" strokeWidth="1" opacity="0.3" />
              {/* Ribbon bookmark */}
              <path d="M32 38 V48 L35.5 45 L39 48 V38 Z" fill="#FB7185" stroke="#9F1239" strokeWidth="1" />
              {/* Spiral rings along spine */}
              {[7, 15, 23, 31].map((y) => (
                <rect key={y} x="-3" y={y} width="7" height="3.2" rx="1.6" fill="#E5CB8A" stroke="#3B2518" strokeWidth="1" />
              ))}
              {/* Gold star emblem on cover */}
              <path
                d="M23 12 L25.2 17 L30.5 17.5 L26.4 21 L27.6 26.2 L23 23.4 L18.4 26.2 L19.6 21 L15.5 17.5 L20.8 17 Z"
                fill="#FDE047"
                stroke="#925F22"
                strokeWidth="1"
              />
            </g>
            {/* Tiny paws hugging the notebook */}
            <ellipse cx="64" cy="113" rx="6.5" ry="5" fill="#4B3E39" stroke="#1A120E" strokeWidth="1.5" />
            <ellipse cx="111" cy="114" rx="6.5" ry="5" fill="#FFFFFF" stroke="#3B2518" strokeWidth="1.5" />
            {/* White mouse holding tiny yellow pencil on side */}
            <g transform="translate(115, 100) rotate(22)">
              <rect x="0" y="0" width="5" height="22" rx="1.5" fill="#FBBF24" stroke="#3B2518" strokeWidth="1.2" />
              <polygon points="0,22 5,22 2.5,27" fill="#FDE68A" stroke="#3B2518" strokeWidth="1" />
              <rect x="0" y="0" width="5" height="4" rx="1" fill="#FB7185" stroke="#3B2518" strokeWidth="1" />
            </g>
          </g>
        ) : (
          /* Scene 0 & 1: Open two-page lined notebook held cleanly between both mice */
          <g transform={scene === 1 ? "translate(0, -4)" : undefined}>
            {/* Hardcover base */}
            <path
              d="M44 103 L88 107 L132 103 L134 137 L88 141 L42 137 Z"
              fill="url(#notebookCover)"
              stroke="#3B2518"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Left open cream page */}
            <path
              d="M47 100 Q67 98 87 104 V136 Q67 131 45 133 Z"
              fill="url(#notebookPage)"
              stroke="#3B2518"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Right open cream page */}
            <path
              d="M89 104 Q109 98 129 100 L131 133 Q109 131 89 136 Z"
              fill="url(#notebookPage)"
              stroke="#3B2518"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Center binding line + red ribbon */}
            <line x1="88" y1="104" x2="88" y2="136" stroke="#9E6E46" strokeWidth="1.5" />
            <path d="M86 135 V145 L88 142.5 L90 145 V135 Z" fill="#FB7185" />

            {/* Soft handwritten note lines on pages */}
            <g stroke="#9E6E46" strokeWidth="1.3" strokeLinecap="round" opacity="0.58">
              <path d="M53 108 H79" />
              <path d="M53 114 H76" />
              <path d="M53 120 H80" />
              <path d="M96 108 H122" />
              <path d="M97 114 H123" />
              <path d="M97 120 H116" />
            </g>

            {/* Little black paws gripping left side of notebook */}
            <ellipse cx="45" cy="113" rx="6" ry="4.5" fill="#4B3E39" stroke="#1A120E" strokeWidth="1.5" />
            {scene === 1 ? (
              /* Scene 1: Black mouse waves an excited paw pointing up toward the cloud! */
              <ellipse cx="75" cy="96" rx="5.5" ry="4.5" transform="rotate(-25 75 96)" fill="#4B3E39" stroke="#1A120E" strokeWidth="1.5" />
            ) : (
              <ellipse cx="66" cy="133" rx="5.5" ry="4" fill="#4B3E39" stroke="#1A120E" strokeWidth="1.4" />
            )}

            {/* Little white paws gripping right side + holding animated pencil */}
            <ellipse cx="131" cy="113" rx="6" ry="4.5" fill="#FFFFFF" stroke="#3B2518" strokeWidth="1.5" />
            <g
              style={
                reduceMotion
                  ? undefined
                  : { transformOrigin: "108px 112px", animation: "mousePencilWrite 2.5s ease-in-out infinite" }
              }
            >
              <g transform="translate(105, 92) rotate(28)">
                <rect x="0" y="0" width="5.2" height="23" rx="1.6" fill="#FBBF24" stroke="#3B2518" strokeWidth="1.2" />
                <polygon points="0,23 5.2,23 2.6,28.5" fill="#FDE68A" stroke="#3B2518" strokeWidth="1" />
                <circle cx="2.6" cy="27.8" r="1" fill="#3B2518" />
                <rect x="0" y="0" width="5.2" height="4.2" rx="1" fill="#FB7185" stroke="#3B2518" strokeWidth="1" />
              </g>
              <ellipse cx="104" cy="112" rx="5.5" ry="4.2" fill="#FFFFFF" stroke="#3B2518" strokeWidth="1.5" />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}
