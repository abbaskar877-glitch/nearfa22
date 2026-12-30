import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  LayoutGrid,
  Lightbulb,
  RotateCcw,
  Search,
  Shuffle,
  Star,
  Volume2,
  X,
} from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  buildJigsawGrid,
  type JigsawPieceGeometry,
} from "../components/room-builder/jigsawPaths";
import { PuzzleAudioBar } from "../components/room-builder/PuzzleAudioBar";
import {
  buildStagePieceWordMap,
  type PieceLearningEntry,
} from "../data/artVocabularyBank";
import {
  LOCAL_PUZZLE_STAGES,
  canAccessRoomBuilder,
  getPuzzleTotals,
  loadPuzzleProgress,
  savePuzzleStageComplete,
  subscribePuzzleStages,
  type MuseumStageDef,
  type PuzzleProgressMap,
} from "../data/roomBuilderData";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import {
  addOrUpdateReviewItem,
  loadReviewItems,
  makeReviewKey,
} from "../lib/reviewStore";
import { goSmartBack } from "../lib/routeHistory";
import { stopAllSpeech } from "../lib/prefs";
import { playAudio } from "../utils/audioEngine";
import { focusSoundEngine } from "../utils/focusSounds";

type GalleryFilter = "all" | "verified" | "completed";

interface RevealedPieceRecord {
  pieceIndex: number;
  word: string;
  arabic: string;
  ipa: string;
  isVerifiedObject: boolean;
  revealedAt: number;
}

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

type WordDisplayMode = "image" | "all";

function getReviewKeyForWord(word: string): string {
  return makeReviewKey({ kind: "word", lang: "en", target: word });
}

/**
 * Renders an exact curved interlocking jigsaw tile matching its true shape and pixels
 * inside the painting board (used for both dock previews and the floating drag ghost).
 */
function JigsawPieceThumb({
  piece,
  stage,
  idPrefix,
  strokeColor = "rgba(58,38,24,0.36)",
  strokeWidth,
}: {
  piece: JigsawPieceGeometry;
  stage: MuseumStageDef;
  idPrefix: string;
  strokeColor?: string;
  strokeWidth?: number;
}) {
  const padX = piece.w * 0.28;
  const padY = piece.h * 0.28;
  const vbX = piece.x - padX;
  const vbY = piece.y - padY;
  const vbW = piece.w + padX * 2;
  const vbH = piece.h + padY * 2;
  const clipId = `${idPrefix}-${stage.id}-${piece.index}`;
  const sw = strokeWidth ?? Math.max(1.2, Math.min(piece.w, piece.h) * 0.032);

  return (
    <svg
      viewBox={`${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`}
      className="pointer-events-none size-full overflow-visible drop-shadow-[0_3px_6px_rgba(40,24,10,0.28)]"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={piece.path} />
        </clipPath>
      </defs>
      <image
        href={stage.image}
        x={0}
        y={0}
        width={stage.width}
        height={stage.height}
        preserveAspectRatio="xMidYMid slice"
        clipPath={`url(#${clipId})`}
      />
      <path
        d={piece.path}
        fill="none"
        stroke={strokeColor}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Unified 10x10 (100-piece) interlocking museum jigsaw puzzle player used across ALL 500 stages.
 * - Stages 1–10 reveal exact hand-verified visible object names when those tiles snap in.
 * - All remaining tiles teach unique curated Fine-Art vocabulary paired with real sampled RGB/HSL pigment tones.
 * - Supports instant English audio playback, IPA pronunciation, Save-to-Review SRS integration,
 *   and a calm scrollable history of discovered words below the frame.
 */
function UnifiedJigsawPlayer({
  stage,
  totalStages,
  onBackToGallery,
  onSelectNextStage,
  onProgressUpdated,
}: {
  stage: MuseumStageDef;
  totalStages: number;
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

  const pieceWords = useMemo<PieceLearningEntry[]>(
    () => buildStagePieceWordMap(stage),
    [stage]
  );

  const shuffled = useMemo(
    () => deterministicShuffle(pieces, stage.stageNumber * 29 + 5),
    [pieces, stage.stageNumber]
  );

  const [placedSet, setPlacedSet] = useState<Set<number>>(() => new Set());
  const [revealedList, setRevealedList] = useState<RevealedPieceRecord[]>([]);
  const [wordMode, setWordMode] = useState<WordDisplayMode>(() =>
    stage.hasVerifiedObjects ? "image" : "all"
  );
  const [savedKeys, setSavedKeys] = useState<Set<string>>(() => {
    try {
      const items = loadReviewItems();
      return new Set(items.map((it) => it.id));
    } catch {
      return new Set();
    }
  });
  const [mistakes, setMistakes] = useState(0);
  const [hintIdx, setHintIdx] = useState<number | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [draggingPiece, setDraggingPiece] = useState<JigsawPieceGeometry | null>(null);
  const [seamsGone, setSeamsGone] = useState(false);
  const [showComplete, setShowComplete] = useState(false);
  const [recentIdx, setRecentIdx] = useState<number | null>(null);
  const [speakingWord, setSpeakingWord] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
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
  const savedStageRef = useRef(false);

  const total = pieces.length;
  const totalVerifiedInStage = stage.hotspots?.length ?? 0;
  const isComplete = placedSet.size >= total;
  const dockPieces = useMemo(
    () => shuffled.filter((p) => !placedSet.has(p.index)).slice(0, 3),
    [placedSet, shuffled]
  );
  const displayedList = useMemo(
    () =>
      wordMode === "image"
        ? revealedList.filter((r) => r.isVerifiedObject)
        : revealedList,
    [revealedList, wordMode]
  );
  const latestRevealed = displayedList[0] ?? null;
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
        { opacity: 1, transform: "scale(1.04)", offset: 0.6 },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
  }, [recentIdx]);

  useEffect(() => {
    if (!isComplete || savedStageRef.current) return;
    savedStageRef.current = true;
    onProgressUpdated(savePuzzleStageComplete(stage.id, mistakes));
    playPuzzleSound("complete");
    const t1 = window.setTimeout(() => setSeamsGone(true), 260);
    const t2 = window.setTimeout(() => setShowComplete(true), 900);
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

  const revealPieceWord = useCallback(
    (piece: JigsawPieceGeometry) => {
      const entry = pieceWords[piece.index];
      if (!entry) return;
      const record: RevealedPieceRecord = {
        pieceIndex: piece.index,
        word: entry.word,
        arabic: entry.arabic,
        ipa: entry.ipa,
        isVerifiedObject: entry.isVerifiedObject,
        revealedAt: Date.now(),
      };
      setRevealedList((prev) => [record, ...prev.filter((r) => r.pieceIndex !== piece.index)]);
    },
    [pieceWords]
  );

  const handleSpeak = useCallback((word: string) => {
    setSpeakingWord(word);
    void Promise.resolve(playAudio(word, { lang: "en", key: `rb-${word}` })).finally(
      () => setSpeakingWord((p) => (p === word ? null : p))
    );
    window.setTimeout(() => setSpeakingWord((p) => (p === word ? null : p)), 1500);
  }, []);

  const handleSaveToReview = useCallback((item: RevealedPieceRecord) => {
    const key = getReviewKeyForWord(item.word);
    addOrUpdateReviewItem(
      {
        kind: "word",
        target: item.word,
        meaningAr: item.arabic,
        pron: item.ipa || undefined,
        lang: "en",
        sourceType: "dictionary",
        sourceLabelAr: "متحف البازل",
        sourceUrl: "/room-builder",
      },
      { asManual: true }
    );
    setSavedKeys((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
    navigator.vibrate?.(12);
  }, []);

  const handleMove = useCallback(
    (clientX: number, clientY: number, pointerId: number, pointerType: string) => {
      const drag = dragRef.current;
      const ghost = ghostRef.current;
      if (!drag || !ghost || pointerId !== drag.pointerId) return;
      if (!drag.moved && Math.hypot(clientX - drag.startX, clientY - drag.startY) > 4) {
        drag.moved = true;
      }
      const liftY = pointerType === "touch" ? 50 : 12;
      const gx = clientX;
      const gy = clientY - liftY;
      ghost.style.transform = `translate3d(${gx}px, ${gy}px, 0) translate(-50%, -50%) scale(1.12)`;

      // Check snap proximity SILENTLY — NEVER highlight or reveal the target slot!
      // The slot location ONLY appears when the user explicitly taps the Lightbulb hint button.
      const svgPt = toSvg(gx, gy);
      if (svgPt) {
        const dist = Math.hypot(svgPt.x - drag.piece.cx, svgPt.y - drag.piece.cy);
        const snapR = Math.max(drag.piece.w, drag.piece.h) * 0.96;
        drag.snapped = dist <= snapR;
      } else {
        drag.snapped = false;
      }
    },
    [toSvg]
  );

  const handleEnd = useCallback(
    (pointerId: number) => {
      const drag = dragRef.current;
      const ghost = ghostRef.current;
      if (!drag || !ghost || pointerId !== drag.pointerId) return;
      dragRef.current = null;
      try {
        if (drag.sourceEl.hasPointerCapture(pointerId)) {
          drag.sourceEl.releasePointerCapture(pointerId);
        }
      } catch {
        // ignore
      }
      setDraggingIdx(null);
      setDraggingPiece(null);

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
        revealPieceWord(drag.piece);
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
    },
    [revealPieceWord]
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current || e.pointerId !== dragRef.current.pointerId) return;
      handleMove(e.clientX, e.clientY, e.pointerId, e.pointerType);
    };
    const onUp = (e: PointerEvent) => handleEnd(e.pointerId);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [handleEnd, handleMove]);

  const startPieceDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    piece: JigsawPieceGeometry
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (dragRef.current || !ghostRef.current) return;

    const target = e.currentTarget;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }

    const rect = target.getBoundingClientRect();
    const liftY = e.pointerType === "touch" ? 50 : 12;

    const ghost = ghostRef.current;
    ghost.style.opacity = "1";
    ghost.style.transform = `translate3d(${e.clientX}px, ${e.clientY - liftY}px, 0) translate(-50%, -50%) scale(1.12)`;
    target.style.opacity = "0.24";

    setDraggingIdx(piece.index);
    setDraggingPiece(piece);
    dragRef.current = {
      piece,
      pointerId: e.pointerId,
      sourceEl: target,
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
    setRevealedList([]);
    setMistakes(0);
    setHintIdx(null);
    setDraggingIdx(null);
    setSeamsGone(false);
    setShowComplete(false);
    setRecentIdx(null);
    savedStageRef.current = false;
  };

  return (
    <main
      dir="rtl"
      className="fixed inset-0 flex h-[100dvh] w-[100vw] flex-col overflow-hidden bg-[#F5EFE4] text-[#3A2618] select-none"
    >
      {/* LOCKED TOP AREA: Audio bar + Minimal Header + Instruction + Painting + 3-Tile Dock (NEVER scrolls!) */}
      <div className="shrink-0 bg-[#F5EFE4]">
        <PuzzleAudioBar />

        <header className="flex items-center justify-between gap-2 px-4 pt-1 pb-1.5">
          <button
            type="button"
            onClick={onBackToGallery}
            aria-label="العودة للمعرض"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-[#8C725D]/22 bg-[#FFFDF8] text-[#3A2618] transition active:scale-95"
          >
            <ArrowRight className="size-4" strokeWidth={2} />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <p
              dir="ltr"
              className="truncate text-[11.5px] font-bold tracking-tight text-[#4A3728]"
            >
              <span className="tabular-nums text-[#9B7A4A]">
                {String(stage.stageNumber).padStart(3, "0")}
              </span>
              <span className="mx-1.5 text-[#C8B79E]">·</span>
              <span>{stage.titleEn}</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5" dir="ltr">
            {!isComplete && (
              <button
                type="button"
                onClick={handleHint}
                aria-label="تلميح"
                className="grid size-8.5 place-items-center rounded-full border border-[#C5A26E]/55 bg-[#FFFDF8] text-[#9B7A4A] transition active:scale-95"
              >
                <Lightbulb className="size-4" strokeWidth={2} />
              </button>
            )}
            <div className="rounded-full border border-[#8C725D]/20 bg-[#FFFDF8] px-3 py-1 text-[12px] font-bold tracking-tight text-[#3A2618] tabular-nums">
              {placedSet.size} / {total}
            </div>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-[680px] flex-col items-center px-3 pt-1 sm:px-5">
          {/* Centerpiece 10x10 Interlocking Jigsaw Frame */}
          <div
            dir="ltr"
            className="relative w-full rounded-[18px] border border-[#C8B79E] bg-[#FFFDF9] p-1.5 shadow-[0_18px_42px_-26px_rgba(48,30,14,0.38)] sm:rounded-[22px] sm:p-2"
            style={{
              aspectRatio: `${stage.width} / ${stage.height}`,
              maxHeight: "48dvh",
            }}
          >
            <div className="relative size-full overflow-hidden rounded-[12px] bg-[#2D2117] sm:rounded-[15px]">
              <img
                src={stage.image}
                alt={stage.titleEn}
                draggable={false}
                referrerPolicy="no-referrer"
                className={`pointer-events-none absolute inset-0 size-full object-cover transition-all duration-700 ${
                  isComplete
                    ? "opacity-100 brightness-100 saturate-100"
                    : "opacity-90 brightness-[0.84] saturate-[0.76] blur-[0.5px]"
                }`}
              />

              <svg
                ref={svgRef}
                viewBox={`0 0 ${stage.width} ${stage.height}`}
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 size-full"
              >
                <defs>
                  {pieces.map((p) => (
                    <clipPath
                      key={`cp-${stage.id}-${p.index}`}
                      id={`cp-${stage.id}-${p.index}`}
                    >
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
                    // Slot location ONLY glows when the user explicitly clicks the Lightbulb hint!
                    const isHint = hintIdx === p.index;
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
                            ? "rgba(229,185,101,0.38)"
                            : "rgba(32,22,14,0.20)"
                        }
                        stroke={
                          isHint
                            ? "#F2C978"
                            : "rgba(255,250,240,0.48)"
                        }
                        strokeWidth={isHint ? 3.6 : 1.05}
                        className={isHint ? "animate-pulse" : ""}
                      />
                    );
                  })}
              </svg>
            </div>
          </div>

          {/* 3-Tile EXACT-SHAPE Interlocking Dock + Stacked Word Mode Toggles on the LEFT */}
          {!isComplete && dockPieces.length > 0 && (
            <div className="mt-2.5 flex w-full items-center justify-between gap-2 pb-1">
              {/* Right side (RTL start): 3 exact interlocking jigsaw pieces */}
              <div className="flex flex-1 touch-none items-center justify-center gap-2 rounded-[22px] border border-[#C8B79E]/75 bg-[#FFFDF8] px-2.5 py-2 shadow-[0_10px_24px_-14px_rgba(48,30,14,0.28)] sm:gap-3 sm:px-3.5">
                {dockPieces.map((piece) => (
                  <div
                    key={`dk-${piece.index}`}
                    onPointerDown={(e) => startPieceDrag(e, piece)}
                    onPointerMove={(e) => {
                      if (!dragRef.current || e.pointerId !== dragRef.current.pointerId) return;
                      handleMove(e.clientX, e.clientY, e.pointerId, e.pointerType);
                    }}
                    onPointerUp={(e) => handleEnd(e.pointerId)}
                    onPointerCancel={(e) => handleEnd(e.pointerId)}
                    onDragStart={(e) => e.preventDefault()}
                    onContextMenu={(e) => e.preventDefault()}
                    role="button"
                    tabIndex={0}
                    aria-label={`اسحب القطعة ${piece.index + 1}`}
                    className="relative grid size-[64px] shrink-0 cursor-grab touch-none place-items-center transition-transform duration-150 [-webkit-touch-callout:none] [-webkit-user-select:none] active:cursor-grabbing active:scale-95 sm:size-[74px]"
                  >
                    <JigsawPieceThumb
                      piece={piece}
                      stage={stage}
                      idPrefix="dk"
                      strokeColor={
                        draggingIdx === piece.index
                          ? "#E5B965"
                          : "rgba(58,38,24,0.40)"
                      }
                    />
                  </div>
                ))}
              </div>

              {/* Left side (RTL end): Two stacked compact toggle buttons (full text clearly visible!) */}
              <div className="flex w-[104px] shrink-0 flex-col gap-1.5 sm:w-[122px]">
                <button
                  type="button"
                  onClick={() => setWordMode("image")}
                  className={`flex min-h-[34px] w-full items-center justify-center rounded-[12px] border px-1.5 py-1 text-center text-[9.5px] font-extrabold leading-[1.22] transition active:scale-95 sm:text-[10.5px] ${
                    wordMode === "image"
                      ? "border-[#3A2618] bg-[#3A2618] text-[#FAF5EB] shadow-sm"
                      : "border-[#C8B79E] bg-[#FFFDF8] text-[#5E4634]"
                  }`}
                >
                  عرض كلمات الصورة فقط
                </button>
                <button
                  type="button"
                  onClick={() => setWordMode("all")}
                  className={`flex min-h-[34px] w-full items-center justify-center rounded-[12px] border px-1.5 py-1 text-center text-[9.5px] font-extrabold leading-[1.22] transition active:scale-95 sm:text-[10.5px] ${
                    wordMode === "all"
                      ? "border-[#7E9176] bg-[#7E9176] text-white shadow-sm"
                      : "border-[#C8B79E] bg-[#FFFDF8] text-[#5E4634]"
                  }`}
                >
                  عرض أي كلمة للتعلم
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ONLY THIS LOWER LEARNING TRAY SCROLLS — painting, dock & header stay 100% locked in place! */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y px-3 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-5">
        <div className="mx-auto w-full max-w-[680px]">

        {/* Active Revealed Word Learning Card directly below the dock */}
        <section className="mt-1 w-full">
          {latestRevealed ? (
            <div
              key={latestRevealed.pieceIndex}
              className="rounded-[22px] border border-[#C8B79E]/80 bg-[#FFFDF8] p-4 shadow-[0_12px_28px_-20px_rgba(48,30,14,0.28)] animate-in fade-in slide-in-from-bottom-2 duration-250"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-1.5 text-[10.5px] font-bold text-[#8C725D]">
                    <span
                      className={`size-1.5 rounded-full ${
                        latestRevealed.isVerifiedObject
                          ? "bg-[#7E9176]"
                          : "bg-[#C5A26E]"
                      }`}
                    />
                    <span>
                      {latestRevealed.isVerifiedObject
                        ? "معلم موثّق في اللوحة"
                        : "مفردة مهمّة"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-2" dir="ltr">
                    <h2 className="font-display text-[22px] font-black leading-tight text-[#3A2618]">
                      {latestRevealed.word}
                    </h2>
                    {latestRevealed.ipa && (
                      <span className="font-serif text-[13.5px] italic text-[#8C725D]">
                        {latestRevealed.ipa}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-[14.5px] font-bold text-[#5E4634]">
                    {latestRevealed.arabic}
                  </p>
                </div>

                {/* Audio + Save to Review controls */}
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSpeak(latestRevealed.word)}
                    aria-label="استماع للنطق"
                    className={`grid size-10 place-items-center rounded-full border transition active:scale-95 ${
                      speakingWord === latestRevealed.word
                        ? "border-[#7E9176] bg-[#7E9176] text-white"
                        : "border-[#C8B79E] bg-[#F5EFE4] text-[#3A2618]"
                    }`}
                  >
                    <Volume2 className="size-4.5" strokeWidth={2.1} />
                  </button>
                  {(() => {
                    const saved = savedKeys.has(getReviewKeyForWord(latestRevealed.word));
                    return (
                      <button
                        type="button"
                        onClick={() => handleSaveToReview(latestRevealed)}
                        className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition active:scale-95 ${
                          saved
                            ? "border-[#7E9176] bg-[#7E9176] text-white"
                            : "border-[#3A2618] bg-[#3A2618] text-[#FAF5EB]"
                        }`}
                      >
                        {saved ? (
                          <>
                            <BookmarkCheck className="size-3.5" strokeWidth={2.2} />
                            <span>تم الحفظ</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="size-3.5" strokeWidth={2.2} />
                            <span>حفظ</span>
                          </>
                        )}
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>
          ) : wordMode === "image" && !stage.hasVerifiedObjects ? (
            <div className="rounded-[18px] border border-dashed border-[#C8B79E] bg-[#FFFDF8]/60 px-4 py-3 text-center text-[12px] font-semibold text-[#8C725D]">
              هذه اللوحة لا تحتوي على كلمات صورة موثّقة — اختر «عرض أي كلمة للتعلم»
            </div>
          ) : (
            <div className="rounded-[18px] border border-dashed border-[#C8B79E] bg-[#FFFDF8]/60 px-4 py-3 text-center text-[12px] font-semibold text-[#8C725D]">
              {wordMode === "image"
                ? "لا تظهر هنا إلا القطع التي لها معلم حقيقي في اللوحة"
                : "ضع أول قطعة ليظهر اسمها ومعناها ونطقها هنا"}
            </div>
          )}
        </section>

        {/* Scrollable Discovered Words List */}
        {displayedList.length > 0 && (
          <section className="mt-4 w-full pb-6">
            <div className="mb-2 flex items-center justify-between px-1">
              <h3 className="text-[12.5px] font-extrabold text-[#5E4634]">
                {wordMode === "image" ? "كلمات اللوحة الموثّقة" : "الكلمات المكتشفة"}
              </h3>
              <span className="text-[11px] font-bold text-[#8C725D] tabular-nums">
                {displayedList.length} /{" "}
                {wordMode === "image" ? totalVerifiedInStage : total}
              </span>
            </div>

            <div className="divide-y divide-[#E4D8C4] overflow-hidden rounded-[20px] border border-[#D7C9B3] bg-[#FFFDF8]">
              {displayedList.map((item) => {
                const isSaved = savedKeys.has(getReviewKeyForWord(item.word));
                const isSpeaking = speakingWord === item.word;
                return (
                  <div
                    key={item.pieceIndex}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleSpeak(item.word)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-start"
                    >
                      <span
                        className={`size-2 shrink-0 rounded-full ${
                          item.isVerifiedObject ? "bg-[#7E9176]" : "bg-[#C5A26E]"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-1.5" dir="ltr">
                          <span className="truncate text-[13.5px] font-extrabold text-[#3A2618]">
                            {item.word}
                          </span>
                          {item.ipa && (
                            <span className="truncate font-serif text-[11px] italic text-[#8C725D]">
                              {item.ipa}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[12px] font-semibold text-[#6F5744]">
                          {item.arabic}
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSpeak(item.word)}
                        aria-label="نطق الكلمة"
                        className={`grid size-8 place-items-center rounded-full transition active:scale-95 ${
                          isSpeaking
                            ? "bg-[#7E9176] text-white"
                            : "bg-[#F3EBDD] text-[#6B523E]"
                        }`}
                      >
                        <Volume2 className="size-3.5" strokeWidth={2.1} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveToReview(item)}
                        aria-label="حفظ للمراجعة"
                        className={`grid size-8 place-items-center rounded-full transition active:scale-95 ${
                          isSaved
                            ? "bg-[#7E9176] text-white"
                            : "bg-[#F3EBDD] text-[#3A2618]"
                        }`}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="size-3.5" strokeWidth={2.2} />
                        ) : (
                          <Bookmark className="size-3.5" strokeWidth={2.1} />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
        </div>
      </div>

      {isComplete && showComplete && (
        <CompletionPlaque
          stage={stage}
          totalStages={totalStages}
          stars={stars}
          onReplay={handleReplay}
          onGallery={onBackToGallery}
          onNext={onSelectNextStage}
        />
      )}

      {/* Zero-rerender 60fps floating EXACT-SHAPE interlocking jigsaw drag ghost */}
      <div
        ref={ghostRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-50 size-[80px] will-change-transform"
        style={{ opacity: 0, transform: "translate3d(-999px, -999px, 0)" }}
      >
        {draggingPiece && (
          <JigsawPieceThumb
            piece={draggingPiece}
            stage={stage}
            idPrefix="gh"
            strokeColor="#E5B965"
            strokeWidth={Math.max(2, Math.min(draggingPiece.w, draggingPiece.h) * 0.045)}
          />
        )}
      </div>
    </main>
  );
}

function CompletionPlaque({
  stage,
  totalStages,
  stars,
  onReplay,
  onGallery,
  onNext,
}: {
  stage: MuseumStageDef;
  totalStages: number;
  stars: 1 | 2 | 3;
  onReplay: () => void;
  onGallery: () => void;
  onNext: () => void;
}) {
  const hasNext = stage.stageNumber < totalStages;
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
            <ArrowLeft className="size-3.5" strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </div>
  );
}

const GALLERY_BATCH_SIZE = 48;

export function RoomBuilderPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const allowed = canAccessRoomBuilder(user?.id, isDev);

  const [allStages, setAllStages] = useState<MuseumStageDef[]>(LOCAL_PUZZLE_STAGES);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [progress, setProgress] = useState<PuzzleProgressMap>(() =>
    loadPuzzleProgress()
  );
  const [activeStageNumber, setActiveStageNumber] = useState<number | null>(null);
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(GALLERY_BATCH_SIZE);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!allowed) return;
    return subscribePuzzleStages((loaded, done) => {
      setAllStages(loaded);
      setIsLoadingCatalog(!done);
    });
  }, [allowed]);

  const totals = useMemo(
    () => getPuzzleTotals(progress, allStages),
    [allStages, progress]
  );

  useEffect(() => {
    return () => {
      stopAllSpeech();
      focusSoundEngine.stop();
    };
  }, []);

  const filteredStages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allStages.filter((s) => {
      if (filter === "verified" && !s.hasVerifiedObjects) return false;
      if (filter === "completed" && !progress.completed[s.id]) return false;
      if (!q) return true;
      return (
        s.titleEn.toLowerCase().includes(q) ||
        s.titleAr.toLowerCase().includes(q) ||
        s.artistEn.toLowerCase().includes(q) ||
        s.artistAr.toLowerCase().includes(q) ||
        String(s.stageNumber).includes(q)
      );
    });
  }, [allStages, filter, progress.completed, search]);

  useEffect(() => {
    setVisibleCount(GALLERY_BATCH_SIZE);
  }, [filter, search]);

  useEffect(() => {
    if (activeStageNumber !== null) return;
    const node = sentinelRef.current;
    if (!node) return;
    if (visibleCount >= filteredStages.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) =>
            Math.min(filteredStages.length, prev + GALLERY_BATCH_SIZE)
          );
        }
      },
      { rootMargin: "320px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [activeStageNumber, filteredStages.length, visibleCount]);

  const visibleStages = useMemo(
    () => filteredStages.slice(0, visibleCount),
    [filteredStages, visibleCount]
  );

  const activeStage = useMemo(() => {
    if (activeStageNumber === null) return null;
    return allStages.find((s) => s.stageNumber === activeStageNumber) ?? null;
  }, [activeStageNumber, allStages]);

  if (!allowed) {
    return <Navigate to="/" replace />;
  }

  if (activeStage) {
    return (
      <UnifiedJigsawPlayer
        key={activeStage.id}
        stage={activeStage}
        totalStages={allStages.length}
        onBackToGallery={() => setActiveStageNumber(null)}
        onSelectNextStage={() => {
          const nextNum =
            activeStage.stageNumber < allStages.length
              ? activeStage.stageNumber + 1
              : 1;
          setActiveStageNumber(nextNum);
        }}
        onProgressUpdated={setProgress}
      />
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-[100dvh] w-full bg-[#F5EFE4] pb-16 text-[#3A2618]"
    >
      <header className="sticky top-0 z-20 border-b border-[#C8B79E]/55 bg-[#F5EFE4]/94 pb-2.5 backdrop-blur-md">
        <PuzzleAudioBar />
        <div className="mx-auto mt-1 flex max-w-5xl items-center justify-between gap-3 px-4">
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
                {totals.totalStages.toLocaleString("en-US")} لوحة عالمية · 100 كلمة لكل لوحة
              </p>
            </div>
          </div>

          <div
            dir="ltr"
            className="flex items-center gap-1.5 rounded-full border border-[#C5A26E]/45 bg-[#FFFDF8] px-3 py-1.5 text-[11.5px] font-extrabold text-[#3A2618] tabular-nums"
          >
            <Star className="size-3.5 fill-[#D4A455] text-[#B88435]" />
            <span>
              {totals.completedStages} / {totals.totalStages.toLocaleString("en-US")}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 pt-4">
        {/* Compact search + calm filter row */}
        <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#8C725D]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم اللوحة أو الفنان أو الرقم..."
              className="h-10 w-full rounded-full border border-[#C8B79E]/80 bg-[#FFFDF8] pe-9 ps-9 text-[12.5px] font-semibold text-[#3A2618] placeholder:text-[#9A846F] focus:border-[#9B7A4A] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="مسح البحث"
                className="absolute left-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-[#8C725D] hover:bg-[#EFE5D5]"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: `الكل · ${(isLoadingCatalog ? totals.totalStages : allStages.length).toLocaleString("en-US")}` },
                { id: "verified", label: "الموثّقة · 1–10" },
                { id: "completed", label: `المكتملة · ${totals.completedStages}` },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-[11.5px] font-bold transition active:scale-95 ${
                    active
                      ? "bg-[#3A2618] text-[#FAF5EB]"
                      : "border border-[#C8B79E]/75 bg-[#FFFDF8] text-[#6B523E]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                if (allStages.length === 0) return;
                const pick = allStages[Math.floor(Math.random() * allStages.length)];
                if (pick) setActiveStageNumber(pick.stageNumber);
              }}
              aria-label="لوحة عشوائية"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A26E]/75 bg-[#FFFDF8] px-3 py-1.5 text-[11.5px] font-bold text-[#7E634C] transition active:scale-95"
            >
              <Shuffle className="size-3.5" strokeWidth={2.2} />
              <span>عشوائية</span>
            </button>
          </div>
        </div>

        {isLoadingCatalog && (
          <div className="mb-3 text-center text-[11px] font-semibold text-[#8C725D] tabular-nums">
            جاري تجهيز المعرض... {allStages.length.toLocaleString("en-US")} / {totals.totalStages.toLocaleString("en-US")}
          </div>
        )}

        {/* Fast infinite-batched 500-painting museum gallery */}
        {visibleStages.length === 0 ? (
          <div className="mt-10 rounded-[22px] border border-dashed border-[#C8B79E] bg-[#FFFDF8]/70 p-8 text-center text-[13px] font-semibold text-[#8C725D]">
            لا توجد لوحات مطابقة لبحثك
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {visibleStages.map((stage) => {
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
                      {stage.hasVerifiedObjects ? "100 · معالم موثّقة" : "100 قطعة"}
                    </span>
                  </div>

                  <div className="px-1.5 pt-2 pb-1">
                    <div className="flex items-center justify-between gap-1">
                      <h2 className="truncate text-[12px] font-extrabold text-[#3A2618]">
                        {stage.titleAr}
                      </h2>
                      {rec && (
                        <span className="flex shrink-0 items-center gap-0.5">
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`size-2.5 ${
                                n <= rec.stars
                                  ? "fill-[#D4A455] text-[#B88435]"
                                  : "fill-[#EAE0CF] text-[#CBBAA3]"
                              }`}
                            />
                          ))}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[10.5px] font-semibold text-[#8C725D]">
                      {stage.artistAr}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Automatic infinite-scroll sentinel for smooth 500-painting browsing */}
        {visibleCount < filteredStages.length && (
          <div ref={sentinelRef} className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() =>
                setVisibleCount((prev) =>
                  Math.min(filteredStages.length, prev + GALLERY_BATCH_SIZE)
                )
              }
              className="rounded-full border border-[#C8B79E] bg-[#FFFDF8] px-5 py-2 text-[12px] font-bold text-[#5E4634] transition active:scale-95"
            >
              عرض المزيد ({filteredStages.length - visibleCount})
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
