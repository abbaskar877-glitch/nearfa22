import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  BookText,
  ChevronLeft,
  ChevronRight,
  Flame,
  LoaderCircle,
  Lock,
  RotateCcw,
  Snail,
  Sparkles,
  Star,
  Target,
  Trophy,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { KeysHeaderStrip, UnlockStagePanel } from "../components/KeysHeaderStrip";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { QuestionView, SpeakButton } from "../components/QuestionView";
import { Button } from "../components/ui/button";
import { emitNiEvent } from "../lib/niCompanion";
import {
  CEFR_LEVELS,
  clearSession,
  computeStageStars,
  getNodeTitle,
  getRequiredCorrect,
  getSavedSession,
  getUnitIdFromNode,
  isNodeUnlocked,
  isPassed,
  parseNode,
  saveSession,
  usePathProgress,
  type PathNode,
} from "../lib/path";
import {
  getLangInfo,
  getLocalizedLangName,
  playVocabularyAudio,
  speak,
  stopAllSpeech,
  usePrefs,
} from "../lib/prefs";
import { pathStageQuery } from "../lib/queries";
import { recordTodayStudiedBatch } from "../lib/reviewStore";
import { useStageKeys } from "../lib/stageKeys";
import {
  generateReviewQuestions,
  generateStageQuestions,
  getCorrectAnswerText,
  PRAISES,
  RTL_LANGS,
  sfx,
  type StagePayload,
  type VocabItem,
} from "../lib/questions";
import { cn } from "../lib/utils";

const TIPS = [
  "كل مرحلة تبدأ بكلمات جديدة وبعدين نستخدمها بجمل حقيقية.",
  "إذا غلطت، السؤال يرجعلك بعد شوية حتى تثبّته.",
  "اسمع النطق وكرره بصوت عالي — يفرق كثير.",
  "المراجعة بعد كل 5 مراحل تخلي الكلمات تثبت بذاكرتك.",
];

const getStagesForNode = (info: PathNode) =>
  info.kind === "stage" ? [info.stage] : info.stages;

export function LessonPage() {
  const { node: rawNode } = useParams();
  const node = Number(rawNode);
  const [prefs, , prefsReady] = usePrefs();
  const lang = prefs.active;
  const { progress, ready: pathReady, complete, recordPartialStar } = usePathProgress(lang);
  const stageKeys = useStageKeys(lang);
  const [retryKey, setRetryKey] = useState(0);

  const isValidNode = Number.isInteger(node) && node >= 0 && node < 936;
  const info = parseNode(isValidNode ? node : 0);
  const locked =
    isValidNode && pathReady && !isNodeUnlocked(node, progress, stageKeys.unlockedNodes);
  const stageIds = getStagesForNode(info);

  const stageQueries = useQueries({
    queries: stageIds.map((stageId) => ({
      ...pathStageQuery(lang, stageId),
      enabled: isValidNode && prefsReady && pathReady && !locked,
    })),
  });

  const stageDataKey = stageQueries.map((q) => q.dataUpdatedAt).join(",");
  const allStagesLoaded = stageQueries.length > 0 && stageQueries.every((q) => Boolean(q.data));
  const stageData = useMemo(
    () => (allStagesLoaded ? stageQueries.map((q) => q.data as StagePayload) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allStagesLoaded, stageDataKey],
  );

  if (!isValidNode) {
    return (
      <CenterFrame>
        <h1 className="text-xl font-bold">المرحلة غير موجودة</h1>
        <Button asChild className="mt-6 rounded-2xl">
          <Link to="/learn">رجوع للمسار</Link>
        </Button>
      </CenterFrame>
    );
  }

  if (!prefsReady || !pathReady) {
    return (
      <CenterFrame>
        <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
      </CenterFrame>
    );
  }

  if (locked) {
    return (
      <CenterFrame>
        <div className="w-full space-y-4">
          <KeysHeaderStrip
            keys={stageKeys.keys}
            goldenKeys={stageKeys.goldenKeys}
            isFull={stageKeys.isFull}
            countdownText={stageKeys.countdownText}
            unplayedCount={stageKeys.unplayedUnlockedCount}
            maxUnplayed={stageKeys.maxUnplayedStages}
          />
          <div className="surface rounded-3xl p-5 text-center">
            <Lock className="mx-auto size-10 text-muted-foreground" />
            <h1 className="mt-3 text-xl font-bold">{getNodeTitle(info)} مقفلة</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              افتح هذه المرحلة بـ 3 مفاتيح أو بمفتاح ذهبي لتبدأ التمرين فوراً.
            </p>
            <UnlockStagePanel
              keys={stageKeys.keys}
              goldenKeys={stageKeys.goldenKeys}
              isFull={stageKeys.isFull}
              countdownText={stageKeys.countdownText}
              unplayedCount={stageKeys.unplayedUnlockedCount}
              maxUnplayed={stageKeys.maxUnplayedStages}
              onUnlockNormal={() => {
                const res = stageKeys.unlockWithKeys(node, "normal");
                if (res.ok) {
                  toast.success("تم فتح المرحلة بنجاح!");
                } else if (res.reason === "too_many_unplayed") {
                  toast.error("عندك مرحلتين مفتوحتين وما كملتهن! كمّل وحدة منهن قبل فتح مرحلة ثالثة.");
                } else {
                  toast.error("ما عندك مفاتيح كافية لفتح هذه المرحلة");
                }
              }}
              onUnlockGolden={() => {
                const res = stageKeys.unlockWithKeys(node, "golden");
                if (res.ok) {
                  toast.success("تم فتح المرحلة بالمفتاح الذهبي!");
                } else if (res.reason === "too_many_unplayed") {
                  toast.error("عندك مرحلتين مفتوحتين وما كملتهن! كمّل وحدة منهن قبل فتح مرحلة ثالثة.");
                } else {
                  toast.error("لا يوجد لديك مفتاح ذهبي");
                }
              }}
            />
            <Button asChild variant="ghost" className="mt-4 h-11 w-full rounded-2xl">
              <Link to="/learn">رجوع للمسار</Link>
            </Button>
          </div>
        </div>
      </CenterFrame>
    );
  }

  const errored = stageQueries.find((q) => q.isError);
  if (errored) {
    return (
      <CenterFrame>
        <p className="text-sm">{errored.error?.message ?? "تعذر تحميل الدرس."}</p>
        <Button
          className="mt-4 rounded-2xl"
          onClick={() => stageQueries.forEach((q) => q.isError && q.refetch())}
        >
          إعادة المحاولة
        </Button>
        <Button asChild variant="link" className="mt-2">
          <Link to="/learn">رجوع للمسار</Link>
        </Button>
      </CenterFrame>
    );
  }

  if (!allStagesLoaded) {
    return (
      <LoadingScreen
        info={info}
        langName={getLocalizedLangName(lang, prefs.uiLang)}
        done={stageQueries.filter((q) => q.data).length}
        total={stageQueries.length}
      />
    );
  }

  return (
    <LessonSessionView
      key={`${lang}-${node}-${retryKey}`}
      info={info}
      lang={lang}
      data={stageData}
      complete={complete}
      recordPartialStar={recordPartialStar}
      onRetry={() => setRetryKey((k) => k + 1)}
      sound={prefs.sound}
      haptics={prefs.haptics}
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

function NodeBadge({ info }: { info: PathNode }) {
  return (
    <div className="node-current animate-pop grid size-20 place-items-center rounded-3xl">
      <span className="font-display text-3xl font-bold tabular-nums">{info.number}</span>
    </div>
  );
}

function LoadingScreen({
  info,
  langName,
  done,
  total,
}: {
  info: PathNode;
  langName: string;
  done: number;
  total: number;
}) {
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  return (
    <CenterFrame>
      <NodeBadge info={info} />
      <h1 className="mt-5 text-xl font-bold">نجهّز درسك بـ{langName}…</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {getNodeTitle(info)}
        {total > 1 ? ` · ${done}/${total}` : ""}
      </p>
      <LoaderCircle className="mt-6 size-5 animate-spin text-muted-foreground" />
      <p className="mt-8 max-w-xs text-xs leading-relaxed text-muted-foreground">
        💡 {tip}
      </p>
    </CenterFrame>
  );
}

function LessonSessionView({
  info,
  lang,
  data,
  complete,
  recordPartialStar,
  onRetry,
  sound,
  haptics,
}: {
  info: PathNode;
  lang: string;
  data: StagePayload[];
  complete: (node: number, stars: number, xp: number, passed: boolean) => void;
  recordPartialStar: (node: number, starValue?: number) => void;
  onRetry: () => void;
  sound: boolean;
  haptics: boolean;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [prefs] = usePrefs();
  const localizedLangName = getLocalizedLangName(lang, prefs.uiLang);
  const seed = `${lang}:${info.node}`;

  const questions = useMemo(
    () =>
      info.kind === "stage"
        ? generateStageQuestions(data[0], lang, seed)
        : generateReviewQuestions(data, lang, seed),
    [data, lang, seed, info.kind],
  );

  const saved = useMemo(() => {
    const s = getSavedSession(lang, info.node);
    return s && s.queue.every((idx) => idx < questions.length) ? s : null;
  }, [lang, info.node, questions.length]);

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
  const [pendingAnswer, setPendingAnswer] = useState<{ ok: boolean; picked: string } | null>(
    null,
  );
  const [feedback, setFeedback] = useState<{ ok: boolean; praise: string; dontKnow?: boolean } | null>(null);
  const finishedRef = useRef(false);

  const currentQIdx = queue[pos];
  const currentQ = questions[currentQIdx];
  const isRetryItem = queue.slice(0, pos).includes(currentQIdx);
  const allWords = data.flatMap((d) => d.words);

  useEffect(() => {
    if (phase !== "play") return;
    saveSession({
      lang,
      node: info.node,
      queue,
      pos,
      ...stats,
      missed,
    });
    const uniqueDone = new Set(queue.slice(0, pos)).size;
    if (questions.length > 0 && uniqueDone >= Math.ceil(questions.length * 0.5)) {
      recordPartialStar(info.node, 1);
    }
  }, [phase, pos, queue, stats, missed, lang, info.node, questions.length, recordPartialStar]);

  useEffect(() => {
    if (phase !== "play" || pos !== Math.floor(queue.length / 2)) return;
    const nextInfo = info.node + 1 < 936 ? parseNode(info.node + 1) : null;
    if (nextInfo) {
      getStagesForNode(nextInfo).forEach((stageId) =>
        queryClient.prefetchQuery(pathStageQuery(lang, stageId)),
      );
    }
  }, [phase, pos, queue.length, info.node, lang, queryClient]);

  const firstTryCount = questions.length - missed.length;
  const passed = isPassed(firstTryCount, questions.length);
  const required = getRequiredCorrect(questions.length);

  const submitResult = (ok: boolean, opts?: { dontKnow?: boolean }) => {
    setFeedback({
      ok,
      praise: PRAISES[Math.floor(Math.random() * PRAISES.length)],
      ...(opts?.dontKnow ? { dontKnow: true } : {}),
    });
    if (!ok && !isRetryItem) {
      setMissed((prev) => (prev.includes(currentQIdx) ? prev : [...prev, currentQIdx]));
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
    const stars = computeStageStars(
      stats.correct,
      stats.wrong,
      missed.length,
      questions.length,
    );
    complete(info.node, stars, stats.xp + 20, passed);
    const sourceLabelAr = `${CEFR_LEVELS[info.level].code} · ${getNodeTitle(info)}`;
    const sourceUrl = `/lesson/${info.node}`;
    const wordBatch = allWords.slice(0, 20).map((w) => ({
      kind: "word" as const,
      target: w.target,
      meaningAr: w.gloss,
      pron: w.pron,
      lang,
      sourceType: "path" as const,
      sourceLabelAr,
      sourceUrl,
    }));
    const sentenceBatch = data
      .flatMap((d) => d.sentences ?? [])
      .slice(0, 10)
      .map((s) => ({
        kind: "sentence" as const,
        target: s.target,
        meaningAr: s.gloss,
        pron: s.pron,
        lang,
        sourceType: "path" as const,
        sourceLabelAr,
        sourceUrl,
      }));
    recordTodayStudiedBatch([...wordBatch, ...sentenceBatch], lang);
    clearSession(lang, info.node);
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
      currentQ.kind !== "match" &&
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
    clearSession(lang, info.node);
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
        need={required}
        info={info}
        data={data}
        total={questions.length}
        resumeAt={hasResume ? saved!.pos + 1 : 0}
        onStart={() => {
          if (hasResume || info.kind !== "stage") {
            setPhase("play");
          } else {
            setWordIdx(0);
            setPhase("learn");
          }
        }}
        onLearnWords={
          info.kind === "stage"
            ? () => {
                setWordIdx(0);
                setPhase("learn");
              }
            : undefined
        }
        onSkipToQuiz={
          !hasResume && info.kind === "stage" ? () => setPhase("play") : undefined
        }
        onRestart={
          hasResume
            ? () => resetSession(info.kind === "stage" ? "learn" : "play")
            : undefined
        }
      />
    );
  }

  if (phase === "learn" && info.kind === "stage") {
    return (
      <LearnWordsView
        info={info}
        lang={lang}
        words={data[0]?.words ?? []}
        sentences={data[0]?.sentences ?? []}
        wordIdx={wordIdx}
        hasSavedQuiz={Boolean(saved && saved.pos > 0)}
        savedQuestionNumber={saved ? saved.pos + 1 : 1}
        onChangeIdx={setWordIdx}
        onStartQuiz={() => {
          stopAllSpeech();
          setPhase("play");
        }}
      />
    );
  }

  if (phase === "end") {
    const accuracy = Math.round(
      (stats.correct / Math.max(1, stats.correct + stats.wrong)) * 100,
    );
    const stars = computeStageStars(
      stats.correct,
      stats.wrong,
      missed.length,
      questions.length,
    );
    const nextNode = info.node + 1 < 936 ? info.node + 1 : null;

    return (
      <main className="tablet-narrow-read glow mx-auto min-h-screen max-w-md px-5 pb-10 pt-10 text-center">
        <div className="animate-pop text-7xl">
          {passed ? (info.kind === "review" ? "🏆" : stars === 3 ? "🎉" : "✨") : "💪"}
        </div>
        <h1 className="mt-4 text-2xl font-bold">
          {passed
            ? info.kind === "review"
              ? "عبرت المراجعة!"
              : "عبرت المرحلة!"
            : "قربت! حاول مرة ثانية"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{getNodeTitle(info)}</p>
        <div
          className={cn(
            "mx-auto mt-4 w-fit rounded-2xl px-4 py-2 text-sm font-semibold",
            passed
              ? "bg-success/15 text-success"
              : "bg-destructive/15 text-destructive",
          )}
        >
          <span className="font-display tabular-nums">
            {firstTryCount}/{questions.length}
          </span>{" "}
          صحيحة من أول مرة · المطلوب{" "}
          <span className="font-display tabular-nums">{required}</span>
        </div>

        {!passed && (
          <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
            حتى تنفتح المرحلة اللي بعدها لازم تجاوب صح على {required} سؤال على الأقل من أول
            محاولة.
          </p>
        )}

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
          <MetricBox icon={<Zap className="size-4" />} value={`+${stats.xp + 20}`} label="نقطة" />
          <MetricBox icon={<Target className="size-4" />} value={`${accuracy}%`} label="دقة" />
          <MetricBox
            icon={<Flame className="size-4" />}
            value={String(stats.best)}
            label="أطول سلسلة"
          />
        </div>

        <section className="mt-8 text-start">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <BookText className="size-4" />{" "}
            {info.kind === "review"
              ? `راجعت ${allWords.length} كلمة`
              : `جمعت ${allWords.length} كلمة جديدة`}
          </h2>
          <ul className="surface max-h-72 divide-y divide-border overflow-y-auto rounded-2xl">
            {allWords.slice(0, info.kind === "review" ? 30 : 20).map((w) => (
              <li key={w.key} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p
                    dir={RTL_LANGS.has(lang) ? "rtl" : "ltr"}
                    className="font-semibold"
                  >
                    {w.target}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {w.gloss}
                    {w.pron && <span> · {w.pron}</span>}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <MarkDifficultButton
                    size="sm"
                    item={{
                      kind: "word",
                      target: w.target,
                      meaningAr: w.gloss,
                      pron: w.pron,
                      lang,
                      sourceType: "path",
                      sourceLabelAr: `${CEFR_LEVELS[info.level].code} · ${getNodeTitle(info)}`,
                      sourceUrl: `/lesson/${info.node}`,
                    }}
                  />
                  <SpeakButton text={w.target} lang={lang} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-8 grid gap-3">
          {!passed && (
            <Button className="h-14 rounded-2xl text-base font-semibold" onClick={onRetry}>
              <RotateCcw /> أعد المحاولة
            </Button>
          )}
          {passed && info.kind === "review" && (
            <Button
              asChild
              className="h-14 rounded-2xl text-base font-bold"
            >
              <Link to={`/path-story/${getUnitIdFromNode(info.node)}`}>
                <BookOpen className="size-5" />
                <span>اقرأ قصة الوحدة الآن (مبنية على كلماتك)</span>
                <ChevronLeft />
              </Link>
            </Button>
          )}
          {passed && nextNode !== null && (
            <Button
              variant={info.kind === "review" ? "outline" : "default"}
              className="h-14 rounded-2xl text-base font-semibold"
              onClick={() => navigate(`/lesson/${nextNode}`)}
            >
              {parseNode(nextNode).kind === "review" ? "ابدأ المراجعة" : "المرحلة التالية"}{" "}
              <ChevronLeft />
            </Button>
          )}
          <Button asChild variant="outline" className="h-12 gap-1.5 rounded-2xl font-semibold">
            <Link to="/review?mode=today">
              <Sparkles className="size-4 text-primary" />
              <span>راجع كلمات وجمل ما درسته اليوم</span>
            </Link>
          </Button>
          <Button asChild variant="secondary" className="h-12 rounded-2xl">
            <Link to="/learn">رجوع للمسار</Link>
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
    <main className="tablet-narrow-read mx-auto flex min-h-screen max-w-md flex-col px-5 pb-40 pt-5">
      <header className="flex items-center gap-3">
        <Link
          to="/learn"
          aria-label="خروج — تقدّمك محفوظ"
          className="grid size-9 place-items-center rounded-full text-muted-foreground"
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

      <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="tabular-nums">
          سؤال {uniqueAnswered + (isRetryItem ? 0 : 1)} من {questions.length}
        </span>
        {isRetryItem ? (
          <span className="flex items-center gap-1 text-reward">
            <RotateCcw className="size-3" /> نصلّح غلطة سابقة
          </span>
        ) : stats.combo >= 5 ? (
          <span className="text-reward">سلسلة نارية! نقاط مضاعفة 🔥</span>
        ) : (
          <span className="flex items-center gap-1">
            <Zap className="size-3" />
            {stats.xp}
          </span>
        )}
      </div>

      <section className={cn("mt-6 flex-1", feedback && !feedback.ok && "animate-shake")} key={pos}>
        <QuestionView
          q={currentQ}
          lang={lang}
          langName={localizedLangName}
          locked={!!feedback}
          seed={`${seed}:${pos}`}
          onReady={setPendingAnswer}
          onMatchDone={(mistakes) => submitResult(mistakes === 0)}
          reviewSource={{
            sourceType: "path",
            sourceLabelAr: `${CEFR_LEVELS[info.level].code} · ${getNodeTitle(info)}`,
            sourceUrl: `/lesson/${info.node}`,
          }}
        />
      </section>

      <footer
        className={cn(
          "fixed inset-x-0 bottom-0 z-20 border-t border-border px-5 pb-6 pt-4 transition-colors",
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
              {!feedback.ok && currentQ.kind !== "match" && (
                <p dir="auto" className="mt-1 break-words text-base font-semibold">
                  {getCorrectAnswerText(currentQ)}
                </p>
              )}
              {"item" in currentQ && (
                <>
                  {currentQ.kind === "fill" && (
                    <p dir="auto" className="mt-1 break-words text-sm opacity-90">
                      {currentQ.word.target} = {currentQ.word.gloss}
                    </p>
                  )}
                  {(() => {
                    const correct = feedback.ok ? "" : getCorrectAnswerText(currentQ);
                    const extras = [
                      currentQ.item.target,
                      currentQ.item.pron,
                      currentQ.item.gloss,
                    ].filter(
                      (val) =>
                        val &&
                        val !== correct &&
                        (currentQ.kind !== "fill" || val !== currentQ.item.target),
                    );
                    return extras.length > 0 ? (
                      <p dir="auto" className="mt-1 break-words text-sm opacity-80">
                        {extras.join(" · ")}
                      </p>
                    ) : null;
                  })()}
                </>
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
          ) : currentQ.kind === "match" ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              اختر كلمة ثم معناها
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

function findWordExampleSentence(
  word: VocabItem,
  sentences: VocabItem[],
  lang: string,
): VocabItem | null {
  const clean = word.target.trim().toLowerCase();
  if (!clean || sentences.length === 0) return null;
  const isLatin = /^[a-z0-9'-]+(?:\s+[a-z0-9'-]+)*$/i.test(clean);
  for (const s of sentences) {
    const hay = s.target.toLowerCase();
    if (isLatin && !RTL_LANGS.has(lang) && clean.length >= 2) {
      const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`(^|[^\\p{L}])${escaped}([^\\p{L}]|$)`, "iu").test(hay)) {
        return s;
      }
    } else if (hay.includes(clean)) {
      return s;
    }
  }
  return null;
}

function LearnWordsView({
  info,
  lang,
  words,
  sentences,
  wordIdx,
  hasSavedQuiz,
  savedQuestionNumber,
  onChangeIdx,
  onStartQuiz,
}: {
  info: PathNode;
  lang: string;
  words: VocabItem[];
  sentences: VocabItem[];
  wordIdx: number;
  hasSavedQuiz: boolean;
  savedQuestionNumber: number;
  onChangeIdx: (idx: number) => void;
  onStartQuiz: () => void;
}) {
  const safeIdx = Math.min(Math.max(0, wordIdx), Math.max(0, words.length - 1));
  const word = words[safeIdx];
  const isRtl = RTL_LANGS.has(lang);

  useEffect(() => {
    return () => stopAllSpeech();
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
  const examplesList =
    word.examples && word.examples.length > 0
      ? word.examples.slice(0, 3)
      : (() => {
          const fallback = findWordExampleSentence(word, sentences, lang);
          return fallback ? [{ target: fallback.target, gloss: fallback.gloss }] : [];
        })();
  const explanationText =
    word.explanation?.trim() || `كلمة أساسية تعني «${word.gloss}» وتُستخدم في المحادثة اليومية.`;

  return (
    <main className="tablet-narrow-read glow mx-auto flex min-h-screen max-w-md flex-col px-5 pb-8 pt-5">
      <header className="flex items-center gap-3">
        <Link
          to="/learn"
          onClick={() => stopAllSpeech()}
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
        <span>{getNodeTitle(info)}</span>
        <span className="font-display font-bold tabular-nums">
          الكلمة {safeIdx + 1} من {words.length}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-center py-4">
        <article
          key={word.key + safeIdx}
          className="surface animate-rise space-y-4 rounded-3xl p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  dir={isRtl ? "rtl" : "ltr"}
                  className="font-display text-3xl font-bold tracking-tight text-foreground"
                >
                  {word.target}
                </h1>
                {word.posAr && (
                  <span className="rounded-lg bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                    {word.posAr}
                  </span>
                )}
              </div>
              {word.pron && (
                <p className="mt-1 text-xs text-muted-foreground">النطق: {word.pron}</p>
              )}
            </div>

            <MarkDifficultButton
              size="sm"
              item={{
                kind: "word",
                target: word.target,
                meaningAr: word.gloss,
                pron: word.pron,
                lang,
                sourceType: "path",
                sourceLabelAr: `${CEFR_LEVELS[info.level].code} · ${getNodeTitle(info)}`,
                sourceUrl: `/lesson/${info.node}`,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border/70 py-3">
            <p className="text-xl font-bold text-primary">{word.gloss}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => playVocabularyAudio(word.target, lang, { key: `path-teach-${word.key}` })}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground transition active:scale-95"
              >
                <Volume2 className="size-4" />
                <span>نطق</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  playVocabularyAudio(word.target, lang, {
                    rate: 0.78,
                    key: `path-teach-slow-${word.key}`,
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

          <p className="text-sm leading-relaxed text-foreground/95">{explanationText}</p>

          {examplesList.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-semibold text-muted-foreground">أمثلة بسيطة:</p>
              <div className="divide-y divide-border/60 rounded-2xl bg-muted/50">
                {examplesList.map((ex, i) => (
                  <div
                    key={`${word.key}-ex-${i}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        dir={isRtl ? "rtl" : "ltr"}
                        className="text-sm font-semibold leading-snug text-foreground"
                      >
                        {ex.target}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{ex.gloss}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speak(ex.target, lang, 0.88, `path-ex-${word.key}-${i}`)}
                      aria-label={`استمع للمثال ${i + 1}`}
                      className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-primary transition hover:bg-muted active:scale-95"
                    >
                      <Volume2 className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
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
              : "يلا نبدأ الأسئلة!"
            : "التالي"}
          <ChevronLeft className="size-4" />
        </Button>
      </div>
    </main>
  );
}

function StartScreen({
  info,
  data,
  total,
  need,
  resumeAt,
  onStart,
  onLearnWords,
  onSkipToQuiz,
  onRestart,
}: {
  info: PathNode;
  data: StagePayload[];
  total: number;
  need: number;
  resumeAt: number;
  onStart: () => void;
  onLearnWords?: () => void;
  onSkipToQuiz?: () => void;
  onRestart?: () => void;
}) {
  const wordsCount = data.reduce((sum, d) => sum + d.words.length, 0);
  const sentsCount = data.reduce((sum, d) => sum + d.sentences.length, 0);

  return (
    <main className="tablet-narrow-read glow mx-auto flex min-h-screen max-w-md flex-col px-5 pb-10 pt-6">
      <Link
        to="/learn"
        aria-label="رجوع"
        className="grid size-9 place-items-center rounded-full text-muted-foreground"
      >
        <X className="size-5" />
      </Link>

      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <NodeBadge info={info} />
        <p className="mt-5 text-xs text-muted-foreground" dir="rtl">
          {CEFR_LEVELS[info.level].code} ·{" "}
          {info.kind === "stage"
            ? `${info.number} من 130 مرحلة`
            : `${info.number} من 26 مراجعة`}
        </p>
        <h1 className="mt-1 text-2xl font-bold">{getNodeTitle(info)}</h1>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
          {info.kind === "stage"
            ? "تتعرّف على ٢٠ كلمة وشرحها ببساطة، وبعدها تجاوب الأسئلة وتثبتها."
            : "ملخّص واختبار شامل لكل اللي تعلمته بالمراحل الخمس — خلّيها تثبت."}
        </p>

        <p className="mt-3 max-w-xs rounded-2xl border border-border px-4 py-2 text-xs leading-relaxed">
          <Lock className="ml-1 inline size-3.5 align-[-2px]" />
          جاوب صح على <b className="font-display">{need}</b> من{" "}
          <b className="font-display">{total}</b> سؤال من أول مرة حتى تجتاز المرحلة بنجاح
        </p>

        <div className="mt-6 grid w-full grid-cols-3 gap-3">
          <MetricBox
            icon={<BookText className="size-4" />}
            value={String(wordsCount)}
            label={info.kind === "stage" ? "كلمة جديدة" : "كلمة"}
          />
          <MetricBox icon={<Trophy className="size-4" />} value={String(sentsCount)} label="جملة" />
          <MetricBox icon={<Target className="size-4" />} value={String(total)} label="سؤال" />
        </div>

        {info.kind === "stage" && (
          <div className="mt-6 flex flex-wrap justify-center gap-1.5">
            {data[0].words.slice(0, 6).map((w) => (
              <span
                key={w.key}
                dir="auto"
                className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"
              >
                {w.target}
              </span>
            ))}
            <span className="rounded-full px-2 py-1 text-xs text-muted-foreground">…</span>
          </div>
        )}
      </div>

      <div className="grid gap-2">
        <Button onClick={onStart} className="h-14 rounded-2xl text-base font-bold">
          {resumeAt
            ? `كمّل من السؤال ${resumeAt} من ${total}`
            : info.kind === "stage"
              ? `تعلّم الكلمات (${wordsCount}) وابدأ`
              : "يلا نبدأ"}
        </Button>
        {resumeAt > 0 && onLearnWords && (
          <Button variant="secondary" onClick={onLearnWords} className="h-12 rounded-2xl text-sm font-bold">
            استعرض الكلمات ({wordsCount}) وشرحها
          </Button>
        )}
        {onSkipToQuiz && (
          <Button variant="secondary" onClick={onSkipToQuiz} className="h-12 rounded-2xl text-sm font-bold">
            تخطي الشرح ← ابدأ الأسئلة مباشرة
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
