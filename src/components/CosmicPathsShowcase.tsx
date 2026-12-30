import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { readMedProgress } from "../lib/activeSpecialty";
import { oxfordLevelsQuery, useOxfordProgress } from "../lib/oxfordData";
import { usePathProgress } from "../lib/path";
import { usePrefs } from "../lib/prefs";
import { medicalSpecialtiesQuery, storiesQuery } from "../lib/queries";
import { prefetchRoute } from "../lib/routePrefetch";
import { useStoryPathState } from "../lib/storyPath";
import { cn } from "../lib/utils";

import { useIeltsProgress } from "../data/ielts/progress";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { assetUrl } from "../lib/assetUrl";

const SATURN_CARD_BG = assetUrl("/assets/aistudio/1798474237910_ac913c58.jpg");

interface CosmicPathCardSpec {
  id: "oxford" | "learn" | "stories" | "specialties" | "ielts";
  title: string;
  cta: string;
  to: string;
  current: number;
  total: number;
  unitLabel: string;
}

function AnimatedSaturnBackdrop({ index }: { index: number }) {
  const delaySec = -(index * 2.3);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#1D0F07]"
      style={{ contain: "strict" }}
    >
      <img
        src={SATURN_CARD_BG}
        alt=""
        loading={index < 2 ? "eager" : "lazy"}
        decoding="async"
        className="saturn-drift-img size-full object-cover object-right"
        style={{ animationDelay: `${delaySec}s` }}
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
      {/* Subtle espresso vignette behind the left text column for crisp Arabic legibility */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[68%] bg-[linear-gradient(90deg,rgba(20,10,4,0.88)_0%,rgba(20,10,4,0.62)_58%,rgba(20,10,4,0)_100%)]" />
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
  const ielts = useIeltsProgress(user?.id);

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

  const cards: CosmicPathCardSpec[] = [
    {
      id: "oxford",
      title: "مسار أوكسفورد",
      cta: "ابدأ المسار",
      to: "/oxford-path",
      current: Math.min(oxford.completedUnitCount, oxfordTotal),
      total: oxfordTotal,
      unitLabel: "المرحلة",
    },
    {
      id: "learn",
      title: "مسار التعلم",
      cta: "تابع التعلم",
      to: "/learn",
      current: Math.min(learnCompleted, learnTotal),
      total: learnTotal,
      unitLabel: "المرحلة",
    },
    {
      id: "stories",
      title: "مسار القصص",
      cta: "اقرأ واستمع",
      to: "/stories-path",
      current: Math.min(storiesCompleted, storiesTotal),
      total: storiesTotal,
      unitLabel: "المرحلة",
    },
    {
      id: "specialties",
      title: "مسار التخصص",
      cta: "استكشف المسار",
      to: "/specialties",
      current: Math.min(specialtiesCompleted, specialtiesTotal),
      total: specialtiesTotal,
      unitLabel: "المرحلة",
    },
    ...(isDev
      ? [
          {
            id: "ielts" as const,
            title: "IELTS Mastery",
            cta: "ابدأ المسار",
            to: "/ielts-mastery",
            current: Math.min(ielts.completedCount, ielts.totalStages),
            total: ielts.totalStages,
            unitLabel: "Stage",
          },
        ]
      : []),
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
          const pct =
            card.total > 0
              ? Math.max(
                  card.current > 0 ? 6 : 4,
                  Math.min(100, Math.round((card.current / card.total) * 100)),
                )
              : 4;
          return (
            <Link
              key={card.id}
              to={card.to}
              dir="ltr"
              onMouseEnter={() => prefetchRoute(card.to)}
              onTouchStart={() => prefetchRoute(card.to)}
              onFocus={() => prefetchRoute(card.to)}
              className="group relative flex aspect-[16/9] w-full items-center overflow-hidden rounded-[22px] border border-[#C99B63]/65 bg-[#23140A] px-5 py-4 shadow-[0_14px_28px_-14px_rgba(24,12,4,0.68),inset_0_0_0_1px_rgba(255,235,198,0.18)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E5C185]/85 active:scale-[0.99]"
            >
              {/* Smooth GPU-composited living Saturn backdrop */}
              <AnimatedSaturnBackdrop index={index} />

              {/* Left column: ivory title, stage counter, glossy golden progress bar, warm champagne CTA */}
              <div
                dir="rtl"
                className="relative z-10 flex w-[54%] min-w-0 flex-col items-start justify-center gap-2 sm:gap-2.5"
              >
                <h3 className="text-[20px] font-extrabold leading-tight tracking-tight text-[#FFF6E5] drop-shadow-[0_2px_8px_rgba(12,6,2,0.82)] sm:text-[23px]">
                  {card.title}
                </h3>

                <span className="text-[12px] font-bold text-[#F0DFC2] tabular-nums drop-shadow-[0_1px_4px_rgba(12,6,2,0.75)] sm:text-[12.5px]">
                  {card.id === "ielts" ? (
                    <span dir="ltr">
                      {card.current.toLocaleString("en-US")} / {card.total.toLocaleString("en-US")}
                    </span>
                  ) : (
                    <>
                      {card.unitLabel} {card.current.toLocaleString("en-US")} من{" "}
                      {card.total.toLocaleString("en-US")}
                    </>
                  )}
                </span>

                <div
                  dir="rtl"
                  className="h-[10px] w-full max-w-[205px] overflow-hidden rounded-full border border-[#E7C68E]/45 bg-[#1B0E06]/70 p-[1px] shadow-[inset_0_1px_3px_rgba(0,0,0,0.45)]"
                >
                  <div
                    className="h-full rounded-full bg-[linear-gradient(180deg,#FDE8B0_0%,#E2AB4B_54%,#B77B20_100%)] shadow-[0_0_8px_rgba(244,196,104,0.55)] transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <span className="mt-1 inline-flex h-8 items-center gap-1.5 rounded-[11px] border border-[#F5DAA6]/75 bg-[linear-gradient(180deg,#F9E7BE_0%,#E1B263_100%)] px-3.5 text-[12px] font-extrabold text-[#2B170A] shadow-[0_6px_16px_-6px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,250,235,0.85)] transition-all duration-150 group-hover:brightness-105 group-active:scale-95 sm:h-9 sm:px-4 sm:text-[12.5px]">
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
