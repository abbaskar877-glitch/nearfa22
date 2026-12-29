import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsCompressed, getCompressedMtimeMs, readJsonCompressed } from "./compressedFs.ts";
import {
  applyTranscriptToEpisode,
  getCachedCartoonTranscript,
} from "./cartoonTranscriptService.ts";
import {
  computePhoneticForText,
  normalizeTargetLang,
} from "./targetLangService.ts";
import { isLatinPhoneticLang } from "../src/lib/latinPhoneticRules.ts";
import {
  buildFallbackSceneSeeds,
  buildTimedFallbackCues,
} from "../src/lib/cartoonDialogueFallback.ts";
import type {
  RealCartoonCue,
  RealCartoonEpisodeFull,
  RealCartoonEpisodeSummary,
  RealCartoonSeriesMeta,
  RealCartoonsListResponse,
} from "../src/lib/cartoons.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data", "foreign-cartoons");
const MANIFEST_PATH = path.join(DATA_DIR, "manifest.json");

export interface RealCartoonLanguageStat {
  lang: string;
  videos: number;
  scenes: number;
  seriesCount: number;
}

interface CartoonsManifest {
  generatedAt: string;
  totalLanguages: number;
  totalVideos: number;
  totalScenes: number;
  languages: RealCartoonLanguageStat[];
}

interface ForeignCartoonsDataset {
  lang: string;
  generatedAt: string;
  totalEpisodes: number;
  totalClips: number;
  levelCounts: [number, number, number, number];
  series: RealCartoonSeriesMeta[];
  episodes: RealCartoonEpisodeFull[];
}

interface LoadedDataset {
  mtimeMs: number;
  dataset: ForeignCartoonsDataset;
  summaries: RealCartoonEpisodeSummary[];
  episodeById: Map<string, number>;
}

const datasetCache = new Map<string, LoadedDataset>();
const cueArCache = new Map<string, string>();
const inFlightTranslations = new Map<string, Promise<void>>();

let manifestCache: { mtimeMs: number; data: CartoonsManifest } | null = null;

function loadManifest(): CartoonsManifest | null {
  const mtimeMs = getCompressedMtimeMs(MANIFEST_PATH);
  if (mtimeMs === null) return null;
  try {
    if (manifestCache && manifestCache.mtimeMs === mtimeMs) {
      return manifestCache.data;
    }
    const parsed = readJsonCompressed<CartoonsManifest>(MANIFEST_PATH);
    if (parsed && Array.isArray(parsed.languages)) {
      manifestCache = { mtimeMs, data: parsed };
      return parsed;
    }
  } catch {
    // ignore
  }
  return manifestCache?.data ?? null;
}

export function getAvailableRealCartoonLanguages(): RealCartoonLanguageStat[] {
  const manifest = loadManifest();
  if (!manifest) return [];
  const list = [...manifest.languages];
  const enEntry = list.find((item) => item.lang === "en");
  if (enEntry && !list.some((item) => item.lang === "en-gb")) {
    list.splice(1, 0, { ...enEntry, lang: "en-gb" });
  }
  return list;
}

export function hasForeignCartoonsForLang(rawLang: string): boolean {
  const lang = normalizeTargetLang(rawLang);
  if (!lang || lang === "en" || lang === "en-gb") return false;
  const filePath = path.join(DATA_DIR, `${lang}.json`);
  return existsCompressed(filePath);
}

export function getRawForeignCartoonsDataset(rawLang: string): ForeignCartoonsDataset | null {
  const lang = normalizeTargetLang(rawLang);
  if (!lang || lang === "en" || lang === "en-gb") return null;
  const loaded = loadDataset(lang);
  return loaded.dataset.episodes.length > 0 ? loaded.dataset : null;
}

function loadDataset(rawLang: string): LoadedDataset {
  const lang = normalizeTargetLang(rawLang);
  const filePath = path.join(DATA_DIR, `${lang}.json`);
  const mtimeMs = getCompressedMtimeMs(filePath);
  if (mtimeMs === null) {
    return {
      mtimeMs: 0,
      dataset: {
        lang,
        generatedAt: "",
        totalEpisodes: 0,
        totalClips: 0,
        levelCounts: [0, 0, 0, 0],
        series: [],
        episodes: [],
      },
      summaries: [],
      episodeById: new Map(),
    };
  }

  const existing = datasetCache.get(lang);
  if (existing && existing.mtimeMs === mtimeMs) {
    return existing;
  }

  const parsed = readJsonCompressed<ForeignCartoonsDataset>(filePath);
  if (!parsed) {
    return (
      existing ?? {
        mtimeMs: 0,
        dataset: {
          lang,
          generatedAt: "",
          totalEpisodes: 0,
          totalClips: 0,
          levelCounts: [0, 0, 0, 0],
          series: [],
          episodes: [],
        },
        summaries: [],
        episodeById: new Map(),
      }
    );
  }

  const summaries = (parsed.episodes ?? []).map(
    ({ parts: _parts, prevId: _p, nextId: _n, ...summary }) => summary,
  );
  const episodeById = new Map<string, number>();
  (parsed.episodes ?? []).forEach((ep, idx) => episodeById.set(ep.id, idx));

  const loaded: LoadedDataset = {
    mtimeMs,
    dataset: parsed,
    summaries,
    episodeById,
  };
  datasetCache.set(lang, loaded);
  return loaded;
}

async function translateForeignLinesBatch(
  lines: string[],
  sourceLang: string,
  targetLang: string,
): Promise<string[]> {
  if (lines.length === 0) return [];
  const joined = lines.map((line) => line.replace(/\r?\n/g, " ")).join("\n");
  const sl = sourceLang === "yue" ? "zh-TW" : sourceLang;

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
    const r = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(targetLang)}&dt=t`,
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
      const left = await translateForeignLinesBatch(lines.slice(0, mid), sourceLang, targetLang);
      const right = await translateForeignLinesBatch(lines.slice(mid), sourceLang, targetLang);
      return [...left, ...right];
    }
    return [translatedFull.trim() || lines[0]];
  } catch {
    return lines;
  }
}

async function ensurePreloadedSrtTranslated(
  ep: RealCartoonEpisodeFull,
  lang: string,
): Promise<void> {
  const isArabic = lang === "ar";
  const targetLang = isArabic ? "en" : "ar";
  const missing: Array<{ line: { en: string; ar: string } }> = [];

  for (const part of ep.parts) {
    for (const line of part.lines) {
      const hasTranslation = isArabic
        ? Boolean(line.ar && /[a-zA-Z]/.test(line.ar))
        : Boolean(line.ar && /[\u0600-\u06FF]/.test(line.ar));
      if (!hasTranslation && line.en) {
        const key = `${lang}:${targetLang}:${line.en}`;
        const cached = cueArCache.get(key);
        if (cached) {
          line.ar = cached;
        } else {
          missing.push({ line });
        }
      }
    }
  }
  if (missing.length === 0) return;

  const flightKey = `${lang}::${ep.id}`;
  const existing = inFlightTranslations.get(flightKey);
  if (existing) {
    await existing;
    return;
  }

  const job = (async () => {
    const CHUNK = 40;
    for (let i = 0; i < missing.length; i += CHUNK) {
      const slice = missing.slice(i, i + CHUNK);
      const translated = await translateForeignLinesBatch(
        slice.map((r) => r.line.en),
        lang,
        targetLang,
      );
      for (let k = 0; k < slice.length; k++) {
        const val = translated[k] || "";
        if (val) {
          slice[k].line.ar = val;
          cueArCache.set(`${lang}:${targetLang}:${slice[k].line.en}`, val);
        }
      }
    }
  })();

  inFlightTranslations.set(flightKey, job);
  try {
    await job;
  } finally {
    inFlightTranslations.delete(flightKey);
  }
}

export async function getForeignCartoonsList(
  rawLang: string,
  opts: {
    series?: string;
    level?: number;
    search?: string;
    page?: number;
    pageSize?: number;
  },
): Promise<RealCartoonsListResponse> {
  const lang = normalizeTargetLang(rawLang);
  const { dataset, summaries } = loadDataset(lang);
  const seriesFilter = (opts.series ?? "all").trim();
  const level = typeof opts.level === "number" ? opts.level : -1;
  const search = (opts.search ?? "").trim().toLowerCase();
  const page = Math.max(0, opts.page ?? 0);
  const pageSize = Math.min(40, Math.max(6, opts.pageSize ?? 10));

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
        ep.arabicTitle.toLowerCase().includes(search) ||
        ep.seriesAr.toLowerCase().includes(search) ||
        ep.seriesEn.toLowerCase().includes(search),
    );
  }

  const levelCounts: [number, number, number, number] =
    seriesFilter === "all" && !search
      ? dataset.levelCounts
      : ([0, 1, 2, 3].map(
          (lvl) => pool.filter((ep) => ep.level === lvl).length,
        ) as [number, number, number, number]);

  if (level >= 0 && level <= 3) {
    pool = pool.filter((ep) => ep.level === level);
  }

  const total = pool.length;
  const items = pool.slice(page * pageSize, (page + 1) * pageSize);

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

export function getAllForeignCartoonSummaries(rawLang: string): {
  series: RealCartoonSeriesMeta[];
  totalEpisodes: number;
  totalClips: number;
  summaries: RealCartoonEpisodeSummary[];
} {
  const { dataset, summaries } = loadDataset(rawLang);
  return {
    series: dataset.series,
    totalEpisodes: dataset.totalEpisodes,
    totalClips: dataset.totalClips,
    summaries,
  };
}

export async function getForeignCartoonEpisodeById(
  rawLang: string,
  rawId: string,
): Promise<RealCartoonEpisodeFull | null> {
  if (rawId.includes("-conv-")) return null;
  const lang = normalizeTargetLang(rawLang);
  const { dataset, episodeById } = loadDataset(lang);
  const episodes = dataset.episodes;
  if (episodes.length === 0) return null;

  let idx = episodeById.get(rawId) ?? -1;
  if (idx === -1) {
    const numMatch = rawId.match(/(\d+)/);
    if (numMatch) {
      const parsedNum = parseInt(numMatch[1], 10);
      if (Number.isFinite(parsedNum) && parsedNum > 0 && parsedNum <= episodes.length) {
        idx = parsedNum - 1;
      }
    }
  }
  if (idx < 0 || idx >= episodes.length) return null;

  const ep = episodes[idx];
  const prevId = idx > 0 ? episodes[idx - 1].id : null;
  const nextId = idx + 1 < episodes.length ? episodes[idx + 1].id : null;

  const cachedTranscript = getCachedCartoonTranscript(lang, ep.id);
  const baseEp: RealCartoonEpisodeFull = cachedTranscript
    ? applyTranscriptToEpisode(ep, cachedTranscript)
    : {
        ...ep,
        nativeAudioMatchesLang: true,
        parts: ep.parts.map((part) => ({
          ...part,
          hasSynthesizedLines: false,
          lines: Array.isArray(part.lines) ? part.lines.map((l) => ({ ...l })) : [],
        })),
      };

  // Enrich cached cues missing valid phonetics (e.g., ja-0001/ja-0002 empty or kana pron)
  const isCjkLatin = isLatinPhoneticLang(lang);
  const targetLang = normalizeTargetLang(lang);
  for (const part of baseEp.parts) {
    if (!Array.isArray(part.lines) || part.lines.length === 0) continue;
    for (const cue of part.lines) {
      if (lang === "ar") continue;
      const badCjkPron =
        isCjkLatin &&
        (!cue.pron ||
          !cue.pron.trim() ||
          /[\u0600-\u06FF\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(cue.pron));
      if (badCjkPron && cue.en) {
        cue.pron = await computePhoneticForText(targetLang, cue.en).catch(() => cue.pron || "");
      }
    }
  }

  // Guarantee every scene part has interactive translated lines + phonetics immediately (upgradable by live Gemini transcription)
  const emptyParts = baseEp.parts.filter((p) => !Array.isArray(p.lines) || p.lines.length === 0);
  if (emptyParts.length > 0) {
    const baseLang = lang.split("-")[0].toLowerCase();
    const needsBatchEn = new Set<string>();
    for (const p of emptyParts) {
      const seeds = buildFallbackSceneSeeds(baseEp.index, p.partNumber);
      for (const s of seeds) {
        if (lang !== "ar" && !s.presets?.[baseLang] && !s.presets?.[lang]) {
          needsBatchEn.add(s.en);
        }
      }
    }
    const trByEn = new Map<string, string>();
    if (needsBatchEn.size > 0 && lang !== "en" && lang !== "en-gb") {
      const enArr = [...needsBatchEn];
      const trArr = await translateForeignLinesBatch(enArr, "en", lang === "zh" ? "zh-CN" : lang);
      enArr.forEach((en, i) => {
        if (trArr[i] && trArr[i].trim() && trArr[i].trim() !== en) {
          trByEn.set(en, trArr[i].trim());
        }
      });
    }
    for (const p of baseEp.parts) {
      if (Array.isArray(p.lines) && p.lines.length > 0) continue;
      const cues: RealCartoonCue[] = buildTimedFallbackCues({
        episodeIndex: baseEp.index,
        partNumber: p.partNumber,
        startSec: p.startSec,
        endSec: p.endSec,
        lang,
        uiLang: "ar",
        translateLine: (en) => {
          const hit = trByEn.get(en);
          return hit ? { text: hit } : null;
        },
      });
      if (lang !== "ar") {
        for (const c of cues) {
          if (!c.pron || (isCjkLatin && /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(c.pron))) {
            c.pron = await computePhoneticForText(targetLang, c.en).catch(() => c.pron || "");
          }
        }
      }
      p.lines = cues;
      p.hasSynthesizedLines = true;
    }
  }

  if (baseEp.parts.some((p) => p.lines.length > 0)) {
    await ensurePreloadedSrtTranslated(baseEp, lang);
  }

  return {
    ...baseEp,
    nativeAudioMatchesLang: true,
    prevId,
    nextId,
  };
}

export function getForeignCartoonVideoUrlById(
  rawId: string,
  rawLang?: string,
): string | null {
  if (rawLang) {
    const norm = normalizeTargetLang(rawLang);
    if (hasForeignCartoonsForLang(norm)) {
      const { dataset, episodeById } = loadDataset(norm);
      const idx = episodeById.get(rawId);
      if (idx !== undefined) return dataset.episodes[idx]?.videoUrl ?? null;
    }
  }

  const prefix = normalizeTargetLang(rawId.split("-")[0] ?? "");
  if (hasForeignCartoonsForLang(prefix)) {
    const { dataset, episodeById } = loadDataset(prefix);
    const idx = episodeById.get(rawId);
    if (idx !== undefined) return dataset.episodes[idx]?.videoUrl ?? null;
  }

  const manifest = loadManifest();
  if (manifest) {
    for (const entry of manifest.languages) {
      if (entry.lang === "en" || entry.lang === "en-gb") continue;
      const { dataset, episodeById } = loadDataset(entry.lang);
      const idx = episodeById.get(rawId);
      if (idx !== undefined) return dataset.episodes[idx]?.videoUrl ?? null;
    }
  }
  return null;
}
