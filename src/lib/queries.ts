import { queryOptions } from "@tanstack/react-query";
import type {
  RealCartoonEpisodeFull,
  RealCartoonsListResponse,
} from "./cartoons";
import type { PodcastEpisodeFull, PodcastsListResponse } from "./podcasts";
import type { StagePayload } from "./questions";
import { getCurrentUiLang } from "./prefs";
import type { SpecialtyLabPayload } from "./specialtyLabsData";

export interface StorySummary {
  id: string;
  level: number;
  title: string;
  arabicTitle: string;
  wordCount: number;
  parts: number;
}

export interface StoryFull {
  id: string;
  level: number;
  version: {
    title: string;
    lines: string[];
    pron: string[];
    wordCount: number;
    author?: string;
    illustrator?: string;
    translator?: string;
    source?: string;
  };
  arabic: {
    title: string;
    lines: string[];
    translator?: string;
    source?: string;
  };
}

export interface SentenceItem {
  id: number;
  text: string;
  meaning: string;
  pron: string;
  level: number;
}

export interface SentencesResponse {
  items: SentenceItem[];
  total: number;
  count: number;
  levels: number[];
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const storiesQuery = (
  lang: string,
  level = -1,
  search = "",
  uiLang = getCurrentUiLang(),
) =>
  queryOptions({
    queryKey: ["stories", lang, uiLang, level, search],
    queryFn: () => {
      const qs = new URLSearchParams({
        lang,
        uiLang,
        level: String(level),
        search,
      });
      return fetchJson<StorySummary[]>(`/api/stories?${qs.toString()}`);
    },
    staleTime: 600_000,
  });

export const storyQuery = (lang: string, id: string, uiLang = getCurrentUiLang()) =>
  queryOptions({
    queryKey: ["story", lang, uiLang, id],
    queryFn: () =>
      fetchJson<StoryFull>(
        `/api/story/${encodeURIComponent(id)}?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(uiLang)}`,
      ),
    staleTime: Infinity,
  });

export interface PathStoryUnitWord {
  key: string;
  target: string;
  gloss: string;
  pron: string;
  usedInStory: boolean;
}

export interface PathStorySummary {
  id: string;
  unitId: number;
  level: number;
  cefrCode: string;
  unitNumber: number;
  stageStart: number;
  stageEnd: number;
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

export interface PathStoryFull {
  id: string;
  unitId: number;
  level: number;
  cefrCode: string;
  unitNumber: number;
  stageStart: number;
  stageEnd: number;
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
  unitWords: PathStoryUnitWord[];
  usedWordsCount: number;
}

export const pathStoriesQuery = (
  lang: string,
  level = -1,
  search = "",
  uiLang = getCurrentUiLang(),
) =>
  queryOptions({
    queryKey: ["path-stories", lang, uiLang, level, search],
    queryFn: () => {
      const qs = new URLSearchParams({
        lang,
        uiLang,
        level: String(level),
        search,
      });
      return fetchJson<PathStorySummary[]>(`/api/path-stories?${qs.toString()}`);
    },
    staleTime: 300_000,
    gcTime: 3600_000,
  });

export const pathStoryQuery = (lang: string, unitId: number, uiLang = getCurrentUiLang()) =>
  queryOptions({
    queryKey: ["path-story", lang, uiLang, unitId],
    queryFn: () =>
      fetchJson<PathStoryFull>(
        `/api/path-stories/${unitId}?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(uiLang)}`,
      ),
    staleTime: Infinity,
    gcTime: 3600_000,
  });

export interface WordLookupResponse {
  word: string;
  meaning: string;
  pron: string;
}

export const wordLookupQuery = (
  lang: string,
  word: string,
  context = "",
  uiLang: string = getCurrentUiLang(),
) =>
  queryOptions({
    queryKey: ["word-lookup", lang, uiLang, word.toLowerCase()],
    queryFn: () => {
      const qs = new URLSearchParams({ lang, word, uiLang });
      if (context) qs.set("context", context.slice(0, 220));
      return fetchJson<WordLookupResponse>(`/api/word-lookup?${qs.toString()}`);
    },
    staleTime: Infinity,
    gcTime: 3600000,
    enabled: Boolean(word.trim()),
  });

export type WordTuple = [string, string, string, number];

export const wordsQuery = (lang = "en", uiLang = "ar") =>
  queryOptions({
    queryKey: ["words", lang, uiLang],
    queryFn: () =>
      fetchJson<WordTuple[]>(
        `/api/words?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(uiLang)}`,
      ),
    staleTime: Infinity,
    gcTime: 3600000,
  });

export const sentencesQuery = (
  level = -1,
  search = "",
  page = 0,
  lang = "en",
  sort: "relevance" | "default" | "shortest" = "relevance",
  mode: "smart" | "exact" = "smart",
  uiLang = "ar",
) =>
  queryOptions({
    queryKey: ["sentences", lang, uiLang, level, search, page, sort, mode],
    queryFn: () => {
      const qs = new URLSearchParams({
        lang,
        uiLang,
        level: String(level),
        search,
        page: String(page),
        sort,
        mode,
      });
      return fetchJson<SentencesResponse>(`/api/sentences?${qs.toString()}`);
    },
    staleTime: Infinity,
    gcTime: 1800000,
  });

export const pathStageQuery = (lang: string, stage: number) => {
  const uiLang = getCurrentUiLang();
  return queryOptions({
    queryKey: ["path-stage", lang, stage, uiLang],
    queryFn: () =>
      fetchJson<StagePayload>(
        `/api/path-stage?lang=${encodeURIComponent(lang)}&stage=${stage}&uiLang=${encodeURIComponent(uiLang)}`,
      ),
    staleTime: Infinity,
    gcTime: 3600000,
    retry: 1,
  });
};

export type SpecialtyDomain =
  | "medical"
  | "engineering"
  | "tech"
  | "business"
  | "sciences"
  | "law"
  | "arts"
  | "hospitality"
  | "humanities"
  | "trades";

export interface MedicalSpecialtyMeta {
  id: string;
  domain?: SpecialtyDomain;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  categories: string[];
  wordCount: number;
  sentenceCount: number;
  totalCount: number;
}

export interface MedicalItem {
  id: number;
  text: string;
  pron: string;
  meaning: string;
  level: number;
  category: number;
}

export interface MedicalItemsResponse {
  specialty: MedicalSpecialtyMeta;
  kind: "words" | "sentences";
  items: MedicalItem[];
  total: number;
  pageSize: number;
}

const SPECIALTIES_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function readCachedSpecialties(
  domain: string,
  lang: string,
  uiLang: string,
): { data: MedicalSpecialtyMeta[]; updatedAt: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`lugha_spec_cache_v6_${lang}_${uiLang}_${domain}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts?: number; data?: MedicalSpecialtyMeta[] };
    if (!Array.isArray(parsed.data) || parsed.data.length === 0) return null;
    const ts = typeof parsed.ts === "number" ? parsed.ts : 0;
    if (Date.now() - ts > SPECIALTIES_CACHE_TTL_MS) return null;
    return { data: parsed.data, updatedAt: ts };
  } catch {
    return null;
  }
}

function writeCachedSpecialties(
  domain: string,
  lang: string,
  uiLang: string,
  data: MedicalSpecialtyMeta[],
): void {
  if (typeof window === "undefined" || !Array.isArray(data) || data.length === 0) return;
  try {
    window.localStorage.setItem(
      `lugha_spec_cache_v6_${lang}_${uiLang}_${domain}`,
      JSON.stringify({ ts: Date.now(), data }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export const medicalSpecialtiesQuery = (
  domain: "all" | SpecialtyDomain = "all",
  lang = "en",
  uiLang = "ar",
) => {
  const resolvedDomain = domain || "all";
  const resolvedUi = uiLang || "ar";
  const cached = readCachedSpecialties(resolvedDomain, lang, resolvedUi);
  return queryOptions({
    queryKey: ["specialties", lang, resolvedUi, resolvedDomain],
    queryFn: async () => {
      const data = await fetchJson<MedicalSpecialtyMeta[]>(
        `/api/specialties?domain=${encodeURIComponent(resolvedDomain)}&lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(resolvedUi)}`,
      );
      writeCachedSpecialties(resolvedDomain, lang, resolvedUi, data);
      return data;
    },
    initialData: cached?.data,
    initialDataUpdatedAt: cached?.updatedAt,
    staleTime: Infinity,
    gcTime: 3600000,
  });
};

export const medicalItemsQuery = (
  specialty: string,
  kind: "words" | "sentences",
  category = -1,
  level = -1,
  search = "",
  page = 0,
  lang = "en",
  uiLang = "ar",
) => {
  const resolvedUi = uiLang || "ar";
  return queryOptions({
    queryKey: ["specialties-items", lang, resolvedUi, specialty, kind, category, level, search, page],
    queryFn: () => {
      const qs = new URLSearchParams({
        lang,
        uiLang: resolvedUi,
        specialty,
        kind,
        category: String(category),
        level: String(level),
        search,
        page: String(page),
      });
      return fetchJson<MedicalItemsResponse>(`/api/specialties/items?${qs.toString()}`);
    },
    staleTime: Infinity,
    gcTime: 1800000,
  });
};

export const medicalStageQuery = (
  specialty: string,
  unit: number,
  lang = "en",
  uiLang = "ar",
) => {
  const resolvedUi = uiLang || "ar";
  return queryOptions({
    queryKey: ["specialties-stage", lang, resolvedUi, specialty, unit],
    queryFn: () =>
      fetchJson<StagePayload>(
        `/api/specialties/stage?specialty=${encodeURIComponent(specialty)}&unit=${unit}&lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(resolvedUi)}`,
      ),
    staleTime: Infinity,
    gcTime: 3600000,
  });
};

export const medicalLabQuery = (lang = "en", uiLang = "ar") => {
  const resolvedUi = uiLang || "ar";
  return queryOptions({
    queryKey: ["specialties-lab", lang, resolvedUi],
    queryFn: () =>
      fetchJson<SpecialtyLabPayload>(
        `/api/specialties/lab?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(resolvedUi)}`,
      ),
    staleTime: Infinity,
    gcTime: 3600000,
  });
};

export const realCartoonLanguagesQuery = () =>
  queryOptions({
    queryKey: ["real-cartoon-languages"],
    queryFn: () =>
      fetchJson<{
        languages: Array<{
          lang: string;
          videos: number;
          scenes: number;
          seriesCount: number;
        }>;
      }>("/api/real-cartoons/languages"),
    staleTime: Infinity,
    gcTime: 3600_000,
  });

export const realCartoonsListQuery = (
  series = "all",
  level = -1,
  search = "",
  page = 0,
  pageSize = 10,
  lang = "en",
  uiLang = "ar",
) =>
  queryOptions({
    queryKey: ["real-cartoons", lang, uiLang, series, level, search, page, pageSize],
    queryFn: () => {
      const qs = new URLSearchParams({
        lang,
        uiLang,
        series,
        level: String(level),
        search,
        page: String(page),
        pageSize: String(pageSize),
      });
      return fetchJson<RealCartoonsListResponse>(`/api/real-cartoons?${qs.toString()}`);
    },
    staleTime: Infinity,
    gcTime: 1800000,
  });

export const realCartoonEpisodeQuery = (id: string, lang = "en", uiLang = "ar") =>
  queryOptions({
    queryKey: ["real-cartoon-episode", lang, uiLang, id],
    queryFn: () =>
      fetchJson<RealCartoonEpisodeFull>(
        `/api/real-cartoons/${encodeURIComponent(id)}?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(uiLang)}`,
      ),
    staleTime: Infinity,
    gcTime: 1800000,
  });

export const listeningListQuery = (
  level = -1,
  search = "",
  page = 0,
  pageSize = 10,
  lang = "en",
  uiLang = "ar",
  duration: "all" | "long" = "all",
) =>
  queryOptions({
    queryKey: ["listening-list", lang, uiLang, level, duration, search, page, pageSize],
    queryFn: () => {
      const qs = new URLSearchParams({
        lang,
        uiLang,
        level: String(level),
        duration,
        search,
        page: String(page),
        pageSize: String(pageSize),
      });
      return fetchJson<RealCartoonsListResponse>(`/api/listening?${qs.toString()}`);
    },
    staleTime: Infinity,
    gcTime: 1800000,
  });

export const listeningEpisodeQuery = (id: string, lang = "en", uiLang = "ar") =>
  queryOptions({
    queryKey: ["listening-episode", lang, uiLang, id],
    queryFn: () =>
      fetchJson<RealCartoonEpisodeFull>(
        `/api/listening/${encodeURIComponent(id)}?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(uiLang)}`,
      ),
    staleTime: Infinity,
    gcTime: 1800000,
  });

export const podcastsListQuery = (
  level = -1,
  search = "",
  page = 0,
  pageSize = 15,
  lang = "en",
  uiLang = "ar",
) =>
  queryOptions({
    queryKey: ["podcasts-list", lang, uiLang, level, search, page, pageSize],
    queryFn: () => {
      const qs = new URLSearchParams({
        lang,
        uiLang,
        level: String(level),
        search,
        page: String(page),
        pageSize: String(pageSize),
      });
      return fetchJson<PodcastsListResponse>(`/api/podcasts?${qs.toString()}`);
    },
    staleTime: Infinity,
    gcTime: 1800000,
  });

export const podcastEpisodeQuery = (id: string, lang = "en", uiLang = "ar") =>
  queryOptions({
    queryKey: ["podcast-episode", lang, uiLang, id],
    queryFn: () =>
      fetchJson<PodcastEpisodeFull>(
        `/api/podcasts/${encodeURIComponent(id)}?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(uiLang)}`,
      ),
    staleTime: Infinity,
    gcTime: 1800000,
  });
