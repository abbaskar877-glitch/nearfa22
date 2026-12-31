import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Award,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileCheck2,
  Headphones,
  HelpCircle,
  Lightbulb,
  PenTool,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import {
  ALL_HSK_OFFICIAL_PAPERS,
  clearHskErrorLog,
  evaluateHskPaper,
  HSK12_FAQ_ITEMS,
  HSK12_QUICK_TRIALS,
  HSK_LEVEL_KEYS,
  HSK_PAPERS_CHANGE_EVENT,
  readHskAnalytics,
  readHskPaperAttempts,
  recordTrialQuestionOutcome,
  removeHskErrorEntry,
  resetHskAnalytics,
  saveHskPaperAttempt,
  type HskAnalyticsState,
  type HskInstantTrialSet,
  type HskLevelKey,
  type HskOfficialPaper,
  type HskOfficialQuestion,
  type HskPaperAttempt,
  type HskPaperEvaluationResult,
  type HskSectionKind,
} from "../../data/exams/banks/hskOfficialPapers";
import { cn } from "../../lib/utils";
import { playAudio, stopAudio, useAudioEngine } from "../../utils/audioEngine";

export type HskModalTab = "papers" | "trials12" | "faq12" | "analytics";

interface HskOfficialPapersModalProps {
  open: boolean;
  uid?: string | null;
  initialLevel?: HskLevelKey | "ALL";
  initialTab?: HskModalTab;
  onClose: () => void;
}

const SECTION_LABELS: Record<HskSectionKind, { ar: string; zh: string }> = {
  listening: { ar: "الاستماع", zh: "听力" },
  reading: { ar: "القراءة", zh: "阅读" },
  writing: { ar: "الكتابة", zh: "书写" },
};

export function HskOfficialPapersModal({
  open,
  uid,
  initialLevel = "ALL",
  initialTab = "papers",
  onClose,
}: HskOfficialPapersModalProps) {
  const [activeTab, setActiveTab] = useState<HskModalTab>(initialTab);
  const [selectedLevel, setSelectedLevel] = useState<HskLevelKey | "ALL">(initialLevel);
  const [mode, setMode] = useState<"exam" | "practice">("exam");
  const [activePaper, setActivePaper] = useState<HskOfficialPaper | null>(null);
  const [activeSectionFilter, setActiveSectionFilter] = useState<HskSectionKind | "all">("all");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [orderedTokensMap, setOrderedTokensMap] = useState<Record<string, number[]>>({});
  const [showTranscript, setShowTranscript] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState(0);
  const [audioRate, setAudioRate] = useState<0.85 | 1.0 | 1.15>(1.0);
  const [evaluation, setEvaluation] = useState<HskPaperEvaluationResult | null>(null);
  const [attempts, setAttempts] = useState<HskPaperAttempt[]>(() => readHskPaperAttempts(uid));
  const [analytics, setAnalytics] = useState<HskAnalyticsState>(() => readHskAnalytics(uid));

  // HSK 1 & 2 Instant Trial state
  const [trialLevelFilter, setTrialLevelFilter] = useState<"ALL" | "HSK 1" | "HSK 2">("ALL");
  const [activeTrial, setActiveTrial] = useState<HskInstantTrialSet | null>(null);
  const [trialIdx, setTrialIdx] = useState(0);
  const [trialAnswers, setTrialAnswers] = useState<Record<string, string>>({});
  const [trialLocked, setTrialLocked] = useState<Record<string, boolean>>({});
  const [trialFinished, setTrialFinished] = useState(false);

  // HSK 1 & 2 FAQ state
  const [faqFilter, setFaqFilter] = useState<"ALL" | "HSK 1" | "HSK 2">("ALL");
  const [openFaqIds, setOpenFaqIds] = useState<Record<string, boolean>>({
    "faq-1": true,
    "faq-2": true,
  });

  // Analytics Filters & Two-step Reset
  const [analyticsLevelFilter, setAnalyticsLevelFilter] = useState<HskLevelKey | "ALL">("ALL");
  const [analyticsSectionFilter, setAnalyticsSectionFilter] = useState<HskSectionKind | "all">("all");
  const [confirmResetStats, setConfirmResetStats] = useState(false);

  const audio = useAudioEngine();

  useEffect(() => {
    setSelectedLevel(initialLevel);
  }, [initialLevel, open]);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [initialTab, open]);

  useEffect(() => {
    const sync = () => {
      setAttempts(readHskPaperAttempts(uid));
      setAnalytics(readHskAnalytics(uid));
    };
    sync();
    window.addEventListener(HSK_PAPERS_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(HSK_PAPERS_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [uid]);

  useEffect(() => {
    if (!open) {
      stopAudio();
      setActivePaper(null);
      setEvaluation(null);
      setActiveTrial(null);
      setTrialFinished(false);
      setConfirmResetStats(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !activePaper || evaluation) return;
    if (mode !== "exam") return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, activePaper, evaluation, mode]);

  const filteredPapers = useMemo(() => {
    if (selectedLevel === "ALL") return ALL_HSK_OFFICIAL_PAPERS;
    return ALL_HSK_OFFICIAL_PAPERS.filter((p) => p.level === selectedLevel);
  }, [selectedLevel]);

  const filteredTrials = useMemo(() => {
    if (trialLevelFilter === "ALL") return HSK12_QUICK_TRIALS;
    return HSK12_QUICK_TRIALS.filter((t) => t.level === trialLevelFilter);
  }, [trialLevelFilter]);

  const filteredFaqs = useMemo(() => {
    if (faqFilter === "ALL") return HSK12_FAQ_ITEMS;
    return HSK12_FAQ_ITEMS.filter(
      (item) => item.levelTag === faqFilter || item.levelTag === "HSK 1 & 2",
    );
  }, [faqFilter]);

  const filteredErrorLog = useMemo(() => {
    return analytics.errorLog.filter((item) => {
      if (analyticsLevelFilter !== "ALL" && item.level !== analyticsLevelFilter) return false;
      if (analyticsSectionFilter !== "all" && item.section !== analyticsSectionFilter) return false;
      return true;
    });
  }, [analytics.errorLog, analyticsLevelFilter, analyticsSectionFilter]);

  const bestByPaper = useMemo(() => {
    const map = new Map<string, HskPaperAttempt>();
    for (const a of attempts) {
      const prev = map.get(a.paperId);
      if (!prev || a.totalScore > prev.totalScore) {
        map.set(a.paperId, a);
      }
    }
    return map;
  }, [attempts]);

  const visibleQuestions = useMemo(() => {
    if (!activePaper) return [];
    if (activeSectionFilter === "all") return activePaper.questions;
    return activePaper.questions.filter((q) => q.section === activeSectionFilter);
  }, [activePaper, activeSectionFilter]);

  if (!open) return null;

  const startPaper = (paper: HskOfficialPaper) => {
    stopAudio();
    setActiveTrial(null);
    setActivePaper(paper);
    setActiveSectionFilter("all");
    setCurrentIdx(0);
    setAnswers({});
    setOrderedTokensMap({});
    setShowTranscript({});
    setSecondsLeft(paper.durationMinutes * 60);
    setStartedAtMs(Date.now());
    setEvaluation(null);
  };

  const handleFinishPaper = () => {
    if (!activePaper) return;
    stopAudio();
    const elapsedSec = Math.max(1, Math.round((Date.now() - startedAtMs) / 1000));
    const res = evaluateHskPaper(activePaper, answers, mode, elapsedSec);
    saveHskPaperAttempt(res, uid, activePaper.questions);
    setEvaluation(res);
  };

  const startTrial = (trial: HskInstantTrialSet) => {
    stopAudio();
    setActivePaper(null);
    setEvaluation(null);
    setActiveTrial(trial);
    setTrialIdx(0);
    setTrialAnswers({});
    setTrialLocked({});
    setTrialFinished(false);
  };

  const selectTrialOption = (q: HskOfficialQuestion, opt: string) => {
    if (!activeTrial || trialLocked[q.id]) return;
    const isRight = opt === q.answer;
    setTrialAnswers((prev) => ({ ...prev, [q.id]: opt }));
    setTrialLocked((prev) => ({ ...prev, [q.id]: true }));
    recordTrialQuestionOutcome(activeTrial.level, q, opt, isRight, uid);
  };

  const toggleWordTile = (q: HskOfficialQuestion, tileIndex: number) => {
    const tiles = q.wordTiles ?? [];
    const curIndices = orderedTokensMap[q.id] ?? [];
    const nextIndices = curIndices.includes(tileIndex)
      ? curIndices.filter((idx) => idx !== tileIndex)
      : [...curIndices, tileIndex];
    setOrderedTokensMap((prev) => ({ ...prev, [q.id]: nextIndices }));
    const assembled = nextIndices.map((idx) => tiles[idx] ?? "").join("");
    setAnswers((prev) => ({ ...prev, [q.id]: assembled }));
  };

  const clearWordTiles = (qId: string) => {
    setOrderedTokensMap((prev) => ({ ...prev, [qId]: [] }));
    setAnswers((prev) => ({ ...prev, [qId]: "" }));
  };

  const currentQuestion = visibleQuestions[currentIdx] ?? visibleQuestions[0] ?? null;
  const currentTrialQ = activeTrial ? (activeTrial.questions[trialIdx] ?? activeTrial.questions[0]) : null;
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const totalAnsweredAll = analytics.totalCorrect + analytics.totalWrong;
  const totalCorrectPct =
    totalAnsweredAll > 0 ? Math.round((analytics.totalCorrect / totalAnsweredAll) * 100) : 0;
  const totalWrongPct = totalAnsweredAll > 0 ? 100 - totalCorrectPct : 0;

  return createPortal(
    <div
      dir="rtl"
      className="fixed inset-0 z-[130] flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="مركز اختبارات HSK الحقيقية والنماذج الرسمية"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-border bg-background shadow-2xl sm:rounded-3xl"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-extrabold text-foreground sm:text-base">
              {activePaper
                ? `${activePaper.level} · ${activePaper.title}`
                : activeTrial
                  ? `${activeTrial.level} · ${activeTrial.title}`
                  : "مركز اختبارات HSK الشامل (النماذج الرسمية · التجريبية · تحليل الأخطاء)"}
            </h2>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {activePaper
                ? `${activePaper.paperCode} · درجة الاجتياز: ${activePaper.passScore}/${activePaper.maxScore}`
                : activeTrial
                  ? "اختبار تجريبي بتصحيح فوري ونطق صيني وتفسير مباشر لكل إجابة"
                  : "اختبارات HSK 1–9 الرسمية · اختبارات تجريبية HSK 1 & 2 · الأسئلة الشائعة · إحصائيات الأخطاء"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {activePaper && !evaluation && mode === "exam" && (
              <span
                dir="ltr"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 py-1 font-display text-xs font-extrabold text-foreground tabular-nums"
              >
                <Clock className="size-3.5 text-primary" />
                {mins}:{secs}
              </span>
            )}
            {activePaper && (
              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  setActivePaper(null);
                  setEvaluation(null);
                }}
                className="h-8 shrink-0 rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground transition hover:bg-muted whitespace-nowrap"
              >
                قائمة النماذج
              </button>
            )}
            {activeTrial && (
              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  setActiveTrial(null);
                  setTrialFinished(false);
                }}
                className="h-8 shrink-0 rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground transition hover:bg-muted whitespace-nowrap"
              >
                قائمة التجريبية
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Top Navigation Tabs (hidden during active test/paper runner) */}
        {!activePaper && !activeTrial && (
          <nav
            aria-label="أقسام مركز HSK"
            className="flex items-center gap-1.5 overflow-x-auto border-b border-border bg-card/70 px-4 py-2 sm:px-6"
          >
            {(
              [
                {
                  id: "papers",
                  label: "الاختبارات الرسمية (1–9)",
                  icon: ShieldCheck,
                },
                {
                  id: "trials12",
                  label: "اختبارات تجريبية HSK 1 & 2",
                  icon: Sparkles,
                },
                {
                  id: "faq12",
                  label: "الأسئلة الشائعة (1–2)",
                  icon: HelpCircle,
                },
                {
                  id: "analytics",
                  label:
                    analytics.errorLog.length > 0
                      ? `تحليل الأخطاء والإحصائيات (${analytics.errorLog.length})`
                      : "تحليل الأخطاء والإحصائيات",
                  icon: BarChart3,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isSel = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    stopAudio();
                    setActiveTab(tab.id);
                  }}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold transition whitespace-nowrap",
                    isSel
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "border border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {!activePaper && !activeTrial && activeTab === "trials12" ? (
            /* ================= HSK 1 & 2 TRIAL QUIZZES CATALOG ================= */
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-primary/[0.04] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-foreground">
                    اختبارات تجريبية مخصصة لمستويي HSK 1 و HSK 2 مع تصحيح فوري
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    انقر على أي خيار ليظهر التقييم اللحظي (صحيح/خطأ)، النطق الصيني المعتمد، التشكيل بالبينيين، والشرح الدقيق لسبب الاختيار؛ وتُسجّل نتائجك مباشرة في لوحة تحليل الأخطاء.
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1 rounded-xl bg-muted p-1">
                  {(["ALL", "HSK 1", "HSK 2"] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setTrialLevelFilter(lvl)}
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-xs font-bold transition whitespace-nowrap",
                        trialLevelFilter === lvl
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {lvl === "ALL" ? `الكل (${HSK12_QUICK_TRIALS.length})` : lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {filteredTrials.map((trial) => (
                  <article
                    key={trial.id}
                    className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 transition hover:border-primary/45"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span dir="ltr" className="font-display font-extrabold text-primary">
                          {trial.level} · تصحيح فوري
                        </span>
                        <span className="tabular-nums">{trial.questions.length} أسئلة مركّزة</span>
                      </div>
                      <h4 className="mt-1.5 text-sm font-extrabold text-foreground">
                        {trial.title}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {trial.subtitle}
                      </p>
                      <p className="mt-2.5 border-t border-border/60 pt-2 text-[11px] font-semibold text-foreground/85">
                        المحاور: {trial.focusTags.join(" · ")}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => startTrial(trial)}
                      className="mt-3.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground transition active:scale-95"
                    >
                      <Play className="size-3.5 fill-current" />
                      <span>ابدأ الاختبار التجريبي الفوري</span>
                    </button>
                  </article>
                ))}
              </div>
            </div>
          ) : !activePaper && activeTrial ? (
            /* ================= ACTIVE HSK 1 & 2 INSTANT TRIAL RUNNER / REPORT ================= */
            trialFinished ? (
              (() => {
                const total = activeTrial.questions.length;
                const rightCount = activeTrial.questions.filter(
                  (q) => trialAnswers[q.id] === q.answer,
                ).length;
                const wrongCount = total - rightCount;
                const estScore = Math.round((rightCount / Math.max(1, total)) * 200);
                const acc = Math.round((rightCount / Math.max(1, total)) * 100);
                const passed = estScore >= 120;

                return (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-primary/35 bg-primary/[0.06] p-5 text-center">
                      <p className="text-xs font-bold text-muted-foreground">
                        النتيجة الفورية · {activeTrial.level} ({activeTrial.title})
                      </p>
                      <div className="mt-2 flex items-baseline justify-center gap-1.5" dir="ltr">
                        <span className="font-display text-4xl font-black text-primary tabular-nums">
                          {estScore}
                        </span>
                        <span className="font-display text-lg font-bold text-muted-foreground tabular-nums">
                          / 200
                        </span>
                      </div>
                      <p
                        className={cn(
                          "mt-2 text-sm font-extrabold",
                          passed ? "text-success" : "text-destructive",
                        )}
                      >
                        {passed
                          ? `اجتياز ممتاز (حد HSK 1/2 الرسمي: 120/200) · الدقة ${acc}%`
                          : `يحتاج مراجعة مركّزة (الحد الرسمي 120/200) · الدقة ${acc}%`}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs font-extrabold tabular-nums">
                        <span className="inline-flex items-center gap-1 text-success">
                          <CheckCircle2 className="size-4" />
                          صحيح: {rightCount}
                        </span>
                        <span className="inline-flex items-center gap-1 text-destructive">
                          <XCircle className="size-4" />
                          خطأ: {wrongCount}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <h4 className="text-xs font-extrabold text-muted-foreground">
                        مراجعة إجابات الاختبار التجريبي
                      </h4>
                      {activeTrial.questions.map((q) => {
                        const ua = trialAnswers[q.id];
                        const ok = ua === q.answer;
                        const k = `trial-rev-${q.id}`;
                        const playing = audio.isPlaying && audio.activeKey === k;
                        return (
                          <div
                            key={q.id}
                            className={cn(
                              "rounded-2xl border p-3.5 text-xs space-y-2",
                              ok ? "border-success/45 bg-success/5" : "border-destructive/45 bg-destructive/5",
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-muted-foreground">
                                سؤال {q.number} · {q.subPartLabel}
                              </span>
                              <span className={cn("font-extrabold", ok ? "text-success" : "text-destructive")}>
                                {ok ? "صحيح ✓" : "خطأ ✗"}
                              </span>
                            </div>
                            {q.audioScript && (
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-2.5">
                                <div className="min-w-0">
                                  <p dir="ltr" className="font-semibold text-foreground">
                                    {q.audioScript}
                                  </p>
                                  {q.audioPinyin && (
                                    <p dir="ltr" className="text-[11px] text-muted-foreground">
                                      {q.audioPinyin}
                                    </p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    playing
                                      ? stopAudio()
                                      : playAudio(q.audioScript!, {
                                          lang: "zh-CN",
                                          rate: 0.95,
                                          exactRate: true,
                                          key: k,
                                        })
                                  }
                                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary/12 px-2.5 py-1 font-bold text-primary"
                                >
                                  {playing ? <Square className="size-3" /> : <Volume2 className="size-3" />}
                                  <span>{playing ? "إيقاف" : "استماع"}</span>
                                </button>
                              </div>
                            )}
                            <p className="font-bold text-foreground">{q.prompt}</p>
                            <div className="space-y-0.5">
                              {!ok && (
                                <p className="text-destructive">
                                  إجابتك: <span dir="ltr" className="font-bold">{ua || "لم يُجب"}</span>
                                </p>
                              )}
                              <p className="text-success">
                                الإجابة الصحيحة: <span dir="ltr" className="font-bold">{q.answer}</span>
                              </p>
                              <p className="text-muted-foreground leading-relaxed">{q.explanation}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => startTrial(activeTrial)}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-primary text-xs font-extrabold text-primary-foreground"
                      >
                        <RotateCcw className="size-4" />
                        <span>إعادة الاختبار التجريبي</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTrial(null);
                          setTrialFinished(false);
                          setActiveTab("analytics");
                        }}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-card text-xs font-extrabold text-foreground"
                      >
                        <BarChart3 className="size-4 text-primary" />
                        <span>فتح لوحة تحليل الأخطاء</span>
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : (
              currentTrialQ && (
                <div className="space-y-4">
                  {/* Live Score Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3 text-xs">
                    <div className="flex flex-wrap items-center gap-3 font-extrabold tabular-nums">
                      <span className="text-foreground">
                        السؤال {trialIdx + 1} / {activeTrial.questions.length}
                      </span>
                      <span className="inline-flex items-center gap-1 text-success">
                        <CheckCircle2 className="size-3.5" />
                        صحيح:{" "}
                        {
                          activeTrial.questions.filter(
                            (q) => trialLocked[q.id] && trialAnswers[q.id] === q.answer,
                          ).length
                        }
                      </span>
                      <span className="inline-flex items-center gap-1 text-destructive">
                        <XCircle className="size-3.5" />
                        خطأ:{" "}
                        {
                          activeTrial.questions.filter(
                            (q) => trialLocked[q.id] && trialAnswers[q.id] !== q.answer,
                          ).length
                        }
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-[11px]" dir="ltr">
                      <span className="font-semibold text-muted-foreground">Speed:</span>
                      {([0.85, 1.0, 1.15] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setAudioRate(r)}
                          className={cn(
                            "rounded-md px-2 py-1 font-display font-bold tabular-nums",
                            audioRate === r
                              ? "bg-primary/15 text-primary"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {r}x
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Question Steps */}
                  <div className="flex flex-wrap gap-1.5">
                    {activeTrial.questions.map((q, idx) => {
                      const locked = Boolean(trialLocked[q.id]);
                      const ok = locked && trialAnswers[q.id] === q.answer;
                      const isCur = idx === trialIdx;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => {
                            stopAudio();
                            setTrialIdx(idx);
                          }}
                          className={cn(
                            "grid size-8 place-items-center rounded-lg border font-display text-xs font-bold tabular-nums transition",
                            isCur
                              ? "border-primary bg-primary text-primary-foreground"
                              : locked
                                ? ok
                                  ? "border-success/50 bg-success/12 text-success"
                                  : "border-destructive/50 bg-destructive/12 text-destructive"
                                : "border-border bg-card text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {q.number}
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Trial Question Card */}
                  <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5 text-xs">
                      <span className="font-extrabold text-primary">
                        {SECTION_LABELS[currentTrialQ.section].zh} · {currentTrialQ.subPartLabel}
                      </span>
                      <span className="font-display font-bold text-muted-foreground tabular-nums">
                        {activeTrial.level}
                      </span>
                    </div>

                    {currentTrialQ.audioScript && (
                      <div className="rounded-2xl border border-primary/30 bg-primary/[0.04] p-3.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                            <Headphones className="size-4 text-primary" />
                            <span>استمع للجملة الصينية ثم أجب فوراً</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const k = `trial-q-${currentTrialQ.id}`;
                              const isPlaying = audio.isPlaying && audio.activeKey === k;
                              if (isPlaying) {
                                stopAudio();
                              } else {
                                playAudio(currentTrialQ.audioScript!, {
                                  lang: "zh-CN",
                                  rate: audioRate,
                                  exactRate: true,
                                  key: k,
                                });
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-extrabold text-primary-foreground"
                          >
                            {audio.isPlaying && audio.activeKey === `trial-q-${currentTrialQ.id}` ? (
                              <>
                                <Square className="size-3.5" />
                                <span>إيقاف</span>
                              </>
                            ) : (
                              <>
                                <Play className="size-3.5 fill-current" />
                                <span>تشغيل الصوت</span>
                              </>
                            )}
                          </button>
                        </div>

                        {trialLocked[currentTrialQ.id] && (
                          <div className="rounded-xl border border-border bg-card p-3 space-y-1">
                            <p dir="ltr" className="text-sm font-bold text-foreground">
                              {currentTrialQ.audioScript}
                            </p>
                            {currentTrialQ.audioPinyin && (
                              <p dir="ltr" className="text-xs text-muted-foreground">
                                {currentTrialQ.audioPinyin}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-1">
                      <p dir="auto" className="text-base font-extrabold leading-relaxed text-foreground">
                        {currentTrialQ.prompt}
                      </p>
                      {currentTrialQ.promptPinyin && (
                        <p dir="ltr" className="text-xs text-muted-foreground">
                          {currentTrialQ.promptPinyin}
                        </p>
                      )}
                    </div>

                    <div className="grid gap-2">
                      {(currentTrialQ.options ?? []).map((opt) => {
                        const locked = Boolean(trialLocked[currentTrialQ.id]);
                        const picked = trialAnswers[currentTrialQ.id] === opt;
                        const isRightOpt = opt === currentTrialQ.answer;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={locked}
                            onClick={() => selectTrialOption(currentTrialQ, opt)}
                            className={cn(
                              "flex items-center gap-3 rounded-xl border p-3.5 text-start text-sm font-bold transition",
                              locked
                                ? isRightOpt
                                  ? "border-success bg-success/10 text-foreground"
                                  : picked
                                    ? "border-destructive bg-destructive/10 text-foreground"
                                    : "border-border bg-background/60 text-muted-foreground"
                                : "border-border bg-background text-foreground hover:border-primary/50",
                            )}
                          >
                            <span
                              className={cn(
                                "grid size-5 shrink-0 place-items-center rounded-full border text-[11px]",
                                locked && isRightOpt
                                  ? "border-success bg-success text-white"
                                  : locked && picked && !isRightOpt
                                    ? "border-destructive bg-destructive text-white"
                                    : "border-muted-foreground/45",
                              )}
                            >
                              {locked && isRightOpt ? (
                                <Check className="size-3" />
                              ) : locked && picked ? (
                                <X className="size-3" />
                              ) : null}
                            </span>
                            <span dir="auto" className="flex-1 leading-relaxed">
                              {opt}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Instant Correction Box */}
                    {trialLocked[currentTrialQ.id] && (
                      <div
                        className={cn(
                          "rounded-2xl border p-4 text-xs space-y-1.5",
                          trialAnswers[currentTrialQ.id] === currentTrialQ.answer
                            ? "border-success/50 bg-success/8"
                            : "border-destructive/50 bg-destructive/8",
                        )}
                      >
                        <div className="flex items-center gap-2 font-extrabold">
                          {trialAnswers[currentTrialQ.id] === currentTrialQ.answer ? (
                            <span className="inline-flex items-center gap-1.5 text-success">
                              <CheckCircle2 className="size-4" />
                              تصحيح فوري: إجابة صحيحة ✓
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-destructive">
                              <XCircle className="size-4" />
                              تصحيح فوري: إجابة خاطئة — الصحيح:{" "}
                              <span dir="ltr">{currentTrialQ.answer}</span>
                            </span>
                          )}
                        </div>
                        <p className="leading-relaxed text-foreground/90">
                          {currentTrialQ.explanation}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Trial Navigation Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={trialIdx <= 0}
                        onClick={() => {
                          stopAudio();
                          setTrialIdx((i) => Math.max(0, i - 1));
                        }}
                        className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-card px-3.5 text-xs font-bold text-foreground disabled:opacity-40"
                      >
                        <ChevronRight className="size-4" />
                        <span>السابق</span>
                      </button>
                      <button
                        type="button"
                        disabled={trialIdx >= activeTrial.questions.length - 1}
                        onClick={() => {
                          stopAudio();
                          setTrialIdx((i) => Math.min(activeTrial.questions.length - 1, i + 1));
                        }}
                        className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-card px-3.5 text-xs font-bold text-foreground disabled:opacity-40"
                      >
                        <span>التالي</span>
                        <ChevronLeft className="size-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        stopAudio();
                        setTrialFinished(true);
                      }}
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground shadow-xs"
                    >
                      <FileCheck2 className="size-4" />
                      <span>عرض التقرير النهائي</span>
                    </button>
                  </div>
                </div>
              )
            )
          ) : !activePaper && !activeTrial && activeTab === "faq12" ? (
            /* ================= HSK 1 & 2 FREQUENTLY ASKED QUESTIONS ================= */
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-foreground">
                    الأسئلة الشائعة حول اختبارات HSK 1 و HSK 2
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    كل ما يهمك عن نظام الدرجات الرسمي، ظهور البينيين، عدد تكرار المقاطع الصوتية، وصلاحية الشهادة.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1 rounded-xl bg-muted p-1">
                  {(["ALL", "HSK 1", "HSK 2"] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setFaqFilter(lvl)}
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-xs font-bold transition whitespace-nowrap",
                        faqFilter === lvl
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {lvl === "ALL" ? `الكل (${HSK12_FAQ_ITEMS.length})` : lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {filteredFaqs.map((item) => {
                  const expanded = Boolean(openFaqIds[item.id]);
                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-border bg-card overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenFaqIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                        }
                        className="flex w-full items-center justify-between gap-3 p-4 text-start transition hover:bg-muted/40"
                      >
                        <div className="min-w-0 space-y-1">
                          <span dir="ltr" className="inline-block font-display text-[11px] font-extrabold text-primary">
                            {item.levelTag}
                          </span>
                          <h4 className="text-sm font-extrabold leading-snug text-foreground">
                            {item.question}
                          </h4>
                        </div>
                        <ChevronDown
                          className={cn(
                            "size-4 shrink-0 text-muted-foreground transition-transform",
                            expanded ? "rotate-180 text-primary" : "",
                          )}
                        />
                      </button>

                      {expanded && (
                        <div className="border-t border-border/60 bg-background/50 px-4 py-3.5 space-y-2.5 text-xs">
                          <p className="leading-relaxed text-foreground/90">{item.answer}</p>
                          <div className="flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/[0.05] p-3">
                            <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
                            <p className="leading-relaxed font-semibold text-foreground">
                              <span className="font-extrabold text-primary">نصيحة الدرجة الكاملة: </span>
                              {item.proTip}
                            </p>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          ) : !activePaper && !activeTrial && activeTab === "analytics" ? (
            /* ================= HSK ERROR ANALYSIS & STATS DASHBOARD ================= */
            <div className="space-y-5">
              {/* Top KPI Summary Cards */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl border border-border bg-card p-3.5">
                  <p className="text-[11px] font-bold text-muted-foreground">إجمالي الأسئلة المجاب عنها</p>
                  <p dir="ltr" className="mt-1 font-display text-2xl font-black text-foreground tabular-nums">
                    {totalAnsweredAll}
                  </p>
                </div>
                <div className="rounded-2xl border border-success/35 bg-success/5 p-3.5">
                  <p className="text-[11px] font-bold text-success">الإجابات الصحيحة</p>
                  <p dir="ltr" className="mt-1 font-display text-2xl font-black text-success tabular-nums">
                    {analytics.totalCorrect}{" "}
                    <span className="text-xs font-bold">({totalCorrectPct}%)</span>
                  </p>
                </div>
                <div className="rounded-2xl border border-destructive/35 bg-destructive/5 p-3.5">
                  <p className="text-[11px] font-bold text-destructive">الإجابات الخاطئة</p>
                  <p dir="ltr" className="mt-1 font-display text-2xl font-black text-destructive tabular-nums">
                    {analytics.totalWrong}{" "}
                    <span className="text-xs font-bold">({totalWrongPct}%)</span>
                  </p>
                </div>
                <div className="rounded-2xl border border-primary/35 bg-primary/[0.05] p-3.5">
                  <p className="text-[11px] font-bold text-primary">أوراق HSK المجتازة</p>
                  <p dir="ltr" className="mt-1 font-display text-2xl font-black text-foreground tabular-nums">
                    {attempts.filter((a) => a.passed).length}{" "}
                    <span className="text-xs font-bold text-muted-foreground">/ {attempts.length}</span>
                  </p>
                </div>
              </div>

              {/* Per-Section Accuracy Breakdown */}
              <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
                <h3 className="text-xs font-extrabold text-foreground">
                  إحصائيات الصحيح والخطأ حسب أقسام الاختبار
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(["listening", "reading", "writing"] as const).map((sec) => {
                    const b = analytics.bySection[sec];
                    const tot = b.correct + b.wrong;
                    const acc = tot > 0 ? Math.round((b.correct / tot) * 100) : 0;
                    return (
                      <div key={sec} className="rounded-xl border border-border bg-background p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-extrabold text-foreground">
                            {SECTION_LABELS[sec].zh} · {SECTION_LABELS[sec].ar}
                          </span>
                          <span dir="ltr" className="font-display font-black text-primary tabular-nums">
                            {tot > 0 ? `${acc}%` : "—"}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-success transition-all"
                            style={{ width: `${tot > 0 ? acc : 0}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
                          <span className="text-success">صحيح: {b.correct}</span>
                          <span className="text-destructive">خطأ: {b.wrong}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Per-Level HSK 1–9 Breakdown */}
              <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
                <h3 className="text-xs font-extrabold text-foreground">
                  تحليل الدقة عبر مستويات HSK 1 إلى HSK 7–9
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7" dir="ltr">
                  {HSK_LEVEL_KEYS.map((lvl) => {
                    const b = analytics.byLevel[lvl];
                    const tot = b.correct + b.wrong;
                    const acc = tot > 0 ? Math.round((b.correct / tot) * 100) : 0;
                    return (
                      <div key={lvl} className="rounded-xl border border-border bg-background p-2.5 text-center space-y-1">
                        <p className="font-display text-[11px] font-black text-primary">{lvl}</p>
                        <p className="font-display text-sm font-black text-foreground tabular-nums">
                          {tot > 0 ? `${acc}%` : "—"}
                        </p>
                        <p className="text-[10px] font-bold tabular-nums text-muted-foreground">
                          <span className="text-success">{b.correct}✓</span> ·{" "}
                          <span className="text-destructive">{b.wrong}✗</span>
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Missed Questions Review Log */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-foreground">
                      سجل تحليل الأخطاء للمراجعة ({filteredErrorLog.length})
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      كل سؤال أخطأت فيه في الاختبارات الرسمية أو التجريبية يظهر هنا مع الصوت الصيني والإجابة الصحيحة والشرح.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {analytics.errorLog.length > 0 && (
                      <button
                        type="button"
                        onClick={() => clearHskErrorLog(uid)}
                        className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-card px-2.5 text-[11px] font-bold text-foreground hover:bg-muted"
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                        <span>مسح سجل الأخطاء</span>
                      </button>
                    )}

                    {totalAnsweredAll > 0 && (
                      confirmResetStats ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              resetHskAnalytics(uid);
                              setConfirmResetStats(false);
                            }}
                            className="h-8 rounded-xl bg-destructive px-2.5 text-[11px] font-bold text-white"
                          >
                            تأكيد التصفير
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmResetStats(false)}
                            className="h-8 rounded-xl border border-border bg-card px-2.5 text-[11px] font-bold text-foreground"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmResetStats(true)}
                          className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-card px-2.5 text-[11px] font-bold text-muted-foreground hover:text-foreground"
                        >
                          <RotateCcw className="size-3.5" />
                          <span>تصفير الإحصائيات</span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Error Filters */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["all", "listening", "reading", "writing"] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setAnalyticsSectionFilter(sec)}
                      className={cn(
                        "h-7 rounded-lg border px-2.5 text-[11px] font-bold transition whitespace-nowrap",
                        analyticsSectionFilter === sec
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {sec === "all" ? "كل الأقسام" : `${SECTION_LABELS[sec].zh} ${SECTION_LABELS[sec].ar}`}
                    </button>
                  ))}
                  <select
                    aria-label="تصفية حسب مستوى HSK"
                    value={analyticsLevelFilter}
                    onChange={(e) => setAnalyticsLevelFilter(e.target.value as HskLevelKey | "ALL")}
                    className="h-7 rounded-lg border border-border bg-card px-2 text-[11px] font-bold text-foreground outline-none"
                  >
                    <option value="ALL">كل المستويات</option>
                    {HSK_LEVEL_KEYS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredErrorLog.length === 0 ? (
                  <div className="rounded-2xl border border-border bg-card p-6 text-center space-y-2">
                    <AlertCircle className="mx-auto size-6 text-primary/70" />
                    <p className="text-xs font-extrabold text-foreground">
                      {analytics.errorLog.length === 0
                        ? "سجل الأخطاء نظيف حالياً"
                        : "لا توجد أخطاء مطابقة للتصفية الحالية"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      عند حل الاختبارات الرسمية أو اختبارات HSK 1 & 2 التجريبية ستُجمع الأخطاء هنا تلقائياً لمراجعتها حتى تضمن الدرجة الكاملة.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredErrorLog.map((item) => {
                      const errAudioKey = `hsk-err-${item.id}`;
                      const playing = audio.isPlaying && audio.activeKey === errAudioKey;
                      return (
                        <article
                          key={item.id}
                          className="rounded-2xl border border-destructive/30 bg-card p-4 text-xs space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-extrabold text-primary">
                              {item.level} · {SECTION_LABELS[item.section].zh} · {item.subPartLabel}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-destructive tabular-nums">
                                أخطأت {item.wrongCount}×
                              </span>
                              <button
                                type="button"
                                onClick={() => removeHskErrorEntry(item.id, uid)}
                                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-bold text-foreground hover:bg-muted"
                              >
                                <Check className="size-3 text-success" />
                                <span>تمت المراجعة</span>
                              </button>
                            </div>
                          </div>

                          {item.audioScript && (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background p-2.5">
                              <div className="min-w-0">
                                <p dir="ltr" className="font-semibold text-foreground">
                                  {item.audioScript}
                                </p>
                                {item.audioPinyin && (
                                  <p dir="ltr" className="text-[11px] text-muted-foreground">
                                    {item.audioPinyin}
                                  </p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  playing
                                    ? stopAudio()
                                    : playAudio(item.audioScript!, {
                                        lang: "zh-CN",
                                        rate: 0.95,
                                        exactRate: true,
                                        key: errAudioKey,
                                      })
                                }
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary/12 px-2.5 py-1 font-bold text-primary"
                              >
                                {playing ? <Square className="size-3" /> : <Volume2 className="size-3" />}
                                <span>{playing ? "إيقاف" : "استماع"}</span>
                              </button>
                            </div>
                          )}

                          <div>
                            <p dir="auto" className="text-sm font-extrabold text-foreground whitespace-pre-line">
                              {item.prompt}
                            </p>
                            {item.promptPinyin && (
                              <p dir="ltr" className="text-[11px] text-muted-foreground">
                                {item.promptPinyin}
                              </p>
                            )}
                          </div>

                          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            <p className="flex items-center gap-1.5 rounded-xl bg-destructive/8 px-3 py-2 text-destructive">
                              <XCircle className="size-3.5 shrink-0" />
                              <span>
                                إجابتك السابقة:{" "}
                                <span dir="ltr" className="font-bold">
                                  {item.lastWrongAnswer}
                                </span>
                              </span>
                            </p>
                            <p className="flex items-center gap-1.5 rounded-xl bg-success/10 px-3 py-2 text-success">
                              <CheckCircle2 className="size-3.5 shrink-0" />
                              <span>
                                الإجابة الصحيحة:{" "}
                                <span dir="ltr" className="font-bold">
                                  {item.correctAnswer}
                                </span>
                              </span>
                            </p>
                          </div>

                          <p className="leading-relaxed text-muted-foreground">{item.explanation}</p>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          ) : !activePaper ? (
            /* ================= CATALOG VIEW ================= */
            <div className="space-y-5">
              {/* Mode Selector + Level Filter Toolbar */}
              <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-extrabold text-foreground">وضع أداء الاختبار</p>
                  <p className="text-[11px] text-muted-foreground">
                    {mode === "exam"
                      ? "الوضع الرسمي: مؤقّت زمنياً، مع إخفاء النص الصوتي والبينيين حتى التسليم."
                      : "وضع التدريب: تصحيح فوري، إظهار البينيين، ونص الاستماع للتدرّب."}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1 rounded-xl bg-muted p-1">
                  <button
                    type="button"
                    onClick={() => setMode("exam")}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition whitespace-nowrap",
                      mode === "exam"
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <ShieldCheck className="size-3.5" />
                    <span>اختبار حقيقي موقّت</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("practice")}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition whitespace-nowrap",
                      mode === "practice"
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <BookOpen className="size-3.5" />
                    <span>تدريب موّجه</span>
                  </button>
                </div>
              </div>

              {/* Level Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1" dir="ltr">
                <button
                  type="button"
                  onClick={() => setSelectedLevel("ALL")}
                  className={cn(
                    "h-8 shrink-0 rounded-xl border px-3 text-xs font-bold transition whitespace-nowrap",
                    selectedLevel === "ALL"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  الكل ({ALL_HSK_OFFICIAL_PAPERS.length})
                </button>
                {HSK_LEVEL_KEYS.map((lvl) => {
                  const count = ALL_HSK_OFFICIAL_PAPERS.filter((p) => p.level === lvl).length;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedLevel(lvl)}
                      className={cn(
                        "h-8 shrink-0 rounded-xl border px-3 font-display text-xs font-bold transition whitespace-nowrap",
                        selectedLevel === lvl
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {lvl} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Paper Cards */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {filteredPapers.map((paper) => {
                  const best = bestByPaper.get(paper.id);
                  return (
                    <article
                      key={paper.id}
                      className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 transition hover:border-primary/45"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                          <span dir="ltr" className="font-display font-bold text-primary">
                            {paper.level} · {paper.paperCode}
                          </span>
                          <span className="tabular-nums">
                            {paper.isOfficialFormat ? "امتحان رسمي" : "نموذج تدريبي"} · {paper.durationMinutes} د
                          </span>
                        </div>

                        <h3 className="mt-1.5 text-sm font-extrabold text-foreground">
                          {paper.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {paper.subtitle}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                          {paper.sectionsSummary.map((sec) => (
                            <span key={sec.kind} className="font-semibold text-foreground/85">
                              {sec.zhLabel} {sec.label} ({sec.itemCountLabel})
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between gap-2 pt-1">
                        <div className="text-[11px] tabular-nums">
                          {best ? (
                            <span
                              className={cn(
                                "font-bold",
                                best.passed ? "text-success" : "text-amber-600 dark:text-amber-400",
                              )}
                            >
                              أفضل نتيجة: {best.totalScore}/{best.maxScore} ({best.passed ? "اجتياز" : "دون الحد"})
                            </span>
                          ) : (
                            <span className="text-muted-foreground">
                              النجاح الرسمي: {paper.passScore}/{paper.maxScore}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => startPaper(paper)}
                          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground transition active:scale-95 whitespace-nowrap"
                        >
                          <Play className="size-3.5 fill-current" />
                          <span>ابدأ الورقة</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Recent Official Attempts */}
              {attempts.length > 0 && (
                <section className="space-y-2 border-t border-border pt-4">
                  <h4 className="text-xs font-extrabold text-muted-foreground">
                    سجل درجات اختبارات HSK السابقة ({attempts.length})
                  </h4>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {attempts.slice(0, 6).map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p dir="ltr" className="truncate font-display font-bold text-foreground">
                            {a.level} · {a.paperCode}
                          </p>
                          <p className="text-[10.5px] text-muted-foreground tabular-nums">
                            听力 {a.listeningScore} · 阅读 {a.readingScore}
                            {a.writingScore !== null ? ` · 书写 ${a.writingScore}` : ""}
                          </p>
                        </div>
                        <div className="shrink-0 text-end tabular-nums">
                          <p
                            dir="ltr"
                            className={cn(
                              "font-display text-sm font-black",
                              a.passed ? "text-success" : "text-destructive",
                            )}
                          >
                            {a.totalScore}/{a.maxScore}
                          </p>
                          <p className="text-[10px] font-bold text-muted-foreground">
                            {a.hsk79Band ?? (a.passed ? "合格 · اجتياز" : "لم يجتز")}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          ) : evaluation ? (
            /* ================= SCORE REPORT & REVIEW VIEW ================= */
            <div className="space-y-5">
              {/* Official Score Banner */}
              <div className="rounded-2xl border border-primary/35 bg-primary/[0.06] p-5 text-center">
                <p className="text-xs font-bold text-muted-foreground">
                  كشف الدرجة الرسمي · {activePaper.level} ({evaluation.mode === "exam" ? "الاختبار الحقيقي" : "التدريب الموّجه"})
                </p>
                <div className="mt-2 flex items-baseline justify-center gap-1.5" dir="ltr">
                  <span className="font-display text-4xl font-black text-primary tabular-nums">
                    {evaluation.totalScore}
                  </span>
                  <span className="font-display text-lg font-bold text-muted-foreground tabular-nums">
                    / {evaluation.maxScore}
                  </span>
                </div>
                <p
                  className={cn(
                    "mt-2 text-sm font-extrabold",
                    evaluation.passed ? "text-success" : "text-destructive",
                  )}
                >
                  {evaluation.passed
                    ? `合格 · مبروك الاجتياز الرسمي (الحد المطلوب ${evaluation.passScore})`
                    : `دون حد الاجتياز الرسمي (المطلوب ${evaluation.passScore} نقطة)`}
                </p>
                {evaluation.hsk79Band && (
                  <p className="mt-1 text-xs font-bold text-foreground" dir="ltr">
                    تقدير المستوى الموحد: {evaluation.hsk79Band}
                  </p>
                )}
              </div>

              {/* Section Subscores (/100 each) */}
              <div
                className={cn(
                  "grid gap-3",
                  evaluation.writingScore !== null ? "grid-cols-3" : "grid-cols-2",
                )}
              >
                <div className="rounded-2xl border border-border bg-card p-3.5 text-center">
                  <p className="text-xs font-bold text-muted-foreground">听力 الاستماع</p>
                  <p dir="ltr" className="mt-1 font-display text-2xl font-black text-foreground tabular-nums">
                    {evaluation.listeningScore}/100
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-3.5 text-center">
                  <p className="text-xs font-bold text-muted-foreground">阅读 القراءة</p>
                  <p dir="ltr" className="mt-1 font-display text-2xl font-black text-foreground tabular-nums">
                    {evaluation.readingScore}/100
                  </p>
                </div>
                {evaluation.writingScore !== null && (
                  <div className="rounded-2xl border border-border bg-card p-3.5 text-center">
                    <p className="text-xs font-bold text-muted-foreground">书写 الكتابة</p>
                    <p dir="ltr" className="mt-1 font-display text-2xl font-black text-foreground tabular-nums">
                      {evaluation.writingScore}/100
                    </p>
                  </div>
                )}
              </div>

              {/* Full Question-by-Question Review */}
              <div className="space-y-3">
                <h3 className="text-xs font-extrabold text-muted-foreground">
                  مراجعة الإجابات والنصوص الرسمية ({evaluation.correctCount}/{evaluation.totalQuestions} صحيح)
                </h3>

                {activePaper.questions.map((q) => {
                  const resItem = evaluation.items.find((i) => i.questionId === q.id);
                  const ok = Boolean(resItem?.correct);
                  const reviewAudioKey = `hsk-review-${q.id}`;
                  const playingReview = audio.isPlaying && audio.activeKey === reviewAudioKey;

                  return (
                    <div
                      key={q.id}
                      className={cn(
                        "rounded-2xl border p-4 text-xs space-y-2",
                        ok ? "border-success/45 bg-success/5" : "border-destructive/45 bg-destructive/5",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-muted-foreground">
                          سؤال {q.number} · {q.subPartLabel}
                        </span>
                        <span className={cn("font-extrabold", ok ? "text-success" : "text-destructive")}>
                          {ok ? "صحيح ✓" : "راجع الإجابة ✗"}
                        </span>
                      </div>

                      {q.audioScript && (
                        <div className="rounded-xl border border-border bg-card p-2.5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-primary">النص الصوتي المعتمد</span>
                            <button
                              type="button"
                              onClick={() =>
                                playingReview
                                  ? stopAudio()
                                  : playAudio(q.audioScript!, {
                                      lang: "zh-CN",
                                      rate: 0.95,
                                      exactRate: true,
                                      key: reviewAudioKey,
                                    })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-primary/12 px-2.5 py-1 text-[11px] font-bold text-primary"
                            >
                              {playingReview ? <Square className="size-3" /> : <Volume2 className="size-3" />}
                              <span>{playingReview ? "إيقاف" : "استماع"}</span>
                            </button>
                          </div>
                          <p dir="ltr" className="text-sm font-semibold leading-relaxed text-foreground">
                            {q.audioScript}
                          </p>
                          {q.audioPinyin && (
                            <p dir="ltr" className="text-[11px] text-muted-foreground">
                              {q.audioPinyin}
                            </p>
                          )}
                        </div>
                      )}

                      <p className="font-bold text-foreground whitespace-pre-line">{q.prompt}</p>

                      <div className="space-y-1 pt-1">
                        <p className="text-muted-foreground">
                          إجابتك:{" "}
                          <span dir="ltr" className="font-bold text-foreground">
                            {resItem?.userAnswer || "لم يُجب"}
                          </span>
                        </p>
                        <p className="text-success">
                          الإجابة القياسية:{" "}
                          <span dir="ltr" className="font-bold">
                            {resItem?.expectedAnswer}
                          </span>
                        </p>
                        {resItem?.feedbackNote && (
                          <p className="text-[11px] font-semibold text-primary">{resItem.feedbackNote}</p>
                        )}
                        <p className="text-muted-foreground leading-relaxed">{q.explanation}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Post-Submit Actions */}
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => startPaper(activePaper)}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-primary text-xs font-extrabold text-primary-foreground"
                >
                  <RotateCcw className="size-4" />
                  <span>إعادة هذه الورقة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePaper(null);
                    setEvaluation(null);
                    setActiveTab("analytics");
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-primary/40 bg-primary/8 text-xs font-extrabold text-foreground"
                >
                  <BarChart3 className="size-4 text-primary" />
                  <span>تحليل الأخطاء والإحصائيات</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePaper(null);
                    setEvaluation(null);
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-card text-xs font-extrabold text-foreground"
                >
                  <Award className="size-4 text-primary" />
                  <span>اختيار نموذج HSK آخر</span>
                </button>
              </div>
            </div>
          ) : (
            /* ================= ACTIVE EXAM / PRACTICE RUNNER ================= */
            <div className="space-y-4">
              {/* Section Switch Tabs + Speed Control */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-2.5">
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSectionFilter("all");
                      setCurrentIdx(0);
                    }}
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 text-xs font-bold transition whitespace-nowrap",
                      activeSectionFilter === "all"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    كل الأقسام ({activePaper.questions.length})
                  </button>
                  {activePaper.sectionsSummary.map((sec) => {
                    const count = activePaper.questions.filter((q) => q.section === sec.kind).length;
                    return (
                      <button
                        key={sec.kind}
                        type="button"
                        onClick={() => {
                          setActiveSectionFilter(sec.kind);
                          setCurrentIdx(0);
                        }}
                        className={cn(
                          "rounded-lg px-2.5 py-1.5 text-xs font-bold transition whitespace-nowrap",
                          activeSectionFilter === sec.kind
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {sec.zhLabel} {sec.label} ({count})
                      </button>
                    );
                  })}
                </div>

                {/* Audio Speed Selector */}
                <div className="flex items-center gap-1 text-[11px]" dir="ltr">
                  <span className="font-semibold text-muted-foreground">Speed:</span>
                  {([0.85, 1.0, 1.15] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setAudioRate(r)}
                      className={cn(
                        "rounded-md px-2 py-1 font-display font-bold tabular-nums",
                        audioRate === r
                          ? "bg-primary/15 text-primary"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Question Number Matrix */}
              <div className="flex flex-wrap gap-1.5">
                {visibleQuestions.map((q, idx) => {
                  const answered = Boolean((answers[q.id] ?? "").trim());
                  const isCurrent = idx === currentIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        stopAudio();
                        setCurrentIdx(idx);
                      }}
                      className={cn(
                        "grid size-8 place-items-center rounded-lg border font-display text-xs font-bold tabular-nums transition",
                        isCurrent
                          ? "border-primary bg-primary text-primary-foreground"
                          : answered
                            ? "border-success/50 bg-success/12 text-success"
                            : "border-border bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {q.number}
                    </button>
                  );
                })}
              </div>

              {/* Active Question Card */}
              {currentQuestion && (
                <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5 text-xs">
                    <span className="font-extrabold text-primary">
                      {SECTION_LABELS[currentQuestion.section].zh} · {currentQuestion.subPartLabel}
                    </span>
                    <span className="font-display font-bold text-muted-foreground tabular-nums">
                      {currentQuestion.number} / {activePaper.questions.length}
                    </span>
                  </div>

                  {/* Listening Player Block */}
                  {currentQuestion.audioScript && (
                    <div className="rounded-2xl border border-primary/30 bg-primary/[0.04] p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                          <Headphones className="size-4 text-primary" />
                          <span>مقطع الاستماع الصيني الرسمي</span>
                        </span>

                        <div className="flex items-center gap-2">
                          {mode === "practice" && (
                            <button
                              type="button"
                              onClick={() =>
                                setShowTranscript((prev) => ({
                                  ...prev,
                                  [currentQuestion.id]: !prev[currentQuestion.id],
                                }))
                              }
                              className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-2.5 py-1.5 text-[11px] font-bold text-foreground"
                            >
                              <Eye className="size-3.5 text-primary" />
                              <span>{showTranscript[currentQuestion.id] ? "إخفاء النص" : "إظهار النص"}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              const key = `hsk-q-${currentQuestion.id}`;
                              const isPlayingThis = audio.isPlaying && audio.activeKey === key;
                              if (isPlayingThis) {
                                stopAudio();
                              } else {
                                playAudio(currentQuestion.audioScript!, {
                                  lang: "zh-CN",
                                  rate: audioRate,
                                  exactRate: true,
                                  key,
                                });
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-extrabold text-primary-foreground"
                          >
                            {audio.isPlaying && audio.activeKey === `hsk-q-${currentQuestion.id}` ? (
                              <>
                                <Square className="size-3.5" />
                                <span>إيقاف الصوت</span>
                              </>
                            ) : (
                              <>
                                <Play className="size-3.5 fill-current" />
                                <span>تشغيل الاستماع</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {mode === "practice" && showTranscript[currentQuestion.id] && (
                        <div className="rounded-xl border border-border bg-card p-3 space-y-1">
                          <p dir="ltr" className="text-sm font-bold leading-relaxed text-foreground">
                            {currentQuestion.audioScript}
                          </p>
                          {currentQuestion.audioPinyin && (
                            <p dir="ltr" className="text-xs text-muted-foreground">
                              {currentQuestion.audioPinyin}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Reading / Writing Source Passage */}
                  {currentQuestion.passageText && (
                    <div className="rounded-2xl border border-border bg-background p-4 space-y-2">
                      {currentQuestion.passageTitle && (
                        <p className="text-xs font-extrabold text-primary">{currentQuestion.passageTitle}</p>
                      )}
                      <p dir="ltr" className="text-sm font-semibold leading-loose text-foreground">
                        {currentQuestion.passageText}
                      </p>
                      {mode === "practice" && currentQuestion.passagePinyin && (
                        <p dir="ltr" className="text-xs leading-relaxed text-muted-foreground">
                          {currentQuestion.passagePinyin}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Question Stem */}
                  <div className="space-y-1.5">
                    <p
                      dir="auto"
                      className="text-base font-extrabold leading-relaxed text-foreground whitespace-pre-line"
                    >
                      {currentQuestion.prompt}
                    </p>
                    {mode === "practice" && currentQuestion.promptPinyin && (
                      <p dir="ltr" className="text-xs text-muted-foreground">
                        {currentQuestion.promptPinyin}
                      </p>
                    )}
                    {currentQuestion.arabicHint && (
                      <p className="text-xs text-muted-foreground">{currentQuestion.arabicHint}</p>
                    )}
                  </div>

                  {/* Interactive Question Input Area */}
                  {currentQuestion.options && currentQuestion.options.length > 0 ? (
                    <div className="grid gap-2">
                      {currentQuestion.options.map((opt) => {
                        const selected = answers[currentQuestion.id] === opt;
                        const practiceReveal = mode === "practice" && selected;
                        const isRight = opt === currentQuestion.answer;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }))
                            }
                            className={cn(
                              "flex items-center gap-3 rounded-xl border p-3.5 text-start text-sm font-bold transition",
                              practiceReveal
                                ? isRight
                                  ? "border-success bg-success/10 text-foreground"
                                  : "border-destructive bg-destructive/10 text-foreground"
                                : selected
                                  ? "border-primary bg-accent text-foreground"
                                  : "border-border bg-background text-foreground/90 hover:border-primary/45",
                            )}
                          >
                            <span
                              className={cn(
                                "grid size-5 shrink-0 place-items-center rounded-full border text-[11px]",
                                selected
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-muted-foreground/45",
                              )}
                            >
                              {selected ? <Check className="size-3" /> : null}
                            </span>
                            <span dir="auto" className="flex-1 leading-relaxed">
                              {opt}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : currentQuestion.kind === "writing_order" && currentQuestion.wordTiles ? (
                    /* 连词成句 Tile Builder */
                    <div className="space-y-3">
                      <div className="min-h-14 rounded-2xl border border-primary/35 bg-background p-3 flex flex-wrap items-center gap-1.5" dir="ltr">
                        {(orderedTokensMap[currentQuestion.id] ?? []).length === 0 ? (
                          <span className="text-xs text-muted-foreground">
                            انقر على الكلمات بالترتيب الصحيح لبناء الجملة الصينية…
                          </span>
                        ) : (
                          (orderedTokensMap[currentQuestion.id] ?? []).map((tIdx) => (
                            <button
                              key={`chosen-${tIdx}`}
                              type="button"
                              onClick={() => toggleWordTile(currentQuestion, tIdx)}
                              className="rounded-xl bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground transition active:scale-95"
                            >
                              {currentQuestion.wordTiles![tIdx]}
                            </button>
                          ))
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2" dir="ltr">
                        {currentQuestion.wordTiles.map((tile, idx) => {
                          const used = (orderedTokensMap[currentQuestion.id] ?? []).includes(idx);
                          return (
                            <button
                              key={`pool-${idx}-${tile}`}
                              type="button"
                              disabled={used}
                              onClick={() => toggleWordTile(currentQuestion, idx)}
                              className={cn(
                                "rounded-xl border px-3.5 py-2 text-sm font-bold transition",
                                used
                                  ? "border-border/40 bg-muted text-muted-foreground/40"
                                  : "border-border bg-background text-foreground hover:border-primary",
                              )}
                            >
                              {tile}
                            </button>
                          );
                        })}

                        {(orderedTokensMap[currentQuestion.id] ?? []).length > 0 && (
                          <button
                            type="button"
                            onClick={() => clearWordTiles(currentQuestion.id)}
                            className="rounded-xl border border-border px-3 py-2 text-xs font-bold text-destructive hover:bg-destructive/10"
                          >
                            إفراغ
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Free Writing Studio (HSK 3-9 Writing / Essay / Precis) */
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 font-extrabold text-primary">
                          <PenTool className="size-3.5" />
                          <span>مختبر الكتابة الصينية</span>
                        </span>
                        <span dir="ltr" className="font-display font-bold text-muted-foreground tabular-nums">
                          {Array.from((answers[currentQuestion.id] ?? "").replace(/\s+/g, "")).length}
                          {currentQuestion.minCjkChars ? ` / ${currentQuestion.minCjkChars}+ 字` : " 字"}
                        </span>
                      </div>

                      {currentQuestion.keywords && currentQuestion.keywords.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="font-bold">الكلمات المشترطة:</span>
                          {currentQuestion.keywords.map((kw) => {
                            const hit = (answers[currentQuestion.id] ?? "").includes(kw);
                            return (
                              <span
                                key={kw}
                                dir="ltr"
                                className={cn(
                                  "font-bold",
                                  hit ? "text-success" : "text-foreground",
                                )}
                              >
                                {kw} {hit ? "✓" : ""}
                              </span>
                            );
                          })}
                        </div>
                      )}

                      <textarea
                        dir="ltr"
                        rows={5}
                        value={answers[currentQuestion.id] ?? ""}
                        onChange={(e) =>
                          setAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.id]: e.target.value,
                          }))
                        }
                        placeholder="请用规范汉字作答…… (اكتب الإجابة بالرموز الصينية هنا)"
                        className="w-full rounded-2xl border border-border bg-background p-3.5 text-sm leading-relaxed text-foreground outline-none focus:border-primary"
                      />
                    </div>
                  )}

                  {/* Guided Practice Mode Immediate Explanation */}
                  {mode === "practice" && (answers[currentQuestion.id] ?? "").trim().length > 0 && (
                    <div className="rounded-xl border border-border bg-muted/45 p-3 text-xs space-y-1">
                      <p className="font-extrabold text-primary">
                        الإجابة المعتمدة:{" "}
                        <span dir="ltr" className="text-foreground">
                          {currentQuestion.modelAnswer || currentQuestion.answer}
                        </span>
                      </p>
                      <p className="leading-relaxed text-muted-foreground">{currentQuestion.explanation}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Navigation & Submit Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIdx <= 0}
                    onClick={() => {
                      stopAudio();
                      setCurrentIdx((i) => Math.max(0, i - 1));
                    }}
                    className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-card px-3.5 text-xs font-bold text-foreground disabled:opacity-40"
                  >
                    <ChevronRight className="size-4" />
                    <span>السابق</span>
                  </button>
                  <button
                    type="button"
                    disabled={currentIdx >= visibleQuestions.length - 1}
                    onClick={() => {
                      stopAudio();
                      setCurrentIdx((i) => Math.min(visibleQuestions.length - 1, i + 1));
                    }}
                    className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-card px-3.5 text-xs font-bold text-foreground disabled:opacity-40"
                  >
                    <span>التالي</span>
                    <ChevronLeft className="size-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleFinishPaper}
                  className="inline-flex h-11 items-center gap-2 rounded-2xl bg-primary px-5 text-xs font-extrabold text-primary-foreground shadow-sm transition active:scale-95"
                >
                  <FileCheck2 className="size-4" />
                  <span>اعتماد الورقة وحساب الدرجة الرسمية</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
