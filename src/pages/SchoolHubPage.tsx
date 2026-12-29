import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Globe,
  GraduationCap,
  Languages,
  Search,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import type { ArabCountrySummaryResponse } from "../../server/arabCurriculaService";
import type {
  SchoolGradeResourceSummary,
  SchoolGradeSummary,
  SchoolStage,
} from "../../server/schoolData";
import iconArabCurriculaImg from "../assets/images/icon3d_arab_curricula_1798559805936.jpg";
import { ChannelAdsCarousel } from "../components/ChannelAdsCarousel";
import { Button } from "../components/ui/button";
import { AVAILABLE_LANGS, getLangInfo, LANGUAGES, usePrefs } from "../lib/prefs";
import { useReviewStore } from "../lib/reviewStore";
import { computeCheckStats, useSchoolProgress } from "../lib/schoolProgress";
import { cn } from "../lib/utils";

type StageFilter = "all" | SchoolStage;
type RegionFilter = "all" | "gulf" | "levant" | "nile" | "maghreb";

const COUNTRY_STORAGE_KEY = "nearfa-school-country";

const REGION_TABS: Array<{ id: RegionFilter; label: string }> = [
  { id: "all", label: "كل الدول (22)" },
  { id: "gulf", label: "الخليج والعراق" },
  { id: "levant", label: "بلاد الشام" },
  { id: "nile", label: "وادي النيل والقرن" },
  { id: "maghreb", label: "المغرب العربي" },
];

function normalizeAr(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

function readSavedCountry(): string {
  try {
    const val = localStorage.getItem(COUNTRY_STORAGE_KEY);
    if (val && /^[a-z]{2}$/i.test(val)) return val.toLowerCase();
  } catch {
    // ignore storage errors
  }
  return "iq";
}

export function SchoolHubPage() {
  const [prefs, updatePrefs] = usePrefs();
  const [searchParams, setSearchParams] = useSearchParams();
  const isTablet = prefs.deviceMode === "tablet";
  const lang = prefs.active;
  const activeLangInfo = getLangInfo(lang);

  const initialCountry = useMemo(() => {
    const param = searchParams.get("country");
    if (param && /^[a-z]{2}$/i.test(param)) return param.toLowerCase();
    return readSavedCountry();
  }, [searchParams]);

  const [selectedCountryId, setSelectedCountryId] = useState<string>(initialCountry);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>("all");
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [allLangsOpen, setAllLangsOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeStage, setActiveStage] = useState<StageFilter>("all");

  const { masteredIds, readIds, understoodIds } = useSchoolProgress(lang);
  const { dueCount, schoolMistakeItems } = useReviewStore(lang);
  const masteredSet = new Set(masteredIds);
  const readSet = new Set(readIds);
  const understoodSet = new Set(understoodIds);

  useEffect(() => {
    try {
      localStorage.setItem(COUNTRY_STORAGE_KEY, selectedCountryId);
    } catch {
      // ignore storage errors
    }
  }, [selectedCountryId]);

  const selectCountry = (countryId: string) => {
    setSelectedCountryId(countryId);
    setCountryPickerOpen(false);
    setCountrySearch("");
    setActiveStage("all");
    const next = new URLSearchParams(searchParams);
    next.set("country", countryId);
    setSearchParams(next, { replace: true });
  };

  const selectCurriculumLang = (targetCode: string) => {
    if (targetCode === lang) return;
    const info = getLangInfo(targetCode);
    updatePrefs({ active: targetCode });
    setAllLangsOpen(false);
    toast.success(`تم تبديل لغة المنهج إلى ${info.flag} ${info.name}`);
  };

  const countriesQuery = useQuery({
    queryKey: ["school-countries"],
    queryFn: () =>
      fetch("/api/school/countries").then(
        (r) => r.json() as Promise<ArabCountrySummaryResponse[]>,
      ),
    staleTime: Infinity,
  });

  const countries = countriesQuery.data ?? [];
  const activeCountry = useMemo(
    () =>
      countries.find((c) => c.id === selectedCountryId) ??
      countries[0] ?? {
        id: "iq",
        flag: "🇮🇶",
        nameAr: "العراق",
        nameEn: "Iraq",
        region: "gulf",
        regionAr: "الخليج والعراق",
        ministryAr: "وزارة التربية العراقية",
        englishSeriesSummary: "English for Iraq",
        stageLabelsAr: { primary: "الابتدائية", intermediate: "المتوسطة", preparatory: "الإعدادية" },
        officialForeignLangs: ["en", "fr", "en-gb"],
        langSeriesNotes: { en: "English for Iraq" },
        examHighlightAr: "الامتحانات الوزارية",
        gradeCount: 13,
      },
    [countries, selectedCountryId],
  );

  const query = useQuery({
    queryKey: ["school-grades", selectedCountryId, lang],
    queryFn: () =>
      fetch(
        `/api/school/grades?country=${encodeURIComponent(selectedCountryId)}&lang=${encodeURIComponent(lang)}`,
      ).then((r) => r.json() as Promise<SchoolGradeSummary[]>),
    staleTime: Infinity,
  });

  const resourcesSummaryQuery = useQuery({
    queryKey: ["school-resources-summary", selectedCountryId],
    queryFn: () =>
      fetch(
        `/api/school/resources-summary?country=${encodeURIComponent(selectedCountryId)}`,
      ).then((r) => r.json() as Promise<Record<string, SchoolGradeResourceSummary>>),
    staleTime: Infinity,
  });

  const grades = query.data ?? [];
  const resSummaryMap = resourcesSummaryQuery.data ?? {};
  const totalLessons = grades.reduce((sum, g) => sum + g.lessonCount, 0);
  const totalQuestions = grades.reduce((sum, g) => sum + g.questionCount, 0);
  const totalEssays = Object.values(resSummaryMap).reduce((sum, r) => sum + r.essayCount, 0);
  const totalPassages = Object.values(resSummaryMap).reduce((sum, r) => sum + r.passageStoryCount, 0);
  const totalMastered = grades.reduce(
    (sum, g) => sum + g.lessonIds.filter((id) => masteredSet.has(id)).length,
    0,
  );

  const allPortalCheckIds = [
    ...grades.flatMap((g) => g.lessonIds),
    ...Object.values(resSummaryMap).flatMap((r) => [
      ...r.essayIds,
      ...r.passageStoryIds,
      ...r.activityUnitIds,
    ]),
  ];
  const portalStats = computeCheckStats(allPortalCheckIds, readSet, understoodSet);

  const stageTabs = useMemo<Array<{ id: StageFilter; label: string }>>(
    () => [
      { id: "all", label: "الكل" },
      { id: "primary", label: activeCountry.stageLabelsAr.primary },
      { id: "intermediate", label: activeCountry.stageLabelsAr.intermediate },
      { id: "preparatory", label: activeCountry.stageLabelsAr.preparatory },
      { id: "comprehensive", label: "القواعد" },
    ],
    [activeCountry],
  );

  const orderedStages = useMemo<Array<{ id: SchoolStage; titleAr: string }>>(
    () => [
      { id: "primary", titleAr: `المرحلة ${activeCountry.stageLabelsAr.primary}` },
      { id: "intermediate", titleAr: `المرحلة ${activeCountry.stageLabelsAr.intermediate}` },
      { id: "preparatory", titleAr: `المرحلة ${activeCountry.stageLabelsAr.preparatory}` },
      { id: "comprehensive", titleAr: "موسوعة القواعد الشاملة" },
    ],
    [activeCountry],
  );

  const filteredCountries = useMemo(() => {
    const cq = normalizeAr(countrySearch.trim());
    return countries.filter((c) => {
      if (regionFilter !== "all" && c.region !== regionFilter) return false;
      if (!cq) return true;
      return (
        normalizeAr(c.nameAr).includes(cq) ||
        c.nameEn.toLowerCase().includes(cq) ||
        normalizeAr(c.englishSeriesSummary).includes(cq) ||
        normalizeAr(c.examHighlightAr).includes(cq)
      );
    });
  }, [countries, regionFilter, countrySearch]);

  const quickLanguages = useMemo(() => {
    const codes = new Set<string>(activeCountry.officialForeignLangs);
    codes.add(lang);
    return Array.from(codes)
      .filter((code) => code !== "ar" && AVAILABLE_LANGS.includes(code))
      .map((code) => getLangInfo(code));
  }, [activeCountry, lang]);

  const allSchoolLanguages = useMemo(
    () =>
      LANGUAGES.filter((l) => l.code !== "ar" && AVAILABLE_LANGS.includes(l.code)),
    [],
  );

  const q = normalizeAr(searchQuery.trim());
  const filteredGrades = grades.filter((g) => {
    if (activeStage !== "all" && g.stage !== activeStage) return false;
    if (!q) return true;
    return (
      normalizeAr(g.nameAr).includes(q) ||
      g.nameEn.toLowerCase().includes(q) ||
      normalizeAr(g.taglineAr).includes(q)
    );
  });

  const stageSections = orderedStages
    .map((stageMeta) => ({
      ...stageMeta,
      items: filteredGrades.filter((g) => g.stage === stageMeta.id),
    }))
    .filter((section) => section.items.length > 0);

  const activeLangSeriesNote =
    activeCountry.langSeriesNotes[lang] ??
    `${activeCountry.englishSeriesSummary} · بلغة ${activeLangInfo.name}`;

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-24 pt-5 sm:px-5">
      <header className="flex items-center gap-3">
        <Button asChild variant="secondary" size="icon" className="shrink-0">
          <Link to="/" aria-label="رجوع للرئيسية">
            <ChevronRight />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold truncate">
            المناهج الدراسية · {activeCountry.flag} {activeCountry.nameAr}
          </h1>
          <p className="text-[11px] text-muted-foreground tabular-nums truncate">
            22 دولة عربية · {activeLangInfo.flag} {activeLangInfo.name}
            {grades.length > 0
              ? ` · ${grades.length} صفوف · الفهم ${portalStats.understoodPct}% · المتقَن ${totalMastered}/${totalLessons}`
              : ""}
          </p>
        </div>
      </header>

      {/* Channel Ads Carousel (Developer-managed, above School Curriculums) */}
      <ChannelAdsCarousel placement="school" className="mt-4" />

      {/* Country Selector & Official Ministry Summary */}
      <section
        className="mt-4 space-y-3.5 rounded-[24px] border border-[#D4B07A]/70 bg-[linear-gradient(180deg,#FFFDF8_0%,#F6EBD4_100%)] p-4 text-[#3A2213] shadow-[0_6px_0_#D8BE95,0_18px_30px_-18px_rgba(59,37,24,0.34),inset_0_1px_0_rgba(255,255,255,0.95)]"
        aria-label="اختيار الدولة العربية"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="size-13 shrink-0 overflow-hidden rounded-[16px] border border-white/90 bg-[#F5EBDC] shadow-[0_4px_0_#D6BC92,inset_0_1px_0_#FFFFFF]">
              <img
                src={iconArabCurriculaImg}
                alt="المناهج العربية"
                className="size-full object-cover"
              />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#2F1B0E]">
                <span className="text-lg leading-none" aria-hidden="true">
                  {activeCountry.flag}
                </span>
                <span className="truncate">{activeCountry.ministryAr}</span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[#66452E] truncate">
                {activeLangSeriesNote}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#7D5E47] truncate">
                {activeCountry.examHighlightAr}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCountryPickerOpen((v) => !v)}
            aria-expanded={countryPickerOpen}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[13px] border border-[#4E311D]/30 bg-[linear-gradient(180deg,#5A3822_0%,#3C2314_100%)] px-3 text-xs font-bold text-[#FFF8EA] shadow-[0_3px_0_#24140A] transition active:translate-y-[2px] whitespace-nowrap"
          >
            <Globe className="size-3.5" />
            <span>{countryPickerOpen ? "إغلاق" : "22 دولة"}</span>
            <ChevronDown
              className={cn("size-3.5 transition-transform", countryPickerOpen && "rotate-180")}
            />
          </button>
        </div>

        {/* Live Summary Stats for Selected Country */}
        {grades.length > 0 && (
          <div className="grid grid-cols-4 gap-2">
            <div className="rounded-xl border border-[#DCC49D]/80 bg-white/75 px-2 py-1.5 text-center">
              <div className="font-display text-xs font-extrabold text-[#2F1B0E] tabular-nums">
                {grades.length}
              </div>
              <div className="text-[10px] font-semibold text-[#7A583B]">صف</div>
            </div>
            <div className="rounded-xl border border-[#DCC49D]/80 bg-white/75 px-2 py-1.5 text-center">
              <div className="font-display text-xs font-extrabold text-[#2F1B0E] tabular-nums">
                {totalLessons}
              </div>
              <div className="text-[10px] font-semibold text-[#7A583B]">درس</div>
            </div>
            <div className="rounded-xl border border-[#DCC49D]/80 bg-white/75 px-2 py-1.5 text-center">
              <div className="font-display text-xs font-extrabold text-[#2F1B0E] tabular-nums">
                {totalQuestions.toLocaleString("en")}
              </div>
              <div className="text-[10px] font-semibold text-[#7A583B]">سؤال</div>
            </div>
            <div className="rounded-xl border border-[#DCC49D]/80 bg-white/75 px-2 py-1.5 text-center">
              <div className="font-display text-xs font-extrabold text-[#2F1B0E] tabular-nums">
                {portalStats.understoodPct}%
              </div>
              <div className="text-[10px] font-semibold text-[#7A583B]">
                {totalEssays + totalPassages > 0 ? `${totalEssays + totalPassages} نص` : "إتقانك"}
              </div>
            </div>
          </div>
        )}

        {/* Quick popular countries strip */}
        {!countryPickerOpen && countries.length > 0 && (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pt-1">
            {countries.slice(0, 12).map((c) => {
              const isSelected = c.id === activeCountry.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectCountry(c.id)}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold whitespace-nowrap transition",
                    isSelected
                      ? "border-[#4E311D] bg-[#4A301F] text-[#FFF8EA] shadow-[0_2px_0_#24140A]"
                      : "border-[#D8BE95]/80 bg-white/75 text-[#4B3220] hover:bg-white",
                  )}
                >
                  <span aria-hidden="true">{c.flag}</span>
                  <span>{c.nameAr}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setCountryPickerOpen(true)}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-[#C99B63]/70 bg-[#FAF0DC] px-2.5 text-xs font-bold text-[#6A401D] whitespace-nowrap hover:bg-white"
            >
              <span>+ باقي الدول ({Math.max(0, countries.length - 12)})</span>
            </button>
          </div>
        )}

        {/* Full 22-Country Selector Drawer */}
        {countryPickerOpen && (
          <div className="space-y-3 border-t border-[#D8BE95]/80 pt-3">
            <label className="flex items-center gap-2 rounded-xl border border-[#D4B88E] bg-white/90 px-3">
              <Search className="size-3.5 shrink-0 text-[#7D5E47]" />
              <input
                type="text"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder="ابحث باسم الدولة أو اسم السلسلة (مثل: Connect، Mega Goal، إيمار)..."
                className="h-9 min-w-0 flex-1 bg-transparent text-xs font-medium text-[#2F1B0E] outline-none placeholder:text-[#8E735D]"
              />
            </label>

            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
              {REGION_TABS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRegionFilter(r.id)}
                  className={cn(
                    "h-7 shrink-0 rounded-lg border px-2.5 text-[11px] font-bold whitespace-nowrap transition",
                    regionFilter === r.id
                      ? "border-[#4E311D] bg-[#4A301F] text-[#FFF8EA]"
                      : "border-[#D8BE95]/80 bg-white/75 text-[#5A3E2A] hover:bg-white",
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 max-h-72 overflow-y-auto pr-0.5">
              {filteredCountries.map((c) => {
                const isSelected = c.id === activeCountry.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectCountry(c.id)}
                    className={cn(
                      "flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-right transition",
                      isSelected
                        ? "border-[#8A5A2B] bg-[#FFF4DE] text-[#2F1B0E] shadow-[0_2px_0_#D8BE95]"
                        : "border-[#DCC6A4] bg-white/80 text-[#3A2213] hover:bg-white",
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xl leading-none shrink-0" aria-hidden="true">
                        {c.flag}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#2F1B0E] truncate">{c.nameAr}</div>
                        <div className="text-[10.5px] font-medium text-[#72553E] truncate">
                          {c.englishSeriesSummary}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 text-[10.5px] font-bold text-[#7A5638] tabular-nums">
                      {c.gradeCount} صف
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Language Switcher for the Selected Country */}
        <div className="border-t border-[#D8BE95]/80 pt-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2F1B0E]">
              <Languages className="size-3.5 text-[#8A5A2B]" />
              <span>لغة المنهج الدراسي</span>
            </div>
            <button
              type="button"
              onClick={() => setAllLangsOpen((v) => !v)}
              className="text-[11px] font-bold text-[#8A5A2B] hover:underline whitespace-nowrap"
            >
              {allLangsOpen
                ? "إخفاء باقي اللغات"
                : `كل اللغات المتوفرة (${allSchoolLanguages.length})`}
            </button>
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            {quickLanguages.map((item) => {
              const active = item.code === lang;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => selectCurriculumLang(item.code)}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold whitespace-nowrap transition",
                    active
                      ? "border-[#4E311D] bg-[#4A301F] text-[#FFF8EA]"
                      : "border-[#D8BE95]/80 bg-white/75 text-[#4B3220] hover:bg-white",
                  )}
                >
                  <span aria-hidden="true">{item.flag}</span>
                  <span>{item.name}</span>
                </button>
              );
            })}
          </div>

          {allLangsOpen && (
            <div className="grid grid-cols-2 gap-1.5 pt-1 sm:grid-cols-3 max-h-56 overflow-y-auto">
              {allSchoolLanguages.map((item) => {
                const active = item.code === lang;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => selectCurriculumLang(item.code)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-right text-xs transition truncate",
                      active
                        ? "border-[#8A5A2B] bg-[#FFF4DE] font-bold text-[#2F1B0E]"
                        : "border-[#DCC6A4] bg-white/80 font-medium text-[#5A3E2A] hover:bg-white",
                    )}
                  >
                    <span aria-hidden="true">{item.flag}</span>
                    <span className="truncate">{item.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Link
        to="/review"
        className="surface mt-3 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 transition hover:bg-secondary/50"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
            <Brain className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-foreground">
              صفحة المراجعة والتكرار المتباعد
            </p>
            <p className="text-[11px] text-muted-foreground tabular-nums truncate">
              {schoolMistakeItems.length > 0
                ? `${schoolMistakeItems.length} من أخطاء الدروس · ${dueCount} مستحقة الآن`
                : "تجمع الكلمات الصعبة وأخطاء اختبارات المناهج للمراجعة"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {dueCount > 0 && (
            <span className="text-xs font-bold text-primary tabular-nums">
              {dueCount}
            </span>
          )}
          <ChevronLeft className="size-4 text-muted-foreground" />
        </div>
      </Link>

      <label className="mt-3 flex items-center gap-2 rounded-xl bg-muted px-3">
        <Search className="size-4 text-muted-foreground shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`ابحث في صفوف ${activeCountry.nameAr} أو تخصص هندسي...`}
          className="h-10 min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
        />
      </label>

      <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
        {stageTabs.map((tab) => {
          const active = activeStage === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveStage(tab.id)}
              className={cn(
                "shrink-0 h-8 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition",
                active
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {query.isPending ? (
        <div className="py-16 text-center space-y-1.5">
          <BookOpen className="mx-auto size-5 text-primary animate-pulse" />
          <p className="text-xs text-muted-foreground">
            جارِ تجهيز منهج {activeCountry.nameAr} بلغة {activeLangInfo.name}…
          </p>
        </div>
      ) : stageSections.length === 0 ? (
        <p className="py-16 text-center text-xs text-muted-foreground">لا توجد نتائج مطابقة.</p>
      ) : (
        <div className="mt-5 space-y-6">
          {stageSections.map((section) => (
            <section key={section.id} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-1">
                <h2 className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                  <GraduationCap className="size-3.5 text-primary" />
                  <span>{section.titleAr}</span>
                </h2>
                <span className="text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                  {section.items.length} صفوف
                </span>
              </div>

              <div
                className={
                  isTablet
                    ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
                    : "grid grid-cols-1 gap-2.5"
                }
              >
                {section.items.map((grade) => {
                  const res = resSummaryMap[grade.id];
                  const masteredCount = grade.lessonIds.filter((id) =>
                    masteredSet.has(id),
                  ).length;
                  const checkIds = [
                    ...grade.lessonIds,
                    ...(res?.essayIds ?? []),
                    ...(res?.passageStoryIds ?? []),
                    ...(res?.activityUnitIds ?? []),
                  ];
                  const stats = computeCheckStats(checkIds, readSet, understoodSet);
                  const complete = stats.understoodPct >= 100 && checkIds.length > 0;

                  return (
                    <Link
                      key={grade.id}
                      to={`/school/grade/${grade.id}`}
                      className="group surface block rounded-2xl border border-border/85 p-3.5 transition hover:-translate-y-0.5 hover:border-primary/45 active:scale-[0.99]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-extrabold text-foreground">
                              {grade.nameAr}
                            </span>
                            {complete && (
                              <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600" />
                            )}
                          </div>
                          <div className="text-[11px] font-medium text-muted-foreground tabular-nums">
                            {grade.unitCount} وحدات · {grade.lessonCount} درساً · {grade.questionCount.toLocaleString("en")} سؤالاً
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="font-display text-xs font-extrabold text-primary tabular-nums">
                            {stats.understoodPct}%
                          </span>
                          <ChevronLeft className="size-4 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
                        </div>
                      </div>

                      {res && (
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-semibold text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <FileText className="size-3 text-primary/80" />
                            <span>{res.essayCount} إنشاء</span>
                          </span>
                          <span>·</span>
                          <span>{res.passageStoryCount} قطعة وقصة</span>
                          <span>·</span>
                          <span>نشاط محلول ({res.activityUnitIds.length})</span>
                          {masteredCount > 0 && (
                            <>
                              <span>·</span>
                              <span className="text-foreground tabular-nums">
                                متقَن {masteredCount}/{grade.lessonCount}
                              </span>
                            </>
                          )}
                        </div>
                      )}

                      <div
                        className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                        role="progressbar"
                        aria-valuenow={stats.understoodPct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-300"
                          style={{
                            width: `${stats.understoodPct > 0 ? Math.max(6, stats.understoodPct) : 0}%`,
                          }}
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}

        </div>
      )}
    </main>
  );
}
