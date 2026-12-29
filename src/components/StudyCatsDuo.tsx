import { useEffect, useState } from "react";
import { MascotBallSvg, type MascotExpression } from "./MascotBall";
import { cn } from "../lib/utils";

export interface StudyCatsDuoProps {
  /** Increments when the user taps the cloud so both cats react with a new pose immediately */
  pulseKey?: number;
  reduceMotion?: boolean;
  className?: string;
}

interface CatSceneConfig {
  ranExpr: MascotExpression;
  ramoExpr: MascotExpression;
  ranBlink?: boolean;
  ramoBlink?: boolean;
  ranGazeX: number;
  ramoGazeX: number;
  ranY: number;
  ramoY: number;
  ranRot: number;
  ramoRot: number;
  ranLeftArmDeg: number;
  ranRightArmDeg: number;
  ramoLeftArmDeg: number;
  ramoRightArmDeg: number;
}

const CAT_SCENES: CatSceneConfig[] = [
  {
    ranExpr: "happy_wink",
    ramoExpr: "normal",
    ranGazeX: -2.2,
    ramoGazeX: -1.8,
    ranY: -2,
    ramoY: 0,
    ranRot: -4,
    ramoRot: 3,
    ranLeftArmDeg: -58,
    ranRightArmDeg: 18,
    ramoLeftArmDeg: -28,
    ramoRightArmDeg: 24,
  },
  {
    ranExpr: "happy_arcs",
    ramoExpr: "happy_wink",
    ranGazeX: -1.5,
    ramoGazeX: -2.2,
    ranY: 0,
    ramoY: -3,
    ranRot: 3,
    ramoRot: -5,
    ranLeftArmDeg: -36,
    ranRightArmDeg: 44,
    ramoLeftArmDeg: -66,
    ramoRightArmDeg: 22,
  },
  {
    ranExpr: "surprised",
    ramoExpr: "happy_arcs",
    ranGazeX: -2.4,
    ramoGazeX: -1.5,
    ranY: -3,
    ramoY: 0,
    ranRot: -5,
    ramoRot: 4,
    ranLeftArmDeg: -72,
    ranRightArmDeg: 52,
    ramoLeftArmDeg: -42,
    ramoRightArmDeg: 46,
  },
];

/**
 * Animated Ran (White Sphere Cat) & Ramo (Dark Navy/Black Sphere Cat) beside the «تعلّم بأن» cloud.
 * Matches the exact spherical cats paired beside the Oxford Path hero card, rendered cleanly with
 * GPU compositor motion, natural blinking, grounded contact shadows, and interactive pose shifts.
 */
export function StudyCatsDuo({
  pulseKey = 0,
  reduceMotion = false,
  className,
}: StudyCatsDuoProps) {
  const [autoScene, setAutoScene] = useState(0);
  const [blinkPair, setBlinkPair] = useState<[boolean, boolean]>([false, false]);

  useEffect(() => {
    if (reduceMotion) return;
    const id = window.setInterval(() => {
      setAutoScene((prev) => (prev + 1) % CAT_SCENES.length);
    }, 4800);
    return () => window.clearInterval(id);
  }, [reduceMotion]);

  useEffect(() => {
    if (reduceMotion) return;
    let alive = true;
    let t1 = 0;
    let t2 = 0;
    const loop = () => {
      t1 = window.setTimeout(() => {
        if (!alive) return;
        setBlinkPair([true, false]);
        t2 = window.setTimeout(() => {
          if (!alive) return;
          setBlinkPair([false, true]);
          window.setTimeout(() => {
            if (!alive) return;
            setBlinkPair([false, false]);
            loop();
          }, 120);
        }, 120);
      }, 3100 + Math.random() * 2200);
    };
    loop();
    return () => {
      alive = false;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [reduceMotion]);

  const scene = CAT_SCENES[(autoScene + pulseKey) % CAT_SCENES.length];

  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className={cn(
        "relative flex select-none items-end justify-center overflow-visible",
        className,
      )}
    >
      <style>{`
        @keyframes catFloatRan {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50% { transform: translate3d(0, -3.5px, 0) rotate(-2deg); }
        }
        @keyframes catFloatRamo {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50% { transform: translate3d(0, -4px, 0) rotate(2.5deg); }
        }
      `}</style>

      {/* Soft ambient grounded shadows under both cats */}
      <div
        className="pointer-events-none absolute bottom-[3px] left-[10%] h-[8px] w-[38%] rounded-full bg-[#3B2518]/18"
      />
      <div
        className="pointer-events-none absolute bottom-[2px] right-[8%] h-[8px] w-[40%] rounded-full bg-[#0E101E]/24"
      />

      {/* Left Cat: Ran (White Spherical Cat) */}
      <div
        className="relative z-10 -mr-2.5 h-[68px] w-[68px] transition-transform duration-300 sm:h-[84px] sm:w-[84px]"
        style={{
          transform: `translate3d(0, ${scene.ranY}px, 0) rotate(${scene.ranRot}deg)`,
          filter: "drop-shadow(0 5px 10px rgba(59, 37, 24, 0.16))",
        }}
      >
        <div
          className="size-full"
          style={
            reduceMotion
              ? undefined
              : { animation: "catFloatRan 3.1s ease-in-out infinite" }
          }
        >
          <MascotBallSvg
            variant="white"
            expression={scene.ranExpr}
            blink={blinkPair[0]}
            gazeX={scene.ranGazeX}
            gazeY={-0.6}
            leftArmDeg={scene.ranLeftArmDeg}
            rightArmDeg={scene.ranRightArmDeg}
          />
        </div>
      </div>

      {/* Right Cat: Ramo (Dark Navy / Black Spherical Cat) */}
      <div
        className="relative z-20 -ml-2.5 h-[74px] w-[74px] transition-transform duration-300 sm:h-[90px] sm:w-[90px]"
        style={{
          transform: `translate3d(0, ${scene.ramoY}px, 0) rotate(${scene.ramoRot}deg)`,
          filter: "drop-shadow(0 6px 11px rgba(8, 9, 18, 0.24))",
        }}
      >
        <div
          className="size-full"
          style={
            reduceMotion
              ? undefined
              : { animation: "catFloatRamo 2.9s ease-in-out 0.35s infinite" }
          }
        >
          <MascotBallSvg
            variant="navy"
            expression={scene.ramoExpr}
            blink={blinkPair[1]}
            gazeX={scene.ramoGazeX}
            gazeY={-0.4}
            leftArmDeg={scene.ramoLeftArmDeg}
            rightArmDeg={scene.ramoRightArmDeg}
          />
        </div>
      </div>
    </div>
  );
}
