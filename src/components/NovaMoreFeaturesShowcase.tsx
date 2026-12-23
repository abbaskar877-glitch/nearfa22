import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Blocks,
  BookMarked,
  Building2,
  ChevronLeft,
  ChevronRight,
  Film,
  GraduationCap,
  Headphones,
  Keyboard,
  Lock,
  MapPin,
  PenLine,
  Puzzle,
  Sparkles,
  Stethoscope,
  Ticket,
} from "lucide-react";
import { Link } from "react-router-dom";
import { assetUrl } from "../lib/assetUrl";
import { useAuth } from "../lib/auth";
import { isDeveloperAdmin, useNirPassVisibility } from "../lib/communityStories";
import { useLevelProgress } from "../lib/levelSystem";
import {
  getFeatureRuleForPath,
  getRequiredLevelForPath,
  isRuleUnlockedWithOverrides,
  useUserFeatureOverrides,
} from "../lib/levelUnlocks";
import { usePrefs } from "../lib/prefs";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";
import { TileIcon3D } from "./Icon3D";
import { ConversationsGrowthShowcase } from "./ConversationsGrowthShowcase";
import { LeaderboardGaugeCard } from "./LeaderboardGaugeCard";

export interface NovaMoreFeaturesShowcaseProps {
  nirPassTier: number;
  nirPassClaimable: number;
  isEnglishLang: boolean;
  reduceMotion: boolean;
}

const TIMELINE_FEATURES = [
  {
    num: "01",
    to: "/sentence-builder",
    title: "مصنع الجمل وأدوات الربط",
    titleEn: "Sentence Builder",
    sub: "فاعل + فعل + أداة ربط • 1,800 جملة",
    subEn: "Subject + verb + connector • 1,800 sentences",
    Icon: Puzzle,
  },
  {
    num: "02",
    to: "/cartoons",
    title: "المقاطع الكرتونية",
    titleEn: "Cartoon Clips",
    sub: "مشاهد مترجمة وحوار تفاعلي",
    subEn: "Subtitled scenes & interactive dialogue",
    Icon: Film,
  },
  {
    num: "03",
    to: "/dictation",
    title: "إملاء الجمل",
    titleEn: "Sentence Dictation",
    sub: "استمع واكتب الجمل مع تصحيح فوري",
    subEn: "Listen & type sentences with instant checks",
    Icon: Headphones,
  },
  {
    num: "04",
    to: "/spelling",
    title: "التدريب على الإملاء",
    titleEn: "Spelling Practice",
    sub: "اكتب باليد أو اللوحة مع تصحيح فوري",
    subEn: "Write by hand or keyboard with instant checks",
    Icon: Keyboard,
  },
  {
    num: "05",
    to: "/grammar",
    title: "القواعد الشاملة",
    titleEn: "Complete Grammar",
    sub: "شرح مبسّط للقواعد والأزمنة • A1–C2",
    subEn: "Clear grammar & tenses guide • A1–C2",
    Icon: BookMarked,
  },
] as const;

const S_CURVE_FEATURES = [
  {
    num: "01",
    to: "/kids",
    title: "علّم طفلك",
    titleEn: "Teach Your Child",
    sub: "حروف، كلمات، رسم وقصص مصوّرة للأطفال",
    subEn: "Letters, words, drawing & kids' picture stories",
    side: "left" as const,
    dark: false,
    Icon: Blocks,
  },
  {
    num: "02",
    to: "/nir-pass",
    title: "نير باس المجاني",
    titleEn: "Free Nir Pass",
    sub: "30 محطة ومهام يومية تفتح لك هدايا وتخصيصات مجانية",
    subEn: "30 milestones & daily quests unlocking free rewards",
    side: "right" as const,
    dark: true,
    Icon: Ticket,
  },
  {
    num: "03",
    to: "/confusables",
    title: "المتشابهات والفروقات",
    titleEn: "Confusables & Differences",
    sub: "أدق الفروقات في المعنى والنطق والإملاء",
    subEn: "Subtle differences in meaning, speech & spelling",
    side: "left" as const,
    dark: false,
    iconType: "venn" as const,
  },
  {
    num: "04",
    to: "/specialties",
    title: "التخصصات المهنية",
    titleEn: "Professional Specialties",
    sub: "طب • هندسة • تقنية • أعمال • علوم وقانون",
    subEn: "Medicine • Engineering • Tech • Business • Law",
    side: "right" as const,
    dark: true,
    Icon: Stethoscope,
  },
  {
    num: "05",
    to: "/places",
    title: "مفردات الأماكن",
    titleEn: "Vocabulary of Places",
    sub: "المطار، المطعم، المستشفى، وأكثر من 20 مكاناً",
    subEn: "Airport, restaurant, hospital & 20+ real places",
    side: "left" as const,
    dark: false,
    Icon: MapPin,
    SecondaryIcon: Building2,
  },
] as const;

const CARTOON_BRANCHES = [
  { to: "/level-zero", label: "المستوى صفر", labelEn: "Level Zero", Icon: AwardZeroIcon },
  { to: "/tracing", label: "تدريب الكتابة", labelEn: "Writing", Icon: PenLine },
  { to: "/kids", label: "علّم طفلك", labelEn: "For Kids", Icon: Sparkles },
] as const;

function AwardZeroIcon({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-lg border border-[#9E6E46]/45 bg-[#EFE6D3] font-display text-[11px] font-black text-[#4A3222]",
        className,
      )}
    >
      0
    </span>
  );
}

function SCurveBadgeIcon({ item }: { item: (typeof S_CURVE_FEATURES)[number] }) {
  if ("iconType" in item && item.iconType === "venn") {
    return (
      <svg aria-hidden="true" viewBox="0 0 64 40" className="size-10 text-[#3B2518]">
        <circle cx="24" cy="20" r="14" fill="none" stroke="#3B2518" strokeWidth="2.4" />
        <circle cx="40" cy="20" r="14" fill="none" stroke="#3B2518" strokeWidth="2.4" />
        <ellipse cx="32" cy="20" rx="6" ry="11" fill="#C9A27C" fillOpacity="0.6" stroke="#9E6E46" strokeWidth="1" />
      </svg>
    );
  }
  if (!("Icon" in item)) return null;
  const Icon = item.Icon;
  return (
    <div className="flex items-center justify-center gap-0.5 text-[#3B2518]">
      <Icon className={cn("size-7", item.dark ? "text-[#3B2518]" : "text-[#4A3222]")} strokeWidth={1.9} />
      {"SecondaryIcon" in item && item.SecondaryIcon && (
        <item.SecondaryIcon className="size-5 text-[#9E6E46]" strokeWidth={1.8} />
      )}
    </div>
  );
}

export const NovaMoreFeaturesShowcase = React.memo(function NovaMoreFeaturesShowcase({
  nirPassTier,
  nirPassClaimable,
  isEnglishLang,
  reduceMotion,
}: NovaMoreFeaturesShowcaseProps) {
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const { level } = useLevelProgress();
  const featureOverrides = useUserFeatureOverrides();
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const { visible: showNirPass } = useNirPassVisibility(user);
  const isLockedPath = (to: string) => {
    if (isDev) return false;
    const rule = getFeatureRuleForPath(to);
    return !isRuleUnlockedWithOverrides(rule?.id ?? null, level, rule?.requiredLevel ?? 1, featureOverrides);
  };
  const TimelineChevron = isAr ? ChevronLeft : ChevronRight;
  const hoverPrefetch = (to: string) => ({
    onMouseEnter: () => prefetchRoute(to),
    onTouchStart: () => prefetchRoute(to),
  });

  return (
    <section
      aria-label="مميزات التطبيق"
      style={{ "--stagger-idx": 9 } as React.CSSProperties}
      className="stagger-in space-y-8 border-t border-[#9E6E46]/25 pt-6"
    >
      {/* =================================================================== */}
      {/* 1. CARTOON CLIPS HERO BANNER + 3 BRANCHES (Exact Attached Artwork)  */}
      {/* =================================================================== */}
      <div>
        <Link
          to="/cartoons"
          {...hoverPrefetch("/cartoons")}
          aria-label={isAr ? "المقاطع الكرتونية - شاهد الآن" : "Cartoon Clips - Watch now"}
          className="group relative block w-full overflow-hidden rounded-[22px] border border-[#4A3222]/55 bg-[#F7F1E3] shadow-[0_14px_30px_-18px_rgba(59,37,24,0.34)] transition duration-200 hover:-translate-y-0.5 hover:border-[#9E6E46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E6E46]"
        >
          {/* Exact user-supplied artwork cropped cleanly to the main card with zero modification */}
          <svg
            viewBox="118 176 2064 930"
            className="block h-auto w-full transition-transform duration-300 group-hover:scale-[1.012]"
            role="img"
            aria-label={
              isAr
                ? "المقاطع الكرتونية - تعلّم اللغة من خلال الرسوم المتحركة والقصص المصورة"
                : "Cartoon Clips - Learn through animated stories and dialogues"
            }
          >
            <image
              href={assetUrl("/assets/aistudio/1797782260611_9653e829.jpg")}
              x="0"
              y="0"
              width="2304"
              height="1728"
              preserveAspectRatio="none"
            />
          </svg>
          {!isAr && (
            <div
              dir="ltr"
              className="pointer-events-none absolute inset-y-0 right-0 flex w-[47%] flex-col items-start justify-center bg-gradient-to-l from-[#F7F1E3] via-[#F7F1E3] to-[#F7F1E3]/92 px-3.5 py-2 text-left sm:px-6"
            >
              <span className="rounded-full border border-[#9E6E46]/35 bg-[#EFE6D3] px-2 py-0.5 text-[8.5px] font-bold tracking-wide text-[#755B4A] sm:text-[10px]">
                Visual Path · Cartoons
              </span>
              <h3 className="mt-1 font-display text-[17px] font-black leading-tight text-[#3B2518] sm:text-[24px]">
                Cartoon Clips
              </h3>
              <p className="mt-1 text-[10px] font-medium leading-snug text-[#6F5544] sm:text-[12.5px]">
                Learn through animated scenes &amp; dialogues
              </p>
              <span className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#4A3222] px-3 py-1 text-[10px] font-extrabold text-[#FAF6EE] shadow-xs sm:px-4 sm:py-1.5 sm:text-[12px]">
                <span>Watch now</span>
                <ArrowRight className="size-3" />
              </span>
            </div>
          )}
        </Link>

        {/* Live Branching Curved Connector down to 3 Interactive Links */}
        <div className="px-1 sm:px-2">
          <svg
            aria-hidden="true"
            viewBox="0 0 360 34"
            preserveAspectRatio="none"
            className="pointer-events-none block h-[26px] w-full sm:h-[32px]"
          >
            <path d="M 180 0 L 180 34" fill="none" stroke="#4A3222" strokeOpacity="0.72" strokeWidth="2" />
            <path
              d="M 180 2 C 180 16, 200 16, 244 16 L 280 16 C 296 16, 300 22, 300 34"
              fill="none"
              stroke="#4A3222"
              strokeOpacity="0.72"
              strokeWidth="2"
            />
            <path
              d="M 180 2 C 180 16, 160 16, 116 16 L 80 16 C 64 16, 60 22, 60 34"
              fill="none"
              stroke="#4A3222"
              strokeOpacity="0.72"
              strokeWidth="2"
            />
          </svg>

          <div dir={isAr ? "rtl" : "ltr"} className="grid grid-cols-3 gap-2 sm:gap-3">
            {CARTOON_BRANCHES.map(({ to, label, labelEn, Icon }) => {
              const locked = isLockedPath(to);
              const reqLv = getRequiredLevelForPath(to);
              return (
                <Link
                  key={to}
                  to={to}
                  {...hoverPrefetch(to)}
                  className={cn(
                    "group flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-[16px] border-[1.5px] px-1.5 py-2 text-center transition duration-200 hover:-translate-y-0.5 active:scale-[0.97] sm:min-h-[60px] sm:flex-row sm:gap-2 sm:px-2.5",
                    locked
                      ? "border-[#94A0AD]/75 bg-[#ECEFF2] text-[#52606D] shadow-none hover:border-[#64748B]"
                      : "border-[#4A3222]/80 bg-[#F7F1E3] text-[#3B2518] shadow-[0_6px_14px_-10px_rgba(59,37,24,0.34),inset_0_0_0_1.5px_rgba(158,110,70,0.16)] hover:border-[#9E6E46] hover:bg-[#FAF6EE]",
                  )}
                >
                  {locked ? (
                    <span className="grid size-6 shrink-0 place-items-center rounded-lg border border-[#94A0AD]/70 bg-[#DCE1E7] text-[#475569]">
                      <Lock className="size-3.5" strokeWidth={2.2} />
                    </span>
                  ) : to === "/level-zero" ? (
                    <AwardZeroIcon />
                  ) : (
                    <span className="grid size-6 shrink-0 place-items-center rounded-lg border border-[#9E6E46]/35 bg-[#EFE6D3] text-[#4A3222]">
                      <Icon className="size-3.5" strokeWidth={2.1} />
                    </span>
                  )}
                  <span
                    className={cn(
                      "max-w-full truncate font-display text-[11px] font-extrabold leading-tight sm:text-[13.5px]",
                      locked ? "text-[#475569]" : "text-[#3B2518]",
                    )}
                  >
                    {isAr ? label : labelEn}
                    {locked && (
                      <span className="block text-[9px] font-bold text-[#64748B]">
                        {isAr ? `مستوى ${reqLv}` : `Lv ${reqLv}`}
                      </span>
                    )}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* 2. MAIN 5 CORE FEATURES VERTICAL TIMELINE (Image 2 Exact Layout)    */}
      {/* =================================================================== */}
      <div className="relative">
        <div className="mb-3.5 flex items-end justify-between gap-2 px-0.5">
          <div>
            <h2 className="font-display text-[17px] font-extrabold text-[#3B2518] sm:text-[19px]">
              {isAr ? "أقسام التعلّم الأساسية" : "Core Learning Sections"}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-[#755B4A]">
              {isAr
                ? "خمس محطات رئيسية مرتّبة لإتقان اللغة عملياً"
                : "Five structured stations to master the language"}
            </p>
          </div>
          <span className="font-mono text-[11px] font-bold text-[#9E6E46]">01 – 05</span>
        </div>

        <div className="relative space-y-3.5 py-2">
          {/* Continuous Vertical Bronze Timeline Spine with Cap Dots */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 start-[22px] w-[3px] -translate-x-1/2 rounded-full bg-[#9E6E46] sm:start-[26px]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 start-[22px] size-3.5 -translate-x-1/2 rounded-full bg-[#9E6E46] sm:start-[26px]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-1 start-[22px] size-3.5 -translate-x-1/2 rounded-full bg-[#9E6E46] sm:start-[26px]"
          />

          {TIMELINE_FEATURES.map(({ num, to, title, titleEn, sub, subEn, Icon }) => {
            const locked = isLockedPath(to);
            const reqLv = getRequiredLevelForPath(to);
            return (
              <Link
                key={num}
                to={to}
                {...hoverPrefetch(to)}
                className="group relative flex items-center gap-2.5 sm:gap-4"
              >
                {/* Numbered Ring Node */}
                <span
                  className={cn(
                    "relative z-10 grid size-11 shrink-0 place-items-center rounded-full border-2 font-display text-[14px] font-black transition group-hover:scale-105 sm:size-[52px] sm:text-[16px]",
                    locked
                      ? "border-[#94A0AD] bg-[#ECEFF2] text-[#64748B]"
                      : "border-[#9E6E46] bg-[#FAF6EE] text-[#3B2518] shadow-[0_6px_14px_-6px_rgba(59,37,24,0.28)] group-hover:border-[#4A3222]",
                  )}
                >
                  {num}
                </span>

                {/* Circular Embossed Icon Medallion */}
                <span
                  className={cn(
                    "relative z-10 grid size-12 shrink-0 place-items-center rounded-full border-[2.5px] transition group-hover:scale-105 sm:size-[58px]",
                    locked
                      ? "border-[#94A0AD] bg-[#E3E7EC] text-[#475569] shadow-[inset_0_0_0_4px_#F4F6F8]"
                      : "border-[#9E6E46] bg-[#F7F1E3] text-[#3B2518] shadow-[0_8px_18px_-8px_rgba(59,37,24,0.28),inset_0_0_0_4px_#FAF6EE] group-hover:text-[#9E6E46]",
                  )}
                >
                  {locked ? (
                    <Lock className="size-5 text-[#475569]" strokeWidth={2.2} />
                  ) : (
                    <Icon className="size-5 sm:size-6" strokeWidth={1.9} />
                  )}
                </span>

                {/* Rounded Pill Card with Signature Start-End C-Arc */}
                <div
                  className={cn(
                    "relative min-w-0 flex-1 overflow-hidden rounded-[999px] px-5 py-3.5 transition duration-200 group-hover:-translate-y-0.5 sm:px-6 sm:py-4",
                    locked
                      ? "bg-[#ECEFF2] shadow-none"
                      : "bg-[#F7F1E3] shadow-[0_10px_22px_-14px_rgba(59,37,24,0.26)] group-hover:bg-[#FAF6EE]",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute inset-y-0 start-0 w-[62%] rounded-s-[999px] border-s-[4px] border-t-[2.5px] border-b-[2.5px] transition-all duration-200",
                      locked
                        ? "border-[#94A0AD]/70"
                        : "border-[#9E6E46]/85 group-hover:border-[#4A3222]",
                    )}
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3
                        className={cn(
                          "truncate font-display text-[15px] font-extrabold sm:text-[17.5px]",
                          locked ? "text-[#475569]" : "text-[#3B2518]",
                        )}
                      >
                        {isAr ? title : titleEn}
                      </h3>
                      <p
                        className={cn(
                          "mt-0.5 truncate text-[11px] font-medium sm:text-[12.5px]",
                          locked ? "text-[#64748B]" : "text-[#755B4A]",
                        )}
                      >
                        {locked
                          ? isAr
                            ? `مغلق · يُفتح في المستوى ${reqLv}`
                            : `Locked · Level ${reqLv}`
                          : isAr
                            ? sub
                            : subEn}
                      </p>
                    </div>
                    {locked ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#94A0AD]/70 bg-[#DCE1E7] px-2 py-0.5 text-[10px] font-extrabold text-[#475569] tabular-nums">
                        <Lock className="size-3" />
                        <span>{reqLv}</span>
                      </span>
                    ) : (
                      <TimelineChevron className="size-4 shrink-0 text-[#9E6E46] transition group-hover:text-[#3B2518]" />
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* 3. مزايا ومميزات إضافية — WINDING S-CURVE ROADMAP (Image 3 Exact)   */}
      {/* =================================================================== */}
      <div className="relative overflow-hidden rounded-[26px] border border-[#9E6E46]/25 bg-[#FAF6EE] px-2 py-5 sm:px-4">
        <div className="mb-5 flex items-center justify-center gap-2 text-center">
          <Sparkles className="size-4 text-[#C99B63]" />
          <h2 className="font-display text-[19px] font-black text-[#3B2518] sm:text-[22px]">
            {isAr ? "مزايا ومميزات إضافية" : "Extra Learning Features"}
          </h2>
          <Sparkles className="size-4 text-[#C99B63]" />
        </div>

        <div className="space-y-4">
          {S_CURVE_FEATURES.filter((item) => showNirPass || item.to !== "/nir-pass").map((item) => {
            const isLeft = item.side === "left";
            const locked = isLockedPath(item.to);
            const reqLv = getRequiredLevelForPath(item.to);
            return (
              <Link
                key={item.num}
                to={item.to}
                {...hoverPrefetch(item.to)}
                className={cn(
                  "group relative flex items-center gap-2.5 sm:gap-4",
                  isLeft ? "flex-row-reverse" : "flex-row",
                )}
              >
                {/* Circular Emblem Wrapped by Thick Alternating C-Arc */}
                <div className="relative grid size-[76px] shrink-0 place-items-center sm:size-[90px]">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 100 100"
                    className="pointer-events-none absolute inset-0 size-full"
                  >
                    <path
                      d={
                        isLeft
                          ? "M 50 6 A 44 44 0 1 0 50 94"
                          : "M 50 6 A 44 44 0 1 1 50 94"
                      }
                      fill="none"
                      stroke={locked ? "#94A0AD" : item.dark ? "#3B2518" : "#9E6E46"}
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div
                    className={cn(
                      "relative z-10 grid size-[56px] place-items-center rounded-full border-2 transition duration-200 group-hover:scale-105 sm:size-[66px]",
                      locked
                        ? "border-[#94A0AD] bg-[#E3E7EC]"
                        : item.dark
                          ? "border-[#C99B63] bg-[#FAF6EE] shadow-[0_8px_18px_-8px_rgba(59,37,24,0.3)]"
                          : "border-[#9E6E46] bg-[#FAF6EE] shadow-[0_8px_18px_-8px_rgba(59,37,24,0.3)]",
                    )}
                  >
                    {locked ? (
                      <Lock className="size-6 text-[#475569]" strokeWidth={2.2} />
                    ) : (
                      <SCurveBadgeIcon item={item} />
                    )}
                  </div>
                </div>

                {/* Alternating Pointed Ribbon Banner */}
                <div
                  className={cn(
                    "relative min-w-0 flex-1 rounded-[18px] px-4 py-3.5 transition duration-200 group-hover:-translate-y-0.5 sm:px-5 sm:py-4",
                    locked
                      ? "border border-[#94A0AD]/75 bg-[#ECEFF2] text-[#475569] shadow-none"
                      : item.dark
                        ? "border border-[#9E6E46]/45 bg-gradient-to-l from-[#3B2518] to-[#4A301F] text-[#FAF6EE] shadow-[0_10px_24px_-16px_rgba(59,37,24,0.32)]"
                        : "border border-[#9E6E46]/45 bg-[#F7F1E3] text-[#3B2518] shadow-[0_10px_24px_-16px_rgba(59,37,24,0.32)]",
                    isLeft ? "text-start" : "text-end",
                  )}
                >
                  <span
                    dir="ltr"
                    className={cn(
                      "inline-flex items-center gap-1 font-mono text-[11px] font-extrabold",
                      locked
                        ? "text-[#64748B]"
                        : item.dark
                          ? "text-[#F1CFA0]"
                          : "text-[#9E6E46]",
                    )}
                  >
                    <span>•</span>
                    <span>{item.num}</span>
                  </span>
                  <h3
                    className={cn(
                      "mt-0.5 font-display text-[15px] font-extrabold sm:text-[17px]",
                      locked
                        ? "text-[#475569]"
                        : item.dark
                          ? "text-[#FAF6EE]"
                          : "text-[#3B2518]",
                    )}
                  >
                    {isAr ? item.title : item.titleEn}
                  </h3>
                  <p
                    className={cn(
                      "mt-0.5 text-[11px] leading-relaxed sm:text-[12px]",
                      locked
                        ? "font-semibold text-[#64748B]"
                        : item.dark
                          ? "text-[#E9D7C2]/90"
                          : "text-[#755B4A]",
                    )}
                  >
                    {locked
                      ? isAr
                        ? `مغلق · يُفتح في المستوى ${reqLv}`
                        : `Locked · Unlocks at Level ${reqLv}`
                      : isAr
                        ? item.sub
                        : item.subEn}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* 4. NIR PASS SEASON 1 BANNER (Developer & Dev Environment Only)      */}
      {/* =================================================================== */}
      {showNirPass && (
        <Link
          to="/nir-pass"
          {...hoverPrefetch("/nir-pass")}
          aria-label="الموسم الأول - نير باس المجاني"
          className="group relative block overflow-hidden rounded-[22px] border border-[#C99B63]/65 bg-[#3B2518] shadow-[0_18px_36px_-18px_rgba(59,37,24,0.48)] transition duration-200 hover:-translate-y-0.5 hover:border-[#E5CB8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E6E46]"
        >
          <img
            src={assetUrl("/assets/aistudio/1797797604019_99c51323.jpg")}
            alt="الموسم الأول - نير باس المجاني"
            className="block h-auto w-full transition-transform duration-300 group-hover:scale-[1.015]"
            loading="lazy"
          />

          {/* Subtle live badge only when the user has unlocked progress or claimable rewards */}
          {(nirPassTier > 0 || nirPassClaimable > 0) && (
            <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#F1CFA0]/65 bg-[#2A180E]/88 px-2.5 py-1 text-[10.5px] font-extrabold text-[#F4D3A3] backdrop-blur-sm">
              {nirPassClaimable > 0 ? (
                <span>{nirPassClaimable} جائزة جاهزة</span>
              ) : (
                <span dir="ltr" className="font-mono tabular-nums">
                  {nirPassTier}/30
                </span>
              )}
            </div>
          )}
        </Link>
      )}

      {/* =================================================================== */}
      {/* 5. LEADERBOARD PREVIEW CARD + CURVED GAUGE DIAL (Image 6 Exact)     */}
      {/* =================================================================== */}
      <LeaderboardGaugeCard reduceMotion={reduceMotion} />

      {/* =================================================================== */}
      {/* 6. Conversations & Continuous Growth (Image 2 Exact Layout)         */}
      {/* =================================================================== */}
      <ConversationsGrowthShowcase />

      {/* =================================================================== */}
      {/* 7. Remaining Quick-Access Sections (Not Yet Custom-Designed)        */}
      {/* =================================================================== */}
      <div className="space-y-3 pt-1">
        <h3 className="px-1 font-display text-[14px] font-extrabold text-[#4A3222]">
          أقسام أخرى
        </h3>
        <EventsProtectedQuickGrid hoverPrefetch={hoverPrefetch} />

        {isEnglishLang && (
          <Link
            to="/school"
            {...hoverPrefetch("/school")}
            className="group flex min-h-[68px] items-center justify-between gap-3 rounded-[20px] border border-[#9E6E46]/45 bg-[#F7F1E3] px-4 py-3 text-[#3B2518] transition hover:-translate-y-0.5 hover:border-[#4A3222] hover:bg-[#FAF6EE]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EFE6D3] text-[#4A3222]">
                <GraduationCap className="size-5" />
              </span>
              <div className="min-w-0">
                <h4 className="truncate font-display text-[14.5px] font-extrabold">
                  المناهج الدراسية العربية
                </h4>
                <p className="mt-0.5 truncate text-[11px] text-[#755B4A]">
                  22 دولة عربية · ابتدائي، متوسط، إعدادي
                </p>
              </div>
            </div>
            <ArrowLeft className="size-4 shrink-0 text-[#9E6E46] transition group-hover:-translate-x-1" />
          </Link>
        )}
      </div>
    </section>
  );
});

function EventsProtectedQuickGrid({
  hoverPrefetch,
}: {
  hoverPrefetch: (to: string) => {
    onMouseEnter: () => void;
    onTouchStart: () => void;
  };
}) {
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const items = [
    {
      to: "/dictation",
      title: "إملاء الجمل السريع",
      sub: "استمع واكتب بالسرعة الطبيعية",
      icon: "dictation" as const,
    },
    ...(isDev
      ? [
          {
            to: "/events",
            title: "الفعاليات والمكافآت",
            sub: "تحديات وأوسمة موسمية",
            icon: "events" as const,
          },
        ]
      : []),
  ];

  return (
    <div className={cn("grid gap-2.5", items.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          {...hoverPrefetch(item.to)}
          className="group flex min-h-[70px] items-center gap-2.5 rounded-[18px] border border-[#9E6E46]/32 bg-[#F7F1E3] p-3 text-[#3B2518] transition hover:-translate-y-0.5 hover:border-[#9E6E46]/70 hover:bg-[#FAF6EE] active:scale-[0.98]"
        >
          <TileIcon3D name={item.icon} size="sm" />
          <div className="min-w-0">
            <h4 className="truncate font-display text-[12.5px] font-extrabold text-[#3B2518]">
              {item.title}
            </h4>
            <p className="mt-0.5 truncate text-[10.5px] text-[#755B4A]">{item.sub}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

