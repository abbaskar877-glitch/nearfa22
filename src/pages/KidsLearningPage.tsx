import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Gamepad2,
  Info,
  LayoutGrid,
  MessageCircleHeart,
  Music,
  Palette,
  RefreshCcw,
  Shapes,
  Snail,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { KidDrawingPad } from "../components/KidDrawingPad";
import {
  KidsExtraWordsStudio,
  KidsMemoryMatchStudio,
  KidsOppositesAndTimeStudio,
  KidsRiddlesAndSpellingStudio,
  KidsStickersBoardStudio,
  KidsVisualMathStudio,
} from "../components/KidsExtraActivities";
import { KidIllustration } from "../components/KidIllustration";
import { KidSpeechStudio } from "../components/KidSpeechStudio";
import { NiRobot } from "../components/NiRobot";
import {
  ARABIC_ALPHABET,
  DAILY_DIALOGUE_SCENARIOS,
  ENGLISH_ALPHABET,
  EXPLORE_SCENES,
  KID_CATEGORIES,
  KID_COLORS,
  KID_DAILY_PHRASES,
  KID_NUMBERS,
  KID_SHAPES,
  KID_STORIES,
  KID_WORD_CARDS,
  KIDS_HERO_IMAGE,
  SENTENCE_OBJECTS,
  SENTENCE_QUIZ_ITEMS,
  SENTENCE_SUBJECTS,
  SENTENCE_VERBS,
  SPEECH_MILESTONES,
  XYLOPHONE_KEYS,
  type KidCategoryId,
  type KidWordCard,
} from "../lib/kidsCurriculum";
import {
  isKidSfxMuted,
  playGentleRetry,
  playKidSoundEffect,
  playPianoNote,
  playPopSound,
  playStarFanfare,
  playSuccessChime,
  setKidSfxMuted,
} from "../lib/kidSounds";
import { speak, stopAllSpeech } from "../lib/prefs";
import { cn } from "../lib/utils";

type AcademyTab =
  | "home"
  | "worlds"
  | "words"
  | "extra-words"
  | "abc"
  | "opposites"
  | "math"
  | "memory"
  | "riddles"
  | "sentences"
  | "stories"
  | "games"
  | "stickers";
type LangMode = "both" | "ar" | "en";

const STORAGE_STARS_KEY = "nearfa-kids-stars";
const STORAGE_MASTERED_KEY = "nearfa-kids-mastered";
const STORAGE_LANG_MODE_KEY = "nearfa-kids-lang-mode";
const KIDS_SYNC_EVENT = "nearfa-kids-sync";

const ACTIVITY_TILES: Array<{
  id: Exclude<AcademyTab, "home">;
  label: string;
  subtitle: string;
  emoji: string;
  badgeBg: string;
  step: 1 | 2 | 3 | 4;
}> = [
  { id: "abc", label: "الحروف والأرقام", subtitle: "28 حرفاً عربياً · A–Z · 1–100 · ألوان", emoji: "🔤", badgeBg: "bg-[#EFE3CC]", step: 1 },
  { id: "words", label: "الكلمات الأولى", subtitle: `${KID_WORD_CARDS.length} كلمة مصوّرة + مايك النطق`, emoji: "🦁", badgeBg: "bg-[#F5E4CA]", step: 1 },
  { id: "worlds", label: "عالم الصور", subtitle: "المس الصور وتعلّم في 20 مشهداً", emoji: "🌍", badgeBg: "bg-[#E2EFE8]", step: 2 },
  { id: "extra-words", label: "مشاعر ومهن وفضاء", subtitle: "32 كلمة جديدة بالصور والصوت", emoji: "🚀", badgeBg: "bg-[#E7E4F3]", step: 2 },
  { id: "opposites", label: "الأضداد والأيام", subtitle: "كبير/صغير · الأيام والفصول", emoji: "⚖️", badgeBg: "bg-[#F4E6D4]", step: 2 },
  { id: "sentences", label: "صانع الجمل", subtitle: "432 جملة تركيبية + 20 عبارة يومية", emoji: "💬", badgeBg: "bg-[#E3EBF3]", step: 3 },
  { id: "stories", label: "القصص والحوارات", subtitle: "28 قصة مصوّرة وحوارات مع Ni", emoji: "📖", badgeBg: "bg-[#F4E2E2]", step: 3 },
  { id: "math", label: "الحساب الممتع", subtitle: "عدّ وجمع وطرح بالصور", emoji: "🧮", badgeBg: "bg-[#F3E1E7]", step: 4 },
  { id: "memory", label: "لعبة الذاكرة", subtitle: "اقلب البطاقات وطابقها", emoji: "🃏", badgeBg: "bg-[#ECE2F3]", step: 4 },
  { id: "riddles", label: "ألغاز وترتيب حروف", subtitle: "من أنا؟ + كوّن الكلمة", emoji: "🕵️", badgeBg: "bg-[#E1EFEA]", step: 4 },
  { id: "games", label: "الرسم والبيانو", subtitle: "سبورة رسم + بيانو + كويز", emoji: "🎨", badgeBg: "bg-[#EAF0DC]", step: 4 },
  { id: "stickers", label: "لوحة الملصقات", subtitle: "اجمع الجوائز بالنجوم", emoji: "🏆", badgeBg: "bg-[#F6E8C8]", step: 4 },
];

const ACTIVITY_GROUPS: Array<{
  step: 1 | 2 | 3 | 4;
  title: string;
  hint: string;
  gridClass: string;
}> = [
  {
    step: 1,
    title: "الخطوة 1 · ابدأ من هنا (الأساسيات)",
    hint: "الحروف بأشكالها وحركاتها، الأرقام حتى 100، والكلمات الأولى",
    gridClass: "grid-cols-1 sm:grid-cols-2",
  },
  {
    step: 2,
    title: "الخطوة 2 · استكشف العالم بالصور",
    hint: "مشاهد تفاعلية وكلمات يومية ومشاعر وأضداد",
    gridClass: "grid-cols-1 sm:grid-cols-3",
  },
  {
    step: 3,
    title: "الخطوة 3 · ركّب جملاً واقرأ قصصاً",
    hint: "تكوين الجمل والعبارات اللطيفة وقراءة القصص المصوّرة",
    gridClass: "grid-cols-1 sm:grid-cols-2",
  },
  {
    step: 4,
    title: "الخطوة 4 · العب وارسم وتحدَّ نفسك",
    hint: "ألعاب ممتعة لتثبيت ما تعلّمه طفلك وجمع النجوم",
    gridClass: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
  },
];

function SafeStoryImage({
  src,
  alt,
  className,
  fallbackLabel,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-amber-500/15 via-sky-500/10 to-emerald-500/15 p-6 text-center",
          className,
        )}
      >
        <KidIllustration artId="rainbow" size={88} />
        <span className="text-sm font-bold text-foreground">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function KidsLearningPage() {
  const [activeTab, setActiveTab] = useState<AcademyTab>("home");
  const [langMode, setLangMode] = useState<LangMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LANG_MODE_KEY);
      if (saved === "ar" || saved === "en" || saved === "both") return saved;
    } catch {
      // ignore
    }
    return "both";
  });
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => isKidSfxMuted());
  const [showParentGuide, setShowParentGuide] = useState(false);

  const [starCount, setStarCount] = useState<number>(() => {
    try {
      const n = Number(localStorage.getItem(STORAGE_STARS_KEY) || "15");
      return Number.isFinite(n) && n >= 0 ? n : 15;
    } catch {
      return 15;
    }
  });

  const [masteredIds, setMasteredIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_MASTERED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Worlds (Interactive Picture Scenes) state
  const [selectedSceneId, setSelectedSceneId] = useState(EXPLORE_SCENES[0].id);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(
    EXPLORE_SCENES[0].hotspots[0].id,
  );

  // Words state
  const [wordCategory, setWordCategory] = useState<KidCategoryId>("all");
  const [selectedWord, setSelectedWord] = useState<KidWordCard>(KID_WORD_CARDS[0]);

  // ABC / Numbers / Colors state
  const [abcSubTab, setAbcSubTab] = useState<"ar" | "en" | "numbers" | "colors" | "draw">("ar");
  const [selectedArLetter, setSelectedArLetter] = useState(ARABIC_ALPHABET[0]);
  const [selectedEnLetter, setSelectedEnLetter] = useState(ENGLISH_ALPHABET[0]);
  const [selectedNumber, setSelectedNumber] = useState(KID_NUMBERS[2]); // 3
  const [countedUpTo, setCountedUpTo] = useState<number>(0);
  const [traceGuide, setTraceGuide] = useState<string>("أ");

  // Sentences state
  const [builderSubject, setBuilderSubject] = useState(SENTENCE_SUBJECTS[0]);
  const [builderVerb, setBuilderVerb] = useState(SENTENCE_VERBS[0]);
  const [builderObject, setBuilderObject] = useState(SENTENCE_OBJECTS[0]);
  const [phraseFilter, setPhraseFilter] = useState<"all" | "needs" | "feelings" | "manners" | "routine">("all");

  // Stories & Dialogue state
  const [storyMode, setStoryMode] = useState<"stories" | "dialogue">("stories");
  const [activeStoryId, setActiveStoryId] = useState(KID_STORIES[0].id);
  const [storyPageIdx, setStoryPageIdx] = useState(0);
  const [storyQuizResult, setStoryQuizResult] = useState<string | null>(null);
  const [activeScenarioIdx, setActiveScenarioIdx] = useState(0);
  const [niReaction, setNiReaction] = useState<string | null>(null);
  const [niMood, setNiMood] = useState<"happy" | "celebrate">("happy");

  // Games & Drawing state
  const [gameMode, setGameMode] = useState<"picture-quiz" | "phrase-quiz" | "music" | "draw">(
    "picture-quiz",
  );
  const [quizTarget, setQuizTarget] = useState<KidWordCard | null>(null);
  const [quizOptions, setQuizOptions] = useState<KidWordCard[]>([]);
  const [quizFeedback, setQuizFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [sentenceQuizIdx, setSentenceQuizIdx] = useState(0);
  const [sentenceQuizFeedback, setSentenceQuizFeedback] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  useEffect(() => {
    const syncKidsState = () => {
      try {
        const saved = localStorage.getItem(STORAGE_LANG_MODE_KEY);
        setLangMode(saved === "ar" || saved === "en" || saved === "both" ? saved : "both");
      } catch {
        setLangMode("both");
      }
      try {
        const n = Number(localStorage.getItem(STORAGE_STARS_KEY) || "15");
        setStarCount(Number.isFinite(n) && n >= 0 ? n : 15);
      } catch {
        setStarCount(15);
      }
      try {
        const raw = localStorage.getItem(STORAGE_MASTERED_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        setMasteredIds(Array.isArray(parsed) ? parsed : []);
      } catch {
        setMasteredIds([]);
      }
      setSfxMuted(isKidSfxMuted());
    };
    window.addEventListener(KIDS_SYNC_EVENT, syncKidsState);
    window.addEventListener("storage", syncKidsState);
    return () => {
      window.removeEventListener(KIDS_SYNC_EVENT, syncKidsState);
      window.removeEventListener("storage", syncKidsState);
      stopAllSpeech();
    };
  }, []);

  const addStars = (amount: number) => {
    setStarCount((prev) => {
      const next = prev + amount;
      try {
        localStorage.setItem(STORAGE_STARS_KEY, String(next));
        window.dispatchEvent(new Event(KIDS_SYNC_EVENT));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const markMastered = (id: string, awardStar = true) => {
    setMasteredIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(STORAGE_MASTERED_KEY, JSON.stringify(next));
        window.dispatchEvent(new Event(KIDS_SYNC_EVENT));
      } catch {
        // ignore
      }
      if (awardStar) addStars(1);
      return next;
    });
  };

  const toggleMuteSfx = () => {
    const next = !sfxMuted;
    setSfxMuted(next);
    setKidSfxMuted(next);
    if (!next) playPopSound();
  };

  const changeLangMode = (mode: LangMode) => {
    playPopSound();
    setLangMode(mode);
    try {
      localStorage.setItem(STORAGE_LANG_MODE_KEY, mode);
      window.dispatchEvent(new Event(KIDS_SYNC_EVENT));
    } catch {
      // ignore
    }
  };

  const speakBilingual = (textAr: string, textEn: string, slow = false) => {
    stopAllSpeech();
    const rate = slow ? 0.64 : 0.88;
    if (langMode === "en") {
      speak(textEn, "en", rate);
    } else if (langMode === "ar") {
      speak(textAr, "ar", rate);
    } else {
      speak(textAr, "ar", rate);
      window.setTimeout(() => {
        speak(textEn, "en", rate);
      }, slow ? 1500 : 1050);
    }
  };

  const currentScene = useMemo(
    () => EXPLORE_SCENES.find((s) => s.id === selectedSceneId) ?? EXPLORE_SCENES[0],
    [selectedSceneId],
  );

  const activeHotspot = useMemo(
    () =>
      currentScene.hotspots.find((h) => h.id === activeHotspotId) ?? currentScene.hotspots[0],
    [currentScene, activeHotspotId],
  );

  const filteredWords = useMemo(() => {
    if (wordCategory === "all") return KID_WORD_CARDS;
    return KID_WORD_CARDS.filter((w) => w.category === wordCategory);
  }, [wordCategory]);

  const filteredPhrases = useMemo(() => {
    if (phraseFilter === "all") return KID_DAILY_PHRASES;
    return KID_DAILY_PHRASES.filter((p) => p.group === phraseFilter);
  }, [phraseFilter]);

  const currentStory = useMemo(
    () => KID_STORIES.find((s) => s.id === activeStoryId) ?? KID_STORIES[0],
    [activeStoryId],
  );
  const currentStoryPage = currentStory.pages[storyPageIdx] ?? currentStory.pages[0];

  const builtSentenceAr = `${builderSubject.labelAr} ${builderVerb.labelAr} ${builderObject.labelAr}`;
  const builtSentenceEn = `${builderSubject.labelEn} ${builderVerb.labelEn} ${builderObject.labelEn}`;

  const startPictureQuiz = () => {
    const pool = [...KID_WORD_CARDS].sort(() => Math.random() - 0.5);
    const target = pool[0];
    const options = [target, ...pool.slice(1, 4)].sort(() => Math.random() - 0.5);
    setQuizTarget(target);
    setQuizOptions(options);
    setQuizFeedback(null);
    speakBilingual(`أين ${target.wordAr}؟`, `Where is the ${target.wordEn}?`);
  };

  useEffect(() => {
    if (activeTab === "games" && gameMode === "picture-quiz" && !quizTarget) {
      const pool = [...KID_WORD_CARDS].sort(() => Math.random() - 0.5);
      const target = pool[0];
      setQuizTarget(target);
      setQuizOptions([target, ...pool.slice(1, 4)].sort(() => Math.random() - 0.5));
    }
  }, [activeTab, gameMode, quizTarget]);

  const handlePictureGuess = (opt: KidWordCard) => {
    if (!quizTarget) return;
    if (opt.id === quizTarget.id) {
      playSuccessChime();
      setQuizScore((s) => s + 1);
      addStars(3);
      markMastered(opt.id, false);
      setQuizFeedback({ ok: true, text: `إجابة صحيحة! هذه ${opt.wordAr} (${opt.wordEn})` });
      speakBilingual(`أحسنت! ${opt.wordAr}`, `Great job! ${opt.wordEn}`);
      window.setTimeout(() => {
        startPictureQuiz();
      }, 1700);
    } else {
      playGentleRetry();
      setQuizFeedback({ ok: false, text: `هذه ${opt.wordAr}، جرّب صورة أخرى!` });
      speakBilingual("حاول مرة أخرى", "Try again");
    }
  };

  const currentSentenceQuiz = SENTENCE_QUIZ_ITEMS[sentenceQuizIdx % SENTENCE_QUIZ_ITEMS.length];

  const masteredPercent = Math.min(
    100,
    Math.round((masteredIds.length / KID_WORD_CARDS.length) * 100),
  );

  return (
    <div dir="rtl" className="min-h-screen bg-[#FAF6EE] pb-16 text-[#3B2518]">
      {/* Clean 3-Zone Top Bar — Warm Cream & Espresso */}
      <header className="sticky top-0 z-30 border-b border-[#9E6E46]/25 bg-[#FAF6EE]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Zone 1: Back + Title */}
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/"
              aria-label="العودة للرئيسية"
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#9E6E46]/35 bg-[#F7F1E3] text-[#3B2518] transition hover:bg-[#EFE6D3] active:scale-95"
            >
              <ArrowRight className="size-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate whitespace-nowrap text-base font-black tracking-tight text-[#3B2518] sm:text-lg">
                أكاديمية علم طفلك
              </h1>
              <p className="hidden text-[11px] font-medium text-[#755B4A] sm:block">
                مسار مرتّب وسهل بالصوت والصورة من الصفر
              </p>
            </div>
          </div>

          {/* Zone 2: Language Mode Switch */}
          <div
            role="group"
            aria-label="لغة النطق للطفل"
            className="hidden items-center gap-1 rounded-xl border border-[#9E6E46]/30 bg-[#EFE6D3]/70 p-1 sm:flex"
          >
            {(
              [
                { id: "both", label: "عربي + إنجليزي" },
                { id: "ar", label: "عربي فقط" },
                { id: "en", label: "English" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => changeLangMode(m.id)}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition",
                  langMode === m.id
                    ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs"
                    : "text-[#755B4A] hover:text-[#3B2518]",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Zone 3: Sound Mute + Stars */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleMuteSfx}
              aria-label={sfxMuted ? "تشغيل المؤثرات الصوتية" : "كتم المؤثرات الصوتية"}
              className="grid size-10 place-items-center rounded-xl border border-[#9E6E46]/35 bg-[#F7F1E3] text-[#3B2518] transition hover:bg-[#EFE6D3] active:scale-95"
            >
              {sfxMuted ? <VolumeX className="size-4 text-[#755B4A]" /> : <Volume2 className="size-4" />}
            </button>

            <div className="flex h-10 items-center gap-1.5 rounded-xl border border-[#9E6E46]/40 bg-[#F7F1E3] px-3 font-display text-sm font-black text-[#3B2518] tabular-nums">
              <Star className="size-4 fill-[#D99B26] text-[#B87D14]" />
              <span>{starCount}</span>
            </div>
          </div>
        </div>

        {/* Mobile language mode row */}
        <div className="flex items-center justify-center gap-1 border-t border-[#9E6E46]/15 bg-[#F7F1E3]/70 px-4 py-1.5 sm:hidden">
          {(
            [
              { id: "both", label: "عربي + إنجليزي" },
              { id: "ar", label: "عربي فقط" },
              { id: "en", label: "English" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => changeLangMode(m.id)}
              className={cn(
                "whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-bold transition",
                langMode === m.id
                  ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs"
                  : "text-[#755B4A]",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        {/* ================================================================ */}
        {/* HOME LAUNCHER: Clear 4-Step Guided Warm Cream & Espresso Journey */}
        {/* ================================================================ */}
        {activeTab === "home" ? (
          <section className="animate-rise space-y-6">
            {/* Joyful Warm Welcome Hero Card */}
            <div className="overflow-hidden rounded-[26px] border border-[#9E6E46]/40 bg-[#F7F1E3] shadow-[0_14px_30px_-20px_rgba(59,37,24,0.35)]">
              <div className="grid grid-cols-1 items-center gap-5 p-4 sm:p-6 lg:grid-cols-12">
                <div className="flex items-center gap-4 lg:col-span-7">
                  <div className="size-20 shrink-0 overflow-hidden rounded-2xl border-2 border-[#9E6E46]/40 bg-[#EFE6D3] sm:size-24">
                    <SafeStoryImage
                      src={KIDS_HERO_IMAGE}
                      alt="أكاديمية علم طفلك"
                      fallbackLabel="علم طفلك"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#9E6E46]/35 bg-[#FAF6EE] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#9E6E46]">
                      <Sparkles className="size-3" />
                      خطة دراسة واضحة وممتعة للأطفال
                    </span>
                    <h2 className="mt-1.5 text-lg font-black leading-snug text-[#3B2518] sm:text-2xl">
                      اتّبع الخطوات 1 ← 4 وتعلّم بلا دوخة!
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#755B4A] sm:text-sm">
                      {KID_WORD_CARDS.length} كلمة مصوّرة · {ARABIC_ALPHABET.length} حرفاً عربياً بأشكالها وحركاتها ·{" "}
                      {ENGLISH_ALPHABET.length} حرفاً إنجليزياً · {KID_NUMBERS.length} رقماً حتى 100 ·{" "}
                      {KID_STORIES.length} قصة مصوّرة
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 lg:col-span-5">
                  <div className="rounded-2xl border border-[#9E6E46]/25 bg-[#FAF6EE] p-3">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#755B4A]">تقدّم الكلمات الأساسية</span>
                      <span className="font-display tabular-nums text-[#3B2518]">
                        {masteredIds.length} / {KID_WORD_CARDS.length} ({masteredPercent}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#E9DEC8]">
                      <div
                        className="h-full rounded-full bg-[#4A3222] transition-all duration-500"
                        style={{ width: `${Math.max(4, masteredPercent)}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playPopSound();
                        setActiveTab("abc");
                        setAbcSubTab("ar");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#4A3222] px-4 py-2 text-xs font-extrabold text-[#FAF6EE] shadow-sm transition hover:bg-[#3B2518] active:scale-95"
                    >
                      <span>ابدأ بالخطوة 1 (الحروف)</span>
                      <ChevronLeft className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playPopSound();
                        setShowParentGuide((v) => !v);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-2xl border border-[#9E6E46]/40 bg-[#FAF6EE] px-3.5 py-2 text-xs font-bold text-[#3B2518] transition hover:bg-[#EFE6D3] active:scale-95"
                    >
                      <Info className="size-4 text-[#9E6E46]" />
                      <span>{showParentGuide ? "إخفاء دليل الأهل" : "دليل الأهل"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Optional Collapsible 5-Stage Developmental Speech Guide */}
              {showParentGuide && (
                <div className="border-t border-[#9E6E46]/25 bg-[#FAF6EE]/80 p-4 sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#3B2518]">
                      خريطة مراحل تطور النطق عند الطفل (6 أشهر – 5+ سنوات)
                    </h3>
                    <span className="text-xs text-[#755B4A]">
                      اضغط على أي مرحلة للانتقال لتدريباتها مباشرة
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {SPEECH_MILESTONES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          playPopSound();
                          setActiveTab(m.targetTab);
                          if (m.id === "babble") setWordCategory("babble");
                          if (m.id === "first-words") setWordCategory("all");
                        }}
                        className="flex flex-col justify-between rounded-2xl border border-[#9E6E46]/30 bg-[#F7F1E3] p-3.5 text-right transition hover:border-[#4A3222]"
                      >
                        <div>
                          <p className="text-[11px] font-bold text-[#9E6E46]">
                            {String(m.stageNumber).padStart(2, "0")}. {m.ageRange}
                          </p>
                          <h4 className="mt-1 text-sm font-extrabold text-[#3B2518]">{m.titleAr}</h4>
                          <p className="mt-1 text-xs leading-relaxed text-[#755B4A]">
                            {m.goalAr}
                          </p>
                        </div>
                        <p className="mt-2.5 border-t border-[#9E6E46]/20 pt-2 text-[11px] font-semibold text-[#4A3222]">
                          نصيحة: {m.parentTipAr}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4 Guided Step-by-Step Sections (Easy for Kids — Zero Clutter) */}
            <div className="space-y-6">
              {ACTIVITY_GROUPS.map((group) => {
                const items = ACTIVITY_TILES.filter((t) => t.step === group.step);
                const isCompact = group.step === 4;
                return (
                  <section key={group.step} className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-1 px-1">
                      <div>
                        <h3 className="font-display text-base font-black text-[#3B2518] sm:text-lg">
                          {group.title}
                        </h3>
                        <p className="text-[11.5px] font-medium text-[#755B4A]">{group.hint}</p>
                      </div>
                      <span className="inline-flex h-6 items-center rounded-full border border-[#9E6E46]/30 bg-[#F7F1E3] px-2.5 font-mono text-[10.5px] font-extrabold text-[#9E6E46]">
                        {items.length} أنشطة
                      </span>
                    </div>

                    <div className={cn("grid gap-3", group.gridClass)}>
                      {items.map((tile) => (
                        <button
                          key={tile.id}
                          type="button"
                          onClick={() => {
                            playPopSound();
                            setActiveTab(tile.id);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className={cn(
                            "group flex rounded-[22px] border border-[#9E6E46]/35 bg-[#F7F1E3] p-4 text-right shadow-[0_8px_18px_-14px_rgba(59,37,24,0.3)] transition hover:-translate-y-0.5 hover:border-[#4A3222] hover:bg-[#FFFBF4] active:scale-[0.98]",
                            isCompact
                              ? "flex-col items-center justify-center gap-2 text-center"
                              : "items-center gap-3.5",
                          )}
                        >
                          <span
                            className={cn(
                              "grid shrink-0 place-items-center rounded-2xl border border-[#9E6E46]/25 transition-transform group-hover:scale-105",
                              tile.badgeBg,
                              isCompact ? "size-14 text-3xl" : "size-16 text-4xl",
                            )}
                          >
                            {tile.emoji}
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="block text-[15px] font-black leading-snug text-[#3B2518]">
                              {tile.label}
                            </span>
                            <span className="mt-0.5 block text-[11.5px] font-medium leading-relaxed text-[#755B4A]">
                              {tile.subtitle}
                            </span>
                          </div>
                          {!isCompact && (
                            <ChevronLeft className="size-4 shrink-0 text-[#9E6E46] transition group-hover:-translate-x-1 group-hover:text-[#3B2518]" />
                          )}
                        </button>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          </section>
        ) : (
          /* Clean 1-Tap Return Bar + Compact Activity Switcher when inside an activity */
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playPopSound();
                stopAllSpeech();
                setActiveTab("home");
              }}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl bg-[#4A3222] px-4 py-2 text-xs font-extrabold text-[#FAF6EE] shadow-xs transition hover:bg-[#3B2518] active:scale-95"
            >
              <LayoutGrid className="size-4" />
              <span>كل الخطوات</span>
            </button>

            <div className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto pb-1">
              {ACTIVITY_TILES.map((tile) => {
                const active = activeTab === tile.id;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => {
                      playPopSound();
                      stopAllSpeech();
                      setActiveTab(tile.id);
                    }}
                    className={cn(
                      "inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl border px-3 py-1.5 text-xs font-bold transition",
                      active
                        ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                        : "border-[#9E6E46]/35 bg-[#F7F1E3] text-[#3B2518] hover:bg-[#EFE6D3]",
                    )}
                  >
                    <span className="text-base leading-none">{tile.emoji}</span>
                    <span>{tile.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 1: INTERACTIVE PICTURE WORLDS (Tap inside real illustrations) */}
        {/* ================================================================ */}
        {activeTab === "worlds" && (
          <section className="mt-5 space-y-5">
            {/* Scene Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-foreground">
                  عالم الصور التفاعلي — المس الصورة لتتعلم!
                </h2>
                <p className="text-xs text-muted-foreground">{currentScene.subtitleAr}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-muted p-1">
                {EXPLORE_SCENES.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      playPopSound();
                      setSelectedSceneId(sc.id);
                      setActiveHotspotId(sc.hotspots[0].id);
                    }}
                    className={cn(
                      "min-h-[40px] rounded-lg px-3.5 text-xs font-bold transition whitespace-nowrap",
                      selectedSceneId === sc.id
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {sc.titleAr}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
              {/* Interactive Scene Canvas */}
              <div className="surface relative overflow-hidden rounded-3xl border border-border lg:col-span-8">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                  <SafeStoryImage
                    src={currentScene.imageSrc}
                    alt={currentScene.imageAlt}
                    fallbackLabel={currentScene.titleAr}
                    className="size-full object-cover select-none"
                  />

                  {/* Clickable Hotspots over the Illustration */}
                  {currentScene.hotspots.map((spot) => {
                    const isSelected = activeHotspot?.id === spot.id;
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={() => {
                          setActiveHotspotId(spot.id);
                          playKidSoundEffect(spot.soundEffect);
                          speakBilingual(spot.wordAr, spot.wordEn);
                          markMastered(`scene-${spot.id}`);
                        }}
                        aria-label={`${spot.wordAr} - ${spot.wordEn}`}
                        style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
                        className={cn(
                          "absolute -translate-x-1/2 -translate-y-1/2 flex size-12 items-center justify-center rounded-2xl border-2 bg-white/90 shadow-lg backdrop-blur-sm transition-transform hover:scale-110 active:scale-90 sm:size-14",
                          isSelected
                            ? "scale-110 border-primary ring-4 ring-primary/35"
                            : "border-white/95",
                        )}
                      >
                        <KidIllustration artId={spot.artId} size={38} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Hotspot Card + Quick List */}
              <div className="space-y-4 lg:col-span-4">
                {activeHotspot && (
                  <div className="surface rounded-3xl border border-border p-5 text-center">
                    <div className="mx-auto grid size-24 place-items-center rounded-2xl bg-secondary/70 p-2">
                      <KidIllustration artId={activeHotspot.artId} size={76} />
                    </div>
                    <h3 className="mt-3 text-2xl font-extrabold text-foreground">
                      {activeHotspot.wordAr}
                    </h3>
                    <p dir="ltr" className="font-display text-lg font-bold text-primary">
                      {activeHotspot.wordEn}
                    </p>
                    <p className="mt-1 text-xs font-medium text-muted-foreground">
                      الصوت: {activeHotspot.soundHintAr}
                    </p>
                    <div className="mt-4 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playKidSoundEffect(activeHotspot.soundEffect);
                          speakBilingual(activeHotspot.wordAr, activeHotspot.wordEn, false);
                        }}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition active:scale-95 whitespace-nowrap"
                      >
                        <Volume2 className="size-4" />
                        <span>انطق</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => speakBilingual(activeHotspot.wordAr, activeHotspot.wordEn, true)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-secondary whitespace-nowrap"
                      >
                        <Snail className="size-4" />
                        <span>بطيء</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="surface rounded-2xl border border-border p-3.5">
                  <p className="mb-2.5 text-xs font-bold text-muted-foreground">
                    عناصر هذا المشهد ({currentScene.hotspots.length})
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {currentScene.hotspots.map((spot) => {
                      const active = activeHotspot?.id === spot.id;
                      return (
                        <button
                          key={spot.id}
                          type="button"
                          onClick={() => {
                            setActiveHotspotId(spot.id);
                            playKidSoundEffect(spot.soundEffect);
                            speakBilingual(spot.wordAr, spot.wordEn);
                            markMastered(`scene-${spot.id}`);
                          }}
                          className={cn(
                            "flex min-h-[48px] items-center gap-2 rounded-xl border p-2 text-right transition active:scale-95",
                            active
                              ? "border-primary bg-primary/10"
                              : "border-border bg-card hover:bg-secondary",
                          )}
                        >
                          <KidIllustration artId={spot.artId} size={30} />
                          <div className="min-w-0">
                            <span className="block truncate text-xs font-bold text-foreground">
                              {spot.wordAr}
                            </span>
                            <span dir="ltr" className="block truncate text-[10.5px] text-muted-foreground">
                              {spot.wordEn}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================ */}
        {/* TAB 2: PICTURE DICTIONARY & FIRST WORDS                          */}
        {/* ================================================================ */}
        {activeTab === "words" && (
          <section className="mt-5 space-y-5">
            {/* Category Filter Buttons */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-muted/60 p-1.5">
              {KID_CATEGORIES.map((cat) => {
                const active = wordCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      playPopSound();
                      setWordCategory(cat.id);
                      const firstMatch =
                        cat.id === "all"
                          ? KID_WORD_CARDS[0]
                          : KID_WORD_CARDS.find((w) => w.category === cat.id);
                      if (firstMatch) setSelectedWord(firstMatch);
                    }}
                    className={cn(
                      "inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold transition whitespace-nowrap",
                      active
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <KidIllustration artId={cat.artId} size={20} />
                    <span>{cat.labelAr}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
              {/* Featured Word Card + Mic Practice */}
              <div className="space-y-4 lg:col-span-5">
                <div className="surface rounded-3xl border border-border p-5 text-center">
                  <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                    <span>{selectedWord.syllableAr}</span>
                    <span>الصوت: {selectedWord.soundHintAr}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playKidSoundEffect(selectedWord.soundEffect);
                      speakBilingual(selectedWord.wordAr, selectedWord.wordEn);
                    }}
                    className="mx-auto mt-4 grid size-36 place-items-center rounded-3xl bg-secondary/60 p-4 transition hover:scale-105 active:scale-95"
                    aria-label={`تشغيل نطق ${selectedWord.wordAr}`}
                  >
                    <KidIllustration artId={selectedWord.artId} size={112} accentHex={selectedWord.accentHex} />
                  </button>

                  <h3 className="mt-4 text-3xl font-extrabold text-foreground">
                    {selectedWord.wordAr}
                  </h3>
                  <p dir="ltr" className="mt-0.5 font-display text-xl font-bold text-primary">
                    {selectedWord.wordEn}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                    {selectedWord.funFactAr}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playKidSoundEffect(selectedWord.soundEffect);
                        speakBilingual(selectedWord.wordAr, selectedWord.wordEn, false);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition active:scale-95 whitespace-nowrap"
                    >
                      <Volume2 className="size-4" />
                      <span>انطق الكلمة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        speakBilingual(selectedWord.exampleSentenceAr, selectedWord.exampleSentenceEn, false)
                      }
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-secondary whitespace-nowrap"
                    >
                      <Sparkles className="size-4" />
                      <span>اسمعها في جملة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSuccessChime();
                        markMastered(selectedWord.id, true);
                        toast.success(`أحسنت! نطق طفلك كلمة "${selectedWord.wordAr}"`);
                      }}
                      className={cn(
                        "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition whitespace-nowrap",
                        masteredIds.includes(selectedWord.id)
                          ? "border-success/40 bg-success/10 text-success"
                          : "border-border bg-card text-foreground hover:bg-secondary",
                      )}
                    >
                      <CheckCircle2 className="size-4" />
                      <span>{masteredIds.includes(selectedWord.id) ? "أتقنها" : "أتقنها طفلي"}</span>
                    </button>
                  </div>

                  <div className="mt-4 rounded-xl bg-muted/60 px-3.5 py-2.5 text-xs">
                    <p className="font-bold text-foreground">{selectedWord.exampleSentenceAr}</p>
                    <p dir="ltr" className="mt-0.5 text-muted-foreground">
                      {selectedWord.exampleSentenceEn}
                    </p>
                  </div>
                </div>

                {/* Integrated Microphone Practice */}
                <KidSpeechStudio
                  targetAr={selectedWord.wordAr}
                  targetEn={selectedWord.wordEn}
                  artId={selectedWord.artId}
                  langMode={langMode}
                  onSuccess={() => markMastered(selectedWord.id, true)}
                />
              </div>

              {/* Illustrated Flashcard Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-7">
                {filteredWords.map((card) => {
                  const isSelected = selectedWord.id === card.id;
                  const isMastered = masteredIds.includes(card.id);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        setSelectedWord(card);
                        playKidSoundEffect(card.soundEffect);
                        speakBilingual(card.wordAr, card.wordEn);
                      }}
                      className={cn(
                        "surface relative flex min-h-[130px] flex-col items-center justify-center gap-2 rounded-2xl border p-3.5 text-center transition active:scale-95",
                        isSelected
                          ? "border-primary bg-primary/5 ring-2 ring-primary/25"
                          : "border-border hover:border-primary/40",
                      )}
                    >
                      {isMastered && (
                        <CheckCircle2
                          aria-label="متقن"
                          className="absolute left-2.5 top-2.5 size-4 text-success"
                        />
                      )}
                      <KidIllustration artId={card.artId} size={58} accentHex={card.accentHex} />
                      <div>
                        <span className="block text-sm font-extrabold text-foreground">
                          {card.wordAr}
                        </span>
                        <span dir="ltr" className="block text-xs font-semibold text-muted-foreground">
                          {card.wordEn}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ================================================================ */}
        {/* TAB 3: ALPHABET, NUMBERS, COLORS, SHAPES & TRACING               */}
        {/* ================================================================ */}
        {activeTab === "abc" && (
          <section className="mt-5 space-y-5">
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#9E6E46]/30 bg-[#EFE6D3]/65 p-1.5">
              {[
                { id: "ar", label: "الحروف العربية (28)" },
                { id: "en", label: "English (A - Z)" },
                { id: "numbers", label: "الأرقام والعدّ (1 - 100)" },
                { id: "colors", label: `الألوان (${KID_COLORS.length}) والأشكال` },
                { id: "draw", label: "ارسم الحرف" },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    playPopSound();
                    setAbcSubTab(sub.id as typeof abcSubTab);
                  }}
                  className={cn(
                    "min-h-[40px] whitespace-nowrap rounded-xl px-3.5 text-xs font-bold transition",
                    abcSubTab === sub.id
                      ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs"
                      : "text-[#755B4A] hover:text-[#3B2518]",
                  )}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {/* Arabic Alphabet */}
            {abcSubTab === "ar" && (
              <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                <div className="rounded-3xl border border-[#9E6E46]/35 bg-[#F7F1E3] p-5 text-center lg:col-span-4">
                  <span className="font-display text-7xl font-black leading-none text-[#4A3222]">
                    {selectedArLetter.letter}
                  </span>
                  <div className="mx-auto mt-3 grid size-28 place-items-center rounded-2xl border border-[#9E6E46]/25 bg-[#FAF6EE] p-3">
                    <KidIllustration artId={selectedArLetter.artId} size={86} />
                  </div>
                  <h3 className="mt-3 text-2xl font-extrabold text-[#3B2518]">
                    {selectedArLetter.nameAr} · {selectedArLetter.exampleAr}
                  </h3>
                  <p dir="ltr" className="text-sm font-bold text-[#9E6E46]">
                    {selectedArLetter.exampleEn}
                  </p>
                  <p className="mt-1.5 text-xs text-[#755B4A]">{selectedArLetter.soundTipAr}</p>

                  {/* Arabic Short Vowels (التشكيل) */}
                  {selectedArLetter.vowels && (
                    <div className="mt-3.5 rounded-2xl border border-[#9E6E46]/25 bg-[#FAF6EE] p-2.5">
                      <p className="mb-1.5 text-[10.5px] font-bold text-[#755B4A]">
                        الحركات (اضغط للاستماع):
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { label: "فتحة", glyph: selectedArLetter.vowels.fatha },
                          { label: "ضمة", glyph: selectedArLetter.vowels.damma },
                          { label: "كسرة", glyph: selectedArLetter.vowels.kasra },
                        ].map((v) => (
                          <button
                            key={v.label}
                            type="button"
                            onClick={() => {
                              playPopSound();
                              speak(v.glyph, "ar", 0.78);
                            }}
                            className="rounded-xl border border-[#9E6E46]/25 bg-[#F7F1E3] py-1.5 transition hover:border-[#4A3222] active:scale-95"
                          >
                            <span className="block text-xl font-black text-[#3B2518]">{v.glyph}</span>
                            <span className="block text-[9.5px] font-bold text-[#9E6E46]">{v.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Arabic Letter Forms (أشكال الحرف) */}
                  {selectedArLetter.forms && (
                    <div className="mt-2.5 rounded-2xl border border-[#9E6E46]/25 bg-[#FAF6EE] p-2.5">
                      <p className="mb-1.5 text-[10.5px] font-bold text-[#755B4A]">
                        أشكال الحرف في الكلمة:
                      </p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[
                          { label: "منفصل", glyph: selectedArLetter.forms.isolated },
                          { label: "أول", glyph: selectedArLetter.forms.start },
                          { label: "وسط", glyph: selectedArLetter.forms.middle },
                          { label: "آخر", glyph: selectedArLetter.forms.end },
                        ].map((f) => (
                          <div
                            key={f.label}
                            className="rounded-xl border border-[#9E6E46]/20 bg-[#F7F1E3] py-1"
                          >
                            <span className="block text-lg font-extrabold text-[#3B2518]">{f.glyph}</span>
                            <span className="block text-[9px] font-bold text-[#755B4A]">{f.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playPopSound();
                        speak(`${selectedArLetter.nameAr}، ${selectedArLetter.exampleAr}`, "ar", 0.85);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition active:scale-95 whitespace-nowrap"
                    >
                      <Volume2 className="size-4" />
                      <span>انطق الحرف</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playPopSound();
                        setTraceGuide(selectedArLetter.letter);
                        setAbcSubTab("draw");
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary whitespace-nowrap"
                    >
                      <Palette className="size-4" />
                      <span>تتبع وارسم</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7 lg:col-span-8">
                  {ARABIC_ALPHABET.map((item) => {
                    const active = selectedArLetter.letter === item.letter;
                    return (
                      <button
                        key={item.letter}
                        type="button"
                        onClick={() => {
                          setSelectedArLetter(item);
                          playPopSound();
                          speak(`${item.nameAr}، ${item.exampleAr}`, "ar", 0.85);
                        }}
                        className={cn(
                          "surface flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-2xl border p-2 transition active:scale-95",
                          active
                            ? "border-primary bg-primary/10 ring-2 ring-primary/25"
                            : "border-border hover:border-primary/40",
                        )}
                      >
                        <span className="text-2xl font-extrabold text-foreground">{item.letter}</span>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {item.exampleAr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* English Alphabet */}
            {abcSubTab === "en" && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
                <div className="surface rounded-3xl border border-border p-5 text-center lg:col-span-4">
                  <span dir="ltr" className="font-display text-6xl font-extrabold text-primary">
                    {selectedEnLetter.upper} {selectedEnLetter.lower}
                  </span>
                  <div className="mx-auto mt-3 grid size-28 place-items-center rounded-2xl bg-secondary/60 p-3">
                    <KidIllustration artId={selectedEnLetter.artId} size={86} />
                  </div>
                  <h3 dir="ltr" className="mt-3 font-display text-2xl font-extrabold text-foreground">
                    {selectedEnLetter.exampleEn}
                  </h3>
                  <p className="text-sm font-semibold text-[#755B4A]">
                    {selectedEnLetter.exampleAr} · الصوت: {selectedEnLetter.phoneticAr}
                  </p>
                  {selectedEnLetter.exampleSentenceEn && (
                    <button
                      type="button"
                      onClick={() => {
                        playPopSound();
                        speak(selectedEnLetter.exampleSentenceEn!, "en", 0.86);
                      }}
                      className="mt-3 w-full rounded-2xl border border-[#9E6E46]/30 bg-[#FAF6EE] px-3 py-2 text-center transition hover:border-[#4A3222]"
                    >
                      <span dir="ltr" className="block text-xs font-extrabold text-[#3B2518]">
                        {selectedEnLetter.exampleSentenceEn}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[#755B4A]">
                        {selectedEnLetter.exampleSentenceAr}
                      </span>
                    </button>
                  )}
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playPopSound();
                        speak(`${selectedEnLetter.upper}, ${selectedEnLetter.exampleEn}`, "en", 0.85);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition active:scale-95 whitespace-nowrap"
                    >
                      <Volume2 className="size-4" />
                      <span>Listen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playPopSound();
                        setTraceGuide(selectedEnLetter.upper);
                        setAbcSubTab("draw");
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary whitespace-nowrap"
                    >
                      <Palette className="size-4" />
                      <span>ارسم {selectedEnLetter.upper}</span>
                    </button>
                  </div>
                </div>

                <div dir="ltr" className="grid grid-cols-4 gap-2.5 sm:grid-cols-7 lg:col-span-8">
                  {ENGLISH_ALPHABET.map((item) => {
                    const active = selectedEnLetter.upper === item.upper;
                    return (
                      <button
                        key={item.upper}
                        type="button"
                        onClick={() => {
                          setSelectedEnLetter(item);
                          playPopSound();
                          speak(`${item.upper}, ${item.exampleEn}`, "en", 0.85);
                        }}
                        className={cn(
                          "surface flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-2xl border p-2 transition active:scale-95",
                          active
                            ? "border-primary bg-primary/10 ring-2 ring-primary/25"
                            : "border-border hover:border-primary/40",
                        )}
                      >
                        <span className="font-display text-2xl font-extrabold text-foreground">
                          {item.upper}
                          <span className="text-base font-semibold text-muted-foreground">
                            {item.lower}
                          </span>
                        </span>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {item.exampleEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Numbers & Interactive Counting */}
            {abcSubTab === "numbers" && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
                <div className="surface rounded-3xl border border-border p-5 text-center lg:col-span-5">
                  <span className="font-display text-6xl font-extrabold text-primary tabular-nums">
                    {selectedNumber.num}
                  </span>
                  <h3 className="mt-1 text-2xl font-extrabold text-foreground">
                    {selectedNumber.wordAr}
                  </h3>
                  <p dir="ltr" className="font-display text-base font-bold text-muted-foreground">
                    {selectedNumber.wordEn}
                  </p>

                  <p className="mt-3 text-xs font-semibold text-muted-foreground">
                    اضغط على الرسومات لتعدّها بصوتك ({countedUpTo} / {selectedNumber.num})
                  </p>

                  {/* Interactive Tap-to-Count Visuals (Smart 10-bundles for numbers > 20) */}
                  {selectedNumber.num <= 20 ? (
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#9E6E46]/25 bg-[#FAF6EE] p-4">
                      {Array.from({ length: selectedNumber.num }).map((_, idx) => {
                        const counted = idx < countedUpTo;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              const nextCount = idx + 1;
                              setCountedUpTo(nextCount);
                              playPopSound();
                              if (nextCount === selectedNumber.num) {
                                playStarFanfare();
                                addStars(1);
                              }
                              speak(
                                String(nextCount),
                                langMode === "en" ? "en" : "ar",
                                0.95,
                              );
                            }}
                            className={cn(
                              "grid size-12 place-items-center rounded-xl border transition-transform active:scale-90",
                              counted
                                ? "scale-105 border-[#4A3222] bg-[#EFE3CC]"
                                : "border-[#9E6E46]/25 bg-[#F7F1E3] opacity-80 hover:opacity-100",
                            )}
                            aria-label={`عنصر رقم ${idx + 1}`}
                          >
                            <KidIllustration artId={selectedNumber.artId} size={34} />
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2.5 rounded-2xl border border-[#9E6E46]/25 bg-[#FAF6EE] p-4">
                      <p className="text-[11px] font-bold text-[#9E6E46]">
                        مجموعات العشرات: {Math.floor(selectedNumber.num / 10)} حِزَم × 10
                        {selectedNumber.num % 10 > 0 ? ` + ${selectedNumber.num % 10}` : ""}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {Array.from({ length: Math.floor(selectedNumber.num / 10) }).map((_, idx) => (
                          <button
                            key={`ten-${idx}`}
                            type="button"
                            onClick={() => {
                              const val = (idx + 1) * 10;
                              setCountedUpTo(val);
                              playPopSound();
                              speak(String(val), langMode === "en" ? "en" : "ar", 0.92);
                            }}
                            className={cn(
                              "flex h-12 min-w-[54px] flex-col items-center justify-center rounded-xl border px-2 transition active:scale-95",
                              countedUpTo >= (idx + 1) * 10
                                ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                                : "border-[#9E6E46]/35 bg-[#F7F1E3] text-[#3B2518]",
                            )}
                          >
                            <span className="font-display text-sm font-black tabular-nums">
                              {(idx + 1) * 10}
                            </span>
                            <span className="text-[9px] opacity-80">حزمة 10</span>
                          </button>
                        ))}
                        {selectedNumber.num % 10 > 0 && (
                          <div className="flex h-12 items-center gap-1 rounded-xl border border-[#9E6E46]/30 bg-[#EFE6D3]/60 px-2.5 text-xs font-extrabold text-[#3B2518]">
                            +{selectedNumber.num % 10}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => speakBilingual(selectedNumber.wordAr, selectedNumber.wordEn)}
                    className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-xs font-bold text-primary-foreground transition active:scale-95 whitespace-nowrap"
                  >
                    <Volume2 className="size-4" />
                    <span>انطق الرقم</span>
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5 lg:col-span-7">
                  {KID_NUMBERS.map((n) => {
                    const active = selectedNumber.num === n.num;
                    return (
                      <button
                        key={n.num}
                        type="button"
                        onClick={() => {
                          setSelectedNumber(n);
                          setCountedUpTo(0);
                          playPopSound();
                          speakBilingual(n.wordAr, n.wordEn);
                        }}
                        className={cn(
                          "surface flex min-h-[82px] flex-col items-center justify-center rounded-2xl border p-2 transition active:scale-95",
                          active
                            ? "border-primary bg-primary/10 ring-2 ring-primary/25"
                            : "border-border hover:border-primary/40",
                        )}
                      >
                        <span className="font-display text-2xl font-extrabold text-foreground tabular-nums">
                          {n.num}
                        </span>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {n.wordAr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Colors & Shapes */}
            {abcSubTab === "colors" && (
              <div className="space-y-6">
                <div>
                  <h3 className="mb-3 text-base font-extrabold text-[#3B2518]">
                    الألوان المبهجة ({KID_COLORS.length})
                  </h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {KID_COLORS.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          playPopSound();
                          speakBilingual(`${col.nameAr}، ${col.exampleAr}`, col.nameEn);
                        }}
                        className="surface flex items-center gap-3 rounded-2xl border border-border p-3.5 text-right transition hover:border-primary/50 active:scale-95"
                      >
                        <span
                          className="size-12 shrink-0 rounded-2xl border border-black/10 shadow-inner"
                          style={{ backgroundColor: col.hex }}
                        />
                        <div className="min-w-0">
                          <span className="block text-sm font-extrabold text-foreground">
                            {col.nameAr}
                          </span>
                          <span dir="ltr" className="block text-xs font-semibold text-primary">
                            {col.nameEn}
                          </span>
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {col.exampleAr}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 text-base font-extrabold text-foreground">الأشكال الهندسية</h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {KID_SHAPES.map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => {
                          playPopSound();
                          speakBilingual(sh.nameAr, sh.nameEn);
                        }}
                        className="surface flex items-center gap-3.5 rounded-2xl border border-border p-4 text-right transition hover:border-primary/50 active:scale-95"
                      >
                        <KidIllustration artId={sh.id} size={54} accentHex={sh.hex} />
                        <div className="min-w-0">
                          <span className="block text-base font-extrabold text-foreground">
                            {sh.nameAr}
                          </span>
                          <span dir="ltr" className="block text-xs font-bold text-primary">
                            {sh.nameEn}
                          </span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                            {sh.sidesHintAr}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tracing & Drawing Pad */}
            {abcSubTab === "draw" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-muted-foreground">اختر حرفاً للتتبع:</span>
                  {["أ", "ب", "ت", "م", "ن", "A", "B", "C", "1", "2", "3", ""].map((g) => (
                    <button
                      key={g || "free"}
                      type="button"
                      onClick={() => {
                        playPopSound();
                        setTraceGuide(g);
                      }}
                      className={cn(
                        "min-h-[38px] min-w-[38px] rounded-xl border px-3 text-xs font-bold transition",
                        traceGuide === g
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:bg-secondary",
                      )}
                    >
                      {g || "رسم حر"}
                    </button>
                  ))}
                </div>
                <KidDrawingPad
                  guideLabel={traceGuide || undefined}
                  onFinishDrawing={() => {
                    addStars(2);
                    toast.success("رسام مبدع! حصلت على نجمتين");
                  }}
                />
              </div>
            )}
          </section>
        )}

        {/* ================================================================ */}
        {/* TAB 4: SENTENCE BUILDER & NATURAL DAILY PHRASES                  */}
        {/* ================================================================ */}
        {activeTab === "sentences" && (
          <section className="mt-5 space-y-6">
            {/* Interactive Picture Sentence Builder */}
            <div className="surface rounded-3xl border border-border p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-foreground">
                    صانع الجمل بالصور — ركّب جملتك بنفسك!
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    اختر الفاعل والفعل والشيء لتتكون جملة طبيعية ينطقها الطفل
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSuccessChime();
                    speakBilingual(builtSentenceAr, builtSentenceEn);
                    addStars(1);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-xs font-bold text-primary-foreground transition active:scale-95 whitespace-nowrap"
                >
                  <Volume2 className="size-4" />
                  <span>انطق الجملة كاملة</span>
                </button>
              </div>

              {/* Live Assembled Visual Sentence Strip */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-border bg-muted/50 p-4">
                {[builderSubject, builderVerb, builderObject].map((part, idx) => (
                  <React.Fragment key={part.id}>
                    <div className="flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 shadow-xs">
                      <KidIllustration artId={part.artId} size={36} />
                      <div className="text-right">
                        <span className="block text-sm font-extrabold text-foreground">
                          {part.labelAr}
                        </span>
                        <span dir="ltr" className="block text-[11px] font-semibold text-primary">
                          {part.labelEn}
                        </span>
                      </div>
                    </div>
                    {idx < 2 && (
                      <span aria-hidden="true" className="text-lg font-bold text-muted-foreground">
                        +
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              <div className="mt-3 text-center">
                <p className="text-xl font-extrabold text-foreground">{builtSentenceAr}</p>
                <p dir="ltr" className="font-display text-base font-bold text-primary">
                  {builtSentenceEn}
                </p>
              </div>

              {/* 3 Tile Columns */}
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-border bg-card/60 p-3">
                  <p className="mb-2 text-xs font-bold text-muted-foreground">١. من؟</p>
                  <div className="grid grid-cols-2 gap-2">
                    {SENTENCE_SUBJECTS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          playPopSound();
                          setBuilderSubject(s);
                        }}
                        className={cn(
                          "flex min-h-[48px] items-center gap-2 rounded-xl border p-2 text-right transition",
                          builderSubject.id === s.id
                            ? "border-primary bg-primary/10 font-bold"
                            : "border-border bg-card hover:bg-secondary",
                        )}
                      >
                        <KidIllustration artId={s.artId} size={28} />
                        <span className="text-xs font-bold text-foreground">{s.labelAr}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-card/60 p-3">
                  <p className="mb-2 text-xs font-bold text-muted-foreground">٢. ماذا يفعل؟</p>
                  <div className="grid grid-cols-2 gap-2">
                    {SENTENCE_VERBS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          playPopSound();
                          setBuilderVerb(v);
                        }}
                        className={cn(
                          "flex min-h-[48px] items-center gap-2 rounded-xl border p-2 text-right transition",
                          builderVerb.id === v.id
                            ? "border-primary bg-primary/10 font-bold"
                            : "border-border bg-card hover:bg-secondary",
                        )}
                      >
                        <KidIllustration artId={v.artId} size={28} />
                        <span className="text-xs font-bold text-foreground">{v.labelAr}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-card/60 p-3">
                  <p className="mb-2 text-xs font-bold text-muted-foreground">٣. ماذا؟</p>
                  <div className="grid grid-cols-2 gap-2">
                    {SENTENCE_OBJECTS.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          playPopSound();
                          setBuilderObject(o);
                        }}
                        className={cn(
                          "flex min-h-[48px] items-center gap-2 rounded-xl border p-2 text-right transition",
                          builderObject.id === o.id
                            ? "border-primary bg-primary/10 font-bold"
                            : "border-border bg-card hover:bg-secondary",
                        )}
                      >
                        <KidIllustration artId={o.artId} size={28} />
                        <span className="text-xs font-bold text-foreground">{o.labelAr}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Mic Repeat Studio for the Assembled Sentence */}
            <KidSpeechStudio
              targetAr={builtSentenceAr}
              targetEn={builtSentenceEn}
              artId={builderObject.artId}
              langMode={langMode}
              onSuccess={() => addStars(2)}
            />

            {/* Daily Essential Phrases */}
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-foreground">
                  جمل الاحتياجات والتعبير اليومي الطبيعي
                </h3>
                <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-muted p-1">
                  {[
                    { id: "all", label: "الكل" },
                    { id: "needs", label: "الاحتياجات" },
                    { id: "feelings", label: "المشاعر" },
                    { id: "manners", label: "الكلمات اللطيفة" },
                    { id: "routine", label: "الروتين اليومي" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        playPopSound();
                        setPhraseFilter(f.id as typeof phraseFilter);
                      }}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-xs font-semibold transition whitespace-nowrap",
                        phraseFilter === f.id
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPhrases.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      playPopSound();
                      speakBilingual(p.phraseAr, p.phraseEn);
                      markMastered(p.id, true);
                    }}
                    className="surface flex items-center gap-3.5 rounded-2xl border border-border p-4 text-right transition hover:border-primary/50 active:scale-95"
                  >
                    <KidIllustration artId={p.artId} size={50} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        {p.groupLabelAr} · {p.situationAr}
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-foreground">{p.phraseAr}</p>
                      <p dir="ltr" className="mt-0.5 text-xs font-semibold text-primary">
                        {p.phraseEn}
                      </p>
                    </div>
                    <Volume2 className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ================================================================ */}
        {/* TAB 5: ILLUSTRATED PICTURE STORIES & NI CONVERSATIONS            */}
        {/* ================================================================ */}
        {activeTab === "stories" && (
          <section className="mt-5 space-y-5">
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-muted/60 p-1.5 w-fit">
              <button
                type="button"
                onClick={() => {
                  playPopSound();
                  setStoryMode("stories");
                }}
                className={cn(
                  "min-h-[40px] rounded-xl px-4 text-xs font-bold transition whitespace-nowrap",
                  storyMode === "stories"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                قصص مصورة بصوت دافئ
              </button>
              <button
                type="button"
                onClick={() => {
                  playPopSound();
                  setStoryMode("dialogue");
                }}
                className={cn(
                  "min-h-[40px] rounded-xl px-4 text-xs font-bold transition whitespace-nowrap",
                  storyMode === "dialogue"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                حوار المواقف مع NI الصغير
              </button>
            </div>

            {storyMode === "stories" && (
              <div className="space-y-5">
                {/* Story Picker */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {KID_STORIES.map((st) => {
                    const active = st.id === activeStoryId;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          playPopSound();
                          setActiveStoryId(st.id);
                          setStoryPageIdx(0);
                          setStoryQuizResult(null);
                        }}
                        className={cn(
                          "surface overflow-hidden rounded-2xl border text-right transition active:scale-95",
                          active
                            ? "border-primary ring-2 ring-primary/25"
                            : "border-border hover:border-primary/40",
                        )}
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
                          <SafeStoryImage
                            src={st.coverSrc}
                            alt={st.titleAr}
                            fallbackLabel={st.titleAr}
                            className="size-full object-cover"
                          />
                        </div>
                        <div className="p-3">
                          <p className="text-[11px] font-medium text-muted-foreground">
                            {st.ageLabel} · {st.pages.length} صفحات
                          </p>
                          <h4 className="mt-0.5 text-sm font-extrabold text-foreground">
                            {st.titleAr}
                          </h4>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Active Story Reader */}
                <div className="surface overflow-hidden rounded-3xl border border-border">
                  <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
                    <div className="aspect-[4/3] w-full overflow-hidden bg-muted lg:col-span-6 lg:aspect-auto">
                      <SafeStoryImage
                        src={currentStoryPage.imageSrc}
                        alt={currentStory.titleAr}
                        fallbackLabel={currentStory.titleAr}
                        className="size-full object-cover lg:h-full"
                      />
                    </div>
                    <div className="flex flex-col justify-between p-5 sm:p-7 lg:col-span-6">
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground">
                          {currentStory.titleAr} · صفحة {storyPageIdx + 1} من{" "}
                          {currentStory.pages.length}
                        </p>
                        <p className="mt-3 text-lg font-bold leading-relaxed text-foreground sm:text-xl">
                          {currentStoryPage.textAr}
                        </p>
                        <p
                          dir="ltr"
                          className="mt-2 font-display text-sm font-semibold leading-relaxed text-primary"
                        >
                          {currentStoryPage.textEn}
                        </p>

                        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-muted/50 p-3">
                          <KidIllustration artId={currentStoryPage.artId} size={42} />
                          <div>
                            <span className="text-[11px] font-medium text-muted-foreground">
                              كلمة الصفحة الجديدة
                            </span>
                            <p className="text-sm font-extrabold text-foreground">
                              {currentStoryPage.focusWordAr} ·{" "}
                              <span dir="ltr" className="text-primary">
                                {currentStoryPage.focusWordEn}
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            playPopSound();
                            speakBilingual(currentStoryPage.textAr, currentStoryPage.textEn);
                          }}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-xs font-bold text-primary-foreground transition active:scale-95 whitespace-nowrap"
                        >
                          <Volume2 className="size-4" />
                          <span>اقرأ الصفحة بصوت عالٍ</span>
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={storyPageIdx === 0}
                            onClick={() => {
                              playPopSound();
                              setStoryPageIdx((i) => Math.max(0, i - 1));
                            }}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-border bg-card px-3.5 text-xs font-bold text-foreground disabled:opacity-40 whitespace-nowrap"
                          >
                            <ChevronRight className="size-4" />
                            <span>السابقة</span>
                          </button>
                          <button
                            type="button"
                            disabled={storyPageIdx >= currentStory.pages.length - 1}
                            onClick={() => {
                              playPopSound();
                              setStoryPageIdx((i) =>
                                Math.min(currentStory.pages.length - 1, i + 1),
                              );
                            }}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-border bg-card px-3.5 text-xs font-bold text-foreground disabled:opacity-40 whitespace-nowrap"
                          >
                            <span>التالية</span>
                            <ChevronLeft className="size-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Story Comprehension Check on Last Page */}
                  {storyPageIdx === currentStory.pages.length - 1 && (
                    <div className="border-t border-border bg-muted/40 p-5">
                      <h4 className="text-sm font-extrabold text-foreground">
                        سؤال القصة: {currentStory.quizQuestionAr}
                      </h4>
                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {currentStory.quizOptions.map((opt) => (
                          <button
                            key={opt.labelAr}
                            type="button"
                            onClick={() => {
                              if (opt.correct) {
                                playStarFanfare();
                                addStars(3);
                                setStoryQuizResult("ممتاز! فهمت القصة وحصلت على 3 نجوم!");
                                speak("رائع! إجابة صحيحة", "ar", 0.9);
                              } else {
                                playGentleRetry();
                                setStoryQuizResult("اقرأ القصة مرة أخرى وجرّب إجابة ثانية");
                              }
                            }}
                            className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-border bg-card p-3 text-right transition hover:border-primary/50 active:scale-95"
                          >
                            <KidIllustration artId={opt.artId} size={38} />
                            <span className="text-xs font-bold text-foreground">{opt.labelAr}</span>
                          </button>
                        ))}
                      </div>
                      {storyQuizResult && (
                        <p className="mt-3 text-xs font-bold text-primary">{storyQuizResult}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Interactive NI Dialogue Practice */}
            {storyMode === "dialogue" && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
                <div className="space-y-2 lg:col-span-4">
                  <h3 className="text-sm font-extrabold text-foreground">اختر موقفاً للحوار الطبيعي</h3>
                  {DAILY_DIALOGUE_SCENARIOS.map((sc, idx) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        playPopSound();
                        setActiveScenarioIdx(idx);
                        setNiReaction(null);
                        setNiMood("happy");
                        speakBilingual(sc.niPromptAr, sc.niPromptEn);
                      }}
                      className={cn(
                        "surface flex w-full min-h-[60px] items-center gap-3 rounded-2xl border p-3.5 text-right transition",
                        activeScenarioIdx === idx
                          ? "border-primary bg-primary/10"
                          : "border-border hover:bg-secondary",
                      )}
                    >
                      <KidIllustration artId={sc.artId} size={40} />
                      <span className="text-sm font-bold text-foreground">{sc.titleAr}</span>
                    </button>
                  ))}
                </div>

                <div className="surface rounded-3xl border border-border p-5 sm:p-6 lg:col-span-8">
                  {(() => {
                    const sc = DAILY_DIALOGUE_SCENARIOS[activeScenarioIdx];
                    return (
                      <div>
                        <div className="flex flex-col items-center gap-4 sm:flex-row">
                          <NiRobot character="ni" mood={niMood} size={86} />
                          <div className="flex-1 rounded-2xl border border-border bg-muted/50 p-4 text-right">
                            <p className="text-sm font-bold leading-relaxed text-foreground">
                              {sc.niPromptAr}
                            </p>
                            <p dir="ltr" className="mt-1 text-xs font-semibold text-primary">
                              {sc.niPromptEn}
                            </p>
                            <button
                              type="button"
                              onClick={() => speakBilingual(sc.niPromptAr, sc.niPromptEn)}
                              className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground whitespace-nowrap"
                            >
                              <Volume2 className="size-3.5" />
                              <span>اسمع سؤال NI</span>
                            </button>
                          </div>
                        </div>

                        <p className="mt-5 text-xs font-bold text-muted-foreground">
                          اختر الرد الطبيعي وكرره بصوتك:
                        </p>
                        <div className="mt-2.5 space-y-2.5">
                          {sc.childReplies.map((rep) => (
                            <button
                              key={rep.textAr}
                              type="button"
                              onClick={() => {
                                playSuccessChime();
                                setNiMood("celebrate");
                                setNiReaction(rep.niReactionAr);
                                addStars(2);
                                speakBilingual(rep.textAr, rep.textEn);
                              }}
                              className="flex w-full min-h-[54px] items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-right transition hover:border-primary active:scale-[0.99]"
                            >
                              <div>
                                <span className="block text-sm font-extrabold text-foreground">
                                  {rep.textAr}
                                </span>
                                <span dir="ltr" className="block text-xs font-medium text-primary">
                                  {rep.textEn}
                                </span>
                              </div>
                              <Volume2 className="size-4 shrink-0 text-muted-foreground" />
                            </button>
                          ))}
                        </div>

                        {niReaction && (
                          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-success/30 bg-success/10 px-4 py-3 text-xs font-bold text-success">
                            <Award className="size-4 shrink-0" />
                            <span>{niReaction} (+2 نجمة)</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ================================================================ */}
        {/* TAB 6: GAMES, XYLOPHONE MUSIC & FREE DRAWING PAD                 */}
        {/* ================================================================ */}
        {activeTab === "games" && (
          <section className="mt-5 space-y-5">
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-muted/60 p-1.5">
              {[
                { id: "picture-quiz", label: "اسمع واختر الصورة" },
                { id: "phrase-quiz", label: "لعبة ماذا نقول؟" },
                { id: "music", label: "إكسيليفون الموسيقى" },
                { id: "draw", label: "سبورة الرسم الحر" },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    playPopSound();
                    setGameMode(g.id as typeof gameMode);
                  }}
                  className={cn(
                    "min-h-[40px] rounded-xl px-3.5 text-xs font-bold transition whitespace-nowrap",
                    gameMode === g.id
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {/* Game 1: Picture Guessing Quiz */}
            {gameMode === "picture-quiz" && quizTarget && (
              <div className="surface mx-auto max-w-2xl rounded-3xl border border-border p-5 text-center sm:p-6">
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                  <span>لعبة التخمين المصوّرة</span>
                  <span className="font-display tabular-nums">النقاط: {quizScore}</span>
                </div>

                <h3 className="mt-3 text-xl font-extrabold text-foreground">
                  أين صورة: <span className="text-primary">{quizTarget.wordAr}</span>؟
                </h3>
                <p dir="ltr" className="font-display text-sm font-bold text-muted-foreground">
                  Find: {quizTarget.wordEn}
                </p>

                <button
                  type="button"
                  onClick={() => speakBilingual(`أين ${quizTarget.wordAr}؟`, `Where is ${quizTarget.wordEn}?`)}
                  className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-card px-4 text-xs font-bold text-foreground hover:bg-secondary whitespace-nowrap"
                >
                  <Volume2 className="size-4" />
                  <span>أعد نطق السؤال</span>
                </button>

                {quizFeedback && (
                  <div
                    className={cn(
                      "mt-4 rounded-xl px-4 py-2.5 text-xs font-bold",
                      quizFeedback.ok
                        ? "bg-success/15 text-success"
                        : "bg-amber-500/15 text-amber-600 dark:text-amber-300",
                    )}
                  >
                    {quizFeedback.text}
                  </div>
                )}

                <div className="mt-5 grid grid-cols-2 gap-3">
                  {quizOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePictureGuess(opt)}
                      className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-4 transition hover:border-primary active:scale-95"
                    >
                      <KidIllustration artId={opt.artId} size={64} />
                      <span className="text-sm font-extrabold text-foreground">{opt.wordAr}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playPopSound();
                    startPictureQuiz();
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
                >
                  <RefreshCcw className="size-3.5" />
                  <span>سؤال جديد</span>
                </button>
              </div>
            )}

            {/* Game 2: Situational Natural Speech Quiz */}
            {gameMode === "phrase-quiz" && (
              <div className="surface mx-auto max-w-2xl rounded-3xl border border-border p-5 text-center sm:p-6">
                <div className="mx-auto grid size-24 place-items-center rounded-2xl bg-secondary/60 p-3">
                  <KidIllustration artId={currentSentenceQuiz.artId} size={74} />
                </div>
                <h3 className="mt-3 text-lg font-extrabold text-foreground">
                  {currentSentenceQuiz.promptAr}
                </h3>
                <button
                  type="button"
                  onClick={() => speak(currentSentenceQuiz.promptAr, "ar", 0.9)}
                  className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary whitespace-nowrap"
                >
                  <Volume2 className="size-3.5" />
                  <span>استمع للسؤال</span>
                </button>

                <div className="mt-4 space-y-2.5">
                  {currentSentenceQuiz.options.map((opt) => (
                    <button
                      key={opt.textAr}
                      type="button"
                      onClick={() => {
                        if (opt.correct) {
                          playStarFanfare();
                          addStars(3);
                          setSentenceQuizFeedback({
                            ok: true,
                            text: `رائع! نقول: "${opt.textAr}"`,
                          });
                          speakBilingual(opt.textAr, opt.textEn);
                          window.setTimeout(() => {
                            setSentenceQuizFeedback(null);
                            setSentenceQuizIdx((i) => i + 1);
                          }, 1800);
                        } else {
                          playGentleRetry();
                          setSentenceQuizFeedback({
                            ok: false,
                            text: "فكّر في الموقف وجرّب جملة أخرى!",
                          });
                        }
                      }}
                      className="flex w-full min-h-[54px] items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 text-right transition hover:border-primary active:scale-[0.99]"
                    >
                      <span className="text-sm font-bold text-foreground">{opt.textAr}</span>
                      <span dir="ltr" className="text-xs font-semibold text-primary">
                        {opt.textEn}
                      </span>
                    </button>
                  ))}
                </div>

                {sentenceQuizFeedback && (
                  <p
                    className={cn(
                      "mt-4 rounded-xl px-4 py-2 text-xs font-bold",
                      sentenceQuizFeedback.ok
                        ? "bg-success/15 text-success"
                        : "bg-amber-500/15 text-amber-600 dark:text-amber-300",
                    )}
                  >
                    {sentenceQuizFeedback.text}
                  </p>
                )}
              </div>
            )}

            {/* Game 3: Musical Xylophone */}
            {gameMode === "music" && (
              <div className="surface mx-auto max-w-3xl rounded-3xl border border-border p-5 text-center sm:p-6">
                <div className="flex items-center justify-center gap-2">
                  <Music className="size-5 text-primary" />
                  <h3 className="text-lg font-extrabold text-foreground">
                    إكسيليفون الطفل الموسيقي — اعزف وغنِّ!
                  </h3>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  المس المفاتيح الملونة لسماع النغمات الموسيقية وتنمية الإيقاع السمعي للنطق
                </p>

                <div className="mt-5 grid grid-cols-4 gap-2.5 sm:grid-cols-8">
                  {XYLOPHONE_KEYS.map((k, idx) => (
                    <button
                      key={k.note}
                      type="button"
                      onClick={() => {
                        playPianoNote(k.freq);
                        speak(k.labelAr, "ar", 1.0);
                      }}
                      style={{
                        backgroundColor: k.color,
                        minHeight: `${140 + (7 - idx) * 10}px`,
                      }}
                      className="flex flex-col items-center justify-end rounded-2xl p-3 text-white shadow-md transition-transform hover:-translate-y-1 active:scale-95"
                    >
                      <span className="text-sm font-extrabold">{k.labelAr}</span>
                      <span className="font-display text-[11px] opacity-90">{k.note}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Game 4: Free Creative Drawing */}
            {gameMode === "draw" && (
              <div className="mx-auto max-w-3xl">
                <KidDrawingPad
                  onFinishDrawing={() => {
                    addStars(2);
                    toast.success("لوحة رائعة! حصلت على نجمتين");
                  }}
                />
              </div>
            )}
          </section>
        )}

        {/* ================================================================ */}
        {/* NEW EXPANDED KID STUDIOS (6 Brand-New Interactive Modules!)       */}
        {/* ================================================================ */}
        {activeTab === "extra-words" && (
          <section className="mt-5 space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-foreground">
                كلمات جديدة — المشاعر، المهن، الملابس والفضاء
              </h2>
              <p className="text-xs text-muted-foreground">
                المس أي بطاقة لسماع الكلمة والجملة بالصوت الواضح
              </p>
            </div>
            <KidsExtraWordsStudio
              langMode={langMode}
              speakKid={speakBilingual}
              awardStars={(n, msg) => {
                addStars(n);
                if (msg) toast.success(msg);
              }}
            />
          </section>
        )}

        {activeTab === "opposites" && (
          <section className="mt-5 space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-foreground">
                الأضداد والمقارنة · أيام الأسبوع والفصول
              </h2>
              <p className="text-xs text-muted-foreground">
                اضغط على أي بطاقة لتسمع الكلمة وعكسها وتتعرف على الأيام والفصول
              </p>
            </div>
            <KidsOppositesAndTimeStudio
              langMode={langMode}
              speakKid={speakBilingual}
              awardStars={(n, msg) => {
                addStars(n);
                if (msg) toast.success(msg);
              }}
            />
          </section>
        )}

        {activeTab === "math" && (
          <section className="mt-5 space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-foreground">
                الحساب الممتع بالصور — عدّ واجمع واطرح!
              </h2>
              <p className="text-xs text-muted-foreground">
                عدّ الأشكال الملونة على الشاشة واختر الرقم الصحيح لتربح نجوماً
              </p>
            </div>
            <KidsVisualMathStudio
              langMode={langMode}
              speakKid={speakBilingual}
              awardStars={(n, msg) => {
                addStars(n);
                if (msg) toast.success(msg);
              }}
            />
          </section>
        )}

        {activeTab === "memory" && (
          <section className="mt-5 space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-foreground">
                لعبة الذاكرة والمطابقة — أين البطاقة المشابهة؟
              </h2>
              <p className="text-xs text-muted-foreground">
                اقلب بطاقتين متشابهتين لتسمع اسم الصورة وتجمع النجوم
              </p>
            </div>
            <KidsMemoryMatchStudio
              langMode={langMode}
              speakKid={speakBilingual}
              awardStars={(n, msg) => {
                addStars(n);
                if (msg) toast.success(msg);
              }}
            />
          </section>
        )}

        {activeTab === "riddles" && (
          <section className="mt-5 space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-foreground">
                ألغاز «من أنا؟» وترتيب حروف الكلمات
              </h2>
              <p className="text-xs text-muted-foreground">
                استمع للحزورة واختر الصورة الصحيحة، أو رتّب الحروف لتكوين الكلمة
              </p>
            </div>
            <KidsRiddlesAndSpellingStudio
              langMode={langMode}
              speakKid={speakBilingual}
              awardStars={(n, msg) => {
                addStars(n);
                if (msg) toast.success(msg);
              }}
            />
          </section>
        )}

        {activeTab === "stickers" && (
          <section className="mt-5 space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-foreground">
                لوحة الملصقات والجوائز الذهبية
              </h2>
              <p className="text-xs text-muted-foreground">
                كلما لعبت وتعلمت أكثر فتحت ملصقات جديدة مميزة!
              </p>
            </div>
            <KidsStickersBoardStudio starCount={starCount} />
          </section>
        )}
      </main>
    </div>
  );
}
