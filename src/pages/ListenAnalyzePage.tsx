import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Mic,
  NotebookPen,
  Play,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/button";
import {
  getExaminerForLang,
  LISTEN_ANALYZE_CHAPTERS,
} from "../data/listenAnalyze/examiner";
import {
  getSessionsForLang,
  LISTEN_ANALYZE_SEGMENTS_PER_SESSION,
  LISTEN_ANALYZE_SESSIONS_PER_LANG,
} from "../data/listenAnalyze/generator";
import {
  getListenAnalyzeAnalytics,
  makeSessionKey,
  useListenAnalyzeProgress,
} from "../data/listenAnalyze/progress";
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

const CARD_3D_BASE =
  "rounded-3xl border border-border/90 bg-card shadow-[0_6px_0_rgba(61,35,20,0.08),0_18px_32px_-20px_rgba(32,18,8,0.34),inset_0_1px_0_rgba(255,255,255,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 active:translate-y-0.5 active:shadow-[0_2px_0_rgba(61,35,20,0.1)]";

export function ListenAnalyzePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [prefs] = usePrefs();
  const { user, ready: authReady } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);

  const activePrefLang = AVAILABLE_LANGS.includes(
    (prefs.active || "en") as (typeof AVAILABLE_LANGS)[number],
  )
    ? prefs.active || "en"
    : "en";

  const paramLang = searchParams.get("lang");
  const initialLang =
    paramLang && AVAILABLE_LANGS.includes(paramLang as (typeof AVAILABLE_LANGS)[number])
      ? paramLang
      : activePrefLang;

  const [selectedLang, setSelectedLang] = useState(initialLang);
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [langSearch, setLangSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"chapters" | "saved" | "errors" | "notes">(
    "chapters",
  );
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  // Sync automatically with URL param if user navigates directly from a specific exam
  useEffect(() => {
    if (
      paramLang &&
      AVAILABLE_LANGS.includes(paramLang as (typeof AVAILABLE_LANGS)[number]) &&
      paramLang !== selectedLang
    ) {
      setSelectedLang(paramLang);
      setSelectedChapter(null);
      setPage(1);
    }
  }, [paramLang, selectedLang]);

  const { progress, toggleBookmark, clearErrors } = useListenAnalyzeProgress(user?.id);
  const activeLangInfo = getLangInfo(selectedLang);
  const targetDir = getTargetTextDir(selectedLang);
  const examiner = useMemo(() => getExaminerForLang(selectedLang), [selectedLang]);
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

  const nextUnfinishedSession = useMemo(() => {
    for (const s of allSessions) {
      const done = progress.sessions[makeSessionKey(selectedLang, s.sessionId)]?.completedSegments?.length ?? 0;
      if (done < LISTEN_ANALYZE_SEGMENTS_PER_SESSION) return s;
    }
    return allSessions[0];
  }, [allSessions, progress.sessions, selectedLang]);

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

  const chapterProgress = useMemo(() => {
    return LISTEN_ANALYZE_CHAPTERS.map((ch) => {
      let doneSessions = 0;
      for (let id = ch.startSession; id <= ch.endSession; id++) {
        const segs = progress.sessions[makeSessionKey(selectedLang, id)]?.completedSegments?.length ?? 0;
        if (segs >= LISTEN_ANALYZE_SEGMENTS_PER_SESSION) doneSessions += 1;
      }
      const total = ch.endSession - ch.startSession + 1;
      return {
        ...ch,
        doneSessions,
        total,
        pct: Math.round((doneSessions / total) * 100),
      };
    });
  }, [progress.sessions, selectedLang]);

  const visibleSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    let pool = allSessions;
    if (activeTab === "saved") {
      pool = pool.filter((s) => bookmarkSet.has(makeSessionKey(selectedLang, s.sessionId)));
    } else if (selectedChapter !== null) {
      pool = pool.filter((s) => s.chapterIndex === selectedChapter);
    }
    if (!q) return pool;
    return pool.filter(
      (s) =>
        String(s.sessionId).includes(q) ||
        s.titleAr.toLowerCase().includes(q) ||
        s.domainAr.toLowerCase().includes(q) ||
        s.scenarioAr.toLowerCase().includes(q) ||
        s.keywords.some((k) => k.toLowerCase().includes(q)),
    );
  }, [allSessions, activeTab, selectedChapter, query, bookmarkSet, selectedLang]);

  const totalPages = Math.max(1, Math.ceil(visibleSessions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageSessions = useMemo(
    () => visibleSessions.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [visibleSessions, safePage],
  );

  const chooseLang = (code: string) => {
    setSelectedLang(code);
    setSelectedChapter(null);
    setPage(1);
    setQuery("");
    setLangModalOpen(false);
    setSearchParams({ lang: code }, { replace: true });
  };

  if (!authReady) return null;
  if (!hasExamAccess) return <Navigate to="/paths" replace />;

  const activeChapterMeta =
    selectedChapter !== null ? LISTEN_ANALYZE_CHAPTERS[selectedChapter] : null;
  const showSessionList =
    activeTab === "saved" || selectedChapter !== null || query.trim().length > 0;

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-md overflow-x-clip pb-36 md:max-w-3xl"
    >
      {/* Clean Minimal Header */}
      <div className="path-sticky-header sticky top-0 z-30 border-b border-border/80 bg-background/95 px-4 py-3 backdrop-blur-md md:px-6">
        <header className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              asChild
              variant="secondary"
              size="icon"
              className="size-9 shrink-0 rounded-full"
            >
              <Link to="/paths" aria-label="رجوع للمسارات">
                <ChevronRight className="size-4" />
              </Link>
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold text-foreground">
                استمع وحلل
              </h1>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {LISTEN_ANALYZE_SESSIONS_PER_LANG} جلسة · 20 دقيقة · مقابلات حية
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLangModalOpen(true)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground shadow-[0_3px_0_rgba(61,35,20,0.08)] transition active:translate-y-0.5"
          >
            <span>{activeLangInfo.flag}</span>
            <span className="max-w-20 truncate">{activeLangInfo.name}</span>
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </button>
        </header>
      </div>

      <div className="space-y-6 px-4 pt-5 md:px-6">
        {/* Dominant 3D Hero Stage (Active Language Only) */}
        <section
          className="relative overflow-hidden rounded-3xl border border-[#F5DAA6]/40 bg-[linear-gradient(145deg,#3A2113_0%,#241309_60%,#190D06_100%)] p-5 text-[#FAF3E3] shadow-[0_12px_0_#140A05,0_26px_44px_-22px_rgba(0,0,0,0.72),inset_0_1.5px_0_rgba(255,245,220,0.28)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 -top-16 size-48 rounded-full bg-[radial-gradient(circle,rgba(244,196,104,0.22),transparent_70%)]"
          />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1.5">
              <p className="text-[11.5px] font-semibold text-[#E8CFA0]">
                {activeLangInfo.flag} {activeLangInfo.name} · {examiner.name}
              </p>
              <h2 className="text-lg font-extrabold leading-tight tracking-tight text-white">
                مختبر المقابلات والاستماع التحليلي
              </h2>
              <p className="text-xs leading-relaxed text-[#E3D5BD]">
                كل تسجيل 20 دقيقة ويتوقف كل دقيقتين ليعرض 20 سؤالاً بـ12 نمطاً (مقاطعات ممتحن، إجابة بالصوت، فخاخ إعادة صياغة، وتلخيص).
              </p>
              <div className="pt-1 text-[11px] font-medium text-[#E8CFA0] tabular-nums">
                {analytics.completedSessions}/{LISTEN_ANALYZE_SESSIONS_PER_LANG} مكتملة · {analytics.completedSegments} مقطع · دقة {analytics.accuracyPct}%
              </div>
            </div>

            <Link
              to={`/listen-analyze/${encodeURIComponent(selectedLang)}/${nextUnfinishedSession.sessionId}`}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl border border-[#FFF3D2]/75 bg-[linear-gradient(180deg,#F9E7BE_0%,#E2B263_100%)] px-5 text-xs font-extrabold text-[#2A170B] shadow-[0_5px_0_#9B691E,0_12px_20px_-8px_rgba(0,0,0,0.55)] transition active:translate-y-0.5 active:shadow-[0_2px_0_#9B691E] whitespace-nowrap"
            >
              <Play className="size-4 fill-current" />
              <span>
                {analytics.completedSegments > 0
                  ? `تابع جلسة ${nextUnfinishedSession.sessionId}`
                  : "ابدأ الجلسة 1"}
              </span>
            </Link>
          </div>
        </section>

        {/* Clean 4-Tab Navigation */}
        <nav
          aria-label="أقسام استمع وحلل"
          className="grid grid-cols-4 gap-1 rounded-2xl border border-border bg-muted/70 p-1"
        >
          {(
            [
              { id: "chapters", label: "المستويات" },
              { id: "saved", label: `المحفوظة (${analytics.bookmarkedCount})` },
              { id: "errors", label: `الأخطاء (${langErrors.length})` },
              { id: "notes", label: `الملاحظات (${analytics.notesCount})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setPage(1);
                if (item.id !== "chapters") setSelectedChapter(null);
              }}
              className={cn(
                "h-9 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all",
                activeTab === item.id
                  ? "bg-card text-foreground shadow-[0_2px_6px_-2px_rgba(32,18,8,0.18)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* TAB: ERRORS */}
        {activeTab === "errors" && (
          <section className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-sm font-extrabold text-foreground">
                الأخطاء المسجّلة ({langErrors.length})
              </h2>
              {langErrors.length > 0 && (
                <button
                  type="button"
                  onClick={() => clearErrors(selectedLang)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-destructive hover:underline"
                >
                  <Trash2 className="size-3.5" />
                  مسح الكل
                </button>
              )}
            </div>
            {langErrors.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center text-xs text-muted-foreground">
                لا توجد أخطاء مسجلة في {activeLangInfo.name} حتى الآن.
              </div>
            ) : (
              <div className="space-y-3">
                {langErrors.map((err) => (
                  <article key={err.id} className={cn(CARD_3D_BASE, "p-4 text-xs")}>
                    <p className="text-[11px] text-muted-foreground">
                      {err.labelAr} · جلسة {err.sessionId} · مقطع {err.segmentIndex + 1}
                    </p>
                    <p className="mt-1.5 font-extrabold text-foreground">{err.prompt}</p>
                    <p className="mt-2 text-destructive">إجابتك: {err.userAnswer || "—"}</p>
                    <p className="font-bold text-emerald-700 dark:text-emerald-400">
                      الصحيح: {err.correctAnswer}
                    </p>
                    <p className="mt-1 text-muted-foreground">{err.explanation}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB: SAVED NOTES */}
        {activeTab === "notes" && (
          <section className="space-y-3">
            <h2 className="px-0.5 text-sm font-extrabold text-foreground">
              دفتر ملاحظات الاستماع ({analytics.notesCount})
            </h2>
            {analytics.savedNotes.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center text-xs text-muted-foreground">
                اكتب ملاحظاتك أثناء الاستماع داخل أي جلسة وستظهر هنا للمراجعة السريعة.
              </div>
            ) : (
              <div className="space-y-3">
                {analytics.savedNotes.map((n) => (
                  <Link
                    key={`${n.lang}-${n.sessionId}`}
                    to={`/listen-analyze/${encodeURIComponent(n.lang)}/${n.sessionId}`}
                    className={cn(CARD_3D_BASE, "block p-4")}
                  >
                    <p className="flex items-center gap-1.5 text-[11px] font-bold text-primary">
                      <NotebookPen className="size-3.5" />
                      <span>جلسة رقم {n.sessionId}</span>
                    </p>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-foreground">
                      {n.notes}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB: CHAPTERS & SAVED */}
        {(activeTab === "chapters" || activeTab === "saved") && (
          <section className="space-y-4">
            {/* Search Box */}
            <div className="relative">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={`ابحث برقم الجلسة (1–${LISTEN_ANALYZE_SESSIONS_PER_LANG}) أو الموضوع أو سيناريو المقابلة...`}
                className="h-11 w-full rounded-2xl border border-border bg-card pr-10 pl-3 text-xs text-foreground shadow-[0_3px_0_rgba(61,35,20,0.05)] outline-none transition focus:border-primary"
              />
            </div>

            {!showSessionList ? (
              /* 5 Tactile 3D Progressive Chapter Cards */
              <div className="grid grid-cols-1 gap-4">
                {chapterProgress.map((ch) => (
                  <button
                    key={ch.index}
                    type="button"
                    onClick={() => {
                      setSelectedChapter(ch.index);
                      setPage(1);
                    }}
                    className={cn(CARD_3D_BASE, "flex w-full items-center gap-4 p-5 text-start")}
                  >
                    <div
                      dir="ltr"
                      className="grid size-14 shrink-0 place-items-center rounded-2xl border border-primary/25 bg-[linear-gradient(155deg,rgba(196,139,58,0.18),rgba(61,35,20,0.08))] font-display text-lg font-black text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_4px_0_rgba(61,35,20,0.1)]"
                    >
                      0{ch.index + 1}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-sm font-extrabold text-foreground">
                          {ch.titleAr}
                        </h3>
                        <span
                          dir="ltr"
                          className="shrink-0 font-display text-xs font-black text-primary tabular-nums"
                        >
                          {ch.difficulty}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">{ch.subtitleAr}</p>
                      <div className="flex items-center gap-3 pt-1.5">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${ch.pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-muted-foreground tabular-nums">
                          {ch.doneSessions}/{ch.total}
                        </span>
                      </div>
                    </div>
                    <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
            ) : (
              /* Clean Filtered Session Cards */
              <div className="space-y-3.5">
                {activeTab === "chapters" && activeChapterMeta && !query.trim() && (
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChapter(null);
                        setPage(1);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      <ChevronRight className="size-4" />
                      <span>كل المستويات</span>
                    </button>
                    <p className="truncate text-xs font-extrabold text-foreground">
                      {activeChapterMeta.titleAr}
                    </p>
                  </div>
                )}

                {pageSessions.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center text-xs text-muted-foreground">
                    لا توجد جلسات مطابقة حالياً.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    {pageSessions.map((session) => {
                      const key = makeSessionKey(selectedLang, session.sessionId);
                      const rec = progress.sessions[key];
                      const doneSegs = rec?.completedSegments?.length ?? 0;
                      const isDone = doneSegs >= LISTEN_ANALYZE_SEGMENTS_PER_SESSION;
                      const pct = Math.round(
                        (doneSegs / LISTEN_ANALYZE_SEGMENTS_PER_SESSION) * 100,
                      );
                      const isSaved = bookmarkSet.has(key);

                      return (
                        <article
                          key={key}
                          className={cn(CARD_3D_BASE, "flex flex-col justify-between p-4")}
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium text-muted-foreground tabular-nums">
                                  جلسة {session.sessionId} · {session.difficulty} · {session.examBadge}
                                </p>
                                <h3 className="mt-0.5 truncate text-sm font-extrabold text-foreground">
                                  {session.titleAr}
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleBookmark(selectedLang, session.sessionId)}
                                aria-label={isSaved ? "إزالة من المحفوظة" : "حفظ الجلسة"}
                                className="grid size-8 shrink-0 place-items-center rounded-xl border border-border/80 bg-background/70 active:scale-90"
                              >
                                <Bookmark
                                  className={cn(
                                    "size-3.5",
                                    isSaved
                                      ? "fill-amber-400 text-amber-500"
                                      : "text-muted-foreground",
                                  )}
                                />
                              </button>
                            </div>

                            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                              <Mic className="size-3.5 shrink-0" />
                              <span className="truncate">{session.scenarioAr}</span>
                            </p>

                            <p
                              dir={targetDir}
                              className="line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground"
                            >
                              {session.previewText}
                            </p>
                          </div>

                          <div className="mt-4 space-y-2.5">
                            <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                              <span className="inline-flex items-center gap-1">
                                {isDone && <CheckCircle2 className="size-3.5 text-emerald-500" />}
                                {doneSegs}/{LISTEN_ANALYZE_SEGMENTS_PER_SESSION} مقاطع · 200 سؤال
                              </span>
                              <span className="font-bold text-foreground">{pct}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-primary transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>

                            <Button
                              asChild
                              className="h-10 w-full rounded-2xl text-xs font-extrabold shadow-[0_3px_0_rgba(40,20,8,0.25)] active:translate-y-0.5"
                            >
                              <Link
                                to={`/listen-analyze/${encodeURIComponent(selectedLang)}/${session.sessionId}`}
                              >
                                <Headphones className="size-3.5" />
                                <span>
                                  {doneSegs > 0 && !isDone
                                    ? "تابع المقابلة"
                                    : isDone
                                      ? "إعادة الجلسة"
                                      : "دخول للجلسة"}
                                </span>
                              </Link>
                            </Button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                {totalPages > 1 && (
                  <nav
                    aria-label="تنقل صفحات التسجيلات"
                    className="flex items-center justify-between gap-2 pt-2"
                  >
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-9 rounded-xl px-4 text-xs font-bold"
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
                      {safePage} / {totalPages}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-9 rounded-xl px-4 text-xs font-bold"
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
            )}
          </section>
        )}
      </div>

      {/* Clean Language Picker Modal (60 Languages Hidden Until Needed!) */}
      {langModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-end bg-background/70 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => setLangModalOpen(false)}
          >
            <div
              role="dialog"
              aria-label="اختر لغة التدريب"
              onClick={(e) => e.stopPropagation()}
              className="surface mx-auto flex max-h-[82vh] w-full max-w-md flex-col rounded-t-3xl p-4 sm:rounded-3xl"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h2 className="text-sm font-extrabold text-foreground">
                    اختر اللغة ({AVAILABLE_LANGS.length} لغة)
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    كل لغة تضم {LISTEN_ANALYZE_SESSIONS_PER_LANG} تسجيل صوتي كامل
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLangModalOpen(false)}
                  aria-label="إغلاق"
                  className="grid size-8 place-items-center rounded-full bg-muted"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="relative mt-3">
                <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={langSearch}
                  onChange={(e) => setLangSearch(e.target.value)}
                  placeholder="ابحث عن أي لغة..."
                  className="h-10 w-full rounded-xl border border-border bg-background pr-9 pl-3 text-xs outline-none focus:border-primary"
                />
              </div>

              <ul className="mt-3 grid grid-cols-2 gap-2 overflow-y-auto pb-2">
                {filteredLangs.map((l) => {
                  const selected = l.code === selectedLang;
                  return (
                    <li key={l.code}>
                      <button
                        type="button"
                        onClick={() => chooseLang(l.code)}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-2xl border px-3 py-2.5 text-start text-xs font-bold transition active:scale-[0.98]",
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-foreground hover:border-primary/40",
                        )}
                      >
                        <span className="text-base leading-none">{l.flag}</span>
                        <span className="truncate">{l.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </main>
  );
}
