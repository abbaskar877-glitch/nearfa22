import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Copy,
  Hash,
  Loader2,
  Maximize2,
  Search,
  Volume2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import {
  getLangInfo,
  getLocalizedLangName,
  speak,
  stopAllSpeech,
  usePrefs,
} from "../lib/prefs";
import { addOrUpdateReviewItem } from "../lib/reviewStore";
import { cn } from "../lib/utils";

interface DailyPhraseCategoryMeta {
  id: string;
  labelAr: string;
}

interface DailyPhraseItem {
  id: string;
  cat: string;
  text: string;
  ar: string;
  pron: string;
  urgent?: boolean;
}

interface DailyQuickNumber {
  num: string;
  text: string;
  ar: string;
}

interface DailyPhrasesPayload {
  lang: string;
  categories: DailyPhraseCategoryMeta[];
  numbers: DailyQuickNumber[];
  counts: Record<string, number>;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  items: DailyPhraseItem[];
}

const FAVS_KEY = "nearfa-survival-favs-v1";
const PAGE_SIZE = 36;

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

async function fetchDailyPhrases(params: {
  lang: string;
  cat: string;
  search: string;
  page: number;
  favsParam: string;
}): Promise<DailyPhrasesPayload> {
  const qs = new URLSearchParams({
    lang: params.lang,
    cat: params.cat,
    search: params.search,
    page: String(params.page),
    pageSize: String(PAGE_SIZE),
  });
  if (params.cat === "favorites") qs.set("favs", params.favsParam);
  const res = await fetch(`/api/daily-phrases?${qs.toString()}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as DailyPhrasesPayload;
}

export function SurvivalPhrasebookPage() {
  const [prefs] = usePrefs();
  const activeLang = prefs.active || "en";
  const activeLangInfo = getLangInfo(activeLang);
  const activeLangName = getLocalizedLangName(activeLang, prefs.uiLang);

  const [cat, setCat] = useState<string>("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [favs, setFavs] = useState<string[]>(() => loadFavs());
  const [fullScreenPhrase, setFullScreenPhrase] = useState<DailyPhraseItem | null>(null);
  const [showNumbers, setShowNumbers] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(0);
    }, 240);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setPage(0);
  }, [activeLang]);

  useEffect(() => {
    return () => stopAllSpeech();
  }, []);

  const favsParam = cat === "favorites" ? favs.join(",") : "";

  const query = useQuery({
    queryKey: ["daily-phrases", activeLang, cat, searchQuery, page, favsParam],
    queryFn: () =>
      fetchDailyPhrases({
        lang: activeLang,
        cat,
        search: searchQuery,
        page,
        favsParam,
      }),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
    placeholderData: keepPreviousData,
  });

  const categories = query.data?.categories ?? [];
  const items = query.data?.items ?? [];
  const numbers = query.data?.numbers ?? [];
  const totalAll = query.data?.counts?.all ?? 1000;
  const totalFiltered = query.data?.total ?? 0;
  const totalPages = query.data?.totalPages ?? 1;

  const categoryCounts = useMemo(() => {
    const base = { ...(query.data?.counts ?? {}) };
    base.favorites = favs.length;
    return base;
  }, [query.data?.counts, favs.length]);

  const toggleFav = (id: string) => {
    setFavs((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavs(next);
      return next;
    });
  };

  const saveToReview = (item: DailyPhraseItem) => {
    addOrUpdateReviewItem(
      {
        kind: "sentence",
        target: item.text,
        meaningAr: item.ar,
        pron: item.pron || undefined,
        lang: activeLang,
        sourceType: "sentence",
        sourceLabelAr: "جمل مهمة يومية",
        sourceUrl: "/survival",
      },
      { asManual: true, bumpDueNow: true },
    );
    toast.success("تم الحفظ في المراجعة");
  };

  const baseLang = activeLang.trim().toLowerCase().split("-")[0] || "en";
  const isTargetRtl = baseLang === "ar" || baseLang === "fa" || baseLang === "ur" || baseLang === "ps";

  return (
    <div dir="rtl" className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/" onClick={() => stopAllSpeech()} aria-label="رجوع">
              <ChevronRight />
            </Link>
          </Button>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-extrabold tracking-tight text-foreground">
              جمل مهمة يومية
            </h1>
            <p className="truncate text-[11px] font-medium text-muted-foreground tabular-nums">
              {totalAll.toLocaleString("en-US")} جملة · {activeLangName}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowNumbers((o) => !o)}
            aria-pressed={showNumbers}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition whitespace-nowrap",
              showNumbers
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-muted/60",
            )}
          >
            <Hash className="size-3.5" />
            <span>الأرقام</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-4">
        {/* Optional Compact Quick Numbers Strip */}
        {showNumbers && numbers.length > 0 && (
          <section className="surface rounded-2xl p-3.5">
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {numbers.map((n) => (
                <button
                  key={n.num}
                  type="button"
                  onClick={() => speak(n.text, activeLang, 0.85)}
                  className="rounded-xl border border-border/80 bg-background p-2 text-center transition hover:border-primary active:scale-95"
                >
                  <p className="text-base font-black text-primary tabular-nums">{n.num}</p>
                  <p dir={isTargetRtl ? "rtl" : "ltr"} className="mt-0.5 truncate text-[11px] font-bold text-foreground">
                    {n.text}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Search + Categories */}
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="ابحث ضمن 1,000 جملة يومية..."
              className="h-10 w-full rounded-xl border border-border bg-card pr-10 pl-9 text-sm text-foreground outline-none focus:border-primary"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setSearchQuery("");
                  setPage(0);
                }}
                className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="مسح"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => {
                setCat("all");
                setPage(0);
              }}
              className={cn(
                "h-8 shrink-0 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums",
                cat === "all"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              الكل ({categoryCounts.all ?? totalAll})
            </button>
            <button
              type="button"
              onClick={() => {
                setCat("favorites");
                setPage(0);
              }}
              className={cn(
                "h-8 shrink-0 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums",
                cat === "favorites"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              المفضلة ({categoryCounts.favorites ?? 0})
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCat(c.id);
                  setPage(0);
                }}
                className={cn(
                  "h-8 shrink-0 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums",
                  cat === c.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {c.labelAr} ({categoryCounts[c.id] ?? 0})
              </button>
            ))}
          </div>
        </div>

        {/* Loading / Error / Empty States */}
        {query.isFetching && items.length === 0 ? (
          <div className="surface flex flex-col items-center justify-center gap-2.5 rounded-2xl py-14 text-center">
            <Loader2 className="size-6 animate-spin text-primary" />
            <p className="text-xs font-semibold text-muted-foreground">
              جاري تجهيز الجمل بـ {activeLangName}...
            </p>
          </div>
        ) : query.isError ? (
          <div className="surface rounded-2xl p-6 text-center">
            <p className="text-sm font-bold text-foreground">تعذّر تحميل الجمل حالياً.</p>
            <Button onClick={() => query.refetch()} size="sm" className="mt-3 rounded-xl">
              إعادة المحاولة
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="surface rounded-2xl p-8 text-center">
            <p className="text-sm font-semibold text-muted-foreground">
              {cat === "favorites" ? "لا توجد جمل محفوظة في المفضلة بعد." : "لا توجد نتائج مطابقة."}
            </p>
          </div>
        ) : (
          <>
            {query.isFetching && (
              <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                <span>تحديث...</span>
              </div>
            )}

            {/* Phrases List */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {items.map((p) => {
                const isFav = favs.includes(p.id);
                return (
                  <article
                    key={p.id}
                    className="surface flex flex-col justify-between rounded-2xl p-3.5 transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-foreground">{p.ar}</p>
                        <button
                          type="button"
                          onClick={() => toggleFav(p.id)}
                          aria-label="المفضلة"
                          className={cn(
                            "inline-flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                            isFav
                              ? "bg-amber-500/15 text-amber-500"
                              : "bg-muted text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <Bookmark className={cn("size-3.5", isFav && "fill-current")} />
                        </button>
                      </div>

                      <p
                        dir={isTargetRtl ? "rtl" : "ltr"}
                        className={cn(
                          "mt-2 text-sm font-extrabold leading-snug text-primary",
                          isTargetRtl ? "text-right" : "text-left",
                        )}
                      >
                        {p.text}
                      </p>
                      {p.pron && (
                        <p className="mt-1 text-[11px] text-muted-foreground">{p.pron}</p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center gap-1.5 border-t border-border/50 pt-2.5">
                      <Button
                        size="sm"
                        onClick={() => speak(p.text, activeLang, 0.9)}
                        className="h-8 gap-1 rounded-lg px-2.5 text-xs font-bold whitespace-nowrap"
                      >
                        <Volume2 className="size-3.5" />
                        نطق
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => speak(p.text, activeLang, 0.68)}
                        className="h-8 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap"
                      >
                        بطيء
                      </Button>
                      <div className="flex-1" />
                      <button
                        type="button"
                        onClick={() => setFullScreenPhrase(p)}
                        aria-label="تكبير"
                        title="تكبير"
                        className="grid size-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground"
                      >
                        <Maximize2 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => saveToReview(p)}
                        aria-label="حفظ للمراجعة"
                        title="حفظ للمراجعة"
                        className="grid size-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:text-primary"
                      >
                        <BookmarkPlus className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(p.text);
                          toast.success("تم النسخ");
                        }}
                        aria-label="نسخ"
                        title="نسخ"
                        className="grid size-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground"
                      >
                        <Copy className="size-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={page <= 0}
                  onClick={() => {
                    setPage((p) => Math.max(0, p - 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted disabled:opacity-40 whitespace-nowrap"
                >
                  <ChevronRight className="size-4" />
                  <span>السابق</span>
                </button>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  صفحة {page + 1} من {totalPages} · {totalFiltered.toLocaleString("en-US")} جملة
                </span>
                <button
                  type="button"
                  disabled={page + 1 >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages - 1, p + 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted disabled:opacity-40 whitespace-nowrap"
                >
                  <span>التالي</span>
                  <ChevronLeft className="size-4" />
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Clean Full-Screen Phrase View */}
      {fullScreenPhrase && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-slate-950 p-6 text-white"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">
              {activeLangName} ({activeLangInfo.native})
            </span>
            <button
              type="button"
              onClick={() => {
                stopAllSpeech();
                setFullScreenPhrase(null);
              }}
              className="grid size-11 place-items-center rounded-xl bg-white/10 text-white hover:bg-white/20"
              aria-label="إغلاق"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="mx-auto max-w-2xl text-center">
            <p
              dir={isTargetRtl ? "rtl" : "ltr"}
              className="text-3xl leading-snug font-black tracking-tight text-white sm:text-5xl"
            >
              {fullScreenPhrase.text}
            </p>
            <p className="mt-5 text-lg font-bold text-amber-300 sm:text-2xl">
              {fullScreenPhrase.ar}
            </p>
            {fullScreenPhrase.pron && (
              <p className="mt-2 text-sm text-slate-300">{fullScreenPhrase.pron}</p>
            )}
          </div>

          <div className="mx-auto flex w-full max-w-sm gap-3">
            <Button
              size="lg"
              onClick={() => speak(fullScreenPhrase.text, activeLang, 0.88)}
              className="min-h-12 flex-1 gap-2 rounded-xl text-sm font-bold"
            >
              <Volume2 className="size-4" />
              نطق
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => speak(fullScreenPhrase.text, activeLang, 0.65)}
              className="min-h-12 rounded-xl px-5 text-sm font-bold"
            >
              بطيء
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
