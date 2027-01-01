import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Layers,
  LoaderCircle,
  Lock,
  MessageSquareQuote,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import { RealCartoonThumbnail } from "../components/RealCartoonVideoPlayer";
import { Button } from "../components/ui/button";
import {
  ANIMATION_PAGE_SIZE,
  animationListQuery,
  loadAnimationResume,
  saveAnimationResume,
} from "../lib/animation";
import { useAuth } from "../lib/auth";
import { CARTOON_LEVEL_CODES } from "../lib/cartoons";
import { useDevUserPreview } from "../lib/communityStories";
import { usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

const LEVEL_TABS = [
  { id: -1, label: "الكل" },
  { id: 0, label: "A1" },
  { id: 1, label: "A2" },
  { id: 2, label: "B1" },
  { id: 3, label: "B2" },
] as const;

function isAnimationCompleted(episodeId: string, partCount: number): boolean {
  try {
    const raw = localStorage.getItem(`lugha-dev-anim-done-${episodeId}`);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { completed?: number[] };
    return Array.isArray(parsed.completed) && parsed.completed.length >= Math.max(1, partCount);
  } catch {
    return false;
  }
}

export function AnimationPage() {
  const { user, ready } = useAuth();
  const loading = !ready;
  const { isDev } = useDevUserPreview(user);
  const [prefs] = usePrefs();
  const uiLang = prefs.uiLang || "ar";

  const initialResume = useMemo(() => loadAnimationResume(), []);
  const [seriesFilter, setSeriesFilter] = useState<string>(initialResume.series);
  const [level, setLevel] = useState<number>(initialResume.level);
  const [page, setPage] = useState<number>(initialResume.page);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const isSearching = deferredSearch.length > 0;
  const effectivePage = isSearching ? 0 : page;

  const query = useQuery({
    ...animationListQuery({
      series: seriesFilter,
      level,
      search: deferredSearch,
      page: effectivePage,
      pageSize: ANIMATION_PAGE_SIZE,
      uiLang,
      enabled: !loading && isDev,
    }),
    placeholderData: keepPreviousData,
  });

  const data = query.data;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalEpisodes = data?.totalEpisodes ?? 0;
  const totalClips = data?.totalClips ?? 0;
  const totalLines = data?.totalLines ?? 0;
  const seriesList = data?.series ?? [];
  const levelCounts = data?.levelCounts;
  const pageSize = data?.pageSize ?? ANIMATION_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const busy = query.isFetching || deferredSearch !== search.trim();

  useEffect(() => {
    if (!isSearching && totalEpisodes > 0) {
      saveAnimationResume({ series: seriesFilter, level, page });
    }
  }, [isSearching, level, page, seriesFilter, totalEpisodes]);

  useEffect(() => {
    if (!isSearching && data && page >= totalPages) {
      setPage(Math.max(0, totalPages - 1));
    }
  }, [data, isSearching, page, totalPages]);

  const pageWindow = useMemo(() => {
    const count = Math.min(6, totalPages);
    let start = Math.max(0, page - Math.floor(count / 2));
    if (start + count > totalPages) start = Math.max(0, totalPages - count);
    return Array.from({ length: count }, (_, i) => start + i);
  }, [page, totalPages]);

  if (loading) {
    return (
      <main className="mx-auto min-h-screen max-w-4xl px-4 pb-12 pt-16 text-center">
        <LoaderCircle className="mx-auto size-7 animate-spin text-primary" />
      </main>
    );
  }

  if (!isDev) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <div className="grid size-14 place-items-center rounded-2xl border border-border bg-muted text-muted-foreground">
          <Lock className="size-6" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-foreground">قسم خاص بالمطوّر فقط</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          هذا القسم غير متاح للحسابات العامة حالياً.
        </p>
        <Button asChild size="sm" className="mt-5 h-10 rounded-xl px-5">
          <Link to="/">العودة للرئيسية</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 pb-14 pt-4 sm:px-6">
      {/* Header */}
      <header className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-xl">
            <Link to="/" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-1.5 text-base font-bold leading-snug">
              <Clapperboard className="size-4.5 shrink-0 text-primary" />
              <span className="truncate">تعلم عن طريق الانميشن</span>
            </h1>
            {totalEpisodes > 0 && (
              <p className="truncate text-[11px] text-muted-foreground">
                {totalEpisodes.toLocaleString("en")} فيلم/حلقة · {totalClips.toLocaleString("en")} مشهد ·{" "}
                {totalLines.toLocaleString("en")} جملة حوارية حقيقية
              </p>
            )}
          </div>
        </div>

        <div className="relative w-full shrink-0 sm:w-56">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            aria-label="بحث في الأنميشن"
            placeholder="بحث…"
            value={search}
            maxLength={120}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-xl border border-border bg-card pe-9 ps-9 text-xs outline-none placeholder:text-muted-foreground focus:border-primary/50"
          />
          {busy && (
            <LoaderCircle
              aria-label="جارِ التحميل"
              className="pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2 animate-spin text-muted-foreground"
            />
          )}
        </div>
      </header>

      {/* Series Filter Strip */}
      {seriesList.length > 0 && (
        <nav
          aria-label="سلاسل الأنميشن"
          className="no-scrollbar mt-4 flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          <button
            type="button"
            onClick={() => {
              setSeriesFilter("all");
              setPage(0);
            }}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition whitespace-nowrap",
              seriesFilter === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:border-foreground/25",
            )}
          >
            <span>الكل</span>
            <span className="font-display text-[10px] tabular-nums opacity-80">
              {totalEpisodes}
            </span>
          </button>
          {seriesList.map((s) => {
            const active = seriesFilter === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSeriesFilter(s.id);
                  setPage(0);
                }}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition whitespace-nowrap",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:border-foreground/25",
                )}
              >
                <span>{s.nameAr}</span>
                <span className="font-display text-[10px] tabular-nums opacity-75">
                  {s.episodeCount}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {/* CEFR Level Filter Tabs */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {LEVEL_TABS.map((tab) => {
          const active = level === tab.id;
          const count =
            tab.id === -1
              ? levelCounts
                ? levelCounts.reduce((a, b) => a + b, 0)
                : total
              : levelCounts?.[tab.id] ?? 0;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setLevel(tab.id);
                setPage(0);
              }}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              <span>{tab.label}</span>
              {count > 0 && (
                <span className="font-display text-[10px] tabular-nums opacity-75">{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {query.isPending ? (
        <div className="py-20 text-center">
          <LoaderCircle className="mx-auto size-8 animate-spin text-primary" />
          <p className="mt-3 text-xs text-muted-foreground">جارٍ تحميل مكتبة الأنميشن…</p>
        </div>
      ) : query.isError ? (
        <div className="surface mt-6 rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-foreground">تعذّر تحميل مقاطع الأنميشن</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {(() => {
              const raw = query.error instanceof Error ? query.error.message : "";
              if (raw === "NO_AUTH" || raw.startsWith("TOKEN_ERR") || raw.startsWith("HTTP_401") || raw.startsWith("HTTP_403")) {
                return "انتهت صلاحية الجلسة أو الحساب غير مصرح له. جرّب إعادة المحاولة أو تحديث الصفحة.";
              }
              if (raw.startsWith("HTTP_404") || raw === "NON_JSON") {
                return "الخدمة غير متاحة على هذه النسخة بعد. افتح نسخة التطوير أو أعد نشر التطبيق.";
              }
              if (raw.startsWith("HTTP_5")) {
                return "حدث خطأ مؤقت في الخادم أثناء جلب المقاطع. حاول مجدداً بعد قليل.";
              }
              return "تحقق من الاتصال بالإنترنت وحاول مجدداً.";
            })()}
          </p>
          {query.error instanceof Error && query.error.message && (
            <p dir="ltr" className="mt-2 font-mono text-[10.5px] text-muted-foreground/80">
              {query.error.message.slice(0, 120)}
            </p>
          )}
          <Button size="sm" className="mt-4 h-9 rounded-xl" onClick={() => void query.refetch()}>
            إعادة المحاولة
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="surface mt-6 rounded-2xl p-10 text-center">
          <Clapperboard className="mx-auto size-9 text-muted-foreground/60" />
          <h2 className="mt-3 text-sm font-bold text-foreground">
            لا توجد مقاطع مطابقة حالياً
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            جرّب تغيير البحث أو المستوى أو اختيار سلسلة أخرى.
          </p>
        </div>
      ) : (
        <>
          <section className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((ep) => {
              const done = isAnimationCompleted(ep.id, ep.partCount);
              const levelCode = CARTOON_LEVEL_CODES[ep.level] ?? "A2";
              return (
                <Link
                  key={ep.id}
                  to={`/animation/${ep.id}`}
                  onClick={() => saveAnimationResume({ lastId: ep.id })}
                  className="surface group flex flex-col overflow-hidden rounded-2xl border border-border transition hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-muted">
                    <RealCartoonThumbnail
                      episode={ep}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute right-2 top-2 rounded-md bg-black/72 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                      {levelCode}
                    </span>
                    {done && (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-emerald-600/90 px-2 py-0.5 text-[10px] font-bold text-white">
                        <CheckCircle2 className="size-3" />
                        مكتمل
                      </span>
                    )}
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                      <Layers className="size-3" />
                      {ep.partCount} مشاهد
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-3">
                    <span className="text-[10.5px] font-semibold text-primary">
                      {ep.seriesAr}
                    </span>
                    <h2 dir="auto" className="mt-0.5 line-clamp-2 text-[13px] font-bold leading-snug text-foreground">
                      {ep.title}
                    </h2>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2.5 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MessageSquareQuote className="size-3.5 text-primary/80" />
                        {(ep.spokenLineCount ?? 0).toLocaleString("en")} جملة حقيقية
                      </span>
                      <span className="font-display tabular-nums">
                        {Math.max(1, Math.round((ep.totalClipDurationSec || 60) / 60))} د
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </section>

          {/* Pagination */}
          {!isSearching && totalPages > 1 && (
            <nav
              aria-label="صفحات الأنميشن"
              className="mt-6 flex items-center justify-center gap-1.5"
            >
              <Button
                variant="secondary"
                size="icon"
                disabled={page <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                aria-label="الصفحة السابقة"
                className="size-9 rounded-xl"
              >
                <ChevronRight className="size-4" />
              </Button>
              {pageWindow.map((pIdx) => (
                <button
                  key={pIdx}
                  type="button"
                  onClick={() => setPage(pIdx)}
                  className={cn(
                    "font-display size-9 rounded-xl border text-xs font-bold tabular-nums transition",
                    pIdx === page
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-foreground/30",
                  )}
                >
                  {pIdx + 1}
                </button>
              ))}
              <Button
                variant="secondary"
                size="icon"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                aria-label="الصفحة التالية"
                className="size-9 rounded-xl"
              >
                <ChevronLeft className="size-4" />
              </Button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}
