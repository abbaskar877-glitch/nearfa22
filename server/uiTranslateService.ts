import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJsonCompressed, writeJsonCompressed } from "./compressedFs.ts";
import { GoogleGenAI, Type } from "@google/genai";
import {
  CORE_UI_TRANSLATIONS,
  lookupCoreUiTranslation,
} from "../src/lib/uiCoreTranslations.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UI_CACHE_DIR = path.join(__dirname, "..", "data", "ui-i18n");
const UI_PUBLIC_DIR = path.join(__dirname, "..", "public", "ui-i18n");

const memoryBundleCache = new Map<string, Record<string, string>>();
const pendingTranslations = new Map<string, Promise<string>>();

const GOOGLE_TL_ALIAS: Record<string, string> = {
  zh: "zh-CN",
  "zh-cn": "zh-CN",
  "zh-hans": "zh-CN",
  "zh-tw": "zh-TW",
  "zh-hant": "zh-TW",
  yue: "zh-TW",
  he: "iw",
  fil: "tl",
  "en-gb": "en",
  "en-us": "en",
  nb: "no",
};

function sanitizeUiLangCode(raw: string): string {
  const clean = (raw || "ar").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  return clean || "ar";
}

function toGoogleTl(code: string): string {
  const clean = sanitizeUiLangCode(code);
  return GOOGLE_TL_ALIAS[clean] ?? clean;
}

function getCacheFilePath(code: string): string {
  return path.join(UI_CACHE_DIR, `${sanitizeUiLangCode(code)}.json`);
}

export function loadUiBundle(lang: string): Record<string, string> {
  const code = sanitizeUiLangCode(lang);
  if (code === "ar") return {};
  const existing = memoryBundleCache.get(code);
  if (existing) return existing;

  const baseCore =
    CORE_UI_TRANSLATIONS[code] ?? CORE_UI_TRANSLATIONS[code.split("-")[0]] ?? {};
  const merged: Record<string, string> = { ...baseCore };

  // Prefer the pre-built static pack in public/ui-i18n/{code}.json
  const staticPath = path.join(UI_PUBLIC_DIR, `${code}.json`);
  if (fs.existsSync(staticPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(staticPath, "utf8")) as Record<string, string>;
      if (parsed && typeof parsed === "object") {
        Object.assign(merged, parsed);
      }
    } catch {
      // ignore corrupt static file
    }
  }

  const filePath = getCacheFilePath(code);
  try {
    const parsed = readJsonCompressed<Record<string, string>>(filePath);
    if (parsed && typeof parsed === "object") {
      Object.assign(merged, parsed);
    }
  } catch {
    // ignore corrupt cache file
  }
  memoryBundleCache.set(code, merged);
  return merged;
}

function saveUiBundle(lang: string, bundle: Record<string, string>) {
  const code = sanitizeUiLangCode(lang);
  memoryBundleCache.set(code, bundle);
  try {
    writeJsonCompressed(getCacheFilePath(code), bundle, 5);
  } catch {
    // ignore disk errors
  }
}

async function googleTranslateSingle(text: string, tl: string): Promise<string | null> {
  // Primary: Chrome extension translation endpoint via POST (reliable without CAPTCHA rate-limits)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=ar&tl=${encodeURIComponent(tl)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams({ q: text }),
        signal: controller.signal,
      },
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as unknown;
      let joined = "";
      if (Array.isArray(data)) {
        if (typeof data[0] === "string") {
          joined = data[0];
        } else if (Array.isArray(data[0]) && typeof data[0][0] === "string") {
          joined = data.map((row) => (Array.isArray(row) ? String(row[0] ?? "") : "")).join("");
        }
      }
      const trimmed = joined.trim();
      if (trimmed) return trimmed;
    }
  } catch {
    // fall through to gtx backup
  }

  // Backup: translate.googleapis.com gtx
  try {
    const url =
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as unknown[];
    if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
    const parts = (data[0] as unknown[])
      .map((chunk) => (Array.isArray(chunk) && typeof chunk[0] === "string" ? chunk[0] : ""))
      .join("");
    const trimmed = parts.trim();
    return trimmed || null;
  } catch {
    return null;
  }
}

async function translateBatchViaGoogleGtx(
  texts: string[],
  langCode: string,
): Promise<Record<string, string>> {
  const tl = toGoogleTl(langCode);
  const out: Record<string, string> = {};
  if (!texts.length) return out;

  // Group into safe chunks using a unique line marker so most requests take 1-2 HTTP calls
  const SEP = "\n<<<NFR_987>>>\n";
  const chunks: string[][] = [];
  let current: string[] = [];
  let charLen = 0;

  for (const t of texts) {
    if (current.length > 0 && (charLen + t.length > 1400 || current.length >= 16)) {
      chunks.push(current);
      current = [];
      charLen = 0;
    }
    current.push(t);
    charLen += t.length + SEP.length;
  }
  if (current.length) chunks.push(current);

  for (const group of chunks) {
    if (group.length === 1) {
      const translated = await googleTranslateSingle(group[0], tl);
      if (translated) out[group[0]] = translated;
      continue;
    }

    const combined = group.join(SEP);
    const combinedResult = await googleTranslateSingle(combined, tl);
    if (combinedResult) {
      const splitParts = combinedResult.split(/\s*<<<\s*NFR_987\s*>>>\s*/i);
      if (splitParts.length === group.length) {
        let allValid = true;
        for (let i = 0; i < group.length; i++) {
          const piece = (splitParts[i] ?? "").trim();
          if (!piece) {
            allValid = false;
            break;
          }
          out[group[i]] = piece;
        }
        if (allValid) continue;
      }
    }

    // Fallback to small parallel single translations for exact 1:1 fidelity
    const CONCURRENCY = 5;
    for (let i = 0; i < group.length; i += CONCURRENCY) {
      const slice = group.slice(i, i + CONCURRENCY);
      const results = await Promise.all(
        slice.map(async (item) => {
          const key = `${tl}::${item}`;
          let job = pendingTranslations.get(key);
          if (!job) {
            job = googleTranslateSingle(item, tl).then((r) => r || item);
            pendingTranslations.set(key, job);
          }
          try {
            const val = await job;
            return [item, val] as const;
          } finally {
            pendingTranslations.delete(key);
          }
        }),
      );
      for (const [src, dst] of results) {
        if (dst && dst !== src) out[src] = dst;
      }
    }
  }

  return out;
}

let cachedAi: GoogleGenAI | null = null;
function getOptionalAi(): GoogleGenAI | null {
  if (cachedAi) return cachedAi;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") return null;
  cachedAi = new GoogleGenAI({ apiKey });
  return cachedAi;
}

async function translateBatchViaGemini(
  texts: string[],
  targetLang: string,
  targetLangName: string,
): Promise<Record<string, string>> {
  const ai = getOptionalAi();
  if (!ai || !texts.length) return {};

  try {
    const prompt = [
      `Translate these Arabic UI strings into ${targetLangName || targetLang} (language code: ${targetLang}).`,
      "Keep translations natural, concise, and appropriate for mobile/web app UI buttons, labels, and headings.",
      "Preserve numbers, placeholders, punctuation, and proper brand names like nearfa, NI, NA, Oxford.",
      "Return strictly a JSON array of translated strings matching the exact order and length of the input array.",
      JSON.stringify(texts),
    ].join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        temperature: 0.1,
        abortSignal: AbortSignal.timeout(12000),
      },
    });

    const parsed = JSON.parse(response.text || "[]") as unknown[];
    if (!Array.isArray(parsed) || parsed.length !== texts.length) return {};
    const out: Record<string, string> = {};
    for (let i = 0; i < texts.length; i++) {
      const item = parsed[i];
      const val = typeof item === "string" ? item.trim() : "";
      if (val) out[texts[i]] = val;
    }
    return out;
  } catch {
    return {};
  }
}

export async function translateUiBatch(
  targetLang: string,
  targetLangName: string,
  rawTexts: string[],
): Promise<Record<string, string>> {
  const code = sanitizeUiLangCode(targetLang);
  if (code === "ar") return {};

  const unique = Array.from(
    new Set(
      rawTexts
        .filter((t): t is string => typeof t === "string")
        .map((t) => t.trim())
        .filter((t) => t.length > 0 && t.length <= 500 && /[\u0600-\u06FF]/.test(t)),
    ),
  ).slice(0, 60);

  if (!unique.length) return {};

  const bundle = loadUiBundle(code);
  const result: Record<string, string> = {};
  const missing: string[] = [];

  for (const text of unique) {
    const localHit = lookupCoreUiTranslation(code, text, bundle);
    if (localHit) {
      result[text] = localHit;
    } else {
      missing.push(text);
    }
  }

  if (missing.length > 0) {
    let translated = await translateBatchViaGoogleGtx(missing, code);

    // If Google GTX didn't translate some items (e.g. custom language name), try Gemini if available
    const stillMissing = missing.filter((t) => !translated[t]);
    if (stillMissing.length > 0) {
      const gemTranslated = await translateBatchViaGemini(
        stillMissing,
        code,
        targetLangName || code,
      );
      translated = { ...translated, ...gemTranslated };
    }

    let updated = false;
    for (const [src, dst] of Object.entries(translated)) {
      if (dst && dst.trim()) {
        bundle[src] = dst.trim();
        result[src] = dst.trim();
        updated = true;
      }
    }
    if (updated) {
      saveUiBundle(code, bundle);
    }
  }

  return result;
}

const EXTRA_LANGUAGE_ALIASES: Array<{
  matches: string[];
  code: string;
  native: string;
  dir: "rtl" | "ltr";
}> = [
  { matches: ["iceland", "icelandic", "آيسلندا", "الآيسلندية"], code: "is", native: "Íslenska", dir: "ltr" },
  { matches: ["mongolia", "mongolian", "منغوليا", "المنغولية"], code: "mn", native: "Монгол", dir: "ltr" },
  { matches: ["lithuania", "lithuanian", "ليتوانيا", "الليتوانية"], code: "lt", native: "Lietuvių", dir: "ltr" },
  { matches: ["latvia", "latvian", "لاتفيا", "اللاتفية"], code: "lv", native: "Latviešu", dir: "ltr" },
  { matches: ["estonia", "estonian", "إستونيا", "الإستونية"], code: "et", native: "Eesti", dir: "ltr" },
  { matches: ["slovenia", "slovenian", "سلوفينيا", "السلوفينية"], code: "sl", native: "Slovenščina", dir: "ltr" },
  { matches: ["bosnia", "bosnian", "البوسنة", "البوسنية"], code: "bs", native: "Bosanski", dir: "ltr" },
  { matches: ["macedonia", "macedonian", "مقدونيا", "المقدونية"], code: "mk", native: "Македонски", dir: "ltr" },
  { matches: ["ireland", "irish", "gaelic", "أيرلندا", "الأيرلندية"], code: "ga", native: "Gaeilge", dir: "ltr" },
  { matches: ["wales", "welsh", "ويلز", "الويلزية"], code: "cy", native: "Cymraeg", dir: "ltr" },
  { matches: ["malta", "maltese", "مالطا", "المالطية"], code: "mt", native: "Malti", dir: "ltr" },
  { matches: ["basque", "الباسكية"], code: "eu", native: "Euskara", dir: "ltr" },
  { matches: ["galicia", "galician", "الجاليكية"], code: "gl", native: "Galego", dir: "ltr" },
  { matches: ["afrikaans", "south africa", "الأفريكانية"], code: "af", native: "Afrikaans", dir: "ltr" },
  { matches: ["sinhala", "sri lanka", "السنهالية"], code: "si", native: "සිංහල", dir: "ltr" },
  { matches: ["laos", "lao", "لاوس", "اللاوية"], code: "lo", native: "ລາວ", dir: "ltr" },
  { matches: ["esperanto", "إسبرانتو"], code: "eo", native: "Esperanto", dir: "ltr" },
  { matches: ["latin", "اللاتينية"], code: "la", native: "Latina", dir: "ltr" },
  { matches: ["tajik", "tajikistan", "طاجيكستان", "الطاجيكية"], code: "tg", native: "Тоҷикӣ", dir: "ltr" },
  { matches: ["kyrgyz", "kyrgyzstan", "قيرغيزستان", "القيرغيزية"], code: "ky", native: "Кыргызча", dir: "ltr" },
  { matches: ["turkmen", "turkmenistan", "تركمانستان", "التركمانية"], code: "tk", native: "Türkmençe", dir: "ltr" },
  { matches: ["sindhi", "السندية"], code: "sd", native: "سنڌي", dir: "rtl" },
  { matches: ["uyghur", "الإيغورية"], code: "ug", native: "ئۇيغۇرچە", dir: "rtl" },
];

export async function resolveCustomUiLanguage(
  query: string,
): Promise<{ code: string; native: string; dir: "rtl" | "ltr" } | null> {
  const clean = query.trim();
  if (!clean) return null;
  if (/^[a-z]{2,3}(-[a-z]{2,4})?$/i.test(clean)) {
    const code = clean.toLowerCase();
    const aliasMatch = EXTRA_LANGUAGE_ALIASES.find((a) => a.code === code);
    if (aliasMatch) {
      return { code: aliasMatch.code, native: aliasMatch.native, dir: aliasMatch.dir };
    }
    const rtl = new Set(["ar", "fa", "ur", "ckb", "ps", "he", "sd", "ug", "yi", "dv"]).has(
      code.split("-")[0],
    );
    return { code, native: clean, dir: rtl ? "rtl" : "ltr" };
  }

  const lower = clean.toLowerCase();
  const matchedAlias = EXTRA_LANGUAGE_ALIASES.find((a) =>
    a.matches.some((m) => lower.includes(m.toLowerCase())),
  );
  if (matchedAlias) {
    return { code: matchedAlias.code, native: matchedAlias.native, dir: matchedAlias.dir };
  }

  const ai = getOptionalAi();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Identify the ISO 639-1 (or BCP-47) language code, native language name, and text direction ("rtl" or "ltr") for this language or country query: "${clean}". Return JSON only.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              code: { type: Type.STRING },
              native: { type: Type.STRING },
              dir: { type: Type.STRING },
            },
            required: ["code", "native", "dir"],
          },
          temperature: 0,
        },
      });
      const parsed = JSON.parse(response.text || "{}") as {
        code?: string;
        native?: string;
        dir?: string;
      };
      if (parsed.code && /^[a-z]{2,3}(-[a-z0-9]{2,4})?$/i.test(parsed.code.trim())) {
        return {
          code: parsed.code.trim().toLowerCase(),
          native: (parsed.native || clean).trim(),
          dir: parsed.dir === "rtl" ? "rtl" : "ltr",
        };
      }
    } catch {
      // fall through
    }
  }
  return null;
}

