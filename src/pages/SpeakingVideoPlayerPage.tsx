import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
  Ear,
  Eye,
  EyeOff,
  Gauge,
  HelpCircle,
  LoaderCircle,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Star,
  Volume2,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "../components/ui/button";
import {
  fetchNeuralTtsBlobUrl,
  getLangInfo,
  getLocalizedLangName,
  normalizeSpeechLangKey,
  SPEECH_LOCALE,
  stopAllSpeech,
  usePrefs,
} from "../lib/prefs";
import { sfx } from "../lib/questions";
import {
  speakingVideoDetailQuery,
  speakingVideosCatalogQuery,
  useSpeakingVideosProgress,
  type SpeakingSceneTheme,
  type SpeakingVideoLesson,
  type SpeakingVideoLine,
} from "../lib/speakingVideosData";
import { cn } from "../lib/utils";

type PlayerStep = "watch" | "shadow" | "quiz" | "done";

const SPEED_OPTIONS = [
  { rate: 0.7, label: "0.7x", desc: "توضيح" },
  { rate: 0.85, label: "0.85x", desc: "هادئ" },
  { rate: 1.0, label: "1.0x", desc: "طبيعي" },
  { rate: 1.25, label: "1.25x", desc: "سريع" },
  { rate: 1.42, label: "1.42x", desc: "فائق" },
];

interface SpeechRecInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecConstructor(): (new () => SpeechRecInstance) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecInstance;
    webkitSpeechRecognition?: new () => SpeechRecInstance;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const CONTRACTION_EXPANSIONS: Array<[RegExp, string]> = [
  [/\bi['’]m\b/g, "i am"],
  [/\byou['’]re\b/g, "you are"],
  [/\bwe['’]re\b/g, "we are"],
  [/\bthey['’]re\b/g, "they are"],
  [/\bit['’]s\b/g, "it is"],
  [/\bthat['’]s\b/g, "that is"],
  [/\bthere['’]s\b/g, "there is"],
  [/\bwhat['’]s\b/g, "what is"],
  [/\bi['’]ve\b/g, "i have"],
  [/\bi['’]ll\b/g, "i will"],
  [/\bi['’]d\b/g, "i would"],
  [/\bdon['’]t\b/g, "do not"],
  [/\bdoesn['’]t\b/g, "does not"],
  [/\bdidn['’]t\b/g, "did not"],
  [/\bcan['’]t\b/g, "cannot"],
  [/\bwon['’]t\b/g, "will not"],
  [/\bisn['’]t\b/g, "is not"],
  [/\baren['’]t\b/g, "are not"],
  [/\blet['’]s\b/g, "let us"],
];

function normalizeForMatch(text: string): string {
  let out = text
    .replace(/\u0130/g, "i")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
  for (const [re, rep] of CONTRACTION_EXPANSIONS) {
    out = out.replace(re, rep);
  }
  return out
    .replace(/[.,!?؟،'"’`\-:;()。！？、「」『』]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreSpokenOverlap(expected: string, spoken: string): number {
  const a = normalizeForMatch(expected);
  const b = normalizeForMatch(spoken);
  if (!a || !b) return 0;
  if (a === b || b.includes(a)) return 100;

  const isNoSpaceScript = /[\u3040-\u30ff\u4e00-\u9fff\u0e00-\u0e7f\u1000-\u109f\u1780-\u17ff]/.test(a);
  if (isNoSpaceScript) {
    const aChars = [...a.replace(/\s+/g, "")];
    const bSet = new Set([...b.replace(/\s+/g, "")]);
    let hits = 0;
    for (const ch of aChars) {
      if (bSet.has(ch)) hits++;
    }
    return Math.round((hits / Math.max(1, aChars.length)) * 100);
  }

  const aWords = a.split(" ").filter(Boolean);
  const bWords = b.split(" ").filter(Boolean);
  if (aWords.length === 1) {
    return b.includes(aWords[0]) ? 100 : 0;
  }
  const bSet = new Set(bWords);
  let hits = 0;
  for (const w of aWords) {
    if (bSet.has(w)) hits++;
  }
  return Math.round((hits / Math.max(1, aWords.length)) * 100);
}

export function SpeakingVideoPlayerPage() {
  const { videoId = "sp-a1-1" } = useParams<{ videoId: string }>();
  const navigate = useNavigate();
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const langInfo = getLangInfo(lang);
  const localizedLangName = getLocalizedLangName(lang, prefs.uiLang);
  const isRtlTarget = lang === "fa" || lang === "ur" || lang === "ps" || lang === "ar";

  const uiLang = prefs.uiLang || "ar";
  const { recordCompletion } = useSpeakingVideosProgress(lang);
  const videoQuery = useQuery(speakingVideoDetailQuery(videoId, lang, uiLang));
  const catalogQuery = useQuery(speakingVideosCatalogQuery(lang, uiLang));
  const lesson = videoQuery.data;

  // Player step
  const [step, setStep] = useState<PlayerStep>("watch");

  // Video stage controls
  const [activeLineIdx, setActiveLineIdx] = useState<number>(0);
  const [isPlayingScene, setIsPlayingScene] = useState<boolean>(false);
  const [speakingSpeaker, setSpeakingSpeaker] = useState<"A" | "B" | null>(null);
  const [currentPlayingRate, setCurrentPlayingRate] = useState<number>(0.85);

  const [speed, setSpeed] = useState<number>(0.85);
  const [progressiveMode, setProgressiveMode] = useState<boolean>(false);
  const [progressiveStage, setProgressiveStage] = useState<"slow" | "fast" | null>(null);
  const [blindMode, setBlindMode] = useState<boolean>(false);
  const [showPron, setShowPron] = useState<boolean>(true);
  const [showAr, setShowAr] = useState<boolean>(true);

  // Shadow speaking step
  const [shadowIdx, setShadowIdx] = useState<number>(0);
  const [shadowDoneSet, setShadowDoneSet] = useState<Set<number>>(() => new Set());
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recognizedText, setRecognizedText] = useState<string>("");
  const [shadowMatchScore, setShadowMatchScore] = useState<number | null>(null);

  // Comprehension quiz step
  const [quizIdx, setQuizIdx] = useState<number>(0);
  const [quizSelectedIdx, setQuizSelectedIdx] = useState<number | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState<number>(0);
  const [quizAnswered, setQuizAnswered] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playTokenRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recRef = useRef<SpeechRecInstance | null>(null);

  const stopStagePlayback = useCallback(() => {
    playTokenRef.current++;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (audioRef.current) {
      const audio = audioRef.current;
      audioRef.current = null;
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      } catch {
        // ignore
      }
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    stopAllSpeech();
    setIsPlayingScene(false);
    setSpeakingSpeaker(null);
    setProgressiveStage(null);
  }, []);

  const stopRecording = useCallback(() => {
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore
      }
      recRef.current = null;
    }
    setIsRecording(false);
  }, []);

  // Reset state cleanly on video change
  useEffect(() => {
    stopStagePlayback();
    stopRecording();
    setStep("watch");
    setActiveLineIdx(0);
    setBlindMode(false);
    setShadowIdx(0);
    setShadowDoneSet(new Set());
    setRecognizedText("");
    setShadowMatchScore(null);
    setQuizIdx(0);
    setQuizSelectedIdx(null);
    setQuizCorrectCount(0);
    setQuizAnswered(false);
  }, [videoId, lang, stopStagePlayback, stopRecording]);

  // Apply lesson's default recommended speed once loaded
  useEffect(() => {
    if (lesson) {
      const closest = SPEED_OPTIONS.reduce((best, opt) =>
        Math.abs(opt.rate - lesson.recommendedRate) <
        Math.abs(best.rate - lesson.recommendedRate)
          ? opt
          : best,
      );
      setSpeed(closest.rate);
      setCurrentPlayingRate(closest.rate);
    }
  }, [lesson?.id]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopStagePlayback();
      stopRecording();
    };
  }, [stopStagePlayback, stopRecording]);

  // Core audio runner with pitch-preserved variable playbackRate
  const playClipAtRate = useCallback(
    async (line: SpeakingVideoLine, rate: number, token: number): Promise<boolean> => {
      if (playTokenRef.current !== token) return false;
      setSpeakingSpeaker(line.speaker);
      setCurrentPlayingRate(rate);

      try {
        const speakerVoice = line.speaker === "B" ? "f1" : "m1";
        const ttsRate = rate <= 0.68 ? 0.65 : rate <= 0.8 ? 0.78 : 0.9;
        const blobUrl = await fetchNeuralTtsBlobUrl(line.text, lang, ttsRate, speakerVoice);
        if (playTokenRef.current !== token) return false;

        return await new Promise<boolean>((resolve) => {
          const audio = new Audio(blobUrl);
          audio.preservesPitch = true;
          audio.playbackRate = Math.min(1.6, Math.max(0.55, rate));
          audioRef.current = audio;

          audio.onended = () => {
            if (audioRef.current === audio) audioRef.current = null;
            resolve(playTokenRef.current === token);
          };
          audio.onerror = () => {
            if (audioRef.current === audio) audioRef.current = null;
            resolve(false);
          };
          audio.play().catch(() => {
            if (audioRef.current === audio) audioRef.current = null;
            resolve(false);
          });
        });
      } catch {
        // Fallback to browser SpeechSynthesis
        if (
          playTokenRef.current !== token ||
          typeof window === "undefined" ||
          !window.speechSynthesis
        ) {
          return false;
        }
        return await new Promise<boolean>((resolve) => {
          try {
            window.speechSynthesis.cancel();
            const utt = new SpeechSynthesisUtterance(line.text);
            const langKey = normalizeSpeechLangKey(lang);
            utt.lang = SPEECH_LOCALE[langKey] ?? SPEECH_LOCALE[lang] ?? "en-US";
            utt.rate = Math.min(1.6, Math.max(0.6, rate));
            utt.onend = () => resolve(playTokenRef.current === token);
            utt.onerror = () => resolve(false);
            window.speechSynthesis.speak(utt);
          } catch {
            resolve(false);
          }
        });
      }
    },
    [lang],
  );

  // Play single line (supports optional progressive 0.85x -> 1.35x)
  const playSingleLine = useCallback(
    async (idx: number, rateOverride?: number) => {
      if (!lesson) return;
      const line = lesson.lines[idx];
      if (!line) return;

      stopStagePlayback();
      const myToken = ++playTokenRef.current;
      setActiveLineIdx(idx);
      setIsPlayingScene(true);

      const useProgressive = progressiveMode && rateOverride === undefined;
      if (useProgressive) {
        setProgressiveStage("slow");
        const ok1 = await playClipAtRate(line, 0.85, myToken);
        if (!ok1 || playTokenRef.current !== myToken) return;

        await new Promise((r) => {
          timerRef.current = setTimeout(r, 340);
        });
        if (playTokenRef.current !== myToken) return;

        setProgressiveStage("fast");
        await playClipAtRate(line, 1.35, myToken);
      } else {
        await playClipAtRate(line, rateOverride ?? speed, myToken);
      }

      if (playTokenRef.current === myToken) {
        setIsPlayingScene(false);
        setSpeakingSpeaker(null);
        setProgressiveStage(null);
      }
    },
    [lesson, progressiveMode, speed, playClipAtRate, stopStagePlayback],
  );

  // Play full dialogue scene sequentially from startIdx
  const playFullScene = useCallback(
    async (startIdx = 0) => {
      if (!lesson || lesson.lines.length === 0) return;
      stopStagePlayback();
      const myToken = ++playTokenRef.current;
      setIsPlayingScene(true);

      // Prefetch first lines for smooth playback
      for (const l of lesson.lines.slice(startIdx, startIdx + 3)) {
        const spVoice = l.speaker === "B" ? "f1" : "m1";
        void fetchNeuralTtsBlobUrl(l.text, lang, 0.9, spVoice).catch(() => {});
      }

      for (let i = startIdx; i < lesson.lines.length; i++) {
        if (playTokenRef.current !== myToken) return;
        setActiveLineIdx(i);
        const line = lesson.lines[i];

        if (i + 1 < lesson.lines.length) {
          const nextLine = lesson.lines[i + 1];
          const spVoice = nextLine.speaker === "B" ? "f1" : "m1";
          void fetchNeuralTtsBlobUrl(nextLine.text, lang, 0.9, spVoice).catch(() => {});
        }

        if (progressiveMode) {
          setProgressiveStage("slow");
          const ok1 = await playClipAtRate(line, 0.85, myToken);
          if (!ok1 || playTokenRef.current !== myToken) return;
          await new Promise((r) => {
            timerRef.current = setTimeout(r, 260);
          });
          if (playTokenRef.current !== myToken) return;
          setProgressiveStage("fast");
          await playClipAtRate(line, 1.35, myToken);
        } else {
          await playClipAtRate(line, speed, myToken);
        }

        if (playTokenRef.current !== myToken) return;
        if (i + 1 < lesson.lines.length) {
          await new Promise((r) => {
            timerRef.current = setTimeout(r, 380);
          });
        }
      }

      if (playTokenRef.current === myToken) {
        setIsPlayingScene(false);
        setSpeakingSpeaker(null);
        setProgressiveStage(null);
      }
    },
    [lesson, lang, progressiveMode, speed, playClipAtRate, stopStagePlayback],
  );

  const shadowLines = useMemo(() => {
    if (!lesson) return [];
    if (lesson.lines.length <= 3) return lesson.lines;
    return [lesson.lines[0], lesson.lines[2], lesson.lines[lesson.lines.length - 1]];
  }, [lesson]);

  const currentShadowLine = shadowLines[shadowIdx];

  const startShadowMic = () => {
    if (!currentShadowLine) return;
    stopStagePlayback();
    stopRecording();
    setRecognizedText("");
    setShadowMatchScore(null);

    const SpeechRec = getSpeechRecConstructor();
    if (!SpeechRec) {
      // Mark completed gracefully if browser lacks Web SpeechRecognition
      setShadowMatchScore(100);
      setShadowDoneSet((prev) => new Set(prev).add(shadowIdx));
      sfx.correct(prefs.sound, prefs.haptics);
      return;
    }

    try {
      const rec = new SpeechRec();
      const langKey = normalizeSpeechLangKey(lang);
      rec.lang = SPEECH_LOCALE[langKey] ?? SPEECH_LOCALE[lang] ?? "en-US";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recRef.current = rec;
      setIsRecording(true);

      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? "";
        setRecognizedText(transcript);
        const pct = scoreSpokenOverlap(currentShadowLine.text, transcript);
        setShadowMatchScore(pct);
        if (pct >= 45 || transcript.trim().length >= 3) {
          setShadowDoneSet((prev) => new Set(prev).add(shadowIdx));
          sfx.correct(prefs.sound, prefs.haptics);
        } else {
          sfx.wrong(prefs.sound, prefs.haptics);
        }
      };

      rec.onerror = () => {
        setIsRecording(false);
      };
      rec.onend = () => {
        setIsRecording(false);
        recRef.current = null;
      };
      rec.start();
    } catch {
      setIsRecording(false);
    }
  };

  // Next video helper
  const nextVideoId = useMemo(() => {
    const list = catalogQuery.data?.videos ?? [];
    const idx = list.findIndex((v) => v.id === videoId);
    if (idx >= 0 && idx + 1 < list.length) return list[idx + 1].id;
    return null;
  }, [catalogQuery.data?.videos, videoId]);

  // Quiz current question
  const currentQuizItem = lesson?.quiz[quizIdx];
  const quizListenLine =
    lesson && currentQuizItem ? lesson.lines[currentQuizItem.listenLineIdx] ?? lesson.lines[0] : null;

  useEffect(() => {
    if (step === "quiz" && quizListenLine && !quizAnswered) {
      const t = setTimeout(() => {
        void playSingleLine(currentQuizItem?.listenLineIdx ?? 0, speed);
      }, 240);
      return () => clearTimeout(t);
    }
  }, [step, quizIdx, quizAnswered]);

  if (videoQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <LoaderCircle className="size-6 animate-spin text-primary" />
        <p className="mt-3 text-xs text-muted-foreground">نجهّز مشهد الفيديو والصوت…</p>
      </main>
    );
  }

  if (videoQuery.isError || !lesson) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="text-lg font-bold">تعذّر فتح الفيديو</h1>
        <Button asChild className="mt-5 rounded-2xl">
          <Link to="/speaking-videos">رجوع لقائمة الفيديوهات</Link>
        </Button>
      </main>
    );
  }

  const activeLine = lesson.lines[activeLineIdx] ?? lesson.lines[0];
  const speechRecSupported = Boolean(getSpeechRecConstructor());

  // DONE PHASE
  if (step === "done") {
    const totalQ = lesson.quiz.length || 3;
    const accuracy = Math.min(100, Math.round((quizCorrectCount / totalQ) * 100));
    const stars = accuracy >= 90 ? 3 : accuracy >= 66 ? 2 : 1;

    return (
      <main className="tablet-narrow-read glow mx-auto flex min-h-screen max-w-md flex-col px-5 pb-10 pt-8 text-center">
        <div className="mx-auto grid size-20 place-items-center rounded-full bg-success/15 text-success">
          <Award className="size-10" />
        </div>
        <h1 className="mt-4 text-2xl font-bold">أتممت درس الفيديو!</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          {lesson.titleAr} · {langInfo.flag} {localizedLangName} ·{" "}
          <span dir="ltr" className="font-display font-semibold">
            {lesson.levelCode}
          </span>
        </p>

        <dl className="surface mt-5 grid w-full grid-cols-3 divide-x divide-x-reverse divide-border rounded-2xl py-3 text-center">
          <div>
            <dt className="text-[10px] text-muted-foreground">فهم السريع</dt>
            <dd className="mt-0.5 font-display text-lg font-bold tabular-nums text-primary">
              {accuracy}%
            </dd>
          </div>
          <div>
            <dt className="text-[10px] text-muted-foreground">النجوم</dt>
            <dd className="mt-1 flex items-center justify-center gap-0.5">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={cn(
                    "size-4",
                    s <= stars ? "fill-reward text-reward" : "text-muted",
                  )}
                />
              ))}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] text-muted-foreground">أعلى سرعة</dt>
            <dd dir="ltr" className="mt-0.5 font-display text-lg font-bold tabular-nums text-success">
              {Math.max(speed, lesson.recommendedRate)}x
            </dd>
          </div>
        </dl>

        <div className="surface mt-5 rounded-2xl p-4 text-right">
          <p className="text-xs font-bold text-foreground">خلاصة التدرّب على السرعة</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {lesson.speedTipAr}
          </p>
        </div>

        <div className="mt-6 w-full space-y-2.5">
          {nextVideoId && (
            <Button
              className="h-13 w-full rounded-2xl text-sm font-bold"
              onClick={() => navigate(`/speaking-videos/${nextVideoId}`)}
            >
              <span>الفيديو التالي</span>
              <ChevronLeft className="size-4" />
            </Button>
          )}
          <Button asChild variant="secondary" className="h-12 w-full rounded-2xl text-xs font-bold">
            <Link to="/speaking-videos">رجوع لقائمة الفيديوهات</Link>
          </Button>
          <button
            type="button"
            onClick={() => {
              setStep("watch");
              setQuizIdx(0);
              setQuizCorrectCount(0);
              setQuizSelectedIdx(null);
              setQuizAnswered(false);
            }}
            className="flex h-10 w-full items-center justify-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
            <span>أعد مشاهدة الفيديو</span>
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 pb-12 pt-5">
      {/* Top Bar */}
      <header className="flex items-center gap-2.5">
        <Link
          to="/speaking-videos"
          onClick={() => {
            stopStagePlayback();
            stopRecording();
          }}
          aria-label="رجوع"
          className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <X className="size-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-semibold text-primary">
            <span dir="ltr" className="font-display">
              {lesson.levelCode}
            </span>{" "}
            · {lesson.levelNameAr} · {langInfo.flag} {localizedLangName}
          </p>
          <h1 className="truncate text-sm font-bold leading-tight">{lesson.titleAr}</h1>
        </div>
        <span
          dir="ltr"
          className="rounded-xl bg-muted px-2.5 py-1 font-display text-[11px] font-bold tabular-nums text-foreground"
        >
          {progressiveStage === "slow"
            ? "0.85x"
            : progressiveStage === "fast"
              ? "1.35x"
              : `${speed}x`}
        </span>
      </header>

      {/* Step Tabs */}
      <nav
        aria-label="مراحل درس الفيديو"
        className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1"
      >
        <button
          type="button"
          onClick={() => {
            stopRecording();
            setStep("watch");
          }}
          className={cn(
            "flex min-h-[38px] items-center justify-center gap-1 rounded-xl px-2 text-xs transition whitespace-nowrap",
            step === "watch"
              ? "bg-card font-bold text-foreground shadow-xs"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          <Play className="size-3.5" />
          <span>شاهد واسمع</span>
        </button>
        <button
          type="button"
          onClick={() => {
            stopStagePlayback();
            setStep("shadow");
          }}
          className={cn(
            "flex min-h-[38px] items-center justify-center gap-1 rounded-xl px-2 text-xs transition whitespace-nowrap",
            step === "shadow"
              ? "bg-card font-bold text-foreground shadow-xs"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          <Mic className="size-3.5" />
          <span>ردّد بصوتك</span>
        </button>
        <button
          type="button"
          onClick={() => {
            stopStagePlayback();
            stopRecording();
            setStep("quiz");
          }}
          className={cn(
            "flex min-h-[38px] items-center justify-center gap-1 rounded-xl px-2 text-xs transition whitespace-nowrap",
            step === "quiz"
              ? "bg-card font-bold text-foreground shadow-xs"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          <Ear className="size-3.5" />
          <span>تحدي السريع</span>
        </button>
      </nav>

      {/* ================= STEP 1: INTERACTIVE VIDEO PLAYER ================= */}
      {step === "watch" && (
        <div className="mt-3.5 space-y-3.5">
          {/* Interactive 16:9 Animated Visual Stage */}
          <SpeakingStageCanvas
            lesson={lesson}
            activeLine={activeLine}
            activeLineIdx={activeLineIdx}
            isPlaying={isPlayingScene}
            speakingSpeaker={speakingSpeaker}
            blindMode={blindMode}
            isRtlTarget={isRtlTarget}
            showPron={showPron}
            showAr={showAr}
            progressiveStage={progressiveStage}
            currentRate={currentPlayingRate}
            onToggleBlind={() => setBlindMode((b) => !b)}
          />

          {/* Primary Play Controls + Scrubber */}
          <div className="surface rounded-2xl p-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="السطر السابق"
                onClick={() => {
                  const prevIdx = Math.max(0, activeLineIdx - 1);
                  void playSingleLine(prevIdx);
                }}
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground transition active:scale-95"
              >
                <SkipForward className="size-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isPlayingScene) {
                    stopStagePlayback();
                  } else {
                    void playFullScene(
                      activeLineIdx >= lesson.lines.length - 1 ? 0 : activeLineIdx,
                    );
                  }
                }}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-xs font-bold text-primary-foreground shadow-xs transition active:scale-[0.98]"
              >
                {isPlayingScene ? (
                  <>
                    <Pause className="size-4 fill-current" />
                    <span>إيقاف مؤقت</span>
                  </>
                ) : (
                  <>
                    <Play className="size-4 fill-current" />
                    <span>تشغيل المشهد الكامل</span>
                  </>
                )}
              </button>

              <button
                type="button"
                aria-label="السطر التالي"
                onClick={() => {
                  const nextIdx = Math.min(lesson.lines.length - 1, activeLineIdx + 1);
                  void playSingleLine(nextIdx);
                }}
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground transition active:scale-95"
              >
                <SkipBack className="size-4" />
              </button>
            </div>

            {/* Turn progress bar */}
            <div className="mt-2.5 flex items-center gap-1.5">
              {lesson.lines.map((l, idx) => (
                <button
                  key={l.id}
                  type="button"
                  aria-label={`الجملة ${idx + 1}`}
                  onClick={() => void playSingleLine(idx)}
                  className={cn(
                    "h-2 flex-1 rounded-full transition-all",
                    idx === activeLineIdx
                      ? "bg-primary"
                      : idx < activeLineIdx
                        ? "bg-success/75"
                        : "bg-muted",
                  )}
                />
              ))}
            </div>
          </div>

          {/* Speed Trainer Bar + Progressive Mode */}
          <section className="surface rounded-2xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Gauge className="size-4 text-primary" />
                <span>مدرّب السرعة التدريجي</span>
              </span>
              <button
                type="button"
                aria-pressed={progressiveMode}
                onClick={() => setProgressiveMode((p) => !p)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[10.5px] font-bold transition whitespace-nowrap",
                  progressiveMode
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-secondary text-secondary-foreground",
                )}
              >
                <Zap className="size-3" />
                <span>تدرّج 0.85x → 1.35x</span>
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-5 gap-1.5" dir="ltr">
              {SPEED_OPTIONS.map((opt) => {
                const active = !progressiveMode && speed === opt.rate;
                return (
                  <button
                    key={opt.rate}
                    type="button"
                    onClick={() => {
                      setProgressiveMode(false);
                      setSpeed(opt.rate);
                    }}
                    className={cn(
                      "flex flex-col items-center rounded-xl border py-2 transition active:scale-95",
                      active
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border bg-background/70 text-foreground hover:border-primary/50",
                    )}
                  >
                    <span className="font-display text-xs font-bold tabular-nums">
                      {opt.label}
                    </span>
                    <span className="mt-0.5 text-[9px] opacity-80">{opt.desc}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={blindMode}
                onClick={() => setBlindMode((b) => !b)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition",
                  blindMode
                    ? "border-reward bg-reward/15 text-foreground"
                    : "border-border bg-background/60 text-muted-foreground",
                )}
              >
                {blindMode ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                <span>تحدي بدون نص</span>
              </button>
              <button
                type="button"
                aria-pressed={showPron}
                onClick={() => setShowPron((p) => !p)}
                className={cn(
                  "rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition",
                  showPron
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border bg-background/60 text-muted-foreground",
                )}
              >
                النطق العربي
              </button>
              <button
                type="button"
                aria-pressed={showAr}
                onClick={() => setShowAr((a) => !a)}
                className={cn(
                  "rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition",
                  showAr
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border bg-background/60 text-muted-foreground",
                )}
              >
                الترجمة
              </button>
            </div>
          </section>

          {/* Speed Secret Tip */}
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-primary">
              <Sparkles className="size-3.5" />
              <span>مفتاح الفهم لهذا الفيديو</span>
            </p>
            <p className="mt-1 text-xs leading-relaxed text-foreground/90">
              {lesson.speedTipAr}
            </p>
          </div>

          {/* Dialogue Script */}
          <section className="space-y-2">
            <p className="px-1 text-xs font-bold text-foreground">
              حوار المشهد (اضغط على أي سطر للاستماع):
            </p>
            {lesson.lines.map((line, idx) => {
              const isCurr = idx === activeLineIdx;
              return (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => void playSingleLine(idx)}
                  className={cn(
                    "surface w-full rounded-2xl p-3.5 text-right transition active:scale-[0.99]",
                    isCurr && "border-primary bg-primary/5",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[11px] font-bold">
                      <span
                        className={cn(
                          "grid size-5 place-items-center rounded-full text-[10px] font-bold",
                          line.speaker === "A"
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-secondary-foreground",
                        )}
                      >
                        {line.speaker}
                      </span>
                      <span>{line.speakerNameAr}</span>
                    </span>
                    <Volume2
                      className={cn(
                        "size-4",
                        isCurr && isPlayingScene ? "text-primary" : "text-muted-foreground",
                      )}
                    />
                  </div>

                  {!blindMode ? (
                    <>
                      <p
                        dir={isRtlTarget ? "rtl" : "ltr"}
                        className="mt-2 font-display text-sm font-bold leading-relaxed text-foreground"
                      >
                        {line.text}
                      </p>
                      {showPron && line.pron && (
                        <p dir="auto" className="mt-1 text-[11px] text-primary/90">{line.pron}</p>
                      )}
                      {showAr && (
                        <p dir="auto" className="mt-1 text-xs text-muted-foreground">{line.ar}</p>
                      )}
                    </>
                  ) : (
                    <p className="mt-2 text-xs italic text-muted-foreground">
                      وضع بدون نص مفعّل — استمع فقط وحاول التقاط المعنى، أو عطّله لعرض النص.
                    </p>
                  )}

                  {line.fastNoteAr && (
                    <p className="mt-2 rounded-xl border border-amber-500/25 bg-amber-500/8 px-2.5 py-1.5 text-[11px] text-foreground/90">
                      <strong className="text-amber-700 dark:text-amber-300">
                        سرّ الكلام السريع:{" "}
                      </strong>
                      {line.fastNoteAr}
                    </p>
                  )}
                </button>
              );
            })}
          </section>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              variant="secondary"
              className="h-12 rounded-2xl text-xs font-bold"
              onClick={() => {
                stopStagePlayback();
                setStep("shadow");
                window.scrollTo({ top: 0 });
              }}
            >
              <Mic className="size-4" />
              <span>تدرّب على النطق</span>
            </Button>
            <Button
              className="h-12 rounded-2xl text-xs font-bold"
              onClick={() => {
                stopStagePlayback();
                setStep("quiz");
                window.scrollTo({ top: 0 });
              }}
            >
              <span>تحدي فهم السريع</span>
              <ChevronLeft className="size-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ================= STEP 2: SHADOW SPEAKING ================= */}
      {step === "shadow" && currentShadowLine && (
        <section className="mt-4 flex flex-1 flex-col space-y-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>تدريب الترديد الصوتي (Shadowing)</span>
            <span className="font-display font-bold tabular-nums">
              {shadowIdx + 1} / {shadowLines.length}
            </span>
          </div>

          <div className="surface space-y-4 rounded-3xl p-5">
            <p className="text-xs font-semibold text-primary">
              1. اسمع الجملة بنطق المتحدث · 2. ردّدها بصوتك بنفس الإيقاع:
            </p>

            <div className="rounded-2xl border border-border bg-background/70 p-4">
              <p
                dir={isRtlTarget ? "rtl" : "ltr"}
                className="font-display text-lg font-bold leading-relaxed text-foreground"
              >
                {currentShadowLine.text}
              </p>
              {currentShadowLine.pron && (
                <p dir="auto" className="mt-1.5 text-xs text-primary/90">{currentShadowLine.pron}</p>
              )}
              <p dir="auto" className="mt-1 text-xs text-muted-foreground">{currentShadowLine.ar}</p>
            </div>

            <div className="flex items-center justify-center gap-2">
              <Button
                type="button"
                variant="secondary"
                className="h-11 flex-1 rounded-xl text-xs font-bold"
                onClick={() => {
                  const realIdx = lesson.lines.findIndex((l) => l.id === currentShadowLine.id);
                  void playSingleLine(realIdx >= 0 ? realIdx : 0, 0.82);
                }}
              >
                <Volume2 className="size-4" />
                <span>اسمع بهدوء (0.82x)</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="h-11 flex-1 rounded-xl text-xs font-bold"
                onClick={() => {
                  const realIdx = lesson.lines.findIndex((l) => l.id === currentShadowLine.id);
                  void playSingleLine(realIdx >= 0 ? realIdx : 0, Math.max(1.05, speed));
                }}
              >
                <Zap className="size-4" />
                <span>اسمع بسرعة ({Math.max(1.05, speed)}x)</span>
              </Button>
            </div>

            {speechRecSupported && (
              <button
                type="button"
                onClick={isRecording ? stopRecording : startShadowMic}
                className={cn(
                  "flex h-13 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold transition active:scale-[0.98]",
                  isRecording
                    ? "bg-destructive text-destructive-foreground animate-pulse"
                    : "bg-primary text-primary-foreground",
                )}
              >
                {isRecording ? (
                  <>
                    <MicOff className="size-5" />
                    <span>جاري الاستماع… اضغط للإيقاف</span>
                  </>
                ) : (
                  <>
                    <Mic className="size-5" />
                    <span>اضغط وتكلّم الآن</span>
                  </>
                )}
              </button>
            )}

            {recognizedText && (
              <div className="rounded-2xl border border-border bg-card p-3 text-xs">
                <p className="text-muted-foreground">ما سمعه الميكروفون:</p>
                <p
                  dir={isRtlTarget ? "rtl" : "ltr"}
                  className="mt-1 font-display font-bold text-foreground"
                >
                  {recognizedText}
                </p>
                {shadowMatchScore !== null && (
                  <p
                    className={cn(
                      "mt-1 font-bold",
                      shadowMatchScore >= 45 ? "text-success" : "text-amber-600 dark:text-amber-400",
                    )}
                  >
                    نسبة التطابق: {shadowMatchScore}%{" "}
                    {shadowMatchScore >= 45 ? "— ممتاز!" : "— حاول أسرع وأوضح!"}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setShadowDoneSet((prev) => new Set(prev).add(shadowIdx));
                sfx.correct(prefs.sound, prefs.haptics);
              }}
              className={cn(
                "flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl border text-xs font-bold transition",
                shadowDoneSet.has(shadowIdx)
                  ? "border-success bg-success/15 text-success"
                  : "border-border bg-background text-foreground hover:border-primary/50",
              )}
            >
              <Check className="size-4" />
              <span>
                {shadowDoneSet.has(shadowIdx)
                  ? "تم الترديد بنجاح"
                  : "ردّدت الجملة بصوتي (تخطّ للثبات)"}
              </span>
            </button>
          </div>

          <div className="mt-auto flex items-center gap-2.5 pt-2">
            {shadowIdx + 1 < shadowLines.length ? (
              <Button
                className="h-13 w-full rounded-2xl text-sm font-bold"
                onClick={() => {
                  stopRecording();
                  setRecognizedText("");
                  setShadowMatchScore(null);
                  setShadowIdx((i) => i + 1);
                }}
              >
                <span>الجملة التالية للترديد</span>
                <ChevronLeft className="size-4" />
              </Button>
            ) : (
              <Button
                className="h-13 w-full rounded-2xl text-sm font-bold"
                onClick={() => {
                  stopRecording();
                  setStep("quiz");
                  window.scrollTo({ top: 0 });
                }}
              >
                <span>انتقل لتحدي فهم السريع</span>
                <ChevronLeft className="size-4" />
              </Button>
            )}
          </div>
        </section>
      )}

      {/* ================= STEP 3: FAST-SPEECH COMPREHENSION QUIZ ================= */}
      {step === "quiz" && currentQuizItem && quizListenLine && (
        <section className="mt-4 flex flex-1 flex-col space-y-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-semibold text-primary">تحدي فهم المتحدث السريع</span>
            <span className="font-display font-bold tabular-nums">
              {quizIdx + 1} / {lesson.quiz.length}
            </span>
          </div>

          <div className="surface space-y-4 rounded-3xl p-5">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                <HelpCircle className="size-4 text-primary" />
                <span>سؤال سمعي {quizIdx + 1}</span>
              </span>
              <span dir="ltr" className="font-display text-[11px] font-bold">
                السرعة {speed}x
              </span>
            </div>

            {/* Listen Box */}
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-background/70 p-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void playSingleLine(currentQuizItem.listenLineIdx, speed)
                  }
                  className="flex h-12 items-center gap-2 rounded-2xl bg-primary px-5 text-xs font-bold text-primary-foreground shadow-sm transition active:scale-95"
                >
                  <Volume2 className="size-5" />
                  <span>اسمع بسرعة ({speed}x)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void playSingleLine(currentQuizItem.listenLineIdx, 1.35)
                  }
                  className="flex h-12 items-center gap-1.5 rounded-2xl bg-secondary px-4 text-xs font-bold text-secondary-foreground transition active:scale-95"
                >
                  <Zap className="size-4 text-primary" />
                  <span>سريع (1.35x)</span>
                </button>
              </div>
              {quizAnswered && (
                <div className="w-full border-t border-border/60 pt-2.5 text-center">
                  <p
                    dir={isRtlTarget ? "rtl" : "ltr"}
                    className="font-display text-xs font-bold text-foreground"
                  >
                    {quizListenLine.text}
                  </p>
                  <p dir="auto" className="mt-0.5 text-[11px] text-muted-foreground">
                    {quizListenLine.ar}
                  </p>
                </div>
              )}
            </div>

            <p className="text-sm font-bold leading-relaxed text-foreground">
              {currentQuizItem.questionAr}
            </p>

            <div className="space-y-2">
              {currentQuizItem.optionsAr.map((opt, idx) => {
                const isRight = idx === currentQuizItem.correctIdx;
                const picked = quizSelectedIdx === idx;
                let cls = "border-border bg-card/70 text-foreground hover:border-primary/60";
                if (quizAnswered) {
                  if (isRight) {
                    cls = "border-emerald-500 bg-emerald-500/15 font-bold text-emerald-700 dark:text-emerald-300";
                  } else if (picked) {
                    cls = "border-red-500 bg-red-500/15 text-red-700 dark:text-red-300";
                  } else {
                    cls = "border-border bg-card/40 opacity-50";
                  }
                }

                return (
                  <button
                    key={`${opt}-${idx}`}
                    type="button"
                    disabled={quizAnswered}
                    onClick={() => {
                      setQuizSelectedIdx(idx);
                      setQuizAnswered(true);
                      if (isRight) {
                        setQuizCorrectCount((c) => c + 1);
                        sfx.correct(prefs.sound, prefs.haptics);
                      } else {
                        sfx.wrong(prefs.sound, prefs.haptics);
                      }
                    }}
                    className={cn(
                      "flex min-h-[48px] w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-start text-xs font-semibold transition active:scale-[0.99]",
                      cls,
                    )}
                  >
                    <span>{opt}</span>
                    {quizAnswered && isRight && (
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                    {quizAnswered && picked && !isRight && (
                      <XCircle className="size-4 shrink-0 text-red-500" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {quizAnswered && (
            <Button
              className="mt-auto h-13 w-full rounded-2xl text-sm font-bold"
              onClick={() => {
                if (quizIdx + 1 < lesson.quiz.length) {
                  setQuizIdx((i) => i + 1);
                  setQuizSelectedIdx(null);
                  setQuizAnswered(false);
                } else {
                  const totalQ = lesson.quiz.length || 3;
                  const accuracy = Math.min(
                    100,
                    Math.round((quizCorrectCount / totalQ) * 100),
                  );
                  const stars = accuracy >= 90 ? 3 : accuracy >= 66 ? 2 : 1;
                  recordCompletion(
                    {
                      videoId: lesson.id,
                      stars,
                      accuracy,
                      maxRateMastered: Math.max(speed, lesson.recommendedRate),
                    },
                    45 + Math.round(accuracy * 0.35),
                  );
                  sfx.finish(prefs.sound);
                  setStep("done");
                  window.scrollTo({ top: 0 });
                }
              }}
            >
              <span>
                {quizIdx + 1 < lesson.quiz.length ? "السؤال التالي" : "إنهاء الدرس"}
              </span>
              <ChevronLeft className="size-4" />
            </Button>
          )}
        </section>
      )}
    </main>
  );
}

function SceneBackdropSvg({ theme }: { theme: SpeakingSceneTheme }) {
  switch (theme) {
    case "cafe":
      return (
        <svg viewBox="0 0 360 180" className="absolute inset-0 size-full opacity-25" aria-hidden="true">
          <circle cx="52" cy="40" r="24" fill="currentColor" fillOpacity="0.2" />
          <rect x="24" y="138" width="312" height="8" rx="4" fill="currentColor" fillOpacity="0.35" />
          <rect x="155" y="114" width="50" height="24" rx="6" fill="currentColor" fillOpacity="0.25" />
          <path d="M250 38C258 28 272 28 280 38" stroke="currentColor" strokeWidth="2.5" fill="none" />
        </svg>
      );
    case "street":
      return (
        <svg viewBox="0 0 360 180" className="absolute inset-0 size-full opacity-25" aria-hidden="true">
          <rect x="18" y="34" width="44" height="106" rx="4" fill="currentColor" fillOpacity="0.22" />
          <rect x="292" y="24" width="50" height="116" rx="4" fill="currentColor" fillOpacity="0.2" />
          <path d="M0 142H360" stroke="currentColor" strokeWidth="4" strokeDasharray="16 10" strokeOpacity="0.35" />
        </svg>
      );
    case "office":
      return (
        <svg viewBox="0 0 360 180" className="absolute inset-0 size-full opacity-25" aria-hidden="true">
          <rect x="34" y="26" width="84" height="54" rx="8" stroke="currentColor" strokeWidth="2" fill="none" />
          <rect x="242" y="26" width="84" height="54" rx="8" stroke="currentColor" strokeWidth="2" fill="none" />
          <rect x="20" y="138" width="320" height="8" rx="4" fill="currentColor" fillOpacity="0.35" />
        </svg>
      );
    case "travel":
      return (
        <svg viewBox="0 0 360 180" className="absolute inset-0 size-full opacity-25" aria-hidden="true">
          <path d="M24 44C95 24 185 60 330 30" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" fill="none" />
          <circle cx="315" cy="40" r="18" fill="currentColor" fillOpacity="0.2" />
          <rect x="16" y="138" width="328" height="8" rx="4" fill="currentColor" fillOpacity="0.3" />
        </svg>
      );
    case "studio":
      return (
        <svg viewBox="0 0 360 180" className="absolute inset-0 size-full opacity-25" aria-hidden="true">
          <circle cx="180" cy="70" r="56" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 5" fill="none" />
          <circle cx="180" cy="70" r="36" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 360 180" className="absolute inset-0 size-full opacity-25" aria-hidden="true">
          <circle cx="180" cy="36" r="24" fill="currentColor" fillOpacity="0.22" />
          <rect x="20" y="138" width="320" height="8" rx="4" fill="currentColor" fillOpacity="0.3" />
        </svg>
      );
  }
}

function SpeakingStageCanvas({
  lesson,
  activeLine,
  activeLineIdx,
  isPlaying,
  speakingSpeaker,
  blindMode,
  isRtlTarget,
  showPron,
  showAr,
  progressiveStage,
  currentRate,
  onToggleBlind,
}: {
  lesson: SpeakingVideoLesson;
  activeLine: SpeakingVideoLine;
  activeLineIdx: number;
  isPlaying: boolean;
  speakingSpeaker: "A" | "B" | null;
  blindMode: boolean;
  isRtlTarget: boolean;
  showPron: boolean;
  showAr: boolean;
  progressiveStage: "slow" | "fast" | null;
  currentRate: number;
  onToggleBlind: () => void;
}) {
  const speakerAName =
    lesson.lines.find((l) => l.speaker === "A")?.speakerNameAr ?? "المتحدث 1";
  const speakerBName =
    lesson.lines.find((l) => l.speaker === "B")?.speakerNameAr ?? "المتحدث 2";

  const activeA = isPlaying ? speakingSpeaker === "A" : activeLine.speaker === "A";
  const activeB = isPlaying ? speakingSpeaker === "B" : activeLine.speaker === "B";

  return (
    <section
      aria-label="شاشة الفيديو التفاعلية"
      className="relative overflow-hidden rounded-3xl bg-primary text-primary-foreground shadow-md"
    >
      <SceneBackdropSvg theme={lesson.sceneTheme} />

      {/* Top HUD */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3 text-[10.5px]">
        <span className="inline-flex items-center gap-1 rounded-lg bg-primary-foreground/15 px-2 py-0.5 font-semibold backdrop-blur-xs">
          <span
            className={cn(
              "size-1.5 rounded-full",
              isPlaying ? "bg-emerald-400 animate-ping" : "bg-primary-foreground/60",
            )}
          />
          <span>
            {progressiveStage === "slow"
              ? "السرعة 1/2: بطيء وواضح (0.85x)"
              : progressiveStage === "fast"
                ? "السرعة 2/2: سريع واقعي (1.35x)"
                : isPlaying
                  ? `يعمل الآن · ${currentRate}x`
                  : `جملة ${activeLineIdx + 1}/${lesson.lines.length}`}
          </span>
        </span>

        <button
          type="button"
          onClick={onToggleBlind}
          className="inline-flex items-center gap-1 rounded-lg bg-primary-foreground/15 px-2 py-0.5 font-semibold backdrop-blur-xs transition hover:bg-primary-foreground/25"
        >
          {blindMode ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
          <span>{blindMode ? "أظهر النص" : "أخفِ النص"}</span>
        </button>
      </div>

      {/* Animated Speaker Avatars Stage */}
      <div className="relative z-10 flex items-center justify-around px-6 pb-3 pt-4">
        {/* Speaker A */}
        <div className="flex flex-col items-center gap-1.5">
          <div
            className={cn(
              "relative grid size-14 place-items-center rounded-full border-2 font-display text-lg font-bold transition-all duration-300",
              activeA
                ? "scale-110 border-emerald-300 bg-primary-foreground text-primary shadow-lg ring-4 ring-emerald-400/35"
                : "border-primary-foreground/25 bg-primary-foreground/12 text-primary-foreground/80",
            )}
          >
            <span>A</span>
            {activeA && isPlaying && (
              <span className="absolute -bottom-1.5 flex items-end gap-0.5 rounded-full bg-emerald-400 px-1.5 py-0.5">
                <span className="h-2 w-0.5 animate-pulse rounded-full bg-primary" />
                <span className="h-3 w-0.5 animate-bounce rounded-full bg-primary" />
                <span className="h-2 w-0.5 animate-pulse rounded-full bg-primary" />
              </span>
            )}
          </div>
          <span className="text-[11px] font-bold opacity-95">{speakerAName}</span>
        </div>

        {/* Center Voice Wave */}
        <div className="flex items-center gap-1 opacity-75" aria-hidden="true">
          {[10, 18, 26, 16, 22, 12].map((h, i) => (
            <span
              key={i}
              style={{ height: isPlaying ? `${h}px` : "6px" }}
              className={cn(
                "w-1 rounded-full bg-primary-foreground/80 transition-all duration-300",
                isPlaying && "animate-pulse",
              )}
            />
          ))}
        </div>

        {/* Speaker B */}
        <div className="flex flex-col items-center gap-1.5">
          <div
            className={cn(
              "relative grid size-14 place-items-center rounded-full border-2 font-display text-lg font-bold transition-all duration-300",
              activeB
                ? "scale-110 border-emerald-300 bg-primary-foreground text-primary shadow-lg ring-4 ring-emerald-400/35"
                : "border-primary-foreground/25 bg-primary-foreground/12 text-primary-foreground/80",
            )}
          >
            <span>B</span>
            {activeB && isPlaying && (
              <span className="absolute -bottom-1.5 flex items-end gap-0.5 rounded-full bg-emerald-400 px-1.5 py-0.5">
                <span className="h-2 w-0.5 animate-pulse rounded-full bg-primary" />
                <span className="h-3 w-0.5 animate-bounce rounded-full bg-primary" />
                <span className="h-2 w-0.5 animate-pulse rounded-full bg-primary" />
              </span>
            )}
          </div>
          <span className="text-[11px] font-bold opacity-95">{speakerBName}</span>
        </div>
      </div>

      {/* Live Video Caption Box */}
      <div className="relative z-10 border-t border-primary-foreground/15 bg-black/25 px-4 py-3.5 text-center backdrop-blur-xs">
        {blindMode ? (
          <p className="py-2 text-xs font-semibold opacity-90">
            🎧 تحدي السمع المباشر بدون نص — ركّز على التقاط الكلمات بالسرعة الحالية
          </p>
        ) : (
          <>
            <p
              dir={isRtlTarget ? "rtl" : "ltr"}
              className="font-display text-base font-bold leading-snug"
            >
              {activeLine.text}
            </p>
            {showPron && activeLine.pron && (
              <p dir="auto" className="mt-1 text-[11px] text-emerald-200">{activeLine.pron}</p>
            )}
            {showAr && (
              <p dir="auto" className="mt-1 text-xs opacity-85">{activeLine.ar}</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
