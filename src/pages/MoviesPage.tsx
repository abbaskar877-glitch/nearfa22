import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Clock,
  Film,
  LoaderCircle,
  Play,
  Search,
  ShieldCheck,
  User,
  UserCheck,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import {
  getClipPosterUrl,
  moviesListQuery,
  useMoviesState,
  type MovieClipSummary,
  type MovieGender,
} from "../lib/movies";
import { usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

const LEVEL_FILTERS = [
  { id: "all", label: "الكل" },
  { id: "beginner", label: "مبتدئ (A1–A2)" },
  { id: "intermediate", label: "متوسط (B1)" },
  { id: "advanced", label: "متقدم (B2–C1)" },
];

export function MoviesPage() {
  const [prefs] = usePrefs();
  const { gender, setGender, progress } = useMoviesState();

  const [movieId, setMovieId] = useState("all");
  const [level, setLevel] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const activeGender: MovieGender = gender ?? "male";
  const listQuery = useQuery({
    ...moviesListQuery({
      gender: activeGender,
      movieId,
      level,
      genre: "all",
      search,
      page,
      pageSize: 24,
      uiLang: prefs.uiLang || "ar",
    }),
    enabled: gender !== null,
  });

  const clips = listQuery.data?.clips ?? [];
  const counts = listQuery.data?.counts ?? { male: 2520, female: 2520 };
  const totalInGender = listQuery.data?.totalInGender ?? 2520;
  const totalFiltered = listQuery.data?.totalFiltered ?? 0;
  const totalPages = listQuery.data?.totalPages ?? 1;
  const currentPage = listQuery.data?.page ?? page;
  const movieGroups = listQuery.data?.movieGroups ?? [];

  const completedInGender = useMemo(() => {
    const prefix = activeGender === "male" ? "m-" : "f-";
    return progress.completedIds.filter((id) => id.startsWith(prefix)).length;
  }, [progress.completedIds, activeGender]);

  const lastClipId = gender ? progress.lastByGender[gender] : undefined;

  if (gender === null) {
    return (
      <main className="mx-auto min-h-screen max-w-4xl px-5 pb-24 pt-6">
        <header className="flex items-center gap-3">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/" aria-label="رجوع للرئيسية">
              <ChevronRight />
            </Link>
          </Button>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
            <Clapperboard className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-tight">
              تعلّم الإنجليزية من أشهر الأفلام
            </h1>
            <p className="truncate text-xs text-muted-foreground">
              أكثر من 5,000 مقطع سينمائي حقيقي مترجم مع تمييز كل كلمة باللون الأبيض أثناء النطق
            </p>
          </div>
        </header>

        <section className="hero-card mt-6 rounded-3xl p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--h-muted)] text-[var(--h-fg)]">
              <ShieldCheck className="size-6" />
            </span>
            <div>
              <h2 className="text-base font-bold sm:text-lg">
                اختر القسم المناسب لك أولاً
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed opacity-90 sm:text-sm">
                تم فصل المقاطع بالكامل إلى قسم للشباب وقسم للبنات لخصوصيتك وراحتك — تظهر لك
                فقط مشاهد القسم الذي تختاره، ويمكنك التبديل بينهما في أي وقت.
              </p>
            </div>
          </div>
        </section>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setGender("male");
              setMovieId("all");
              setPage(0);
            }}
            className="surface group flex flex-col items-start rounded-3xl p-6 text-right transition hover:border-primary/60 hover:shadow-md active:scale-[0.99]"
          >
            <div className="flex w-full items-center justify-between gap-3">
              <span className="grid size-14 place-items-center rounded-2xl bg-primary/12 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                <User className="size-7" />
              </span>
              <span className="font-display rounded-xl bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground tabular-nums">
                {counts.male.toLocaleString("en-US")} مقطع
              </span>
            </div>
            <h3 className="mt-4 text-lg font-bold text-foreground">
              قسم الشباب والرجال
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              أشهر أفلام هوليوود وكلاسيكيات شيرلوك هولمز، روكي، فورست غامب، جزيرة الكنز، وكوميديا
              أبوت وكوستيلو وتشابلن.
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              <span>دخول قسم الشباب</span>
              <ChevronLeft className="size-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setGender("female");
              setMovieId("all");
              setPage(0);
            }}
            className="surface group flex flex-col items-start rounded-3xl p-6 text-right transition hover:border-primary/60 hover:shadow-md active:scale-[0.99]"
          >
            <div className="flex w-full items-center justify-between gap-3">
              <span className="grid size-14 place-items-center rounded-2xl bg-primary/12 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                <UserCheck className="size-7" />
              </span>
              <span className="font-display rounded-xl bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground tabular-nums">
                {counts.female.toLocaleString("en-US")} مقطع
              </span>
            </div>
            <h3 className="mt-4 text-lg font-bold text-foreground">
              قسم البنات والنساء
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              أشهر البطلات والأفلام العائلية النظيفة مثل: تشاريد (أودري هيبورن)، الأميرة الصغيرة،
              نساء صغيرات، مولان، ومذكرات أميرة.
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              <span>دخول قسم البنات</span>
              <ChevronLeft className="size-4" />
            </span>
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 pb-24 pt-5 sm:px-6">
      {/* Clean Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/" aria-label="رجوع للرئيسية">
              <ChevronRight />
            </Link>
          </Button>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
            <Clapperboard className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold leading-tight sm:text-lg">
              أفلام {gender === "male" ? "الشباب" : "البنات"}
            </h1>
            <p className="truncate text-[11px] text-muted-foreground tabular-nums sm:text-xs">
              {totalInGender.toLocaleString("en-US")} مقطع · أتممت {completedInGender}
            </p>
          </div>
        </div>

        {/* Gender Segmented Switch */}
        <div role="group" aria-label="تبديل القسم" className="surface inline-flex rounded-2xl p-1">
          <button
            type="button"
            onClick={() => {
              setGender("male");
              setMovieId("all");
              setLevel("all");
              setPage(0);
            }}
            aria-pressed={gender === "male"}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition",
              gender === "male"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <User className="size-3.5" />
            <span>الشباب ({counts.male.toLocaleString("en-US")})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setGender("female");
              setMovieId("all");
              setLevel("all");
              setPage(0);
            }}
            aria-pressed={gender === "female"}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition",
              gender === "female"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <UserCheck className="size-3.5" />
            <span>البنات ({counts.female.toLocaleString("en-US")})</span>
          </button>
        </div>
      </header>

      {/* Resume Banner */}
      {lastClipId && (
        <Link
          to={`/movies/${lastClipId}`}
          className="hero-card mt-4 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 transition hover:opacity-95"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--h-muted)] text-[var(--h-fg)]">
              <Play className="size-4 fill-current" />
            </span>
            <p className="truncate text-sm font-bold">متابعة آخر مشهد شاهدته</p>
          </div>
          <ChevronLeft className="size-5 shrink-0" />
        </Link>
      )}

      {/* Calm Search + Movie Picker + Level Filter */}
      <section className="mt-4 space-y-2.5">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="ابحث باسم الفيلم أو عبارة إنجليزية…"
              className="surface h-11 w-full rounded-2xl pl-10 pr-10 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none sm:text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(0);
                }}
                aria-label="مسح البحث"
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Level Segmented */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {LEVEL_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setLevel(f.id);
                  setPage(0);
                }}
                className={cn(
                  "h-11 shrink-0 rounded-2xl border px-3.5 text-xs font-semibold transition whitespace-nowrap",
                  level === f.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Film Filter Bar */}
        {movieGroups.length > 0 && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                setMovieId("all");
                setPage(0);
              }}
              className={cn(
                "min-h-[34px] shrink-0 rounded-xl border px-3 text-xs font-semibold transition whitespace-nowrap",
                movieId === "all"
                  ? "border-primary bg-primary/12 text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              كل الأفلام ({totalInGender.toLocaleString("en-US")})
            </button>
            {movieGroups.map((g) => (
              <button
                key={g.movieId}
                type="button"
                onClick={() => {
                  setMovieId(g.movieId);
                  setPage(0);
                }}
                className={cn(
                  "min-h-[34px] shrink-0 rounded-xl border px-3 text-xs font-semibold transition whitespace-nowrap",
                  movieId === g.movieId
                    ? "border-primary bg-primary/12 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {g.titleAr} ({g.count})
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Clips Grid */}
      {listQuery.isPending && !listQuery.data ? (
        <div className="flex flex-col items-center justify-center gap-2 py-20 text-muted-foreground">
          <LoaderCircle className="size-7 animate-spin text-primary" />
          <p className="text-xs">نجهّز المشاهد…</p>
        </div>
      ) : listQuery.isError ? (
        <div className="surface mt-6 rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-foreground">تعذّر تحميل المقاطع</p>
          <Button variant="secondary" size="sm" onClick={() => listQuery.refetch()} className="mt-3">
            إعادة المحاولة
          </Button>
        </div>
      ) : clips.length === 0 ? (
        <div className="surface mt-6 rounded-2xl p-10 text-center">
          <Film className="mx-auto size-8 text-muted-foreground/60" />
          <p className="mt-2 text-sm font-semibold text-foreground">لا توجد نتائج مطابقة</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              setLevel("all");
              setMovieId("all");
              setPage(0);
            }}
            className="mt-2"
          >
            إظهار الكل
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {clips.map((clip: MovieClipSummary) => (
              <MovieClipCard
                key={clip.id}
                clip={clip}
                completed={progress.completedIds.includes(clip.id)}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="صفحات المقاطع"
              className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 0}
                onClick={() => {
                  setPage((p) => Math.max(0, p - 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="h-10 rounded-xl px-4 text-xs font-semibold"
              >
                <ChevronRight className="size-4" />
                <span>الصفحة السابقة</span>
              </Button>

              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                صفحة {currentPage + 1} من {totalPages.toLocaleString("en-US")} (
                {totalFiltered.toLocaleString("en-US")} مقطع)
              </span>

              <Button
                variant="outline"
                size="sm"
                disabled={currentPage + 1 >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages - 1, p + 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="h-10 rounded-xl px-4 text-xs font-semibold"
              >
                <span>الصفحة التالية</span>
                <ChevronLeft className="size-4" />
              </Button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}

function MovieClipCard({
  clip,
  completed,
}: {
  clip: MovieClipSummary;
  completed: boolean;
}) {
  const poster = getClipPosterUrl(clip);
  return (
    <Link
      to={`/movies/${clip.id}`}
      className={cn(
        "surface group flex flex-col overflow-hidden rounded-2xl transition hover:border-primary/50 hover:shadow-md active:scale-[0.99]",
        completed && "border-success/50",
      )}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
        {poster ? (
          <img
            src={poster}
            alt={`${clip.movieTitle} - ${clip.sceneTitle}`}
            loading="lazy"
            className="size-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid size-full place-items-center bg-slate-900 text-white/40">
            <Film className="size-10" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

        <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
          <span
            dir="ltr"
            className="font-display rounded-lg bg-black/70 px-2 py-0.5 text-[10.5px] font-bold text-white backdrop-blur-xs"
          >
            {clip.level}
          </span>
          <span
            dir="ltr"
            className="font-display inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-0.5 text-[10.5px] font-medium text-white tabular-nums backdrop-blur-xs"
          >
            <Clock className="size-3" />
            {clip.durationLabel}
          </span>
        </div>

        <span
          className={cn(
            "absolute bottom-2.5 left-2.5 grid size-10 place-items-center rounded-full shadow-md transition group-hover:scale-105",
            completed
              ? "bg-success text-success-foreground"
              : "bg-primary text-primary-foreground",
          )}
        >
          {completed ? (
            <CheckCircle2 className="size-5" />
          ) : (
            <Play className="size-4 translate-x-[-1px] fill-current" />
          )}
        </span>

        <div className="pointer-events-none absolute bottom-2.5 right-3 left-14">
          <p dir="ltr" className="truncate text-left text-xs font-bold text-white/95 drop-shadow">
            {clip.movieTitle} ({clip.year})
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span dir="auto" className="truncate font-semibold text-primary">{clip.movieTitleAr}</span>
          <span className="shrink-0 tabular-nums">{clip.lineCount} جمل</span>
        </div>
        <h2 dir="auto" className="mt-1 line-clamp-1 text-sm font-bold text-foreground">
          {clip.sceneTitleAr}
        </h2>
        <p dir="ltr" className="mt-1 line-clamp-1 text-left text-xs text-muted-foreground">
          {clip.speaker}
        </p>
      </div>
    </Link>
  );
}
