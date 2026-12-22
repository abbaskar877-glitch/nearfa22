import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  PenTool,
  RotateCcw,
  Sparkles,
  Square,
  Undo2,
  Volume2,
  ArrowLeft,
} from "lucide-react";
import { speak, stopAllSpeech, useSpeechPlayback } from "../lib/prefs";
import { cn } from "../lib/utils";
import { isRtlText } from "../lib/writingPracticeData";

export interface TracingEvaluation {
  score: number;
  coveragePct: number;
  outsidePct: number;
  inBoundsPct: number;
  feedbackAr: string;
  tier: "excellent" | "good" | "fair" | "retry";
}

interface StrokePoint {
  x: number;
  y: number;
}

interface StrokePath {
  points: StrokePoint[];
  width: number;
}

interface LayoutMetrics {
  lines: string[];
  fontSize: number;
  lineHeight: number;
  fontFamily: string;
  rtl: boolean;
  startY: number;
  recommendedPenWidth: number;
}

interface TracingCanvasProps {
  text: string;
  lang: string;
  meaning?: string;
  pron?: string;
  onEvaluated?: (result: TracingEvaluation) => void;
  onNext?: () => void;
  hasNext?: boolean;
  nextLabel?: string;
}

function computeTextLayout(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  height: number,
  lang: string,
): LayoutMetrics {
  const clean = text.trim() || "A";
  const rtl = isRtlText(clean, lang);
  const fontFamily = rtl
    ? '"IBM Plex Sans Arabic", system-ui, sans-serif'
    : '"Space Grotesk", "IBM Plex Sans Arabic", system-ui, sans-serif';

  const maxW = Math.max(120, width - 48);
  const maxH = Math.max(100, height - 36);
  const charCount = [...clean].length;

  let fontSize =
    charCount <= 2
      ? Math.min(height * 0.62, width * 0.42, 190)
      : charCount <= 8
        ? Math.min(height * 0.44, width * 0.22, 128)
        : charCount <= 20
          ? Math.min(height * 0.28, 72)
          : Math.min(height * 0.2, 48);

  fontSize = Math.max(24, Math.floor(fontSize));

  const wrapLines = (size: number): string[] => {
    ctx.font = `700 ${size}px ${fontFamily}`;
    if (ctx.measureText(clean).width <= maxW) {
      return [clean];
    }
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length <= 1) {
      return [clean];
    }
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxW) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  let lines = wrapLines(fontSize);
  while (fontSize > 22) {
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const totalH = lines.length * fontSize * 1.32;
    if (widest <= maxW && totalH <= maxH) break;
    fontSize -= 4;
    lines = wrapLines(fontSize);
  }

  const lineHeight = fontSize * 1.32;
  const totalHeight = lines.length * lineHeight;
  const startY = height / 2 - totalHeight / 2 + lineHeight / 2;
  const recommendedPenWidth = Math.max(9, Math.min(22, Math.round(fontSize * 0.125)));

  return {
    lines,
    fontSize,
    lineHeight,
    fontFamily,
    rtl,
    startY,
    recommendedPenWidth,
  };
}

function drawSmoothStroke(ctx: CanvasRenderingContext2D, stroke: StrokePath) {
  const { points, width } = stroke;
  if (points.length === 0) return;

  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (points.length === 1) {
    ctx.beginPath();
    ctx.arc(points[0].x, points[0].y, width / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function buildFeedbackForScore(
  score: number,
  coveragePct: number,
  outsidePct: number,
): Pick<TracingEvaluation, "feedbackAr" | "tier"> {
  if (score >= 86) {
    return {
      tier: "excellent",
      feedbackAr: "ممتاز جداً! خطك دقيق ومتقن على المسار.",
    };
  }
  if (score >= 68) {
    return {
      tier: "good",
      feedbackAr:
        outsidePct > 28
          ? "عمل رائع! حاول البقاء أقرب قليلاً إلى حدود الدليل."
          : "جيد جداً! أكمل تغطية بقية الأجزاء للوصول إلى 90%+.",
    };
  }
  if (score >= 45) {
    return {
      tier: "fair",
      feedbackAr:
        coveragePct < 55
          ? "بداية جيدة! مرّر القلم على كامل الحرف أو الكلمة لرفع التغطية."
          : "جيد، حاول التتبع ببطء فوق الخط الباهت لتقليل الخروج عن المسار.",
    };
  }
  return {
    tier: "retry",
    feedbackAr: "حاول مرة أخرى ببطء واتبع الخط الباهت من البداية للنهاية.",
  };
}

export function TracingCanvas({
  text,
  lang,
  meaning,
  pron,
  onEvaluated,
  onNext,
  hasNext = false,
  nextLabel = "التالي",
}: TracingCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<StrokePath[]>([]);
  const activeStrokeRef = useRef<StrokePath | null>(null);
  const isDrawingRef = useRef(false);
  const canvasSizeRef = useRef({ width: 600, height: 320 });

  const [hasStrokes, setHasStrokes] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [penScale, setPenScale] = useState<"thin" | "medium" | "thick">("medium");
  const [evaluation, setEvaluation] = useState<TracingEvaluation | null>(null);

  const speech = useSpeechPlayback();
  const speechKey = `trace-${lang}-${text.slice(0, 60)}`;
  const isSpeaking = speech.isPlaying && speech.activeKey === speechKey;
  const rtl = isRtlText(text, lang);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = canvasSizeRef.current;
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const computed = getComputedStyle(canvas);
    const fgColor = computed.color || "#111214";

    // Subtle ruled writing guidelines
    ctx.save();
    ctx.strokeStyle = fgColor;
    ctx.globalAlpha = 0.08;
    ctx.lineWidth = 1;
    const guideRows = [0.24, 0.5, 0.76];
    for (let i = 0; i < guideRows.length; i++) {
      const y = Math.round(height * guideRows[i]) + 0.5;
      ctx.beginPath();
      ctx.setLineDash(i === 1 ? [6, 6] : []);
      ctx.moveTo(20, y);
      ctx.lineTo(width - 20, y);
      ctx.stroke();
    }
    ctx.restore();

    const layout = computeTextLayout(ctx, text, width, height, lang);

    // Draw faded/light guide text
    if (showGuide) {
      ctx.save();
      ctx.direction = layout.rtl ? "rtl" : "ltr";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${layout.fontSize}px ${layout.fontFamily}`;

      // Soft inner fill
      ctx.fillStyle = fgColor;
      ctx.globalAlpha = 0.16;
      layout.lines.forEach((line, idx) => {
        ctx.fillText(line, width / 2, layout.startY + idx * layout.lineHeight);
      });

      // Subtle dashed contour for extra tracing clarity
      ctx.strokeStyle = fgColor;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      layout.lines.forEach((line, idx) => {
        ctx.strokeText(line, width / 2, layout.startY + idx * layout.lineHeight);
      });
      ctx.restore();
    }

    // Draw user strokes on top
    ctx.save();
    ctx.fillStyle = "#0284C7";
    ctx.strokeStyle = "#0284C7";
    for (const stroke of strokesRef.current) {
      drawSmoothStroke(ctx, stroke);
    }
    if (activeStrokeRef.current) {
      drawSmoothStroke(ctx, activeStrokeRef.current);
    }
    ctx.restore();

    ctx.restore();
  }, [text, lang, showGuide]);

  // Reset strokes & evaluation when the target item changes
  useEffect(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    isDrawingRef.current = false;
    setHasStrokes(false);
    setEvaluation(null);
    redrawCanvas();
  }, [text, lang, redrawCanvas]);

  // Observe container resize for crisp responsive canvas
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvasSizeRef.current = {
          width: Math.floor(rect.width),
          height: Math.floor(rect.height),
        };
        redrawCanvas();
      }
    };

    updateSize();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(container);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, [redrawCanvas]);

  const getPointerPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, e.clientY - rect.top)),
    };
  };

  const getActivePenWidth = (): number => {
    const canvas = canvasRef.current;
    if (!canvas) return 14;
    const ctx = canvas.getContext("2d");
    if (!ctx) return 14;
    const { width, height } = canvasSizeRef.current;
    const layout = computeTextLayout(ctx, text, width, height, lang);
    const mult = penScale === "thin" ? 0.72 : penScale === "thick" ? 1.35 : 1;
    return Math.max(7, Math.min(28, Math.round(layout.recommendedPenWidth * mult)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getPointerPoint(e);
    activeStrokeRef.current = {
      points: [pt],
      width: getActivePenWidth(),
    };
    setHasStrokes(true);
    setEvaluation(null);
    redrawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    const pt = getPointerPoint(e);
    const pts = activeStrokeRef.current.points;
    const prev = pts[pts.length - 1];
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 1.5) {
      pts.push(pt);
      redrawCanvas();
    }
  };

  const finishStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (activeStrokeRef.current && activeStrokeRef.current.points.length > 0) {
      strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
      activeStrokeRef.current = null;
      setHasStrokes(strokesRef.current.length > 0);
      redrawCanvas();
    }
  };

  const handleClear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    isDrawingRef.current = false;
    setHasStrokes(false);
    setEvaluation(null);
    redrawCanvas();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setHasStrokes(strokesRef.current.length > 0);
    setEvaluation(null);
    redrawCanvas();
  };

  const handleEvaluate = () => {
    if (strokesRef.current.length === 0) return;
    const { width, height } = canvasSizeRef.current;
    if (width <= 0 || height <= 0) return;

    const guideStrictCanvas = document.createElement("canvas");
    guideStrictCanvas.width = width;
    guideStrictCanvas.height = height;
    const gStrictCtx = guideStrictCanvas.getContext("2d");

    const guideZoneCanvas = document.createElement("canvas");
    guideZoneCanvas.width = width;
    guideZoneCanvas.height = height;
    const gZoneCtx = guideZoneCanvas.getContext("2d");

    const userStrictCanvas = document.createElement("canvas");
    userStrictCanvas.width = width;
    userStrictCanvas.height = height;
    const uStrictCtx = userStrictCanvas.getContext("2d");

    const userCovCanvas = document.createElement("canvas");
    userCovCanvas.width = width;
    userCovCanvas.height = height;
    const uCovCtx = userCovCanvas.getContext("2d");

    if (!gStrictCtx || !gZoneCtx || !uStrictCtx || !uCovCtx) return;

    const layout = computeTextLayout(gStrictCtx, text, width, height, lang);

    // 1. Strict guide mask (exact target glyph pixels)
    gStrictCtx.direction = layout.rtl ? "rtl" : "ltr";
    gStrictCtx.textAlign = "center";
    gStrictCtx.textBaseline = "middle";
    gStrictCtx.font = `700 ${layout.fontSize}px ${layout.fontFamily}`;
    gStrictCtx.fillStyle = "#000000";
    layout.lines.forEach((line, idx) => {
      gStrictCtx.fillText(line, width / 2, layout.startY + idx * layout.lineHeight);
    });

    // 2. Tolerance zone around guide (accommodates natural finger/mouse width)
    const toleranceBand = Math.max(20, Math.round(layout.recommendedPenWidth * 1.75));
    gZoneCtx.direction = layout.rtl ? "rtl" : "ltr";
    gZoneCtx.textAlign = "center";
    gZoneCtx.textBaseline = "middle";
    gZoneCtx.font = `700 ${layout.fontSize}px ${layout.fontFamily}`;
    gZoneCtx.lineJoin = "round";
    gZoneCtx.lineCap = "round";
    gZoneCtx.strokeStyle = "#000000";
    gZoneCtx.fillStyle = "#000000";
    gZoneCtx.lineWidth = toleranceBand;
    layout.lines.forEach((line, idx) => {
      const y = layout.startY + idx * layout.lineHeight;
      gZoneCtx.strokeText(line, width / 2, y);
      gZoneCtx.fillText(line, width / 2, y);
    });

    // 3. Exact user strokes (for measuring outside-guide ink)
    uStrictCtx.fillStyle = "#000000";
    uStrictCtx.strokeStyle = "#000000";
    for (const s of strokesRef.current) {
      drawSmoothStroke(uStrictCtx, s);
    }

    // 4. Slightly buffered user stroke width (for fair guide coverage on large letters)
    const covBonus = Math.max(4, Math.round(layout.fontSize * 0.045));
    uCovCtx.fillStyle = "#000000";
    uCovCtx.strokeStyle = "#000000";
    for (const s of strokesRef.current) {
      drawSmoothStroke(uCovCtx, { points: s.points, width: s.width + covBonus });
    }

    const strictData = gStrictCtx.getImageData(0, 0, width, height).data;
    const zoneData = gZoneCtx.getImageData(0, 0, width, height).data;
    const userStrictData = uStrictCtx.getImageData(0, 0, width, height).data;
    const userCovData = uCovCtx.getImageData(0, 0, width, height).data;

    let totalGuidePixels = 0;
    let coveredGuidePixels = 0;
    let totalUserPixels = 0;
    let outsideUserPixels = 0;

    for (let i = 3; i < strictData.length; i += 4) {
      const isGuide = strictData[i] > 35;
      const inZone = zoneData[i] > 25;
      const hasUserCov = userCovData[i] > 35;
      const hasUserStrict = userStrictData[i] > 35;

      if (isGuide) {
        totalGuidePixels++;
        if (hasUserCov) coveredGuidePixels++;
      }
      if (hasUserStrict) {
        totalUserPixels++;
        if (!inZone) outsideUserPixels++;
      }
    }

    const coveragePct =
      totalGuidePixels > 0
        ? Math.min(100, Math.round((coveredGuidePixels / totalGuidePixels) * 100))
        : 0;
    const outsidePct =
      totalUserPixels > 0
        ? Math.min(100, Math.round((outsideUserPixels / totalUserPixels) * 100))
        : 0;
    const inBoundsPct = 100 - outsidePct;

    const effectiveInBounds = inBoundsPct * Math.min(1, coveragePct / 35);
    const outsidePenalty = Math.max(0, outsidePct - 24) * 0.4;
    const score =
      totalUserPixels < 20
        ? 0
        : Math.max(
            0,
            Math.min(100, Math.round(coveragePct * 0.66 + effectiveInBounds * 0.34 - outsidePenalty)),
          );

    const { feedbackAr, tier } = buildFeedbackForScore(score, coveragePct, outsidePct);
    const result: TracingEvaluation = {
      score,
      coveragePct,
      outsidePct,
      inBoundsPct,
      feedbackAr,
      tier,
    };

    setEvaluation(result);
    onEvaluated?.(result);
  };

  return (
    <div className="space-y-4">
      {/* Target prompt bar */}
      <div className="surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="min-w-0 flex-1">
          <p
            dir={rtl ? "rtl" : "ltr"}
            className={cn(
              "font-display text-xl font-bold leading-snug text-foreground sm:text-2xl",
              rtl ? "text-right" : "text-left",
            )}
          >
            {text}
          </p>
          {(meaning || pron) && (
            <p className="mt-1 text-xs text-muted-foreground">
              {pron && <span className="font-medium text-foreground/80">{pron}</span>}
              {pron && meaning && <span aria-hidden="true"> · </span>}
              {meaning && <span>{meaning}</span>}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => (isSpeaking ? stopAllSpeech() : speak(text, lang, 0.85, speechKey))}
          aria-label={isSpeaking ? "إيقاف النطق" : `استمع لنطق ${text}`}
          className={cn(
            "inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 text-xs font-semibold transition active:scale-95 whitespace-nowrap",
            isSpeaking
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-card text-foreground hover:bg-muted",
          )}
        >
          {isSpeaking ? <Square className="size-3.5" /> : <Volume2 className="size-4" />}
          <span>{isSpeaking ? "إيقاف" : "استمع"}</span>
        </button>
      </div>

      {/* Canvas drawing stage */}
      <div className="surface overflow-hidden rounded-2xl p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <PenTool className="size-3.5" aria-hidden="true" />
            <span>تتبع فوق الخط الباهت بالإصبع أو الفأرة</span>
          </div>

          <div className="flex items-center gap-1.5">
            <div
              role="group"
              aria-label="سمك القلم"
              className="flex items-center gap-0.5 rounded-lg bg-muted p-0.5"
            >
              {(
                [
                  { id: "thin", label: "رفيع" },
                  { id: "medium", label: "متوسط" },
                  { id: "thick", label: "عريض" },
                ] as const
              ).map((size) => (
                <button
                  key={size.id}
                  type="button"
                  onClick={() => setPenScale(size.id)}
                  className={cn(
                    "min-h-[30px] rounded-md px-2 text-[11px] font-medium transition whitespace-nowrap",
                    penScale === size.id
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {size.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide((g) => !g)}
              aria-pressed={showGuide}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-foreground transition hover:bg-muted whitespace-nowrap"
            >
              {showGuide ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              <span>{showGuide ? "إخفاء الدليل" : "إظهار الدليل"}</span>
            </button>
          </div>
        </div>

        <div
          ref={containerRef}
          className="relative h-[250px] w-full overflow-hidden rounded-xl border border-border bg-background/60 sm:h-[310px]"
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            onPointerLeave={finishStroke}
            className="block size-full cursor-crosshair touch-none text-foreground"
            aria-label={`لوحة تتبع: ${text}`}
          />
        </div>

        {/* Canvas action controls */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!hasStrokes}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-muted disabled:opacity-40 whitespace-nowrap"
            >
              <Undo2 className="size-4" />
              <span>تراجع</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={!hasStrokes}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-muted disabled:opacity-40 whitespace-nowrap"
            >
              <RotateCcw className="size-4" />
              <span>مسح</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleEvaluate}
            disabled={!hasStrokes}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:opacity-95 active:scale-[0.98] disabled:opacity-40 whitespace-nowrap"
          >
            <CheckCircle2 className="size-4" />
            <span>تحقق من الدقة</span>
          </button>
        </div>
      </div>

      {/* Accuracy result & Retry / Next actions */}
      {evaluation && (
        <section
          aria-live="polite"
          className={cn(
            "surface animate-rise rounded-2xl border p-4",
            evaluation.tier === "excellent"
              ? "border-success/50 bg-success/[0.06]"
              : evaluation.tier === "good"
                ? "border-primary/40 bg-primary/[0.04]"
                : "border-border",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "grid size-14 shrink-0 place-items-center rounded-2xl font-display text-xl font-bold tabular-nums",
                  evaluation.tier === "excellent"
                    ? "bg-success text-success-foreground"
                    : evaluation.tier === "good"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground",
                )}
              >
                {evaluation.score}%
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                  <Sparkles className="size-4 text-primary" aria-hidden="true" />
                  <span>
                    {evaluation.tier === "excellent"
                      ? "نتيجة ممتازة"
                      : evaluation.tier === "good"
                        ? "أداء جيد جداً"
                        : evaluation.tier === "fair"
                          ? "تقدم جميل"
                          : "حاول مجدداً"}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{evaluation.feedbackAr}</p>
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-muted/60 px-3 py-2">
              <span className="text-muted-foreground">تغطية الدليل</span>
              <p className="mt-0.5 font-display text-sm font-bold text-foreground tabular-nums">
                {evaluation.coveragePct}%
              </p>
            </div>
            <div className="rounded-xl bg-muted/60 px-3 py-2">
              <span className="text-muted-foreground">الدقة داخل المسار</span>
              <p className="mt-0.5 font-display text-sm font-bold text-foreground tabular-nums">
                {evaluation.inBoundsPct}%
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition hover:bg-muted active:scale-[0.98] whitespace-nowrap"
            >
              <RotateCcw className="size-4" />
              <span>إعادة المحاولة</span>
            </button>
            {hasNext && onNext && (
              <button
                type="button"
                onClick={onNext}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:opacity-95 active:scale-[0.98] whitespace-nowrap"
              >
                <span>{nextLabel}</span>
                <ArrowLeft className="size-4" />
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
