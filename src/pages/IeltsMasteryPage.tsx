import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Award,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Headphones,
  LayoutList,
  PenTool,
  Play,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { IeltsMockExamModal } from "../components/ielts/IeltsMockExam";
import { IeltsWritingLabModal } from "../components/ielts/IeltsWritingLab";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { Button } from "../components/ui/button";
import { getAllIeltsStageSummaries } from "../data/ielts/domains";
import { loadIeltsStage } from "../data/ielts/loader";
import {
  getAllSavedIeltsSessions,
  getIeltsLevelForStage,
  getSavedIeltsSession,
  IELTS_BAND_LEVELS,
  IELTS_STAGES_PER_LEVEL,
  IELTS_STAGES_PER_UNIT,
  IELTS_TOTAL_STAGES,
  useIeltsProgress,
} from "../data/ielts/progress";
import type {
  IeltsProgressState,
  IeltsStage,
  IeltsStageSummary,
} from "../data/ielts/types";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { formatReadablePron } from "../lib/ipaToArabic";
import { canUseExamPaths, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

const PATH_WIDTH = 288;
const STEP_HEIGHT = 104;
const NODE_SIZE = 64;
const WAVE_X = [0, 32, 52, 32, 0, -32, -52, -32];

export function IeltsMasteryPage() {
  const { user, ready: authReady } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);
  const [prefs, updatePrefs, prefsReady] = usePrefs();
  const pathLayout = prefs.pathLayout === "winding" ? "winding" : "rows";
  const isTablet = prefs.deviceMode === "tablet";

  const {
    progress,
    completedCount,
    totalStars,
    totalStages,
    clearSession,
    clearErrorLog,
    saveMockResult,
    markWritingTaskDone,
  } = useIeltsProgress(user?.id);

  const allSummaries = useMemo(() => getAllIeltsStageSummaries(), []);
  const completedSet = useMemo(
    () => new Set(progress.completedStages),
    [progress.completedStages],
  );

  // Determine the user's current active uncompleted stage (1..300)
  const nextStage = useMemo(() => {
    for (let s = 1; s <= IELTS_TOTAL_STAGES; s++) {
      if (!completedSet.has(s)) return s;
    }
    return IELTS_TOTAL_STAGES;
  }, [completedSet]);

  const finishedAll = completedCount >= IELTS_TOTAL_STAGES;
  const activeLevelFromProgress = getIeltsLevelForStage(nextStage);

  const [searchParams, setSearchParams] = useSearchParams();
  const [pickedLevel, setPickedLevel] = useState<number | null>(null);
  const [selectedStage, setSelectedStage] = useState<IeltsStageSummary | null>(null);
  const [levelModalOpen, setLevelModalOpen] = useState(false);
  const [errorModalOpen, setErrorModalOpen] = useState(false);
  const [writingLabOpen, setWritingLabOpen] = useState(false);
  const [mockExamOpen, setMockExamOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [jumpCount, setJumpCount] = useState(0);
  const currentRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const rawLevel = searchParams.get("level");
    if (rawLevel !== null) {
      const n = Number(rawLevel);
      if (Number.isInteger(n) && n >= 0 && n <= 5) {
        setPickedLevel(n);
      }
      const next = new URLSearchParams(searchParams);
      next.delete("level");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const viewLevel = pickedLevel ?? activeLevelFromProgress;
  const levelInfo = IELTS_BAND_LEVELS[viewLevel] ?? IELTS_BAND_LEVELS[0];

  useEffect(() => {
    if (!prefsReady || !authReady) return;
    if (jumpCount === 0 && viewLevel !== activeLevelFromProgress) return;
    currentRef.current?.scrollIntoView({
      block: "center",
      behavior: jumpCount ? "smooth" : "auto",
    });
  }, [prefsReady, authReady, jumpCount, viewLevel, activeLevelFromProgress]);

  const getLevelDone = React.useCallback(
    (lvlIdx: number) => {
      const info = IELTS_BAND_LEVELS[lvlIdx];
      if (!info) return 0;
      let done = 0;
      for (let s = info.startStage; s <= info.endStage; s++) {
        if (completedSet.has(s)) done++;
      }
      return done;
    },
    [completedSet],
  );

  const stagesInView = useMemo(
    () =>
      allSummaries.slice(
        Math.max(0, levelInfo.startStage - 1),
        Math.min(allSummaries.length, levelInfo.endStage),
      ),
    [allSummaries, levelInfo.startStage, levelInfo.endStage],
  );

  const units = useMemo(() => {
    const list: IeltsStageSummary[][] = [];
    for (let i = 0; i < stagesInView.length; i += IELTS_STAGES_PER_UNIT) {
      list.push(stagesInView.slice(i, i + IELTS_STAGES_PER_UNIT));
    }
    return list;
  }, [stagesInView]);

  const doneInView = useMemo(
    () => stagesInView.filter((s) => completedSet.has(s.stageNumber)).length,
    [stagesInView, completedSet],
  );
  const pctInView = stagesInView.length
    ? Math.round((doneInView / stagesInView.length) * 100)
    : 0;
  const starsInView = useMemo(
    () =>
      stagesInView.reduce(
        (sum, s) => sum + (progress.stars[s.stageNumber] ?? 0),
        0,
      ),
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
          s.arabicTitle.includes(q) ||
          s.title.toLowerCase().includes(q) ||
          s.domainArabic.includes(q) ||
          s.domainTitle.toLowerCase().includes(q),
      )
      .slice(0, 40);
  }, [allSummaries, query]);

  const savedCheckpoints = getAllSavedIeltsSessions(user?.id);
  const latestCheckpoint = savedCheckpoints[0] ?? null;
  const bestMock = useMemo(() => {
    const list = progress.mockHistory ?? [];
    if (!list.length) return null;
    return list.reduce((best, cur) => (cur.overallBand > best.overallBand ? cur : best), list[0]);
  }, [progress.mockHistory]);

  if (!authReady) return null;
  if (!hasExamAccess) return <Navigate to="/paths" replace />;

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-md overflow-x-clip pb-28 md:max-w-3xl"
    >
      {/* Sticky Regular-Path Style Header */}
      <div className="path-sticky-header sticky top-0 z-30 border-b border-border bg-background/95 px-3 py-2.5 sm:px-4 md:px-6">
        <header className="flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <Button
              asChild
              variant="secondary"
              size="icon"
              className="size-8 shrink-0 rounded-full sm:size-9"
            >
              <Link to="/paths" aria-label="رجوع للمسارات">
                <ChevronRight className="size-4" />
              </Link>
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold text-foreground sm:text-base">
                مسار <span dir="ltr" className="font-display">IELTS</span> الاحترافي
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
                title="أسطر أفقية"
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
                title="متعرج"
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
              onClick={() => setLevelModalOpen(true)}
              aria-haspopup="dialog"
              aria-label={`المستوى: ${levelInfo.code}، اضغط للتغيير`}
              className="flex h-7 shrink-0 items-center gap-0.5 rounded-xl border border-border bg-card px-2 text-[11px] font-semibold transition active:scale-95 whitespace-nowrap sm:h-8 sm:gap-1 sm:px-2.5"
            >
              <span dir="ltr" className="font-display font-bold">
                {levelInfo.code}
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
                    {levelInfo.code}
                  </span>{" "}
                  · {levelInfo.name}
                </h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground tabular-nums">
                  <span>
                    {doneInView}/{IELTS_STAGES_PER_LEVEL} مرحلة
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
                    <Star className="size-3 fill-amber-400 text-amber-400" />
                    {starsInView}/{IELTS_STAGES_PER_LEVEL * 3}
                  </span>
                  <span>· {progress.masteredVocabIds.length} مفردة متقنة</span>
                </p>
              </div>
              {!finishedAll ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setPickedLevel(activeLevelFromProgress);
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
                <span className="text-xs font-bold text-success">ختمت المسار كامل!</span>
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

            {/* 6 Band Tier Buttons */}
            <div className="mt-3 grid grid-cols-6 gap-1" dir="ltr">
              {IELTS_BAND_LEVELS.map((info) => {
                const isSel = info.index === viewLevel;
                return (
                  <button
                    key={info.code}
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setPickedLevel(info.index);
                    }}
                    className={cn(
                      "h-7 rounded-lg font-display text-[10.5px] font-bold transition whitespace-nowrap",
                      isSel
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {info.code.replace("Band ", "")}
                  </button>
                );
              })}
            </div>

            <p className="mt-2.5 border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
              كل مرحلة تضم 100 سؤال مكثف: مفردات وتلازمات + استماع (1–2 دقيقة) + قراءة أكاديمية + رسوم بيانية Task 1 + تصحيح الأخطاء + محادثة.
            </p>

            {/* Band 9 Writing Lab & Timed Full Mock Exam Launchers */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWritingLabOpen(true)}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-start transition hover:border-primary/50 active:scale-[0.98]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-foreground">
                    مختبر الكتابة
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    Task 1 & 2 · تقييم الممتحن
                  </p>
                </div>
                <PenTool className="size-4 shrink-0 text-primary" />
              </button>

              <button
                type="button"
                onClick={() => setMockExamOpen(true)}
                className="flex items-center justify-between gap-2 rounded-xl border border-primary/40 bg-primary/8 px-3 py-2.5 text-start transition hover:bg-primary/14 active:scale-[0.98]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-foreground">
                    محاكي الاختبار الكامل
                  </p>
                  <p className="truncate text-[10px] font-bold text-primary" dir="ltr">
                    {bestMock ? `Best: Band ${bestMock.overallBand.toFixed(1)}` : "Band 0.5–9.0 Score"}
                  </p>
                </div>
                <Award className="size-4 shrink-0 text-primary" />
              </button>
            </div>

            {/* Direct Workplace / Career English Paths Switcher */}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link
                to="/exam-mastery/en-ielts-gt"
                className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/8 px-3 py-2 text-start transition hover:bg-amber-500/14 active:scale-[0.98]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-foreground">
                    مسار آيلتس العمل والهجرة
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    العقود، الرسائل والموارد البشرية
                  </p>
                </div>
                <ChevronLeft className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
              </Link>

              <Link
                to="/exam-mastery/en-toeic"
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-start transition hover:border-primary/50 active:scale-[0.98]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-foreground">
                    إنجليزية الشركات والأعمال
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    المشتريات، التدقيق والشحن الدولي
                  </p>
                </div>
                <ChevronLeft className="size-4 shrink-0 text-primary" />
              </Link>
            </div>

            <Link
              to="/listen-analyze?lang=en"
              className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-primary/35 bg-primary/[0.06] px-3 py-2 text-start transition hover:bg-primary/12 active:scale-[0.98]"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-foreground">
                  استمع وحلل (500 جلسة × 20 دقيقة)
                </p>
                <p className="truncate text-[10px] text-muted-foreground">
                  مقابلات حية بـ12 نمط أسئلة، تصحيح بالصوت، وتقييم ممتحن فوري
                </p>
              </div>
              <Headphones className="size-4 shrink-0 text-primary" />
            </Link>
          </section>

          {/* Saved Mid-Lesson Checkpoint Banner */}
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
                  <Button
                    asChild
                    size="sm"
                    className="h-9 rounded-xl px-3.5 text-xs font-bold whitespace-nowrap"
                  >
                    <Link to={`/ielts-mastery/${latestCheckpoint.stageNumber}`}>أكمل من هنا</Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-9 rounded-xl px-3 text-xs font-bold whitespace-nowrap"
                    onClick={() => {
                      clearSession(latestCheckpoint.stageNumber);
                      toast.success("تم مسح التوقّف السابق لتبدأ المرحلة من البداية");
                    }}
                  >
                    إعادة
                  </Button>
                </div>
              </div>
            </section>
          )}

          {/* Compact Search Bar */}
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث برقم المرحلة (1–500) أو الموضوع الأكاديمي..."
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
                            {stage.arabicTitle}
                          </p>
                          <p className="truncate text-[10.5px] text-muted-foreground" dir="ltr">
                            Band {stage.targetBand} · {stage.title}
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
            <div
              className={cn(
                "mt-2.5 grid grid-cols-1 gap-2",
                isTablet ? "md:grid-cols-2" : "md:grid-cols-2",
              )}
            >
              {units.map((unit, uIdx) => (
                <IeltsUnitRowCard
                  key={`${viewLevel}-row-${uIdx}`}
                  unit={unit}
                  unitNumber={viewLevel * 10 + uIdx + 1}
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
                <IeltsUnitSection
                  key={`${viewLevel}-wind-${uIdx}`}
                  unit={unit}
                  unitNumber={viewLevel * 10 + uIdx + 1}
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
        <IeltsStagePreviewSheet
          stageSummary={selectedStage}
          uid={user?.id}
          progress={progress}
          isDone={completedSet.has(selectedStage.stageNumber)}
          onClose={() => setSelectedStage(null)}
        />
      )}

      {levelModalOpen && (
        <IeltsBandPickerSheet
          level={viewLevel}
          done={getLevelDone}
          onPick={(lvl) => {
            setQuery("");
            setPickedLevel(lvl);
            setLevelModalOpen(false);
            window.scrollTo({ top: 0 });
          }}
          onClose={() => setLevelModalOpen(false)}
        />
      )}

      {errorModalOpen && (
        <IeltsErrorLogSheet
          errors={progress.errorLog}
          onClear={clearErrorLog}
          onClose={() => setErrorModalOpen(false)}
        />
      )}

      {writingLabOpen && (
        <IeltsWritingLabModal
          doneIds={progress.writingLabDoneIds ?? []}
          onMarkDone={markWritingTaskDone}
          onClose={() => setWritingLabOpen(false)}
        />
      )}

      {mockExamOpen && (
        <IeltsMockExamModal
          history={progress.mockHistory ?? []}
          onSaveResult={saveMockResult}
          onClose={() => setMockExamOpen(false)}
        />
      )}
    </main>
  );
}

const IeltsUnitRowCard = React.memo(function IeltsUnitRowCard({
  unit,
  unitNumber,
  completedSet,
  nextStage,
  progress,
  currentRef,
  onOpen,
}: {
  unit: IeltsStageSummary[];
  unitNumber: number;
  completedSet: Set<number>;
  nextStage: number;
  progress: IeltsProgressState;
  currentRef: React.RefObject<HTMLButtonElement | null>;
  onOpen: (stage: IeltsStageSummary) => void;
}) {
  const firstStage = unit[0]?.stageNumber ?? 1;
  const lastStage = unit[unit.length - 1]?.stageNumber ?? firstStage + 4;
  const unitDoneCount = unit.filter((s) => completedSet.has(s.stageNumber)).length;
  const unitStarsEarned = unit.reduce(
    (sum, s) => sum + (progress.stars[s.stageNumber] ?? 0),
    0,
  );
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
          <span
            dir="ltr"
            className="shrink-0 font-display text-[10px] font-extrabold text-primary tabular-nums"
          >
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

      {/* Horizontal 5-Stage 3D Circle Track */}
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
            <div
              key={st.stageNumber}
              className="relative z-10 flex shrink-0 flex-col items-center gap-1"
            >
              <button
                ref={isCurrent ? currentRef : undefined}
                type="button"
                onClick={() => onOpen(st)}
                aria-label={`المرحلة ${st.stageNumber}: ${st.arabicTitle}${isDone ? ` (مكتملة · ${stars} نجوم)` : ""}`}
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
                    className={cn(
                      "size-2",
                      s <= stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30",
                    )}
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

const IeltsUnitSection = React.memo(function IeltsUnitSection({
  unit,
  unitNumber,
  completedSet,
  nextStage,
  progress,
  currentRef,
  onOpen,
}: {
  unit: IeltsStageSummary[];
  unitNumber: number;
  completedSet: Set<number>;
  nextStage: number;
  progress: IeltsProgressState;
  currentRef: React.RefObject<HTMLButtonElement | null>;
  onOpen: (stage: IeltsStageSummary) => void;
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
            المراحل {firstStage}–{lastStage} · 500 سؤال IELTS
          </p>
        </div>
        <div className="flex items-center gap-1" aria-label={`${doneCount} من ${unit.length}`}>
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

      <div
        className="grid-dots relative mx-auto mt-2 rounded-3xl"
        style={{ width: PATH_WIDTH, height }}
      >
        <svg
          width={PATH_WIDTH}
          height={height}
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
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
                style={{
                  left: x - NODE_SIZE / 2,
                  top: y - NODE_SIZE / 2,
                  width: NODE_SIZE,
                  height: NODE_SIZE,
                }}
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
                  aria-label={`المرحلة ${st.stageNumber}: ${st.arabicTitle}`}
                  className={cn(
                    "relative grid size-full place-items-center rounded-full transition active:translate-y-1",
                    isDone ? "node-done" : isCurrent ? "node-current" : "node-idle",
                  )}
                >
                  <span className="font-display text-xl font-bold tabular-nums">
                    {st.stageNumber}
                  </span>
                  {isDone && (
                    <Check
                      className="absolute -left-0.5 -top-0.5 size-5 rounded-full bg-background p-0.5 text-success"
                      strokeWidth={3}
                    />
                  )}
                </button>
                <span
                  aria-label={`${stars} من 3 نجوم`}
                  className="absolute -bottom-6 left-1/2 flex -translate-x-1/2 gap-0.5"
                >
                  {[1, 2, 3].map((sIdx) => (
                    <Star
                      key={sIdx}
                      className={cn(
                        "size-3",
                        sIdx <= stars ? "fill-reward text-reward" : "text-muted-foreground/35",
                      )}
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

function IeltsStagePreviewSheet({
  stageSummary,
  uid,
  progress,
  isDone,
  onClose,
}: {
  stageSummary: IeltsStageSummary;
  uid?: string | null;
  progress: IeltsProgressState;
  isDone: boolean;
  onClose: () => void;
}) {
  const [stageData, setStageData] = useState<IeltsStage | null>(null);
  const [loadErr, setLoadErr] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setStageData(null);
    setLoadErr(false);
    void loadIeltsStage(stageSummary.stageNumber)
      .then((loaded) => {
        if (!cancelled) setStageData(loaded);
      })
      .catch(() => {
        if (!cancelled) setLoadErr(true);
      });
    return () => {
      cancelled = true;
    };
  }, [stageSummary.stageNumber]);

  const stars = progress.stars[stageSummary.stageNumber] ?? 0;
  const savedSession = getSavedIeltsSession(stageSummary.stageNumber, uid);
  const hasSavedProgress = Boolean(savedSession && savedSession.pos > 0);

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
                Band {stageSummary.targetBand}
              </span>{" "}
              · {stageSummary.stageNumber} من {IELTS_TOTAL_STAGES} مرحلة
            </p>
            <h2 className="text-lg font-bold">{stageSummary.arabicTitle}</h2>
            <p dir="ltr" className="truncate text-xs text-muted-foreground">
              {stageSummary.title}
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <Headphones className="size-3.5 text-primary" />
              <span>24 مصطلح · مقطعان صوتيان (1–2 د) · قراءة · كتابة ومخططات · 100 سؤال</span>
            </p>
            <span className="mt-1.5 flex items-center gap-0.5">
              {[1, 2, 3].map((idx) => (
                <Star
                  key={idx}
                  className={cn(
                    "size-4",
                    idx <= stars ? "fill-reward text-reward" : "text-muted-foreground/35",
                  )}
                />
              ))}
              {stars === 1 && !isDone && (
                <span className="ms-1.5 text-[10.5px] font-semibold text-muted-foreground">
                  أكملت النصف
                </span>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 shrink-0 place-items-center rounded-full bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-muted-foreground">
            أبرز مفردات وتلازمات هذه المرحلة
          </p>
          {stageData ? (
            <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
              {stageData.vocab.slice(0, 14).map((w) => (
                <span
                  key={w.id}
                  className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-xs"
                >
                  <b dir="ltr">{w.term}</b>{" "}
                  <span className="text-muted-foreground">{w.arabic}</span>
                  <MarkDifficultButton
                    variant="chip"
                    item={{
                      kind: "word",
                      target: w.term,
                      meaningAr: w.arabic,
                      pron: formatReadablePron(w.ipa, w.term, "en"),
                      lang: "en",
                      sourceType: "path",
                      sourceLabelAr: `IELTS Band ${stageSummary.targetBand} · مرحلة ${stageSummary.stageNumber}`,
                      sourceUrl: `/ielts-mastery/${stageSummary.stageNumber}`,
                    }}
                  />
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              {loadErr ? "تعذّر تحميل المفردات" : "جارِ التحميل…"}
            </p>
          )}
        </div>

        <div className="mt-5 space-y-2">
          {hasSavedProgress && (
            <p className="text-center text-xs font-semibold text-primary">
              محفوظ عند السؤال {savedSession!.pos + 1} من {savedSession!.queue.length}
            </p>
          )}
          <Button asChild className="h-14 w-full rounded-2xl text-base font-bold">
            <Link to={`/ielts-mastery/${stageSummary.stageNumber}`}>
              <Play className="size-5" />
              <span>
                {hasSavedProgress
                  ? `كمّل من السؤال ${savedSession!.pos + 1}`
                  : isDone
                    ? "أعد التمرين"
                    : "ابدأ المرحلة (100 سؤالاً)"}
              </span>
            </Link>
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function IeltsBandPickerSheet({
  level,
  done,
  onPick,
  onClose,
}: {
  level: number;
  done: (lvl: number) => number;
  onPick: (lvl: number) => void;
  onClose: () => void;
}) {
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="اختر مستوى IELTS"
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex max-h-[85vh] w-full max-w-md animate-rise flex-col rounded-t-3xl px-4 pb-8 pt-3"
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/40" />
        <div className="mt-3 flex items-center justify-between px-1">
          <div>
            <h2 className="text-lg font-bold">اختر مستوى IELTS</h2>
            <p className="text-xs text-muted-foreground">
              6 مستويات متصاعدة · 500 مرحلة مكثفة حتى Band 9.0+
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 place-items-center rounded-full bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        <ul className="mt-4 grid gap-2 overflow-y-auto pb-2">
          {IELTS_BAND_LEVELS.map((info) => {
            const completed = done(info.index);
            const selected = info.index === level;
            const span = Math.max(1, info.endStage - info.startStage + 1);
            const pct = Math.round((completed / span) * 100);
            return (
              <li key={info.code}>
                <button
                  type="button"
                  onClick={() => onPick(info.index)}
                  aria-pressed={selected}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border p-3 text-start transition active:scale-[0.99]",
                    selected
                      ? "border-primary/60 bg-secondary"
                      : "border-border bg-background/40",
                  )}
                >
                  <span
                    dir="ltr"
                    className={cn(
                      "grid size-12 shrink-0 place-items-center rounded-xl font-display text-sm font-bold",
                      completed === IELTS_STAGES_PER_LEVEL
                        ? "node-done"
                        : selected
                          ? "node-current"
                          : "node-idle",
                    )}
                  >
                    {info.code.replace("Band ", "")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      {info.name}
                      <span className="text-[11px] font-normal text-muted-foreground tabular-nums">
                        · {info.startStage}–{info.endStage}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                      {info.subtitle}
                    </span>
                    <span className="mt-2 flex items-center gap-2">
                      <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-success"
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="font-display text-[10px] tabular-nums text-muted-foreground">
                        {completed}/{IELTS_STAGES_PER_LEVEL}
                      </span>
                    </span>
                  </span>
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full border",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border",
                    )}
                  >
                    {selected && <Check className="size-3.5" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body,
  );
}

function IeltsErrorLogSheet({
  errors,
  onClear,
  onClose,
}: {
  errors: IeltsProgressState["errorLog"];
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
        aria-label="سجل أخطاء IELTS"
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex max-h-[85vh] w-full max-w-lg animate-rise flex-col rounded-t-3xl px-4 pb-8 pt-3"
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/40" />
        <div className="mt-3 flex items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-lg font-bold">سجل الأخطاء للمراجعة</h2>
            <p className="text-xs text-muted-foreground">
              أخطاء الاستماع والقراءة والكتابة والمفردات المحفوظة تلقائياً
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {errors.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-destructive/10 px-3 text-[11px] font-bold text-destructive"
              >
                <Trash2 className="size-3.5" />
                <span>مسح</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="grid size-8 place-items-center rounded-full bg-muted"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pb-2">
          {errors.length === 0 ? (
            <div className="rounded-2xl border border-border bg-muted/30 px-4 py-12 text-center">
              <Check className="mx-auto mb-2 size-7 text-success" />
              <p className="text-sm font-bold text-foreground">سجل الأخطاء فارغ</p>
              <p className="mt-1 text-xs text-muted-foreground">
                عند التمرين داخل أي مرحلة، تُحفظ أخطاؤك هنا مع التحليل الكامل للرجوع إليها.
              </p>
            </div>
          ) : (
            errors.map((err) => {
              const modLabel =
                err.module === "listening"
                  ? "استماع"
                  : err.module === "reading"
                    ? "قراءة"
                    : err.module === "writing"
                      ? "كتابة"
                      : "مفردات";
              return (
                <div
                  key={err.id}
                  className="rounded-2xl border border-border bg-card p-3.5 shadow-xs"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <Link
                      to={`/ielts-mastery/${err.stageNumber}`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[10.5px] font-bold text-primary-foreground"
                    >
                      <span>مرحلة {err.stageNumber}</span>
                      <span>·</span>
                      <span>{modLabel}</span>
                    </Link>
                    <span className="truncate text-[10.5px] font-medium text-muted-foreground">
                      {err.stageTitle}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-foreground" dir="auto">
                    {err.questionPrompt}
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2" dir="auto">
                    <div className="rounded-xl bg-destructive/10 px-2.5 py-1.5 text-destructive">
                      <b>إجابتك:</b> {err.userAnswer}
                    </div>
                    <div className="rounded-xl bg-success/10 px-2.5 py-1.5 text-success">
                      <b>الصحيح:</b> {err.correctAnswer}
                    </div>
                  </div>
                  <p className="mt-2 rounded-xl bg-muted/60 px-2.5 py-2 text-[11px] leading-relaxed text-muted-foreground" dir="auto">
                    {err.explanation}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
