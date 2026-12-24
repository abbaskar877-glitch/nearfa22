import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Keyboard,
  LoaderCircle,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  XCircle,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { Button } from "../components/ui/button";
import {
  getLangInfo,
  getLocalizedLangName,
  playVocabularyAudio,
  usePrefs,
} from "../lib/prefs";
import { storyQuery, type WordLookupResponse } from "../lib/queries";
import { RTL_LANGS } from "../lib/questions";
import {
  extractStoryKeyWordCandidates,
  normalizeStoryQuizInput,
  recommendWordCountForStory,
  saveStoryPathQuizResult,
} from "../lib/storyPath";
import { cn } from "../lib/utils";

interface StoryVocabCard {
  word: string;
  context: string;
  meaning: string;
  pron: string;
}

type QuizKind = "target_to_ar" | "ar_to_target" | "write";

interface StoryQuizQuestion {
  id: string;
  kind: QuizKind;
  prompt: string;
  pron?: string;
  correct: string;
  audioText: string;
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

async function fetchWordMeaning(
  word: string,
  lang: string,
  uiLang: string,
  context: string,
): Promise<WordLookupResponse> {
  const qs = new URLSearchParams({ lang, word, uiLang });
  if (context) qs.set("context", context.slice(0, 220));
  const res = await fetch(`/api/word-lookup?${qs.toString()}`);
  if (!res.ok) throw new Error("lookup failed");
  return (await res.json()) as WordLookupResponse;
}

function buildQuestionsFromVocab(cards: StoryVocabCard[]): StoryQuizQuestion[] {
  if (cards.length === 0) return [];
  const list = shuffle(cards);
  return list.map((item, idx) => {
    const kind: QuizKind =
      idx % 4 === 2 ? "write" : idx % 2 === 0 ? "target_to_ar" : "ar_to_target";

    if (kind === "target_to_ar") {
      const distractors = shuffle(
        cards.filter((c) => c.word.toLowerCase() !== item.word.toLowerCase() && c.meaning !== item.meaning),
      )
        .slice(0, 3)
        .map((c) => c.meaning);
      return {
        id: `${item.word}-${idx}`,
        kind,
        prompt: item.word,
        pron: item.pron,
        correct: item.meaning,
        audioText: item.word,
        options: shuffle([item.meaning, ...distractors]),
      };
    }

    if (kind === "ar_to_target") {
      const distractors = shuffle(
        cards.filter((c) => c.word.toLowerCase() !== item.word.toLowerCase()),
      )
        .slice(0, 3)
        .map((c) => c.word);
      return {
        id: `${item.word}-${idx}`,
        kind,
        prompt: item.meaning,
        correct: item.word,
        audioText: item.word,
        options: shuffle([item.word, ...distractors]),
      };
    }

    return {
      id: `${item.word}-${idx}`,
      kind: "write",
      prompt: item.meaning,
      pron: item.pron,
      correct: item.word,
      audioText: item.word,
      options: [],
    };
  });
}

export function StoryQuizPage() {
  const { id = "" } = useParams();
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const uiLang = prefs.uiLang || "ar";
  const langInfo = getLangInfo(lang);
  const langName = getLocalizedLangName(lang, uiLang);
  const isTargetRtl = RTL_LANGS.has(lang);

  const query = useQuery(storyQuery(lang, id));
  const story = query.data;

  const [targetWordCount, setTargetWordCount] = useState<10 | 20 | 30 | null>(null);
  const recommendedCount = useMemo(
    () => recommendWordCountForStory(story?.version.wordCount ?? 150),
    [story?.version.wordCount],
  );
  const wordLimit = targetWordCount ?? recommendedCount;

  const [phase, setPhase] = useState<"vocab" | "quiz" | "done">("vocab");
  const [vocabCards, setVocabCards] = useState<StoryVocabCard[]>([]);
  const [loadingVocab, setLoadingVocab] = useState(false);

  const [questions, setQuestions] = useState<StoryQuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [answerState, setAnswerState] = useState<"idle" | "correct" | "wrong">("idle");
  const [score, setScore] = useState(0);

  const candidates = useMemo(() => {
    if (!story) return [];
    return extractStoryKeyWordCandidates(story.version.lines ?? [], lang, wordLimit);
  }, [story, lang, wordLimit]);

  useEffect(() => {
    if (!story || candidates.length === 0) return;
    let cancelled = false;
    setLoadingVocab(true);
    setVocabCards([]);
    setPhase("vocab");

    (async () => {
      const results: StoryVocabCard[] = [];
      const batchSize = 5;
      for (let i = 0; i < candidates.length; i += batchSize) {
        if (cancelled) return;
        const batch = candidates.slice(i, i + batchSize);
        const settled = await Promise.all(
          batch.map(async (c) => {
            try {
              const info = await fetchWordMeaning(c.word, lang, uiLang, c.context);
              const meaning = (info.meaning || "").trim();
              if (!meaning || meaning.toLowerCase() === c.word.toLowerCase()) {
                return null;
              }
              return {
                word: c.word,
                context: c.context,
                meaning,
                pron: info.pron || "",
              };
            } catch {
              return null;
            }
          }),
        );
        for (const item of settled) {
          if (item) results.push(item);
        }
        if (!cancelled) {
          setVocabCards([...results]);
        }
      }
      if (!cancelled) {
        setLoadingVocab(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [story, candidates, lang, uiLang]);

  const startQuiz = () => {
    if (vocabCards.length < 2) {
      toast.error("انتظر لحظة حتى تجهز كلمات القصة");
      return;
    }
    const built = buildQuestionsFromVocab(vocabCards);
    setQuestions(built);
    setQIdx(0);
    setScore(0);
    setSelectedOption(null);
    setTypedAnswer("");
    setAnswerState("idle");
    setPhase("quiz");
  };

  const currentQ = questions[qIdx];

  const submitAnswer = (correct: boolean, choice?: string) => {
    if (answerState !== "idle" || !currentQ) return;
    if (choice !== undefined) setSelectedOption(choice);
    setAnswerState(correct ? "correct" : "wrong");
    if (correct) setScore((s) => s + 1);
    playVocabularyAudio(currentQ.audioText, lang, { key: `sq-${currentQ.id}` });
  };

  const handleNext = () => {
    if (qIdx + 1 >= questions.length) {
      const finalScore = score;
      saveStoryPathQuizResult(id, lang, finalScore, questions.length, vocabCards.length);
      setPhase("done");
      return;
    }
    setQIdx((i) => i + 1);
    setSelectedOption(null);
    setTypedAnswer("");
    setAnswerState("idle");
  };

  const pct = questions.length > 0 ? Math.round(((qIdx + (answerState !== "idle" ? 1 : 0)) / questions.length) * 100) : 0;
  const finalStars =
    questions.length > 0
      ? score / questions.length >= 0.9
        ? 3
        : score / questions.length >= 0.65
          ? 2
          : 1
      : 1;

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-20 pt-5 sm:px-5">
      <header className="flex items-center justify-between gap-2.5">
        <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
          <Link to="/stories-path" aria-label="رجوع إلى مسار القصص">
            <ChevronRight className="size-4" />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-base font-extrabold leading-tight">
            {story ? story.arabic.title || story.version.title : "اختبار القصة"}
          </h1>
          <p className="truncate text-[11px] text-muted-foreground">
            {langInfo.flag} {langName} · مفردات القصة واختبار تفاعلي
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="h-9 shrink-0 gap-1 rounded-xl px-2.5 text-xs">
          <Link to={`/story/${id}?from=story-path`}>
            <BookOpen className="size-3.5" />
            <span>القصة</span>
          </Link>
        </Button>
      </header>

      {query.isPending ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <LoaderCircle className="size-7 animate-spin text-primary" />
          <p className="mt-3 text-sm font-medium text-muted-foreground">جارِ تجهيز القصة وأهم كلماتها…</p>
        </div>
      ) : query.isError || !story ? (
        <div className="surface mt-6 rounded-2xl p-6 text-center">
          <p className="text-sm font-bold text-destructive">تعذر تحميل القصة</p>
          <Button asChild variant="secondary" className="mt-3 rounded-xl text-xs">
            <Link to="/stories-path">العودة إلى مسار القصص</Link>
          </Button>
        </div>
      ) : phase === "vocab" ? (
        <div className="mt-4 space-y-4">
          {/* Word Count Selector (10 / 20 / 30) */}
          <section className="surface rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-foreground">
                  شرح اختياري لأهم مفردات القصة
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  اختر عدد الكلمات المستخرجة من القصة ثم ابدأ الاختبار مباشرة
                </p>
              </div>
              <Sparkles className="size-5 shrink-0 text-primary" />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {([10, 20, 30] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setTargetWordCount(cnt)}
                  className={cn(
                    "h-10 rounded-xl border text-xs font-extrabold transition",
                    wordLimit === cnt
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-muted/60 text-foreground hover:bg-muted",
                  )}
                >
                  {cnt} كلمة
                </button>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                onClick={startQuiz}
                disabled={vocabCards.length < 2}
                className="h-11 flex-1 gap-1.5 rounded-xl text-xs font-extrabold"
              >
                <PlayCircle className="size-4" />
                <span>
                  {vocabCards.length < 2
                    ? "جارِ تحضير الكلمات…"
                    : `ابدأ الاختبار (${vocabCards.length} سؤال)`}
                </span>
              </Button>
            </div>
          </section>

          {/* Optional Vocabulary List */}
          <section className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-bold text-muted-foreground">
                الكلمات المستخرجة ({vocabCards.length})
              </h3>
              {loadingVocab && (
                <span className="inline-flex items-center gap-1 text-[11px] text-primary">
                  <LoaderCircle className="size-3 animate-spin" />
                  جارِ جلب المعاني…
                </span>
              )}
            </div>

            <ul className="space-y-2">
              {vocabCards.map((card, idx) => (
                <li
                  key={`${card.word}-${idx}`}
                  className="surface flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span dir={isTargetRtl ? "rtl" : "ltr"} className="text-sm font-extrabold text-foreground">
                        {card.word}
                      </span>
                      {card.pron && (
                        <span dir="auto" className="text-[11px] text-primary">
                          {card.pron}
                        </span>
                      )}
                    </div>
                    <p dir="auto" className="text-xs font-semibold text-muted-foreground">
                      {card.meaning}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`استمع إلى ${card.word}`}
                      onClick={() => playVocabularyAudio(card.word, lang, { key: `sv-${card.word}` })}
                      className="grid size-8 place-items-center rounded-full bg-secondary text-foreground transition hover:bg-primary hover:text-primary-foreground"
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
                        sourceLabelAr: `مسار القصص: ${story.arabic.title || story.version.title}`,
                        sourceUrl: `/story/${id}`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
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
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <section className="surface rounded-3xl p-5 space-y-4">
            <div className="text-center space-y-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[10.5px] font-bold text-primary">
                {currentQ.kind === "write" && <Keyboard className="size-3" />}
                {currentQ.kind === "target_to_ar"
                  ? "ما معنى هذه الكلمة؟"
                  : currentQ.kind === "ar_to_target"
                    ? `اختر الكلمة الصحيحة (${langName})`
                    : `اكتب الكلمة (${langName})`}
              </span>

              <p
                dir={currentQ.kind === "target_to_ar" ? (isTargetRtl ? "rtl" : "ltr") : "auto"}
                className="break-words font-display text-2xl font-extrabold text-foreground"
              >
                {currentQ.prompt}
              </p>

              {currentQ.kind === "target_to_ar" && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => playVocabularyAudio(currentQ.audioText, lang, { key: `sq-p-${currentQ.id}` })}
                  className="h-8 gap-1.5 rounded-xl px-3 text-xs"
                >
                  <Volume2 className="size-3.5" />
                  <span>استمع للنطق</span>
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
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {currentQ.options.map((opt) => {
                  const isCorrect = opt === currentQ.correct;
                  const isPicked = opt === selectedOption;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answerState !== "idle"}
                      onClick={() => submitAnswer(isCorrect, opt)}
                      dir={currentQ.kind === "ar_to_target" ? (isTargetRtl ? "rtl" : "ltr") : "auto"}
                      className={cn(
                        "min-h-[52px] rounded-2xl border px-4 py-3 text-sm font-bold transition active:scale-[0.99]",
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

            {answerState !== "idle" && (
              <div
                className={cn(
                  "flex items-center justify-between gap-2 rounded-2xl p-3 text-xs font-bold",
                  answerState === "correct"
                    ? "bg-success/15 text-success"
                    : "bg-destructive/15 text-destructive",
                )}
              >
                <div className="flex items-center gap-2">
                  {answerState === "correct" ? (
                    <CheckCircle2 className="size-4 shrink-0" />
                  ) : (
                    <XCircle className="size-4 shrink-0" />
                  )}
                  <span>
                    {answerState === "correct"
                      ? "إجابة ممتازة!"
                      : `الإجابة الصحيحة: ${currentQ.correct}`}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleNext}
                  className="h-9 gap-1 rounded-xl px-4 text-xs font-bold"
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
          <div>
            <h2 className="font-display text-2xl font-extrabold text-foreground">
              {score} / {questions.length}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              أنهيت اختبار كلمات القصة بنجاح وحُفظت نتيجتك في مسار القصص.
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
              onClick={() => setPhase("vocab")}
              className="h-11 gap-1.5 rounded-xl px-4 text-xs font-bold"
            >
              <BookOpen className="size-4" />
              <span>مراجعة المفردات</span>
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
