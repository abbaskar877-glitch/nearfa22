import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AudioLines,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  CloudDrizzle,
  CloudLightning,
  CloudRain,
  Coffee,
  Disc3,
  Droplets,
  Flame,
  Headphones,
  LoaderCircle,
  Moon,
  Mountain,
  Pause,
  Plane,
  Play,
  Radio,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Sun,
  Timer,
  TrainFront,
  Trees,
  Volume2,
  Waves,
  Wind,
  X,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AudioCover } from "../AudioCover";
import {
  formatPodcastTime,
  PODCAST_LEVEL_META,
  type PodcastEpisodeFull,
  type PodcastEpisodeSummary,
} from "../../lib/podcasts";
import { usePrefs } from "../../lib/prefs";
import { podcastEpisodeQuery, podcastsListQuery } from "../../lib/queries";
import {
  playAudio,
  prefetchAudio,
  stopAudio,
  unlockAudioPlayback,
} from "../../utils/audioEngine";
import {
  FOCUS_SOUNDS,
  focusSoundEngine,
  type FocusSoundDef,
  type FocusTimerMinutes,
} from "../../utils/focusSounds";

type ActiveSheet = "none" | "focus" | "podcast";
type SoundCat = "all" | FocusSoundDef["category"];

const TIMER_OPTIONS: Array<{ value: FocusTimerMinutes; label: string }> = [
  { value: 15, label: "15 د" },
  { value: 30, label: "30 د" },
  { value: 60, label: "ساعة" },
  { value: 0, label: "مفتوح" },
];

const SOUND_ICON_MAP: Record<string, LucideIcon> = {
  "soft-rain": CloudDrizzle,
  "heavy-rain": CloudRain,
  "distant-thunder": CloudLightning,
  "ocean-waves": Waves,
  "mountain-wind": Wind,
  "forest-breeze": Trees,
  "river-stream": Droplets,
  waterfall: Mountain,
  campfire: Flame,
  "night-crickets": Moon,
  "coffee-shop": Coffee,
  "library-hush": BookOpen,
  "night-train": TrainFront,
  "airplane-cabin": Plane,
  "brown-noise": AudioLines,
  "pink-noise": Radio,
  "white-noise": CircleDot,
  "desert-wind": Sun,
  "vinyl-crackle": Disc3,
  "zen-drone": Sparkles,
};

export function PuzzleAudioBar() {
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const uiLang = prefs.uiLang || "ar";

  const [sheet, setSheet] = useState<ActiveSheet>("none");

  // ---------- Focus Ambient Sounds state ----------
  const [activeSoundId, setActiveSoundId] = useState<string | null>(() =>
    focusSoundEngine.getCurrentId()
  );
  const [soundCat, setSoundCat] = useState<SoundCat>("all");
  const [timerMin, setTimerMin] = useState<FocusTimerMinutes>(60);
  const [volume, setVolume] = useState(0.45);
  const [remainingSec, setRemainingSec] = useState<number | null>(null);

  useEffect(() => {
    if (!activeSoundId) {
      setRemainingSec(null);
      return;
    }
    const tick = () => {
      const id = focusSoundEngine.getCurrentId();
      if (!id) {
        setActiveSoundId(null);
        setRemainingSec(null);
        return;
      }
      setRemainingSec(focusSoundEngine.getRemainingSeconds());
    };
    tick();
    const iv = window.setInterval(tick, 1000);
    return () => window.clearInterval(iv);
  }, [activeSoundId]);

  const activeSound = useMemo(
    () => FOCUS_SOUNDS.find((s) => s.id === activeSoundId) ?? null,
    [activeSoundId]
  );

  const filteredSounds = useMemo(() => {
    if (soundCat === "all") return FOCUS_SOUNDS;
    return FOCUS_SOUNDS.filter((s) => s.category === soundCat);
  }, [soundCat]);

  const toggleFocusSound = (id: string) => {
    if (activeSoundId === id) {
      focusSoundEngine.stop();
      setActiveSoundId(null);
      return;
    }
    focusSoundEngine.play(id, timerMin, volume);
    setActiveSoundId(id);
  };

  const handleTimerChange = (min: FocusTimerMinutes) => {
    setTimerMin(min);
    if (activeSoundId) {
      focusSoundEngine.setTimer(min);
      setRemainingSec(focusSoundEngine.getRemainingSeconds());
    }
  };

  const handleVolumeChange = (next: number) => {
    setVolume(next);
    focusSoundEngine.setVolume(next);
  };

  // ---------- Enhanced Podcast Listening Studio state ----------
  const [podLevel, setPodLevel] = useState<number>(-1);
  const [podSearch, setPodSearch] = useState("");
  const [podPage, setPodPage] = useState(0);
  const [selectedEpId, setSelectedEpId] = useState<string | null>(null);
  const [podPlaying, setPodPlaying] = useState(false);
  const [podBuffering, setPodBuffering] = useState(false);
  const [podError, setPodError] = useState<string | null>(null);
  const [podLineIdx, setPodLineIdx] = useState(0);
  const podPlayingRef = useRef(false);
  const podEpisodeRef = useRef<PodcastEpisodeFull | null>(null);
  const podRunTokenRef = useRef(0);
  const podGapTimerRef = useRef<number | null>(null);

  const trimmedSearch = podSearch.trim();
  const listQuery = useQuery({
    ...podcastsListQuery(podLevel, trimmedSearch, trimmedSearch ? 0 : podPage, 12, lang, uiLang),
    enabled: sheet === "podcast",
    staleTime: 60_000,
  });

  const epQuery = useQuery({
    ...podcastEpisodeQuery(selectedEpId || "", lang, uiLang),
    enabled: Boolean(selectedEpId),
    staleTime: 60_000,
  });

  useEffect(() => {
    podEpisodeRef.current = epQuery.data ?? null;
  }, [epQuery.data]);

  useEffect(() => {
    podPlayingRef.current = podPlaying;
  }, [podPlaying]);

  const clearPodGapTimer = useCallback(() => {
    if (podGapTimerRef.current !== null) {
      window.clearTimeout(podGapTimerRef.current);
      podGapTimerRef.current = null;
    }
  }, []);

  const stopPodcastPlayback = useCallback(() => {
    podRunTokenRef.current += 1;
    podPlayingRef.current = false;
    clearPodGapTimer();
    setPodPlaying(false);
    setPodBuffering(false);
    stopAudio();
  }, [clearPodGapTimer]);

  const speakPodcastLine = useCallback(
    (episode: PodcastEpisodeFull, idx: number, runToken: number, errorStreak = 0) => {
      if (!podPlayingRef.current || podRunTokenRef.current !== runToken) return;
      const line = episode.lines[idx];
      if (!line) {
        podPlayingRef.current = false;
        setPodPlaying(false);
        setPodBuffering(false);
        return;
      }

      clearPodGapTimer();
      setPodLineIdx(idx);
      setPodBuffering(true);
      setPodError(null);

      const voiceSlot = line.speaker === "b" ? "f1" : "m1";

      // Warm next turn for smoother transitions
      const nextLine = episode.lines[idx + 1];
      if (nextLine?.text?.trim()) {
        const nextVoice = nextLine.speaker === "b" ? "f1" : "m1";
        prefetchAudio(nextLine.text, lang, 1.0, nextVoice, "podcast");
      }

      const scheduleNext = (delayMs: number, nextErrors: number) => {
        if (!podPlayingRef.current || podRunTokenRef.current !== runToken) return;
        clearPodGapTimer();
        podGapTimerRef.current = window.setTimeout(() => {
          podGapTimerRef.current = null;
          if (
            podPlayingRef.current &&
            podRunTokenRef.current === runToken &&
            podEpisodeRef.current?.id === episode.id
          ) {
            if (idx + 1 < episode.lines.length) {
              speakPodcastLine(episode, idx + 1, runToken, nextErrors);
            } else {
              podPlayingRef.current = false;
              setPodPlaying(false);
              setPodBuffering(false);
            }
          }
        }, delayMs);
      };

      playAudio(line.text, {
        lang,
        rate: 1.0,
        exactRate: true,
        voice: voiceSlot,
        style: "podcast",
        key: `rb-pod-${episode.id}-${idx}`,
        onStart: () => {
          if (podRunTokenRef.current !== runToken) return;
          setPodBuffering(false);
          setPodError(null);
        },
        onEnd: () => {
          if (!podPlayingRef.current || podRunTokenRef.current !== runToken) return;
          const switchSpeaker = Boolean(nextLine && nextLine.speaker !== line.speaker);
          scheduleNext(switchSpeaker ? 220 : 100, 0);
        },
        onError: () => {
          if (!podPlayingRef.current || podRunTokenRef.current !== runToken) return;
          setPodBuffering(false);
          const nextErrors = errorStreak + 1;
          if (nextErrors >= 2 || idx + 1 >= episode.lines.length) {
            podPlayingRef.current = false;
            setPodPlaying(false);
            setPodError("تعذّر تشغيل الصوت الآن، تحقق من الاتصال أو اضغط تشغيل للمحاولة مجدداً");
            return;
          }
          scheduleNext(320, nextErrors);
        },
      });
    },
    [clearPodGapTimer, lang]
  );

  const startFromLine = useCallback(
    (episode: PodcastEpisodeFull, idx: number, fromGesture = true) => {
      if (fromGesture) {
        unlockAudioPlayback();
      }
      const clamped = Math.max(0, Math.min(episode.lines.length - 1, idx));
      const token = ++podRunTokenRef.current;
      clearPodGapTimer();
      stopAudio();
      podEpisodeRef.current = episode;
      podPlayingRef.current = true;
      setPodError(null);
      setPodBuffering(true);
      setPodPlaying(true);
      setPodLineIdx(clamped);
      speakPodcastLine(episode, clamped, token, 0);
    },
    [clearPodGapTimer, speakPodcastLine]
  );

  // Auto-start when a newly picked episode finishes loading
  const autoStartedIdRef = useRef<string | null>(null);
  useEffect(() => {
    const ep = epQuery.data;
    if (!ep || !selectedEpId || ep.id !== selectedEpId) return;
    if (autoStartedIdRef.current === ep.id) return;
    autoStartedIdRef.current = ep.id;
    startFromLine(ep, 0, false);
  }, [epQuery.data, selectedEpId, startFromLine]);

  // Cancel local gap timer/callbacks on unmount without stopping shared playback prematurely.
  useEffect(() => {
    return () => {
      podRunTokenRef.current += 1;
      podPlayingRef.current = false;
      clearPodGapTimer();
    };
  }, [clearPodGapTimer]);

  const handleSelectEpisode = (ep: PodcastEpisodeSummary) => {
    unlockAudioPlayback();
    if (selectedEpId === ep.id) {
      if (podPlaying) {
        stopPodcastPlayback();
      } else if (epQuery.data) {
        startFromLine(epQuery.data, podLineIdx, true);
      }
      return;
    }
    clearPodGapTimer();
    stopAudio();
    podRunTokenRef.current += 1;
    podPlayingRef.current = false;
    setPodPlaying(false);
    setPodBuffering(false);
    setPodError(null);
    setPodLineIdx(0);
    autoStartedIdRef.current = null;
    setSelectedEpId(ep.id);
  };

  const currentEpisode = epQuery.data ?? null;
  const activeLine = currentEpisode?.lines[podLineIdx] ?? null;
  const podProgressPct = currentEpisode?.lines.length
    ? Math.round(((podLineIdx + 1) / currentEpisode.lines.length) * 100)
    : 0;
  const totalPages = listQuery.data
    ? Math.max(1, Math.ceil(listQuery.data.total / listQuery.data.pageSize))
    : 1;

  return (
    <>
      {/* Clean top bar strip: Podcast + Focus Sounds */}
      <div className="flex w-full items-center justify-center gap-2 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-1">
        <button
          type="button"
          onClick={() => setSheet(sheet === "podcast" ? "none" : "podcast")}
          className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-bold transition active:scale-95 ${
            podPlaying
              ? "border-[#7E9176] bg-[#7E9176] text-white"
              : "border-[#C8B79E]/85 bg-[#FFFDF8] text-[#4A3728]"
          }`}
        >
          <Headphones className="size-3.5" strokeWidth={2.2} />
          <span>{podPlaying ? "بودكاست · يعمل" : "بودكاست"}</span>
          {podPlaying && <span className="size-1.5 rounded-full bg-white animate-pulse" />}
        </button>

        <button
          type="button"
          onClick={() => setSheet(sheet === "focus" ? "none" : "focus")}
          className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-bold transition active:scale-95 ${
            activeSound
              ? "border-[#3A2618] bg-[#3A2618] text-[#FAF5EB]"
              : "border-[#C8B79E]/85 bg-[#FFFDF8] text-[#4A3728]"
          }`}
        >
          <CloudRain className="size-3.5" strokeWidth={2.2} />
          <span>{activeSound ? activeSound.nameAr : "أصوات تركيز"}</span>
          {remainingSec !== null && activeSound && (
            <span dir="ltr" className="text-[10px] opacity-85 tabular-nums">
              {formatPodcastTime(remainingSec)}
            </span>
          )}
        </button>

        {(activeSound || podPlaying) && (
          <button
            type="button"
            onClick={() => {
              if (activeSound) {
                focusSoundEngine.stop();
                setActiveSoundId(null);
              }
              if (podPlaying) stopPodcastPlayback();
            }}
            aria-label="إيقاف الصوت"
            className="grid size-8 place-items-center rounded-full border border-[#C8B79E]/80 bg-[#FFFDF8] text-[#7A624E] transition active:scale-95"
          >
            <Square className="size-3 fill-current" />
          </button>
        )}
      </div>

      {/* Focus Sounds Sheet (20 real continuous ambient soundscapes — ZERO emojis!) */}
      {sheet === "focus" && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#2A1D12]/35 backdrop-blur-[2px]"
          onClick={() => setSheet("none")}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[84dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border-t border-[#C8B79E] bg-[#FAF5EB] text-[#3A2618] shadow-[0_-18px_50px_-20px_rgba(40,24,10,0.38)]"
          >
            <div className="flex items-center justify-between border-b border-[#E4D8C4] px-5 py-3.5">
              <div>
                <h2 className="font-display text-[16px] font-black">
                  أصوات التركيز
                </h2>
                <p className="text-[11px] font-semibold text-[#8C725D]">
                  20 صوتاً هادئاً ومستمراً حتى ساعة كاملة
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheet("none")}
                aria-label="إغلاق"
                className="grid size-8 place-items-center rounded-full bg-[#EFE5D5] text-[#3A2618]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3 border-b border-[#E4D8C4] bg-[#F5EFE4]/70 px-5 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#6B523E]">
                  <Timer className="size-3.5" />
                  المدة
                </span>
                <div className="flex items-center gap-1.5">
                  {TIMER_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleTimerChange(opt.value)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        timerMin === opt.value
                          ? "bg-[#3A2618] text-[#FAF5EB]"
                          : "border border-[#C8B79E] bg-[#FFFDF8] text-[#5E4634]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Volume2 className="size-4 shrink-0 text-[#6B523E]" />
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="مستوى الصوت"
                  className="h-1.5 flex-1 accent-[#3A2618]"
                />
                <span className="w-9 text-start text-[11px] font-bold text-[#6B523E] tabular-nums">
                  {Math.round(volume * 100)}%
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto px-5 pt-3 pb-1">
              {(
                [
                  { id: "all", label: "الكل (20)" },
                  { id: "nature", label: "طبيعة" },
                  { id: "cozy", label: "أجواء" },
                  { id: "noise", label: "عزل ضوضاء" },
                  { id: "calm", label: "هدوء عميق" },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSoundCat(c.id)}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    soundCat === c.id
                      ? "bg-[#7E9176] text-white"
                      : "border border-[#C8B79E]/75 bg-[#FFFDF8] text-[#6B523E]"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Clean monochrome-icon 20-sound grid (zero emojis) */}
            <div className="grid min-h-0 flex-1 grid-cols-2 gap-2.5 overflow-y-auto px-5 pt-2 pb-[max(1.2rem,env(safe-area-inset-bottom))]">
              {filteredSounds.map((sound) => {
                const isActive = activeSoundId === sound.id;
                const Icon = SOUND_ICON_MAP[sound.id] ?? AudioLines;
                return (
                  <button
                    key={sound.id}
                    type="button"
                    onClick={() => toggleFocusSound(sound.id)}
                    className={`flex items-center gap-2.5 rounded-[16px] border p-2.5 text-start transition active:scale-[0.98] ${
                      isActive
                        ? "border-[#3A2618] bg-[#3A2618] text-[#FAF5EB]"
                        : "border-[#D7C9B3] bg-[#FFFDF8] text-[#3A2618]"
                    }`}
                  >
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-full ${
                        isActive
                          ? "bg-white/15 text-[#FAF5EB]"
                          : "bg-[#F3EBDD] text-[#5E4634]"
                      }`}
                    >
                      {isActive ? (
                        <Pause className="size-4 fill-current" />
                      ) : (
                        <Icon className="size-4" strokeWidth={1.9} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-extrabold leading-tight">
                        {sound.nameAr}
                      </span>
                      <p
                        className={`mt-0.5 line-clamp-1 text-[10px] font-medium ${
                          isActive ? "text-[#FAF5EB]/76" : "text-[#8C725D]"
                        }`}
                      >
                        {sound.descriptionAr}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Refined Podcast Listening Sheet */}
      {sheet === "podcast" && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#2A1D12]/35 backdrop-blur-[2px]"
          onClick={() => setSheet("none")}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border-t border-[#C8B79E] bg-[#FAF5EB] text-[#3A2618] shadow-[0_-18px_50px_-20px_rgba(40,24,10,0.38)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E4D8C4] px-5 py-3.5">
              <div>
                <h2 className="font-display text-[16px] font-black">
                  قائمة البودكاست
                </h2>
                <p className="text-[11px] font-semibold text-[#8C725D]">
                  اختر حلقة واستمع لها أثناء ترتيب اللوحة
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheet("none")}
                aria-label="إغلاق"
                className="grid size-8 place-items-center rounded-full bg-[#EFE5D5] text-[#3A2618]"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Active Mini Player Card with Progress + Line Navigation */}
            {currentEpisode && (
              <div className="border-b border-[#E4D8C4] bg-[#F2E9DA]/80 px-5 py-3">
                <div className="flex items-center gap-3">
                  <div className="size-11 shrink-0 overflow-hidden rounded-[12px] border border-[#C8B79E]">
                    <AudioCover
                      id={currentEpisode.id}
                      title={currentEpisode.title}
                      arabicTitle={currentEpisode.arabicTitle}
                      cefrCode={currentEpisode.cefrCode}
                      episodeNumber={currentEpisode.episodeNumber}
                      variant="compact"
                      size="sm"
                      isPlaying={podPlaying}
                      uiLang={uiLang}
                      className="size-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-[#3A2618] px-1.5 py-0.5 text-[9px] font-extrabold text-[#FAF5EB]">
                        {currentEpisode.cefrCode}
                      </span>
                      <p className="truncate text-[12.5px] font-extrabold text-[#3A2618]">
                        {currentEpisode.arabicTitle}
                      </p>
                    </div>
                    {podError ? (
                      <p className="mt-0.5 truncate text-[10.5px] font-bold text-[#9A341E]">
                        {podError}
                      </p>
                    ) : activeLine ? (
                      <p className="mt-0.5 truncate text-[10.5px] font-medium text-[#6B523E]" dir="ltr">
                        {activeLine.text}
                      </p>
                    ) : (
                      <p className="mt-0.5 truncate text-[10.5px] font-medium text-[#7A624E]">
                        {podPlaying ? "يعمل الآن" : "متوقف مؤقتاً"}
                      </p>
                    )}
                  </div>

                  <Link
                    to={`/podcasts/${currentEpisode.id}`}
                    className="shrink-0 rounded-full border border-[#C8B79E] bg-[#FFFDF8] px-2.5 py-1 text-[10px] font-bold text-[#3A2618]"
                  >
                    المشغّل
                  </Link>
                </div>

                {/* Progress bar + controls */}
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startFromLine(currentEpisode, Math.max(0, podLineIdx - 1), true)}
                    aria-label="السطر السابق"
                    className="grid size-8 place-items-center rounded-full border border-[#C8B79E] bg-[#FFFDF8] text-[#3A2618] active:scale-95"
                  >
                    <SkipForward className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (podPlaying) stopPodcastPlayback();
                      else startFromLine(currentEpisode, podLineIdx, true);
                    }}
                    aria-label={podPlaying ? "إيقاف مؤقت" : "تشغيل"}
                    className="grid size-8 place-items-center rounded-full bg-[#3A2618] text-[#FAF5EB] active:scale-95"
                  >
                    {podPlaying && podBuffering ? (
                      <LoaderCircle className="size-3.5 animate-spin" />
                    ) : podPlaying ? (
                      <Pause className="size-3.5 fill-current" />
                    ) : (
                      <Play className="size-3.5 fill-current" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      startFromLine(
                        currentEpisode,
                        Math.min(currentEpisode.lines.length - 1, podLineIdx + 1),
                        true
                      )
                    }
                    aria-label="السطر التالي"
                    className="grid size-8 place-items-center rounded-full border border-[#C8B79E] bg-[#FFFDF8] text-[#3A2618] active:scale-95"
                  >
                    <SkipBack className="size-3.5" />
                  </button>

                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#DFD3BF]">
                    <div
                      className="h-full rounded-full bg-[#7E9176] transition-all duration-300"
                      style={{ width: `${podProgressPct}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-[10px] font-bold text-[#6B523E] tabular-nums" dir="ltr">
                    {podLineIdx + 1}/{currentEpisode.lines.length}
                  </span>
                </div>
              </div>
            )}

            {/* Search + Level Filter Chips */}
            <div className="flex flex-col gap-2.5 border-b border-[#E4D8C4] px-5 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-[#8C725D]" />
                <input
                  type="text"
                  value={podSearch}
                  onChange={(e) => {
                    setPodSearch(e.target.value);
                    setPodPage(0);
                  }}
                  placeholder="ابحث عن حلقة أو موضوع..."
                  className="h-9 w-full rounded-full border border-[#C8B79E]/85 bg-[#FFFDF8] pe-8 ps-8 text-[12px] font-semibold text-[#3A2618] placeholder:text-[#9A846F] focus:border-[#9B7A4A] focus:outline-none"
                />
                {podSearch && (
                  <button
                    type="button"
                    onClick={() => setPodSearch("")}
                    aria-label="مسح البحث"
                    className="absolute left-2 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-full text-[#8C725D]"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setPodLevel(-1);
                    setPodPage(0);
                  }}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    podLevel === -1
                      ? "bg-[#3A2618] text-[#FAF5EB]"
                      : "border border-[#C8B79E]/75 bg-[#FFFDF8] text-[#6B523E]"
                  }`}
                >
                  الكل
                </button>
                {PODCAST_LEVEL_META.map((lv) => (
                  <button
                    key={lv.level}
                    type="button"
                    onClick={() => {
                      setPodLevel(lv.level);
                      setPodPage(0);
                    }}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      podLevel === lv.level
                        ? "bg-[#3A2618] text-[#FAF5EB]"
                        : "border border-[#C8B79E]/75 bg-[#FFFDF8] text-[#6B523E]"
                    }`}
                  >
                    {lv.code} · {lv.nameAr}
                  </button>
                ))}
              </div>
            </div>

            {/* Clean Episode List */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3 pb-[max(1.1rem,env(safe-area-inset-bottom))]">
              {listQuery.isLoading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-[12.5px] font-semibold text-[#8C725D]">
                  <LoaderCircle className="size-4 animate-spin" />
                  <span>جارٍ تحميل الحلقات...</span>
                </div>
              ) : listQuery.isError || !(listQuery.data?.items?.length) ? (
                <div className="py-10 text-center">
                  <p className="text-[12.5px] font-semibold text-[#8C725D]">
                    {trimmedSearch
                      ? "لا توجد حلقات مطابقة لبحثك"
                      : "تعذّر تحميل القائمة الآن"}
                  </p>
                  {!trimmedSearch && (
                    <Link
                      to="/podcasts"
                      className="mt-3 inline-flex rounded-full bg-[#3A2618] px-4 py-2 text-[12px] font-bold text-[#FAF5EB]"
                    >
                      فتح صفحة البودكاست
                    </Link>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-2">
                    {listQuery.data.items.map((ep) => {
                      const isSelected = selectedEpId === ep.id;
                      const isLoadingThis = isSelected && epQuery.isFetching;
                      return (
                        <button
                          key={ep.id}
                          type="button"
                          onClick={() => handleSelectEpisode(ep)}
                          className={`flex w-full items-center gap-3 rounded-[16px] border p-2.5 text-start transition active:scale-[0.985] ${
                            isSelected
                              ? "border-[#7E9176] bg-[#EEF2EA]"
                              : "border-[#DDD0BC] bg-[#FFFDF8]"
                          }`}
                        >
                          <div className="size-11 shrink-0 overflow-hidden rounded-[11px] border border-[#C8B79E]/70">
                            <AudioCover
                              id={ep.id}
                              title={ep.title}
                              arabicTitle={ep.arabicTitle}
                              cefrCode={ep.cefrCode}
                              episodeNumber={ep.episodeNumber}
                              variant="compact"
                              size="sm"
                              isPlaying={isSelected && podPlaying}
                              uiLang={uiLang}
                              className="size-full"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded-full bg-[#3A2618]/10 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#5E4634]">
                                {ep.cefrCode}
                              </span>
                              <span className="truncate text-[12.5px] font-extrabold text-[#3A2618]">
                                {ep.arabicTitle}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[10.5px] font-semibold text-[#8C725D]" dir="ltr">
                              {ep.title} · {formatPodcastTime(ep.durationSec)}
                            </p>
                          </div>

                          <span
                            className={`grid size-8 shrink-0 place-items-center rounded-full ${
                              isSelected && podPlaying
                                ? "bg-[#7E9176] text-white"
                                : "bg-[#EFE5D5] text-[#3A2618]"
                            }`}
                          >
                            {isLoadingThis ? (
                              <LoaderCircle className="size-3.5 animate-spin" />
                            ) : isSelected && podPlaying ? (
                              <Pause className="size-3.5 fill-current" />
                            ) : (
                              <Play className="size-3.5 fill-current" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Pagination */}
                  {!trimmedSearch && totalPages > 1 && (
                    <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        disabled={podPage === 0}
                        onClick={() => setPodPage((p) => Math.max(0, p - 1))}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-[#C8B79E] bg-[#FFFDF8] px-3 text-[11px] font-bold text-[#3A2618] disabled:opacity-40"
                      >
                        <ChevronRight className="size-3.5" />
                        <span>السابقة</span>
                      </button>
                      <span className="text-[11px] font-bold text-[#8C725D] tabular-nums" dir="ltr">
                        {podPage + 1} / {totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={podPage + 1 >= totalPages}
                        onClick={() => setPodPage((p) => Math.min(totalPages - 1, p + 1))}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-[#C8B79E] bg-[#FFFDF8] px-3 text-[11px] font-bold text-[#3A2618] disabled:opacity-40"
                      >
                        <span>التالية</span>
                        <ChevronLeft className="size-3.5" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
