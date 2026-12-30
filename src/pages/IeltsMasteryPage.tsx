import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Headphones,
  Mic,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { getAllIeltsStageSummaries } from "../data/ielts/domains";
import { useIeltsProgress } from "../data/ielts/progress";
import type { IeltsBandTier } from "../data/ielts/types";
import { assetUrl } from "../lib/assetUrl";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { cn } from "../lib/utils";

const SATURN_CARD_BG = assetUrl("/assets/aistudio/1798474237910_ac913c58.jpg");
const STAGES_PER_CHAPTER = 30;
const CHAPTER_COUNT = 10;

const BAND_FILTERS: Array<{ value: "all" | IeltsBandTier; label: string }> = [
  { value: "all", label: "الكل" },
  { value: "6.5-7.0", label: "Band 6.5–7.0" },
  { value: "7.5", label: "Band 7.5" },
  { value: "8.0", label: "Band 8.0" },
  { value: "8.5-9.0", label: "Band 8.5–9.0" },
];

export function IeltsMasteryPage() {
  const { user, ready } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const { progress, completedCount, totalStages, clearErrorLog } = useIeltsProgress(user?.id);

  const [activeTab, setActiveTab] = useState<"stages" | "errors">("stages");
  const [chapterIndex, setChapterIndex] = useState(0);
  const [bandFilter, setBandFilter] = useState<"all" | IeltsBandTier>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "done">("all");
  const [query, setQuery] = useState("");

  const allSummaries = useMemo(() => getAllIeltsStageSummaries(), []);
  const completedSet = useMemo(() => new Set(progress.completedStages), [progress.completedStages]);

  const isFiltering =
    bandFilter !== "all" || statusFilter !== "all" || query.trim().length > 0;

  const visibleStages = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = isFiltering
      ? allSummaries
      : allSummaries.slice(
          chapterIndex * STAGES_PER_CHAPTER,
          (chapterIndex + 1) * STAGES_PER_CHAPTER,
        );

    return base.filter((stage) => {
      if (bandFilter !== "all" && stage.bandTier !== bandFilter) return false;
      const done = completedSet.has(stage.stageNumber);
      if (statusFilter === "done" && !done) return false;
      if (statusFilter === "pending" && done) return false;
      if (!q) return true;
      return (
        String(stage.stageNumber).includes(q) ||
        stage.title.toLowerCase().includes(q) ||
        stage.arabicTitle.includes(q) ||
        stage.domainTitle.toLowerCase().includes(q) ||
        stage.domainArabic.includes(q)
      );
    });
  }, [allSummaries, bandFilter, chapterIndex, completedSet, isFiltering, query, statusFilter]);

  if (!ready) return null;
  if (!isDev) return <Navigate to="/" replace />;

  const pct = Math.max(
    completedCount > 0 ? 4 : 2,
    Math.min(100, Math.round((completedCount / totalStages) * 100)),
  );
  const resumeStage = Math.max(1, Math.min(totalStages, progress.lastVisitedStage || 1));

  return (
    <div className="mx-auto min-h-screen w-full max-w-3xl px-4 pb-28 pt-4" dir="rtl">
      {/* Top Bar */}
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <Link
          to="/paths"
          className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C8B69E]/60 bg-[#FAF6EE] px-3.5 text-[12px] font-bold text-foreground shadow-sm transition active:scale-95"
        >
          <ArrowRight className="size-4" />
          <span>المسارات</span>
        </Link>

        <span className="glass-pill inline-flex h-7 items-center gap-1 rounded-full border border-[#D4AF37]/45 bg-[#3E2723]/10 px-2.5 text-[10.5px] font-extrabold text-[#6B4423] dark:text-[#F5D78E]">
          <Sparkles className="size-3" />
          <span>Developer Only</span>
        </span>
      </div>

      {/* Organic Planetary Hero Card */}
      <div
        dir="ltr"
        className="relative mb-5 overflow-hidden rounded-[26px] border border-[#C99B63]/65 bg-[#23140A] p-5 shadow-[0_18px_36px_-16px_rgba(24,12,4,0.68),inset_0_0_0_1px_rgba(255,235,198,0.18)] sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden bg-[#1D0F07]"
        >
          <img
            src={SATURN_CARD_BG}
            alt=""
            className="saturn-drift-img size-full object-cover object-right opacity-90"
          />
          <div className="saturn-ring-glint pointer-events-none absolute -top-1/2 right-[4%] h-[200%] w-28" />
          <div className="pointer-events-none absolute inset-y-0 left-0 w-[72%] bg-[linear-gradient(90deg,rgba(20,10,4,0.92)_0%,rgba(20,10,4,0.68)_62%,rgba(20,10,4,0)_100%)]" />
        </div>

        <div dir="rtl" className="relative z-10 flex max-w-[360px] flex-col items-start gap-2.5">
          <h1 className="text-[26px] font-black leading-tight tracking-tight text-[#FFF6E5] drop-shadow-[0_2px_10px_rgba(12,6,2,0.85)] sm:text-[30px]">
            IELTS Mastery
          </h1>

          <div className="flex items-center gap-2 text-[13px] font-bold text-[#F0DFC2] tabular-nums">
            <span>{completedCount} / {totalStages}</span>
            <span className="h-1 w-1 rounded-full bg-[#E5C185]/70" />
            <span>{progress.masteredVocabIds.length} مفردة متقنة</span>
          </div>

          <div className="h-[11px] w-full max-w-[240px] overflow-hidden rounded-full border border-[#E7C68E]/45 bg-[#1B0E06]/75 p-[1.5px]">
            <div
              className="h-full rounded-full bg-[linear-gradient(180deg,#FDE8B0_0%,#E2AB4B_54%,#B77B20_100%)] shadow-[0_0_10px_rgba(244,196,104,0.6)] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>

          <Link
            to={`/ielts-mastery/${resumeStage}`}
            className="mt-1 inline-flex h-10 items-center gap-2 rounded-[13px] border border-[#F5DAA6]/75 bg-[linear-gradient(180deg,#F9E7BE_0%,#E1B263_100%)] px-4 text-[13px] font-extrabold text-[#2B170A] shadow-[0_8px_20px_-6px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,250,235,0.85)] transition hover:brightness-105 active:scale-95"
          >
            <span>متابعة المرحلة {resumeStage}</span>
            <ArrowLeft className="size-4" />
          </Link>
        </div>
      </div>

      {/* Main Tab Switch: Stages vs Error Log */}
      <div className="glass-panel mb-4 flex items-center gap-1.5 rounded-2xl border border-[#C8B69E]/60 bg-[#FAF6EE] p-1.5 shadow-sm">
        <button
          type="button"
          onClick={() => setActiveTab("stages")}
          className={cn(
            "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-[13px] font-extrabold transition active:scale-[0.98]",
            activeTab === "stages"
              ? "glass-dark-btn bg-[#3E2723] text-[#FAF6EE] shadow-sm"
              : "text-foreground/75 hover:bg-[#3E2723]/5",
          )}
        >
          <span>المراحل ({totalStages})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("errors")}
          className={cn(
            "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-[13px] font-extrabold transition active:scale-[0.98]",
            activeTab === "errors"
              ? "glass-dark-btn bg-[#3E2723] text-[#FAF6EE] shadow-sm"
              : "text-foreground/75 hover:bg-[#3E2723]/5",
          )}
        >
          <AlertTriangle className="size-3.5" />
          <span>سجل الأخطاء ({progress.errorLog.length})</span>
        </button>
      </div>

      {activeTab === "stages" ? (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="glass-panel space-y-2.5 rounded-2xl border border-[#C8B69E]/60 bg-[#FAF6EE] p-3 shadow-sm">
            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث برقم المرحلة أو المجال الأكاديمي..."
                className="h-10 w-full rounded-xl border border-[#C8B69E]/60 bg-white/75 pr-9 pl-3 text-[13px] text-foreground outline-none focus:border-primary dark:bg-black/25"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {BAND_FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setBandFilter(f.value)}
                  className={cn(
                    "h-8 rounded-full border px-3 text-[11px] font-extrabold transition active:scale-95",
                    bandFilter === f.value
                      ? "glass-dark-btn border-[#3E2723] bg-[#3E2723] text-[#FAF6EE]"
                      : "glass-pill border-[#C8B69E]/60 bg-white/60 text-foreground/80 dark:bg-black/20",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "جميع الحالات" },
                  { id: "pending", label: "غير مكتملة" },
                  { id: "done", label: "مكتملة" },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatusFilter(s.id)}
                  className={cn(
                    "h-7 rounded-full border px-2.5 text-[11px] font-bold transition active:scale-95",
                    statusFilter === s.id
                      ? "border-[#B77B20] bg-[#E2AB4B]/25 text-[#5A3912] dark:text-[#FDE8B0]"
                      : "border-[#C8B69E]/50 bg-transparent text-muted-foreground",
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* 10 Chapter Range Buttons (1–30 … 271–300) */}
          {!isFiltering && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {Array.from({ length: CHAPTER_COUNT }, (_, idx) => {
                const start = idx * STAGES_PER_CHAPTER + 1;
                const end = (idx + 1) * STAGES_PER_CHAPTER;
                const doneInChapter = allSummaries
                  .slice(start - 1, end)
                  .filter((st) => completedSet.has(st.stageNumber)).length;
                const active = chapterIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setChapterIndex(idx)}
                    className={cn(
                      "shrink-0 rounded-xl border px-3 py-2 text-center transition active:scale-95",
                      active
                        ? "glass-dark-btn border-[#3E2723] bg-[#3E2723] text-[#FAF6EE] shadow-sm"
                        : "glass-pill border-[#C8B69E]/60 bg-[#FAF6EE] text-foreground/85",
                    )}
                  >
                    <div className="text-[11.5px] font-extrabold tabular-nums">
                      {start}–{end}
                    </div>
                    <div
                      className={cn(
                        "text-[9.5px] font-bold tabular-nums",
                        active ? "text-[#F5DAA6]" : "text-muted-foreground",
                      )}
                    >
                      {doneInChapter}/30
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Stage Cards Grid */}
          {visibleStages.length === 0 ? (
            <div className="glass-panel rounded-2xl border border-[#C8B69E]/60 bg-[#FAF6EE] px-4 py-10 text-center">
              <p className="text-[13px] font-bold text-muted-foreground">
                لا توجد مراحل مطابقة للبحث الحالي.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {visibleStages.map((stage) => {
                const rec = progress.stages[stage.stageNumber];
                const isDone = completedSet.has(stage.stageNumber);
                const doneModules = rec
                  ? (["vocab", "listening", "reading", "speaking"] as const).filter(
                      (k) => rec.modules?.[k],
                    ).length
                  : 0;
                return (
                  <Link
                    key={stage.stageNumber}
                    to={`/ielts-mastery/${stage.stageNumber}`}
                    className={cn(
                      "glass-panel group flex flex-col gap-2 rounded-2xl border p-3.5 shadow-sm transition hover:-translate-y-0.5 active:scale-[0.99]",
                      isDone
                        ? "border-[#B77B20]/60 bg-[#F7EFE0]"
                        : "border-[#C8B69E]/60 bg-[#FAF6EE]",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "flex size-9 shrink-0 items-center justify-center rounded-xl text-[13px] font-black tabular-nums",
                            isDone
                              ? "bg-[#B77B20] text-[#FFF8E7]"
                              : "bg-[#3E2723] text-[#FAF6EE]",
                          )}
                        >
                          {stage.stageNumber}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-extrabold text-foreground">
                            {stage.arabicTitle}
                          </div>
                          <div className="truncate text-[11px] font-medium text-muted-foreground" dir="ltr">
                            {stage.title}
                          </div>
                        </div>
                      </div>

                      {isDone && (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#B77B20]" />
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold">
                      <span className="rounded-full border border-[#C8B69E]/55 bg-white/60 px-2 py-0.5 text-[#5A3912] dark:bg-black/25 dark:text-[#F5D78E]">
                        Band {stage.bandTier}
                      </span>

                      <div className="flex items-center gap-2 text-muted-foreground">
                        <span className="inline-flex items-center gap-0.5">
                          <BookOpen className="size-3" />
                          {stage.vocabCount}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <Headphones className="size-3" />
                          {stage.listeningQuestionCount}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <Mic className="size-3" />3
                        </span>
                        <span className="tabular-nums font-extrabold text-foreground/80">
                          {doneModules}/4
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Error Log Tab */
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[12.5px] font-bold text-muted-foreground">
              أخطاء الاستماع والقراءة المحفوظة تلقائياً للمراجعة
            </p>
            {progress.errorLog.length > 0 && (
              <button
                type="button"
                onClick={clearErrorLog}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-destructive/40 bg-destructive/10 px-3 text-[11px] font-extrabold text-destructive transition active:scale-95"
              >
                <Trash2 className="size-3.5" />
                <span>مسح السجل</span>
              </button>
            )}
          </div>

          {progress.errorLog.length === 0 ? (
            <div className="glass-panel rounded-2xl border border-[#C8B69E]/60 bg-[#FAF6EE] px-4 py-12 text-center">
              <CheckCircle2 className="mx-auto mb-2 size-7 text-[#B77B20]" />
              <p className="text-[13.5px] font-extrabold text-foreground">سجل الأخطاء فارغ</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                عند إرسال إجابات الاستماع أو القراءة، ستُحفظ أي أخطاء هنا مع الشرح الكامل.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {progress.errorLog.map((err) => (
                <div
                  key={err.id}
                  className="glass-panel rounded-2xl border border-[#C8B69E]/60 bg-[#FAF6EE] p-3.5 shadow-sm"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <Link
                      to={`/ielts-mastery/${err.stageNumber}`}
                      className="inline-flex items-center gap-1 rounded-full bg-[#3E2723] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#FAF6EE]"
                    >
                      <span>مرحلة {err.stageNumber}</span>
                      <span>·</span>
                      <span>{err.module === "listening" ? "استماع" : "قراءة"}</span>
                    </Link>
                    <span className="text-[10.5px] font-bold text-muted-foreground">
                      {err.stageTitle}
                    </span>
                  </div>

                  <p className="text-[12.5px] font-bold text-foreground" dir="ltr">
                    {err.questionPrompt}
                  </p>

                  <div className="mt-2 grid grid-cols-1 gap-1.5 text-[11.5px] sm:grid-cols-2" dir="ltr">
                    <div className="rounded-xl bg-red-500/10 px-2.5 py-1.5 text-red-800 dark:text-red-300">
                      <span className="font-bold">Your answer: </span>
                      {err.userAnswer || "(empty)"}
                    </div>
                    <div className="rounded-xl bg-emerald-500/10 px-2.5 py-1.5 text-emerald-800 dark:text-emerald-300">
                      <span className="font-bold">Correct: </span>
                      {err.correctAnswer}
                    </div>
                  </div>

                  <p className="mt-2 rounded-xl bg-[#3E2723]/5 px-2.5 py-2 text-[11.5px] leading-relaxed text-foreground/85" dir="ltr">
                    {err.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
