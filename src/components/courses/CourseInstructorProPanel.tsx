import React, { useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Plus,
  Tag,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import type { Course } from "../../lib/coursesStore";
import {
  addCourseCoupon,
  addQuizQuestion,
  deleteCourseCoupon,
  gradeCourseAssignment,
  toggleCourseCoupon,
  useCoursesSuperState,
} from "../../lib/coursesSuperStore";
import { cn } from "../../lib/utils";

export function CourseInstructorProPanel({ courses }: { courses: Course[] }) {
  const superState = useCoursesSuperState(courses);

  // Coupon form
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(30);
  const [couponMaxUses, setCouponMaxUses] = useState(100);

  // Quick Quiz Question form
  const [quizCourseId, setQuizCourseId] = useState(courses[0]?.id ?? "");
  const [qText, setQText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctIdx, setCorrectIdx] = useState(0);
  const [qExplain, setQExplain] = useState("");

  // Assignment grading state
  const [gradeInputs, setGradeInputs] = useState<Record<string, { score: number; feedback: string }>>({});

  const pendingAssignments = superState.assignments.filter((a) => a.status === "submitted");
  const quizAvg =
    superState.quizAttempts.length > 0
      ? Math.round(
          superState.quizAttempts.reduce((s, a) => s + a.percent, 0) /
            superState.quizAttempts.length,
        )
      : 0;

  const funnel = [
    { label: "شاهدوا الدرس الأول", pct: 100 },
    { label: "أكملوا نصف الدورة", pct: 74 },
    { label: "اجتازوا الاختبار", pct: 58 },
    { label: "حصلوا على الشهادة", pct: 41 },
  ];

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    addCourseCoupon(courses, {
      code: couponCode,
      discountPercent: couponDiscount,
      maxUses: couponMaxUses,
      expiresLabel: "مفتوح حالياً",
    });
    setCouponCode("");
    toast.success("تم إنشاء الكوبون الجديد");
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = quizCourseId || courses[0]?.id;
    if (!targetId || !qText.trim() || !optA.trim() || !optB.trim()) {
      toast.info("أدخل نص السؤال وخيارين على الأقل");
      return;
    }
    addQuizQuestion(courses, targetId, {
      question: qText.trim(),
      options: [optA.trim(), optB.trim(), optC.trim() || "خيار ثالث", optD.trim() || "خيار رابع"],
      correctIndex: correctIdx,
      explanation: qExplain.trim() || "إجابة دقيقة مبنية على محتوى الدورة.",
      difficulty: "medium",
    });
    setQText("");
    setOptA("");
    setOptB("");
    setOptC("");
    setOptD("");
    setQExplain("");
    toast.success("أُضيف السؤال إلى بنك اختبار الدورة");
  };

  return (
    <div className="space-y-4">
      {/* Pro Analytics Funnel */}
      <div className="rounded-[24px] border border-[#E4D6C4] bg-white p-4 dark:border-[#34261E] dark:bg-[#1E1510]">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-extrabold">مؤشر إتمام الطلاب</h3>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              متوسط نتائج الاختبارات: {quizAvg}% · بانتظار التصحيح: {pendingAssignments.length}
            </p>
          </div>
          <TrendingUp className="size-4.5 text-[#3E766F]" />
        </div>
        <div className="space-y-2.5">
          {funnel.map((step) => (
            <div key={step.label} className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
                <span>{step.label}</span>
                <span>{step.pct}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#EFE4D6] dark:bg-[#2F221A]">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#B86A3D] to-[#DE8D58]"
                  style={{ width: `${step.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pending Assignments Grader */}
      {pendingAssignments.length > 0 && (
        <div className="space-y-3 rounded-[24px] border border-amber-500/35 bg-white p-4 dark:bg-[#1E1510]">
          <h3 className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold">
            <ClipboardCheck className="size-4 text-amber-600" />
            <span>واجبات بانتظار التصحيح ({pendingAssignments.length})</span>
          </h3>

          {pendingAssignments.map((asg) => {
            const g = gradeInputs[asg.id] ?? { score: 92, feedback: "مجهود ممتاز وواضح!" };
            return (
              <div
                key={asg.id}
                className="space-y-2 rounded-2xl border border-[#EFE4D6] bg-[#FCF8F3] p-3.5 dark:border-[#34261E] dark:bg-[#261B15]"
              >
                <p className="text-xs font-extrabold">{asg.title}</p>
                {asg.submissionText && (
                  <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                    «{asg.submissionText}»
                  </p>
                )}
                <div className="grid gap-2 sm:grid-cols-[88px_1fr_auto]">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={g.score}
                    onChange={(e) =>
                      setGradeInputs((prev) => ({
                        ...prev,
                        [asg.id]: { ...g, score: Number(e.target.value) },
                      }))
                    }
                    className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-bold tabular-nums"
                  />
                  <input
                    value={g.feedback}
                    onChange={(e) =>
                      setGradeInputs((prev) => ({
                        ...prev,
                        [asg.id]: { ...g, feedback: e.target.value },
                      }))
                    }
                    placeholder="ملاحظة للطالب..."
                    className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      gradeCourseAssignment(courses, asg.id, g.score, g.feedback);
                      toast.success("تم اعتماد الدرجة وإرسال الملاحظة للطالب");
                    }}
                    className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#3E766F] px-3.5 text-xs font-extrabold text-white"
                  >
                    <CheckCircle2 className="size-3.5" />
                    <span>اعتماد</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Coupons Manager */}
      <div className="space-y-3 rounded-[24px] border border-[#E4D6C4] bg-white p-4 dark:border-[#34261E] dark:bg-[#1E1510]">
        <h3 className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold">
          <Tag className="size-4 text-[#B86A3D]" />
          <span>إدارة كوبونات الخصم</span>
        </h3>

        <form onSubmit={handleCreateCoupon} className="grid gap-2 sm:grid-cols-[1fr_84px_84px_auto]">
          <input
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
            placeholder="رمز الكوبون (مثال: LEARN40)"
            dir="ltr"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-bold uppercase outline-none focus:border-[#B86A3D]"
          />
          <input
            type="number"
            min={5}
            max={90}
            value={couponDiscount}
            onChange={(e) => setCouponDiscount(Number(e.target.value))}
            title="نسبة الخصم %"
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-bold tabular-nums"
          />
          <input
            type="number"
            min={1}
            max={5000}
            value={couponMaxUses}
            onChange={(e) => setCouponMaxUses(Number(e.target.value))}
            title="أقصى عدد استخدام"
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-bold tabular-nums"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-[#231914] px-3.5 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
          >
            <Plus className="size-3.5" />
            <span>إنشاء</span>
          </button>
        </form>

        <div className="divide-y divide-[#EFE4D6] dark:divide-[#2F221A]">
          {superState.coupons.map((cpn) => (
            <div key={cpn.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <p className="font-mono text-xs font-black" dir="ltr">
                  {cpn.code}{" "}
                  <span className="font-sans text-[11px] font-bold text-[#B86A3D]">
                    · خصم {cpn.discountPercent}%
                  </span>
                </p>
                <p className="text-[10.5px] text-muted-foreground tabular-nums">
                  المستخدَم: {cpn.usedCount}/{cpn.maxUses} · {cpn.expiresLabel}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleCourseCoupon(courses, cpn.id)}
                  className={cn(
                    "h-8 rounded-xl px-3 text-[11px] font-extrabold",
                    cpn.active
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {cpn.active ? "مفعّل" : "موقوف"}
                </button>
                <button
                  type="button"
                  onClick={() => deleteCourseCoupon(courses, cpn.id)}
                  aria-label="حذف الكوبون"
                  className="grid size-8 place-items-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Quiz Question Builder */}
      <form
        onSubmit={handleAddQuestion}
        className="space-y-2.5 rounded-[24px] border border-[#E4D6C4] bg-white p-4 dark:border-[#34261E] dark:bg-[#1E1510]"
      >
        <h3 className="font-display text-sm font-extrabold">إضافة سؤال جديد لبنك الاختبارات</h3>
        <select
          value={quizCourseId || courses[0]?.id || ""}
          onChange={(e) => setQuizCourseId(e.target.value)}
          className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-bold"
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <input
          value={qText}
          onChange={(e) => setQText(e.target.value)}
          placeholder="اكتب نص السؤال..."
          className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
        />
        <div className="grid grid-cols-2 gap-2">
          <input value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="الخيار 1" className="h-9 rounded-xl border border-input bg-background px-3 text-xs" />
          <input value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="الخيار 2" className="h-9 rounded-xl border border-input bg-background px-3 text-xs" />
          <input value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="الخيار 3" className="h-9 rounded-xl border border-input bg-background px-3 text-xs" />
          <input value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="الخيار 4" className="h-9 rounded-xl border border-input bg-background px-3 text-xs" />
        </div>
        <div className="grid gap-2 sm:grid-cols-[150px_1fr_auto]">
          <select
            value={correctIdx}
            onChange={(e) => setCorrectIdx(Number(e.target.value))}
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-bold"
          >
            <option value={0}>الصحيح: الخيار 1</option>
            <option value={1}>الصحيح: الخيار 2</option>
            <option value={2}>الصحيح: الخيار 3</option>
            <option value={3}>الصحيح: الخيار 4</option>
          </select>
          <input
            value={qExplain}
            onChange={(e) => setQExplain(e.target.value)}
            placeholder="شرح مختصر للإجابة (اختياري)..."
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
          />
          <button
            type="submit"
            className="h-9 rounded-xl bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
          >
            حفظ السؤال
          </button>
        </div>
      </form>
    </div>
  );
}
