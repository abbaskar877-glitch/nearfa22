import React, { useEffect, useRef, useState } from "react";
import { Eraser, Palette, Sparkles, Trash2 } from "lucide-react";
import { playPopSound, playSuccessChime } from "../lib/kidSounds";
import { cn } from "../lib/utils";

const CRAYON_COLORS = [
  { id: "red", hex: "#EF4444", labelAr: "أحمر" },
  { id: "orange", hex: "#F97316", labelAr: "برتقالي" },
  { id: "yellow", hex: "#EAB308", labelAr: "أصفر" },
  { id: "green", hex: "#16A34A", labelAr: "أخضر" },
  { id: "blue", hex: "#2563EB", labelAr: "أزرق" },
  { id: "purple", hex: "#8B5CF6", labelAr: "بنفسجي" },
  { id: "pink", hex: "#EC4899", labelAr: "وردي" },
  { id: "dark", hex: "#1E293B", labelAr: "أسود" },
];

interface KidDrawingPadProps {
  guideLabel?: string;
  onFinishDrawing?: () => void;
}

export function KidDrawingPad({ guideLabel, onFinishDrawing }: KidDrawingPadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [selectedColor, setSelectedColor] = useState(CRAYON_COLORS[0].hex);
  const [brushSize, setBrushSize] = useState<number>(10);
  const [isEraser, setIsEraser] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);

  const setupCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(300, Math.floor(rect.width * dpr));
    canvas.height = Math.max(240, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, rect.width, rect.height);
  };

  useEffect(() => {
    setupCanvas();
  }, []);

  const getRelativePoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getRelativePoint(e);
    lastPointRef.current = pt;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.beginPath();
    ctx.fillStyle = isEraser ? "#FFFFFF" : selectedColor;
    ctx.arc(pt.x, pt.y, (isEraser ? brushSize * 1.8 : brushSize) / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPointRef.current) return;
    const pt = getRelativePoint(e);
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.beginPath();
    ctx.strokeStyle = isEraser ? "#FFFFFF" : selectedColor;
    ctx.lineWidth = isEraser ? brushSize * 1.8 : brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    if (drawingRef.current) {
      drawingRef.current = false;
      lastPointRef.current = null;
      setStrokeCount((c) => c + 1);
    }
  };

  const clearCanvas = () => {
    playPopSound();
    setupCanvas();
    setStrokeCount(0);
  };

  return (
    <div className="surface rounded-2xl border border-border p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Palette className="size-4 text-primary" />
          <h3 className="text-sm font-bold text-foreground">
            {guideLabel ? `سبورة رسم وتتبع: ${guideLabel}` : "سبورة الرسم والتلوين الحر"}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playPopSound();
              setIsEraser((v) => !v);
            }}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition whitespace-nowrap",
              isEraser
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-secondary",
            )}
          >
            <Eraser className="size-3.5" />
            <span>ممحاة</span>
          </button>
          <button
            type="button"
            onClick={clearCanvas}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground transition hover:bg-secondary whitespace-nowrap"
          >
            <Trash2 className="size-3.5" />
            <span>مسح</span>
          </button>
        </div>
      </div>

      {/* Canvas Container with Optional Trace Guide */}
      <div className="relative overflow-hidden rounded-xl border border-border bg-white shadow-inner">
        {guideLabel && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center select-none"
          >
            <span className="font-display text-[130px] font-bold leading-none text-slate-200/80">
              {guideLabel}
            </span>
          </div>
        )}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative z-10 h-64 w-full touch-none cursor-crosshair bg-transparent sm:h-72"
        />
      </div>

      {/* Color Crayons & Size Controls */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CRAYON_COLORS.map((c) => {
            const active = !isEraser && selectedColor === c.hex;
            return (
              <button
                key={c.id}
                type="button"
                aria-label={c.labelAr}
                onClick={() => {
                  playPopSound();
                  setIsEraser(false);
                  setSelectedColor(c.hex);
                }}
                style={{ backgroundColor: c.hex }}
                className={cn(
                  "size-9 rounded-xl border-2 transition-transform active:scale-90",
                  active ? "scale-110 border-foreground ring-2 ring-primary/40" : "border-white/80",
                )}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {[6, 12, 20].map((sz, i) => (
            <button
              key={sz}
              type="button"
              onClick={() => {
                playPopSound();
                setBrushSize(sz);
              }}
              className={cn(
                "grid size-9 place-items-center rounded-xl border transition",
                brushSize === sz
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
              aria-label={`حجم القلم ${i + 1}`}
            >
              <span
                className="rounded-full bg-current"
                style={{ width: 6 + i * 5, height: 6 + i * 5 }}
              />
            </button>
          ))}
          {onFinishDrawing && strokeCount > 0 && (
            <button
              type="button"
              onClick={() => {
                playSuccessChime();
                onFinishDrawing();
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground transition active:scale-95 whitespace-nowrap"
            >
              <Sparkles className="size-3.5" />
              <span>أحسنت! نجمة</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
