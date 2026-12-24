import React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { assetUrl } from "../lib/assetUrl";
import { usePrefs } from "../lib/prefs";
import { prefetchRoute } from "../lib/routePrefetch";
import { HowToUseButton } from "./SectionHowToUseGuide";

export interface CorePathStepsCardProps {
  placementCefr?: string | null;
}

const IMAGE_SRC = assetUrl("/assets/aistudio/1797852086793_43bd0a68.jpg");
const IMAGE_W = 2688;
const IMAGE_H = 1512;

interface StepCardDef {
  to: string;
  title: string;
  sub: string;
  badge: string;
  viewBox: string;
  label: string;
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
          viewBox: "1939 561 371 361",
          label: "بوصلة تحديد المستوى",
        },
        {
          to: "/survival",
          title: "جمل يومية مهمة",
          sub: "1,000 عبارة أساسية",
          badge: "تحدث بثقة",
          viewBox: "1185 568 319 330",
          label: "لفافة الجمل اليومية",
        },
        {
          to: "/learn/vocab",
          title: "مفردات المسار",
          sub: "بطاقات المراحل",
          badge: "كلمات شاملة",
          viewBox: "394 561 335 350",
          label: "بطاقات مفردات المسار",
        },
      ]
    : [
        {
          to: "/placement",
          title: "Placement Test",
          sub: placementCefr ? `Your level: ${placementCefr}` : "Find level A1–C2",
          badge: "Test now",
          viewBox: "1939 561 371 361",
          label: "Placement test compass",
        },
        {
          to: "/survival",
          title: "Daily Phrases",
          sub: "1,000 essential phrases",
          badge: "Speak clearly",
          viewBox: "1185 568 319 330",
          label: "Daily phrases scroll",
        },
        {
          to: "/learn/vocab",
          title: "Path Vocabulary",
          sub: "Stage flashcards",
          badge: "Core words",
          viewBox: "394 561 335 350",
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
      {/* Header row */}
      <div className="flex items-center justify-between gap-2 pb-3 sm:pb-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <svg
            viewBox="0 0 36 36"
            className="size-6 shrink-0 sm:size-7"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="coreCompassGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#D7B284" />
                <stop offset="100%" stopColor="#8A5A34" />
              </linearGradient>
            </defs>
            <circle
              cx="18"
              cy="18"
              r="11.5"
              fill="none"
              stroke="url(#coreCompassGold)"
              strokeWidth="1.5"
            />
            <polygon
              points="18,3 20.6,15.4 33,18 20.6,20.6 18,33 15.4,20.6 3,18 15.4,15.4"
              fill="url(#coreCompassGold)"
            />
            <polygon
              points="18,8.5 19.6,16.4 27.5,18 19.6,19.6 18,27.5 16.4,19.6 8.5,18 16.4,16.4"
              fill="#FAF6EE"
              opacity="0.72"
            />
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

      {/* Hairline divider */}
      <div className="mb-3.5 h-px w-full bg-gradient-to-l from-transparent via-[#9E6E46]/30 to-transparent sm:mb-4" />

      {/* 3 interactive step cards */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3.5">
        {cards.map((card) => (
          <Link
            key={card.to}
            to={card.to}
            {...hoverPrefetch(card.to)}
            className="group relative flex flex-col items-center justify-between overflow-hidden rounded-[18px] border border-[#9E6E46]/45 bg-[#FBF5E8] px-1.5 py-3 text-center shadow-[inset_0_0_24px_rgba(201,155,99,0.16),0_6px_14px_-12px_rgba(59,37,24,0.35)] transition duration-200 hover:-translate-y-0.5 hover:border-[#4A3222]/75 hover:bg-[#FDF9F1] active:scale-[0.98] sm:rounded-[22px] sm:px-3 sm:py-4"
          >
            {/* Subtle warm inner edge vignette matching the reference */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(circle_at_50%_0%,rgba(215,178,132,0.18),transparent_58%)]"
            />

            {/* Exact cropped illustration from the user's attached image */}
            <div className="relative mb-2 flex h-[64px] w-[64px] items-center justify-center sm:mb-2.5 sm:h-[96px] sm:w-[96px]">
              <svg
                viewBox={card.viewBox}
                role="img"
                aria-label={card.label}
                className="h-full w-full mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
                preserveAspectRatio="xMidYMid meet"
              >
                <image
                  href={IMAGE_SRC}
                  width={IMAGE_W}
                  height={IMAGE_H}
                  preserveAspectRatio="none"
                />
              </svg>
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
