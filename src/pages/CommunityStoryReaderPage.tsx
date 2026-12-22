import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AudioLines,
  Ban,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Languages,
  LoaderCircle,
  ShieldAlert,
  Square,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { AiVoicePickerSheet, getVoiceTriggerLabel } from "../components/AiVoicePicker";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { StoryActionBar } from "../components/StoryActionBar";
import { estimateStoryMinutes, STORY_LEVEL_CODES, StoryCover } from "../components/StoryCover";
import { Button } from "../components/ui/button";
import { useAuth } from "../lib/auth";
import {
  type CommunityStoryDetail,
  getCommunityStoryDetail,
  isCommunityStoryAuthor,
  toggleCommunityStoryLike,
} from "../lib/communityStories";
import {
  adminDeleteAnyCommunityStory,
  banAuthorAndCleanupAdmin,
  checkIsModeratorAdmin,
} from "../lib/moderationAdmin";
import {
  fetchNeuralTtsBlobUrl,
  getAiVoiceInfo,
  getLocalizedLangName,
  pickBestSpeechVoice,
  speak,
  SPEECH_LOCALE,
  stopAllSpeech,
  type TtsVoiceId,
  usePrefs,
  useSpeechPlayback,
} from "../lib/prefs";
import { wordLookupQuery } from "../lib/queries";
import { splitStorySentences } from "../lib/storyLines";
import { toggleStoryLibraryFlag, type StoryLibraryMeta } from "../lib/storyLibrary";
import { cn } from "../lib/utils";

type StorySpeed = 0.5 | 0.75 | 1;
const STORY_SPEEDS: StorySpeed[] = [0.5, 0.75, 1];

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

function cleanClickableWord(raw: string): string {
  return raw
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
    .replace(/['’]s$/i, "")
    .trim();
}

function useChapterAudio(speechLang: string, rate: StorySpeed, ttsVoice: TtsVoiceId) {
  const [playing, setPlaying] = useState<number | null>(null);
  const [cursor, setCursor] = useState<{ line: number; word: number } | null>(null);
  const runIdRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const uttRef = useRef<SpeechSynthesisUtterance | null>(null);
  const queueRef = useRef<Array<{ text: string; idx: number }>>([]);
  const rateRef = useRef<StorySpeed>(rate);

  useEffect(() => {
    rateRef.current = rate;
    if (audioRef.current) {
      audioRef.current.playbackRate = getNeuralFetchParams(rate).playbackRate;
    }
  }, [rate]);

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
    clearTimers();
    stopAllSpeech();
    setPlaying(null);
    setCursor(null);
  }, []);

  useEffect(() => stop, [stop]);

  const startSingleLine = useCallback(
    (lineText: string, lineIdx: number) => {
      const activeSpeed = rateRef.current;
      runIdRef.current++;
      clearTimers();
      stopAllSpeech();

      const myRun = runIdRef.current;
      const tokens = tokenizeWords(lineText, speechLang);
      if (!tokens.length) {
        const nextItem = queueRef.current.shift();
        if (nextItem) startSingleLine(nextItem.text, nextItem.idx);
        else {
          setPlaying(null);
          setCursor(null);
        }
        return;
      }

      const chunks = splitIntoChunks(tokens);
      const { fetchRate, playbackRate } = getNeuralFetchParams(activeSpeed);
      setPlaying(lineIdx);
      setCursor({ line: lineIdx, word: 0 });

      const finishLine = () => {
        if (runIdRef.current !== myRun) return;
        const nextItem = queueRef.current.shift();
        if (nextItem) startSingleLine(nextItem.text, nextItem.idx);
        else {
          setPlaying(null);
          setCursor(null);
        }
      };

      const speakBrowserFallback = (chunkIdx: number) => {
        const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
        if (!synth || runIdRef.current !== myRun) {
          finishLine();
          return;
        }
        if (chunkIdx >= chunks.length) {
          finishLine();
          return;
        }
        const [fromIdx, toIdx] = chunks[chunkIdx];
        const charStart = tokens[fromIdx].start;
        const utt = new SpeechSynthesisUtterance(lineText.slice(charStart, tokens[toIdx].end));
        uttRef.current = utt;
        utt.lang = speechLang;
        utt.rate = activeSpeed;
        const voiceInfo = getAiVoiceInfo(ttsVoice);
        utt.pitch = voiceInfo.gender === "female" ? 1.04 : 0.94;
        const voice = pickBestSpeechVoice(synth.getVoices(), speechLang, voiceInfo.gender);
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
          speakBrowserFallback(chunkIdx + 1);
        };

        utt.onerror = () => {
          if (uttRef.current === utt) uttRef.current = null;
          if (runIdRef.current !== myRun) return;
          setPlaying(null);
          setCursor(null);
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

        try {
          const blobUrl = await fetchNeuralTtsBlobUrl(chunkText, speechLang, fetchRate, ttsVoice);
          if (runIdRef.current !== myRun) return;
          const audio = new Audio(blobUrl);
          audio.playbackRate = playbackRate;
          audioRef.current = audio;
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
            const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : totalWeight;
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
            if (audioRef.current === audio) audioRef.current = null;
            if (runIdRef.current === myRun) void playNeuralChunk(chunkIdx + 1);
          };

          audio.onerror = () => {
            if (rafRef.current !== null) {
              cancelAnimationFrame(rafRef.current);
              rafRef.current = null;
            }
            if (audioRef.current === audio) audioRef.current = null;
            if (runIdRef.current === myRun) speakBrowserFallback(chunkIdx);
          };

          await audio.play();
        } catch {
          if (runIdRef.current === myRun) speakBrowserFallback(chunkIdx);
        }
      };

      void playNeuralChunk(0);
    },
    [speechLang, ttsVoice],
  );

  const toggleLine = useCallback(
    (lineText: string, lineIdx: number) => {
      if (playing === lineIdx) {
        stop();
        return;
      }
      queueRef.current = [];
      startSingleLine(lineText, lineIdx);
    },
    [playing, stop, startSingleLine],
  );

  const playChapterQueue = useCallback(
    (lines: string[]) => {
      if (!lines.length) return;
      if (playing !== null) {
        stop();
        return;
      }
      queueRef.current = lines.slice(1).map((text, i) => ({ text, idx: i + 1 }));
      startSingleLine(lines[0], 0);
    },
    [playing, stop, startSingleLine],
  );

  return { playing, cursor, toggleLine, playChapterQueue, stop };
}

export function CommunityStoryReaderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [prefs] = usePrefs();
  const { user, ready } = useAuth();
  const speech = useSpeechPlayback();

  const [story, setStory] = useState<CommunityStoryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [speed, setSpeed] = useState<StorySpeed>(1);
  const [voiceSheetOpen, setVoiceSheetOpen] = useState(false);
  const [liking, setLiking] = useState(false);

  const [isAdmin, setIsAdmin] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingStory, setDeletingStory] = useState(false);
  const [banModalOpen, setBanModalOpen] = useState(false);
  const [banReason, setBanReason] = useState("نشر محتوى أو ألفاظ مخالفة لمعايير المجتمع.");
  const [banRemoveStories, setBanRemoveStories] = useState(true);
  const [banningAuthor, setBanningAuthor] = useState(false);

  const [selectedWord, setSelectedWord] = useState<{
    word: string;
    lineIdx: number;
    wordIdx: number;
    context: string;
  } | null>(null);

  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translatingKeys, setTranslatingKeys] = useState<Record<string, boolean>>({});
  const [translatingAll, setTranslatingAll] = useState(false);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    void checkIsModeratorAdmin(user).then((ok) => {
      if (!cancelled) setIsAdmin(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, user]);

  useEffect(() => {
    if (!id || !ready) return;
    let cancelled = false;
    setLoading(true);
    void getCommunityStoryDetail(id, user?.id)
      .then((res) => {
        if (!cancelled) {
          setStory(res);
          setChapterIdx(0);
          setSelectedWord(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, ready, user?.id]);

  const currentChapter = story?.chapters[chapterIdx] ?? story?.chapters[0];
  const sentences = useMemo(() => {
    if (!currentChapter) return [];
    const paras = currentChapter.content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    const out: string[] = [];
    for (const p of paras) {
      const sents = splitStorySentences(p);
      if (sents.length > 0) out.push(...sents);
      else out.push(p);
    }
    return out;
  }, [currentChapter]);

  const storySpeechLocale = story
    ? SPEECH_LOCALE[story.lang] ?? SPEECH_LOCALE[story.lang.split("-")[0]] ?? "en-US"
    : "en-US";

  const audio = useChapterAudio(storySpeechLocale, speed, prefs.ttsVoice);

  useEffect(() => {
    audio.stop();
    setSelectedWord(null);
  }, [chapterIdx]);

  const wordLookup = useQuery({
    ...wordLookupQuery(
      story?.lang ?? "en",
      selectedWord?.word ?? "",
      selectedWord?.context ?? "",
    ),
    enabled: Boolean(story?.lang && selectedWord?.word),
  });

  const storyLibraryMeta = useMemo<StoryLibraryMeta | null>(() => {
    if (!story) return null;
    return {
      key: `community:${story.storyId}`,
      id: story.storyId,
      kind: "community",
      title: story.title,
      arabicTitle: story.arabicTitle,
      authorName: story.authorName,
      lang: story.lang,
      level: story.level,
      cefrCode: STORY_LEVEL_CODES[story.level] ?? "A1",
      wordCount: story.wordCount,
      chaptersCount: story.chaptersCount,
      to: `/stories/community/${story.storyId}`,
      coverType: story.coverType,
      coverPreset: story.coverPreset,
      coverGlyph: story.coverGlyph,
      coverShowTitle: story.coverShowTitle,
    };
  }, [story]);

  const handleLike = async () => {
    if (!story || !storyLibraryMeta) return;
    if (!user || user.id === "guest") {
      const next = toggleStoryLibraryFlag(storyLibraryMeta, "liked");
      toast.success(next ? "أُضيفت إلى الإعجابات في ملفك" : "أُزيلت من الإعجابات");
      return;
    }
    setLiking(true);
    try {
      const res = await toggleCommunityStoryLike({ story, user });
      setStory((prev) =>
        prev ? { ...prev, likesCount: res.likesCount, likedByViewer: res.liked } : prev,
      );
      toggleStoryLibraryFlag(storyLibraryMeta, "liked", res.liked);
      void queryClient.invalidateQueries({ queryKey: ["community-stories"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر تسجيل الإعجاب");
    } finally {
      setLiking(false);
    }
  };

  const handleAdminDeleteStory = async () => {
    if (!story || !isAdmin) return;
    setDeletingStory(true);
    try {
      await adminDeleteAnyCommunityStory(story);
      void queryClient.invalidateQueries({ queryKey: ["community-stories"] });
      toast.success("تم حذف القصة نهائياً.");
      setDeleteModalOpen(false);
      navigate("/stories?tab=community", { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر حذف القصة.");
    } finally {
      setDeletingStory(false);
    }
  };

  const handleAdminBanAuthor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!story || !isAdmin) return;
    setBanningAuthor(true);
    try {
      const res = await banAuthorAndCleanupAdmin({
        authorId: story.authorId,
        authorName: story.authorName,
        reason: banReason,
        removeStories: banRemoveStories,
      });
      void queryClient.invalidateQueries({ queryKey: ["community-stories"] });
      toast.success(
        res.removedStoriesCount > 0
          ? `تم حظر الكاتب وحذف ${res.removedStoriesCount} قصة له.`
          : "تم حظر الكاتب من النشر بنجاح.",
      );
      setBanModalOpen(false);
      navigate("/stories?tab=community", { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر حظر الكاتب.");
    } finally {
      setBanningAuthor(false);
    }
  };

  const translateLine = async (lineIdx: number, text: string) => {
    if (!story || !currentChapter) return;
    const targetLang = prefs.uiLang || "ar";
    const key = `${currentChapter.chapterId}:${lineIdx}:${targetLang}`;
    if (translations[key]) {
      setTranslations((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }
    setTranslatingKeys((prev) => ({ ...prev, [key]: true }));
    try {
      const res = await fetch("/api/community-stories/translate-segment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          sourceLang: story.lang || "auto",
          targetLang,
        }),
      });
      const payload = (await res.json()) as { translation?: string; error?: string };
      if (!res.ok || !payload.translation) {
        throw new Error(payload.error || "تعذرت الترجمة");
      }
      setTranslations((prev) => ({ ...prev, [key]: payload.translation! }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذرت ترجمة الفقرة");
    } finally {
      setTranslatingKeys((prev) => ({ ...prev, [key]: false }));
    }
  };

  const translateAllInChapter = async () => {
    if (!story || !currentChapter || sentences.length === 0) return;
    setTranslatingAll(true);
    const targetLang = prefs.uiLang || "ar";
    try {
      for (let i = 0; i < Math.min(sentences.length, 30); i += 1) {
        const key = `${currentChapter.chapterId}:${i}:${targetLang}`;
        if (translations[key]) continue;
        const res = await fetch("/api/community-stories/translate-segment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: sentences[i],
            sourceLang: story.lang || "auto",
            targetLang,
          }),
        });
        if (res.ok) {
          const payload = (await res.json()) as { translation?: string };
          if (payload.translation) {
            setTranslations((prev) => ({ ...prev, [key]: payload.translation! }));
          }
        }
      }
    } finally {
      setTranslatingAll(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl items-center justify-center px-5">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" />
          <span>جارِ تحميل القصة…</span>
        </div>
      </main>
    );
  }

  if (!story || !currentChapter) {
    return (
      <main className="mx-auto min-h-screen max-w-2xl px-5 py-10 text-center">
        <h1 className="text-lg font-bold">القصة غير موجودة أو لم تُنشر بعد</h1>
        <Button asChild variant="secondary" className="mt-5 gap-1.5 rounded-xl">
          <Link to="/stories?tab=community">
            <ChevronRight className="size-4" />
            <span>العودة لقصص المستخدمين</span>
          </Link>
        </Button>
      </main>
    );
  }

  const isAuthor = isCommunityStoryAuthor(story, user);
  const langLabel = getLocalizedLangName(story.lang, prefs.uiLang);
  const uiTargetLang = prefs.uiLang || "ar";

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-24 pt-5 sm:px-5">
      {/* Top Toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0">
            <Link to="/stories?tab=community" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setVoiceSheetOpen(true)}
            className="h-9 gap-1.5 rounded-xl text-xs"
          >
            <AudioLines className="size-3.5 text-primary" />
            <span>{getVoiceTriggerLabel(prefs.ttsVoice)}</span>
          </Button>
        </div>

        <div className="flex items-center gap-1.5">
          {isAuthor && (
            <Button asChild variant="secondary" size="sm" className="h-9 gap-1 rounded-xl text-xs">
              <Link to={`/stories/write/${story.storyId}`}>
                <Edit3 className="size-3.5" />
                <span>تعديل</span>
              </Link>
            </Button>
          )}
          <div className="inline-flex rounded-xl border border-border bg-muted/60 p-0.5" dir="ltr">
            {STORY_SPEEDS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={cn(
                  "h-8 rounded-lg px-2 text-[11px] font-bold transition",
                  speed === sp
                    ? "bg-background text-primary shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {sp}×
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Book Hero */}
      <section className="surface mt-4 rounded-3xl border border-border p-4 sm:p-5">
        <div className="flex gap-4">
          <StoryCover
            id={story.storyId}
            title={story.title}
            alt={story.arabicTitle || story.title}
            level={story.level}
            lang={story.lang}
            wordCount={story.wordCount}
            coverType={story.coverType}
            coverPreset={story.coverPreset}
            coverImage={story.coverImage}
            coverShowTitle={story.coverShowTitle}
            coverGlyph={story.coverGlyph}
            authorName={story.authorName}
            className="w-24 shrink-0 sm:w-28"
          />

          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground">
              {langLabel} · {STORY_LEVEL_CODES[story.level] ?? "A1"}
              {story.genre ? ` · ${story.genre}` : ""}
              {!story.isPublished ? " · مسودة خاصة" : ""}
            </p>
            <h1 dir="auto" className="mt-1 break-words text-lg font-bold leading-snug">
              {story.title}
            </h1>
            {story.arabicTitle && story.arabicTitle !== story.title && (
              <p dir="auto" className="mt-0.5 text-sm text-muted-foreground">
                {story.arabicTitle}
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground tabular-nums">
              بقلم <strong className="text-foreground">{story.authorName}</strong> ·{" "}
              {story.chaptersCount} فصل · ~{estimateStoryMinutes(story.wordCount)} دقائق
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant={audio.playing !== null ? "default" : "secondary"}
                size="sm"
                onClick={() => audio.playChapterQueue(sentences)}
                className="h-9 gap-1.5 rounded-xl text-xs font-bold"
              >
                {audio.playing !== null ? (
                  <>
                    <Square className="size-3.5" />
                    <span>إيقاف القراءة</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="size-3.5" />
                    <span>استمع للفصل</span>
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={translatingAll}
                onClick={translateAllInChapter}
                className="h-9 gap-1.5 rounded-xl text-xs font-bold"
              >
                {translatingAll ? (
                  <LoaderCircle className="size-3.5 animate-spin" />
                ) : (
                  <Languages className="size-3.5" />
                )}
                <span>ترجمة الفصل</span>
              </Button>
            </div>
          </div>
        </div>

        {storyLibraryMeta && (
          <div className="mt-3.5 border-t border-border/50 pt-2.5">
            <StoryActionBar
              meta={storyLibraryMeta}
              likesCount={story.likesCount}
              likedOverride={story.likedByViewer}
              onLikeClick={() => void handleLike()}
              likeBusy={liking}
            />
          </div>
        )}

        {story.synopsis && (
          <p dir="auto" className="mt-3.5 border-t border-border/60 pt-3 text-sm leading-relaxed text-muted-foreground">
            {story.synopsis}
          </p>
        )}

        {isAdmin && (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-destructive/20 pt-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-destructive">
              <ShieldAlert className="size-3.5" />
              <span>إدارة المطوّر</span>
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDeleteModalOpen(true)}
                className="h-8 gap-1 rounded-xl border-destructive/30 text-xs font-bold text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-3.5" />
                <span>حذف القصة</span>
              </Button>
              {story.authorId !== user?.id && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setBanModalOpen(true)}
                  className="h-8 gap-1 rounded-xl text-xs font-bold"
                >
                  <Ban className="size-3.5" />
                  <span>حظر الكاتب</span>
                </Button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Chapter Picker */}
      {story.chapters.length > 1 && (
        <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
          {story.chapters.map((ch, idx) => (
            <button
              key={ch.chapterId}
              type="button"
              onClick={() => setChapterIdx(idx)}
              className={cn(
                "shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition",
                idx === chapterIdx
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {idx + 1}. {ch.title}
            </button>
          ))}
        </div>
      )}

      {/* Chapter Body */}
      <article className="mt-4 space-y-3">
        <h2 dir="auto" className="text-base font-bold text-foreground">
          {currentChapter.title}
        </h2>

        {sentences.map((line, idx) => {
          const tKey = `${currentChapter.chapterId}:${idx}:${uiTargetLang}`;
          const translation = translations[tKey];
          const isTranslating = Boolean(translatingKeys[tKey]);
          const isPlayingLine = audio.playing === idx;

          return (
            <section
              key={`${currentChapter.chapterId}-${idx}`}
              className={cn(
                "rounded-2xl border p-3.5 transition",
                isPlayingLine
                  ? "border-primary/50 bg-primary/8"
                  : "border-border/70 bg-card/70",
              )}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                  {idx + 1} / {sentences.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isTranslating}
                    onClick={() => translateLine(idx, line)}
                    className={cn(
                      "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-medium transition",
                      translation
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-background/60 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {isTranslating ? (
                      <LoaderCircle className="size-3 animate-spin" />
                    ) : (
                      <Languages className="size-3" />
                    )}
                    <span>ترجمة</span>
                  </button>

                  <Button
                    type="button"
                    variant={isPlayingLine ? "default" : "secondary"}
                    size="sm"
                    onClick={() => audio.toggleLine(line, idx)}
                    className="h-8 gap-1 px-2.5 text-[11px]"
                  >
                    {isPlayingLine ? (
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
              </div>

              <CommunityInteractiveLine
                text={line}
                lang={story.lang}
                lineIdx={idx}
                activeWord={audio.cursor?.line === idx ? audio.cursor.word : -1}
                selectedWordIdx={selectedWord?.lineIdx === idx ? selectedWord.wordIdx : -1}
                onWordClick={(word, wordIdx) =>
                  setSelectedWord({ word, lineIdx: idx, wordIdx, context: line })
                }
              />

              {translation && (
                <p
                  dir="auto"
                  className="mt-2 rounded-xl bg-muted/60 px-3 py-2 text-xs leading-relaxed text-foreground/85"
                >
                  {translation}
                </p>
              )}
            </section>
          );
        })}
      </article>

      {/* Prev / Next Chapter */}
      {story.chapters.length > 1 && (
        <div className="mt-6 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={chapterIdx === 0}
            onClick={() => setChapterIdx((c) => Math.max(0, c - 1))}
            className="h-11 gap-1.5 rounded-2xl px-4 text-xs font-bold"
          >
            <ChevronRight className="size-4" />
            <span>الفصل السابق</span>
          </Button>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {chapterIdx + 1} / {story.chapters.length}
          </span>
          <Button
            type="button"
            variant="secondary"
            disabled={chapterIdx >= story.chapters.length - 1}
            onClick={() => setChapterIdx((c) => Math.min(story.chapters.length - 1, c + 1))}
            className="h-11 gap-1.5 rounded-2xl px-4 text-xs font-bold"
          >
            <span>الفصل التالي</span>
            <ChevronLeft className="size-4" />
          </Button>
        </div>
      )}

      {/* Interactive Tap-a-word Popup */}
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
                      const wordKey = `community-word-${selectedWord.word}`;
                      if (speech.isPlaying && speech.activeKey === wordKey) {
                        stopAllSpeech();
                      } else {
                        speak(selectedWord.word, story.lang, speed, wordKey);
                      }
                    }}
                    className="h-7 gap-1 rounded-lg px-2 text-[11px]"
                  >
                    {speech.isPlaying &&
                    speech.activeKey === `community-word-${selectedWord.word}` ? (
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
                      lang: story.lang,
                      sourceType: "story",
                      sourceLabelAr: `قصة: ${story.title}`,
                      sourceUrl: `/stories/community/${story.storyId}`,
                    }}
                  />
                )}
                <button
                  type="button"
                  aria-label="إغلاق"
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
        sampleText={sentences[0] ?? story.title}
      />

      {isAdmin && deleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد حذف القصة"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="surface w-full max-w-sm rounded-3xl border border-border bg-card p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-destructive">
                <Trash2 className="size-5 shrink-0" />
                <h2 className="text-base font-bold">حذف القصة نهائياً</h2>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                disabled={deletingStory}
                onClick={() => setDeleteModalOpen(false)}
                className="grid size-8 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              هل أنت متأكد من حذف قصة{" "}
              <strong className="text-foreground">«{story.title}»</strong> للكاتب{" "}
              <strong className="text-foreground">{story.authorName}</strong>؟ سيتم إخفاؤها وحذفها
              لدى جميع المستخدمين.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={deletingStory}
                onClick={() => setDeleteModalOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                إلغاء
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={deletingStory}
                onClick={() => void handleAdminDeleteStory()}
                className="gap-1.5 rounded-xl text-xs font-bold"
              >
                {deletingStory && <LoaderCircle className="size-3.5 animate-spin" />}
                <span>تأكيد الحذف</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {isAdmin && banModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="حظر الكاتب"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={(e) => void handleAdminBanAuthor(e)}
            className="surface w-full max-w-md rounded-3xl border border-border bg-card p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-destructive">
                <Ban className="size-5 shrink-0" />
                <h2 className="text-base font-bold">حظر الكاتب من النشر</h2>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                disabled={banningAuthor}
                onClick={() => setBanModalOpen(false)}
                className="grid size-8 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-3 rounded-2xl bg-muted/60 px-3.5 py-2.5 text-xs">
              <p className="font-bold text-foreground">{story.authorName}</p>
              <p dir="ltr" className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                {story.authorId}
              </p>
            </div>

            <label className="mt-3.5 block text-xs font-bold text-foreground">
              سبب الحظر (يظهر للكاتب إذا حاول النشر)
              <textarea
                rows={3}
                maxLength={300}
                required
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs leading-relaxed text-foreground outline-none focus:border-primary"
              />
            </label>

            <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={banRemoveStories}
                onChange={(e) => setBanRemoveStories(e.target.checked)}
                className="size-4 accent-destructive"
              />
              <span>حذف جميع قصص هذا الكاتب المنشورة أيضاً</span>
            </label>

            <div className="mt-5 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={banningAuthor}
                onClick={() => setBanModalOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={banningAuthor}
                className="gap-1.5 rounded-xl text-xs font-bold"
              >
                {banningAuthor && <LoaderCircle className="size-3.5 animate-spin" />}
                <span>تأكيد الحظر</span>
              </Button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

const CommunityInteractiveLine = React.memo(function CommunityInteractiveLine({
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
  onWordClick: (word: string, wordIdx: number) => void;
}) {
  const norm = lang.trim().toLowerCase().split("-")[0];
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
    return (
      <p dir="auto" className="break-words text-[16px] font-medium leading-[1.75] sm:text-[17px]">
        {[...new Seg(segLocale, { granularity: "word" }).segment(text)].map((seg, idx) => {
          if (!seg.isWordLike) return <span key={idx}>{seg.segment}</span>;
          wordCounter++;
          const currentWordIdx = wordCounter;
          const isCurrent = currentWordIdx === activeWord;
          const isSelected = currentWordIdx === selectedWordIdx;
          return (
            <button
              key={`${lineIdx}-${idx}`}
              type="button"
              onClick={() => onWordClick(seg.segment, currentWordIdx)}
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

  let wordCounter = -1;
  return (
    <p dir="auto" className="break-words text-[16px] font-medium leading-[1.75] sm:text-[17px]">
      {text.split(/(\s+)/).map((part, idx) => {
        if (!part || /^\s+$/.test(part)) return part;
        wordCounter++;
        const currentWordIdx = wordCounter;
        const isCurrent = currentWordIdx === activeWord;
        const isSelected = currentWordIdx === selectedWordIdx;
        const m = part.match(/^([^\p{L}\p{N}’']*)([\p{L}\p{N}’'-]+)([^\p{L}\p{N}’']*)$/u);
        const lead = m ? m[1] : "";
        const core = m ? m[2] : part;
        const trail = m ? m[3] : "";
        const clean = cleanClickableWord(core);

        if (!clean) {
          return (
            <span key={idx} className={isCurrent ? "reading-word transition-colors" : undefined}>
              {part}
            </span>
          );
        }

        return (
          <React.Fragment key={idx}>
            {lead}
            <button
              type="button"
              onClick={() => onWordClick(clean, currentWordIdx)}
              className={cn(
                "inline cursor-pointer rounded px-0.5 text-inherit transition-colors hover:bg-primary/15",
                isCurrent && "reading-word",
                !isCurrent && isSelected && "bg-primary/20 text-primary ring-1 ring-primary/40",
              )}
            >
              {core}
            </button>
            {trail}
          </React.Fragment>
        );
      })}
    </p>
  );
});
