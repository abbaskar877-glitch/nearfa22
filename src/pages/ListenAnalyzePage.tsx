import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  ListChecks,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/button";
import {
  getSessionsForLang,
  LISTEN_ANALYZE_QUESTIONS_PER_SEGMENT,
  LISTEN_ANALYZE_SEGMENTS_PER_SESSION,
  LISTEN_ANALYZE_SESSIONS_PER_LANG,
} from "../data/listenAnalyze/generator";
import {
  getListenAnalyzeAnalytics,
  makeSessionKey,
  useListenAnalyzeProgress,
} from "../data/listenAnalyze/progress";
import type { ListenAnalyzeDifficulty } from "../data/listenAnalyze/types";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import {
  AVAILABLE_LANGS,
  canUseExamPaths,
  getLangInfo,
  getTargetTextDir,
  usePrefs,
} from "../lib/prefs";
import { cn } from "../lib/utils";

const PAGE_SIZE = 20;

export function ListenAnalyzePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [prefs] = usePrefs();
  const { user, ready: authReady } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);

  const initialLang = searchParams.get("lang") || prefs.active || "en";
  const [selectedLang, setSelectedLang] = useState(
    AVAILABLE_LANGS.includes(initialLang as (typeof AVAILABLE_LANGS)[number]) ? initialLang : "en",
  );
  const [langSearch, setLangSearch] = useState("");
  const [query, setQuery] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState<ListenAnalyzeDifficulty | "ALL">("ALL");
  const [tab, setTab] = useState<"all" | "bookmarked" | "done">("all");
  const [page, setPage] = useState(1);
  const [errorsOpen, setErrorsOpen] = useState(false);

  const { progress, toggleBookmark, clearErrors } = useListenAnalyzeProgress(user?.id);

  const allLangInfos = useMemo(
    () => AVAILABLE_LANGS.map((code) => getLangInfo(code)),
    [],
  );

  const filteredLangs = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return allLangInfos;
    return allLangInfos.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.native.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q),
    );
  }, [allLangInfos, langSearch]);

  const activeLangInfo = getLangInfo(selectedLang);
  const targetDir = getTargetTextDir(selectedLang);
  const allSessions = useMemo(() => getSessionsForLang(selectedLang), [selectedLang]);
  const analytics = useMemo(
    () => getListenAnalyzeAnalytics(progress, selectedLang),
    [progress, selectedLang],
  );
  const langErrors = useMemo(
    () => progress.errorLog.filter((e) => e.lang === selectedLang),
    [progress.errorLog, selectedLang],
  );

  const bookmarkSet = useMemo(() => new Set(progress.bookmarks), [progress.bookmarks]);

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allSessions.filter((s) => {
      if (difficultyFilter !== "ALL" && s.difficulty !== difficultyFilter) return false;
      const key = makeSessionKey(selectedLang, s.sessionId);
      const doneSegs = progress.sessions[key]?.completedSegments?.length ?? 0;
      if (tab === "bookmarked" && !bookmarkSet.has(key)) return false;
      if (tab === "done" && doneSegs < LISTEN_ANALYZE_SEGMENTS_PER_SESSION) return false;
      if (!q) return true;
      return (
        String(s.sessionId).includes(q) ||
        s.titleAr.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.domainAr.toLowerCase().includes(q) ||
        s.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [allSessions, difficultyFilter, tab, query, selectedLang, progress.sessions, bookmarkSet]);

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageSessions = useMemo(
    () => filteredSessions.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredSessions, safePage],
  );

  const chooseLang = (code: string) => {
    setSelectedLang(code);
    setPage(1);
    setSearchParams({ lang: code }, { replace: true });
  };

  if (!authReady) return null;
  if (!hasExamAccess) return <Navigate to="/paths" replace />;

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-md overflow-x-clip pb-36 md:max-w-3xl"
    >
      {/* Sticky Header */}
      <div className="path-sticky-header sticky top-0 z-30 border-b border-border bg-background/95 px-3 py-2.5 sm:px-4 md:px-6">
        <header className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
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
                استمع وحلل
              </h1>
              <p className="text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                {LISTEN_ANALYZE_SESSIONS_PER_LANG} صوت لكل لغة × 20 دقيقة · {AVAILABLE_LANGS.length} لغة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setErrorsOpen(true)}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-2.5 text-xs font-bold transition active:scale-95"
          >
            <AlertTriangle className="size-3.5 text-amber-500" />
            <span>الأخطاء</span>
            {langErrors.length > 0 && (
              <span className="font-display text-[11px] font-black text-destructive tabular-nums">
                {langErrors.length}
              </span>
            )}
          </button>
        </header>
      </div>

      <div className="space-y-4 px-4 pt-3.5 md:px-6">
        {/* Hero Overview & Analytics */}
        <section className="surface glass-panel rounded-2xl p-4">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary">
              <Headphones className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-extrabold text-foreground">
                مختبر الاستماع التحليلي الطويل — {activeLangInfo.flag} {activeLangInfo.name}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                كل تسجيل مدته 20 دقيقة ويتوقف تلقائياً كل دقيقتين ليعرض لك 20 سؤالاً متنوعاً (اختيارات، أكمل، صح/خطأ/غير مذكور، صحّح الخطأ، إملاء سمعي، ترتيب أفكار، نبرة المتحدث، ومطابقة).
              </p>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-4 gap-2 text-center">
            <div className="rounded-xl border border-border/70 bg-background/70 p-2">
              <p className="font-display text-sm font-black text-foreground tabular-nums">
                {analytics.completedSessions}
              </p>
              <p className="text-[10px] font-semibold text-muted-foreground">جلسات مكتملة</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/70 p-2">
              <p className="font-display text-sm font-black text-foreground tabular-nums">
                {analytics.completedSegments}
              </p>
              <p className="text-[10px] font-semibold text-muted-foreground">مقاطع محللة</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/70 p-2">
              <p className="font-display text-sm font-black text-primary tabular-nums">
                {analytics.accuracyPct}%
              </p>
              <p className="text-[10px] font-semibold text-muted-foreground">دقة الإجابة</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/70 p-2">
              <p className="font-display text-sm font-black text-amber-600 dark:text-amber-400 tabular-nums">
                {analytics.bookmarkedCount}
              </p>
              <p className="text-[10px] font-semibold text-muted-foreground">محفوظة</p>
            </div>
          </div>

          {/* 60-Language Switcher */}
          <div className="relative mt-3.5">
            <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={langSearch}
              onChange={(e) => setLangSearch(e.target.value)}
              placeholder="اختر أو ابحث بين 60 لغة عالمية..."
              className="h-9 w-full rounded-xl border border-border bg-background pr-9 pl-3 text-xs text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
            {filteredLangs.map((l) => {
              const active = l.code === selectedLang;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => chooseLang(l.code)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-primary/40",
                  )}
                >
                  <span>{l.flag}</span>
                  <span>{l.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Session Search & Filters */}
        <section className="space-y-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={`ابحث برقم الصوت (1–${LISTEN_ANALYZE_SESSIONS_PER_LANG}) أو المجال أو الكلمة المفتاحية...`}
              className="h-10 w-full rounded-xl border border-border bg-card pr-10 pl-3 text-xs text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5 overflow-x-auto">
              {(
                [
                  { id: "all", label: `الكل (${allSessions.length})` },
                  { id: "bookmarked", label: `المحفوظة (${analytics.bookmarkedCount})` },
                  { id: "done", label: `المكتملة (${analytics.completedSessions})` },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setPage(1);
                  }}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-[11px] font-bold whitespace-nowrap transition",
                    tab === item.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex gap-1">
              {(["ALL", "B1–B2", "B2–C1", "C1–C2"] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  dir={diff === "ALL" ? "rtl" : "ltr"}
                  onClick={() => {
                    setDifficultyFilter(diff);
                    setPage(1);
                  }}
                  className={cn(
                    "rounded-lg border px-2 py-1 text-[10px] font-extrabold transition",
                    difficultyFilter === diff
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-card text-muted-foreground",
                  )}
                >
                  {diff === "ALL" ? "كل المستويات" : diff}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Audio Sessions Grid */}
        {pageSessions.length === 0 ? (
          <div className="surface glass-panel rounded-2xl p-8 text-center text-xs text-muted-foreground">
            لا توجد تسجيلات مطابقة للبحث أو الفلتر المحدد.
          </div>
        ) : (
          <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {pageSessions.map((session) => {
              const key = makeSessionKey(selectedLang, session.sessionId);
              const rec = progress.sessions[key];
              const doneSegs = rec?.completedSegments?.length ?? 0;
              const isDone = doneSegs >= LISTEN_ANALYZE_SEGMENTS_PER_SESSION;
              const pct = Math.round((doneSegs / LISTEN_ANALYZE_SEGMENTS_PER_SESSION) * 100);
              const isSaved = bookmarkSet.has(key);

              return (
                <article
                  key={key}
                  className="surface glass-panel flex flex-col justify-between rounded-2xl border border-border p-4 transition hover:border-primary/40"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-xl font-display text-xs font-black tabular-nums",
                            isDone
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : doneSegs > 0
                                ? "bg-primary/15 text-primary"
                                : "bg-muted text-muted-foreground",
                          )}
                        >
                          {session.sessionId}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-foreground">
                            {session.titleAr}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-muted-foreground">
                            <span dir="ltr" className="text-primary">
                              {session.examBadge}
                            </span>
                            <span>·</span>
                            <span dir="ltr">{session.difficulty}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleBookmark(selectedLang, session.sessionId)}
                        aria-label={isSaved ? "إزالة من المحفوظة" : "حفظ الجلسة"}
                        className="grid size-8 shrink-0 place-items-center rounded-xl border border-border bg-background/70 transition active:scale-90"
                      >
                        <Bookmark
                          className={cn(
                            "size-3.5",
                            isSaved ? "fill-amber-400 text-amber-500" : "text-muted-foreground",
                          )}
                        />
                      </button>
                    </div>

                    <p
                      dir={targetDir}
                      className="mt-2.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground"
                    >
                      {session.previewText}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10.5px] font-bold text-muted-foreground tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3 text-primary" />
                        20 دقيقة ({LISTEN_ANALYZE_SEGMENTS_PER_SESSION} × 2 د)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ListChecks className="size-3 text-primary" />
                        {LISTEN_ANALYZE_QUESTIONS_PER_SEGMENT} سؤال/مقطع ({session.totalQuestions} إجمالي)
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        {isDone && <CheckCircle2 className="size-3 text-emerald-500" />}
                        {doneSegs}/{LISTEN_ANALYZE_SEGMENTS_PER_SESSION} مقاطع مكتملة
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <Button asChild size="sm" className="h-9 w-full rounded-xl text-xs font-extrabold">
                      <Link to={`/listen-analyze/${encodeURIComponent(selectedLang)}/${session.sessionId}`}>
                        <Headphones className="size-3.5" />
                        <span>{doneSegs > 0 && !isDone ? "تابع التحليل" : isDone ? "إعادة الاستماع" : "ابدأ الاستماع والتحليل"}</span>
                      </Link>
                    </Button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <nav
            aria-label="تنقل صفحات التسجيلات"
            className="flex items-center justify-between gap-2 pt-1"
          >
            <Button
              variant="secondary"
              size="sm"
              className="h-9 rounded-xl text-xs font-bold"
              disabled={safePage <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <ChevronRight className="size-4" />
              السابق
            </Button>

            <span className="text-xs font-bold text-muted-foreground tabular-nums">
              صفحة {safePage} من {totalPages}
            </span>

            <Button
              variant="secondary"
              size="sm"
              className="h-9 rounded-xl text-xs font-bold"
              disabled={safePage >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              التالي
              <ChevronLeft className="size-4" />
            </Button>
          </nav>
        )}
      </div>

      {/* Error Review Modal */}
      {errorsOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-end bg-background/70 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => setErrorsOpen(false)}
          >
            <div
              role="dialog"
              aria-label="سجل أخطاء استمع وحلل"
              onClick={(e) => e.stopPropagation()}
              className="surface mx-auto flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl p-4 sm:rounded-3xl"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h2 className="text-sm font-extrabold text-foreground">
                    سجل الأخطاء — {activeLangInfo.name}
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    {langErrors.length} خطأ مسجّل للمراجعة السريعة
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {langErrors.length > 0 && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-8 rounded-xl text-[11px] font-bold text-destructive"
                      onClick={() => clearErrors(selectedLang)}
                    >
                      <Trash2 className="size-3.5" />
                      مسح
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => setErrorsOpen(false)}
                    aria-label="إغلاق"
                    className="grid size-8 place-items-center rounded-full bg-muted"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 space-y-2 overflow-y-auto pb-2">
                {langErrors.length === 0 ? (
                  <p className="py-10 text-center text-xs text-muted-foreground">
                    لا توجد أخطاء مسجلة بعد في هذه اللغة. أحسنت!
                  </p>
                ) : (
                  langErrors.map((err) => (
                    <div
                      key={err.id}
                      className="rounded-xl border border-border bg-background/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                        <span>{err.labelAr}</span>
                        <span>
                          جلسة {err.sessionId} · مقطع {err.segmentIndex + 1}
                        </span>
                      </div>
                      <p className="mt-1 font-bold text-foreground">{err.prompt}</p>
                      <p className="mt-1 text-[11px] text-destructive">
                        إجابتك: {err.userAnswer || "—"}
                      </p>
                      <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                        الصحيح: {err.correctAnswer}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">{err.explanation}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </main>
  );
}
