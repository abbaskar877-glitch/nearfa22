import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  History,
  Keyboard,
  Languages,
  Loader2,
  Lock,
  MessageCircle,
  Mic,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { STORY_LEVEL_CODES, StoryCover } from "../components/StoryCover";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import {
  type CoachHistoryEntry,
  appendCoachHistory,
  clearCoachHistory,
  formatRelativeArabicTime,
  readCoachHistory,
  removeCoachHistoryItem,
} from "../lib/aiCoachHistory";
import {
  getLangInfo,
  getLocalizedLangName,
  scopedStorageKey,
  speak,
  stopAllSpeech,
  usePrefs,
  useSpeechPlayback,
} from "../lib/prefs";
import { markDailyRoutineStep } from "../lib/dailyRoutine";
import { emitNiEvent } from "../lib/niCompanion";
import { formatReadablePron } from "../lib/ipaToArabic";
import { storiesQuery, storyQuery, type StoryFull } from "../lib/queries";
import { RTL_LANGS } from "../lib/questions";
import {
  type ActiveMicRecorder,
  type MicErrorInfo,
  type MicPermissionStatus,
  describeMicError,
  getGrantedMicDeviceLabel,
  probeMicrophoneAccess,
  queryBrowserMicPermission,
  startRealMicRecorder,
} from "../lib/realMicRecorder";
import {
  computeLiveMatchedIndices,
  evaluateReadingLocally,
  tokenizeReadingLine,
} from "../lib/localReadingEvaluator";
import { cn } from "../lib/utils";

type PhoneticErrorType =
  | "none"
  | "consonant"
  | "vowel"
  | "silent_letter"
  | "ending_dropped"
  | "skipped"
  | "substituted";

interface WordEvaluation {
  index: number;
  targetWord: string;
  cleanWord: string;
  status: "ok" | "wrong";
  errorType: PhoneticErrorType;
  ipa: string;
  spokenAs: string;
  phoneticArabic: string;
  correctionTip: string;
}

interface ReadingEvaluationResult {
  overallOk: boolean;
  accuracyPct: number;
  heardText: string;
  words: WordEvaluation[];
  tutorFeedback: string;
  speakSummary: string;
  wpm?: number;
}

interface StoryLineItem {
  index: number;
  en: string;
  ar: string;
  partIndex: number;
}

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  speakText?: string;
}

const LEVEL_FILTERS = [
  { id: -1, label: "الكل" },
  { id: 0, label: "A1" },
  { id: 1, label: "A2" },
  { id: 2, label: "B1" },
  { id: 3, label: "B2" },
  { id: 4, label: "C1" },
  { id: 5, label: "C2" },
];

const ERROR_TYPE_LABELS: Record<PhoneticErrorType, string> = {
  none: "",
  consonant: "حرف ساكن",
  vowel: "صوت مد / علة",
  silent_letter: "حرف صامت",
  ending_dropped: "نهاية الكلمة",
  skipped: "كلمة ناقصة",
  substituted: "كلمة مختلفة",
};

const COACH_PROGRESS_KEY = "lugha-ai-story-coach-v1";
const INITIAL_BARS = new Array(14).fill(0.08);

function getSpeechRecognitionLocale(lang: string): string {
  const map: Record<string, string> = {
    "en-gb": "en-GB",
    fa: "fa-IR",
    ja: "ja-JP",
    zh: "zh-CN",
    ko: "ko-KR",
    fr: "fr-FR",
    es: "es-ES",
    ru: "ru-RU",
    de: "de-DE",
    tr: "tr-TR",
    it: "it-IT",
    pt: "pt-BR",
    hi: "hi-IN",
    ur: "ur-PK",
    id: "id-ID",
    bn: "bn-BD",
    vi: "vi-VN",
    sw: "sw-KE",
    tl: "fil-PH",
    nl: "nl-NL",
    sv: "sv-SE",
    pl: "pl-PL",
    el: "el-GR",
    uk: "uk-UA",
    ro: "ro-RO",
    th: "th-TH",
    ms: "ms-MY",
    no: "nb-NO",
    da: "da-DK",
    fi: "fi-FI",
    cs: "cs-CZ",
    hu: "hu-HU",
    az: "az-AZ",
    uz: "uz-UZ",
    kk: "kk-KZ",
    ps: "ps-AF",
    am: "am-ET",
    ta: "ta-IN",
    mr: "mr-IN",
    te: "te-IN",
    ne: "ne-NP",
    zu: "zu-ZA",
    so: "so-SO",
    af: "af-ZA",
    sr: "sr-RS",
    bg: "bg-BG",
    sq: "sq-AL",
    sk: "sk-SK",
    ka: "ka-GE",
    ar: "ar-SA",
    pcm: "en-NG",
    yue: "zh-HK",
    gu: "gu-IN",
    kn: "kn-IN",
    my: "my-MM",
    ml: "ml-IN",
    km: "km-KH",
    si: "si-LK",
    hr: "hr-HR",
    "zh-tw": "zh-TW",
    ckb: "ckb-IQ",
  };
  return map[lang] ?? "en-US";
}

function splitStoryIntoLines(story: StoryFull, lang: string): StoryLineItem[] {
  const enParagraphs = story.version?.lines ?? [];
  const arParagraphs = story.arabic?.lines ?? [];
  const items: StoryLineItem[] = [];

  for (let pIdx = 0; pIdx < enParagraphs.length; pIdx++) {
    const rawPara = (enParagraphs[pIdx] ?? "").replace(/\\"/g, '"').replace(/\s+/g, " ").trim();
    const arPara = (arParagraphs[pIdx] ?? "").replace(/\\"/g, '"').replace(/\s+/g, " ").trim();
    if (!rawPara) continue;

    const rawSentences = rawPara
      .split(/(?<=[.!?…؟。！？]["'”’」』)]*)\s*/)
      .map((s) => s.trim())
      .filter(Boolean);

    const isCjkNoSpace = lang === "ja" || lang === "zh" || lang === "yue" || lang === "th" || lang === "my" || lang === "km";
    const merged: string[] = [];
    for (const sentence of rawSentences) {
      const isShort = isCjkNoSpace
        ? sentence.replace(/\s+/g, "").length <= 8
        : sentence.split(/\s+/).length <= 2;
      if (merged.length > 0 && isShort) {
        merged[merged.length - 1] = isCjkNoSpace
          ? `${merged[merged.length - 1]}${sentence}`
          : `${merged[merged.length - 1]} ${sentence}`;
      } else {
        merged.push(sentence);
      }
    }

    for (const s of merged) {
      items.push({
        index: items.length,
        en: s,
        ar: arPara,
        partIndex: pIdx,
      });
    }
  }

  return items;
}

function readSavedState(lang = "en"): { storyId?: string; lineIndex?: number } {
  try {
    const raw = localStorage.getItem(scopedStorageKey(COACH_PROGRESS_KEY, lang));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveCoachState(
  patch: { storyId?: string | null; lineIndex?: number },
  lang = "en",
) {
  try {
    const curr = readSavedState(lang);
    const next = { ...curr, ...patch };
    if (patch.storyId === null) delete next.storyId;
    localStorage.setItem(scopedStorageKey(COACH_PROGRESS_KEY, lang), JSON.stringify(next));
  } catch {
    // ignore
  }
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

async function postCoachJson<T>(url: string, body: unknown, timeoutMs = 45000): Promise<T> {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const raw = await res.text();
    let data: (T & { error?: string }) | null = null;
    try {
      data = raw ? (JSON.parse(raw) as T & { error?: string }) : null;
    } catch {
      data = null;
    }
    if (!res.ok) {
      if (res.status === 413) {
        throw new Error("مدة التسجيل طويلة جداً. جرّب تسجيلاً أقصر (أقل من 30 ثانية).");
      }
      throw new Error(data?.error || "حدث خطأ مؤقت في الخادم. يمكنك إعادة المحاولة.");
    }
    if (!data) {
      throw new Error("لم يصل رد واضح من الخادم. يمكنك إعادة المحاولة.");
    }
    return data;
  } catch (err) {
    if ((err as { name?: string })?.name === "AbortError") {
      throw new Error("استغرق التحليل وقتاً أطول من المعتاد. اضغط إعادة المحاولة.");
    }
    if (err instanceof TypeError) {
      throw new Error("تعذر الاتصال بالشبكة. تأكد من الإنترنت ثم اضغط إعادة المحاولة.");
    }
    throw err;
  } finally {
    window.clearTimeout(timerId);
  }
}

export function AiStoryCoachPage() {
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
          <h1 className="mt-3 text-xl font-bold text-foreground">المعلم الذكي للقراءة</h1>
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
  return <AiStoryCoachOuter />;
}

function AiStoryCoachOuter() {
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const langInfo = getLangInfo(lang);
  const localizedLangName = getLocalizedLangName(lang, prefs.uiLang);
  return (
    <AiStoryCoachInner
      key={`${lang}:${prefs.uiLang || "ar"}`}
      lang={lang}
      uiLang={prefs.uiLang || "ar"}
      langLabel={`${langInfo.flag} ${localizedLangName}`}
    />
  );
}

function AiStoryCoachInner({
  lang,
  uiLang,
  langLabel,
}: {
  lang: string;
  uiLang: string;
  langLabel: string;
}) {
  const initialSaved = useMemo(() => readSavedState(lang), [lang]);

  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);
  const [savedStoryId, setSavedStoryId] = useState<string | null>(initialSaved.storyId ?? null);
  const [lineIndex, setLineIndex] = useState<number>(initialSaved.lineIndex ?? 0);

  // Persistent voice conversation & reading review history
  const [coachHistory, setCoachHistory] = useState<CoachHistoryEntry[]>(() =>
    readCoachHistory(lang),
  );
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [historyFilter, setHistoryFilter] = useState<"all" | "reading" | "chat">("all");

  // Genuine hardware mic permission state (strictly triggered on user button tap)
  const [micPermission, setMicPermission] = useState<MicPermissionStatus>("checking");
  const [micDeviceLabel, setMicDeviceLabel] = useState<string>("");
  const [micActivating, setMicActivating] = useState<boolean>(false);
  const [micErrorInfo, setMicErrorInfo] = useState<MicErrorInfo | null>(null);
  const [micRetryCount, setMicRetryCount] = useState<number>(0);
  const [micQuickRejected, setMicQuickRejected] = useState<boolean>(false);

  // Story filters
  const [levelFilter, setLevelFilter] = useState<number>(-1);
  const [searchTerm, setSearchTerm] = useState<string>("");

  // Reading stage state
  const [showArabic, setShowArabic] = useState<boolean>(false);
  const [listenSpeed, setListenSpeed] = useState<0.7 | 0.85 | 1.0>(0.85);
  const [showWordBreakdown, setShowWordBreakdown] = useState<boolean>(false);
  const [wordBreakdownCache, setWordBreakdownCache] = useState<
    Record<string, Array<{ word: string; meaning: string }>>
  >({});
  const [isLoadingBreakdown, setIsLoadingBreakdown] = useState<boolean>(false);
  const [drillWord, setDrillWord] = useState<string | null>(null);
  const [isRecordingReading, setIsRecordingReading] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [liveBars, setLiveBars] = useState<number[]>(INITIAL_BARS);
  const [liveRms, setLiveRms] = useState<number>(0);
  const [liveTranscriptPreview, setLiveTranscriptPreview] = useState<string>("");
  const [isAnalyzingReading, setIsAnalyzingReading] = useState<boolean>(false);
  const [manualTextMode, setManualTextMode] = useState<boolean>(false);
  const [manualReadingText, setManualReadingText] = useState<string>("");
  const [evaluation, setEvaluation] = useState<ReadingEvaluationResult | null>(null);
  const [readingError, setReadingError] = useState<string | null>(null);
  const [canRetryLastEval, setCanRetryLastEval] = useState<boolean>(false);
  const [autoVoiceCoach, setAutoVoiceCoach] = useState<boolean>(false);

  // Playback of the learner's own recorded audio
  const [lastRecordingUrl, setLastRecordingUrl] = useState<string | null>(null);
  const [isPlayingUserClip, setIsPlayingUserClip] = useState<boolean>(false);
  const userClipAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastEvalPayloadRef = useRef<{
    audioBase64?: string;
    audioMimeType?: string;
    transcriptText?: string;
    alternatives?: string[];
    durationMs?: number;
  } | null>(null);

  // Tutor voice playback state
  const [isCoachSpeaking, setIsCoachSpeaking] = useState<boolean>(false);
  const [isCoachTtsLoading, setIsCoachTtsLoading] = useState<boolean>(false);
  const coachAudioRef = useRef<HTMLAudioElement | null>(null);
  const coachAudioUrlRef = useRef<string | null>(null);
  const coachPlayTokenRef = useRef<number>(0);

  // Active real mic recorders & parallel live speech recognition
  const readingRecorderRef = useRef<ActiveMicRecorder | null>(null);
  const chatRecorderRef = useRef<ActiveMicRecorder | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const speechPreviewRef = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const chatSpeechRef = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const chatSpeechTranscriptRef = useRef<string>("");
  const usingSpeechApiOnlyRef = useRef<boolean>(false);
  const isRecordingReadingRef = useRef<boolean>(false);
  const recordingStartedAtRef = useRef<number>(0);
  const liveTranscriptRef = useRef<string>("");
  const liveAlternativesRef = useRef<string[]>([]);

  // Ask coach sheet state
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>("");
  const [isChatSending, setIsChatSending] = useState<boolean>(false);
  const [isRecordingChat, setIsRecordingChat] = useState<boolean>(false);

  const { data: storiesList = [], isLoading: storiesLoading } = useQuery(
    storiesQuery(lang, levelFilter, searchTerm),
  );
  const { data: allStories = [] } = useQuery(storiesQuery(lang, -1, ""));

  const savedStorySummary = useMemo(
    () => (savedStoryId ? allStories.find((s) => s.id === savedStoryId) ?? null : null),
    [allStories, savedStoryId],
  );

  const { data: activeStory, isLoading: storyLoading } = useQuery({
    ...storyQuery(lang, selectedStoryId ?? "0052"),
    enabled: Boolean(selectedStoryId),
  });

  const isRtlTarget = RTL_LANGS.has(lang);
  const targetDir = isRtlTarget ? "rtl" : "ltr";

  const storyLines = useMemo(() => {
    if (!activeStory) return [];
    return splitStoryIntoLines(activeStory, lang);
  }, [activeStory, lang]);

  const safeLineIndex = useMemo(() => {
    if (storyLines.length === 0) return 0;
    return Math.min(Math.max(0, lineIndex), storyLines.length - 1);
  }, [lineIndex, storyLines.length]);

  const currentLine = storyLines[safeLineIndex];

  useEffect(() => {
    if (!isRecordingReading && !isRecordingChat && !isAnalyzingReading && !isChatSending) {
      return;
    }
    window.dispatchEvent(new Event("nearfa-learning-pulse"));
    const timer = setInterval(() => {
      window.dispatchEvent(new Event("nearfa-learning-pulse"));
    }, 8000);
    return () => clearInterval(timer);
  }, [isRecordingReading, isRecordingChat, isAnalyzingReading, isChatSending]);

  const targetTokens = useMemo(() => {
    if (!currentLine) return [];
    if (
      lang === "ja" ||
      lang === "zh" ||
      lang === "yue" ||
      lang === "th" ||
      lang === "my" ||
      lang === "km"
    ) {
      try {
        if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
          const SegCtor = (
            Intl as unknown as {
              Segmenter: new (
                locale: string,
                opts: { granularity: string },
              ) => { segment: (s: string) => Iterable<{ segment: string; isWordLike?: boolean }> };
            }
          ).Segmenter;
          const segLocale =
            lang === "zh"
              ? "zh-CN"
              : lang === "yue"
                ? "zh-HK"
                : lang === "th"
                  ? "th"
                  : lang === "my"
                    ? "my"
                    : lang === "km"
                      ? "km"
                      : "ja";
          const seg = new SegCtor(segLocale, { granularity: "word" });
          const tokens: string[] = [];
          for (const part of seg.segment(currentLine.en)) {
            if (part.isWordLike) tokens.push(part.segment);
            else if (part.segment.trim() && tokens.length > 0) {
              tokens[tokens.length - 1] += part.segment.trim();
            } else if (part.segment.trim()) {
              tokens.push(part.segment.trim());
            }
          }
          if (tokens.length > 0) return tokens;
        }
      } catch {
        // fallback below
      }
    }
    return currentLine.en.trim().split(/\s+/).filter(Boolean);
  }, [currentLine, lang]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === "all") return coachHistory;
    return coachHistory.filter((item) => item.kind === historyFilter);
  }, [coachHistory, historyFilter]);

  const speech = useSpeechPlayback();

  const stopUserClipAudio = useCallback(() => {
    if (userClipAudioRef.current) {
      userClipAudioRef.current.onended = null;
      userClipAudioRef.current.onerror = null;
      try {
        userClipAudioRef.current.pause();
      } catch {
        // ignore
      }
      userClipAudioRef.current = null;
    }
    setIsPlayingUserClip(false);
  }, []);

  const clearLastRecordingUrl = useCallback(() => {
    stopUserClipAudio();
    setLastRecordingUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, [stopUserClipAudio]);

  const stopCoachAudio = useCallback(() => {
    coachPlayTokenRef.current += 1;
    stopAllSpeech();
    if (coachAudioRef.current) {
      const a = coachAudioRef.current;
      coachAudioRef.current = null;
      a.onended = null;
      a.onerror = null;
      try {
        a.pause();
        a.removeAttribute("src");
        a.load();
      } catch {
        // ignore
      }
    }
    if (coachAudioUrlRef.current) {
      URL.revokeObjectURL(coachAudioUrlRef.current);
      coachAudioUrlRef.current = null;
    }
    setIsCoachSpeaking(false);
    setIsCoachTtsLoading(false);
  }, []);

  const stopSpeechPreview = useCallback(() => {
    if (speechPreviewRef.current) {
      try {
        speechPreviewRef.current.abort();
      } catch {
        // ignore
      }
      speechPreviewRef.current = null;
    }
  }, []);

  const stopAllMicRecorders = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    stopSpeechPreview();
    usingSpeechApiOnlyRef.current = false;
    if (readingRecorderRef.current) {
      readingRecorderRef.current.cancel();
      readingRecorderRef.current = null;
    }
    if (chatRecorderRef.current) {
      chatRecorderRef.current.cancel();
      chatRecorderRef.current = null;
    }
    if (chatSpeechRef.current) {
      try {
        chatSpeechRef.current.abort();
      } catch {
        // ignore
      }
      chatSpeechRef.current = null;
      chatSpeechTranscriptRef.current = "";
    }
    setIsRecordingReading(false);
    setIsRecordingChat(false);
    setLiveBars(INITIAL_BARS);
    setLiveRms(0);
    setLiveTranscriptPreview("");
    setRecordingSeconds(0);
  }, [stopSpeechPreview]);

  // Check mic status silently on entry WITHOUT opening any automatic permission modal
  useEffect(() => {
    let active = true;
    void (async () => {
      const [state, existingLabel] = await Promise.all([
        queryBrowserMicPermission(),
        getGrantedMicDeviceLabel(),
      ]);
      if (!active) return;

      if (state === "granted" || Boolean(existingLabel)) {
        setMicPermission("granted");
        if (existingLabel) setMicDeviceLabel(existingLabel);
        setMicErrorInfo(null);
      } else if (state === "unsupported") {
        setMicPermission("unsupported");
        setMicErrorInfo(describeMicError(new Error("getUserMedia unavailable")));
        setManualTextMode(true);
      } else if (state === "denied") {
        setMicPermission("denied");
        const deniedErr = new Error("Permission denied");
        deniedErr.name = "NotAllowedError";
        setMicErrorInfo(describeMicError(deniedErr));
        setManualTextMode(true);
      } else {
        setMicPermission("prompt");
      }
    })();
    return () => {
      active = false;
      stopAllSpeech();
      stopCoachAudio();
      stopUserClipAudio();
      stopAllMicRecorders();
    };
  }, [stopAllMicRecorders, stopCoachAudio, stopUserClipAudio]);

  const handleActivateRealMic = async () => {
    if (micActivating) return;
    setMicActivating(true);
    setMicRetryCount((c) => c + 1);
    setMicQuickRejected(false);

    const res = await probeMicrophoneAccess(getSpeechRecognitionLocale(lang));
    setMicActivating(false);

    if (res.ok) {
      try {
        sessionStorage.setItem("nearfa-mic-session-ok", "1");
      } catch {
        // ignore
      }
      setMicPermission("granted");
      setMicDeviceLabel(res.deviceLabel);
      setMicErrorInfo(null);
      setMicQuickRejected(false);
      setReadingError(null);
      toast.success("تم تفعيل الميكروفون بنجاح", {
        description: res.deviceLabel ? `الميكروفون النشط: ${res.deviceLabel}` : undefined,
      });
      return;
    }

    try {
      sessionStorage.removeItem("nearfa-mic-session-ok");
    } catch {
      // ignore
    }
    const info = res.errorInfo ?? describeMicError(new Error(res.errorMessage || "Permission denied"));
    setMicPermission(res.status);
    setMicErrorInfo(info);
    setMicQuickRejected(Boolean(res.quickRejected));
    setManualTextMode(true);
    toast.error(info.title, {
      description: "يمكنك المتابعة بالكتابة مباشرة أو إعادة المحاولة.",
    });
  };

  useEffect(() => {
    return () => {
      if (lastRecordingUrl) {
        URL.revokeObjectURL(lastRecordingUrl);
      }
    };
  }, [lastRecordingUrl]);

  const togglePlayOwnRecording = () => {
    if (!lastRecordingUrl) return;
    if (isPlayingUserClip) {
      stopUserClipAudio();
      return;
    }
    stopAllSpeech();
    stopCoachAudio();
    const audio = new Audio(lastRecordingUrl);
    userClipAudioRef.current = audio;
    audio.onended = () => setIsPlayingUserClip(false);
    audio.onerror = () => {
      setIsPlayingUserClip(false);
      toast.error("تعذر تشغيل التسجيل الصوتي");
    };
    setIsPlayingUserClip(true);
    void audio.play().catch(() => setIsPlayingUserClip(false));
  };

  const playCoachVoice = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      stopAllSpeech();
      stopUserClipAudio();
      stopCoachAudio();

      const myToken = coachPlayTokenRef.current;
      setIsCoachTtsLoading(true);

      try {
        const res = await fetch("/api/ai/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: clean, lang: uiLang, uiLang }),
        });
        if (!res.ok) throw new Error("TTS failed");
        const blob = await res.blob();
        if (coachPlayTokenRef.current !== myToken) return;

        const url = URL.createObjectURL(blob);
        coachAudioUrlRef.current = url;
        const audio = new Audio(url);
        coachAudioRef.current = audio;

        audio.onended = () => {
          if (coachPlayTokenRef.current === myToken) {
            setIsCoachSpeaking(false);
          }
        };
        audio.onerror = () => {
          if (coachPlayTokenRef.current === myToken) {
            setIsCoachSpeaking(false);
          }
        };

        setIsCoachTtsLoading(false);
        setIsCoachSpeaking(true);
        await audio.play();
      } catch {
        if (coachPlayTokenRef.current !== myToken) return;
        setIsCoachTtsLoading(false);
        setIsCoachSpeaking(false);
        speak(clean, uiLang, 0.96, `coach-${myToken}`);
      }
    },
    [uiLang, stopCoachAudio, stopUserClipAudio],
  );

  const handleSelectStory = (storyId: string, resumeLine = 0) => {
    stopAllSpeech();
    stopCoachAudio();
    stopAllMicRecorders();
    clearLastRecordingUrl();
    lastEvalPayloadRef.current = null;
    setCanRetryLastEval(false);
    setSelectedStoryId(storyId);
    setSavedStoryId(storyId);
    setLineIndex(resumeLine);
    setEvaluation(null);
    setDrillWord(null);
    setShowWordBreakdown(false);
    setReadingError(null);
    setChatMessages([]);
    setHistoryOpen(false);
    saveCoachState({ storyId, lineIndex: resumeLine }, lang);
  };

  const goToLine = (nextIdx: number) => {
    if (!storyLines.length) return;
    const bounded = Math.min(Math.max(0, nextIdx), storyLines.length - 1);
    stopAllSpeech();
    stopCoachAudio();
    clearLastRecordingUrl();
    lastEvalPayloadRef.current = null;
    setCanRetryLastEval(false);
    setLineIndex(bounded);
    setEvaluation(null);
    setDrillWord(null);
    setShowWordBreakdown(false);
    setManualReadingText("");
    setReadingError(null);
    saveCoachState({ storyId: selectedStoryId, lineIndex: bounded }, lang);
  };

  const loadWordBreakdown = useCallback(
    async (lineText: string) => {
      const cacheKey = `${lang}:${lineText}`;
      if (wordBreakdownCache[cacheKey]) return wordBreakdownCache[cacheKey];

      const rawTokens = tokenizeReadingLine(lineText, lang)
        .map((t) => t.cleanWord)
        .filter(Boolean);
      const uniqueWords = Array.from(new Set(rawTokens)).slice(0, 24);
      if (uniqueWords.length === 0) return [];

      setIsLoadingBreakdown(true);
      try {
        const res = await fetch("/api/translate-media/text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: uniqueWords.join("\n"),
            sourceLang: lang,
            targetLang: uiLang || "ar",
          }),
        });
        if (!res.ok) throw new Error("translate failed");
        const data = (await res.json()) as { translatedText?: string };
        const lines = (data.translatedText || "")
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        const mapped = uniqueWords.map((word, idx) => ({
          word,
          meaning: lines[idx] || "—",
        }));
        setWordBreakdownCache((prev) => ({ ...prev, [cacheKey]: mapped }));
        return mapped;
      } catch {
        toast.error("تعذّر تحميل تفصيل الكلمات حالياً");
        return [];
      } finally {
        setIsLoadingBreakdown(false);
      }
    },
    [lang, uiLang, wordBreakdownCache],
  );

  const toggleWordBreakdown = () => {
    if (!currentLine) return;
    const next = !showWordBreakdown;
    setShowWordBreakdown(next);
    if (next) {
      void loadWordBreakdown(currentLine.en);
    }
  };

  // Start continuous multi-alternative SpeechRecognition alongside the real mic recorder
  const startParallelSpeechRecognition = useCallback(
    (allowAutoRestart: boolean): Promise<boolean> => {
      const SR =
        (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => unknown })
          .webkitSpeechRecognition;
      if (!SR) return Promise.resolve(false);

      let finalizedPrefix = "";
      let finalizedAlts: string[] = [];

      const launchInstance = (resolveInitial?: (ok: boolean) => void) => {
        let settled = false;
        try {
          const rec = new SR() as {
            lang: string;
            continuous: boolean;
            interimResults: boolean;
            maxAlternatives: number;
            onstart: (() => void) | null;
            onresult:
              | ((ev: {
                  resultIndex?: number;
                  results: ArrayLike<{
                    isFinal?: boolean;
                    length: number;
                    [idx: number]: { transcript: string };
                  }>;
                }) => void)
              | null;
            onerror: ((ev?: { error?: string }) => void) | null;
            onend: (() => void) | null;
            start: () => void;
            stop: () => void;
            abort: () => void;
          };

          rec.lang = getSpeechRecognitionLocale(lang);
          rec.continuous = true;
          rec.interimResults = true;
          rec.maxAlternatives = 5;

          rec.onstart = () => {
            if (!settled) {
              settled = true;
              resolveInitial?.(true);
            }
          };

          rec.onresult = (ev) => {
            const finals: string[] = [];
            const interims: string[] = [];
            const altStreams: string[][] = [[], [], [], [], []];

            for (let i = 0; i < ev.results.length; i += 1) {
              const item = ev.results[i];
              const top = item?.[0]?.transcript?.trim();
              if (!top) continue;
              if (item.isFinal) finals.push(top);
              else interims.push(top);

              for (let a = 0; a < 5; a += 1) {
                const altText = item?.[a]?.transcript?.trim() || top;
                altStreams[a].push(altText);
              }
            }

            const combined = [finalizedPrefix, ...finals, ...interims]
              .map((s) => s.trim())
              .filter(Boolean)
              .join(" ")
              .replace(/\s+/g, " ")
              .trim();

            if (combined) {
              liveTranscriptRef.current = combined;
              setLiveTranscriptPreview(combined);
              if (usingSpeechApiOnlyRef.current) {
                setLiveRms(0.08);
              }
            }

            const mergedAlts = altStreams
              .map((parts, idx) =>
                [finalizedAlts[idx] ?? finalizedPrefix, ...parts]
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .join(" ")
                  .replace(/\s+/g, " ")
                  .trim(),
              )
              .filter(Boolean);
            if (mergedAlts.length > 0) {
              liveAlternativesRef.current = Array.from(new Set([combined, ...mergedAlts]));
            }
          };

          rec.onerror = (ev) => {
            const code = ev?.error ?? "";
            if (!settled) {
              settled = true;
              resolveInitial?.(false);
            } else if (
              usingSpeechApiOnlyRef.current &&
              (code === "not-allowed" ||
                code === "service-not-allowed" ||
                code === "audio-capture")
            ) {
              isRecordingReadingRef.current = false;
              stopAllMicRecorders();
              const deniedErr = new Error(code);
              deniedErr.name = code === "audio-capture" ? "NotReadableError" : "NotAllowedError";
              setMicErrorInfo(describeMicError(deniedErr));
              setManualTextMode(true);
            }
          };

          rec.onend = () => {
            if (!settled) {
              settled = true;
              resolveInitial?.(false);
              return;
            }
            // Seamlessly restart if browser paused after brief breath while user is still reading
            if (allowAutoRestart && isRecordingReadingRef.current && speechPreviewRef.current === rec) {
              if (liveTranscriptRef.current) {
                finalizedPrefix = liveTranscriptRef.current;
                finalizedAlts = [...liveAlternativesRef.current];
              }
              window.setTimeout(() => {
                if (isRecordingReadingRef.current) {
                  launchInstance();
                }
              }, 120);
            }
          };

          speechPreviewRef.current = rec;
          rec.start();
          if (resolveInitial) {
            window.setTimeout(() => {
              if (!settled) {
                settled = true;
                resolveInitial(false);
              }
            }, 1500);
          }
        } catch {
          if (!settled) {
            settled = true;
            resolveInitial?.(false);
          }
        }
      };

      return new Promise<boolean>((resolve) => {
        launchInstance(resolve);
      });
    },
    [lang, stopAllMicRecorders],
  );

  const startReadingRecording = async (customDrillWord?: string | null) => {
    if (!currentLine || isRecordingReading || isAnalyzingReading) return;
    stopAllSpeech();
    stopCoachAudio();
    clearLastRecordingUrl();
    lastEvalPayloadRef.current = null;
    setCanRetryLastEval(false);
    if (customDrillWord !== undefined) {
      setDrillWord(customDrillWord);
    }
    setEvaluation(null);
    setReadingError(null);
    setMicErrorInfo(null);
    setLiveBars(INITIAL_BARS);
    setLiveRms(0);
    setLiveTranscriptPreview("");
    liveTranscriptRef.current = "";
    liveAlternativesRef.current = [];
    setRecordingSeconds(0);
    recordingStartedAtRef.current = Date.now();
    isRecordingReadingRef.current = true;

    try {
      const recorder = await startRealMicRecorder((bars, rms) => {
        setLiveBars(bars);
        setLiveRms(rms);
      });
      readingRecorderRef.current = recorder;
      usingSpeechApiOnlyRef.current = false;
      setMicPermission("granted");
      setMicDeviceLabel(recorder.deviceLabel);
      setIsRecordingReading(true);

      // Run continuous multi-alternative SpeechRecognition IN PARALLEL for instant zero-quota tracking!
      void startParallelSpeechRecognition(true);

      const started = Date.now();
      recordingStartedAtRef.current = started;
      recordTimerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - started) / 1000);
        setRecordingSeconds(secs);
      }, 250);
    } catch (err) {
      // Fallback: browser SpeechRecognition directly if WebRTC audio capture is restricted
      usingSpeechApiOnlyRef.current = true;
      const speechStarted = await startParallelSpeechRecognition(true);

      if (speechStarted) {
        try {
          sessionStorage.setItem("nearfa-mic-session-ok", "1");
        } catch {
          // ignore
        }
        setMicPermission("granted");
        setMicErrorInfo(null);
        setIsRecordingReading(true);
        const started = Date.now();
        recordingStartedAtRef.current = started;
        recordTimerRef.current = window.setInterval(() => {
          setRecordingSeconds(Math.floor((Date.now() - started) / 1000));
        }, 250);
        return;
      }

      isRecordingReadingRef.current = false;
      stopSpeechPreview();
      usingSpeechApiOnlyRef.current = false;
      const info = describeMicError(err);
      setMicPermission(info.status);
      setMicErrorInfo(info);
      setManualTextMode(true);
      setReadingError(null);
      toast.info(info.title, {
        description: "يمكنك المتابعة بالكتابة مباشرة أو إعادة المحاولة.",
      });
    }
  };

  const cancelReadingRecording = () => {
    isRecordingReadingRef.current = false;
    stopAllMicRecorders();
  };

  const submitEvaluation = async (payload: {
    audioBase64?: string;
    audioMimeType?: string;
    transcriptText?: string;
    alternatives?: string[];
    durationMs?: number;
  }) => {
    if (!currentLine) return;
    lastEvalPayloadRef.current = payload;
    setIsAnalyzingReading(true);
    setReadingError(null);
    setCanRetryLastEval(false);

    const activeTargetText = drillWord ? drillWord : currentLine.en;

    try {
      let result: ReadingEvaluationResult;

      // ZERO-QUOTA INSTANT ENGINE: whenever we captured speech transcript (or typed reading),
      // evaluate locally in < 5ms with zero Gemini quota drain!
      if (payload.transcriptText && payload.transcriptText.trim().length > 0) {
        result = evaluateReadingLocally({
          targetLine: activeTargetText,
          transcript: payload.transcriptText.trim(),
          alternatives: payload.alternatives,
          lang,
          durationMs: payload.durationMs,
        });
      } else {
        // Fallback ONLY for browsers that lack SpeechRecognition and sent raw audio only
        result = await postCoachJson<ReadingEvaluationResult>("/api/ai/evaluate-reading", {
          lang,
          uiLang,
          targetLine: activeTargetText,
          arabicLine: drillWord ? "" : currentLine.ar,
          storyTitle: activeStory?.version.title,
          liveTranscript: payload.transcriptText,
          audioBase64: payload.audioBase64,
          audioMimeType: payload.audioMimeType,
        });
      }

      setEvaluation(result);
      setCanRetryLastEval(false);
      emitNiEvent(result.overallOk ? "correct" : "wrong");
      markDailyRoutineStep("immersion", lang);

      // Save to persistent recent voice history for easy sentence review
      const nextHistory = appendCoachHistory({
        kind: "reading",
        lang,
        storyId: selectedStoryId ?? undefined,
        storyTitleAr: activeStory?.arabic?.title || activeStory?.version.title,
        storyTitleEn: activeStory?.version.title,
        lineIndex: safeLineIndex,
        targetLine: activeTargetText,
        arabicLine: drillWord ? `تدريب على كلمة: ${drillWord}` : currentLine.ar,
        userSaid: result.heardText || payload.transcriptText || "—",
        aiReply: result.tutorFeedback,
        accuracyPct: result.accuracyPct,
        wrongWords: result.words
          .filter((w) => w.status === "wrong")
          .map((w) => ({
            word: w.cleanWord,
            ipa: w.ipa,
            phoneticArabic: w.phoneticArabic,
            tip: w.correctionTip,
          })),
      });
      setCoachHistory(nextHistory);

      if (autoVoiceCoach) {
        const spokenFeedback = result.speakSummary || result.tutorFeedback;
        if (spokenFeedback) {
          void playCoachVoice(spokenFeedback);
        }
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "تعذر تحليل القراءة";
      setReadingError(msg);
      setCanRetryLastEval(Boolean(payload.audioBase64 || payload.transcriptText));
    } finally {
      setIsAnalyzingReading(false);
    }
  };

  const finishReadingAndEvaluate = async () => {
    const recorder = readingRecorderRef.current;
    const speechOnly = usingSpeechApiOnlyRef.current;
    if (!recorder && !speechOnly) return;

    isRecordingReadingRef.current = false;
    readingRecorderRef.current = null;
    usingSpeechApiOnlyRef.current = false;

    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }

    // Gracefully stop SpeechRecognition (brief 180ms flush so final syllable settles!)
    if (speechPreviewRef.current) {
      try {
        speechPreviewRef.current.stop();
      } catch {
        // ignore
      }
    }
    await new Promise((r) => window.setTimeout(r, 180));

    const previewSnapshot = (liveTranscriptRef.current || liveTranscriptPreview).trim();
    const alternativesSnapshot = [...liveAlternativesRef.current];
    const elapsedDurationMs = Math.max(400, Date.now() - recordingStartedAtRef.current);

    stopSpeechPreview();
    setIsRecordingReading(false);
    setLiveBars(INITIAL_BARS);
    setLiveRms(0);
    setLiveTranscriptPreview("");
    liveTranscriptRef.current = "";
    liveAlternativesRef.current = [];

    if (speechOnly) {
      if (!previewSnapshot) {
        setManualTextMode(true);
        setCanRetryLastEval(false);
        setReadingError(
          "لم يلتقط الميكروفون كلاماً واضحاً. جرّب التحدث مجدداً أو اكتب الجملة بالأسفل.",
        );
        return;
      }
      await submitEvaluation({
        transcriptText: previewSnapshot,
        alternatives: alternativesSnapshot,
        durationMs: elapsedDurationMs,
      });
      return;
    }

    if (!recorder) return;

    try {
      const recorded = await recorder.stop();
      setLastRecordingUrl(recorded.objectUrl);

      if (recorded.durationMs < 240 && !previewSnapshot) {
        setCanRetryLastEval(false);
        setReadingError(
          "التسجيل قصير جداً. اضغط واقرأ الجملة بهدوء ثم اضغط «تم، حلّل صوتي».",
        );
        return;
      }

      // Whisper-tolerant check: accepts even very soft speech!
      if (
        !previewSnapshot &&
        !recorded.hasRealSpeech &&
        recorded.peakLevel < 0.0025 &&
        recorded.speechRms < 0.0009 &&
        recorded.blob.size < 2200
      ) {
        setCanRetryLastEval(false);
        setReadingError(
          "لم يُلتقط صوت من الميكروفون. تأكد أن المايك غير مكتوم ثم أعد القراءة.",
        );
        return;
      }

      await submitEvaluation({
        audioBase64: recorded.base64,
        audioMimeType: recorded.mimeType,
        transcriptText: previewSnapshot || undefined,
        alternatives: alternativesSnapshot,
        durationMs: recorded.durationMs || elapsedDurationMs,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تعذر حفظ تسجيل الميكروفون";
      setCanRetryLastEval(false);
      setReadingError(msg);
    }
  };

  const sendChatToCoach = async (opts: {
    text?: string;
    audioBase64?: string;
    audioMimeType?: string;
  }) => {
    const cleanText = opts.text?.trim() ?? "";
    if (!cleanText && !opts.audioBase64) return;

    setIsChatSending(true);
    const pendingUserMsgId = `u-${Date.now()}`;
    if (cleanText) {
      setChatMessages((prev) => [
        ...prev,
        { id: pendingUserMsgId, role: "user", text: cleanText },
      ]);
      setChatInput("");
    }

    const lastMistakes = evaluation?.words
      .filter((w) => w.status === "wrong")
      .map((w) => ({
        word: w.cleanWord,
        spokenAs: w.spokenAs,
        tip: w.correctionTip,
      }));

    try {
      // ZERO-QUOTA FAST ANSWERS for translation, word breakdown, and mistake review!
      let localReply: string | null = null;
      if (cleanText && !opts.audioBase64 && currentLine) {
        const lowerQ = cleanText.toLowerCase();
        if (/(ترجم|معنى|كلمة بكلمة|معاني|شرح السطر)/.test(lowerQ)) {
          const breakdown = await loadWordBreakdown(currentLine.en);
          const pairs = breakdown.map((b) => `• ${b.word}: ${b.meaning}`).join("\n");
          localReply = `${currentLine.ar ? `معنى السطر:\n${currentLine.ar}\n\n` : ""}تفصيل الكلمات:\n${pairs || "اضغط أي كلمة في البطاقة لسماع نطقها."}`;
        } else if (/(أخطائي|غلط|خطأ|صحح|تصحيح)/.test(lowerQ)) {
          if (lastMistakes && lastMistakes.length > 0) {
            localReply =
              "أبرز النقاط التي تحتاج ضبطاً في قراءتك:\n" +
              lastMistakes
                .map((m) => `• ${m.word}: ${m.tip || `سُمعت كـ ${m.spokenAs}`}`)
                .join("\n");
          } else {
            localReply =
              "لا توجد أخطاء مسجلة حالياً في هذا السطر! اضغط «اقرأ بصوتك» وسأفحص كل كلمة بدقة فورية.";
          }
        } else if (/(نصيحة|تحسين|طلاقة|سريع|بطيء|نطق)/.test(lowerQ) && cleanText.length < 48) {
          localReply =
            "طريقة التدريب الأسرع:\n1. استمع للسطر بسرعة 0.7× أولاً ولاحظ نهايات الكلمات.\n2. اضغط على أي كلمة صعبة لسماعها وحدها.\n3. اقرأ بهدوء ووضوح — الميكروفون يلتقط حتى الصوت الهادئ، ثم قارن «صوتي» بالنطق الأصلي.";
        }
      }

      if (localReply) {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            role: "model" as const,
            text: localReply!,
            speakText: localReply!,
          },
        ]);
        if (currentLine) {
          markDailyRoutineStep("immersion", lang);
          const nextHistory = appendCoachHistory({
            kind: "chat",
            lang,
            storyId: selectedStoryId ?? undefined,
            storyTitleAr: activeStory?.arabic?.title || activeStory?.version.title,
            storyTitleEn: activeStory?.version.title,
            lineIndex: safeLineIndex,
            targetLine: currentLine.en,
            arabicLine: currentLine.ar,
            userSaid: cleanText,
            aiReply: localReply,
          });
          setCoachHistory(nextHistory);
        }
        return;
      }

      const data = await postCoachJson<{
        reply?: string;
        speakText?: string;
        userTranscript?: string;
      }>("/api/ai/chat", {
        lang,
        uiLang,
        message: cleanText || undefined,
        audioBase64: opts.audioBase64,
        audioMimeType: opts.audioMimeType,
        storyTitle: activeStory?.version.title,
        currentLine: currentLine?.en,
        currentArabic: currentLine?.ar,
        lastMistakes,
        history: chatMessages.map((m) => ({ role: m.role, text: m.text })),
      });

      const replyText = String(data.reply ?? "");
      const speakText = String(data.speakText ?? replyText);
      const heardUser = String(data.userTranscript ?? (cleanText || "رسالة صوتية"));

      setChatMessages((prev) => {
        const next = cleanText
          ? prev
          : [...prev, { id: pendingUserMsgId, role: "user" as const, text: heardUser }];
        return [
          ...next,
          {
            id: `m-${Date.now()}`,
            role: "model" as const,
            text: replyText,
            speakText,
          },
        ];
      });

      if (currentLine) {
        markDailyRoutineStep("immersion", lang);
        const nextHistory = appendCoachHistory({
          kind: "chat",
          lang,
          storyId: selectedStoryId ?? undefined,
          storyTitleAr: activeStory?.arabic?.title || activeStory?.version.title,
          storyTitleEn: activeStory?.version.title,
          lineIndex: safeLineIndex,
          targetLine: currentLine.en,
          arabicLine: currentLine.ar,
          userSaid: heardUser,
          aiReply: replyText,
        });
        setCoachHistory(nextHistory);
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "تعذر التواصل مع المعلم";
      toast.error(msg);
    } finally {
      setIsChatSending(false);
    }
  };

  const toggleChatVoiceRecording = async () => {
    if (isRecordingChat) {
      const rec = chatRecorderRef.current;
      const speechRec = chatSpeechRef.current;
      chatRecorderRef.current = null;
      chatSpeechRef.current = null;
      setIsRecordingChat(false);

      if (speechRec) {
        try {
          speechRec.stop();
        } catch {
          // ignore
        }
        const spokenText = chatSpeechTranscriptRef.current.trim();
        chatSpeechTranscriptRef.current = "";
        if (!spokenText) {
          toast.error("لم يُسمع صوت واضح في الميكروفون.");
          return;
        }
        await sendChatToCoach({ text: spokenText });
        return;
      }

      if (!rec) return;

      try {
        const recorded = await rec.stop();
        if (
          recorded.durationMs < 280 ||
          (!recorded.hasRealSpeech &&
            recorded.peakLevel < 0.008 &&
            recorded.speechRms < 0.0025 &&
            recorded.blob.size < 3200)
        ) {
          toast.error("لم يُسمع صوت واضح في الميكروفون. قرّب المايك وحاول مجدداً.");
          return;
        }
        await sendChatToCoach({
          audioBase64: recorded.base64,
          audioMimeType: recorded.mimeType,
        });
      } catch {
        toast.error("تعذر إرسال التسجيل الصوتي");
      }
      return;
    }

    stopAllSpeech();
    stopCoachAudio();
    try {
      const rec = await startRealMicRecorder(() => {});
      chatRecorderRef.current = rec;
      setMicPermission("granted");
      setMicDeviceLabel(rec.deviceLabel);
      setIsRecordingChat(true);
    } catch (err) {
      // Fallback to SpeechRecognition for chat voice on Android APK WebView
      let speechStarted = false;
      try {
        const SR =
          (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
          (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
        if (SR) {
          chatSpeechTranscriptRef.current = "";
          speechStarted = await new Promise<boolean>((resolve) => {
            let settled = false;
            const rec = new SR() as {
              lang: string;
              continuous: boolean;
              interimResults: boolean;
              onstart: (() => void) | null;
              onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
              onerror: (() => void) | null;
              onend: (() => void) | null;
              start: () => void;
              stop: () => void;
              abort: () => void;
            };
            rec.lang = uiLang === "ar" ? "ar-IQ" : getSpeechRecognitionLocale(uiLang);
            rec.continuous = true;
            rec.interimResults = true;
            rec.onstart = () => {
              if (!settled) {
                settled = true;
                resolve(true);
              }
            };
            rec.onresult = (ev) => {
              const parts: string[] = [];
              for (let i = 0; i < ev.results.length; i++) {
                const t = ev.results[i]?.[0]?.transcript?.trim();
                if (t) parts.push(t);
              }
              chatSpeechTranscriptRef.current = parts.join(" ");
            };
            rec.onerror = () => {
              if (!settled) {
                settled = true;
                resolve(false);
              }
            };
            rec.onend = () => {
              if (!settled) {
                settled = true;
                resolve(false);
              }
            };
            chatSpeechRef.current = rec;
            rec.start();
            window.setTimeout(() => {
              if (!settled) {
                settled = true;
                resolve(false);
              }
            }, 1500);
          });
        }
      } catch {
        speechStarted = false;
      }

      if (speechStarted) {
        setMicPermission("granted");
        setIsRecordingChat(true);
        return;
      }

      chatSpeechRef.current = null;
      const info = describeMicError(err);
      setMicPermission(info.status);
      setMicErrorInfo(info);
      toast.info(info.title, {
        description: "يمكنك كتابة سؤالك في المربع وإرساله مباشرة.",
      });
    }
  };

  const wrongWords = evaluation?.words.filter((w) => w.status === "wrong") ?? [];
  const okWordsCount = evaluation?.words.filter((w) => w.status === "ok").length ?? 0;
  const pct = storyLines.length > 0 ? Math.round(((safeLineIndex + 1) / storyLines.length) * 100) : 0;

  const liveMatchedSet = useMemo(() => {
    if (!isRecordingReading || !liveTranscriptPreview.trim() || !currentLine) {
      return new Set<number>();
    }
    return computeLiveMatchedIndices(drillWord || currentLine.en, liveTranscriptPreview, lang);
  }, [isRecordingReading, liveTranscriptPreview, currentLine, drillWord, lang]);

  const activeWordBreakdown = currentLine
    ? wordBreakdownCache[`${lang}:${currentLine.en}`] ?? []
    : [];

  return (
    <main className="mx-auto min-h-screen max-w-md px-4 pb-12 pt-4">
      {/* Unified Header */}
      <header className="flex items-center justify-between gap-2">
        <Link
          to="/"
          onClick={() => {
            stopAllSpeech();
            stopCoachAudio();
            stopUserClipAudio();
            stopAllMicRecorders();
          }}
          className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground transition active:scale-95"
          aria-label="العودة للرئيسية"
        >
          <ChevronRight className="size-4" />
        </Link>

        <div className="min-w-0 flex-1 text-center">
          <div className="flex items-center justify-center gap-1.5">
            <h1 className="truncate text-sm font-bold">المعلم الذكي للقراءة</h1>
            <span className="text-[11px] font-semibold text-primary">· جديد</span>
          </div>
          <p className="truncate text-[11px] text-muted-foreground">
            {activeStory && selectedStoryId
              ? `${langLabel} · ${activeStory.arabic?.title || activeStory.version.title}`
              : langLabel}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            aria-label="سجل المحادثات الصوتية الأخيرة"
            className="relative flex h-9 items-center gap-1 rounded-xl bg-secondary px-2.5 text-[11px] font-semibold text-foreground transition active:scale-95"
          >
            <History className="size-3.5" />
            <span>السجل</span>
            {coachHistory.length > 0 && (
              <span className="rounded-full bg-primary px-1.5 py-0.2 text-[9px] font-bold tabular-nums text-primary-foreground">
                {coachHistory.length}
              </span>
            )}
          </button>

          {selectedStoryId && (
            <button
              type="button"
              onClick={() => {
                stopAllSpeech();
                stopCoachAudio();
                stopAllMicRecorders();
                clearLastRecordingUrl();
                setSelectedStoryId(null);
              }}
              className="flex h-9 items-center rounded-xl bg-secondary px-2.5 text-[11px] font-semibold text-foreground transition active:scale-95"
            >
              القصص
            </button>
          )}
        </div>
      </header>

      {/* STEP 1: Story Selection + Recent Voice Conversations Preview */}
      {!selectedStoryId ? (
        <section className="mt-4 space-y-4">
          {micPermission === "granted" ? (
            <div className="flex items-center justify-between rounded-2xl border border-emerald-500/25 bg-emerald-500/8 px-3.5 py-2.5 text-xs">
              <span className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400">
                <Mic className="size-4 shrink-0" />
                <span>الميكروفون الحقيقي مفعّل وجاهز للقراءة</span>
              </span>
              {micDeviceLabel && (
                <span className="max-w-[140px] truncate text-[11px] text-muted-foreground">
                  {micDeviceLabel}
                </span>
              )}
            </div>
          ) : micPermission === "prompt" && !micErrorInfo ? (
            <div className="surface flex items-center justify-between gap-3 rounded-2xl border border-primary/25 p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
                  <Mic className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground">تفعيل الميكروفون</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    اضغط لطلب إذن الميكروفون عند استعدادك للقراءة
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={micActivating}
                onClick={handleActivateRealMic}
                className="flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition active:scale-95 disabled:opacity-70"
              >
                {micActivating && <Loader2 className="size-3.5 animate-spin" />}
                <span>تفعيل</span>
              </button>
            </div>
          ) : micErrorInfo ? (
            <div className="surface space-y-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/8 p-3.5">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-bold text-foreground">{micErrorInfo.title}</p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {micErrorInfo.message}
                  </p>
                  <p className="text-[11px] leading-relaxed font-medium text-foreground">
                    {micErrorInfo.solution}
                  </p>
                  {micQuickRejected && micRetryCount > 0 && (
                    <p className="rounded-xl bg-background/70 px-2.5 py-1.5 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                      منع المشغّل ظهور نافذة الإذن مجدداً ({micRetryCount}). فعّل «الميكروفون» من إعدادات الهاتف للتطبيق أو تابع بالكتابة عند فتح أي قصة.
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={micActivating}
                  onClick={handleActivateRealMic}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground transition active:scale-95 disabled:opacity-70"
                >
                  {micActivating ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="size-3.5" />
                  )}
                  <span>{micActivating ? "جارِ الفحص..." : "إعادة المحاولة"}</span>
                </button>
              </div>
            </div>
          ) : null}

          {savedStorySummary && (
            <button
              type="button"
              onClick={() => handleSelectStory(savedStorySummary.id, initialSaved.lineIndex ?? 0)}
              className="hero-card flex w-full items-center gap-3 rounded-2xl p-3 text-right transition active:scale-[0.99]"
            >
              <StoryCover
                id={savedStorySummary.id}
                title={savedStorySummary.title}
                level={savedStorySummary.level}
                alt={savedStorySummary.arabicTitle}
                lang={lang}
                variant="compact"
                className="w-12"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold text-primary">متابعة آخر قراءة</p>
                <p className="truncate text-sm font-bold">{savedStorySummary.arabicTitle}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  السطر {(initialSaved.lineIndex ?? 0) + 1} · اضغط للمتابعة
                </p>
              </div>
              <ArrowLeft className="size-4 shrink-0 text-primary" />
            </button>
          )}

          {/* Story Search + Filter + Library */}
          <div className="space-y-2.5">
            <div className="surface flex items-center gap-2 rounded-2xl px-3 py-2">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ابحث عن قصة..."
                className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
              />
            </div>

            <div className="grid grid-cols-7 gap-1" dir="ltr">
              {LEVEL_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLevelFilter(f.id)}
                  className={cn(
                    "rounded-xl py-1.5 text-[11px] font-semibold transition",
                    levelFilter === f.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {storiesLoading ? (
              <div className="mt-8 flex flex-col items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="size-5 animate-spin text-primary" />
                <span>جارِ تحميل القصص...</span>
              </div>
            ) : (
              <div className="surface divide-y divide-border overflow-hidden rounded-2xl">
                {storiesList.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectStory(s.id, 0)}
                    className="flex w-full items-center gap-3 px-3.5 py-2.5 text-right transition hover:bg-muted/40 active:bg-muted"
                  >
                    <StoryCover
                      id={s.id}
                      title={s.title}
                      level={s.level}
                      alt={s.arabicTitle}
                      lang={lang}
                      variant="compact"
                      className="w-11"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{s.arabicTitle}</span>
                      <span className="block truncate text-[11px] text-muted-foreground" dir={targetDir}>
                        {STORY_LEVEL_CODES[s.level] ?? "A1"} · {s.title}
                      </span>
                    </span>
                    <ArrowLeft className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
                {storiesList.length === 0 && (
                  <div className="p-6 text-center text-xs text-muted-foreground">
                    لا توجد قصص مطابقة.
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      ) : storyLoading || !currentLine ? (
        <div className="mt-14 flex flex-col items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span>جارِ فتح القصة...</span>
        </div>
      ) : (
        /* STEP 2: Upgraded Reading Stage + Control Dock + Evaluation */
        <section className="mt-4 space-y-3">
          {/* Unified Reading Card with Integrated Progress, Nav, & Mic Status */}
          <div className="surface overflow-hidden rounded-3xl">
            {/* Flush Top Progress Bar */}
            <div className="h-1 w-full bg-secondary">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="p-4 sm:p-5">
              {/* Compact Card Top Row: Listening Speed + Listen CTA */}
              <div className="flex items-center justify-between gap-2">
                <div
                  className="inline-flex items-center gap-0.5 rounded-xl bg-secondary/80 p-0.5"
                  dir="ltr"
                  role="group"
                  aria-label="سرعة الاستماع"
                >
                  {([0.7, 0.85, 1.0] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setListenSpeed(spd)}
                      className={cn(
                        "rounded-lg px-2 py-1 text-[10px] font-semibold tabular-nums transition",
                        listenSpeed === spd
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {spd === 1 ? "1×" : `${spd}×`}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const lineKey = `line-${currentLine.index}`;
                    if (speech.isPlaying && speech.activeKey === lineKey) {
                      stopAllSpeech();
                    } else {
                      speak(drillWord || currentLine.en, lang, listenSpeed, lineKey);
                    }
                  }}
                  className="flex h-8 items-center gap-1.5 rounded-xl bg-secondary px-3 text-[11px] font-semibold text-foreground transition active:scale-95"
                >
                  {speech.isPlaying && speech.activeKey === `line-${currentLine.index}` ? (
                    <>
                      <Square className="size-3 fill-current" /> إيقاف
                    </>
                  ) : (
                    <>
                      <Volume2 className="size-3.5" /> اسمع
                    </>
                  )}
                </button>
              </div>

              {/* Single-Word Focus Drill Banner */}
              {drillWord && (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/8 px-3 py-2 text-xs">
                  <span className="font-semibold text-foreground">
                    تدريب مركّز على كلمة:{" "}
                    <span className="font-bold text-primary" dir={targetDir}>
                      {drillWord}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDrillWord(null);
                      setEvaluation(null);
                    }}
                    className="whitespace-nowrap text-[11px] font-semibold text-primary underline underline-offset-4"
                  >
                    العودة للسطر
                  </button>
                </div>
              )}

              {/* Main Target Line with Live Karaoke Highlighting */}
              <div className="my-4">
                <p
                  dir={targetDir}
                  className={cn(
                    "flex flex-wrap gap-x-1.5 gap-y-2 text-[21px] font-semibold leading-[1.65] sm:text-2xl",
                    isRtlTarget ? "text-right" : "text-left",
                  )}
                >
                  {(drillWord ? [drillWord] : targetTokens).map((wordToken, idx) => {
                    const evalWord = evaluation?.words[idx];
                    const isWrong = evaluation ? evalWord?.status === "wrong" : false;
                    const isOk = evaluation ? evalWord?.status === "ok" : false;
                    const isLiveHit = isRecordingReading && liveMatchedSet.has(idx);

                    return (
                      <button
                        key={`${currentLine.index}-${drillWord ?? "line"}-${idx}`}
                        type="button"
                        onClick={() => {
                          const clean =
                            wordToken.replace(/^[^\p{L}\p{N}'-]+|[^\p{L}\p{N}'-]+$/gu, "") ||
                            wordToken;
                          speak(clean, lang, Math.min(listenSpeed, 0.75), `word-${idx}`);
                        }}
                        className={cn(
                          "rounded-xl px-1.5 py-0.5 transition-colors active:scale-95",
                          isLiveHit || isOk
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : isWrong
                              ? "bg-red-500/15 font-bold text-red-600 ring-1 ring-red-500/30 dark:text-red-400"
                              : "text-foreground hover:bg-muted",
                        )}
                      >
                        {wordToken}
                      </button>
                    );
                  })}
                </p>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {isRecordingReading
                    ? "تُضاء الكلمات بالأخضر فور نطقها — يلتقط الميكروفون حتى الصوت الهادئ"
                    : "اضغط أي كلمة لسماع نطقها البطيء بوضوح"}
                </p>
              </div>

              {/* Compact Line Navigation Above Arabic Translation */}
              <div className="mb-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={safeLineIndex === 0}
                  onClick={() => goToLine(safeLineIndex - 1)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-secondary/80 px-2.5 text-[11px] font-semibold text-foreground transition active:scale-95 disabled:opacity-35"
                >
                  <ChevronRight className="size-3.5" />
                  <span>السابق</span>
                </button>

                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {safeLineIndex + 1} / {storyLines.length}
                </span>

                <button
                  type="button"
                  disabled={safeLineIndex >= storyLines.length - 1}
                  onClick={() => goToLine(safeLineIndex + 1)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-secondary/80 px-2.5 text-[11px] font-semibold text-foreground transition active:scale-95 disabled:opacity-35"
                >
                  <span>التالي</span>
                  <ChevronLeft className="size-3.5" />
                </button>
              </div>

              {/* Clean Footer Strip inside Card: Translation + Word Breakdown + Auto Coach */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowArabic((s) => !s)}
                    className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground transition hover:text-foreground"
                  >
                    <Languages className="size-3.5" />
                    <span>{showArabic ? "إخفاء الترجمة" : "الترجمة"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleWordBreakdown}
                    className={cn(
                      "flex items-center gap-1 text-[11px] font-semibold transition",
                      showWordBreakdown
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span>{showWordBreakdown ? "إخفاء التفصيل" : "تفصيل الكلمات"}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setAutoVoiceCoach((v) => !v)}
                  className={cn(
                    "rounded-lg px-2 py-0.5 text-[10px] font-semibold transition",
                    autoVoiceCoach
                      ? "bg-primary/15 text-primary"
                      : "bg-secondary text-muted-foreground",
                  )}
                >
                  {autoVoiceCoach ? "نطق المعلم: تلقائي" : "نطق المعلم: يدوي"}
                </button>
              </div>

              {showArabic && currentLine.ar && (
                <p className="mt-2.5 rounded-xl bg-secondary/50 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                  {currentLine.ar}
                </p>
              )}

              {/* Zero-Quota Instant Word-by-Word Breakdown */}
              {showWordBreakdown && (
                <div className="mt-2.5 rounded-xl border border-border/70 bg-background/70 p-2.5">
                  {isLoadingBreakdown && activeWordBreakdown.length === 0 ? (
                    <div className="flex items-center justify-center gap-2 py-3 text-xs text-muted-foreground">
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>جارِ ترجمة كلمات السطر…</span>
                    </div>
                  ) : activeWordBreakdown.length > 0 ? (
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {activeWordBreakdown.map((item, idx) => (
                        <button
                          key={`${item.word}-${idx}`}
                          type="button"
                          onClick={() => speak(item.word, lang, 0.72)}
                          className="flex flex-col items-start rounded-lg bg-secondary/55 px-2.5 py-1.5 text-right transition hover:bg-secondary active:scale-95"
                        >
                          <span className="text-xs font-semibold text-foreground" dir={targetDir}>
                            {item.word}
                          </span>
                          <span className="mt-0.5 text-[10px] text-muted-foreground">
                            {item.meaning}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="py-2 text-center text-[11px] text-muted-foreground">
                      لم تتوفر ترجمة مفردات لهذا السطر.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Cohesive Interactive Control Dock Below the Line */}
          {!isRecordingReading ? (
            <div className="space-y-2.5">
              <div className="flex items-stretch gap-2">
                <button
                  type="button"
                  disabled={isAnalyzingReading}
                  onClick={() => void startReadingRecording()}
                  className="flex min-h-[48px] flex-[2.1] items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-sm transition active:scale-[0.98] disabled:opacity-65"
                >
                  {isAnalyzingReading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      <span>جارِ التحليل...</span>
                    </>
                  ) : (
                    <>
                      <Mic className="size-4" />
                      <span>
                        {drillWord
                          ? `اقرأ كلمة «${drillWord}»`
                          : evaluation
                            ? "اقرأ مجدداً"
                            : "اضغط واقرأ بصوتك"}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isAnalyzingReading}
                  onClick={() => setChatOpen(true)}
                  className="surface relative flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-2xl px-3 text-xs font-bold text-foreground transition active:scale-[0.98] disabled:opacity-60"
                >
                  <MessageCircle className="size-4 text-primary" />
                  <span>اسأل المعلم</span>
                  {chatMessages.length > 0 && (
                    <span className="tabular-nums text-[10px] text-primary">
                      ({chatMessages.length})
                    </span>
                  )}
                </button>
              </div>

              {/* Exact Mic Diagnostic Card & Retry (Only shown when mic fails/refused) */}
              {micErrorInfo && (
                <div className="surface animate-rise space-y-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/8 p-3.5">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs font-bold text-foreground">{micErrorInfo.title}</p>
                      <p className="text-[11px] leading-relaxed text-muted-foreground">
                        {micErrorInfo.message}
                      </p>
                      <p className="text-[11px] leading-relaxed font-medium text-foreground">
                        {micErrorInfo.solution}
                      </p>
                      {micQuickRejected && micRetryCount > 0 && (
                        <p className="rounded-xl bg-background/75 px-2.5 py-1.5 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                          حظر المشغّل نافذة الإذن المسبقة ({micRetryCount}). فعّل إذن الميكروفون للتطبيق من إعدادات الجهاز أو استخدم المتابعة بالكتابة أدناه.
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={micActivating || isAnalyzingReading}
                    onClick={handleActivateRealMic}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground transition active:scale-[0.98] disabled:opacity-60"
                  >
                    {micActivating ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="size-3.5 shrink-0" />
                    )}
                    <span>{micActivating ? "جارِ الفحص..." : "إعادة المحاولة"}</span>
                  </button>
                </div>
              )}

              {/* Always-available Typing Mode toggle */}
              <div className="flex items-center justify-center pt-0.5">
                <button
                  type="button"
                  onClick={() => setManualTextMode((m) => !m)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-primary underline underline-offset-4"
                >
                  <Keyboard className="size-3.5" />
                  <span>{manualTextMode ? "إخفاء المتابعة بالكتابة" : "المتابعة بالكتابة"}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Live Active Recording Studio Bar (Whisper-Sensitive) */
            <div className="surface animate-rise space-y-3 rounded-3xl border border-primary/25 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-semibold text-primary">
                  <Mic className="size-3.5" />
                  <span>
                    {liveTranscriptPreview || liveRms > 0.0025
                      ? "يلتقط صوتك بوضوح عالٍ..."
                      : recordingSeconds >= 3
                        ? "جاهز — تكلّم ولو بصوت هادئ..."
                        : "اقرأ الآن بحرية..."}
                  </span>
                </span>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground" dir="ltr">
                  {formatTimer(recordingSeconds)}
                </span>
              </div>

              {/* Whisper-Sensitive AnalyserNode Bars */}
              <div className="flex h-8 items-end justify-center gap-1 rounded-xl bg-secondary/60 px-3 py-1.5" dir="ltr">
                {liveBars.map((val, i) => (
                  <span
                    key={i}
                    className="w-1.5 rounded-full bg-primary transition-[height] duration-75"
                    style={{ height: `${Math.round(val * 100)}%` }}
                  />
                ))}
              </div>

              {liveTranscriptPreview && (
                <p
                  dir={targetDir}
                  className={cn(
                    "rounded-xl bg-secondary/50 px-3 py-2 text-xs font-medium text-foreground",
                    isRtlTarget ? "text-right" : "text-left",
                  )}
                >
                  {liveTranscriptPreview}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={finishReadingAndEvaluate}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-sm font-bold text-white shadow-sm transition active:scale-[0.98]"
                >
                  <CheckCircle2 className="size-4" />
                  <span>تم، حلّل صوتي الآن</span>
                </button>
                <button
                  type="button"
                  onClick={cancelReadingRecording}
                  className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-muted-foreground transition active:scale-95"
                  aria-label="إلغاء التسجيل"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>
          )}

          {/* Complete Non-Blocking Typing Mode */}
          {manualTextMode && !isRecordingReading && (
            <div className="surface space-y-2 overflow-hidden rounded-2xl border border-border/80 p-3">
              <div className="flex min-w-0 items-center gap-2">
                <input
                  type="text"
                  dir={targetDir}
                  value={manualReadingText}
                  onChange={(e) => setManualReadingText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && manualReadingText.trim() && !isAnalyzingReading) {
                      e.preventDefault();
                      void submitEvaluation({ transcriptText: manualReadingText.trim() });
                    }
                  }}
                  placeholder="اكتب الجملة كما تقرأها أو استخدم إملاء الكيبورد..."
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                />
                <button
                  type="button"
                  disabled={isAnalyzingReading || !manualReadingText.trim()}
                  onClick={() =>
                    submitEvaluation({
                      transcriptText: manualReadingText.trim(),
                    })
                  }
                  className="min-h-[44px] shrink-0 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground disabled:opacity-50"
                >
                  تدقيق
                </button>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                يعمل هذا الخيار بشكل كامل بدون ميكروفون: اكتب الجملة أو استخدم زر الإملاء في لوحة المفاتيح ثم اضغط «تدقيق».
              </p>
            </div>
          )}

          {readingError && (
            <div className="surface animate-rise space-y-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs">
              <div className="flex items-start gap-2 text-amber-800 dark:text-amber-200">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <p className="leading-relaxed font-medium">{readingError}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {canRetryLastEval && lastEvalPayloadRef.current && (
                  <button
                    type="button"
                    disabled={isAnalyzingReading}
                    onClick={() => {
                      if (lastEvalPayloadRef.current) {
                        void submitEvaluation(lastEvalPayloadRef.current);
                      }
                    }}
                    className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground transition active:scale-[0.98] disabled:opacity-60"
                  >
                    <RefreshCw className="size-3.5" />
                    <span>إعادة تحليل نفس الصوت</span>
                  </button>
                )}
                {lastRecordingUrl && (
                  <button
                    type="button"
                    onClick={togglePlayOwnRecording}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-secondary px-3 text-xs font-semibold text-foreground transition active:scale-[0.98]"
                  >
                    {isPlayingUserClip ? (
                      <>
                        <Square className="size-3 fill-current" /> إيقاف
                      </>
                    ) : (
                      <>
                        <Play className="size-3 fill-current" /> استمع لتسجيلي
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Structured Pronunciation Audit & Correction Card */}
          {evaluation && (
            <div className="surface animate-rise space-y-3 rounded-3xl p-4">
              {/* Clean Unboxed Diagnostic Metrics Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold tabular-nums">
                    <span
                      className={cn(
                        evaluation.accuracyPct >= 85
                          ? "text-emerald-600 dark:text-emerald-400"
                          : evaluation.accuracyPct >= 50
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-red-600 dark:text-red-400",
                      )}
                    >
                      الدقة {evaluation.accuracyPct}%
                    </span>
                    <span className="text-muted-foreground/50">·</span>
                    <span className="text-foreground">
                      {okWordsCount}/{evaluation.words.length} كلمة
                    </span>
                    {evaluation.wpm && (
                      <>
                        <span className="text-muted-foreground/50">·</span>
                        <span className="font-medium text-muted-foreground">
                          {evaluation.wpm} كلمة/د
                        </span>
                      </>
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {wrongWords.length === 0
                      ? "نطق سليم ومطابق تماماً"
                      : `${wrongWords.length} ${wrongWords.length === 1 ? "كلمة تحتاج ضبطاً" : "كلمات تحتاج ضبطاً"}`}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {lastRecordingUrl && (
                    <button
                      type="button"
                      onClick={togglePlayOwnRecording}
                      className="flex h-8 items-center gap-1 rounded-xl bg-secondary px-2.5 text-[11px] font-semibold text-foreground transition active:scale-95"
                    >
                      {isPlayingUserClip ? (
                        <>
                          <Square className="size-3 fill-current" /> إيقاف
                        </>
                      ) : (
                        <>
                          <Play className="size-3 fill-current" /> صوتي
                        </>
                      )}
                    </button>
                  )}

                  {isCoachSpeaking ||
                  isCoachTtsLoading ||
                  (speech.isPlaying && (speech.activeKey?.startsWith("coach-") ?? false)) ? (
                    <button
                      type="button"
                      onClick={stopCoachAudio}
                      className="flex h-8 items-center gap-1 rounded-xl bg-primary/15 px-3 text-[11px] font-semibold text-primary"
                    >
                      {isCoachTtsLoading ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Square className="size-3 fill-current" />
                      )}
                      <span>{isCoachTtsLoading ? "تحضير..." : "إيقاف"}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        playCoachVoice(evaluation.speakSummary || evaluation.tutorFeedback)
                      }
                      className="flex h-8 items-center gap-1 rounded-xl bg-secondary px-3 text-[11px] font-semibold text-foreground transition active:scale-95"
                    >
                      <Volume2 className="size-3.5" /> المعلم
                    </button>
                  )}
                </div>
              </div>

              {/* Literal Hearing + Concise Feedback Grid */}
              <div className="grid gap-2">
                <div className="rounded-2xl bg-secondary/65 px-3.5 py-2.5">
                  <span className="block text-[10px] font-semibold text-muted-foreground">
                    ما التقطه الميكروفون من صوتك:
                  </span>
                  <p className="mt-0.5 text-xs font-semibold text-foreground" dir="auto">
                    {evaluation.heardText || "—"}
                  </p>
                </div>

                {evaluation.tutorFeedback && (
                  <div className="rounded-2xl bg-primary/8 px-3.5 py-2.5">
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-primary">
                      <Sparkles className="size-3" />
                      توجيه المعلم:
                    </span>
                    <p className="mt-0.5 text-xs leading-relaxed text-foreground" dir="auto">
                      {evaluation.tutorFeedback}
                    </p>
                  </div>
                )}
              </div>

              {/* Word Corrections with Single-Word Focus Drill */}
              {wrongWords.length > 0 && (
                <div className="divide-y divide-border/60 rounded-2xl border border-red-500/20 bg-red-500/5 px-3">
                  {wrongWords.map((w) => (
                    <div
                      key={`${currentLine.index}-wrong-${w.index}`}
                      className="py-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <span className="text-sm font-bold text-red-600 dark:text-red-400" dir={targetDir}>
                            {w.cleanWord}
                          </span>
                          {w.errorType && w.errorType !== "none" && (
                            <span className="text-[11px] font-medium text-red-600/80 dark:text-red-400/85">
                              · {ERROR_TYPE_LABELS[w.errorType]}
                            </span>
                          )}
                          {(() => {
                            const cleanPron =
                              w.phoneticArabic ||
                              formatReadablePron(w.ipa, w.cleanWord, lang);
                            return cleanPron ? (
                              <span className="text-[11px] font-semibold text-muted-foreground" dir="auto">
                                اللفظ: {cleanPron}
                              </span>
                            ) : null;
                          })()}
                        </div>
                        <div className="flex items-center gap-1">
                          {!drillWord && (
                            <button
                              type="button"
                              onClick={() => void startReadingRecording(w.cleanWord)}
                              className="h-7 whitespace-nowrap rounded-lg bg-background px-2 text-[10px] font-semibold text-foreground transition hover:bg-secondary active:scale-95"
                            >
                              تدرّب عليها
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => speak(w.cleanWord, lang, 0.68)}
                            className="grid size-7 place-items-center rounded-lg bg-background text-foreground transition active:scale-95"
                            aria-label={`استمع لنطق ${w.cleanWord}`}
                          >
                            <Volume2 className="size-3.5" />
                          </button>
                          <MarkDifficultButton
                            item={{
                              kind: "word",
                              lang,
                              target: w.cleanWord,
                              meaningAr: w.phoneticArabic || w.correctionTip || "كلمة من القصة",
                              pron: w.phoneticArabic,
                              exampleEn: currentLine.en,
                              noteAr: w.correctionTip,
                              sourceType: "story",
                              sourceLabelAr: activeStory?.arabic?.title || activeStory?.version.title,
                              sourceUrl: "/ai-coach",
                            }}
                          />
                        </div>
                      </div>

                      {w.spokenAs && (
                        <p className="mt-1 text-[11px] text-muted-foreground" dir="auto">
                          التُقطت كـ: <span className="font-semibold text-foreground">{w.spokenAs}</span>
                          {w.phoneticArabic ? (
                            <>
                              {" · "}المقاطع:{" "}
                              <span className="font-mono font-semibold text-foreground" dir="ltr">
                                {w.phoneticArabic}
                              </span>
                            </>
                          ) : null}
                        </p>
                      )}
                      {w.correctionTip && (
                        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground" dir="auto">
                          {w.correctionTip}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void startReadingRecording()}
                  className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-secondary text-xs font-semibold text-foreground transition active:scale-98"
                >
                  <RotateCcw className="size-3.5" /> أعد القراءة
                </button>
                {drillWord ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDrillWord(null);
                      setEvaluation(null);
                    }}
                    className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary text-xs font-semibold text-primary-foreground transition active:scale-98"
                  >
                    <span>العودة للسطر الكامل</span>
                  </button>
                ) : safeLineIndex < storyLines.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => goToLine(safeLineIndex + 1)}
                    className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary text-xs font-semibold text-primary-foreground transition active:scale-98"
                  >
                    <span>السطر التالي</span>
                    <ChevronLeft className="size-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Slide-up Ask Coach Sheet */}
      {chatOpen && selectedStoryId && currentLine && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-background/70 backdrop-blur-sm"
          onClick={() => setChatOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface mx-auto flex max-h-[82vh] w-full max-w-md animate-rise flex-col rounded-t-3xl"
          >
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-muted-foreground/40" />
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold">اسأل معلم القراءة</h2>
                <p className="truncate text-[11px] text-muted-foreground" dir={targetDir}>
                  {currentLine.en}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                aria-label="إغلاق"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
              {chatMessages.length === 0 && (
                <div className="space-y-2.5">
                  <p className="rounded-2xl bg-secondary/70 p-3 text-xs leading-relaxed text-muted-foreground">
                    اختر سؤالاً سريعاً أدناه أو اسأل عن أي كلمة أو قاعدة في هذا السطر:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "ترجم السطر كلمة بكلمة",
                      "اشرح أخطائي في هذا السطر",
                      "نصيحة لتحسين النطق والطلاقة",
                    ].map((quickQ) => (
                      <button
                        key={quickQ}
                        type="button"
                        disabled={isChatSending}
                        onClick={() => void sendChatToCoach({ text: quickQ })}
                        className="rounded-xl border border-border bg-background px-3 py-1.5 text-[11px] font-semibold text-foreground transition hover:bg-secondary active:scale-95"
                      >
                        {quickQ}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
                    msg.role === "user"
                      ? "mr-8 bg-primary text-primary-foreground"
                      : "ml-8 bg-secondary text-foreground",
                  )}
                  dir="auto"
                >
                  <p>{msg.text}</p>
                  {msg.role === "model" && (
                    <button
                      type="button"
                      onClick={() => playCoachVoice(msg.speakText || msg.text)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-primary underline"
                    >
                      <Volume2 className="size-3" /> استمع للرد
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 border-t border-border p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <button
                type="button"
                disabled={isChatSending}
                onClick={toggleChatVoiceRecording}
                className={cn(
                  "flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold transition",
                  isRecordingChat
                    ? "bg-red-600 text-white"
                    : "bg-secondary text-foreground",
                )}
              >
                <Mic className="size-4" />
                <span>{isRecordingChat ? "أرسل" : "صوت"}</span>
              </button>

              <input
                type="text"
                value={chatInput}
                disabled={isChatSending || isRecordingChat}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendChatToCoach({ text: chatInput });
                  }
                }}
                placeholder="اكتب سؤالك هنا..."
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
              />

              <button
                type="button"
                disabled={isChatSending || !chatInput.trim()}
                onClick={() => sendChatToCoach({ text: chatInput })}
                className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground disabled:opacity-40"
                aria-label="إرسال"
              >
                {isChatSending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Recent Voice Sessions History & Review Sheet */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-background/75 backdrop-blur-sm"
          onClick={() => setHistoryOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface mx-auto flex max-h-[86vh] w-full max-w-md animate-rise flex-col rounded-t-3xl"
          >
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-muted-foreground/40" />

            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <h2 className="text-sm font-bold">سجل المحادثات الصوتية الأخيرة</h2>
                <p className="text-[11px] text-muted-foreground">
                  راجع الجمل التي تدربت عليها ونطقها الصحيح
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {coachHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCoachHistory(clearCoachHistory(lang));
                      toast.success("تم مسح السجل");
                    }}
                    className="rounded-lg bg-secondary px-2.5 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                  >
                    مسح الكل
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="إغلاق"
                  className="grid size-8 place-items-center rounded-full bg-muted"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 px-4 pt-3">
              {[
                { id: "all" as const, label: "الكل" },
                { id: "reading" as const, label: "تقييم القراءة" },
                { id: "chat" as const, label: "أسئلة الذكاء" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHistoryFilter(tab.id)}
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-semibold transition",
                    historyFilter === tab.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {filteredHistory.length === 0 ? (
                <div className="py-12 text-center">
                  <History className="mx-auto size-8 text-muted-foreground/50" />
                  <p className="mt-2 text-xs font-semibold text-foreground">
                    لا توجد محادثات مسجلة بعد
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    اقرأ أي سطر بصوتك أو اسأل المعلم ليظهر هنا للمراجعة السريعة.
                  </p>
                </div>
              ) : (
                filteredHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-border/80 bg-background/70 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {entry.kind === "reading" && typeof entry.accuracyPct === "number" ? (
                          <span
                            className={cn(
                              "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums",
                              entry.accuracyPct >= 85
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                                : "bg-amber-500/15 text-amber-700 dark:text-amber-400",
                            )}
                          >
                            {entry.accuracyPct}%
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary">
                            سؤال للمعلم
                          </span>
                        )}
                        <span className="truncate text-[11px] font-medium text-muted-foreground">
                          {entry.storyTitleAr || "قصة"}
                          {typeof entry.lineIndex === "number" ? ` · سطر ${entry.lineIndex + 1}` : ""}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-[10px] text-muted-foreground">
                          {formatRelativeArabicTime(entry.createdAt)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCoachHistory(removeCoachHistoryItem(entry.id, lang))}
                          aria-label="حذف السجل"
                          className="text-muted-foreground hover:text-red-500"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Target Sentence + Listen */}
                    <div className="flex items-start justify-between gap-2 rounded-xl bg-secondary/50 px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p
                          dir={RTL_LANGS.has(entry.lang || lang) ? "rtl" : "ltr"}
                          className={cn(
                            "text-xs font-semibold leading-relaxed text-foreground",
                            RTL_LANGS.has(entry.lang || lang) ? "text-right" : "text-left",
                          )}
                        >
                          {entry.targetLine}
                        </p>
                        {entry.arabicLine && (
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {entry.arabicLine}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => speak(entry.targetLine, entry.lang || lang, 0.85, `hist-modal-${entry.id}`)}
                        aria-label="استمع للجملة"
                        className="grid size-7 shrink-0 place-items-center rounded-lg bg-background text-foreground shadow-sm transition active:scale-95"
                      >
                        <Volume2 className="size-3.5" />
                      </button>
                    </div>

                    {entry.userSaid && (
                      <p className="text-[11px] text-muted-foreground" dir="auto">
                        <span className="font-semibold text-foreground">
                          {entry.kind === "reading" ? "ما سُمِع منك: " : "سؤالك: "}
                        </span>
                        {entry.userSaid}
                      </p>
                    )}

                    {entry.aiReply && (
                      <p className="text-[11px] leading-relaxed text-muted-foreground" dir="auto">
                        <span className="font-semibold text-primary">المعلم: </span>
                        {entry.aiReply}
                      </p>
                    )}

                    {entry.wrongWords && entry.wrongWords.length > 0 && (
                      <div
                        className="flex flex-wrap gap-1.5 pt-0.5"
                        dir={RTL_LANGS.has(entry.lang || lang) ? "rtl" : "ltr"}
                      >
                        {entry.wrongWords.map((ww, wi) => (
                          <button
                            key={`${entry.id}-w-${wi}`}
                            type="button"
                            onClick={() => speak(ww.word, entry.lang || lang, 0.72)}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-500/12 px-2 py-0.5 text-[10px] font-bold text-red-600 dark:text-red-400"
                          >
                            <Volume2 className="size-2.5" />
                            <span>{ww.word}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {entry.storyId && (
                      <div className="flex justify-end pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleSelectStory(entry.storyId!, entry.lineIndex ?? 0)}
                          className="rounded-xl bg-secondary px-3 py-1 text-[11px] font-semibold text-foreground transition active:scale-95"
                        >
                          افتح هذا السطر للتدريب
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

    </main>
  );
}
