import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listJsonEntries, readJsonCompressed, writeJsonCompressed } from "./compressedFs.ts";
import { hasPackedDir } from "./dataPack.ts";
import type { Request } from "express";
import { pinyin } from "pinyin-pro";
import * as wanakana from "wanakana";
import { hangulToRomaji, persianToPron } from "./targetLangService.ts";
import { toLatinPhoneticExtra } from "./extraLangPhonetics.ts";
import { loadUiBundle, translateUiBatch } from "./uiTranslateService.ts";
import { resolvePhoneticForUiLang } from "./phoneticByUiEngine.ts";
import { isLatinPhoneticLang } from "../src/lib/latinPhoneticRules.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
const LANG_CACHE_DIR = path.join(DATA_DIR, "lang-cache");
const UI_I18N_DIR = path.join(DATA_DIR, "ui-i18n");

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;
const ARABIC_SCRIPT_UI_CODES = new Set(["ar", "fa", "ur", "ckb", "ps", "sd", "ug"]);
const diskLangExistsCache = new Map<string, boolean>();
function hasDiskLangCache(code: string): boolean {
  const clean = (code || "").trim().toLowerCase();
  if (!clean) return false;
  const cached = diskLangExistsCache.get(clean);
  if (cached !== undefined) return cached;
  const targetDir = path.join(LANG_CACHE_DIR, clean);
  const exists = fs.existsSync(targetDir) || hasPackedDir(targetDir);
  diskLangExistsCache.set(clean, exists);
  return exists;
}

export interface WordTuple extends Array<string | number> {
  0: string;
  1: string;
  2: string;
  3: number;
}

export function normalizeUiLang(raw: unknown): string {
  if (typeof raw !== "string") return "ar";
  const clean = raw.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  return clean || "ar";
}

export function getRequestUiLang(req: Request): string {
  const fromQuery = typeof req.query?.uiLang === "string" ? req.query.uiLang : "";
  const fromHeader = typeof req.headers["x-ui-lang"] === "string" ? req.headers["x-ui-lang"] : "";
  return normalizeUiLang(fromQuery || fromHeader || "ar");
}

export function isArabicScriptUi(uiLang: string): boolean {
  const clean = normalizeUiLang(uiLang);
  if (ARABIC_SCRIPT_UI_CODES.has(clean)) return true;
  return ARABIC_SCRIPT_UI_CODES.has(clean.split("-")[0]);
}

function baseUiLang(uiLang: string): string {
  const clean = normalizeUiLang(uiLang);
  if (clean === "zh-tw" || clean === "zh-hant") return "zh";
  if (clean === "en-gb" || clean === "en-us") return "en";
  return clean.split("-")[0] || "ar";
}

// ---------- Non-Arabic Phonetic Respelling & Transliteration ----------

const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "ye", ё: "yo", ж: "zh",
  з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
  п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts",
  ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  А: "A", Б: "B", В: "V", Г: "G", Д: "D", Е: "Ye", Ё: "Yo", Ж: "Zh",
  З: "Z", И: "I", Й: "Y", К: "K", Л: "L", М: "M", Н: "N", О: "O",
  П: "P", Р: "R", С: "S", Т: "T", У: "U", Ф: "F", Х: "Kh", Ц: "Ts",
  Ч: "Ch", Ш: "Sh", Щ: "Shch", Ъ: "", Ы: "Y", Ь: "", Э: "E", Ю: "Yu", Я: "Ya",
};

function cyrillicToLatinText(raw: string): string {
  let out = "";
  for (const ch of raw) {
    out += CYRILLIC_TO_LATIN[ch] ?? ch;
  }
  return out.replace(/\s+/g, " ").trim();
}

function arabicCharsToLatinFallback(raw: string): string {
  return persianToPron(raw).replace(/[\u0600-\u06FF]/g, "").replace(/\s+/g, " ").trim();
}

function englishWordToLatinPhonetic(word: string): string {
  const w = word.toLowerCase().replace(/[^a-z']/g, "");
  if (!w) return word;
  const special: Record<string, string> = {
    the: "thuh",
    a: "uh",
    an: "an",
    i: "eye",
    you: "yoo",
    he: "hee",
    she: "shee",
    we: "wee",
    they: "thay",
    are: "ahr",
    were: "wur",
    was: "wuz",
    have: "hav",
    one: "wun",
    two: "too",
    three: "three",
    four: "for",
    five: "fyv",
    six: "siks",
    seven: "sev-un",
    eight: "ayt",
    nine: "nyn",
    ten: "ten",
    hello: "heh-loh",
    water: "wah-ter",
    thanks: "thangks",
    thank: "thangk",
    please: "pleez",
    sorry: "sor-ee",
    good: "gud",
    morning: "mor-ning",
    night: "nyt",
    right: "ryt",
    light: "lyt",
    question: "kwes-chun",
    thought: "thawt",
    through: "throo",
    though: "thoh",
    enough: "ih-nuf",
    because: "bih-kawz",
    people: "pee-pul",
    friend: "frend",
    school: "skool",
    heart: "hahrt",
    blood: "blud",
    eye: "eye",
    know: "noh",
    write: "ryt",
    read: "reed",
    listen: "lis-un",
  };
  if (special[w]) return special[w];

  let s = w
    .replace(/tion\b/g, "shun")
    .replace(/sion\b/g, "zhun")
    .replace(/ture\b/g, "cher")
    .replace(/ous\b/g, "us")
    .replace(/ness\b/g, "nes")
    .replace(/ment\b/g, "ment")
    .replace(/able\b/g, "uh-bul")
    .replace(/ible\b/g, "uh-bul")
    .replace(/ight\b/g, "yt")
    .replace(/ough\b/g, "oh")
    .replace(/^kn/, "n")
    .replace(/^wr/, "r")
    .replace(/^wh/, "w")
    .replace(/ph/g, "f")
    .replace(/qu/g, "kw")
    .replace(/ck/g, "k")
    .replace(/ee/g, "ee")
    .replace(/oo/g, "oo")
    .replace(/ea/g, "ee")
    .replace(/ai|ay/g, "ay")
    .replace(/oi|oy/g, "oy")
    .replace(/au|aw/g, "aw")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/c/g, "k")
    .replace(/([bcdfghjklmnpqrstvwxyz])e\b/g, "$1")
    .replace(/(.)\1+/g, "$1");
  return s || w;
}

function germanWordToLatinPhonetic(word: string): string {
  const w = word.toLowerCase();
  if (!w) return word;
  return w
    .replace(/sch/g, "sh")
    .replace(/tsch/g, "ch")
    .replace(/ch/g, "kh")
    .replace(/qu/g, "kv")
    .replace(/ß/g, "ss")
    .replace(/äu|eu/g, "oy")
    .replace(/ei|ai/g, "eye")
    .replace(/ie/g, "ee")
    .replace(/ä/g, "eh")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/^sp/g, "shp")
    .replace(/^st/g, "sht")
    .replace(/w/g, "v")
    .replace(/v/g, "f")
    .replace(/z/g, "ts")
    .replace(/j/g, "y");
}

function frenchWordToLatinPhonetic(word: string): string {
  const w = word.toLowerCase();
  if (!w) return word;
  return w
    .replace(/eau/g, "oh")
    .replace(/au/g, "oh")
    .replace(/ou/g, "oo")
    .replace(/oi/g, "wah")
    .replace(/ch/g, "sh")
    .replace(/gn/g, "ny")
    .replace(/qu/g, "k")
    .replace(/ph/g, "f")
    .replace(/j/g, "zh")
    .replace(/g(?=[eiy])/g, "zh")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/ç/g, "s")
    .replace(/c/g, "k")
    .replace(/[stdpxz]\b/g, "")
    .replace(/e\b/g, "");
}

function spanishWordToLatinPhonetic(word: string): string {
  const w = word.toLowerCase();
  if (!w) return word;
  return w
    .replace(/ll/g, "y")
    .replace(/ñ/g, "ny")
    .replace(/qu/g, "k")
    .replace(/ch/g, "ch")
    .replace(/j/g, "kh")
    .replace(/g(?=[eiy])/g, "kh")
    .replace(/z/g, "s")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/c/g, "k")
    .replace(/^h/g, "");
}

function italianWordToLatinPhonetic(word: string): string {
  const w = word.toLowerCase();
  if (!w) return word;
  return w
    .replace(/sc(?=[eiy])/g, "sh")
    .replace(/c(?=[eiy])/g, "ch")
    .replace(/ch/g, "k")
    .replace(/g(?=[eiy])/g, "j")
    .replace(/gh/g, "g")
    .replace(/gn/g, "ny")
    .replace(/gl(?=[i])/g, "ly")
    .replace(/qu/g, "kw");
}

function turkishWordToLatinPhonetic(word: string): string {
  const w = word.toLowerCase();
  if (!w) return word;
  return w
    .replace(/ç/g, "ch")
    .replace(/ş/g, "sh")
    .replace(/c/g, "j")
    .replace(/ğ/g, "")
    .replace(/ı/g, "uh")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/j/g, "zh");
}

function transformPhraseTokens(text: string, fn: (token: string) => string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const joined = words
    .map((tok) => {
      const m = /^([^a-zA-ZÀ-ÿßçğışöüÇĞİŞÖÜ']*)([a-zA-ZÀ-ÿßçğışöüÇĞİŞÖÜ']+)([^a-zA-ZÀ-ÿßçğışöüÇĞİŞÖÜ']*)$/.exec(tok);
      if (!m) return tok;
      return `${m[1]}${fn(m[2])}${m[3]}`;
    })
    .join(" ");
  return `/${joined}/`;
}

export function localizePronForUiLang(
  rawPron: string,
  targetText: string,
  learningLang: string,
  uiLang: string,
  ipaHint?: string,
): string {
  return resolvePhoneticForUiLang({
    rawPron,
    targetText,
    learningLang,
    uiLang,
    ipaHint,
  });
}

// ---------- Pre-Indexed Multi-Language Dictionaries from Disk Cache ----------

interface PreIndexedLangStore {
  byEnExact: Map<string, string>;
  byEnLower: Map<string, string>;
  storyTitles: Map<string, string>;
  specialtiesMeta: Map<string, { nameAr?: string; taglineAr?: string; categories?: string[] }>;
}

let rawEnWordsRef: WordTuple[] | null = null;
let reverseArabicToEnMap: Map<string, string> | null = null;
const langStoreCache = new Map<string, PreIndexedLangStore>();

export function registerEnWordsForUiLocalizer(rawEnWords: WordTuple[]) {
  if (!rawEnWordsRef) {
    rawEnWordsRef = rawEnWords;
  }
}

// Fallback glossary lookup from oxford-5000.json so Oxford targets/examples & English keys are always known even when learningLang is non-English
interface OxfordRawWordMeta {
  id: string;
  target: string;
  ipa: string;
  pos: string;
  posAr: string;
  meaningAr: string;
  exampleEn: string;
  exampleAr: string;
  example2En: string;
  example2Ar: string;
  collocations: Array<{ en: string; ar: string }>;
}

let oxfordRawByIdCache: Map<string, OxfordRawWordMeta> | null = null;

function getOxfordRawWordMap(): Map<string, OxfordRawWordMeta> {
  if (oxfordRawByIdCache) return oxfordRawByIdCache;
  const map = new Map<string, OxfordRawWordMeta>();
  try {
    const oxPath = path.join(DATA_DIR, "oxford-5000.json");
    const ox = readJsonCompressed<{
      levels?: Array<{
        units?: Array<{
          words?: Array<Partial<OxfordRawWordMeta>>;
        }>;
      }>;
    }>(oxPath);
    if (ox) {
      for (const lvl of ox.levels ?? []) {
        for (const u of lvl.units ?? []) {
          for (const w of u.words ?? []) {
            if (!w.id) continue;
            map.set(w.id, {
              id: w.id,
              target: String(w.target ?? ""),
              ipa: String(w.ipa ?? ""),
              pos: String(w.pos ?? ""),
              posAr: String(w.posAr ?? ""),
              meaningAr: String(w.meaningAr ?? ""),
              exampleEn: String(w.exampleEn ?? ""),
              exampleAr: String(w.exampleAr ?? ""),
              example2En: String(w.example2En ?? ""),
              example2Ar: String(w.example2Ar ?? ""),
              collocations: Array.isArray(w.collocations)
                ? w.collocations.map((c) => ({ en: String(c?.en ?? ""), ar: String(c?.ar ?? "") }))
                : [],
            });
          }
        }
      }
    }
  } catch {
    // ignore
  }
  oxfordRawByIdCache = map;
  return map;
}

function getReverseArabicToEnMap(): Map<string, string> {
  if (reverseArabicToEnMap) return reverseArabicToEnMap;
  const map = new Map<string, string>();
  const addPair = (ar: unknown, en: unknown) => {
    const arStr = typeof ar === "string" ? ar.trim() : "";
    const enStr = typeof en === "string" ? en.trim() : "";
    if (arStr && enStr && !ARABIC_CHAR_RE.test(enStr) && !map.has(arStr)) {
      map.set(arStr, enStr);
    }
  };
  try {
    if (!rawEnWordsRef) {
      const dataWordsPath = path.join(DATA_DIR, "en-words.json");
      const pubWordsPath = path.join(__dirname, "..", "public", "en-words.json");
      rawEnWordsRef =
        readJsonCompressed<WordTuple[]>(dataWordsPath) ??
        readJsonCompressed<WordTuple[]>(pubWordsPath);
    }
    if (rawEnWordsRef) {
      for (const row of rawEnWordsRef) {
        addPair(row[2], row[0]);
      }
    }
    const regPath = path.join(DATA_DIR, "regular-path-words.json");
    const reg = readJsonCompressed<WordTuple[]>(regPath);
    if (reg) {
      for (const row of reg) {
        addPair(row[2], row[0]);
      }
    }
    const sentPath = path.join(DATA_DIR, "sentences-full.json");
    const sents = readJsonCompressed<Array<{ text: string; meaning: string }>>(sentPath);
    if (sents) {
      for (const s of sents) {
        addPair(s.meaning, s.text);
      }
    }
    const oxMap = getOxfordRawWordMap();
    for (const w of oxMap.values()) {
      addPair(w.meaningAr, w.target);
      addPair(w.exampleAr, w.exampleEn);
      addPair(w.example2Ar, w.example2En);
      for (const c of w.collocations) {
        addPair(c.ar, c.en);
      }
    }
  } catch {
    // ignore
  }
  reverseArabicToEnMap = map;
  return map;
}

function getLangStore(langCode: string): PreIndexedLangStore {
  const code = baseUiLang(langCode);
  const existing = langStoreCache.get(code);
  if (existing) return existing;

  const byEnExact = new Map<string, string>();
  const byEnLower = new Map<string, string>();
  const storyTitles = new Map<string, string>();
  const specialtiesMeta = new Map<string, { nameAr?: string; taglineAr?: string; categories?: string[] }>();

  if (hasDiskLangCache(code)) {
    const dir = path.join(LANG_CACHE_DIR, code);

    // 1) Paired 50,000 word list (en-words.json <-> data/lang-cache/{code}/words.json)
    try {
      getReverseArabicToEnMap();
      const wordsFile = path.join(dir, "words.json");
      const langWords = rawEnWordsRef ? readJsonCompressed<WordTuple[]>(wordsFile) : null;
      if (rawEnWordsRef && langWords) {
        const limit = Math.min(rawEnWordsRef.length, langWords.length);
        for (let i = 0; i < limit; i++) {
          const en = String(rawEnWordsRef[i][0] || "").trim();
          const tr = String(langWords[i][0] || "").trim();
          if (en && tr) {
            if (!byEnExact.has(en)) byEnExact.set(en, tr);
            const low = en.toLowerCase();
            if (!byEnLower.has(low)) byEnLower.set(low, tr);
          }
        }
      }
    } catch {
      // ignore
    }

    // 2) translations.json (sentences, story titles, specialties, etc.)
    try {
      const trFile = path.join(dir, "translations.json");
      const raw = readJsonCompressed<Record<string, { text?: string }>>(trFile);
      if (raw) {
        for (const [k, v] of Object.entries(raw)) {
          const tr = (v?.text || "").trim();
          if (k && tr) {
            byEnExact.set(k, tr);
            byEnLower.set(k.toLowerCase(), tr);
          }
        }
      }
    } catch {
      // ignore
    }

    // 3) Cached stage files (stages/*.json or *.json.br)
    try {
      const stagesDir = path.join(dir, "stages");
      for (const fname of listJsonEntries(stagesDir)) {
        const st = readJsonCompressed<{
          words?: Array<{ key?: string; target?: string }>;
          sentences?: Array<{ key?: string; target?: string }>;
        }>(path.join(stagesDir, fname));
        if (!st) continue;
        for (const w of st.words ?? []) {
          if (w.key && w.target) {
            byEnExact.set(w.key, w.target);
            byEnLower.set(w.key.toLowerCase(), w.target);
          }
        }
        for (const s of st.sentences ?? []) {
          if (s.key && s.target) {
            byEnExact.set(s.key, s.target);
            byEnLower.set(s.key.toLowerCase(), s.target);
          }
        }
      }
    } catch {
      // ignore
    }

    // 4) Story titles
    try {
      const titlesFile = path.join(dir, "story-titles.json");
      const parsed = readJsonCompressed<Record<string, string>>(titlesFile);
      if (parsed) {
        for (const [id, title] of Object.entries(parsed)) {
          if (id && title) storyTitles.set(id, title);
        }
      }
    } catch {
      // ignore
    }

    // 5) Specialties meta
    try {
      const specFile = path.join(dir, "specialties-meta.json");
      const parsed = readJsonCompressed<
        Array<{
          id: string;
          nameAr?: string;
          taglineAr?: string;
          categories?: string[];
        }>
      >(specFile);
      if (parsed) {
        for (const item of parsed) {
          if (item?.id) specialtiesMeta.set(item.id, item);
        }
      }
    } catch {
      // ignore
    }
  }

  const store: PreIndexedLangStore = { byEnExact, byEnLower, storyTitles, specialtiesMeta };
  langStoreCache.set(code, store);
  return store;
}

const PROPER_NOUN_LABEL_I18N: Record<string, string> = {
  en: "Proper noun / context word",
  de: "Eigenname / Kontextwort",
  ja: "固有名詞・文脈語",
  ko: "고유명사 / 문맥어",
  fr: "Nom propre / mot contextuel",
  es: "Nombre propio / palabra contextual",
  zh: "专有名词 / 语境词",
  tr: "Özel isim / bağlamsal kelime",
  ru: "Имя собственное / слово из контекста",
  it: "Nome proprio / parola di contesto",
  pt: "Nome próprio / palavra de contexto",
};

const QUICK_PHRASE_FALLBACK_I18N: Record<string, Record<string, string>> = {
  "اسم علم / كلمة سياقية": PROPER_NOUN_LABEL_I18N,
  "مرحباً": { en: "Hello", de: "Hallo", ja: "こんにちは", ko: "안녕하세요", fr: "Bonjour", es: "Hola", zh: "你好", tr: "Merhaba", ru: "Привет", it: "Ciao", pt: "Olá" },
  "شكراً": { en: "Thank you", de: "Danke", ja: "ありがとう", ko: "감사합니다", fr: "Merci", es: "Gracias", zh: "谢谢", tr: "Teşekkürler", ru: "Спасибо", it: "Grazie", pt: "Obrigado" },
  "مع السلامة": { en: "Goodbye", de: "Auf Wiedersehen", ja: "さようなら", ko: "안녕히 가세요", fr: "Au revoir", es: "Adiós", zh: "再见", tr: "Hoşça kal", ru: "До свидания", it: "Arrivederci", pt: "Tchau" },
  "نعم": { en: "Yes", de: "Ja", ja: "はい", ko: "네", fr: "Oui", es: "Sí", zh: "是", tr: "Evet", ru: "Да", it: "Sì", pt: "Sim" },
  "لا": { en: "No", de: "Nein", ja: "いいえ", ko: "아니요", fr: "Non", es: "No", zh: "不是", tr: "Hayır", ru: "Нет", it: "No", pt: "Não" },
};

export function lookupMeaningSync(
  enKey: string | undefined,
  arabicText: string | undefined,
  uiLang: string,
): string | null {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") return arabicText ?? null;

  const bLang = baseUiLang(cleanUi);
  const cleanAr = (arabicText || "").trim();
  if (cleanAr && QUICK_PHRASE_FALLBACK_I18N[cleanAr]) {
    const qHit = QUICK_PHRASE_FALLBACK_I18N[cleanAr][bLang] ?? QUICK_PHRASE_FALLBACK_I18N[cleanAr].en;
    if (qHit) return qHit;
  }

  const rev = getReverseArabicToEnMap();
  const enCandidate =
    (enKey && !ARABIC_CHAR_RE.test(enKey) ? enKey.trim() : "") ||
    (cleanAr ? rev.get(cleanAr) ?? "" : "");

  if (bLang === "en") {
    return enCandidate || null;
  }

  if (enCandidate && hasDiskLangCache(bLang)) {
    const store = getLangStore(bLang);
    const hit = store.byEnExact.get(enCandidate) ?? store.byEnLower.get(enCandidate.toLowerCase());
    if (hit) return hit;
  }

  return null;
}

export async function localizeMeaningListAsync(
  entries: Array<{ enKey?: string; arabic?: string; targetFallback?: string }>,
  uiLang: string,
): Promise<string[]> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    return entries.map((e) => e.arabic || e.enKey || "");
  }

  const bLang = baseUiLang(cleanUi);
  const arabicUi = isArabicScriptUi(cleanUi);
  const results = new Array<string>(entries.length);
  const arabicMissingSet = new Set<string>();

  for (let i = 0; i < entries.length; i++) {
    const { enKey, arabic } = entries[i];
    const hit = lookupMeaningSync(enKey, arabic, cleanUi);
    if (hit) {
      results[i] = hit;
    } else if (arabic && ARABIC_CHAR_RE.test(arabic)) {
      arabicMissingSet.add(arabic.trim());
    } else {
      results[i] = enKey || arabic || "";
    }
  }

  if (arabicMissingSet.size > 0) {
    const missingArr = Array.from(arabicMissingSet);
    const translatedMap: Record<string, string> = {};
    const chunks: string[][] = [];
    for (let i = 0; i < missingArr.length; i += 60) {
      chunks.push(missingArr.slice(i, i + 60));
    }
    for (let i = 0; i < chunks.length; i += 3) {
      const parts = await Promise.all(
        chunks.slice(i, i + 3).map((chunk) => translateUiBatch(cleanUi, cleanUi, chunk)),
      );
      for (const part of parts) {
        Object.assign(translatedMap, part);
      }
    }
    const rev = getReverseArabicToEnMap();
    for (let i = 0; i < entries.length; i++) {
      if (results[i]) continue;
      const { enKey, arabic, targetFallback } = entries[i];
      const cleanAr = (arabic || "").trim();
      const tr = translatedMap[cleanAr];
      if (tr && (arabicUi || !ARABIC_CHAR_RE.test(tr))) {
        results[i] = tr;
      } else {
        const enFallback =
          (enKey && !ARABIC_CHAR_RE.test(enKey) ? enKey.trim() : "") ||
          (cleanAr ? rev.get(cleanAr) ?? "" : "") ||
          (targetFallback && !ARABIC_CHAR_RE.test(targetFallback) ? targetFallback.trim() : "");
        if (enFallback) {
          const cachedFromEn = hasDiskLangCache(bLang)
            ? getLangStore(bLang).byEnLower.get(enFallback.toLowerCase())
            : undefined;
          results[i] = cachedFromEn || enFallback;
        } else {
          results[i] = arabicUi ? cleanAr : (ARABIC_CHAR_RE.test(cleanAr) ? "" : cleanAr);
        }
      }
    }
  }

  return results;
}

// ---------- High-Level Endpoint Localizers ----------

const localizedWordsTupleCache = new Map<string, WordTuple[]>();

export function localizeWordsListForUiLang(
  words: WordTuple[],
  rawEnWords: WordTuple[],
  learningLang: string,
  uiLang: string,
): WordTuple[] {
  const cleanUi = normalizeUiLang(uiLang);

  const cacheKey = `${learningLang}::${cleanUi}`;
  const cached = localizedWordsTupleCache.get(cacheKey);
  if (cached && cached.length === words.length) return cached;

  if (cleanUi === "ar") {
    const outAr: WordTuple[] = words.map((row) => {
      const target = String(row[0] ?? "");
      const rawPron = String(row[1] ?? "");
      const pron = localizePronForUiLang(rawPron, target, learningLang, "ar");
      return pron === rawPron ? row : [target, pron, String(row[2] ?? ""), Number(row[3] ?? 0)];
    });
    localizedWordsTupleCache.set(cacheKey, outAr);
    return outAr;
  }

  registerEnWordsForUiLocalizer(rawEnWords);
  const bLang = baseUiLang(cleanUi);
  const arabicUi = isArabicScriptUi(cleanUi);
  const store = hasDiskLangCache(bLang) ? getLangStore(bLang) : null;
  const uiBundle = loadUiBundle(bLang);
  const rev = getReverseArabicToEnMap();

  const out: WordTuple[] = new Array(words.length);
  for (let i = 0; i < words.length; i++) {
    const row = words[i];
    const target = String(row[0] ?? "");
    const rawPron = String(row[1] ?? "");
    const origAr = String(row[2] ?? "");
    const level = Number(row[3] ?? 0);
    const isEnglishList = learningLang === "en" || learningLang === "en-gb";
    const enKey = isEnglishList
      ? (rawEnWords[i] && String(rawEnWords[i][0] ?? "").trim()) || rev.get(origAr) || target
      : rev.get(origAr) || target;

    const pron = localizePronForUiLang(rawPron, target, learningLang, cleanUi);

    let meaning = origAr;
    if (bLang === "en") {
      meaning = enKey || target;
    } else if (store && enKey) {
      meaning =
        store.byEnExact.get(enKey) ??
        store.byEnLower.get(enKey.toLowerCase()) ??
        (origAr ? uiBundle[origAr] : undefined) ??
        enKey;
    } else if (origAr && uiBundle[origAr]) {
      meaning = uiBundle[origAr];
    } else if (!arabicUi && enKey) {
      meaning = enKey;
    }

    out[i] = [target, pron, meaning, level];
  }

  localizedWordsTupleCache.set(cacheKey, out);
  return out;
}

export async function localizeSentencesForUiLang(
  items: Array<{ id: number; text: string; meaning: string; pron: string; level: number }>,
  enTextById: Map<number, string>,
  learningLang: string,
  uiLang: string,
) {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    return items.map((item) => ({
      ...item,
      pron: localizePronForUiLang(item.pron, item.text, learningLang, "ar"),
    }));
  }

  const meanings = await localizeMeaningListAsync(
    items.map((item) => ({
      enKey: enTextById.get(item.id) || (learningLang.startsWith("en") ? item.text : undefined),
      arabic: item.meaning,
    })),
    cleanUi,
  );

  return items.map((item, idx) => ({
    ...item,
    pron: localizePronForUiLang(item.pron, item.text, learningLang, cleanUi),
    meaning: meanings[idx] || item.meaning,
  }));
}

export async function localizeStagePayloadForUiLang<
  T extends {
    words: Array<{
      key: string;
      target: string;
      pron: string;
      gloss: string;
      posAr?: string;
      explanation?: string;
      examples?: Array<{ target: string; gloss: string }>;
    }>;
    sentences: Array<{
      id: number;
      key: string;
      target: string;
      pron: string;
      gloss: string;
    }>;
  },
>(payload: T, learningLang: string, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    return {
      ...payload,
      words: payload.words.map((w) => ({
        ...w,
        pron: localizePronForUiLang(w.pron, w.target, learningLang, "ar"),
      })),
      sentences: payload.sentences.map((s) => ({
        ...s,
        pron: localizePronForUiLang(s.pron, s.target, learningLang, "ar"),
      })),
    };
  }
  const arabicUi = isArabicScriptUi(cleanUi);

  const wordMeanings = await localizeMeaningListAsync(
    payload.words.map((w) => ({ enKey: w.key, arabic: w.gloss, targetFallback: w.target })),
    cleanUi,
  );
  const sentMeanings = await localizeMeaningListAsync(
    payload.sentences.map((s) => ({ enKey: s.key, arabic: s.gloss, targetFallback: s.target })),
    cleanUi,
  );

  const flatExamples: Array<{ enKey?: string; arabic?: string; targetFallback?: string }> = [];
  for (const w of payload.words) {
    for (const ex of w.examples ?? []) {
      flatExamples.push({
        enKey: learningLang.startsWith("en") ? ex.target : undefined,
        arabic: ex.gloss,
        targetFallback: ex.target,
      });
    }
  }
  const exMeanings = flatExamples.length
    ? await localizeMeaningListAsync(flatExamples, cleanUi)
    : [];

  // Translate explanations via batch service where available; otherwise synthesize clean localized summary
  const expTexts = Array.from(
    new Set(
      payload.words
        .map((w) => (w.explanation || "").trim())
        .filter((s) => s && ARABIC_CHAR_RE.test(s)),
    ),
  );
  const expMap: Record<string, string> = {};
  for (let i = 0; i < expTexts.length; i += 60) {
    const part = await translateUiBatch(cleanUi, cleanUi, expTexts.slice(i, i + 60));
    Object.assign(expMap, part);
  }

  let exCursor = 0;
  return {
    ...payload,
    words: payload.words.map((w, idx) => {
      const nextGloss = wordMeanings[idx] || (!arabicUi && ARABIC_CHAR_RE.test(w.gloss) ? (w.key || w.target) : w.gloss);
      const nextPos = w.posAr ? localizeOxfordPos(undefined, w.posAr, cleanUi) : w.posAr;
      let nextExp = w.explanation;
      if (w.explanation) {
        const mappedExp = expMap[w.explanation.trim()];
        if (mappedExp && (arabicUi || !ARABIC_CHAR_RE.test(mappedExp))) {
          nextExp = mappedExp;
        } else if (!arabicUi && ARABIC_CHAR_RE.test(w.explanation)) {
          nextExp = buildLocalizedWordExplanation(w.target, nextPos, nextGloss, cleanUi);
        }
      }
      return {
        ...w,
        pron: localizePronForUiLang(w.pron, w.target, learningLang, cleanUi),
        gloss: nextGloss,
        ...(nextPos !== undefined ? { posAr: nextPos } : {}),
        ...(nextExp !== undefined ? { explanation: nextExp } : {}),
        ...(w.examples
          ? {
              examples: w.examples.map((ex) => {
                const localizedGloss = exMeanings[exCursor++] || (!arabicUi && ARABIC_CHAR_RE.test(ex.gloss) ? ex.target : ex.gloss);
                return { ...ex, gloss: localizedGloss };
              }),
            }
          : {}),
      };
    }),
    sentences: payload.sentences.map((s, idx) => ({
      ...s,
      pron: localizePronForUiLang(s.pron, s.target, learningLang, cleanUi),
      gloss: sentMeanings[idx] || (!arabicUi && ARABIC_CHAR_RE.test(s.gloss) ? (s.key || s.target) : s.gloss),
    })),
  };
}

export async function localizeStoriesSummaryForUiLang<
  T extends { id: string; title: string; arabicTitle: string },
>(summaries: T[], rawTitleById: Map<string, string>, uiLang: string): Promise<T[]> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") return summaries;

  const bLang = baseUiLang(cleanUi);
  const store = hasDiskLangCache(bLang) ? getLangStore(bLang) : null;

  const missingPairs: Array<{ idx: number; enKey: string; arabic: string }> = [];
  const out = summaries.map((s, idx) => {
    const enTitle = rawTitleById.get(s.id) || s.title;
    if (bLang === "en") {
      return { ...s, arabicTitle: enTitle };
    }
    const cachedTitle =
      store?.storyTitles.get(s.id) ||
      store?.byEnExact.get(enTitle) ||
      store?.byEnLower.get(enTitle.toLowerCase());
    if (cachedTitle) {
      return { ...s, arabicTitle: cachedTitle };
    }
    missingPairs.push({ idx, enKey: enTitle, arabic: s.arabicTitle });
    return s;
  });

  if (missingPairs.length > 0) {
    const translated = await localizeMeaningListAsync(
      missingPairs.map((m) => ({ enKey: m.enKey, arabic: m.arabic })),
      cleanUi,
    );
    missingPairs.forEach((m, i) => {
      if (translated[i]) {
        out[m.idx] = { ...out[m.idx], arabicTitle: translated[i] };
      }
    });
  }

  return out;
}

export function getLocalizedStoryCoverTitle(
  storyId: string,
  baseEnTitle: string,
  arabicTitle: string | undefined,
  uiLang: string,
): string {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") return arabicTitle || baseEnTitle;
  const bLang = baseUiLang(cleanUi);
  if (bLang === "en") return baseEnTitle;
  if (hasDiskLangCache(bLang)) {
    const store = getLangStore(bLang);
    return (
      store.storyTitles.get(storyId) ||
      store.byEnExact.get(baseEnTitle) ||
      store.byEnLower.get(baseEnTitle.toLowerCase()) ||
      baseEnTitle
    );
  }
  return baseEnTitle;
}

export async function localizeStoryFullForUiLang<
  T extends {
    id: string;
    version: { title: string; lines: string[]; pron: string[] };
    arabic: { title: string; lines: string[] };
  },
>(
  story: T,
  rawEnglishStory: { version: { title: string; lines: string[] } } | undefined,
  learningLang: string,
  uiLang: string,
): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    return {
      ...story,
      version: {
        ...story.version,
        pron: story.version.pron.map((p, idx) =>
          localizePronForUiLang(p, story.version.lines[idx] || "", learningLang, "ar"),
        ),
      },
    };
  }

  const bLang = baseUiLang(cleanUi);
  const enTitle = rawEnglishStory?.version.title || story.version.title;
  const enLines = rawEnglishStory?.version.lines ?? [];

  // Check if disk cache already has full translated story lines for uiLang
  let cachedLines: string[] | null = null;
  let cachedTitle: string | null = null;
  if (hasDiskLangCache(bLang)) {
    const storyCacheFile = path.join(LANG_CACHE_DIR, bLang, "stories", `${story.id}.json`);
    try {
      const parsed = readJsonCompressed<{
        version?: { title?: string; lines?: string[] };
      }>(storyCacheFile);
      if (parsed?.version?.lines?.length === story.version.lines.length) {
        cachedLines = parsed.version.lines;
        cachedTitle = parsed.version.title || null;
      }
    } catch {
      // ignore
    }
  }

  const localizedTitle =
    cachedTitle ||
    getLocalizedStoryCoverTitle(story.id, enTitle, story.arabic.title, cleanUi);

  let localizedLines: string[];
  if (bLang === "en" && enLines.length === story.version.lines.length) {
    localizedLines = enLines;
  } else if (cachedLines) {
    localizedLines = cachedLines;
  } else {
    localizedLines = await localizeMeaningListAsync(
      story.arabic.lines.map((arLine, idx) => ({
        enKey: enLines[idx],
        arabic: arLine,
      })),
      cleanUi,
    );
  }

  const localizedPron = story.version.pron.map((p, idx) =>
    localizePronForUiLang(p, story.version.lines[idx] || "", learningLang, cleanUi),
  );

  return {
    ...story,
    version: {
      ...story.version,
      pron: localizedPron,
    },
    arabic: {
      ...story.arabic,
      title: localizedTitle,
      lines: localizedLines,
    },
  };
}

interface CachedSpecialtyMetaUiEntry {
  nameAr: string;
  taglineAr: string;
  categories: string[];
}

const specMetaUiMemCache = new Map<string, Record<string, CachedSpecialtyMetaUiEntry>>();

function getSpecMetaUiDiskPath(cleanUi: string): string {
  return path.join(UI_I18N_DIR, `specialties-meta-${cleanUi}.json`);
}

function loadSpecMetaUiMap(cleanUi: string): Record<string, CachedSpecialtyMetaUiEntry> {
  const existing = specMetaUiMemCache.get(cleanUi);
  if (existing) return existing;
  const fromDisk =
    readJsonCompressed<Record<string, CachedSpecialtyMetaUiEntry>>(
      getSpecMetaUiDiskPath(cleanUi),
    ) ?? {};
  specMetaUiMemCache.set(cleanUi, fromDisk);
  return fromDisk;
}

async function translateUiStringsParallel(
  texts: string[],
  cleanUi: string,
  bLang: string,
): Promise<Record<string, string>> {
  const bundle = loadUiBundle(bLang);
  const out: Record<string, string> = {};
  const missing: string[] = [];

  for (const raw of texts) {
    const clean = raw.trim();
    if (!clean) continue;
    const hit = bundle[clean] || bundle[raw];
    if (hit) {
      out[raw] = hit;
      out[clean] = hit;
    } else if (ARABIC_CHAR_RE.test(clean)) {
      missing.push(clean);
    } else {
      out[raw] = raw;
      out[clean] = clean;
    }
  }

  const uniqueMissing = Array.from(new Set(missing));
  if (uniqueMissing.length > 0) {
    const chunks: string[][] = [];
    for (let i = 0; i < uniqueMissing.length; i += 60) {
      chunks.push(uniqueMissing.slice(i, i + 60));
    }
    for (let i = 0; i < chunks.length; i += 6) {
      const parts = await Promise.all(
        chunks.slice(i, i + 6).map((chunk) => translateUiBatch(cleanUi, cleanUi, chunk)),
      );
      for (const part of parts) {
        Object.assign(out, part);
      }
    }
  }
  return out;
}

export async function localizeSpecialtiesMetaForUiLang<
  T extends {
    id: string;
    nameAr: string;
    nameEn: string;
    taglineAr: string;
    categories: string[];
  },
>(list: T[], uiLang: string, origEnById?: Map<string, string>): Promise<T[]> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") return list;

  const bLang = baseUiLang(cleanUi);
  const arabicUi = isArabicScriptUi(cleanUi);
  const store = hasDiskLangCache(bLang) ? getLangStore(bLang) : null;
  const cachedMap = loadSpecMetaUiMap(cleanUi);
  const bundle = loadUiBundle(bLang);

  const needNameTranslate: Array<{ idx: number; arabic: string; enKey: string }> = [];
  const needTaglineIdx: number[] = [];
  const needCategoryIdx: number[] = [];
  const batchArTexts = new Set<string>();

  const out = list.map((spec, idx) => {
    const origEn = origEnById?.get(spec.id) || spec.nameEn;
    const diskUiHit = cachedMap[spec.id];
    const hasCleanDiskHit =
      diskUiHit?.nameAr &&
      diskUiHit?.taglineAr &&
      Array.isArray(diskUiHit.categories) &&
      diskUiHit.categories.length === spec.categories.length &&
      (arabicUi || !ARABIC_CHAR_RE.test(diskUiHit.nameAr));

    if (hasCleanDiskHit) {
      return {
        ...spec,
        nameAr: bLang === "en" ? origEn : diskUiHit.nameAr,
        taglineAr: diskUiHit.taglineAr,
        categories: diskUiHit.categories,
      };
    }

    if (bLang === "en") {
      needTaglineIdx.push(idx);
      needCategoryIdx.push(idx);
      if (spec.taglineAr && ARABIC_CHAR_RE.test(spec.taglineAr) && !bundle[spec.taglineAr]) {
        batchArTexts.add(spec.taglineAr);
      }
      for (const c of spec.categories) {
        if (c && ARABIC_CHAR_RE.test(c) && !bundle[c]) batchArTexts.add(c);
      }
      return {
        ...spec,
        nameAr: origEn || spec.nameAr,
      };
    }

    const cachedMeta = store?.specialtiesMeta.get(spec.id);
    if (
      cachedMeta?.nameAr &&
      cachedMeta.taglineAr &&
      Array.isArray(cachedMeta.categories) &&
      cachedMeta.categories.length === spec.categories.length &&
      (arabicUi ||
        (!ARABIC_CHAR_RE.test(cachedMeta.nameAr) &&
          !ARABIC_CHAR_RE.test(cachedMeta.taglineAr)))
    ) {
      cachedMap[spec.id] = {
        nameAr: cachedMeta.nameAr,
        taglineAr: cachedMeta.taglineAr,
        categories: cachedMeta.categories,
      };
      return {
        ...spec,
        nameAr: cachedMeta.nameAr,
        taglineAr: cachedMeta.taglineAr,
        categories: cachedMeta.categories,
      };
    }

    const fromStore =
      cachedMeta?.nameAr ||
      store?.byEnExact.get(origEn) ||
      store?.byEnLower.get(origEn.toLowerCase()) ||
      bundle[spec.nameAr];

    needTaglineIdx.push(idx);
    needCategoryIdx.push(idx);
    if (spec.taglineAr && ARABIC_CHAR_RE.test(spec.taglineAr) && !bundle[spec.taglineAr]) {
      batchArTexts.add(spec.taglineAr);
    }
    for (const c of spec.categories) {
      if (c && ARABIC_CHAR_RE.test(c) && !bundle[c]) batchArTexts.add(c);
    }

    if (fromStore && (arabicUi || !ARABIC_CHAR_RE.test(fromStore))) {
      return {
        ...spec,
        nameAr: fromStore,
      };
    }

    needNameTranslate.push({ idx, arabic: spec.nameAr, enKey: origEn });
    if (spec.nameAr && ARABIC_CHAR_RE.test(spec.nameAr)) {
      batchArTexts.add(spec.nameAr);
    }
    return spec;
  });

  if (needNameTranslate.length === 0 && needTaglineIdx.length === 0 && needCategoryIdx.length === 0) {
    return out;
  }

  let translatedMap: Record<string, string> = {};
  if (batchArTexts.size > 0) {
    translatedMap = await translateUiStringsParallel(Array.from(batchArTexts), cleanUi, bLang);
  }

  // Fallback name lookup via English key if batch left any Arabic untranslated
  if (needNameTranslate.length > 0) {
    const unresolved = needNameTranslate.filter((x) => {
      const hit = translatedMap[x.arabic] || bundle[x.arabic];
      return !hit || (!arabicUi && ARABIC_CHAR_RE.test(hit));
    });
    const extraMeanings = unresolved.length
      ? await localizeMeaningListAsync(
          unresolved.map((x) => ({ enKey: x.enKey, arabic: x.arabic })),
          cleanUi,
        )
      : [];
    const extraByIdx = new Map<number, string>();
    unresolved.forEach((x, i) => {
      if (extraMeanings[i]) extraByIdx.set(x.idx, extraMeanings[i]);
    });

    for (const x of needNameTranslate) {
      const resolvedName =
        translatedMap[x.arabic] ||
        bundle[x.arabic] ||
        extraByIdx.get(x.idx) ||
        (!arabicUi ? x.enKey : x.arabic);
      out[x.idx] = { ...out[x.idx], nameAr: resolvedName };
    }
  }

  let cacheDirty = false;
  const resolveText = (raw: string, fallback = raw): string => {
    const trimmed = raw.trim();
    const tr = translatedMap[raw] || translatedMap[trimmed] || bundle[raw] || bundle[trimmed];
    if (tr && (arabicUi || !ARABIC_CHAR_RE.test(tr))) return tr;
    return !arabicUi && ARABIC_CHAR_RE.test(raw) ? fallback : raw;
  };

  for (let i = 0; i < out.length; i++) {
    const spec = out[i];
    const origEn = origEnById?.get(spec.id) || spec.nameEn;
    const nextCats = spec.categories.map((c) => resolveText(c, c));
    const tagFallback =
      bLang === "en" ? `${origEn} — vocabulary & real-world sentences` : spec.taglineAr;
    const nextTag = resolveText(spec.taglineAr, tagFallback);
    out[i] = { ...spec, categories: nextCats, taglineAr: nextTag };
    const prev = cachedMap[spec.id];
    if (
      !prev ||
      prev.nameAr !== out[i].nameAr ||
      prev.taglineAr !== nextTag ||
      prev.categories.join("|") !== nextCats.join("|")
    ) {
      cachedMap[spec.id] = {
        nameAr: out[i].nameAr,
        taglineAr: nextTag,
        categories: nextCats,
      };
      cacheDirty = true;
    }
  }

  if (cacheDirty) {
    try {
      writeJsonCompressed(getSpecMetaUiDiskPath(cleanUi), cachedMap, 6);
    } catch {
      // ignore disk errors
    }
  }

  return out;
}

export async function localizeSpecialtyItemsForUiLang<
  T extends { id: number; text: string; pron: string; meaning: string; level: number; category: number },
>(
  items: T[],
  enTerms: string[],
  learningLang: string,
  uiLang: string,
): Promise<T[]> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    return items.map((item) => ({
      ...item,
      pron: localizePronForUiLang(item.pron, item.text, learningLang, "ar"),
    }));
  }
  const arabicUi = isArabicScriptUi(cleanUi);

  const meanings = await localizeMeaningListAsync(
    items.map((item, idx) => ({
      enKey: enTerms[idx] || (learningLang.startsWith("en") ? item.text : undefined),
      arabic: item.meaning,
      targetFallback: item.text,
    })),
    cleanUi,
  );

  return items.map((item, idx) => ({
    ...item,
    pron: localizePronForUiLang(item.pron, item.text, learningLang, cleanUi),
    meaning: meanings[idx] || (!arabicUi && ARABIC_CHAR_RE.test(item.meaning) ? (enTerms[idx] || item.text) : item.meaning),
  }));
}

// ---------- Oxford 5000, Placement Test & Word Lookup Localizers ----------

const OXFORD_LEVELS_I18N: Record<
  string,
  Record<string, { name: string; tag: string; desc: string }>
> = {
  "ox-a1": {
    en: { name: "Foundation", tag: "First Steps", desc: "Essential everyday words for basic communication and daily routines." },
    de: { name: "Grundlagen", tag: "Erste Schritte", desc: "Wichtige Alltagswörter für grundlegende Gespräche und tägliche Routinen." },
    ja: { name: "基礎レベル", tag: "最初の一歩", desc: "日常会話や毎日の生活に必要な基本単語。" },
    ko: { name: "기초 단계", tag: "첫 걸음", desc: "일상 대화와 기본 의사소통에 필수적인 기초 단어." },
    fr: { name: "Fondation", tag: "Premiers pas", desc: "Mots essentiels du quotidien pour communiquer simplement." },
    es: { name: "Base", tag: "Primeros pasos", desc: "Palabras esenciales de la vida diaria para comunicarte con facilidad." },
    zh: { name: "基础入门", tag: "第一步", desc: "日常交流与基础表达必备的核心词汇。" },
    tr: { name: "Temel Seviye", tag: "İlk Adımlar", desc: "Günlük iletişim için en temel ve yaygın kelimeler." },
    ru: { name: "Базовый", tag: "Первые шаги", desc: "Базовые слова для повседневного общения." },
    it: { name: "Base", tag: "Primi passi", desc: "Parole essenziali di tutti i giorni per comunicare subito." },
    pt: { name: "Fundação", tag: "Primeiros passos", desc: "Palavras essenciais do dia a dia para comunicação básica." },
  },
  "ox-a2": {
    en: { name: "Elementary", tag: "Everyday Life", desc: "Practical vocabulary for travel, work, shopping, and simple conversations." },
    de: { name: "Grundstufe", tag: "Alltagsleben", desc: "Praktischer Wortschatz für Reisen, Arbeit, Einkauf und einfache Gespräche." },
    ja: { name: "初級レベル", tag: "日常生活", desc: "旅行・仕事・買い物・日常会話で使える実用単語。" },
    ko: { name: "초급 단계", tag: "일상 생활", desc: "여행, 직장, 쇼핑과 간단한 대화에 쓰이는 실용 어휘." },
    fr: { name: "Élémentaire", tag: "Vie quotidienne", desc: "Vocabulaire pratique pour voyager, travailler et discuter." },
    es: { name: "Elemental", tag: "Vida diaria", desc: "Vocabulario práctico para viajar, trabajar y conversar." },
    zh: { name: "初级阶段", tag: "日常生活", desc: "旅行、工作、购物和日常对话中的实用词汇。" },
    tr: { name: "Başlangıç Üstü", tag: "Günlük Yaşam", desc: "Seyahat, iş ve günlük konuşmalar için pratik kelimeler." },
    ru: { name: "Элементарный", tag: "Повседневность", desc: "Практическая лексика для поездок, работы и общения." },
    it: { name: "Elementare", tag: "Vita quotidiana", desc: "Vocabolario pratico per viaggi, lavoro e conversazioni." },
    pt: { name: "Elementar", tag: "Vida diária", desc: "Vocabulário prático para viagens, trabalho e conversas simples." },
  },
  "ox-b1": {
    en: { name: "Intermediate", tag: "Fluency Builder", desc: "Core vocabulary to express opinions, plans, experiences, and ideas clearly." },
    de: { name: "Mittelstufe", tag: "Flüssig sprechen", desc: "Kernwortschatz, um Meinungen, Pläne und Erfahrungen klar auszudrücken." },
    ja: { name: "中級レベル", tag: "流暢さの構築", desc: "意見・計画・経験を明確に伝えるための主要語彙。" },
    ko: { name: "중급 단계", tag: "유창성 향상", desc: "의견, 계획, 경험을 명확하게 표현하는 핵심 어휘." },
    fr: { name: "Intermédiaire", tag: "Fluidité", desc: "Vocabulaire clé pour exprimer opinions, projets et expériences." },
    es: { name: "Intermedio", tag: "Fluidez", desc: "Vocabulario clave para expresar opiniones, planes y experiencias." },
    zh: { name: "中级阶段", tag: "流利表达", desc: "清晰表达观点、计划与经历的核心词汇。" },
    tr: { name: "Orta Seviye", tag: "Akıcılık", desc: "Fikirleri, planları ve deneyimleri net anlatmak için temel kelimeler." },
    ru: { name: "Средний", tag: "Свободная речь", desc: "Ключевая лексика для выражения мнений, планов и опыта." },
    it: { name: "Intermedio", tag: "Fluidità", desc: "Lessico chiave per esprimere opinioni, piani ed esperienze." },
    pt: { name: "Intermediário", tag: "Fluência", desc: "Vocabulário central para expressar opiniões, planos e ideias." },
  },
  "ox-b2": {
    en: { name: "Upper-Intermediate", tag: "Confident Speaker", desc: "Rich vocabulary for news, academic topics, debates, and professional contexts." },
    de: { name: "Gute Mittelstufe", tag: "Sicher sprechen", desc: "Vielseitiger Wortschatz für Nachrichten, Studium, Debatten und Beruf." },
    ja: { name: "中上級レベル", tag: "自信ある会話", desc: "ニュース・学術・議論・ビジネスで使える豊かな語彙。" },
    ko: { name: "중상급 단계", tag: "자신감 있는 화자", desc: "뉴스, 학술 주제, 토론, 업무에 쓰이는 풍부한 어휘." },
    fr: { name: "Intermédiaire avancé", tag: "Aisance", desc: "Vocabulaire riche pour l'actualité, les études et le travail." },
    es: { name: "Intermedio alto", tag: "Soltura", desc: "Vocabulario amplio para noticias, debates y entornos profesionales." },
    zh: { name: "中高级阶段", tag: "自信表达", desc: "适用于新闻、学术、辩论和职场环境的丰富词汇。" },
    tr: { name: "Orta Üstü", tag: "Akıcı İletişim", desc: "Haberler, akademik konular ve iş hayatı için zengin kelimeler." },
    ru: { name: "Выше среднего", tag: "Уверенная речь", desc: "Богатый запас для новостей, дискуссий и работы." },
    it: { name: "Intermedio superiore", tag: "Sicurezza", desc: "Lessico ricco per notizie, dibattiti e contesti professionali." },
    pt: { name: "Intermediário superior", tag: "Confiança", desc: "Vocabulário rico para notícias, estudos, debates e trabalho." },
  },
  "ox-c1": {
    en: { name: "Advanced", tag: "Nuance & Precision", desc: "Precise idiomatic and academic expressions for complex writing and speech." },
    de: { name: "Fortgeschritten", tag: "Präzision & Stil", desc: "Präzise idiomatische und akademische Ausdrücke für komplexe Themen." },
    ja: { name: "上級レベル", tag: "精密な表現", desc: "高度な議論や文章で使える洗練された表現と語彙。" },
    ko: { name: "고급 단계", tag: "정밀한 뉘앙스", desc: "복잡한 글쓰기와 토론을 위한 정교한 학술·관용 표현." },
    fr: { name: "Avancé", tag: "Nuance & Précision", desc: "Expressions précises et académiques pour discours complexes." },
    es: { name: "Avanzado", tag: "Matiz y Precisión", desc: "Expresiones precisas y académicas para discursos complejos." },
    zh: { name: "高级阶段", tag: "精准地道", desc: "用于复杂表达与学术写作的精准词汇与地道表达。" },
    tr: { name: "İleri Seviye", tag: "İncelik ve Kesinlik", desc: "Karmaşık konuşma ve yazılar için seçkin ifadeler." },
    ru: { name: "Продвинутый", tag: "Точность речи", desc: "Точные академические и идиоматические выражения." },
    it: { name: "Avanzato", tag: "Precisione", desc: "Espressioni precise e accademiche per discorsi complessi." },
    pt: { name: "Avançado", tag: "Nuance e Precisão", desc: "Expressões precisas e acadêmicas para discursos complexos." },
  },
  "ox-c2": {
    en: { name: "Mastery", tag: "Near-Native", desc: "Rare literary, rhetorical, and high-level mastery vocabulary." },
    de: { name: "Kompetenz", tag: "Muttersprachlich", desc: "Gehobener literarischer und präziser Wortschatz auf höchstem Niveau." },
    ja: { name: "熟達レベル", tag: "ネイティブ級", desc: "文学・修辞・高度な表現を極める最上級語彙。" },
    ko: { name: "최상급", tag: "원어민 수준", desc: "문학적·수사적 뉘앙스까지 구사하는 최고급 어휘." },
    fr: { name: "Maîtrise", tag: "Niveau natif", desc: "Vocabulaire littéraire, rhétorique et de haut niveau." },
    es: { name: "Maestría", tag: "Casi nativo", desc: "Vocabulario literario, retórico y de dominio superior." },
    zh: { name: "精通阶段", tag: "接近母语", desc: "涵盖文学、修辞与高阶表达的精通级词汇。" },
    tr: { name: "Uzmanlık", tag: "Ana Dil Düzeyi", desc: "Edebi ve üst düzey anlatım için ustalık kelimeleri." },
    ru: { name: "Владение в совершенстве", tag: "Уровень носителя", desc: "Редкая литературная и высокоуровневая лексика." },
    it: { name: "Padronanza", tag: "Quasi madrelingua", desc: "Lessico letterario, retorico e di altissimo livello." },
    pt: { name: "Maestria", tag: "Quase nativo", desc: "Vocabulário literário, retórico e de domínio avançado." },
  },
};

const OXFORD_POS_MAP: Record<string, Record<string, string>> = {
  noun: { en: "Noun", de: "Nomen", ja: "名詞", ko: "명사", fr: "Nom", es: "Sustantivo", zh: "名词", tr: "İsim", ru: "Сущ.", it: "Sostantivo", pt: "Substantivo" },
  verb: { en: "Verb", de: "Verb", ja: "動詞", ko: "동사", fr: "Verbe", es: "Verbo", zh: "动词", tr: "Fiil", ru: "Глагол", it: "Verbo", pt: "Verbo" },
  adjective: { en: "Adjective", de: "Adjektiv", ja: "形容詞", ko: "형용사", fr: "Adjectif", es: "Adjetivo", zh: "形容词", tr: "Sıfat", ru: "Прил.", it: "Aggettivo", pt: "Adjetivo" },
  adverb: { en: "Adverb", de: "Adverb", ja: "副詞", ko: "부사", fr: "Adverbe", es: "Adverbio", zh: "副词", tr: "Zarf", ru: "Наречие", it: "Avverbio", pt: "Advérbio" },
  preposition: { en: "Preposition", de: "Präposition", ja: "前置詞", ko: "전치사", fr: "Préposition", es: "Preposición", zh: "介词", tr: "Edat", ru: "Предлог", it: "Preposizione", pt: "Preposição" },
  pronoun: { en: "Pronoun", de: "Pronomen", ja: "代名詞", ko: "대명사", fr: "Pronom", es: "Pronombre", zh: "代词", tr: "Zamir", ru: "Местоим.", it: "Pronome", pt: "Pronome" },
  conjunction: { en: "Conjunction", de: "Konjunktion", ja: "接続詞", ko: "접속사", fr: "Conjonction", es: "Conjunción", zh: "连词", tr: "Bağlaç", ru: "Союз", it: "Congiunzione", pt: "Conjunção" },
  determiner: { en: "Determiner", de: "Artikelwort", ja: "限定詞", ko: "한정사", fr: "Déterminant", es: "Determinante", zh: "限定词", tr: "Belirleyici", ru: "Детерм.", it: "Determinante", pt: "Determinante" },
  exclamation: { en: "Exclamation", de: "Ausruf", ja: "感嘆詞", ko: "감탄사", fr: "Exclamation", es: "Exclamación", zh: "感叹词", tr: "Ünlem", ru: "Междом.", it: "Esclamazione", pt: "Interjeição" },
  number: { en: "Number", de: "Zahlwort", ja: "数詞", ko: "수사", fr: "Nombre", es: "Número", zh: "数词", tr: "Sayı", ru: "Числ.", it: "Numero", pt: "Número" },
  "modal verb": { en: "Modal verb", de: "Modalverb", ja: "助動詞", ko: "조동사", fr: "Verbe modal", es: "Verbo modal", zh: "情态动词", tr: "Kiplik fiil", ru: "Мод. глагол", it: "Verbo modale", pt: "Verbo modal" },
  "auxiliary verb": { en: "Auxiliary verb", de: "Hilfsverb", ja: "助動詞", ko: "조동사", fr: "Auxiliaire", es: "Verbo auxiliar", zh: "助动词", tr: "Yardımcı fiil", ru: "Вспом. глагол", it: "Ausiliare", pt: "Verbo auxiliar" },
  "phrasal verb": { en: "Phrasal verb", de: "Phrasal Verb", ja: "句動詞", ko: "구동사", fr: "Verbe à particule", es: "Verbo frasal", zh: "短语动词", tr: "Öbek fiil", ru: "Фраз. глагол", it: "Verbo frasale", pt: "Verbo frasal" },
  "linking verb": { en: "Linking verb", de: "Kopulaverb", ja: "連結動詞", ko: "연결 동사", fr: "Verbe attributif", es: "Verbo copulativo", zh: "系动词", tr: "Bağ fiil", ru: "Глагол-связка", it: "Verbo copulativo", pt: "Verbo de ligação" },
  phrase: { en: "Phrase", de: "Ausdruck", ja: "句・表現", ko: "구", fr: "Expression", es: "Frase", zh: "短语", tr: "İfade", ru: "Фраза", it: "Frase", pt: "Expressão" },
};

const OXFORD_POS_AR_TO_EN_KEY: Record<string, string> = {
  "اسم": "noun",
  "فعل": "verb",
  "صفة": "adjective",
  "ظرف": "adverb",
  "حال": "adverb",
  "حرف جر": "preposition",
  "ضمير": "pronoun",
  "أداة ربط": "conjunction",
  "حرف عطف": "conjunction",
  "محدد": "determiner",
  "محدّد": "determiner",
  "أداة": "determiner",
  "تعجب": "exclamation",
  "أداة تعجب": "exclamation",
  "رقم": "number",
  "عدد": "number",
  "فعل ناقص": "modal verb",
  "فعل مساعد": "auxiliary verb",
  "فعل مركب": "phrasal verb",
  "عبارة": "phrase",
  "كلمة": "noun",
};

export function localizeOxfordPos(posEn: string | undefined, posAr: string | undefined, uiLang: string): string {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") return posAr || posEn || "";
  const bLang = baseUiLang(cleanUi);

  const rawPos = (posEn || "").trim().toLowerCase();
  const arClean = (posAr || "").trim();

  // Check compound forms like "اسم / فعل" or "noun, verb"
  const parts = rawPos
    ? rawPos.split(/\s*[,/]\s*/).filter(Boolean)
    : arClean.split(/\s*[,/]\s*/).map((p) => OXFORD_POS_AR_TO_EN_KEY[p.trim()] || p.trim()).filter(Boolean);

  if (parts.length > 0) {
    const mapped = parts.map((k) => {
      const cleanK = k.replace(/^(indefinite|definite)\s+/, "");
      const table = OXFORD_POS_MAP[cleanK];
      if (table) return table[bLang] ?? table.en;
      if (!ARABIC_CHAR_RE.test(k)) return k.charAt(0).toUpperCase() + k.slice(1);
      return "";
    }).filter(Boolean);
    if (mapped.length > 0) return mapped.join(" / ");
  }

  return rawPos || (isArabicScriptUi(cleanUi) ? arClean : "Word");
}

function buildLocalizedWordExplanation(
  target: string,
  posLabel: string | undefined,
  meaning: string,
  uiLang: string,
): string {
  const bLang = baseUiLang(uiLang);
  const posPart = posLabel ? `${posLabel} — ` : "";
  const templates: Record<string, string> = {
    en: `${posPart}Used with the meaning "${meaning}" in everyday speech and writing.`,
    de: `${posPart}Wird mit der Bedeutung „${meaning}“ im Alltag und in Sätzen verwendet.`,
    ja: `${posPart}日常会話や文章で「${meaning}」という意味で使われます。`,
    ko: `${posPart}일상 회화와 문장에서 ‘${meaning}’라는 의미로 사용됩니다.`,
    fr: `${posPart}Employé au quotidien avec le sens « ${meaning} ».`,
    es: `${posPart}Se usa en conversaciones cotidianas con el significado «${meaning}».`,
    zh: `${posPart}日常对话和书面表达中常用，意为“${meaning}”。`,
    tr: `${posPart}Günlük konuşma ve cümlelerde “${meaning}” anlamında kullanılır.`,
    ru: `${posPart}Употребляется в повседневной речи в значении «${meaning}».`,
    it: `${posPart}Usato nel linguaggio quotidiano con il significato «${meaning}».`,
    pt: `${posPart}Usado no dia a dia com o sentido de “${meaning}”.`,
  };
  return templates[bLang] ?? templates.en;
}

function localizeOxfordLevelMeta<
  T extends { levelId: string; code: string; nameAr: string; tagAr: string; descriptionAr?: string },
>(lvl: T, uiLang: string): T {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") return lvl;
  const bLang = baseUiLang(cleanUi);
  const tbl = OXFORD_LEVELS_I18N[lvl.levelId];
  const entry = tbl?.[bLang] ?? tbl?.en;
  if (!entry) return lvl;
  return {
    ...lvl,
    nameAr: entry.name,
    tagAr: entry.tag,
    ...(lvl.descriptionAr !== undefined ? { descriptionAr: entry.desc } : {}),
  };
}

function localizeOxfordUnitTitle(unitNumber: number, rawTitleAr: string, uiLang: string): string {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") return rawTitleAr;
  const bLang = baseUiLang(cleanUi);
  const prefixByLang: Record<string, string> = {
    en: `Unit ${unitNumber}`,
    de: `Einheit ${unitNumber}`,
    ja: `ユニット ${unitNumber}`,
    ko: `유닛 ${unitNumber}`,
    fr: `Unité ${unitNumber}`,
    es: `Unidad ${unitNumber}`,
    zh: `第 ${unitNumber} 单元`,
    tr: `Ünite ${unitNumber}`,
    ru: `Раздел ${unitNumber}`,
    it: `Unità ${unitNumber}`,
    pt: `Unidade ${unitNumber}`,
  };
  return prefixByLang[bLang] ?? prefixByLang.en;
}

export async function localizeOxfordLevelsOverviewForUiLang<
  T extends {
    levels: Array<{
      levelId: string;
      code: string;
      nameAr: string;
      tagAr: string;
      descriptionAr: string;
    }>;
  },
>(overview: T, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") return overview;
  return {
    ...overview,
    levels: overview.levels.map((l) => localizeOxfordLevelMeta(l, cleanUi)),
  };
}

export async function localizeOxfordLevelUnitsForUiLang<
  T extends {
    level: { levelId: string; code: string; nameAr: string; tagAr: string; descriptionAr?: string };
    units: Array<{
      unitId: string;
      unitNumber: number;
      titleAr: string;
      subtitleAr: string;
      words: Array<{
        id: string;
        target: string;
        meaningAr: string;
        posAr: string;
        pronAr?: string;
        ipa?: string;
      }>;
    }>;
  },
>(payload: T, learningLang: string, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  const oxRaw = getOxfordRawWordMap();
  const isForeign = !learningLang.startsWith("en");
  if (cleanUi === "ar") {
    return {
      ...payload,
      units: payload.units.map((u) => ({
        ...u,
        words: u.words.map((w) => {
          const raw = oxRaw.get(w.id);
          return {
            ...w,
            pronAr: localizePronForUiLang(
              w.pronAr || "",
              w.target,
              learningLang,
              "ar",
              !isForeign ? (w.ipa || raw?.ipa) : undefined,
            ),
          };
        }),
      })),
    };
  }
  const arabicUi = isArabicScriptUi(cleanUi);

  const wordEntries: Array<{ enKey?: string; arabic?: string; targetFallback?: string }> = [];
  const subEntries: Array<{ enKey?: string; arabic?: string; targetFallback?: string }> = [];
  for (const u of payload.units) {
    subEntries.push({
      enKey: !ARABIC_CHAR_RE.test(u.subtitleAr) ? u.subtitleAr : undefined,
      arabic: u.subtitleAr,
    });
    for (const w of u.words) {
      const raw = oxRaw.get(w.id);
      wordEntries.push({
        enKey: raw?.target || (!isForeign ? w.target : undefined),
        arabic: w.meaningAr,
        targetFallback: w.target,
      });
    }
  }

  const [wordMeanings, subMeanings] = await Promise.all([
    localizeMeaningListAsync(wordEntries, cleanUi),
    localizeMeaningListAsync(subEntries, cleanUi),
  ]);

  let wCursor = 0;
  return {
    ...payload,
    level: localizeOxfordLevelMeta(payload.level, cleanUi),
    units: payload.units.map((u, uIdx) => ({
      ...u,
      titleAr: localizeOxfordUnitTitle(u.unitNumber, u.titleAr, cleanUi),
      subtitleAr: subMeanings[uIdx] || (ARABIC_CHAR_RE.test(u.subtitleAr) && !arabicUi ? u.words.slice(0, 3).map((x) => x.target).join(" • ") : u.subtitleAr),
      words: u.words.map((w) => {
        const raw = oxRaw.get(w.id);
        const localizedMeaning = wordMeanings[wCursor++] || (!arabicUi && ARABIC_CHAR_RE.test(w.meaningAr) ? (raw?.target || w.target) : w.meaningAr);
        const localizedPos = localizeOxfordPos(raw?.pos, w.posAr, cleanUi);
        const localizedPron = localizePronForUiLang(
          w.pronAr || "",
          w.target,
          learningLang,
          cleanUi,
          !isForeign ? (w.ipa || raw?.ipa) : undefined,
        );
        return {
          ...w,
          meaningAr: localizedMeaning,
          posAr: localizedPos,
          pronAr: localizedPron,
        };
      }),
    })),
  };
}

export async function localizeOxfordUnitDetailForUiLang<
  T extends {
    level: { levelId: string; code: string; nameAr: string; tagAr: string };
    unit: {
      unitNumber: number;
      titleAr: string;
      subtitleAr: string;
      words: Array<{
        id: string;
        target: string;
        pos: string;
        posAr: string;
        ipa: string;
        pronAr: string;
        meaningAr: string;
        explanationAr: string;
        usageNoteAr: string;
        collocations: Array<{ en: string; ar: string; pron?: string }>;
        exampleEn: string;
        exampleAr: string;
        examplePron?: string;
        example2En?: string;
        example2Ar?: string;
        example2Pron?: string;
      }>;
    };
    distractors: Array<{ id: string; target: string; meaningAr: string; posAr: string }>;
  },
>(detail: T, learningLang: string, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  const oxRaw = getOxfordRawWordMap();
  const isForeign = !learningLang.startsWith("en");
  if (cleanUi === "ar") {
    return {
      ...detail,
      unit: {
        ...detail.unit,
        words: detail.unit.words.map((w) => {
          const raw = oxRaw.get(w.id);
          return {
            ...w,
            pronAr: localizePronForUiLang(
              w.pronAr || "",
              w.target,
              learningLang,
              "ar",
              !isForeign ? (w.ipa || raw?.ipa) : undefined,
            ),
            collocations: w.collocations.map((c) => ({
              ...c,
              pron: c.en
                ? localizePronForUiLang(c.pron || "", c.en, learningLang, "ar")
                : "",
            })),
            examplePron: w.exampleEn
              ? localizePronForUiLang(w.examplePron || "", w.exampleEn, learningLang, "ar")
              : "",
            ...(w.example2En
              ? {
                  example2Pron: localizePronForUiLang(
                    w.example2Pron || "",
                    w.example2En,
                    learningLang,
                    "ar",
                  ),
                }
              : {}),
          };
        }),
      },
    };
  }
  const arabicUi = isArabicScriptUi(cleanUi);

  const meaningEntries = detail.unit.words.map((w) => {
    const raw = oxRaw.get(w.id);
    return { enKey: raw?.target || (!isForeign ? w.target : undefined), arabic: w.meaningAr, targetFallback: w.target };
  });
  const ex1Entries = detail.unit.words.map((w) => {
    const raw = oxRaw.get(w.id);
    return { enKey: raw?.exampleEn || (!isForeign ? w.exampleEn : undefined), arabic: w.exampleAr, targetFallback: w.exampleEn };
  });
  const ex2Entries = detail.unit.words.map((w) => {
    const raw = oxRaw.get(w.id);
    return { enKey: raw?.example2En || (!isForeign ? w.example2En : undefined), arabic: w.example2Ar || "", targetFallback: w.example2En || "" };
  });
  const distEntries = detail.distractors.map((d) => {
    const raw = oxRaw.get(d.id);
    return { enKey: raw?.target || (!isForeign ? d.target : undefined), arabic: d.meaningAr, targetFallback: d.target };
  });

  const colEntries: Array<{ enKey?: string; arabic?: string; targetFallback?: string }> = [];
  for (const w of detail.unit.words) {
    const raw = oxRaw.get(w.id);
    w.collocations.forEach((c, idx) => {
      colEntries.push({
        enKey: raw?.collocations[idx]?.en || (!isForeign ? c.en : undefined),
        arabic: c.ar,
        targetFallback: c.en,
      });
    });
  }

  const [wordMeanings, ex1Meanings, ex2Meanings, distMeanings, colMeanings] = await Promise.all([
    localizeMeaningListAsync(meaningEntries, cleanUi),
    localizeMeaningListAsync(ex1Entries, cleanUi),
    localizeMeaningListAsync(ex2Entries, cleanUi),
    localizeMeaningListAsync(distEntries, cleanUi),
    colEntries.length ? localizeMeaningListAsync(colEntries, cleanUi) : Promise.resolve([]),
  ]);

  // Translate explanations & usage notes where possible via batch cache
  const noteTexts = Array.from(
    new Set(
      detail.unit.words
        .flatMap((w) => [w.explanationAr, w.usageNoteAr])
        .map((s) => (s || "").trim())
        .filter((s) => s && ARABIC_CHAR_RE.test(s)),
    ),
  );
  const noteMap: Record<string, string> = {};
  for (let i = 0; i < noteTexts.length; i += 60) {
    const part = await translateUiBatch(cleanUi, cleanUi, noteTexts.slice(i, i + 60));
    Object.assign(noteMap, part);
  }

  let colCursor = 0;
  return {
    ...detail,
    level: localizeOxfordLevelMeta(detail.level, cleanUi),
    unit: {
      ...detail.unit,
      titleAr: localizeOxfordUnitTitle(detail.unit.unitNumber, detail.unit.titleAr, cleanUi),
      subtitleAr: ARABIC_CHAR_RE.test(detail.unit.subtitleAr) && !arabicUi
        ? detail.unit.words.slice(0, 4).map((x) => x.target).join(" • ")
        : detail.unit.subtitleAr,
      words: detail.unit.words.map((w, idx) => {
        const raw = oxRaw.get(w.id);
        const nextMeaning = wordMeanings[idx] || (!arabicUi && ARABIC_CHAR_RE.test(w.meaningAr) ? (raw?.target || w.target) : w.meaningAr);
        const nextPosAr = localizeOxfordPos(w.pos || raw?.pos, w.posAr, cleanUi);
        const nextPronAr = localizePronForUiLang(
          w.pronAr || "",
          w.target,
          learningLang,
          cleanUi,
          !isForeign ? (w.ipa || raw?.ipa) : undefined,
        );

        const mappedExp = noteMap[(w.explanationAr || "").trim()];
        const nextExp =
          mappedExp && (arabicUi || !ARABIC_CHAR_RE.test(mappedExp))
            ? mappedExp
            : !arabicUi && ARABIC_CHAR_RE.test(w.explanationAr)
              ? buildLocalizedWordExplanation(w.target, nextPosAr, nextMeaning, cleanUi)
              : w.explanationAr;

        const mappedNote = noteMap[(w.usageNoteAr || "").trim()];
        const nextUsageNote =
          mappedNote && (arabicUi || !ARABIC_CHAR_RE.test(mappedNote))
            ? mappedNote
            : !arabicUi && ARABIC_CHAR_RE.test(w.usageNoteAr)
              ? (w.exampleEn ? `"${w.exampleEn}"` : "")
              : w.usageNoteAr;

        const nextCols = w.collocations.map((c) => {
          const locAr = colMeanings[colCursor++] || (!arabicUi && ARABIC_CHAR_RE.test(c.ar) ? c.en : c.ar);
          const colPron = c.en
            ? localizePronForUiLang(c.pron || "", c.en, learningLang, cleanUi)
            : "";
          return { ...c, ar: locAr, pron: colPron };
        });

        return {
          ...w,
          posAr: nextPosAr,
          pronAr: nextPronAr,
          meaningAr: nextMeaning,
          explanationAr: nextExp,
          usageNoteAr: nextUsageNote,
          collocations: nextCols,
          exampleAr: ex1Meanings[idx] || (!arabicUi && ARABIC_CHAR_RE.test(w.exampleAr) ? w.exampleEn : w.exampleAr),
          examplePron: w.exampleEn
            ? localizePronForUiLang(w.examplePron || "", w.exampleEn, learningLang, cleanUi)
            : "",
          ...(w.example2Ar !== undefined
            ? {
                example2Ar:
                  ex2Meanings[idx] ||
                  (!arabicUi && ARABIC_CHAR_RE.test(w.example2Ar) ? w.example2En || "" : w.example2Ar),
              }
            : {}),
          ...(w.example2En
            ? {
                example2Pron: localizePronForUiLang(
                  w.example2Pron || "",
                  w.example2En,
                  learningLang,
                  cleanUi,
                ),
              }
            : {}),
        };
      }),
    },
    distractors: detail.distractors.map((d, idx) => {
      const raw = oxRaw.get(d.id);
      return {
        ...d,
        meaningAr: distMeanings[idx] || (!arabicUi && ARABIC_CHAR_RE.test(d.meaningAr) ? (raw?.target || d.target) : d.meaningAr),
        posAr: localizeOxfordPos(raw?.pos, d.posAr, cleanUi),
      };
    }),
  };
}

export async function localizeOxfordGroupReviewForUiLang<
  T extends {
    level: { levelId: string; code: string; nameAr: string; tagAr: string };
    words: Array<{
      id: string;
      target: string;
      pos: string;
      posAr: string;
      ipa: string;
      pronAr: string;
      meaningAr: string;
      explanationAr: string;
      usageNoteAr: string;
      collocations: Array<{ en: string; ar: string; pron?: string }>;
      exampleEn: string;
      exampleAr: string;
      examplePron?: string;
      example2En?: string;
      example2Ar?: string;
      example2Pron?: string;
    }>;
  },
>(detail: T, learningLang: string, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    const oxRaw = getOxfordRawWordMap();
    const isForeign = !learningLang.startsWith("en");
    return {
      ...detail,
      words: detail.words.map((w) => {
        const raw = oxRaw.get(w.id);
        return {
          ...w,
          pronAr: localizePronForUiLang(
            w.pronAr || "",
            w.target,
            learningLang,
            "ar",
            !isForeign ? (w.ipa || raw?.ipa) : undefined,
          ),
          collocations: w.collocations.map((c) => ({
            ...c,
            pron: c.en
              ? localizePronForUiLang(c.pron || "", c.en, learningLang, "ar")
              : "",
          })),
          examplePron: w.exampleEn
            ? localizePronForUiLang(w.examplePron || "", w.exampleEn, learningLang, "ar")
            : "",
          ...(w.example2En
            ? {
                example2Pron: localizePronForUiLang(
                  w.example2Pron || "",
                  w.example2En,
                  learningLang,
                  "ar",
                ),
              }
            : {}),
        };
      }),
    };
  }

  const synthetic = await localizeOxfordUnitDetailForUiLang(
    {
      level: detail.level,
      unit: { unitNumber: 1, titleAr: "Unit 1", subtitleAr: "", words: detail.words },
      distractors: [],
    },
    learningLang,
    cleanUi,
  );
  return {
    ...detail,
    level: synthetic.level,
    words: synthetic.unit.words,
  };
}

export async function localizeOxfordWordsCatalogForUiLang<
  T extends {
    items: Array<{
      id: string;
      target: string;
      posAr: string;
      ipa: string;
      pronAr: string;
      meaningAr: string;
      exampleEn: string;
      exampleAr: string;
    }>;
  },
>(payload: T, learningLang: string, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  const oxRaw = getOxfordRawWordMap();
  const isForeign = !learningLang.startsWith("en");
  if (cleanUi === "ar") {
    return {
      ...payload,
      items: payload.items.map((it) => {
        const raw = oxRaw.get(it.id);
        return {
          ...it,
          pronAr: localizePronForUiLang(
            it.pronAr || "",
            it.target,
            learningLang,
            "ar",
            !isForeign ? (it.ipa || raw?.ipa) : undefined,
          ),
        };
      }),
    };
  }
  const arabicUi = isArabicScriptUi(cleanUi);

  const [wordMeanings, exMeanings] = await Promise.all([
    localizeMeaningListAsync(
      payload.items.map((it) => {
        const raw = oxRaw.get(it.id);
        return {
          enKey: raw?.target || (!isForeign ? it.target : undefined),
          arabic: it.meaningAr,
          targetFallback: it.target,
        };
      }),
      cleanUi,
    ),
    localizeMeaningListAsync(
      payload.items.map((it) => {
        const raw = oxRaw.get(it.id);
        return {
          enKey: raw?.exampleEn || (!isForeign ? it.exampleEn : undefined),
          arabic: it.exampleAr,
          targetFallback: it.exampleEn,
        };
      }),
      cleanUi,
    ),
  ]);

  return {
    ...payload,
    items: payload.items.map((it, idx) => {
      const raw = oxRaw.get(it.id);
      return {
        ...it,
        posAr: localizeOxfordPos(raw?.pos, it.posAr, cleanUi),
        pronAr: localizePronForUiLang(
          it.pronAr || "",
          it.target,
          learningLang,
          cleanUi,
          !isForeign ? (it.ipa || raw?.ipa) : undefined,
        ),
        meaningAr: wordMeanings[idx] || (!arabicUi && ARABIC_CHAR_RE.test(it.meaningAr) ? (raw?.target || it.target) : it.meaningAr),
        exampleAr: exMeanings[idx] || (!arabicUi && ARABIC_CHAR_RE.test(it.exampleAr) ? it.exampleEn : it.exampleAr),
      };
    }),
  };
}

export async function localizePlacementQuestionsForUiLang<
  T extends {
    id: string;
    prompt: string;
    pron: string;
    answer: string;
    options: string[];
    reviewDraft: { target: string; meaningAr: string; pron: string };
  },
>(
  questions: T[],
  meta: Array<{ answerEnKey?: string; optionEnKeys?: string[] }>,
  learningLang: string,
  uiLang: string,
): Promise<T[]> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    return questions.map((q) => {
      const nextPron = localizePronForUiLang(q.pron, q.prompt, learningLang, "ar");
      return {
        ...q,
        pron: nextPron,
        reviewDraft: {
          ...q.reviewDraft,
          pron: nextPron,
        },
      };
    });
  }
  const arabicUi = isArabicScriptUi(cleanUi);

  const flatEntries: Array<{ enKey?: string; arabic?: string; targetFallback?: string }> = [];
  questions.forEach((q, qIdx) => {
    const m = meta[qIdx] ?? {};
    flatEntries.push({
      enKey: m.answerEnKey,
      arabic: q.answer,
      targetFallback: q.prompt,
    });
    q.options.forEach((opt, optIdx) => {
      flatEntries.push({
        enKey: m.optionEnKeys?.[optIdx],
        arabic: opt,
        targetFallback: m.optionEnKeys?.[optIdx],
      });
    });
  });

  const localizedFlat = await localizeMeaningListAsync(flatEntries, cleanUi);
  let cursor = 0;
  return questions.map((q, qIdx) => {
    const m = meta[qIdx] ?? {};
    const nextAnswer = localizedFlat[cursor++] || (!arabicUi && ARABIC_CHAR_RE.test(q.answer) ? (m.answerEnKey || q.prompt) : q.answer);
    const nextOptions = q.options.map((opt, optIdx) => {
      const tr = localizedFlat[cursor++];
      if (tr && (arabicUi || !ARABIC_CHAR_RE.test(tr))) return tr;
      return !arabicUi && ARABIC_CHAR_RE.test(opt) ? (m.optionEnKeys?.[optIdx] || "") : opt;
    });
    const nextPron = localizePronForUiLang(q.pron, q.prompt, learningLang, cleanUi);
    return {
      ...q,
      pron: nextPron,
      answer: nextAnswer,
      options: nextOptions,
      reviewDraft: {
        ...q.reviewDraft,
        meaningAr: nextAnswer,
        pron: nextPron,
      },
    };
  });
}

export async function localizeWordLookupForUiLang<
  T extends { word: string; meaning: string; pron: string },
>(result: T, enKeyHint: string | undefined, learningLang: string, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    return {
      ...result,
      pron: localizePronForUiLang(result.pron, result.word, learningLang, "ar"),
    };
  }
  const arabicUi = isArabicScriptUi(cleanUi);
  const resolvedPron = localizePronForUiLang(result.pron, result.word, learningLang, cleanUi);

  // If lookupStoryWord already fetched direct meaning in the user's non-Arabic UI language, keep it directly
  if (result.meaning && !arabicUi && !ARABIC_CHAR_RE.test(result.meaning)) {
    return {
      ...result,
      pron: resolvedPron,
    };
  }

  const [localizedMeaning] = await localizeMeaningListAsync(
    [
      {
        enKey: enKeyHint || (!isTargetForeignUiMatch(learningLang) ? result.word : undefined),
        arabic: result.meaning,
        targetFallback: result.word,
      },
    ],
    cleanUi,
  );

  return {
    ...result,
    meaning:
      localizedMeaning ||
      (!arabicUi && ARABIC_CHAR_RE.test(result.meaning) ? enKeyHint || result.word : result.meaning),
    pron: resolvedPron,
  };
}

function isTargetForeignUiMatch(learningLang: string): boolean {
  const clean = (learningLang || "en").trim().toLowerCase();
  return clean !== "en" && clean !== "en-gb";
}

export async function localizeSpeakingVideoLessonForUiLang<
  T extends {
    levelCode: string;
    levelNameAr: string;
    titleAr: string;
    subtitleAr: string;
    speedLabelAr: string;
    speedTipAr: string;
    lines: Array<{ speaker?: "A" | "B"; speakerNameAr: string; text: string; pron: string; ar: string; fastNoteAr?: string }>;
    quiz: Array<{ questionAr: string; optionsAr: string[] }>;
  },
>(lesson: T, learningLang: string, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    return {
      ...lesson,
      lines: lesson.lines.map((l) => ({
        ...l,
        pron: localizePronForUiLang(l.pron, l.text, learningLang, "ar"),
      })),
    };
  }
  const arabicUi = isArabicScriptUi(cleanUi);

  const uniqueSpeakerNames = Array.from(
    new Set(lesson.lines.map((l) => (l.speakerNameAr || "").trim()).filter(Boolean)),
  );

  const [lineMeanings, metaList, localizedSpeakers] = await Promise.all([
    localizeMeaningListAsync(
      lesson.lines.map((l) => ({
        enKey: !isTargetForeignUiMatch(learningLang) ? l.text : undefined,
        arabic: l.ar,
        targetFallback: l.text,
      })),
      cleanUi,
    ),
    localizeMeaningListAsync(
      [
        { arabic: lesson.levelNameAr, targetFallback: lesson.levelCode },
        { arabic: lesson.titleAr },
        { arabic: lesson.subtitleAr },
        { arabic: lesson.speedLabelAr },
        { arabic: lesson.speedTipAr },
        ...lesson.lines.map((l) => ({ arabic: l.fastNoteAr || "" })),
        ...lesson.quiz.flatMap((q) => [{ arabic: q.questionAr }, ...q.optionsAr.map((o) => ({ arabic: o }))]),
      ],
      cleanUi,
    ),
    localizeMeaningListAsync(
      uniqueSpeakerNames.map((name) => ({ arabic: name })),
      cleanUi,
    ),
  ]);

  const speakerMap = new Map<string, string>();
  uniqueSpeakerNames.forEach((rawName, idx) => {
    let resolved = (localizedSpeakers[idx] || "").trim();
    if (!resolved || (!arabicUi && ARABIC_CHAR_RE.test(resolved))) {
      resolved = !arabicUi ? arabicCharsToLatinFallback(rawName) || rawName : rawName;
    }
    speakerMap.set(rawName, resolved);
  });

  let mCursor = 0;
  const pickMeta = (fallback: string) => {
    const val = (metaList[mCursor++] || "").trim();
    if (val && (arabicUi || !ARABIC_CHAR_RE.test(val))) return val;
    return !arabicUi && ARABIC_CHAR_RE.test(fallback) ? "" : fallback;
  };
  const nextLevelName = pickMeta(lesson.levelNameAr) || lesson.levelCode;
  const nextTitle = pickMeta(lesson.titleAr) || lesson.levelCode;
  const nextSubtitle = pickMeta(lesson.subtitleAr);
  const nextSpeedLabel = pickMeta(lesson.speedLabelAr);
  const nextSpeedTip = pickMeta(lesson.speedTipAr);

  const nextLines = lesson.lines.map((l, idx) => {
    const fastNote = pickMeta(l.fastNoteAr || "");
    const rawSpeaker = (l.speakerNameAr || "").trim();
    const fallbackSpeaker = l.speaker ? `Speaker ${l.speaker}` : "";
    const mappedSpeaker = speakerMap.get(rawSpeaker) || rawSpeaker;
    return {
      ...l,
      speakerNameAr:
        !arabicUi && ARABIC_CHAR_RE.test(mappedSpeaker)
          ? (arabicCharsToLatinFallback(mappedSpeaker) || fallbackSpeaker || mappedSpeaker)
          : mappedSpeaker,
      pron: localizePronForUiLang(l.pron, l.text, learningLang, cleanUi),
      ar: lineMeanings[idx] || (!arabicUi && ARABIC_CHAR_RE.test(l.ar) ? l.text : l.ar),
      ...(l.fastNoteAr !== undefined
        ? { fastNoteAr: fastNote }
        : {}),
    };
  });

  const nextQuiz = lesson.quiz.map((q) => ({
    ...q,
    questionAr: pickMeta(q.questionAr),
    optionsAr: q.optionsAr.map((o) => pickMeta(o)),
  }));

  return {
    ...lesson,
    levelNameAr: nextLevelName,
    titleAr: nextTitle,
    subtitleAr: nextSubtitle,
    speedLabelAr: nextSpeedLabel,
    speedTipAr: nextSpeedTip,
    lines: nextLines,
    quiz: nextQuiz,
  };
}

const speakingCatalogMemCache = new Map<string, unknown>();
const speakingCatalogInFlight = new Map<string, Promise<unknown>>();

export async function localizeSpeakingVideosCatalogForUiLang<
  T extends {
    levels: Array<{
      levelIdx: number;
      code: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
      nameAr: string;
      speedLabelAr: string;
      recommendedRate: number;
      goalAr: string;
    }>;
    videos: Array<{
      levelCode: string;
      levelNameAr: string;
      titleAr: string;
      subtitleAr: string;
      speedLabelAr: string;
      speedTipAr: string;
      lines: Array<{ speaker?: "A" | "B"; speakerNameAr: string; text: string; pron: string; ar: string; fastNoteAr?: string }>;
      quiz: Array<{ questionAr: string; optionsAr: string[] }>;
    }>;
  },
>(catalog: T, learningLang: string, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    return {
      ...catalog,
      videos: catalog.videos.map((v) => ({
        ...v,
        lines: v.lines.map((l) => ({
          ...l,
          pron: localizePronForUiLang(l.pron, l.text, learningLang, "ar"),
        })),
      })),
    };
  }

  const cacheKey = `${learningLang}::${cleanUi}`;
  const cached = speakingCatalogMemCache.get(cacheKey);
  if (cached) return cached as T;

  const inflight = speakingCatalogInFlight.get(cacheKey);
  if (inflight) return (await inflight) as T;

  const job = (async (): Promise<T> => {
    const arabicUi = isArabicScriptUi(cleanUi);
    const isForeign = isTargetForeignUiMatch(learningLang);

    // Deduplicate all metadata, speaker names, and level descriptions into a single batched translation pass
    const metaTextsSet = new Set<string>();
    const addMeta = (s: string | undefined) => {
      const clean = (s || "").trim();
      if (clean && ARABIC_CHAR_RE.test(clean)) metaTextsSet.add(clean);
    };

    for (const lvl of catalog.levels) {
      addMeta(lvl.nameAr);
      addMeta(lvl.speedLabelAr);
      addMeta(lvl.goalAr);
    }
    for (const v of catalog.videos) {
      addMeta(v.levelNameAr);
      addMeta(v.titleAr);
      addMeta(v.subtitleAr);
      addMeta(v.speedLabelAr);
      addMeta(v.speedTipAr);
      for (const l of v.lines) {
        addMeta(l.speakerNameAr);
        addMeta(l.fastNoteAr);
      }
      for (const q of v.quiz) {
        addMeta(q.questionAr);
        for (const o of q.optionsAr) addMeta(o);
      }
    }

    const metaUnique = Array.from(metaTextsSet);
    const allLines = catalog.videos.flatMap((v) => v.lines);

    const [metaTranslated, lineMeanings] = await Promise.all([
      localizeMeaningListAsync(
        metaUnique.map((text) => ({ arabic: text })),
        cleanUi,
      ),
      localizeMeaningListAsync(
        allLines.map((l) => ({
          enKey: !isForeign ? l.text : undefined,
          arabic: l.ar,
          targetFallback: l.text,
        })),
        cleanUi,
      ),
    ]);

    const metaMap = new Map<string, string>();
    metaUnique.forEach((raw, idx) => {
      const tr = (metaTranslated[idx] || "").trim();
      if (tr && (arabicUi || !ARABIC_CHAR_RE.test(tr))) {
        metaMap.set(raw, tr);
      }
    });

    const resolveMeta = (raw: string | undefined, fallback: string) => {
      const clean = (raw || "").trim();
      if (!clean) return fallback;
      const mapped = metaMap.get(clean);
      if (mapped) return mapped;
      if (!arabicUi && ARABIC_CHAR_RE.test(clean)) return fallback;
      return clean;
    };

    const localizedLevels = catalog.levels.map((lvl) => ({
      ...lvl,
      nameAr: resolveMeta(lvl.nameAr, lvl.code),
      speedLabelAr: resolveMeta(lvl.speedLabelAr, `${lvl.recommendedRate}x`),
      goalAr: resolveMeta(lvl.goalAr, `${lvl.code} · ${lvl.recommendedRate}x`),
    }));

    let lCursor = 0;
    const localizedVideos = catalog.videos.map((v) => ({
      ...v,
      levelNameAr: resolveMeta(v.levelNameAr, v.levelCode),
      titleAr: resolveMeta(v.titleAr, v.levelCode),
      subtitleAr: resolveMeta(v.subtitleAr, ""),
      speedLabelAr: resolveMeta(v.speedLabelAr, v.levelCode),
      speedTipAr: resolveMeta(v.speedTipAr, ""),
      lines: v.lines.map((l) => {
        const nextAr = lineMeanings[lCursor++];
        const rawSpeaker = (l.speakerNameAr || "").trim();
        const fallbackSpeaker =
          (!arabicUi ? arabicCharsToLatinFallback(rawSpeaker) : "") ||
          (l.speaker ? `Speaker ${l.speaker}` : "");
        return {
          ...l,
          speakerNameAr: resolveMeta(rawSpeaker, fallbackSpeaker),
          pron: localizePronForUiLang(l.pron, l.text, learningLang, cleanUi),
          ar:
            nextAr && (arabicUi || !ARABIC_CHAR_RE.test(nextAr))
              ? nextAr
              : !arabicUi && ARABIC_CHAR_RE.test(l.ar)
                ? l.text
                : l.ar,
          ...(l.fastNoteAr !== undefined
            ? { fastNoteAr: resolveMeta(l.fastNoteAr, "") }
            : {}),
        };
      }),
      quiz: v.quiz.map((q) => ({
        ...q,
        questionAr: resolveMeta(q.questionAr, ""),
        optionsAr: q.optionsAr.map((o) => resolveMeta(o, "")),
      })),
    }));

    return {
      ...catalog,
      levels: localizedLevels,
      videos: localizedVideos,
    };
  })();

  speakingCatalogInFlight.set(cacheKey, job);
  try {
    const res = await job;
    speakingCatalogMemCache.set(cacheKey, res);
    return res;
  } finally {
    speakingCatalogInFlight.delete(cacheKey);
  }
}

export async function localizeMoviesListForUiLang<
  T extends {
    movieGroups: Array<{ movieId: string; titleAr: string; titleEn: string; count: number }>;
    clips: Array<{
      movieTitle: string;
      movieTitleAr: string;
      sceneTitle: string;
      sceneTitleAr: string;
      genre: string;
      genreAr: string;
      sceneContextAr: string;
    }>;
  },
>(payload: T, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") return payload;
  const arabicUi = isArabicScriptUi(cleanUi);

  const [groupTitles, clipTexts] = await Promise.all([
    localizeMeaningListAsync(
      payload.movieGroups.map((g) => ({
        enKey: g.titleEn,
        arabic: g.titleAr,
        targetFallback: g.titleEn,
      })),
      cleanUi,
    ),
    localizeMeaningListAsync(
      payload.clips.flatMap((c) => [
        { enKey: c.movieTitle, arabic: c.movieTitleAr, targetFallback: c.movieTitle },
        { enKey: c.sceneTitle, arabic: c.sceneTitleAr, targetFallback: c.sceneTitle },
        { enKey: c.genre, arabic: c.genreAr, targetFallback: c.genre },
        { arabic: c.sceneContextAr, targetFallback: c.sceneTitle },
      ]),
      cleanUi,
    ),
  ]);

  let cursor = 0;
  return {
    ...payload,
    movieGroups: payload.movieGroups.map((g, idx) => {
      const nextTitle = groupTitles[idx] || g.titleEn;
      return {
        ...g,
        titleAr: !arabicUi && ARABIC_CHAR_RE.test(nextTitle) ? g.titleEn : nextTitle,
      };
    }),
    clips: payload.clips.map((c) => {
      const nextMovieTitle = clipTexts[cursor++] || c.movieTitle;
      const nextSceneTitle = clipTexts[cursor++] || c.sceneTitle;
      const nextGenre = clipTexts[cursor++] || c.genre;
      const nextContext = clipTexts[cursor++] || c.sceneTitle;
      return {
        ...c,
        movieTitleAr: !arabicUi && ARABIC_CHAR_RE.test(nextMovieTitle) ? c.movieTitle : nextMovieTitle,
        sceneTitleAr: !arabicUi && ARABIC_CHAR_RE.test(nextSceneTitle) ? c.sceneTitle : nextSceneTitle,
        genreAr: !arabicUi && ARABIC_CHAR_RE.test(nextGenre) ? c.genre : nextGenre,
        sceneContextAr: !arabicUi && ARABIC_CHAR_RE.test(nextContext) ? c.sceneTitle : nextContext,
      };
    }),
  };
}

export async function localizeMovieClipForUiLang<
  T extends {
    movieTitle: string;
    movieTitleAr: string;
    sceneTitle: string;
    sceneTitleAr: string;
    genre: string;
    genreAr: string;
    sceneContextAr: string;
    lines: Array<{ en: string; ar: string; pron: string; noteAr?: string }>;
    keyVocab: Array<{ word: string; meaningAr: string; pron: string }>;
  },
>(clip: T, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    return {
      ...clip,
      lines: clip.lines.map((l) => ({
        ...l,
        pron: localizePronForUiLang(l.pron, l.en, "en", "ar"),
      })),
      keyVocab: clip.keyVocab.map((v) => ({
        ...v,
        pron: localizePronForUiLang(v.pron, v.word, "en", "ar"),
      })),
    };
  }
  const arabicUi = isArabicScriptUi(cleanUi);

  const [lineMeanings, vocabMeanings, metaTexts] = await Promise.all([
    localizeMeaningListAsync(
      clip.lines.map((l) => ({ enKey: l.en, arabic: l.ar, targetFallback: l.en })),
      cleanUi,
    ),
    localizeMeaningListAsync(
      clip.keyVocab.map((v) => ({ enKey: v.word, arabic: v.meaningAr, targetFallback: v.word })),
      cleanUi,
    ),
    localizeMeaningListAsync(
      [
        { enKey: clip.movieTitle, arabic: clip.movieTitleAr, targetFallback: clip.movieTitle },
        { enKey: clip.sceneTitle, arabic: clip.sceneTitleAr, targetFallback: clip.sceneTitle },
        { enKey: clip.genre, arabic: clip.genreAr, targetFallback: clip.genre },
        { arabic: clip.sceneContextAr, targetFallback: clip.sceneTitle },
        ...clip.lines.map((l) => ({ arabic: l.noteAr || "" })),
      ],
      cleanUi,
    ),
  ]);

  let mCursor = 0;
  const pickMovieMeta = (fallback: string) => {
    const val = (metaTexts[mCursor++] || "").trim();
    if (val && (arabicUi || !ARABIC_CHAR_RE.test(val))) return val;
    return fallback;
  };
  const nextMovieTitleAr = pickMovieMeta(clip.movieTitle);
  const nextSceneTitleAr = pickMovieMeta(clip.sceneTitle);
  const nextGenreAr = pickMovieMeta(clip.genre);
  const nextContextAr = pickMovieMeta(clip.sceneTitle);

  return {
    ...clip,
    movieTitleAr: nextMovieTitleAr,
    sceneTitleAr: nextSceneTitleAr,
    genreAr: nextGenreAr,
    sceneContextAr: nextContextAr,
    lines: clip.lines.map((l, idx) => {
      const note = metaTexts[mCursor++];
      return {
        ...l,
        pron: localizePronForUiLang(l.pron, l.en, "en", cleanUi),
        ar: lineMeanings[idx] || (!arabicUi && ARABIC_CHAR_RE.test(l.ar) ? l.en : l.ar),
        ...(l.noteAr !== undefined ? { noteAr: note || "" } : {}),
      };
    }),
    keyVocab: clip.keyVocab.map((v, idx) => ({
      ...v,
      pron: localizePronForUiLang(v.pron, v.word, "en", cleanUi),
      meaningAr: vocabMeanings[idx] || (!arabicUi && ARABIC_CHAR_RE.test(v.meaningAr) ? v.word : v.meaningAr),
    })),
  };
}

type CartoonCharLike = { nameEn: string; nameAr: string };
type CartoonEpisodeSummaryLike = {
  seriesAr: string;
  seriesEn: string;
  title: string;
  arabicTitle: string;
  descriptionAr: string;
  characters?: { a: CartoonCharLike; b: CartoonCharLike };
};

export async function localizeRealCartoonsListForUiLang<
  T extends {
    series: Array<{ nameAr: string; nameEn: string; taglineAr: string }>;
    items: CartoonEpisodeSummaryLike[];
  },
>(payload: T, learningLang: string, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") return payload;
  const arabicUi = isArabicScriptUi(cleanUi);
  const isForeign = isTargetForeignUiMatch(learningLang);

  const [seriesTexts, itemTexts] = await Promise.all([
    localizeMeaningListAsync(
      payload.series.flatMap((s) => [
        { enKey: !isForeign ? s.nameEn : undefined, arabic: s.nameAr, targetFallback: s.nameEn },
        { arabic: s.taglineAr, targetFallback: s.nameEn },
      ]),
      cleanUi,
    ),
    localizeMeaningListAsync(
      payload.items.flatMap((ep) => [
        { enKey: !isForeign ? ep.seriesEn : undefined, arabic: ep.seriesAr, targetFallback: ep.seriesEn },
        { enKey: !isForeign ? ep.title : undefined, arabic: ep.arabicTitle, targetFallback: ep.title },
        { arabic: ep.descriptionAr, targetFallback: ep.title },
        ...(ep.characters
          ? [
              { enKey: ep.characters.a.nameEn, arabic: ep.characters.a.nameAr, targetFallback: ep.characters.a.nameEn },
              { enKey: ep.characters.b.nameEn, arabic: ep.characters.b.nameAr, targetFallback: ep.characters.b.nameEn },
            ]
          : []),
      ]),
      cleanUi,
    ),
  ]);

  let sCursor = 0;
  const localizedSeries = payload.series.map((s) => {
    const nextName = seriesTexts[sCursor++] || s.nameEn;
    const nextTagline = seriesTexts[sCursor++] || s.nameEn;
    return {
      ...s,
      nameAr: !arabicUi && ARABIC_CHAR_RE.test(nextName) ? s.nameEn : nextName,
      taglineAr: !arabicUi && ARABIC_CHAR_RE.test(nextTagline) ? s.nameEn : nextTagline,
    };
  });

  let iCursor = 0;
  const localizedItems = payload.items.map((ep) => {
    const nextSeriesAr = itemTexts[iCursor++] || ep.seriesEn;
    const nextArabicTitle = itemTexts[iCursor++] || ep.title;
    const nextDescAr = itemTexts[iCursor++] || ep.title;
    let nextChars = ep.characters;
    if (ep.characters) {
      const nextA = itemTexts[iCursor++] || ep.characters.a.nameEn;
      const nextB = itemTexts[iCursor++] || ep.characters.b.nameEn;
      nextChars = {
        a: {
          ...ep.characters.a,
          nameAr: !arabicUi && ARABIC_CHAR_RE.test(nextA) ? ep.characters.a.nameEn : nextA,
        },
        b: {
          ...ep.characters.b,
          nameAr: !arabicUi && ARABIC_CHAR_RE.test(nextB) ? ep.characters.b.nameEn : nextB,
        },
      };
    }
    return {
      ...ep,
      seriesAr: !arabicUi && ARABIC_CHAR_RE.test(nextSeriesAr) ? ep.seriesEn : nextSeriesAr,
      arabicTitle: !arabicUi && ARABIC_CHAR_RE.test(nextArabicTitle) ? ep.title : nextArabicTitle,
      descriptionAr: !arabicUi && ARABIC_CHAR_RE.test(nextDescAr) ? ep.title : nextDescAr,
      ...(nextChars ? { characters: nextChars } : {}),
    };
  });

  return {
    ...payload,
    series: localizedSeries,
    items: localizedItems,
  };
}

export async function localizeRealCartoonEpisodeForUiLang<
  T extends CartoonEpisodeSummaryLike & {
    parts: Array<{
      partNumber: number;
      partTitleAr: string;
      partTitleEn: string;
      lines: Array<{ en: string; pron: string; ar: string }>;
    }>;
  },
>(episode: T, learningLang: string, uiLang: string): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    return {
      ...episode,
      parts: episode.parts.map((p) => ({
        ...p,
        lines: p.lines.map((l) => ({
          ...l,
          pron: localizePronForUiLang(l.pron, l.en, learningLang, "ar"),
        })),
      })),
    };
  }
  const arabicUi = isArabicScriptUi(cleanUi);
  const isForeign = isTargetForeignUiMatch(learningLang);

  const metaEntries: Array<{ enKey?: string; arabic?: string; targetFallback?: string }> = [
    { enKey: !isForeign ? episode.seriesEn : undefined, arabic: episode.seriesAr, targetFallback: episode.seriesEn },
    { enKey: !isForeign ? episode.title : undefined, arabic: episode.arabicTitle, targetFallback: episode.title },
    { arabic: episode.descriptionAr, targetFallback: episode.title },
  ];
  if (episode.characters) {
    metaEntries.push(
      {
        enKey: episode.characters.a.nameEn,
        arabic: episode.characters.a.nameAr,
        targetFallback: episode.characters.a.nameEn,
      },
      {
        enKey: episode.characters.b.nameEn,
        arabic: episode.characters.b.nameAr,
        targetFallback: episode.characters.b.nameEn,
      },
    );
  }
  for (const p of episode.parts) {
    metaEntries.push({
      enKey: p.partTitleEn,
      arabic: p.partTitleAr,
      targetFallback: p.partTitleEn,
    });
  }

  const lineEntries = episode.parts.flatMap((p) =>
    p.lines.map((l) => ({
      enKey: !isForeign ? l.en : undefined,
      arabic: l.ar,
      targetFallback: l.en,
    })),
  );

  const [metaTexts, lineMeanings] = await Promise.all([
    localizeMeaningListAsync(metaEntries, cleanUi),
    localizeMeaningListAsync(lineEntries, cleanUi),
  ]);

  let mCursor = 0;
  const nextSeriesAr = metaTexts[mCursor++] || episode.seriesEn;
  const nextArabicTitle = metaTexts[mCursor++] || episode.title;
  const nextDescAr = metaTexts[mCursor++] || episode.title;
  let nextChars = episode.characters;
  if (episode.characters) {
    const nextA = metaTexts[mCursor++] || episode.characters.a.nameEn;
    const nextB = metaTexts[mCursor++] || episode.characters.b.nameEn;
    nextChars = {
      a: {
        ...episode.characters.a,
        nameAr: !arabicUi && ARABIC_CHAR_RE.test(nextA) ? episode.characters.a.nameEn : nextA,
      },
      b: {
        ...episode.characters.b,
        nameAr: !arabicUi && ARABIC_CHAR_RE.test(nextB) ? episode.characters.b.nameEn : nextB,
      },
    };
  }

  let lCursor = 0;
  const nextParts = episode.parts.map((p) => {
    const rawPartTitle = metaTexts[mCursor++] || p.partTitleEn;
    const nextPartTitle = !arabicUi && ARABIC_CHAR_RE.test(rawPartTitle) ? p.partTitleEn : rawPartTitle;
    return {
      ...p,
      partTitleAr: nextPartTitle,
      lines: p.lines.map((l) => {
        const nextAr = lineMeanings[lCursor++] || l.ar;
        return {
          ...l,
          pron: localizePronForUiLang(l.pron, l.en, learningLang, cleanUi),
          ar: !arabicUi && ARABIC_CHAR_RE.test(nextAr) ? l.en : nextAr,
        };
      }),
    };
  });

  return {
    ...episode,
    seriesAr: !arabicUi && ARABIC_CHAR_RE.test(nextSeriesAr) ? episode.seriesEn : nextSeriesAr,
    arabicTitle: !arabicUi && ARABIC_CHAR_RE.test(nextArabicTitle) ? episode.title : nextArabicTitle,
    descriptionAr: !arabicUi && ARABIC_CHAR_RE.test(nextDescAr) ? episode.title : nextDescAr,
    ...(nextChars ? { characters: nextChars } : {}),
    parts: nextParts,
  };
}

// ---------- Level Zero Content Localizer (Categories, Alphabet, Word Bank, Lessons) ----------

export interface LevelZeroWordCatLike {
  id: string;
  labelAr: string;
  previewAr: string;
}

export interface LevelZeroAlphaWordLike {
  en: string;
  ar: string;
  phonetic: string;
}

export interface LevelZeroAlphaEntryLike {
  upper: string;
  lower: string;
  nameAr: string;
  soundAr: string;
  tipAr: string;
  words: LevelZeroAlphaWordLike[];
}

export interface LevelZeroBeginnerWordLike {
  id: string;
  category: string;
  groupAr: string;
  digit?: string;
  spelling?: string;
  en: string;
  ar: string;
  phonetic: string;
  replyEn?: string;
  replyAr?: string;
  exampleEn?: string;
  exampleAr?: string;
}

export interface LevelZeroLessonItemLike {
  id: string;
  kind: string;
  digit?: string;
  spelling?: string;
  main: string;
  letterSpeech?: string;
  speechText: string;
  arabicPhonetic: string;
  meaningAr: string;
  exampleEn?: string;
  exampleAr?: string;
  extraWords?: LevelZeroAlphaWordLike[];
  tipAr?: string;
}

export interface LevelZeroQuestionLike {
  id: string;
  kind: string;
  promptAr: string;
  audioText?: string;
  visualPrompt?: string;
  options: string[];
  answer: string;
  hintAr: string;
}

export interface LevelZeroLessonLike {
  id: string;
  number: number;
  unitNumber: number;
  unitTitleAr: string;
  titleAr: string;
  subtitleAr: string;
  items: LevelZeroLessonItemLike[];
  questions: LevelZeroQuestionLike[];
}

export interface LevelZeroLocalizeInput {
  categories?: LevelZeroWordCatLike[];
  alphabet?: LevelZeroAlphaEntryLike[];
  words?: LevelZeroBeginnerWordLike[];
  lessons?: LevelZeroLessonLike[];
}

const levelZeroMemCache = new Map<string, LevelZeroLocalizeInput>();
const levelZeroInFlight = new Map<string, Promise<LevelZeroLocalizeInput>>();

export async function localizeLevelZeroPayloadForUiLang(
  payload: LevelZeroLocalizeInput,
  learningLang: string,
  uiLang: string,
  cacheTag = "full",
): Promise<LevelZeroLocalizeInput> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") {
    const outAr: LevelZeroLocalizeInput = {};
    if (payload.categories) outAr.categories = payload.categories;
    if (payload.alphabet) {
      outAr.alphabet = payload.alphabet.map((a) => ({
        ...a,
        words: (a.words ?? []).map((w) => ({
          ...w,
          phonetic: localizePronForUiLang(w.phonetic, w.en, learningLang, "ar"),
        })),
      }));
    }
    if (payload.words) {
      outAr.words = payload.words.map((w) => ({
        ...w,
        phonetic: localizePronForUiLang(w.phonetic, w.en, learningLang, "ar"),
      }));
    }
    if (payload.lessons) {
      outAr.lessons = payload.lessons.map((lesson) => ({
        ...lesson,
        items: (lesson.items ?? []).map((it) => ({
          ...it,
          arabicPhonetic: localizePronForUiLang(it.arabicPhonetic, it.speechText, learningLang, "ar"),
          ...(it.extraWords
            ? {
                extraWords: it.extraWords.map((ew) => ({
                  ...ew,
                  phonetic: localizePronForUiLang(ew.phonetic, ew.en, learningLang, "ar"),
                })),
              }
            : {}),
        })),
      }));
    }
    return outAr;
  }

  const cacheKey = `${cacheTag}::${learningLang}::${cleanUi}`;
  const cached = levelZeroMemCache.get(cacheKey);
  if (cached) return cached;

  const inflight = levelZeroInFlight.get(cacheKey);
  if (inflight) return inflight;

  const job = (async (): Promise<LevelZeroLocalizeInput> => {
    const arabicUi = isArabicScriptUi(cleanUi);
    const isEnglishTarget = !isTargetForeignUiMatch(learningLang);

    // Collect deduplicated Arabic text entries paired with optional English key where learningLang is English
    const meaningPairs = new Map<string, { enKey?: string; arabic: string; targetFallback?: string }>();
    const addPair = (arabic: string | undefined, enKey?: string, targetFallback?: string) => {
      const cleanAr = (arabic || "").trim();
      if (!cleanAr || !ARABIC_CHAR_RE.test(cleanAr)) return;
      const key = `${cleanAr}|||${enKey || ""}`;
      if (!meaningPairs.has(key)) {
        meaningPairs.set(key, {
          enKey: enKey && !ARABIC_CHAR_RE.test(enKey) ? enKey.trim() : undefined,
          arabic: cleanAr,
          targetFallback,
        });
      }
    };

    for (const c of payload.categories ?? []) {
      addPair(c.labelAr, undefined, c.id);
      addPair(c.previewAr, undefined, c.id);
    }

    for (const a of payload.alphabet ?? []) {
      addPair(a.nameAr, undefined, a.upper);
      addPair(a.soundAr, undefined, a.lower || a.upper);
      addPair(a.tipAr, undefined, a.upper);
      for (const w of a.words ?? []) {
        addPair(w.ar, isEnglishTarget ? w.en : undefined, w.en);
      }
    }

    for (const w of payload.words ?? []) {
      addPair(w.groupAr, undefined, w.category);
      addPair(w.ar, isEnglishTarget ? w.en : undefined, w.en);
      addPair(w.replyAr, isEnglishTarget ? w.replyEn : undefined, w.replyEn);
      addPair(w.exampleAr, isEnglishTarget ? w.exampleEn : undefined, w.exampleEn);
    }

    for (const lesson of payload.lessons ?? []) {
      addPair(lesson.unitTitleAr, undefined, `Unit ${lesson.unitNumber}`);
      addPair(lesson.titleAr, undefined, `Lesson ${lesson.number}`);
      addPair(lesson.subtitleAr, undefined, `Lesson ${lesson.number}`);
      for (const it of lesson.items ?? []) {
        addPair(it.meaningAr, isEnglishTarget ? it.speechText : undefined, it.speechText);
        addPair(it.exampleAr, isEnglishTarget ? it.exampleEn : undefined, it.exampleEn);
        addPair(it.tipAr, undefined, it.speechText);
        for (const ew of it.extraWords ?? []) {
          addPair(ew.ar, isEnglishTarget ? ew.en : undefined, ew.en);
        }
      }
      for (const q of lesson.questions ?? []) {
        addPair(q.promptAr, undefined, q.visualPrompt || q.audioText || "");
        addPair(q.hintAr, undefined, q.visualPrompt || q.audioText || "");
        for (const opt of q.options ?? []) {
          addPair(opt, undefined, q.visualPrompt || q.audioText || "");
        }
        addPair(q.answer, undefined, q.visualPrompt || q.audioText || "");
      }
    }

    const pairList = Array.from(meaningPairs.entries());
    const translatedList = pairList.length
      ? await localizeMeaningListAsync(
          pairList.map(([, entry]) => entry),
          cleanUi,
        )
      : [];

    const pairMap = new Map<string, string>();
    const plainArMap = new Map<string, string>();
    pairList.forEach(([key, entry], idx) => {
      const tr = (translatedList[idx] || "").trim();
      if (tr && (arabicUi || !ARABIC_CHAR_RE.test(tr))) {
        pairMap.set(key, tr);
        if (!plainArMap.has(entry.arabic)) {
          plainArMap.set(entry.arabic, tr);
        }
      }
    });

    const resolveAr = (arabic: string | undefined, enKey: string | undefined, fallback: string) => {
      const cleanAr = (arabic || "").trim();
      if (!cleanAr) return cleanAr;
      if (!ARABIC_CHAR_RE.test(cleanAr)) return cleanAr;
      const key = `${cleanAr}|||${enKey || ""}`;
      const hit = pairMap.get(key) || plainArMap.get(cleanAr);
      if (hit && (arabicUi || !ARABIC_CHAR_RE.test(hit))) return hit;
      if (arabicUi) return cleanAr;
      const latinFallback = arabicCharsToLatinFallback(cleanAr);
      return fallback || latinFallback || cleanAr;
    };

    const localizePhoneticStrict = (rawPhonetic: string, target: string) => {
      const next = localizePronForUiLang(rawPhonetic, target, learningLang, cleanUi);
      if (arabicUi || !ARABIC_CHAR_RE.test(next)) return next;
      return arabicCharsToLatinFallback(next) || target;
    };

    const out: LevelZeroLocalizeInput = {};

    if (payload.categories) {
      out.categories = payload.categories.map((c) => ({
        ...c,
        labelAr: resolveAr(c.labelAr, undefined, c.id),
        previewAr: resolveAr(c.previewAr, undefined, ""),
      }));
    }

    if (payload.alphabet) {
      out.alphabet = payload.alphabet.map((a) => ({
        ...a,
        nameAr: resolveAr(a.nameAr, undefined, a.upper),
        soundAr: resolveAr(a.soundAr, undefined, arabicCharsToLatinFallback(a.soundAr) || a.lower || a.upper),
        tipAr: resolveAr(a.tipAr, undefined, a.upper),
        words: (a.words ?? []).map((w) => ({
          ...w,
          ar: resolveAr(w.ar, isEnglishTarget ? w.en : undefined, w.en),
          phonetic: localizePhoneticStrict(w.phonetic, w.en),
        })),
      }));
    }

    if (payload.words) {
      out.words = payload.words.map((w) => ({
        ...w,
        groupAr: resolveAr(w.groupAr, undefined, w.category),
        ar: resolveAr(w.ar, isEnglishTarget ? w.en : undefined, w.en),
        phonetic: localizePhoneticStrict(w.phonetic, w.en),
        ...(w.replyAr !== undefined
          ? { replyAr: resolveAr(w.replyAr, isEnglishTarget ? w.replyEn : undefined, w.replyEn || "") }
          : {}),
        ...(w.exampleAr !== undefined
          ? { exampleAr: resolveAr(w.exampleAr, isEnglishTarget ? w.exampleEn : undefined, w.exampleEn || "") }
          : {}),
      }));
    }

    if (payload.lessons) {
      out.lessons = payload.lessons.map((lesson) => ({
        ...lesson,
        unitTitleAr: resolveAr(lesson.unitTitleAr, undefined, `Unit ${lesson.unitNumber}`),
        titleAr: resolveAr(lesson.titleAr, undefined, `Lesson ${lesson.number}`),
        subtitleAr: resolveAr(lesson.subtitleAr, undefined, ""),
        items: (lesson.items ?? []).map((it) => ({
          ...it,
          arabicPhonetic: localizePhoneticStrict(it.arabicPhonetic, it.speechText),
          meaningAr: resolveAr(it.meaningAr, isEnglishTarget ? it.speechText : undefined, it.speechText),
          ...(it.exampleAr !== undefined
            ? { exampleAr: resolveAr(it.exampleAr, isEnglishTarget ? it.exampleEn : undefined, it.exampleEn || "") }
            : {}),
          ...(it.tipAr !== undefined
            ? { tipAr: resolveAr(it.tipAr, undefined, "") }
            : {}),
          ...(it.extraWords
            ? {
                extraWords: it.extraWords.map((ew) => ({
                  ...ew,
                  ar: resolveAr(ew.ar, isEnglishTarget ? ew.en : undefined, ew.en),
                  phonetic: localizePhoneticStrict(ew.phonetic, ew.en),
                })),
              }
            : {}),
        })),
        questions: (lesson.questions ?? []).map((q) => {
          const nextOptions = (q.options ?? []).map((opt) =>
            resolveAr(opt, undefined, arabicCharsToLatinFallback(opt) || opt),
          );
          const ansIdx = (q.options ?? []).indexOf(q.answer);
          const nextAnswer =
            ansIdx >= 0
              ? nextOptions[ansIdx]
              : resolveAr(q.answer, undefined, arabicCharsToLatinFallback(q.answer) || q.answer);
          return {
            ...q,
            promptAr: resolveAr(q.promptAr, undefined, q.visualPrompt || q.audioText || ""),
            hintAr: resolveAr(q.hintAr, undefined, ""),
            options: nextOptions,
            answer: nextAnswer,
          };
        }),
      }));
    }

    return out;
  })();

  levelZeroInFlight.set(cacheKey, job);
  try {
    const res = await job;
    levelZeroMemCache.set(cacheKey, res);
    return res;
  } finally {
    levelZeroInFlight.delete(cacheKey);
  }
}

const schoolUiMemCache = new Map<string, unknown>();

export async function localizeSchoolPayloadForUiLang<T>(
  payload: T,
  cacheTag: string,
  learningLang: string,
  uiLang: string,
): Promise<T> {
  const cleanUi = normalizeUiLang(uiLang);
  if (!payload || typeof payload !== "object") {
    return payload;
  }

  const cacheKey = `${cacheTag}::${learningLang}::${cleanUi}`;
  const mem = schoolUiMemCache.get(cacheKey);
  if (mem) return mem as T;

  if (cleanUi === "ar") {
    if (!isLatinPhoneticLang(learningLang)) {
      return payload;
    }
    const rewritePronOnly = (val: unknown): unknown => {
      if (!val || typeof val !== "object") return val;
      if (Array.isArray(val)) return val.map(rewritePronOnly);
      const obj = val as Record<string, unknown>;
      const out: Record<string, unknown> = {};
      const siblingTarget =
        (typeof obj.text === "string" && obj.text) ||
        (typeof obj.target === "string" && obj.target) ||
        (typeof obj.word === "string" && obj.word) ||
        (typeof obj.en === "string" && obj.en) ||
        (typeof obj.speechText === "string" && obj.speechText) ||
        "";

      for (const [k, v] of Object.entries(obj)) {
        if (k === "pron" || k === "phonetic" || k === "arabicPhonetic") {
          const rawPron = typeof v === "string" ? v : "";
          out[k] = siblingTarget
            ? localizePronForUiLang(rawPron, siblingTarget, learningLang, "ar")
            : rawPron;
        } else if (v && typeof v === "object") {
          out[k] = rewritePronOnly(v);
        } else {
          out[k] = v;
        }
      }
      return out;
    };
    const cleaned = rewritePronOnly(payload) as T;
    schoolUiMemCache.set(cacheKey, cleaned);
    return cleaned;
  }

  const arabicUi = isArabicScriptUi(cleanUi);
  const sink = new Set<string>();
  const skipKeys = new Set(["pron", "phonetic", "arabicPhonetic", "ipa", "audioText", "text", "target", "word", "en"]);

  const collect = (val: unknown) => {
    if (!val || typeof val !== "object") return;
    if (Array.isArray(val)) {
      val.forEach(collect);
      return;
    }
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (typeof v === "string") {
        const trimmed = v.trim();
        if (!skipKeys.has(k) && trimmed && ARABIC_CHAR_RE.test(trimmed)) {
          sink.add(trimmed);
        }
      } else if (v && typeof v === "object") {
        collect(v);
      }
    }
  };
  collect(payload);

  const uniqueList = Array.from(sink);
  const translatedList = uniqueList.length
    ? await localizeMeaningListAsync(
        uniqueList.map((arabic) => ({ arabic })),
        cleanUi,
      )
    : [];

  const trMap = new Map<string, string>();
  uniqueList.forEach((orig, idx) => {
    const tr = (translatedList[idx] || "").trim();
    if (tr && (arabicUi || !ARABIC_CHAR_RE.test(tr))) {
      trMap.set(orig, tr);
    }
  });

  const rewrite = (val: unknown): unknown => {
    if (!val || typeof val !== "object") return val;
    if (Array.isArray(val)) return val.map(rewrite);
    const obj = val as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    const siblingTarget =
      (typeof obj.text === "string" && obj.text) ||
      (typeof obj.target === "string" && obj.target) ||
      (typeof obj.word === "string" && obj.word) ||
      (typeof obj.en === "string" && obj.en) ||
      (typeof obj.speechText === "string" && obj.speechText) ||
      "";

    for (const [k, v] of Object.entries(obj)) {
      if (k === "pron" || k === "phonetic" || k === "arabicPhonetic") {
        const rawPron = typeof v === "string" ? v : "";
        out[k] = siblingTarget
          ? localizePronForUiLang(rawPron, siblingTarget, learningLang, cleanUi)
          : rawPron;
      } else if (typeof v === "string" && !skipKeys.has(k)) {
        const trimmed = v.trim();
        const mapped = trMap.get(trimmed);
        out[k] = mapped || (!arabicUi && ARABIC_CHAR_RE.test(trimmed) ? (arabicCharsToLatinFallback(trimmed) || v) : v);
      } else if (v && typeof v === "object") {
        out[k] = rewrite(v);
      } else {
        out[k] = v;
      }
    }
    return out;
  };

  const localized = rewrite(payload) as T;
  schoolUiMemCache.set(cacheKey, localized);
  return localized;
}


