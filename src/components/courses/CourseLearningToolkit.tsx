import React, { useMemo, useState } from "react";
import {
  BadgeCheck,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  HelpCircle,
  Layers,
  MessageSquarePlus,
  Plus,
  RotateCcw,
  Send,
  Star,
  ThumbsUp,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  sanitizeFilename,
  validateSafeMediaUrl,
} from "../../lib/coursesSecurity";
import type { Course } from "../../lib/coursesStore";
import {
  addCourseReview,
  addFlashcard,
  addQaPost,
  addQaReply,
  deleteFlashcard,
  rateFlashcard,
  recordQuizAttempt,
  submitCourseAssignment,
  toggleQaUpvote,
  toggleReviewHelpful,
  useCoursesSuperState,
  type CourseResourceItem,
} from "../../lib/coursesSuperStore";
import { cn } from "../../lib/utils";

export type ToolkitTab =
  | "resources"
  | "quiz"
  | "flashcards"
  | "assignments"
  | "qa"
  | "reviews";

const KIND_LABELS: Record<CourseResourceItem["kind"], string> = {
  summary: "ملخص شامل",
  cheatsheet: "ورقة مرجعية",
  vocab: "قائمة مفردات",
  template: "قوالب تطبيقية",
};

const BOX_LABELS: Record<0 | 1 | 2 | 3, { label: string; color: string }> = {
  0: { label: "جديدة", color: "text-muted-foreground" },
  1: { label: "تحتاج تكرار", color: "text-rose-600 dark:text-rose-400" },
  2: { label: "قيد التثبيت", color: "text-amber-600 dark:text-amber-400" },
  3: { label: "متقَنة", color: "text-emerald-600 dark:text-emerald-400" },
};

export function CourseLearningToolkit({
  courses,
  course,
  activeLessonTitle,
  studentName,
  initialTab = "quiz",
}: {
  courses: Course[];
  course: Course;
  activeLessonTitle?: string;
  studentName: string;
  initialTab?: ToolkitTab;
}) {
  const superState = useCoursesSuperState(courses);
  const [tab, setTab] = useState<ToolkitTab>(initialTab);

  // Resource reader modal
  const [readingRes, setReadingRes] = useState<CourseResourceItem | null>(null);

  // Quiz state
  const courseQuestions = superState.quizzes[course.id] ?? [];
  const courseAttempts = useMemo(
    () => superState.quizAttempts.filter((a) => a.courseId === course.id),
    [superState.quizAttempts, course.id],
  );
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submittedQuiz, setSubmittedQuiz] = useState(false);

  // Flashcards state
  const courseCards = useMemo(
    () => superState.flashcards.filter((c) => c.courseId === course.id),
    [superState.flashcards, course.id],
  );
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [newCardOpen, setNewCardOpen] = useState(false);
  const [cardFront, setCardFront] = useState("");
  const [cardBack, setCardBack] = useState("");
  const [cardExample, setCardExample] = useState("");

  // Assignments state
  const courseAssignments = useMemo(
    () => superState.assignments.filter((a) => a.courseId === course.id),
    [superState.assignments, course.id],
  );
  const [draftSubmissions, setDraftSubmissions] = useState<Record<string, { text: string; link: string }>>({});

  // Q&A state
  const [qaFilter, setQaFilter] = useState<"all" | "answered">("all");
  const [newQuestion, setNewQuestion] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const courseQa = useMemo(() => {
    const list = superState.qaPosts.filter((q) => q.courseId === course.id);
    return qaFilter === "answered" ? list.filter((q) => q.answeredByInstructor) : list;
  }, [superState.qaPosts, course.id, qaFilter]);

  // Reviews state
  const courseReviews = useMemo(
    () => superState.reviews.filter((r) => r.courseId === course.id),
    [superState.reviews, course.id],
  );
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  // Resources
  const courseResources = useMemo(
    () => superState.resources.filter((r) => r.courseId === course.id),
    [superState.resources, course.id],
  );

  const avgReviewRating = useMemo(() => {
    if (courseReviews.length === 0) return course.rating;
    const sum = courseReviews.reduce((s, r) => s + r.rating, 0);
    return Number((sum / courseReviews.length).toFixed(1));
  }, [courseReviews, course.rating]);

  const safeCardIdx = courseCards.length > 0 ? cardIdx % courseCards.length : 0;
  const activeCard = courseCards[safeCardIdx] ?? null;
  const masteredCount = courseCards.filter((c) => c.box === 3).length;

  const tabs: Array<{ id: ToolkitTab; label: string; count?: number; icon: typeof BookOpen }> = [
    { id: "quiz", label: "الاختبار", count: courseQuestions.length, icon: ClipboardCheck },
    { id: "flashcards", label: "البطاقات", count: courseCards.length, icon: Layers },
    { id: "assignments", label: "الواجبات", count: courseAssignments.length, icon: FileText },
    { id: "resources", label: "الملخصات", count: courseResources.length, icon: BookOpen },
    { id: "qa", label: "الأسئلة", count: courseQa.length, icon: HelpCircle },
    { id: "reviews", label: "التقييمات", count: courseReviews.length, icon: Star },
  ];

  const handleSubmitQuiz = () => {
    if (courseQuestions.length === 0) return;
    const answersArr = courseQuestions.map((_, i) => selectedAnswers[i] ?? -1);
    if (answersArr.includes(-1)) {
      toast.info("أجب عن جميع الأسئلة أولاً لرؤية درجتك الدقيقة");
      return;
    }
    const res = recordQuizAttempt(courses, course.id, answersArr);
    setSubmittedQuiz(true);
    toast.success(`انتهى الاختبار! نتيجتك: ${res.score}/${res.total} (${res.percent}%)`);
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setSubmittedQuiz(false);
  };

  const handleDownloadResource = (res: CourseResourceItem) => {
    const blob = new Blob([`${res.title}\n\n${res.content}`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${sanitizeFilename(res.id, "resource")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تنزيل الملخص");
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardFront.trim() || !cardBack.trim()) return;
    addFlashcard(courses, {
      courseId: course.id,
      front: cardFront.trim(),
      back: cardBack.trim(),
      example: cardExample.trim() || undefined,
    });
    setCardFront("");
    setCardBack("");
    setCardExample("");
    setNewCardOpen(false);
    setCardIdx(0);
    setFlipped(false);
    toast.success("أُضيفت البطاقة إلى مجموعة المراجعة");
  };

  const handleRateCard = (rating: "hard" | "good" | "easy") => {
    if (!activeCard) return;
    rateFlashcard(courses, activeCard.id, rating);
    setFlipped(false);
    setTimeout(() => setCardIdx((i) => i + 1), 160);
    if (rating === "easy") toast.success("أحسنت! انتقلت البطاقة إلى «متقَنة»");
  };

  const handlePostQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    addQaPost(courses, {
      courseId: course.id,
      lessonTitle: activeLessonTitle,
      author: studentName,
      question: newQuestion.trim(),
    });
    setNewQuestion("");
    toast.success("تم نشر سؤالك في منتدى الدورة");
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    addCourseReview(courses, {
      courseId: course.id,
      author: studentName,
      rating: reviewRating,
      comment: reviewText.trim(),
    });
    setReviewText("");
    setReviewRating(5);
    toast.success("شكراً لتقييمك! تمت إضافته بنجاح");
  };

  return (
    <section
      aria-label="أدوات التعلم التفاعلية"
      className="overflow-hidden rounded-[26px] border border-[#E4D6C4] bg-white shadow-xs dark:border-[#34261E] dark:bg-[#1E1510]"
    >
      {/* Tab bar */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-[#E8DACA] bg-[#FAF4EC] p-2 dark:border-[#34261E] dark:bg-[#241913]">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-2xl px-3.5 text-xs font-extrabold transition active:scale-95 whitespace-nowrap",
                active
                  ? "bg-[#231914] text-[#FAF4EC] shadow-xs dark:bg-[#B86A3D] dark:text-white"
                  : "text-[#5C4639] hover:bg-black/5 dark:text-[#D9C7B5] dark:hover:bg-white/10",
              )}
            >
              <Icon className="size-3.5" />
              <span>{item.label}</span>
              {typeof item.count === "number" && item.count > 0 && (
                <span
                  className={cn(
                    "tabular-nums text-[10.5px]",
                    active ? "opacity-80" : "opacity-60",
                  )}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="p-4 sm:p-5">
        {/* ================= QUIZ ================= */}
        {tab === "quiz" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-extrabold">اختبار الفهم التفاعلي</h3>
                <p className="text-xs text-muted-foreground">
                  {courseQuestions.length} أسئلة · تصحيح فوري مع شرح الإجابة الصحيحة
                </p>
              </div>
              {courseAttempts.length > 0 && (
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3E766F] tabular-nums">
                  <Trophy className="size-4" />
                  <span>أفضل نتيجة: {Math.max(...courseAttempts.map((a) => a.percent))}%</span>
                </div>
              )}
            </div>

            {courseQuestions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                لا توجد أسئلة لهذا الكورس بعد — يمكنك إضافتها من «لوحة الأستاذ ← بنك الأسئلة».
              </div>
            ) : (
              <>
                <div className="space-y-3.5">
                  {courseQuestions.map((q, qIdx) => {
                    const picked = selectedAnswers[qIdx];
                    const isCorrect = picked === q.correctIndex;
                    return (
                      <article
                        key={q.id}
                        className="rounded-2xl border border-[#EAE0D3] bg-[#FCF8F3] p-4 dark:border-[#34261E] dark:bg-[#261B15]"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm font-extrabold leading-relaxed">
                            <span className="me-1.5 text-[#B86A3D] tabular-nums">{qIdx + 1}.</span>
                            {q.question}
                          </p>
                          <span className="shrink-0 text-[10.5px] font-semibold text-muted-foreground">
                            {q.difficulty === "easy" ? "سهل" : q.difficulty === "medium" ? "متوسط" : "متقدّم"}
                          </span>
                        </div>

                        <div className="mt-3 grid gap-2">
                          {q.options.map((opt, optIdx) => {
                            const selected = picked === optIdx;
                            const revealRight = submittedQuiz && optIdx === q.correctIndex;
                            const revealWrong = submittedQuiz && selected && !isCorrect;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                disabled={submittedQuiz}
                                onClick={() =>
                                  setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                                }
                                className={cn(
                                  "flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-right text-xs font-bold transition active:scale-[0.99]",
                                  revealRight
                                    ? "border-emerald-500 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200"
                                    : revealWrong
                                      ? "border-rose-500 bg-rose-500/12 text-rose-800 dark:text-rose-200"
                                      : selected
                                        ? "border-[#B86A3D] bg-[#B86A3D]/14 text-[#231914] dark:text-[#FAF4EC]"
                                        : "border-[#E3D5C5] bg-white text-[#3F2E24] hover:border-[#B86A3D]/60 dark:border-[#3A2B22] dark:bg-[#1E1510] dark:text-[#E5D6C7]",
                                )}
                              >
                                <span>{opt}</span>
                                {revealRight && <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />}
                              </button>
                            );
                          })}
                        </div>

                        {submittedQuiz && (
                          <p className="mt-3 rounded-xl bg-white/80 px-3 py-2 text-[11.5px] leading-relaxed text-[#4C382B] dark:bg-black/25 dark:text-[#DFCBB7]">
                            <strong className="me-1">الشرح:</strong>
                            {q.explanation}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {!submittedQuiz ? (
                    <button
                      type="button"
                      onClick={handleSubmitQuiz}
                      className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#231914] px-6 text-xs font-extrabold text-[#FAF4EC] transition hover:opacity-95 active:scale-95 dark:bg-[#B86A3D] dark:text-white"
                    >
                      <Check className="size-4" />
                      <span>تصحيح الاختبار</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResetQuiz}
                      className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#B86A3D] px-5 text-xs font-extrabold text-white transition hover:opacity-95 active:scale-95"
                    >
                      <RotateCcw className="size-4" />
                      <span>إعادة المحاولة</span>
                    </button>
                  )}

                  {submittedQuiz && courseAttempts[0] && (
                    <span className="text-xs font-extrabold text-[#3E766F] tabular-nums">
                      نتيجتك الأخيرة: {courseAttempts[0].score} من {courseAttempts[0].total} ({courseAttempts[0].percent}%)
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* ================= FLASHCARDS ================= */}
        {tab === "flashcards" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-extrabold">بطاقات المراجعة الذكية</h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  متقَنة {masteredCount} من {courseCards.length} · اضغط على البطاقة لقلبها
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewCardOpen((o) => !o)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DFCFC0] bg-[#FAF4EC] px-3 text-xs font-extrabold text-[#231914] dark:border-[#3A2B22] dark:bg-[#2A1E17] dark:text-[#FAF4EC]"
              >
                <Plus className="size-3.5" />
                <span>بطاقة جديدة</span>
              </button>
            </div>

            {newCardOpen && (
              <form
                onSubmit={handleAddCard}
                className="grid gap-2.5 rounded-2xl border border-[#E4D6C4] bg-[#FCF8F3] p-3.5 dark:border-[#3A2B22] dark:bg-[#261B15]"
              >
                <input
                  value={cardFront}
                  onChange={(e) => setCardFront(e.target.value)}
                  placeholder="الوجه الأمامي (العبارة أو المصطلح)..."
                  className="h-10 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
                />
                <input
                  value={cardBack}
                  onChange={(e) => setCardBack(e.target.value)}
                  placeholder="الوجه الخلفي (المعنى أو الشرح)..."
                  className="h-10 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
                />
                <input
                  value={cardExample}
                  onChange={(e) => setCardExample(e.target.value)}
                  placeholder="مثال في جملة (اختياري)..."
                  className="h-10 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="h-9 rounded-xl bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                  >
                    حفظ البطاقة
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewCardOpen(false)}
                    className="h-9 rounded-xl border border-border px-3 text-xs font-bold text-muted-foreground"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            )}

            {!activeCard ? (
              <div className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                لا توجد بطاقات بعد — أضف أول بطاقة مراجعة خاصة بك!
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className={cn(
                    "relative flex min-h-[190px] w-full flex-col items-center justify-center rounded-3xl border p-6 text-center transition-all duration-200 active:scale-[0.99]",
                    flipped
                      ? "border-[#3E766F]/45 bg-gradient-to-br from-[#EAF5F3] to-[#D6EAE6] text-[#1A3531] dark:from-[#1A3531] dark:to-[#122623] dark:text-[#E8FAF6]"
                      : "border-[#3E2C21] bg-[radial-gradient(circle_at_20%_15%,#4A3427_0%,#251A13_100%)] text-[#FAF4EC]",
                  )}
                >
                  <span className="mb-2 text-[10.5px] font-bold opacity-75 tabular-nums">
                    {safeCardIdx + 1} / {courseCards.length} · {BOX_LABELS[activeCard.box].label}
                  </span>

                  {!flipped ? (
                    <>
                      <p dir="ltr" className="font-display text-2xl font-black tracking-tight sm:text-3xl">
                        {activeCard.front}
                      </p>
                      {activeCard.phonetic && (
                        <p dir="ltr" className="mt-1.5 font-mono text-xs text-[#E5B885]">
                          {activeCard.phonetic}
                        </p>
                      )}
                      <p className="mt-5 text-[11px] opacity-65">اضغط لإظهار المعنى والمثال</p>
                    </>
                  ) : (
                    <>
                      <p className="font-display text-xl font-black sm:text-2xl">{activeCard.back}</p>
                      {activeCard.example && (
                        <p dir="ltr" className="mt-3 max-w-md text-xs leading-relaxed opacity-85">
                          “{activeCard.example}”
                        </p>
                      )}
                    </>
                  )}
                </button>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRateCard("hard")}
                    className="h-11 rounded-2xl border border-rose-300 bg-rose-50 text-xs font-extrabold text-rose-700 transition active:scale-95 dark:border-rose-500/35 dark:bg-rose-500/12 dark:text-rose-300"
                  >
                    صعبة
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRateCard("good")}
                    className="h-11 rounded-2xl border border-amber-300 bg-amber-50 text-xs font-extrabold text-amber-800 transition active:scale-95 dark:border-amber-500/35 dark:bg-amber-500/12 dark:text-amber-300"
                  >
                    أراجعها
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRateCard("easy")}
                    className="h-11 rounded-2xl border border-emerald-300 bg-emerald-50 text-xs font-extrabold text-emerald-800 transition active:scale-95 dark:border-emerald-500/35 dark:bg-emerald-500/12 dark:text-emerald-300"
                  >
                    أعرفها تماماً
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                  <button
                    type="button"
                    onClick={() => {
                      deleteFlashcard(courses, activeCard.id);
                      setFlipped(false);
                      toast.info("تم حذف البطاقة");
                    }}
                    className="inline-flex items-center gap-1 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                    <span>حذف هذه البطاقة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setCardIdx((i) => i + 1);
                    }}
                    className="font-bold text-[#9E522B] dark:text-[#E5B885]"
                  >
                    البطاقة التالية ←
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= ASSIGNMENTS ================= */}
        {tab === "assignments" && (
          <div className="space-y-3.5">
            {courseAssignments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                لا توجد واجبات مطلوبة في هذا الكورس حالياً.
              </div>
            ) : (
              courseAssignments.map((asg) => {
                const draft = draftSubmissions[asg.id] ?? { text: "", link: "" };
                return (
                  <article
                    key={asg.id}
                    className="space-y-3 rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] p-4 dark:border-[#34261E] dark:bg-[#261B15]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="font-display text-sm font-extrabold">{asg.title}</h4>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {asg.dueLabel}
                          {asg.grade !== undefined && ` · الدرجة: ${asg.grade}/100`}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "text-[11px] font-extrabold",
                          asg.status === "graded"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : asg.status === "submitted"
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-[#9E522B] dark:text-[#E5B885]",
                        )}
                      >
                        {asg.status === "graded"
                          ? "تم التصحيح"
                          : asg.status === "submitted"
                            ? "بانتظار التقييم"
                            : "قيد المطلوب"}
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {asg.instructions}
                    </p>

                    <div className="space-y-1">
                      <p className="text-[11px] font-extrabold">معايير التقييم:</p>
                      <ul className="space-y-1 text-[11.5px] text-muted-foreground">
                        {asg.rubric.map((item, idx) => (
                          <li key={idx} className="flex items-center gap-1.5">
                            <Check className="size-3.5 shrink-0 text-[#B86A3D]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {asg.status === "graded" && asg.instructorFeedback && (
                      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-900 dark:text-emerald-100">
                        <strong className="me-1">ملاحظة الأستاذ:</strong>
                        {asg.instructorFeedback}
                      </div>
                    )}

                    {asg.status === "pending" && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!draft.text.trim()) {
                            toast.info("اكتب حلك أو ملاحظتك قبل التسليم");
                            return;
                          }
                          let safeLink: string | undefined;
                          if (draft.link.trim()) {
                            const check = validateSafeMediaUrl(draft.link, { allowAnyHttps: true });
                            if (!check.ok) {
                              toast.error(check.error);
                              return;
                            }
                            safeLink = check.url;
                          }
                          submitCourseAssignment(courses, asg.id, draft.text, safeLink);
                          toast.success("تم تسليم الواجب بنجاح!");
                        }}
                        className="space-y-2 pt-1"
                      >
                        <textarea
                          rows={2}
                          value={draft.text}
                          onChange={(e) =>
                            setDraftSubmissions((prev) => ({
                              ...prev,
                              [asg.id]: { ...draft, text: e.target.value },
                            }))
                          }
                          placeholder="اكتب نص الإجابة أو ملخص العمل..."
                          className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none focus:border-[#B86A3D]"
                        />
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="url"
                            dir="ltr"
                            value={draft.link}
                            onChange={(e) =>
                              setDraftSubmissions((prev) => ({
                                ...prev,
                                [asg.id]: { ...draft, link: e.target.value },
                              }))
                            }
                            placeholder="رابط تسجيل صوتي أو ملف (اختياري)"
                            className="h-9 flex-1 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
                          />
                          <button
                            type="submit"
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                          >
                            <Send className="size-3.5" />
                            <span>تسليم الواجب</span>
                          </button>
                        </div>
                      </form>
                    )}
                  </article>
                );
              })
            )}
          </div>
        )}

        {/* ================= RESOURCES ================= */}
        {tab === "resources" && (
          <div className="space-y-2.5">
            {courseResources.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                لا توجد مرفقات أو ملخصات مضافة لهذا الكورس بعد.
              </div>
            ) : (
              courseResources.map((res) => (
                <article
                  key={res.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] px-4 py-3.5 dark:border-[#34261E] dark:bg-[#261B15]"
                >
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate font-display text-sm font-extrabold">{res.title}</h4>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {KIND_LABELS[res.kind]} · {res.sizeLabel}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReadingRes(res)}
                      className="h-9 rounded-xl bg-[#231914] px-3.5 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                    >
                      قراءة
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadResource(res)}
                      aria-label="تنزيل الملخص"
                      className="grid size-9 place-items-center rounded-xl border border-[#DECFC0] bg-white text-[#231914] dark:border-[#3A2B22] dark:bg-[#1E1510] dark:text-[#FAF4EC]"
                    >
                      <Download className="size-4" />
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {/* ================= Q&A ================= */}
        {tab === "qa" && (
          <div className="space-y-4">
            <form onSubmit={handlePostQuestion} className="flex gap-2">
              <input
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="اسأل الأستاذ أو زملاء الدورة..."
                className="h-11 flex-1 rounded-2xl border border-input bg-background px-4 text-xs outline-none focus:border-[#B86A3D]"
              />
              <button
                type="submit"
                className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
              >
                <MessageSquarePlus className="size-4" />
                <span>اسأل</span>
              </button>
            </form>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQaFilter("all")}
                className={cn(
                  "h-8 rounded-xl px-3 text-xs font-bold transition",
                  qaFilter === "all"
                    ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#FAF4EC] dark:text-[#231914]"
                    : "bg-[#F3EADF] text-[#4C382B] dark:bg-[#2A1E17] dark:text-[#D9C7B5]",
                )}
              >
                كل الأسئلة
              </button>
              <button
                type="button"
                onClick={() => setQaFilter("answered")}
                className={cn(
                  "h-8 rounded-xl px-3 text-xs font-bold transition",
                  qaFilter === "answered"
                    ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#FAF4EC] dark:text-[#231914]"
                    : "bg-[#F3EADF] text-[#4C382B] dark:bg-[#2A1E17] dark:text-[#D9C7B5]",
                )}
              >
                مُجاب من الأستاذ
              </button>
            </div>

            <div className="space-y-3">
              {courseQa.map((post) => (
                <article
                  key={post.id}
                  className="space-y-3 rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] p-4 dark:border-[#34261E] dark:bg-[#261B15]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold text-muted-foreground">
                        {post.author}
                        {post.lessonTitle && ` · ${post.lessonTitle}`}
                      </p>
                      <p className="mt-1 text-sm font-extrabold leading-relaxed">{post.question}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleQaUpvote(courses, post.id)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold tabular-nums transition active:scale-95",
                        post.upvotedByMe
                          ? "border-[#B86A3D] bg-[#B86A3D]/14 text-[#9E522B] dark:text-[#E5B885]"
                          : "border-border bg-background text-muted-foreground",
                      )}
                    >
                      <ThumbsUp className="size-3.5" />
                      <span>{post.upvotes}</span>
                    </button>
                  </div>

                  {post.replies.map((rep) => (
                    <div
                      key={rep.id}
                      className={cn(
                        "rounded-xl px-3.5 py-2.5 text-xs leading-relaxed",
                        rep.isInstructor
                          ? "bg-[#3E766F]/12 text-[#1A3531] dark:text-[#D9F4EE]"
                          : "bg-white/80 text-foreground dark:bg-black/25",
                      )}
                    >
                      <p className="mb-1 inline-flex items-center gap-1 font-extrabold">
                        {rep.isInstructor && <BadgeCheck className="size-3.5 text-[#3E766F]" />}
                        <span>{rep.author}</span>
                      </p>
                      <p>{rep.text}</p>
                    </div>
                  ))}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const text = (replyDrafts[post.id] ?? "").trim();
                      if (!text) return;
                      addQaReply(courses, post.id, {
                        author: studentName,
                        isInstructor: false,
                        text,
                      });
                      setReplyDrafts((prev) => ({ ...prev, [post.id]: "" }));
                    }}
                    className="flex gap-2"
                  >
                    <input
                      value={replyDrafts[post.id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      placeholder="أضف ردّك أو تجربتك..."
                      className="h-9 flex-1 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
                    />
                    <button
                      type="submit"
                      className="h-9 rounded-xl bg-[#231914] px-3.5 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                    >
                      رد
                    </button>
                  </form>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* ================= REVIEWS ================= */}
        {tab === "reviews" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] p-4 dark:border-[#34261E] dark:bg-[#261B15]">
              <div>
                <p className="font-display text-3xl font-black tabular-nums">{avgReviewRating}</p>
                <div className="mt-1 flex items-center gap-0.5 text-amber-500">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={cn("size-4", n <= Math.round(avgReviewRating) && "fill-current")}
                    />
                  ))}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                  بناءً على {courseReviews.length + course.ratingCount} تقييم
                </p>
              </div>
              <div className="min-w-[180px] flex-1 space-y-1.5">
                {[5, 4, 3, 2, 1].map((star) => {
                  const pct = star === 5 ? 78 : star === 4 ? 16 : star === 3 ? 4 : star === 2 ? 1 : 1;
                  return (
                    <div key={star} className="flex items-center gap-2 text-[11px] tabular-nums">
                      <span className="w-6 font-bold">{star}★</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E8DACA] dark:bg-[#3A2B22]">
                        <div className="h-full rounded-full bg-[#B86A3D]" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-8 text-left text-muted-foreground">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-2.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold">تقييمك:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewRating(n)}
                    aria-label={`${n} نجوم`}
                    className="p-1"
                  >
                    <Star
                      className={cn(
                        "size-5 transition",
                        n <= reviewRating ? "fill-amber-500 text-amber-500" : "text-muted-foreground/40",
                      )}
                    />
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="شارك رأيك الصريح في الدورة..."
                  className="h-11 flex-1 rounded-2xl border border-input bg-background px-4 text-xs outline-none focus:border-[#B86A3D]"
                />
                <button
                  type="submit"
                  className="h-11 rounded-2xl bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                >
                  نشر
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              {courseReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] p-3.5 dark:border-[#34261E] dark:bg-[#261B15]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold">{rev.author}</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="size-3 fill-current" />
                        ))}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleReviewHelpful(courses, rev.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#B86A3D] tabular-nums"
                    >
                      <ThumbsUp className="size-3.5" />
                      <span>مفيد ({rev.helpfulCount})</span>
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{rev.comment}</p>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Resource Preview Modal */}
      {readingRes && (
        <div
          role="dialog"
          aria-modal="true"
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setReadingRes(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-border bg-[#FFFDF9] shadow-2xl dark:bg-[#1E1510]"
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <h3 className="font-display text-sm font-extrabold">{readingRes.title}</h3>
                <p className="text-[11px] text-muted-foreground">{readingRes.sizeLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => setReadingRes(null)}
                className="grid size-8 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="max-h-[60dvh] overflow-y-auto whitespace-pre-wrap px-5 py-4 text-xs leading-7 text-foreground">
              {readingRes.content}
            </div>
            <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
              <button
                type="button"
                onClick={() => handleDownloadResource(readingRes)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
              >
                <Download className="size-3.5" />
                <span>تنزيل</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
