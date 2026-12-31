import { useMemo, useState } from "react";
import { Award, ChevronRight, Globe2, Search, Star } from "lucide-react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/button";
import { ALL_HSK_OFFICIAL_PAPERS } from "../data/exams/banks/hskOfficialPapers";
import { getAllExams, getExamsForLanguage } from "../data/exams/catalog";
import { getTotalExamStars, readExamProgress } from "../data/exams/progress";
import { readIeltsProgress, getTotalIeltsStars } from "../data/ielts/progress";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { AVAILABLE_LANGS, canUseExamPaths, getLangInfo, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

export function ExamsHubPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [prefs] = usePrefs();
  const { user, ready: authReady } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);

  const initialLang = searchParams.get("lang") || prefs.active || "en";
  const [selectedLang, setSelectedLang] = useState(initialLang);
  const [langSearch, setLangSearch] = useState("");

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
  const allExams = useMemo(() => getAllExams(), []);
  const totalCatalogCount = allExams.length;
  const totalStagesCount = useMemo(
    () => allExams.reduce((acc, cert) => acc + cert.totalStages, 0),
    [allExams],
  );
  const flagshipIds = useMemo(
    () => [
      "en-ielts",
      "en-ielts-gt",
      "zh-hsk",
      "fr-delf-dalf",
      "de-goethe",
      "es-dele",
      "ja-jlpt",
      "ko-topik",
      "ru-torfl",
      "it-cils",
      "pt-celpe",
      "tr-tomer",
      "ar-hamza",
      "fa-samfa",
    ],
    [],
  );
  const flagshipExams = useMemo(
    () =>
      flagshipIds
        .map((id) => allExams.find((e) => e.id === id))
        .filter((e): e is NonNullable<typeof e> => Boolean(e)),
    [allExams, flagshipIds],
  );

  const chooseLang = (code: string) => {
    setSelectedLang(code);
    setSearchParams({ lang: code }, { replace: true });
  };

  if (!authReady) return null;
  if (!hasExamAccess) return <Navigate to="/paths" replace />;

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-md overflow-x-clip pb-28 md:max-w-3xl"
    >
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
                بوابة الشهادات الدولية
              </h1>
              <p className="text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                {allLangInfos.length} لغة · {totalCatalogCount} شهادة · {totalStagesCount.toLocaleString("en-US")} مرحلة
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-2.5 py-1 text-xs font-bold">
            <span>{activeLangInfo.flag}</span>
            <span className="max-w-24 truncate">{activeLangInfo.name}</span>
          </span>
        </header>
      </div>

      <div className="space-y-4 px-4 pt-3.5 md:px-6">
        {/* Highlight Hero Banner */}
        <section className="surface glass-panel rounded-2xl p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-primary">
                <Globe2 className="size-4 shrink-0" />
                <span>الأنظمة الدولية المتكاملة — {activeLangInfo.name}</span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                مسارات متكاملة تحاكي الاختبارات الرسمية خطوة بخطوة: مفردات ونطق أصلي، استماع طويل بمعدلات سرعة، قراءة مع استخراج الدليل، قواعد، محادثة، ومحاكي امتحان بالدرجات المعتمدة.
              </p>
            </div>
          </div>

          {/* Search among all 60 languages */}
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={langSearch}
              onChange={(e) => setLangSearch(e.target.value)}
              placeholder="ابحث عن أي لغة (الصينية، اليابانية، الألمانية، الفرنسية، الكورية...)"
              className="h-9 w-full rounded-xl border border-border bg-background pr-9 pl-3 text-xs text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
            {filteredLangs.map((l) => {
              const isSelected = l.code === selectedLang;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => chooseLang(l.code)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95",
                    isSelected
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

        {/* Listen & Analyze (200 x 20 min audios per language) Shortcut */}
        <Link
          to={`/listen-analyze?lang=${encodeURIComponent(selectedLang)}`}
          className="surface glass-panel flex items-center justify-between gap-3 rounded-2xl border border-primary/35 bg-primary/[0.04] p-3.5 transition hover:border-primary active:scale-[0.99]"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold text-primary">
              جديد · استمع وحلل (60 لغة × 200 تسجيل)
            </p>
            <h2 className="mt-0.5 text-sm font-extrabold text-foreground">
              تدريبات 20 دقيقة لـ{activeLangInfo.name} — 20 سؤالاً كل دقيقتين
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              اختيارات، أكمل، صح/خطأ، صحّح الخطأ، إملاء سمعي، ترتيب أفكار، ومطابقة
            </p>
          </div>
          <span className="shrink-0 rounded-xl bg-primary px-3 py-2 text-xs font-extrabold text-primary-foreground whitespace-nowrap">
            دخول
          </span>
        </Link>

        {/* Direct HSK Official Exams Shortcut when Chinese is selected */}
        {selectedLang === "zh" && (
          <Link
            to="/exam-mastery/zh-hsk?openPapers=1"
            className="surface glass-panel flex items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-primary/[0.05] p-4 transition hover:border-primary active:scale-[0.99]"
          >
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-primary">
                جديد · مستويات HSK 1 إلى HSK 9
              </p>
              <h2 className="mt-0.5 text-sm font-extrabold text-foreground">
                قسم الاختبارات الحقيقية والنماذج التدريبية الرسمية لـ HSK
              </h2>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {ALL_HSK_OFFICIAL_PAPERS.length} نموذجاً حقيقياً وتدريبياً (استماع ناطق بالصينية · قراءة · كتابة ومركّبات وتلخيص)
              </p>
            </div>
            <span className="shrink-0 rounded-xl bg-primary px-3 py-2 text-xs font-extrabold text-primary-foreground whitespace-nowrap">
              دخول للاختبارات
            </span>
          </Link>
        )}

        {/* Flagship Global Certifications Quick Showcase */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-xs font-extrabold text-foreground">
              أقوى المسارات الدولية المعتمدة عالمياً
            </h2>
            <span className="text-[10.5px] font-semibold text-muted-foreground tabular-nums">
              {flagshipExams.length} شهادة رئيسية
            </span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1.5">
            {flagshipExams.map((cert) => {
              const info = getLangInfo(cert.lang);
              const to = cert.redirectRoute || `/exam-mastery/${cert.id}`;
              return (
                <Link
                  key={cert.id}
                  to={to}
                  className="surface glass-panel flex w-44 shrink-0 flex-col justify-between rounded-2xl border border-border p-3 transition hover:border-primary/50 active:scale-[0.98]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-base leading-none">{info.flag}</span>
                    <span dir="ltr" className="font-display text-[10px] font-black text-primary tabular-nums">
                      {cert.totalStages}st
                    </span>
                  </div>
                  <div className="mt-2">
                    <p dir="ltr" className="truncate font-display text-xs font-black text-foreground">
                      {cert.shortName}
                    </p>
                    <p className="mt-0.5 truncate text-[10.5px] font-semibold text-muted-foreground">
                      {info.name} · {cert.questionsPerStage} سؤال
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Certifications List for Selected Language */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-sm font-extrabold text-foreground">
              الشهادات المتوفرة لـ{activeLangInfo.name} ({examsForLang.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {examsForLang.map((cert) => {
              const to = cert.redirectRoute || `/exam-mastery/${cert.id}`;
              let done = 0;
              let stars = 0;
              if (cert.redirectRoute === "/ielts-mastery") {
                const ieltsSt = readIeltsProgress(user?.id);
                done = ieltsSt.completedStages.length;
                stars = getTotalIeltsStars(ieltsSt);
              } else {
                const exSt = readExamProgress(cert.id, user?.id);
                done = exSt.completedStages.length;
                stars = getTotalExamStars(exSt);
              }
              const pct = Math.min(100, Math.round((done / Math.max(1, cert.totalStages)) * 100));

              return (
                <Link
                  key={cert.id}
                  to={to}
                  className="surface glass-panel group flex flex-col justify-between rounded-2xl border border-border p-4 transition hover:border-primary/50 active:scale-[0.99]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          dir="ltr"
                          className="inline-flex items-center gap-1 font-display text-xs font-black text-primary"
                        >
                          <Award className="size-3.5 shrink-0" />
                          {cert.shortName}
                        </span>
                        <h3 className="mt-1 text-sm font-extrabold leading-snug text-foreground">
                          {cert.arabicTitle}
                        </h3>
                        <p dir="ltr" className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                          {cert.issuingBody} · {cert.scoreScale}
                        </p>
                      </div>
                      <span
                        dir="ltr"
                        className="shrink-0 font-display text-[11px] font-black text-foreground tabular-nums"
                      >
                        {pct}%
                      </span>
                    </div>

                    <p className="mt-2.5 text-[11px] text-muted-foreground tabular-nums">
                      {cert.totalStages} مرحلة · {cert.questionsPerStage} سؤال/مرحلة · الهدف: {cert.passLabel}
                    </p>
                  </div>

                  <div className="mt-3 space-y-2 border-t border-border/60 pt-2.5">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                      <span>
                        {done}/{cert.totalStages} مرحلة
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
                        <Star className="size-3 fill-amber-400 text-amber-400" />
                        {stars}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${Math.max(done > 0 ? 4 : 0, pct)}%` }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
