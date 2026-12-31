import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Headphones,
  HelpCircle,
  Mic,
  MicOff,
  NotebookPen,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import {
  computeExaminerVerdict,
  evaluateInterviewResponse,
  type RubricEvaluation,
} from "../data/listenAnalyze/examiner";
import {
  buildListenAnalyzeSession,
  LISTEN_ANALYZE_SEGMENT_SECONDS,
  LISTEN_ANALYZE_SESSIONS_PER_LANG,
} from "../data/listenAnalyze/generator";
import { makeSessionKey, useListenAnalyzeProgress } from "../data/listenAnalyze/progress";
import type {
  ListenAnalyzeQuestion,
  ListenAnalyzeQuestionKind,
} from "../data/listenAnalyze/types";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { canUseExamPaths, getLangInfo, getTargetTextDir } from "../lib/prefs";
import { cn } from "../lib/utils";
import {
  pauseAudio,
  playAudio,
  resumeAudio,
  stopAudio,
  TTS_SPEED_OPTIONS,
  type TtsSpeedOption,
} from "../utils/audioEngine";

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function normalizeAnswerText(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/[.,;:!?«»"'“”‘’()]/g, "")
    .replace(/\s+/g, " ");
}

function renderHighlightedScript(script: string, keywords: string[]) {
  if (!keywords.length) return script;
  const escaped = keywords
    .filter((k) => k.trim().length > 1)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!escaped.length) return script;
  const re = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = script.split(re);
  return parts.map((part, idx) => {
    const isKw = keywords.some((k) => k.toLowerCase() === part.toLowerCase());
    if (!isKw) return <span key={idx}>{part}</span>;
    return (
      <mark
        key={idx}
        className="rounded-md bg-amber-300/60 px-1 py-0.5 font-bold text-foreground dark:bg-amber-500/35"
      >
        {part}
      </mark>
    );
  });
}

interface GradedEntry {
  correct: boolean;
  userAnswer: string;
  rubric?: RubricEvaluation;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function createSpeechRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export function ListenAnalyzeSessionPage() {
  const { lang = "en", sessionId: rawSessionId = "1" } = useParams();
  const parsedId = Math.max(
    1,
    Math.min(LISTEN_ANALYZE_SESSIONS_PER_LANG, Number(rawSessionId) || 1),
  );

  const { user, ready: authReady } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);

  const bundle = useMemo(() => buildListenAnalyzeSession(lang, parsedId), [lang, parsedId]);
  const langInfo = getLangInfo(lang);
  const targetDir = getTargetTextDir(lang);

  const {
    progress,
    toggleBookmark,
    saveSessionNotes,
    recordSegmentCompletion,
    setLastSegmentIndex,
  } = useListenAnalyzeProgress(user?.id);
  const sessionKey = makeSessionKey(lang, parsedId);
  const sessionRec = progress.sessions[sessionKey];
  const isBookmarked = progress.bookmarks.includes(sessionKey);

  const [mode, setMode] = useState<"practice" | "interview">("practice");
  const [segIdx, setSegIdx] = useState<number>(() => sessionRec?.lastSegmentIndex ?? 0);
  const [speed, setSpeed] = useState<TtsSpeedOption>(1.0);
  const [playState, setPlayState] = useState<"idle" | "playing" | "paused" | "ended">("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showPreWarm, setShowPreWarm] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState<string>(() => sessionRec?.notes ?? "");

  // Quiz state
  const [qIdx, setQIdx] = useState(0);
  const [graded, setGraded] = useState<Record<string, GradedEntry>>({});
  const [textInput, setTextInput] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [segmentDoneView, setSegmentDoneView] = useState(false);
  const [matchSelectedLeft, setMatchSelectedLeft] = useState<string | null>(null);
  const [matchPairsMap, setMatchPairsMap] = useState<Record<string, string>>({});
  const [isRecording, setIsRecording] = useState(false);
  const [questionTimerSec, setQuestionTimerSec] = useState<number>(45);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const quizSectionRef = useRef<HTMLElement | null>(null);

  const segment = bundle.segments[segIdx] ?? bundle.segments[0];
  const question: ListenAnalyzeQuestion = segment.questions[qIdx] ?? segment.questions[0];
  const currentGraded = graded[question.id];

  useEffect(() => {
    setNotesDraft(sessionRec?.notes ?? "");
  }, [sessionKey, sessionRec?.notes]);

  // Cleanup audio & mic on unmount
  useEffect(() => {
    return () => {
      stopAudio();
      recognitionRef.current?.stop();
    };
  }, []);

  // Playback timer
  useEffect(() => {
    if (playState !== "playing") return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => Math.min(LISTEN_ANALYZE_SEGMENT_SECONDS, prev + 0.5 * speed));
    }, 500);
    return () => window.clearInterval(id);
  }, [playState, speed]);

  // Strict interview mode per-question countdown
  useEffect(() => {
    const limit = question.timeLimitSec ?? 45;
    setQuestionTimerSec(limit);
  }, [qIdx, segIdx, mode, question.timeLimitSec]);

  useEffect(() => {
    if (mode !== "interview" || segmentDoneView || currentGraded) return;
    const id = window.setInterval(() => {
      setQuestionTimerSec((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, segmentDoneView, currentGraded, qIdx, segIdx]);

  // Reset per-question inputs
  useEffect(() => {
    recognitionRef.current?.stop();
    setIsRecording(false);
    setTextInput("");
    setShowHint(false);
    setMatchSelectedLeft(null);
    setMatchPairsMap({});
  }, [qIdx, segIdx]);

  const shuffledRightMatchOptions = useMemo(() => {
    if (question.kind !== "match" || !question.matchPairs) return [];
    const rights = question.matchPairs.map((p) => p.right);
    return [...rights].sort((a, b) => {
      const ha = (a + question.id).split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
      const hb = (b + question.id).split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
      return ha - hb;
    });
  }, [question]);

  const resetSegmentUi = (nextIdx: number) => {
    stopAudio();
    recognitionRef.current?.stop();
    setIsRecording(false);
    setSegIdx(nextIdx);
    setPlayState("idle");
    setElapsedSec(0);
    setShowTranscript(false);
    setQIdx(0);
    setGraded({});
    setSegmentDoneView(false);
    setLastSegmentIndex(lang, parsedId, nextIdx);
  };

  const handlePlaySegment = () => {
    if (playState === "paused") {
      resumeAudio();
      setPlayState("playing");
      return;
    }
    if (playState === "playing") {
      pauseAudio();
      setPlayState("paused");
      return;
    }
    setElapsedSec(0);
    setPlayState("playing");
    playAudio(segment.script, {
      lang: bundle.ttsLang,
      rate: speed,
      exactRate: true,
      style: "podcast",
      key: `la-seg-${lang}-${parsedId}-${segIdx}`,
      onStart: () => setPlayState("playing"),
      onEnd: () => {
        setPlayState("ended");
        setElapsedSec(LISTEN_ANALYZE_SEGMENT_SECONDS);
        toast.success("انتهى المقطع (دقيقتان) — حان وقت مواجهة أسئلة الممتحن!");
        quizSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
      onError: () => {
        setPlayState("idle");
        toast.error("تعذر تشغيل الصوت الآن، حاول مرة أخرى أو راجع المفردات التمهيدية.");
      },
    });
  };

  const handleStopAudio = () => {
    stopAudio();
    setPlayState("idle");
    setElapsedSec(0);
  };

  const handleReplayAudio = () => {
    stopAudio();
    setElapsedSec(0);
    setPlayState("playing");
    playAudio(segment.script, {
      lang: bundle.ttsLang,
      rate: speed,
      exactRate: true,
      style: "podcast",
      key: `la-seg-${lang}-${parsedId}-${segIdx}-replay`,
      onEnd: () => {
        setPlayState("ended");
        setElapsedSec(LISTEN_ANALYZE_SEGMENT_SECONDS);
      },
      onError: () => setPlayState("idle"),
    });
  };

  const toggleMic = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }
    const rec = createSpeechRecognition();
    if (!rec) {
      toast.info("المتصفح لا يدعم الإدخال الصوتي المباشر هنا — يمكنك كتابة إجابتك بالأسفل.");
      return;
    }
    rec.lang = bundle.ttsLang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (ev) => {
      let transcript = "";
      for (let i = 0; i < ev.results.length; i++) {
        transcript += `${ev.results[i][0]?.transcript ?? ""} `;
      }
      setTextInput(transcript.trim());
    };
    rec.onerror = () => {
      setIsRecording(false);
      toast.error("تعذر الوصول للميكروفون، اكتب إجابتك بدلاً من ذلك.");
    };
    rec.onend = () => setIsRecording(false);
    recognitionRef.current = rec;
    try {
      rec.start();
      setIsRecording(true);
    } catch {
      setIsRecording(false);
    }
  };

  const submitAnswer = (userAnswer: string, isCorrect: boolean, rubric?: RubricEvaluation) => {
    if (graded[question.id]) return;
    setGraded((prev) => ({
      ...prev,
      [question.id]: { correct: isCorrect, userAnswer, rubric },
    }));
  };

  const handleDictationSubmit = () => {
    const cleaned = normalizeAnswerText(textInput);
    if (!cleaned) return;
    const accepted = [
      normalizeAnswerText(question.answer),
      ...(question.acceptedAnswers ?? []).map(normalizeAnswerText),
    ];
    submitAnswer(textInput.trim(), accepted.includes(cleaned));
  };

  const handleRubricSubmit = () => {
    if (!textInput.trim()) return;
    recognitionRef.current?.stop();
    setIsRecording(false);
    const rubric = evaluateInterviewResponse(textInput, question.rubricKeywords ?? []);
    submitAnswer(textInput.trim(), rubric.passed, rubric);
  };

  const handleSelectRightMatch = (rightVal: string) => {
    if (!matchSelectedLeft || graded[question.id] || !question.matchPairs) return;
    const nextMap = { ...matchPairsMap, [matchSelectedLeft]: rightVal };
    setMatchPairsMap(nextMap);
    setMatchSelectedLeft(null);
    if (Object.keys(nextMap).length >= question.matchPairs.length) {
      const correctCount = question.matchPairs.filter((p) => nextMap[p.left] === p.right).length;
      submitAnswer(
        `${correctCount}/${question.matchPairs.length} مطابقات صحيحة`,
        correctCount === question.matchPairs.length,
      );
    }
  };

  const verdict = useMemo(
    () => computeExaminerVerdict(segment.questions, graded),
    [segment.questions, graded],
  );

  const finalizeSegment = () => {
    const errors: Array<{
      kind: ListenAnalyzeQuestionKind;
      labelAr: string;
      prompt: string;
      userAnswer: string;
      correctAnswer: string;
      explanation: string;
    }> = [];
    let correctCount = 0;

    for (const q of segment.questions) {
      const entry = graded[q.id];
      if (entry?.correct) {
        correctCount += 1;
      } else {
        errors.push({
          kind: q.kind,
          labelAr: q.labelAr,
          prompt: q.prompt,
          userAnswer: entry?.userAnswer ?? "لم يُجب",
          correctAnswer: q.answer,
          explanation: q.explanation,
        });
      }
    }

    const finalVerdict = computeExaminerVerdict(segment.questions, graded);
    recordSegmentCompletion({
      lang,
      sessionId: parsedId,
      segmentIndex: segIdx,
      correct: correctCount,
      total: segment.questions.length,
      mode,
      bandLabel: finalVerdict.bandLabel,
      errors,
    });
    setSegmentDoneView(true);
    toast.success(`تقرير الممتحن جاهز: ${finalVerdict.bandLabel}`);
  };

  const handleNextQuestion = () => {
    if (qIdx < segment.questions.length - 1) setQIdx((p) => p + 1);
    else finalizeSegment();
  };

  const handleSaveNotes = () => {
    saveSessionNotes(lang, parsedId, notesDraft);
    toast.success("تم حفظ ملاحظاتك لهذه الجلسة");
  };

  const answeredCount = Object.keys(graded).length;
  const completedSegmentsCount = sessionRec?.completedSegments?.length ?? 0;
  const timerPct = Math.min(100, (elapsedSec / LISTEN_ANALYZE_SEGMENT_SECONDS) * 100);
  const isRubricQuestion =
    question.kind === "interview_response" || question.kind === "summary_write";
  const transcriptAllowed = mode === "practice" || segmentDoneView;

  if (!authReady) return null;
  if (!hasExamAccess) return <Navigate to="/paths" replace />;

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-md overflow-x-clip pb-32 md:max-w-3xl"
    >
      {/* Clean Header */}
      <div className="path-sticky-header sticky top-0 z-30 border-b border-border/80 bg-background/95 px-4 py-2.5 backdrop-blur-md md:px-6">
        <header className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              asChild
              variant="secondary"
              size="icon"
              className="size-9 shrink-0 rounded-full"
            >
              <Link to={`/listen-analyze?lang=${encodeURIComponent(lang)}`} aria-label="رجوع">
                <ChevronRight className="size-4" />
              </Link>
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold text-foreground">
                {langInfo.flag} جلسة {parsedId} · {bundle.scenarioAr}
              </h1>
              <p className="text-[10.5px] text-muted-foreground tabular-nums">
                {completedSegmentsCount}/10 مقاطع · {bundle.examiner.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleBookmark(lang, parsedId)}
            aria-label={isBookmarked ? "إزالة الحفظ" : "حفظ الجلسة"}
            className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-card active:scale-90"
          >
            <Bookmark
              className={cn(
                "size-4",
                isBookmarked ? "fill-amber-400 text-amber-500" : "text-muted-foreground",
              )}
            />
          </button>
        </header>
      </div>

      <div className="space-y-4 px-4 pt-4 md:px-6">
        {/* Practice vs Strict Live Interview Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-border bg-muted/70 p-1">
          <button
            type="button"
            onClick={() => setMode("practice")}
            className={cn(
              "h-10 rounded-xl text-xs font-extrabold transition-all",
              mode === "practice"
                ? "bg-card text-foreground shadow-[0_3px_0_rgba(61,35,20,0.08)]"
                : "text-muted-foreground",
            )}
          >
            تدريب مرن
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("interview");
              setShowTranscript(false);
            }}
            className={cn(
              "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition-all",
              mode === "interview"
                ? "bg-[#3A2113] text-[#FAF3E3] shadow-[0_3px_0_#190D06]"
                : "text-muted-foreground",
            )}
          >
            <ShieldAlert className="size-3.5" />
            <span>مقابلة صارمة (مؤقّت)</span>
          </button>
        </div>

        {/* 10-Segment 3D Timeline */}
        <section className="flex gap-1.5 overflow-x-auto pb-1">
          {bundle.segments.map((seg) => {
            const isActive = seg.index === segIdx;
            const isSegDone = sessionRec?.completedSegments?.includes(seg.index);
            const segScore = sessionRec?.segmentScores?.[seg.index];
            return (
              <button
                key={seg.index}
                type="button"
                onClick={() => resetSegmentUi(seg.index)}
                className={cn(
                  "flex shrink-0 flex-col items-center rounded-2xl border px-3 py-1.5 text-[10.5px] font-bold transition active:translate-y-0.5",
                  isActive
                    ? "border-primary bg-primary text-primary-foreground shadow-[0_3px_0_rgba(40,20,8,0.28)]"
                    : isSegDone
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-border bg-card text-muted-foreground",
                )}
              >
                <span className="flex items-center gap-0.5 tabular-nums">
                  {isSegDone && <Check className="size-3" />}
                  م{seg.index + 1}
                </span>
                <span dir="ltr" className="text-[9.5px] opacity-80 tabular-nums">
                  {segScore ? `${segScore.accuracyPct}%` : `${seg.index * 2}:00`}
                </span>
              </button>
            );
          })}
        </section>

        {/* Examiner Audio Stage (3D Elevated) */}
        <section className="rounded-3xl border border-[#F5DAA6]/35 bg-[linear-gradient(155deg,#382012_0%,#211209_100%)] p-4 text-[#FAF3E3] shadow-[0_10px_0_#140A05,0_22px_36px_-20px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,245,220,0.22)]">
          <div className="flex items-center gap-3">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl border border-[#F5DAA6]/50 bg-[#F5DAA6]/15 font-display text-sm font-black text-[#FDE8B0]">
              {bundle.examiner.initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-white">
                {bundle.examiner.name}
              </p>
              <p className="truncate text-[11px] text-[#E3D5BD]">
                {bundle.examiner.roleAr} · {segment.timeLabel}
              </p>
            </div>
            <span dir="ltr" className="font-display text-xs font-black text-[#FDE8B0] tabular-nums">
              {formatClock(elapsedSec)} / 02:00
            </span>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#EADDC7]">
            {segment.titleAr} — {segment.arabicSummary}
          </p>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#FDE8B0,#E2B263)] transition-all duration-300"
              style={{ width: `${timerPct}%` }}
            />
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePlaySegment}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-[#FFF3D2]/75 bg-[linear-gradient(180deg,#F9E7BE_0%,#E2B263_100%)] px-4 text-xs font-extrabold text-[#2A170B] shadow-[0_4px_0_#9B691E] transition active:translate-y-0.5 active:shadow-[0_1px_0_#9B691E]"
            >
              {playState === "playing" ? (
                <>
                  <Pause className="size-4" />
                  <span>إيقاف مؤقت</span>
                </>
              ) : playState === "paused" ? (
                <>
                  <Play className="size-4" />
                  <span>استئناف المقطع</span>
                </>
              ) : (
                <>
                  <Headphones className="size-4" />
                  <span>{playState === "ended" ? "إعادة الاستماع" : "تشغيل المقطع (دقيقتان)"}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReplayAudio}
              aria-label="إعادة من البداية"
              className="grid size-11 place-items-center rounded-2xl border border-white/20 bg-white/10 text-white active:scale-95"
            >
              <RotateCcw className="size-4" />
            </button>
            <button
              type="button"
              onClick={handleStopAudio}
              aria-label="إيقاف"
              className="grid size-11 place-items-center rounded-2xl border border-white/20 bg-white/10 text-white active:scale-95"
            >
              <Square className="size-4" />
            </button>
          </div>

          {/* Speed + Pre-Warm + Notes + Transcript Controls */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-3">
            <div className="flex items-center gap-1">
              {TTS_SPEED_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSpeed(opt)}
                  className={cn(
                    "rounded-lg px-2 py-1 font-display text-[11px] font-black transition",
                    speed === opt
                      ? "bg-[#FDE8B0] text-[#2A170B]"
                      : "bg-white/10 text-[#EADDC7]",
                  )}
                >
                  {opt}x
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowPreWarm((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-[#FDE8B0]"
              >
                <BookOpen className="size-3.5" />
                المفردات
              </button>
              <button
                type="button"
                onClick={() => setShowNotes((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-[#FDE8B0]"
              >
                <NotebookPen className="size-3.5" />
                ملاحظات
              </button>
              <button
                type="button"
                disabled={!transcriptAllowed}
                onClick={() => setShowTranscript((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-[#FDE8B0] disabled:opacity-40"
              >
                {showTranscript ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                {transcriptAllowed ? "النص" : "مقفل"}
              </button>
            </div>
          </div>

          {showTranscript && transcriptAllowed && (
            <div
              dir={targetDir}
              className="mt-3 rounded-2xl border border-white/15 bg-black/25 p-3 text-xs leading-relaxed text-[#FAF3E3]"
            >
              {renderHighlightedScript(segment.script, segment.keywords)}
            </div>
          )}
        </section>

        {/* Collapsible Pre-Warm Vocabulary Sheet */}
        {showPreWarm && (
          <section className="rounded-3xl border border-border bg-card p-4 shadow-[0_6px_0_rgba(61,35,20,0.06)]">
            <h2 className="text-xs font-extrabold text-foreground">
              تهيئة المفردات قبل الاستماع (4 مصطلحات محورية)
            </h2>
            <ul className="mt-2.5 divide-y divide-border/70">
              {segment.preWarmTerms.map((t) => (
                <li key={t.term} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p dir={targetDir} className="font-extrabold text-foreground">
                      {t.term}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{t.arabic}</p>
                    <p dir={targetDir} className="mt-0.5 text-[10.5px] text-primary">
                      {t.collocation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      playAudio(t.term, { lang: bundle.ttsLang, rate: 0.9, isVocab: true })
                    }
                    aria-label={`استمع إلى ${t.term}`}
                    className="grid size-8 shrink-0 place-items-center rounded-xl bg-muted text-foreground"
                  >
                    <Volume2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Collapsible Real-Time Note-Taking Scratchpad */}
        {showNotes && (
          <section className="rounded-3xl border border-border bg-card p-4 shadow-[0_6px_0_rgba(61,35,20,0.06)] space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold text-foreground">
                دفتر ملاحظاتك أثناء الاستماع
              </h2>
              <Button size="sm" className="h-8 rounded-xl text-[11px] font-bold" onClick={handleSaveNotes}>
                حفظ الملاحظات
              </Button>
            </div>
            <textarea
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              rows={4}
              placeholder="دوّن الأرقام، الروابط، نقاط الخلاف، والمصطلحات التي سمعتها..."
              className="w-full resize-none rounded-2xl border border-border bg-background p-3 text-xs leading-relaxed outline-none focus:border-primary"
            />
          </section>
        )}

        {/* 20-Question Interview Analyzer OR End-of-Segment Examiner Report Card */}
        <section ref={quizSectionRef}>
          {segmentDoneView ? (
            <div className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-[0_8px_0_rgba(61,35,20,0.08)]">
              <div className="text-center">
                <CheckCircle2 className="mx-auto size-11 text-emerald-500" />
                <h2 className="mt-2 text-lg font-black text-foreground">
                  تقرير الممتحن — المقطع {segIdx + 1}
                </h2>
                <p dir="ltr" className="mt-1 font-display text-sm font-black text-primary">
                  {verdict.bandLabel} · {verdict.overallPct}%
                </p>
              </div>

              {/* 4 Skill Rubric Bars */}
              <div className="space-y-2.5 pt-2">
                {[
                  { label: "الاستيعاب السمعي والتسلسل", pct: verdict.listeningPct },
                  { label: "كشف الفخاخ وإعادة الصياغة", pct: verdict.trapsPct },
                  { label: "الحضور في المقابلة والتلخيص", pct: verdict.interviewPct },
                  { label: "الثروة اللفظية والإملاء", pct: verdict.vocabPct },
                ].map((axis) => (
                  <div key={axis.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-foreground">{axis.label}</span>
                      <span className="font-display tabular-nums text-primary">{axis.pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${axis.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <p className="rounded-2xl bg-muted/60 p-3 text-xs leading-relaxed text-foreground">
                توصية الممتحن ({bundle.examiner.name}): {verdict.adviceAr}
              </p>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="secondary"
                  className="h-11 flex-1 rounded-2xl text-xs font-extrabold"
                  onClick={() => {
                    setQIdx(0);
                    setGraded({});
                    setSegmentDoneView(false);
                  }}
                >
                  <RotateCcw className="size-4" />
                  إعادة المواجهة
                </Button>
                {segIdx < bundle.segments.length - 1 ? (
                  <Button
                    type="button"
                    className="h-11 flex-1 rounded-2xl text-xs font-extrabold"
                    onClick={() => resetSegmentUi(segIdx + 1)}
                  >
                    <span>المقطع التالي (م{segIdx + 2})</span>
                    <ChevronLeft className="size-4" />
                  </Button>
                ) : (
                  <Button asChild className="h-11 flex-1 rounded-2xl text-xs font-extrabold">
                    <Link to={`/listen-analyze?lang=${encodeURIComponent(lang)}`}>
                      إنهاء والعودة
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4 rounded-3xl border border-border bg-card p-4 shadow-[0_8px_0_rgba(61,35,20,0.08)] sm:p-5">
              {/* Header line + Strict Timer */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                <span className="text-foreground tabular-nums">
                  {question.number}/20 · {question.labelAr} · أُجيب {answeredCount}
                </span>
                {mode === "interview" && (
                  <span
                    dir="ltr"
                    className={cn(
                      "inline-flex items-center gap-1 font-display text-xs font-black tabular-nums",
                      questionTimerSec <= 10 ? "text-destructive" : "text-primary",
                    )}
                  >
                    <Clock className="size-3.5" />
                    {formatClock(questionTimerSec)}
                  </span>
                )}
              </div>

              {/* Jump Strip 1..20 */}
              <div className="flex gap-1 overflow-x-auto pb-1">
                {segment.questions.map((q, idx) => {
                  const g = graded[q.id];
                  const active = idx === qIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setQIdx(idx)}
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-lg border font-display text-[11px] font-black tabular-nums transition",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : g?.correct
                            ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : g && !g.correct
                              ? "border-destructive/50 bg-destructive/15 text-destructive"
                              : "border-border bg-background text-muted-foreground",
                      )}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Spoken Interviewer Interruption Banner */}
              {question.interviewerLine && (
                <div className="flex items-start justify-between gap-2.5 rounded-2xl bg-[#3A2113]/8 p-3 text-xs">
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-extrabold text-primary">
                      {bundle.examiner.name}:
                    </p>
                    <p className="mt-0.5 font-semibold leading-relaxed text-foreground">
                      «{question.interviewerLine}»
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      playAudio(question.interviewerLine!, { lang: "ar-SA", rate: 1.0 })
                    }
                    aria-label="استمع لسؤال الممتحن"
                    className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"
                  >
                    <Volume2 className="size-3.5" />
                  </button>
                </div>
              )}

              <p className="text-sm font-extrabold leading-relaxed text-foreground">
                {question.prompt}
              </p>

              {question.snippet && (
                <div
                  dir={targetDir}
                  className="rounded-2xl border border-border bg-background/80 p-3 text-xs leading-relaxed text-foreground"
                >
                  {question.snippet}
                </div>
              )}

              {question.alteredStatement && (
                <div
                  dir={targetDir}
                  className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs font-semibold leading-relaxed text-foreground"
                >
                  {question.alteredStatement}
                </div>
              )}

              {(question.keyword || question.hint) && (
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
                  {question.keyword && (
                    <button
                      type="button"
                      onClick={() =>
                        playAudio(question.keyword!, {
                          lang: bundle.ttsLang,
                          rate: 0.9,
                          isVocab: true,
                        })
                      }
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      <Volume2 className="size-3.5" />
                      استمع للمصطلح
                    </button>
                  )}
                  {question.hint && mode === "practice" && (
                    <button
                      type="button"
                      onClick={() => setShowHint((v) => !v)}
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    >
                      <HelpCircle className="size-3.5" />
                      {showHint ? "إخفاء التلميح" : "تلميح"}
                    </button>
                  )}
                </div>
              )}
              {showHint && question.hint && (
                <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  {question.hint}
                </p>
              )}

              {/* Interaction Area for ALL 12 Question Types */}
              <div>
                {isRubricQuestion ? (
                  <div className="space-y-3">
                    <textarea
                      dir={targetDir}
                      rows={4}
                      value={textInput}
                      disabled={Boolean(currentGraded)}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder={
                        question.kind === "interview_response"
                          ? "تحدّث بالميكروفون أو اكتب ردّك المقنع للممتحن..."
                          : "اكتب ملخصك التنفيذي في جملة أو جملتين..."
                      }
                      className="w-full resize-none rounded-2xl border border-border bg-background p-3.5 text-sm leading-relaxed outline-none focus:border-primary disabled:opacity-75"
                    />
                    {!currentGraded && (
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant={isRecording ? "destructive" : "secondary"}
                          onClick={toggleMic}
                          className="h-11 rounded-2xl px-4 text-xs font-extrabold"
                        >
                          {isRecording ? (
                            <>
                              <MicOff className="size-4" />
                              إيقاف التسجيل
                            </>
                          ) : (
                            <>
                              <Mic className="size-4" />
                              تحدث بالصوت
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          disabled={!textInput.trim()}
                          onClick={handleRubricSubmit}
                          className="h-11 flex-1 rounded-2xl text-xs font-extrabold"
                        >
                          تقييم اللجنة الفوري
                        </Button>
                      </div>
                    )}
                  </div>
                ) : question.kind === "dictation" ? (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      dir={targetDir}
                      value={textInput}
                      disabled={Boolean(currentGraded)}
                      onChange={(e) => setTextInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !currentGraded) handleDictationSubmit();
                      }}
                      placeholder="اكتب المصطلح بدقة..."
                      className="h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm font-bold outline-none focus:border-primary disabled:opacity-75"
                    />
                    {!currentGraded && (
                      <Button
                        type="button"
                        disabled={!textInput.trim()}
                        onClick={handleDictationSubmit}
                        className="h-11 w-full rounded-2xl text-xs font-extrabold"
                      >
                        تحقق من الإملاء
                      </Button>
                    )}
                  </div>
                ) : question.kind === "match" && question.matchPairs ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-2">
                      {question.matchPairs.map((p) => {
                        const pairedRight = matchPairsMap[p.left];
                        const isSelected = matchSelectedLeft === p.left;
                        const isRightMatch = pairedRight === p.right;
                        return (
                          <button
                            key={p.left}
                            type="button"
                            disabled={Boolean(pairedRight) || Boolean(currentGraded)}
                            onClick={() => setMatchSelectedLeft(p.left)}
                            dir={targetDir}
                            className={cn(
                              "w-full rounded-2xl border px-2.5 py-2.5 text-center text-xs font-bold transition",
                              pairedRight
                                ? isRightMatch
                                  ? "border-emerald-500/60 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                  : "border-destructive/60 bg-destructive/12 text-destructive"
                                : isSelected
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border bg-background text-foreground",
                            )}
                          >
                            {p.left}
                          </button>
                        );
                      })}
                    </div>
                    <div className="space-y-2">
                      {shuffledRightMatchOptions.map((rightVal) => {
                        const used = Object.values(matchPairsMap).includes(rightVal);
                        return (
                          <button
                            key={rightVal}
                            type="button"
                            disabled={used || !matchSelectedLeft || Boolean(currentGraded)}
                            onClick={() => handleSelectRightMatch(rightVal)}
                            className={cn(
                              "w-full rounded-2xl border px-2.5 py-2.5 text-center text-[11px] font-bold transition",
                              used
                                ? "border-border/50 bg-muted/60 text-muted-foreground opacity-60"
                                : matchSelectedLeft
                                  ? "border-primary/40 bg-card text-foreground hover:bg-primary/10"
                                  : "border-border bg-background text-foreground",
                            )}
                          >
                            {rightVal}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {(question.options ?? []).map((opt, idx) => {
                      const isPicked = currentGraded?.userAnswer === opt;
                      const isRight = opt === question.answer;
                      return (
                        <button
                          key={`${question.id}-opt-${idx}`}
                          type="button"
                          disabled={Boolean(currentGraded)}
                          onClick={() => submitAnswer(opt, isRight)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2.5 rounded-2xl border px-4 py-3 text-start text-xs font-bold leading-snug shadow-[0_3px_0_rgba(61,35,20,0.05)] transition active:translate-y-0.5",
                            currentGraded
                              ? isRight
                                ? "border-emerald-500 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200"
                                : isPicked
                                  ? "border-destructive bg-destructive/12 text-destructive"
                                  : "border-border bg-card/50 text-muted-foreground opacity-70"
                              : "border-border bg-background text-foreground hover:border-primary/50",
                          )}
                        >
                          <span className="min-w-0 flex-1">{opt}</span>
                          <span className="grid size-6 shrink-0 place-items-center rounded-full border border-current/25 font-display text-[10px] font-black">
                            {idx + 1}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Instant Explanation & Rubric Breakdown */}
              {currentGraded && (
                <div
                  className={cn(
                    "space-y-2 rounded-2xl border p-3.5 text-xs leading-relaxed",
                    currentGraded.correct
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100"
                      : "border-destructive/40 bg-destructive/10 text-foreground",
                  )}
                >
                  <p className="flex items-center gap-1.5 font-extrabold">
                    {currentGraded.correct ? (
                      <>
                        <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                        <span>
                          {currentGraded.rubric
                            ? `${currentGraded.rubric.bandLabel} (${currentGraded.rubric.score}/100)`
                            : "إجابة دقيقة!"}
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="size-4 text-destructive" />
                        <span>
                          {currentGraded.rubric
                            ? `${currentGraded.rubric.bandLabel} (${currentGraded.rubric.score}/100)`
                            : `الصحيح: ${question.answer}`}
                        </span>
                      </>
                    )}
                  </p>
                  {currentGraded.rubric ? (
                    <>
                      <p className="text-[11px] opacity-90 tabular-nums">
                        المصطلحات: {currentGraded.rubric.keywordScore}/40 · الروابط: {currentGraded.rubric.discourseScore}/25 · العمق: {currentGraded.rubric.depthScore}/20 · البنية: {currentGraded.rubric.structureScore}/15
                      </p>
                      <p className="text-[11.5px]">{currentGraded.rubric.feedbackAr}</p>
                    </>
                  ) : (
                    <p className="opacity-90">{question.explanation}</p>
                  )}
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  className="h-11 rounded-2xl px-4 text-xs font-bold"
                  disabled={qIdx === 0}
                  onClick={() => setQIdx((p) => Math.max(0, p - 1))}
                >
                  السابق
                </Button>
                <Button
                  type="button"
                  className="h-11 flex-1 rounded-2xl text-xs font-extrabold shadow-[0_4px_0_rgba(40,20,8,0.28)] active:translate-y-0.5"
                  onClick={handleNextQuestion}
                >
                  {qIdx < segment.questions.length - 1 ? (
                    <>
                      <span>{currentGraded ? "السؤال التالي" : "تخطّي للتالي"}</span>
                      <ChevronLeft className="size-4" />
                    </>
                  ) : (
                    <span>إصدار تقرير الممتحن</span>
                  )}
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
