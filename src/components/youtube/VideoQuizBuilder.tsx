import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  HelpCircle,
  LoaderCircle,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Unlock,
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

interface VideoQuizBuilderProps {
  channelId: string;
  videoId: string;
  initialQuestions: YoutubeQuizQuestion[];
  currentPlayerSecond?: number | null;
  onSaved?: (questions: YoutubeQuizQuestion[]) => void;
  onPreviewQuestion?: (question: YoutubeQuizQuestion) => void;
  autoOpenFormWhenEmpty?: boolean;
}

export function VideoQuizBuilder({
  channelId,
  videoId,
  initialQuestions,
  currentPlayerSecond,
  onSaved,
  onPreviewQuestion,
  autoOpenFormWhenEmpty = false,
}: VideoQuizBuilderProps) {
  const [questions, setQuestions] = useState<YoutubeQuizQuestion[]>(() =>
    sortQuizQuestions(initialQuestions),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(
    autoOpenFormWhenEmpty && initialQuestions.length === 0,
  );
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

  useEffect(() => {
    setQuestions(sortQuizQuestions(initialQuestions));
  }, [videoId, initialQuestions]);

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

  const setCustomSeconds = (totalSec: number) => {
    const safe = Math.max(1, Math.min(36000, Math.floor(totalSec)));
    setTimingMode("custom");
    setMinuteInput(String(Math.floor(safe / 60)));
    setSecondInput(String(safe % 60));
  };

  const handleUseCurrentTime = () => {
    if (typeof currentPlayerSecond !== "number" || currentPlayerSecond < 1) {
      toast.info("شغّل الفيديو أولاً ثم اضغط لاستخدام التوقيت الحالي.");
      return;
    }
    setCustomSeconds(currentPlayerSecond);
  };

  const handleBumpSeconds = (delta: number) => {
    const m = Math.max(0, parseInt(minuteInput || "0", 10) || 0);
    const s = Math.max(0, Math.min(59, parseInt(secondInput || "0", 10) || 0));
    setCustomSeconds(m * 60 + s + delta);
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
      toast.error("اكتب نص السؤال أولاً.");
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
      id:
        editingId ||
        `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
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

  const handleDuplicate = async (q: YoutubeQuizQuestion) => {
    if (questions.length >= YT_QUIZ_MAX_QUESTIONS) {
      toast.error(`الحد الأقصى ${YT_QUIZ_MAX_QUESTIONS} سؤال لكل مقطع.`);
      return;
    }
    const copy: YoutubeQuizQuestion = {
      ...q,
      id: `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      options: [...q.options],
      text: `${q.text} (نسخة)`.slice(0, 300),
    };
    await persistQuestions([...questions, copy], "تم نسخ السؤال — يمكنك تعديله الآن");
  };

  const handleToggleRequired = async (q: YoutubeQuizQuestion) => {
    const nextList = questions.map((item) =>
      item.id === q.id ? { ...item, required: !item.required } : item,
    );
    await persistQuestions(
      nextList,
      !q.required ? "أصبح السؤال إلزامياً" : "أصبح السؤال اختيارياً",
    );
  };

  const handleDelete = async (id: string) => {
    const nextList = questions.filter((q) => q.id !== id);
    await persistQuestions(nextList, "تم حذف السؤال");
  };

  const requiredCount = questions.filter((q) => q.required !== false).length;

  return (
    <div className="space-y-3">
      {/* Compact Stats & Add Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] px-3.5 py-2.5 dark:border-[#33251D] dark:bg-[#1E1612]">
        <div className="flex items-center gap-2 text-[11.5px] font-bold">
          <HelpCircle className="size-4 text-[#EE7341]" />
          <span className="tabular-nums">
            {questions.length} / {YT_QUIZ_MAX_QUESTIONS} سؤال
          </span>
          {requiredCount > 0 && (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 dark:text-amber-300 tabular-nums">
              {requiredCount} إلزامي
            </span>
          )}
        </div>

        {!showForm && (
          <button
            type="button"
            disabled={questions.length >= YT_QUIZ_MAX_QUESTIONS}
            onClick={() => {
              resetForm();
              if (typeof currentPlayerSecond === "number" && currentPlayerSecond >= 1) {
                setCustomSeconds(currentPlayerSecond);
              }
              setShowForm(true);
            }}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-[#EE7341] px-3.5 text-[11.5px] font-extrabold text-white transition hover:bg-[#E16634] disabled:opacity-50 active:scale-95"
          >
            <Plus className="size-3.5" />
            <span>إضافة سؤال</span>
          </button>
        )}
      </div>

      {/* Add / Edit Question Form */}
      {showForm && (
        <form
          onSubmit={handleSubmitQuestion}
          className="space-y-3 rounded-2xl border border-[#EE7341]/45 bg-white p-4 shadow-xs dark:border-[#6A412D] dark:bg-[#231914]"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-[#231914] dark:text-[#FAF4EC]">
              {editingId ? "تعديل السؤال" : "إضافة سؤال جديد"}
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
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-bold">نص السؤال</label>
              <span className="text-[10px] text-muted-foreground tabular-nums">
                {text.length}/300
              </span>
            </div>
            <textarea
              required
              rows={2}
              maxLength={300}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="مثال: ما هي التقنية التي تسرّع الطلاقة المذكورة في المقطع؟"
              className="w-full rounded-xl border border-[#DFCEBA] bg-[#FCF8F3] p-2.5 text-xs outline-none focus:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#19120D]"
            />
          </div>

          {/* Timing checkpoint */}
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-bold">متى يظهر السؤال؟</label>
              {typeof currentPlayerSecond === "number" && currentPlayerSecond >= 1 && (
                <button
                  type="button"
                  onClick={handleUseCurrentTime}
                  className="rounded-full bg-[#EE7341]/12 px-2.5 py-0.5 text-[10.5px] font-bold text-[#C85626] hover:bg-[#EE7341]/20 dark:text-[#F4A27B]"
                >
                  استخدام التوقيت الحالي ({formatCheckpointTime(currentPlayerSecond)})
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "start", label: "قبل البدء" },
                  { id: "custom", label: "توقيت محدد" },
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
                      ? "border-[#EE7341] bg-[#EE7341]/12 text-[#C85626] dark:text-[#F4A27B]"
                      : "border-[#E6D8C6] text-muted-foreground dark:border-[#3A2B22]",
                  )}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            {timingMode === "custom" && (
              <div className="mt-2 space-y-2">
                <div className="flex items-center gap-2 text-xs">
                  <div className="flex flex-1 items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground">دقيقة</span>
                    <input
                      type="number"
                      min={0}
                      max={600}
                      value={minuteInput}
                      onChange={(e) => setMinuteInput(e.target.value)}
                      className="h-9 w-full rounded-xl border border-[#DFCEBA] bg-[#FCF8F3] px-2.5 text-center font-mono text-xs outline-none dark:border-[#3A2B22] dark:bg-[#19120D]"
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
                      className="h-9 w-full rounded-xl border border-[#DFCEBA] bg-[#FCF8F3] px-2.5 text-center font-mono text-xs outline-none dark:border-[#3A2B22] dark:bg-[#19120D]"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "+15ث", delta: 15 },
                    { label: "+30ث", delta: 30 },
                    { label: "+1د", delta: 60 },
                  ].map((b) => (
                    <button
                      key={b.label}
                      type="button"
                      onClick={() => handleBumpSeconds(b.delta)}
                      className="rounded-full border border-[#DFCEBA] bg-[#FCF8F3] px-2.5 py-1 text-[10.5px] font-bold text-[#6E5748] hover:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#19120D] dark:text-[#C5AE98]"
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Options */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold">
                الخيارات (اضغط الدائرة لتحديد الإجابة الصحيحة)
              </label>
              {options.length < 4 && (
                <button
                  type="button"
                  onClick={() => setOptions((prev) => [...prev, ""])}
                  className="text-[11px] font-bold text-[#C85626] dark:text-[#F4A27B]"
                >
                  + إضافة خيار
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
                      : "border-[#DFCEBA] text-transparent hover:border-emerald-400 dark:border-[#3A2B22]",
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
                  className={cn(
                    "h-9 flex-1 rounded-xl border bg-[#FCF8F3] px-3 text-xs outline-none focus:border-[#EE7341] dark:bg-[#19120D]",
                    correctIndex === idx
                      ? "border-emerald-500/60"
                      : "border-[#DFCEBA] dark:border-[#3A2B22]",
                  )}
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
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold">
              تلميح عند الخطأ (اختياري)
            </label>
            <input
              maxLength={300}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="مثال: راجع الدقيقة 0:15 في الفيديو..."
              className="h-9 w-full rounded-xl border border-[#DFCEBA] bg-[#FCF8F3] px-3 text-xs outline-none focus:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#19120D]"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-xs font-bold">
            <input
              type="checkbox"
              checked={required}
              onChange={(e) => setRequired(e.target.checked)}
              className="size-4 accent-[#EE7341]"
            />
            <span>إلزامي (يوقف الفيديو حتى يجيب المتعلّم صح)</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#231914] text-xs font-extrabold text-[#FAF4EC] disabled:opacity-60 dark:bg-[#EE7341]"
          >
            {saving && <LoaderCircle className="size-3.5 animate-spin" />}
            <span>{editingId ? "حفظ التعديل" : "حفظ السؤال"}</span>
          </button>
        </form>
      )}

      {/* Existing questions list */}
      {questions.length === 0 && !showForm ? (
        <div className="rounded-2xl border border-dashed border-[#DFCEBA] bg-white p-6 text-center text-xs text-muted-foreground dark:border-[#3A2B22] dark:bg-[#1E1612]">
          لا توجد أسئلة لهذا المقطع بعد. اضغط «إضافة سؤال» لإنشاء اختبار يظهر للمتعلّم.
        </div>
      ) : (
        <div className="space-y-2">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-2xl border border-[#E8DACA] bg-white p-3.5 transition hover:border-[#D2AE8A] dark:border-[#34251C] dark:bg-[#231914]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#B86A3D]/12 px-2 py-0.5 text-[#9E522B] dark:text-[#E5B885]">
                      <Clock className="size-3" />
                      {formatCheckpointTime(q.atSecond)}
                    </span>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleToggleRequired(q)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition",
                        q.required
                          ? "bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:text-amber-300"
                          : "bg-muted text-muted-foreground hover:bg-muted/80",
                      )}
                      title="اضغط للتبديل بين إلزامي واختياري"
                    >
                      {q.required ? <Lock className="size-2.5" /> : <Unlock className="size-2.5" />}
                      <span>{q.required ? "إلزامي" : "اختياري"}</span>
                    </button>
                  </div>

                  <p className="text-xs font-extrabold leading-relaxed text-[#231914] dark:text-[#FAF4EC]">
                    {idx + 1}. {q.text}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    ✓ {q.options[q.correctIndex]}
                  </p>
                  {q.explanation && (
                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                      تلميح: {q.explanation}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  {onPreviewQuestion && (
                    <button
                      type="button"
                      onClick={() => onPreviewQuestion(q)}
                      aria-label="معاينة السؤال"
                      title="معاينة كما يراه الطالب"
                      className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-black/5 hover:text-[#EE7341] dark:hover:bg-white/10"
                    >
                      <Eye className="size-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(q)}
                    aria-label="تعديل"
                    title="تعديل السؤال"
                    className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-black/5 hover:text-foreground dark:hover:bg-white/10"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving || questions.length >= YT_QUIZ_MAX_QUESTIONS}
                    onClick={() => void handleDuplicate(q)}
                    aria-label="نسخ"
                    title="نسخ السؤال"
                    className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-black/5 hover:text-foreground disabled:opacity-40 dark:hover:bg-white/10"
                  >
                    <Copy className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDelete(q.id)}
                    aria-label="حذف"
                    title="حذف السؤال"
                    className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
