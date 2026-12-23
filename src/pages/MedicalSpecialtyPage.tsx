import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Bone,
  BookText,
  Check,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Lock,
  Map,
  MessageSquareQuote,
  Play,
  Search,
  Star,
  Volume2,
  X,
  LoaderCircle,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { SpecialtyIcon3D } from "../components/TactileIcon3D";
import { Button } from "../components/ui/button";
import {
  readMedProgress,
  setActiveSpecialtyId,
  type MedProgressMap,
} from "../lib/activeSpecialty";
import { getLocalizedSpecialtyName } from "../lib/medicalIcons";
import { useLearnedItems } from "../lib/niCompanion";
import { speak, usePrefs } from "../lib/prefs";
import { medicalItemsQuery, medicalSpecialtiesQuery, medicalStageQuery } from "../lib/queries";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";

const loadPracticalLab = () => import("../components/SpecialtyPracticalLab");
const SpecialtyPracticalLab = lazy(() =>
  loadPracticalLab().then((m) => ({ default: m.SpecialtyPracticalLab })),
);

let practicalLabPrewarmed = false;
function prefetchPracticalLab() {
  if (practicalLabPrewarmed) return;
  practicalLabPrewarmed = true;
  void loadPracticalLab().catch(() => {
    practicalLabPrewarmed = false;
  });
}

const LEVEL_CODES = ["A1", "A2", "B1", "B2", "C1", "C2"];
const OPEN_INITIAL_SPEC_STAGES = 20;

const PATH_WIDTH = 280;
const STEP_HEIGHT = 96;
const NODE_SIZE = 58;
const WAVE_X = [0, 48, 76, 48, 0, -48, -76, -48];

export { readMedProgress, type MedProgressMap };

export function MedicalSpecialtyPage() {
  const { specialty = "lab-analysis" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [prefs] = usePrefs();
  const isTablet = prefs.deviceMode === "tablet";
  const lang = prefs.active;
  const { learnedSet, toggleLearned } = useLearnedItems(lang);
  const initialTab = searchParams.get("tab");
  const [tab, setTab] = useState<"stages" | "lab" | "words" | "sentences">(
    initialTab === "lab" || initialTab === "words" || initialTab === "sentences"
      ? initialTab
      : "stages",
  );
  const [category, setCategory] = useState(-1);
  const [level, setLevel] = useState(-1);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [sectionIdx, setSectionIdx] = useState(0);
  const [previewStage, setPreviewStage] = useState<number | null>(null);
  const [medStars, setMedStars] = useState<MedProgressMap>({});

  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    setActiveSpecialtyId(specialty, lang);
    setCategory(-1);
    setLevel(-1);
    setSearch("");
    setPage(0);
    setSectionIdx(0);
    setPreviewStage(null);
  }, [specialty, lang]);

  useEffect(() => {
    setMedStars(readMedProgress(lang));
    const sync = () => setMedStars(readMedProgress(lang));
    window.addEventListener("lugha-sync", sync);
    return () => window.removeEventListener("lugha-sync", sync);
  }, [lang]);

  const specsQuery = useQuery(medicalSpecialtiesQuery("all", lang, prefs.uiLang));
  const specMeta = useMemo(
    () => specsQuery.data?.find((s) => s.id === specialty),
    [specsQuery.data, specialty],
  );

  const activeKind: "words" | "sentences" = tab === "sentences" ? "sentences" : "words";
  const itemsQuery = useQuery({
    ...medicalItemsQuery(specialty, activeKind, category, level, deferredSearch, page, lang, prefs.uiLang),
    placeholderData: keepPreviousData,
    enabled: tab === "words" || tab === "sentences",
  });

  const meta = itemsQuery.data?.specialty ?? specMeta;
  const isMedicalSpecialty = (meta?.domain ?? "medical") === "medical";
  const effectiveTab = tab === "lab" && !isMedicalSpecialty ? "stages" : tab;
  const specialtyDisplayName = meta
    ? getLocalizedSpecialtyName(meta, prefs.uiLang)
    : "التخصص";
  const totalPages = Math.ceil((itemsQuery.data?.total ?? 0) / (itemsQuery.data?.pageSize ?? 24));
  const totalStages = meta ? Math.ceil(meta.wordCount / 20) : 250;
  const busy = itemsQuery.isFetching || deferredSearch !== search;

  // Single-pass memoized progression stats (avoids 4x250 loops per render)
  const { highestDone, nextPlayStage, completedStages, totalStarsEarned } = useMemo(() => {
    let highest = -1;
    let nextPlay = -1;
    let completed = 0;
    let starsSum = 0;
    for (let i = 0; i < totalStages; i++) {
      const s = medStars[`${specialty}:${i}`] ?? 0;
      if (s > 0) {
        highest = i;
        completed += 1;
        starsSum += s;
      } else if (nextPlay === -1) {
        nextPlay = i;
      }
    }
    return {
      highestDone: highest,
      nextPlayStage: nextPlay === -1 ? 0 : nextPlay,
      completedStages: completed,
      totalStarsEarned: starsSum,
    };
  }, [medStars, specialty, totalStages]);

  const unlockedUpTo = Math.max(OPEN_INITIAL_SPEC_STAGES - 1, highestDone + 1);

  const stagesPerSection = 10;
  const totalSections = Math.ceil(totalStages / stagesPerSection);
  const sectionStages = useMemo(
    () =>
      Array.from(
        { length: Math.min(stagesPerSection, totalStages - sectionIdx * stagesPerSection) },
        (_, i) => sectionIdx * stagesPerSection + i,
      ),
    [totalStages, sectionIdx],
  );

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-14 pt-6">
      <header className="flex items-center gap-3">
        <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
          <Link to="/specialties" aria-label="رجوع للتخصصات">
            <ChevronRight />
          </Link>
        </Button>
        <SpecialtyIcon3D specialtyId={specialty} domain={meta?.domain} size="sm" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold">{specialtyDisplayName}</h1>
          <p className="truncate text-[11px] text-muted-foreground tabular-nums">
            {(meta?.wordCount ?? 5000).toLocaleString("en")} كلمة ·{" "}
            {(meta?.sentenceCount ?? 5000).toLocaleString("en")} جملة ·{" "}
            {completedStages}/{totalStages} مرحلة
          </p>
        </div>
        <Button asChild size="sm" className="h-9 shrink-0 rounded-xl px-3 text-xs font-semibold">
          <Link to={`/specialties/${specialty}/lesson/${nextPlayStage}`}>
            <Play className="size-3" /> مرحلة {nextPlayStage + 1}
          </Link>
        </Button>
      </header>

      <nav
        aria-label="أقسام التخصص"
        className={cn(
          "mt-4 grid gap-1 rounded-xl bg-muted p-1",
          isMedicalSpecialty ? "grid-cols-4" : "grid-cols-3",
        )}
      >
        {(
          isMedicalSpecialty
            ? ([
                { id: "stages", label: "المراحل", icon: Map },
                { id: "lab", label: "العملي", icon: FlaskConical },
                { id: "words", label: "الكلمات", icon: BookText },
                { id: "sentences", label: "الجمل", icon: MessageSquareQuote },
              ] as const)
            : ([
                { id: "stages", label: "المراحل", icon: Map },
                { id: "words", label: "الكلمات", icon: BookText },
                { id: "sentences", label: "الجمل", icon: MessageSquareQuote },
              ] as const)
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={effectiveTab === id}
            onMouseEnter={id === "lab" ? prefetchPracticalLab : undefined}
            onPointerDown={id === "lab" ? prefetchPracticalLab : undefined}
            onClick={() => {
              setTab(id);
              const next = new URLSearchParams(searchParams);
              if (id === "stages") next.delete("tab");
              else next.set("tab", id);
              setSearchParams(next, { replace: true });
            }}
            className={cn(
              "flex min-h-[38px] items-center justify-center gap-1 rounded-lg px-1 text-[11px] transition whitespace-nowrap",
              effectiveTab === id ? "bg-background font-semibold shadow-sm" : "text-muted-foreground",
            )}
          >
            <Icon className="size-3.5 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </nav>

      {isMedicalSpecialty && (
        <Link
          to="/anatomy"
          onMouseEnter={() => prefetchRoute("/anatomy")}
          onPointerDown={() => prefetchRoute("/anatomy")}
          className="mt-3.5 block rounded-2xl border border-[#9E6E46]/45 bg-[#F7F1E3] p-3 text-[#3B2518] shadow-[0_8px_18px_-14px_rgba(59,37,24,0.3)] transition hover:border-[#4A3222] hover:bg-[#FAF6EE] active:scale-[0.99]"
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#4A3222] text-[#FAF6EE]">
                <Bone className="size-4.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#3B2518]">
                  التشريح ثلاثي الأبعاد (3D)
                </p>
                <p className="truncate text-[10.5px] text-[#755B4A]">
                  استكشف العظام والعضلات والأعصاب لدراسة هذا التخصص
                </p>
              </div>
            </div>
            <ArrowUpRight className="size-4 shrink-0 text-[#9E6E46]" />
          </div>
          <p className="mt-2 rounded-xl border border-[#9E6E46]/30 bg-[#FAF6EE] px-2.5 py-1.5 text-[10.5px] font-semibold leading-relaxed text-[#755B4A]">
            هذه الفكرة مجرد توضيحية لكيفية الدراسة للطب ولا تكفي للمعلومات الطبية
          </p>
        </Link>
      )}

      {effectiveTab === "lab" && isMedicalSpecialty ? (
        <Suspense
          fallback={
            <div className="mt-4 flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-border/70 bg-card/70 px-4 py-12 text-center">
              <LoaderCircle className="size-6 animate-spin text-primary" />
              <p className="text-xs font-semibold text-foreground">
                جارِ فتح المختبر الطبي والحاسبات السريرية…
              </p>
              <p className="text-[11px] text-muted-foreground">
                يُحفظ تلقائياً للفتح الفوري في المرات القادمة
              </p>
            </div>
          }
        >
          <SpecialtyPracticalLab
            specialtyId={specialty}
            domain={meta?.domain}
            lang={lang}
            uiLang={prefs.uiLang}
          />
        </Suspense>
      ) : effectiveTab === "stages" ? (
        <section className="mt-4">
          <div className="surface rounded-2xl p-3.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold">مسار مراحل التخصص</span>
              <span className="text-muted-foreground tabular-nums">
                {completedStages}/{totalStages} مكتملة · ★ {totalStarsEarned}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              أول {OPEN_INITIAL_SPEC_STAGES} مرحلة مفتوحة الآن، كل مرحلة 20 كلمة و20 جملة متخصصة.
            </p>
            <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
              {Array.from({ length: totalSections }, (_, s) => {
                const start = s * stagesPerSection + 1;
                const end = Math.min(totalStages, (s + 1) * stagesPerSection);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSectionIdx(s)}
                    className={cn(
                      "h-7 shrink-0 rounded-lg border px-2.5 font-display text-[11px] font-medium tabular-nums transition whitespace-nowrap",
                      sectionIdx === s
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground",
                    )}
                    dir="ltr"
                  >
                    {start}–{end}
                  </button>
                );
              })}
            </div>
          </div>

          <SpecialtyPathTrack
            specialty={specialty}
            stages={sectionStages}
            medStars={medStars}
            unlockedUpTo={unlockedUpTo}
            nextPlayStage={nextPlayStage}
            onSelect={setPreviewStage}
          />

          <div className="mt-4 flex items-center justify-between gap-3">
            <Button
              variant="outline"
              size="icon"
              className="size-10"
              disabled={sectionIdx === 0}
              aria-label="المراحل السابقة"
              onClick={() => {
                setSectionIdx((p) => p - 1);
                window.scrollTo({ top: 0 });
              }}
            >
              <ChevronRight />
            </Button>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              المجموعة {sectionIdx + 1} / {totalSections}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-10"
              disabled={sectionIdx >= totalSections - 1}
              aria-label="المراحل التالية"
              onClick={() => {
                setSectionIdx((p) => p + 1);
                window.scrollTo({ top: 0 });
              }}
            >
              <ChevronLeft />
            </Button>
          </div>
        </section>
      ) : (
        <>
          <div className="sticky top-0 z-10 -mx-5 mt-2 bg-background px-5 py-2">
            <label className="flex items-center gap-2 rounded-xl bg-muted px-3">
              <Search className="size-3.5 shrink-0 text-muted-foreground" />
              <input
                aria-label="بحث في التخصص"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder={
                  (prefs.uiLang || "ar") === "ar"
                    ? "ابحث في التخصص أو بالعربي"
                    : "ابحث في التخصص…"
                }
                className="h-10 min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
              />
              {busy && <LoaderCircle className="size-3.5 shrink-0 animate-spin text-muted-foreground" />}
            </label>

            {meta?.categories && (
              <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setCategory(-1);
                    setPage(0);
                  }}
                  className={cn(
                    "h-7 shrink-0 rounded-lg border px-2.5 text-[11px] font-medium transition whitespace-nowrap",
                    category === -1
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground",
                  )}
                >
                  الكل
                </button>
                {meta.categories.map((catName, idx) => (
                  <button
                    key={catName}
                    type="button"
                    onClick={() => {
                      setCategory(idx);
                      setPage(0);
                    }}
                    className={cn(
                      "h-7 shrink-0 rounded-lg border px-2.5 text-[11px] font-medium transition whitespace-nowrap",
                      category === idx
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground",
                    )}
                  >
                    {catName}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-2 flex justify-between gap-1" dir="ltr">
              {[-1, 0, 1, 2, 3, 4, 5].map((lvl) => (
                <Button
                  key={lvl}
                  size="sm"
                  className="h-7 flex-1 px-1 text-[10px]"
                  aria-pressed={level === lvl}
                  variant={level === lvl ? "default" : "outline"}
                  onClick={() => {
                    setLevel(lvl);
                    setPage(0);
                  }}
                >
                  {lvl < 0 ? "الكل" : LEVEL_CODES[lvl]}
                </Button>
              ))}
            </div>

            {itemsQuery.data && (
              <p className="mt-1.5 text-[10px] text-muted-foreground tabular-nums">
                {itemsQuery.data.total.toLocaleString("en")}{" "}
                {tab === "words" ? "كلمة" : "جملة"}
              </p>
            )}
          </div>

          {itemsQuery.isError ? (
            <p role="alert" className="py-8 text-center text-xs">
              تعذر تحميل البيانات.{" "}
              <Button variant="link" size="sm" onClick={() => itemsQuery.refetch()}>
                إعادة المحاولة
              </Button>
            </p>
          ) : itemsQuery.isPending && !itemsQuery.data ? (
            <p className="py-10 text-center text-xs text-muted-foreground">جارِ التحميل…</p>
          ) : (
            <ul
              className={cn(
                isTablet
                  ? "mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2"
                  : "mt-1 divide-y divide-border border-y border-border",
              )}
            >
              {itemsQuery.data?.items.map((item) => {
                const learned = learnedSet.has(`${tab === "sentences" ? "sentence" : "word"}:${item.text}`);
                return (
                  <li
                    key={`${tab}-${item.id}-${item.text}`}
                    className={cn(
                      "flex items-start gap-2.5 [content-visibility:auto] [contain-intrinsic-size:64px]",
                      isTablet ? "surface rounded-2xl p-3.5" : "py-3",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="mb-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                        <span className="font-display tabular-nums">{item.id}</span>
                        <span aria-hidden="true">·</span>
                        <span dir="ltr" className="font-display">
                          {LEVEL_CODES[item.level] ?? "B1"}
                        </span>
                        {meta?.categories[item.category] && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{meta.categories[item.category]}</span>
                          </>
                        )}
                      </div>
                      <p
                        data-target-text="true"
                        dir={lang === "fa" || lang === "ar" || lang === "ur" || lang === "ps" ? "rtl" : "ltr"}
                        className={cn(
                          "break-words text-[13px] font-semibold leading-snug",
                          lang === "fa" || lang === "ar" || lang === "ur" || lang === "ps" ? "text-right" : "text-left",
                        )}
                      >
                        {item.text}
                      </p>
                      <p dir="auto" className="mt-0.5 break-words text-[11px] text-muted-foreground">
                        {item.pron}
                      </p>
                      <p dir="auto" className="mt-0.5 break-words text-[11px] leading-relaxed text-foreground/90">
                        {item.meaning}
                      </p>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={learned ? `تم حفظ: ${item.text}` : `تحديد كمحفوظة: ${item.text}`}
                        aria-pressed={learned}
                        title={learned ? "محفوظة (تمت إجادتها)" : "تحديد كمحفوظة"}
                        onClick={() =>
                          toggleLearned(
                            `${tab === "sentences" ? "sentence" : "word"}:${item.text}`,
                            item.text,
                          )
                        }
                        className={cn(
                          "grid size-8 shrink-0 place-items-center rounded-full border transition active:scale-90",
                          learned
                            ? "border-success bg-success/15 text-success"
                            : "border-border bg-muted/60 text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <Check className="size-3.5" strokeWidth={learned ? 3 : 2} />
                      </button>
                      <MarkDifficultButton
                        size="sm"
                        item={{
                          kind: tab === "sentences" ? "sentence" : "word",
                          target: item.text,
                          meaningAr: item.meaning,
                          pron: item.pron,
                          lang,
                          sourceType: "specialty",
                          sourceLabelAr: meta ? specialtyDisplayName : "التخصصات",
                          sourceUrl: `/specialties/${specialty}`,
                        }}
                      />
                      <button
                        type="button"
                        aria-label={`استمع: ${item.text}`}
                        onClick={() => speak(item.text, lang)}
                        className="grid size-9 shrink-0 place-items-center rounded-full bg-muted transition active:scale-90"
                      >
                        <Volume2 className="size-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {!itemsQuery.isPending && itemsQuery.data?.total === 0 && (
            <p className="py-10 text-center text-xs text-muted-foreground">ماكو نتائج مطابقة</p>
          )}

          {totalPages > 1 && (
            <nav aria-label="التنقل بين الصفحات" className="mt-5 flex items-center justify-between gap-3">
              <Button
                variant="outline"
                size="icon"
                className="size-10"
                aria-label="الصفحة السابقة"
                disabled={page === 0 || busy}
                onClick={() => {
                  setPage((p) => p - 1);
                  window.scrollTo({ top: 0 });
                }}
              >
                <ChevronRight />
              </Button>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {page + 1} / {totalPages.toLocaleString("en")}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="size-10"
                aria-label="الصفحة التالية"
                disabled={page >= totalPages - 1 || busy}
                onClick={() => {
                  setPage((p) => p + 1);
                  window.scrollTo({ top: 0 });
                }}
              >
                <ChevronLeft />
              </Button>
            </nav>
          )}
        </>
      )}

      {previewStage !== null && (
        <StagePreviewSheet
          specialty={specialty}
          specialtyName={specialtyDisplayName}
          stage={previewStage}
          lang={lang}
          uiLang={prefs.uiLang}
          stars={medStars[`${specialty}:${previewStage}`] ?? 0}
          locked={previewStage > unlockedUpTo}
          onClose={() => setPreviewStage(null)}
        />
      )}
    </main>
  );
}

function SpecialtyPathTrack({
  specialty,
  stages,
  medStars,
  unlockedUpTo,
  nextPlayStage,
  onSelect,
}: {
  specialty: string;
  stages: number[];
  medStars: MedProgressMap;
  unlockedUpTo: number;
  nextPlayStage: number;
  onSelect: (stage: number) => void;
}) {
  const coords = stages.map((_, idx) => ({
    x: PATH_WIDTH / 2 + WAVE_X[idx % WAVE_X.length],
    y: STEP_HEIGHT / 2 + idx * STEP_HEIGHT,
  }));
  const height = stages.length * STEP_HEIGHT;

  return (
    <div
      className="grid-dots relative mx-auto mt-4 rounded-3xl border border-border/60 py-2"
      style={{ width: PATH_WIDTH, height }}
    >
      <svg
        width={PATH_WIDTH}
        height={height}
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        {coords.slice(1).map((pt, idx) => {
          const prev = coords[idx];
          const unlocked = stages[idx + 1] <= unlockedUpTo;
          const d = `M ${prev.x} ${prev.y} C ${prev.x} ${prev.y + STEP_HEIGHT / 2}, ${pt.x} ${pt.y - STEP_HEIGHT / 2}, ${pt.x} ${pt.y}`;
          return (
            <path
              key={idx}
              d={d}
              fill="none"
              strokeWidth={unlocked ? 6 : 4}
              strokeLinecap="round"
              strokeDasharray={unlocked ? undefined : "1 12"}
              className={unlocked ? "stroke-success/70" : "stroke-muted-foreground/30"}
            />
          );
        })}
      </svg>

      <ol>
        {stages.map((stageIdx, idx) => {
          const stars = medStars[`${specialty}:${stageIdx}`] ?? 0;
          const isDone = stars > 0;
          const isLocked = stageIdx > unlockedUpTo;
          const isCurrent = stageIdx === nextPlayStage && !isDone;
          const x = coords[idx].x;
          const y = coords[idx].y;

          const stateClass = isDone
            ? "node-done"
            : isCurrent
              ? "node-current"
              : isLocked
                ? "node-locked"
                : "node-idle";

          return (
            <li
              key={stageIdx}
              className="absolute"
              style={{ left: x - NODE_SIZE / 2, top: y - NODE_SIZE / 2, width: NODE_SIZE, height: NODE_SIZE }}
            >
              {isCurrent && (
                <span className="pointer-events-none absolute inset-0 rounded-full bg-primary/30 animate-halo" />
              )}
              {isCurrent && (
                <span className="animate-bob pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow-lg">
                  ابدأ
                </span>
              )}
              <button
                type="button"
                onClick={() => onSelect(stageIdx)}
                aria-label={`المرحلة ${stageIdx + 1}`}
                className={cn(
                  "relative grid size-full place-items-center rounded-full transition active:translate-y-0.5",
                  stateClass,
                )}
              >
                <span className="font-display text-lg font-bold tabular-nums">
                  {stageIdx + 1}
                </span>
                {isLocked && (
                  <Lock className="absolute -bottom-1 left-1/2 size-4 -translate-x-1/2 rounded-full bg-background p-0.5 text-muted-foreground" />
                )}
                {isDone && (
                  <Check
                    className="absolute -left-0.5 -top-0.5 size-4 rounded-full bg-background p-0.5 text-success"
                    strokeWidth={3}
                  />
                )}
              </button>
              {isDone && (
                <span className="absolute -bottom-5 left-1/2 flex -translate-x-1/2 gap-0.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={cn(
                        "size-2.5",
                        s <= stars ? "fill-reward text-reward" : "text-muted-foreground/30",
                      )}
                    />
                  ))}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function StagePreviewSheet({
  specialty,
  specialtyName,
  stage,
  lang,
  uiLang,
  stars,
  locked,
  onClose,
}: {
  specialty: string;
  specialtyName: string;
  stage: number;
  lang: string;
  uiLang: string;
  stars: number;
  locked: boolean;
  onClose: () => void;
}) {
  const stageQuery = useQuery(medicalStageQuery(specialty, stage, lang, uiLang));
  const isDone = stars > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={`المرحلة ${stage + 1}`}
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto w-full max-w-md animate-rise rounded-t-3xl p-5 pb-8"
      >
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "grid size-12 shrink-0 place-items-center rounded-full",
              isDone ? "node-done" : "node-current",
            )}
          >
            <span className="font-display text-xl font-bold tabular-nums">{stage + 1}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-muted-foreground">{specialtyName}</p>
            <h2 className="text-base font-bold">المرحلة {stage + 1}</h2>
            <p className="text-[11px] text-muted-foreground">20 كلمة تخصصية · 20 جملة عملية</p>
            {isDone && (
              <span className="mt-1 flex">
                {[1, 2, 3].map((idx) => (
                  <Star
                    key={idx}
                    className={cn(
                      "size-3.5",
                      idx <= stars ? "fill-reward text-reward" : "text-muted",
                    )}
                  />
                ))}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 place-items-center rounded-full bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-[11px] font-semibold text-muted-foreground">كلمات هذه المرحلة</p>
          {stageQuery.data ? (
            <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
              {stageQuery.data.words.map((w) => (
                <span
                  key={w.key}
                  className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-[11px]"
                >
                  <b data-target-text="true" dir="auto">{w.target}</b>{" "}
                  <span className="text-muted-foreground">{w.gloss}</span>
                  <MarkDifficultButton
                    variant="chip"
                    item={{
                      kind: "word",
                      target: w.target,
                      meaningAr: w.gloss,
                      pron: w.pron,
                      lang,
                      sourceType: "specialty",
                      sourceLabelAr: `${specialtyName} · المرحلة ${stage + 1}`,
                      sourceUrl: `/specialties/${specialty}/lesson/${stage}`,
                    }}
                  />
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              {stageQuery.isError ? "تعذّر تحميل الكلمات" : "جارِ التحميل…"}
            </p>
          )}
        </div>

        {locked ? (
          <p className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-muted p-4 text-xs text-muted-foreground">
            <Lock className="size-4" /> أكمل المراحل السابقة حتى تنفتح هذه المرحلة
          </p>
        ) : (
          <Button asChild className="mt-5 h-12 w-full rounded-2xl text-sm font-bold">
            <Link to={`/specialties/${specialty}/lesson/${stage}`}>
              <Play className="size-4" />{" "}
              {isDone ? "أعد المرحلة" : "ابدأ المرحلة"}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
