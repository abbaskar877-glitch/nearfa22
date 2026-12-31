import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Award,
  BarChart3,
  Check,
  ChevronDown,
  ChevronRight,
  GitBranch,
  Headphones,
  HelpCircle,
  LayoutList,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ExamMockModal } from "../components/exams/ExamMockModal";
import { HskOfficialPapersModal, type HskModalTab } from "../components/exams/HskOfficialPapersModal";
import { getExamTargetDir } from "../components/exams/ExamQuestionView";
import { Button } from "../components/ui/button";
import {
  ALL_HSK_OFFICIAL_PAPERS,
  HSK_LEVEL_KEYS,
  HSK_PAPERS_CHANGE_EVENT,
  readHskAnalytics,
  readHskPaperAttempts,
  type HskAnalyticsState,
  type HskLevelKey,
  type HskPaperAttempt,
} from "../data/exams/banks/hskOfficialPapers";
import { getExamById, getExamTierForStage } from "../data/exams/catalog";
import {
  getAllExamStageSummaries,
  loadExamStage,
  type ExamStageSummary,
} from "../data/exams/loader";
import {
  getAllSavedExamSessions,
  getSavedExamSession,
  useExamProgress,
} from "../data/exams/progress";
import type { ExamCertSpec, ExamProgressState, ExamStageBundle } from "../data/exams/types";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { canUseExamPaths, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

const PATH_WIDTH = 288;
const STEP_HEIGHT = 104;
const NODE_SIZE = 64;
const WAVE_X = [0, 32, 52, 32, 0, -32, -52, -32];

export function ExamMasteryPage() {
  const { examId = "zh-hsk" } = useParams();
  const cert = getExamById(examId);

  if (!cert) {
    return <Navigate to="/exams" replace />;
  }
  if (cert.redirectRoute) {
    return <Navigate to={cert.redirectRoute} replace />;
  }

  return <ExamMasteryContent key={cert.id} cert={cert} />;
}

function ExamMasteryContent({ cert }: { cert: ExamCertSpec }) {
  const { user, ready: authReady } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);
  const [prefs, updatePrefs, prefsReady] = usePrefs();
  const pathLayout = prefs.pathLayout === "winding" ? "winding" : "rows";

  const {
    progress,
    completedCount,
    totalStars,
    totalStages,
    clearSession,
    clearErrorLog,
    saveMockResult,
  } = useExamProgress(cert.id, user?.id);

  const allSummaries = useMemo(() => getAllExamStageSummaries(cert), [cert]);
  const completedSet = useMemo(() => new Set(progress.completedStages), [progress.completedStages]);

  const nextStage = useMemo(() => {
    for (let s = 1; s <= cert.totalStages; s++) {
      if (!completedSet.has(s)) return s;
    }
    return cert.totalStages;
  }, [completedSet, cert.totalStages]);

  const finishedAll = completedCount >= cert.totalStages;
  const activeTierFromProgress = getExamTierForStage(cert, nextStage).index;

  const [searchParams, setSearchParams] = useSearchParams();
  const [pickedTier, setPickedTier] = useState<number | null>(null);
  const [selectedStage, setSelectedStage] = useState<ExamStageSummary | null>(null);
  const [tierModalOpen, setTierModalOpen] = useState(false);
  const [errorModalOpen, setErrorModalOpen] = useState(false);
  const [mockOpen, setMockOpen] = useState(false);
  const [hskPapersOpen, setHskPapersOpen] = useState(false);
  const [hskPapersLevel, setHskPapersLevel] = useState<HskLevelKey | "ALL">("ALL");
  const [hskPapersTab, setHskPapersTab] = useState<HskModalTab>("papers");
  const [hskAttempts, setHskAttempts] = useState<HskPaperAttempt[]>(() =>
    readHskPaperAttempts(user?.id),
  );
  const [hskAnalytics, setHskAnalytics] = useState<HskAnalyticsState>(() =>
    readHskAnalytics(user?.id),
  );
  const [query, setQuery] = useState("");
  const [jumpCount, setJumpCount] = useState(0);
  const currentRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const sync = () => {
      setHskAttempts(readHskPaperAttempts(user?.id));
      setHskAnalytics(readHskAnalytics(user?.id));
    };
    sync();
    window.addEventListener(HSK_PAPERS_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(HSK_PAPERS_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [user?.id]);

  useEffect(() => {
    const rawTier = searchParams.get("tier");
    const openPapers = searchParams.get("openPapers");
    let changed = false;
    const next = new URLSearchParams(searchParams);

    if (rawTier !== null) {
      const n = Number(rawTier);
      if (Number.isInteger(n) && n >= 0 && n < cert.tiers.length) {
        setPickedTier(n);
      }
      next.delete("tier");
      changed = true;
    }

    if (openPapers === "1" && cert.lang === "zh") {
      setHskPapersLevel("ALL");
      setHskPapersTab("papers");
      setHskPapersOpen(true);
      next.delete("openPapers");
      changed = true;
    }

    if (changed) {
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, cert.tiers.length, cert.lang]);

  const viewTierIdx = pickedTier ?? activeTierFromProgress;
  const tierInfo = cert.tiers[viewTierIdx] ?? cert.tiers[0];

  useEffect(() => {
    if (!prefsReady || !authReady) return;
    if (jumpCount === 0 && viewTierIdx !== activeTierFromProgress) return;
    currentRef.current?.scrollIntoView({
      block: "center",
      behavior: jumpCount ? "smooth" : "auto",
    });
  }, [prefsReady, authReady, jumpCount, viewTierIdx, activeTierFromProgress]);

  const getTierDone = React.useCallback(
    (idx: number) => {
      const t = cert.tiers[idx];
      if (!t) return 0;
      let done = 0;
      for (let s = t.startStage; s <= t.endStage; s++) {
        if (completedSet.has(s)) done++;
      }
      return done;
    },
    [cert.tiers, completedSet],
  );

  const stagesInView = useMemo(
    () =>
      allSummaries.filter(
        (s) => s.stageNumber >= tierInfo.startStage && s.stageNumber <= tierInfo.endStage,
      ),
    [allSummaries, tierInfo.startStage, tierInfo.endStage],
  );

  const units = useMemo(() => {
    const list: ExamStageSummary[][] = [];
    for (let i = 0; i < stagesInView.length; i += cert.stagesPerUnit) {
      list.push(stagesInView.slice(i, i + cert.stagesPerUnit));
    }
    return list;
  }, [stagesInView, cert.stagesPerUnit]);

  const tierTotalCount = Math.max(1, tierInfo.endStage - tierInfo.startStage + 1);
  const doneInView = useMemo(
    () => stagesInView.filter((s) => completedSet.has(s.stageNumber)).length,
    [stagesInView, completedSet],
  );
  const pctInView = Math.round((doneInView / tierTotalCount) * 100);
  const starsInView = useMemo(
    () => stagesInView.reduce((sum, s) => sum + (progress.stars[s.stageNumber] ?? 0), 0),
    [stagesInView, progress.stars],
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allSummaries
      .filter(
        (s) =>
          String(s.stageNumber) === q ||
          String(s.stageNumber).includes(q) ||
          s.tierCode.toLowerCase().includes(q) ||
          s.domainArabic.includes(q) ||
          s.domainTitle.toLowerCase().includes(q),
      )
      .slice(0, 40);
  }, [allSummaries, query]);

  const savedCheckpoints = getAllSavedExamSessions(cert.id, user?.id);
  const latestCheckpoint = savedCheckpoints[0] ?? null;
  const bestMock = useMemo(() => {
    const list = progress.mockHistory ?? [];
    if (!list.length) return null;
    return list.reduce((best, cur) => (cur.numericScore > best.numericScore ? cur : best), list[0]);
  }, [progress.mockHistory]);

  if (!authReady) return null;
  if (!hasExamAccess) return <Navigate to="/paths" replace />;

  const unitsBeforeView = Math.floor((tierInfo.startStage - 1) / cert.stagesPerUnit);

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-md overflow-x-clip pb-28 md:max-w-3xl"
    >
      {/* Sticky Regular-Path Header */}
      <div className="path-sticky-header sticky top-0 z-30 border-b border-border bg-background/95 px-3 py-2.5 sm:px-4 md:px-6">
        <header className="flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <Button
              asChild
              variant="secondary"
              size="icon"
              className="size-8 shrink-0 rounded-full sm:size-9"
            >
              <Link to={`/exams?lang=${encodeURIComponent(cert.lang)}`} aria-label="رجوع لبوابة الشهادات">
                <ChevronRight className="size-4" />
              </Link>
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold text-foreground sm:text-base">
                مسار <span dir="ltr" className="font-display">{cert.shortName}</span>
              </h1>
              <p className="text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                {completedCount}/{totalStages} مرحلة · {totalStars} ★
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => setErrorModalOpen(true)}
              aria-label="سجل الأخطاء"
              className="relative flex h-7 shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-2 text-[11px] font-semibold transition active:scale-95 whitespace-nowrap sm:h-8 sm:px-2.5"
            >
              <AlertTriangle className="size-3.5 text-amber-500" />
              <span className="hidden sm:inline">الأخطاء</span>
              {progress.errorLog.length > 0 && (
                <span className="font-display text-[10px] font-extrabold text-destructive tabular-nums">
                  {progress.errorLog.length}
                </span>
              )}
            </button>

            <div
              role="group"
              aria-label="نمط عرض المراحل"
              className="flex items-center rounded-xl bg-muted p-0.5"
            >
              <button
                type="button"
                onClick={() => updatePrefs({ pathLayout: "rows" })}
                aria-pressed={pathLayout === "rows"}
                aria-label="عرض أسطر أفقية"
                className={cn(
                  "grid size-6 place-items-center rounded-[8px] transition sm:size-7 sm:rounded-[9px]",
                  pathLayout === "rows"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutList className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updatePrefs({ pathLayout: "winding" })}
                aria-pressed={pathLayout === "winding"}
                aria-label="عرض مسار متعرج"
                className={cn(
                  "grid size-6 place-items-center rounded-[8px] transition sm:size-7 sm:rounded-[9px]",
                  pathLayout === "winding"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <GitBranch className="size-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTierModalOpen(true)}
              aria-haspopup="dialog"
              className="flex h-7 shrink-0 items-center gap-0.5 rounded-xl border border-border bg-card px-2 text-[11px] font-semibold transition active:scale-95 whitespace-nowrap sm:h-8 sm:gap-1 sm:px-2.5"
            >
              <span dir="ltr" className="font-display font-bold">
                {tierInfo.code}
              </span>
              <ChevronDown className="size-3 text-muted-foreground" />
            </button>
          </div>
        </header>
      </div>

      {!prefsReady ? (
        <div className="p-10 text-center text-sm text-muted-foreground">جارِ التحميل…</div>
      ) : (
        <div className="px-4 md:px-6">
          {/* Hero Progress Card */}
          <section className="surface glass-panel mt-3.5 rounded-2xl p-4 animate-rise">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-foreground">
                  <span dir="ltr" className="font-display">
                    {tierInfo.code}
                  </span>{" "}
                  · {tierInfo.name}
                </h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground tabular-nums">
                  <span>
                    {doneInView}/{tierTotalCount} مرحلة
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
                    <Star className="size-3 fill-amber-400 text-amber-400" />
                    {starsInView}/{tierTotalCount * 3}
                  </span>
                  <span>· {progress.masteredIds.length} مفردة متقنة</span>
                </p>
              </div>
              {!finishedAll ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setPickedTier(activeTierFromProgress);
                    setJumpCount((c) => c + 1);
                  }}
                  className="glass-dark-btn inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-bold text-primary-foreground transition active:scale-95 whitespace-nowrap"
                >
                  <Play className="size-3 fill-current" />
                  <span>
                    {completedCount > 0 ? "تابع" : "ابدأ"}: المرحلة {nextStage}
                  </span>
                </button>
              ) : (
                <span className="text-xs font-bold text-success">ختمت الشهادة كاملة!</span>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2.5">
              <span className="glass-track h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <span
                  className="block h-full rounded-full bg-[linear-gradient(90deg,#F5B942,#D48A28)] transition-all duration-700"
                  style={{ width: `${Math.max(doneInView > 0 ? 3 : 0, pctInView)}%` }}
                />
              </span>
              <span className="font-display text-[11px] font-extrabold tabular-nums text-foreground">
                {pctInView}%
              </span>
            </div>

            {/* Tier Quick Selector */}
            <div className="mt-3 grid grid-cols-3 gap-1 sm:grid-cols-6" dir="ltr">
              {cert.tiers.map((t) => {
                const isSel = t.index === viewTierIdx;
                return (
                  <button
                    key={t.code}
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setPickedTier(t.index);
                    }}
                    className={cn(
                      "h-7 truncate rounded-lg px-1.5 font-display text-[10.5px] font-bold transition whitespace-nowrap",
                      isSel
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t.code}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 border-t border-border/60 pt-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                <span className="font-bold text-foreground">{cert.arabicTitle}</span>
                <span dir="ltr" className="rounded-lg bg-primary/10 px-2 py-0.5 font-display text-[10.5px] font-extrabold text-primary">
                  الهدف: {cert.passLabel}
                </span>
              </div>
              <p className="mt-1 text-[10.5px] text-muted-foreground">
                الجهة الرسمية: <span dir="ltr">{cert.issuingBody}</span> · {cert.questionsPerStage} سؤال متكامل كل مرحلة ({cert.phoneticLabel})
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {cert.sectionsLabel.map((sec) => (
                  <span
                    key={sec}
                    dir="ltr"
                    className="rounded-lg border border-border/70 bg-muted/70 px-2 py-0.5 text-[10px] font-semibold text-foreground/85"
                  >
                    {sec}
                  </span>
                ))}
              </div>
              <Link
                to={`/listen-analyze?lang=${encodeURIComponent(cert.lang)}`}
                className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-primary/35 bg-primary/[0.06] px-3 py-2 text-start transition hover:bg-primary/12 active:scale-[0.98]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-foreground">
                    استمع وحلل (200 تسجيل × 20 دقيقة)
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    يتوقف تلقائياً كل دقيقتين مع 20 سؤالاً تحليلياً متنوعاً
                  </p>
                </div>
                <Headphones className="size-4 shrink-0 text-primary" />
              </Link>
            </div>

            {/* Official Mock Exam & Writing Launcher */}
            <button
              type="button"
              onClick={() => setMockOpen(true)}
              className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl border border-primary/40 bg-primary/8 px-3.5 py-2.5 text-start transition hover:bg-primary/14 active:scale-[0.99]"
            >
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-foreground">
                  محاكي اختبار {cert.shortName} ومختبر الكتابة
                </p>
                <p className="text-[10.5px] font-bold text-primary" dir="ltr">
                  {bestMock ? `Best: ${bestMock.scoreLabel}` : `Target: ${cert.passLabel}`}
                </p>
              </div>
              <Award className="size-4 shrink-0 text-primary" />
            </button>
          </section>

          {/* Dedicated Chinese HSK Official Real Exams & Training Models Section */}
          {cert.lang === "zh" && (
            <section
              aria-label="قسم اختبارات HSK الحقيقية والنماذج التدريبية الرسمية"
              className="surface glass-panel mt-3 rounded-2xl border border-primary/35 p-4 animate-rise"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm font-extrabold text-foreground">
                    قسم الاختبارات الحقيقية والنماذج التدريبية الرسمية (HSK 1–9)
                  </h2>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    {ALL_HSK_OFFICIAL_PAPERS.length} نماذج رسمية · اختبارات تجريبية HSK 1 & 2 بتصحيح فوري · الأسئلة الشائعة · تحليل الأخطاء
                  </p>
                </div>
                {(hskAttempts.length > 0 || hskAnalytics.totalCorrect + hskAnalytics.totalWrong > 0) && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold tabular-nums">
                    {hskAttempts.length > 0 && (
                      <span className="text-success">
                        مجتاز: {hskAttempts.filter((a) => a.passed).length}
                      </span>
                    )}
                    {hskAnalytics.totalCorrect + hskAnalytics.totalWrong > 0 && (
                      <span className="text-muted-foreground">
                        · <span className="text-success">{hskAnalytics.totalCorrect}✓</span>{" "}
                        <span className="text-destructive">{hskAnalytics.totalWrong}✗</span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5" dir="ltr">
                {HSK_LEVEL_KEYS.map((lvl) => {
                  const lvlPapers = ALL_HSK_OFFICIAL_PAPERS.filter((p) => p.level === lvl);
                  const bestAttempt = hskAttempts
                    .filter((a) => a.level === lvl)
                    .sort((a, b) => b.totalScore - a.totalScore)[0];
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setHskPapersLevel(lvl);
                        setHskPapersTab("papers");
                        setHskPapersOpen(true);
                      }}
                      className="flex flex-col items-start rounded-xl border border-border bg-card px-2.5 py-1.5 text-start transition hover:border-primary active:scale-95"
                    >
                      <span className="font-display text-[11px] font-extrabold text-foreground whitespace-nowrap">
                        {lvl}
                      </span>
                      <span className="text-[10px] text-muted-foreground tabular-nums whitespace-nowrap">
                        {bestAttempt
                          ? `${bestAttempt.totalScore}/${bestAttempt.maxScore}`
                          : `${lvlPapers.length} نموذج`}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setHskPapersLevel("ALL");
                  setHskPapersTab("papers");
                  setHskPapersOpen(true);
                }}
                className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground transition active:scale-[0.99]"
              >
                <Play className="size-3.5 fill-current" />
                <span>افتح مركز اختبارات HSK الحقيقية والنماذج الرسمية</span>
              </button>

              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => {
                    setHskPapersLevel("ALL");
                    setHskPapersTab("trials12");
                    setHskPapersOpen(true);
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[11.5px] font-extrabold text-foreground transition hover:border-primary"
                >
                  <Sparkles className="size-3.5 text-primary" />
                  <span className="truncate">تجريبي HSK 1 & 2 (تصحيح فوري)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHskPapersLevel("ALL");
                    setHskPapersTab("faq12");
                    setHskPapersOpen(true);
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[11.5px] font-extrabold text-foreground transition hover:border-primary"
                >
                  <HelpCircle className="size-3.5 text-primary" />
                  <span className="truncate">الأسئلة الشائعة HSK 1–2</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHskPapersLevel("ALL");
                    setHskPapersTab("analytics");
                    setHskPapersOpen(true);
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[11.5px] font-extrabold text-foreground transition hover:border-primary"
                >
                  <BarChart3 className="size-3.5 text-primary" />
                  <span className="truncate">
                    تحليل الأخطاء ({hskAnalytics.errorLog.length})
                  </span>
                </button>
              </div>
            </section>
          )}

          {/* Saved Checkpoint */}
          {latestCheckpoint && (
            <section className="surface mt-3 rounded-2xl border-primary/35 bg-primary/[0.04] p-3.5 animate-rise">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-foreground">
                    لديك مرحلة قيد التقدّم: المرحلة {latestCheckpoint.stageNumber}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    توقفت عند السؤال {latestCheckpoint.pos + 1} من {latestCheckpoint.queue.length} · محفوظ تلقائياً
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button asChild size="sm" className="h-9 rounded-xl px-3.5 text-xs font-bold">
                    <Link to={`/exam-mastery/${cert.id}/${latestCheckpoint.stageNumber}`}>
                      أكمل من هنا
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-9 rounded-xl px-3 text-xs font-bold"
                    onClick={() => {
                      clearSession(latestCheckpoint.stageNumber);
                      toast.success("تم مسح التوقّف السابق");
                    }}
                  >
                    إعادة
                  </Button>
                </div>
              </div>
            </section>
          )}

          {/* Stage Search */}
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`ابحث برقم المرحلة (1–${cert.totalStages}) أو الموضوع...`}
              className="h-10 w-full rounded-xl border border-border bg-card pr-10 pl-3 text-xs text-foreground outline-none transition focus:border-primary"
            />
          </div>

          {query.trim() ? (
            <section className="mt-3 space-y-2">
              {searchResults.length === 0 ? (
                <div className="surface glass-panel rounded-2xl p-8 text-center text-xs text-muted-foreground">
                  لا توجد مراحل مطابقة لبحثك.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {searchResults.map((stage) => {
                    const isDone = completedSet.has(stage.stageNumber);
                    const isCurr = stage.stageNumber === nextStage && !isDone;
                    const stars = progress.stars[stage.stageNumber] ?? 0;
                    return (
                      <button
                        key={stage.stageNumber}
                        type="button"
                        onClick={() => setSelectedStage(stage)}
                        className="surface glass-panel flex items-center gap-3 rounded-2xl p-3 text-start transition hover:border-primary/40 active:scale-[0.99]"
                      >
                        <span
                          className={cn(
                            "grid size-11 shrink-0 place-items-center rounded-full font-display text-sm font-bold tabular-nums",
                            isCurr ? "node-current" : isDone ? "node-done" : "node-idle",
                          )}
                        >
                          {stage.stageNumber}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-extrabold text-foreground">
                            {stage.domainArabic}
                          </p>
                          <p className="truncate text-[10.5px] text-muted-foreground" dir="ltr">
                            {stage.tierCode} · {stage.domainTitle}
                          </p>
                        </div>
                        <span className="flex shrink-0 items-center gap-0.5 text-amber-500">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={cn(
                                "size-3",
                                s <= stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30",
                              )}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ) : pathLayout === "rows" ? (
            <div className="mt-2.5 grid grid-cols-1 gap-2 md:grid-cols-2">
              {units.map((unit, uIdx) => (
                <ExamUnitRowCard
                  key={`${viewTierIdx}-row-${uIdx}`}
                  unit={unit}
                  unitNumber={unitsBeforeView + uIdx + 1}
                  completedSet={completedSet}
                  nextStage={nextStage}
                  progress={progress}
                  currentRef={currentRef}
                  onOpen={setSelectedStage}
                />
              ))}
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 [&>section]:mt-0">
              {units.map((unit, uIdx) => (
                <ExamUnitSection
                  key={`${viewTierIdx}-wind-${uIdx}`}
                  cert={cert}
                  unit={unit}
                  unitNumber={unitsBeforeView + uIdx + 1}
                  completedSet={completedSet}
                  nextStage={nextStage}
                  progress={progress}
                  currentRef={currentRef}
                  onOpen={setSelectedStage}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {selectedStage && (
        <ExamStagePreviewSheet
          cert={cert}
          stageSummary={selectedStage}
          uid={user?.id}
          progress={progress}
          isDone={completedSet.has(selectedStage.stageNumber)}
          onClose={() => setSelectedStage(null)}
        />
      )}

      {tierModalOpen && (
        <ExamTierPickerSheet
          cert={cert}
          viewIdx={viewTierIdx}
          doneFn={getTierDone}
          onPick={(idx) => {
            setQuery("");
            setPickedTier(idx);
            setTierModalOpen(false);
            window.scrollTo({ top: 0 });
          }}
          onClose={() => setTierModalOpen(false)}
        />
      )}

      {errorModalOpen && (
        <ExamErrorLogSheet
          errors={progress.errorLog}
          onClear={clearErrorLog}
          onClose={() => setErrorModalOpen(false)}
        />
      )}

      {mockOpen && (
        <ExamMockModal
          open={mockOpen}
          cert={cert}
          stageHint={nextStage}
          mockHistory={progress.mockHistory ?? []}
          onSaveMock={saveMockResult}
          onClose={() => setMockOpen(false)}
        />
      )}

      {cert.lang === "zh" && (
        <HskOfficialPapersModal
          open={hskPapersOpen}
          uid={user?.id}
          initialLevel={hskPapersLevel}
          initialTab={hskPapersTab}
          onClose={() => setHskPapersOpen(false)}
        />
      )}
    </main>
  );
}

const ExamUnitRowCard = React.memo(function ExamUnitRowCard({
  unit,
  unitNumber,
  completedSet,
  nextStage,
  progress,
  currentRef,
  onOpen,
}: {
  unit: ExamStageSummary[];
  unitNumber: number;
  completedSet: Set<number>;
  nextStage: number;
  progress: ExamProgressState;
  currentRef: React.RefObject<HTMLButtonElement | null>;
  onOpen: (stage: ExamStageSummary) => void;
}) {
  const firstStage = unit[0]?.stageNumber ?? 1;
  const lastStage = unit[unit.length - 1]?.stageNumber ?? firstStage + 4;
  const unitDoneCount = unit.filter((s) => completedSet.has(s.stageNumber)).length;
  const unitStarsEarned = unit.reduce((sum, s) => sum + (progress.stars[s.stageNumber] ?? 0), 0);
  const unitMaxStars = unit.length * 3;
  const unitPct = Math.round((unitDoneCount / Math.max(1, unit.length)) * 100);
  const topicLabel = unit[0]?.domainArabic ?? `الوحدة ${unitNumber}`;

  return (
    <section
      aria-label={`الوحدة ${unitNumber}`}
      className="surface glass-panel rounded-xl px-2.5 py-2.5 sm:px-3 [content-visibility:auto] [contain-intrinsic-size:112px]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <h3 className="truncate text-[12.5px] font-bold text-foreground">
            الوحدة {unitNumber} · {topicLabel}
          </h3>
          <span dir="ltr" className="shrink-0 font-display text-[10px] font-extrabold text-primary tabular-nums">
            {unitPct}%
          </span>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 text-[10.5px] text-muted-foreground tabular-nums sm:text-[11px]">
          <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
            <Star className="size-2.5 fill-amber-400 text-amber-400" />
            {unitStarsEarned}/{unitMaxStars}
          </span>
          <span dir="ltr" className="font-display">
            {firstStage}–{lastStage}
          </span>
        </span>
      </div>

      <div className="relative mt-2.5 mb-1.5 flex items-start justify-between gap-1 px-1">
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-5 top-[19px] h-1 -translate-y-1/2 rounded-full sm:inset-x-6 sm:top-[22px]",
            unitDoneCount > 0 ? "bg-success/65" : "bg-muted",
          )}
        />

        {unit.map((st) => {
          const isDone = completedSet.has(st.stageNumber);
          const isCurrent = st.stageNumber === nextStage && !isDone;
          const stars = progress.stars[st.stageNumber] ?? 0;

          return (
            <div key={st.stageNumber} className="relative z-10 flex shrink-0 flex-col items-center gap-1">
              <button
                ref={isCurrent ? currentRef : undefined}
                type="button"
                onClick={() => onOpen(st)}
                aria-label={`المرحلة ${st.stageNumber}`}
                className={cn(
                  "relative grid size-[38px] sm:size-[44px] shrink-0 place-items-center rounded-full font-display text-xs sm:text-[15px] font-bold tabular-nums transition-transform duration-100 active:scale-95",
                  isCurrent ? "node-current" : isDone ? "node-done" : "node-idle",
                )}
              >
                <span>{st.stageNumber}</span>
                {isDone && (
                  <Check
                    className="absolute -left-0.5 -top-0.5 size-3.5 rounded-full bg-background p-0.5 text-success shadow-xs"
                    strokeWidth={3}
                  />
                )}
              </button>
              <span aria-hidden="true" className="flex items-center gap-[1px]">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={cn("size-2", s <= stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30")}
                  />
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
});

const ExamUnitSection = React.memo(function ExamUnitSection({
  cert,
  unit,
  unitNumber,
  completedSet,
  nextStage,
  progress,
  currentRef,
  onOpen,
}: {
  cert: ExamCertSpec;
  unit: ExamStageSummary[];
  unitNumber: number;
  completedSet: Set<number>;
  nextStage: number;
  progress: ExamProgressState;
  currentRef: React.RefObject<HTMLButtonElement | null>;
  onOpen: (stage: ExamStageSummary) => void;
}) {
  const coords = unit.map((_, idx) => ({
    x: PATH_WIDTH / 2 + WAVE_X[(unitNumber * unit.length + idx) % WAVE_X.length],
    y: STEP_HEIGHT / 2 + idx * STEP_HEIGHT,
  }));
  const height = unit.length * STEP_HEIGHT;
  const doneCount = unit.filter((s) => completedSet.has(s.stageNumber)).length;
  const firstStage = unit[0]?.stageNumber ?? 1;
  const lastStage = unit[unit.length - 1]?.stageNumber ?? firstStage + 4;

  return (
    <section
      className="mt-8 [content-visibility:auto] [contain-intrinsic-size:520px]"
      aria-label={`الوحدة ${unitNumber}`}
    >
      <div className="surface flex items-center gap-3 rounded-2xl border border-border bg-card/70 px-4 py-3">
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl font-display text-sm font-bold",
            doneCount === unit.length ? "node-done" : "node-idle",
          )}
        >
          {unitNumber}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            الوحدة {unitNumber} · {unit[0]?.domainArabic}
          </p>
          <p className="text-[11px] text-muted-foreground tabular-nums">
            المراحل {firstStage}–{lastStage} · {unit.length * cert.questionsPerStage} سؤال {cert.shortName}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {unit.map((st) => (
            <span
              key={st.stageNumber}
              className={cn(
                "h-1.5 w-2 rounded-full",
                completedSet.has(st.stageNumber)
                  ? "bg-success"
                  : st.stageNumber === nextStage
                    ? "bg-primary"
                    : "bg-muted",
              )}
            />
          ))}
        </div>
      </div>

      <div className="grid-dots relative mx-auto mt-2 rounded-3xl" style={{ width: PATH_WIDTH, height }}>
        <svg width={PATH_WIDTH} height={height} className="pointer-events-none absolute inset-0" aria-hidden="true">
          {coords.slice(1).map((pt, idx) => {
            const prev = coords[idx];
            const prevDone = completedSet.has(unit[idx].stageNumber);
            const d = `M ${prev.x} ${prev.y} C ${prev.x} ${prev.y + STEP_HEIGHT / 2}, ${pt.x} ${pt.y - STEP_HEIGHT / 2}, ${pt.x} ${pt.y}`;
            return (
              <path
                key={idx}
                d={d}
                fill="none"
                strokeWidth={prevDone ? 7 : 5}
                strokeLinecap="round"
                strokeDasharray={prevDone ? undefined : "1 12"}
                className={prevDone ? "stroke-success/70" : "stroke-muted-foreground/35"}
              />
            );
          })}
        </svg>

        <ol>
          {unit.map((st, idx) => {
            const isDone = completedSet.has(st.stageNumber);
            const isCurrent = st.stageNumber === nextStage && !isDone;
            const stars = progress.stars[st.stageNumber] ?? 0;
            const { x, y } = coords[idx];

            return (
              <li
                key={st.stageNumber}
                className="absolute"
                style={{ left: x - NODE_SIZE / 2, top: y - NODE_SIZE / 2, width: NODE_SIZE, height: NODE_SIZE }}
              >
                {isCurrent && (
                  <>
                    <span className="pointer-events-none absolute inset-0 rounded-full bg-primary/30 animate-halo" />
                    <span className="animate-bob pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground shadow-lg">
                      {progress.completedStages.length > 0 ? "تابع" : "ابدأ"}
                      <span className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-primary" />
                    </span>
                  </>
                )}
                <button
                  ref={isCurrent ? currentRef : undefined}
                  type="button"
                  onClick={() => onOpen(st)}
                  aria-label={`المرحلة ${st.stageNumber}`}
                  className={cn(
                    "relative grid size-full place-items-center rounded-full transition active:translate-y-1",
                    isDone ? "node-done" : isCurrent ? "node-current" : "node-idle",
                  )}
                >
                  <span className="font-display text-xl font-bold tabular-nums">{st.stageNumber}</span>
                  {isDone && (
                    <Check
                      className="absolute -left-0.5 -top-0.5 size-5 rounded-full bg-background p-0.5 text-success"
                      strokeWidth={3}
                    />
                  )}
                </button>
                <span className="absolute -bottom-6 left-1/2 flex -translate-x-1/2 gap-0.5">
                  {[1, 2, 3].map((sIdx) => (
                    <Star
                      key={sIdx}
                      className={cn("size-3", sIdx <= stars ? "fill-reward text-reward" : "text-muted-foreground/35")}
                    />
                  ))}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
});

function ExamStagePreviewSheet({
  cert,
  stageSummary,
  uid,
  progress,
  isDone,
  onClose,
}: {
  cert: ExamCertSpec;
  stageSummary: ExamStageSummary;
  uid?: string | null;
  progress: ExamProgressState;
  isDone: boolean;
  onClose: () => void;
}) {
  const [bundle, setBundle] = useState<ExamStageBundle | null>(null);
  const [loadErr, setLoadErr] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setBundle(null);
    setLoadErr(false);
    void loadExamStage(cert.id, stageSummary.stageNumber)
      .then((loaded) => {
        if (!cancelled) setBundle(loaded);
      })
      .catch(() => {
        if (!cancelled) setLoadErr(true);
      });
    return () => {
      cancelled = true;
    };
  }, [cert.id, stageSummary.stageNumber]);

  const stars = progress.stars[stageSummary.stageNumber] ?? 0;
  const savedSession = getSavedExamSession(cert.id, stageSummary.stageNumber, uid);
  const hasSaved = Boolean(savedSession && savedSession.pos > 0);
  const targetDir = getExamTargetDir(cert.lang);

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={`المرحلة ${stageSummary.stageNumber}`}
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto w-full max-w-md animate-rise rounded-t-3xl p-5 pb-8"
      >
        <div className="flex items-start gap-4">
          <div
            className={cn(
              "grid size-14 shrink-0 place-items-center rounded-full",
              isDone ? "node-done" : "node-current",
            )}
          >
            <span className="font-display text-xl font-bold tabular-nums">
              {stageSummary.stageNumber}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">
              <span dir="ltr" className="font-display font-semibold">
                {stageSummary.tierCode}
              </span>{" "}
              · {stageSummary.domainArabic}
            </p>
            <h2 className="mt-0.5 text-lg font-extrabold text-foreground" dir="ltr">
              {stageSummary.domainTitle}
            </h2>
            {isDone && (
              <div className="mt-1 flex items-center gap-1">
                {[1, 2, 3].map((i) => (
                  <Star
                    key={i}
                    className={cn(
                      "size-4",
                      i <= stars ? "fill-reward text-reward" : "text-muted-foreground/30",
                    )}
                  />
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 place-items-center rounded-full bg-secondary text-secondary-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-muted-foreground">
            مفردات المرحلة المعتمدة ({bundle?.vocab.length ?? "..."} مفردة + {cert.questionsPerStage} سؤال)
          </p>
          {loadErr ? (
            <p className="py-4 text-center text-xs text-destructive">تعذّر التحميل.</p>
          ) : !bundle ? (
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-8 w-20 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {bundle.vocab.slice(0, 8).map((v) => (
                <span
                  key={v.id}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 py-1 text-xs"
                >
                  <span dir={targetDir} className="font-bold text-foreground">
                    {v.term}
                  </span>
                  <span className="text-muted-foreground">{v.arabic}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {bundle && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
            <Headphones className="size-3.5 shrink-0 text-primary" />
            <span className="truncate">
              يشمل: استماع + قراءة استدلالية + قواعد + محادثة ({cert.questionsPerStage} سؤال)
            </span>
          </div>
        )}

        <Button asChild size="lg" className="mt-5 w-full rounded-2xl text-base font-extrabold">
          <Link to={`/exam-mastery/${cert.id}/${stageSummary.stageNumber}`} onClick={onClose}>
            {hasSaved
              ? `أكمل التقدّم (${savedSession!.pos + 1}/${savedSession!.queue.length})`
              : isDone
                ? `مراجعة المرحلة (${cert.questionsPerStage} سؤال)`
                : `ابدأ المرحلة (${cert.questionsPerStage} سؤال)`}
          </Link>
        </Button>
      </div>
    </div>,
    document.body,
  );
}

function ExamTierPickerSheet({
  cert,
  viewIdx,
  doneFn,
  onPick,
  onClose,
}: {
  cert: ExamCertSpec;
  viewIdx: number;
  doneFn: (idx: number) => number;
  onPick: (idx: number) => void;
  onClose: () => void;
}) {
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="تبديل المستوى"
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto max-h-[82dvh] w-full max-w-md overflow-y-auto animate-rise rounded-t-3xl p-5 pb-8"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-foreground">
            مستويات {cert.shortName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 place-items-center rounded-full bg-secondary"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="grid gap-2">
          {cert.tiers.map((tier) => {
            const total = tier.endStage - tier.startStage + 1;
            const done = doneFn(tier.index);
            const active = tier.index === viewIdx;
            return (
              <button
                key={tier.code}
                type="button"
                onClick={() => onPick(tier.index)}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-2xl border-2 p-3.5 text-start transition active:scale-[0.98]",
                  active ? "border-primary bg-accent" : "border-border bg-card",
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span dir="ltr" className="font-display text-sm font-black text-primary">
                      {tier.code}
                    </span>
                    <span className="truncate text-sm font-bold text-foreground">{tier.name}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{tier.subtitle}</p>
                </div>
                <span className="shrink-0 font-display text-xs font-extrabold text-muted-foreground tabular-nums">
                  {done}/{total}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function ExamErrorLogSheet({
  errors,
  onClear,
  onClose,
}: {
  errors: ExamProgressState["errorLog"];
  onClear: () => void;
  onClose: () => void;
}) {
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="سجل الأخطاء"
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto max-h-[82dvh] w-full max-w-md overflow-y-auto animate-rise rounded-t-3xl p-5 pb-8"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-foreground">
            سجل الأخطاء ({errors.length})
          </h2>
          <div className="flex items-center gap-1.5">
            {errors.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-2.5 py-1 text-xs font-bold text-destructive"
              >
                <Trash2 className="size-3.5" />
                <span>مسح</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="grid size-8 place-items-center rounded-full bg-secondary"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {errors.length === 0 ? (
          <p className="py-10 text-center text-xs text-muted-foreground">
            لا توجد أخطاء مسجّلة حتى الآن.
          </p>
        ) : (
          <div className="space-y-2.5">
            {errors.map((err) => (
              <div key={err.id} className="rounded-2xl border border-border bg-card p-3 text-xs">
                <p className="font-bold text-foreground">
                  المرحلة {err.stageNumber} · {err.prompt}
                </p>
                <p className="mt-1 text-destructive">إجابتك: {err.userAnswer}</p>
                <p className="mt-0.5 text-success">الصحيح: {err.correctAnswer}</p>
                <p className="mt-1 text-muted-foreground">{err.explanation}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
