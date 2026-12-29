import React, { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { cn } from "../lib/utils";
import { MascotBallSvg, type MascotBallVariant, type MascotExpression } from "./MascotBall";

type WaveMascotState =
  | "roll_wave"
  | "sprint"
  | "hop_series"
  | "peek"
  | "flip_jump"
  | "stargaze"
  | "point_cta"
  | "belly_slide"
  | "wiggle"
  | "dizzy"
  | "sleep"
  | "wake_stretch"
  | "play_tap"
  | "play_combo";

const RANDOM_BEHAVIOR_POOL: WaveMascotState[] = [
  "roll_wave",
  "sprint",
  "hop_series",
  "peek",
  "flip_jump",
  "stargaze",
  "point_cta",
  "belly_slide",
  "wiggle",
  "dizzy",
  "sleep",
];

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: "dot" | "star" | "heart";
  size: number;
}

export interface WaveCatActorProps {
  /** Color theme: "navy" for رامو (Ramo) or "white" for رآن (Ran) */
  variant: MascotBallVariant;
  /** Accessible button label */
  label: string;
  /** Parent card stage element ref for pixel measurements */
  stageRef: RefObject<HTMLDivElement | null>;
  /** Upper golden silk wave SVG path ref */
  upperPathRef: RefObject<SVGPathElement | null>;
  /** Lower golden silk wave SVG path ref */
  lowerPathRef: RefObject<SVGPathElement | null>;
  /** SVG viewBox dimensions matching the golden ribbon canvas */
  vbW: number;
  vbH: number;
  /** Starting wave preference */
  initialWave: "upper" | "lower";
  /** Starting behavior */
  initialBehavior: WaveMascotState;
  /** Starting normalized progress along the curve */
  initialU: number;
  /** Slight wave bias so Ramo & Ran stay playfully spread apart */
  preferWave: "upper" | "lower";
  /** Stacking layer */
  zIndex?: number;
  /** Respect user prefers-reduced-motion */
  reduceMotion?: boolean;
}

/**
 * Self-contained living 3D spherical cat actor playing along the Oxford Path golden silk waves.
 * Drives both **رامو** (dark navy) and **رآن** (identical size/shape in pearl white) with
 * independent 12-behavior smart-randomized state machines and touch/click combos.
 */
export function WaveCatActor({
  variant,
  label,
  stageRef,
  upperPathRef,
  lowerPathRef,
  vbW,
  vbH,
  initialWave,
  initialBehavior,
  initialU,
  preferWave,
  zIndex = 20,
  reduceMotion = false,
}: WaveCatActorProps) {
  const isWhite = variant === "white";

  const mascotPosRef = useRef<HTMLButtonElement | null>(null);
  const mascotSpinRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const pupilsRef = useRef<SVGGElement | null>(null);
  const armsRef = useRef<SVGGElement | null>(null);
  const legsRef = useRef<SVGGElement | null>(null);
  const sparklesRef = useRef<SVGGElement | null>(null);
  const zzzRef = useRef<HTMLDivElement | null>(null);

  const [expression, setExpression] = useState<MascotExpression>("normal");
  const [isSleepingUi, setIsSleepingUi] = useState(false);
  const [blink, setBlink] = useState(false);
  const exprRef = useRef<MascotExpression>("normal");

  const pressedRef = useRef(false);
  const pressStartAtRef = useRef(0);
  const lastTapAtRef = useRef(0);
  const comboToggleRef = useRef(false);

  const setExprSafe = useCallback((next: MascotExpression) => {
    if (exprRef.current !== next) {
      exprRef.current = next;
      setExpression(next);
    }
  }, []);

  const physRef = useRef({
    state: initialBehavior,
    prevState: initialBehavior,
    stateStartAt: 0,
    stateEndsAt: 0,
    wave: initialWave,
    u: initialU,
    uDir: (isWhite ? -1 : 1) as 1 | -1,
    speed: 0.17,
    rotDeg: 0,
    tiltDeg: 0,
    skewDeg: 0,
    flipTargetDeg: 0,
    flipActive: false,
    dizzyBaseDeg: 0,
    jumpY: 0,
    jumpVy: 0,
    sx: 1,
    sy: 1,
    vsx: 0,
    vsy: 0,
    opacity: 1,
    gazeX: 0,
    gazeY: 0,
    lastPxX: isWhite ? 92 : 112,
    lastPxY: isWhite ? 176 : 112,
    hopsDone: 0,
    nextHopAt: 0,
    peekStage: 0,
    pounceDone: false,
    sparkleTimer: 0,
    nextSparkleIdx: 0,
    comboFlip: false,
  });

  const particlePoolRef = useRef<BurstParticle[]>(
    Array.from({ length: 12 }, () => ({
      x: -99,
      y: -99,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.7,
      kind: "dot",
      size: 2,
    })),
  );

  const spawnParticle = useCallback(
    (xVb: number, yVb: number, kind: BurstParticle["kind"], vx = 0, vy = -12, size = 2.4) => {
      const pool = particlePoolRef.current;
      const p = physRef.current;
      const slot = pool[p.nextSparkleIdx % pool.length];
      p.nextSparkleIdx += 1;
      slot.x = xVb;
      slot.y = yVb;
      slot.vx = vx;
      slot.vy = vy;
      slot.life = kind === "dot" ? 0.62 : 0.92;
      slot.maxLife = slot.life;
      slot.kind = kind;
      slot.size = size;
    },
    [],
  );

  const spawnBurst = useCallback(
    (count: number, includeHearts: boolean) => {
      const stageEl = stageRef.current;
      if (!stageEl) return;
      const p = physRef.current;
      const sxVb = (p.lastPxX / (stageEl.clientWidth || 360)) * vbW;
      const syVb = ((p.lastPxY - 26) / (stageEl.clientHeight || 224)) * vbH;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const spd = 22 + Math.random() * 24;
        const kind: BurstParticle["kind"] =
          includeHearts && i % 2 === 0 ? "heart" : "star";
        spawnParticle(
          sxVb + Math.cos(ang) * 8,
          syVb + Math.sin(ang) * 6,
          kind,
          Math.cos(ang) * spd,
          Math.sin(ang) * spd - 14,
          kind === "heart" ? 4.4 : 4.2,
        );
      }
    },
    [spawnParticle, stageRef, vbH, vbW],
  );

  // Periodic natural blink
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
        }, 145);
      }, 2600 + Math.random() * 2400);
    };
    schedule();
    return () => {
      alive = false;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const pickWave = useCallback(
    (hint?: "upper" | "lower") => {
      if (hint) return Math.random() < 0.7 ? preferWave : hint;
      return Math.random() < 0.68 ? preferWave : preferWave === "upper" ? "lower" : "upper";
    },
    [preferWave],
  );

  const enterState = useCallback(
    (now: number, next: WaveMascotState) => {
      const p = physRef.current;
      p.prevState = p.state;
      p.state = next;
      p.stateStartAt = now;
      p.flipActive = false;
      p.hopsDone = 0;
      p.peekStage = 0;
      p.pounceDone = false;
      p.opacity = 1;
      setIsSleepingUi(next === "sleep");

      switch (next) {
        case "roll_wave":
          p.wave = pickWave();
          p.u = p.wave === "upper" ? 0.08 : 0.14;
          p.uDir = 1;
          p.speed = 0.16 + Math.random() * 0.04;
          p.stateEndsAt = now + 3800;
          setExprSafe("normal");
          break;
        case "sprint":
          p.wave = "lower";
          p.u = Math.max(0.12, Math.min(0.68, p.u));
          p.uDir = Math.random() > 0.5 ? 1 : -1;
          p.speed = 0.42;
          p.stateEndsAt = now + 3700;
          setExprSafe("normal");
          break;
        case "hop_series":
          p.wave = pickWave();
          p.u = p.wave === "upper" ? 0.14 : 0.16;
          p.uDir = 1;
          p.speed = 0.14;
          p.nextHopAt = now + 220;
          p.stateEndsAt = now + 3600;
          setExprSafe("happy_arcs");
          break;
        case "peek":
          p.wave = "upper";
          p.u = 0.07;
          p.stateEndsAt = now + 3400;
          setExprSafe("normal");
          break;
        case "flip_jump":
          p.wave = pickWave();
          p.u = p.wave === "upper" ? 0.36 : 0.44;
          p.sx = 1.18;
          p.sy = 0.82;
          p.flipActive = true;
          p.flipTargetDeg = Math.round(p.rotDeg / 360) * 360 + 360;
          p.stateEndsAt = now + 1950;
          p.nextHopAt = now + 160;
          setExprSafe("happy_arcs");
          break;
        case "stargaze":
          p.wave = pickWave();
          p.u = p.wave === "upper" ? 0.4 : 0.34;
          p.stateEndsAt = now + 3500;
          setExprSafe("normal");
          break;
        case "point_cta":
          p.wave = "lower";
          p.u = 0.62;
          p.stateEndsAt = now + 3300;
          setExprSafe("normal");
          break;
        case "belly_slide":
          p.wave = "upper";
          p.u = 0.06;
          p.uDir = 1;
          p.speed = 0.32;
          p.stateEndsAt = now + 2600;
          setExprSafe("happy_arcs");
          break;
        case "wiggle":
          p.wave = pickWave();
          p.u = p.wave === "lower" ? 0.34 : 0.3;
          p.stateEndsAt = now + 2500;
          setExprSafe("happy_arcs");
          break;
        case "dizzy":
          p.dizzyBaseDeg = p.rotDeg;
          p.stateEndsAt = now + 3200;
          setExprSafe("normal");
          break;
        case "sleep":
          p.wave = pickWave();
          p.u = p.wave === "lower" ? 0.24 : 0.28;
          p.stateEndsAt = now + 4500;
          setExprSafe("sleep");
          break;
        case "wake_stretch":
          p.stateEndsAt = now + 2400;
          setExprSafe("yawn");
          break;
        case "play_tap":
          p.stateEndsAt = now + 1300;
          p.jumpVy = -350;
          p.sx = 0.84;
          p.sy = 1.22;
          setExprSafe("surprised");
          spawnBurst(7, isWhite);
          break;
        case "play_combo":
          p.comboFlip = comboToggleRef.current;
          comboToggleRef.current = !comboToggleRef.current;
          p.stateEndsAt = now + 1500;
          p.jumpVy = p.comboFlip ? -380 : -290;
          p.sx = 0.82;
          p.sy = 1.22;
          if (p.comboFlip) {
            p.flipActive = true;
            p.flipTargetDeg = Math.round(p.rotDeg / 360) * 360 + 360;
          }
          setExprSafe("happy_arcs");
          spawnBurst(10, true);
          break;
      }
    },
    [isWhite, pickWave, setExprSafe, spawnBurst],
  );

  const pickNextBehavior = useCallback(
    (now: number) => {
      const current = physRef.current.state;
      if (current === "sleep") {
        enterState(now, "wake_stretch");
        return;
      }
      const candidates = RANDOM_BEHAVIOR_POOL.filter((s) => s !== current);
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      enterState(now, next);
    },
    [enterState],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    let rafId = 0;
    let lastTs = performance.now();
    const startTs = lastTs;
    enterState(lastTs, initialBehavior);
    // Keep starting wave/position distinct for Ramo vs Ran
    physRef.current.wave = initialWave;
    physRef.current.u = initialU;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden) {
        lastTs = now;
        return;
      }
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const elapsed = (now - startTs) / 1000 + (isWhite ? 1.9 : 0);

      const stageEl = stageRef.current;
      const upperEl = upperPathRef.current;
      const lowerEl = lowerPathRef.current;
      if (!stageEl || !upperEl || !lowerEl) return;

      const w = stageEl.clientWidth || 360;
      const h = stageEl.clientHeight || 224;
      // EXACT same size for Ramo and Ran!
      const ballSize = w < 420 ? 48 : 56;
      const radius = ballSize * 0.44;
      const p = physRef.current;
      const stateAge = (now - p.stateStartAt) / 1000;

      if (!reduceMotion && now >= p.stateEndsAt && !pressedRef.current) {
        pickNextBehavior(now);
      }

      const activePath = p.wave === "upper" ? upperEl : lowerEl;
      const totalLen = activePath.getTotalLength();

      let deltaArcPx = 0;
      let targetTilt = 0;
      let targetSkew = 0;
      let targetOpacity = 1;
      let targetSx = 1 - (reduceMotion ? 0 : Math.sin(elapsed * 2.8) * 0.024);
      let targetSy = 1 + (reduceMotion ? 0 : Math.sin(elapsed * 2.8) * 0.028);
      let targetGazeX = 0;
      let targetGazeY = 0;
      let customRotHandled = false;
      let armSwingDeg = Math.sin(elapsed * 3.4) * 3.5;
      let armScale = 1;
      let legScaleY = 1;

      if (!reduceMotion && !pressedRef.current) {
        switch (p.state) {
          case "roll_wave": {
            const prevU = p.u;
            p.u += p.uDir * p.speed * dt;
            if (p.u >= 0.56) {
              p.u = 0.56;
              p.uDir = -1;
            } else if (p.u <= 0.08) {
              p.u = 0.08;
              p.uDir = 1;
            }
            deltaArcPx = (p.u - prevU) * totalLen * (w / vbW);
            targetGazeX = p.uDir * 2.2;
            armScale = 0.85;
            legScaleY = 0.8;
            p.sparkleTimer += dt;
            if (p.sparkleTimer > 0.16) {
              p.sparkleTimer = 0;
              const pt = activePath.getPointAtLength(p.u * totalLen);
              spawnParticle(
                pt.x + (Math.random() - 0.5) * 12,
                pt.y + (Math.random() - 0.5) * 8,
                "dot",
                0,
                -10,
                1.8 + Math.random() * 1.4,
              );
            }
            break;
          }
          case "sprint": {
            const prevU = p.u;
            p.u += p.uDir * p.speed * dt;
            if (p.u >= 0.78) {
              p.u = 0.78;
              p.uDir = -1;
              p.sx = 0.86;
              p.sy = 1.14;
            } else if (p.u <= 0.1) {
              p.u = 0.1;
              p.uDir = 1;
              p.sx = 0.86;
              p.sy = 1.14;
            }
            deltaArcPx = (p.u - prevU) * totalLen * (w / vbW);
            targetTilt = p.uDir * 10;
            targetSx = 1 + Math.sin(elapsed * 14) * 0.07;
            targetSy = 1 - Math.sin(elapsed * 14) * 0.07;
            targetGazeX = p.uDir * 3;
            armSwingDeg = Math.sin(elapsed * 18) * 18;
            legScaleY = 0.9 + Math.sin(elapsed * 18) * 0.22;
            p.sparkleTimer += dt;
            if (p.sparkleTimer > 0.14) {
              p.sparkleTimer = 0;
              const pt = activePath.getPointAtLength(p.u * totalLen);
              spawnParticle(pt.x - p.uDir * 10, pt.y + 4, "dot", -p.uDir * 14, -12, 2.2);
            }
            break;
          }
          case "hop_series": {
            const prevU = p.u;
            p.u = Math.min(0.66, p.u + p.speed * dt);
            deltaArcPx = (p.u - prevU) * totalLen * (w / vbW) * 0.35;
            if (p.jumpY === 0 && now >= p.nextHopAt && p.hopsDone < 4) {
              p.jumpVy = -265 - Math.random() * 50;
              p.sx = 0.85;
              p.sy = 1.18;
              p.hopsDone += 1;
              p.nextHopAt = now + 760;
            }
            armSwingDeg = p.jumpY < -4 ? -18 : 6;
            break;
          }
          case "peek": {
            if (stateAge < 0.7) {
              targetOpacity = 0.45;
              targetSy = 0.78;
              targetSx = 1.12;
              targetTilt = -12;
              targetGazeX = 3.2;
            } else if (stateAge < 2.2) {
              targetOpacity = 0.88;
              targetSy = 0.94;
              targetTilt = 8;
              targetGazeX = 3.5;
            } else if (stateAge < 2.35 && p.peekStage === 0) {
              p.peekStage = 1;
              p.jumpVy = -260;
              setExprSafe("happy_wink");
              spawnBurst(5, isWhite);
            }
            break;
          }
          case "flip_jump": {
            if (p.flipActive && now >= p.nextHopAt && p.jumpY === 0 && stateAge < 0.5) {
              p.jumpVy = -375;
              p.sx = 0.82;
              p.sy = 1.2;
            }
            if (p.flipActive && p.jumpY < -4) {
              p.rotDeg += (p.flipTargetDeg - p.rotDeg) * Math.min(1, dt * 8.5);
              customRotHandled = true;
              armScale = 0.78;
              legScaleY = 0.75;
            } else if (stateAge > 0.75) {
              setExprSafe("happy_wink");
            }
            break;
          }
          case "stargaze": {
            targetTilt = -10 + Math.sin(elapsed * 1.3) * 3;
            targetGazeX = 1.2;
            targetGazeY = -3.4;
            break;
          }
          case "point_cta": {
            p.u += (0.62 - p.u) * Math.min(1, dt * 3.5);
            targetTilt = 11 + Math.sin(elapsed * 4.5) * 4;
            targetGazeX = 3.8;
            targetGazeY = 1.2;
            armSwingDeg = -18 + Math.sin(elapsed * 7) * 8;
            if (stateAge > 1.2 && stateAge < 1.32 && p.jumpY === 0) {
              p.jumpVy = -180;
            }
            break;
          }
          case "belly_slide": {
            const prevU = p.u;
            p.u = Math.min(0.62, p.u + p.speed * dt);
            deltaArcPx = (p.u - prevU) * totalLen * (w / vbW) * 0.08;
            targetSx = 1.2;
            targetSy = 0.79;
            targetTilt = 15;
            armScale = 0.85;
            legScaleY = 0.65;
            p.sparkleTimer += dt;
            if (p.sparkleTimer > 0.12) {
              p.sparkleTimer = 0;
              const pt = activePath.getPointAtLength(p.u * totalLen);
              spawnParticle(pt.x - 10, pt.y + 5, "dot", -16, -6, 2);
            }
            break;
          }
          case "wiggle": {
            if (stateAge < 1.55) {
              targetSkew = Math.sin(elapsed * 26) * 9.5;
              targetTilt = Math.sin(elapsed * 26) * 6;
              targetSx = 1.1 + Math.sin(elapsed * 26) * 0.04;
              targetSy = 0.88 - Math.sin(elapsed * 26) * 0.04;
              armSwingDeg = Math.sin(elapsed * 26) * 14;
            } else if (!p.pounceDone) {
              p.pounceDone = true;
              p.jumpVy = -260;
              p.u = Math.min(0.68, p.u + 0.1);
              p.sx = 0.84;
              p.sy = 1.18;
              setExprSafe("happy_wink");
              spawnBurst(4, isWhite);
            }
            break;
          }
          case "dizzy": {
            if (stateAge < 1.05) {
              const spinProgress = Math.min(1, stateAge / 1.05);
              const eased = 1 - Math.pow(1 - spinProgress, 2.2);
              p.rotDeg = p.dizzyBaseDeg + eased * 720;
              customRotHandled = true;
            } else if (stateAge < 2.45) {
              setExprSafe("dizzy");
              targetTilt = Math.sin(elapsed * 12) * 11;
              targetSkew = Math.sin(elapsed * 12) * 5;
            } else {
              setExprSafe("happy_wink");
              targetTilt = Math.sin(elapsed * 22) * 4;
            }
            break;
          }
          case "sleep": {
            const sb = Math.sin(elapsed * 1.9);
            targetSx = 1.09 + sb * 0.032;
            targetSy = 0.85 - sb * 0.028;
            targetTilt = isWhite ? 6 : -6;
            armScale = 0.88;
            legScaleY = 0.7;
            break;
          }
          case "wake_stretch": {
            if (stateAge < 1.2) {
              targetSx = 0.84;
              targetSy = 1.2;
              armSwingDeg = -22;
              setExprSafe("yawn");
            } else if (stateAge < 1.9) {
              targetTilt = Math.sin(elapsed * 28) * 8;
              setExprSafe("normal");
            } else if (!p.pounceDone) {
              p.pounceDone = true;
              p.jumpVy = -245;
              setExprSafe("happy_wink");
            }
            break;
          }
          case "play_tap": {
            if (stateAge > 0.22) {
              setExprSafe("happy_wink");
            }
            break;
          }
          case "play_combo": {
            if (p.comboFlip && p.jumpY < -4) {
              p.rotDeg += (p.flipTargetDeg - p.rotDeg) * Math.min(1, dt * 9);
              customRotHandled = true;
            } else if (!p.comboFlip) {
              targetSkew = Math.sin(elapsed * 28) * 10;
              targetTilt = Math.sin(elapsed * 28) * 7;
            }
            break;
          }
        }
      }

      if (pressedRef.current) {
        targetSx = 1.22;
        targetSy = 0.78;
        setExprSafe("squint");
      }

      // STRICT SAFE ZONE: stay strictly in the open left/bottom golden wave margin
      const pt = activePath.getPointAtLength(Math.max(0, Math.min(1, p.u)) * totalLen);
      const safeLeft = ballSize * 0.5 + 10;
      const safeRight = Math.max(safeLeft + 32, Math.min(w * 0.49, w - 186));
      const rawX = (pt.x / vbW) * w;
      const rawY = (pt.y / vbH) * h;

      const targetPxX = Math.max(safeLeft, Math.min(safeRight, rawX));
      const targetPxY = Math.max(ballSize * 0.7 + 10, Math.min(h - 14, rawY));

      p.lastPxX += (targetPxX - p.lastPxX) * Math.min(1, dt * 9);
      p.lastPxY += (targetPxY - p.lastPxY) * Math.min(1, dt * 9);

      if (!customRotHandled) {
        if (Math.abs(deltaArcPx) > 0.05) {
          p.rotDeg += (deltaArcPx / radius) * (180 / Math.PI);
        } else {
          const nearestTurn = Math.round(p.rotDeg / 360) * 360;
          p.rotDeg += (nearestTurn - p.rotDeg) * Math.min(1, dt * 6.5);
        }
      }

      if (!pressedRef.current && (p.jumpY < 0 || p.jumpVy < 0)) {
        p.jumpVy += 1080 * dt;
        p.jumpY += p.jumpVy * dt;
        if (p.jumpY >= 0) {
          const impact = Math.abs(p.jumpVy);
          p.jumpY = 0;
          if (impact > 165) {
            p.sx = Math.min(1.24, 1 + impact / 1380);
            p.sy = Math.max(0.76, 1 - impact / 1500);
            p.jumpVy = impact > 290 ? -impact * 0.26 : 0;
          } else {
            p.jumpVy = 0;
          }
        }
      }

      const k = pressedRef.current ? 240 : 205;
      const damp = pressedRef.current ? 19 : 15;
      p.vsx += ((targetSx - p.sx) * k - p.vsx * damp) * dt;
      p.vsy += ((targetSy - p.sy) * k - p.vsy * damp) * dt;
      p.sx += p.vsx * dt;
      p.sy += p.vsy * dt;
      p.tiltDeg += (targetTilt - p.tiltDeg) * Math.min(1, dt * 8);
      p.skewDeg += (targetSkew - p.skewDeg) * Math.min(1, dt * 12);
      p.opacity += (targetOpacity - p.opacity) * Math.min(1, dt * 7);
      p.gazeX += (targetGazeX - p.gazeX) * Math.min(1, dt * 7);
      p.gazeY += (targetGazeY - p.gazeY) * Math.min(1, dt * 7);

      const peekDrop =
        p.state === "peek" && stateAge < 0.7 ? 12 : p.state === "peek" && stateAge < 2.2 ? 5 : 0;
      const posY = p.lastPxY + p.jumpY + peekDrop - ballSize;
      const posX = p.lastPxX - ballSize * 0.5;
      const airHeight = Math.max(0, -p.jumpY);
      const heightRatio = Math.min(1, airHeight / 58);

      if (mascotPosRef.current) {
        mascotPosRef.current.style.width = `${ballSize}px`;
        mascotPosRef.current.style.height = `${ballSize}px`;
        mascotPosRef.current.style.transform = `translate3d(${posX.toFixed(1)}px, ${posY.toFixed(1)}px, 0) scale(${p.sx.toFixed(3)}, ${p.sy.toFixed(3)}) skewX(${p.skewDeg.toFixed(1)}deg)`;
        mascotPosRef.current.style.opacity = p.opacity.toFixed(3);
      }
      if (mascotSpinRef.current) {
        mascotSpinRef.current.style.transform = `rotate(${(p.rotDeg + p.tiltDeg).toFixed(1)}deg)`;
      }
      if (shadowRef.current) {
        shadowRef.current.style.width = `${Math.round(ballSize * 0.72)}px`;
        shadowRef.current.style.transform = `translate3d(${(posX + ballSize * 0.14).toFixed(1)}px, ${(p.lastPxY - 5).toFixed(1)}px, 0) scale(${((pressedRef.current ? 1.22 : 1) * (1 - heightRatio * 0.48)).toFixed(3)}, ${(1 - heightRatio * 0.42).toFixed(3)})`;
        shadowRef.current.style.opacity = (
          (pressedRef.current ? 0.4 : 0.28) *
          (1 - heightRatio * 0.65) *
          p.opacity
        ).toFixed(3);
      }
      if (pupilsRef.current) {
        pupilsRef.current.style.transform = `translate3d(${p.gazeX.toFixed(2)}px, ${p.gazeY.toFixed(2)}px, 0)`;
      }
      if (armsRef.current) {
        armsRef.current.style.transform = `scale(${armScale.toFixed(3)}) rotate(${armSwingDeg.toFixed(1)}deg)`;
      }
      if (legsRef.current) {
        legsRef.current.style.transform = `scaleY(${legScaleY.toFixed(3)})`;
      }
      if (zzzRef.current) {
        zzzRef.current.style.transform = `translate3d(${(posX + ballSize * 0.66).toFixed(1)}px, ${(posY - 12).toFixed(1)}px, 0)`;
      }

      const spGroup = sparklesRef.current;
      if (spGroup) {
        const children = spGroup.children;
        for (let i = 0; i < particlePoolRef.current.length; i++) {
          const sp = particlePoolRef.current[i];
          const el = children[i] as SVGGElement | undefined;
          if (!el) continue;
          if (sp.life > 0) {
            sp.life = Math.max(0, sp.life - dt);
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.vy += 22 * dt;
            const alpha = sp.life / sp.maxLife;
            const scale =
              (0.45 + alpha * 0.65) * (sp.kind === "dot" ? sp.size / 2.2 : sp.size / 4.2);
            el.setAttribute("opacity", (alpha * 0.92).toFixed(2));
            el.setAttribute(
              "transform",
              `translate(${sp.x.toFixed(1)} ${sp.y.toFixed(1)}) scale(${scale.toFixed(2)})`,
            );
            const dotEl = el.children[0];
            const starEl = el.children[1];
            const heartEl = el.children[2];
            if (dotEl && starEl && heartEl) {
              dotEl.setAttribute("opacity", sp.kind === "dot" ? "1" : "0");
              starEl.setAttribute("opacity", sp.kind === "star" ? "1" : "0");
              heartEl.setAttribute("opacity", sp.kind === "heart" ? "1" : "0");
            }
          } else {
            el.setAttribute("opacity", "0");
          }
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    enterState,
    initialBehavior,
    initialU,
    initialWave,
    isWhite,
    lowerPathRef,
    pickNextBehavior,
    reduceMotion,
    spawnBurst,
    spawnParticle,
    stageRef,
    upperPathRef,
    vbH,
    vbW,
  ]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      pressedRef.current = true;
      pressStartAtRef.current = performance.now();
      setExprSafe("squint");
    },
    [setExprSafe],
  );

  const handlePointerRelease = useCallback(
    (launchFromHold: boolean) => {
      if (!pressedRef.current) return;
      const heldMs = performance.now() - pressStartAtRef.current;
      pressedRef.current = false;
      if (launchFromHold && heldMs > 230) {
        const p = physRef.current;
        p.jumpVy = -395;
        p.sx = 0.8;
        p.sy = 1.24;
        setExprSafe("happy_wink");
        spawnBurst(8, isWhite);
      }
    },
    [isWhite, setExprSafe, spawnBurst],
  );

  const handleTap = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      const isDoubleTap = now - lastTapAtRef.current < 340;
      lastTapAtRef.current = now;
      pressedRef.current = false;
      enterState(now, isDoubleTap ? "play_combo" : "play_tap");
    },
    [enterState],
  );

  return (
    <>
      {/* Pooled SVG micro-particles strictly scoped to this cat */}
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${vbW} ${vbH}`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full"
        style={{ zIndex: zIndex - 1 }}
      >
        <g ref={sparklesRef}>
          {Array.from({ length: 12 }).map((_, i) => (
            <g key={i} opacity="0">
              <circle cx="0" cy="0" r="2.2" fill={isWhite ? "#E7A1B8" : "#D4A359"} opacity="0" />
              <path
                d="M 0 -4.8 L 1.2 -1.2 L 4.8 0 L 1.2 1.2 L 0 4.8 L -1.2 1.2 L -4.8 0 L -1.2 -1.2 Z"
                fill="#D4A359"
                opacity="0"
              />
              <path
                d="M 0 3.4 C -3.8 0.8, -5 -2.2, -2.5 -3.6 C -1 -4.4, 0 -2.8, 0 -2.2 C 0 -2.8, 1 -4.4, 2.5 -3.6 C 5 -2.2, 3.8 0.8, 0 3.4 Z"
                fill={isWhite ? "#E4739A" : "#C96A5B"}
                opacity="0"
              />
            </g>
          ))}
        </g>
      </svg>

      {/* Grounded contact shadow */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-[8px] rounded-full"
        style={{
          zIndex: zIndex - 1,
          background: isWhite
            ? "radial-gradient(ellipse at center, rgba(62,54,72,0.34) 0%, rgba(62,54,72,0.12) 58%, rgba(62,54,72,0) 78%)"
            : "radial-gradient(ellipse at center, rgba(14,16,30,0.42) 0%, rgba(14,16,30,0.16) 58%, rgba(14,16,30,0) 78%)",
          transformOrigin: "center center",
          willChange: "transform, opacity",
        }}
      />

      {/* Sleeping Zzz indicator */}
      <div
        ref={zzzRef}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-0 top-0 z-30 flex flex-col items-center font-display font-black transition-opacity duration-300",
          isWhite ? "text-[#7A6B82]/80" : "text-[#3E2723]/75",
          isSleepingUi ? "opacity-100" : "opacity-0",
        )}
      >
        <span className="animate-bounce text-[10px] leading-none">z</span>
        <span
          className="-mt-0.5 ms-2 animate-bounce text-[12px] leading-none"
          style={{ animationDelay: "180ms" }}
        >
          Z
        </span>
      </div>

      {/* Interactive spherical cat button (`pointer-events-auto` ONLY on the cat) */}
      <button
        ref={mascotPosRef}
        type="button"
        aria-label={label}
        onPointerDown={handlePointerDown}
        onPointerUp={() => handlePointerRelease(true)}
        onPointerLeave={() => handlePointerRelease(false)}
        onPointerCancel={() => handlePointerRelease(false)}
        onClick={handleTap}
        className="pointer-events-auto absolute left-0 top-0 cursor-pointer rounded-full border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A359]"
        style={{
          zIndex,
          width: 52,
          height: 52,
          transformOrigin: "center bottom",
          filter: isWhite
            ? "drop-shadow(0 5px 8px rgba(62, 54, 72, 0.2))"
            : "drop-shadow(0 5px 8px rgba(8, 9, 18, 0.24))",
          willChange: "transform, opacity",
          WebkitTapHighlightColor: "transparent",
        }}
      >
        <div
          ref={mascotSpinRef}
          className="size-full"
          style={{ transformOrigin: "center center", willChange: "transform" }}
        >
          <MascotBallSvg
            variant={variant}
            blink={blink}
            expression={expression}
            pupilsRef={pupilsRef}
            armsRef={armsRef}
            legsRef={legsRef}
          />
        </div>
      </button>
    </>
  );
}
