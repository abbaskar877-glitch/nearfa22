import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Headphones,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import {
  buildListenAnalyzeSession,
  LISTEN_ANALYZE_SEGMENT_SECONDS,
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
}

export function ListenAnalyzeSessionPage() {
  const { lang = "en", sessionId: rawSessionId = "1" } = useParams();
  const parsedId = Math.max(1, Math.min(200, Number(rawSessionId) || 1));

  const { user, ready: authReady } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);

  const bundle = useMemo(() => buildListenAnalyzeSession(lang, parsedId), [lang, parsedId]);
  const langInfo = getLangInfo(lang);
  const targetDir = getTargetTextDir(lang);

  const { progress, toggleBookmark, recordSegmentCompletion, setLastSegmentIndex } =
    useListenAnalyzeProgress(user?.id);
  const sessionKey = makeSessionKey(lang, parsedId);
  const sessionRec = progress.sessions[sessionKey];
  const isBookmarked = progress.bookmarks.includes(sessionKey);

  const [segIdx, setSegIdx] = useState<number>(() => sessionRec?.lastSegmentIndex ?? 0);
  const [speed, setSpeed] = useState<TtsSpeedOption>(1.0);
  const [playState, setPlayState] = useState<"idle" | "playing" | "paused" | "ended">("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);

  // Quiz state for the active segment
  const [qIdx, setQIdx] = useState(0);
  const [graded, setGraded] = useState<Record<string, GradedEntry>>({});
  const [textInput, setTextInput] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [segmentDoneView, setSegmentDoneView] = useState(false);
  const [matchSelectedLeft, setMatchSelectedLeft] = useState<string | null>(null);
  const [matchPairsMap, setMatchPairsMap] = useState<Record<string, string>>({});

  const quizSectionRef = useRef<HTMLElement | null>(null);
  const segment = bundle.segments[segIdx] ?? bundle.segments[0];
  const question: ListenAnalyzeQuestion = segment.questions[qIdx] ?? segment.questions[0];

  // Stop audio on unmount or segment switch
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  // Advance playback timer smoothly while playing
  useEffect(() => {
    if (playState !== "playing") return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 0.5 * speed;
        if (next >= LISTEN_ANALYZE_SEGMENT_SECONDS) {
          return LISTEN_ANALYZE_SEGMENT_SECONDS;
        }
        return next;
      });
    }, 500);
    return () => window.clearInterval(id);
  }, [playState, speed]);

  // Reset match state & text input when switching questions
  useEffect(() => {
    setTextInput("");
    setShowHint(false);
    setMatchSelectedLeft(null);
    setMatchPairsMap({});
  }, [qIdx, segIdx]);

  const shuffledRightMatchOptions = useMemo(() => {
    if (question.kind !== "match" || !question.matchPairs) return [];
    const rights = question.matchPairs.map((p) => p.right);
    // Deterministic shuffle per question
    return [...rights].sort((a, b) => {
      const ha = (a + question.id).split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
      const hb = (b + question.id).split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
      return ha - hb;
    });
  }, [question]);

  const resetSegmentUi = (nextIdx: number) => {
    stopAudio();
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
        toast.success("انتهى المقطع (دقيقتان) — حان وقت الأسئلة العشرين!");
        quizSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
      onError: () => {
        setPlayState("idle");
        toast.error("تعذر تشغيل الصوت الآن، يمكنك قراءة النص أو المحاولة مجدداً.");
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
        toast.success("انتهى المقطع — أجب عن الأسئلة العشرين!");
      },
      onError: () => setPlayState("idle"),
    });
  };

  const submitAnswer = (userAnswer: string, isCorrect: boolean) => {
    if (graded[question.id]) return;
    setGraded((prev) => ({
      ...prev,
      [question.id]: { correct: isCorrect, userAnswer },
    }));
  };

  const handleTextSubmit = () => {
    const cleaned = normalizeAnswerText(textInput);
    if (!cleaned) return;
    const accepted = [
      normalizeAnswerText(question.answer),
      ...(question.acceptedAnswers ?? []).map(normalizeAnswerText),
    ];
    const ok = accepted.includes(cleaned);
    submitAnswer(textInput.trim(), ok);
  };

  const handleSelectRightMatch = (rightVal: string) => {
    if (!matchSelectedLeft || graded[question.id] || !question.matchPairs) return;
    const nextMap = { ...matchPairsMap, [matchSelectedLeft]: rightVal };
    setMatchPairsMap(nextMap);
    setMatchSelectedLeft(null);

    if (Object.keys(nextMap).length >= question.matchPairs.length) {
      const correctCount = question.matchPairs.filter((p) => nextMap[p.left] === p.right).length;
      const isAllCorrect = correctCount === question.matchPairs.length;
      submitAnswer(
        `${correctCount}/${question.matchPairs.length} مطابقات صحيحة`,
        isAllCorrect,
      );
    }
  };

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

    recordSegmentCompletion({
      lang,
      sessionId: parsedId,
      segmentIndex: segIdx,
      correct: correctCount,
      total: segment.questions.length,
      errors,
    });
    setSegmentDoneView(true);
    toast.success(`اكتمل تحليل المقطع ${segIdx + 1}: ${correctCount}/${segment.questions.length}`);
  };

  const handleNextQuestion = () => {
    if (qIdx < segment.questions.length - 1) {
      setQIdx((prev) => prev + 1);
    } else {
      finalizeSegment();
    }
  };

  const currentGraded = graded[question.id];
  const answeredCount = Object.keys(graded).length;
  const correctSoFar = Object.values(graded).filter((g) => g.correct).length;
  const completedSegmentsCount = sessionRec?.completedSegments?.length ?? 0;
  const timerPct = Math.min(100, (elapsedSec / LISTEN_ANALYZE_SEGMENT_SECONDS) * 100);

  if (!authReady) return null;
  if (!hasExamAccess) return <Navigate to="/paths" replace />;

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-md overflow-x-clip pb-32 md:max-w-3xl"
    >
      {/* Top Bar */}
      <div className="path-sticky-header sticky top-0 z-30 border-b border-border bg-background/95 px-3 py-2.5 sm:px-4 md:px-6">
        <header className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              asChild
              variant="secondary"
              size="icon"
              className="size-8 shrink-0 rounded-full sm:size-9"
            >
              <Link to={`/listen-analyze?lang=${encodeURIComponent(lang)}`} aria-label="رجوع">
                <ChevronRight className="size-4" />
              </Link>
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold text-foreground">
                {langInfo.flag} {bundle.titleAr}
              </h1>
              <p className="text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                {completedSegmentsCount}/10 مقاطع مكتملة · 20 دقيقة · 200 سؤال
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleBookmark(lang, parsedId)}
            aria-label={isBookmarked ? "إزالة الحفظ" : "حفظ التسجيل"}
            className="grid size-8 shrink-0 place-items-center rounded-xl border border-border bg-card active:scale-90"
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

      <div className="space-y-4 px-4 pt-3.5 md:px-6">
        {/* 10-Segment Timeline (20 Minutes) */}
        <section className="surface glass-panel rounded-2xl p-3">
          <div className="mb-2 flex items-center justify-between text-[11px] font-extrabold text-foreground">
            <span>مقاطع التسجيل العشرة (توقف تلقائي كل دقيقتين)</span>
            <span dir="ltr" className="font-display text-primary tabular-nums">
              {segment.timeLabel}
            </span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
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
                    "flex shrink-0 flex-col items-center rounded-xl border px-2.5 py-1.5 text-[10px] font-bold transition active:scale-95",
                    isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : isSegDone
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "border-border bg-card text-muted-foreground",
                  )}
                >
                  <span className="flex items-center gap-0.5 tabular-nums">
                    {isSegDone && <Check className="size-2.5" />}
                    <span>م{seg.index + 1}</span>
                  </span>
                  <span dir="ltr" className="text-[9px] opacity-85 tabular-nums">
                    {segScore ? `${segScore.accuracyPct}%` : `${seg.index * 2}:00`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Real Audio Player Card */}
        <section className="surface glass-panel rounded-2xl border border-primary/25 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-primary">
                المقطع {segIdx + 1} من 10 · {segment.timeLabel}
              </p>
              <h2 className="mt-0.5 text-sm font-extrabold text-foreground">
                {segment.titleAr}
              </h2>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{segment.arabicSummary}</p>
            </div>
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <Headphones className="size-5" />
            </span>
          </div>

          {/* Playback Speed */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {TTS_SPEED_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSpeed(opt)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 font-display text-[11px] font-black transition",
                    speed === opt
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground",
                  )}
                >
                  {opt}x
                </button>
              ))}
            </div>

            <span dir="ltr" className="font-display text-xs font-extrabold text-foreground tabular-nums">
              {formatClock(elapsedSec)} / {formatClock(LISTEN_ANALYZE_SEGMENT_SECONDS)}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${timerPct}%` }}
            />
          </div>

          {/* Controls */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={handlePlaySegment}
              className="h-10 flex-1 rounded-xl text-xs font-extrabold"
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
                  <Play className="size-4" />
                  <span>{playState === "ended" ? "إعادة تشغيل المقطع" : "تشغيل المقطع (دقيقتان)"}</span>
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              onClick={handleReplayAudio}
              aria-label="إعادة المقطع من البداية"
              className="size-10 rounded-xl"
            >
              <RotateCcw className="size-4" />
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              onClick={handleStopAudio}
              aria-label="إيقاف الصوت"
              className="size-10 rounded-xl"
            >
              <Square className="size-4" />
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowTranscript((v) => !v)}
              className="h-10 rounded-xl px-3 text-xs font-bold"
            >
              {showTranscript ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              <span>{showTranscript ? "إخفاء النص" : "إظهار النص"}</span>
            </Button>
          </div>

          {showTranscript && (
            <div
              dir={targetDir}
              className="mt-3 rounded-xl border border-border bg-background/80 p-3 text-xs leading-relaxed text-foreground"
            >
              {renderHighlightedScript(segment.script, segment.keywords)}
            </div>
          )}
        </section>

        {/* Segment Quiz Section (20 Diverse Questions) */}
        <section ref={quizSectionRef} className="space-y-3">
          {segmentDoneView ? (
            <div className="surface glass-panel space-y-4 rounded-2xl border border-emerald-500/35 p-5 text-center">
              <CheckCircle2 className="mx-auto size-11 text-emerald-500" />
              <div>
                <h2 className="text-lg font-black text-foreground">
                  اكتمل تحليل المقطع {segIdx + 1} من 10
                </h2>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  نتيجتك: {correctSoFar} / {segment.questions.length} (
                  {Math.round((correctSoFar / segment.questions.length) * 100)}%)
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="secondary"
                  className="h-10 flex-1 rounded-xl text-xs font-extrabold"
                  onClick={() => {
                    setQIdx(0);
                    setGraded({});
                    setSegmentDoneView(false);
                  }}
                >
                  <RotateCcw className="size-4" />
                  إعادة أسئلة هذا المقطع
                </Button>

                {segIdx < bundle.segments.length - 1 ? (
                  <Button
                    type="button"
                    className="h-10 flex-1 rounded-xl text-xs font-extrabold"
                    onClick={() => resetSegmentUi(segIdx + 1)}
                  >
                    <span>المقطع التالي (م{segIdx + 2})</span>
                    <ChevronLeft className="size-4" />
                  </Button>
                ) : (
                  <Button asChild className="h-10 flex-1 rounded-xl text-xs font-extrabold">
                    <Link to={`/listen-analyze?lang=${encodeURIComponent(lang)}`}>
                      إنهاء والعودة للقائمة
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="surface glass-panel rounded-2xl p-4">
              {/* Question Number Jump Strip (1..20) */}
              <div className="mb-3 flex items-center justify-between gap-2 text-[11px] font-bold">
                <span className="text-foreground tabular-nums">
                  سؤال {question.number} من {segment.questions.length} · أُجيب {answeredCount}/20
                </span>
                <span className="rounded-lg bg-primary/10 px-2 py-0.5 text-[10px] font-extrabold text-primary">
                  {question.labelAr}
                </span>
              </div>

              <div className="mb-3 flex gap-1 overflow-x-auto pb-1">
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
                              : "border-border bg-card text-muted-foreground",
                      )}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Prompt */}
              <p className="text-sm font-extrabold leading-relaxed text-foreground">
                {question.prompt}
              </p>

              {/* Snippet / Altered Statement */}
              {question.snippet && (
                <div
                  dir={targetDir}
                  className="mt-2.5 rounded-xl border border-border bg-background/80 p-3 text-xs leading-relaxed text-foreground"
                >
                  {question.snippet}
                </div>
              )}

              {question.alteredStatement && (
                <div
                  dir={targetDir}
                  className="mt-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs font-semibold leading-relaxed text-foreground"
                >
                  {question.alteredStatement}
                </div>
              )}

              {/* Listen to target keyword button */}
              {question.keyword && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      playAudio(question.keyword!, {
                        lang: bundle.ttsLang,
                        rate: 0.9,
                        isVocab: true,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-primary hover:border-primary/50"
                  >
                    <Volume2 className="size-3.5" />
                    استمع للمصطلح
                  </button>
                  {question.hint && (
                    <button
                      type="button"
                      onClick={() => setShowHint((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-muted-foreground"
                    >
                      <HelpCircle className="size-3.5" />
                      {showHint ? "إخفاء التلميح" : "تلميح"}
                    </button>
                  )}
                </div>
              )}
              {showHint && question.hint && (
                <p className="mt-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  {question.hint}
                </p>
              )}

              {/* Question Interaction Body */}
              <div className="mt-4">
                {question.kind === "dictation" ? (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      dir={targetDir}
                      value={textInput}
                      disabled={Boolean(currentGraded)}
                      onChange={(e) => setTextInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !currentGraded) handleTextSubmit();
                      }}
                      placeholder="اكتب المصطلح بدقة..."
                      className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-bold text-foreground outline-none focus:border-primary disabled:opacity-70"
                    />
                    {!currentGraded && (
                      <Button
                        type="button"
                        onClick={handleTextSubmit}
                        disabled={!textInput.trim()}
                        className="h-10 w-full rounded-xl text-xs font-extrabold"
                      >
                        تحقق من الإملاء
                      </Button>
                    )}
                  </div>
                ) : question.kind === "match" && question.matchPairs ? (
                  <div className="grid grid-cols-2 gap-2">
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
                              "w-full rounded-xl border px-2.5 py-2 text-center text-xs font-bold transition",
                              pairedRight
                                ? isRightMatch
                                  ? "border-emerald-500/50 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                  : "border-destructive/50 bg-destructive/12 text-destructive"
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
                        const alreadyUsed = Object.values(matchPairsMap).includes(rightVal);
                        return (
                          <button
                            key={rightVal}
                            type="button"
                            disabled={alreadyUsed || !matchSelectedLeft || Boolean(currentGraded)}
                            onClick={() => handleSelectRightMatch(rightVal)}
                            className={cn(
                              "w-full rounded-xl border px-2.5 py-2 text-center text-[11px] font-bold transition",
                              alreadyUsed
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
                  <div className="space-y-2">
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
                            "flex w-full items-center justify-between gap-2.5 rounded-xl border px-3.5 py-3 text-start text-xs font-bold leading-snug transition active:scale-[0.99]",
                            currentGraded
                              ? isRight
                                ? "border-emerald-500 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200"
                                : isPicked
                                  ? "border-destructive bg-destructive/12 text-destructive"
                                  : "border-border bg-card/50 text-muted-foreground opacity-70"
                              : "border-border bg-card text-foreground hover:border-primary/50",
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

              {/* Instant Explanation */}
              {currentGraded && (
                <div
                  className={cn(
                    "mt-3.5 rounded-xl border p-3 text-xs leading-relaxed",
                    currentGraded.correct
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100"
                      : "border-destructive/40 bg-destructive/10 text-foreground",
                  )}
                >
                  <p className="flex items-center gap-1.5 font-extrabold">
                    {currentGraded.correct ? (
                      <>
                        <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                        <span>إجابة دقيقة!</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="size-4 text-destructive" />
                        <span>الإجابة الصحيحة: {question.answer}</span>
                      </>
                    )}
                  </p>
                  <p className="mt-1 opacity-90">{question.explanation}</p>
                </div>
              )}

              {/* Bottom Controls */}
              <div className="mt-4 flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="h-11 rounded-xl px-4 text-xs font-bold"
                  disabled={qIdx === 0}
                  onClick={() => setQIdx((p) => Math.max(0, p - 1))}
                >
                  السابق
                </Button>
                <Button
                  type="button"
                  className="h-11 flex-1 rounded-xl text-xs font-extrabold"
                  onClick={handleNextQuestion}
                >
                  {qIdx < segment.questions.length - 1 ? (
                    <>
                      <span>{currentGraded ? "السؤال التالي" : "تخطّي للتالي"}</span>
                      <ChevronLeft className="size-4" />
                    </>
                  ) : (
                    <span>إنهاء المقطع وعرض النتيجة</span>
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
