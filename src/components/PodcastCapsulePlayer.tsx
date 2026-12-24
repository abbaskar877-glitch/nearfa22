import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronRight,
  Headphones,
  LoaderCircle,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  PodcastPosterEmblem,
  type AudioCardPalette,
} from "./AudioCover";
import {
  formatPodcastTime,
  type PodcastEpisodeFull,
  type PodcastEpisodeSummary,
} from "../lib/podcasts";
import {
  fetchNeuralTtsBlobUrl,
  SPEECH_LOCALE,
  stopAllSpeech,
} from "../lib/prefs";
import { podcastEpisodeQuery } from "../lib/queries";
import { buildOnlineTtsUrl } from "../utils/audioEngine";
import { cn } from "../lib/utils";

const CAPSULE_SELECTION_PREFIX = "lugha-capsule-podcast-v1";
const WAVE_INDICES = Array.from({ length: 6 }, (_, i) => i * 2);

const WARM_PODCAST_PALETTE: AudioCardPalette = {
  id: "desert-echo",
  outerFrame: "rgba(158,110,70,0.22)",
  border: "#9E6E46",
  innerBorder: "#9E6E46",
  bg: "linear-gradient(135deg, #FFFDF8 0%, #F7EFE0 56%, #EFE2C9 100%)",
  solid: "#F7EFE0",
  cream: "#3B2518",
  subtext: "#6E523F",
  wave: "#8A5630",
  waveAlt: "#4A3222",
  accent: "#9E6E46",
  ink: "#FAF6EE",
  subtitleAr: "بودكاست صوتي",
  subtitleEn: "Audio podcast",
};

interface PodcastCapsulePlayerProps {
  episodes: PodcastEpisodeSummary[];
  userLevel: number;
  lang: string;
  uiLang: string;
  reduceMotion?: boolean;
  className?: string;
}

function formatShortTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function storageKeyFor(lang: string, level: number): string {
  return `${CAPSULE_SELECTION_PREFIX}:${lang}:${level}`;
}

function readSavedEpisodeId(lang: string, level: number): string | null {
  try {
    return window.localStorage.getItem(storageKeyFor(lang, level));
  } catch {
    return null;
  }
}

function saveEpisodeId(lang: string, level: number, id: string): void {
  try {
    window.localStorage.setItem(storageKeyFor(lang, level), id);
  } catch {
    // ignore storage errors
  }
}

function buildWavePath(offsetIdx: number, phase: number, ampScale = 1): string {
  const yBase = 62 + offsetIdx * 2.6;
  const amp1 = (16 + offsetIdx * 1.15) * ampScale;
  const amp2 = (14 + (13 - offsetIdx) * 0.95) * ampScale;
  const shift = offsetIdx * 6 + phase;
  // Seamless repeating wave spanning 0..600 (tileable horizontally)
  const p0 = yBase + Math.sin((shift / 60) * Math.PI) * amp1 * 0.35;
  const c1y = yBase - amp1 * 1.25;
  const c2y = yBase + amp2 * 1.35;
  const midY = yBase - Math.cos((shift / 60) * Math.PI) * 8;
  const c3y = yBase - amp2 * 1.2;
  const c4y = yBase + amp1 * 1.1;
  return `M 0 ${p0.toFixed(1)} C 100 ${c1y.toFixed(1)}, 200 ${c2y.toFixed(1)}, 300 ${midY.toFixed(1)} C 400 ${c3y.toFixed(1)}, 500 ${c4y.toFixed(1)}, 600 ${p0.toFixed(1)}`;
}

function WaveRibbonSvg({
  playing,
  palette,
}: {
  playing: boolean;
  palette: AudioCardPalette;
}) {
  const backPaths = useMemo(
    () => WAVE_INDICES.map((i) => buildWavePath(i, 12, 0.85)),
    [],
  );
  const frontPaths = useMemo(
    () => WAVE_INDICES.map((i) => buildWavePath(i, 36, 1.05)),
    [],
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[20px] opacity-85"
    >
      {/* Subtle vintage cream/sand layered sound waves */}
      <div
        style={{ animationPlayState: playing ? "running" : "paused" }}
        className={cn(
          "capsule-wave-track-slow absolute inset-0",
          playing && "capsule-wave-track-slow-playing",
        )}
      >
        {[0, 1].map((dup) => (
          <svg
            key={`back-${dup}`}
            viewBox="0 0 600 130"
            preserveAspectRatio="none"
            className="h-full w-1/2 shrink-0"
          >
            {backPaths.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke={palette.waveAlt}
                strokeWidth={idx % 2 === 0 ? 1.25 : 0.85}
                opacity={0.14 + (idx / 5) * 0.22}
              />
            ))}
          </svg>
        ))}
      </div>

      {/* Fine foreground brown acoustic ribbon */}
      <div
        style={{ animationPlayState: playing ? "running" : "paused" }}
        className={cn(
          "capsule-wave-track absolute inset-0",
          playing && "capsule-wave-track-playing",
        )}
      >
        {[0, 1].map((dup) => (
          <svg
            key={`front-${dup}`}
            viewBox="0 0 600 130"
            preserveAspectRatio="none"
            className="h-full w-1/2 shrink-0"
          >
            {frontPaths.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke={palette.wave}
                strokeWidth={idx === 3 ? 1.4 : 0.9}
                opacity={0.2 + (idx / 5) * 0.28}
              />
            ))}
          </svg>
        ))}
      </div>

      {/* Quiet soft parchment tint behind text side for crisp espresso typography legibility */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 68% 42%, rgba(255,253,248,0.58) 0%, rgba(247,239,224,0.18) 58%, rgba(239,226,201,0.42) 100%)",
        }}
      />
    </div>
  );
}

export function PodcastCapsulePlayer({
  episodes,
  userLevel,
  lang,
  uiLang,
  reduceMotion = false,
  className,
}: PodcastCapsulePlayerProps) {
  const queryClient = useQueryClient();
  const speechLang = SPEECH_LOCALE[lang] ?? lang;

  // Prefer episodes that strictly match the user's current Path level; fall back gracefully
  const levelPool = useMemo(() => {
    const exact = episodes.filter((ep) => ep.level === userLevel);
    return exact.length > 0 ? exact : episodes;
  }, [episodes, userLevel]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playerAudioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const runIdRef = useRef(0);
  const isPlayingRef = useRef(false);
  const activeEpisodeRef = useRef<PodcastEpisodeFull | null>(null);
  const currentLineIdxRef = useRef(0);
  const repeatRef = useRef(repeat);
  const shuffleRef = useRef(shuffle);
  const levelPoolRef = useRef(levelPool);
  const historyRef = useRef<string[]>([]);

  useEffect(() => {
    repeatRef.current = repeat;
  }, [repeat]);
  useEffect(() => {
    shuffleRef.current = shuffle;
  }, [shuffle]);
  useEffect(() => {
    levelPoolRef.current = levelPool;
  }, [levelPool]);

  const stopEngine = useCallback((resetError = true) => {
    runIdRef.current += 1;
    isPlayingRef.current = false;
    setIsPlaying(false);
    setIsBuffering(false);
    if (resetError) setAudioError(null);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (audioRef.current) {
      const a = audioRef.current;
      a.onplay = null;
      a.ontimeupdate = null;
      a.onended = null;
      a.onerror = null;
      try {
        a.pause();
        a.removeAttribute("src");
        a.load();
      } catch {
        // ignore
      }
      audioRef.current = null;
    }
    stopAllSpeech();
  }, []);

  const poolSignature = useMemo(
    () => levelPool.map((ep) => ep.id).join("|"),
    [levelPool],
  );

  // Re-sync selected episode only when language, level, or actual episode IDs change
  useEffect(() => {
    const pool = levelPoolRef.current;
    if (pool.length === 0) {
      setSelectedId(null);
      return;
    }
    stopEngine();
    setElapsedSec(0);
    currentLineIdxRef.current = 0;
    activeEpisodeRef.current = null;
    historyRef.current = [];

    const saved = readSavedEpisodeId(lang, userLevel);
    if (saved && pool.some((ep) => ep.id === saved)) {
      setSelectedId(saved);
    } else {
      setSelectedId(pool[0].id);
    }
  }, [lang, userLevel, poolSignature, stopEngine]);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      stopEngine();
    };
  }, [stopEngine]);

  const activeIdx = useMemo(() => {
    if (levelPool.length === 0) return -1;
    if (!selectedId) return 0;
    const found = levelPool.findIndex((ep) => ep.id === selectedId);
    return found >= 0 ? found : 0;
  }, [levelPool, selectedId]);

  const activeEpisode = activeIdx >= 0 ? levelPool[activeIdx] : null;
  const durationSec = Math.max(1, activeEpisode?.durationSec ?? 600);
  const progressPct = Math.min(100, Math.max(0, (elapsedSec / durationSec) * 100));
  const palette = WARM_PODCAST_PALETTE;

  const ensureEpisodeLoaded = useCallback(
    async (epSummary: PodcastEpisodeSummary): Promise<PodcastEpisodeFull | null> => {
      if (activeEpisodeRef.current?.id === epSummary.id) {
        return activeEpisodeRef.current;
      }
      const data = await queryClient.fetchQuery(
        podcastEpisodeQuery(epSummary.id, lang, uiLang),
      );
      activeEpisodeRef.current = data;
      return data;
    },
    [lang, uiLang, queryClient],
  );

  const pickNextEpisode = useCallback(
    (direction: "next" | "prev"): PodcastEpisodeSummary | null => {
      const pool = levelPoolRef.current;
      if (pool.length === 0) return null;
      if (pool.length === 1) return pool[0];

      const currentId = activeEpisode?.id ?? pool[0].id;
      const curIdx = Math.max(
        0,
        pool.findIndex((e) => e.id === currentId),
      );

      if (direction === "prev") {
        const prevFromHist = historyRef.current.pop();
        if (prevFromHist) {
          const found = pool.find((e) => e.id === prevFromHist);
          if (found) return found;
        }
        return pool[(curIdx - 1 + pool.length) % pool.length];
      }

      historyRef.current.push(currentId);
      if (historyRef.current.length > 20) historyRef.current.shift();

      if (shuffleRef.current) {
        let pick = Math.floor(Math.random() * pool.length);
        if (pick === curIdx) pick = (pick + 1) % pool.length;
        return pool[pick];
      }
      return pool[(curIdx + 1) % pool.length];
    },
    [activeEpisode?.id],
  );

  const playEpisodeFromLine = useCallback(
    async (epSummary: PodcastEpisodeSummary, startLineIdx: number) => {
      stopEngine();
      const myRun = ++runIdRef.current;
      isPlayingRef.current = true;
      setIsPlaying(true);
      setIsBuffering(true);
      setAudioError(null);

      let fullEp: PodcastEpisodeFull | null = null;
      try {
        fullEp = await ensureEpisodeLoaded(epSummary);
      } catch {
        if (runIdRef.current !== myRun) return;
        stopEngine(false);
        setAudioError("تعذر تحميل الحلقة حالياً. اضغط تشغيل للمحاولة مجدداً.");
        return;
      }

      if (runIdRef.current !== myRun || !isPlayingRef.current) return;
      if (!fullEp || fullEp.lines.length === 0) {
        stopEngine(false);
        setAudioError("لا يتوفر نص صوتي لهذه الحلقة.");
        return;
      }

      const playLine = async (lineIdx: number) => {
        if (runIdRef.current !== myRun || !isPlayingRef.current || !fullEp) return;
        if (lineIdx >= fullEp.lines.length) {
          if (repeatRef.current) {
            currentLineIdxRef.current = 0;
            setElapsedSec(0);
            void playLine(0);
            return;
          }
          const next = pickNextEpisode("next");
          if (next && next.id !== epSummary.id) {
            setSelectedId(next.id);
            saveEpisodeId(lang, userLevel, next.id);
            currentLineIdxRef.current = 0;
            setElapsedSec(0);
            void playEpisodeFromLine(next, 0);
            return;
          }
          stopEngine();
          currentLineIdxRef.current = 0;
          setElapsedSec(0);
          return;
        }

        const line = fullEp.lines[lineIdx];
        currentLineIdxRef.current = lineIdx;
        setElapsedSec(line.startSec);

        // Prefetch the next line softly for smooth transitions
        const nextLine = fullEp.lines[lineIdx + 1];
        if (nextLine && nextLine.text.trim()) {
          const nextSlot = nextLine.speaker === "a" ? "m1" : "f1";
          void fetchNeuralTtsBlobUrl(
            nextLine.text,
            speechLang,
            1.0,
            nextSlot,
            "podcast",
          ).catch(() => {});
        }

        const voiceSlot = line.speaker === "a" ? "m1" : "f1";
        setIsBuffering(true);
        let playSrc: string | null = null;
        try {
          playSrc = await fetchNeuralTtsBlobUrl(
            line.text,
            speechLang,
            1.0,
            voiceSlot,
            "podcast",
          );
        } catch {
          try {
            playSrc = await fetchNeuralTtsBlobUrl(
              line.text,
              speechLang,
              1.0,
              voiceSlot,
              "default",
            );
          } catch {
            // Direct streaming fallback via same-origin /api/tts
            playSrc = buildOnlineTtsUrl(line.text, speechLang, voiceSlot, "podcast");
          }
        }

        if (runIdRef.current !== myRun || !isPlayingRef.current) return;
        setIsBuffering(false);

        if (!playSrc) {
          stopEngine(false);
          setAudioError("تعذر تشغيل الصوت الآن. افتح الحلقة أو أعد المحاولة.");
          return;
        }

        const audio = playerAudioRef.current ?? new Audio();
        playerAudioRef.current = audio;
        audio.onplay = null;
        audio.ontimeupdate = null;
        audio.onended = null;
        audio.onerror = null;
        audio.preload = "auto";
        audio.muted = false;
        audio.src = playSrc;
        audioRef.current = audio;

        const spanSec = Math.max(1, line.endSec - line.startSec);
        audio.ontimeupdate = () => {
          if (runIdRef.current !== myRun || audioRef.current !== audio) return;
          const dur =
            Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : spanSec;
          const frac = Math.min(1, Math.max(0, audio.currentTime / Math.max(0.25, dur)));
          setElapsedSec(Math.min(fullEp.durationSec, line.startSec + spanSec * frac));
        };

        audio.onended = () => {
          if (audioRef.current === audio) audioRef.current = null;
          if (runIdRef.current !== myRun || !isPlayingRef.current) return;
          timerRef.current = window.setTimeout(() => {
            if (runIdRef.current === myRun && isPlayingRef.current) {
              void playLine(lineIdx + 1);
            }
          }, 180);
        };

        audio.onerror = () => {
          if (audioRef.current === audio) audioRef.current = null;
          if (runIdRef.current !== myRun) return;
          stopEngine(false);
          setAudioError("توقف الصوت مؤقتاً. اضغط تشغيل للمتابعة.");
        };

        try {
          await audio.play();
        } catch {
          if (runIdRef.current !== myRun) return;
          stopEngine(false);
          setAudioError("اضغط تشغيل لبدء الصوت في المتصفح.");
        }
      };

      const clamped = Math.max(0, Math.min(fullEp.lines.length - 1, startLineIdx));
      void playLine(clamped);
    },
    [ensureEpisodeLoaded, lang, pickNextEpisode, speechLang, stopEngine, userLevel],
  );

  const handleTogglePlay = () => {
    if (!activeEpisode) return;
    if (isPlaying) {
      stopEngine();
    } else {
      // Unlock HTMLAudioElement synchronously inside the user gesture for mobile/iframe autoplay
      try {
        if (!playerAudioRef.current) {
          playerAudioRef.current = new Audio();
        }
        const el = playerAudioRef.current;
        el.muted = true;
        el.src =
          "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
        const p = el.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {
        // ignore unlock failure
      }
      void playEpisodeFromLine(activeEpisode, currentLineIdxRef.current);
    }
  };

  const handleSwitchEpisode = (direction: "next" | "prev") => {
    const next = pickNextEpisode(direction);
    if (!next) return;
    const wasPlaying = isPlaying;
    stopEngine();
    setSelectedId(next.id);
    saveEpisodeId(lang, userLevel, next.id);
    currentLineIdxRef.current = 0;
    activeEpisodeRef.current = null;
    setElapsedSec(0);
    if (wasPlaying) {
      void playEpisodeFromLine(next, 0);
    }
  };

  const handleSeek = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(durationSec, nextSec));
    setElapsedSec(clamped);
    const fullEp = activeEpisodeRef.current;
    if (fullEp && fullEp.lines.length > 0) {
      let targetIdx = fullEp.lines.findIndex(
        (l) => clamped >= l.startSec && clamped < l.endSec,
      );
      if (targetIdx === -1) {
        targetIdx = clamped >= fullEp.durationSec - 1 ? fullEp.lines.length - 1 : 0;
      }
      currentLineIdxRef.current = targetIdx;
      if (isPlaying && activeEpisode) {
        void playEpisodeFromLine(activeEpisode, targetIdx);
      }
    } else if (activeEpisode) {
      // Approximate line index before episode detail is fetched
      const approx = Math.floor(
        (clamped / durationSec) * Math.max(1, activeEpisode.lineCount - 1),
      );
      currentLineIdxRef.current = approx;
      if (isPlaying) {
        void playEpisodeFromLine(activeEpisode, approx);
      }
    }
  };

  if (!activeEpisode) return null;

  const isNonAr = Boolean(uiLang && uiLang.split("-")[0] !== "ar");
  const hostsSubtitle = isNonAr
    ? `${activeEpisode.cefrCode} · Ep ${activeEpisode.episodeNumber} · ${activeEpisode.hosts.a.name} & ${activeEpisode.hosts.b.name}`
    : `${activeEpisode.cefrCode} · الحلقة ${activeEpisode.episodeNumber} · ${activeEpisode.hosts.a.name} & ${activeEpisode.hosts.b.name}`;
  const displayEpTitle = isNonAr
    ? activeEpisode.title || activeEpisode.arabicTitle
    : activeEpisode.arabicTitle || activeEpisode.title;

  return (
    <section
      aria-label="مشغّل البودكاست السريع حسب مستواك"
      className={cn(
        "relative mb-5 w-full",
        reduceMotion && "capsule-static",
        className,
      )}
    >
      {/* Soft cream capsule shell with animated bronze/gold shimmer border */}
      <div
        className="relative overflow-hidden rounded-[24px] bg-[#9E6E46]/25 p-[2.5px] shadow-[0_14px_30px_-18px_rgba(59,37,24,0.3)] transition-shadow duration-300"
      >
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -inset-[85%] z-0",
            !reduceMotion && "warm-shimmer-spin",
          )}
          style={{
            background:
              "conic-gradient(from 0deg, rgba(158,110,70,0.22) 0deg, rgba(158,110,70,0.22) 55deg, rgba(226,184,135,0.95) 105deg, rgba(255,250,238,1) 124deg, rgba(158,110,70,0.88) 144deg, rgba(158,110,70,0.18) 215deg, rgba(158,110,70,0.22) 275deg, rgba(212,165,116,0.88) 318deg, rgba(158,110,70,0.22) 360deg)",
          }}
        />
        <div
          dir="ltr"
          className="relative z-10 flex min-h-[90px] items-center gap-3 overflow-hidden rounded-[21px] p-2.5 pr-3.5 sm:min-h-[96px] sm:gap-3.5 sm:p-2.5 sm:pr-4"
          style={{
            background: palette.bg,
          }}
        >
          {/* Flowing brown layered sound-wave ribbons */}
          <WaveRibbonSvg playing={isPlaying} palette={palette} />

          {/* Subtle corner hairline notches */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1.5 top-1.5 size-2.5 border-l border-t"
            style={{ borderColor: `${palette.innerBorder}55` }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 left-1.5 size-2.5 border-b border-l"
            style={{ borderColor: `${palette.innerBorder}55` }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-1.5 top-1.5 size-2.5 border-r border-t"
            style={{ borderColor: `${palette.innerBorder}55` }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 right-1.5 size-2.5 border-b border-r"
            style={{ borderColor: `${palette.innerBorder}55` }}
          />

          {/* Left: Miniature Espresso Poster Medallion */}
          <Link
            to={`/podcasts/${activeEpisode.id}`}
            aria-label={`فتح الحلقة: ${activeEpisode.arabicTitle || activeEpisode.title}`}
            className="group relative z-10 flex size-[66px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-[12px] shadow-[0_6px_14px_-6px_rgba(74,50,34,0.3)] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] sm:size-[72px]"
            style={{
              background: "linear-gradient(155deg, #4A3222 0%, #3B2518 100%)",
              border: `1.5px solid ${palette.accent}`,
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[2.5px] rounded-[9px]"
              style={{ border: "0.75px solid rgba(250,246,238,0.36)" }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-1.5 top-1.5 z-20 grid size-4 place-items-center rounded-full bg-[#FAF6EE]/18 text-[#F1CFA0]"
            >
              <Headphones className="size-2.5" strokeWidth={2.3} />
            </span>
            <PodcastPosterEmblem
              themeId={palette.id}
              cream="#FAF6EE"
              ink="#3B2518"
              accent="#F1CFA0"
              className="relative z-10 size-[46px] sm:size-[50px]"
            />
            <span
              className="relative z-10 -mt-1 text-[8px] font-bold tracking-wider text-[#F1CFA0]"
              style={{
                fontFamily: '"Amiri", Georgia, serif',
              }}
            >
              {activeEpisode.cefrCode}
            </span>
          </Link>

          {/* Right: Episode Info, Scrubber & Cream Transport Controls */}
          <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-center">
            <Link
              to={`/podcasts/${activeEpisode.id}`}
              className="group flex min-w-0 items-center gap-1"
            >
              <h3
                dir="auto"
                className="truncate text-[14px] font-bold leading-snug sm:text-[15.5px]"
                style={{
                  color: palette.cream,
                  fontFamily: '"Amiri", Georgia, "IBM Plex Sans Arabic", serif',
                }}
              >
                {displayEpTitle}
              </h3>
              <ChevronRight
                className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                style={{ color: palette.subtext }}
              />
            </Link>

            <p
              dir={isNonAr ? "ltr" : "rtl"}
              className="mt-0.5 truncate text-left text-[10px] font-medium sm:text-[10.5px]"
              style={{ color: palette.subtext }}
            >
              {hostsSubtitle}
            </p>

            <div className="mt-1.5 flex items-center gap-2">
              <div className="relative flex h-3 flex-1 items-center">
                <div
                  className="h-[3px] w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: "rgba(158,110,70,0.22)" }}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-150"
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: palette.accent,
                    }}
                  />
                </div>
                <input
                  type="range"
                  aria-label="تقديم أو إرجاع وقت البودكاست"
                  min={0}
                  max={durationSec}
                  step={1}
                  value={Math.round(elapsedSec)}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  className="capsule-scrubber capsule-scrubber-warm absolute inset-0 h-full w-full"
                />
              </div>
              <span
                className="shrink-0 font-display text-[9.5px] font-semibold tabular-nums"
                style={{ color: palette.subtext }}
              >
                {formatShortTime(elapsedSec)}/{formatPodcastTime(durationSec).replace(/^0(?=\d:)/, "")}
              </span>
            </div>

            <div className="mt-1 flex items-center justify-between gap-1 pr-0.5 sm:justify-center sm:gap-4">
              <button
                type="button"
                aria-pressed={shuffle}
                aria-label="تشغيل عشوائي"
                onClick={() => setShuffle((v) => !v)}
                className="grid size-7 place-items-center rounded-full transition active:scale-90"
                style={{
                  color: shuffle ? palette.cream : `${palette.subtext}B8`,
                  backgroundColor: shuffle ? "rgba(158,110,70,0.18)" : "transparent",
                }}
              >
                <Shuffle className="size-[14px] sm:size-[15px]" strokeWidth={2.1} />
              </button>

              <button
                type="button"
                aria-label="الحلقة السابقة"
                onClick={() => handleSwitchEpisode("prev")}
                className="grid size-7 place-items-center rounded-full transition hover:bg-[#4A3222]/10 active:scale-90"
                style={{ color: palette.cream }}
              >
                <SkipBack className="size-[15px] fill-current sm:size-[16px]" />
              </button>

              <button
                type="button"
                aria-label={isPlaying ? "إيقاف مؤقت" : "تشغيل البودكاست"}
                onClick={handleTogglePlay}
                className="grid size-8 shrink-0 place-items-center rounded-full shadow-[0_4px_12px_rgba(74,50,34,0.28)] transition hover:scale-[1.05] active:scale-95"
                style={{
                  backgroundColor: palette.cream,
                  color: palette.ink,
                }}
              >
                {isBuffering ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="size-4 fill-current" />
                ) : (
                  <Play className="size-4 translate-x-[1px] fill-current" />
                )}
              </button>

              <button
                type="button"
                aria-label="الحلقة التالية"
                onClick={() => handleSwitchEpisode("next")}
                className="grid size-7 place-items-center rounded-full transition hover:bg-[#4A3222]/10 active:scale-90"
                style={{ color: palette.cream }}
              >
                <SkipForward className="size-[15px] fill-current sm:size-[16px]" />
              </button>

              <button
                type="button"
                aria-pressed={repeat}
                aria-label="تكرار الحلقة"
                onClick={() => setRepeat((v) => !v)}
                className="grid size-7 place-items-center rounded-full transition active:scale-90"
                style={{
                  color: repeat ? palette.cream : `${palette.subtext}B8`,
                  backgroundColor: repeat ? "rgba(158,110,70,0.18)" : "transparent",
                }}
              >
                <Repeat className="size-[14px] sm:size-[15px]" strokeWidth={2.1} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {audioError && (
        <p
          role="alert"
          className="mt-2 rounded-xl border border-[#9E6E46]/40 bg-[#F7F1E3] px-3 py-1.5 text-center text-[11px] font-medium text-[#3B2518]"
        >
          {audioError}
        </p>
      )}
    </section>
  );
}
