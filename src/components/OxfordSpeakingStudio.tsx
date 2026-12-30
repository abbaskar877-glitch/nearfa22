import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Mic,
  Play,
  RotateCcw,
  Snail,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import { playAudio } from "../lib/prefs";
import { cn } from "../lib/utils";

interface SpeechRecognitionResultLike {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionResultLike>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function speechLangForCode(lang: string): string {
  const map: Record<string, string> = {
    en: "en-US",
    fr: "fr-FR",
    es: "es-ES",
    de: "de-DE",
    it: "it-IT",
    pt: "pt-BR",
    ru: "ru-RU",
    tr: "tr-TR",
    ja: "ja-JP",
    ko: "ko-KR",
    zh: "zh-CN",
    fa: "fa-IR",
    ur: "ur-PK",
    hi: "hi-IN",
    nl: "nl-NL",
    sv: "sv-SE",
    pl: "pl-PL",
    el: "el-GR",
    ar: "ar-SA",
  };
  return map[lang] || "en-US";
}

function normalizeSpoken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function computePronunciationScore(spoken: string, target: string): number {
  const a = normalizeSpoken(spoken);
  const b = normalizeSpoken(target);
  if (!a || !b) return 0;
  if (a === b) return 100;
  if (a.includes(b) || b.includes(a)) return 95;

  const targetWords = b.split(" ").filter(Boolean);
  const spokenWords = new Set(a.split(" ").filter(Boolean));
  if (targetWords.length > 1) {
    let hits = 0;
    for (const tw of targetWords) {
      if (spokenWords.has(tw)) hits++;
    }
    return Math.round((hits / targetWords.length) * 100);
  }

  // Character-level Levenshtein similarity for single words
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  const dist = dp[m][n];
  return Math.max(0, Math.round((1 - dist / Math.max(m, n)) * 100));
}

export function OxfordSpeakingStudio({
  targetText,
  lang,
  audioKeyPrefix,
  compact = false,
  onSuccess,
  onPassManual,
  labelAr = "تحدّث وكرّر بصوتك",
}: {
  targetText: string;
  lang: string;
  audioKeyPrefix: string;
  compact?: boolean;
  onSuccess?: (score: number, transcript: string) => void;
  onPassManual?: () => void;
  labelAr?: string;
}) {
  const [listening, setListening] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [playingOwn, setPlayingOwn] = useState(false);

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const hasSpeechRecognition = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  useEffect(() => {
    setTranscript("");
    setScore(null);
    setErrorMsg(null);
    setListening(false);
    setRecording(false);
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        mediaRecRef.current?.stop();
      } catch {
        // ignore
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioElRef.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetText]);

  const stopAllCapture = () => {
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
      try {
        mediaRecRef.current.stop();
      } catch {
        // ignore
      }
    }
    setListening(false);
    setRecording(false);
  };

  const startVoiceRecordingFallback = async () => {
    setErrorMsg(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setErrorMsg("الميكروفون غير متاح في هذا المتصفح — يمكنك الاستماع والترديد ذاتياً.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mediaRecRef.current = mr;
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
        const url = URL.createObjectURL(blob);
        setRecordedUrl((old) => {
          if (old) URL.revokeObjectURL(old);
          return url;
        });
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
      };
      mr.start();
      setRecording(true);
    } catch {
      setErrorMsg("تعذر الوصول للميكروفون — تأكد من السماح بالصلاحية.");
      setRecording(false);
    }
  };

  const handleMicClick = () => {
    if (listening || recording) {
      stopAllCapture();
      return;
    }

    setErrorMsg(null);
    setTranscript("");
    setScore(null);

    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      void startVoiceRecordingFallback();
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recRef.current = recognition;
      recognition.lang = speechLangForCode(lang);
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const res = event.results?.[0];
        let bestText = "";
        let bestScore = -1;
        if (res) {
          for (let i = 0; i < res.length; i++) {
            const candidate = res[i]?.transcript || "";
            const sc = computePronunciationScore(candidate, targetText);
            if (sc > bestScore) {
              bestScore = sc;
              bestText = candidate;
            }
          }
        }
        setTranscript(bestText);
        const finalScore = Math.max(0, bestScore);
        setScore(finalScore);
        setListening(false);
        if (finalScore >= 72) {
          onSuccess?.(finalScore, bestText);
        }
      };

      recognition.onerror = (ev) => {
        setListening(false);
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          setErrorMsg("اسمح بصلاحية الميكروفون ثم حاول مجدداً.");
        } else if (ev.error === "no-speech") {
          setErrorMsg("لم أسمع صوتاً واضحاً — قرّب الهاتف وجرّب مرة أخرى.");
        } else {
          // Graceful fallback to local voice recording
          void startVoiceRecordingFallback();
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognition.start();
      setListening(true);
    } catch {
      void startVoiceRecordingFallback();
    }
  };

  const playOwnRecording = () => {
    if (!recordedUrl) return;
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    const el = new Audio(recordedUrl);
    audioElRef.current = el;
    setPlayingOwn(true);
    el.onended = () => setPlayingOwn(false);
    el.onerror = () => setPlayingOwn(false);
    void el.play().catch(() => setPlayingOwn(false));
  };

  const isActive = listening || recording;
  const passed = score !== null && score >= 72;

  return (
    <div
      className={cn(
        "rounded-2xl border border-[#C9A87C]/45 bg-[#FAF4E8]/80 dark:border-white/15 dark:bg-white/[0.04]",
        compact ? "p-3" : "p-4",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
          <Mic className="size-3.5 text-primary" />
          <span>{labelAr}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              playAudio(targetText, { lang, key: `${audioKeyPrefix}-ref-norm` })
            }
            className="inline-flex h-7 items-center gap-1 rounded-full border border-border bg-background/80 px-2.5 text-[10.5px] font-bold text-foreground transition active:scale-95"
          >
            <Volume2 className="size-3 text-primary" />
            <span>نموذج</span>
          </button>
          <button
            type="button"
            onClick={() =>
              playAudio(targetText, {
                lang,
                rate: 0.72,
                key: `${audioKeyPrefix}-ref-slow`,
              })
            }
            className="inline-flex h-7 items-center gap-1 rounded-full border border-border bg-background/80 px-2.5 text-[10.5px] font-bold text-foreground transition active:scale-95"
          >
            <Snail className="size-3 text-primary" />
            <span>بطيء</span>
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleMicClick}
          className={cn(
            "flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-xs font-extrabold transition active:scale-95",
            isActive
              ? "bg-red-600 text-white shadow-md"
              : "bg-primary text-primary-foreground shadow-sm",
          )}
        >
          {isActive ? (
            <>
              <Square className="size-3.5 fill-current" />
              <span>{listening ? "جارٍ الاستماع… اضغط للإيقاف" : "جارٍ التسجيل… اضغط للإيقاف"}</span>
            </>
          ) : (
            <>
              <Mic className="size-4" />
              <span>{hasSpeechRecognition ? "اضغط وانطق لتقييم نطقك" : "سجّل صوتك وقارنه بالنطق"}</span>
            </>
          )}
        </button>

        {!hasSpeechRecognition && (
          <button
            type="button"
            onClick={startVoiceRecordingFallback}
            disabled={recording}
            className="hidden"
            aria-hidden="true"
          />
        )}
      </div>

      {recordedUrl && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/8 px-3 py-2">
          <button
            type="button"
            onClick={playOwnRecording}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-[11px] font-bold text-white transition active:scale-95"
          >
            <Play className="size-3.5 fill-current" />
            <span>{playingOwn ? "يعمل تسجيلك…" : "اسمع صوتك"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRecordedUrl((old) => {
                if (old) URL.revokeObjectURL(old);
                return null;
              });
            }}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background/80 px-2.5 text-[11px] font-bold text-muted-foreground"
          >
            <RotateCcw className="size-3" />
            <span>إعادة</span>
          </button>
          {onPassManual && (
            <button
              type="button"
              onClick={onPassManual}
              className="mr-auto inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-[11px] font-bold text-primary-foreground transition active:scale-95"
            >
              <CheckCircle2 className="size-3.5" />
              <span>نطقتها جيداً</span>
            </button>
          )}
        </div>
      )}

      {score !== null && (
        <div
          className={cn(
            "mt-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs",
            passed
              ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200"
              : "border-amber-500/40 bg-amber-500/12 text-amber-800 dark:text-amber-200",
          )}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            {passed ? (
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <XCircle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            )}
            <div className="min-w-0">
              <p className="font-extrabold">
                {passed ? "نطق ممتاز!" : "قرّبت — أعد المحاولة بوضوح"}
              </p>
              {transcript && (
                <p dir="ltr" className="truncate text-[11px] opacity-85">
                  Heard: “{transcript}”
                </p>
              )}
            </div>
          </div>
          <span className="shrink-0 font-display text-base font-black tabular-nums">
            {score}%
          </span>
        </div>
      )}

      {errorMsg && (
        <p className="mt-2 text-[11px] font-medium text-amber-700 dark:text-amber-300">
          {errorMsg}
        </p>
      )}
    </div>
  );
}

/**
 * Character-by-character color comparison for dictation feedback
 * Green = exact right letter at right index
 * Amber = letter exists in target word but wrong spot
 * Red = extra/incorrect letter
 */
export function DictationDiffPreview({
  attempt,
  target,
  isRtl = false,
}: {
  attempt: string;
  target: string;
  isRtl?: boolean;
}) {
  const cleanTarget = target.trim();
  const cleanAttempt = attempt.trim();
  const targetLower = cleanTarget.toLowerCase();
  const attemptLower = cleanAttempt.toLowerCase();
  const maxLen = Math.max(cleanTarget.length, cleanAttempt.length);

  return (
    <div className="space-y-1.5">
      <p className="text-[10.5px] font-bold text-muted-foreground">مقارنة الإملاء حرفاً بحرف:</p>
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className="flex flex-wrap items-center gap-1 font-mono text-sm font-extrabold"
      >
        {Array.from({ length: maxLen }, (_, idx) => {
          const tc = cleanTarget[idx] || "";
          const ac = cleanAttempt[idx] || "";
          const exact = tc && ac && tc.toLowerCase() === ac.toLowerCase();
          const misplaced = !exact && ac && targetLower.includes(ac.toLowerCase());
          const display = ac || (tc === " " ? "␣" : "_");
          return (
            <span
              key={idx}
              title={tc ? `الحرف الصحيح: ${tc}` : undefined}
              className={cn(
                "grid min-w-[24px] place-items-center rounded-md border px-1.5 py-0.5 text-center",
                exact
                  ? "border-emerald-500/50 bg-emerald-500/18 text-emerald-800 dark:text-emerald-200"
                  : misplaced
                    ? "border-amber-500/50 bg-amber-500/18 text-amber-800 dark:text-amber-200"
                    : "border-red-500/50 bg-red-500/18 text-red-800 dark:text-red-200",
              )}
            >
              {display === " " ? "␣" : display}
            </span>
          );
        })}
      </div>
      {attemptLower !== targetLower && (
        <p dir={isRtl ? "rtl" : "ltr"} className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          الإملاء الصحيح: <span className="font-mono font-black tracking-wide">{cleanTarget}</span>
        </p>
      )}
    </div>
  );
}
