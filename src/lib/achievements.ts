import { useEffect, useState } from "react";
import { readMedProgress } from "./activeSpecialty";
import { readTotalAccountXp } from "./levelSystem";
import { readLevelZeroProgress } from "./levelZero";
import { readOxfordProgress } from "./oxfordData";
import { getCompletedStages, type LangProgress } from "./path";
import { readSchoolProgress } from "./schoolProgress";
import {
  ACTIVITY_EVENT,
  computeConsecutiveStreak,
  readActivityDays,
  recordStudyActivity,
} from "./studyActivity";

export { recordStudyActivity };

const PATH_KEY = "lugha-path";
const REVIEW_STORAGE_KEY = "lugha-srs-review-v1";
const CARTOON_KEY_PREFIX = "lugha-real-cartoon-v2-";

export type AchievementTier = 1 | 2 | 3 | 4 | 5;

export interface AchievementTierMeta {
  tier: AchievementTier;
  titleAr: string;
  difficultyAr: string;
  accentHex: string;
}

export const ACHIEVEMENT_TIERS: AchievementTierMeta[] = [
  { tier: 1, titleAr: "المستوى ١ · البدايات المشرقة", difficultyAr: "سهل", accentHex: "#38BDF8" },
  { tier: 2, titleAr: "المستوى ٢ · الانطلاقة الثابتة", difficultyAr: "متوسط", accentHex: "#2DD4BF" },
  { tier: 3, titleAr: "المستوى ٣ · تحدّي المثابرة", difficultyAr: "صعب", accentHex: "#818CF8" },
  { tier: 4, titleAr: "المستوى ٤ · نخبة الإتقان", difficultyAr: "صعب جداً", accentHex: "#F59E0B" },
  { tier: 5, titleAr: "المستوى ٥ · أسطورة nearfa", difficultyAr: "صعب كلش", accentHex: "#F43F5E" },
];

export type AchievementIconKind =
  | "sparkles"
  | "flame"
  | "trophy"
  | "book"
  | "award"
  | "star"
  | "briefcase"
  | "graduation"
  | "zap";

export interface AchievementBadge {
  id: string;
  tier: AchievementTier;
  titleAr: string;
  descriptionAr: string;
  icon: AchievementIconKind;
  current: number;
  target: number;
  unitAr: string;
  unlocked: boolean;
  rewardId: string;
  rewardLabelAr: string;
}

export interface LearningSummary {
  streakDays: number;
  wordsLearned: number;
  completedStages: number;
  completedTasks: number;
  specialtyStages: number;
  totalStars: number;
  xp: number;
  levelZeroDone: number;
  schoolMastered: number;
  reviewsDone: number;
  cartoonScenesDone: number;
  storiesRead?: number;
}

function readPathStats(lang: string): {
  completedStages: number;
  stars: number;
  xp: number;
} {
  try {
    const store = JSON.parse(localStorage.getItem(PATH_KEY) ?? "{}") as Record<string, LangProgress>;
    const progress = store[lang];
    if (!progress) return { completedStages: 0, stars: 0, xp: 0 };
    const completedStages = getCompletedStages(progress).length;
    const stars = Object.values(progress.stars ?? {}).reduce(
      (sum, val) => sum + (Number.isFinite(val) ? Number(val) : 0),
      0,
    );
    return {
      completedStages,
      stars,
      xp: Number(progress.xp) || 0,
    };
  } catch {
    return { completedStages: 0, stars: 0, xp: 0 };
  }
}

function readSpecialtyStats(lang: string): { stages: number; stars: number } {
  try {
    const raw = readMedProgress(lang);
    let stages = 0;
    let stars = 0;
    for (const val of Object.values(raw)) {
      const s = Number(val) || 0;
      if (s > 0) {
        stages += 1;
        stars += s;
      }
    }
    return { stages, stars };
  } catch {
    return { stages: 0, stars: 0 };
  }
}

function readReviewedCount(lang: string): number {
  try {
    const raw = JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY) ?? "[]");
    if (!Array.isArray(raw)) return 0;
    return raw.filter((item) => {
      if (!item || typeof item !== "object") return false;
      const itemLang = (item as { lang?: string }).lang || "en";
      if (itemLang !== lang) return false;
      return (
        (Number((item as { repetitions?: number }).repetitions) || 0) > 0 ||
        Boolean((item as { lastReviewedAt?: number }).lastReviewedAt)
      );
    }).length;
  } catch {
    return 0;
  }
}

function readCartoonScenesDone(lang: string): number {
  try {
    let total = 0;
    const suffix = lang === "en" ? "" : `::${lang}`;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(CARTOON_KEY_PREFIX)) continue;
      const hasAnyLangSuffix = k.includes("::");
      if (lang === "en") {
        if (hasAnyLangSuffix) continue;
      } else if (!k.endsWith(suffix)) {
        continue;
      }
      const parsed = JSON.parse(localStorage.getItem(k) ?? "{}") as { completed?: unknown };
      if (Array.isArray(parsed.completed)) {
        total += parsed.completed.length;
      }
    }
    return total;
  } catch {
    return 0;
  }
}

export function getLearningSummary(lang = "en"): LearningSummary {
  const days = readActivityDays(lang);
  const streakDays = computeConsecutiveStreak(days);
  const pathStats = readPathStats(lang);
  const medStats = readSpecialtyStats(lang);
  const ox = readOxfordProgress(lang);
  const lz = readLevelZeroProgress(lang);
  const school = readSchoolProgress(lang);
  const srsReviewsDone = readReviewedCount(lang);
  const cartoonScenesDone = readCartoonScenesDone(lang);
  const accountXp = readTotalAccountXp();

  const oxUnitsCount = Object.keys(ox.completedUnits ?? {}).length;
  const oxReviewsCount = Object.keys(ox.completedReviews ?? {}).length;
  const oxStoriesCount = Object.keys(ox.completedStories ?? {}).length;
  const oxStagesCount = oxUnitsCount + oxReviewsCount;
  const oxStars =
    Object.values(ox.completedUnits ?? {}).reduce(
      (sum, item) => sum + (Number(item?.stars) || 0),
      0,
    ) +
    Object.values(ox.completedReviews ?? {}).reduce(
      (sum, item) => sum + (Number(item?.stars) || 0),
      0,
    );

  const lzStars = Object.values(lz.stars ?? {}).reduce((sum, v) => sum + (Number(v) || 0), 0);

  let goalsStories = 0;
  let goalsPodcasts = 0;
  let goalsWords = 0;
  let goalsSentences = 0;
  let goalsReviews = 0;
  let goalsStages = 0;
  let goalsTasks = 0;
  try {
    const rawGoals = JSON.parse(localStorage.getItem("nearfa-goals-progress-v1") ?? "{}") as Record<
      string,
      {
        lang?: string;
        stories?: number;
        podcasts?: number;
        words?: number;
        sentences?: number;
        reviews?: number;
        stages?: number;
        completedKeys?: unknown[];
      }
    >;
    if (rawGoals && typeof rawGoals === "object") {
      for (const rec of Object.values(rawGoals)) {
        if (rec && (rec.lang || "en") === lang) {
          goalsStories += Math.max(0, Number(rec.stories) || 0);
          goalsPodcasts += Math.max(0, Number(rec.podcasts) || 0);
          goalsWords += Math.max(0, Number(rec.words) || 0);
          goalsSentences += Math.max(0, Number(rec.sentences) || 0);
          goalsReviews += Math.max(0, Number(rec.reviews) || 0);
          goalsStages += Math.max(0, Number(rec.stages) || 0);
          goalsTasks += Array.isArray(rec.completedKeys) ? rec.completedKeys.length : 0;
        }
      }
    }
  } catch {
    // ignore storage errors
  }

  const reviewsDone = Math.max(srsReviewsDone, goalsReviews);
  const wordsLearned =
    pathStats.completedStages * 20 +
    medStats.stages * 20 +
    oxUnitsCount * 5 +
    (lz.masteredWords?.length ?? 0) +
    goalsWords +
    goalsSentences +
    reviewsDone;

  const schoolDone = school.masteredIds.length + school.understoodIds.length;
  const completedStages = Math.max(
    pathStats.completedStages + medStats.stages + oxStagesCount,
    goalsStages,
  );
  const storiesRead =
    oxStoriesCount + goalsStories + goalsPodcasts + lz.completedIds.length + cartoonScenesDone;
  const completedTasks = Math.max(
    completedStages +
      oxStoriesCount +
      lz.completedIds.length +
      school.masteredIds.length +
      reviewsDone +
      cartoonScenesDone +
      (school.understoodIds.length > 0 ? 1 : 0),
    goalsTasks,
  );

  return {
    streakDays,
    wordsLearned,
    completedStages,
    completedTasks,
    specialtyStages: medStats.stages,
    totalStars: pathStats.stars + medStats.stars + lzStars + oxStars,
    xp: Math.max(pathStats.xp, accountXp, ox.xp),
    levelZeroDone: lz.completedIds.length,
    schoolMastered: schoolDone,
    reviewsDone,
    cartoonScenesDone,
    storiesRead,
  };
}

/**
 * 5-Tier Progressive Badge System (25 Badges, 5 per Tier).
 * IMPORTANT: ZERO mandatory specialty requirements — every badge can be unlocked
 * cleanly through regular learning, path stages, words, reviews, and consistency.
 */
export function buildAchievements(summary: LearningSummary, lang = "en"): AchievementBadge[] {
  const adjMap: Record<string, { adj: string; byAdj: string; wordLabel: string }> = {
    "en-gb": { adj: "البريطانية", byAdj: "باللهجة البريطانية", wordLabel: "بريطانية" },
    fa: { adj: "الفارسية", byAdj: "بالفارسية", wordLabel: "فارسية" },
    ja: { adj: "اليابانية", byAdj: "باليابانية", wordLabel: "يابانية" },
    zh: { adj: "الصينية", byAdj: "بالصينية", wordLabel: "صينية" },
    ko: { adj: "الكورية", byAdj: "بالكورية", wordLabel: "كورية" },
    fr: { adj: "الفرنسية", byAdj: "بالفرنسية", wordLabel: "فرنسية" },
    es: { adj: "الإسبانية", byAdj: "بالإسبانية", wordLabel: "إسبانية" },
    ru: { adj: "الروسية", byAdj: "بالروسية", wordLabel: "روسية" },
    de: { adj: "الألمانية", byAdj: "بالألمانية", wordLabel: "ألمانية" },
    tr: { adj: "التركية", byAdj: "بالتركية", wordLabel: "تركية" },
    it: { adj: "الإيطالية", byAdj: "بالإيطالية", wordLabel: "إيطالية" },
  };
  const labels = adjMap[lang] ?? { adj: "", byAdj: "", wordLabel: "" };
  const { adj, byAdj, wordLabel } = labels;

  const defs: Array<Omit<AchievementBadge, "unlocked">> = [
    // ================= TIER 1: البدايات المشرقة (سهل) =================
    {
      id: "first-task",
      tier: 1,
      titleAr: byAdj ? `أول خطوة ${byAdj}` : "الخطوة الأولى",
      descriptionAr: byAdj
        ? `أكمل أول درس أو مرحلة أو مراجعة ${byAdj}`
        : "أكمل أي درس أو مرحلة أو مراجعة أو مشهد تعليمي",
      icon: "sparkles",
      current: summary.completedTasks,
      target: 1,
      unitAr: "مهمة",
      rewardId: "na-hair-sky",
      rewardLabelAr: "يفتح: شعر سماوي حريري لـ نا",
    },
    {
      id: "streak-3",
      tier: 1,
      titleAr: wordLabel ? `سلسلة 3 أيام ${wordLabel}` : "سلسلة 3 أيام",
      descriptionAr: adj
        ? `استمر في تعلّم ${adj} 3 أيام متتالية`
        : "استمر في التعلّم 3 أيام متتالية",
      icon: "flame",
      current: summary.streakDays,
      target: 3,
      unitAr: "يوم",
      rewardId: "ni-hat-explorer",
      rewardLabelAr: "يفتح: قبعة المستكشف لـ ني",
    },
    {
      id: "words-100",
      tier: 1,
      titleAr: wordLabel ? `100 كلمة ${wordLabel}` : "100 كلمة متعلّمة",
      descriptionAr: wordLabel
        ? `أتقن 100 كلمة ${wordLabel} من المراحل والدروس والمراجعة`
        : "أتقن 100 كلمة من المراحل والدروس والمراجعة",
      icon: "book",
      current: summary.wordsLearned,
      target: 100,
      unitAr: "كلمة",
      rewardId: "outfit-mint",
      rewardLabelAr: "يفتح: طقم النعناع المنعش لـ ني ونا",
    },
    {
      id: "stars-15",
      tier: 1,
      titleAr: "15 نجمة تألق",
      descriptionAr: "اجمع 15 نجمة عبر المراحل والدروس المختلفة",
      icon: "star",
      current: summary.totalStars,
      target: 15,
      unitAr: "نجمة",
      rewardId: "na-clip-heart",
      rewardLabelAr: "يفتح: مشبك قلب أنيق لـ نا",
    },
    {
      id: "xp-500",
      tier: 1,
      titleAr: "500 نقطة خبرة",
      descriptionAr: "اجمع أول 500 نقطة خبرة في التعلّم",
      icon: "zap",
      current: summary.xp,
      target: 500,
      unitAr: "XP",
      rewardId: "ni-hat-cap",
      rewardLabelAr: "يفتح: قبعة كاب عصرية لـ ني",
    },

    // ================= TIER 2: الانطلاقة الثابتة (متوسط) =================
    {
      id: "tasks-15",
      tier: 2,
      titleAr: "منجز 15 مهمة",
      descriptionAr: "أكمل 15 مهمة عبر المسار والقصص والمراجعة والمناهج",
      icon: "award",
      current: summary.completedTasks,
      target: 15,
      unitAr: "مهمة",
      rewardId: "na-hair-rose",
      rewardLabelAr: "يفتح: شعر وردي كرزي لـ نا",
    },
    {
      id: "streak-7",
      tier: 2,
      titleAr: "أسبوع التزام كامل",
      descriptionAr: "واصل نشاطك التعليمي 7 أيام متتالية",
      icon: "flame",
      current: summary.streakDays,
      target: 7,
      unitAr: "يوم",
      rewardId: "ni-hat-beanie",
      rewardLabelAr: "يفتح: قبعة صوفية دافئة لـ ني",
    },
    {
      id: "words-300",
      tier: 2,
      titleAr: wordLabel ? `300 كلمة ${wordLabel}` : "300 كلمة راسخة",
      descriptionAr: "تجاوز حاجز 300 كلمة متعلّمة في رصيدك",
      icon: "book",
      current: summary.wordsLearned,
      target: 300,
      unitAr: "كلمة",
      rewardId: "outfit-royal",
      rewardLabelAr: "يفتح: زيّ أرجواني ملكي لـ نا وني",
    },
    {
      id: "reviews-40",
      tier: 2,
      titleAr: "ذاكرة لا تنسى (40)",
      descriptionAr: "أنجز 40 مراجعة ذكية لتثبيت الكلمات",
      icon: "graduation",
      current: summary.reviewsDone,
      target: 40,
      unitAr: "مراجعة",
      rewardId: "na-clip-moon",
      rewardLabelAr: "يفتح: مشبك هلال فضي لـ نا",
    },
    {
      id: "xp-2500",
      tier: 2,
      titleAr: "2,500 نقطة خبرة",
      descriptionAr: "اجمع 2,500 نقطة خبرة في رحلتك اللغوية",
      icon: "zap",
      current: summary.xp,
      target: 2500,
      unitAr: "XP",
      rewardId: "aura-teal",
      rewardLabelAr: "يفتح: هالة التوهّج التركوازية",
    },

    // ================= TIER 3: تحدّي المثابرة (صعب) =================
    {
      id: "tasks-45",
      tier: 3,
      titleAr: "مثابر 45 مهمة",
      descriptionAr: "أكمل 45 مهمة متنوعة بدون الحاجة لأي مسار إجباري",
      icon: "award",
      current: summary.completedTasks,
      target: 45,
      unitAr: "مهمة",
      rewardId: "na-hair-amber",
      rewardLabelAr: "يفتح: شعر ذهبي عسلي لـ نا",
    },
    {
      id: "streak-14",
      tier: 3,
      titleAr: "نجم الأسبوعين (14 يوماً)",
      descriptionAr: "حافظ على سلسلة تعلّم لمدة 14 يوماً متصلة",
      icon: "flame",
      current: summary.streakDays,
      target: 14,
      unitAr: "يوم",
      rewardId: "ni-hat-wizard",
      rewardLabelAr: "يفتح: قبعة الساحر الفلكي لـ ني",
    },
    {
      id: "words-750",
      tier: 3,
      titleAr: "750 كلمة متقنة",
      descriptionAr: "ابنِ حصيلة لغوية قوية تتجاوز 750 كلمة",
      icon: "book",
      current: summary.wordsLearned,
      target: 750,
      unitAr: "كلمة",
      rewardId: "outfit-emerald",
      rewardLabelAr: "يفتح: الزيّ الزمردي الفاخر",
    },
    {
      id: "stars-75",
      tier: 3,
      titleAr: "صائد 75 نجمة",
      descriptionAr: "اجمع 75 نجمة عبر المراحل والدروس التأسيسية",
      icon: "star",
      current: summary.totalStars,
      target: 75,
      unitAr: "نجمة",
      rewardId: "na-clip-bow",
      rewardLabelAr: "يفتح: فيونكة لؤلؤية لـ نا",
    },
    {
      id: "xp-10000",
      tier: 3,
      titleAr: "10,000 نقطة خبرة",
      descriptionAr: "اصل إلى 10,000 نقطة خبرة حقيقية",
      icon: "trophy",
      current: summary.xp,
      target: 10000,
      unitAr: "XP",
      rewardId: "aura-aurora",
      rewardLabelAr: "يفتح: هالة الشفق القطبي",
    },

    // ================= TIER 4: نخبة الإتقان (صعب جداً) =================
    {
      id: "tasks-120",
      tier: 4,
      titleAr: "قائد 120 مهمة",
      descriptionAr: "أتمّ 120 مرحلة أو مراجعة أو قصة تعليمية",
      icon: "award",
      current: summary.completedTasks,
      target: 120,
      unitAr: "مهمة",
      rewardId: "na-hair-violet",
      rewardLabelAr: "يفتح: شعر أرجواني نجمي لـ نا",
    },
    {
      id: "streak-30",
      tier: 4,
      titleAr: "سلسلة شهر كامل (30 يوماً)",
      descriptionAr: "انضباط استثنائي لمدة 30 يوماً متواصلة",
      icon: "flame",
      current: summary.streakDays,
      target: 30,
      unitAr: "يوم",
      rewardId: "ni-hat-crown",
      rewardLabelAr: "يفتح: تاج البطولة الذهبي لـ ني",
    },
    {
      id: "words-1500",
      tier: 4,
      titleAr: "1,500 كلمة متقدّمة",
      descriptionAr: "أتقن 1,500 كلمة ومصطلح في مساراتك",
      icon: "book",
      current: summary.wordsLearned,
      target: 1500,
      unitAr: "كلمة",
      rewardId: "outfit-crimson",
      rewardLabelAr: "يفتح: زيّ الياقوت القرمزي",
    },
    {
      id: "reviews-250",
      tier: 4,
      titleAr: "سيد المراجعة (250)",
      descriptionAr: "ثبّت 250 كلمة عبر نظام المراجعة المتباعدة",
      icon: "graduation",
      current: summary.reviewsDone,
      target: 250,
      unitAr: "مراجعة",
      rewardId: "visor-gold",
      rewardLabelAr: "يفتح: عيون ذهبية مضيئة لـ ني ونا",
    },
    {
      id: "xp-35000",
      tier: 4,
      titleAr: "35,000 نقطة خبرة",
      descriptionAr: "محطة النخبة نحو رتبة الوحش في التعلّم",
      icon: "trophy",
      current: summary.xp,
      target: 35000,
      unitAr: "XP",
      rewardId: "aura-starlight",
      rewardLabelAr: "يفتح: هالة النجوم السماوية",
    },

    // ================= TIER 5: أسطورة nearfa (صعب كلش) =================
    {
      id: "tasks-260",
      tier: 5,
      titleAr: "إعصار الإنجاز (260 مهمة)",
      descriptionAr: "أكمل 260 مهمة تعليمية عبر جميع أنشطة التعلّم",
      icon: "trophy",
      current: summary.completedTasks,
      target: 260,
      unitAr: "مهمة",
      rewardId: "na-hair-silver",
      rewardLabelAr: "يفتح: شعر فضي قمري نادر لـ نا",
    },
    {
      id: "streak-60",
      tier: 5,
      titleAr: "أسطورة الالتزام (60 يوماً)",
      descriptionAr: "60 يوماً متواصلة بلا انقطاع — صعب كلش!",
      icon: "flame",
      current: summary.streakDays,
      target: 60,
      unitAr: "يوم",
      rewardId: "ni-hat-none",
      rewardLabelAr: "يفتح: خيار خلع القبعة وإظهار خوذة ني النقية",
    },
    {
      id: "words-3500",
      tier: 5,
      titleAr: "موسوعة 3,500 كلمة",
      descriptionAr: "حصيلة لغوية عملاقة من 3,500 كلمة متقنة",
      icon: "book",
      current: summary.wordsLearned,
      target: 3500,
      unitAr: "كلمة",
      rewardId: "outfit-legend-gold",
      rewardLabelAr: "يفتح: الطقم الذهبي الأسطوري لـ ني ونا",
    },
    {
      id: "stars-220",
      tier: 5,
      titleAr: "عنقود 220 نجمة",
      descriptionAr: "اجمع 220 نجمة إتقان مثالية",
      icon: "star",
      current: summary.totalStars,
      target: 220,
      unitAr: "نجمة",
      rewardId: "na-clip-crown",
      rewardLabelAr: "يفتح: تاج الملكة الماسي لـ نا",
    },
    {
      id: "xp-100000",
      tier: 5,
      titleAr: "100,000 نقطة خبرة (الأسطورة)",
      descriptionAr: "وسام القمة المطلقة — لأقوى متعلمي اللغة فقط!",
      icon: "zap",
      current: summary.xp,
      target: 100000,
      unitAr: "XP",
      rewardId: "aura-cosmic-crown",
      rewardLabelAr: "يفتح: الهالة الكونية الملكية للاثنين",
    },
  ];

  return defs.map((d) => ({
    ...d,
    unlocked: d.current >= d.target,
  }));
}

export function useAchievements(lang = "en") {
  const [summary, setSummary] = useState<LearningSummary>(() => getLearningSummary(lang));

  useEffect(() => {
    const sync = () => setSummary(getLearningSummary(lang));
    sync();
    window.addEventListener("lugha-sync", sync);
    window.addEventListener("lugha-oxford-change", sync);
    window.addEventListener(ACTIVITY_EVENT, sync);
    window.addEventListener("lugha-school-progress-change", sync);
    window.addEventListener("lugha-review-sync", sync);
    window.addEventListener("nearfa-xp-level-change", sync);
    window.addEventListener("nearfa-goals-change", sync);
    window.addEventListener("nearfa-daily-routine-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("lugha-sync", sync);
      window.removeEventListener("lugha-oxford-change", sync);
      window.removeEventListener(ACTIVITY_EVENT, sync);
      window.removeEventListener("lugha-school-progress-change", sync);
      window.removeEventListener("lugha-review-sync", sync);
      window.removeEventListener("nearfa-xp-level-change", sync);
      window.removeEventListener("nearfa-goals-change", sync);
      window.removeEventListener("nearfa-daily-routine-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, [lang]);

  const badges = buildAchievements(summary, lang);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return {
    summary,
    badges,
    unlockedCount,
    totalCount: badges.length,
  };
}
