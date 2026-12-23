import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AudioLines,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Languages,
  LoaderCircle,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { AiVoicePickerSheet, getVoiceTriggerLabel } from "../components/AiVoicePicker";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { StoryActionBar } from "../components/StoryActionBar";
import { STORY_LEVEL_CODES, StoryCover } from "../components/StoryCover";
import { Button } from "../components/ui/button";
import { emitNiEvent } from "../lib/niCompanion";
import {
  isOxfordStoryDone,
  oxfordStoryQuery,
  useOxfordProgress,
} from "../lib/oxfordData";
import {
  type DecodedSpeechHandle,
  fetchNeuralTtsBlobUrl,
  getAiVoiceInfo,
  pickBestSpeechVoice,
  playDecodedSpeechUrl,
  resolveEffectiveSpeechLang,
  speak,
  SPEECH_LOCALE,
  stopAllSpeech,
  type TtsVoiceId,
  usePrefs,
  useSpeechPlayback,
} from "../lib/prefs";
import { type StoryFull, wordLookupQuery } from "../lib/queries";
import { recordTodayStudiedBatch } from "../lib/reviewStore";
import { splitStoryIntoLines } from "../lib/storyLines";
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
  if (speed === 0.5) return { fetchRate: 0.5, playbackRate: 0.72 };
  if (speed === 0.75) return { fetchRate: 1.0, playbackRate: 0.75 };
  return { fetchRate: 1.0, playbackRate: 1.0 };
}

function useOxfordStoryAudio(speechLang: string, rate: StorySpeed, ttsVoice: TtsVoiceId) {
  const [playing, setPlaying] = useState<number | null>(null);
  const [playingAll, setPlayingAll] = useState(false);
  const [lastPlayedIdx, setLastPlayedIdx] = useState<number | null>(null);
  const [cursor, setCursor] = useState<{ line: number; word: number } | null>(null);
  const [error, setError] = useState("");
  const runIdRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioRef = useRef<DecodedSpeechHandle | null>(null);
  const audioBucketRef = useRef<"slow" | "norm" | null>(null);
  const uttRef = useRef<SpeechSynthesisUtterance | null>(null);
  const lastLineRef = useRef<{ text: string; idx: number } | null>(null);
  const rateRef = useRef<StorySpeed>(rate);
  const queueRef = useRef<Array<{ text: string; idx: number }>>([]);
  const allModeRef = useRef(false);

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
      try {
        a.stop();
      } catch {
        // ignore
      }
    }
    if (uttRef.current) {
      uttRef.current.onstart = null;
      uttRef.current.onboundary = null;
      uttRef.current.onend = null;
      uttRef.current.onerror = null;
      uttRef.current = null;
    }
  };

  const stop = useCallback(() => {
    runIdRef.current++;
    queueRef.current = [];
    allModeRef.current = false;
    clearTimers();
    stopAllSpeech();
    setPlaying(null);
    setPlayingAll(false);
    setCursor(null);
  }, []);

  useEffect(() => stop, [stop]);

  useEffect(() => {
    runIdRef.current++;
    queueRef.current = [];
    allModeRef.current = false;
    clearTimers();
    setPlaying(null);
    setPlayingAll(false);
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
          allModeRef.current = false;
          setPlaying(null);
          setPlayingAll(false);
          setCursor(null);
        }
        return;
      }
      const chunks = splitIntoChunks(tokens);
      const { fetchRate, playbackRate } = getNeuralFetchParams(activeSpeed);

      lastLineRef.current = { text: lineText, idx: lineIdx };
      setLastPlayedIdx(lineIdx);
      setPlaying(lineIdx);
      setPlayingAll(allModeRef.current);
      setCursor({ line: lineIdx, word: 0 });

      const finishLine = () => {
        if (runIdRef.current !== myRun) return;
        const nextItem = queueRef.current.shift();
        if (nextItem) {
          startSingleLine(nextItem.text, nextItem.idx);
        } else {
          allModeRef.current = false;
          setPlaying(null);
          setPlayingAll(false);
          setCursor(null);
        }
      };

      const speakChunkBrowserFallback = (chunkIdx: number) => {
        const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
        if (!synth) {
          if (runIdRef.current === myRun) {
            queueRef.current = [];
            allModeRef.current = false;
            setPlaying(null);
            setPlayingAll(false);
            setCursor(null);
            setError("تعذر تشغيل الصوت حالياً.");
          }
          return;
        }
        if (runIdRef.current !== myRun) return;
        if (chunkIdx >= chunks.length) {
          finishLine();
          return;
        }
        const [fromIdx, toIdx] = chunks[chunkIdx];
        const charStart = tokens[fromIdx].start;
        const chunkText = lineText.slice(charStart, tokens[toIdx].end);
        const effectiveLang = resolveEffectiveSpeechLang(chunkText, speechLang);
        const utt = new SpeechSynthesisUtterance(chunkText);
        uttRef.current = utt;
        utt.lang = effectiveLang;
        utt.rate = activeSpeed;
        const voiceInfo = getAiVoiceInfo(ttsVoice);
        utt.pitch = voiceInfo.gender === "female" ? 1.04 : 0.94;
        const voice = pickBestSpeechVoice(synth.getVoices(), effectiveLang, voiceInfo.gender);
        if (voice) utt.voice = voice;

        let gotBoundary = false;
        const stepFallback = (wordIdx: number) => {
          if (runIdRef.current !== myRun || gotBoundary || wordIdx > toIdx) return;
          setCursor({ line: lineIdx, word: wordIdx });
          timerRef.current = setTimeout(
            () => stepFallback(wordIdx + 1),
            estimateWordSeconds(tokens[wordIdx].text, activeSpeed) * 1000,
          );
        };

        utt.onstart = () => {
          if (runIdRef.current !== myRun) return;
          if (timerRef.current) clearTimeout(timerRef.current);
          setCursor({ line: lineIdx, word: fromIdx });
          timerRef.current = setTimeout(
            () => stepFallback(fromIdx + 1),
            estimateWordSeconds(tokens[fromIdx].text, activeSpeed) * 1000,
          );
        };

        utt.onboundary = (ev) => {
          if (runIdRef.current !== myRun) return;
          if (ev.name && ev.name !== "word") return;
          gotBoundary = true;
          if (timerRef.current) clearTimeout(timerRef.current);
          const idx = findWordIndexAtChar(tokens, charStart + ev.charIndex);
          setCursor({ line: lineIdx, word: Math.min(toIdx, Math.max(fromIdx, idx)) });
        };

        utt.onend = () => {
          if (uttRef.current === utt) uttRef.current = null;
          if (runIdRef.current !== myRun) return;
          if (timerRef.current) clearTimeout(timerRef.current);
          speakChunkBrowserFallback(chunkIdx + 1);
        };

        utt.onerror = (ev) => {
          if (uttRef.current === utt) uttRef.current = null;
          if (runIdRef.current !== myRun) return;
          if (timerRef.current) clearTimeout(timerRef.current);
          setPlaying(null);
          setPlayingAll(false);
          setCursor(null);
          if (ev.error !== "canceled" && ev.error !== "interrupted") {
            setError("تعذر تشغيل الصوت.");
          }
        };

        synth.speak(utt);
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
          const blobUrl = await fetchNeuralTtsBlobUrl(chunkText, speechLang, fetchRate, ttsVoice);
          if (runIdRef.current !== myRun) return;

          const curParams = getNeuralFetchParams(rateRef.current);
          const effectivePlaybackRate =
            curParams.fetchRate === fetchRate ? curParams.playbackRate : playbackRate;
          audioBucketRef.current = fetchRate <= 0.7 ? "slow" : "norm";
          setCursor({ line: lineIdx, word: fromIdx });

          const weights: number[] = [];
          let totalWeight = 0;
          for (let i = fromIdx; i <= toIdx; i++) {
            const w = estimateWordSeconds(tokens[i].text, activeSpeed);
            weights.push(w);
            totalWeight += w;
          }

          let handleRef: DecodedSpeechHandle | null = null;
          const tickCursor = () => {
            if (runIdRef.current !== myRun || !handleRef || audioRef.current !== handleRef) return;
            const rawDur = handleRef.getDuration();
            const dur = Number.isFinite(rawDur) && rawDur > 0 ? rawDur : totalWeight;
            const frac = dur > 0 ? Math.min(0.999, Math.max(0, handleRef.getCurrentTime() / dur)) : 0;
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
            if (!handleRef.isEnded()) {
              rafRef.current = requestAnimationFrame(tickCursor);
            }
          };

          const handle = await playDecodedSpeechUrl(blobUrl, {
            playbackRate: effectivePlaybackRate,
            onPlay: () => {
              if (runIdRef.current !== myRun) return;
              rafRef.current = requestAnimationFrame(tickCursor);
            },
            onEnded: () => {
              if (rafRef.current !== null) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
              }
              if (audioRef.current === handle) {
                audioRef.current = null;
                audioBucketRef.current = null;
              }
              if (runIdRef.current !== myRun) return;
              void playNeuralChunk(chunkIdx + 1);
            },
            onError: () => {
              if (rafRef.current !== null) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
              }
              if (audioRef.current === handle) {
                audioRef.current = null;
                audioBucketRef.current = null;
              }
              if (runIdRef.current !== myRun) return;
              speakChunkBrowserFallback(chunkIdx);
            },
          });
          if (runIdRef.current !== myRun) {
            handle.stop();
            return;
          }
          handleRef = handle;
          audioRef.current = handle;
          if (rafRef.current === null && !handle.isEnded()) {
            rafRef.current = requestAnimationFrame(tickCursor);
          }
        } catch {
          if (runIdRef.current !== myRun) return;
          speakChunkBrowserFallback(chunkIdx);
        }
      };

      void playNeuralChunk(0);
    },
    [speechLang, ttsVoice],
  );

  const playLine = useCallback(
    (lineText: string, lineIdx: number, overrideRate?: StorySpeed) => {
      queueRef.current = [];
      allModeRef.current = false;
      startSingleLine(lineText, lineIdx, overrideRate);
    },
    [startSingleLine],
  );

  const playSequence = useCallback(
    (items: Array<{ text: string; idx: number }>) => {
      if (!items.length) return;
      if (allModeRef.current) {
        stop();
        return;
      }
      queueRef.current = items.slice(1);
      allModeRef.current = true;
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
        audioRef.current.setPlaybackRate(playbackRate);
      } else if (lastLineRef.current && lastLineRef.current.idx === playing) {
        startSingleLine(lastLineRef.current.text, lastLineRef.current.idx, rate);
      }
    } else if (uttRef.current && playing !== null && lastLineRef.current) {
      startSingleLine(lastLineRef.current.text, lastLineRef.current.idx, rate);
    }
  }, [rate, playing, startSingleLine]);

  const toggle = useCallback(
    (lineText: string, lineIdx: number) => {
      if (playing === lineIdx && !allModeRef.current) {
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

  return {
    playing,
    playingAll,
    lastPlayedIdx,
    cursor,
    error,
    playSequence,
    toggle,
    replay,
    stop,
  };
}

function cleanClickableWord(raw: string): string {
  return raw
    .replace(
      /^[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+|[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+$/g,
      "",
    )
    .trim();
}

export function OxfordStoryReaderPage() {
  const { levelId = "ox-a1", groupIdx: groupIdxParam = "1" } = useParams();
  const [searchParams] = useSearchParams();
  const fromStories = searchParams.get("from") === "stories";
  const groupIdx = Math.max(1, Math.floor(Number(groupIdxParam) || 1));

  const [prefs] = usePrefs();
  const { progress, recordStoryCompletion } = useOxfordProgress(prefs.active);
  const query = useQuery(oxfordStoryQuery(levelId, groupIdx, prefs.active, prefs.uiLang));
  const story = query.data;

  const isDone = isOxfordStoryDone(levelId, groupIdx, progress);

  const storyLines = useMemo(() => {
    if (!story) return [];
    const asStoryFull: StoryFull = {
      id: story.id,
      level: story.level,
      version: {
        title: story.version.title,
        lines: story.version.lines,
        pron: story.version.pron,
        wordCount: story.version.wordCount,
      },
      arabic: {
        title: story.arabic.title,
        lines: story.arabic.lines,
      },
    };
    return splitStoryIntoLines(asStoryFull);
  }, [story]);

  const highlightWordSet = useMemo(() => {
    const set = new Set<string>();
    for (const w of story?.unitWords ?? []) {
      const clean = w.target.trim().toLowerCase();
      if (clean && clean.length >= 2) {
        set.add(clean);
      }
    }
    return set;
  }, [story?.unitWords]);

  const [speed, setSpeed] = useState<StorySpeed>(readSavedSpeed);
  const [viewMode, setViewMode] = useState<StoryViewMode>(readSavedViewMode);
  const [showAllTranslations, setShowAllTranslations] = useState(true);
  const [showAllProns, setShowAllProns] = useState(true);
  const [lineTransOpen, setLineTransOpen] = useState<Record<number, boolean>>({});
  const [linePronOpen, setLinePronOpen] = useState<Record<number, boolean>>({});
  const [vocabOpen, setVocabOpen] = useState(false);
  const [voiceSheetOpen, setVoiceSheetOpen] = useState(false);
  const [selectedWord, setSelectedWord] = useState<{
    word: string;
    lineIdx: number;
    wordIdx: number;
    context: string;
  } | null>(null);

  const speech = useSpeechPlayback();
  const {
    playing,
    playingAll,
    lastPlayedIdx,
    cursor,
    error,
    playSequence,
    toggle,
    replay,
    stop,
  } = useOxfordStoryAudio(SPEECH_LOCALE[prefs.active] ?? prefs.active, speed, prefs.ttsVoice);

  const wordLookup = useQuery(
    wordLookupQuery(prefs.active, selectedWord?.word ?? "", selectedWord?.context ?? ""),
  );

  useEffect(() => {
    stop();
    setSelectedWord(null);
    setLineTransOpen({});
    setLinePronOpen({});
  }, [levelId, groupIdx, prefs.active, stop]);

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
      if (snap.sound && snap.playing === null) {
        speak(clean, snap.active, snap.speed, `ox-story-word-${lineIdx}-${wordIdx}-${clean}`);
      }
    },
    [],
  );

  const handleCompleteStory = () => {
    recordStoryCompletion(levelId, groupIdx, 30);
    if (story) {
      const sourceLabelAr = `قصة أوكسفورد (الوحدة ${story.unitNumber})`;
      const sourceUrl = `/oxford/story/${levelId}/${groupIdx}`;
      const wordBatch = (story.unitWords ?? []).slice(0, 12).map((w) => ({
        kind: "word" as const,
        target: w.target,
        meaningAr: w.gloss,
        pron: w.pron,
        lang: prefs.active,
        sourceType: "story" as const,
        sourceLabelAr,
        sourceUrl,
      }));
      const lineBatch = storyLines
        .filter((l) => l.text.trim() && l.arabic?.trim())
        .slice(0, 8)
        .map((l) => ({
          kind: "sentence" as const,
          target: l.text,
          meaningAr: l.arabic,
          pron: l.pron,
          lang: prefs.active,
          sourceType: "story" as const,
          sourceLabelAr,
          sourceUrl,
        }));
      recordTodayStudiedBatch([...wordBatch, ...lineBatch], prefs.active);
    }
    emitNiEvent("stage_complete", `قصة وحدة أوكسفورد ${groupIdx}`);
    toast.success(
      isDone
        ? "أحسنت! أعدت القراءة واكتسبت +10 XP"
        : "ممتاز! أتممت قصة أوكسفورد واكتسبت +30 XP 🎉",
    );
  };

  const backTarget = fromStories ? "/stories?tab=path&track=oxford" : "/oxford-path";

  return (
    <main className="tablet-narrow-read mx-auto min-h-screen max-w-2xl px-5 pb-36 pt-6">
      <header className="flex items-center justify-between gap-3">
        <Button asChild variant="secondary" size="icon" className="size-9 shrink-0">
          <Link to={backTarget} aria-label="رجوع">
            <ChevronRight className="size-4" />
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="h-9 text-xs text-muted-foreground">
            <Link to="/stories?tab=path&track=oxford">كل قصص المسار</Link>
          </Button>
        </div>
      </header>

      {query.isPending ? (
        <div className="py-20 text-center">
          <LoaderCircle className="mx-auto size-7 animate-spin text-primary" />
          <p className="mt-3 text-sm font-medium text-muted-foreground">
            جارِ إعداد قصة وحدة أوكسفورد بكلماتك…
          </p>
        </div>
      ) : query.isError ? (
        <div role="alert" className="py-14 text-center">
          تعذّر تحميل قصة هذه الوحدة.{" "}
          <Button variant="link" onClick={() => query.refetch()}>
            إعادة المحاولة
          </Button>
        </div>
      ) : story ? (
        <>
          <div className="mt-6 flex items-center gap-4">
            <StoryCover
              id={story.id}
              title={story.version.title}
              level={story.level}
              alt={story.arabic.title}
              lang={prefs.active}
              coverPreset={story.coverPreset}
              variant="compact"
              className="w-20"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground tabular-nums">
                <span dir="ltr" className="font-display font-semibold">
                  Oxford {STORY_LEVEL_CODES[story.level] ?? story.cefrCode}
                </span>{" "}
                · الوحدة {story.unitNumber} · {story.version.wordCount} كلمة ·{" "}
                {storyLines.length} سطر
              </p>
              <h1 dir="auto" className="mt-1.5 break-words text-xl font-bold sm:text-2xl">
                {story.version.title}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">{story.arabic.title}</p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{story.synopsis}</p>

          <div className="mt-4 rounded-2xl border border-border/80 bg-card/60">
            <button
              type="button"
              onClick={() => setVocabOpen((v) => !v)}
              aria-expanded={vocabOpen}
              className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-start"
            >
              <span className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Sparkles className="size-3.5 text-primary" />
                <span>
                  كلمات أوكسفورد في القصة ({story.usedWordsCount} مستخدمة من أصل{" "}
                  {story.unitWords.length})
                </span>
              </span>
              <ChevronDown
                className={cn(
                  "size-4 text-muted-foreground transition-transform",
                  vocabOpen && "rotate-180",
                )}
              />
            </button>

            {vocabOpen && (
              <div className="max-h-56 divide-y divide-border/50 overflow-y-auto border-t border-border/60 px-3.5 py-1.5">
                {story.unitWords.map((w, idx) => (
                  <div
                    key={`${w.key}-${idx}`}
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => speak(w.target, prefs.active, speed, `ox-unit-vocab-${idx}`)}
                      className="min-w-0 flex-1 text-start"
                    >
                      <span
                        dir="auto"
                        className={cn(
                          "text-sm font-bold",
                          w.usedInStory ? "text-primary" : "text-foreground",
                        )}
                      >
                        {w.target}
                      </span>
                      <span className="ms-2 text-xs text-muted-foreground">{w.gloss}</span>
                      {w.pron && (
                        <span dir="auto" className="block text-[11px] text-muted-foreground/80">
                          {w.pron}
                        </span>
                      )}
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={`استمع لكلمة ${w.target}`}
                        onClick={() => speak(w.target, prefs.active, speed, `ox-unit-vocab-${idx}`)}
                        className="grid size-8 place-items-center rounded-lg bg-muted text-muted-foreground hover:text-foreground"
                      >
                        <Volume2 className="size-3.5" />
                      </button>
                      <MarkDifficultButton
                        size="xs"
                        item={{
                          kind: "word",
                          target: w.target,
                          meaningAr: w.gloss,
                          pron: w.pron,
                          lang: prefs.active,
                          sourceType: "path",
                          sourceLabelAr: `أوكسفورد ${story.cefrCode} · قصة الوحدة ${story.unitNumber}`,
                          sourceUrl: `/oxford/story/${levelId}/${groupIdx}`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 border-y border-border/60 py-2.5">
            <StoryActionBar
              compact
              meta={{
                key: `ox:${levelId}-g${groupIdx}`,
                id: story.id,
                kind: "oxford",
                title: story.version.title,
                arabicTitle: story.arabic.title,
                lang: prefs.active,
                level: story.level,
                cefrCode: STORY_LEVEL_CODES[story.level] ?? story.cefrCode,
                wordCount: story.version.wordCount,
                coverPreset: story.coverPreset,
                to: `/oxford/story/${encodeURIComponent(levelId)}/${groupIdx}?from=stories`,
              }}
            />

            <div className="my-2 border-t border-border/45" />

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() =>
                  playSequence(storyLines.map((l) => ({ text: l.text, idx: l.index })))
                }
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition active:scale-[0.97] whitespace-nowrap",
                  playingAll
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/65 text-foreground/85 hover:bg-muted",
                )}
              >
                {playingAll ? (
                  <>
                    <Square className="size-3.5 shrink-0" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Play className="size-3.5 shrink-0 fill-current" />
                    <span>استماع</span>
                  </>
                )}
              </button>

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
                {viewMode === "lines" ? "سطر بسطر" : "نص كامل"}
              </button>
            </div>

            {(playing !== null || lastPlayedIdx !== null) && (
              <div className="flex items-center gap-1.5">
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
                  إعادة السطر
                </Button>
              </div>
            )}

            <p className="text-[11px] text-muted-foreground">
              الكلمات التي تحتها خط ملوّن هي كلمات أوكسفورد في هذه الوحدة — اضغط على أي كلمة لمعرفة معناها ونطقها.
            </p>
          </div>

          {error && (
            <p role="alert" className="py-3 text-sm text-destructive">
              {error}
            </p>
          )}

          {viewMode === "full" ? (
            <article aria-label="نص القصة كاملاً" className="mt-4 space-y-4">
              {storyLines.map((item) => {
                const showTrans = lineTransOpen[item.index] ?? showAllTranslations;
                const showPron = linePronOpen[item.index] ?? showAllProns;
                const isLineActive = playing === item.index;
                return (
                  <div
                    key={`${prefs.active}-oxfull-${item.index}`}
                    className={cn(
                      "rounded-xl px-2 py-2 transition-colors",
                      isLineActive && "bg-secondary/45",
                    )}
                  >
                    <InteractiveOxfordLine
                      text={item.text}
                      lang={prefs.active}
                      lineIdx={item.index}
                      activeWord={cursor?.line === item.index ? cursor.word : -1}
                      selectedWordIdx={
                        selectedWord?.lineIdx === item.index ? selectedWord.wordIdx : -1
                      }
                      highlightWords={highlightWordSet}
                      onWordClick={handleWordClick}
                    />
                    {showPron && item.pron && (
                      <p dir="auto" className="mt-1 text-[13px] leading-6 text-foreground/80">
                        {item.pron}
                      </p>
                    )}
                    {showTrans && item.arabic && (
                      <p dir="auto" className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
                        {item.arabic}
                      </p>
                    )}
                  </div>
                );
              })}
            </article>
          ) : (
            <article aria-label="القصة سطر بسطر" className="mt-3 divide-y divide-border/70">
              {storyLines.map((item, idx) => {
                const showTrans = lineTransOpen[idx] ?? showAllTranslations;
                const showPron = linePronOpen[idx] ?? showAllProns;
                const isPlayingLine = playing === idx;

                return (
                  <section
                    key={`${prefs.active}-ox-${idx}`}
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
                            sourceType: "path",
                            sourceLabelAr: `أوكسفورد ${story.cefrCode} · قصة الوحدة ${story.unitNumber}`,
                            sourceUrl: `/oxford/story/${levelId}/${groupIdx}`,
                          }}
                        />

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

                    <InteractiveOxfordLine
                      text={item.text}
                      lang={prefs.active}
                      lineIdx={idx}
                      activeWord={cursor?.line === idx ? cursor.word : -1}
                      selectedWordIdx={
                        selectedWord?.lineIdx === idx ? selectedWord.wordIdx : -1
                      }
                      highlightWords={highlightWordSet}
                      onWordClick={handleWordClick}
                    />

                    {showPron && item.pron && (
                      <p dir="auto" className="mt-1 text-[13px] leading-6 text-foreground/80">
                        {item.pron}
                      </p>
                    )}

                    {showTrans && item.arabic && (
                      <p dir="auto" className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
                        {item.arabic}
                      </p>
                    )}
                  </section>
                );
              })}
            </article>
          )}

          <div className="my-8 flex flex-col items-center gap-3 rounded-3xl border border-border/80 bg-card/70 p-5 text-center">
            <BookOpen className="size-6 text-primary" />
            <p className="text-sm font-bold text-foreground">
              {isDone
                ? `أتممت قراءة قصة وحدة أوكسفورد ${story.unitNumber}`
                : `هل أتممت قراءة قصة الوحدة ${story.unitNumber}؟`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Button
                type="button"
                onClick={handleCompleteStory}
                className="h-11 gap-2 rounded-2xl px-6 text-sm font-bold"
              >
                <CheckCircle2 className="size-4" />
                <span>{isDone ? "أعد تسجيل القراءة (+10 XP)" : "أتممت قراءة القصة! (+30 XP)"}</span>
              </Button>
              {story.nextGroupIdx !== null && (
                <Button asChild variant="outline" className="h-11 gap-1.5 rounded-2xl px-4 text-sm font-semibold">
                  <Link to={`/oxford/story/${levelId}/${story.nextGroupIdx}${fromStories ? "?from=stories" : ""}`}>
                    <span>القصة التالية</span>
                    <ChevronLeft className="size-4" />
                  </Link>
                </Button>
              )}
              <Button asChild variant="secondary" className="h-11 gap-1.5 rounded-2xl px-4 text-sm font-semibold">
                <Link to="/review?mode=today">
                  <Sparkles className="size-4 text-primary" />
                  <span>راجع ما درسته اليوم</span>
                </Link>
              </Button>
            </div>
            <Button asChild variant="ghost" size="sm" className="text-xs text-muted-foreground">
              <Link to="/oxford-path">العودة إلى مسار أوكسفورد</Link>
            </Button>
          </div>
        </>
      ) : null}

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
                      const wordKey = `ox-word-popup-${selectedWord.word}`;
                      if (speech.isPlaying && speech.activeKey === wordKey) {
                        stopAllSpeech();
                      } else {
                        speak(selectedWord.word, prefs.active, speed, wordKey);
                      }
                    }}
                    className="h-7 gap-1 rounded-lg px-2 text-[11px]"
                  >
                    {speech.isPlaying &&
                    speech.activeKey === `ox-word-popup-${selectedWord.word}` ? (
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
                      sourceType: "path",
                      sourceLabelAr: story
                        ? `أوكسفورد ${story.cefrCode} · قصة الوحدة ${story.unitNumber}`
                        : "قصص مسار أوكسفورد",
                      sourceUrl: `/oxford/story/${levelId}/${groupIdx}`,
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

const InteractiveOxfordLine = React.memo(function InteractiveOxfordLine({
  text,
  lang = "en",
  lineIdx,
  activeWord,
  selectedWordIdx,
  highlightWords,
  onWordClick,
}: {
  text: string;
  lang?: string;
  lineIdx: number;
  activeWord: number;
  selectedWordIdx: number;
  highlightWords: Set<string>;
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
    const isUnitWord = (clean: string) => {
      const low = clean.trim().toLowerCase();
      if (!low) return false;
      if (highlightWords.has(low)) return true;
      if (low.length >= 4) {
        for (const hw of highlightWords) {
          if (hw.length >= 4 && (low.startsWith(hw) || hw.startsWith(low))) {
            return true;
          }
        }
      }
      return false;
    };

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
      const items: Array<{ segment: string; wordIdx: number | null; isLearned: boolean }> = [];
      for (const seg of new Seg(segLocale, { granularity: "word" }).segment(text)) {
        if (!seg.isWordLike) {
          items.push({ segment: seg.segment, wordIdx: null, isLearned: false });
        } else {
          wordCounter++;
          items.push({
            segment: seg.segment,
            wordIdx: wordCounter,
            isLearned: isUnitWord(seg.segment),
          });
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
      return {
        kind: "word" as const,
        lead,
        core,
        trail,
        wordIdx: currentWordIdx,
        isLearned: isUnitWord(core),
      };
    });
    return { mode: "words" as const, parts };
  }, [text, norm, highlightWords]);

  if (segmented.mode === "segmenter") {
    return (
      <p dir="auto" className="break-words text-[16px] font-medium leading-[1.75] sm:text-[17px]">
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
                seg.isLearned && "underline decoration-primary/50 decoration-2 underline-offset-4",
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
    <p dir="auto" className="break-words text-[16px] font-medium leading-[1.75] sm:text-[17px]">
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
                tok.isLearned && "underline decoration-primary/50 decoration-2 underline-offset-4",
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
