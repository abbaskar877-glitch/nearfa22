import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Hand,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Star,
  User,
  X,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { SignAvatar3D } from "../components/SignAvatar3D";
import { SignHandFigure } from "../components/SignHandFigure";
import { Button } from "../components/ui/button";
import { usePrefs } from "../lib/prefs";
import {
  ALL_SIGNS,
  SIGN_MAP,
  SIGN_MODULES,
  useSignLanguageProgress,
  type SignEntry,
} from "../lib/signLanguageData";
import { cn } from "../lib/utils";

type LessonPhase = "study" | "quiz" | "done";

interface QuizQuestion {
  id: string;
  mode: "sign-to-text" | "text-to-sign";
  target: SignEntry;
  options: SignEntry[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildModuleQuiz(signs: SignEntry[]): QuizQuestion[] {
  if (signs.length === 0) return [];

  const questionCount = Math.min(10, Math.max(6, signs.length));
  const pickedTargets = shuffle(signs).slice(0, questionCount);

  return pickedTargets.map((target, idx) => {
    const sameModulePool = signs.filter((s) => s.id !== target.id);
    const sameLangPool = target.languageId
      ? ALL_SIGNS.filter((s) => s.id !== target.id && s.languageId === target.languageId)
      : [];
    const sameCatPool = ALL_SIGNS.filter(
      (s) => s.id !== target.id && s.category === target.category,
    );
    const pool =
      sameModulePool.length >= 3
        ? sameModulePool
        : sameLangPool.length >= 3
          ? sameLangPool
          : sameCatPool;

    const distractors = shuffle(pool).slice(0, 3);
    const options = shuffle([target, ...distractors]);

    return {
      id: `${target.id}-${idx}`,
      mode: idx % 2 === 0 ? "sign-to-text" : "text-to-sign",
      target,
      options,
    };
  });
}

export function SignLessonPage() {
  const { moduleId } = useParams<{ moduleId: string }>();
  const navigate = useNavigate();
  const [prefs] = usePrefs();
  const isTablet = prefs.deviceMode === "tablet";
  const { completeModule } = useSignLanguageProgress();

  const moduleData = useMemo(
    () => SIGN_MODULES.find((m) => m.id === moduleId) ?? null,
    [moduleId],
  );

  const signs = useMemo<SignEntry[]>(() => {
    if (!moduleData) return [];
    return moduleData.signIds
      .map((id) => SIGN_MAP.get(id))
      .filter((s): s is SignEntry => Boolean(s));
  }, [moduleData]);

  const [phase, setPhase] = useState<LessonPhase>("study");
  const [studyIdx, setStudyIdx] = useState(0);
  const [motionReplayKey, setMotionReplayKey] = useState(0);
  const [studyViewMode, setStudyViewMode] = useState<"avatar" | "hand">("avatar");

  // Quiz state
  const [quizSeed, setQuizSeed] = useState(0);
  const questions = useMemo(() => buildModuleQuiz(signs), [signs, quizSeed]);
  const [qIdx, setQIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  if (!moduleData || signs.length === 0) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <p className="text-base font-bold">الوحدة غير موجودة</p>
        <p className="mt-1 text-xs text-muted-foreground">
          تحقق من الرابط أو عد إلى مسار لغة الإشارة.
        </p>
        <Button asChild className="mt-5 rounded-xl">
          <Link to="/sign-language">العودة لمسار لغة الإشارة</Link>
        </Button>
      </main>
    );
  }

  const currentSign = signs[Math.min(studyIdx, signs.length - 1)];
  const currentQuestion = questions[Math.min(qIdx, Math.max(0, questions.length - 1))];

  const startQuiz = () => {
    setQuizSeed((s) => s + 1);
    setQIdx(0);
    setSelectedOptionId(null);
    setCorrectCount(0);
    setPhase("quiz");
    window.scrollTo(0, 0);
  };

  const handleSelectOption = (optionId: string) => {
    if (selectedOptionId !== null || !currentQuestion) return;
    setSelectedOptionId(optionId);
    if (optionId === currentQuestion.target.id) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNextQuestion = () => {
    if (qIdx + 1 >= questions.length) {
      const total = Math.max(1, questions.length);
      const pct = Math.round((correctCount / total) * 100);
      const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : 1;
      completeModule(moduleData.id, moduleData.signIds, pct, stars);
      setPhase("done");
      window.scrollTo(0, 0);
      return;
    }
    setQIdx((i) => i + 1);
    setSelectedOptionId(null);
  };

  const totalQuestions = Math.max(1, questions.length);
  const scorePct = Math.round((correctCount / totalQuestions) * 100);
  const earnedStars = scorePct >= 90 ? 3 : scorePct >= 70 ? 2 : 1;

  const studyPct = Math.round(((studyIdx + 1) / signs.length) * 100);
  const quizPct = Math.round(((qIdx + 1) / totalQuestions) * 100);

  return (
    <main
      className={cn(
        "mx-auto min-h-screen px-5 pb-12 pt-5",
        isTablet ? "max-w-xl" : "max-w-md",
      )}
    >
      {/* Calm Minimal Top Bar */}
      <header className="flex items-center gap-3">
        <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
          <Link to="/sign-language" aria-label="إغلاق الدرس">
            <X className="size-4" />
          </Link>
        </Button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span className="truncate">{moduleData.titleAr}</span>
            <span className="font-display shrink-0 tabular-nums">
              {phase === "study"
                ? `${studyIdx + 1}/${signs.length}`
                : phase === "quiz"
                  ? `${qIdx + 1}/${questions.length}`
                  : "مكتمل"}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                phase === "done" ? "bg-success" : "bg-primary",
              )}
              style={{
                width: `${phase === "done" ? 100 : phase === "quiz" ? quizPct : studyPct}%`,
              }}
            />
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* PHASE 1: GUIDED STEP-BY-STEP STUDY                                */}
      {/* ================================================================= */}
      {phase === "study" && currentSign && (
        <section className="mt-5 animate-rise" aria-label="شرح الإشارة">
          <div className="mb-3 flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-primary">
              المرحلة 1 · الشرح التوضيحي
            </span>
            <button
              type="button"
              onClick={startQuiz}
              className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              انتقل للاختبار مباشرة
            </button>
          </div>

          <article className="surface rounded-3xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-xl font-bold leading-snug">{currentSign.labelAr}</h1>
                {currentSign.labelEn && (
                  <p dir="ltr" className="font-display text-xs text-muted-foreground">
                    {currentSign.labelEn}
                  </p>
                )}
              </div>
              <span
                dir="auto"
                className="font-display grid min-w-12 shrink-0 place-items-center rounded-2xl bg-primary px-3 py-2 text-lg font-bold text-primary-foreground"
              >
                {currentSign.symbol}
              </span>
            </div>

            {/* View Switcher: Full-Body Human Signer vs Hand Close-Up */}
            <div className="mt-3 flex justify-center">
              <div className="inline-flex rounded-xl border border-border bg-muted/40 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setStudyViewMode("avatar")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-semibold transition whitespace-nowrap",
                    studyViewMode === "avatar"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <User className="size-3.5" />
                  <span>الشخص الكامل 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudyViewMode("hand")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-semibold transition whitespace-nowrap",
                    studyViewMode === "hand"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Hand className="size-3.5" />
                  <span>تركيز اليد</span>
                </button>
              </div>
            </div>

            {/* Clean 3D Visual Stage */}
            {studyViewMode === "avatar" ? (
              <div className="mt-3">
                <SignAvatar3D
                  pose={currentSign.pose}
                  replayNonce={motionReplayKey}
                  compact
                />
              </div>
            ) : (
              <div className="mt-3 flex flex-col items-center justify-center rounded-2xl border border-border/70 bg-background/60 py-3">
                <SignHandFigure
                  pose={currentSign.pose}
                  signId={currentSign.id}
                  size="lg"
                  animate={Boolean(currentSign.pose.motion && currentSign.pose.motion !== "none")}
                  replayNonce={motionReplayKey}
                  showBodyZone={true}
                />
                {currentSign.pose.motion && currentSign.pose.motion !== "none" && (
                  <div className="mt-2 flex flex-col items-center gap-2">
                    <p className="text-xs font-medium text-primary">
                      {currentSign.pose.motionHintAr}
                    </p>
                    <button
                      type="button"
                      onClick={() => setMotionReplayKey((k) => k + 1)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold transition active:scale-95"
                    >
                      <RotateCcw className="size-3.5" />
                      <span>إعادة الحركة</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Step-by-step Instructions */}
            <div className="mt-4 space-y-2.5">
              <p className="text-sm font-semibold leading-relaxed">{currentSign.shapeAr}</p>
              <ol className="space-y-2 text-xs leading-relaxed text-muted-foreground">
                {currentSign.stepsAr.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-display mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-bold text-foreground">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              {currentSign.tipAr && (
                <p className="rounded-xl bg-muted/70 px-3 py-2 text-[11px] leading-relaxed text-foreground/90">
                  {currentSign.tipAr}
                </p>
              )}
            </div>

            {/* Calm Study Navigation */}
            <div className="mt-6 flex items-center gap-2.5">
              <Button
                type="button"
                variant="secondary"
                disabled={studyIdx === 0}
                onClick={() => {
                  setStudyIdx((i) => Math.max(0, i - 1));
                  setMotionReplayKey(0);
                }}
                className="h-11 rounded-xl px-4 text-xs font-semibold"
              >
                <ChevronRight className="size-4" />
                <span>السابق</span>
              </Button>

              {studyIdx + 1 < signs.length ? (
                <Button
                  type="button"
                  onClick={() => {
                    setStudyIdx((i) => Math.min(signs.length - 1, i + 1));
                    setMotionReplayKey(0);
                  }}
                  className="h-11 flex-1 rounded-xl text-xs font-semibold"
                >
                  <span>الإشارة التالية</span>
                  <ChevronLeft className="size-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={startQuiz}
                  className="h-11 flex-1 rounded-xl text-xs font-semibold"
                >
                  <span>ابدأ الاختبار العملي</span>
                  <ArrowLeft className="size-4" />
                </Button>
              )}
            </div>
          </article>
        </section>
      )}

      {/* ================================================================= */}
      {/* PHASE 2: INTERACTIVE VISUAL PRACTICE QUIZ                         */}
      {/* ================================================================= */}
      {phase === "quiz" && currentQuestion && (
        <section className="mt-5 animate-rise" aria-label="الاختبار العملي">
          <div className="mb-3 flex items-center justify-between px-1">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
              <HelpCircle className="size-3.5" />
              المرحلة 2 · الاختبار التفاعلي
            </span>
            <span className="font-display text-xs font-semibold text-muted-foreground tabular-nums">
              {correctCount} صحيح
            </span>
          </div>

          <article className="surface rounded-3xl p-5">
            {currentQuestion.mode === "sign-to-text" ? (
              <>
                <h1 className="text-center text-base font-bold">
                  ما الحرف أو المعنى الذي تشير إليه هذه اليد؟
                </h1>

                <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-border/70 bg-background/60 py-3">
                  <SignHandFigure
                    pose={currentQuestion.target.pose}
                    signId={currentQuestion.target.id}
                    size="lg"
                    animate={Boolean(currentQuestion.target.pose.motion && currentQuestion.target.pose.motion !== "none")}
                    showBodyZone={true}
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {currentQuestion.options.map((opt) => {
                    const answered = selectedOptionId !== null;
                    const isPicked = selectedOptionId === opt.id;
                    const isCorrect = opt.id === currentQuestion.target.id;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={answered}
                        onClick={() => handleSelectOption(opt.id)}
                        className={cn(
                          "flex min-h-14 flex-col items-center justify-center rounded-2xl border px-3 py-2 text-center transition active:scale-[0.98]",
                          !answered && "border-border bg-card hover:bg-muted",
                          answered && isCorrect && "border-success bg-success/15 text-success",
                          answered && isPicked && !isCorrect && "border-destructive bg-destructive/12 text-destructive",
                          answered && !isPicked && !isCorrect && "border-border bg-card opacity-55",
                        )}
                      >
                        <span className="font-display text-base font-bold">{opt.symbol}</span>
                        <span className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                          {opt.labelAr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">اختر شكل اليد الصحيح للإشارة:</p>
                  <h1 className="mt-1 text-xl font-bold text-primary">
                    {currentQuestion.target.labelAr}
                  </h1>
                  <span className="font-display mt-1 inline-block rounded-xl bg-muted px-3 py-1 text-sm font-bold">
                    {currentQuestion.target.symbol}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {currentQuestion.options.map((opt) => {
                    const answered = selectedOptionId !== null;
                    const isPicked = selectedOptionId === opt.id;
                    const isCorrect = opt.id === currentQuestion.target.id;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={answered}
                        onClick={() => handleSelectOption(opt.id)}
                        className={cn(
                          "flex flex-col items-center justify-center rounded-2xl border py-3 transition active:scale-[0.98]",
                          !answered && "border-border bg-background/60 hover:bg-muted",
                          answered && isCorrect && "border-success bg-success/15",
                          answered && isPicked && !isCorrect && "border-destructive bg-destructive/12",
                          answered && !isPicked && !isCorrect && "border-border bg-background/40 opacity-50",
                        )}
                      >
                        <SignHandFigure
                          pose={opt.pose}
                          signId={opt.id}
                          size="md"
                          animate={false}
                          showBodyZone={Boolean(opt.pose.secondaryPose)}
                        />
                        {answered && (
                          <span className="mt-1 text-[11px] font-bold">
                            {opt.symbol}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* Calm Immediate Feedback Banner + Next CTA */}
            {selectedOptionId !== null && (
              <div className="mt-5 space-y-3 animate-rise">
                <div
                  className={cn(
                    "flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold",
                    selectedOptionId === currentQuestion.target.id
                      ? "bg-success/15 text-success"
                      : "bg-destructive/12 text-destructive",
                  )}
                >
                  {selectedOptionId === currentQuestion.target.id ? (
                    <>
                      <Check className="size-4 shrink-0" />
                      <span>إجابة صحيحة! {currentQuestion.target.shapeAr}</span>
                    </>
                  ) : (
                    <>
                      <X className="size-4 shrink-0" />
                      <span>
                        الإجابة الصحيحة هي ({currentQuestion.target.labelAr}):{" "}
                        {currentQuestion.target.shapeAr}
                      </span>
                    </>
                  )}
                </div>

                <Button
                  type="button"
                  onClick={handleNextQuestion}
                  className="h-11 w-full rounded-xl text-xs font-semibold"
                >
                  <span>
                    {qIdx + 1 >= questions.length ? "عرض النتيجة" : "السؤال التالي"}
                  </span>
                  <ArrowLeft className="size-4" />
                </Button>
              </div>
            )}
          </article>
        </section>
      )}

      {/* ================================================================= */}
      {/* PHASE 3: CALM COMPLETION SUMMARY                                  */}
      {/* ================================================================= */}
      {phase === "done" && (
        <section className="mt-8 animate-rise" aria-label="نتيجة الوحدة">
          <article className="surface rounded-3xl p-6 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-success/15 text-success">
              <Sparkles className="size-7" />
            </span>

            <h1 className="mt-4 text-xl font-bold">أحسنت! أتممت الوحدة بنجاح</h1>
            <p className="mt-1 text-xs text-muted-foreground">{moduleData.titleAr}</p>

            <div className="mt-4 flex items-center justify-center gap-1.5">
              {[1, 2, 3].map((st) => (
                <Star
                  key={st}
                  className={cn(
                    "size-7",
                    st <= earnedStars
                      ? "fill-reward text-reward"
                      : "text-muted-foreground/30",
                  )}
                />
              ))}
            </div>

            <div className="mt-5 grid grid-cols-2 divide-x divide-x-reverse divide-border rounded-2xl border border-border bg-background/50 py-3">
              <div>
                <p className="font-display text-lg font-bold tabular-nums">{scorePct}%</p>
                <p className="text-[11px] text-muted-foreground">الدقة</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold tabular-nums">
                  {correctCount}/{totalQuestions}
                </p>
                <p className="text-[11px] text-muted-foreground">الإجابات الصحيحة</p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <Button
                type="button"
                onClick={() => navigate("/sign-language")}
                className="h-11 w-full rounded-xl text-xs font-semibold"
              >
                العودة إلى مسار لغة الإشارة
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setStudyIdx(0);
                  setPhase("study");
                }}
                className="h-11 w-full rounded-xl text-xs font-semibold"
              >
                <RotateCcw className="size-3.5" />
                <span>مراجعة الشرح من البداية</span>
              </Button>
            </div>
          </article>
        </section>
      )}
    </main>
  );
}
