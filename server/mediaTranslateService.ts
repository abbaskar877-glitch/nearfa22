import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { PDFDocument } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import {
  assertSafeExternalUrl,
  isBlockedHostnameSyntax,
  safeExternalFetch,
} from "./security.ts";

export const MAX_TRANSLATE_FILE_BYTES = 1536 * 1024 * 1024; // 1.5 GB
export const FREE_TRANSLATE_MAX_PAGES = 30;
const LOGICAL_PAGE_CHARS = 2400;
const INLINE_DATA_THRESHOLD_BYTES = 8 * 1024 * 1024; // 8 MB
const FILE_POLL_INTERVAL_MS = 1500;
const FILE_POLL_MAX_ATTEMPTS = 80;
const TEXT_CHUNK_CHAR_LIMIT = 4500;
const SCANNED_PDF_PAGES_PER_BATCH = 3;

export interface PageRangeOptions {
  pageStart?: number;
  pageEnd?: number;
  maxPages?: number;
}

export interface DocumentInspectionResult {
  fileName: string;
  fileType: "pdf" | "docx" | "text" | "image" | "video" | "audio";
  totalPages: number;
  maxFreePages: number;
  supportsPageRange: boolean;
  isScannedPdf?: boolean;
  previewSnippet?: string;
}

export interface TranslationSegment {
  label: string;
  source: string;
  translation: string;
}

export interface TranslationResult {
  detectedLanguage: string;
  title: string;
  translatedText: string;
  segments: TranslationSegment[];
  pageMeta?: {
    totalPages: number;
    startPage: number;
    endPage: number;
    maxFreePages: number;
  };
}

export interface TranslateProgressEvent {
  percent: number;
  label: string;
  totalChunks?: number;
  completedChunks?: number;
  mediaDurationSec?: number;
  partialSegments?: TranslationSegment[];
}

export type ProgressCallback = (event: TranslateProgressEvent) => void;

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    const err = new Error("تم إلغاء الترجمة.") as Error & { status?: number; name: string };
    err.name = "AbortError";
    err.status = 499;
    throw err;
  }
}

const LANGUAGE_LABELS: Record<string, string> = {
  auto: "Auto-detect source language",
  ar: "Arabic (العربية الفصحى السلسة والواضحة)",
  en: "English (American English)",
  "en-gb": "British English (UK English)",
  fr: "French (Français)",
  es: "Spanish (Español)",
  de: "German (Deutsch)",
  tr: "Turkish (Türkçe)",
  fa: "Persian / Farsi (فارسی)",
  ja: "Japanese (日本語)",
  zh: "Simplified Chinese (中文)",
  ko: "Korean (한국어)",
  ru: "Russian (Русский)",
  it: "Italian (Italiano)",
  hi: "Hindi (हिन्दी)",
  bn: "Bengali (বাংলা)",
  pt: "Portuguese (Português)",
  ur: "Urdu (اردو)",
  id: "Indonesian (Bahasa Indonesia)",
  pcm: "Nigerian Pidgin",
  mr: "Marathi (मराठी)",
  te: "Telugu (తెలుగు)",
  ta: "Tamil (தமிழ்)",
  yue: "Cantonese (粵語)",
  vi: "Vietnamese (Tiếng Việt)",
  sw: "Swahili (Kiswahili)",
  tl: "Tagalog (Filipino)",
};

const LANG_CODE_TO_AR: Record<string, string> = {
  ar: "العربية",
  en: "الإنجليزية",
  "en-gb": "الإنجليزية البريطانية",
  fr: "الفرنسية",
  es: "الإسبانية",
  de: "الألمانية",
  tr: "التركية",
  fa: "الفارسية",
  ja: "اليابانية",
  zh: "الصينية",
  "zh-cn": "الصينية",
  "zh-tw": "الصينية التقليدية",
  ko: "الكورية",
  ru: "الروسية",
  it: "الإيطالية",
  hi: "الهندية",
  bn: "البنغالية",
  pt: "البرتغالية",
  ur: "الأردية",
  id: "الإندونيسية",
  mr: "الماراثية",
  te: "التيلوغوية",
  ta: "التاميلية",
  vi: "الفيتنامية",
  sw: "السواحيلية",
  tl: "التاغالوغية",
  fil: "التاغالوغية",
};

const EXT_TO_MIME: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  bmp: "image/bmp",
  mp4: "video/mp4",
  m4v: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  mpeg: "video/mpeg",
  mpg: "video/mpeg",
  "3gp": "video/3gpp",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  flac: "audio/flac",
  txt: "text/plain",
  srt: "text/plain",
  vtt: "text/vtt",
  md: "text/markdown",
  csv: "text/csv",
  json: "application/json",
  html: "text/html",
  htm: "text/html",
  xml: "text/xml",
  log: "text/plain",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  doc: "application/msword",
};

const SUPPORTED_MEDIA_MIMES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
  "image/bmp",
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-matroska",
  "video/x-msvideo",
  "video/avi",
  "video/mpeg",
  "video/3gpp",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/m4a",
  "audio/aac",
  "audio/ogg",
  "audio/webm",
  "audio/flac",
]);

const TEXT_EXTENSIONS = new Set([
  "txt",
  "srt",
  "vtt",
  "md",
  "csv",
  "json",
  "html",
  "htm",
  "xml",
  "log",
]);

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = "";
let geminiCooldownUntil = 0;

function hasGeminiApiKey(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== "MY_GEMINI_API_KEY");
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "مفتاح Gemini API غير مهيأ على الخادم. يرجى إضافته من إعدادات الأسرار (Secrets).",
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedClient;
}

function getFileExtension(fileName: string): string {
  const clean = fileName.trim().toLowerCase();
  const idx = clean.lastIndexOf(".");
  if (idx <= 0 || idx === clean.length - 1) return "";
  return clean.slice(idx + 1);
}

function resolveMimeType(fileName: string, rawMime?: string): string {
  const ext = getFileExtension(fileName);
  const cleanedHeader = (rawMime ?? "").split(";")[0].trim().toLowerCase();
  if (ext && EXT_TO_MIME[ext]) {
    return EXT_TO_MIME[ext];
  }
  if (cleanedHeader && cleanedHeader !== "application/octet-stream") {
    if (cleanedHeader === "image/jpg") return "image/jpeg";
    if (cleanedHeader === "audio/x-wav" || cleanedHeader === "audio/wave") return "audio/wav";
    if (cleanedHeader === "audio/m4a" || cleanedHeader === "audio/x-m4a") return "audio/mp4";
    if (cleanedHeader === "audio/mp3") return "audio/mpeg";
    return cleanedHeader;
  }
  return "application/octet-stream";
}

function sanitizeCleanText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/```[a-zA-Z]*\n?/g, "")
    .replace(/```/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/__([^_\n]+)__/g, "$1")
    .replace(/\uFFFD+/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#([0-9]+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });
}

function extractTextFromDocxBuffer(buffer: Buffer): string {
  let eocdOffset = -1;
  const minOffset = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= minOffset; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  let docXml: string | null = null;

  if (eocdOffset !== -1) {
    const cdSize = buffer.readUInt32LE(eocdOffset + 12);
    const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
    let pos = cdOffset;
    const cdEnd = Math.min(buffer.length, cdOffset + cdSize);

    while (pos + 46 <= cdEnd && buffer.readUInt32LE(pos) === 0x02014b50) {
      const compressionMethod = buffer.readUInt16LE(pos + 10);
      const compressedSize = buffer.readUInt32LE(pos + 20);
      const fileNameLength = buffer.readUInt16LE(pos + 28);
      const extraLength = buffer.readUInt16LE(pos + 30);
      const commentLength = buffer.readUInt16LE(pos + 32);
      const localHeaderOffset = buffer.readUInt32LE(pos + 42);
      const entryName = buffer.toString("utf8", pos + 46, pos + 46 + fileNameLength);

      if (entryName === "word/document.xml" && localHeaderOffset + 30 <= buffer.length) {
        if (buffer.readUInt32LE(localHeaderOffset) === 0x04034b50) {
          const lhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
          const lhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
          const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
          const compressedSlice = buffer.subarray(dataStart, dataStart + compressedSize);
          if (compressionMethod === 0) {
            docXml = compressedSlice.toString("utf8");
          } else if (compressionMethod === 8) {
            docXml = zlib.inflateRawSync(compressedSlice).toString("utf8");
          }
          break;
        }
      }

      pos += 46 + fileNameLength + extraLength + commentLength;
    }
  }

  if (!docXml) {
    const err = new Error(
      "تعذر قراءة محتوى ملف Word (.docx). تأكد أن الملف غير تالف أو محمي بكلمة مرور.",
    ) as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const withBreaks = docXml
    .replace(/<w:br\b[^>]*w:type="page"[^>]*\/>/gi, "\f")
    .replace(/<w:lastRenderedPageBreak\b[^>]*\/>/gi, "\f")
    .replace(/<w:tab\b[^>]*\/>/g, "\t")
    .replace(/<w:br\b[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<\/w:tr>/g, "\n")
    .replace(/<\/w:tc>/g, "  ")
    .replace(/<[^>]+>/g, "");

  return decodeXmlEntities(withBreaks)
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitDocumentTextIntoLogicalPages(rawText: string): string[] {
  const cleaned = rawText.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];

  // Respect explicit form-feed / Word page breaks when present and reasonable
  if (cleaned.includes("\f")) {
    const explicit = cleaned
      .split("\f")
      .map((p) => p.replace(/\n{3,}/g, "\n\n").trim())
      .filter(Boolean);
    if (explicit.length >= 2) {
      // Sub-split any abnormally huge explicit page (> 5500 chars)
      const normalized: string[] = [];
      for (const page of explicit) {
        if (page.length <= 5500) {
          normalized.push(page);
        } else {
          normalized.push(...splitTextIntoCleanChunks(page, LOGICAL_PAGE_CHARS));
        }
      }
      return normalized;
    }
  }

  const plain = cleaned.replace(/\f+/g, "\n\n").trim();
  if (plain.length <= LOGICAL_PAGE_CHARS) return [plain];
  return splitTextIntoCleanChunks(plain, LOGICAL_PAGE_CHARS);
}

function resolveEffectivePageRange(
  totalPages: number,
  options?: PageRangeOptions,
): {
  startPage: number;
  endPage: number;
  selectedCount: number;
  totalPages: number;
  maxFreePages: number;
} {
  const maxFreePages = Math.max(1, options?.maxPages ?? FREE_TRANSLATE_MAX_PAGES);
  const safeTotal = Math.max(1, totalPages);

  const rawStart =
    typeof options?.pageStart === "number" && Number.isFinite(options.pageStart)
      ? Math.floor(options.pageStart)
      : 1;
  const startPage = Math.max(1, Math.min(safeTotal, rawStart));

  const hasExplicitEnd =
    typeof options?.pageEnd === "number" && Number.isFinite(options.pageEnd) && options.pageEnd > 0;
  const rawEnd = hasExplicitEnd
    ? Math.floor(options!.pageEnd!)
    : Math.min(safeTotal, startPage + maxFreePages - 1);
  const endPage = Math.max(startPage, Math.min(safeTotal, rawEnd));

  const selectedCount = endPage - startPage + 1;
  if (selectedCount > maxFreePages) {
    const err = new Error(
      `الحد المجاني حالياً هو ${maxFreePages} صفحة في كل عملية (اخترت ${selectedCount} صفحة). حدّد نطاقاً أصغر مثل أول 10 أو 30 صفحة، وسيُفتح الحد بالكامل مع الاشتراك قريباً.`,
    ) as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  return { startPage, endPage, selectedCount, totalPages: safeTotal, maxFreePages };
}

export async function inspectUploadedDocument(params: {
  buffer: Buffer;
  fileName: string;
  mimeType?: string;
}): Promise<DocumentInspectionResult> {
  const { buffer, fileName } = params;
  const ext = getFileExtension(fileName);
  const mimeType = resolveMimeType(fileName, params.mimeType);

  if (mimeType.startsWith("image/")) {
    return {
      fileName,
      fileType: "image",
      totalPages: 1,
      maxFreePages: FREE_TRANSLATE_MAX_PAGES,
      supportsPageRange: false,
    };
  }
  if (mimeType.startsWith("video/")) {
    return {
      fileName,
      fileType: "video",
      totalPages: 1,
      maxFreePages: FREE_TRANSLATE_MAX_PAGES,
      supportsPageRange: false,
    };
  }
  if (mimeType.startsWith("audio/")) {
    return {
      fileName,
      fileType: "audio",
      totalPages: 1,
      maxFreePages: FREE_TRANSLATE_MAX_PAGES,
      supportsPageRange: false,
    };
  }

  if (mimeType === "application/pdf" || ext === "pdf") {
    let totalPages = 1;
    let isScannedPdf = false;
    let previewSnippet = "";
    try {
      const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      totalPages = Math.max(1, pdfDoc.getPageCount());
    } catch {
      // fallback to pdfjs below
    }

    try {
      const sampleEnd = Math.min(totalPages, 3);
      const sampled = await extractPdfPagesText(buffer, { startPage: 1, endPage: sampleEnd });
      totalPages = Math.max(1, sampled.numPages);
      const totalChars = sampled.pages.reduce((acc, p) => acc + p.text.length, 0);
      const nonEmpty = sampled.pages.filter((p) => p.text.length >= 25).length;
      isScannedPdf = !(totalChars >= 60 && nonEmpty / Math.max(1, sampled.pages.length) >= 0.3);
      previewSnippet = sampled.pages.find((p) => p.text.length > 0)?.text.slice(0, 180) || "";
    } catch {
      isScannedPdf = true;
    }

    return {
      fileName,
      fileType: "pdf",
      totalPages,
      maxFreePages: FREE_TRANSLATE_MAX_PAGES,
      supportsPageRange: totalPages > 1,
      isScannedPdf,
      previewSnippet,
    };
  }

  if (
    ext === "docx" ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const raw = extractTextFromDocxBuffer(buffer);
    const pages = splitDocumentTextIntoLogicalPages(raw);
    const totalPages = Math.max(1, pages.length);
    return {
      fileName,
      fileType: "docx",
      totalPages,
      maxFreePages: FREE_TRANSLATE_MAX_PAGES,
      supportsPageRange: totalPages > 1,
      isScannedPdf: false,
      previewSnippet: (pages[0] || "").slice(0, 180),
    };
  }

  if (TEXT_EXTENSIONS.has(ext) || mimeType.startsWith("text/") || mimeType === "application/json") {
    const raw = buffer.toString("utf8");
    const pages = splitDocumentTextIntoLogicalPages(raw);
    const totalPages = Math.max(1, pages.length);
    return {
      fileName,
      fileType: "text",
      totalPages,
      maxFreePages: FREE_TRANSLATE_MAX_PAGES,
      supportsPageRange: totalPages > 1,
      isScannedPdf: false,
      previewSnippet: (pages[0] || "").slice(0, 180),
    };
  }

  return {
    fileName,
    fileType: "text",
    totalPages: 1,
    maxFreePages: FREE_TRANSLATE_MAX_PAGES,
    supportsPageRange: false,
  };
}

function getTargetLanguageInstruction(targetLang: string, sourceLang: string): {
  systemInstruction: string;
  targetName: string;
  sourceName: string;
} {
  const targetName = LANGUAGE_LABELS[targetLang] ?? LANGUAGE_LABELS.ar;
  const sourceName =
    sourceLang && sourceLang !== "auto"
      ? LANGUAGE_LABELS[sourceLang] ?? sourceLang
      : "Auto-detect source language";

  const systemInstruction = [
    "You are a precision multilingual document, image, video, and subtitle translator.",
    `Source language hint: ${sourceName}.`,
    `Target language: ${targetName}.`,
    "Strict output rules:",
    "1. Translate ALL meaningful content faithfully, accurately, and naturally into the target language without omitting sections or inventing words.",
    "2. Output ONLY clean, readable plain text inside the JSON fields. NEVER include markdown syntax such as **, __, ###, backticks, or bullet symbols like *.",
    "3. NEVER include conversational filler, greetings, introductions, apologies, or meta explanations (e.g. do not say 'Here is the translation').",
    "4. Keep formatting crisp: use clear paragraphs, clean line breaks, and natural punctuation appropriate for the target language.",
    "5. Fix fragmented OCR line breaks inside sentences so sentences read smoothly, while preserving genuine headings, lists, and paragraph boundaries.",
    "6. If the input is a video or audio recording, transcribe and translate the spoken dialogue and any important visible on-screen text chronologically with MM:SS timestamps in segments, and combine the complete translation cleanly in translatedText.",
    "7. If the input is a PDF or document pages, preserve logical reading order across columns/pages, list clear page or section segments in segments (e.g. 'صفحة 1' or section title), and put the complete clean translation in translatedText.",
    "8. Set detectedLanguage in Arabic when concise (e.g. 'الإنجليزية', 'الفرنسية', 'اليابانية') or clearly named.",
  ].join("\n");

  return { systemInstruction, targetName, sourceName };
}

const TRANSLATION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    detectedLanguage: {
      type: Type.STRING,
      description: "Detected original language name in Arabic (e.g. الإنجليزية).",
    },
    title: {
      type: Type.STRING,
      description: "Clean short title describing the translated content in the target language.",
    },
    translatedText: {
      type: Type.STRING,
      description:
        "Complete, clean, well-formatted translation in the target language with zero markdown characters or AI commentary.",
    },
    segments: {
      type: Type.ARRAY,
      description:
        "Logical sections, pages, subtitle lines, or timestamped video/audio segments with original text and clean translation.",
      items: {
        type: Type.OBJECT,
        properties: {
          label: {
            type: Type.STRING,
            description: "Timestamp (e.g. 00:12), page label (e.g. صفحة 1), or short section label.",
          },
          source: {
            type: Type.STRING,
            description: "Original extracted text for this segment.",
          },
          translation: {
            type: Type.STRING,
            description: "Clean translation of this segment in the target language.",
          },
        },
        required: ["label", "source", "translation"],
      },
    },
  },
  required: ["detectedLanguage", "title", "translatedText", "segments"],
};

const CHUNK_TRANSLATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    detectedLanguage: {
      type: Type.STRING,
      description: "Detected original language name in Arabic (e.g. الإنجليزية).",
    },
    title: {
      type: Type.STRING,
      description: "Clean short title describing the segment content in the target language.",
    },
    segments: {
      type: Type.ARRAY,
      description:
        "Complete chronological spoken, visual, or page segments covering the ENTIRE clip/batch from start to finish without omitting anything.",
      items: {
        type: Type.OBJECT,
        properties: {
          label: {
            type: Type.STRING,
            description: "Timestamp (e.g. 00:05) or page/section label.",
          },
          source: {
            type: Type.STRING,
            description: "Complete verbatim original text for this segment.",
          },
          translation: {
            type: Type.STRING,
            description: "Accurate, complete translation of this segment in the target language.",
          },
        },
        required: ["label", "source", "translation"],
      },
    },
  },
  required: ["detectedLanguage", "segments"],
};

function parseTranslationPayload(rawText: string | undefined): TranslationResult {
  const trimmed = (rawText ?? "").trim();
  if (!trimmed) {
    throw new Error("لم يتم استلام نتيجة من خدمة الترجمة.");
  }

  let parsed: Partial<TranslationResult> | null = null;
  try {
    parsed = JSON.parse(trimmed) as Partial<TranslationResult>;
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end > start) {
      parsed = JSON.parse(trimmed.slice(start, end + 1)) as Partial<TranslationResult>;
    }
  }

  if (!parsed || (typeof parsed.translatedText !== "string" && !Array.isArray(parsed.segments))) {
    throw new Error("تعذر تنسيق نتيجة الترجمة المستلمة.");
  }

  const segments: TranslationSegment[] = Array.isArray(parsed.segments)
    ? parsed.segments
        .map((seg) => ({
          label: sanitizeCleanText(String(seg?.label ?? "")),
          source: sanitizeCleanText(String(seg?.source ?? "")),
          translation: sanitizeCleanText(String(seg?.translation ?? "")),
        }))
        .filter((seg) => seg.translation.length > 0 || seg.source.length > 0)
    : [];

  const translatedText =
    typeof parsed.translatedText === "string" ? sanitizeCleanText(parsed.translatedText) : "";

  return {
    detectedLanguage: sanitizeCleanText(String(parsed.detectedLanguage ?? "غير محدد")) || "غير محدد",
    title: sanitizeCleanText(String(parsed.title ?? "")) || "الترجمة",
    translatedText:
      translatedText ||
      segments.map((s) => s.translation).filter(Boolean).join("\n\n"),
    segments,
  };
}

function isQuotaOrRateError(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string } | undefined;
  const status = errObj?.status;
  const lower = String(errObj?.message ?? error ?? "").toLowerCase();
  return (
    status === 429 ||
    status === 503 ||
    lower.includes("429") ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("resource_exhausted") ||
    lower.includes("overloaded") ||
    lower.includes("unavailable")
  );
}

function isAuthOrFatalError(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string } | undefined;
  const status = errObj?.status;
  const lower = String(errObj?.message ?? error ?? "").toLowerCase();
  return (
    status === 401 ||
    status === 403 ||
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission denied") ||
    lower.includes("unauthenticated") ||
    lower.includes("gemini_api_key")
  );
}

function getFastThinkingConfig(model: string) {
  return {
    thinkingLevel:
      model === "gemini-3.5-flash-lite" ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
  };
}

async function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  throwIfAborted(signal);
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      const err = new Error("تم إلغاء الترجمة.") as Error & { status?: number; name: string };
      err.name = "AbortError";
      err.status = 499;
      reject(err);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function generateChunkWithModelFallback(
  ai: GoogleGenAI,
  buildRequest: (model: string) => Parameters<GoogleGenAI["models"]["generateContent"]>[0],
  options?: { fastFailOnQuota?: boolean; signal?: AbortSignal },
): Promise<{ result: TranslationResult; truncated: boolean }> {
  const models = ["gemini-4-hydrogen", "gemini-3.5-flash-lite"];
  const backoffScheduleMs = options?.fastFailOnQuota ? [0] : [0, 1400, 3500, 7000];
  let lastError: unknown;

  for (let round = 0; round < backoffScheduleMs.length; round += 1) {
    throwIfAborted(options?.signal);
    if (backoffScheduleMs[round] > 0) {
      await sleep(backoffScheduleMs[round], options?.signal);
    }
    for (const model of models) {
      throwIfAborted(options?.signal);
      try {
        const response = await ai.models.generateContent(buildRequest(model));
        const finishReason = String(response.candidates?.[0]?.finishReason ?? "");
        const hitMaxTokens = finishReason === "MAX_TOKENS";
        try {
          const parsed = parseTranslationPayload(response.text);
          return { result: parsed, truncated: hitMaxTokens };
        } catch (parseErr) {
          if (hitMaxTokens) {
            return {
              result: {
                detectedLanguage: "غير محدد",
                title: "",
                translatedText: "",
                segments: [],
              },
              truncated: true,
            };
          }
          throw parseErr;
        }
      } catch (err) {
        lastError = err;
        if (isAuthOrFatalError(err)) {
          throw err;
        }
      }
    }
    if (isQuotaOrRateError(lastError)) {
      geminiCooldownUntil = Date.now() + 25_000;
    }
  }

  throw lastError ?? new Error("تعذر إكمال الترجمة حالياً.");
}

async function generateWithModelFallback(
  ai: GoogleGenAI,
  buildRequest: (model: string) => Parameters<GoogleGenAI["models"]["generateContent"]>[0],
  options?: { fastFailOnQuota?: boolean; signal?: AbortSignal },
): Promise<TranslationResult> {
  const { result } = await generateChunkWithModelFallback(ai, buildRequest, options);
  return result;
}

function toClients5LangCode(lang: string): string {
  const norm = (lang || "auto").trim().toLowerCase();
  if (norm === "auto") return "auto";
  if (norm === "zh") return "zh-CN";
  if (norm === "yue") return "zh-TW";
  if (norm === "en-gb" || norm === "en-uk") return "en";
  return norm.split("-")[0] || "auto";
}

function formatDetectedLangArabic(code?: string): string {
  if (!code) return "غير محدد";
  const norm = code.trim().toLowerCase();
  return LANG_CODE_TO_AR[norm] ?? LANG_CODE_TO_AR[norm.split("-")[0]] ?? code;
}

function splitTextIntoCleanChunks(text: string, maxChars = TEXT_CHUNK_CHAR_LIMIT): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  const paragraphs = normalized.split(/\n{2,}/);
  const chunks: string[] = [];
  let current = "";

  const pushCurrent = () => {
    const trimmed = current.trim();
    if (trimmed) chunks.push(trimmed);
    current = "";
  };

  for (const para of paragraphs) {
    const cleanPara = para.trim();
    if (!cleanPara) continue;

    if (cleanPara.length > maxChars) {
      pushCurrent();
      const lines = cleanPara.split("\n");
      for (const line of lines) {
        if (line.length > maxChars) {
          pushCurrent();
          for (let i = 0; i < line.length; i += maxChars) {
            chunks.push(line.slice(i, i + maxChars).trim());
          }
        } else if ((current + "\n" + line).length > maxChars) {
          pushCurrent();
          current = line;
        } else {
          current = current ? `${current}\n${line}` : line;
        }
      }
      continue;
    }

    if (current && (current + "\n\n" + cleanPara).length > maxChars) {
      pushCurrent();
      current = cleanPara;
    } else {
      current = current ? `${current}\n\n${cleanPara}` : cleanPara;
    }
  }

  pushCurrent();
  return chunks;
}

// In-memory LRU cache so repeated phrases, paragraphs, or re-translated pages cost 0ms and 0 API calls
const ZERO_QUOTA_CACHE = new Map<string, { translated: string; detectedLangCode?: string }>();
const ZERO_QUOTA_CACHE_MAX = 500;

function getZeroQuotaCacheKey(sl: string, tl: string, text: string): string {
  const digest = crypto.createHash("sha256").update(text).digest("hex").slice(0, 24);
  return `${sl}:${tl}:${digest}`;
}

function readZeroQuotaCache(key: string): { translated: string; detectedLangCode?: string } | undefined {
  const hit = ZERO_QUOTA_CACHE.get(key);
  if (!hit) return undefined;
  ZERO_QUOTA_CACHE.delete(key);
  ZERO_QUOTA_CACHE.set(key, hit);
  return hit;
}

function writeZeroQuotaCache(key: string, val: { translated: string; detectedLangCode?: string }) {
  if (ZERO_QUOTA_CACHE.size >= ZERO_QUOTA_CACHE_MAX) {
    const oldest = ZERO_QUOTA_CACHE.keys().next().value;
    if (oldest) ZERO_QUOTA_CACHE.delete(oldest);
  }
  ZERO_QUOTA_CACHE.set(key, val);
}

async function translateSubChunkViaGtxFallback(
  sub: string,
  sl: string,
  tl: string,
  signal?: AbortSignal,
): Promise<{ translated: string; detectedLangCode?: string } | null> {
  try {
    const timeoutSig = AbortSignal.timeout(15_000);
    const combinedSig = signal ? AbortSignal.any([signal, timeoutSig]) : timeoutSig;
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        "User-Agent": "Mozilla/5.0",
      },
      body: new URLSearchParams({ q: sub }),
      signal: combinedSig,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown[];
    if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
    const translated = (data[0] as unknown[])
      .map((row) => (Array.isArray(row) && typeof row[0] === "string" ? row[0] : ""))
      .join("");
    const detectedLangCode = typeof data[2] === "string" ? data[2] : undefined;
    if (!translated.trim()) return null;
    return { translated: sanitizeCleanText(translated), detectedLangCode };
  } catch (err) {
    if ((err as { name?: string })?.name === "AbortError") throw err;
    return null;
  }
}

async function translateTextViaClients5(params: {
  text: string;
  sourceLang: string;
  targetLang: string;
  signal?: AbortSignal;
}): Promise<{ translated: string; detectedLangCode?: string }> {
  const sl = toClients5LangCode(params.sourceLang);
  const tl = toClients5LangCode(params.targetLang || "ar");
  const cleanText = params.text.trim();
  if (!cleanText) return { translated: "" };

  const cacheKey = getZeroQuotaCacheKey(sl, tl, cleanText);
  const cached = readZeroQuotaCache(cacheKey);
  if (cached) return cached;

  // Keep each HTTP POST under ~2200 chars so clients5 never truncates or rejects
  const subChunks = splitTextIntoCleanChunks(cleanText, 2200);
  const translatedParts: string[] = [];
  let detectedLangCode: string | undefined;

  for (const sub of subChunks) {
    throwIfAborted(params.signal);
    let partResult = "";
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (attempt > 0) await sleep(450 * attempt, params.signal);
      try {
        const timeoutSig = AbortSignal.timeout(15_000);
        const combinedSig = params.signal ? AbortSignal.any([params.signal, timeoutSig]) : timeoutSig;
        const res = await fetch(
          `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
              "User-Agent": "Mozilla/5.0",
            },
            body: new URLSearchParams({ q: sub }),
            signal: combinedSig,
          },
        );
        if (!res.ok) continue;
        const data = (await res.json()) as unknown;

        if (Array.isArray(data)) {
          if (typeof data[0] === "string") {
            partResult = data[0];
          } else {
            const rows = data.filter((r) => Array.isArray(r)) as unknown[][];
            if (rows.length > 0) {
              partResult = rows.map((r) => String(r[0] ?? "")).join("");
              if (!detectedLangCode && typeof rows[0][1] === "string") {
                detectedLangCode = rows[0][1];
              }
            }
          }
        }
        if (partResult) break;
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") throw err;
      }
    }

    if (!partResult) {
      const gtx = await translateSubChunkViaGtxFallback(sub, sl, tl, params.signal);
      if (gtx) {
        partResult = gtx.translated;
        if (!detectedLangCode && gtx.detectedLangCode) {
          detectedLangCode = gtx.detectedLangCode;
        }
      }
    }

    if (!partResult) {
      throw new Error("تعذر الاتصال بمحرك الترجمة حالياً.");
    }
    translatedParts.push(sanitizeCleanText(partResult));
  }

  const out = {
    translated: translatedParts.join("\n\n"),
    detectedLangCode,
  };
  writeZeroQuotaCache(cacheKey, out);
  return out;
}

async function translateSingleTextChunk(params: {
  text: string;
  label: string;
  sourceLang: string;
  targetLang: string;
  fileName?: string;
  preferFast?: boolean;
  signal?: AbortSignal;
}): Promise<{
  detectedLanguage: string;
  title?: string;
  segment: TranslationSegment;
}> {
  const { text, label, sourceLang, targetLang, fileName, signal } = params;
  throwIfAborted(signal);

  // ALWAYS prefer our ultra-fast, zero-Gemini-quota engine first so users NEVER drain AI quota on text/docs/URLs!
  try {
    const fast = await translateTextViaClients5({
      text,
      sourceLang,
      targetLang,
      signal,
    });

    return {
      detectedLanguage:
        sourceLang !== "auto"
          ? formatDetectedLangArabic(sourceLang)
          : formatDetectedLangArabic(fast.detectedLangCode),
      segment: {
        label,
        source: text,
        translation: fast.translated,
      },
    };
  } catch (fastErr) {
    if ((fastErr as { name?: string })?.name === "AbortError") throw fastErr;
    // Emergency fallback to Gemini ONLY if both free endpoints fail simultaneously
    if (hasGeminiApiKey() && Date.now() >= geminiCooldownUntil) {
      const ai = getAiClient();
      const { systemInstruction, targetName } = getTargetLanguageInstruction(targetLang, sourceLang);
      const fileNote = fileName ? `Document: ${fileName} (${label})\n` : "";
      const res = await generateWithModelFallback(
        ai,
        (model) => ({
          model,
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `${fileNote}Translate the following content accurately and cleanly into ${targetName}. Preserve paragraph breaks cleanly.\n\n${text}`,
                },
              ],
            },
          ],
          config: {
            systemInstruction,
            thinkingConfig: getFastThinkingConfig(model),
            maxOutputTokens: 16384,
            responseMimeType: "application/json",
            responseSchema: TRANSLATION_RESPONSE_SCHEMA,
          },
        }),
        { fastFailOnQuota: true, signal },
      );

      return {
        detectedLanguage: res.detectedLanguage,
        title: res.title,
        segment: {
          label,
          source: text,
          translation: res.translatedText,
        },
      };
    }
    throw fastErr;
  }
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
  signal?: AbortSignal,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  const runWorker = async () => {
    while (nextIndex < items.length) {
      throwIfAborted(signal);
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await worker(items[current], current);
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, Math.max(1, items.length)) }, () => runWorker());
  await Promise.all(workers);
  return results;
}

export function mapTranslateError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string } | undefined;
  const rawMessage = String(errObj?.message ?? error ?? "");
  const lower = rawMessage.toLowerCase();

  console.error("[Media Translate Error]", errObj?.status ?? "unknown", rawMessage);

  if (lower.includes("gemini_api_key") || lower.includes("غير مهيأ") || lower.includes("غير مضبوط")) {
    return {
      status: 503,
      message: "مفتاح Gemini API غير مضبوط. أضف GEMINI_API_KEY من Settings > Secrets.",
    };
  }
  if (
    errObj?.status === 401 ||
    errObj?.status === 403 ||
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission denied") ||
    lower.includes("unauthenticated")
  ) {
    return {
      status: 403,
      message: "تعذر المصادقة مع خدمة الترجمة. تحقق من GEMINI_API_KEY في Settings > Secrets.",
    };
  }
  if ((error as { name?: string })?.name === "AbortError" || errObj?.status === 499) {
    return {
      status: 499,
      message: rawMessage || "تم إلغاء الترجمة.",
    };
  }
  if (isQuotaOrRateError(error) || errObj?.status === 503) {
    return {
      status: 429,
      message: "الخدمة مشغولة جداً حالياً. يرجى المحاولة مرة أخرى بعد لحظات.",
    };
  }
  if (errObj?.status === 413) {
    return {
      status: 413,
      message: rawMessage || "حجم الملف يتجاوز الحد المسموح (1.5 جيجابايت).",
    };
  }

  const cleanUserMessage = rawMessage.trim().startsWith("{")
    ? "تعذر إكمال الترجمة حالياً. يرجى المحاولة مرة أخرى."
    : rawMessage;

  if (errObj?.status === 400) {
    return {
      status: 400,
      message: cleanUserMessage || "تعذر قراءة الملف المرفوع. تأكد من صيغة الملف وسلامته.",
    };
  }
  return {
    status: 502,
    message: cleanUserMessage || "حدث خطأ مؤقت أثناء الترجمة. يرجى المحاولة مرة أخرى.",
  };
}

export async function translatePlainText(params: {
  text: string;
  sourceLang?: string;
  targetLang?: string;
  fileName?: string;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  throwIfAborted(params.signal);
  const cleanInput = params.text.replace(/^\uFEFF/, "").trim();
  if (!cleanInput) {
    const err = new Error("النص المراد ترجمته فارغ.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const targetLang = (params.targetLang || "ar").trim().toLowerCase();
  const sourceLang = (params.sourceLang || "auto").trim().toLowerCase();

  // Zero-quota fast single-pass for short/medium texts (~250ms, zero AI quota!)
  if (cleanInput.length <= TEXT_CHUNK_CHAR_LIMIT) {
    params.onProgress?.({ percent: 25, label: "جارِ ترجمة النص..." });
    const single = await translateSingleTextChunk({
      text: cleanInput,
      label: "النص",
      sourceLang,
      targetLang,
      fileName: params.fileName,
      preferFast: true,
      signal: params.signal,
    });
    params.onProgress?.({ percent: 100, label: "اكتملت الترجمة" });
    return {
      detectedLanguage: single.detectedLanguage,
      title: params.fileName
        ? params.fileName.replace(/\.[^.]+$/, "")
        : single.title || "الترجمة",
      translatedText: single.segment.translation,
      segments: [single.segment],
    };
  }

  const chunks = splitTextIntoCleanChunks(cleanInput, TEXT_CHUNK_CHAR_LIMIT);
  const total = chunks.length;
  let completed = 0;

  params.onProgress?.({
    percent: 6,
    label: total > 1 ? `جارِ تجهيز ${total} أجزاء للترجمة السريعة...` : "جارِ الترجمة...",
    totalChunks: total,
    completedChunks: 0,
  });

  const concurrency = 8;
  const orderedSegments: Array<TranslationSegment | undefined> = new Array(total);

  const translatedChunks = await mapWithConcurrency(
    chunks,
    concurrency,
    async (chunk, idx) => {
      const label = total > 1 ? `الجزء ${idx + 1}` : "النص";
      const res = await translateSingleTextChunk({
        text: chunk,
        label,
        sourceLang,
        targetLang,
        fileName: params.fileName,
        preferFast: true,
        signal: params.signal,
      });
      orderedSegments[idx] = res.segment;
      completed += 1;
      const percent = Math.min(98, Math.round((completed / total) * 90) + 8);
      params.onProgress?.({
        percent,
        label:
          total > 1
            ? `تمت ترجمة ${completed} من ${total} أجزاء...`
            : "جارِ تنسيق الترجمة...",
        totalChunks: total,
        completedChunks: completed,
        partialSegments: orderedSegments.filter((s): s is TranslationSegment => Boolean(s)).slice(-60),
      });
      return res;
    },
    params.signal,
  );

  const detectedLanguage =
    translatedChunks.find((c) => c.detectedLanguage && c.detectedLanguage !== "غير محدد")
      ?.detectedLanguage ?? "غير محدد";
  const baseTitle = params.fileName
    ? params.fileName.replace(/\.[^.]+$/, "")
    : translatedChunks[0]?.title || "الترجمة";

  const segments = translatedChunks.map((c) => c.segment);
  const translatedText = segments.map((s) => s.translation).filter(Boolean).join("\n\n");

  return {
    detectedLanguage,
    title: baseTitle,
    translatedText,
    segments,
  };
}

interface ExtractedPdfPage {
  pageNum: number;
  text: string;
}

async function extractPdfPagesText(
  buffer: Buffer,
  range?: { startPage: number; endPage: number },
): Promise<{
  numPages: number;
  pages: ExtractedPdfPage[];
}> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    disableFontFace: true,
    verbosity: 0,
  });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;
  const startPage = range ? Math.max(1, Math.min(numPages, range.startPage)) : 1;
  const endPage = range ? Math.max(startPage, Math.min(numPages, range.endPage)) : numPages;
  const pages: ExtractedPdfPage[] = [];

  for (let pageNum = startPage; pageNum <= endPage; pageNum += 1) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();

    const lines: string[] = [];
    let currentLine = "";
    let lastY: number | null = null;

    for (const rawItem of textContent.items) {
      const item = rawItem as { str?: string; transform?: number[]; hasEOL?: boolean };
      const str = item.str ?? "";
      const y = Array.isArray(item.transform) ? item.transform[5] : null;

      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = str;
      } else {
        currentLine =
          currentLine && str && !currentLine.endsWith(" ") && !str.startsWith(" ")
            ? `${currentLine} ${str}`
            : `${currentLine}${str}`;
      }

      if (item.hasEOL) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = "";
        lastY = null;
      } else if (y !== null) {
        lastY = y;
      }
    }
    if (currentLine.trim()) lines.push(currentLine.trim());

    const cleanPageText = lines
      .join("\n")
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    pages.push({ pageNum, text: cleanPageText });
  }

  await pdfDoc.cleanup().catch(() => {});
  return { numPages, pages };
}

async function translateTextPdfPages(params: {
  pages: ExtractedPdfPage[];
  numPages: number;
  startPage: number;
  endPage: number;
  maxFreePages: number;
  fileName: string;
  sourceLang: string;
  targetLang: string;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  throwIfAborted(params.signal);
  const nonEmptyPages = params.pages.filter((p) => p.text.length > 0);
  if (nonEmptyPages.length === 0) {
    throw new Error("لم يتم العثور على نص مقروء في الصفحات المحددة.");
  }

  interface PageTask {
    label: string;
    text: string;
    pageEnd: number;
  }

  const tasks: PageTask[] = [];
  for (const page of nonEmptyPages) {
    if (page.text.length <= TEXT_CHUNK_CHAR_LIMIT) {
      tasks.push({
        label: `صفحة ${page.pageNum}`,
        text: page.text,
        pageEnd: page.pageNum,
      });
    } else {
      const parts = splitTextIntoCleanChunks(page.text, TEXT_CHUNK_CHAR_LIMIT);
      parts.forEach((part, partIdx) => {
        tasks.push({
          label: `صفحة ${page.pageNum} (${partIdx + 1}/${parts.length})`,
          text: part,
          pageEnd: page.pageNum,
        });
      });
    }
  }

  const totalTasks = tasks.length;
  let completedTasks = 0;

  params.onProgress?.({
    percent: 10,
    label: `جارِ ترجمة الصفحات ${params.startPage}–${params.endPage} من أصل ${params.numPages}...`,
    totalChunks: totalTasks,
    completedChunks: 0,
  });

  const concurrency = 8;
  const orderedSegments: Array<TranslationSegment | undefined> = new Array(totalTasks);

  const results = await mapWithConcurrency(
    tasks,
    concurrency,
    async (task, idx) => {
      const out = await translateSingleTextChunk({
        text: task.text,
        label: task.label,
        sourceLang: params.sourceLang,
        targetLang: params.targetLang,
        fileName: params.fileName,
        preferFast: true,
        signal: params.signal,
      });
      orderedSegments[idx] = out.segment;
      completedTasks += 1;
      const percent = Math.min(98, Math.round((completedTasks / totalTasks) * 88) + 10);
      params.onProgress?.({
        percent,
        label: `تمت ترجمة ${completedTasks} من ${totalTasks} (${task.label})...`,
        totalChunks: totalTasks,
        completedChunks: completedTasks,
        partialSegments: orderedSegments.filter((s): s is TranslationSegment => Boolean(s)).slice(-60),
      });
      return out;
    },
    params.signal,
  );

  const detectedLanguage =
    results.find((r) => r.detectedLanguage && r.detectedLanguage !== "غير محدد")
      ?.detectedLanguage ?? "غير محدد";
  const segments = results.map((r) => r.segment);
  const translatedText = segments
    .map((s) => (params.numPages > 1 ? `— ${s.label} —\n${s.translation}` : s.translation))
    .join("\n\n");

  return {
    detectedLanguage,
    title: params.fileName.replace(/\.[^.]+$/, "") || "ترجمة PDF",
    translatedText,
    segments,
    pageMeta: {
      totalPages: params.numPages,
      startPage: params.startPage,
      endPage: params.endPage,
      maxFreePages: params.maxFreePages,
    },
  };
}

async function translateScannedPdfInBatches(params: {
  buffer: Buffer;
  numPages: number;
  startPage: number;
  endPage: number;
  maxFreePages: number;
  fileName: string;
  sourceLang: string;
  targetLang: string;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  throwIfAborted(params.signal);
  const ai = getAiClient();
  const srcDoc = await PDFDocument.load(params.buffer, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();
  const safeStart = Math.max(1, Math.min(totalPages, params.startPage));
  const safeEnd = Math.max(safeStart, Math.min(totalPages, params.endPage));
  const { systemInstruction, targetName } = getTargetLanguageInstruction(
    params.targetLang,
    params.sourceLang,
  );

  const batches: Array<{ startPage: number; endPage: number; indices: number[] }> = [];
  for (let p = safeStart; p <= safeEnd; p += SCANNED_PDF_PAGES_PER_BATCH) {
    const batchEnd = Math.min(safeEnd, p + SCANNED_PDF_PAGES_PER_BATCH - 1);
    const indices: number[] = [];
    for (let j = p; j <= batchEnd; j += 1) indices.push(j - 1);
    batches.push({ startPage: p, endPage: batchEnd, indices });
  }

  let completedBatches = 0;
  params.onProgress?.({
    percent: 10,
    label: `ملف مصوّر (صفحات ${safeStart}–${safeEnd} من ${totalPages}) — جارِ القراءة والترجمة...`,
    totalChunks: batches.length,
    completedChunks: 0,
  });

  const orderedChunkSegs: TranslationSegment[][] = new Array(batches.length).fill([]);
  let detectedLanguage = "غير محدد";
  let title = params.fileName.replace(/\.[^.]+$/, "") || "ترجمة PDF";

  await mapWithConcurrency(
    batches,
    3,
    async (batch, bIdx) => {
      throwIfAborted(params.signal);
      const subDoc = await PDFDocument.create();
      const copied = await subDoc.copyPages(srcDoc, batch.indices);
      copied.forEach((p) => subDoc.addPage(p));
      const subBytes = await subDoc.save();
      const subBuffer = Buffer.from(subBytes);

      const chunkResult = await generateWithModelFallback(
        ai,
        (model) => ({
          model,
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    data: subBuffer.toString("base64"),
                    mimeType: "application/pdf",
                  },
                },
                {
                  text: `Document: ${params.fileName} (pages ${batch.startPage} to ${batch.endPage} of ${totalPages}).\nTarget language: ${targetName}.\nRead every page in this PDF chunk carefully and translate all content accurately and cleanly.`,
                },
              ],
            },
          ],
          config: {
            systemInstruction,
            thinkingConfig: getFastThinkingConfig(model),
            maxOutputTokens: 32768,
            responseMimeType: "application/json",
            responseSchema: CHUNK_TRANSLATION_SCHEMA,
          },
        }),
        { signal: params.signal },
      );

      if (detectedLanguage === "غير محدد" && chunkResult.detectedLanguage !== "غير محدد") {
        detectedLanguage = chunkResult.detectedLanguage;
      }
      if (bIdx === 0 && chunkResult.title && chunkResult.title !== "الترجمة") {
        title = chunkResult.title;
      }

      const segs: TranslationSegment[] = [];
      if (chunkResult.segments.length > 0) {
        chunkResult.segments.forEach((seg, segIdx) => {
          const defaultLabel =
            batch.startPage === batch.endPage
              ? `صفحة ${batch.startPage}`
              : `صفحات ${batch.startPage}–${batch.endPage}${chunkResult.segments.length > 1 ? ` · ${segIdx + 1}` : ""}`;
          segs.push({
            label: seg.label || defaultLabel,
            source: seg.source,
            translation: seg.translation,
          });
        });
      } else if (chunkResult.translatedText) {
        segs.push({
          label:
            batch.startPage === batch.endPage
              ? `صفحة ${batch.startPage}`
              : `صفحات ${batch.startPage}–${batch.endPage}`,
          source: "",
          translation: chunkResult.translatedText,
        });
      }

      orderedChunkSegs[bIdx] = segs;
      completedBatches += 1;
      const percent = Math.min(98, Math.round((completedBatches / batches.length) * 88) + 10);
      params.onProgress?.({
        percent,
        label: `تمت قراءة وترجمة ${completedBatches} من ${batches.length} مجموعات صفحات...`,
        totalChunks: batches.length,
        completedChunks: completedBatches,
        partialSegments: orderedChunkSegs.flat().slice(-60),
      });
    },
    params.signal,
  );

  const allSegments = orderedChunkSegs.flat();
  const translatedText = allSegments
    .map((s) => (totalPages > 1 && s.label ? `— ${s.label} —\n${s.translation}` : s.translation))
    .join("\n\n");

  return {
    detectedLanguage,
    title,
    translatedText,
    segments: allSegments,
    pageMeta: {
      totalPages,
      startPage: safeStart,
      endPage: safeEnd,
      maxFreePages: params.maxFreePages,
    },
  };
}

function runProcess(
  cmd: string,
  args: string[],
  signal?: AbortSignal,
  timeoutMs = 120_000,
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    throwIfAborted(signal);
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    const outChunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    let settled = false;

    const cleanup = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      child.kill("SIGKILL");
      cleanup();
      const err = new Error("تم إلغاء الترجمة.") as Error & { status?: number; name: string };
      err.name = "AbortError";
      err.status = 499;
      reject(err);
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGKILL");
      cleanup();
      reject(new Error(`انتهت مهلة تنفيذ ${cmd}.`));
    }, timeoutMs);

    signal?.addEventListener("abort", onAbort, { once: true });
    child.stdout.on("data", (d: Buffer) => outChunks.push(d));
    child.stderr.on("data", (d: Buffer) => errChunks.push(d));
    child.on("error", (e) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(e);
    });
    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      cleanup();
      const stdout = Buffer.concat(outChunks).toString("utf8");
      const stderr = Buffer.concat(errChunks).toString("utf8");
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(stderr.slice(-400) || `${cmd} exited with code ${code}`));
    });
  });
}

async function probeMediaInfo(
  inputPath: string,
  signal?: AbortSignal,
): Promise<{ durationSec: number; hasAudio: boolean; hasVideo: boolean }> {
  try {
    const { stdout } = await runProcess(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-show_entries",
        "stream=codec_type",
        "-of",
        "json",
        inputPath,
      ],
      signal,
      20_000,
    );
    const parsed = JSON.parse(stdout) as {
      format?: { duration?: string };
      streams?: Array<{ codec_type?: string }>;
    };
    const durationSec = Math.max(0, Number.parseFloat(parsed.format?.duration ?? "0") || 0);
    const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
    const hasAudio = streams.some((s) => s.codec_type === "audio");
    const hasVideo = streams.some((s) => s.codec_type === "video");
    return { durationSec, hasAudio, hasVideo };
  } catch (err) {
    if ((err as { name?: string })?.name === "AbortError") throw err;
    return { durationSec: 0, hasAudio: true, hasVideo: true };
  }
}

function parseTimestampToSec(label: string): number | null {
  const m = label.trim().match(/^(\d{1,3}):(\d{2})(?::(\d{2}))?(?:\.\d+)?$/);
  if (!m) return null;
  if (m[3] !== undefined) {
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  }
  return Number(m[1]) * 60 + Number(m[2]);
}

function offsetSegmentTimestamp(label: string, offsetSec: number): string {
  const trimmed = label.trim();
  if (!trimmed) return formatSecondsToTimestamp(offsetSec);
  const replaced = trimmed.replace(/\b(\d{1,3}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\b/g, (full) => {
    const parsed = parseTimestampToSec(full);
    if (parsed === null) return full;
    return formatSecondsToTimestamp(parsed + offsetSec);
  });
  return replaced;
}

function formatWindowSegmentLabel(
  rawLabel: string,
  winStart: number,
  winEnd: number,
): string {
  const trimmed = rawLabel.trim();
  if (!trimmed) return formatSecondsToTimestamp(winStart);
  if (winStart === 0) return trimmed;
  const winDuration = Math.max(1, winEnd - winStart);
  return trimmed.replace(/\b(\d{1,3}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\b/g, (full) => {
    const parsed = parseTimestampToSec(full);
    if (parsed === null) return full;
    if (parsed >= winStart - 5 && parsed <= winEnd + 20) {
      return formatSecondsToTimestamp(parsed);
    }
    if (parsed <= winDuration + 15) {
      return formatSecondsToTimestamp(winStart + parsed);
    }
    return formatSecondsToTimestamp(parsed);
  });
}

async function parseSegmentCsv(
  csvPath: string,
  tmpDir: string,
  fallbackChunkSec: number,
  filePrefix: string,
  fileExt: string,
): Promise<Array<{ filePath: string; startSec: number; endSec: number }>> {
  const chunks: Array<{ filePath: string; startSec: number; endSec: number }> = [];
  try {
    const csvText = await fsp.readFile(csvPath, "utf8");
    for (const rawLine of csvText.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      const parts = line.split(",");
      if (parts.length >= 3) {
        const fname = path.basename(parts[0].trim());
        const startSec = Number.parseFloat(parts[1]);
        const endSec = Number.parseFloat(parts[2]);
        if (fname && Number.isFinite(startSec) && Number.isFinite(endSec) && endSec > startSec) {
          chunks.push({
            filePath: path.join(tmpDir, fname),
            startSec,
            endSec,
          });
        }
      }
    }
  } catch {
    // ignore and fallback below
  }
  if (chunks.length > 0) return chunks;

  const files = (await fsp.readdir(tmpDir))
    .filter((f) => f.startsWith(filePrefix) && f.endsWith(fileExt))
    .sort();
  return files.map((fname, idx) => ({
    filePath: path.join(tmpDir, fname),
    startSec: idx * fallbackChunkSec,
    endSec: (idx + 1) * fallbackChunkSec,
  }));
}

async function translateSilentVideoSegmented(params: {
  inputPath: string;
  fileName: string;
  durationSec: number;
  sourceLang: string;
  targetLang: string;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  const { inputPath, fileName, durationSec, sourceLang, targetLang, onProgress, signal } = params;
  const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), "nearfa-vid-"));
  const SILENT_CHUNK_SECONDS = 55;

  try {
    onProgress?.({
      percent: 16,
      label:
        durationSec >= 60
          ? `فيديو صامت (${formatSecondsToTimestamp(durationSec)}) — جارِ تقسيم الإطارات للترجمة الكاملة...`
          : "فيديو صامت — جارِ ضغط الإطارات للترجمة السريعة...",
      mediaDurationSec: durationSec || undefined,
    });

    const listPath = path.join(tmpDir, "segments.csv");
    const outPattern = path.join(tmpDir, "vchunk_%04d.mp4");
    await runProcess(
      "ffmpeg",
      [
        "-y",
        "-i",
        inputPath,
        "-an",
        "-vf",
        "fps=0.5,scale=720:-2",
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        "32",
        "-force_key_frames",
        `expr:gte(t,n_forced*${SILENT_CHUNK_SECONDS})`,
        "-f",
        "segment",
        "-segment_time",
        String(SILENT_CHUNK_SECONDS),
        "-segment_list",
        listPath,
        "-segment_list_type",
        "csv",
        "-reset_timestamps",
        "1",
        outPattern,
      ],
      signal,
      300_000,
    );

    const chunks = await parseSegmentCsv(listPath, tmpDir, SILENT_CHUNK_SECONDS, "vchunk_", ".mp4");
    if (chunks.length === 0) {
      throw new Error("تعذر قراءة إطارات الفيديو الصامت.");
    }

    const ai = getAiClient();
    const { systemInstruction, targetName } = getTargetLanguageInstruction(targetLang, sourceLang);
    const totalChunks = chunks.length;
    let completedChunks = 0;
    const chunkSegmentsList: TranslationSegment[][] = new Array(totalChunks).fill([]);
    let detectedLanguage = "غير محدد";
    let title = fileName.replace(/\.[^.]+$/, "") || "ترجمة الفيديو";

    onProgress?.({
      percent: 24,
      label: `تم تجهيز ${totalChunks} ${totalChunks === 1 ? "مقطع" : "مقاطع"} — جارِ قراءة النصوص وترجمتها...`,
      totalChunks,
      completedChunks: 0,
      mediaDurationSec: durationSec || undefined,
    });

    const concurrency = Math.min(4, totalChunks);
    await mapWithConcurrency(
      chunks,
      concurrency,
      async (chunk, idx) => {
        throwIfAborted(signal);
        const startStr = formatSecondsToTimestamp(chunk.startSec);
        const endSecBound = durationSec > 0 ? Math.min(durationSec, chunk.endSec) : chunk.endSec;
        const endStr = formatSecondsToTimestamp(endSecBound);
        const relDurStr = formatSecondsToTimestamp(Math.max(1, endSecBound - chunk.startSec));

        const chunkBuf = await fsp.readFile(chunk.filePath);
        let uploadedFileName: string | undefined;
        let chunkRes: TranslationResult;
        try {
          const blob = new Blob([new Uint8Array(chunkBuf)], { type: "video/mp4" });
          const uploaded = await ai.files.upload({
            file: blob,
            config: {
              mimeType: "video/mp4",
              displayName: `${fileName.slice(0, 60)}-part-${idx + 1}.mp4`,
            },
          });
          uploadedFileName = uploaded.name;
          let activeFile = uploaded;
          if (uploadedFileName && activeFile.state === "PROCESSING") {
            for (let attempt = 0; attempt < FILE_POLL_MAX_ATTEMPTS; attempt += 1) {
              await sleep(FILE_POLL_INTERVAL_MS, signal);
              activeFile = await ai.files.get({ name: uploadedFileName });
              if (activeFile.state === "ACTIVE") break;
              if (activeFile.state === "FAILED") {
                throw new Error("فشلت معالجة مقطع الفيديو.");
              }
            }
          }
          if (activeFile.state !== "ACTIVE" || !activeFile.uri) {
            throw new Error("استغرقت معالجة مقطع الفيديو وقتاً طويلاً.");
          }
          const fileUri = activeFile.uri;
          chunkRes = await generateWithModelFallback(
            ai,
            (model) => ({
              model,
              contents: [
                {
                  role: "user",
                  parts: [
                    { fileData: { fileUri, mimeType: "video/mp4" } },
                    {
                      text:
                        `Silent video clip ${idx + 1}/${totalChunks} of ${fileName} (covering ${startStr} to ${endStr}, clip length ${relDurStr}).\n` +
                        `Target language: ${targetName}.\n` +
                        `Read EVERY visible on-screen text, subtitle, caption, or slide from 00:00 to ${relDurStr} in chronological order without skipping or summarizing. ` +
                        `Use MM:SS timestamps relative to the start of THIS clip (00:00 to ${relDurStr}) in segments[].label. ` +
                        `If no readable text appears in this clip, return an empty segments array [].`,
                    },
                  ],
                },
              ],
              config: {
                systemInstruction,
                thinkingConfig: getFastThinkingConfig(model),
                maxOutputTokens: 32768,
                responseMimeType: "application/json",
                responseSchema: CHUNK_TRANSLATION_SCHEMA,
              },
            }),
            { signal },
          );
        } finally {
          if (uploadedFileName) {
            await ai.files.delete({ name: uploadedFileName }).catch(() => {});
          }
        }

        if (detectedLanguage === "غير محدد" && chunkRes.detectedLanguage !== "غير محدد") {
          detectedLanguage = chunkRes.detectedLanguage;
        }
        if (idx === 0 && chunkRes.title && chunkRes.title !== "الترجمة") {
          title = chunkRes.title;
        }

        chunkSegmentsList[idx] = chunkRes.segments.map((s) => ({
          label: offsetSegmentTimestamp(s.label || "00:00", chunk.startSec),
          source: s.source,
          translation: s.translation,
        }));

        completedChunks += 1;
        onProgress?.({
          percent: Math.min(98, Math.round((completedChunks / totalChunks) * 74) + 24),
          label: `تمت ترجمة ${completedChunks} من ${totalChunks} مقاطع (${startStr} – ${endStr})...`,
          totalChunks,
          completedChunks,
          mediaDurationSec: durationSec || undefined,
          partialSegments: chunkSegmentsList.flat().slice(-80),
        });
      },
      signal,
    );

    const segments = chunkSegmentsList.flat();
    return {
      detectedLanguage,
      title,
      translatedText: segments.map((s) => s.translation.trim()).filter(Boolean).join("\n\n"),
      segments,
    };
  } finally {
    await fsp.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function detectActiveAudioWindows(
  mp3Path: string,
  knownDurationSec: number,
  signal?: AbortSignal,
): Promise<{
  durationSec: number;
  windows: Array<{ startSec: number; endSec: number }>;
}> {
  let durationSec = knownDurationSec;
  const silences: Array<{ start: number; end: number }> = [];

  try {
    const { stderr } = await runProcess(
      "ffmpeg",
      ["-i", mp3Path, "-af", "silencedetect=noise=-38dB:d=1.2", "-f", "null", "-"],
      signal,
      120_000,
    );

    if (durationSec <= 0) {
      const durMatch = stderr.match(/Duration:\s*(\d{1,3}):(\d{2}):(\d{2}(?:\.\d+)?)/);
      if (durMatch) {
        durationSec =
          Number(durMatch[1]) * 3600 + Number(durMatch[2]) * 60 + Number.parseFloat(durMatch[3]);
      }
    }

    let openStart: number | null = null;
    for (const line of stderr.split(/\r?\n/)) {
      const startMatch = line.match(/silence_start:\s*([0-9.]+)/);
      if (startMatch) {
        if (openStart === null) {
          openStart = Number.parseFloat(startMatch[1]);
        }
        continue;
      }
      const endMatch = line.match(/silence_end:\s*([0-9.]+)/);
      if (endMatch) {
        const endVal = Number.parseFloat(endMatch[1]);
        const startVal = openStart ?? 0;
        openStart = null;
        if (Number.isFinite(startVal) && Number.isFinite(endVal) && endVal > startVal) {
          silences.push({ start: startVal, end: endVal });
        }
      }
    }

    if (durationSec <= 0) {
      const probed = await probeMediaInfo(mp3Path, signal);
      durationSec = probed.durationSec;
    }

    if (openStart !== null && durationSec > openStart) {
      silences.push({ start: openStart, end: durationSec });
    }
  } catch (err) {
    if ((err as { name?: string })?.name === "AbortError") throw err;
    if (durationSec <= 0) {
      const probed = await probeMediaInfo(mp3Path, signal);
      durationSec = probed.durationSec;
    }
  }

  if (durationSec <= 0) {
    return { durationSec: 0, windows: [] };
  }

  // Invert silences into active speech windows with 0.25s padding on boundaries
  const PAD = 0.25;
  const rawActive: Array<{ start: number; end: number }> = [];
  let cursor = 0;

  for (const sil of silences) {
    if (sil.start - cursor > 0.2) {
      rawActive.push({
        start: Math.max(0, cursor - PAD),
        end: Math.min(durationSec, sil.start + PAD),
      });
    }
    cursor = Math.max(cursor, sil.end);
  }
  if (durationSec - cursor > 0.2) {
    rawActive.push({
      start: Math.max(0, cursor - PAD),
      end: durationSec,
    });
  }

  // If the entire file had zero speech above noise floor, return empty windows cleanly
  if (rawActive.length === 0) {
    return { durationSec, windows: [] };
  }

  // Merge small natural pauses (<= 1.8s) as long as combined chunk stays <= 45s
  const merged: Array<{ start: number; end: number }> = [];
  for (const span of rawActive) {
    const prev = merged[merged.length - 1];
    if (prev && span.start - prev.end <= 1.8 && span.end - prev.start <= 45) {
      prev.end = Math.max(prev.end, span.end);
    } else {
      merged.push({ ...span });
    }
  }

  // Subdivide any long continuous speech span (> 48s) into balanced <= 45s windows
  const MAX_CHUNK_SEC = 45;
  const windows: Array<{ startSec: number; endSec: number }> = [];
  for (const span of merged) {
    const len = span.end - span.start;
    if (len <= 48) {
      windows.push({ startSec: span.start, endSec: span.end });
    } else {
      const parts = Math.ceil(len / MAX_CHUNK_SEC);
      const step = len / parts;
      for (let i = 0; i < parts; i += 1) {
        windows.push({
          startSec: span.start + i * step,
          endSec: i === parts - 1 ? span.end : span.start + (i + 1) * step,
        });
      }
    }
  }

  return { durationSec, windows };
}

async function translateFastAudioOrVideoViaFfmpeg(params: {
  inputPath: string;
  fileName: string;
  mimeType: string;
  sourceLang: string;
  targetLang: string;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  const { inputPath, fileName, sourceLang, targetLang, onProgress, signal } = params;
  throwIfAborted(signal);

  onProgress?.({ percent: 8, label: "جارِ فحص مدة الملف ومسار الصوت..." });
  const info = await probeMediaInfo(inputPath, signal);
  let durationSec = info.durationSec;

  if (!info.hasAudio && info.hasVideo) {
    return await translateSilentVideoSegmented({
      inputPath,
      fileName,
      durationSec,
      sourceLang,
      targetLang,
      onProgress,
      signal,
    });
  }

  const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), "nearfa-aud-"));
  try {
    onProgress?.({
      percent: 12,
      label:
        durationSec >= 60
          ? `استخراج الصوت وتقسيم الملف (${formatSecondsToTimestamp(durationSec)}) إلى مقاطع دقيقة للترجمة الكاملة...`
          : "جارِ استخراج المسار الصوتي للترجمة السريعة...",
      mediaDurationSec: durationSec || undefined,
    });

    const fullMp3Path = path.join(tmpDir, "full.mp3");
    try {
      await runProcess(
        "ffmpeg",
        ["-y", "-i", inputPath, "-vn", "-ac", "1", "-ar", "16000", "-b:a", "24k", fullMp3Path],
        signal,
        300_000,
      );
    } catch (ffmpegErr) {
      if ((ffmpegErr as { name?: string })?.name === "AbortError") throw ffmpegErr;
      const msg = String((ffmpegErr as { message?: string })?.message ?? ffmpegErr ?? "").toLowerCase();
      if (info.hasVideo && (msg.includes("does not contain any stream") || msg.includes("no audio"))) {
        return await translateSilentVideoSegmented({
          inputPath,
          fileName,
          durationSec,
          sourceLang,
          targetLang,
          onProgress,
          signal,
        });
      }
      throw ffmpegErr;
    }

    const detected = await detectActiveAudioWindows(fullMp3Path, durationSec, signal);
    if (detected.durationSec > 0) {
      durationSec = detected.durationSec;
    }

    let windows = detected.windows;
    if (windows.length === 0 && durationSec > 0) {
      // Pure silence across the entire audio stream — return cleanly without hallucinating dialogue
      return {
        detectedLanguage: "غير محدد",
        title: fileName.replace(/\.[^.]+$/, "") || "ترجمة الملف",
        translatedText: "",
        segments: [],
      };
    }

    if (windows.length === 0) {
      windows = [{ startSec: 0, endSec: 50 }];
    }

    const ai = getAiClient();
    const { systemInstruction, targetName } = getTargetLanguageInstruction(targetLang, sourceLang);
    const totalChunks = windows.length;
    let completedChunks = 0;

    onProgress?.({
      percent: 22,
      label: `تم تجهيز ${totalChunks} ${totalChunks === 1 ? "مقطع صوتي" : "مقاطع صوتية"} — جارِ النسخ والترجمة المتوازية...`,
      totalChunks,
      completedChunks: 0,
      mediaDurationSec: durationSec || undefined,
    });

    const chunkSegmentsList: TranslationSegment[][] = new Array(totalChunks).fill([]);
    let detectedLanguage = "غير محدد";
    let title = fileName.replace(/\.[^.]+$/, "") || "ترجمة الفيديو";

    const processAudioSegment = async (
      segPath: string,
      absStartSec: number,
      absEndSec: number,
      partLabel: string,
      depth: number,
    ): Promise<{ detectedLanguage: string; title: string; segments: TranslationSegment[] }> => {
      throwIfAborted(signal);
      const chunkBuf = await fsp.readFile(segPath);
      if (chunkBuf.length < 400) {
        return { detectedLanguage: "غير محدد", title: "", segments: [] };
      }

      const spanSec = Math.max(1, absEndSec - absStartSec);
      const startStr = formatSecondsToTimestamp(absStartSec);
      const endStr = formatSecondsToTimestamp(absEndSec);
      const relDurationStr = formatSecondsToTimestamp(spanSec);

      const { result: chunkRes, truncated } = await generateChunkWithModelFallback(
        ai,
        (model) => ({
          model,
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    data: chunkBuf.toString("base64"),
                    mimeType: "audio/mpeg",
                  },
                },
                {
                  text:
                    `File: ${fileName} (${partLabel}, covering ${startStr} to ${endStr}, clip length ${relDurationStr}).\n` +
                    `Target language: ${targetName}.\n` +
                    `CRITICAL INSTRUCTIONS:\n` +
                    `1. Listen carefully to the ENTIRE audio clip from 00:00 all the way to ${relDurationStr}.\n` +
                    `2. Transcribe ONLY words you ACTUALLY hear spoken. NEVER invent, guess, or hallucinate dialogue during silence, pauses, or instrumental music.\n` +
                    `3. Do NOT stop early, do NOT summarize, and do NOT skip any spoken sentence anywhere in the clip.\n` +
                    `4. Put the verbatim spoken words in segments[].source and their accurate translation into ${targetName} in segments[].translation, with chronological MM:SS timestamps relative to THIS clip (00:00 to ${relDurationStr}) in segments[].label.\n` +
                    `5. If there is NO spoken dialogue in this clip, return an empty segments array [].`,
                },
              ],
            },
          ],
          config: {
            systemInstruction,
            thinkingConfig: getFastThinkingConfig(model),
            maxOutputTokens: 32768,
            responseMimeType: "application/json",
            responseSchema: CHUNK_TRANSLATION_SCHEMA,
          },
        }),
        { signal },
      );

      // Safety valve: if super-fast speech ever hits MAX_TOKENS on a clip >18s, auto-split in half!
      if (truncated && spanSec > 18 && depth < 2) {
        const halfDur = spanSec / 2;
        const leftPath = path.join(tmpDir, `sub_${crypto.randomUUID()}_a.mp3`);
        const rightPath = path.join(tmpDir, `sub_${crypto.randomUUID()}_b.mp3`);
        try {
          await runProcess(
            "ffmpeg",
            ["-y", "-i", segPath, "-t", halfDur.toFixed(3), "-c", "copy", leftPath],
            signal,
            60_000,
          );
          await runProcess(
            "ffmpeg",
            ["-y", "-i", segPath, "-ss", halfDur.toFixed(3), "-c", "copy", rightPath],
            signal,
            60_000,
          );
          const leftOut = await processAudioSegment(
            leftPath,
            absStartSec,
            absStartSec + halfDur,
            `${partLabel}a`,
            depth + 1,
          );
          const rightOut = await processAudioSegment(
            rightPath,
            absStartSec + halfDur,
            absEndSec,
            `${partLabel}b`,
            depth + 1,
          );
          return {
            detectedLanguage:
              leftOut.detectedLanguage !== "غير محدد"
                ? leftOut.detectedLanguage
                : rightOut.detectedLanguage,
            title: leftOut.title || rightOut.title,
            segments: [...leftOut.segments, ...rightOut.segments],
          };
        } finally {
          await fsp.rm(leftPath, { force: true }).catch(() => {});
          await fsp.rm(rightPath, { force: true }).catch(() => {});
        }
      }

      const mappedSegs: TranslationSegment[] =
        chunkRes.segments.length > 0
          ? chunkRes.segments.map((s) => ({
              label: offsetSegmentTimestamp(s.label || "00:00", absStartSec),
              source: s.source,
              translation: s.translation,
            }))
          : chunkRes.translatedText
            ? [{ label: startStr, source: "", translation: chunkRes.translatedText }]
            : [];

      return {
        detectedLanguage: chunkRes.detectedLanguage,
        title: chunkRes.title,
        segments: mappedSegs,
      };
    };

    const concurrency = totalChunks >= 8 ? 6 : Math.min(5, totalChunks);
    await mapWithConcurrency(
      windows,
      concurrency,
      async (win, idx) => {
        throwIfAborted(signal);
        const clampedEnd = durationSec > 0 ? Math.min(durationSec, win.endSec) : win.endSec;
        const startStr = formatSecondsToTimestamp(win.startSec);
        const endStr = formatSecondsToTimestamp(clampedEnd);
        const sliceDur = Math.max(0.4, clampedEnd - win.startSec);
        const segPath = path.join(tmpDir, `slice_${String(idx).padStart(4, "0")}.mp3`);

        try {
          if (totalChunks === 1 && win.startSec <= 0.1 && (durationSec <= 0 || clampedEnd >= durationSec - 0.5)) {
            // Single full clip — reuse full.mp3 directly without copying
            const out = await processAudioSegment(
              fullMp3Path,
              win.startSec,
              clampedEnd,
              `segment 1/1`,
              0,
            );
            if (detectedLanguage === "غير محدد" && out.detectedLanguage !== "غير محدد") {
              detectedLanguage = out.detectedLanguage;
            }
            if (out.title && out.title !== "الترجمة") {
              title = out.title;
            }
            chunkSegmentsList[idx] = out.segments;
          } else {
            await runProcess(
              "ffmpeg",
              [
                "-y",
                "-ss",
                win.startSec.toFixed(3),
                "-t",
                sliceDur.toFixed(3),
                "-i",
                fullMp3Path,
                "-c",
                "copy",
                segPath,
              ],
              signal,
              60_000,
            );
            const out = await processAudioSegment(
              segPath,
              win.startSec,
              clampedEnd,
              `segment ${idx + 1}/${totalChunks}`,
              0,
            );
            if (detectedLanguage === "غير محدد" && out.detectedLanguage !== "غير محدد") {
              detectedLanguage = out.detectedLanguage;
            }
            if (idx === 0 && out.title && out.title !== "الترجمة") {
              title = out.title;
            }
            chunkSegmentsList[idx] = out.segments;
          }
        } finally {
          await fsp.rm(segPath, { force: true }).catch(() => {});
        }

        completedChunks += 1;
        const percent = Math.min(98, Math.round((completedChunks / totalChunks) * 74) + 24);
        onProgress?.({
          percent,
          label: `تمت ترجمة ${completedChunks} من ${totalChunks} مقاطع (${startStr} – ${endStr})...`,
          totalChunks,
          completedChunks,
          mediaDurationSec: durationSec || undefined,
          partialSegments: chunkSegmentsList.flat().slice(-80),
        });
      },
      signal,
    );

    const segments = chunkSegmentsList.flat();
    const translatedText = segments
      .map((s) => (s.translation || "").trim())
      .filter(Boolean)
      .join("\n\n");

    return {
      detectedLanguage,
      title,
      translatedText,
      segments,
    };
  } finally {
    await fsp.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function translateMediaBufferSinglePass(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  sourceLang: string;
  targetLang: string;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  const { buffer, fileName, mimeType, sourceLang, targetLang, onProgress, signal } = params;
  throwIfAborted(signal);
  const { systemInstruction, targetName } = getTargetLanguageInstruction(targetLang, sourceLang);
  const ai = getAiClient();

  const isVideoOrAudio = mimeType.startsWith("video/") || mimeType.startsWith("audio/");
  const mediaHint =
    mimeType === "application/pdf"
      ? "Read every readable page in this PDF document carefully and translate all content accurately and completely."
      : mimeType.startsWith("image/")
        ? "Read all text in this image in logical order (fixing broken line wraps) and translate it cleanly."
        : "Listen carefully to all speech (and inspect visible text if video), create chronological timestamped segments (MM:SS), and produce the complete clean translation.";

  const shouldUseFilesApi = mimeType.startsWith("video/") || buffer.length > INLINE_DATA_THRESHOLD_BYTES;

  if (!shouldUseFilesApi) {
    onProgress?.({ percent: 45, label: "جارِ قراءة وترجمة الملف..." });
    return await generateWithModelFallback(
      ai,
      (model) => ({
        model,
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  data: buffer.toString("base64"),
                  mimeType,
                },
              },
              {
                text: `File: ${fileName}\nTarget language: ${targetName}\n${mediaHint}`,
              },
            ],
          },
        ],
        config: {
          systemInstruction,
          thinkingConfig: getFastThinkingConfig(model),
          maxOutputTokens: 32768,
          responseMimeType: "application/json",
          responseSchema: TRANSLATION_RESPONSE_SCHEMA,
        },
      }),
      { signal },
    );
  }

  let uploadedFileName: string | undefined;
  try {
    onProgress?.({ percent: 25, label: "جارِ رفع الملف للمعالجة..." });
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
    const uploaded = await ai.files.upload({
      file: blob,
      config: {
        mimeType,
        displayName: fileName.slice(0, 120) || "uploaded-media",
      },
    });

    uploadedFileName = uploaded.name;
    let activeFile = uploaded;

    if (uploadedFileName && activeFile.state === "PROCESSING") {
      onProgress?.({ percent: 50, label: "جارِ تجهيز الوسائط للترجمة..." });
      for (let attempt = 0; attempt < FILE_POLL_MAX_ATTEMPTS; attempt += 1) {
        await sleep(FILE_POLL_INTERVAL_MS, signal);
        activeFile = await ai.files.get({ name: uploadedFileName });
        if (activeFile.state === "ACTIVE") break;
        if (activeFile.state === "FAILED") {
          throw new Error("فشلت معالجة الملف على الخادم.");
        }
      }
    }

    if (activeFile.state !== "ACTIVE" || !activeFile.uri) {
      throw new Error("استغرقت معالجة الملف وقتاً طويلاً. جرّب ملفاً أصغر حجماً.");
    }

    onProgress?.({ percent: 75, label: "جارِ استخراج الكلام والترجمة..." });
    const fileUri = activeFile.uri;
    const resolvedMime = activeFile.mimeType || mimeType;

    return await generateWithModelFallback(
      ai,
      (model) => ({
        model,
        contents: [
          {
            role: "user",
            parts: [
              {
                fileData: {
                  fileUri,
                  mimeType: resolvedMime,
                },
              },
              {
                text: `File: ${fileName} (${isVideoOrAudio ? "media stream" : "document"})\nTarget language: ${targetName}\n${mediaHint}`,
              },
            ],
          },
        ],
        config: {
          systemInstruction,
          thinkingConfig: getFastThinkingConfig(model),
          maxOutputTokens: 32768,
          responseMimeType: "application/json",
          responseSchema: TRANSLATION_RESPONSE_SCHEMA,
        },
      }),
      { signal },
    );
  } finally {
    if (uploadedFileName) {
      await ai.files.delete({ name: uploadedFileName }).catch(() => {});
    }
  }
}

export async function translateUploadedFilePath(params: {
  filePath: string;
  fileSizeBytes?: number;
  fileName: string;
  mimeType?: string;
  sourceLang?: string;
  targetLang?: string;
  pageRange?: PageRangeOptions;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  const { filePath, fileName, onProgress, signal } = params;
  throwIfAborted(signal);

  const stat = await fsp.stat(filePath);
  const sizeBytes = params.fileSizeBytes ?? stat.size;
  if (sizeBytes <= 0) {
    const err = new Error("الملف المرفوع فارغ.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }
  if (sizeBytes > MAX_TRANSLATE_FILE_BYTES) {
    const err = new Error("حجم الملف أكبر من 1.5 جيجابايت.") as Error & { status?: number };
    err.status = 413;
    throw err;
  }

  const ext = getFileExtension(fileName);
  const mimeType = resolveMimeType(fileName, params.mimeType);
  const targetLang = (params.targetLang || "ar").trim().toLowerCase();
  const sourceLang = (params.sourceLang || "auto").trim().toLowerCase();

  // Video & Audio files go straight to ultra-fast ffmpeg audio extraction + parallel chunking
  // without loading the entire 1GB video into Node heap memory!
  if (mimeType.startsWith("video/") || mimeType.startsWith("audio/")) {
    return await translateFastAudioOrVideoViaFfmpeg({
      inputPath: filePath,
      fileName,
      mimeType,
      sourceLang,
      targetLang,
      onProgress,
      signal,
    });
  }

  const buffer = await fsp.readFile(filePath);
  return await translateUploadedFile({
    buffer,
    fileName,
    mimeType,
    sourceLang,
    targetLang,
    pageRange: params.pageRange,
    onProgress,
    signal,
  });
}

export async function translateUploadedFile(params: {
  buffer: Buffer;
  fileName: string;
  mimeType?: string;
  sourceLang?: string;
  targetLang?: string;
  pageRange?: PageRangeOptions;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  const { buffer, fileName, pageRange, onProgress, signal } = params;
  throwIfAborted(signal);
  if (!buffer || buffer.length === 0) {
    const err = new Error("الملف المرفوع فارغ.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }
  if (buffer.length > MAX_TRANSLATE_FILE_BYTES) {
    const err = new Error("حجم الملف أكبر من 1.5 جيجابايت.") as Error & { status?: number };
    err.status = 413;
    throw err;
  }

  const ext = getFileExtension(fileName);
  const mimeType = resolveMimeType(fileName, params.mimeType);
  const targetLang = (params.targetLang || "ar").trim().toLowerCase();
  const sourceLang = (params.sourceLang || "auto").trim().toLowerCase();

  if (ext === "doc" || mimeType === "application/msword") {
    const err = new Error(
      "صيغة .doc القديمة غير مدعومة مباشرة. يرجى حفظ الملف بصيغة .docx أو PDF ثم رفعه.",
    ) as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  if (
    ext === "docx" ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    onProgress?.({ percent: 8, label: "جارِ استخراج صفحات ملف Word..." });
    const extracted = extractTextFromDocxBuffer(buffer);
    if (!extracted) {
      const err = new Error("لم يتم العثور على نص مقروء داخل ملف Word.") as Error & { status?: number };
      err.status = 400;
      throw err;
    }
    const allPages = splitDocumentTextIntoLogicalPages(extracted);
    const resolved = resolveEffectivePageRange(allPages.length, pageRange);
    const selectedPages: ExtractedPdfPage[] = [];
    for (let p = resolved.startPage; p <= resolved.endPage; p += 1) {
      selectedPages.push({ pageNum: p, text: allPages[p - 1] ?? "" });
    }
    return translateTextPdfPages({
      pages: selectedPages,
      numPages: resolved.totalPages,
      startPage: resolved.startPage,
      endPage: resolved.endPage,
      maxFreePages: resolved.maxFreePages,
      fileName,
      sourceLang,
      targetLang,
      onProgress,
      signal,
    });
  }

  if (TEXT_EXTENSIONS.has(ext) || mimeType.startsWith("text/") || mimeType === "application/json") {
    const text = buffer.toString("utf8");
    const allPages = splitDocumentTextIntoLogicalPages(text);
    if (allPages.length > 1) {
      const resolved = resolveEffectivePageRange(allPages.length, pageRange);
      const selectedPages: ExtractedPdfPage[] = [];
      for (let p = resolved.startPage; p <= resolved.endPage; p += 1) {
        selectedPages.push({ pageNum: p, text: allPages[p - 1] ?? "" });
      }
      return translateTextPdfPages({
        pages: selectedPages,
        numPages: resolved.totalPages,
        startPage: resolved.startPage,
        endPage: resolved.endPage,
        maxFreePages: resolved.maxFreePages,
        fileName,
        sourceLang,
        targetLang,
        onProgress,
        signal,
      });
    }
    return translatePlainText({
      text,
      sourceLang,
      targetLang,
      fileName,
      onProgress,
      signal,
    });
  }

  if (mimeType === "application/pdf") {
    onProgress?.({ percent: 6, label: "جارِ فحص صفحات ملف PDF..." });
    try {
      let totalPages = 1;
      try {
        const quickDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
        totalPages = Math.max(1, quickDoc.getPageCount());
      } catch {
        const probe = await extractPdfPagesText(buffer, { startPage: 1, endPage: 1 });
        totalPages = Math.max(1, probe.numPages);
      }

      const resolved = resolveEffectivePageRange(totalPages, pageRange);
      const { numPages, pages } = await extractPdfPagesText(buffer, {
        startPage: resolved.startPage,
        endPage: resolved.endPage,
      });
      const totalChars = pages.reduce((acc, p) => acc + p.text.length, 0);
      const nonEmptyCount = pages.filter((p) => p.text.length >= 25).length;
      const isTextPdf =
        totalChars >= 80 && nonEmptyCount / Math.max(1, pages.length) >= 0.25;

      if (isTextPdf) {
        return await translateTextPdfPages({
          pages,
          numPages,
          startPage: resolved.startPage,
          endPage: resolved.endPage,
          maxFreePages: resolved.maxFreePages,
          fileName,
          sourceLang,
          targetLang,
          onProgress,
          signal,
        });
      }

      return await translateScannedPdfInBatches({
        buffer,
        numPages,
        startPage: resolved.startPage,
        endPage: resolved.endPage,
        maxFreePages: resolved.maxFreePages,
        fileName,
        sourceLang,
        targetLang,
        onProgress,
        signal,
      });
    } catch (pdfErr) {
      if ((pdfErr as { name?: string })?.name === "AbortError") throw pdfErr;
      if ((pdfErr as { status?: number })?.status === 400) throw pdfErr;
      if (buffer.length > INLINE_DATA_THRESHOLD_BYTES) {
        throw pdfErr;
      }
    }
  }

  if (!SUPPORTED_MEDIA_MIMES.has(mimeType)) {
    const err = new Error(
      "صيغة هذا الملف غير مدعومة حالياً. الصيغ المدعومة: الصور، PDF، الفيديو، الصوت، Word (.docx)، والملفات النصية.",
    ) as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  // All audio and video files (even compressed multi-minute audio < 2MB) route through ffmpeg
  // so multi-minute / 1-hour+ media splits into crisp <=50s segments with zero 1-minute truncation.
  if (mimeType.startsWith("video/") || mimeType.startsWith("audio/")) {
    const tmpPath = path.join(os.tmpdir(), `nearfa-in-${crypto.randomUUID()}.${ext || "mp4"}`);
    try {
      await fsp.writeFile(tmpPath, buffer);
      return await translateFastAudioOrVideoViaFfmpeg({
        inputPath: tmpPath,
        fileName,
        mimeType,
        sourceLang,
        targetLang,
        onProgress,
        signal,
      });
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") throw err;
      if (isAuthOrFatalError(err) || isQuotaOrRateError(err)) throw err;
      const msg = String((err as { message?: string })?.message ?? err ?? "");
      if (!msg.includes("ffmpeg") && !msg.includes("ffprobe") && !msg.includes("استخراج الصوت")) {
        throw err;
      }
      // If ffmpeg itself failed on an exotic single file, fall back cleanly to single-pass Gemini
    } finally {
      await fsp.rm(tmpPath, { force: true }).catch(() => {});
    }
  }

  return await translateMediaBufferSinglePass({
    buffer,
    fileName,
    mimeType,
    sourceLang,
    targetLang,
    onProgress,
    signal,
  });
}

const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

async function normalizeAndValidateUrl(rawUrl: string): Promise<URL> {
  let candidate = rawUrl.trim();
  if (!candidate) {
    const err = new Error("يرجى لصق رابط الفيديو أو الصفحة أولاً.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    return await assertSafeExternalUrl(candidate);
  } catch (err) {
    if (err instanceof Error && (err as { status?: number }).status === 400) {
      throw err;
    }
    const wrapped = new Error("الرابط غير صالح أو غير مسموح به.") as Error & { status?: number };
    wrapped.status = 400;
    throw wrapped;
  }
}

function extractYouTubeVideoId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\.|^m\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    const vParam = url.searchParams.get("v");
    if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) return vParam;
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length >= 2 && ["shorts", "live", "embed", "v"].includes(parts[0])) {
      return /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1]) ? parts[1] : null;
    }
  }
  return null;
}

function isTikTokUrl(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  return host === "tiktok.com" || host.endsWith(".tiktok.com");
}

function formatSecondsToTimestamp(secTotal: number): string {
  const safe = Math.max(0, Math.floor(secTotal));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function parseVttOrSrtCues(raw: string): Array<{ label: string; text: string }> {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const cues: Array<{ label: string; text: string }> = [];
  const tsRe = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})[.,]\d{3}\s+-->/;

  let currentLabel = "";
  let currentText: string[] = [];

  const flush = () => {
    const clean = currentText
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();
    if (clean) {
      cues.push({ label: currentLabel || "00:00", text: clean });
    }
    currentLabel = "";
    currentText = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flush();
      continue;
    }
    if (line === "WEBVTT" || /^\d+$/.test(line) || line.startsWith("NOTE ")) continue;
    const match = line.match(tsRe);
    if (match) {
      flush();
      const hrs = match[1] ? Number(match[1]) : 0;
      const mins = Number(match[2]);
      const secs = Number(match[3]);
      currentLabel = formatSecondsToTimestamp(hrs * 3600 + mins * 60 + secs);
      continue;
    }
    if (currentLabel) {
      currentText.push(line);
    }
  }
  flush();
  return cues;
}

async function translateBatchViaClients5MultiQ(params: {
  texts: string[];
  sourceLang: string;
  targetLang: string;
}): Promise<{ translations: string[]; detectedLangCode?: string } | null> {
  const { texts, sourceLang, targetLang } = params;
  if (texts.length === 0) return { translations: [] };
  const sl = toClients5LangCode(sourceLang);
  const tl = toClients5LangCode(targetLang || "ar");

  try {
    const form = new URLSearchParams();
    for (const t of texts) form.append("q", t);
    const res = await fetch(
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          "User-Agent": BROWSER_USER_AGENT,
        },
        body: form,
        signal: AbortSignal.timeout(20_000),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data) || data.length !== texts.length) return null;

    let detectedLangCode: string | undefined;
    const translations = data.map((row) => {
      if (typeof row === "string") return sanitizeCleanText(row);
      if (Array.isArray(row) && typeof row[0] === "string") {
        if (!detectedLangCode && typeof row[1] === "string") detectedLangCode = row[1];
        return sanitizeCleanText(row[0]);
      }
      return "";
    });
    return { translations, detectedLangCode };
  } catch {
    return null;
  }
}

async function translateTimestampedSpeechCues(params: {
  cues: Array<{ label: string; text: string }>;
  title: string;
  sourceLang: string;
  targetLang: string;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  throwIfAborted(params.signal);
  // Group adjacent cues into ~340-char readable spoken sentences
  const grouped: Array<{ label: string; text: string }> = [];
  let bufLabel = "";
  let bufText = "";

  for (const cue of params.cues) {
    if (!bufLabel) bufLabel = cue.label;
    bufText = bufText ? `${bufText} ${cue.text}` : cue.text;
    if (bufText.length >= 320 || /[.!?؟。]$/.test(bufText.trim())) {
      grouped.push({ label: bufLabel, text: bufText.trim() });
      bufLabel = "";
      bufText = "";
    }
  }
  if (bufText.trim()) {
    grouped.push({ label: bufLabel || "00:00", text: bufText.trim() });
  }

  const total = grouped.length;
  // Batch 40 segments per clients5 multi-q HTTP call -> 1 hour video (~350 segments) finishes in ~2 seconds!
  const BATCH_SIZE = 40;
  const batches: Array<{ startIdx: number; items: Array<{ label: string; text: string }> }> = [];
  for (let i = 0; i < grouped.length; i += BATCH_SIZE) {
    batches.push({ startIdx: i, items: grouped.slice(i, i + BATCH_SIZE) });
  }

  let completedSegs = 0;
  params.onProgress?.({
    percent: 20,
    label: `تم استخراج النص المنطوق (${total} مقطع) — جارِ الترجمة السريعة...`,
    totalChunks: total,
    completedChunks: 0,
  });

  const segments: TranslationSegment[] = new Array(total);
  let detectedCode: string | undefined;

  await mapWithConcurrency(
    batches,
    5,
    async (batch) => {
      throwIfAborted(params.signal);
      const multi = await translateBatchViaClients5MultiQ({
        texts: batch.items.map((x) => x.text),
        sourceLang: params.sourceLang,
        targetLang: params.targetLang,
      });

      if (multi && multi.translations.length === batch.items.length) {
        if (!detectedCode && multi.detectedLangCode) detectedCode = multi.detectedLangCode;
        batch.items.forEach((item, j) => {
          segments[batch.startIdx + j] = {
            label: item.label,
            source: item.text,
            translation: multi.translations[j] || item.text,
          };
        });
      } else {
        for (let j = 0; j < batch.items.length; j += 1) {
          throwIfAborted(params.signal);
          const single = await translateSingleTextChunk({
            text: batch.items[j].text,
            label: batch.items[j].label,
            sourceLang: params.sourceLang,
            targetLang: params.targetLang,
            preferFast: true,
            signal: params.signal,
          });
          segments[batch.startIdx + j] = single.segment;
        }
      }

      completedSegs += batch.items.length;
      params.onProgress?.({
        percent: Math.min(98, Math.round((completedSegs / total) * 78) + 20),
        label: `تمت ترجمة ${completedSegs} من ${total} مقاطع...`,
        totalChunks: total,
        completedChunks: completedSegs,
        partialSegments: segments.filter(Boolean).slice(-80),
      });
    },
    params.signal,
  );

  const detectedLanguage =
    params.sourceLang !== "auto"
      ? formatDetectedLangArabic(params.sourceLang)
      : formatDetectedLangArabic(detectedCode);
  const translatedText = segments.map((s) => s.translation).filter(Boolean).join("\n");

  return {
    detectedLanguage,
    title: params.title || "ترجمة الفيديو",
    translatedText,
    segments,
  };
}

async function fetchUrlBytesSafe(
  urlStr: string,
  extraHeaders?: Record<string, string>,
  signal?: AbortSignal,
): Promise<{
  buffer: Buffer;
  contentType: string;
  finalUrl: string;
  cookies: string;
}> {
  const timeoutSig = AbortSignal.timeout(180_000);
  const combinedSig = signal ? AbortSignal.any([signal, timeoutSig]) : timeoutSig;
  const { response: res, finalUrl } = await safeExternalFetch(urlStr, {
    headers: {
      "User-Agent": BROWSER_USER_AGENT,
      "Accept-Language": "en-US,en;q=0.9,ar;q=0.8",
      ...(extraHeaders ?? {}),
    },
    signal: combinedSig,
  });

  if (!res.ok) {
    throw new Error(`تعذر الوصول إلى الرابط (رمز الحالة ${res.status}).`);
  }

  const contentLengthHeader = Number(res.headers.get("content-length") || "0");
  if (contentLengthHeader > MAX_TRANSLATE_FILE_BYTES) {
    const err = new Error("حجم الملف في الرابط يتجاوز 1.5 جيجابايت.") as Error & { status?: number };
    err.status = 413;
    throw err;
  }

  const reader = res.body?.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  if (reader) {
    while (true) {
      throwIfAborted(signal);
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > MAX_TRANSLATE_FILE_BYTES) {
          await reader.cancel().catch(() => {});
          const err = new Error("حجم المحتوى في الرابط يتجاوز 1.5 جيجابايت.") as Error & {
            status?: number;
          };
          err.status = 413;
          throw err;
        }
        chunks.push(value);
      }
    }
  } else {
    const arr = new Uint8Array(await res.arrayBuffer());
    totalBytes = arr.byteLength;
    chunks.push(arr);
  }

  const getSetCookie = (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  const cookieList = typeof getSetCookie === "function" ? getSetCookie.call(res.headers) : [];
  const cookieHeader = cookieList.map((c) => c.split(";")[0]).filter(Boolean).join("; ");

  return {
    buffer: Buffer.concat(chunks, totalBytes),
    contentType: (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase(),
    finalUrl,
    cookies: cookieHeader || res.headers.get("set-cookie") || "",
  };
}

function extractBalancedJsonArray(source: string, keyRegex: RegExp): string | null {
  const match = keyRegex.exec(source);
  if (!match) return null;
  let i = match.index + match[0].length;
  while (i < source.length && /\s/.test(source[i])) i += 1;
  if (source[i] !== "[") return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let j = i; j < source.length; j += 1) {
    const ch = source[j];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === "[") {
      depth += 1;
    } else if (ch === "]") {
      depth -= 1;
      if (depth === 0) {
        return source.slice(i, j + 1);
      }
    }
  }
  return null;
}

async function tryTranslateYouTube(params: {
  videoId: string;
  sourceLang: string;
  targetLang: string;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  throwIfAborted(params.signal);
  const canonicalUrl = `https://www.youtube.com/watch?v=${params.videoId}`;
  params.onProgress?.({ percent: 10, label: "جارِ فحص فيديو يوتيوب..." });

  let videoTitle = "فيديو يوتيوب";
  let durationSec = 0;

  try {
    const page = await fetchUrlBytesSafe(`${canonicalUrl}&hl=en`, undefined, params.signal);
    const html = page.buffer.toString("utf8");

    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    if (titleMatch?.[1]) {
      videoTitle = decodeXmlEntities(titleMatch[1].replace(/\s*-\s*YouTube\s*$/i, "").trim()) || videoTitle;
    }

    const lenMatch = html.match(/"lengthSeconds"\s*:\s*"(\d+)"/);
    if (lenMatch?.[1]) {
      durationSec = Number.parseInt(lenMatch[1], 10) || 0;
    } else {
      const approxMatch = html.match(/"approxDurationMs"\s*:\s*"(\d+)"/);
      if (approxMatch?.[1]) {
        durationSec = Math.round((Number.parseInt(approxMatch[1], 10) || 0) / 1000);
      }
    }

    const captionJson = extractBalancedJsonArray(html, /"captionTracks"\s*:/);
    if (captionJson) {
      const tracks = JSON.parse(captionJson) as Array<{
        baseUrl?: string;
        languageCode?: string;
        kind?: string;
      }>;
      const preferred =
        (params.sourceLang !== "auto"
          ? tracks.find((t) => t.languageCode?.startsWith(params.sourceLang))
          : undefined) ||
        tracks.find((t) => t.languageCode?.startsWith("en") && t.kind !== "asr") ||
        tracks.find((t) => t.kind !== "asr") ||
        tracks[0];

      if (preferred?.baseUrl) {
        const { response: capRes } = await safeExternalFetch(preferred.baseUrl, {
          headers: { "User-Agent": BROWSER_USER_AGENT, Cookie: page.cookies },
          signal: AbortSignal.timeout(15_000),
        });
        const capXml = await capRes.text();
        if (capXml && (capXml.includes("<text") || capXml.includes("<p "))) {
          const cues: Array<{ label: string; text: string }> = [];
          if (capXml.includes("<text")) {
            const re = /<text\b[^>]*start="([^"]+)"[^>]*>([\s\S]*?)<\/text>/g;
            let m: RegExpExecArray | null;
            while ((m = re.exec(capXml)) !== null) {
              const sec = Number.parseFloat(m[1]) || 0;
              const txt = decodeXmlEntities(m[2].replace(/<[^>]+>/g, " "))
                .replace(/\s+/g, " ")
                .trim();
              if (txt) {
                cues.push({ label: formatSecondsToTimestamp(sec), text: txt });
              }
            }
          } else {
            const re = /<p\b[^>]*t="(\d+)"[^>]*>([\s\S]*?)<\/p>/g;
            let m: RegExpExecArray | null;
            while ((m = re.exec(capXml)) !== null) {
              const sec = (Number.parseInt(m[1], 10) || 0) / 1000;
              const txt = decodeXmlEntities(m[2].replace(/<[^>]+>/g, " "))
                .replace(/\s+/g, " ")
                .trim();
              if (txt) {
                cues.push({ label: formatSecondsToTimestamp(sec), text: txt });
              }
            }
          }
          if (cues.length > 0) {
            return await translateTimestampedSpeechCues({
              cues,
              title: videoTitle,
              sourceLang: params.sourceLang,
              targetLang: params.targetLang,
              onProgress: params.onProgress,
              signal: params.signal,
            });
          }
        }
      }
    }
  } catch (err) {
    if ((err as { name?: string })?.name === "AbortError") throw err;
    // Fall through to Gemini native YouTube transcription
  }

  const ai = getAiClient();
  const { systemInstruction, targetName } = getTargetLanguageInstruction(
    params.targetLang,
    params.sourceLang,
  );

  // Split any YouTube video > 65s without captions into tight 55-second windows via videoMetadata
  // so multi-minute and 1-hour+ videos never truncate at 1 minute!
  if (durationSec > 65) {
    const windowSec = 55;
    const windows: Array<{ start: number; end: number }> = [];
    for (let s = 0; s < durationSec; s += windowSec) {
      windows.push({ start: s, end: Math.min(durationSec, s + windowSec) });
    }
    let completed = 0;
    const segLists: TranslationSegment[][] = new Array(windows.length).fill([]);
    let detectedLanguage = "غير محدد";

    params.onProgress?.({
      percent: 20,
      label: `تقسيم الفيديو (${formatSecondsToTimestamp(durationSec)}) إلى ${windows.length} مقاطع للمعالجة المتوازية...`,
      totalChunks: windows.length,
      completedChunks: 0,
      mediaDurationSec: durationSec,
    });

    await mapWithConcurrency(
      windows,
      5,
      async (win, idx) => {
        throwIfAborted(params.signal);
        const startLabel = formatSecondsToTimestamp(win.start);
        const endLabel = formatSecondsToTimestamp(win.end);
        const clipSpanStr = formatSecondsToTimestamp(Math.max(1, win.end - win.start));
        const res = await generateWithModelFallback(
          ai,
          (model) => ({
            model,
            contents: [
              {
                role: "user",
                parts: [
                  {
                    fileData: { fileUri: canonicalUrl },
                    videoMetadata: {
                      startOffset: `${win.start}s`,
                      endOffset: `${win.end}s`,
                    },
                  },
                  {
                    text:
                      `Video title: ${videoTitle} (part ${idx + 1}/${windows.length}: ${startLabel} to ${endLabel}, duration ${clipSpanStr}).\n` +
                      `Target language: ${targetName}.\n` +
                      `Transcribe ALL spoken words and important on-screen text across the entire window from ${startLabel} to ${endLabel} without skipping or summarizing. ` +
                      `Set segments[].label to chronological MM:SS timestamps. If no speech/text appears in this window, return segments: [].`,
                  },
                ],
              },
            ],
            config: {
              systemInstruction,
              thinkingConfig: getFastThinkingConfig(model),
              maxOutputTokens: 32768,
              responseMimeType: "application/json",
              responseSchema: CHUNK_TRANSLATION_SCHEMA,
            },
          }),
          { signal: params.signal },
        );

        if (detectedLanguage === "غير محدد" && res.detectedLanguage !== "غير محدد") {
          detectedLanguage = res.detectedLanguage;
        }
        segLists[idx] =
          res.segments.length > 0
            ? res.segments.map((s) => ({
                label: formatWindowSegmentLabel(s.label || "00:00", win.start, win.end),
                source: s.source,
                translation: s.translation,
              }))
            : res.translatedText
              ? [{ label: startLabel, source: "", translation: res.translatedText }]
              : [];

        completed += 1;
        params.onProgress?.({
          percent: Math.min(98, Math.round((completed / windows.length) * 76) + 22),
          label: `تمت ترجمة ${completed} من ${windows.length} مقاطع (${startLabel} – ${endLabel})...`,
          totalChunks: windows.length,
          completedChunks: completed,
          mediaDurationSec: durationSec,
          partialSegments: segLists.flat().slice(-80),
        });
      },
      params.signal,
    );

    const segments = segLists.flat();
    return {
      detectedLanguage,
      title: videoTitle,
      translatedText: segments.map((s) => s.translation).filter(Boolean).join("\n\n"),
      segments,
    };
  }

  params.onProgress?.({
    percent: 40,
    label: "جارِ الاستماع لفيديو يوتيوب وكتابة الكلام وترجمته...",
    mediaDurationSec: durationSec || undefined,
  });

  return await generateWithModelFallback(
    ai,
    (model) => ({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              fileData: {
                fileUri: canonicalUrl,
              },
            },
            {
              text: `Video title: ${videoTitle}\nTarget language: ${targetName}.\nListen carefully to all spoken words in this YouTube video (and read important visible on-screen text), write out the chronological transcript with MM:SS timestamps in segments (source = spoken words, translation = accurate clean translation), and provide the complete clean translation in translatedText.`,
            },
          ],
        },
      ],
      config: {
        systemInstruction,
        thinkingConfig: getFastThinkingConfig(model),
        maxOutputTokens: 32768,
        responseMimeType: "application/json",
        responseSchema: TRANSLATION_RESPONSE_SCHEMA,
      },
    }),
    { signal: params.signal },
  );
}

function unescapeTikTokUrl(raw: string): string {
  return raw
    .replace(/\\u002F/gi, "/")
    .replace(/\\u0026/gi, "&")
    .replace(/\\\//g, "/")
    .trim();
}

async function tryTranslateTikTok(params: {
  url: URL;
  sourceLang: string;
  targetLang: string;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  throwIfAborted(params.signal);
  params.onProgress?.({ percent: 12, label: "جارِ جلب فيديو تيك توك..." });
  const page = await fetchUrlBytesSafe(params.url.href, undefined, params.signal);
  const html = page.buffer.toString("utf8");

  let descTitle = "";
  let playUrl = "";
  let subtitleUrl = "";

  const universalMatch = html.match(
    /<script[^>]*id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/i,
  );
  if (universalMatch?.[1]) {
    try {
      const json = JSON.parse(universalMatch[1]) as Record<string, unknown>;
      const defaultScope = (json.__DEFAULT_SCOPE__ ?? {}) as Record<string, unknown>;
      const videoDetail = (defaultScope["webapp.video-detail"] ?? {}) as Record<string, unknown>;
      const itemInfo = (videoDetail.itemInfo ?? {}) as Record<string, unknown>;
      const itemStruct = (itemInfo.itemStruct ?? {}) as Record<string, unknown>;

      if (typeof itemStruct.desc === "string") {
        descTitle = itemStruct.desc.trim();
      }

      const videoObj = (itemStruct.video ?? {}) as Record<string, unknown>;
      if (typeof videoObj.playAddr === "string" && videoObj.playAddr.startsWith("http")) {
        playUrl = videoObj.playAddr;
      } else if (
        typeof videoObj.downloadAddr === "string" &&
        videoObj.downloadAddr.startsWith("http")
      ) {
        playUrl = videoObj.downloadAddr;
      }

      const subs = Array.isArray(videoObj.subtitleInfos)
        ? (videoObj.subtitleInfos as Array<{ Url?: string; Format?: string; LanguageCodeName?: string }>)
        : [];
      const bestSub =
        subs.find((s) => s.Url && s.LanguageCodeName?.startsWith("en")) ||
        subs.find((s) => s.Url);
      if (bestSub?.Url) {
        subtitleUrl = bestSub.Url;
      }
    } catch {
      // ignore JSON parse issues and fallback to regex below
    }
  }

  if (!playUrl) {
    const playMatch = html.match(/"playAddr":"(https?:[^"]+)"/);
    if (playMatch?.[1]) playUrl = unescapeTikTokUrl(playMatch[1]);
  }

  // 1. If TikTok speech captions (VTT/SRT) exist, translate them cleanly
  if (subtitleUrl) {
    try {
      const cap = await fetchUrlBytesSafe(subtitleUrl, { Referer: "https://www.tiktok.com/" }, params.signal);
      const rawVtt = cap.buffer.toString("utf8");
      const cues = parseVttOrSrtCues(rawVtt);
      if (cues.length > 0) {
        return await translateTimestampedSpeechCues({
          cues,
          title: descTitle || "فيديو تيك توك",
          sourceLang: params.sourceLang,
          targetLang: params.targetLang,
          onProgress: params.onProgress,
          signal: params.signal,
        });
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") throw err;
      // continue to direct video audio transcription
    }
  }

  // 2. Download the actual MP4 stream and transcribe & translate the spoken voice
  if (playUrl) {
    try {
      params.onProgress?.({
        percent: 28,
        label: "جارِ تحميل مقطع الفيديو لاستخراج الكلام وترجمته...",
      });
      const media = await fetchUrlBytesSafe(playUrl, {
        Referer: "https://www.tiktok.com/",
        Cookie: page.cookies,
      }, params.signal);
      if (media.buffer.length > 10_000) {
        return await translateUploadedFile({
          buffer: media.buffer,
          fileName: "tiktok-video.mp4",
          mimeType: media.contentType.startsWith("video/") ? media.contentType : "video/mp4",
          sourceLang: params.sourceLang,
          targetLang: params.targetLang,
          onProgress: params.onProgress,
          signal: params.signal,
        });
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") throw err;
      // fall through to caption description fallback if CDN rejects
    }
  }

  if (descTitle) {
    return await translatePlainText({
      text: descTitle,
      sourceLang: params.sourceLang,
      targetLang: params.targetLang,
      fileName: "tiktok-caption.txt",
      onProgress: params.onProgress,
      signal: params.signal,
    });
  }

  throw new Error("تعذر استخراج الصوت أو الفيديو من رابط تيك توك. تأكد أن المقطع عام وليس خاصاً.");
}

function extractMetaOrMediaFromHtml(html: string, baseUrl: string): {
  title: string;
  mediaUrl: string;
  articleText: string;
} {
  const titleMatch =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch?.[1] ? decodeXmlEntities(titleMatch[1]).trim() : "";

  const videoPatterns = [
    /<meta[^>]+property=["']og:video:secure_url["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+property=["']og:video:url["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+property=["']og:video["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+name=["']twitter:player:stream["'][^>]+content=["']([^"']+)["']/i,
    /"contentUrl"\s*:\s*"(https?:[^"]+)"/i,
    /<video[^>]+src=["']([^"']+)["']/i,
    /<source[^>]+src=["']([^"']+)["'][^>]*type=["'](?:video|audio)\//i,
    /<audio[^>]+src=["']([^"']+)["']/i,
  ];

  let mediaUrl = "";
  for (const re of videoPatterns) {
    const m = html.match(re);
    if (m?.[1]) {
      try {
        const resolved = new URL(decodeXmlEntities(m[1]).trim(), baseUrl);
        if (
          (resolved.protocol === "http:" || resolved.protocol === "https:") &&
          !/\.m3u8(\?|$)/i.test(resolved.href) &&
          !isBlockedHostnameSyntax(resolved.hostname)
        ) {
          mediaUrl = resolved.href;
          break;
        }
      } catch {
        // ignore invalid candidate
      }
    }
  }

  const strippedHtml = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, " ")
    .replace(/<footer\b[\s\S]*?<\/footer>/gi, " ")
    .replace(/<aside\b[\s\S]*?<\/aside>/gi, " ")
    .replace(/<form\b[\s\S]*?<\/form>/gi, " ");

  const extractBlocks = (src: string): string[] => {
    const seen = new Set<string>();
    const out: string[] = [];
    const blockMatches = src.matchAll(
      /<(?:h1|h2|h3|h4|p|blockquote|li|figcaption)\b[^>]*>([\s\S]*?)<\/(?:h1|h2|h3|h4|p|blockquote|li|figcaption)>/gi,
    );
    for (const match of blockMatches) {
      const text = decodeXmlEntities(match[1].replace(/<[^>]+>/g, " "))
        .replace(/\s+/g, " ")
        .trim();
      if (text.length >= 18 && !seen.has(text)) {
        seen.add(text);
        out.push(text);
      }
    }
    return out;
  };

  // Prioritize <article> or <main> content so menus/sidebars don't pollute article translations
  const primaryRegionMatch =
    strippedHtml.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i) ||
    strippedHtml.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const primaryBlocks = primaryRegionMatch?.[1] ? extractBlocks(primaryRegionMatch[1]) : [];
  const paragraphs =
    primaryBlocks.join(" ").length >= 260 ? primaryBlocks : extractBlocks(strippedHtml);

  const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
  const descText = descMatch?.[1] ? decodeXmlEntities(descMatch[1]).trim() : "";

  const articleText = paragraphs.length > 0
    ? [title, ...paragraphs].filter(Boolean).join("\n\n")
    : [title, descText].filter(Boolean).join("\n\n");

  return { title, mediaUrl, articleText };
}

export async function translateFromUrl(params: {
  url: string;
  sourceLang?: string;
  targetLang?: string;
  onProgress?: ProgressCallback;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  throwIfAborted(params.signal);
  const parsedUrl = await normalizeAndValidateUrl(params.url);
  const sourceLang = (params.sourceLang || "auto").trim().toLowerCase();
  const targetLang = (params.targetLang || "ar").trim().toLowerCase();
  const { onProgress, signal } = params;

  const ytId = extractYouTubeVideoId(parsedUrl);
  if (ytId) {
    return await tryTranslateYouTube({
      videoId: ytId,
      sourceLang,
      targetLang,
      onProgress,
      signal,
    });
  }

  if (isTikTokUrl(parsedUrl)) {
    return await tryTranslateTikTok({
      url: parsedUrl,
      sourceLang,
      targetLang,
      onProgress,
      signal,
    });
  }

  onProgress?.({ percent: 12, label: "جارِ فتح الرابط وفحص المحتوى..." });
  const fetched = await fetchUrlBytesSafe(parsedUrl.href, undefined, signal);

  const isDirectBinary =
    fetched.contentType.startsWith("video/") ||
    fetched.contentType.startsWith("audio/") ||
    fetched.contentType.startsWith("image/") ||
    fetched.contentType === "application/pdf" ||
    fetched.contentType === "text/vtt" ||
    fetched.contentType === "text/plain" ||
    fetched.contentType.includes("wordprocessingml");

  if (isDirectBinary) {
    const urlPathName = new URL(fetched.finalUrl).pathname.split("/").pop() || "media-file";
    return await translateUploadedFile({
      buffer: fetched.buffer,
      fileName: urlPathName,
      mimeType: fetched.contentType,
      sourceLang,
      targetLang,
      onProgress,
      signal,
    });
  }

  const html = fetched.buffer.toString("utf8");
  const { title, mediaUrl, articleText } = extractMetaOrMediaFromHtml(html, fetched.finalUrl);

  if (mediaUrl) {
    try {
      onProgress?.({
        percent: 24,
        label: "تم العثور على الفيديو — جارِ تحميله واستخراج الصوت للترجمة السريعة...",
      });
      const media = await fetchUrlBytesSafe(mediaUrl, { Referer: fetched.finalUrl }, signal);
      if (
        media.buffer.length > 5_000 &&
        (media.contentType.startsWith("video/") ||
          media.contentType.startsWith("audio/") ||
          /\.(mp4|mov|webm|mp3|m4a|wav)(\?|$)/i.test(mediaUrl))
      ) {
        const mediaName = new URL(media.finalUrl).pathname.split("/").pop() || "linked-video.mp4";
        return await translateUploadedFile({
          buffer: media.buffer,
          fileName: mediaName,
          mimeType: media.contentType.startsWith("video/") || media.contentType.startsWith("audio/")
            ? media.contentType
            : "video/mp4",
          sourceLang,
          targetLang,
          onProgress,
          signal,
        });
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") throw err;
    }
  }

  if (articleText.length >= 60) {
    return await translatePlainText({
      text: articleText,
      sourceLang,
      targetLang,
      fileName: title || undefined,
      onProgress,
      signal,
    });
  }

  if (hasGeminiApiKey()) {
    onProgress?.({ percent: 45, label: "جارِ قراءة الصفحة وترجمتها..." });
    const ai = getAiClient();
    const { systemInstruction, targetName } = getTargetLanguageInstruction(targetLang, sourceLang);
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Access and read the content at ${fetched.finalUrl}, then translate all meaningful spoken/written content accurately and cleanly into ${targetName}. Return plain clean text without markdown symbols.`,
            },
          ],
        },
      ],
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        tools: [{ urlContext: {} }],
      },
    });
    const cleanOut = sanitizeCleanText(response.text ?? "");
    if (cleanOut) {
      return {
        detectedLanguage: "تلقائي",
        title: title || new URL(fetched.finalUrl).hostname,
        translatedText: cleanOut,
        segments: [],
      };
    }
  }

  throw new Error(
    "تعذر استخراج فيديو أو نص قابل للترجمة من هذا الرابط. تأكد أنه عام ومفتوح أو نزّل الفيديو وارفعه من تبويب «ملف أو وسائط».",
  );
}

export interface ExtractedStoryChapter {
  title: string;
  content: string;
  wordCount: number;
}

export interface ExtractedStoryDocument {
  suggestedTitle: string;
  sourceType: "pdf" | "docx" | "txt";
  totalWords: number;
  chapters: ExtractedStoryChapter[];
}

function countStoryWords(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

const CHAPTER_HEADING_RE =
  /^(?:chapter|chap\.|part|section|book|act|episode|prolog(?:ue)?|epilog(?:ue)?|الفصل|الباب|الجزء|القسم|المقدمة|الخاتمة)\b.{0,80}$|^(?:[IVXLC]{1,6}|[0-9]{1,3})[.\-:)\s]+[^\n]{2,60}$/i;

function splitExtractedTextIntoChapters(rawText: string, maxChapters = 40): ExtractedStoryChapter[] {
  const normalized = sanitizeCleanText(rawText.replace(/^\uFEFF/, ""));
  if (!normalized) return [];

  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Detect explicit chapter boundaries if the document has headings
  const sections: Array<{ title: string; paras: string[] }> = [];
  let current: { title: string; paras: string[] } = { title: "", paras: [] };

  for (const para of paragraphs) {
    const firstLine = para.split("\n")[0]?.trim() ?? "";
    const isSingleLineHeading = !para.includes("\n") && firstLine.length <= 90 && CHAPTER_HEADING_RE.test(firstLine);
    if (isSingleLineHeading && current.paras.length > 0) {
      sections.push(current);
      current = { title: firstLine, paras: [] };
    } else if (isSingleLineHeading && !current.title && current.paras.length === 0) {
      current.title = firstLine;
    } else {
      current.paras.push(para);
    }
  }
  if (current.paras.length > 0) {
    sections.push(current);
  }

  const targetChapterMaxChars = 14000;
  const chapters: ExtractedStoryChapter[] = [];

  if (sections.length >= 2 && sections.length <= maxChapters) {
    for (let i = 0; i < sections.length; i += 1) {
      const sec = sections[i];
      const joined = sec.paras.join("\n\n").trim();
      if (!joined) continue;
      const chunks =
        joined.length <= targetChapterMaxChars
          ? [joined]
          : splitTextIntoCleanChunks(joined, targetChapterMaxChars);
      chunks.forEach((chunk, subIdx) => {
        if (chapters.length >= maxChapters) return;
        const baseTitle = sec.title || `الفصل ${chapters.length + 1}`;
        const title = chunks.length > 1 ? `${baseTitle} (${subIdx + 1})` : baseTitle;
        chapters.push({
          title: title.slice(0, 120),
          content: chunk.slice(0, 44000),
          wordCount: Math.max(1, countStoryWords(chunk)),
        });
      });
    }
  } else {
    // Balanced multi-chapter segmentation for continuous text books or single chapters
    const targetWords = paragraphs.length > 8 ? 1400 : 3000;
    let buf: string[] = [];
    let bufWords = 0;
    let bufChars = 0;

    for (const para of paragraphs) {
      const w = countStoryWords(para);
      if (buf.length > 0 && (bufWords + w > targetWords || bufChars + para.length > targetChapterMaxChars)) {
        const body = buf.join("\n\n").slice(0, 44000);
        chapters.push({
          title: chapters.length === 0 && sections[0]?.title ? sections[0].title.slice(0, 120) : `الفصل ${chapters.length + 1}`,
          content: body,
          wordCount: Math.max(1, countStoryWords(body)),
        });
        buf = [];
        bufWords = 0;
        bufChars = 0;
        if (chapters.length >= maxChapters - 1) {
          // Put remaining paragraphs cleanly into the last slot (trimmed safely to schema max)
          buf.push(para);
          bufWords += w;
          bufChars += para.length;
          continue;
        }
      }
      buf.push(para);
      bufWords += w;
      bufChars += para.length + 2;
    }

    if (buf.length > 0 && chapters.length < maxChapters) {
      const body = buf.join("\n\n").slice(0, 44000);
      chapters.push({
        title:
          chapters.length === 0
            ? (sections[0]?.title || "الفصل الأول").slice(0, 120)
            : `الفصل ${chapters.length + 1}`,
        content: body,
        wordCount: Math.max(1, countStoryWords(body)),
      });
    }
  }

  return chapters.slice(0, maxChapters);
}

export async function extractDocumentForStory(params: {
  buffer: Buffer;
  fileName: string;
  mimeType?: string;
}): Promise<ExtractedStoryDocument> {
  const { buffer, fileName } = params;
  if (!buffer || buffer.length === 0) {
    const err = new Error("الملف المرفوع فارغ.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }
  if (buffer.length > 25 * 1024 * 1024) {
    const err = new Error("حجم ملف القصة يتجاوز 25 ميجابايت.") as Error & { status?: number };
    err.status = 413;
    throw err;
  }

  const ext = getFileExtension(fileName);
  const mimeType = resolveMimeType(fileName, params.mimeType);
  const suggestedTitle = fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 120) || "قصة جديدة";

  if (ext === "doc" || mimeType === "application/msword") {
    const err = new Error("صيغة .doc القديمة غير مدعومة. احفظ الملف بصيغة .docx أو .pdf أو .txt ثم ارفعه.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  let sourceType: "pdf" | "docx" | "txt" = "txt";
  let rawText = "";

  if (ext === "docx" || mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    sourceType = "docx";
    rawText = extractTextFromDocxBuffer(buffer);
  } else if (ext === "pdf" || mimeType === "application/pdf") {
    sourceType = "pdf";
    const { pages } = await extractPdfPagesText(buffer);
    rawText = pages.map((p) => p.text).filter(Boolean).join("\n\n");
    if (!rawText.trim()) {
      const err = new Error("هذا الملف عبارة عن صور ممسوحة ضوئياً بدون نص رقمي قابل للاستخراج. يمكنك ترجمته من صفحة الترجمة أو لصق النص مباشرة.") as Error & { status?: number };
      err.status = 400;
      throw err;
    }
  } else if (ext === "txt" || ext === "md" || mimeType.startsWith("text/")) {
    sourceType = "txt";
    rawText = buffer.toString("utf8");
  } else {
    const err = new Error("صيغة غير مدعومة للروايات. الصيغ المدعومة: PDF و Word (.docx) و TXT / MD.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const chapters = splitExtractedTextIntoChapters(rawText, 40);
  if (chapters.length === 0) {
    const err = new Error("لم يتم العثور على نص مقروء داخل الملف.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const totalWords = chapters.reduce((acc, ch) => acc + ch.wordCount, 0);
  return {
    suggestedTitle,
    sourceType,
    totalWords,
    chapters,
  };
}

export async function translateSegmentQuick(params: {
  text: string;
  sourceLang?: string;
  targetLang?: string;
}): Promise<{ translated: string; detectedLangCode?: string }> {
  const clean = params.text.trim().slice(0, 4500);
  if (!clean) return { translated: "" };
  return translateTextViaClients5({
    text: clean,
    sourceLang: params.sourceLang || "auto",
    targetLang: params.targetLang || "ar",
  });
}
