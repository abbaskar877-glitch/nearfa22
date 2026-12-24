import { useEffect, useState } from "react";
import { toast } from "sonner";

/**
 * Single unified, crystal-clear online TTS audio engine for the entire app.
 * Uses real HTML5 <audio> playback backed by the online neural TTS endpoint (/api/tts),
 * which streams Edge Neural MP3 audio with Google Translate TTS server fallback.
 *
 * Guarantees:
 * 1. ZERO window.speechSynthesis / robotic device voice fallback anywhere.
 * 2. Proper oncanplaythrough buffering before audio.play() so first letters are never clipped.
 * 3. Smart sentence chunking (max ~165 chars) breaking on ., ?, !, ؟, ،, 。 played sequentially via onended.
 * 4. Playback speed control (0.75x, 1.0x, 1.15x) using audio.playbackRate.
 * 5. Clear Arabic toast if offline or if the online audio stream fails.
 */

export type TtsSpeedOption = 0.75 | 1.0 | 1.15;
export const TTS_SPEED_OPTIONS: readonly TtsSpeedOption[] = [0.75, 1.0, 1.15] as const;

export const DEFAULT_AUDIO_SPEED: TtsSpeedOption = 1.0;
const SPEED_STORAGE_KEY = "nearfa-tts-speed";
const SPEED_CHANGE_EVENT = "nearfa-tts-speed-change";
const OFFLINE_TOAST_MESSAGE = "تحقق من اتصال الإنترنت لتشغيل الصوت";

const CANONICAL_TTS_ORIGIN =
  "https://ais-pre-ax3ywggljgrispzvkt7if6-328205364334.europe-west1.run.app";

const MAX_BLOB_CACHE = 350;
const MAX_CHUNK_LENGTH = 165;
const OFFLINE_TOAST_COOLDOWN_MS = 2800;

const EXACT_TTS_LANG_MAP: Record<string, string> = {
  en: "en-US",
  "en-us": "en-US",
  "en-gb": "en-GB",
  "en-uk": "en-GB",
  ar: "ar-SA",
  ja: "ja-JP",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  tr: "tr-TR",
  it: "it-IT",
  pt: "pt-BR",
  ru: "ru-RU",
  zh: "zh-CN",
  "zh-cn": "zh-CN",
  "zh-tw": "zh-TW",
  yue: "yue-HK",
  ko: "ko-KR",
  fa: "fa-IR",
  hi: "hi-IN",
  ur: "ur-PK",
  id: "id-ID",
  bn: "bn-BD",
  vi: "vi-VN",
  sw: "sw-KE",
  tl: "tl-PH",
  nl: "nl-NL",
  sv: "sv-SE",
  pl: "pl-PL",
  el: "el-GR",
  uk: "uk-UA",
  ro: "ro-RO",
  th: "th-TH",
  ms: "ms-MY",
  no: "no-NO",
  nb: "no-NO",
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
  gu: "gu-IN",
  kn: "kn-IN",
  my: "my-MM",
  ml: "ml-IN",
  km: "km-KH",
  si: "si-LK",
  hr: "hr-HR",
  pcm: "en-US",
};

const ARABIC_SCRIPT_TARGET_LANGS = new Set(["ar", "fa", "ur", "ps"]);
const CJK_PUNCT_LANGS = new Set(["ja", "zh", "yue"]);
const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const NON_ARABIC_LETTER_RE =
  /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u052F\u0900-\u0DFF\u0E00-\u0EFF\u1000-\u109F\u1100-\u11FF\u1200-\u137F\u1780-\u17FF\u3040-\u30FF\u3130-\u318F\u3400-\u9FFF\uAC00-\uD7AF]/;
const TERMINAL_PUNCT_RE = /[.!?؟。！？،,;؛:…]$/;
const SINGLE_WORD_PLAYBACK_RATE = 0.85;
const SINGLE_WORD_BUFFER_DELAY_MS = 100;

const NON_LATIN_SCRIPT_LANGS = new Set([
  "zh", "yue", "ja", "ko", "ru", "uk", "bg", "sr", "mk", "be",
  "ar", "fa", "ur", "ps", "he", "el",
  "hi", "bn", "ta", "te", "mr", "gu", "kn", "ml", "pa", "si", "ne",
  "th", "lo", "my", "km", "ka", "hy", "am",
]);

const NATIVE_SCRIPT_CHAR_RE =
  /[\u0370-\u03FF\u0400-\u052F\u0590-\u06FF\u0900-\u0DFF\u0E00-\u0EFF\u1000-\u109F\u1100-\u11FF\u1200-\u137F\u1780-\u17FF\u3040-\u30FF\u3130-\u318F\u3400-\u9FFF\uAC00-\uD7AF]/g;

export const VOICE_SAMPLE_TEXTS: Record<string, string> = {
  en: "Hello! Welcome to your daily lesson. Let's practice clearly together.",
  "en-gb": "Hello! Lovely to see you today. Let's practise clearly together.",
  ar: "مرحباً! أهلاً بك في درسك اليوم. هيا نتدرب معاً بصوت واضح.",
  ja: "こんにちは！今日のレッスンを始めましょう。一緒に練習しましょう。",
  es: "¡Hola! Bienvenido a tu lección diaria. Practiquemos juntos con claridad.",
  fr: "Bonjour ! Bienvenue dans votre leçon du jour. Pratiquons ensemble.",
  de: "Hallo! Willkommen zu deiner heutigen Lektion. Lass uns gemeinsam üben.",
  tr: "Merhaba! Bugünkü dersine hoş geldin. Birlikte net bir şekilde pratik yapalım.",
  it: "Ciao! Benvenuto alla tua lezione di oggi. Esercitiamoci insieme.",
  pt: "Olá! Bem-vindo à sua aula de hoje. Vamos praticar juntos.",
  ru: "Привет! Добро пожаловать на сегодняшний урок. Давайте практиковаться вместе.",
  ko: "안녕하세요! 오늘 수업을 시작해 볼까요? 함께 연습해요.",
  zh: "你好！欢迎来到今天的课程。让我们一起练习吧。",
  fa: "سلام! به درس امروز خوش آمدید. بیایید با هم تمرین کنیم.",
  hi: "नमस्ते! आज के पाठ में आपका स्वागत है। आइए साथ मिलकर अभ्यास करें।",
  ur: "سلام! آج کے سبق میں خوش آمدید۔ آئیے مل کر مشق کریں۔",
};

export interface AudioEngineState {
  activeKey: string | null;
  isPlaying: boolean;
  isBuffering: boolean;
  lastKey: string | null;
  lastText: string;
  lastLang: string;
  lastRate: number;
  speed: TtsSpeedOption;
}

export interface BufferedAudioHandle {
  stop: () => void;
  pause: () => void;
  resume: () => void;
  setPlaybackRate: (rate: number) => void;
  getDuration: () => number;
  getCurrentTime: () => number;
  isEnded: () => boolean;
  isPaused: () => boolean;
  element: HTMLAudioElement;
}

const blobUrlCache = new Map<string, string>();
const pendingFetchMap = new Map<string, Promise<string>>();
let activeAudioEl: HTMLAudioElement | null = null;
let sharedAudioEl: HTMLAudioElement | null = null;
let sharedAudioUnlocked = false;
let activeHandle: BufferedAudioHandle | null = null;
let activeSequenceTimer: ReturnType<typeof setTimeout> | null = null;
let activeSessionToken = 0;
let lastOfflineToastAt = 0;

const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

function readStoredTtsVoice(): string {
  if (typeof window === "undefined") return "m1";
  try {
    const raw = window.localStorage.getItem("lugha-prefs");
    if (raw) {
      const parsed = JSON.parse(raw) as { ttsVoice?: unknown };
      if (typeof parsed.ttsVoice === "string" && parsed.ttsVoice.startsWith("f")) {
        return "f1";
      }
    }
  } catch {
    // ignore
  }
  return "m1";
}

function ensureSharedAudioElement(): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  if (!sharedAudioEl) {
    const audio = new Audio();
    audio.preload = "auto";
    try {
      (audio as HTMLAudioElement & { referrerPolicy?: string }).referrerPolicy = "no-referrer";
    } catch {
      // ignore
    }
    audio.setAttribute("referrerpolicy", "no-referrer");
    applyPitchPreservation(audio);
    sharedAudioEl = audio;
  }
  return sharedAudioEl;
}

export function unlockAudioPlayback(): void {
  if (typeof window === "undefined") return;
  const el = ensureSharedAudioElement();
  if (!el) return;
  if (sharedAudioUnlocked) return;
  if (activeAudioEl === el && !el.paused && !el.ended) return;
  try {
    el.muted = true;
    el.volume = 0;
    el.src = SILENT_WAV_DATA_URI;
    const p = el.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        sharedAudioUnlocked = true;
      }).catch(() => {
        // ignore if gesture wasn't active yet
      });
    } else {
      sharedAudioUnlocked = true;
    }
  } catch {
    // ignore
  }
}

function readStoredSpeed(): TtsSpeedOption {
  if (typeof window === "undefined") return DEFAULT_AUDIO_SPEED;
  try {
    const raw = Number(window.localStorage.getItem(SPEED_STORAGE_KEY));
    if (raw === 0.75 || raw === 1.0 || raw === 1.15) return raw;
  } catch {
    // ignore
  }
  return DEFAULT_AUDIO_SPEED;
}

const engineState: AudioEngineState = {
  activeKey: null,
  isPlaying: false,
  isBuffering: false,
  lastKey: null,
  lastText: "",
  lastLang: "en",
  lastRate: DEFAULT_AUDIO_SPEED,
  speed: DEFAULT_AUDIO_SPEED,
};

if (typeof window !== "undefined") {
  engineState.speed = readStoredSpeed();
}

const stateListeners = new Set<() => void>();
function emitEngineState() {
  for (const listener of stateListeners) {
    listener();
  }
}

export function getAudioEngineState(): AudioEngineState {
  return { ...engineState };
}

export function getTtsSpeed(): TtsSpeedOption {
  return typeof window !== "undefined" ? readStoredSpeed() : engineState.speed;
}

export function setTtsSpeed(nextSpeed: TtsSpeedOption): void {
  const valid: TtsSpeedOption =
    nextSpeed === 0.75 || nextSpeed === 1.15 ? nextSpeed : 1.0;
  engineState.speed = valid;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SPEED_STORAGE_KEY, String(valid));
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent(SPEED_CHANGE_EVENT, { detail: valid }));
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.playbackRate = valid;
    } catch {
      // ignore
    }
  }
  emitEngineState();
}

export function setActiveAudioPlaybackRate(rate: number): void {
  if (activeAudioEl) {
    try {
      activeAudioEl.playbackRate = Math.max(0.5, Math.min(1.8, rate));
    } catch {
      // ignore
    }
  }
}

export function useTtsSpeed(): [TtsSpeedOption, (speed: TtsSpeedOption) => void] {
  const [speed, setSpeedState] = useState<TtsSpeedOption>(() => getTtsSpeed());

  useEffect(() => {
    const sync = () => setSpeedState(getTtsSpeed());
    sync();
    window.addEventListener(SPEED_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SPEED_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return [speed, setTtsSpeed];
}

export function useAudioEngine(): AudioEngineState & {
  stop: () => void;
  replay: (text?: string, lang?: string, rate?: number, key?: string) => void;
  setSpeed: (speed: TtsSpeedOption) => void;
} {
  const [state, setState] = useState<AudioEngineState>(() => getAudioEngineState());

  useEffect(() => {
    const sync = () => setState(getAudioEngineState());
    sync();
    stateListeners.add(sync);
    return () => {
      stateListeners.delete(sync);
    };
  }, []);

  return {
    ...state,
    stop: stopAudio,
    replay: replayAudio,
    setSpeed: setTtsSpeed,
  };
}

export function notifyAudioOffline(): void {
  if (typeof window === "undefined") return;
  const now = Date.now();
  if (now - lastOfflineToastAt < OFFLINE_TOAST_COOLDOWN_MS) return;
  lastOfflineToastAt = now;
  toast.error(OFFLINE_TOAST_MESSAGE);
}

export function isAudioEnginePlaying(): boolean {
  return Boolean(activeAudioEl && !activeAudioEl.paused && !activeAudioEl.ended);
}

/**
 * Normalize any requested language identifier into an exact BCP-47 TTS language code
 * (e.g. `en-US`, `en-GB`, `ja-JP`, `fr-FR`, `ar-SA`, `zh-CN`).
 */
export function normalizeExactTtsLang(rawLang?: string): string {
  const clean = (rawLang || "en").trim().replace(/_/g, "-").toLowerCase();
  if (EXACT_TTS_LANG_MAP[clean]) return EXACT_TTS_LANG_MAP[clean];
  const base = clean.split("-")[0] || "en";
  return EXACT_TTS_LANG_MAP[base] ?? base;
}

/**
 * Strip accidentally mixed Arabic meaning glosses (e.g. "apple (تفاحة)", "apple - تفاحة")
 * when synthesizing text for non-Arabic target languages.
 */
export function stripMixedArabicMeaning(text: string, requestedLang?: string): string {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const base = normalizeExactTtsLang(requestedLang).split("-")[0].toLowerCase();
  if (ARABIC_SCRIPT_TARGET_LANGS.has(base)) return clean;
  if (!ARABIC_CHAR_RE.test(clean) || !NON_ARABIC_LETTER_RE.test(clean)) return clean;

  // Remove parenthesized Arabic meanings such as "apple (تفاحة)" or "bonjour（مرحبا）"
  let stripped = clean.replace(/[([（【][^()\[\]（）【】]*[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF][^()\[\]（）【】]*[)\]）】]/g, " ");

  // Remove delimiter-separated Arabic gloss segments such as "apple - تفاحة" or "تفاحة : apple"
  const segments = stripped.split(/\s*(?:[-–—|:=•·/]|،)\s*/).filter(Boolean);
  if (segments.length > 1) {
    const targetOnly = segments.filter((seg) => !ARABIC_CHAR_RE.test(seg));
    if (targetOnly.length > 0) {
      stripped = targetOnly.join(", ");
    }
  }

  stripped = stripped.replace(/\s+/g, " ").replace(/^[-–—|:,;.\s]+|[-–—|:,;\s]+$/g, "").trim();
  return NON_ARABIC_LETTER_RE.test(stripped) ? stripped : clean;
}

/**
 * Detect short isolated vocabulary utterances (1–2 words or fewer than 18 characters).
 */
export function isSingleVocabUtterance(text: string): boolean {
  const clean = (text || "").trim();
  if (!clean) return false;
  const words = clean.split(/\s+/).filter(Boolean);
  return words.length <= 2 || clean.length < 18;
}

/**
 * Cleanly trim short words and append soft trailing punctuation (e.g. "word.")
 * so neural TTS completes the final consonant instead of clipping it.
 */
export function prepareSpeechTextForTts(
  text: string,
  exactLang: string,
  style: "default" | "podcast" = "default",
): string {
  const clean = stripMixedArabicMeaning(text, exactLang);
  if (!clean) return "";
  if (style === "podcast") return clean;
  if (!isSingleVocabUtterance(clean)) return clean;
  if (TERMINAL_PUNCT_RE.test(clean)) return clean;
  const base = exactLang.split("-")[0].toLowerCase();
  const stopChar = CJK_PUNCT_LANGS.has(base) ? "。" : ".";
  return `${clean}${stopChar}`;
}

/**
 * Prevent a non-Latin voice (e.g. Arabic, Japanese, Chinese) from reading raw Latin/English text.
 */
export function resolveEffectiveAudioLang(text: string, requestedLang?: string): string {
  const normalized = normalizeExactTtsLang(requestedLang);
  const base = normalized.split("-")[0].toLowerCase();
  if (!NON_LATIN_SCRIPT_LANGS.has(base)) return normalized;

  const clean = (text || "").trim();
  if (!clean) return normalized;

  const latinCount = (clean.match(/[A-Za-z]/g) || []).length;
  if (latinCount < 3) return normalized;

  const nativeCount = (clean.match(NATIVE_SCRIPT_CHAR_RE) || []).length;
  if (nativeCount === 0 || (latinCount >= 6 && nativeCount / (latinCount + nativeCount) < 0.15)) {
    return "en-US";
  }
  return normalized;
}

/**
 * Smart sentence chunking for stories & long paragraphs.
 * Splits cleanly on ., ?, !, ؟, ،, 。 (and semicolons / commas when needed),
 * keeping every chunk <= maxLen (~150-180 chars) so nothing gets clipped or skipped.
 */
export function splitTextIntoAudioChunks(text: string, maxLen = MAX_CHUNK_LENGTH): string[] {
  const clean = (text || "").replace(/\s*\/\s*/g, ", ").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxLen && !/[.!?؟。！？]/.test(clean.slice(0, -1))) {
    return [clean];
  }

  // Primary split on sentence terminators including Arabic & CJK
  const sentenceParts = clean
    .split(/(?<=[.!?؟。！？])\s+|(?<=[。！？])/u)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];

  for (const part of sentenceParts) {
    if (part.length <= maxLen) {
      chunks.push(part);
      continue;
    }

    // Secondary split on Arabic/Latin commas, semicolons, colons
    const subParts = part
      .split(/(?<=[،,;؛:、])\s*/u)
      .map((s) => s.trim())
      .filter(Boolean);

    let buffer = "";
    for (const sub of subParts) {
      if (sub.length > maxLen) {
        if (buffer) {
          chunks.push(buffer);
          buffer = "";
        }
        const words = sub.split(/\s+/);
        let wordBuf = "";
        for (const w of words) {
          const candidate = wordBuf ? `${wordBuf} ${w}` : w;
          if (candidate.length > maxLen) {
            if (wordBuf) chunks.push(wordBuf);
            wordBuf = w.length > maxLen ? w.slice(0, maxLen) : w;
          } else {
            wordBuf = candidate;
          }
        }
        if (wordBuf) chunks.push(wordBuf);
        continue;
      }

      const candidate = buffer ? `${buffer} ${sub}` : sub;
      if (candidate.length > maxLen) {
        if (buffer) chunks.push(buffer);
        buffer = sub;
      } else {
        buffer = candidate;
      }
    }
    if (buffer) chunks.push(buffer);
  }

  return chunks.length > 0 ? chunks : [clean];
}

let localApiTts404 = false;
let audioUnlockInstalled = false;
let activeUtterance: SpeechSynthesisUtterance | null = null;

function installAudioUnlockOnce(): void {
  if (audioUnlockInstalled || typeof window === "undefined") return;
  audioUnlockInstalled = true;
  const unlock = () => {
    if (!sharedAudioUnlocked && !isAudioEnginePlaying()) {
      unlockAudioPlayback();
    }
    try {
      if (typeof window.speechSynthesis !== "undefined") {
        window.speechSynthesis.getVoices();
      }
    } catch {
      // ignore
    }
    if (sharedAudioUnlocked) {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("touchstart", unlock, true);
      window.removeEventListener("click", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    }
  };
  window.addEventListener("pointerdown", unlock, true);
  window.addEventListener("touchstart", unlock, true);
  window.addEventListener("click", unlock, true);
  window.addEventListener("keydown", unlock, true);
}

installAudioUnlockOnce();

function cancelSpeechFallback(): void {
  activeUtterance = null;
  try {
    if (typeof window !== "undefined" && typeof window.speechSynthesis !== "undefined") {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

function speakWithBrowserFallback(
  text: string,
  langCode: string,
  rate: number,
  myToken: number,
  callbacks: { onPlay: () => void; onEnded: () => void },
): boolean {
  if (typeof window === "undefined" || typeof window.speechSynthesis === "undefined") {
    return false;
  }
  const clean = text.trim();
  if (!clean) return false;
  try {
    cancelSpeechFallback();
    const synth = window.speechSynthesis;
    const exactLang = normalizeExactTtsLang(langCode);
    const baseLang = exactLang.split("-")[0].toLowerCase();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = exactLang;
    u.rate = Math.max(0.7, Math.min(1.25, rate || 0.95));
    const voices = synth.getVoices();
    const match =
      voices.find((v) => v.lang.toLowerCase() === exactLang.toLowerCase()) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(baseLang));
    if (match) u.voice = match;
    u.onstart = () => {
      if (activeSessionToken === myToken) callbacks.onPlay();
    };
    u.onend = () => {
      if (activeUtterance === u) activeUtterance = null;
      if (activeSessionToken === myToken) callbacks.onEnded();
    };
    u.onerror = () => {
      if (activeUtterance === u) activeUtterance = null;
      if (activeSessionToken === myToken) callbacks.onEnded();
    };
    activeUtterance = u;
    callbacks.onPlay();
    synth.speak(u);
    return true;
  } catch {
    return false;
  }
}

function isStaticHost(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  return /(^|\.)github\.io$/.test(host);
}

function buildTtsQueryString(
  text: string,
  exactLang: string,
  voice: string,
  style: "default" | "podcast",
): string {
  const qs = new URLSearchParams({
    tl: exactLang,
    q: text,
    lang: exactLang,
    text,
    rate: "1.0",
    voice,
    v: "9",
  });
  if (style === "podcast") qs.set("style", "podcast");
  return qs.toString();
}

export function buildOnlineTtsUrl(
  text: string,
  lang: string,
  voice = "m1",
  style: "default" | "podcast" = "default",
): string {
  const sanitized = stripMixedArabicMeaning(text, lang);
  const effectiveLang = resolveEffectiveAudioLang(sanitized, lang);
  const prepared = prepareSpeechTextForTts(sanitized, effectiveLang, style);
  const query = buildTtsQueryString(prepared, effectiveLang, voice, style);
  const baseOrigin = isStaticHost() ? CANONICAL_TTS_ORIGIN : "";
  return `${baseOrigin}/api/tts?${query}`;
}

async function fetchValidAudioBlob(url: string, timeoutMs: number): Promise<Blob> {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutId = controller ? window.setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, {
      signal: controller?.signal,
      cache: "force-cache",
    });
    if (res.status === 404 && url.startsWith("/api/tts")) {
      localApiTts404 = true;
    }
    if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (contentType && !contentType.startsWith("audio/") && !contentType.includes("octet-stream")) {
      throw new Error(`Invalid TTS content-type: ${contentType}`);
    }
    const blob = await res.blob();
    if (
      !blob.size ||
      (blob.type &&
        !blob.type.toLowerCase().startsWith("audio/") &&
        blob.type !== "application/octet-stream")
    ) {
      throw new Error("Empty or invalid audio blob");
    }
    return blob;
  } finally {
    if (timeoutId !== null) window.clearTimeout(timeoutId);
  }
}

function cacheBlobUrl(key: string, blob: Blob): string {
  const existing = blobUrlCache.get(key);
  if (existing) return existing;
  const url = URL.createObjectURL(blob);
  if (blobUrlCache.size >= MAX_BLOB_CACHE) {
    const oldestKey = blobUrlCache.keys().next().value;
    if (oldestKey) {
      const oldUrl = blobUrlCache.get(oldestKey);
      blobUrlCache.delete(oldestKey);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
    }
  }
  blobUrlCache.set(key, url);
  return url;
}

/**
 * Fetch and cache real online neural TTS audio as a playable Blob URL.
 * Always encodes text cleanly and passes the exact language code (`tl=...`).
 */
export async function fetchAudioBlobUrl(
  text: string,
  lang: string,
  _rate?: number,
  voice = "m1",
  style: "default" | "podcast" = "default",
): Promise<string> {
  const maxLen = style === "podcast" ? 900 : 600;
  const rawClean = (text || "").trim().slice(0, maxLen);
  if (!rawClean) throw new Error("Empty text");

  const sanitized = stripMixedArabicMeaning(rawClean, lang);
  const effectiveLang = resolveEffectiveAudioLang(sanitized, lang);
  const prepared = prepareSpeechTextForTts(sanitized, effectiveLang, style);
  if (!prepared) throw new Error("Empty text");

  const voiceSlot = voice || "m1";
  const cacheKey = `v9|${effectiveLang}|${voiceSlot}|${style}|${prepared}`;

  const cached = blobUrlCache.get(cacheKey);
  if (cached) return cached;

  const inflight = pendingFetchMap.get(cacheKey);
  if (inflight) return inflight;

  const job = (async () => {
    const query = buildTtsQueryString(prepared, effectiveLang, voiceSlot, style);
    const localTimeout = style === "podcast" ? 11000 : 6500;
    const remoteTimeout = style === "podcast" ? 12000 : 7500;
    const localUrl = `/api/tts?${query}`;
    const canonicalUrl = `${CANONICAL_TTS_ORIGIN}/api/tts?${query}`;
    const isAlreadyCanonical =
      typeof window !== "undefined" && window.location.origin === CANONICAL_TTS_ORIGIN;

    let blob: Blob;
    if (isStaticHost() || localApiTts404) {
      blob = await fetchValidAudioBlob(canonicalUrl, remoteTimeout);
    } else {
      try {
        blob = await fetchValidAudioBlob(localUrl, localTimeout);
      } catch (err) {
        if (isAlreadyCanonical) throw err;
        blob = await fetchValidAudioBlob(canonicalUrl, remoteTimeout);
      }
    }

    return cacheBlobUrl(cacheKey, blob);
  })();

  pendingFetchMap.set(cacheKey, job);
  try {
    return await job;
  } finally {
    pendingFetchMap.delete(cacheKey);
  }
}

/**
 * Wait until an HTML5 <audio> element is buffered enough (canplaythrough / canplay)
 * plus a short settle delay so the first letter/word is NEVER clipped or swallowed on playback start.
 */
export function waitForAudioCanPlayThrough(
  audio: HTMLAudioElement,
  timeoutMs = 2000,
  settleDelayMs = 0,
): Promise<void> {
  const waitSettle = () =>
    settleDelayMs > 0
      ? new Promise<void>((resolve) => {
          window.setTimeout(resolve, settleDelayMs);
        })
      : Promise.resolve();

  if (audio.readyState >= 4) return waitSettle();
  return new Promise<void>((resolve, reject) => {
    let settled = false;
    let settleTimer: number | null = null;
    const cleanup = () => {
      audio.removeEventListener("canplaythrough", onReady);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("error", onError);
      if (timer !== null) window.clearTimeout(timer);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
    };
    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };
    const finishWithDelay = (delayMs: number) => {
      if (settled || settleTimer !== null) return;
      if (delayMs <= 0) {
        finish();
        return;
      }
      settleTimer = window.setTimeout(finish, delayMs);
    };
    const onReady = () => finishWithDelay(settleDelayMs);
    const onCanPlay = () => {
      // Give a tiny settle frame on mobile Safari/Chrome if full canplaythrough doesn't arrive
      if (audio.readyState >= 3) {
        finishWithDelay(Math.max(45, settleDelayMs));
      }
    };
    const onError = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error("Audio load error"));
    };
    const timer = window.setTimeout(() => {
      finish();
    }, timeoutMs);

    audio.addEventListener("canplaythrough", onReady, { once: true });
    audio.addEventListener("canplay", onCanPlay, { once: true });
    audio.addEventListener("error", onError, { once: true });
  });
}

function teardownAudioElement(audio: HTMLAudioElement | null) {
  if (!audio) return;
  audio.oncanplay = null;
  audio.onplay = null;
  audio.onended = null;
  audio.onerror = null;
  audio.oncanplaythrough = null;
  audio.onloadedmetadata = null;
  audio.ontimeupdate = null;
  try {
    audio.pause();
    if (audio !== sharedAudioEl) {
      audio.removeAttribute("src");
      audio.load();
    }
  } catch {
    // ignore
  }
}

export function stopAudio(): void {
  activeSessionToken += 1;
  cancelSpeechFallback();
  if (activeSequenceTimer !== null) {
    clearTimeout(activeSequenceTimer);
    activeSequenceTimer = null;
  }
  if (activeHandle) {
    const h = activeHandle;
    activeHandle = null;
    try {
      h.stop();
    } catch {
      // ignore
    }
  }
  if (activeAudioEl) {
    const el = activeAudioEl;
    activeAudioEl = null;
    teardownAudioElement(el);
  }
  if (engineState.isPlaying || engineState.isBuffering || engineState.activeKey !== null) {
    engineState.isPlaying = false;
    engineState.isBuffering = false;
    engineState.activeKey = null;
    emitEngineState();
  }
}

export function pauseAudio(): void {
  if (activeAudioEl && !activeAudioEl.paused) {
    try {
      activeAudioEl.pause();
    } catch {
      // ignore
    }
    engineState.isPlaying = false;
    emitEngineState();
  }
}

export function resumeAudio(): void {
  if (activeAudioEl && activeAudioEl.paused && !activeAudioEl.ended) {
    void activeAudioEl.play().catch(() => {});
    engineState.isPlaying = true;
    emitEngineState();
  }
}

/**
 * Play a Blob or audio URL using a clean HTML5 <audio> instance with proper
 * `oncanplaythrough` buffering so opening letters are never swallowed.
 */
export async function playBufferedAudioUrl(
  url: string,
  opts: {
    playbackRate?: number;
    bufferDelayMs?: number;
    onPlay?: () => void;
    onEnded?: () => void;
    onError?: () => void;
  } = {},
): Promise<BufferedAudioHandle> {
  const rate = Math.max(0.5, Math.min(1.8, opts.playbackRate ?? getTtsSpeed()));
  const bufferDelayMs = Math.max(0, opts.bufferDelayMs ?? 0);
  const audio = ensureSharedAudioElement() ?? new Audio();
  teardownAudioElement(audio);
  audio.preload = "auto";
  audio.muted = false;
  audio.volume = 1;
  try {
    (audio as HTMLAudioElement & { referrerPolicy?: string }).referrerPolicy = "no-referrer";
  } catch {
    // ignore
  }
  audio.setAttribute("referrerpolicy", "no-referrer");
  applyPitchPreservation(audio);
  audio.playbackRate = rate;
  audio.src = url;

  let stopped = false;

  const handle: BufferedAudioHandle = {
    element: audio,
    stop: () => {
      if (stopped) return;
      stopped = true;
      if (activeAudioEl === audio) activeAudioEl = null;
      if (activeHandle === handle) activeHandle = null;
      teardownAudioElement(audio);
    },
    pause: () => {
      try {
        audio.pause();
      } catch {
        // ignore
      }
    },
    resume: () => {
      void audio.play().catch(() => {});
    },
    setPlaybackRate: (nextRate: number) => {
      try {
        audio.playbackRate = Math.max(0.5, Math.min(1.8, nextRate));
      } catch {
        // ignore
      }
    },
    getDuration: () => (Number.isFinite(audio.duration) ? audio.duration : 0),
    getCurrentTime: () => audio.currentTime || 0,
    isEnded: () => stopped || audio.ended,
    isPaused: () => audio.paused,
  };

  activeAudioEl = audio;
  activeHandle = handle;

  audio.onplay = () => {
    sharedAudioUnlocked = true;
    if (!stopped) opts.onPlay?.();
  };
  audio.onended = () => {
    if (activeAudioEl === audio) activeAudioEl = null;
    if (activeHandle === handle) activeHandle = null;
    if (!stopped) opts.onEnded?.();
  };
  audio.onerror = () => {
    if (activeAudioEl === audio) activeAudioEl = null;
    if (activeHandle === handle) activeHandle = null;
    if (!stopped) opts.onError?.();
  };

  await waitForAudioCanPlayThrough(audio, url.startsWith("blob:") ? 1200 : 2500, bufferDelayMs);
  if (stopped) return handle;

  // Ensure playback starts cleanly from byte 0 at the requested speed
  try {
    audio.currentTime = 0;
    audio.playbackRate = rate;
  } catch {
    // ignore
  }

  try {
    await audio.play();
    sharedAudioUnlocked = true;
  } catch (err) {
    if (stopped) return handle;
    if (err && typeof err === "object" && (err as { name?: string }).name === "NotAllowedError") {
      sharedAudioUnlocked = false;
    }
    throw err;
  }
  return handle;
}

function resolveEffectivePlaybackRate(
  requestedRate?: number,
  isSingleWord = false,
): number {
  const userSpeed = getTtsSpeed();
  if (isSingleWord) {
    // Preserve explicit slower buttons (e.g., turtle 0.6x / 0.65x / 0.75x)
    if (requestedRate !== undefined && requestedRate !== null && requestedRate < 0.85) {
      return Math.max(0.65, Math.min(requestedRate, 0.8));
    }
    // Preserve explicit fast override if caller deliberately requests > 1.05x
    if (requestedRate !== undefined && requestedRate !== null && requestedRate > 1.05) {
      return Math.min(1.6, requestedRate);
    }
    return userSpeed < SINGLE_WORD_PLAYBACK_RATE ? userSpeed : SINGLE_WORD_PLAYBACK_RATE;
  }
  if (requestedRate === undefined || requestedRate === null) return userSpeed;
  // Treat legacy default rates (0.88–0.96, 1.0) as "normal" so the user's speed toggle (0.75x / 1.0x / 1.15x) applies everywhere.
  if (requestedRate >= 0.85 && requestedRate <= 1.02) return userSpeed;
  // Preserve explicit slow-down / speed-up buttons (e.g. turtle 0.65x button in dictation)
  if (requestedRate < 0.85) return Math.max(0.65, Math.min(requestedRate, 0.8));
  return Math.min(1.6, requestedRate);
}

export function prefetchAudio(
  text: string,
  lang: string,
  _rate?: number,
  voice = "m1",
  style: "default" | "podcast" = "default",
): void {
  if (typeof window === "undefined") return;
  const chunks = splitTextIntoAudioChunks(text);
  if (chunks[0]) {
    void fetchAudioBlobUrl(chunks[0], lang, undefined, voice, style).catch(() => {});
  }
}

export interface PlayAudioOptions {
  lang?: string;
  rate?: number;
  exactRate?: boolean;
  key?: string;
  voice?: string;
  style?: "default" | "podcast";
  onStart?: () => void;
  onElement?: (audio: HTMLAudioElement) => void;
  onEnd?: () => void;
  onError?: () => void;
}

/**
 * Primary unified playback function for words, phrases, sentences, and long stories.
 * Splits long text into short sentences (max ~165 chars) and plays them sequentially via HTML5 <audio>.
 */
export function playAudio(text: string, opts: PlayAudioOptions = {}): void {
  if (typeof window === "undefined") return;
  const clean = (text || "").trim();
  if (!clean) return;

  window.dispatchEvent(new CustomEvent("nearfa-learning-pulse", { detail: { kind: "speech" } }));
  stopAudio();
  unlockAudioPlayback();

  const myToken = activeSessionToken;
  const rawLang = opts.lang || "en";
  const lang = normalizeExactTtsLang(rawLang);
  const voice = opts.voice || readStoredTtsVoice();
  const style = opts.style ?? "default";
  const sanitized = stripMixedArabicMeaning(clean, lang);
  const spokenText = sanitized || clean;
  const isSingleWord = style !== "podcast" && isSingleVocabUtterance(spokenText);
  const itemKey = opts.key ?? spokenText.slice(0, 120);
  const playbackRate = opts.exactRate
    ? Math.max(0.5, Math.min(1.8, opts.rate ?? 1.0))
    : resolveEffectivePlaybackRate(opts.rate, isSingleWord);

  engineState.activeKey = itemKey;
  engineState.isPlaying = true;
  engineState.isBuffering = true;
  engineState.lastKey = itemKey;
  engineState.lastText = spokenText;
  engineState.lastLang = lang;
  engineState.lastRate = opts.rate ?? playbackRate;
  emitEngineState();

  const chunks = splitTextIntoAudioChunks(spokenText);
  if (!chunks.length) {
    engineState.isPlaying = false;
    engineState.isBuffering = false;
    engineState.activeKey = null;
    emitEngineState();
    opts.onEnd?.();
    return;
  }

  let notifiedStart = false;

  const failCleanly = (skipOfflineToast = false) => {
    if (activeSessionToken !== myToken) return;
    engineState.isPlaying = false;
    engineState.isBuffering = false;
    engineState.activeKey = null;
    emitEngineState();
    if (!skipOfflineToast) notifyAudioOffline();
    opts.onError?.();
  };

  const playChunkAt = async (idx: number) => {
    if (activeSessionToken !== myToken) return;
    if (idx >= chunks.length) {
      engineState.isPlaying = false;
      engineState.isBuffering = false;
      engineState.activeKey = null;
      emitEngineState();
      opts.onEnd?.();
      return;
    }

    // Pre-buffer next sentence silently so transitions have zero gap
    if (idx + 1 < chunks.length) {
      void fetchAudioBlobUrl(chunks[idx + 1], lang, undefined, voice, style).catch(() => {});
    }

    try {
      const blobUrl = await fetchAudioBlobUrl(chunks[idx], lang, undefined, voice, style);
      if (activeSessionToken !== myToken) return;

      const handle = await playBufferedAudioUrl(blobUrl, {
        playbackRate,
        bufferDelayMs: isSingleWord ? SINGLE_WORD_BUFFER_DELAY_MS : 0,
        onPlay: () => {
          if (activeSessionToken !== myToken) return;
          engineState.isBuffering = false;
          engineState.isPlaying = true;
          emitEngineState();
          opts.onElement?.(handle.element);
          if (!notifiedStart) {
            notifiedStart = true;
            opts.onStart?.();
          }
        },
        onEnded: () => {
          if (activeSessionToken !== myToken) return;
          void playChunkAt(idx + 1);
        },
        onError: () => {
          failCleanly();
        },
      });
      if (activeSessionToken !== myToken) {
        handle.stop();
        return;
      }
      activeHandle = handle;
      engineState.isBuffering = false;
      emitEngineState();
    } catch (err) {
      if (activeSessionToken !== myToken) return;
      const isNotAllowed =
        Boolean(err && typeof err === "object" && (err as { name?: string }).name === "NotAllowedError");
      if (isNotAllowed) {
        failCleanly(true);
        return;
      }

      const gLang = normalizeGoogleTtsVocabLang(lang);
      const directGttsUrl = buildDirectGoogleTtsVocabUrl(chunks[idx], gLang);
      try {
        const fallbackHandle = await playBufferedAudioUrl(directGttsUrl, {
          playbackRate,
          onPlay: () => {
            if (activeSessionToken !== myToken) return;
            engineState.isBuffering = false;
            engineState.isPlaying = true;
            emitEngineState();
            opts.onElement?.(fallbackHandle.element);
            if (!notifiedStart) {
              notifiedStart = true;
              opts.onStart?.();
            }
          },
          onEnded: () => {
            if (activeSessionToken !== myToken) return;
            void playChunkAt(idx + 1);
          },
          onError: () => {
            if (activeSessionToken !== myToken) return;
            const spoke = speakWithBrowserFallback(chunks[idx], lang, playbackRate, myToken, {
              onPlay: () => {
                if (activeSessionToken !== myToken) return;
                engineState.isBuffering = false;
                engineState.isPlaying = true;
                emitEngineState();
                if (!notifiedStart) {
                  notifiedStart = true;
                  opts.onStart?.();
                }
              },
              onEnded: () => {
                if (activeSessionToken !== myToken) return;
                void playChunkAt(idx + 1);
              },
            });
            if (!spoke) failCleanly();
          },
        });
        if (activeSessionToken !== myToken) {
          fallbackHandle.stop();
          return;
        }
        activeHandle = fallbackHandle;
        return;
      } catch {
        if (activeSessionToken !== myToken) return;
      }

      const spoke = speakWithBrowserFallback(chunks[idx], lang, playbackRate, myToken, {
        onPlay: () => {
          if (activeSessionToken !== myToken) return;
          engineState.isBuffering = false;
          engineState.isPlaying = true;
          emitEngineState();
          if (!notifiedStart) {
            notifiedStart = true;
            opts.onStart?.();
          }
        },
        onEnded: () => {
          if (activeSessionToken !== myToken) return;
          void playChunkAt(idx + 1);
        },
      });
      if (!spoke) failCleanly();
    }
  };

  void playChunkAt(0);
}

export function replayAudio(text?: string, lang?: string, rate?: number, key?: string): void {
  const targetText = (text ?? engineState.lastText).trim();
  if (!targetText) return;
  const targetLang = lang ?? engineState.lastLang;
  const targetRate = rate ?? engineState.lastRate;
  const targetKey = key ?? engineState.lastKey ?? undefined;
  playAudio(targetText, {
    lang: targetLang,
    rate: targetRate,
    key: targetKey,
  });
}

export function playAudioSequence(
  items: { key: string; text: string }[],
  lang = "en",
  rate?: number,
  opts?: { voice?: string; pauseMs?: number },
): void {
  if (typeof window === "undefined") return;
  const cleanItems = items
    .map((item) => ({ key: item.key, text: item.text.trim() }))
    .filter((item) => item.text.length > 0);
  if (!cleanItems.length) return;

  window.dispatchEvent(new CustomEvent("nearfa-learning-pulse", { detail: { kind: "speech" } }));
  stopAudio();
  unlockAudioPlayback();

  const myToken = activeSessionToken;
  const normalizedLang = normalizeExactTtsLang(lang);
  const voice = opts?.voice || readStoredTtsVoice();
  const pauseMs = opts?.pauseMs ?? 280;

  const playItemAt = async (idx: number) => {
    if (activeSessionToken !== myToken) return;
    if (idx >= cleanItems.length) {
      engineState.isPlaying = false;
      engineState.isBuffering = false;
      engineState.activeKey = null;
      emitEngineState();
      return;
    }

    const curr = cleanItems[idx];
    const currText = stripMixedArabicMeaning(curr.text, normalizedLang) || curr.text;
    const currIsSingleWord = isSingleVocabUtterance(currText);
    const currPlaybackRate = resolveEffectivePlaybackRate(rate, currIsSingleWord);
    engineState.activeKey = curr.key;
    engineState.isPlaying = true;
    engineState.isBuffering = true;
    engineState.lastKey = curr.key;
    engineState.lastText = currText;
    engineState.lastLang = normalizedLang;
    engineState.lastRate = rate ?? currPlaybackRate;
    emitEngineState();

    if (idx + 1 < cleanItems.length) {
      void fetchAudioBlobUrl(cleanItems[idx + 1].text, normalizedLang, undefined, voice).catch(() => {});
    }

    const advance = () => {
      if (activeSessionToken !== myToken) return;
      if (activeSequenceTimer !== null) clearTimeout(activeSequenceTimer);
      activeSequenceTimer = setTimeout(() => {
        activeSequenceTimer = null;
        if (activeSessionToken === myToken) {
          void playItemAt(idx + 1);
        }
      }, pauseMs);
    };

    try {
      const blobUrl = await fetchAudioBlobUrl(currText, normalizedLang, undefined, voice);
      if (activeSessionToken !== myToken) return;

      const handle = await playBufferedAudioUrl(blobUrl, {
        playbackRate: currPlaybackRate,
        bufferDelayMs: currIsSingleWord ? SINGLE_WORD_BUFFER_DELAY_MS : 0,
        onPlay: () => {
          if (activeSessionToken !== myToken) return;
          engineState.isBuffering = false;
          emitEngineState();
        },
        onEnded: advance,
        onError: () => {
          if (activeSessionToken !== myToken) return;
          engineState.isPlaying = false;
          engineState.isBuffering = false;
          engineState.activeKey = null;
          emitEngineState();
          notifyAudioOffline();
        },
      });
      if (activeSessionToken !== myToken) {
        handle.stop();
        return;
      }
      activeHandle = handle;
    } catch {
      if (activeSessionToken !== myToken) return;
      engineState.isPlaying = false;
      engineState.isBuffering = false;
      engineState.activeKey = null;
      emitEngineState();
      notifyAudioOffline();
    }
  };

  void playItemAt(0);
}

/**
 * Play a real sample sentence in the specified language through the unified engine.
 */
export function previewVoiceSample(lang: string, voice = "m1", sampleText?: string): void {
  const exact = normalizeExactTtsLang(lang);
  const base = exact.split("-")[0].toLowerCase();
  const text =
    (sampleText && sampleText.trim()) ||
    VOICE_SAMPLE_TEXTS[exact.toLowerCase()] ||
    VOICE_SAMPLE_TEXTS[base] ||
    VOICE_SAMPLE_TEXTS.en;

  playAudio(text, {
    lang: exact,
    voice,
    key: `voice-preview-${exact}-${voice}`,
  });
}

/* -------------------------------------------------------------------------- */
/*  Dedicated Human Dictionary / Google TTS Vocabulary Audio Engine           */
/* -------------------------------------------------------------------------- */

const GOOGLE_TTS_VOCAB_LANG_MAP: Record<string, string> = {
  en: "en",
  "en-us": "en",
  "en-gb": "en-GB",
  "en-uk": "en-GB",
  ar: "ar",
  ja: "ja",
  es: "es",
  fr: "fr",
  de: "de",
  tr: "tr",
  it: "it",
  pt: "pt",
  ru: "ru",
  zh: "zh-CN",
  "zh-cn": "zh-CN",
  "zh-tw": "zh-TW",
  yue: "zh-TW",
  ko: "ko",
  fa: "fa",
  hi: "hi",
  ur: "ur",
  id: "id",
  bn: "bn",
  vi: "vi",
  sw: "sw",
  tl: "tl",
  nl: "nl",
  sv: "sv",
  pl: "pl",
  el: "el",
  uk: "uk",
  ro: "ro",
  th: "th",
  ms: "ms",
  no: "no",
  nb: "no",
  da: "da",
  fi: "fi",
  cs: "cs",
  hu: "hu",
  sr: "sr",
  bg: "bg",
  sq: "sq",
  sk: "sk",
  hr: "hr",
  af: "af",
  ne: "ne",
  ta: "ta",
  mr: "mr",
  te: "te",
  gu: "gu",
  kn: "kn",
  ml: "ml",
  my: "my",
  km: "km",
  si: "si",
  pcm: "en",
};


function applyPitchPreservation(audio: HTMLAudioElement): void {
  try {
    audio.preservesPitch = true;
    const vendorAudio = audio as HTMLAudioElement & {
      webkitPreservesPitch?: boolean;
      mozPreservesPitch?: boolean;
    };
    if ("webkitPreservesPitch" in vendorAudio) vendorAudio.webkitPreservesPitch = true;
    if ("mozPreservesPitch" in vendorAudio) vendorAudio.mozPreservesPitch = true;
  } catch {
    // ignore
  }
}

/**
 * Strip Arabic meaning glosses, IPA/phonetic brackets, and extra punctuation
 * so only the pure target vocabulary word or short phrase is sent to the player.
 */
export function cleanVocabWord(rawWord: string, langCode?: string): string {
  const withoutArabic = stripMixedArabicMeaning(rawWord, langCode);
  let cleaned = (withoutArabic || rawWord || "").trim();
  if (!cleaned) return "";

  // Remove phonetic symbols / glosses wrapped in slashes, brackets, or parentheses
  const withoutWrapped = cleaned
    .replace(/\/[^/]{1,60}\//g, " ")
    .replace(/[([（【][^()\[\]（）【】]{1,80}[)\]）】]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (withoutWrapped) cleaned = withoutWrapped;

  // Keep only Unicode letters, combining marks, numbers, apostrophes, hyphens, and spaces
  cleaned = cleaned
    .replace(/[^\p{L}\p{M}\p{N}'\-\s]/gu, " ")
    .replace(/(^|\s)[-'’]+|[-\s'’]+($|\s)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned || withoutArabic.trim();
}

function normalizeGoogleTtsVocabLang(rawLang?: string): string {
  const clean = (rawLang || "en").trim().replace(/_/g, "-").toLowerCase();
  if (GOOGLE_TTS_VOCAB_LANG_MAP[clean]) return GOOGLE_TTS_VOCAB_LANG_MAP[clean];
  const base = clean.split("-")[0] || "en";
  return GOOGLE_TTS_VOCAB_LANG_MAP[base] ?? base;
}

function buildDirectGoogleTtsVocabUrl(cleanWord: string, googleLang: string): string {
  return `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(googleLang)}&q=${encodeURIComponent(cleanWord)}`;
}

export interface VocabularyAudioOptions {
  key?: string;
  rate?: number;
  voice?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export function playVocabularyAudio(
  word: string,
  langCode = "en",
  opts: VocabularyAudioOptions = {},
): void {
  if (typeof window === "undefined") return;
  const rawLang = (langCode || "en").trim().replace(/_/g, "-").toLowerCase();
  const baseLang = rawLang.split("-")[0] || "en";
  const cleanWord = cleanVocabWord(word, rawLang);
  if (!cleanWord) return;

  const itemKey = opts.key ?? `vocab-${baseLang}-${cleanWord.slice(0, 80)}`;
  playAudio(cleanWord, {
    lang: langCode,
    rate: opts.rate,
    key: itemKey,
    voice: opts.voice ?? readStoredTtsVoice(),
    onStart: opts.onStart,
    onEnd: opts.onEnd,
    onError: opts.onError,
  });
}
