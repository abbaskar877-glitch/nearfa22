import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Headphones,
  HelpCircle,
  Keyboard,
  Lightbulb,
  LoaderCircle,
  MessageSquareQuote,
  Mic,
  Play,
  RotateCcw,
  Snail,
  Sparkles,
  Square,
  Star,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import {
  DictationDiffPreview,
  OxfordSpeakingStudio,
} from "../components/OxfordSpeakingStudio";
import { Button } from "../components/ui/button";
import { emitNiEvent } from "../lib/niCompanion";
import {
  oxfordGroupReviewQuery,
  oxfordUnitDetailQuery,
  useOxfordProgress,
  type OxfordDistractorWord,
  type OxfordWord,
} from "../lib/oxfordData";
import {
  getLangInfo,
  getLocalizedLangName,
  playAudio,
  stopAllSpeech,
  usePrefs,
} from "../lib/prefs";
import { sfx } from "../lib/questions";
import { localizeClientPhonetic } from "../lib/latinPhoneticRules";
import { recordTodayStudiedBatch } from "../lib/reviewStore";
import { cn } from "../lib/utils";

type LessonPhase = "learn" | "play" | "done";

type QuizQuestionKind =
  | "meaning-ar"
  | "word-from-clue"
  | "fill-blank"
  | "listening"
  | "listening-sentence"
  | "speaking"
  | "spelling";

interface QuizQuestion {
  id: string;
  round: 1 | 2 | 3 | 4 | 5;
  roundLabel: string;
  kind: QuizQuestionKind;
  word: OxfordWord;
  promptAr: string;
  contextEn?: string;
  contextHintAr?: string;
  speakText?: string;
  options?: string[];
  correctAnswer: string;
}

interface MicroCheck {
  mode: "meaning" | "blank";
  promptAr: string;
  sentenceEn?: string;
  options: string[];
  correctAnswer: string;
  isEnglishOptions: boolean;
}

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isAsciiLatinWord(text: string): boolean {
  return /^[A-Za-z0-9'-]+(?:\s+[A-Za-z0-9'-]+)*$/.test(text.trim());
}

function buildWordMatchRegex(target: string, global = true): RegExp {
  const clean = target.trim();
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const flags = global ? "gi" : "i";
  if (isAsciiLatinWord(clean)) {
    return new RegExp(`(\\b${escaped}(?:s|es|ed|ing)?\\b)`, flags);
  }
  return new RegExp(`(${escaped})`, flags);
}

function maskWordInSentence(sentence: string, target: string): string {
  const cleanTarget = target.trim();
  if (!cleanTarget) return sentence;
  const regex = buildWordMatchRegex(cleanTarget, true);
  if (regex.test(sentence)) {
    return sentence.replace(buildWordMatchRegex(cleanTarget, true), "______");
  }
  return `${sentence} (______)`;
}

function renderHighlightedSentence(sentence: string, target: string) {
  const cleanTarget = target.trim();
  if (!cleanTarget) return sentence;
  const splitRegex = buildWordMatchRegex(cleanTarget, true);
  const testRegex = buildWordMatchRegex(cleanTarget, false);
  const parts = sentence.split(splitRegex);
  return parts.map((part, i) => {
    if (part && testRegex.test(part)) {
      return (
        <mark
          key={i}
          className="rounded bg-primary/20 px-1 py-0.5 font-bold text-primary"
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function buildMicroCheck(
  words: OxfordWord[],
  idx: number,
  distractors: OxfordDistractorWord[],
  unitId: string,
): MicroCheck {
  const w = words[idx];
  const pool = [
    ...words.map((x) => ({ target: x.target, meaningAr: x.meaningAr })),
    ...distractors.map((d) => ({ target: d.target, meaningAr: d.meaningAr })),
  ];

  const useSentenceMode = Boolean(w.exampleEn) && idx % 2 === 1;
  if (useSentenceMode) {
    const others = deterministicShuffle(
      pool.filter((p) => p.target.toLowerCase() !== w.target.toLowerCase()),
      `${unitId}-mc-${idx}`,
    )
      .map((p) => p.target)
      .filter((v, i, self) => self.indexOf(v) === i)
      .slice(0, 2);

    return {
      mode: "blank",
      promptAr: "تأكّد من فهمك — اختر الكلمة التي تُكمل الجملة:",
      sentenceEn: maskWordInSentence(w.exampleEn, w.target),
      options: deterministicShuffle([...others, w.target], `${unitId}-mc-opt-${idx}`),
      correctAnswer: w.target,
      isEnglishOptions: true,
    };
  }

  const others = deterministicShuffle(
    pool.filter((p) => p.meaningAr !== w.meaningAr),
    `${unitId}-mc-${idx}`,
  )
    .map((p) => p.meaningAr)
    .filter((v, i, self) => self.indexOf(v) === i)
    .slice(0, 2);

  return {
    mode: "meaning",
    promptAr: `تأكّد من فهمك — ما معنى «${w.target}»؟`,
    options: deterministicShuffle([...others, w.meaningAr], `${unitId}-mc-opt-${idx}`),
    correctAnswer: w.meaningAr,
    isEnglishOptions: false,
  };
}

function buildRigorousQuestions(
  words: OxfordWord[],
  distractors: OxfordDistractorWord[],
  unitId: string,
  targetLangName: string,
  isReview = false,
): QuizQuestion[] {
  const allPool = [
    ...words.map((w) => ({ target: w.target, meaningAr: w.meaningAr })),
    ...distractors.map((d) => ({ target: d.target, meaningAr: d.meaningAr })),
  ];

  const pickMeaningOptions = (word: OxfordWord, seed: string) => {
    const others = deterministicShuffle(
      allPool.filter((p) => p.meaningAr !== word.meaningAr),
      seed,
    )
      .map((p) => p.meaningAr)
      .filter((v, idx, self) => self.indexOf(v) === idx)
      .slice(0, 3);
    return deterministicShuffle([...others, word.meaningAr], `${seed}-opt`);
  };

  const pickTargetOptions = (word: OxfordWord, seed: string) => {
    const others = deterministicShuffle(
      allPool.filter((p) => p.target.toLowerCase() !== word.target.toLowerCase()),
      seed,
    )
      .map((p) => p.target)
      .filter((v, idx, self) => self.indexOf(v) === idx)
      .slice(0, 3);
    return deterministicShuffle([...others, word.target], `${seed}-opt`);
  };

  // Round 1: Meaning & Translation Discrimination
  const round1: QuizQuestion[] = words.map((w, idx) => {
    if (idx % 2 === 0) {
      return {
        id: `${unitId}-r1-${w.id}`,
        round: 1,
        roundLabel: "الجولة 1 · المعنى والمطابقة",
        kind: "meaning-ar",
        word: w,
        promptAr: `ما معنى كلمة «${w.target}» (${w.posAr})؟`,
        options: pickMeaningOptions(w, `${unitId}-r1-${idx}`),
        correctAnswer: w.meaningAr,
      };
    }
    return {
      id: `${unitId}-r1-${w.id}`,
      round: 1,
      roundLabel: "الجولة 1 · المعنى والمطابقة",
      kind: "word-from-clue",
      word: w,
      promptAr: `اختر الكلمة (${targetLangName}) التي تعني «${w.meaningAr}»:`,
      options: pickTargetOptions(w, `${unitId}-r1-${idx}`),
      correctAnswer: w.target,
    };
  });

  // Round 2: Contextual Fill-in-the-Blank
  const round2Words = isReview ? words.slice(0, Math.min(4, words.length)) : words;
  const round2: QuizQuestion[] = round2Words.map((w, idx) => {
    const chosenSentence =
      idx % 2 === 1 && w.example2En ? w.example2En : w.exampleEn;
    const chosenSentenceAr =
      idx % 2 === 1 && w.example2En ? w.example2Ar || w.exampleAr : w.exampleAr;

    if (chosenSentence) {
      return {
        id: `${unitId}-r2-${w.id}`,
        round: 2,
        roundLabel: "الجولة 2 · الاستخدام في الجملة",
        kind: "fill-blank",
        word: w,
        promptAr: "اختر الكلمة التي تُكمل الجملة التالية:",
        contextEn: maskWordInSentence(chosenSentence, w.target),
        contextHintAr: chosenSentenceAr,
        options: pickTargetOptions(w, `${unitId}-r2-${idx}`),
        correctAnswer: w.target,
      };
    }
    return {
      id: `${unitId}-r2-${w.id}`,
      round: 2,
      roundLabel: "الجولة 2 · الاستخدام في الجملة",
      kind: idx % 2 === 0 ? "word-from-clue" : "meaning-ar",
      word: w,
      promptAr:
        idx % 2 === 0
          ? `اختر الكلمة (${targetLangName}) الموافقة لـ «${w.meaningAr}»:`
          : `ما المعنى الصحيح لكلمة «${w.target}»؟`,
      options:
        idx % 2 === 0
          ? pickTargetOptions(w, `${unitId}-r2-${idx}`)
          : pickMeaningOptions(w, `${unitId}-r2-${idx}`),
      correctAnswer: idx % 2 === 0 ? w.target : w.meaningAr,
    };
  });

  // Round 3: Full Listening (blind word + full sentence comprehension)
  const round3Words = isReview ? words.slice(0, Math.min(4, words.length)) : words;
  const round3: QuizQuestion[] = round3Words.map((w, idx) => {
    const useSentenceListen = Boolean(w.exampleEn) && idx % 2 === 1;
    if (useSentenceListen) {
      return {
        id: `${unitId}-r3-${w.id}`,
        round: 3,
        roundLabel: "الجولة 3 · الاستماع الكامل",
        kind: "listening-sentence",
        word: w,
        promptAr: "استمع للجملة كاملة ثم اختر الكلمة المستهدفة التي سمعتها:",
        speakText: w.exampleEn,
        contextHintAr: w.exampleAr || undefined,
        options: pickTargetOptions(w, `${unitId}-r3-sent-${idx}`),
        correctAnswer: w.target,
      };
    }
    return {
      id: `${unitId}-r3-${w.id}`,
      round: 3,
      roundLabel: "الجولة 3 · الاستماع الكامل",
      kind: "listening",
      word: w,
      promptAr: "استمع للكلمة ثم اختر معناها بالعربية:",
      options: pickMeaningOptions(w, `${unitId}-r3-${idx}`),
      correctAnswer: w.meaningAr,
    };
  });

  // Round 4: Active Speaking & Pronunciation
  const round4Source = isReview
    ? words.slice(0, Math.min(2, words.length))
    : words.slice(0, Math.min(3, words.length));
  const round4: QuizQuestion[] = round4Source.map((w, idx) => {
    const speakSentence = idx === round4Source.length - 1 && Boolean(w.exampleEn) && w.exampleEn.split(" ").length <= 8;
    const textToSay = speakSentence ? w.exampleEn : w.target;
    return {
      id: `${unitId}-r4-${w.id}`,
      round: 4,
      roundLabel: "الجولة 4 · التحدث والنطق",
      kind: "speaking",
      word: w,
      promptAr: speakSentence
        ? "اقرأ الجملة التالية بصوت واضح لتقييم نطقك:"
        : `انطق كلمة «${w.meaningAr}» (${w.posAr}) بصوت واضح:`,
      contextEn: speakSentence ? w.exampleEn : w.target,
      contextHintAr: speakSentence ? w.exampleAr : w.pronAr || undefined,
      speakText: textToSay,
      correctAnswer: textToSay,
    };
  });

  // Round 5: Full Audio Dictation / Spelling (ALL Latin-script words in the stage!)
  const round5Words = isReview ? words.slice(Math.max(0, words.length - 4)) : words;
  const round5: QuizQuestion[] = round5Words.map((w, idx) => {
    const isLatinTarget = /^[A-Za-zÀ-ÿ'\-\s]+$/.test(w.target.trim());
    if (isLatinTarget) {
      return {
        id: `${unitId}-r5-${w.id}`,
        round: 5,
        roundLabel: "الجولة 5 · الإملاء الصوتي",
        kind: "spelling",
        word: w,
        promptAr: w.exampleEn
          ? `استمع واكتب الكلمة التي تعني «${w.meaningAr}» (${w.posAr}):`
          : `استمع جيداً واكتب إملاء الكلمة (${targetLangName}) التي تعني «${w.meaningAr}»:`,
        contextEn: w.exampleEn ? maskWordInSentence(w.exampleEn, w.target) : undefined,
        contextHintAr: w.exampleAr || undefined,
        speakText: w.target,
        correctAnswer: w.target,
      };
    }
    return {
      id: `${unitId}-r5-${w.id}`,
      round: 5,
      roundLabel: "الجولة 5 · الاستماع والتمييز",
      kind: "listening",
      word: w,
      promptAr: "استمع للكلمة ثم اختر معناها بالعربية:",
      options: pickMeaningOptions(w, `${unitId}-r5-${idx}`),
      correctAnswer: w.meaningAr,
    };
  });

  return [...round1, ...round2, ...round3, ...round4, ...round5];
}

export function OxfordLessonPage() {
  const { levelId, unitId, groupIdx } = useParams<{
    levelId?: string;
    unitId?: string;
    groupIdx?: string;
  }>();
  const isReviewMode = Boolean(groupIdx);
  const resolvedLevelId = levelId || "ox-a1";
  const resolvedGroupIdx = Math.max(1, Number(groupIdx) || 1);

  const navigate = useNavigate();
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const langInfo = getLangInfo(lang);
  const localizedLangName = getLocalizedLangName(lang, prefs.uiLang);
  const isRtlTarget = lang === "fa" || lang === "ur" || lang === "ps" || lang === "ar";
  const { recordUnitCompletion, recordReviewCompletion } = useOxfordProgress(lang);

  const unitQuery = useQuery({
    ...oxfordUnitDetailQuery(unitId || "ox-a1-u1", lang, prefs.uiLang),
    enabled: !isReviewMode,
  });
  const reviewQuery = useQuery({
    ...oxfordGroupReviewQuery(resolvedLevelId, resolvedGroupIdx, lang, prefs.uiLang),
    enabled: isReviewMode,
  });

  const detail = unitQuery.data;
  const reviewDetail = reviewQuery.data;

  // Phase 1 ("learn"): Step-by-step simple explanation + 2-second understanding check
  const [phase, setPhase] = useState<LessonPhase>(isReviewMode ? "play" : "learn");
  const [activeWordIdx, setActiveWordIdx] = useState<number>(0);
  const [understoodIndices, setUnderstoodIndices] = useState<Set<number>>(() => new Set());
  const [spokenIndices, setSpokenIndices] = useState<Set<number>>(() => new Set());
  const [microSelection, setMicroSelection] = useState<string | null>(null);
  const [microStatus, setMicroStatus] = useState<"idle" | "wrong" | "correct">("idle");
  const [autoAudio, setAutoAudio] = useState<boolean>(() => {
    try {
      return localStorage.getItem("nearfa-ox-auto-audio") !== "0";
    } catch {
      return true;
    }
  });
  const [playlistActive, setPlaylistActive] = useState<boolean>(false);
  const playlistCancelRef = useRef<boolean>(false);

  // Phase 2 ("play"): 5-Round Mastery Quiz
  const [queue, setQueue] = useState<number[]>([]);
  const [queuePos, setQueuePos] = useState<number>(0);
  const [firstTrySeen, setFirstTrySeen] = useState<Set<string>>(() => new Set());
  const [firstTryCorrect, setFirstTryCorrect] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState<string>("");
  const [isCorrectAnswer, setIsCorrectAnswer] = useState<boolean | null>(null);
  const [showContextHint, setShowContextHint] = useState<boolean>(false);
  const [spellingHintLevel, setSpellingHintLevel] = useState<0 | 1 | 2>(0);
  const [showLetterTiles, setShowLetterTiles] = useState<boolean>(false);
  const [missedWordsSet, setMissedWordsSet] = useState<Set<string>>(() => new Set());

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    playlistCancelRef.current = true;
    setPlaylistActive(false);
    stopAllSpeech();
    setPhase(isReviewMode ? "play" : "learn");
    setActiveWordIdx(0);
    setUnderstoodIndices(new Set());
    setSpokenIndices(new Set());
    setMicroSelection(null);
    setMicroStatus("idle");
    setQueue([]);
    setQueuePos(0);
    setFirstTrySeen(new Set());
    setFirstTryCorrect(0);
    setSelectedOption(null);
    setTypedAnswer("");
    setIsCorrectAnswer(null);
    setShowContextHint(false);
    setSpellingHintLevel(0);
    setShowLetterTiles(false);
    setMissedWordsSet(new Set());
  }, [unitId, groupIdx, resolvedLevelId, isReviewMode, lang]);

  const reviewSampleWords = useMemo(() => {
    if (!reviewDetail) return [];
    const all = reviewDetail.words;
    if (all.length <= 8) return all;
    const picks = [0, 2, 5, 7, 10, 12, 15, 17]
      .filter((idx) => idx < all.length)
      .map((idx) => all[idx]);
    return picks.length > 0 ? picks : all.slice(0, 8);
  }, [reviewDetail]);

  const words = isReviewMode ? reviewSampleWords : (detail?.unit.words ?? []);

  const baseQuestions = useMemo(() => {
    if (isReviewMode) {
      if (!reviewDetail || reviewSampleWords.length === 0) return [];
      const selectedIds = new Set(reviewSampleWords.map((w) => w.id));
      const distractors: OxfordDistractorWord[] = reviewDetail.words
        .filter((w) => !selectedIds.has(w.id))
        .map((w) => ({
          id: w.id,
          target: w.target,
          meaningAr: w.meaningAr,
          posAr: w.posAr,
        }));
      return buildRigorousQuestions(
        reviewSampleWords,
        distractors,
        reviewDetail.reviewId,
        localizedLangName,
        true,
      );
    }
    if (!detail) return [];
    return buildRigorousQuestions(
      detail.unit.words,
      detail.distractors,
      detail.unit.unitId,
      localizedLangName,
      false,
    );
  }, [isReviewMode, reviewDetail, reviewSampleWords, detail, localizedLangName]);

  useEffect(() => {
    if (isReviewMode && baseQuestions.length > 0 && queue.length === 0 && phase === "play") {
      setQueue(baseQuestions.map((_, idx) => idx));
      setQueuePos(0);
    }
  }, [isReviewMode, baseQuestions, queue.length, phase]);

  const activeWord = words[activeWordIdx];
  const microCheck = useMemo(() => {
    if (isReviewMode || !detail || !activeWord) return null;
    return buildMicroCheck(detail.unit.words, activeWordIdx, detail.distractors, detail.unit.unitId);
  }, [isReviewMode, detail, activeWord, activeWordIdx]);

  const activeQuestionIdx = queue[queuePos] ?? 0;
  const activeQuestion = baseQuestions[activeQuestionIdx];

  // Auto-pronounce active word in Learn phase when autoAudio is enabled
  useEffect(() => {
    if (phase === "learn" && autoAudio && activeWord && !playlistActive) {
      const t = setTimeout(() => {
        playAudio(activeWord.target, { lang, key: `ox-auto-learn-${activeWord.id}` });
      }, 260);
      return () => clearTimeout(t);
    }
  }, [phase, autoAudio, activeWord, playlistActive, lang]);

  // Auto-play listening, listening-sentence & audio dictation questions
  useEffect(() => {
    if (phase === "play" && isCorrectAnswer === null && activeQuestion) {
      if (activeQuestion.kind === "listening" || activeQuestion.kind === "spelling") {
        const timer = setTimeout(() => {
          playAudio(activeQuestion.word.target, {
            lang,
            key: `ox-listen-${activeQuestion.id}`,
          });
        }, 220);
        if (activeQuestion.kind === "spelling") {
          setTimeout(() => inputRef.current?.focus(), 260);
        }
        return () => clearTimeout(timer);
      }
      if (activeQuestion.kind === "listening-sentence" && activeQuestion.speakText) {
        const timer = setTimeout(() => {
          playAudio(activeQuestion.speakText!, {
            lang,
            rate: 0.9,
            key: `ox-lsent-${activeQuestion.id}`,
          });
        }, 220);
        return () => clearTimeout(timer);
      }
    }
  }, [phase, queuePos, activeQuestion, isCorrectAnswer, lang]);

  const toggleAutoAudio = () => {
    setAutoAudio((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("nearfa-ox-auto-audio", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const stopStagePlaylist = () => {
    playlistCancelRef.current = true;
    setPlaylistActive(false);
    stopAllSpeech();
  };

  const startStagePlaylist = () => {
    if (playlistActive) {
      stopStagePlaylist();
      return;
    }
    if (!words.length) return;
    playlistCancelRef.current = false;
    setPlaylistActive(true);
    let idx = 0;

    const playNext = () => {
      if (playlistCancelRef.current || idx >= words.length) {
        setPlaylistActive(false);
        return;
      }
      const w = words[idx];
      setActiveWordIdx(idx);
      setMicroSelection(null);
      setMicroStatus(understoodIndices.has(idx) ? "correct" : "idle");
      idx++;
      playAudio(w.target, {
        lang,
        key: `ox-pl-${w.id}`,
        onEnd: () => {
          if (playlistCancelRef.current) return;
          if (w.exampleEn) {
            setTimeout(() => {
              if (playlistCancelRef.current) return;
              playAudio(w.exampleEn, {
                lang,
                rate: 0.9,
                key: `ox-pl-ex-${w.id}`,
                onEnd: () => setTimeout(playNext, 500),
                onError: () => setTimeout(playNext, 450),
              });
            }, 350);
          } else {
            setTimeout(playNext, 650);
          }
        },
        onError: () => setTimeout(playNext, 450),
      });
    };

    playNext();
  };

  const goToWord = (idx: number) => {
    stopStagePlaylist();
    setActiveWordIdx(idx);
    setMicroSelection(null);
    setMicroStatus(understoodIndices.has(idx) ? "correct" : "idle");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleMicroAnswer = (opt: string) => {
    if (!microCheck || !activeWord) return;
    setMicroSelection(opt);
    const ok = opt.trim().toLowerCase() === microCheck.correctAnswer.trim().toLowerCase();
    if (ok) {
      setMicroStatus("correct");
      setUnderstoodIndices((prev) => new Set(prev).add(activeWordIdx));
      sfx.correct(prefs.sound, prefs.haptics);
      playAudio(activeWord.target, { lang, key: `ox-mc-${activeWord.id}` });
    } else {
      setMicroStatus("wrong");
      sfx.wrong(prefs.sound, prefs.haptics);
    }
  };

  const startQuiz = () => {
    stopStagePlaylist();
    const initialQueue = baseQuestions.map((_, idx) => idx);
    setQueue(initialQueue);
    setQueuePos(0);
    setFirstTrySeen(new Set());
    setFirstTryCorrect(0);
    setSelectedOption(null);
    setTypedAnswer("");
    setIsCorrectAnswer(null);
    setShowContextHint(false);
    setSpellingHintLevel(0);
    setShowLetterTiles(false);
    setMissedWordsSet(new Set());
    setPhase("play");
    window.scrollTo({ top: 0 });
  };

  const restartFullLesson = () => {
    stopAllSpeech();
    setPhase("learn");
    setActiveWordIdx(0);
    setUnderstoodIndices(new Set());
    setMicroSelection(null);
    setMicroStatus("idle");
    window.scrollTo({ top: 0 });
  };

  const evaluateAnswer = (userAnswer: string) => {
    if (!activeQuestion || isCorrectAnswer !== null) return;
    const cleanUser = userAnswer.trim().toLowerCase();
    const cleanTarget = activeQuestion.correctAnswer.trim().toLowerCase();
    const ok = cleanUser === cleanTarget;

    setSelectedOption(userAnswer);
    setIsCorrectAnswer(ok);

    const alreadySeen = firstTrySeen.has(activeQuestion.id);
    if (!alreadySeen) {
      setFirstTrySeen((prev) => new Set(prev).add(activeQuestion.id));
      if (ok) {
        setFirstTryCorrect((c) => c + 1);
      } else {
        setMissedWordsSet((prev) => new Set(prev).add(activeQuestion.word.id));
      }
    }

    if (ok) {
      sfx.correct(prefs.sound, prefs.haptics);
      emitNiEvent("correct", activeQuestion.word.target);
      playAudio(activeQuestion.word.target, { lang, key: `ox-ans-${activeQuestion.id}` });
    } else {
      sfx.wrong(prefs.sound, prefs.haptics);
      emitNiEvent("wrong", activeQuestion.word.target);
      setQueue((prev) => [...prev, activeQuestionIdx]);
    }
  };

  const activeLevelMeta = isReviewMode ? reviewDetail?.level : detail?.level;
  const activeUnitNumber = isReviewMode ? resolvedGroupIdx : (detail?.unit.unitNumber ?? 1);
  const activeNextUnitId = isReviewMode ? reviewDetail?.nextUnitId : detail?.nextUnitId;

  const handleNextQuestion = () => {
    setSelectedOption(null);
    setTypedAnswer("");
    setIsCorrectAnswer(null);
    setShowContextHint(false);
    setSpellingHintLevel(0);
    setShowLetterTiles(false);

    if (queuePos + 1 < queue.length) {
      setQueuePos((p) => p + 1);
    } else if (isReviewMode && reviewDetail) {
      const totalBase = baseQuestions.length || 16;
      const accuracy = Math.min(100, Math.round((firstTryCorrect / totalBase) * 100));
      const stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
      const xpEarned = 55 + Math.round(accuracy * 0.45);

      recordReviewCompletion(
        {
          reviewId: reviewDetail.reviewId,
          levelId: reviewDetail.level.levelId,
          accuracy,
          stars,
        },
        xpEarned,
      );
      recordTodayStudiedBatch(
        words.map((w) => ({
          kind: "word" as const,
          target: w.target,
          meaningAr: w.meaningAr,
          pron: w.pronAr,
          lang,
          sourceType: "path" as const,
          sourceLabelAr: `أوكسفورد (${activeLevelMeta?.code ?? ""} · مراجعة ${activeUnitNumber})`,
          sourceUrl: `/oxford/review/${reviewDetail.level.levelId}/${resolvedGroupIdx}`,
        })),
        lang,
      );
      sfx.finish(prefs.sound);
      emitNiEvent("stage_complete", `مراجعة أوكسفورد`);
      setPhase("done");
      window.scrollTo({ top: 0 });
    } else if (detail) {
      const totalBase = baseQuestions.length || 15;
      const accuracy = Math.min(100, Math.round((firstTryCorrect / totalBase) * 100));
      const stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
      const xpEarned = 40 + Math.round(accuracy * 0.4);

      recordUnitCompletion(
        {
          unitId: detail.unit.unitId,
          levelId: detail.level.levelId,
          score: firstTryCorrect,
          total: totalBase,
          accuracy,
          stars,
        },
        xpEarned,
      );
      const sourceLabelAr = `أوكسفورد (${detail.level.code} · المرحلة ${activeUnitNumber})`;
      const sourceUrl = `/oxford/lesson/${detail.level.levelId}/${detail.unit.unitId}`;
      recordTodayStudiedBatch(
        [
          ...detail.unit.words.map((w) => ({
            kind: "word" as const,
            target: w.target,
            meaningAr: w.meaningAr,
            pron: w.pronAr,
            lang,
            sourceType: "path" as const,
            sourceLabelAr,
            sourceUrl,
          })),
          ...detail.unit.words
            .filter((w) => w.exampleEn && w.exampleAr)
            .slice(0, 5)
            .map((w) => ({
              kind: "sentence" as const,
              target: w.exampleEn,
              meaningAr: w.exampleAr,
              pron:
                w.examplePron?.trim() ||
                localizeClientPhonetic("", w.exampleEn, lang, { uiLang: prefs.uiLang }),
              lang,
              sourceType: "path" as const,
              sourceLabelAr,
              sourceUrl,
            })),
        ],
        lang,
      );
      sfx.finish(prefs.sound);
      emitNiEvent("stage_complete", `وحدة أوكسفورد ${activeUnitNumber}`);
      setPhase("done");
      window.scrollTo({ top: 0 });
    }
  };

  const isLoading = isReviewMode ? reviewQuery.isLoading : unitQuery.isLoading;
  const isError = isReviewMode ? reviewQuery.isError : unitQuery.isError;

  if (isLoading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <LoaderCircle className="size-6 animate-spin text-primary" />
        <p className="mt-3 text-xs text-muted-foreground">
          {isReviewMode ? "نجهّز المراجعة الشاملة…" : `نجهّز درس ${localizedLangName}…`}
        </p>
      </main>
    );
  }

  if (isError || !activeLevelMeta || words.length === 0) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="text-lg font-bold">
          {isReviewMode ? "تعذّر فتح المراجعة" : "تعذّر فتح المرحلة"}
        </h1>
        <Button asChild className="mt-5 rounded-2xl">
          <Link to="/oxford-path">رجوع لمسار أوكسفورد</Link>
        </Button>
      </main>
    );
  }

  const totalBaseQuestions = baseQuestions.length;
  const completedBaseCount = firstTrySeen.size;
  const quizProgressPct = Math.round(
    ((queuePos + (isCorrectAnswer !== null ? 1 : 0)) / Math.max(1, queue.length)) * 100,
  );

  // PHASE 1: SIMPLE GUIDED TEACHING (5 WORDS STEP-BY-STEP + MICRO-CHECK)
  if (phase === "learn" && detail && activeWord && microCheck) {
    const isLastWord = activeWordIdx === words.length - 1;
    const isCurrentUnderstood = understoodIndices.has(activeWordIdx);
    const learnPct = Math.round(((activeWordIdx + 1) / words.length) * 100);

    return (
      <main className="tablet-narrow-read glow mx-auto flex min-h-screen max-w-md flex-col px-5 pb-10 pt-5">
        <header className="flex items-center gap-3">
          <Link
            to="/oxford-path"
            onClick={() => stopAllSpeech()}
            aria-label="رجوع"
            className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"
          >
            <X className="size-5" />
          </Link>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${learnPct}%` }}
            />
          </div>
          <button
            type="button"
            onClick={startQuiz}
            className="shrink-0 rounded-xl bg-secondary px-3 py-2 text-[11px] font-bold text-secondary-foreground transition active:scale-95"
          >
            تخطّ للاختبار
          </button>
        </header>

        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            مسار أوكسفورد ·{" "}
            <strong dir="ltr" className="font-display text-foreground">
              {activeLevelMeta.code}
            </strong>{" "}
            · المرحلة {activeUnitNumber}
          </span>
          <span className="font-display font-semibold tabular-nums">
            الكلمة {activeWordIdx + 1} / {words.length}
          </span>
        </div>

        {/* Audio-Everywhere Stage Controls: Playlist + Auto-Pronounce */}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={startStagePlaylist}
            className={cn(
              "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border text-[11.5px] font-extrabold transition active:scale-95",
              playlistActive
                ? "border-red-500/50 bg-red-500/12 text-red-700 dark:text-red-300"
                : "border-primary/35 bg-primary/10 text-primary",
            )}
          >
            {playlistActive ? (
              <>
                <Square className="size-3.5 fill-current" />
                <span>إيقاف تشغيل المرحلة</span>
              </>
            ) : (
              <>
                <Play className="size-3.5 fill-current" />
                <span>استمع لكل كلمات وأمثلة المرحلة</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleAutoAudio}
            className={cn(
              "flex h-9 shrink-0 items-center gap-1 rounded-xl border px-3 text-[11px] font-bold transition active:scale-95",
              autoAudio
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-border bg-card/60 text-muted-foreground",
            )}
          >
            {autoAudio ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
            <span>تلقائي</span>
          </button>
        </div>

        {/* 5-Word Step Selector Strip */}
        <nav aria-label="كلمات المرحلة" className="mt-2.5 grid grid-cols-5 gap-1.5">
          {words.map((w, idx) => {
            const active = idx === activeWordIdx;
            const done = understoodIndices.has(idx);
            const spoke = spokenIndices.has(idx);
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => goToWord(idx)}
                className={cn(
                  "flex min-h-[46px] flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 text-center transition active:scale-95",
                  active
                    ? "border-primary bg-primary/12 text-primary"
                    : done
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-border bg-card/60 text-muted-foreground hover:border-border/80",
                )}
              >
                <span className="flex items-center gap-0.5 text-[10px] font-bold tabular-nums">
                  {done && <Check className="size-3 text-emerald-600 dark:text-emerald-400" />}
                  {spoke && <Mic className="size-2.5 text-primary" />}
                  <span>{idx + 1}</span>
                </span>
                <span
                  dir={isRtlTarget ? "rtl" : "ltr"}
                  className="w-full truncate font-display text-[11px] font-bold"
                >
                  {w.target}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Word Guided Teaching Card */}
        {(() => {
          const isRtlPhon = (p: string) => /[\u0600-\u06FF]/.test(p);
          const getWrittenPron = (serverPron: string | undefined, targetText: string) => {
            const cleanServer = (serverPron || "").trim();
            if (cleanServer) return cleanServer;
            return localizeClientPhonetic("", targetText, lang, { uiLang: prefs.uiLang });
          };
          const wordPron = getWrittenPron(activeWord.pronAr, activeWord.target);
          const ex1Pron = activeWord.exampleEn
            ? getWrittenPron(activeWord.examplePron, activeWord.exampleEn)
            : "";
          const ex2Pron = activeWord.example2En
            ? getWrittenPron(activeWord.example2Pron, activeWord.example2En)
            : "";
          return (
        <article className="surface mt-4 space-y-4 rounded-3xl p-5">
          {/* Header: Target Word + Audio + Save Difficult */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div
                className="flex flex-wrap items-baseline gap-2"
                dir={isRtlTarget ? "rtl" : "ltr"}
              >
                <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
                  {activeWord.target}
                </h1>
                {activeWord.ipa && (
                  <span className="font-mono text-xs text-muted-foreground">
                    {activeWord.ipa}
                  </span>
                )}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                <span>{activeWord.posAr}</span>
                {wordPron && (
                  <>
                    <span>·</span>
                    <span>النطق:</span>
                    <span
                      dir={isRtlPhon(wordPron) ? "rtl" : "ltr"}
                      data-no-ui-translate="true"
                      className="font-medium text-foreground/85"
                    >
                      {wordPron}
                    </span>
                  </>
                )}
              </p>
            </div>
            <MarkDifficultButton
              size="sm"
              item={{
                kind: "word",
                target: activeWord.target,
                meaningAr: activeWord.meaningAr,
                pron: wordPron,
                lang,
                sourceType: "path",
                sourceLabelAr: `أوكسفورد (${activeLevelMeta.code} · المرحلة ${activeUnitNumber})`,
                sourceUrl: `/oxford/lesson/${activeLevelMeta.levelId}/${detail!.unit.unitId}`,
              }}
            />
          </div>

          {/* Meaning + Quick Audio Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border/70 py-3">
            <p className="text-xl font-bold text-primary">{activeWord.meaningAr}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  playAudio(activeWord.target, { lang, key: `ox-teach-${activeWord.id}` })
                }
                className="flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground transition active:scale-95"
              >
                <Volume2 className="size-4" />
                <span>نطق</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  playAudio(activeWord.target, {
                    lang,
                    rate: 0.78,
                    key: `ox-teach-slow-${activeWord.id}`,
                  })
                }
                aria-label="نطق بطيء"
                className="flex h-10 items-center gap-1 rounded-xl bg-secondary px-3 text-xs font-semibold text-secondary-foreground transition active:scale-95"
              >
                <Snail className="size-3.5" />
                <span>بطيء</span>
              </button>
            </div>
          </div>

          {/* Simple Clear Arabic Explanation */}
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
              <Sparkles className="size-3.5" />
              <span>الفكرة ببساطة</span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground">
              {activeWord.explanationAr}
            </p>
          </div>

          {/* Practical Usage Tip (only when available) */}
          {activeWord.usageNoteAr && (
            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/8 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                <Lightbulb className="size-3.5" />
                <span>مفتاح الاستخدام والتذكّر</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-foreground/90">
                {activeWord.usageNoteAr}
              </p>
            </div>
          )}

          {/* Real Collocations (when curated) */}
          {activeWord.collocations.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-muted-foreground">
                تراكيب شائعة (اضغط للاستماع):
              </p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {activeWord.collocations.slice(0, 4).map((col, idx) => {
                  const colPron = getWrittenPron(col.pron, col.en);
                  return (
                    <button
                      key={`${col.en}-${idx}`}
                      type="button"
                      onClick={() => playAudio(col.en, { lang, rate: 0.88, key: `ox-col-${activeWord.id}-${idx}` })}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/70 px-3 py-2 text-start transition hover:border-primary/50 active:scale-[0.98]"
                    >
                      <div className="min-w-0 flex-1">
                        <p
                          dir={isRtlTarget ? "rtl" : "ltr"}
                          className="break-words font-display text-xs font-bold text-foreground"
                        >
                          {col.en}
                        </p>
                        {colPron && (
                          <p
                            dir={isRtlPhon(colPron) ? "rtl" : "ltr"}
                            data-no-ui-translate="true"
                            className="mt-0.5 break-words text-[11px] font-medium leading-snug text-primary/90"
                          >
                            {colPron}
                          </p>
                        )}
                        <p className="mt-0.5 break-words text-[11px] text-muted-foreground">{col.ar}</p>
                      </div>
                      <Volume2 className="size-3.5 shrink-0 text-primary" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Real Example Sentences */}
          {activeWord.exampleEn && (
            <div className="space-y-2.5 rounded-2xl border border-border bg-background/70 p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                  <MessageSquareQuote className="size-3.5 text-primary" />
                  <span>شاهدها في جملة حقيقية</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    playAudio(activeWord.exampleEn, { lang, rate: 0.88, key: `ox-ex1-${activeWord.id}` })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary"
                >
                  <Volume2 className="size-3.5" />
                  <span>اسمع الجملة</span>
                </button>
              </div>
              <p
                dir={isRtlTarget ? "rtl" : "ltr"}
                className="text-sm font-semibold leading-relaxed text-foreground"
              >
                {renderHighlightedSentence(activeWord.exampleEn, activeWord.target)}
              </p>
              {ex1Pron && (
                <p
                  dir={isRtlPhon(ex1Pron) ? "rtl" : "ltr"}
                  data-no-ui-translate="true"
                  className="text-xs font-medium leading-relaxed text-primary/90"
                >
                  {ex1Pron}
                </p>
              )}
              {activeWord.exampleAr && (
                <p className="text-xs text-muted-foreground">{activeWord.exampleAr}</p>
              )}

              {activeWord.example2En && (
                <div className="mt-2 border-t border-border/60 pt-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-semibold text-muted-foreground">
                      مثال إضافي:
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        playAudio(activeWord.example2En!, { lang, rate: 0.88, key: `ox-ex2-${activeWord.id}` })
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary"
                    >
                      <Volume2 className="size-3" />
                      <span>استمع</span>
                    </button>
                  </div>
                  <p
                    dir={isRtlTarget ? "rtl" : "ltr"}
                    className="mt-1 text-xs font-semibold leading-relaxed text-foreground"
                  >
                    {renderHighlightedSentence(activeWord.example2En, activeWord.target)}
                  </p>
                  {ex2Pron && (
                    <p
                      dir={isRtlPhon(ex2Pron) ? "rtl" : "ltr"}
                      data-no-ui-translate="true"
                      className="mt-0.5 text-[11.5px] font-medium leading-relaxed text-primary/90"
                    >
                      {ex2Pron}
                    </p>
                  )}
                  {activeWord.example2Ar && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {activeWord.example2Ar}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 2-Second Interactive Understanding Micro-Check */}
          <div className="rounded-2xl border border-border bg-card/80 p-4">
            <p className="text-xs font-bold text-foreground">{microCheck.promptAr}</p>
            {microCheck.sentenceEn && (
              <p
                dir={isRtlTarget ? "rtl" : "ltr"}
                className="mt-1.5 text-sm font-semibold text-foreground"
              >
                {microCheck.sentenceEn}
              </p>
            )}
            <div className="mt-2.5 grid grid-cols-1 gap-2">
              {microCheck.options.map((opt, idx) => {
                const isRight =
                  opt.trim().toLowerCase() === microCheck.correctAnswer.trim().toLowerCase();
                const pickedThis = microSelection === opt;
                const solved = isCurrentUnderstood || microStatus === "correct";

                let btnStyle =
                  "border-border bg-background text-foreground hover:border-primary/60";
                if (solved && isRight) {
                  btnStyle =
                    "border-emerald-500 bg-emerald-500/15 font-bold text-emerald-700 dark:text-emerald-300";
                } else if (pickedThis && microStatus === "wrong") {
                  btnStyle =
                    "border-red-500 bg-red-500/15 text-red-700 dark:text-red-300";
                }

                return (
                  <button
                    key={`${opt}-${idx}`}
                    type="button"
                    disabled={solved}
                    onClick={() => handleMicroAnswer(opt)}
                    dir={microCheck.isEnglishOptions ? (isRtlTarget ? "rtl" : "ltr") : "rtl"}
                    className={cn(
                      "flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-start text-xs font-semibold transition active:scale-[0.99]",
                      btnStyle,
                    )}
                  >
                    <span className={microCheck.isEnglishOptions ? "font-display" : undefined}>
                      {opt}
                    </span>
                    {solved && isRight && <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />}
                    {pickedThis && microStatus === "wrong" && (
                      <XCircle className="size-4 shrink-0 text-red-500" />
                    )}
                  </button>
                );
              })}
            </div>
            {microStatus === "wrong" && (
              <p className="mt-2 text-[11px] font-medium text-red-600 dark:text-red-400">
                ليست هذه — راجع «الفكرة ببساطة» بالأعلى ثم جرّب مرة ثانية.
              </p>
            )}
            {(microStatus === "correct" || isCurrentUnderstood) && (
              <p className="mt-2 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                أحسنت! الكلمة واضحة الآن.
              </p>
            )}
          </div>

          {/* Live Speaking & Pronunciation Studio right inside the word card */}
          <OxfordSpeakingStudio
            targetText={activeWord.target}
            lang={lang}
            audioKeyPrefix={`ox-learn-spk-${activeWord.id}`}
            compact
            labelAr="درّب لسانك على نطق الكلمة الآن"
            onSuccess={() => {
              setSpokenIndices((prev) => new Set(prev).add(activeWordIdx));
              sfx.correct(prefs.sound, prefs.haptics);
            }}
            onPassManual={() => {
              setSpokenIndices((prev) => new Set(prev).add(activeWordIdx));
              sfx.correct(prefs.sound, prefs.haptics);
            }}
          />
        </article>
          );
        })()}

        {/* Bottom Navigation Controls */}
        <div className="mt-5 flex items-center gap-2.5">
          {activeWordIdx > 0 && (
            <button
              type="button"
              onClick={() => goToWord(activeWordIdx - 1)}
              className="flex h-13 shrink-0 items-center justify-center gap-1 rounded-2xl border border-border bg-secondary px-4 text-xs font-bold text-secondary-foreground transition active:scale-95"
            >
              <ChevronRight className="size-4" />
              <span>السابقة</span>
            </button>
          )}

          {!isLastWord ? (
            <Button
              onClick={() => goToWord(activeWordIdx + 1)}
              className="h-13 flex-1 rounded-2xl text-sm font-bold"
            >
              <span>
                {isCurrentUnderstood
                  ? `فهمت — الكلمة التالية (${activeWordIdx + 2}/${words.length})`
                  : `الكلمة التالية (${activeWordIdx + 2}/${words.length})`}
              </span>
              <ChevronLeft className="size-4" />
            </Button>
          ) : (
            <Button
              onClick={startQuiz}
              className="h-13 flex-1 rounded-2xl text-sm font-bold"
            >
              <span>ابدأ الاختبار الشامل ({totalBaseQuestions} سؤالاً)</span>
              <ChevronLeft className="size-4" />
            </Button>
          )}
        </div>
      </main>
    );
  }

  // PHASE 3: COMPLETION REPORT
  if (phase === "done") {
    const accuracy = Math.min(
      100,
      Math.round((firstTryCorrect / Math.max(1, totalBaseQuestions)) * 100),
    );
    const stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;

    return (
      <main className="tablet-narrow-read glow mx-auto flex min-h-screen max-w-md flex-col px-5 pb-10 pt-8 text-center">
        <div className="mx-auto grid size-20 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <Award className="size-10" />
        </div>

        <h1 className="mt-4 text-2xl font-bold">
          {isReviewMode
            ? `أتممت مراجعة الوحدة ${activeUnitNumber}!`
            : `أتممت المرحلة ${activeUnitNumber}!`}
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          مسار أوكسفورد · {langInfo.flag} {localizedLangName} ·{" "}
          <span dir="ltr" className="font-display font-semibold">
            {activeLevelMeta.code}
          </span>
          {isReviewMode && reviewDetail
            ? ` (المراحل ${reviewDetail.startUnitNumber}–${reviewDetail.endUnitNumber})`
            : ""}
        </p>

        <dl className="surface mt-5 grid w-full grid-cols-3 divide-x divide-x-reverse divide-border rounded-2xl py-3 text-center">
          <div>
            <dt className="text-[10px] text-muted-foreground">الدقة</dt>
            <dd className="mt-0.5 font-display text-lg font-bold tabular-nums text-primary">
              {accuracy}%
            </dd>
          </div>
          <div>
            <dt className="text-[10px] text-muted-foreground">النجوم</dt>
            <dd className="mt-1 flex items-center justify-center gap-0.5">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={cn(
                    "size-4",
                    s <= stars ? "fill-reward text-reward" : "text-muted",
                  )}
                />
              ))}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] text-muted-foreground">الإجابات الصحيحة</dt>
            <dd className="mt-0.5 font-display text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {firstTryCorrect}/{totalBaseQuestions}
            </dd>
          </div>
        </dl>

        <div className="surface mt-5 w-full rounded-2xl p-4 text-right">
          <p className="text-xs font-bold text-foreground">
            {isReviewMode ? "كلمات المراجعة:" : "كلمات المرحلة:"}
          </p>
          <ul className="mt-2 divide-y divide-border">
            {words.map((w) => {
              const neededRetry = missedWordsSet.has(w.id);
              return (
                <li key={w.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Check className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span
                        dir={isRtlTarget ? "rtl" : "ltr"}
                        className="font-display text-sm font-bold text-foreground"
                      >
                        {w.target}
                      </span>
                      {neededRetry && (
                        <span className="text-[10px] text-amber-600 dark:text-amber-400">
                          · أُعيدت للتثبيت
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 pr-5 text-xs text-muted-foreground">
                      <span>{w.meaningAr}</span>
                      {w.pronAr && (
                        <>
                          <span> · </span>
                          <span
                            dir={/[\u0600-\u06FF]/.test(w.pronAr) ? "rtl" : "ltr"}
                            data-no-ui-translate="true"
                            className="text-primary/85"
                          >
                            {w.pronAr}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <MarkDifficultButton
                      size="sm"
                      item={{
                        kind: "word",
                        target: w.target,
                        meaningAr: w.meaningAr,
                        pron: w.pronAr,
                        lang,
                        sourceType: "path",
                        sourceLabelAr: `أوكسفورد (${activeLevelMeta.code} · المرحلة ${activeUnitNumber})`,
                        sourceUrl: isReviewMode
                          ? `/oxford/review/${activeLevelMeta.levelId}/${resolvedGroupIdx}`
                          : `/oxford/lesson/${activeLevelMeta.levelId}/${detail!.unit.unitId}`,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => playAudio(w.target, { lang, key: `ox-done-${w.id}` })}
                      className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-foreground"
                      aria-label={`استمع إلى ${w.target}`}
                    >
                      <Volume2 className="size-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-6 w-full space-y-2.5">
          {isReviewMode && (
            <Button
              asChild
              className="h-13 w-full gap-2 rounded-2xl text-sm font-bold"
            >
              <Link to={`/oxford/story/${activeLevelMeta.levelId}/${resolvedGroupIdx}`}>
                <BookOpen className="size-4" />
                <span>اقرأ قصة الوحدة الآن (بكلمات أوكسفورد)</span>
              </Link>
            </Button>
          )}
          {activeNextUnitId && (
            <Button
              variant={isReviewMode ? "secondary" : "default"}
              className="h-13 w-full rounded-2xl text-sm font-bold"
              onClick={() => {
                const nextLvl = activeNextUnitId.split("-u")[0];
                navigate(`/oxford/lesson/${nextLvl}/${activeNextUnitId}`);
              }}
            >
              <span>المرحلة التالية</span>
              <ChevronLeft className="size-4" />
            </Button>
          )}
          <Button asChild variant="outline" className="h-12 w-full gap-1.5 rounded-2xl text-xs font-bold">
            <Link to="/review?mode=today">
              <Sparkles className="size-4 text-primary" />
              <span>راجع ما درسته اليوم</span>
            </Link>
          </Button>
          <Button asChild variant="secondary" className="h-12 w-full rounded-2xl text-xs font-bold">
            <Link to="/oxford-path">رجوع لمسار أوكسفورد</Link>
          </Button>
          <button
            type="button"
            onClick={() => (isReviewMode ? startQuiz() : restartFullLesson())}
            className="flex h-10 w-full items-center justify-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
            <span>{isReviewMode ? "أعد المراجعة" : "أعد الشرح والاختبار"}</span>
          </button>
        </div>
      </main>
    );
  }

  if (!activeQuestion) return null;

  // PHASE 2: INTERACTIVE 15-QUESTION QUIZ
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 pb-10 pt-5">
      <header className="flex items-center gap-3">
        <Link
          to="/oxford-path"
          onClick={() => stopAllSpeech()}
          aria-label="خروج"
          className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground"
        >
          <X className="size-5" />
        </Link>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(4, quizProgressPct))}%` }}
          />
        </div>
        <span className="shrink-0 font-display text-xs font-bold tabular-nums text-muted-foreground">
          {queuePos + 1}/{queue.length}
        </span>
      </header>

      <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="font-semibold text-primary">{activeQuestion.roundLabel}</span>
        <div className="flex items-center gap-3">
          {!isReviewMode && (
            <button
              type="button"
              onClick={restartFullLesson}
              className="font-semibold text-muted-foreground underline hover:text-foreground"
            >
              العودة للشرح
            </button>
          )}
          <span className="font-display tabular-nums">
            صحيحة: {firstTryCorrect}/{Math.max(1, completedBaseCount)}
          </span>
        </div>
      </div>

      {/* 5-Round Mastery Pill Strip */}
      <div className="mt-2.5 grid grid-cols-5 gap-1">
        {(
          [
            { r: 1, label: "معنى" },
            { r: 2, label: "سياق" },
            { r: 3, label: "استماع" },
            { r: 4, label: "تحدث" },
            { r: 5, label: "إملاء" },
          ] as const
        ).map((item) => {
          const isActive = activeQuestion.round === item.r;
          const isPast = activeQuestion.round > item.r;
          return (
            <div
              key={item.r}
              className={cn(
                "rounded-lg border py-1 text-center text-[10px] font-extrabold transition",
                isActive
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : isPast
                    ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                    : "border-border bg-card/50 text-muted-foreground",
              )}
            >
              {item.label}
            </div>
          );
        })}
      </div>

      <section className="mt-4 flex flex-1 flex-col gap-4">
        <div className="surface space-y-4 rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              <HelpCircle className="size-4 text-primary" />
              <span>سؤال {queuePos + 1}</span>
            </span>
            <div className="flex items-center gap-2">
              {queuePos >= totalBaseQuestions && (
                <span className="font-semibold text-amber-600 dark:text-amber-400">إعادة</span>
              )}
              <MarkDifficultButton
                size="sm"
                item={{
                  kind: "word",
                  target: activeQuestion.word.target,
                  meaningAr: activeQuestion.word.meaningAr,
                  pron: activeQuestion.word.pronAr,
                  lang,
                  sourceType: "path",
                  sourceLabelAr: `أوكسفورد (${activeLevelMeta.code} · المرحلة ${activeUnitNumber})`,
                  sourceUrl: isReviewMode
                    ? `/oxford/review/${activeLevelMeta.levelId}/${resolvedGroupIdx}`
                    : `/oxford/lesson/${activeLevelMeta.levelId}/${detail!.unit.unitId}`,
                }}
              />
            </div>
          </div>

          <p className="text-sm font-bold leading-relaxed text-foreground">
            {activeQuestion.promptAr}
          </p>

          {(activeQuestion.kind === "fill-blank" || activeQuestion.kind === "spelling") &&
            activeQuestion.contextEn && (
              <div className="space-y-2 rounded-2xl border border-border bg-background/70 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p
                    dir={isRtlTarget ? "rtl" : "ltr"}
                    className="flex-1 text-base font-semibold leading-relaxed text-foreground"
                  >
                    {activeQuestion.contextEn}
                  </p>
                  {activeQuestion.word.exampleEn && (
                    <button
                      type="button"
                      onClick={() =>
                        playAudio(activeQuestion.word.exampleEn, {
                          lang,
                          rate: 0.88,
                          key: `ox-ctx-play-${activeQuestion.id}`,
                        })
                      }
                      aria-label="اسمع الجملة"
                      className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary transition active:scale-95"
                    >
                      <Volume2 className="size-4" />
                    </button>
                  )}
                </div>
                {activeQuestion.contextHintAr && (
                  <div>
                    {showContextHint || isCorrectAnswer !== null ? (
                      <p className="text-xs text-muted-foreground">
                        الترجمة: {activeQuestion.contextHintAr}
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowContextHint(true)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                      >
                        <Eye className="size-3.5" />
                        <span>ترجمة الجملة</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

          {(activeQuestion.kind === "listening" || activeQuestion.kind === "listening-sentence") && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-border bg-background/60 px-3 py-5">
              <button
                type="button"
                onClick={() =>
                  playAudio(
                    activeQuestion.kind === "listening-sentence"
                      ? activeQuestion.speakText || activeQuestion.word.exampleEn
                      : activeQuestion.word.target,
                    {
                      lang,
                      rate: activeQuestion.kind === "listening-sentence" ? 0.9 : 1.0,
                      key: `ox-lq-${activeQuestion.id}`,
                    },
                  )
                }
                className="flex h-12 items-center gap-2 rounded-2xl bg-primary px-5 text-xs font-bold text-primary-foreground shadow-sm transition active:scale-95"
              >
                <Headphones className="size-5" />
                <span>{activeQuestion.kind === "listening-sentence" ? "اسمع الجملة" : "استمع للكلمة"}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  playAudio(
                    activeQuestion.kind === "listening-sentence"
                      ? activeQuestion.speakText || activeQuestion.word.exampleEn
                      : activeQuestion.word.target,
                    {
                      lang,
                      rate: 0.72,
                      key: `ox-lq-slow-${activeQuestion.id}`,
                    },
                  )
                }
                className="flex h-12 items-center gap-1.5 rounded-2xl bg-secondary px-4 text-xs font-semibold text-secondary-foreground transition active:scale-95"
              >
                <Snail className="size-4" />
                <span>بطيء</span>
              </button>
            </div>
          )}

          {activeQuestion.kind === "speaking" && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-border bg-background/70 p-4 text-center">
                <p
                  dir={isRtlTarget ? "rtl" : "ltr"}
                  className="font-display text-2xl font-black tracking-tight text-foreground"
                >
                  {activeQuestion.speakText || activeQuestion.word.target}
                </p>
                {activeQuestion.contextHintAr && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {activeQuestion.contextHintAr}
                  </p>
                )}
              </div>

              {isCorrectAnswer === null && (
                <>
                  <OxfordSpeakingStudio
                    targetText={activeQuestion.speakText || activeQuestion.word.target}
                    lang={lang}
                    audioKeyPrefix={`ox-q-spk-${activeQuestion.id}`}
                    labelAr="سجّل نطقك الآن"
                    onSuccess={() => evaluateAnswer(activeQuestion.correctAnswer)}
                    onPassManual={() => evaluateAnswer(activeQuestion.correctAnswer)}
                  />
                  <button
                    type="button"
                    onClick={() => evaluateAnswer(activeQuestion.correctAnswer)}
                    className="flex h-10 w-full items-center justify-center rounded-xl border border-border bg-secondary/70 text-[11px] font-bold text-muted-foreground transition active:scale-95"
                  >
                    نطقتها ذاتياً — متابعة
                  </button>
                </>
              )}
            </div>
          )}

          {activeQuestion.options && (
            <div className="space-y-2.5 pt-1">
              {activeQuestion.options.map((opt, idx) => {
                const isCorrectOpt =
                  opt.toLowerCase() === activeQuestion.correctAnswer.toLowerCase();
                const isSelected = selectedOption === opt;
                let optClass =
                  "border-border bg-card/70 text-foreground hover:border-primary/60";
                if (isCorrectAnswer !== null) {
                  if (isCorrectOpt) {
                    optClass =
                      "border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-bold";
                  } else if (isSelected) {
                    optClass =
                      "border-red-500 bg-red-500/15 text-red-800 dark:text-red-200";
                  } else {
                    optClass = "border-border bg-card/40 opacity-50";
                  }
                }

                const isTargetOpt =
                  activeQuestion.kind === "word-from-clue" ||
                  activeQuestion.kind === "fill-blank" ||
                  activeQuestion.kind === "listening-sentence";

                return (
                  <button
                    key={`${opt}-${idx}`}
                    type="button"
                    disabled={isCorrectAnswer !== null}
                    onClick={() => evaluateAnswer(opt)}
                    dir={isTargetOpt ? (isRtlTarget ? "rtl" : "ltr") : "rtl"}
                    className={cn(
                      "flex min-h-[50px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-start text-sm font-semibold transition active:scale-[0.99]",
                      optClass,
                    )}
                  >
                    <span className={isTargetOpt ? "font-display" : undefined}>{opt}</span>
                    {isCorrectAnswer !== null && isCorrectOpt && (
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                    {isCorrectAnswer !== null && isSelected && !isCorrectOpt && (
                      <XCircle className="size-4 shrink-0 text-red-500" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {activeQuestion.kind === "spelling" && (() => {
            const targetChars = Array.from(activeQuestion.word.target.trim().toLowerCase());
            const tileChars = deterministicShuffle(
              targetChars.filter((c) => c !== " "),
              `tiles-${activeQuestion.id}`,
            );
            return (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (typedAnswer.trim()) evaluateAnswer(typedAnswer);
                }}
                className="space-y-3 pt-1"
              >
                {/* Audio Dictation Buttons */}
                <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-primary/20 bg-primary/5 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      playAudio(activeQuestion.word.target, {
                        lang,
                        key: `ox-dict-${activeQuestion.id}`,
                      })
                    }
                    className="flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition active:scale-95"
                  >
                    <Volume2 className="size-4" />
                    <span>اسمع للإملاء</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      playAudio(activeQuestion.word.target, {
                        lang,
                        rate: 0.72,
                        key: `ox-dict-slow-${activeQuestion.id}`,
                      })
                    }
                    className="flex h-10 items-center gap-1 rounded-xl bg-secondary px-3 text-xs font-semibold text-secondary-foreground transition active:scale-95"
                  >
                    <Snail className="size-3.5" />
                    <span>بطيء</span>
                  </button>
                  {activeQuestion.word.exampleEn && (
                    <button
                      type="button"
                      onClick={() =>
                        playAudio(activeQuestion.word.exampleEn, {
                          lang,
                          rate: 0.88,
                          key: `ox-dict-ex-${activeQuestion.id}`,
                        })
                      }
                      className="flex h-10 items-center gap-1 rounded-xl border border-border bg-background/80 px-3 text-xs font-semibold text-foreground transition active:scale-95"
                    >
                      <Headphones className="size-3.5 text-primary" />
                      <span>بالجملة</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    dir={isRtlTarget ? "rtl" : "ltr"}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    disabled={isCorrectAnswer !== null}
                    value={typedAnswer}
                    onChange={(e) => setTypedAnswer(e.target.value)}
                    placeholder={`اكتب الكلمة بـ ${localizedLangName}...`}
                    className="h-12 min-w-0 flex-1 rounded-2xl border border-input bg-background px-4 font-display text-base font-semibold outline-none focus:border-primary"
                  />
                  {isCorrectAnswer === null && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setSpellingHintLevel((l) => (l === 0 ? 1 : 2))
                        }
                        className="h-12 shrink-0 rounded-2xl border border-border bg-secondary px-3 text-xs font-semibold text-secondary-foreground"
                      >
                        تلميح
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowLetterTiles((v) => !v)}
                        aria-label="لوحة الحروف"
                        className={cn(
                          "grid size-12 shrink-0 place-items-center rounded-2xl border transition active:scale-95",
                          showLetterTiles
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-border bg-secondary text-secondary-foreground",
                        )}
                      >
                        <Keyboard className="size-4" />
                      </button>
                    </>
                  )}
                </div>

                {spellingHintLevel > 0 && isCorrectAnswer === null && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 px-3 py-2 text-xs text-foreground">
                    <span className="font-bold text-amber-700 dark:text-amber-300">
                      عدد الحروف: {activeQuestion.word.target.trim().length}
                    </span>
                    <div
                      dir={isRtlTarget ? "rtl" : "ltr"}
                      className="mt-1 flex flex-wrap gap-1 font-mono text-sm font-black"
                    >
                      {targetChars.map((ch, idx) => (
                        <span
                          key={idx}
                          className="grid min-w-[20px] place-items-center border-b-2 border-primary/60 text-primary"
                        >
                          {ch === " "
                            ? " "
                            : spellingHintLevel === 2 && idx < 2
                              ? ch
                              : "_"}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {showLetterTiles && isCorrectAnswer === null && (
                  <div className="space-y-1.5 rounded-xl border border-border bg-card/70 p-2.5">
                    <div className="flex items-center justify-between text-[10.5px] font-bold text-muted-foreground">
                      <span>اضغط الحروف لبناء الكلمة:</span>
                      <button
                        type="button"
                        onClick={() => setTypedAnswer((t) => t.slice(0, -1))}
                        className="text-primary underline"
                      >
                        حذف حرف
                      </button>
                    </div>
                    <div dir="ltr" className="flex flex-wrap justify-center gap-1.5">
                      {tileChars.map((ch, i) => (
                        <button
                          key={`${ch}-${i}`}
                          type="button"
                          onClick={() => setTypedAnswer((t) => t + ch)}
                          className="grid size-9 place-items-center rounded-lg border border-border bg-background font-mono text-sm font-black text-foreground shadow-sm transition active:scale-90"
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isCorrectAnswer === null && (
                  <button
                    type="submit"
                    disabled={!typedAnswer.trim()}
                    className="flex h-12 w-full items-center justify-center rounded-2xl bg-primary text-xs font-bold text-primary-foreground disabled:opacity-45"
                  >
                    تحقّق من الإملاء
                  </button>
                )}
              </form>
            );
          })()}

          {/* Post-Answer Feedback */}
          {isCorrectAnswer !== null && (
            <div
              className={cn(
                "space-y-2 rounded-2xl border p-4 text-xs leading-relaxed animate-rise",
                isCorrectAnswer
                  ? "border-emerald-500/40 bg-emerald-500/10"
                  : "border-red-500/40 bg-red-500/10",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "flex items-center gap-1.5 font-bold",
                    isCorrectAnswer
                      ? "text-emerald-700 dark:text-emerald-300"
                      : "text-red-700 dark:text-red-300",
                  )}
                >
                  {isCorrectAnswer ? (
                    <>
                      <CheckCircle2 className="size-4" />
                      <span>إجابة صحيحة</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="size-4" />
                      <span>الصحيح: «{activeQuestion.correctAnswer}»</span>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    playAudio(activeQuestion.word.target, {
                      lang,
                      key: `ox-fb-${activeQuestion.id}`,
                    })
                  }
                  className="inline-flex items-center gap-1 font-semibold text-primary"
                >
                  <Volume2 className="size-3.5" />
                  <span>نطق</span>
                </button>
              </div>

              <p className="text-foreground">
                <strong dir={isRtlTarget ? "rtl" : "ltr"} className="font-display">
                  {activeQuestion.word.target}
                </strong>{" "}
                ({activeQuestion.word.posAr}) — {activeQuestion.word.meaningAr}
                {activeQuestion.word.pronAr ? (
                  <>
                    {" · "}
                    <span
                      dir={/[\u0600-\u06FF]/.test(activeQuestion.word.pronAr) ? "rtl" : "ltr"}
                      data-no-ui-translate="true"
                      className="font-medium text-primary/90"
                    >
                      {activeQuestion.word.pronAr}
                    </span>
                  </>
                ) : null}
              </p>

              {activeQuestion.kind === "spelling" && selectedOption && (
                <div className="rounded-xl border border-border/60 bg-background/60 p-2.5">
                  <DictationDiffPreview
                    attempt={selectedOption}
                    target={activeQuestion.correctAnswer}
                    isRtl={isRtlTarget}
                  />
                </div>
              )}

              {activeQuestion.word.explanationAr && (
                <p className="text-foreground/85">{activeQuestion.word.explanationAr}</p>
              )}

              {activeQuestion.word.exampleEn && (() => {
                const fbExPron =
                  activeQuestion.word.examplePron?.trim() ||
                  localizeClientPhonetic("", activeQuestion.word.exampleEn, lang, {
                    uiLang: prefs.uiLang,
                  });
                return (
                  <div className="border-t border-border/50 pt-2">
                    <p dir={isRtlTarget ? "rtl" : "ltr"} className="font-medium text-foreground">
                      {renderHighlightedSentence(
                        activeQuestion.word.exampleEn,
                        activeQuestion.word.target,
                      )}
                    </p>
                    {fbExPron && (
                      <p
                        dir={/[\u0600-\u06FF]/.test(fbExPron) ? "rtl" : "ltr"}
                        data-no-ui-translate="true"
                        className="mt-0.5 text-[11px] font-medium text-primary/90"
                      >
                        {fbExPron}
                      </p>
                    )}
                    {activeQuestion.word.exampleAr && (
                      <p className="mt-0.5 text-muted-foreground">
                        {activeQuestion.word.exampleAr}
                      </p>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {isCorrectAnswer !== null && (
          <button
            type="button"
            onClick={handleNextQuestion}
            className="mt-auto flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-sm transition active:scale-[0.98]"
          >
            <span>{queuePos + 1 < queue.length ? "متابعة" : isReviewMode ? "إنهاء المراجعة" : "إنهاء المرحلة"}</span>
            <ChevronLeft className="size-4" />
          </button>
        )}
      </section>
    </main>
  );
}
