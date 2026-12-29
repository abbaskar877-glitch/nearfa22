import { useCallback, useEffect, useRef, useState } from "react";
import { MascotBall } from "./MascotBall";
import { cn } from "../lib/utils";

const CHEER_MESSAGES = [
  "أهلاً بك في نيرفا!",
  "نحفظ كلمات اليوم!",
  "أحسنت! واصل التدرّب",
  "حماسك رائع اليوم",
  "هيا نتعلّم سوا",
] as const;

/**
 * Playful top-header runner powered by the reusable 3D spherical `<MascotBall />`.
 * Rolls smoothly back and forth inside its top lane with real wheel rotation,
 * grounded shadow tracking, breathing, blinking, and elastic tap/wink jumps.
 */
export function NearfaCatRunner({
  size = 50,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const [bubble, setBubble] = useState<string | null>(null);
  const idxRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleTap = useCallback(() => {
    const msg = CHEER_MESSAGES[idxRef.current % CHEER_MESSAGES.length];
    idxRef.current += 1;
    setBubble(msg);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setBubble(null), 1900);
  }, []);

  return (
    <div
      dir="ltr"
      className={cn(
        "relative flex h-[64px] w-[108px] shrink-0 items-end overflow-visible sm:w-[132px]",
        className,
      )}
    >
      {bubble && (
        <span
          dir="rtl"
          className="pointer-events-none absolute -top-6 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/25 bg-[#0E101E] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-md"
        >
          {bubble}
        </span>
      )}
      <MascotBall
        size={size}
        mode="roll"
        onTap={handleTap}
        label="نيرفا — اضغط للعب"
        className="w-full"
      />
    </div>
  );
}
