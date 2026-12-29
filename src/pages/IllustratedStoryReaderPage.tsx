import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AudioLines,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FlipHorizontal2,
  HelpCircle,
  Languages,
  LoaderCircle,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { AiVoicePickerSheet, getVoiceTriggerLabel } from "../components/AiVoicePicker";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { StoryActionBar } from "../components/StoryActionBar";
import { Button } from "../components/ui/button";
import { markDailyRoutineStep } from "../lib/dailyRoutine";
import { recordGoalActivity } from "../lib/goals";
import {
  illustratedStoryQuery,
  markIllustratedStoryDone,
  useIllustratedStoryProgress,
  type IllustratedStoryFull,
} from "../lib/illustratedStories";
import { emitNiEvent } from "../lib/niCompanion";
import {
  saveWordToNotebook,
  toggleWordInNotebook,
  useNotebookEntries,
} from "../lib/notebookStore";
import {
  getAiVoiceInfo,
  playAudio,
  prefetchSpeech,
  resolveEffectiveSpeechLang,
  setActiveAudioPlaybackRate,
  SPEECH_LOCALE,
  stopAllSpeech,
  type TtsVoiceId,
  unlockAudioPlayback,
  usePrefs,
  useSpeechPlayback,
} from "../lib/prefs";
import { wordLookupQuery } from "../lib/queries";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { recordTodayStudiedBatch } from "../lib/reviewStore";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import { useStageKeys } from "../lib/stageKeys";
import { STORY_PATH_KEY_COST, useStoryPathState } from "../lib/storyPath";
import { useSpecialFullLearningAccess } from "../lib/userHandle";
import { cn } from "../lib/utils";

type StorySpeed = 0.5 | 0.75 | 1;
type ReaderLayoutMode = "book" | "scroll";
type StudyPanelTab = "flashcards" | "quiz";
const SPEEDS: StorySpeed[] = [0.5, 0.75, 1];

function cleanClickableWord(raw: string): string {
  return raw
    .replace(
      /^[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+|[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+$/g,
      "",
    )
    .trim();
}

function getNextStoryId(currentId: string): string | null {
  const m = currentId.match(/^ill-(0|a1|a2)-(\d{2})$/);
  if (!m) return null;
  const lvl = m[1];
  const num = Number(m[2]);
  if (num < 60) {
    return `ill-${lvl}-${String(num + 1).padStart(2, "0")}`;
  }
  if (lvl === "0") return "ill-a1-01";
  if (lvl === "a1") return "ill-a2-01";
  return null;
}

function tokenizeWords(line: string): Array<{ text: string; start: number; end: number }> {
  return [...line.matchAll(/\S+/g)].map((m) => ({
    text: m[0],
    start: m.index ?? 0,
    end: (m.index ?? 0) + m[0].length,
  }));
}

function useSceneAudio(
  speechLang: string,
  speed: StorySpeed,
  ttsVoice: TtsVoiceId,
  scenes: Array<{ text: string }>,
  onSceneFocus?: (idx: number) => void,
) {
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState<number>(-1);
  const runIdRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const speedRef = useRef<StorySpeed>(speed);

  useEffect(() => {
    speedRef.current = speed;
    if (playingIdx !== null) {
      setActiveAudioPlaybackRate(speed);
    }
  }, [speed, playingIdx]);

  const cleanupCurrentMedia = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    audioRef.current = null;
    stopAllSpeech();
  }, []);

  const stop = useCallback(() => {
    runIdRef.current++;
    cleanupCurrentMedia();
    setPlayingIdx(null);
    setIsPlayingAll(false);
    setActiveWordIdx(-1);
  }, [cleanupCurrentMedia]);

  useEffect(() => stop, [stop]);

  const playSingleInternal = useCallback(
    (text: string, idx: number, myRun: number): Promise<boolean> =>
      new Promise((resolve) => {
        if (runIdRef.current !== myRun) {
          resolve(false);
          return;
        }
        cleanupCurrentMedia();
        const tokens = tokenizeWords(text);
        setPlayingIdx(idx);
        setActiveWordIdx(0);
        onSceneFocus?.(idx);

        const weights = tokens.map((tok) => {
          const letters = tok.text.replace(/[^\p{L}\p{N}]/gu, "").length;
          const pause = /[.!?…؟。！？]["'”’)]*$/.test(tok.text) ? 0.42 : /[,;:،؛、]["'”’)]*$/.test(tok.text) ? 0.2 : 0;
          return (0.16 + letters * 0.062 + pause) / Math.max(0.5, speedRef.current);
        });
        const totalWeight = Math.max(0.6, weights.reduce((a, b) => a + b, 0));
        let startMs: number | null = null;
        let ended = false;

        const tick = () => {
          if (ended || runIdRef.current !== myRun) return;
          const audio = audioRef.current;
          let frac = 0;
          if (audio && !audio.ended && audio.currentTime > 0.01) {
            const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : totalWeight;
            frac = Math.min(0.999, Math.max(0, audio.currentTime / dur));
          } else if (startMs !== null) {
            const elapsedSec = (performance.now() - startMs) / 1000;
            frac = Math.min(0.999, Math.max(0, elapsedSec / totalWeight));
          }
          const targetW = frac * totalWeight;
          let acc = 0;
          let wordIdx = 0;
          for (let k = 0; k < weights.length; k++) {
            acc += weights[k];
            wordIdx = k;
            if (targetW <= acc) break;
          }
          setActiveWordIdx(wordIdx);
          rafRef.current = requestAnimationFrame(tick);
        };

        playAudio(text, {
          lang: speechLang,
          rate: speedRef.current,
          exactRate: true,
          voice: ttsVoice,
          key: `ill-scene-${idx}`,
          onStart: () => {
            if (runIdRef.current !== myRun) return;
            if (startMs === null) startMs = performance.now();
            if (rafRef.current === null) {
              rafRef.current = requestAnimationFrame(tick);
            }
          },
          onElement: (audio) => {
            if (runIdRef.current !== myRun) return;
            audioRef.current = audio;
            if (startMs === null) startMs = performance.now();
            if (rafRef.current === null) {
              rafRef.current = requestAnimationFrame(tick);
            }
          },
          onEnd: () => {
            ended = true;
            if (rafRef.current !== null) {
              cancelAnimationFrame(rafRef.current);
              rafRef.current = null;
            }
            audioRef.current = null;
            resolve(runIdRef.current === myRun);
          },
          onError: () => {
            ended = true;
            if (rafRef.current !== null) {
              cancelAnimationFrame(rafRef.current);
              rafRef.current = null;
            }
            audioRef.current = null;
            resolve(false);
          },
        });
      }),
    [cleanupCurrentMedia, onSceneFocus, speechLang, ttsVoice],
  );

  const playScene = useCallback(
    async (text: string, idx: number) => {
      if (playingIdx === idx && !isPlayingAll) {
        stop();
        return;
      }
      unlockAudioPlayback();
      stop();
      const myRun = ++runIdRef.current;
      // Pre-warm next scene audio while this scene plays
      const nextScene = scenes[idx + 1];
      if (nextScene) {
        prefetchSpeech(nextScene.text, speechLang, 1.0, ttsVoice);
      }
      const completed = await playSingleInternal(text, idx, myRun);
      if (completed && runIdRef.current === myRun) {
        stop();
      }
    },
    [isPlayingAll, playSingleInternal, playingIdx, scenes, speechLang, stop, ttsVoice],
  );

  const playAllScenes = useCallback(
    async (startIdx = 0) => {
      if (isPlayingAll) {
        stop();
        return;
      }
      if (!scenes.length) return;
      unlockAudioPlayback();
      stop();
      const myRun = ++runIdRef.current;
      setIsPlayingAll(true);

      for (let idx = startIdx; idx < scenes.length; idx++) {
        if (runIdRef.current !== myRun) break;
        const upcoming = scenes[idx + 1];
        if (upcoming) {
          prefetchSpeech(upcoming.text, speechLang, 1.0, ttsVoice);
        }
        const ok = await playSingleInternal(scenes[idx].text, idx, myRun);
        if (!ok || runIdRef.current !== myRun) break;
        if (idx < scenes.length - 1) {
          await new Promise((r) => setTimeout(r, 240));
        }
      }

      if (runIdRef.current === myRun) {
        stop();
      }
    },
    [isPlayingAll, playSingleInternal, scenes, speechLang, stop, ttsVoice],
  );

  return { playingIdx, isPlayingAll, activeWordIdx, playScene, playAllScenes, stop };
}

interface ComprehensionQuestion {
  id: string;
  promptAr: string;
  sentenceEn?: string;
  options: string[];
  correctIdx: number;
  explainAr: string;
}

function buildStoryQuiz(story: IllustratedStoryFull): ComprehensionQuestion[] {
  const questions: ComprehensionQuestion[] = [];
  const vocab = story.vocab;
  const scenes = story.scenes;

  // Question 1: Key word meaning from story vocab
  if (vocab.length >= 2) {
    const target = vocab[0];
    const distractors = vocab.slice(1, 4).map((v) => v.ar);
    const fallbackPool = ["كتاب قديم", "قطار سريع", "نجمة مضيئة", "حديقة هادئة"];
    while (distractors.length < 3) {
      const pick = fallbackPool[distractors.length];
      if (pick !== target.ar && !distractors.includes(pick)) distractors.push(pick);
      else distractors.push(`معنى آخر ${distractors.length + 1}`);
    }
    const opts = [target.ar, ...distractors.slice(0, 3)];
    const shift = story.number % opts.length;
    const rotated = opts.map((_, i) => opts[(i + shift) % opts.length]);
    questions.push({
      id: "q-vocab-1",
      promptAr: `ما معنى كلمة "${target.word}" التي وردت في القصة؟`,
      options: rotated,
      correctIdx: rotated.indexOf(target.ar),
      explainAr: `كلمة "${target.word}" تعني: ${target.ar}.`,
    });
  }

  // Question 2: Fill-in-the-blank in a real sentence from the story
  if (vocab.length >= 2 && scenes.length >= 1) {
    let matchedScene = scenes[0];
    let matchedVocab = vocab[0];
    outer: for (const sc of scenes) {
      for (const v of vocab) {
        const re = new RegExp(`\\b${v.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
        if (re.test(sc.text)) {
          matchedScene = sc;
          matchedVocab = v;
          break outer;
        }
      }
    }
    const re = new RegExp(`\\b(${matchedVocab.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\b`, "i");
    const extractFirstSentence = (s: string) => s.split(/(?<=[.!?؟])\s+/)[0] || s;
    const targetSentence =
      matchedScene.text
        .split(/(?<=[.!?])\s+/)
        .find((sent) => re.test(sent)) || extractFirstSentence(matchedScene.text);
    const targetSentenceAr = extractFirstSentence(matchedScene.arabic);
    const blanked = re.test(targetSentence)
      ? targetSentence.replace(re, "____")
      : `${targetSentence} (____)`;
    const distractors = vocab
      .filter((v) => v.word.toLowerCase() !== matchedVocab.word.toLowerCase())
      .map((v) => v.word);
    const extraWords = ["window", "apple", "river", "morning"];
    for (const w of extraWords) {
      if (distractors.length >= 3) break;
      if (w !== matchedVocab.word.toLowerCase() && !distractors.includes(w)) distractors.push(w);
    }
    const opts = [matchedVocab.word, ...distractors.slice(0, 3)];
    const shift = (story.number + 1) % opts.length;
    const rotated = opts.map((_, i) => opts[(i + shift) % opts.length]);
    questions.push({
      id: "q-context-2",
      promptAr: "اختر الكلمة المناسبة لإكمال جملة القصة:",
      sentenceEn: blanked,
      options: rotated,
      correctIdx: rotated.indexOf(matchedVocab.word),
      explainAr: `الجملة الكاملة: "${targetSentence}" (${targetSentenceAr}).`,
    });
  }

  // Question 3: Comprehension — match Arabic scene meaning to English sentence
  if (scenes.length >= 2) {
    const extractFirstSentence = (s: string) => s.split(/(?<=[.!?؟])\s+/)[0] || s;
    const targetScene = scenes[Math.min(scenes.length - 1, 1)];
    const targetText = extractFirstSentence(targetScene.text);
    const targetAr = extractFirstSentence(targetScene.arabic);
    const otherScenes = scenes.filter((s) => s.index !== targetScene.index).slice(0, 3);
    const opts = [targetText, ...otherScenes.map((s) => extractFirstSentence(s.text))];
    while (opts.length < 3) {
      opts.push("The small bird rests quietly.");
    }
    const shift = (story.number + 2) % opts.length;
    const rotated = opts.map((_, i) => opts[(i + shift) % opts.length]);
    questions.push({
      id: "q-comp-3",
      promptAr: `أي جملة في القصة تعبّر عن: "${targetAr}"؟`,
      options: rotated,
      correctIdx: rotated.indexOf(targetText),
      explainAr: `الإجابة الصحيحة هي: "${targetText}".`,
    });
  }

  return questions.slice(0, 3);
}

export function IllustratedStoryReaderPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [prefs] = usePrefs();
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasFullLearningAccess = useSpecialFullLearningAccess(user);
  const stageKeys = useStageKeys();
  const {
    unlockedSet: storyUnlockedSet,
    progressByStory: storyProgressById,
    unlock: unlockStoryShared,
  } = useStoryPathState(prefs.active);
  const uiLang = prefs.uiLang || "ar";

  const doneSet = useIllustratedStoryProgress(prefs.active);
  const isDone = doneSet.has(id);
  const isStoryUnlocked =
    isDev || hasFullLearningAccess || isDone || storyUnlockedSet.has(id) || Boolean(storyProgressById[id]);

  const query = useQuery({
    ...illustratedStoryQuery(prefs.active, uiLang, id),
    enabled: Boolean(id) && isStoryUnlocked,
  });
  const story = query.data;
  const notebookEntries = useNotebookEntries(prefs.active);
  const notebookWordsSet = useMemo(
    () => new Set(notebookEntries.map((e) => e.word.trim().toLowerCase())),
    [notebookEntries],
  );

  const [layoutMode, setLayoutMode] = useState<ReaderLayoutMode>("scroll");
  const [pageIdx, setPageIdx] = useState(0);
  const [speed, setSpeed] = useState<StorySpeed>(1);
  const [showTranslations, setShowTranslations] = useState(true);
  const [showProns, setShowProns] = useState(true);
  const [voiceSheetOpen, setVoiceSheetOpen] = useState(false);
  const [selectedWord, setSelectedWord] = useState<{
    word: string;
    sceneIdx: number;
    wordIdx: number;
    context: string;
  } | null>(null);

  // Feature 2: Study Panel (Flashcards + Comprehension Quiz)
  const [studyTab, setStudyTab] = useState<StudyPanelTab>("flashcards");
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizRewarded, setQuizRewarded] = useState(false);
  const [activeReadSec, setActiveReadSec] = useState(0);
  const [visitedScenes, setVisitedScenes] = useState<Set<number>>(() => new Set([0]));

  const sceneRefs = useRef<Array<HTMLElement | null>>([]);
  const activeWordBtnRef = useRef<HTMLButtonElement | null>(null);

  const handleSceneFocus = useCallback(
    (idx: number) => {
      if (layoutMode === "book") {
        setPageIdx(idx);
      } else {
        const el = sceneRefs.current[idx];
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    },
    [layoutMode],
  );

  const speech = useSpeechPlayback();
  const { playingIdx, isPlayingAll, activeWordIdx, playScene, playAllScenes, stop } =
    useSceneAudio(
      SPEECH_LOCALE[prefs.active] ?? prefs.active,
      speed,
      prefs.ttsVoice,
      story?.scenes ?? [],
      handleSceneFocus,
    );

  const wordLookup = useQuery(
    wordLookupQuery(prefs.active, selectedWord?.word ?? "", selectedWord?.context ?? ""),
  );

  useEffect(() => {
    stop();
    setPageIdx(0);
    setSelectedWord(null);
    setCardIdx(0);
    setCardFlipped(false);
    setQuizAnswers({});
    setQuizRewarded(false);
    setActiveReadSec(0);
    setVisitedScenes(new Set([0]));
  }, [id, stop]);

  useEffect(() => {
    if (playingIdx === null || activeWordIdx < 0) return;
    const el = activeWordBtnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < 96 || rect.bottom > window.innerHeight - 120) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [playingIdx, activeWordIdx]);

  useEffect(() => {
    if (!story) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setActiveReadSec((prev) => Math.min(3600, prev + 1));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [story, id]);

  useEffect(() => {
    setVisitedScenes((prev) => {
      if (prev.has(pageIdx)) return prev;
      const next = new Set(prev);
      next.add(pageIdx);
      return next;
    });
  }, [pageIdx]);

  useEffect(() => {
    if (!story || layoutMode !== "scroll" || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const newlySeen: number[] = [];
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const idx = sceneRefs.current.indexOf(entry.target as HTMLElement);
          if (idx >= 0) newlySeen.push(idx);
        }
        if (newlySeen.length > 0) {
          setVisitedScenes((prev) => {
            let changed = false;
            const next = new Set(prev);
            for (const i of newlySeen) {
              if (!next.has(i)) {
                next.add(i);
                changed = true;
              }
            }
            return changed ? next : prev;
          });
        }
      },
      { threshold: 0.25 },
    );
    for (const el of sceneRefs.current) {
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [story, layoutMode, story?.scenes.length]);

  const nextStoryId = useMemo(() => getNextStoryId(id), [id]);

  // Prefetch next story & pre-warm Scene 1 audio
  useEffect(() => {
    if (!story) return;
    if (nextStoryId) {
      void queryClient
        .fetchQuery(illustratedStoryQuery(prefs.active, uiLang, nextStoryId))
        .catch(() => {});
    }
    if (story.scenes[0]?.text) {
      prefetchSpeech(
        story.scenes[0].text,
        SPEECH_LOCALE[prefs.active] ?? prefs.active,
        1.0,
        prefs.ttsVoice,
      );
    }
  }, [story, nextStoryId, prefs.active, prefs.ttsVoice, queryClient, uiLang]);

  const quizQuestions = useMemo(() => (story ? buildStoryQuiz(story) : []), [story]);
  const quizCompleted =
    quizQuestions.length > 0 && quizQuestions.every((q) => quizAnswers[q.id] !== undefined);
  const quizScore = quizQuestions.filter((q) => quizAnswers[q.id] === q.correctIdx).length;

  useEffect(() => {
    if (quizCompleted && !quizRewarded && story) {
      setQuizRewarded(true);
      recordGoalActivity(prefs.active, { xp: 15 }, `ill-quiz:${story.id}`);
      toast.success(`أحسنت! نتيجتك في فهم القصة ${quizScore} / ${quizQuestions.length} (+15 XP)`);
    }
  }, [quizCompleted, quizRewarded, story, prefs.active, quizScore, quizQuestions.length]);

  const totalScenes = story?.scenes.length ?? 0;
  const currentScene = story?.scenes[pageIdx] ?? story?.scenes[0];

  const handleWordClick = (rawWord: string, sceneIdx: number, wordIdx: number, context: string) => {
    const clean = cleanClickableWord(rawWord);
    if (!clean) return;
    if (selectedWord && selectedWord.sceneIdx === sceneIdx && selectedWord.wordIdx === wordIdx) {
      setSelectedWord(null);
      return;
    }
    setSelectedWord({ word: clean, sceneIdx, wordIdx, context });
    playAudio(clean, {
      lang: prefs.active,
      key: `ill-word-${sceneIdx}-${wordIdx}-${clean}`,
    });
  };

  const handleCompleteStory = () => {
    if (!story) return;
    if (!isDone) {
      const requiredScenes = totalScenes >= 3 ? totalScenes - 1 : totalScenes;
      const minReadSec = Math.min(45, Math.max(12, totalScenes * 3));
      if (visitedScenes.size < requiredScenes) {
        toast.info(`تصفّح مشاهد القصة أولاً (${visitedScenes.size}/${totalScenes}) قبل تأكيد القراءة.`);
        return;
      }
      if (activeReadSec < minReadSec) {
        const rem = Math.max(1, minReadSec - activeReadSec);
        toast.info(`أكمل قراءة القصة أولاً (متبقي تقريباً ${rem} ثانية) لحساب نقاط XP.`);
        return;
      }
    }
    markIllustratedStoryDone(prefs.active, story.id);
    const batch = story.scenes
      .filter((s) => s.text.trim() && s.arabic.trim())
      .map((s) => ({
        kind: "sentence" as const,
        target: s.text,
        meaningAr: s.arabic,
        pron: s.pron,
        lang: prefs.active,
        sourceType: "story" as const,
        sourceLabelAr: `قصة مصوّرة: ${story.arabicTitle}`,
        sourceUrl: `/illustrated-stories/${story.id}`,
      }));
    if (batch.length > 0) {
      recordTodayStudiedBatch(batch, prefs.active);
    }
    markDailyRoutineStep("immersion", prefs.active);
    recordGoalActivity(prefs.active, { stories: 1, xp: 25 }, `illustrated:${story.id}`);
    emitNiEvent("stage_complete", "القصة المصوّرة");
    if (!isDone) {
      toast.success("أحسنت! تم توثيق قراءة القصة وحساب نقاط XP.");
    }
  };

  const renderInteractiveSentence = (text: string, sceneIdx: number) => {
    const isThisScenePlaying = playingIdx === sceneIdx;
    let wordCounter = -1;
    return (
      <p dir="auto" className="break-words text-base font-semibold leading-[1.85] text-foreground sm:text-[18px]">
        {text.split(/(\s+)/).map((part, i) => {
          if (!part || /^\s+$/.test(part)) return part;
          wordCounter++;
          const curIdx = wordCounter;
          const isCurrent = isThisScenePlaying && activeWordIdx === curIdx;
          const isSelected = selectedWord?.sceneIdx === sceneIdx && selectedWord?.wordIdx === curIdx;
          const m = part.match(/^([^\p{L}\p{N}’']*)([\p{L}\p{N}’'-]+)([^\p{L}\p{N}’']*)$/u);
          const lead = m ? m[1] : "";
          const core = m ? m[2] : part;
          const trail = m ? m[3] : "";
          const clickable = Boolean(cleanClickableWord(core));
          if (!clickable) return <span key={i}>{part}</span>;
          return (
            <React.Fragment key={i}>
              {lead}
              <button
                type="button"
                ref={isCurrent ? activeWordBtnRef : undefined}
                onClick={() => handleWordClick(core, sceneIdx, curIdx, text)}
                className={cn(
                  "inline cursor-pointer rounded px-0.5 text-inherit transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary",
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
  };

  const currentVocabCard = story?.vocab[cardIdx];

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-32 pt-5 sm:px-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link
              to="/stories"
              aria-label="رجوع إلى القصص"
            >
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          {story && (
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground tabular-nums">
                {story.level === "0" ? "المستوى صفر" : `المستوى ${story.level}`} · القصة{" "}
                {story.number} من ٦٠
              </p>
              <h1 dir="auto" className="truncate text-base font-bold text-foreground sm:text-lg">
                {story.arabicTitle}
              </h1>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button asChild variant="ghost" size="sm" className="h-9 gap-1 px-2.5 text-xs">
            <Link to="/notebook">
              <BookmarkCheck className="size-3.5 text-primary" />
              <span className="hidden sm:inline">دفتري ({notebookEntries.length})</span>
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setVoiceSheetOpen(true)}
            className="h-9 gap-1.5 whitespace-nowrap shrink-0"
          >
            <AudioLines className="size-4 text-primary" />
            <span className="hidden sm:inline">{getVoiceTriggerLabel(prefs.ttsVoice)}</span>
            <ChevronDown className="size-3.5 opacity-65" />
          </Button>
        </div>
      </header>

      {!isStoryUnlocked ? (
        <section className="surface mx-auto mt-10 max-w-md space-y-4 rounded-3xl p-6 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#5B3A24] text-[#FAF6EE]">
            <Lock className="size-7" />
          </div>
          <h1 className="text-lg font-extrabold text-foreground">هذه القصة مقفولة</h1>
          <p className="text-xs leading-relaxed text-muted-foreground">
            افتح القصة المتدرجة مقابل <strong className="text-foreground">{STORY_PATH_KEY_COST} مفاتيح</strong>{" "}
            لتستمتع بقراءتها والاستماع إليها كاملةً مع بطاقاتها واختبارها.
            <br />
            رصيدك الحالي: <strong className="text-foreground">{stageKeys.keys} مفاتيح</strong>
          </p>
          <div className="flex flex-col gap-2 pt-1">
            <Button
              type="button"
              disabled={stageKeys.keys < STORY_PATH_KEY_COST}
              onClick={() => {
                const res = unlockStoryShared(id);
                if (!res.ok) {
                  if (res.reason === "insufficient_keys") {
                    toast.error(`تحتاج ${STORY_PATH_KEY_COST} مفاتيح لفتح القصة (لديك ${res.keys}).`);
                  }
                  return;
                }
                toast.success("تم فتح القصة بالكامل! استمتع بالقراءة.");
              }}
              className="h-11 w-full gap-2 rounded-xl font-bold"
            >
              <img src={REWARD_ASSETS.keyNormal} alt="" className="size-4 object-contain" />
              <span>فتح القصة ({STORY_PATH_KEY_COST} مفاتيح)</span>
            </Button>
            <Button asChild variant="secondary" className="h-10 w-full rounded-xl text-xs font-semibold">
              <Link to="/stories">العودة إلى القصص</Link>
            </Button>
          </div>
        </section>
      ) : query.isPending ? (
        <div className="mt-6 space-y-4">
          <div className="aspect-[4/3] animate-pulse rounded-2xl bg-muted" />
          <div className="h-6 w-2/3 animate-pulse rounded bg-muted" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
        </div>
      ) : query.isError || !story ? (
        <div role="alert" className="py-16 text-center text-sm">
          تعذر تحميل القصة المتدرجة.{" "}
          <Button variant="link" onClick={() => query.refetch()}>
            إعادة المحاولة
          </Button>
        </div>
      ) : (
        <>
          {/* Story Title */}
          <div className="mt-3.5">
            <p dir="auto" className="text-sm font-bold text-foreground">
              {story.title}
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {story.themeAr} · {story.wordCount} كلمة
            </p>
          </div>

          {/* Two clean rows separated by a subtle hairline */}
          <div className="mt-3 border-y border-border/60 py-2">
            <StoryActionBar
              meta={{
                key: `ill:${story.id}`,
                id: story.id,
                kind: "illustrated",
                title: story.title,
                arabicTitle: story.arabicTitle,
                lang: prefs.active,
                level: story.level === "0" ? 0 : story.level === "A1" ? 0 : 1,
                cefrCode: story.level === "0" ? "مبتدئ" : story.level,
                wordCount: story.wordCount,
                to: `/illustrated-stories/${story.id}`,
              }}
            />

            <div className="my-2 border-t border-border/45" />

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => playAllScenes(layoutMode === "book" ? pageIdx : 0)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition active:scale-[0.97] whitespace-nowrap",
                  isPlayingAll
                    ? "bg-destructive text-destructive-foreground"
                    : "bg-primary text-primary-foreground",
                )}
              >
                {isPlayingAll ? (
                  <>
                    <Square className="size-3 shrink-0" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Play className="size-3 shrink-0 fill-current" />
                    <span>استماع</span>
                  </>
                )}
              </button>

              <button
                type="button"
                aria-pressed={showTranslations}
                onClick={() => setShowTranslations((v) => !v)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition active:scale-[0.97] whitespace-nowrap",
                  showTranslations
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/65 text-foreground/85 hover:bg-muted",
                )}
              >
                <Languages className="size-3.5 shrink-0" />
                <span>ترجمة</span>
              </button>

              <button
                type="button"
                aria-pressed={showProns}
                onClick={() => setShowProns((v) => !v)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition active:scale-[0.97] whitespace-nowrap",
                  showProns
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/65 text-foreground/85 hover:bg-muted",
                )}
              >
                <Volume2 className="size-3.5 shrink-0" />
                <span>نطق</span>
              </button>

              <button
                type="button"
                dir="ltr"
                aria-label={`سرعة الصوت ${speed}`}
                onClick={() => {
                  const idx = SPEEDS.indexOf(speed);
                  setSpeed(SPEEDS[(idx + 1) % SPEEDS.length]);
                }}
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-muted/65 px-2.5 font-display text-xs font-bold tabular-nums text-foreground transition hover:bg-muted active:scale-[0.97]"
              >
                {speed}×
              </button>

              <button
                type="button"
                onClick={() => {
                  stop();
                  setLayoutMode((m) => (m === "scroll" ? "book" : "scroll"));
                }}
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-muted/65 px-2.5 text-xs font-semibold text-foreground/90 transition hover:bg-muted active:scale-[0.97] whitespace-nowrap"
              >
                {layoutMode === "scroll" ? "بين المقاطع" : "صفحة بصفحة"}
              </button>
            </div>
          </div>

          {/* Key Vocabulary Bar (tap to listen + bookmark to notebook) */}
          {story.vocab.length > 0 && (
            <section aria-label="كلمات القصة الأساسية" className="mt-4">
              <p className="mb-2 text-xs font-semibold text-muted-foreground">كلمات مفتاحية في القصة</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {story.vocab.map((v) => {
                  const inNotebook = notebookWordsSet.has(v.word.trim().toLowerCase());
                  return (
                    <div
                      key={v.word}
                      className="flex items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-3 py-2 transition hover:border-primary/40"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          playAudio(v.word, { lang: prefs.active, key: `ill-vocab-${v.word}` })
                        }
                        className="min-w-0 flex-1 text-start"
                      >
                        <p dir="ltr" className="truncate text-xs font-bold text-foreground">
                          {v.word}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{v.ar}</p>
                      </button>
                      <button
                        type="button"
                        aria-label={inNotebook ? "محفوظة في الدفتر" : `حفظ ${v.word} في الدفتر`}
                        onClick={() => {
                          const res = toggleWordInNotebook({
                            word: v.word,
                            meaningAr: v.ar,
                            pron: v.pron,
                            lang: prefs.active,
                            sourceLabel: `قصة: ${story.arabicTitle}`,
                            sourceUrl: `/illustrated-stories/${story.id}`,
                          });
                          toast[res.saved ? "success" : "message"](
                            res.saved ? `حُفظت "${v.word}" في دفتري` : `أُزيلت "${v.word}" من الدفتر`,
                          );
                        }}
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-lg transition active:scale-90",
                          inNotebook
                            ? "bg-primary/15 text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        {inNotebook ? (
                          <BookmarkCheck className="size-3.5" />
                        ) : (
                          <Bookmark className="size-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Focused Card Reader Mode */}
          {layoutMode === "book" && currentScene ? (
            <section className="surface mt-5 overflow-hidden rounded-3xl bg-card">
              <div className="p-5 sm:p-6">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    المقطع {pageIdx + 1} من {totalScenes}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <MarkDifficultButton
                      size="xs"
                      item={{
                        kind: "sentence",
                        target: currentScene.text,
                        meaningAr: currentScene.arabic,
                        pron: currentScene.pron,
                        lang: prefs.active,
                        sourceType: "story",
                        sourceLabelAr: `قصة متدرجة: ${story.arabicTitle}`,
                        sourceUrl: `/illustrated-stories/${story.id}`,
                      }}
                    />
                    <Button
                      type="button"
                      variant={playingIdx === pageIdx ? "default" : "secondary"}
                      size="sm"
                      onClick={() => playScene(currentScene.text, pageIdx)}
                      className="h-8 gap-1.5 px-3 text-xs whitespace-nowrap"
                    >
                      {playingIdx === pageIdx ? (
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

                {renderInteractiveSentence(currentScene.text, pageIdx)}

                {showProns && currentScene.pron && (
                  <p dir="auto" className="mt-2.5 text-sm leading-relaxed text-foreground/80">
                    {currentScene.pron}
                  </p>
                )}

                {showTranslations && currentScene.arabic && (
                  <p dir="auto" className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {currentScene.arabic}
                  </p>
                )}

                {/* Book Page Navigation */}
                <div className="mt-6 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pageIdx === 0}
                    onClick={() => {
                      stop();
                      setPageIdx((p) => Math.max(0, p - 1));
                    }}
                    className="gap-1.5 whitespace-nowrap"
                  >
                    <ChevronRight className="size-4" />
                    <span>السابق</span>
                  </Button>

                  <div className="flex items-center gap-1.5">
                    {story.scenes.map((sc, idx) => (
                      <button
                        key={sc.index}
                        type="button"
                        aria-label={`انتقل إلى المشهد ${idx + 1}`}
                        onClick={() => {
                          stop();
                          setPageIdx(idx);
                        }}
                        className={cn(
                          "h-2 rounded-full transition-all",
                          idx === pageIdx
                            ? "w-6 bg-primary"
                            : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50",
                        )}
                      />
                    ))}
                  </div>

                  <Button
                    type="button"
                    variant={pageIdx >= totalScenes - 1 ? "secondary" : "default"}
                    size="sm"
                    disabled={pageIdx >= totalScenes - 1}
                    onClick={() => {
                      stop();
                      setPageIdx((p) => Math.min(totalScenes - 1, p + 1));
                    }}
                    className="gap-1.5 whitespace-nowrap"
                  >
                    <span>التالي</span>
                    <ChevronLeft className="size-4" />
                  </Button>
                </div>
              </div>
            </section>
          ) : (
            /* Full Text Scroll Mode */
            <div className="mt-5 space-y-4">
              {story.scenes.map((scene, idx) => {
                const activeSceneHighlight = playingIdx === idx;
                return (
                  <section
                    key={scene.index}
                    ref={(el) => {
                      sceneRefs.current[idx] = el;
                    }}
                    className={cn(
                      "surface overflow-hidden rounded-3xl bg-card transition-colors",
                      activeSceneHighlight && "ring-2 ring-primary",
                    )}
                  >
                    <div className="p-5">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground tabular-nums">
                          المقطع {idx + 1} / {totalScenes}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <MarkDifficultButton
                            size="xs"
                            item={{
                              kind: "sentence",
                              target: scene.text,
                              meaningAr: scene.arabic,
                              pron: scene.pron,
                              lang: prefs.active,
                              sourceType: "story",
                              sourceLabelAr: `قصة مصوّرة: ${story.arabicTitle}`,
                              sourceUrl: `/illustrated-stories/${story.id}`,
                            }}
                          />
                          <Button
                            type="button"
                            variant={playingIdx === idx ? "default" : "secondary"}
                            size="sm"
                            onClick={() => playScene(scene.text, idx)}
                            className="h-8 gap-1.5 px-3 text-xs whitespace-nowrap"
                          >
                            {playingIdx === idx ? (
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

                      {renderInteractiveSentence(scene.text, idx)}

                      {showProns && scene.pron && (
                        <p dir="auto" className="mt-2 text-sm leading-relaxed text-foreground/80">
                          {scene.pron}
                        </p>
                      )}

                      {showTranslations && scene.arabic && (
                        <p dir="auto" className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          {scene.arabic}
                        </p>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {/* Feature 2: Interactive Flashcards + 3-Question Comprehension Quiz */}
          {(story.vocab.length > 0 || quizQuestions.length > 0) && (
            <section
              aria-label="تدريب وفهم القصة"
              className="mt-8 rounded-3xl border border-border bg-card p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-foreground">تثبيت كلمات القصة والفهم السريع</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    راجع الكلمات بالبطاقات ثم اختبر فهمك في ٣ أسئلة سريعة
                  </p>
                </div>

                <div
                  role="tablist"
                  className="inline-flex items-center rounded-xl border border-border bg-muted p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={studyTab === "flashcards"}
                    onClick={() => setStudyTab("flashcards")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                      studyTab === "flashcards"
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <FlipHorizontal2 className="size-3.5" />
                    <span>البطاقات</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={studyTab === "quiz"}
                    onClick={() => setStudyTab("quiz")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                      studyTab === "quiz"
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <HelpCircle className="size-3.5" />
                    <span>اختبار الفهم</span>
                  </button>
                </div>
              </div>

              {studyTab === "flashcards" && currentVocabCard ? (
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => setCardFlipped((f) => !f)}
                    className="flex min-h-[140px] w-full flex-col items-center justify-center rounded-2xl border border-border/80 bg-muted/40 p-5 text-center transition hover:border-primary/40 active:scale-[0.99]"
                  >
                    {!cardFlipped ? (
                      <>
                        <p dir="ltr" className="font-display text-2xl font-bold text-foreground">
                          {currentVocabCard.word}
                        </p>
                        {currentVocabCard.pron && (
                          <p className="mt-1.5 text-xs text-muted-foreground">
                            {currentVocabCard.pron}
                          </p>
                        )}
                        <p className="mt-3 text-[11px] text-primary">اضغط لعرض المعنى</p>
                      </>
                    ) : (
                      <>
                        <p className="text-xl font-bold text-foreground">{currentVocabCard.ar}</p>
                        <p dir="ltr" className="mt-1 text-xs text-muted-foreground">
                          {currentVocabCard.word}
                        </p>
                      </>
                    )}
                  </button>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          playAudio(currentVocabCard.word, {
                            lang: prefs.active,
                            rate: speed,
                            key: `ill-fc-${currentVocabCard.word}`,
                          })
                        }
                        className="h-8 gap-1.5 text-xs"
                      >
                        <Volume2 className="size-3.5" />
                        <span>نطق</span>
                      </Button>
                      <Button
                        type="button"
                        variant={
                          notebookWordsSet.has(currentVocabCard.word.trim().toLowerCase())
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        onClick={() => {
                          const res = toggleWordInNotebook({
                            word: currentVocabCard.word,
                            meaningAr: currentVocabCard.ar,
                            pron: currentVocabCard.pron,
                            lang: prefs.active,
                            sourceLabel: `قصة: ${story.arabicTitle}`,
                            sourceUrl: `/illustrated-stories/${story.id}`,
                          });
                          toast[res.saved ? "success" : "message"](
                            res.saved
                              ? `حُفظت "${currentVocabCard.word}" في دفتري`
                              : `أُزيلت "${currentVocabCard.word}" من الدفتر`,
                          );
                        }}
                        className="h-8 gap-1.5 text-xs"
                      >
                        <BookmarkCheck className="size-3.5" />
                        <span>
                          {notebookWordsSet.has(currentVocabCard.word.trim().toLowerCase())
                            ? "في دفتري ✓"
                            : "احفظ في دفتري"}
                        </span>
                      </Button>
                    </div>

                    <div className="flex items-center gap-2 text-xs tabular-nums">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={cardIdx === 0}
                        onClick={() => {
                          setCardFlipped(false);
                          setCardIdx((i) => Math.max(0, i - 1));
                        }}
                        className="h-8 px-2.5"
                      >
                        <ChevronRight className="size-4" />
                      </Button>
                      <span className="text-muted-foreground">
                        {cardIdx + 1} / {story.vocab.length}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={cardIdx >= story.vocab.length - 1}
                        onClick={() => {
                          setCardFlipped(false);
                          setCardIdx((i) => Math.min(story.vocab.length - 1, i + 1));
                        }}
                        className="h-8 px-2.5"
                      >
                        <ChevronLeft className="size-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {quizQuestions.map((q, qIdx) => {
                    const chosen = quizAnswers[q.id];
                    const answered = chosen !== undefined;
                    return (
                      <div key={q.id} className="rounded-2xl border border-border/80 bg-muted/30 p-4">
                        <p className="text-xs font-semibold text-muted-foreground tabular-nums">
                          السؤال {qIdx + 1} من {quizQuestions.length}
                        </p>
                        <p className="mt-1 text-sm font-bold text-foreground">{q.promptAr}</p>
                        {q.sentenceEn && (
                          <p dir="ltr" className="mt-2 rounded-xl bg-background px-3 py-2 text-sm font-semibold text-foreground">
                            {q.sentenceEn}
                          </p>
                        )}
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {q.options.map((opt, oIdx) => {
                            const isPicked = chosen === oIdx;
                            const isCorrectOpt = oIdx === q.correctIdx;
                            return (
                              <button
                                key={`${q.id}-${oIdx}`}
                                type="button"
                                dir="auto"
                                disabled={answered}
                                onClick={() =>
                                  setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                                }
                                className={cn(
                                  "rounded-xl border px-3 py-2.5 text-start text-xs font-semibold transition",
                                  !answered &&
                                    "border-border bg-card hover:border-primary/50 active:scale-[0.99]",
                                  answered &&
                                    isCorrectOpt &&
                                    "border-success bg-success/15 text-foreground",
                                  answered &&
                                    isPicked &&
                                    !isCorrectOpt &&
                                    "border-destructive bg-destructive/15 text-foreground",
                                  answered &&
                                    !isPicked &&
                                    !isCorrectOpt &&
                                    "border-border/50 bg-card/50 text-muted-foreground",
                                )}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {answered && (
                          <p className="mt-2.5 text-xs text-muted-foreground">{q.explainAr}</p>
                        )}
                      </div>
                    );
                  })}

                  {quizCompleted && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3">
                      <p className="text-sm font-bold text-foreground tabular-nums">
                        النتيجة: {quizScore} / {quizQuestions.length}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setQuizAnswers({})}
                        className="h-8 gap-1.5 text-xs"
                      >
                        <RotateCcw className="size-3.5" />
                        <span>إعادة الاختبار</span>
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Complete & Next Story Footer */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              variant={isDone ? "secondary" : "default"}
              onClick={handleCompleteStory}
              className="h-11 gap-2 rounded-2xl px-6 text-sm font-bold whitespace-nowrap"
            >
              <CheckCircle2 className="size-4" />
              <span>{isDone ? "تمت القراءة ✓" : "أتممت قراءة القصة!"}</span>
            </Button>

            {nextStoryId && (
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/illustrated-stories/${nextStoryId}`)}
                className="h-11 gap-1.5 rounded-2xl px-5 text-sm font-semibold whitespace-nowrap"
              >
                <span>القصة التالية</span>
                <ChevronLeft className="size-4" />
              </Button>
            )}

            <Button asChild variant="ghost" className="h-11 gap-1.5 rounded-2xl px-4 text-sm font-semibold">
              <Link to="/review?mode=today">
                <Sparkles className="size-4 text-primary" />
                <span>راجع ما درسته اليوم</span>
              </Link>
            </Button>
          </div>
        </>
      )}

      {/* Word Lookup Dialog + 1-Tap Save to Personal Notebook */}
      {selectedWord && (
        <div
          role="dialog"
          aria-label={`معنى ونطق كلمة ${selectedWord.word}`}
          className="fixed inset-x-0 bottom-20 z-50 mx-auto max-w-lg px-4 pb-[env(safe-area-inset-bottom)] sm:bottom-4"
        >
          <div className="surface rounded-2xl border border-primary/35 bg-card/95 p-4 shadow-2xl backdrop-blur-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 dir="auto" className="truncate font-display text-lg font-bold text-foreground">
                    {selectedWord.word}
                  </h2>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const k = `ill-popup-${selectedWord.word}`;
                      if (speech.isPlaying && speech.activeKey === k) {
                        stopAllSpeech();
                      } else {
                        playAudio(selectedWord.word, { lang: prefs.active, key: k });
                      }
                    }}
                    className="h-7 gap-1 rounded-lg px-2 text-[11px]"
                  >
                    {speech.isPlaying && speech.activeKey === `ill-popup-${selectedWord.word}` ? (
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

                  {wordLookup.data && (
                    <Button
                      type="button"
                      variant={
                        notebookWordsSet.has(selectedWord.word.trim().toLowerCase())
                          ? "default"
                          : "outline"
                      }
                      size="sm"
                      onClick={() => {
                        const res = saveWordToNotebook({
                          word: selectedWord.word,
                          meaningAr: wordLookup.data?.meaning ?? "—",
                          pron: wordLookup.data?.pron,
                          exampleEn: selectedWord.context,
                          lang: prefs.active,
                          sourceLabel: story ? `قصة: ${story.arabicTitle}` : "القصة المصورة",
                          sourceUrl: story ? `/illustrated-stories/${story.id}` : undefined,
                        });
                        toast.success(
                          res.added
                            ? `تم حفظ "${selectedWord.word}" في دفتري`
                            : `"${selectedWord.word}" محفوظة مسبقاً في دفتري`,
                        );
                      }}
                      className="h-7 gap-1 rounded-lg px-2 text-[11px]"
                    >
                      <BookmarkCheck className="size-3.5" />
                      <span>
                        {notebookWordsSet.has(selectedWord.word.trim().toLowerCase())
                          ? "في دفتري"
                          : "حفظ في دفتري"}
                      </span>
                    </Button>
                  )}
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
                {wordLookup.data && story && (
                  <MarkDifficultButton
                    size="sm"
                    item={{
                      kind: "word",
                      target: selectedWord.word,
                      meaningAr: wordLookup.data.meaning,
                      pron: wordLookup.data.pron,
                      lang: prefs.active,
                      sourceType: "story",
                      sourceLabelAr: `قصة مصوّرة: ${story.arabicTitle}`,
                      sourceUrl: `/illustrated-stories/${story.id}`,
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
        sampleText={story?.scenes[0]?.text ?? story?.title}
      />
    </main>
  );
}
