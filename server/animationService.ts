import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getCompressedMtimeMs, readJsonCompressed } from "./compressedFs.ts";
import { getSigningSecret } from "./security.ts";
import type {
  RealCartoonEpisodeFull,
  RealCartoonEpisodeSummary,
  RealCartoonSeriesMeta,
  RealCartoonsListResponse,
} from "../src/lib/cartoons.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(__dirname, "..", "data", "animation-clips.json");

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

interface AnimationDataset {
  generatedAt: string;
  totalEpisodes: number;
  totalClips: number;
  totalLines?: number;
  levelCounts?: [number, number, number, number];
  series: AnimationSeriesMeta[];
  episodes: AnimationEpisodeFull[];
}

export interface AnimationListResponse extends Omit<RealCartoonsListResponse, "items" | "series"> {
  items: AnimationEpisodeSummary[];
  series: AnimationSeriesMeta[];
  totalLines: number;
}

let cachedDataset: AnimationDataset | null = null;
let cachedMtimeMs = 0;
let cachedSummaries: AnimationEpisodeSummary[] = [];
let cachedLevelCounts: [number, number, number, number] = [0, 0, 0, 0];
let episodeById = new Map<string, AnimationEpisodeFull>();

const cueTranslationCache = new Map<string, string>();
const inFlightTranslations = new Map<string, Promise<void>>();

const STREAM_TOKEN_TTL_MS = 3 * 60 * 60 * 1000; // 3 hours

function loadDataset(): AnimationDataset {
  const empty: AnimationDataset = {
    generatedAt: "",
    totalEpisodes: 0,
    totalClips: 0,
    totalLines: 0,
    levelCounts: [0, 0, 0, 0],
    series: [],
    episodes: [],
  };
  const mtimeMs = getCompressedMtimeMs(DATA_PATH);
  if (mtimeMs === null) return empty;
  if (cachedDataset && mtimeMs === cachedMtimeMs) {
    return cachedDataset;
  }
  const parsed = readJsonCompressed<AnimationDataset>(DATA_PATH);
  if (!parsed) return cachedDataset ?? empty;
  cachedDataset = parsed;
  cachedMtimeMs = mtimeMs;
  cachedSummaries = (parsed.episodes ?? []).map(({ parts: _parts, ...summary }) => summary);
  const lc: [number, number, number, number] = [0, 0, 0, 0];
  for (const s of cachedSummaries) {
    if (s.level >= 0 && s.level <= 3) lc[s.level] += 1;
  }
  cachedLevelCounts = parsed.levelCounts ?? lc;
  episodeById = new Map((parsed.episodes ?? []).map((ep) => [ep.id, ep]));
  return parsed;
}

export function signAnimationStreamUrl(id: string): string {
  const exp = Date.now() + STREAM_TOKEN_TTL_MS;
  const payload = `anim-stream:${id}:${exp}`;
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex")
    .slice(0, 32);
  return `/api/animation/${encodeURIComponent(id)}/stream?exp=${exp}&sig=${sig}`;
}

export function verifyAnimationStreamToken(
  id: string,
  expRaw: unknown,
  sigRaw: unknown,
): boolean {
  const exp = Number(expRaw);
  const sig = typeof sigRaw === "string" ? sigRaw.trim() : "";
  if (!Number.isFinite(exp) || !sig || sig.length !== 32) return false;
  if (Date.now() > exp) return false;
  const payload = `anim-stream:${id}:${exp}`;
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex")
    .slice(0, 32);
  try {
    return crypto.timingSafeEqual(Buffer.from(sig, "utf8"), Buffer.from(expected, "utf8"));
  } catch {
    return false;
  }
}

async function translateLinesBatch(lines: string[]): Promise<string[]> {
  if (lines.length === 0) return [];
  const joined = lines.map((line) => line.replace(/\r?\n/g, " ")).join("\n");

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
      "https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=ar",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams({ q: joined }),
        signal: AbortSignal.timeout(8000),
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
    // fall through
  }

  try {
    const r = await fetch(
      "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ar&dt=t",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams({ q: joined }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = await r.json();
    const translatedFull = (data?.[0] || []).map((seg: string[]) => seg[0] || "").join("");
    const aligned = splitAndAlign(translatedFull);
    if (aligned) return aligned;
    if (lines.length > 1) {
      const mid = Math.ceil(lines.length / 2);
      const left = await translateLinesBatch(lines.slice(0, mid));
      const right = await translateLinesBatch(lines.slice(mid));
      return [...left, ...right];
    }
    return [translatedFull.trim() || lines[0]];
  } catch {
    if (lines.length > 1) {
      const mid = Math.ceil(lines.length / 2);
      const left = await translateLinesBatch(lines.slice(0, mid));
      const right = await translateLinesBatch(lines.slice(mid));
      return [...left, ...right];
    }
    return lines;
  }
}

async function ensureEpisodeTranslated(ep: AnimationEpisodeFull): Promise<void> {
  const missing: Array<{ line: { en: string; ar: string } }> = [];
  for (const part of ep.parts) {
    for (const line of part.lines) {
      if (!line.ar || !/[\u0600-\u06FF]/.test(line.ar)) {
        const cached = cueTranslationCache.get(line.en);
        if (cached) {
          line.ar = cached;
        } else {
          missing.push({ line });
        }
      }
    }
  }
  if (missing.length === 0) return;

  const existing = inFlightTranslations.get(ep.id);
  if (existing) {
    await existing;
    return;
  }

  const job = (async () => {
    const CHUNK = 45;
    for (let i = 0; i < missing.length; i += CHUNK) {
      const slice = missing.slice(i, i + CHUNK);
      const translated = await translateLinesBatch(slice.map((r) => r.line.en));
      for (let k = 0; k < slice.length; k++) {
        const ar = translated[k] || "";
        if (ar) {
          slice[k].line.ar = ar;
          cueTranslationCache.set(slice[k].line.en, ar);
        }
      }
    }
  })();

  inFlightTranslations.set(ep.id, job);
  try {
    await job;
  } finally {
    inFlightTranslations.delete(ep.id);
  }
}

export function getAnimationList(opts: {
  series?: string;
  level?: number;
  search?: string;
  page?: number;
  pageSize?: number;
}): AnimationListResponse {
  const dataset = loadDataset();
  const seriesFilter = (opts.series ?? "all").trim();
  const level = typeof opts.level === "number" ? opts.level : -1;
  const search = (opts.search ?? "").trim().toLowerCase();
  const page = Math.max(0, opts.page ?? 0);
  const pageSize = Math.min(40, Math.max(6, opts.pageSize ?? 12));

  let pool = cachedSummaries;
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
        ep.arabicTitle.toLowerCase().includes(search) ||
        ep.seriesAr.toLowerCase().includes(search) ||
        ep.seriesEn.toLowerCase().includes(search),
    );
  }

  const levelCounts: [number, number, number, number] =
    seriesFilter === "all" && !search
      ? cachedLevelCounts
      : ([0, 1, 2, 3].map((lvl) => pool.filter((ep) => ep.level === lvl).length) as [
          number,
          number,
          number,
          number,
        ]);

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
    totalEpisodes: dataset.totalEpisodes,
    totalClips: dataset.totalClips,
    totalLines: dataset.totalLines ?? 0,
    page: safePage,
    pageSize,
    series: dataset.series,
    levelCounts,
  };
}

export async function getAnimationEpisodeById(
  id: string,
): Promise<AnimationEpisodeFull | null> {
  const dataset = loadDataset();
  const ep = episodeById.get(id);
  if (!ep) return null;

  const cloned: AnimationEpisodeFull = {
    ...ep,
    nativeAudioMatchesLang: true,
    parts: ep.parts.map((part) => ({
      ...part,
      hasSynthesizedLines: false,
      lines: part.lines.map((l) => ({ ...l })),
    })),
  };

  await ensureEpisodeTranslated(cloned);

  const idx = dataset.episodes.findIndex((item) => item.id === id);
  const prevId = idx > 0 ? dataset.episodes[idx - 1].id : null;
  const nextId = idx >= 0 && idx + 1 < dataset.episodes.length ? dataset.episodes[idx + 1].id : null;

  return {
    ...cloned,
    prevId,
    nextId,
    signedStreamUrl: signAnimationStreamUrl(cloned.id),
  };
}

export function getAnimationVideoUrlById(id: string): string | null {
  loadDataset();
  const ep = episodeById.get(id);
  return ep?.videoUrl ?? null;
}
