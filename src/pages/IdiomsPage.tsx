import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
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
import { getLangInfo, getTargetTextDir, speak, stopAllSpeech, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

const FAVS_KEY = "nearfa-idioms-favs-v1";
const PAGE_SIZE = 24;

interface IdiomItem {
  id: string;
  cat: string;
  phrase: string;
  pronAr: string;
  literalAr: string;
  meaningAr: string;
  register: string;
  example: string;
  exampleAr: string;
  examplePron?: string;
}

interface IdiomsResponse {
  lang: string;
  cat: string;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  categories: Array<{ id: string; labelAr: string }>;
  counts: Record<string, number>;
  items: IdiomItem[];
}

interface IdiomQuizQuestion {
  id: string;
  meaningAr: string;
  exampleAr: string;
  example: string;
  correctId: string;
  options: Array<{
    id: string;
    phrase: string;
    literalAr: string;
    pronAr: string;
  }>;
}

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
    // ignore
  }
}

export function IdiomsPage() {
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const [mode, setMode] = useState<"browse" | "quiz">("browse");
  const [category, setCategory] = useState<string>("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [favs, setFavs] = useState<string[]>(() => loadFavs());

  // Quiz state
  const [quizSeed, setQuizSeed] = useState(0);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);

  const dir = getTargetTextDir(lang);
  const langInfo = getLangInfo(lang);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(0);
    }, 240);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setPage(0);
  }, [lang]);

  useEffect(() => {
    return () => stopAllSpeech();
  }, []);

  const favsParam = category === "favorites" ? favs.join(",") : "";

  const idiomsQ = useQuery<IdiomsResponse>({
    queryKey: ["idioms", lang, category, searchQuery, page, favsParam],
    queryFn: async () => {
      const qs = new URLSearchParams({
        lang,
        cat: category,
        search: searchQuery,
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (category === "favorites") qs.set("favs", favsParam);
      const r = await fetch(`/api/idioms?${qs.toString()}`);
      if (!r.ok) throw new Error("Failed loading idioms");
      return r.json();
    },
    placeholderData: keepPreviousData,
  });

  const quizQ = useQuery<{ lang: string; questions: IdiomQuizQuestion[] }>({
    queryKey: ["idioms-quiz", lang, category, quizSeed],
    enabled: mode === "quiz",
    queryFn: async () => {
      const qs = new URLSearchParams({ lang, cat: category });
      const r = await fetch(`/api/idioms/quiz?${qs.toString()}`);
      if (!r.ok) throw new Error("Failed loading quiz");
      return r.json();
    },
  });

  const toggleFav = (item: IdiomItem) => {
    const exists = favs.includes(item.id);
    const next = exists ? favs.filter((id) => id !== item.id) : [...favs, item.id];
    setFavs(next);
    saveFavs(next);
    toast(exists ? "تمت الإزالة من المحفوظة" : "تم الحفظ في التعابير المفضلة");
  };

  const startQuiz = () => {
    setQuizSeed((s) => s + 1);
    setQuizIdx(0);
    setSelectedId(null);
    setScore(0);
    setAnsweredCount(0);
    setMode("quiz");
  };

  const data = idiomsQ.data;
  const items = data?.items ?? [];
  const counts = useMemo(() => {
    const base = { ...(data?.counts ?? {}) };
    base.favorites = favs.length;
    return base;
  }, [data?.counts, favs.length]);

  const quizDeck = quizQ.data?.questions ?? [];
  const currentQuestion = quizDeck[quizIdx] ?? null;

  const handleAnswerQuiz = (opt: IdiomQuizQuestion["options"][number]) => {
    if (!currentQuestion || selectedId !== null) return;
    setSelectedId(opt.id);
    setAnsweredCount((c) => c + 1);
    if (opt.id === currentQuestion.correctId) {
      setScore((s) => s + 1);
    }
    const rightOpt = currentQuestion.options.find((o) => o.id === currentQuestion.correctId);
    speak(rightOpt?.phrase || opt.phrase, lang, 0.9);
  };

  const handleNextQuiz = () => {
    setSelectedId(null);
    if (quizIdx + 1 >= quizDeck.length) {
      startQuiz();
    } else {
      setQuizIdx((i) => i + 1);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="mx-auto max-w-3xl px-4 pt-4 space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition hover:bg-muted"
              aria-label="العودة للرئيسية"
            >
              <ChevronRight className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-foreground">التعابير الاصطلاحية ولغة الشارع</h1>
              <p className="text-xs text-muted-foreground">
                {counts.all ?? 440}+ تعبيراً واقعياً وعامياً بـ {langInfo.name} وجميع اللغات مع النطق
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setMode("browse")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                mode === "browse"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              تصفح ({counts.all ?? "..."})
            </button>
            <button
              type="button"
              onClick={startQuiz}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                mode === "quiz"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>اختبار سريع</span>
            </button>
          </div>
        </div>

        {mode === "quiz" ? (
          quizQ.isLoading || !currentQuestion ? (
            <div className="flex items-center justify-center rounded-2xl border border-border bg-card p-12 text-sm text-muted-foreground gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>جاري تجهيز اختبار لغة الشارع بـ {langInfo.name}...</span>
            </div>
          ) : (
            <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-5 space-y-5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  سؤال {quizIdx + 1} من {quizDeck.length}
                </span>
                <span className="font-semibold text-foreground">
                  النتيجة: {score} / {answeredCount}
                </span>
              </div>

              <div className="space-y-2 text-center py-2">
                <p className="text-xs font-medium text-muted-foreground">
                  اختر التعبير المطابق لهذا المعنى بـ {langInfo.name}
                </p>
                <h2 className="text-lg font-bold text-foreground">{currentQuestion.meaningAr}</h2>
                <p className="text-xs text-muted-foreground italic">{currentQuestion.exampleAr}</p>
              </div>

              <div className="space-y-2.5">
                {currentQuestion.options.map((opt) => {
                  const isSelected = selectedId === opt.id;
                  const isRight = opt.id === currentQuestion.correctId;
                  const showResult = selectedId !== null;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={showResult}
                      onClick={() => handleAnswerQuiz(opt)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl border p-3.5 text-start transition",
                        !showResult && "border-border bg-background hover:border-primary/40 hover:bg-muted/30",
                        showResult && isRight && "border-emerald-500/60 bg-emerald-500/10",
                        showResult && isSelected && !isRight && "border-rose-500/60 bg-rose-500/10",
                        showResult && !isRight && !isSelected && "opacity-60",
                      )}
                    >
                      <div>
                        <p className="text-sm font-bold text-foreground" dir={dir}>
                          {opt.phrase}
                        </p>
                        {opt.pronAr && (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">{opt.pronAr}</p>
                        )}
                        {showResult && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            حرفياً: {opt.literalAr}
                          </p>
                        )}
                      </div>
                      {showResult && isRight && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                      )}
                      {showResult && isSelected && !isRight && (
                        <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedId !== null && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-muted/50 p-3.5">
                  <button
                    type="button"
                    onClick={() => speak(currentQuestion.example, lang, 0.9)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>استمع للمثال</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNextQuiz}
                    className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition hover:opacity-90"
                  >
                    {quizIdx + 1 >= quizDeck.length ? "جولة جديدة" : "التالي"}
                  </button>
                </div>
              )}
            </div>
          )
        ) : (
          <>
            {/* Search & Categories */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="ابحث عن تعبير شارع، مثل، أو معنى بالعربية أو الإنجليزية..."
                  className="w-full rounded-xl border border-border bg-card py-2.5 pr-10 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      setSearchQuery("");
                      setPage(0);
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label="مسح البحث"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {(data?.categories ?? []).map((c) => {
                  const count = counts[c.id] ?? 0;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setCategory(c.id);
                        setPage(0);
                      }}
                      className={cn(
                        "shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-medium transition",
                        category === c.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted/60 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {c.labelAr} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {idiomsQ.isFetching && items.length === 0 ? (
              <div className="flex items-center justify-center rounded-2xl border border-border bg-card p-12 text-sm text-muted-foreground gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>جاري تجهيز التعابير لـ {langInfo.name}...</span>
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
                <p className="text-sm font-medium text-muted-foreground">
                  لا توجد تعابير مطابقة لبحثك حالياً.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCategory("all");
                    setSearchInput("");
                    setSearchQuery("");
                    setPage(0);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-muted px-3.5 py-2 text-xs font-semibold text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>عرض الكل</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {idiomsQ.isFetching && (
                  <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>تحديث القائمة...</span>
                  </div>
                )}

                {items.map((item) => {
                  const isFav = favs.includes(item.id);
                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <h2 className="text-lg font-bold text-foreground" dir={dir}>
                              {item.phrase}
                            </h2>
                            <span className="text-xs text-muted-foreground">· {item.register}</span>
                          </div>
                          {item.pronAr && (
                            <p className="mt-0.5 text-xs text-muted-foreground">{item.pronAr}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => speak(item.phrase, lang, 0.88, item.id)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition hover:bg-primary/20"
                            aria-label="نطق التعبير"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleFav(item)}
                            className={cn(
                              "flex h-9 w-9 items-center justify-center rounded-xl border transition",
                              isFav
                                ? "border-amber-500/40 bg-amber-500/10 text-amber-500"
                                : "border-border bg-background text-muted-foreground hover:text-foreground",
                            )}
                            aria-label="حفظ التعبير"
                          >
                            <Bookmark className={cn("h-4 w-4", isFav && "fill-current")} />
                          </button>
                        </div>
                      </div>

                      {/* Literal vs Real Contrast */}
                      <div className="grid gap-2 rounded-xl bg-muted/40 p-3 sm:grid-cols-2">
                        <div>
                          <span className="text-[11px] font-medium text-muted-foreground">
                            المعنى الحرفي المضلّل
                          </span>
                          <p className="mt-0.5 text-xs font-medium text-muted-foreground">
                            {item.literalAr}
                          </p>
                        </div>
                        <div>
                          <span className="text-[11px] font-semibold text-primary">
                            المعنى الحقيقي المستخدم يومياً
                          </span>
                          <p className="mt-0.5 text-sm font-bold text-foreground">
                            {item.meaningAr}
                          </p>
                        </div>
                      </div>

                      {/* Spoken Real-life Example */}
                      <div className="flex items-start justify-between gap-3 border-t border-border/60 pt-3">
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-medium text-foreground" dir={dir}>
                            {item.example}
                          </p>
                          {item.examplePron && (
                            <p className="text-[11px] text-muted-foreground">{item.examplePron}</p>
                          )}
                          <p className="text-xs text-muted-foreground">{item.exampleAr}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => speak(item.example, lang, 0.9, `${item.id}-ex`)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>مثال</span>
                        </button>
                      </div>
                    </article>
                  );
                })}

                {/* Clean Pagination */}
                {data && data.totalPages > 1 && (
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      disabled={page <= 0}
                      onClick={() => {
                        setPage((p) => Math.max(0, p - 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                      <span>السابق</span>
                    </button>
                    <span className="text-xs font-medium text-muted-foreground">
                      صفحة {data.page + 1} من {data.totalPages} ({data.total} تعبيراً)
                    </span>
                    <button
                      type="button"
                      disabled={page + 1 >= data.totalPages}
                      onClick={() => {
                        setPage((p) => Math.min(data.totalPages - 1, p + 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted disabled:opacity-40"
                    >
                      <span>التالي</span>
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
