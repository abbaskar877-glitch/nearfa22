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

interface CosmicPathCardSpec {
  id: "oxford" | "learn" | "stories" | "specialties";
  title: string;
  cta: string;
  to: string;
  current: number;
  total: number;
  unitLabel: string;
}

/** Seamless horizontal Saturn equatorial cloud bands (2x repeated so translateX(-50%) loops invisibly) */
const SATURN_BAND_GRADIENT =
  "repeating-linear-gradient(" +
  "180deg," +
  "#E5C694 0%," +
  "#F5E4C3 7%," +
  "#D4A66A 14%," +
  "#EBD2A8 21%," +
  "#BE8B52 29%," +
  "#F7E8CA 37%," +
  "#D8AC72 45%," +
  "#C7965B 53%," +
  "#F2DCBA 61%," +
  "#BA844B 70%," +
  "#E8CB9D 79%," +
  "#D2A166 88%," +
  "#F3E0BE 95%," +
  "#E5C694 100%" +
  ")";

function AnimatedSaturnBackdrop({ index }: { index: number }) {
  const gradId = `silkGold_${index}`;
  const gradIdSoft = `silkGoldSoft_${index}`;
  const sheenId = `silkSheen_${index}`;
  const delaySec = index * -3.2;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_72%_48%,#432612_0%,#29150A_48%,#160B05_100%)]"
    >
      {/* Subtle warm golden nebula blooms */}
      <div
        className="absolute -right-8 top-1/2 size-44 -translate-y-1/2 rounded-full opacity-55 blur-2xl"
        style={{
          background:
            "radial-gradient(circle, rgba(226,172,96,0.42) 0%, rgba(164,104,46,0.16) 52%, transparent 76%)",
        }}
      />
      <div
        className="absolute -left-10 -bottom-10 size-40 rounded-full opacity-35 blur-2xl"
        style={{
          background:
            "radial-gradient(circle, rgba(212,158,82,0.34) 0%, transparent 72%)",
        }}
      />

      {/* Twinkling warm champagne stardust */}
      <span
        className="saturn-star absolute left-[10%] top-[18%] size-1 rounded-full bg-[#FFEBC2]"
        style={{ animationDelay: `${delaySec}s` }}
      />
      <span
        className="saturn-star absolute left-[24%] top-[78%] size-[3px] rounded-full bg-[#F5D69E]"
        style={{ animationDelay: `${delaySec - 1.4}s` }}
      />
      <span
        className="saturn-star absolute left-[42%] top-[14%] size-1.5 rounded-full bg-[#FFF5DF] shadow-[0_0_8px_#FFE4A8]"
        style={{ animationDelay: `${delaySec - 2.6}s` }}
      />
      <span
        className="saturn-star absolute left-[52%] top-[82%] size-1 rounded-full bg-[#F8D89E]"
        style={{ animationDelay: `${delaySec - 0.8}s` }}
      />
      <span
        className="saturn-star absolute right-[8%] top-[16%] size-1 rounded-full bg-[#FFF1D4]"
        style={{ animationDelay: `${delaySec - 3.1}s` }}
      />
      <span
        className="saturn-star absolute right-[16%] bottom-[14%] size-[3px] rounded-full bg-[#F7D79E]"
        style={{ animationDelay: `${delaySec - 1.9}s` }}
      />

      {/* Silky Flowing Golden Ribbons (layered SVG paths with smooth drifting wave motion) */}
      <svg
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF2D6" stopOpacity="0.1" />
            <stop offset="28%" stopColor="#F5D9A4" stopOpacity="0.46" />
            <stop offset="56%" stopColor="#FFF5DF" stopOpacity="0.62" />
            <stop offset="82%" stopColor="#CE974E" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#F4D396" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id={gradIdSoft} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E4B56C" stopOpacity="0.05" />
            <stop offset="40%" stopColor="#FBE6BC" stopOpacity="0.32" />
            <stop offset="72%" stopColor="#C98E42" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FFF0CF" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFF8E8" stopOpacity="0" />
            <stop offset="50%" stopColor="#FFF6DC" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#F6CF83" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Sweeping silk ribbon layer A (back wave) */}
        <g
          className="silk-ribbon-a"
          style={{ animationDelay: `${delaySec}s` }}
        >
          <path
            d="M -40,260 C 90,150 180,310 300,190 C 410,80 510,20 690,85"
            fill="none"
            stroke={`url(#${gradIdSoft})`}
            strokeWidth="36"
            strokeLinecap="round"
          />
          <path
            d="M -40,260 C 90,150 180,310 300,190 C 410,80 510,20 690,85"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M -40,260 C 90,150 180,310 300,190 C 410,80 510,20 690,85"
            fill="none"
            stroke={`url(#${sheenId})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="110 530"
            className="silk-shimmer-line"
            style={{ animationDelay: `${delaySec}s` }}
          />
        </g>

        {/* Sweeping silk ribbon layer B (upper diagonal ribbon) */}
        <g
          className="silk-ribbon-b"
          style={{ animationDelay: `${delaySec - 4}s` }}
        >
          <path
            d="M 140,-40 C 200,110 110,190 230,270 C 350,350 470,280 680,220"
            fill="none"
            stroke={`url(#${gradIdSoft})`}
            strokeWidth="28"
            strokeLinecap="round"
          />
          <path
            d="M 140,-40 C 200,110 110,190 230,270 C 350,350 470,280 680,220"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M 140,-40 C 200,110 110,190 230,270 C 350,350 470,280 680,220"
            fill="none"
            stroke={`url(#${sheenId})`}
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="85 555"
            className="silk-shimmer-line"
            style={{ animationDuration: "13s", animationDelay: `${delaySec - 2.5}s` }}
          />
        </g>

        {/* Delicate golden accent thread hugging the bottom sweep */}
        <g
          className="silk-ribbon-a"
          style={{ animationDuration: "16s", animationDelay: `${delaySec - 6}s` }}
        >
          <path
            d="M -20,318 C 120,248 250,362 390,268 C 510,188 570,290 680,245"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.72"
          />
        </g>
      </svg>

      {/* Living 3D Spinning Saturn Planet (positioned on the right side) */}
      <div className="saturn-float-wrap absolute right-[6%] top-1/2 -mt-[62px] flex size-[124px] items-center justify-center sm:right-[7%] sm:-mt-[70px] sm:size-[140px]">
        <div
          className="relative flex size-full items-center justify-center"
          style={{ transform: "rotate(-15deg)" }}
        >
          {/* BACK HALF of Saturn's golden translucent rings (renders behind the planet) */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 h-[176px] w-[176px] -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-[200px] sm:w-[200px]"
            style={{
              transform: "scaleY(0.28)",
              background:
                "radial-gradient(circle, transparent 41%, rgba(196,142,76,0.18) 44%, rgba(250,224,174,0.55) 50%, rgba(168,114,54,0.28) 54%, rgba(255,238,198,0.68) 60%, rgba(130,82,36,0.14) 64%, rgba(235,186,118,0.44) 70%, transparent 75%)",
              clipPath: "inset(0 0 50% 0)",
            }}
          />

          {/* SPINNING 3D SATURN SPHERE */}
          <div
            className="relative z-10 size-[82px] overflow-hidden rounded-full sm:size-[94px]"
            style={{
              boxShadow:
                "0 0 26px rgba(240,192,118,0.34), inset -12px -8px 22px rgba(24,11,4,0.82), inset 8px 6px 16px rgba(255,244,218,0.48)",
              backgroundColor: "#C8985C",
            }}
          >
            {/* Horizontally looping equatorial cloud bands (seamless 2x width spin!) */}
            <div
              className="saturn-bands-track absolute inset-y-0 left-0 flex w-[200%]"
              style={{
                animationDuration: `${21 + index * 3}s`,
                animationDelay: `${delaySec}s`,
              }}
            >
              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  className="relative h-full w-1/2 shrink-0"
                  style={{ backgroundImage: SATURN_BAND_GRADIENT }}
                >
                  {/* Swirling atmospheric storm ovals moving around the globe */}
                  <span
                    className="absolute left-[18%] top-[28%] h-[7px] w-[26px] rounded-full bg-[#FFF2D4]/45 blur-[1.5px]"
                  />
                  <span
                    className="absolute left-[58%] top-[56%] h-[8px] w-[30px] rounded-full bg-[#9D6938]/38 blur-[1.5px]"
                  />
                  <span
                    className="absolute left-[38%] top-[74%] h-[5px] w-[20px] rounded-full bg-[#FFEBC0]/42 blur-[1px]"
                  />
                  <span
                    className="absolute left-[76%] top-[20%] h-[5px] w-[18px] rounded-full bg-[#A87240]/35 blur-[1px]"
                  />
                  <span
                    className="absolute left-[6%] top-[62%] h-[6px] w-[22px] rounded-full bg-[#FFF0D2]/40 blur-[1.5px]"
                  />
                  {/* Subtle curved shading across latitudes */}
                  <span
                    className="absolute inset-x-0 top-[42%] h-[9%] bg-[#FFF4DC]/18 blur-[2px]"
                  />
                  <span
                    className="absolute inset-x-0 top-[63%] h-[6%] bg-[#75451F]/22 blur-[2px]"
                  />
                </div>
              ))}
            </div>

            {/* Spherical 3D lighting terminator & specular rim highlight (stays fixed relative to sun!) */}
            <div
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                background:
                  "radial-gradient(circle at 28% 24%, rgba(255,248,228,0.52) 0%, rgba(255,228,176,0.12) 34%, rgba(38,18,7,0.34) 68%, rgba(16,8,3,0.88) 98%)",
              }}
            />

            {/* Soft golden shadow cast by the ring across Saturn's equator */}
            <div
              className="pointer-events-none absolute inset-x-[-10%] top-[49%] h-[8px] rounded-full bg-[#1C0D05]/36 blur-[2px]"
            />

            {/* Crisp atmospheric golden rim gleam on sunlit edge */}
            <div
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                boxShadow: "inset 2px 2px 5px rgba(255,246,220,0.65)",
              }}
            />
          </div>

          {/* FRONT HALF of Saturn's golden translucent rings (wraps in front of the sphere!) */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-[176px] w-[176px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full sm:h-[200px] sm:w-[200px]"
            style={{
              transform: "scaleY(0.28)",
              background:
                "radial-gradient(circle, transparent 41%, rgba(210,158,86,0.22) 44%, rgba(255,232,184,0.68) 50%, rgba(168,114,54,0.32) 54%, rgba(255,244,210,0.82) 60%, rgba(130,82,36,0.16) 64%, rgba(240,192,124,0.52) 70%, transparent 75%)",
              clipPath: "inset(50% 0 0 0)",
              filter: "drop-shadow(0 2px 6px rgba(246,204,132,0.3))",
            }}
          >
            {/* Silky gliding sheen orbiting along the front ring */}
            <div
              className="saturn-ring-sheen-el absolute inset-0 rounded-full"
              style={{
                background:
                  "linear-gradient(90deg, transparent 22%, rgba(255,250,235,0.55) 50%, transparent 78%)",
                animationDelay: `${delaySec}s`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Subtle espresso vignette behind the left text column for crisp Arabic legibility */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[62%] bg-[linear-gradient(90deg,rgba(22,11,5,0.82)_0%,rgba(22,11,5,0.52)_58%,rgba(22,11,5,0)_100%)]" />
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
    if (!list.length) return 250;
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
              {/* Living 3D rotating Saturn planet + silky flowing golden ribbons */}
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
                  {card.unitLabel} {card.current.toLocaleString("en-US")} من{" "}
                  {card.total.toLocaleString("en-US")}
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
