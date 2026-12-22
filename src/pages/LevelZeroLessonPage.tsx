import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  List,
  LoaderCircle,
  RotateCcw,
  Snail,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { Button } from "../components/ui/button";
import { useLocalizedLevelZeroLesson } from "../lib/langClient";
import {
  useLevelZeroProgress,
  type LevelZeroLesson,
} from "../lib/levelZero";
import { emitNiEvent } from "../lib/niCompanion";
import { useSelectedPathLevel } from "../lib/path";
import { replaySpeech, speak, stopAllSpeech, usePrefs, useSpeechPlayback } from "../lib/prefs";
import { RTL_LANGS } from "../lib/questions";
import { cn } from "../lib/utils";

export function LevelZeroLessonPage() {
  const { lessonId = "" } = useParams();
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const { lesson, nextLesson, totalLessons, isLocalizing } = useLocalizedLevelZeroLesson(
    lang,
    lessonId,
    prefs.uiLang,
  );

  if (isLocalizing) {
    return (
      <main className="tablet-narrow-read mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <LoaderCircle className="size-6 animate-spin text-primary" />
      </main>
    );
  }

  if (!lesson) {
    return (
      <main className="tablet-narrow-read mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="text-xl font-bold">الدرس غير موجود</h1>
        <Button asChild className="mt-5 rounded-xl">
          <Link to="/level-zero">رجوع إلى المستوى صفر</Link>
        </Button>
      </main>
    );
  }

  return (
    <LevelZeroSession
      key={`${lang}:${prefs.uiLang}:${lesson.id}`}
      lesson={lesson}
      lang={lang}
      nextLesson={nextLesson}
      totalLessons={totalLessons}
    />
  );
}

function LevelZeroSession({
  lesson,
  lang,
  nextLesson,
  totalLessons,
}: {
  lesson: LevelZeroLesson;
  lang: string;
  nextLesson: LevelZeroLesson | undefined;
  totalLessons: number;
}) {
  const navigate = useNavigate();
  const isRtlTarget = RTL_LANGS.has(lang);
  const targetDir = isRtlTarget ? "rtl" : "ltr";
  const { progress, completeLesson, setLetterSpeakMode } = useLevelZeroProgress(lang);
  const [, setPickedLevel] = useSelectedPathLevel(lang);
  const speech = useSpeechPlayback();

  const [phase, setPhase] = useState<"learn" | "quiz" | "done">("learn");
  const [viewMode, setViewMode] = useState<"card" | "list">("card");
  const [cardIdx, setCardIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, [lesson.id]);

  const currentItem = lesson.items[cardIdx];
  const currentQuestion = lesson.questions[qIdx];
  const isFinalLesson = lesson.number === totalLessons;
  const hasLetterItems = lesson.items.some((i) => Boolean(i.letterSpeech));

  const progressSteps = lesson.items.length + lesson.questions.length;
  const completedSteps =
    phase === "done"
      ? progressSteps
      : phase === "learn"
        ? viewMode === "list"
          ? lesson.items.length
          : cardIdx + 1
        : lesson.items.length + qIdx + (checked ? 1 : 0);
  const progressPct = Math.round((completedSteps / progressSteps) * 100);

  const getPrimarySpeech = (item: LevelZeroLesson["items"][number]) => {
    if (item.letterSpeech) {
      return progress.letterSpeakMode === "letter_and_word"
        ? `${item.letterSpeech}. ${item.speechText}`
        : item.letterSpeech;
    }
    return item.speechText;
  };

  if (phase === "done") {
    const stars = correctCount >= lesson.questions.length ? 3 : correctCount >= 2 ? 2 : 1;

    return (
      <main className="tablet-narrow-read mx-auto flex min-h-screen max-w-md flex-col justify-between px-5 pb-10 pt-8">
        <div className="my-auto text-center">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-success/15 text-success">
            <Check className="size-8" strokeWidth={2.5} />
          </div>
          <h1 className="mt-5 text-2xl font-bold">
            {isFinalLesson ? "أتممت المستوى صفر بنجاح" : `أكملت الدرس ${lesson.number}`}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {isFinalLesson
              ? "أصبحت الآن تعرف الحروف والأصوات والكلمات الأساسية، ويمكنك المتابعة في الدراسة الطبيعية."
              : lesson.titleAr}
          </p>
          <p className="mt-4 text-xs text-muted-foreground tabular-nums">
            أجبت بشكل صحيح على {correctCount} من {lesson.questions.length} ·{" "}
            {"★".repeat(stars)}
          </p>
        </div>

        <div className="space-y-2.5">
          {isFinalLesson ? (
            <Button
              type="button"
              onClick={() => {
                setPickedLevel(0);
                navigate("/learn");
              }}
              className="h-12 w-full rounded-xl text-sm font-semibold gap-1.5"
            >
              <span>ابدأ الدراسة الطبيعية (المستوى A1)</span>
              <ArrowLeft className="size-4" />
            </Button>
          ) : nextLesson ? (
            <Button asChild className="h-12 w-full rounded-xl text-sm font-semibold gap-1.5">
              <Link to={`/level-zero/lesson/${nextLesson.id}`}>
                <span>الدرس التالي: {nextLesson.titleAr}</span>
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
          ) : null}

          <Button asChild variant="secondary" className="h-11 w-full rounded-xl text-sm">
            <Link to="/level-zero">العودة لقائمة المستوى صفر</Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="tablet-narrow-read mx-auto flex min-h-screen max-w-md flex-col px-5 pb-8 pt-5">
      <header className="flex items-center gap-3">
        <Button asChild variant="secondary" size="icon" className="size-9 rounded-full shrink-0">
          <Link to="/level-zero" aria-label="إغلاق الدرس">
            <X className="size-4" />
          </Link>
        </Button>

        <div className="flex-1">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
            <span>
              الدرس {lesson.number} · {phase === "learn" ? "تعلّم واستمع" : "تمرين بسيط"}
            </span>
            <span className="tabular-nums">{progressPct}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${Math.max(5, progressPct)}%` }}
            />
          </div>
        </div>
      </header>

      {phase === "learn" && (
        <div className="mt-4 flex flex-1 flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {hasLetterItems ? (
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-0.5">
                <button
                  type="button"
                  onClick={() => setLetterSpeakMode("letter")}
                  className={cn(
                    "rounded-md px-2 py-1 text-[11px] font-medium transition whitespace-nowrap",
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
                    "rounded-md px-2 py-1 text-[11px] font-medium transition whitespace-nowrap",
                    progress.letterSpeakMode === "letter_and_word"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground",
                  )}
                >
                  الحرف + الكلمة
                </button>
              </div>
            ) : (
              <span className="text-xs font-medium text-muted-foreground truncate">
                {lesson.titleAr}
              </span>
            )}

            <button
              type="button"
              onClick={() => setViewMode((m) => (m === "card" ? "list" : "card"))}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-[11px] font-medium text-foreground"
            >
              <List className="size-3.5" />
              <span>{viewMode === "card" ? "عرض القائمة كاملة" : "عرض البطاقات"}</span>
            </button>
          </div>

          {viewMode === "list" ? (
            <ul className="surface divide-y divide-border overflow-hidden rounded-2xl">
              {lesson.items.map((item) => (
                <li key={item.id} className="px-4 py-3 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    {item.digit ? (
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span
                          dir="ltr"
                          className="grid min-w-14 h-12 shrink-0 place-items-center rounded-xl bg-primary/12 px-2.5 font-display text-lg font-bold text-primary tabular-nums"
                        >
                          {item.digit}
                        </span>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <p
                              dir={targetDir}
                              className={cn(
                                "font-display text-base font-bold",
                                isRtlTarget ? "text-right" : "text-left",
                              )}
                            >
                              {item.main}
                            </p>
                            <span dir="auto" className="text-xs font-semibold text-muted-foreground">
                              ({item.meaningAr})
                            </span>
                          </div>
                          {item.spelling && (
                            <p dir="ltr" className="text-[11px] font-medium tracking-wide text-muted-foreground text-left">
                              {item.spelling}
                            </p>
                          )}
                          <p dir="auto" className="text-xs text-primary">{item.arabicPhonetic}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="min-w-0 flex-1">
                        <p
                          dir={targetDir}
                          className={cn(
                            "font-display text-base font-bold",
                            isRtlTarget ? "text-right" : "text-left",
                          )}
                        >
                          {item.main}
                        </p>
                        {item.spelling && (
                          <p dir="ltr" className="text-[11px] text-muted-foreground text-left">
                            {item.spelling}
                          </p>
                        )}
                        <p dir="auto" className="text-xs text-primary">{item.arabicPhonetic}</p>
                        <p dir="auto" className="text-xs text-muted-foreground">{item.meaningAr}</p>
                      </div>
                    )}
                    <div className="flex items-center gap-1 shrink-0">
                      <MarkDifficultButton
                        size="xs"
                        item={{
                          kind: item.speechText.trim().split(/\s+/).length >= 4 ? "sentence" : "word",
                          target: item.speechText,
                          meaningAr: item.meaningAr,
                          pron: item.arabicPhonetic,
                          exampleEn: item.exampleEn,
                          exampleAr: item.exampleAr,
                          noteAr: item.digit ? `الرقم: ${item.digit}` : undefined,
                          lang,
                          sourceType: "level_zero",
                          sourceLabelAr: `المستوى صفر · الدرس ${lesson.number}`,
                          sourceUrl: `/level-zero/lesson/${lesson.id}`,
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          speak(getPrimarySpeech(item), lang, 0.88, `lz-list-${item.id}`)
                        }
                        className="h-8 rounded-lg px-2.5 text-xs gap-1"
                      >
                        <Volume2 className="size-3.5" />
                        <span>{item.letterSpeech ? "الحرف" : "استمع"}</span>
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        disabled={!speech.isPlaying}
                        onClick={stopAllSpeech}
                        aria-label="إيقاف"
                        className="size-8 rounded-lg"
                      >
                        <Square className="size-3" />
                      </Button>
                    </div>
                  </div>
                  {item.extraWords && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {item.extraWords.map((w) => (
                        <button
                          key={w.en}
                          type="button"
                          onClick={() => speak(w.en, lang, 0.88, `lz-ew-${w.en}`)}
                          className="flex items-center justify-between rounded-lg border border-border bg-background/50 px-2.5 py-1.5 text-start text-[11px]"
                        >
                          <span dir={targetDir} className="font-semibold">
                            {w.en}
                          </span>
                          <span dir="auto" className="text-muted-foreground">{w.ar}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            currentItem && (
              <section className="surface rounded-2xl p-5 text-center space-y-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="truncate">{lesson.titleAr}</span>
                  <span className="tabular-nums shrink-0">
                    {cardIdx + 1} / {lesson.items.length}
                  </span>
                </div>

                {currentItem.digit ? (
                  <div className="py-2 space-y-3">
                    <div className="flex items-center justify-center gap-4">
                      <div
                        dir="ltr"
                        className="grid min-w-20 h-20 place-items-center rounded-2xl border border-primary/25 bg-primary/10 px-4 font-display text-4xl font-bold text-primary tabular-nums"
                      >
                        {currentItem.digit}
                      </div>
                      <div className={cn(isRtlTarget ? "text-right" : "text-left", "space-y-1")}>
                        <p
                          dir={targetDir}
                          className={cn(
                            "font-display text-3xl font-bold tracking-wide text-foreground",
                            isRtlTarget ? "text-right" : "text-left",
                          )}
                        >
                          {currentItem.main}
                        </p>
                        {currentItem.spelling && (
                          <p dir="ltr" className="text-xs font-medium tracking-wider text-muted-foreground text-left">
                            {currentItem.spelling}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
                      <span dir="auto" className="font-medium text-primary">{currentItem.arabicPhonetic}</span>
                      <span className="text-muted-foreground">·</span>
                      <span dir="auto" className="font-semibold text-foreground">{currentItem.meaningAr}</span>
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    <p dir={targetDir} className="font-display text-4xl font-bold tracking-wide text-foreground">
                      {currentItem.main}
                    </p>
                    {currentItem.spelling && (
                      <p dir="ltr" className="mt-1.5 text-xs font-medium tracking-wider text-muted-foreground">
                        {currentItem.spelling}
                      </p>
                    )}
                    <p dir="auto" className="mt-2.5 text-sm font-medium text-primary">
                      {currentItem.arabicPhonetic}
                    </p>
                    <p dir="auto" className="mt-1 text-base font-semibold">{currentItem.meaningAr}</p>
                  </div>
                )}

                {currentItem.extraWords && currentItem.extraWords.length > 0 ? (
                  <div className="space-y-2 text-start">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      اضغط على أي كلمة لسماع نطقها:
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {currentItem.extraWords.map((w) => (
                        <button
                          key={w.en}
                          type="button"
                          onClick={() => speak(w.en, lang, 0.88, `lz-card-w-${w.en}`)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3 py-2 text-start transition hover:bg-muted/60 active:scale-[0.98]"
                        >
                          <div className="min-w-0">
                            <p
                              dir={targetDir}
                              className={cn(
                                "text-xs font-bold",
                                isRtlTarget ? "text-right" : "text-left",
                              )}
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
                ) : (
                  currentItem.exampleEn && (
                    <div className="rounded-xl border border-border bg-background/60 px-4 py-3 text-center">
                      <p dir={targetDir} className="font-display text-base font-bold">
                        {currentItem.exampleEn}
                      </p>
                      {currentItem.exampleAr && (
                        <p dir="auto" className="mt-0.5 text-xs text-muted-foreground">
                          {currentItem.exampleAr}
                        </p>
                      )}
                    </div>
                  )
                )}

                {currentItem.tipAr && (
                  <p dir="auto" className="text-xs leading-relaxed text-muted-foreground">{currentItem.tipAr}</p>
                )}

                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  {currentItem.letterSpeech ? (
                    <>
                      <Button
                        type="button"
                        onClick={() =>
                          speak(
                            progress.letterSpeakMode === "letter_and_word"
                              ? `${currentItem.letterSpeech}. ${currentItem.speechText}`
                              : currentItem.letterSpeech!,
                            lang,
                            0.88,
                            `lz-item-${currentItem.id}`,
                          )
                        }
                        className="h-9 rounded-xl px-3 text-xs font-semibold gap-1.5"
                      >
                        <Volume2 className="size-3.5" />
                        <span>
                          {progress.letterSpeakMode === "letter_and_word"
                            ? "الحرف + الكلمة"
                            : `نطق الحرف (${currentItem.letterSpeech})`}
                        </span>
                      </Button>

                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          speak(currentItem.speechText, lang, 0.88, `lz-word-${currentItem.id}`)
                        }
                        className="h-9 rounded-xl px-3 text-xs font-medium gap-1.5"
                      >
                        <Volume2 className="size-3.5" />
                        <span>الكلمة ({currentItem.exampleEn})</span>
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        type="button"
                        onClick={() =>
                          speak(currentItem.speechText, lang, 0.9, `lz-item-${currentItem.id}`)
                        }
                        className="h-9 rounded-xl px-3.5 text-xs font-semibold gap-1.5"
                      >
                        <Volume2 className="size-3.5" />
                        <span>استماع</span>
                      </Button>

                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          speak(currentItem.speechText, lang, 0.65, `lz-slow-${currentItem.id}`)
                        }
                        className="h-9 rounded-xl px-3 text-xs font-medium gap-1.5"
                      >
                        <Snail className="size-3.5" />
                        <span>بطيء</span>
                      </Button>
                    </>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    disabled={!speech.isPlaying}
                    onClick={stopAllSpeech}
                    className="h-9 rounded-xl px-3 text-xs font-medium gap-1"
                  >
                    <Square className="size-3" />
                    <span>إيقاف</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      replaySpeech(
                        getPrimarySpeech(currentItem),
                        lang,
                        0.88,
                        `lz-item-${currentItem.id}`,
                      )
                    }
                    className="h-9 rounded-xl px-3 text-xs font-medium gap-1"
                  >
                    <RotateCcw className="size-3" />
                    <span>إعادة</span>
                  </Button>

                  <MarkDifficultButton
                    variant="pill"
                    size="md"
                    item={{
                      kind:
                        currentItem.speechText.trim().split(/\s+/).length >= 4
                          ? "sentence"
                          : "word",
                      target: currentItem.speechText,
                      meaningAr: currentItem.meaningAr,
                      pron: currentItem.arabicPhonetic,
                      exampleEn: currentItem.exampleEn,
                      exampleAr: currentItem.exampleAr,
                      noteAr: currentItem.digit ? `الرقم: ${currentItem.digit}` : undefined,
                      lang,
                      sourceType: "level_zero",
                      sourceLabelAr: `المستوى صفر · الدرس ${lesson.number}`,
                      sourceUrl: `/level-zero/lesson/${lesson.id}`,
                    }}
                  />
                </div>
              </section>
            )
          )}

          <div className="flex items-center gap-2.5 pt-2">
            {viewMode === "card" && (
              <Button
                type="button"
                variant="secondary"
                disabled={cardIdx === 0}
                onClick={() => {
                  stopAllSpeech();
                  setCardIdx((i) => Math.max(0, i - 1));
                }}
                className="h-12 rounded-xl px-4 text-sm gap-1"
              >
                <ChevronRight className="size-4" />
                <span>السابق</span>
              </Button>
            )}

            <Button
              type="button"
              onClick={() => {
                stopAllSpeech();
                if (viewMode === "card" && cardIdx + 1 < lesson.items.length) {
                  setCardIdx((i) => i + 1);
                } else {
                  setPhase("quiz");
                  setQIdx(0);
                  setPicked(null);
                  setChecked(false);
                }
              }}
              className="h-12 flex-1 rounded-xl text-sm font-semibold gap-1.5"
            >
              <span>
                {viewMode === "card" && cardIdx + 1 < lesson.items.length
                  ? "التالي"
                  : "ابدأ التمرين البسيط"}
              </span>
              <ChevronLeft className="size-4" />
            </Button>
          </div>
        </div>
      )}

      {phase === "quiz" && currentQuestion && (
        <div className="mt-6 flex flex-1 flex-col justify-between gap-6">
          <section className="space-y-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>سؤال {qIdx + 1} من {lesson.questions.length}</span>
            </div>

            <h2 dir="auto" className="text-lg font-bold leading-snug">{currentQuestion.promptAr}</h2>

            {currentQuestion.visualPrompt && (
              <div className="surface rounded-2xl px-4 py-5 text-center">
                <p dir={targetDir} className="font-display text-3xl font-bold">
                  {currentQuestion.visualPrompt}
                </p>
              </div>
            )}

            {currentQuestion.audioText && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    speak(
                      currentQuestion.audioText!,
                      lang,
                      0.88,
                      `lz-q-${currentQuestion.id}`,
                    )
                  }
                  className="h-10 rounded-xl px-4 text-xs font-semibold gap-1.5"
                >
                  <Volume2 className="size-4" />
                  <span>استمع</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  disabled={!speech.isPlaying}
                  onClick={stopAllSpeech}
                  className="h-10 rounded-xl px-3 text-xs font-medium gap-1"
                >
                  <Square className="size-3.5" />
                  <span>إيقاف</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    replaySpeech(
                      currentQuestion.audioText!,
                      lang,
                      0.88,
                      `lz-q-${currentQuestion.id}`,
                    )
                  }
                  className="h-10 rounded-xl px-3 text-xs font-medium gap-1"
                >
                  <RotateCcw className="size-3.5" />
                  <span>إعادة</span>
                </Button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {currentQuestion.options.map((opt) => {
                const isSelected = picked === opt;
                const isRight = opt === currentQuestion.answer;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={checked}
                    onClick={() => setPicked(opt)}
                    dir="auto"
                    className={cn(
                      "min-h-14 rounded-2xl border-2 px-3 py-3 text-base font-semibold transition active:scale-[0.98]",
                      checked
                        ? isRight
                          ? "border-success bg-success/15 text-foreground"
                          : isSelected
                            ? "border-destructive bg-destructive/15 text-foreground"
                            : "border-border bg-card opacity-60"
                        : isSelected
                          ? "border-primary bg-accent text-foreground"
                          : "border-border bg-card text-foreground",
                    )}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {checked && (
              <div className="rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs space-y-1">
                <p dir="auto" className="font-semibold">
                  {picked === currentQuestion.answer
                    ? "أحسنت! إجابة صحيحة."
                    : `الإجابة الصحيحة: ${currentQuestion.answer}`}
                </p>
                <p dir="auto" className="text-muted-foreground">{currentQuestion.hintAr}</p>
              </div>
            )}
          </section>

          <div>
            {!checked ? (
              <Button
                type="button"
                disabled={!picked}
                onClick={() => {
                  setChecked(true);
                  if (picked === currentQuestion.answer) {
                    setCorrectCount((c) => c + 1);
                    emitNiEvent("correct");
                  } else {
                    emitNiEvent("wrong");
                  }
                }}
                className="h-12 w-full rounded-xl text-sm font-semibold"
              >
                تحقق
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => {
                  stopAllSpeech();
                  if (qIdx + 1 < lesson.questions.length) {
                    setQIdx((i) => i + 1);
                    setPicked(null);
                    setChecked(false);
                  } else {
                    const stars =
                      correctCount >= lesson.questions.length ? 3 : correctCount >= 2 ? 2 : 1;
                    completeLesson(lesson.id, stars);
                    emitNiEvent("stage_complete");
                    setPhase("done");
                  }
                }}
                className="h-12 w-full rounded-xl text-sm font-semibold gap-1.5"
              >
                <span>{qIdx + 1 < lesson.questions.length ? "السؤال التالي" : "إنهاء الدرس"}</span>
                <ChevronLeft className="size-4" />
              </Button>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
