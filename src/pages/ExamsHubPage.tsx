import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Award,
  ChevronDown,
  ChevronRight,
  Headphones,
  Play,
  Search,
  Star,
  X,
} from "lucide-react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/button";
import { ALL_HSK_OFFICIAL_PAPERS } from "../data/exams/banks/hskOfficialPapers";
import {
  getAllExams,
  getExamsForLanguage,
  getFlagshipExamForLanguage,
} from "../data/exams/catalog";
import { getTotalExamStars, readExamProgress } from "../data/exams/progress";
import { getTotalIeltsStars, readIeltsProgress } from "../data/ielts/progress";
import { LISTEN_ANALYZE_SESSIONS_PER_LANG } from "../data/listenAnalyze/generator";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { AVAILABLE_LANGS, canUseExamPaths, getLangInfo, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

const CARD_3D =
  "rounded-3xl border border-border/90 bg-card shadow-[0_6px_0_rgba(61,35,20,0.08),0_18px_32px_-20px_rgba(32,18,8,0.34),inset_0_1px_0_rgba(255,255,255,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 active:translate-y-0.5 active:shadow-[0_2px_0_rgba(61,35,20,0.1)]";

function getCertProgress(cert: ReturnType<typeof getAllExams>[number], uid?: string | null) {
  if (cert.redirectRoute === "/ielts-mastery") {
    const ielts = readIeltsProgress(uid);
    return { done: ielts.completedStages.length, stars: getTotalIeltsStars(ielts) };
  }
  const ex = readExamProgress(cert.id, uid);
  return { done: ex.completedStages.length, stars: getTotalExamStars(ex) };
}

export function ExamsHubPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [prefs] = usePrefs();
  const { user, ready: authReady } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);

  const prefLang = AVAILABLE_LANGS.includes(
    (prefs.active || "en") as (typeof AVAILABLE_LANGS)[number],
  )
    ? prefs.active || "en"
    : "en";
  const paramLang = searchParams.get("lang");
  const initialLang =
    paramLang && AVAILABLE_LANGS.includes(paramLang as (typeof AVAILABLE_LANGS)[number])
      ? paramLang
      : prefLang;

  const [selectedLang, setSelectedLang] = useState(initialLang);
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [langSearch, setLangSearch] = useState("");
  const [showGlobalCatalog, setShowGlobalCatalog] = useState(false);

  useEffect(() => {
    if (
      paramLang &&
      AVAILABLE_LANGS.includes(paramLang as (typeof AVAILABLE_LANGS)[number]) &&
      paramLang !== selectedLang
    ) {
      setSelectedLang(paramLang);
    }
  }, [paramLang, selectedLang]);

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
  const examsForLang = useMemo(
    () => getExamsForLanguage(selectedLang),
    [selectedLang],
  );
  const flagship = useMemo(
    () => getFlagshipExamForLanguage(selectedLang),
    [selectedLang],
  );
  const secondaryExams = useMemo(
    () => examsForLang.filter((e) => e.id !== flagship.id),
    [examsForLang, flagship.id],
  );
  const allExams = useMemo(() => getAllExams(), []);

  const globalHighlights = useMemo(() => {
    const ids = ["en-ielts", "zh-hsk", "fr-delf-dalf", "de-goethe", "es-dele", "ja-jlpt", "ko-topik", "ru-torfl", "it-cils", "tr-tomer", "ar-hamza", "fa-samfa"];
    return ids
      .map((id) => allExams.find((e) => e.id === id))
      .filter((e): e is NonNullable<typeof e> => Boolean(e))
      .filter((e) => e.lang !== selectedLang);
  }, [allExams, selectedLang]);

  const chooseLang = (code: string) => {
    setSelectedLang(code);
    setLangModalOpen(false);
    setSearchParams({ lang: code }, { replace: true });
  };

  if (!authReady) return null;
  if (!hasExamAccess) return <Navigate to="/paths" replace />;

  const flagshipProg = getCertProgress(flagship, user?.id);
  const flagshipPct = Math.min(
    100,
    Math.round((flagshipProg.done / Math.max(1, flagship.totalStages)) * 100),
  );
  const flagshipTo = flagship.redirectRoute || `/exam-mastery/${flagship.id}`;

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-md overflow-x-clip pb-32 md:max-w-3xl"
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
                مسارات الشهادات الدولية
              </h1>
              <p className="text-[11px] text-muted-foreground">
                مرتّبة تلقائياً حسب لغتك: {activeLangInfo.name}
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
        {/* 1. DOMINANT 3D FLAGSHIP STAGE FOR ACTIVE LANGUAGE */}
        <section
          aria-label="الشهادة الرئيسية للغتك"
          className="relative overflow-hidden rounded-3xl border border-[#F5DAA6]/45 bg-[linear-gradient(145deg,#3C2213_0%,#241309_60%,#180C05_100%)] p-5 text-[#FAF3E3] shadow-[0_12px_0_#130A04,0_28px_46px_-22px_rgba(0,0,0,0.72),inset_0_1.5px_0_rgba(255,245,220,0.28)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 size-44 rounded-full bg-[radial-gradient(circle,rgba(244,196,104,0.22),transparent_70%)]"
          />
          <div className="relative space-y-4">
            <div className="space-y-1.5">
              <p className="text-[11.5px] font-semibold text-[#E8CFA0]">
                {activeLangInfo.flag} الشهادة الرئيسية · {flagship.shortName}
              </p>
              <h2 className="text-xl font-extrabold leading-tight tracking-tight text-white">
                {flagship.arabicTitle}
              </h2>
              <p className="text-xs leading-relaxed text-[#E3D5BD]">
                {flagship.issuingBody} · {flagship.totalStages} مرحلة · {flagship.questionsPerStage} سؤال/مرحلة · الهدف {flagship.passLabel}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#E8CFA0] tabular-nums">
                <span>
                  التقدّم: {flagshipProg.done}/{flagship.totalStages} مرحلة
                </span>
                <span className="font-bold text-white">{flagshipPct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,#FDE8B0,#E2B263)] transition-all duration-500"
                  style={{ width: `${Math.max(flagshipProg.done > 0 ? 4 : 0, flagshipPct)}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                to={flagshipTo}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-[#FFF3D2]/75 bg-[linear-gradient(180deg,#F9E7BE_0%,#E2B263_100%)] px-5 text-xs font-extrabold text-[#2A170B] shadow-[0_5px_0_#9B691E,0_12px_20px_-8px_rgba(0,0,0,0.55)] transition active:translate-y-0.5 active:shadow-[0_2px_0_#9B691E] whitespace-nowrap"
              >
                <Play className="size-4 fill-current" />
                <span>{flagshipProg.done > 0 ? "متابعة المسار" : "ابدأ المسار الرئيسي"}</span>
              </Link>

              {selectedLang === "zh" && (
                <Link
                  to="/exam-mastery/zh-hsk?openPapers=1"
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-white/25 bg-white/10 px-4 text-xs font-bold text-white transition hover:bg-white/18 whitespace-nowrap"
                >
                  <span>النماذج الرسمية ({ALL_HSK_OFFICIAL_PAPERS.length})</span>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* 2. LISTEN & ANALYZE COMPANION 3D CARD (500 AUDIOS FOR THIS LANGUAGE) */}
        <Link
          to={`/listen-analyze?lang=${encodeURIComponent(selectedLang)}`}
          className={cn(CARD_3D, "flex items-center justify-between gap-3 p-4")}
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-primary/25 bg-primary/12 text-primary shadow-[0_4px_0_rgba(61,35,20,0.08)]">
              <Headphones className="size-5" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-extrabold text-foreground">
                استمع وحلل — {activeLangInfo.name}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                {LISTEN_ANALYZE_SESSIONS_PER_LANG} صوت · 20 دقيقة · مقابلات حية وتقييم فوري
              </p>
            </div>
          </div>
          <ArrowLeft className="size-4 shrink-0 text-primary" />
        </Link>

        {/* 3. OTHER CERTIFICATIONS FOR THE USER'S LANGUAGE */}
        {secondaryExams.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-sm font-extrabold text-foreground">
                شهادات إضافية لـ{activeLangInfo.name}
              </h2>
              <span className="text-xs text-muted-foreground tabular-nums">
                {secondaryExams.length}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {secondaryExams.map((cert) => {
                const prog = getCertProgress(cert, user?.id);
                const pct = Math.min(
                  100,
                  Math.round((prog.done / Math.max(1, cert.totalStages)) * 100),
                );
                const to = cert.redirectRoute || `/exam-mastery/${cert.id}`;

                return (
                  <Link
                    key={cert.id}
                    to={to}
                    className={cn(CARD_3D, "flex flex-col justify-between p-4")}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          dir="ltr"
                          className="inline-flex items-center gap-1 font-display text-xs font-black text-primary"
                        >
                          <Award className="size-3.5 shrink-0" />
                          {cert.shortName}
                        </span>
                        <span
                          dir="ltr"
                          className="font-display text-xs font-black text-foreground tabular-nums"
                        >
                          {pct}%
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-extrabold leading-snug text-foreground">
                        {cert.arabicTitle}
                      </h3>
                      <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                        {cert.totalStages} مرحلة · {cert.questionsPerStage} سؤال · {cert.passLabel}
                      </p>
                    </div>

                    <div className="mt-3.5 space-y-2">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-500"
                          style={{ width: `${Math.max(prog.done > 0 ? 4 : 0, pct)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                        <span>
                          {prog.done}/{cert.totalStages}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
                          <Star className="size-3 fill-amber-400 text-amber-400" />
                          {prog.stars}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. OPTIONAL COLLAPSED WORLD LANGUAGES PREVIEW (NO DEFAULT CLUTTER!) */}
        <section className="pt-1">
          <button
            type="button"
            onClick={() => setShowGlobalCatalog((v) => !v)}
            className="flex w-full items-center justify-between rounded-2xl border border-border bg-card/70 px-4 py-3 text-xs font-bold text-muted-foreground transition hover:text-foreground"
          >
            <span>استكشاف لغات وشهادات أخرى ({allExams.length} شهادة عالمية)</span>
            <ChevronDown
              className={cn(
                "size-4 transition-transform duration-200",
                showGlobalCatalog && "rotate-180",
              )}
            />
          </button>

          {showGlobalCatalog && (
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
              {globalHighlights.map((cert) => {
                const info = getLangInfo(cert.lang);
                return (
                  <button
                    key={cert.id}
                    type="button"
                    onClick={() => chooseLang(cert.lang)}
                    className={cn(CARD_3D, "p-3.5 text-start")}
                  >
                    <p className="text-xs font-extrabold text-foreground">
                      {info.flag} {info.name}
                    </p>
                    <p dir="ltr" className="mt-0.5 truncate font-display text-[11px] font-bold text-primary">
                      {cert.shortName}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-muted-foreground tabular-nums">
                      {cert.totalStages} مرحلة
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Clean Language Switcher Modal */}
      {langModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-end bg-background/70 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => setLangModalOpen(false)}
          >
            <div
              role="dialog"
              aria-label="تغيير لغة الشهادات"
              onClick={(e) => e.stopPropagation()}
              className="surface mx-auto flex max-h-[82vh] w-full max-w-md flex-col rounded-t-3xl p-4 sm:rounded-3xl"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h2 className="text-sm font-extrabold text-foreground">
                    اختر اللغة ({AVAILABLE_LANGS.length} لغة)
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    {allExams.length} شهادة دولية معتمدة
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
