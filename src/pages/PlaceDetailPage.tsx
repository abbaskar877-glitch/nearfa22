import { useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  BookmarkPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { recordGoalActivity } from "../lib/goals";
import {
  getLangInfo,
  getLocalizedLangName,
  prefetchSpeech,
  speak,
  stopAllSpeech,
  usePrefs,
} from "../lib/prefs";
import { addOrUpdateReviewItem } from "../lib/reviewStore";
import { recordStudyActivity } from "../lib/studyActivity";
import {
  getPlaceIcon,
  loadPlaceProgress,
  savePlaceProgress,
  type PlaceDetailPayload,
  type PlaceProgressEntry,
  type PlaceQuizPayload,
  type PlaceSentenceItem,
  type PlaceWordItem,
} from "../lib/placesStore";
import { cn } from "../lib/utils";
import { isRtlUiLang } from "../lib/uiLanguages";

const PAGE_SIZE = 30;

async function fetchPlaceDetail(
  placeId: string,
  lang: string,
  uiLang: string,
  tab: "words" | "sentences",
  zone: string,
  search: string,
  page: number,
): Promise<PlaceDetailPayload<PlaceWordItem | PlaceSentenceItem>> {
  const params = new URLSearchParams({
    lang,
    uiLang,
    tab,
    zone,
    page: String(page),
    pageSize: String(PAGE_SIZE),
  });
  if (search.trim()) params.set("search", search.trim());
  const res = await fetch(`/api/places/${encodeURIComponent(placeId)}?${params.toString()}`);
  if (!res.ok) throw new Error("تعذّر تحميل بيانات المكان");
  return res.json();
}

async function fetchPlaceQuiz(
  placeId: string,
  lang: string,
  uiLang: string,
  zone: string,
): Promise<PlaceQuizPayload> {
  const params = new URLSearchParams({ lang, uiLang, zone, count: "12" });
  const res = await fetch(`/api/places/${encodeURIComponent(placeId)}/quiz?${params.toString()}`);
  if (!res.ok) throw new Error("تعذّر تجهيز الاختبار");
  return res.json();
}

export function PlaceDetailPage() {
  const { placeId = "home" } = useParams<{ placeId: string }>();
  const [searchParams] = useSearchParams();
  const initialZoneParam = searchParams.get("zone") || "";

  const [prefs] = usePrefs();
  const activeLang = prefs.active || "en";
  const uiLang = (prefs.uiLang || "ar").trim().toLowerCase();
  const isUiRtl = isRtlUiLang(uiLang);
  const isEnUi = uiLang === "en" || uiLang.startsWith("en-");
  const activeLangInfo = getLangInfo(activeLang);
  const activeLangName = getLocalizedLangName(activeLang, uiLang);
  const isTargetRtl = activeLang === "ar";
  const queryClient = useQueryClient();

  const [progress, setProgress] = useState<PlaceProgressEntry>(() =>
    loadPlaceProgress(activeLang, placeId),
  );

  const [mode, setMode] = useState<"browse" | "quiz">("browse");
  const [tab, setTab] = useState<"words" | "sentences">(() => {
    const saved = loadPlaceProgress(activeLang, placeId);
    return saved.lastTab || "words";
  });
  const [zone, setZone] = useState<string>(() => {
    if (initialZoneParam) return initialZoneParam;
    const saved = loadPlaceProgress(activeLang, placeId);
    return saved.lastZone || "all";
  });
  const [page, setPage] = useState<number>(() => {
    if (initialZoneParam) return 0;
    const saved = loadPlaceProgress(activeLang, placeId);
    return saved.lastPage || 0;
  });
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [hideMastered, setHideMastered] = useState(false);

  // Quiz state
  const [quizSeed, setQuizSeed] = useState(0);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);

  const listTopRef = useRef<HTMLDivElement | null>(null);

  // Sync progress when lang or placeId changes
  useEffect(() => {
    stopAllSpeech();
    const loaded = loadPlaceProgress(activeLang, placeId);
    setProgress(loaded);
    setTab(loaded.lastTab || "words");
    setZone(initialZoneParam || loaded.lastZone || "all");
    setPage(initialZoneParam ? 0 : loaded.lastPage || 0);
    setSearchInput("");
    setDebouncedSearch("");
    setMode("browse");
  }, [activeLang, placeId, initialZoneParam]);

  useEffect(() => {
    return () => stopAllSpeech();
  }, []);

  // Debounce search input
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 220);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  // Persist last browsing position (when not actively searching)
  useEffect(() => {
    if (debouncedSearch) return;
    setProgress((prev) => {
      if (prev.lastTab === tab && prev.lastZone === zone && prev.lastPage === page) {
        return prev;
      }
      const next: PlaceProgressEntry = {
        ...prev,
        lastTab: tab,
        lastZone: zone,
        lastPage: page,
      };
      savePlaceProgress(activeLang, placeId, next);
      return next;
    });
  }, [activeLang, placeId, tab, zone, page, debouncedSearch]);

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["place-detail", placeId, activeLang, uiLang, tab, zone, debouncedSearch, page],
    queryFn: () => fetchPlaceDetail(placeId, activeLang, uiLang, tab, zone, debouncedSearch, page),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 10,
  });

  const {
    data: quizData,
    isLoading: isQuizLoading,
    refetch: refetchQuiz,
  } = useQuery({
    queryKey: ["place-quiz", placeId, activeLang, uiLang, zone, quizSeed],
    queryFn: () => fetchPlaceQuiz(placeId, activeLang, uiLang, zone),
    enabled: mode === "quiz",
    staleTime: 0,
  });

  // Prefetch next page + top 6 audio items for instant playback
  useEffect(() => {
    if (!data) return;
    if (page + 1 < data.totalPages) {
      void queryClient.prefetchQuery({
        queryKey: ["place-detail", placeId, activeLang, uiLang, tab, zone, debouncedSearch, page + 1],
        queryFn: () => fetchPlaceDetail(placeId, activeLang, uiLang, tab, zone, debouncedSearch, page + 1),
        staleTime: 1000 * 60 * 10,
      });
    }
    const items = data.items.slice(0, 6);
    for (const item of items) {
      const text = tab === "words" ? (item as PlaceWordItem).word : (item as PlaceSentenceItem).text;
      if (text) prefetchSpeech(text, activeLang, 1.0);
    }
  }, [data, page, placeId, activeLang, uiLang, tab, zone, debouncedSearch, queryClient]);

  const masteredWordSet = useMemo(() => new Set(progress.masteredWords), [progress.masteredWords]);
  const masteredSentSet = useMemo(
    () => new Set(progress.masteredSentences),
    [progress.masteredSentences],
  );
  const savedSet = useMemo(() => new Set(progress.savedIds), [progress.savedIds]);

  const placeMeta = data?.place;
  const PlaceIcon = getPlaceIcon(placeMeta?.icon || "MapPin");

  const visibleItems = useMemo(() => {
    const raw = data?.items || [];
    if (!hideMastered) return raw;
    const set = tab === "words" ? masteredWordSet : masteredSentSet;
    return raw.filter((it) => !set.has(it.id));
  }, [data?.items, hideMastered, tab, masteredWordSet, masteredSentSet]);

  const masteredCountForTab =
    tab === "words" ? progress.masteredWords.length : progress.masteredSentences.length;
  const totalCountForPlaceTab =
    tab === "words" ? placeMeta?.wordCount || 0 : placeMeta?.sentenceCount || 0;

  const toggleMastered = (id: string) => {
    const key = tab === "words" ? "masteredWords" : "masteredSentences";
    const wasMastered = progress[key].includes(id);
    setProgress((prev) => {
      const list = prev[key];
      const exists = list.includes(id);
      const nextList = exists ? list.filter((x) => x !== id) : [...list, id];
      const next: PlaceProgressEntry = { ...prev, [key]: nextList };
      savePlaceProgress(activeLang, placeId, next);
      return next;
    });
    if (!wasMastered) {
      recordStudyActivity(activeLang);
      recordGoalActivity(
        activeLang,
        tab === "words" ? { words: 1, xp: 5 } : { sentences: 1, xp: 8 },
        `place:${placeId}:${tab}:${id}`,
      );
    }
  };

  const toggleSaveToReview = (
    id: string,
    target: string,
    meaningAr: string,
    pron: string,
    kind: "word" | "sentence",
  ) => {
    const alreadySaved = savedSet.has(id);
    setProgress((prev) => {
      const nextSaved = alreadySaved
        ? prev.savedIds.filter((x) => x !== id)
        : [...prev.savedIds, id];
      const next: PlaceProgressEntry = { ...prev, savedIds: nextSaved };
      savePlaceProgress(activeLang, placeId, next);
      return next;
    });

    if (!alreadySaved) {
      addOrUpdateReviewItem(
        {
          kind,
          target,
          meaningAr,
          pron,
          lang: activeLang,
          sourceType: "dictionary",
          sourceLabelAr: `مفردات الأماكن · ${placeMeta?.nameAr || placeId}`,
          sourceUrl: `/places/${placeId}`,
        },
        { asManual: true },
      );
      toast.success("تم الحفظ في المراجعة الذكية");
    }
  };

  const handleTabChange = (nextTab: "words" | "sentences") => {
    if (nextTab === tab) return;
    stopAllSpeech();
    setTab(nextTab);
    setPage(0);
  };

  const handleZoneChange = (nextZone: string) => {
    if (nextZone === zone) return;
    stopAllSpeech();
    setZone(nextZone);
    setPage(0);
  };

  const goPage = (nextPage: number) => {
    if (!data) return;
    const clamped = Math.max(0, Math.min(data.totalPages - 1, nextPage));
    if (clamped === page) return;
    stopAllSpeech();
    setPage(clamped);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const startQuiz = () => {
    stopAllSpeech();
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizScore(0);
    setQuizStreak(0);
    setQuizSeed((s) => s + 1);
    setMode("quiz");
  };

  const questions = quizData?.questions || [];
  const currentQ = questions[quizIndex];
  const quizFinished = mode === "quiz" && questions.length > 0 && quizIndex >= questions.length;

  const handleAnswer = (opt: string) => {
    if (!currentQ || selectedOption !== null) return;
    setSelectedOption(opt);
    if (opt === currentQ.correct) {
      setQuizScore((s) => s + 1);
      setQuizStreak((s) => s + 1);
    } else {
      setQuizStreak(0);
    }
  };

  const nextQuizQuestion = () => {
    setSelectedOption(null);
    setQuizIndex((i) => i + 1);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-4" dir={isUiRtl ? "rtl" : "ltr"} ref={listTopRef}>
      {/* Compact Header */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            to="/places"
            className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground transition hover:bg-muted"
          >
            {isUiRtl ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
            <span>{isEnUi ? "Places" : "الأماكن"}</span>
          </Link>
          <div className="min-w-0">
            <h1 className="flex items-center gap-1.5 truncate text-lg font-bold tracking-tight">
              <PlaceIcon className="size-5 shrink-0 text-primary" />
              <span className="truncate">{placeMeta?.nameAr || "مفردات المكان"}</span>
            </h1>
            <p className="text-xs text-muted-foreground">
              {placeMeta
                ? isEnUi
                  ? `${placeMeta.wordCount ?? 0} words · ${placeMeta.sentenceCount ?? 0} sentences · ${activeLangInfo.flag} ${activeLangName}`
                  : `${placeMeta.wordCount ?? 0} مفردة · ${placeMeta.sentenceCount ?? 0} جملة · ${activeLangInfo.flag} ${activeLangName}`
                : `${activeLangInfo.flag} ${activeLangName}`}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant={mode === "quiz" ? "default" : "outline"}
          size="sm"
          onClick={() => {
            if (mode === "quiz") {
              stopAllSpeech();
              setMode("browse");
            } else {
              startQuiz();
            }
          }}
          className="h-10 shrink-0 gap-1.5 rounded-xl px-3 text-xs font-bold"
        >
          <Sparkles className="size-3.5" />
          <span>{mode === "quiz" ? "القائمة" : "اختبار"}</span>
        </Button>
      </div>

      {mode === "browse" ? (
        <>
          {/* Segmented Words / Sentences Switch */}
          <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-muted/40 p-1">
            <button
              type="button"
              onClick={() => handleTabChange("words")}
              className={cn(
                "flex h-9 items-center justify-center gap-1.5 rounded-lg text-sm font-bold transition",
                tab === "words"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span>المفردات</span>
              {placeMeta && (
                <span className="text-xs font-normal text-muted-foreground">
                  ({placeMeta.wordCount})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("sentences")}
              className={cn(
                "flex h-9 items-center justify-center gap-1.5 rounded-lg text-sm font-bold transition",
                tab === "sentences"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span>الجمل اليومية</span>
              {placeMeta && (
                <span className="text-xs font-normal text-muted-foreground">
                  ({placeMeta.sentenceCount})
                </span>
              )}
            </button>
          </div>

          {/* Search inside this place */}
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(0);
              }}
              placeholder={
                tab === "words"
                  ? "ابحث عن مفردة داخل هذا المكان..."
                  : "ابحث داخل جمل هذا المكان..."
              }
              className="h-10 w-full rounded-xl border border-border bg-card pr-10 pl-9 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setDebouncedSearch("");
                  setPage(0);
                }}
                aria-label="مسح البحث"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Sub-zone Selector (clean scrollable row) */}
          {placeMeta && placeMeta.zones.length > 0 && (
            <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => handleZoneChange("all")}
                className={cn(
                  "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                  zone === "all"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {isEnUi ? "All" : "الكل"} ({tab === "words" ? placeMeta.wordCount ?? 0 : placeMeta.sentenceCount ?? 0})
              </button>
              {placeMeta.zones.map((z) => {
                const cnt = tab === "words" ? z.wordCount : z.sentenceCount;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => handleZoneChange(z.id)}
                    className={cn(
                      "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                      zone === z.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {z.labelAr} ({cnt})
                  </button>
                );
              })}
            </div>
          )}

          {/* Compact Progress & Filter Bar */}
          <div className="mb-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {isEnUi ? "Mastered: " : "المتقنة: "}
              <strong className="font-bold text-foreground">{masteredCountForTab}</strong>{" "}
              {isEnUi ? "of" : "من"} {totalCountForPlaceTab}
              {isFetching && !isLoading && (
                <Loader2 className="mr-1.5 inline size-3 animate-spin text-primary" />
              )}
            </span>

            {masteredCountForTab > 0 && (
              <button
                type="button"
                onClick={() => setHideMastered((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-foreground transition hover:bg-muted"
              >
                {hideMastered ? (
                  <>
                    <Eye className="size-3.5 text-primary" />
                    <span>إظهار الكل</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="size-3.5 text-muted-foreground" />
                    <span>إخفاء المتقنة</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Content List */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="mb-2 size-6 animate-spin text-primary" />
              <p className="text-sm">جاري التحميل...</p>
            </div>
          ) : isError ? (
            <div className="rounded-2xl border border-border bg-card p-6 text-center">
              <p className="mb-3 text-sm text-muted-foreground">تعذّر تحميل محتوى المكان.</p>
              <Button type="button" size="sm" onClick={() => void refetch()}>
                إعادة المحاولة
              </Button>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <p className="text-sm font-medium text-foreground">
                {hideMastered
                  ? "أتممت جميع عناصر هذه الصفحة!"
                  : "لا توجد نتائج مطابقة لبحثك في هذا القسم."}
              </p>
              {hideMastered ? (
                <button
                  type="button"
                  onClick={() => setHideMastered(false)}
                  className="mt-2 text-xs font-semibold text-primary hover:underline"
                >
                  عرض جميع العناصر
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setDebouncedSearch("");
                    setZone("all");
                    setPage(0);
                  }}
                  className="mt-2 text-xs font-semibold text-primary hover:underline"
                >
                  إعادة ضبط الفلتر
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {tab === "words"
                ? (visibleItems as PlaceWordItem[]).map((item) => {
                    const isMastered = masteredWordSet.has(item.id);
                    const isSaved = savedSet.has(item.id);
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "flex items-center justify-between gap-3 px-3.5 py-3 transition",
                          isMastered && "bg-primary/[0.03]",
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span
                              dir={isTargetRtl ? "rtl" : "ltr"}
                              data-target-text="true"
                              data-no-ui-translate="true"
                              className="text-base font-bold text-foreground"
                            >
                              {item.word}
                            </span>
                            {item.pron && (
                              <span data-no-ui-translate="true" className="text-xs text-muted-foreground">
                                ({item.pron})
                              </span>
                            )}
                          </div>
                          <p data-no-ui-translate="true" className="mt-0.5 text-sm text-foreground/85">{item.meaningAr}</p>
                          {zone === "all" && item.zoneLabelAr && (
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {item.zoneLabelAr}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void speak(item.word, activeLang, 1.0)}
                            aria-label="استماع"
                            className="inline-flex size-9 items-center justify-center rounded-xl border border-border bg-background text-foreground transition hover:border-primary/40 hover:text-primary"
                          >
                            <Volume2 className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleMastered(item.id)}
                            aria-label={isMastered ? "إلغاء الإتقان" : "تم الإتقان"}
                            className={cn(
                              "inline-flex size-9 items-center justify-center rounded-xl border transition",
                              isMastered
                                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                : "border-border bg-background text-muted-foreground hover:text-foreground",
                            )}
                          >
                            <CheckCircle2 className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              toggleSaveToReview(
                                item.id,
                                item.word,
                                item.meaningAr,
                                item.pron,
                                "word",
                              )
                            }
                            aria-label="حفظ للمراجعة"
                            className={cn(
                              "inline-flex size-9 items-center justify-center rounded-xl border transition",
                              isSaved
                                ? "border-primary/40 bg-primary/10 text-primary"
                                : "border-border bg-background text-muted-foreground hover:text-foreground",
                            )}
                          >
                            {isSaved ? (
                              <Bookmark className="size-4 fill-current" />
                            ) : (
                              <BookmarkPlus className="size-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })
                : (visibleItems as PlaceSentenceItem[]).map((item) => {
                    const isMastered = masteredSentSet.has(item.id);
                    const isSaved = savedSet.has(item.id);
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "px-3.5 py-3.5 transition",
                          isMastered && "bg-primary/[0.03]",
                        )}
                      >
                        <p
                          dir={isTargetRtl ? "rtl" : "ltr"}
                          data-target-text="true"
                          data-no-ui-translate="true"
                          className={cn(
                            "text-[15px] font-bold leading-relaxed text-foreground",
                            !isTargetRtl && "text-left",
                          )}
                        >
                          {item.text}
                        </p>
                        {item.pron && (
                          <p data-no-ui-translate="true" className="mt-1 text-xs text-muted-foreground">{item.pron}</p>
                        )}
                        <p data-no-ui-translate="true" className="mt-1 text-sm leading-relaxed text-foreground/85">
                          {item.ar}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-muted-foreground">
                            {zone === "all" ? item.zoneLabelAr : ""}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void speak(item.text, activeLang, 1.0)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
                            >
                              <Volume2 className="size-3.5" />
                              <span>استماع</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void speak(item.text, activeLang, 0.68)}
                              className="inline-flex h-8 items-center rounded-lg border border-border bg-background px-2 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
                              title="استماع بطيء"
                            >
                              بطيء
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleMastered(item.id)}
                              aria-label={isMastered ? "إلغاء الإتقان" : "تم الإتقان"}
                              className={cn(
                                "inline-flex size-8 items-center justify-center rounded-lg border transition",
                                isMastered
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "border-border bg-background text-muted-foreground hover:text-foreground",
                              )}
                            >
                              <CheckCircle2 className="size-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                toggleSaveToReview(
                                  item.id,
                                  item.text,
                                  item.ar,
                                  item.pron,
                                  "sentence",
                                )
                              }
                              aria-label="حفظ للمراجعة"
                              className={cn(
                                "inline-flex size-8 items-center justify-center rounded-lg border transition",
                                isSaved
                                  ? "border-primary/40 bg-primary/10 text-primary"
                                  : "border-border bg-background text-muted-foreground hover:text-foreground",
                              )}
                            >
                              {isSaved ? (
                                <Bookmark className="size-4 fill-current" />
                              ) : (
                                <BookmarkPlus className="size-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
            </div>
          )}

          {/* Clean Pagination */}
          {data && data.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 0}
                onClick={() => goPage(page - 1)}
                className="h-10 gap-1 rounded-xl px-3.5 text-xs font-bold"
              >
                <ChevronRight className="size-4" />
                <span>السابق</span>
              </Button>

              <span className="text-xs font-semibold text-muted-foreground">
                صفحة <strong className="text-foreground">{page + 1}</strong> من{" "}
                <strong className="text-foreground">{data.totalPages}</strong> · ({data.total})
              </span>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= data.totalPages - 1}
                onClick={() => goPage(page + 1)}
                className="h-10 gap-1 rounded-xl px-3.5 text-xs font-bold"
              >
                <span>التالي</span>
                <ChevronLeft className="size-4" />
              </Button>
            </div>
          )}
        </>
      ) : (
        /* Inline Place Quiz Mode */
        <div className="rounded-2xl border border-border bg-card p-5">
          {isQuizLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="mb-2 size-6 animate-spin text-primary" />
              <p className="text-sm">جاري تجهيز أسئلة المكان...</p>
            </div>
          ) : quizFinished ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto mb-3 size-11 text-emerald-500" />
              <h2 className="text-lg font-bold text-foreground">أحسنت! انتهى الاختبار</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                نتيجتك:{" "}
                <strong className="font-bold text-foreground">
                  {quizScore} / {questions.length}
                </strong>
              </p>
              <div className="mt-5 flex items-center justify-center gap-2">
                <Button
                  type="button"
                  onClick={() => {
                    setQuizIndex(0);
                    setSelectedOption(null);
                    setQuizScore(0);
                    setQuizStreak(0);
                    setQuizSeed((s) => s + 1);
                    void refetchQuiz();
                  }}
                  className="h-10 gap-1.5 rounded-xl px-4 text-sm font-bold"
                >
                  <RotateCcw className="size-4" />
                  <span>اختبار جديد</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setMode("browse")}
                  className="h-10 rounded-xl px-4 text-sm font-bold"
                >
                  العودة للمفردات
                </Button>
              </div>
            </div>
          ) : currentQ ? (
            <div>
              <div className="mb-4 flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  السؤال <strong className="text-foreground">{quizIndex + 1}</strong> من{" "}
                  {questions.length}
                </span>
                <span>
                  النقاط: <strong className="text-primary">{quizScore}</strong>
                  {quizStreak >= 2 && ` · سلسلة ${quizStreak}`}
                </span>
              </div>

              <div className="mb-5 rounded-xl bg-muted/40 p-5 text-center">
                <p
                  dir={isTargetRtl ? "rtl" : "ltr"}
                  className="text-2xl font-extrabold text-foreground"
                >
                  {currentQ.word}
                </p>
                {currentQ.pron && (
                  <p data-no-ui-translate="true" className="mt-1 text-xs text-muted-foreground">({currentQ.pron})</p>
                )}
                <button
                  type="button"
                  onClick={() => void speak(currentQ.word, activeLang, 1.0)}
                  className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
                >
                  <Volume2 className="size-4" />
                  <span>استمع للنطق</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {currentQ.options.map((opt) => {
                  const answered = selectedOption !== null;
                  const isCorrect = opt === currentQ.correct;
                  const isPicked = opt === selectedOption;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() => handleAnswer(opt)}
                      className={cn(
                        "flex min-h-12 items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-right text-sm font-semibold transition",
                        !answered &&
                          "border-border bg-background text-foreground hover:border-primary/50 hover:bg-muted/40",
                        answered &&
                          isCorrect &&
                          "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
                        answered &&
                          isPicked &&
                          !isCorrect &&
                          "border-destructive bg-destructive/10 text-destructive",
                        answered && !isCorrect && !isPicked && "border-border/60 opacity-50",
                      )}
                    >
                      <span className="leading-snug">{opt}</span>
                      {answered && isCorrect && <CheckCircle2 className="size-4 shrink-0" />}
                      {answered && isPicked && !isCorrect && <XCircle className="size-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="mt-4 flex justify-end">
                  <Button
                    type="button"
                    onClick={nextQuizQuestion}
                    className="h-10 rounded-xl px-5 text-sm font-bold"
                  >
                    {quizIndex + 1 >= questions.length ? "عرض النتيجة" : "السؤال التالي"}
                  </Button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
