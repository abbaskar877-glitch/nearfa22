import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Keyboard,
  LoaderCircle,
  MessageSquareText,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  XCircle,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { Button } from "../components/ui/button";
import {
  getLangInfo,
  getLocalizedLangName,
  usePrefs,
} from "../lib/prefs";
import { HelpCircle } from "lucide-react";
import { recordGoalActivity } from "../lib/goals";
import { emitNiEvent } from "../lib/niCompanion";
import { RTL_LANGS } from "../lib/questions";
import { normalizeStoryQuizInput, saveStoryPathQuizResult } from "../lib/storyPath";
import { recordStudyActivity } from "../lib/studyActivity";
import { cn } from "../lib/utils";
import { playAudio } from "../utils/audioEngine";

interface StoryQuizWord {
  word: string;
  meaning: string;
  pron: string;
  context: string;
  contextArabic: string;
  examples?: Array<{ target: string; arabic: string }>;
}

interface StoryQuizSentence {
  target: string;
  arabic: string;
  pron: string;
}

interface StoryQuizPayload {
  storyId: string;
  title: string;
  arabicTitle: string;
  level: number;
  words: StoryQuizWord[];
  sentences: StoryQuizSentence[];
}

type QuizKind = "target_to_ar" | "ar_to_target" | "write" | "sentence_to_ar";

interface StoryQuizQuestion {
  id: string;
  kind: QuizKind;
  prompt: string;
  subContext?: string;
  pron?: string;
  correct: string;
  audioText: string;
  isSentence?: boolean;
  options: string[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 5500): Promise<T> {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? window.setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, { signal: controller?.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (!ct.includes("application/json")) throw new Error("Non-JSON response");
    return (await res.json()) as T;
  } finally {
    if (timer !== null) window.clearTimeout(timer);
  }
}

const FALLBACK_STORY_STOPWORDS = new Set([
  "the", "and", "for", "are", "but", "not", "you", "all", "can", "had", "her", "was", "one",
  "our", "out", "day", "get", "has", "him", "his", "how", "man", "new", "now", "old", "see",
  "two", "way", "who", "did", "its", "let", "put", "say", "she", "too", "use", "that", "with",
  "have", "this", "will", "your", "from", "they", "know", "want", "been", "good", "much",
  "some", "time", "very", "when", "come", "here", "just", "like", "long", "make", "many",
  "more", "only", "over", "such", "take", "than", "them", "well", "were", "what", "also",
  "into", "then", "there", "their", "these", "those", "could", "would", "should", "about",
  "after", "again", "being", "where", "which", "while", "other", "first", "still", "never",
  "every", "under", "through", "before", "between", "because", "without", "might", "said",
  "went", "came", "made", "gave", "took", "told", "seen", "done", "got", "does", "don",
  "las", "los", "una", "uno", "del", "con", "por", "para", "que", "como", "pero", "mas",
  "sus", "les", "des", "une", "est", "sont", "dans", "pour", "avec", "sur", "pas", "plus",
  "der", "die", "das", "und", "ist", "ein", "eine", "fur", "mit", "von", "den", "dem",
  "nicht", "auch", "sich", "auf", "aus", "bei", "nach", "wie", "aber", "als", "bir", "ile",
  "icin", "gibi", "daha", "cok", "ama", "var", "yok",
  "في", "من", "على", "إلى", "الى", "عن", "مع", "هذا", "هذه", "ذلك", "تلك", "التي", "الذي",
  "كان", "كانت", "أن", "ان", "إن", "لا", "ما", "هو", "هي", "هم", "ثم", "أو", "او", "قد",
  "كل", "بين", "عند", "بعد", "قبل", "حتى", "إذا", "اذا", "لكن", "بل", "لم", "لن",
]);

function hashStoryQuizSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function tokenizeStoryText(text: string, baseLang: string, isCjkOrThai: boolean): Map<string, number> {
  const counts = new Map<string, number>();
  const add = (raw: string) => {
    const cleaned = raw
      .replace(/^[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+|[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+$/g, "")
      .trim()
      .toLowerCase();
    if (!cleaned || /^\d+$/.test(cleaned)) return;
    const minLen = isCjkOrThai ? 2 : 3;
    if (Array.from(cleaned).length < minLen || cleaned.length > 26) return;
    if (FALLBACK_STORY_STOPWORDS.has(cleaned)) return;
    if (baseLang !== "ar" && /^[\u0600-\u06FF]+$/.test(cleaned)) return;
    counts.set(cleaned, (counts.get(cleaned) ?? 0) + 1);
  };

  if (isCjkOrThai && typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const Seg = Intl.Segmenter as unknown as new (
        locale: string,
        opts: { granularity: string },
      ) => { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> };
      const locale = baseLang === "zh" || baseLang === "yue" ? "zh-CN" : baseLang === "th" ? "th" : "ja";
      for (const seg of new Seg(locale, { granularity: "word" }).segment(text)) {
        if (seg.isWordLike) add(seg.segment);
      }
      return counts;
    } catch {
      // fall through to whitespace tokenization
    }
  }

  for (const part of text.split(/[\s/—–-]+/)) {
    add(part);
  }
  return counts;
}

function candidateFormsForWord(lower: string, baseLang: string): string[] {
  const forms = [lower];
  if (baseLang === "en" && lower.length >= 3) {
    forms.push(`${lower}s`, `${lower}es`, `${lower}ed`, `${lower}ing`);
    if (lower.endsWith("e") && lower.length >= 4) {
      forms.push(`${lower}d`, `${lower.slice(0, -1)}ing`);
    }
    if (lower.endsWith("y") && lower.length >= 4) {
      forms.push(`${lower.slice(0, -1)}ies`, `${lower.slice(0, -1)}ied`);
    }
  }
  return forms;
}

async function buildFallbackStoryQuizData(
  id: string,
  lang: string,
  uiLang: string,
): Promise<StoryQuizPayload> {
  const qs = new URLSearchParams({ lang, uiLang });
  let title = "";
  let arabicTitle = "";
  let level = 0;
  let targetLines: string[] = [];
  let arabicLines: string[] = [];
  let pronLines: string[] = [];

  try {
    const story = await fetchJsonWithTimeout<{
      id?: string;
      level?: number;
      version?: { title?: string; lines?: string[]; pron?: string[] };
      arabic?: { title?: string; lines?: string[] };
    }>(`/api/story/${encodeURIComponent(id)}?${qs.toString()}`, 6000);
    level = Number(story.level ?? 0) || 0;
    title = String(story.version?.title ?? "");
    arabicTitle = String(story.arabic?.title ?? "");
    targetLines = Array.isArray(story.version?.lines) ? story.version.lines : [];
    arabicLines = Array.isArray(story.arabic?.lines) ? story.arabic.lines : [];
    pronLines = Array.isArray(story.version?.pron) ? story.version.pron : [];
  } catch {
    // continue using story-seeded level word bank fallback below
  }

  const splitSents = (raw: string): string[] =>
    raw
      .replace(/\s+/g, " ")
      .trim()
      .split(/(?<=[.!?؟。！？][”"»')\]}]*)\s*|(?<=[。！？])/u)
      .map((s) => s.trim())
      .filter((s) => s.length >= 6);

  const sentences: StoryQuizSentence[] = [];
  const seenSent = new Set<string>();
  const minLen = Math.min(targetLines.length, arabicLines.length);
  for (let i = 0; i < minLen && sentences.length < 12; i++) {
    const tSents = splitSents(String(targetLines[i] ?? ""));
    const aSents = splitSents(String(arabicLines[i] ?? ""));
    const pSents = pronLines[i] ? splitSents(String(pronLines[i])) : [];
    const pairs = Math.min(tSents.length, aSents.length);
    for (let k = 0; k < pairs && sentences.length < 12; k++) {
      const target = tSents[k];
      const arabic = aSents[k];
      if (!target || !arabic || target.length > 110 || arabic.length < 3 || seenSent.has(target)) {
        continue;
      }
      seenSent.add(target);
      sentences.push({ target, arabic, pron: pSents[k] ?? "" });
    }
  }

  const baseLang = lang.split("-")[0] || "en";
  const isCjkOrThai =
    baseLang === "ja" || baseLang === "zh" || baseLang === "yue" || baseLang === "th";
  const joinedTarget = targetLines.join(" ");
  const tokenFreq = tokenizeStoryText(joinedTarget, baseLang, isCjkOrThai);

  const rawWordsRes = await fetchJsonWithTimeout<{
    items?: Array<[string, string, string, ...unknown[]]>;
  } | Array<[string, string, string, ...unknown[]]>>(
    `/api/words?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(uiLang)}`,
    6000,
  ).catch(() => null);

  const rows: Array<[string, string, string, ...unknown[]]> = Array.isArray(rawWordsRes)
    ? rawWordsRes
    : Array.isArray(rawWordsRes?.items)
      ? rawWordsRes.items
      : [];

  const sentenceMatchesWord = (sentenceText: string, wordLower: string): boolean => {
    if (isCjkOrThai) return sentenceText.includes(wordLower);
    try {
      const forms = candidateFormsForWord(wordLower, baseLang).map(escapeRegExp).join("|");
      return new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${forms})(?:$|[^\\p{L}\\p{N}])`, "iu").test(sentenceText);
    } catch {
      return sentenceText.toLowerCase().includes(wordLower);
    }
  };

  const matchedScored: Array<{ item: StoryQuizWord; score: number }> = [];
  const sameLevelExtra: StoryQuizWord[] = [];
  const anyLevelExtra: StoryQuizWord[] = [];
  const seenWord = new Set<string>();
  const minWordChars = isCjkOrThai ? 2 : 3;

  for (const row of rows) {
    const word = String(row?.[0] ?? "").trim();
    const pron = String(row?.[1] ?? "").trim();
    const meaning = String(row?.[2] ?? "").trim();
    const rowLevel = typeof row?.[3] === "number" ? row[3] : -1;
    const lower = word.toLowerCase();
    if (
      !word ||
      !meaning ||
      seenWord.has(lower) ||
      meaning.toLowerCase() === lower ||
      FALLBACK_STORY_STOPWORDS.has(lower) ||
      Array.from(lower).length < minWordChars
    ) {
      continue;
    }
    seenWord.add(lower);

    let hitCount = 0;
    if (isCjkOrThai) {
      if (joinedTarget.includes(word)) {
        hitCount = tokenFreq.get(lower) ?? 1;
      }
    } else {
      for (const form of candidateFormsForWord(lower, baseLang)) {
        const c = tokenFreq.get(form);
        if (c) hitCount += c;
      }
    }

    const buildItem = (findEx: boolean): StoryQuizWord => {
      const ex = findEx ? sentences.find((s) => sentenceMatchesWord(s.target, lower)) : undefined;
      return {
        word,
        meaning,
        pron,
        context: ex?.target ?? "",
        contextArabic: ex?.arabic ?? "",
        examples: ex ? [{ target: ex.target, arabic: ex.arabic }] : [],
      };
    };

    if (hitCount > 0) {
      const lenBonus = Math.min(3, Math.max(0, (Array.from(lower).length - 4) * 0.4));
      matchedScored.push({
        item: buildItem(true),
        score: hitCount * 1.5 + lenBonus + (rowLevel === level ? 0.8 : 0),
      });
    } else if (rowLevel === level) {
      sameLevelExtra.push(buildItem(false));
    } else {
      anyLevelExtra.push(buildItem(false));
    }
  }

  matchedScored.sort((a, b) => b.score - a.score);
  const words: StoryQuizWord[] = matchedScored.map((entry) => entry.item).slice(0, 30);
  const pickedLower = new Set(words.map((w) => w.word.toLowerCase()));

  // Top up any remaining slots using a deterministic per-story hash offset so every story gets distinct words
  const seed = hashStoryQuizSeed(`${id}:${lang}`);
  const appendDistinct = (pool: StoryQuizWord[]) => {
    if (!pool.length || words.length >= 30) return;
    const start = seed % pool.length;
    const stride = pool.length > 7 ? 7 : 1;
    let idx = start;
    for (let step = 0; step < pool.length && words.length < 30; step++) {
      const cand = pool[idx];
      const lower = cand.word.toLowerCase();
      if (!pickedLower.has(lower)) {
        pickedLower.add(lower);
        words.push(cand);
      }
      idx = (idx + stride) % pool.length;
    }
  };

  appendDistinct(sameLevelExtra);
  appendDistinct(anyLevelExtra);

  if (words.length < 4) {
    throw new Error("تعذر جلب بيانات الاختبار");
  }

  return {
    storyId: id,
    title: title || `قصة ${id}`,
    arabicTitle: arabicTitle || title || "اختبار القصة",
    level,
    words,
    sentences,
  };
}

async function fetchStoryQuizData(
  id: string,
  lang: string,
  uiLang: string,
): Promise<StoryQuizPayload> {
  const qs = new URLSearchParams({ lang, uiLang });
  try {
    const payload = await fetchJsonWithTimeout<StoryQuizPayload>(
      `/api/story-quiz/${encodeURIComponent(id)}?${qs.toString()}`,
      6500,
    );
    if (payload && Array.isArray(payload.words) && payload.words.length >= 2) {
      return payload;
    }
  } catch {
    // Fallback cleanly to client-side story + word bank assembly below
  }
  return buildFallbackStoryQuizData(id, lang, uiLang);
}

function buildQuizQuestions(data: StoryQuizPayload): StoryQuizQuestion[] {
  const words = data.words.slice(0, 30);
  const wordQuestions: StoryQuizQuestion[] = shuffle(words).map((item, idx) => {
    const kind: QuizKind =
      idx % 5 === 3 ? "write" : idx % 2 === 0 ? "target_to_ar" : "ar_to_target";

    if (kind === "target_to_ar") {
      const distractors = shuffle(
        words.filter(
          (c) =>
            c.word.toLowerCase() !== item.word.toLowerCase() &&
            c.meaning !== item.meaning,
        ),
      )
        .slice(0, 3)
        .map((c) => c.meaning);
      return {
        id: `w-${item.word}-${idx}`,
        kind,
        prompt: item.word,
        subContext: item.context || undefined,
        pron: item.pron,
        correct: item.meaning,
        audioText: item.word,
        options: shuffle([item.meaning, ...distractors]),
      };
    }

    if (kind === "ar_to_target") {
      const distractors = shuffle(
        words.filter((c) => c.word.toLowerCase() !== item.word.toLowerCase()),
      )
        .slice(0, 3)
        .map((c) => c.word);
      return {
        id: `w-${item.word}-${idx}`,
        kind,
        prompt: item.meaning,
        subContext: item.contextArabic || undefined,
        correct: item.word,
        audioText: item.word,
        options: shuffle([item.word, ...distractors]),
      };
    }

    return {
      id: `w-${item.word}-${idx}`,
      kind: "write",
      prompt: item.meaning,
      subContext: item.contextArabic || undefined,
      pron: item.pron,
      correct: item.word,
      audioText: item.word,
      options: [],
    };
  });

  // Add up to 6 real story sentence comprehension questions interleaved across the quiz
  const sentences = data.sentences.slice(0, 6);
  const sentenceQuestions: StoryQuizQuestion[] =
    sentences.length >= 2
      ? shuffle(sentences).map((s, idx) => {
          const distractors = shuffle(
            data.sentences.filter((other) => other.arabic !== s.arabic),
          )
            .slice(0, 3)
            .map((other) => other.arabic);
          return {
            id: `s-${idx}-${s.target.slice(0, 12)}`,
            kind: "sentence_to_ar",
            prompt: s.target,
            pron: s.pron,
            correct: s.arabic,
            audioText: s.target,
            isSentence: true,
            options: shuffle([s.arabic, ...distractors]),
          };
        })
      : [];

  // Interleave sentence questions evenly with the 30 word questions
  const combined: StoryQuizQuestion[] = [];
  let sIdx = 0;
  for (let i = 0; i < wordQuestions.length; i++) {
    combined.push(wordQuestions[i]);
    if ((i + 1) % 5 === 0 && sIdx < sentenceQuestions.length) {
      combined.push(sentenceQuestions[sIdx]);
      sIdx += 1;
    }
  }
  while (sIdx < sentenceQuestions.length) {
    combined.push(sentenceQuestions[sIdx]);
    sIdx += 1;
  }
  return combined;
}

export function StoryQuizPage() {
  const { id = "" } = useParams();
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const uiLang = prefs.uiLang || "ar";
  const langInfo = getLangInfo(lang);
  const langName = getLocalizedLangName(lang, uiLang);
  const isTargetRtl = RTL_LANGS.has(lang);

  const quizQuery = useQuery({
    queryKey: ["story-quiz", id, lang, uiLang],
    queryFn: () => fetchStoryQuizData(id, lang, uiLang),
    enabled: Boolean(id),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
  });

  const data = quizQuery.data;

  const [studyTab, setStudyTab] = useState<"words" | "sentences">("words");
  const [phase, setPhase] = useState<"study" | "quiz" | "done">("study");
  const [questions, setQuestions] = useState<StoryQuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [answerState, setAnswerState] = useState<"idle" | "correct" | "wrong" | "idk">("idle");
  const [score, setScore] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);

  useEffect(() => {
    setStudyTab("words");
    setPhase("study");
    setQuestions([]);
    setQIdx(0);
    setSelectedOption(null);
    setTypedAnswer("");
    setAnswerState("idle");
    setScore(0);
    setEarnedXp(0);
  }, [id, lang]);

  const wordCount = data?.words.length ?? 0;
  const sentenceCount = data?.sentences.length ?? 0;

  const displayTitle = useMemo(() => {
    if (!data) return "اختبار القصة";
    return data.arabicTitle || data.title || "اختبار القصة";
  }, [data]);

  const startQuiz = () => {
    if (!data || data.words.length < 2) return;
    const built = buildQuizQuestions(data);
    setQuestions(built);
    setQIdx(0);
    setScore(0);
    setSelectedOption(null);
    setTypedAnswer("");
    setAnswerState("idle");
    setPhase("quiz");
  };

  const currentQ = questions[qIdx];

  const speakPrompt = (text: string, _isSentence?: boolean, key?: string) => {
    playAudio(text, { lang, key });
  };

  const submitAnswer = (correct: boolean, choice?: string) => {
    if (answerState !== "idle" || !currentQ) return;
    if (choice !== undefined) setSelectedOption(choice);
    setAnswerState(correct ? "correct" : "wrong");
    if (correct) setScore((s) => s + 1);
    speakPrompt(currentQ.audioText, currentQ.isSentence, `sq-${currentQ.id}`);
  };

  const handleDontKnow = () => {
    if (answerState !== "idle" || !currentQ) return;
    setSelectedOption(null);
    setAnswerState("idk");
    speakPrompt(currentQ.audioText, currentQ.isSentence, `sq-idk-${currentQ.id}`);
  };

  const handleNext = () => {
    if (qIdx + 1 >= questions.length) {
      saveStoryPathQuizResult(id, lang, score, questions.length, wordCount);
      const stars =
        questions.length > 0
          ? score / questions.length >= 0.9
            ? 3
            : score / questions.length >= 0.65
              ? 2
              : 1
          : 1;
      const xpGain = Math.max(20, score * 4 + stars * 15);
      setEarnedXp(xpGain);
      recordGoalActivity(
        lang,
        { xp: xpGain, stories: 1, words: wordCount },
        `story-quiz:${id}:${new Date().toISOString().slice(0, 10)}`,
      );
      recordStudyActivity(lang);
      emitNiEvent("stage_complete", displayTitle);
      setPhase("done");
      return;
    }
    setQIdx((i) => i + 1);
    setSelectedOption(null);
    setTypedAnswer("");
    setAnswerState("idle");
  };

  const pct =
    questions.length > 0
      ? Math.round(((qIdx + (answerState !== "idle" ? 1 : 0)) / questions.length) * 100)
      : 0;
  const finalStars =
    questions.length > 0
      ? score / questions.length >= 0.9
        ? 3
        : score / questions.length >= 0.65
          ? 2
          : 1
      : 1;

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-24 pt-5 sm:px-5">
      <header className="flex items-center justify-between gap-2.5">
        <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
          <Link to="/stories-path" aria-label="رجوع إلى مسار القصص">
            <ChevronRight className="size-4" />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-base font-extrabold leading-tight">
            {displayTitle}
          </h1>
          <p className="truncate text-[11px] text-muted-foreground">
            {langInfo.flag} {langName} · 30 كلمة ثابتة وجمل القصة
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="h-9 shrink-0 gap-1 rounded-xl px-2.5 text-xs">
          <Link to={`/story/${id}?from=story-path`}>
            <BookOpen className="size-3.5" />
            <span>اقرأ</span>
          </Link>
        </Button>
      </header>

      {quizQuery.isPending ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <LoaderCircle className="size-8 animate-spin text-primary" />
          <p className="mt-3 text-sm font-bold text-foreground">
            جارِ تجهيز 30 كلمة وجمل القصة…
          </p>
          <p className="mt-1 text-xs text-muted-foreground">لحظات وتكون جاهزة فوراً</p>
        </div>
      ) : quizQuery.isError || !data ? (
        <div className="surface mt-6 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-bold text-destructive">تعذر تحميل أسئلة القصة حالياً</p>
          <div className="flex justify-center gap-2">
            <Button
              type="button"
              onClick={() => void quizQuery.refetch()}
              className="rounded-xl text-xs font-bold"
            >
              إعادة المحاولة
            </Button>
            <Button asChild variant="secondary" className="rounded-xl text-xs font-bold">
              <Link to="/stories-path">مسار القصص</Link>
            </Button>
          </div>
        </div>
      ) : phase === "study" ? (
        <div className="mt-4 space-y-4">
          {/* Top Start Card */}
          <section className="surface rounded-2xl border border-primary/25 bg-primary/[0.04] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-foreground">
                  <Sparkles className="size-4 text-primary" />
                  <span>شرح اختياري قبل الاختبار</span>
                </h2>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  راجع {wordCount} كلمة ثابتة مع نطقها وجمل القصة المترجمة قبل البدء، أو ادخل إلى الاختبار مباشرة الآن.
                </p>
              </div>
            </div>

            <Button
              type="button"
              onClick={startQuiz}
              disabled={wordCount < 2}
              className="h-12 w-full gap-2 rounded-2xl text-sm font-extrabold shadow-sm"
            >
              <PlayCircle className="size-4" />
              <span>
                ابدأ الاختبار الآن ({wordCount} كلمة{sentenceCount >= 2 ? ` + ${Math.min(6, sentenceCount)} جمل` : ""})
              </span>
            </Button>
          </section>

          {/* Study Tabs: 30 Words vs Story Sentences */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1">
            <button
              type="button"
              onClick={() => setStudyTab("words")}
              className={cn(
                "flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition",
                studyTab === "words"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <BookOpen className="size-3.5" />
              <span>المفردات ({wordCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setStudyTab("sentences")}
              className={cn(
                "flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition",
                studyTab === "sentences"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <MessageSquareText className="size-3.5" />
              <span>جمل القصة ({sentenceCount})</span>
            </button>
          </div>

          {studyTab === "words" ? (
            <ul className="space-y-2.5">
              {data.words.map((card, idx) => (
                <li
                  key={`${card.word}-${idx}`}
                  className="surface rounded-2xl border border-border/70 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-muted text-[10px] font-bold text-muted-foreground tabular-nums">
                          {idx + 1}
                        </span>
                        <span
                          dir={isTargetRtl ? "rtl" : "ltr"}
                          className="text-base font-extrabold text-foreground"
                        >
                          {card.word}
                        </span>
                        {card.pron && (
                          <span dir="auto" data-no-ui-translate="true" className="text-[11px] font-semibold text-primary">
                            {card.pron}
                          </span>
                        )}
                      </div>
                      <p dir="auto" className="ps-7 text-xs font-bold text-muted-foreground">
                        {card.meaning}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={`استمع إلى ${card.word}`}
                        onClick={() =>
                          playAudio(card.word, { lang, key: `sv-${card.word}` })
                        }
                        className="grid size-9 place-items-center rounded-full bg-secondary text-foreground transition hover:bg-primary hover:text-primary-foreground"
                      >
                        <Volume2 className="size-4" />
                      </button>
                      <MarkDifficultButton
                        size="sm"
                        item={{
                          kind: "word",
                          target: card.word,
                          meaningAr: card.meaning,
                          pron: card.pron,
                          lang,
                          sourceType: "story",
                          sourceLabelAr: `مسار القصص: ${displayTitle}`,
                          sourceUrl: `/story/${id}`,
                        }}
                      />
                    </div>
                  </div>

                  {(() => {
                    const list =
                      Array.isArray(card.examples) && card.examples.length > 0
                        ? card.examples.slice(0, 2)
                        : card.context && card.context.length <= 105
                          ? [{ target: card.context, arabic: card.contextArabic }]
                          : [];
                    if (list.length === 0) return null;
                    return (
                      <div className="space-y-1.5 pt-0.5">
                        {list.map((ex, exIdx) => (
                          <div
                            key={`${idx}-ex-${exIdx}`}
                            className="rounded-xl border border-border/50 bg-muted/55 px-3 py-2 text-[11.5px] space-y-0.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p
                                dir={isTargetRtl ? "rtl" : "ltr"}
                                className="min-w-0 flex-1 font-bold leading-snug text-foreground"
                              >
                                {ex.target}
                              </p>
                              <button
                                type="button"
                                aria-label="استمع إلى المثال"
                                onClick={() =>
                                  playAudio(ex.target, { lang, key: `svc-${idx}-${exIdx}` })
                                }
                                className="grid size-6 shrink-0 place-items-center rounded-full bg-background text-primary hover:bg-primary hover:text-primary-foreground"
                              >
                                <Volume2 className="size-3" />
                              </button>
                            </div>
                            {ex.arabic && (
                              <p dir="auto" className="text-[11px] leading-snug text-muted-foreground">
                                {ex.arabic}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </li>
              ))}
            </ul>
          ) : (
            <ul className="space-y-2.5">
              {data.sentences.length === 0 ? (
                <li className="surface rounded-2xl p-6 text-center text-xs text-muted-foreground">
                  لا توجد جمل متاحة حالياً لهذه القصة
                </li>
              ) : (
                data.sentences.map((sent, idx) => (
                  <li
                    key={idx}
                    className="surface rounded-2xl border border-border/70 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <p
                        dir={isTargetRtl ? "rtl" : "ltr"}
                        className="min-w-0 flex-1 text-sm font-bold leading-relaxed text-foreground"
                      >
                        {sent.target}
                      </p>
                      <button
                        type="button"
                        aria-label="استمع إلى الجملة"
                        onClick={() =>
                          playAudio(sent.target, { lang, key: `sent-study-${idx}` })
                        }
                        className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-foreground transition hover:bg-primary hover:text-primary-foreground"
                      >
                        <Volume2 className="size-4" />
                      </button>
                    </div>
                    {sent.pron && (
                      <p dir="auto" data-no-ui-translate="true" className="text-[11px] font-medium text-primary/90">
                        {sent.pron}
                      </p>
                    )}
                    <p dir="auto" className="text-xs font-semibold text-muted-foreground leading-relaxed">
                      {sent.arabic}
                    </p>
                  </li>
                ))
              )}
            </ul>
          )}

          {/* Bottom floating-style CTA after reading explanations */}
          <div className="pt-2">
            <Button
              type="button"
              onClick={startQuiz}
              disabled={wordCount < 2}
              className="h-12 w-full gap-2 rounded-2xl text-sm font-extrabold"
            >
              <PlayCircle className="size-4" />
              <span>جاهز؟ ابدأ الاختبار الآن</span>
            </Button>
          </div>
        </div>
      ) : phase === "quiz" && currentQ ? (
        <div className="mt-4 space-y-4">
          {/* Progress */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground tabular-nums">
              <span>
                السؤال {qIdx + 1} من {questions.length}
              </span>
              <span className="text-primary">النقاط: {score}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <section className="surface rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[10.5px] font-bold text-primary">
                {currentQ.kind === "write" && <Keyboard className="size-3" />}
                {currentQ.kind === "sentence_to_ar" && <MessageSquareText className="size-3" />}
                {currentQ.kind === "sentence_to_ar"
                  ? "ما معنى هذه الجملة من القصة؟"
                  : currentQ.kind === "target_to_ar"
                    ? "ما معنى هذه الكلمة؟"
                    : currentQ.kind === "ar_to_target"
                      ? `اختر الكلمة الصحيحة (${langName})`
                      : `اكتب الكلمة (${langName})`}
              </span>
              <MarkDifficultButton
                size="sm"
                item={{
                  kind: currentQ.isSentence ? "sentence" : "word",
                  target: currentQ.audioText,
                  meaningAr:
                    currentQ.kind === "target_to_ar" || currentQ.kind === "sentence_to_ar"
                      ? currentQ.correct
                      : currentQ.prompt,
                  pron: currentQ.pron,
                  lang,
                  sourceType: "story",
                  sourceLabelAr: `مسار القصص: ${displayTitle}`,
                  sourceUrl: `/story/${id}`,
                }}
              />
            </div>

            <div className="text-center space-y-2">

              <p
                dir={
                  currentQ.kind === "target_to_ar" || currentQ.kind === "sentence_to_ar"
                    ? isTargetRtl
                      ? "rtl"
                      : "ltr"
                    : "auto"
                }
                className={cn(
                  "break-words font-display font-extrabold text-foreground",
                  currentQ.isSentence ? "text-base leading-relaxed sm:text-lg" : "text-2xl",
                )}
              >
                {currentQ.prompt}
              </p>

              {currentQ.subContext &&
                currentQ.kind === "target_to_ar" &&
                currentQ.subContext.length <= 95 && (
                  <p
                    dir={isTargetRtl ? "rtl" : "ltr"}
                    className="mx-auto max-w-md rounded-xl bg-muted/60 px-3 py-1.5 text-xs font-medium leading-snug text-muted-foreground"
                  >
                    {currentQ.subContext}
                  </p>
                )}

              {(currentQ.kind === "target_to_ar" || currentQ.kind === "sentence_to_ar") && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    speakPrompt(currentQ.audioText, currentQ.isSentence, `sq-p-${currentQ.id}`)
                  }
                  className="h-8 gap-1.5 rounded-xl px-3 text-xs font-bold"
                >
                  <Volume2 className="size-3.5" />
                  <span>{currentQ.isSentence ? "استمع للجملة" : "استمع للنطق"}</span>
                </Button>
              )}
            </div>

            {currentQ.kind === "write" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ok =
                    normalizeStoryQuizInput(typedAnswer) ===
                    normalizeStoryQuizInput(currentQ.correct);
                  submitAnswer(ok);
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  value={typedAnswer}
                  onChange={(e) => setTypedAnswer(e.target.value)}
                  disabled={answerState !== "idle"}
                  dir={isTargetRtl ? "rtl" : "ltr"}
                  placeholder="اكتب الكلمة هنا…"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className="h-12 w-full rounded-2xl border border-border bg-background px-4 text-center text-base font-bold outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                {answerState === "idle" && (
                  <Button
                    type="submit"
                    disabled={!typedAnswer.trim()}
                    className="h-11 w-full rounded-2xl text-sm font-bold"
                  >
                    تحقق
                  </Button>
                )}
              </form>
            ) : (
              <div
                className={cn(
                  "grid gap-2",
                  currentQ.isSentence ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2",
                )}
              >
                {currentQ.options.map((opt) => {
                  const isCorrect = opt === currentQ.correct;
                  const isPicked = opt === selectedOption;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answerState !== "idle"}
                      onClick={() => submitAnswer(isCorrect, opt)}
                      dir={
                        currentQ.kind === "ar_to_target"
                          ? isTargetRtl
                            ? "rtl"
                            : "ltr"
                          : "auto"
                      }
                      className={cn(
                        "min-h-[52px] rounded-2xl border px-4 py-3 text-sm font-bold leading-relaxed transition active:scale-[0.99]",
                        currentQ.isSentence ? "text-right" : "text-center",
                        answerState === "idle"
                          ? "border-border bg-background hover:border-primary/60 hover:bg-primary/5"
                          : isCorrect
                            ? "border-success bg-success/15 text-success"
                            : isPicked
                              ? "border-destructive bg-destructive/15 text-destructive"
                              : "border-border bg-muted/40 opacity-60",
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {answerState === "idle" && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={handleDontKnow}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-dashed border-border px-3.5 text-xs font-bold text-muted-foreground transition hover:border-primary/50 hover:text-foreground"
                >
                  <HelpCircle className="size-3.5" />
                  <span>لا أعلم</span>
                </button>
              </div>
            )}

            {answerState !== "idle" && (
              <div
                className={cn(
                  "flex items-center justify-between gap-2 rounded-2xl p-3 text-xs font-bold",
                  answerState === "correct"
                    ? "bg-success/15 text-success"
                    : answerState === "idk"
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "bg-destructive/15 text-destructive",
                )}
              >
                <div className="flex min-w-0 items-center gap-2">
                  {answerState === "correct" ? (
                    <CheckCircle2 className="size-4 shrink-0" />
                  ) : answerState === "idk" ? (
                    <HelpCircle className="size-4 shrink-0" />
                  ) : (
                    <XCircle className="size-4 shrink-0" />
                  )}
                  <span className="truncate">
                    {answerState === "correct"
                      ? "إجابة ممتازة! +4 XP"
                      : answerState === "idk"
                        ? `تعلّمها الآن: ${currentQ.correct}`
                        : `الإجابة الصحيحة: ${currentQ.correct}`}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleNext}
                  className="h-9 shrink-0 gap-1 rounded-xl px-4 text-xs font-bold"
                >
                  <span>{qIdx + 1 >= questions.length ? "النتيجة" : "التالي"}</span>
                  <ArrowLeft className="size-3.5" />
                </Button>
              </div>
            )}
          </section>
        </div>
      ) : (
        <section className="surface mt-6 rounded-3xl p-6 text-center space-y-4">
          <div className="flex items-center justify-center gap-1.5">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={cn(
                  "size-9",
                  s <= finalStars ? "fill-amber-400 text-amber-500" : "text-muted",
                )}
              />
            ))}
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-extrabold text-foreground">
              {score} / {questions.length}
            </h2>
            <div className="flex items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
                <Sparkles className="size-3.5" />
                +{earnedXp || Math.max(20, score * 4 + finalStars * 15)} XP
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-3 py-1 text-xs font-extrabold text-primary tabular-nums">
                <Star className="size-3.5 fill-current" />
                {finalStars} / 3 نجوم
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              أكملت اختبار القصة بنجاح ({wordCount} كلمة وجمل القصة)، ويمكنك الآن فتح قصة جديدة في مسار القصص!
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={startQuiz}
              className="h-11 gap-1.5 rounded-xl px-4 text-xs font-bold"
            >
              <RotateCcw className="size-4" />
              <span>إعادة الاختبار</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPhase("study")}
              className="h-11 gap-1.5 rounded-xl px-4 text-xs font-bold"
            >
              <BookOpen className="size-4" />
              <span>الشرح والمفردات</span>
            </Button>
            <Button asChild className="h-11 gap-1.5 rounded-xl px-4 text-xs font-bold">
              <Link to="/stories-path">
                <span>مسار القصص</span>
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
          </div>
        </section>
      )}
    </main>
  );
}
