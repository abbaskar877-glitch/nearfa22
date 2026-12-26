import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { RealCartoonVideoPlayer } from "../components/RealCartoonVideoPlayer";
import { Button } from "../components/ui/button";
import { getTodayDateKey } from "../lib/analytics";
import { buildUnifiedEpisodeTimeline } from "../lib/cartoons";
import { markDailyRoutineStep } from "../lib/dailyRoutine";
import { recordGoalActivity } from "../lib/goals";
import { emitNiEvent } from "../lib/niCompanion";
import { scopedStorageKey, usePrefs } from "../lib/prefs";
import { listeningEpisodeQuery } from "../lib/queries";
import { recordStudyActivity } from "../lib/studyActivity";

export function ListeningPlayerPage() {
  return <ListeningPlayerPageInner />;
}

function ListeningPlayerPageInner() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialAutoPlay = Boolean((location.state as { autoPlay?: boolean } | null)?.autoPlay);
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const uiLang = prefs.uiLang || "ar";
  const query = useQuery(listeningEpisodeQuery(id, lang, uiLang));
  const episode = query.data;

  const [showTranslation, setShowTranslation] = useState(true);
  const [showPronunciation, setShowPronunciation] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);

  const storageKey = scopedStorageKey(`lugha-listening-v1-${id}`, lang);

  const timeline = useMemo(
    () => (episode ? buildUnifiedEpisodeTimeline(episode) : null),
    [episode],
  );

  const handleVideoEnded = useCallback(() => {
    if (!episode) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ completed: true }),
      );
      recordStudyActivity(lang);
      window.dispatchEvent(new Event("lugha-sync"));
    } catch {
      // ignore storage errors
    }
    markDailyRoutineStep("immersion", lang);
    recordGoalActivity(lang, { podcasts: 1, xp: 30 }, `listening:${id}:${getTodayDateKey()}`);
    emitNiEvent("stage_complete", "مقطع إستماع");
    if (autoAdvance && episode.nextId) {
      navigate(`/listening/${episode.nextId}`, { state: { autoPlay: true } });
    }
  }, [autoAdvance, episode, lang, navigate, storageKey]);

  if (query.isPending) {
    return (
      <main className="mx-auto min-h-screen max-w-2xl px-3 pb-10 pt-4 sm:px-5">
        <header className="flex items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 rounded-xl">
            <Link to="/listening" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 className="text-sm font-bold">إستماع</h1>
        </header>
        <div className="py-20 text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-3 border-primary border-t-transparent" />
          <p className="mt-3 text-xs text-muted-foreground">جارِ التحميل…</p>
        </div>
      </main>
    );
  }

  if (query.isError || !episode || !timeline) {
    return (
      <main className="mx-auto min-h-screen max-w-2xl px-3 pb-10 pt-4 sm:px-5">
        <header className="flex items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 rounded-xl">
            <Link to="/listening" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 className="text-sm font-bold">إستماع</h1>
        </header>
        <div className="py-16 text-center">
          <h2 className="text-base font-bold">المقطع غير موجود</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            لم يتم العثور على مقطع الاستماع المطلوب.
          </p>
          <Button asChild size="sm" className="mt-4 h-10 text-xs">
            <Link to="/listening">العودة لقسم إستماع</Link>
          </Button>
        </div>
      </main>
    );
  }

  const prevEpisodeId = episode.prevId ?? null;
  const nextEpisodeId = episode.nextId ?? null;

  return (
    <main className="mx-auto min-h-screen max-w-2xl pb-8 sm:px-4 sm:pt-4">
      <header className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-0">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-xl">
            <Link to="/listening" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 dir="auto" className="truncate text-sm font-semibold text-foreground sm:text-base">
            {episode.arabicTitle || episode.title}
          </h1>
        </div>

        {(prevEpisodeId || nextEpisodeId) && (
          <div className="flex shrink-0 items-center gap-1">
            {prevEpisodeId && (
              <Button asChild variant="ghost" size="icon" className="size-10 rounded-xl">
                <Link to={`/listening/${prevEpisodeId}`} aria-label="المقطع السابق">
                  <ChevronRight className="size-4" />
                </Link>
              </Button>
            )}
            {nextEpisodeId && (
              <Button asChild variant="ghost" size="icon" className="size-10 rounded-xl">
                <Link to={`/listening/${nextEpisodeId}`} aria-label="المقطع التالي">
                  <ChevronLeft className="size-4" />
                </Link>
              </Button>
            )}
          </div>
        )}
      </header>

      <RealCartoonVideoPlayer
        idKey={episode.id}
        lang={lang}
        episodeId={episode.id}
        titleAr={episode.arabicTitle || episode.title}
        seriesAr={episode.seriesAr}
        videoUrl=""
        posterUrl=""
        startSec={0}
        endSec={timeline.totalDurationSec}
        durationSec={timeline.totalDurationSec}
        segments={timeline.segments}
        lines={timeline.lines}
        hasSynthesizedLines={false}
        nativeAudioMatchesLang={false}
        mode="animated"
        scene={episode.scene}
        palette={episode.palette}
        characters={episode.characters}
        showTranslation={showTranslation}
        showPronunciation={showPronunciation}
        autoAdvance={autoAdvance}
        initialAutoPlay={initialAutoPlay}
        onToggleTranslation={() => setShowTranslation((v) => !v)}
        onTogglePronunciation={() => setShowPronunciation((v) => !v)}
        onToggleAutoAdvance={() => setAutoAdvance((v) => !v)}
        onRequestNextScene={() => {
          if (nextEpisodeId) {
            navigate(`/listening/${nextEpisodeId}`, { state: { autoPlay: true } });
          }
        }}
        onEnded={handleVideoEnded}
      />
    </main>
  );
}
