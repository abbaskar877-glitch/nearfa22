import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Brain,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Eye,
  Flag,
  GraduationCap,
  Keyboard,
  Lightbulb,
  Play,
  RotateCcw,
  Search,
  Snail,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { emitNiEvent } from "../lib/niCompanion";
import {
  getLangInfo,
  getLocalizedLangName,
  playAudio,
  stopAllSpeech,
  usePrefs,
  useSpeechPlayback,
} from "../lib/prefs";
import {
  clearAllReviewItems,
  formatDueRelativeAr,
  markTodayStudiedItemReviewed,
  previewIntervalLabelAr,
  removeReviewItem,
  resetItemDueNow,
  resetTodayStudiedReviewProgress,
  reviewItemWithSRS,
  useReviewStore,
  useTodayStudiedStore,
  type ReviewItem,
  type SRSGrade,
} from "../lib/reviewStore";
import { RTL_LANGS } from "../lib/questions";
import { cn } from "../lib/utils";

type PageTab = "today" | "session" | "all";
type StudyMode = "mixed" | "write" | "flashcard";
type SourceFilter = "all" | "school_mistakes" | "manual" | "due" | "mastered";
type KindFilter = "all" | "word" | "sentence" | "school_question";

function normalizeRecallText(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // strip Arabic diacritics & tatweel
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:…؟。！？،؛、"“”()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function buildHintForTarget(target: string, revealedChars: number): string {
  const clean = target.trim();
  if (!clean) return "";
  if (clean.length <= 2) return clean[0] + " _";
  const show = Math.min(Math.max(1, revealedChars), Math.max(1, clean.length - 1));
  return clean
    .split("")
    .map((ch, idx) => (ch === " " || ch === "'" || ch === "-" || idx < show ? ch : "_"))
    .join(" ");
}

const KIND_LABELS: Record<ReviewItem["kind"], string> = {
  word: "كلمة",
  sentence: "جملة",
  school_question: "سؤال مدرسي",
};

const SOURCE_TYPE_LABELS: Record<ReviewItem["sourceType"], string> = {
  school_mistake: "خطأ في درس مدرسي",
  school_vocab: "مفردات المنهج",
  school_example: "مثال مدرسي",
  school_qa: "سؤال وجواب مدرسي",
  dictionary: "القاموس",
  sentence: "الجمل",
  path: "مسار التعلّم",
  level_zero: "المستوى صفر",
  specialty: "التخصصات",
  story: "القصص",
  podcast: "البودكاست الصوتي",
};

export function ReviewPage() {
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const langInfo = getLangInfo(lang);
  const localizedLangName = getLocalizedLangName(lang, prefs.uiLang);
  return (
    <ReviewPageInner
      key={lang}
      lang={lang}
      langLabel={`${langInfo.flag} ${localizedLangName}`}
      isTablet={prefs.deviceMode === "tablet"}
    />
  );
}

function ReviewPageInner({
  lang,
  langLabel,
  isTablet,
}: {
  lang: string;
  langLabel: string;
  isTablet: boolean;
}) {
  const {
    items,
    dueItems,
    schoolMistakeItems,
    manualItems,
    masteredItems,
    dueCount,
    totalCount,
    now,
  } = useReviewStore(lang);
  const {
    todayItems,
    todayUnreviewed,
    todayReviewed,
    todayTotalCount,
    todayUnreviewedCount,
  } = useTodayStudiedStore(lang);
  const [searchParams] = useSearchParams();
  const modeParam = searchParams.get("mode");
  const speech = useSpeechPlayback();

  const [tab, setTab] = useState<PageTab>(() => {
    if (modeParam === "today") return "today";
    if (dueCount > 0) return "session";
    if (todayUnreviewedCount > 0) return "today";
    return "session";
  });
  const [todayRevealed, setTodayRevealed] = useState(false);

  useEffect(() => {
    if (modeParam === "today") {
      setTab("today");
    }
  }, [modeParam]);

  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [search, setSearch] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [studyMode, setStudyMode] = useState<StudyMode>("mixed");
  const [typedAnswer, setTypedAnswer] = useState("");
  const [typedResult, setTypedResult] = useState<"idle" | "correct" | "wrong">("idle");
  const [hintLevel, setHintLevel] = useState(0);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Active study queue: either automatic due items or a custom practice queue
  const [customQueueIds, setCustomQueueIds] = useState<string[] | null>(null);
  const [sessionReviewedCount, setSessionReviewedCount] = useState(0);

  const currentTodayCard = todayUnreviewed[0] ?? null;

  useEffect(() => {
    setTodayRevealed(false);
    setTypedAnswer("");
    setTypedResult("idle");
    setHintLevel(0);
    stopAllSpeech();
  }, [currentTodayCard?.id]);

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, []);

  const sessionQueue = useMemo(() => {
    if (customQueueIds !== null) {
      const byId = new Map(items.map((i) => [i.id, i]));
      return customQueueIds.map((id) => byId.get(id)).filter((i): i is ReviewItem => Boolean(i));
    }
    return dueItems;
  }, [customQueueIds, items, dueItems]);

  const currentCard = sessionQueue[0] ?? null;

  useEffect(() => {
    setRevealed(false);
    setTypedAnswer("");
    setTypedResult("idle");
    setHintLevel(0);
    stopAllSpeech();
  }, [currentCard?.id]);

  const isSessionWriteCard = useMemo(() => {
    if (!currentCard || currentCard.kind === "school_question") return false;
    if (studyMode === "write") return true;
    if (studyMode === "flashcard") return false;
    return sessionReviewedCount % 2 === 0;
  }, [currentCard, studyMode, sessionReviewedCount]);

  const expectedSessionAnswer = (currentCard?.answerEn || currentCard?.target || "").trim();

  const handleCheckTypedAnswer = (expectedRaw: string, targetLangCode: string) => {
    const userNorm = normalizeRecallText(typedAnswer);
    const expectedNorm = normalizeRecallText(expectedRaw);
    if (!userNorm) return;
    const isCorrect = userNorm === expectedNorm;
    setTypedResult(isCorrect ? "correct" : "wrong");
    setRevealed(true);
    playAudio(expectedRaw, {
      lang: targetLangCode,
      key: `rev-check-${expectedRaw}`,
    });
    if (isCorrect) {
      toast.success("إجابة صحيحة! أحسنت");
    } else {
      toast.error("تحتاج مراجعة — لاحظ الكتابة الصحيحة");
    }
  };

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (sourceFilter === "school_mistakes" && !item.mistakeFlag && item.sourceType !== "school_mistake") {
        return false;
      }
      if (sourceFilter === "manual" && !item.manualFlag) {
        return false;
      }
      if (sourceFilter === "due" && item.dueAt > now) {
        return false;
      }
      if (sourceFilter === "mastered" && !(item.repetitions >= 3 && item.intervalDays >= 7)) {
        return false;
      }
      if (kindFilter !== "all" && item.kind !== kindFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.target.toLowerCase().includes(q) ||
        item.meaningAr.toLowerCase().includes(q) ||
        (item.answerEn?.toLowerCase().includes(q) ?? false) ||
        (item.sourceLabelAr?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, sourceFilter, kindFilter, search, now]);

  const nextUpcomingItem = useMemo(() => {
    const future = items.filter((i) => i.dueAt > now).sort((a, b) => a.dueAt - b.dueAt);
    return future[0] ?? null;
  }, [items, now]);

  const handleGradeCard = (grade: SRSGrade) => {
    if (!currentCard) return;
    const cardId = currentCard.id;
    const cardLabel = currentCard.target;
    reviewItemWithSRS(cardId, grade);
    setSessionReviewedCount((c) => c + 1);
    setRevealed(false);

    if (grade === "good" || grade === "easy") {
      emitNiEvent("word_mastered", cardLabel);
    } else if (grade === "again") {
      emitNiEvent("wrong", cardLabel);
    }

    if (customQueueIds !== null) {
      setCustomQueueIds((prev) => {
        if (!prev) return null;
        const rest = prev.filter((id) => id !== cardId);
        // If user pressed "again" during custom practice, push back after 2 cards
        if (grade === "again") {
          const next = [...rest];
          next.splice(Math.min(2, next.length), 0, cardId);
          return next;
        }
        return rest.length > 0 ? rest : null;
      });
    }
  };

  const startCustomPractice = (list: ReviewItem[], labelAr: string) => {
    if (list.length === 0) return;
    setCustomQueueIds(list.map((i) => i.id));
    setSessionReviewedCount(0);
    setRevealed(false);
    setTab("session");
    toast.success(`بدأت جلسة: ${labelAr} (${list.length})`);
  };

  const handleRemoveFromSession = (id: string) => {
    const masteredLabel = currentCard?.id === id ? currentCard.target : undefined;
    removeReviewItem(id);
    if (customQueueIds !== null) {
      setCustomQueueIds((prev) => {
        if (!prev) return null;
        const next = prev.filter((x) => x !== id);
        return next.length > 0 ? next : null;
      });
    }
    emitNiEvent("word_mastered", masteredLabel);
    toast("تمت إزالة العنصر من المراجعة");
  };

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-24 pt-5 sm:px-5">
      <header className="flex items-center gap-3">
        <Button asChild variant="secondary" size="icon" className="shrink-0">
          <Link to="/" aria-label="رجوع للرئيسية">
            <ChevronRight />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold">المراجعة بالتكرار المتباعد</h1>
          <p className="text-[11px] text-muted-foreground tabular-nums">
            {langLabel} · تجميع تلقائي لأخطاء الدروس المدرسية + الكلمات الصعبة من كل الأقسام
          </p>
        </div>
        {dueCount > 0 && (
          <span className="shrink-0 rounded-xl bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground tabular-nums">
            {dueCount} مستحقة
          </span>
        )}
      </header>

      {/* Top Metrics */}
      <section className="mt-4 grid grid-cols-4 gap-2">
        <div className="surface rounded-2xl p-2.5 text-center">
          <div className="font-display text-lg font-bold text-primary tabular-nums">{dueCount}</div>
          <div className="text-[10px] text-muted-foreground">مستحقة الآن</div>
        </div>
        <div className="surface rounded-2xl p-2.5 text-center">
          <div className="font-display text-lg font-bold text-destructive tabular-nums">
            {schoolMistakeItems.length}
          </div>
          <div className="text-[10px] text-muted-foreground">أخطاء الدروس</div>
        </div>
        <div className="surface rounded-2xl p-2.5 text-center">
          <div className="font-display text-lg font-bold text-reward tabular-nums">
            {manualItems.length}
          </div>
          <div className="text-[10px] text-muted-foreground">معلّمة يدوياً</div>
        </div>
        <div className="surface rounded-2xl p-2.5 text-center">
          <div className="font-display text-lg font-bold text-success tabular-nums">
            {masteredItems.length}
          </div>
          <div className="text-[10px] text-muted-foreground">مُتقنة</div>
        </div>
      </section>

      {/* Main 3 Tabs */}
      <nav aria-label="أقسام المراجعة" className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        <button
          type="button"
          onClick={() => setTab("today")}
          className={cn(
            "flex h-9 items-center justify-center gap-1 rounded-lg px-1.5 text-xs font-semibold whitespace-nowrap transition",
            tab === "today" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
          )}
        >
          <Sparkles className="size-3.5 shrink-0" />
          <span>اليوم ({todayUnreviewedCount > 0 ? todayUnreviewedCount : todayTotalCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("session")}
          className={cn(
            "flex h-9 items-center justify-center gap-1 rounded-lg px-1.5 text-xs font-semibold whitespace-nowrap transition",
            tab === "session" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
          )}
        >
          <Brain className="size-3.5 shrink-0" />
          <span>الجلسة ({sessionQueue.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("all")}
          className={cn(
            "flex h-9 items-center justify-center gap-1 rounded-lg px-1.5 text-xs font-semibold whitespace-nowrap transition",
            tab === "all" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
          )}
        >
          <Flag className="size-3.5 shrink-0" />
          <span>القائمة ({totalCount})</span>
        </button>
      </nav>

      {/* TAB 0: DAILY STUDIED REVIEW (مراجعة اليوم) */}
      {tab === "today" && (
        <div className="mt-4 space-y-4">
          <div className="surface flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-xs">
            <div>
              <p className="font-bold text-foreground">مراجعة ما درسته اليوم</p>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {todayTotalCount > 0
                  ? `${todayReviewed.length} من ${todayTotalCount} مُراجعة اليوم · متبقي ${todayUnreviewedCount}`
                  : "تجمع تلقائياً كلمات وجمل الدروس والقصص والبودكاست التي تكملها اليوم"}
              </p>
            </div>
            {todayTotalCount > 0 && todayReviewed.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  resetTodayStudiedReviewProgress(lang);
                  toast.success("تمت إعادة تجهيز كل عناصر اليوم للمراجعة");
                }}
                className="h-8 rounded-xl px-3 text-xs gap-1.5"
              >
                <RotateCcw className="size-3.5" />
                <span>إعادة مراجعة اليوم</span>
              </Button>
            )}
          </div>

          {todayTotalCount === 0 ? (
            <section className="surface rounded-3xl p-6 text-center space-y-4">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Sparkles className="size-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-bold">لم تُسجَّل دراسة مكتملة اليوم بعد</h2>
                <p className="text-xs leading-relaxed text-muted-foreground max-w-sm mx-auto">
                  أكمل أي درس في المسار أو اقرأ قصة أو استمع لحلقة بودكاست، وستصل كلماتها وجملها هنا
                  فوراً لتراجعها في نهاية يومك.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <Button asChild size="sm" className="rounded-xl text-xs gap-1.5">
                  <Link to="/learn">
                    <Brain className="size-3.5" />
                    <span>مسار التعلّم</span>
                  </Link>
                </Button>
                <Button asChild size="sm" variant="secondary" className="rounded-xl text-xs gap-1.5">
                  <Link to="/stories">
                    <BookOpen className="size-3.5" />
                    <span>القصص</span>
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline" className="rounded-xl text-xs gap-1.5">
                  <Link to="/podcasts">
                    <Volume2 className="size-3.5" />
                    <span>البودكاست</span>
                  </Link>
                </Button>
              </div>
            </section>
          ) : !currentTodayCard ? (
            <section className="surface rounded-3xl p-6 text-center space-y-4">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-success/15 text-success">
                <CheckCircle2 className="size-8" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold">ممتاز! راجعت كل ما درسته اليوم</h2>
                <p className="text-xs text-muted-foreground tabular-nums">
                  أنهيت مراجعة {todayTotalCount} كلمة وجملة من دروسك وقصصك اليوم.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => resetTodayStudiedReviewProgress(lang)}
                  className="rounded-xl text-xs gap-1.5"
                >
                  <RotateCcw className="size-3.5" />
                  <span>راجع قائمة اليوم مرة أخرى</span>
                </Button>
              </div>
            </section>
          ) : (
            <section className="surface rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-lg bg-secondary px-2 py-0.5 font-semibold text-secondary-foreground">
                    {currentTodayCard.kind === "word" ? "كلمة" : "جملة"}
                  </span>
                  <span className="rounded-lg bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                    {currentTodayCard.sourceLabelAr ?? SOURCE_TYPE_LABELS[currentTodayCard.sourceType]}
                  </span>
                </div>
                <span className="text-muted-foreground tabular-nums">
                  متبقي {todayUnreviewedCount} من {todayTotalCount}
                </span>
              </div>

              <div className="py-3 text-center space-y-2.5">
                <p
                  dir={RTL_LANGS.has(currentTodayCard.lang) ? "rtl" : "ltr"}
                  className={cn(
                    "break-words font-bold leading-snug text-foreground",
                    currentTodayCard.kind === "word"
                      ? "font-display text-2xl sm:text-3xl"
                      : cn(
                          "text-base sm:text-lg",
                          RTL_LANGS.has(currentTodayCard.lang) ? "text-right" : "text-left",
                        ),
                  )}
                >
                  {currentTodayCard.target}
                </p>

                {todayRevealed && currentTodayCard.pron && (
                  <p dir="ltr" className="text-xs font-medium text-primary">
                    {currentTodayCard.pron}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const key = `today-${currentTodayCard.id}`;
                      if (speech.isPlaying && speech.activeKey === key) {
                        stopAllSpeech();
                      } else {
                        playAudio(currentTodayCard.target, {
                          lang: currentTodayCard.lang || lang,
                          key,
                        });
                      }
                    }}
                    className="h-8 rounded-xl px-3 text-xs gap-1.5"
                  >
                    {speech.isPlaying && speech.activeKey === `today-${currentTodayCard.id}` ? (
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
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      playAudio(currentTodayCard.target, {
                        lang: currentTodayCard.lang || lang,
                        rate: 0.78,
                        key: `today-slow-${currentTodayCard.id}`,
                      })
                    }
                    className="h-8 rounded-xl px-2.5 text-xs gap-1"
                  >
                    <Snail className="size-3.5" />
                    <span>بطيء</span>
                  </Button>
                </div>
              </div>

              {!todayRevealed ? (
                <Button
                  type="button"
                  onClick={() => setTodayRevealed(true)}
                  className="h-12 w-full rounded-2xl text-sm font-bold gap-2"
                >
                  <Eye className="size-4" />
                  <span>إظهار المعنى</span>
                </Button>
              ) : (
                <div className="animate-rise space-y-3">
                  <div className="rounded-2xl border border-border bg-background/70 p-4 text-center space-y-1.5">
                    <p dir="auto" className="text-base font-bold text-foreground">
                      {currentTodayCard.meaningAr}
                    </p>
                    {currentTodayCard.pron && (
                      <p dir="ltr" className="text-xs text-muted-foreground">
                        {currentTodayCard.pron}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        markTodayStudiedItemReviewed(currentTodayCard.id, true);
                        emitNiEvent("wrong", currentTodayCard.target);
                        toast("أُضيفت للمراجعة الدائمة بالتكرار المتباعد");
                      }}
                      className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-reward/50 bg-reward/12 px-3 text-xs font-bold text-reward transition hover:bg-reward/20 active:scale-95"
                    >
                      <Flag className="size-3.5" />
                      <span>ثبّتها في المراجعة</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        markTodayStudiedItemReviewed(currentTodayCard.id, false);
                        emitNiEvent("word_mastered", currentTodayCard.target);
                      }}
                      className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-success/50 bg-success/12 px-3 text-xs font-bold text-success transition hover:bg-success/20 active:scale-95"
                    >
                      <CheckCircle2 className="size-3.5" />
                      <span>أتقنتها اليوم</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {todayItems.length > 0 && (
            <div className="space-y-2">
              <h3 className="px-1 text-xs font-semibold text-muted-foreground">
                سجل ما درسته اليوم ({todayItems.length})
              </h3>
              <ul className="surface divide-y divide-border overflow-hidden rounded-2xl">
                {todayItems.map((item) => {
                  const isActive =
                    speech.isPlaying && speech.activeKey === `today-list-${item.id}`;
                  return (
                    <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span className="rounded bg-secondary px-1.5 py-0.5 font-semibold text-secondary-foreground">
                            {item.kind === "word" ? "كلمة" : "جملة"}
                          </span>
                          <span className="truncate text-muted-foreground">
                            {item.sourceLabelAr ?? SOURCE_TYPE_LABELS[item.sourceType]}
                          </span>
                          {item.reviewedToday && (
                            <span className="rounded bg-success/15 px-1.5 py-0.5 font-semibold text-success">
                              تمت مراجعتها
                            </span>
                          )}
                        </div>
                        <p
                          dir={RTL_LANGS.has(item.lang) ? "rtl" : "ltr"}
                          className="truncate text-sm font-bold text-foreground"
                        >
                          {item.target}
                        </p>
                        <p dir="auto" className="truncate text-xs text-muted-foreground">
                          {item.meaningAr}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label="استمع"
                          onClick={() =>
                            isActive
                              ? stopAllSpeech()
                              : playAudio(item.target, {
                                  lang: item.lang || lang,
                                  key: `today-list-${item.id}`,
                                })
                          }
                          className={cn(
                            "grid size-8 place-items-center rounded-full transition",
                            isActive ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                          )}
                        >
                          {isActive ? <Square className="size-3.5" /> : <Volume2 className="size-3.5" />}
                        </button>
                        {item.sourceUrl && (
                          <Link
                            to={item.sourceUrl}
                            aria-label="العودة للمصدر"
                            className="grid size-8 place-items-center rounded-full border border-border text-muted-foreground hover:text-primary"
                          >
                            <ArrowLeft className="size-3.5" />
                          </Link>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* TAB 1: SPACED REPETITION SESSION */}
      {tab === "session" && (
        <div className="mt-4 space-y-4">
          {customQueueIds !== null && (
            <div className="flex items-center justify-between rounded-xl border border-primary/40 bg-primary/8 px-3.5 py-2 text-xs">
              <span className="font-medium text-foreground">
                وضع التدريب المخصص · متبقي {sessionQueue.length} عنصر
              </span>
              <button
                type="button"
                onClick={() => setCustomQueueIds(null)}
                className="font-semibold text-primary hover:underline"
              >
                العودة للمستحقة تلقائياً
              </button>
            </div>
          )}

          {totalCount === 0 ? (
            <section className="surface rounded-3xl p-6 text-center space-y-4">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Brain className="size-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-bold">قائمة المراجعة فارغة حالياً</h2>
                <p className="text-xs leading-relaxed text-muted-foreground max-w-sm mx-auto">
                  عندما تخطئ في اختبار أي درس مدرسي، أو تضغط على علامة العلم{" "}
                  <Flag className="inline size-3.5 text-reward align-middle" /> بجانب أي كلمة أو جملة
                  في القاموس أو المسار أو التخصصات، ستظهر هنا تلقائياً للمراجعة بالتكرار المتباعد.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <Button asChild size="sm" className="rounded-xl text-xs gap-1.5">
                  <Link to="/school">
                    <GraduationCap className="size-3.5" />
                    <span>الدروس المدرسية</span>
                  </Link>
                </Button>
                <Button asChild size="sm" variant="secondary" className="rounded-xl text-xs gap-1.5">
                  <Link to="/words">
                    <BookOpen className="size-3.5" />
                    <span>تصفح القاموس</span>
                  </Link>
                </Button>
              </div>
            </section>
          ) : !currentCard ? (
            <section className="surface rounded-3xl p-6 text-center space-y-4">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-success/15 text-success">
                <CheckCircle2 className="size-8" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold">
                  {sessionReviewedCount > 0
                    ? `أحسنت! راجعت ${sessionReviewedCount} عنصراً الآن`
                    : "لا توجد مراجعات مستحقة في هذه اللحظة"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {nextUpcomingItem
                    ? `أقرب مراجعة مجدولة تلقائياً: ${formatDueRelativeAr(nextUpcomingItem.dueAt, now)}`
                    : "كل كلماتك مجدولة للفترات القادمة بنظام التكرار المتباعد."}
                </p>
              </div>

              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {schoolMistakeItems.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => startCustomPractice(schoolMistakeItems, "أخطاء الدروس")}
                    className="rounded-xl text-xs gap-1.5"
                  >
                    <Play className="size-3.5" />
                    <span>مراجعة أخطاء الدروس ({schoolMistakeItems.length})</span>
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => startCustomPractice(items, "كل الكلمات المحفوظة")}
                  className="rounded-xl text-xs gap-1.5"
                >
                  <RotateCcw className="size-3.5" />
                  <span>تدريب إضافي على الكل ({items.length})</span>
                </Button>
              </div>
            </section>
          ) : (
            <section className="surface rounded-3xl p-5 space-y-4">
              {/* Mode selector: Mixed / Write (AR->Target) / Flashcards */}
              <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/70 p-1">
                {([
                  { id: "mixed", label: "مختلط" },
                  { id: "write", label: "كتابة من العربي" },
                  { id: "flashcard", label: "بطاقات" },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setStudyMode(m.id);
                      setRevealed(false);
                      setTypedAnswer("");
                      setTypedResult("idle");
                      setHintLevel(0);
                    }}
                    className={cn(
                      "flex h-8 flex-1 items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-bold transition whitespace-nowrap",
                      studyMode === m.id
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {m.id === "write" && <Keyboard className="size-3 shrink-0" />}
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>

              {/* Top Card Meta */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-lg bg-secondary px-2 py-0.5 font-semibold text-secondary-foreground">
                    {KIND_LABELS[currentCard.kind]}
                  </span>
                  {currentCard.mistakeFlag && (
                    <span className="rounded-lg bg-destructive/12 px-2 py-0.5 font-semibold text-destructive">
                      أخطأت فيها{currentCard.lapses > 1 ? ` (${currentCard.lapses}×)` : ""}
                    </span>
                  )}
                  {currentCard.manualFlag && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-reward/15 px-2 py-0.5 font-semibold text-reward">
                      <Flag className="size-3 fill-current" />
                      صعبة
                    </span>
                  )}
                </div>

                <span className="flex items-center gap-1 text-muted-foreground tabular-nums">
                  <CalendarClock className="size-3.5" />
                  {currentCard.repetitions === 0
                    ? "مراجعة جديدة"
                    : `التكرار #${currentCard.repetitions} · كل ${currentCard.intervalDays} يوم`}
                </span>
              </div>

              {/* Source & Link Back */}
              {(currentCard.sourceLabelAr || currentCard.sourceUrl) && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-1.5 text-[11px]">
                  <span className="text-muted-foreground truncate">
                    {currentCard.sourceLabelAr ?? SOURCE_TYPE_LABELS[currentCard.sourceType]}
                  </span>
                  {currentCard.sourceUrl && (
                    <Link
                      to={currentCard.sourceUrl}
                      className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-primary hover:underline"
                    >
                      <span>فتح الدرس</span>
                      <ArrowLeft className="size-3" />
                    </Link>
                  )}
                </div>
              )}

              {/* Prompt / Target Content */}
              {isSessionWriteCard && !revealed ? (
                <div className="space-y-3 py-2 text-center">
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[10.5px] font-bold text-primary">
                    <Keyboard className="size-3" />
                    اكتب المقابل بلغة التعلّم
                  </span>
                  <p dir="auto" className="break-words font-display text-2xl font-bold leading-snug text-foreground sm:text-3xl">
                    {currentCard.meaningAr}
                  </p>
                  {hintLevel > 0 && (
                    <p dir={RTL_LANGS.has(currentCard.lang) ? "rtl" : "ltr"} className="font-mono text-xs tracking-widest text-primary">
                      {buildHintForTarget(expectedSessionAnswer, hintLevel)}
                    </p>
                  )}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleCheckTypedAnswer(expectedSessionAnswer, currentCard.lang || lang);
                    }}
                    className="space-y-2.5 pt-1"
                  >
                    <input
                      type="text"
                      value={typedAnswer}
                      onChange={(e) => setTypedAnswer(e.target.value)}
                      dir={RTL_LANGS.has(currentCard.lang) ? "rtl" : "ltr"}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder="اكتب الكلمة أو الجملة هنا..."
                      className="h-12 w-full rounded-2xl border border-border bg-background px-4 text-center text-base font-semibold outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        type="submit"
                        disabled={!typedAnswer.trim()}
                        className="h-11 flex-1 rounded-2xl text-sm font-bold"
                      >
                        تحقق من إجابتي
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setHintLevel((h) => h + 1)}
                        className="h-11 gap-1 rounded-2xl px-3 text-xs font-bold"
                      >
                        <Lightbulb className="size-3.5" />
                        <span>تلميح</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setRevealed(true)}
                        className="h-11 rounded-2xl px-3 text-xs text-muted-foreground"
                      >
                        إظهار
                      </Button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="py-3 text-center space-y-2.5">
                  {typedResult !== "idle" && (
                    <div
                      className={cn(
                        "mx-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
                        typedResult === "correct"
                          ? "bg-success/15 text-success"
                          : "bg-destructive/15 text-destructive",
                      )}
                    >
                      {typedResult === "correct" ? (
                        <>
                          <CheckCircle2 className="size-3.5" />
                          <span>إجابتك صحيحة!</span>
                        </>
                      ) : (
                        <>
                          <X className="size-3.5" />
                          <span>كتبت: «{typedAnswer}»</span>
                        </>
                      )}
                    </div>
                  )}

                  <p
                    dir={RTL_LANGS.has(currentCard.lang) ? "rtl" : "ltr"}
                    className={cn(
                      "break-words font-bold leading-snug text-foreground",
                      currentCard.kind === "word"
                        ? "font-display text-2xl sm:text-3xl"
                        : cn(
                            "text-base sm:text-lg",
                            RTL_LANGS.has(currentCard.lang) ? "text-right" : "text-left",
                          ),
                    )}
                  >
                    {currentCard.target}
                  </p>

                  {currentCard.pron && (
                    <p dir="auto" className="text-xs font-medium text-primary">
                      {currentCard.pron}
                    </p>
                  )}

                  {/* Audio Controls */}
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const cleanText = currentCard.target.replace(/\.{3,}/g, "blank");
                        const key = `rev-${currentCard.id}`;
                        if (speech.isPlaying && speech.activeKey === key) {
                          stopAllSpeech();
                        } else {
                          playAudio(cleanText, { lang: currentCard.lang || lang, key });
                        }
                      }}
                      className="h-8 rounded-xl px-3 text-xs gap-1.5"
                    >
                      {speech.isPlaying && speech.activeKey === `rev-${currentCard.id}` ? (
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

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        playAudio(
                          currentCard.target.replace(/\.{3,}/g, "blank"),
                          {
                            lang: currentCard.lang || lang,
                            rate: 0.78,
                            key: `rev-slow-${currentCard.id}`,
                          },
                        )
                      }
                      className="h-8 rounded-xl px-2.5 text-xs gap-1"
                    >
                      <Snail className="size-3.5" />
                      <span>بطيء</span>
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemoveFromSession(currentCard.id)}
                      title="أزِل من قائمة المراجعة"
                      className="h-8 rounded-xl px-2.5 text-xs text-muted-foreground hover:text-destructive gap-1"
                    >
                      <Trash2 className="size-3.5" />
                      <span>تم إتقانها</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* Reveal / Answer & SM-2 Rating */}
              {!revealed ? (
                !isSessionWriteCard && (
                  <Button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="h-12 w-full rounded-2xl text-sm font-bold gap-2"
                  >
                    <Eye className="size-4" />
                    <span>إظهار المعنى والإجابة</span>
                  </Button>
                )
              ) : (
                <div className="animate-rise space-y-4">
                  <div className="rounded-2xl border border-border bg-background/70 p-4 space-y-2 text-start">
                    {currentCard.answerEn && (
                      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                        <span className="text-[11px] font-medium text-muted-foreground shrink-0">
                          الإجابة:
                        </span>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            dir={RTL_LANGS.has(currentCard.lang) ? "rtl" : "ltr"}
                            className="text-sm font-bold text-primary break-words"
                          >
                            {currentCard.answerEn}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              playAudio(currentCard.answerEn!, { lang: currentCard.lang || lang })
                            }
                            aria-label="استمع للإجابة"
                            className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground"
                          >
                            <Volume2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    <p dir="auto" className="text-sm font-bold leading-relaxed text-foreground">
                      {currentCard.meaningAr}
                    </p>

                    {currentCard.exampleEn && (
                      <div className="pt-1 border-t border-border/50 space-y-0.5">
                        <p
                          dir={RTL_LANGS.has(currentCard.lang) ? "rtl" : "ltr"}
                          className={cn(
                            "text-xs font-medium text-foreground/90",
                            RTL_LANGS.has(currentCard.lang) ? "text-right" : "text-left",
                          )}
                        >
                          {currentCard.exampleEn}
                        </p>
                        {currentCard.exampleAr && (
                          <p dir="auto" className="text-[11px] text-muted-foreground">{currentCard.exampleAr}</p>
                        )}
                      </div>
                    )}

                    {currentCard.noteAr && (
                      <p className="text-[11px] leading-relaxed text-muted-foreground pt-0.5">
                        {currentCard.noteAr}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-center text-[11px] text-muted-foreground">
                      قيّم مدى تذكرك ليتم جدولة المراجعة القادمة تلقائياً:
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleGradeCard("again")}
                        className="flex flex-col items-center justify-center rounded-xl border border-destructive/40 bg-destructive/10 px-1.5 py-2.5 text-center transition hover:bg-destructive/15 active:scale-95"
                      >
                        <span className="text-xs font-bold text-destructive">أعد</span>
                        <span className="mt-0.5 text-[10px] text-muted-foreground">10 دقائق</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleGradeCard("hard")}
                        className="flex flex-col items-center justify-center rounded-xl border border-reward/50 bg-reward/12 px-1.5 py-2.5 text-center transition hover:bg-reward/20 active:scale-95"
                      >
                        <span className="text-xs font-bold text-reward">صعبة</span>
                        <span className="mt-0.5 text-[10px] text-muted-foreground">
                          {previewIntervalLabelAr(currentCard, "hard")}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleGradeCard("good")}
                        className="flex flex-col items-center justify-center rounded-xl border border-primary/50 bg-primary/12 px-1.5 py-2.5 text-center transition hover:bg-primary/20 active:scale-95"
                      >
                        <span className="text-xs font-bold text-primary">جيدة</span>
                        <span className="mt-0.5 text-[10px] text-muted-foreground">
                          {previewIntervalLabelAr(currentCard, "good")}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleGradeCard("easy")}
                        className="flex flex-col items-center justify-center rounded-xl border border-success/50 bg-success/12 px-1.5 py-2.5 text-center transition hover:bg-success/20 active:scale-95"
                      >
                        <span className="text-xs font-bold text-success">سهلة</span>
                        <span className="mt-0.5 text-[10px] text-muted-foreground">
                          {previewIntervalLabelAr(currentCard, "easy")}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 2: ALL SAVED & MISTAKE ITEMS */}
      {tab === "all" && (
        <div className="mt-4 space-y-3">
          {/* Search */}
          <div className="flex items-center gap-2 rounded-xl bg-muted px-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث في الكلمات الصعبة أو أخطاء الدروس..."
              className="h-10 min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="مسح البحث"
                className="grid size-6 place-items-center text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          {/* Source filter pills */}
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
                ["all", `الكل (${totalCount})`],
                ["due", `مستحقة (${dueCount})`],
                ["school_mistakes", `أخطاء الدروس (${schoolMistakeItems.length})`],
                ["manual", `معلّمة يدوياً (${manualItems.length})`],
                ["mastered", `مُتقنة (${masteredItems.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSourceFilter(id)}
                className={cn(
                  "h-8 shrink-0 rounded-lg px-3 text-[11px] font-medium whitespace-nowrap transition",
                  sourceFilter === id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Kind filter + Start practice on filtered */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {(
                [
                  ["all", "الكل"],
                  ["word", "كلمات"],
                  ["sentence", "جمل"],
                  ["school_question", "أسئلة"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setKindFilter(id)}
                  className={cn(
                    "rounded-md px-2 py-1 text-[11px] font-medium transition",
                    kindFilter === id
                      ? "bg-secondary text-secondary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {filteredList.length > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={() => startCustomPractice(filteredList, "القائمة المحددة")}
                className="h-8 rounded-lg px-3 text-[11px] font-semibold gap-1"
              >
                <Play className="size-3" />
                <span>راجع هذه القائمة ({filteredList.length})</span>
              </Button>
            )}
          </div>

          {filteredList.length === 0 ? (
            <div className="surface rounded-2xl px-4 py-10 text-center text-xs text-muted-foreground">
              لا توجد عناصر مطابقة للفلتر الحالي.
            </div>
          ) : (
            <ul
              className={
                isTablet
                  ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                  : "surface divide-y divide-border overflow-hidden rounded-2xl"
              }
            >
              {filteredList.map((item) => {
                const isDue = item.dueAt <= now;
                const isActive =
                  speech.isPlaying && speech.activeKey === `rev-list-${item.id}`;
                return (
                  <li
                    key={item.id}
                    className={cn("px-4 py-3 space-y-2", isTablet && "surface rounded-2xl")}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span className="rounded bg-secondary px-1.5 py-0.5 font-semibold text-secondary-foreground">
                            {KIND_LABELS[item.kind]}
                          </span>
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 font-medium tabular-nums",
                              isDue
                                ? "bg-primary/15 text-primary"
                                : "bg-muted text-muted-foreground",
                            )}
                          >
                            {formatDueRelativeAr(item.dueAt, now)}
                          </span>
                          {item.lapses > 0 && (
                            <span className="rounded bg-destructive/12 px-1.5 py-0.5 font-medium text-destructive tabular-nums">
                              أخطاء: {item.lapses}
                            </span>
                          )}
                          {item.sourceLabelAr && (
                            <span className="truncate text-muted-foreground">
                              · {item.sourceLabelAr}
                            </span>
                          )}
                        </div>

                        <p
                          dir={RTL_LANGS.has(item.lang) ? "rtl" : "ltr"}
                          className={cn(
                            "break-words text-sm font-bold text-foreground",
                            RTL_LANGS.has(item.lang) ? "text-right" : "text-left",
                          )}
                        >
                          {item.target}
                        </p>

                        {item.answerEn && (
                          <p
                            dir={RTL_LANGS.has(item.lang) ? "rtl" : "ltr"}
                            className={cn(
                              "text-xs font-semibold text-primary",
                              RTL_LANGS.has(item.lang) ? "text-right" : "text-left",
                            )}
                          >
                            الإجابة: {item.answerEn}
                          </p>
                        )}

                        <p dir="auto" className="text-xs text-muted-foreground break-words">
                          {item.meaningAr}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 pt-0.5">
                        <button
                          type="button"
                          aria-label="استمع"
                          onClick={() =>
                            isActive
                              ? stopAllSpeech()
                              : playAudio(
                                  item.target.replace(/\.{3,}/g, "blank"),
                                  {
                                    lang: item.lang || lang,
                                    key: `rev-list-${item.id}`,
                                  },
                                )
                          }
                          className={cn(
                            "grid size-8 place-items-center rounded-full transition",
                            isActive
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground",
                          )}
                        >
                          {isActive ? (
                            <Square className="size-3.5" />
                          ) : (
                            <Volume2 className="size-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          title="راجع هذا العنصر الآن"
                          aria-label="راجع الآن"
                          onClick={() => {
                            resetItemDueNow(item.id);
                            setCustomQueueIds([
                              item.id,
                              ...dueItems.filter((d) => d.id !== item.id).map((d) => d.id),
                            ]);
                            setTab("session");
                          }}
                          className="grid size-8 place-items-center rounded-full border border-border text-muted-foreground hover:text-primary transition"
                        >
                          <Sparkles className="size-3.5" />
                        </button>

                        <button
                          type="button"
                          title="حذف من المراجعة"
                          aria-label="حذف"
                          onClick={() => {
                            removeReviewItem(item.id);
                            toast("تم الحذف من المراجعة");
                          }}
                          className="grid size-8 place-items-center rounded-full border border-border text-muted-foreground hover:text-destructive transition"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {totalCount > 0 && (
            <div className="pt-2 flex justify-end">
              {!confirmClearAll ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="text-xs text-muted-foreground hover:text-destructive transition"
                >
                  تفريغ قائمة المراجعة بالكامل
                </button>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs">
                  <span className="text-destructive font-medium">هل أنت متأكد من مسح كل القائمة؟</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      clearAllReviewItems(lang);
                      setConfirmClearAll(false);
                      setCustomQueueIds(null);
                      toast("تم مسح قائمة المراجعة");
                    }}
                    className="h-7 px-2.5 text-[11px]"
                  >
                    نعم، امسح الكل
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setConfirmClearAll(false)}
                    className="h-7 px-2.5 text-[11px]"
                  >
                    إلغاء
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
