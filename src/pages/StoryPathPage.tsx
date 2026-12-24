import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  ChevronRight,
  KeyRound,
  Lock,
  PlayCircle,
  Search,
  Sparkles,
  Star,
  Unlock,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { StoryCover } from "../components/StoryCover";
import { Button } from "../components/ui/button";
import { getLangInfo, getLocalizedLangName, usePrefs } from "../lib/prefs";
import { storiesQuery, type StorySummary } from "../lib/queries";
import { useStageKeys } from "../lib/stageKeys";
import { STORY_PATH_KEY_COST, useStoryPathState } from "../lib/storyPath";
import { cn } from "../lib/utils";

const LEVEL_CODES = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export function StoryPathPage() {
  const [prefs] = usePrefs();
  const navigate = useNavigate();
  const lang = prefs.active;
  const langInfo = getLangInfo(lang);
  const langName = getLocalizedLangName(lang, prefs.uiLang);

  const stageKeys = useStageKeys();
  const { unlockedSet, progressByStory, unlock } = useStoryPathState(lang);

  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState(-1);
  const [pendingStory, setPendingStory] = useState<{
    story: StorySummary;
    action: "read" | "quiz";
  } | null>(null);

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

  const completedCount = Object.keys(progressByStory).length;

  const handleOpenAction = (story: StorySummary, action: "read" | "quiz") => {
    if (unlockedSet.has(story.id)) {
      if (action === "read") {
        navigate(`/story/${story.id}?from=story-path`);
      } else {
        navigate(`/stories-path/${story.id}/quiz`);
      }
      return;
    }
    setPendingStory({ story, action });
  };

  const handleConfirmUnlock = () => {
    if (!pendingStory) return;
    const res = unlock(pendingStory.story.id);
    if (!res.ok) {
      toast.error(
        `تحتاج ${STORY_PATH_KEY_COST} مفاتيح لفتح القصة (لديك حالياً ${res.keys} مفتاحاً)`,
      );
      return;
    }
    const { story, action } = pendingStory;
    setPendingStory(null);
    if (!res.alreadyUnlocked) {
      toast.success(`تم فتح "${story.arabicTitle || story.title}" بـ ${STORY_PATH_KEY_COST} مفاتيح!`);
    }
    if (action === "read") {
      navigate(`/story/${story.id}?from=story-path`);
    } else {
      navigate(`/stories-path/${story.id}/quiz`);
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-20 pt-5 sm:px-5">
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
              {langInfo.flag} {langName} · اقرأ القصة أو اختبر كلماتها مباشرة
            </p>
          </div>
        </div>

        <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-reward/40 bg-reward/12 px-3 py-1.5 text-xs font-extrabold text-reward tabular-nums">
          <KeyRound className="size-3.5" />
          <span>{stageKeys.keys}</span>
        </div>
      </header>

      {/* Info Banner */}
      <section className="surface mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/[0.04] p-3.5">
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
            <Sparkles className="size-3.5 text-primary" />
            <span>كل قصة تُفتح بـ {STORY_PATH_KEY_COST} مفاتيح (وليس 3)</span>
          </p>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            اختر أي قصة أو رواية لقراءتها أو للدخول مباشرةً إلى شرح أهم كلماتها (10–30 كلمة) واختبارها.
          </p>
        </div>
        <div className="shrink-0 rounded-xl bg-background px-3 py-1.5 text-center shadow-xs">
          <p className="font-display text-sm font-extrabold text-primary tabular-nums">
            {completedCount}
          </p>
          <p className="text-[10px] text-muted-foreground">مُختبرة</p>
        </div>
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

      {/* Story List */}
      <section className="mt-4 space-y-3">
        {storiesQ.isPending ? (
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="surface rounded-2xl p-8 text-center">
            <p className="text-sm font-bold text-foreground">لا توجد قصص مطابقة</p>
            <p className="mt-1 text-xs text-muted-foreground">جرّب تغيير البحث أو المستوى</p>
          </div>
        ) : (
          filtered.map((story) => {
            const isUnlocked = unlockedSet.has(story.id);
            const prog = progressByStory[story.id];
            const levelCode = LEVEL_CODES[Math.max(0, Math.min(5, story.level))];

            return (
              <article
                key={story.id}
                className={cn(
                  "surface overflow-hidden rounded-2xl border p-3 transition",
                  isUnlocked ? "border-success/35 bg-card" : "border-border bg-card/90",
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="relative w-[68px] shrink-0">
                    <StoryCover
                      id={story.id}
                      title={story.title}
                      level={story.level}
                      alt={story.arabicTitle || story.title}
                      lang={lang}
                      uiLang={prefs.uiLang}
                      variant="compact"
                      className="w-full rounded-xl"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        dir="ltr"
                        className="rounded-md bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary"
                      >
                        {levelCode}
                      </span>
                      <span className="text-[10.5px] text-muted-foreground tabular-nums">
                        {story.wordCount} كلمة
                      </span>
                      {isUnlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-bold text-success">
                          <Unlock className="size-2.5" />
                          مفتوحة
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-reward/15 px-2 py-0.5 text-[10px] font-bold text-reward">
                          <KeyRound className="size-2.5" />
                          {STORY_PATH_KEY_COST} مفاتيح
                        </span>
                      )}
                      {prog && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-foreground tabular-nums">
                          {Array.from({ length: prog.stars }).map((_, i) => (
                            <Star key={i} className="size-2.5 fill-amber-500 text-amber-500" />
                          ))}
                          <span className="ms-1">
                            {prog.bestScore}/{prog.total}
                          </span>
                        </span>
                      )}
                    </div>

                    <div>
                      <h2 className="truncate text-sm font-extrabold text-foreground">
                        {story.arabicTitle || story.title}
                      </h2>
                      <p dir="auto" className="truncate text-xs text-muted-foreground">
                        {story.title}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={isUnlocked ? "secondary" : "outline"}
                        onClick={() => handleOpenAction(story, "read")}
                        className="h-9 flex-1 gap-1.5 rounded-xl text-xs font-bold"
                      >
                        {isUnlocked ? (
                          <BookOpen className="size-3.5" />
                        ) : (
                          <Lock className="size-3.5 text-reward" />
                        )}
                        <span>اقرأ القصة</span>
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleOpenAction(story, "quiz")}
                        className="h-9 flex-1 gap-1.5 rounded-xl text-xs font-bold"
                      >
                        <PlayCircle className="size-3.5" />
                        <span>{isUnlocked ? "اختبر مباشرة" : `افتح واختبر (${STORY_PATH_KEY_COST})`}</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>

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
            className="surface w-full max-w-sm rounded-t-3xl border border-border bg-card p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-reward/15 text-reward">
              <KeyRound className="size-6" />
            </div>
            <h2 className="mt-3 text-center text-base font-extrabold text-foreground">
              فتح القصة بـ {STORY_PATH_KEY_COST} مفاتيح
            </h2>
            <p className="mt-1.5 text-center text-xs leading-relaxed text-muted-foreground">
              «{pendingStory.story.arabicTitle || pendingStory.story.title}» — بعد فتحها مرة واحدة تبقى مفتوحة لك دائماً للقراءة والاختبار في أي وقت.
            </p>

            <div className="mt-3 flex items-center justify-between rounded-xl bg-muted/70 px-3.5 py-2 text-xs">
              <span className="text-muted-foreground">رصيدك الحالي</span>
              <span className="font-extrabold text-foreground tabular-nums">
                {stageKeys.keys} مفتاح
              </span>
            </div>

            <div className="mt-4 flex gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setPendingStory(null)}
                className="h-11 flex-1 rounded-xl text-xs font-bold"
              >
                إلغاء
              </Button>
              <Button
                type="button"
                onClick={handleConfirmUnlock}
                disabled={stageKeys.keys < STORY_PATH_KEY_COST}
                className="h-11 flex-1 gap-1.5 rounded-xl text-xs font-bold"
              >
                <KeyRound className="size-3.5" />
                <span>
                  {stageKeys.keys < STORY_PATH_KEY_COST
                    ? "مفاتيح غير كافية"
                    : `فتح (${STORY_PATH_KEY_COST} مفاتيح)`}
                </span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
