import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { readMedProgress } from "../lib/activeSpecialty";
import { oxfordLevelsQuery, useOxfordProgress } from "../lib/oxfordData";
import { getTotalPathStars, usePathProgress } from "../lib/path";
import { medicalSpecialtiesQuery, storiesQuery } from "../lib/queries";
import { prefetchRoute } from "../lib/routePrefetch";
import { useStoryPathState } from "../lib/storyPath";
import { cn } from "../lib/utils";

import { getExamsForLanguage, getFlagshipExamForLanguage } from "../data/exams/catalog";
import { getTotalExamStars, readExamProgress } from "../data/exams/progress";
import { useIeltsProgress } from "../data/ielts/progress";
import {
  getListenAnalyzeAnalytics,
  useListenAnalyzeProgress,
} from "../data/listenAnalyze/progress";
import { useKidsPathProgress } from "../data/kidsPath/progress";
import { KIDS_PATH_TOTAL_STAGES } from "../data/kidsPath/generator";
import { KIDS_WORLD_IMAGES } from "../data/kidsPath/worldImages";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { canUseExamPaths, usePrefs } from "../lib/prefs";
import { assetUrl } from "../lib/assetUrl";

const SATURN_CARD_BG = assetUrl("/assets/aistudio/1798474237910_ac913c58.jpg");

interface CosmicPathCardSpec {
  id: string;
  title: string;
  cta: string;
  to: string;
  current: number;
  total: number;
  unitLabel: string;
  starsEarned: number;
  maxStars: number;
  useRatioDisplay?: boolean;
  customBg?: string;
}

function AnimatedSaturnBackdrop({ index, customBg }: { index: number; customBg?: string }) {
  const delaySec = -(index * 2.3);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#1D0F07]"
      style={{ contain: "strict" }}
    >
      <img
        src={customBg || SATURN_CARD_BG}
        alt=""
        loading={index < 2 ? "eager" : "lazy"}
        decoding="async"
        className={cn(
          "size-full opacity-90",
          customBg ? "object-cover object-center" : "saturn-drift-img object-cover object-right",
        )}
        style={customBg ? undefined : { animationDelay: `${delaySec}s` }}
      />
      {/* Diagonal golden ring glint sweeping effortlessly across Saturn */}
      <div
        className="saturn-ring-glint pointer-events-none absolute -top-1/2 right-[4%] h-[200%] w-28"
        style={{ animationDelay: `${delaySec - 1.5}s` }}
      />
      {/* Two weightless GPU-composited orbital light motes */}
      <span
        className="saturn-mote pointer-events-none absolute right-[16%] top-[24%] size-1.5 rounded-full bg-[#FDE8B0]"
        style={{ animationDelay: `${delaySec}s` }}
      />
      <span
        className="saturn-mote pointer-events-none absolute right-[34%] bottom-[26%] size-1 rounded-full bg-[#F5C978]"
        style={{ animationDelay: `${delaySec - 3.1}s` }}
      />
      {/* Translucent frosted smoky vignette behind left text column for crystal depth & readability */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[72%] bg-[linear-gradient(90deg,rgba(14,18,28,0.84)_0%,rgba(20,14,10,0.56)_58%,rgba(20,10,4,0)_100%)]" />
      {/* Crystal specular diagonal glass reflection overlay */}
      <div className="glass-path-sheen pointer-events-none absolute inset-0" />
    </div>
  );
}

export function CosmicPathsShowcase({
  className,
  showSectionHeading = false,
}: {
  className?: string;
  showSectionHeading?: boolean;
}) {
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const uiLang = prefs.uiLang || "ar";

  const oxford = useOxfordProgress(lang);
  const { progress: pathProgress } = usePathProgress(lang);
  const { progressByStory, unlockedSet } = useStoryPathState(lang);
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);
  const ielts = useIeltsProgress(user?.id);
  const kidsPath = useKidsPathProgress(lang, user?.id);
  const listenAnalyze = useListenAnalyzeProgress(user?.id);
  const laStats = useMemo(
    () => getListenAnalyzeAnalytics(listenAnalyze.progress, lang),
    [listenAnalyze.progress, lang],
  );

  const oxfordMeta = useQuery(oxfordLevelsQuery());
  const storiesMeta = useQuery({
    ...storiesQuery(lang, -1, "", uiLang),
    staleTime: 10 * 60 * 1000,
  });
  const specialtiesMeta = useQuery({
    ...medicalSpecialtiesQuery("all", lang, uiLang),
    staleTime: 10 * 60 * 1000,
  });

  const learnCompleted = useMemo(() => {
    const doneKeys = Object.keys(pathProgress.done ?? {});
    const starKeys = Object.keys(pathProgress.stars ?? {});
    return new Set([...doneKeys, ...starKeys]).size;
  }, [pathProgress.done, pathProgress.stars]);

  const learnStars = useMemo(() => getTotalPathStars(pathProgress), [pathProgress]);

  const storiesCompleted = useMemo(
    () => Math.max(Object.keys(progressByStory ?? {}).length, 0),
    [progressByStory],
  );

  const specialtiesCompleted = useMemo(() => {
    const map = readMedProgress(lang);
    return Object.keys(map).length;
  }, [lang]);

  const oxfordTotal = oxfordMeta.data?.totalUnits || 1000;
  const learnTotal = 936;
  const storiesTotal = Math.max(
    storiesMeta.data?.length || 0,
    unlockedSet.size,
    storiesCompleted,
    100,
  );
  const specialtiesTotal = useMemo(() => {
    const list = specialtiesMeta.data ?? [];
    if (!list.length) return 300;
    return list.length;
  }, [specialtiesMeta.data]);

  const flagshipCert = useMemo(() => getFlagshipExamForLanguage(lang), [lang]);
  const langCertsCount = useMemo(() => getExamsForLanguage(lang).length, [lang]);
  const isEnglishFlagship = flagshipCert.id === "en-ielts";
  const flagshipState = useMemo(
    () => (isEnglishFlagship ? null : readExamProgress(flagshipCert.id, user?.id)),
    [isEnglishFlagship, flagshipCert.id, user?.id],
  );

  const flagshipCard: CosmicPathCardSpec = isEnglishFlagship
    ? {
        id: "ielts",
        title: "مسار IELTS الاحترافي",
        cta: "ابدأ المسار",
        to: "/ielts-mastery",
        current: Math.min(ielts.completedCount, ielts.totalStages),
        total: ielts.totalStages,
        unitLabel: "المرحلة",
        starsEarned: ielts.totalStars,
        maxStars: ielts.totalStages * 3,
        useRatioDisplay: true,
      }
    : {
        id: `exam-${flagshipCert.id}`,
        title:
          flagshipCert.id === "zh-hsk"
            ? "مسار HSK (1–9) الصيني"
            : `مسار ${flagshipCert.shortName} الدولي`,
        cta: "ابدأ الشهادة",
        to: `/exam-mastery/${flagshipCert.id}`,
        current: Math.min(flagshipState?.completedStages.length ?? 0, flagshipCert.totalStages),
        total: flagshipCert.totalStages,
        unitLabel: "المرحلة",
        starsEarned: flagshipState ? getTotalExamStars(flagshipState) : 0,
        maxStars: flagshipCert.totalStages * 3,
        useRatioDisplay: true,
      };

  const examsHubCard: CosmicPathCardSpec = {
    id: "exams-hub",
    title:
      lang === "zh"
        ? "الشهادات الصينية الدولية"
        : lang === "en" || lang === "en-gb"
          ? "الشهادات الدولية للغة"
          : "بوابة الشهادات الدولية",
    cta: `استكشف (${langCertsCount})`,
    to: `/exams?lang=${encodeURIComponent(lang)}`,
    current: Math.min(flagshipCard.current, flagshipCard.total),
    total: flagshipCard.total,
    unitLabel: "شهادات",
    starsEarned: flagshipCard.starsEarned,
    maxStars: flagshipCard.maxStars,
    useRatioDisplay: false,
  };

  const listenAnalyzeCard: CosmicPathCardSpec = {
    id: "listen-analyze",
    title: "استمع وحلل (500 صوت)",
    cta: "ابدأ المقابلة",
    to: `/listen-analyze?lang=${encodeURIComponent(lang)}`,
    current: Math.min(laStats.completedSessions, 500),
    total: 500,
    unitLabel: "جلسة",
    starsEarned: Math.min(laStats.completedSessions * 3, 1500),
    maxStars: 1500,
    useRatioDisplay: true,
  };

  const kidsPathCard: CosmicPathCardSpec = {
    id: "kids-path",
    title: "مسار الأطفال المصوّر",
    cta: "العب وتعلّم",
    to: "/kids-path",
    current: Math.min(kidsPath.completedCount, KIDS_PATH_TOTAL_STAGES),
    total: KIDS_PATH_TOTAL_STAGES,
    unitLabel: "المرحلة",
    starsEarned: kidsPath.progress.totalStars,
    maxStars: KIDS_PATH_TOTAL_STAGES * 3,
    useRatioDisplay: true,
    customBg: KIDS_WORLD_IMAGES.animals,
  };

  const cards: CosmicPathCardSpec[] = [
    {
      id: "oxford",
      title: "مسار أوكسفورد",
      cta: "ابدأ المسار",
      to: "/oxford-path",
      current: Math.min(oxford.completedUnitCount, oxfordTotal),
      total: oxfordTotal,
      unitLabel: "المرحلة",
      starsEarned: oxford.totalStars,
      maxStars: oxfordTotal * 3,
    },
    {
      id: "learn",
      title: "مسار التعلم",
      cta: "تابع التعلم",
      to: "/learn",
      current: Math.min(learnCompleted, learnTotal),
      total: learnTotal,
      unitLabel: "المرحلة",
      starsEarned: learnStars,
      maxStars: learnTotal * 3,
    },
    {
      id: "stories",
      title: "مسار القصص",
      cta: "اقرأ واستمع",
      to: "/stories-path",
      current: Math.min(storiesCompleted, storiesTotal),
      total: storiesTotal,
      unitLabel: "المرحلة",
      starsEarned: storiesCompleted * 3,
      maxStars: storiesTotal * 3,
    },
    {
      id: "specialties",
      title: "مسار التخصص",
      cta: "استكشف المسار",
      to: "/specialties",
      current: Math.min(specialtiesCompleted, specialtiesTotal),
      total: specialtiesTotal,
      unitLabel: "المرحلة",
      starsEarned: specialtiesCompleted * 3,
      maxStars: specialtiesTotal * 3,
    },
    kidsPathCard,
    ...(hasExamAccess ? [flagshipCard, examsHubCard, listenAnalyzeCard] : []),
  ];

  return (
    <div className={cn("space-y-3.5", className)}>
      {showSectionHeading && (
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[17px] font-extrabold text-foreground">
            المسارات
          </h2>
          <Link
            to="/paths"
            onMouseEnter={() => prefetchRoute("/paths")}
            onTouchStart={() => prefetchRoute("/paths")}
            className="text-xs font-bold text-primary hover:underline"
          >
            عرض الكل
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {cards.map((card, index) => {
          const exactPct =
            card.total > 0
              ? Math.min(100, Math.round((card.current / card.total) * 100))
              : 0;
          const barWidth = Math.max(card.current > 0 ? 6 : 3, exactPct);
          const litStars =
            exactPct >= 90 ? 3 : exactPct >= 40 ? 2 : card.current > 0 ? 1 : 0;
          return (
            <Link
              key={card.id}
              to={card.to}
              dir="ltr"
              onMouseEnter={() => prefetchRoute(card.to)}
              onTouchStart={() => prefetchRoute(card.to)}
              onFocus={() => prefetchRoute(card.to)}
              className="glass-path-card group relative flex aspect-[16/9] w-full items-center overflow-hidden rounded-[24px] border border-white/35 bg-[#23140A]/80 px-5 py-4 shadow-[0_16px_32px_-14px_rgba(16,10,6,0.72),inset_0_1.5px_0_rgba(255,255,255,0.45),inset_0_-1px_0_rgba(255,255,255,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F5DAA6]/80 active:scale-[0.99]"
            >
              {/* Smooth GPU-composited living Saturn backdrop + liquid glass sheen */}
              <AnimatedSaturnBackdrop index={index} customBg={card.customBg} />

              {/* Left frosted glass info column */}
              <div
                dir="rtl"
                className="relative z-10 flex w-[58%] min-w-0 flex-col items-start justify-center gap-1.5 sm:gap-2"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-0.5 rounded-full border border-white/25 bg-white/12 px-2 py-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={cn(
                          "size-3",
                          s <= litStars
                            ? "fill-[#FACC15] text-[#FACC15]"
                            : "text-white/35",
                        )}
                      />
                    ))}
                  </span>
                  <span
                    dir="ltr"
                    className="rounded-full border border-[#F5DAA6]/45 bg-[#1B0E06]/55 px-2 py-0.5 text-[10px] font-black text-[#FDE8B0] tabular-nums"
                  >
                    {exactPct}%
                  </span>
                </div>

                <h3 className="text-[20px] font-extrabold leading-tight tracking-tight text-[#FFF6E5] drop-shadow-[0_2px_8px_rgba(12,6,2,0.82)] sm:text-[23px]">
                  {card.title}
                </h3>

                <span className="text-[11.5px] font-bold text-[#F0DFC2] tabular-nums drop-shadow-[0_1px_4px_rgba(12,6,2,0.75)] sm:text-[12.5px]">
                  {card.id === "exams-hub" ? (
                    <>
                      {langCertsCount.toLocaleString("en-US")} شهادة للغتك ·{" "}
                      {60} لغة دولية
                    </>
                  ) : card.useRatioDisplay ? (
                    <span dir="ltr">
                      {card.current.toLocaleString("en-US")} / {card.total.toLocaleString("en-US")}
                    </span>
                  ) : (
                    <>
                      {card.unitLabel} {card.current.toLocaleString("en-US")} من{" "}
                      {card.total.toLocaleString("en-US")}
                    </>
                  )}
                  {card.starsEarned > 0 && (
                    <span className="ms-1.5 text-[#FDE8B0]">
                      · ★ {card.starsEarned.toLocaleString("en-US")}
                    </span>
                  )}
                </span>

                <div
                  dir="rtl"
                  className="h-[10px] w-full max-w-[210px] overflow-hidden rounded-full border border-white/35 bg-[#1B0E06]/55 p-[1px] shadow-[inset_0_1px_3px_rgba(0,0,0,0.45)]"
                >
                  <div
                    className="h-full rounded-full bg-[linear-gradient(180deg,#FDE8B0_0%,#E2AB4B_54%,#B77B20_100%)] shadow-[0_0_8px_rgba(244,196,104,0.65)] transition-all duration-500"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                <span className="mt-1 inline-flex h-8 items-center gap-1.5 rounded-[12px] border border-[#FFF5DB]/70 bg-[linear-gradient(180deg,rgba(249,231,190,0.92)_0%,rgba(225,178,99,0.88)_100%)] px-3.5 text-[12px] font-extrabold text-[#2B170A] shadow-[0_6px_16px_-6px_rgba(0,0,0,0.65),inset_0_1.5px_0_rgba(255,255,255,0.85)] transition-all duration-150 group-hover:brightness-105 group-active:scale-95 sm:h-9 sm:px-4 sm:text-[12.5px]">
                  <span>{card.cta}</span>
                  <ArrowLeft className="size-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
