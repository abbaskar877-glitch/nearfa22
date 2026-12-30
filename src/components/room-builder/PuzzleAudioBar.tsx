import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CloudRain,
  Headphones,
  LoaderCircle,
  Pause,
  Play,
  Square,
  Timer,
  Volume2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  formatPodcastTime,
  type PodcastEpisodeFull,
  type PodcastEpisodeSummary,
} from "../../lib/podcasts";
import { playAudio, stopAllSpeech, usePrefs } from "../../lib/prefs";
import { podcastEpisodeQuery, podcastsListQuery } from "../../lib/queries";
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

  // ---------- Background Podcast Player state ----------
  const [selectedEpId, setSelectedEpId] = useState<string | null>(null);
  const [podPlaying, setPodPlaying] = useState(false);
  const [podLineIdx, setPodLineIdx] = useState(0);
  const podPlayingRef = useRef(false);
  const podEpisodeRef = useRef<PodcastEpisodeFull | null>(null);

  const listQuery = useQuery({
    ...podcastsListQuery(-1, "", 0, 20, lang, uiLang),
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

  const stopPodcastPlayback = useCallback(() => {
    podPlayingRef.current = false;
    setPodPlaying(false);
    stopAllSpeech();
  }, []);

  const speakPodcastLine = useCallback(
    async (episode: PodcastEpisodeFull, idx: number) => {
      if (!podPlayingRef.current) return;
      const line = episode.lines[idx];
      if (!line) {
        podPlayingRef.current = false;
        setPodPlaying(false);
        return;
      }
      setPodLineIdx(idx);
      try {
        await playAudio(line.text, {
          lang,
          key: `rb-pod-${episode.id}-${idx}`,
        });
      } catch {
        // continue silently
      }
      if (podPlayingRef.current && podEpisodeRef.current?.id === episode.id) {
        if (idx + 1 < episode.lines.length) {
          void speakPodcastLine(episode, idx + 1);
        } else {
          podPlayingRef.current = false;
          setPodPlaying(false);
        }
      }
    },
    [lang]
  );

  // Start playing automatically once a chosen episode finishes loading
  useEffect(() => {
    const ep = epQuery.data;
    if (!ep || !selectedEpId || ep.id !== selectedEpId) return;
    if (podPlayingRef.current) return;
    podEpisodeRef.current = ep;
    podPlayingRef.current = true;
    setPodPlaying(true);
    setPodLineIdx(0);
    void speakPodcastLine(ep, 0);
  }, [epQuery.data, selectedEpId, speakPodcastLine]);

  // Playback lifecycle is owned by RoomBuilderPage so switching paintings keeps audio running seamlessly.
  useEffect(() => {
    return () => {
      podPlayingRef.current = false;
    };
  }, []);

  const handleSelectEpisode = (ep: PodcastEpisodeSummary) => {
    if (selectedEpId === ep.id) {
      if (podPlaying) {
        stopPodcastPlayback();
      } else if (epQuery.data) {
        podPlayingRef.current = true;
        setPodPlaying(true);
        void speakPodcastLine(epQuery.data, podLineIdx);
      }
      return;
    }
    stopAllSpeech();
    podPlayingRef.current = false;
    setPodPlaying(false);
    setPodLineIdx(0);
    setSelectedEpId(ep.id);
  };

  const currentEpisode = epQuery.data ?? null;

  return (
    <>
      {/* Ultra-clean top bar strip: Podcast + Focus Sounds */}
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
          <span>
            {activeSound ? activeSound.nameAr : "أصوات تركيز"}
          </span>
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

      {/* Focus Sounds Sheet (20 real ambient soundscapes, 15m/30m/60m/endless) */}
      {sheet === "focus" && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#2A1D12]/35 backdrop-blur-[2px]"
          onClick={() => setSheet("none")}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border-t border-[#C8B79E] bg-[#FAF5EB] text-[#3A2618] shadow-[0_-18px_50px_-20px_rgba(40,24,10,0.38)]"
          >
            <div className="flex items-center justify-between border-b border-[#E4D8C4] px-5 py-3.5">
              <div>
                <h2 className="font-display text-[16px] font-black">
                  أصوات التركيز والاسترخاء
                </h2>
                <p className="text-[11px] font-semibold text-[#8C725D]">
                  20 صوتاً مستمراً حتى ساعة كاملة أثناء البازل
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

            {/* Timer + Volume controls */}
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

            {/* Category filter pills */}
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

            {/* 20 Focus Sounds Grid */}
            <div className="grid min-h-0 flex-1 grid-cols-2 gap-2.5 overflow-y-auto px-5 pt-2 pb-[max(1.2rem,env(safe-area-inset-bottom))]">
              {filteredSounds.map((sound) => {
                const isActive = activeSoundId === sound.id;
                return (
                  <button
                    key={sound.id}
                    type="button"
                    onClick={() => toggleFocusSound(sound.id)}
                    className={`flex items-start gap-2.5 rounded-[16px] border p-3 text-start transition active:scale-[0.98] ${
                      isActive
                        ? "border-[#3A2618] bg-[#3A2618] text-[#FAF5EB]"
                        : "border-[#D7C9B3] bg-[#FFFDF8] text-[#3A2618]"
                    }`}
                  >
                    <span className="text-[20px] leading-none">{sound.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[12px] font-extrabold">
                          {sound.nameAr}
                        </span>
                        {isActive && (
                          <Pause className="size-3 shrink-0 fill-current" />
                        )}
                      </div>
                      <p
                        className={`mt-0.5 line-clamp-1 text-[10px] font-medium ${
                          isActive ? "text-[#FAF5EB]/78" : "text-[#8C725D]"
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

      {/* Podcast Sheet (real app podcast episodes playing right behind the puzzle) */}
      {sheet === "podcast" && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#2A1D12]/35 backdrop-blur-[2px]"
          onClick={() => setSheet("none")}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border-t border-[#C8B79E] bg-[#FAF5EB] text-[#3A2618] shadow-[0_-18px_50px_-20px_rgba(40,24,10,0.38)]"
          >
            <div className="flex items-center justify-between border-b border-[#E4D8C4] px-5 py-3.5">
              <div>
                <h2 className="font-display text-[16px] font-black">
                  استماع لبودكاست أثناء اللعب
                </h2>
                <p className="text-[11px] font-semibold text-[#8C725D]">
                  شغّل أي حلقة وأغلق النافذة لتكمل البازل بصوتها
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

            {currentEpisode && (
              <div className="flex items-center justify-between gap-3 border-b border-[#E4D8C4] bg-[#EFE5D5]/65 px-5 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-extrabold">
                    {currentEpisode.arabicTitle}
                  </p>
                  <p className="truncate text-[10.5px] font-semibold text-[#7A624E]">
                    {podPlaying ? "يعمل الآن في الخلفية" : "متوقف مؤقتاً"} · سطر{" "}
                    {podLineIdx + 1} / {currentEpisode.lines.length}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (podPlaying) stopPodcastPlayback();
                      else {
                        podPlayingRef.current = true;
                        setPodPlaying(true);
                        void speakPodcastLine(currentEpisode, podLineIdx);
                      }
                    }}
                    className="grid size-9 place-items-center rounded-full bg-[#3A2618] text-[#FAF5EB]"
                  >
                    {podPlaying ? (
                      <Pause className="size-4" />
                    ) : (
                      <Play className="size-4" />
                    )}
                  </button>
                  <Link
                    to={`/podcasts/${currentEpisode.id}`}
                    className="rounded-full border border-[#C8B79E] bg-[#FFFDF8] px-2.5 py-1.5 text-[10.5px] font-bold text-[#3A2618]"
                  >
                    المشغّل
                  </Link>
                </div>
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3 pb-[max(1.2rem,env(safe-area-inset-bottom))]">
              {listQuery.isLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-[12.5px] font-semibold text-[#8C725D]">
                  <LoaderCircle className="size-4 animate-spin" />
                  <span>جارٍ تحميل حلقات البودكاست...</span>
                </div>
              ) : listQuery.isError || !(listQuery.data?.items?.length) ? (
                <div className="py-10 text-center">
                  <p className="text-[12.5px] font-semibold text-[#8C725D]">
                    تعذّر تحميل القائمة الآن
                  </p>
                  <Link
                    to="/podcasts"
                    className="mt-3 inline-flex rounded-full bg-[#3A2618] px-4 py-2 text-[12px] font-bold text-[#FAF5EB]"
                  >
                    فتح صفحة البودكاست
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#E4D8C4] overflow-hidden rounded-[18px] border border-[#D7C9B3] bg-[#FFFDF8]">
                  {listQuery.data.items.map((ep) => {
                    const isSelected = selectedEpId === ep.id;
                    const isLoadingThis = isSelected && epQuery.isFetching;
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={() => handleSelectEpisode(ep)}
                        className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-start transition ${
                          isSelected ? "bg-[#F3EBDD]" : "hover:bg-[#FAF5EB]"
                        }`}
                      >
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
                            <Pause className="size-3.5" />
                          ) : (
                            <Play className="size-3.5" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
