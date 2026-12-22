import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getCompressedMtimeMs, readJsonCompressed } from "./compressedFs.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(__dirname, "..", "data", "movie-clips.json");

export type MovieGender = "male" | "female";
export type MovieGenre = "drama" | "action" | "comedy" | "scifi" | "animation";
export type MovieLevel = "A1" | "A2" | "B1" | "B2" | "C1";
export type MovieSourceType = "youtube" | "archive_mp4";

export interface MovieLine {
  speaker: string;
  en: string;
  ar: string;
  pron: string;
  startSec?: number;
  endSec?: number;
  noteAr?: string;
}

export interface MovieVocabItem {
  word: string;
  meaningAr: string;
  pron: string;
  exampleEn: string;
}

export interface MovieClipRecord {
  id: string;
  gender: MovieGender;
  sourceType?: MovieSourceType;
  movieId?: string;
  movieTitle: string;
  movieTitleAr: string;
  sceneTitle: string;
  sceneTitleAr: string;
  year: number;
  level: MovieLevel;
  genre: MovieGenre;
  genreAr: string;
  speaker: string;
  youtubeId: string;
  mp4Url?: string;
  posterUrl?: string;
  startSec?: number;
  endSec?: number;
  durationLabel: string;
  sceneContextAr: string;
  lines: MovieLine[];
  keyVocab: MovieVocabItem[];
}

export interface MovieClipSummary {
  id: string;
  gender: MovieGender;
  sourceType: MovieSourceType;
  movieId: string;
  movieTitle: string;
  movieTitleAr: string;
  sceneTitle: string;
  sceneTitleAr: string;
  year: number;
  level: MovieLevel;
  genre: MovieGenre;
  genreAr: string;
  speaker: string;
  youtubeId: string;
  posterUrl?: string;
  durationLabel: string;
  sceneContextAr: string;
  lineCount: number;
  vocabCount: number;
}

export interface MovieGroupMeta {
  movieId: string;
  titleAr: string;
  titleEn: string;
  count: number;
}

export interface MoviesListResponse {
  gender: MovieGender;
  totalInGender: number;
  totalFiltered: number;
  page: number;
  pageSize: number;
  totalPages: number;
  counts: {
    male: number;
    female: number;
  };
  movieGroups: MovieGroupMeta[];
  clips: MovieClipSummary[];
}

export interface MovieClipDetail extends MovieClipSummary {
  mp4Url?: string;
  startSec?: number;
  endSec?: number;
  lines: MovieLine[];
  keyVocab: MovieVocabItem[];
  prevId: string | null;
  nextId: string | null;
  positionInGender: number;
  totalInGender: number;
}

let cachedClips: MovieClipRecord[] = [];
let cachedMtimeMs = 0;
let clipById = new Map<string, MovieClipRecord>();
let byGenderCache: Record<MovieGender, MovieClipRecord[]> = { male: [], female: [] };
let groupsByGenderCache: Record<MovieGender, MovieGroupMeta[]> = { male: [], female: [] };

const arTranslationCache = new Map<string, string>();
const inFlightClipTranslations = new Map<string, Promise<void>>();

function loadAllClips(): MovieClipRecord[] {
  const mtimeMs = getCompressedMtimeMs(DATA_PATH);
  if (mtimeMs === null) return cachedClips;
  if (cachedClips.length > 0 && mtimeMs === cachedMtimeMs) {
    return cachedClips;
  }
  const parsed = readJsonCompressed<{ clips?: MovieClipRecord[] }>(DATA_PATH);
  if (!parsed) return cachedClips;
  cachedClips = Array.isArray(parsed.clips) ? parsed.clips : [];
  cachedMtimeMs = mtimeMs;
  clipById = new Map(cachedClips.map((c) => [c.id, c]));
  byGenderCache = {
    male: cachedClips.filter((c) => c.gender === "male"),
    female: cachedClips.filter((c) => c.gender === "female"),
  };

  for (const g of ["male", "female"] as const) {
    const map = new Map<string, MovieGroupMeta>();
    for (const c of byGenderCache[g]) {
      const mId = c.movieId || "hollywood-curated";
      const existing = map.get(mId);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(mId, {
          movieId: mId,
          titleAr: mId === "hollywood-curated" ? "مشاهد هوليوود الحديثة" : c.movieTitleAr,
          titleEn: mId === "hollywood-curated" ? "Hollywood Highlights" : c.movieTitle,
          count: 1,
        });
      }
    }
    groupsByGenderCache[g] = [...map.values()];
  }

  return cachedClips;
}

function toSummary(c: MovieClipRecord): MovieClipSummary {
  return {
    id: c.id,
    gender: c.gender,
    sourceType: c.sourceType || (c.youtubeId ? "youtube" : "archive_mp4"),
    movieId: c.movieId || "hollywood-curated",
    movieTitle: c.movieTitle,
    movieTitleAr: c.movieTitleAr,
    sceneTitle: c.sceneTitle,
    sceneTitleAr: c.sceneTitleAr,
    year: c.year,
    level: c.level,
    genre: c.genre,
    genreAr: c.genreAr,
    speaker: c.speaker,
    youtubeId: c.youtubeId,
    posterUrl: c.posterUrl,
    durationLabel: c.durationLabel,
    sceneContextAr: c.sceneContextAr,
    lineCount: c.lines.length,
    vocabCount: c.keyVocab.length,
  };
}

async function translateViaMyMemory(text: string): Promise<string> {
  try {
    const r = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|ar`,
      { signal: AbortSignal.timeout(5500) },
    );
    if (!r.ok) return text;
    const data = (await r.json()) as { responseData?: { translatedText?: string } };
    const out = data?.responseData?.translatedText?.trim();
    if (out && /[\u0600-\u06FF]/.test(out)) return out;
  } catch {
    // ignore
  }
  return text;
}

async function translateViaGemini(texts: string[]): Promise<string[] | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || texts.length === 0) return null;
  try {
    const { GoogleGenAI, Type } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey });
    const res = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite",
      contents: `Translate each English movie dialogue line or word below into natural, clear Arabic (same array order and exact length=${texts.length}):\n${JSON.stringify(texts)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
    });
    const parsed = JSON.parse(res.text || "[]") as unknown;
    if (Array.isArray(parsed) && parsed.length === texts.length) {
      return parsed.map((v, i) => (typeof v === "string" && v.trim() ? v.trim() : texts[i]));
    }
  } catch {
    // fallback below
  }
  return null;
}

async function translateStringsBatch(texts: string[]): Promise<string[]> {
  if (texts.length === 0) return [];

  // 1) Try Gemini Flash Lite if API key is present
  const gem = await translateViaGemini(texts);
  if (gem) return gem;

  // 2) Try Google Translate GTX
  const joined = texts.map((t) => t.replace(/\r?\n/g, " ")).join("\n");
  try {
    const r = await fetch(
      "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ar&dt=t",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams({ q: joined }),
        signal: AbortSignal.timeout(4500),
      },
    );
    if (r.ok) {
      const data = await r.json();
      const full = (data?.[0] || []).map((seg: string[]) => seg[0] || "").join("");
      const split = full.split(/\r?\n/);
      if (split.length === texts.length && /[\u0600-\u06FF]/.test(full)) {
        return split.map((line: string, i: number) => line.trim() || texts[i]);
      }
    }
  } catch {
    // fallback to MyMemory below
  }

  // 3) Reliable fallback: MyMemory API in parallel
  return Promise.all(texts.map((t) => translateViaMyMemory(t)));
}

async function ensureClipTranslated(clip: MovieClipRecord): Promise<void> {
  const needsLines: MovieLine[] = [];
  const needsVocab: MovieVocabItem[] = [];

  for (const line of clip.lines) {
    if (!line.ar || !/[\u0600-\u06FF]/.test(line.ar)) {
      const cached = arTranslationCache.get(line.en);
      if (cached) {
        line.ar = cached;
      } else {
        needsLines.push(line);
      }
    }
  }

  for (const v of clip.keyVocab) {
    if (!v.meaningAr || !/[\u0600-\u06FF]/.test(v.meaningAr)) {
      const cached = arTranslationCache.get(`w:${v.word.toLowerCase()}`);
      if (cached) {
        v.meaningAr = cached;
      } else {
        needsVocab.push(v);
      }
    }
  }

  if (needsLines.length === 0 && needsVocab.length === 0) return;

  const inflight = inFlightClipTranslations.get(clip.id);
  if (inflight) {
    await inflight;
    return;
  }

  const job = (async () => {
    const inputs = [...needsLines.map((l) => l.en), ...needsVocab.map((v) => v.word)];
    const translated = await translateStringsBatch(inputs);
    for (let i = 0; i < needsLines.length; i++) {
      const ar = translated[i] || needsLines[i].en;
      needsLines[i].ar = ar;
      if (/[\u0600-\u06FF]/.test(ar)) {
        arTranslationCache.set(needsLines[i].en, ar);
      }
    }
    const offset = needsLines.length;
    for (let j = 0; j < needsVocab.length; j++) {
      const ar = translated[offset + j] || needsVocab[j].word;
      needsVocab[j].meaningAr = ar;
      if (/[\u0600-\u06FF]/.test(ar)) {
        arTranslationCache.set(`w:${needsVocab[j].word.toLowerCase()}`, ar);
      }
    }
  })();

  inFlightClipTranslations.set(clip.id, job);
  try {
    await job;
  } finally {
    inFlightClipTranslations.delete(clip.id);
  }
}

export function getMoviesList(params: {
  gender: MovieGender;
  movieId?: string;
  level?: string;
  genre?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): MoviesListResponse {
  loadAllClips();
  const byGender = byGenderCache[params.gender];
  const movieIdFilter = (params.movieId || "all").trim();
  const levelFilter = (params.level || "all").trim().toUpperCase();
  const genreFilter = (params.genre || "all").trim().toLowerCase();
  const q = (params.search || "").trim().toLowerCase();
  const pageSize = Math.min(48, Math.max(6, params.pageSize ?? 24));
  const rawPage = Math.max(0, params.page ?? 0);

  const filtered = byGender.filter((c) => {
    if (movieIdFilter !== "all" && (c.movieId || "hollywood-curated") !== movieIdFilter) {
      return false;
    }
    if (levelFilter !== "ALL") {
      if (levelFilter === "BEGINNER") {
        if (c.level !== "A1" && c.level !== "A2") return false;
      } else if (levelFilter === "INTERMEDIATE") {
        if (c.level !== "B1") return false;
      } else if (levelFilter === "ADVANCED") {
        if (c.level !== "B2" && c.level !== "C1") return false;
      } else if (c.level.toUpperCase() !== levelFilter) {
        return false;
      }
    }
    if (genreFilter !== "all" && c.genre !== genreFilter) {
      return false;
    }
    if (q) {
      const haystack = [
        c.movieTitle,
        c.movieTitleAr,
        c.sceneTitle,
        c.sceneTitleAr,
        c.speaker,
        c.genreAr,
        c.lines[0]?.en ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const totalFiltered = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const page = Math.min(rawPage, totalPages - 1);
  const paged = filtered.slice(page * pageSize, (page + 1) * pageSize);

  return {
    gender: params.gender,
    totalInGender: byGender.length,
    totalFiltered,
    page,
    pageSize,
    totalPages,
    counts: {
      male: byGenderCache.male.length,
      female: byGenderCache.female.length,
    },
    movieGroups: groupsByGenderCache[params.gender],
    clips: paged.map(toSummary),
  };
}

export async function getMovieClipById(id: string): Promise<MovieClipDetail | null> {
  loadAllClips();
  const clip = clipById.get(id);
  if (!clip) return null;

  await ensureClipTranslated(clip);

  // Navigation stays strictly inside the same gender section
  const sameGender = byGenderCache[clip.gender];
  const idx = sameGender.findIndex((c) => c.id === id);
  const prevId = idx > 0 ? sameGender[idx - 1].id : null;
  const nextId = idx >= 0 && idx < sameGender.length - 1 ? sameGender[idx + 1].id : null;

  return {
    ...toSummary(clip),
    mp4Url: clip.mp4Url,
    startSec: clip.startSec,
    endSec: clip.endSec,
    lines: clip.lines,
    keyVocab: clip.keyVocab,
    prevId,
    nextId,
    positionInGender: idx + 1,
    totalInGender: sameGender.length,
  };
}

export function getMovieStreamUrlById(id: string): string | null {
  loadAllClips();
  return clipById.get(id)?.mp4Url ?? null;
}
