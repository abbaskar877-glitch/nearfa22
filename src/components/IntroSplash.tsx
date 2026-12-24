import { useCallback, useEffect, useState } from "react";
import { assetUrl } from "../lib/assetUrl";

const LOGO_WEBP = assetUrl("/app-logo.webp");
const LOGO_PNG = assetUrl("/app-logo.png");

interface IntroSplashProps {
  onDone: () => void;
}

export function IntroSplash({ onDone }: IntroSplashProps) {
  const [logoSrc, setLogoSrc] = useState(LOGO_WEBP);
  const [exiting, setExiting] = useState(false);

  const triggerExit = useCallback(() => {
    setExiting((prev) => {
      if (prev) return true;
      window.setTimeout(onDone, 360);
      return true;
    });
  }, [onDone]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("nearfa-splash-seen") === "1") {
        onDone();
        return;
      }
      sessionStorage.setItem("nearfa-splash-seen", "1");
    } catch {
      // ignore storage errors
    }
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const holdMs = reduced ? 200 : 420;
    const timer = window.setTimeout(triggerExit, holdMs);
    return () => window.clearTimeout(timer);
  }, [onDone, triggerExit]);

  return (
    <div
      role="dialog"
      aria-label="nearfa"
      onClick={triggerExit}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden px-6 select-none transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        exiting ? "pointer-events-none scale-[1.028] opacity-0" : "opacity-100"
      }`}
      style={{
        background:
          "radial-gradient(circle at 50% 42%, #FCF7EC 0%, #F2E6CD 52%, #DFC8A2 100%)",
      }}
    >
      {/* Crisp layered emblem stage */}
      <div className="relative flex flex-col items-center justify-center">
        <div className="splash-emblem-enter relative aspect-square w-[198px] sm:w-[228px]">
          {/* Subtle architectural concentric ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[10px] rounded-full border border-[#8D592F]/22"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[4px] rounded-full border border-[#FBF3E0]/85"
          />

          {/* Orbital bronze arc with two delicate bead nodes */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 260"
            className="splash-ring-spin pointer-events-none absolute -inset-[18px] size-[calc(100%+36px)]"
          >
            <defs>
              <linearGradient id="nf-orbit-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#EAD2A9" stopOpacity="0.95" />
                <stop offset="48%" stopColor="#A66D3A" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#3F2414" stopOpacity="0.95" />
              </linearGradient>
            </defs>
            <circle
              cx="130"
              cy="130"
              r="122"
              fill="none"
              stroke="url(#nf-orbit-grad)"
              strokeWidth="1.6"
              strokeDasharray="248 135 248 135"
              strokeLinecap="round"
            />
            <circle cx="130" cy="8" r="3" fill="#A66D3A" />
            <circle cx="130" cy="252" r="2.6" fill="#4B2B17" />
          </svg>

          {/* Clean circular ceramic medallion */}
          <div className="relative size-full overflow-hidden rounded-full bg-[#F3EBD6] shadow-[0_24px_52px_-20px_rgba(58,33,17,0.44),0_6px_18px_-6px_rgba(128,82,42,0.28)] ring-[2px] ring-[#FBF5E6]">
            <img
              src={logoSrc}
              alt="nearfa"
              draggable={false}
              fetchPriority="high"
              onError={() => {
                if (logoSrc !== LOGO_PNG) setLogoSrc(LOGO_PNG);
              }}
              className="block size-full scale-[1.01] object-cover"
            />

            {/* Single silky diagonal light sweep */}
            <div
              aria-hidden="true"
              className="splash-shimmer pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(112deg, transparent 30%, rgba(255,249,235,0.5) 48%, rgba(212,165,108,0.16) 57%, transparent 72%)",
              }}
            />
          </div>
        </div>

        {/* Tall high-contrast cream & espresso wordmark — ONLY the app name */}
        <div className="splash-wordmark-enter mt-9 flex flex-col items-center">
          <span
            dir="ltr"
            className="relative block bg-clip-text text-center text-[52px] leading-none font-bold text-transparent sm:text-[64px]"
            style={{
              fontFamily: "'Cormorant Garamond', 'Amiri', Georgia, serif",
              backgroundImage:
                "linear-gradient(180deg, #3A2011 0%, #864E25 32%, #DFB780 54%, #F8EAD0 62%, #9A5F30 78%, #2E180B 100%)",
              filter: "drop-shadow(0 1px 0 rgba(255,249,235,0.58)) drop-shadow(0 9px 18px rgba(56,31,15,0.26))",
              letterSpacing: "0.26em",
              paddingInlineStart: "0.26em",
              transform: "scaleY(1.36)",
              transformOrigin: "center top",
            }}
          >
            nearfa
          </span>

          {/* Tapered cream-bronze ornament hairline with tiny center diamond */}
          <div className="splash-line-expand mt-7 flex items-center justify-center gap-2">
            <span
              aria-hidden="true"
              className="h-[1.2px] w-14 rounded-full sm:w-18"
              style={{
                background: "linear-gradient(90deg, transparent 0%, #8D592F 100%)",
              }}
            />
            <span
              aria-hidden="true"
              className="size-1.5 rotate-45 rounded-[1px] bg-gradient-to-br from-[#F4DFBA] to-[#5B351D]"
            />
            <span
              aria-hidden="true"
              className="h-[1.2px] w-14 rounded-full sm:w-18"
              style={{
                background: "linear-gradient(90deg, #8D592F 0%, transparent 100%)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
