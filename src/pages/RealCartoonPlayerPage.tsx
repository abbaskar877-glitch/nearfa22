import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Layers, LoaderCircle, RefreshCw, Subtitles } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { RealCartoonVideoPlayer } from "../components/RealCartoonVideoPlayer";
import { Button } from "../components/ui/button";
import { getTodayDateKey } from "../lib/analytics";
import { useAuth } from "../lib/auth";
import {
  buildUnifiedEpisodeTimeline,
  CARTOONS_STAGE_SIZE,
  formatDurationClock,
  saveCartoonResume,
  type CartoonSeekRequest,
  type CartoonVideoPlayerState,
  type RealCartoonEpisodeFull,
} from "../lib/cartoons";
import { useDevUserPreview } from "../lib/communityStories";
import { markDailyRoutineStep } from "../lib/dailyRoutine";
import { recordGoalActivity } from "../lib/goals";
import { emitNiEvent } from "../lib/niCompanion";
import { scopedStorageKey, usePrefs } from "../lib/prefs";
import { realCartoonEpisodeQuery } from "../lib/queries";
import { recordStudyActivity } from "../lib/studyActivity";
import { cn } from "../lib/utils";

export function RealCartoonPlayerPage() {
  return <RealCartoonPlayerPageInner />;
}

function RealCartoonPlayerPageInner() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const initialAutoPlay = Boolean((location.state as { autoPlay?: boolean } | null)?.autoPlay);
  const [prefs] = usePrefs();
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const lang = prefs.active;
  const uiLang = prefs.uiLang || "ar";

  const query = useQuery({
    ...realCartoonEpisodeQuery(id, lang, uiLang),
    enabled: Boolean(id),
  });
  const episode = query.data;

  const [showTranslation, setShowTranslation] = useState(true);
  const [showPronunciation, setShowPronunciation] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [seekRequest, setSeekRequest] = useState<CartoonSeekRequest | null>(null);
  const [transcribeStatus, setTranscribeStatus] = useState<"idle" | "loading" | "error">("idle");
  const transcribedAttemptRef = useRef<string | null>(null);
  const autoRetryDoneRef = useRef<Set<string>>(new Set());

  const storageKey = scopedStorageKey(`lugha-real-cartoon-v2-${id}`, lang);

  useEffect(() => {
    setCurrentTimeSec(0);
    setSeekRequest(null);
    setTranscribeStatus("idle");
  }, [id, lang]);

  useEffect(() => {
    if (!episode) return;
    const allStage = Math.max(0, Math.floor((episode.index - 1) / CARTOONS_STAGE_SIZE));
    saveCartoonResume(
      {
        stageLevelKey: "-1",
        stageIdx: allStage,
        lastEpisodeId: episode.id,
        lastEpisodeIndex: episode.index,
      },
      lang,
    );
    if (episode.id.startsWith("real-")) {
      const levelStage = Math.max(
        0,
        Math.floor(((episode.index - 1) % 3750) / CARTOONS_STAGE_SIZE),
      );
      saveCartoonResume(
        {
          stageLevelKey: String(episode.level),
          stageIdx: levelStage,
          lastEpisodeId: episode.id,
          lastEpisodeIndex: episode.index,
        },
        lang,
      );
    }
  }, [episode, lang]);

  const timeline = useMemo(
    () => (episode ? buildUnifiedEpisodeTimeline(episode) : null),
    [episode],
  );

  // Build clickable 1-minute scene windows synced to virtual timeline
  const sceneWindows = useMemo(() => {
    if (!episode || !timeline || !Array.isArray(episode.parts) || episode.parts.length === 0) {
      return [];
    }
    const baseOrigStart = timeline.segments[0]?.origStartSec ?? episode.parts[0]?.startSec ?? 0;
    return episode.parts.map((part, idx) => {
      const vStart = Math.max(0, (Number(part.startSec) || 0) - baseOrigStart);
      const dur = Math.max(1, Number(part.durationSec) || (Number(part.endSec) - Number(part.startSec)) || 60);
      return {
        idx,
        partNumber: part.partNumber || idx + 1,
        virtualStartSec: vStart,
        virtualEndSec: vStart + dur,
        durationSec: dur,
        label: part.partTitleAr || `المشهد ${idx + 1}`,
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

  const requestTranscription = useCallback(
    async (targetEp: RealCartoonEpisodeFull, force = false, specificPart?: number) => {
      const partNum = specificPart ?? 1;
      const attemptKey = `${lang}:${uiLang}:${targetEp.id}:p${partNum}`;
      if (!force && transcribedAttemptRef.current === attemptKey) return;
      transcribedAttemptRef.current = attemptKey;
      const alreadyHasAnyLines = targetEp.parts.some(
        (p) => p.lines?.length > 0 && !p.hasSynthesizedLines,
      );
      if (!alreadyHasAnyLines) {
        setTranscribeStatus("loading");
      }
      try {
        const res = await fetch(
          `/api/real-cartoons/${encodeURIComponent(targetEp.id)}/transcribe?lang=${encodeURIComponent(lang)}&part=${partNum}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-UI-Lang": uiLang,
            },
            body: JSON.stringify({ lang, partNumber: partNum }),
          },
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const updated = (await res.json()) as RealCartoonEpisodeFull;
        const hasCues = Array.isArray(updated.parts) && updated.parts.some((p) => p.lines?.length > 0);
        if (hasCues) {
          queryClient.setQueryData(["real-cartoon-episode", lang, uiLang, id], updated);
          setTranscribeStatus("idle");
        } else if (!autoRetryDoneRef.current.has(attemptKey)) {
          autoRetryDoneRef.current.add(attemptKey);
          window.setTimeout(() => void requestTranscription(targetEp, true, partNum), 2000);
        } else if (!alreadyHasAnyLines) {
          setTranscribeStatus("error");
        }
      } catch {
        if (!autoRetryDoneRef.current.has(attemptKey)) {
          autoRetryDoneRef.current.add(attemptKey);
          window.setTimeout(() => void requestTranscription(targetEp, true, partNum), 2500);
        } else if (!alreadyHasAnyLines) {
          setTranscribeStatus("error");
        }
      }
    },
    [id, lang, queryClient, uiLang],
  );

  // Immediately transcribe Scene 1 (or active scene) in background if it only has fallback lines or is empty
  useEffect(() => {
    if (!episode || !timeline) return;
    const activePart = episode.parts[activeSceneIdx] ?? episode.parts[0];
    if (!activePart) return;
    if (activePart.lines && activePart.lines.length > 0 && !activePart.hasSynthesizedLines) {
      if (timeline.lines.length > 0) setTranscribeStatus("idle");
      return;
    }
    const timer = window.setTimeout(() => {
      void requestTranscription(episode, false, activePart.partNumber || activeSceneIdx + 1);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [activeSceneIdx, episode, requestTranscription, timeline]);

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
        storageKey,
        JSON.stringify({ completed: doneIndices }),
      );
      recordStudyActivity(lang);
      window.dispatchEvent(new Event("lugha-sync"));
    } catch {
      // ignore storage errors
    }
    markDailyRoutineStep("immersion", lang);
    recordGoalActivity(lang, { stories: 1, xp: 30 }, `cartoon:${id}:${getTodayDateKey()}`);
    emitNiEvent("stage_complete", "الحلقة الكرتونية");
    if (autoAdvance && episode.nextId) {
      navigate(`/real-cartoon/${episode.nextId}`, { state: { autoPlay: true } });
    }
  }, [autoAdvance, episode, lang, navigate, storageKey]);

  if (query.isPending) {
    return (
      <main className="mx-auto min-h-screen max-w-2xl px-3 pb-10 pt-4 sm:px-5">
        <header className="flex items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 rounded-xl">
            <Link to="/cartoons" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 className="text-sm font-bold">المقاطع الكرتونية</h1>
        </header>
        <div className="py-20 text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-3 border-primary border-t-transparent" />
          <p className="mt-3 text-xs text-muted-foreground">جارِ تحميل الفيديو…</p>
        </div>
      </main>
    );
  }

  if (query.isError || !episode || !timeline) {
    return (
      <main className="mx-auto min-h-screen max-w-2xl px-3 pb-10 pt-4 sm:px-5">
        <header className="flex items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 rounded-xl">
            <Link to="/cartoons" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 className="text-sm font-bold">المقاطع الكرتونية</h1>
        </header>
        <div className="py-16 text-center">
          <h2 className="text-base font-bold">المقطع غير موجود</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            لم يتم العثور على هذه الحلقة في اللغة الحالية.
          </p>
          <Button asChild size="sm" className="mt-4 h-10 text-xs">
            <Link to="/cartoons">العودة للمقاطع</Link>
          </Button>
        </div>
      </main>
    );
  }

  const prevEpisodeId = episode.prevId ?? null;
  const nextEpisodeId = episode.nextId ?? null;

  const emptyDialogueNode = (
    <div className="flex flex-col items-center justify-center gap-2.5 px-5 py-8 text-center">
      {transcribeStatus === "loading" ? (
        <>
          <div className="inline-flex items-center gap-2 rounded-xl border border-primary/25 bg-primary/10 px-3.5 py-2 text-xs font-medium text-primary">
            <LoaderCircle className="size-4 shrink-0 animate-spin" />
            <span>جارٍ تجهيز الترجمة تلقائياً…</span>
          </div>
          <p className="text-[11.5px] text-muted-foreground">
            شغّل الفيديو الآن — ستظهر الترجمة تلقائياً فور جاهزيتها.
          </p>
        </>
      ) : (
        <>
          <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Subtitles className="size-4 text-primary/75" />
            <span>فيديو كرتوني بالصوت الأصلي — استمع للحوار وتابع المشاهد.</span>
          </div>
          <button
            type="button"
            onClick={() =>
              void requestTranscription(
                episode,
                true,
                episode.parts[activeSceneIdx]?.partNumber || activeSceneIdx + 1,
              )
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-medium text-foreground shadow-xs transition hover:bg-muted"
          >
            <RefreshCw className="size-3.5" />
            <span>إعادة تحميل الترجمة</span>
          </button>
        </>
      )}
    </div>
  );

  return (
    <main className="mx-auto min-h-screen max-w-2xl pb-8 sm:px-4 sm:pt-4">
      {/* Minimal Single-Row Header */}
      <header className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-0">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-xl">
            <Link to="/cartoons" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 dir="auto" className="truncate text-sm font-semibold text-foreground sm:text-base">
              {episode.arabicTitle || episode.title}
            </h1>
            <p className="truncate text-[11px] text-muted-foreground">
              {episode.seriesAr} · {sceneWindows.length} مشاهد · {formatDurationClock(timeline.totalDurationSec)}
            </p>
          </div>
        </div>

        {(prevEpisodeId || nextEpisodeId) && (
          <div className="flex shrink-0 items-center gap-1">
            {prevEpisodeId && (
              <Button asChild variant="ghost" size="icon" className="size-10 rounded-xl">
                <Link to={`/real-cartoon/${prevEpisodeId}`} aria-label="الحلقة السابقة">
                  <ChevronRight className="size-4" />
                </Link>
              </Button>
            )}
            {nextEpisodeId && (
              <Button asChild variant="ghost" size="icon" className="size-10 rounded-xl">
                <Link to={`/real-cartoon/${nextEpisodeId}`} aria-label="الحلقة التالية">
                  <ChevronLeft className="size-4" />
                </Link>
              </Button>
            )}
          </div>
        )}
      </header>

      {/* 1-Minute Scene Switcher Bar */}
      {sceneWindows.length > 1 && (
        <nav
          aria-label="مشاهد الفيديو"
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
                <span>المشهد {scene.partNumber}</span>
                <span dir="ltr" className="font-display text-[10px] tabular-nums opacity-80">
                  {formatDurationClock(scene.virtualStartSec)}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Full Continuous Episode Video + Interlinear Dialogue + Cinema Controls */}
      <RealCartoonVideoPlayer
        idKey={episode.id}
        lang={lang}
        episodeId={episode.id}
        titleAr={episode.arabicTitle || episode.title}
        seriesAr={episode.seriesAr}
        videoUrl={episode.videoUrl}
        posterUrl={episode.posterUrl}
        startSec={timeline.segments[0]?.origStartSec ?? 0}
        endSec={timeline.segments[timeline.segments.length - 1]?.origEndSec ?? timeline.totalDurationSec}
        durationSec={timeline.totalDurationSec}
        segments={timeline.segments}
        lines={timeline.lines}
        hasSynthesizedLines={timeline.allSynthesized}
        nativeAudioMatchesLang={true}
        mode={episode.mode}
        scene={episode.scene}
        palette={episode.palette}
        characters={episode.characters}
        seekRequest={seekRequest}
        showTranslation={showTranslation}
        showPronunciation={showPronunciation}
        autoAdvance={autoAdvance}
        initialAutoPlay={initialAutoPlay}
        emptyDialogueNode={emptyDialogueNode}
        onToggleTranslation={() => setShowTranslation((v) => !v)}
        onTogglePronunciation={() => setShowPronunciation((v) => !v)}
        onToggleAutoAdvance={() => setAutoAdvance((v) => !v)}
        onStateChange={handlePlayerStateChange}
        onRequestNextScene={() => {
          if (nextEpisodeId) {
            navigate(`/real-cartoon/${nextEpisodeId}`, { state: { autoPlay: true } });
          }
        }}
        onEnded={handleVideoEnded}
        devExportConfig={
          isDev
            ? {
                source: "cartoons",
                episodeId: episode.id,
                lang,
                title: episode.title || episode.id,
              }
            : undefined
        }
      />
    </main>
  );
}
