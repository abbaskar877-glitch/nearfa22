import React, { useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  BookOpen,
  Compass,
  Headphones,
  HelpCircle,
  MessageSquareText,
  Play,
  Route,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { cn } from "../lib/utils";

export type GuideSectionId =
  | "learning-path"
  | "daily-plan"
  | "stories"
  | "podcasts"
  | "core-steps";

interface GuideFeatureItem {
  id: string;
  title: string;
  benefit: string;
  steps: [string, string];
  preview: React.ReactNode;
}

interface GuideSectionConfig {
  title: string;
  subtitle: string;
  items: GuideFeatureItem[];
}

function MiniFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-[#9E6E46]/30 bg-[#FAF6EE] p-3 text-[#3B2518] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

const GUIDE_SECTIONS: Record<GuideSectionId, GuideSectionConfig> = {
  "learning-path": {
    title: "كيف أستخدم مسار التعلّم؟",
    subtitle: "شرح سريع للمميزات الموجودة داخل هذه الخانة فقط.",
    items: [
      {
        id: "oxford-node",
        title: "نقاط المسار المترابطة",
        benefit: "تجمع أهم أقسام التعلّم اليومية بترتيب واضح وسريع الوصول.",
        steps: [
          "اضغط على أي نقطة مرقّمة لفتح القسم مباشرة.",
          "انتقل بين مسار أوكسفورد (A1–B2)، مسار التعلّم، ومسار التخصص بسهولة.",
        ],
        preview: (
          <MiniFrame>
            <div className="flex items-center gap-3">
              <div className="relative flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid size-5 place-items-center rounded-full border border-[#4A3222] bg-[#FAF6EE]">
                    <span className="size-2 rounded-full bg-[#4A3222]" />
                  </span>
                  <span className="text-[11px] font-bold">
                    <span className="me-1 font-mono text-[#9E6E46]">01.</span>القصص والروايات
                  </span>
                </div>
                <div className="flex items-center gap-2 ps-2">
                  <span className="grid size-5 place-items-center rounded-full border border-[#9E6E46]/55 bg-[#FAF6EE]">
                    <span className="size-2 rounded-full bg-[#9E6E46]/45" />
                  </span>
                  <span className="text-[11px] font-bold text-[#6E523F]">
                    <span className="me-1 font-mono text-[#9E6E46]">02.</span>مسار أوكسفورد
                  </span>
                </div>
              </div>
              <div className="ms-auto rounded-xl border border-[#9E6E46]/30 bg-[#F7F1E3] px-2.5 py-1.5 text-[10px] font-bold text-[#4A3222]">
                مفتوح بالكامل ✓
              </div>
            </div>
          </MiniFrame>
        ),
      },
      {
        id: "specialty-switch",
        title: "مسار التخصص (اختياري)",
        benefit: "يخصّص لك مفردات ومواقف مجالك بجانب المسار العام.",
        steps: [
          "إذا اخترت تخصصاً يظهر باسمه تلقائياً بجانب مسار التعلّم.",
          "إذا لم تختر تخصصاً يبقى «مسار التخصص» متاحاً متى أردت.",
        ],
        preview: (
          <MiniFrame>
            <div className="flex items-center justify-center gap-1 rounded-xl border border-[#9E6E46]/25 bg-[#EFE5D2] p-1">
              <span className="rounded-lg bg-[#4A3222] px-2.5 py-1 text-[10px] font-bold text-[#FAF6EE]">
                أوكسفورد
              </span>
              <span className="rounded-lg px-2 py-1 text-[10px] font-bold text-[#6E523F]">
                مسار التعلّم
              </span>
              <span className="rounded-lg border border-[#9E6E46]/35 bg-[#FAF6EE] px-2 py-1 text-[10px] font-bold text-[#4A3222]">
                مسار التخصص
              </span>
            </div>
          </MiniFrame>
        ),
      },
    ],
  },
  "daily-plan": {
    title: "كيف أستخدم خطة الدراسة؟",
    subtitle: "تحوّل هدفك اليومي إلى مهام قصيرة ومتتابعة.",
    items: [
      {
        id: "plan-bar",
        title: "شريط التقدّم واختيار المستوى",
        benefit: "يوضح لك فوراً نسبة إنجازك اليومي ومستواك النشط.",
        steps: [
          "اضغط «تعديل المستوى» لاختيار الخطة المناسبة لوقتك ومستواك.",
          "تابع النسبة حتى تصل إلى 100% لإتمام خطة اليوم.",
        ],
        preview: (
          <MiniFrame className="bg-[#3B2518] text-[#FAF6EE]">
            <div className="flex items-center justify-between text-[10.5px] font-bold">
              <span className="flex items-center gap-1.5">
                <Compass className="size-3.5 text-[#E8C08B]" />
                خطة الدراسة اليومية
              </span>
              <span dir="ltr" className="rounded-full bg-[#A8764A] px-2 py-0.5 text-[9.5px]">
                A2 · 60%
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15">
              <div className="h-full w-3/5 rounded-full bg-[#E8C08B]" />
            </div>
          </MiniFrame>
        ),
      },
      {
        id: "plan-tasks",
        title: "مهام اليوم المتتابعة",
        benefit: "تجمع المرحلة، القصة، البودكاست، الكلمات والجمل في مكان واحد.",
        steps: [
          "اضغط زر «تعلّم ←» بجانب أي مهمة لتدخلها فوراً.",
          "كل مهمة تنهيها تتعلّم بعلامة صح تلقائياً.",
        ],
        preview: (
          <MiniFrame>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#9E6E46]/25 bg-[#F7F1E3] px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="grid size-7 place-items-center rounded-full bg-[#4A3222] text-[#FAF6EE]">
                  <Route className="size-3.5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold">مرحلة من المسار</p>
                  <p className="text-[9.5px] text-[#755B4A]">15 سؤال تفاعلي</p>
                </div>
              </div>
              <span className="rounded-full bg-[#4A3222] px-2.5 py-1 text-[10px] font-bold text-[#FAF6EE]">
                تعلّم ←
              </span>
            </div>
          </MiniFrame>
        ),
      },
    ],
  },
  stories: {
    title: "كيف أستخدم قسم القصص؟",
    subtitle: "قراءة، استماع فوري، معاني الكلمات، ومسار قصص باختبار.",
    items: [
      {
        id: "story-shelf",
        title: "رف أغلفة القصص والروايات",
        benefit: "يعرض قصصاً مناسبة لمستواك مع ترجمة ونطق لكل كلمة.",
        steps: [
          "اضغط أي غلاف لفتح القصة وقراءتها مع الترجمة.",
          "اضغط أي كلمة داخل القصة ليظهر معناها وتشغّل نطقها فوراً.",
        ],
        preview: (
          <MiniFrame>
            <div className="flex items-end gap-2.5">
              <div className="w-[70px] rounded-lg border border-[#9E6E46]/40 bg-gradient-to-b from-[#6B462B] to-[#3B2518] p-2 text-[#FAF6EE]">
                <span className="text-[8px] opacity-80">A1</span>
                <p className="mt-2 text-[9.5px] font-bold leading-tight">بيت جديد</p>
                <BookOpen className="mt-2 size-3 opacity-80" />
              </div>
              <div className="flex-1 space-y-1.5 pb-1">
                <div className="rounded-lg border border-[#9E6E46]/30 bg-[#F7F1E3] px-2.5 py-1.5 text-[10px]">
                  <span className="font-bold">home</span> → <span className="text-[#6B462B] font-bold">البيت</span>
                  <Volume2 className="ms-1 inline size-3 text-[#9E6E46]" />
                </div>
                <p className="text-[9.5px] text-[#755B4A]">اضغط أي كلمة للترجمة والنطق</p>
              </div>
            </div>
          </MiniFrame>
        ),
      },
      {
        id: "story-capsule",
        title: "مشغّل القصص الصوتي",
        benefit: "يسمح لك بالاستماع لأي قصة مباشرة من الشاشة الرئيسية.",
        steps: [
          "اضغط زر التشغيل الدائري لسماع القصة سطراً بسطر.",
          "استخدم أسهم التبديل أو العشوائي للانتقال لقصة أخرى.",
        ],
        preview: (
          <MiniFrame className="bg-gradient-to-l from-[#FFFDF8] to-[#EFE2C9]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-full bg-[#4A3222] text-[#FAF6EE] shadow-sm">
                  <Play className="size-4 fill-current" />
                </span>
                <div>
                  <p className="text-[11px] font-bold">قصة صوتية</p>
                  <p className="text-[9.5px] text-[#755B4A]">استمع من الرئيسية</p>
                </div>
              </div>
              <span className="rounded-full border border-[#9E6E46]/35 bg-[#FAF6EE] px-2 py-0.5 text-[9.5px] font-bold">
                مسار القصص
              </span>
            </div>
          </MiniFrame>
        ),
      },
    ],
  },
  podcasts: {
    title: "كيف أستخدم البودكاست؟",
    subtitle: "تدريب سمعي طبيعي لحوارات يومية متدرّجة.",
    items: [
      {
        id: "podcast-shelf",
        title: "رف الحلقات الصوتية",
        benefit: "يختار لك حلقات مناسبة لمستواك الحالي لتقوية أذنك.",
        steps: [
          "اسحب الرف يميناً أو يساراً لتصفّح الحلقات.",
          "اضغط أي حلقة لفتح النص الكامل مع الترجمة والمفردات.",
        ],
        preview: (
          <MiniFrame>
            <div className="flex items-center gap-2.5">
              <div className="grid size-14 shrink-0 place-items-center rounded-xl border border-[#9E6E46]/35 bg-[#F7EFE0] text-[#4A3222]">
                <Headphones className="size-6" />
              </div>
              <div className="min-w-0 flex-1">
                <span dir="ltr" className="rounded bg-[#4A3222] px-1.5 py-0.5 text-[8.5px] font-bold text-[#FAF6EE]">
                  A1 · EP 01
                </span>
                <p className="mt-1 truncate text-[11px] font-bold">قهوة الصباح والتحيات</p>
                <p className="text-[9.5px] text-[#755B4A]">نص متزامن + ترجمة فورية</p>
              </div>
            </div>
          </MiniFrame>
        ),
      },
      {
        id: "podcast-capsule",
        title: "المشغّل السريع من الرئيسية",
        benefit: "تشغيل الحلقات أثناء التصفّح بدون انتظار فتح الصفحة.",
        steps: [
          "اضغط زر التشغيل لتبدأ الحلقة فوراً بصوت واضح.",
          "استخدم شريط التقدّم أو التكرار لإعادة المقاطع الصعبة.",
        ],
        preview: (
          <MiniFrame className="bg-gradient-to-l from-[#FFFDF8] to-[#EFE2C9]">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#4A3222] text-[#FAF6EE]">
                <Play className="size-3.5 fill-current" />
              </span>
              <div className="flex-1 space-y-1">
                <div className="h-1.5 overflow-hidden rounded-full bg-[#9E6E46]/25">
                  <div className="h-full w-2/5 rounded-full bg-[#4A3222]" />
                </div>
                <div className="flex justify-between text-[9px] text-[#755B4A] tabular-nums">
                  <span>1:42</span>
                  <span>6:00</span>
                </div>
              </div>
            </div>
          </MiniFrame>
        ),
      },
    ],
  },
  "core-steps": {
    title: "كيف أستخدم أقسام التعلّم الأساسية؟",
    subtitle: "ثلاث ركائز سريعة تبني عليها مستواك اليومي.",
    items: [
      {
        id: "placement",
        title: "تحديد المستوى",
        benefit: "يكتشف مستواك الحقيقي (A1–C2) لتبدأ من المكان الصحيح.",
        steps: [
          "اضغط بطاقة «تحديد المستوى» وأجب عن الأسئلة القصيرة.",
          "يتكيّف المسار والقصص والبودكاست مع نتيجتك.",
        ],
        preview: (
          <MiniFrame>
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-[#4A3222] text-[#F1CFA0]">
                <Compass className="size-4.5" />
              </span>
              <div>
                <p className="text-[11px] font-bold">تحديد المستوى</p>
                <p className="text-[9.5px] text-[#755B4A]">اختبار سريع يحدّد نقطتك</p>
              </div>
              <span className="ms-auto rounded-full bg-[#EFE3CC] px-2 py-0.5 text-[9.5px] font-bold text-[#4A3222]">
                اختبر الآن
              </span>
            </div>
          </MiniFrame>
        ),
      },
      {
        id: "phrases",
        title: "جمل يومية مهمة",
        benefit: "1,000 عبارة جاهزة للمواقف الحقيقية اليومية.",
        steps: [
          "افتح القسم واختر الموقف الذي تحتاجه (سفر، تسوّق، عمل…).",
          "استمع لكل جملة واضغط أي كلمة فيها لمعرفة معناها ونطقها.",
        ],
        preview: (
          <MiniFrame>
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-[#F7EFE0] text-[#4A3222] border border-[#9E6E46]/30">
                <MessageSquareText className="size-4.5" />
              </span>
              <div>
                <p className="text-[11px] font-bold">جمل يومية مهمة</p>
                <p className="text-[9.5px] text-[#755B4A]">1,000 عبارة عملية بالصوت</p>
              </div>
            </div>
          </MiniFrame>
        ),
      },
      {
        id: "path-vocab",
        title: "مفردات المسار",
        benefit: "تجمع كلمات المراحل في بطاقات سهلة للمراجعة السريعة.",
        steps: [
          "افتح بطاقات مفردات مستواك لاستعراض الكلمة والمعنى والنطق.",
          "أضف الكلمات الصعبة للمراجعة لتكتبها وتتدرّب عليها.",
        ],
        preview: (
          <MiniFrame>
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-[#4A3222] text-[#FAF6EE]">
                <Sparkles className="size-4.5" />
              </span>
              <div>
                <p className="text-[11px] font-bold">مفردات المسار</p>
                <p className="text-[9.5px] text-[#755B4A]">بطاقات شاملة لكل مرحلة</p>
              </div>
            </div>
          </MiniFrame>
        ),
      },
    ],
  },
};

export function HowToUseButton({
  sectionId,
  className,
}: {
  sectionId: GuideSectionId;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        className={cn(
          "glass-pill inline-flex shrink-0 items-center gap-1 rounded-full border border-[#9E6E46]/35 bg-[#F7F1E3] px-2.5 py-1 text-[10.5px] font-bold text-[#4A3222] transition hover:border-[#4A3222]/60 hover:bg-[#EFE3CC] active:scale-95 whitespace-nowrap",
          className,
        )}
      >
        <HelpCircle className="size-3 text-[#9E6E46]" />
        <span>كيف أستخدمها</span>
        <ArrowLeft className="size-3 text-[#9E6E46]" />
      </button>

      {open && <SectionHowToUseModal sectionId={sectionId} onClose={() => setOpen(false)} />}
    </>
  );
}

function SectionHowToUseModal({
  sectionId,
  onClose,
}: {
  sectionId: GuideSectionId;
  onClose: () => void;
}) {
  const config = GUIDE_SECTIONS[sectionId];

  return createPortal(
    <div
      dir="rtl"
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[#2A1A10]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={config.title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[86vh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-[#9E6E46]/40 bg-[#FAF6EE] text-[#3B2518] shadow-2xl sm:rounded-[28px]"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#9E6E46]/35 sm:hidden" />

        <div className="flex items-start justify-between gap-3 border-b border-[#9E6E46]/20 px-5 pb-3.5 pt-4">
          <div className="min-w-0">
            <h2 className="font-display text-base font-extrabold text-[#3B2518]">
              {config.title}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-[#755B4A]">{config.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الشرح"
            className="grid size-8 shrink-0 place-items-center rounded-full bg-[#EFE3CC] text-[#4A3222] transition hover:bg-[#E5D3B3]"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-3.5 overflow-y-auto px-5 py-4">
          {config.items.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[#9E6E46]/25 bg-[#F7F1E3]/80 p-3.5 space-y-2.5"
            >
              {item.preview}
              <div>
                <h3 className="text-[13px] font-extrabold text-[#3B2518]">{item.title}</h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[#5C4030]">
                  <span className="font-bold text-[#4A3222]">فائدتها: </span>
                  {item.benefit}
                </p>
                <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-[#6E523F]">
                  {item.steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-[#4A3222] font-mono text-[9px] font-bold text-[#FAF6EE]">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>

        <div className="border-t border-[#9E6E46]/20 bg-[#F7F1E3] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-full rounded-xl bg-[#4A3222] text-xs font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-[0.99]"
          >
            فهمت، شكراً
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
