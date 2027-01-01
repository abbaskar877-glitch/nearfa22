import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Download,
  Film,
  GraduationCap,
  LoaderCircle,
  Minus,
  Palette,
  Plus,
  ShieldCheck,
  SkipForward,
  X,
} from "lucide-react";
import { auth } from "../lib/firebase";
import {
  formatDurationClock,
  type CartoonVideoSegment,
  type RealCartoonCue,
} from "../lib/cartoons";
import { localizeClientPhonetic } from "../lib/latinPhoneticRules";
import { cn } from "../lib/utils";

export interface DevVideoExportConfig {
  source: "animation" | "cartoons";
  episodeId: string;
  lang: string;
  title: string;
}

interface DevVideoExportPopoverProps {
  config: DevVideoExportConfig;
  currentVirtualTime: number;
  totalDurationSec: number;
  segments: CartoonVideoSegment[];
  lines: RealCartoonCue[];
  showTranslation: boolean;
  showPronunciation: boolean;
  uiLang: string;
  onClose: () => void;
}

export type DevExportLayout = "compact" | "youtube" | "tiktok" | "square";

const LAYOUT_OPTIONS: Array<{
  id: DevExportLayout;
  label: string;
  hint: string;
}> = [
  { id: "compact", label: "مضغوط", hint: "شريط مدمج تحت الفيديو" },
  { id: "youtube", label: "يوتيوب 16:9", hint: "داخل الشاشة بدون حجب" },
  { id: "tiktok", label: "تيك توك 9:16", hint: "طولي للريلز والشورتس" },
  { id: "square", label: "مربع 1:1", hint: "انستغرام وتيليغرام" },
];

interface ExportStylePref {
  layout: DevExportLayout;
  bgColor: string;
  textColor: string;
  pronColor: string;
  transColor: string;
  fontScale: number;
  includeTeacherNa: boolean;
  antiCopyrightMode: boolean;
}

const STYLE_STORAGE_KEY = "nearfa-dev-export-style-v3";

const STYLE_PRESETS: Array<{
  id: string;
  label: string;
  style: Omit<ExportStylePref, "fontScale" | "layout" | "includeTeacherNa" | "antiCopyrightMode">;
}> = [
  {
    id: "black-white",
    label: "أسود وأبيض",
    style: {
      bgColor: "#000000",
      textColor: "#FFFFFF",
      pronColor: "#E4E4E7",
      transColor: "#FFFFFF",
    },
  },
  {
    id: "cream-brown",
    label: "كريمي وبُني",
    style: {
      bgColor: "#FAF3E6",
      textColor: "#4A2B18",
      pronColor: "#78492A",
      transColor: "#3A1F10",
    },
  },
  {
    id: "warm-latte",
    label: "كريمي وقهوة",
    style: {
      bgColor: "#F2E5CE",
      textColor: "#3B2010",
      pronColor: "#6B3F22",
      transColor: "#2C160A",
    },
  },
  {
    id: "paper-ink",
    label: "أبيض وداكن",
    style: {
      bgColor: "#FFFFFF",
      textColor: "#1F2937",
      pronColor: "#4B5563",
      transColor: "#111827",
    },
  },
  {
    id: "night-dark",
    label: "ليلي داكن",
    style: {
      bgColor: "#0F1520",
      textColor: "#FFFFFF",
      pronColor: "#7BC8F6",
      transColor: "#E8DFCF",
    },
  },
];

const FONT_SCALE_OPTIONS = [
  { value: 0.85, label: "كبير" },
  { value: 1.0, label: "كبير جداً" },
  { value: 1.15, label: "ضخم" },
] as const;

const DURATION_OPTIONS: Array<{ sec: number; label: string; isFull?: boolean }> = [
  { sec: 30, label: "30 ث" },
  { sec: 60, label: "1 د" },
  { sec: 90, label: "1.5 د" },
  { sec: 120, label: "2 د" },
  { sec: -1, label: "بالكامل", isFull: true },
];

function loadSavedStyle(): ExportStylePref {
  const def: ExportStylePref = {
    layout: "compact",
    ...STYLE_PRESETS[0].style,
    fontScale: 1.0,
    includeTeacherNa: true,
    antiCopyrightMode: true,
  };
  try {
    const raw = localStorage.getItem(STYLE_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<ExportStylePref>;
    const validLayout: DevExportLayout =
      parsed.layout === "youtube" ||
      parsed.layout === "tiktok" ||
      parsed.layout === "square" ||
      parsed.layout === "compact"
        ? parsed.layout
        : def.layout;
    return {
      layout: validLayout,
      bgColor: typeof parsed.bgColor === "string" ? parsed.bgColor : def.bgColor,
      textColor: typeof parsed.textColor === "string" ? parsed.textColor : def.textColor,
      pronColor: typeof parsed.pronColor === "string" ? parsed.pronColor : def.pronColor,
      transColor: typeof parsed.transColor === "string" ? parsed.transColor : def.transColor,
      fontScale:
        typeof parsed.fontScale === "number" && parsed.fontScale >= 0.75 && parsed.fontScale <= 1.3
          ? parsed.fontScale
          : def.fontScale,
      includeTeacherNa:
        typeof parsed.includeTeacherNa === "boolean" ? parsed.includeTeacherNa : def.includeTeacherNa,
      antiCopyrightMode:
        typeof parsed.antiCopyrightMode === "boolean"
          ? parsed.antiCopyrightMode
          : def.antiCopyrightMode,
    };
  } catch {
    return def;
  }
}

interface SlicedWindow {
  slices: Array<{ rawStartSec: number; durationSec: number }>;
  cues: Array<{
    startSec: number;
    endSec: number;
    text: string;
    translation: string;
    pron: string;
  }>;
  exportDurationSec: number;
  rawAnchorSec: number;
}

function buildSlicedExportWindow(opts: {
  startVSec: number;
  endVSec: number;
  segments: CartoonVideoSegment[];
  lines: RealCartoonCue[];
  includeTranslation: boolean;
  includePronunciation: boolean;
  lang: string;
  uiLang: string;
}): SlicedWindow {
  const segs =
    opts.segments.length > 0
      ? opts.segments
      : [
          {
            segIdx: 0,
            origStartSec: 0,
            origEndSec: Math.max(1, opts.endVSec),
            duration: Math.max(1, opts.endVSec),
            virtualStart: 0,
            virtualEnd: Math.max(1, opts.endVSec),
          },
        ];

  const uiBase = (opts.uiLang || "ar").split("-")[0].toLowerCase();
  const arabicScriptUi = ["ar", "fa", "ur", "ps", "ku"].includes(uiBase);

  const slices: Array<{ rawStartSec: number; durationSec: number }> = [];
  const segMaps: Array<{
    vStart: number;
    vEnd: number;
    exportStart: number;
  }> = [];

  let exportCursor = 0;
  for (const seg of segs) {
    const overlapStart = Math.max(opts.startVSec, seg.virtualStart);
    const overlapEnd = Math.min(opts.endVSec, seg.virtualEnd);
    if (overlapEnd - overlapStart < 0.25) continue;

    const offsetInSeg = overlapStart - seg.virtualStart;
    const rawStartSec = seg.origStartSec + offsetInSeg;
    const sliceDur = overlapEnd - overlapStart;

    slices.push({
      rawStartSec: Number(rawStartSec.toFixed(2)),
      durationSec: Number(sliceDur.toFixed(2)),
    });
    segMaps.push({
      vStart: overlapStart,
      vEnd: overlapEnd,
      exportStart: exportCursor,
    });
    exportCursor += sliceDur;
  }

  if (slices.length === 0) {
    const first = segs[0];
    const sliceDur = Math.max(5, Math.min(120, opts.endVSec - opts.startVSec));
    slices.push({
      rawStartSec: Number((first?.origStartSec ?? 0).toFixed(2)),
      durationSec: Number(sliceDur.toFixed(2)),
    });
    segMaps.push({
      vStart: opts.startVSec,
      vEnd: opts.startVSec + sliceDur,
      exportStart: 0,
    });
    exportCursor = sliceDur;
  }

  const mapVirtualToExport = (vSec: number): number | null => {
    for (const m of segMaps) {
      if (vSec >= m.vStart - 0.15 && vSec <= m.vEnd + 0.15) {
        const clamped = Math.max(m.vStart, Math.min(m.vEnd, vSec));
        return m.exportStart + (clamped - m.vStart);
      }
    }
    return null;
  };

  const cues = opts.lines
    .filter((line) => line.en?.trim() && line.endSec > opts.startVSec && line.startSec < opts.endVSec)
    .map((line) => {
      const s = mapVirtualToExport(Math.max(line.startSec, opts.startVSec));
      const e = mapVirtualToExport(Math.min(line.endSec, opts.endVSec));
      if (s === null && e === null) return null;
      const relStart = s ?? Math.max(0, (e ?? 0) - Math.max(0.5, line.endSec - line.startSec));
      const relEnd = Math.min(
        exportCursor,
        Math.max(relStart + 0.35, e ?? relStart + (line.endSec - line.startSec)),
      );
      if (relEnd <= relStart) return null;

      const rawPron = (line.pron ?? "").trim();
      const pron = opts.includePronunciation
        ? rawPron && (arabicScriptUi || !/[\u0600-\u06FF]/.test(rawPron))
          ? rawPron
          : localizeClientPhonetic("", line.en, opts.lang, { uiLang: uiBase })
        : "";

      return {
        startSec: Number(relStart.toFixed(2)),
        endSec: Number(relEnd.toFixed(2)),
        text: line.en.trim(),
        translation: opts.includeTranslation ? (line.ar || "").trim() : "",
        pron,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return {
    slices,
    cues,
    exportDurationSec: Number(exportCursor.toFixed(2)),
    rawAnchorSec: slices[0]?.rawStartSec ?? 0,
  };
}

export function DevVideoExportPopover({
  config,
  currentVirtualTime,
  totalDurationSec,
  segments,
  lines,
  showTranslation,
  showPronunciation,
  uiLang,
  onClose,
}: DevVideoExportPopoverProps) {
  const [startVSec, setStartVSec] = useState<number>(() =>
    Math.max(0, Math.floor(currentVirtualTime)),
  );
  // -1 means "full episode clips with subtitles"
  const [durationSec, setDurationSec] = useState<number>(60);
  const [includeTranslation, setIncludeTranslation] = useState<boolean>(showTranslation);
  const [includePronunciation, setIncludePronunciation] = useState<boolean>(showPronunciation);
  const [styleOpen, setStyleOpen] = useState<boolean>(false);
  const [stylePref, setStylePref] = useState<ExportStylePref>(() => loadSavedStyle());
  const [status, setStatus] = useState<"idle" | "exporting" | "downloadingRaw" | "done" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [lastFileName, setLastFileName] = useState<string>("");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STYLE_STORAGE_KEY, JSON.stringify(stylePref));
    } catch {
      // ignore
    }
  }, [stylePref]);

  const isFullEpisode = durationSec === -1;
  const safeMaxStart = Math.max(0, Math.floor(totalDurationSec - 5));
  const clampedStart = isFullEpisode ? 0 : Math.min(safeMaxStart, Math.max(0, startVSec));
  const effectiveDuration = isFullEpisode
    ? Math.min(1200, Math.max(5, Math.ceil(totalDurationSec)))
    : Math.min(
        120,
        Math.max(5, Math.min(durationSec, Math.max(5, Math.ceil(totalDurationSec - clampedStart)))),
      );
  const endV = Math.min(totalDurationSec, clampedStart + effectiveDuration);

  const cueCountInWindow = useMemo(() => {
    return lines.filter((l) => l.endSec > clampedStart && l.startSec < endV && l.en?.trim()).length;
  }, [lines, clampedStart, endV]);

  const sampleCue = useMemo(() => {
    return (
      lines.find((l) => l.endSec > clampedStart && l.startSec < endV && l.en?.trim()) ??
      lines.find((l) => l.en?.trim())
    );
  }, [lines, clampedStart, endV]);

  const handleCancel = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setStatus("idle");
    onClose();
  };

  const handleExport = async () => {
    if (status === "exporting" || status === "downloadingRaw") return;
    setErrorMsg("");
    setStatus("exporting");

    const fbUser = auth.currentUser;
    if (!fbUser) {
      setStatus("error");
      setErrorMsg("تأكد من تسجيل الدخول بحساب المطوّر أولاً.");
      return;
    }

    let token = "";
    try {
      token = await fbUser.getIdToken(false);
    } catch {
      setStatus("error");
      setErrorMsg("تعذّر التحقق من الجلسة. جرّب إعادة تحميل الصفحة.");
      return;
    }

    const built = buildSlicedExportWindow({
      startVSec: clampedStart,
      endVSec: endV,
      segments,
      lines,
      includeTranslation,
      includePronunciation,
      lang: config.lang,
      uiLang,
    });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/dev/export-cartoon-clip", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "same-origin",
        signal: controller.signal,
        body: JSON.stringify({
          source: config.source,
          episodeId: config.episodeId,
          lang: config.lang,
          startSec: built.rawAnchorSec,
          durationSec: built.exportDurationSec,
          fullEpisode: isFullEpisode,
          layout: stylePref.layout,
          slices: built.slices,
          includeTranslation,
          includePronunciation,
          includeTeacherNa: stylePref.includeTeacherNa,
          antiCopyrightMode: stylePref.antiCopyrightMode,
          style: {
            bgColor: stylePref.bgColor,
            textColor: stylePref.textColor,
            pronColor: stylePref.pronColor,
            transColor: stylePref.transColor,
            fontScale: stylePref.fontScale,
          },
          cues: built.cues,
        }),
      });

      if (!res.ok) {
        let serverMsg = "";
        try {
          const data = (await res.json()) as { error?: string };
          serverMsg = data?.error || "";
        } catch {
          // ignore
        }
        setStatus("error");
        setErrorMsg(
          serverMsg ||
            (res.status === 404
              ? "خدمة التصدير غير متوفرة على هذه النسخة. استخدم نسخة التطوير أو أعد نشر التطبيق."
              : "تعذّر تجهيز الفيديو مع الترجمة. حاول بمدة أقصر."),
        );
        return;
      }

      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") || "";
      const nameMatch = cd.match(/filename="([^"]+)"/i);
      const filename =
        nameMatch?.[1] ||
        `${config.episodeId}_${isFullEpisode ? "full" : `${Math.floor(clampedStart / 60)}m${String(clampedStart % 60).padStart(2, "0")}s`}.mp4`;

      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 15_000);

      setLastFileName(filename);
      setStatus("done");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setStatus("idle");
        return;
      }
      setStatus("error");
      setErrorMsg("انقطع الاتصال أثناء تجهيز الفيديو. جرّب مدة أقصر (30 ث أو دقيقة).");
    } finally {
      abortRef.current = null;
    }
  };

  const handleDownloadFullRaw = async () => {
    if (status === "exporting" || status === "downloadingRaw") return;
    setErrorMsg("");
    setStatus("downloadingRaw");
    try {
      const fbUser = auth.currentUser;
      if (!fbUser) {
        setStatus("error");
        setErrorMsg("تأكد من تسجيل الدخول بحساب المطوّر أولاً.");
        return;
      }
      const token = await fbUser.getIdToken(false);
      const params = new URLSearchParams({
        source: config.source,
        episodeId: config.episodeId,
        lang: config.lang,
        token,
      });
      const a = document.createElement("a");
      a.href = `/api/dev/download-full-video?${params.toString()}`;
      a.download = `${config.episodeId}-full.mp4`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setLastFileName(`${config.episodeId}-full.mp4`);
      setStatus("done");
    } catch {
      setStatus("error");
      setErrorMsg("تعذّر بدء تحميل الملف الأصلي الكامل.");
    }
  };

  return (
    <div
      dir="rtl"
      className="absolute inset-x-2 top-full z-40 mt-1.5 max-h-[78vh] overflow-y-auto rounded-2xl border border-border bg-popover p-3 text-xs text-popover-foreground shadow-2xl sm:inset-x-4"
    >
      <div className="flex items-center justify-between gap-2 pb-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">
            <Film className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-bold text-foreground">
              سحب فيديو مع الترجمة
            </p>
            <p className="text-[10px] text-muted-foreground">
              للمطوّر فقط · يسحب الجزء المحدد بدقة أو كامل الحلقة
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCancel}
          aria-label="إغلاق"
          className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>

      {/* Start Time Row (hidden when full episode selected) */}
      {!isFullEpisode && (
        <div className="rounded-xl border border-border bg-muted/40 p-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-foreground">الجزء المحدد</span>
            <span dir="ltr" className="font-display text-[11px] font-bold tabular-nums text-primary">
              {formatDurationClock(clampedStart)} → {formatDurationClock(endV)}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={status === "exporting"}
              onClick={() => setStartVSec((s) => Math.max(0, s - 15))}
              className="inline-flex h-7 items-center gap-0.5 rounded-lg border border-border bg-background px-2 text-[10.5px] font-semibold hover:bg-muted disabled:opacity-50"
            >
              <Minus className="size-3" />
              15 ث
            </button>
            <button
              type="button"
              disabled={status === "exporting"}
              onClick={() => setStartVSec((s) => Math.min(safeMaxStart, s + 15))}
              className="inline-flex h-7 items-center gap-0.5 rounded-lg border border-border bg-background px-2 text-[10.5px] font-semibold hover:bg-muted disabled:opacity-50"
            >
              <Plus className="size-3" />
              15 ث
            </button>
            <button
              type="button"
              disabled={status === "exporting"}
              onClick={() => setStartVSec(Math.max(0, Math.floor(currentVirtualTime)))}
              className="h-7 rounded-lg border border-border bg-background px-2.5 text-[10.5px] font-semibold hover:bg-muted disabled:opacity-50"
            >
              من الآن ({formatDurationClock(currentVirtualTime)})
            </button>
            <button
              type="button"
              disabled={status === "exporting"}
              onClick={() => setStartVSec(0)}
              className="h-7 rounded-lg border border-border bg-background px-2.5 text-[10.5px] font-semibold hover:bg-muted disabled:opacity-50"
            >
              البداية
            </button>
          </div>
        </div>
      )}

      {/* Duration Picker + Full Episode */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-foreground">المدة</span>
        <div className="flex flex-wrap items-center gap-1">
          {DURATION_OPTIONS.map((opt) => (
            <button
              key={opt.sec}
              type="button"
              disabled={status === "exporting"}
              onClick={() => {
                setDurationSec(opt.sec);
                setStatus("idle");
              }}
              className={cn(
                "h-7 rounded-lg border px-2 text-[10.5px] font-bold transition",
                durationSec === opt.sec
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Platform / Aspect Ratio Selector */}
      <div className="mt-2 rounded-xl border border-border bg-muted/30 p-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-foreground">حجم الفيديو (المنصة)</span>
          <span className="text-[10px] text-muted-foreground">
            {LAYOUT_OPTIONS.find((l) => l.id === stylePref.layout)?.hint}
          </span>
        </div>
        <div className="mt-1.5 grid grid-cols-2 gap-1 sm:grid-cols-4">
          {LAYOUT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={status === "exporting"}
              onClick={() => {
                setStylePref((p) => ({ ...p, layout: opt.id }));
                setStatus("idle");
              }}
              className={cn(
                "h-7 rounded-lg border px-2 text-[10.5px] font-bold transition",
                stylePref.layout === opt.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {isFullEpisode && totalDurationSec > 1200 && (
        <p className="mt-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[10.5px] text-amber-800 dark:text-amber-200">
          سيتم دمج أول 20 دقيقة بالترجمة. أو استخدم زر «تحميل الملف الأصلي كاملاً» بالأسفل.
        </p>
      )}

      {/* Subtitle Layers */}
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={status === "exporting"}
          onClick={() => setIncludeTranslation((v) => !v)}
          className={cn(
            "flex h-8 items-center justify-between rounded-lg border px-2.5 text-[11px] font-semibold transition",
            includeTranslation
              ? "border-primary/40 bg-primary/12 text-primary"
              : "border-border bg-muted/40 text-muted-foreground",
          )}
        >
          <span>الترجمة</span>
          <span>{includeTranslation ? "نعم" : "لا"}</span>
        </button>
        <button
          type="button"
          disabled={status === "exporting"}
          onClick={() => setIncludePronunciation((v) => !v)}
          className={cn(
            "flex h-8 items-center justify-between rounded-lg border px-2.5 text-[11px] font-semibold transition",
            includePronunciation
              ? "border-primary/40 bg-primary/12 text-primary"
              : "border-border bg-muted/40 text-muted-foreground",
          )}
        >
          <span>النطق الصوتي</span>
          <span>{includePronunciation ? "نعم" : "لا"}</span>
        </button>
      </div>

      {/* Teacher Na Chalkboard & Smart Anti-Copyright Toggles */}
      <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        <button
          type="button"
          disabled={status === "exporting"}
          onClick={() =>
            setStylePref((p) => ({ ...p, includeTeacherNa: !p.includeTeacherNa }))
          }
          className={cn(
            "flex h-8 items-center justify-between rounded-lg border px-2.5 text-[11px] font-semibold transition",
            stylePref.includeTeacherNa
              ? "border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
              : "border-border bg-muted/40 text-muted-foreground",
          )}
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            <GraduationCap className="size-3.5 shrink-0" />
            <span>فيديو الأستاذة نا 16:9 (كل 30 ث)</span>
          </span>
          <span className="shrink-0">{stylePref.includeTeacherNa ? "مفعّلة" : "لا"}</span>
        </button>

        <button
          type="button"
          disabled={status === "exporting"}
          onClick={() =>
            setStylePref((p) => ({ ...p, antiCopyrightMode: !p.antiCopyrightMode }))
          }
          className={cn(
            "flex h-8 items-center justify-between rounded-lg border px-2.5 text-[11px] font-semibold transition",
            stylePref.antiCopyrightMode
              ? "border-amber-500/45 bg-amber-500/12 text-amber-800 dark:text-amber-300"
              : "border-border bg-muted/40 text-muted-foreground",
          )}
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            <ShieldCheck className="size-3.5 shrink-0" />
            <span>حماية الحقوق الذكية</span>
          </span>
          <span className="shrink-0">{stylePref.antiCopyrightMode ? "مفعّلة" : "لا"}</span>
        </button>
      </div>

      {/* Style & Colors Customization Accordion */}
      <div className="mt-2 rounded-xl border border-border bg-muted/25">
        <button
          type="button"
          onClick={() => setStyleOpen((o) => !o)}
          className="flex w-full items-center justify-between px-2.5 py-2 text-[11px] font-bold text-foreground"
        >
          <span className="inline-flex items-center gap-1.5">
            <Palette className="size-3.5 text-primary" />
            الألوان وحجم الخط (أسود وأبيض)
          </span>
          <ChevronDown
            className={cn("size-3.5 transition-transform", styleOpen && "rotate-180")}
          />
        </button>

        {styleOpen && (
          <div className="space-y-2.5 border-t border-border p-2.5">
            {/* Presets */}
            <div className="flex flex-wrap gap-1">
              {STYLE_PRESETS.map((preset) => {
                const active =
                  preset.style.bgColor.toUpperCase() === stylePref.bgColor.toUpperCase() &&
                  preset.style.textColor.toUpperCase() === stylePref.textColor.toUpperCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setStylePref((prev) => ({
                        ...prev,
                        ...preset.style,
                      }))
                    }
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-lg border px-2 text-[10.5px] font-semibold transition",
                      active
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-background text-foreground hover:bg-muted",
                    )}
                  >
                    <span
                      className="size-3 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.style.bgColor }}
                    />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Individual Color Pickers */}
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              <label className="flex items-center justify-between gap-1.5 rounded-lg border border-border bg-background px-2 py-1 text-[10.5px]">
                <span>الخلفية</span>
                <input
                  type="color"
                  value={stylePref.bgColor}
                  onChange={(e) => setStylePref((p) => ({ ...p, bgColor: e.target.value }))}
                  className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
              <label className="flex items-center justify-between gap-1.5 rounded-lg border border-border bg-background px-2 py-1 text-[10.5px]">
                <span>الكلام</span>
                <input
                  type="color"
                  value={stylePref.textColor}
                  onChange={(e) => setStylePref((p) => ({ ...p, textColor: e.target.value }))}
                  className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
              <label className="flex items-center justify-between gap-1.5 rounded-lg border border-border bg-background px-2 py-1 text-[10.5px]">
                <span>النطق</span>
                <input
                  type="color"
                  value={stylePref.pronColor}
                  onChange={(e) => setStylePref((p) => ({ ...p, pronColor: e.target.value }))}
                  className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
              <label className="flex items-center justify-between gap-1.5 rounded-lg border border-border bg-background px-2 py-1 text-[10.5px]">
                <span>الترجمة</span>
                <input
                  type="color"
                  value={stylePref.transColor}
                  onChange={(e) => setStylePref((p) => ({ ...p, transColor: e.target.value }))}
                  className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
            </div>

            {/* Font Size Scale */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-semibold">حجم الخطوط</span>
              <div className="flex items-center gap-1">
                {FONT_SCALE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStylePref((p) => ({ ...p, fontScale: opt.value }))}
                    className={cn(
                      "h-7 rounded-lg border px-2 text-[10.5px] font-bold transition",
                      Math.abs(stylePref.fontScale - opt.value) < 0.02
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mini Live Preview Box */}
            <div
              className="rounded-xl border border-black/10 px-3 py-2 text-center"
              style={{
                backgroundColor: stylePref.layout === "youtube" ? "#090B10" : stylePref.bgColor,
              }}
            >
              <p
                dir="auto"
                className="font-bold leading-snug"
                style={{
                  color: stylePref.layout === "youtube" ? "#FFFFFF" : stylePref.textColor,
                  fontSize: `${Math.round(13 * stylePref.fontScale)}px`,
                }}
              >
                {sampleCue?.en || "Good morning, everyone!"}
              </p>
              {includePronunciation && (
                <p
                  dir="auto"
                  className="mt-0.5 font-semibold"
                  style={{
                    color: stylePref.layout === "youtube" ? "#E2E8F0" : stylePref.pronColor,
                    fontSize: `${Math.round(11 * stylePref.fontScale)}px`,
                  }}
                >
                  {sampleCue?.pron || "غود مورنينغ إفري ون"}
                </p>
              )}
              {includeTranslation && (
                <p
                  dir="auto"
                  className="mt-0.5 font-bold"
                  style={{
                    color: stylePref.layout === "youtube" ? "#FDE68A" : stylePref.transColor,
                    fontSize: `${Math.round(14 * stylePref.fontScale)}px`,
                  }}
                >
                  {sampleCue?.ar || "صباح الخير جميعاً!"}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <p className="mt-2 text-[10.5px] text-muted-foreground">
        عدد الجمل ضمن هذا الجزء: <strong className="text-foreground">{cueCountInWindow}</strong> جملة
        {status === "exporting"
          ? isFullEpisode
            ? " · جارٍ دمج الحلقة كاملة، انتظر قليلاً…"
            : " · قد يستغرق التجهيز 5–20 ثانية…"
          : ""}
      </p>

      {status === "error" && errorMsg && (
        <p className="mt-2 rounded-lg border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-[11px] text-destructive">
          {errorMsg}
        </p>
      )}

      {status === "done" && (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-700 dark:text-emerald-300">
          <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
            <CheckCircle2 className="size-3.5 shrink-0" />
            <span className="truncate">تم تحميل {lastFileName || "المقطع"}</span>
          </span>
        </div>
      )}

      <div className="mt-2.5 flex items-center gap-1.5">
        <button
          type="button"
          disabled={status === "exporting" || status === "downloadingRaw"}
          onClick={() => void handleExport()}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground shadow-xs transition hover:bg-primary/90 disabled:opacity-65"
        >
          {status === "exporting" ? (
            <>
              <LoaderCircle className="size-3.5 animate-spin" />
              جارٍ تجهيز {isFullEpisode ? "الحلقة كاملة" : "الجزء المحدد"}…
            </>
          ) : (
            <>
              <Download className="size-3.5" />
              {isFullEpisode ? "تحميل الحلقة كاملة بالترجمة" : "تحميل الجزء المحدد بالترجمة"}
            </>
          )}
        </button>

        {!isFullEpisode && status === "done" && endV < totalDurationSec - 2 && (
          <button
            type="button"
            onClick={() => {
              setStartVSec(Math.min(safeMaxStart, endV));
              setStatus("idle");
            }}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-border bg-background px-2.5 text-[11px] font-bold text-foreground transition hover:bg-muted"
          >
            <SkipForward className="size-3.5" />
            التالي
          </button>
        )}
      </div>

      {/* Direct Full Raw Source Video Download */}
      <button
        type="button"
        disabled={status === "exporting" || status === "downloadingRaw"}
        onClick={() => void handleDownloadFullRaw()}
        className="mt-1.5 flex h-8 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 text-[11px] font-semibold text-foreground/85 transition hover:bg-muted disabled:opacity-60"
      >
        <Download className="size-3" />
        تحميل الفيديو الأصلي كاملاً (MP4)
      </button>
    </div>
  );
}
