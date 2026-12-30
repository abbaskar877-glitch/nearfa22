import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  History,
  LayoutList,
  LoaderCircle,
  Lock,
  Play,
  Star,
  Volume2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { PathModeSwitch } from "../components/PathModeSwitch";
import { Button } from "../components/ui/button";
import {
  isOxfordStoryDone,
  oxfordLevelsQuery,
  oxfordLevelUnitsQuery,
  useOxfordProgress,
  type OxfordLevelMeta,
  type OxfordProgressState,
  type OxfordUnitSummary,
} from "../lib/oxfordData";
import { useAuth } from "../lib/auth";
import {
  getPromoRemainingLabelAr,
  hasPromo18Unlock,
  isPromoWindowActive,
  PROMO_OPEN_STAGES_COUNT,
} from "../lib/pathPromo";
import { getLocalizedCefrLevel } from "../lib/path";
import { getLangInfo, getLocalizedLangName, playAudio, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

const LEVEL_CODES = ["A1", "A2", "B1", "B2"];
const STAGES_PER_SECTION = 10;
const UNITS_ROW_SIZE = 4;

const PATH_WIDTH = 280;
const STEP_HEIGHT = 86;
const NODE_SIZE = 56;
const WAVE_X = [0, 46, 74, 46, 0, -46, -74, -46];

export function OxfordPathPage() {
  const [prefs, updatePrefs] = usePrefs();
  const isTablet = prefs.deviceMode === "tablet";
  const pathLayout = prefs.pathLayout === "winding" ? "winding" : "rows";
  const oxfordLang = prefs.active || "en";
  const langInfo = getLangInfo(oxfordLang);
  const localizedLangName = getLocalizedLangName(oxfordLang, prefs.uiLang);
  const isRtlTarget = oxfordLang === "fa" || oxfordLang === "ur" || oxfordLang === "ps" || oxfordLang === "ar";
  const { user } = useAuth();
  const { progress, completedUnitCount, getLevelCompletedUnits } =
    useOxfordProgress(oxfordLang);
  const promo18Unlocked = useMemo(() => hasPromo18Unlock(user?.id), [user?.id]);
  const promoWindowLabel = useMemo(
    () => (isPromoWindowActive() ? getPromoRemainingLabelAr() : null),
    [],
  );

  const [selectedLevelId, setSelectedLevelId] = useState<string>("ox-a1");
  const [levelModalOpen, setLevelModalOpen] = useState(false);
  const [sectionIdx, setSectionIdx] = useState<number>(0);
  const [previewUnit, setPreviewUnit] = useState<OxfordUnitSummary | null>(null);
  const [previewReviewGroup, setPreviewReviewGroup] = useState<{
    groupIdx: number;
    units: OxfordUnitSummary[];
  } | null>(null);
  const [previewStoryGroup, setPreviewStoryGroup] = useState<{
    groupIdx: number;
    units: OxfordUnitSummary[];
  } | null>(null);

  const currentRef = useRef<HTMLButtonElement | null>(null);

  const levelsQuery = useQuery(oxfordLevelsQuery());
  const levels = levelsQuery.data?.levels ?? [];
  const totalWordsAll = levelsQuery.data?.totalWords ?? 5000;
  const totalUnitsAll = levelsQuery.data?.totalUnits ?? 1000;

  const fallbackLevels: OxfordLevelMeta[] = LEVEL_CODES.map((c, idx) => ({
    levelId: `ox-${c.toLowerCase()}`,
    code: c,
    nameAr: getLocalizedCefrLevel(idx, prefs.uiLang).name,
    tagAr: "",
    descriptionAr: "",
    color: "emerald",
    image: "",
    wordCount: 1250,
    unitCount: 250,
  }));

  const resolvedLevels = levels.length > 0 ? levels : fallbackLevels;
  const activeLevel =
    resolvedLevels.find((l) => l.levelId === selectedLevelId) ?? resolvedLevels[0];
  const getDisplayLevelName = (lvl: OxfordLevelMeta) => {
    if ((prefs.uiLang || "ar") === "ar") return lvl.nameAr;
    const idx = LEVEL_CODES.indexOf(lvl.code);
    const hasArabic = /[\u0600-\u06FF]/.test(lvl.nameAr || "");
    if (hasArabic && idx >= 0) return getLocalizedCefrLevel(idx, prefs.uiLang).name;
    return lvl.nameAr;
  };
  const activeLevelName = getDisplayLevelName(activeLevel);

  // Load all units for the selected CEFR level
  const unitsQuery = useQuery({
    ...oxfordLevelUnitsQuery(selectedLevelId, 0, "", false, oxfordLang, 260),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    setSectionIdx(0);
    setPreviewUnit(null);
    setPreviewReviewGroup(null);
    setPreviewStoryGroup(null);
  }, [selectedLevelId]);

  const allLevelUnits = unitsQuery.data?.units ?? [];
  const totalStages = allLevelUnits.length || activeLevel.unitCount;

  const highestCompletedIdx = useMemo(() => {
    let highest = -1;
    for (let i = 0; i < totalStages; i++) {
      const uid = allLevelUnits[i]?.unitId ?? `${activeLevel.levelId}-u${i + 1}`;
      if ((progress.completedUnits[uid]?.stars ?? 0) > 0) {
        highest = i;
      }
    }
    return highest;
  }, [totalStages, allLevelUnits, activeLevel.levelId, progress.completedUnits]);

  // Sequential progress unlocking: Stage 1 is always open; completing stage N opens N+1.
  // First 18 stages (indices 0..17) in A1 are open permanently for users who entered during the 48h window.
  // Anyone who already progressed past 18 (19, 20, ...) ALWAYS keeps those stages unlocked forever!
  const unlockedUpTo = useMemo(() => {
    const sequential = Math.max(0, highestCompletedIdx + 1);
    if (activeLevel.levelId === "ox-a1" && promo18Unlocked) {
      return Math.max(sequential, PROMO_OPEN_STAGES_COUNT - 1);
    }
    return sequential;
  }, [highestCompletedIdx, activeLevel.levelId, promo18Unlocked]);

  const nextPlayIdx = useMemo(() => {
    for (let i = 0; i < totalStages; i++) {
      const uid = allLevelUnits[i]?.unitId ?? `${activeLevel.levelId}-u${i + 1}`;
      if (!(progress.completedUnits[uid]?.stars > 0)) return i;
    }
    return 0;
  }, [totalStages, allLevelUnits, activeLevel.levelId, progress.completedUnits]);

  const nextPlayUnitId =
    allLevelUnits[nextPlayIdx]?.unitId ?? `${activeLevel.levelId}-u${nextPlayIdx + 1}`;

  const totalSections = Math.max(1, Math.ceil(totalStages / STAGES_PER_SECTION));
  const safeSectionIdx = Math.min(sectionIdx, totalSections - 1);
  const sectionUnits = allLevelUnits.slice(
    safeSectionIdx * STAGES_PER_SECTION,
    (safeSectionIdx + 1) * STAGES_PER_SECTION,
  );

  // Build 4-stage horizontal groups (matches screenshot: 1-4 + مراجعة)
  const rowUnitGroups = useMemo(() => {
    const groups: OxfordUnitSummary[][] = [];
    for (let i = 0; i < allLevelUnits.length; i += UNITS_ROW_SIZE) {
      groups.push(allLevelUnits.slice(i, i + UNITS_ROW_SIZE));
    }
    return groups;
  }, [allLevelUnits]);

  const [visibleGroupsCount, setVisibleGroupsCount] = useState(7);
  const loadMoreGroupsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const minNeeded = Math.ceil((nextPlayIdx + 1) / UNITS_ROW_SIZE) + 3;
    setVisibleGroupsCount(Math.max(7, minNeeded));
  }, [selectedLevelId, pathLayout, nextPlayIdx]);

  useEffect(() => {
    const el = loadMoreGroupsRef.current;
    if (!el || visibleGroupsCount >= rowUnitGroups.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleGroupsCount((n) => Math.min(rowUnitGroups.length, n + 8));
        }
      },
      { rootMargin: "260px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visibleGroupsCount, rowUnitGroups.length]);

  const visibleRowGroups = useMemo(
    () => rowUnitGroups.slice(0, visibleGroupsCount),
    [rowUnitGroups, visibleGroupsCount],
  );
  const handleSelectUnit = useCallback((u: OxfordUnitSummary) => setPreviewUnit(u), []);
  const handleOpenReview = useCallback(
    (groupIdx: number, units: OxfordUnitSummary[]) =>
      setPreviewReviewGroup({ groupIdx, units }),
    [],
  );
  const handleOpenStory = useCallback(
    (groupIdx: number, units: OxfordUnitSummary[]) =>
      setPreviewStoryGroup({ groupIdx, units }),
    [],
  );

  const levelCompletedUnits = getLevelCompletedUnits(activeLevel.levelId);
  const levelStarsEarned = Object.values(progress.completedUnits)
    .filter((u) => u.levelId === activeLevel.levelId)
    .reduce((sum, u) => sum + (u.stars ?? 0), 0);

  const levelPct = Math.round(
    (levelCompletedUnits / Math.max(1, activeLevel.unitCount)) * 100,
  );

  return (
    <main className="mx-auto min-h-screen max-w-md overflow-x-clip pb-28 md:max-w-3xl">
      <div className="path-sticky-header sticky top-0 z-30 border-b border-border bg-background/95 px-3 py-2.5 sm:px-4 md:px-6">
        <header className="flex items-center justify-between gap-1 sm:gap-2">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <Button
              asChild
              variant="secondary"
              size="icon"
              className="size-8 shrink-0 rounded-full sm:size-9"
            >
              <Link to="/" aria-label="رجوع">
                <ChevronRight className="size-4" />
              </Link>
            </Button>
            <h1 className="sr-only">مسار أوكسفورد</h1>
            <PathModeSwitch active="oxford" />
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <div
              role="group"
              aria-label="نمط عرض المراحل"
              className="flex items-center rounded-xl bg-muted p-0.5"
            >
              <button
                type="button"
                onClick={() => updatePrefs({ pathLayout: "rows" })}
                aria-pressed={pathLayout === "rows"}
                aria-label="عرض أسطر أفقية"
                title="أسطر أفقية"
                className={cn(
                  "grid size-6 place-items-center rounded-[8px] transition sm:size-7 sm:rounded-[9px]",
                  pathLayout === "rows"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutList className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updatePrefs({ pathLayout: "winding" })}
                aria-pressed={pathLayout === "winding"}
                aria-label="عرض مسار متعرج"
                title="متعرج"
                className={cn(
                  "grid size-6 place-items-center rounded-[8px] transition sm:size-7 sm:rounded-[9px]",
                  pathLayout === "winding"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <GitBranch className="size-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setLevelModalOpen(true)}
              aria-haspopup="dialog"
              aria-label={`المستوى: ${activeLevel.code}، اضغط للتغيير`}
              className="flex h-7 shrink-0 items-center gap-0.5 rounded-xl border border-border bg-card px-2 text-[11px] font-semibold transition active:scale-95 whitespace-nowrap sm:h-8 sm:gap-1 sm:px-2.5"
            >
              <span dir="ltr" className="font-display font-bold">
                {activeLevel.code}
              </span>
              <ChevronDown className="size-3 text-muted-foreground" />
            </button>
          </div>
        </header>
      </div>

      <div className="px-4 md:px-6">
        <section className="mt-3.5">
          {pathLayout === "rows" ? (
            <>
              {/* Clean Compact Frosted Glass Summary Card */}
              <div className="surface glass-panel rounded-2xl p-4 animate-rise">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-foreground">
                      <span dir="ltr" className="font-display">
                        {activeLevel.code}
                      </span>{" "}
                      · {activeLevelName}
                    </h2>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                      <span>
                        {levelCompletedUnits}/{activeLevel.unitCount} مرحلة
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                        <Star className="size-3 fill-amber-400 text-amber-400" />
                        {levelStarsEarned}/{(activeLevel.unitCount * 3).toLocaleString("en-US")}
                      </span>
                      <span dir="ltr" className="font-bold text-foreground">
                        {levelPct}%
                      </span>
                    </p>
                  </div>
                  <Link
                    to={`/oxford/lesson/${activeLevel.levelId}/${nextPlayUnitId}`}
                    className="glass-dark-btn inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-bold text-primary-foreground transition active:scale-95 whitespace-nowrap"
                  >
                    <Play className="size-3 fill-current" />
                    <span>
                      {levelCompletedUnits > 0 ? "تابع" : "ابدأ"}: {nextPlayIdx + 1}
                    </span>
                  </Link>
                </div>

                {activeLevel.levelId === "ox-a1" && promo18Unlocked && promoWindowLabel && (
                  <p className="glass-soft-panel mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
                    <Star className="size-3 fill-amber-400 text-amber-400" />
                    <span>
                      أول {PROMO_OPEN_STAGES_COUNT} مرحلة مفتوحة للجميع (متبقٍ {promoWindowLabel})
                    </span>
                  </p>
                )}

                <div className="mt-3 flex items-center gap-2.5">
                  <span className="glass-track h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full bg-[linear-gradient(90deg,#F5B942,#D48A28)] transition-all duration-700"
                      style={{ width: `${Math.max(levelCompletedUnits > 0 ? 3 : 0, levelPct)}%` }}
                    />
                  </span>
                  <span className="font-display text-[11px] font-extrabold tabular-nums text-foreground">
                    {levelPct}%
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-4 gap-1" dir="ltr">
                  {resolvedLevels.map((lvl) => {
                    const isSel = lvl.levelId === selectedLevelId;
                    return (
                      <button
                        key={lvl.levelId}
                        type="button"
                        onClick={() => setSelectedLevelId(lvl.levelId)}
                        className={cn(
                          "h-7 rounded-lg font-display text-[11px] font-bold transition",
                          isSel
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {lvl.code}
                      </button>
                    );
                  })}
                </div>
              </div>

              {unitsQuery.isPending && !unitsQuery.data ? (
                <div className="flex flex-col items-center justify-center gap-2 py-14 text-muted-foreground">
                  <LoaderCircle className="size-6 animate-spin text-primary" />
                  <p className="text-xs">نجهّز كلمات ومراحل {localizedLangName}…</p>
                </div>
              ) : unitsQuery.isError ? (
                <div className="surface mt-4 rounded-2xl p-6 text-center text-xs text-muted-foreground">
                  <p>تعذّر تحميل مراحل مسار أوكسفورد.</p>
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => unitsQuery.refetch()}
                    className="mt-1"
                  >
                    إعادة المحاولة
                  </Button>
                </div>
              ) : (
                <div
                  className={cn(
                    "mt-2.5 space-y-2",
                    isTablet && "grid grid-cols-1 gap-2 space-y-0 sm:grid-cols-2",
                  )}
                >
                  {visibleRowGroups.map((groupUnits, gIdx) => (
                    <OxfordUnitGroupRow
                      key={`${activeLevel.levelId}-g-${gIdx + 1}`}
                      levelId={activeLevel.levelId}
                      groupUnits={groupUnits}
                      gIdx={gIdx}
                      progress={progress}
                      unlockedUpTo={unlockedUpTo}
                      nextPlayIdx={nextPlayIdx}
                      currentRef={currentRef}
                      onSelectUnit={handleSelectUnit}
                      onOpenReview={handleOpenReview}
                      onOpenStory={handleOpenStory}
                    />
                  ))}
                  {visibleGroupsCount < rowUnitGroups.length && (
                    <div ref={loadMoreGroupsRef} className="pt-1 text-center sm:col-span-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-8 rounded-xl px-4 text-xs font-bold"
                        onClick={() =>
                          setVisibleGroupsCount((n) => Math.min(rowUnitGroups.length, n + 8))
                        }
                      >
                        عرض المزيد من الوحدات ({rowUnitGroups.length - visibleGroupsCount} متبقية)
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            /* CLASSIC WINDING PATH LAYOUT */
            <>
              <div className="grid grid-cols-4 gap-1.5" dir="ltr">
                {resolvedLevels.map((lvl) => {
                  const isSel = lvl.levelId === selectedLevelId;
                  return (
                    <button
                      key={lvl.levelId}
                      type="button"
                      onClick={() => setSelectedLevelId(lvl.levelId)}
                      aria-pressed={isSel}
                      className={cn(
                        "flex h-9 items-center justify-center rounded-xl border font-display text-xs font-bold transition",
                        isSel
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "border-border bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {lvl.code}
                    </button>
                  );
                })}
              </div>

              <div className="surface glass-panel mt-3 rounded-2xl p-3.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold">
                    <span dir="ltr" className="font-display font-bold">
                      {activeLevel.code}
                    </span>{" "}
                    · {activeLevelName}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {levelCompletedUnits}/{activeLevel.unitCount} ({levelPct}%) · ★{" "}
                    {levelStarsEarned}/{(activeLevel.unitCount * 3).toLocaleString("en-US")}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {activeLevel.levelId === "ox-a1" && promo18Unlocked
                    ? `أول ${PROMO_OPEN_STAGES_COUNT} مرحلة مفتوحة${promoWindowLabel ? ` (${promoWindowLabel})` : ""}، ثم تُفتح كل مرحلة تالياً حسب تقدّمك.`
                    : "تُفتح المراحل تدريجياً حسب تقدّمك — كل مرحلة 5 كلمات وتمارين شاملة."}
                </p>
                <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
                  {Array.from({ length: totalSections }, (_, s) => {
                    const start = s * STAGES_PER_SECTION + 1;
                    const end = Math.min(totalStages, (s + 1) * STAGES_PER_SECTION);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSectionIdx(s)}
                        className={cn(
                          "h-7 shrink-0 rounded-lg border px-2.5 font-display text-[11px] font-medium tabular-nums transition whitespace-nowrap",
                          safeSectionIdx === s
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

              {unitsQuery.isPending && !unitsQuery.data ? (
                <div className="flex items-center justify-center py-14 text-muted-foreground">
                  <LoaderCircle className="size-6 animate-spin" />
                </div>
              ) : unitsQuery.isError ? (
                <div className="surface mt-4 rounded-2xl p-6 text-center text-xs text-muted-foreground">
                  <p>تعذّر تحميل مراحل مسار أوكسفورد.</p>
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => unitsQuery.refetch()}
                    className="mt-1"
                  >
                    إعادة المحاولة
                  </Button>
                </div>
              ) : (
                <OxfordPathTrack
                  levelId={activeLevel.levelId}
                  units={sectionUnits}
                  allUnits={allLevelUnits}
                  sectionStartIdx={safeSectionIdx * STAGES_PER_SECTION}
                  progress={progress}
                  unlockedUpTo={unlockedUpTo}
                  nextPlayIdx={nextPlayIdx}
                  onSelect={setPreviewUnit}
                  onSelectReview={(groupIdx, groupUnits) =>
                    setPreviewReviewGroup({ groupIdx, units: groupUnits })
                  }
                  onSelectStory={(groupIdx, groupUnits) =>
                    setPreviewStoryGroup({ groupIdx, units: groupUnits })
                  }
                />
              )}

              <div className="mt-4 flex items-center justify-between gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-10"
                  disabled={safeSectionIdx === 0}
                  aria-label="المراحل السابقة"
                  onClick={() => {
                    setSectionIdx((p) => Math.max(0, p - 1));
                    window.scrollTo({ top: 0 });
                  }}
                >
                  <ChevronRight />
                </Button>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  المجموعة {safeSectionIdx + 1} / {totalSections}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-10"
                  disabled={safeSectionIdx >= totalSections - 1}
                  aria-label="المراحل التالية"
                  onClick={() => {
                    setSectionIdx((p) => Math.min(totalSections - 1, p + 1));
                    window.scrollTo({ top: 0 });
                  }}
                >
                  <ChevronLeft />
                </Button>
              </div>
            </>
          )}
        </section>

      {previewUnit && (
        <OxfordStagePreviewSheet
          unit={previewUnit}
          levelNameAr={activeLevelName}
          lang={oxfordLang}
          isRtlTarget={isRtlTarget}
          stars={progress.completedUnits[previewUnit.unitId]?.stars ?? 0}
          locked={previewUnit.unitNumber - 1 > unlockedUpTo}
          onClose={() => setPreviewUnit(null)}
        />
      )}

      {previewReviewGroup && (
        <OxfordGroupReviewSheet
          level={{ ...activeLevel, nameAr: activeLevelName }}
          groupIdx={previewReviewGroup.groupIdx}
          units={previewReviewGroup.units}
          lang={oxfordLang}
          locked={
            (previewReviewGroup.units[0]?.unitNumber ?? 1) - 1 > unlockedUpTo
          }
          stars={
            progress.completedReviews?.[
              `${activeLevel.levelId}-r${previewReviewGroup.groupIdx}`
            ]?.stars ?? 0
          }
          onClose={() => setPreviewReviewGroup(null)}
        />
      )}

      {previewStoryGroup && (
        <OxfordGroupStorySheet
          level={{ ...activeLevel, nameAr: activeLevelName }}
          levelIdx={Math.max(0, LEVEL_CODES.indexOf(activeLevel.code))}
          groupIdx={previewStoryGroup.groupIdx}
          units={previewStoryGroup.units}
          lang={oxfordLang}
          locked={
            (previewStoryGroup.units[0]?.unitNumber ?? 1) - 1 > unlockedUpTo
          }
          reviewDone={
            (progress.completedReviews?.[
              `${activeLevel.levelId}-r${previewStoryGroup.groupIdx}`
            ]?.stars ?? 0) > 0
          }
          storyDone={isOxfordStoryDone(
            activeLevel.levelId,
            previewStoryGroup.groupIdx,
            progress,
          )}
          onClose={() => setPreviewStoryGroup(null)}
        />
      )}
      </div>

      {levelModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-background/70 backdrop-blur-sm"
          onClick={() => setLevelModalOpen(false)}
        >
          <div
            role="dialog"
            aria-label="اختر مستوى أوكسفورد"
            onClick={(e) => e.stopPropagation()}
            className="surface mx-auto flex max-h-[85vh] w-full max-w-md animate-rise flex-col rounded-t-3xl px-4 pb-8 pt-3"
          >
            <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/40" />
            <div className="mt-3 flex items-center justify-between px-1">
              <div>
                <h2 className="text-lg font-bold">اختر مستوى أوكسفورد</h2>
                <p className="text-xs text-muted-foreground">
                  {totalWordsAll.toLocaleString("en")} كلمة من A1 إلى B2 (مفتوحة بالكامل)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLevelModalOpen(false)}
                aria-label="إغلاق"
                className="grid size-8 place-items-center rounded-full bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <ul className="mt-4 grid gap-2 overflow-y-auto pb-2">
              {resolvedLevels.map((lvl) => {
                const done = getLevelCompletedUnits(lvl.levelId);
                const pct = Math.round((done / Math.max(1, lvl.unitCount)) * 100);
                const selected = lvl.levelId === selectedLevelId;
                return (
                  <li key={lvl.levelId}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLevelId(lvl.levelId);
                        setLevelModalOpen(false);
                        window.scrollTo({ top: 0 });
                      }}
                      aria-pressed={selected}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-2xl border p-3 text-start transition active:scale-[0.99]",
                        selected
                          ? "border-primary/60 bg-secondary"
                          : "border-border bg-background/40",
                      )}
                    >
                      <span
                        dir="ltr"
                        className={cn(
                          "grid size-11 shrink-0 place-items-center rounded-xl font-display text-base font-bold",
                          done === lvl.unitCount
                            ? "node-done"
                            : selected
                              ? "node-current"
                              : "node-idle",
                        )}
                      >
                        {lvl.code}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                          <span>{getDisplayLevelName(lvl)}</span>
                          <span className="font-display text-[11px] font-normal text-muted-foreground tabular-nums">
                            {lvl.wordCount.toLocaleString("en")} كلمة
                          </span>
                        </span>
                        <span className="mt-2 flex items-center gap-2">
                          <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                            <span
                              className="block h-full rounded-full bg-success"
                              style={{ width: `${pct}%` }}
                            />
                          </span>
                          <span className="font-display text-[10px] tabular-nums text-muted-foreground">
                            {done}/{lvl.unitCount}
                          </span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </main>
  );
}

const OxfordUnitGroupRow = React.memo(function OxfordUnitGroupRow({
  levelId,
  groupUnits,
  gIdx,
  progress,
  unlockedUpTo,
  nextPlayIdx,
  currentRef,
  onSelectUnit,
  onOpenReview,
  onOpenStory,
}: {
  levelId: string;
  groupUnits: OxfordUnitSummary[];
  gIdx: number;
  progress: OxfordProgressState;
  unlockedUpTo: number;
  nextPlayIdx: number;
  currentRef: React.RefObject<HTMLButtonElement | null>;
  onSelectUnit: (u: OxfordUnitSummary) => void;
  onOpenReview: (groupIdx: number, units: OxfordUnitSummary[]) => void;
  onOpenStory: (groupIdx: number, units: OxfordUnitSummary[]) => void;
}) {
  const groupNumber = gIdx + 1;
  const startNum = groupUnits[0]?.unitNumber ?? gIdx * UNITS_ROW_SIZE + 1;
  const endNum =
    groupUnits[groupUnits.length - 1]?.unitNumber ??
    startNum + groupUnits.length - 1;
  const reviewId = `${levelId}-r${groupNumber}`;
  const reviewStars = progress.completedReviews?.[reviewId]?.stars ?? 0;
  const reviewDone = reviewStars > 0;
  const storyDone = isOxfordStoryDone(levelId, groupNumber, progress);
  const groupUnlocked = startNum - 1 <= unlockedUpTo;

  const groupCompletedCount = groupUnits.filter(
    (u) => (progress.completedUnits[u.unitId]?.stars ?? 0) > 0,
  ).length;
  const groupStarsEarned =
    groupUnits.reduce((sum, u) => sum + (progress.completedUnits[u.unitId]?.stars ?? 0), 0) +
    reviewStars;
  const groupMaxStars = (groupUnits.length + 1) * 3;
  const groupPct = Math.round(
    ((groupCompletedCount + (reviewDone ? 1 : 0)) / Math.max(1, groupUnits.length + 1)) * 100,
  );

  return (
    <section
      aria-label={`الوحدة ${groupNumber}`}
      className="surface glass-panel rounded-xl px-2.5 py-2.5 sm:px-3 [content-visibility:auto] [contain-intrinsic-size:112px]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <h3 className="text-[13px] font-bold text-foreground">الوحدة {groupNumber}</h3>
          <span
            dir="ltr"
            className="glass-pill rounded-full px-1.5 py-0.5 text-[9.5px] font-extrabold text-foreground tabular-nums"
          >
            {groupPct}%
          </span>
        </div>
        <span className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground tabular-nums">
          <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
            <Star className="size-2.5 fill-amber-400 text-amber-400" />
            {groupStarsEarned}/{groupMaxStars}
          </span>
          <span dir="ltr" className="font-display">
            {startNum}–{endNum}
          </span>
        </span>
      </div>

      <div className="relative mt-2.5 mb-2 flex items-start justify-between gap-1">
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-5 top-[21px] h-1 -translate-y-1/2 rounded-full sm:top-[23px]",
            groupUnlocked ? "bg-success/65" : "bg-muted",
          )}
        />

        {groupUnits.map((unit) => {
          const stageIdx = unit.unitNumber - 1;
          const stars = progress.completedUnits[unit.unitId]?.stars ?? 0;
          const isDone = stars > 0;
          const isLocked = stageIdx > unlockedUpTo;
          const isCurrent = stageIdx === nextPlayIdx && !isDone;

          return (
            <div key={unit.unitId} className="relative z-10 flex shrink-0 flex-col items-center gap-1">
              <button
                ref={isCurrent ? currentRef : undefined}
                type="button"
                onClick={() => onSelectUnit(unit)}
                aria-label={`المرحلة ${unit.unitNumber}${isLocked ? " (مقفلة)" : isDone ? ` (مكتملة · ${stars} نجوم)` : ""}`}
                className={cn(
                  "relative grid size-[42px] shrink-0 place-items-center rounded-full font-display text-sm font-bold tabular-nums transition-transform duration-100 sm:size-[46px] sm:text-base",
                  isCurrent
                    ? "node-current"
                    : isDone
                      ? "node-done"
                      : isLocked
                        ? "node-locked"
                        : "node-idle",
                )}
              >
                <span>{unit.unitNumber}</span>
                {isDone && (
                  <Check
                    className="absolute -left-0.5 -top-0.5 size-4 rounded-full bg-background p-0.5 text-success shadow-xs"
                    strokeWidth={3}
                  />
                )}
                {isLocked && (
                  <Lock className="absolute -bottom-1 left-1/2 size-3.5 -translate-x-1/2 rounded-full bg-background p-0.5 text-muted-foreground" />
                )}
              </button>
              <span aria-hidden="true" className="flex items-center gap-0.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={cn(
                      "size-2.5",
                      s <= stars
                        ? "fill-amber-400 text-amber-400"
                        : "text-muted-foreground/30",
                    )}
                  />
                ))}
              </span>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => onOpenReview(groupNumber, groupUnits)}
          aria-label={`مراجعة الوحدة ${groupNumber}`}
          className={cn(
            "relative z-10 flex size-[42px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-full transition-transform duration-100 sm:size-[46px]",
            reviewDone
              ? "node-done"
              : groupUnlocked
                ? "stage-3d-review"
                : "node-locked",
          )}
        >
          {reviewDone ? (
            <Check className="size-3.5" strokeWidth={2.8} />
          ) : (
            <History className="size-3.5" />
          )}
          <span className="text-[8.5px] font-bold leading-none">مراجعة</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenStory(groupNumber, groupUnits)}
          aria-label={`اقرأ قصة الوحدة ${groupNumber}`}
          className={cn(
            "relative z-10 flex size-[42px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-full transition-transform duration-100 sm:size-[46px]",
            storyDone
              ? "node-done"
              : reviewDone
                ? "node-current"
                : groupUnlocked
                  ? "stage-3d-story"
                  : "node-locked",
          )}
        >
          {storyDone ? (
            <Check className="size-3.5" strokeWidth={2.8} />
          ) : (
            <BookOpen className="size-3.5" />
          )}
          <span className="text-[8.5px] font-bold leading-none">قصة</span>
        </button>
      </div>
    </section>
  );
});

type WindingOxfordNode =
  | { kind: "stage"; unit: OxfordUnitSummary; stageIdx: number }
  | { kind: "review"; groupIdx: number; units: OxfordUnitSummary[]; startStageIdx: number }
  | { kind: "story"; groupIdx: number; units: OxfordUnitSummary[]; startStageIdx: number };

function OxfordPathTrack({
  levelId,
  units,
  allUnits,
  sectionStartIdx,
  progress,
  unlockedUpTo,
  nextPlayIdx,
  onSelect,
  onSelectReview,
  onSelectStory,
}: {
  levelId: string;
  units: OxfordUnitSummary[];
  allUnits: OxfordUnitSummary[];
  sectionStartIdx: number;
  progress: OxfordProgressState;
  unlockedUpTo: number;
  nextPlayIdx: number;
  onSelect: (unit: OxfordUnitSummary) => void;
  onSelectReview: (groupIdx: number, units: OxfordUnitSummary[]) => void;
  onSelectStory: (groupIdx: number, units: OxfordUnitSummary[]) => void;
}) {
  const nodes: WindingOxfordNode[] = [];
  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    const stageIdx = sectionStartIdx + i;
    nodes.push({ kind: "stage", unit, stageIdx });
    if ((stageIdx + 1) % UNITS_ROW_SIZE === 0) {
      const groupIdx = Math.floor(stageIdx / UNITS_ROW_SIZE) + 1;
      const groupStart = (groupIdx - 1) * UNITS_ROW_SIZE;
      const groupUnits = allUnits.slice(groupStart, groupStart + UNITS_ROW_SIZE);
      nodes.push({ kind: "review", groupIdx, units: groupUnits, startStageIdx: groupStart });
      nodes.push({ kind: "story", groupIdx, units: groupUnits, startStageIdx: groupStart });
    }
  }

  const coords = nodes.map((_, idx) => ({
    x: PATH_WIDTH / 2 + WAVE_X[idx % WAVE_X.length],
    y: STEP_HEIGHT / 2 + idx * STEP_HEIGHT,
  }));
  const height = Math.max(STEP_HEIGHT, nodes.length * STEP_HEIGHT);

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
          const node = nodes[idx + 1];
          const refStageIdx = node.kind === "stage" ? node.stageIdx : node.startStageIdx;
          const unlocked = refStageIdx <= unlockedUpTo;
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
        {nodes.map((node, idx) => {
          const x = coords[idx].x;
          const y = coords[idx].y;

          if (node.kind === "review") {
            const reviewId = `${levelId}-r${node.groupIdx}`;
            const reviewDone = (progress.completedReviews?.[reviewId]?.stars ?? 0) > 0;
            const unlocked = node.startStageIdx <= unlockedUpTo;
            return (
              <li
                key={`rev-${node.groupIdx}`}
                className="absolute"
                style={{ left: x - NODE_SIZE / 2, top: y - NODE_SIZE / 2, width: NODE_SIZE, height: NODE_SIZE }}
              >
                <button
                  type="button"
                  onClick={() => onSelectReview(node.groupIdx, node.units)}
                  aria-label={`مراجعة الوحدة ${node.groupIdx}`}
                  className={cn(
                    "relative flex size-full flex-col items-center justify-center gap-0.5 rounded-full transition-transform duration-100",
                    reviewDone
                      ? "node-done"
                      : unlocked
                        ? "stage-3d-review"
                        : "node-locked",
                  )}
                >
                  {reviewDone ? <Check className="size-4" strokeWidth={2.8} /> : <History className="size-4" />}
                  <span className="text-[9px] font-bold leading-none">مراجعة</span>
                </button>
              </li>
            );
          }

          if (node.kind === "story") {
            const storyDone = isOxfordStoryDone(levelId, node.groupIdx, progress);
            const reviewDone = (progress.completedReviews?.[`${levelId}-r${node.groupIdx}`]?.stars ?? 0) > 0;
            const unlocked = node.startStageIdx <= unlockedUpTo;
            return (
              <li
                key={`story-${node.groupIdx}`}
                className="absolute"
                style={{ left: x - NODE_SIZE / 2, top: y - NODE_SIZE / 2, width: NODE_SIZE, height: NODE_SIZE }}
              >
                <button
                  type="button"
                  onClick={() => onSelectStory(node.groupIdx, node.units)}
                  aria-label={`قصة الوحدة ${node.groupIdx}`}
                  className={cn(
                    "relative flex size-full flex-col items-center justify-center gap-0.5 rounded-full transition-transform duration-100",
                    storyDone
                      ? "node-done"
                      : reviewDone
                        ? "node-current"
                        : unlocked
                          ? "stage-3d-story"
                          : "node-locked",
                  )}
                >
                  {storyDone ? <Check className="size-4" strokeWidth={2.8} /> : <BookOpen className="size-4" />}
                  <span className="text-[9px] font-bold leading-none">قصة</span>
                </button>
              </li>
            );
          }

          const { unit, stageIdx } = node;
          const stars = progress.completedUnits[unit.unitId]?.stars ?? 0;
          const isDone = stars > 0;
          const isLocked = stageIdx > unlockedUpTo;
          const isCurrent = stageIdx === nextPlayIdx && !isDone;

          const stateClass = isDone
            ? "node-done"
            : isCurrent
              ? "node-current"
              : isLocked
                ? "node-locked"
                : "node-idle";

          return (
            <li
              key={unit.unitId}
              className="absolute"
              style={{
                left: x - NODE_SIZE / 2,
                top: y - NODE_SIZE / 2,
                width: NODE_SIZE,
                height: NODE_SIZE,
              }}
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
                onClick={() => onSelect(unit)}
                aria-label={`المرحلة ${unit.unitNumber}`}
                className={cn(
                  "relative grid size-full place-items-center rounded-full transition active:translate-y-0.5",
                  stateClass,
                )}
              >
                <span className="font-display text-lg font-bold tabular-nums">
                  {unit.unitNumber}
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

function OxfordStagePreviewSheet({
  unit,
  levelNameAr,
  lang,
  isRtlTarget,
  stars,
  locked,
  onClose,
}: {
  unit: OxfordUnitSummary;
  levelNameAr: string;
  lang: string;
  isRtlTarget: boolean;
  stars: number;
  locked: boolean;
  onClose: () => void;
}) {
  const isDone = stars > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={`المرحلة ${unit.unitNumber}`}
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
            <span className="font-display text-xl font-bold tabular-nums">
              {unit.unitNumber}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-muted-foreground">
              مسار أوكسفورد ·{" "}
              <span dir="ltr" className="font-display font-semibold">
                {unit.levelCode}
              </span>{" "}
              ({levelNameAr})
            </p>
            <h2 className="text-base font-bold">المرحلة {unit.unitNumber}</h2>
            <p className="text-[11px] text-muted-foreground">5 كلمات · 15 سؤالاً تدريبياً</p>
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
          <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
            {unit.words.map((w) => (
              <span
                key={w.id}
                className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => playAudio(w.target, { lang, key: `ox-prev-${w.id}` })}
                  aria-label={`استمع إلى ${w.target}`}
                  className="text-primary hover:opacity-80"
                >
                  <Volume2 className="size-3" />
                </button>
                <b dir={isRtlTarget ? "rtl" : "ltr"} className="font-display">
                  {w.target}
                </b>{" "}
                <span className="text-muted-foreground">{w.meaningAr}</span>
                <MarkDifficultButton
                  variant="chip"
                  item={{
                    kind: "word",
                    target: w.target,
                    meaningAr: w.meaningAr,
                    pron: w.pronAr ?? "",
                    lang,
                    sourceType: "path",
                    sourceLabelAr: `أوكسفورد (${unit.levelCode} · المرحلة ${unit.unitNumber})`,
                    sourceUrl: `/oxford/lesson/${unit.levelId}/${unit.unitId}`,
                  }}
                />
              </span>
            ))}
          </div>
        </div>

        {locked ? (
          <p className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-muted p-4 text-xs text-muted-foreground">
            <Lock className="size-4" /> أكمل المراحل السابقة حتى تنفتح هذه المرحلة
          </p>
        ) : (
          <Button asChild className="mt-5 h-12 w-full rounded-2xl text-sm font-bold">
            <Link to={`/oxford/lesson/${unit.levelId}/${unit.unitId}`}>
              <Play className="size-4" />{" "}
              {isDone ? "أعد المرحلة" : "ابدأ المرحلة"}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function OxfordGroupReviewSheet({
  level,
  groupIdx,
  units,
  lang,
  locked,
  stars,
  onClose,
}: {
  level: OxfordLevelMeta;
  groupIdx: number;
  units: OxfordUnitSummary[];
  lang: string;
  locked: boolean;
  stars: number;
  onClose: () => void;
}) {
  const startNum = units[0]?.unitNumber ?? (groupIdx - 1) * 4 + 1;
  const endNum = units[units.length - 1]?.unitNumber ?? startNum + units.length - 1;
  const isDone = stars > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={`مراجعة الوحدة ${groupIdx}`}
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto w-full max-w-md animate-rise rounded-t-3xl p-5 pb-8"
      >
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "grid size-12 shrink-0 place-items-center rounded-full border-2",
              isDone
                ? "border-success bg-success/15 text-success"
                : "border-reward/65 bg-reward/15 text-reward",
            )}
          >
            <History className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-muted-foreground">
              أوكسفورد ·{" "}
              <span dir="ltr" className="font-display font-semibold">
                {level.code}
              </span>{" "}
              ({level.nameAr})
            </p>
            <h2 className="text-base font-bold">مراجعة الوحدة {groupIdx}</h2>
            <p className="text-[11px] text-muted-foreground">
              اختبار شامل للمراحل {startNum}–{endNum} ({units.length * 5} كلمة)
            </p>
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

        <div className="mt-4 flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
          {units.flatMap((u) =>
            u.words.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => playAudio(w.target, { lang, key: `ox-revprev-${w.id}` })}
                className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-[11px] transition active:scale-95"
              >
                <Volume2 className="size-3 text-primary" />
                <b className="font-display">{w.target}</b>
                <span className="text-muted-foreground">{w.meaningAr}</span>
              </button>
            )),
          )}
        </div>

        {locked ? (
          <p className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-muted p-4 text-xs text-muted-foreground">
            <Lock className="size-4" /> أكمل المراحل السابقة لفتح المراجعة
          </p>
        ) : (
          <Button asChild className="mt-5 h-12 w-full rounded-2xl text-sm font-bold">
            <Link to={`/oxford/review/${level.levelId}/${groupIdx}`}>
              <Play className="size-4" />
              {isDone ? "أعد المراجعة الشاملة" : "ابدأ المراجعة الشاملة"}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

const OXFORD_STORY_TARGET_WORDS = [100, 250, 450, 650] as const;

function OxfordGroupStorySheet({
  level,
  levelIdx,
  groupIdx,
  units,
  lang,
  locked,
  reviewDone,
  storyDone,
  onClose,
}: {
  level: OxfordLevelMeta;
  levelIdx: number;
  groupIdx: number;
  units: OxfordUnitSummary[];
  lang: string;
  locked: boolean;
  reviewDone: boolean;
  storyDone: boolean;
  onClose: () => void;
}) {
  const startNum = units[0]?.unitNumber ?? (groupIdx - 1) * 4 + 1;
  const endNum = units[units.length - 1]?.unitNumber ?? startNum + units.length - 1;
  const targetWords = OXFORD_STORY_TARGET_WORDS[levelIdx] ?? 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={`قصة الوحدة ${groupIdx}`}
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto w-full max-w-md animate-rise rounded-t-3xl p-5 pb-8"
      >
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "grid size-12 shrink-0 place-items-center rounded-full border-2",
              storyDone
                ? "border-success bg-success/15 text-success"
                : "border-primary bg-primary/15 text-primary",
            )}
          >
            <BookOpen className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-muted-foreground">
              أوكسفورد ·{" "}
              <span dir="ltr" className="font-display font-semibold">
                {level.code}
              </span>{" "}
              ({level.nameAr})
            </p>
            <h2 className="text-base font-bold">قصة الوحدة {groupIdx}</h2>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              مبنية على كلمات المراحل {startNum}–{endNum} · قرابة {targetWords} كلمة
            </p>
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
          <p className="mb-2 text-[11px] font-semibold text-muted-foreground">
            أبرز كلمات أوكسفورد داخل القصة:
          </p>
          <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
            {units
              .flatMap((u) => u.words)
              .slice(0, 12)
              .map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() =>
                    playAudio(w.target, { lang, key: `ox-storyprev-${w.id}` })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-[11px] transition active:scale-95"
                >
                  <Volume2 className="size-3 text-primary" />
                  <b className="font-display">{w.target}</b>
                  <span className="text-muted-foreground">{w.meaningAr}</span>
                </button>
              ))}
          </div>
        </div>

        {locked ? (
          <p className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-muted p-4 text-xs text-muted-foreground">
            <Lock className="size-4" /> أكمل المراحل السابقة لفتح قصة هذه الوحدة
          </p>
        ) : (
          <div className="mt-5 space-y-2">
            <Button asChild className="h-12 w-full rounded-2xl text-sm font-bold">
              <Link to={`/oxford/story/${level.levelId}/${groupIdx}`}>
                <BookOpen className="size-4" />
                <span>{storyDone ? "أعد قراءة قصة الوحدة" : "اقرأ قصة الوحدة الآن"}</span>
              </Link>
            </Button>
            {!reviewDone && (
              <Button asChild variant="outline" className="h-10 w-full rounded-xl text-xs font-semibold">
                <Link to={`/oxford/review/${level.levelId}/${groupIdx}`}>
                  ابدأ المراجعة الشاملة أولاً
                </Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
