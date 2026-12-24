import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { readJsonCompressed, writeJsonCompressed } from "./compressedFs.ts";
import { normalizeTargetLang } from "./targetLangService.ts";
import type {
  RealCartoonClipPart,
  RealCartoonCue,
  RealCartoonEpisodeFull,
} from "../src/lib/cartoons.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_ROOT = path.join(__dirname, "..", "data", "lang-cache");

const LANG_ENGLISH_NAMES: Record<string, string> = {
  en: "English",
  "en-gb": "British English",
  ar: "Arabic",
  es: "Spanish",
  fr: "French",
  de: "German",
  ja: "Japanese",
  ko: "Korean",
  zh: "Mandarin Chinese",
  yue: "Cantonese",
  ru: "Russian",
  tr: "Turkish",
  it: "Italian",
  pt: "Portuguese",
  hi: "Hindi",
  id: "Indonesian",
  ms: "Malay",
  pl: "Polish",
  nl: "Dutch",
  sv: "Swedish",
  fi: "Finnish",
  no: "Norwegian",
  da: "Danish",
  el: "Greek",
  hu: "Hungarian",
  cs: "Czech",
  ro: "Romanian",
  uk: "Ukrainian",
  vi: "Vietnamese",
  tl: "Tagalog",
  sr: "Serbian",
  bg: "Bulgarian",
  sk: "Slovak",
  th: "Thai",
  fa: "Persian (Farsi)",
};

export interface CachedCartoonTranscript {
  episodeId: string;
  lang: string;
  createdAt: string;
  parts: Array<{
    partNumber: number;
    lines: RealCartoonCue[];
  }>;
}

const memCache = new Map<string, CachedCartoonTranscript>();
const inFlight = new Map<string, Promise<RealCartoonEpisodeFull>>();
const MAX_MEM_CACHE = 400;

function sanitizeSegment(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "item";
}

function transcriptFilePath(lang: string, episodeId: string): string {
  const safeLang = sanitizeSegment(normalizeTargetLang(lang));
  const safeId = sanitizeSegment(episodeId);
  return path.join(CACHE_ROOT, safeLang, "cartoon-transcripts", `${safeId}.json`);
}

function rememberTranscript(key: string, value: CachedCartoonTranscript): void {
  if (memCache.size >= MAX_MEM_CACHE) {
    const oldestKey = memCache.keys().next().value;
    if (oldestKey) memCache.delete(oldestKey);
  }
  memCache.set(key, value);
}

export function getCachedCartoonTranscript(
  lang: string,
  episodeId: string,
): CachedCartoonTranscript | null {
  const normLang = normalizeTargetLang(lang);
  const key = `${normLang}::${episodeId}`;
  const mem = memCache.get(key);
  if (mem) return mem;

  const disk = readJsonCompressed<CachedCartoonTranscript>(transcriptFilePath(normLang, episodeId));
  if (disk && Array.isArray(disk.parts)) {
    rememberTranscript(key, disk);
    return disk;
  }
  return null;
}

export function applyTranscriptToEpisode(
  episode: RealCartoonEpisodeFull,
  transcript: CachedCartoonTranscript,
): RealCartoonEpisodeFull {
  const byPart = new Map<number, RealCartoonCue[]>();
  for (const p of transcript.parts) {
    if (Array.isArray(p.lines) && p.lines.length > 0) {
      byPart.set(p.partNumber, p.lines);
    }
  }
  if (byPart.size === 0) {
    return { ...episode, nativeAudioMatchesLang: true };
  }

  const parts: RealCartoonClipPart[] = episode.parts.map((part) => {
    const existing = Array.isArray(part.lines) ? part.lines : [];
    const cached = byPart.get(part.partNumber);
    const chosen = existing.length > 0 ? existing : (cached ?? []);
    return {
      ...part,
      hasSynthesizedLines: false,
      lines: chosen,
    };
  });

  return {
    ...episode,
    nativeAudioMatchesLang: true,
    parts,
  };
}

function extractEpisodeAudioSliceMp3(
  videoUrl: string,
  startSec: number,
  durationSec: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const safeStart = Math.max(0, Math.floor(startSec));
    const safeDur = Math.min(310, Math.max(20, Math.ceil(durationSec)));
    const args = [
      "-hide_banner",
      "-loglevel",
      "error",
      "-user_agent",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "-headers",
      "Referer: https://archive.org/\r\n",
      "-ss",
      String(safeStart),
      "-i",
      videoUrl,
      "-t",
      String(safeDur),
      "-vn",
      "-ac",
      "1",
      "-ar",
      "16000",
      "-b:a",
      "32k",
      "-f",
      "mp3",
      "pipe:1",
    ];

    const proc = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"] });
    const chunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    let totalBytes = 0;
    const MAX_BYTES = 6 * 1024 * 1024;
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try {
          proc.kill("SIGKILL");
        } catch {
          // ignore
        }
        reject(new Error("AUDIO_EXTRACT_TIMEOUT"));
      }
    }, 50_000);

    proc.stdout.on("data", (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes <= MAX_BYTES) {
        chunks.push(chunk);
      } else if (!settled) {
        settled = true;
        clearTimeout(timer);
        try {
          proc.kill("SIGKILL");
        } catch {
          // ignore
        }
        resolve(Buffer.concat(chunks));
      }
    });

    proc.stderr.on("data", (chunk: Buffer) => {
      if (errChunks.length < 16) errChunks.push(chunk);
    });

    proc.on("error", (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });

    proc.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const buf = Buffer.concat(chunks);
      if (code === 0 && buf.length >= 1024) {
        resolve(buf);
      } else {
        const stderr = Buffer.concat(errChunks).toString("utf8").trim().slice(0, 240);
        reject(new Error(`FFMPEG_FAILED_${code ?? "null"}: ${stderr}`));
      }
    });
  });
}

interface RawGeminiCue {
  startOffsetSec?: number;
  endOffsetSec?: number;
  text?: string;
  translation?: string;
  pronunciation?: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function distributeCuesIntoParts(
  parts: RealCartoonClipPart[],
  cues: RealCartoonCue[],
): Array<{ partNumber: number; lines: RealCartoonCue[] }> {
  const buckets = new Map<number, RealCartoonCue[]>();
  for (const part of parts) {
    buckets.set(part.partNumber, []);
  }

  for (const cue of cues) {
    const mid = (cue.startSec + cue.endSec) / 2;
    let targetPart = parts.find((p) => mid >= p.startSec && mid < p.endSec);
    if (!targetPart) {
      let bestDist = Infinity;
      for (const p of parts) {
        const pMid = (p.startSec + p.endSec) / 2;
        const dist = Math.abs(mid - pMid);
        if (dist < bestDist) {
          bestDist = dist;
          targetPart = p;
        }
      }
    }
    if (targetPart) {
      const clampedStart = Number(
        Math.max(targetPart.startSec, Math.min(targetPart.endSec - 0.2, cue.startSec)).toFixed(2),
      );
      const clampedEnd = Number(
        Math.max(clampedStart + 0.35, Math.min(targetPart.endSec, cue.endSec)).toFixed(2),
      );
      buckets.get(targetPart.partNumber)!.push({
        ...cue,
        startSec: clampedStart,
        endSec: clampedEnd,
      });
    }
  }

  return parts.map((p) => ({
    partNumber: p.partNumber,
    lines: (buckets.get(p.partNumber) ?? []).sort((a, b) => a.startSec - b.startSec),
  }));
}

export async function transcribeCartoonEpisodeAudio(opts: {
  episode: RealCartoonEpisodeFull;
  lang: string;
}): Promise<RealCartoonEpisodeFull> {
  const { episode } = opts;
  const normLang = normalizeTargetLang(opts.lang);
  const existingLinesCount = episode.parts.reduce(
    (sum, p) => sum + (Array.isArray(p.lines) ? p.lines.length : 0),
    0,
  );
  if (existingLinesCount > 0) {
    return { ...episode, nativeAudioMatchesLang: true };
  }

  const cached = getCachedCartoonTranscript(normLang, episode.id);
  if (cached && cached.parts.some((p) => p.lines.length > 0)) {
    return applyTranscriptToEpisode(episode, cached);
  }

  const key = `${normLang}::${episode.id}`;
  const pending = inFlight.get(key);
  if (pending) return pending;

  const job = (async (): Promise<RealCartoonEpisodeFull> => {
    const ai = getGeminiClient();
    if (!ai) {
      throw new Error("TRANSCRIBE_API_KEY_MISSING");
    }

    const parts = Array.isArray(episode.parts) ? episode.parts : [];
    const minStart = parts.length > 0 ? Math.min(...parts.map((p) => Number(p.startSec) || 0)) : 0;
    const maxEnd =
      parts.length > 0
        ? Math.max(...parts.map((p) => Number(p.endSec) || minStart + (p.durationSec || 60)))
        : minStart + Math.max(60, episode.totalClipDurationSec || 180);
    const clipDurSec = Math.min(305, Math.max(30, Math.round(maxEnd - minStart)));

    const audioBuffer = await extractEpisodeAudioSliceMp3(episode.videoUrl, minStart, clipDurSec);
    const langName = LANG_ENGLISH_NAMES[normLang] ?? normLang;
    const isArabicTarget = normLang === "ar";
    const translationTarget = isArabicTarget ? "natural English" : "natural Arabic";
    const pronInstruction = isArabicTarget
      ? "Set pronunciation to an empty string."
      : "Provide a short, clear pronunciation reading in Arabic script (or empty string if redundant).";

    const prompt = [
      `You are an accurate subtitle transcriber for language learners.`,
      `Listen carefully to this ${clipDurSec}-second cartoon audio clip spoken in ${langName}.`,
      `Transcribe ONLY the real spoken dialogue lines with accurate timestamps in seconds relative to the start of this audio clip (0 to ${clipDurSec}).`,
      `Skip pure music, sound effects, and silent pauses. Never invent dialogue that is not spoken.`,
      `Keep each subtitle line natural and concise (1 short sentence or phrase per cue, up to ~45 cues across the clip).`,
      `For each cue return:`,
      `- startOffsetSec: start time in seconds from 0`,
      `- endOffsetSec: end time in seconds (must be > startOffsetSec and <= ${clipDurSec})`,
      `- text: exact spoken dialogue in ${langName}`,
      `- translation: accurate ${translationTarget} translation of the dialogue`,
      `- pronunciation: ${pronInstruction}`,
    ].join("\n");

    const modelCandidates = ["gemini-2.5-flash", "gemini-4-hydrogen", "gemini-3.1-flash-lite"];
    let rawText = "";
    let lastErr: unknown = null;
    for (const modelName of modelCandidates) {
      try {
        const reqConfig: Record<string, unknown> = {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              cues: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    startOffsetSec: { type: Type.NUMBER },
                    endOffsetSec: { type: Type.NUMBER },
                    text: { type: Type.STRING },
                    translation: { type: Type.STRING },
                    pronunciation: { type: Type.STRING },
                  },
                  required: ["startOffsetSec", "endOffsetSec", "text", "translation"],
                },
              },
            },
            required: ["cues"],
          },
        };
        if (modelName === "gemini-4-hydrogen") {
          reqConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
        const response = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              inlineData: {
                mimeType: "audio/mp3",
                data: audioBuffer.toString("base64"),
              },
            },
            { text: prompt },
          ],
          config: reqConfig,
        });
        const candidate = (response.text ?? "").trim();
        if (candidate) {
          rawText = candidate;
          break;
        }
      } catch (err) {
        lastErr = err;
      }
    }
    if (!rawText) {
      if (lastErr) throw lastErr;
      throw new Error("EMPTY_TRANSCRIPT_RESPONSE");
    }

    let parsed: { cues?: RawGeminiCue[] };
    try {
      parsed = JSON.parse(rawText) as { cues?: RawGeminiCue[] };
    } catch {
      throw new Error("INVALID_TRANSCRIPT_JSON");
    }

    const rawCues = Array.isArray(parsed.cues) ? parsed.cues : [];
    const normalizedCues: RealCartoonCue[] = [];
    for (let i = 0; i < rawCues.length; i++) {
      const c = rawCues[i];
      const text = typeof c.text === "string" ? c.text.replace(/\s+/g, " ").trim() : "";
      if (!text) continue;
      const translation =
        typeof c.translation === "string" ? c.translation.replace(/\s+/g, " ").trim() : "";
      const pron =
        typeof c.pronunciation === "string" ? c.pronunciation.replace(/\s+/g, " ").trim() : "";
      const relStart = Number.isFinite(c.startOffsetSec)
        ? Math.max(0, Math.min(clipDurSec - 0.5, Number(c.startOffsetSec)))
        : 0;
      const relEnd = Number.isFinite(c.endOffsetSec)
        ? Math.max(relStart + 0.6, Math.min(clipDurSec, Number(c.endOffsetSec)))
        : Math.min(clipDurSec, relStart + 3);
      normalizedCues.push({
        startSec: Number((minStart + relStart).toFixed(2)),
        endSec: Number((minStart + relEnd).toFixed(2)),
        en: text,
        ar: translation,
        pron: isArabicTarget ? "" : pron,
        speaker: i % 2 === 0 ? "a" : "b",
      });
    }

    normalizedCues.sort((a, b) => a.startSec - b.startSec);

    const transcript: CachedCartoonTranscript = {
      episodeId: episode.id,
      lang: normLang,
      createdAt: new Date().toISOString(),
      parts: distributeCuesIntoParts(parts, normalizedCues),
    };

    if (normalizedCues.length > 0) {
      rememberTranscript(key, transcript);
      try {
        writeJsonCompressed(transcriptFilePath(normLang, episode.id), transcript, 5);
      } catch {
        // ignore cache write failure
      }
    }

    return applyTranscriptToEpisode(episode, transcript);
  })();

  inFlight.set(key, job);
  try {
    return await job;
  } finally {
    inFlight.delete(key);
  }
}
