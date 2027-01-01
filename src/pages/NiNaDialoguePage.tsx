import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookMarked,
  CheckCheck,
  ChevronRight,
  Keyboard,
  Loader2,
  Lock,
  MessageSquareText,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Volume2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { NiRobot } from "../components/NiRobot";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { markDailyRoutineStep } from "../lib/dailyRoutine";
import { buildNiContext, type NiMood } from "../lib/niCompanion";
import { usePlacementResult } from "../lib/placement";
import { getLangInfo, getLocalizedLangName, speak, stopAllSpeech, usePrefs } from "../lib/prefs";
import { RTL_LANGS } from "../lib/questions";
import { describeMicError } from "../lib/realMicRecorder";
import { addOrUpdateReviewItem } from "../lib/reviewStore";
import { cn } from "../lib/utils";

type LivePartner = "ni" | "na" | "duo";
type LiveLevelMode = "auto" | "beginner" | "intermediate" | "advanced";
type LiveCallStyle = "educational" | "comedy";
type LiveDialect = "iraqi" | "egyptian" | "gulf" | "levantine" | "mix";
type LiveCardCategory =
  | "phrase"
  | "correction"
  | "grammar_tip"
  | "slang_joke"
  | "pronunciation";
type CallPhase = "setup" | "connecting" | "speaking" | "listening" | "thinking" | "summary";
type CardFilter = "all" | LiveCardCategory;

interface LessonCardItem {
  id: string;
  category: LiveCardCategory;
  stepTitle?: string;
  wrongExample?: string;
  phrase: string;
  meaningAr: string;
  phoneticAr?: string;
  tipAr?: string;
  correctionAr?: string;
  speaker: "ni" | "na";
  mood?: NiMood;
}

interface TranscriptTurn {
  id: string;
  role: "user" | "model";
  text: string;
}

const CALL_STYLE_STORAGE_KEY = "nearfa.callStyle.v2";
const DIALECT_STORAGE_KEY = "nearfa.callDialect";

const DIALECTS: Array<{ id: LiveDialect; label: string; shortLabel: string }> = [
  { id: "iraqi", label: "عراقية", shortLabel: "عراقية" },
  { id: "egyptian", label: "مصرية", shortLabel: "مصرية" },
  { id: "gulf", label: "خليجية", shortLabel: "خليجية" },
  { id: "levantine", label: "شامية", shortLabel: "شامية" },
  { id: "mix", label: "مكس عربي", shortLabel: "مكس" },
];

const TOPICS = [
  { id: "any", label: "موضوع مفتوح" },
  { id: "daily", label: "سوالف يومية" },
  { id: "travel", label: "سفر ومطار" },
  { id: "work", label: "عمل ومقابلة" },
  { id: "study", label: "دراسة وتقنية" },
  { id: "story", label: "تمثيل مشهد" },
  { id: "science", label: "معلومات وغرائب" },
];

const LEVEL_MODES: Array<{ id: LiveLevelMode; label: string }> = [
  { id: "auto", label: "تلقائي" },
  { id: "beginner", label: "مبتدئ" },
  { id: "intermediate", label: "متوسط" },
  { id: "advanced", label: "متقدم" },
];

interface QuickPrompt {
  label: string;
  prompt: string;
}

const QUICK_PROMPTS: QuickPrompt[] = [
  {
    label: "مشهد واقعي",
    prompt: "ابدأ فوراً بمشهد تمثيلي قصير من الحياة اليومية وخليني أرد عليك باللغة.",
  },
  {
    label: "حجي الشارع",
    prompt: "علمني عبارة طبيعية يقولها أهل اللغة بالشارع بدلاً من الأسلوب الرسمي.",
  },
  {
    label: "سر النطق",
    prompt: "أعطني حيلة نطق سريعة أو ربط كلمات يحسن نطقي فوراً.",
  },
  {
    label: "تحدي سريع",
    prompt: "اسألني سؤالاً مفاجئاً وأعطني فرصة أجاوبك بسرعة.",
  },
];

const CATEGORY_META: Record<LiveCardCategory, { label: string; accentClass: string }> = {
  phrase: { label: "عبارة", accentClass: "text-primary" },
  correction: { label: "تصحيح", accentClass: "text-emerald-600 dark:text-emerald-400" },
  slang_joke: { label: "تعبير شارع", accentClass: "text-amber-600 dark:text-amber-400" },
  grammar_tip: { label: "قاعدة", accentClass: "text-sky-600 dark:text-sky-400" },
  pronunciation: { label: "نطق", accentClass: "text-violet-600 dark:text-violet-400" },
};

const INITIAL_BARS = new Array(10).fill(0.12);

function readStoredCallStyle(): LiveCallStyle {
  if (typeof window === "undefined") return "comedy";
  try {
    return window.localStorage.getItem(CALL_STYLE_STORAGE_KEY) === "educational"
      ? "educational"
      : "comedy";
  } catch {
    return "comedy";
  }
}

function readStoredDialect(): LiveDialect {
  if (typeof window === "undefined") return "iraqi";
  try {
    const raw = window.localStorage.getItem(DIALECT_STORAGE_KEY);
    if (
      raw === "iraqi" ||
      raw === "egyptian" ||
      raw === "gulf" ||
      raw === "levantine" ||
      raw === "mix"
    ) {
      return raw;
    }
    return "iraqi";
  } catch {
    return "iraqi";
  }
}

function formatCallDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function downsampleTo16kPcmBase64(
  input: Float32Array,
  sourceRate: number,
  muteSilence = false,
): {
  base64: string;
  rms: number;
} {
  let sumSq = 0;
  for (let i = 0; i < input.length; i++) {
    sumSq += input[i] * input[i];
  }
  const rms = Math.sqrt(sumSq / Math.max(1, input.length));

  const targetRate = 16000;
  const newLen =
    Math.abs(sourceRate - targetRate) < 100
      ? input.length
      : Math.max(1, Math.floor(input.length / (sourceRate / targetRate)));

  if (muteSilence) {
    const zeroBytes = new Uint8Array(newLen * 2);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < zeroBytes.length; i += chunk) {
      binary += String.fromCharCode(...zeroBytes.subarray(i, i + chunk));
    }
    return { base64: btoa(binary), rms };
  }

  let samples: Float32Array;
  if (Math.abs(sourceRate - targetRate) < 100) {
    samples = input;
  } else {
    const ratio = sourceRate / targetRate;
    samples = new Float32Array(newLen);
    for (let i = 0; i < newLen; i++) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = input[idx] ?? 0;
      const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
      samples[i] = s0 + (s1 - s0) * frac;
    }
  }

  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    pcm[i] = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
  }

  const bytes = new Uint8Array(pcm.buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return { base64: btoa(binary), rms };
}

function decodeBase64ToUint8Array(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function mergeTranscriptChunk(prev: string, incoming: string): string {
  if (!incoming) return prev;
  if (!prev) return incoming.trimStart();
  const trimmedIncoming = incoming.trim();
  if (
    trimmedIncoming &&
    trimmedIncoming.startsWith(prev.trim()) &&
    trimmedIncoming.length >= prev.trim().length
  ) {
    return trimmedIncoming;
  }
  return `${prev}${incoming}`.replace(/ {2,}/g, " ");
}

function normalizeCategory(
  raw: unknown,
  hasCorrection: boolean,
  style: LiveCallStyle,
): LiveCardCategory {
  if (
    raw === "phrase" ||
    raw === "correction" ||
    raw === "grammar_tip" ||
    raw === "slang_joke" ||
    raw === "pronunciation"
  ) {
    return raw;
  }
  if (hasCorrection) return "correction";
  return style === "comedy" ? "slang_joke" : "phrase";
}

function inferLiveMoodsFromChunk(
  text: string,
  style: LiveCallStyle,
): { ni: NiMood; na: NiMood } | null {
  const lower = text.toLowerCase();
  if (/ههه|haha|hehe|ضحك|تموت/i.test(lower)) {
    return { ni: "laugh", na: "laugh" };
  }
  if (/عاااد|ميكروفون|لااا|ولك|صدمة|شسويت|طوارئ/i.test(lower)) {
    return { ni: "scold", na: "dramatic" };
  }
  if (/اوكف|لحظة|مستحيل|شنو ها/i.test(lower)) {
    return { ni: "shout", na: "laugh" };
  }
  if (/هوووهو|عاشت|برافو|وحش|عفيه|واو|أسطورة|بطل|كفو|تجنن/i.test(lower)) {
    return { ni: "cheer", na: "highfive" };
  }
  if (/مشهد|تخيل|مثلاً|كافيه|مطار/i.test(lower)) {
    return { ni: "dance", na: "happy" };
  }
  if (style === "comedy" && /[؟?]/.test(lower)) {
    return { ni: "laugh", na: "cheer" };
  }
  return null;
}

export function NiNaDialoguePage() {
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
          <h1 className="mt-3 text-xl font-bold text-foreground">المكالمة الصوتية مع Ni و NA</h1>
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
  return <NiNaDialogueInner />;
}

function NiNaDialogueInner() {
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const langInfo = getLangInfo(lang);
  const localizedLangName = getLocalizedLangName(lang, prefs.uiLang);
  const isRtlTarget = RTL_LANGS.has(lang);
  const targetDir = isRtlTarget ? "rtl" : "ltr";
  const placementResult = usePlacementResult(lang);
  const { profile } = useAuth();

  const [partner, setPartner] = useState<LivePartner>("duo");
  const [levelMode, setLevelMode] = useState<LiveLevelMode>("auto");
  const [callStyle, setCallStyle] = useState<LiveCallStyle>(() => readStoredCallStyle());
  const [dialect, setDialect] = useState<LiveDialect>(() => readStoredDialect());
  const [topic, setTopic] = useState<string>("any");
  const [customTopic, setCustomTopic] = useState<string>("");

  const [phase, setPhase] = useState<CallPhase>("setup");
  const [notebookOpenMobile, setNotebookOpenMobile] = useState<boolean>(false);
  const [optionsOpen, setOptionsOpen] = useState<boolean>(false);
  const [cardFilter, setCardFilter] = useState<CardFilter>("all");
  const [micMuted, setMicMuted] = useState<boolean>(false);
  const [micReady, setMicReady] = useState<boolean>(false);
  const [showTranscript, setShowTranscript] = useState<boolean>(true);
  const [showSummaryTranscript, setShowSummaryTranscript] = useState<boolean>(false);
  const [typingOpen, setTypingOpen] = useState<boolean>(false);
  const [typedReply, setTypedReply] = useState<string>("");

  const [callSeconds, setCallSeconds] = useState<number>(0);
  const [lastCallSeconds, setLastCallSeconds] = useState<number>(0);
  const [niMood, setNiMood] = useState<NiMood>("wave");
  const [naMood, setNaMood] = useState<NiMood>("happy");
  const [activeCardSpeaker, setActiveCardSpeaker] = useState<"ni" | "na">("ni");
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [liveUserDraft, setLiveUserDraft] = useState<string>("");
  const [liveAiDraft, setLiveAiDraft] = useState<string>("");
  const [cards, setCards] = useState<LessonCardItem[]>([]);
  const [callError, setCallError] = useState<string | null>(null);
  const [liveBars, setLiveBars] = useState<number[]>(INITIAL_BARS);

  // Refs for real-time audio callbacks (zero stale closures)
  const inCallRef = useRef<boolean>(false);
  const micMutedRef = useRef<boolean>(false);
  const micSilenceGuardUntilRef = useRef<number>(0);
  const callStyleRef = useRef<LiveCallStyle>(callStyle);
  const dialectRef = useRef<LiveDialect>(dialect);
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const barTickRef = useRef<number>(0);
  const speechHangoverRef = useRef<number>(0);
  const thinkingWatchdogRef = useRef<number | null>(null);

  const liveUserDraftRef = useRef<string>("");
  const liveAiDraftRef = useRef<string>("");
  const cardsRef = useRef<LessonCardItem[]>([]);
  const turnsRef = useRef<TranscriptTurn[]>([]);
  const callSecondsRef = useRef<number>(0);

  const clearThinkingWatchdog = useCallback(() => {
    if (thinkingWatchdogRef.current !== null) {
      window.clearTimeout(thinkingWatchdogRef.current);
      thinkingWatchdogRef.current = null;
    }
  }, []);

  const enterThinkingState = useCallback(() => {
    setPhase("thinking");
    clearThinkingWatchdog();
    thinkingWatchdogRef.current = window.setTimeout(() => {
      thinkingWatchdogRef.current = null;
      if (!inCallRef.current) return;
      if (activeSourcesRef.current.size > 0) return;
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        setCallError("انقطع الاتصال مؤقتاً — اضغط إعادة لفتح الخط.");
      }
      setPhase("listening");
      setNiMood("idle");
      setNaMood("idle");
    }, 4500);
  }, [clearThinkingWatchdog]);

  useEffect(() => {
    micMutedRef.current = micMuted;
  }, [micMuted]);

  useEffect(() => {
    callStyleRef.current = callStyle;
    try {
      window.localStorage.setItem(CALL_STYLE_STORAGE_KEY, callStyle);
    } catch {
      // ignore
    }
  }, [callStyle]);

  useEffect(() => {
    dialectRef.current = dialect;
    try {
      window.localStorage.setItem(DIALECT_STORAGE_KEY, dialect);
    } catch {
      // ignore
    }
  }, [dialect]);

  useEffect(() => {
    cardsRef.current = cards;
  }, [cards]);

  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);

  useEffect(() => {
    callSecondsRef.current = callSeconds;
  }, [callSeconds]);

  const autoDetectedCefr = useMemo(() => {
    if (placementResult?.cefrCode) {
      return `${placementResult.cefrCode} · ${placementResult.levelName}`;
    }
    const ctx = buildNiContext(lang);
    return `${ctx.levelCode || "A1"} · ${ctx.levelName || "تأسيسي"}`;
  }, [lang, placementResult]);

  // Call timer + study activity pulse
  useEffect(() => {
    if (phase === "setup" || phase === "summary") return;
    window.dispatchEvent(new Event("nearfa-learning-pulse"));
    const id = window.setInterval(() => {
      setCallSeconds((s) => {
        const next = s + 1;
        if (next % 10 === 0) {
          window.dispatchEvent(new Event("nearfa-learning-pulse"));
          markDailyRoutineStep("immersion", lang);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [lang, phase]);

  const clearScheduledAudio = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const stopMicPipeline = useCallback(() => {
    if (processorRef.current) {
      try {
        processorRef.current.onaudioprocess = null;
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      mediaStreamRef.current = null;
    }
    if (inputCtxRef.current && inputCtxRef.current.state !== "closed") {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    setMicReady(false);
    setLiveBars(INITIAL_BARS);
  }, []);

  const teardownConnection = useCallback(() => {
    inCallRef.current = false;
    clearThinkingWatchdog();
    stopAllSpeech();
    clearScheduledAudio();
    stopMicPipeline();

    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "close" }));
        }
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onerror = null;
        wsRef.current.onclose = null;
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    if (outputCtxRef.current && outputCtxRef.current.state !== "closed") {
      void outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    setMicMuted(false);
    setOptionsOpen(false);
    setNotebookOpenMobile(false);
    setCallError(null);
  }, [clearScheduledAudio, clearThinkingWatchdog, stopMicPipeline]);

  const endCall = useCallback(
    (showSummaryIfUseful = false) => {
      const elapsed = callSecondsRef.current;
      const hadSubstantiveSession =
        showSummaryIfUseful &&
        (cardsRef.current.length > 0 || turnsRef.current.length >= 2 || elapsed >= 10);

      teardownConnection();
      setCallSeconds(0);

      if (hadSubstantiveSession) {
        setLastCallSeconds(elapsed);
        setPhase("summary");
        setNiMood(callStyleRef.current === "comedy" ? "laugh" : "celebrate");
        setNaMood(callStyleRef.current === "comedy" ? "highfive" : "celebrate");
      } else {
        setPhase("setup");
        setNiMood("wave");
        setNaMood("happy");
      }
    },
    [teardownConnection],
  );

  useEffect(() => {
    return () => {
      teardownConnection();
    };
  }, [teardownConnection]);

  const schedulePcmAudioChunk = useCallback(
    (base64Pcm: string) => {
      const ctx = outputCtxRef.current;
      if (!ctx || !inCallRef.current) return;

      clearThinkingWatchdog();
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }

      const bytes = decodeBase64ToUint8Array(base64Pcm);
      if (bytes.byteLength < 2) return;

      const sampleCount = Math.floor(bytes.byteLength / 2);
      const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
      const float32 = new Float32Array(sampleCount);
      for (let i = 0; i < sampleCount; i++) {
        float32[i] = view.getInt16(i * 2, true) / 32768;
      }

      const audioBuffer = ctx.createBuffer(1, sampleCount, 24000);
      audioBuffer.copyToChannel(float32, 0);

      const src = ctx.createBufferSource();
      src.buffer = audioBuffer;
      src.connect(ctx.destination);

      const now = ctx.currentTime;
      const startAt = Math.max(now + 0.005, nextStartTimeRef.current);
      nextStartTimeRef.current = startAt + audioBuffer.duration;

      activeSourcesRef.current.add(src);
      setPhase("speaking");

      src.onended = () => {
        activeSourcesRef.current.delete(src);
        if (!inCallRef.current) return;
        if (activeSourcesRef.current.size === 0) {
          setPhase("listening");
          setNiMood("idle");
          setNaMood("idle");
        }
      };

      src.start(startAt);
    },
    [clearThinkingWatchdog],
  );

  const commitDraftTurns = useCallback(() => {
    const u = liveUserDraftRef.current.trim();
    const a = liveAiDraftRef.current.trim();
    if (!u && !a) return;

    const added: TranscriptTurn[] = [];
    if (u) {
      added.push({ id: `u-${Date.now()}-${Math.random()}`, role: "user", text: u });
      liveUserDraftRef.current = "";
      setLiveUserDraft("");
    }
    if (a) {
      added.push({ id: `m-${Date.now()}-${Math.random()}`, role: "model", text: a });
      liveAiDraftRef.current = "";
      setLiveAiDraft("");
    }
    if (added.length > 0) {
      setTurns((prev) => [...prev.slice(-24), ...added]);
    }
  }, []);

  const startMicCapture = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("المتصفح لا يدعم الميكروفون المباشر");
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    });

    if (!inCallRef.current) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      stream.getTracks().forEach((t) => t.stop());
      throw new Error("متصفحك لا يدعم معالجة الصوت المباشر");
    }

    let inputCtx: AudioContext;
    try {
      inputCtx = new AudioCtx({ sampleRate: 16000 });
    } catch {
      inputCtx = new AudioCtx();
    }
    if (inputCtx.state === "suspended") {
      await inputCtx.resume();
    }

    const source = inputCtx.createMediaStreamSource(stream);
    const processor = inputCtx.createScriptProcessor(1024, 1, 1);
    const silentGain = inputCtx.createGain();
    silentGain.gain.value = 0;

    source.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(inputCtx.destination);
    speechHangoverRef.current = 0;

    processor.onaudioprocess = (ev) => {
      if (!inCallRef.current) return;
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;

      if (micMutedRef.current) {
        speechHangoverRef.current = 0;
        if (barTickRef.current++ % 4 === 0) setLiveBars(INITIAL_BARS);
        return;
      }

      if (Date.now() < micSilenceGuardUntilRef.current) {
        speechHangoverRef.current = 0;
        return;
      }

      const channelData = ev.inputBuffer.getChannelData(0);
      let sumSq = 0;
      for (let i = 0; i < channelData.length; i++) {
        sumSq += channelData[i] * channelData[i];
      }
      const frameRms = Math.sqrt(sumSq / Math.max(1, channelData.length));

      const isPlayingAi = activeSourcesRef.current.size > 0;
      const gateThreshold = isPlayingAi ? 0.018 : 0.0065;
      if (frameRms >= gateThreshold) {
        speechHangoverRef.current = 5;
      } else if (speechHangoverRef.current > 0) {
        speechHangoverRef.current -= 1;
      }
      const gateToZero = speechHangoverRef.current === 0;

      const { base64, rms } = downsampleTo16kPcmBase64(
        channelData,
        inputCtx.sampleRate,
        gateToZero,
      );

      ws.send(JSON.stringify({ type: "audio", data: base64 }));

      if (barTickRef.current++ % 2 === 0) {
        const level = gateToZero ? 0.12 : Math.min(1, rms * 11);
        setLiveBars((prev) => {
          const shifted = prev.slice(1);
          shifted.push(Math.max(0.12, level));
          return shifted;
        });
      }
    };

    mediaStreamRef.current = stream;
    inputCtxRef.current = inputCtx;
    processorRef.current = processor;
    setMicReady(true);
  }, []);

  const buildContextPayload = useCallback(() => {
    const base = buildNiContext(lang, prefs.uiLang || "ar");
    return {
      ...base,
      uiLang: prefs.uiLang || "ar",
      learnerName: profile?.name?.trim() || undefined,
      levelCode: placementResult?.cefrCode || base.levelCode,
      levelName: placementResult?.levelName || base.levelName,
    };
  }, [lang, placementResult, prefs.uiLang, profile?.name]);

  const startCall = useCallback(() => {
    teardownConnection();
    inCallRef.current = true;
    setTurns([]);
    setCards([]);
    setCardFilter("all");
    setNotebookOpenMobile(false);
    setOptionsOpen(false);
    liveUserDraftRef.current = "";
    liveAiDraftRef.current = "";
    setLiveUserDraft("");
    setLiveAiDraft("");
    setCallError(null);
    setCallSeconds(0);
    setLastCallSeconds(0);
    setShowSummaryTranscript(false);
    setPhase("connecting");
    setNiMood("wave");
    setNaMood("wave");

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      try {
        const outCtx = new AudioCtx({ sampleRate: 24000 });
        if (outCtx.state === "suspended") {
          void outCtx.resume().catch(() => {});
        }
        outputCtxRef.current = outCtx;
        nextStartTimeRef.current = outCtx.currentTime;
      } catch {
        const fallbackCtx = new AudioCtx();
        outputCtxRef.current = fallbackCtx;
        nextStartTimeRef.current = fallbackCtx.currentTime;
      }
    }

    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${proto}//${window.location.host}/api/live-call`);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!inCallRef.current) return;
      micSilenceGuardUntilRef.current = Date.now() + 450;
      ws.send(
        JSON.stringify({
          type: "init",
          partner,
          levelMode,
          callStyle: callStyleRef.current,
          dialect: dialectRef.current,
          topic,
          customTopic,
          context: buildContextPayload(),
        }),
      );
    };

    ws.onmessage = (event) => {
      if (!inCallRef.current) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(event.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      switch (msg.type) {
        case "ready": {
          enterThinkingState();
          const readyStyle = msg.callStyle === "comedy" ? "comedy" : callStyleRef.current;
          setNiMood(readyStyle === "comedy" ? "laugh" : "happy");
          setNaMood(readyStyle === "comedy" ? "highfive" : "happy");
          break;
        }

        case "audio": {
          if (typeof msg.data === "string") {
            schedulePcmAudioChunk(msg.data);
          }
          break;
        }

        case "interrupted": {
          clearThinkingWatchdog();
          clearScheduledAudio();
          setPhase("listening");
          setNiMood("think");
          setNaMood("think");
          break;
        }

        case "thinking": {
          if (msg.active === true) {
            if (activeSourcesRef.current.size === 0) {
              enterThinkingState();
            }
          } else if (msg.active === false) {
            clearThinkingWatchdog();
            if (activeSourcesRef.current.size === 0) {
              setPhase("listening");
              setNiMood("idle");
              setNaMood("idle");
            }
          }
          break;
        }

        case "inputTranscript": {
          if (typeof msg.text === "string" && msg.text.length > 0) {
            if (liveAiDraftRef.current.trim()) {
              const finishedAi = liveAiDraftRef.current.trim();
              liveAiDraftRef.current = "";
              setLiveAiDraft("");
              setTurns((prev) => [
                ...prev.slice(-24),
                { id: `m-${Date.now()}-${Math.random()}`, role: "model", text: finishedAi },
              ]);
            }
            liveUserDraftRef.current = mergeTranscriptChunk(liveUserDraftRef.current, msg.text);
            setLiveUserDraft(liveUserDraftRef.current);
          }
          break;
        }

        case "outputTranscript": {
          if (typeof msg.text === "string" && msg.text.length > 0) {
            if (liveUserDraftRef.current.trim()) {
              const finishedUser = liveUserDraftRef.current.trim();
              liveUserDraftRef.current = "";
              setLiveUserDraft("");
              setTurns((prev) => [
                ...prev.slice(-24),
                { id: `u-${Date.now()}-${Math.random()}`, role: "user", text: finishedUser },
              ]);
            }
            liveAiDraftRef.current = mergeTranscriptChunk(liveAiDraftRef.current, msg.text);
            setLiveAiDraft(liveAiDraftRef.current);
            const liveMoods = inferLiveMoodsFromChunk(msg.text, callStyleRef.current);
            if (liveMoods) {
              setNiMood(liveMoods.ni);
              setNaMood(liveMoods.na);
            }
          }
          break;
        }

        case "lessonCard": {
          const c = msg.card as Record<string, unknown> | undefined;
          if (c && (typeof c.phrase === "string" || typeof c.meaningAr === "string")) {
            const mood = typeof c.mood === "string" ? (c.mood as NiMood) : "happy";
            const speaker: "ni" | "na" = c.speaker === "na" ? "na" : "ni";
            setActiveCardSpeaker(speaker);
            if (speaker === "na") {
              setNaMood(mood);
              if (callStyleRef.current === "comedy") setNiMood("laugh");
            } else {
              setNiMood(mood);
              if (callStyleRef.current === "comedy") setNaMood("highfive");
            }

            const correctionAr =
              typeof c.correctionAr === "string" && c.correctionAr.trim()
                ? c.correctionAr.trim()
                : undefined;
            const wrongExample =
              typeof c.wrongExample === "string" && c.wrongExample.trim()
                ? c.wrongExample.trim()
                : undefined;
            const tipAr =
              typeof c.tipAr === "string" && c.tipAr.trim() ? c.tipAr.trim() : undefined;
            const category = normalizeCategory(
              c.category,
              Boolean(wrongExample || correctionAr),
              callStyleRef.current,
            );

            setCards((prev) => [
              {
                id: `card-${Date.now()}-${Math.random()}`,
                category,
                stepTitle:
                  typeof c.stepTitle === "string" && c.stepTitle.trim()
                    ? c.stepTitle.trim()
                    : undefined,
                wrongExample,
                phrase: String(c.phrase ?? ""),
                meaningAr: String(c.meaningAr ?? ""),
                phoneticAr:
                  typeof c.phoneticAr === "string" && c.phoneticAr.trim()
                    ? c.phoneticAr.trim()
                    : undefined,
                tipAr,
                correctionAr,
                speaker,
                mood,
              },
              ...prev.slice(0, 39),
            ]);
          }
          break;
        }

        case "turnComplete": {
          clearThinkingWatchdog();
          commitDraftTurns();
          if (activeSourcesRef.current.size === 0) {
            setPhase("listening");
            setNiMood("idle");
            setNaMood("idle");
          }
          break;
        }

        case "error": {
          clearThinkingWatchdog();
          setCallError(
            typeof msg.message === "string"
              ? msg.message
              : "حدث خطأ في الاتصال الصوتي المباشر.",
          );
          if (activeSourcesRef.current.size === 0) {
            setPhase("listening");
          }
          break;
        }

        case "closed": {
          clearThinkingWatchdog();
          if (inCallRef.current) {
            setCallError("انتهت جلسة البث الصوتي — اضغط إعادة لفتح مكالمة جديدة.");
            setPhase("listening");
          }
          break;
        }
      }
    };

    ws.onerror = () => {
      if (!inCallRef.current) return;
      clearThinkingWatchdog();
      setCallError("تعذر الوصول لخدمة الاتصال الصوتي المباشر.");
      setPhase("listening");
    };

    ws.onclose = () => {
      clearThinkingWatchdog();
      if (inCallRef.current) {
        setPhase((cur) => (cur === "connecting" || cur === "thinking" ? "listening" : cur));
      }
    };

    void startMicCapture().catch((err) => {
      if (!inCallRef.current) return;
      const info = describeMicError(err);
      setTypingOpen(true);
      setCallError(
        `${info.title} — يمكنك الكتابة وسيرد عليك بصوته فوراً.`,
      );
    });
  }, [
    buildContextPayload,
    clearScheduledAudio,
    clearThinkingWatchdog,
    commitDraftTurns,
    customTopic,
    enterThinkingState,
    levelMode,
    partner,
    schedulePcmAudioChunk,
    startMicCapture,
    teardownConnection,
    topic,
  ]);

  const reconfigureLiveCall = useCallback(
    (opts: { nextStyle?: LiveCallStyle; nextDialect?: LiveDialect }) => {
      const targetStyle = opts.nextStyle ?? callStyleRef.current;
      const targetDialect = opts.nextDialect ?? dialectRef.current;
      if (targetStyle === callStyleRef.current && targetDialect === dialectRef.current) {
        return;
      }

      setCallStyle(targetStyle);
      callStyleRef.current = targetStyle;
      setDialect(targetDialect);
      dialectRef.current = targetDialect;

      const ws = wsRef.current;
      if (!inCallRef.current || !ws || ws.readyState !== WebSocket.OPEN) {
        return;
      }

      micSilenceGuardUntilRef.current = Date.now() + 450;
      clearScheduledAudio();
      commitDraftTurns();
      enterThinkingState();
      setNiMood(targetStyle === "comedy" ? "laugh" : "happy");
      setNaMood(targetStyle === "comedy" ? "highfive" : "happy");

      const recentPhrases = cardsRef.current
        .slice(0, 4)
        .map((c) => c.phrase)
        .filter(Boolean)
        .join(", ");
      const lastTurnText = turnsRef.current
        .slice(-2)
        .map((t) => `${t.role === "user" ? "User" : "Tutor"}: ${t.text}`)
        .join(" | ");
      const previousSummary = [
        recentPhrases ? `Phrases covered: ${recentPhrases}` : "",
        lastTurnText ? `Recent chat: ${lastTurnText}` : "",
      ]
        .filter(Boolean)
        .join(". ");

      ws.send(
        JSON.stringify({
          type: "reconfigure",
          partner,
          levelMode,
          callStyle: targetStyle,
          dialect: targetDialect,
          topic,
          customTopic,
          previousSummary: previousSummary || undefined,
          context: buildContextPayload(),
        }),
      );

      if (opts.nextDialect) {
        const dLabel = DIALECTS.find((d) => d.id === targetDialect)?.label ?? "اللهجة";
        toast.success(`اللهجة: ${dLabel}`);
      } else {
        toast.success(targetStyle === "comedy" ? "أسلوب ونسة وتحشيش" : "أسلوب تعليمي مركّز");
      }
    },
    [
      buildContextPayload,
      clearScheduledAudio,
      commitDraftTurns,
      customTopic,
      enterThinkingState,
      levelMode,
      partner,
      topic,
    ],
  );

  const sendLiveTextTurn = useCallback(
    (textToSend: string) => {
      const clean = textToSend.trim();
      if (!clean) return;
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        setCallError("الاتصال مغلق حالياً — اضغط إعادة لمتابعة المكالمة.");
        return;
      }
      micSilenceGuardUntilRef.current = Date.now() + 400;
      clearScheduledAudio();
      liveUserDraftRef.current = clean;
      setLiveUserDraft(clean);
      commitDraftTurns();
      enterThinkingState();
      setOptionsOpen(false);
      ws.send(JSON.stringify({ type: "text", text: clean }));
    },
    [clearScheduledAudio, commitDraftTurns, enterThinkingState],
  );

  const sendTypedTurn = () => {
    const clean = typedReply.trim();
    if (!clean) return;
    setTypedReply("");
    sendLiveTextTurn(clean);
  };

  const saveAllCardsToReview = useCallback(() => {
    const list = cardsRef.current;
    if (!list.length) return;
    let savedCount = 0;
    for (const c of list) {
      if (!c.phrase.trim()) continue;
      addOrUpdateReviewItem(
        {
          kind: "sentence",
          lang,
          target: c.phrase,
          meaningAr: c.meaningAr,
          pron: c.phoneticAr,
          noteAr: c.tipAr || c.correctionAr,
          sourceType: "story",
          sourceLabelAr: "حوار مع Ni, NA",
          sourceUrl: "/ni-na-call",
        },
        { asManual: true, asMistake: c.category === "correction" },
      );
      savedCount += 1;
    }
    if (savedCount > 0) {
      toast.success(`تم حفظ ${savedCount} بطاقة في المراجعة`);
    }
  }, [lang]);

  const displayedAiText =
    liveAiDraft || [...turns].reverse().find((t) => t.role === "model")?.text || "";
  const displayedUserText =
    liveUserDraft || [...turns].reverse().find((t) => t.role === "user")?.text || "";

  const filteredCards = useMemo(() => {
    if (cardFilter === "all") return cards;
    return cards.filter((c) => c.category === cardFilter);
  }, [cardFilter, cards]);

  const categoryCounts = useMemo(() => {
    const counts = { phrase: 0, correction: 0, slang_joke: 0 };
    for (const c of cards) {
      if (c.category === "phrase") counts.phrase += 1;
      else if (c.category === "correction") counts.correction += 1;
      else if (c.category === "slang_joke") counts.slang_joke += 1;
    }
    return counts;
  }, [cards]);

  const speakerLabel =
    partner === "ni" ? "NI" : partner === "na" ? "NA" : "Ni & NA";

  const statusLine = (() => {
    if (phase === "connecting") return "جارِ فتح الخط...";
    if (phase === "speaking") return "يتحدث الآن";
    if (phase === "thinking") return "يرد الآن...";
    if (micMuted) return "الميكروفون مكتوم";
    return micReady ? "الخط مفتوح — تحدّث" : "جاهز للكتابة أو الصوت";
  })();

  const renderOrganizedCard = (card: LessonCardItem) => {
    const meta = CATEGORY_META[card.category] ?? CATEGORY_META.phrase;
    return (
      <div
        key={card.id}
        className="rounded-2xl border border-border bg-card p-3.5 space-y-2"
      >
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className={cn("font-bold", meta.accentClass)}>{meta.label}</span>
          <span className="text-muted-foreground">
            {card.speaker === "na" ? "NA" : "NI"}
          </span>
        </div>

        {card.wrongExample && (
          <p className="text-[11px] text-muted-foreground">
            <span className="font-semibold text-destructive">بدل: </span>
            <span className="line-through" dir={targetDir}>
              {card.wrongExample}
            </span>
          </p>
        )}

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-bold leading-snug text-foreground" dir={targetDir}>
              {card.phrase}
            </p>
            <p className="text-xs text-foreground/85">{card.meaningAr}</p>
            {card.phoneticAr && (
              <p data-no-ui-translate="true" className="text-[11px] text-muted-foreground">{card.phoneticAr}</p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => speak(card.phrase, lang, 0.85)}
              className="grid size-9 place-items-center rounded-xl bg-secondary text-foreground transition active:scale-95"
              aria-label="استمع للعبارة"
            >
              <Volume2 className="size-4" />
            </button>
            <MarkDifficultButton
              size="sm"
              item={{
                kind: "sentence",
                lang,
                target: card.phrase,
                meaningAr: card.meaningAr,
                pron: card.phoneticAr,
                noteAr: card.tipAr || card.correctionAr,
                sourceType: "story",
                sourceLabelAr: "حوار مع Ni, NA",
                sourceUrl: "/ni-na-call",
              }}
            />
          </div>
        </div>

        {(card.tipAr || card.correctionAr) && (
          <p className="border-t border-border/60 pt-2 text-[11.5px] leading-relaxed text-muted-foreground">
            {card.tipAr || card.correctionAr}
          </p>
        )}
      </div>
    );
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 pb-5 pt-3 lg:max-w-5xl lg:px-6">
      {/* Compact Header */}
      <header className="flex items-center justify-between gap-2">
        <Link
          to="/"
          onClick={() => {
            if (inCallRef.current) endCall(false);
          }}
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground transition active:scale-95"
          aria-label="العودة للرئيسية"
        >
          <ChevronRight className="size-5" />
        </Link>

        <div className="min-w-0 flex-1 text-center">
          <h1 className="truncate text-sm font-bold text-foreground">
            {phase === "setup" || phase === "summary" ? "مكالمة Ni & NA" : speakerLabel}
          </h1>
          <p className="truncate text-[11px] tabular-nums text-muted-foreground">
            {phase === "setup"
              ? `${langInfo.flag} ${localizedLangName} · ${autoDetectedCefr}`
              : phase === "summary"
                ? `${langInfo.flag} ${localizedLangName} · ${formatCallDuration(lastCallSeconds)}`
                : `${langInfo.flag} ${localizedLangName} · ${formatCallDuration(callSeconds)}`}
          </p>
        </div>

        {phase !== "setup" && phase !== "summary" ? (
          <>
            <button
              type="button"
              onClick={() => setNotebookOpenMobile((v) => !v)}
              className={cn(
                "flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold whitespace-nowrap transition active:scale-95 lg:hidden",
                notebookOpenMobile
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-foreground",
              )}
            >
              <BookMarked className="size-4" />
              <span className="tabular-nums">الدفتر ({cards.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className={cn(
                "hidden min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold whitespace-nowrap transition active:scale-95 lg:flex",
                showTranscript
                  ? "bg-primary/12 text-primary"
                  : "bg-secondary text-foreground",
              )}
            >
              <MessageSquareText className="size-4" />
              <span>النص</span>
            </button>
          </>
        ) : (
          <div className="size-10 shrink-0" aria-hidden="true" />
        )}
      </header>

      {/* 1. CLEAN PRE-CALL STUDIO */}
      {phase === "setup" && (
        <section className="mx-auto mt-4 flex w-full max-w-xl flex-1 flex-col gap-5 animate-rise">
          {/* Avatar Focus & Partner Switcher */}
          <div className="flex flex-col items-center gap-3 pt-2 text-center">
            <div className="flex items-end justify-center gap-4">
              {(partner === "ni" || partner === "duo") && (
                <NiRobot
                  character="ni"
                  mood={callStyle === "comedy" ? "laugh" : "cheer"}
                  size={partner === "duo" ? 76 : 92}
                />
              )}
              {(partner === "na" || partner === "duo") && (
                <NiRobot
                  character="na"
                  mood={callStyle === "comedy" ? "cheer" : "highfive"}
                  size={partner === "duo" ? 76 : 92}
                />
              )}
            </div>

            <div className="grid w-full max-w-xs grid-cols-3 rounded-xl bg-secondary p-1">
              {[
                { id: "duo" as const, label: "Ni & NA" },
                { id: "ni" as const, label: "NI" },
                { id: "na" as const, label: "NA" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPartner(opt.id)}
                  className={cn(
                    "min-h-[38px] rounded-lg text-xs font-bold whitespace-nowrap transition",
                    partner === opt.id
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Single Clean Settings Panel */}
          <div className="rounded-2xl border border-border bg-card p-4 space-y-4">
            {/* Call Style */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-foreground">الأسلوب</span>
              <div className="grid grid-cols-2 rounded-xl bg-secondary p-1">
                <button
                  type="button"
                  onClick={() => setCallStyle("comedy")}
                  className={cn(
                    "min-h-[40px] rounded-lg text-xs font-bold whitespace-nowrap transition",
                    callStyle === "comedy"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  ونسة وتحشيش
                </button>
                <button
                  type="button"
                  onClick={() => setCallStyle("educational")}
                  className={cn(
                    "min-h-[40px] rounded-lg text-xs font-bold whitespace-nowrap transition",
                    callStyle === "educational"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  تعليمي مركّز
                </button>
              </div>
            </div>

            {/* Dialect */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-foreground">اللهجة</span>
              <div className="grid grid-cols-5 gap-1 rounded-xl bg-secondary p-1">
                {DIALECTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDialect(d.id)}
                    className={cn(
                      "min-h-[38px] rounded-lg px-1 text-[11px] font-semibold whitespace-nowrap transition",
                      dialect === d.id
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {d.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* Level */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">المستوى</span>
                <span className="text-[11px] text-muted-foreground">{autoDetectedCefr}</span>
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-secondary p-1">
                {LEVEL_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setLevelMode(m.id)}
                    className={cn(
                      "min-h-[38px] rounded-lg text-xs font-semibold whitespace-nowrap transition",
                      levelMode === m.id
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Topic */}
            <div className="space-y-2">
              <span className="block text-xs font-bold text-foreground">الموضوع</span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:border-primary"
                  aria-label="موضوع المكالمة"
                >
                  {TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder="أو اكتب موضوعاً مخصصاً..."
                  className="min-h-[44px] w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={startCall}
            className="mt-auto flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] hover:bg-emerald-700"
          >
            <Phone className="size-4" />
            <span>ابدأ المكالمة</span>
          </button>
        </section>
      )}

      {/* 2. POST-CALL SUMMARY */}
      {phase === "summary" && (
        <section className="mx-auto mt-4 flex w-full max-w-3xl flex-1 flex-col gap-5 animate-rise">
          <div className="flex flex-col items-center gap-2 pt-2 text-center">
            <div className="flex items-end justify-center gap-4">
              {(partner === "ni" || partner === "duo") && (
                <NiRobot
                  character="ni"
                  mood={callStyle === "comedy" ? "cheer" : "celebrate"}
                  size={76}
                />
              )}
              {(partner === "na" || partner === "duo") && (
                <NiRobot
                  character="na"
                  mood={callStyle === "comedy" ? "highfive" : "cheer"}
                  size={76}
                />
              )}
            </div>
            <h2 className="text-base font-bold text-foreground">انتهت المكالمة</h2>

            {/* Unboxed Key Stats */}
            <div className="mt-1 grid w-full max-w-md grid-cols-3 divide-x divide-x-reverse divide-border rounded-2xl border border-border bg-card py-3 text-center">
              <div>
                <span className="block text-base font-bold tabular-nums text-foreground">
                  {formatCallDuration(lastCallSeconds)}
                </span>
                <span className="text-[11px] text-muted-foreground">المدة</span>
              </div>
              <div>
                <span className="block text-base font-bold tabular-nums text-primary">
                  {cards.length}
                </span>
                <span className="text-[11px] text-muted-foreground">عبارة</span>
              </div>
              <div>
                <span className="block text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {categoryCounts.correction}
                </span>
                <span className="text-[11px] text-muted-foreground">تصحيح</span>
              </div>
            </div>
          </div>

          {cards.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-foreground">الدفتر</h3>
                <button
                  type="button"
                  onClick={saveAllCardsToReview}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground transition active:scale-95"
                >
                  <CheckCheck className="size-4" />
                  <span>حفظ الكل للمراجعة</span>
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {cards.map((card) => renderOrganizedCard(card))}
              </div>
            </div>
          )}

          {turns.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-3.5">
              <button
                type="button"
                onClick={() => setShowSummaryTranscript((v) => !v)}
                className="flex min-h-[40px] w-full items-center justify-between text-xs font-bold text-foreground"
              >
                <span>سجل الحوار ({turns.length})</span>
                <span className="text-primary">{showSummaryTranscript ? "إخفاء" : "عرض"}</span>
              </button>
              {showSummaryTranscript && (
                <div className="mt-3 space-y-2 border-t border-border pt-3">
                  {turns.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl bg-secondary/50 px-3 py-2 text-xs leading-relaxed"
                      dir="auto"
                    >
                      <span className="mb-0.5 block text-[10px] font-bold text-muted-foreground">
                        {t.role === "user" ? "أنت" : speakerLabel}
                      </span>
                      {t.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-auto grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPhase("setup")}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 text-sm font-bold text-white transition active:scale-[0.98] hover:bg-emerald-700"
            >
              <Phone className="size-4" />
              <span>مكالمة جديدة</span>
            </button>
            <Link
              to="/"
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-secondary px-4 text-sm font-bold text-foreground transition active:scale-[0.98]"
            >
              <span>الرئيسية</span>
            </Link>
          </div>
        </section>
      )}

      {/* 3. SERENE ACTIVE CALL STAGE */}
      {phase !== "setup" && phase !== "summary" && (
        <section className="mt-3 grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
          {/* MAIN STAGE */}
          <div
            className={cn(
              "flex flex-1 flex-col justify-between gap-4 lg:col-span-7",
              notebookOpenMobile && "hidden lg:flex",
            )}
          >
            {/* Centered Voice Focus */}
            <div className="flex flex-1 flex-col items-center justify-center gap-4 py-4 text-center">
              <div className="flex items-center justify-center gap-6">
                {(partner === "ni" || partner === "duo") && (
                  <div
                    className={cn(
                      "flex flex-col items-center rounded-3xl p-2 transition-all",
                      phase === "speaking" && (partner === "ni" || activeCardSpeaker === "ni")
                        ? "ring-2 ring-primary/45 bg-primary/5"
                        : "",
                    )}
                  >
                    <NiRobot
                      character="ni"
                      mood={phase === "thinking" ? "think" : niMood}
                      size={partner === "duo" ? 96 : 116}
                    />
                    <span className="mt-1 text-xs font-bold text-primary">NI</span>
                  </div>
                )}

                {(partner === "na" || partner === "duo") && (
                  <div
                    className={cn(
                      "flex flex-col items-center rounded-3xl p-2 transition-all",
                      phase === "speaking" && (partner === "na" || activeCardSpeaker === "na")
                        ? "ring-2 ring-pink-500/45 bg-pink-500/5"
                        : "",
                    )}
                  >
                    <NiRobot
                      character="na"
                      mood={phase === "thinking" ? "think" : naMood}
                      size={partner === "duo" ? 96 : 116}
                    />
                    <span className="mt-1 text-xs font-bold text-pink-600 dark:text-pink-400">
                      NA
                    </span>
                  </div>
                )}
              </div>

              {/* Single Unboxed Live Status */}
              <div className="flex items-center justify-center gap-2 text-xs font-semibold">
                {(phase === "connecting" || phase === "thinking") && (
                  <Loader2 className="size-3.5 animate-spin text-primary" />
                )}
                <span
                  className={cn(
                    phase === "speaking"
                      ? "text-primary"
                      : phase === "listening" && !micMuted
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-muted-foreground",
                  )}
                >
                  {statusLine}
                </span>
              </div>

              {/* Minimal Audio Waveform */}
              <div className="flex h-6 items-end justify-center gap-1.5" dir="ltr">
                {liveBars.map((val, i) => (
                  <span
                    key={i}
                    className={cn(
                      "w-1 rounded-full transition-[height] duration-75",
                      micMuted
                        ? "bg-muted-foreground/30"
                        : phase === "speaking"
                          ? "bg-primary"
                          : "bg-emerald-500",
                    )}
                    style={{ height: `${Math.round(val * 100)}%` }}
                  />
                ))}
              </div>

              {/* Clean Live Caption Strip (no nested cards) */}
              {showTranscript && (displayedUserText || displayedAiText) && (
                <div className="mt-2 w-full max-w-md space-y-2 border-t border-border/60 pt-3 text-center">
                  {displayedUserText && (
                    <p className="text-xs text-muted-foreground line-clamp-2" dir="auto">
                      {displayedUserText}
                    </p>
                  )}
                  {displayedAiText && (
                    <p
                      className="text-sm font-medium leading-relaxed text-foreground line-clamp-4"
                      dir="auto"
                    >
                      {displayedAiText}
                    </p>
                  )}
                </div>
              )}
            </div>

            {callError && (
              <div className="flex items-center gap-2 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
                <AlertCircle className="size-4 shrink-0" />
                <p className="flex-1 leading-snug">{callError}</p>
                <button
                  type="button"
                  onClick={startCall}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl bg-amber-500/20 px-2.5 text-[11px] font-bold transition active:scale-95"
                >
                  <RefreshCw className="size-3" />
                  <span>إعادة</span>
                </button>
              </div>
            )}

            {/* Collapsible Mid-Call Quick Options Sheet */}
            {optionsOpen && (
              <div className="rounded-2xl border border-border bg-card p-3.5 space-y-3 animate-rise">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground">خيارات المكالمة</span>
                  <button
                    type="button"
                    onClick={() => setOptionsOpen(false)}
                    className="grid size-8 place-items-center rounded-lg bg-secondary text-muted-foreground"
                    aria-label="إغلاق الخيارات"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 rounded-xl bg-secondary p-1">
                  <button
                    type="button"
                    onClick={() => reconfigureLiveCall({ nextStyle: "comedy" })}
                    className={cn(
                      "min-h-[36px] rounded-lg text-xs font-bold transition",
                      callStyle === "comedy"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground",
                    )}
                  >
                    ونسة وتحشيش
                  </button>
                  <button
                    type="button"
                    onClick={() => reconfigureLiveCall({ nextStyle: "educational" })}
                    className={cn(
                      "min-h-[36px] rounded-lg text-xs font-bold transition",
                      callStyle === "educational"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground",
                    )}
                  >
                    تعليمي مركّز
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-1 rounded-xl bg-secondary p-1">
                  {DIALECTS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => reconfigureLiveCall({ nextDialect: d.id })}
                      className={cn(
                        "min-h-[34px] rounded-lg px-1 text-[11px] font-semibold whitespace-nowrap transition",
                        dialect === d.id
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground",
                      )}
                    >
                      {d.shortLabel}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      disabled={phase === "connecting"}
                      onClick={() => sendLiveTextTurn(q.prompt)}
                      className="min-h-[38px] rounded-xl border border-border bg-background px-2.5 text-[11px] font-semibold text-foreground transition active:scale-95 hover:border-primary/40 disabled:opacity-50"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowTranscript((v) => !v)}
                  className="flex min-h-[38px] w-full items-center justify-between rounded-xl bg-secondary/70 px-3 text-xs font-semibold text-foreground lg:hidden"
                >
                  <span>عرض النص المباشر</span>
                  <span className="text-primary">{showTranscript ? "مفعّل" : "مخفي"}</span>
                </button>
              </div>
            )}

            {/* Collapsible Inline Text Input */}
            {typingOpen && (
              <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-2">
                <input
                  type="text"
                  value={typedReply}
                  onChange={(e) => setTypedReply(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && typedReply.trim()) {
                      e.preventDefault();
                      sendTypedTurn();
                    }
                  }}
                  placeholder="اكتب ردك وسيرد عليك بصوته فوراً..."
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                />
                <button
                  type="button"
                  disabled={!typedReply.trim()}
                  onClick={sendTypedTurn}
                  className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground disabled:opacity-45"
                  aria-label="إرسال"
                >
                  <Send className="size-4" />
                </button>
              </div>
            )}

            {/* Clean 4-Action Call Dock */}
            <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-2">
              <button
                type="button"
                onClick={() => {
                  if (phase === "speaking") {
                    clearScheduledAudio();
                    setPhase("listening");
                  }
                  setMicMuted((m) => !m);
                }}
                className={cn(
                  "flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold whitespace-nowrap transition active:scale-[0.98]",
                  micMuted
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "bg-emerald-600 text-white",
                )}
              >
                {micMuted ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                <span>{micMuted ? "فتح المايك" : "كتم المايك"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOptionsOpen(false);
                  setTypingOpen((v) => !v);
                }}
                aria-label="الكتابة أثناء المكالمة"
                className={cn(
                  "grid size-12 shrink-0 place-items-center rounded-xl transition active:scale-95",
                  typingOpen ? "bg-primary/15 text-primary" : "bg-secondary text-foreground",
                )}
              >
                <Keyboard className="size-5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setTypingOpen(false);
                  setOptionsOpen((v) => !v);
                }}
                aria-label="خيارات المكالمة"
                className={cn(
                  "grid size-12 shrink-0 place-items-center rounded-xl transition active:scale-95",
                  optionsOpen ? "bg-primary/15 text-primary" : "bg-secondary text-foreground",
                )}
              >
                <SlidersHorizontal className="size-5" />
              </button>

              <button
                type="button"
                onClick={() => endCall(true)}
                aria-label="إنهاء المكالمة"
                className="grid size-12 shrink-0 place-items-center rounded-xl bg-red-600 text-white transition active:scale-95 hover:bg-red-700"
              >
                <PhoneOff className="size-5" />
              </button>
            </div>
          </div>

          {/* ORGANIZED NOTEBOOK (Side Column on Desktop, Clean View on Mobile) */}
          <aside
            className={cn(
              "flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 lg:col-span-5",
              !notebookOpenMobile && "hidden lg:flex",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-foreground">الدفتر</h2>
                <span className="text-xs tabular-nums text-muted-foreground">({cards.length})</span>
              </div>

              <div className="flex items-center gap-1.5">
                {cards.length > 0 && (
                  <button
                    type="button"
                    onClick={saveAllCardsToReview}
                    className="flex min-h-[36px] items-center gap-1 rounded-xl bg-primary/12 px-2.5 text-[11px] font-bold text-primary transition active:scale-95"
                  >
                    <CheckCheck className="size-3.5" />
                    <span>حفظ الكل</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotebookOpenMobile(false)}
                  className="grid size-9 place-items-center rounded-xl bg-secondary text-foreground lg:hidden"
                  aria-label="العودة للمكالمة"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1 rounded-xl bg-secondary p-1">
              {[
                { id: "all" as const, label: "الكل" },
                { id: "phrase" as const, label: "عبارات" },
                { id: "correction" as const, label: "تصحيح" },
                { id: "slang_joke" as const, label: "شارع" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCardFilter(f.id)}
                  className={cn(
                    "min-h-[34px] rounded-lg text-[11px] font-semibold whitespace-nowrap transition",
                    cardFilter === f.id
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredCards.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-10 text-center text-xs text-muted-foreground">
                <BookMarked className="mb-2 size-6 opacity-40" />
                <p>العبارات والتصحيحات المهمة ستظهر هنا تلقائياً أثناء الحديث.</p>
              </div>
            ) : (
              <div className="flex max-h-[540px] flex-col gap-2.5 overflow-y-auto">
                {filteredCards.map((card) => renderOrganizedCard(card))}
              </div>
            )}
          </aside>
        </section>
      )}
    </main>
  );
}
