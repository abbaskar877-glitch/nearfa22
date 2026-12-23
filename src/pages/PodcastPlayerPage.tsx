import React, { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Languages,
  LoaderCircle,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { AudioCover, getAudioPalette } from "../components/AudioCover";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { Button } from "../components/ui/button";
import { markDailyRoutineStep } from "../lib/dailyRoutine";
import { recordGoalActivity } from "../lib/goals";
import { emitNiEvent } from "../lib/niCompanion";
import {
  formatPodcastTime,
  type PodcastEpisodeFull,
  type PodcastLine,
  type PodcastVoicePresetId,
} from "../lib/podcasts";
import {
  fetchNeuralTtsBlobUrl,
  scopedStorageKey,
  speak,
  SPEECH_LOCALE,
  stopAllSpeech,
  usePrefs,
  useSpeechPlayback,
} from "../lib/prefs";
import { podcastEpisodeQuery, wordLookupQuery } from "../lib/queries";
import { recordTodayStudiedBatch } from "../lib/reviewStore";
import { recordStudyActivity } from "../lib/studyActivity";
import { cn } from "../lib/utils";

const PODCAST_SPEEDS = [0.75, 0.85, 1, 1.15, 1.25] as const;
type PodcastSpeed = (typeof PODCAST_SPEEDS)[number];

const SPEED_KEY = "lugha-podcast-speed-v1";
const VOICE_PRESET_KEY = "lugha-podcast-voice-preset-v1";

interface PodcastWordToken {
  text: string;
  start: number;
  end: number;
}

function tokenizePodcastWords(line: string, lang = "en"): PodcastWordToken[] {
  const norm = lang.trim().toLowerCase().split("-")[0];
  if (
    (norm === "ja" || norm === "zh" || norm === "th") &&
    typeof Intl !== "undefined" &&
    "Segmenter" in Intl
  ) {
    const Seg = Intl.Segmenter as unknown as new (
      locale: string,
      opts: { granularity: string },
    ) => { segment(s: string): Iterable<{ segment: string; index: number; isWordLike?: boolean }> };
    const segLocale = norm === "zh" ? "zh-CN" : norm === "th" ? "th" : "ja";
    const segs = [...new Seg(segLocale, { granularity: "word" }).segment(line)].filter(
      (s) => s.isWordLike,
    );
    if (segs.length > 0) {
      return segs.map((s) => ({
        text: s.segment,
        start: s.index,
        end: s.index + s.segment.length,
      }));
    }
  }
  return [...line.matchAll(/\S+/g)].map((m) => ({
    text: m[0],
    start: m.index ?? 0,
    end: (m.index ?? 0) + m[0].length,
  }));
}

function splitPodcastChunks(tokens: PodcastWordToken[]): [number, number][] {
  if (!tokens.length) return [];
  const chunks: [number, number][] = [];
  let start = 0;
  tokens.forEach((tok, idx) => {
    const spanChars = tok.end - tokens[start].start;
    if (
      /[.!?…؟。！？]["'”’»)\]]*$/.test(tok.text) ||
      idx - start >= 24 ||
      spanChars >= 360 ||
      idx === tokens.length - 1
    ) {
      chunks.push([start, idx]);
      start = idx + 1;
    }
  });
  return chunks;
}

function estimatePodcastWordSec(word: string, rate: number): number {
  const letters = Math.max(1, word.replace(/[^\p{L}\p{N}]/gu, "").length);
  const pause = /[.!?…؟。！？]["'”’)]*$/.test(word)
    ? 0.42
    : /[,;:،؛、]["'”’)]*$/.test(word)
      ? 0.2
      : 0;
  return (0.14 + letters * 0.062 + pause) / Math.max(0.5, rate);
}

function readSavedSpeed(): PodcastSpeed {
  try {
    const raw = Number(localStorage.getItem(SPEED_KEY));
    if (PODCAST_SPEEDS.includes(raw as PodcastSpeed)) return raw as PodcastSpeed;
  } catch {
    // ignore
  }
  return 1;
}

function readSavedPreset(): PodcastVoicePresetId {
  try {
    const raw = localStorage.getItem(VOICE_PRESET_KEY);
    if (raw === "pair2") return "pair2";
  } catch {
    // ignore
  }
  return "pair1";
}

function cleanClickableWord(raw: string): string {
  return raw
    .replace(
      /^[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+|[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+$/g,
      "",
    )
    .trim();
}

function resolveLineVoice(line: PodcastLine, preset: PodcastVoicePresetId) {
  if (preset === "pair2") {
    return line.speaker === "a" ? "m2" : "f2";
  }
  return line.speaker === "a" ? "m1" : "f1";
}

function getNeuralRates(speed: PodcastSpeed): { fetchRate: number; playbackRate: number } {
  if (speed <= 0.75) return { fetchRate: 0.75, playbackRate: 0.96 };
  if (speed <= 0.85) return { fetchRate: 0.78, playbackRate: 1.05 };
  if (speed >= 1.15) return { fetchRate: 1.15, playbackRate: speed === 1.25 ? 1.08 : 1.0 };
  return { fetchRate: 1.0, playbackRate: 1.0 };
}

export function PodcastPlayerPage() {
  return <PodcastPlayerPageInner />;
}

function PodcastPlayerPageInner() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialAutoPlay = Boolean((location.state as { autoPlay?: boolean } | null)?.autoPlay);

  const [prefs] = usePrefs();
  const lang = prefs.active;
  const uiLang = prefs.uiLang || "ar";
  const speechLang = SPEECH_LOCALE[lang] ?? lang;

  const query = useQuery(podcastEpisodeQuery(id, lang, uiLang));
  const episode = query.data;

  const [speed, setSpeed] = useState<PodcastSpeed>(readSavedSpeed);
  const [voicePreset, setVoicePreset] = useState<PodcastVoicePresetId>(readSavedPreset);
  const [showPron, setShowPron] = useState(true);
  const [showTrans, setShowTrans] = useState(true);
  const [autoFollow, setAutoFollow] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [lineProgressFrac, setLineProgressFrac] = useState(0);
  const [activeWordIdx, setActiveWordIdx] = useState(-1);
  const [isCompleted, setIsCompleted] = useState(false);

  const [selectedWord, setSelectedWord] = useState<{
    word: string;
    lineIdx: number;
    wordIdx: number;
    context: string;
  } | null>(null);

  const speech = useSpeechPlayback();
  const wordLookup = useQuery(
    wordLookupQuery(lang, selectedWord?.word ?? "", selectedWord?.context ?? ""),
  );

  const storageKey = scopedStorageKey(`lugha-podcast-v1-${id}`, lang);

  // Playback engine refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sharedAudioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const gapTimerRef = useRef<number | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const runIdRef = useRef(0);
  const isPlayingRef = useRef(false);
  const speedRef = useRef<PodcastSpeed>(speed);
  const presetRef = useRef<PodcastVoicePresetId>(voicePreset);
  const episodeRef = useRef<PodcastEpisodeFull | undefined>(episode);
  const lineRefs = useRef<Map<number, HTMLElement>>(new Map());
  const activeWordElRef = useRef<HTMLButtonElement | null>(null);
  const autoPlayedIdRef = useRef<string | null>(null);

  const ensureSharedAudio = useCallback(() => {
    if (typeof Audio === "undefined") return null;
    if (!sharedAudioRef.current) {
      const a = new Audio();
      a.preload = "auto";
      sharedAudioRef.current = a;
    }
    return sharedAudioRef.current;
  }, []);

  useEffect(() => {
    speedRef.current = speed;
    if (audioRef.current) {
      audioRef.current.playbackRate = getNeuralRates(speed).playbackRate;
    }
  }, [speed]);

  useEffect(() => {
    presetRef.current = voicePreset;
  }, [voicePreset]);

  useEffect(() => {
    episodeRef.current = episode;
  }, [episode]);

  const stopAudioEngine = useCallback(() => {
    runIdRef.current += 1;
    isPlayingRef.current = false;
    setIsPlaying(false);
    setIsBuffering(false);
    setActiveWordIdx(-1);
    if (fallbackTimerRef.current !== null) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (gapTimerRef.current !== null) {
      window.clearTimeout(gapTimerRef.current);
      gapTimerRef.current = null;
    }
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    if (audioRef.current) {
      const a = audioRef.current;
      a.onplay = null;
      a.ontimeupdate = null;
      a.onloadedmetadata = null;
      a.onended = null;
      a.onerror = null;
      try {
        a.pause();
      } catch {
        // ignore
      }
      audioRef.current = null;
    }
  }, []);

  // Load saved progress when episode changes
  useEffect(() => {
    stopAudioEngine();
    stopAllSpeech();
    setAudioError(null);
    setSelectedWord(null);
    setLineProgressFrac(0);
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { completed?: boolean; lastLineIdx?: number };
        setIsCompleted(Boolean(parsed.completed));
        setCurrentLineIdx(Math.max(0, parsed.lastLineIdx ?? 0));
      } else {
        setIsCompleted(false);
        setCurrentLineIdx(0);
      }
    } catch {
      setIsCompleted(false);
      setCurrentLineIdx(0);
    }
  }, [storageKey, stopAudioEngine]);

  useEffect(() => {
    return () => {
      stopAudioEngine();
      stopAllSpeech();
    };
  }, [stopAudioEngine]);

  const recordEpisodeProgress = useCallback(
    (lineIdx: number, completedFlag: boolean) => {
      const ep = episodeRef.current;
      if (!ep) return;
      const line = ep.lines[lineIdx];
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({
            completed: completedFlag,
            lastLineIdx: lineIdx,
            elapsedSec: line ? line.startSec : 0,
          }),
        );
        window.dispatchEvent(new Event("lugha-sync"));
      } catch {
        // ignore
      }
    },
    [storageKey],
  );

  const markEpisodeCompleted = useCallback(() => {
    const ep = episodeRef.current;
    if (!ep) return;
    setIsCompleted(true);
    recordEpisodeProgress(Math.max(0, ep.lines.length - 1), true);
    recordStudyActivity(lang);
    recordGoalActivity(lang, { podcasts: 1, xp: 35 }, `podcast:${ep.id}`);
    markDailyRoutineStep("immersion", lang);
    emitNiEvent("stage_complete", "بودكاست صوتي");

    // Save episode key expressions & notable dialogue lines into Today's Review ("مراجعة اليوم")
    const drafts = [
      ...ep.vocabHighlights.map((v) => ({
        kind: (v.term.split(/\s+/).length >= 5 ? "sentence" : "word") as "word" | "sentence",
        target: v.term,
        meaningAr: v.translation,
        pron: v.pron,
        lang,
        sourceType: "podcast" as const,
        sourceLabelAr: `بودكاست ${ep.cefrCode} · ${ep.arabicTitle}`,
        sourceUrl: `/podcasts/${ep.id}`,
      })),
      ...ep.lines
        .filter((l) => l.chapterIdx === 1 || l.chapterIdx === 3)
        .slice(0, 6)
        .map((l) => ({
          kind: "sentence" as const,
          target: l.text,
          meaningAr: l.translation,
          pron: l.pron,
          lang,
          sourceType: "podcast" as const,
          sourceLabelAr: `بودكاست ${ep.cefrCode} · ${ep.arabicTitle}`,
          sourceUrl: `/podcasts/${ep.id}`,
        })),
    ];
    recordTodayStudiedBatch(drafts, lang);
  }, [lang, recordEpisodeProgress]);

  const prefetchUpcomingTurns = useCallback(
    (fromIdx: number) => {
      const ep = episodeRef.current;
      if (!ep) return;
      const { fetchRate } = getNeuralRates(speedRef.current);
      const preset = presetRef.current;
      for (let offset = 1; offset <= 3; offset++) {
        const nextLine = ep.lines[fromIdx + offset];
        if (!nextLine) break;
        const voiceSlot = resolveLineVoice(nextLine, preset);
        const tokens = tokenizePodcastWords(nextLine.text, lang);
        const chunks = splitPodcastChunks(tokens);
        const firstRange = chunks[0];
        const firstText = firstRange
          ? nextLine.text.slice(tokens[firstRange[0]].start, tokens[firstRange[1]].end)
          : nextLine.text;
        if (firstText.trim()) {
          void fetchNeuralTtsBlobUrl(
            firstText,
            speechLang,
            fetchRate,
            voiceSlot,
            "podcast",
          ).catch(() => {});
        }
      }
    },
    [lang, speechLang],
  );

  const playFromLine = useCallback(
    (startIdx: number) => {
      const ep = episodeRef.current;
      if (!ep || !ep.lines.length) return;
      const clampedIdx = Math.max(0, Math.min(ep.lines.length - 1, startIdx));

      stopAllSpeech();
      if (fallbackTimerRef.current !== null) {
        window.clearInterval(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      if (gapTimerRef.current !== null) {
        window.clearTimeout(gapTimerRef.current);
        gapTimerRef.current = null;
      }
      if (pollTimerRef.current !== null) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (audioRef.current) {
        try {
          audioRef.current.pause();
          audioRef.current.onplay = null;
          audioRef.current.ontimeupdate = null;
          audioRef.current.onloadedmetadata = null;
          audioRef.current.onended = null;
          audioRef.current.onerror = null;
        } catch {
          // ignore
        }
        audioRef.current = null;
      }

      // Prime reusable audio element synchronously within the user tap gesture (fixes iOS/Android autoplay blocks)
      const sharedEl = ensureSharedAudio();
      if (sharedEl) {
        try {
          sharedEl.muted = true;
          const p = sharedEl.play();
          if (p && typeof p.then === "function") {
            p.then(() => {
              sharedEl.pause();
              sharedEl.muted = false;
            }).catch(() => {
              sharedEl.muted = false;
            });
          } else {
            sharedEl.muted = false;
          }
        } catch {
          sharedEl.muted = false;
        }
      }

      const myRun = ++runIdRef.current;
      isPlayingRef.current = true;
      setIsPlaying(true);
      setAudioError(null);

      const playTurn = async (lineIdx: number, chunkIdx = 0) => {
        if (runIdRef.current !== myRun || !isPlayingRef.current) return;
        const currentEp = episodeRef.current;
        if (!currentEp) return;
        if (lineIdx >= currentEp.lines.length) {
          stopAudioEngine();
          markEpisodeCompleted();
          toast.success("أتممت الاستماع إلى الحلقة كاملة! تم حفظ أهم العبارات في مراجعة اليوم");
          if (autoAdvance && currentEp.nextId) {
            navigate(`/podcasts/${currentEp.nextId}`, { state: { autoPlay: true } });
          }
          return;
        }

        const line = currentEp.lines[lineIdx];
        const tokens = tokenizePodcastWords(line.text, lang);
        const chunks = splitPodcastChunks(tokens);
        setCurrentLineIdx(lineIdx);
        if (chunkIdx === 0) {
          setLineProgressFrac(0);
          setActiveWordIdx(tokens.length > 0 ? 0 : -1);
          recordEpisodeProgress(lineIdx, isCompleted);
          prefetchUpcomingTurns(lineIdx);
        }

        if (chunkIdx >= chunks.length) {
          const nextIdx = lineIdx + 1;
          const nextLine = currentEp.lines[nextIdx];
          const switchSpeaker = nextLine && nextLine.speaker !== line.speaker;
          const pauseMs = switchSpeaker ? 210 : 90;
          gapTimerRef.current = window.setTimeout(() => {
            if (runIdRef.current === myRun && isPlayingRef.current) {
              void playTurn(nextIdx, 0);
            }
          }, pauseMs);
          return;
        }

        const [fromIdx, toIdx] = chunks[chunkIdx];
        const chunkText = line.text.slice(tokens[fromIdx].start, tokens[toIdx].end);
        const voiceSlot = resolveLineVoice(line, presetRef.current);
        const { fetchRate, playbackRate } = getNeuralRates(speedRef.current);

        // Prefetch the next chunk within this same turn for seamless playback
        if (chunkIdx + 1 < chunks.length) {
          const [nFrom, nTo] = chunks[chunkIdx + 1];
          const nextChunkText = line.text.slice(tokens[nFrom].start, tokens[nTo].end);
          void fetchNeuralTtsBlobUrl(
            nextChunkText,
            speechLang,
            fetchRate,
            voiceSlot,
            "podcast",
          ).catch(() => {});
        }

        setIsBuffering(true);

        let blobUrl: string | null = null;
        try {
          blobUrl = await fetchNeuralTtsBlobUrl(
            chunkText,
            speechLang,
            fetchRate,
            voiceSlot,
            "podcast",
          );
        } catch {
          try {
            blobUrl = await fetchNeuralTtsBlobUrl(
              chunkText,
              speechLang,
              fetchRate,
              voiceSlot,
              "default",
            );
          } catch {
            blobUrl = null;
          }
        }

        if (runIdRef.current !== myRun || !isPlayingRef.current) return;
        setIsBuffering(false);

        const playWithBrowserSpeechFallback = (fallbackText: string, onDone: () => void) => {
          if (typeof window === "undefined" || !window.speechSynthesis) {
            stopAudioEngine();
            setAudioError("تعذر تشغيل الصوت على هذا المتصفح حالياً. اضغط تشغيل لإعادة المحاولة.");
            return;
          }
          try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(fallbackText);
            utter.lang = speechLang;
            utter.rate = Math.max(0.7, Math.min(1.25, speedRef.current));
            const voices = window.speechSynthesis.getVoices();
            const base = speechLang.toLowerCase().split("-")[0];
            const match =
              voices.find((v) => v.lang.toLowerCase().startsWith(speechLang.toLowerCase())) ??
              voices.find((v) => v.lang.toLowerCase().startsWith(base));
            if (match) utter.voice = match;
            const startedAt = Date.now();
            const estMs = Math.max(
              1000,
              tokens
                .slice(fromIdx, toIdx + 1)
                .reduce((acc, tk) => acc + estimatePodcastWordSec(tk.text, speedRef.current) * 1000, 0),
            );
            setActiveWordIdx(fromIdx);
            if (fallbackTimerRef.current !== null) window.clearInterval(fallbackTimerRef.current);
            fallbackTimerRef.current = window.setInterval(() => {
              if (runIdRef.current !== myRun || !isPlayingRef.current) {
                if (fallbackTimerRef.current !== null) {
                  window.clearInterval(fallbackTimerRef.current);
                  fallbackTimerRef.current = null;
                }
                return;
              }
              const frac = Math.min(0.98, (Date.now() - startedAt) / estMs);
              const span = Math.max(1, toIdx - fromIdx + 1);
              setLineProgressFrac(Math.min(1, (fromIdx + frac * span) / Math.max(1, tokens.length)));
              setActiveWordIdx(Math.min(toIdx, fromIdx + Math.floor(frac * span)));
            }, 90);
            utter.onend = () => {
              if (fallbackTimerRef.current !== null) {
                window.clearInterval(fallbackTimerRef.current);
                fallbackTimerRef.current = null;
              }
              if (runIdRef.current === myRun && isPlayingRef.current) {
                onDone();
              }
            };
            utter.onerror = () => {
              if (fallbackTimerRef.current !== null) {
                window.clearInterval(fallbackTimerRef.current);
                fallbackTimerRef.current = null;
              }
              if (runIdRef.current === myRun) {
                stopAudioEngine();
                setAudioError("تعذر تشغيل الصوت حالياً. اضغط تشغيل لإعادة المحاولة.");
              }
            };
            window.speechSynthesis.speak(utter);
          } catch {
            stopAudioEngine();
            setAudioError("تعذر تشغيل الصوت حالياً. اضغط تشغيل لإعادة المحاولة.");
          }
        };

        if (!blobUrl) {
          playWithBrowserSpeechFallback(chunkText, () => {
            void playTurn(lineIdx, chunkIdx + 1);
          });
          return;
        }

        if (pollTimerRef.current !== null) {
          window.clearInterval(pollTimerRef.current);
          pollTimerRef.current = null;
        }
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }

        const chunkWeights: number[] = [];
        let totalChunkWeight = 0;
        for (let k = fromIdx; k <= toIdx; k++) {
          const w = estimatePodcastWordSec(tokens[k].text, playbackRate);
          chunkWeights.push(w);
          totalChunkWeight += w;
        }
        const safeChunkWeight = totalChunkWeight || 1;
        const chunkTokenSpan = Math.max(1, toIdx - fromIdx + 1);
        const totalLineTokens = Math.max(1, tokens.length);

        const audio = ensureSharedAudio() ?? new Audio();
        audio.muted = false;
        audio.src = blobUrl;
        audio.preload = "auto";
        audio.playbackRate = playbackRate;
        audioRef.current = audio;
        setActiveWordIdx(fromIdx);

        const syncWordPosition = () => {
          if (runIdRef.current !== myRun || audioRef.current !== audio) return;
          const dur =
            Number.isFinite(audio.duration) && audio.duration > 0
              ? audio.duration
              : safeChunkWeight;
          const frac = Math.min(0.999, Math.max(0, audio.currentTime / Math.max(0.25, dur)));

          const progressedTokens = fromIdx + frac * chunkTokenSpan;
          setLineProgressFrac(Math.min(1, progressedTokens / totalLineTokens));

          const targetW = frac * safeChunkWeight;
          let acc = 0;
          let wIdx = fromIdx;
          for (let k = 0; k < chunkWeights.length; k++) {
            acc += chunkWeights[k];
            if (targetW <= acc) {
              wIdx = fromIdx + k;
              break;
            }
            wIdx = fromIdx + k;
          }
          setActiveWordIdx((prev) => (prev === wIdx ? prev : wIdx));
        };

        const tickRaf = () => {
          if (runIdRef.current !== myRun || audioRef.current !== audio) return;
          syncWordPosition();
          if (!audio.paused && !audio.ended) {
            rafRef.current = requestAnimationFrame(tickRaf);
          }
        };

        audio.ontimeupdate = syncWordPosition;
        audio.onloadedmetadata = syncWordPosition;
        audio.onplay = () => {
          if (runIdRef.current !== myRun) return;
          syncWordPosition();
          rafRef.current = requestAnimationFrame(tickRaf);
          if (pollTimerRef.current !== null) window.clearInterval(pollTimerRef.current);
          pollTimerRef.current = window.setInterval(syncWordPosition, 75);
        };

        audio.onended = () => {
          if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          if (pollTimerRef.current !== null) {
            window.clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
          }
          if (audioRef.current === audio) audioRef.current = null;
          if (runIdRef.current !== myRun || !isPlayingRef.current) return;
          void playTurn(lineIdx, chunkIdx + 1);
        };

        audio.onerror = () => {
          if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          if (pollTimerRef.current !== null) {
            window.clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
          }
          if (audioRef.current === audio) audioRef.current = null;
          if (runIdRef.current !== myRun) return;
          playWithBrowserSpeechFallback(chunkText, () => {
            void playTurn(lineIdx, chunkIdx + 1);
          });
        };

        try {
          await audio.play();
        } catch {
          if (runIdRef.current !== myRun) return;
          playWithBrowserSpeechFallback(chunkText, () => {
            void playTurn(lineIdx, chunkIdx + 1);
          });
        }
      };

      void playTurn(clampedIdx, 0);
    },
    [
      autoAdvance,
      ensureSharedAudio,
      isCompleted,
      lang,
      markEpisodeCompleted,
      navigate,
      prefetchUpcomingTurns,
      recordEpisodeProgress,
      speechLang,
      stopAudioEngine,
    ],
  );

  // Pre-warm the active episode's opening audio line as soon as it loads so Play starts instantly
  useEffect(() => {
    if (!episode || !episode.lines.length) return;
    const startIdx = Math.max(0, Math.min(episode.lines.length - 1, currentLineIdx));
    const line = episode.lines[startIdx];
    if (!line) return;
    const voiceSlot = resolveLineVoice(line, presetRef.current);
    const { fetchRate } = getNeuralRates(speedRef.current);
    const tokens = tokenizePodcastWords(line.text, lang);
    const chunks = splitPodcastChunks(tokens);
    const firstRange = chunks[0];
    const firstText = firstRange
      ? line.text.slice(tokens[firstRange[0]].start, tokens[firstRange[1]].end)
      : line.text;
    if (firstText.trim()) {
      void fetchNeuralTtsBlobUrl(firstText, speechLang, fetchRate, voiceSlot, "podcast").catch(
        () => {},
      );
    }
    prefetchUpcomingTurns(startIdx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episode?.id, speechLang, lang]);

  // Auto-play on next episode transition if requested
  useEffect(() => {
    if (
      initialAutoPlay &&
      episode &&
      autoPlayedIdRef.current !== episode.id &&
      !isPlayingRef.current
    ) {
      autoPlayedIdRef.current = episode.id;
      playFromLine(0);
    }
  }, [initialAutoPlay, episode, playFromLine]);

  // Smoothly auto-scroll both active line & active word inside comfortable viewport band
  useEffect(() => {
    if (!autoFollow || !isPlaying) return;
    const targetEl = activeWordElRef.current ?? lineRefs.current.get(currentLineIdx);
    if (!targetEl) return;
    const rect = targetEl.getBoundingClientRect();
    if (rect.top < 110 || rect.bottom > window.innerHeight - 130) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [currentLineIdx, activeWordIdx, autoFollow, isPlaying]);

  const togglePlayPause = () => {
    if (isPlaying) {
      stopAudioEngine();
    } else {
      playFromLine(currentLineIdx);
    }
  };

  const seekToSeconds = (targetSec: number) => {
    if (!episode || !episode.lines.length) return;
    const clampedSec = Math.max(0, Math.min(episode.durationSec, targetSec));
    let targetIdx = episode.lines.findIndex(
      (l) => clampedSec >= l.startSec && clampedSec < l.endSec,
    );
    if (targetIdx === -1) {
      targetIdx = clampedSec >= episode.durationSec - 1 ? episode.lines.length - 1 : 0;
    }
    setCurrentLineIdx(targetIdx);
    setLineProgressFrac(0);
    recordEpisodeProgress(targetIdx, isCompleted);
    if (isPlaying) {
      playFromLine(targetIdx);
    }
  };

  const changeSpeed = (nextSpeed: PodcastSpeed) => {
    setSpeed(nextSpeed);
    try {
      localStorage.setItem(SPEED_KEY, String(nextSpeed));
    } catch {
      // ignore
    }
  };

  const changeVoicePreset = (nextPreset: PodcastVoicePresetId) => {
    setVoicePreset(nextPreset);
    try {
      localStorage.setItem(VOICE_PRESET_KEY, nextPreset);
    } catch {
      // ignore
    }
    if (isPlaying) {
      playFromLine(currentLineIdx);
    }
  };

  const handleWordClick = (rawWord: string, lineIdx: number, wordIdx: number, context: string) => {
    const clean = cleanClickableWord(rawWord);
    if (!clean) return;
    if (
      selectedWord &&
      selectedWord.lineIdx === lineIdx &&
      selectedWord.wordIdx === wordIdx
    ) {
      setSelectedWord(null);
      return;
    }
    if (isPlaying) {
      stopAudioEngine();
    }
    setSelectedWord({ word: clean, lineIdx, wordIdx, context });
    if (prefs.sound) {
      speak(clean, lang, 0.9, `pod-word-${lineIdx}-${wordIdx}`);
    }
  };

  if (query.isPending) {
    return (
      <main className="mx-auto min-h-screen max-w-4xl px-4 pb-12 pt-5">
        <header className="flex items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 rounded-xl">
            <Link to="/podcasts" aria-label="رجوع للبودكاست">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 className="text-sm font-bold">البودكاست الصوتي</h1>
        </header>
        <div className="py-24 text-center">
          <LoaderCircle className="mx-auto size-8 animate-spin text-primary" />
          <p className="mt-3 text-xs text-muted-foreground">جارِ تجهيز الحلقة الصوتية والنص الكامل…</p>
        </div>
      </main>
    );
  }

  if (query.isError || !episode) {
    return (
      <main className="mx-auto min-h-screen max-w-4xl px-4 pb-12 pt-5">
        <header className="flex items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 rounded-xl">
            <Link to="/podcasts" aria-label="رجوع للبودكاست">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 className="text-sm font-bold">البودكاست الصوتي</h1>
        </header>
        <div className="surface mt-10 rounded-3xl p-8 text-center">
          <h2 className="text-base font-bold">تعذر تحميل الحلقة</h2>
          <p className="mt-1 text-xs text-muted-foreground">لم نجد الحلقة المطلوبة أو حدث انقطاع مؤقت.</p>
          <Button asChild size="sm" className="mt-4 h-10 rounded-xl px-5 text-xs">
            <Link to="/podcasts">العودة لجميع الحلقات</Link>
          </Button>
        </div>
      </main>
    );
  }

  const activeLine = episode.lines[currentLineIdx] ?? episode.lines[0];
  const currentElapsedSec = activeLine
    ? Math.min(
        episode.durationSec,
        activeLine.startSec + (activeLine.endSec - activeLine.startSec) * lineProgressFrac,
      )
    : 0;
  const activeChapter =
    episode.chapters.find((ch) => ch.index === activeLine?.chapterIdx) ?? episode.chapters[0];
  const hostDisplayA = voicePreset === "pair2" ? "عمر" : "آدم";
  const hostDisplayB = voicePreset === "pair2" ? "نور" : "ليلى";
  const currentHostLabel = activeLine?.speaker === "a" ? hostDisplayA : hostDisplayB;
  const posterPalette = getAudioPalette(episode.id, episode.title, episode.episodeNumber);

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 pb-32 pt-4 sm:px-6">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-11 shrink-0 rounded-xl">
            <Link to="/podcasts" aria-label="رجوع لقائمة البودكاست">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium text-muted-foreground tabular-nums">
              <span dir="ltr" className="font-display font-bold text-primary">
                {episode.cefrCode}
              </span>{" "}
              · الحلقة {episode.episodeNumber}/30 · {episode.topicTagAr} · صوتي فقط
            </p>
            <h1 className="truncate text-sm font-bold text-foreground sm:text-base">
              {episode.arabicTitle}
            </h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {episode.prevId && (
            <Button asChild variant="secondary" size="icon" className="size-10 rounded-xl">
              <Link to={`/podcasts/${episode.prevId}`} aria-label="الحلقة السابقة">
                <ChevronRight className="size-4" />
              </Link>
            </Button>
          )}
          {episode.nextId && (
            <Button asChild variant="secondary" size="icon" className="size-10 rounded-xl">
              <Link to={`/podcasts/${episode.nextId}`} aria-label="الحلقة التالية">
                <ChevronLeft className="size-4" />
              </Link>
            </Button>
          )}
        </div>
      </header>

      {/* Main Responsive Layout: Audio Studio Deck + Full Transcript */}
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* LEFT/TOP: Audio-Only Studio Player (Photo-Free Waveform Deck) */}
        <aside className="surface overflow-hidden rounded-3xl p-4 sm:p-5 lg:sticky lg:top-4 lg:col-span-5">
          {/* Vintage Illustrated Poster Hero Sleeve */}
          <div
            className="relative flex items-center gap-3.5 overflow-hidden rounded-[14px] p-3 shadow-sm sm:gap-4 sm:p-3.5"
            style={{
              background: posterPalette.bg,
              border: `2px solid ${posterPalette.outerFrame}`,
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[4px] rounded-[10px]"
              style={{ border: `0.8px solid ${posterPalette.innerBorder}88` }}
            />
            <AudioCover
              id={episode.id}
              title={episode.title}
              arabicTitle={episode.arabicTitle}
              cefrCode={episode.cefrCode}
              episodeNumber={episode.episodeNumber}
              durationSec={episode.durationSec}
              variant="card"
              size="sm"
              isPlaying={isPlaying}
              className="relative z-10 w-[104px] shrink-0 sm:w-[116px]"
            />

            <div className="relative z-10 min-w-0 flex-1 space-y-1.5">
              <p
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
                style={{ color: posterPalette.subtext }}
              >
                <Headphones className="size-3.5 shrink-0" />
                <span>المتحدث الآن: {currentHostLabel}</span>
              </p>
              <h2
                dir="auto"
                className="line-clamp-2 text-[17px] font-bold leading-snug sm:text-[19px]"
                style={{
                  color: posterPalette.cream,
                  fontFamily: '"Amiri", Georgia, "IBM Plex Sans Arabic", serif',
                }}
              >
                {episode.arabicTitle || episode.title}
              </h2>
              <p
                dir="auto"
                className="truncate text-[11px] opacity-85"
                style={{ color: posterPalette.subtext }}
              >
                {episode.title}
              </p>
              <p
                className="truncate text-[11px] opacity-80"
                style={{ color: posterPalette.subtext }}
              >
                {activeChapter?.titleAr}
              </p>
              <p
                className="text-[10.5px] opacity-75 tabular-nums"
                style={{ color: posterPalette.subtext }}
              >
                {episode.wordCount.toLocaleString("en")} كلمة · {episode.lineCount} فقرة حوارية
              </p>
            </div>
          </div>

          {/* Interactive Timeline Scrubber */}
          <div className="mt-5 space-y-1.5" dir="ltr">
            <input
              type="range"
              aria-label="مؤشر وقت الحلقة الصوتية"
              min={0}
              max={episode.durationSec}
              step={1}
              value={Math.round(currentElapsedSec)}
              onChange={(e) => seekToSeconds(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-primary"
            />
            <div className="flex items-center justify-between font-display text-[11px] font-semibold text-muted-foreground tabular-nums">
              <span>{formatPodcastTime(currentElapsedSec)}</span>
              <span>{formatPodcastTime(episode.durationSec)}</span>
            </div>
          </div>

          {/* Transport Controls */}
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => seekToSeconds(currentElapsedSec - 15)}
              aria-label="رجوع 15 ثانية"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-2xl border border-border bg-secondary/70 px-3 text-xs font-bold text-foreground transition hover:bg-secondary active:scale-95 whitespace-nowrap"
            >
              <RotateCcw className="size-4" />
              <span className="tabular-nums">15</span>
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPlaying ? "إيقاف مؤقت" : "تشغيل البودكاست"}
              className="grid size-14 shrink-0 place-items-center rounded-full shadow-md transition hover:opacity-95 active:scale-95"
              style={{
                backgroundColor: posterPalette.solid,
                color: posterPalette.cream,
                border: `2px solid ${posterPalette.outerFrame}`,
              }}
            >
              {isBuffering ? (
                <LoaderCircle className="size-6 animate-spin" />
              ) : isPlaying ? (
                <Pause className="size-6 fill-current" />
              ) : (
                <Play className="size-6 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => seekToSeconds(currentElapsedSec + 15)}
              aria-label="تقديم 15 ثانية"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-2xl border border-border bg-secondary/70 px-3 text-xs font-bold text-foreground transition hover:bg-secondary active:scale-95 whitespace-nowrap"
            >
              <span className="tabular-nums">15</span>
              <RotateCw className="size-4" />
            </button>
          </div>

          {audioError && (
            <p role="alert" className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-center text-xs text-destructive">
              {audioError}
            </p>
          )}

          {/* Speed & Co-Host Voice Preset */}
          <div className="mt-4 space-y-2.5 border-t border-border/70 pt-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-muted-foreground">سرعة الصوت</span>
              <div
                role="group"
                aria-label="سرعة تشغيل البودكاست"
                dir="ltr"
                className="inline-flex items-center gap-0.5 rounded-xl border border-border bg-muted p-0.5"
              >
                {PODCAST_SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={speed === s}
                    onClick={() => changeSpeed(s)}
                    className={cn(
                      "min-h-[34px] rounded-lg px-2 font-display text-[11px] font-semibold tabular-nums transition whitespace-nowrap",
                      speed === s
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {s}×
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-muted-foreground">ثنائي الإذاعة</span>
              <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted p-0.5">
                <button
                  type="button"
                  onClick={() => changeVoicePreset("pair1")}
                  className={cn(
                    "min-h-[34px] rounded-lg px-2.5 text-[11px] font-semibold transition whitespace-nowrap",
                    voicePreset === "pair1"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  آدم وليلى
                </button>
                <button
                  type="button"
                  onClick={() => changeVoicePreset("pair2")}
                  className={cn(
                    "min-h-[34px] rounded-lg px-2.5 text-[11px] font-semibold transition whitespace-nowrap",
                    voicePreset === "pair2"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  عمر ونور
                </button>
              </div>
            </div>

            {/* Chapter Quick Jumps */}
            <div className="space-y-1.5 pt-1">
              <span className="block text-[11px] font-medium text-muted-foreground">فصول الحلقة</span>
              <div className="flex flex-wrap gap-1.5">
                {episode.chapters.map((ch) => {
                  const isActiveCh = activeChapter?.index === ch.index;
                  return (
                    <button
                      key={ch.index}
                      type="button"
                      onClick={() => {
                        const firstLineIdx = episode.lines.findIndex((l) => l.chapterIdx === ch.index);
                        if (firstLineIdx >= 0) {
                          setCurrentLineIdx(firstLineIdx);
                          setLineProgressFrac(0);
                          playFromLine(firstLineIdx);
                        }
                      }}
                      className={cn(
                        "min-h-[34px] rounded-xl px-2.5 py-1 text-start text-[11px] font-medium transition",
                        isActiveCh
                          ? "bg-primary/15 text-primary font-bold"
                          : "bg-muted/70 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span dir="ltr" className="font-display tabular-nums opacity-75">
                        {formatPodcastTime(ch.startSec)}
                      </span>{" "}
                      · {ch.titleAr}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT/BOTTOM: Interactive Transcript with Pronunciation & Translation */}
        <section className="space-y-4 lg:col-span-7">
          {/* Transcript View Controls */}
          <div className="surface flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={showPron ? "default" : "outline"}
                onClick={() => setShowPron((v) => !v)}
                className="min-h-[38px] gap-1.5 rounded-xl px-3 text-xs whitespace-nowrap"
              >
                <Volume2 className="size-3.5" />
                <span>{showPron ? "إخفاء النطق" : "عرض النطق"}</span>
              </Button>

              <Button
                type="button"
                size="sm"
                variant={showTrans ? "default" : "outline"}
                onClick={() => setShowTrans((v) => !v)}
                className="min-h-[38px] gap-1.5 rounded-xl px-3 text-xs whitespace-nowrap"
              >
                <Languages className="size-3.5" />
                <span>{showTrans ? "إخفاء الترجمة" : "عرض الترجمة"}</span>
              </Button>
            </div>

            <div className="flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => setAutoFollow((v) => !v)}
                className={cn(
                  "min-h-[36px] rounded-xl border px-2.5 font-semibold whitespace-nowrap transition",
                  autoFollow
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground",
                )}
              >
                تتبع تلقائي {autoFollow ? "✓" : ""}
              </button>
              <button
                type="button"
                onClick={() => setAutoAdvance((v) => !v)}
                className={cn(
                  "min-h-[36px] rounded-xl border px-2.5 font-semibold whitespace-nowrap transition",
                  autoAdvance
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground",
                )}
              >
                التالي تلقائياً {autoAdvance ? "✓" : ""}
              </button>
            </div>
          </div>

          <p className="px-1 text-[11.5px] text-muted-foreground">
            اضغط على أي كلمة داخل النص لمعرفة معناها ونطقها أو إضافتها للمراجعة، أو اضغط استمع عند أي جملة للبدء منها فوراً.
          </p>

          {/* Chapters & Utterances */}
          <div className="space-y-4">
            {episode.chapters.map((chapter) => {
              const chLines = episode.lines.filter((l) => l.chapterIdx === chapter.index);
              return (
                <div key={chapter.index} className="surface overflow-hidden rounded-3xl">
                  <div className="flex items-center justify-between gap-2 border-b border-border/70 bg-muted/45 px-4 py-3">
                    <div>
                      <p className="text-xs font-bold text-foreground">{chapter.titleAr}</p>
                      <p dir="auto" className="text-[11px] text-muted-foreground">
                        {chapter.titleEn}
                      </p>
                    </div>
                    <span dir="ltr" className="font-display text-[11px] font-semibold tabular-nums text-muted-foreground">
                      {formatPodcastTime(chapter.startSec)} – {formatPodcastTime(chapter.endSec)}
                    </span>
                  </div>

                  <div className="divide-y divide-border/60">
                    {chLines.map((line) => {
                      const isActive = line.index === currentLineIdx;
                      const isActivePlaying = isActive && isPlaying;
                      const speakerDisplay = line.speaker === "a" ? hostDisplayA : hostDisplayB;

                      return (
                        <article
                          key={line.id}
                          ref={(node) => {
                            if (node) lineRefs.current.set(line.index, node);
                            else lineRefs.current.delete(line.index);
                          }}
                          className={cn(
                            "px-4 py-3.5 transition-colors",
                            isActive && "bg-primary/8",
                          )}
                        >
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-[11px]">
                              <span
                                className={cn(
                                  "font-bold",
                                  line.speaker === "a" ? "text-primary" : "text-emerald-600 dark:text-emerald-400",
                                )}
                              >
                                {speakerDisplay}
                              </span>
                              <span aria-hidden="true" className="text-muted-foreground/50">·</span>
                              <span dir="ltr" className="font-display tabular-nums text-muted-foreground">
                                {formatPodcastTime(line.startSec)}
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              <MarkDifficultButton
                                size="xs"
                                item={{
                                  kind: "sentence",
                                  target: line.text,
                                  meaningAr: line.translation,
                                  pron: line.pron,
                                  lang,
                                  sourceType: "podcast",
                                  sourceLabelAr: `بودكاست ${episode.cefrCode} · ${episode.arabicTitle}`,
                                  sourceUrl: `/podcasts/${episode.id}`,
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (isActivePlaying) {
                                    stopAudioEngine();
                                  } else {
                                    playFromLine(line.index);
                                  }
                                }}
                                className={cn(
                                  "inline-flex min-h-[32px] items-center gap-1 rounded-xl px-2.5 text-[11px] font-semibold transition whitespace-nowrap",
                                  isActivePlaying
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-secondary/80 text-foreground hover:bg-secondary",
                                )}
                              >
                                {isActivePlaying ? (
                                  <>
                                    <Pause className="size-3 fill-current" />
                                    <span>إيقاف</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="size-3 fill-current" />
                                    <span>تشغيل من هنا</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          <InteractiveTranscriptLine
                            text={line.text}
                            lang={lang}
                            lineIdx={line.index}
                            activeWord={isActivePlaying ? activeWordIdx : -1}
                            selectedWordIdx={
                              selectedWord?.lineIdx === line.index ? selectedWord.wordIdx : -1
                            }
                            activeWordElRef={isActivePlaying ? activeWordElRef : undefined}
                            onWordClick={(rawW, wIdx) =>
                              handleWordClick(rawW, line.index, wIdx, line.text)
                            }
                          />

                          {showPron && line.pron && (
                            <p dir="auto" className="mt-1.5 text-[13px] leading-6 text-foreground/80">
                              {line.pron}
                            </p>
                          )}

                          {showTrans && line.translation && (
                            <p dir="auto" className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                              {line.translation}
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Key Expressions Recap + Complete & Review CTA */}
          <section className="surface rounded-3xl p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-foreground">أبرز تعابير هذه الحلقة</h2>
              <p className="text-xs text-muted-foreground">
                عند إتمام الحلقة تُضاف هذه التعابير تلقائياً إلى مراجعة اليوم لتثبيتها.
              </p>
            </div>

            <ul className="divide-y divide-border/70">
              {episode.vocabHighlights.map((v, i) => (
                <li key={i} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p dir="auto" className="text-sm font-bold text-foreground">
                      {v.term}
                    </p>
                    {v.pron && (
                      <p dir="auto" className="text-xs text-primary/90">
                        {v.pron}
                      </p>
                    )}
                    <p dir="auto" className="text-xs text-muted-foreground">
                      {v.translation}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <MarkDifficultButton
                      size="xs"
                      item={{
                        kind: v.term.split(/\s+/).length >= 5 ? "sentence" : "word",
                        target: v.term,
                        meaningAr: v.translation,
                        pron: v.pron,
                        lang,
                        sourceType: "podcast",
                        sourceLabelAr: `بودكاست ${episode.cefrCode} · ${episode.arabicTitle}`,
                        sourceUrl: `/podcasts/${episode.id}`,
                      }}
                    />
                    <button
                      type="button"
                      aria-label={`استمع إلى ${v.term}`}
                      onClick={() => speak(v.term, lang, 0.9, `pod-hl-${i}`)}
                      className="grid size-8 place-items-center rounded-xl bg-secondary text-foreground"
                    >
                      <Volume2 className="size-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Button
                type="button"
                onClick={() => {
                  markEpisodeCompleted();
                  toast.success("تم تسجيل إتمام الحلقة وإضافتها لمراجعة اليوم!");
                }}
                className="min-h-[44px] gap-2 rounded-2xl px-5 text-sm font-bold whitespace-nowrap"
              >
                <CheckCircle2 className="size-4" />
                <span>{isCompleted ? "تم إتمام الحلقة ✓" : "أتممت الاستماع للحلقة"}</span>
              </Button>

              <Button
                asChild
                variant="secondary"
                className="min-h-[44px] gap-2 rounded-2xl px-5 text-sm font-bold whitespace-nowrap"
              >
                <Link to="/review?mode=today">
                  <Brain className="size-4 text-primary" />
                  <span>راجع ما تعلمته اليوم</span>
                </Link>
              </Button>
            </div>
          </section>
        </section>
      </div>

      {/* Selected Word Lookup Drawer/Card */}
      {selectedWord && (
        <div
          role="dialog"
          aria-label={`معنى ونطق كلمة ${selectedWord.word}`}
          className="fixed inset-x-0 bottom-3 z-40 mx-auto max-w-lg px-4 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="surface animate-rise rounded-2xl border border-primary/35 bg-card/95 p-4 shadow-2xl backdrop-blur-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 dir="auto" className="truncate font-display text-lg font-bold text-foreground">
                    {selectedWord.word}
                  </h2>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const wKey = `pod-popup-${selectedWord.word}`;
                      if (speech.isPlaying && speech.activeKey === wKey) stopAllSpeech();
                      else speak(selectedWord.word, lang, 0.88, wKey);
                    }}
                    className="h-8 gap-1 rounded-lg px-2.5 text-[11px] whitespace-nowrap"
                  >
                    {speech.isPlaying && speech.activeKey === `pod-popup-${selectedWord.word}` ? (
                      <>
                        <Square className="size-3" />
                        <span>إيقاف</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="size-3.5" />
                        <span>استمع</span>
                      </>
                    )}
                  </Button>
                </div>

                {wordLookup.isPending ? (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <LoaderCircle className="size-3.5 animate-spin" />
                    <span>جارِ جلب المعنى والنطق…</span>
                  </p>
                ) : wordLookup.isError ? (
                  <p className="mt-2 text-xs text-destructive">تعذر جلب تفاصيل الكلمة</p>
                ) : wordLookup.data ? (
                  <div className="mt-2 space-y-1 text-sm">
                    <p>
                      <span className="text-xs font-semibold text-muted-foreground">المعنى: </span>
                      <span className="font-semibold text-foreground">{wordLookup.data.meaning}</span>
                    </p>
                    {wordLookup.data.pron && (
                      <p>
                        <span className="text-xs font-semibold text-muted-foreground">النطق: </span>
                        <span dir="auto" className="text-foreground/90">
                          {wordLookup.data.pron}
                        </span>
                      </p>
                    )}
                  </div>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {wordLookup.data && (
                  <MarkDifficultButton
                    size="sm"
                    item={{
                      kind: "word",
                      target: selectedWord.word,
                      meaningAr: wordLookup.data.meaning,
                      pron: wordLookup.data.pron,
                      lang,
                      sourceType: "podcast",
                      sourceLabelAr: `بودكاست ${episode.cefrCode} · ${episode.arabicTitle}`,
                      sourceUrl: `/podcasts/${episode.id}`,
                    }}
                  />
                )}
                <button
                  type="button"
                  aria-label="إغلاق بطاقة الكلمة"
                  onClick={() => setSelectedWord(null)}
                  className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

const InteractiveTranscriptLine = React.memo(function InteractiveTranscriptLine({
  text,
  lang,
  lineIdx,
  activeWord,
  selectedWordIdx,
  activeWordElRef,
  onWordClick,
}: {
  text: string;
  lang: string;
  lineIdx: number;
  activeWord: number;
  selectedWordIdx: number;
  activeWordElRef?: React.MutableRefObject<HTMLButtonElement | null>;
  onWordClick: (word: string, wordIdx: number) => void;
}) {
  const tokens = tokenizePodcastWords(text, lang);
  if (!tokens.length) {
    return (
      <p dir="auto" className="break-words text-[15.5px] font-medium leading-[1.7] sm:text-[16.5px]">
        {text}
      </p>
    );
  }

  const pieces: React.ReactNode[] = [];
  let cursor = 0;

  tokens.forEach((tok, cIdx) => {
    if (tok.start > cursor) {
      pieces.push(
        <React.Fragment key={`g-${cIdx}`}>{text.slice(cursor, tok.start)}</React.Fragment>,
      );
    }
    const isCurrent = cIdx === activeWord;
    const isSelected = cIdx === selectedWordIdx;
    const m = tok.text.match(/^([^\p{L}\p{N}’']*)([\p{L}\p{N}’'-]+)([^\p{L}\p{N}’']*)$/u);
    const lead = m ? m[1] : "";
    const core = m ? m[2] : tok.text;
    const trail = m ? m[3] : "";
    const clean = cleanClickableWord(core);

    if (!clean) {
      pieces.push(
        <span key={`w-${lineIdx}-${cIdx}`} className={isCurrent ? "reading-word" : undefined}>
          {tok.text}
        </span>,
      );
    } else {
      pieces.push(
        <React.Fragment key={`w-${lineIdx}-${cIdx}`}>
          {lead}
          <button
            ref={isCurrent && activeWordElRef ? activeWordElRef : undefined}
            type="button"
            onClick={() => onWordClick(core, cIdx)}
            className={cn(
              "inline cursor-pointer rounded px-0.5 text-inherit transition-colors hover:bg-primary/15",
              isCurrent && "reading-word",
              !isCurrent && isSelected && "bg-primary/20 text-primary ring-1 ring-primary/40",
            )}
          >
            {core}
          </button>
          {trail}
        </React.Fragment>,
      );
    }
    cursor = tok.end;
  });

  if (cursor < text.length) {
    pieces.push(<React.Fragment key="tail">{text.slice(cursor)}</React.Fragment>);
  }

  return (
    <p dir="auto" className="break-words text-[15.5px] font-medium leading-[1.7] sm:text-[16.5px]">
      {pieces}
    </p>
  );
});
