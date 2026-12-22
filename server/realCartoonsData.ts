import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getCompressedMtimeMs, readJsonCompressed } from "./compressedFs.ts";
import {
  applyTranscriptToEpisode,
  getCachedCartoonTranscript,
} from "./cartoonTranscriptService.ts";
import type {
  RealCartoonEpisodeFull,
  RealCartoonEpisodeSummary,
  RealCartoonSeriesMeta,
  RealCartoonsListResponse,
} from "../src/lib/cartoons.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(__dirname, "..", "data", "real-cartoons.json");

interface RealCartoonsDataset {
  generatedAt: string;
  totalEpisodes: number;
  totalClips: number;
  levelCounts?: [number, number, number, number];
  series: RealCartoonSeriesMeta[];
  episodes: RealCartoonEpisodeFull[];
}

let cachedDataset: RealCartoonsDataset | null = null;
let cachedMtimeMs = 0;
let cachedSummaries: RealCartoonEpisodeSummary[] = [];
let cachedLevelCounts: [number, number, number, number] = [0, 0, 0, 0];
let episodeById = new Map<string, RealCartoonEpisodeFull>();

const cueTranslationCache = new Map<string, string>();
const inFlightEpisodeTranslations = new Map<string, Promise<void>>();

function loadDataset(): RealCartoonsDataset {
  const emptyDataset: RealCartoonsDataset = {
    generatedAt: "",
    totalEpisodes: 0,
    totalClips: 0,
    levelCounts: [0, 0, 0, 0],
    series: [],
    episodes: [],
  };
  const mtimeMs = getCompressedMtimeMs(DATA_PATH);
  if (mtimeMs === null) {
    return emptyDataset;
  }
  try {
    if (cachedDataset && mtimeMs === cachedMtimeMs) {
      return cachedDataset;
    }
    const parsed = readJsonCompressed<RealCartoonsDataset>(DATA_PATH);
    if (!parsed) return cachedDataset ?? emptyDataset;
    cachedDataset = parsed;
    cachedMtimeMs = mtimeMs;
    cachedSummaries = (parsed.episodes ?? []).map(({ parts: _parts, ...summary }) => summary);
    const lc: [number, number, number, number] = [0, 0, 0, 0];
    for (const s of cachedSummaries) {
      if (s.level >= 0 && s.level <= 3) lc[s.level]++;
    }
    cachedLevelCounts = lc;
    episodeById = new Map((parsed.episodes ?? []).map((ep) => [ep.id, ep]));
    return parsed;
  } catch (err) {
    console.error("Failed to load real-cartoons.json:", err);
    return cachedDataset ?? emptyDataset;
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
      if (lines.length === 1 && translatedFull.trim()) {
        return [translatedFull.trim()];
      }
    }
  } catch {
    // fall through to gtx / split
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

async function ensureEpisodeTranslated(ep: RealCartoonEpisodeFull): Promise<void> {
  const missingRefs: Array<{ line: { en: string; ar: string } }> = [];
  for (const part of ep.parts) {
    for (const line of part.lines) {
      if (!line.ar || !/[\u0600-\u06FF]/.test(line.ar)) {
        const cached = cueTranslationCache.get(line.en);
        if (cached) {
          line.ar = cached;
        } else {
          missingRefs.push({ line });
        }
      }
    }
  }
  if (missingRefs.length === 0) return;

  const existing = inFlightEpisodeTranslations.get(ep.id);
  if (existing) {
    await existing;
    return;
  }

  const job = (async () => {
    const CHUNK = 45;
    for (let i = 0; i < missingRefs.length; i += CHUNK) {
      const slice = missingRefs.slice(i, i + CHUNK);
      const translated = await translateLinesBatch(slice.map((r) => r.line.en));
      for (let k = 0; k < slice.length; k++) {
        const ar = translated[k] || slice[k].line.en;
        slice[k].line.ar = ar;
        if (/[\u0600-\u06FF]/.test(ar)) {
          cueTranslationCache.set(slice[k].line.en, ar);
        }
      }
    }
  })();

  inFlightEpisodeTranslations.set(ep.id, job);
  try {
    await job;
  } finally {
    inFlightEpisodeTranslations.delete(ep.id);
  }
}

export function getRealCartoonsList(opts: {
  series?: string;
  level?: number;
  search?: string;
  page?: number;
  pageSize?: number;
  offset?: number;
  limit?: number;
}): RealCartoonsListResponse {
  const dataset = loadDataset();
  const series = (opts.series ?? "all").trim();
  const level = typeof opts.level === "number" ? opts.level : -1;
  const search = (opts.search ?? "").trim().toLowerCase();
  const page = Math.max(0, opts.page ?? 0);
  const pageSize = Math.min(40, Math.max(6, opts.pageSize ?? 16));

  let pool = cachedSummaries;
  if (series !== "all") {
    pool = pool.filter((ep) => ep.seriesId === series);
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
    series === "all" && !search
      ? cachedLevelCounts
      : ([0, 1, 2, 3].map(
          (lvl) => pool.filter((ep) => ep.level === lvl).length,
        ) as [number, number, number, number]);

  if (level >= 0 && level <= 3) {
    pool = pool.filter((ep) => ep.level === level);
  }

  const total = pool.length;
  const startIdx = typeof opts.offset === "number" ? Math.max(0, opts.offset) : page * pageSize;
  const count = typeof opts.limit === "number" ? Math.max(0, opts.limit) : pageSize;
  const items = pool.slice(startIdx, startIdx + count);

  return {
    items,
    total,
    totalEpisodes: dataset.totalEpisodes,
    totalClips: dataset.totalClips,
    page,
    pageSize,
    series: dataset.series,
    levelCounts,
  };
}

function findEpisodeById(id: string): RealCartoonEpisodeFull | undefined {
  loadDataset();
  const ep = episodeById.get(id);
  if (ep) return ep;
  if (/^(real-)?\d+$/.test(id)) {
    const num = parseInt(id.replace(/\D/g, ""), 10);
    if (Number.isFinite(num) && num > 0 && cachedDataset && num <= cachedDataset.episodes.length) {
      return cachedDataset.episodes[num - 1];
    }
  }
  return undefined;
}

export async function getRealCartoonEpisodeById(
  id: string,
): Promise<RealCartoonEpisodeFull | null> {
  const ep = findEpisodeById(id);
  if (!ep) return null;
  const cachedTranscript = getCachedCartoonTranscript("en", ep.id);
  const resolved = cachedTranscript ? applyTranscriptToEpisode(ep, cachedTranscript) : ep;
  if (resolved.parts.some((p) => p.lines.length > 0)) {
    await ensureEpisodeTranslated(resolved);
  }
  return { ...resolved, nativeAudioMatchesLang: true };
}

export function getRealCartoonVideoUrlById(id: string): string | null {
  const ep = findEpisodeById(id);
  return ep?.videoUrl ?? null;
}

export function getRealCartoonAdjacentIds(index: number): {
  prevId: string | null;
  nextId: string | null;
} {
  const dataset = loadDataset();
  const prevEp = index > 1 ? dataset.episodes[index - 2] : undefined;
  const nextEp = dataset.episodes[index];
  return {
    prevId: prevEp?.id ?? null,
    nextId: nextEp?.id ?? null,
  };
}
