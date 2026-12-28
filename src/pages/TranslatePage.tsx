import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Check,
  ClipboardPaste,
  Clock,
  Copy,
  Download,
  FileAudio,
  FileCode2,
  FileImage,
  FileText,
  Film,
  Globe,
  History,
  Languages,
  Link2,
  Loader2,
  Lock,
  Mic,
  MicOff,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import {
  LANGUAGES,
  playAudio,
  stopAllSpeech,
  useSpeechPlayback,
} from "../lib/prefs";
import { generateProfessionalTranslationPdf } from "../lib/translationPdfExport";
import { getVerifiedCallerAuthHeaders } from "../lib/callerAuth";

interface TranslationSegment {
  label: string;
  source: string;
  translation: string;
}

interface TranslationPageMeta {
  totalPages: number;
  startPage: number;
  endPage: number;
  maxFreePages: number;
}

interface TranslationResult {
  detectedLanguage: string;
  title: string;
  translatedText: string;
  segments: TranslationSegment[];
  pageMeta?: TranslationPageMeta;
}

interface DocumentInspectionResult {
  fileName: string;
  fileType: "pdf" | "docx" | "text" | "image" | "video" | "audio";
  totalPages: number;
  maxFreePages: number;
  supportsPageRange: boolean;
  isScannedPdf?: boolean;
  previewSnippet?: string;
}

type TranslateJobStatus =
  | "uploading"
  | "queued"
  | "extracting"
  | "translating"
  | "completed"
  | "failed"
  | "cancelled";

interface TranslateJobSnapshot {
  id: string;
  mode: "file" | "url" | "text";
  status: TranslateJobStatus;
  percent: number;
  label: string;
  fileName?: string;
  sourceLang: string;
  targetLang: string;
  fileSizeBytes?: number;
  bytesReceived?: number;
  pageStart?: number;
  pageEnd?: number;
  totalChunks?: number;
  completedChunks?: number;
  mediaDurationSec?: number;
  elapsedMs: number;
  estimatedRemainingMs?: number;
  partialSegments?: TranslationSegment[];
  result?: TranslationResult;
  error?: string;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  jobToken?: string;
}

interface TranslateHistoryItem {
  id: string;
  createdAt: number;
  mode: "file" | "url" | "text" | "speech";
  sourceLang: string;
  targetLang: string;
  result: TranslationResult;
}

const FREE_MAX_PAGES = 30;
const LOGICAL_PAGE_CHARS = 2400;
const INSPECT_UPLOAD_LIMIT_BYTES = 24 * 1024 * 1024;
const MAX_FILE_BYTES = 1536 * 1024 * 1024; // 1.5 GB
const CHUNK_UPLOAD_BYTES = 8 * 1024 * 1024;
const DIRECT_UPLOAD_THRESHOLD = 6 * 1024 * 1024;
const JOB_STORAGE_KEY = "nearfa_translate_jobs_v1";
const HISTORY_STORAGE_KEY = "nearfa_translate_history_v1";
const MAX_HISTORY_ITEMS = 15;
const RTL_LANGS = new Set(["ar", "fa", "ur", "ps"]);

const ACCEPTED_FILE_TYPES = [
  "image/*",
  "application/pdf",
  "video/*",
  "audio/*",
  ".txt",
  ".srt",
  ".vtt",
  ".md",
  ".csv",
  ".json",
  ".html",
  ".htm",
  ".xml",
  ".docx",
].join(",");

const TEXT_LIKE_EXTS = new Set([
  ".txt",
  ".md",
  ".srt",
  ".vtt",
  ".csv",
  ".json",
  ".html",
  ".htm",
  ".xml",
]);

function getFileExt(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}

function isActiveJobStatus(status: TranslateJobStatus): boolean {
  return (
    status === "uploading" ||
    status === "queued" ||
    status === "extracting" ||
    status === "translating"
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatDurationMs(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) return `${hours}س ${String(mins).padStart(2, "0")}د`;
  if (mins > 0) return `${mins}د ${String(secs).padStart(2, "0")}ث`;
  return `${secs} ث`;
}

function formatRelativeTime(ts: number): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return "الآن";
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `منذ ${diffHr} س`;
  const diffDay = Math.floor(diffHr / 24);
  return `منذ ${diffDay} ي`;
}

function getFileCategory(file: File): "image" | "video" | "audio" | "document" {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (mime.startsWith("image/") || /\.(png|jpe?g|webp|gif|heic|heif|bmp)$/.test(name)) {
    return "image";
  }
  if (mime.startsWith("video/") || /\.(mp4|mov|webm|mkv|avi|m4v|mpeg|mpg|3gp)$/.test(name)) {
    return "video";
  }
  if (mime.startsWith("audio/") || /\.(mp3|wav|m4a|aac|ogg|opus|flac)$/.test(name)) {
    return "audio";
  }
  return "document";
}

function detectUrlKind(rawUrl: string): { label: string; detail: string } | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname.toLowerCase();
  if (host.includes("youtube.com") || host.includes("youtu.be")) {
    return { label: "رابط يوتيوب", detail: "سيتم سحب النص/الترجمة الفورية وترجمتها بسرعة عالية" };
  }
  if (host.includes("tiktok.com")) {
    return { label: "رابط تيك توك", detail: "سيتم استخراج محتوى الفيديو وترجمته" };
  }
  if (host.includes("instagram.com") || host.includes("x.com") || host.includes("twitter.com")) {
    return { label: "رابط منصة اجتماعية", detail: "سيتم تحليل المقطع أو المنشور وترجمته" };
  }
  if (pathname.endsWith(".pdf")) {
    return { label: "رابط PDF مباشر", detail: "سيتم تحميل المستند وترجمة صفحاته تلقائياً" };
  }
  if (host.includes("wikipedia.org")) {
    return { label: "مقال ويكيبيديا", detail: "استخراج ذكي لفقرات المقال وترجمتها بدون استهلاك رصيد" };
  }
  return { label: "صفحة ويب أو مقال", detail: "سيتم تنظيف الصفحة واستخراج النص الأساسي وترجمته بدقة" };
}

interface StoredJobEntry {
  id: string;
  token?: string;
}

function loadStoredJobEntries(): StoredJobEntry[] {
  try {
    const raw = localStorage.getItem(JOB_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: StoredJobEntry[] = [];
    for (const item of parsed) {
      if (typeof item === "string" && item.trim()) {
        out.push({ id: item.trim() });
      } else if (
        item &&
        typeof item === "object" &&
        typeof (item as { id?: unknown }).id === "string" &&
        (item as { id: string }).id.trim()
      ) {
        const entry = item as { id: string; token?: unknown };
        out.push({
          id: entry.id.trim(),
          ...(typeof entry.token === "string" && entry.token.trim()
            ? { token: entry.token.trim() }
            : {}),
        });
      }
      if (out.length >= 6) break;
    }
    return out;
  } catch {
    return [];
  }
}

function saveStoredJobEntries(entries: StoredJobEntry[]) {
  try {
    const seen = new Set<string>();
    const deduped: StoredJobEntry[] = [];
    for (const entry of entries) {
      const id = entry.id.trim();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      deduped.push({
        id,
        ...(entry.token ? { token: entry.token } : {}),
      });
      if (deduped.length >= 6) break;
    }
    if (deduped.length === 0) localStorage.removeItem(JOB_STORAGE_KEY);
    else localStorage.setItem(JOB_STORAGE_KEY, JSON.stringify(deduped));
  } catch {
    // ignore
  }
}

function loadHistory(): TranslateHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is TranslateHistoryItem => Boolean(item?.id && item?.result?.translatedText))
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

function saveHistory(items: TranslateHistoryItem[]) {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // Trim older items if storage is tight
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, 6)));
    } catch {
      // ignore
    }
  }
}

function compactResultForHistory(res: TranslationResult): TranslationResult {
  const MAX_STORED_CHARS = 30_000;
  const trimmedText =
    res.translatedText.length > MAX_STORED_CHARS
      ? `${res.translatedText.slice(0, MAX_STORED_CHARS)}…`
      : res.translatedText;
  const trimmedSegments = res.segments.slice(0, 60).map((seg) => ({
    label: seg.label,
    source: seg.source.length > 1500 ? `${seg.source.slice(0, 1500)}…` : seg.source,
    translation:
      seg.translation.length > 1500 ? `${seg.translation.slice(0, 1500)}…` : seg.translation,
  }));
  return {
    ...res,
    translatedText: trimmedText,
    segments: trimmedSegments,
  };
}

function parseTimestampToSeconds(raw: string): number | null {
  const m = raw.match(/(?:(\d{1,2}):)?(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const hrs = m[1] ? Number(m[1]) : 0;
  const mins = Number(m[2]);
  const secs = Number(m[3]);
  if (!Number.isFinite(hrs) || !Number.isFinite(mins) || !Number.isFinite(secs)) return null;
  return hrs * 3600 + mins * 60 + secs;
}

function formatSrtTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},000`;
}

function hasTimestampedSegments(segments: TranslationSegment[]): boolean {
  if (segments.length === 0) return false;
  let timed = 0;
  for (const s of segments) {
    if (parseTimestampToSeconds(s.label) !== null) timed += 1;
  }
  return timed >= Math.max(1, Math.floor(segments.length * 0.5));
}

function buildSrtContent(segments: TranslationSegment[]): string {
  const blocks: string[] = [];
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const parts = seg.label.split(/[–—-]/).map((p) => p.trim());
    const startSec = parseTimestampToSeconds(parts[0] ?? "") ?? i * 5;
    const explicitEnd = parts[1] ? parseTimestampToSeconds(parts[1]) : null;
    const nextStart =
      i + 1 < segments.length
        ? parseTimestampToSeconds((segments[i + 1].label.split(/[–—-]/)[0] ?? "").trim())
        : null;
    const endSec =
      explicitEnd && explicitEnd > startSec
        ? explicitEnd
        : nextStart && nextStart > startSec
          ? nextStart
          : startSec + 4;
    blocks.push(
      `${i + 1}\n${formatSrtTime(startSec)} --> ${formatSrtTime(endSec)}\n${seg.translation.trim()}`,
    );
  }
  return blocks.join("\n\n");
}

function getStatusLabel(status: TranslateJobStatus): string {
  switch (status) {
    case "uploading":
      return "رفع الملف";
    case "queued":
      return "في قائمة الانتظار";
    case "extracting":
      return "استخراج المحتوى";
    case "translating":
      return "جارِ الترجمة";
    case "completed":
      return "مكتمل";
    case "failed":
      return "تعذرت الترجمة";
    case "cancelled":
      return "ملغى";
  }
}

export function TranslatePage() {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  if (!isDev) {
    return (
      <main className="mx-auto flex min-h-[82vh] max-w-md flex-col items-center justify-center px-5 py-10 text-center">
        <div className="surface w-full rounded-3xl border border-border/80 p-7 shadow-sm">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-muted text-muted-foreground">
            <Lock className="size-7" />
          </div>
          <span className="mt-4 inline-block rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
            قريباً
          </span>
          <h1 className="mt-3 text-xl font-bold text-foreground">المترجم الشامل</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            هذا القسم قيد التطوير والتحسين وسيتوفر قريباً.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition active:scale-[0.98]"
          >
            <ArrowRight className="size-4" />
            <span>العودة إلى الرئيسية</span>
          </Link>
        </div>
      </main>
    );
  }
  return <TranslatePageInner />;
}

function TranslatePageInner() {
  const speech = useSpeechPlayback();

  const [mode, setMode] = useState<"file" | "text" | "url" | "speech">("file");
  const [sourceLang, setSourceLang] = useState<string>("auto");
  const [targetLang, setTargetLang] = useState<string>("ar");

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Document inspection + page range selection
  const [docInfo, setDocInfo] = useState<DocumentInspectionResult | null>(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [manualRangeMode, setManualRangeMode] = useState(false);
  const [pageStartInput, setPageStartInput] = useState<string>("1");
  const [pageEndInput, setPageEndInput] = useState<string>("30");

  const [inputText, setInputText] = useState("");
  const [inputUrl, setInputUrl] = useState("");
  const [speechTranscript, setSpeechTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<TranslateJobSnapshot[]>([]);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [isStartingJob, setIsStartingJob] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploadLabel, setUploadLabel] = useState("");
  const [nowTick, setNowTick] = useState(() => Date.now());

  // Result viewing & local history
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [viewMode, setViewMode] = useState<"clean" | "bilingual">("clean");
  const [resultQuery, setResultQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState<"clean" | "bilingual" | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyItems, setHistoryItems] = useState<TranslateHistoryItem[]>(() => loadHistory());

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<unknown>(null);
  const streamsRef = useRef<Map<string, { close: () => void }>>(new Map());
  const notifiedCompletedRef = useRef<Set<string>>(new Set());
  const uploadAbortRef = useRef<AbortController | null>(null);
  const inspectAbortRef = useRef<AbortController | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const resultSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    activeJobIdRef.current = activeJobId;
  }, [activeJobId]);

  const langOptions = useMemo(() => {
    const base = LANGUAGES.map((l) => ({
      code: l.code,
      name: l.name,
      nativeName: l.native,
    }));
    const hasAr = base.some((l) => l.code === "ar");
    if (!hasAr) {
      return [{ code: "ar", name: "العربية", nativeName: "العربية" }, ...base];
    }
    return base;
  }, []);

  const getLangName = useCallback(
    (code: string) => {
      if (code === "auto") return "كشف تلقائي";
      return langOptions.find((l) => l.code === code)?.name ?? code;
    },
    [langOptions],
  );

  // Clean up preview URL & active streams on unmount
  useEffect(() => {
    return () => {
      if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
      stopAllSpeech();
      inspectAbortRef.current?.abort();
      for (const es of streamsRef.current.values()) es.close();
      streamsRef.current.clear();
    };
  }, [filePreviewUrl]);

  const pushToHistory = useCallback(
    (
      res: TranslationResult,
      meta: { mode: "file" | "url" | "text" | "speech"; sourceLang: string; targetLang: string },
    ) => {
      const entry: TranslateHistoryItem = {
        id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
        mode: meta.mode,
        sourceLang: meta.sourceLang,
        targetLang: meta.targetLang,
        result: compactResultForHistory(res),
      };
      setHistoryItems((prev) => {
        const deduped = prev.filter(
          (item) =>
            !(
              item.result.title === entry.result.title &&
              item.result.translatedText.slice(0, 120) === entry.result.translatedText.slice(0, 120)
            ),
        );
        const next = [entry, ...deduped].slice(0, MAX_HISTORY_ITEMS);
        saveHistory(next);
        return next;
      });
    },
    [],
  );

  const upsertJob = useCallback(
    (snap: TranslateJobSnapshot) => {
      setJobs((prev) => {
        const idx = prev.findIndex((j) => j.id === snap.id);
        let next: TranslateJobSnapshot[];
        if (idx >= 0) {
          next = [...prev];
          next[idx] = {
            ...next[idx],
            ...snap,
            result: snap.result ?? next[idx].result,
            jobToken: snap.jobToken ?? next[idx].jobToken,
          };
        } else {
          next = [snap, ...prev].slice(0, 6);
        }
        const storedEntries = loadStoredJobEntries();
        const tokenById = new Map<string, string>();
        for (const e of storedEntries) {
          if (e.token) tokenById.set(e.id, e.token);
        }
        for (const j of next) {
          if (j.jobToken) tokenById.set(j.id, j.jobToken);
        }
        saveStoredJobEntries(next.map((j) => ({ id: j.id, token: tokenById.get(j.id) })));
        return next;
      });

      if (snap.status === "completed" && snap.result) {
        if (!notifiedCompletedRef.current.has(snap.id)) {
          notifiedCompletedRef.current.add(snap.id);
          pushToHistory(snap.result, {
            mode: snap.mode,
            sourceLang: snap.sourceLang,
            targetLang: snap.targetLang,
          });
          toast.success(
            snap.fileName
              ? `اكتملت ترجمة "${snap.fileName}"`
              : "اكتملت الترجمة بنجاح",
          );
        }
        if (!activeJobIdRef.current || activeJobIdRef.current === snap.id) {
          setResult(snap.result);
          setResultQuery("");
          setViewMode(snap.result.segments.length > 1 ? "bilingual" : "clean");
          setError(null);
        }
      } else if (snap.status === "failed" && snap.error) {
        if (activeJobIdRef.current === snap.id) {
          setError(snap.error);
        }
      }
    },
    [pushToHistory],
  );

  const getJobAuthHeaders = useCallback(async (jobId: string, overrideToken?: string) => {
    const callerHeaders = await getVerifiedCallerAuthHeaders().catch(() => ({}));
    const token =
      overrideToken ??
      loadStoredJobEntries().find((e) => e.id === jobId)?.token;
    return {
      ...callerHeaders,
      ...(token ? { "x-job-token": token } : {}),
    } as Record<string, string>;
  }, []);

  const attachJobStream = useCallback(
    (jobId: string, explicitToken?: string) => {
      if (streamsRef.current.has(jobId)) return;
      const token =
        explicitToken ??
        loadStoredJobEntries().find((e) => e.id === jobId)?.token;
      const controller = new AbortController();
      let closed = false;
      const handle = {
        close: () => {
          closed = true;
          controller.abort();
        },
      };
      streamsRef.current.set(jobId, handle);

      const fallbackPoll = () => {
        if (closed) return;
        streamsRef.current.delete(jobId);
        void getJobAuthHeaders(jobId, token)
          .then((headers) =>
            fetch(`/api/translate-media/jobs/${encodeURIComponent(jobId)}`, { headers }),
          )
          .then((r) => (r.ok ? r.json() : null))
          .then((snap: TranslateJobSnapshot | null) => {
            if (!snap || closed) return;
            upsertJob(snap);
            if (isActiveJobStatus(snap.status)) {
              window.setTimeout(() => attachJobStream(jobId, token), 2000);
            }
          })
          .catch(() => {});
      };

      void (async () => {
        try {
          const headers = await getJobAuthHeaders(jobId, token);
          const res = await fetch(`/api/translate-media/jobs/${encodeURIComponent(jobId)}/stream`, {
            headers: {
              ...headers,
              Accept: "text/event-stream",
            },
            signal: controller.signal,
            cache: "no-store",
          });
          if (!res.ok || !res.body) {
            fallbackPoll();
            return;
          }

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (!closed) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const frames = buffer.split("\n\n");
            buffer = frames.pop() ?? "";
            for (const frame of frames) {
              const dataLine = frame
                .split("\n")
                .find((line) => line.startsWith("data:"));
              if (!dataLine) continue;
              const rawJson = dataLine.slice(5).trim();
              if (!rawJson) continue;
              try {
                const snap = JSON.parse(rawJson) as TranslateJobSnapshot;
                upsertJob(snap);
                if (!isActiveJobStatus(snap.status)) {
                  handle.close();
                  streamsRef.current.delete(jobId);
                  return;
                }
              } catch {
                // ignore malformed SSE payload
              }
            }
          }

          if (!closed) {
            streamsRef.current.delete(jobId);
          }
        } catch (err) {
          if (closed || (err instanceof DOMException && err.name === "AbortError")) {
            streamsRef.current.delete(jobId);
            return;
          }
          fallbackPoll();
        }
      })();
    },
    [getJobAuthHeaders, upsertJob],
  );

  // Restore any running/recent background jobs on mount
  useEffect(() => {
    const storedEntries = loadStoredJobEntries();
    if (storedEntries.length === 0) return;

    let cancelled = false;
    void (async () => {
      try {
        const callerHeaders = await getVerifiedCallerAuthHeaders().catch(() => ({}));
        const tokensById: Record<string, string> = {};
        for (const e of storedEntries) {
          if (e.token) tokensById[e.id] = e.token;
        }
        const res = await fetch(
          `/api/translate-media/jobs?ids=${encodeURIComponent(storedEntries.map((e) => e.id).join(","))}`,
          {
            headers: {
              ...callerHeaders,
              ...(Object.keys(tokensById).length > 0
                ? { "x-job-tokens": JSON.stringify(tokensById) }
                : {}),
            },
          },
        );
        const data = (res.ok ? await res.json() : { jobs: [] }) as { jobs?: TranslateJobSnapshot[] };
        if (cancelled) return;
        const found = Array.isArray(data.jobs) ? data.jobs : [];
        if (found.length === 0) {
          saveStoredJobEntries([]);
          return;
        }
        for (const job of found) {
          if (job.status === "completed") notifiedCompletedRef.current.add(job.id);
        }
        setJobs(found);
        saveStoredJobEntries(found.map((j) => ({ id: j.id, token: tokensById[j.id] })));
        const running = found.find((j) => isActiveJobStatus(j.status));
        const latest = running ?? found[0];
        if (latest) {
          setActiveJobId(latest.id);
          if (latest.status === "completed" && latest.result) {
            setResult(latest.result);
            setViewMode(latest.result.segments.length > 1 ? "bilingual" : "clean");
          }
        }
        for (const job of found) {
          if (isActiveJobStatus(job.status)) attachJobStream(job.id, tokensById[job.id]);
        }
      } catch {
        // ignore transient mount restore failure
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [attachJobStream]);

  const activeJob = useMemo(
    () => jobs.find((j) => j.id === activeJobId) ?? null,
    [jobs, activeJobId],
  );

  const hasActiveJobs = useMemo(
    () => jobs.some((j) => isActiveJobStatus(j.status)),
    [jobs],
  );

  useEffect(() => {
    if (!hasActiveJobs && !isStartingJob) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasActiveJobs, isStartingJob]);

  // Inspect selected document (client-side for plain text/subtitles, server-side for PDF & DOCX)
  const inspectFile = useCallback(async (file: File) => {
    inspectAbortRef.current?.abort();
    const controller = new AbortController();
    inspectAbortRef.current = controller;

    setDocInfo(null);
    setManualRangeMode(false);
    setPageStartInput("1");
    setPageEndInput(String(FREE_MAX_PAGES));

    const category = getFileCategory(file);
    if (category !== "document") {
      return;
    }

    const ext = getFileExt(file.name);
    // Fast client-side inspection for plain text / markdown / subtitle files
    if (TEXT_LIKE_EXTS.has(ext) && file.size <= 10 * 1024 * 1024) {
      setIsInspecting(true);
      try {
        const text = await file.text();
        if (controller.signal.aborted) return;
        const normalized = text.replace(/\r\n/g, "\n").trim();
        const estimatedPages = Math.max(1, Math.ceil(normalized.length / LOGICAL_PAGE_CHARS));
        const info: DocumentInspectionResult = {
          fileName: file.name,
          fileType: "text",
          totalPages: estimatedPages,
          maxFreePages: FREE_MAX_PAGES,
          supportsPageRange: estimatedPages > 1,
          previewSnippet: normalized.slice(0, 140),
        };
        setDocInfo(info);
        setPageStartInput("1");
        setPageEndInput(String(Math.min(estimatedPages, FREE_MAX_PAGES)));
      } catch {
        // fallback gracefully
      } finally {
        if (!controller.signal.aborted) setIsInspecting(false);
      }
      return;
    }

    // Large PDFs/DOCX (>24MB) skip double-upload inspection and expose direct manual page-range controls
    if (file.size > INSPECT_UPLOAD_LIMIT_BYTES) {
      if (ext === ".pdf" || ext === ".docx") {
        setManualRangeMode(true);
        setPageStartInput("1");
        setPageEndInput(String(FREE_MAX_PAGES));
      }
      return;
    }

    // Fast binary inspection for PDF & DOCX via /api/translate-media/inspect
    if (ext === ".pdf" || ext === ".docx" || file.type === "application/pdf") {
      setIsInspecting(true);
      try {
        const res = await fetch("/api/translate-media/inspect", {
          method: "POST",
          headers: {
            "Content-Type": "application/octet-stream",
            "x-file-name": encodeURIComponent(file.name),
            "x-mime-type": file.type || "application/octet-stream",
          },
          body: file,
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as DocumentInspectionResult;
        if (controller.signal.aborted) return;
        setDocInfo(data);
        setPageStartInput("1");
        setPageEndInput(String(Math.min(Math.max(1, data.totalPages), data.maxFreePages || FREE_MAX_PAGES)));
      } catch {
        // If inspect fails, still allow manual range for PDFs/DOCX
        if (!controller.signal.aborted && (ext === ".pdf" || ext === ".docx")) {
          setManualRangeMode(true);
        }
      } finally {
        if (!controller.signal.aborted) setIsInspecting(false);
      }
    }
  }, []);

  const handleSelectFile = useCallback(
    (file: File | null) => {
      setError(null);
      if (filePreviewUrl) {
        URL.revokeObjectURL(filePreviewUrl);
        setFilePreviewUrl(null);
      }
      if (!file) {
        setSelectedFile(null);
        setDocInfo(null);
        setManualRangeMode(false);
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError("حجم الملف أكبر من 1.5 جيجابايت.");
        return;
      }
      setSelectedFile(file);
      if (getFileCategory(file) === "image") {
        setFilePreviewUrl(URL.createObjectURL(file));
      }
      void inspectFile(file);
    },
    [filePreviewUrl, inspectFile],
  );

  // Computed page range validation
  const showPageRangeControls = Boolean(
    selectedFile &&
      getFileCategory(selectedFile) === "document" &&
      ((docInfo && docInfo.supportsPageRange && docInfo.totalPages > 1) || manualRangeMode),
  );

  const pageRangeState = useMemo(() => {
    const maxFree = docInfo?.maxFreePages ?? FREE_MAX_PAGES;
    const total = docInfo?.totalPages ?? null;
    const rawStart = Number.parseInt(pageStartInput, 10);
    const rawEnd = Number.parseInt(pageEndInput, 10);
    const startValid = Number.isFinite(rawStart) && rawStart >= 1;
    const endValid = Number.isFinite(rawEnd) && rawEnd >= 1;
    const start = startValid ? rawStart : 1;
    const end = endValid ? rawEnd : total ? Math.min(total, maxFree) : maxFree;

    const clampedTotal = total !== null ? Math.max(1, total) : null;
    const outOfBounds = clampedTotal !== null && (start > clampedTotal || end > clampedTotal);
    const inverted = end < start;
    const count = inverted ? 0 : end - start + 1;
    const exceedsFreeLimit = count > maxFree;

    return {
      start,
      end,
      total: clampedTotal,
      maxFree,
      count,
      inverted,
      outOfBounds,
      exceedsFreeLimit,
      isValid: !inverted && !outOfBounds && !exceedsFreeLimit && count >= 1,
    };
  }, [docInfo, pageStartInput, pageEndInput]);

  const applyPresetRange = useCallback((start: number, end: number) => {
    setPageStartInput(String(Math.max(1, start)));
    setPageEndInput(String(Math.max(1, end)));
    setError(null);
  }, []);

  const rangePresets = useMemo(() => {
    const maxFree = docInfo?.maxFreePages ?? FREE_MAX_PAGES;
    const total = docInfo?.totalPages ?? null;
    const presets: Array<{ label: string; start: number; end: number }> = [];

    if (total !== null) {
      if (total <= maxFree) {
        presets.push({ label: `الكل (1–${total})`, start: 1, end: total });
      }
      if (total > 5) {
        presets.push({ label: "أول 5", start: 1, end: 5 });
        presets.push({ label: "آخر 5", start: Math.max(1, total - 4), end: total });
      }
      if (total > 10) {
        presets.push({ label: "أول 10", start: 1, end: 10 });
        presets.push({ label: "آخر 10", start: Math.max(1, total - 9), end: total });
      }
      if (total > maxFree) {
        presets.push({ label: `أول ${maxFree}`, start: 1, end: maxFree });
        presets.push({
          label: `آخر ${maxFree}`,
          start: Math.max(1, total - maxFree + 1),
          end: total,
        });
      }
    } else if (manualRangeMode) {
      presets.push({ label: "أول 5", start: 1, end: 5 });
      presets.push({ label: "أول 10", start: 1, end: 10 });
      presets.push({ label: "أول 20", start: 1, end: 20 });
      presets.push({ label: `أول ${maxFree}`, start: 1, end: maxFree });
    }
    return presets;
  }, [docInfo, manualRangeMode]);

  const handleSwapLanguages = () => {
    if (sourceLang === "auto") {
      const nextSource = targetLang;
      const nextTarget = targetLang === "ar" ? "en" : "ar";
      setSourceLang(nextSource);
      setTargetLang(nextTarget);
      return;
    }
    const prevSource = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(prevSource);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleSelectFile(file);
  };

  const toggleListening = () => {
    if (isListening) {
      const rec = recognitionRef.current as { stop?: () => void } | null;
      rec?.stop?.();
      setIsListening(false);
      return;
    }

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      toast.error("التسجيل الصوتي المباشر غير مدعوم في هذا المتصفح. يمكنك رفع ملف صوتي بدلاً من ذلك.");
      return;
    }

    const rec = new SpeechRec() as {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };

    const langMap: Record<string, string> = {
      auto: "en-US",
      ar: "ar-SA",
      en: "en-US",
      "en-gb": "en-GB",
      fr: "fr-FR",
      es: "es-ES",
      de: "de-DE",
      tr: "tr-TR",
      fa: "fa-IR",
      ja: "ja-JP",
      zh: "zh-CN",
      ko: "ko-KR",
      ru: "ru-RU",
      it: "it-IT",
      pt: "pt-BR",
      hi: "hi-IN",
    };

    rec.lang = langMap[sourceLang] || "en-US";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event) => {
      let full = "";
      for (let i = 0; i < event.results.length; i += 1) {
        full += event.results[i][0].transcript + " ";
      }
      setSpeechTranscript(full.trim());
    };

    rec.onerror = () => {
      setIsListening(false);
      toast.error("تعذّر التقاط الصوت. تأكد من منح صلاحية الميكروفون.");
    };

    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
    setSpeechTranscript("");
    setIsListening(true);
    rec.start();
  };

  const handleTranslate = async () => {
    setError(null);

    if (mode === "file") {
      if (!selectedFile) {
        setError("اختر ملفاً أولاً للترجمة.");
        return;
      }
      if (showPageRangeControls && !pageRangeState.isValid) {
        if (pageRangeState.exceedsFreeLimit) {
          setError(`الحد المجاني هو ${pageRangeState.maxFree} صفحة لكل ترجمة. قلّل النطاق للمتابعة.`);
        } else if (pageRangeState.inverted) {
          setError("صفحة البداية يجب أن تكون أصغر من أو تساوي صفحة النهاية.");
        } else {
          setError("تأكد من أن نطاق الصفحات ضمن عدد صفحات المستند.");
        }
        return;
      }
    } else if (mode === "text") {
      if (!inputText.trim()) {
        setError("أدخل النص الذي تريد ترجمته.");
        return;
      }
    } else if (mode === "speech") {
      if (!speechTranscript.trim()) {
        setError("سجّل صوتك أو اكتب الكلام أولاً قبل الترجمة.");
        return;
      }
    } else if (mode === "url") {
      if (!inputUrl.trim()) {
        setError("أدخل رابط الصفحة أو الفيديو أو الملف أولاً.");
        return;
      }
    }

    const abortController = new AbortController();
    uploadAbortRef.current = abortController;
    setIsStartingJob(true);
    setUploadPercent(0);
    setUploadLabel("");

    const pageStart = showPageRangeControls ? pageRangeState.start : undefined;
    const pageEnd = showPageRangeControls ? pageRangeState.end : undefined;

    try {
      const callerHeaders = await getVerifiedCallerAuthHeaders().catch(() => ({}));
      if (mode === "file" && selectedFile) {
        if (selectedFile.size <= DIRECT_UPLOAD_THRESHOLD) {
          setUploadPercent(45);
          setUploadLabel("جارِ إرسال الملف للمعالجة...");
          const headers: Record<string, string> = {
            ...callerHeaders,
            "Content-Type": "application/octet-stream",
            "x-file-name": encodeURIComponent(selectedFile.name),
            "x-mime-type": selectedFile.type || "application/octet-stream",
            "x-source-lang": sourceLang,
            "x-target-lang": targetLang,
          };
          if (pageStart && pageEnd) {
            headers["x-page-start"] = String(pageStart);
            headers["x-page-end"] = String(pageEnd);
          }

          const res = await fetch("/api/translate-media/jobs", {
            method: "POST",
            headers,
            body: selectedFile,
            signal: abortController.signal,
          });
          if (!res.ok) {
            const payload = (await res.json().catch(() => ({}))) as { error?: string };
            throw new Error(payload.error || "تعذّر بدء ترجمة الملف.");
          }
          const snap = (await res.json()) as TranslateJobSnapshot;
          setActiveJobId(snap.id);
          upsertJob(snap);
          attachJobStream(snap.id, snap.jobToken);
        } else {
          // Chunked upload for large files (up to 1.5 GB)
          const totalChunks = Math.max(1, Math.ceil(selectedFile.size / CHUNK_UPLOAD_BYTES));
          setUploadPercent(3);
          setUploadLabel(`جارِ تهيئة الرفع (${formatBytes(selectedFile.size)})...`);

          const initRes = await fetch("/api/translate-media/jobs/init", {
            method: "POST",
            headers: { ...callerHeaders, "Content-Type": "application/json" },
            body: JSON.stringify({
              fileName: selectedFile.name,
              mimeType: selectedFile.type || "application/octet-stream",
              fileSizeBytes: selectedFile.size,
              totalChunks,
              sourceLang,
              targetLang,
              pageStart,
              pageEnd,
            }),
            signal: abortController.signal,
          });

          if (!initRes.ok) {
            const payload = (await initRes.json().catch(() => ({}))) as { error?: string };
            throw new Error(payload.error || "تعذّر تهيئة رفع الملف.");
          }

          const initSnap = (await initRes.json()) as TranslateJobSnapshot;
          setActiveJobId(initSnap.id);
          upsertJob(initSnap);

          let uploadedBytes = 0;
          for (let i = 0; i < totalChunks; i += 1) {
            if (abortController.signal.aborted) {
              throw new DOMException("Aborted", "AbortError");
            }
            const start = i * CHUNK_UPLOAD_BYTES;
            const end = Math.min(selectedFile.size, start + CHUNK_UPLOAD_BYTES);
            const slice = selectedFile.slice(start, end);

            let chunkOk = false;
            let lastErr = "تعذّر رفع جزء من الملف.";
            for (let attempt = 1; attempt <= 3; attempt += 1) {
              try {
                const chunkRes = await fetch(
                  `/api/translate-media/jobs/${encodeURIComponent(initSnap.id)}/chunk`,
                  {
                    method: "POST",
                    headers: {
                      ...callerHeaders,
                      ...(initSnap.jobToken ? { "x-job-token": initSnap.jobToken } : {}),
                      "Content-Type": "application/octet-stream",
                      "x-chunk-index": String(i),
                    },
                    body: slice,
                    signal: abortController.signal,
                  },
                );
                if (!chunkRes.ok) {
                  const errPayload = (await chunkRes.json().catch(() => ({}))) as { error?: string };
                  lastErr = errPayload.error || `خطأ في رفع الجزء ${i + 1}`;
                  continue;
                }
                const chunkSnap = (await chunkRes.json()) as TranslateJobSnapshot;
                upsertJob(chunkSnap);
                chunkOk = true;
                break;
              } catch (err) {
                if ((err as { name?: string })?.name === "AbortError") throw err;
                lastErr = err instanceof Error ? err.message : lastErr;
                await new Promise((r) => setTimeout(r, 700 * attempt));
              }
            }

            if (!chunkOk) throw new Error(lastErr);

            uploadedBytes += end - start;
            const pct = Math.min(100, Math.round((uploadedBytes / selectedFile.size) * 100));
            setUploadPercent(pct);
            setUploadLabel(
              `جارِ الرفع ${pct}% (${formatBytes(uploadedBytes)} / ${formatBytes(selectedFile.size)})`,
            );
          }

          const startRes = await fetch(
            `/api/translate-media/jobs/${encodeURIComponent(initSnap.id)}/start`,
            {
              method: "POST",
              headers: {
                ...callerHeaders,
                ...(initSnap.jobToken ? { "x-job-token": initSnap.jobToken } : {}),
              },
              signal: abortController.signal,
            },
          );
          if (!startRes.ok) {
            const payload = (await startRes.json().catch(() => ({}))) as { error?: string };
            throw new Error(payload.error || "تعذّر تشغيل الترجمة بعد الرفع.");
          }
          const startedSnap = (await startRes.json()) as TranslateJobSnapshot;
          upsertJob(startedSnap);
          attachJobStream(startedSnap.id, initSnap.jobToken);
        }
      } else if (mode === "url") {
        setUploadPercent(40);
        setUploadLabel("جارِ فتح الرابط وتحليل المحتوى...");
        const res = await fetch("/api/translate-media/jobs", {
          method: "POST",
          headers: { ...callerHeaders, "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "url",
            url: inputUrl.trim(),
            sourceLang,
            targetLang,
          }),
          signal: abortController.signal,
        });
        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(payload.error || "تعذّر بدء ترجمة الرابط.");
        }
        const snap = (await res.json()) as TranslateJobSnapshot;
        setActiveJobId(snap.id);
        upsertJob(snap);
        attachJobStream(snap.id, snap.jobToken);
      } else {
        const textToSend = mode === "speech" ? speechTranscript.trim() : inputText.trim();
        setUploadPercent(50);
        setUploadLabel("جارِ الترجمة الفورية...");
        const res = await fetch("/api/translate-media/jobs", {
          method: "POST",
          headers: { ...callerHeaders, "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "text",
            text: textToSend,
            sourceLang,
            targetLang,
          }),
          signal: abortController.signal,
        });
        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(payload.error || "تعذّر بدء ترجمة النص.");
        }
        const snap = (await res.json()) as TranslateJobSnapshot;
        setActiveJobId(snap.id);
        upsertJob(snap);
        attachJobStream(snap.id, snap.jobToken);
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") {
        toast.info("تم إلغاء العملية");
      } else {
        const msg = err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء الترجمة.";
        setError(msg);
      }
    } finally {
      setIsStartingJob(false);
      setUploadPercent(0);
      setUploadLabel("");
      uploadAbortRef.current = null;
    }
  };

  const handleCancelJob = async (jobId?: string) => {
    uploadAbortRef.current?.abort();
    const targetId = jobId ?? activeJob?.id;
    if (!targetId) return;
    try {
      const headers = await getJobAuthHeaders(targetId, activeJob?.id === targetId ? activeJob.jobToken : undefined);
      const res = await fetch(`/api/translate-media/jobs/${encodeURIComponent(targetId)}/cancel`, {
        method: "POST",
        headers,
      });
      if (res.ok) {
        const snap = (await res.json()) as TranslateJobSnapshot;
        upsertJob(snap);
      }
      const es = streamsRef.current.get(targetId);
      if (es) {
        es.close();
        streamsRef.current.delete(targetId);
      }
      toast.info("تم إيقاف المهمة");
    } catch {
      // ignore
    }
  };

  const handleCopyText = async (text: string, id = "all") => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success("تم النسخ");
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    } catch {
      toast.error("تعذّر النسخ إلى الحافظة");
    }
  };

  const handleSpeakText = (text: string, langCode = targetLang, key = "translate-full") => {
    if (!text.trim()) return;
    if (speech.isPlaying && speech.activeKey === key) {
      stopAllSpeech();
      return;
    }
    const ttsLang = langCode === "auto" ? "en" : langCode;
    void playAudio(text.slice(0, 1500), { lang: ttsLang, rate: 1, key });
  };

  const triggerDownload = (content: string, filename: string, mime = "text/plain;charset=utf-8") => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success("تم تنزيل الملف");
  };

  const handleDownloadPdf = async (layout: "clean" | "bilingual") => {
    if (!result || isExportingPdf) return;
    setIsExportingPdf(layout);
    try {
      const pdfBytes = await generateProfessionalTranslationPdf({
        title: result.title || "مستند مترجم",
        detectedLanguage: result.detectedLanguage,
        targetLanguageName: getLangName(targetLang),
        targetIsRtl,
        translatedText: result.translatedText,
        segments: result.segments,
        pageMeta: result.pageMeta,
        layout,
      });
      const safeTitle = (result.title || "translation")
        .replace(/[^\w\u0600-\u06FF-]+/g, "_")
        .slice(0, 48);
      const suffix = layout === "bilingual" ? "_bilingual.pdf" : ".pdf";
      const blob = new Blob([pdfBytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${safeTitle}${suffix}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(
        layout === "bilingual"
          ? "تم تحميل ملف PDF المزدوج بتنسيق احترافي"
          : "تم تحميل ملف PDF بتنسيق احترافي",
      );
    } catch {
      toast.error("تعذّر إنشاء ملف PDF — حاول مرة أخرى");
    } finally {
      setIsExportingPdf(null);
    }
  };

  const handleDownloadTxt = () => {
    if (!result) return;
    const safeTitle = (result.title || "translation").replace(/[^\w\u0600-\u06FF-]+/g, "_").slice(0, 48);
    triggerDownload(result.translatedText, `${safeTitle}.txt`);
  };

  const handleDownloadSrt = () => {
    if (!result) return;
    const safeTitle = (result.title || "subtitles").replace(/[^\w\u0600-\u06FF-]+/g, "_").slice(0, 48);
    triggerDownload(buildSrtContent(result.segments), `${safeTitle}.srt`, "application/x-subrip;charset=utf-8");
  };

  const handlePasteToField = async (target: "text" | "url") => {
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip.trim()) {
        toast.info("الحافظة فارغة");
        return;
      }
      if (target === "text") setInputText(clip);
      else setInputUrl(clip.trim());
    } catch {
      toast.error("تعذّر قراءة الحافظة — الصق يدوياً");
    }
  };

  const openHistoryEntry = (item: TranslateHistoryItem) => {
    setResult(item.result);
    setResultQuery("");
    setViewMode(item.result.segments.length > 1 ? "bilingual" : "clean");
    setError(null);
    setHistoryOpen(false);
    window.setTimeout(() => {
      resultSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const deleteHistoryEntry = (id: string) => {
    setHistoryItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      return next;
    });
  };

  const clearHistory = () => {
    setHistoryItems([]);
    saveHistory([]);
    toast.success("تم مسح السجل");
  };

  const urlHint = useMemo(() => detectUrlKind(inputUrl), [inputUrl]);

  const fileCategory = selectedFile ? getFileCategory(selectedFile) : null;
  const activeIsRunning = Boolean(activeJob && isActiveJobStatus(activeJob.status));
  const liveElapsedMs = activeJob
    ? activeIsRunning
      ? Math.max(activeJob.elapsedMs, nowTick - (activeJob.startedAt ?? activeJob.createdAt))
      : activeJob.elapsedMs
    : 0;

  const targetIsRtl = RTL_LANGS.has(targetLang);
  const sourceIsRtl = RTL_LANGS.has(sourceLang);

  const filteredSegments = useMemo(() => {
    if (!result) return [];
    const q = resultQuery.trim().toLowerCase();
    if (!q) return result.segments;
    return result.segments.filter(
      (s) =>
        s.translation.toLowerCase().includes(q) ||
        s.source.toLowerCase().includes(q) ||
        s.label.toLowerCase().includes(q),
    );
  }, [result, resultQuery]);

  const canDownloadSrt = useMemo(
    () => Boolean(result && hasTimestampedSegments(result.segments)),
    [result],
  );

  const primaryCtaLabel = useMemo(() => {
    if (isStartingJob) return "جارِ الإرسال...";
    if (mode === "file") {
      if (showPageRangeControls && pageRangeState.isValid) {
        return pageRangeState.count === 1
          ? `ترجمة الصفحة ${pageRangeState.start}`
          : `ترجمة ${pageRangeState.count} صفحة (${pageRangeState.start}–${pageRangeState.end})`;
      }
      return "ترجمة الملف";
    }
    if (mode === "url") return "استخراج وترجمة الرابط";
    if (mode === "speech") return "ترجمة الكلام المسجّل";
    return "ترجمة النص";
  }, [isStartingJob, mode, showPageRangeControls, pageRangeState]);

  const textWordCount = useMemo(() => {
    const trimmed = inputText.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [inputText]);

  return (
    <div className="min-h-dvh bg-background text-foreground pb-24" dir="rtl">
      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              aria-label="العودة للرئيسية"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-card text-foreground transition hover:bg-secondary active:scale-95"
            >
              <ArrowRight className="h-4.5 w-4.5" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
                المترجم الشامل
              </h1>
              <p className="truncate text-xs text-muted-foreground">
                مستندات · روابط · نصوص · صوتيات وفيديو
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasActiveJobs && (
              <span className="hidden items-center gap-1.5 text-xs font-medium text-foreground sm:inline-flex">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                <span>{activeJob?.percent ?? 0}%</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              className={`inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl border px-3 text-xs font-medium transition active:scale-95 ${
                historyOpen
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/80 bg-card text-foreground hover:bg-secondary"
              }`}
            >
              <History className="h-4 w-4" />
              <span>السجل</span>
              {historyItems.length > 0 && (
                <span className="tabular-nums opacity-75">({historyItems.length})</span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-5 sm:px-6 sm:pt-7">
        {/* Collapsible Local Translation History */}
        {historyOpen && (
          <section className="mb-6 rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">سجل الترجمات الأخيرة</h2>
                <p className="text-xs text-muted-foreground">
                  محفوظ على جهازك لتفتح أي ترجمة سابقة فوراً بدون إعادة ترجمة
                </p>
              </div>
              <div className="flex items-center gap-2">
                {historyItems.length > 0 && (
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs text-muted-foreground transition hover:bg-secondary hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>مسح الكل</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="إغلاق السجل"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {historyItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                لا توجد ترجمات محفوظة بعد. ستظهر ترجماتك هنا تلقائياً عند اكتمالها.
              </p>
            ) : (
              <div className="divide-y divide-border/60">
                {historyItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                  >
                    <button
                      type="button"
                      onClick={() => openHistoryEntry(item)}
                      className="min-w-0 flex-1 text-right transition hover:opacity-80"
                    >
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.result.title || "ترجمة"}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {getLangName(item.sourceLang)} ← {getLangName(item.targetLang)}
                        {item.result.pageMeta
                          ? ` · صفحات ${item.result.pageMeta.startPage}–${item.result.pageMeta.endPage}`
                          : ""}
                        {" · "}
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHistoryEntry(item.id)}
                      aria-label="حذف من السجل"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-destructive"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Primary Studio Card: Languages + Mode Switch + Input Surface */}
        <section className="rounded-2xl border border-border bg-card overflow-hidden">
          {/* Language Bar */}
          <div className="flex flex-col gap-3 border-b border-border/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:flex sm:flex-1 sm:items-center sm:gap-2.5">
              <div className="min-w-0 sm:max-w-[220px] sm:flex-1">
                <label className="sr-only" htmlFor="translate-source-lang">
                  لغة المصدر
                </label>
                <select
                  id="translate-source-lang"
                  value={sourceLang}
                  onChange={(e) => setSourceLang(e.target.value)}
                  className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground outline-none transition focus:border-ring"
                >
                  <option value="auto">كشف تلقائي للغة</option>
                  {langOptions.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleSwapLanguages}
                aria-label="تبديل اللغتين"
                title="تبديل اللغتين"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground transition hover:bg-secondary hover:text-foreground active:scale-95"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>

              <div className="min-w-0 sm:max-w-[220px] sm:flex-1">
                <label className="sr-only" htmlFor="translate-target-lang">
                  اللغة المطلوبة
                </label>
                <select
                  id="translate-target-lang"
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground outline-none transition focus:border-ring"
                >
                  {langOptions.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4-Mode Segmented Control */}
            <div
              role="tablist"
              aria-label="نوع الترجمة"
              className="grid grid-cols-4 gap-1 rounded-xl bg-background/80 p-1 border border-border/60 sm:w-auto sm:min-w-[310px]"
            >
              {(
                [
                  { id: "file", label: "ملف", icon: FileText },
                  { id: "text", label: "نص", icon: Languages },
                  { id: "url", label: "رابط", icon: Link2 },
                  { id: "speech", label: "صوت", icon: Mic },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setMode(tab.id);
                      setError(null);
                    }}
                    className={`flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition sm:text-sm ${
                      active
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Input Workspace */}
          <div className="p-4 sm:p-6">
            {/* FILE MODE */}
            {mode === "file" && (
              <div className="space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_FILE_TYPES}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    handleSelectFile(f);
                    e.currentTarget.value = "";
                  }}
                />

                {!selectedFile ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-10 text-center transition sm:py-12 ${
                      isDragging
                        ? "border-primary bg-secondary/70"
                        : "border-border hover:border-foreground/35 hover:bg-secondary/35"
                    }`}
                  >
                    <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-foreground">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold text-foreground sm:text-base">
                      اختر ملفاً من جهازك أو اسحبه هنا
                    </p>
                    <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">
                      PDF · Word (.docx) · صور · فيديو · صوت · نصوص وترجمات (SRT/VTT)
                    </p>
                    <p className="mt-3 text-[11px] text-muted-foreground/80">
                      المجاني: حتى {FREE_MAX_PAGES} صفحة للمستند مع إمكانية اختيار أي نطاق صفحات · الوسائط حتى 1.5 GB
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Selected File Header */}
                    <div className="flex items-start justify-between gap-3 rounded-xl border border-border/80 bg-background/60 p-3.5 sm:p-4">
                      <div className="flex items-start gap-3 min-w-0">
                        {filePreviewUrl ? (
                          <img
                            src={filePreviewUrl}
                            alt={selectedFile.name}
                            className="h-12 w-12 shrink-0 rounded-xl object-cover border border-border"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground">
                            {fileCategory === "video" ? (
                              <Film className="h-5 w-5" />
                            ) : fileCategory === "audio" ? (
                              <FileAudio className="h-5 w-5" />
                            ) : fileCategory === "image" ? (
                              <FileImage className="h-5 w-5" />
                            ) : (
                              <FileText className="h-5 w-5" />
                            )}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {selectedFile.name}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatBytes(selectedFile.size)}
                            {isInspecting && " · جارِ قراءة عدد الصفحات…"}
                            {!isInspecting && docInfo && docInfo.totalPages > 0 && (
                              <>
                                {" · "}
                                <span className="font-medium text-foreground tabular-nums">
                                  {docInfo.totalPages} {docInfo.totalPages === 1 ? "صفحة" : "صفحة"}
                                </span>
                                {docInfo.isScannedPdf ? " · مسح ضوئي (OCR)" : ""}
                              </>
                            )}
                            {!isInspecting && !docInfo && manualRangeMode && " · مستند كبير — حدد الصفحات أدناه"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="h-9 whitespace-nowrap rounded-lg border border-border px-2.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                        >
                          تغيير
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectFile(null)}
                          aria-label="إزالة الملف"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Smart Page Range Picker for Documents */}
                    {isInspecting && (
                      <div className="flex items-center gap-2.5 px-1 text-xs text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>جارِ فحص صفحات المستند بدقة لتجهيز خيارات النطاق…</span>
                      </div>
                    )}

                    {showPageRangeControls && !isInspecting && (
                      <div className="space-y-3.5 rounded-xl border border-border/80 bg-background/50 p-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <BookOpen className="h-4 w-4 text-muted-foreground" />
                            <h3 className="text-sm font-semibold text-foreground">
                              تحديد نطاق الصفحات
                            </h3>
                          </div>
                          <p
                            className={`text-xs font-medium tabular-nums ${
                              pageRangeState.isValid ? "text-muted-foreground" : "text-destructive"
                            }`}
                          >
                            {pageRangeState.inverted
                              ? "نطاق غير صالح"
                              : pageRangeState.total
                                ? `تم تحديد ${pageRangeState.count} من أصل ${pageRangeState.total} صفحة`
                                : `تم تحديد ${pageRangeState.count} صفحة`}
                          </p>
                        </div>

                        {/* Quick One-Tap Presets */}
                        {rangePresets.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {rangePresets.map((preset) => {
                              const isSelected =
                                pageRangeState.start === preset.start &&
                                pageRangeState.end === preset.end;
                              return (
                                <button
                                  key={preset.label}
                                  type="button"
                                  onClick={() => applyPresetRange(preset.start, preset.end)}
                                  className={`h-9 whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition active:scale-95 ${
                                    isSelected
                                      ? "border-primary bg-primary text-primary-foreground"
                                      : "border-border bg-card text-foreground hover:bg-secondary"
                                  }`}
                                >
                                  {preset.label}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Custom From / To Numeric Inputs */}
                        <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
                          <div>
                            <label
                              htmlFor="page-start-input"
                              className="mb-1 block text-xs text-muted-foreground"
                            >
                              من صفحة
                            </label>
                            <input
                              id="page-start-input"
                              type="number"
                              inputMode="numeric"
                              dir="ltr"
                              min={1}
                              max={pageRangeState.total ?? undefined}
                              value={pageStartInput}
                              onChange={(e) => {
                                setPageStartInput(e.target.value);
                                setError(null);
                              }}
                              className="h-11 w-full rounded-xl border border-border bg-card px-3 text-center text-sm font-medium tabular-nums text-foreground outline-none transition focus:border-ring"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="page-end-input"
                              className="mb-1 block text-xs text-muted-foreground"
                            >
                              إلى صفحة
                            </label>
                            <input
                              id="page-end-input"
                              type="number"
                              inputMode="numeric"
                              dir="ltr"
                              min={1}
                              max={pageRangeState.total ?? undefined}
                              value={pageEndInput}
                              onChange={(e) => {
                                setPageEndInput(e.target.value);
                                setError(null);
                              }}
                              className="h-11 w-full rounded-xl border border-border bg-card px-3 text-center text-sm font-medium tabular-nums text-foreground outline-none transition focus:border-ring"
                            />
                          </div>
                        </div>

                        {/* Free Tier Limit Guidance or Auto-Clamp Helper */}
                        {pageRangeState.exceedsFreeLimit ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                            <span>
                              الحد المجاني الحالي {pageRangeState.maxFree} صفحة لكل ترجمة (حددت{" "}
                              {pageRangeState.count} صفحة).
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                applyPresetRange(
                                  pageRangeState.start,
                                  Math.min(
                                    pageRangeState.total ??
                                      pageRangeState.start + pageRangeState.maxFree - 1,
                                    pageRangeState.start + pageRangeState.maxFree - 1,
                                  ),
                                )
                              }
                              className="whitespace-nowrap font-semibold underline underline-offset-4 hover:opacity-80"
                            >
                              ضبط إلى {pageRangeState.maxFree} صفحة
                            </button>
                          </div>
                        ) : pageRangeState.outOfBounds && pageRangeState.total ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                            <span>المستند يحتوي على {pageRangeState.total} صفحة فقط.</span>
                            <button
                              type="button"
                              onClick={() =>
                                applyPresetRange(
                                  Math.min(pageRangeState.start, pageRangeState.total!),
                                  pageRangeState.total!,
                                )
                              }
                              className="whitespace-nowrap font-semibold underline underline-offset-4"
                            >
                              تصحيح النطاق
                            </button>
                          </div>
                        ) : (
                          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Sparkles className="h-3.5 w-3.5 shrink-0 text-reward" />
                            <span>
                              الحد المجاني حتى {pageRangeState.maxFree} صفحة في كل عملية · تُفتح كل الصفحات بلا حدود مع الاشتراك قريباً
                            </span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TEXT MODE */}
            {mode === "text" && (
              <div className="space-y-3">
                <div className="relative">
                  <textarea
                    value={inputText}
                    onChange={(e) => {
                      setInputText(e.target.value);
                      if (error) setError(null);
                    }}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                        e.preventDefault();
                        void handleTranslate();
                      }
                    }}
                    dir={sourceLang === "auto" ? "auto" : sourceIsRtl ? "rtl" : "ltr"}
                    placeholder="اكتب أو الصق النص هنا… يدعم الفقرات الطويلة والمقالات والملاحظات"
                    rows={6}
                    className="min-h-[168px] w-full resize-y rounded-xl border border-border bg-background p-4 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-ring"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="tabular-nums">
                    {inputText.length > 0
                      ? `${textWordCount} كلمة · ${inputText.length.toLocaleString("en-US")} حرف`
                      : "ترجمة فورية دقيقة بدون استهلاك رصيدك"}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handlePasteToField("text")}
                      className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border px-2.5 text-xs font-medium text-foreground transition hover:bg-secondary"
                    >
                      <ClipboardPaste className="h-3.5 w-3.5" />
                      <span>لصق</span>
                    </button>
                    {inputText.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setInputText("")}
                        className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs text-muted-foreground transition hover:bg-secondary hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>مسح</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* URL MODE */}
            {mode === "url" && (
              <div className="space-y-3">
                <div className="relative flex items-center gap-2">
                  <div className="relative flex-1">
                    <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="url"
                      dir="ltr"
                      value={inputUrl}
                      onChange={(e) => {
                        setInputUrl(e.target.value);
                        if (error) setError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleTranslate();
                        }
                      }}
                      placeholder="https://example.com/article أو رابط YouTube أو PDF"
                      className="h-12 w-full rounded-xl border border-border bg-background pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-ring"
                    />
                    {inputUrl && (
                      <button
                        type="button"
                        onClick={() => setInputUrl("")}
                        aria-label="مسح الرابط"
                        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handlePasteToField("url")}
                    className="inline-flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-3.5 text-xs font-medium text-foreground transition hover:bg-secondary"
                  >
                    <ClipboardPaste className="h-4 w-4" />
                    <span className="hidden sm:inline">لصق</span>
                  </button>
                </div>

                <p className="text-xs text-muted-foreground">
                  {urlHint ? (
                    <>
                      <span className="font-medium text-foreground">{urlHint.label}</span>
                      {" · "}
                      {urlHint.detail}
                    </>
                  ) : (
                    "يدعم المقالات الإخبارية وويكيبيديا وروابط PDF المباشرة وفيديوهات يوتيوب وتيك توك"
                  )}
                </p>
              </div>
            )}

            {/* SPEECH MODE */}
            {mode === "speech" && (
              <div className="space-y-4">
                <div className="flex flex-col items-center justify-center py-3 text-center">
                  <button
                    type="button"
                    onClick={toggleListening}
                    aria-label={isListening ? "إيقاف التسجيل" : "بدء التحدث"}
                    className={`flex h-16 w-16 items-center justify-center rounded-full transition active:scale-95 ${
                      isListening
                        ? "bg-destructive text-destructive-foreground ring-4 ring-destructive/20"
                        : "bg-primary text-primary-foreground hover:opacity-90"
                    }`}
                  >
                    {isListening ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                  </button>
                  <p className="mt-3 text-sm font-medium text-foreground">
                    {isListening ? "جارِ الاستماع… اضغط للإيقاف" : "اضغط وتحدث باللغة المطلوبة"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    يمكنك تعديل النص الملتقط أدناه قبل ترجمته
                  </p>
                </div>

                <textarea
                  value={speechTranscript}
                  onChange={(e) => setSpeechTranscript(e.target.value)}
                  dir="auto"
                  rows={4}
                  placeholder="سيظهر كلامك هنا فور التحدث…"
                  className="w-full resize-y rounded-xl border border-border bg-background p-3.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-ring"
                />
              </div>
            )}

            {/* Error Alert */}
            {error && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-xs text-destructive sm:text-sm">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            {/* Primary Translate CTA */}
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                disabled={
                  isStartingJob ||
                  isInspecting ||
                  (mode === "file" && (!selectedFile || (showPageRangeControls && !pageRangeState.isValid))) ||
                  (mode === "text" && !inputText.trim()) ||
                  (mode === "url" && !inputUrl.trim()) ||
                  (mode === "speech" && !speechTranscript.trim())
                }
                onClick={() => void handleTranslate()}
                className="inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:min-w-[220px]"
              >
                {isStartingJob ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Languages className="h-4 w-4" />
                )}
                <span>{primaryCtaLabel}</span>
              </button>

              {isStartingJob && uploadLabel && (
                <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground sm:flex-1 sm:justify-end">
                  <span className="truncate">{uploadLabel}</span>
                  {uploadPercent > 0 && <span className="tabular-nums">{uploadPercent}%</span>}
                  <button
                    type="button"
                    onClick={() => void handleCancelJob()}
                    className="whitespace-nowrap font-medium text-destructive hover:underline"
                  >
                    إلغاء
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Active Background Progress Strip */}
        {activeJob && (activeIsRunning || activeJob.status === "failed") && (
          <section className="mt-5 rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {activeIsRunning ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-foreground" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {activeJob.label || getStatusLabel(activeJob.status)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    {activeJob.fileName ? `${activeJob.fileName} · ` : ""}
                    {activeJob.pageStart && activeJob.pageEnd
                      ? `صفحات ${activeJob.pageStart}–${activeJob.pageEnd} · `
                      : ""}
                    الوقت: {formatDurationMs(liveElapsedMs)}
                    {activeIsRunning && activeJob.estimatedRemainingMs && activeJob.estimatedRemainingMs > 1500
                      ? ` · المتبقي ~${formatDurationMs(activeJob.estimatedRemainingMs)}`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-sm font-semibold tabular-nums text-foreground">
                  {activeJob.percent}%
                </span>
                {activeIsRunning && (
                  <button
                    type="button"
                    onClick={() => void handleCancelJob(activeJob.id)}
                    className="h-9 whitespace-nowrap rounded-lg border border-border px-3 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-destructive"
                  >
                    إيقاف
                  </button>
                )}
              </div>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  activeJob.status === "failed" ? "bg-destructive" : "bg-primary"
                }`}
                style={{ width: `${Math.max(4, Math.min(100, activeJob.percent))}%` }}
              />
            </div>

            {activeIsRunning &&
              activeJob.partialSegments &&
              activeJob.partialSegments.length > 0 && (
                <div className="mt-3.5 border-t border-border/60 pt-3">
                  <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                    معاينة مباشرة ({activeJob.partialSegments.length} مقاطع جاهزة)
                  </p>
                  <p
                    dir={targetIsRtl ? "rtl" : "ltr"}
                    className="line-clamp-3 text-xs leading-relaxed text-foreground/85"
                  >
                    {activeJob.partialSegments[activeJob.partialSegments.length - 1]?.translation}
                  </p>
                </div>
              )}
          </section>
        )}

        {/* Recent Background Jobs Switcher (only if > 1 job active/recent) */}
        {jobs.length > 1 && (
          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
            {jobs.map((j) => {
              const selected = j.id === activeJobId;
              return (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => {
                    setActiveJobId(j.id);
                    if (j.result) {
                      setResult(j.result);
                      setResultQuery("");
                    }
                  }}
                  className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3 text-xs transition ${
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActiveJobStatus(j.status) ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Clock className="h-3.5 w-3.5" />
                  )}
                  <span className="max-w-[140px] truncate">{j.fileName || "ترجمة"}</span>
                  <span className="tabular-nums opacity-75">{j.percent}%</span>
                </button>
              );
            })}
          </div>
        )}

        {/* LUXURY TRANSLATION RESULT STUDIO */}
        {result && (
          <section
            ref={resultSectionRef}
            className="mt-6 rounded-2xl border border-border bg-card overflow-hidden"
          >
            {/* Result Header + Export Actions */}
            <div className="border-b border-border/70 p-4 sm:px-6 sm:py-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                    {result.title || "نتيجة الترجمة"}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    اللغة الأصلية: <span className="text-foreground">{result.detectedLanguage}</span>
                    {result.pageMeta && (
                      <>
                        {" · "}
                        <span className="tabular-nums text-foreground">
                          صفحات {result.pageMeta.startPage}–{result.pageMeta.endPage} من{" "}
                          {result.pageMeta.totalPages}
                        </span>
                      </>
                    )}
                    {result.segments.length > 1 && (
                      <>
                        {" · "}
                        <span className="tabular-nums">{result.segments.length} مقاطع</span>
                      </>
                    )}
                  </p>
                </div>

                {/* Clean Action Controls */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isExportingPdf !== null}
                    onClick={() => void handleDownloadPdf("clean")}
                    title="تحميل ملف PDF احترافي منسّق للترجمة"
                    className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 active:scale-95 disabled:opacity-60"
                  >
                    {isExportingPdf === "clean" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    <span>{isExportingPdf === "clean" ? "جارِ التجهيز…" : "تحميل PDF"}</span>
                  </button>

                  {result.segments.length > 0 && (
                    <button
                      type="button"
                      disabled={isExportingPdf !== null}
                      onClick={() => void handleDownloadPdf("bilingual")}
                      title="تحميل ملف PDF احترافي بعمودين: الأصل والترجمة معاً"
                      className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground transition hover:bg-secondary active:scale-95 disabled:opacity-60"
                    >
                      {isExportingPdf === "bilingual" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <FileText className="h-3.5 w-3.5" />
                      )}
                      <span>{isExportingPdf === "bilingual" ? "جارِ التجهيز…" : "PDF مزدوج"}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleCopyText(result.translatedText, "all")}
                    className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground transition hover:bg-secondary active:scale-95"
                  >
                    {copiedId === "all" ? (
                      <Check className="h-3.5 w-3.5 text-success" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>نسخ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSpeakText(result.translatedText, targetLang, "translate-full")}
                    className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground transition hover:bg-secondary active:scale-95"
                  >
                    {speech.isPlaying && speech.activeKey === "translate-full" ? (
                      <VolumeX className="h-3.5 w-3.5 text-destructive" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {speech.isPlaying && speech.activeKey === "translate-full" ? "إيقاف" : "استماع"}
                    </span>
                  </button>

                  {canDownloadSrt && (
                    <button
                      type="button"
                      onClick={handleDownloadSrt}
                      title="تنزيل ملف ترجمة SRT للفيديو"
                      className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground transition hover:bg-secondary active:scale-95"
                    >
                      <FileCode2 className="h-3.5 w-3.5" />
                      <span>SRT</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    title="تنزيل كنص عادي"
                    className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground active:scale-95"
                  >
                    <span>TXT</span>
                  </button>
                </div>
              </div>

              {/* View Mode Switch + In-Result Search */}
              {result.segments.length > 0 && (
                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="inline-grid grid-cols-2 gap-1 rounded-xl border border-border/60 bg-background/80 p-1 sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setViewMode("clean")}
                      className={`h-9 whitespace-nowrap rounded-lg px-3.5 text-xs font-medium transition ${
                        viewMode === "clean"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      الترجمة الصافية
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("bilingual")}
                      className={`h-9 whitespace-nowrap rounded-lg px-3.5 text-xs font-medium transition ${
                        viewMode === "bilingual"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      الأصل مع الترجمة
                    </button>
                  </div>

                  {result.segments.length > 2 && (
                    <div className="relative sm:w-64">
                      <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      <input
                        type="search"
                        value={resultQuery}
                        onChange={(e) => setResultQuery(e.target.value)}
                        placeholder="بحث داخل الترجمة…"
                        className="h-10 w-full rounded-xl border border-border bg-background pr-9 pl-3 text-xs text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-ring"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Result Body */}
            <div className="p-4 sm:p-6">
              {viewMode === "clean" || result.segments.length === 0 ? (
                <div
                  dir={targetIsRtl ? "rtl" : "ltr"}
                  className="whitespace-pre-wrap text-[15.5px] leading-[1.95] text-foreground sm:text-base"
                >
                  {resultQuery.trim()
                    ? filteredSegments.map((s) => s.translation).join("\n\n") ||
                      "لا توجد نتائج مطابقة للبحث."
                    : result.translatedText}
                </div>
              ) : filteredSegments.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  لا توجد مقاطع مطابقة لعبارة البحث "{resultQuery}".
                </p>
              ) : (
                <div className="divide-y divide-border/60">
                  {filteredSegments.map((seg, idx) => {
                    const segId = `seg_${idx}`;
                    return (
                      <article
                        key={`${seg.label}-${idx}`}
                        className="py-4 first:pt-0 last:pb-0"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium tracking-wide text-muted-foreground tabular-nums">
                            {seg.label || `مقطع ${idx + 1}`}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleCopyText(seg.translation, segId)}
                              aria-label="نسخ المقطع"
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                            >
                              {copiedId === segId ? (
                                <Check className="h-3.5 w-3.5 text-success" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSpeakText(seg.translation, targetLang, segId)}
                              aria-label="الاستماع للمقطع"
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid gap-3 md:grid-cols-2 md:gap-6">
                          {seg.source && (
                            <p
                              dir="auto"
                              className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground"
                            >
                              {seg.source}
                            </p>
                          )}
                          <p
                            dir={targetIsRtl ? "rtl" : "ltr"}
                            className="whitespace-pre-wrap text-[15px] leading-[1.85] text-foreground"
                          >
                            {seg.translation}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default TranslatePage;
