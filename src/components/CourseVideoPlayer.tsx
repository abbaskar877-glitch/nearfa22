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
import { cn } from "../lib/utils";

const PLAYBACK_SPEEDS = [1, 1.25, 1.5, 2] as const;

export interface CourseVideoPlayerProps {
  src: string;
  poster?: string;
  title: string;
  initialPositionSec?: number;
  onProgressSave?: (positionSec: number, durationSec: number) => void;
  onEnded?: () => void;
  onEditUrl?: () => void;
}

function isLikelyHlsUrl(url: string): boolean {
  return /\.m3u8(\?|#|$)/i.test(url.trim());
}

function validatePlayableUrl(url: string): string | null {
  const clean = url.trim();
  if (!clean) {
    return "لم يُضَف رابط فيديو لهذا الدرس بعد.";
  }
  if (!/^(https?:\/\/|\/|blob:)/i.test(clean)) {
    return "صيغة الرابط غير صالحة — يجب أن يبدأ بـ https:// أو http://.";
  }
  return null;
}

export function CourseVideoPlayer({
  src,
  poster,
  title,
  initialPositionSec = 0,
  onProgressSave,
  onEnded,
  onEditUrl,
}: CourseVideoPlayerProps) {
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
    setDuration(0);
    setBufferedPct(0);
    setControlsVisible(true);
    setResumeBanner(null);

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
                  "تعذّر بث ملف HLS (.m3u8) — تحقق من صلاحية الرابط ومن إعدادات CORS في Cloudflare R2 / Backblaze B2.",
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
  }, [src, reloadNonce, flushSavedPosition]);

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

  const togglePlay = () => {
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
  };

  const seekBy = (deltaSec: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    const next = Math.max(0, Math.min(video.duration, video.currentTime + deltaSec));
    video.currentTime = next;
    setCurrentTime(next);
    flushSavedPosition(video);
    scheduleHideControls();
  };

  const handleSeekInput = (value: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = value;
    setCurrentTime(value);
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
      "تعذّر تشغيل الفيديو — قد يكون الرابط غير مباشر، أو محجوباً بسياسة CORS من خادم التخزين (Cloudflare R2 / Backblaze B2).",
    );
  };

  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHideControls}
      className={cn(
        "group relative w-full overflow-hidden bg-[#18100B] select-none",
        isFullscreen
          ? "flex h-full items-center justify-center rounded-none"
          : "aspect-video rounded-2xl border border-border shadow-md",
      )}
    >
      <video
        ref={videoRef}
        poster={poster || undefined}
        playsInline
        preload="metadata"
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
            setResumeBanner(`تم الاستكمال من ${formatVideoTimestamp(initialPositionSec)}`);
            window.setTimeout(() => setResumeBanner(null), 3600);
          }
        }}
        onTimeUpdate={(e) => {
          const video = e.currentTarget;
          const cur = video.currentTime || 0;
          const dur = Number.isFinite(video.duration) ? video.duration : 0;
          setCurrentTime(cur);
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

      {/* Resume Playback Chip */}
      {resumeBanner && !errorMsg && (
        <div
          dir="rtl"
          className="pointer-events-none absolute top-3 right-3 z-20 rounded-lg border border-white/15 bg-black/75 px-3 py-1.5 text-[11.5px] font-semibold text-[#FAF6EE] backdrop-blur-sm"
        >
          {resumeBanner}
        </div>
      )}

      {/* Smooth Loading Spinner */}
      {buffering && !errorMsg && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/25">
          <div className="flex flex-col items-center gap-2 rounded-2xl bg-black/65 px-4 py-3 text-[#FAF6EE] backdrop-blur-sm">
            <LoaderCircle className="size-7 animate-spin text-[#E5B885]" />
            <span className="text-[11px] font-semibold">جارٍ تحميل الفيديو...</span>
          </div>
        </div>
      )}

      {/* Clear Helpful Playback / CORS Error State */}
      {errorMsg && (
        <div
          dir="rtl"
          className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#18100B]/95 p-5 text-center text-[#FAF6EE]"
        >
          <div className="grid size-12 place-items-center rounded-2xl bg-amber-500/15 text-amber-300">
            <AlertTriangle className="size-6" />
          </div>
          <p className="mt-3 max-w-md text-xs leading-relaxed font-semibold text-[#FAF6EE]/90">
            {errorMsg}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#FAF6EE] px-4 py-2 text-xs font-extrabold text-[#3B2518] transition active:scale-95"
            >
              <RefreshCw className="size-3.5" />
              <span>إعادة المحاولة</span>
            </button>
            {onEditUrl && (
              <button
                type="button"
                onClick={onEditUrl}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-[#FAF6EE] transition hover:bg-white/20 active:scale-95"
              >
                <Wrench className="size-3.5" />
                <span>تعديل رابط الدرس</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Center Quick Action Controls when Paused or Visible */}
      {!errorMsg && !buffering && (controlsVisible || !playing) && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              seekBy(-10);
            }}
            aria-label="تأخير 10 ثوانٍ"
            className="pointer-events-auto relative grid size-11 place-items-center rounded-full bg-black/55 text-white backdrop-blur-xs transition hover:bg-black/75 active:scale-90"
          >
            <RotateCcw className="size-5" />
            <span className="absolute text-[8.5px] font-extrabold tabular-nums">10</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            aria-label={playing ? "إيقاف مؤقت" : "تشغيل الفيديو"}
            className="pointer-events-auto grid size-14 place-items-center rounded-full border border-white/25 bg-[#4A3222]/90 text-[#FAF6EE] shadow-lg backdrop-blur-xs transition hover:bg-[#4A3222] active:scale-92"
          >
            {playing ? (
              <Pause className="size-6 fill-current" />
            ) : (
              <Play className="size-6 translate-x-0.5 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              seekBy(10);
            }}
            aria-label="تقديم 10 ثوانٍ"
            className="pointer-events-auto relative grid size-11 place-items-center rounded-full bg-black/55 text-white backdrop-blur-xs transition hover:bg-black/75 active:scale-90"
          >
            <RotateCw className="size-5" />
            <span className="absolute text-[8.5px] font-extrabold tabular-nums">10</span>
          </button>
        </div>
      )}

      {/* Bottom Scrim & Player Control Bar */}
      {!errorMsg && (
        <div
          dir="ltr"
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-3 pt-7 pb-2.5 text-white transition-opacity duration-200",
            controlsVisible || !playing ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          {/* Timeline Scrubber */}
          <div className="relative mb-2 flex h-5 items-center">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full bg-white/35 transition-all"
                style={{ width: `${bufferedPct}%` }}
              />
            </div>
            <div
              className="pointer-events-none absolute left-0 h-1.5 rounded-full bg-[#E5B885]"
              style={{ width: `${progressPct}%` }}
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

          {/* Controls Row */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? "إيقاف مؤقت" : "تشغيل"}
                className="grid size-10 place-items-center rounded-lg text-white transition hover:bg-white/15 active:scale-95"
              >
                {playing ? (
                  <Pause className="size-4.5 fill-current" />
                ) : (
                  <Play className="size-4.5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={() => seekBy(-10)}
                aria-label="تأخير 10 ثوانٍ"
                className="relative grid size-10 place-items-center rounded-lg text-white/90 transition hover:bg-white/15 active:scale-95"
              >
                <RotateCcw className="size-4" />
                <span className="text-[7.5px] font-bold tabular-nums">10</span>
              </button>

              <button
                type="button"
                onClick={() => seekBy(10)}
                aria-label="تقديم 10 ثوانٍ"
                className="relative grid size-10 place-items-center rounded-lg text-white/90 transition hover:bg-white/15 active:scale-95"
              >
                <RotateCw className="size-4" />
                <span className="text-[7.5px] font-bold tabular-nums">10</span>
              </button>

              <span className="ms-1 font-mono text-[11px] font-semibold text-white/90 tabular-nums whitespace-nowrap">
                {formatVideoTimestamp(currentTime)} / {formatVideoTimestamp(duration)}
              </span>
            </div>

            <div className="relative flex items-center gap-1">
              {/* Speed Selector */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSpeedMenuOpen((v) => !v)}
                  aria-label="سرعة التشغيل"
                  className="inline-flex h-9 min-w-[44px] items-center justify-center rounded-lg bg-white/12 px-2 font-mono text-[11px] font-bold text-white transition hover:bg-white/22 active:scale-95 whitespace-nowrap"
                >
                  {playbackRate}x
                </button>
                {speedMenuOpen && (
                  <div className="absolute right-0 bottom-11 z-30 flex flex-col overflow-hidden rounded-xl border border-white/15 bg-[#241710]/95 p-1 shadow-xl backdrop-blur-md">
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
                            "min-w-[64px] rounded-lg px-3 py-1.5 font-mono text-xs font-bold tabular-nums transition",
                            active
                              ? "bg-[#E5B885] text-[#241710]"
                              : "text-white/85 hover:bg-white/10",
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
                className="grid size-10 place-items-center rounded-lg text-white/90 transition hover:bg-white/15 active:scale-95"
              >
                {muted ? <VolumeX className="size-4.5" /> : <Volume2 className="size-4.5" />}
              </button>

              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label={isFullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة"}
                className="grid size-10 place-items-center rounded-lg text-white/90 transition hover:bg-white/15 active:scale-95"
              >
                {isFullscreen ? (
                  <Minimize2 className="size-4.5" />
                ) : (
                  <Maximize2 className="size-4.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
