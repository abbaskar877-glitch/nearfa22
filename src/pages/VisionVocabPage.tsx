import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookmarkCheck,
  BookmarkPlus,
  Camera,
  ChevronRight,
  Crosshair,
  FlipHorizontal,
  History,
  ImagePlus,
  LoaderCircle,
  RotateCcw,
  ScanSearch,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { isWordInNotebook, saveWordToNotebook } from "../lib/notebookStore";
import { getLangInfo, getLocalizedLangName, playVocabularyAudio, speak, usePrefs } from "../lib/prefs";
import { RTL_LANGS } from "../lib/questions";
import { cn } from "../lib/utils";

export interface VisionRelatedWord {
  word: string;
  meaning: string;
  phonetic: string;
}

export interface VisionSentenceItem {
  text: string;
  meaning: string;
  phonetic: string;
}

export interface VisionVocabItem {
  id: string;
  word: string;
  pos: string;
  phonetic: string;
  meaning: string;
  relatedWords: VisionRelatedWord[];
  sentences: VisionSentenceItem[];
  box?: [number, number, number, number];
}

export interface VisionVocabResponse {
  focusMode: "scene" | "single";
  lang: string;
  uiLang: string;
  sceneTitleTarget: string;
  sceneTitleNative: string;
  sceneSummaryNative: string;
  items: VisionVocabItem[];
  sceneSentences: VisionSentenceItem[];
}

interface RecentVisionScan {
  id: string;
  createdAt: number;
  thumbnail: string;
  lang: string;
  focusMode: "scene" | "single";
  result: VisionVocabResponse;
}

type FocusBox = [number, number, number, number]; // [ymin, xmin, ymax, xmax] 0..1000

const HISTORY_STORAGE_KEY = "nearfa-vision-vocab-history-v1";
const MAX_HISTORY_ITEMS = 6;

function readScanHistory(): RecentVisionScan[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is RecentVisionScan =>
        Boolean(entry?.id) &&
        typeof entry?.thumbnail === "string" &&
        Boolean(entry?.result?.items?.length),
    );
  } catch {
    return [];
  }
}

function writeScanHistory(items: RecentVisionScan[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // Trim older items if localStorage is tight
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, 2)));
    } catch {
      // Ignore quota errors
    }
  }
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("تعذّرت قراءة الصورة"));
    img.src = src;
  });
}

async function prepareImagePayloads(srcUrl: string): Promise<{
  displayUrl: string;
  sceneBase64: string;
  contextBase64: string;
  thumbnailUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}> {
  const img = await loadImageElement(srcUrl);
  const srcW = img.naturalWidth || img.width || 1;
  const srcH = img.naturalHeight || img.height || 1;

  const renderScaled = (maxSide: number, quality: number): string => {
    const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("تعذّر تجهيز الصورة");
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", quality);
  };

  const sceneBase64 = renderScaled(1280, 0.85);
  const contextBase64 = renderScaled(640, 0.72);
  const thumbnailUrl = renderScaled(180, 0.66);

  return {
    displayUrl: sceneBase64,
    sceneBase64,
    contextBase64,
    thumbnailUrl,
    naturalWidth: srcW,
    naturalHeight: srcH,
  };
}

async function cropBoxFromDataUrl(
  dataUrl: string,
  box: FocusBox,
  marginPct = 0.06,
): Promise<string> {
  const img = await loadImageElement(dataUrl);
  const w = img.naturalWidth || img.width || 1;
  const h = img.naturalHeight || img.height || 1;

  const [ymin, xmin, ymax, xmax] = box;
  const boxW = Math.max(20, ((xmax - xmin) / 1000) * w);
  const boxH = Math.max(20, ((ymax - ymin) / 1000) * h);
  const padX = boxW * marginPct;
  const padY = boxH * marginPct;

  const sx = Math.max(0, Math.floor((xmin / 1000) * w - padX));
  const sy = Math.max(0, Math.floor((ymin / 1000) * h - padY));
  const ex = Math.min(w, Math.ceil((xmax / 1000) * w + padX));
  const ey = Math.min(h, Math.ceil((ymax / 1000) * h + padY));
  const sw = Math.max(24, ex - sx);
  const sh = Math.max(24, ey - sy);

  const maxCropSide = 960;
  const scale = Math.min(1, maxCropSide / Math.max(sw, sh));
  const outW = Math.max(1, Math.round(sw * scale));
  const outH = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("تعذّر قص المنطقة المحددة");
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
  return canvas.toDataURL("image/jpeg", 0.9);
}

function clamp1000(v: number): number {
  return Math.max(0, Math.min(1000, Math.round(v)));
}

function boxCenter(box: FocusBox): [number, number] {
  return [Math.round((box[0] + box[2]) / 2), Math.round((box[1] + box[3]) / 2)];
}

export function VisionVocabPage() {
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const uiLang = prefs.uiLang || "ar";
  const isRtlTarget = RTL_LANGS.has(lang);
  const langInfo = getLangInfo(lang);
  const activeLangName = getLocalizedLangName(lang, uiLang);

  // Source image & selection state
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [contextUrl, setContextUrl] = useState<string | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState<"scene" | "single">("scene");
  const [selectionBox, setSelectionBox] = useState<FocusBox | null>(null);
  const [tapPoint, setTapPoint] = useState<[number, number] | null>(null);
  const [isDraggingBox, setIsDraggingBox] = useState(false);

  // Camera state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<"environment" | "user">("environment");
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Analysis state
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [result, setResult] = useState<VisionVocabResponse | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [savedTick, setSavedTick] = useState(0);
  const [history, setHistory] = useState<RecentVisionScan[]>(() => readScanHistory());

  // Refs for drag/tap box drawing & scrolling
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{ x: number; y: number; clientX: number; clientY: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const itemCardRefs = useRef<Record<string, HTMLElement | null>>({});

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
    setCameraStarting(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const attachVideoRef = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
    if (el && streamRef.current && el.srcObject !== streamRef.current) {
      el.srcObject = streamRef.current;
      void el.play().catch(() => {});
    }
  }, []);

  const startCamera = useCallback(
    async (facing: "environment" | "user" = cameraFacing) => {
      setCameraError(null);
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setCameraError("المتصفح لا يدعم فتح الكاميرا مباشرة، استخدم زر التصوير من النظام.");
        nativeCameraInputRef.current?.click();
        return;
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      setCameraOpen(true);
      setCameraStarting(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraFacing(facing);
      } catch {
        setCameraOpen(false);
        setCameraError("تعذّر تشغيل الكاميرا المباشرة. تأكد من السماح للكاميرا أو اختر صورة.");
      } finally {
        setCameraStarting(false);
      }
    },
    [cameraFacing],
  );

  const runAnalysis = useCallback(
    async (opts: {
      mode: "scene" | "single";
      sceneDataUrl: string;
      ctxDataUrl: string;
      thumbDataUrl: string;
      box?: FocusBox | null;
      tap?: [number, number] | null;
    }) => {
      setAnalyzing(true);
      setAnalyzeError(null);
      try {
        let payloadImage = opts.sceneDataUrl;
        let payloadContext: string | undefined;
        let resolvedBox = opts.box ?? undefined;
        let resolvedTap = opts.tap ?? undefined;

        if (opts.mode === "single") {
          const activeBox: FocusBox = resolvedBox ?? [250, 250, 750, 750];
          resolvedBox = activeBox;
          resolvedTap = resolvedTap ?? boxCenter(activeBox);
          payloadImage = await cropBoxFromDataUrl(opts.sceneDataUrl, activeBox, 0.06);
          payloadContext = opts.ctxDataUrl;
        }

        const res = await fetch("/api/vision-vocab/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: payloadImage,
            mimeType: "image/jpeg",
            contextBase64: payloadContext,
            contextMimeType: payloadContext ? "image/jpeg" : undefined,
            focusMode: opts.mode,
            focusBox: resolvedBox,
            tapPoint: resolvedTap,
            lang,
            uiLang,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as VisionVocabResponse & { error?: string };
        if (!res.ok) {
          throw new Error(data.error || `تعذّر تحليل الصورة (${res.status})`);
        }

        setResult(data);
        setSelectedItemId(data.items[0]?.id ?? null);

        const scanEntry: RecentVisionScan = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: Date.now(),
          thumbnail: opts.thumbDataUrl,
          lang,
          focusMode: opts.mode,
          result: data,
        };
        setHistory((prev) => {
          const next = [scanEntry, ...prev].slice(0, MAX_HISTORY_ITEMS);
          writeScanHistory(next);
          return next;
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "حدث خطأ أثناء تحليل الصورة";
        setAnalyzeError(msg);
        toast.error(msg);
      } finally {
        setAnalyzing(false);
      }
    },
    [lang, uiLang],
  );

  const ingestImageSource = useCallback(
    async (srcUrl: string, autoAnalyzeMode: "scene" | "single" = "scene") => {
      setAnalyzeError(null);
      setResult(null);
      setSelectedItemId(null);
      setSelectionBox(null);
      setTapPoint(null);
      try {
        const prepared = await prepareImagePayloads(srcUrl);
        setImageUrl(prepared.displayUrl);
        setContextUrl(prepared.contextBase64);
        setThumbnailUrl(prepared.thumbnailUrl);
        setFocusMode(autoAnalyzeMode);
        if (autoAnalyzeMode === "scene") {
          void runAnalysis({
            mode: "scene",
            sceneDataUrl: prepared.sceneBase64,
            ctxDataUrl: prepared.contextBase64,
            thumbDataUrl: prepared.thumbnailUrl,
          });
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "تعذّر تجهيز الصورة");
      }
    },
    [runAnalysis],
  );

  const handleFilePicked = async (file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("يرجى اختيار ملف صورة صالح");
      return;
    }
    stopCamera();
    const objUrl = URL.createObjectURL(file);
    try {
      await ingestImageSource(objUrl, focusMode);
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  };

  const captureFromVideo = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      toast.error("انتظر لحظة حتى تجهز الكاميرا");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    stopCamera();
    await ingestImageSource(dataUrl, focusMode);
  };

  // Interactive selector over the image (tap to place focus box OR drag to draw exact box)
  const getNormalizedCoords = (clientX: number, clientY: number): [number, number] => {
    const el = stageRef.current;
    if (!el) return [500, 500];
    const rect = el.getBoundingClientRect();
    const nx = clamp1000(((clientX - rect.left) / Math.max(1, rect.width)) * 1000);
    const ny = clamp1000(((clientY - rect.top) / Math.max(1, rect.height)) * 1000);
    return [ny, nx];
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (focusMode !== "single" || !imageUrl || analyzing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [ny, nx] = getNormalizedCoords(e.clientX, e.clientY);
    dragOriginRef.current = { x: nx, y: ny, clientX: e.clientX, clientY: e.clientY };
    setIsDraggingBox(true);
    setTapPoint([ny, nx]);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingBox || !dragOriginRef.current) return;
    const [ny, nx] = getNormalizedCoords(e.clientX, e.clientY);
    const dx = Math.abs(e.clientX - dragOriginRef.current.clientX);
    const dy = Math.abs(e.clientY - dragOriginRef.current.clientY);
    if (dx > 8 || dy > 8) {
      const ymin = Math.min(dragOriginRef.current.y, ny);
      const ymax = Math.max(dragOriginRef.current.y, ny);
      const xmin = Math.min(dragOriginRef.current.x, nx);
      const xmax = Math.max(dragOriginRef.current.x, nx);
      setSelectionBox([
        ymin,
        xmin,
        Math.max(ymin + 40, ymax),
        Math.max(xmin + 40, xmax),
      ]);
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingBox || !dragOriginRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const dx = Math.abs(e.clientX - dragOriginRef.current.clientX);
    const dy = Math.abs(e.clientY - dragOriginRef.current.clientY);
    const origin = dragOriginRef.current;
    dragOriginRef.current = null;
    setIsDraggingBox(false);

    // Quick tap (<10px movement): place a clean centered focus frame right around that spot
    if (dx <= 10 && dy <= 10) {
      const half = 125; // 25% x 25% intuitive focus square
      const ymin = clamp1000(origin.y - half);
      const ymax = clamp1000(origin.y + half);
      const xmin = clamp1000(origin.x - half);
      const xmax = clamp1000(origin.x + half);
      setTapPoint([origin.y, origin.x]);
      setSelectionBox([ymin, xmin, ymax, xmax]);
    }
  };

  const handleAnalyzeSingle = () => {
    if (!imageUrl || !contextUrl || !thumbnailUrl) return;
    const boxToUse: FocusBox = selectionBox ?? [220, 220, 780, 780];
    if (!selectionBox) {
      setSelectionBox(boxToUse);
    }
    void runAnalysis({
      mode: "single",
      sceneDataUrl: imageUrl,
      ctxDataUrl: contextUrl,
      thumbDataUrl: thumbnailUrl,
      box: boxToUse,
      tap: tapPoint ?? boxCenter(boxToUse),
    });
  };

  const handleFocusOnDetectedItem = (item: VisionVocabItem) => {
    if (!imageUrl || !contextUrl || !thumbnailUrl) return;
    const targetBox: FocusBox = item.box ?? [220, 220, 780, 780];
    setFocusMode("single");
    setSelectionBox(targetBox);
    setTapPoint(boxCenter(targetBox));
    void runAnalysis({
      mode: "single",
      sceneDataUrl: imageUrl,
      ctxDataUrl: contextUrl,
      thumbDataUrl: thumbnailUrl,
      box: targetBox,
      tap: boxCenter(targetBox),
    });
  };

  const handleSaveNotebook = (word: string, meaning: string, phonetic: string, example?: string) => {
    const res = saveWordToNotebook({
      word,
      meaningAr: meaning,
      pron: phonetic,
      exampleEn: example,
      lang,
      sourceLabel: "عدسة الكاميرا والصور",
      sourceUrl: "/vision-vocab",
    });
    setSavedTick((t) => t + 1);
    toast.success(res.added ? `تم حفظ "${word}" في الدفتر` : `تم تحديث "${word}" في الدفتر`);
  };

  const activeItems = useMemo(() => result?.items ?? [], [result]);
  const selectedItem = useMemo(
    () => activeItems.find((it) => it.id === selectedItemId) ?? activeItems[0] ?? null,
    [activeItems, selectedItemId],
  );

  // Force recompute saved status cleanly when savedTick updates
  const checkSaved = useCallback(
    (word: string) => {
      void savedTick;
      return isWordInNotebook(word, lang);
    },
    [lang, savedTick],
  );

  const resetAll = () => {
    stopCamera();
    setImageUrl(null);
    setContextUrl(null);
    setThumbnailUrl(null);
    setResult(null);
    setAnalyzeError(null);
    setSelectionBox(null);
    setTapPoint(null);
    setSelectedItemId(null);
  };

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-24 pt-5 lg:max-w-4xl">
      {/* Header */}
      <header className="flex items-center gap-3">
        <Link
          to="/"
          aria-label="رجوع"
          className="surface grid size-11 shrink-0 place-items-center rounded-full"
        >
          <ChevronRight className="size-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold leading-tight">عدسة الكاميرا والمفردات</h1>
          <p className="truncate text-xs text-muted-foreground">
            {langInfo.flag} {activeLangName} · صوّر أو ارفع صورة، وحدد كل المشهد أو عنصراً واحداً
          </p>
        </div>
        {imageUrl && (
          <button
            type="button"
            onClick={resetAll}
            className="surface inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-foreground transition hover:bg-muted active:scale-95"
          >
            <RotateCcw className="size-3.5" />
            <span>صورة جديدة</span>
          </button>
        )}
      </header>

      {/* Hidden inputs for file picker & native camera fallback */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        className="hidden"
        onChange={(e) => {
          void handleFilePicked(e.target.files?.[0]);
          e.currentTarget.value = "";
        }}
      />
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          void handleFilePicked(e.target.files?.[0]);
          e.currentTarget.value = "";
        }}
      />

      {/* Mode Switcher */}
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1.5">
        <button
          type="button"
          onClick={() => {
            setFocusMode("scene");
            if (imageUrl && contextUrl && thumbnailUrl && result?.focusMode !== "scene" && !analyzing) {
              void runAnalysis({
                mode: "scene",
                sceneDataUrl: imageUrl,
                ctxDataUrl: contextUrl,
                thumbDataUrl: thumbnailUrl,
              });
            }
          }}
          className={cn(
            "flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition",
            focusMode === "scene"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <ScanSearch className="size-4 text-primary" />
          <span>كل الصورة</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setFocusMode("single");
            if (imageUrl && !selectionBox) {
              setSelectionBox([250, 250, 750, 750]);
              setTapPoint([500, 500]);
            }
          }}
          className={cn(
            "flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition",
            focusMode === "single"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Crosshair className="size-4 text-primary" />
          <span>تحديد شيء واحد</span>
        </button>
      </div>

      {/* Live Camera Viewfinder */}
      {cameraOpen && (
        <section className="mt-4 overflow-hidden rounded-3xl border border-border bg-black shadow-lg">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
            <video
              ref={attachVideoRef}
              playsInline
              muted
              autoPlay
              className="size-full object-cover"
            />
            {cameraStarting && (
              <div className="absolute inset-0 grid place-items-center bg-black/60 text-white">
                <div className="flex flex-col items-center gap-2">
                  <LoaderCircle className="size-7 animate-spin" />
                  <span className="text-xs font-medium">جارِ فتح الكاميرا…</span>
                </div>
              </div>
            )}
            {/* Subtle viewfinder reticle */}
            <div className="pointer-events-none absolute inset-6 rounded-2xl border border-white/30" />
            <button
              type="button"
              onClick={stopCamera}
              aria-label="إغلاق الكاميرا"
              className="absolute left-3 top-3 grid size-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur-md"
            >
              <X className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => void startCamera(cameraFacing === "environment" ? "user" : "environment")}
              aria-label="تبديل الكاميرا"
              className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur-md"
            >
              <FlipHorizontal className="size-5" />
            </button>
          </div>
          <div className="flex items-center justify-between gap-3 bg-zinc-950 px-5 py-4">
            <button
              type="button"
              onClick={() => nativeCameraInputRef.current?.click()}
              className="min-h-[44px] rounded-xl border border-white/20 px-3 text-xs font-semibold text-white/90"
            >
              كاميرا النظام
            </button>
            <button
              type="button"
              onClick={() => void captureFromVideo()}
              aria-label="التقاط الصورة"
              className="grid size-16 place-items-center rounded-full border-4 border-white bg-primary text-primary-foreground shadow-lg transition active:scale-90"
            >
              <Camera className="size-7" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] rounded-xl border border-white/20 px-3 text-xs font-semibold text-white/90"
            >
              من الصور
            </button>
          </div>
        </section>
      )}

      {/* Initial Capture / Upload Card */}
      {!cameraOpen && !imageUrl && (
        <section
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void handleFilePicked(e.dataTransfer.files?.[0]);
          }}
          className="surface mt-4 rounded-3xl border border-dashed border-border p-6 text-center"
        >
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/12 text-primary">
            <Camera className="size-7" />
          </div>
          <h2 className="mt-3 text-base font-bold">
            وجّه الكاميرا أو ارفع أي صورة للتعلّم فوراً
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {focusMode === "single"
              ? "بعد اختيار الصورة، اضغط على أي غرض أو ارسم حوله مربعاً ليستخرج معناه وجمله بدقة."
              : "يستخرج لك أهم المفردات داخل الصورة مع النطق، الكلمات القريبة، وجمل يومية طبيعية."}
          </p>

          {cameraError && (
            <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {cameraError}
            </p>
          )}

          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void startCamera("environment")}
              className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-sm transition active:scale-[0.98]"
            >
              <Camera className="size-4" />
              <span>فتح الكاميرا والتصوير</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 text-sm font-bold text-foreground transition hover:bg-muted active:scale-[0.98]"
            >
              <Upload className="size-4 text-primary" />
              <span>رفع صورة من الجهاز</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => nativeCameraInputRef.current?.click()}
            className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <ImagePlus className="size-3.5" />
            <span>أو التقاط مباشر بكاميرا الهاتف</span>
          </button>
        </section>
      )}

      {/* Active Image Canvas with Interactive Target Pins OR Single-Item Selector */}
      {imageUrl && !cameraOpen && (
        <section className="surface mt-4 overflow-hidden rounded-3xl">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
            <p className="text-xs font-semibold text-foreground">
              {focusMode === "single"
                ? "المس العنصر أو اسحب حوله بإصبعك لتحديده بدقة"
                : "اضغط على أي رقم داخل الصورة لعرض مفرداته وجمله"}
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void startCamera("environment")}
                aria-label="تصوير بالكاميرا"
                className="grid size-9 place-items-center rounded-xl bg-muted text-foreground transition active:scale-95"
              >
                <Camera className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="اختيار صورة أخرى"
                className="grid size-9 place-items-center rounded-xl bg-muted text-foreground transition active:scale-95"
              >
                <Upload className="size-4" />
              </button>
            </div>
          </div>

          <div className="relative bg-black/95 flex items-center justify-center">
            <div
              ref={stageRef}
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUp}
              className={cn(
                "relative inline-block max-w-full select-none overflow-hidden",
                focusMode === "single" ? "cursor-crosshair touch-none" : "cursor-default",
              )}
            >
              <img
                src={imageUrl}
                alt="الصورة المحددة للتعلّم"
                draggable={false}
                className="block max-h-[56vh] w-auto max-w-full object-contain"
              />

              {/* Interactive Pins for Scene Mode */}
              {focusMode === "scene" &&
                activeItems.map((item, idx) => {
                  if (!item.box) return null;
                  const [cy, cx] = boxCenter(item.box);
                  const isActive = selectedItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedItemId(item.id);
                        itemCardRefs.current[item.id]?.scrollIntoView({
                          behavior: "smooth",
                          block: "nearest",
                        });
                      }}
                      style={{
                        top: `${cy / 10}%`,
                        left: `${cx / 10}%`,
                      }}
                      aria-label={item.word}
                      className={cn(
                        "absolute z-10 flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-xs font-bold shadow-md transition-transform active:scale-90",
                        isActive
                          ? "scale-[1.15] border-white bg-primary text-primary-foreground ring-4 ring-primary/35"
                          : "border-white/90 bg-zinc-900/85 text-white hover:scale-110",
                      )}
                    >
                      {idx + 1}
                    </button>
                  );
                })}

              {/* Highlight Box for Selected Scene Item */}
              {focusMode === "scene" && selectedItem?.box && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute rounded-xl border-2 border-primary bg-primary/10 transition-all duration-200"
                  style={{
                    top: `${selectedItem.box[0] / 10}%`,
                    left: `${selectedItem.box[1] / 10}%`,
                    height: `${(selectedItem.box[2] - selectedItem.box[0]) / 10}%`,
                    width: `${(selectedItem.box[3] - selectedItem.box[1]) / 10}%`,
                  }}
                />
              )}

              {/* Single-Object Focus Selector Box */}
              {focusMode === "single" && selectionBox && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute rounded-xl border-2 border-primary shadow-[0_0_0_9999px_rgba(0,0,0,0.48)] transition-[top,left,width,height] duration-75"
                  style={{
                    top: `${selectionBox[0] / 10}%`,
                    left: `${selectionBox[1] / 10}%`,
                    height: `${Math.max(4, (selectionBox[2] - selectionBox[0]) / 10)}%`,
                    width: `${Math.max(4, (selectionBox[3] - selectionBox[1]) / 10)}%`,
                  }}
                >
                  <span className="absolute -top-6 right-0 whitespace-nowrap rounded-md bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow">
                    المحدد
                  </span>
                </div>
              )}

              {analyzing && (
                <div className="absolute inset-0 z-20 grid place-items-center bg-black/55 backdrop-blur-[2px]">
                  <div className="flex items-center gap-2.5 rounded-2xl bg-background/95 px-4 py-3 text-xs font-bold text-foreground shadow-lg">
                    <LoaderCircle className="size-4 animate-spin text-primary" />
                    <span>
                      {focusMode === "single"
                        ? "جارِ تحليل العنصر المحدّد بدقة…"
                        : "جارِ استخراج المفردات والجمل…"}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Action Bar under Image */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            {focusMode === "single" ? (
              <>
                <span className="text-[11px] text-muted-foreground">
                  اضغط أو اسحب لتغيير التحديد في أي وقت
                </span>
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={handleAnalyzeSingle}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-sm transition active:scale-95 disabled:opacity-60"
                >
                  <Crosshair className="size-4" />
                  <span>{analyzing ? "جارِ التحليل…" : "تعرّف على المحدّد فقط"}</span>
                </button>
              </>
            ) : (
              <>
                <span className="text-[11px] text-muted-foreground">
                  {result?.focusMode === "scene"
                    ? `تم استخراج ${activeItems.length} عناصر من المشهد`
                    : "جاهز لتحليل كل المشهد"}
                </span>
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => {
                    if (!imageUrl || !contextUrl || !thumbnailUrl) return;
                    void runAnalysis({
                      mode: "scene",
                      sceneDataUrl: imageUrl,
                      ctxDataUrl: contextUrl,
                      thumbDataUrl: thumbnailUrl,
                    });
                  }}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-xs font-bold text-foreground transition hover:bg-muted active:scale-95 disabled:opacity-60"
                >
                  <Sparkles className="size-3.5 text-primary" />
                  <span>إعادة تحليل الصورة</span>
                </button>
              </>
            )}
          </div>
        </section>
      )}

      {/* Error Message */}
      {analyzeError && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <span>{analyzeError}</span>
          {imageUrl && contextUrl && thumbnailUrl && (
            <button
              type="button"
              onClick={() => {
                if (focusMode === "single") handleAnalyzeSingle();
                else {
                  void runAnalysis({
                    mode: "scene",
                    sceneDataUrl: imageUrl,
                    ctxDataUrl: contextUrl,
                    thumbDataUrl: thumbnailUrl,
                  });
                }
              }}
              className="shrink-0 rounded-lg bg-destructive px-3 py-1.5 text-[11px] font-bold text-white"
            >
              إعادة المحاولة
            </button>
          )}
        </div>
      )}

      {/* Extracted Vocabulary & Sentences */}
      {result && (
        <div className="mt-5 space-y-5">
          {/* Scene Summary Card */}
          <section className="surface rounded-3xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold text-primary">
                  {result.focusMode === "single" ? "العنصر المحدّد" : "ملخص المشهد"}
                </p>
                <h2
                  dir={isRtlTarget ? "rtl" : "ltr"}
                  className={cn(
                    "mt-0.5 text-lg font-bold text-foreground",
                    isRtlTarget ? "text-right" : "text-left",
                  )}
                >
                  {result.sceneTitleTarget}
                </h2>
                <p className="mt-0.5 text-sm font-semibold text-foreground/90">
                  {result.sceneTitleNative}
                </p>
                {result.sceneSummaryNative && (
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {result.sceneSummaryNative}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => speak(result.sceneTitleTarget, lang)}
                aria-label="استماع للعنوان"
                className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted text-foreground transition active:scale-90"
              >
                <Volume2 className="size-4" />
              </button>
            </div>
          </section>

          {/* Items Grid / Cards */}
          <section className="space-y-3">
            <h3 className="px-1 text-xs font-bold text-muted-foreground">
              المفردات والكلمات ({activeItems.length})
            </h3>
            {activeItems.map((item, idx) => {
              const isSelected = selectedItem?.id === item.id;
              const isSaved = checkSaved(item.word);
              return (
                <article
                  key={item.id}
                  ref={(el) => {
                    itemCardRefs.current[item.id] = el;
                  }}
                  onClick={() => setSelectedItemId(item.id)}
                  className={cn(
                    "surface rounded-3xl p-4 transition",
                    isSelected && "ring-2 ring-primary/50",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary/12 font-display text-xs font-bold text-primary">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <h4
                            dir={isRtlTarget ? "rtl" : "ltr"}
                            className="text-lg font-bold text-foreground"
                          >
                            {item.word}
                          </h4>
                          <span className="text-[11px] font-medium text-muted-foreground">
                            {item.pos}
                          </span>
                        </div>
                        {item.phonetic && (
                          <p dir="auto" className="mt-0.5 text-xs text-muted-foreground">
                            {item.phonetic}
                          </p>
                        )}
                        <p className="mt-1 text-sm font-semibold text-foreground/95">
                          {item.meaning}
                        </p>
                      </div>
                    </div>

                    <div
                      className="flex shrink-0 items-center gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => playVocabularyAudio(item.word, lang)}
                        aria-label={`استماع: ${item.word}`}
                        className="grid size-10 place-items-center rounded-xl bg-muted text-foreground transition active:scale-90"
                      >
                        <Volume2 className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleSaveNotebook(
                            item.word,
                            item.meaning,
                            item.phonetic,
                            item.sentences[0]?.text,
                          )
                        }
                        aria-label="حفظ في الدفتر"
                        className={cn(
                          "grid size-10 place-items-center rounded-xl border transition active:scale-90",
                          isSaved
                            ? "border-primary bg-primary/12 text-primary"
                            : "border-border bg-card text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="size-4" />
                        ) : (
                          <BookmarkPlus className="size-4" />
                        )}
                      </button>
                      <MarkDifficultButton
                        size="sm"
                        item={{
                          kind: "word",
                          target: item.word,
                          meaningAr: item.meaning,
                          pron: item.phonetic,
                          exampleEn: item.sentences[0]?.text,
                          exampleAr: item.sentences[0]?.meaning,
                          lang,
                          sourceType: "dictionary",
                          sourceLabelAr: "عدسة الكاميرا والصور",
                          sourceUrl: "/vision-vocab",
                        }}
                      />
                    </div>
                  </div>

                  {/* Quick single-object zoom trigger from Scene mode */}
                  {focusMode === "scene" && item.box && imageUrl && (
                    <div className="mt-3 flex justify-end" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        disabled={analyzing}
                        onClick={() => handleFocusOnDetectedItem(item)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-primary/10 px-3 text-xs font-bold text-primary transition hover:bg-primary/15 active:scale-95"
                      >
                        <Crosshair className="size-3.5" />
                        <span>تركيز وتفصيل على هذا فقط</span>
                      </button>
                    </div>
                  )}

                  {/* Related Words / Sub-parts */}
                  {item.relatedWords.length > 0 && (
                    <div className="mt-3.5 border-t border-border/70 pt-3">
                      <p className="mb-2 text-[11px] font-semibold text-muted-foreground">
                        كلمات وتفاصيل مرتبطة
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {item.relatedWords.map((rw, rwIdx) => (
                          <div
                            key={`${item.id}-rw-${rwIdx}`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between gap-2 rounded-2xl border border-border/70 bg-muted/40 px-3 py-2"
                          >
                            <div className="min-w-0 flex-1">
                              <p
                                dir={isRtlTarget ? "rtl" : "ltr"}
                                className="truncate text-xs font-bold text-foreground"
                              >
                                {rw.word}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {rw.meaning}
                                {rw.phonetic ? ` · ${rw.phonetic}` : ""}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => playVocabularyAudio(rw.word, lang)}
                                aria-label={`استماع: ${rw.word}`}
                                className="grid size-8 place-items-center rounded-lg bg-background text-foreground transition active:scale-90"
                              >
                                <Volume2 className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveNotebook(rw.word, rw.meaning, rw.phonetic)}
                                aria-label={`حفظ: ${rw.word}`}
                                className="grid size-8 place-items-center rounded-lg bg-background text-muted-foreground hover:text-primary transition active:scale-90"
                              >
                                <BookmarkPlus className="size-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sentences using this object */}
                  {item.sentences.length > 0 && (
                    <div className="mt-3.5 border-t border-border/70 pt-3">
                      <p className="mb-2 text-[11px] font-semibold text-muted-foreground">
                        جمل عملية على هذا العنصر
                      </p>
                      <div className="space-y-2">
                        {item.sentences.map((sent, sIdx) => (
                          <div
                            key={`${item.id}-s-${sIdx}`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-start justify-between gap-2 rounded-2xl bg-muted/45 px-3.5 py-2.5"
                          >
                            <div className="min-w-0 flex-1">
                              <p
                                dir={isRtlTarget ? "rtl" : "ltr"}
                                className={cn(
                                  "text-xs font-semibold leading-relaxed text-foreground",
                                  isRtlTarget ? "text-right" : "text-left",
                                )}
                              >
                                {sent.text}
                              </p>
                              {sent.phonetic && (
                                <p dir="auto" className="mt-0.5 text-[11px] text-muted-foreground">
                                  {sent.phonetic}
                                </p>
                              )}
                              <p className="mt-0.5 text-[11px] text-foreground/85">{sent.meaning}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => speak(sent.text, lang)}
                                aria-label="استماع للجملة"
                                className="grid size-9 place-items-center rounded-xl bg-background text-foreground transition active:scale-90"
                              >
                                <Volume2 className="size-3.5" />
                              </button>
                              <MarkDifficultButton
                                size="sm"
                                item={{
                                  kind: "sentence",
                                  target: sent.text,
                                  meaningAr: sent.meaning,
                                  pron: sent.phonetic,
                                  lang,
                                  sourceType: "sentence",
                                  sourceLabelAr: "عدسة الكاميرا والصور",
                                  sourceUrl: "/vision-vocab",
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </section>

          {/* Full Scene Sentences */}
          {result.sceneSentences.length > 0 && (
            <section className="surface rounded-3xl p-4">
              <h3 className="text-xs font-bold text-muted-foreground">جمل تصف المشهد بالكامل</h3>
              <div className="mt-2.5 space-y-2.5">
                {result.sceneSentences.map((sent, idx) => (
                  <div
                    key={`scene-sent-${idx}`}
                    className="flex items-start justify-between gap-2 rounded-2xl border border-border/70 bg-muted/30 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        dir={isRtlTarget ? "rtl" : "ltr"}
                        className={cn(
                          "text-sm font-semibold leading-relaxed text-foreground",
                          isRtlTarget ? "text-right" : "text-left",
                        )}
                      >
                        {sent.text}
                      </p>
                      {sent.phonetic && (
                        <p dir="auto" className="mt-0.5 text-[11px] text-muted-foreground">
                          {sent.phonetic}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-foreground/90">{sent.meaning}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => speak(sent.text, lang)}
                        aria-label="استماع للجملة"
                        className="grid size-9 place-items-center rounded-xl bg-muted text-foreground transition active:scale-90"
                      >
                        <Volume2 className="size-4" />
                      </button>
                      <MarkDifficultButton
                        size="sm"
                        item={{
                          kind: "sentence",
                          target: sent.text,
                          meaningAr: sent.meaning,
                          pron: sent.phonetic,
                          lang,
                          sourceType: "sentence",
                          sourceLabelAr: "عدسة الكاميرا والصور",
                          sourceUrl: "/vision-vocab",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Recent Scans Strip */}
      {history.length > 0 && (
        <section className="mt-7">
          <div className="mb-2 flex items-center justify-between px-1">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
              <History className="size-3.5" />
              <span>آخر الصور المحللة</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                setHistory([]);
                writeScanHistory([]);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3" />
              <span>مسح السجل</span>
            </button>
          </div>
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
            {history.map((scan) => (
              <button
                key={scan.id}
                type="button"
                onClick={() => {
                  stopCamera();
                  setImageUrl(scan.thumbnail);
                  setContextUrl(scan.thumbnail);
                  setThumbnailUrl(scan.thumbnail);
                  setFocusMode(scan.focusMode);
                  setResult(scan.result);
                  setSelectedItemId(scan.result.items[0]?.id ?? null);
                  setAnalyzeError(null);
                  setSelectionBox(null);
                }}
                className="surface flex w-36 shrink-0 flex-col overflow-hidden rounded-2xl text-right transition active:scale-[0.98]"
              >
                <img
                  src={scan.thumbnail}
                  alt={scan.result.sceneTitleNative}
                  className="h-20 w-full object-cover"
                />
                <div className="p-2">
                  <p className="truncate text-xs font-bold text-foreground">
                    {scan.result.sceneTitleTarget}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {scan.result.sceneTitleNative}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
