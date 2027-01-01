import { queryOptions } from "@tanstack/react-query";
import { auth } from "./firebase";
import { isKnownStaticHost, LIVE_API_ORIGIN } from "./staticApiFallback";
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

async function waitForAuthUser() {
  await Promise.race([
    auth.authStateReady().catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);
  return auth.currentUser;
}

async function fetchWithAnimationAuth(url: string, uiLang?: string): Promise<Response> {
  const fbUser = await waitForAuthUser();
  if (!fbUser) {
    throw new Error("NO_AUTH");
  }

  const doFetch = async (forceRefresh: boolean) => {
    let token = "";
    try {
      token = await fbUser.getIdToken(forceRefresh);
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: unknown }).code)
          : err instanceof Error
            ? err.message
            : "unknown";
      throw new Error(`TOKEN_ERR:${code}`);
    }
    if (!token) {
      throw new Error("NO_AUTH");
    }
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };
    if (uiLang) headers["X-UI-Lang"] = uiLang;
    try {
      return await fetch(url, { headers, cache: "no-store", credentials: "omit" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err || "network");
      throw new Error(`NETWORK_ERR:${msg}`);
    }
  };

  let res = await doFetch(false);
  if (res.status === 401 || res.status === 403) {
    try {
      res = await doFetch(true);
    } catch {
      // keep original auth response
    }
  }

  if (!res.ok) {
    let serverError = "";
    try {
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (ct.includes("application/json")) {
        const body = (await res.json()) as { error?: string };
        if (typeof body?.error === "string") serverError = body.error.trim();
      }
    } catch {
      // ignore parse failure
    }
    throw new Error(serverError ? `HTTP_${res.status}:${serverError}` : `HTTP_${res.status}`);
  }

  const contentType = (res.headers.get("content-type") || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    throw new Error("NON_JSON");
  }
  return res;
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

  const res = await fetchWithAnimationAuth(`/api/animation?${params.toString()}`, opts.uiLang);
  return (await res.json()) as AnimationListResponse;
}

export async function fetchAnimationEpisode(
  id: string,
  uiLang?: string,
): Promise<AnimationEpisodeFull> {
  const res = await fetchWithAnimationAuth(`/api/animation/${encodeURIComponent(id)}`, uiLang);
  const data = (await res.json()) as AnimationEpisodeFull;
  if (
    data.signedStreamUrl &&
    data.signedStreamUrl.startsWith("/api/") &&
    isKnownStaticHost()
  ) {
    data.signedStreamUrl = `${LIVE_API_ORIGIN}${data.signedStreamUrl}`;
  }
  return data;
}

function shouldRetryAnimationError(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false;
  const msg = error instanceof Error ? error.message : "";
  if (msg === "NO_AUTH" || msg.startsWith("HTTP_403") || msg.startsWith("HTTP_404")) {
    return false;
  }
  return true;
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
    retry: shouldRetryAnimationError,
  });
}

export function animationEpisodeQuery(id: string, uiLang: string, enabled: boolean) {
  return queryOptions({
    queryKey: ["dev-animation-episode", uiLang, id],
    queryFn: () => fetchAnimationEpisode(id, uiLang),
    enabled: Boolean(id) && enabled,
    staleTime: 5 * 60_000,
    retry: shouldRetryAnimationError,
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
