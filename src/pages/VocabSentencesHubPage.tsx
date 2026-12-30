import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Flame } from "lucide-react";
import { Link } from "react-router-dom";
import iconArabCurriculaImg from "../assets/images/icon3d_arab_curricula_1798559805936.jpg";
import iconBuilderImg from "../assets/images/icon3d_builder_1798469714465.jpg";
import iconConfusablesImg from "../assets/images/icon3d_confusables_v2_1798531342554.jpg";
import iconDictationImg from "../assets/images/icon3d_dictation_1798469762706.jpg";
import iconGrammarImg from "../assets/images/icon3d_grammar_1798469712508.jpg";
import iconIdiomsImg from "../assets/images/icon3d_idioms_1798469094577.jpg";
import iconInteractiveImg from "../assets/images/icon3d_interactive_1798469713803.jpg";
import iconNotebookImg from "../assets/images/icon3d_notebook_1798469092453.jpg";
import iconPlacesImg from "../assets/images/icon3d_places_1798531322603.jpg";
import iconReviewImg from "../assets/images/icon3d_review_1798469094728.jpg";
import iconRoleplayImg from "../assets/images/icon3d_roleplay_1798469093358.jpg";
import iconSentencesImg from "../assets/images/icon3d_sentences_1798469798888.jpg";
import iconSpecialtiesImg from "../assets/images/icon3d_specialties_1798469831527.jpg";
import iconSpellingImg from "../assets/images/icon3d_spelling_1798469714757.jpg";
import iconWordsImg from "../assets/images/icon3d_words_1798469798273.jpg";
import { NearfaCatRunner } from "../components/NearfaCatRunner";
import { UserAvatar } from "../components/UserAvatar";
import { useAuth } from "../lib/auth";
import { useLevelProgress } from "../lib/levelSystem";
import { useNotebookEntries } from "../lib/notebookStore";
import { usePrefs } from "../lib/prefs";
import { useReviewStore } from "../lib/reviewStore";
import { prefetchRoute } from "../lib/routePrefetch";
import {
  ACTIVITY_EVENT,
  computeConsecutiveStreak,
  readActivityDays,
} from "../lib/studyActivity";
import { cn } from "../lib/utils";

interface SpotlightCard {
  id: string;
  title: string;
  cta: string;
  to: string;
  progressPct: number;
  image: string;
  alt: string;
}

function readRealPracticeStats(level: number) {
  let dictationDone = 0;
  let sentenceBuilderDone = 0;

  if (typeof window !== "undefined") {
    try {
      const rawDict = localStorage.getItem("nearfa-dictation-progress-v1");
      if (rawDict) {
        const parsed = JSON.parse(rawDict) as {
          scopes?: Record<
            string,
            { masteredCount?: number; correctCount?: number; completed?: number }
          >;
        };
        if (parsed.scopes && typeof parsed.scopes === "object") {
          for (const scope of Object.values(parsed.scopes)) {
            dictationDone +=
              Number(scope?.masteredCount) ||
              Number(scope?.correctCount) ||
              Number(scope?.completed) ||
              0;
          }
        }
      }
    } catch {
      // ignore storage errors
    }

    try {
      const rawBuilder = localStorage.getItem("nearfa-sentence-builder-done-v2");
      if (rawBuilder) {
        const arr = JSON.parse(rawBuilder);
        if (Array.isArray(arr)) sentenceBuilderDone = arr.length;
      }
    } catch {
      // ignore storage errors
    }
  }

  const levelPct = Math.max(
    4,
    Math.min(100, Math.round((Math.min(level, 10) / 10) * 100)),
  );
  return {
    dictationPct: Math.max(
      dictationDone > 0 ? 6 : 0,
      Math.min(100, Math.round((dictationDone / 50) * 100)),
    ),
    builderPct: Math.max(
      sentenceBuilderDone > 0 ? 6 : 0,
      Math.min(100, Math.round((sentenceBuilderDone / 60) * 100)),
    ),
    grammarPct: levelPct,
    spellingPct: Math.max(
      dictationDone > 0 ? 8 : 0,
      Math.min(100, Math.round(((dictationDone + sentenceBuilderDone) / 90) * 100)),
    ),
    roleplayPct: Math.max(
      0,
      Math.min(100, Math.round((Math.min(level, 8) / 8) * 100)),
    ),
  };
}

export function VocabSentencesHubPage() {
  const [prefs] = usePrefs();
  const { user, profile } = useAuth();
  const displayName =
    profile?.name?.trim() ||
    user?.email?.split("@")[0]?.trim() ||
    "متعلّم";
  const { totalXp, level } = useLevelProgress();
  const { dueCount } = useReviewStore(prefs.active);
  const notebookEntries = useNotebookEntries(prefs.active);

  const [streakDays, setStreakDays] = useState(() =>
    computeConsecutiveStreak(readActivityDays(prefs.active)),
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState(1); // Center card: مواقف المحادثة

  useEffect(() => {
    const sync = () =>
      setStreakDays(computeConsecutiveStreak(readActivityDays(prefs.active)));
    sync();
    window.addEventListener(ACTIVITY_EVENT, sync);
    window.addEventListener("lugha-sync", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ACTIVITY_EVENT, sync);
      window.removeEventListener("lugha-sync", sync);
      window.removeEventListener("storage", sync);
    };
  }, [prefs.active]);

  const practiceStats = useMemo(() => readRealPracticeStats(level), [level]);

  const spotlightItems: SpotlightCard[] = [
    {
      id: "idioms",
      title: "التعابير الاصطلاحية",
      cta: "استكشف الآن",
      to: "/idioms",
      progressPct: Math.min(100, Math.max(practiceStats.grammarPct * 0.6, 0)),
      image: iconIdiomsImg,
      alt: "التعابير الاصطلاحية",
    },
    {
      id: "roleplay",
      title: "مواقف المحادثة",
      cta: "تحدث الآن",
      to: "/roleplay",
      progressPct: practiceStats.roleplayPct,
      image: iconRoleplayImg,
      alt: "مواقف المحادثة",
    },
    {
      id: "interactive",
      title: "التدريب التفاعلي",
      cta: "ابدأ التدريب",
      to: "/verbs-lab",
      progressPct: practiceStats.builderPct,
      image: iconInteractiveImg,
      alt: "التدريب التفاعلي",
    },
  ];

  // Rotate visual slots so activeSlideIdx sits in the center spotlight
  const leftCard = spotlightItems[(activeSlideIdx + 1) % 3];
  const centerCard = spotlightItems[activeSlideIdx];
  const rightCard = spotlightItems[(activeSlideIdx + 2) % 3];

  const trainingStations = [
    {
      id: "dictation",
      title: "إملاء الجمل",
      to: "/dictation",
      pct: practiceStats.dictationPct,
      image: iconDictationImg,
    },
    {
      id: "sentence-builder",
      title: "مصنع الجمل",
      to: "/sentence-builder",
      pct: practiceStats.builderPct,
      image: iconBuilderImg,
    },
    {
      id: "grammar",
      title: "القواعد الشاملة",
      to: "/grammar",
      pct: practiceStats.grammarPct,
      image: iconGrammarImg,
    },
    {
      id: "spelling",
      title: "التدريب على الإملاء",
      to: "/spelling",
      pct: practiceStats.spellingPct,
      image: iconSpellingImg,
    },
  ];

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-md bg-transparent px-4 pb-28 pt-3 text-[#3A2213] dark:text-[#FFF6E5] sm:max-w-xl sm:px-5"
    >
      {/* Top Header with Nearfa Cat Running & Playing strictly in place at the top */}
      <header className="relative mb-4 flex items-center justify-between gap-2 pt-[env(safe-area-inset-top)]">
        <div className="flex min-w-0 items-center gap-1.5">
          <NearfaCatRunner size={50} className="h-[62px] w-[96px] sm:w-[122px]" />
          <div className="min-w-0 leading-tight">
            <p className="truncate font-display text-[16px] font-extrabold text-[#181A2F] dark:text-[#FFF6E5]">
              {displayName}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="glass-pill inline-flex h-8 items-center gap-1 rounded-full border border-[#DFCEB2] bg-[#F2E7D3] px-2.5 text-[11px] font-bold text-[#6E4926] tabular-nums dark:text-[#FDE8B0]">
            <Flame className="size-3.5 fill-[#E08A30] text-[#D46F1F]" />
            <span>{streakDays} أيام</span>
          </span>

          <span
            dir="ltr"
            className="glass-pill inline-flex h-8 items-center rounded-full border border-[#DFCEB2] bg-[#F2E7D3] px-2.5 text-[11px] font-bold text-[#6E4926] tabular-nums dark:text-[#FDE8B0]"
          >
            {Math.round(totalXp).toLocaleString("en-US")} XP
          </span>

          <Link
            to="/profile"
            onMouseEnter={() => prefetchRoute("/profile")}
            onTouchStart={() => prefetchRoute("/profile")}
            aria-label="الملف الشخصي"
            className="shrink-0 rounded-full ring-2 ring-[#C8A776]/60 transition active:scale-95"
          >
            <UserAvatar
              src={profile?.avatarSrc ?? undefined}
              name={profile?.name || "متعلّم"}
              className="size-9"
            />
          </Link>
        </div>
      </header>

      {/* Top 2 Main Feature Cards: المراجعة & ملاحظاتي with real 3D rendered icons */}
      <section aria-label="المراجعة والملاحظات" className="grid grid-cols-2 gap-3">
        <Link
          to="/review"
          onMouseEnter={() => prefetchRoute("/review")}
          onTouchStart={() => prefetchRoute("/review")}
          className="glass-panel group relative flex min-h-[90px] items-center gap-2.5 overflow-hidden rounded-[22px] border border-[#D4BF9E]/80 bg-[linear-gradient(180deg,#F5ECDB_0%,#ECDFC7_100%)] px-3 py-2.5 shadow-[0_10px_22px_-14px_rgba(59,37,24,0.34)] transition hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <span className="size-[54px] shrink-0 overflow-hidden rounded-2xl border border-white/75 bg-[#F4EBD7] shadow-[0_8px_16px_-8px_rgba(62,38,18,0.35),inset_0_1px_0_rgba(255,255,255,0.9)] transition-transform duration-200 group-hover:scale-105">
            <img
              src={iconReviewImg}
              alt="المراجعة"
              className="size-full object-cover"
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-[14.5px] font-extrabold text-[#3A2213] dark:text-[#FFF6E5]">
                المراجعة
              </h2>
              {dueCount > 0 && (
                <span className="rounded-md bg-[#3D2314] px-1.5 py-0.5 text-[9.5px] font-bold text-[#FAF5EB] tabular-nums">
                  {dueCount}
                </span>
              )}
            </div>
            <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-[#6E523E] dark:text-[#E2D4BD]">
              مراجعة وتكرار متباعد
            </p>
          </div>
        </Link>

        <Link
          to="/notebook"
          onMouseEnter={() => prefetchRoute("/notebook")}
          onTouchStart={() => prefetchRoute("/notebook")}
          className="glass-panel group relative flex min-h-[90px] items-center gap-2.5 overflow-hidden rounded-[22px] border border-[#D4BF9E]/80 bg-[linear-gradient(180deg,#F5ECDB_0%,#ECDFC7_100%)] px-3 py-2.5 shadow-[0_10px_22px_-14px_rgba(59,37,24,0.34)] transition hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <span className="size-[54px] shrink-0 overflow-hidden rounded-2xl border border-white/75 bg-[#F4EBD7] shadow-[0_8px_16px_-8px_rgba(62,38,18,0.35),inset_0_1px_0_rgba(255,255,255,0.9)] transition-transform duration-200 group-hover:scale-105">
            <img
              src={iconNotebookImg}
              alt="ملاحظاتي"
              className="size-full object-cover"
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-[14.5px] font-extrabold text-[#3A2213] dark:text-[#FFF6E5]">
                ملاحظاتي
              </h2>
              {notebookEntries.length > 0 && (
                <span className="rounded-md bg-[#8E673D]/20 px-1.5 py-0.5 text-[9.5px] font-bold text-[#4A3222] tabular-nums dark:text-[#FDE8B0]">
                  {notebookEntries.length}
                </span>
              )}
            </div>
            <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-[#6E523E] dark:text-[#E2D4BD]">
              دفتر كلماتي والمحفوظات
            </p>
          </div>
        </Link>
      </section>

      {/* 3 Quick Cards Row: الكلمات · الجمل · كلمات التخصص with real 3D clay icons */}
      <section aria-label="أقسام سريعة" className="mt-3.5 grid grid-cols-3 gap-2">
        <Link
          to="/words"
          onMouseEnter={() => prefetchRoute("/words")}
          onTouchStart={() => prefetchRoute("/words")}
          className="glass-pill group flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-[#D4BF9E]/80 bg-[#FDF9F0] px-2 text-[12px] font-bold text-[#3A2213] shadow-[0_6px_14px_-10px_rgba(59,37,24,0.35)] transition hover:bg-[#F5ECD9] active:scale-[0.97] dark:text-[#FFF6E5]"
        >
          <span className="size-7 shrink-0 overflow-hidden rounded-lg transition-transform duration-200 group-hover:scale-110">
            <img src={iconWordsImg} alt="" className="size-full object-cover" />
          </span>
          <span className="truncate">الكلمات</span>
        </Link>

        <Link
          to="/sentences"
          onMouseEnter={() => prefetchRoute("/sentences")}
          onTouchStart={() => prefetchRoute("/sentences")}
          className="glass-pill group flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-[#D4BF9E]/80 bg-[#FDF9F0] px-2 text-[12px] font-bold text-[#3A2213] shadow-[0_6px_14px_-10px_rgba(59,37,24,0.35)] transition hover:bg-[#F5ECD9] active:scale-[0.97] dark:text-[#FFF6E5]"
        >
          <span className="size-7 shrink-0 overflow-hidden rounded-lg transition-transform duration-200 group-hover:scale-110">
            <img
              src={iconSentencesImg}
              alt=""
              className="size-full object-cover"
            />
          </span>
          <span className="truncate">الجمل</span>
        </Link>

        <Link
          to="/specialties"
          onMouseEnter={() => prefetchRoute("/specialties")}
          onTouchStart={() => prefetchRoute("/specialties")}
          className="glass-pill group flex h-12 items-center justify-center gap-1 rounded-2xl border border-[#D4BF9E]/80 bg-[#FDF9F0] px-1.5 text-[11px] font-bold text-[#3A2213] shadow-[0_6px_14px_-10px_rgba(59,37,24,0.35)] transition hover:bg-[#F5ECD9] active:scale-[0.97] dark:text-[#FFF6E5]"
        >
          <span className="size-7 shrink-0 overflow-hidden rounded-lg transition-transform duration-200 group-hover:scale-110">
            <img
              src={iconSpecialtiesImg}
              alt=""
              className="size-full object-cover"
            />
          </span>
          <span className="truncate">كلمات التخصص</span>
        </Link>
      </section>

      {/* Section: المحادثة والتطوير (3-card spotlight carousel with crisp 3D clay art — ZERO clipping!) */}
      <section aria-label="المحادثة والتطوير" className="mt-6">
        <h2 className="mb-3 px-0.5 text-[19px] font-extrabold text-[#2F1B0E] dark:text-[#FFF6E5]">
          المحادثة والتطوير
        </h2>

        <div className="relative flex items-center justify-center gap-2 py-1">
          {/* Right card (RTL start) */}
          <button
            type="button"
            onClick={() => setActiveSlideIdx((activeSlideIdx + 2) % 3)}
            className="glass-panel group flex h-[186px] w-[27%] shrink-0 flex-col items-center justify-center gap-2 rounded-[20px] border border-[#D8C7AB]/75 bg-[#FDF9F0] px-1.5 py-2.5 text-center shadow-[0_8px_18px_-12px_rgba(59,37,24,0.28)] transition hover:bg-[#F7F0E2] active:scale-[0.97]"
          >
            <div className="size-[74px] overflow-hidden rounded-2xl transition-transform duration-200 group-hover:scale-105">
              <img
                src={rightCard.image}
                alt={rightCard.alt}
                className="size-full object-cover"
              />
            </div>
            <span className="line-clamp-2 text-[11px] font-extrabold leading-snug text-[#3A2213] dark:text-[#FFF6E5]">
              {rightCard.title}
            </span>
          </button>

          {/* Center featured card — generous height so nothing clips */}
          <Link
            to={centerCard.to}
            onMouseEnter={() => prefetchRoute(centerCard.to)}
            onTouchStart={() => prefetchRoute(centerCard.to)}
            className="glass-panel group relative z-10 flex min-h-[246px] w-[48%] shrink-0 flex-col items-center justify-between rounded-[24px] border-2 border-[#D4A657] bg-[linear-gradient(180deg,#FFFDF7_0%,#FBF3E3_100%)] px-3 pb-3.5 pt-3 text-center shadow-[0_16px_30px_-14px_rgba(120,78,24,0.4)] transition hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <div className="size-[116px] shrink-0 overflow-hidden rounded-2xl shadow-[0_10px_20px_-12px_rgba(92,54,18,0.28)] transition-transform duration-200 group-hover:scale-105">
              <img
                src={centerCard.image}
                alt={centerCard.alt}
                className="size-full object-cover"
              />
            </div>

            <div className="mt-2 w-full space-y-2">
              <h3 className="text-[15.5px] font-extrabold leading-tight text-[#2F1B0E] dark:text-[#FFF6E5]">
                {centerCard.title}
              </h3>

              <div
                dir="ltr"
                className="glass-track mx-auto h-[6px] w-[82%] overflow-hidden rounded-full bg-[#E8D7B8]"
              >
                <div
                  className="h-full rounded-full bg-[#C88E32] transition-all duration-500"
                  style={{ width: `${Math.max(12, centerCard.progressPct)}%` }}
                />
              </div>

              <span className="glass-pill inline-flex h-8 items-center gap-1 rounded-[10px] border border-[#D4BA90]/75 bg-[#F4E6CC] px-3.5 text-[11.5px] font-bold text-[#3D2314] transition group-hover:bg-[#3D2314] group-hover:text-[#FAF5EB] dark:text-[#FFF6E5]">
                <span>{centerCard.cta}</span>
                <ArrowLeft className="size-3.5" />
              </span>
            </div>
          </Link>

          {/* Left card (RTL end) */}
          <button
            type="button"
            onClick={() => setActiveSlideIdx((activeSlideIdx + 1) % 3)}
            className="glass-panel group flex h-[186px] w-[27%] shrink-0 flex-col items-center justify-center gap-2 rounded-[20px] border border-[#D8C7AB]/75 bg-[#FDF9F0] px-1.5 py-2.5 text-center shadow-[0_8px_18px_-12px_rgba(59,37,24,0.28)] transition hover:bg-[#F7F0E2] active:scale-[0.97]"
          >
            <div className="size-[74px] overflow-hidden rounded-2xl transition-transform duration-200 group-hover:scale-105">
              <img
                src={leftCard.image}
                alt={leftCard.alt}
                className="size-full object-cover"
              />
            </div>
            <span className="line-clamp-2 text-[11px] font-extrabold leading-snug text-[#3A2213] dark:text-[#FFF6E5]">
              {leftCard.title}
            </span>
          </button>
        </div>

        {/* Pagination dots */}
        <div
          className="mt-2.5 flex items-center justify-center gap-1.5"
          role="tablist"
          aria-label="اختر البطاقة"
        >
          {[2, 1, 0].map((idx) => {
            const active = activeSlideIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={spotlightItems[idx].title}
                onClick={() => setActiveSlideIdx(idx)}
                className={cn(
                  "h-2 rounded-full transition-all",
                  active
                    ? "w-5 bg-[#C88E32]"
                    : "w-2 border border-[#B99E76] bg-transparent hover:bg-[#DFCBA9]",
                )}
              />
            );
          })}
        </div>
      </section>

      {/* Section: محطات التدريب (2x2 grid with real 3D clay icons) */}
      <section aria-label="محطات التدريب" className="mt-6 pb-4">
        <h2 className="mb-3 px-0.5 text-[19px] font-extrabold text-[#2F1B0E] dark:text-[#FFF6E5]">
          محطات التدريب
        </h2>

        <div className="grid grid-cols-2 gap-3">
          {trainingStations.map((station) => (
            <Link
              key={station.id}
              to={station.to}
              onMouseEnter={() => prefetchRoute(station.to)}
              onTouchStart={() => prefetchRoute(station.to)}
              className="glass-panel group flex min-h-[106px] flex-col justify-between rounded-[22px] border border-[#D4BF9E]/80 bg-[linear-gradient(180deg,#F5ECE0_0%,#EDE1CC_100%)] p-3.5 shadow-[0_10px_22px_-14px_rgba(59,37,24,0.32)] transition hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <div className="flex items-center gap-2.5">
                <span className="size-12 shrink-0 overflow-hidden rounded-2xl border border-white/75 bg-[#F5EBDC] shadow-[0_8px_16px_-8px_rgba(62,38,18,0.35),inset_0_1px_0_rgba(255,255,255,0.9)] transition-transform duration-200 group-hover:scale-105">
                  <img
                    src={station.image}
                    alt={station.title}
                    className="size-full object-cover"
                  />
                </span>
                <h3 className="text-[13.5px] font-extrabold leading-snug text-[#3A2213] dark:text-[#FFF6E5]">
                  {station.title}
                </h3>
              </div>

              <div
                dir="ltr"
                className="glass-track mt-3 h-[6.5px] w-full overflow-hidden rounded-full bg-[#DFCEB2]/85"
              >
                <div
                  className="h-full rounded-full bg-[#C88E32] transition-all duration-500"
                  style={{
                    width: `${Math.max(station.pct > 0 ? 8 : 4, station.pct)}%`,
                  }}
                />
              </div>
            </Link>
          ))}
        </div>
      </section>
      {/* Section: المتشابهات ومفردات الأماكن */}
      <section aria-label="المتشابهات ومفردات الأماكن" className="mt-6 pb-4">
        <h2 className="mb-3 px-0.5 text-[19px] font-extrabold text-[#2F1B0E] dark:text-[#FFF6E5]">
          الفروقات والأماكن
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/confusables"
            onMouseEnter={() => prefetchRoute("/confusables")}
            onTouchStart={() => prefetchRoute("/confusables")}
            className="glass-panel group flex min-h-[126px] flex-col justify-between rounded-[22px] border border-[#D4BF9E]/85 bg-[linear-gradient(180deg,#FFFBF3_0%,#EFE2CA_100%)] p-3.5 shadow-[0_5px_0_#D8C09B,0_14px_24px_-14px_rgba(59,37,24,0.34),inset_0_1px_0_rgba(255,255,255,0.95)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-[3px] active:shadow-[0_2px_0_#D8C09B]"
          >
            <div className="flex items-center gap-2.5">
              <span className="size-13 shrink-0 overflow-hidden rounded-[17px] border border-white/90 bg-[#F5EBDC] shadow-[0_4px_0_#DCC6A3,0_10px_18px_-8px_rgba(62,38,18,0.36),inset_0_1px_0_rgba(255,255,255,0.95)] transition-transform duration-200 group-hover:scale-105">
                <img
                  src={iconConfusablesImg}
                  alt="المتشابهات والفروقات"
                  className="size-full object-cover"
                />
              </span>
              <h3 className="text-[13px] font-extrabold leading-snug text-[#3A2213] dark:text-[#FFF6E5]">
                المتشابهات والفروقات
              </h3>
            </div>
            <p className="mt-2.5 line-clamp-2 text-[10.5px] font-semibold leading-snug text-[#6E523E] dark:text-[#E2D4BD]">
              أدق الفروقات في المعنى والنطق والإملاء
            </p>
          </Link>

          <Link
            to="/places"
            onMouseEnter={() => prefetchRoute("/places")}
            onTouchStart={() => prefetchRoute("/places")}
            className="glass-panel group flex min-h-[126px] flex-col justify-between rounded-[22px] border border-[#D4BF9E]/85 bg-[linear-gradient(180deg,#FFFBF3_0%,#EFE2CA_100%)] p-3.5 shadow-[0_5px_0_#D8C09B,0_14px_24px_-14px_rgba(59,37,24,0.34),inset_0_1px_0_rgba(255,255,255,0.95)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-[3px] active:shadow-[0_2px_0_#D8C09B]"
          >
            <div className="flex items-center gap-2.5">
              <span className="size-13 shrink-0 overflow-hidden rounded-[17px] border border-white/90 bg-[#F5EBDC] shadow-[0_4px_0_#DCC6A3,0_10px_18px_-8px_rgba(62,38,18,0.36),inset_0_1px_0_rgba(255,255,255,0.95)] transition-transform duration-200 group-hover:scale-105">
                <img
                  src={iconPlacesImg}
                  alt="مفردات الأماكن"
                  className="size-full object-cover"
                />
              </span>
              <h3 className="text-[13px] font-extrabold leading-snug text-[#3A2213] dark:text-[#FFF6E5]">
                مفردات الأماكن
              </h3>
            </div>
            <p className="mt-2.5 line-clamp-2 text-[10.5px] font-semibold leading-snug text-[#6E523E] dark:text-[#E2D4BD]">
              المطار، المطعم، المستشفى، وأكثر من 20 مكاناً
            </p>
          </Link>
        </div>
      </section>

      {/* Section: المناهج الدراسية العربية (3D Card at bottom of Vocab & Sentences Hub) */}
      <section aria-label="المناهج الدراسية العربية" className="mt-5 pb-6">
        <div className="mb-3 flex items-baseline justify-between gap-2 px-0.5">
          <h2 className="text-[19px] font-extrabold text-[#2F1B0E] dark:text-[#FFF6E5]">
            المناهج الدراسية العربية
          </h2>
          <span className="text-[11.5px] font-bold text-[#8A5A2B] dark:text-[#F5D78E]">
            22 دولة · كاملة
          </span>
        </div>

        <Link
          to="/school"
          onMouseEnter={() => prefetchRoute("/school")}
          onTouchStart={() => prefetchRoute("/school")}
          className="glass-panel group relative flex flex-col gap-3 overflow-hidden rounded-[26px] border border-[#D4B07A]/90 bg-[linear-gradient(180deg,#FFFDF7_0%,#F3E4C6_55%,#EBD4A8_100%)] p-4 text-[#3A2213] shadow-[0_7px_0_#C9A66E,0_20px_32px_-16px_rgba(59,37,24,0.42),inset_0_1.5px_0_rgba(255,255,255,0.96)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#C29552] active:translate-y-[4px] active:shadow-[0_3px_0_#C9A66E] dark:text-[#FFF6E5]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -start-10 size-36 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.68)_0%,rgba(255,255,255,0)_72%)]"
          />

          <div className="relative z-10 flex items-center gap-3.5">
            <span className="size-[72px] shrink-0 overflow-hidden rounded-[20px] border-2 border-white/90 bg-[#F5EBDC] shadow-[0_5px_0_#CFAF7E,0_14px_24px_-10px_rgba(62,38,18,0.4),inset_0_1px_0_rgba(255,255,255,0.95)] transition-transform duration-200 group-hover:scale-105">
              <img
                src={iconArabCurriculaImg}
                alt="المناهج الدراسية العربية"
                className="size-full object-cover"
              />
            </span>

            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="text-[16px] font-extrabold leading-snug text-[#2F1B0E] dark:text-[#FFF6E5]">
                مناهج 22 دولة عربية كاملة
              </h3>
              <p className="text-[11.5px] font-semibold leading-relaxed text-[#65442D] dark:text-[#E2D4BD]">
                العراق، السعودية، مصر، الأردن، الإمارات وبقية الدول العربية — من الابتدائي حتى السادس الإعدادي والوزاري وموسوعة القواعد
              </p>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-2">
            <div className="glass-soft-panel rounded-[14px] border border-[#D8BE95]/85 bg-white/75 px-2.5 py-2 text-center shadow-[0_2px_0_#DCC39A,inset_0_1px_0_#FFFFFF]">
              <p className="font-display text-[13px] font-extrabold text-[#3A2213] tabular-nums dark:text-[#FFF6E5]">
                22
              </p>
              <p className="text-[10px] font-bold text-[#7A5638] dark:text-[#E2D4BD]">دولة عربية</p>
            </div>
            <div className="glass-soft-panel rounded-[14px] border border-[#D8BE95]/85 bg-white/75 px-2.5 py-2 text-center shadow-[0_2px_0_#DCC39A,inset_0_1px_0_#FFFFFF]">
              <p className="font-display text-[13px] font-extrabold text-[#3A2213] tabular-nums dark:text-[#FFF6E5]">
                13
              </p>
              <p className="text-[10px] font-bold text-[#7A5638] dark:text-[#E2D4BD]">صفاً وقواعد</p>
            </div>
            <div className="glass-soft-panel rounded-[14px] border border-[#D8BE95]/85 bg-white/75 px-2.5 py-2 text-center shadow-[0_2px_0_#DCC39A,inset_0_1px_0_#FFFFFF]">
              <p className="font-display text-[13px] font-extrabold text-[#3A2213] tabular-nums dark:text-[#FFF6E5]">
                +5K
              </p>
              <p className="text-[10px] font-bold text-[#7A5638] dark:text-[#E2D4BD]">سؤال وملزمة</p>
            </div>
          </div>

          <div className="glass-dark-btn relative z-10 flex items-center justify-between gap-2 rounded-[16px] border border-[#4E311D]/25 bg-[linear-gradient(180deg,#5A3822_0%,#3C2314_100%)] px-4 py-2.5 text-[#FFF8EA] shadow-[0_4px_0_#24140A,inset_0_1px_0_rgba(255,235,205,0.28)]">
            <span className="text-[12.5px] font-extrabold">
              تصفّح المناهج والإنشاءات والقطع والنشاط
            </span>
            <ArrowLeft className="size-4 shrink-0 transition-transform duration-150 group-hover:-translate-x-1" />
          </div>
        </Link>
      </section>
    </main>
  );
}
