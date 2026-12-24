import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  BookmarkPlus,
  CheckCircle2,
  ChevronRight,
  GitCompare,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import {
  getLangInfo,
  getLocalizedLangName,
  playAudio,
  stopAllSpeech,
  usePrefs,
} from "../lib/prefs";
import { addOrUpdateReviewItem } from "../lib/reviewStore";
import { cn } from "../lib/utils";

type ConfusableCategory = "meaning" | "sound" | "traps" | "grammar";

interface ConfusableSide {
  word: string;
  pronAr: string;
  meaningAr: string;
  example: string;
  exampleAr: string;
}

interface ConfusableEntry {
  id: string;
  cat: ConfusableCategory;
  title: string;
  ruleAr: string;
  sides: ConfusableSide[];
  mistakeEx?: string;
  correctEx?: string;
  quiz?: {
    sentence: string;
    answer: string;
    options: string[];
  };
}

interface ConfusablesCategoryMeta {
  id: "all" | ConfusableCategory;
  labelAr: string;
}

interface ConfusablesPayload {
  lang: string;
  categories: ConfusablesCategoryMeta[];
  items: ConfusableEntry[];
  total: number;
  quizCount: number;
}

const FAVS_KEY = "nearfa-confusables-favs-v1";
const PAGE_STEP = 28;

function loadFavs(): string[] {
  try {
    const raw = localStorage.getItem(FAVS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveFavs(ids: string[]) {
  try {
    localStorage.setItem(FAVS_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event("lugha-sync"));
  } catch {
    // ignore storage errors
  }
}

async function fetchConfusables(lang: string): Promise<ConfusablesPayload> {
  const res = await fetch(`/api/confusables?lang=${encodeURIComponent(lang)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as ConfusablesPayload;
}

function stripParens(text: string): string {
  return text.replace(/\s*\([^)]*\)/g, "").trim();
}

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function ConfusablesPage() {
  const [prefs] = usePrefs();
  const activeLang = prefs.active || "en";
  const activeLangInfo = getLangInfo(activeLang);
  const activeLangName = getLocalizedLangName(activeLang, prefs.uiLang);

  const [mode, setMode] = useState<"browse" | "quiz">("browse");
  const [cat, setCat] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [favs, setFavs] = useState<string[]>(() => loadFavs());
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  // Quiz state
  const [quizDeck, setQuizDeck] = useState<ConfusableEntry[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizTotal, setQuizTotal] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);

  const query = useQuery({
    queryKey: ["confusables", activeLang],
    queryFn: () => fetchConfusables(activeLang),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    setVisibleCount(PAGE_STEP);
  }, [cat, search, activeLang]);

  useEffect(() => {
    return () => stopAllSpeech();
  }, []);

  const categories = query.data?.categories ?? [];
  const items = query.data?.items ?? [];

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: items.length, favorites: 0 };
    const favSet = new Set(favs);
    for (const item of items) {
      counts[item.cat] = (counts[item.cat] ?? 0) + 1;
      if (favSet.has(item.id)) counts.favorites += 1;
    }
    return counts;
  }, [items, favs]);

  const catLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of categories) {
      map[c.id] = c.labelAr;
    }
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const favSet = new Set(favs);
    return items.filter((entry) => {
      if (cat === "favorites" && !favSet.has(entry.id)) return false;
      if (cat !== "all" && cat !== "favorites" && entry.cat !== cat) return false;
      if (!q) return true;
      if (
        entry.title.toLowerCase().includes(q) ||
        entry.ruleAr.toLowerCase().includes(q) ||
        entry.mistakeEx?.toLowerCase().includes(q) ||
        entry.correctEx?.toLowerCase().includes(q)
      ) {
        return true;
      }
      return entry.sides.some(
        (s) =>
          s.word.toLowerCase().includes(q) ||
          s.pronAr.toLowerCase().includes(q) ||
          s.meaningAr.toLowerCase().includes(q) ||
          s.example.toLowerCase().includes(q) ||
          s.exampleAr.toLowerCase().includes(q),
      );
    });
  }, [items, cat, search, favs]);

  const displayedItems = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount],
  );

  const quizPool = useMemo(() => {
    const source = filtered.length > 0 ? filtered : items;
    return source.filter((item) => Boolean(item.quiz));
  }, [filtered, items]);

  const allQuizPool = useMemo(
    () => items.filter((item) => Boolean(item.quiz)),
    [items],
  );

  const startQuiz = () => {
    const pool = quizPool.length > 0 ? quizPool : allQuizPool;
    if (pool.length === 0) return;
    setQuizDeck(shuffleArray(pool));
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizCorrect(0);
    setQuizTotal(0);
    setQuizStreak(0);
    setMode("quiz");
  };

  const currentQuizItem = quizDeck[quizIndex] ?? null;

  const handleAnswerQuiz = (opt: string) => {
    if (!currentQuizItem?.quiz || selectedOption !== null) return;
    setSelectedOption(opt);
    setQuizTotal((t) => t + 1);
    const isRight = opt === currentQuizItem.quiz.answer;
    if (isRight) {
      setQuizCorrect((c) => c + 1);
      setQuizStreak((s) => s + 1);
      const completed = currentQuizItem.quiz.sentence.replace("___", currentQuizItem.quiz.answer);
      playAudio(completed, { lang: activeLang, rate: 0.9 });
    } else {
      setQuizStreak(0);
    }
  };

  const handleNextQuiz = () => {
    setSelectedOption(null);
    if (quizIndex + 1 < quizDeck.length) {
      setQuizIndex((i) => i + 1);
    } else {
      const pool = quizPool.length > 0 ? quizPool : allQuizPool;
      setQuizDeck(shuffleArray(pool));
      setQuizIndex(0);
    }
  };

  const toggleFav = (entry: ConfusableEntry) => {
    const exists = favs.includes(entry.id);
    const next = exists ? favs.filter((id) => id !== entry.id) : [...favs, entry.id];
    setFavs(next);
    saveFavs(next);

    if (!exists) {
      const primarySide = entry.sides[0];
      addOrUpdateReviewItem(
        {
          kind: "word",
          target: entry.title,
          meaningAr: entry.ruleAr,
          pron: primarySide?.pronAr || "",
          exampleEn: primarySide?.example || "",
          exampleAr: primarySide?.exampleAr || "",
          noteAr: entry.sides.map((s) => `${stripParens(s.word)}: ${s.meaningAr}`).join(" | "),
          lang: activeLang,
          sourceType: "dictionary",
          sourceLabelAr: "قاموس المتشابهات",
          sourceUrl: "/confusables",
        },
        { asManual: true },
      );
      toast.success("تم الحفظ وإضافته للمراجعة");
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-4" dir="rtl">
      {/* Compact Header */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            to="/"
            className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground transition hover:bg-muted"
          >
            <ChevronRight className="size-4" />
            <span>رجوع</span>
          </Link>
          <div className="min-w-0">
            <h1 className="flex items-center gap-1.5 truncate text-lg font-bold tracking-tight">
              <GitCompare className="size-5 shrink-0 text-primary" />
              <span className="truncate">المتشابهات والفروقات</span>
            </h1>
            <p className="text-xs text-muted-foreground">
              {items.length} فرقاً · {activeLangInfo.flag} {activeLangName}
            </p>
          </div>
        </div>

        {allQuizPool.length > 0 && (
          <Button
            type="button"
            variant={mode === "quiz" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              if (mode === "quiz") {
                setMode("browse");
              } else {
                startQuiz();
              }
            }}
            className="h-10 shrink-0 gap-1.5 rounded-xl px-3 text-xs font-bold"
          >
            <Sparkles className="size-3.5" />
            <span>{mode === "quiz" ? "العودة للقاموس" : "اختبار الفروقات"}</span>
          </Button>
        )}
      </div>

      {mode === "browse" ? (
        <>
          {/* Search Input */}
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن أي كلمة أو فرق... مثل make أو advise أو there"
              className="h-11 w-full rounded-xl border border-border bg-card pr-10 pl-9 text-sm outline-none transition focus:border-primary"
            />
            {search && (
              <button
                type="button"
                aria-label="مسح البحث"
                onClick={() => setSearch("")}
                className="absolute left-2.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Category Filter Chips */}
          <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((c) => {
              const count = categoryCounts[c.id] ?? 0;
              if (c.id !== "all" && count === 0) return null;
              const active = cat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCat(c.id)}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-muted/70",
                  )}
                >
                  <span>{c.labelAr}</span>
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                      active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setCat("favorites")}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition",
                cat === "favorites"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-muted/70",
              )}
            >
              <Bookmark className="size-3.5" />
              <span>المحفوظات</span>
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                  cat === "favorites"
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {categoryCounts.favorites ?? 0}
              </span>
            </button>
          </div>

          {/* Content List */}
          {query.isLoading ? (
            <div className="surface flex items-center justify-center gap-2 rounded-2xl p-10 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" />
              <span>جارٍ تجهيز قاموس المتشابهات...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="surface rounded-2xl p-8 text-center">
              <p className="text-sm font-semibold text-foreground">لا توجد نتائج مطابقة لبحثك.</p>
              <p className="mt-1 text-xs text-muted-foreground">جرّب مسح البحث أو اختيار قسم آخر.</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4 h-9 rounded-xl"
                onClick={() => {
                  setSearch("");
                  setCat("all");
                }}
              >
                عرض جميع الفروقات
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedItems.map((entry) => {
                const isFav = favs.includes(entry.id);
                const gridColsClass =
                  entry.sides.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2";

                return (
                  <article
                    key={entry.id}
                    className="surface rounded-2xl border border-border/80 bg-card p-4"
                  >
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold tracking-tight text-foreground" dir="ltr">
                            {entry.title}
                          </h2>
                          <span className="rounded-lg bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                            {catLabelMap[entry.cat] ?? entry.cat}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">
                          {entry.ruleAr}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleFav(entry)}
                        aria-label={isFav ? "إزالة من المحفوظات" : "حفظ في المراجعة"}
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-xl border transition",
                          isFav
                            ? "border-primary/40 bg-primary/10 text-primary"
                            : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        {isFav ? <Bookmark className="size-4 fill-current" /> : <BookmarkPlus className="size-4" />}
                      </button>
                    </div>

                    {/* Side-by-Side Distinction Grid */}
                    <div className={cn("mt-3 grid grid-cols-1 gap-2.5", gridColsClass)}>
                      {entry.sides.map((side, idx) => (
                        <div
                          key={`${entry.id}-side-${idx}`}
                          className="flex flex-col justify-between rounded-xl border border-border/70 bg-muted/35 p-3"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-base font-bold text-primary" dir="auto">
                                  {side.word}
                                </p>
                                {side.pronAr && (
                                  <p className="text-[11px] font-medium text-muted-foreground">
                                    النطق: {side.pronAr}
                                  </p>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  playAudio(stripParens(side.word), { lang: activeLang })
                                }
                                aria-label={`نطق ${side.word}`}
                                className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground transition hover:border-primary/50 hover:text-primary active:scale-95"
                              >
                                <Volume2 className="size-4" />
                              </button>
                            </div>

                            <p className="mt-1.5 text-xs font-semibold text-foreground">
                              {side.meaningAr}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => playAudio(side.example, { lang: activeLang, rate: 0.9 })}
                            className="mt-2.5 w-full rounded-lg border border-border/60 bg-card/80 px-2.5 py-2 text-start transition hover:border-primary/40 active:scale-[0.99]"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold leading-snug text-foreground" dir="auto">
                                {side.example}
                              </p>
                              <Volume2 className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                              {side.exampleAr}
                            </p>
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Mistake vs Correct Comparison */}
                    {(entry.mistakeEx || entry.correctEx) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl bg-muted/45 px-3 py-2 text-xs">
                        {entry.mistakeEx && (
                          <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                            <XCircle className="size-3.5 shrink-0" />
                            <span className="font-semibold">خطأ:</span>
                            <span className="line-through opacity-90" dir="ltr">
                              {entry.mistakeEx}
                            </span>
                          </div>
                        )}
                        {entry.correctEx && (
                          <button
                            type="button"
                            onClick={() => playAudio(entry.correctEx || "", { lang: activeLang, rate: 0.9 })}
                            className="flex items-center gap-1.5 font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                          >
                            <CheckCircle2 className="size-3.5 shrink-0" />
                            <span>صحيح:</span>
                            <span dir="ltr">{entry.correctEx}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}

              {visibleCount < filtered.length && (
                <div className="pt-2 text-center">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
                    className="h-11 rounded-xl px-6 text-sm font-semibold"
                  >
                    عرض المزيد ({filtered.length - visibleCount} متبقية)
                  </Button>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        /* Interactive Confusables Quiz */
        <div className="space-y-4">
          {/* Compact Stats Row */}
          <div className="grid grid-cols-3 gap-2">
            <div className="surface rounded-xl border border-border/80 bg-card px-3 py-2.5 text-center">
              <p className="text-[11px] font-medium text-muted-foreground">السؤال</p>
              <p className="mt-0.5 text-base font-bold tabular-nums">
                {quizIndex + 1} / {quizDeck.length || 1}
              </p>
            </div>
            <div className="surface rounded-xl border border-border/80 bg-card px-3 py-2.5 text-center">
              <p className="text-[11px] font-medium text-muted-foreground">الصحيح</p>
              <p className="mt-0.5 text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {quizCorrect} / {quizTotal}
              </p>
            </div>
            <div className="surface rounded-xl border border-border/80 bg-card px-3 py-2.5 text-center">
              <p className="text-[11px] font-medium text-muted-foreground">السلسلة</p>
              <p className="mt-0.5 text-base font-bold tabular-nums text-primary">
                {quizStreak}
              </p>
            </div>
          </div>

          {currentQuizItem?.quiz ? (
            <div className="surface rounded-2xl border border-border/80 bg-card p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rounded-lg bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground" dir="ltr">
                  {currentQuizItem.title}
                </span>
                <button
                  type="button"
                  onClick={startQuiz}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-border px-2.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <RotateCcw className="size-3.5" />
                  <span>إعادة</span>
                </button>
              </div>

              <p className="text-xs font-semibold text-muted-foreground">اختر الكلمة الدقيقة لإكمال الجملة:</p>

              <div
                className="mt-3 rounded-xl border border-border/70 bg-muted/40 p-4 text-center text-lg font-bold leading-relaxed text-foreground"
                dir="auto"
              >
                {selectedOption !== null
                  ? currentQuizItem.quiz.sentence.replace("___", currentQuizItem.quiz.answer)
                  : currentQuizItem.quiz.sentence}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {currentQuizItem.quiz.options.map((opt) => {
                  const answered = selectedOption !== null;
                  const isSelected = selectedOption === opt;
                  const isAnswer = opt === currentQuizItem.quiz?.answer;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() => handleAnswerQuiz(opt)}
                      dir="auto"
                      className={cn(
                        "flex min-h-12 items-center justify-center rounded-xl border px-4 py-2.5 text-base font-bold transition",
                        !answered && "border-border bg-card hover:border-primary hover:bg-primary/5 active:scale-[0.98]",
                        answered && isAnswer && "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                        answered && isSelected && !isAnswer && "border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300",
                        answered && !isSelected && !isAnswer && "border-border/60 bg-muted/30 opacity-60",
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="mt-4 space-y-3 rounded-xl border border-border/70 bg-muted/35 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "flex items-center gap-1.5 text-xs font-bold",
                        selectedOption === currentQuizItem.quiz.answer
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400",
                      )}
                    >
                      {selectedOption === currentQuizItem.quiz.answer ? (
                        <>
                          <CheckCircle2 className="size-4" />
                          <span>إجابة دقيقة!</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="size-4" />
                          <span>الصحيح هو: {currentQuizItem.quiz.answer}</span>
                        </>
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        playAudio(
                          currentQuizItem.quiz!.sentence.replace("___", currentQuizItem.quiz!.answer),
                          { lang: activeLang, rate: 0.9 },
                        )
                      }
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold hover:text-primary"
                    >
                      <Volume2 className="size-3.5" />
                      <span>استمع</span>
                    </button>
                  </div>

                  <p className="text-xs leading-relaxed text-foreground/90">{currentQuizItem.ruleAr}</p>

                  <Button
                    type="button"
                    onClick={handleNextQuiz}
                    className="h-11 w-full rounded-xl text-sm font-bold"
                  >
                    السؤال التالي
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="surface rounded-2xl p-8 text-center text-sm text-muted-foreground">
              لا توجد أسئلة اختبار متوفرة حالياً لهذه اللغة.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
