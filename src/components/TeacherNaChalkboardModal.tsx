import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  LoaderCircle,
  MessageSquare,
  Play,
  RefreshCw,
  Send,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from "lucide-react";
import naBaseClosedImg from "../assets/images/teacher_na_v2_base_1798823146834.jpg";
import naGestureRightImg from "../assets/images/teacher_na_v2_gesture_right_side_1798823197823.jpg";
import naLookBlinkImg from "../assets/images/teacher_na_v2_look_blink_1798823173288.jpg";
import naLookOpenImg from "../assets/images/teacher_na_v2_look_open_1798823172811.jpg";
import naPointLeftClosedImg from "../assets/images/teacher_na_v2_point_left_closed_1798823197452.jpg";
import naPointLeftOpenImg from "../assets/images/teacher_na_v2_point_left_open_1798823172434.jpg";
import naPointRightOpenImg from "../assets/images/teacher_na_v2_point_right_open_1798823171392.jpg";
import type { RealCartoonCue } from "../lib/cartoons";
import { playAudio, stopAllSpeech } from "../lib/prefs";
import { cn } from "../lib/utils";

export interface TeacherNaWordItem {
  word: string;
  pronAr: string;
  meaningAr: string;
  contextNoteAr: string;
  exampleTarget: string;
  exampleAr: string;
  wordSpeakAr?: string;
}

export interface TeacherNaLessonPayload {
  chalkboardTitle: string;
  greetingAr: string;
  words: TeacherNaWordItem[];
  quiz: {
    questionAr: string;
    options: string[];
    correctIndex: number;
    praiseAr: string;
    explainAr: string;
  };
  discussionStarterAr: string;
  spokenScriptAr: string;
}

interface DiscussTurn {
  id: string;
  role: "user" | "teacher";
  text: string;
  highlightWord?: string;
  followUp?: string;
}

interface TeacherNaChalkboardModalProps {
  open: boolean;
  title: string;
  lang: string;
  uiLang: string;
  windowStartSec: number;
  windowEndSec: number;
  windowLines: RealCartoonCue[];
  autoEnabled: boolean;
  onToggleAuto: () => void;
  onResumeVideo: () => void;
  onCloseOnly: () => void;
}

type NaFrameKey =
  | "look_closed"
  | "look_open"
  | "look_blink"
  | "point_left_open"
  | "point_left_closed"
  | "point_right_open"
  | "gesture_right";

const NA_FRAMES: Record<NaFrameKey, string> = {
  look_closed: naBaseClosedImg,
  look_open: naLookOpenImg,
  look_blink: naLookBlinkImg,
  point_left_open: naPointLeftOpenImg,
  point_left_closed: naPointLeftClosedImg,
  point_right_open: naPointRightOpenImg,
  gesture_right: naGestureRightImg,
};

const TEACHER_VOICE_MUTE_KEY = "nearfa-teacher-na-muted-v1";

function readVoiceMuted(): boolean {
  try {
    return localStorage.getItem(TEACHER_VOICE_MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function TeacherNaChalkboardModal({
  open,
  title,
  lang,
  uiLang,
  windowStartSec,
  windowEndSec,
  windowLines,
  autoEnabled,
  onToggleAuto,
  onResumeVideo,
  onCloseOnly,
}: TeacherNaChalkboardModalProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [lesson, setLesson] = useState<TeacherNaLessonPayload | null>(null);
  const [revealedCount, setRevealedCount] = useState(0);
  const [selectedWordIdx, setSelectedWordIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<"board" | "quiz" | "discuss">("board");
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [voiceMuted, setVoiceMuted] = useState<boolean>(readVoiceMuted);
  const [isSpeakingVoice, setIsSpeakingVoice] = useState(false);

  // Live animation states: mouth open (synced to audio amplitude), blink, and directional pointing
  const [mouthOpen, setMouthOpen] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [poseMode, setPoseMode] = useState<"look" | "point_left" | "point_right" | "gesture_right">(
    "look",
  );
  const [captionSubAr, setCaptionSubAr] = useState("");

  const [discussHistory, setDiscussHistory] = useState<DiscussTurn[]>([]);
  const [discussInput, setDiscussInput] = useState("");
  const [discussBusy, setDiscussBusy] = useState(false);
  const [discussError, setDiscussError] = useState("");
  const [teacherMood, setTeacherMood] = useState<"explaining" | "asking" | "celebrating">(
    "explaining",
  );

  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lipSyncRafRef = useRef<number>(0);
  const speechQueueAbortRef = useRef<boolean>(false);
  const abortLessonRef = useRef<AbortController | null>(null);

  const stopTeacherVoice = useCallback(() => {
    speechQueueAbortRef.current = true;
    if (lipSyncRafRef.current) {
      cancelAnimationFrame(lipSyncRafRef.current);
      lipSyncRafRef.current = 0;
    }
    if (voiceAudioRef.current) {
      try {
        voiceAudioRef.current.pause();
        voiceAudioRef.current.removeAttribute("src");
      } catch {
        // ignore
      }
      voiceAudioRef.current = null;
    }
    stopAllSpeech();
    setIsSpeakingVoice(false);
    setMouthOpen(false);
  }, []);

  // Natural periodic eye-blinks every ~3.4 seconds
  useEffect(() => {
    if (!open) return;
    let blinkTimer = 0;
    let unblinkTimer = 0;
    const scheduleBlink = () => {
      const waitMs = 2600 + Math.random() * 1900;
      blinkTimer = window.setTimeout(() => {
        setIsBlinking(true);
        unblinkTimer = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 155);
      }, waitMs);
    };
    scheduleBlink();
    return () => {
      window.clearTimeout(blinkTimer);
      window.clearTimeout(unblinkTimer);
      setIsBlinking(false);
    };
  }, [open]);

  // Play single Arabic audio clip with Web Audio RMS lip-sync
  const playArabicSegmentWithLipSync = useCallback(
    async (text: string, opts?: { onStart?: () => void }): Promise<void> => {
      const clean = text.trim().slice(0, 380);
      if (!clean) return;
      if (voiceMuted) {
        opts?.onStart?.();
        setCaptionSubAr(clean);
        const estMs = Math.min(4800, Math.max(1800, clean.length * 62));
        // Subtle simulated lip cadence when muted so video animation keeps moving if desired, then rest
        await new Promise((r) => window.setTimeout(r, estMs));
        return;
      }

      if (lipSyncRafRef.current) {
        cancelAnimationFrame(lipSyncRafRef.current);
        lipSyncRafRef.current = 0;
      }
      if (voiceAudioRef.current) {
        try {
          voiceAudioRef.current.pause();
        } catch {
          // ignore
        }
        voiceAudioRef.current = null;
      }

      const url = `/api/tts?q=${encodeURIComponent(clean)}&tl=ar&voice=f1&rate=1.02`;
      const audio = new Audio(url);
      voiceAudioRef.current = audio;
      setIsSpeakingVoice(true);
      setCaptionSubAr(clean);
      opts?.onStart?.();

      let analyser: AnalyserNode | null = null;
      let dataArray: Uint8Array<ArrayBuffer> | null = null;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioCtx();
          }
          if (audioCtxRef.current.state === "suspended") {
            void audioCtxRef.current.resume().catch(() => {});
          }
          const srcNode = audioCtxRef.current.createMediaElementSource(audio);
          analyser = audioCtxRef.current.createAnalyser();
          analyser.fftSize = 256;
          srcNode.connect(analyser);
          analyser.connect(audioCtxRef.current.destination);
          dataArray = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        }
      } catch {
        analyser = null;
        dataArray = null;
      }

      let lastTick = 0;
      const tickLipSync = (ts: number) => {
        if (voiceAudioRef.current !== audio || audio.paused || audio.ended) {
          setMouthOpen(false);
          return;
        }
        if (ts - lastTick >= 72) {
          lastTick = ts;
          if (analyser && dataArray) {
            analyser.getByteTimeDomainData(dataArray);
            let sumSq = 0;
            for (let i = 0; i < dataArray.length; i++) {
              const v = (dataArray[i] - 128) / 128;
              sumSq += v * v;
            }
            const rms = Math.sqrt(sumSq / dataArray.length);
            setMouthOpen(rms > 0.022);
          } else {
            // Rhythmic cadence synced to playing audio
            const t = audio.currentTime;
            setMouthOpen(Math.sin(t * 17.5) + Math.cos(t * 11.2) > -0.15);
          }
        }
        lipSyncRafRef.current = requestAnimationFrame(tickLipSync);
      };

      await new Promise<void>((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          if (lipSyncRafRef.current) {
            cancelAnimationFrame(lipSyncRafRef.current);
            lipSyncRafRef.current = 0;
          }
          setMouthOpen(false);
          setIsSpeakingVoice(false);
          resolve();
        };
        audio.onplay = () => {
          lipSyncRafRef.current = requestAnimationFrame(tickLipSync);
        };
        audio.onended = finish;
        audio.onerror = finish;
        void audio.play().catch(finish);
      });
    },
    [voiceMuted],
  );

  // Full choreographed video sequence:
  // 1) Look directly at viewer + Iraqi greeting
  // 2) Point left/right onto chalkboard word-by-word, reveal & spotlight each word + speak its explanation
  // 3) Look at viewer + gesture + pose quiz question
  const runGuidedTeacherSequence = useCallback(
    async (data: TeacherNaLessonPayload) => {
      speechQueueAbortRef.current = false;
      setActiveTab("board");
      setTeacherMood("explaining");
      setPoseMode("look");
      setRevealedCount(0);

      if (data.greetingAr) {
        await playArabicSegmentWithLipSync(data.greetingAr, {
          onStart: () => setPoseMode("gesture_right"),
        });
      }
      if (speechQueueAbortRef.current) return;

      const words = data.words.slice(0, 3);
      for (let i = 0; i < words.length; i++) {
        if (speechQueueAbortRef.current) return;
        const w = words[i];
        const speakText =
          w.wordSpeakAr?.trim() ||
          `الكلمة ${i + 1}: ${w.word}، ومعناها ${w.meaningAr}. ${w.contextNoteAr}`;

        setSelectedWordIdx(i);
        setRevealedCount((prev) => Math.max(prev, i + 1));
        setPoseMode(i % 2 === 0 ? "point_left" : "point_right");

        await playArabicSegmentWithLipSync(speakText);
        if (speechQueueAbortRef.current) return;
      }

      if (data.quiz?.questionAr && !speechQueueAbortRef.current) {
        setPoseMode("look");
        setTeacherMood("asking");
        await playArabicSegmentWithLipSync(
          `هسة سؤال سريع حتى نثبت الفهم: ${data.quiz.questionAr}`,
          { onStart: () => setPoseMode("gesture_right") },
        );
      }

      if (!speechQueueAbortRef.current) {
        setPoseMode("look");
      }
    },
    [playArabicSegmentWithLipSync],
  );

  const speakArabicTeacher = useCallback(
    (text: string, pose: "look" | "point_left" | "point_right" | "gesture_right" = "look") => {
      stopTeacherVoice();
      speechQueueAbortRef.current = false;
      setPoseMode(pose);
      void playArabicSegmentWithLipSync(text).then(() => {
        if (!speechQueueAbortRef.current) setPoseMode("look");
      });
    },
    [playArabicSegmentWithLipSync, stopTeacherVoice],
  );

  const fetchLesson = useCallback(async () => {
    abortLessonRef.current?.abort();
    const controller = new AbortController();
    abortLessonRef.current = controller;
    stopTeacherVoice();

    setStatus("loading");
    setErrorMsg("");
    setLesson(null);
    setRevealedCount(0);
    setSelectedWordIdx(0);
    setSelectedOption(null);
    setActiveTab("board");
    setDiscussHistory([]);
    setDiscussError("");
    setTeacherMood("explaining");
    setPoseMode("look");
    setCaptionSubAr("");

    try {
      const res = await fetch("/api/teacher-na/lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          title,
          lang,
          uiLang,
          windowStartSec,
          windowEndSec,
          lines: windowLines.map((l) => ({
            en: l.en,
            ar: l.ar,
            pron: l.pron,
            startSec: l.startSec,
            endSec: l.endSec,
          })),
        }),
      });

      const data = (await res.json()) as TeacherNaLessonPayload & { error?: string };
      if (!res.ok || !data || !Array.isArray(data.words)) {
        throw new Error(data?.error || "تعذّر تجهيز درس الأستاذة نا.");
      }

      setLesson(data);
      setStatus("ready");
      if (data.discussionStarterAr) {
        setDiscussHistory([
          {
            id: "starter",
            role: "teacher",
            text: data.discussionStarterAr,
          },
        ]);
      }

      void runGuidedTeacherSequence(data);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setStatus("error");
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : "تعذّر الاتصال بالأستاذة نا حالياً.",
      );
    }
  }, [lang, runGuidedTeacherSequence, stopTeacherVoice, title, uiLang, windowEndSec, windowLines, windowStartSec]);

  useEffect(() => {
    if (!open) {
      abortLessonRef.current?.abort();
      stopTeacherVoice();
      return;
    }
    void fetchLesson();
    return () => {
      abortLessonRef.current?.abort();
      stopTeacherVoice();
    };
  }, [open, fetchLesson, stopTeacherVoice]);

  const activeFrameKey: NaFrameKey = useMemo(() => {
    if (poseMode === "point_left") {
      return mouthOpen ? "point_left_open" : "point_left_closed";
    }
    if (poseMode === "point_right") {
      return mouthOpen ? "point_right_open" : "look_closed";
    }
    if (poseMode === "gesture_right") {
      return mouthOpen ? "gesture_right" : "look_closed";
    }
    if (isBlinking && !mouthOpen) return "look_blink";
    return mouthOpen ? "look_open" : "look_closed";
  }, [isBlinking, mouthOpen, poseMode]);

  const handleToggleVoiceMute = () => {
    const next = !voiceMuted;
    setVoiceMuted(next);
    try {
      localStorage.setItem(TEACHER_VOICE_MUTE_KEY, next ? "1" : "0");
    } catch {
      // ignore
    }
    if (next) {
      stopTeacherVoice();
    } else if (lesson) {
      void runGuidedTeacherSequence(lesson);
    }
  };

  const handleSelectWordCard = (idx: number, item: TeacherNaWordItem) => {
    setSelectedWordIdx(idx);
    setRevealedCount((prev) => Math.max(prev, idx + 1));
    setActiveTab("board");
    setTeacherMood("explaining");
    stopTeacherVoice();
    speechQueueAbortRef.current = false;
    setPoseMode(idx % 2 === 0 ? "point_left" : "point_right");
    playAudio(item.word, { lang, key: `na-board-${idx}` });

    window.setTimeout(() => {
      if (!speechQueueAbortRef.current) {
        const line =
          item.wordSpeakAr?.trim() || `${item.word} معناها ${item.meaningAr}. ${item.contextNoteAr}`;
        void playArabicSegmentWithLipSync(line);
      }
    }, 850);
  };

  const handleSelectQuizOption = (idx: number) => {
    if (!lesson) return;
    setSelectedOption(idx);
    if (idx === lesson.quiz.correctIndex) {
      setTeacherMood("celebrating");
      speakArabicTeacher(`${lesson.quiz.praiseAr} ${lesson.quiz.explainAr}`, "gesture_right");
    } else {
      setTeacherMood("explaining");
      speakArabicTeacher(lesson.quiz.explainAr, "point_left");
    }
  };

  const handleSendDiscussion = async (customText?: string) => {
    const msg = (customText ?? discussInput).trim();
    if (!msg || discussBusy || !lesson) return;
    setDiscussError("");
    if (!customText) setDiscussInput("");

    const nextHistory: DiscussTurn[] = [
      ...discussHistory,
      { id: `u-${Date.now()}`, role: "user", text: msg },
    ];
    setDiscussHistory(nextHistory);
    setDiscussBusy(true);

    try {
      const res = await fetch("/api/teacher-na/discuss", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          lang,
          lines: windowLines.map((l) => ({ en: l.en, ar: l.ar })),
          words: lesson.words.map((w) => ({ word: w.word, meaningAr: w.meaningAr })),
          history: nextHistory.map((h) => ({ role: h.role, text: h.text })),
          userMessage: msg,
        }),
      });
      const data = (await res.json()) as {
        replyAr?: string;
        highlightWord?: string;
        followUpQuestionAr?: string;
        mood?: "explaining" | "asking" | "celebrating";
        error?: string;
      };
      if (!res.ok || !data.replyAr) {
        throw new Error(data?.error || "تعذّر الرد الآن.");
      }

      setTeacherMood(data.mood || "explaining");
      const teacherTurn: DiscussTurn = {
        id: `t-${Date.now()}`,
        role: "teacher",
        text: data.replyAr,
        highlightWord: data.highlightWord || undefined,
        followUp: data.followUpQuestionAr || undefined,
      };
      setDiscussHistory((prev) => [...prev, teacherTurn]);
      if (!voiceMuted) {
        speakArabicTeacher(
          [data.replyAr, data.followUpQuestionAr].filter(Boolean).join(" "),
          data.highlightWord ? "point_left" : "gesture_right",
        );
      }
    } catch (err) {
      setDiscussError(
        err instanceof Error && err.message ? err.message : "تعذّر إرسال سؤالك الآن.",
      );
    } finally {
      setDiscussBusy(false);
    }
  };

  if (!open) return null;

  const activeWord = lesson?.words?.[selectedWordIdx] ?? lesson?.words?.[0];

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="فيديو شرح الأستاذة نا على السبورة"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-1.5 backdrop-blur-sm sm:p-4"
    >
      <div className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-card text-foreground shadow-2xl">
        {/* Clean Single-Row Top Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={NA_FRAMES.look_closed}
              alt="الأستاذة نا"
              referrerPolicy="no-referrer"
              className="size-10 shrink-0 rounded-xl border border-primary/30 object-cover object-top"
            />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-foreground sm:text-base">
                فيديو شرح الأستاذة نا
              </h2>
              <p className="truncate text-xs text-muted-foreground">
                ملخص آخر 30 ثانية · {title}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {status === "ready" && lesson && (
              <button
                type="button"
                onClick={() => void runGuidedTeacherSequence(lesson)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground transition hover:bg-muted whitespace-nowrap"
              >
                <RefreshCw className="size-3.5 text-primary" />
                <span className="hidden sm:inline">إعادة الشرح</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleVoiceMute}
              aria-label={voiceMuted ? "تشغيل صوت الأستاذة نا" : "كتم صوت الأستاذة نا"}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition whitespace-nowrap",
                !voiceMuted
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border bg-muted/50 text-muted-foreground hover:text-foreground",
              )}
            >
              {voiceMuted ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
              <span className="hidden sm:inline">{voiceMuted ? "الصوت مكتوم" : "صوت الأستاذة"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopTeacherVoice();
                onCloseOnly();
              }}
              aria-label="إغلاق"
              className="grid size-9 place-items-center rounded-xl border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto">
          {/* TRUE 16:9 ANIMATED VIDEO STAGE across BOTH mobile and desktop */}
          <div className="relative aspect-video w-full overflow-hidden bg-[#0F241C]">
            {/* Subtle living breathing camera float wrapper */}
            <div
              className={cn(
                "relative h-full w-full transition-transform duration-700 ease-out",
                isSpeakingVoice ? "scale-[1.014]" : "scale-100",
              )}
            >
              {/* Pre-mounted pixel-locked anime frames for 0ms instant lip-sync & gesture swap */}
              {(Object.keys(NA_FRAMES) as NaFrameKey[]).map((key) => (
                <img
                  key={key}
                  src={NA_FRAMES[key]}
                  alt={key === activeFrameKey ? "الأستاذة نا تشرح على السبورة" : ""}
                  aria-hidden={key !== activeFrameKey}
                  referrerPolicy="no-referrer"
                  className={cn(
                    "absolute inset-0 h-full w-full object-cover select-none",
                    key === activeFrameKey ? "opacity-100" : "opacity-0",
                  )}
                />
              ))}
            </div>

            {/* Live 16:9 Chalkboard Area aligned strictly inside the blank green oak-framed board */}
            <div
              dir="rtl"
              className="absolute bottom-[15%] left-[5%] right-[42%] top-[10%] flex flex-col justify-between overflow-hidden rounded-lg px-2 py-2 sm:px-4 sm:py-3.5"
            >
              {status === "loading" && (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-white">
                  <LoaderCircle className="size-7 animate-spin text-amber-200 sm:size-9" />
                  <p className="text-xs font-bold text-amber-100 sm:text-lg">
                    الأستاذة نا تجهز كلمات المقطع…
                  </p>
                </div>
              )}

              {status === "error" && (
                <div className="flex h-full flex-col items-center justify-center gap-2.5 px-2 text-center text-white">
                  <p className="text-xs font-bold text-rose-200 sm:text-base">{errorMsg}</p>
                  <button
                    type="button"
                    onClick={() => void fetchLesson()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-amber-200 px-3.5 text-xs font-bold text-slate-900 transition hover:bg-amber-100"
                  >
                    <RefreshCw className="size-3.5" />
                    إعادة المحاولة
                  </button>
                </div>
              )}

              {status === "ready" && lesson && (
                <>
                  {/* Board Top Title */}
                  <div className="flex items-center justify-between gap-2 border-b border-white/20 pb-1 sm:pb-1.5">
                    <span className="truncate text-[11px] font-bold text-amber-200 sm:text-base lg:text-lg">
                      {lesson.chalkboardTitle}
                    </span>
                  </div>

                  {/* HUGE DOUBLE-SIZED Active Spotlight Word + Word Tabs on the Chalkboard */}
                  {activeWord && (
                    <div className="my-auto flex flex-col justify-center gap-1.5 sm:gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleSelectWordCard(selectedWordIdx, activeWord)}
                        className="group flex flex-col items-center justify-center rounded-xl border-2 border-amber-200/75 bg-black/25 px-2 py-2 text-center shadow-lg transition hover:bg-black/35 sm:px-4 sm:py-3.5"
                      >
                        <div dir="ltr" className="flex items-center justify-center gap-2">
                          <span className="text-xl font-extrabold tracking-tight text-amber-200 sm:text-3xl lg:text-4xl">
                            {activeWord.word}
                          </span>
                          <Volume2 className="size-4 text-amber-100 sm:size-6" />
                        </div>
                        <p className="mt-1 text-base font-extrabold text-white sm:text-2xl lg:text-3xl">
                          {activeWord.meaningAr}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-emerald-100/95 sm:text-lg">
                          ({activeWord.pronAr})
                        </p>
                      </button>

                      {/* Word Selector Buttons on Chalkboard */}
                      <div className="grid grid-cols-3 gap-1 sm:gap-1.5">
                        {lesson.words.slice(0, 3).map((item, idx) => {
                          const isCurrent = idx === selectedWordIdx;
                          const isRevealed = idx < Math.max(revealedCount, 1);
                          return (
                            <button
                              key={`${item.word}-${idx}`}
                              type="button"
                              onClick={() => handleSelectWordCard(idx, item)}
                              className={cn(
                                "truncate rounded-lg border px-1.5 py-1 text-center text-[10px] font-bold transition-all duration-300 sm:px-2 sm:py-1.5 sm:text-sm",
                                isRevealed ? "opacity-100" : "opacity-65",
                                isCurrent
                                  ? "border-amber-200 bg-amber-200/20 text-amber-100"
                                  : "border-white/20 bg-black/25 text-white/90 hover:bg-white/10",
                              )}
                            >
                              <span dir="ltr">{item.word}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Live Spoken Iraqi Subtitle Strip inside bottom of board */}
                  <div className="border-t border-white/15 pt-1 text-center">
                    <p className="line-clamp-2 text-[10.5px] font-bold leading-snug text-white sm:text-sm">
                      {captionSubAr || activeWord?.contextNoteAr}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Interactive Study / Quiz / Discussion Deck Underneath the 16:9 Video */}
          {status === "ready" && lesson && (
            <div className="space-y-3 p-3.5 sm:p-4">
              {/* Segmented Tabs */}
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("board");
                    setTeacherMood("explaining");
                    setPoseMode("point_left");
                  }}
                  className={cn(
                    "flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap sm:text-sm",
                    activeTab === "board"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <GraduationCap className="size-4" />
                  تفاصيل الكلمات
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("quiz");
                    setPoseMode("look");
                    setTeacherMood(
                      selectedOption === lesson.quiz.correctIndex ? "celebrating" : "asking",
                    );
                  }}
                  className={cn(
                    "flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap sm:text-sm",
                    activeTab === "quiz"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <HelpCircle className="size-4" />
                  سؤال الأستاذة
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("discuss");
                    setTeacherMood("asking");
                    setPoseMode("gesture_right");
                  }}
                  className={cn(
                    "flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap sm:text-sm",
                    activeTab === "discuss"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <MessageSquare className="size-4" />
                  ناقش الأستاذة
                </button>
              </div>

              {/* Tab 1: Word Breakdown with Double-Sized Typography */}
              {activeTab === "board" && activeWord && (
                <div className="space-y-3 rounded-2xl border border-border bg-background p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span dir="ltr" className="text-2xl font-extrabold text-primary sm:text-3xl">
                          {activeWord.word}
                        </span>
                        <span className="text-base font-bold text-muted-foreground sm:text-lg">
                          ({activeWord.pronAr})
                        </span>
                      </div>
                      <p className="mt-0.5 text-lg font-bold text-foreground sm:text-xl">
                        {activeWord.meaningAr}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectWordCard(selectedWordIdx, activeWord)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-4 text-sm font-bold text-foreground transition hover:bg-muted"
                    >
                      <Volume2 className="size-4 text-primary" />
                      نطق الكلمة
                    </button>
                  </div>

                  <p className="text-sm font-medium leading-relaxed text-foreground/90 sm:text-base">
                    {activeWord.contextNoteAr}
                  </p>

                  <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/50 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p dir="ltr" className="text-base font-bold text-foreground sm:text-lg">
                        {activeWord.exampleTarget}
                      </p>
                      <p className="text-sm text-muted-foreground sm:text-base">
                        {activeWord.exampleAr}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        playAudio(activeWord.exampleTarget, {
                          lang,
                          key: `na-ex-${activeWord.word}`,
                        })
                      }
                      aria-label="استمع للمثال"
                      className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-card text-primary transition hover:bg-muted"
                    >
                      <Volume2 className="size-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 2: Interactive Quiz */}
              {activeTab === "quiz" && (
                <div className="space-y-3 rounded-2xl border border-border bg-background p-4">
                  <p className="text-base font-bold leading-snug text-foreground sm:text-lg">
                    {lesson.quiz.questionAr}
                  </p>

                  <div className="grid grid-cols-1 gap-2">
                    {lesson.quiz.options.map((opt, idx) => {
                      const answered = selectedOption !== null;
                      const isPicked = selectedOption === idx;
                      const isRight = idx === lesson.quiz.correctIndex;
                      return (
                        <button
                          key={`${idx}-${opt}`}
                          type="button"
                          onClick={() => handleSelectQuizOption(idx)}
                          className={cn(
                            "flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-right text-sm font-bold transition sm:text-base",
                            !answered
                              ? "border-border bg-card hover:border-primary/40 hover:bg-muted/50"
                              : isRight
                                ? "border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                : isPicked
                                  ? "border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-300"
                                  : "border-border bg-card/60 opacity-60",
                          )}
                        >
                          <span dir="auto">{opt}</span>
                          {answered && isRight && (
                            <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
                          )}
                          {answered && isPicked && !isRight && (
                            <XCircle className="size-5 shrink-0 text-rose-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {selectedOption !== null && (
                    <div className="rounded-xl border border-border bg-muted/40 p-3 text-sm">
                      <p className="font-bold text-foreground">
                        {selectedOption === lesson.quiz.correctIndex
                          ? lesson.quiz.praiseAr
                          : "قريبة، بس هيجي الفكرة الأدق:"}
                      </p>
                      <p className="mt-1 text-muted-foreground">{lesson.quiz.explainAr}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Live Iraqi Discussion with Teacher Na */}
              {activeTab === "discuss" && (
                <div className="flex flex-col gap-2.5 rounded-2xl border border-border bg-background p-3.5">
                  <div className="max-h-48 space-y-2 overflow-y-auto px-1">
                    {discussHistory.map((turn) => (
                      <div
                        key={turn.id}
                        className={cn(
                          "rounded-xl px-3.5 py-2.5 text-sm leading-relaxed",
                          turn.role === "user"
                            ? "mr-8 bg-primary text-primary-foreground"
                            : "ml-6 border border-border bg-muted/45 text-foreground",
                        )}
                      >
                        <p>{turn.text}</p>
                        {turn.highlightWord && (
                          <button
                            type="button"
                            onClick={() =>
                              playAudio(turn.highlightWord!, {
                                lang,
                                key: `na-hl-${turn.id}`,
                              })
                            }
                            className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-card px-2.5 py-1 text-xs font-bold text-primary"
                          >
                            <Volume2 className="size-3.5" />
                            <span dir="ltr">{turn.highlightWord}</span>
                          </button>
                        )}
                        {turn.followUp && (
                          <p className="mt-1.5 font-semibold text-primary">{turn.followUp}</p>
                        )}
                      </div>
                    ))}
                    {discussBusy && (
                      <div className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                        <LoaderCircle className="size-4 animate-spin text-primary" />
                        الأستاذة نا تحضّر الجواب…
                      </div>
                    )}
                  </div>

                  {discussError && (
                    <p className="text-xs text-destructive">{discussError}</p>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "انطيني مثال ثاني أبسط",
                      "ليش كالوا هذا التعبير هنا؟",
                      "اسأليني سؤال جديد",
                    ].map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={discussBusy}
                        onClick={() => void handleSendDiscussion(prompt)}
                        className="h-8 rounded-lg border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-50"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleSendDiscussion();
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={discussInput}
                      onChange={(e) => setDiscussInput(e.target.value)}
                      placeholder="اسأل الأستاذة نا أو اكتب جملة من عندك…"
                      className="h-10 flex-1 rounded-xl border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                    />
                    <button
                      type="submit"
                      disabled={discussBusy || !discussInput.trim()}
                      aria-label="إرسال"
                      className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
                    >
                      <Send className="size-4" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Control Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-2.5">
          <button
            type="button"
            onClick={onToggleAuto}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <span>
              {autoEnabled ? "إيقاف التفعيل التلقائي كل 30 ثانية" : "تفعيل التلقائي كل 30 ثانية"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopTeacherVoice();
              onResumeVideo();
            }}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-xs transition hover:bg-primary/90"
          >
            <Play className="size-4 fill-current" />
            متابعة الفيديو
          </button>
        </div>
      </div>
    </div>
  );
}
