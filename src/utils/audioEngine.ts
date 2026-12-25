import { useEffect, useState } from "react";
import { toast } from "sonner";

/**
 * Hybrid Direct HTML5 <audio> TTS & Pronunciation Engine.
 *
 * 1. English single-word vocabulary: fetches real human MP3 pronunciation from
 *    https://api.dictionaryapi.dev/api/v2/entries/en/{word} and plays it via new Audio().
 * 2. All other languages, missing dictionary MP3s, sentences, and stories: plays
 *    Google Translate TTS (proxied same-origin via /api/tts/vocab with /api/tts and
 *    direct translate_tts fallback) via new Audio(), splitting long text into short
 *    sentences played sequentially.
 * 3. Stops any currently playing audio before starting new playback.
 * 4. Default playbackRate: 0.92 for vocabulary, 1.0 for stories and sentences.
 * 5. Zero browser SpeechSynthesis usage or fallback anywhere.
 */

export type TtsSpeedOption = 0.75 | 1.0 | 1.15;
export const TTS_SPEED_OPTIONS: readonly TtsSpeedOption[] = [0.75, 1.0, 1.15] as const;

export const DEFAULT_AUDIO_SPEED: TtsSpeedOption = 1.0;
const VOCAB_PLAYBACK_RATE = 0.92;
const SENTENCE_PLAYBACK_RATE = 1.0;
const SPEED_STORAGE_KEY = "nearfa-tts-speed";
const SPEED_CHANGE_EVENT = "nearfa-tts-speed-change";
const OFFLINE_TOAST_MESSAGE = "تحقق من اتصال الإنترنت لتشغيل الصوت";

const MAX_CHUNK_LENGTH = 160;
const DICTIONARY_TIMEOUT_MS = 3500;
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

const GOOGLE_TTS_LANG_MAP: Record<string, string> = {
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
  az: "az",
  uz: "uz",
  kk: "kk",
  ps: "ps",
  am: "am",
  zu: "zu",
  so: "so",
  ka: "ka",
  pcm: "en",
};

const ARABIC_SCRIPT_TARGET_LANGS = new Set(["ar", "fa", "ur", "ps"]);
const CJK_PUNCT_LANGS = new Set(["ja", "zh", "yue"]);
const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const NON_ARABIC_LETTER_RE =
  /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u052F\u0900-\u0DFF\u0E00-\u0EFF\u1000-\u109F\u1100-\u11FF\u1200-\u137F\u1780-\u17FF\u3040-\u30FF\u3130-\u318F\u3400-\u9FFF\uAC00-\uD7AF]/;
const TERMINAL_PUNCT_RE = /[.!?؟。！？،,;؛:…]$/;
const SINGLE_WORD_BUFFER_DELAY_MS = 60;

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

export interface PlayAudioOptions {
  lang?: string;
  rate?: number;
  exactRate?: boolean;
  voice?: string;
  key?: string;
  style?: "default" | "podcast";
  isVocab?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
  onElement?: (el: HTMLAudioElement) => void;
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

interface DictionaryMp3Record {
  us: string | null;
  uk: string | null;
  any: string | null;
}

const dictionaryMp3Cache = new Map<string, DictionaryMp3Record | null>();
const pendingDictionaryLookups = new Map<string, Promise<DictionaryMp3Record | null>>();

let activeAudioEl: HTMLAudioElement | null = null;
let sharedUnlockAudioEl: HTMLAudioElement | null = null;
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

function configureAudioElement(audio: HTMLAudioElement): HTMLAudioElement {
  audio.preload = "auto";
  audio.muted = false;
  audio.volume = 1;
  audio.crossOrigin = null;
  audio.removeAttribute("crossorigin");
  try {
    (audio as HTMLAudioElement & { referrerPolicy?: string }).referrerPolicy = "no-referrer";
  } catch {
    // ignore
  }
  audio.setAttribute("referrerpolicy", "no-referrer");
  applyPitchPreservation(audio);
  return audio;
}

function createConfiguredAudioElement(): HTMLAudioElement {
  return configureAudioElement(new Audio());
}

/**
 * Synchronously create and gesture-prime an <audio> element during a click/tap
 * BEFORE any async fetch (e.g. dictionaryapi.dev lookup), preserving iOS/Safari
 * and strict mobile autoplay activation for the entire playback session.
 */
function createPrimedAudioElement(): HTMLAudioElement | undefined {
  if (typeof window === "undefined" || typeof Audio === "undefined") return undefined;
  try {
    const audio = createConfiguredAudioElement();
    audio.muted = true;
    audio.volume = 0;
    audio.src = SILENT_WAV_DATA_URI;
    const p = audio.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        sharedAudioUnlocked = true;
      }).catch(() => {
        // ignore if called outside gesture
      });
    } else {
      sharedAudioUnlocked = true;
    }
    return audio;
  } catch {
    return undefined;
  }
}

export function unlockAudioPlayback(): void {
  if (typeof window === "undefined" || typeof Audio === "undefined") return;
  if (sharedAudioUnlocked) return;
  try {
    if (!sharedUnlockAudioEl) {
      sharedUnlockAudioEl = configureAudioElement(new Audio());
    }
    const el = configureAudioElement(sharedUnlockAudioEl);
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
  if (typeof navigator !== "undefined" && navigator.onLine !== false) return;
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

function normalizeGoogleTtsLang(rawLang?: string): string {
  const clean = (rawLang || "en").trim().replace(/_/g, "-").toLowerCase();
  if (GOOGLE_TTS_LANG_MAP[clean]) return GOOGLE_TTS_LANG_MAP[clean];
  const base = clean.split("-")[0] || "en";
  return GOOGLE_TTS_LANG_MAP[base] ?? base;
}

function isStaticTtsHost(): boolean {
  if (typeof window === "undefined") return false;
  return (
    /(^|\.)github\.io$/i.test(window.location.hostname) ||
    window.location.protocol === "file:"
  );
}

function buildDirectGoogleTtsUrl(text: string, googleLang: string): string {
  return `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(googleLang)}&q=${encodeURIComponent(text)}`;
}

function buildProxiedGoogleTtsUrl(text: string, googleLang: string): string {
  return `/api/tts/vocab?tl=${encodeURIComponent(googleLang)}&q=${encodeURIComponent(text)}`;
}

function buildServerTtsFallbackUrl(text: string, googleLang: string, rate: number): string {
  const safeRate = Math.max(0.5, Math.min(1.6, Number.isFinite(rate) ? rate : 1.0));
  return `/api/tts?tl=${encodeURIComponent(googleLang)}&q=${encodeURIComponent(text)}&rate=${encodeURIComponent(String(safeRate))}`;
}

const LIVE_AUDIO_API_ORIGIN =
  "https://ais-pre-ax3ywggljgrispzvkt7if6-328205364334.europe-west1.run.app";

function buildChunkAudioCandidateUrls(text: string, googleLang: string, rate: number): string[] {
  const clean = (text || "").trim().slice(0, 220);
  if (!clean) return [];
  const safeRate = Math.max(0.5, Math.min(1.6, Number.isFinite(rate) ? rate : 1.0));
  if (isStaticTtsHost()) {
    return [
      buildDirectGoogleTtsUrl(clean, googleLang),
      `${LIVE_AUDIO_API_ORIGIN}${buildProxiedGoogleTtsUrl(clean, googleLang)}`,
      `${LIVE_AUDIO_API_ORIGIN}/api/tts?tl=${encodeURIComponent(googleLang)}&q=${encodeURIComponent(clean)}&rate=${encodeURIComponent(String(safeRate))}`,
    ];
  }
  return [
    buildProxiedGoogleTtsUrl(clean, googleLang),
    buildServerTtsFallbackUrl(clean, googleLang, safeRate),
    buildDirectGoogleTtsUrl(clean, googleLang),
  ];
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

  let stripped = clean.replace(/[([（【][^()\[\]（）【】]*[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF][^()\[\]（）【】]*[)\]）】]/g, " ");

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
 * Detect short isolated vocabulary utterances (1-2 words without sentence punctuation).
 */
export function isSingleVocabUtterance(text: string): boolean {
  const clean = (text || "").trim();
  if (!clean) return false;
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 3) return false;
  if (words.length > 1 && /[.!?؟。！？،,;؛]/.test(clean)) return false;
  if (words.length === 1 && clean.length >= 6 && /[،,;؛、。！？!?؟]/.test(clean)) return false;
  return words.length <= 2 && clean.length <= 28;
}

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
 * keeping every chunk <= maxLen (~160 chars) so Google TTS plays sequentially without clipping.
 */
export function splitTextIntoAudioChunks(text: string, maxLen = MAX_CHUNK_LENGTH): string[] {
  const clean = (text || "").replace(/\s*\/\s*/g, ", ").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxLen && !/[.!?؟。！？]/.test(clean.slice(0, -1))) {
    return [clean];
  }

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
          if (w.length > maxLen) {
            if (wordBuf) {
              chunks.push(wordBuf);
              wordBuf = "";
            }
            for (let i = 0; i < w.length; i += maxLen) {
              const slice = w.slice(i, i + maxLen);
              if (slice.length === maxLen) {
                chunks.push(slice);
              } else {
                wordBuf = slice;
              }
            }
            continue;
          }
          const candidate = wordBuf ? `${wordBuf} ${w}` : w;
          if (candidate.length > maxLen) {
            if (wordBuf) chunks.push(wordBuf);
            wordBuf = w;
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

let audioUnlockInstalled = false;

function installAudioUnlockOnce(): void {
  if (audioUnlockInstalled || typeof window === "undefined") return;
  audioUnlockInstalled = true;
  const unlock = () => {
    if (!sharedAudioUnlocked && !isAudioEnginePlaying()) {
      unlockAudioPlayback();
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

function extractSingleEnglishLookupWord(text: string, effectiveLang: string): string | null {
  const baseLang = effectiveLang.split("-")[0].toLowerCase();
  if (baseLang !== "en") return null;

  const trimmed = (text || "").trim().replace(/[.!?]+$/, "").trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  const cleaned = cleanVocabWord(trimmed, "en");
  if (!cleaned || /\s/.test(cleaned)) return null;
  if (!/^[A-Za-z][A-Za-z'-]{0,44}$/.test(cleaned)) return null;

  return cleaned.toLowerCase();
}

function normalizeAudioHref(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) return trimmed;
  return null;
}

async function fetchDictionaryMp3Record(word: string): Promise<DictionaryMp3Record | null> {
  const key = word.trim().toLowerCase();
  if (!key) return null;

  if (dictionaryMp3Cache.has(key)) {
    return dictionaryMp3Cache.get(key) ?? null;
  }

  const inflight = pendingDictionaryLookups.get(key);
  if (inflight) return inflight;

  const job = (async (): Promise<DictionaryMp3Record | null> => {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId =
      controller && typeof window !== "undefined"
        ? window.setTimeout(() => controller.abort(), DICTIONARY_TIMEOUT_MS)
        : null;
    try {
      const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(key)}`;
      const res = await fetch(url, { signal: controller?.signal });
      if (!res.ok) {
        dictionaryMp3Cache.set(key, null);
        return null;
      }
      const data = (await res.json()) as Array<{
        phonetics?: Array<{ audio?: string }>;
      }>;
      if (!Array.isArray(data)) {
        dictionaryMp3Cache.set(key, null);
        return null;
      }

      const urls: string[] = [];
      for (const entry of data) {
        if (!entry || !Array.isArray(entry.phonetics)) continue;
        for (const p of entry.phonetics) {
          const href = normalizeAudioHref(p?.audio);
          if (href) urls.push(href);
        }
      }

      if (urls.length === 0) {
        dictionaryMp3Cache.set(key, null);
        return null;
      }

      const mp3Urls = urls.filter((u) => u.toLowerCase().includes(".mp3"));
      const pool = mp3Urls.length > 0 ? mp3Urls : urls;

      const us =
        pool.find((u) => /[-_]us\b/i.test(u)) ??
        pool.find((u) => /american/i.test(u)) ??
        null;
      const uk =
        pool.find((u) => /[-_]uk\b|[-_]gb\b/i.test(u)) ??
        pool.find((u) => /british/i.test(u)) ??
        null;
      const any = us ?? uk ?? pool[0] ?? null;

      const record: DictionaryMp3Record = { us, uk, any };
      dictionaryMp3Cache.set(key, record);
      return record;
    } catch {
      return null;
    } finally {
      if (timeoutId !== null && typeof window !== "undefined") {
        window.clearTimeout(timeoutId);
      }
    }
  })();

  pendingDictionaryLookups.set(key, job);
  try {
    return await job;
  } finally {
    pendingDictionaryLookups.delete(key);
  }
}

async function resolveDictionaryMp3Url(word: string, preferredLang: string): Promise<string | null> {
  const record = await fetchDictionaryMp3Record(word);
  if (!record) return null;
  const lower = preferredLang.toLowerCase();
  if (lower.includes("gb") || lower.includes("uk")) {
    return record.uk ?? record.any ?? record.us;
  }
  return record.us ?? record.any ?? record.uk;
}

export function buildOnlineTtsUrl(
  text: string,
  lang: string,
  _voice = "m1",
  _style: "default" | "podcast" = "default",
): string {
  const sanitized = stripMixedArabicMeaning(text, lang);
  const effectiveLang = resolveEffectiveAudioLang(sanitized, lang);
  const gLang = normalizeGoogleTtsLang(effectiveLang);
  const firstChunk =
    splitTextIntoAudioChunks(sanitized || text)[0] ?? (sanitized || text).slice(0, MAX_CHUNK_LENGTH);
  return isStaticTtsHost()
    ? buildDirectGoogleTtsUrl(firstChunk, gLang)
    : buildProxiedGoogleTtsUrl(firstChunk, gLang);
}

/**
 * Resolve a playable audio URL (real dictionary MP3 for single English words,
 * or Google Translate TTS URL otherwise).
 */
export async function fetchAudioBlobUrl(
  text: string,
  lang: string,
  _rate?: number,
  _voice = "m1",
  style: "default" | "podcast" = "default",
): Promise<string> {
  const maxLen = style === "podcast" ? 900 : 600;
  const rawClean = (text || "").trim().slice(0, maxLen);
  if (!rawClean) throw new Error("Empty text");

  const sanitized = stripMixedArabicMeaning(rawClean, lang) || rawClean;
  const effectiveLang = resolveEffectiveAudioLang(sanitized, lang);

  if (style !== "podcast") {
    const singleEn = extractSingleEnglishLookupWord(sanitized, effectiveLang);
    if (singleEn) {
      const mp3Url = await resolveDictionaryMp3Url(singleEn, effectiveLang);
      if (mp3Url) return mp3Url;
    }
  }

  const gLang = normalizeGoogleTtsLang(effectiveLang);
  const firstChunk = splitTextIntoAudioChunks(sanitized)[0] ?? sanitized.slice(0, MAX_CHUNK_LENGTH);
  return isStaticTtsHost()
    ? buildDirectGoogleTtsUrl(firstChunk, gLang)
    : buildProxiedGoogleTtsUrl(firstChunk, gLang);
}

/**
 * Wait until an HTML5 <audio> element is ready to play cleanly without clipping opening syllables.
 */
export function waitForAudioCanPlayThrough(
  audio: HTMLAudioElement,
  timeoutMs = 4500,
  settleDelayMs = 0,
): Promise<void> {
  const waitSettle = () =>
    settleDelayMs > 0
      ? new Promise<void>((resolve) => {
          window.setTimeout(resolve, settleDelayMs);
        })
      : Promise.resolve();

  if (audio.error) {
    return Promise.reject(new Error("Audio load error"));
  }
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
      if (audio.error) {
        reject(new Error("Audio load error"));
        return;
      }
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
      if (audio.readyState >= 3) {
        finishWithDelay(Math.max(30, settleDelayMs));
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

function clearAudioHandlers(audio: HTMLAudioElement | null) {
  if (!audio) return;
  audio.oncanplay = null;
  audio.onplay = null;
  audio.onended = null;
  audio.onerror = null;
  audio.oncanplaythrough = null;
  audio.onloadedmetadata = null;
  audio.ontimeupdate = null;
}

function teardownAudioElement(audio: HTMLAudioElement | null) {
  if (!audio) return;
  clearAudioHandlers(audio);
  try {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  } catch {
    // ignore
  }
}

export function stopAudio(): void {
  activeSessionToken += 1;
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
 * Play an audio URL using a configured or gesture-primed `HTMLAudioElement`,
 * waiting cleanly for buffering and wiring stop/pause/rate controls.
 */
export async function playBufferedAudioUrl(
  url: string,
  opts: {
    playbackRate?: number;
    bufferDelayMs?: number;
    audioElement?: HTMLAudioElement;
    preserveElementOnFail?: boolean;
    onPlay?: (el: HTMLAudioElement) => void;
    onEnded?: () => void;
    onError?: () => void;
  } = {},
): Promise<BufferedAudioHandle> {
  const reuseProvided = Boolean(opts.audioElement);
  if (activeAudioEl && activeAudioEl !== opts.audioElement) {
    const prev = activeAudioEl;
    activeAudioEl = null;
    teardownAudioElement(prev);
  }

  const rate = Math.max(0.5, Math.min(1.8, opts.playbackRate ?? SENTENCE_PLAYBACK_RATE));
  const bufferDelayMs = Math.max(0, opts.bufferDelayMs ?? 0);
  const audio = opts.audioElement
    ? configureAudioElement(opts.audioElement)
    : createConfiguredAudioElement();

  clearAudioHandlers(audio);
  try {
    audio.pause();
  } catch {
    // ignore
  }
  audio.playbackRate = rate;
  audio.src = url;
  try {
    audio.load();
  } catch {
    // ignore
  }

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
    if (activeHandle !== handle) return;
    sharedAudioUnlocked = true;
    if (!stopped) opts.onPlay?.(audio);
  };
  audio.onended = () => {
    if (activeAudioEl === audio && activeHandle === handle) activeAudioEl = null;
    if (activeHandle === handle) activeHandle = null;
    if (!stopped) opts.onEnded?.();
  };

  const cleanupFailedStart = () => {
    if (activeHandle === handle) {
      activeHandle = null;
      if (!opts.preserveElementOnFail) {
        if (activeAudioEl === audio) activeAudioEl = null;
        teardownAudioElement(audio);
      } else {
        clearAudioHandlers(audio);
      }
    } else if (!opts.preserveElementOnFail && !reuseProvided) {
      teardownAudioElement(audio);
    }
  };

  try {
    await waitForAudioCanPlayThrough(audio, url.startsWith("blob:") ? 1500 : 4500, bufferDelayMs);
  } catch (err) {
    cleanupFailedStart();
    throw err;
  }

  if (stopped) return handle;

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
    cleanupFailedStart();
    throw err;
  }

  // Attach post-start error handler only after initial load+play succeeded so
  // startup errors cleanly reject the returned promise once without racing.
  if (!stopped && activeHandle === handle) {
    audio.onerror = () => {
      if (activeHandle !== handle) return;
      if (activeAudioEl === audio && !reuseProvided) activeAudioEl = null;
      activeHandle = null;
      if (!stopped) opts.onError?.();
    };
  }
  return handle;
}

function resolveEffectivePlaybackRate(
  requestedRate?: number,
  isVocab = false,
): number {
  const userSpeed = getTtsSpeed();
  if (isVocab) {
    if (requestedRate !== undefined && requestedRate !== null && requestedRate < 0.85) {
      return Math.max(0.5, Math.min(requestedRate, 0.82));
    }
    if (requestedRate !== undefined && requestedRate !== null && requestedRate > 1.05) {
      return Math.min(1.6, requestedRate);
    }
    if (userSpeed === 0.75) return 0.75;
    if (userSpeed === 1.15) return 1.15;
    return VOCAB_PLAYBACK_RATE;
  }

  if (requestedRate === undefined || requestedRate === null) return userSpeed;
  if (requestedRate >= 0.85 && requestedRate <= 1.02) return userSpeed;
  if (requestedRate < 0.85) return Math.max(0.5, Math.min(requestedRate, 0.82));
  return Math.min(1.6, requestedRate);
}

export function prefetchAudio(
  text: string,
  lang: string,
  _rate?: number,
  _voice = "m1",
  style: "default" | "podcast" = "default",
): void {
  if (typeof window === "undefined" || style === "podcast") return;
  const sanitized = stripMixedArabicMeaning(text, lang);
  const effectiveLang = resolveEffectiveAudioLang(sanitized, lang);
  const singleEn = extractSingleEnglishLookupWord(sanitized, effectiveLang);
  if (singleEn) {
    void fetchDictionaryMp3Record(singleEn).catch(() => {});
  }
}

function isAudioErrorName(err: unknown, targetName: string): boolean {
  return Boolean(err && typeof err === "object" && (err as { name?: string }).name === targetName);
}

function playUrlCandidateChain(
  urls: string[],
  opts: {
    myToken: number;
    playbackRate: number;
    bufferDelayMs: number;
    sessionAudioEl?: HTMLAudioElement;
    onPlay: (el: HTMLAudioElement) => void;
    onEnded: () => void;
    onAllFailed: (skipOfflineToast: boolean) => void;
  },
): void {
  const tryAt = async (idx: number, sawNotAllowed: boolean) => {
    if (activeSessionToken !== opts.myToken) return;
    if (idx >= urls.length) {
      opts.onAllFailed(sawNotAllowed);
      return;
    }

    const url = urls[idx];
    let finishedOrFailed = false;

    const advanceToNext = (nextNotAllowed: boolean) => {
      if (finishedOrFailed || activeSessionToken !== opts.myToken) return;
      finishedOrFailed = true;
      void tryAt(idx + 1, nextNotAllowed);
    };

    try {
      const handle = await playBufferedAudioUrl(url, {
        playbackRate: opts.playbackRate,
        bufferDelayMs: opts.bufferDelayMs,
        audioElement: opts.sessionAudioEl,
        preserveElementOnFail: Boolean(opts.sessionAudioEl),
        onPlay: (el) => {
          if (activeSessionToken !== opts.myToken) return;
          opts.onPlay(el);
        },
        onEnded: () => {
          if (finishedOrFailed || activeSessionToken !== opts.myToken) return;
          finishedOrFailed = true;
          opts.onEnded();
        },
        onError: () => {
          advanceToNext(sawNotAllowed);
        },
      });
      if (activeSessionToken !== opts.myToken) {
        handle.stop();
        return;
      }
      activeHandle = handle;
    } catch (err) {
      if (activeSessionToken !== opts.myToken) return;
      if (isAudioErrorName(err, "AbortError")) return;
      const isNotAllowed = isAudioErrorName(err, "NotAllowedError");
      advanceToNext(sawNotAllowed || isNotAllowed);
    }
  };

  void tryAt(0, false);
}

/**
 * Primary unified playback function for vocabulary, sentences, and long stories.
 * - Stops any running audio before starting.
 * - English single-word vocabulary: fetches real human MP3 from dictionaryapi.dev and plays with new Audio().
 * - Everything else (or missing MP3): plays Google Translate TTS (/api/tts/vocab -> /api/tts -> direct translate_tts)
 *   via new Audio() with sequential sentence chunking.
 * - Playback rate: 0.92 for vocabulary, 1.0 for stories & sentences.
 */
export function playAudio(text: string, opts: PlayAudioOptions = {}): void {
  if (typeof window === "undefined") return;
  const clean = (text || "").trim();
  if (!clean) return;

  window.dispatchEvent(new CustomEvent("nearfa-learning-pulse", { detail: { kind: "speech" } }));
  stopAudio();
  unlockAudioPlayback();
  const sessionAudioEl = createPrimedAudioElement();

  const myToken = activeSessionToken;
  const rawLang = opts.lang || "en";
  const normalizedLang = normalizeExactTtsLang(rawLang);
  const style = opts.style ?? "default";
  const sanitized = stripMixedArabicMeaning(clean, normalizedLang);
  const spokenText = sanitized || clean;
  const effectiveLang = resolveEffectiveAudioLang(spokenText, normalizedLang);
  const isVocab =
    opts.isVocab !== undefined
      ? opts.isVocab
      : style !== "podcast" && isSingleVocabUtterance(spokenText);
  const itemKey = opts.key ?? spokenText.slice(0, 120);
  const defaultRateForType = isVocab ? VOCAB_PLAYBACK_RATE : SENTENCE_PLAYBACK_RATE;
  const playbackRate = opts.exactRate
    ? Math.max(0.5, Math.min(1.8, opts.rate ?? defaultRateForType))
    : resolveEffectivePlaybackRate(opts.rate, isVocab);

  engineState.activeKey = itemKey;
  engineState.isPlaying = true;
  engineState.isBuffering = true;
  engineState.lastKey = itemKey;
  engineState.lastText = spokenText;
  engineState.lastLang = effectiveLang;
  engineState.lastRate = opts.rate ?? playbackRate;
  emitEngineState();

  let notifiedStart = false;

  const finishCleanly = () => {
    if (activeSessionToken !== myToken) return;
    if (activeAudioEl === sessionAudioEl) activeAudioEl = null;
    if (activeHandle?.element === sessionAudioEl) activeHandle = null;
    teardownAudioElement(sessionAudioEl ?? null);
    engineState.isPlaying = false;
    engineState.isBuffering = false;
    engineState.activeKey = null;
    emitEngineState();
    opts.onEnd?.();
  };

  const failCleanly = (skipOfflineToast = false) => {
    if (activeSessionToken !== myToken) return;
    if (activeAudioEl === sessionAudioEl) activeAudioEl = null;
    if (activeHandle?.element === sessionAudioEl) activeHandle = null;
    teardownAudioElement(sessionAudioEl ?? null);
    engineState.isPlaying = false;
    engineState.isBuffering = false;
    engineState.activeKey = null;
    emitEngineState();
    if (!skipOfflineToast) notifyAudioOffline();
    opts.onError?.();
  };

  const playGoogleChunks = () => {
    if (activeSessionToken !== myToken) return;
    const chunks = splitTextIntoAudioChunks(spokenText);
    if (!chunks.length) {
      finishCleanly();
      return;
    }

    const gLang = normalizeGoogleTtsLang(effectiveLang);

    const playChunkAt = (idx: number) => {
      if (activeSessionToken !== myToken) return;
      if (idx >= chunks.length) {
        finishCleanly();
        return;
      }

      const candidateUrls = buildChunkAudioCandidateUrls(chunks[idx], gLang, playbackRate);
      if (candidateUrls.length === 0) {
        playChunkAt(idx + 1);
        return;
      }

      playUrlCandidateChain(candidateUrls, {
        myToken,
        playbackRate,
        bufferDelayMs: isVocab ? SINGLE_WORD_BUFFER_DELAY_MS : 0,
        sessionAudioEl,
        onPlay: (el) => {
          engineState.isBuffering = false;
          engineState.isPlaying = true;
          emitEngineState();
          opts.onElement?.(el);
          if (!notifiedStart) {
            notifiedStart = true;
            opts.onStart?.();
          }
        },
        onEnded: () => {
          playChunkAt(idx + 1);
        },
        onAllFailed: (skipToast) => {
          failCleanly(skipToast);
        },
      });
    };

    playChunkAt(0);
  };

  const singleEnglishWord =
    style !== "podcast" ? extractSingleEnglishLookupWord(spokenText, effectiveLang) : null;

  if (singleEnglishWord) {
    void (async () => {
      const mp3Url = await resolveDictionaryMp3Url(singleEnglishWord, effectiveLang);
      if (activeSessionToken !== myToken) {
        teardownAudioElement(sessionAudioEl ?? null);
        return;
      }

      if (mp3Url) {
        let fellBack = false;
        const fallbackToChunks = () => {
          if (fellBack || activeSessionToken !== myToken) return;
          fellBack = true;
          playGoogleChunks();
        };

        try {
          const handle = await playBufferedAudioUrl(mp3Url, {
            playbackRate,
            bufferDelayMs: SINGLE_WORD_BUFFER_DELAY_MS,
            audioElement: sessionAudioEl,
            preserveElementOnFail: Boolean(sessionAudioEl),
            onPlay: (el) => {
              if (activeSessionToken !== myToken) return;
              engineState.isBuffering = false;
              engineState.isPlaying = true;
              emitEngineState();
              opts.onElement?.(el);
              if (!notifiedStart) {
                notifiedStart = true;
                opts.onStart?.();
              }
            },
            onEnded: () => {
              if (activeSessionToken !== myToken || fellBack) return;
              finishCleanly();
            },
            onError: () => {
              fallbackToChunks();
            },
          });

          if (activeSessionToken !== myToken) {
            handle.stop();
            return;
          }
          if (!fellBack) {
            activeHandle = handle;
          }
          return;
        } catch (err) {
          if (activeSessionToken !== myToken) return;
          if (isAudioErrorName(err, "AbortError")) return;
          if (isAudioErrorName(err, "NotAllowedError")) {
            failCleanly(true);
            return;
          }
        }
      }

      playGoogleChunks();
    })();
    return;
  }

  playGoogleChunks();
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
  const sessionAudioEl = createPrimedAudioElement();

  const myToken = activeSessionToken;
  const normalizedLang = normalizeExactTtsLang(lang);
  const pauseMs = opts?.pauseMs ?? 280;

  const playItemAt = (idx: number) => {
    if (activeSessionToken !== myToken) return;
    if (idx >= cleanItems.length) {
      if (activeAudioEl === sessionAudioEl) activeAudioEl = null;
      if (activeHandle?.element === sessionAudioEl) activeHandle = null;
      teardownAudioElement(sessionAudioEl ?? null);
      engineState.isPlaying = false;
      engineState.isBuffering = false;
      engineState.activeKey = null;
      emitEngineState();
      return;
    }

    const curr = cleanItems[idx];
    const currText = stripMixedArabicMeaning(curr.text, normalizedLang) || curr.text;
    const currEffectiveLang = resolveEffectiveAudioLang(currText, normalizedLang);
    const currIsVocab = isSingleVocabUtterance(currText);
    const currPlaybackRate = resolveEffectivePlaybackRate(rate, currIsVocab);

    engineState.activeKey = curr.key;
    engineState.isPlaying = true;
    engineState.isBuffering = true;
    engineState.lastKey = curr.key;
    engineState.lastText = currText;
    engineState.lastLang = currEffectiveLang;
    engineState.lastRate = rate ?? currPlaybackRate;
    emitEngineState();

    if (idx + 1 < cleanItems.length) {
      prefetchAudio(cleanItems[idx + 1].text, normalizedLang);
    }

    const advance = () => {
      if (activeSessionToken !== myToken) return;
      if (activeSequenceTimer !== null) clearTimeout(activeSequenceTimer);
      activeSequenceTimer = setTimeout(() => {
        activeSequenceTimer = null;
        if (activeSessionToken === myToken) {
          playItemAt(idx + 1);
        }
      }, pauseMs);
    };

    const failItem = (skipToast = false) => {
      if (activeSessionToken !== myToken) return;
      if (activeAudioEl === sessionAudioEl) activeAudioEl = null;
      if (activeHandle?.element === sessionAudioEl) activeHandle = null;
      teardownAudioElement(sessionAudioEl ?? null);
      engineState.isPlaying = false;
      engineState.isBuffering = false;
      engineState.activeKey = null;
      emitEngineState();
      if (!skipToast) notifyAudioOffline();
    };

    const playCurrWithGoogle = () => {
      if (activeSessionToken !== myToken) return;
      const chunks = splitTextIntoAudioChunks(currText);
      const gLang = normalizeGoogleTtsLang(currEffectiveLang);

      const playChunk = (chunkIdx: number) => {
        if (activeSessionToken !== myToken) return;
        if (chunkIdx >= chunks.length) {
          advance();
          return;
        }
        const candidateUrls = buildChunkAudioCandidateUrls(chunks[chunkIdx], gLang, currPlaybackRate);
        if (candidateUrls.length === 0) {
          playChunk(chunkIdx + 1);
          return;
        }
        playUrlCandidateChain(candidateUrls, {
          myToken,
          playbackRate: currPlaybackRate,
          bufferDelayMs: currIsVocab ? SINGLE_WORD_BUFFER_DELAY_MS : 0,
          sessionAudioEl,
          onPlay: () => {
            engineState.isBuffering = false;
            engineState.isPlaying = true;
            emitEngineState();
          },
          onEnded: () => {
            playChunk(chunkIdx + 1);
          },
          onAllFailed: (skipToast) => {
            failItem(skipToast);
          },
        });
      };

      playChunk(0);
    };

    const singleEn = extractSingleEnglishLookupWord(currText, currEffectiveLang);
    if (singleEn) {
      void (async () => {
        const mp3Url = await resolveDictionaryMp3Url(singleEn, currEffectiveLang);
        if (activeSessionToken !== myToken) {
          teardownAudioElement(sessionAudioEl ?? null);
          return;
        }
        if (mp3Url) {
          let fellBack = false;
          const fallbackOnce = () => {
            if (fellBack || activeSessionToken !== myToken) return;
            fellBack = true;
            playCurrWithGoogle();
          };
          try {
            const handle = await playBufferedAudioUrl(mp3Url, {
              playbackRate: currPlaybackRate,
              bufferDelayMs: SINGLE_WORD_BUFFER_DELAY_MS,
              audioElement: sessionAudioEl,
              preserveElementOnFail: Boolean(sessionAudioEl),
              onPlay: () => {
                if (activeSessionToken !== myToken) return;
                engineState.isBuffering = false;
                engineState.isPlaying = true;
                emitEngineState();
              },
              onEnded: () => {
                if (activeSessionToken !== myToken || fellBack) return;
                advance();
              },
              onError: () => {
                fallbackOnce();
              },
            });
            if (activeSessionToken !== myToken) {
              handle.stop();
              return;
            }
            if (!fellBack) activeHandle = handle;
            return;
          } catch (err) {
            if (activeSessionToken !== myToken) return;
            if (isAudioErrorName(err, "AbortError")) return;
            if (isAudioErrorName(err, "NotAllowedError")) {
              failItem(true);
              return;
            }
          }
        }
        playCurrWithGoogle();
      })();
      return;
    }

    playCurrWithGoogle();
  };

  playItemAt(0);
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

/**
 * Strip Arabic meaning glosses, IPA/phonetic brackets, and extra punctuation
 * so only the pure target vocabulary word or short phrase is sent to the player.
 */
export function cleanVocabWord(rawWord: string, langCode?: string): string {
  const withoutArabic = stripMixedArabicMeaning(rawWord, langCode);
  let cleaned = (withoutArabic || rawWord || "").trim();
  if (!cleaned) return "";

  const withoutWrapped = cleaned
    .replace(/\/[^/]{1,60}\//g, " ")
    .replace(/[([（【][^()\[\]（）【】]{1,80}[)\]）】]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (withoutWrapped) cleaned = withoutWrapped;

  cleaned = cleaned
    .replace(/[^\p{L}\p{M}\p{N}'\-\s]/gu, " ")
    .replace(/(^|\s)[-'’]+|[-\s'’]+($|\s)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned || withoutArabic.trim();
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
    isVocab: true,
    key: itemKey,
    voice: opts.voice ?? readStoredTtsVoice(),
    onStart: opts.onStart,
    onEnd: opts.onEnd,
    onError: opts.onError,
  });
}
