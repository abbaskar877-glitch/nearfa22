import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  LayoutGrid,
  Lightbulb,
  RotateCcw,
  Star,
  Volume2,
} from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  buildJigsawGrid,
  type JigsawPieceGeometry,
} from "../components/room-builder/jigsawPaths";
import {
  PUZZLE_STAGES,
  canAccessRoomBuilder,
  getPuzzleTotals,
  loadPuzzleProgress,
  savePuzzleStageComplete,
  type MuseumStageDef,
  type PuzzleProgressMap,
  type VerifiedHotspot,
} from "../data/roomBuilderData";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { goSmartBack } from "../lib/routeHistory";
import { playAudio } from "../utils/audioEngine";

type GalleryFilter = "all" | "verified" | "30" | "60" | "100";

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed * 9301 + 49297;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function playPuzzleSound(kind: "snap" | "miss" | "complete") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (
      freq: number,
      offset: number,
      dur: number,
      peak: number,
      wave: OscillatorType = "sine"
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + offset);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(peak, now + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.03);
    };

    if (kind === "snap") {
      tone(587.33, 0, 0.24, 0.085, "sine");
      tone(880, 0.048, 0.34, 0.06, "triangle");
    } else if (kind === "miss") {
      tone(190, 0, 0.13, 0.05, "sine");
      tone(152, 0.045, 0.12, 0.035, "triangle");
    } else {
      tone(523.25, 0, 0.44, 0.08, "sine");
      tone(659.25, 0.11, 0.48, 0.075, "sine");
      tone(783.99, 0.22, 0.56, 0.07, "triangle");
      tone(1046.5, 0.34, 0.78, 0.055, "sine");
    }
    window.setTimeout(() => void ctx.close().catch(() => {}), 1400);
  } catch {
    // ignore
  }
}

/**
 * STAGE MODE A (Stages 1–10):
 * Hand-verified Pin-Match Spot-the-Object puzzle with crystal-clear shading!
 * Every single word maps directly to the true visible feature in the painting.
 */
function VerifiedHotspotPlayer({
  stage,
  onBackToGallery,
  onSelectNextStage,
  onProgressUpdated,
}: {
  stage: MuseumStageDef;
  onBackToGallery: () => void;
  onSelectNextStage: () => void;
  onProgressUpdated: (next: PuzzleProgressMap) => void;
}) {
  const hotspots = stage.hotspots ?? [];
  const shuffled = useMemo(
    () => deterministicShuffle(hotspots, stage.stageNumber * 37 + 11),
    [hotspots, stage.stageNumber]
  );

  const [placedIds, setPlacedIds] = useState<Set<string>>(() => new Set());
  const [mistakes, setMistakes] = useState(0);
  const [hintId, setHintId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [snappedId, setSnappedId] = useState<string | null>(null);
  const [floatingLabel, setFloatingLabel] = useState<{
    id: number;
    word: string;
    arabic: string;
    x: number;
    y: number;
  } | null>(null);
  const [showComplete, setShowComplete] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const ghostTextRef = useRef<HTMLSpanElement | null>(null);
  const dragRef = useRef<{
    hs: VerifiedHotspot;
    pointerId: number;
    sourceEl: HTMLDivElement;
    originX: number;
    originY: number;
    startX: number;
    startY: number;
    moved: boolean;
    snapped: boolean;
  } | null>(null);
  const labelCounter = useRef(0);
  const labelTimer = useRef<number | null>(null);
  const hintTimer = useRef<number | null>(null);
  const savedRef = useRef(false);

  const total = hotspots.length;
  const isComplete = placedIds.size >= total;
  const dockItems = useMemo(
    () => shuffled.filter((h) => !placedIds.has(h.id)).slice(0, 3),
    [placedIds, shuffled]
  );
  const stars: 1 | 2 | 3 = mistakes <= 1 ? 3 : mistakes <= 5 ? 2 : 1;

  useEffect(() => {
    return () => {
      if (labelTimer.current) window.clearTimeout(labelTimer.current);
      if (hintTimer.current) window.clearTimeout(hintTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!isComplete || savedRef.current) return;
    savedRef.current = true;
    onProgressUpdated(savePuzzleStageComplete(stage.id, mistakes));
    playPuzzleSound("complete");
    const t = window.setTimeout(() => setShowComplete(true), 850);
    return () => window.clearTimeout(t);
  }, [isComplete, mistakes, onProgressUpdated, stage.id]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      const ghost = ghostRef.current;
      const board = boardRef.current;
      if (!drag || !ghost || !board || e.pointerId !== drag.pointerId) return;

      if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 4) {
        drag.moved = true;
      }

      const liftY = e.pointerType === "touch" ? 44 : 12;
      const gx = e.clientX;
      const gy = e.clientY - liftY;
      ghost.style.transform = `translate3d(${gx}px, ${gy}px, 0) translate(-50%, -50%) scale(1.06)`;

      const rect = board.getBoundingClientRect();
      const px = ((gx - rect.left) / rect.width) * 100;
      const py = ((gy - rect.top) / rect.height) * 100;
      const dist = Math.hypot(px - drag.hs.x, py - drag.hs.y);
      const isNear = dist <= 13;
      if (isNear !== drag.snapped) {
        drag.snapped = isNear;
        setSnappedId(isNear ? drag.hs.id : null);
        ghost.style.borderColor = isNear ? "#C5A26E" : "rgba(140,114,93,0.28)";
        ghost.style.boxShadow = isNear
          ? "0 12px 28px -10px rgba(48,30,14,0.36), 0 0 0 3px rgba(212,164,85,0.42)"
          : "0 12px 24px -10px rgba(48,30,14,0.26)";
      }
    };

    const onEnd = (e: PointerEvent) => {
      const drag = dragRef.current;
      const ghost = ghostRef.current;
      if (!drag || !ghost || e.pointerId !== drag.pointerId) return;
      dragRef.current = null;
      setDraggingId(null);
      setSnappedId(null);

      if (drag.snapped && drag.moved) {
        ghost.style.opacity = "0";
        ghost.style.transform = "translate3d(-999px, -999px, 0)";
        drag.sourceEl.style.opacity = "1";
        playPuzzleSound("snap");
        navigator.vibrate?.(18);
        setHintId((prev) => (prev === drag.hs.id ? null : prev));
        setPlacedIds((prev) => {
          const next = new Set(prev);
          next.add(drag.hs.id);
          return next;
        });
        const id = ++labelCounter.current;
        setFloatingLabel({
          id,
          word: drag.hs.word,
          arabic: drag.hs.arabic,
          x: Math.min(82, Math.max(18, drag.hs.x)),
          y: Math.min(86, Math.max(14, drag.hs.y - 8)),
        });
        if (labelTimer.current) window.clearTimeout(labelTimer.current);
        labelTimer.current = window.setTimeout(
          () => setFloatingLabel((p) => (p?.id === id ? null : p)),
          1450
        );
      } else if (drag.moved) {
        setMistakes((m) => m + 1);
        playPuzzleSound("miss");
        const fromT = ghost.style.transform;
        const toT = `translate3d(${drag.originX}px, ${drag.originY}px, 0) translate(-50%, -50%) scale(0.96)`;
        const anim = ghost.animate?.(
          [
            { transform: fromT, opacity: 1 },
            { transform: toT, opacity: 0.65 },
          ],
          { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
        const finish = () => {
          ghost.style.opacity = "0";
          ghost.style.transform = "translate3d(-999px, -999px, 0)";
          drag.sourceEl.style.opacity = "1";
          drag.sourceEl.animate?.(
            [
              { transform: "translateX(0px)" },
              { transform: "translateX(-6px)" },
              { transform: "translateX(6px)" },
              { transform: "translateX(0px)" },
            ],
            { duration: 220 }
          );
        };
        if (anim) anim.onfinish = finish;
        else finish();
      } else {
        ghost.style.opacity = "0";
        ghost.style.transform = "translate3d(-999px, -999px, 0)";
        drag.sourceEl.style.opacity = "1";
        void playAudio(drag.hs.word, { lang: "en", key: `hs-${drag.hs.id}` });
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };
  }, []);

  const startDrag = (e: React.PointerEvent<HTMLDivElement>, hs: VerifiedHotspot) => {
    if ((e.target as HTMLElement).closest("[data-rb-speaker]")) return;
    if (dragRef.current || !ghostRef.current || !ghostTextRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const liftY = e.pointerType === "touch" ? 44 : 12;
    ghostTextRef.current.textContent = hs.word;
    const ghost = ghostRef.current;
    ghost.style.borderColor = "rgba(140,114,93,0.28)";
    ghost.style.boxShadow = "0 12px 24px -10px rgba(48,30,14,0.26)";
    ghost.style.opacity = "1";
    ghost.style.transform = `translate3d(${e.clientX}px, ${e.clientY - liftY}px, 0) translate(-50%, -50%) scale(1.06)`;
    e.currentTarget.style.opacity = "0.26";
    setDraggingId(hs.id);
    dragRef.current = {
      hs,
      pointerId: e.pointerId,
      sourceEl: e.currentTarget,
      originX: rect.left + rect.width / 2,
      originY: rect.top + rect.height / 2,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      snapped: false,
    };
  };

  const handleHint = () => {
    if (!dockItems[0]) return;
    setHintId(dockItems[0].id);
    setMistakes((m) => m + 1);
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHintId(null), 2400);
  };

  const handleReplay = () => {
    setPlacedIds(new Set());
    setMistakes(0);
    setHintId(null);
    setDraggingId(null);
    setSnappedId(null);
    setFloatingLabel(null);
    setShowComplete(false);
    savedRef.current = false;
  };

  return (
    <main
      dir="ltr"
      className="fixed inset-0 z-30 flex h-[100dvh] w-[100vw] flex-col overflow-hidden bg-[#F5EFE4] text-[#3A2618] select-none touch-none"
    >
      <header
        className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 pt-[max(0.9rem,env(safe-area-inset-top))] transition-opacity duration-500 ${
          isComplete ? "opacity-0" : "opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={onBackToGallery}
          aria-label="Gallery"
          className="pointer-events-auto grid size-10 place-items-center rounded-full border border-[#8C725D]/22 bg-[#FFFDF8]/90 text-[#3A2618] backdrop-blur-md transition active:scale-95"
        >
          <ArrowLeft className="size-4.5" strokeWidth={2} />
        </button>

        <div className="pointer-events-auto hidden items-center gap-1.5 rounded-full border border-[#8C725D]/18 bg-[#FFFDF8]/86 px-3.5 py-1 text-[12px] font-semibold text-[#4A3728] backdrop-blur-md sm:flex">
          <span className="tabular-nums text-[#9B7A4A]">
            {String(stage.stageNumber).padStart(2, "0")}
          </span>
          <span className="text-[#8C725D]/50">·</span>
          <span>{stage.titleEn}</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={handleHint}
            aria-label="Hint"
            className="grid size-9 place-items-center rounded-full border border-[#C5A26E]/50 bg-[#FFFDF8]/90 text-[#9B7A4A] backdrop-blur-md transition active:scale-95"
          >
            <Lightbulb className="size-4" strokeWidth={2} />
          </button>
          <div className="rounded-full border border-[#8C725D]/20 bg-[#FFFDF8]/90 px-3.5 py-1.5 text-[13px] font-bold tracking-tight text-[#3A2618] tabular-nums backdrop-blur-md">
            {placedIds.size} / {total}
          </div>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pt-16 pb-28 sm:px-6 sm:pt-18 sm:pb-32">
        <div
          ref={boardRef}
          className="relative w-full max-w-[min(94vw,680px)] rounded-[20px] border border-[#C8B79E] bg-[#FFFDF9] p-2 shadow-[0_24px_60px_-28px_rgba(48,30,14,0.42)] sm:rounded-[26px] sm:p-2.5"
          style={{
            aspectRatio: `${stage.width} / ${stage.height}`,
            maxHeight: "calc(100dvh - 178px)",
          }}
        >
          <div className="relative size-full overflow-hidden rounded-[14px] bg-[#2D2117] sm:rounded-[18px]">
            {/* Crisp, CLEAR painting base — only gently dimmed so every detail stays unmistakably readable! */}
            <img
              src={stage.image}
              alt={stage.titleEn}
              draggable={false}
              className={`pointer-events-none absolute inset-0 size-full object-cover transition-all duration-700 ${
                isComplete
                  ? "brightness-100 saturate-100"
                  : "brightness-[0.82] saturate-[0.78]"
              }`}
            />

            {/* Exact real-object spotlight pins */}
            {!isComplete &&
              hotspots.map((h) => {
                const done = placedIds.has(h.id);
                const isHint = hintId === h.id;
                const isDragTarget = draggingId === h.id;
                const isSnap = snappedId === h.id;
                return (
                  <div
                    key={h.id}
                    style={{ left: `${h.x}%`, top: `${h.y}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    {done ? (
                      <div className="size-3 rounded-full border-2 border-white bg-[#D4A455] shadow-[0_0_0_4px_rgba(212,164,85,0.28)]" />
                    ) : (
                      <div
                        className={`rounded-full border-2 transition-all duration-150 ${
                          isSnap
                            ? "size-11 border-[#F2C978] bg-[#E5B965]/30 shadow-[0_0_22px_rgba(229,185,101,0.75)] scale-110"
                            : isHint
                              ? "size-10 border-[#F2C978] bg-[#E5B965]/28 shadow-[0_0_18px_rgba(229,185,101,0.65)] animate-pulse"
                              : isDragTarget
                                ? "size-8 border-white/95 bg-white/18 shadow-[0_0_14px_rgba(255,255,255,0.6)]"
                                : "size-5 border-white/75 bg-black/20 shadow-[0_1px_6px_rgba(0,0,0,0.45)]"
                        }`}
                      />
                    )}
                  </div>
                );
              })}

            {floatingLabel && (
              <div
                key={floatingLabel.id}
                dir="auto"
                style={{ left: `${floatingLabel.x}%`, top: `${floatingLabel.y}%` }}
                className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border border-[#C5A26E]/65 bg-[#FFFDF8]/95 px-3.5 py-1 text-[12px] font-bold text-[#3A2618] shadow-md backdrop-blur-md animate-in fade-in zoom-in-95 duration-200"
              >
                <span>{floatingLabel.word}</span>
                <span className="mx-1.5 text-[#C5A26E]">·</span>
                <span className="font-medium text-[#6B523E]">{floatingLabel.arabic}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Slim Bottom Floating Dock (1 to 3 verified vocabulary words) */}
      {!isComplete && dockItems.length > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 flex justify-center px-3">
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-[#8C725D]/20 bg-[#FFFDF8]/88 px-2.5 py-2 shadow-[0_14px_34px_-16px_rgba(48,30,14,0.34)] backdrop-blur-xl">
            {dockItems.map((h) => (
              <div
                key={h.id}
                onPointerDown={(e) => startDrag(e, h)}
                role="button"
                tabIndex={0}
                className="flex cursor-grab touch-none items-center gap-2 rounded-full border border-[#C8B79E]/75 bg-white py-2 ps-4 pe-2 text-[#3A2618] transition-transform duration-150 active:cursor-grabbing active:scale-[0.97]"
              >
                <span className="whitespace-nowrap text-[13.5px] font-semibold tracking-tight sm:text-[14px]">
                  {h.word}
                </span>
                <button
                  type="button"
                  data-rb-speaker="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSpeakingId(h.id);
                    void Promise.resolve(
                      playAudio(h.word, { lang: "en", key: `hs-${h.id}` })
                    ).finally(() => setSpeakingId((p) => (p === h.id ? null : p)));
                    window.setTimeout(
                      () => setSpeakingId((p) => (p === h.id ? null : p)),
                      1600
                    );
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  className={`grid size-7 shrink-0 place-items-center rounded-full transition ${
                    speakingId === h.id
                      ? "bg-[#7E9176] text-white"
                      : "bg-[#F0E8DA] text-[#6B523E]"
                  }`}
                >
                  <Volume2 className="size-3.5" strokeWidth={2.2} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {isComplete && showComplete && (
        <CompletionPlaque
          stage={stage}
          stars={stars}
          onReplay={handleReplay}
          onGallery={onBackToGallery}
          onNext={onSelectNextStage}
        />
      )}

      <div
        ref={ghostRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-50 rounded-full border border-[#8C725D]/28 bg-[#FFFDF9] px-5 py-2.5 text-[15px] font-semibold text-[#3A2618] will-change-transform"
        style={{ opacity: 0, transform: "translate3d(-999px, -999px, 0)" }}
      >
        <span ref={ghostTextRef} />
      </div>
    </main>
  );
}

/**
 * STAGE MODE B (Stages 11–150):
 * Real cropped interlocking HD jigsaw puzzle (30, 60, or 100 pieces).
 * Crystal-clear soft museum base + real zoomed piece previews in bottom dock.
 * Zero fake/misaligned text labels!
 */
function VisualJigsawPlayer({
  stage,
  onBackToGallery,
  onSelectNextStage,
  onProgressUpdated,
}: {
  stage: MuseumStageDef;
  onBackToGallery: () => void;
  onSelectNextStage: () => void;
  onProgressUpdated: (next: PuzzleProgressMap) => void;
}) {
  const pieces = useMemo(
    () =>
      buildJigsawGrid(
        stage.width,
        stage.height,
        stage.cols,
        stage.rows,
        stage.stageNumber * 17 + 3
      ),
    [stage.cols, stage.height, stage.rows, stage.stageNumber, stage.width]
  );

  const shuffled = useMemo(
    () => deterministicShuffle(pieces, stage.stageNumber * 29 + 5),
    [pieces, stage.stageNumber]
  );

  const [placedSet, setPlacedSet] = useState<Set<number>>(() => new Set());
  const [mistakes, setMistakes] = useState(0);
  const [hintIdx, setHintIdx] = useState<number | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [seamsGone, setSeamsGone] = useState(false);
  const [showComplete, setShowComplete] = useState(false);
  const [recentIdx, setRecentIdx] = useState<number | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const ghostImgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    piece: JigsawPieceGeometry;
    pointerId: number;
    sourceEl: HTMLDivElement;
    originX: number;
    originY: number;
    startX: number;
    startY: number;
    moved: boolean;
    snapped: boolean;
  } | null>(null);
  const slotPathRefs = useRef<Map<number, SVGPathElement>>(new Map());
  const placedGroupRefs = useRef<Map<number, SVGGElement>>(new Map());
  const hintTimer = useRef<number | null>(null);
  const savedRef = useRef(false);

  const total = pieces.length;
  const isComplete = placedSet.size >= total;
  const dockPieces = useMemo(
    () => shuffled.filter((p) => !placedSet.has(p.index)).slice(0, 3),
    [placedSet, shuffled]
  );
  const stars: 1 | 2 | 3 = mistakes <= 2 ? 3 : mistakes <= 7 ? 2 : 1;

  useEffect(() => {
    return () => {
      if (hintTimer.current) window.clearTimeout(hintTimer.current);
    };
  }, []);

  useEffect(() => {
    if (recentIdx === null) return;
    const node = placedGroupRefs.current.get(recentIdx);
    node?.animate?.(
      [
        { opacity: 0.45, transform: "scale(0.95)" },
        { opacity: 1, transform: "scale(1.03)", offset: 0.6 },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
  }, [recentIdx]);

  useEffect(() => {
    if (!isComplete || savedRef.current) return;
    savedRef.current = true;
    onProgressUpdated(savePuzzleStageComplete(stage.id, mistakes));
    playPuzzleSound("complete");
    const t1 = window.setTimeout(() => setSeamsGone(true), 260);
    const t2 = window.setTimeout(() => setShowComplete(true), 950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isComplete, mistakes, onProgressUpdated, stage.id]);

  const toSvg = useCallback((cx: number, cy: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = cx;
    pt.y = cy;
    return pt.matrixTransform(ctm.inverse());
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      const ghost = ghostRef.current;
      if (!drag || !ghost || e.pointerId !== drag.pointerId) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 4) {
        drag.moved = true;
      }
      const liftY = e.pointerType === "touch" ? 44 : 10;
      const gx = e.clientX;
      const gy = e.clientY - liftY;
      ghost.style.transform = `translate3d(${gx}px, ${gy}px, 0) translate(-50%, -50%) scale(1.12)`;

      const svgPt = toSvg(gx, gy);
      if (svgPt) {
        const dist = Math.hypot(svgPt.x - drag.piece.cx, svgPt.y - drag.piece.cy);
        const snapR = Math.max(drag.piece.w, drag.piece.h) * (stage.count >= 100 ? 0.92 : 0.78);
        const isNear = dist <= snapR;
        if (isNear !== drag.snapped) {
          drag.snapped = isNear;
          const slotEl = slotPathRefs.current.get(drag.piece.index);
          if (slotEl) {
            slotEl.style.fill = isNear ? "rgba(212,164,85,0.34)" : "rgba(32,22,14,0.22)";
            slotEl.style.stroke = isNear ? "#F2C978" : "rgba(255,250,240,0.48)";
            slotEl.style.strokeWidth = isNear ? "3.2" : "1.1";
          }
        }
      }
    };

    const onEnd = (e: PointerEvent) => {
      const drag = dragRef.current;
      const ghost = ghostRef.current;
      if (!drag || !ghost || e.pointerId !== drag.pointerId) return;
      dragRef.current = null;
      setDraggingIdx(null);

      const slotEl = slotPathRefs.current.get(drag.piece.index);
      if (slotEl) {
        slotEl.style.fill = "rgba(32,22,14,0.22)";
        slotEl.style.stroke = "rgba(255,250,240,0.48)";
        slotEl.style.strokeWidth = "1.1";
      }

      if (drag.snapped && drag.moved) {
        ghost.style.opacity = "0";
        ghost.style.transform = "translate3d(-999px, -999px, 0)";
        drag.sourceEl.style.opacity = "1";
        playPuzzleSound("snap");
        navigator.vibrate?.(16);
        setHintIdx((prev) => (prev === drag.piece.index ? null : prev));
        setRecentIdx(drag.piece.index);
        setPlacedSet((prev) => {
          const next = new Set(prev);
          next.add(drag.piece.index);
          return next;
        });
      } else if (drag.moved) {
        setMistakes((m) => m + 1);
        playPuzzleSound("miss");
        const fromT = ghost.style.transform;
        const toT = `translate3d(${drag.originX}px, ${drag.originY}px, 0) translate(-50%, -50%) scale(0.95)`;
        const anim = ghost.animate?.(
          [
            { transform: fromT, opacity: 1 },
            { transform: toT, opacity: 0.6 },
          ],
          { duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
        const done = () => {
          ghost.style.opacity = "0";
          ghost.style.transform = "translate3d(-999px, -999px, 0)";
          drag.sourceEl.style.opacity = "1";
        };
        if (anim) anim.onfinish = done;
        else done();
      } else {
        ghost.style.opacity = "0";
        ghost.style.transform = "translate3d(-999px, -999px, 0)";
        drag.sourceEl.style.opacity = "1";
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };
  }, [stage.count, toSvg]);

  const startPieceDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    piece: JigsawPieceGeometry
  ) => {
    if (dragRef.current || !ghostRef.current || !ghostImgRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const liftY = e.pointerType === "touch" ? 44 : 10;

    // Position the cropped painting inside the floating drag preview
    const ghostImg = ghostImgRef.current;
    ghostImg.style.width = `${stage.cols * 100}%`;
    ghostImg.style.height = `${stage.rows * 100}%`;
    ghostImg.style.left = `${-piece.col * 100}%`;
    ghostImg.style.top = `${-piece.row * 100}%`;

    const ghost = ghostRef.current;
    ghost.style.opacity = "1";
    ghost.style.transform = `translate3d(${e.clientX}px, ${e.clientY - liftY}px, 0) translate(-50%, -50%) scale(1.12)`;
    e.currentTarget.style.opacity = "0.24";

    setDraggingIdx(piece.index);
    dragRef.current = {
      piece,
      pointerId: e.pointerId,
      sourceEl: e.currentTarget,
      originX: rect.left + rect.width / 2,
      originY: rect.top + rect.height / 2,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      snapped: false,
    };
  };

  const handleHint = () => {
    if (!dockPieces[0]) return;
    setHintIdx(dockPieces[0].index);
    setMistakes((m) => m + 1);
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHintIdx(null), 2400);
  };

  const handleReplay = () => {
    setPlacedSet(new Set());
    setMistakes(0);
    setHintIdx(null);
    setDraggingIdx(null);
    setSeamsGone(false);
    setShowComplete(false);
    savedRef.current = false;
  };

  return (
    <main
      dir="ltr"
      className="fixed inset-0 z-30 flex h-[100dvh] w-[100vw] flex-col overflow-hidden bg-[#F5EFE4] text-[#3A2618] select-none touch-none"
    >
      <header
        className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 pt-[max(0.9rem,env(safe-area-inset-top))] transition-opacity duration-500 ${
          isComplete ? "opacity-0" : "opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={onBackToGallery}
          aria-label="Gallery"
          className="pointer-events-auto grid size-10 place-items-center rounded-full border border-[#8C725D]/22 bg-[#FFFDF8]/90 text-[#3A2618] backdrop-blur-md transition active:scale-95"
        >
          <ArrowLeft className="size-4.5" strokeWidth={2} />
        </button>

        <div className="pointer-events-auto hidden items-center gap-1.5 rounded-full border border-[#8C725D]/18 bg-[#FFFDF8]/86 px-3.5 py-1 text-[12px] font-semibold text-[#4A3728] backdrop-blur-md sm:flex">
          <span className="tabular-nums text-[#9B7A4A]">
            {String(stage.stageNumber).padStart(3, "0")}
          </span>
          <span className="text-[#8C725D]/50">·</span>
          <span className="max-w-[200px] truncate">{stage.titleEn}</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={handleHint}
            aria-label="Hint"
            className="grid size-9 place-items-center rounded-full border border-[#C5A26E]/50 bg-[#FFFDF8]/90 text-[#9B7A4A] backdrop-blur-md transition active:scale-95"
          >
            <Lightbulb className="size-4" strokeWidth={2} />
          </button>
          <div className="rounded-full border border-[#8C725D]/20 bg-[#FFFDF8]/90 px-3.5 py-1.5 text-[13px] font-bold tracking-tight text-[#3A2618] tabular-nums backdrop-blur-md">
            {placedSet.size} / {total}
          </div>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pt-16 pb-28 sm:px-6 sm:pt-18 sm:pb-32">
        <div
          className="relative w-full max-w-[min(94vw,680px)] rounded-[20px] border border-[#C8B79E] bg-[#FFFDF9] p-2 shadow-[0_24px_60px_-28px_rgba(48,30,14,0.42)] sm:rounded-[26px] sm:p-2.5"
          style={{
            aspectRatio: `${stage.width} / ${stage.height}`,
            maxHeight: "calc(100dvh - 186px)",
          }}
        >
          <div className="relative size-full overflow-hidden rounded-[14px] bg-[#2D2117] sm:rounded-[18px]">
            {/* CLEAR soft-shaded base artwork (dramatically clearer than before!) */}
            <img
              src={stage.image}
              alt={stage.titleEn}
              draggable={false}
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 size-full object-cover opacity-86 brightness-[0.80] saturate-[0.65] blur-[0.8px]"
            />

            <svg
              ref={svgRef}
              viewBox={`0 0 ${stage.width} ${stage.height}`}
              preserveAspectRatio="none"
              className="absolute inset-0 size-full"
            >
              <defs>
                {pieces.map((p) => (
                  <clipPath key={`cp-${stage.id}-${p.index}`} id={`cp-${stage.id}-${p.index}`}>
                    <path d={p.path} />
                  </clipPath>
                ))}
              </defs>

              {pieces.map((p) => {
                if (!placedSet.has(p.index)) return null;
                return (
                  <g
                    key={`p-${p.index}`}
                    ref={(n) => {
                      if (n) placedGroupRefs.current.set(p.index, n);
                      else placedGroupRefs.current.delete(p.index);
                    }}
                    style={{ transformBox: "fill-box", transformOrigin: "center" }}
                    clipPath={`url(#cp-${stage.id}-${p.index})`}
                  >
                    <image
                      href={stage.image}
                      x={0}
                      y={0}
                      width={stage.width}
                      height={stage.height}
                      preserveAspectRatio="xMidYMid slice"
                    />
                  </g>
                );
              })}

              {seamsGone && (
                <image
                  href={stage.image}
                  x={0}
                  y={0}
                  width={stage.width}
                  height={stage.height}
                  preserveAspectRatio="xMidYMid slice"
                  className="animate-in fade-in duration-700"
                />
              )}

              {!seamsGone &&
                pieces.map((p) => {
                  const placed = placedSet.has(p.index);
                  if (placed) return null;
                  const isHint = hintIdx === p.index;
                  const isTarget = draggingIdx === p.index;
                  return (
                    <path
                      key={`s-${p.index}`}
                      ref={(n) => {
                        if (n) slotPathRefs.current.set(p.index, n);
                        else slotPathRefs.current.delete(p.index);
                      }}
                      d={p.path}
                      fill={
                        isHint
                          ? "rgba(229,185,101,0.36)"
                          : isTarget
                            ? "rgba(255,250,240,0.18)"
                            : "rgba(32,22,14,0.22)"
                      }
                      stroke={
                        isHint
                          ? "#F2C978"
                          : isTarget
                            ? "rgba(255,248,225,0.95)"
                            : "rgba(255,250,240,0.48)"
                      }
                      strokeWidth={isHint ? 3.5 : isTarget ? 2.4 : 1.1}
                      className={isHint ? "animate-pulse" : ""}
                    />
                  );
                })}
            </svg>
          </div>
        </div>
      </div>

      {/* Slim Bottom Floating Dock showing 3 REAL cropped HD jigsaw piece tiles */}
      {!isComplete && dockPieces.length > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.95rem,env(safe-area-inset-bottom))] z-20 flex justify-center px-3">
          <div className="pointer-events-auto flex items-center gap-3 rounded-[24px] border border-[#8C725D]/22 bg-[#FFFDF8]/90 px-3.5 py-2.5 shadow-[0_14px_34px_-16px_rgba(48,30,14,0.36)] backdrop-blur-xl">
            {dockPieces.map((piece) => (
              <div
                key={`dk-${piece.index}`}
                onPointerDown={(e) => startPieceDrag(e, piece)}
                role="button"
                tabIndex={0}
                aria-label={`Drag piece ${piece.index + 1}`}
                className="relative size-[68px] shrink-0 cursor-grab touch-none overflow-hidden rounded-[12px] border-2 border-[#C8B79E] bg-[#2D2117] shadow-sm transition-transform duration-150 active:cursor-grabbing active:scale-95 sm:size-[74px]"
              >
                <img
                  src={stage.image}
                  alt=""
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute max-w-none select-none"
                  style={{
                    width: `${stage.cols * 100}%`,
                    height: `${stage.rows * 100}%`,
                    left: `${-piece.col * 100}%`,
                    top: `${-piece.row * 100}%`,
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {isComplete && showComplete && (
        <CompletionPlaque
          stage={stage}
          stars={stars}
          onReplay={handleReplay}
          onGallery={onBackToGallery}
          onNext={onSelectNextStage}
        />
      )}

      {/* Zero-rerender 60fps floating cropped-piece drag ghost */}
      <div
        ref={ghostRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-50 size-[74px] overflow-hidden rounded-[12px] border-2 border-[#E5B965] bg-[#2D2117] shadow-[0_16px_30px_-10px_rgba(40,24,10,0.45)] will-change-transform"
        style={{ opacity: 0, transform: "translate3d(-999px, -999px, 0)" }}
      >
        <img
          ref={ghostImgRef}
          src={stage.image}
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute max-w-none select-none"
        />
      </div>
    </main>
  );
}

function CompletionPlaque({
  stage,
  stars,
  onReplay,
  onGallery,
  onNext,
}: {
  stage: MuseumStageDef;
  stars: 1 | 2 | 3;
  onReplay: () => void;
  onGallery: () => void;
  onNext: () => void;
}) {
  const hasNext = stage.stageNumber < PUZZLE_STAGES.length;
  return (
    <div
      dir="rtl"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-4 animate-in fade-in slide-in-from-bottom-4 duration-500"
    >
      <div className="flex w-full max-w-md flex-col items-center gap-3 rounded-[26px] border border-[#C8B79E]/80 bg-[#FFFDF8]/95 px-5 py-4 text-center shadow-[0_24px_56px_-22px_rgba(40,24,10,0.42)] backdrop-blur-xl">
        <div className="flex items-center gap-1">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`size-5 ${
                s <= stars
                  ? "fill-[#D4A455] text-[#B88435]"
                  : "fill-[#EAE0CF] text-[#CBBAA3]"
              }`}
            />
          ))}
        </div>
        <div>
          <h2 className="font-display text-[17px] font-black text-[#3A2618]">
            {stage.titleAr}
          </h2>
          <p className="mt-0.5 text-[11.5px] font-semibold text-[#8C725D]" dir="ltr">
            {stage.titleEn} · {stage.artistEn}
            {stage.year ? ` (${stage.year})` : ""}
          </p>
        </div>
        <div className="grid w-full grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onReplay}
            className="flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#C8B79E] bg-[#FFFDF9] text-[12px] font-bold text-[#3A2618] transition active:scale-95"
          >
            <RotateCcw className="size-3.5" strokeWidth={2.2} />
            <span>إعادة</span>
          </button>
          <button
            type="button"
            onClick={onGallery}
            className="flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#C8B79E] bg-[#F2E9DA] text-[12px] font-bold text-[#3A2618] transition active:scale-95"
          >
            <LayoutGrid className="size-3.5" strokeWidth={2.2} />
            <span>المراحل</span>
          </button>
          <button
            type="button"
            onClick={onNext}
            className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#3A2618] text-[12px] font-bold text-[#FAF5EB] transition active:scale-95"
          >
            <span>{hasNext ? "التالية" : "الأولى"}</span>
            <ArrowRight className="size-3.5 rotate-180" strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function RoomBuilderPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const allowed = canAccessRoomBuilder(user?.id, isDev);

  const [progress, setProgress] = useState<PuzzleProgressMap>(() =>
    loadPuzzleProgress()
  );
  const [activeStageNumber, setActiveStageNumber] = useState<number | null>(null);
  const [filter, setFilter] = useState<GalleryFilter>("all");

  const totals = useMemo(() => getPuzzleTotals(progress), [progress]);

  const filteredStages = useMemo(() => {
    if (filter === "verified") return PUZZLE_STAGES.filter((s) => s.mode === "hotspot");
    if (filter === "30") return PUZZLE_STAGES.filter((s) => s.count === 30);
    if (filter === "60") return PUZZLE_STAGES.filter((s) => s.count === 60);
    if (filter === "100") return PUZZLE_STAGES.filter((s) => s.count === 100);
    return PUZZLE_STAGES;
  }, [filter]);

  const activeStage = useMemo(() => {
    if (activeStageNumber === null) return null;
    return PUZZLE_STAGES.find((s) => s.stageNumber === activeStageNumber) ?? null;
  }, [activeStageNumber]);

  if (!allowed) {
    return <Navigate to="/" replace />;
  }

  if (activeStage) {
    const common = {
      stage: activeStage,
      onBackToGallery: () => setActiveStageNumber(null),
      onSelectNextStage: () => {
        const nextNum =
          activeStage.stageNumber < PUZZLE_STAGES.length
            ? activeStage.stageNumber + 1
            : 1;
        setActiveStageNumber(nextNum);
      },
      onProgressUpdated: setProgress,
    };
    return activeStage.mode === "hotspot" ? (
      <VerifiedHotspotPlayer key={activeStage.id} {...common} />
    ) : (
      <VisualJigsawPlayer key={activeStage.id} {...common} />
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-[100dvh] w-full bg-[#F5EFE4] pb-16 text-[#3A2618]"
    >
      <header className="sticky top-0 z-20 border-b border-[#C8B79E]/55 bg-[#F5EFE4]/94 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => goSmartBack(navigate, "/room-builder", "/")}
              aria-label="رجوع"
              className="grid size-10 shrink-0 place-items-center rounded-full border border-[#8C725D]/25 bg-[#FFFDF8] text-[#3A2618] transition active:scale-95"
            >
              <ArrowRight className="size-4.5" strokeWidth={2} />
            </button>
            <div>
              <h1 className="font-display text-[17px] font-black leading-tight text-[#3A2618]">
                متحف البازل
              </h1>
              <p className="text-[11px] font-semibold text-[#8C725D]">
                150 لوحة عالمية حقيقية
              </p>
            </div>
          </div>

          <div
            dir="ltr"
            className="flex items-center gap-1.5 rounded-full border border-[#C5A26E]/45 bg-[#FFFDF8] px-3 py-1.5 text-[11.5px] font-extrabold text-[#3A2618] tabular-nums"
          >
            <Star className="size-3.5 fill-[#D4A455] text-[#B88435]" />
            <span>
              {totals.completedStages} / {totals.totalStages}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 pt-4">
        {/* Clean Minimal Filter Pills */}
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: "الكل · 150" },
              { id: "verified", label: "1–10 · مفردات حقيقية (15)" },
              { id: "30", label: "11–30 · بازل 30" },
              { id: "60", label: "31–100 · بازل 60" },
              { id: "100", label: "101–150 · بازل 100" },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-3 py-1.5 text-[11.5px] font-bold transition active:scale-95 ${
                  active
                    ? "bg-[#3A2618] text-[#FAF5EB]"
                    : "border border-[#C8B79E]/75 bg-[#FFFDF8] text-[#6B523E]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Fast virtualized 150-painting museum gallery */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredStages.map((stage) => {
            const rec = progress.completed[stage.id];
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveStageNumber(stage.stageNumber)}
                className="group flex flex-col overflow-hidden rounded-[18px] border border-[#D4C5AE] bg-[#FFFDF8] p-1.5 text-start transition-transform duration-150 active:scale-[0.98] [content-visibility:auto] [contain-intrinsic-size:190px]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[13px] bg-[#E8DEC9]">
                  <img
                    src={stage.image}
                    alt={stage.titleAr}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <span
                    dir="ltr"
                    className="absolute right-1.5 top-1.5 rounded-full bg-[#3A2618]/85 px-2 py-0.5 text-[9.5px] font-extrabold text-[#FAF5EB] tabular-nums"
                  >
                    {String(stage.stageNumber).padStart(3, "0")}
                  </span>
                  <span className="absolute bottom-1.5 left-1.5 rounded-full bg-[#FFFDF8]/92 px-2 py-0.5 text-[9.5px] font-bold text-[#3A2618]">
                    {stage.mode === "hotspot" ? "15 مفردة دقيقة" : `${stage.count} قطعة`}
                  </span>
                </div>

                <div className="px-1 pb-1 pt-2">
                  <div className="flex items-start justify-between gap-1">
                    <h2 className="truncate font-display text-[12px] font-extrabold text-[#3A2618]">
                      {stage.titleAr}
                    </h2>
                    {rec && (
                      <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`size-2.5 ${
                              s <= rec.stars
                                ? "fill-[#D4A455] text-[#B88435]"
                                : "fill-[#E8DEC9] text-[#CBBAA3]"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[10px] font-medium text-[#8C725D]" dir="ltr">
                    {stage.artistEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
