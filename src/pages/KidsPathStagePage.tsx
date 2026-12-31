import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Eye,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { KidsPathIllustration } from "../components/kids/KidsPathIllustration";
import {
  KIDS_PATH_TOTAL_STAGES,
  buildKidsStage,
} from "../data/kidsPath/generator";
import { useKidsPathProgress } from "../data/kidsPath/progress";
import { getKidsMotifStyle } from "../data/kidsPath/themes";
import { KIDS_WORLD_IMAGES } from "../data/kidsPath/worldImages";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import {
  isKidSfxMuted,
  playGentleRetry,
  playPopSound,
  playStarFanfare,
  playSuccessChime,
  setKidSfxMuted,
} from "../lib/kidSounds";
import { formatReadablePron } from "../lib/ipaToArabic";
import { canUseExamPaths, getTargetTextDir, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";
import { playAudio, stopAudio } from "../utils/audioEngine";

const KIND_BADGE_AR: Record<string, string> = {
  learn_card: "كلمة جديدة",
  listen_pick_pic: "استمع واختر",
  pic_pick_word: "اقرأ الصورة",
  count_pics: "تحدي العدّ",
  match_pair: "توأم الصورة",
  shadow_match: "لغز الظل",
  odd_one_out: "المختلف",
  big_small: "الحجم",
  pattern_next: "أكمل النمط",
  missing_letter: "الحرف الناقص",
  memory_flash: "لعبة الذاكرة",
};

export function KidsPathStagePage() {
  const { stageNumber: stageParam } = useParams();
  const navigate = useNavigate();
  const { user, ready: authReady } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const hasExamAccess = canUseExamPaths(user?.id, isDev);
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const targetDir = getTargetTextDir(lang);

  const stageNum = Math.max(
    1,
    Math.min(KIDS_PATH_TOTAL_STAGES, Math.floor(Number(stageParam) || 1)),
  );

  const bundle = useMemo(() => buildKidsStage(lang, stageNum), [lang, stageNum]);
  const { theme } = bundle;
  const motifStyle = useMemo(
    () => getKidsMotifStyle(theme.motif, theme.motifColor),
    [theme.motif, theme.motifColor],
  );
  const { completeStage } = useKidsPathProgress(lang, user?.id);

  const [qIndex, setQIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => isKidSfxMuted());
  const [memoryPhase, setMemoryPhase] = useState<"show" | "guess">("show");
  const autoPlayedRef = useRef<string>("");

  const currentQuestion = bundle.questions[qIndex];
  const progressPct = Math.round(((qIndex + (solved ? 1 : 0)) / bundle.questions.length) * 100);

  // Reset when stage or language changes
  useEffect(() => {
    setQIndex(0);
    setSelectedId(null);
    setWrongIds([]);
    setSolved(false);
    setMistakes(0);
    setStreak(0);
    setFinished(false);
    setMemoryPhase("show");
    autoPlayedRef.current = "";
    stopAudio();
  }, [stageNum, lang]);

  // Memory flash countdown
  useEffect(() => {
    if (finished || !currentQuestion || currentQuestion.kind !== "memory_flash") {
      return undefined;
    }
    setMemoryPhase("show");
    const t = window.setTimeout(() => setMemoryPhase("guess"), 1900);
    return () => window.clearTimeout(t);
  }, [currentQuestion, finished]);

  const speakWord = useCallback(
    (word: string) => {
      if (!word) return;
      playAudio(word, {
        lang: bundle.ttsLang,
        rate: 0.85,
        exactRate: true,
        isVocab: true,
        key: `kids-${bundle.lang}-${word}-${Date.now()}`,
      });
    },
    [bundle.lang, bundle.ttsLang],
  );

  // Gently auto-speak on new visual question
  useEffect(() => {
    if (!authReady || !hasExamAccess || finished || !currentQuestion) return;
    const key = `${lang}:${stageNum}:${currentQuestion.id}`;
    if (autoPlayedRef.current === key) return;
    autoPlayedRef.current = key;
    if (
      currentQuestion.kind === "learn_card" ||
      currentQuestion.kind === "listen_pick_pic" ||
      currentQuestion.kind === "memory_flash" ||
      currentQuestion.kind === "match_pair"
    ) {
      const t = window.setTimeout(() => speakWord(currentQuestion.target.word), 160);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [authReady, currentQuestion, finished, hasExamAccess, lang, stageNum, speakWord]);

  useEffect(() => () => stopAudio(), []);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setKidSfxMuted(next);
    if (!next) playPopSound();
  };

  const handleChooseOption = (optionId: string, spokenWord?: string) => {
    if (solved || !currentQuestion) return;
    setSelectedId(optionId);

    if (optionId === currentQuestion.correctId) {
      setSolved(true);
      setStreak((s) => s + 1);
      playSuccessChime();
      if (
        currentQuestion.kind === "count_pics" ||
        currentQuestion.kind === "missing_letter" ||
        currentQuestion.kind === "shadow_match" ||
        currentQuestion.kind === "pattern_next" ||
        currentQuestion.kind === "odd_one_out" ||
        currentQuestion.kind === "big_small"
      ) {
        window.setTimeout(() => speakWord(currentQuestion.target.word), 140);
      } else if (spokenWord) {
        window.setTimeout(() => speakWord(spokenWord), 140);
      }
    } else {
      playGentleRetry();
      setMistakes((m) => m + 1);
      setStreak(0);
      setWrongIds((prev) => (prev.includes(optionId) ? prev : [...prev, optionId]));
      if (spokenWord) {
        window.setTimeout(() => speakWord(spokenWord), 220);
      }
    }
  };

  const handleNext = () => {
    playPopSound();
    stopAudio();
    if (qIndex + 1 >= bundle.questions.length) {
      const earnedStars = mistakes <= 3 ? 3 : mistakes <= 7 ? 2 : 1;
      completeStage(stageNum, earnedStars);
      setFinished(true);
      playStarFanfare();
      return;
    }
    setQIndex((i) => i + 1);
    setSelectedId(null);
    setWrongIds([]);
    setSolved(false);
    setMemoryPhase("show");
  };

  const handleReplay = () => {
    playPopSound();
    setQIndex(0);
    setSelectedId(null);
    setWrongIds([]);
    setSolved(false);
    setMistakes(0);
    setStreak(0);
    setFinished(false);
    setMemoryPhase("show");
    autoPlayedRef.current = "";
  };

  const earnedStars = mistakes <= 3 ? 3 : mistakes <= 7 ? 2 : 1;
  const canGoNext = currentQuestion?.kind === "learn_card" || solved;
  const getPron = (word: string) => formatReadablePron("", word, bundle.lang);

  if (!authReady) return null;
  if (!hasExamAccess) return <Navigate to="/paths" replace />;

  if (finished) {
    return (
      <div
        dir="rtl"
        className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden p-5 text-center text-[#3B2518]"
        style={{ background: theme.bgGradient }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={motifStyle}
        />
        <div
          className="relative z-10 w-full max-w-md space-y-5 rounded-[34px] border-2 border-b-[8px] p-7 shadow-[0_26px_55px_-22px_rgba(40,25,10,0.4)]"
          style={{
            backgroundColor: theme.surfaceBg,
            borderColor: theme.borderHex,
          }}
        >
          <div className="flex justify-center gap-2">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={cn(
                  "size-14 transition-all duration-500",
                  s <= earnedStars
                    ? "scale-110 fill-[#F59E0B] text-[#B45309] drop-shadow"
                    : "fill-[#ECE2CE] text-[#D4C3A3]",
                )}
              />
            ))}
          </div>

          <div className="flex items-center justify-center gap-2">
            <div
              className="grid size-28 place-items-center rounded-full border-4 bg-white shadow-inner"
              style={{ borderColor: theme.borderHex }}
            >
              <KidsPathIllustration
                artId={bundle.heroArtId}
                size={84}
                accentHex={theme.accentHex}
              />
            </div>
            <div
              className="-ms-6 mt-12 grid size-16 place-items-center rounded-full border-4 bg-white shadow"
              style={{ borderColor: theme.accentHex }}
            >
              <KidsPathIllustration
                artId={bundle.secondaryArtId}
                size={46}
                accentHex={theme.accentHex}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div
              className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black"
              style={{ backgroundColor: theme.badgeBgHex, color: theme.badgeTextHex }}
            >
              <Sparkles className="size-3.5" />
              <span>أكملت {bundle.questions.length} سؤال في المرحلة {stageNum}!</span>
            </div>
            <h1 className="font-display text-3xl font-black text-[#3B2518]">
              أحسنت يا بطل!
            </h1>
            <p className="text-sm font-bold text-[#6E543E]">
              {bundle.titleAr} · {earnedStars} من 3 نجوم
            </p>
          </div>

          <div className="flex flex-col gap-3 pt-2">
            {stageNum < KIDS_PATH_TOTAL_STAGES ? (
              <button
                type="button"
                onClick={() => {
                  playPopSound();
                  navigate(`/kids-path/${stageNum + 1}`);
                }}
                className="flex h-16 w-full items-center justify-center gap-2 rounded-[24px] border-2 border-b-[6px] text-lg font-black shadow-lg transition active:translate-y-[2px] active:border-b-2"
                style={{
                  background: theme.buttonGradient,
                  borderColor: theme.buttonBorderHex,
                  color: theme.buttonTextHex,
                }}
              >
                <span>المرحلة التالية ({stageNum + 1})</span>
                <ArrowLeft className="size-6" strokeWidth={2.8} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/kids-path")}
                className="flex h-16 w-full items-center justify-center gap-2 rounded-[24px] border-2 border-[#86EFAC] border-b-[6px] bg-[#22C55E] text-lg font-black text-white shadow-lg"
              >
                <span>أنهيت كل الـ 300 مرحلة!</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleReplay}
                className="flex h-14 items-center justify-center gap-2 rounded-2xl border-2 border-b-[4px] bg-white text-sm font-black text-[#3B2518] active:translate-y-[2px] active:border-b-2"
                style={{ borderColor: theme.borderHex }}
              >
                <RotateCcw className="size-4" />
                <span>إعادة المرحلة</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(`/kids-path?world=${bundle.worldId}`)}
                className="flex h-14 items-center justify-center gap-2 rounded-2xl border-2 border-b-[4px] text-sm font-black text-[#3B2518] active:translate-y-[2px] active:border-b-2"
                style={{ backgroundColor: theme.accentSoftHex, borderColor: theme.borderHex }}
              >
                <span>خريطة العوالم</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden text-[#3B2518]"
      style={{ background: theme.bgGradient }}
    >
      {/* Unique stage decorative motif */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={motifStyle}
      />

      {/* Super Simple Kid Top Header */}
      <header
        className="relative z-10 shrink-0 border-b-2 bg-white/88 px-3 py-2.5 backdrop-blur-md sm:px-5"
        style={{ borderColor: theme.borderHex }}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => {
              stopAudio();
              navigate(`/kids-path?world=${bundle.worldId}`);
            }}
            aria-label="خروج"
            className="grid size-12 shrink-0 place-items-center rounded-2xl border-2 border-b-[4px] bg-white text-[#3B2518] active:translate-y-[2px] active:border-b-2"
            style={{ borderColor: theme.borderHex }}
          >
            <X className="size-6" strokeWidth={2.8} />
          </button>

          {/* Smooth 25-Question Progress Bar */}
          <div className="flex flex-1 flex-col gap-1.5 min-w-0">
            <div className="flex items-center justify-between gap-2 text-[11px] font-black">
              <span
                className="truncate rounded-full px-2 py-0.5"
                style={{ backgroundColor: theme.badgeBgHex, color: theme.badgeTextHex }}
              >
                {bundle.titleAr}
              </span>
              <span className="shrink-0 tabular-nums text-[#5B4331]">
                {qIndex + 1} / {bundle.questions.length}
              </span>
            </div>
            <div className="h-3.5 w-full overflow-hidden rounded-full bg-white/90 p-0.5 ring-1 ring-black/10">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(progressPct, 4)}%`,
                  background: theme.buttonGradient,
                }}
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {streak >= 2 && (
              <div
                dir="ltr"
                className="hidden h-10 items-center gap-1 rounded-2xl border-2 border-[#F59E0B] bg-[#FEF3C7] px-2 text-xs font-black text-[#92400E] tabular-nums sm:flex"
              >
                <Star className="size-3.5 fill-[#F59E0B] text-[#B45309]" />
                <span>{streak}</span>
              </div>
            )}
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? "تشغيل الصوت" : "كتم الصوت"}
              className="grid size-12 shrink-0 place-items-center rounded-2xl border-2 border-b-[4px] bg-white text-[#5B3A1F] active:translate-y-[2px] active:border-b-2"
              style={{ borderColor: theme.borderHex }}
            >
              {muted ? <VolumeX className="size-6 text-[#B45309]" /> : <Volume2 className="size-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Play Area */}
      <main className="relative z-10 flex-1 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5">
        <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center gap-4">
          {/* Compact Theme / Mission Badge */}
          <div
            className="flex flex-wrap items-center justify-center gap-2 rounded-full border-2 bg-white/92 py-1 pl-3 pr-1.5 shadow-sm"
            style={{ borderColor: theme.borderHex }}
          >
            <img
              src={KIDS_WORLD_IMAGES[bundle.worldId]}
              alt=""
              className="size-7 rounded-full object-cover"
            />
            <span className="text-xs font-black text-[#3B2518]">{bundle.missionLabelAr}</span>
            <span
              className="rounded-full px-2 py-0.5 text-[10.5px] font-black"
              style={{ backgroundColor: theme.badgeBgHex, color: theme.badgeTextHex }}
            >
              {KIND_BADGE_AR[currentQuestion.kind] || "تحدي"}
            </span>
          </div>

          {/* Big Clear Arabic Prompt */}
          <h1 className="text-center font-display text-2xl font-black leading-snug text-[#2E1B0E] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] sm:text-[28px]">
            {currentQuestion.promptAr}
          </h1>

          {/* 1. LEARN CARD */}
          {currentQuestion.kind === "learn_card" && (
            <div
              className="flex w-full max-w-sm flex-col items-center gap-4 rounded-[34px] border-2 border-b-[8px] p-6 text-center shadow-[0_18px_40px_-20px_rgba(59,37,24,0.3)]"
              style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderHex }}
            >
              <button
                type="button"
                onClick={() => speakWord(currentQuestion.target.word)}
                className="grid size-48 place-items-center rounded-full border-4 bg-white shadow-inner transition hover:scale-105 active:scale-95"
                style={{ borderColor: theme.accentHex }}
              >
                <KidsPathIllustration
                  artId={currentQuestion.target.artId}
                  size={146}
                  accentHex={currentQuestion.target.accentHex}
                />
              </button>

              <div className="space-y-1.5">
                <p
                  dir={targetDir}
                  className="font-display text-4xl font-black tracking-tight text-[#2E1B0E]"
                >
                  {currentQuestion.target.word}
                </p>
                {getPron(currentQuestion.target.word) && (
                  <p
                    className="inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-sm font-black"
                    style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                  >
                    <span>اللفظ: {getPron(currentQuestion.target.word)}</span>
                  </p>
                )}
                <p className="text-xl font-extrabold" style={{ color: theme.accentHex }}>
                  {currentQuestion.target.labelAr}
                </p>
              </div>

              <button
                type="button"
                onClick={() => speakWord(currentQuestion.target.word)}
                className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-b-[5px] text-base font-black shadow transition hover:brightness-105 active:translate-y-[2px] active:border-b-2"
                style={{
                  background: theme.buttonGradient,
                  borderColor: theme.buttonBorderHex,
                  color: theme.buttonTextHex,
                }}
              >
                <Volume2 className="size-6" />
                <span>اسمع الكلمة</span>
              </button>
            </div>
          )}

          {/* 2. LISTEN & PICK PICTURE */}
          {currentQuestion.kind === "listen_pick_pic" && (
            <div className="w-full space-y-3.5">
              <div className="flex flex-col items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => speakWord(currentQuestion.target.word)}
                  className="flex h-16 items-center gap-3 rounded-[26px] border-4 border-b-[6px] px-7 shadow-lg transition hover:scale-105 active:translate-y-[2px] active:border-b-[3px] sm:h-18"
                  style={{
                    background: theme.buttonGradient,
                    borderColor: theme.buttonBorderHex,
                    color: theme.buttonTextHex,
                  }}
                >
                  <Volume2 className="size-8" strokeWidth={2.6} />
                  <span className="font-display text-xl font-black">اضغط للاستماع</span>
                </button>

                <button
                  type="button"
                  onClick={() => speakWord(currentQuestion.target.word)}
                  className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-0.5 rounded-2xl border-2 bg-white/95 px-4 py-2 shadow-sm transition active:scale-95"
                  style={{ borderColor: theme.borderHex }}
                >
                  <span
                    dir={targetDir}
                    className="font-display text-2xl font-black leading-none text-[#2E1B0E]"
                  >
                    {currentQuestion.target.word}
                  </span>
                  {getPron(currentQuestion.target.word) && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-sm font-black"
                      style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                    >
                      اللفظ: {getPron(currentQuestion.target.word)}
                    </span>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {currentQuestion.options.map((opt) => {
                  const isCorrect = opt.id === currentQuestion.correctId;
                  const isWrong = wrongIds.includes(opt.id);
                  const isPicked = solved && isCorrect;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleChooseOption(opt.id, opt.word)}
                      className={cn(
                        "relative flex min-h-[132px] flex-col items-center justify-center gap-1.5 rounded-[26px] border-[3px] border-b-[6px] p-2.5 transition active:translate-y-[2px] active:border-b-[2px] sm:min-h-[156px]",
                        isPicked
                          ? "border-[#16A34A] bg-[#DCFCE7] ring-4 ring-[#86EFAC]/70 scale-[1.02]"
                          : isWrong
                            ? "border-[#F97316] bg-[#FFEDD5] opacity-75"
                            : "bg-white hover:scale-[1.02]",
                      )}
                      style={!isPicked && !isWrong ? { borderColor: theme.borderHex } : undefined}
                    >
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={`استمع إلى ${opt.word}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          speakWord(opt.word);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                            speakWord(opt.word);
                          }
                        }}
                        className="absolute left-2.5 top-2.5 grid size-8 place-items-center rounded-full shadow-sm active:scale-90"
                        style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                      >
                        <Volume2 className="size-4" />
                      </span>
                      <KidsPathIllustration
                        artId={opt.artId}
                        size={90}
                        accentHex={opt.accentHex}
                      />
                      {isPicked && (
                        <span className="text-sm font-black text-[#15803D]">
                          {opt.labelAr} ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. PICTURE -> PICK WORD */}
          {currentQuestion.kind === "pic_pick_word" && (
            <div className="w-full space-y-5">
              <button
                type="button"
                onClick={() => speakWord(currentQuestion.target.word)}
                aria-label={`استمع إلى ${currentQuestion.target.word}`}
                className="relative mx-auto grid size-44 place-items-center rounded-[34px] border-2 border-b-[6px] bg-white shadow-md transition hover:scale-105 active:scale-95 sm:size-48"
                style={{ borderColor: theme.borderHex }}
              >
                <span
                  className="absolute left-3 top-3 grid size-9 place-items-center rounded-full shadow-sm"
                  style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                >
                  <Volume2 className="size-4.5" />
                </span>
                <KidsPathIllustration
                  artId={currentQuestion.target.artId}
                  size={134}
                  accentHex={currentQuestion.target.accentHex}
                />
              </button>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {currentQuestion.options.map((opt) => {
                  const isCorrect = opt.id === currentQuestion.correctId;
                  const isWrong = wrongIds.includes(opt.id);
                  const isPicked = solved && isCorrect;
                  return (
                    <div
                      key={opt.id}
                      className={cn(
                        "flex min-h-[76px] items-center gap-2 rounded-[24px] border-2 border-b-[5px] p-2 transition",
                        isPicked
                          ? "border-[#16A34A] bg-[#DCFCE7] ring-4 ring-[#86EFAC]/70"
                          : isWrong
                            ? "border-[#F97316] bg-[#FFEDD5] opacity-70"
                            : "bg-white",
                      )}
                      style={!isPicked && !isWrong ? { borderColor: theme.borderHex } : undefined}
                    >
                      <button
                        type="button"
                        onClick={() => speakWord(opt.word)}
                        aria-label={`استمع إلى ${opt.word}`}
                        className="grid size-12 shrink-0 place-items-center rounded-2xl active:scale-90"
                        style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                      >
                        <Volume2 className="size-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChooseOption(opt.id, opt.word)}
                        className="flex flex-1 flex-col items-center justify-center px-2 py-2 text-center active:scale-95"
                      >
                        <span
                          dir={targetDir}
                          className="font-display text-2xl font-black text-[#2E1B0E]"
                        >
                          {opt.word}
                        </span>
                        {getPron(opt.word) && (
                          <span className="text-xs font-extrabold text-[#7A5D46]">
                            اللفظ: {getPron(opt.word)}
                          </span>
                        )}
                        {isPicked && (
                          <span className="text-xs font-black text-[#15803D]">
                            {opt.labelAr} ✓
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. COUNT PICTURES (1..8) */}
          {currentQuestion.kind === "count_pics" && (
            <div className="w-full space-y-5">
              <div
                className="flex min-h-[164px] flex-wrap items-center justify-center gap-2.5 rounded-[30px] border-2 border-b-[6px] bg-white p-4 shadow-md"
                style={{ borderColor: theme.borderHex }}
              >
                {Array.from({ length: currentQuestion.countTarget || 1 }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      playPopSound();
                      speakWord(currentQuestion.target.word);
                    }}
                    aria-label={`استمع إلى ${currentQuestion.target.word}`}
                    className="rounded-2xl p-2 transition hover:scale-110 active:scale-90"
                    style={{ backgroundColor: theme.accentSoftHex }}
                  >
                    <KidsPathIllustration
                      artId={currentQuestion.target.artId}
                      size={(currentQuestion.countTarget || 1) >= 6 ? 62 : 76}
                      accentHex={currentQuestion.target.accentHex}
                    />
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                {currentQuestion.options.map((opt) => {
                  const isCorrect = opt.id === currentQuestion.correctId;
                  const isWrong = wrongIds.includes(opt.id);
                  const isPicked = solved && isCorrect;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleChooseOption(opt.id, opt.word)}
                      className={cn(
                        "flex min-h-[96px] flex-col items-center justify-center rounded-[26px] border-2 border-b-[6px] p-3 transition active:translate-y-[2px] active:border-b-[2px]",
                        isPicked
                          ? "border-[#16A34A] bg-[#DCFCE7] text-[#15803D] ring-4 ring-[#86EFAC]/70"
                          : isWrong
                            ? "border-[#F97316] bg-[#FFEDD5] text-[#C2410C] opacity-70"
                            : "bg-white text-[#2E1B0E]",
                      )}
                      style={!isPicked && !isWrong ? { borderColor: theme.borderHex } : undefined}
                    >
                      <span className="font-display text-4xl font-black tabular-nums">
                        {opt.word}
                      </span>
                      <span className="text-xs font-extrabold text-[#7A5D46]">
                        {opt.labelAr}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. MATCH PAIR */}
          {currentQuestion.kind === "match_pair" && (
            <div className="w-full space-y-5">
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakWord(currentQuestion.target.word)}
                  aria-label={`استمع إلى ${currentQuestion.target.word}`}
                  className="relative grid size-36 place-items-center rounded-[30px] border-4 bg-white shadow-md transition active:scale-95"
                  style={{ borderColor: theme.accentHex }}
                >
                  <span
                    className="absolute left-2 top-2 grid size-8 place-items-center rounded-full shadow-sm"
                    style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                  >
                    <Volume2 className="size-4" />
                  </span>
                  <KidsPathIllustration
                    artId={currentQuestion.target.artId}
                    size={104}
                    accentHex={currentQuestion.target.accentHex}
                  />
                </button>
                <div className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 rounded-2xl border-2 bg-white/95 px-3.5 py-1.5 shadow-sm" style={{ borderColor: theme.borderHex }}>
                  <span dir={targetDir} className="font-display text-lg font-black text-[#2E1B0E]">
                    {currentQuestion.target.word}
                  </span>
                  {getPron(currentQuestion.target.word) && (
                    <span className="rounded-full px-2 py-0.5 text-xs font-black" style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}>
                      اللفظ: {getPron(currentQuestion.target.word)}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                {currentQuestion.options.map((opt) => {
                  const isCorrect = opt.id === currentQuestion.correctId;
                  const isWrong = wrongIds.includes(opt.id);
                  const isPicked = solved && isCorrect;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleChooseOption(opt.id, opt.word)}
                      className={cn(
                        "relative flex min-h-[144px] flex-col items-center justify-center gap-1 rounded-[28px] border-[3px] border-b-[6px] p-3 transition active:translate-y-[2px] active:border-b-[2px]",
                        isPicked
                          ? "border-[#16A34A] bg-[#DCFCE7] ring-4 ring-[#86EFAC]/70"
                          : isWrong
                            ? "border-[#F97316] bg-[#FFEDD5] opacity-75"
                            : "bg-white",
                      )}
                      style={!isPicked && !isWrong ? { borderColor: theme.borderHex } : undefined}
                    >
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={`استمع إلى ${opt.word}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          speakWord(opt.word);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                            speakWord(opt.word);
                          }
                        }}
                        className="absolute left-2.5 top-2.5 grid size-8 place-items-center rounded-full shadow-sm active:scale-90"
                        style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                      >
                        <Volume2 className="size-4" />
                      </span>
                      <KidsPathIllustration
                        artId={opt.artId}
                        size={96}
                        accentHex={opt.accentHex}
                      />
                      {isPicked && (
                        <span className="text-xs font-black text-[#15803D]">رائع! ✓</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. SHADOW MATCH */}
          {currentQuestion.kind === "shadow_match" && (
            <div className="w-full space-y-5">
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakWord(currentQuestion.target.word)}
                  aria-label="استمع لتلميح الظل"
                  className={cn(
                    "relative grid size-40 place-items-center rounded-[32px] border-4 shadow-md transition-all duration-500 active:scale-95",
                    solved ? "bg-white" : "bg-[#E2E8F0]",
                  )}
                  style={{ borderColor: solved ? "#16A34A" : "#334155" }}
                >
                  <span
                    className="absolute left-2.5 top-2.5 grid size-8 place-items-center rounded-full bg-white/90 text-[#334155] shadow-sm"
                  >
                    <Volume2 className="size-4" />
                  </span>
                  <KidsPathIllustration
                    artId={currentQuestion.target.artId}
                    size={112}
                    accentHex={currentQuestion.target.accentHex}
                    className={cn(
                      "transition-all duration-500",
                      solved ? "brightness-100" : "brightness-0 opacity-85 drop-shadow",
                    )}
                  />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                {currentQuestion.options.map((opt) => {
                  const isCorrect = opt.id === currentQuestion.correctId;
                  const isWrong = wrongIds.includes(opt.id);
                  const isPicked = solved && isCorrect;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleChooseOption(opt.id, opt.word)}
                      className={cn(
                        "relative flex min-h-[144px] flex-col items-center justify-center gap-1 rounded-[28px] border-[3px] border-b-[6px] p-3 transition active:translate-y-[2px] active:border-b-[2px]",
                        isPicked
                          ? "border-[#16A34A] bg-[#DCFCE7] ring-4 ring-[#86EFAC]/70"
                          : isWrong
                            ? "border-[#F97316] bg-[#FFEDD5] opacity-75"
                            : "bg-white",
                      )}
                      style={!isPicked && !isWrong ? { borderColor: theme.borderHex } : undefined}
                    >
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={`استمع إلى ${opt.word}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          speakWord(opt.word);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                            speakWord(opt.word);
                          }
                        }}
                        className="absolute left-2.5 top-2.5 grid size-8 place-items-center rounded-full shadow-sm active:scale-90"
                        style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                      >
                        <Volume2 className="size-4" />
                      </span>
                      <KidsPathIllustration
                        artId={opt.artId}
                        size={96}
                        accentHex={opt.accentHex}
                      />
                      {isPicked && (
                        <div className="flex flex-col items-center">
                          <span className="text-xs font-black text-[#15803D]">
                            {opt.labelAr} · {opt.word} ✓
                          </span>
                          {getPron(opt.word) && (
                            <span className="text-[11px] font-bold text-[#15803D]/85">
                              اللفظ: {getPron(opt.word)}
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 7. ODD ONE OUT */}
          {currentQuestion.kind === "odd_one_out" && (
            <div className="w-full space-y-4">
              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                {currentQuestion.options.map((opt) => {
                  const isCorrect = opt.id === currentQuestion.correctId;
                  const isWrong = wrongIds.includes(opt.id);
                  const isPicked = solved && isCorrect;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleChooseOption(opt.id, opt.word)}
                      className={cn(
                        "relative flex min-h-[156px] flex-col items-center justify-center gap-2 rounded-[28px] border-[3px] border-b-[6px] p-3 transition active:translate-y-[2px] active:border-b-[2px]",
                        isPicked
                          ? "border-[#16A34A] bg-[#DCFCE7] ring-4 ring-[#86EFAC]/70 scale-[1.03]"
                          : isWrong
                            ? "border-[#F97316] bg-[#FFEDD5] opacity-75"
                            : "bg-white hover:scale-[1.02]",
                      )}
                      style={!isPicked && !isWrong ? { borderColor: theme.borderHex } : undefined}
                    >
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={`استمع إلى ${opt.word}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          speakWord(opt.word);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                            speakWord(opt.word);
                          }
                        }}
                        className="absolute left-2.5 top-2.5 grid size-8 place-items-center rounded-full shadow-sm active:scale-90"
                        style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                      >
                        <Volume2 className="size-4" />
                      </span>
                      <KidsPathIllustration
                        artId={opt.artId}
                        size={98}
                        accentHex={opt.accentHex}
                      />
                      <span className="text-xs font-extrabold text-[#6E543E]">
                        {opt.labelAr}
                      </span>
                      <span className="text-[11px] font-black text-[#4B3423]" dir="auto">
                        <span dir={targetDir}>{opt.word}</span>
                        {getPron(opt.word) ? ` · ${getPron(opt.word)}` : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 8. BIGGER OR SMALLER */}
          {currentQuestion.kind === "big_small" && (
            <div className="grid w-full grid-cols-2 gap-4">
              {currentQuestion.options.map((opt) => {
                const isCorrect = opt.id === currentQuestion.correctId;
                const isWrong = wrongIds.includes(opt.id);
                const isPicked = solved && isCorrect;
                const pxSize = Math.round(92 * (opt.scale ?? 1));
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChooseOption(opt.id, opt.word)}
                    className={cn(
                      "relative flex min-h-[210px] flex-col items-center justify-center gap-3 rounded-[32px] border-[3px] border-b-[7px] p-4 transition active:translate-y-[2px] active:border-b-[2px]",
                      isPicked
                        ? "border-[#16A34A] bg-[#DCFCE7] ring-4 ring-[#86EFAC]/70"
                        : isWrong
                          ? "border-[#F97316] bg-[#FFEDD5] opacity-75"
                          : "bg-white hover:scale-[1.02]",
                    )}
                    style={!isPicked && !isWrong ? { borderColor: theme.borderHex } : undefined}
                  >
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={`استمع إلى ${opt.word}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        speakWord(opt.word);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.stopPropagation();
                          speakWord(opt.word);
                        }
                      }}
                      className="absolute left-3 top-3 grid size-8 place-items-center rounded-full shadow-sm active:scale-90"
                      style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                    >
                      <Volume2 className="size-4" />
                    </span>
                    <KidsPathIllustration
                      artId={opt.artId}
                      size={pxSize}
                      accentHex={opt.accentHex}
                    />
                    <span className="text-sm font-black text-[#4B3423]">{opt.labelAr}</span>
                    <span className="text-[11px] font-extrabold text-[#7A5D46]" dir="auto">
                      <span dir={targetDir}>{opt.word}</span>
                      {getPron(opt.word) ? ` · ${getPron(opt.word)}` : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* 9. PATTERN NEXT */}
          {currentQuestion.kind === "pattern_next" && (
            <div className="w-full space-y-5">
              <div
                className="flex flex-wrap items-center justify-center gap-2 rounded-[28px] border-2 border-b-[6px] bg-white p-3.5 shadow-md"
                style={{ borderColor: theme.borderHex }}
              >
                {(currentQuestion.patternItems ?? []).map((item, idx) => (
                  <button
                    key={`${item.artId}-${idx}`}
                    type="button"
                    onClick={() => speakWord(item.word)}
                    aria-label={`استمع إلى ${item.word}`}
                    className="grid size-16 place-items-center rounded-2xl border-2 bg-[#FFFBF2] transition hover:scale-105 active:scale-95 sm:size-[72px]"
                    style={{ borderColor: theme.borderHex }}
                  >
                    <KidsPathIllustration
                      artId={item.artId}
                      size={50}
                      accentHex={item.accentHex}
                    />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => speakWord(currentQuestion.target.word)}
                  aria-label="استمع للصورة المطلوبة"
                  className={cn(
                    "grid size-16 place-items-center rounded-2xl border-2 border-dashed transition active:scale-95 sm:size-[72px]",
                    solved ? "border-[#16A34A] bg-[#DCFCE7]" : "animate-pulse",
                  )}
                  style={!solved ? { borderColor: theme.accentHex, backgroundColor: theme.accentSoftHex } : undefined}
                >
                  {solved ? (
                    <KidsPathIllustration
                      artId={currentQuestion.target.artId}
                      size={50}
                      accentHex={currentQuestion.target.accentHex}
                    />
                  ) : (
                    <HelpCircle className="size-8" style={{ color: theme.accentHex }} />
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                {currentQuestion.options.map((opt) => {
                  const isCorrect = opt.id === currentQuestion.correctId;
                  const isWrong = wrongIds.includes(opt.id);
                  const isPicked = solved && isCorrect;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleChooseOption(opt.id, opt.word)}
                      className={cn(
                        "relative flex min-h-[136px] flex-col items-center justify-center gap-1 rounded-[28px] border-[3px] border-b-[6px] p-3 transition active:translate-y-[2px] active:border-b-[2px]",
                        isPicked
                          ? "border-[#16A34A] bg-[#DCFCE7] ring-4 ring-[#86EFAC]/70"
                          : isWrong
                            ? "border-[#F97316] bg-[#FFEDD5] opacity-75"
                            : "bg-white",
                      )}
                      style={!isPicked && !isWrong ? { borderColor: theme.borderHex } : undefined}
                    >
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={`استمع إلى ${opt.word}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          speakWord(opt.word);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                            speakWord(opt.word);
                          }
                        }}
                        className="absolute left-2.5 top-2.5 grid size-8 place-items-center rounded-full shadow-sm active:scale-90"
                        style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                      >
                        <Volume2 className="size-4" />
                      </span>
                      <KidsPathIllustration
                        artId={opt.artId}
                        size={88}
                        accentHex={opt.accentHex}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 10. MISSING LETTER */}
          {currentQuestion.kind === "missing_letter" && (
            <div className="w-full space-y-5">
              <div
                className="mx-auto flex max-w-sm flex-col items-center gap-3 rounded-[30px] border-2 border-b-[6px] bg-white p-5 shadow-md"
                style={{ borderColor: theme.borderHex }}
              >
                <button
                  type="button"
                  onClick={() => speakWord(currentQuestion.target.word)}
                  aria-label={`استمع إلى ${currentQuestion.target.word}`}
                  className="relative rounded-3xl p-2 transition hover:scale-105 active:scale-95"
                  style={{ backgroundColor: theme.accentSoftHex }}
                >
                  <span
                    className="absolute left-2 top-2 grid size-8 place-items-center rounded-full bg-white shadow-sm"
                    style={{ color: theme.accentHex }}
                  >
                    <Volume2 className="size-4" />
                  </span>
                  <KidsPathIllustration
                    artId={currentQuestion.target.artId}
                    size={112}
                    accentHex={currentQuestion.target.accentHex}
                  />
                </button>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <p className="text-sm font-black text-[#7A5D46]">
                    {currentQuestion.target.labelAr}
                  </p>
                  {getPron(currentQuestion.target.word) && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-black"
                      style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                    >
                      اللفظ: {getPron(currentQuestion.target.word)}
                    </span>
                  )}
                </div>
                <div
                  dir={targetDir}
                  className="flex flex-wrap items-center justify-center gap-1.5 text-3xl font-black tracking-wider sm:text-4xl"
                >
                  {Array.from(solved ? currentQuestion.target.word : currentQuestion.maskedWord || currentQuestion.target.word).map(
                    (ch, idx) => (
                      <span
                        key={idx}
                        className={cn(
                          "inline-grid min-w-[40px] place-items-center rounded-xl border-2 px-2 py-1 font-display",
                          ch === "_"
                            ? "animate-pulse border-dashed bg-[#FFF3C4] text-[#D97706]"
                            : solved && idx === currentQuestion.missingIndex
                              ? "border-[#16A34A] bg-[#DCFCE7] text-[#15803D]"
                              : "border-transparent bg-[#F5EFE2] text-[#2E1B0E]",
                        )}
                        style={ch === "_" ? { borderColor: theme.accentHex } : undefined}
                      >
                        {ch === "_" ? "?" : ch}
                      </span>
                    ),
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                {currentQuestion.options.map((opt) => {
                  const isCorrect = opt.id === currentQuestion.correctId;
                  const isWrong = wrongIds.includes(opt.id);
                  const isPicked = solved && isCorrect;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleChooseOption(opt.id, opt.word)}
                      className={cn(
                        "flex min-h-[84px] items-center justify-center rounded-[24px] border-2 border-b-[6px] font-display text-4xl font-black transition active:translate-y-[2px] active:border-b-[2px]",
                        isPicked
                          ? "border-[#16A34A] bg-[#DCFCE7] text-[#15803D] ring-4 ring-[#86EFAC]/70"
                          : isWrong
                            ? "border-[#F97316] bg-[#FFEDD5] text-[#C2410C] opacity-70"
                            : "bg-white text-[#2E1B0E]",
                      )}
                      style={!isPicked && !isWrong ? { borderColor: theme.borderHex } : undefined}
                    >
                      {opt.word}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 11. MEMORY FLASH */}
          {currentQuestion.kind === "memory_flash" && (
            <div className="w-full space-y-5">
              {memoryPhase === "show" ? (
                <div
                  className="mx-auto flex w-full max-w-xs flex-col items-center gap-4 rounded-[34px] border-4 border-b-[8px] bg-white p-6 shadow-xl"
                  style={{ borderColor: theme.accentHex }}
                >
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black"
                    style={{ backgroundColor: theme.badgeBgHex, color: theme.badgeTextHex }}
                  >
                    <Eye className="size-4" />
                    <span>احفظ هذه الصورة!</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => speakWord(currentQuestion.target.word)}
                    aria-label={`استمع إلى ${currentQuestion.target.word}`}
                    className="relative transition hover:scale-105 active:scale-95"
                  >
                    <KidsPathIllustration
                      artId={currentQuestion.target.artId}
                      size={140}
                      accentHex={currentQuestion.target.accentHex}
                    />
                    <span
                      className="mx-auto mt-1 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black"
                      style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                    >
                      <Volume2 className="size-3.5" />
                      <span>اسمع</span>
                    </span>
                  </button>
                  <div className="space-y-0.5 text-center">
                    <p dir={targetDir} className="font-display text-2xl font-black text-[#2E1B0E]">
                      {currentQuestion.target.word}
                    </p>
                    {getPron(currentQuestion.target.word) && (
                      <p
                        className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-black"
                        style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                      >
                        اللفظ: {getPron(currentQuestion.target.word)}
                      </p>
                    )}
                    <p className="text-sm font-extrabold" style={{ color: theme.accentHex }}>
                      {currentQuestion.target.labelAr}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMemoryPhase("guess")}
                    className="h-12 w-full rounded-2xl border-2 border-b-[4px] text-sm font-black shadow"
                    style={{
                      background: theme.buttonGradient,
                      borderColor: theme.buttonBorderHex,
                      color: theme.buttonTextHex,
                    }}
                  >
                    أنا جاهز! أخفِها
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-col items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakWord(currentQuestion.target.word)}
                      className="flex h-14 items-center gap-2 rounded-2xl border-2 border-b-[5px] bg-white px-5 text-base font-black text-[#2E1B0E] shadow"
                      style={{ borderColor: theme.accentHex }}
                    >
                      <HelpCircle className="size-6" style={{ color: theme.accentHex }} />
                      <span>أي صورة كانت هنا؟</span>
                      <Volume2 className="size-5" style={{ color: theme.accentHex }} />
                    </button>
                    <button
                      type="button"
                      onClick={() => speakWord(currentQuestion.target.word)}
                      className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border-2 bg-white/95 px-3.5 py-1 shadow-sm active:scale-95"
                      style={{ borderColor: theme.borderHex }}
                    >
                      <span dir={targetDir} className="font-display text-lg font-black text-[#2E1B0E]">
                        {currentQuestion.target.word}
                      </span>
                      {getPron(currentQuestion.target.word) && (
                        <span
                          className="rounded-full px-2 py-0.5 text-xs font-black"
                          style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                        >
                          اللفظ: {getPron(currentQuestion.target.word)}
                        </span>
                      )}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                    {currentQuestion.options.map((opt) => {
                      const isCorrect = opt.id === currentQuestion.correctId;
                      const isWrong = wrongIds.includes(opt.id);
                      const isPicked = solved && isCorrect;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleChooseOption(opt.id, opt.word)}
                          className={cn(
                            "relative flex min-h-[144px] flex-col items-center justify-center gap-1 rounded-[28px] border-[3px] border-b-[6px] p-3 transition active:translate-y-[2px] active:border-b-[2px]",
                            isPicked
                              ? "border-[#16A34A] bg-[#DCFCE7] ring-4 ring-[#86EFAC]/70"
                              : isWrong
                                ? "border-[#F97316] bg-[#FFEDD5] opacity-75"
                                : "bg-white",
                          )}
                          style={!isPicked && !isWrong ? { borderColor: theme.borderHex } : undefined}
                        >
                          <span
                            role="button"
                            tabIndex={0}
                            aria-label={`استمع إلى ${opt.word}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              speakWord(opt.word);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.stopPropagation();
                                speakWord(opt.word);
                              }
                            }}
                            className="absolute left-2.5 top-2.5 grid size-8 place-items-center rounded-full shadow-sm active:scale-90"
                            style={{ backgroundColor: theme.accentSoftHex, color: theme.accentHex }}
                          >
                            <Volume2 className="size-4" />
                          </span>
                          <KidsPathIllustration
                            artId={opt.artId}
                            size={96}
                            accentHex={opt.accentHex}
                          />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Friendly Feedback Pill */}
          {solved && currentQuestion.kind !== "learn_card" && (
            <div className="rounded-2xl border-2 border-[#86EFAC] bg-[#DCFCE7] px-5 py-2 text-base font-black text-[#15803D] shadow-sm">
              ممتاز! إجابة صحيحة 🎉
            </div>
          )}
          {!solved && selectedId && wrongIds.includes(selectedId) && (
            <div className="rounded-2xl border-2 border-[#FDBA74] bg-[#FFEDD5] px-5 py-2 text-sm font-black text-[#C2410C]">
              حاول مرة أخرى يا بطل!
            </div>
          )}
        </div>
      </main>

      {/* Huge Always-Visible Bottom Action Footer */}
      <footer
        className="relative z-10 shrink-0 border-t-2 bg-white/92 px-4 pb-[calc(0.9rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-md"
        style={{ borderColor: theme.borderHex }}
      >
        <div className="mx-auto max-w-2xl">
          <button
            type="button"
            disabled={!canGoNext}
            onClick={handleNext}
            className={cn(
              "flex h-16 w-full items-center justify-center gap-2 rounded-[24px] border-2 border-b-[6px] text-lg font-black transition active:translate-y-[2px] active:border-b-[2px]",
              canGoNext
                ? "shadow-lg hover:brightness-105"
                : "cursor-not-allowed border-[#DFD2BA] bg-[#EFE6D4] text-[#9E886F]",
            )}
            style={
              canGoNext
                ? {
                    background: theme.buttonGradient,
                    borderColor: theme.buttonBorderHex,
                    color: theme.buttonTextHex,
                  }
                : undefined
            }
          >
            <span>
              {qIndex + 1 >= bundle.questions.length ? "إنهاء المرحلة 🎉" : "التالي"}
            </span>
            <ArrowLeft className="size-6" strokeWidth={2.8} />
          </button>
        </div>
      </footer>
    </div>
  );
}
