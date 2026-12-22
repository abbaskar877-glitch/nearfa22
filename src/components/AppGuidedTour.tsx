import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  EyeOff,
  GraduationCap,
  Layers,
  Palette,
  Sparkles,
  X,
} from "lucide-react";
import type { AuthUser } from "../lib/auth";
import { usePrefs } from "../lib/prefs";

import imgWelcome from "../assets/images/onboarding_welcome_girl_1797338043709.jpg";
import imgNative from "../assets/images/onboarding_native_lang_girl_1797338041398.jpg";
import imgTarget from "../assets/images/onboarding_target_lang_girl_1797338043647.jpg";
import imgGoal from "../assets/images/onboarding_goal_girl_1797338046023.jpg";
import imgSpec from "../assets/images/onboarding_specialty_girl_1797338048540.jpg";
import imgReady from "../assets/images/onboarding_ready_girl_1797338049894.jpg";

const TOUR_STORAGE_PREFIX = "nearfa-home-tour-v1:";
const TOUR_EVENT = "nearfa-guided-tour-change";

interface TourState {
  queued: boolean;
  dismissed: boolean;
}

function readTourState(uid: string): TourState {
  try {
    const raw = localStorage.getItem(`${TOUR_STORAGE_PREFIX}${uid}`);
    if (!raw) return { queued: false, dismissed: false };
    const parsed = JSON.parse(raw) as Partial<TourState>;
    return {
      queued: Boolean(parsed?.queued),
      dismissed: Boolean(parsed?.dismissed),
    };
  } catch {
    return { queued: false, dismissed: false };
  }
}

export function queueGuidedTour(uid: string) {
  try {
    localStorage.setItem(
      `${TOUR_STORAGE_PREFIX}${uid}`,
      JSON.stringify({ queued: true, dismissed: false }),
    );
    window.dispatchEvent(new Event(TOUR_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function dismissGuidedTour(uid: string) {
  try {
    localStorage.setItem(
      `${TOUR_STORAGE_PREFIX}${uid}`,
      JSON.stringify({ queued: false, dismissed: true }),
    );
    window.dispatchEvent(new Event(TOUR_EVENT));
  } catch {
    // ignore storage errors
  }
}

interface TourStep {
  id: string;
  image: string;
  sectionLabel: string;
  title: string;
  body: string;
  highlights: string[];
  routeHint?: { path: string; label: string };
  icon: typeof Compass;
}

function buildTourSteps(isEnglish: boolean): TourStep[] {
  return [
    {
      id: "path",
      image: imgWelcome,
      sectionLabel: "١ من ٦ · المسار التعليمي",
      title: "من هنا تبدأ رحلتك اليومية بثبات",
      body: "بطاقة المسار بالأعلى وتبويب «المسار» بالأسفل يضعان أمامك خطة متدرّجة كاملة من الصفر وحتى الطلاقة مع نظام نقاط خبرة ومستويات متصاعدة.",
      highlights: [
        "936 مرحلة تفاعلية مقسّمة بذكاء من A1 حتى C2",
        "كل مرحلة تمنحك نقاط XP ترفع مستواك تدريجياً حتى المستوى 50",
      ],
      routeHint: { path: "/learn", label: "افتح المسار الآن" },
      icon: Compass,
    },
    {
      id: "train-learn",
      image: imgNative,
      sectionLabel: "٢ من ٦ · تمرّن وتعلّم",
      title: "أدوات التأسيس كلها في مكان واحد واضح",
      body: "رتّبنا لك جميع أدوات التعلّم الأساسية داخل قائمة «تمرّن وتعلّم» بحيث تصل للتدريب المناسب في ثوانٍ بدون أي تشويش.",
      highlights: [
        "المستوى صفر للحروف والأصوات والقواعد الشاملة",
        "تدريبات الخط، الإملاء، الاستماع، وبناء الجمل اليومية",
      ],
      routeHint: { path: "/level-zero", label: "جرّب المستوى صفر" },
      icon: Layers,
    },
    {
      id: "top-features",
      image: imgTarget,
      sectionLabel: "٣ من ٦ · مختبرات بصرية تفاعلية",
      title: "تشريح ثلاثي الأبعاد وعدسة ذكية لعالمك",
      body: "اكتشف أدوات تفاعلية تختصر عليك أشهر من الحفظ التقليدي من خلال الرؤية المباشرة والتفاعل البصري.",
      highlights: [
        "التشريح ثلاثي الأبعاد للعظام والعضلات والأعصاب بالنطق الطبي",
        "عدسة الكاميرا لتصوير أي غرض أمامك واستخراج كلماته وجمله فوراً",
      ],
      routeHint: { path: "/anatomy", label: "استكشف التشريح 3D" },
      icon: Sparkles,
    },
    {
      id: "stories-vocab",
      image: imgGoal,
      sectionLabel: "٤ من ٦ · القصص والمفردات والجمل",
      title: "اقرأ قصصاً ممتعة واحفظ كلماتك للأبد",
      body: "من الشريط السفلي يمكنك الدخول إلى مكتبة القصص المصوّرة والروايات الصوتية، ومراجعة كل كلمة وجملة تحفظها بالتكرار المتباعد.",
      highlights: [
        "اضغط على أي كلمة داخل القصة لترجمتها ونطقها وحفظها في دفترك",
        "مراجعة ذكية تذكّرك بالكلمات قبل نسيانها وتزيد رصيد XP لديك",
      ],
      routeHint: { path: "/stories", label: "تصفّح مكتبة القصص" },
      icon: BookOpen,
    },
    {
      id: "specialties-school",
      image: imgSpec,
      sectionLabel: isEnglish
        ? "٥ من ٦ · التخصصات والمناهج العربية"
        : "٥ من ٦ · التخصصات المهنية والأكاديمية",
      title: isEnglish
        ? "أكثر من 250 تخصصاً و22 منهجاً دراسياً"
        : "أكثر من 250 تخصصاً مهنياً وأكاديمياً",
      body: isEnglish
        ? "سواء كنت طبيباً أو مهندساً أو مبرمجاً أو طالباً في المدرسة، ستجد مصطلحات مجالك ومنهج بلدك الدراسي مرتّباً بالدروس والتمارين."
        : "سواء كنت طبيباً أو مهندساً أو مبرمجاً أو تعمل في مجال الأعمال، ستجد مسارك التخصصي ومصطلحاتك الدقيقة جاهزة بهذه اللغة.",
      highlights: isEnglish
        ? [
            "تخصصات الطب والهندسة والتقنية والأعمال بدروس مركّزة",
            "المناهج الدراسية لـ 22 دولة عربية من الأول الابتدائي حتى الثانوي",
          ]
        : [
            "تخصصات الطب والهندسة والبرمجة والأعمال والعلوم التطبيقية",
            "دروس مصطلحات وجمل عملية ومراجعة ذكية لكل تخصص",
          ],
      routeHint: { path: "/specialties", label: "استكشف التخصصات" },
      icon: GraduationCap,
    },
    {
      id: "customize-guide",
      image: imgReady,
      sectionLabel: "٦ من ٦ · التخصيص ودليل «دلّيني»",
      title: "خصّص التطبيق بالكامل على ذوقك",
      body: "يمكنك تغيير ألوان وتصميم الواجهة الرئيسية من زر التخصيص بالأعلى، كما يتوفر لك دليل «دلّيني» في أي لحظة لإرشادك لأفضل خطوة تالية.",
      highlights: [
        "بدّل لغة الواجهة أو لغة التعلّم بأي وقت بسرعة فورية",
        "تابع تقدّمك ومستواك الكامل من صفحتك الشخصية في الأعلى",
      ],
      routeHint: { path: "/guide", label: "افتح دليل دلّيني" },
      icon: Palette,
    },
  ];
}

interface AppGuidedTourProps {
  user: AuthUser;
}

/**
 * Spacious, high-clarity interactive first-entry walkthrough modal.
 * Replaces the cramped corner widget with a readable, warm earthy editorial card
 * using the consistent minimalist illustrated guide character.
 */
export function AppGuidedTour({ user }: AppGuidedTourProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [prefs] = usePrefs();
  const [visible, setVisible] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  const isEnglish = prefs.active === "en" || prefs.active === "en-gb";
  const steps = useMemo(() => buildTourSteps(isEnglish), [isEnglish]);

  useEffect(() => {
    const sync = () => {
      const st = readTourState(user.id);
      setVisible(st.queued && !st.dismissed);
    };
    sync();
    window.addEventListener(TOUR_EVENT, sync);
    return () => window.removeEventListener(TOUR_EVENT, sync);
  }, [user.id]);

  // Strictly only appear on the Home Screen
  if (pathname !== "/" || !visible) {
    return null;
  }

  const safeIndex = Math.min(stepIndex, steps.length - 1);
  const current = steps[safeIndex] ?? steps[0];
  const Icon = current.icon;
  const isLast = safeIndex === steps.length - 1;

  const handleCloseAll = () => {
    dismissGuidedTour(user.id);
    setVisible(false);
    setStepIndex(0);
  };

  const handleNext = () => {
    if (isLast) {
      handleCloseAll();
    } else {
      setStepIndex((i) => Math.min(steps.length - 1, i + 1));
    }
  };

  const handlePrev = () => {
    if (safeIndex > 0) {
      setStepIndex((i) => Math.max(0, i - 1));
    }
  };

  const handleTryRoute = (path: string) => {
    dismissGuidedTour(user.id);
    setVisible(false);
    navigate(path);
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="دليل البداية السريع في nearfa"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A14]/65 p-4 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="relative flex max-h-[90dvh] w-full max-w-[500px] flex-col overflow-hidden rounded-[28px] border border-[#DFD5C5] bg-[#FAF6F0] text-[#2A221B] shadow-[0_32px_90px_-24px_rgba(20,14,8,0.55)]">
        {/* Top Bar: Step Progress + Hide/Close */}
        <div className="flex items-center justify-between gap-3 border-b border-[#EAE0D2] bg-[#F5EFE6] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-xl bg-[#8A6343]/14 text-[#745134]">
              <Icon className="size-4" />
            </span>
            <span className="text-xs font-extrabold tracking-tight text-[#745134]">
              {current.sectionLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCloseAll}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#6F6154] transition hover:bg-[#E9DFD0] hover:text-[#2A221B]"
            >
              <EyeOff className="size-3.5" />
              <span>إخفاء</span>
            </button>
            <button
              type="button"
              onClick={handleCloseAll}
              aria-label="إغلاق الدليل"
              className="grid size-8 place-items-center rounded-xl text-[#6F6154] transition hover:bg-[#E9DFD0] hover:text-[#2A221B]"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Segmented Progress Bar */}
        <div className="flex gap-1.5 bg-[#FAF6F0] px-5 pt-3.5">
          {steps.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={s.title}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E6DCCD]"
            >
              <div
                className="h-full rounded-full bg-[#7A573B] transition-all duration-300"
                style={{ width: idx <= safeIndex ? "100%" : "0%" }}
              />
            </button>
          ))}
        </div>

        {/* Spacious Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-5 pt-4 pb-5">
          {/* Large Clear Editorial Illustration */}
          <div className="mx-auto mb-4 flex justify-center">
            <div className="relative h-[168px] w-[168px] overflow-hidden rounded-[26px] border border-[#E5D9C8] bg-[#F4EDE2] shadow-[0_12px_30px_-14px_rgba(74,50,30,0.28)] sm:h-[184px] sm:w-[184px]">
              <img
                src={current.image}
                alt={current.title}
                className="size-full object-cover"
              />
            </div>
          </div>

          {/* Readable Heading & Description */}
          <div className="text-center">
            <h2 className="font-display text-[21px] font-extrabold leading-snug text-[#231B15] sm:text-[23px]">
              {current.title}
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#5D4F42] sm:text-[14.5px]">
              {current.body}
            </p>
          </div>

          {/* Clear Bullet Highlights */}
          <ul className="mt-4 space-y-2.5 rounded-2xl border border-[#E8DEC9] bg-[#F4EDE3]/80 p-3.5 text-right">
            {current.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[13px] font-medium leading-relaxed text-[#3B3027]">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#8A6343]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {/* Direct Action Shortcut */}
          {current.routeHint && (
            <div className="mt-3.5 flex justify-center">
              <button
                type="button"
                onClick={() => handleTryRoute(current.routeHint!.path)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8CBB8] bg-white px-4 py-2 text-xs font-bold text-[#6E4D32] shadow-xs transition hover:bg-[#F3EBE0] active:scale-[0.98]"
              >
                <span>{current.routeHint.label}</span>
                <ArrowLeft className="size-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-2 border-t border-[#EAE0D2] bg-[#F5EFE6] px-5 py-3.5">
          <button
            type="button"
            onClick={handleCloseAll}
            className="rounded-xl px-3 py-2 text-xs font-bold text-[#6F6154] transition hover:bg-[#E9DFD0] hover:text-[#2A221B]"
          >
            تخطي الكل
          </button>

          <div className="flex items-center gap-2">
            {safeIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D8CBB8] bg-white px-3.5 text-xs font-bold text-[#3B3027] transition hover:bg-[#F3EBE0]"
              >
                <ArrowRight className="size-4" />
                <span>السابق</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#6F4E37] px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#5D402C] active:scale-[0.98]"
            >
              <span>{isLast ? "ابدأ التعلّم الآن" : "التالي"}</span>
              <ArrowLeft className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
