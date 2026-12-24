import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AudioLines,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  KeyRound,
  Languages,
  LoaderCircle,
  Lock,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { AiVoicePickerSheet, getVoiceTriggerLabel } from "../components/AiVoicePicker";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { StoryActionBar } from "../components/StoryActionBar";
import { STORY_LEVEL_CODES, StoryCover } from "../components/StoryCover";
import { Button } from "../components/ui/button";
import { markDailyRoutineStep } from "../lib/dailyRoutine";
import { recordGoalActivity } from "../lib/goals";
import { emitNiEvent } from "../lib/niCompanion";
import {
  fetchNeuralTtsBlobUrl,
  getAiVoiceInfo,
  playVocabularyAudio,
  resolveEffectiveSpeechLang,
  SPEECH_LOCALE,
  stopAllSpeech,
  type TtsVoiceId,
  usePrefs,
  useSpeechPlayback,
} from "../lib/prefs";
import { storyQuery, wordLookupQuery } from "../lib/queries";
import { recordTodayStudiedBatch } from "../lib/reviewStore";
import {
  buildOnlineTtsUrl,
  notifyAudioOffline,
  waitForAudioCanPlayThrough,
} from "../utils/audioEngine";
import { useStageKeys } from "../lib/stageKeys";
import { splitStoryIntoLines } from "../lib/storyLines";
import {
  MAX_UNCOMPLETED_STORIES,
  STORY_PATH_KEY_COST,
  useStoryPathState,
} from "../lib/storyPath";
import { cn } from "../lib/utils";

type StorySpeed = 0.5 | 0.75 | 1;
type StoryViewMode = "lines" | "full";
const STORY_SPEEDS: StorySpeed[] = [0.5, 0.75, 1];
const STORY_SPEED_KEY = "lugha-story-speed";
const STORY_VIEW_MODE_KEY = "lugha-story-view-mode";

function readSavedSpeed(): StorySpeed {
  try {
    const raw = Number(localStorage.getItem(STORY_SPEED_KEY));
    if (raw === 0.5 || raw === 0.75 || raw === 1) return raw;
  } catch {
    // ignore
  }
  return 1;
}

function readSavedViewMode(): StoryViewMode {
  try {
    const raw = localStorage.getItem(STORY_VIEW_MODE_KEY);
    if (raw === "lines" || raw === "full") return raw;
  } catch {
    // ignore
  }
  return "lines";
}

interface WordToken {
  text: string;
  start: number;
  end: number;
}

function tokenizeWords(line: string, lang = "en"): WordToken[] {
  const norm = lang.trim().toLowerCase().split("-")[0];
  if ((norm === "ja" || norm === "zh" || norm === "th") && typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const Seg = Intl.Segmenter as unknown as new (
      locale: string,
      opts: { granularity: string },
    ) => { segment(s: string): Iterable<{ segment: string; index: number; isWordLike?: boolean }> };
    const segLocale = norm === "zh" ? "zh-CN" : norm === "th" ? "th" : "ja";
    const segs = [
      ...new Seg(segLocale, { granularity: "word" }).segment(line),
    ].filter((s) => s.isWordLike);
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

function splitIntoChunks(tokens: WordToken[]): [number, number][] {
  const chunks: [number, number][] = [];
  let start = 0;
  tokens.forEach((tok, idx) => {
    if (
      /[.!?…؟。！？]["'”’»)\]]*$/.test(tok.text) ||
      idx - start >= 27 ||
      idx === tokens.length - 1
    ) {
      chunks.push([start, idx]);
      start = idx + 1;
    }
  });
  return chunks;
}

function findWordIndexAtChar(tokens: WordToken[], charIdx: number): number {
  let lo = 0;
  let hi = tokens.length - 1;
  let best = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (tokens[mid].start <= charIdx) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

function estimateWordSeconds(word: string, rate: number): number {
  const letters = word.replace(/[^\p{L}\p{N}]/gu, "").length;
  const pause = /[.!?…؟。！？]["'”’)]*$/.test(word)
    ? 0.45
    : /[,;:،؛、]["'”’)]*$/.test(word)
      ? 0.22
      : 0;
  return (0.16 + letters * 0.062 + pause) / rate;
}

function getNeuralFetchParams(speed: StorySpeed): { fetchRate: number; playbackRate: number } {
  // 0.75 and 1 share the same normal-rate cached audio and adjust playbackRate cleanly
  if (speed === 0.5) return { fetchRate: 0.5, playbackRate: 0.72 };
  if (speed === 0.75) return { fetchRate: 1.0, playbackRate: 0.75 };
  return { fetchRate: 1.0, playbackRate: 1.0 };
}

function useStoryAudio(speechLang: string, rate: StorySpeed, ttsVoice: TtsVoiceId) {
  const [playing, setPlaying] = useState<number | null>(null);
  const [playingGroup, setPlayingGroup] = useState<number | null>(null);
  const [lastPlayedIdx, setLastPlayedIdx] = useState<number | null>(null);
  const [cursor, setCursor] = useState<{ line: number; word: number } | null>(null);
  const [error, setError] = useState("");
  const runIdRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioBucketRef = useRef<"slow" | "norm" | null>(null);
  const lastLineRef = useRef<{ text: string; idx: number } | null>(null);
  const rateRef = useRef<StorySpeed>(rate);
  const queueRef = useRef<Array<{ text: string; idx: number }>>([]);
  const activeGroupRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioRef.current) {
      const a = audioRef.current;
      audioRef.current = null;
      audioBucketRef.current = null;
      a.onplay = null;
      a.onended = null;
      a.onerror = null;
      try {
        a.pause();
        a.removeAttribute("src");
        a.load();
      } catch {
        // ignore
      }
    }
  };

  const stop = useCallback(() => {
    runIdRef.current++;
    queueRef.current = [];
    activeGroupRef.current = null;
    clearTimers();
    stopAllSpeech();
    setPlaying(null);
    setPlayingGroup(null);
    setCursor(null);
  }, []);

  useEffect(() => stop, [stop]);

  useEffect(() => {
    runIdRef.current++;
    queueRef.current = [];
    activeGroupRef.current = null;
    clearTimers();
    setPlaying(null);
    setPlayingGroup(null);
    setCursor(null);
  }, [ttsVoice]);

  const startSingleLine = useCallback(
    (lineText: string, lineIdx: number, overrideRate?: StorySpeed) => {
      const activeSpeed = overrideRate ?? rateRef.current;
      setError("");
      runIdRef.current++;
      clearTimers();
      stopAllSpeech();

      const myRun = runIdRef.current;
      const tokens = tokenizeWords(lineText, speechLang);
      if (!tokens.length) {
        const nextItem = queueRef.current.shift();
        if (nextItem) {
          startSingleLine(nextItem.text, nextItem.idx, overrideRate);
        } else {
          activeGroupRef.current = null;
          setPlaying(null);
          setPlayingGroup(null);
          setCursor(null);
        }
        return;
      }
      const chunks = splitIntoChunks(tokens);
      const { fetchRate, playbackRate } = getNeuralFetchParams(activeSpeed);

      lastLineRef.current = { text: lineText, idx: lineIdx };
      setLastPlayedIdx(lineIdx);
      setPlaying(lineIdx);
      setPlayingGroup(activeGroupRef.current);
      setCursor({ line: lineIdx, word: 0 });

      const finishLine = () => {
        if (runIdRef.current !== myRun) return;
        const nextItem = queueRef.current.shift();
        if (nextItem) {
          startSingleLine(nextItem.text, nextItem.idx);
        } else {
          activeGroupRef.current = null;
          setPlaying(null);
          setPlayingGroup(null);
          setCursor(null);
        }
      };

      const handleAudioFailure = () => {
        if (runIdRef.current !== myRun) return;
        if (timerRef.current) clearTimeout(timerRef.current);
        queueRef.current = [];
        activeGroupRef.current = null;
        setPlaying(null);
        setPlayingGroup(null);
        setCursor(null);
        notifyAudioOffline();
        setError("تحقق من اتصال الإنترنت لتشغيل الصوت");
      };

      const playNeuralChunk = async (chunkIdx: number) => {
        if (runIdRef.current !== myRun) return;
        if (chunkIdx >= chunks.length) {
          finishLine();
          return;
        }

        const [fromIdx, toIdx] = chunks[chunkIdx];
        const chunkText = lineText.slice(tokens[fromIdx].start, tokens[toIdx].end);

        if (chunkIdx + 1 < chunks.length) {
          const [nextFrom, nextTo] = chunks[chunkIdx + 1];
          const nextText = lineText.slice(tokens[nextFrom].start, tokens[nextTo].end);
          void fetchNeuralTtsBlobUrl(nextText, speechLang, fetchRate, ttsVoice).catch(() => {});
        }

        try {
          let audioSrc: string;
          try {
            audioSrc = await fetchNeuralTtsBlobUrl(chunkText, speechLang, fetchRate, ttsVoice);
          } catch {
            audioSrc = buildOnlineTtsUrl(chunkText, speechLang, ttsVoice);
          }
          if (runIdRef.current !== myRun) return;

          const audio = new Audio(audioSrc);
          const curParams = getNeuralFetchParams(rateRef.current);
          audio.playbackRate = curParams.fetchRate === fetchRate ? curParams.playbackRate : playbackRate;
          audioRef.current = audio;
          audioBucketRef.current = fetchRate <= 0.7 ? "slow" : "norm";
          setCursor({ line: lineIdx, word: fromIdx });

          const weights: number[] = [];
          let totalWeight = 0;
          for (let i = fromIdx; i <= toIdx; i++) {
            const w = estimateWordSeconds(tokens[i].text, activeSpeed);
            weights.push(w);
            totalWeight += w;
          }

          const tickCursor = () => {
            if (runIdRef.current !== myRun || audioRef.current !== audio) return;
            const dur =
              Number.isFinite(audio.duration) && audio.duration > 0
                ? audio.duration
                : totalWeight;
            const frac = dur > 0 ? Math.min(0.999, Math.max(0, audio.currentTime / dur)) : 0;
            const targetWeight = frac * totalWeight;
            let acc = 0;
            let activeWord = fromIdx;
            for (let k = 0; k < weights.length; k++) {
              acc += weights[k];
              if (targetWeight <= acc) {
                activeWord = fromIdx + k;
                break;
              }
              activeWord = fromIdx + k;
            }
            setCursor((prev) =>
              prev?.line === lineIdx && prev?.word === activeWord
                ? prev
                : { line: lineIdx, word: activeWord },
            );
            if (!audio.paused && !audio.ended) {
              rafRef.current = requestAnimationFrame(tickCursor);
            }
          };

          audio.onplay = () => {
            if (runIdRef.current !== myRun) return;
            rafRef.current = requestAnimationFrame(tickCursor);
          };

          audio.onended = () => {
            if (rafRef.current !== null) {
              cancelAnimationFrame(rafRef.current);
              rafRef.current = null;
            }
            if (audioRef.current === audio) {
              audioRef.current = null;
              audioBucketRef.current = null;
            }
            if (runIdRef.current !== myRun) return;
            void playNeuralChunk(chunkIdx + 1);
          };

          audio.onerror = () => {
            if (rafRef.current !== null) {
              cancelAnimationFrame(rafRef.current);
              rafRef.current = null;
            }
            if (audioRef.current === audio) {
              audioRef.current = null;
              audioBucketRef.current = null;
            }
            if (runIdRef.current !== myRun) return;
            handleAudioFailure();
          };

          await waitForAudioCanPlayThrough(audio);
          if (runIdRef.current !== myRun) return;
          await audio.play();
          if (runIdRef.current !== myRun) {
            audio.onplay = null;
            audio.onended = null;
            audio.onerror = null;
            try {
              audio.pause();
              audio.removeAttribute("src");
              audio.load();
            } catch {
              // ignore
            }
            if (audioRef.current === audio) {
              audioRef.current = null;
              audioBucketRef.current = null;
            }
          }
        } catch {
          if (runIdRef.current !== myRun) return;
          handleAudioFailure();
        }
      };

      void playNeuralChunk(0);
    },
    [speechLang, ttsVoice],
  );

  const playLine = useCallback(
    (lineText: string, lineIdx: number, overrideRate?: StorySpeed) => {
      queueRef.current = [];
      activeGroupRef.current = null;
      startSingleLine(lineText, lineIdx, overrideRate);
    },
    [startSingleLine],
  );

  const playGroup = useCallback(
    (items: Array<{ text: string; idx: number }>, groupIdx: number) => {
      if (!items.length) return;
      if (activeGroupRef.current === groupIdx) {
        stop();
        return;
      }
      queueRef.current = items.slice(1);
      activeGroupRef.current = groupIdx;
      startSingleLine(items[0].text, items[0].idx);
    },
    [startSingleLine, stop],
  );

  useEffect(() => {
    rateRef.current = rate;
    const { fetchRate, playbackRate } = getNeuralFetchParams(rate);
    const nextBucket = fetchRate <= 0.7 ? "slow" : "norm";
    if (audioRef.current && playing !== null) {
      if (audioBucketRef.current === nextBucket) {
        audioRef.current.playbackRate = playbackRate;
      } else if (lastLineRef.current && lastLineRef.current.idx === playing) {
        startSingleLine(lastLineRef.current.text, lastLineRef.current.idx, rate);
      }
    }
  }, [rate, playing, startSingleLine]);

  const toggle = useCallback(
    (lineText: string, lineIdx: number) => {
      if (playing === lineIdx && activeGroupRef.current === null) {
        stop();
      } else {
        playLine(lineText, lineIdx);
      }
    },
    [playing, playLine, stop],
  );

  const replay = useCallback(() => {
    const last = lastLineRef.current;
    if (!last) return;
    playLine(last.text, last.idx);
  }, [playLine]);

  return { playing, playingGroup, lastPlayedIdx, cursor, error, playLine, playGroup, toggle, replay, stop };
}

function cleanClickableWord(raw: string): string {
  return raw
    .replace(
      /^[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+|[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+$/g,
      "",
    )
    .trim();
}

export function StoryReaderPage() {
  const { id = "" } = useParams();
  const [prefs] = usePrefs();
  const stageKeys = useStageKeys();
  const {
    unlockedSet: storyUnlockedSet,
    progressByStory: storyProgressById,
    uncompletedUnlockedIds,
    canUnlockMore,
    unlock: unlockStoryShared,
  } = useStoryPathState(prefs.active);
  const isStoryUnlocked =
    storyUnlockedSet.has(id) || Boolean(storyProgressById[id]);
  const query = useQuery({
    ...storyQuery(prefs.active, id, prefs.uiLang),
    enabled: Boolean(id) && isStoryUnlocked,
  });
  const story = query.data;

  const storyLines = useMemo(() => (story ? splitStoryIntoLines(story) : []), [story]);
  const storyGroups = useMemo(() => {
    const groups: Array<{ groupIdx: number; items: typeof storyLines }> = [];
    let i = 0;
    while (i < storyLines.length) {
      const rem = storyLines.length - i;
      const take = rem === 6 ? 6 : rem === 7 ? 4 : rem === 1 && groups.length > 0 ? 0 : Math.min(5, rem);
      if (take === 0 && groups.length > 0) {
        groups[groups.length - 1].items.push(storyLines[i]);
        break;
      }
      groups.push({ groupIdx: groups.length, items: storyLines.slice(i, i + take) });
      i += take;
    }
    return groups;
  }, [storyLines]);

  const [speed, setSpeed] = useState<StorySpeed>(readSavedSpeed);
  const [viewMode, setViewMode] = useState<StoryViewMode>(readSavedViewMode);
  const [showAllTranslations, setShowAllTranslations] = useState(true);
  const [showAllProns, setShowAllProns] = useState(true);
  const [lineTransOpen, setLineTransOpen] = useState<Record<number, boolean>>({});
  const [linePronOpen, setLinePronOpen] = useState<Record<number, boolean>>({});
  const [bookmark, setBookmark] = useState<number | null>(null);
  const [selectedWord, setSelectedWord] = useState<{
    word: string;
    lineIdx: number;
    wordIdx: number;
    context: string;
  } | null>(null);

  const [voiceSheetOpen, setVoiceSheetOpen] = useState(false);
  const [activeReadSec, setActiveReadSec] = useState(0);
  const [reachedBottom, setReachedBottom] = useState(false);
  const endMarkerRef = useRef<HTMLDivElement | null>(null);

  const speech = useSpeechPlayback();
  const { playing, playingGroup, lastPlayedIdx, cursor, error, playGroup, toggle, replay, stop } =
    useStoryAudio(SPEECH_LOCALE[prefs.active] ?? prefs.active, speed, prefs.ttsVoice);
  const storageKey = `lugha-story-${id}-${prefs.active}`;

  const wordLookup = useQuery(
    wordLookupQuery(prefs.active, selectedWord?.word ?? "", selectedWord?.context ?? ""),
  );

  useEffect(() => {
    stop();
    setShowAllTranslations(true);
    setShowAllProns(true);
    setLineTransOpen({});
    setLinePronOpen({});
    setSelectedWord(null);
    setActiveReadSec(0);
    setReachedBottom(false);
    const loadBookmark = () => {
      try {
        const val = localStorage.getItem(storageKey);
        setBookmark(val === null ? null : Number(val));
      } catch {
        setBookmark(null);
      }
    };
    loadBookmark();
    window.addEventListener("lugha-sync", loadBookmark);
    return () => window.removeEventListener("lugha-sync", loadBookmark);
  }, [storageKey, stop]);

  useEffect(() => {
    if (!story) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setActiveReadSec((prev) => Math.min(3600, prev + 1));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [story, storageKey]);

  useEffect(() => {
    if (!story || reachedBottom) return;
    const checkScrollBottom = () => {
      if (storyLines.length <= 2) {
        setReachedBottom(true);
        return;
      }
      const docEl = document.documentElement;
      if (docEl.scrollHeight <= window.innerHeight + 120) {
        setReachedBottom(true);
        return;
      }
      if (window.scrollY + window.innerHeight >= docEl.scrollHeight - 260) {
        setReachedBottom(true);
      }
    };
    checkScrollBottom();
    window.addEventListener("scroll", checkScrollBottom, { passive: true });
    window.addEventListener("resize", checkScrollBottom, { passive: true });

    let observer: IntersectionObserver | null = null;
    if (endMarkerRef.current && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) setReachedBottom(true);
        },
        { threshold: 0.1 },
      );
      observer.observe(endMarkerRef.current);
    }

    return () => {
      window.removeEventListener("scroll", checkScrollBottom);
      window.removeEventListener("resize", checkScrollBottom);
      observer?.disconnect();
    };
  }, [story, storyLines.length, reachedBottom, viewMode]);

  useEffect(() => {
    if (!selectedWord) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedWord(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedWord]);

  const changeSpeed = (nextSpeed: StorySpeed) => {
    setSpeed(nextSpeed);
    try {
      localStorage.setItem(STORY_SPEED_KEY, String(nextSpeed));
    } catch {
      // ignore
    }
  };

  const changeViewMode = (nextMode: StoryViewMode) => {
    setViewMode(nextMode);
    stop();
    try {
      localStorage.setItem(STORY_VIEW_MODE_KEY, nextMode);
    } catch {
      // ignore
    }
  };

  const wordContextRef = useRef({
    sound: prefs.sound,
    active: prefs.active,
    speed,
    playing,
    selectedWord,
  });
  wordContextRef.current = {
    sound: prefs.sound,
    active: prefs.active,
    speed,
    playing,
    selectedWord,
  };

  const handleWordClick = useCallback(
    (rawWord: string, lineIdx: number, wordIdx: number, context: string) => {
      const clean = cleanClickableWord(rawWord);
      if (!clean) return;
      const snap = wordContextRef.current;
      if (
        snap.selectedWord &&
        snap.selectedWord.lineIdx === lineIdx &&
        snap.selectedWord.wordIdx === wordIdx
      ) {
        setSelectedWord(null);
        return;
      }
      setSelectedWord({ word: clean, lineIdx, wordIdx, context });
      playVocabularyAudio(clean, snap.active, {
        key: `story-word-${lineIdx}-${wordIdx}-${clean}`,
      });
    },
    [],
  );

  return (
    <main className="tablet-narrow-read mx-auto min-h-screen max-w-2xl px-5 pb-36 pt-6">
      <header className="flex items-center justify-between gap-3">
        <Button asChild variant="secondary" size="icon">
          <Link to="/stories" aria-label="رجوع إلى القصص">
            <ChevronRight />
          </Link>
        </Button>
      </header>

      {!isStoryUnlocked ? (
        <section className="surface mx-auto mt-10 max-w-md space-y-4 rounded-3xl p-6 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#5B3A24] text-[#FAF6EE]">
            <Lock className="size-7" />
          </div>
          <h1 className="text-lg font-extrabold text-foreground">هذه القصة مقفولة</h1>
          <p className="text-xs leading-relaxed text-muted-foreground">
            افتح القصة مقابل <strong className="text-foreground">{STORY_PATH_KEY_COST} مفاتيح</strong>{" "}
            ليُفتح لك نصها ومسارها واختبارها الكامل (30 كلمة) تلقائياً.
            <br />
            رصيدك الحالي: <strong className="text-foreground">{stageKeys.keys} مفاتيح</strong>
          </p>
          {!canUnlockMore && (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
              لديك {uncompletedUnlockedIds.length} قصص مفتوحة لم تُكمل اختبارها (الحد الأقصى {MAX_UNCOMPLETED_STORIES}). أكمل اختبار إحداها أولاً.
            </p>
          )}
          <div className="flex flex-col gap-2 pt-1">
            <Button
              type="button"
              disabled={!canUnlockMore || stageKeys.keys < STORY_PATH_KEY_COST}
              onClick={() => {
                const res = unlockStoryShared(id);
                if (!res.ok) {
                  if (res.reason === "max_uncompleted_reached") {
                    toast.error(`أكمل إحدى القصص المفتوحة أولاً (الحد الأقصى ${MAX_UNCOMPLETED_STORIES}).`);
                  } else {
                    toast.error(`تحتاج ${STORY_PATH_KEY_COST} مفاتيح لفتح القصة (لديك ${res.keys}).`);
                  }
                  return;
                }
                toast.success("تم فتح القصة ومسارها واختبارها الكامل!");
              }}
              className="h-11 w-full gap-2 rounded-xl font-bold"
            >
              <KeyRound className="size-4" />
              <span>فتح القصة ومسارها ({STORY_PATH_KEY_COST} مفاتيح)</span>
            </Button>
            <Button asChild variant="secondary" className="h-10 w-full rounded-xl text-xs font-semibold">
              <Link to="/story-path">الذهاب لمسار القصص</Link>
            </Button>
          </div>
        </section>
      ) : query.isPending ? (
        <p className="py-16 text-center">جارِ تحميل القصة…</p>
      ) : query.isError ? (
        <div role="alert" className="py-12">
          تعذر تحميل القصة.{" "}
          <Button variant="link" onClick={() => query.refetch()}>
            إعادة المحاولة
          </Button>
        </div>
      ) : story ? (
        <>
          <div className="mt-7 flex items-center gap-5">
            <StoryCover
              id={id}
              title={story.version.title}
              level={story.level}
              alt={story.arabic.title}
              lang={prefs.active}
              variant="compact"
              className="w-20"
            />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                {STORY_LEVEL_CODES[story.level]} · {story.version.wordCount} كلمة ·{" "}
                {storyLines.length} سطر
              </p>
              <h1 dir="auto" className="mt-2 break-words text-2xl font-bold">
                {story.version.title}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">{story.arabic.title}</p>
            </div>
          </div>

          <div className="mt-4 border-y border-border/60 py-2">
            <StoryActionBar
              meta={{
                key: `novel:${id}`,
                id,
                kind: "novel",
                title: story.version.title,
                arabicTitle: story.arabic.title,
                lang: prefs.active,
                level: story.level,
                cefrCode: STORY_LEVEL_CODES[story.level] ?? "A1",
                wordCount: story.version.wordCount,
                parts: story.version.lines.length,
                to: `/story/${id}`,
              }}
            />

            <div className="my-2 border-t border-border/45" />
            <div className="flex items-center justify-end">
              <Button asChild size="sm" variant="secondary" className="h-9 gap-1.5 rounded-xl text-xs font-bold">
                <Link to={`/stories-path/${id}/quiz`}>
                  <Sparkles className="size-3.5 text-primary" />
                  <span>اختبار القصة (30 كلمة)</span>
                </Link>
              </Button>
            </div>

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                aria-pressed={showAllTranslations}
                onClick={() => {
                  setLineTransOpen({});
                  setShowAllTranslations((v) => !v);
                }}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition active:scale-[0.97] whitespace-nowrap",
                  showAllTranslations
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/65 text-foreground/85 hover:bg-muted",
                )}
              >
                <Languages className="size-3.5 shrink-0" />
                <span>ترجمة</span>
              </button>

              <button
                type="button"
                aria-pressed={showAllProns}
                onClick={() => {
                  setLinePronOpen({});
                  setShowAllProns((v) => !v);
                }}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition active:scale-[0.97] whitespace-nowrap",
                  showAllProns
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/65 text-foreground/85 hover:bg-muted",
                )}
              >
                <Volume2 className="size-3.5 shrink-0" />
                <span>نطق</span>
              </button>

              <button
                type="button"
                aria-label="اختيار صوت القارئ"
                onClick={() => setVoiceSheetOpen(true)}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-muted/65 px-2.5 text-xs font-semibold text-foreground/90 transition hover:bg-muted active:scale-[0.97] whitespace-nowrap"
              >
                <AudioLines className="size-3.5 shrink-0 text-primary" />
                <span>{getVoiceTriggerLabel(prefs.ttsVoice)}</span>
                <ChevronDown className="size-3 opacity-60" />
              </button>

              <button
                type="button"
                aria-label={`سرعة النطق ${speed}`}
                title="تغيير سرعة النطق"
                onClick={() => {
                  const idx = STORY_SPEEDS.indexOf(speed);
                  const next = STORY_SPEEDS[(idx + 1) % STORY_SPEEDS.length];
                  changeSpeed(next);
                }}
                dir="ltr"
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-muted/65 px-2.5 font-display text-xs font-bold tabular-nums text-foreground transition hover:bg-muted active:scale-[0.97]"
              >
                {speed}×
              </button>

              <button
                type="button"
                aria-label="تبديل وضع العرض"
                onClick={() => changeViewMode(viewMode === "lines" ? "full" : "lines")}
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-muted/65 px-2.5 text-xs font-semibold text-foreground/90 transition hover:bg-muted active:scale-[0.97] whitespace-nowrap"
              >
                {viewMode === "lines" ? "وضع الأسطر" : "القصة كاملة"}
              </button>
            </div>

            {(bookmark !== null || playing !== null || lastPlayedIdx !== null) && (
              <div className="flex flex-wrap items-center gap-2">
                {bookmark !== null && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      document
                        .getElementById(`part-${bookmark}`)
                        ?.scrollIntoView({ behavior: "smooth", block: "center" })
                    }
                  >
                    <Bookmark className="size-4" />
                    متابعة القراءة (سطر {bookmark + 1})
                  </Button>
                )}

                {(playing !== null || lastPlayedIdx !== null) && (
                  <div className="mr-auto flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={playing === null}
                      onClick={stop}
                    >
                      <Square className="size-3.5" />
                      إيقاف
                    </Button>
                    <Button variant="secondary" size="sm" onClick={replay}>
                      <RotateCcw className="size-3.5" />
                      إعادة
                    </Button>
                  </div>
                )}
              </div>
            )}

            <p className="text-[11px] text-muted-foreground">
              اضغط على أي كلمة لمعرفة معناها ونطقها؛ يظهر النطق ثم الترجمة مباشرة تحت كل سطر.
            </p>
          </div>

          {error && (
            <p role="alert" className="py-3 text-sm text-destructive">
              {error}
            </p>
          )}

          {viewMode === "full" ? (
            <article aria-label="القصة كاملة" className="mt-3 divide-y divide-border/70">
              {storyGroups.map((group) => {
                const isGroupPlaying = playingGroup === group.groupIdx;
                const firstIdx = group.items[0]?.index ?? 0;

                return (
                  <section
                    key={`${prefs.active}-group-${group.groupIdx}`}
                    id={`part-${firstIdx}`}
                    className="scroll-mt-24 py-5"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="font-display text-[11px] font-medium tabular-nums text-muted-foreground/75"
                      >
                        {firstIdx + 1}–{group.items[group.items.length - 1]?.index + 1} /{" "}
                        {storyLines.length}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          playGroup(
                            group.items.map((item) => ({ text: item.text, idx: item.index })),
                            group.groupIdx,
                          )
                        }
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium whitespace-nowrap transition",
                          isGroupPlaying
                            ? "text-primary"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {isGroupPlaying ? (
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
                      </button>
                    </div>

                    <div className="space-y-3.5">
                      {group.items.map((item) => {
                        const showTrans = lineTransOpen[item.index] ?? showAllTranslations;
                        const showPron = linePronOpen[item.index] ?? showAllProns;
                        const isLineActive = playing === item.index;

                        return (
                          <div
                            key={`${prefs.active}-full-${item.index}`}
                            className={cn(
                              "transition-colors",
                              isLineActive && "rounded-lg bg-secondary/45 px-2 py-1",
                            )}
                          >
                            <StoryInteractiveLine
                              text={item.text}
                              lang={prefs.active}
                              lineIdx={item.index}
                              activeWord={cursor?.line === item.index ? cursor.word : -1}
                              selectedWordIdx={
                                selectedWord?.lineIdx === item.index ? selectedWord.wordIdx : -1
                              }
                              onWordClick={handleWordClick}
                            />

                            {showPron && item.pron && (
                              <p
                                dir="auto"
                                className="mt-0.5 text-[13px] leading-6 text-foreground/80"
                              >
                                {item.pron}
                              </p>
                            )}

                            {showTrans && item.arabic && (
                              <p
                                dir="auto"
                                className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground"
                              >
                                {item.arabic}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </article>
          ) : (
            <article aria-label="نص القصة سطر بسطر" className="mt-3 divide-y divide-border/70">
              {storyLines.map((item, idx) => {
                const showTrans = lineTransOpen[idx] ?? showAllTranslations;
                const showPron = linePronOpen[idx] ?? showAllProns;
                const isPlayingLine = playing === idx;

                return (
                  <section
                    key={`${prefs.active}-${idx}`}
                    id={`part-${idx}`}
                    className={cn(
                      "scroll-mt-24 px-1 py-3.5 transition-colors sm:px-2",
                      !isPlayingLine && "story-row-cv",
                      isPlayingLine && "rounded-xl bg-secondary/45 px-2",
                    )}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="font-display text-[11px] font-medium tabular-nums text-muted-foreground/80"
                      >
                        {idx + 1} / {storyLines.length}
                      </span>

                      <div className="flex flex-wrap items-center gap-1">
                        <MarkDifficultButton
                          size="xs"
                          item={{
                            kind: "sentence",
                            target: item.text,
                            meaningAr: item.arabic,
                            pron: item.pron,
                            lang: prefs.active,
                            sourceType: "story",
                            sourceLabelAr: `قصة: ${story.arabic.title}`,
                            sourceUrl: `/story/${id}`,
                          }}
                        />

                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          aria-label={`حفظ موضع القراءة ${idx + 1}`}
                          aria-pressed={bookmark === idx}
                          onClick={() => {
                            try {
                              localStorage.setItem(storageKey, String(idx));
                              setBookmark(idx);
                              markDailyRoutineStep("immersion", prefs.active);
                              window.dispatchEvent(new Event("lugha-sync"));
                              if (idx === storyLines.length - 1) {
                                emitNiEvent("stage_complete", "القصة");
                              } else {
                                emitNiEvent("progress_step", `وصلت للسطر ${idx + 1} 📖`);
                              }
                            } catch {
                              // ignore
                            }
                          }}
                        >
                          <Bookmark
                            className={`size-3.5 ${bookmark === idx ? "fill-current text-primary" : ""}`}
                          />
                        </Button>

                        {item.pron && !showAllProns && (
                          <button
                            type="button"
                            aria-pressed={showPron}
                            onClick={() =>
                              setLinePronOpen((prev) => ({ ...prev, [idx]: !showPron }))
                            }
                            className={cn(
                              "h-7 rounded-lg border px-2 text-[11px] font-medium whitespace-nowrap transition",
                              showPron
                                ? "border-primary bg-primary/15 text-primary"
                                : "border-border bg-background/50 text-muted-foreground hover:text-foreground",
                            )}
                          >
                            النطق
                          </button>
                        )}

                        {!showAllTranslations && (
                          <button
                            type="button"
                            aria-pressed={showTrans}
                            onClick={() =>
                              setLineTransOpen((prev) => ({ ...prev, [idx]: !showTrans }))
                            }
                            className={cn(
                              "h-7 rounded-lg border px-2 text-[11px] font-medium whitespace-nowrap transition",
                              showTrans
                                ? "border-primary bg-primary/15 text-primary"
                                : "border-border bg-background/50 text-muted-foreground hover:text-foreground",
                            )}
                          >
                            الترجمة
                          </button>
                        )}

                        {isPlayingLine ? (
                          <Button
                            variant="default"
                            size="sm"
                            aria-label={`إيقاف السطر ${idx + 1}`}
                            onClick={stop}
                            className="h-7 gap-1 px-2.5 text-[11px] whitespace-nowrap"
                          >
                            <Square className="size-3" />
                            <span>إيقاف</span>
                          </Button>
                        ) : (
                          <Button
                            variant="secondary"
                            size="sm"
                            aria-label={`استمع للسطر ${idx + 1}`}
                            onClick={() => toggle(item.text, idx)}
                            className="h-7 gap-1 px-2.5 text-[11px] whitespace-nowrap"
                          >
                            <Volume2 className="size-3.5" />
                            <span>استمع</span>
                          </Button>
                        )}
                      </div>
                    </div>

                    <StoryInteractiveLine
                      text={item.text}
                      lang={prefs.active}
                      lineIdx={idx}
                      activeWord={cursor?.line === idx ? cursor.word : -1}
                      selectedWordIdx={selectedWord?.lineIdx === idx ? selectedWord.wordIdx : -1}
                      onWordClick={handleWordClick}
                    />

                    {showPron && item.pron && (
                      <p
                        dir="auto"
                        className="mt-1 text-[13px] leading-6 text-foreground/80"
                      >
                        {item.pron}
                      </p>
                    )}

                    {showTrans && item.arabic && (
                      <p
                        dir="auto"
                        className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground"
                      >
                        {item.arabic}
                      </p>
                    )}
                  </section>
                );
              })}
            </article>
          )}

          <div ref={endMarkerRef} className="my-6 flex flex-wrap items-center justify-center gap-2.5">
            <Button
              type="button"
              onClick={() => {
                const minReadSec = Math.min(75, Math.max(15, Math.round(storyLines.length * 1.5)));
                if (!reachedBottom) {
                  toast.info("تصفّح القصة حتى نهايتها أولاً قبل تأكيد القراءة.");
                  return;
                }
                if (activeReadSec < minReadSec) {
                  const rem = Math.max(1, minReadSec - activeReadSec);
                  toast.info(`أكمل قراءة القصة أولاً (متبقي تقريباً ${rem} ثانية) لحساب نقاط XP.`);
                  return;
                }
                try {
                  localStorage.setItem(storageKey, String(Math.max(0, storyLines.length - 1)));
                  setBookmark(Math.max(0, storyLines.length - 1));
                } catch {
                  // ignore
                }
                const batch = storyLines
                  .filter((l) => l.text.trim() && l.arabic?.trim())
                  .slice(0, 12)
                  .map((l) => ({
                    kind: "sentence" as const,
                    target: l.text,
                    meaningAr: l.arabic,
                    pron: l.pron,
                    lang: prefs.active,
                    sourceType: "story" as const,
                    sourceLabelAr: `قصة: ${story.arabic.title}`,
                    sourceUrl: `/story/${id}`,
                  }));
                if (batch.length > 0) {
                  recordTodayStudiedBatch(batch, prefs.active);
                }
                markDailyRoutineStep("immersion", prefs.active);
                recordGoalActivity(prefs.active, { stories: 1, xp: 30 }, `story:${id}`);
                window.dispatchEvent(new Event("lugha-sync"));
                emitNiEvent("stage_complete", "القصة");
                toast.success("أحسنت! تم توثيق قراءة القصة وحساب نقاط XP.");
              }}
              className="h-11 gap-2 rounded-2xl px-6 text-sm font-bold"
            >
              <CheckCircle2 className="size-4" />
              <span>أتممت قراءة القصة!</span>
            </Button>
            <Button asChild variant="outline" className="h-11 gap-1.5 rounded-2xl px-4 text-sm font-semibold">
              <Link to="/review?mode=today">
                <Sparkles className="size-4 text-primary" />
                <span>راجع ما درسته اليوم</span>
              </Link>
            </Button>
          </div>

          <footer className="border-t border-border pt-6 text-xs leading-7 text-muted-foreground">
            {story.version.source ? (
              <>
                <p>
                  الكاتب: {story.version.author} · الرسوم: {story.version.illustrator}
                </p>
                <p>
                  الترجمة: {story.version.translator || "النص الأصلي"} · المعنى العربي:{" "}
                  {story.arabic.translator}
                </p>
                <p>CC BY 4.0 · النطق العربي تحويل محلي تقريبي، وليس مراجعة لغوية.</p>
                {/^https?:\/\//i.test(story.version.source) ? (
                  <a
                    href={story.version.source}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="underline"
                  >
                    مصدر النص
                  </a>
                ) : (
                  <span>مصدر النص</span>
                )}
                <span> · </span>
                <a
                  href={story.arabic.source}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  مصدر الترجمة العربية
                </a>
                <span> · </span>
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  الترخيص
                </a>
              </>
            ) : (
              <p>
                قصة أصلية مكتوبة لتطبيق nearfa مع معناها العربي. النطق العربي تحويل محلي تقريبي.
              </p>
            )}
          </footer>

          <section className="surface mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/35 bg-primary/[0.06] p-4">
            <div className="min-w-0 flex-1 space-y-0.5">
              <h2 className="text-sm font-extrabold text-foreground">
                اختبر نفسك في كلمات هذه القصة
              </h2>
              <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                استعرض شرح أهم 10–30 كلمة من القصة (اختيارياً) ثم خض اختباراً تفاعلياً مشابهاً للمسار.
              </p>
            </div>
            <Button asChild size="sm" className="h-10 shrink-0 rounded-xl px-4 text-xs font-extrabold">
              <Link to={`/stories-path/${id}/quiz`}>ابدأ الاختبار</Link>
            </Button>
          </section>
        </>
      ) : (
        <div className="py-16 text-center">
          <h1 className="text-xl font-bold">القصة غير متاحة بهذه اللغة</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            لا توجد نسخة منشورة مؤهلة حالياً.
          </p>
        </div>
      )}

      {selectedWord && (
        <div
          role="dialog"
          aria-label={`معنى ونطق كلمة ${selectedWord.word}`}
          className="fixed inset-x-0 bottom-20 z-50 mx-auto max-w-lg px-4 pb-[env(safe-area-inset-bottom)] sm:bottom-4"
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
                      const wordKey = `word-popup-${selectedWord.word}`;
                      if (speech.isPlaying && speech.activeKey === wordKey) {
                        stopAllSpeech();
                      } else {
                        playVocabularyAudio(selectedWord.word, prefs.active, { key: wordKey });
                      }
                    }}
                    className="h-7 gap-1 rounded-lg px-2 text-[11px]"
                  >
                    {speech.isPlaying &&
                    speech.activeKey === `word-popup-${selectedWord.word}` ? (
                      <>
                        <Square className="size-3" />
                        <span>إيقاف</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="size-3.5" />
                        <span>استمع ({speed}×)</span>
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
                  <div className="mt-2.5 space-y-1.5 text-sm">
                    <p>
                      <span className="text-xs font-semibold text-muted-foreground">المعنى: </span>
                      <span className="font-semibold text-foreground">
                        {wordLookup.data.meaning}
                      </span>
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
                      lang: prefs.active,
                      sourceType: "story",
                      sourceLabelAr: story ? `قصة: ${story.arabic.title}` : "قصة",
                      sourceUrl: `/story/${id}`,
                    }}
                  />
                )}
                <button
                  type="button"
                  aria-label="إغلاق بطاقة الكلمة"
                  onClick={() => setSelectedWord(null)}
                  className="grid size-8 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <AiVoicePickerSheet
        open={voiceSheetOpen}
        onClose={() => setVoiceSheetOpen(false)}
        sampleText={storyLines[0]?.text ?? story?.version.title}
      />
    </main>
  );
}

const StoryInteractiveLine = React.memo(function StoryInteractiveLine({
  text,
  lang = "en",
  lineIdx,
  activeWord,
  selectedWordIdx,
  onWordClick,
}: {
  text: string;
  lang?: string;
  lineIdx: number;
  activeWord: number;
  selectedWordIdx: number;
  onWordClick: (word: string, lineIdx: number, wordIdx: number, context: string) => void;
}) {
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const el = activeRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < 110 || rect.bottom > window.innerHeight - 60) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeWord]);

  const norm = lang.trim().toLowerCase().split("-")[0];

  const segmented = useMemo(() => {
    if (
      (norm === "ja" || norm === "zh" || norm === "th") &&
      typeof Intl !== "undefined" &&
      "Segmenter" in Intl
    ) {
      const Seg = Intl.Segmenter as unknown as new (
        locale: string,
        opts: { granularity: string },
      ) => { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> };
      const segLocale = norm === "zh" ? "zh-CN" : norm === "th" ? "th" : "ja";
      let wordCounter = -1;
      const items: Array<{ segment: string; wordIdx: number | null }> = [];
      for (const seg of new Seg(segLocale, { granularity: "word" }).segment(text)) {
        if (!seg.isWordLike) {
          items.push({ segment: seg.segment, wordIdx: null });
        } else {
          wordCounter++;
          items.push({ segment: seg.segment, wordIdx: wordCounter });
        }
      }
      return { mode: "segmenter" as const, items };
    }

    let wordCounter = -1;
    const parts = text.split(/(\s+)/).map((part) => {
      if (!part || /^\s+$/.test(part)) {
        return { kind: "space" as const, text: part };
      }
      wordCounter++;
      const currentWordIdx = wordCounter;
      const m = part.match(/^([^\p{L}\p{N}’']*)([\p{L}\p{N}’'-]+)([^\p{L}\p{N}’']*)$/u);
      const lead = m ? m[1] : "";
      const core = m ? m[2] : part;
      const trail = m ? m[3] : "";
      const clickable = Boolean(cleanClickableWord(core));
      if (!clickable) {
        return { kind: "nonword" as const, text: part, wordIdx: currentWordIdx };
      }
      return { kind: "word" as const, lead, core, trail, wordIdx: currentWordIdx };
    });
    return { mode: "words" as const, parts };
  }, [text, norm]);

  if (segmented.mode === "segmenter") {
    return (
      <p dir="auto" className="break-words text-[16px] font-medium leading-[1.7] sm:text-[17px]">
        {segmented.items.map((seg, idx) => {
          if (seg.wordIdx === null) return <span key={idx}>{seg.segment}</span>;
          const currentWordIdx = seg.wordIdx;
          const isCurrent = currentWordIdx === activeWord;
          const isSelected = currentWordIdx === selectedWordIdx;
          return (
            <button
              key={`${lineIdx}-${idx}`}
              type="button"
              ref={isCurrent ? activeRef : undefined}
              onClick={() => onWordClick(seg.segment, lineIdx, currentWordIdx, text)}
              className={cn(
                "inline cursor-pointer rounded px-0.5 transition-colors hover:bg-primary/15",
                isCurrent && "reading-word",
                !isCurrent && isSelected && "bg-primary/20 text-primary ring-1 ring-primary/40",
              )}
            >
              {seg.segment}
            </button>
          );
        })}
      </p>
    );
  }

  return (
    <p dir="auto" className="break-words text-[16px] font-medium leading-[1.7] sm:text-[17px]">
      {segmented.parts.map((tok, idx) => {
        if (tok.kind === "space") return tok.text;
        const isCurrent = tok.wordIdx === activeWord;
        if (tok.kind === "nonword") {
          return (
            <span
              key={idx}
              className={isCurrent ? "reading-word transition-colors" : undefined}
            >
              {tok.text}
            </span>
          );
        }
        const isSelected = tok.wordIdx === selectedWordIdx;
        return (
          <React.Fragment key={idx}>
            {tok.lead}
            <button
              type="button"
              ref={isCurrent ? activeRef : undefined}
              onClick={() => onWordClick(tok.core, lineIdx, tok.wordIdx, text)}
              className={cn(
                "inline cursor-pointer rounded px-0.5 text-inherit transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary",
                isCurrent && "reading-word",
                !isCurrent && isSelected && "bg-primary/20 text-primary ring-1 ring-primary/40",
              )}
            >
              {tok.core}
            </button>
            {tok.trail}
          </React.Fragment>
        );
      })}
    </p>
  );
});
