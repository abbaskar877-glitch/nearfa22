import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatVideoTimestamp } from "../../lib/coursesStore";
import {
  addCheckpointQuestion,
  checkQuestionAnswer,
  createLessonCheckpoint,
  deleteCheckpointQuestion,
  deleteLessonCheckpoint,
  recordCheckpointPassed,
  requiredPassCount,
  resetLessonCheckpointProgress,
  useLessonCheckpoints,
  type CheckpointQuestionType,
  type LessonCheckpoint,
} from "../../lib/lessonCheckpointsStore";
import { cn } from "../../lib/utils";

const TYPE_LABELS: Record<CheckpointQuestionType, string> = {
  mcq: "اختيارات",
  tf: "صح / خطأ",
  blank: "فراغات",
  complete: "أكمل الجملة",
};

function parseTimeToSeconds(mmss: string): number {
  const clean = mmss.trim();
  if (!clean) return 0;
  if (clean.includes(":")) {
    const [m, s] = clean.split(":").map((n) => Number(n) || 0);
    return Math.max(1, m * 60 + s);
  }
  return Math.max(1, Math.round(Number(clean) || 0));
}

// ============================================================
// Blocking Checkpoint Quiz Overlay / Modal
// ============================================================
export function LessonCheckpointGateOverlay({
  checkpoint,
  onPassed,
  onClosePreview,
  isPreview = false,
}: {
  checkpoint: LessonCheckpoint;
  onPassed: () => void;
  onClosePreview?: () => void;
  isPreview?: boolean;
}) {
  const [answers, setAnswers] = useState<Record<string, { optionIndex?: number; text?: string }>>({});
  const [result, setResult] = useState<{ score: number; total: number; passed: boolean; map: Record<string, boolean> } | null>(null);

  const total = checkpoint.questions.length;
  const needed = requiredPassCount(total);

  const handleGrade = () => {
    if (total === 0) {
      recordCheckpointPassed(checkpoint.id, 0, 0);
      onPassed();
      return;
    }
    const map: Record<string, boolean> = {};
    let score = 0;
    for (const q of checkpoint.questions) {
      const ok = checkQuestionAnswer(q, answers[q.id] ?? {});
      map[q.id] = ok;
      if (ok) score += 1;
    }
    const passed = score >= needed;
    setResult({ score, total, passed, map });
    if (passed) {
      recordCheckpointPassed(checkpoint.id, score, total);
      toast.success(`رائع! اجتزت التمرين (${score}/${total}) — يمكنك المتابعة الآن`);
    } else {
      toast.error(`حصلت على ${score} من ${total}. يلزمك ${needed} إجابات صحيحة على الأقل للمتابعة.`);
    }
  };

  const handleRetry = () => {
    setResult(null);
    setAnswers({});
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={checkpoint.title}
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120C08]/80 p-3 backdrop-blur-sm sm:p-5"
    >
      <div className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-[28px] border border-[#3E2C21] bg-[#FAF4EC] shadow-2xl dark:bg-[#1D1510]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5D8C8] bg-[#231914] px-5 py-4 text-[#FAF4EC] dark:border-[#34261E]">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#E5B885]">
              <Clock className="size-3.5" />
              <span>
                نقطة توقف عند {formatVideoTimestamp(checkpoint.triggerSec)}
                {isPreview && " · معاينة المدرب"}
              </span>
            </p>
            <h3 className="mt-1 font-display text-base font-black sm:text-lg">
              {checkpoint.title}
            </h3>
            <p className="mt-0.5 text-[11.5px] text-[#E8D8C6]/80 tabular-nums">
              أجب على نصف التمارين على الأقل ({needed} من {total}) لمتابعة المحاضرة
            </p>
          </div>

          {isPreview && onClosePreview && (
            <button
              type="button"
              onClick={onClosePreview}
              aria-label="إغلاق المعاينة"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {/* Questions body */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-4 sm:p-5">
          {checkpoint.questions.map((q, idx) => {
            const ans = answers[q.id] ?? {};
            const qOk = result ? result.map[q.id] : undefined;
            return (
              <article
                key={q.id}
                className={cn(
                  "space-y-2.5 rounded-2xl border bg-white p-4 dark:bg-[#261B15]",
                  qOk === true
                    ? "border-emerald-500/60"
                    : qOk === false
                      ? "border-rose-500/60"
                      : "border-[#E6D9C9] dark:border-[#3A2B22]",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-extrabold leading-relaxed">
                    <span className="me-1.5 text-[#B86A3D] tabular-nums">{idx + 1}.</span>
                    {q.prompt}
                    {q.sentenceAfter && (
                      <span className="ms-1.5 inline-block border-b-2 border-dashed border-[#B86A3D] px-2 text-xs font-bold text-[#9E522B]">
                        {ans.text || "_____"}
                      </span>
                    )}
                    {q.sentenceAfter && <span className="ms-1">{q.sentenceAfter}</span>}
                  </p>
                  <span className="shrink-0 text-[10px] font-bold text-muted-foreground">
                    {TYPE_LABELS[q.type]}
                  </span>
                </div>

                {(q.type === "mcq" || q.type === "tf") && (
                  <div className={cn("grid gap-2", q.type === "tf" && "grid-cols-2")}>
                    {(q.options ?? (q.type === "tf" ? ["صح", "خطأ"] : [])).map((opt, oIdx) => {
                      const picked = ans.optionIndex === oIdx;
                      const showRight = result && oIdx === q.correctIndex;
                      const showWrong = result && picked && oIdx !== q.correctIndex;
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={Boolean(result)}
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: { optionIndex: oIdx } }))
                          }
                          className={cn(
                            "rounded-xl border px-3.5 py-2.5 text-right text-xs font-bold transition active:scale-[0.99]",
                            showRight
                              ? "border-emerald-500 bg-emerald-500/14 text-emerald-800 dark:text-emerald-200"
                              : showWrong
                                ? "border-rose-500 bg-rose-500/14 text-rose-800 dark:text-rose-200"
                                : picked
                                  ? "border-[#B86A3D] bg-[#B86A3D]/14 text-[#231914] dark:text-[#FAF4EC]"
                                  : "border-[#E3D5C5] bg-[#FCF8F3] hover:border-[#B86A3D]/60 dark:border-[#3A2B22] dark:bg-[#1E1510]",
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {(q.type === "blank" || q.type === "complete") && (
                  <input
                    disabled={Boolean(result)}
                    value={ans.text ?? ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [q.id]: { text: e.target.value } }))
                    }
                    placeholder={q.type === "blank" ? "اكتب الكلمة الناقصة..." : "اكتب تكملة الجملة..."}
                    className="h-10 w-full rounded-xl border border-input bg-[#FCF8F3] px-3 text-xs font-bold outline-none focus:border-[#B86A3D] dark:bg-[#1E1510]"
                  />
                )}

                {result && (
                  <p className="rounded-xl bg-[#FAF4EC] px-3 py-2 text-[11px] leading-relaxed text-[#4C382B] dark:bg-black/25 dark:text-[#DFCBB7]">
                    <strong className={qOk ? "text-emerald-700 dark:text-emerald-300" : "text-rose-600 dark:text-rose-400"}>
                      {qOk ? "إجابة صحيحة! " : `إجابة غير صحيحة${q.expectedAnswer ? ` (المتوقع: ${q.expectedAnswer.split(",")[0]})` : ""}. `}
                    </strong>
                    {q.explanation}
                  </p>
                )}
              </article>
            );
          })}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5D8C8] bg-white px-5 py-3.5 dark:border-[#34261E] dark:bg-[#231914]">
          {!result ? (
            <button
              type="button"
              onClick={handleGrade}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#231914] px-6 text-xs font-extrabold text-[#FAF4EC] transition hover:opacity-95 active:scale-95 dark:bg-[#B86A3D] dark:text-white"
            >
              <Check className="size-4" />
              <span>تحقق من إجاباتي</span>
            </button>
          ) : result.passed ? (
            <button
              type="button"
              onClick={onPassed}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#3E766F] px-6 text-xs font-extrabold text-white transition hover:opacity-95 active:scale-95"
            >
              <Play className="size-4 fill-current" />
              <span>تم الاجتياز ({result.score}/{result.total}) — متابعة المحاضرة ←</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#B86A3D] px-6 text-xs font-extrabold text-white transition hover:opacity-95 active:scale-95"
            >
              <RotateCcw className="size-4" />
              <span>أعد المحاولة ({result.score}/{result.total} — المطلوب {needed})</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Under-Lesson Checkpoints Timeline + Instructor Builder
// ============================================================
export function LessonCheckpointsSection({
  courseId,
  lessonId,
  canEdit,
  getCurrentVideoSec,
  onOpenCheckpoint,
}: {
  courseId: string;
  lessonId: string;
  canEdit: boolean;
  getCurrentVideoSec: () => number;
  onOpenCheckpoint: (cp: LessonCheckpoint, preview: boolean) => void;
}) {
  const store = useLessonCheckpoints();
  const lessonCheckpoints = useMemo(
    () =>
      store.checkpoints
        .filter((c) => c.courseId === courseId && c.lessonId === lessonId)
        .sort((a, b) => a.triggerSec - b.triggerSec),
    [store.checkpoints, courseId, lessonId],
  );
  const maxWatched = store.maxWatchedSec[`${courseId}::${lessonId}`] ?? 0;

  // Create checkpoint form
  const [creating, setCreating] = useState(false);
  const [cpTitle, setCpTitle] = useState("");
  const [cpTime, setCpTime] = useState("00:30");

  // Add question form (keyed by active checkpoint id)
  const [addingForCpId, setAddingForCpId] = useState<string | null>(null);
  const [qType, setQType] = useState<CheckpointQuestionType>("mcq");
  const [qPrompt, setQPrompt] = useState("");
  const [qOpt0, setQOpt0] = useState("");
  const [qOpt1, setQOpt1] = useState("");
  const [qOpt2, setQOpt2] = useState("");
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qExpected, setQExpected] = useState("");
  const [qAfter, setQAfter] = useState("");
  const [qExplain, setQExplain] = useState("");

  const handleCreateCp = (e: React.FormEvent) => {
    e.preventDefault();
    const sec = parseTimeToSeconds(cpTime);
    const created = createLessonCheckpoint({
      courseId,
      lessonId,
      title: cpTitle || `تمرين الدقيقة ${formatVideoTimestamp(sec)}`,
      triggerSec: sec,
    });
    if (!created) {
      toast.error("هذا الإجراء مخصّص للمطوّر أو المشرف فقط.");
      return;
    }
    setCpTitle("");
    setCreating(false);
    setAddingForCpId(created.id);
    toast.success(`أُنشئ اختبار عند ${formatVideoTimestamp(sec)} — أضف الأسئلة الآن`);
  };

  const handleAddQuestion = (e: React.FormEvent, cpId: string) => {
    e.preventDefault();
    if (!qPrompt.trim()) return;
    if (qType === "mcq" && (!qOpt0.trim() || !qOpt1.trim())) {
      toast.info("أدخل خيارين على الأقل للسؤال");
      return;
    }
    if ((qType === "blank" || qType === "complete") && !qExpected.trim()) {
      toast.info("أدخل الإجابة الصحيحة المتوقعة");
      return;
    }
    addCheckpointQuestion(cpId, {
      type: qType,
      prompt: qPrompt.trim(),
      options:
        qType === "tf"
          ? ["صح", "خطأ"]
          : qType === "mcq"
            ? [qOpt0.trim(), qOpt1.trim(), ...(qOpt2.trim() ? [qOpt2.trim()] : [])]
            : undefined,
      correctIndex: qType === "mcq" || qType === "tf" ? qCorrectIdx : undefined,
      expectedAnswer: qType === "blank" || qType === "complete" ? qExpected.trim() : undefined,
      sentenceAfter: qType === "blank" || qType === "complete" ? qAfter.trim() || undefined : undefined,
      explanation: qExplain.trim() || undefined,
    });
    setQPrompt("");
    setQOpt0("");
    setQOpt1("");
    setQOpt2("");
    setQExpected("");
    setQAfter("");
    setQExplain("");
    toast.success("أُضيف السؤال للتمرين");
  };

  return (
    <section
      aria-label="الاختبارات المتوقّتة داخل المحاضرة"
      className="overflow-hidden rounded-[26px] border border-[#E4D6C4] bg-white shadow-xs dark:border-[#34261E] dark:bg-[#1E1510]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8DACA] bg-[#FAF4EC] px-4 py-3.5 dark:border-[#34261E] dark:bg-[#241913] sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-[#B86A3D] text-white">
            <ClipboardCheck className="size-4.5" />
          </span>
          <div>
            <h2 className="font-display text-sm font-extrabold sm:text-base">
              اختبارات وتمارين المحاضرة
            </h2>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {lessonCheckpoints.length} نقاط توقف · لا تظهر للطالب إلا عند الوصول لتوقيتها ويلزم حل نصفها للمتابعة
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canEdit && lessonCheckpoints.length > 0 && (
            <button
              type="button"
              onClick={() => {
                resetLessonCheckpointProgress(courseId, lessonId);
                toast.info("أُعيد ضبط تقدم تمارين هذا الدرس للاختبار");
              }}
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-background px-2.5 text-[11px] font-bold text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3" />
              <span>تصفير التجربة</span>
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                const cur = Math.max(5, Math.floor(getCurrentVideoSec()));
                setCpTime(formatVideoTimestamp(cur));
                setCreating((v) => !v);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#231914] px-3.5 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
            >
              <Plus className="size-3.5" />
              <span>إضافة اختبار</span>
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        {/* Instructor: Create checkpoint form */}
        {canEdit && creating && (
          <form
            onSubmit={handleCreateCp}
            className="grid gap-2.5 rounded-2xl border border-dashed border-[#B86A3D]/55 bg-[#FDF6EE] p-3.5 dark:bg-[#2A1D15] sm:grid-cols-[1fr_110px_auto]"
          >
            <input
              value={cpTitle}
              onChange={(e) => setCpTitle(e.target.value)}
              placeholder="عنوان نقطة الاختبار (مثال: اختبار الدقيقة 10)..."
              className="h-10 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
            />
            <input
              dir="ltr"
              value={cpTime}
              onChange={(e) => setCpTime(e.target.value)}
              placeholder="10:00"
              title="توقيت الظهور (دقيقة:ثانية)"
              className="h-10 rounded-xl border border-input bg-background px-3 text-center font-mono text-xs font-bold outline-none focus:border-[#B86A3D]"
            />
            <button
              type="submit"
              className="h-10 rounded-xl bg-[#B86A3D] px-4 text-xs font-extrabold text-white"
            >
              حفظ التوقيت
            </button>
          </form>
        )}

        {lessonCheckpoints.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DFCEBA] p-6 text-center text-xs text-muted-foreground">
            {canEdit
              ? "لم تضف اختبارات متوقّتة داخل هذه المحاضرة بعد — اضغط «إضافة اختبار» وحدد الدقيقة المطلوبة."
              : "لا توجد نقاط اختبار داخل هذه المحاضرة."}
          </div>
        ) : (
          lessonCheckpoints.map((cp) => {
            const passRec = store.passed[cp.id];
            const reached = maxWatched >= cp.triggerSec;
            const need = requiredPassCount(cp.questions.length);

            return (
              <article
                key={cp.id}
                className="space-y-3 rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] p-4 dark:border-[#34261E] dark:bg-[#261B15]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span dir="ltr" className="rounded-md bg-[#231914] px-2 py-0.5 font-mono font-bold text-[#FAF4EC] dark:bg-[#B86A3D]">
                        {formatVideoTimestamp(cp.triggerSec)}
                      </span>
                      {passRec ? (
                        <span className="inline-flex items-center gap-1 font-extrabold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="size-3.5" />
                          مُجتاز ({passRec.score}/{passRec.total})
                        </span>
                      ) : reached ? (
                        <span className="inline-flex items-center gap-1 font-extrabold text-amber-700 dark:text-amber-300">
                          <AlertCircle className="size-3.5" />
                          جاهز للحل
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-muted-foreground">
                          <Lock className="size-3" />
                          مقفل حتى الوصول إلى {formatVideoTimestamp(cp.triggerSec)}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-sm font-extrabold">{cp.title}</h3>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {cp.questions.length} تمارين · يشترط {need} صحيحة على الأقل للمتابعة
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(reached || passRec) && cp.questions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenCheckpoint(cp, false)}
                        className="h-8 rounded-xl bg-[#231914] px-3 text-[11px] font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D]"
                      >
                        {passRec ? "إعادة الحل" : "ابدأ التمرين"}
                      </button>
                    )}
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenCheckpoint(cp, true)}
                          className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-background px-2.5 text-[11px] font-bold"
                        >
                          <Eye className="size-3" />
                          <span>معاينة</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAddingForCpId((cur) => (cur === cp.id ? null : cp.id))
                          }
                          className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#B86A3D]/15 px-2.5 text-[11px] font-extrabold text-[#9E522B] dark:text-[#E5B885]"
                        >
                          <Plus className="size-3" />
                          <span>سؤال</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteLessonCheckpoint(cp.id);
                            toast.info("تم حذف نقطة الاختبار");
                          }}
                          aria-label="حذف الاختبار"
                          className="grid size-8 place-items-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Existing questions list (compact) */}
                {canEdit && cp.questions.length > 0 && (
                  <div className="divide-y divide-[#EAE0D3] rounded-xl border border-[#EAE0D3] bg-white px-3 dark:divide-[#3A2B22] dark:border-[#3A2B22] dark:bg-[#1E1510]">
                    {cp.questions.map((q, idx) => (
                      <div key={q.id} className="flex items-center justify-between gap-2 py-2 text-[11.5px]">
                        <p className="min-w-0 truncate">
                          <span className="me-1.5 font-extrabold text-[#B86A3D]">{idx + 1}.</span>
                          <span className="me-1.5 text-[10px] font-bold text-muted-foreground">
                            [{TYPE_LABELS[q.type]}]
                          </span>
                          {q.prompt}
                        </p>
                        <button
                          type="button"
                          onClick={() => deleteCheckpointQuestion(cp.id, q.id)}
                          aria-label="حذف السؤال"
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add mixed-type question builder */}
                {canEdit && addingForCpId === cp.id && (
                  <form
                    onSubmit={(e) => handleAddQuestion(e, cp.id)}
                    className="space-y-2.5 rounded-2xl border border-border bg-white p-3.5 dark:bg-[#1E1510]"
                  >
                    <div className="flex flex-wrap gap-1.5">
                      {(["mcq", "tf", "blank", "complete"] as CheckpointQuestionType[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            setQType(t);
                            setQCorrectIdx(0);
                          }}
                          className={cn(
                            "h-8 rounded-xl px-3 text-[11px] font-extrabold transition",
                            qType === t
                              ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {TYPE_LABELS[t]}
                        </button>
                      ))}
                    </div>

                    <input
                      value={qPrompt}
                      onChange={(e) => setQPrompt(e.target.value)}
                      placeholder={
                        qType === "blank"
                          ? "بداية الجملة قبل الفراغ..."
                          : qType === "complete"
                            ? "بداية الجملة المطلوب إكمالها..."
                            : "نص السؤال..."
                      }
                      className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
                    />

                    {qType === "mcq" && (
                      <div className="grid gap-2 sm:grid-cols-3">
                        <input value={qOpt0} onChange={(e) => setQOpt0(e.target.value)} placeholder="الخيار 1" className="h-9 rounded-xl border border-input bg-background px-3 text-xs" />
                        <input value={qOpt1} onChange={(e) => setQOpt1(e.target.value)} placeholder="الخيار 2" className="h-9 rounded-xl border border-input bg-background px-3 text-xs" />
                        <input value={qOpt2} onChange={(e) => setQOpt2(e.target.value)} placeholder="الخيار 3 (اختياري)" className="h-9 rounded-xl border border-input bg-background px-3 text-xs" />
                      </div>
                    )}

                    {(qType === "mcq" || qType === "tf") && (
                      <select
                        value={qCorrectIdx}
                        onChange={(e) => setQCorrectIdx(Number(e.target.value))}
                        className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-bold"
                      >
                        {qType === "tf" ? (
                          <>
                            <option value={0}>الإجابة الصحيحة: صح</option>
                            <option value={1}>الإجابة الصحيحة: خطأ</option>
                          </>
                        ) : (
                          <>
                            <option value={0}>الإجابة الصحيحة: الخيار 1</option>
                            <option value={1}>الإجابة الصحيحة: الخيار 2</option>
                            {qOpt2.trim() && <option value={2}>الإجابة الصحيحة: الخيار 3</option>}
                          </>
                        )}
                      </select>
                    )}

                    {(qType === "blank" || qType === "complete") && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          value={qExpected}
                          onChange={(e) => setQExpected(e.target.value)}
                          placeholder="الإجابة الصحيحة (يمكن فصل عدة بدائل بفاصلة)"
                          className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
                        />
                        <input
                          value={qAfter}
                          onChange={(e) => setQAfter(e.target.value)}
                          placeholder="تكملة الجملة بعد الفراغ (اختياري)"
                          className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
                        />
                      </div>
                    )}

                    <input
                      value={qExplain}
                      onChange={(e) => setQExplain(e.target.value)}
                      placeholder="شرح قصير يظهر للطالب بعد الحل (اختياري)..."
                      className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
                    />

                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="h-9 rounded-xl bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D]"
                      >
                        إضافة السؤال
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddingForCpId(null)}
                        className="h-9 rounded-xl border border-border px-3 text-xs font-bold text-muted-foreground"
                      >
                        إغلاق
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
