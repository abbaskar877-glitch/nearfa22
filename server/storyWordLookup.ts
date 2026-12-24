import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";
import { readJsonCompressed, writeJsonCompressed } from "./compressedFs.ts";
import {
  formatPhonetic,
  isTargetForeignLang,
  normalizeTargetLang,
  type SupportedForeignLang,
} from "./targetLangService.ts";
import {
  englishTextToAccurateArabic,
  isArabicUiScript,
  resolvePhoneticForUiLang,
} from "./phoneticByUiEngine.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORD_CACHE_FILE = path.join(__dirname, "..", "data", "lang-cache", "word-lookup.json");

export interface WordTuple extends Array<string | number> {
  0: string;
  1: string;
  2: string;
  3: number;
}

export interface WordLookupResult {
  word: string;
  meaning: string;
  pron: string;
}

const COMMON_ENGLISH_FALLBACKS: Record<string, { pron: string; meaning: string }> = {
  a: { pron: "أَ", meaning: "أداة نكرة (واحد)" },
  i: { pron: "آي", meaning: "أنا" },
  "i'm": { pron: "آيم", meaning: "أنا (أكون)" },
  "i've": { pron: "آيڤ", meaning: "أنا لدي / قد" },
  "i'll": { pron: "آيل", meaning: "سوف أفعل" },
  "i'd": { pron: "آيد", meaning: "كنت سأفعل / أود" },
  "you're": { pron: "يور", meaning: "أنت (تكون)" },
  "you've": { pron: "يوڤ", meaning: "أنت لديك / قد" },
  "you'll": { pron: "يول", meaning: "سوف تفعل" },
  "he's": { pron: "هيز", meaning: "هو (يكون)" },
  "she's": { pron: "شيز", meaning: "هي (تكون)" },
  "it's": { pron: "إتس", meaning: "إنه (يكون)" },
  "we're": { pron: "وير", meaning: "نحن (نكون)" },
  "they're": { pron: "ذير", meaning: "هم (يكونون)" },
  "don't": { pron: "دونت", meaning: "لا (للنفي)" },
  "doesn't": { pron: "دَزَنت", meaning: "لا (للنفي)" },
  "didn't": { pron: "دِدَنت", meaning: "لم (للنفي في الماضي)" },
  "can't": { pron: "كانت", meaning: "لا يستطيع" },
  "couldn't": { pron: "كُدَنت", meaning: "لم يستطع" },
  "won't": { pron: "وونت", meaning: "لن (للنفي في المستقبل)" },
  "wouldn't": { pron: "وُدَنت", meaning: "لم يكن ليفعل" },
  "shouldn't": { pron: "شُدَنت", meaning: "لا ينبغي" },
  "isn't": { pron: "إزَنت", meaning: "ليس" },
  "aren't": { pron: "آرَنت", meaning: "ليسوا / لست" },
  "wasn't": { pron: "وازَنت", meaning: "لم يكن" },
  "weren't": { pron: "وِرَنت", meaning: "لم يكونوا" },
  "hasn't": { pron: "هازَنت", meaning: "لم يفعل / ليس لديه" },
  "haven't": { pron: "هاڤَنت", meaning: "لم أفعل / ليس لدي" },
  "hadn't": { pron: "هادَنت", meaning: "لم يكن قد" },
  "let's": { pron: "لِتس", meaning: "هيا بنا" },
  "that's": { pron: "ذاتس", meaning: "ذلك هو" },
  "there's": { pron: "ذيرز", meaning: "يوجد هناك" },
  "what's": { pron: "وَنس", meaning: "ما هو" },
  mr: { pron: "مِستَر", meaning: "السيد" },
  mrs: { pron: "مِسِز", meaning: "السيدة" },
  ms: { pron: "مِز", meaning: "الآنسة / السيدة" },
  dr: { pron: "داكتَر", meaning: "الدكتور" },
};

export function englishWordToArabicPron(raw: string): string {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z\s-]/g, "");
  if (!clean) return "";
  return englishTextToAccurateArabic(clean) || clean;
}

export interface EnglishDictHelper {
  lookup(word: string): { pron: string; meaning: string } | null;
  pronounceWord(word: string): string;
  pronounceText(text: string): string;
}

export function createEnglishDictHelper(
  usWords: WordTuple[],
  ukWords: WordTuple[],
): EnglishDictHelper {
  const dict = new Map<string, { pron: string; meaning: string }>();
  for (const row of usWords) {
    const key = String(row[0]).trim().toLowerCase();
    if (key && !dict.has(key)) {
      dict.set(key, { pron: String(row[1]), meaning: String(row[2]) });
    }
  }
  for (const row of ukWords) {
    const key = String(row[0]).trim().toLowerCase();
    if (key && !dict.has(key)) {
      dict.set(key, { pron: String(row[1]), meaning: String(row[2]) });
    }
  }
  for (const [k, v] of Object.entries(COMMON_ENGLISH_FALLBACKS)) {
    dict.set(k, v);
  }

  const lookup = (rawWord: string): { pron: string; meaning: string } | null => {
    const clean = rawWord
      .trim()
      .toLowerCase()
      .replace(/^[^a-z']+|[^a-z']+$/gi, "")
      .replace(/’/g, "'");
    if (!clean) return null;

    const direct = dict.get(clean);
    if (direct) return direct;

    // Possessive 's or s'
    if (clean.endsWith("'s")) {
      const base = dict.get(clean.slice(0, -2));
      if (base) return { pron: `${base.pron}ز`, meaning: base.meaning };
    }
    if (clean.endsWith("s'")) {
      const base = dict.get(clean.slice(0, -1));
      if (base) return base;
    }

    // Simple regular inflections
    const candidates: Array<{ stem: string; pronSuffix?: string }> = [];
    if (clean.endsWith("ies") && clean.length > 4) {
      candidates.push({ stem: `${clean.slice(0, -3)}y`, pronSuffix: "ز" });
    }
    if (clean.endsWith("es") && clean.length > 3) {
      candidates.push({ stem: clean.slice(0, -2), pronSuffix: "َز" });
      candidates.push({ stem: clean.slice(0, -1), pronSuffix: "ز" });
    }
    if (clean.endsWith("s") && clean.length > 2) {
      candidates.push({ stem: clean.slice(0, -1), pronSuffix: "ز" });
    }
    if (clean.endsWith("ied") && clean.length > 4) {
      candidates.push({ stem: `${clean.slice(0, -3)}y`, pronSuffix: "د" });
    }
    if (clean.endsWith("ed") && clean.length > 3) {
      candidates.push({ stem: clean.slice(0, -2), pronSuffix: "د" });
      candidates.push({ stem: clean.slice(0, -1), pronSuffix: "د" });
      if (clean.length > 5 && clean[clean.length - 3] === clean[clean.length - 4]) {
        candidates.push({ stem: clean.slice(0, -3), pronSuffix: "د" });
      }
    }
    if (clean.endsWith("ing") && clean.length > 4) {
      candidates.push({ stem: clean.slice(0, -3), pronSuffix: "ِنگ" });
      candidates.push({ stem: `${clean.slice(0, -3)}e`, pronSuffix: "ِنگ" });
      if (clean.length > 6 && clean[clean.length - 4] === clean[clean.length - 5]) {
        candidates.push({ stem: clean.slice(0, -4), pronSuffix: "ِنگ" });
      }
    }
    if (clean.endsWith("ly") && clean.length > 4) {
      candidates.push({ stem: clean.slice(0, -2), pronSuffix: "لي" });
    }

    for (const c of candidates) {
      const hit = dict.get(c.stem);
      if (hit) {
        return {
          pron: c.pronSuffix ? `${hit.pron}${c.pronSuffix}` : hit.pron,
          meaning: hit.meaning,
        };
      }
    }

    return null;
  };

  const pronounceWord = (rawWord: string): string => {
    const hit = lookup(rawWord);
    if (hit?.pron) return hit.pron;
    return englishWordToArabicPron(rawWord);
  };

  const pronounceText = (text: string): string => {
    if (!text) return "";
    return text
      .replace(/\\"/g, '"')
      .split(/(\s+)/)
      .map((part) => {
        if (!part || /^\s+$/.test(part)) return part;
        const m = part.match(/^([^a-zA-Z0-9’']*)([a-zA-Z0-9’'-]+)([^a-zA-Z0-9’']*)$/);
        if (!m) return part;
        const [, lead, core, trail] = m;
        const mappedTrail = trail
          .replace(/,/g, "،")
          .replace(/\?/g, "؟")
          .replace(/;/g, "؛");
        if (/^\d+$/.test(core)) return `${lead}${core}${mappedTrail}`;
        const pron = core.includes("-")
          ? core
              .split("-")
              .map((sub) => pronounceWord(sub))
              .join(" ")
          : pronounceWord(core);
        return `${lead}${pron}${mappedTrail}`;
      })
      .join("")
      .replace(/\s+/g, " ")
      .trim();
  };

  return { lookup, pronounceWord, pronounceText };
}

export function enrichStoryPronForEnglish<
  T extends { version: { lines: string[]; pron: string[] } },
>(story: T, helper: EnglishDictHelper): T {
  const lines = story.version?.lines ?? [];
  const origPron = story.version?.pron ?? [];
  let changed = false;
  const nextPron = lines.map((line, i) => {
    const existing = origPron[i];
    if (typeof existing === "string" && existing.trim().length > 0) {
      return existing;
    }
    changed = true;
    return helper.pronounceText(line);
  });
  if (!changed) return story;
  return {
    ...story,
    version: {
      ...story.version,
      pron: nextPron,
    },
  };
}

// Persistent disk cache for dynamically looked up story words
const lookupCache = new Map<string, WordLookupResult>();
let cacheLoaded = false;
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function ensureLookupCacheLoaded() {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    const data = readJsonCompressed<Record<string, WordLookupResult>>(WORD_CACHE_FILE);
    if (data && typeof data === "object") {
      for (const [k, v] of Object.entries(data)) {
        if (v && typeof v.meaning === "string") {
          lookupCache.set(k, v);
        }
      }
    }
  } catch {
    // ignore
  }
}

function saveLookupEntry(key: string, val: WordLookupResult) {
  ensureLookupCacheLoaded();
  lookupCache.set(key, val);
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    try {
      writeJsonCompressed(WORD_CACHE_FILE, Object.fromEntries(lookupCache.entries()), 5);
    } catch {
      // ignore
    }
  }, 1000);
}

let genAiClient: GoogleGenAI | null = null;
function getGenAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") return null;
  if (!genAiClient) {
    genAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return genAiClient;
}

const LOOKUP_GOOGLE_TL_ALIAS: Record<string, string> = {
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

function toGoogleLangCode(raw: string): string {
  const clean = (raw || "ar").trim().toLowerCase().replace(/_/g, "-");
  return LOOKUP_GOOGLE_TL_ALIAS[clean] ?? LOOKUP_GOOGLE_TL_ALIAS[clean.split("-")[0]] ?? clean.split("-")[0] ?? "ar";
}

async function translateWordDirect(
  word: string,
  srcLang: string,
  uiLang: string,
  context?: string,
): Promise<{ meaning: string; roman: string }> {
  const sl = toGoogleLangCode(srcLang);
  const tl = toGoogleLangCode(uiLang);

  // 1) Try fast direct Google Translate lookup (sl -> tl) when sl !== tl
  if (sl !== tl) {
    try {
      const res = await fetch(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t&dt=rm&q=${encodeURIComponent(word)}`,
        { signal: AbortSignal.timeout(6000) },
      );
      if (res.ok) {
        const data = (await res.json()) as [unknown[]] | undefined;
        const rows = Array.isArray(data?.[0]) ? data[0] : [];
        let meaning = "";
        let roman = "";
        for (const seg of rows) {
          if (!Array.isArray(seg)) continue;
          if (typeof seg[0] === "string") meaning += seg[0];
          if (typeof seg[3] === "string" && !roman) roman = seg[3];
        }
        meaning = meaning.trim();
        if (meaning && meaning.toLowerCase() !== word.toLowerCase()) {
          return { meaning, roman: roman.trim() };
        }
      }
    } catch {
      // fall through
    }
  }

  // 2) Try Gemini contextual lookup directly in the user's chosen UI language
  const ai = getGenAiClient();
  if (ai) {
    try {
      const res = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            role: "user",
            parts: [
              {
                text:
                  `Explain or translate concisely (1-5 words) into language code "${uiLang}" for the word "${word}" (source language: "${srcLang}")` +
                  (context ? ` in sentence: "${context.slice(0, 220)}"` : "") +
                  `. Also provide an intuitive phonetic spelling readable by "${uiLang}" speakers. Return JSON only.`,
              },
            ],
          },
        ],
        config: {
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              meaning: { type: Type.STRING },
              pron: { type: Type.STRING },
            },
            required: ["meaning", "pron"],
          },
        },
      });
      const parsed = JSON.parse(res.text || "{}") as { meaning?: string; pron?: string };
      if (parsed.meaning?.trim()) {
        return {
          meaning: parsed.meaning.trim(),
          roman: (parsed.pron || "").trim(),
        };
      }
    } catch {
      // fall through
    }
  }

  return { meaning: "", roman: "" };
}

export async function lookupStoryWord(opts: {
  word: string;
  lang: string;
  uiLang?: string;
  context?: string;
  enHelper: EnglishDictHelper;
  getForeignWords?: (lang: SupportedForeignLang) => Promise<WordTuple[]>;
}): Promise<WordLookupResult> {
  const normLang = normalizeTargetLang(opts.lang);
  const cleanUi = (opts.uiLang || "ar").trim().toLowerCase() || "ar";
  const arabicUi = isArabicUiScript(cleanUi);
  const raw = opts.word.trim().replace(/\\"/g, '"');
  const clean = raw
    .replace(/^[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+|[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+$/g, "")
    .trim();

  if (!clean) {
    return { word: raw, meaning: "", pron: "" };
  }

  const cacheKey = `${normLang}::${cleanUi}:${clean.toLowerCase()}`;
  ensureLookupCacheLoaded();
  const cached = lookupCache.get(cacheKey);
  if (
    cached &&
    cached.meaning &&
    cached.meaning.trim().toLowerCase() !== clean.toLowerCase() &&
    cached.meaning.trim() !== "اسم علم / كلمة سياقية"
  ) {
    return {
      word: clean,
      meaning: cached.meaning,
      pron: resolvePhoneticForUiLang({
        rawPron: cached.pron,
        targetText: clean,
        learningLang: normLang,
        uiLang: cleanUi,
      }),
    };
  }

  // English / British English
  if (normLang === "en" || normLang === "en-gb") {
    const candidates = [clean];
    const lowerClean = clean.toLowerCase();
    if (lowerClean.endsWith("'s") || lowerClean.endsWith("’s")) {
      candidates.push(clean.slice(0, -2));
    }
    if (lowerClean.endsWith("ies") && lowerClean.length > 4) {
      candidates.push(clean.slice(0, -3) + "y");
    }
    if (lowerClean.endsWith("ing") && lowerClean.length > 5) {
      candidates.push(clean.slice(0, -3));
      candidates.push(clean.slice(0, -3) + "e");
    }
    if (lowerClean.endsWith("ed") && lowerClean.length > 4) {
      candidates.push(clean.slice(0, -2));
      candidates.push(clean.slice(0, -1));
    }
    if (lowerClean.endsWith("es") && lowerClean.length > 4) {
      candidates.push(clean.slice(0, -2));
    }
    if (lowerClean.endsWith("s") && lowerClean.length > 3) {
      candidates.push(clean.slice(0, -1));
    }

    let hit: ReturnType<EnglishDictHelper["lookup"]> | undefined;
    for (const cand of candidates) {
      const h = opts.enHelper.lookup(cand);
      if (h && h.meaning) {
        hit = h;
        break;
      }
    }

    if (arabicUi && cleanUi.split("-")[0] === "ar" && hit && hit.meaning) {
      return {
        word: clean,
        meaning: hit.meaning,
        pron: resolvePhoneticForUiLang({
          rawPron: hit.pron || opts.enHelper.pronounceWord(clean),
          targetText: clean,
          learningLang: normLang,
          uiLang: cleanUi,
        }),
      };
    }
    const basePron = hit?.pron || opts.enHelper.pronounceWord(clean);
    const pron = resolvePhoneticForUiLang({
      rawPron: basePron,
      targetText: clean,
      learningLang: normLang,
      uiLang: cleanUi,
    });
    const { meaning } = await translateWordDirect(clean, "en", cleanUi, opts.context);
    const finalMeaning =
      (meaning && meaning.toLowerCase() !== clean.toLowerCase() ? meaning : "") ||
      hit?.meaning ||
      meaning ||
      (cleanUi.split("-")[0] === "ar" ? "كلمة سياقية" : clean);
    const result: WordLookupResult = {
      word: clean,
      meaning: finalMeaning,
      pron: pron || basePron,
    };
    if (finalMeaning && finalMeaning.toLowerCase() !== clean.toLowerCase()) {
      saveLookupEntry(cacheKey, result);
    }
    return result;
  }

  // All 58 foreign target languages (including ar, fa, ja, zh, yue, ko, az, fr, es, de, etc.)
  if (isTargetForeignLang(normLang)) {
    let vocabMeaningAr = "";
    let vocabPron = "";
    if (opts.getForeignWords) {
      try {
        const list = await opts.getForeignWords(normLang);
        const lower = clean.toLowerCase();
        const found = list.find((row) => String(row[0]).trim().toLowerCase() === lower);
        if (found) {
          vocabMeaningAr = String(found[2] ?? "").trim();
          vocabPron = String(found[1] ?? "").trim();
          if (cleanUi.split("-")[0] === "ar" && vocabMeaningAr) {
            return {
              word: clean,
              meaning: vocabMeaningAr,
              pron: resolvePhoneticForUiLang({
                rawPron: vocabPron,
                targetText: clean,
                learningLang: normLang,
                uiLang: cleanUi,
              }),
            };
          }
        }
      } catch {
        // ignore and fall back to live translation
      }
    }

    const { meaning, roman } = await translateWordDirect(clean, normLang, cleanUi, opts.context);
    const rawPronHint =
      vocabPron ||
      (roman && /[\u0600-\u06FF]/.test(roman) && arabicUi
        ? roman
        : formatPhonetic(normLang, clean, roman));
    const pron = resolvePhoneticForUiLang({
      rawPron: rawPronHint,
      targetText: clean,
      learningLang: normLang,
      uiLang: cleanUi,
    });
    const finalMeaning = meaning || (cleanUi.split("-")[0] === "ar" ? vocabMeaningAr : "") || clean;
    const result: WordLookupResult = {
      word: clean,
      meaning: finalMeaning,
      pron: pron || rawPronHint || clean,
    };
    if (meaning) saveLookupEntry(cacheKey, result);
    return result;
  }

  const { meaning, roman } = await translateWordDirect(clean, normLang, cleanUi, opts.context);
  const pron = resolvePhoneticForUiLang({
    rawPron: roman,
    targetText: clean,
    learningLang: normLang,
    uiLang: cleanUi,
  });
  return { word: clean, meaning: meaning || clean, pron: pron || roman || clean };
}
