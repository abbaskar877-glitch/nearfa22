import React, { useEffect, useState } from "react";
import { ArrowLeft, Check, Smartphone, Sparkles, Tablet, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import whatsnewCoverImg from "../assets/images/whatsnew_cover_story_1795249383758.jpg";
import whatsnewJapaneseImg from "../assets/images/whatsnew_japanese_story_1795249385464.jpg";
import whatsnewBritishImg from "../assets/images/whatsnew_british_story_1795249385969.jpg";
import whatsnewPersianImg from "../assets/images/whatsnew_persian_story_1795249386368.jpg";
import whatsnewChineseImg from "../assets/images/whatsnew_chinese_story_1795250845491.jpg";
import whatsnewKoreanImg from "../assets/images/whatsnew_korean_story_1795250846430.jpg";
import whatsnewFrenchImg from "../assets/images/whatsnew_french_story_1795250846460.jpg";
import whatsnewSpanishImg from "../assets/images/whatsnew_spanish_story_1795252405250.jpg";
import whatsnewRussianImg from "../assets/images/whatsnew_russian_story_1795252405856.jpg";
import whatsnewGermanImg from "../assets/images/whatsnew_german_story_1795252405846.jpg";
import whatsnewTurkishImg from "../assets/images/whatsnew_turkish_story_1795252405802.jpg";
import whatsnewItalianImg from "../assets/images/whatsnew_italian_story_1795252406189.jpg";
import whatsnewAiCoachImg from "../assets/images/whatsnew_ai_coach_story_1795252406724.webp";
import { usePrefs, type DeviceMode } from "../lib/prefs";
import { cn } from "../lib/utils";
import { NiRobot } from "./NiRobot";

const WHATS_NEW_SEEN_DATE_KEY = "nearfa-whats-new-seen-v5";

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function hasSeenWhatsNewToday(): boolean {
  try {
    return localStorage.getItem(WHATS_NEW_SEEN_DATE_KEY) === getTodayDateKey();
  } catch {
    return false;
  }
}

export function markWhatsNewSeenToday(): void {
  try {
    localStorage.setItem(WHATS_NEW_SEEN_DATE_KEY, getTodayDateKey());
  } catch {
    // ignore storage restriction
  }
}

export interface WhatsNewArchiveItem {
  id: string;
  image: string;
  imageAlt: string;
  flag?: string;
  title: string;
  subtitle: string;
}

export interface TodayWhatsNewSlide {
  id: "tablet-mode" | "ni-companion";
  stepText: string;
  title: string;
  subtitle: string;
  accentBg: string;
  ctaLabel: string;
}

const TODAY_SLIDES: TodayWhatsNewSlide[] = [
  {
    id: "tablet-mode",
    stepText: "الإضافة ١ من ٢",
    title: "تمت إضافة وضع التابلت",
    subtitle:
      "أصبح التطبيق يتكيّف بترتيب مخصص لشاشات الآيباد والتابلت، ويمكنك التبديل من الإعدادات أو مباشرة من هنا",
    accentBg: "from-[#F6F1E2] via-[#EFE8D3] to-[#E6DEC4]",
    ctaLabel: "التالي",
  },
  {
    id: "ni-companion",
    stepText: "الإضافة ٢ من ٢",
    title: "إضافة المساعد الذكي «ني»",
    subtitle:
      "رفيقك الذكي NI يحتفل بتقدّمك وحفظك للكلمات، يساعدك بأسئلتك ويبني لك جدول دراسة مخصصاً لمستواك",
    accentBg: "from-[#F5F1E2] via-[#EFE7CF] to-[#E3D8B8]",
    ctaLabel: "ابدأ التعلّم",
  },
];

export const WHATS_NEW_UPDATES = TODAY_SLIDES.map((slide, idx) => ({
  ...slide,
  slideIndex: idx,
}));

// Retained strictly for archival reference inside Settings (never auto-shown on entry)
export const PREVIOUS_WHATS_NEW_UPDATES: WhatsNewArchiveItem[] = [
  {
    id: "cover",
    image: whatsnewCoverImg,
    imageAlt: "إضافة ١١ لغة ولهجة",
    flag: "🌍",
    title: "١١ لغة ولهجة جديدة",
    subtitle: "توسيع اللغات المتاحة داخل مسارات التطبيق.",
  },
  {
    id: "japanese",
    image: whatsnewJapaneseImg,
    imageAlt: "إضافة اللغة اليابانية",
    flag: "🇯🇵",
    title: "إضافة اللغة اليابانية",
    subtitle: "تعلّم اليابانية من الصفر مع النطق والكلمات والقصص",
  },
  {
    id: "british",
    image: whatsnewBritishImg,
    imageAlt: "إضافة اللهجة البريطانية",
    flag: "🇬🇧",
    title: "إضافة اللهجة البريطانية",
    subtitle: "نطق ومفردات بريطانية أصيلة في كل مسارات التطبيق",
  },
  {
    id: "persian",
    image: whatsnewPersianImg,
    imageAlt: "إضافة اللغة الفارسية",
    flag: "🇮🇷",
    title: "إضافة اللغة الفارسية",
    subtitle: "مسار متكامل للفارسية مع الحروف والجمل والصوت الواضح",
  },
  {
    id: "chinese",
    image: whatsnewChineseImg,
    imageAlt: "إضافة اللغة الصينية",
    flag: "🇨🇳",
    title: "إضافة اللغة الصينية",
    subtitle: "تعلّم الصينية بالبينيين والرموز والنطق الأصيل والقصص",
  },
  {
    id: "korean",
    image: whatsnewKoreanImg,
    imageAlt: "إضافة اللغة الكورية",
    flag: "🇰🇷",
    title: "إضافة اللغة الكورية",
    subtitle: "حروف الهانغول والجمل اليومية والنطق الكوري السلس",
  },
  {
    id: "french",
    image: whatsnewFrenchImg,
    imageAlt: "إضافة اللغة الفرنسية",
    flag: "🇫🇷",
    title: "إضافة اللغة الفرنسية",
    subtitle: "مسار متكامل للفرنسية مع النطق والكلمات والتخصصات",
  },
  {
    id: "spanish",
    image: whatsnewSpanishImg,
    imageAlt: "إضافة اللغة الإسبانية",
    flag: "🇪🇸",
    title: "إضافة اللغة الإسبانية",
    subtitle: "الحروف الإسبانية والجمل اليومية والقصص مع النطق الواضح",
  },
  {
    id: "russian",
    image: whatsnewRussianImg,
    imageAlt: "إضافة اللغة الروسية",
    flag: "🇷🇺",
    title: "إضافة اللغة الروسية",
    subtitle: "الأبجدية السيريلية واللفظ الصوتي الدقيق لكل المسارات",
  },
  {
    id: "german",
    image: whatsnewGermanImg,
    imageAlt: "إضافة اللغة الألمانية",
    flag: "🇩🇪",
    title: "إضافة اللغة الألمانية",
    subtitle: "أصوات الألمانية وقواعدها مع المسار والتخصصات والقصص",
  },
  {
    id: "turkish",
    image: whatsnewTurkishImg,
    imageAlt: "إضافة اللغة التركية",
    flag: "🇹🇷",
    title: "إضافة اللغة التركية",
    subtitle: "الأبجدية التركية والجمل العملية والنطق الصافي السلس",
  },
  {
    id: "italian",
    image: whatsnewItalianImg,
    imageAlt: "إضافة اللغة الإيطالية",
    flag: "🇮🇹",
    title: "إضافة اللغة الإيطالية",
    subtitle: "تعلّم الإيطالية بإيقاعها الطبيعي في القصص والتخصصات",
  },
  {
    id: "ai-coach",
    image: whatsnewAiCoachImg,
    imageAlt: "إضافة المعلم الذكي للقراءة",
    flag: "🎙️",
    title: "المعلم الذكي للقراءة",
    subtitle: "اقرأ القصص بصوتك واحصل على تصحيح فوري ونقاش ذكي بالذكاء الاصطناعي",
  },
];

export function WhatsNewModal({
  open,
  onClose,
  initialStep = 0,
}: {
  open: boolean;
  onClose: () => void;
  initialStep?: number;
}) {
  const navigate = useNavigate();
  const [prefs, updatePrefs] = usePrefs();
  const [step, setStep] = useState(initialStep);

  useEffect(() => {
    if (!open) return;
    setStep(Math.max(0, Math.min(TODAY_SLIDES.length - 1, initialStep)));
    markWhatsNewSeenToday();
  }, [open, initialStep]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const slide = TODAY_SLIDES[step] ?? TODAY_SLIDES[0];
  const isLast = step === TODAY_SLIDES.length - 1;

  const handleNext = () => {
    if (!isLast) {
      setStep((s) => Math.min(TODAY_SLIDES.length - 1, s + 1));
    } else {
      onClose();
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep((s) => Math.max(0, s - 1));
    }
  };

  const handleSwitchDevice = (mode: DeviceMode) => {
    if (prefs.deviceMode === mode) return;
    updatePrefs({ deviceMode: mode });
    toast.success(
      mode === "tablet"
        ? "تم التبديل إلى وضع الآيباد / التابلت"
        : "تم التبديل إلى وضع التلفون",
    );
  };

  const handleGoToSettings = () => {
    onClose();
    navigate("/settings");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ما الجديد في التطبيق"
      className="fixed inset-0 z-[95] flex items-center justify-center bg-[#23281A]/65 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex aspect-[9/16] w-full max-w-[385px] max-h-[90dvh] flex-col justify-between overflow-hidden rounded-[28px] border border-[#434E33]/20 bg-[#F6F1E2] text-[#23281A] shadow-2xl"
      >
        {/* Warm Gradient Background */}
        <div
          className={cn(
            "pointer-events-none absolute inset-0 bg-gradient-to-b transition-colors duration-300",
            slide.accentBg,
          )}
        />

        {/* Top Progress Bars + Title */}
        <div className="relative z-10 flex flex-col px-4 pt-3.5">
          <div className="flex items-center gap-1.5" dir="rtl" aria-hidden="true">
            {TODAY_SLIDES.map((s, idx) => (
              <span
                key={s.id}
                className="h-1 flex-1 overflow-hidden rounded-full bg-[#434E33]/18"
              >
                <span
                  className={cn(
                    "block h-full rounded-full transition-all duration-300",
                    idx <= step ? "w-full bg-[#434E33]" : "w-0 bg-transparent",
                  )}
                />
              </span>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-between">
            <div className="min-w-[44px]">
              {step > 0 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-xs font-semibold text-[#434E33]/85 transition hover:bg-[#434E33]/10 active:scale-95"
                >
                  السابق
                </button>
              )}
            </div>

            <span className="inline-flex items-center gap-1 text-xs font-semibold tracking-wide text-[#434E33]/80">
              <Sparkles className="size-3.5" />
              <span>{slide.stepText}</span>
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#434E33] transition hover:bg-[#434E33]/10 active:scale-95"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="mt-2 px-2 text-center">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#23281A]">
              {slide.title}
            </h2>
            <p className="mx-auto mt-1.5 max-w-[290px] text-sm font-medium leading-relaxed text-[#434E33]/90">
              {slide.subtitle}
            </p>
          </div>
        </div>

        {/* Center Interactive Feature Area */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5">
          {slide.id === "tablet-mode" ? (
            <div className="w-full space-y-3 rounded-3xl border border-[#434E33]/15 bg-white/75 p-4 shadow-sm backdrop-blur-sm">
              <p className="text-center text-xs font-bold text-[#434E33]">
                اختر وضع العرض مباشرة الآن
              </p>
              <div
                role="group"
                aria-label="تحويل وضع الجهاز"
                className="grid grid-cols-2 gap-2.5"
              >
                <button
                  type="button"
                  aria-pressed={prefs.deviceMode === "phone"}
                  onClick={() => handleSwitchDevice("phone")}
                  className={cn(
                    "flex flex-col items-center justify-center gap-2 rounded-2xl border-2 px-3 py-4 transition active:scale-95",
                    prefs.deviceMode === "phone"
                      ? "border-[#434E33] bg-[#434E33] text-[#F6F1E2] shadow-md"
                      : "border-[#434E33]/20 bg-[#F6F1E2]/70 text-[#23281A] hover:border-[#434E33]/45",
                  )}
                >
                  <Smartphone className="size-7" />
                  <span className="text-sm font-bold">تلفون</span>
                  <span
                    className={cn(
                      "text-[10px]",
                      prefs.deviceMode === "phone" ? "text-[#F6F1E2]/85" : "text-[#434E33]/70",
                    )}
                  >
                    العرض القياسي
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={prefs.deviceMode === "tablet"}
                  onClick={() => handleSwitchDevice("tablet")}
                  className={cn(
                    "flex flex-col items-center justify-center gap-2 rounded-2xl border-2 px-3 py-4 transition active:scale-95",
                    prefs.deviceMode === "tablet"
                      ? "border-[#434E33] bg-[#434E33] text-[#F6F1E2] shadow-md"
                      : "border-[#434E33]/20 bg-[#F6F1E2]/70 text-[#23281A] hover:border-[#434E33]/45",
                  )}
                >
                  <Tablet className="size-7" />
                  <span className="text-sm font-bold">آيباد / تابلت</span>
                  <span
                    className={cn(
                      "text-[10px]",
                      prefs.deviceMode === "tablet" ? "text-[#F6F1E2]/85" : "text-[#434E33]/70",
                    )}
                  >
                    عرض منظم أوسع
                  </span>
                </button>
              </div>
              <p className="text-center text-[11px] font-medium text-[#434E33]/80">
                الوضع الحالي:{" "}
                <strong className="font-bold text-[#23281A]">
                  {prefs.deviceMode === "tablet" ? "آيباد / تابلت" : "تلفون"}
                </strong>{" "}
                · متوفر أيضاً في الإعدادات
              </p>
            </div>
          ) : (
            <div className="flex w-full flex-col items-center justify-center space-y-3 rounded-3xl border border-[#434E33]/15 bg-white/70 px-4 py-5 text-center shadow-sm backdrop-blur-sm">
              <div className="relative grid place-items-center">
                <NiRobot mood="celebrate" size={146} />
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 text-[11px] font-semibold text-[#434E33]">
                <span className="rounded-lg bg-[#434E33]/10 px-2.5 py-1">يحتفل بتقدّمك 🎉</span>
                <span className="rounded-lg bg-[#434E33]/10 px-2.5 py-1">ذكاء اصطناعي متطور ⚡</span>
                <span className="rounded-lg bg-[#434E33]/10 px-2.5 py-1">خطط وجداول دراسة 📅</span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Thumb-Zone CTA */}
        <div className="relative z-10 flex flex-col gap-1.5 px-5 pb-4 pt-2">
          <button
            type="button"
            onClick={handleNext}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#434E33] text-sm font-bold text-[#F6F1E2] shadow-md shadow-[#434E33]/15 transition active:scale-[0.98]"
          >
            <span>{slide.ctaLabel}</span>
            {isLast ? <Check className="size-4" /> : <ArrowLeft className="size-4" />}
          </button>

          {isLast ? (
            <button
              type="button"
              onClick={handleGoToSettings}
              className="flex min-h-[44px] w-full items-center justify-center rounded-xl text-xs font-semibold text-[#434E33] transition hover:bg-[#434E33]/8 active:scale-[0.98]"
            >
              الانتقال إلى الإعدادات
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[44px] w-full items-center justify-center rounded-xl text-xs font-medium text-[#434E33]/75 transition hover:text-[#23281A]"
            >
              تخطي الآن
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
