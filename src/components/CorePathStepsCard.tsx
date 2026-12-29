import React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { usePrefs } from "../lib/prefs";
import { prefetchRoute } from "../lib/routePrefetch";
import { HowToUseButton } from "./SectionHowToUseGuide";

export interface CorePathStepsCardProps {
  placementCefr?: string | null;
}

type StepIllustrationKind = "compass" | "scroll" | "flashcards";

interface StepCardDef {
  to: string;
  title: string;
  sub: string;
  badge: string;
  kind: StepIllustrationKind;
  label: string;
}

function StepIllustration({ kind, label }: { kind: StepIllustrationKind; label: string }) {
  if (kind === "compass") {
    return (
      <svg viewBox="0 0 96 96" role="img" aria-label={label} className="size-full transition-transform duration-300 group-hover:scale-105">
        <defs>
          <linearGradient id="cp-brass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F2D7A1" />
            <stop offset="55%" stopColor="#C99B63" />
            <stop offset="100%" stopColor="#7C502E" />
          </linearGradient>
        </defs>
        <ellipse cx="48" cy="84" rx="24" ry="5" fill="#C9A27C" opacity="0.28" />
        <path d="M44 12 C44 8 52 8 52 12 L52 18 L44 18 Z" fill="url(#cp-brass)" stroke="#4A3222" strokeWidth="1.8" />
        <circle cx="48" cy="11" r="4" fill="none" stroke="#6E4425" strokeWidth="2.2" />
        <circle cx="48" cy="50" r="30" fill="url(#cp-brass)" stroke="#4A3222" strokeWidth="2" />
        <circle cx="48" cy="50" r="24" fill="#FAF6EE" stroke="#9E6E46" strokeWidth="1.4" />
        <path d="M48 28 L48 33 M48 67 L48 72 M26 50 L31 50 M65 50 L70 50" stroke="#755B4A" strokeWidth="2" strokeLinecap="round" />
        <polygon points="48,32 54,50 48,47 42,50" fill="#B55239" stroke="#4A3222" strokeWidth="1.2" strokeLinejoin="round" />
        <polygon points="48,68 54,50 48,53 42,50" fill="#6E4425" stroke="#4A3222" strokeWidth="1.2" strokeLinejoin="round" />
        <circle cx="48" cy="50" r="3.4" fill="#F2D7A1" stroke="#4A3222" strokeWidth="1.4" />
      </svg>
    );
  }
  if (kind === "scroll") {
    return (
      <svg viewBox="0 0 96 96" role="img" aria-label={label} className="size-full transition-transform duration-300 group-hover:scale-105">
        <ellipse cx="48" cy="84" rx="26" ry="5" fill="#C9A27C" opacity="0.28" />
        <path d="M22 22 C22 17 28 15 34 15 L68 15 C73 15 76 19 76 24 L76 72 C76 77 71 80 66 80 L28 80 C23 80 20 76 20 71 Z" fill="#F4E8D1" stroke="#4A3222" strokeWidth="2" />
        <rect x="17" y="14" width="12" height="68" rx="6" fill="#E3C493" stroke="#4A3222" strokeWidth="2" />
        <rect x="65" y="14" width="12" height="68" rx="6" fill="#E3C493" stroke="#4A3222" strokeWidth="2" />
        <path d="M35 32 H59 M35 42 H57 M35 52 H55 M35 62 H50" stroke="#755B4A" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M56 58 L75 30 C78 27 82 29 80 33 L62 62 Z" fill="#C99B63" stroke="#4A3222" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="56,58 62,62 54,66" fill="#4A3222" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 96 96" role="img" aria-label={label} className="size-full transition-transform duration-300 group-hover:scale-105">
      <ellipse cx="48" cy="84" rx="26" ry="5" fill="#C9A27C" opacity="0.28" />
      <rect x="18" y="24" width="46" height="54" rx="9" transform="rotate(-10 41 51)" fill="#E9D5B5" stroke="#6E4425" strokeWidth="1.8" />
      <rect x="30" y="18" width="48" height="56" rx="9" transform="rotate(6 54 46)" fill="#FAF6EE" stroke="#4A3222" strokeWidth="2" />
      <rect x="37" y="26" width="32" height="10" rx="4" transform="rotate(6 53 31)" fill="#D7B284" />
      <path d="M38 45 H64 M37 54 H58" stroke="#6E4425" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="66" cy="64" r="6" fill="#C99B63" stroke="#4A3222" strokeWidth="1.5" />
      <path d="M63.5 64 L65.4 66 L68.8 62.2" fill="none" stroke="#FAF6EE" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const CorePathStepsCard = React.memo(function CorePathStepsCard({
  placementCefr,
}: CorePathStepsCardProps) {
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const hoverPrefetch = (path: string) => ({
    onMouseEnter: () => prefetchRoute(path),
    onTouchStart: () => prefetchRoute(path),
  });

  const cards: StepCardDef[] = isAr
    ? [
        {
          to: "/placement",
          title: "تحديد المستوى",
          sub: placementCefr ? `مستواك: ${placementCefr}` : "اعرف مستواك A1-C2",
          badge: "اختبر الآن",
          kind: "compass",
          label: "بوصلة تحديد المستوى",
        },
        {
          to: "/survival",
          title: "جمل يومية مهمة",
          sub: "1,000 عبارة أساسية",
          badge: "تحدث بثقة",
          kind: "scroll",
          label: "لفافة الجمل اليومية",
        },
        {
          to: "/learn/vocab",
          title: "مفردات المسار",
          sub: "بطاقات المراحل",
          badge: "كلمات شاملة",
          kind: "flashcards",
          label: "بطاقات مفردات المسار",
        },
      ]
    : [
        {
          to: "/placement",
          title: "Placement Test",
          sub: placementCefr ? `Your level: ${placementCefr}` : "Find level A1–C2",
          badge: "Test now",
          kind: "compass",
          label: "Placement test compass",
        },
        {
          to: "/survival",
          title: "Daily Phrases",
          sub: "1,000 essential phrases",
          badge: "Speak clearly",
          kind: "scroll",
          label: "Daily phrases scroll",
        },
        {
          to: "/learn/vocab",
          title: "Path Vocabulary",
          sub: "Stage flashcards",
          badge: "Core words",
          kind: "flashcards",
          label: "Path vocabulary flashcards",
        },
      ];

  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <section
      dir={isAr ? "rtl" : "ltr"}
      aria-label={isAr ? "الخطوات الأساسية للمسار" : "Core Path Steps"}
      className="rounded-[26px] border border-[#C9A27C]/65 bg-[#FAF6EE] p-3.5 shadow-[0_14px_30px_-20px_rgba(59,37,24,0.32)] sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 pb-3 sm:pb-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <svg viewBox="0 0 36 36" className="size-6 shrink-0 sm:size-7" aria-hidden="true">
            <defs>
              <linearGradient id="coreCompassGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#D7B284" />
                <stop offset="100%" stopColor="#8A5A34" />
              </linearGradient>
            </defs>
            <circle cx="18" cy="18" r="11.5" fill="none" stroke="url(#coreCompassGold)" strokeWidth="1.5" />
            <polygon points="18,3 20.6,15.4 33,18 20.6,20.6 18,33 15.4,20.6 3,18 15.4,15.4" fill="url(#coreCompassGold)" />
            <polygon points="18,8.5 19.6,16.4 27.5,18 19.6,19.6 18,27.5 16.4,19.6 8.5,18 16.4,16.4" fill="#FAF6EE" opacity="0.72" />
            <circle cx="18" cy="18" r="2.2" fill="#6E4425" />
          </svg>
          <h2 className="truncate font-display text-[15.5px] font-black tracking-tight text-[#3B2518] sm:text-[18.5px]">
            {isAr ? "الخطوات الأساسية للمسار" : "Core Path Steps"}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <HowToUseButton sectionId="core-steps" />
          <Link
            to="/learn"
            {...hoverPrefetch("/learn")}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#C9A27C]/75 bg-[#FBF6EB] px-3 py-1.5 text-[11px] font-extrabold text-[#4A3222] transition hover:border-[#9E6E46] hover:bg-[#EFE2CB] active:scale-[0.97] sm:px-3.5 sm:text-[12px]"
          >
            <span>{isAr ? "عرض الكل" : "View all"}</span>
            <ArrowIcon className="size-3 text-[#755B4A] sm:size-3.5" />
          </Link>
        </div>
      </div>

      <div className="mb-3.5 h-px w-full bg-gradient-to-l from-transparent via-[#9E6E46]/30 to-transparent sm:mb-4" />

      <div className="grid grid-cols-3 gap-2 sm:gap-3.5">
        {cards.map((card) => (
          <Link
            key={card.to}
            to={card.to}
            {...hoverPrefetch(card.to)}
            className="group relative flex flex-col items-center justify-between overflow-hidden rounded-[18px] border border-[#9E6E46]/45 bg-[#FBF5E8] px-1.5 py-3 text-center shadow-[inset_0_0_24px_rgba(201,155,99,0.16),0_6px_14px_-12px_rgba(59,37,24,0.35)] transition duration-200 hover:-translate-y-0.5 hover:border-[#4A3222]/75 hover:bg-[#FDF9F1] active:scale-[0.98] sm:rounded-[22px] sm:px-3 sm:py-4"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(circle_at_50%_0%,rgba(215,178,132,0.18),transparent_58%)]"
            />

            <div className="relative mb-2 flex h-[64px] w-[64px] items-center justify-center sm:mb-2.5 sm:h-[92px] sm:w-[92px]">
              <StepIllustration kind={card.kind} label={card.label} />
            </div>

            <div className="relative flex w-full flex-col items-center">
              <h3 className="w-full font-display text-[11.5px] leading-tight font-black text-[#3B2518] sm:text-[14.5px]">
                {card.title}
              </h3>
              <p className="mt-0.5 w-full truncate text-[9px] font-medium text-[#755B4A] sm:mt-1 sm:text-[11px]">
                {card.sub}
              </p>
              <span className="mt-2 inline-flex items-center justify-center rounded-full bg-[#EFE2CB] px-2 py-0.5 text-[9px] font-extrabold text-[#4A3222] transition group-hover:bg-[#E6D3B3] sm:mt-2.5 sm:px-3 sm:py-1 sm:text-[10.5px]">
                {card.badge}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
});
