import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { PenTool, RotateCcw, Undo2 } from "lucide-react";

interface StrokePoint {
  x: number;
  y: number;
}

interface StrokePath {
  points: StrokePoint[];
  width: number;
}

export interface SpellingCanvasHandle {
  clear: () => void;
  exportPngBase64: () => string | null;
  hasStrokes: () => boolean;
}

interface SpellingCanvasProps {
  onStrokesChange?: (hasStrokes: boolean) => void;
  disabled?: boolean;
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

export const SpellingCanvas = forwardRef<SpellingCanvasHandle, SpellingCanvasProps>(
  function SpellingCanvas({ onStrokesChange, disabled = false }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const strokesRef = useRef<StrokePath[]>([]);
    const activeStrokeRef = useRef<StrokePath | null>(null);
    const isDrawingRef = useRef(false);
    const sizeRef = useRef({ width: 600, height: 220 });

    const [hasStrokes, setHasStrokes] = useState(false);

    const redrawCanvas = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const { width, height } = sizeRef.current;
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

      const fgColor = getComputedStyle(canvas).color || "#111214";

      // Ruled baseline guide
      ctx.save();
      ctx.strokeStyle = fgColor;
      ctx.globalAlpha = 0.1;
      ctx.lineWidth = 1;
      for (const ratio of [0.35, 0.72]) {
        const y = Math.round(height * ratio) + 0.5;
        ctx.beginPath();
        ctx.setLineDash(ratio === 0.35 ? [5, 5] : []);
        ctx.moveTo(20, y);
        ctx.lineTo(width - 20, y);
        ctx.stroke();
      }
      ctx.restore();

      // Draw strokes in vivid ink
      ctx.save();
      ctx.fillStyle = fgColor;
      ctx.strokeStyle = fgColor;
      for (const stroke of strokesRef.current) {
        drawSmoothStroke(ctx, stroke);
      }
      if (activeStrokeRef.current) {
        drawSmoothStroke(ctx, activeStrokeRef.current);
      }
      ctx.restore();

      ctx.restore();
    }, []);

    const clear = useCallback(() => {
      strokesRef.current = [];
      activeStrokeRef.current = null;
      isDrawingRef.current = false;
      setHasStrokes(false);
      onStrokesChange?.(false);
      redrawCanvas();
    }, [onStrokesChange, redrawCanvas]);

    useImperativeHandle(
      ref,
      () => ({
        clear,
        hasStrokes: () => strokesRef.current.length > 0,
        exportPngBase64: () => {
          if (strokesRef.current.length === 0) return null;
          const { width, height } = sizeRef.current;
          if (width <= 0 || height <= 0) return null;

          // Render black strokes onto a pure white background for crisp OCR in any theme
          const exportCanvas = document.createElement("canvas");
          exportCanvas.width = Math.max(400, width * 2);
          exportCanvas.height = Math.max(160, height * 2);
          const ctx = exportCanvas.getContext("2d");
          if (!ctx) return null;

          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

          const scaleX = exportCanvas.width / width;
          const scaleY = exportCanvas.height / height;
          ctx.scale(scaleX, scaleY);
          ctx.fillStyle = "#111214";
          ctx.strokeStyle = "#111214";

          for (const stroke of strokesRef.current) {
            drawSmoothStroke(ctx, stroke);
          }

          return exportCanvas.toDataURL("image/png");
        },
      }),
      [clear],
    );

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const updateSize = () => {
        const rect = container.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          sizeRef.current = {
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

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (disabled) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.currentTarget.setPointerCapture(e.pointerId);
      isDrawingRef.current = true;
      activeStrokeRef.current = {
        points: [getPointerPoint(e)],
        width: 6,
      };
      setHasStrokes(true);
      onStrokesChange?.(true);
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
        const any = strokesRef.current.length > 0;
        setHasStrokes(any);
        onStrokesChange?.(any);
        redrawCanvas();
      }
    };

    const handleUndo = () => {
      if (disabled || strokesRef.current.length === 0) return;
      strokesRef.current = strokesRef.current.slice(0, -1);
      const any = strokesRef.current.length > 0;
      setHasStrokes(any);
      onStrokesChange?.(any);
      redrawCanvas();
    };

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <PenTool className="size-3.5" aria-hidden="true" />
            <span>اكتب الكلمة بخط يدك داخل اللوحة</span>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={disabled || !hasStrokes}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:opacity-40 whitespace-nowrap"
            >
              <Undo2 className="size-3.5" />
              <span>تراجع</span>
            </button>
            <button
              type="button"
              onClick={clear}
              disabled={disabled || !hasStrokes}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:opacity-40 whitespace-nowrap"
            >
              <RotateCcw className="size-3.5" />
              <span>مسح</span>
            </button>
          </div>
        </div>

        <div
          ref={containerRef}
          className="relative h-[200px] w-full overflow-hidden rounded-xl border border-border bg-background/60 sm:h-[230px]"
        >
          {!hasStrokes && (
            <span className="pointer-events-none absolute inset-0 grid place-items-center text-xs text-muted-foreground/70 select-none">
              اكتب هنا بالإصبع أو الفأرة…
            </span>
          )}
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            onPointerLeave={finishStroke}
            className="block size-full cursor-crosshair touch-none text-foreground"
            aria-label="لوحة الكتابة اليدوية للإملاء"
          />
        </div>
      </div>
    );
  },
);
