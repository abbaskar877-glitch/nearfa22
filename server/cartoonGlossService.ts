import path from "node:path";
import { fileURLToPath } from "node:url";
import { pinyin } from "pinyin-pro";
import * as wanakana from "wanakana";
import { readJsonCompressed, writeJsonCompressed } from "./compressedFs.ts";
import type {
  CartoonAction,
  CartoonWordToken,
  RealCartoonCue,
  RealCartoonEpisodeFull,
} from "../src/lib/cartoons.ts";
import {
  formatPhonetic,
  isTargetForeignLang,
  normalizeTargetLang,
  type SupportedForeignLang,
} from "./targetLangService.ts";
import {
  resolvePhoneticForUiLang,
  isArabicUiScript,
} from "./phoneticByUiEngine.ts";
import type { EnglishDictHelper, WordTuple } from "./storyWordLookup.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GLOSS_CACHE_DIR = path.join(__dirname, "..", "data", "lang-cache", "cartoon-glosses-v2");

const JA_GRAMMAR_MAP: Record<string, { pron: string; ar: string; en: string }> = {
  "は": { pron: "wa", ar: "موضوع", en: "topic" },
  "が": { pron: "ga", ar: "فاعل", en: "subject" },
  "を": { pron: "o", ar: "مفعول", en: "object" },
  "に": { pron: "ni", ar: "إلى / في", en: "to / in" },
  "で": { pron: "de", ar: "في / بـ", en: "at / with" },
  "へ": { pron: "e", ar: "نحو", en: "toward" },
  "と": { pron: "to", ar: "و / مع", en: "and / with" },
  "も": { pron: "mo", ar: "أيضاً", en: "also" },
  "の": { pron: "no", ar: "الخاص بـ", en: "of" },
  "から": { pron: "kara", ar: "من / لأن", en: "from / because" },
  "まで": { pron: "made", ar: "حتى", en: "until" },
  "より": { pron: "yori", ar: "من (مقارنة)", en: "than" },
  "や": { pron: "ya", ar: "و (أمثلة)", en: "and" },
  "か": { pron: "ka", ar: "هل؟", en: "question" },
  "ね": { pron: "ne", ar: "أليس كذلك", en: "right?" },
  "よ": { pron: "yo", ar: "تأكيد", en: "emphasis" },
  "ぜ": { pron: "ze", ar: "تأكيد", en: "hey / man" },
  "ぞ": { pron: "zo", ar: "تشديد", en: "emphasis" },
  "な": { pron: "na", ar: "تأكيد / لا", en: "huh / don't" },
  "わ": { pron: "wa", ar: "تأكيد لطيف", en: "emphasis" },
  "さ": { pron: "sa", ar: "توكيد", en: "well" },
  "って": { pron: "tte", ar: "قال / إنّ", en: "quote" },
  "です": { pron: "desu", ar: "يكون", en: "is / am" },
  "でした": { pron: "deshita", ar: "كان", en: "was" },
  "ます": { pron: "masu", ar: "أداة فعل", en: "polite" },
  "ました": { pron: "mashita", ar: "ماضٍ (مؤدب)", en: "past" },
  "ません": { pron: "masen", ar: "لا / نفي", en: "not" },
  "だ": { pron: "da", ar: "يكون", en: "is" },
  "だった": { pron: "datta", ar: "كان", en: "was" },
  "じゃない": { pron: "janai", ar: "ليس", en: "is not" },
  "ない": { pron: "nai", ar: "لا يوجد / ليس", en: "not" },
  "もう": { pron: "mō", ar: "بالفعل", en: "already" },
  "まだ": { pron: "mada", ar: "ما زال", en: "still" },
  "あの": { pron: "ano", ar: "ذلك", en: "that" },
  "この": { pron: "kono", ar: "هذا", en: "this" },
  "その": { pron: "sono", ar: "ذاك", en: "that" },
  "これ": { pron: "kore", ar: "هذا", en: "this" },
  "それ": { pron: "sore", ar: "ذلك", en: "that" },
  "あれ": { pron: "are", ar: "ذاك", en: "that one" },
  "ふーん": { pron: "fūn", ar: "همم / حقاً؟", en: "hmm" },
  "うん": { pron: "un", ar: "نعم", en: "yeah" },
  "いや": { pron: "iya", ar: "لا", en: "no" },
  "ええ": { pron: "ee", ar: "أجل", en: "yes" },
  "おい": { pron: "oi", ar: "يا!", en: "hey!" },
  "ねえ": { pron: "nee", ar: "اسمع", en: "hey" },
  "ああ": { pron: "aa", ar: "آه", en: "ah" },
};

const JA_AUX_MERGE = new Set([
  "た", "だ", "て", "で", "てる", "てた", "てい", "ている", "ていた", "ます", "ました", "ません",
  "ませんでした", "ない", "なかった", "なく", "ぬ", "ん", "たい", "たかった", "たく", "よう",
  "う", "よう", "られる", "られた", "せる", "させた", "させる", "れる", "れた", "ちゃ", "じゃ",
  "ちゃう", "じゃう", "ちまった", "しまった", "しまう", "まっ", "っ", "き", "ぎ", "り", "び",
  "み", "に", "し", "ち", "い", "く", "ぐ", "す", "つ", "ぶ", "む", "る", "え", "け", "げ",
  "せ", "ぜ", "ね", "べ", "め", "れ", "お", "こ", "ご", "そ", "ぞ", "の", "ほ", "ぼ", "ぽ",
  "も", "ろ", "った", "って", "んだ", "んで", "いた", "いて", "した", "して", "きた", "きて",
  "すぎ", "すぎる", "すぎた", "そう", "らしい", "みたい", "っぽい",
]);

function isKanjiOrKana(s: string): boolean {
  return /[\u3040-\u30FF\u4E00-\u9FFF]/.test(s);
}

function isPureHiragana(s: string): boolean {
  return /^[\u3040-\u309Fー]+$/.test(s);
}

function hasKanji(s: string): boolean {
  return /[\u4E00-\u9FFF]/.test(s);
}

function mergeJapaneseTokens(pieces: SegmentPiece[]): SegmentPiece[] {
  const merged: SegmentPiece[] = [];
  for (let i = 0; i < pieces.length; i++) {
    const cur = pieces[i];
    const prev = merged[merged.length - 1];
    const curClean = cur.clean;

    // Never merge punctuation-only tokens onto word clean value (already handled for text)
    if (
      prev &&
      prev.wordOrder !== null &&
      cur.wordOrder !== null &&
      !JA_GRAMMAR_MAP[curClean] &&
      isPureHiragana(curClean) &&
      (
        // Conjugation tail immediately following kanji verb/adj stem (e.g. 決 + まっ + た -> 決まった)
        (hasKanji(prev.clean) && curClean.length <= 3 && (JA_AUX_MERGE.has(curClean) || /[っん]$/.test(curClean))) ||
        // Trailing verb suffix after small tsu / conjugation (e.g. 決まっ + た -> 決まった, し + てい + た -> していた)
        (/[っ]$/.test(prev.clean) && (curClean.startsWith("た") || curClean.startsWith("て") || curClean === "たら" || curClean === "ても")) ||
        // Merge progressive / polite auxiliaries onto verb stem (e.g. して + いる, し + た, 食べ + ます)
        (prev.clean.length <= 4 && isKanjiOrKana(prev.clean) && !JA_GRAMMAR_MAP[prev.clean] && JA_AUX_MERGE.has(curClean) && (curClean === "た" || curClean === "て" || curClean === "てい" || curClean === "ている" || curClean === "ていた" || curClean === "ます" || curClean === "ました" || curClean === "ません" || curClean === "ない" || curClean === "なかった")) ||
        // Merge single-char verb stem し + てい/た/て
        (prev.clean === "し" && (curClean === "て" || curClean === "てい" || curClean === "ている" || curClean === "ていた" || curClean === "た")) ||
        // Merge てい + た -> ていた, て + いる -> ている
        ((prev.clean.endsWith("て") || prev.clean.endsWith("で")) && (curClean === "い" || curClean === "いる" || curClean === "いた" || curClean === "る")) ||
        ((prev.clean.endsWith("てい") || prev.clean.endsWith("でい")) && (curClean === "た" || curClean === "る")) ||
        // Merge じゃ + ない -> じゃない, だっ + た -> だった, でし + た -> でした
        (prev.clean === "じゃ" && curClean === "ない") ||
        (prev.clean === "だっ" && curClean === "た") ||
        (prev.clean === "でし" && curClean === "た")
      )
    ) {
      // Only merge if there's no intervening punctuation on prev.text
      if (!/[、。！？.,!?]/.test(prev.text)) {
        prev.text += cur.text;
        prev.clean += cur.clean;
        continue;
      }
    }

    // Also merge isolated single-kanji stem + `まっ` (e.g. 決 + まっ)
    if (
      prev &&
      prev.wordOrder !== null &&
      cur.wordOrder !== null &&
      /[っ]$/.test(curClean) &&
      hasKanji(prev.clean) &&
      prev.clean.length <= 2 &&
      !/[、。！？.,!?]/.test(prev.text)
    ) {
      prev.text += cur.text;
      prev.clean += cur.clean;
      continue;
    }

    merged.push({ ...cur });
  }

  let order = 0;
  for (const item of merged) {
    if (item.wordOrder !== null) {
      item.wordOrder = order++;
    }
  }
  return merged;
}

const ACTIONS: CartoonAction[] = [
  "talk",
  "wave",
  "point",
  "happy",
  "think",
  "examine",
];

const CJK_SEGMENT_LANGS = new Set(["ja", "zh", "yue", "th", "km", "my"]);

const MULTI_WORD_EXPRESSIONS = [
  "por favor",
  "buenos días",
  "buenas tardes",
  "buenas noches",
  "de nada",
  "muchas gracias",
  "lo siento",
  "con permiso",
  "por supuesto",
  "s'il vous plaît",
  "s'il te plaît",
  "merci beaucoup",
  "de rien",
  "au revoir",
  "bon appétit",
  "bien sûr",
  "tout de suite",
  "excuse me",
  "thank you",
  "good morning",
  "good afternoon",
  "good evening",
  "good night",
  "you're welcome",
  "hold on",
  "come on",
  "of course",
  "right now",
  "right here",
  "guten tag",
  "guten morgen",
  "guten abend",
  "gute nacht",
  "bitte schön",
  "vielen dank",
  "entschuldigung",
  "per favore",
  "buon giorno",
  "buona sera",
  "grazie mille",
  "di niente",
  "por favour",
  "bom dia",
  "boa tarde",
  "boa noite",
  "muito obrigado",
  "de nada",
  "lütfen",
  "teşekkür ederim",
  "günaydın",
  "iyi akşamlar",
  "من فضلك",
  "شكراً لك",
  "صباح الخير",
  "مساء الخير",
  "مع السلامة",
];

const MULTI_WORD_SET = new Set(MULTI_WORD_EXPRESSIONS.map((p) => p.toLowerCase()));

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

function toGoogleLang(raw: string): string {
  const clean = (raw || "ar").trim().toLowerCase().replace(/_/g, "-");
  return (
    GOOGLE_TL_ALIAS[clean] ??
    GOOGLE_TL_ALIAS[clean.split("-")[0]] ??
    clean.split("-")[0] ??
    "ar"
  );
}

function cleanLookupToken(raw: string): string {
  return raw
    .trim()
    .replace(
      /^[\s"'“”‘’«»()[\]{}¡¿.,!?;:…؟。！？،؛、\-–—]+|[\s"'“”‘’«»()[\]{}¡¿.,!?;:…؟。！？،؛、\-–—]+$/g,
      "",
    )
    .trim();
}

function conciseGloss(rawMeaning: string): string {
  let clean = (rawMeaning || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  // Strip parenthetical hints if a shorter leading meaning exists
  const withoutParens = clean.replace(/\s*\([^)]*\)/g, "").trim();
  if (withoutParens.length >= 2) clean = withoutParens;
  const firstPart = clean.split(/[؛;/|،,]/)[0]?.trim() || clean;
  if (firstPart.length >= 2 && firstPart.length <= 28) return firstPart;
  const words = firstPart.split(/\s+/);
  return words.slice(0, 3).join(" ");
}

interface SegmentPiece {
  text: string;
  clean: string;
  wordOrder: number | null;
  isPhrase: boolean;
}

export function segmentCueTokens(text: string, learningLang: string): SegmentPiece[] {
  const baseLang = normalizeTargetLang(learningLang).split("-")[0];
  const raw = (text || "").replace(/\s+/g, " ").trim();
  if (!raw) return [];

  if (CJK_SEGMENT_LANGS.has(baseLang) && typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const Seg = Intl.Segmenter as unknown as new (
        locale: string,
        opts: { granularity: string },
      ) => { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> };
      const segLocale =
        baseLang === "zh" || baseLang === "yue"
          ? "zh-CN"
          : baseLang === "th"
            ? "th"
            : baseLang === "km"
              ? "km"
              : baseLang === "my"
                ? "my"
                : "ja";
      const out: SegmentPiece[] = [];
      let order = 0;
      for (const s of new Seg(segLocale, { granularity: "word" }).segment(raw)) {
        const piece = s.segment.trim();
        if (!piece) continue;
        const clean = cleanLookupToken(piece);
        const isWord = Boolean(s.isWordLike) && clean.length > 0;
        if (!isWord && out.length > 0) {
          // Attach trailing punctuation to previous token for clean display
          out[out.length - 1].text += piece;
          continue;
        }
        out.push({
          text: piece,
          clean: clean || piece,
          wordOrder: isWord ? order++ : null,
          isPhrase: false,
        });
      }
      if (order > 0) {
        return baseLang === "ja" ? mergeJapaneseTokens(out) : out;
      }
    } catch {
      // fall back to whitespace split
    }
  }

  const rawWords = raw.split(/\s+/).filter(Boolean);
  const out: SegmentPiece[] = [];
  let order = 0;
  let i = 0;

  while (i < rawWords.length) {
    let matchedPhrase = false;
    // Check 3-word and 2-word fixed expressions
    for (const span of [3, 2]) {
      if (i + span <= rawWords.length) {
        const slice = rawWords.slice(i, i + span);
        const joinedDisplay = slice.join(" ");
        const joinedClean = cleanLookupToken(joinedDisplay).toLowerCase();
        if (joinedClean && MULTI_WORD_SET.has(joinedClean)) {
          out.push({
            text: joinedDisplay,
            clean: cleanLookupToken(joinedDisplay),
            wordOrder: order++,
            isPhrase: true,
          });
          i += span;
          matchedPhrase = true;
          break;
        }
      }
    }
    if (matchedPhrase) continue;

    const w = rawWords[i];
    const clean = cleanLookupToken(w);
    const isWord = clean.length > 0 && !/^[¡¿.,!?;:…؟。！？،؛、\-–—"'“”‘’]+$/.test(w);
    if (!isWord && out.length > 0) {
      out[out.length - 1].text = `${out[out.length - 1].text}${w}`;
      i += 1;
      continue;
    }
    out.push({
      text: w,
      clean: clean || w,
      wordOrder: isWord ? order++ : null,
      isPhrase: false,
    });
    i += 1;
  }

  return out;
}

// Persistent per-(src, tl) word-gloss cache in memory + disk
const wordGlossStores = new Map<string, Map<string, string>>();
const pendingGlossFlush = new Set<string>();

function getWordGlossStore(pairKey: string): Map<string, string> {
  const existing = wordGlossStores.get(pairKey);
  if (existing) return existing;
  const map = new Map<string, string>();
  const filePath = path.join(GLOSS_CACHE_DIR, "dict", `${pairKey}.json`);
  try {
    const parsed = readJsonCompressed<Record<string, string>>(filePath);
    if (parsed && typeof parsed === "object") {
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "string" && v.trim()) map.set(k, v.trim());
      }
    }
  } catch {
    // ignore corrupt cache
  }
  wordGlossStores.set(pairKey, map);
  return map;
}

function scheduleWordGlossFlush(pairKey: string) {
  if (pendingGlossFlush.has(pairKey)) return;
  pendingGlossFlush.add(pairKey);
  setTimeout(() => {
    pendingGlossFlush.delete(pairKey);
    const map = wordGlossStores.get(pairKey);
    if (!map) return;
    const filePath = path.join(GLOSS_CACHE_DIR, "dict", `${pairKey}.json`);
    try {
      writeJsonCompressed(filePath, Object.fromEntries(map.entries()), 5);
    } catch {
      // ignore disk errors
    }
  }, 1200);
}

async function translateStringsBatch(
  items: string[],
  sl: string,
  tl: string,
  concise = true,
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (items.length === 0 || sl === tl) return out;

  const CHUNK = 40;
  const chunks: string[][] = [];
  for (let i = 0; i < items.length; i += CHUNK) {
    chunks.push(items.slice(i, i + CHUNK));
  }

  const formatVal = (raw: string) => (concise ? conciseGloss(raw) : raw.replace(/\s+/g, " ").trim());

  const fetchClients5 = async (q: string): Promise<string | null> => {
    try {
      const res = await fetch(
        `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: new URLSearchParams({ q }),
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!res.ok) return null;
      const data = (await res.json()) as unknown;
      let joined = "";
      if (Array.isArray(data)) {
        if (typeof data[0] === "string") {
          joined = data.filter((v): v is string => typeof v === "string").join("\n");
        } else if (Array.isArray(data[0])) {
          joined = data
            .map((row) => (Array.isArray(row) && typeof row[0] === "string" ? row[0] : ""))
            .join("");
        }
      }
      return joined.trim() ? joined : null;
    } catch {
      return null;
    }
  };

  const fetchGtx = async (q: string): Promise<string | null> => {
    try {
      const res = await fetch(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: new URLSearchParams({ q }),
          signal: AbortSignal.timeout(6000),
        },
      );
      if (!res.ok) return null;
      const data = (await res.json()) as unknown[];
      const rows = Array.isArray(data?.[0]) ? (data[0] as unknown[]) : [];
      const joined = rows
        .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
        .join("");
      return joined.trim() ? joined : null;
    } catch {
      return null;
    }
  };

  const runChunk = async (batch: string[]) => {
    if (batch.length === 0) return;
    const q = batch.join("\n");
    const joined = (await fetchClients5(q)) ?? (await fetchGtx(q));
    if (!joined) return;
    const splitLines = joined.split(/\r?\n/);
    if (splitLines.length === batch.length) {
      for (let i = 0; i < batch.length; i++) {
        const val = formatVal(splitLines[i] || "");
        if (val) out.set(batch[i], val);
      }
      return;
    }
    if (batch.length > 1) {
      const mid = Math.ceil(batch.length / 2);
      await Promise.all([runChunk(batch.slice(0, mid)), runChunk(batch.slice(mid))]);
    } else if (joined.trim()) {
      const val = formatVal(joined);
      if (val) out.set(batch[0], val);
    }
  };

  const CONCURRENCY = 3;
  let cursor = 0;
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, chunks.length) }, async () => {
      while (cursor < chunks.length) {
        const idx = cursor++;
        await runChunk(chunks[idx]);
      }
    }),
  );

  return out;
}

const romajiCache = new Map<string, string>();

async function fetchJapaneseRomajiBatch(words: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const needed = Array.from(new Set(words.filter((w) => w && hasKanji(w))));
  if (needed.length === 0) return out;

  const missing: string[] = [];
  for (const w of needed) {
    const cached = romajiCache.get(w);
    if (cached) out.set(w, cached);
    else missing.push(w);
  }
  if (missing.length === 0) return out;

  // Query translate_a/single with dt=rm to get accurate kanji readings (romaji)
  const CHUNK = 18;
  const chunks: string[][] = [];
  for (let i = 0; i < missing.length; i += CHUNK) chunks.push(missing.slice(i, i + CHUNK));

  await Promise.all(
    chunks.slice(0, 6).map(async (batch) => {
      try {
        const q = batch.join("\n");
        const res = await fetch(
          `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ja&tl=en&dt=rm`,
          {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
            body: new URLSearchParams({ q }),
            signal: AbortSignal.timeout(5000),
          },
        );
        if (!res.ok) return;
        const data = (await res.json()) as unknown[];
        const rows = Array.isArray(data?.[0]) ? (data[0] as unknown[]) : [];
        // The last row with index 3 holds source transliteration (romaji)
        const fullRm = rows
          .map((seg) => (Array.isArray(seg) && typeof seg[3] === "string" ? seg[3] : ""))
          .join("");
        const splitLines = fullRm.split(/\r?\n/).map((s) => s.trim());
        if (splitLines.length === batch.length) {
          for (let i = 0; i < batch.length; i++) {
            const val = splitLines[i];
            if (val && !hasKanji(val)) {
              out.set(batch[i], val);
              romajiCache.set(batch[i], val);
            }
          }
        }
      } catch {
        // ignore romaji lookup timeout
      }
    }),
  );

  return out;
}

const foreignDictIndexCache = new Map<string, Map<string, { pron: string; meaning: string }>>();

async function getForeignWordIndex(
  lang: SupportedForeignLang,
  getForeignWords?: (l: SupportedForeignLang) => Promise<WordTuple[]>,
): Promise<Map<string, { pron: string; meaning: string }> | null> {
  if (!getForeignWords) return null;
  const cached = foreignDictIndexCache.get(lang);
  if (cached) return cached;
  try {
    const tuples = await getForeignWords(lang);
    const map = new Map<string, { pron: string; meaning: string }>();
    for (const row of tuples) {
      const key = String(row[0] ?? "").trim().toLowerCase();
      if (key && !map.has(key)) {
        map.set(key, {
          pron: String(row[1] ?? "").trim(),
          meaning: String(row[2] ?? "").trim(),
        });
      }
    }
    foreignDictIndexCache.set(lang, map);
    return map;
  } catch {
    return null;
  }
}

export interface GlossServiceDeps {
  enHelper: EnglishDictHelper;
  getForeignWords?: (lang: SupportedForeignLang) => Promise<WordTuple[]>;
}

const episodeGlossMemCache = new Map<string, RealCartoonEpisodeFull>();

export async function enrichCartoonEpisodeWithGlosses(
  episode: RealCartoonEpisodeFull,
  learningLang: string,
  uiLang: string,
  deps: GlossServiceDeps,
): Promise<RealCartoonEpisodeFull> {
  const normLang = normalizeTargetLang(learningLang);
  const cleanUi = (uiLang || "ar").trim().toLowerCase() || "ar";
  const sl = toGoogleLang(normLang);
  const tl = toGoogleLang(cleanUi);
  const sameSrcAndUi = sl === tl;
  const uiBase = cleanUi.split("-")[0] || "ar";
  const isArUi = uiBase === "ar";
  const arabicScriptUi = isArabicUiScript(cleanUi);

  const epMemKey = `${normLang}::${cleanUi}::${episode.id}`;
  const memHit = episodeGlossMemCache.get(epMemKey);
  if (memHit) {
    return { ...memHit, prevId: episode.prevId, nextId: episode.nextId };
  }

  const epDiskFile = path.join(GLOSS_CACHE_DIR, "episodes", normLang, cleanUi, `${episode.id}.json`);
  try {
    const diskEp = readJsonCompressed<RealCartoonEpisodeFull>(epDiskFile);
    if (diskEp) {
      const totalWordTokens = Array.isArray(diskEp?.parts)
        ? diskEp.parts.reduce(
            (acc, p) =>
              acc +
              p.lines.reduce(
                (lAcc, l) =>
                  lAcc + (Array.isArray(l.tokens) ? l.tokens.filter((t) => t.wordOrder !== null).length : 0),
                0,
              ),
            0,
          )
        : 0;
      const resolvedGlossCount = Array.isArray(diskEp?.parts)
        ? diskEp.parts.reduce(
            (acc, p) =>
              acc +
              p.lines.reduce(
                (lAcc, l) =>
                  lAcc +
                  (Array.isArray(l.tokens)
                    ? l.tokens.filter((t) => t.wordOrder !== null && Boolean(t.gloss?.trim())).length
                    : 0),
                0,
              ),
            0,
          )
        : 0;
      const glossOk = sameSrcAndUi || totalWordTokens === 0 || resolvedGlossCount > 0;
      const sentenceOk =
        sameSrcAndUi ||
        diskEp.parts.every((p) =>
          p.lines.every(
            (l) =>
              Boolean(l.ar?.trim()) &&
              l.ar.trim() !== l.en.trim() &&
              (arabicScriptUi || !/[\u0600-\u06FF]/.test(l.ar)) &&
              (arabicScriptUi || !/[\u0600-\u06FF]/.test(l.pron || "")) &&
              (arabicScriptUi ||
                !Array.isArray(l.tokens) ||
                l.tokens.every((t) => !/[\u0600-\u06FF]/.test(t.pron || ""))),
          ),
        );
      if (
        diskEp &&
        glossOk &&
        sentenceOk &&
        Array.isArray(diskEp.parts) &&
        diskEp.parts.length === episode.parts.length &&
        diskEp.parts.every(
          (p, i) =>
            p.lines.length === episode.parts[i].lines.length &&
            p.lines.every((l) => Array.isArray(l.tokens)),
        )
      ) {
        episodeGlossMemCache.set(epMemKey, diskEp);
        return { ...diskEp, prevId: episode.prevId, nextId: episode.nextId };
      }
    }
  } catch {
    // ignore corrupt disk cache
  }

  const pairKey = `${sl}--${tl}`;
  const glossStore = getWordGlossStore(pairKey);
  const foreignDict =
    isTargetForeignLang(normLang)
      ? await getForeignWordIndex(normLang, deps.getForeignWords)
      : null;

  // Tokenize all lines first and collect missing gloss lookups
  const tokenizedParts = episode.parts.map((part) => ({
    ...part,
    lines: part.lines.map((line, lineIdx) => {
      const segs = segmentCueTokens(line.en, normLang);
      const speaker: "a" | "b" = line.speaker ?? (lineIdx % 2 === 0 ? "a" : "b");
      const action: CartoonAction = line.action ?? ACTIONS[(part.partNumber + lineIdx) % ACTIONS.length];
      return { line, segs, speaker, action };
    }),
  }));

  const missingSet = new Set<string>();
  const resolvedDirect = new Map<string, { gloss: string; pron?: string }>();

  for (const part of tokenizedParts) {
    for (const item of part.lines) {
      for (const seg of item.segs) {
        if (seg.wordOrder === null || !seg.clean) continue;
        const lower = seg.clean.toLowerCase();
        if (resolvedDirect.has(lower)) continue;

        if (sameSrcAndUi) {
          resolvedDirect.set(lower, { gloss: "" });
          continue;
        }

        // Built-in accurate grammar/particle map for Japanese (never let Google guess isolated particles!)
        if (normLang === "ja") {
          const jaHit = JA_GRAMMAR_MAP[seg.clean];
          if (jaHit) {
            resolvedDirect.set(lower, {
              gloss: isArUi ? jaHit.ar : jaHit.en,
              pron: jaHit.pron,
            });
            continue;
          }
        }

        // Check persistent word-gloss store first
        const storedGloss = glossStore.get(lower);
        if (storedGloss) {
          resolvedDirect.set(lower, { gloss: storedGloss });
          continue;
        }

        // Fast dictionary check when UI language is Arabic
        if (isArUi) {
          if (normLang === "en" || normLang === "en-gb") {
            const hit = deps.enHelper.lookup(seg.clean);
            if (hit?.meaning) {
              const g = conciseGloss(hit.meaning);
              if (g) {
                resolvedDirect.set(lower, { gloss: g, pron: hit.pron });
                continue;
              }
            }
          } else if (foreignDict) {
            const hit = foreignDict.get(lower);
            if (hit?.meaning) {
              const g = conciseGloss(hit.meaning);
              if (g) {
                resolvedDirect.set(lower, { gloss: g, pron: hit.pron });
                continue;
              }
            }
          }
        }

        missingSet.add(seg.clean);
      }
    }
  }

  // Identify lines needing full-sentence UI translation fallback (e.g., if uiLang != ar and line.ar wasn't translated)
  const missingSentenceSet = new Set<string>();
  if (!sameSrcAndUi) {
    for (const part of tokenizedParts) {
      for (const { line } of part.lines) {
        const curAr = (line.ar || "").trim();
        const curEn = (line.en || "").trim();
        const needsLineTranslation =
          !curAr ||
          curAr === curEn ||
          (!arabicScriptUi && /[\u0600-\u06FF]/.test(curAr));
        if (needsLineTranslation && curEn) {
          missingSentenceSet.add(curEn);
        }
      }
    }
  }

  // Collect Japanese kanji tokens needing real romaji readings
  const kanjiWordsForRomaji =
    normLang === "ja"
      ? Array.from(
          new Set(
            tokenizedParts.flatMap((p) =>
              p.lines.flatMap((item) =>
                item.segs
                  .filter((s) => s.wordOrder !== null && hasKanji(s.clean))
                  .map((s) => s.clean),
              ),
            ),
          ),
        )
      : [];

  // Batch translate any remaining words + fallback sentences + Japanese kanji romaji in parallel
  const [wordBatchResults, sentenceBatchResults, jaRomajiMap] = await Promise.all([
    missingSet.size > 0 && !sameSrcAndUi
      ? translateStringsBatch(Array.from(missingSet), sl, tl, true)
      : Promise.resolve(new Map<string, string>()),
    missingSentenceSet.size > 0 && !sameSrcAndUi
      ? translateStringsBatch(Array.from(missingSentenceSet), sl, tl, false)
      : Promise.resolve(new Map<string, string>()),
    kanjiWordsForRomaji.length > 0
      ? fetchJapaneseRomajiBatch(kanjiWordsForRomaji)
      : Promise.resolve(new Map<string, string>()),
  ]);

  if (missingSet.size > 0 && !sameSrcAndUi) {
    let added = false;
    for (const origWord of missingSet) {
      const lower = origWord.toLowerCase();
      const translated = wordBatchResults.get(origWord);
      if (translated && translated.toLowerCase() !== lower) {
        resolvedDirect.set(lower, { gloss: translated });
        glossStore.set(lower, translated);
        added = true;
      } else {
        resolvedDirect.set(lower, { gloss: "" });
      }
    }
    if (added) {
      scheduleWordGlossFlush(pairKey);
    }
  }

  // Assemble enriched parts with tokens + per-word pron
  let anyGlossResolved = false;
  let totalWordCount = 0;
  const enrichedParts = tokenizedParts.map((part) => ({
    ...part,
    lines: part.lines.map(({ line, segs, speaker, action }): RealCartoonCue => {
      const tokens: CartoonWordToken[] = segs.map((seg) => {
        if (seg.wordOrder === null) {
          return {
            text: seg.text,
            clean: seg.clean,
            gloss: "",
            wordOrder: null,
            isPhrase: seg.isPhrase,
          };
        }
        totalWordCount += 1;
        const lower = seg.clean.toLowerCase();
        const entry = resolvedDirect.get(lower);
        const gVal = entry?.gloss || "";
        if (gVal) anyGlossResolved = true;
        let dictPron =
          entry?.pron ||
          (normLang === "ja" ? jaRomajiMap.get(seg.clean) : "") ||
          foreignDict?.get(lower)?.pron ||
          (normLang === "en" || normLang === "en-gb"
            ? deps.enHelper.pronounceWord(seg.clean)
            : normLang === "ja"
              ? (!hasKanji(seg.clean) ? wanakana.toRomaji(seg.clean).trim() : "")
              : normLang === "zh" || normLang === "yue"
                ? pinyin(seg.clean, { toneType: "symbol" }).replace(/\s+/g, " ").trim()
                : arabicScriptUi && isTargetForeignLang(normLang)
                  ? formatPhonetic(normLang, seg.clean, "")
                  : "");

        // Never leave raw kanji/hanzi as a fake pronunciation string
        if (dictPron && /[\u4E00-\u9FFF]/.test(dictPron)) {
          if (normLang === "ja") {
            dictPron = jaRomajiMap.get(seg.clean) || (!hasKanji(seg.clean) ? wanakana.toRomaji(seg.clean).trim() : "");
          } else if (normLang === "zh" || normLang === "yue") {
            dictPron = pinyin(seg.clean, { toneType: "symbol" }).replace(/\s+/g, " ").trim();
          } else {
            dictPron = "";
          }
        }

        const tokenPron = resolvePhoneticForUiLang({
          rawPron: dictPron || "",
          targetText: seg.clean,
          learningLang: normLang,
          uiLang: cleanUi,
        });
        const finalPron =
          tokenPron && !/[\u4E00-\u9FFF]/.test(tokenPron)
            ? tokenPron
            : dictPron && !/[\u4E00-\u9FFF]/.test(dictPron)
              ? dictPron
              : "";
        return {
          text: seg.text,
          clean: seg.clean,
          gloss: gVal,
          pron: finalPron,
          wordOrder: seg.wordOrder,
          isPhrase: seg.isPhrase,
        };
      });

      const curAr = (line.ar || "").trim();
      const curEn = (line.en || "").trim();
      const nextAr =
        sentenceBatchResults.get(curEn) ||
        (!sameSrcAndUi && (curAr === curEn || (!arabicScriptUi && /[\u0600-\u06FF]/.test(curAr)))
          ? ""
          : curAr);

      return {
        ...line,
        ar: nextAr,
        speaker,
        action,
        tokens,
      };
    }),
  }));

  const enriched: RealCartoonEpisodeFull = {
    ...episode,
    parts: enrichedParts,
  };

  if (sameSrcAndUi || totalWordCount === 0 || anyGlossResolved) {
    episodeGlossMemCache.set(epMemKey, enriched);
    try {
      writeJsonCompressed(epDiskFile, enriched, 5);
    } catch {
      // ignore disk errors
    }
  }

  return enriched;
}
