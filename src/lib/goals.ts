import { useCallback, useEffect, useMemo, useState } from "react";
import { getTodayDateKey } from "./analytics";
import {
  DAILY_MISSIONS_CONFIG_EVENT,
  readCachedDailyMissionsConfig,
  resolveTodayDailyMissions,
  syncDailyMissionsConfigFromCloud,
} from "./goalsRewards";
import { addAccountBonusXp, awardDailyGoalBonusOnce } from "./levelSystem";

export type CefrCode = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type GoalPeriod = "daily" | "weekly";
export type GoalTaskKey = "stages" | "stories" | "podcasts" | "words" | "sentences";

export type ExtraGoalKey =
  | "oxford"
  | "cartoons"
  | "listening"
  | "grammar"
  | "review"
  | "specialties"
  | "aiCoach"
  | "school";

export interface ExtraGoalMeta {
  key: ExtraGoalKey;
  labelAr: string;
  compactLabelAr: string;
  unitSingular: string;
  unitPlural: string;
  min: number;
  max: number;
  step: number;
  xpPerUnit: number;
  route: string;
}

export const EXTRA_GOAL_SECTIONS: ExtraGoalMeta[] = [
  {
    key: "oxford",
    labelAr: "مسار أوكسفورد (5,000)",
    compactLabelAr: "أوكسفورد",
    unitSingular: "وحدة",
    unitPlural: "وحدات",
    min: 0,
    max: 10,
    step: 1,
    xpPerUnit: 20,
    route: "/oxford-path",
  },
  {
    key: "cartoons",
    labelAr: "مشاهدة الكرتون",
    compactLabelAr: "كرتون",
    unitSingular: "حلقة",
    unitPlural: "حلقات",
    min: 0,
    max: 10,
    step: 1,
    xpPerUnit: 20,
    route: "/cartoons",
  },
  {
    key: "listening",
    labelAr: "تدريبات الاستماع",
    compactLabelAr: "استماع",
    unitSingular: "تمرين",
    unitPlural: "تمارين",
    min: 0,
    max: 10,
    step: 1,
    xpPerUnit: 15,
    route: "/listening",
  },
  {
    key: "grammar",
    labelAr: "دروس القواعد",
    compactLabelAr: "قواعد",
    unitSingular: "درس",
    unitPlural: "دروس",
    min: 0,
    max: 10,
    step: 1,
    xpPerUnit: 15,
    route: "/grammar",
  },
  {
    key: "review",
    labelAr: "المراجعة والتكرار",
    compactLabelAr: "مراجعة",
    unitSingular: "جلسة",
    unitPlural: "جلسات",
    min: 0,
    max: 10,
    step: 1,
    xpPerUnit: 15,
    route: "/review",
  },
  {
    key: "specialties",
    labelAr: "التخصصات المهنية",
    compactLabelAr: "تخصصات",
    unitSingular: "وحدة",
    unitPlural: "وحدات",
    min: 0,
    max: 10,
    step: 1,
    xpPerUnit: 20,
    route: "/specialties",
  },
  {
    key: "aiCoach",
    labelAr: "المحادثة الذكية",
    compactLabelAr: "محادثة",
    unitSingular: "جلسة",
    unitPlural: "جلسات",
    min: 0,
    max: 10,
    step: 1,
    xpPerUnit: 20,
    route: "/ai-coach",
  },
  {
    key: "school",
    labelAr: "المنهج المدرسي",
    compactLabelAr: "المدرسة",
    unitSingular: "درس",
    unitPlural: "دروس",
    min: 0,
    max: 10,
    step: 1,
    xpPerUnit: 15,
    route: "/school",
  },
];

export interface CustomGoalItem {
  id: string;
  title: string;
  target: number;
  unit: string;
  href?: string;
  createdAt: number;
}

export interface GoalsTaskTargets {
  stages: number;
  stories: number;
  podcasts: number;
  words: number;
  sentences: number;
}

export interface GoalsConfig {
  period: GoalPeriod;
  levelCode: CefrCode;
  planPresetId: string;
  dailyXpTarget: number;
  weeklyXpTarget: number;
  tasks: GoalsTaskTargets;
  extraTasks: Partial<Record<ExtraGoalKey, number>>;
  customGoals: CustomGoalItem[];
  updatedAt: number;
}

export interface CuratedStudyPlan {
  id: string;
  levelCode: CefrCode;
  levelIndex: number;
  titleAr: string;
  subtitleAr: string;
  dailyXp: number;
  weeklyXp: number;
  tasks: GoalsTaskTargets;
}

export interface GoalsDailyRecord {
  dateKey: string;
  lang: string;
  xp: number;
  stages: number;
  stories: number;
  podcasts: number;
  words: number;
  sentences: number;
  reviews: number;
  extraCounts: Record<string, number>;
  customCounts: Record<string, number>;
  completedKeys: string[];
  updatedAt: number;
}

export const CEFR_ORDER: CefrCode[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const CEFR_TO_INDEX: Record<CefrCode, number> = {
  A1: 0,
  A2: 1,
  B1: 2,
  B2: 3,
  C1: 4,
  C2: 5,
};

export const CURATED_STUDY_PLANS: CuratedStudyPlan[] = [
  {
    id: "plan-a1",
    levelCode: "A1",
    levelIndex: 0,
    titleAr: "خطة المبتدئ الجديد",
    subtitleAr: "تأسيس هادئ للمتعلم الجديد: مرحلة، قصة قصيرة، 5 كلمات، 5 جمل",
    dailyXp: 60,
    weeklyXp: 400,
    tasks: { stages: 1, stories: 1, podcasts: 0, words: 5, sentences: 5 },
  },
  {
    id: "plan-a2",
    levelCode: "A2",
    levelIndex: 1,
    titleAr: "خطة التوازن اليومي",
    subtitleAr: "مسار مرحلتين، قصة، بودكاست واحد، 5 كلمات، و5 جمل",
    dailyXp: 100,
    weeklyXp: 700,
    tasks: { stages: 2, stories: 1, podcasts: 1, words: 5, sentences: 5 },
  },
  {
    id: "plan-b1",
    levelCode: "B1",
    levelIndex: 2,
    titleAr: "خطة الطلاقة المتوسطة",
    subtitleAr: "توسيع المفردات والاستماع اليومي لبناء الثقة",
    dailyXp: 150,
    weeklyXp: 1050,
    tasks: { stages: 2, stories: 1, podcasts: 1, words: 10, sentences: 10 },
  },
  {
    id: "plan-b2",
    levelCode: "B2",
    levelIndex: 3,
    titleAr: "خطة الفهم العميق",
    subtitleAr: "قراءة قصص أطول وحفظ تراكيب متنوعة يومياً",
    dailyXp: 200,
    weeklyXp: 1400,
    tasks: { stages: 3, stories: 2, podcasts: 1, words: 15, sentences: 10 },
  },
  {
    id: "plan-c1",
    levelCode: "C1",
    levelIndex: 4,
    titleAr: "خطة الإتقان المتقدم",
    subtitleAr: "ممارسة مكثفة مع البودكاست والقراءة المتقدمة",
    dailyXp: 250,
    weeklyXp: 1750,
    tasks: { stages: 3, stories: 2, podcasts: 2, words: 20, sentences: 15 },
  },
  {
    id: "plan-c2",
    levelCode: "C2",
    levelIndex: 5,
    titleAr: "خطة الاحتراف الكاملة",
    subtitleAr: "انغماس لغوي شامل بمستوى أهل اللغة",
    dailyXp: 300,
    weeklyXp: 2100,
    tasks: { stages: 4, stories: 2, podcasts: 2, words: 25, sentences: 20 },
  },
];

export const TASK_LIMITS: Record<
  GoalTaskKey,
  { min: number; max: number; step: number; labelAr: string; unitSingular: string; unitPlural: string }
> = {
  stages: {
    min: 0,
    max: 10,
    step: 1,
    labelAr: "مراحل المسار",
    unitSingular: "مرحلة",
    unitPlural: "مراحل",
  },
  stories: {
    min: 0,
    max: 5,
    step: 1,
    labelAr: "القصص",
    unitSingular: "قصة",
    unitPlural: "قصص",
  },
  podcasts: {
    min: 0,
    max: 5,
    step: 1,
    labelAr: "البودكاست الصوتي",
    unitSingular: "حلقة",
    unitPlural: "حلقات",
  },
  words: {
    min: 0,
    max: 50,
    step: 5,
    labelAr: "حفظ الكلمات",
    unitSingular: "كلمة",
    unitPlural: "كلمات",
  },
  sentences: {
    min: 0,
    max: 50,
    step: 5,
    labelAr: "ممارسة الجمل",
    unitSingular: "جملة",
    unitPlural: "جمل",
  },
};

export const DAILY_XP_PRESETS = [60, 100, 150, 200, 300];
export const WEEKLY_XP_PRESETS = [400, 700, 1050, 1400, 2100];

const CONFIG_STORAGE_KEY = "nearfa-goals-config-v1";
const PROGRESS_STORAGE_KEY = "nearfa-goals-progress-v1";
export const GOALS_CHANGE_EVENT = "nearfa-goals-change";

const DEFAULT_PLAN = CURATED_STUDY_PLANS[1]; // A2: 2 stages, 1 story, 1 podcast, 5 words, 5 sentences

export const DEFAULT_GOALS_CONFIG: GoalsConfig = {
  period: "daily",
  levelCode: DEFAULT_PLAN.levelCode,
  planPresetId: DEFAULT_PLAN.id,
  dailyXpTarget: DEFAULT_PLAN.dailyXp,
  weeklyXpTarget: DEFAULT_PLAN.weeklyXp,
  tasks: { ...DEFAULT_PLAN.tasks },
  extraTasks: {},
  customGoals: [],
  updatedAt: 0,
};

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

const VALID_EXTRA_KEYS = new Set<ExtraGoalKey>(EXTRA_GOAL_SECTIONS.map((s) => s.key));

function normalizeCustomGoals(raw: unknown): CustomGoalItem[] {
  if (!Array.isArray(raw)) return [];
  const out: CustomGoalItem[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Partial<CustomGoalItem>;
    const id = typeof obj.id === "string" && obj.id.trim() ? obj.id.trim().slice(0, 64) : "";
    const title = typeof obj.title === "string" ? obj.title.trim().slice(0, 80) : "";
    if (!id || !title || seen.has(id)) continue;
    seen.add(id);
    const unit =
      typeof obj.unit === "string" && obj.unit.trim() ? obj.unit.trim().slice(0, 20) : "مرة";
    const href =
      typeof obj.href === "string" && obj.href.startsWith("/") ? obj.href.trim().slice(0, 80) : undefined;
    out.push({
      id,
      title,
      target: clampInt(obj.target, 1, 200, 1),
      unit,
      ...(href ? { href } : {}),
      createdAt: Number.isFinite(Number(obj.createdAt))
        ? Math.max(0, Math.floor(Number(obj.createdAt)))
        : Date.now(),
    });
    if (out.length >= 25) break;
  }
  return out;
}

function normalizeExtraTasks(raw: unknown): Partial<Record<ExtraGoalKey, number>> {
  if (!raw || typeof raw !== "object") return {};
  const out: Partial<Record<ExtraGoalKey, number>> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_EXTRA_KEYS.has(k as ExtraGoalKey)) continue;
    const n = clampInt(v, 0, 20, 0);
    if (n > 0) {
      out[k as ExtraGoalKey] = n;
    }
  }
  return out;
}

function normalizeConfig(raw: unknown): GoalsConfig {
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_GOALS_CONFIG,
      tasks: { ...DEFAULT_GOALS_CONFIG.tasks },
      extraTasks: {},
      customGoals: [],
    };
  }
  const obj = raw as Partial<GoalsConfig>;
  const levelCode: CefrCode =
    typeof obj.levelCode === "string" && CEFR_ORDER.includes(obj.levelCode as CefrCode)
      ? (obj.levelCode as CefrCode)
      : DEFAULT_GOALS_CONFIG.levelCode;
  const period: GoalPeriod = obj.period === "weekly" ? "weekly" : "daily";
  const rawTasks = (obj.tasks ?? {}) as Partial<GoalsTaskTargets>;
  const tasks: GoalsTaskTargets = {
    stages: clampInt(rawTasks.stages, TASK_LIMITS.stages.min, TASK_LIMITS.stages.max, DEFAULT_GOALS_CONFIG.tasks.stages),
    stories: clampInt(rawTasks.stories, TASK_LIMITS.stories.min, TASK_LIMITS.stories.max, DEFAULT_GOALS_CONFIG.tasks.stories),
    podcasts: clampInt(rawTasks.podcasts, TASK_LIMITS.podcasts.min, TASK_LIMITS.podcasts.max, DEFAULT_GOALS_CONFIG.tasks.podcasts),
    words: clampInt(rawTasks.words, TASK_LIMITS.words.min, TASK_LIMITS.words.max, DEFAULT_GOALS_CONFIG.tasks.words),
    sentences: clampInt(rawTasks.sentences, TASK_LIMITS.sentences.min, TASK_LIMITS.sentences.max, DEFAULT_GOALS_CONFIG.tasks.sentences),
  };

  return {
    period,
    levelCode,
    planPresetId: typeof obj.planPresetId === "string" && obj.planPresetId.trim() ? obj.planPresetId : "custom",
    dailyXpTarget: clampInt(obj.dailyXpTarget, 20, 1000, DEFAULT_GOALS_CONFIG.dailyXpTarget),
    weeklyXpTarget: clampInt(obj.weeklyXpTarget, 100, 7000, DEFAULT_GOALS_CONFIG.weeklyXpTarget),
    tasks,
    extraTasks: normalizeExtraTasks(obj.extraTasks),
    customGoals: normalizeCustomGoals(obj.customGoals),
    updatedAt: Number.isFinite(Number(obj.updatedAt)) ? Math.max(0, Math.floor(Number(obj.updatedAt))) : 0,
  };
}

export function readGoalsConfig(): GoalsConfig {
  if (typeof window === "undefined") {
    return {
      ...DEFAULT_GOALS_CONFIG,
      tasks: { ...DEFAULT_GOALS_CONFIG.tasks },
      extraTasks: {},
      customGoals: [],
    };
  }
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_GOALS_CONFIG,
        tasks: { ...DEFAULT_GOALS_CONFIG.tasks },
        extraTasks: {},
        customGoals: [],
      };
    }
    return normalizeConfig(JSON.parse(raw));
  } catch {
    return {
      ...DEFAULT_GOALS_CONFIG,
      tasks: { ...DEFAULT_GOALS_CONFIG.tasks },
      extraTasks: {},
      customGoals: [],
    };
  }
}

export function writeGoalsConfig(next: GoalsConfig, emit = true): GoalsConfig {
  const normalized = normalizeConfig({ ...next, updatedAt: Date.now() });
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore quota errors
  }
  if (emit && typeof window !== "undefined") {
    window.dispatchEvent(new Event(GOALS_CHANGE_EVENT));
  }
  return normalized;
}

export function applyStudyPlanPreset(planId: string): GoalsConfig {
  const plan = CURATED_STUDY_PLANS.find((p) => p.id === planId) ?? DEFAULT_PLAN;
  const curr = readGoalsConfig();
  return writeGoalsConfig({
    ...curr,
    levelCode: plan.levelCode,
    planPresetId: plan.id,
    dailyXpTarget: plan.dailyXp,
    weeklyXpTarget: plan.weeklyXp,
    tasks: { ...plan.tasks },
  });
}

function makeRecordKey(dateKey: string, lang: string): string {
  return `${dateKey}::${lang || "en"}`;
}

function emptyDailyRecord(dateKey = getTodayDateKey(), lang = "en"): GoalsDailyRecord {
  return {
    dateKey,
    lang: lang || "en",
    xp: 0,
    stages: 0,
    stories: 0,
    podcasts: 0,
    words: 0,
    sentences: 0,
    reviews: 0,
    extraCounts: {},
    customCounts: {},
    completedKeys: [],
    updatedAt: 0,
  };
}

function normalizeCountDict(raw: unknown, maxVal = 500): Record<string, number> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!k) continue;
    const n = clampInt(v, 0, maxVal, 0);
    if (n > 0) out[k] = n;
  }
  return out;
}

function normalizeDailyRecord(
  raw: unknown,
  fallbackDate = getTodayDateKey(),
  fallbackLang = "en",
): GoalsDailyRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<GoalsDailyRecord>;
  const dateKey =
    typeof obj.dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.dateKey)
      ? obj.dateKey
      : fallbackDate;
  const lang = typeof obj.lang === "string" && obj.lang.trim() ? obj.lang.trim() : fallbackLang;
  return {
    dateKey,
    lang,
    xp: clampInt(obj.xp, 0, 50000, 0),
    stages: clampInt(obj.stages, 0, 500, 0),
    stories: clampInt(obj.stories, 0, 500, 0),
    podcasts: clampInt(obj.podcasts, 0, 500, 0),
    words: clampInt(obj.words, 0, 5000, 0),
    sentences: clampInt(obj.sentences, 0, 5000, 0),
    reviews: clampInt(obj.reviews, 0, 5000, 0),
    extraCounts: normalizeCountDict(obj.extraCounts, 500),
    customCounts: normalizeCountDict(obj.customCounts, 1000),
    completedKeys: Array.isArray(obj.completedKeys)
      ? obj.completedKeys.filter((k): k is string => typeof k === "string").slice(-150)
      : [],
    updatedAt: Number.isFinite(Number(obj.updatedAt)) ? Math.max(0, Math.floor(Number(obj.updatedAt))) : 0,
  };
}

function pruneProgressMap(map: Record<string, GoalsDailyRecord>): Record<string, GoalsDailyRecord> {
  const entries = Object.entries(map)
    .filter(([, rec]) => Boolean(rec))
    .sort((a, b) => {
      if (a[1].dateKey !== b[1].dateKey) return b[1].dateKey.localeCompare(a[1].dateKey);
      return b[1].updatedAt - a[1].updatedAt;
    })
    .slice(0, 60);
  const out: Record<string, GoalsDailyRecord> = {};
  for (const [k, v] of entries) {
    out[k] = v;
  }
  return out;
}

export function readAllGoalsProgress(): Record<string, GoalsDailyRecord> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, GoalsDailyRecord> = {};
    for (const [k, val] of Object.entries(parsed)) {
      const [dPart, lPart] = k.split("::");
      const norm = normalizeDailyRecord(val, dPart || getTodayDateKey(), lPart || "en");
      if (norm) {
        out[makeRecordKey(norm.dateKey, norm.lang)] = norm;
      }
    }
    return pruneProgressMap(out);
  } catch {
    return {};
  }
}

function writeAllGoalsProgress(map: Record<string, GoalsDailyRecord>, emit = true) {
  const pruned = pruneProgressMap(map);
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(pruned));
  } catch {
    // ignore quota errors
  }
  if (emit && typeof window !== "undefined") {
    window.dispatchEvent(new Event(GOALS_CHANGE_EVENT));
  }
}

export function recordGoalActivity(
  lang = "en",
  delta: Partial<Record<GoalTaskKey | "xp" | "reviews", number>>,
  dedupeKey?: string,
) {
  if (typeof window === "undefined") return;
  const cleanLang = lang || "en";
  const today = getTodayDateKey();
  const key = makeRecordKey(today, cleanLang);
  const all = readAllGoalsProgress();
  const curr = all[key] ?? emptyDailyRecord(today, cleanLang);

  if (dedupeKey && curr.completedKeys.includes(dedupeKey)) {
    return;
  }

  const nextKeys = dedupeKey
    ? [...curr.completedKeys, dedupeKey].slice(-150)
    : curr.completedKeys;

  const addedXp = Math.floor(Number(delta.xp) || 0);
  const addedStories = Math.floor(Number(delta.stories) || 0);
  const addedPodcasts = Math.floor(Number(delta.podcasts) || 0);
  const addedWords = Math.floor(Number(delta.words) || 0);
  const addedSentences = Math.floor(Number(delta.sentences) || 0);
  const addedReviews = Math.floor(Number(delta.reviews) || 0);

  all[key] = {
    ...curr,
    xp: Math.max(0, curr.xp + addedXp),
    stages: Math.max(0, curr.stages + Math.floor(Number(delta.stages) || 0)),
    stories: Math.max(0, curr.stories + addedStories),
    podcasts: Math.max(0, curr.podcasts + addedPodcasts),
    words: Math.max(0, curr.words + addedWords),
    sentences: Math.max(0, curr.sentences + addedSentences),
    reviews: Math.max(0, (curr.reviews ?? 0) + addedReviews),
    completedKeys: nextKeys,
    updatedAt: Date.now(),
  };

  writeAllGoalsProgress(all, true);

  // Sync smart calibrated XP into Account Level System (skip path-node / path-story to avoid double counting path.ts XP)
  const isPathTracked =
    Boolean(dedupeKey) &&
    (dedupeKey!.startsWith("path-node:") || dedupeKey!.startsWith("path-story:"));
  if (!isPathTracked) {
    const calibratedXp =
      Math.max(0, addedStories) * 75 +
      Math.max(0, addedPodcasts) * 65 +
      Math.max(0, addedWords) * 15 +
      Math.max(0, addedSentences) * 15 +
      Math.max(0, addedReviews) * 8;
    const finalBonus = calibratedXp > 0 ? calibratedXp : Math.max(0, addedXp);
    if (finalBonus > 0) {
      addAccountBonusXp(finalBonus);
    }
  }

  // Once-per-day +150 XP bonus when reaching the user's daily XP goal
  const cfg = readGoalsConfig();
  if (all[key].xp >= Math.max(20, cfg.dailyXpTarget)) {
    awardDailyGoalBonusOnce(today);
  }
}

export function adjustGoalTaskProgress(lang = "en", task: GoalTaskKey, delta: number) {
  if (typeof window === "undefined") return;
  const cleanLang = lang || "en";
  const today = getTodayDateKey();
  const key = makeRecordKey(today, cleanLang);
  const all = readAllGoalsProgress();
  const curr = all[key] ?? emptyDailyRecord(today, cleanLang);

  const prevVal = curr[task];
  const nextVal = Math.max(0, prevVal + Math.floor(delta));
  const actualDiff = nextVal - prevVal;
  if (actualDiff === 0) return;

  const xpPerUnit = task === "stages" ? 20 : task === "stories" ? 25 : task === "podcasts" ? 30 : 5;
  all[key] = {
    ...curr,
    [task]: nextVal,
    xp: Math.max(0, curr.xp + actualDiff * xpPerUnit),
    updatedAt: Date.now(),
  };
  writeAllGoalsProgress(all, true);
}

export function adjustExtraGoalProgress(lang = "en", extraKey: ExtraGoalKey, delta: number) {
  if (typeof window === "undefined") return;
  const cleanLang = lang || "en";
  const today = getTodayDateKey();
  const key = makeRecordKey(today, cleanLang);
  const all = readAllGoalsProgress();
  const curr = all[key] ?? emptyDailyRecord(today, cleanLang);

  const prevVal = curr.extraCounts[extraKey] ?? 0;
  const nextVal = Math.max(0, prevVal + Math.floor(delta));
  const actualDiff = nextVal - prevVal;
  if (actualDiff === 0) return;

  const meta = EXTRA_GOAL_SECTIONS.find((s) => s.key === extraKey);
  const xpPerUnit = meta?.xpPerUnit ?? 15;
  const nextExtraCounts = { ...curr.extraCounts };
  if (nextVal === 0) {
    delete nextExtraCounts[extraKey];
  } else {
    nextExtraCounts[extraKey] = nextVal;
  }

  all[key] = {
    ...curr,
    extraCounts: nextExtraCounts,
    xp: Math.max(0, curr.xp + actualDiff * xpPerUnit),
    updatedAt: Date.now(),
  };
  writeAllGoalsProgress(all, true);

  if (actualDiff > 0) {
    const smartUnitXp =
      extraKey === "oxford" || extraKey === "specialties" || extraKey === "school"
        ? 90
        : extraKey === "cartoons" || extraKey === "listening" || extraKey === "aiCoach"
          ? 65
          : 45;
    addAccountBonusXp(actualDiff * smartUnitXp);
  }
}

export function adjustCustomGoalProgress(lang = "en", customId: string, delta: number) {
  if (typeof window === "undefined") return;
  const cleanLang = lang || "en";
  const today = getTodayDateKey();
  const key = makeRecordKey(today, cleanLang);
  const all = readAllGoalsProgress();
  const curr = all[key] ?? emptyDailyRecord(today, cleanLang);

  const prevVal = curr.customCounts[customId] ?? 0;
  const nextVal = Math.max(0, prevVal + Math.floor(delta));
  const actualDiff = nextVal - prevVal;
  if (actualDiff === 0) return;

  const nextCustomCounts = { ...curr.customCounts };
  if (nextVal === 0) {
    delete nextCustomCounts[customId];
  } else {
    nextCustomCounts[customId] = nextVal;
  }

  all[key] = {
    ...curr,
    customCounts: nextCustomCounts,
    xp: Math.max(0, curr.xp + actualDiff * 10),
    updatedAt: Date.now(),
  };
  writeAllGoalsProgress(all, true);
}

export function addCustomGoalItem(input: {
  title: string;
  target?: number;
  unit?: string;
  href?: string;
}): GoalsConfig {
  const curr = readGoalsConfig();
  const title = input.title.trim().slice(0, 80);
  if (!title) return curr;
  const id = `cg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const nextItem: CustomGoalItem = {
    id,
    title,
    target: clampInt(input.target ?? 1, 1, 200, 1),
    unit: input.unit?.trim().slice(0, 20) || "مرة",
    ...(input.href && input.href.startsWith("/") ? { href: input.href } : {}),
    createdAt: Date.now(),
  };
  return writeGoalsConfig({
    ...curr,
    customGoals: [...curr.customGoals, nextItem],
  });
}

export function removeCustomGoalItem(customId: string): GoalsConfig {
  const curr = readGoalsConfig();
  return writeGoalsConfig({
    ...curr,
    customGoals: curr.customGoals.filter((g) => g.id !== customId),
  });
}

export function updateCustomGoalTarget(customId: string, target: number): GoalsConfig {
  const curr = readGoalsConfig();
  const clamped = clampInt(target, 1, 200, 1);
  return writeGoalsConfig({
    ...curr,
    customGoals: curr.customGoals.map((g) => (g.id === customId ? { ...g, target: clamped } : g)),
  });
}

function mergeCountDicts(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    out[k] = Math.max(out[k] ?? 0, v);
  }
  return out;
}

export function mergeGoalsProgress(
  remoteMap: Record<string, unknown> | undefined | null,
  emit = false,
): Record<string, GoalsDailyRecord> {
  const local = readAllGoalsProgress();
  if (!remoteMap || typeof remoteMap !== "object") return local;
  const merged: Record<string, GoalsDailyRecord> = { ...local };
  for (const [k, rawVal] of Object.entries(remoteMap)) {
    const [dPart, lPart] = k.split("::");
    const rem = normalizeDailyRecord(rawVal, dPart || getTodayDateKey(), lPart || "en");
    if (!rem) continue;
    const key = makeRecordKey(rem.dateKey, rem.lang);
    const loc = merged[key];
    if (!loc) {
      merged[key] = rem;
    } else {
      merged[key] = {
        dateKey: rem.dateKey,
        lang: rem.lang,
        xp: Math.max(loc.xp, rem.xp),
        stages: Math.max(loc.stages, rem.stages),
        stories: Math.max(loc.stories, rem.stories),
        podcasts: Math.max(loc.podcasts, rem.podcasts),
        words: Math.max(loc.words, rem.words),
        sentences: Math.max(loc.sentences, rem.sentences),
        reviews: Math.max(loc.reviews ?? 0, rem.reviews ?? 0),
        extraCounts: mergeCountDicts(loc.extraCounts, rem.extraCounts),
        customCounts: mergeCountDicts(loc.customCounts, rem.customCounts),
        completedKeys: Array.from(new Set([...loc.completedKeys, ...rem.completedKeys])).slice(-150),
        updatedAt: Math.max(loc.updatedAt, rem.updatedAt),
      };
    }
  }
  const pruned = pruneProgressMap(merged);
  writeAllGoalsProgress(pruned, emit);
  return pruned;
}

export function getLastNDaysKeys(count = 7): string[] {
  const out: string[] = [];
  const base = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    out.push(`${y}-${m}-${day}`);
  }
  return out;
}

const WEEKDAY_SHORT_AR = ["ح", "ن", "ث", "ر", "خ", "ج", "س"];

export function getGoalTaskRoute(taskKey: GoalTaskKey, levelCode: CefrCode): string {
  const lvlIdx = CEFR_TO_INDEX[levelCode] ?? 0;
  switch (taskKey) {
    case "stages":
      return `/learn?level=${lvlIdx}`;
    case "stories":
      return `/stories?level=${lvlIdx}`;
    case "podcasts":
      return `/podcasts?level=${lvlIdx}`;
    case "words":
      return `/words?level=${lvlIdx}`;
    case "sentences":
      return `/words?tab=sentences&level=${lvlIdx}`;
  }
}

export interface GoalTaskStatus {
  key: GoalTaskKey;
  labelAr: string;
  current: number;
  target: number;
  dailyTarget: number;
  done: boolean;
  pct: number;
  href: string;
  unitLabel: string;
}

export interface ExtraGoalStatus {
  key: ExtraGoalKey;
  labelAr: string;
  compactLabelAr: string;
  current: number;
  target: number;
  dailyTarget: number;
  done: boolean;
  pct: number;
  href: string;
  unitLabel: string;
}

export interface CustomGoalStatus {
  id: string;
  title: string;
  current: number;
  target: number;
  dailyTarget: number;
  done: boolean;
  pct: number;
  href?: string;
  unit: string;
}

export interface WeeklyDayStatus {
  dateKey: string;
  dayShortAr: string;
  xp: number;
  pct: number;
  isToday: boolean;
}

export function useGoals(lang = "en") {
  const [config, setConfig] = useState<GoalsConfig>(() => readGoalsConfig());
  const [progressMap, setProgressMap] = useState<Record<string, GoalsDailyRecord>>(() =>
    readAllGoalsProgress(),
  );
  const [devMissionsCfg, setDevMissionsCfg] = useState(() =>
    readCachedDailyMissionsConfig(),
  );

  useEffect(() => {
    void syncDailyMissionsConfigFromCloud(false);
    const sync = () => {
      setConfig(readGoalsConfig());
      setProgressMap(readAllGoalsProgress());
    };
    const syncDev = () => {
      setDevMissionsCfg(readCachedDailyMissionsConfig());
    };
    sync();
    window.addEventListener(GOALS_CHANGE_EVENT, sync);
    window.addEventListener(DAILY_MISSIONS_CONFIG_EVENT, syncDev);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(GOALS_CHANGE_EVENT, sync);
      window.removeEventListener(DAILY_MISSIONS_CONFIG_EVENT, syncDev);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const updateConfig = useCallback((patch: Partial<GoalsConfig>) => {
    const curr = readGoalsConfig();
    const next = writeGoalsConfig({
      ...curr,
      ...patch,
      tasks: patch.tasks ? { ...curr.tasks, ...patch.tasks } : curr.tasks,
      extraTasks: patch.extraTasks ? { ...curr.extraTasks, ...patch.extraTasks } : curr.extraTasks,
      customGoals: patch.customGoals ?? curr.customGoals,
    });
    setConfig(next);
    return next;
  }, []);

  const updateTaskTarget = useCallback((taskKey: GoalTaskKey, value: number) => {
    const curr = readGoalsConfig();
    const limits = TASK_LIMITS[taskKey];
    const clamped = clampInt(value, limits.min, limits.max, curr.tasks[taskKey]);
    const next = writeGoalsConfig({
      ...curr,
      planPresetId: "custom",
      tasks: {
        ...curr.tasks,
        [taskKey]: clamped,
      },
    });
    setConfig(next);
    return next;
  }, []);

  const updateExtraTaskTarget = useCallback((extraKey: ExtraGoalKey, value: number) => {
    const curr = readGoalsConfig();
    const meta = EXTRA_GOAL_SECTIONS.find((s) => s.key === extraKey);
    const maxVal = meta?.max ?? 10;
    const clamped = clampInt(value, 0, maxVal, 0);
    const nextExtra = { ...curr.extraTasks };
    if (clamped <= 0) {
      delete nextExtra[extraKey];
    } else {
      nextExtra[extraKey] = clamped;
    }
    const next = writeGoalsConfig({
      ...curr,
      extraTasks: nextExtra,
    });
    setConfig(next);
    return next;
  }, []);

  const addCustomGoal = useCallback(
    (input: { title: string; target?: number; unit?: string; href?: string }) => {
      const next = addCustomGoalItem(input);
      setConfig(next);
      return next;
    },
    [],
  );

  const removeCustomGoal = useCallback((customId: string) => {
    const next = removeCustomGoalItem(customId);
    setConfig(next);
    return next;
  }, []);

  const selectPlanPreset = useCallback((planId: string) => {
    const next = applyStudyPlanPreset(planId);
    setConfig(next);
    return next;
  }, []);

  const cleanLang = lang || "en";
  const todayKey = getTodayDateKey();
  const weekKeys = useMemo(() => getLastNDaysKeys(7), []);

  const todayRecord = progressMap[makeRecordKey(todayKey, cleanLang)] ?? emptyDailyRecord(todayKey, cleanLang);

  const todayDevSpec = useMemo(
    () => resolveTodayDailyMissions(devMissionsCfg, config.dailyXpTarget),
    [devMissionsCfg, config.dailyXpTarget],
  );
  const effectiveDailyXpTarget = todayDevSpec.requiredXpTarget;

  const weeklyTotals = useMemo(() => {
    let xp = 0;
    let stages = 0;
    let stories = 0;
    let podcasts = 0;
    let words = 0;
    let sentences = 0;
    let reviews = 0;
    const extraCounts: Record<string, number> = {};
    const customCounts: Record<string, number> = {};

    const days: WeeklyDayStatus[] = weekKeys.map((dk) => {
      const rec = progressMap[makeRecordKey(dk, cleanLang)] ?? emptyDailyRecord(dk, cleanLang);
      xp += rec.xp;
      stages += rec.stages;
      stories += rec.stories;
      podcasts += rec.podcasts;
      words += rec.words;
      sentences += rec.sentences;
      reviews += rec.reviews ?? 0;
      for (const [ek, ev] of Object.entries(rec.extraCounts)) {
        extraCounts[ek] = (extraCounts[ek] ?? 0) + ev;
      }
      for (const [ck, cv] of Object.entries(rec.customCounts)) {
        customCounts[ck] = (customCounts[ck] ?? 0) + cv;
      }
      const dObj = new Date(`${dk}T12:00:00`);
      const dayShortAr = WEEKDAY_SHORT_AR[dObj.getDay()] ?? "·";
      const pct = Math.min(100, Math.round((rec.xp / Math.max(1, effectiveDailyXpTarget)) * 100));
      return {
        dateKey: dk,
        dayShortAr,
        xp: rec.xp,
        pct,
        isToday: dk === todayKey,
      };
    });
    return { xp, stages, stories, podcasts, words, sentences, reviews, extraCounts, customCounts, days };
  }, [progressMap, weekKeys, cleanLang, effectiveDailyXpTarget, todayKey]);

  const isWeekly = config.period === "weekly";
  const multiplier = isWeekly ? 7 : 1;

  const activeXp = isWeekly ? weeklyTotals.xp : todayRecord.xp;
  const activeXpTarget = isWeekly
    ? devMissionsCfg.requiredXpOverride !== null
      ? devMissionsCfg.requiredXpOverride * 7
      : config.weeklyXpTarget
    : effectiveDailyXpTarget;
  const xpPct = Math.min(100, Math.round((activeXp / Math.max(1, activeXpTarget)) * 100));

  const activeCounts = isWeekly ? weeklyTotals : todayRecord;

  const taskItems: GoalTaskStatus[] = useMemo(() => {
    const keys: GoalTaskKey[] = ["stages", "stories", "podcasts", "words", "sentences"];
    return keys
      .map((k) => {
        const dailyTarget = config.tasks[k];
        const target = dailyTarget * multiplier;
        const current = activeCounts[k];
        const done = target > 0 && current >= target;
        const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
        const meta = TASK_LIMITS[k];
        return {
          key: k,
          labelAr: meta.labelAr,
          current,
          target,
          dailyTarget,
          done,
          pct,
          href: getGoalTaskRoute(k, config.levelCode),
          unitLabel: target === 1 ? meta.unitSingular : meta.unitPlural,
        };
      })
      .filter((t) => t.dailyTarget > 0);
  }, [config.tasks, config.levelCode, multiplier, activeCounts]);

  const extraItems: ExtraGoalStatus[] = useMemo(() => {
    return EXTRA_GOAL_SECTIONS.map((meta) => {
      const dailyTarget = config.extraTasks[meta.key] ?? 0;
      const target = dailyTarget * multiplier;
      const current = activeCounts.extraCounts[meta.key] ?? 0;
      const done = target > 0 && current >= target;
      const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
      return {
        key: meta.key,
        labelAr: meta.labelAr,
        compactLabelAr: meta.compactLabelAr,
        current,
        target,
        dailyTarget,
        done,
        pct,
        href: meta.route,
        unitLabel: target === 1 ? meta.unitSingular : meta.unitPlural,
      };
    }).filter((t) => t.dailyTarget > 0);
  }, [config.extraTasks, multiplier, activeCounts.extraCounts]);

  const customItems: CustomGoalStatus[] = useMemo(() => {
    return config.customGoals.map((cg) => {
      const target = cg.target * multiplier;
      const current = activeCounts.customCounts[cg.id] ?? 0;
      const done = target > 0 && current >= target;
      const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
      return {
        id: cg.id,
        title: cg.title,
        current,
        target,
        dailyTarget: cg.target,
        done,
        pct,
        href: cg.href,
        unit: cg.unit,
      };
    });
  }, [config.customGoals, multiplier, activeCounts.customCounts]);

  const allItemsCount = taskItems.length + extraItems.length + customItems.length;
  const completedTasksCount =
    taskItems.filter((t) => t.done).length +
    extraItems.filter((t) => t.done).length +
    customItems.filter((t) => t.done).length;
  const totalTasksCount = allItemsCount;

  const combinedRatiosSum =
    taskItems.reduce((sum, t) => sum + Math.min(1, t.current / Math.max(1, t.target)), 0) +
    extraItems.reduce((sum, t) => sum + Math.min(1, t.current / Math.max(1, t.target)), 0) +
    customItems.reduce((sum, t) => sum + Math.min(1, t.current / Math.max(1, t.target)), 0);

  const tasksAvgRatio = totalTasksCount > 0 ? combinedRatiosSum / totalTasksCount : 1;
  const xpRatio = Math.min(1, activeXp / Math.max(1, activeXpTarget));
  const overallPct = Math.round(
    (totalTasksCount > 0 ? xpRatio * 0.4 + tasksAvgRatio * 0.6 : xpRatio) * 100,
  );

  const activePlan = CURATED_STUDY_PLANS.find((p) => p.id === config.planPresetId) ?? null;

  return {
    config,
    activePlan,
    todayRecord,
    weeklyTotals,
    isWeekly,
    activeXp,
    activeXpTarget,
    xpPct,
    xpDone: activeXp >= activeXpTarget,
    taskItems,
    extraItems,
    customItems,
    completedTasksCount,
    totalTasksCount,
    overallPct,
    hasDevXpOverride: todayDevSpec.hasRequiredXpOverride,
    allDone: xpPct >= 100 && (totalTasksCount === 0 || completedTasksCount === totalTasksCount),
    updateConfig,
    updateTaskTarget,
    updateExtraTaskTarget,
    addCustomGoal,
    removeCustomGoal,
    selectPlanPreset,
  };
}
