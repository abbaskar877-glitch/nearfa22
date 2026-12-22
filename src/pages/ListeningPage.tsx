import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Headphones,
  LoaderCircle,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import { RealCartoonThumbnail } from "../components/RealCartoonVideoPlayer";
import { Button } from "../components/ui/button";
import { CARTOON_LEVEL_CODES, CARTOONS_STAGE_SIZE } from "../lib/cartoons";
import { getLangInfo, getLocalizedLangName, scopedStorageKey, usePrefs } from "../lib/prefs";
import { listeningListQuery } from "../lib/queries";
import { cn } from "../lib/utils";

const LEVEL_TABS = [
  { id: -1, label: "الكل" },
  { id: 0, label: "A1" },
  { id: 1, label: "A2" },
  { id: 2, label: "B1" },
  { id: 3, label: "B2" },
] as const;

function isListeningEpisodeCompleted(episodeId: string, lang = "en"): boolean {
  try {
    const raw = localStorage.getItem(
      scopedStorageKey(`lugha-listening-v1-${episodeId}`, lang),
    );
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { completed?: boolean | number[] };
    if (typeof parsed.completed === "boolean") return parsed.completed;
    return Array.isArray(parsed.completed) && parsed.completed.length > 0;
  } catch {
    return false;
  }
}

export function ListeningPage() {
  const [prefs] = usePrefs();
  const lang = prefs.active;
  return (
    <ListeningPageInner
      key={`${lang}-${prefs.uiLang || "ar"}`}
      lang={lang}
      uiLang={prefs.uiLang || "ar"}
      isTablet={prefs.deviceMode === "tablet"}
    />
  );
}

function ListeningPageInner({
  lang,
  uiLang,
  isTablet,
}: {
  lang: string;
  uiLang: string;
  isTablet: boolean;
}) {
  const langInfo = getLangInfo(lang);
  const localizedLangName = getLocalizedLangName(lang, uiLang);
  const [level, setLevel] = useState<number>(-1);
  const [durationFilter, setDurationFilter] = useState<"all" | "long">("all");
  const [pageIdx, setPageIdx] = useState<number>(0);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const isSearching = deferredSearch.length > 0;
  const effectivePage = isSearching ? 0 : pageIdx;

  const query = useQuery({
    ...listeningListQuery(
      level,
      deferredSearch,
      effectivePage,
      CARTOONS_STAGE_SIZE,
      lang,
      uiLang,
      durationFilter,
    ),
    placeholderData: keepPreviousData,
  });

  const data = query.data;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageSize = data?.pageSize ?? CARTOONS_STAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const busy = query.isFetching || deferredSearch !== search.trim();

  useEffect(() => {
    if (!isSearching && data && pageIdx >= totalPages) {
      setPageIdx(Math.max(0, totalPages - 1));
    }
  }, [data, isSearching, pageIdx, totalPages]);

  const handleSelectLevel = (nextLevel: number) => {
    setLevel(nextLevel);
    setPageIdx(0);
  };

  const handleToggleFiveMin = () => {
    setDurationFilter((prev) => (prev === "long" ? "all" : "long"));
    setPageIdx(0);
  };

  const pageWindow = useMemo(() => {
    const count = Math.min(6, totalPages);
    let start = Math.max(0, pageIdx - Math.floor(count / 2));
    if (start + count > totalPages) {
      start = Math.max(0, totalPages - count);
    }
    return Array.from({ length: count }, (_, i) => start + i);
  }, [pageIdx, totalPages]);

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 pb-12 pt-4 sm:px-6">
      <header className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-xl">
            <Link to="/" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 className="truncate text-sm font-bold sm:text-base">
            إستماع · {langInfo.flag} {localizedLangName}
          </h1>
        </div>

        <label className="flex w-36 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 sm:w-60">
          <Search className="size-3.5 shrink-0 text-muted-foreground" />
          <input
            aria-label="بحث في مقاطع الاستماع"
            placeholder="بحث…"
            value={search}
            maxLength={120}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
          />
          {busy && (
            <LoaderCircle
              aria-label="جارِ التحميل"
              className="size-3.5 shrink-0 animate-spin text-muted-foreground"
            />
          )}
        </label>
      </header>

      <nav
        aria-label="مستويات الاستماع"
        className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5"
      >
        {LEVEL_TABS.map((tab) => {
          const active = level === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => handleSelectLevel(tab.id)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center rounded-xl px-3.5 text-xs font-medium transition whitespace-nowrap",
                active
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "bg-secondary/60 text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={durationFilter === "long"}
          onClick={handleToggleFiveMin}
          className={cn(
            "inline-flex h-9 shrink-0 items-center rounded-xl px-3.5 text-xs font-medium transition whitespace-nowrap tabular-nums",
            durationFilter === "long"
              ? "bg-primary text-primary-foreground font-semibold"
              : "bg-secondary/60 text-muted-foreground hover:text-foreground",
          )}
        >
          مقاطع 5 دقائق (10)
        </button>
      </nav>

      {query.isError ? (
        <div role="alert" className="py-12 text-center text-xs">
          تعذر تحميل مقاطع الاستماع.{" "}
          <Button variant="link" size="sm" onClick={() => query.refetch()}>
            إعادة المحاولة
          </Button>
        </div>
      ) : query.isPending && !data ? (
        <p className="py-12 text-center text-xs text-muted-foreground">جارِ التحميل…</p>
      ) : items.length > 0 ? (
        <ul
          className={cn(
            "mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2",
            isTablet && "md:grid-cols-3",
          )}
        >
          {items.map((ep) => {
            const completed = isListeningEpisodeCompleted(ep.id, lang);
            return (
              <li key={ep.id}>
                <Link
                  to={`/listening/${ep.id}`}
                  className="group surface flex items-center gap-3 rounded-2xl p-2.5 transition hover:border-foreground/25 active:scale-[0.99]"
                >
                  <RealCartoonThumbnail episode={ep} className="w-28 sm:w-32" />

                  <div className="min-w-0 flex-1">
                    <h2
                      dir="auto"
                      className="line-clamp-2 text-xs font-semibold leading-snug text-foreground sm:text-[13px]"
                    >
                      {ep.arabicTitle}
                    </h2>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span className="truncate">{ep.seriesAr}</span>
                      <span aria-hidden="true">·</span>
                      <span className="shrink-0 font-display">{CARTOON_LEVEL_CODES[ep.level]}</span>
                      {ep.totalClipDurationSec >= 240 && (
                        <span className="shrink-0 rounded-md bg-primary/12 px-1.5 py-0.5 text-[10px] font-semibold text-primary tabular-nums">
                          5 دقائق
                        </span>
                      )}
                      {completed && <CheckCircle2 className="size-3.5 shrink-0 text-success" />}
                    </div>
                  </div>

                  <ChevronLeft className="size-4 shrink-0 text-muted-foreground/70" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="py-12 text-center">
          <Headphones className="mx-auto size-6 text-muted-foreground" />
          <p className="mt-2 text-xs font-semibold">لا توجد مقاطع مطابقة</p>
        </div>
      )}

      {!isSearching && totalPages > 1 && (
        <nav
          aria-label="صفحات الاستماع"
          className="mt-6 flex items-center justify-center gap-1.5 overflow-x-auto py-1"
        >
          <button
            type="button"
            disabled={pageIdx === 0}
            onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
            aria-label="الصفحة السابقة"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition hover:text-foreground disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </button>

          {pageWindow.map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setPageIdx(idx)}
              className={cn(
                "font-display inline-flex h-10 min-w-10 shrink-0 items-center justify-center rounded-xl px-2.5 text-xs tabular-nums transition",
                idx === pageIdx
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {(idx + 1).toLocaleString("en")}
            </button>
          ))}

          <button
            type="button"
            disabled={pageIdx >= totalPages - 1}
            onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
            aria-label="الصفحة التالية"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition hover:text-foreground disabled:opacity-40"
          >
            <ChevronLeft className="size-4" />
          </button>
        </nav>
      )}
    </main>
  );
}
