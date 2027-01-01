import { queryOptions } from "@tanstack/react-query";
import { auth } from "./firebase";
import { isKnownStaticHost } from "./staticApiFallback";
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

interface AnimationStaticDataset {
  generatedAt?: string;
  totalEpisodes?: number;
  totalClips?: number;
  totalLines?: number;
  levelCounts?: [number, number, number, number];
  series?: AnimationSeriesMeta[];
  episodes?: AnimationEpisodeFull[];
}

interface AnimationStaticIndex {
  generatedAt?: string;
  totalEpisodes?: number;
  totalClips?: number;
  totalLines?: number;
  levelCounts?: [number, number, number, number];
  series?: AnimationSeriesMeta[];
  items?: AnimationEpisodeSummary[];
}

const RAW_BASE = (import.meta.env.BASE_URL || "./").replace(/\/$/, "");
const STATIC_ANIMATION_URL = RAW_BASE
  ? `${RAW_BASE}/static-api/animation-clips.gzbin`
  : "./static-api/animation-clips.gzbin";
const STATIC_ANIMATION_INDEX_URL = RAW_BASE
  ? `${RAW_BASE}/static-api/animation-index.json`
  : "./static-api/animation-index.json";

let cachedStaticDatasetPromise: Promise<AnimationStaticDataset> | null = null;
let cachedStaticIndexPromise: Promise<AnimationStaticIndex> | null = null;
const clientTranslationCache = new Map<string, string>();

function buildStaticCandidates(filename: string, relativeFallback: string): string[] {
  const list: string[] = [];
  if (typeof window !== "undefined" && /^https?:$/i.test(window.location.protocol)) {
    const origin = window.location.origin;
    const pathname = window.location.pathname || "/";
    if (pathname.startsWith("/nearfa22/") || pathname === "/nearfa22") {
      list.push(`${origin}/nearfa22/static-api/${filename}`);
    }
    list.push(`${origin}/static-api/${filename}`);
  }
  if (!list.includes(relativeFallback)) {
    list.push(relativeFallback);
  }
  const rootPath = `/static-api/${filename}`;
  if (typeof window === "undefined" && !list.includes(rootPath)) {
    list.push(rootPath);
  }
  return list;
}

async function loadStaticAnimationIndex(): Promise<AnimationStaticIndex> {
  if (cachedStaticIndexPromise) return cachedStaticIndexPromise;
  const promise = (async () => {
    const candidates = buildStaticCandidates("animation-index.json", STATIC_ANIMATION_INDEX_URL);
    let lastError = "STATIC_INDEX_FAILED";
    for (const url of candidates) {
      try {
        const res = await fetch(url, {
          cache: "no-store",
          credentials: "same-origin",
          signal: AbortSignal.timeout(12_000),
        });
        if (!res.ok) {
          lastError = `STATIC_HTTP_${res.status}`;
          continue;
        }
        const ct = (res.headers.get("content-type") || "").toLowerCase();
        if (ct.includes("text/html")) {
          lastError = "STATIC_HTML_FALLBACK";
          continue;
        }
        const text = await res.text();
        if (text.trimStart().startsWith("<")) {
          lastError = "STATIC_HTML_FALLBACK";
          continue;
        }
        const parsed = JSON.parse(text) as AnimationStaticIndex;
        if (Array.isArray(parsed.items) && parsed.items.length > 0) {
          return parsed;
        }
        lastError = "STATIC_INDEX_EMPTY";
      } catch (err) {
        lastError = err instanceof Error ? err.message : "STATIC_INDEX_FAILED";
      }
    }
    // Fallback to full dataset if lightweight index is unavailable on older builds
    try {
      const dataset = await loadStaticAnimationDataset();
      const episodes = dataset.episodes ?? [];
      const items: AnimationEpisodeSummary[] = episodes.map(({ parts: _parts, ...rest }) => rest);
      return {
        generatedAt: dataset.generatedAt,
        totalEpisodes: dataset.totalEpisodes ?? episodes.length,
        totalClips: dataset.totalClips ?? 0,
        totalLines: dataset.totalLines ?? 0,
        levelCounts: dataset.levelCounts,
        series: dataset.series ?? [],
        items,
      };
    } catch {
      throw new Error(lastError);
    }
  })();
  promise.catch(() => {
    cachedStaticIndexPromise = null;
  });
  cachedStaticIndexPromise = promise;
  return promise;
}

async function loadStaticAnimationDataset(): Promise<AnimationStaticDataset> {
  if (cachedStaticDatasetPromise) return cachedStaticDatasetPromise;
  const promise = (async () => {
    const candidates = buildStaticCandidates("animation-clips.gzbin", STATIC_ANIMATION_URL);
    let lastError = "STATIC_FETCH_FAILED";
    for (const url of candidates) {
      try {
        const res = await fetch(url, {
          cache: "no-store",
          credentials: "same-origin",
          signal: AbortSignal.timeout(25_000),
        });
        if (!res.ok) {
          lastError = `STATIC_HTTP_${res.status}`;
          continue;
        }
        const ct = (res.headers.get("content-type") || "").toLowerCase();
        if (ct.includes("text/html")) {
          lastError = "STATIC_HTML_FALLBACK";
          continue;
        }
        const buf = await res.arrayBuffer();
        const head = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
        // Check gzip magic bytes 0x1f 0x8b
        if (head.length >= 2 && head[0] === 0x1f && head[1] === 0x8b) {
          if (typeof DecompressionStream === "function") {
            const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
            const text = await new Response(stream).text();
            return JSON.parse(text) as AnimationStaticDataset;
          }
          throw new Error("DECOMPRESS_UNAVAILABLE");
        }
        const rawText = new TextDecoder().decode(buf);
        if (rawText.trimStart().startsWith("<")) {
          lastError = "STATIC_HTML_FALLBACK";
          continue;
        }
        return JSON.parse(rawText) as AnimationStaticDataset;
      } catch (err) {
        lastError = err instanceof Error ? err.message : "STATIC_FETCH_FAILED";
      }
    }
    throw new Error(lastError);
  })();
  promise.catch(() => {
    cachedStaticDatasetPromise = null;
  });
  cachedStaticDatasetPromise = promise;
  return promise;
}

async function translateLinesClientBatch(lines: string[], targetLang: string): Promise<string[]> {
  if (lines.length === 0) return [];
  const joined = lines.map((l) => l.replace(/\r?\n/g, " ")).join("\n");
  const tl = (targetLang || "ar").split("-")[0] || "ar";

  const splitAndAlign = (translatedFull: string): string[] | null => {
    const clean = translatedFull.trim();
    if (!clean) return null;
    const splitLines = clean.split(/\r?\n/);
    if (splitLines.length === lines.length) {
      return splitLines.map((l, i) => l.trim() || lines[i]);
    }
    return null;
  };

  try {
    const c5 = await fetch(
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=${encodeURIComponent(tl)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams({ q: joined }),
        signal: AbortSignal.timeout(7000),
      },
    );
    if (c5.ok) {
      const data = (await c5.json()) as unknown;
      let translatedFull = "";
      if (Array.isArray(data)) {
        if (typeof data[0] === "string") {
          translatedFull = data.filter((v): v is string => typeof v === "string").join("\n");
        } else if (Array.isArray(data[0])) {
          translatedFull = data
            .map((row) => (Array.isArray(row) && typeof row[0] === "string" ? row[0] : ""))
            .join("");
        }
      }
      const aligned = splitAndAlign(translatedFull);
      if (aligned) return aligned;
      if (lines.length === 1 && translatedFull.trim()) return [translatedFull.trim()];
    }
  } catch {
    // ignore transient translation error
  }
  return lines.map(() => "");
}

async function fillEpisodeTranslationsClient(
  ep: AnimationEpisodeFull,
  uiLang: string,
): Promise<void> {
  const tl = (uiLang || "ar").split("-")[0] || "ar";
  if (tl === "en") return;
  const missing: Array<{ line: { en: string; ar: string }; key: string }> = [];
  for (const part of ep.parts ?? []) {
    for (const line of part.lines ?? []) {
      const hasTrans = tl === "ar" ? /[\u0600-\u06FF]/.test(line.ar || "") : Boolean(line.ar?.trim());
      if (hasTrans) continue;
      const key = `${tl}::${line.en}`;
      const cached = clientTranslationCache.get(key);
      if (cached) {
        line.ar = cached;
      } else if (line.en?.trim()) {
        missing.push({ line, key });
      }
    }
  }
  if (missing.length === 0) return;

  const CHUNK = 40;
  // Translate first 120 lines quickly so subtitles appear right away without blocking
  const limit = Math.min(missing.length, 160);
  for (let i = 0; i < limit; i += CHUNK) {
    const slice = missing.slice(i, i + CHUNK);
    const out = await translateLinesClientBatch(
      slice.map((m) => m.line.en),
      tl,
    );
    for (let k = 0; k < slice.length; k++) {
      const t = out[k]?.trim();
      if (t) {
        slice[k].line.ar = t;
        clientTranslationCache.set(slice[k].key, t);
      }
    }
  }
}

async function getStaticAnimationList(opts: {
  series?: string;
  level?: number;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<AnimationListResponse> {
  const index = await loadStaticAnimationIndex();
  const summaries: AnimationEpisodeSummary[] = index.items ?? [];

  const seriesFilter = (opts.series ?? "all").trim();
  const level = typeof opts.level === "number" ? opts.level : -1;
  const search = (opts.search ?? "").trim().toLowerCase();
  const page = Math.max(0, opts.page ?? 0);
  const pageSize = Math.min(40, Math.max(6, opts.pageSize ?? ANIMATION_PAGE_SIZE));

  let pool = summaries;
  if (seriesFilter && seriesFilter !== "all") {
    pool = pool.filter((ep) => ep.seriesId === seriesFilter);
  }
  if (search) {
    const numQuery = search.replace(/^#/, "");
    pool = pool.filter(
      (ep) =>
        String(ep.index) === numQuery ||
        ep.id.toLowerCase() === search ||
        ep.title.toLowerCase().includes(search) ||
        (ep.arabicTitle ?? "").toLowerCase().includes(search) ||
        (ep.seriesAr ?? "").toLowerCase().includes(search) ||
        (ep.seriesEn ?? "").toLowerCase().includes(search),
    );
  }

  const levelCounts: [number, number, number, number] = [0, 0, 0, 0];
  for (const ep of pool) {
    if (ep.level >= 0 && ep.level <= 3) levelCounts[ep.level] += 1;
  }

  if (level >= 0 && level <= 3) {
    pool = pool.filter((ep) => ep.level === level);
  }

  const total = pool.length;
  const maxPage = Math.max(0, Math.ceil(total / pageSize) - 1);
  const safePage = Math.min(page, maxPage);
  const items = pool.slice(safePage * pageSize, (safePage + 1) * pageSize);

  return {
    items,
    total,
    totalEpisodes: index.totalEpisodes ?? summaries.length,
    totalClips: index.totalClips ?? 0,
    totalLines: index.totalLines ?? 0,
    page: safePage,
    pageSize,
    series: index.series ?? [],
    levelCounts,
  };
}

async function getStaticAnimationEpisode(
  id: string,
  uiLang: string,
): Promise<AnimationEpisodeFull> {
  const dataset = await loadStaticAnimationDataset();
  const episodes = dataset.episodes ?? [];
  const idx = episodes.findIndex((item) => item.id === id);
  if (idx === -1) {
    throw new Error("HTTP_404");
  }
  const ep = episodes[idx];
  const cloned: AnimationEpisodeFull = {
    ...ep,
    nativeAudioMatchesLang: true,
    // Directly stream the verified Archive.org MP4 URL on static hosts (no backend proxy needed)
    signedStreamUrl: ep.videoUrl,
    prevId: idx > 0 ? episodes[idx - 1].id : null,
    nextId: idx + 1 < episodes.length ? episodes[idx + 1].id : null,
    parts: (ep.parts ?? []).map((part) => ({
      ...part,
      hasSynthesizedLines: false,
      lines: (part.lines ?? []).map((l) => ({ ...l })),
    })),
  };
  await fillEpisodeTranslationsClient(cloned, uiLang).catch(() => {});
  return cloned;
}

function shouldFallbackToStatic(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : "";
  return (
    msg.startsWith("NETWORK_ERR") ||
    msg.startsWith("HTTP_404") ||
    msg === "NON_JSON" ||
    msg.startsWith("HTTP_500") ||
    msg.startsWith("HTTP_502") ||
    msg.startsWith("HTTP_503") ||
    msg.startsWith("HTTP_504")
  );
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
      return await fetch(url, {
        headers,
        cache: "no-store",
        credentials: "same-origin",
        signal: AbortSignal.timeout(7000),
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.name === "TimeoutError" || err.name === "AbortError"
            ? "TIMEOUT"
            : err.message
          : String(err || "network");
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
  if (isKnownStaticHost()) {
    return getStaticAnimationList(opts);
  }
  const params = new URLSearchParams();
  if (opts.series && opts.series !== "all") params.set("series", opts.series);
  if (typeof opts.level === "number" && opts.level >= 0) params.set("level", String(opts.level));
  if (opts.search?.trim()) params.set("search", opts.search.trim());
  params.set("page", String(Math.max(0, opts.page ?? 0)));
  params.set("pageSize", String(opts.pageSize ?? ANIMATION_PAGE_SIZE));

  try {
    const res = await fetchWithAnimationAuth(`/api/animation?${params.toString()}`, opts.uiLang);
    return (await res.json()) as AnimationListResponse;
  } catch (err) {
    if (shouldFallbackToStatic(err)) {
      return getStaticAnimationList(opts);
    }
    throw err;
  }
}

export async function fetchAnimationEpisode(
  id: string,
  uiLang?: string,
): Promise<AnimationEpisodeFull> {
  if (isKnownStaticHost()) {
    return getStaticAnimationEpisode(id, uiLang || "ar");
  }
  try {
    const res = await fetchWithAnimationAuth(`/api/animation/${encodeURIComponent(id)}`, uiLang);
    return (await res.json()) as AnimationEpisodeFull;
  } catch (err) {
    if (shouldFallbackToStatic(err)) {
      return getStaticAnimationEpisode(id, uiLang || "ar");
    }
    throw err;
  }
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
