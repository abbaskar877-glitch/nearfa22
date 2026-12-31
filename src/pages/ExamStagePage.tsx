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
import { ExamQuestionView, getExamTargetDir } from "../components/exams/ExamQuestionView";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { Button } from "../components/ui/button";
import { getExamById, getExamTierForStage } from "../data/exams/catalog";
import { generateExamStageQuestions, getExamCorrectDisplay } from "../data/exams/engine";
import { loadExamStage } from "../data/exams/loader";
import {
  computeExamStars,
  estimateExamScoreLabel,
  getSavedExamSession,
  useExamProgress,
} from "../data/exams/progress";
import type { ExamCertSpec, ExamLessonQuestion, ExamStageBundle } from "../data/exams/types";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { emitNiEvent } from "../lib/niCompanion";
import { canUseExamPaths, usePrefs } from "../lib/prefs";
import { PRAISES, sfx } from "../lib/questions";
import { recordTodayStudiedBatch } from "../lib/reviewStore";
import { formatReadablePron } from "../lib/ipaToArabic";
import { cn } from "../lib/utils";
import {
  getAudioEngineState,
  playAudio,
  stopAudio,
} from "../utils/audioEngine";

export function ExamStagePage() {
  const { examId = "", stageNumber: param } = useParams();
  const cert = getExamById(examId);

  if (!cert) {
    return <Navigate to="/exams" replace />;
  }
  if (cert.redirectRoute) {
    return <Navigate to={`${cert.redirectRoute}/${param || "1"}`} replace />;
  }

  return <ExamStageLoader cert={cert} stageParam={param} />;
}

function ExamStageLoader({ cert, stageParam }: { cert: ExamCertSpec; stageParam?: string }) {
  const { user, ready: authReady } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);
  const [prefs, , prefsReady] = usePrefs();
  const progressHook = useExamProgress(cert.id, user?.id);
  const [retryKey, setRetryKey] = useState(0);

  const stageNum = useMemo(() => {
    const parsed = Number.parseInt(stageParam || "1", 10);
    if (!Number.isFinite(parsed) || parsed < 1) return 1;
    return Math.min(cert.totalStages, parsed);
  }, [stageParam, cert.totalStages]);

  const [bundle, setBundle] = useState<ExamStageBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!authReady || !hasExamAccess) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    progressHook.markVisitedStage(stageNum);

    void loadExamStage(cert.id, stageNum)
      .then((loaded) => {
        if (!cancelled) {
          setBundle(loaded);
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
  }, [authReady, hasExamAccess, cert.id, stageNum, retryKey, progressHook.markVisitedStage]);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [cert.id, stageNum]);

  if (!authReady) return null;
  if (!hasExamAccess) return <Navigate to="/paths" replace />;

  if (!prefsReady || loading) {
    return <LoadingScreen cert={cert} stageNum={stageNum} />;
  }

  if (loadError || !bundle) {
    return (
      <CenterFrame>
        <p className="text-sm font-semibold">تعذّر تحميل بيانات المرحلة {stageNum}.</p>
        <Button className="mt-4 rounded-2xl" onClick={() => setRetryKey((k) => k + 1)}>
          إعادة المحاولة
        </Button>
        <Button asChild variant="link" className="mt-2">
          <Link to={`/exam-mastery/${cert.id}`}>رجوع للمسار</Link>
        </Button>
      </CenterFrame>
    );
  }

  return (
    <ExamSessionView
      key={`${cert.id}-${stageNum}-${retryKey}`}
      bundle={bundle}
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

function LoadingScreen({ cert, stageNum }: { cert: ExamCertSpec; stageNum: number }) {
  const tier = getExamTierForStage(cert, stageNum);
  return (
    <CenterFrame>
      <div className="node-current animate-pop grid size-20 place-items-center rounded-3xl">
        <span className="font-display text-3xl font-bold tabular-nums">{stageNum}</span>
      </div>
      <h1 className="mt-5 text-xl font-bold">
        نجهّز جلسة <span dir="ltr">{cert.shortName}</span>…
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {tier.code} · المرحلة {stageNum} من {cert.totalStages}
      </p>
      <LoaderCircle className="mt-6 size-5 animate-spin text-muted-foreground" />
    </CenterFrame>
  );
}

function ExamSessionView({
  bundle,
  uid,
  sound,
  haptics,
  onRetry,
  progressHook,
}: {
  bundle: ExamStageBundle;
  uid?: string | null;
  sound: boolean;
  haptics: boolean;
  onRetry: () => void;
  progressHook: ReturnType<typeof useExamProgress>;
}) {
  const { cert, stageNumber } = bundle;
  const navigate = useNavigate();
  const questions = useMemo(() => generateExamStageQuestions(bundle), [bundle]);
  const targetDir = getExamTargetDir(cert.lang);

  const saved = useMemo(() => {
    const s = getSavedExamSession(cert.id, stageNumber, uid);
    return s && s.queue.every((idx) => idx < questions.length) ? s : null;
  }, [cert.id, stageNumber, uid, questions.length]);

  const [phase, setPhase] = useState<"start" | "learn" | "play" | "end">("start");
  const [wordIdx, setWordIdx] = useState(0);
  const [queue, setQueue] = useState<number[]>(() => saved?.queue ?? questions.map((_, i) => i));
  const [pos, setPos] = useState(saved?.pos ?? 0);
  const [stats, setStats] = useState(() => ({
    correct: saved?.correct ?? 0,
    wrong: saved?.wrong ?? 0,
    xp: saved?.xp ?? 0,
    combo: saved?.combo ?? 0,
    best: saved?.best ?? 0,
  }));
  const [missed, setMissed] = useState<number[]>(() => saved?.missed ?? []);
  const [pendingAnswer, setPendingAnswer] = useState<{ ok: boolean; picked: string } | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; praise: string; dontKnow?: boolean } | null>(null);
  const finishedRef = useRef(false);

  const currentQIdx = queue[pos];
  const currentQ = questions[currentQIdx];
  const isRetryItem = queue.slice(0, pos).includes(currentQIdx);
  const required = Math.ceil(questions.length * 0.6);

  useEffect(() => {
    if (phase !== "play") return;
    progressHook.saveSession({
      examId: cert.id,
      stageNumber,
      queue,
      pos,
      ...stats,
      missed,
    });
    const uniqueDone = new Set(queue.slice(0, pos)).size;
    if (questions.length > 0 && uniqueDone >= Math.ceil(questions.length * 0.5)) {
      progressHook.recordPartialStar(stageNumber, 1);
    }
  }, [phase, pos, queue, stats, missed, cert.id, stageNumber, questions.length, progressHook]);

  useEffect(() => {
    if (phase !== "play" || !currentQ) {
      stopAudio();
      return;
    }
    const engine = getAudioEngineState();
    if (!engine.activeKey && !engine.isPlaying) return;
    if (currentQ.kind === "listening_block_item") {
      const expectedKey = `exam-block-${currentQ.blockId}`;
      if (engine.activeKey?.startsWith("exam-block-") && engine.activeKey !== expectedKey) {
        stopAudio();
      }
    } else if (engine.activeKey?.startsWith("exam-block-")) {
      stopAudio();
    }
  }, [phase, currentQ]);

  const learnWord = phase === "learn" ? bundle.vocab[wordIdx] : undefined;
  useEffect(() => {
    if (phase !== "learn" || !learnWord?.term) return undefined;
    const t = window.setTimeout(() => {
      playAudio(learnWord.term, {
        lang: cert.ttsLang,
        rate: 0.92,
        exactRate: true,
        isVocab: true,
        key: `exam-learn-auto-${cert.id}-${learnWord.id}-${Date.now()}`,
      });
    }, 180);
    return () => window.clearTimeout(t);
  }, [phase, learnWord?.id, learnWord?.term, cert.id, cert.ttsLang]);

  const firstTryCount = questions.length - missed.length;
  const accuracy = Math.round((stats.correct / Math.max(1, stats.correct + stats.wrong)) * 100);
  const passed = firstTryCount >= required;

  const mapModule = (
    q: ExamLessonQuestion,
  ): "listening" | "reading" | "vocab" | "grammar" | "writing" => {
    if (q.kind === "listening_block_item") return "listening";
    if (q.kind === "reading_block_item") return "reading";
    if (q.kind === "writing_studio_check") return "writing";
    if (q.kind === "grammar_trap" || q.kind === "build_sentence") return "grammar";
    return "vocab";
  };

  const getPromptForLog = (q: ExamLessonQuestion): string => {
    if ("prompt" in q) return q.prompt;
    if (q.kind === "build_sentence") return q.arabicMeaning;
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
        setMissed((prev) => (prev.includes(currentQIdx) ? prev : [...prev, currentQIdx]));
      }
      if (currentQ) {
        progressHook.logErrors([
          {
            stageNumber,
            module: mapModule(currentQ),
            prompt: getPromptForLog(currentQ),
            userAnswer: opts?.dontKnow ? "لا أعلم" : pendingAnswer?.picked || "بدون إجابة",
            correctAnswer: getExamCorrectDisplay(currentQ),
            explanation: currentQ.explanation,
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

    const stars = computeExamStars(stats.correct, stats.wrong, missed.length, questions.length);
    const finalAccuracy = Math.round((stats.correct / Math.max(1, stats.correct + stats.wrong)) * 100);
    const vocabIds = bundle.vocab.map((v) => v.id);

    progressHook.completeStage(stageNumber, {
      stars,
      xpEarned: stats.xp + 40,
      accuracyPct: finalAccuracy,
      vocabIds,
    });

    recordTodayStudiedBatch(
      bundle.vocab.slice(0, 16).map((w) => ({
        kind: "word" as const,
        target: w.term,
        meaningAr: w.arabic,
        pron: formatReadablePron(w.reading, w.term, cert.lang),
        lang: cert.lang,
        sourceType: "path" as const,
        sourceLabelAr: `${cert.shortName} · مرحلة ${stageNumber}`,
        sourceUrl: `/exam-mastery/${cert.id}/${stageNumber}`,
      })),
      cert.lang,
    );

    progressHook.clearSession(stageNumber);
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
    progressHook.clearSession(stageNumber);
    setQueue(questions.map((_, idx) => idx));
    setPos(0);
    setStats({ correct: 0, wrong: 0, xp: 0, combo: 0, best: 0 });
    setMissed([]);
    setPendingAnswer(null);
    setFeedback(null);
    setWordIdx(0);
    finishedRef.current = false;
    setPhase(nextPhase);
  };

  if (phase === "start") {
    return (
      <main dir="rtl" className="mx-auto flex min-h-screen max-w-md flex-col justify-between px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4">
        <div className="flex items-center justify-between">
          <Link
            to={`/exam-mastery/${cert.id}`}
            aria-label="رجوع للمسار"
            className="grid size-10 place-items-center rounded-full bg-secondary text-secondary-foreground"
          >
            <X className="size-5" />
          </Link>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-bold text-foreground">
            <span dir="ltr" className="font-display">{cert.shortName}</span> · {bundle.tier.code}
          </span>
        </div>

        <div className="my-auto py-6 text-center">
          <div className="node-current animate-pop mx-auto grid size-20 place-items-center rounded-3xl">
            <span className="font-display text-3xl font-black tabular-nums">{stageNumber}</span>
          </div>
          <p className="mt-4 text-xs font-bold text-primary">{bundle.domainArabic}</p>
          <h1 className="mt-1 text-2xl font-black text-foreground" dir="ltr">
            {bundle.domainTitle}
          </h1>

          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            <div className="surface rounded-2xl p-3">
              <BookText className="mx-auto size-4 text-primary" />
              <p className="mt-1 font-display text-sm font-black tabular-nums">{bundle.vocab.length}</p>
              <p className="text-[10.5px] text-muted-foreground">مفردة أساسية</p>
            </div>
            <div className="surface rounded-2xl p-3">
              <Headphones className="mx-auto size-4 text-amber-500" />
              <p className="mt-1 font-display text-sm font-black tabular-nums">2 مقاطع</p>
              <p className="text-[10.5px] text-muted-foreground">استماع + قراءة</p>
            </div>
            <div className="surface rounded-2xl p-3">
              <Target className="mx-auto size-4 text-emerald-500" />
              <p className="mt-1 font-display text-sm font-black tabular-nums">{questions.length}</p>
              <p className="text-[10.5px] text-muted-foreground">سؤال متكامل</p>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {saved ? (
            <>
              <Button size="lg" className="w-full rounded-2xl text-base font-extrabold" onClick={() => setPhase("play")}>
                أكمل من السؤال {saved.pos + 1} من {saved.queue.length}
              </Button>
              <Button variant="outline" size="lg" className="w-full rounded-2xl font-bold" onClick={() => resetSession("learn")}>
                ابدأ من جديد باستعراض المفردات
              </Button>
            </>
          ) : (
            <>
              <Button
                size="lg"
                className="w-full rounded-2xl text-base font-extrabold"
                onClick={() => {
                  setWordIdx(0);
                  setPhase("learn");
                }}
              >
                <BookOpen className="me-1.5 size-4" />
                <span>تعلّم المفردات والنطق أولاً ({bundle.vocab.length})</span>
              </Button>
              <Button variant="outline" size="lg" className="w-full rounded-2xl font-bold" onClick={() => resetSession("play")}>
                ابدأ الأسئلة ({questions.length} سؤال) مباشرة
              </Button>
            </>
          )}
        </div>
      </main>
    );
  }

  if (phase === "learn") {
    const word = bundle.vocab[wordIdx];
    const isLast = wordIdx + 1 >= bundle.vocab.length;
    return (
      <main dir="rtl" className="mx-auto flex min-h-screen max-w-md flex-col justify-between px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              stopAudio();
              setPhase("start");
            }}
            aria-label="رجوع"
            className="grid size-10 place-items-center rounded-full bg-secondary"
          >
            <ChevronRight className="size-5" />
          </button>
          <span className="font-display text-xs font-extrabold text-muted-foreground tabular-nums">
            {wordIdx + 1} / {bundle.vocab.length}
          </span>
          <MarkDifficultButton
            size="sm"
            item={{
              id: `${cert.id}-${word.id}`,
              kind: "word",
              target: word.term,
              meaningAr: word.arabic,
              pron: formatReadablePron(word.reading, word.term, cert.lang),
              lang: cert.lang,
              sourceType: "path",
              sourceLabelAr: `${cert.shortName} · مرحلة ${stageNumber}`,
              sourceUrl: `/exam-mastery/${cert.id}/${stageNumber}`,
            }}
          />
        </div>

        <div className="surface my-auto rounded-3xl p-6 text-center">
          <p dir="ltr" className="text-[11px] font-extrabold text-primary">
            {word.toneOrTag || bundle.tier.code}
          </p>
          <h2 dir={targetDir} className="mt-2 text-3xl font-black text-foreground">
            {word.term}
          </h2>
          {(() => {
            const cleanPron = formatReadablePron(word.reading, word.term, cert.lang);
            return cleanPron ? (
              <p dir="auto" className="mt-1.5 text-sm font-bold text-primary">
                اللفظ: {cleanPron}
              </p>
            ) : null;
          })()}

          <div className="mt-4 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                playAudio(word.term, {
                  lang: cert.ttsLang,
                  rate: 0.94,
                  exactRate: true,
                  isVocab: true,
                  key: `learn-norm-${word.id}-${Date.now()}`,
                })
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground"
            >
              <Volume2 className="size-4" />
              <span>نطق طبيعي</span>
            </button>
            <button
              type="button"
              onClick={() =>
                playAudio(word.term, {
                  lang: cert.ttsLang,
                  rate: 0.65,
                  exactRate: true,
                  isVocab: true,
                  key: `learn-slow-${word.id}-${Date.now()}`,
                })
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-bold"
            >
              <Snail className="size-4" />
              <span>بطيء</span>
            </button>
          </div>

          <div className="my-5 border-t border-border/70 pt-4">
            <p className="text-xl font-black text-foreground">{word.arabic}</p>
            {word.collocation && word.collocation !== word.term && (
              <p dir={targetDir} className="mt-2 text-xs font-bold text-primary">
                {word.collocation}
              </p>
            )}
          </div>

          {word.contextSentence !== word.term && (
            <div className="rounded-2xl bg-muted/50 p-3 text-start">
              <div className="flex items-start justify-between gap-2">
                <p dir={targetDir} className="text-xs font-semibold leading-relaxed text-foreground">
                  {word.contextSentence}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    playAudio(word.contextSentence, {
                      lang: cert.ttsLang,
                      rate: 0.92,
                      key: `learn-sent-${word.id}`,
                    })
                  }
                  aria-label="استمع للجملة"
                  className="grid size-7 shrink-0 place-items-center rounded-full bg-card text-primary"
                >
                  <Volume2 className="size-3.5" />
                </button>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">{word.contextArabic}</p>
            </div>
          )}

          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">{word.examTip}</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="lg"
            disabled={wordIdx === 0}
            onClick={() => setWordIdx((i) => Math.max(0, i - 1))}
            className="rounded-2xl"
          >
            <ChevronRight className="size-4" />
          </Button>
          <Button
            size="lg"
            className="flex-1 rounded-2xl text-base font-extrabold"
            onClick={() => {
              stopAudio();
              if (isLast) {
                resetSession("play");
              } else {
                setWordIdx((i) => i + 1);
              }
            }}
          >
            {isLast ? `ابدأ التدريب (${questions.length} سؤال)` : "المفردة التالية"}
            <ChevronLeft className="ms-1 size-4" />
          </Button>
        </div>
      </main>
    );
  }

  if (phase === "end") {
    const earnedStars = computeExamStars(stats.correct, stats.wrong, missed.length, questions.length);
    const est = estimateExamScoreLabel(cert, accuracy, stageNumber);
    const nextStageNum = Math.min(cert.totalStages, stageNumber + 1);

    return (
      <main dir="rtl" className="mx-auto flex min-h-screen max-w-md flex-col justify-between px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6 text-center">
        <div className="my-auto space-y-5">
          <div className="mx-auto flex items-center justify-center gap-2">
            {[1, 2, 3].map((i) => (
              <Star
                key={i}
                className={cn(
                  "size-10 transition-transform",
                  i <= earnedStars ? "fill-amber-400 text-amber-400 animate-pop" : "text-muted-foreground/30",
                )}
              />
            ))}
          </div>

          <div>
            <p className="text-xs font-extrabold text-primary">
              <span dir="ltr">{cert.shortName}</span> · المرحلة {stageNumber} مكتملة!
            </p>
            <h1 className="mt-1 text-2xl font-black text-foreground">
              أداء {accuracy >= 85 ? "استثنائي" : "ممتاز"}!
            </h1>
            <p dir="ltr" className="mt-2 font-display text-2xl font-black text-primary">
              {est.scoreLabel}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="surface rounded-2xl p-3.5">
              <p className="text-[11px] text-muted-foreground">الدقة</p>
              <p className="mt-1 font-display text-xl font-black text-foreground tabular-nums">{accuracy}%</p>
            </div>
            <div className="surface rounded-2xl p-3.5">
              <p className="text-[11px] text-muted-foreground">نقاط الخبرة</p>
              <p className="mt-1 font-display text-xl font-black text-primary tabular-nums">+{stats.xp + 40}</p>
            </div>
            <div className="surface rounded-2xl p-3.5">
              <p className="text-[11px] text-muted-foreground">أفضل تتابع</p>
              <p className="mt-1 font-display text-xl font-black text-amber-500 tabular-nums">{stats.best}</p>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {stageNumber < cert.totalStages && (
            <Button
              size="lg"
              className="w-full rounded-2xl text-base font-extrabold"
              onClick={() => navigate(`/exam-mastery/${cert.id}/${nextStageNum}`)}
            >
              <span>انتقل للمرحلة {nextStageNum}</span>
              <ArrowRight className="ms-1 size-4 rotate-180" />
            </Button>
          )}
          <Button
            variant="outline"
            size="lg"
            className="w-full rounded-2xl font-bold"
            onClick={() => resetSession("play")}
          >
            <RotateCcw className="me-1.5 size-4" />
            <span>إعادة المرحلة</span>
          </Button>
          <Button asChild variant="ghost" className="w-full rounded-2xl">
            <Link to={`/exam-mastery/${cert.id}`}>عودة لخريطة {cert.shortName}</Link>
          </Button>
        </div>
      </main>
    );
  }

  // Active Play Phase
  const pct = Math.min(100, Math.round(((pos + 1) / Math.max(1, queue.length)) * 100));

  return (
    <main dir="rtl" className="mx-auto flex min-h-screen max-w-md flex-col pb-48">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 px-4 py-2.5 backdrop-blur">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="خروج"
            onClick={() => {
              stopAudio();
              navigate(`/exam-mastery/${cert.id}`);
            }}
            className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary"
          >
            <X className="size-4" />
          </button>

          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          <span className="font-display text-xs font-extrabold text-muted-foreground tabular-nums">
            {pos + 1}/{queue.length}
          </span>

          {stats.combo >= 3 && (
            <span className="inline-flex items-center gap-0.5 text-xs font-black text-amber-500 tabular-nums">
              <Flame className="size-3.5 fill-amber-500" />
              {stats.combo}
            </span>
          )}
        </div>
      </header>

      <div className="flex-1 px-4 pt-4">
        {currentQ && (
          <ExamQuestionView
            key={`${currentQ.id}-${pos}`}
            cert={cert}
            q={currentQ}
            stageNumber={stageNumber}
            locked={Boolean(feedback)}
            seed={`${cert.id}-${stageNumber}-${pos}`}
            onReady={setPendingAnswer}
            onMatchDone={(mistakes) => {
              submitResult(mistakes <= 2);
            }}
          />
        )}
      </div>

      {/* Bottom Submit / Feedback Tray */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 border-t px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 backdrop-blur-md transition-colors",
          feedback
            ? feedback.ok
              ? "border-success/40 bg-emerald-50/95 dark:bg-emerald-950/90"
              : "border-destructive/40 bg-rose-50/95 dark:bg-rose-950/90"
            : "border-border bg-background/95",
        )}
      >
        <div className="mx-auto max-w-md">
          {feedback ? (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className={cn("text-sm font-black", feedback.ok ? "text-success" : "text-destructive")}>
                    {feedback.ok ? feedback.praise : "إجابة غير دقيقة"}
                  </p>
                  {!feedback.ok && currentQ && (
                    <p className="mt-0.5 text-xs font-bold text-foreground">
                      الصحيح: {getExamCorrectDisplay(currentQ)}
                    </p>
                  )}
                  {currentQ && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{currentQ.explanation}</p>
                  )}
                </div>
                <Sparkles className="size-4 shrink-0 text-primary" />
              </div>

              <Button
                size="lg"
                onClick={advance}
                className={cn(
                  "w-full rounded-2xl text-sm font-extrabold",
                  feedback.ok ? "bg-success text-white hover:bg-success/90" : "",
                )}
              >
                متابعة
              </Button>
            </div>
          ) : currentQ?.kind === "match_pairs" ? (
            <p className="text-center text-xs font-semibold text-muted-foreground">
              أكمل مطابقة الأزواج الأربعة للمتابعة
            </p>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => submitResult(false, { dontKnow: true })}
                className="h-11 rounded-2xl border border-border bg-card px-3.5 text-xs font-bold text-muted-foreground hover:text-foreground"
              >
                لا أعلم
              </button>
              <Button
                size="lg"
                disabled={!pendingAnswer}
                onClick={() => pendingAnswer && submitResult(pendingAnswer.ok)}
                className="flex-1 rounded-2xl text-sm font-extrabold"
              >
                <Zap className="me-1 size-4" />
                <span>تحقّق</span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
