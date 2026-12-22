import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Keyboard,
  LoaderCircle,
  PenTool,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { SpellingCanvas, type SpellingCanvasHandle } from "../components/SpellingCanvas";
import { WordPictureCard } from "../components/WordPictureCard";
import { Button } from "../components/ui/button";
import { emitNiEvent } from "../lib/niCompanion";
import { getLangInfo, getLocalizedLangName, speak, stopAllSpeech, usePrefs } from "../lib/prefs";
import { wordsQuery } from "../lib/queries";
import { sfx } from "../lib/questions";
import { cn } from "../lib/utils";
import {
  evaluateSpelling,
  getSpellingDeck,
  isRtlText,
  type PracticeItem,
  type SpellingCheckResult,
} from "../lib/writingPracticeData";

type InputMode = "keyboard" | "handwriting";
type DeckSource = "visual" | "dictionary";

export function SpellingPracticePage() {
  const [prefs] = usePrefs();
  const [searchParams] = useSearchParams();
  const lang = prefs.active || "en";

  const initialWordParam = searchParams.get("word") || "";
  const initialMeaningParam = searchParams.get("meaning") || "";

  const [deckSource, setDeckSource] = useState<DeckSource>("visual");
  const [wordIndex, setWordIndex] = useState(0);
  const [inputMode, setInputMode] = useState<InputMode>("keyboard");

  // Keyboard state
  const [typedText, setTypedText] = useState("");

  // Handwriting state
  const canvasRef = useRef<SpellingCanvasHandle | null>(null);
  const [hasHandwritingStrokes, setHasHandwritingStrokes] = useState(false);
  const [strokesDirty, setStrokesDirty] = useState(false);
  const [recognizing, setRecognizing] = useState(false);
  const [recognizedText, setRecognizedText] = useState("");
  const [recognitionNote, setRecognitionNote] = useState("");
  const [recognitionError, setRecognitionError] = useState("");

  // Evaluation & session stats
  const [checkResult, setCheckResult] = useState<SpellingCheckResult | null>(null);
  const [stats, setStats] = useState({ attempted: 0, correct: 0, streak: 0 });

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, []);

  const wordsQ = useQuery({
    ...wordsQuery(lang),
    enabled: lang !== "ar" && deckSource === "dictionary",
  });

  const deck: PracticeItem[] = useMemo(() => {
    const base = getSpellingDeck(lang, wordsQ.data, deckSource);
    if (initialWordParam.trim()) {
      const customItem: PracticeItem = {
        id: `param-${lang}-${initialWordParam}`,
        text: initialWordParam.trim(),
        meaning: initialMeaningParam.trim() || "كلمة مختارة للتدريب",
        mode: "word",
      };
      const exists = base.some(
        (w) => w.text.toLowerCase() === customItem.text.toLowerCase(),
      );
      return exists ? base : [customItem, ...base];
    }
    return base;
  }, [lang, wordsQ.data, deckSource, initialWordParam, initialMeaningParam]);

  useEffect(() => {
    if (!initialWordParam.trim()) return;
    const idx = deck.findIndex(
      (w) => w.text.toLowerCase() === initialWordParam.trim().toLowerCase(),
    );
    if (idx >= 0) setWordIndex(idx);
  }, [initialWordParam, deck]);

  const safeIdx = deck.length > 0 ? Math.min(wordIndex, deck.length - 1) : 0;
  const currentWord = deck[safeIdx] ?? null;
  const activeLangInfo = getLangInfo(lang);
  const activeLangName = getLocalizedLangName(lang, prefs.uiLang);
  const rtl = currentWord ? isRtlText(currentWord.text, lang) : lang === "ar" || lang === "fa" || lang === "ur" || lang === "ps";

  const resetInputsForWord = () => {
    setTypedText("");
    setRecognizedText("");
    setRecognitionNote("");
    setRecognitionError("");
    setCheckResult(null);
    setHasHandwritingStrokes(false);
    setStrokesDirty(false);
    canvasRef.current?.clear();
  };

  useEffect(() => {
    setWordIndex(0);
    resetInputsForWord();
  }, [lang]);

  const handleDeckSourceChange = (nextSource: DeckSource) => {
    setDeckSource(nextSource);
    setWordIndex(0);
    resetInputsForWord();
  };

  const recognizeCanvas = async (): Promise<string | null> => {
    const pngBase64 = canvasRef.current?.exportPngBase64();
    if (!pngBase64) {
      setRecognitionError("اكتب الكلمة على اللوحة أولاً قبل التعرف عليها.");
      return null;
    }

    setRecognizing(true);
    setRecognitionError("");
    setRecognitionNote("");

    try {
      const res = await fetch("/api/practice/recognize-handwriting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: pngBase64, lang }),
      });

      const payload = (await res.json()) as {
        recognizedText?: string;
        confidence?: string;
        noteAr?: string;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(payload.error || `خطأ في الخادم (${res.status})`);
      }

      const text = (payload.recognizedText ?? "").trim();
      setRecognizedText(text);
      setRecognitionNote(payload.noteAr ?? "");
      setStrokesDirty(false);

      if (!text) {
        setRecognitionError(
          payload.noteAr || "لم يتم التعرف على حروف واضحة. حاول الكتابة بخط أكبر وأوضح.",
        );
        return null;
      }

      return text;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "تعذّر الاتصال بخدمة التعرف على الخط.";
      setRecognitionError(msg);
      return null;
    } finally {
      setRecognizing(false);
    }
  };

  const finalizeEvaluation = (attemptText: string) => {
    if (!currentWord) return;
    const result = evaluateSpelling(attemptText, currentWord.text, lang);
    setCheckResult(result);

    if (result.isCorrect) {
      sfx.correct(prefs.sound, prefs.haptics);
      emitNiEvent("correct", currentWord.text);
      setStats((s) => ({
        attempted: s.attempted + 1,
        correct: s.correct + 1,
        streak: s.streak + 1,
      }));
    } else {
      sfx.wrong(prefs.sound, prefs.haptics);
      emitNiEvent("wrong", currentWord.text);
      setStats((s) => ({
        attempted: s.attempted + 1,
        correct: s.correct,
        streak: 0,
      }));
    }
  };

  const handleCheckAnswer = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!currentWord) return;

    if (inputMode === "keyboard") {
      if (!typedText.trim()) return;
      finalizeEvaluation(typedText);
      return;
    }

    // Handwriting mode: recognize automatically if strokes changed or not recognized yet
    let answerText = recognizedText.trim();
    if (!answerText || strokesDirty) {
      const detected = await recognizeCanvas();
      if (!detected) return;
      answerText = detected;
    }
    finalizeEvaluation(answerText);
  };

  const handleRetry = () => {
    resetInputsForWord();
  };

  const handleNextWord = () => {
    if (deck.length === 0) return;
    setWordIndex((i) => (i + 1) % deck.length);
    resetInputsForWord();
  };

  const handlePrevWord = () => {
    if (deck.length === 0) return;
    setWordIndex((i) => (i - 1 + deck.length) % deck.length);
    resetInputsForWord();
  };

  return (
    <main className="mx-auto min-h-screen max-w-md px-4 pb-24 pt-4 md:max-w-3xl lg:max-w-4xl lg:px-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/" aria-label="رجوع">
              <ChevronRight className="size-5" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold sm:text-xl">التدريب على الإملاء</h1>
            <p className="truncate text-xs text-muted-foreground">
              <Link to="/settings?open=langs" className="transition hover:text-foreground">
                {activeLangInfo.flag} {activeLangName}
              </Link>
              {" · "}كتابة بلوحة المفاتيح أو بخط اليد
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3 text-xs tabular-nums">
          <div className="text-center">
            <span className="text-muted-foreground">صحيح</span>
            <p className="font-display text-sm font-bold text-foreground">
              {stats.correct}/{stats.attempted}
            </p>
          </div>
          <div className="text-center">
            <span className="text-muted-foreground">سلسلة</span>
            <p className="font-display text-sm font-bold text-primary">{stats.streak}</p>
          </div>
        </div>
      </header>

      {/* Deck Source & Word Navigator */}
      <section className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {lang !== "ar" ? (
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            <button
              type="button"
              onClick={() => handleDeckSourceChange("visual")}
              aria-pressed={deckSource === "visual"}
              className={cn(
                "min-h-[36px] rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap",
                deckSource === "visual"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              كلمات أساسية بالصور
            </button>
            <button
              type="button"
              onClick={() => handleDeckSourceChange("dictionary")}
              aria-pressed={deckSource === "dictionary"}
              className={cn(
                "min-h-[36px] rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap",
                deckSource === "dictionary"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              كلمات القاموس
            </button>
          </div>
        ) : (
          <span className="text-xs font-medium text-muted-foreground">
            كلمات عربية أساسية بالصور والنطق
          </span>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrevWord}
            disabled={deck.length <= 1}
            aria-label="الكلمة السابقة"
            className="grid size-9 place-items-center rounded-xl border border-border bg-card text-foreground transition hover:bg-muted disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </button>
          <span className="min-w-[54px] text-center font-display text-xs font-semibold text-muted-foreground tabular-nums">
            {deck.length > 0 ? `${safeIdx + 1} / ${deck.length}` : "0 / 0"}
          </span>
          <button
            type="button"
            onClick={handleNextWord}
            disabled={deck.length <= 1}
            aria-label="الكلمة التالية"
            className="grid size-9 place-items-center rounded-xl border border-border bg-card text-foreground transition hover:bg-muted disabled:opacity-40"
          >
            <ChevronLeft className="size-4" />
          </button>
        </div>
      </section>

      {/* Word Picture + Audio Prompt */}
      <section className="mt-4">
        {currentWord ? (
          <WordPictureCard
            key={currentWord.id}
            word={currentWord.text}
            meaningAr={currentWord.meaning}
            lang={lang}
            pron={currentWord.pron}
            visualEmoji={currentWord.visualEmoji}
            visualLabel={currentWord.visualLabel}
            visualBg={currentWord.visualBg}
            revealed={Boolean(checkResult)}
          />
        ) : (
          <div className="surface rounded-2xl p-8 text-center text-sm text-muted-foreground">
            جارِ تحميل الكلمات…
          </div>
        )}
      </section>

      {/* Input Mode Switcher + Input Workspace */}
      {currentWord && (
        <section className="surface mt-4 rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">طريقة الإدخال</span>
            <div
              role="tablist"
              aria-label="طريقة الإدخال"
              className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === "keyboard"}
                onClick={() => {
                  setInputMode("keyboard");
                  setCheckResult(null);
                }}
                className={cn(
                  "inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap",
                  inputMode === "keyboard"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Keyboard className="size-3.5" />
                <span>لوحة المفاتيح</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={inputMode === "handwriting"}
                onClick={() => {
                  setInputMode("handwriting");
                  setCheckResult(null);
                }}
                className={cn(
                  "inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap",
                  inputMode === "handwriting"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <PenTool className="size-3.5" />
                <span>الكتابة اليدوية</span>
              </button>
            </div>
          </div>

          {inputMode === "keyboard" ? (
            <form onSubmit={(e) => void handleCheckAnswer(e)} className="space-y-3">
              <div>
                <label htmlFor="spelling-keyboard-input" className="sr-only">
                  اكتب الكلمة هنا
                </label>
                <input
                  id="spelling-keyboard-input"
                  type="text"
                  value={typedText}
                  disabled={Boolean(checkResult)}
                  onChange={(e) => setTypedText(e.target.value)}
                  dir={rtl ? "rtl" : "ltr"}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder={rtl ? "اكتب الكلمة هنا…" : "Type the word here..."}
                  className={cn(
                    "h-14 w-full rounded-xl border border-input bg-background px-4 font-display text-lg font-bold outline-none transition focus:border-primary disabled:opacity-70",
                    rtl ? "text-right" : "text-left",
                  )}
                />
              </div>

              {!checkResult && (
                <button
                  type="submit"
                  disabled={!typedText.trim()}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:opacity-95 active:scale-[0.99] disabled:opacity-40"
                >
                  <CheckCircle2 className="size-4" />
                  <span>تحقق من الإملاء</span>
                </button>
              )}
            </form>
          ) : (
            <div className="space-y-3">
              <SpellingCanvas
                ref={canvasRef}
                disabled={Boolean(checkResult) || recognizing}
                onStrokesChange={(any) => {
                  setHasHandwritingStrokes(any);
                  if (any) setStrokesDirty(true);
                  setRecognitionError("");
                }}
              />

              {recognizedText && (
                <div className="rounded-xl border border-border bg-muted/50 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-foreground">النص المتعرّف عليه:</span>
                    {recognitionNote && (
                      <span className="text-muted-foreground">{recognitionNote}</span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={recognizedText}
                    disabled={Boolean(checkResult)}
                    onChange={(e) => {
                      setRecognizedText(e.target.value);
                      setStrokesDirty(false);
                    }}
                    dir={rtl ? "rtl" : "ltr"}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-label="النص المتعرف عليه من الكتابة اليدوية"
                    className={cn(
                      "h-11 w-full rounded-lg border border-input bg-card px-3 font-display text-base font-bold outline-none focus:border-primary",
                      rtl ? "text-right" : "text-left",
                    )}
                  />
                </div>
              )}

              {recognitionError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{recognitionError}</span>
                </div>
              )}

              {!checkResult && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!hasHandwritingStrokes || recognizing}
                    onClick={() => void recognizeCanvas()}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-xs font-bold text-foreground transition hover:bg-muted disabled:opacity-40 whitespace-nowrap"
                  >
                    {recognizing ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : (
                      <Sparkles className="size-4" />
                    )}
                    <span>{recognizing ? "جارِ القراءة…" : "قراءة الخط"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={(!hasHandwritingStrokes && !recognizedText.trim()) || recognizing}
                    onClick={() => void handleCheckAnswer()}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:opacity-95 active:scale-[0.98] disabled:opacity-40 whitespace-nowrap"
                  >
                    {recognizing ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="size-4" />
                    )}
                    <span>تحقق من الإملاء</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Instant Feedback Panel */}
      {checkResult && currentWord && (
        <section
          aria-live="polite"
          className={cn(
            "surface animate-rise mt-4 rounded-2xl border p-4 space-y-3",
            checkResult.isCorrect
              ? "border-success/50 bg-success/[0.07]"
              : "border-destructive/50 bg-destructive/[0.06]",
          )}
        >
          <div className="flex items-start gap-3">
            {checkResult.isCorrect ? (
              <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-success" />
            ) : (
              <XCircle className="mt-0.5 size-6 shrink-0 text-destructive" />
            )}
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-bold text-foreground">
                {checkResult.isCorrect ? "إملاء صحيح!" : "تحتاج لتصحيح"}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">{checkResult.feedbackAr}</p>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-border/70 bg-card px-3.5 py-2.5">
              <span className="text-[11px] text-muted-foreground">إجابتك</span>
              <p
                dir={rtl ? "rtl" : "ltr"}
                className={cn(
                  "mt-0.5 font-display text-base font-bold",
                  checkResult.isCorrect ? "text-success" : "text-destructive",
                )}
              >
                {checkResult.attempt}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-card px-3.5 py-2.5">
              <div className="min-w-0">
                <span className="text-[11px] text-muted-foreground">الإملاء الصحيح</span>
                <p
                  dir={rtl ? "rtl" : "ltr"}
                  className="mt-0.5 truncate font-display text-base font-bold text-foreground"
                >
                  {checkResult.target}
                </p>
              </div>
              <button
                type="button"
                onClick={() => speak(checkResult.target, lang, 0.85, `fb-${checkResult.target}`)}
                aria-label="استمع للإملاء الصحيح"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-foreground transition hover:bg-secondary"
              >
                <Volume2 className="size-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-xs font-bold text-foreground transition hover:bg-muted whitespace-nowrap"
            >
              <RotateCcw className="size-4" />
              <span>إعادة المحاولة</span>
            </button>

            <Link
              to={`/tracing?mode=word&text=${encodeURIComponent(currentWord.text)}&meaning=${encodeURIComponent(currentWord.meaning)}`}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-muted whitespace-nowrap"
            >
              <PenTool className="size-3.5" />
              <span>تتبعها</span>
            </Link>

            <button
              type="button"
              onClick={handleNextWord}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:opacity-95 whitespace-nowrap"
            >
              <span>الكلمة التالية</span>
              <ArrowLeft className="size-4" />
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
