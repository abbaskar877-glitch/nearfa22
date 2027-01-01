import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatCheckpointTime,
  saveVideoQuizQuestions,
  sortQuizQuestions,
  YT_QUIZ_MAX_QUESTIONS,
  type YoutubeQuizQuestion,
} from "../../lib/youtubeQuizStore";
import { cn } from "../../lib/utils";

type TimingMode = "start" | "custom" | "end";

interface VideoQuizEditorModalProps {
  channelId: string;
  videoId: string;
  videoTitle: string;
  initialQuestions: YoutubeQuizQuestion[];
  currentPlayerSecond?: number | null;
  onClose: () => void;
  onSaved?: (questions: YoutubeQuizQuestion[]) => void;
}

export function VideoQuizEditorModal({
  channelId,
  videoId,
  videoTitle,
  initialQuestions,
  currentPlayerSecond,
  onClose,
  onSaved,
}: VideoQuizEditorModalProps) {
  const [questions, setQuestions] = useState<YoutubeQuizQuestion[]>(() =>
    sortQuizQuestions(initialQuestions),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(initialQuestions.length === 0);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [text, setText] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [timingMode, setTimingMode] = useState<TimingMode>("end");
  const [minuteInput, setMinuteInput] = useState("0");
  const [secondInput, setSecondInput] = useState("15");
  const [explanation, setExplanation] = useState("");
  const [required, setRequired] = useState(true);

  const resetForm = () => {
    setEditingId(null);
    setText("");
    setOptions(["", ""]);
    setCorrectIndex(0);
    setTimingMode("end");
    setMinuteInput("0");
    setSecondInput("15");
    setExplanation("");
    setRequired(true);
  };

  const openEdit = (q: YoutubeQuizQuestion) => {
    setEditingId(q.id);
    setText(q.text);
    setOptions(q.options.length >= 2 ? [...q.options] : ["", ""]);
    setCorrectIndex(q.correctIndex);
    if (q.atSecond === -1) {
      setTimingMode("end");
    } else if (q.atSecond <= 0) {
      setTimingMode("start");
    } else {
      setTimingMode("custom");
      setMinuteInput(String(Math.floor(q.atSecond / 60)));
      setSecondInput(String(q.atSecond % 60));
    }
    setExplanation(q.explanation || "");
    setRequired(q.required !== false);
    setShowForm(true);
  };

  const handleUseCurrentTime = () => {
    if (typeof currentPlayerSecond !== "number" || currentPlayerSecond < 1) {
      toast.info("شغّل الفيديو أولاً ثم اضغط لاستخدام التوقيت الحالي.");
      return;
    }
    const sec = Math.floor(currentPlayerSecond);
    setTimingMode("custom");
    setMinuteInput(String(Math.floor(sec / 60)));
    setSecondInput(String(sec % 60));
  };

  const persistQuestions = async (nextList: YoutubeQuizQuestion[], message: string) => {
    setSaving(true);
    try {
      const saved = await saveVideoQuizQuestions({
        channelId,
        videoId,
        questions: nextList,
      });
      setQuestions(saved);
      onSaved?.(saved);
      toast.success(message);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر حفظ الأسئلة");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = text.trim();
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
    if (!cleanText) {
      toast.error("اكتب نص السؤال.");
      return;
    }
    if (cleanOptions.length < 2) {
      toast.error("أضف خيارين على الأقل.");
      return;
    }
    const safeCorrect = Math.min(cleanOptions.length - 1, Math.max(0, correctIndex));
    let atSecond = -1;
    if (timingMode === "start") atSecond = 0;
    else if (timingMode === "custom") {
      const m = Math.max(0, parseInt(minuteInput || "0", 10) || 0);
      const s = Math.max(0, Math.min(59, parseInt(secondInput || "0", 10) || 0));
      atSecond = Math.max(1, m * 60 + s);
    }

    const qObj: YoutubeQuizQuestion = {
      id: editingId || `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      text: cleanText,
      options: cleanOptions,
      correctIndex: safeCorrect,
      atSecond,
      ...(explanation.trim() ? { explanation: explanation.trim().slice(0, 300) } : {}),
      required,
    };

    const nextList = editingId
      ? questions.map((item) => (item.id === editingId ? qObj : item))
      : [...questions, qObj];

    if (nextList.length > YT_QUIZ_MAX_QUESTIONS) {
      toast.error(`الحد الأقصى ${YT_QUIZ_MAX_QUESTIONS} سؤال لكل مقطع.`);
      return;
    }

    const ok = await persistQuestions(
      nextList,
      editingId ? "تم تعديل السؤال وحفظه" : "تمت إضافة السؤال وحفظه",
    );
    if (ok) {
      resetForm();
      setShowForm(false);
    }
  };

  const handleDelete = async (id: string) => {
    const nextList = questions.filter((q) => q.id !== id);
    await persistQuestions(nextList, "تم حذف السؤال");
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-[26px] border border-[#E2D4C3] bg-[#FCF8F3] p-5 shadow-2xl dark:border-[#3A2B22] dark:bg-[#1E1611]"
      >
        <div className="mb-4 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 font-display text-base font-extrabold">
              <HelpCircle className="size-4.5 text-[#B86A3D]" />
              <span>أسئلة المقطع</span>
            </h3>
            <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
              {videoTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="size-4.5" />
          </button>
        </div>

        {/* Existing questions list */}
        <div className="mb-4 space-y-2">
          {questions.length === 0 && !showForm && (
            <div className="rounded-2xl border border-dashed border-[#DFCEBA] bg-white p-6 text-center text-xs text-muted-foreground dark:border-[#3A2B22] dark:bg-[#271C16]">
              لا توجد أسئلة لهذا المقطع بعد. أضف سؤالاً ليوقف الفيديو حتى يجيب المتعلّم.
            </div>
          )}

          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-2xl border border-[#E8DACA] bg-white p-3.5 dark:border-[#34251C] dark:bg-[#271C16]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#B86A3D]/12 px-2 py-0.5 text-[#9E522B] dark:text-[#E5B885]">
                      <Clock className="size-3" />
                      {formatCheckpointTime(q.atSecond)}
                    </span>
                    {q.required && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-amber-800 dark:text-amber-300">
                        إلزامي
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-extrabold leading-relaxed">
                    {idx + 1}. {q.text}
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                    الإجابة: {q.options[q.correctIndex]}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(q)}
                    aria-label="تعديل السؤال"
                    className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-black/5 hover:text-foreground dark:hover:bg-white/10"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDelete(q.id)}
                    aria-label="حذف السؤال"
                    className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Add / Edit Question Form */}
        {!showForm ? (
          <button
            type="button"
            disabled={questions.length >= YT_QUIZ_MAX_QUESTIONS}
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-[#231914] text-xs font-extrabold text-[#FAF4EC] transition hover:opacity-95 disabled:opacity-50 dark:bg-[#B86A3D]"
          >
            <Plus className="size-4" />
            <span>
              إضافة سؤال جديد ({questions.length}/{YT_QUIZ_MAX_QUESTIONS})
            </span>
          </button>
        ) : (
          <form
            onSubmit={handleSubmitQuestion}
            className="space-y-3 rounded-2xl border border-[#DFCEBA] bg-white p-4 dark:border-[#3A2B22] dark:bg-[#271C16]"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold">
                {editingId ? "تعديل السؤال" : "سؤال جديد"}
              </p>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
                className="text-[11px] font-bold text-muted-foreground hover:text-foreground"
              >
                إلغاء
              </button>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold">نص السؤال</label>
              <textarea
                required
                rows={2}
                maxLength={300}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="مثال: ما هي التقنية التي تسرّع الطلاقة المذكورة في المقطع؟"
                className="w-full rounded-xl border border-[#DFCEBA] bg-[#FCF8F3] p-2.5 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#1E1611]"
              />
            </div>

            {/* Timing checkpoint */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold">متى يظهر السؤال؟</label>
                {typeof currentPlayerSecond === "number" && currentPlayerSecond >= 1 && (
                  <button
                    type="button"
                    onClick={handleUseCurrentTime}
                    className="rounded-full bg-[#B86A3D]/12 px-2.5 py-0.5 text-[10.5px] font-bold text-[#9E522B] dark:text-[#E5B885]"
                  >
                    التوقيت الحالي ({formatCheckpointTime(currentPlayerSecond)})
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "start", label: "قبل البدء" },
                    { id: "custom", label: "دقيقة محددة" },
                    { id: "end", label: "قبل الإكمال" },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setTimingMode(mode.id)}
                    className={cn(
                      "rounded-xl border px-2 py-2 text-[11px] font-bold transition",
                      timingMode === mode.id
                        ? "border-[#B86A3D] bg-[#B86A3D]/12 text-[#9E522B] dark:text-[#E5B885]"
                        : "border-[#E6D8C6] text-muted-foreground dark:border-[#3A2B22]",
                    )}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              {timingMode === "custom" && (
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <div className="flex flex-1 items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground">دقيقة</span>
                    <input
                      type="number"
                      min={0}
                      max={600}
                      value={minuteInput}
                      onChange={(e) => setMinuteInput(e.target.value)}
                      className="h-9 w-full rounded-xl border border-[#DFCEBA] bg-[#FCF8F3] px-2.5 text-center font-mono text-xs outline-none dark:border-[#3A2B22] dark:bg-[#1E1611]"
                    />
                  </div>
                  <div className="flex flex-1 items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground">ثانية</span>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={secondInput}
                      onChange={(e) => setSecondInput(e.target.value)}
                      className="h-9 w-full rounded-xl border border-[#DFCEBA] bg-[#FCF8F3] px-2.5 text-center font-mono text-xs outline-none dark:border-[#3A2B22] dark:bg-[#1E1611]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Options */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold">الخيارات (اختر الإجابة الصحيحة)</label>
                {options.length < 4 && (
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => [...prev, ""])}
                    className="text-[11px] font-bold text-[#9E522B] dark:text-[#E5B885]"
                  >
                    + خيار
                  </button>
                )}
              </div>
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCorrectIndex(idx)}
                    aria-label="تحديد كإجابة صحيحة"
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-full border transition",
                      correctIndex === idx
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-[#DFCEBA] text-transparent dark:border-[#3A2B22]",
                    )}
                  >
                    <CheckCircle2 className="size-4" />
                  </button>
                  <input
                    required
                    maxLength={140}
                    value={opt}
                    onChange={(e) =>
                      setOptions((prev) =>
                        prev.map((item, i) => (i === idx ? e.target.value : item)),
                      )
                    }
                    placeholder={`الخيار ${idx + 1}`}
                    className="h-9 flex-1 rounded-xl border border-[#DFCEBA] bg-[#FCF8F3] px-3 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#1E1611]"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        setOptions((prev) => prev.filter((_, i) => i !== idx));
                        setCorrectIndex((c) => Math.max(0, c >= idx ? c - 1 : c));
                      }}
                      className="text-muted-foreground hover:text-destructive"
                      aria-label="حذف الخيار"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold">
                تلميح أو توضيح عند الخطأ (اختياري)
              </label>
              <input
                maxLength={300}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="مثال: راجع الدقيقة 0:15 في الفيديو..."
                className="h-9 w-full rounded-xl border border-[#DFCEBA] bg-[#FCF8F3] px-3 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#1E1611]"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-xs font-bold">
              <input
                type="checkbox"
                checked={required}
                onChange={(e) => setRequired(e.target.checked)}
                className="size-4 accent-[#B86A3D]"
              />
              <span>إلزامي (يوقف الفيديو حتى يجيب المتعلّم صح)</span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#231914] text-xs font-extrabold text-[#FAF4EC] disabled:opacity-60 dark:bg-[#B86A3D]"
            >
              {saving && <LoaderCircle className="size-3.5 animate-spin" />}
              <span>{editingId ? "حفظ التعديل" : "إضافة السؤال"}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
