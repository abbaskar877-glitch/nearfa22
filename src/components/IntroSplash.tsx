import { useCallback, useEffect, useState } from "react";

const SPLASH_ASSETS = [
  "/assets/splash/headband.png",
  "/assets/splash/earcup-left.png",
  "/assets/splash/earcup-right.png",
  "/assets/splash/sun.png",
  "/assets/splash/hills.png",
  "/assets/splash/road.png",
  "/assets/splash/trees.png",
  "/assets/aistudio/IMG_20261119_053858_854_96cfb314.jpg",
] as const;

interface IntroSplashProps {
  onDone: () => void;
}

export function IntroSplash({ onDone }: IntroSplashProps) {
  const [ready, setReady] = useState(false);
  const [exiting, setExiting] = useState(false);

  const triggerExit = useCallback(() => {
    setExiting((prev) => {
      if (prev) return true;
      window.setTimeout(onDone, 440);
      return true;
    });
  }, [onDone]);

  useEffect(() => {
    let cancelled = false;

    const preload = Promise.all(
      SPLASH_ASSETS.map(
        (src) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              if (typeof img.decode === "function") {
                img.decode().then(() => resolve(), () => resolve());
              } else {
                resolve();
              }
            };
            img.onerror = () => resolve();
            img.src = src;
          }),
      ),
    );

    const safetyTimeout = new Promise<void>((resolve) => window.setTimeout(resolve, 450));

    void Promise.race([preload, safetyTimeout]).then(() => {
      if (!cancelled) setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const holdMs = reduced ? 950 : 3400;
    const timer = window.setTimeout(triggerExit, holdMs);
    return () => window.clearTimeout(timer);
  }, [ready, triggerExit]);

  return (
    <div
      role="dialog"
      aria-label="شاشة بداية التطبيق"
      onClick={triggerExit}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 select-none transition-all duration-450 ease-out ${
        exiting ? "pointer-events-none scale-[1.03] opacity-0" : "opacity-100"
      }`}
      style={{
        background:
          "radial-gradient(circle at 50% 45%, #F6F1E2 0%, #EFE8D3 65%, #E5DCC2 100%)",
      }}
    >
      {/* Emblem Assembly Stage */}
      <div
        className={`relative aspect-square w-[264px] sm:w-[304px] ${
          ready ? "splash-stage-pulse" : "opacity-0"
        }`}
      >
        {/* Cream circular medallion backing */}
        <div
          className={`absolute inset-[1.2%] rounded-full bg-[#F1EAD4] shadow-[0_26px_65px_-22px_rgba(85,100,66,0.28)] ring-1 ring-[#DFD6BA] ${
            ready ? "splash-disc" : ""
          }`}
        />

        {ready && (
          <>
            {/* Background layers appearing behind headphones & sun */}
            <img
              src="/assets/splash/hills.png"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="splash-hills pointer-events-none absolute inset-0 z-10 size-full object-contain"
            />
            <img
              src="/assets/splash/road.png"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="splash-road pointer-events-none absolute inset-0 z-[15] size-full object-contain"
            />
            <img
              src="/assets/splash/trees.png"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="splash-trees pointer-events-none absolute inset-0 z-20 size-full object-contain"
            />

            {/* Sun dropping inside the arch */}
            <img
              src="/assets/splash/sun.png"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="splash-sun pointer-events-none absolute inset-0 z-[25] size-full object-contain"
            />

            {/* Headphones: top headband flying down + left/right earcups rising from below */}
            <img
              src="/assets/splash/headband.png"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="splash-headband pointer-events-none absolute inset-0 z-30 size-full object-contain"
            />
            <img
              src="/assets/splash/earcup-left.png"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="splash-cup-left pointer-events-none absolute inset-0 z-30 size-full object-contain"
            />
            <img
              src="/assets/splash/earcup-right.png"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="splash-cup-right pointer-events-none absolute inset-0 z-30 size-full object-contain"
            />

            {/* Pixel-exact original circular emblem crossfading in once assembled */}
            <img
              src="/assets/aistudio/IMG_20261119_053858_854_96cfb314.jpg"
              alt="شعار التطبيق"
              referrerPolicy="no-referrer"
              className="splash-final-image pointer-events-none absolute inset-0 z-40 size-full object-cover"
              style={{ clipPath: "circle(48.8% at 50% 50.15%)" }}
            />
          </>
        )}
      </div>

      {/* Brand Wordmark */}
      <div
        className={`mt-7 text-center transition-all duration-500 ease-out ${
          ready ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
        }`}
        style={{ transitionDelay: "2150ms" }}
      >
        <h1 dir="ltr" className="text-3xl font-bold tracking-tight text-[#434E33]">nearfa</h1>
        <p className="mt-1.5 text-sm font-medium text-[#6B7657]">
          استمع · اقرأ · تقدّم
        </p>
      </div>

      {/* Subtle Skip Control */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          triggerExit();
        }}
        className="mt-10 min-h-[44px] rounded-xl px-5 py-2 text-xs font-semibold text-[#5E6A4C]/80 transition-colors hover:bg-[#E5DCC2]/60 hover:text-[#434E33]"
      >
        تخطي
      </button>
    </div>
  );
}
