import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowDownLeft, ArrowUpRight, EyeOff } from "lucide-react";
import { NovaCatMascot, type NovaCatMood } from "./NovaCatMascot";
import { cn } from "../lib/utils";

const STORAGE_KEY = "nearfa-path-buddy-v1";

interface PathBuddyState {
  mode: "docked" | "free";
  dockOffset: { x: number; y: number };
  freePos: { x: number; y: number };
  hidden: boolean;
}

const DEFAULT_STATE: PathBuddyState = {
  mode: "docked",
  dockOffset: { x: 0, y: 0 },
  freePos: { x: 24, y: 120 },
  hidden: false,
};

const POSE_SEQUENCE: NovaCatMood[] = ["wave", "megaphone", "notebook", "happy", "idle"];

const CHEER_LINES: Record<NovaCatMood, string> = {
  idle: "هيا نكمل! ✨",
  wave: "أهلاً بك! 👋",
  megaphone: "حماسك يجنن! 📣",
  notebook: "نوثّقها سوا! 📝",
  happy: "استمر يا بطل! 🐾",
  peek: "",
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function readStoredState(): PathBuddyState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PathBuddyState>;
    const vw = typeof window !== "undefined" ? window.innerWidth : 390;
    const vh = typeof window !== "undefined" ? window.innerHeight : 844;
    return {
      mode: parsed.mode === "free" ? "free" : "docked",
      dockOffset: {
        x: clamp(Number(parsed.dockOffset?.x) || 0, -140, 140),
        y: clamp(Number(parsed.dockOffset?.y) || 0, -70, 70),
      },
      freePos: {
        x: clamp(Number(parsed.freePos?.x) || 24, 8, Math.max(16, vw - 76)),
        y: clamp(Number(parsed.freePos?.y) || 120, 8, Math.max(16, vh - 86)),
      },
      hidden: Boolean(parsed.hidden),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function writeStoredState(next: PathBuddyState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

interface PathBuddyCompanionProps {
  containerRef?: React.RefObject<HTMLElement | null>;
  anchorClassName?: string;
  size?: number;
}

/**
 * Silky 60fps zero-lag interactive 3D sphere mascot for the Home Path Box:
 * - Never chases all over the whole UI like Ni & Na; stays calmly in the Path Box
 *   (or wherever you pop it out onto the screen).
 * - Zero pointermove React setState calls — all 60fps motion, playful mini-skits,
 *   3D turns, gentle hops, and pointer dragging update GPU transform directly via ref!
 */
export function PathBuddyCompanion({
  containerRef,
  anchorClassName = "bottom-2.5 left-3.5 sm:bottom-3 sm:left-5",
  size = 60,
}: PathBuddyCompanionProps) {
  const [state, setState] = useState<PathBuddyState>(() => readStoredState());
  const [mood, setMood] = useState<NovaCatMood>("idle");
  const [blink, setBlink] = useState(false);
  const [cheerText, setCheerText] = useState<string | null>(null);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [isDraggingState, setIsDraggingState] = useState(false);
  const [willDetachHint, setWillDetachHint] = useState<"docked" | "free" | null>(null);

  const outerRef = useRef<HTMLDivElement>(null);
  const visual3dRef = useRef<HTMLDivElement>(null);
  const fallbackAnchorRef = useRef<HTMLSpanElement>(null);
  const poseIdxRef = useRef(0);
  const lastTapRef = useRef(0);
  const stateRef = useRef(state);
  stateRef.current = state;

  const cheerTimerRef = useRef<number | null>(null);
  const controlsTimerRef = useRef<number | null>(null);
  const moodTimerRef = useRef<number | null>(null);

  // Direct GPU-driven 60fps physics state (zero React state re-renders per frame!)
  const physRef = useRef({
    playX: 0,
    playY: 0,
    targetPlayX: 0,
    targetPlayY: 0,
    freeX: state.freePos.x,
    freeY: state.freePos.y,
    vx: 0,
    vy: 0,
    flung: false,
    hopZ: 0,
    hopVz: 0,
    sx: 1,
    sy: 1,
    turnY: 0,
    targetTurnY: 0,
    tilt: 0,
    dragging: false,
    dragX: 0,
    dragY: 0,
    nextPlayAt: 2600,
    playStep: 0,
  });

  const dragMetaRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    lastX: number;
    lastY: number;
    lastTs: number;
    vx: number;
    vy: number;
    originDockOffset: { x: number; y: number };
    moved: boolean;
    startedInFree: boolean;
  } | null>(null);

  const updateState = useCallback((updater: (prev: PathBuddyState) => PathBuddyState) => {
    setState((prev) => {
      const next = updater(prev);
      writeStoredState(next);
      return next;
    });
  }, []);

  // Sync freePos ref when state updates
  useEffect(() => {
    if (!physRef.current.dragging && !physRef.current.flung) {
      physRef.current.freeX = state.freePos.x;
      physRef.current.freeY = state.freePos.y;
    }
  }, [state.freePos.x, state.freePos.y]);

  // Calm periodic eye blink (skip when hidden/backgrounded)
  useEffect(() => {
    if (state.hidden) return;
    let blinkTimeout: number | undefined;
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      setBlink(true);
      blinkTimeout = window.setTimeout(() => setBlink(false), 140);
    }, 4500);
    return () => {
      window.clearInterval(interval);
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
    };
  }, [state.hidden]);

  // Cleanup timers
  useEffect(() => {
    return () => {
      if (cheerTimerRef.current) window.clearTimeout(cheerTimerRef.current);
      if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current);
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    };
  }, []);

  // Single 60fps direct-DOM animation & playful mini-loop (ZERO React state per frame!)
  useEffect(() => {
    if (state.hidden) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let rafId = 0;
    const startMs = performance.now();
    let lastTs = startMs;

    const triggerMiniPlay = (now: number) => {
      const p = physRef.current;
      if (p.dragging || p.flung) {
        p.nextPlayAt = now + 2600;
        return;
      }
      const step = p.playStep % 6;
      p.playStep += 1;

      if (stateRef.current.mode === "docked") {
        // Lively horizontal running & hopping strictly at the top perch (never drops down!)
        if (step === 0) {
          p.targetPlayX = 28;
          p.targetPlayY = 0;
          p.targetTurnY += 20;
          p.hopVz = 175;
          p.sx = 0.9;
          p.sy = 1.12;
          setMood("notebook");
          p.nextPlayAt = now + 2600;
        } else if (step === 1) {
          p.targetPlayX = -14;
          p.targetPlayY = 0;
          p.targetTurnY -= 24;
          p.hopVz = 155;
          setMood("wave");
          p.nextPlayAt = now + 2400;
        } else if (step === 2) {
          p.targetPlayX = 18;
          p.targetPlayY = 0;
          p.hopVz = 205;
          p.targetTurnY += 360; // Smooth 3D spin!
          p.sx = 0.88;
          p.sy = 1.15;
          setMood("happy");
          p.nextPlayAt = now + 2500;
        } else if (step === 3) {
          p.targetPlayX = -18;
          p.targetPlayY = 0;
          p.targetTurnY = Math.round(p.targetTurnY / 360) * 360 - 16;
          p.hopVz = 165;
          setMood("megaphone");
          p.nextPlayAt = now + 2700;
        } else if (step === 4) {
          p.targetPlayX = 8;
          p.targetPlayY = 0;
          p.hopVz = 170;
          p.targetTurnY = Math.round(p.targetTurnY / 360) * 360 + 18;
          setMood("notebook");
          p.nextPlayAt = now + 2400;
        } else {
          p.targetPlayX = 0;
          p.targetPlayY = 0;
          p.targetTurnY = Math.round(p.targetTurnY / 360) * 360;
          setMood("wave");
          p.nextPlayAt = now + 2600;
        }
      } else {
        // Calm gentle idle play wherever parked on screen
        if (step % 3 === 0) {
          p.hopVz = 165;
          p.targetTurnY += 360;
          setMood("happy");
        } else if (step % 3 === 1) {
          p.targetTurnY = Math.round(p.targetTurnY / 360) * 360 + 22;
          setMood("wave");
        } else {
          p.targetTurnY = Math.round(p.targetTurnY / 360) * 360;
          setMood("idle");
        }
        p.nextPlayAt = now + 5500;
      }
    };

    let cachedVw = typeof window !== "undefined" ? window.innerWidth : 390;
    let cachedVh = typeof window !== "undefined" ? window.innerHeight : 844;
    const onWinResize = () => {
      cachedVw = window.innerWidth || 390;
      cachedVh = window.innerHeight || 844;
    };
    window.addEventListener("resize", onWinResize, { passive: true });
    let lastIdleWriteTs = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden) return;
      const p = physRef.current;

      const isActiveMotion =
        p.dragging ||
        p.flung ||
        p.hopZ > 0 ||
        p.hopVz > 0 ||
        Math.abs(p.targetTurnY - p.turnY) > 1.2 ||
        Math.abs(p.targetPlayX - p.playX) > 0.6 ||
        Math.abs(p.targetPlayY - p.playY) > 0.6 ||
        Math.abs(p.sx - 1) > 0.02 ||
        Math.abs(p.sy - 1) > 0.02;

      if (!isActiveMotion && now - lastIdleWriteTs < 55 && now < p.nextPlayAt) {
        return;
      }

      const dt = Math.min((now - lastTs) / 1000, 0.06);
      lastTs = now;
      lastIdleWriteTs = now;
      const t = (now - startMs) / 1000;

      if (now >= p.nextPlayAt) {
        triggerMiniPlay(now);
      }

      // Free-mode elastic fling bounce physics
      if (!p.dragging && p.flung && stateRef.current.mode === "free") {
        const vw = cachedVw;
        const vh = cachedVh;
        const minX = 8;
        const maxX = Math.max(16, vw - size - 10);
        const minY = 8;
        const maxY = Math.max(16, vh - size - 14);

        p.freeX += p.vx * dt;
        p.freeY += p.vy * dt;
        p.vx *= Math.pow(0.18, dt);
        p.vy *= Math.pow(0.18, dt);

        let bounced = false;
        if (p.freeX < minX) {
          p.freeX = minX;
          p.vx = Math.abs(p.vx) * 0.65;
          bounced = true;
        } else if (p.freeX > maxX) {
          p.freeX = maxX;
          p.vx = -Math.abs(p.vx) * 0.65;
          bounced = true;
        }
        if (p.freeY < minY) {
          p.freeY = minY;
          p.vy = Math.abs(p.vy) * 0.65;
          bounced = true;
        } else if (p.freeY > maxY) {
          p.freeY = maxY;
          p.vy = -Math.abs(p.vy) * 0.65;
          bounced = true;
        }
        if (bounced) {
          p.sx = 1.2;
          p.sy = 0.82;
          p.hopVz = Math.max(p.hopVz, 160);
          p.targetTurnY += 360;
        }

        if (Math.hypot(p.vx, p.vy) < 28 && p.hopZ <= 0.5) {
          p.flung = false;
          p.vx = 0;
          p.vy = 0;
          const settledX = Math.round(p.freeX);
          const settledY = Math.round(p.freeY);
          updateState((prev) => ({
            ...prev,
            freePos: { x: settledX, y: settledY },
          }));
          setMood("wave");
          if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
          moodTimerRef.current = window.setTimeout(() => setMood("idle"), 2600);
        }
      }

      // Smooth play offsets inside Path Box
      p.playX += (p.targetPlayX - p.playX) * Math.min(1, dt * 3.8);
      p.playY += (p.targetPlayY - p.playY) * Math.min(1, dt * 3.8);

      // Gravity hop & squash-and-stretch
      if (p.hopZ > 0 || p.hopVz > 0) {
        p.hopZ += p.hopVz * dt;
        p.hopVz -= 980 * dt;
        if (p.hopZ <= 0) {
          p.hopZ = 0;
          if (Math.abs(p.hopVz) > 95) {
            p.sx = 1.15;
            p.sy = 0.86;
          }
          p.hopVz = 0;
        }
      }

      p.turnY += (p.targetTurnY - p.turnY) * Math.min(1, dt * 6.2);
      p.sx += (1 - p.sx) * Math.min(1, dt * 11);
      p.sy += (1 - p.sy) * Math.min(1, dt * 11);
      p.tilt += (0 - p.tilt) * Math.min(1, dt * 10);

      const floatY = p.dragging || p.hopZ > 0 ? 0 : Math.sin(t * 2.1) * 2.8;
      const sway3D = p.dragging ? 0 : Math.sin(t * 1.25) * 14;

      const outer = outerRef.current;
      if (outer) {
        if (p.dragging) {
          outer.style.transform = `translate3d(${p.dragX.toFixed(1)}px, ${p.dragY.toFixed(1)}px, 0) scale(1.06)`;
        } else if (stateRef.current.mode === "free") {
          outer.style.transform = `translate3d(${p.freeX.toFixed(1)}px, ${(p.freeY - p.hopZ + floatY).toFixed(1)}px, 0)`;
        } else {
          const ox = stateRef.current.dockOffset.x + p.playX;
          // Strictly upward/neutral offset so mascot never drops down into the page!
          const oy = Math.min(0, stateRef.current.dockOffset.y + p.playY - p.hopZ - Math.abs(floatY));
          outer.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0)`;
        }
      }

      const vis = visual3dRef.current;
      if (vis) {
        vis.style.transform = `perspective(520px) rotateY(${(p.turnY + sway3D).toFixed(1)}deg) rotate(${p.tilt.toFixed(1)}deg) scale(${p.sx.toFixed(3)}, ${p.sy.toFixed(3)})`;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onWinResize);
    };
  }, [size, state.hidden, updateState]);

  // Keep freePos clamped inside viewport on window resize
  useEffect(() => {
    const onResize = () => {
      setState((prev) => {
        if (prev.mode !== "free") return prev;
        const clampedX = clamp(prev.freePos.x, 8, Math.max(16, window.innerWidth - size - 12));
        const clampedY = clamp(prev.freePos.y, 8, Math.max(16, window.innerHeight - size - 20));
        if (clampedX === prev.freePos.x && clampedY === prev.freePos.y) return prev;
        const next = { ...prev, freePos: { x: clampedX, y: clampedY } };
        writeStoredState(next);
        return next;
      });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [size]);

  const getPathBoxRect = useCallback((): DOMRect | null => {
    if (containerRef?.current) {
      return containerRef.current.getBoundingClientRect();
    }
    const parent = fallbackAnchorRef.current?.parentElement;
    return parent ? parent.getBoundingClientRect() : null;
  }, [containerRef]);

  const showQuickControls = useCallback(() => {
    setControlsOpen(true);
    if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = window.setTimeout(() => setControlsOpen(false), 4200);
  }, []);

  const triggerCalmCheer = useCallback(() => {
    poseIdxRef.current = (poseIdxRef.current + 1) % POSE_SEQUENCE.length;
    const nextMood = POSE_SEQUENCE[poseIdxRef.current];
    setMood(nextMood);

    const p = physRef.current;
    p.hopVz = 225;
    p.sx = 0.86;
    p.sy = 1.16;
    if (nextMood === "happy") {
      p.targetTurnY += 360;
    }

    const line = CHEER_LINES[nextMood];
    if (line) {
      setCheerText(line);
      if (cheerTimerRef.current) window.clearTimeout(cheerTimerRef.current);
      cheerTimerRef.current = window.setTimeout(() => setCheerText(null), 2400);
    }

    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    if (nextMood !== "idle") {
      moodTimerRef.current = window.setTimeout(() => setMood("idle"), 4800);
    }

    showQuickControls();
  }, [showQuickControls]);

  const toggleFreeMode = useCallback(() => {
    const p = physRef.current;
    p.flung = false;
    p.hopVz = 210;
    p.targetTurnY += 360;

    if (state.mode === "docked") {
      const el = outerRef.current;
      const rect = el?.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const targetX = clamp(rect?.left ?? 24, 8, Math.max(16, vw - size - 12));
      const targetY = clamp((rect?.top ?? 120) - 24, 8, Math.max(16, vh - size - 20));
      p.freeX = targetX;
      p.freeY = targetY;
      updateState((prev) => ({
        ...prev,
        mode: "free",
        freePos: { x: targetX, y: targetY },
      }));
      setMood("wave");
      setCheerText("حرّة على الشاشة! ✨");
    } else {
      p.playX = 0;
      p.playY = 0;
      p.targetPlayX = 0;
      p.targetPlayY = 0;
      updateState((prev) => ({
        ...prev,
        mode: "docked",
        dockOffset: { x: 0, y: 0 },
      }));
      setMood("happy");
      setCheerText("رجعت لمربع المسار! 🐾");
    }
    if (cheerTimerRef.current) window.clearTimeout(cheerTimerRef.current);
    cheerTimerRef.current = window.setTimeout(() => setCheerText(null), 2200);
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => setMood("idle"), 3500);
    showQuickControls();
  }, [showQuickControls, size, state.mode, updateState]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if ((e.target as HTMLElement).closest("[data-buddy-action='true']")) return;

    const el = outerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    e.stopPropagation();
    el.setPointerCapture(e.pointerId);

    dragMetaRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTs: performance.now(),
      vx: 0,
      vy: 0,
      originDockOffset: { ...state.dockOffset },
      moved: false,
      startedInFree: state.mode === "free",
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const meta = dragMetaRef.current;
    if (!meta || meta.pointerId !== e.pointerId) return;

    const dx = e.clientX - meta.startX;
    const dy = e.clientY - meta.startY;
    if (!meta.moved && Math.hypot(dx, dy) < 6) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const nextX = clamp(meta.originX + dx, 6, Math.max(12, vw - size - 6));
    const nextY = clamp(meta.originY + dy, 6, Math.max(12, vh - size - 6));

    const now = performance.now();
    const dtSec = Math.max(0.008, (now - meta.lastTs) / 1000);
    const stepDx = e.clientX - meta.lastX;
    const stepDy = e.clientY - meta.lastY;
    meta.vx = meta.vx * 0.45 + (stepDx / dtSec) * 0.55;
    meta.vy = meta.vy * 0.45 + (stepDy / dtSec) * 0.55;
    meta.lastX = e.clientX;
    meta.lastY = e.clientY;
    meta.lastTs = now;

    const p = physRef.current;
    p.dragX = nextX;
    p.dragY = nextY;
    p.tilt = clamp(stepDx * 1.1, -14, 14);

    if (!meta.moved) {
      meta.moved = true;
      p.dragging = true;
      p.flung = false;
      p.sx = 0.92;
      p.sy = 1.1;
      setIsDraggingState(true);
      setMood("happy");
      setControlsOpen(false);
    }

    const boxRect = getPathBoxRect();
    const cx = nextX + size / 2;
    const cy = nextY + size / 2;
    const isInsideBox = boxRect
      ? cx >= boxRect.left - 14 &&
        cx <= boxRect.right + 14 &&
        cy >= boxRect.top - 14 &&
        cy <= boxRect.bottom + 14
      : false;

    const nextHint = isInsideBox ? "docked" : "free";
    setWillDetachHint((prev) => (prev === nextHint ? prev : nextHint));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const meta = dragMetaRef.current;
    if (!meta || meta.pointerId !== e.pointerId) return;
    dragMetaRef.current = null;

    if (outerRef.current?.hasPointerCapture(e.pointerId)) {
      outerRef.current.releasePointerCapture(e.pointerId);
    }

    if (!meta.moved) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        lastTapRef.current = 0;
        toggleFreeMode();
      } else {
        lastTapRef.current = now;
        triggerCalmCheer();
      }
      return;
    }

    const p = physRef.current;
    const finalX = p.dragX;
    const finalY = p.dragY;
    p.dragging = false;

    const boxRect = getPathBoxRect();
    const cx = finalX + size / 2;
    const cy = finalY + size / 2;
    const droppedInsideBox = boxRect
      ? cx >= boxRect.left - 14 &&
        cx <= boxRect.right + 14 &&
        cy >= boxRect.top - 14 &&
        cy <= boxRect.bottom + 14
      : false;

    setIsDraggingState(false);
    setWillDetachHint(null);

    if (droppedInsideBox && boxRect) {
      p.flung = false;
      p.hopVz = 140;
      p.playX = 0;
      p.playY = 0;
      p.targetPlayX = 0;
      p.targetPlayY = 0;

      if (meta.startedInFree) {
        const defaultCenterX = boxRect.left + 44;
        const defaultCenterY = boxRect.bottom - 38;
        const offsetX = clamp(Math.round(cx - defaultCenterX), -24, Math.max(40, Math.round(boxRect.width - 110)));
        const offsetY = clamp(Math.round(cy - defaultCenterY), -Math.max(24, Math.round(boxRect.height - 84)), 14);
        updateState((prev) => ({
          ...prev,
          mode: "docked",
          dockOffset: { x: offsetX, y: offsetY },
        }));
      } else {
        const dx = finalX - meta.originX;
        const dy = finalY - meta.originY;
        const maxRight = Math.max(60, Math.round(boxRect.width - size - 24));
        const maxUp = Math.max(36, Math.round(boxRect.height - size - 16));
        updateState((prev) => ({
          ...prev,
          mode: "docked",
          dockOffset: {
            x: clamp(Math.round(meta.originDockOffset.x + dx), -16, maxRight),
            y: clamp(Math.round(meta.originDockOffset.y + dy), -maxUp, 14),
          },
        }));
      }
      setMood("idle");
      showQuickControls();
    } else {
      const flingSpeed = Math.hypot(meta.vx, meta.vy);
      p.freeX = finalX;
      p.freeY = finalY;
      if (flingSpeed > 180) {
        p.flung = true;
        p.vx = clamp(meta.vx, -750, 750);
        p.vy = clamp(meta.vy, -650, 650);
        p.hopVz = 220;
        p.targetTurnY += (meta.vx >= 0 ? 1 : -1) * 360;
      } else {
        p.flung = false;
        p.hopVz = 140;
      }

      updateState((prev) => ({
        ...prev,
        mode: "free",
        freePos: { x: Math.round(finalX), y: Math.round(finalY) },
      }));
      setMood("wave");
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      moodTimerRef.current = window.setTimeout(() => setMood("idle"), 3000);
      showQuickControls();
    }
  };

  if (state.hidden) {
    return (
      <span ref={fallbackAnchorRef} className={cn("absolute z-20", anchorClassName)}>
        <button
          type="button"
          onClick={() => {
            updateState((prev) => ({ ...prev, hidden: false }));
            physRef.current.hopVz = 180;
            setMood("wave");
            setCheerText("رجعت! 👋");
            if (cheerTimerRef.current) window.clearTimeout(cheerTimerRef.current);
            cheerTimerRef.current = window.setTimeout(() => setCheerText(null), 2000);
            if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
            moodTimerRef.current = window.setTimeout(() => setMood("idle"), 3600);
          }}
          aria-label="إظهار فاس"
          title="إظهار فاس"
          className="group grid min-h-[44px] min-w-[44px] place-items-end justify-center pb-0.5 transition hover:-translate-y-0.5 active:scale-95"
        >
          <NovaCatMascot mood="peek" size={42} />
        </button>
      </span>
    );
  }

  const isPortaled = isDraggingState || state.mode === "free";

  const activeStyle: React.CSSProperties = isPortaled
    ? {
        position: "fixed",
        left: 0,
        top: 0,
        zIndex: isDraggingState ? 70 : 55,
        touchAction: "none",
      }
    : {
        touchAction: "none",
      };

  const mascotNode = (
    <div
      ref={outerRef}
      role="button"
      tabIndex={0}
      aria-label="فاس — اسحب لتحريكه أو أخرجه للشاشة"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerCalmCheer();
        }
      }}
      style={activeStyle}
      className={cn(
        "no-press select-none touch-none will-change-transform cursor-grab active:cursor-grabbing",
        !isPortaled && cn("absolute z-20", anchorClassName),
      )}
    >
      <div className="relative flex min-h-[48px] min-w-[48px] items-center justify-center">
        {cheerText && !isDraggingState && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/25 bg-[#0E101E]/95 px-2.5 py-1 text-[10.5px] font-bold text-white shadow-md backdrop-blur-md"
          >
            {cheerText}
          </div>
        )}

        {controlsOpen && !isDraggingState && (
          <div
            data-buddy-action="true"
            className={cn(
              "absolute left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 rounded-full border border-white/20 bg-[#0E101E]/92 p-1 shadow-lg backdrop-blur-md",
              cheerText ? "-top-[68px]" : "-top-10",
            )}
          >
            <button
              type="button"
              data-buddy-action="true"
              onClick={(e) => {
                e.stopPropagation();
                toggleFreeMode();
              }}
              aria-label={state.mode === "docked" ? "إخراج فاس للشاشة" : "إرجاع فاس لمربع المسار"}
              title={state.mode === "docked" ? "إخراج للشاشة" : "إرجاع للمربع"}
              className="grid size-7 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/25 active:scale-90"
            >
              {state.mode === "docked" ? (
                <ArrowUpRight className="size-3.5" />
              ) : (
                <ArrowDownLeft className="size-3.5" />
              )}
            </button>
            <button
              type="button"
              data-buddy-action="true"
              onClick={(e) => {
                e.stopPropagation();
                setControlsOpen(false);
                updateState((prev) => ({
                  ...prev,
                  hidden: true,
                  mode: "docked",
                  dockOffset: { x: 0, y: 0 },
                }));
              }}
              aria-label="إخفاء فاس"
              title="إخفاء"
              className="grid size-7 place-items-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/25 hover:text-white active:scale-90"
            >
              <EyeOff className="size-3.5" />
            </button>
          </div>
        )}

        {isDraggingState && willDetachHint === "free" && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1.5 rounded-full border border-dashed border-white/55"
          />
        )}

        {/* 3D GPU-composited container (separate from 2D translation so preserve-3d never clips) */}
        <div ref={visual3dRef} style={{ transformStyle: "preserve-3d" }}>
          <NovaCatMascot
            mood={mood}
            size={size}
            blink={blink}
            external3d
          />
        </div>
      </div>
    </div>
  );

  return (
    <>
      <span ref={fallbackAnchorRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />
      {isPortaled && typeof document !== "undefined"
        ? createPortal(mascotNode, document.body)
        : mascotNode}
    </>
  );
}
