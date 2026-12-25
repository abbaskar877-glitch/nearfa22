import { useCallback, useEffect, useState } from "react";
import { queryOptions } from "@tanstack/react-query";
import { markDailyRoutineStep } from "./dailyRoutine";
import { recordGoalActivity } from "./goals";
import { scopedStorageKey } from "./prefs";
import { recordStudyActivity } from "./studyActivity";

export interface OxfordCollocation {
  en: string;
  ar: string;
  pron?: string;
}

export interface OxfordWord {
  id: string;
  target: string;
  pos: string;
  posAr: string;
  ipa: string;
  pronAr: string;
  meaningAr: string;
  explanationAr: string;
  usageNoteAr: string;
  collocations: OxfordCollocation[];
  exampleEn: string;
  exampleAr: string;
  examplePron?: string;
  example2En?: string;
  example2Ar?: string;
  example2Pron?: string;
  domain: string;
}

export interface OxfordUnit {
  unitId: string;
  unitNumber: number;
  titleAr: string;
  subtitleAr: string;
  domain: string;
  words: OxfordWord[];
}

export interface OxfordLevelMeta {
  levelId: string;
  code: string;
  nameAr: string;
  tagAr: string;
  descriptionAr: string;
  color: string;
  image: string;
  wordCount: number;
  unitCount: number;
  firstUnitId?: string;
}

export interface OxfordLevelsResponse {
  totalWords: number;
  totalUnits: number;
  levels: OxfordLevelMeta[];
}

export interface OxfordUnitSummaryWord {
  id: string;
  target: string;
  meaningAr: string;
  posAr: string;
  pronAr?: string;
  ipa?: string;
  domain: string;
}

export interface OxfordUnitSummary {
  unitId: string;
  unitNumber: number;
  levelId: string;
  levelCode: string;
  titleAr: string;
  subtitleAr: string;
  domain: string;
  words: OxfordUnitSummaryWord[];
}

export interface OxfordLevelUnitsResponse {
  level: OxfordLevelMeta;
  page: number;
  pageSize: number;
  totalUnits: number;
  totalPages: number;
  units: OxfordUnitSummary[];
}

export interface OxfordDistractorWord {
  id: string;
  target: string;
  meaningAr: string;
  posAr: string;
}

export interface OxfordUnitDetailResponse {
  level: OxfordLevelMeta;
  unit: OxfordUnit;
  prevUnitId: string | null;
  nextUnitId: string | null;
  distractors: OxfordDistractorWord[];
}

export interface OxfordGroupReviewResponse {
  reviewId: string;
  groupIdx: number;
  startUnitNumber: number;
  endUnitNumber: number;
  level: OxfordLevelMeta;
  words: OxfordWord[];
  nextUnitId: string | null;
}

export interface OxfordCatalogWord {
  rank: number;
  id: string;
  target: string;
  pos?: string;
  posAr: string;
  ipa: string;
  pronAr: string;
  meaningAr: string;
  exampleEn: string;
  exampleAr: string;
  levelIdx: number;
  levelId: string;
  levelCode: string;
  unitId: string;
  unitNumber: number;
}

export interface OxfordWordsCatalogResponse {
  total: number;
  totalAll: number;
  page: number;
  pageSize: number;
  totalPages: number;
  items: OxfordCatalogWord[];
}

export const OXFORD_DOMAIN_LABELS_AR: Record<string, string> = {
  people: "الناس والعلاقات",
  home: "البيت والحياة",
  food: "الغذاء والصحة",
  nature: "الطبيعة والزمن",
  travel: "التنقل والتسوق",
  work: "العمل والمهارات",
  tech: "التقنية والأنظمة",
  science: "العلم والتحليل",
  mind: "الفكر والإدراك",
  society: "المجتمع والقانون",
  quality: "الصفات والدقة",
  action: "الأفعال والحركة",
};

const OXFORD_DOMAIN_LABELS_BY_UI: Record<string, Record<string, string>> = {
  en: {
    people: "People & Relationships",
    home: "Home & Living",
    food: "Food & Health",
    nature: "Nature & Time",
    travel: "Travel & Shopping",
    work: "Work & Skills",
    tech: "Tech & Systems",
    science: "Science & Analysis",
    mind: "Mind & Cognition",
    society: "Society & Law",
    quality: "Qualities & Precision",
    action: "Actions & Motion",
  },
  de: {
    people: "Menschen & Beziehungen",
    home: "Zuhause & Alltag",
    food: "Essen & Gesundheit",
    nature: "Natur & Zeit",
    travel: "Reisen & Einkaufen",
    work: "Arbeit & Fähigkeiten",
    tech: "Technik & Systeme",
    science: "Wissenschaft",
    mind: "Denken & Wahrnehmung",
    society: "Gesellschaft & Recht",
    quality: "Eigenschaften",
    action: "Handlungen & Bewegung",
  },
  ja: {
    people: "人と人間関係",
    home: "家と暮らし",
    food: "食事と健康",
    nature: "自然と時間",
    travel: "移動と買い物",
    work: "仕事とスキル",
    tech: "技術とシステム",
    science: "科学と分析",
    mind: "思考と認識",
    society: "社会と法律",
    quality: "性質と精度",
    action: "動作と行動",
  },
  ko: {
    people: "사람과 관계",
    home: "집과 생활",
    food: "음식과 건강",
    nature: "자연과 시간",
    travel: "이동과 쇼핑",
    work: "일과 기술",
    tech: "기술과 시스템",
    science: "과학과 분석",
    mind: "사고와 인식",
    society: "사회와 법률",
    quality: "성질과 정확성",
    action: "행동과 움직임",
  },
};

export function getLocalizedOxfordDomainLabel(domain: string, uiLang = "ar"): string {
  const clean = (uiLang || "ar").trim().toLowerCase();
  if (clean === "ar") return OXFORD_DOMAIN_LABELS_AR[domain] ?? domain;
  const base = clean.split("-")[0];
  return (
    OXFORD_DOMAIN_LABELS_BY_UI[base]?.[domain] ??
    OXFORD_DOMAIN_LABELS_BY_UI.en[domain] ??
    OXFORD_DOMAIN_LABELS_AR[domain] ??
    domain
  );
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const oxfordLevelsQuery = () =>
  queryOptions({
    queryKey: ["oxford-levels"],
    queryFn: () => fetchJson<OxfordLevelsResponse>("/api/oxford/levels"),
    staleTime: Infinity,
    gcTime: 3600000,
  });

export const oxfordLevelUnitsQuery = (
  levelId: string,
  page = 0,
  search = "",
  globalSearch = false,
  lang = "en",
  pageSize = 24,
) =>
  queryOptions({
    queryKey: ["oxford-level-units", levelId, page, search, globalSearch, lang, pageSize],
    queryFn: () => {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        search,
        global: globalSearch ? "1" : "0",
        lang,
      });
      return fetchJson<OxfordLevelUnitsResponse>(
        `/api/oxford/level/${encodeURIComponent(levelId)}?${qs.toString()}`,
      );
    },
    staleTime: 300000,
    gcTime: 1800000,
  });

export const oxfordUnitDetailQuery = (unitId: string, lang = "en", uiLang?: string) => {
  const resolvedUi = uiLang || getCurrentUiLangFallback();
  return queryOptions({
    queryKey: ["oxford-unit", unitId, lang, resolvedUi],
    queryFn: () =>
      fetchJson<OxfordUnitDetailResponse>(
        `/api/oxford/unit/${encodeURIComponent(unitId)}?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(resolvedUi)}`,
      ),
    staleTime: Infinity,
    gcTime: 3600000,
  });
};

export const oxfordGroupReviewQuery = (
  levelId: string,
  groupIdx: number,
  lang = "en",
  uiLang?: string,
) => {
  const resolvedUi = uiLang || getCurrentUiLangFallback();
  return queryOptions({
    queryKey: ["oxford-review", levelId, groupIdx, lang, resolvedUi],
    queryFn: () =>
      fetchJson<OxfordGroupReviewResponse>(
        `/api/oxford/review/${encodeURIComponent(levelId)}/${groupIdx}?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(resolvedUi)}`,
      ),
    staleTime: 300000,
    gcTime: 1800000,
  });
};

export const oxfordWordsCatalogQuery = (
  level = -1,
  search = "",
  page = 0,
  lang = "en",
  pageSize = 60,
  sort: "relevance" | "rank" | "shortest" = "relevance",
  mode: "smart" | "exact" = "smart",
  pos = "",
  uiLang = "ar",
) =>
  queryOptions({
    queryKey: ["oxford-words-catalog", level, search, page, lang, uiLang, pageSize, sort, mode, pos],
    queryFn: () => {
      const qs = new URLSearchParams({
        level: String(level),
        search,
        page: String(page),
        pageSize: String(pageSize),
        lang,
        uiLang,
        sort,
        mode,
        pos,
      });
      return fetchJson<OxfordWordsCatalogResponse>(`/api/oxford/words?${qs.toString()}`);
    },
    staleTime: 300000,
    gcTime: 1800000,
  });

export interface OxfordStoryUnitWord {
  key: string;
  target: string;
  gloss: string;
  pron: string;
  usedInStory: boolean;
}

export interface OxfordStorySummary {
  id: string;
  levelId: string;
  level: number;
  cefrCode: string;
  groupIdx: number;
  totalGroups: number;
  unitNumber: number;
  unitStart: number;
  unitEnd: number;
  title: string;
  arabicTitle: string;
  wordCount: number;
  targetWordCount: number;
  parts: number;
  coverPreset: string;
  spotlightWords: Array<{ target: string; gloss: string }>;
  synopsis: string;
  isAiGenerated: boolean;
}

export interface OxfordStoryFull {
  id: string;
  levelId: string;
  level: number;
  cefrCode: string;
  groupIdx: number;
  totalGroups: number;
  nextGroupIdx: number | null;
  unitNumber: number;
  unitStart: number;
  unitEnd: number;
  targetWordCount: number;
  synopsis: string;
  coverPreset: string;
  source: "gemini" | "curated";
  version: {
    title: string;
    lines: string[];
    pron: string[];
    wordCount: number;
    author: string;
  };
  arabic: {
    title: string;
    lines: string[];
  };
  unitWords: OxfordStoryUnitWord[];
  usedWordsCount: number;
}

export const oxfordStoriesQuery = (
  lang = "en",
  level = -1,
  search = "",
  uiLang?: string,
) => {
  const resolvedUi = uiLang || getCurrentUiLangFallback();
  return queryOptions({
    queryKey: ["oxford-stories", lang, resolvedUi, level, search],
    queryFn: () => {
      const qs = new URLSearchParams({
        lang,
        uiLang: resolvedUi,
        level: String(level),
        search,
      });
      return fetchJson<OxfordStorySummary[]>(`/api/oxford/stories?${qs.toString()}`);
    },
    staleTime: 300_000,
    gcTime: 3_600_000,
  });
};

export const oxfordStoryQuery = (
  levelId: string,
  groupIdx: number,
  lang = "en",
  uiLang?: string,
) => {
  const resolvedUi = uiLang || getCurrentUiLangFallback();
  return queryOptions({
    queryKey: ["oxford-story", levelId, groupIdx, lang, resolvedUi],
    queryFn: () =>
      fetchJson<OxfordStoryFull>(
        `/api/oxford/stories/${encodeURIComponent(levelId)}/${groupIdx}?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(resolvedUi)}`,
      ),
    staleTime: Infinity,
    gcTime: 3_600_000,
  });
};

function getCurrentUiLangFallback(): string {
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem("lugha-prefs") : null;
    if (raw) {
      const parsed = JSON.parse(raw) as { uiLang?: string };
      if (typeof parsed?.uiLang === "string" && parsed.uiLang.trim()) {
        return parsed.uiLang.trim().toLowerCase();
      }
    }
  } catch {
    // ignore
  }
  return "ar";
}

export interface OxfordUnitCompletion {
  unitId: string;
  levelId: string;
  score: number;
  total: number;
  accuracy: number;
  stars: number;
  completedAt: number;
}

export interface OxfordReviewCompletion {
  reviewId: string;
  levelId: string;
  accuracy: number;
  stars: number;
  completedAt: number;
}

export interface OxfordStoryCompletion {
  storyId: string;
  levelId: string;
  groupIdx: number;
  completedAt: number;
}

export interface OxfordProgressState {
  completedUnits: Record<string, OxfordUnitCompletion>;
  completedReviews: Record<string, OxfordReviewCompletion>;
  completedStories?: Record<string, OxfordStoryCompletion>;
  xp: number;
  lastUnitId: string | null;
}

const OXFORD_PROGRESS_KEY = "lugha-oxford-progress-v1";
const OXFORD_EVENT = "lugha-oxford-change";

const EMPTY_OXFORD_PROGRESS: OxfordProgressState = {
  completedUnits: {},
  completedReviews: {},
  completedStories: {},
  xp: 0,
  lastUnitId: null,
};

export function oxfordStoryKey(levelId: string, groupIdx: number): string {
  return `${levelId}-g${groupIdx}`;
}

export function isOxfordStoryDone(
  levelId: string,
  groupIdx: number,
  progress: OxfordProgressState,
): boolean {
  return Boolean(progress.completedStories?.[oxfordStoryKey(levelId, groupIdx)]);
}

export function readOxfordProgress(lang = "en"): OxfordProgressState {
  try {
    const key = scopedStorageKey(OXFORD_PROGRESS_KEY, lang);
    const raw = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!raw || typeof raw !== "object") return EMPTY_OXFORD_PROGRESS;
    return {
      completedUnits:
        raw.completedUnits && typeof raw.completedUnits === "object"
          ? raw.completedUnits
          : {},
      completedReviews:
        raw.completedReviews && typeof raw.completedReviews === "object"
          ? raw.completedReviews
          : {},
      completedStories:
        raw.completedStories && typeof raw.completedStories === "object"
          ? raw.completedStories
          : {},
      xp: Number(raw.xp) || 0,
      lastUnitId: typeof raw.lastUnitId === "string" ? raw.lastUnitId : null,
    };
  } catch {
    return EMPTY_OXFORD_PROGRESS;
  }
}

export function useOxfordProgress(lang = "en") {
  const [state, setState] = useState<OxfordProgressState>(() => readOxfordProgress(lang));

  useEffect(() => {
    setState(readOxfordProgress(lang));
    const sync = () => setState(readOxfordProgress(lang));
    window.addEventListener(OXFORD_EVENT, sync);
    window.addEventListener("lugha-sync", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(OXFORD_EVENT, sync);
      window.removeEventListener("lugha-sync", sync);
      window.removeEventListener("storage", sync);
    };
  }, [lang]);

  const recordUnitCompletion = useCallback(
    (entry: Omit<OxfordUnitCompletion, "completedAt">, xpEarned: number) => {
      const current = readOxfordProgress(lang);
      const prev = current.completedUnits[entry.unitId];
      const bestStars = Math.max(prev?.stars ?? 0, entry.stars);
      const bestAccuracy = Math.max(prev?.accuracy ?? 0, entry.accuracy);

      const next: OxfordProgressState = {
        ...current,
        completedUnits: {
          ...current.completedUnits,
          [entry.unitId]: {
            ...entry,
            stars: bestStars,
            accuracy: bestAccuracy,
            completedAt: Date.now(),
          },
        },
        completedReviews: current.completedReviews,
        xp: current.xp + xpEarned,
        lastUnitId: entry.unitId,
      };

      try {
        localStorage.setItem(scopedStorageKey(OXFORD_PROGRESS_KEY, lang), JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      setState(next);
      recordStudyActivity(lang);
      recordGoalActivity(lang, { xp: xpEarned, stages: 1 }, `ox-unit:${entry.unitId}`);
      markDailyRoutineStep("lesson", lang);
      window.dispatchEvent(new Event(OXFORD_EVENT));
      window.dispatchEvent(new Event("lugha-sync"));
    },
    [lang],
  );

  const recordReviewCompletion = useCallback(
    (entry: Omit<OxfordReviewCompletion, "completedAt">, xpEarned: number) => {
      const current = readOxfordProgress(lang);
      const prev = current.completedReviews[entry.reviewId];
      const bestStars = Math.max(prev?.stars ?? 0, entry.stars);
      const bestAccuracy = Math.max(prev?.accuracy ?? 0, entry.accuracy);

      const next: OxfordProgressState = {
        ...current,
        completedReviews: {
          ...current.completedReviews,
          [entry.reviewId]: {
            ...entry,
            stars: bestStars,
            accuracy: bestAccuracy,
            completedAt: Date.now(),
          },
        },
        xp: current.xp + xpEarned,
      };

      try {
        localStorage.setItem(scopedStorageKey(OXFORD_PROGRESS_KEY, lang), JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      setState(next);
      recordStudyActivity(lang);
      recordGoalActivity(lang, { xp: xpEarned, stages: 1 }, `ox-review:${entry.reviewId}`);
      markDailyRoutineStep("lesson", lang);
      window.dispatchEvent(new Event(OXFORD_EVENT));
      window.dispatchEvent(new Event("lugha-sync"));
    },
    [lang],
  );

  const recordStoryCompletion = useCallback(
    (levelId: string, groupIdx: number, xpEarned = 30) => {
      const current = readOxfordProgress(lang);
      const storyId = oxfordStoryKey(levelId, groupIdx);
      const alreadyDone = Boolean(current.completedStories?.[storyId]);
      const reward = alreadyDone ? Math.min(10, xpEarned) : xpEarned;

      const next: OxfordProgressState = {
        ...current,
        completedStories: {
          ...(current.completedStories ?? {}),
          [storyId]: {
            storyId,
            levelId,
            groupIdx,
            completedAt: Date.now(),
          },
        },
        xp: current.xp + reward,
      };

      try {
        localStorage.setItem(scopedStorageKey(OXFORD_PROGRESS_KEY, lang), JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      setState(next);
      recordStudyActivity(lang);
      recordGoalActivity(lang, { xp: reward, stories: 1 }, `ox-story:${storyId}`);
      markDailyRoutineStep("lesson", lang);
      window.dispatchEvent(new Event(OXFORD_EVENT));
      window.dispatchEvent(new Event("lugha-sync"));
    },
    [lang],
  );

  const completedUnitCount = Object.keys(state.completedUnits).length;
  const masteredWordsCount = completedUnitCount * 5;
  const totalStars = Object.values(state.completedUnits).reduce(
    (sum, u) => sum + (u.stars ?? 0),
    0,
  );

  const getLevelCompletedUnits = useCallback(
    (levelId: string) =>
      Object.values(state.completedUnits).filter((u) => u.levelId === levelId).length,
    [state.completedUnits],
  );

  return {
    progress: state,
    completedUnitCount,
    masteredWordsCount,
    totalStars,
    getLevelCompletedUnits,
    recordUnitCompletion,
    recordReviewCompletion,
    recordStoryCompletion,
  };
}
