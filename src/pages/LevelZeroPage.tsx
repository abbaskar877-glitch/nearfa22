import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Headphones,
  Layers,
  List,
  LoaderCircle,
  PenTool,
  Play,
  RotateCcw,
  Search,
  Snail,
  Sparkles,
  Square,
  Star,
  Volume2,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { Button } from "../components/ui/button";
import { emitNiEvent } from "../lib/niCompanion";
import { useLocalizedLevelZeroData } from "../lib/langClient";
import {
  ALPHABET_BOARD,
  useLevelZeroProgress,
  type BeginnerWord,
} from "../lib/levelZero";
import { RTL_LANGS } from "../lib/questions";
import { useSelectedPathLevel } from "../lib/path";
import {
  replaySpeech,
  speak,
  speakSequence,
  stopAllSpeech,
  usePrefs,
  useSpeechPlayback,
} from "../lib/prefs";
import { cn } from "../lib/utils";

const UNIT_NUMBERS = [1, 2, 3, 4] as const;
type TabKind = "lessons" | "alphabet" | "words";
type WordViewMode = "list" | "cards";

export function LevelZeroPage() {
  const navigate = useNavigate();
  const [prefs] = usePrefs();
  const lang = prefs.active;

  const {
    alphabet: localizedAlphabet,
    words: localizedWordBank,
    lessons: localizedLessons,
    categories: wordCategories,
    isLocalizing,
  } = useLocalizedLevelZeroData(lang, prefs.uiLang);

  const {
    progress,
    completedCount,
    totalCount,
    setLetterSpeakMode,
    toggleMasteredWord,
  } = useLevelZeroProgress(lang);
  const [, setPickedLevel] = useSelectedPathLevel(lang);
  const speech = useSpeechPlayback();

  const isRtlTarget = RTL_LANGS.has(lang);
  const targetDir = isRtlTarget ? "rtl" : "ltr";

  const [tab, setTab] = useState<TabKind>("lessons");
  const [selectedUpper, setSelectedUpper] = useState(
    () => localizedAlphabet[0]?.upper ?? ALPHABET_BOARD[0].upper,
  );
  useEffect(() => {
    setSelectedUpper(localizedAlphabet[0]?.upper ?? ALPHABET_BOARD[0].upper);
    setSelectedWordIdx(0);
    setEarQuiz(null);
  }, [lang, localizedAlphabet]);
  const selectedLetter =
    localizedAlphabet.find((e) => e.upper === selectedUpper) ?? localizedAlphabet[0];
  const [selectedWordIdx, setSelectedWordIdx] = useState(0);

  // Ear trainer state for alphabet tab
  const [earQuiz, setEarQuiz] = useState<{
    target: string;
    options: string[];
    picked: string | null;
    streak: number;
  } | null>(null);

  // Word bank filter & organization state
  const [wordCat, setWordCat] = useState<"all" | BeginnerWord["category"]>("all");
  const [browseAllFlat, setBrowseAllFlat] = useState(false);
  const [wordViewMode, setWordViewMode] = useState<WordViewMode>("list");
  const [wordSearch, setWordSearch] = useState("");
  const [onlyMastered, setOnlyMastered] = useState<"all" | "saved" | "todo">("all");
  const [flashIdx, setFlashIdx] = useState(0);
  const [flashRevealed, setFlashRevealed] = useState(false);

  const [miniQuiz, setMiniQuiz] = useState<{
    items: BeginnerWord[];
    idx: number;
    options: string[];
    picked: string | null;
    score: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, []);

  const pct = Math.round((completedCount / totalCount) * 100);
  const completedSet = new Set(progress.completedIds);
  const masteredSet = useMemo(() => new Set(progress.masteredWords), [progress.masteredWords]);
  const nextLesson =
    localizedLessons.find((l) => !completedSet.has(l.id)) ?? localizedLessons[0];

  const handleContinueNormal = () => {
    setPickedLevel(0);
    navigate("/learn");
  };

  const playSelectedLetter = (entry = selectedLetter, wordIdx = selectedWordIdx) => {
    const word = entry.words[wordIdx]?.en ?? entry.words[0].en;
    if (progress.letterSpeakMode === "letter_and_word") {
      speak(`${entry.upper}. ${word}`, lang, 0.88, `az-lw-${entry.upper}-${word}`);
    } else {
      speak(entry.upper, lang, 0.88, `az-l-${entry.upper}`);
    }
  };

  const startEarQuestion = (nextStreak = earQuiz?.streak ?? 0) => {
    const pool = [...localizedAlphabet];
    const targetEntry = pool[Math.floor(Math.random() * pool.length)];
    const distractors = pool
      .filter((e) => e.upper !== targetEntry.upper)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((e) => e.upper);
    const options = [targetEntry.upper, ...distractors].sort(() => Math.random() - 0.5);
    setEarQuiz({ target: targetEntry.upper, options, picked: null, streak: nextStreak });
    speak(targetEntry.upper, lang, 0.85, `ear-${targetEntry.upper}`);
  };

  const categoryStats = useMemo(() => {
    const map = new Map<string, { total: number; mastered: number }>();
    for (const w of localizedWordBank) {
      const curr = map.get(w.category) ?? { total: 0, mastered: 0 };
      curr.total += 1;
      if (masteredSet.has(w.id)) curr.mastered += 1;
      map.set(w.category, curr);
    }
    return map;
  }, [localizedWordBank, masteredSet]);

  const filteredWords = useMemo(() => {
    const q = wordSearch.trim().toLowerCase();
    return localizedWordBank.filter((w) => {
      if (wordCat !== "all" && w.category !== wordCat) return false;
      if (onlyMastered === "saved" && !masteredSet.has(w.id)) return false;
      if (onlyMastered === "todo" && masteredSet.has(w.id)) return false;
      if (!q) return true;
      return (
        w.en.toLowerCase().includes(q) ||
        (w.digit?.toLowerCase().includes(q) ?? false) ||
        (w.spelling?.toLowerCase().includes(q) ?? false) ||
        w.ar.toLowerCase().includes(q) ||
        w.phonetic.toLowerCase().includes(q) ||
        w.groupAr.toLowerCase().includes(q)
      );
    });
  }, [localizedWordBank, wordCat, wordSearch, onlyMastered, masteredSet]);

  // Group filtered words cleanly by sub-topic groupAr while preserving curated order
  const groupedWords = useMemo(() => {
    const groups: { titleAr: string; items: BeginnerWord[] }[] = [];
    const indexByTitle = new Map<string, number>();

    for (const w of filteredWords) {
      const title =
        wordCat === "all"
          ? `${wordCategories.find((c) => c.id === w.category)?.labelAr ?? ""} · ${w.groupAr}`
          : w.groupAr;
      const existingIdx = indexByTitle.get(title);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push(w);
      } else {
        indexByTitle.set(title, groups.length);
        groups.push({ titleAr: title, items: [w] });
      }
    }
    return groups;
  }, [filteredWords, wordCat, wordCategories]);

  const showDirectory =
    wordCat === "all" && !browseAllFlat && wordSearch.trim() === "" && onlyMastered === "all";

  const cleanForSpeech = (text: string) => text.replace(/\s*\([^)]*\)/g, "").trim();

  const startCategoryMiniQuiz = () => {
    const source = filteredWords.length >= 4 ? filteredWords : localizedWordBank;
    const chosen = [...source].sort(() => Math.random() - 0.5).slice(0, 8);
    const makeOptions = (item: BeginnerWord) => {
      const sameCategoryPool = localizedWordBank.filter(
        (w) => w.id !== item.id && w.category === item.category,
      );
      const fallbackPool = localizedWordBank.filter((w) => w.id !== item.id);
      const pool = sameCategoryPool.length >= 3 ? sameCategoryPool : fallbackPool;
      const others = pool
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((w) => w.ar);
      return [item.ar, ...others].sort(() => Math.random() - 0.5);
    };
    const first = chosen[0];
    setMiniQuiz({
      items: chosen,
      idx: 0,
      options: makeOptions(first),
      picked: null,
      score: 0,
    });
    speak(cleanForSpeech(first.en), lang, 0.88, `mq-${first.id}`);
  };

  const activeWordExample = selectedLetter.words[selectedWordIdx] ?? selectedLetter.words[0];
  const activeCatMeta = wordCategories.find((c) => c.id === wordCat);
  const safeFlashIdx = filteredWords.length ? Math.min(flashIdx, filteredWords.length - 1) : 0;
  const flashCard = filteredWords[safeFlashIdx];

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-24 pt-5">
      <header className="flex items-center gap-3">
        <Button asChild variant="secondary" size="icon" className="size-10 rounded-full shrink-0">
          <Link to="/learn" aria-label="رجوع إلى المسار">
            <ChevronRight />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium text-muted-foreground tabular-nums">
            مسار تأسيسي اختياري · {localizedWordBank.length} كلمة وتحية وجملة
          </p>
          <h1 className="text-xl font-bold leading-tight">المستوى صفر</h1>
        </div>
        <Link
          to="/review"
          aria-label="المراجعة"
          className="surface inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold"
        >
          <Brain className="size-3.5 text-primary" />
          <span>مراجعة</span>
        </Link>
        <span className="font-display text-xs font-semibold text-muted-foreground tabular-nums">
          {completedCount}/{totalCount}
        </span>
      </header>

      <section className="hero-card mt-4 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>من أول حرف حتى التحيات والقراءة وبناء الجمل</span>
          <span className="font-display tabular-nums">{pct}%</span>
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
          <div
            className="h-full rounded-full bg-bar transition-all duration-500"
            style={{ width: `${Math.max(4, pct)}%` }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
          <span>دروس مكتملة: {completedCount} من {totalCount}</span>
          <span>متقنة: {progress.masteredWords.length} من {localizedWordBank.length}</span>
        </div>

        {progress.graduated ? (
          <div className="mt-3 space-y-2">
            <p className="text-sm font-semibold">
              أتممت المستوى صفر بنجاح. أصبحت جاهزاً للدراسة الطبيعية.
            </p>
            <Button
              type="button"
              onClick={handleContinueNormal}
              className="h-10 w-full rounded-xl text-sm font-semibold gap-1.5"
            >
              <span>ابدأ الدراسة الطبيعية (A1)</span>
              <ArrowLeft className="size-4" />
            </Button>
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-2">
            <Button asChild className="h-10 flex-1 rounded-xl text-sm font-semibold gap-1.5">
              <Link to={`/level-zero/lesson/${nextLesson.id}`}>
                <Play className="size-4" />
                <span>
                  {completedCount > 0 ? `تابع: الدرس ${nextLesson.number}` : "ابدأ من الدرس الأول"}
                </span>
              </Link>
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleContinueNormal}
              className="h-10 rounded-xl px-3 text-xs font-medium whitespace-nowrap"
            >
              تخطي إلى A1
            </Button>
          </div>
        )}
      </section>

      {/* Main 3 Organized Tabs */}
      <nav
        aria-label="أقسام المستوى صفر"
        className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
      >
        <button
          type="button"
          onClick={() => setTab("lessons")}
          className={cn(
            "flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition whitespace-nowrap",
            tab === "lessons" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
          )}
        >
          <BookOpen className="size-3.5 shrink-0" />
          <span>الدروس ({totalCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("alphabet")}
          className={cn(
            "flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition whitespace-nowrap",
            tab === "alphabet" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
          )}
        >
          <Headphones className="size-3.5 shrink-0" />
          <span>
            {(
              {
                fa: "الحروف ا–ي",
                ja: "الحروف يابانية",
                zh: "الحروف والبينين",
                ko: "الحروف الكورية",
                es: "الحروف A–Ñ",
                ru: "الحروف الروسية",
                de: "الحروف الألمانية",
                tr: "الحروف التركية",
                it: "الحروف الإيطالية",
              } as Record<string, string>
            )[lang] ?? "الحروف A–Z"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab("words")}
          className={cn(
            "flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition whitespace-nowrap",
            tab === "words" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
          )}
        >
          <Sparkles className="size-3.5 shrink-0" />
          <span>الكلمات والتحيات</span>
        </button>
      </nav>

      {isLocalizing ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-muted-foreground">
          <LoaderCircle className="size-6 animate-spin text-primary" />
        </div>
      ) : (
        <>
      {/* TAB 1: Structured Lessons */}
      {tab === "lessons" && (
        <div className="mt-5 space-y-6">
          {UNIT_NUMBERS.map((uNum) => {
            const unitLessons = localizedLessons.filter((l) => l.unitNumber === uNum);
            const unitTitle = unitLessons[0]?.unitTitleAr ?? "";
            const doneInUnit = unitLessons.filter((l) => completedSet.has(l.id)).length;

            return (
              <section key={uNum} className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2 px-1">
                  <h2 className="text-xs font-semibold text-foreground">
                    الوحدة {uNum} · {unitTitle}
                  </h2>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {doneInUnit}/{unitLessons.length}
                  </span>
                </div>

                <div className="surface divide-y divide-border overflow-hidden rounded-2xl">
                  {unitLessons.map((lesson) => {
                    const isDone = completedSet.has(lesson.id);
                    const isNext = !isDone && lesson.id === nextLesson.id;

                    return (
                      <Link
                        key={lesson.id}
                        to={`/level-zero/lesson/${lesson.id}`}
                        className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-muted/40 active:bg-muted/60"
                      >
                        <span
                          className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-xl font-display text-sm font-bold tabular-nums",
                            isDone
                              ? "node-done"
                              : isNext
                                ? "node-current"
                                : "bg-secondary text-secondary-foreground",
                          )}
                        >
                          {isDone ? <Check className="size-4" strokeWidth={2.5} /> : lesson.number}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p dir="auto" className="text-sm font-semibold leading-snug">{lesson.titleAr}</p>
                          <p dir="auto" className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                            {lesson.subtitleAr}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-muted-foreground shrink-0">
                          {isDone ? "مراجعة" : "ابدأ"}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* TAB 2: Interactive A-Z Board + Letter-Only vs Letter+Word Choice + Ear Trainer */}
      {tab === "alphabet" && (
        <div className="mt-4 space-y-4">
          <section className="surface rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">خيار النطق عند لمس الحرف</span>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-0.5">
                <button
                  type="button"
                  onClick={() => setLetterSpeakMode("letter")}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-[11px] font-medium transition whitespace-nowrap",
                    progress.letterSpeakMode === "letter"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground",
                  )}
                >
                  نطق الحرف فقط
                </button>
                <button
                  type="button"
                  onClick={() => setLetterSpeakMode("letter_and_word")}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-[11px] font-medium transition whitespace-nowrap",
                    progress.letterSpeakMode === "letter_and_word"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground",
                  )}
                >
                  الحرف + الكلمة
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5" dir={targetDir}>
              {localizedAlphabet.map((item) => {
                const active = selectedLetter.upper === item.upper;
                const hasDistinctLower = item.lower && item.lower !== item.upper;
                return (
                  <button
                    key={item.upper}
                    type="button"
                    onClick={() => {
                      setSelectedUpper(item.upper);
                      setSelectedWordIdx(0);
                      playSelectedLetter(item, 0);
                    }}
                    className={cn(
                      "flex h-10 flex-col items-center justify-center rounded-xl border text-center transition active:scale-95",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background/60 hover:bg-muted",
                    )}
                  >
                    <span className="font-display text-sm font-bold leading-none">
                      {item.upper}
                      {hasDistinctLower && (
                        <span className="font-normal opacity-80">{item.lower}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-border pt-3 space-y-3">
              <div className="flex items-start gap-3">
                <span
                  dir={targetDir}
                  className="grid size-14 shrink-0 place-items-center rounded-2xl bg-secondary font-display text-2xl font-bold text-secondary-foreground"
                >
                  {selectedLetter.upper}
                  {selectedLetter.lower && selectedLetter.lower !== selectedLetter.upper
                    ? selectedLetter.lower
                    : ""}
                </span>
                <div className="min-w-0 flex-1">
                  <p dir="auto" className="text-sm font-bold">
                    الحرف {selectedLetter.upper} (<span dir="auto">{selectedLetter.nameAr}</span>) · صوته:{" "}
                    <span dir="auto">{selectedLetter.soundAr}</span>
                  </p>
                  <p dir="auto" className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {selectedLetter.tipAr}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    speak(selectedLetter.upper, lang, 0.88, `az-only-${selectedLetter.upper}`)
                  }
                  className="h-8 rounded-lg px-2.5 text-xs gap-1"
                >
                  <Volume2 className="size-3.5" />
                  <span>نطق الحرف ({selectedLetter.upper})</span>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    speak(
                      activeWordExample.en,
                      lang,
                      0.88,
                      `az-word-${activeWordExample.en}`,
                    )
                  }
                  className="h-8 rounded-lg px-2.5 text-xs gap-1"
                >
                  <Volume2 className="size-3.5" />
                  <span>نطق الكلمة ({activeWordExample.en})</span>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!speech.isPlaying}
                  onClick={stopAllSpeech}
                  className="h-8 rounded-lg px-2.5 text-xs gap-1"
                >
                  <Square className="size-3" />
                  <span>إيقاف</span>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => replaySpeech()}
                  className="h-8 rounded-lg px-2.5 text-xs gap-1"
                >
                  <RotateCcw className="size-3" />
                  <span>إعادة</span>
                </Button>

                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-lg px-2.5 text-xs gap-1"
                >
                  <Link
                    to={`/tracing?mode=letter&text=${encodeURIComponent(selectedLetter.upper.split("/")[0]?.trim() || selectedLetter.upper)}`}
                  >
                    <PenTool className="size-3" />
                    <span>تتبع الحرف</span>
                  </Link>
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                {selectedLetter.words.map((w, idx) => (
                  <button
                    key={w.en}
                    type="button"
                    onClick={() => {
                      setSelectedWordIdx(idx);
                      speak(w.en, lang, 0.88, `az-w-${w.en}`);
                    }}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-start transition active:scale-[0.98]",
                      selectedWordIdx === idx
                        ? "border-primary bg-primary/10"
                        : "border-border bg-background/50 hover:bg-muted/50",
                    )}
                  >
                    <div className="min-w-0">
                      <p
                        dir={targetDir}
                        className={cn("text-xs font-bold", isRtlTarget ? "text-right" : "text-left")}
                      >
                        {w.en}
                      </p>
                      <p dir="auto" className="text-[11px] text-muted-foreground truncate">
                        <span dir="auto">{w.ar}</span> · <span dir="auto">{w.phonetic}</span>
                      </p>
                    </div>
                    <Volume2 className="size-3.5 shrink-0 text-primary" />
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="surface rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">تحدي الأذن: خمّن الحرف من صوته</h2>
                <p className="text-[11px] text-muted-foreground">
                  يُشغّل صوت حرف واحد وتختار الحرف الصحيح لتقوية أذنك
                </p>
              </div>
              {earQuiz && (
                <span className="font-display text-xs font-bold text-primary tabular-nums">
                  {earQuiz.streak} متتالية
                </span>
              )}
            </div>

            {!earQuiz ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => startEarQuestion(0)}
                className="h-10 w-full rounded-xl text-xs font-semibold gap-1.5"
              >
                <Headphones className="size-4" />
                <span>ابدأ اختبار الحروف السمعي</span>
              </Button>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      speak(earQuiz.target, lang, 0.85, `ear-${earQuiz.target}`)
                    }
                    className="h-9 rounded-xl px-3 text-xs gap-1.5"
                  >
                    <Volume2 className="size-3.5" />
                    <span>اسمع الحرف</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!speech.isPlaying}
                    onClick={stopAllSpeech}
                    className="h-9 rounded-xl px-2.5 text-xs gap-1"
                  >
                    <Square className="size-3" />
                    <span>إيقاف</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      speak(earQuiz.target, lang, 0.85, `ear-${earQuiz.target}`)
                    }
                    className="h-9 rounded-xl px-2.5 text-xs gap-1"
                  >
                    <RotateCcw className="size-3" />
                    <span>إعادة</span>
                  </Button>
                </div>

                <div className="grid grid-cols-4 gap-2" dir={targetDir}>
                  {earQuiz.options.map((opt) => {
                    const isPicked = earQuiz.picked === opt;
                    const isRight = opt === earQuiz.target;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={earQuiz.picked !== null}
                        onClick={() => {
                          const ok = opt === earQuiz.target;
                          setEarQuiz((q) =>
                            q
                              ? {
                                  ...q,
                                  picked: opt,
                                  streak: ok ? q.streak + 1 : 0,
                                }
                              : q,
                          );
                        }}
                        className={cn(
                          "h-12 rounded-xl border-2 font-display text-lg font-bold transition",
                          earQuiz.picked !== null
                            ? isRight
                              ? "border-success bg-success/15 text-foreground"
                              : isPicked
                                ? "border-destructive bg-destructive/15 text-foreground"
                                : "border-border opacity-50"
                            : "border-border bg-card hover:bg-muted",
                        )}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {earQuiz.picked !== null && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs font-medium">
                      {earQuiz.picked === earQuiz.target
                        ? `ممتاز! الحرف الصحيح هو ${earQuiz.target}`
                        : `الصحيح هو ${earQuiz.target}`}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => startEarQuestion(earQuiz.streak)}
                      className="h-8 rounded-lg px-3 text-xs"
                    >
                      الحرف التالي
                    </Button>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: Organized Topic Directory -> Grouped Phrases/Words + Sequential Listen + Flashcards + Mini-Quiz */}
      {tab === "words" && (
        <div className="mt-4 space-y-3.5">
          {/* Global Search Box */}
          <div className="flex items-center gap-2 rounded-xl bg-muted px-3">
            <Search className="size-4 text-muted-foreground shrink-0" />
            <input
              value={wordSearch}
              onChange={(e) => {
                setWordSearch(e.target.value);
                setFlashIdx(0);
                setFlashRevealed(false);
              }}
              placeholder="ابحث عن تحية، كلمة، أو جملة..."
              className="h-10 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
            />
            {wordSearch && (
              <button
                type="button"
                aria-label="مسح البحث"
                onClick={() => setWordSearch("")}
                className="grid size-6 place-items-center rounded-full text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          {showDirectory ? (
            /* CLEAN TOPIC DIRECTORY VIEW */
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <div>
                  <h2 className="text-sm font-bold">دليل الأقسام والمواضيع</h2>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    {wordCategories.length - 1} قسماً منظماً · {localizedWordBank.length} كلمة وعبارة
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setBrowseAllFlat(true);
                    setWordViewMode("list");
                  }}
                  className="h-8 rounded-lg px-2.5 text-[11px] font-semibold"
                >
                  عرض الكل معاً
                </Button>
              </div>

              <div className="surface divide-y divide-border overflow-hidden rounded-2xl">
                {wordCategories.filter((c) => c.id !== "all").map((cat) => {
                  const stat = categoryStats.get(cat.id) ?? { total: 0, mastered: 0 };
                  const catPct = stat.total ? Math.round((stat.mastered / stat.total) * 100) : 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setWordCat(cat.id);
                        setBrowseAllFlat(false);
                        setMiniQuiz(null);
                        setFlashIdx(0);
                        setFlashRevealed(false);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition hover:bg-muted/40 active:bg-muted/60"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span dir="auto" className="text-sm font-bold">{cat.labelAr}</span>
                          <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                            {stat.total} عنصر · {stat.mastered} متقنة
                          </span>
                        </div>
                        <p dir="auto" className="text-[11px] text-muted-foreground truncate">
                          {cat.previewAr}
                        </p>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-foreground/10">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${catPct}%` }}
                          />
                        </div>
                      </div>
                      <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* SELECTED CATEGORY / SEARCH RESULTS VIEW */
            <div className="space-y-3">
              {/* Top Back + Active Category Title */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    stopAllSpeech();
                    setWordCat("all");
                    setBrowseAllFlat(false);
                    setWordSearch("");
                    setOnlyMastered("all");
                    setMiniQuiz(null);
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-secondary px-2.5 text-xs font-semibold text-secondary-foreground whitespace-nowrap"
                >
                  <ArrowRight className="size-3.5" />
                  <span>كل الأقسام</span>
                </button>
                <span className="text-xs font-bold truncate">
                  {wordCat === "all" ? "جميع الكلمات والتحيات" : activeCatMeta?.labelAr}
                </span>
                <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                  {filteredWords.length} عنصر
                </span>
              </div>

              {/* Quick Horizontal Topic Switcher */}
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                {wordCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setWordCat(cat.id);
                      if (cat.id === "all") setBrowseAllFlat(true);
                      setMiniQuiz(null);
                      setFlashIdx(0);
                      setFlashRevealed(false);
                    }}
                    className={cn(
                      "shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition whitespace-nowrap",
                      wordCat === cat.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {cat.labelAr}
                  </button>
                ))}
              </div>

              {/* Toolbar: View Mode + Mastery Filter */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
                  <button
                    type="button"
                    onClick={() => setWordViewMode("list")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition whitespace-nowrap",
                      wordViewMode === "list"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground",
                    )}
                  >
                    <List className="size-3" />
                    <span>قائمة منظّمة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWordViewMode("cards");
                      setFlashIdx(0);
                      setFlashRevealed(false);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition whitespace-nowrap",
                      wordViewMode === "cards"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground",
                    )}
                  >
                    <Layers className="size-3" />
                    <span>بطاقات الحفظ</span>
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  {(
                    [
                      ["all", "الكل"],
                      ["saved", "متقنة"],
                      ["todo", "للمراجعة"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setOnlyMastered(id);
                        setFlashIdx(0);
                        setFlashRevealed(false);
                      }}
                      className={cn(
                        "rounded-md px-2 py-1 text-[11px] font-medium transition",
                        onlyMastered === id
                          ? "bg-secondary text-secondary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Strip: Sequential Listen + Stop + Replay + Quiz */}
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={filteredWords.length === 0}
                    onClick={() =>
                      speakSequence(
                        filteredWords.slice(0, 40).map((w) => ({
                          key: `wb-${w.id}`,
                          text: cleanForSpeech(w.en),
                        })),
                        lang,
                        0.88,
                      )
                    }
                    className="h-8 rounded-lg px-2.5 text-[11px] font-semibold gap-1"
                  >
                    <Volume2 className="size-3.5" />
                    <span>تشغيل متتابع</span>
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!speech.isPlaying}
                    onClick={stopAllSpeech}
                    className="h-8 rounded-lg px-2.5 text-[11px] gap-1"
                  >
                    <Square className="size-3" />
                    <span>إيقاف</span>
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!speech.lastKey}
                    onClick={() => replaySpeech()}
                    className="h-8 rounded-lg px-2.5 text-[11px] gap-1"
                  >
                    <RotateCcw className="size-3" />
                    <span>إعادة</span>
                  </Button>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={startCategoryMiniQuiz}
                  className="h-8 rounded-lg px-3 text-[11px] font-semibold"
                >
                  اختبر نفسك
                </Button>
              </div>

              {/* Inline Category Mini-Quiz */}
              {miniQuiz && (
                <section className="surface rounded-2xl border border-primary/40 p-4 space-y-3">
                  {miniQuiz.idx >= miniQuiz.items.length ? (
                    <div className="text-center space-y-2">
                      <p className="text-sm font-bold tabular-nums">
                        أنهيت التدريب السريع: {miniQuiz.score} من {miniQuiz.items.length}
                      </p>
                      <div className="flex justify-center gap-2">
                        <Button
                          size="sm"
                          onClick={startCategoryMiniQuiz}
                          className="h-8 rounded-lg text-xs"
                        >
                          تدريب جديد
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setMiniQuiz(null)}
                          className="h-8 rounded-lg text-xs"
                        >
                          إغلاق
                        </Button>
                      </div>
                    </div>
                  ) : (
                    (() => {
                      const qItem = miniQuiz.items[miniQuiz.idx];
                      return (
                        <>
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span className="tabular-nums">
                              اختبار سريع · {miniQuiz.idx + 1} / {miniQuiz.items.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => setMiniQuiz(null)}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              إغلاق
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-3">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                {qItem.digit && (
                                  <span
                                    dir="ltr"
                                    className="rounded-lg bg-primary/12 px-2 py-0.5 font-display text-sm font-bold text-primary tabular-nums"
                                  >
                                    {qItem.digit}
                                  </span>
                                )}
                                <p
                                  dir={targetDir}
                                  className={cn(
                                    "font-display text-lg font-bold",
                                    isRtlTarget ? "text-right" : "text-left",
                                  )}
                                >
                                  {qItem.en}
                                </p>
                              </div>
                              {qItem.spelling && (
                                <p dir="ltr" className="text-[11px] text-muted-foreground text-left">
                                  {qItem.spelling}
                                </p>
                              )}
                              <p dir="auto" className="text-[11px] text-muted-foreground">{qItem.phonetic}</p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <MarkDifficultButton
                                size="xs"
                                item={{
                                  kind: cleanForSpeech(qItem.en).split(/\s+/).length >= 4 ? "sentence" : "word",
                                  target: cleanForSpeech(qItem.en),
                                  meaningAr: qItem.ar,
                                  pron: qItem.phonetic,
                                  noteAr: qItem.digit ? `الرقم: ${qItem.digit}` : undefined,
                                  lang,
                                  sourceType: "level_zero",
                                  sourceLabelAr: `المستوى صفر · ${qItem.groupAr}`,
                                  sourceUrl: "/level-zero",
                                }}
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={() =>
                                  speak(cleanForSpeech(qItem.en), lang, 0.88, `mq-${qItem.id}`)
                                }
                                className="h-8 rounded-lg px-2 text-xs gap-1"
                              >
                                <Volume2 className="size-3.5" />
                                <span>استمع</span>
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                disabled={!speech.isPlaying}
                                onClick={stopAllSpeech}
                                className="size-8 rounded-lg"
                                aria-label="إيقاف"
                              >
                                <Square className="size-3" />
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                onClick={() =>
                                  speak(cleanForSpeech(qItem.en), lang, 0.88, `mq-${qItem.id}`)
                                }
                                className="size-8 rounded-lg"
                                aria-label="إعادة"
                              >
                                <RotateCcw className="size-3" />
                              </Button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            {miniQuiz.options.map((opt) => {
                              const isPicked = miniQuiz.picked === opt;
                              const isRight = opt === qItem.ar;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  dir="auto"
                                  disabled={miniQuiz.picked !== null}
                                  onClick={() => {
                                    const ok = opt === qItem.ar;
                                    if (ok && !masteredSet.has(qItem.id)) {
                                      toggleMasteredWord(qItem.id);
                                      emitNiEvent("word_mastered", qItem.en);
                                    }
                                    setMiniQuiz((prev) =>
                                      prev
                                        ? {
                                            ...prev,
                                            picked: opt,
                                            score: prev.score + (ok ? 1 : 0),
                                          }
                                        : prev,
                                    );
                                  }}
                                  className={cn(
                                    "rounded-xl border px-3 py-2.5 text-xs font-semibold transition",
                                    miniQuiz.picked !== null
                                      ? isRight
                                        ? "border-success bg-success/15"
                                        : isPicked
                                          ? "border-destructive bg-destructive/15"
                                          : "border-border opacity-50"
                                      : "border-border bg-background/60 hover:bg-muted",
                                  )}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>

                          {miniQuiz.picked !== null && (
                            <div className="flex justify-end">
                              <Button
                                size="sm"
                                onClick={() => {
                                  const nextIdx = miniQuiz.idx + 1;
                                  if (nextIdx >= miniQuiz.items.length) {
                                    setMiniQuiz((p) => (p ? { ...p, idx: nextIdx } : p));
                                    return;
                                  }
                                  const nextItem = miniQuiz.items[nextIdx];
                                  const sameCat = localizedWordBank.filter(
                                    (w) => w.id !== nextItem.id && w.category === nextItem.category,
                                  );
                                  const pool =
                                    sameCat.length >= 3
                                      ? sameCat
                                      : localizedWordBank.filter((w) => w.id !== nextItem.id);
                                  const others = pool
                                    .sort(() => Math.random() - 0.5)
                                    .slice(0, 3)
                                    .map((w) => w.ar);
                                  setMiniQuiz((p) =>
                                    p
                                      ? {
                                          ...p,
                                          idx: nextIdx,
                                          options: [nextItem.ar, ...others].sort(
                                            () => Math.random() - 0.5,
                                          ),
                                          picked: null,
                                        }
                                      : p,
                                  );
                                  speak(cleanForSpeech(nextItem.en), lang, 0.88, `mq-${nextItem.id}`);
                                }}
                                className="h-8 rounded-lg px-3 text-xs"
                              >
                                التالي
                              </Button>
                            </div>
                          )}
                        </>
                      );
                    })()
                  )}
                </section>
              )}

              {/* VIEW A: FLASHCARDS STUDY MODE */}
              {wordViewMode === "cards" ? (
                filteredWords.length === 0 || !flashCard ? (
                  <div className="surface rounded-2xl px-4 py-8 text-center text-xs text-muted-foreground">
                    لا توجد عناصر مطابقة للفلتر الحالي.
                  </div>
                ) : (
                  <section className="surface rounded-2xl p-5 text-center space-y-4">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="truncate">{flashCard.groupAr}</span>
                      <span className="tabular-nums shrink-0">
                        {safeFlashIdx + 1} / {filteredWords.length}
                      </span>
                    </div>

                    <div className="py-3 space-y-2">
                      {flashCard.digit && (
                        <div className="flex justify-center">
                          <span
                            dir="ltr"
                            className="inline-flex min-w-16 h-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 px-4 font-display text-2xl font-bold text-primary tabular-nums"
                          >
                            {flashCard.digit}
                          </span>
                        </div>
                      )}
                      <p dir={targetDir} className="font-display text-2xl font-bold leading-snug">
                        {flashCard.en}
                      </p>
                      {flashCard.spelling && (
                        <p dir="ltr" className="text-xs font-medium tracking-wider text-muted-foreground">
                          {flashCard.spelling}
                        </p>
                      )}
                      <p dir="auto" className="text-xs text-primary">{flashCard.phonetic}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          speak(cleanForSpeech(flashCard.en), lang, 0.88, `fc-${flashCard.id}`)
                        }
                        className="h-9 rounded-xl px-3 text-xs gap-1.5"
                      >
                        <Volume2 className="size-3.5" />
                        <span>استمع</span>
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          speak(cleanForSpeech(flashCard.en), lang, 0.65, `fcs-${flashCard.id}`)
                        }
                        className="h-9 rounded-xl px-3 text-xs gap-1"
                      >
                        <Snail className="size-3.5" />
                        <span>بطيء</span>
                      </Button>

                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        disabled={!speech.isPlaying}
                        onClick={stopAllSpeech}
                        className="size-9 rounded-xl"
                        aria-label="إيقاف"
                      >
                        <Square className="size-3.5" />
                      </Button>

                      <MarkDifficultButton
                        variant="pill"
                        size="sm"
                        item={{
                          kind: cleanForSpeech(flashCard.en).split(/\s+/).length >= 4 ? "sentence" : "word",
                          target: cleanForSpeech(flashCard.en),
                          meaningAr: flashCard.ar,
                          pron: flashCard.phonetic,
                          exampleEn: flashCard.exampleEn,
                          exampleAr: flashCard.exampleAr,
                          noteAr: flashCard.digit ? `الرقم: ${flashCard.digit}` : undefined,
                          lang,
                          sourceType: "level_zero",
                          sourceLabelAr: `المستوى صفر · ${flashCard.groupAr}`,
                          sourceUrl: "/level-zero",
                        }}
                      />
                    </div>

                    {flashRevealed ? (
                      <div className="rounded-xl border border-border bg-background/60 p-3 space-y-1.5">
                        <p dir="auto" className="text-base font-bold text-foreground">{flashCard.ar}</p>
                        {flashCard.replyEn && (
                          <p dir="auto" className="text-xs text-muted-foreground">
                            الرد:{" "}
                            <span dir={targetDir} className="font-semibold text-foreground">
                              {flashCard.replyEn}
                            </span>{" "}
                            {flashCard.replyAr ? `(${flashCard.replyAr})` : ""}
                          </p>
                        )}
                        {flashCard.exampleEn && (
                          <p dir="auto" className="text-xs text-muted-foreground">
                            مثال:{" "}
                            <span dir={targetDir} className="font-semibold text-foreground">
                              {flashCard.exampleEn}
                            </span>{" "}
                            {flashCard.exampleAr ? `(${flashCard.exampleAr})` : ""}
                          </p>
                        )}
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setFlashRevealed(true)}
                        className="h-10 w-full rounded-xl text-xs font-semibold gap-1.5"
                      >
                        <Eye className="size-4" />
                        <span>اكشف المعنى</span>
                      </Button>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={safeFlashIdx === 0}
                        onClick={() => {
                          stopAllSpeech();
                          setFlashRevealed(false);
                          setFlashIdx((i) => Math.max(0, i - 1));
                        }}
                        className="h-10 rounded-xl px-3 text-xs"
                      >
                        السابق
                      </Button>

                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          stopAllSpeech();
                          setFlashRevealed(false);
                          setFlashIdx((i) => (i + 1 < filteredWords.length ? i + 1 : 0));
                        }}
                        className="h-10 flex-1 rounded-xl text-xs font-semibold"
                      >
                        مراجعة لاحقاً
                      </Button>

                      <Button
                        type="button"
                        onClick={() => {
                          stopAllSpeech();
                          if (!masteredSet.has(flashCard.id)) {
                            toggleMasteredWord(flashCard.id);
                            emitNiEvent("word_mastered", flashCard.en);
                          }
                          setFlashRevealed(false);
                          setFlashIdx((i) => (i + 1 < filteredWords.length ? i + 1 : 0));
                        }}
                        className="h-10 flex-1 rounded-xl text-xs font-semibold gap-1"
                      >
                        <Star className="size-3.5 fill-current" />
                        <span>أعرفها</span>
                      </Button>
                    </div>
                  </section>
                )
              ) : /* VIEW B: ORGANIZED SUB-GROUPED LIST */ groupedWords.length === 0 ? (
                <div className="surface rounded-2xl px-4 py-8 text-center text-xs text-muted-foreground">
                  لا توجد كلمات مطابقة للبحث الحالي.
                </div>
              ) : (
                <div className="space-y-4">
                  {groupedWords.map((grp) => (
                    <section key={grp.titleAr} className="space-y-2">
                      <div className="flex items-center justify-between gap-2 px-1">
                        <h3 className="text-xs font-bold text-foreground">{grp.titleAr}</h3>
                        <button
                          type="button"
                          onClick={() =>
                            speakSequence(
                              grp.items.map((w) => ({
                                key: `wb-${w.id}`,
                                text: cleanForSpeech(w.en),
                              })),
                              lang,
                              0.88,
                            )
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                        >
                          <Volume2 className="size-3" />
                          <span className="tabular-nums">اسمع القسم ({grp.items.length})</span>
                        </button>
                      </div>

                      <ul className="surface divide-y divide-border overflow-hidden rounded-2xl">
                        {grp.items.map((w) => {
                          const isSaved = masteredSet.has(w.id);
                          const speechStr = cleanForSpeech(w.en);
                          const isActive =
                            speech.isPlaying &&
                            (speech.activeKey === `wb-${w.id}` ||
                              speech.activeKey === `wbs-${w.id}`);
                          return (
                            <li
                              key={w.id}
                              className={cn(
                                "flex items-start gap-2.5 px-3.5 py-3 transition [content-visibility:auto] [contain-intrinsic-size:68px]",
                                isActive && "bg-primary/5",
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  if (!isSaved) emitNiEvent("word_mastered", w.en);
                                  toggleMasteredWord(w.id);
                                }}
                                aria-label={isSaved ? "إزالة من المتقنة" : "تم الحفظ"}
                                aria-pressed={isSaved}
                                className={cn(
                                  "mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg transition",
                                  isSaved
                                    ? "text-reward bg-reward/10"
                                    : "text-muted-foreground hover:bg-muted",
                                )}
                              >
                                <Star className={cn("size-4", isSaved && "fill-current")} />
                              </button>

                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    {w.digit && (
                                      <span
                                        dir="ltr"
                                        className="grid min-w-11 h-7 shrink-0 place-items-center rounded-lg bg-primary/12 px-2 font-display text-xs font-bold text-primary tabular-nums"
                                      >
                                        {w.digit}
                                      </span>
                                    )}
                                    <span
                                      dir={targetDir}
                                      className={cn(
                                        "text-sm font-bold",
                                        isRtlTarget ? "text-right" : "text-left",
                                      )}
                                    >
                                      {w.en}
                                    </span>
                                  </div>
                                  <span dir="auto" className="text-xs font-semibold text-foreground">
                                    {w.ar}
                                  </span>
                                </div>
                                {w.spelling && (
                                  <p dir="ltr" className="text-[11px] font-medium text-muted-foreground text-left">
                                    {w.spelling}
                                  </p>
                                )}
                                <p dir="auto" className="text-[11px] text-primary/90">{w.phonetic}</p>
                                {w.replyEn && (
                                  <p dir="auto" className="text-[11px] text-muted-foreground pt-0.5">
                                    الرد:{" "}
                                    <span dir={targetDir} className="font-medium text-foreground">
                                      {w.replyEn}
                                    </span>{" "}
                                    {w.replyAr ? `· ${w.replyAr}` : ""}
                                  </p>
                                )}
                                {!w.replyEn && w.exampleEn && w.category !== "alphabet" && (
                                  <p dir="auto" className="text-[11px] text-muted-foreground pt-0.5">
                                    مثال:{" "}
                                    <span dir={targetDir} className="font-medium text-foreground">
                                      {w.exampleEn}
                                    </span>{" "}
                                    {w.exampleAr ? `· ${w.exampleAr}` : ""}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                                <MarkDifficultButton
                                  size="xs"
                                  item={{
                                    kind: speechStr.split(/\s+/).length >= 4 ? "sentence" : "word",
                                    target: speechStr,
                                    meaningAr: w.ar,
                                    pron: w.phonetic,
                                    exampleEn: w.exampleEn,
                                    exampleAr: w.exampleAr,
                                    noteAr: w.digit ? `الرقم: ${w.digit}` : undefined,
                                    lang,
                                    sourceType: "level_zero",
                                    sourceLabelAr: `المستوى صفر · ${w.groupAr}`,
                                    sourceUrl: "/level-zero",
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={() => speak(speechStr, lang, 0.65, `wbs-${w.id}`)}
                                  aria-label={`نطق بطيء ${w.en}`}
                                  title="نطق بطيء"
                                  className={cn(
                                    "grid size-8 place-items-center rounded-full border border-border transition active:scale-90",
                                    speech.isPlaying && speech.activeKey === `wbs-${w.id}`
                                      ? "bg-secondary text-secondary-foreground"
                                      : "bg-background text-muted-foreground hover:text-foreground",
                                  )}
                                >
                                  <Snail className="size-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    isActive
                                      ? stopAllSpeech()
                                      : speak(speechStr, lang, 0.88, `wb-${w.id}`)
                                  }
                                  aria-label={isActive ? "إيقاف" : `استمع ${w.en}`}
                                  className={cn(
                                    "grid size-9 place-items-center rounded-full transition active:scale-90",
                                    isActive
                                      ? "bg-primary text-primary-foreground"
                                      : "bg-muted text-foreground",
                                  )}
                                >
                                  {isActive ? (
                                    <Square className="size-3.5" />
                                  ) : (
                                    <Volume2 className="size-4" />
                                  )}
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
        </>
      )}
    </main>
  );
}
