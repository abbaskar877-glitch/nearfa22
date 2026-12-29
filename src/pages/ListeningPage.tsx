import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Headphones, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { StoryCapsulePlayer } from "../components/StoryCapsulePlayer";
import { StoryCover } from "../components/StoryCover";
import { Button } from "../components/ui/button";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { parseNode, usePathProgress } from "../lib/path";
import { getLangInfo, getLocalizedLangName, usePrefs } from "../lib/prefs";
import { storiesQuery } from "../lib/queries";
import { prefetchRoute } from "../lib/routePrefetch";
import { STORY_PATH_KEY_COST, useStoryPathState } from "../lib/storyPath";
import { cn } from "../lib/utils";

const LEVEL_TABS = [
  { id: -1, label: "الكل" },
  { id: 0, label: "A1" },
  { id: 1, label: "A2" },
  { id: 2, label: "B1" },
  { id: 3, label: "B2" },
  { id: 4, label: "C1" },
  { id: 5, label: "C2" },
] as const;

/**
 * Story Listening Hub — replaces the removed 5-minute and short-second clips
 * with the real interactive StoryCapsulePlayer and graded story library.
 */
export function ListeningPage() {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const uiLang = prefs.uiLang || "ar";
  const langInfo = getLangInfo(lang);
  const localizedLangName = getLocalizedLangName(lang, uiLang);

  const { progress } = usePathProgress(lang);
  const userPathLevel = parseNode(Math.min(progress.next, 935)).level;
  const { unlockedSet, progressByStory } = useStoryPathState(lang);

  const [level, setLevel] = useState<number>(-1);

  const query = useQuery({
    ...storiesQuery(lang, level, ""),
    staleTime: 5 * 60_000,
  });

  const stories = useMemo(() => query.data ?? [], [query.data]);

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-2xl px-4 pb-24 pt-4 sm:px-6"
    >
      <header className="mb-4 flex items-center gap-3">
        <Button
          asChild
          variant="secondary"
          size="icon"
          className="size-10 shrink-0 rounded-full"
        >
          <Link to="/reading-listening" aria-label="رجوع">
            <ChevronRight className="size-4" />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-extrabold text-[#3B2518] sm:text-xl">
            استماع القصص · {langInfo.flag} {localizedLangName}
          </h1>
          <p className="text-xs text-[#755B4A]">
            استمع للقصص المتدرجة مباشرة مع الترجمة التفاعلية
          </p>
        </div>
      </header>

      <nav
        aria-label="مستويات القصص"
        className="no-scrollbar mb-4 flex items-center gap-1.5 overflow-x-auto pb-0.5"
      >
        {LEVEL_TABS.map((tab) => {
          const active = level === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => setLevel(tab.id)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center rounded-xl px-3.5 text-xs font-bold transition whitespace-nowrap",
                active
                  ? "bg-[#3D2314] text-[#FAF5EB] shadow-xs"
                  : "border border-[#9E6E46]/30 bg-[#F7F1E3] text-[#5C402C] hover:bg-[#EFE6D3]",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {stories.length > 0 && (
        <div className="mb-5">
          <StoryCapsulePlayer
            stories={stories.slice(0, 14)}
            userLevel={level >= 0 ? level : userPathLevel}
            lang={lang}
            uiLang={uiLang}
          />
        </div>
      )}

      {query.isPending ? (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="aspect-[3/4] w-full animate-pulse rounded-xl bg-[#E8DDCB]"
            />
          ))}
        </div>
      ) : stories.length > 0 ? (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {stories.slice(0, 32).map((story) => {
            const isUnlocked =
              isDev ||
              unlockedSet.has(story.id) ||
              Boolean(progressByStory[story.id]);
            return (
              <Link
                key={story.id}
                to={`/story/${story.id}`}
                onMouseEnter={() => prefetchRoute(`/story/${story.id}`)}
                className="group relative block rounded-xl transition hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <StoryCover
                  id={story.id}
                  title={story.title}
                  level={story.level}
                  alt={story.arabicTitle || story.title}
                  lang={lang}
                  uiLang={uiLang}
                  wordCount={story.wordCount}
                  parts={story.parts}
                  variant="card"
                  size="sm"
                  className={cn(
                    "w-full shadow-[0_10px_22px_-12px_rgba(59,37,24,0.45)]",
                    !isUnlocked && "brightness-[0.72] saturate-[0.55]",
                  )}
                />
                {!isUnlocked && (
                  <span
                    aria-label={`مقفولة (${STORY_PATH_KEY_COST} مفاتيح)`}
                    className="pointer-events-none absolute right-2 top-2 z-20 inline-flex items-center gap-0.5 rounded-full bg-[#3A2212]/90 px-1.5 py-0.5 text-[9.5px] font-bold text-[#FAF6EE] shadow-sm"
                  >
                    <Lock className="size-2.5" />
                    <span>{STORY_PATH_KEY_COST}</span>
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="py-16 text-center">
          <Headphones className="mx-auto size-7 text-[#9E6E46]" />
          <p className="mt-2 text-sm font-bold text-[#3B2518]">
            لا توجد قصص في هذا المستوى حالياً
          </p>
        </div>
      )}
    </main>
  );
}
