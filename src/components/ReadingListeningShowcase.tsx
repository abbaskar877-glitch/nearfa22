import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { getLocalizedCefrLevel, parseNode, usePathProgress } from "../lib/path";
import { usePrefs } from "../lib/prefs";
import { podcastsListQuery, storiesQuery } from "../lib/queries";
import { prefetchRoute } from "../lib/routePrefetch";
import { STORY_PATH_KEY_COST, useStoryPathState } from "../lib/storyPath";
import { cn } from "../lib/utils";
import { AudioCover } from "./AudioCover";
import { CartoonsHeroArtwork } from "./CartoonsHeroArtwork";
import { AnimationHeroArtwork } from "./AnimationHeroArtwork";
import { PodcastCapsulePlayer } from "./PodcastCapsulePlayer";
import { StoryCapsulePlayer } from "./StoryCapsulePlayer";
import { StoryCover } from "./StoryCover";

export function ReadingListeningShowcase({
  className,
  showSectionHeading = false,
}: {
  className?: string;
  showSectionHeading?: boolean;
}) {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";

  const { progress } = usePathProgress(prefs.active);
  const nodeInfo = parseNode(Math.min(progress.next, 935));
  const userPathLevel = nodeInfo.level;
  const levelInfo = getLocalizedCefrLevel(userPathLevel, prefs.uiLang);

  const { unlockedSet: storyUnlockedSet, progressByStory: storyProgressById } =
    useStoryPathState(prefs.active);

  const storiesLevelQ = useQuery({
    ...storiesQuery(prefs.active, userPathLevel, ""),
    staleTime: 5 * 60_000,
  });
  const storiesFallbackQ = useQuery({
    ...storiesQuery(prefs.active, -1, ""),
    enabled: !storiesLevelQ.isPending && (storiesLevelQ.data?.length ?? 0) === 0,
    staleTime: 5 * 60_000,
  });
  const storiesQ =
    (storiesLevelQ.data?.length ?? 0) > 0 ? storiesLevelQ : storiesFallbackQ;

  const featuredStories = useMemo(
    () => (storiesQ.data ?? []).slice(0, 12),
    [storiesQ.data],
  );

  const podcastsLevelQ = useQuery({
    ...podcastsListQuery(userPathLevel, "", 0, 20, prefs.active, prefs.uiLang),
    staleTime: 5 * 60_000,
  });
  const podcastsFallbackQ = useQuery({
    ...podcastsListQuery(-1, "", 0, 20, prefs.active, prefs.uiLang),
    enabled:
      !podcastsLevelQ.isPending && (podcastsLevelQ.data?.items?.length ?? 0) === 0,
    staleTime: 5 * 60_000,
  });
  const podcastsQ =
    (podcastsLevelQ.data?.items?.length ?? 0) > 0
      ? podcastsLevelQ
      : podcastsFallbackQ;

  const podcastPool = useMemo(
    () => podcastsQ.data?.items ?? [],
    [podcastsQ.data?.items],
  );
  const featuredPodcasts = useMemo(
    () => podcastPool.slice(0, 10),
    [podcastPool],
  );

  return (
    <div dir={isAr ? "rtl" : "ltr"} className={cn("space-y-6", className)}>
      {showSectionHeading && (
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[17px] font-extrabold text-foreground">
            {isAr ? "قراءة واستماع" : "Reading & Listening"}
          </h2>
          <Link
            to="/reading-listening"
            onMouseEnter={() => prefetchRoute("/reading-listening")}
            onTouchStart={() => prefetchRoute("/reading-listening")}
            className="text-xs font-bold text-primary hover:underline"
          >
            {isAr ? "عرض الكل" : "See all"}
          </Link>
        </div>
      )}

      {/* 1. Cartoon Clips — exact HomePage Cartoons hero artwork ONLY */}
      <section aria-label={isAr ? "المقاطع الكرتونية" : "Cartoon Clips"}>
        <div className="mb-2.5 flex items-center justify-between px-0.5">
          <h3 className="font-display text-[15px] font-extrabold text-[#3B2518]">
            {isAr ? "المقاطع الكرتونية" : "Cartoon Clips"}
          </h3>
          <Link
            to="/cartoons"
            onMouseEnter={() => prefetchRoute("/cartoons")}
            className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-[#755B4A] transition hover:text-[#3B2518]"
          >
            <span>{isAr ? "عرض الكل" : "See all"}</span>
            <ChevronLeft className="size-3.5" />
          </Link>
        </div>
        <CartoonsHeroArtwork isAr={isAr} />
      </section>

      {/* 1b. Developer-Only Animation Clips — standalone section directly under Cartoon Clips */}
      {isDev && (
        <section aria-label={isAr ? "تعلم عن طريق الانميشن" : "Learn with Animation"}>
          <div className="mb-2.5 flex items-center justify-between px-0.5">
            <h3 className="font-display text-[15px] font-extrabold text-[#3B2518]">
              {isAr ? "تعلم عن طريق الانميشن" : "Learn with Animation"}
            </h3>
            <Link
              to="/animation"
              onMouseEnter={() => prefetchRoute("/animation")}
              className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-[#755B4A] transition hover:text-[#3B2518]"
            >
              <span>{isAr ? "عرض الكل" : "See all"}</span>
              <ChevronLeft className="size-3.5" />
            </Link>
          </div>
          <AnimationHeroArtwork isAr={isAr} />
        </section>
      )}

      {/* 2. Stories Shelf + Live Story Listening Capsule Player (NO 5-min/short-sec clips!) */}
      <section
        aria-label={isAr ? "القصص واستماع القصة" : "Stories & Listening"}
        className="space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-[15px] font-extrabold text-[#3B2518]">
              {isAr ? "القصص واستماع القصة" : "Stories & Listening"}
            </h3>
            <span
              dir="ltr"
              className="glass-pill rounded-full border border-[#9E6E46]/35 bg-[#F7F1E3] px-2 py-0.5 font-display text-[10px] font-bold tracking-wide text-[#4A3222] dark:text-[#FFF6E5]"
            >
              {levelInfo.code}
            </span>
          </div>
          <Link
            to="/stories"
            onMouseEnter={() => prefetchRoute("/stories")}
            className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-[#755B4A] transition hover:text-[#3B2518]"
          >
            <span>{isAr ? "عرض الكل" : "See all"}</span>
            <ChevronLeft className="size-3.5" />
          </Link>
        </div>

        {storiesQ.isPending ? (
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="aspect-[3/4] w-[114px] shrink-0 animate-pulse rounded-xl bg-[#E8DDCB] sm:w-[124px]"
              />
            ))}
          </div>
        ) : featuredStories.length > 0 ? (
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2 pt-0.5">
            {featuredStories.map((story, idx) => {
              const isUnlocked =
                isDev ||
                storyUnlockedSet.has(story.id) ||
                Boolean(storyProgressById[story.id]);
              return (
                <Link
                  key={story.id}
                  to={`/story/${story.id}`}
                  onMouseEnter={() => prefetchRoute(`/story/${story.id}`)}
                  className="group relative shrink-0 rounded-xl transition hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <StoryCover
                    id={story.id}
                    title={story.title}
                    level={story.level}
                    alt={story.arabicTitle || story.title}
                    lang={prefs.active}
                    uiLang={prefs.uiLang}
                    wordCount={story.wordCount}
                    parts={story.parts}
                    variant="card"
                    size="sm"
                    className={cn(
                      "w-[114px] shadow-[0_10px_22px_-12px_rgba(59,37,24,0.45)] sm:w-[124px]",
                      !isUnlocked && "brightness-[0.72] saturate-[0.55]",
                    )}
                  />
                  {!isUnlocked ? (
                    <span
                      aria-label={`مقفولة (${STORY_PATH_KEY_COST} مفاتيح)`}
                      className="pointer-events-none absolute right-2 top-2 z-20 inline-flex items-center gap-0.5 rounded-full bg-[#3A2212]/90 px-1.5 py-0.5 text-[9.5px] font-bold text-[#FAF6EE] shadow-sm"
                    >
                      <Lock className="size-2.5" />
                      <span>{STORY_PATH_KEY_COST}</span>
                    </span>
                  ) : idx === 0 ? (
                    <span
                      dir="ltr"
                      className="pointer-events-none absolute left-2 top-2 z-20 rounded-full bg-[#4A3222] px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-[#FAF6EE] shadow-sm"
                    >
                      +25 XP
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ) : (
          <Link
            to="/stories"
            className="flex min-h-[68px] items-center justify-between rounded-[16px] border border-[#9E6E46]/30 bg-[#F7F1E3] px-4 py-3 text-[#3B2518] transition hover:border-[#9E6E46]/60"
          >
            <div>
              <p className="text-xs font-extrabold">مكتبة القصص والروايات</p>
              <p className="mt-0.5 text-[11px] text-[#755B4A]">
                قصص متدرجة بالصوت والترجمة
              </p>
            </div>
            <ChevronLeft className="size-4 text-[#9E6E46]" />
          </Link>
        )}

        {/* Live Story Listening Capsule Player directly embedded */}
        {featuredStories.length > 0 && (
          <StoryCapsulePlayer
            stories={featuredStories}
            userLevel={userPathLevel}
            lang={prefs.active}
            uiLang={prefs.uiLang}
          />
        )}
      </section>

      {/* 3. Podcasts Shelf + Live Podcast Capsule Player */}
      <section aria-label={isAr ? "البودكاست" : "Podcasts"} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-[15px] font-extrabold text-[#3B2518]">
              {isAr ? "البودكاست" : "Podcasts"}
            </h3>
            <span
              dir="ltr"
              className="rounded-full border border-[#9E6E46]/35 bg-[#F7F1E3] px-2 py-0.5 font-display text-[10px] font-bold tracking-wide text-[#4A3222]"
            >
              {levelInfo.code}
            </span>
          </div>
          <Link
            to="/podcasts"
            onMouseEnter={() => prefetchRoute("/podcasts")}
            className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-[#755B4A] transition hover:text-[#3B2518]"
          >
            <span>{isAr ? "عرض الكل" : "See all"}</span>
            <ChevronLeft className="size-3.5" />
          </Link>
        </div>

        {podcastsQ.isPending ? (
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="aspect-[3/4] w-[116px] shrink-0 animate-pulse rounded-[8px] bg-[#E8DDCB] sm:w-[126px]"
              />
            ))}
          </div>
        ) : featuredPodcasts.length > 0 ? (
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
            {featuredPodcasts.map((ep) => (
              <Link
                key={ep.id}
                to={`/podcasts/${ep.id}`}
                onMouseEnter={() => prefetchRoute(`/podcasts/${ep.id}`)}
                className="group shrink-0 rounded-[8px] transition hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <AudioCover
                  id={ep.id}
                  title={ep.title}
                  arabicTitle={ep.arabicTitle}
                  cefrCode={ep.cefrCode}
                  episodeNumber={ep.episodeNumber}
                  durationSec={ep.durationSec}
                  uiLang={prefs.uiLang}
                  variant="card"
                  size="sm"
                  className="w-[116px] shadow-[0_10px_22px_-12px_rgba(59,37,24,0.45)] sm:w-[126px]"
                />
              </Link>
            ))}
          </div>
        ) : (
          <Link
            to="/podcasts"
            className="flex min-h-[68px] items-center justify-between rounded-[16px] border border-[#9E6E46]/30 bg-[#F7F1E3] px-4 py-3 text-[#3B2518] transition hover:border-[#9E6E46]/60"
          >
            <div>
              <p className="text-xs font-extrabold">البودكاست الصوتي</p>
              <p className="mt-0.5 text-[11px] text-[#755B4A]">
                180 حلقة صوتية متدرجة
              </p>
            </div>
            <ChevronLeft className="size-4 text-[#9E6E46]" />
          </Link>
        )}

        {podcastPool.length > 0 && (
          <PodcastCapsulePlayer
            episodes={podcastPool}
            userLevel={userPathLevel}
            lang={prefs.active}
            uiLang={prefs.uiLang}
          />
        )}
      </section>
    </div>
  );
}
