import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Headphones,
  LayoutGrid,
  LoaderCircle,
  Search,
  List,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { AudioCover } from "../components/AudioCover";
import { Button } from "../components/ui/button";
import {
  formatPodcastTime,
  PODCAST_LEVEL_META,
  PODCAST_PAGE_SIZE,
  type PodcastEpisodeSummary,
} from "../lib/podcasts";
import { getLangInfo, getLocalizedLangName, scopedStorageKey, usePrefs } from "../lib/prefs";
import { podcastsListQuery } from "../lib/queries";
import { cn } from "../lib/utils";

type PodcastsViewMode = "grid3" | "list";
const VIEW_MODE_KEY = "lugha-podcasts-view-mode";

interface StoredPodcastProgress {
  completed?: boolean;
  lastLineIdx?: number;
  elapsedSec?: number;
}

function readPodcastProgress(episodeId: string, lang: string): StoredPodcastProgress {
  try {
    const raw = localStorage.getItem(
      scopedStorageKey(`lugha-podcast-v1-${episodeId}`, lang),
    );
    if (!raw) return {};
    return JSON.parse(raw) as StoredPodcastProgress;
  } catch {
    return {};
  }
}

export function PodcastsPage() {
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const uiLang = prefs.uiLang || "ar";
  return (
    <PodcastsPageInner
      key={`${lang}-${uiLang}`}
      lang={lang}
      uiLang={uiLang}
      isTablet={prefs.deviceMode === "tablet"}
    />
  );
}

function PodcastsPageInner({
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
  const [searchParams] = useSearchParams();
  const [level, setLevel] = useState<number>(() => {
    const raw = searchParams.get("level");
    if (raw === null) return -1;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 && n <= 5 ? n : -1;
  });
  const [pageIdx, setPageIdx] = useState<number>(0);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<PodcastsViewMode>(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_KEY);
      if (saved === "list") return "list";
      return "grid3";
    } catch {
      return "grid3";
    }
  });

  const deferredSearch = useDeferredValue(search.trim());
  const isSearching = deferredSearch.length > 0;
  const effectivePage = isSearching ? 0 : pageIdx;

  const query = useQuery({
    ...podcastsListQuery(level, deferredSearch, effectivePage, PODCAST_PAGE_SIZE, lang, uiLang),
    placeholderData: keepPreviousData,
  });

  const data = query.data;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalEpisodes = data?.totalEpisodes ?? 180;
  const levelCounts = data?.levelCounts ?? {};
  const pageSize = data?.pageSize ?? PODCAST_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const busy = query.isFetching || deferredSearch !== search.trim();

  useEffect(() => {
    if (!isSearching && data && pageIdx >= totalPages) {
      setPageIdx(Math.max(0, totalPages - 1));
    }
  }, [data, isSearching, pageIdx, totalPages]);

  const changeViewMode = (mode: PodcastsViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_MODE_KEY, mode);
    } catch {
      // ignore
    }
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
    <main className="mx-auto min-h-screen max-w-2xl px-5 pb-16 pt-5">
      {/* Header matching StoriesPage */}
      <header className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-tight">
              البودكاست الصوتي · {langInfo.flag} {localizedLangName}
            </h1>
            <p className="truncate text-[11px] text-muted-foreground tabular-nums">
              {totalEpisodes} حلقة صوتية · 30 لكل مستوى (A1–C2) · 10 دقائق للحلقة
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => changeViewMode(viewMode === "grid3" ? "list" : "grid3")}
          aria-label={viewMode === "grid3" ? "التبديل إلى عرض القائمة" : "التبديل إلى العرض الشبكي"}
          title={viewMode === "grid3" ? "عرض القائمة" : "عرض شبكي"}
          className="surface grid size-10 shrink-0 place-items-center rounded-xl text-foreground transition hover:bg-muted/60 active:scale-95"
        >
          {viewMode === "grid3" ? <List className="size-4" /> : <LayoutGrid className="size-4" />}
        </button>
      </header>

      {/* Search + Level Filter */}
      <div className="mt-3 flex items-center gap-2">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl bg-muted px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            aria-label="ابحث في حلقات البودكاست"
            placeholder="ابحث بالموضوع أو عنوان الحلقة…"
            value={search}
            maxLength={120}
            onChange={(e) => setSearch(e.target.value)}
            className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          {busy && (
            <LoaderCircle
              aria-label="جارِ التحميل"
              className="size-3.5 shrink-0 animate-spin text-muted-foreground"
            />
          )}
        </label>

        <select
          aria-label="مستوى البودكاست"
          value={level}
          onChange={(e) => {
            setLevel(Number(e.target.value));
            setPageIdx(0);
          }}
          className="h-11 shrink-0 rounded-xl border border-border bg-card px-2.5 text-xs font-semibold text-foreground outline-none"
        >
          <option value={-1}>كل المستويات ({totalEpisodes})</option>
          {PODCAST_LEVEL_META.map((meta) => (
            <option key={meta.level} value={meta.level}>
              {meta.code} · {meta.nameAr} ({levelCounts[meta.level] ?? 30})
            </option>
          ))}
        </select>
      </div>

      {/* Subtle Summary Row (No Static Pills) */}
      <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5 text-[11.5px] text-muted-foreground tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <Headphones className="size-3.5 text-primary" />
          <span>حوار صوتي بمذيعين مع النص والنطق والترجمة</span>
        </span>
        <span>
          {total} {total === 1 ? "حلقة" : "حلقات"}
          {totalPages > 1 && ` · صفحة ${effectivePage + 1}/${totalPages}`}
        </span>
      </div>

      {/* Episodes Grid or List */}
      {query.isPending && items.length === 0 ? (
        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="surface aspect-[3/4] animate-pulse rounded-xl" />
          ))}
        </div>
      ) : query.isError ? (
        <div role="alert" className="surface mt-6 rounded-2xl p-6 text-center text-sm">
          تعذر تحميل حلقات البودكاست.{" "}
          <Button variant="link" onClick={() => query.refetch()}>
            إعادة المحاولة
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="surface mt-6 rounded-2xl p-8 text-center text-xs text-muted-foreground">
          لا توجد حلقات مطابقة لبحثك. جرّب كلمة أخرى أو مستوى آخر.
        </div>
      ) : viewMode === "grid3" ? (
        <section aria-label="قائمة الحلقات الصوتية" className="mt-4">
          <div
            className={
              isTablet
                ? "grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5"
                : "grid grid-cols-3 gap-2.5 sm:gap-3"
            }
          >
            {items.map((ep) => (
              <EpisodeGridCard key={ep.id} episode={ep} lang={lang} />
            ))}
          </div>
        </section>
      ) : (
        <ul
          aria-label="قائمة الحلقات الصوتية"
          className={
            isTablet
              ? "mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
              : "mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card"
          }
        >
          {items.map((ep) => (
            <EpisodeListRow key={ep.id} episode={ep} lang={lang} isTablet={isTablet} />
          ))}
        </ul>
      )}

      {/* Pagination Controls */}
      {!isSearching && totalPages > 1 && (
        <nav
          aria-label="صفحات البودكاست"
          className="mt-6 flex flex-wrap items-center justify-center gap-1.5"
        >
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pageIdx <= 0}
            onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
            className="min-h-[40px] gap-1 whitespace-nowrap rounded-xl px-3 text-xs"
          >
            <ChevronRight className="size-3.5" />
            <span>السابق</span>
          </Button>

          {pageWindow.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPageIdx(p)}
              aria-current={p === pageIdx ? "page" : undefined}
              className={cn(
                "grid size-10 place-items-center rounded-xl font-display text-xs font-bold tabular-nums transition",
                p === pageIdx
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {p + 1}
            </button>
          ))}

          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pageIdx >= totalPages - 1}
            onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
            className="min-h-[40px] gap-1 whitespace-nowrap rounded-xl px-3 text-xs"
          >
            <span>التالي</span>
            <ChevronLeft className="size-3.5" />
          </Button>
        </nav>
      )}
    </main>
  );
}

function EpisodeGridCard({
  episode,
  lang,
}: {
  episode: PodcastEpisodeSummary;
  lang: string;
}) {
  const progress = readPodcastProgress(episode.id, lang);
  const isDone = Boolean(progress.completed);
  const hasResume = !isDone && (progress.elapsedSec ?? 0) > 8;
  const pct = isDone
    ? 100
    : Math.min(98, Math.round(((progress.elapsedSec ?? 0) / Math.max(1, episode.durationSec)) * 100));

  return (
    <Link
      to={`/podcasts/${episode.id}`}
      className="group relative block rounded-[8px] transition hover:-translate-y-0.5 active:scale-[0.98]"
    >
      <AudioCover
        id={episode.id}
        title={episode.title}
        arabicTitle={episode.arabicTitle}
        cefrCode={episode.cefrCode}
        episodeNumber={episode.episodeNumber}
        durationSec={episode.durationSec}
        variant="card"
        size="sm"
        className="w-full transition-transform duration-200 group-hover:scale-[1.015]"
      />
      {isDone ? (
        <span
          aria-label="مكتملة"
          className="absolute right-2 top-2 grid size-5 place-items-center rounded-full border border-[#F4EBD9]/70 bg-[#1F3A2E] text-[#F4EBD9] shadow-sm"
        >
          <Check className="size-3" strokeWidth={3} />
        </span>
      ) : hasResume ? (
        <span className="absolute inset-x-3.5 bottom-[5px] h-[3px] overflow-hidden rounded-full bg-black/45">
          <span
            className="block h-full rounded-full bg-[#F4EBD9]"
            style={{ width: `${pct}%` }}
          />
        </span>
      ) : null}
    </Link>
  );
}

function EpisodeListRow({
  episode,
  lang,
  isTablet,
}: {
  episode: PodcastEpisodeSummary;
  lang: string;
  isTablet: boolean;
}) {
  const progress = readPodcastProgress(episode.id, lang);
  const isDone = Boolean(progress.completed);
  const hasResume = !isDone && (progress.elapsedSec ?? 0) > 8;
  const pct = isDone
    ? 100
    : Math.min(98, Math.round(((progress.elapsedSec ?? 0) / Math.max(1, episode.durationSec)) * 100));

  return (
    <li className={isTablet ? "surface rounded-2xl p-3.5" : "px-3.5 py-3.5"}>
      <Button
        asChild
        variant="ghost"
        className="h-auto w-full justify-start gap-3.5 whitespace-normal p-0 text-start hover:bg-transparent"
      >
        <Link to={`/podcasts/${episode.id}`}>
          <AudioCover
            id={episode.id}
            title={episode.title}
            arabicTitle={episode.arabicTitle}
            cefrCode={episode.cefrCode}
            episodeNumber={episode.episodeNumber}
            durationSec={episode.durationSec}
            variant="compact"
            className="w-16"
          />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
              <span>
                {episode.cefrCode} · الحلقة {episode.episodeNumber}/30 · {formatPodcastTime(episode.durationSec)}
              </span>
              {isDone ? (
                <span className="font-semibold text-success">· مكتملة</span>
              ) : hasResume ? (
                <span className="font-display font-semibold text-primary">· تابِع {pct}%</span>
              ) : null}
            </span>
            <span
              dir="auto"
              className="mt-1 block break-words text-base font-bold text-foreground"
            >
              {episode.arabicTitle}
            </span>
            <span
              dir="auto"
              className="mt-0.5 block truncate text-xs font-normal text-muted-foreground"
            >
              {episode.title}
            </span>
            <span className="mt-1 block truncate text-[11px] text-muted-foreground/85">
              {episode.hosts.a.name} & {episode.hosts.b.name} · {episode.topicTagAr}
            </span>
          </span>
          <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      </Button>
    </li>
  );
}
