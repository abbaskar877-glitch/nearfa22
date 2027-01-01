import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  Gauge,
  Headphones,
  HelpCircle,
  Keyboard,
  Layers,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Square,
  Target,
  Volume2,
  XCircle,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { CEFR_LEVELS, clampLevel, getLocalizedCefrLevel } from "../lib/path";
import {
  ADAPTIVE_TOTAL_QUESTIONS,
  applyPlacementToPath,
  clearPlacementDraft,
  computeAdaptivePlacementOutcome,
  computeLevelAuditOutcome,
  createFreshPlacementSeed,
  DONT_KNOW_VALUE,
  estimateAdaptiveAbility,
  fetchPlacementTestSession,
  FULL_TOTAL_QUESTIONS,
  isPlacementAnswerCorrect,
  LEVEL_AUDIT_PASS_RATIO,
  pickNextAdaptiveQuestion,
  PLACEMENT_EVENT,
  PLACEMENT_SKILL_LABELS,
  readPlacementDraft,
  saveLevelAuditRecord,
  savePlacementDraft,
  savePlacementResult,
  useLevelAudits,
  usePlacementResult,
  type PlacementDraftSession,
  type PlacementQuestion,
  type PlacementResult,
  type PlacementSkill,
  type PlacementTestMode,
} from "../lib/placement";
import {
  getLangInfo,
  getLocalizedLangName,
  speak,
  stopAllSpeech,
  usePrefs,
  useSpeechPlayback,
} from "../lib/prefs";
import { addOrUpdateReviewItem } from "../lib/reviewStore";
import { cn } from "../lib/utils";

const SKILL_ICON: Record<PlacementSkill, typeof Brain> = {
  cloze: Layers,
  listening: Headphones,
  reorder: Sparkles,
  typing: Keyboard,
  reading: BookOpen,
  nuance: Brain,
};

const SKILL_ORDER: PlacementSkill[] = [
  "cloze",
  "listening",
  "reorder",
  "typing",
  "reading",
  "nuance",
];

const LEVEL_BRIEF_AR: string[] = [
  "الأساسيات اليومية والتعارف والجمل البسيطة",
  "المواقف المألوفة والماضي والخطط والمقارنة",
  "التواصل المستقل بالعمل والسفر والشرطيات",
  "النقاش الواضح والاستنتاج وفهم النصوص المركّبة",
  "الأسلوب الأكاديمي والمهني والتراكيب المتقدمة",
  "الإتقان اللغوي والدلالات البلاغية الدقيقة",
];

const NON_SPACED_RE = /[\u3040-\u30ff\u4e00-\u9faf\u0e00-\u0e7f]/;

function formatDuration(sec?: number): string {
  if (!sec || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function getAdaptivePhaseInfo(stepIndex: number): {
  phaseNum: number;
  titleAr: string;
  descAr: string;
} {
  if (stepIndex < 6) {
    return {
      phaseNum: 1,
      titleAr: "المرحلة 1: المعايرة الأولية",
      descAr: "تحديد النطاق العام سريعاً عبر المهارات",
    };
  }
  if (stepIndex < 16) {
    return {
      phaseNum: 2,
      titleAr: "المرحلة 2: تحديد الحدود الدقيقة",
      descAr: "أسئلة متكيفة تتصاعد أو تنخفض حسب إجاباتك",
    };
  }
  return {
    phaseNum: 3,
    titleAr: "المرحلة 3: التدقيق النهائي",
    descAr: "التحقق من الإنتاج اللغوي وتثبيت مستواك بدقة",
  };
}

interface CompletedOutcome {
  mode: PlacementTestMode;
  targetLevel?: number;
  passed?: boolean;
  pct?: number;
  recommendedPathLevel: number;
  result: PlacementResult;
  wrongQuestions: PlacementQuestion[];
}

export function PlacementTestPage() {
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const langInfo = getLangInfo(lang);
  const localizedLangName = getLocalizedLangName(lang, prefs.uiLang);
  const navigate = useNavigate();
  const speech = useSpeechPlayback();

  const savedPlacement = usePlacementResult(lang);
  const levelAudits = useLevelAudits(lang);
  const [savedDraft, setSavedDraft] = useState<PlacementDraftSession | null>(() =>
    readPlacementDraft(lang),
  );

  // Active session state
  const [phase, setPhase] = useState<"hub" | "loading" | "error" | "testing" | "result">("hub");
  const [activeMode, setActiveMode] = useState<PlacementTestMode>("adaptive");
  const [activeTargetLevel, setActiveTargetLevel] = useState<number | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Question pools & sequence
  const [adaptivePool, setAdaptivePool] = useState<PlacementQuestion[]>([]);
  const [askedQuestions, setAskedQuestions] = useState<PlacementQuestion[]>([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [typedValue, setTypedValue] = useState("");
  const [pickedTileIndices, setPickedTileIndices] = useState<number[]>([]);
  const [showHint, setShowHint] = useState(false);

  const startTimeRef = useRef<number | null>(null);
  const [outcome, setOutcome] = useState<CompletedOutcome | null>(null);
  const [savedWrongCount, setSavedWrongCount] = useState(0);
  const [showMistakesList, setShowMistakesList] = useState(false);

  useEffect(() => {
    const syncDraft = () => setSavedDraft(readPlacementDraft(lang));
    syncDraft();
    window.addEventListener(PLACEMENT_EVENT, syncDraft);
    window.addEventListener("lugha-sync", syncDraft);
    return () => {
      window.removeEventListener(PLACEMENT_EVENT, syncDraft);
      window.removeEventListener("lugha-sync", syncDraft);
    };
  }, [lang]);

  // Auto-save active test session permanently on every question & answer so user can resume even after a year!
  useEffect(() => {
    if (phase !== "testing" || askedQuestions.length === 0) return;
    savePlacementDraft({
      lang,
      mode: activeMode,
      ...(typeof activeTargetLevel === "number" ? { targetLevel: activeTargetLevel } : {}),
      adaptivePool,
      askedQuestions,
      stepIdx,
      answers,
      startedAt: startTimeRef.current ?? Date.now(),
      updatedAt: Date.now(),
    });
  }, [phase, lang, activeMode, activeTargetLevel, adaptivePool, askedQuestions, stepIdx, answers]);

  const totalQuestions =
    activeMode === "adaptive"
      ? Math.min(ADAPTIVE_TOTAL_QUESTIONS, Math.max(askedQuestions.length, adaptivePool.length))
      : askedQuestions.length;

  const currentQuestion = askedQuestions[stepIdx];
  const currentSkill: PlacementSkill = currentQuestion?.skill ?? "nuance";
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const isCurrentCorrect = currentQuestion
    ? isPlacementAnswerCorrect(currentQuestion, currentAnswer)
    : false;
  const isCurrentDontKnow = currentAnswer === DONT_KNOW_VALUE;

  const answeredSoFar = askedQuestions.filter((q) => Boolean(answers[q.id]) && (q.id !== currentQuestion?.id || submitted));
  const liveEstimate =
    activeMode === "adaptive"
      ? estimateAdaptiveAbility(answeredSoFar, answers)
      : null;

  const progressPct =
    totalQuestions > 0
      ? Math.round(((stepIdx + (submitted ? 1 : 0)) / totalQuestions) * 100)
      : 0;

  const resetQuestionUi = () => {
    setSubmitted(false);
    setTypedValue("");
    setPickedTileIndices([]);
    setShowHint(false);
    stopAllSpeech();
  };

  const launchSession = async (mode: PlacementTestMode, targetLevel?: number) => {
    stopAllSpeech();
    setActiveMode(mode);
    setActiveTargetLevel(mode === "level" ? clampLevel(targetLevel ?? 0) : undefined);
    setLoadError(null);
    setOutcome(null);
    setSavedWrongCount(0);
    setShowMistakesList(false);
    setAnswers({});
    setStepIdx(0);
    resetQuestionUi();
    setPhase("loading");

    try {
      const seed = createFreshPlacementSeed();
      const payload = await fetchPlacementTestSession({
        lang,
        mode,
        level: mode === "level" ? clampLevel(targetLevel ?? 0) : undefined,
        seed,
      });

      if (!payload.questions || payload.questions.length === 0) {
        throw new Error("لم تتوفر أسئلة للاختبار حالياً");
      }

      if (mode === "adaptive") {
        const pool = payload.questions;
        const firstQ = pickNextAdaptiveQuestion(pool, [], {}) ?? pool[0];
        setAdaptivePool(pool);
        setAskedQuestions([firstQ]);
      } else {
        setAdaptivePool([]);
        setAskedQuestions(payload.questions);
      }

      startTimeRef.current = Date.now();
      setPhase("testing");
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "تعذر تحميل أسئلة الاختبار");
      setPhase("error");
    }
  };

  const handleResumeDraft = () => {
    const draft = readPlacementDraft(lang);
    if (!draft) return;
    stopAllSpeech();
    setActiveMode(draft.mode);
    setActiveTargetLevel(draft.targetLevel);
    setAdaptivePool(draft.adaptivePool ?? []);
    setAskedQuestions(draft.askedQuestions);
    const safeIdx = Math.max(0, Math.min(draft.askedQuestions.length - 1, draft.stepIdx));
    setStepIdx(safeIdx);
    setAnswers(draft.answers ?? {});
    const qAtStep = draft.askedQuestions[safeIdx];
    const alreadyAnswered = Boolean(qAtStep && draft.answers?.[qAtStep.id]);
    setSubmitted(alreadyAnswered);
    setTypedValue(
      alreadyAnswered && qAtStep && draft.answers[qAtStep.id] !== DONT_KNOW_VALUE
        ? draft.answers[qAtStep.id]
        : "",
    );
    setPickedTileIndices([]);
    setShowHint(false);
    setOutcome(null);
    startTimeRef.current = draft.startedAt || Date.now();
    setPhase("testing");
  };

  const handleReturnToHub = () => {
    stopAllSpeech();
    if (phase === "testing" && askedQuestions.length > 0) {
      toast.success(`تم حفظ تقدّمك عند السؤال ${stepIdx + 1}`, {
        description: "يمكنك إكمال الاختبار من نفس النقطة في أي وقت لاحقاً",
      });
    }
    setSavedDraft(readPlacementDraft(lang));
    setPhase("hub");
    setOutcome(null);
    resetQuestionUi();
  };

  const commitAnswer = (rawVal: string) => {
    if (!currentQuestion || submitted) return;
    const clean = rawVal.trim();
    if (!clean) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: clean }));
    setSubmitted(true);
    stopAllSpeech();
  };

  const handlePickTile = (tileIndex: number) => {
    if (submitted) return;
    setPickedTileIndices((prev) =>
      prev.includes(tileIndex) ? prev.filter((i) => i !== tileIndex) : [...prev, tileIndex],
    );
  };

  const handleSubmitReorder = () => {
    if (!currentQuestion?.scrambledWords || submitted) return;
    if (pickedTileIndices.length !== currentQuestion.scrambledWords.length) return;
    const joiner = NON_SPACED_RE.test(currentQuestion.answer) ? "" : " ";
    const assembled = pickedTileIndices
      .map((i) => currentQuestion.scrambledWords![i])
      .join(joiner);
    commitAnswer(assembled);
  };

  const handleSubmitTyping = () => {
    if (submitted || !typedValue.trim()) return;
    commitAnswer(typedValue);
  };

  const finalizeSession = (finalAsked: PlacementQuestion[], finalAnswers: Record<string, string>) => {
    const elapsedSec = startTimeRef.current
      ? Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
      : undefined;

    let completed: CompletedOutcome;
    if (activeMode === "level" && typeof activeTargetLevel === "number") {
      const audit = computeLevelAuditOutcome(
        lang,
        activeTargetLevel,
        finalAsked,
        finalAnswers,
        elapsedSec,
      );
      saveLevelAuditRecord(
        lang,
        activeTargetLevel,
        audit.result.score,
        audit.result.total,
        audit.passed,
      );
      completed = {
        mode: "level",
        targetLevel: activeTargetLevel,
        passed: audit.passed,
        pct: audit.pct,
        recommendedPathLevel: audit.recommendedPathLevel,
        result: audit.result,
        wrongQuestions: audit.wrongQuestions,
      };
    } else {
      const adaptive = computeAdaptivePlacementOutcome(
        lang,
        finalAsked,
        finalAnswers,
        elapsedSec,
      );
      savePlacementResult(adaptive.result);
      completed = {
        mode: activeMode === "full" ? "full" : "adaptive",
        recommendedPathLevel: adaptive.result.level,
        result: adaptive.result,
        wrongQuestions: adaptive.wrongQuestions,
      };
    }

    let addedToReview = 0;
    for (const wq of completed.wrongQuestions) {
      addOrUpdateReviewItem(
        {
          kind: wq.kind,
          target: wq.reviewDraft.target,
          meaningAr: wq.reviewDraft.meaningAr,
          pron: wq.reviewDraft.pron,
          lang,
          sourceType: "path",
          sourceLabelAr:
            activeMode === "level" && typeof activeTargetLevel === "number"
              ? `تدقيق مستوى ${CEFR_LEVELS[activeTargetLevel].code}`
              : `تحديد المستوى الذكي (${wq.cefrCode})`,
          sourceUrl: "/placement",
        },
        { asMistake: true },
      );
      addedToReview += 1;
    }

    clearPlacementDraft(lang);
    setSavedDraft(null);
    setSavedWrongCount(addedToReview);
    setOutcome(completed);
    setPhase("result");
  };

  const handleNext = () => {
    if (!submitted) return;
    stopAllSpeech();

    if (activeMode === "adaptive") {
      if (askedQuestions.length < ADAPTIVE_TOTAL_QUESTIONS) {
        const nextQ = pickNextAdaptiveQuestion(adaptivePool, askedQuestions, answers);
        if (nextQ) {
          setAskedQuestions((prev) => [...prev, nextQ]);
          setStepIdx((prev) => prev + 1);
          resetQuestionUi();
          return;
        }
      }
      finalizeSession(askedQuestions, answers);
      return;
    }

    // Level audit mode (sequential 12 balanced questions)
    if (stepIdx + 1 < askedQuestions.length) {
      setStepIdx((prev) => prev + 1);
      resetQuestionUi();
      return;
    }
    finalizeSession(askedQuestions, answers);
  };

  const handleApplyAndStart = (targetLvl: number) => {
    const clamped = clampLevel(targetLvl);
    applyPlacementToPath(lang, clamped);
    const locLevel = getLocalizedCefrLevel(clamped, prefs.uiLang);
    toast.success(`تم تفعيل المستوى ${locLevel.code} (${locLevel.name})`, {
      description: "تقدّمك السابق محفوظ بالكامل دون أي حذف",
    });
    navigate("/learn");
  };

  const renderClozePrompt = (q: PlacementQuestion) => {
    const parts = q.prompt.split("______");
    if (parts.length < 2) {
      return (
        <p dir="auto" className="text-lg font-bold leading-relaxed text-foreground">
          {q.prompt}
        </p>
      );
    }
    return (
      <p dir="auto" className="text-lg font-bold leading-relaxed text-foreground">
        {parts[0]}
        <span
          className={cn(
            "mx-1.5 inline-block min-w-[76px] rounded-lg border px-2.5 py-0.5 text-center font-display text-base transition",
            submitted
              ? isCurrentCorrect
                ? "border-success bg-success/15 text-success"
                : "border-primary bg-primary/15 text-primary"
              : "border-dashed border-primary/60 bg-primary/8 text-primary",
          )}
        >
          {submitted ? q.answer : "______"}
        </span>
        {parts.slice(1).join("______")}
      </p>
    );
  };

  const adaptivePhase = activeMode === "adaptive" ? getAdaptivePhaseInfo(stepIdx) : null;

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-16 pt-5 sm:px-6">
      {/* Compact Header */}
      <header className="flex items-center justify-between gap-3">
        {phase === "testing" ? (
          <Button
            variant="secondary"
            size="icon"
            className="size-11 shrink-0 rounded-full"
            onClick={handleReturnToHub}
            aria-label="العودة لاختيار الاختبار"
          >
            <ChevronRight />
          </Button>
        ) : (
          <Button asChild variant="secondary" size="icon" className="size-11 shrink-0 rounded-full">
            <Link to="/learn" aria-label="العودة إلى المسار" onClick={() => stopAllSpeech()}>
              <ChevronRight />
            </Link>
          </Button>
        )}

        <div className="min-w-0 flex-1 text-center">
          <h1 className="truncate text-base font-bold leading-tight">
            {phase === "testing" && activeMode === "level" && typeof activeTargetLevel === "number"
              ? `تدقيق مستوى ${CEFR_LEVELS[activeTargetLevel].code}`
              : phase === "testing" && activeMode === "full"
                ? `الاختبار الشامل (${FULL_TOTAL_QUESTIONS} سؤال)`
                : phase === "testing" && activeMode === "adaptive"
                  ? "الاختبار العشوائي الذكي"
                  : "تحديد المستوى وتدقيق المراحل"}
          </h1>
          <p className="truncate text-xs text-muted-foreground">
            {langInfo.flag} {localizedLangName} · معيار CEFR (A1–C2)
          </p>
        </div>

        {phase === "testing" ? (
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => launchSession(activeMode, activeTargetLevel)}
              title="إعادة الاختبار من البداية"
              aria-label="إعادة الاختبار من البداية"
              className="grid size-10 place-items-center rounded-full border border-border bg-card text-muted-foreground transition hover:text-foreground active:scale-95"
            >
              <RotateCcw className="size-4" />
            </button>
            <span className="font-display grid h-10 min-w-12 place-items-center rounded-full border border-border bg-card px-2.5 text-xs font-bold tabular-nums">
              {totalQuestions > 0 ? `${stepIdx + 1}/${totalQuestions}` : "…"}
            </span>
          </div>
        ) : (
          <span className="font-display grid h-11 min-w-12 shrink-0 place-items-center rounded-full border border-border bg-card px-3 text-xs font-bold tabular-nums">
            {phase === "result" ? "النتيجة" : "A1–C2"}
          </span>
        )}
      </header>

      {/* ==================== HUB (MODE PICKER) ==================== */}
      {phase === "hub" && (
        <section className="mt-6 space-y-6 animate-rise">
          {/* Saved In-Progress Test Resume Banner (Persists Forever) */}
          {savedDraft && (
            <div className="surface rounded-3xl border-primary/40 bg-primary/[0.04] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-primary">
                    اختبار محفوظ قيد التقدّم · محفوظ تلقائياً لحسابك
                  </p>
                  <h2 className="mt-1 text-base font-extrabold text-foreground">
                    {savedDraft.mode === "level" && typeof savedDraft.targetLevel === "number"
                      ? `تدقيق مستوى ${CEFR_LEVELS[savedDraft.targetLevel].code}`
                      : savedDraft.mode === "full"
                        ? `الاختبار الشامل الكامل (${savedDraft.askedQuestions.length} سؤال)`
                        : "الاختبار العشوائي الذكي لتحديد المستوى"}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    توقّفت عند السؤال {savedDraft.stepIdx + 1} من{" "}
                    {savedDraft.mode === "adaptive"
                      ? ADAPTIVE_TOTAL_QUESTIONS
                      : savedDraft.askedQuestions.length}{" "}
                    · {Object.keys(savedDraft.answers ?? {}).length} إجابة محفوظة
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  className="h-11 flex-1 rounded-2xl text-xs font-bold whitespace-nowrap sm:text-sm"
                  onClick={handleResumeDraft}
                >
                  أكمل من حيث توقفت (السؤال {savedDraft.stepIdx + 1})
                </Button>
                <Button
                  variant="secondary"
                  className="h-11 rounded-2xl px-4 text-xs font-bold whitespace-nowrap"
                  onClick={() => {
                    clearPlacementDraft(lang);
                    setSavedDraft(null);
                    launchSession(savedDraft.mode, savedDraft.targetLevel);
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  إعادة من البداية
                </Button>
              </div>
            </div>
          )}

          {/* Primary Hero: Smart Adaptive Randomized Placement Test */}
          <div className="hero-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-start gap-3.5">
              <div className="grid size-13 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
                <Compass className="size-7" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-primary">
                  الاختبار الشامل الموصى به · بنك 108 سؤالاً معاير دولياً
                </p>
                <h2 className="mt-1 text-lg font-extrabold leading-snug sm:text-xl">
                  الاختبار العشوائي الذكي لتحديد مستواك بدقة
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  يسحب أسئلة جديدة عشوائياً في كل محاولة ويتكيّف تلقائياً مع إجاباتك عبر{" "}
                  <b className="text-foreground">3 مراحل قياس</b> (المعايرة الأولية ← تحديد الحدود ←
                  التدقيق النهائي) ليكشف مستواك الفعلي دون تضخيم أو حظ.
                </p>
              </div>
            </div>

            {/* 3-Stage Mini Stepper */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { num: "1", title: "معايرة أولية", sub: "6 أسئلة" },
                { num: "2", title: "تحديد الحدود", sub: "10 أسئلة متكيفة" },
                { num: "3", title: "تدقيق نهائي", sub: "8 أسئلة تثبيت" },
              ].map((st) => (
                <div
                  key={st.num}
                  className="rounded-2xl border border-border/70 bg-background/70 px-3 py-2.5 text-center"
                >
                  <p className="font-display text-xs font-extrabold text-primary tabular-nums">
                    المرحلة {st.num}
                  </p>
                  <p className="mt-0.5 text-xs font-bold leading-tight">{st.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">{st.sub}</p>
                </div>
              ))}
            </div>

            {/* 6 Skills clean inline legend */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] font-medium text-muted-foreground">
              {SKILL_ORDER.map((sk, idx) => (
                <span key={sk} className="inline-flex items-center gap-1">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{PLACEMENT_SKILL_LABELS[sk]}</span>
                </span>
              ))}
            </div>

            <div className="mt-5 grid gap-2.5">
              <Button
                size="lg"
                className="h-13 w-full rounded-2xl text-sm font-bold whitespace-nowrap sm:text-base"
                onClick={() => launchSession("full")}
              >
                <Target className="size-4.5" />
                الاختبار الشامل الدقيق ({FULL_TOTAL_QUESTIONS} سؤال — كل المستويات)
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 w-full rounded-2xl text-xs font-bold whitespace-nowrap sm:text-sm"
                onClick={() => launchSession("adaptive")}
              >
                <Shuffle className="size-4" />
                الاختبار العشوائي الذكي السريع (24 سؤالاً)
              </Button>
            </div>
            <p className="mt-2.5 text-center text-[11px] text-muted-foreground">
              تقدر تخرج بأي وقت وترجع تكمل من نفس السؤال، أو تعيد الاختبار من البداية، ومعاك زر «لا أعلم» بكل سؤال.
            </p>

            {savedPlacement && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/70 bg-background/60 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <Gauge className="size-4 text-primary" />
                  <span className="text-muted-foreground">آخر تحديد مستوى محفوظ:</span>
                  <strong className="font-display font-extrabold text-foreground">
                    {savedPlacement.subBand ?? savedPlacement.cefrCode}
                  </strong>
                  {typeof savedPlacement.confidence === "number" && (
                    <span className="text-muted-foreground tabular-nums">
                      · دقة {savedPlacement.confidence}%
                    </span>
                  )}
                </div>
                <Link
                  to="/learn"
                  className="font-bold text-primary hover:underline whitespace-nowrap"
                >
                  متابعة المسار ←
                </Link>
              </div>
            )}
          </div>

          {/* Dedicated Per-Level Verification / Audit Section */}
          <div className="space-y-3">
            <div className="flex items-end justify-between gap-2 px-1">
              <div>
                <h2 className="text-base font-extrabold leading-tight">
                  اختبر ودقّق مستوى محدداً (A1–C2)
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  اختر أي مستوى تظن أنك تتقنه للدخول في اختبار تدقيق مخصص له من 12 سؤالاً في المهارات
                  الست (الاجتياز عند 75% فأكثر).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CEFR_LEVELS.map((lvl, idx) => {
                const loc = getLocalizedCefrLevel(idx, prefs.uiLang);
                const audit = levelAudits[idx];
                return (
                  <button
                    key={lvl.code}
                    type="button"
                    onClick={() => launchSession("level", idx)}
                    className={cn(
                      "surface group flex items-center gap-3.5 rounded-2xl p-4 text-start transition hover:border-primary/50 hover:shadow-md active:scale-[0.99]",
                      audit?.passed && "border-success/40 bg-success/[0.03]",
                    )}
                  >
                    <div
                      className={cn(
                        "font-display grid size-13 shrink-0 place-items-center rounded-2xl text-lg font-black transition",
                        audit?.passed
                          ? "bg-success/15 text-success"
                          : "bg-primary/12 text-primary group-hover:bg-primary group-hover:text-primary-foreground",
                      )}
                    >
                      {lvl.code}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-extrabold text-foreground">
                          {loc.name}
                        </span>
                        {audit?.passed ? (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-success tabular-nums whitespace-nowrap">
                            <CheckCircle2 className="size-3.5" />
                            مجتاز {audit.bestPct}%
                          </span>
                        ) : audit ? (
                          <span className="shrink-0 text-[11px] font-semibold text-muted-foreground tabular-nums whitespace-nowrap">
                            أفضل: {audit.bestPct}%
                          </span>
                        ) : (
                          <span className="shrink-0 text-[11px] font-semibold text-primary whitespace-nowrap">
                            دقّق الآن
                          </span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                        {LEVEL_BRIEF_AR[idx]}
                      </p>
                      <p className="mt-1.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                        12 سؤالاً عشوائياً · 6 مهارات · النجاح ≥ 75%
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ==================== LOADING ==================== */}
      {phase === "loading" && (
        <div className="surface mt-8 rounded-3xl p-8 text-center animate-rise">
          <div className="mx-auto size-9 animate-spin rounded-full border-3 border-primary border-t-transparent" />
          <p className="mt-3.5 text-sm font-bold text-foreground">
            {activeMode === "level" && typeof activeTargetLevel === "number"
              ? `جارِ سحب أسئلة اختبار مستوى ${CEFR_LEVELS[activeTargetLevel].code} عشوائياً…`
              : "جارِ تجهيز الاختبار العشوائي التكيّفي في 6 مهارات…"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            تُختار أسئلة جديدة ومتوازنة في كل محاولة لقياس حقيقي ودقيق.
          </p>
        </div>
      )}

      {/* ==================== ERROR ==================== */}
      {phase === "error" && (
        <div role="alert" className="surface mt-8 rounded-3xl p-6 text-center animate-rise">
          <p className="text-sm font-bold text-foreground">تعذر تحميل أسئلة الاختبار</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {loadError || "تأكد من الاتصال وحاول مرة أخرى."}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button
              className="h-11 rounded-xl px-5"
              onClick={() => launchSession(activeMode, activeTargetLevel)}
            >
              إعادة المحاولة
            </Button>
            <Button variant="secondary" className="h-11 rounded-xl px-5" onClick={handleReturnToHub}>
              العودة للقائمة
            </Button>
          </div>
        </div>
      )}

      {/* ==================== ACTIVE TEST ==================== */}
      {phase === "testing" && currentQuestion && (
        <section className="mt-4 space-y-4 animate-rise">
          {/* Stage Progress & Live Adaptive Bar */}
          <div className="surface rounded-2xl p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              {activeMode === "adaptive" && adaptivePhase ? (
                <>
                  <span className="font-bold text-foreground">{adaptivePhase.titleAr}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {liveEstimate && answeredSoFar.length >= 2
                      ? `المسار التقديري: ${CEFR_LEVELS[liveEstimate.estimatedLevel].code} · ثقة ${liveEstimate.confidence}%`
                      : adaptivePhase.descAr}
                  </span>
                </>
              ) : activeMode === "full" ? (
                <>
                  <span className="font-bold text-foreground">
                    الاختبار الشامل ({totalQuestions} سؤال) · يُحفظ تقدّمك تلقائياً
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {progressPct}% مكتمل
                  </span>
                </>
              ) : (
                <>
                  <span className="font-bold text-foreground">
                    {stepIdx < 6
                      ? "الجولة 1: قياس المهارات الست"
                      : "الجولة 2: تأكيد الإتقان الشامل"}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    هدف الاجتياز: {Math.ceil(totalQuestions * LEVEL_AUDIT_PASS_RATIO)}/{totalQuestions} (75%)
                  </span>
                </>
              )}
            </div>

            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-bar transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {activeMode === "adaptive" && (
              <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                <span className={cn(adaptivePhase?.phaseNum === 1 && "font-bold text-primary")}>
                  1. المعايرة
                </span>
                <span className={cn(adaptivePhase?.phaseNum === 2 && "font-bold text-primary")}>
                  2. الحدود الدقيقة
                </span>
                <span className={cn(adaptivePhase?.phaseNum === 3 && "font-bold text-primary")}>
                  3. التدقيق النهائي
                </span>
              </div>
            )}
          </div>

          {/* Question Card */}
          <div key={currentQuestion.id} className="surface rounded-3xl p-5 sm:p-6">
            {/* Skill & CEFR Metadata Line (clean inline text, no pill clutter) */}
            <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-primary">
                {(() => {
                  const Icon = SKILL_ICON[currentSkill];
                  return <Icon className="size-4 shrink-0" aria-hidden="true" />;
                })()}
                <span>{PLACEMENT_SKILL_LABELS[currentSkill]}</span>
                {currentQuestion.posTag && (
                  <span className="font-normal text-muted-foreground">
                    · {currentQuestion.posTag}
                  </span>
                )}
              </div>
              <span className="font-display font-extrabold text-muted-foreground tabular-nums">
                {currentQuestion.cefrCode}
              </span>
            </div>

            {currentQuestion.instructionAr && (
              <p className="mt-3.5 text-xs font-semibold text-muted-foreground">
                {currentQuestion.instructionAr}
              </p>
            )}

            {/* Skill-Specific Prompt Rendering */}
            <div className="mt-3">
              {/* LISTENING SKILL */}
              {currentSkill === "listening" && (
                <div className="rounded-2xl border border-primary/25 bg-primary/[0.04] p-4 text-center">
                  <p className="text-xs text-muted-foreground">
                    استمع للجملة بتركيز قبل اختيار المعنى الصحيح
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <Button
                      type="button"
                      className="h-11 rounded-xl px-5 font-bold whitespace-nowrap"
                      onClick={() =>
                        speech.isPlaying
                          ? stopAllSpeech()
                          : speak(currentQuestion.audioText || currentQuestion.prompt, lang, 0.96)
                      }
                    >
                      {speech.isPlaying ? (
                        <>
                          <Square className="size-4 fill-current" />
                          إيقاف
                        </>
                      ) : (
                        <>
                          <Volume2 className="size-4" />
                          استمع للجملة
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-11 rounded-xl px-4 text-xs font-bold whitespace-nowrap"
                      onClick={() =>
                        speak(currentQuestion.audioText || currentQuestion.prompt, lang, 0.75)
                      }
                    >
                      استماع بطيء 0.75×
                    </Button>
                  </div>
                  {submitted && (
                    <div className="mt-3 border-t border-border/60 pt-3 text-start">
                      <p dir="auto" className="text-sm font-bold text-foreground">
                        {currentQuestion.prompt}
                      </p>
                      {currentQuestion.pron && (
                        <p data-no-ui-translate="true" className="mt-1 text-xs text-muted-foreground">{currentQuestion.pron}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* READING SKILL */}
              {currentSkill === "reading" && (
                <div className="space-y-3">
                  {currentQuestion.passage && (
                    <div className="rounded-2xl border border-border bg-muted/40 p-4">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-muted-foreground">
                          النص للقراءة
                        </span>
                        {currentQuestion.audioText && (
                          <button
                            type="button"
                            onClick={() =>
                              speech.isPlaying
                                ? stopAllSpeech()
                                : speak(currentQuestion.audioText!, lang, 0.92)
                            }
                            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                          >
                            <Volume2 className="size-3.5" />
                            {speech.isPlaying ? "إيقاف" : "استماع"}
                          </button>
                        )}
                      </div>
                      <p dir="auto" className="text-sm leading-relaxed text-foreground sm:text-base">
                        {currentQuestion.passage}
                      </p>
                    </div>
                  )}
                  <p className="text-base font-extrabold leading-snug text-foreground">
                    {currentQuestion.prompt}
                  </p>
                </div>
              )}

              {/* CLOZE SKILL */}
              {currentSkill === "cloze" && (
                <div className="rounded-2xl border border-border bg-muted/35 p-4">
                  {renderClozePrompt(currentQuestion)}
                </div>
              )}

              {/* NUANCE SKILL */}
              {currentSkill === "nuance" && (
                <div className="rounded-2xl border border-border bg-muted/35 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p dir="auto" className="text-base font-bold leading-relaxed text-foreground sm:text-lg">
                      {currentQuestion.prompt}
                    </p>
                    {currentQuestion.audioText && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        className="size-10 shrink-0 rounded-xl"
                        onClick={() =>
                          speech.isPlaying
                            ? stopAllSpeech()
                            : speak(currentQuestion.audioText!, lang, 0.94)
                        }
                        aria-label="استماع للنطق"
                      >
                        <Volume2 className="size-4" />
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* REORDER SKILL */}
              {currentSkill === "reorder" && currentQuestion.scrambledWords && (
                <div className="space-y-3.5">
                  {currentQuestion.meaningCue && (
                    <div className="rounded-2xl border border-border bg-muted/35 px-4 py-3">
                      <span className="text-[11px] font-semibold text-muted-foreground">
                        المعنى المطلوب:
                      </span>
                      <p className="mt-0.5 text-sm font-bold text-foreground">
                        {currentQuestion.meaningCue}
                      </p>
                    </div>
                  )}

                  {/* Built sentence area */}
                  <div
                    dir="auto"
                    className={cn(
                      "min-h-[68px] rounded-2xl border-2 border-dashed p-3 transition",
                      submitted
                        ? isCurrentCorrect
                          ? "border-success bg-success/10"
                          : "border-destructive bg-destructive/10"
                        : "border-border bg-background",
                    )}
                  >
                    {pickedTileIndices.length === 0 ? (
                      <p className="py-2 text-center text-xs text-muted-foreground">
                        اضغط على الكلمات بالترتيب الصحيح لتكوين الجملة هنا
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {pickedTileIndices.map((tileIdx, pos) => (
                          <button
                            key={`${tileIdx}-${pos}`}
                            type="button"
                            disabled={submitted}
                            onClick={() => handlePickTile(tileIdx)}
                            className="rounded-xl border border-primary/40 bg-primary/10 px-3 py-1.5 text-sm font-bold text-foreground transition hover:bg-primary/20"
                          >
                            {currentQuestion.scrambledWords![tileIdx]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Available tiles */}
                  <div dir="auto" className="flex flex-wrap justify-center gap-2">
                    {currentQuestion.scrambledWords.map((word, idx) => {
                      const used = pickedTileIndices.includes(idx);
                      return (
                        <button
                          key={`${word}-${idx}`}
                          type="button"
                          disabled={submitted || used}
                          onClick={() => handlePickTile(idx)}
                          className={cn(
                            "min-h-11 rounded-xl border px-3.5 py-2 text-sm font-bold transition",
                            used
                              ? "border-border/50 bg-muted/50 text-muted-foreground/40"
                              : "border-border bg-card text-foreground hover:border-primary hover:bg-primary/5 active:scale-95",
                          )}
                        >
                          {word}
                        </button>
                      );
                    })}
                  </div>

                  {!submitted && (
                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        type="button"
                        className="h-11 flex-1 rounded-xl font-bold"
                        disabled={pickedTileIndices.length !== currentQuestion.scrambledWords.length}
                        onClick={handleSubmitReorder}
                      >
                        تحقق من الترتيب
                      </Button>
                      {pickedTileIndices.length > 0 && (
                        <Button
                          type="button"
                          variant="secondary"
                          className="h-11 rounded-xl px-4 text-xs font-bold"
                          onClick={() => setPickedTileIndices([])}
                        >
                          مسح
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TYPING SKILL */}
              {currentSkill === "typing" && (
                <div className="space-y-3.5">
                  <div className="rounded-2xl border border-border bg-muted/35 p-4">
                    {renderClozePrompt(currentQuestion)}
                    {currentQuestion.meaningCue && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        المعنى المطلوب:{" "}
                        <strong className="text-foreground">{currentQuestion.meaningCue}</strong>
                      </p>
                    )}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSubmitTyping();
                    }}
                    className="space-y-3"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        dir="auto"
                        autoComplete="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        disabled={submitted}
                        value={typedValue}
                        onChange={(e) => setTypedValue(e.target.value)}
                        placeholder="اكتب الكلمة المفقودة هنا…"
                        className="h-12 flex-1 rounded-xl border border-border bg-background px-4 text-base font-semibold outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-70"
                      />
                      {!submitted && (
                        <Button
                          type="submit"
                          className="h-12 shrink-0 rounded-xl px-5 font-bold whitespace-nowrap"
                          disabled={!typedValue.trim()}
                        >
                          تحقق
                        </Button>
                      )}
                    </div>

                    {!submitted && currentQuestion.hintText && (
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setShowHint((v) => !v)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                        >
                          <Lightbulb className="size-3.5" />
                          {showHint ? "إخفاء التلميح" : "تلميح الحرف الأول"}
                        </button>
                        {showHint && (
                          <span className="text-xs font-medium text-muted-foreground">
                            {currentQuestion.hintText}
                          </span>
                        )}
                      </div>
                    )}

                    {!submitted && currentQuestion.helperChips && currentQuestion.helperChips.length > 0 && (
                      <div className="pt-1">
                        <p className="mb-1.5 text-[11px] text-muted-foreground">
                          أو اختر من الكلمات المقترحة:
                        </p>
                        <div dir="auto" className="flex flex-wrap gap-2">
                          {currentQuestion.helperChips.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => setTypedValue(chip)}
                              className={cn(
                                "min-h-10 rounded-xl border px-3.5 py-1.5 text-sm font-semibold transition",
                                typedValue.trim().toLowerCase() === chip.toLowerCase()
                                  ? "border-primary bg-primary/12 text-primary"
                                  : "border-border bg-card text-foreground hover:border-primary/50",
                              )}
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </form>
                </div>
              )}

              {/* MULTIPLE CHOICE OPTIONS (cloze, listening, reading, nuance) */}
              {currentQuestion.options.length > 0 && (
                <div className="mt-4 space-y-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const isPicked = currentAnswer === opt;
                    const isCorrectOpt = opt.trim() === currentQuestion.answer.trim();
                    return (
                      <button
                        key={`${opt}-${idx}`}
                        type="button"
                        disabled={submitted}
                        onClick={() => commitAnswer(opt)}
                        dir="auto"
                        className={cn(
                          "flex min-h-13 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-start text-sm font-semibold transition",
                          !submitted &&
                            "border-border bg-card hover:border-primary/60 hover:bg-primary/[0.03] active:scale-[0.99]",
                          submitted &&
                            isCorrectOpt &&
                            "border-success bg-success/12 text-foreground",
                          submitted &&
                            isPicked &&
                            !isCorrectOpt &&
                            "border-destructive bg-destructive/10 text-foreground",
                          submitted &&
                            !isPicked &&
                            !isCorrectOpt &&
                            "border-border/60 bg-muted/30 text-muted-foreground opacity-70",
                        )}
                      >
                        <span className="leading-relaxed">{opt}</span>
                        {submitted && isCorrectOpt && (
                          <CheckCircle2 className="size-5 shrink-0 text-success" />
                        )}
                        {submitted && isPicked && !isCorrectOpt && (
                          <XCircle className="size-5 shrink-0 text-destructive" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* "I don't know" button on every question type so users are never forced to guess */}
              {!submitted && (
                <button
                  type="button"
                  onClick={() => commitAnswer(DONT_KNOW_VALUE)}
                  className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/35 px-4 py-2.5 text-xs font-bold text-muted-foreground transition hover:border-primary/50 hover:bg-muted/60 hover:text-foreground active:scale-[0.99]"
                >
                  <HelpCircle className="size-4 shrink-0" />
                  <span>لا أعلم — تخطَّ هذا السؤال وأظهر الإجابة الصحيحة</span>
                </button>
              )}
            </div>

            {/* Instant Feedback & Next Button */}
            {submitted && (
              <div
                className={cn(
                  "mt-5 rounded-2xl border p-4 animate-rise",
                  isCurrentCorrect
                    ? "border-success/40 bg-success/10"
                    : isCurrentDontKnow
                      ? "border-[#9E6E46]/40 bg-[#EFE3CC]/75"
                      : "border-destructive/35 bg-destructive/8",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isCurrentCorrect ? (
                      <CheckCircle2 className="size-5 shrink-0 text-success" />
                    ) : isCurrentDontKnow ? (
                      <HelpCircle className="size-5 shrink-0 text-[#9E6E46]" />
                    ) : (
                      <XCircle className="size-5 shrink-0 text-destructive" />
                    )}
                    <p className="text-sm font-extrabold">
                      {isCurrentCorrect
                        ? "إجابة دقيقة!"
                        : isCurrentDontKnow
                          ? "لا بأس — تعلّم الإجابة الصحيحة:"
                          : "الإجابة الصحيحة:"}
                    </p>
                  </div>
                  {currentQuestion.audioText && (
                    <button
                      type="button"
                      onClick={() => speak(currentQuestion.audioText!, lang, 0.92)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      <Volume2 className="size-3.5" />
                      نطق
                    </button>
                  )}
                </div>

                {!isCurrentCorrect && (
                  <p dir="auto" className="mt-1.5 text-sm font-bold text-foreground">
                    {currentQuestion.answer}
                  </p>
                )}

                {currentQuestion.explanationAr && (
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {currentQuestion.explanationAr}
                  </p>
                )}

                <Button
                  className="mt-4 h-12 w-full rounded-xl text-sm font-bold"
                  onClick={handleNext}
                >
                  {activeMode === "adaptive"
                    ? askedQuestions.length >= ADAPTIVE_TOTAL_QUESTIONS
                      ? "عرض نتيجة تحديد المستوى"
                      : "السؤال التالي"
                    : stepIdx + 1 >= askedQuestions.length
                      ? activeMode === "full"
                        ? "عرض نتيجة الاختبار الشامل"
                        : "عرض نتيجة تدقيق المستوى"
                      : "السؤال التالي"}
                  <ArrowLeft className="size-4" />
                </Button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ==================== RESULT REPORT ==================== */}
      {phase === "result" && outcome && (
        <section className="mt-6 space-y-5 animate-rise">
          {/* Primary Verdict Card */}
          <div className="hero-card rounded-3xl p-6 text-center">
            {outcome.mode === "level" && typeof outcome.targetLevel === "number" ? (
              <>
                <div
                  className={cn(
                    "mx-auto grid size-16 place-items-center rounded-2xl",
                    outcome.passed
                      ? "bg-success/15 text-success"
                      : "bg-amber-500/15 text-amber-600 dark:text-amber-400",
                  )}
                >
                  {outcome.passed ? (
                    <ShieldCheck className="size-9" />
                  ) : (
                    <Target className="size-9" />
                  )}
                </div>
                <p className="mt-3 text-xs font-bold text-muted-foreground">
                  نتيجة اختبار تدقيق مستوى {CEFR_LEVELS[outcome.targetLevel].code}
                </p>
                <h2 className="mt-1 text-2xl font-black">
                  {outcome.passed
                    ? `ممتاز! اجتزت مستوى ${CEFR_LEVELS[outcome.targetLevel].code}`
                    : `تحتاج تثبيت مهارات مستوى ${CEFR_LEVELS[outcome.targetLevel].code}`}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground tabular-nums">
                  النتيجة: <strong className="text-foreground">{outcome.pct}%</strong> (
                  {outcome.result.score}/{outcome.result.total}) · حد الاجتياز 75% ·{" "}
                  <Clock className="inline size-3.5" /> {formatDuration(outcome.result.elapsedSec)}
                </p>
              </>
            ) : (
              <>
                <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-primary/15 text-primary">
                  <Award className="size-9" />
                </div>
                <p className="mt-3 text-xs font-bold text-muted-foreground">
                  مستواك الفعلي المعاير دولياً في {localizedLangName}
                </p>
                <div className="mt-1 flex items-baseline justify-center gap-2.5">
                  <span className="font-display text-4xl font-black text-primary">
                    {outcome.result.subBand ?? outcome.result.cefrCode}
                  </span>
                  <span className="text-lg font-extrabold text-foreground">
                    {getLocalizedCefrLevel(outcome.result.level, prefs.uiLang).name}
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground tabular-nums sm:text-sm">
                  دقة القياس الإحصائي:{" "}
                  <strong className="text-foreground">{outcome.result.confidence ?? 90}%</strong> ·
                  إجابات صحيحة:{" "}
                  <strong className="text-foreground">
                    {outcome.result.score}/{outcome.result.total}
                  </strong>{" "}
                  · <Clock className="inline size-3.5" /> {formatDuration(outcome.result.elapsedSec)}
                </p>
              </>
            )}

            {/* Primary Actions */}
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <Button
                size="lg"
                className="h-12 flex-1 rounded-2xl text-sm font-bold"
                onClick={() => handleApplyAndStart(outcome.recommendedPathLevel)}
              >
                {outcome.mode === "level" && outcome.passed && (outcome.targetLevel ?? 0) < 5
                  ? `افتح المستوى التالي (${CEFR_LEVELS[outcome.recommendedPathLevel].code}) في المسار`
                  : outcome.mode === "level" && !outcome.passed
                    ? `تدرّب على ${CEFR_LEVELS[outcome.recommendedPathLevel].code} في المسار`
                    : `اعتماد مستوى ${CEFR_LEVELS[outcome.recommendedPathLevel].code} والبدء`}
              </Button>

              {outcome.mode === "level" &&
              outcome.passed &&
              typeof outcome.targetLevel === "number" &&
              outcome.targetLevel < 5 ? (
                <Button
                  size="lg"
                  variant="secondary"
                  className="h-12 rounded-2xl px-5 text-sm font-bold whitespace-nowrap"
                  onClick={() => launchSession("level", outcome.targetLevel! + 1)}
                >
                  دقّق {CEFR_LEVELS[outcome.targetLevel + 1].code} الآن
                </Button>
              ) : (
                <Button
                  size="lg"
                  variant="secondary"
                  className="h-12 rounded-2xl px-5 text-sm font-bold whitespace-nowrap"
                  onClick={() => launchSession(outcome.mode, outcome.targetLevel)}
                >
                  <RotateCcw className="size-4" />
                  اختبار بأسئلة جديدة
                </Button>
              )}
            </div>

            <button
              type="button"
              onClick={handleReturnToHub}
              className="mt-3 text-xs font-bold text-primary hover:underline"
            >
              العودة لاختيار مستوى آخر أو نوع اختبار آخر
            </button>
          </div>

          {/* 6-Band Breakdown (Adaptive & 100-question Full modes) */}
          {(outcome.mode === "adaptive" || outcome.mode === "full") && (
            <div className="surface rounded-3xl p-5">
              <h3 className="text-sm font-extrabold">توزيع أدائك عبر مستويات CEFR</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {outcome.mode === "full"
                  ? "يعرض هذا الجدول نتائجك الدقيقة في كل مستوى عبر الاختبار الشامل الكامل."
                  : "يعرض هذا الجدول المستويات التي اختبرها النظام التكيّفي لتحديد حدود قدراتك بدقة."}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {CEFR_LEVELS.map((lvl, idx) => {
                  const tot = outcome.result.perLevelTotal?.[idx] ?? 0;
                  const cor = outcome.result.perLevelCorrect[idx] ?? 0;
                  const pct = tot > 0 ? Math.round((cor / tot) * 100) : null;
                  const isPlaced = outcome.result.level === idx;
                  return (
                    <div
                      key={lvl.code}
                      className={cn(
                        "rounded-2xl border p-2.5 text-center",
                        isPlaced
                          ? "border-primary bg-primary/10"
                          : "border-border/70 bg-background/60",
                      )}
                    >
                      <p className="font-display text-sm font-black">{lvl.code}</p>
                      <p className="mt-1 text-xs font-bold tabular-nums">
                        {tot > 0 ? `${cor}/${tot}` : "—"}
                      </p>
                      <p className="text-[10px] text-muted-foreground tabular-nums">
                        {pct !== null ? `${pct}%` : "غير مطلوب"}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6-Skill Diagnostic Breakdown */}
          {outcome.result.skillStats && (
            <div className="surface rounded-3xl p-5">
              <h3 className="text-sm font-extrabold">تحليل المهارات اللغوية الست</h3>
              <div className="mt-4 space-y-3">
                {SKILL_ORDER.map((sk) => {
                  const stat = outcome.result.skillStats![sk];
                  if (!stat || stat.total === 0) return null;
                  const pct = Math.round((stat.correct / stat.total) * 100);
                  const Icon = SKILL_ICON[sk];
                  return (
                    <div key={sk} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-bold">
                          <Icon className="size-3.5 text-primary" />
                          {PLACEMENT_SKILL_LABELS[sk]}
                        </span>
                        <span className="font-bold tabular-nums text-muted-foreground">
                          {stat.correct}/{stat.total} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            pct >= 75
                              ? "bg-success"
                              : pct >= 50
                                ? "bg-primary"
                                : "bg-amber-500",
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mistakes Review Section */}
          {outcome.wrongQuestions.length > 0 && (
            <div className="surface rounded-3xl p-5">
              <button
                type="button"
                onClick={() => setShowMistakesList((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-start"
              >
                <div>
                  <h3 className="text-sm font-extrabold">
                    مراجعة الأخطاء ({outcome.wrongQuestions.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    تم حفظ {savedWrongCount} عنصراً تلقائياً في صفحة المراجعة لتتقنها لاحقاً.
                  </p>
                </div>
                {showMistakesList ? (
                  <ChevronUp className="size-5 shrink-0 text-muted-foreground" />
                ) : (
                  <ChevronDown className="size-5 shrink-0 text-muted-foreground" />
                )}
              </button>

              {showMistakesList && (
                <div className="mt-4 space-y-3 border-t border-border/70 pt-4">
                  {outcome.wrongQuestions.map((wq) => (
                    <div
                      key={wq.id}
                      className="rounded-2xl border border-border/70 bg-background/70 p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-muted-foreground">
                        <span className="font-bold">
                          {wq.cefrCode} · {PLACEMENT_SKILL_LABELS[wq.skill ?? "nuance"]}
                        </span>
                        {wq.audioText && (
                          <button
                            type="button"
                            onClick={() => speak(wq.audioText!, lang, 0.9)}
                            className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
                          >
                            <Volume2 className="size-3.5" />
                            نطق
                          </button>
                        )}
                      </div>
                      <p dir="auto" className="mt-1.5 font-bold text-foreground">
                        {wq.prompt}
                      </p>
                      <p className="mt-1 text-success font-bold">
                        الإجابة الصحيحة: <span dir="auto">{wq.answer}</span>
                      </p>
                      {wq.explanationAr && (
                        <p className="mt-1 leading-relaxed text-muted-foreground">
                          {wq.explanationAr}
                        </p>
                      )}
                    </div>
                  ))}
                  <Button asChild variant="secondary" className="h-11 w-full rounded-xl font-bold">
                    <Link to="/review">افتح صفحة المراجعة الذكية</Link>
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
