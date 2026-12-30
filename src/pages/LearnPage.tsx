import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  GitBranch,
  History,
  LayoutList,
  Lock,
  Play,
  RotateCcw,
  Star,
  X,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { BroadcastNoticeBanner } from "../components/BroadcastNoticeBanner";
import { KeysHeaderStrip, UnlockStagePanel } from "../components/KeysHeaderStrip";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { LevelPickerSheet } from "../components/PathHeader";
import { PathModeSwitch } from "../components/PathModeSwitch";
import { StoryCover, STORY_LEVEL_CODES } from "../components/StoryCover";
import { Button } from "../components/ui/button";
import {
  CEFR_LEVELS,
  clearSession,
  getAllSavedSessions,
  getDisplayNodeStars,
  getLocalizedCefrLevel,
  getNodeTitle,
  getSavedSession,
  getUnitId,
  isNodeDone,
  isNodeUnlocked,
  isUnitStoryDone,
  parseNode,
  resetPathProgress,
  usePathProgress,
  useSelectedPathLevel,
  type LangProgress,
  type PathNode,
} from "../lib/path";
import { usePrefs } from "../lib/prefs";
import {
  pathStageQuery,
  pathStoriesQuery,
  pathStoryQuery,
  type PathStorySummary,
} from "../lib/queries";
import { useStageKeys } from "../lib/stageKeys";
import { cn } from "../lib/utils";

const PATH_WIDTH = 288;
const STEP_HEIGHT = 104;
const NODE_SIZE = 64;
const WAVE_X = [0, 32, 52, 32, 0, -32, -52, -32];

export function LearnPage() {
  const [prefs, updatePrefs, prefsReady] = usePrefs();
  const isTablet = prefs.deviceMode === "tablet";
  const pathLayout = prefs.pathLayout === "winding" ? "winding" : "rows";
  const lang = prefs.active;
  const { progress, ready: pathReady } = usePathProgress(lang);
  const stageKeys = useStageKeys(lang);
  const queryClient = useQueryClient();

  const currentNode = Math.min(progress.next, 935);
  const activeLevelFromProgress = Math.floor(currentNode / 156);
  const [searchParams, setSearchParams] = useSearchParams();
  const [pickedLevel, setPickedLevel] = useSelectedPathLevel(lang);
  const [selectedNode, setSelectedNode] = useState<PathNode | null>(null);
  const [levelModalOpen, setLevelModalOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [jumpCount, setJumpCount] = useState(0);
  const currentRef = useRef<HTMLButtonElement | null>(null);
  const [, setSessionsTick] = useState(0);

  useEffect(() => {
    const bump = () => setSessionsTick((t) => t + 1);
    window.addEventListener("lugha-sync", bump);
    return () => window.removeEventListener("lugha-sync", bump);
  }, []);

  const savedCheckpoints = getAllSavedSessions(lang);
  const latestCheckpoint = savedCheckpoints[0] ?? null;

  useEffect(() => {
    const rawLevel = searchParams.get("level");
    if (rawLevel !== null) {
      const n = Number(rawLevel);
      if (Number.isInteger(n) && n >= 0 && n <= 5) {
        setPickedLevel(n);
      }
      const next = new URLSearchParams(searchParams);
      next.delete("level");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, setPickedLevel]);

  const viewLevel = pickedLevel ?? activeLevelFromProgress;
  const levelInfo = getLocalizedCefrLevel(viewLevel, prefs.uiLang);
  const finishedAll = progress.next >= 936;
  const [selectedStoryUnitId, setSelectedStoryUnitId] = useState<number | null>(null);
  const levelStoriesQuery = useQuery(pathStoriesQuery(lang, viewLevel));
  const storySummaryByUnitId = React.useMemo(() => {
    const map = new Map<number, PathStorySummary>();
    for (const s of levelStoriesQuery.data ?? []) {
      map.set(s.unitId, s);
    }
    return map;
  }, [levelStoriesQuery.data]);

  useEffect(() => {
    if (!prefsReady || !pathReady) return;
    const nodeInfo = parseNode(currentNode);
    if (nodeInfo.kind === "stage") {
      queryClient.prefetchQuery(pathStageQuery(lang, nodeInfo.stage));
    }
    currentRef.current?.scrollIntoView({
      block: "center",
      behavior: jumpCount ? "smooth" : "auto",
    });
  }, [prefsReady, pathReady, currentNode, lang, queryClient, jumpCount]);

  const getLevelDone = React.useCallback(
    (lvl: number) =>
      Array.from({ length: 156 }, (_, idx) => lvl * 156 + idx).filter((n) =>
        isNodeDone(n, progress),
      ).length,
    [progress],
  );
  const doneInView = React.useMemo(() => getLevelDone(viewLevel), [getLevelDone, viewLevel]);
  const pctInView = Math.round((doneInView / 156) * 100);

  const nodesInView = React.useMemo(
    () => Array.from({ length: 156 }, (_, idx) => parseNode(viewLevel * 156 + idx)),
    [viewLevel],
  );
  const units = React.useMemo(
    () => Array.from({ length: 156 / 6 }, (_, u) => nodesInView.slice(u * 6, (u + 1) * 6)),
    [nodesInView],
  );
  const starsInView = React.useMemo(
    () => nodesInView.reduce((sum, n) => sum + getDisplayNodeStars(progress, n.node), 0),
    [nodesInView, progress],
  );
  const currentInfo = parseNode(currentNode);

  const currentUnitIdxInView =
    viewLevel === activeLevelFromProgress ? Math.floor((currentNode % 156) / 6) : 0;
  const [visibleUnitsCount, setVisibleUnitsCount] = useState(() =>
    Math.min(26, Math.max(7, currentUnitIdxInView + 3)),
  );
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleUnitsCount(Math.min(26, Math.max(7, currentUnitIdxInView + 3)));
  }, [viewLevel, pathLayout, currentUnitIdxInView]);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || visibleUnitsCount >= units.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleUnitsCount((n) => Math.min(units.length, n + 6));
        }
      },
      { rootMargin: "260px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visibleUnitsCount, units.length]);

  const visibleUnits = React.useMemo(
    () => units.slice(0, visibleUnitsCount),
    [units, visibleUnitsCount],
  );
  const handleOpenNode = React.useCallback((n: PathNode) => setSelectedNode(n), []);
  const handleOpenStory = React.useCallback((uId: number) => setSelectedStoryUnitId(uId), []);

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
            <h1 className="sr-only">مسار التعلّم</h1>
            <PathModeSwitch active="general" />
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
              aria-label={`المستوى: ${levelInfo.code}، اضغط للتغيير`}
              className="flex h-7 shrink-0 items-center gap-0.5 rounded-xl border border-border bg-card px-2 text-[11px] font-semibold transition active:scale-95 whitespace-nowrap sm:h-8 sm:gap-1 sm:px-2.5"
            >
              <span dir="ltr" className="font-display font-bold">
                {levelInfo.code}
              </span>
              <ChevronDown className="size-3 text-muted-foreground" />
            </button>
          </div>
        </header>

        <KeysHeaderStrip
          keys={stageKeys.keys}
          goldenKeys={stageKeys.goldenKeys}
          isFull={stageKeys.isFull}
          countdownText={stageKeys.countdownText}
          unplayedCount={stageKeys.unplayedUnlockedCount}
          maxUnplayed={stageKeys.maxUnplayedStages}
        />
      </div>

      {!pathReady || !prefsReady ? (
        <div className="p-10 text-center text-sm text-muted-foreground">جارِ التحميل…</div>
      ) : (
        <div className="px-4 md:px-6">
          <BroadcastNoticeBanner className="mt-3.5 mb-0" />
          <section className="surface glass-panel mt-3.5 rounded-2xl p-4 animate-rise">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  <span dir="ltr" className="font-display">
                    {levelInfo.code}
                  </span>{" "}
                  · {levelInfo.name}
                </h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground tabular-nums">
                  <span>{Math.min(doneInView, 156)}/156 محطة</span>
                  <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
                    <Star className="size-3 fill-amber-400 text-amber-400" />
                    {starsInView.toLocaleString("en")}/{(156 * 3).toLocaleString("en")}
                  </span>
                </p>
              </div>
              {!finishedAll ? (
                <button
                  type="button"
                  onClick={() => {
                    setPickedLevel(activeLevelFromProgress);
                    setJumpCount((c) => c + 1);
                  }}
                  className="glass-dark-btn inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-bold text-primary-foreground transition active:scale-95 whitespace-nowrap"
                >
                  <Play className="size-3 fill-current" />
                  <span>
                    {progress.next > 0 ? "تابع" : "ابدأ"}:{" "}
                    {currentInfo.kind === "stage"
                      ? `المرحلة ${currentInfo.number}`
                      : `المراجعة ${currentInfo.number}`}
                  </span>
                </button>
              ) : (
                <span className="text-xs font-bold text-success">ختمت المسار كامل!</span>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2.5">
              <span className="glass-track h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <span
                  className="block h-full rounded-full bg-[linear-gradient(90deg,#F5B942,#D48A28)] transition-all duration-700"
                  style={{ width: `${Math.max(doneInView > 0 ? 3 : 0, pctInView)}%` }}
                />
              </span>
              <span className="font-display text-[11px] font-extrabold tabular-nums text-foreground">
                {pctInView}%
              </span>
            </div>

            <div className="mt-3 grid grid-cols-6 gap-1" dir="ltr">
              {CEFR_LEVELS.map((info, idx) => {
                const isSel = idx === viewLevel;
                return (
                  <button
                    key={info.code}
                    type="button"
                    onClick={() => setPickedLevel(idx)}
                    className={cn(
                      "h-7 rounded-lg font-display text-[11px] font-bold transition",
                      isSel
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {info.code}
                  </button>
                );
              })}
            </div>

            {progress.next > 0 && (
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-[11px]">
                <span className="text-muted-foreground">
                  تقدّمك محفوظ دائماً لحسابك ولو عدت بعد سنة
                </span>
                <button
                  type="button"
                  onClick={() => setResetDialogOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1 font-bold text-primary hover:underline whitespace-nowrap"
                >
                  <RotateCcw className="size-3" />
                  إعادة المسار / المستوى
                </button>
              </div>
            )}
          </section>

          {/* Saved Mid-Lesson Checkpoint Banner (Continue or Restart anytime, even after a year) */}
          {latestCheckpoint && (
            <section className="surface mt-3 rounded-2xl border-primary/35 bg-primary/[0.04] p-3.5 animate-rise">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-foreground">
                    لديك درس قيد التقدّم: {getNodeTitle(parseNode(latestCheckpoint.node))}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    توقفت عند السؤال {latestCheckpoint.pos + 1} من {latestCheckpoint.queue.length} ·
                    محفوظ تلقائياً
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button asChild size="sm" className="h-9 rounded-xl px-3.5 text-xs font-bold whitespace-nowrap">
                    <Link to={`/lesson/${latestCheckpoint.node}`}>أكمل من هنا</Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-9 rounded-xl px-3 text-xs font-bold whitespace-nowrap"
                    onClick={() => {
                      clearSession(lang, latestCheckpoint.node);
                      setSessionsTick((t) => t + 1);
                      toast.success("تم مسح التوقّف السابق لتبدأ المرحلة من البداية");
                    }}
                  >
                    إعادة
                  </Button>
                </div>
              </div>
            </section>
          )}

          {/* Path / Level Restart Modal */}
          {resetDialogOpen &&
            createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-label="خيارات إكمال أو إعادة المسار"
                className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
                onClick={() => setResetDialogOpen(false)}
              >
              <div
                className="surface w-full max-w-sm rounded-3xl p-5 shadow-xl animate-rise"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-foreground">إكمال أو إعادة المسار</h3>
                  <button
                    type="button"
                    onClick={() => setResetDialogOpen(false)}
                    className="grid size-8 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
                    aria-label="إغلاق"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  تقدّمك محفوظ تلقائياً للأبد ويمكنك الإكمال من مكانك بأي وقت، أو اختيار إعادة
                  المستوى الحالي أو المسار بالكامل من الصفر.
                </p>

                <div className="mt-4 space-y-2">
                  <Button
                    className="h-11 w-full rounded-2xl text-xs font-bold"
                    onClick={() => {
                      setResetDialogOpen(false);
                      setPickedLevel(activeLevelFromProgress);
                      setJumpCount((c) => c + 1);
                    }}
                  >
                    أكمل من حيث توقفت ({getNodeTitle(currentInfo)})
                  </Button>

                  <Button
                    variant="secondary"
                    className="h-11 w-full rounded-2xl text-xs font-bold"
                    onClick={() => {
                      resetPathProgress(lang, "level", viewLevel);
                      setResetDialogOpen(false);
                      toast.success(`تمت إعادة مستوى ${levelInfo.code} من البداية`);
                    }}
                  >
                    <RotateCcw className="size-3.5" />
                    إعادة مستوى {levelInfo.code} فقط من البداية
                  </Button>

                  <Button
                    variant="ghost"
                    className="h-11 w-full rounded-2xl text-xs font-bold text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => {
                      resetPathProgress(lang, "all");
                      setPickedLevel(0);
                      setResetDialogOpen(false);
                      toast.success("تمت إعادة مسار هذه اللغة من المرحلة 1");
                    }}
                  >
                    إعادة المسار بالكامل من المرحلة 1
                  </Button>
                </div>
              </div>
            </div>,
              document.body,
            )}

          {pathLayout === "rows" ? (
            <div
              className={cn(
                "mt-2.5 grid grid-cols-1 gap-2",
                isTablet ? "md:grid-cols-2" : "md:grid-cols-2",
              )}
            >
              {visibleUnits.map((unit, uIdx) => {
                const unitId = getUnitId(viewLevel, uIdx);
                return (
                  <UnitRowCard
                    key={`${viewLevel}-row-${uIdx}`}
                    unit={unit}
                    unitId={unitId}
                    uIdx={uIdx}
                    progress={progress}
                    unlockedNodes={stageKeys.unlockedNodes}
                    currentRef={currentRef}
                    storySummary={storySummaryByUnitId.get(unitId)}
                    onOpen={handleOpenNode}
                    onOpenStory={handleOpenStory}
                  />
                );
              })}
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 [&>section]:mt-0">
              {visibleUnits.map((unit, uIdx) => {
                const unitId = getUnitId(viewLevel, uIdx);
                return (
                  <UnitSection
                    key={`${viewLevel}-${uIdx}`}
                    unit={unit}
                    unitId={unitId}
                    uIdx={uIdx}
                    progress={progress}
                    unlockedNodes={stageKeys.unlockedNodes}
                    currentRef={currentRef}
                    storySummary={storySummaryByUnitId.get(unitId)}
                    onOpen={handleOpenNode}
                    onOpenStory={handleOpenStory}
                  />
                );
              })}
            </div>
          )}

          {visibleUnitsCount < units.length && (
            <div ref={loadMoreRef} className="mt-3 flex justify-center">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8 rounded-xl px-4 text-xs font-bold"
                onClick={() => setVisibleUnitsCount((n) => Math.min(units.length, n + 6))}
              >
                عرض المزيد من الوحدات ({units.length - visibleUnitsCount} متبقية)
              </Button>
            </div>
          )}
        </div>
      )}

      {selectedNode && (
        <NodePreviewSheet
          nodeInfo={selectedNode}
          lang={lang}
          progress={progress}
          unlockedNodes={stageKeys.unlockedNodes}
          keysCount={stageKeys.keys}
          goldenKeys={stageKeys.goldenKeys}
          isKeysFull={stageKeys.isFull}
          countdownText={stageKeys.countdownText}
          unplayedCount={stageKeys.unplayedUnlockedCount}
          maxUnplayed={stageKeys.maxUnplayedStages}
          onUnlockNormal={() => {
            const res = stageKeys.unlockWithKeys(selectedNode.node, "normal");
            if (res.ok) {
              toast.success("تم فتح المرحلة بنجاح!");
            } else if (res.reason === "too_many_unplayed") {
              toast.error("عندك مرحلتين مفتوحتين وما كملتهن! كمّل وحدة منهن قبل فتح مرحلة ثالثة.");
            } else {
              toast.error("ما عندك مفاتيح كافية لفتح هذه المرحلة");
            }
          }}
          onUnlockGolden={() => {
            const res = stageKeys.unlockWithKeys(selectedNode.node, "golden");
            if (res.ok) {
              toast.success("تم فتح المرحلة بالمفتاح الذهبي!");
            } else if (res.reason === "too_many_unplayed") {
              toast.error("عندك مرحلتين مفتوحتين وما كملتهن! كمّل وحدة منهن قبل فتح مرحلة ثالثة.");
            } else {
              toast.error("لا يوجد لديك مفتاح ذهبي");
            }
          }}
          onClose={() => setSelectedNode(null)}
        />
      )}

      {selectedStoryUnitId !== null && (
        <UnitStoryPreviewSheet
          unitId={selectedStoryUnitId}
          lang={lang}
          progress={progress}
          summary={storySummaryByUnitId.get(selectedStoryUnitId)}
          onClose={() => setSelectedStoryUnitId(null)}
        />
      )}

      {levelModalOpen && (
        <LevelPickerSheet
          level={viewLevel}
          done={getLevelDone}
          total={156}
          onClose={() => setLevelModalOpen(false)}
          onPick={(lvl) => {
            setPickedLevel(lvl);
            setLevelModalOpen(false);
            window.scrollTo({ top: 0 });
          }}
        />
      )}
    </main>
  );
}



const UnitRowCard = React.memo(function UnitRowCard({
  unit,
  unitId,
  uIdx,
  progress,
  unlockedNodes,
  currentRef,
  storySummary,
  onOpen,
  onOpenStory,
}: {
  unit: PathNode[];
  unitId: number;
  uIdx: number;
  progress: LangProgress;
  unlockedNodes: number[];
  currentRef: React.RefObject<HTMLButtonElement | null>;
  storySummary?: PathStorySummary;
  onOpen: (n: PathNode) => void;
  onOpenStory: (unitId: number) => void;
}) {
  const firstStageNum = uIdx * 5 + 1;
  const firstUnlocked = isNodeUnlocked(unit[0].node, progress, unlockedNodes);
  const reviewNode = unit[unit.length - 1];
  const reviewDone = isNodeDone(reviewNode.node, progress);
  const storyDone = isUnitStoryDone(unitId, progress);
  const storyReady = reviewDone && !storyDone;

  const unitDoneCount = unit.filter((n) => isNodeDone(n.node, progress)).length;
  const unitStarsEarned = unit.reduce((sum, n) => sum + getDisplayNodeStars(progress, n.node), 0);
  const unitMaxStars = unit.length * 3;
  const unitPct = Math.round((unitDoneCount / Math.max(1, unit.length)) * 100);

  return (
    <section
      aria-label={`الوحدة ${uIdx + 1}`}
      className="surface glass-panel rounded-xl px-2.5 py-2.5 sm:px-3 [content-visibility:auto] [contain-intrinsic-size:112px]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h3 className="text-[13px] font-bold text-foreground">الوحدة {uIdx + 1}</h3>
          <span
            dir="ltr"
            className="glass-pill rounded-full px-1.5 py-0.5 text-[9.5px] font-extrabold text-foreground tabular-nums"
          >
            {unitPct}%
          </span>
        </div>
        <span className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground tabular-nums sm:text-[11px]">
          <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
            <Star className="size-2.5 fill-amber-400 text-amber-400" />
            {unitStarsEarned}/{unitMaxStars}
          </span>
          <span dir="ltr" className="font-display">
            {firstStageNum}–{firstStageNum + 4}
          </span>
        </span>
      </div>

      {/* Compact Horizontal RTL Track: 3D Extruded Circles */}
      <div className="relative mt-2.5 mb-1.5 flex items-start justify-between gap-0.5 sm:gap-1">
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-4 top-[18.5px] h-1 -translate-y-1/2 rounded-full sm:inset-x-5 sm:top-[22px]",
            firstUnlocked ? "bg-success/65" : "bg-muted",
          )}
        />

        {unit.map((n) => {
          const isDone = isNodeDone(n.node, progress);
          const isCurrent = n.node === progress.next && !isDone;
          const isLocked = !isNodeUnlocked(n.node, progress, unlockedNodes);
          const isReview = n.kind === "review";
          const stars = getDisplayNodeStars(progress, n.node);

          if (isReview) {
            return (
              <div key={n.node} className="relative z-10 flex shrink-0 flex-col items-center gap-1">
                <button
                  ref={isCurrent ? currentRef : undefined}
                  type="button"
                  onClick={() => onOpen(n)}
                  aria-label={`${getNodeTitle(n)}${isLocked ? " (مقفلة)" : isDone ? " (مكتملة)" : ""}`}
                  className={cn(
                    "relative flex size-[37px] sm:size-[44px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-full transition-transform duration-100",
                    isCurrent
                      ? "node-current"
                      : isDone
                        ? "node-done"
                        : !isLocked
                          ? "stage-3d-review"
                          : "node-locked",
                  )}
                >
                  {isDone ? (
                    <Check className="size-3.5 sm:size-4" strokeWidth={2.8} />
                  ) : (
                    <History className="size-3 sm:size-3.5" />
                  )}
                  <span className="text-[7px] font-bold leading-none sm:text-[8px]">مراجعة</span>
                </button>
                <span aria-hidden="true" className="flex items-center gap-[1px]">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={cn(
                        "size-2",
                        s <= stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30",
                      )}
                    />
                  ))}
                </span>
              </div>
            );
          }

          return (
            <div key={n.node} className="relative z-10 flex shrink-0 flex-col items-center gap-1">
              <button
                ref={isCurrent ? currentRef : undefined}
                type="button"
                onClick={() => onOpen(n)}
                aria-label={`${getNodeTitle(n)}${isLocked ? " (مقفلة)" : isDone ? ` (مكتملة · ${stars} نجوم)` : ""}`}
                className={cn(
                  "relative grid size-[37px] sm:size-[44px] shrink-0 place-items-center rounded-full font-display text-xs sm:text-[15px] font-bold tabular-nums transition-transform duration-100",
                  isCurrent
                    ? "node-current"
                    : isDone
                      ? "node-done"
                      : isLocked
                        ? "node-locked"
                        : "node-idle",
                )}
              >
                <span>{n.number}</span>
                {isDone && (
                  <Check
                    className="absolute -left-0.5 -top-0.5 size-3.5 rounded-full bg-background p-0.5 text-success shadow-xs"
                    strokeWidth={3}
                  />
                )}
                {isLocked && (
                  <Lock className="absolute -bottom-1 left-1/2 size-3 -translate-x-1/2 rounded-full bg-background p-0.5 text-muted-foreground" />
                )}
              </button>
              <span aria-hidden="true" className="flex items-center gap-[1px]">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={cn(
                      "size-2",
                      s <= stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30",
                    )}
                  />
                ))}
              </span>
            </div>
          );
        })}

        {/* 7th Step: 3D Story Circle */}
        <button
          type="button"
          onClick={() => onOpenStory(unitId)}
          aria-label={`اقرأ قصة الوحدة ${uIdx + 1}${storyDone ? " (مكتملة)" : storyReady ? " (جاهزة الآن)" : ""}`}
          title={storySummary?.arabicTitle ?? `قصة الوحدة ${uIdx + 1}`}
          className={cn(
            "relative z-10 flex size-[37px] sm:size-[44px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-full transition-transform duration-100",
            storyDone
              ? "node-done"
              : storyReady
                ? "node-current"
                : "stage-3d-story",
          )}
        >
          {storyDone ? (
            <Check className="size-3.5 sm:size-4" strokeWidth={2.8} />
          ) : (
            <BookOpen className="size-3 sm:size-3.5" />
          )}
          <span className="text-[7px] font-bold leading-none sm:text-[8px]">قصة</span>
        </button>
      </div>
    </section>
  );
});

const UnitSection = React.memo(function UnitSection({
  unit,
  unitId,
  uIdx,
  progress,
  unlockedNodes,
  currentRef,
  storySummary,
  onOpen,
  onOpenStory,
}: {
  unit: PathNode[];
  unitId: number;
  uIdx: number;
  progress: LangProgress;
  unlockedNodes: number[];
  currentRef: React.RefObject<HTMLButtonElement | null>;
  storySummary?: PathStorySummary;
  onOpen: (n: PathNode) => void;
  onOpenStory: (unitId: number) => void;
}) {
  const totalPoints = unit.length + 1;
  const coords = Array.from({ length: totalPoints }, (_, idx) => ({
    x: PATH_WIDTH / 2 + WAVE_X[(uIdx * totalPoints + idx) % WAVE_X.length],
    y: STEP_HEIGHT / 2 + idx * STEP_HEIGHT,
  }));
  const height = totalPoints * STEP_HEIGHT;
  const reviewNode = unit[unit.length - 1];
  const reviewDone = isNodeDone(reviewNode.node, progress);
  const storyDone = isUnitStoryDone(unitId, progress);
  const storyReady = reviewDone && !storyDone;
  const completedCount = unit.filter((n) => isNodeDone(n.node, progress)).length + (storyDone ? 1 : 0);
  const firstStageNum = uIdx * 5 + 1;
  const storyPt = coords[unit.length];

  return (
    <section
      className="mt-8 [content-visibility:auto] [contain-intrinsic-size:520px]"
      aria-label={`الوحدة ${uIdx + 1}`}
    >
      <div className="surface flex items-center gap-3 rounded-2xl border border-border bg-card/70 px-4 py-3">
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl font-display text-sm font-bold",
            completedCount === totalPoints ? "node-done" : "node-idle",
          )}
        >
          {uIdx + 1}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">الوحدة {uIdx + 1}</p>
          <p className="text-[11px] text-muted-foreground">
            المراحل {firstStageNum}–{firstStageNum + 4} + مراجعة + قصة
          </p>
        </div>
        <div className="flex items-center gap-1" aria-label={`${completedCount} من ${totalPoints}`}>
          {unit.map((n) => (
            <span
              key={n.node}
              className={cn(
                "h-1.5 rounded-full",
                n.kind === "review" ? "w-3" : "w-1.5",
                isNodeDone(n.node, progress) ? "bg-success" : "bg-muted",
              )}
            />
          ))}
          <span
            className={cn(
              "h-1.5 w-3 rounded-full",
              storyDone ? "bg-success" : storyReady ? "bg-primary" : "bg-muted",
            )}
          />
        </div>
      </div>

      <div className="grid-dots relative mx-auto mt-2 rounded-3xl" style={{ width: PATH_WIDTH, height }}>
        <svg
          width={PATH_WIDTH}
          height={height}
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          {coords.slice(1).map((pt, idx) => {
            const prev = coords[idx];
            const isStoryEdge = idx === unit.length - 1;
            const unlocked = isStoryEdge
              ? reviewDone || storyDone
              : isNodeUnlocked(unit[idx + 1].node, progress, unlockedNodes);
            const d = `M ${prev.x} ${prev.y} C ${prev.x} ${prev.y + STEP_HEIGHT / 2}, ${pt.x} ${pt.y - STEP_HEIGHT / 2}, ${pt.x} ${pt.y}`;
            return (
              <path
                key={idx}
                d={d}
                fill="none"
                strokeWidth={unlocked ? 7 : 5}
                strokeLinecap="round"
                strokeDasharray={unlocked ? undefined : "1 12"}
                className={unlocked ? "stroke-success/70" : "stroke-muted-foreground/35"}
              />
            );
          })}
        </svg>

        <ol>
          {unit.map((n, idx) => (
            <PathNodeButton
              key={n.node}
              nodeInfo={n}
              x={coords[idx].x}
              y={coords[idx].y}
              progress={progress}
              unlockedNodes={unlockedNodes}
              currentRef={currentRef}
              onOpen={onOpen}
            />
          ))}

          {/* 7th Winding Node: Read Story */}
          <li
            className="absolute"
            style={{ left: storyPt.x - 30, top: storyPt.y - 30, width: 60, height: 60 }}
          >
            {storyReady && (
              <>
                <span className="pointer-events-none absolute inset-0 rounded-full bg-primary/30 animate-halo" />
                <span className="animate-bob pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground shadow-lg">
                  اقرأ القصة
                  <span className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-primary" />
                </span>
              </>
            )}
            <button
              type="button"
              onClick={() => onOpenStory(unitId)}
              aria-label={`اقرأ قصة الوحدة ${uIdx + 1}${storySummary ? `: ${storySummary.arabicTitle}` : ""}`}
              className={cn(
                "relative grid size-full place-items-center rounded-2xl transition-transform duration-100",
                storyDone
                  ? "node-done"
                  : storyReady
                    ? "node-current"
                    : "stage-3d-story",
              )}
            >
              <span className="flex flex-col items-center leading-none">
                <BookOpen className="size-5" />
                <span className="mt-1 text-[10px] font-bold">قصة</span>
              </span>
              {storyDone && (
                <Check
                  className="absolute -left-0.5 -top-0.5 size-5 rounded-full bg-background p-0.5 text-success"
                  strokeWidth={3}
                />
              )}
            </button>
          </li>
        </ol>
      </div>
    </section>
  );
});

const PathNodeButton = React.memo(function PathNodeButton({
  nodeInfo,
  x,
  y,
  progress,
  unlockedNodes,
  currentRef,
  onOpen,
}: {
  nodeInfo: PathNode;
  x: number;
  y: number;
  progress: LangProgress;
  unlockedNodes: number[];
  currentRef: React.RefObject<HTMLButtonElement | null>;
  onOpen: (n: PathNode) => void;
}) {
  const isDone = isNodeDone(nodeInfo.node, progress);
  const isCurrent = nodeInfo.node === progress.next && !isDone;
  const isLocked = !isNodeUnlocked(nodeInfo.node, progress, unlockedNodes);
  const stars = getDisplayNodeStars(progress, nodeInfo.node);
  const next = progress.next;
  const isReview = nodeInfo.kind === "review";
  const stateClass = isDone
    ? "node-done"
    : isCurrent
      ? "node-current"
      : isLocked
        ? "node-locked"
        : "node-idle";
  const size = isReview ? 60 : NODE_SIZE;

  return (
    <li
      className="absolute"
      style={{ left: x - size / 2, top: y - size / 2, width: size, height: size }}
    >
      {isCurrent && (
        <span className="pointer-events-none absolute inset-0 rounded-full bg-primary/30 animate-halo" />
      )}
      {isCurrent && (
        <span className="animate-bob pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground shadow-lg">
          {next > 0 ? "تابع" : "ابدأ"}
          <span className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-primary" />
        </span>
      )}
      <button
        ref={isCurrent ? currentRef : undefined}
        type="button"
        onClick={() => onOpen(nodeInfo)}
        aria-label={`${getNodeTitle(nodeInfo)}${isLocked ? " (مقفلة)" : isDone ? " (مكتملة)" : isCurrent ? " (الحالية)" : ""}`}
        className={cn(
          "relative grid size-full place-items-center transition active:translate-y-1",
          isReview ? "rotate-45 rounded-2xl" : "rounded-full",
          stateClass,
        )}
      >
        <span className={cn("flex flex-col items-center leading-none", isReview && "-rotate-45")}>
          {isReview ? (
            <>
              <span className="text-[9px] font-semibold opacity-80">مراجعة</span>
              <span className="mt-0.5 font-display text-lg font-bold tabular-nums">
                {nodeInfo.number}
              </span>
            </>
          ) : (
            <span className="font-display text-2xl font-bold tabular-nums">
              {nodeInfo.number}
            </span>
          )}
        </span>
        {isLocked && (
          <Lock
            className={cn(
              "absolute size-5 rounded-full bg-background p-1 text-muted-foreground",
              isReview
                ? "-bottom-1 left-1/2 -translate-x-1/2 rotate-[-45deg]"
                : "-bottom-1 left-1/2 -translate-x-1/2",
            )}
          />
        )}
        {isDone && !isReview && (
          <Check
            className="absolute -left-0.5 -top-0.5 size-5 rounded-full bg-background p-0.5 text-success"
            strokeWidth={3}
          />
        )}
      </button>
      {!isLocked && (
        <span
          aria-label={`${stars} من 3 نجوم`}
          className="absolute -bottom-6 left-1/2 flex -translate-x-1/2 gap-0.5"
        >
          {[1, 2, 3].map((idx) => (
            <Star
              key={idx}
              className={cn(
                "size-3",
                idx <= stars ? "fill-reward text-reward" : "text-muted-foreground/35",
              )}
            />
          ))}
        </span>
      )}
    </li>
  );
});

function NodePreviewSheet({
  nodeInfo,
  progress,
  unlockedNodes,
  lang,
  keysCount,
  goldenKeys,
  isKeysFull,
  countdownText,
  unplayedCount,
  maxUnplayed,
  onUnlockNormal,
  onUnlockGolden,
  onClose,
}: {
  nodeInfo: PathNode;
  progress: LangProgress;
  unlockedNodes: number[];
  lang: string;
  keysCount: number;
  goldenKeys: number;
  isKeysFull: boolean;
  countdownText: string;
  unplayedCount: number;
  maxUnplayed: number;
  onUnlockNormal: () => void;
  onUnlockGolden: () => void;
  onClose: () => void;
}) {
  const stageNum = nodeInfo.kind === "stage" ? nodeInfo.stage : nodeInfo.stages[0];
  const stageQuery = useQuery({
    ...pathStageQuery(lang, stageNum),
    enabled: nodeInfo.kind === "stage",
  });

  const isLocked = !isNodeUnlocked(nodeInfo.node, progress, unlockedNodes);
  const isDone = isNodeDone(nodeInfo.node, progress);
  const stars = getDisplayNodeStars(progress, nodeInfo.node);
  const isReview = nodeInfo.kind === "review";
  const savedSession = getSavedSession(lang, nodeInfo.node);
  const hasSavedProgress = Boolean(savedSession && savedSession.pos > 0);

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={getNodeTitle(nodeInfo)}
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto w-full max-w-md animate-rise rounded-t-3xl p-5 pb-8"
      >
        <div className="flex items-start gap-4">
          <div
            className={cn(
              "grid size-14 shrink-0 place-items-center",
              isReview ? "rounded-2xl" : "rounded-full",
              isDone ? "node-done" : "node-current",
            )}
          >
            <span className="font-display text-2xl font-bold tabular-nums">
              {nodeInfo.number}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">
              <span dir="ltr" className="font-display">
                {CEFR_LEVELS[nodeInfo.level].code}
              </span>{" "}
              · {isReview ? `${nodeInfo.number} من 26 مراجعة` : `${nodeInfo.number} من 130 مرحلة`}
            </p>
            <h2 className="text-lg font-bold">{getNodeTitle(nodeInfo)}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {isReview
                ? "ملخص واختبار للمراحل الخمس · 250 سؤال"
                : "20 كلمة جديدة · جمل جديدة · 50 سؤال"}
            </p>
            {!isLocked && (
              <span className="mt-1 flex items-center gap-0.5">
                {[1, 2, 3].map((idx) => (
                  <Star
                    key={idx}
                    className={cn(
                      "size-4",
                      idx <= stars ? "fill-reward text-reward" : "text-muted-foreground/35",
                    )}
                  />
                ))}
                {stars === 1 && !isDone && (
                  <span className="ms-1.5 text-[10.5px] font-semibold text-muted-foreground">
                    أكملت النصف
                  </span>
                )}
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

        {!isReview && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">كلمات هذه المرحلة</p>
            {stageQuery.data ? (
              <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                {stageQuery.data.words.map((w) => (
                  <span
                    key={w.key}
                    className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-xs"
                  >
                    <b>{w.target}</b>{" "}
                    <span className="text-muted-foreground">{w.gloss}</span>
                    <MarkDifficultButton
                      variant="chip"
                      item={{
                        kind: "word",
                        target: w.target,
                        meaningAr: w.gloss,
                        pron: w.pron,
                        lang,
                        sourceType: "path",
                        sourceLabelAr: `${CEFR_LEVELS[nodeInfo.level].code} · ${getNodeTitle(nodeInfo)}`,
                        sourceUrl: `/lesson/${nodeInfo.node}`,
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
        )}

        {isLocked ? (
          <UnlockStagePanel
            keys={keysCount}
            goldenKeys={goldenKeys}
            isFull={isKeysFull}
            countdownText={countdownText}
            unplayedCount={unplayedCount}
            maxUnplayed={maxUnplayed}
            onUnlockNormal={onUnlockNormal}
            onUnlockGolden={onUnlockGolden}
          />
        ) : (
          <div className="mt-5 space-y-2">
            {hasSavedProgress && (
              <p className="text-center text-xs font-semibold text-primary">
                محفوظ عند السؤال {savedSession!.pos + 1} من {savedSession!.queue.length}
              </p>
            )}
            <Button asChild className="h-14 w-full rounded-2xl text-base font-bold">
              <Link to={`/lesson/${nodeInfo.node}`}>
                <Play className="size-5" />{" "}
                {hasSavedProgress
                  ? `كمّل من السؤال ${savedSession!.pos + 1}`
                  : isDone
                    ? "أعد التمرين"
                    : isReview
                      ? "ابدأ المراجعة"
                      : "ابدأ المرحلة"}
              </Link>
            </Button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

function UnitStoryPreviewSheet({
  unitId,
  lang,
  progress,
  summary,
  onClose,
}: {
  unitId: number;
  lang: string;
  progress: LangProgress;
  summary?: PathStorySummary;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const level = Math.floor(unitId / 26);
  const unitInLevel = unitId % 26;
  const unitNumber = unitInLevel + 1;
  const reviewNode = level * 156 + unitInLevel * 6 + 5;
  const reviewDone = isNodeDone(reviewNode, progress);
  const storyDone = isUnitStoryDone(unitId, progress);
  const cefrCode = STORY_LEVEL_CODES[level] ?? "A1";
  const targetWords = [100, 250, 450, 650, 850, 1000][level] ?? 100;

  React.useEffect(() => {
    void queryClient.prefetchQuery(pathStoryQuery(lang, unitId));
  }, [queryClient, lang, unitId]);

  const title = summary?.arabicTitle ?? `قصة الوحدة ${unitNumber}`;
  const targetTitle = summary?.title ?? `Unit ${unitNumber}`;
  const wordCount = summary?.wordCount ?? targetWords;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto w-full max-w-md animate-rise rounded-t-3xl p-5 pb-8"
      >
        <div className="flex items-start gap-4">
          <StoryCover
            id={`unit-${unitId}`}
            title={targetTitle}
            alt={title}
            level={level}
            lang={lang}
            coverPreset={summary?.coverPreset}
            variant="compact"
            className="w-16"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground tabular-nums">
              <span dir="ltr" className="font-display font-semibold">
                {cefrCode}
              </span>{" "}
              · الوحدة {unitNumber} · قرابة {wordCount} كلمة
            </p>
            <h2 dir="auto" className="mt-1 break-words text-lg font-bold text-foreground">
              {title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {summary?.synopsis ??
                `قصة متدرّجة مبنية على مفردات المراحل ${unitInLevel * 5 + 1}–${unitInLevel * 5 + 5} التي درستها في هذه الوحدة.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 shrink-0 place-items-center rounded-full bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        {summary && summary.spotlightWords.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              من كلمات الوحدة داخل القصة
            </p>
            <div className="flex flex-wrap gap-1.5">
              {summary.spotlightWords.map((sw, idx) => (
                <span
                  key={`${sw.target}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1 text-xs"
                >
                  <b dir="auto">{sw.target}</b>
                  {sw.gloss && <span className="text-muted-foreground">{sw.gloss}</span>}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 space-y-2">
          {reviewDone || storyDone ? (
            <Button asChild className="h-14 w-full rounded-2xl text-base font-bold">
              <Link to={`/path-story/${unitId}`}>
                <BookOpen className="size-5" />
                <span>{storyDone ? "أعد قراءة قصة الوحدة" : "اقرأ قصة الوحدة الآن"}</span>
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild className="h-13 w-full rounded-2xl text-sm font-bold">
                <Link to={`/lesson/${reviewNode}`}>
                  <History className="size-4" />
                  <span>ابدأ المراجعة أولاً</span>
                </Link>
              </Button>
              <Button asChild variant="secondary" className="h-11 w-full rounded-2xl text-sm font-semibold">
                <Link to={`/path-story/${unitId}`}>
                  <BookOpen className="size-4" />
                  <span>اقرأ قصة الوحدة مسبقاً</span>
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}


