import { queryOptions } from "@tanstack/react-query";
import { auth } from "./firebase";
import type {
  RealCartoonEpisodeFull,
  RealCartoonEpisodeSummary,
  RealCartoonSeriesMeta,
} from "./cartoons";

export const ANIMATION_PAGE_SIZE = 12;

export interface AnimationSeriesMeta extends RealCartoonSeriesMeta {
  sceneCount?: number;
  lineCount?: number;
}

export interface AnimationEpisodeSummary extends RealCartoonEpisodeSummary {
  spokenLineCount?: number;
}

export interface AnimationEpisodeFull extends RealCartoonEpisodeFull {
  spokenLineCount?: number;
  sourceItem?: string;
  signedStreamUrl?: string;
}

export interface AnimationListResponse {
  items: AnimationEpisodeSummary[];
  total: number;
  totalEpisodes: number;
  totalClips: number;
  totalLines: number;
  page: number;
  pageSize: number;
  series: AnimationSeriesMeta[];
  levelCounts?: [number, number, number, number];
}

async function getAuthHeaders(uiLang?: string): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (uiLang) headers["X-UI-Lang"] = uiLang;
  const fbUser = auth.currentUser;
  if (fbUser) {
    try {
      const token = await fbUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // let server reject with 403
    }
  }
  return headers;
}

export async function fetchAnimationList(opts: {
  series?: string;
  level?: number;
  search?: string;
  page?: number;
  pageSize?: number;
  uiLang?: string;
}): Promise<AnimationListResponse> {
  const params = new URLSearchParams();
  if (opts.series && opts.series !== "all") params.set("series", opts.series);
  if (typeof opts.level === "number" && opts.level >= 0) params.set("level", String(opts.level));
  if (opts.search?.trim()) params.set("search", opts.search.trim());
  params.set("page", String(Math.max(0, opts.page ?? 0)));
  params.set("pageSize", String(opts.pageSize ?? ANIMATION_PAGE_SIZE));

  const headers = await getAuthHeaders(opts.uiLang);
  const res = await fetch(`/api/animation?${params.toString()}`, { headers });
  if (!res.ok) {
    throw new Error(`HTTP_${res.status}`);
  }
  return (await res.json()) as AnimationListResponse;
}

export async function fetchAnimationEpisode(
  id: string,
  uiLang?: string,
): Promise<AnimationEpisodeFull> {
  const headers = await getAuthHeaders(uiLang);
  const res = await fetch(`/api/animation/${encodeURIComponent(id)}`, { headers });
  if (!res.ok) {
    throw new Error(`HTTP_${res.status}`);
  }
  return (await res.json()) as AnimationEpisodeFull;
}

export function animationListQuery(opts: {
  series: string;
  level: number;
  search: string;
  page: number;
  pageSize?: number;
  uiLang: string;
  enabled: boolean;
}) {
  return queryOptions({
    queryKey: [
      "dev-animation-list",
      opts.uiLang,
      opts.series,
      opts.level,
      opts.search,
      opts.page,
      opts.pageSize ?? ANIMATION_PAGE_SIZE,
    ],
    queryFn: () => fetchAnimationList(opts),
    enabled: opts.enabled,
    staleTime: 60_000,
    retry: false,
  });
}

export function animationEpisodeQuery(id: string, uiLang: string, enabled: boolean) {
  return queryOptions({
    queryKey: ["dev-animation-episode", uiLang, id],
    queryFn: () => fetchAnimationEpisode(id, uiLang),
    enabled: Boolean(id) && enabled,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

const RESUME_KEY = "lugha-dev-animation-resume-v1";

export function loadAnimationResume(): {
  series: string;
  level: number;
  page: number;
  lastId?: string;
} {
  try {
    const raw = localStorage.getItem(RESUME_KEY);
    if (!raw) return { series: "all", level: -1, page: 0 };
    const parsed = JSON.parse(raw) as Partial<{
      series: string;
      level: number;
      page: number;
      lastId: string;
    }>;
    return {
      series: typeof parsed.series === "string" ? parsed.series : "all",
      level: typeof parsed.level === "number" ? parsed.level : -1,
      page: typeof parsed.page === "number" && parsed.page >= 0 ? parsed.page : 0,
      lastId: typeof parsed.lastId === "string" ? parsed.lastId : undefined,
    };
  } catch {
    return { series: "all", level: -1, page: 0 };
  }
}

export function saveAnimationResume(patch: {
  series?: string;
  level?: number;
  page?: number;
  lastId?: string;
}): void {
  try {
    const cur = loadAnimationResume();
    localStorage.setItem(RESUME_KEY, JSON.stringify({ ...cur, ...patch }));
  } catch {
    // ignore storage errors
  }
}
