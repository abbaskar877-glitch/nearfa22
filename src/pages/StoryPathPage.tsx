import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  Lock,
  PlayCircle,
  Search,
  Star,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { StoryCover } from "../components/StoryCover";
import { Button } from "../components/ui/button";
import { getLangInfo, getLocalizedLangName, usePrefs } from "../lib/prefs";
import { storiesQuery, type StorySummary } from "../lib/queries";
import { useStageKeys } from "../lib/stageKeys";
import {
  MAX_UNCOMPLETED_STORIES,
  STORY_PATH_KEY_COST,
  useStoryPathState,
} from "../lib/storyPath";
import { cn } from "../lib/utils";

const LEVEL_CODES = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

function chunkStories<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

export function StoryPathPage() {
  const [prefs] = usePrefs();
  const navigate = useNavigate();
  const lang = prefs.active;
  const langInfo = getLangInfo(lang);
  const langName = getLocalizedLangName(lang, prefs.uiLang);

  const stageKeys = useStageKeys();
  const {
    unlockedSet,
    progressByStory,
    uncompletedUnlockedIds,
    canUnlockMore,
    unlock,
  } = useStoryPathState(lang);

  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState(-1);
  const [pendingStory, setPendingStory] = useState<StorySummary | null>(null);
  const [selectedUnlockedStory, setSelectedUnlockedStory] = useState<StorySummary | null>(null);
  const [showLimitNotice, setShowLimitNotice] = useState(false);

  const storiesQ = useQuery(storiesQuery(lang, -1, ""));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (storiesQ.data ?? []).filter((s) => {
      if (levelFilter >= 0 && s.level !== levelFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        (s.arabicTitle ?? "").toLowerCase().includes(q)
      );
    });
  }, [storiesQ.data, levelFilter, search]);

  const storyRows = useMemo(() => chunkStories(filtered, 3), [filtered]);
  const completedCount = Object.keys(progressByStory).length;
  const uncompletedCount = uncompletedUnlockedIds.length;

  const handleTapStory = (story: StorySummary) => {
    if (unlockedSet.has(story.id)) {
      setSelectedUnlockedStory(story);
      return;
    }
    if (!canUnlockMore) {
      setShowLimitNotice(true);
      toast.error(
        `لديك قصتان مفتوحتان غير مكتملتين — أكمل اختبار إحداهما أولاً قبل فتح الثالثة`,
      );
      return;
    }
    setPendingStory(story);
  };

  const handleConfirmUnlock = (goTo: "stay" | "read" | "quiz") => {
    if (!pendingStory) return;
    const res = unlock(pendingStory.id);
    if (!res.ok) {
      if (res.reason === "max_uncompleted_reached") {
        setPendingStory(null);
        setShowLimitNotice(true);
        toast.error(
          `أكمل اختبار إحدى القصتين المفتوحتين أولاً قبل فتح قصة ثالثة`,
        );
        return;
      }
      toast.error(
        `تحتاج ${STORY_PATH_KEY_COST} مفاتيح لفتح القصة (لديك حالياً ${res.keys} مفتاحاً)`,
      );
      return;
    }
    const story = pendingStory;
    setPendingStory(null);
    if (!res.alreadyUnlocked) {
      toast.success(
        `تم فتح «${story.arabicTitle || story.title}» بـ ${STORY_PATH_KEY_COST} مفاتيح!`,
      );
    }
    if (goTo === "read") {
      navigate(`/story/${story.id}?from=story-path`);
    } else if (goTo === "quiz") {
      navigate(`/stories-path/${story.id}/quiz`);
    } else {
      setSelectedUnlockedStory(story);
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-24 pt-5 sm:px-5">
      <header className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/stories" aria-label="رجوع إلى القصص">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-extrabold leading-tight">
              مسار القصص
            </h1>
            <p className="truncate text-[11px] text-muted-foreground">
              {langInfo.flag} {langName} · كل صف 3 قصص متصلة كالمسار
            </p>
          </div>
        </div>

        <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-reward/40 bg-reward/12 px-3 py-1.5 text-xs font-extrabold text-reward tabular-nums">
          <KeyRound className="size-3.5" />
          <span>{stageKeys.keys}</span>
        </div>
      </header>

      {/* Path Status Summary */}
      <section className="surface mt-4 rounded-2xl border border-[#8B5E34]/30 bg-gradient-to-l from-[#5C3A21]/[0.08] via-card to-primary/[0.05] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-extrabold text-foreground">
              تُفتح القصة بـ {STORY_PATH_KEY_COST} مفاتيح · بحد أقصى {MAX_UNCOMPLETED_STORIES} قصص مفتوحة معاً
            </p>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              عندما تفتح قصتين ولا تكمل اختبار إحداهما لا يمكنك فتح الثالثة. كل اختبار يضم 30 كلمة ثابتة وجمل القصة مع شرح كامل قبل البدء.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="rounded-xl border border-border/70 bg-background/90 px-2.5 py-1.5 text-center shadow-xs">
              <p
                className={cn(
                  "font-display text-sm font-extrabold tabular-nums",
                  canUnlockMore ? "text-[#8B5E34] dark:text-[#D4A373]" : "text-destructive",
                )}
              >
                {uncompletedCount}/{MAX_UNCOMPLETED_STORIES}
              </p>
              <p className="text-[9.5px] font-semibold text-muted-foreground">غير مكتملة</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/90 px-2.5 py-1.5 text-center shadow-xs">
              <p className="font-display text-sm font-extrabold text-success tabular-nums">
                {completedCount}
              </p>
              <p className="text-[9.5px] font-semibold text-muted-foreground">مكتملة</p>
            </div>
          </div>
        </div>

        {!canUnlockMore && (
          <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] font-bold text-amber-800 dark:text-amber-300">
            <AlertCircle className="size-4 shrink-0" />
            <span>
              وصلت للحد الأقصى (قصتان مفتوحتان). أكمل اختبار إحداهما لفتح القصة التالية!
            </span>
          </div>
        )}
      </section>

      {/* Search + Level Filter */}
      <div className="mt-3.5 flex items-center gap-2">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl bg-muted px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            aria-label="ابحث في مسار القصص"
            placeholder="ابحث بعنوان القصة أو الرواية"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </label>

        <select
          aria-label="تصفية المستوى"
          value={levelFilter}
          onChange={(e) => setLevelFilter(Number(e.target.value))}
          className="h-11 shrink-0 rounded-xl border border-border bg-card px-2.5 text-xs font-semibold outline-none"
        >
          <option value={-1}>كل المستويات</option>
          {LEVEL_CODES.map((code, idx) => (
            <option key={code} value={idx}>
              {code}
            </option>
          ))}
        </select>
      </div>

      {/* Connected 3-Story Horizontal Track Rows */}
      <section className="mt-6">
        {storiesQ.isPending ? (
          <div className="space-y-8">
            {[0, 1, 2].map((r) => (
              <div key={r} className="grid grid-cols-3 gap-3 sm:gap-5">
                {[0, 1, 2].map((c) => (
                  <div key={c} className="aspect-[3/4] animate-pulse rounded-2xl bg-muted" />
                ))}
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="surface rounded-2xl p-8 text-center">
            <p className="text-sm font-bold text-foreground">لا توجد قصص مطابقة</p>
            <p className="mt-1 text-xs text-muted-foreground">جرّب تغيير البحث أو المستوى</p>
          </div>
        ) : (
          <div className="space-y-1">
            {storyRows.map((row, rowIdx) => {
              const hasNextRow = rowIdx < storyRows.length - 1;
              const rowHasUnlocked = row.some((s) => unlockedSet.has(s.id));
              return (
                <div key={`row-${rowIdx}`} className="relative">
                  {/* Horizontal Connecting Track Row */}
                  <div className="relative grid grid-cols-3 items-start gap-2.5 px-1 sm:gap-5">
                    {/* Horizontal Rod passing through the middle of the 3 story covers */}
                    <div
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute top-[62px] right-[14%] left-[14%] z-0 h-2.5 -translate-y-1/2 rounded-full shadow-inner sm:top-[82px] sm:h-3",
                        rowHasUnlocked
                          ? "bg-gradient-to-l from-[#A47148] via-[#7F4F24] to-[#5C3A21]"
                          : "bg-gradient-to-l from-[#6B4A33] via-[#523421] to-[#3E2719]",
                      )}
                    >
                      <div className="h-[2px] w-full rounded-full bg-white/20" />
                    </div>

                    {row.map((story) => {
                      const isUnlocked = unlockedSet.has(story.id);
                      const prog = progressByStory[story.id];
                      const levelCode = LEVEL_CODES[Math.max(0, Math.min(5, story.level))];

                      return (
                        <div key={story.id} className="relative z-10 flex flex-col items-center">
                          <button
                            type="button"
                            onClick={() => handleTapStory(story)}
                            className={cn(
                              "group relative w-full overflow-hidden rounded-2xl text-right transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.97]",
                              isUnlocked
                                ? "ring-2 ring-success/60 shadow-lg hover:-translate-y-0.5"
                                : "border-2 border-[#7C4D2B] shadow-md hover:-translate-y-0.5",
                              !isUnlocked && !canUnlockMore && "opacity-80",
                            )}
                          >
                            {isUnlocked ? (
                              /* Unlocked: Real Story Cover exactly as in the app */
                              <div className="relative aspect-[3/4] w-full bg-card">
                                <StoryCover
                                  id={story.id}
                                  title={story.title}
                                  level={story.level}
                                  alt={story.arabicTitle || story.title}
                                  lang={lang}
                                  uiLang={prefs.uiLang}
                                  variant="compact"
                                  className="h-full w-full rounded-none object-cover"
                                />
                                {/* Completion badge */}
                                {prog ? (
                                  <div className="absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 rounded-full bg-success px-1.5 py-0.5 text-[9.5px] font-extrabold text-white shadow">
                                    <CheckCircle2 className="size-3" />
                                    <span className="tabular-nums">{prog.bestScore}/{prog.total}</span>
                                  </div>
                                ) : (
                                  <div className="absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 rounded-full bg-primary px-1.5 py-0.5 text-[9.5px] font-extrabold text-primary-foreground shadow">
                                    <span>مفتوحة</span>
                                  </div>
                                )}
                              </div>
                            ) : (
                              /* Locked: Rich Brown / Espresso Sealed Story Node */
                              <div
                                className="relative flex aspect-[3/4] w-full flex-col items-center justify-between p-2.5 text-center"
                                style={{
                                  background:
                                    "linear-gradient(160deg, #7B4E2D 0%, #58351D 48%, #3B2212 100%)",
                                }}
                              >
                                {/* Book spine crease */}
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-y-0 right-2 w-[3px] bg-black/25 shadow-[1px_0_0_rgba(255,220,180,0.12)]"
                                />
                                <span
                                  dir="ltr"
                                  className="relative z-10 self-start rounded-md bg-black/30 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#F3D5B5]"
                                >
                                  {levelCode}
                                </span>

                                <div className="relative z-10 flex flex-col items-center gap-1.5">
                                  <div className="grid size-10 place-items-center rounded-full border border-[#D4A373]/50 bg-[#2C180C]/65 text-[#F6D5A9] shadow-inner transition group-hover:scale-105 sm:size-12">
                                    <Lock className="size-4 sm:size-5" />
                                  </div>
                                </div>

                                <div className="relative z-10 inline-flex items-center gap-1 rounded-full border border-[#D4A373]/45 bg-[#2A170C]/80 px-2 py-0.5 text-[10px] font-extrabold text-[#F8DCB8] tabular-nums shadow">
                                  <KeyRound className="size-2.5 text-[#F2B84B]" />
                                  <span>{STORY_PATH_KEY_COST} مفاتيح</span>
                                </div>
                              </div>
                            )}
                          </button>

                          {/* Story Title + Stars below node */}
                          <div className="mt-2 w-full px-0.5 text-center">
                            <p
                              className={cn(
                                "line-clamp-2 text-[11px] font-extrabold leading-snug sm:text-xs",
                                isUnlocked ? "text-foreground" : "text-[#6D472B] dark:text-[#C79F79]",
                              )}
                            >
                              {story.arabicTitle || story.title}
                            </p>
                            {prog ? (
                              <div className="mt-0.5 flex items-center justify-center gap-0.5">
                                {[1, 2, 3].map((st) => (
                                  <Star
                                    key={st}
                                    className={cn(
                                      "size-3",
                                      st <= prog.stars
                                        ? "fill-amber-400 text-amber-500"
                                        : "text-muted-foreground/30",
                                    )}
                                  />
                                ))}
                              </div>
                            ) : isUnlocked ? (
                              <div className="mt-1 flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => navigate(`/story/${story.id}?from=story-path`)}
                                  className="rounded-lg bg-secondary px-2 py-0.5 text-[10px] font-bold text-foreground hover:bg-secondary/80"
                                >
                                  اقرأ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/stories-path/${story.id}/quiz`)}
                                  className="rounded-lg bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground hover:bg-primary/90"
                                >
                                  اختبر
                                </button>
                              </div>
                            ) : (
                              <p className="mt-0.5 text-[10px] font-semibold text-muted-foreground">
                                مغلقة · {levelCode}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Subtle vertical connector linking rows into a single continuous path */}
                  {hasNextRow && (
                    <div
                      aria-hidden="true"
                      className="flex h-7 items-center justify-center"
                    >
                      <div className="h-full w-1.5 rounded-full bg-gradient-to-b from-[#6B4A33] to-[#4B3120] opacity-75" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Unlocked Story Action Modal (Read or Direct 30-Word Quiz) */}
      {selectedUnlockedStory && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[80] flex items-end justify-center bg-background/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setSelectedUnlockedStory(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="surface w-full max-w-sm rounded-t-3xl border border-border bg-card p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center gap-3">
              <div className="w-16 shrink-0 overflow-hidden rounded-xl shadow">
                <StoryCover
                  id={selectedUnlockedStory.id}
                  title={selectedUnlockedStory.title}
                  level={selectedUnlockedStory.level}
                  alt={selectedUnlockedStory.arabicTitle || selectedUnlockedStory.title}
                  lang={lang}
                  uiLang={prefs.uiLang}
                  variant="compact"
                  className="aspect-[3/4] w-full rounded-none object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <span className="inline-flex rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-bold text-success">
                  {progressByStory[selectedUnlockedStory.id] ? "مكتملة" : "قصة مفتوحة"}
                </span>
                <h2 className="text-sm font-extrabold leading-snug text-foreground">
                  {selectedUnlockedStory.arabicTitle || selectedUnlockedStory.title}
                </h2>
                <p dir="auto" className="truncate text-xs text-muted-foreground">
                  {selectedUnlockedStory.title}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const sid = selectedUnlockedStory.id;
                  setSelectedUnlockedStory(null);
                  navigate(`/story/${sid}?from=story-path`);
                }}
                className="h-11 gap-1.5 rounded-xl text-xs font-extrabold"
              >
                <BookOpen className="size-4" />
                <span>اقرأ القصة</span>
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const sid = selectedUnlockedStory.id;
                  setSelectedUnlockedStory(null);
                  navigate(`/stories-path/${sid}/quiz`);
                }}
                className="h-11 gap-1.5 rounded-xl text-xs font-extrabold"
              >
                <PlayCircle className="size-4" />
                <span>اختبار 30 كلمة</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Unlock Confirmation Modal (4 Keys) */}
      {pendingStory && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[80] flex items-end justify-center bg-background/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setPendingStory(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="فتح القصة بأربع مفاتيح"
            onClick={(e) => e.stopPropagation()}
            className="surface w-full max-w-sm rounded-t-3xl border border-[#8B5E34]/40 bg-card p-5 shadow-2xl sm:rounded-3xl"
          >
            <div
              className="mx-auto grid size-14 place-items-center rounded-2xl text-[#F8DCB8] shadow-inner"
              style={{
                background: "linear-gradient(155deg, #7B4E2D 0%, #3E2413 100%)",
              }}
            >
              <KeyRound className="size-6 text-[#F2B84B]" />
            </div>
            <h2 className="mt-3 text-center text-base font-extrabold text-foreground">
              فتح القصة بـ {STORY_PATH_KEY_COST} مفاتيح
            </h2>
            <p className="mt-1.5 text-center text-xs leading-relaxed text-muted-foreground">
              «{pendingStory.arabicTitle || pendingStory.title}» — بعد فتحها سيظهر غلافها الحقيقي وتبقى مفتوحة لك للقراءة والاختبار (30 كلمة وجمل القصة).
            </p>

            <div className="mt-3 flex items-center justify-between rounded-xl bg-muted/70 px-3.5 py-2 text-xs">
              <span className="text-muted-foreground">رصيدك الحالي</span>
              <span className="font-extrabold text-foreground tabular-nums">
                {stageKeys.keys} مفتاح
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={() => handleConfirmUnlock("quiz")}
                  disabled={stageKeys.keys < STORY_PATH_KEY_COST}
                  className="h-11 flex-1 gap-1.5 rounded-xl text-xs font-extrabold"
                >
                  <PlayCircle className="size-4" />
                  <span>فتح واختبر ({STORY_PATH_KEY_COST})</span>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleConfirmUnlock("read")}
                  disabled={stageKeys.keys < STORY_PATH_KEY_COST}
                  className="h-11 flex-1 gap-1.5 rounded-xl text-xs font-extrabold"
                >
                  <BookOpen className="size-4" />
                  <span>فتح واقرأ</span>
                </Button>
              </div>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPendingStory(null)}
                className="h-9 w-full rounded-xl text-xs font-bold text-muted-foreground"
              >
                إلغاء
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Max 2 Uncompleted Stories Limit Modal */}
      {showLimitNotice && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[80] flex items-end justify-center bg-background/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setShowLimitNotice(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="surface w-full max-w-sm rounded-t-3xl border border-amber-500/40 bg-card p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <AlertCircle className="size-6" />
            </div>
            <h2 className="mt-3 text-center text-base font-extrabold text-foreground">
              أكمل قصة واحدة أولاً
            </h2>
            <p className="mt-1.5 text-center text-xs leading-relaxed text-muted-foreground">
              مثل مسار التعلم تماماً: لديك قصتان مفتوحتان لم تُكمل اختبارهما بعد. أكمل اختبار إحداهما أولاً لتتمكن من فتح قصة ثالثة.
            </p>
            <div className="mt-4 space-y-2">
              {uncompletedUnlockedIds.slice(0, 2).map((sid) => {
                const st = (storiesQ.data ?? []).find((x) => x.id === sid);
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => {
                      setShowLimitNotice(false);
                      navigate(`/stories-path/${sid}/quiz`);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-primary/30 bg-primary/8 px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-primary/15"
                  >
                    <span className="truncate">{st?.arabicTitle || st?.title || `قصة #${sid}`}</span>
                    <span className="shrink-0 text-primary">أكمل الاختبار ←</span>
                  </button>
                );
              })}
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowLimitNotice(false)}
                className="h-10 w-full rounded-xl text-xs font-bold"
              >
                حسناً
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
