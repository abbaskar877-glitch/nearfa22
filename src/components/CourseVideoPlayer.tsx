import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  LoaderCircle,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Wrench,
} from "lucide-react";
import { formatVideoTimestamp } from "../lib/coursesStore";
import { sanitizeCoverAssetUrl, validateSafeMediaUrl } from "../lib/coursesSecurity";
import {
  isAllowedEmbedOrigin,
  PLAYBACK_REFRESH_BUFFER_MS,
} from "../lib/videoSecurity";
import { cn } from "../lib/utils";

const PLAYBACK_SPEEDS = [1, 1.25, 1.5, 2] as const;

export interface VideoCheckpointMarker {
  id: string;
  sec: number;
  title: string;
  passed: boolean;
}

export interface CourseVideoPlayerProps {
  src: string;
  poster?: string;
  title: string;
  initialPositionSec?: number;
  seekToRequest?: { sec: number; nonce: number } | null;
  checkpointMarkers?: VideoCheckpointMarker[];
  blockedMaxSec?: number | null;
  pauseRequest?: number | null;
  resumeRequest?: number | null;
  watermarkText?: string;
  playbackExpiresAtMs?: number | null;
  isResolvingSource?: boolean;
  externalError?: string | null;
  onRequestTokenRefresh?: () => void;
  onCheckpointHit?: (sec: number) => void;
  onTimeChange?: (positionSec: number) => void;
  onProgressSave?: (positionSec: number, durationSec: number) => void;
  onEnded?: () => void;
  onEditUrl?: () => void;
}

function nextWatermarkSpot(): { x: number; y: number } {
  // Offsets are % of the safe inset box (kept clear of edges and bottom control dock)
  return {
    x: 4 + Math.floor(Math.random() * 54),
    y: 4 + Math.floor(Math.random() * 72),
  };
}

/**
 * Isolated GPU-composited watermark overlay so periodic repositioning
 * never triggers re-renders on the <video> element or controls dock.
 */
const DynamicWatermarkOverlay = ({ text }: { text: string }) => {
  const [spot, setSpot] = useState<{ x: number; y: number }>(() => nextWatermarkSpot());

  useEffect(() => {
    let timerId: number | null = null;
    let cancelled = false;

    const scheduleNextMove = () => {
      // Calm random interval between 15 and 30 seconds
      const delayMs = 15_000 + Math.floor(Math.random() * 15_001);
      timerId = window.setTimeout(() => {
        if (cancelled) return;
        setSpot((prev) => {
          let next = nextWatermarkSpot();
          // Ensure noticeable gentle drift instead of landing on the same spot
          if (Math.abs(next.x - prev.x) < 12 && Math.abs(next.y - prev.y) < 12) {
            next = {
              x: (prev.x + 28) % 58,
              y: (prev.y + 34) % 72,
            };
          }
          return next;
        });
        scheduleNextMove();
      }, delayMs);
    };

    scheduleNextMove();
    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-4 top-10 bottom-16 z-10 select-none overflow-hidden"
    >
      <div
        className="size-full will-change-transform transition-transform duration-1000 ease-out"
        style={{ transform: `translate3d(${spot.x}%, ${spot.y}%, 0)` }}
      >
        <span
          dir="ltr"
          className="inline-block max-w-[180px] truncate rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold tracking-wider text-white/30 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] sm:max-w-[240px] sm:text-[10.5px]"
        >
          {text}
        </span>
      </div>
    </div>
  );
};

function isLikelyHlsUrl(url: string): boolean {
  return /\.m3u8(\?|#|$)/i.test(url.trim());
}

function validatePlayableUrl(url: string): string | null {
  const clean = url.trim();
  if (!clean) {
    return "لم يُضَف رابط فيديو لهذا الدرس بعد.";
  }
  const check = validateSafeMediaUrl(clean);
  if (!check.ok) {
    return check.error;
  }
  return null;
}

export function CourseVideoPlayer({
  src,
  poster,
  title,
  initialPositionSec = 0,
  seekToRequest,
  checkpointMarkers = [],
  blockedMaxSec = null,
  pauseRequest = null,
  resumeRequest = null,
  watermarkText,
  playbackExpiresAtMs = null,
  isResolvingSource = false,
  externalError = null,
  onRequestTokenRefresh,
  onCheckpointHit,
  onTimeChange,
  onProgressSave,
  onEnded,
  onEditUrl,
}: CourseVideoPlayerProps) {
  const [embedAllowed] = useState<boolean>(() => isAllowedEmbedOrigin());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<{ destroy: () => void } | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const lastSavedAtRef = useRef<number>(0);
  const restoredForSrcRef = useRef<string>("");
  const endedTriggeredRef = useRef<boolean>(false);

  const [reloadNonce, setReloadNonce] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPct, setBufferedPct] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [resumeBanner, setResumeBanner] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const progressSaveRef = useRef(onProgressSave);
  progressSaveRef.current = onProgressSave;
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;
  const onTimeChangeRef = useRef(onTimeChange);
  onTimeChangeRef.current = onTimeChange;
  const blockedMaxSecRef = useRef(blockedMaxSec);
  blockedMaxSecRef.current = blockedMaxSec;
  const onCheckpointHitRef = useRef(onCheckpointHit);
  onCheckpointHitRef.current = onCheckpointHit;
  const onRequestTokenRefreshRef = useRef(onRequestTokenRefresh);
  onRequestTokenRefreshRef.current = onRequestTokenRefresh;

  const flushSavedPosition = useCallback((video: HTMLVideoElement | null) => {
    if (!video) return;
    const pos = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    const dur = Number.isFinite(video.duration) ? video.duration : 0;
    if (pos > 0 || dur > 0) {
      progressSaveRef.current?.(pos, dur);
    }
  }, []);

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setControlsVisible(true);
    if (videoRef.current && !videoRef.current.paused) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
        setSpeedMenuOpen(false);
      }, 3200);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as Document & { webkitFullscreenElement?: Element | null })
          .webkitFullscreenElement;
      setIsFullscreen(Boolean(fsEl));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };
  }, []);

  // Respond to external seek requests (e.g. clicking a timestamped lesson note)
  useEffect(() => {
    if (!seekToRequest) return;
    const video = videoRef.current;
    if (!video) return;
    const maxDur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : seekToRequest.sec;
    const blockCap = blockedMaxSecRef.current;
    let target = Math.max(0, Math.min(maxDur, seekToRequest.sec));
    if (blockCap !== null && target >= blockCap) {
      target = blockCap;
      video.pause();
      setCurrentTime(target);
      onTimeChangeRef.current?.(target);
      onCheckpointHitRef.current?.(blockCap);
      return;
    }
    try {
      video.currentTime = target;
      setCurrentTime(target);
      onTimeChangeRef.current?.(target);
      flushSavedPosition(video);
      scheduleHideControls();
      void video.play().catch(() => {});
    } catch {
      // ignore if metadata isn't ready yet
    }
  }, [seekToRequest, flushSavedPosition, scheduleHideControls]);

  // External pause / resume triggers (used by mandatory checkpoint quizzes)
  useEffect(() => {
    if (!pauseRequest) return;
    const video = videoRef.current;
    if (video && !video.paused) {
      video.pause();
    }
  }, [pauseRequest]);

  useEffect(() => {
    if (!resumeRequest) return;
    const video = videoRef.current;
    if (video && video.paused) {
      void video.play().catch(() => {});
    }
  }, [resumeRequest]);

  // Silently schedule playback token renewal before expiry
  useEffect(() => {
    if (!embedAllowed || !playbackExpiresAtMs || !onRequestTokenRefreshRef.current) return;
    const msUntilRefresh = Math.max(
      5_000,
      playbackExpiresAtMs - Date.now() - PLAYBACK_REFRESH_BUFFER_MS,
    );
    const timer = window.setTimeout(() => {
      onRequestTokenRefreshRef.current?.();
    }, msUntilRefresh);
    return () => window.clearTimeout(timer);
  }, [embedAllowed, playbackExpiresAtMs]);

  useEffect(() => {
    const video = videoRef.current;
    const cleanSrc = src.trim();

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    endedTriggeredRef.current = false;
    restoredForSrcRef.current = "";
    setPlaying(false);
    setCurrentTime(0);
    onTimeChangeRef.current?.(0);
    setDuration(0);
    setBufferedPct(0);
    setControlsVisible(true);
    setResumeBanner(null);

    if (!embedAllowed) {
      setBuffering(false);
      setErrorMsg("لا يُسمح بتضمين هذا المشغّل أو تشغيله داخل نطاق خارجي غير معتمد.");
      return;
    }

    if (externalError) {
      setBuffering(false);
      setErrorMsg(externalError);
      return;
    }

    if (isResolvingSource) {
      setErrorMsg(null);
      setBuffering(true);
      return;
    }

    const urlIssue = validatePlayableUrl(cleanSrc);
    if (urlIssue) {
      setBuffering(false);
      setErrorMsg(urlIssue);
      return;
    }

    if (!video) return;

    let cancelled = false;
    setErrorMsg(null);
    setBuffering(true);

    const setupSource = async () => {
      if (isLikelyHlsUrl(cleanSrc)) {
        const canNativeHls =
          video.canPlayType("application/vnd.apple.mpegurl") !== "" ||
          video.canPlayType("application/x-mpegURL") !== "";
        if (canNativeHls) {
          video.src = cleanSrc;
          video.load();
          return;
        }
        try {
          const mod = await import("hls.js");
          if (cancelled) return;
          const Hls = mod.default;
          if (Hls && Hls.isSupported()) {
            const hls = new Hls({
              enableWorker: true,
              lowLatencyMode: false,
            });
            hlsRef.current = hls;
            hls.loadSource(cleanSrc);
            hls.attachMedia(video);
            hls.on(Hls.Events.ERROR, (_event, data) => {
              if (data.fatal && !cancelled) {
                setBuffering(false);
                setErrorMsg(
                  "تعذّر بث ملف الفيديو في الوقت الحالي — تحقق من صلاحية الرابط وحاول مجدداً.",
                );
              }
            });
          } else {
            setBuffering(false);
            setErrorMsg("هذا المتصفح لا يدعم تشغيل بث HLS (.m3u8) مباشرة.");
          }
        } catch {
          if (!cancelled) {
            setBuffering(false);
            setErrorMsg("تعذّر تحميل مشغّل البث (.m3u8).");
          }
        }
      } else {
        video.src = cleanSrc;
        video.load();
      }
    };

    void setupSource();

    return () => {
      cancelled = true;
      flushSavedPosition(video);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [src, reloadNonce, embedAllowed, externalError, isResolvingSource, flushSavedPosition]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || errorMsg) return;
    if (video.paused) {
      void video.play().catch(() => {
        setErrorMsg("تعذّر بدء التشغيل — جرّب الضغط مرة أخرى أو تأكد من رابط الفيديو.");
      });
    } else {
      video.pause();
    }
    scheduleHideControls();
  }, [errorMsg, scheduleHideControls]);

  const seekBy = useCallback(
    (deltaSec: number) => {
      const video = videoRef.current;
      if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
      let next = Math.max(0, Math.min(video.duration, video.currentTime + deltaSec));
      const blockCap = blockedMaxSecRef.current;
      if (blockCap !== null && next >= blockCap) {
        next = blockCap;
        video.currentTime = next;
        video.pause();
        setCurrentTime(next);
        onTimeChangeRef.current?.(next);
        onCheckpointHitRef.current?.(blockCap);
        return;
      }
      video.currentTime = next;
      setCurrentTime(next);
      onTimeChangeRef.current?.(next);
      flushSavedPosition(video);
      scheduleHideControls();
    },
    [flushSavedPosition, scheduleHideControls],
  );

  // Subtle keyboard controls when user isn't typing in a field
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      if (e.code === "Space" && document.activeElement === document.body) {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowRight") {
        seekBy(10);
      } else if (e.code === "ArrowLeft") {
        seekBy(-10);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, seekBy]);

  const handleSeekInput = (value: number) => {
    const video = videoRef.current;
    if (!video) return;
    const blockCap = blockedMaxSecRef.current;
    if (blockCap !== null && value >= blockCap) {
      video.currentTime = blockCap;
      video.pause();
      setCurrentTime(blockCap);
      onTimeChangeRef.current?.(blockCap);
      onCheckpointHitRef.current?.(blockCap);
      return;
    }
    video.currentTime = value;
    setCurrentTime(value);
    onTimeChangeRef.current?.(value);
    flushSavedPosition(video);
    scheduleHideControls();
  };

  const toggleFullscreen = async () => {
    const container = containerRef.current;
    const video = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (!container) return;

    try {
      if (!isFullscreen) {
        if (container.requestFullscreen) {
          await container.requestFullscreen();
        } else if (
          (container as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> })
            .webkitRequestFullscreen
        ) {
          await (
            container as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> }
          ).webkitRequestFullscreen?.();
        } else if (video?.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (
        (document as Document & { webkitExitFullscreen?: () => Promise<void> })
          .webkitExitFullscreen
      ) {
        await (
          document as Document & { webkitExitFullscreen?: () => Promise<void> }
        ).webkitExitFullscreen?.();
      }
    } catch {
      if (video?.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    }
    scheduleHideControls();
  };

  const handleVideoError = () => {
    setBuffering(false);
    setPlaying(false);
    setErrorMsg(
      "تعذّر تشغيل الفيديو — قد يكون الرابط غير متاح حالياً أو منتهي الصلاحية.",
    );
  };

  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHideControls}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className={cn(
        "group relative w-full overflow-hidden bg-[#16100C] select-none",
        isFullscreen
          ? "flex h-full items-center justify-center rounded-none"
          : "aspect-video rounded-3xl border border-border/80 shadow-[0_18px_40px_-20px_rgba(35,25,20,0.45)]",
      )}
    >
      <video
        ref={videoRef}
        poster={poster ? sanitizeCoverAssetUrl(poster, "") || undefined : undefined}
        playsInline
        preload="metadata"
        controlsList="nodownload noplaybackrate"
        disablePictureInPicture
        draggable={false}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        aria-label={title}
        onClick={() => {
          if (controlsVisible && playing) {
            setControlsVisible(false);
            setSpeedMenuOpen(false);
          } else {
            scheduleHideControls();
          }
        }}
        onLoadStart={() => setBuffering(true)}
        onWaiting={() => setBuffering(true)}
        onCanPlay={() => setBuffering(false)}
        onPlaying={() => {
          setPlaying(true);
          setBuffering(false);
          scheduleHideControls();
        }}
        onPause={() => {
          setPlaying(false);
          setControlsVisible(true);
          flushSavedPosition(videoRef.current);
        }}
        onLoadedMetadata={(e) => {
          const video = e.currentTarget;
          const dur = Number.isFinite(video.duration) ? video.duration : 0;
          setDuration(dur);
          setBuffering(false);
          video.playbackRate = playbackRate;

          if (
            restoredForSrcRef.current !== src &&
            initialPositionSec > 2 &&
            (dur === 0 || initialPositionSec < dur - 3)
          ) {
            restoredForSrcRef.current = src;
            video.currentTime = initialPositionSec;
            setCurrentTime(initialPositionSec);
            onTimeChangeRef.current?.(initialPositionSec);
            setResumeBanner(`تم الاستكمال من ${formatVideoTimestamp(initialPositionSec)}`);
            window.setTimeout(() => setResumeBanner(null), 3600);
          }
        }}
        onTimeUpdate={(e) => {
          const video = e.currentTarget;
          let cur = video.currentTime || 0;
          const dur = Number.isFinite(video.duration) ? video.duration : 0;
          const blockCap = blockedMaxSecRef.current;
          if (blockCap !== null && cur >= blockCap) {
            cur = blockCap;
            video.currentTime = blockCap;
            video.pause();
            setCurrentTime(cur);
            onTimeChangeRef.current?.(cur);
            onCheckpointHitRef.current?.(blockCap);
            return;
          }
          setCurrentTime(cur);
          onTimeChangeRef.current?.(cur);
          if (dur > 0 && duration !== dur) setDuration(dur);

          if (video.buffered.length > 0 && dur > 0) {
            const end = video.buffered.end(video.buffered.length - 1);
            setBufferedPct(Math.min(100, Math.round((end / dur) * 100)));
          }

          const now = Date.now();
          if (now - lastSavedAtRef.current >= 2500) {
            lastSavedAtRef.current = now;
            progressSaveRef.current?.(cur, dur);
          }

          if (!endedTriggeredRef.current && dur > 5 && cur / dur >= 0.96) {
            endedTriggeredRef.current = true;
            onEndedRef.current?.();
          }
        }}
        onEnded={() => {
          setPlaying(false);
          setControlsVisible(true);
          flushSavedPosition(videoRef.current);
          if (!endedTriggeredRef.current) {
            endedTriggeredRef.current = true;
            onEndedRef.current?.();
          }
        }}
        onError={handleVideoError}
        className="size-full object-contain"
      />

      {/* Dynamic GPU-Composited Anti-Leak Watermark */}
      {watermarkText && !errorMsg && embedAllowed && (
        <DynamicWatermarkOverlay text={watermarkText} />
      )}

      {/* Ambient Title Overlay (shown cleanly when paused) */}
      {!errorMsg && !playing && !buffering && (
        <div
          dir="rtl"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/70 via-black/25 to-transparent px-4 pt-3.5 pb-10 sm:px-5"
        >
          <p className="line-clamp-1 font-display text-xs font-extrabold text-[#FAF4EC] drop-shadow sm:text-sm">
            {title}
          </p>
        </div>
      )}

      {/* Resume Playback Chip */}
      {resumeBanner && !errorMsg && (
        <div
          dir="rtl"
          className="pointer-events-none absolute top-3.5 left-3.5 z-20 rounded-xl border border-white/15 bg-[#1E1510]/85 px-3 py-1.5 text-[11px] font-semibold text-[#FAF4EC] backdrop-blur-md"
        >
          {resumeBanner}
        </div>
      )}

      {/* Smooth Loading Spinner */}
      {buffering && !errorMsg && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/25">
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-[#1E1510]/80 px-5 py-3.5 text-[#FAF4EC] backdrop-blur-md">
            <LoaderCircle className="size-6 animate-spin text-[#E5B885]" />
            <span className="text-[11px] font-semibold">جارٍ تجهيز البث...</span>
          </div>
        </div>
      )}

      {/* Helpful Error State */}
      {errorMsg && (
        <div
          dir="rtl"
          className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#16100C]/96 p-5 text-center text-[#FAF4EC]"
        >
          <div className="grid size-12 place-items-center rounded-2xl bg-[#B86A3D]/20 text-[#E5B885]">
            <AlertTriangle className="size-6" />
          </div>
          <p className="mt-3 max-w-md text-xs leading-relaxed font-semibold text-[#FAF4EC]/90">
            {errorMsg}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                onRequestTokenRefreshRef.current?.();
                setReloadNonce((n) => n + 1);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#B86A3D] px-4 py-2 text-xs font-extrabold text-white transition active:scale-95"
            >
              <RefreshCw className="size-3.5" />
              <span>إعادة المحاولة</span>
            </button>
            {onEditUrl && (
              <button
                type="button"
                onClick={onEditUrl}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-[#FAF4EC] transition hover:bg-white/20 active:scale-95"
              >
                <Wrench className="size-3.5" />
                <span>تعديل رابط الدرس</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Center Play Control when Paused */}
      {!errorMsg && !buffering && !playing && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            aria-label="تشغيل الفيديو"
            className="pointer-events-auto grid size-15 place-items-center rounded-full border border-[#E5B885]/50 bg-[#231914]/88 text-[#FAF4EC] shadow-xl backdrop-blur-sm transition hover:scale-105 hover:bg-[#B86A3D] hover:text-white active:scale-95 sm:size-16"
          >
            <Play className="size-6 translate-x-0.5 fill-current" />
          </button>
        </div>
      )}

      {/* Floating Dark-Espresso Control Dock */}
      {!errorMsg && (
        <div
          dir="ltr"
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "absolute inset-x-2.5 bottom-2.5 z-20 rounded-2xl border border-white/12 bg-[#1D1510]/82 px-3 pt-2.5 pb-2 text-[#FAF4EC] shadow-xl backdrop-blur-md transition-all duration-250 sm:inset-x-3.5 sm:bottom-3.5 sm:px-3.5",
            controlsVisible || !playing
              ? "translate-y-0 opacity-100"
              : "pointer-events-none translate-y-2 opacity-0",
          )}
        >
          {/* Controls Row */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? "إيقاف مؤقت" : "تشغيل"}
                className="grid size-9 place-items-center rounded-xl text-[#FAF4EC] transition hover:bg-white/12 active:scale-95"
              >
                {playing ? (
                  <Pause className="size-4 fill-current" />
                ) : (
                  <Play className="size-4 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={() => seekBy(-10)}
                aria-label="تأخير 10 ثوانٍ"
                className="inline-flex h-9 items-center gap-0.5 rounded-xl px-1.5 text-[10px] font-bold text-[#FAF4EC]/90 transition hover:bg-white/12 active:scale-95 whitespace-nowrap"
              >
                <RotateCcw className="size-3.5" />
                <span className="hidden tabular-nums sm:inline">10ث</span>
              </button>

              <button
                type="button"
                onClick={() => seekBy(10)}
                aria-label="تقديم 10 ثوانٍ"
                className="inline-flex h-9 items-center gap-0.5 rounded-xl px-1.5 text-[10px] font-bold text-[#FAF4EC]/90 transition hover:bg-white/12 active:scale-95 whitespace-nowrap"
              >
                <RotateCw className="size-3.5" />
                <span className="hidden tabular-nums sm:inline">10ث</span>
              </button>

              <span className="ms-0.5 font-mono text-[10.5px] font-semibold text-[#E8D8C6] tabular-nums whitespace-nowrap sm:text-[11px]">
                {formatVideoTimestamp(currentTime)}
                <span className="mx-1 opacity-50">/</span>
                {formatVideoTimestamp(duration)}
              </span>
            </div>

            <div className="relative flex items-center gap-1">
              {/* Speed Selector */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSpeedMenuOpen((v) => !v)}
                  aria-label="سرعة التشغيل"
                  className="inline-flex h-8 min-w-[42px] items-center justify-center rounded-lg border border-white/15 bg-white/10 px-2 font-mono text-[10.5px] font-bold text-[#FAF4EC] transition hover:bg-white/20 active:scale-95 whitespace-nowrap"
                >
                  {playbackRate}x
                </button>
                {speedMenuOpen && (
                  <div className="absolute right-0 bottom-10 z-30 flex flex-col overflow-hidden rounded-xl border border-white/15 bg-[#1D1510]/96 p-1 shadow-2xl backdrop-blur-md">
                    {PLAYBACK_SPEEDS.map((rate) => {
                      const active = playbackRate === rate;
                      return (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => {
                            setPlaybackRate(rate);
                            setSpeedMenuOpen(false);
                            scheduleHideControls();
                          }}
                          className={cn(
                            "min-w-[62px] rounded-lg px-3 py-1.5 font-mono text-xs font-bold tabular-nums transition",
                            active
                              ? "bg-[#C97C4B] text-white"
                              : "text-[#FAF4EC]/85 hover:bg-white/10",
                          )}
                        >
                          {rate}x
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? "إلغاء كتم الصوت" : "كتم الصوت"}
                className="grid size-8 place-items-center rounded-lg text-[#FAF4EC]/90 transition hover:bg-white/12 active:scale-95"
              >
                {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              </button>

              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label={isFullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة"}
                className="grid size-8 place-items-center rounded-lg text-[#FAF4EC]/90 transition hover:bg-white/12 active:scale-95"
              >
                {isFullscreen ? (
                  <Minimize2 className="size-4" />
                ) : (
                  <Maximize2 className="size-4" />
                )}
              </button>
            </div>
          </div>

          {/* Copper Timeline Scrubber with Crisp Thumb */}
          <div className="relative mt-1.5 flex h-4 items-center">
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/22">
              <div
                className="h-full bg-white/35 transition-all"
                style={{ width: `${bufferedPct}%` }}
              />
            </div>
            <div
              className="pointer-events-none absolute left-0 h-[3px] rounded-full bg-[#C97C4B]"
              style={{ width: `${progressPct}%` }}
            />
            {/* Checkpoint marker pins along timeline */}
            {duration > 0 &&
              checkpointMarkers.map((mk) => {
                const leftPct = Math.max(1, Math.min(99, (mk.sec / duration) * 100));
                return (
                  <span
                    key={mk.id}
                    title={`${mk.title} (${formatVideoTimestamp(mk.sec)})`}
                    className={cn(
                      "pointer-events-none absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#1D1510]",
                      mk.passed ? "bg-emerald-400" : "bg-amber-400",
                    )}
                    style={{ left: `${leftPct}%` }}
                  />
                );
              })}
            <div
              className="pointer-events-none absolute size-3 -translate-x-1/2 rounded-full border-2 border-[#1D1510] bg-[#E8A97C] shadow"
              style={{ left: `${progressPct}%` }}
            />
            <input
              type="range"
              aria-label="موضع التشغيل"
              min={0}
              max={duration > 0 ? duration : 0}
              step={0.5}
              value={Math.min(currentTime, duration || currentTime)}
              onChange={(e) => handleSeekInput(Number(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
