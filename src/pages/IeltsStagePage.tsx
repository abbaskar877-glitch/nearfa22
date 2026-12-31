import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  BookText,
  ChevronLeft,
  ChevronRight,
  Flame,
  Headphones,
  LoaderCircle,
  Lock,
  RotateCcw,
  Snail,
  Sparkles,
  Star,
  Target,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { IeltsQuestionView } from "../components/ielts/IeltsQuestionView";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { Button } from "../components/ui/button";
import { loadIeltsStage } from "../data/ielts/loader";
import {
  computeIeltsStars,
  estimateBandFromAccuracy,
  getIeltsLevelForStage,
  getSavedIeltsSession,
  IELTS_BAND_LEVELS,
  IELTS_TOTAL_STAGES,
  useIeltsProgress,
} from "../data/ielts/progress";
import {
  generateIeltsStageQuestions,
  getIeltsCorrectAnswerDisplay,
} from "../data/ielts/questionEngine";
import type { IeltsLessonQuestion, IeltsStage } from "../data/ielts/types";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { formatReadablePron } from "../lib/ipaToArabic";
import { emitNiEvent } from "../lib/niCompanion";
import { canUseExamPaths, usePrefs } from "../lib/prefs";
import { PRAISES, sfx } from "../lib/questions";
import { recordTodayStudiedBatch } from "../lib/reviewStore";
import { cn } from "../lib/utils";
import {
  getAudioEngineState,
  playAudio,
  stopAudio,
  useAudioEngine,
} from "../utils/audioEngine";

const IELTS_TIPS = [
  "في أسئلة الاستماع، استمع لمحاولات المتحدث تصحيح كلامه (Actually / Sorry, I mean) فغالباً ما تكشف الإجابة الحقيقية.",
  "أسئلة القراءة تضع دائماً فخ التعميم المطلق (always / exclusively) عكس التحفّظ الأكاديمي في النص.",
  "استبدال الكلمات البسيطة بمتلازمات Band 9 مثل mitigate و curb يرفع علامتك فوراً.",
  "في الجزء الثاني من المحادثة، خذ دقيقة للتخطيط واستعمل أدوات ربط طبيعية بدلاً من التعداد الآلي.",
];

export function IeltsStagePage() {
  const { stageNumber: param } = useParams();
  const { user, ready: authReady } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);
  const [prefs, , prefsReady] = usePrefs();
  const progressHook = useIeltsProgress(user?.id);
  const [retryKey, setRetryKey] = useState(0);

  const stageNum = useMemo(() => {
    const parsed = Number.parseInt(param || "1", 10);
    if (!Number.isFinite(parsed) || parsed < 1) return 1;
    return Math.min(IELTS_TOTAL_STAGES, parsed);
  }, [param]);

  const [stage, setStage] = useState<IeltsStage | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!authReady || !hasExamAccess) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    progressHook.markVisitedStage(stageNum);

    void loadIeltsStage(stageNum)
      .then((loaded) => {
        if (!cancelled) {
          setStage(loaded);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(true);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, hasExamAccess, stageNum, retryKey, progressHook.markVisitedStage]);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stageNum]);

  if (!authReady) return null;
  if (!hasExamAccess) return <Navigate to="/paths" replace />;

  if (!prefsReady || loading) {
    return <LoadingScreen stageNum={stageNum} />;
  }

  if (loadError || !stage) {
    return (
      <CenterFrame>
        <p className="text-sm font-semibold">تعذّر تحميل بيانات المرحلة {stageNum}.</p>
        <Button
          className="mt-4 rounded-2xl"
          onClick={() => setRetryKey((k) => k + 1)}
        >
          إعادة المحاولة
        </Button>
        <Button asChild variant="link" className="mt-2">
          <Link to="/ielts-mastery">رجوع للمسار</Link>
        </Button>
      </CenterFrame>
    );
  }

  return (
    <IeltsLessonSessionView
      key={`${stageNum}-${retryKey}`}
      stage={stage}
      uid={user?.id}
      sound={prefs.sound}
      haptics={prefs.haptics}
      onRetry={() => setRetryKey((k) => k + 1)}
      progressHook={progressHook}
    />
  );
}

function CenterFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      {children}
    </main>
  );
}

function LoadingScreen({ stageNum }: { stageNum: number }) {
  const [tip] = useState(
    () => IELTS_TIPS[Math.floor(Math.random() * IELTS_TIPS.length)],
  );
  const levelMeta = IELTS_BAND_LEVELS[getIeltsLevelForStage(stageNum)];

  return (
    <CenterFrame>
      <div className="node-current animate-pop grid size-20 place-items-center rounded-3xl">
        <span className="font-display text-3xl font-bold tabular-nums">{stageNum}</span>
      </div>
      <h1 className="mt-5 text-xl font-bold">نجهّز جلسة IELTS المكثفة…</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {levelMeta.code} · المرحلة {stageNum} من {IELTS_TOTAL_STAGES}
      </p>
      <LoaderCircle className="mt-6 size-5 animate-spin text-muted-foreground" />
      <p className="mt-8 max-w-xs text-xs leading-relaxed text-muted-foreground">
        {tip}
      </p>
    </CenterFrame>
  );
}

function IeltsLessonSessionView({
  stage,
  uid,
  sound,
  haptics,
  onRetry,
  progressHook,
}: {
  stage: IeltsStage;
  uid?: string | null;
  sound: boolean;
  haptics: boolean;
  onRetry: () => void;
  progressHook: ReturnType<typeof useIeltsProgress>;
}) {
  const navigate = useNavigate();
  const questions = useMemo(() => generateIeltsStageQuestions(stage), [stage]);

  const saved = useMemo(() => {
    const s = getSavedIeltsSession(stage.stageNumber, uid);
    return s && s.queue.every((idx) => idx < questions.length) ? s : null;
  }, [stage.stageNumber, uid, questions.length]);

  const [phase, setPhase] = useState<"start" | "learn" | "play" | "end">("start");
  const [wordIdx, setWordIdx] = useState(0);
  const [queue, setQueue] = useState<number[]>(
    () => saved?.queue ?? questions.map((_, idx) => idx),
  );
  const [pos, setPos] = useState(saved?.pos ?? 0);
  const [stats, setStats] = useState(() => ({
    correct: saved?.correct ?? 0,
    wrong: saved?.wrong ?? 0,
    xp: saved?.xp ?? 0,
    combo: saved?.combo ?? 0,
    best: saved?.best ?? 0,
  }));
  const [missed, setMissed] = useState<number[]>(() => saved?.missed ?? []);
  const [pendingAnswer, setPendingAnswer] = useState<{
    ok: boolean;
    picked: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    praise: string;
    dontKnow?: boolean;
  } | null>(null);
  const finishedRef = useRef(false);

  const currentQIdx = queue[pos];
  const currentQ = questions[currentQIdx];
  const isRetryItem = queue.slice(0, pos).includes(currentQIdx);
  const required = Math.ceil(questions.length * 0.6);

  // Auto-save checkpoint & partial star
  useEffect(() => {
    if (phase !== "play") return;
    progressHook.saveSession({
      stageNumber: stage.stageNumber,
      queue,
      pos,
      ...stats,
      missed,
    });
    const uniqueDone = new Set(queue.slice(0, pos)).size;
    if (questions.length > 0 && uniqueDone >= Math.ceil(questions.length * 0.5)) {
      progressHook.recordPartialStar(stage.stageNumber, 1);
    }
  }, [phase, pos, queue, stats, missed, stage.stageNumber, questions.length, progressHook]);

  // Keep long-form listening audio playing inside the same blockId, stop when switching blocks
  useEffect(() => {
    if (phase !== "play" || !currentQ) {
      stopAudio();
      return;
    }
    const engine = getAudioEngineState();
    if (!engine.activeKey && !engine.isPlaying) return;
    if (currentQ.kind === "listening_block_item") {
      const expectedKey = `ielts-block-${currentQ.blockId}`;
      if (
        engine.activeKey?.startsWith("ielts-block-") &&
        engine.activeKey !== expectedKey
      ) {
        stopAudio();
      }
    } else if (engine.activeKey?.startsWith("ielts-block-")) {
      stopAudio();
    }
  }, [phase, currentQ]);

  const firstTryCount = questions.length - missed.length;
  const accuracy = Math.round(
    (stats.correct / Math.max(1, stats.correct + stats.wrong)) * 100,
  );
  const passed = firstTryCount >= required;

  const mapQuestionModuleToErrorModule = (
    q: IeltsLessonQuestion,
  ): "listening" | "reading" | "vocab" | "writing" => {
    if (q.kind === "listening_block_item") return "listening";
    if (q.kind === "reading_block_item") return "reading";
    if (
      q.kind === "grammar_writing" ||
      q.kind === "build_sentence" ||
      q.kind === "writing_task_analysis" ||
      q.kind === "error_spotting"
    ) {
      return "writing";
    }
    return "vocab";
  };

  const getQuestionPromptForLog = (q: IeltsLessonQuestion): string => {
    if ("prompt" in q) return q.prompt;
    if (q.kind === "build_sentence") return q.arabicMeaning;
    if (q.kind === "speaking_prompt") return q.question;
    return q.sectionLabel;
  };

  const submitResult = (ok: boolean, opts?: { dontKnow?: boolean }) => {
    setFeedback({
      ok,
      praise: PRAISES[Math.floor(Math.random() * PRAISES.length)],
      ...(opts?.dontKnow ? { dontKnow: true } : {}),
    });

    if (!ok) {
      if (!isRetryItem) {
        setMissed((prev) =>
          prev.includes(currentQIdx) ? prev : [...prev, currentQIdx],
        );
      }
      if (currentQ) {
        progressHook.logErrors([
          {
            stageNumber: stage.stageNumber,
            stageTitle: stage.title,
            module: mapQuestionModuleToErrorModule(currentQ),
            questionPrompt: getQuestionPromptForLog(currentQ),
            userAnswer: opts?.dontKnow
              ? "لا أعلم"
              : pendingAnswer?.picked || "بدون إجابة",
            correctAnswer: getIeltsCorrectAnswerDisplay(currentQ),
            explanation:
              currentQ.kind === "listening_block_item"
                ? `${currentQ.trapAnalysis} (${currentQ.paraphraseNote})`
                : currentQ.explanation,
          },
        ]);
      }
    }

    setStats((prev) => {
      const nextCombo = ok ? prev.combo + 1 : 0;
      return {
        correct: prev.correct + (ok ? 1 : 0),
        wrong: prev.wrong + (ok ? 0 : 1),
        xp: prev.xp + (ok ? (isRetryItem ? 5 : 10) + (nextCombo >= 5 ? 5 : 0) : 0),
        combo: nextCombo,
        best: Math.max(prev.best, nextCombo),
      };
    });

    if (ok) {
      sfx.correct(sound, haptics);
      emitNiEvent("correct");
    } else {
      sfx.wrong(sound, haptics);
      emitNiEvent("wrong");
    }
  };

  const finishLesson = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    stopAudio();

    const stars = computeIeltsStars(
      stats.correct,
      stats.wrong,
      missed.length,
      questions.length,
    );
    const finalAccuracy = Math.round(
      (stats.correct / Math.max(1, stats.correct + stats.wrong)) * 100,
    );
    const vocabIds = stage.vocab.map((v) => v.id);

    progressHook.completeStage(stage.stageNumber, {
      stars,
      xpEarned: stats.xp + 40,
      accuracyPct: finalAccuracy,
      vocabIds,
    });

    const sourceLabelAr = `IELTS Band ${stage.targetBand} · مرحلة ${stage.stageNumber}`;
    const sourceUrl = `/ielts-mastery/${stage.stageNumber}`;
    recordTodayStudiedBatch(
      stage.vocab.slice(0, 24).map((w) => ({
        kind: "word" as const,
        target: w.term,
        meaningAr: w.arabic,
        pron: formatReadablePron(w.ipa, w.term, "en"),
        lang: "en",
        sourceType: "path" as const,
        sourceLabelAr,
        sourceUrl,
      })),
      "en",
    );

    progressHook.clearSession(stage.stageNumber);
    sfx.finish(sound);
    if (passed) emitNiEvent("stage_complete");
    setPhase("end");
  };

  const advance = () => {
    let nextQueue = queue;
    if (
      feedback &&
      !feedback.ok &&
      currentQ &&
      currentQ.kind !== "match_pairs" &&
      queue.filter((i) => i === currentQIdx).length < 3
    ) {
      nextQueue = queue.slice();
      nextQueue.splice(Math.min(pos + 4, nextQueue.length), 0, currentQIdx);
      setQueue(nextQueue);
    }
    setPendingAnswer(null);
    setFeedback(null);
    if (pos + 1 >= nextQueue.length) {
      finishLesson();
      return;
    }
    setPos(pos + 1);
  };

  const resetSession = (nextPhase: "learn" | "play") => {
    stopAudio();
    progressHook.clearSession(stage.stageNumber);
    setQueue(questions.map((_, idx) => idx));
    setPos(0);
    setStats({ correct: 0, wrong: 0, xp: 0, combo: 0, best: 0 });
    setMissed([]);
    setPendingAnswer(null);
    setFeedback(null);
    setWordIdx(0);
    setPhase(nextPhase);
  };

  if (phase === "start") {
    const hasResume = Boolean(saved && saved.pos > 0);
    return (
      <StartScreen
        stage={stage}
        total={questions.length}
        need={required}
        resumeAt={hasResume ? saved!.pos + 1 : 0}
        onStart={() => {
          if (hasResume) {
            setPhase("play");
          } else {
            setWordIdx(0);
            setPhase("learn");
          }
        }}
        onLearnWords={() => {
          setWordIdx(0);
          setPhase("learn");
        }}
        onSkipToQuiz={!hasResume ? () => setPhase("play") : undefined}
        onRestart={hasResume ? () => resetSession("learn") : undefined}
      />
    );
  }

  if (phase === "learn") {
    return (
      <LearnWordsView
        stage={stage}
        wordIdx={wordIdx}
        hasSavedQuiz={Boolean(saved && saved.pos > 0)}
        savedQuestionNumber={saved ? saved.pos + 1 : 1}
        onChangeIdx={setWordIdx}
        onStartQuiz={() => {
          stopAudio();
          setPhase("play");
        }}
      />
    );
  }

  if (phase === "end") {
    const stars = computeIeltsStars(
      stats.correct,
      stats.wrong,
      missed.length,
      questions.length,
    );
    const bandEstimate = estimateBandFromAccuracy(accuracy, stage.stageNumber);
    const nextStage =
      stage.stageNumber < IELTS_TOTAL_STAGES ? stage.stageNumber + 1 : null;

    return (
      <main
        dir="rtl"
        className="tablet-narrow-read glow mx-auto min-h-screen max-w-md px-5 pb-[max(3rem,env(safe-area-inset-bottom))] pt-10 text-center"
      >
        <div className="animate-pop text-7xl">
          {passed ? (stars === 3 ? "🏆" : "🎉") : "💪"}
        </div>
        <h1 className="mt-4 text-2xl font-bold">
          {passed ? "أتممت المرحلة بنجاح!" : "محاولة قوية! أعد التمرين"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          المرحلة {stage.stageNumber} · {stage.arabicTitle}
        </p>

        <div className="mx-auto mt-3 w-fit rounded-full bg-primary/15 px-4 py-1 text-sm font-extrabold text-primary">
          <span dir="ltr">Estimated Level: Band {bandEstimate}</span>
        </div>

        <div
          className={cn(
            "mx-auto mt-4 w-fit rounded-2xl px-4 py-2 text-sm font-semibold",
            passed ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive",
          )}
        >
          <span className="font-display tabular-nums">
            {firstTryCount}/{questions.length}
          </span>{" "}
          صحيحة من أول مرة · المطلوب{" "}
          <span className="font-display tabular-nums">{required}</span>
        </div>

        {passed && (
          <div className="mt-5 flex justify-center gap-2" aria-label={`${stars} نجوم`}>
            {[1, 2, 3].map((idx) => (
              <Star
                key={idx}
                style={{ animationDelay: `${idx * 150}ms` }}
                className={cn(
                  "size-10 animate-pop",
                  idx <= stars ? "fill-reward text-reward" : "text-muted",
                )}
              />
            ))}
          </div>
        )}

        <div className="mt-6 grid grid-cols-3 gap-3">
          <MetricBox
            icon={<Zap className="size-4" />}
            value={`+${stats.xp + 40}`}
            label="نقطة"
          />
          <MetricBox
            icon={<Target className="size-4" />}
            value={`${accuracy}%`}
            label="دقة"
          />
          <MetricBox
            icon={<Flame className="size-4" />}
            value={String(stats.best)}
            label="أطول سلسلة"
          />
        </div>

        <section className="mt-8 text-start">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <BookText className="size-4" /> أتقنت {stage.vocab.length} مفردة بمستوى{" "}
            <span dir="ltr">Band {stage.targetBand}</span>
          </h2>
          <ul className="surface max-h-72 divide-y divide-border overflow-y-auto rounded-2xl">
            {stage.vocab.map((w) => (
              <li key={w.id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p dir="ltr" className="text-left font-semibold">
                    {w.term}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {w.arabic} · <span>{formatReadablePron(w.ipa, w.term, "en")}</span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <MarkDifficultButton
                    size="sm"
                    item={{
                      kind: "word",
                      target: w.term,
                      meaningAr: w.arabic,
                      pron: formatReadablePron(w.ipa, w.term, "en"),
                      lang: "en",
                      sourceType: "path",
                      sourceLabelAr: `IELTS Band ${stage.targetBand} · مرحلة ${stage.stageNumber}`,
                      sourceUrl: `/ielts-mastery/${stage.stageNumber}`,
                    }}
                  />
                  <button
                    type="button"
                    aria-label={`استمع لـ ${w.term}`}
                    onClick={() => playAudio(w.term, { lang: "en-GB", rate: 0.92 })}
                    className="grid size-9 place-items-center rounded-full bg-secondary text-secondary-foreground"
                  >
                    <Volume2 className="size-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-8 grid gap-3">
          {!passed && (
            <Button
              className="h-14 rounded-2xl text-base font-semibold"
              onClick={onRetry}
            >
              <RotateCcw /> أعد المحاولة
            </Button>
          )}
          {nextStage !== null && (
            <Button
              className="h-14 rounded-2xl text-base font-semibold"
              onClick={() => navigate(`/ielts-mastery/${nextStage}`)}
            >
              المرحلة التالية ({nextStage}) <ChevronLeft />
            </Button>
          )}
          <Button asChild variant="secondary" className="h-12 rounded-2xl">
            <Link to="/ielts-mastery">رجوع لمسار IELTS</Link>
          </Button>
        </div>
      </main>
    );
  }

  if (!currentQ) return null;

  const uniqueAnswered = Math.min(
    questions.length,
    queue.slice(0, pos).filter((idx, i) => queue.indexOf(idx) === i).length,
  );

  return (
    <main
      dir="rtl"
      className="tablet-narrow-read mx-auto flex min-h-screen max-w-md flex-col px-5 pb-48 pt-5"
    >
      <header className="flex items-center gap-3">
        <Link
          to="/ielts-mastery"
          onClick={() => stopAudio()}
          aria-label="خروج — تقدّمك محفوظ"
          className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <X className="size-5" />
        </Link>
        <div
          className="h-3 flex-1 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={queue.length}
          aria-valuenow={pos}
        >
          <div
            className="h-full rounded-full bg-success transition-all duration-500"
            style={{ width: `${(pos / queue.length) * 100}%` }}
          />
        </div>
        <span
          className={cn(
            "flex items-center gap-1 text-sm font-bold tabular-nums",
            stats.combo >= 3 ? "text-reward" : "text-muted-foreground",
          )}
        >
          <Flame className="size-4" />
          {stats.combo}
        </span>
      </header>

      <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="truncate font-semibold text-primary">
          {currentQ.sectionLabel}
        </span>
        <span className="shrink-0 tabular-nums font-bold">
          {isRetryItem ? (
            <span className="inline-flex items-center gap-1 text-reward">
              <RotateCcw className="size-3" /> تصحيح غلطة
            </span>
          ) : (
            `س ${uniqueAnswered + 1} / ${questions.length}`
          )}
        </span>
      </div>

      <section
        className={cn("mt-5 flex-1", feedback && !feedback.ok && "animate-shake")}
        key={`${pos}-${currentQ.id}`}
      >
        <IeltsQuestionView
          q={currentQ}
          stageNumber={stage.stageNumber}
          targetBand={stage.targetBand}
          locked={!!feedback}
          seed={`ielts:${stage.stageNumber}:${pos}`}
          onReady={setPendingAnswer}
          onMatchDone={(mistakes) => submitResult(mistakes === 0)}
        />
      </section>

      <footer
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 border-t border-border px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 transition-colors",
          feedback
            ? feedback.ok
              ? "bg-success text-success-foreground"
              : feedback.dontKnow
                ? "bg-[#EFE3CC] text-[#3B2518]"
                : "bg-destructive text-destructive-foreground"
            : "bg-background",
        )}
      >
        <div className="mx-auto max-w-md">
          {feedback && (
            <div className="mb-3 animate-rise">
              <p className="text-lg font-bold">
                {feedback.ok
                  ? feedback.praise
                  : feedback.dontKnow
                    ? "لا بأس — هذه الإجابة الصحيحة:"
                    : "مو هيج، الجواب الصحيح:"}
              </p>

              {!feedback.ok && currentQ.kind !== "match_pairs" && (
                <p dir="auto" className="mt-1 break-words text-base font-semibold">
                  {getIeltsCorrectAnswerDisplay(currentQ)}
                </p>
              )}

              {currentQ.kind === "listening_block_item" ? (
                <p dir="auto" className="mt-1 break-words text-xs opacity-90">
                  {currentQ.trapAnalysis} · {currentQ.paraphraseNote}
                </p>
              ) : currentQ.kind === "reading_block_item" ? (
                <p dir="auto" className="mt-1 break-words text-xs opacity-90">
                  [الفقرة {currentQ.paragraphLabel}] {currentQ.explanation}
                </p>
              ) : (
                <p dir="auto" className="mt-1 break-words text-xs opacity-90">
                  {currentQ.explanation}
                </p>
              )}
            </div>
          )}

          {feedback ? (
            <Button
              onClick={advance}
              className="h-14 w-full rounded-2xl bg-background text-base font-bold text-foreground hover:bg-background/90"
            >
              متابعة
            </Button>
          ) : currentQ.kind === "match_pairs" ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              اختر مصطلحاً ثم معناه
            </p>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => submitResult(false, { dontKnow: true })}
                className="h-14 shrink-0 rounded-2xl px-4 text-sm font-bold whitespace-nowrap"
              >
                لا أعلم
              </Button>
              <Button
                disabled={!pendingAnswer}
                onClick={() => pendingAnswer && submitResult(pendingAnswer.ok)}
                className="h-14 flex-1 rounded-2xl text-base font-bold"
              >
                تحقّق
              </Button>
            </div>
          )}
        </div>
      </footer>
    </main>
  );
}

function LearnWordsView({
  stage,
  wordIdx,
  hasSavedQuiz,
  savedQuestionNumber,
  onChangeIdx,
  onStartQuiz,
}: {
  stage: IeltsStage;
  wordIdx: number;
  hasSavedQuiz: boolean;
  savedQuestionNumber: number;
  onChangeIdx: (idx: number) => void;
  onStartQuiz: () => void;
}) {
  const words = stage.vocab;
  const safeIdx = Math.min(Math.max(0, wordIdx), Math.max(0, words.length - 1));
  const word = words[safeIdx];
  const audio = useAudioEngine();
  const autoPlayedWordRef = useRef<string>("");

  useEffect(() => {
    if (!word?.term) return undefined;
    const playKey = `${word.id}:${safeIdx}`;
    if (autoPlayedWordRef.current === playKey) return undefined;
    autoPlayedWordRef.current = playKey;
    const t = window.setTimeout(() => {
      playAudio(word.term, {
        lang: "en-GB",
        rate: 0.92,
        exactRate: true,
        isVocab: true,
        key: `ielts-teach-${word.id}-${Date.now()}`,
      });
    }, 180);
    return () => window.clearTimeout(t);
  }, [safeIdx, word?.id, word?.term]);

  useEffect(() => {
    return () => stopAudio();
  }, []);

  if (!word) {
    return (
      <CenterFrame>
        <Button onClick={onStartQuiz} className="rounded-2xl">
          ابدأ الأسئلة
        </Button>
      </CenterFrame>
    );
  }

  const isLast = safeIdx >= words.length - 1;
  const pct = Math.round(((safeIdx + 1) / words.length) * 100);

  return (
    <main
      dir="rtl"
      className="tablet-narrow-read glow mx-auto flex min-h-screen max-w-md flex-col px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-5"
    >
      <header className="flex items-center gap-3">
        <Link
          to="/ielts-mastery"
          onClick={() => stopAudio()}
          aria-label="رجوع للمسار"
          className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <X className="size-5" />
        </Link>
        <div
          className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={words.length}
          aria-valuenow={safeIdx + 1}
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <button
          type="button"
          onClick={onStartQuiz}
          className="min-h-9 shrink-0 rounded-xl bg-secondary px-3 py-1.5 text-xs font-bold text-secondary-foreground transition active:scale-95"
        >
          {hasSavedQuiz ? `تخطي (س ${savedQuestionNumber})` : "تخطي الشرح"}
        </button>
      </header>

      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>
          المرحلة {stage.stageNumber} · {stage.arabicTitle}
        </span>
        <span className="font-display font-bold tabular-nums">
          مصطلح {safeIdx + 1} من {words.length}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-center py-4">
        <article
          key={word.id + safeIdx}
          className="surface animate-rise space-y-4 rounded-3xl p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1" dir="ltr">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  {word.term}
                </h1>
                <span className="rounded-lg bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                  {word.partOfSpeech}
                </span>
              </div>
              <p className="mt-1 text-sm font-bold text-primary/85" dir="rtl">
                اللفظ: {formatReadablePron(word.ipa, word.term, "en")}
              </p>
            </div>

            <MarkDifficultButton
              size="sm"
              item={{
                kind: "word",
                target: word.term,
                meaningAr: word.arabic,
                pron: formatReadablePron(word.ipa, word.term, "en"),
                lang: "en",
                sourceType: "path",
                sourceLabelAr: `IELTS Band ${stage.targetBand} · مرحلة ${stage.stageNumber}`,
                sourceUrl: `/ielts-mastery/${stage.stageNumber}`,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border/70 py-3">
            <p className="text-xl font-bold text-primary">{word.arabic}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  playAudio(word.term, {
                    lang: "en-GB",
                    rate: 0.92,
                    exactRate: true,
                    isVocab: true,
                    key: `ielts-teach-${word.id}-${Date.now()}`,
                  })
                }
                className={cn(
                  "flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground transition active:scale-95",
                  audio.isPlaying && audio.activeKey?.startsWith(`ielts-teach-${word.id}`) && "ring-2 ring-primary/40",
                )}
              >
                <Volume2 className="size-4" />
                <span>نطق بريطاني</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  playAudio(word.term, {
                    lang: "en-GB",
                    rate: 0.75,
                    exactRate: true,
                    isVocab: true,
                    key: `ielts-teach-slow-${word.id}-${Date.now()}`,
                  })
                }
                aria-label="نطق بطيء"
                className="flex h-10 items-center gap-1 rounded-xl bg-secondary px-3 text-xs font-semibold text-secondary-foreground transition active:scale-95"
              >
                <Snail className="size-3.5" />
                <span>بطيء</span>
              </button>
            </div>
          </div>

          {/* Basic -> Band 9 Upgrade */}
          <div
            dir="ltr"
            className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-muted/60 px-3 py-2 text-xs"
          >
            <span className="text-muted-foreground line-through">
              {word.basicWord}
            </span>
            <ArrowRight className="size-3.5 text-primary" />
            <span className="font-extrabold text-primary">
              {word.band9Upgrade}
            </span>
            <span className="ml-auto font-semibold text-foreground/80">
              {word.collocation}
            </span>
          </div>

          {/* Context Sentence */}
          <div
            dir="ltr"
            className="flex items-center justify-between gap-3 rounded-2xl bg-muted/40 px-3.5 py-2.5"
          >
            <p className="min-w-0 flex-1 text-left text-sm font-semibold leading-snug text-foreground">
              “{word.contextSentence}”
            </p>
            <button
              type="button"
              onClick={() =>
                playAudio(word.contextSentence, {
                  lang: "en-GB",
                  rate: 0.9,
                  key: `ielts-ctx-${word.id}`,
                })
              }
              aria-label="استمع للمثال"
              className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-primary transition hover:bg-muted active:scale-95"
            >
              <Volume2 className="size-4" />
            </button>
          </div>

          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground" dir="ltr">
            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <span>{word.examTip}</span>
          </p>
        </article>
      </div>

      <div className="flex items-center gap-2.5 pt-2">
        {safeIdx > 0 && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => onChangeIdx(safeIdx - 1)}
            className="h-14 rounded-2xl px-4 text-sm font-bold"
          >
            <ChevronRight className="size-4" />
            السابق
          </Button>
        )}
        <Button
          type="button"
          onClick={() => (isLast ? onStartQuiz() : onChangeIdx(safeIdx + 1))}
          className="h-14 flex-1 rounded-2xl text-base font-bold"
        >
          {isLast
            ? hasSavedQuiz
              ? `كمّل الأسئلة (س ${savedQuestionNumber})`
              : "يلا نبدأ الـ 100 سؤال!"
            : "التالي"}
          <ChevronLeft className="size-4" />
        </Button>
      </div>
    </main>
  );
}

function StartScreen({
  stage,
  total,
  need,
  resumeAt,
  onStart,
  onLearnWords,
  onSkipToQuiz,
  onRestart,
}: {
  stage: IeltsStage;
  total: number;
  need: number;
  resumeAt: number;
  onStart: () => void;
  onLearnWords: () => void;
  onSkipToQuiz?: () => void;
  onRestart?: () => void;
}) {
  return (
    <main
      dir="rtl"
      className="tablet-narrow-read glow mx-auto flex min-h-screen max-w-md flex-col px-5 pb-[max(2.25rem,env(safe-area-inset-bottom))] pt-6"
    >
      <Link
        to="/ielts-mastery"
        aria-label="رجوع"
        className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted"
      >
        <X className="size-5" />
      </Link>

      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="node-current animate-pop grid size-20 place-items-center rounded-3xl">
          <span className="font-display text-3xl font-bold tabular-nums">
            {stage.stageNumber}
          </span>
        </div>

        <p className="mt-5 text-xs text-muted-foreground">
          <span dir="ltr" className="font-display font-bold">
            Band {stage.targetBand}
          </span>{" "}
          · {stage.stageNumber} من {IELTS_TOTAL_STAGES} مرحلة
        </p>
        <h1 className="mt-1 text-2xl font-bold">{stage.arabicTitle}</h1>
        <p dir="ltr" className="mt-1 text-xs font-semibold text-muted-foreground">
          {stage.title}
        </p>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
          {stage.domainArabic}: 24 مصطلحاً أكاديمياً بمستوى {stage.targetBand}، مقطعان صوتيان (1–2 دقيقة)، قراءة تحليلية، ومحادثة حتى Band 9.0.
        </p>

        <p className="mt-3 max-w-xs rounded-2xl border border-border px-4 py-2 text-xs leading-relaxed">
          <Lock className="ml-1 inline size-3.5 align-[-2px]" />
          جاوب صح على <b className="font-display">{need}</b> من{" "}
          <b className="font-display">{total}</b> سؤال من أول مرة لإتمام المرحلة بنجاح
        </p>

        <div className="mt-6 grid w-full grid-cols-3 gap-3">
          <MetricBox
            icon={<BookOpen className="size-4" />}
            value={String(stage.vocab.length)}
            label="مصطلح متقدّم"
          />
          <MetricBox
            icon={<Headphones className="size-4" />}
            value="2"
            label="صوتيات (1–2 د)"
          />
          <MetricBox
            icon={<Target className="size-4" />}
            value={String(total)}
            label="سؤال مكثف"
          />
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-1.5">
          {stage.vocab.slice(0, 6).map((w) => (
            <span
              key={w.id}
              dir="ltr"
              className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"
            >
              {w.term}
            </span>
          ))}
          <span className="rounded-full px-2 py-1 text-xs text-muted-foreground">…</span>
        </div>
      </div>

      <div className="grid gap-2">
        <Button onClick={onStart} className="h-14 rounded-2xl text-base font-bold">
          {resumeAt
            ? `كمّل من السؤال ${resumeAt} من ${total}`
            : `تعلّم المفردات (${stage.vocab.length}) وابدأ`}
        </Button>
        {resumeAt > 0 && (
          <Button
            variant="secondary"
            onClick={onLearnWords}
            className="h-12 rounded-2xl text-sm font-bold"
          >
            استعرض المفردات ({stage.vocab.length}) وشرحها
          </Button>
        )}
        {onSkipToQuiz && (
          <Button
            variant="secondary"
            onClick={onSkipToQuiz}
            className="h-12 rounded-2xl text-sm font-bold"
          >
            تخطي الشرح ← ابدأ الـ {total} سؤالاً مباشرة
          </Button>
        )}
        {onRestart && (
          <Button variant="ghost" onClick={onRestart} className="h-11 rounded-2xl">
            <RotateCcw className="size-4" /> ابدأ من جديد
          </Button>
        )}
      </div>
    </main>
  );
}

function MetricBox({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  return (
    <div className="surface rounded-2xl p-3 text-center">
      <div className="flex justify-center text-muted-foreground">{icon}</div>
      <div className="mt-1.5 font-display text-xl font-bold tabular-nums">{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}
