import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Gamepad2,
  Globe,
  Play,
  Star,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { KidsPathIllustration } from "../components/kids/KidsPathIllustration";
import {
  KIDS_PATH_TOTAL_STAGES,
  KIDS_QUESTIONS_PER_STAGE,
  KIDS_WORLDS,
  getKidsStageSummaries,
  getKidsWorldForStage,
} from "../data/kidsPath/generator";
import { useKidsPathProgress } from "../data/kidsPath/progress";
import { getKidsThemeById } from "../data/kidsPath/themes";
import type { KidsWorldId } from "../data/kidsPath/types";
import { KIDS_WORLD_IMAGES } from "../data/kidsPath/worldImages";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { isKidSfxMuted, playPopSound, setKidSfxMuted } from "../lib/kidSounds";
import { AVAILABLE_LANGS, canUseExamPaths, getLangInfo, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

export function KidsPathPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, ready: authReady } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);
  const [prefs, updatePrefs] = usePrefs();
  const lang = prefs.active || "en";
  const langInfo = useMemo(() => getLangInfo(lang), [lang]);

  const { progress, completedCount } = useKidsPathProgress(lang, user?.id);
  const completedSet = useMemo(() => new Set(progress.completedStages), [progress.completedStages]);
  const allStages = useMemo(() => getKidsStageSummaries(), []);

  const worldParam = searchParams.get("world") as KidsWorldId | null;
  const activeWorld = useMemo(
    () => (worldParam ? KIDS_WORLDS.find((w) => w.id === worldParam) ?? null : null),
    [worldParam],
  );

  const [langModalOpen, setLangModalOpen] = useState(false);
  const [langSearch, setLangSearch] = useState("");
  const [muted, setMuted] = useState<boolean>(() => isKidSfxMuted());

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setKidSfxMuted(next);
    if (!next) playPopSound();
  };

  const nextStageNum = useMemo(() => {
    for (let s = 1; s <= KIDS_PATH_TOTAL_STAGES; s++) {
      if (!completedSet.has(s)) return s;
    }
    return progress.lastStage || 1;
  }, [completedSet, progress.lastStage]);

  const currentHeroWorld = useMemo(() => getKidsWorldForStage(nextStageNum), [nextStageNum]);
  const overallPct = Math.round((completedCount / KIDS_PATH_TOTAL_STAGES) * 100);

  const worldStages = useMemo(() => {
    if (!activeWorld) return [];
    return allStages.filter((s) => s.worldId === activeWorld.id);
  }, [activeWorld, allStages]);

  const filteredLangs = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    return AVAILABLE_LANGS.map((code) => getLangInfo(code)).filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.native.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q)
      );
    });
  }, [langSearch]);

  const openWorld = (worldId: KidsWorldId) => {
    playPopSound();
    setSearchParams({ world: worldId });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeWorld = () => {
    playPopSound();
    setSearchParams({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!authReady) return null;
  if (!hasExamAccess) return <Navigate to="/paths" replace />;

  return (
    <div
      dir="rtl"
      className="min-h-[100dvh] w-full bg-[linear-gradient(180deg,#FFFBF2_0%,#FCF2DE_48%,#F5E5C8_100%)] pb-16 text-[#3B2518]"
    >
      {/* Clean Sticky Kid-Friendly Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#D8BE96]/60 bg-[#FFFBF2]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-2 px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => (activeWorld ? closeWorld() : navigate("/paths"))}
              aria-label={activeWorld ? "رجوع للعوالم" : "رجوع للمسارات"}
              className="grid size-11 shrink-0 place-items-center rounded-2xl border-2 border-[#D8BE96] border-b-[4px] bg-[#FFFDF8] text-[#3B2518] transition active:translate-y-[2px] active:border-b-2"
            >
              <ArrowRight className="size-5" strokeWidth={2.6} />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-[17px] font-black leading-tight sm:text-xl">
                {activeWorld ? activeWorld.titleAr : "مسار الأطفال"}
              </h1>
              <p className="truncate text-[11px] font-bold text-[#8A6A52]">
                {activeWorld
                  ? `المراحل ${activeWorld.startStage}–${activeWorld.endStage} · ${KIDS_QUESTIONS_PER_STAGE} سؤالاً متنوعاً لكل مرحلة`
                  : `300 مرحلة · ${KIDS_QUESTIONS_PER_STAGE} سؤالاً بكل مرحلة · 107 صور`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Total stars */}
            <div
              dir="ltr"
              className="flex h-10 items-center gap-1 rounded-2xl border-2 border-[#E9BE58] bg-[#FFF5D1] px-2.5 text-sm font-black text-[#8B5A00] tabular-nums"
            >
              <Star className="size-4 fill-[#F59E0B] text-[#D97706]" />
              <span>{progress.totalStars}</span>
            </div>

            {/* Mute toggle */}
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? "تشغيل الصوت" : "كتم الصوت"}
              className="grid size-10 place-items-center rounded-2xl border-2 border-[#D8BE96] border-b-[4px] bg-[#FFFDF8] text-[#5B3A1F] transition active:translate-y-[2px] active:border-b-2"
            >
              {muted ? <VolumeX className="size-5 text-[#B45309]" /> : <Volume2 className="size-5" />}
            </button>

            {/* Language Picker Trigger */}
            <button
              type="button"
              onClick={() => {
                playPopSound();
                setLangModalOpen(true);
              }}
              aria-label="تغيير اللغة"
              className="flex h-10 items-center gap-1.5 rounded-2xl border-2 border-[#C99B63] border-b-[4px] bg-[#FFFDF8] px-2.5 text-xs font-black text-[#3B2518] transition active:translate-y-[2px] active:border-b-2"
            >
              <Globe className="size-4 text-[#9E6E46]" />
              <span className="hidden sm:inline">{langInfo.native}</span>
              <span className="uppercase sm:hidden">{langInfo.code}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-3 pt-4 sm:px-5 sm:pt-6">
        {!activeWorld ? (
          <>
            {/* Giant Joyful Hero Continue Banner */}
            <section className="relative overflow-hidden rounded-[30px] border-2 border-[#C99B63]/65 border-b-[6px] bg-[#2D1A0E] shadow-[0_20px_40px_-20px_rgba(59,37,24,0.45)]">
              <img
                src={KIDS_WORLD_IMAGES[currentHeroWorld.id]}
                alt={currentHeroWorld.titleAr}
                className="h-56 w-full object-cover object-center sm:h-64"
              />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(25,14,8,0.18)_0%,rgba(34,18,8,0.72)_56%,rgba(34,18,8,0.9)_100%)]" />
              <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-7">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-2xl border border-white/30 bg-white/15 px-3 py-1 text-xs font-black text-[#FFF7E2] backdrop-blur-sm">
                    {langInfo.name} · {KIDS_QUESTIONS_PER_STAGE} سؤال / مرحلة
                  </span>
                  <Link
                    to="/kids"
                    onClick={() => playPopSound()}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-white/35 bg-[#FFFDF8]/92 px-3 py-1.5 text-xs font-black text-[#3B2518] shadow transition hover:bg-white active:scale-95"
                  >
                    <Gamepad2 className="size-4 text-[#D97706]" />
                    <span>الألعاب والقصص</span>
                  </Link>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-extrabold text-[#FDE68A]">
                      المرحلة القادمة #{nextStageNum} · {currentHeroWorld.titleAr}
                    </p>
                    <h2 className="font-display text-2xl font-black text-white drop-shadow sm:text-3xl">
                      كل مرحلة عالم ولون ولغز مختلف!
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        playPopSound();
                        navigate(`/kids-path/${nextStageNum}`);
                      }}
                      className="inline-flex h-14 items-center gap-2.5 rounded-2xl border-2 border-[#FFF1C2] border-b-[5px] bg-[linear-gradient(180deg,#FDE047_0%,#F59E0B_100%)] px-7 text-base font-black text-[#3B1D06] shadow-lg transition hover:brightness-105 active:translate-y-[2px] active:border-b-2"
                    >
                      <Play className="size-5 fill-current" />
                      <span>{completedCount > 0 ? `تابع المرحلة ${nextStageNum}` : "ابدأ المغامرة"}</span>
                    </button>

                    <div className="flex min-w-[160px] flex-1 flex-col gap-1">
                      <div className="flex items-center justify-between text-xs font-extrabold text-[#FFF3D6]">
                        <span>التقدم</span>
                        <span dir="ltr" className="tabular-nums">
                          {completedCount} / {KIDS_PATH_TOTAL_STAGES} ({overallPct}%)
                        </span>
                      </div>
                      <div className="h-3.5 w-full overflow-hidden rounded-full border border-white/35 bg-black/35 p-0.5">
                        <div
                          className="h-full rounded-full bg-[linear-gradient(90deg,#FDE047,#FB923C)] transition-all duration-500"
                          style={{ width: `${Math.max(overallPct, completedCount > 0 ? 4 : 2)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Section Title */}
            <div className="flex items-center justify-between px-1">
              <h2 className="font-display text-xl font-black text-[#3B2518]">
                اختر عالمك المفضّل
              </h2>
              <span className="text-xs font-bold text-[#8A6A52]">
                6 عوالم × 50 مرحلة
              </span>
            </div>

            {/* 6 Storybook 3D Illustrated World Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {KIDS_WORLDS.map((world) => {
                const worldDone = progress.completedStages.filter(
                  (s) => s >= world.startStage && s <= world.endStage,
                ).length;
                const worldStars = Object.entries(progress.stars).reduce((acc, [key, val]) => {
                  const n = Number(key);
                  return n >= world.startStage && n <= world.endStage ? acc + (val || 0) : acc;
                }, 0);
                const pct = Math.round((worldDone / 50) * 100);
                return (
                  <button
                    key={world.id}
                    type="button"
                    onClick={() => openWorld(world.id)}
                    className="group overflow-hidden rounded-[28px] border-2 border-[#DEC59E] border-b-[6px] bg-[#FFFDF8] text-right shadow-[0_14px_28px_-18px_rgba(59,37,24,0.35)] transition hover:-translate-y-0.5 hover:border-[#C99B63] active:translate-y-[2px] active:border-b-[3px]"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#F5E9D3]">
                      <img
                        src={KIDS_WORLD_IMAGES[world.id]}
                        alt={world.titleAr}
                        loading="lazy"
                        className="size-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <span
                        dir="ltr"
                        className="absolute left-3 top-3 rounded-xl border border-white/60 bg-[#2B180B]/72 px-2.5 py-1 text-xs font-black text-[#FFF7E2] backdrop-blur-sm tabular-nums"
                      >
                        {world.startStage}–{world.endStage}
                      </span>
                      <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-xl border border-white/70 bg-white/90 px-2.5 py-1 text-xs font-black text-[#3B2518] shadow-sm">
                        <Star className="size-3.5 fill-[#F59E0B] text-[#D97706]" />
                        <span dir="ltr" className="tabular-nums">
                          {worldStars} / 150
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2.5 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-black leading-snug text-[#3B2518]">
                            {world.titleAr}
                          </h3>
                          <p className="mt-0.5 text-xs font-semibold text-[#7A5D46]">
                            {world.subtitleAr}
                          </p>
                        </div>
                        <span
                          className="grid size-10 shrink-0 place-items-center rounded-2xl text-white shadow-sm transition group-hover:-translate-x-0.5"
                          style={{ backgroundColor: world.accentHex }}
                        >
                          <ChevronLeft className="size-5" strokeWidth={2.8} />
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-extrabold text-[#7A5D46]">
                          <span>{worldDone === 50 ? "مكتمل! 🎉" : `${worldDone} من 50 مرحلة`}</span>
                          <span dir="ltr" className="tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFE3CE]">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.max(pct, worldDone > 0 ? 5 : 0)}%`,
                              backgroundColor: world.accentHex,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          /* Selected World: 50 Uniquely Styled Picture Stage Tiles */
          <section className="space-y-4">
            <div className="relative overflow-hidden rounded-[28px] border-2 border-[#DEC59E] border-b-[6px] bg-[#2D1A0E]">
              <img
                src={KIDS_WORLD_IMAGES[activeWorld.id]}
                alt={activeWorld.titleAr}
                className="h-44 w-full object-cover sm:h-52"
              />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(25,14,8,0.12)_0%,rgba(28,15,7,0.84)_100%)]" />
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-4 sm:p-5">
                <div>
                  <h2 className="font-display text-2xl font-black text-white drop-shadow">
                    {activeWorld.titleAr}
                  </h2>
                  <p className="text-xs font-bold text-[#FDE68A]">
                    50 مرحلة مختلفة · {KIDS_QUESTIONS_PER_STAGE} سؤالاً متنوعاً بكل مرحلة
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeWorld}
                  className="inline-flex h-11 items-center gap-1.5 rounded-2xl border-2 border-white/60 bg-[#FFFDF8] px-4 text-sm font-black text-[#3B2518] shadow active:scale-95"
                >
                  <ArrowRight className="size-4" />
                  <span>كل العوالم</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {worldStages.map((stage) => {
                const earnedStars = progress.stars[stage.stageNumber] ?? 0;
                const done = completedSet.has(stage.stageNumber);
                const isNext = stage.stageNumber === nextStageNum;
                const stageTheme = getKidsThemeById(stage.themeId);
                return (
                  <button
                    key={stage.stageNumber}
                    type="button"
                    onClick={() => {
                      playPopSound();
                      navigate(`/kids-path/${stage.stageNumber}`);
                    }}
                    className={cn(
                      "relative flex flex-col items-center justify-between gap-1.5 rounded-[26px] border-2 border-b-[6px] p-3 text-center transition hover:-translate-y-0.5 active:translate-y-[2px] active:border-b-[2px]",
                      isNext && "ring-4 ring-[#FDE047]/80",
                    )}
                    style={{
                      backgroundColor: done ? "#F0FDF4" : stageTheme.tileBgHex,
                      borderColor: done ? "#4ADE80" : stageTheme.borderHex,
                    }}
                  >
                    {isNext && (
                      <span className="absolute -top-2.5 rounded-xl bg-[#F59E0B] px-2.5 py-0.5 text-[10px] font-black text-white shadow">
                        ابدأ هنا
                      </span>
                    )}

                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        dir="ltr"
                        className="grid size-7 place-items-center rounded-full text-[11px] font-black text-white tabular-nums shadow-sm"
                        style={{ backgroundColor: done ? "#16A34A" : stageTheme.accentHex }}
                      >
                        {stage.stageNumber}
                      </span>
                      <span
                        className="truncate rounded-full px-2 py-0.5 text-[9.5px] font-black"
                        style={{
                          backgroundColor: stageTheme.badgeBgHex,
                          color: stageTheme.badgeTextHex,
                        }}
                      >
                        {stage.missionLabelAr}
                      </span>
                    </div>

                    {/* Unique hero + secondary companion picture */}
                    <div className="relative flex items-center justify-center py-1">
                      <div
                        className="grid size-[68px] place-items-center rounded-full border-2 bg-white shadow-sm"
                        style={{ borderColor: stageTheme.borderHex }}
                      >
                        <KidsPathIllustration
                          artId={stage.heroArtId}
                          size={52}
                          accentHex={stageTheme.accentHex}
                        />
                      </div>
                      <div
                        className="-ms-4 mt-8 grid size-9 place-items-center rounded-full border-2 bg-white shadow"
                        style={{ borderColor: stageTheme.accentHex }}
                      >
                        <KidsPathIllustration
                          artId={stage.secondaryArtId}
                          size={26}
                          accentHex={stageTheme.accentHex}
                        />
                      </div>
                    </div>

                    <p className="line-clamp-1 text-[12px] font-black text-[#2E1B0E]">
                      {stage.titleAr}
                    </p>

                    <div className="flex w-full items-center justify-between pt-0.5">
                      <span className="text-[10px] font-extrabold text-[#7A5D46]">
                        {KIDS_QUESTIONS_PER_STAGE} سؤال
                      </span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={cn(
                              "size-3.5",
                              s <= earnedStars
                                ? "fill-[#F59E0B] text-[#D97706]"
                                : "fill-[#ECE2CE] text-[#D4C3A3]",
                            )}
                          />
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Simple 60-Language Picker Modal */}
      {langModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLangModalOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#2A1B12]/55 p-3 backdrop-blur-[2px] sm:items-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-[28px] border-2 border-[#C99B63] bg-[#FFFBF2] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5CFA9] p-4">
              <h2 className="font-display text-lg font-black text-[#3B2518]">
                اختر لغة الطفل (60 لغة)
              </h2>
              <button
                type="button"
                onClick={() => setLangModalOpen(false)}
                aria-label="إغلاق"
                className="grid size-10 place-items-center rounded-2xl bg-[#F2E5CE] text-[#3B2518]"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="border-b border-[#E5CFA9] p-3">
              <input
                type="search"
                value={langSearch}
                onChange={(e) => setLangSearch(e.target.value)}
                placeholder="ابحث عن لغة... (مثال: English, 中文)"
                className="h-12 w-full rounded-2xl border-2 border-[#DEC59E] bg-white px-4 text-sm font-bold text-[#3B2518] outline-none focus:border-[#D97706]"
              />
            </div>

            <div className="grid flex-1 grid-cols-2 gap-2 overflow-y-auto p-3">
              {filteredLangs.map((item) => {
                const active = item.code === lang;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      playPopSound();
                      updatePrefs({ active: item.code });
                      setLangModalOpen(false);
                      setLangSearch("");
                    }}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-2xl border-2 px-3 py-3 text-right transition active:scale-95",
                      active
                        ? "border-[#D97706] bg-[#FEF3C7] text-[#3B2518]"
                        : "border-[#E8D6B9] bg-white text-[#4E3624] hover:border-[#C99B63]",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black">{item.name}</p>
                      <p className="truncate text-[11px] font-bold text-[#8A6A52]">{item.native}</p>
                    </div>
                    {active && <Check className="size-4 shrink-0 text-[#D97706]" strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
