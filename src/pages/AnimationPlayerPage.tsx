import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Layers, LoaderCircle, Lock } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { RealCartoonVideoPlayer } from "../components/RealCartoonVideoPlayer";
import { Button } from "../components/ui/button";
import { getTodayDateKey } from "../lib/analytics";
import { animationEpisodeQuery, saveAnimationResume } from "../lib/animation";
import { useAuth } from "../lib/auth";
import {
  buildUnifiedEpisodeTimeline,
  formatDurationClock,
  type CartoonSeekRequest,
  type CartoonVideoPlayerState,
} from "../lib/cartoons";
import { useDevUserPreview } from "../lib/communityStories";
import { recordGoalActivity } from "../lib/goals";
import { usePrefs } from "../lib/prefs";
import { recordStudyActivity } from "../lib/studyActivity";
import { cn } from "../lib/utils";

export function AnimationPlayerPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, ready } = useAuth();
  const loading = !ready;
  const { isDev } = useDevUserPreview(user);
  const initialAutoPlay = Boolean((location.state as { autoPlay?: boolean } | null)?.autoPlay);
  const [prefs] = usePrefs();
  const uiLang = prefs.uiLang || "ar";

  const query = useQuery(animationEpisodeQuery(id, uiLang, !loading && isDev));
  const episode = query.data;

  const [showTranslation, setShowTranslation] = useState(true);
  const [showPronunciation, setShowPronunciation] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [seekRequest, setSeekRequest] = useState<CartoonSeekRequest | null>(null);

  useEffect(() => {
    setCurrentTimeSec(0);
    setSeekRequest(null);
  }, [id]);

  useEffect(() => {
    if (episode) {
      saveAnimationResume({ lastId: episode.id });
    }
  }, [episode]);

  const timeline = useMemo(
    () => (episode ? buildUnifiedEpisodeTimeline(episode) : null),
    [episode],
  );

  // Build scene switcher tabs synced to the virtual multi-scene timeline
  const sceneWindows = useMemo(() => {
    if (!episode || !timeline || !Array.isArray(episode.parts) || episode.parts.length === 0) {
      return [];
    }
    let cursor = 0;
    return episode.parts.map((part, idx) => {
      const seg = timeline.segments[idx];
      const dur = Math.max(
        1,
        seg?.duration || Number(part.durationSec) || Number(part.endSec) - Number(part.startSec) || 60,
      );
      const vStart = seg?.virtualStart ?? cursor;
      cursor = vStart + dur;
      return {
        idx,
        partNumber: part.partNumber || idx + 1,
        virtualStartSec: vStart,
        virtualEndSec: vStart + dur,
        durationSec: dur,
        lineCount: part.lines?.length ?? 0,
      };
    });
  }, [episode, timeline]);

  const activeSceneIdx = useMemo(() => {
    if (sceneWindows.length === 0) return 0;
    const found = sceneWindows.findIndex(
      (s) => currentTimeSec >= s.virtualStartSec && currentTimeSec < s.virtualEndSec,
    );
    if (found !== -1) return found;
    return currentTimeSec >= sceneWindows[sceneWindows.length - 1].virtualStartSec
      ? sceneWindows.length - 1
      : 0;
  }, [currentTimeSec, sceneWindows]);

  const handlePlayerStateChange = useCallback((state: CartoonVideoPlayerState) => {
    if (typeof state.currentTimeSec === "number") {
      setCurrentTimeSec(state.currentTimeSec);
    }
  }, []);

  const handleJumpToScene = useCallback((virtualStartSec: number) => {
    setSeekRequest({
      timeSec: virtualStartSec,
      autoPlay: true,
      nonce: Date.now() + Math.random(),
    });
  }, []);

  const handleVideoEnded = useCallback(() => {
    if (!episode) return;
    try {
      const doneIndices = episode.parts.map((_, i) => i);
      localStorage.setItem(
        `lugha-dev-anim-done-${episode.id}`,
        JSON.stringify({ completed: doneIndices }),
      );
      recordStudyActivity("en");
      window.dispatchEvent(new Event("lugha-sync"));
    } catch {
      // ignore storage errors
    }
    recordGoalActivity("en", { stories: 1, xp: 35 }, `anim:${id}:${getTodayDateKey()}`);
    if (autoAdvance && episode.nextId) {
      navigate(`/animation/${episode.nextId}`, { state: { autoPlay: true } });
    }
  }, [autoAdvance, episode, id, navigate]);

  if (loading) {
    return (
      <main className="mx-auto min-h-screen max-w-2xl px-4 pb-10 pt-20 text-center">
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
        <Button asChild size="sm" className="mt-5 h-10 rounded-xl px-5">
          <Link to="/">العودة للرئيسية</Link>
        </Button>
      </main>
    );
  }

  if (query.isPending) {
    return (
      <main className="mx-auto min-h-screen max-w-2xl px-3 pb-10 pt-4 sm:px-5">
        <header className="flex items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 rounded-xl">
            <Link to="/animation" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 className="text-sm font-bold">تعلم عن طريق الانميشن</h1>
        </header>
        <div className="py-20 text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-3 border-primary border-t-transparent" />
          <p className="mt-3 text-xs text-muted-foreground">جارِ تجهيز المشاهد والترجمة…</p>
        </div>
      </main>
    );
  }

  if (query.isError || !episode || !timeline) {
    const rawErr = query.error instanceof Error ? query.error.message : "";
    const isNotFound = !query.isError || rawErr.startsWith("HTTP_404");
    return (
      <main className="mx-auto min-h-screen max-w-2xl px-3 pb-10 pt-4 sm:px-5">
        <header className="flex items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 rounded-xl">
            <Link to="/animation" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 className="text-sm font-bold">تعلم عن طريق الانميشن</h1>
        </header>
        <div className="py-16 text-center">
          <h2 className="text-base font-bold">
            {isNotFound ? "المقطع غير موجود" : "تعذّر تحميل المقطع"}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {isNotFound
              ? "تعذّر العثور على هذا المقطع في مكتبة الأنميشن."
              : "تحقق من الاتصال أو أعد المحاولة."}
          </p>
          {rawErr && (
            <p dir="ltr" className="mt-2 font-mono text-[10.5px] text-muted-foreground/80">
              {rawErr.slice(0, 120)}
            </p>
          )}
          <div className="mt-4 flex items-center justify-center gap-2">
            {!isNotFound && (
              <Button size="sm" className="h-10 text-xs" onClick={() => void query.refetch()}>
                إعادة المحاولة
              </Button>
            )}
            <Button asChild variant={isNotFound ? "default" : "secondary"} size="sm" className="h-10 text-xs">
              <Link to="/animation">العودة لمكتبة الأنميشن</Link>
            </Button>
          </div>
        </div>
      </main>
    );
  }

  const prevEpisodeId = episode.prevId ?? null;
  const nextEpisodeId = episode.nextId ?? null;

  return (
    <main className="mx-auto min-h-screen max-w-2xl pb-8 sm:px-4 sm:pt-4">
      {/* Header */}
      <header className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-0">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-xl">
            <Link to="/animation" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 dir="auto" className="truncate text-sm font-semibold text-foreground sm:text-base">
              {episode.title}
            </h1>
            <p className="truncate text-[11px] text-muted-foreground">
              {episode.seriesAr} · {sceneWindows.length} مشاهد ·{" "}
              {formatDurationClock(timeline.totalDurationSec)}
            </p>
          </div>
        </div>

        {(prevEpisodeId || nextEpisodeId) && (
          <div className="flex shrink-0 items-center gap-1">
            {prevEpisodeId && (
              <Button asChild variant="ghost" size="icon" className="size-10 rounded-xl">
                <Link to={`/animation/${prevEpisodeId}`} aria-label="المقطع السابق">
                  <ChevronRight className="size-4" />
                </Link>
              </Button>
            )}
            {nextEpisodeId && (
              <Button asChild variant="ghost" size="icon" className="size-10 rounded-xl">
                <Link to={`/animation/${nextEpisodeId}`} aria-label="المقطع التالي">
                  <ChevronLeft className="size-4" />
                </Link>
              </Button>
            )}
          </div>
        )}
      </header>

      {/* Scene Switcher Bar */}
      {sceneWindows.length > 1 && (
        <nav
          aria-label="مشاهد الأنميشن"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-3 pb-2.5 sm:px-0"
        >
          <span className="inline-flex shrink-0 items-center gap-1 pl-1 text-[11px] font-medium text-muted-foreground">
            <Layers className="size-3.5" />
            المشاهد
          </span>
          {sceneWindows.map((scene) => {
            const isActive = scene.idx === activeSceneIdx;
            return (
              <button
                key={scene.partNumber}
                type="button"
                aria-current={isActive ? "true" : undefined}
                onClick={() => handleJumpToScene(scene.virtualStartSec)}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] transition whitespace-nowrap",
                  isActive
                    ? "border-primary bg-primary text-primary-foreground font-semibold"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                <span>مشهد {scene.partNumber}</span>
                <span dir="ltr" className="font-display text-[10px] tabular-nums opacity-80">
                  {formatDurationClock(scene.virtualStartSec)}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      <RealCartoonVideoPlayer
        idKey={episode.id}
        lang="en"
        episodeId={episode.id}
        proxySrcOverride={episode.signedStreamUrl}
        titleAr={episode.arabicTitle || episode.title}
        seriesAr={episode.seriesAr}
        videoUrl={episode.videoUrl}
        posterUrl={episode.posterUrl}
        startSec={timeline.segments[0]?.origStartSec ?? 0}
        endSec={
          timeline.segments[timeline.segments.length - 1]?.origEndSec ?? timeline.totalDurationSec
        }
        durationSec={timeline.totalDurationSec}
        segments={timeline.segments}
        lines={timeline.lines}
        hasSynthesizedLines={false}
        nativeAudioMatchesLang={true}
        mode="video"
        seekRequest={seekRequest}
        showTranslation={showTranslation}
        showPronunciation={showPronunciation}
        autoAdvance={autoAdvance}
        initialAutoPlay={initialAutoPlay}
        onToggleTranslation={() => setShowTranslation((v) => !v)}
        onTogglePronunciation={() => setShowPronunciation((v) => !v)}
        onToggleAutoAdvance={() => setAutoAdvance((v) => !v)}
        onStateChange={handlePlayerStateChange}
        onRequestNextScene={() => {
          if (nextEpisodeId) {
            navigate(`/animation/${nextEpisodeId}`, { state: { autoPlay: true } });
          }
        }}
        onEnded={handleVideoEnded}
        devExportConfig={
          isDev
            ? {
                source: "animation",
                episodeId: episode.id,
                lang: "en",
                title: episode.title || episode.id,
              }
            : undefined
        }
      />
    </main>
  );
}
