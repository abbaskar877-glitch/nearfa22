import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Film,
  Globe2,
  Headphones,
  Layers,
  LoaderCircle,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import { RealCartoonThumbnail } from "../components/RealCartoonVideoPlayer";
import { Button } from "../components/ui/button";
import {
  CARTOON_LEVEL_CODES,
  CARTOONS_STAGE_SIZE,
  loadCartoonResume,
  saveCartoonResume,
} from "../lib/cartoons";
import { getLangInfo, getLocalizedLangName, scopedStorageKey, usePrefs } from "../lib/prefs";
import { realCartoonLanguagesQuery, realCartoonsListQuery } from "../lib/queries";
import { cn } from "../lib/utils";

const LEVEL_TABS = [
  { id: -1, label: "الكل" },
  { id: 0, label: "A1" },
  { id: 1, label: "A2" },
  { id: 2, label: "B1" },
  { id: 3, label: "B2" },
] as const;

function isEpisodeCompleted(episodeId: string, partCount: number, lang = "en"): boolean {
  try {
    const raw = localStorage.getItem(
      scopedStorageKey(`lugha-real-cartoon-v2-${episodeId}`, lang),
    );
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { completed?: number[] };
    return Array.isArray(parsed.completed) && parsed.completed.length >= Math.max(1, partCount);
  } catch {
    return false;
  }
}

export function CartoonsPage() {
  const [prefs, updatePrefs] = usePrefs();
  const lang = prefs.active;
  return (
    <CartoonsPageInner
      key={`${lang}-${prefs.uiLang || "ar"}`}
      lang={lang}
      uiLang={prefs.uiLang || "ar"}
      isTablet={prefs.deviceMode === "tablet"}
      onSwitchLang={(code) => updatePrefs({ active: code })}
    />
  );
}

function CartoonsPageInner({
  lang,
  uiLang,
  isTablet,
  onSwitchLang,
}: {
  lang: string;
  uiLang: string;
  isTablet: boolean;
  onSwitchLang: (code: string) => void;
}) {
  const langInfo = getLangInfo(lang);
  const localizedLangName = getLocalizedLangName(lang, uiLang);
  const initialResume = useMemo(() => loadCartoonResume(lang), [lang]);
  const [seriesFilter, setSeriesFilter] = useState<string>("all");
  const [level, setLevel] = useState<number>(initialResume.level);
  const [stageIdx, setStageIdx] = useState<number>(
    initialResume.stageByLevel[String(initialResume.level)] ?? 0,
  );
  const [search, setSearch] = useState("");
  const [showLangDrawer, setShowLangDrawer] = useState(false);
  const deferredSearch = useDeferredValue(search.trim());
  const isSearching = deferredSearch.length > 0;
  const effectivePage = isSearching ? 0 : stageIdx;

  const languagesQuery = useQuery(realCartoonLanguagesQuery());
  const availableLanguages = languagesQuery.data?.languages ?? [];

  const query = useQuery({
    ...realCartoonsListQuery(
      seriesFilter,
      level,
      deferredSearch,
      effectivePage,
      CARTOONS_STAGE_SIZE,
      lang,
      uiLang,
    ),
    placeholderData: keepPreviousData,
  });

  const data = query.data;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalEpisodesForLang = data?.totalEpisodes ?? 0;
  const pageSize = data?.pageSize ?? CARTOONS_STAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const busy = query.isFetching || deferredSearch !== search.trim();
  const langHasNoCartoons = !query.isPending && !query.isError && data !== undefined && totalEpisodesForLang === 0;

  useEffect(() => {
    if (!isSearching && totalEpisodesForLang > 0) {
      saveCartoonResume({ level, stageIdx }, lang);
    }
  }, [isSearching, lang, level, stageIdx, totalEpisodesForLang]);

  useEffect(() => {
    if (!isSearching && data && stageIdx >= totalPages) {
      setStageIdx(Math.max(0, totalPages - 1));
    }
  }, [data, isSearching, stageIdx, totalPages]);

  const handleSelectLevel = (nextLevel: number) => {
    const saved = loadCartoonResume(lang);
    const restoredStage = saved.stageByLevel[String(nextLevel)] ?? 0;
    setLevel(nextLevel);
    setStageIdx(restoredStage);
  };

  const pageWindow = useMemo(() => {
    const count = Math.min(6, totalPages);
    let start = Math.max(0, stageIdx - Math.floor(count / 2));
    if (start + count > totalPages) {
      start = Math.max(0, totalPages - count);
    }
    return Array.from({ length: count }, (_, i) => start + i);
  }, [stageIdx, totalPages]);

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 pb-12 pt-4 sm:px-6">
      {/* Clean Single Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-xl">
            <Link to="/" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold sm:text-base">
              المقاطع الكرتونية · {langInfo.flag} {localizedLangName}
            </h1>
            {totalEpisodesForLang > 0 && (
              <p className="truncate text-[11px] text-muted-foreground">
                {totalEpisodesForLang.toLocaleString("en")} فيديو حقيقي · 3–5 دقائق · كل دقيقة مشهد
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {availableLanguages.length > 1 && (
            <button
              type="button"
              onClick={() => setShowLangDrawer((v) => !v)}
              aria-expanded={showLangDrawer}
              title="تبديل لغة الكرتون"
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition",
                showLangDrawer
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              <Globe2 className="size-3.5 shrink-0" />
              <span className="whitespace-nowrap">{availableLanguages.length} لغة</span>
            </button>
          )}

          {!langHasNoCartoons && (
            <label className="flex w-32 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 sm:w-52">
              <Search className="size-3.5 shrink-0 text-muted-foreground" />
              <input
                aria-label="بحث في المقاطع"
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
          )}
        </div>
      </header>

      {/* Expandable 35-Language Cartoon Switcher */}
      {showLangDrawer && availableLanguages.length > 0 && (
        <section className="surface mt-3 rounded-2xl p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-foreground">
              اختر لغة الكرتون ({availableLanguages.length} لغة متوفرة)
            </p>
            <button
              type="button"
              onClick={() => setShowLangDrawer(false)}
              className="text-[11px] text-muted-foreground hover:text-foreground"
            >
              إغلاق
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 md:grid-cols-5">
            {availableLanguages.map((entry) => {
              const info = getLangInfo(entry.lang);
              const name = getLocalizedLangName(entry.lang, uiLang);
              const isCurrent = entry.lang === lang;
              return (
                <button
                  key={entry.lang}
                  type="button"
                  onClick={() => {
                    onSwitchLang(entry.lang);
                    setShowLangDrawer(false);
                  }}
                  className={cn(
                    "flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-right text-xs transition",
                    isCurrent
                      ? "border-primary bg-primary/10 font-semibold text-primary"
                      : "border-border bg-card text-foreground hover:border-foreground/25",
                  )}
                >
                  <span className="truncate">
                    {info.flag} {name}
                  </span>
                  <span className="font-display shrink-0 text-[10px] tabular-nums text-muted-foreground">
                    {entry.videos.toLocaleString("en")}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {langHasNoCartoons ? (
        <section className="surface mt-6 rounded-2xl p-6 text-center sm:p-8">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl border border-border bg-muted text-foreground">
            <Film className="size-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-foreground sm:text-lg">
            لا توجد كرتونات مدبلجة متاحة حالياً باللغة {localizedLangName}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
            اختر أي لغة من اللغات المتوفرة أدناه لمشاهدة كرتونات عالمية مشهورة، أو تدرّب باللغة {localizedLangName} في قسم الاستماع.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <Button asChild size="sm" className="h-10 gap-2 rounded-xl px-4 text-xs font-semibold">
              <Link to="/listening">
                <Headphones className="size-4" />
                فتح قسم إستماع
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm" className="h-10 rounded-xl px-4 text-xs">
              <Link to="/">العودة للرئيسية</Link>
            </Button>
          </div>

          {availableLanguages.length > 0 && (
            <div className="mt-6 border-t border-border pt-5 text-right">
              <p className="mb-3 text-center text-xs font-semibold text-foreground">
                لغات تتوفر بها مقاطع كرتونية حقيقية ({availableLanguages.length} لغة)
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {availableLanguages.slice(0, 16).map((entry) => {
                  const info = getLangInfo(entry.lang);
                  const name = getLocalizedLangName(entry.lang, uiLang);
                  return (
                    <button
                      key={entry.lang}
                      type="button"
                      onClick={() => onSwitchLang(entry.lang)}
                      className="flex items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs transition hover:border-foreground/30"
                    >
                      <span className="truncate font-medium">
                        {info.flag} {name}
                      </span>
                      <span className="font-display shrink-0 text-[10px] tabular-nums text-muted-foreground">
                        {entry.videos.toLocaleString("en")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Level & Series Filter Strip */}
          <nav
            aria-label="مستويات المقاطع"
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

            {data?.series &&
              data.series.length > 0 &&
              data.series.map((s) => {
                const active = seriesFilter === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSeriesFilter(active ? "all" : s.id);
                      setStageIdx(0);
                    }}
                    className={cn(
                      "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition whitespace-nowrap",
                      active
                        ? "bg-foreground text-background font-semibold"
                        : "border border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span>{s.nameAr}</span>
                    {s.episodeCount > 0 && (
                      <span className="font-display text-[10px] opacity-70 tabular-nums">
                        {s.episodeCount}
                      </span>
                    )}
                  </button>
                );
              })}
          </nav>

          {/* Clean Episodes Grid */}
          {query.isError ? (
            <div role="alert" className="py-12 text-center text-xs">
              تعذر تحميل المقاطع.{" "}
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
                const completed = isEpisodeCompleted(ep.id, ep.partCount, lang);
                return (
                  <li key={ep.id}>
                    <Link
                      to={`/real-cartoon/${ep.id}`}
                      onClick={() => {
                        if (!isSearching) {
                          saveCartoonResume(
                            {
                              level,
                              stageIdx,
                              lastEpisodeId: ep.id,
                              lastEpisodeIndex: ep.index,
                            },
                            lang,
                          );
                        }
                      }}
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
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
                          <span className="truncate">{ep.seriesAr}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex shrink-0 items-center gap-0.5">
                            <Layers className="size-3 opacity-75" />
                            {ep.partCount} مشاهد
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0 font-display">{CARTOON_LEVEL_CODES[ep.level]}</span>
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
              <Film className="mx-auto size-6 text-muted-foreground" />
              <p className="mt-2 text-xs font-semibold">لا توجد حلقات مطابقة</p>
            </div>
          )}

          {/* Quiet Pagination Strip */}
          {!isSearching && totalPages > 1 && (
            <nav
              aria-label="صفحات المقاطع"
              className="mt-6 flex items-center justify-center gap-1.5 overflow-x-auto py-1"
            >
              <button
                type="button"
                disabled={stageIdx === 0}
                onClick={() => setStageIdx((p) => Math.max(0, p - 1))}
                aria-label="الصفحة السابقة"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition hover:text-foreground disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
              </button>

              {pageWindow.map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setStageIdx(idx)}
                  className={cn(
                    "font-display inline-flex h-10 min-w-10 shrink-0 items-center justify-center rounded-xl px-2.5 text-xs tabular-nums transition",
                    idx === stageIdx
                      ? "bg-primary text-primary-foreground font-semibold"
                      : "border border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {(idx + 1).toLocaleString("en")}
                </button>
              ))}

              <button
                type="button"
                disabled={stageIdx >= totalPages - 1}
                onClick={() => setStageIdx((p) => Math.min(totalPages - 1, p + 1))}
                aria-label="الصفحة التالية"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition hover:text-foreground disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
              </button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}
