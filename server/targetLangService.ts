import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJsonCompressed, writeJsonCompressed } from "./compressedFs.ts";
import { GoogleGenAI, Type } from "@google/genai";
import { pinyin } from "pinyin-pro";
import * as wanakana from "wanakana";
import Kuroshiro from "kuroshiro";
import KuromojiAnalyzer from "kuroshiro-analyzer-kuromoji";
import { getMultilingualWordOverride } from "./coreStageMultilingual.ts";
import {
  EXTRA_FOREIGN_LANG_SET,
  EXTRA_LANG_FULL_NAME,
  EXTRA_LANG_NAME_AR,
  EXTRA_NON_LATIN_SCRIPT_LANGS,
  formatExtraPhonetic,
  toArabicStoryPronLineExtra,
  toLatinPhoneticExtra,
  type ExtraForeignLang,
} from "./extraLangPhonetics.ts";
import {
  europeanTargetToArabicPhonetic,
  extractPureLatinTail,
  isLatinPhoneticLang,
} from "../src/lib/latinPhoneticRules.ts";
import {
  parseSearchQuery,
  precomputeSearchFields,
  scoreSearchCandidate,
  type PrecomputedSearchFields,
} from "./smartSearch.ts";

export interface WordTuple extends Array<string | number> {
  0: string;
  1: string;
  2: string;
  3: number;
}

export type SupportedForeignLang =
  | "fa"
  | "ja"
  | "zh"
  | "ko"
  | "fr"
  | "es"
  | "ru"
  | "de"
  | "tr"
  | "it"
  | ExtraForeignLang;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_ROOT = path.join(__dirname, "..", "data", "lang-cache");

export function normalizeTargetLang(lang: unknown): string {
  if (typeof lang !== "string") return "en";
  const norm = lang.trim().toLowerCase().replace(/_/g, "-");
  if (norm === "en-gb" || norm === "en-uk") return "en-gb";
  const base = norm.split("-")[0] || "en";
  return base;
}

export function isTargetForeignLang(lang: unknown): lang is SupportedForeignLang {
  const norm = normalizeTargetLang(lang);
  return (
    norm === "fa" ||
    norm === "ja" ||
    norm === "zh" ||
    norm === "ko" ||
    norm === "fr" ||
    norm === "es" ||
    norm === "ru" ||
    norm === "de" ||
    norm === "tr" ||
    norm === "it" ||
    EXTRA_FOREIGN_LANG_SET.has(norm)
  );
}

function ensureDir(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export const LANG_NAME_AR: Record<SupportedForeignLang, string> = {
  fa: "الفارسية",
  ja: "اليابانية",
  zh: "الصينية",
  ko: "الكورية",
  fr: "الفرنسية",
  es: "الإسبانية",
  ru: "الروسية",
  de: "الألمانية",
  tr: "التركية",
  it: "الإيطالية",
  ...EXTRA_LANG_NAME_AR,
};

export function cachePath(lang: SupportedForeignLang, ...segments: string[]): string {
  return path.join(CACHE_ROOT, lang, ...segments);
}

export function readJsonFile<T>(filePath: string): T | null {
  return readJsonCompressed<T>(filePath);
}

export function writeJsonFile(filePath: string, data: unknown) {
  try {
    writeJsonCompressed(filePath, data, 5);
  } catch {
    // ignore disk errors
  }
}

export function romajiToArabic(romajiRaw: string): string {
  let s = (romajiRaw || "").trim();
  if (!s) return "";
  s = s
    .replace(/ā/g, "aa")
    .replace(/ī/g, "ii")
    .replace(/ū/g, "uu")
    .replace(/ē/g, "ee")
    .replace(/ō/g, "oo")
    .replace(/['’]/g, "");

  const rules: Array<[RegExp, string]> = [
    [/konnichiwa/gi, "كونّيتشيوا"],
    [/konbanwa/gi, "كونبانوا"],
    [/ohayoo|ohayou/gi, "أوهايو"],
    [/arigatoo|arigatou/gi, "آريغاتو"],
    [/gozaimasu/gi, "غوزايماس"],
    [/sumimasen/gi, "سوميماسين"],
    [/desu\b/gi, "دِس"],
    [/masu\b/gi, "ماس"],
    [/tsu/gi, "تسو"],
    [/sha/gi, "شا"],
    [/shi/gi, "شي"],
    [/shu/gi, "شو"],
    [/she/gi, "شيه"],
    [/sho/gi, "شو"],
    [/chi/gi, "تشي"],
    [/cha/gi, "تشا"],
    [/chu/gi, "تشو"],
    [/cho/gi, "تشو"],
    [/ja/gi, "جا"],
    [/ji/gi, "جي"],
    [/ju/gi, "جو"],
    [/jo/gi, "جو"],
    [/kya/gi, "كيا"],
    [/kyu/gi, "كيو"],
    [/kyo/gi, "كيو"],
    [/gya/gi, "غيا"],
    [/gyu/gi, "غيو"],
    [/gyo/gi, "غيو"],
    [/nya/gi, "نيا"],
    [/nyu/gi, "نيو"],
    [/nyo/gi, "نيو"],
    [/hya/gi, "هيا"],
    [/hyu/gi, "هيو"],
    [/hyo/gi, "هيو"],
    [/bya/gi, "بيا"],
    [/byu/gi, "بيو"],
    [/byo/gi, "بيو"],
    [/pya/gi, "پيا"],
    [/pyu/gi, "پيو"],
    [/pyo/gi, "پيو"],
    [/mya/gi, "ميا"],
    [/myu/gi, "ميو"],
    [/myo/gi, "ميو"],
    [/rya/gi, "ريا"],
    [/ryu/gi, "ريو"],
    [/ryo/gi, "ريو"],
    [/kk/gi, "كّ"],
    [/tt/gi, "تّ"],
    [/pp/gi, "پّ"],
    [/ss/gi, "سّ"],
    [/aa/gi, "آ"],
    [/ii/gi, "إي"],
    [/uu/gi, "أو"],
    [/ee/gi, "إيه"],
    [/oo|ou/gi, "أو"],
    [/ka/gi, "كا"],
    [/ki/gi, "كي"],
    [/ku/gi, "كو"],
    [/ke/gi, "كيه"],
    [/ko/gi, "كو"],
    [/ga/gi, "غا"],
    [/gi/gi, "غي"],
    [/gu/gi, "غو"],
    [/ge/gi, "غيه"],
    [/go/gi, "غو"],
    [/sa/gi, "سا"],
    [/su/gi, "سو"],
    [/se/gi, "سيه"],
    [/so/gi, "سو"],
    [/za/gi, "زا"],
    [/zu/gi, "زو"],
    [/ze/gi, "زيه"],
    [/zo/gi, "زو"],
    [/ta/gi, "تا"],
    [/te/gi, "تيه"],
    [/to/gi, "تو"],
    [/da/gi, "دا"],
    [/di/gi, "دي"],
    [/du/gi, "دو"],
    [/de/gi, "ديه"],
    [/do/gi, "دو"],
    [/na/gi, "نا"],
    [/ni/gi, "ني"],
    [/nu/gi, "نو"],
    [/ne/gi, "نيه"],
    [/no/gi, "نو"],
    [/ha/gi, "ها"],
    [/hi/gi, "هي"],
    [/fu/gi, "فو"],
    [/he/gi, "هيه"],
    [/ho/gi, "هو"],
    [/ba/gi, "با"],
    [/bi/gi, "بي"],
    [/bu/gi, "بو"],
    [/be/gi, "بيه"],
    [/bo/gi, "بو"],
    [/pa/gi, "پا"],
    [/pi/gi, "پي"],
    [/pu/gi, "پو"],
    [/pe/gi, "پيه"],
    [/po/gi, "پو"],
    [/ma/gi, "ما"],
    [/mi/gi, "مي"],
    [/mu/gi, "مو"],
    [/me/gi, "ميه"],
    [/mo/gi, "مو"],
    [/ya/gi, "يا"],
    [/yu/gi, "يو"],
    [/yo/gi, "يو"],
    [/ra/gi, "را"],
    [/ri/gi, "ري"],
    [/ru/gi, "رو"],
    [/re/gi, "ريه"],
    [/ro/gi, "رو"],
    [/wa/gi, "وا"],
    [/wo/gi, "أو"],
    [/fa/gi, "فا"],
    [/fi/gi, "في"],
    [/fe/gi, "فيه"],
    [/fo/gi, "فو"],
    [/va/gi, "ڤا"],
    [/vi/gi, "ڤي"],
    [/vu/gi, "ڤو"],
    [/ve/gi, "ڤيه"],
    [/vo/gi, "ڤو"],
  ];

  let out = s.toLowerCase();
  for (const [rx, rep] of rules) {
    out = out.replace(rx, rep);
  }
  out = out
    .replace(/n(?![aeiouāīūēōy])/gi, "ن")
    .replace(/k/g, "ك")
    .replace(/g/g, "غ")
    .replace(/s/g, "س")
    .replace(/z/g, "ز")
    .replace(/t/g, "ت")
    .replace(/d/g, "د")
    .replace(/h/g, "هـ")
    .replace(/f/g, "ف")
    .replace(/p/g, "پ")
    .replace(/b/g, "ب")
    .replace(/m/g, "م")
    .replace(/y/g, "ي")
    .replace(/r/g, "ر")
    .replace(/w/g, "و")
    .replace(/a/g, "ا")
    .replace(/i/g, "ي")
    .replace(/u/g, "و")
    .replace(/e/g, "يه")
    .replace(/o/g, "و")
    .replace(/\s+/g, " ")
    .trim();

  return out;
}

const PINYIN_INITIAL_AR: Record<string, string> = {
  zh: "ج",
  ch: "تش",
  sh: "ش",
  b: "ب",
  p: "پ",
  m: "م",
  f: "ف",
  d: "د",
  t: "ت",
  n: "ن",
  l: "ل",
  g: "غ",
  k: "ك",
  h: "هـ",
  j: "ج",
  q: "تش",
  x: "ش",
  z: "دز",
  c: "تس",
  s: "س",
  r: "ر",
  y: "ي",
  w: "و",
};

const PINYIN_FINAL_AR: Record<string, string> = {
  iang: "يانغ",
  iong: "يونغ",
  uang: "وانغ",
  ang: "انغ",
  eng: "نغ",
  ing: "ينغ",
  ong: "ونغ",
  iao: "ياو",
  ian: "يان",
  uan: "وان",
  uai: "واي",
  üan: "يوان",
  ia: "يا",
  ie: "يه",
  iu: "يو",
  ua: "وا",
  uo: "وو",
  ui: "وي",
  ue: "ويه",
  üe: "ويه",
  ün: "يون",
  ai: "اي",
  ei: "يه",
  ao: "او",
  ou: "و",
  an: "ان",
  en: "ن",
  in: "ين",
  un: "ون",
  er: "أر",
  a: "ا",
  o: "و",
  e: "و",
  i: "ي",
  u: "و",
  ü: "يو",
};

function pinyinSyllableToArabic(ini: string, fin: string): string {
  const c = ini.toLowerCase();
  const f = fin.toLowerCase();

  if (!c) {
    if (f === "a") return "آ";
    if (f === "ai") return "آي";
    if (f === "an") return "آن";
    if (f === "ang") return "آنغ";
    if (f === "ao") return "آو";
    if (f === "o") return "أو";
    if (f === "ou") return "أو";
    if (f === "e") return "أو";
    if (f === "ei") return "إيه";
    if (f === "en") return "إن";
    if (f === "eng") return "إنغ";
    if (f === "er") return "أر";
    return PINYIN_FINAL_AR[f] ?? f;
  }

  if (c === "y") {
    if (f === "i") return "يي";
    if (f === "in") return "يين";
    if (f === "ing") return "يينغ";
    if (f === "u" || f === "ü") return "يو";
    if (f === "ue" || f === "üe") return "يويه";
    if (f === "uan" || f === "üan") return "يوان";
    if (f === "un" || f === "ün") return "يون";
    if (f === "ou") return "يو";
    if (f === "ong") return "يونغ";
    if (f === "e") return "ييه";
    return "ي" + (PINYIN_FINAL_AR[f] ?? f);
  }
  if (c === "w") {
    if (f === "u") return "وو";
    if (f === "o") return "وو";
    if (f === "ei") return "ويه";
    if (f === "en") return "ون";
    if (f === "eng") return "ونغ";
    if (f === "a") return "وا";
    if (f === "ai") return "واي";
    if (f === "an") return "وان";
    if (f === "ang") return "وانغ";
    return "و" + (PINYIN_FINAL_AR[f] ?? f);
  }

  if (f === "i" && (c === "z" || c === "c" || c === "s" || c === "zh" || c === "ch" || c === "sh" || c === "r")) {
    if (c === "z") return "دز";
    if (c === "c") return "تسي";
    if (c === "s") return "سي";
    if (c === "zh") return "جي";
    if (c === "ch") return "تشي";
    if (c === "sh") return "شي";
    return "ري";
  }

  if (c === "j" || c === "q" || c === "x") {
    if (f === "u") return (PINYIN_INITIAL_AR[c] ?? c) + "و";
    if (f === "ue") return (PINYIN_INITIAL_AR[c] ?? c) + "ويه";
    if (f === "uan") return (PINYIN_INITIAL_AR[c] ?? c) + "وان";
    if (f === "un") return (PINYIN_INITIAL_AR[c] ?? c) + "ون";
  }

  const iniAr = c === "h" ? "ه" : (PINYIN_INITIAL_AR[c] ?? c);
  if (f === "ei" && iniAr === "ه") return "هيه";
  if (f === "e") {
    if (c === "d") return "دو";
    if (c === "t") return "تو";
    if (c === "n") return "نو";
    if (c === "l") return "لو";
    if (c === "g") return "غو";
    if (c === "k") return "كو";
    if (c === "h") return "هو";
    if (c === "zh") return "جو";
    if (c === "ch") return "تشو";
    if (c === "sh") return "شو";
    if (c === "r") return "رو";
    if (c === "z") return "دزو";
    if (c === "c") return "تسو";
    if (c === "s") return "سو";
    if (c === "m") return "مو";
  }
  if (f === "ou") return `${iniAr}و`;
  if (f === "ei") return `${iniAr}يه`;
  if (f === "en") return `${iniAr}ن`;
  if (f === "eng") return `${iniAr}نغ`;
  if (f === "ong" && c === "h") return "هونغ";

  const finAr = PINYIN_FINAL_AR[f] ?? f;
  return `${iniAr}${finAr}`.replace(/هـ/g, "ه");
}

export function pinyinToArabic(pinyinRaw: string): string {
  const cleaned = (pinyinRaw || "")
    .trim()
    .replace(/[āáǎà]/g, "a")
    .replace(/[ēéěè]/g, "e")
    .replace(/[īíǐì]/g, "i")
    .replace(/[ōóǒò]/g, "o")
    .replace(/[ūúǔù]/g, "u")
    .replace(/[ǖǘǚǜüv]/gi, "ü")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (!cleaned) return "";

  const syllableRe =
    /(zh|ch|sh|[bpmfdtnlgkhjqxzcsrwy])?(iang|iong|uang|üan|ang|eng|ing|ong|iao|ian|uan|uai|ia|ie|iu|ua|uo|ui|ue|üe|ün|ai|ei|ao|ou|an|en|in|un|er|[aoeiuvü])/gi;

  const out = cleaned
    .toLowerCase()
    .replace(syllableRe, (full, ini = "", fin = "") => {
      if (!ini && !fin) return full;
      return pinyinSyllableToArabic(ini, fin);
    })
    .replace(/r(?=[،.!?؟\s]|$)/g, "ر")
    .replace(/[’']/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return out;
}

export function koreanRomajiToArabic(romanRaw: string): string {
  const s = (romanRaw || "").trim();
  if (!s) return "";
  const wordRules: Array<[RegExp, string]> = [
    [/\bannyeonghaseyo\b/gi, "أنيونغهاسيو"],
    [/\bgamsahamnida\b/gi, "كامساهمنيدا"],
    [/\bimnida\b/gi, "إيمنيدا"],
    [/\beopseumnida\b/gi, "أوبسومنيدا"],
    [/\bisseumnida\b/gi, "إيسّومنيدا"],
    [/\bisseoyo\b/gi, "إيسّويو"],
    [/\beopseoyo\b/gi, "أوبسويو"],
  ];

  let out = s.toLowerCase();
  for (const [rx, rep] of wordRules) {
    out = out.replace(rx, rep);
  }

  const rules: Array<[RegExp, string]> = [
    [/shi/gi, "شي"],
    [/sy/gi, "ش"],
    [/si(?=[aeou]|$)/gi, "سي"],
    [/si/gi, "شي"],
    [/yeo/gi, "يو"],
    [/yae/gi, "ييه"],
    [/wae/gi, "ويه"],
    [/weo/gi, "وو"],
    [/ae/gi, "إيه"],
    [/oe/gi, "ويه"],
    [/wa/gi, "وا"],
    [/wo/gi, "وو"],
    [/wi/gi, "وي"],
    [/ui/gi, "وي"],
    [/(?:^|(?<=[\s\-(]))eu/gi, "أو"],
    [/(?:^|(?<=[\s\-(]))eo/gi, "أو"],
    [/(?:^|(?<=[\s\-(]))ya/gi, "يا"],
    [/(?:^|(?<=[\s\-(]))yo/gi, "يو"],
    [/(?:^|(?<=[\s\-(]))yu/gi, "يو"],
    [/(?:^|(?<=[\s\-(]))ye/gi, "ييه"],
    [/(?:^|(?<=[\s\-(]))a/gi, "آ"],
    [/(?:^|(?<=[\s\-(]))e/gi, "إيه"],
    [/(?:^|(?<=[\s\-(]))i/gi, "إي"],
    [/(?:^|(?<=[\s\-(]))o/gi, "أو"],
    [/(?:^|(?<=[\s\-(]))u/gi, "أو"],
    [/eu/gi, "و"],
    [/eo/gi, "و"],
    [/ng/gi, "نغ"],
    [/ch/gi, "تش"],
    [/jj/gi, "جّ"],
    [/kk/gi, "كّ"],
    [/tt/gi, "تّ"],
    [/pp/gi, "پّ"],
    [/ss/gi, "سّ"],
    [/ll/gi, "لّ"],
    [/sh/gi, "ش"],
    [/j/gi, "ج"],
    [/p/gi, "پ"],
    [/b/gi, "ب"],
    [/m/gi, "م"],
    [/d/gi, "د"],
    [/t/gi, "ت"],
    [/n/gi, "ن"],
    [/l/gi, "ل"],
    [/r/gi, "ر"],
    [/g/gi, "غ"],
    [/k/gi, "ك"],
    [/h/gi, "ه"],
    [/s/gi, "س"],
    [/ya/gi, "يا"],
    [/yo/gi, "يو"],
    [/yu/gi, "يو"],
    [/ye/gi, "ييه"],
    [/y/gi, "ي"],
    [/w/gi, "و"],
    [/a/gi, "ا"],
    [/e/gi, "يه"],
    [/i/gi, "ي"],
    [/o/gi, "و"],
    [/u/gi, "و"],
  ];

  for (const [rx, rep] of rules) {
    out = out.replace(rx, rep);
  }
  return out
    .replace(/-+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const FR_COMMON_WORDS: Record<string, string> = {
  le: "لو",
  la: "لا",
  les: "ليه",
  un: "أن",
  une: "أون",
  des: "ديه",
  du: "دو",
  de: "دو",
  d: "د",
  et: "إيه",
  est: "إيه",
  es: "إيه",
  sont: "سون",
  suis: "سوي",
  sommes: "سوم",
  êtes: "إيت",
  être: "إيتغ",
  avoir: "آڤواغ",
  a: "آ",
  as: "آ",
  ai: "إيه",
  avons: "آڤون",
  avez: "آڤيه",
  ont: "أون",
  à: "آ",
  au: "أو",
  aux: "أو",
  en: "آن",
  dans: "دان",
  pour: "پوغ",
  par: "پاغ",
  sur: "سوغ",
  sous: "سو",
  avec: "آڤِك",
  sans: "سان",
  chez: "شيه",
  entre: "آنتغ",
  vers: "ڤيغ",
  ce: "سو",
  cet: "سيت",
  cette: "سيت",
  ces: "سيه",
  ceci: "سوسي",
  cela: "سولا",
  ça: "سا",
  je: "جو",
  tu: "تو",
  il: "إيل",
  elle: "إيل",
  on: "أون",
  nous: "نو",
  vous: "ڤو",
  ils: "إيل",
  elles: "إيل",
  mon: "مون",
  ma: "ما",
  mes: "ميه",
  ton: "تون",
  ta: "تا",
  tes: "تيه",
  son: "سون",
  sa: "سا",
  ses: "سيه",
  notre: "نوتغ",
  nos: "نو",
  votre: "ڤوتغ",
  vos: "ڤو",
  leur: "لوغ",
  leurs: "لوغ",
  qui: "كي",
  que: "كو",
  quoi: "كوا",
  quand: "كون",
  où: "أو",
  comment: "كومون",
  pourquoi: "پوغكوا",
  ne: "نو",
  pas: "پا",
  non: "نون",
  oui: "وي",
  ou: "أو",
  mais: "ميه",
  si: "سي",
  donc: "دونك",
  car: "كاغ",
  tout: "تو",
  tous: "تو",
  toute: "توت",
  toutes: "توت",
  plus: "پلو",
  très: "تغيه",
  bien: "بيان",
  mal: "مال",
  bon: "بون",
  bonne: "بون",
  beau: "بو",
  belle: "بيل",
  ici: "إيسي",
  là: "لا",
  maintenant: "مانتنان",
  faire: "فيغ",
  fait: "فيه",
  fais: "فيه",
  va: "ڤا",
  vais: "ڤيه",
  vas: "ڤا",
  vont: "ڤون",
  aller: "آليه",
  venir: "ڤونيغ",
  voir: "ڤواغ",
  dire: "ديغ",
  dit: "دي",
  deux: "دو",
  trois: "تغوا",
  quatre: "كاتغ",
  cinq: "سانك",
  six: "سيس",
  sept: "سيت",
  huit: "ويت",
  neuf: "نوف",
  dix: "ديس",
  "c'est": "سيه",
  "j'ai": "جيه",
  "n'est": "نيه",
  "aujourd'hui": "أوجوغدوي",
};

function frenchTokenToArabic(token: string): string {
  if (token.includes("-")) {
    return token
      .split("-")
      .map((part) => (part ? frenchTokenToArabic(part) : ""))
      .join("-");
  }
  const m = token.match(/^([^A-Za-zÀ-ÖØ-öø-ÿœæ']*)([A-Za-zÀ-ÖØ-öø-ÿœæ']+)([^A-Za-zÀ-ÖØ-öø-ÿœæ']*)$/);
  if (!m) return token;
  const [, pre, core, post] = m;
  const lower = core.toLowerCase();
  if (FR_COMMON_WORDS[lower]) return `${pre}${FR_COMMON_WORDS[lower]}${post}`;

  const apoIdx = lower.indexOf("'");
  if (apoIdx > 0 && apoIdx <= 3) {
    const head = lower.slice(0, apoIdx);
    const tail = lower.slice(apoIdx + 1);
    const headMap: Record<string, string> = {
      l: "ل",
      d: "د",
      n: "ن",
      s: "س",
      j: "ج",
      m: "م",
      t: "ت",
      c: "س",
      qu: "ك",
    };
    const headAr = headMap[head];
    if (headAr && tail) {
      return `${pre}${headAr}${frenchTokenToArabic(tail)}${post}`;
    }
  }

  let w = lower
    .replace(/œu/g, "eu")
    .replace(/æ/g, "ae")
    .replace(/[éèêë]/g, "E")
    .replace(/[àâ]/g, "A")
    .replace(/[îï]/g, "I")
    .replace(/[ô]/g, "O")
    .replace(/[ùûü]/g, "U")
    .replace(/ç/g, "s");

  w = w.replace(/ier$/i, "ييه");
  if (!/^(?:mer|fer|ver|cher|hier)$/.test(w)) {
    w = w.replace(/(?:er|ez)$/i, "يه");
  }
  w = w.replace(/ied$/i, "ييه");

  if (w.length > 4 && /[bcdfghjklmnpqrstvwxz]ent$/i.test(w)) {
    w = w.replace(/ent$/i, "");
  }

  if (w.length > 2) {
    w = w.replace(/(?<=[a-zAEIOU])(?:[dtpsxz]+|g)$/i, "");
  }

  w = w.replace(/ss/g, "S").replace(/([bdfgkmnprt])\1/g, "$1");

  w = w
    .replace(/eaux?/gi, "أو")
    .replace(/aux?/gi, "أو")
    .replace(/tion/gi, "سيون")
    .replace(/sion/gi, "زيون")
    .replace(/ien/gi, "يان")
    .replace(/ain|ein|in(?=[bcdfghjklmnpqrstvwxzS]|$)|im(?=[bcdfghjklmnpqrstvwxzS]|$)/gi, "ان")
    .replace(/an(?=[bcdfghjklmnpqrstvwxzS]|$)|am(?=[bcdfghjklmnpqrstvwxzS]|$)|en(?=[bcdfghjklmnpqrstvwxzS]|$)|em(?=[bcdfghjklmnpqrstvwxzS]|$)/gi, "ان")
    .replace(/on(?=[bcdfghjklmnpqrstvwxzS]|$)|om(?=[bcdfghjklmnpqrstvwxzS]|$)/gi, "ون")
    .replace(/un(?=[bcdfghjklmnpqrstvwxzS]|$)/gi, "ان")
    .replace(/qu/gi, "ك")
    .replace(/gu(?=[eiEI])/gi, "غ")
    .replace(/ch/gi, "ش")
    .replace(/ph/gi, "ف")
    .replace(/gn/gi, "ني")
    .replace(/aill/gi, "ايّ")
    .replace(/eill/gi, "يّ")
    .replace(/ouill/gi, "ويّ")
    .replace(/(?<!^(?:v|m|tranqu))ill(?=[eiaou]|$)/gi, "ي")
    .replace(/ll/gi, "ل")
    .replace(/ou/gi, "أو")
    .replace(/oi/gi, "وا")
    .replace(/ai|ei/gi, "يه")
    .replace(/eu/gi, "أو")
    .replace(/c(?=[eiyEI])/gi, "س")
    .replace(/g(?=[eiyEI])/gi, "ج")
    .replace(/(?<=[aeiouAEIOU])s(?=[aeiouAEIOU])/g, "ز")
    .replace(/S/g, "س")
    .replace(/c/gi, "ك")
    .replace(/g/gi, "غ")
    .replace(/j/gi, "ج")
    .replace(/h/gi, "")
    .replace(/p/gi, "پ")
    .replace(/v/gi, "ڤ")
    .replace(/b/gi, "ب")
    .replace(/d/gi, "د")
    .replace(/f/gi, "ف")
    .replace(/k/gi, "ك")
    .replace(/l/gi, "ل")
    .replace(/m/gi, "م")
    .replace(/n/gi, "ن")
    .replace(/r/gi, "غ")
    .replace(/s/gi, "س")
    .replace(/t/gi, "ت")
    .replace(/w/gi, "و")
    .replace(/x/gi, "كس")
    .replace(/y/gi, "ي")
    .replace(/z/gi, "ز")
    .replace(/^A|^a/, "آ")
    .replace(/A|a/g, "ا")
    .replace(/^E|^e/, "إي")
    .replace(/E/g, "ي")
    .replace(/e$/g, "")
    .replace(/e/g, "و")
    .replace(/^I|^i/, "إي")
    .replace(/I|i/g, "ي")
    .replace(/^O|^o/, "أو")
    .replace(/O|o/g, "و")
    .replace(/^U|^u/, "أو")
    .replace(/U|u/g, "و")
    .replace(/أو+/g, "أو")
    .replace(/يه+/g, "يه");

  return `${pre}${w}${post}`;
}

export function frenchToArabic(frRaw: string): string {
  const words = (frRaw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  return words.map(frenchTokenToArabic).join(" ").replace(/\s+/g, " ").trim();
}

export function spanishToArabic(esRaw: string): string {
  const words = (esRaw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const COMMON_ES: Record<string, string> = {
    el: "إل",
    la: "لا",
    los: "لوس",
    las: "لاس",
    un: "أون",
    una: "أونا",
    de: "دي",
    del: "ديل",
    y: "إي",
    o: "أو",
    a: "آ",
    en: "إن",
    es: "إس",
    son: "سون",
    ser: "سير",
    estar: "إستار",
    está: "إستا",
    están: "إستان",
    eso: "إيسو",
    esto: "إيستو",
    ese: "إيسيه",
    este: "إيستيه",
    que: "كيه",
    qué: "كيه",
    para: "پارا",
    por: "پور",
    con: "كون",
    tú: "تو",
    tu: "تو",
    yo: "يو",
    él: "إل",
    ella: "إيا",
    no: "نو",
    sí: "سي",
  };
  return words
    .map((word) => {
      const m = word.match(/^([^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]*)([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)([^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]*)$/);
      if (!m) return word;
      const [, pre, core, post] = m;
      const lower = core.toLowerCase();
      if (COMMON_ES[lower]) return `${pre}${COMMON_ES[lower]}${post}`;

      const w = lower
        .replace(/á/g, "a")
        .replace(/é/g, "e")
        .replace(/í/g, "i")
        .replace(/ó/g, "o")
        .replace(/ú|ü/g, "u")
        .replace(/qu(?=[ei])/g, "k")
        .replace(/gu(?=[ei])/g, "غ")
        .replace(/ch/g, "تش")
        .replace(/ll/g, "ي")
        .replace(/ñ/g, "ني")
        .replace(/rr/g, "رّ")
        .replace(/c(?=[ei])/g, "ث")
        .replace(/g(?=[ei])/g, "خ")
        .replace(/j/g, "خ")
        .replace(/z/g, "ث")
        .replace(/h/g, "")
        .replace(/v/g, "ب")
        .replace(/b/g, "ب")
        .replace(/c/g, "ك")
        .replace(/d/g, "د")
        .replace(/f/g, "ف")
        .replace(/g/g, "غ")
        .replace(/k/g, "ك")
        .replace(/l/g, "ل")
        .replace(/m/g, "م")
        .replace(/n/g, "ن")
        .replace(/p/g, "پ")
        .replace(/r/g, "ر")
        .replace(/s/g, "س")
        .replace(/t/g, "ت")
        .replace(/w/g, "و")
        .replace(/x/g, "كس")
        .replace(/y/g, "ي")
        .replace(/^a/, "آ")
        .replace(/a/g, "ا")
        .replace(/^e/, "إي")
        .replace(/e$/g, "يه")
        .replace(/e/g, "ي")
        .replace(/^i/, "إي")
        .replace(/i/g, "ي")
        .replace(/^o/, "أو")
        .replace(/o/g, "و")
        .replace(/^u/, "أو")
        .replace(/u/g, "و");
      return `${pre}${w}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function russianToArabic(ruRaw: string): string {
  const words = (ruRaw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const COMMON_RU: Record<string, string> = {
    и: "إي",
    в: "ڤ",
    во: "ڤو",
    на: "نا",
    с: "س",
    со: "سو",
    к: "ك",
    ко: "كو",
    у: "أو",
    о: "آ",
    от: "أوت",
    из: "إيز",
    по: "پو",
    для: "دليا",
    не: "ني",
    нет: "نيت",
    да: "دا",
    но: "نو",
    или: "إيلي",
    это: "إيتا",
    тот: "توت",
    та: "تا",
    то: "تو",
    те: "تيه",
    что: "شتو",
    чтобы: "شتوبي",
    как: "كاك",
    кто: "كتو",
    где: "غديه",
    есть: "ييست",
    быть: "بيت",
    бы: "بي",
    он: "أون",
    она: "آنا",
    оно: "آنو",
    они: "آني",
    ты: "تي",
    вы: "ڤي",
    мы: "مي",
    я: "يا",
    его: "يڤو",
    её: "ييو",
    их: "إيخ",
    мой: "موي",
    моя: "مايا",
    моё: "مايو",
    твой: "تڤوي",
    наш: "ناش",
    ваш: "ڤاش",
    вода: "ڤادا",
    хорошо: "خاراشو",
    спасибо: "سپاسيبا",
    пожалуйста: "پاژالوستا",
    привет: "پريڤيت",
    здравствуйте: "زدراستڤويتيه",
    являются: "ياڤليايوتسيا",
  };
  const map: Record<string, string> = {
    а: "ا", б: "ب", в: "ڤ", г: "غ", д: "د", е: "ي", ё: "يو",
    ж: "ژ", з: "ز", и: "ي", й: "ي", к: "ك", л: "ل", м: "م",
    н: "ن", о: "و", п: "پ", р: "ر", с: "س", т: "ت", у: "و",
    ф: "ف", х: "خ", ц: "تس", ч: "تش", ш: "ش", щ: "شتش",
    ъ: "", ы: "ي", ь: "", э: "يه", ю: "يو", я: "يا",
  };
  return words
    .map((word) => {
      const m = word.match(/^([^А-Яа-яЁё]*)([А-Яа-яЁё]+)([^А-Яа-яЁё]*)$/);
      if (!m) return word;
      const [, pre, core, post] = m;
      const lower = core.toLowerCase();
      if (COMMON_RU[lower]) return `${pre}${COMMON_RU[lower]}${post}`;

      const normalized = lower
        .replace(/ого$/g, "ово")
        .replace(/его$/g, "ево")
        .replace(/ться$/g, "ца")
        .replace(/тся$/g, "ца");

      let out = "";
      for (let i = 0; i < normalized.length; i++) {
        const ch = normalized[i];
        if (i === 0) {
          if (ch === "а") { out += "آ"; continue; }
          if (ch === "и" || ch === "ы") { out += "إي"; continue; }
          if (ch === "о" || ch === "у") { out += "أو"; continue; }
          if (ch === "э") { out += "إيه"; continue; }
          if (ch === "е") { out += "يي"; continue; }
        }
        if (ch === "е" && i === normalized.length - 1) {
          out += "يه";
          continue;
        }
        out += map[ch] ?? ch;
      }
      return `${pre}${out}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function germanToArabic(deRaw: string): string {
  const words = (deRaw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const COMMON_DE: Record<string, string> = {
    der: "دير",
    die: "دي",
    das: "داس",
    den: "دين",
    dem: "ديم",
    des: "ديس",
    ein: "آين",
    eine: "آينيه",
    einen: "آينِن",
    und: "أوند",
    oder: "أودَر",
    ist: "إيست",
    sind: "زيند",
    sein: "زاين",
    bin: "بين",
    bist: "بيست",
    war: "ڤار",
    waren: "ڤارِن",
    ich: "إيخ",
    du: "دو",
    er: "إير",
    sie: "زي",
    es: "إيس",
    wir: "ڤير",
    ihr: "إير",
    mit: "ميت",
    von: "فون",
    zu: "تسو",
    in: "إين",
    an: "آن",
    auf: "آوف",
    für: "فيور",
    bei: "باي",
    aus: "آوس",
    nach: "ناخ",
    nicht: "نيخت",
    ja: "يا",
    nein: "ناين",
    dies: "ديس",
    dieses: "ديزِس",
    dieser: "ديزَر",
    diese: "ديزيه",
    sehr: "زير",
    gut: "غوت",
  };
  return words
    .map((word) => {
      const m = word.match(/^([^A-Za-zÄÖÜäöüß]*)([A-Za-zÄÖÜäöüß]+)([^A-Za-zÄÖÜäöüß]*)$/);
      if (!m) return word;
      const [, pre, core, post] = m;
      const lower = core.toLowerCase();
      if (COMMON_DE[lower]) return `${pre}${COMMON_DE[lower]}${post}`;

      const w = lower
        .replace(/ß/g, "S")
        .replace(/ss/g, "S")
        .replace(/äu|eu/g, "أوي")
        .replace(/tsch/g, "تش")
        .replace(/sch/g, "ش")
        .replace(/ch/g, "خ")
        .replace(/ei|ai/g, "آي")
        .replace(/au/g, "آو")
        .replace(/^ie/, "إي")
        .replace(/ie/g, "ي")
        .replace(/^sp/, "شپ")
        .replace(/^st/, "شت")
        .replace(/er$/g, "أر")
        .replace(/ig$/g, "يخ")
        .replace(/qu/g, "كڤ")
        .replace(/ph/g, "ف")
        .replace(/tz/g, "تس")
        .replace(/^s(?=[aeiouäöü])/g, "ز")
        .replace(/(?<=[aeiouäöü])s(?=[aeiouäöü])/g, "ز")
        .replace(/S/g, "س")
        .replace(/^ä/, "إيه")
        .replace(/ä/g, "يه")
        .replace(/ö/g, "أو")
        .replace(/ü/g, "يو")
        .replace(/j/g, "ي")
        .replace(/v/g, "ف")
        .replace(/w/g, "ڤ")
        .replace(/z/g, "تس")
        .replace(/c(?=[eiäö])/g, "تس")
        .replace(/c/g, "ك")
        .replace(/b/g, "ب")
        .replace(/d/g, "د")
        .replace(/f/g, "ف")
        .replace(/g/g, "غ")
        .replace(/h/g, "هـ")
        .replace(/k/g, "ك")
        .replace(/l/g, "ل")
        .replace(/m/g, "م")
        .replace(/n/g, "ن")
        .replace(/p/g, "پ")
        .replace(/r/g, "ر")
        .replace(/s/g, "س")
        .replace(/t/g, "ت")
        .replace(/x/g, "كس")
        .replace(/y/g, "ي")
        .replace(/^a/, "آ")
        .replace(/a/g, "ا")
        .replace(/^e/, "إي")
        .replace(/e$/g, "يه")
        .replace(/e/g, "ي")
        .replace(/^i/, "إي")
        .replace(/i/g, "ي")
        .replace(/^o/, "أو")
        .replace(/o/g, "و")
        .replace(/^u/, "أو")
        .replace(/u/g, "و");
      return `${pre}${w}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function turkishToArabic(trRaw: string): string {
  const words = (trRaw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const COMMON_TR: Record<string, string> = {
    ve: "ڤيه",
    veya: "ڤيا",
    ile: "إيليه",
    için: "إيتشين",
    içinde: "إيتشينديه",
    değil: "دييل",
    bu: "بو",
    şu: "شو",
    o: "أو",
    ben: "بين",
    sen: "سين",
    biz: "بيز",
    siz: "سيز",
    onlar: "أونلار",
    bir: "بير",
    var: "ڤار",
    yok: "يوك",
    evet: "إيڤيت",
    hayır: "هاير",
  };
  const map: Record<string, string> = {
    a: "ا", b: "ب", c: "ج", ç: "تش", d: "د", e: "ي", f: "ف",
    g: "غ", h: "ه", ı: "ي", i: "ي", j: "ژ",
    k: "ك", l: "ل", m: "م", n: "ن", o: "و", ö: "أو", p: "پ",
    r: "ر", s: "س", ş: "ش", t: "ت", u: "و", ü: "يو", v: "ڤ",
    y: "ي", z: "ز",
  };
  return words
    .map((word) => {
      const m = word.match(/^([^A-Za-zÇĞİÖŞÜçğıöşü]*)([A-Za-zÇĞİÖŞÜçğıöşü]+)([^A-Za-zÇĞİÖŞÜçğıöşü]*)$/);
      if (!m) return word;
      const [, pre, core, post] = m;
      const lower = core.toLocaleLowerCase("tr-TR");
      if (COMMON_TR[lower]) return `${pre}${COMMON_TR[lower]}${post}`;

      const cleaned = lower
        .replace(/([eéi])ğ([eéi])/g, "$1y$2")
        .replace(/([aıou])ğ/g, "$1");

      let out = "";
      for (let i = 0; i < cleaned.length; i++) {
        const ch = cleaned[i];
        if (i === 0) {
          if (ch === "a") { out += "آ"; continue; }
          if (ch === "e") { out += "إي"; continue; }
          if (ch === "ı" || ch === "i") { out += "إي"; continue; }
          if (ch === "o" || ch === "u") { out += "أو"; continue; }
        }
        if (ch === "e" && i === cleaned.length - 1) {
          out += "يه";
          continue;
        }
        out += map[ch] ?? ch;
      }
      return `${pre}${out}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function italianToArabic(itRaw: string): string {
  const words = (itRaw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const COMMON_IT: Record<string, string> = {
    il: "إيل",
    lo: "لو",
    la: "لا",
    i: "إي",
    gli: "لي",
    le: "ليه",
    un: "أون",
    una: "أونا",
    uno: "أونو",
    di: "دي",
    del: "ديل",
    da: "دا",
    a: "آ",
    in: "إن",
    con: "كون",
    su: "سو",
    per: "پير",
    tra: "ترا",
    fra: "فرا",
    e: "إيه",
    è: "إيه",
    sono: "سونو",
    essere: "إيسّيريه",
    non: "نون",
    no: "نو",
    sì: "سي",
    o: "أو",
    che: "كيه",
    chi: "كي",
    questo: "كويستو",
    questa: "كويستا",
    quello: "كويلّو",
    quella: "كويلّا",
    questi: "كويستي",
    quelli: "كويلّي",
    esso: "إيسّو",
    io: "إيو",
    tu: "تو",
    lui: "لوي",
    lei: "ليه",
    noi: "نوي",
    voi: "ڤوي",
    loro: "لورو",
    dentro: "دينترو",
  };
  return words
    .map((word) => {
      const m = word.match(/^([^A-Za-zÀ-ÖØ-öø-ÿ']*)([A-Za-zÀ-ÖØ-öø-ÿ']+)([^A-Za-zÀ-ÖØ-öø-ÿ']*)$/);
      if (!m) return word;
      const [, pre, core, post] = m;
      const lower = core.toLowerCase();
      if (COMMON_IT[lower]) return `${pre}${COMMON_IT[lower]}${post}`;

      const w = lower
        .replace(/à/g, "a")
        .replace(/[èé]/g, "e")
        .replace(/[ìí]/g, "i")
        .replace(/[òó]/g, "o")
        .replace(/[ùú]/g, "u")
        .replace(/gli/g, "لي")
        .replace(/gn/g, "ني")
        .replace(/sc(?=[ei])/g, "ش")
        .replace(/ch/g, "ك")
        .replace(/gh/g, "غ")
        .replace(/cc(?=[ei])/g, "تشّ")
        .replace(/gg(?=[ei])/g, "جّ")
        .replace(/c(?=[ei])/g, "تش")
        .replace(/g(?=[ei])/g, "ج")
        .replace(/qu/g, "كو")
        .replace(/zz/g, "تسّ")
        .replace(/z/g, "تس")
        .replace(/ss/g, "سّ")
        .replace(/ll/g, "لّ")
        .replace(/tt/g, "تّ")
        .replace(/pp/g, "پّ")
        .replace(/rr/g, "رّ")
        .replace(/nn/g, "نّ")
        .replace(/mm/g, "مّ")
        .replace(/bb/g, "بّ")
        .replace(/dd/g, "دّ")
        .replace(/ff/g, "فّ")
        .replace(/h/g, "")
        .replace(/b/g, "ب")
        .replace(/c/g, "ك")
        .replace(/d/g, "د")
        .replace(/f/g, "ف")
        .replace(/g/g, "غ")
        .replace(/l/g, "ل")
        .replace(/m/g, "م")
        .replace(/n/g, "ن")
        .replace(/p/gi, "پ")
        .replace(/r/g, "ر")
        .replace(/s/g, "س")
        .replace(/t/g, "ت")
        .replace(/v/g, "ڤ")
        .replace(/^a/, "آ")
        .replace(/a/g, "ا")
        .replace(/^e/, "إي")
        .replace(/e$/g, "يه")
        .replace(/e/g, "ي")
        .replace(/^i/, "إي")
        .replace(/i/g, "ي")
        .replace(/^o/, "أو")
        .replace(/o/g, "و")
        .replace(/^u/, "أو")
        .replace(/u/g, "و");
      return `${pre}${w}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

const KO_MEDIALS = [
  "a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i",
];
const KO_INITIALS = [
  "g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h",
];
const KO_FINAL_CODA = [
  "", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t",
];
const KO_FINAL_LIAISON_INI = [
  -1, 0, 1, 9, 2, 12, -1, 3, 5, 0, 6, 7, 9, 16, 17, -1, 6, 7, 9, 9, 10, -1, 12, 14, 15, 16, 17, -1,
];
const KO_DOUBLE_RESIDUAL = [
  "", "", "", "k", "", "n", "n", "", "", "l", "l", "l", "l", "l", "l", "l", "", "", "p", "", "", "", "", "", "", "", "", "",
];

function hangulWordToRomaji(word: string): string {
  type Syl = { ini: number; med: number; fin: number };
  const units: Array<Syl | string> = [];
  for (const ch of word) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const idx = code - 0xac00;
      units.push({
        ini: Math.floor(idx / 588),
        med: Math.floor((idx % 588) / 28),
        fin: idx % 28,
      });
    } else {
      units.push(ch);
    }
  }

  let out = "";
  for (let i = 0; i < units.length; i++) {
    const cur = units[i];
    if (typeof cur === "string") {
      out += cur;
      continue;
    }

    let iniStr = KO_INITIALS[cur.ini] ?? "";
    const medStr = KO_MEDIALS[cur.med] ?? "";
    let finStr = KO_FINAL_CODA[cur.fin] ?? "";

    const prev = i > 0 ? units[i - 1] : null;
    if (cur.ini === 5 && prev && typeof prev !== "string" && prev.fin === 8) {
      iniStr = "l";
    } else if (cur.ini === 5 && prev && typeof prev !== "string" && prev.fin === 4) {
      out = out.slice(0, -1) + "l";
      iniStr = "l";
    }

    const next = i + 1 < units.length ? units[i + 1] : null;
    if (next && typeof next !== "string" && cur.fin > 0) {
      const nextIni = next.ini;
      if (nextIni === 11) {
        if (cur.fin === 6 || cur.fin === 15 || cur.fin === 27) {
          finStr = KO_DOUBLE_RESIDUAL[cur.fin] ?? "";
        } else if (cur.fin !== 21) {
          const liaised = KO_FINAL_LIAISON_INI[cur.fin];
          if (liaised >= 0) {
            finStr = KO_DOUBLE_RESIDUAL[cur.fin] ?? "";
            next.ini = liaised;
          }
        }
      } else if (nextIni === 2 || nextIni === 6) {
        if (finStr === "p") finStr = "m";
        else if (finStr === "k") finStr = "ng";
        else if (finStr === "t") finStr = "n";
        else if (finStr === "l" && nextIni === 2) {
          next.ini = 5;
        }
      } else if (cur.fin === 4 && nextIni === 5) {
        finStr = "l";
      } else if ((cur.fin === 19 || cur.fin === 20 || cur.fin === 7) && (nextIni === 9 || nextIni === 10)) {
        finStr = "s";
      } else if ((cur.fin === 27 || cur.fin === 6 || cur.fin === 15) && [0, 3, 7, 12].includes(nextIni)) {
        const aspMap: Record<number, number> = { 0: 15, 3: 16, 7: 17, 12: 14 };
        finStr = KO_DOUBLE_RESIDUAL[cur.fin] ?? "";
        next.ini = aspMap[nextIni] ?? nextIni;
      } else if (nextIni === 18) {
        if (finStr === "k") { finStr = ""; next.ini = 15; }
        else if (finStr === "p") { finStr = ""; next.ini = 17; }
      }
    }

    out += iniStr + medStr + finStr;
  }
  return out;
}

export function hangulToRomaji(koRaw: string): string {
  const s = (koRaw || "").trim();
  if (!s) return "";
  return s
    .split(/\s+/)
    .map(hangulWordToRomaji)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function persianToPron(faRaw: string): string {
  const s = (faRaw || "").trim();
  if (!s) return "";
  const map: Record<string, string> = {
    ا: "a", آ: "aa", ب: "b", پ: "p", ت: "t", ث: "s", ج: "j", چ: "ch",
    ح: "h", خ: "kh", د: "d", ذ: "z", ر: "r", ز: "z", ژ: "zh", س: "s",
    ش: "sh", ص: "s", ض: "z", ط: "t", ظ: "z", ع: "'", غ: "gh", ف: "f",
    ق: "gh", ک: "k", ك: "k", گ: "g", ل: "l", م: "m", ن: "n", و: "o",
    ه: "h", ی: "i", ي: "i", ئ: "y", ة: "e",
  };
  let latin = "";
  for (const ch of s) {
    latin += map[ch] ?? ch;
  }
  const cleanLatin = latin.replace(/\s+/g, " ").trim();
  return cleanLatin && cleanLatin !== s ? cleanLatin : s;
}

let kuroshiroReady: Promise<{ convert: (t: string, opts?: Record<string, string>) => Promise<string> }> | null = null;

async function getKuroshiro() {
  if (!kuroshiroReady) {
    kuroshiroReady = (async () => {
      // Handle CJS/ESM default interop cleanly
      const KClass =
        (Kuroshiro as unknown as { default?: new () => { init: (a: unknown) => Promise<void>; convert: (t: string, opts?: Record<string, string>) => Promise<string> } })
          .default ??
        (Kuroshiro as unknown as new () => { init: (a: unknown) => Promise<void>; convert: (t: string, opts?: Record<string, string>) => Promise<string> });
      const AClass =
        (KuromojiAnalyzer as unknown as { default?: new () => unknown }).default ??
        (KuromojiAnalyzer as unknown as new () => unknown);
      const instance = new KClass();
      await instance.init(new AClass());
      return instance;
    })();
  }
  return kuroshiroReady;
}

export async function japaneseToRomajiAsync(jaText: string): Promise<string> {
  const clean = (jaText || "").trim();
  if (!clean) return "";
  try {
    const ks = await getKuroshiro();
    const romaji = await ks.convert(clean, { to: "romaji", mode: "spaced", romajiSystem: "hepburn" });
    if (romaji && !/[\u3040-\u30ff\u4e00-\u9faf]/.test(romaji)) {
      return romaji.replace(/\s+/g, " ").trim();
    }
  } catch {
    // fallback to wanakana below
  }
  try {
    return wanakana.toRomaji(clean).replace(/\s+/g, " ").trim();
  } catch {
    return clean;
  }
}

export function formatPhonetic(
  lang: SupportedForeignLang,
  translatedText: string,
  romanized: string,
): string {
  const rawRm = (romanized || "").replace(/\s+/g, " ").trim();
  const cleanRm = rawRm && !/[\u0600-\u06FF]/.test(rawRm) ? rawRm : extractPureLatinTail(rawRm);

  if (lang === "ja") {
    if (!/[\u3040-\u30ff\u4e00-\u9faf]/.test(translatedText)) return translatedText;
    const rm =
      cleanRm && !/[\u3040-\u30ff\u4e00-\u9faf]/.test(cleanRm)
        ? cleanRm
        : wanakana.toRomaji(translatedText);
    if (!rm || /[\u4e00-\u9faf]/.test(rm)) return cleanRm || translatedText;
    return rm;
  }
  if (lang === "zh") {
    if (!/[\u4e00-\u9faf]/.test(translatedText)) return translatedText;
    try {
      const py = pinyin(translatedText, { toneType: "symbol" }).replace(/\s+/g, " ").trim();
      if (py && !/[\u0600-\u06FF\u4e00-\u9faf]/.test(py)) return py;
    } catch {
      // fall through
    }
    return cleanRm || translatedText;
  }
  if (lang === "ko") {
    if (!/[\uac00-\ud7a3]/.test(translatedText)) return translatedText;
    const rm = hangulToRomaji(translatedText) || cleanRm;
    if (!rm || rm === translatedText) return translatedText;
    return rm;
  }
  if (lang === "ru") {
    if (!/[\u0400-\u04FF]/.test(translatedText)) return translatedText;
    return russianToArabic(translatedText);
  }
  if (lang === "fr" || lang === "es" || lang === "de" || lang === "tr" || lang === "it") {
    if (cleanRm && /[\u0600-\u06FF]/.test(cleanRm)) return cleanRm;
    return europeanTargetToArabicPhonetic(lang, translatedText) || translatedText;
  }
  if (EXTRA_FOREIGN_LANG_SET.has(lang)) {
    if (lang === "yue") {
      return formatExtraPhonetic("yue", translatedText, cleanRm);
    }
    const pureAr = toArabicStoryPronLineExtra(lang as ExtraForeignLang, translatedText);
    if (pureAr && /[\u0600-\u06FF]/.test(pureAr)) return pureAr;
    return formatExtraPhonetic(lang as ExtraForeignLang, translatedText, cleanRm);
  }

  // Persian uses Arabic-derived script already; Latin transliteration clarifies exact spoken consonants/vowels
  if (!/[\u0600-\u06FF]/.test(translatedText)) return translatedText;
  return cleanRm || persianToPron(translatedText) || translatedText;
}

interface TranslatedPair {
  text: string;
  pron: string;
}

const phraseCacheMap = new Map<SupportedForeignLang, Map<string, TranslatedPair>>();
const dirtyPhraseCache = new Set<SupportedForeignLang>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function getPhraseMap(lang: SupportedForeignLang): Map<string, TranslatedPair> {
  const existing = phraseCacheMap.get(lang);
  if (existing) return existing;
  const map = new Map<string, TranslatedPair>();
  const disk = readJsonFile<Record<string, TranslatedPair>>(cachePath(lang, "translations.json"));
  if (disk && typeof disk === "object") {
    for (const [k, v] of Object.entries(disk)) {
      if (v && typeof v.text === "string") {
        map.set(k, { text: v.text, pron: typeof v.pron === "string" ? v.pron : "" });
      }
    }
  }
  phraseCacheMap.set(lang, map);
  return map;
}

export function flushPhraseCache(lang?: SupportedForeignLang) {
  const langs: SupportedForeignLang[] = lang ? [lang] : (Array.from(dirtyPhraseCache) as SupportedForeignLang[]);
  for (const l of langs) {
    if (!dirtyPhraseCache.has(l)) continue;
    dirtyPhraseCache.delete(l);
    const map = phraseCacheMap.get(l);
    if (!map) continue;
    writeJsonFile(cachePath(l, "translations.json"), Object.fromEntries(map.entries()));
  }
}

function scheduleFlushPhraseCache(lang: SupportedForeignLang) {
  dirtyPhraseCache.add(lang);
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushPhraseCache();
  }, 1200);
}

const BATCH_SEP = "\n~_~\n";
const SPLIT_SEP_RE = /\s*[~～]\s*_\s*[~～][-\s]*/g;
const MAX_BATCH_CHARS = 1600;
let gtxBlockedUntil = 0;

let fallbackGenAiClient: GoogleGenAI | null = null;
let fallbackGenAiKey = "";

function getFallbackGenAi(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") return null;
  if (!fallbackGenAiClient || fallbackGenAiKey !== apiKey) {
    fallbackGenAiKey = apiKey;
    fallbackGenAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return fallbackGenAiClient;
}

const LANG_FULL_NAME: Record<SupportedForeignLang, string> = {
  fa: "Persian (Farsi)",
  ja: "Japanese",
  zh: "Simplified Chinese (Mandarin)",
  ko: "Korean",
  fr: "French",
  es: "Spanish",
  ru: "Russian",
  de: "German",
  tr: "Turkish",
  it: "Italian",
  ...EXTRA_LANG_FULL_NAME,
};

async function callGeminiTranslateBatch(
  texts: string[],
  lang: SupportedForeignLang,
): Promise<Array<TranslatedPair & { failed?: boolean }>> {
  const ai = getFallbackGenAi();
  if (!ai) {
    return texts.map((t) => ({ text: t, pron: "", failed: true }));
  }

  // Keep Gemini batches modest (~20 items) so JSON matches 1:1 reliably
  if (texts.length > 20) {
    const out: Array<TranslatedPair & { failed?: boolean }> = [];
    for (let i = 0; i < texts.length; i += 20) {
      out.push(...(await callGeminiTranslateBatch(texts.slice(i, i + 20), lang)));
    }
    return out;
  }

  const targetName = LANG_FULL_NAME[lang];
  const needsRoman =
    lang === "ja" ||
    lang === "zh" ||
    lang === "ko" ||
    lang === "ru" ||
    EXTRA_NON_LATIN_SCRIPT_LANGS.has(lang);
  try {
    const res = await Promise.race([
      ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: [
          {
            role: "user",
            parts: [
              {
                text:
                  `Translate each English string in the JSON array below accurately into natural ${targetName}. ` +
                  `Preserve any "........" blanks as "........". ` +
                  `Return a JSON array with the EXACT same length and order (${texts.length} items).` +
                  (needsRoman
                    ? ` Include accurate ${lang === "zh" ? "Pinyin" : "romanization"} in "r".`
                    : ` Leave "r" as "".`) +
                  `\n\nInput JSON:\n${JSON.stringify(texts)}`,
              },
            ],
          },
        ],
        config: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                t: { type: Type.STRING },
                r: { type: Type.STRING },
              },
              required: ["t", "r"],
            },
          },
        },
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Gemini translate timeout")), 12_000),
      ),
    ]);

    const parsed = JSON.parse(res.text || "[]") as Array<{ t?: string; r?: string }>;
    if (!Array.isArray(parsed) || parsed.length !== texts.length) {
      return texts.map((t) => ({ text: t, pron: "", failed: true }));
    }
    return texts.map((orig, i) => {
      const translatedText = (parsed[i]?.t || "").trim();
      const roman = (parsed[i]?.r || "").trim();
      if (!translatedText) return { text: orig, pron: "", failed: true };
      return {
        text: translatedText,
        pron: formatPhonetic(lang, translatedText, roman),
      };
    });
  } catch {
    return texts.map((t) => ({ text: t, pron: "", failed: true }));
  }
}

const PIDGIN_EXACT_MAP: Record<string, string> = {
  hello: "How far",
  hi: "How far",
  "good morning": "Good morning o",
  "good afternoon": "Good afternoon",
  "good evening": "Good evening",
  "good night": "Sleep well",
  goodbye: "Waka well",
  bye: "Later o",
  "thank you": "Tenkiu",
  thanks: "Tenkiu",
  "thank you very much": "Tenkiu well-well",
  "you're welcome": "No wahala",
  "you are welcome": "No wahala",
  please: "Abeg",
  sorry: "Sori",
  "excuse me": "Abeg excuse me",
  yes: "Yes",
  no: "No",
  okay: "Oya na",
  ok: "Oya",
  "how are you?": "How you dey?",
  "how are you": "How you dey?",
  "i am fine": "I dey kampe",
  "i'm fine": "I dey kampe",
  "good": "Fain",
  "very good": "Beta well-well",
  "bad": "Bad",
  "what is your name?": "Wetin be yua nem?",
  "my name is": "Mai nem na",
  "i don't understand": "I no grab am",
  "i understand": "I grab",
  "i don't know": "I no sabi",
  "i know": "I sabi",
  "can you help me?": "Yu fit help mi?",
  "help": "Help",
  "what": "Wetin",
  "who": "Hu",
  "where": "Wia",
  "when": "Wen",
  "why": "Wai",
  "how": "Hau",
  "water": "Wota",
  "food": "Chop",
  "eat": "Chop",
  "drink": "Drink",
  "house": "Haus",
  "home": "Haus",
  "friend": "Padi",
  "child": "Pikin",
  "children": "Pikin dem",
  "man": "Man",
  "woman": "Wuman",
  "people": "Pipul",
  "person": "Pesin",
  "problem": "Wahala",
  "money": "Moni",
  "work": "Wok",
  "walk": "Waka",
  "sleep": "Slip",
  "speak": "Tok",
  "talk": "Tok",
  "book": "Buk",
  "school": "Skul",
  "today": "Tude",
  "tomorrow": "Tumoro",
  "yesterday": "Yestade",
  "now": "Nau",
  "here": "Hia",
  "there": "Dia",
  "big": "Big",
  "small": "Smol",
  "hot": "Hot",
  "cold": "Kold",
  "love": "Lov",
  "happy": "Hapi",
  "sad": "Sad",
  "tired": "Taiad",
  "hungry": "Hongri",
  "one": "Wan",
  "two": "Tu",
  "three": "Tri",
  "four": "For",
  "five": "Faiv",
  "six": "Siks",
  "seven": "Seven",
  "eight": "Eit",
  "nine": "Nain",
  "ten": "Ten",
  "red": "Red",
  "blue": "Blu",
  "green": "Grin",
  "white": "Wait",
  "black": "Blak",
  "yellow": "Yelo",
  "morning": "Morning",
  "night": "Nait",
  "day": "De",
  "time": "Taim",
  "good luck": "Gud lok",
};

function translateEnglishToPidginText(src: string): string {
  const trimmed = src.trim();
  if (!trimmed) return trimmed;
  const lower = trimmed.toLowerCase();
  if (PIDGIN_EXACT_MAP[lower]) {
    return PIDGIN_EXACT_MAP[lower];
  }

  let out = trimmed
    .replace(/\bI'm\b/g, "I dey")
    .replace(/\bI am\b/g, "I dey")
    .replace(/\byou're\b/gi, "yu dey")
    .replace(/\byou are\b/gi, "yu dey")
    .replace(/\bhe's\b/gi, "i dey")
    .replace(/\bhe is\b/gi, "i dey")
    .replace(/\bshe's\b/gi, "i dey")
    .replace(/\bshe is\b/gi, "i dey")
    .replace(/\bwe're\b/gi, "wi dey")
    .replace(/\bwe are\b/gi, "wi dey")
    .replace(/\bthey're\b/gi, "dem dey")
    .replace(/\bthey are\b/gi, "dem dey")
    .replace(/\bit's\b/gi, "e dey")
    .replace(/\bit is\b/gi, "e dey")
    .replace(/\bthere is\b/gi, "e get")
    .replace(/\bthere are\b/gi, "e get")
    .replace(/\bwant to\b/gi, "wan")
    .replace(/\bgoing to\b/gi, "dey go")
    .replace(/\bhave to\b/gi, "mos")
    .replace(/\bcan't\b|\bcannot\b/gi, "no fit")
    .replace(/\bdon't\b|\bdo not\b/gi, "no")
    .replace(/\bdoesn't\b|\bdoes not\b/gi, "no")
    .replace(/\bdidn't\b|\bdid not\b/gi, "no bin")
    .replace(/\bwon't\b|\bwill not\b/gi, "no go")
    .replace(/\bwill\b/gi, "go")
    .replace(/\bcan\b/gi, "fit")
    .replace(/\bhave\b|\bhas\b/gi, "get")
    .replace(/\bhad\b/gi, "bin get")
    .replace(/\bplease\b/gi, "abeg")
    .replace(/\bthank you\b|\bthanks\b/gi, "tenkiu")
    .replace(/\bsorry\b/gi, "sori")
    .replace(/\bwhat\b/gi, "wetin")
    .replace(/\bwhere\b/gi, "wia")
    .replace(/\bwho\b/gi, "hu")
    .replace(/\bwhy\b/gi, "wai")
    .replace(/\bhow\b/gi, "hau")
    .replace(/\bwhen\b/gi, "wen")
    .replace(/\bvery\b/gi, "well-well")
    .replace(/\bmany\b|\bmuch\b/gi, "plenti")
    .replace(/\bknow\b/gi, "sabi")
    .replace(/\bunderstand\b/gi, "grab")
    .replace(/\beat\b|\bfood\b/gi, "chop")
    .replace(/\bspeak\b|\btalk\b/gi, "tok")
    .replace(/\bwalk\b/gi, "waka")
    .replace(/\bsleep\b/gi, "slip")
    .replace(/\bwork\b/gi, "wok")
    .replace(/\bwater\b/gi, "wota")
    .replace(/\bhouse\b|\bhome\b/gi, "haus")
    .replace(/\bfriend\b/gi, "padi")
    .replace(/\bchildren\b/gi, "pikin dem")
    .replace(/\bchild\b|\bkid\b/gi, "pikin")
    .replace(/\bpeople\b/gi, "pipul")
    .replace(/\bperson\b/gi, "pesin")
    .replace(/\bproblem\b|\btrouble\b/gi, "wahala")
    .replace(/\bmoney\b/gi, "moni")
    .replace(/\bgood\b/gi, "fain")
    .replace(/\bsmall\b|\blittle\b/gi, "smol")
    .replace(/\btoday\b/gi, "tude")
    .replace(/\btomorrow\b/gi, "tumoro")
    .replace(/\byesterday\b/gi, "yestade")
    .replace(/\bnow\b/gi, "nau")
    .replace(/\bhere\b/gi, "hia")
    .replace(/\bthere\b/gi, "dia")
    .replace(/\bmy\b/gi, "mai")
    .replace(/\byour\b/gi, "yua")
    .replace(/\bour\b/gi, "awa")
    .replace(/\btheir\b/gi, "dia")
    .replace(/\byou\b/gi, "yu")
    .replace(/\bwe\b/gi, "wi")
    .replace(/\bthey\b/gi, "dem")
    .replace(/\bthis\b/gi, "dis")
    .replace(/\bthat\b/gi, "dat")
    .replace(/\band\b/gi, "an")
    .replace(/\bwith\b/gi, "wit")
    .replace(/\bfor\b/gi, "for")
    .replace(/\bfrom\b/gi, "from")
    .replace(/\bnot\b/gi, "no");

  out = out.replace(/\s{2,}/g, " ").trim();
  return out || trimmed;
}

async function callClients5Batch(
  texts: string[],
  lang: SupportedForeignLang,
): Promise<Array<TranslatedPair & { failed?: boolean }>> {
  if (texts.length === 0) return [];
  if (lang === "pcm") {
    return texts.map((orig) => {
      const text = translateEnglishToPidginText(orig);
      return {
        text,
        pron: formatPhonetic("pcm", text, ""),
      };
    });
  }
  const totalLen = texts.reduce((acc, t) => acc + t.length + 6, 0);
  if (texts.length > 1 && totalLen > MAX_BATCH_CHARS) {
    const mid = Math.ceil(texts.length / 2);
    const left = await callClients5Batch(texts.slice(0, mid), lang);
    const right = await callClients5Batch(texts.slice(mid), lang);
    return [...left, ...right];
  }

  const prepared = texts.map((t) =>
    t
      .replace(/\r?\n/g, " ")
      .replace(/\.{4,}|_{3,}/g, " 99099 ")
      .trim(),
  );
  const q = prepared.join(BATCH_SEP);
  const tl = lang === "zh" ? "zh-CN" : lang;

  try {
    const res = await fetch(
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=${tl}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams({ q }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as unknown;
    let rawTranslated = "";
    if (Array.isArray(data)) {
      if (typeof data[0] === "string") {
        rawTranslated = data[0];
      } else if (Array.isArray(data[0]) && typeof data[0][0] === "string") {
        rawTranslated = data.map((row) => (Array.isArray(row) ? String(row[0] ?? "") : "")).join("");
      }
    }
    const splitText = rawTranslated
      .split(SPLIT_SEP_RE)
      .map((part) =>
        part
          .replace(/\s*(?:99099|۹۹۰۹۹|\[BLANK\]|\[空白\]|\[خالی\]|\[빈칸\]|\[VIDE\])\s*/gi, " ........ ")
          .replace(/\s{2,}/g, " ")
          .trim(),
      );

    if (splitText.length === texts.length) {
      return texts.map((orig, i) => {
        const text = splitText[i];
        if (!text) {
          return { text: orig, pron: "", failed: true };
        }
        return {
          text,
          pron: formatPhonetic(lang, text, ""),
        };
      });
    }

    if (texts.length > 1) {
      const mid = Math.ceil(texts.length / 2);
      const left = await callClients5Batch(texts.slice(0, mid), lang);
      const right = await callClients5Batch(texts.slice(mid), lang);
      return [...left, ...right];
    }

    const single = rawTranslated
      .replace(/\s*(?:99099|۹۹۰۹۹|\[BLANK\]|\[空白\]|\[خالی\]|\[빈칸\]|\[VIDE\])\s*/gi, " ........ ")
      .replace(/\s{2,}/g, " ")
      .trim();
    if (!single) return texts.map((t) => ({ text: t, pron: "", failed: true }));
    return [{ text: single, pron: formatPhonetic(lang, single, "") }];
  } catch {
    return texts.map((t) => ({ text: t, pron: "", failed: true }));
  }
}

async function callClients5MultiQ(
  texts: string[],
  lang: SupportedForeignLang,
): Promise<Array<TranslatedPair & { failed?: boolean }> | null> {
  if (texts.length === 0) return [];
  const tl = lang === "zh" ? "zh-CN" : lang;
  try {
    const params = new URLSearchParams();
    for (const t of texts) {
      params.append("q", t.replace(/\r?\n/g, " ").trim() || " ");
    }
    const res = await fetch(
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=${tl}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: params,
        signal: AbortSignal.timeout(7000),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data) || data.length !== texts.length) return null;
    return texts.map((orig, i) => {
      const item = data[i];
      const rawText = (
        typeof item === "string"
          ? item
          : Array.isArray(item) && typeof item[0] === "string"
            ? item[0]
            : ""
      ).trim();
      if (!rawText) return { text: orig, pron: "", failed: true };
      return { text: rawText, pron: formatPhonetic(lang, rawText, "") };
    });
  } catch {
    return null;
  }
}

async function callFallbackTranslateBatch(
  texts: string[],
  lang: SupportedForeignLang,
): Promise<Array<TranslatedPair & { failed?: boolean }>> {
  const fastMulti = await callClients5MultiQ(texts, lang);
  if (fastMulti && fastMulti.some((item) => !item.failed)) {
    return fastMulti;
  }
  const fast = await callClients5Batch(texts, lang);
  if (fast.some((item) => !item.failed)) {
    return fast;
  }
  if (getFallbackGenAi()) {
    return callGeminiTranslateBatch(texts, lang);
  }
  return fast;
}

async function callGtxBatch(
  texts: string[],
  lang: SupportedForeignLang,
): Promise<Array<TranslatedPair & { failed?: boolean }>> {
  if (texts.length === 0) return [];
  if (lang === "pcm") {
    return callFallbackTranslateBatch(texts, lang);
  }

  // Primary fast path: clients5 multi-q POST (exact 1:1 array, ~150-300ms, avoids gtx 429 & Gemini 12s stalls)
  const fastMulti = await callClients5MultiQ(texts, lang);
  if (fastMulti && fastMulti.some((item) => !item.failed)) {
    return fastMulti;
  }

  if (Date.now() < gtxBlockedUntil) {
    return callFallbackTranslateBatch(texts, lang);
  }

  // Split proactively if payload is too large for a single GTX call
  const totalLen = texts.reduce((acc, t) => acc + t.length + 6, 0);
  if (texts.length > 1 && totalLen > MAX_BATCH_CHARS) {
    const mid = Math.ceil(texts.length / 2);
    const left = await callGtxBatch(texts.slice(0, mid), lang);
    const right = await callGtxBatch(texts.slice(mid), lang);
    return [...left, ...right];
  }

  const prepared = texts.map((t) =>
    t
      .replace(/\r?\n/g, " ")
      .replace(/\.{4,}|_{3,}/g, " 99099 ")
      .trim(),
  );
  const q = prepared.join(BATCH_SEP);

  const gtxTarget = lang === "zh" ? "zh-CN" : lang;

  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${gtxTarget}&dt=t&dt=rm`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams({ q }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (res.status === 429 || res.status === 403 || res.status === 503 || res.url.includes("/sorry")) {
      gtxBlockedUntil = Date.now() + 120_000;
      return callFallbackTranslateBatch(texts, lang);
    }
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("text/html")) {
      gtxBlockedUntil = Date.now() + 120_000;
      return callFallbackTranslateBatch(texts, lang);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as [unknown[]] | undefined;
    const rows = Array.isArray(data?.[0]) ? data[0] : [];

    let fullText = "";
    let fullRm = "";
    for (const seg of rows) {
      if (!Array.isArray(seg)) continue;
      if (typeof seg[0] === "string") {
        fullText += seg[0];
      } else if (seg[0] === null && seg[1] === null && typeof seg[2] === "string") {
        fullRm += seg[2];
      }
    }

    const splitText = fullText
      .split(SPLIT_SEP_RE)
      .map((part) =>
        part
          .replace(/\s*(?:99099|۹۹۰۹۹|\[BLANK\]|\[空白\]|\[خالی\]|\[빈칸\]|\[VIDE\])\s*/gi, " ........ ")
          .replace(/\s{2,}/g, " ")
          .trim(),
      );

    if (splitText.length === texts.length) {
      const splitRm = fullRm ? fullRm.split(SPLIT_SEP_RE) : [];
      return texts.map((orig, i) => {
        const text = splitText[i];
        if (!text) {
          return { text: orig, pron: "", failed: true };
        }
        const rm = (splitRm[i] ?? "").trim();
        return {
          text,
          pron: formatPhonetic(lang, text, rm),
        };
      });
    }

    if (texts.length > 1) {
      const mid = Math.ceil(texts.length / 2);
      const left = await callGtxBatch(texts.slice(0, mid), lang);
      const right = await callGtxBatch(texts.slice(mid), lang);
      return [...left, ...right];
    }

    const fallbackText =
      fullText
        .replace(/\s*(?:99099|۹۹۰۹۹|\[BLANK\]|\[空白\]|\[خالی\]|\[빈칸\]|\[VIDE\])\s*/gi, " ........ ")
        .replace(/\s{2,}/g, " ")
        .trim();
    if (!fallbackText) {
      return callFallbackTranslateBatch(texts, lang);
    }
    return [
      {
        text: fallbackText,
        pron: formatPhonetic(lang, fallbackText, fullRm),
      },
    ];
  } catch {
    return callFallbackTranslateBatch(texts, lang);
  }
}

export async function computePhoneticForText(
  lang: string,
  txt: string,
  romanHint = "",
): Promise<string> {
  const clean = (txt || "").trim();
  if (!clean) return "";
  const norm = normalizeTargetLang(lang);
  if (norm === "en" || norm === "en-gb" || norm === "ar") return "";
  if (norm === "ja" && !romanHint) {
    const romaji = await japaneseToRomajiAsync(clean);
    return formatPhonetic("ja", clean, romaji);
  }
  return formatPhonetic(norm as SupportedForeignLang, clean, romanHint);
}

async function ensurePairPhonetic(
  lang: SupportedForeignLang,
  pair: TranslatedPair,
): Promise<TranslatedPair> {
  const txt = pair.text?.trim() || "";
  if (!txt) return pair;
  const curPron = pair.pron?.trim() || "";
  const isLatinTarget = isLatinPhoneticLang(lang);
  const needsRepair =
    !curPron ||
    (!isLatinTarget && curPron === txt) ||
    (isLatinTarget && (/[\u0600-\u06FF]/.test(curPron) || curPron.includes(" — "))) ||
    (lang === "ja" && (/[\u3040-\u30ff\u4e00-\u9faf]/.test(curPron) || /[\u0600-\u06FF]/.test(curPron))) ||
    (lang === "zh" && (/[\u4e00-\u9faf\u0600-\u06FF]/.test(curPron))) ||
    (lang === "yue" && (/[\u4e00-\u9fff\u0600-\u06FF]/.test(curPron))) ||
    (lang === "ko" && (/[\uac00-\ud7a3\u0600-\u06FF]/.test(curPron) || /issda|geugeos|eulo|mulyo/.test(curPron))) ||
    ((lang === "ur" || lang === "ps" || lang === "ar") && (/[\u0600-\u06FF]/.test(curPron) || curPron === txt)) ||
    ((!isLatinTarget &&
      lang !== "ur" &&
      lang !== "ps" &&
      lang !== "ar" &&
      lang !== "fa") &&
      !/[\u0600-\u06FF]/.test(curPron));

  if (!needsRepair) return pair;

  const fixed = await computePhoneticForText(lang, txt);
  return { text: txt, pron: fixed || curPron };
}

function isNonLatinTargetLang(lang: SupportedForeignLang): boolean {
  return (
    lang === "ko" ||
    lang === "ja" ||
    lang === "zh" ||
    lang === "ru" ||
    lang === "fa" ||
    EXTRA_NON_LATIN_SCRIPT_LANGS.has(lang)
  );
}

function containsEnglishStopword(text: string): boolean {
  const words = text
    .toLowerCase()
    .split(/[^a-z']+/)
    .filter(Boolean);
  return words.some((w) => EN_STOPWORD_ECHO_BLOCK.has(w));
}

export function isUntranslatedEnglishText(
  lang: SupportedForeignLang,
  src: string,
  target: string,
  isSentence = false,
): boolean {
  const cleanSrc = (src || "").trim();
  const cleanTgt = (target || "").trim();
  if (!cleanTgt) return true;
  if (!/[a-zA-Z]/.test(cleanSrc)) return false;

  const isNonLatin = isNonLatinTargetLang(lang);
  const lowerSrc = cleanSrc.toLowerCase();
  const lowerTgt = cleanTgt.toLowerCase();

  if (isNonLatin) {
    if (lowerTgt === lowerSrc && cleanSrc.length >= 3) return true;
    // Detect mixed half-English sentences in non-Latin scripts
    if (isSentence) {
      const letters = cleanTgt.replace(/[^\p{L}]/gu, "");
      const latinLetters = cleanTgt.replace(/[^A-Za-z]/g, "");
      if (
        letters.length >= 4 &&
        latinLetters.length / letters.length >= 0.5 &&
        containsEnglishStopword(cleanTgt)
      ) {
        return true;
      }
    } else if (/^[A-Za-z\s'-]+$/.test(cleanTgt) && cleanTgt.length >= 3) {
      return true;
    }
    return false;
  }

  if (isSentence) {
    const wordCount = cleanSrc.split(/\s+/).filter(Boolean).length;
    if (wordCount >= 2 && lowerTgt === lowerSrc && containsEnglishStopword(cleanSrc)) {
      return true;
    }
    return false;
  }

  if (cleanSrc.length >= 3 && lowerTgt === lowerSrc) {
    return !isValidTranslatedDictWord(lang, cleanSrc, cleanTgt);
  }
  return false;
}

export async function translateUniqueStrings(
  inputs: string[],
  lang: SupportedForeignLang,
  opts?: { concurrency?: number; chunkSize?: number },
): Promise<Map<string, TranslatedPair>> {
  const cache = getPhraseMap(lang);
  const out = new Map<string, TranslatedPair>();
  const missing: string[] = [];

  for (const raw of inputs) {
    const key = raw.trim();
    if (!key) continue;
    const hit = cache.get(key);
    const isSent = key.split(/\s+/).length >= 2;
    if (hit && !isUntranslatedEnglishText(lang, key, hit.text, isSent)) {
      const fixed = await ensurePairPhonetic(lang, hit);
      if (fixed.pron !== hit.pron) {
        cache.set(key, fixed);
        scheduleFlushPhraseCache(lang);
      }
      out.set(raw, fixed);
    } else if (!missing.includes(key)) {
      missing.push(key);
    }
  }

  if (missing.length > 0) {
    const chunkSize = opts?.chunkSize ?? 35;
    const concurrency = opts?.concurrency ?? 4;
    const chunks: string[][] = [];
    for (let i = 0; i < missing.length; i += chunkSize) {
      chunks.push(missing.slice(i, i + chunkSize));
    }

    const failedOrEchoed: string[] = [];
    let cursor = 0;
    const worker = async () => {
      while (cursor < chunks.length) {
        const myIdx = cursor++;
        const batch = chunks[myIdx];
        const results = await callGtxBatch(batch, lang);
        for (let i = 0; i < batch.length; i++) {
          const item = results[i];
          const src = batch[i];
          const isSent = src.split(/\s+/).length >= 2;
          if (item && !item.failed && !isUntranslatedEnglishText(lang, src, item.text, isSent)) {
            const fixed = await ensurePairPhonetic(lang, { text: item.text, pron: item.pron });
            cache.set(src, fixed);
          } else {
            failedOrEchoed.push(src);
          }
        }
      }
    };

    await Promise.all(
      Array.from({ length: Math.min(concurrency, chunks.length) }, () => worker()),
    );

    // One targeted retry pass only when the primary batch actually failed (not for cognates that returned cleanly)
    if (failedOrEchoed.length > 0 && failedOrEchoed.length <= 10) {
      const uniqueRetry = Array.from(new Set(failedOrEchoed));
      const retryResults = await callClients5Batch(uniqueRetry, lang);
      for (let i = 0; i < uniqueRetry.length; i++) {
        const item = retryResults[i];
        const src = uniqueRetry[i];
        const isSent = src.split(/\s+/).length >= 2;
        if (item && !item.failed && !isUntranslatedEnglishText(lang, src, item.text, isSent)) {
          const fixed = await ensurePairPhonetic(lang, { text: item.text, pron: item.pron });
          cache.set(src, fixed);
        }
      }
    }

    scheduleFlushPhraseCache(lang);

    for (const raw of inputs) {
      const key = raw.trim();
      if (!key) continue;
      out.set(raw, cache.get(key) ?? { text: raw, pron: "" });
    }
  }

  return out;
}

const TARGET_DICT_WORD_COUNT = 52_000;

const EN_STOPWORD_ECHO_BLOCK = new Set([
  "the", "of", "and", "to", "in", "is", "that", "it", "he", "was", "for", "on", "are", "as", "with",
  "his", "they", "at", "be", "this", "from", "have", "or", "by", "one", "had", "not", "but", "what",
  "all", "were", "when", "we", "there", "can", "an", "your", "which", "their", "said", "if", "do",
  "will", "each", "about", "how", "up", "out", "them", "then", "she", "many", "some", "so", "these",
  "would", "other", "into", "has", "more", "her", "two", "like", "him", "see", "time", "could", "no",
  "make", "than", "first", "been", "its", "who", "now", "people", "my", "made", "over", "did", "down",
  "only", "way", "find", "use", "may", "long", "little", "very", "after", "words", "just", "where",
  "most", "know", "get", "through", "back", "much", "go", "good", "new", "am", "us", "our", "me",
  "you", "him", "got", "take", "come", "give", "work", "say", "look", "want", "need", "feel", "try",
]);

const GENUINE_SHORT_COLLISIONS: Record<string, Set<string>> = {
  fr: new Set(["on", "de", "or", "si", "a", "son", "par", "pas", "pour", "car", "ton", "mon", "ma", "ta", "sa", "air", "art", "bus", "bar"]),
  es: new Set(["no", "con", "para", "de", "me", "se", "si", "a", "la", "el", "son", "pan", "sin", "don", "bar", "plan", "sol", "gas", "fin"]),
  pt: new Set(["no", "do", "de", "me", "se", "as", "a", "da", "em", "os", "um", "ser", "ter", "ir", "ver", "dar", "bar", "sol", "som"]),
  it: new Set(["no", "me", "se", "si", "a", "da", "in", "per", "con", "su", "ma", "bar", "film", "sport"]),
  ro: new Set(["in", "de", "la", "pe", "cu", "nu", "or", "car", "bar", "an"]),
  de: new Set(["in", "war", "hat", "mit", "so", "all", "man", "an", "am", "im", "um", "ob", "nur", "rot", "arm", "tag", "hut", "plan", "bar"]),
  nl: new Set(["in", "is", "was", "we", "van", "me", "de", "het", "en", "op", "te", "aan", "dan", "kan", "man", "arm", "net", "plan", "bar"]),
  af: new Set(["in", "is", "was", "so", "van", "en", "op", "te", "aan", "dan", "kan", "man", "arm", "net", "plan", "bar"]),
  sv: new Set(["in", "all", "for", "se", "man", "kan", "var", "har", "som", "och", "av", "en", "ett", "arm", "bar", "plan"]),
  da: new Set(["in", "for", "man", "kan", "var", "har", "som", "og", "af", "en", "et", "arm", "bar", "plan"]),
  no: new Set(["in", "for", "man", "kan", "var", "har", "som", "og", "av", "en", "et", "arm", "bar", "plan"]),
  tr: new Set(["sen", "biz", "ama", "can", "ben", "on", "son", "don", "bar", "plan"]),
  az: new Set(["sen", "biz", "can", "on", "son", "bar", "plan"]),
  pl: new Set(["do", "on", "go", "ten", "pan", "od", "po", "za", "na", "w", "z", "bar", "plan"]),
  cs: new Set(["as", "ten", "on", "do", "na", "od", "po", "za", "se", "bar", "plan"]),
  sk: new Set(["ten", "on", "do", "na", "od", "po", "za", "se", "bar", "plan"]),
  fi: new Set(["se", "sin", "on", "ei", "ja", "tai", "kun", "niin", "bar", "plan"]),
  pcm: new Set(["go", "for", "get", "make", "fit", "no", "am", "we", "dem", "man", "time", "bad", "good", "big", "hot", "red", "one", "two", "ten", "bar", "plan", "way", "day", "all", "us", "out", "up", "in", "on", "by", "or", "if", "so", "as", "but", "now", "new"]),
};

const INTERNATIONAL_LOANWORDS = new Set([
  "hotel", "taxi", "radio", "piano", "internet", "video", "menu", "sport", "restaurant",
  "banana", "zebra", "sofa", "pizza", "pasta", "cafe", "golf", "tennis", "museum",
  "studio", "film", "bank", "park", "metro", "camera", "photo", "album", "atom",
  "virus", "robot", "radar", "laser", "neon", "zero", "kilo", "gram", "liter",
  "volt", "watt", "panda", "koala", "kiwi", "mango", "cocoa", "safari", "yoga",
  "sushi", "karate", "drama", "opera", "jazz", "rock", "blues", "club", "blog",
  "email", "wifi", "laptop", "tablet", "modem", "server", "pixel", "campus",
  "vitamin", "protein", "plasma", "sonar", "drone", "audio", "stereo", "digital",
  "diesel", "kiosk", "forum", "avatar", "podcast", "diploma", "festival", "carnival",
  "gorilla", "iguana", "cobra", "python", "puma", "jaguar", "penguin", "pelican",
  "flamingo", "cactus", "lotus", "bamboo", "orchid", "tulip", "oasis", "tsunami",
  "monsoon", "typhoon", "galaxy", "meteor", "cosmos", "helium", "carbon", "cobalt",
  "nickel", "uranium", "platinum", "titanium", "quartz", "opal", "jade", "mango",
  "melon", "lemon", "vanilla", "caramel", "espresso", "latte", "burger", "salad",
  "bikini", "jeans", "villa", "salon", "chef", "hockey", "cricket", "violin", "cello", "ballet",
]);

const ROMANCE_LANGS = new Set(["fr", "es", "pt", "it", "ro"]);

const VALID_2_LETTER_EN_SRC = new Set([
  "of", "to", "in", "is", "on", "by", "it", "me", "or", "be", "at", "as",
  "we", "he", "my", "no", "up", "oh", "an", "us", "go", "do", "if", "so",
  "am", "ok", "hi", "ah", "ox", "tv", "vs", "ad", "ex",
]);

const SINGLE_CHAR_OK_LANGS = new Set(["zh", "yue", "ja", "ko"]);

function normalizeDictDedupKey(lang: SupportedForeignLang, raw: string): string {
  let s = raw.trim().toLowerCase();
  if (!SINGLE_CHAR_OK_LANGS.has(lang)) {
    // Strip Unicode combining marks (accents/diacritics) and Arabic harakat/tatweel
    s = s
      .normalize("NFD")
      .replace(/[\u0300-\u036f\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "");
    // Strip common leading infinitive/article wrappers when checking collisions
    s = s.replace(/^(to|the|an|el|la|los|las|le|les|un|une|der|die|das|ein|eine)\s+/i, "");
  }
  return s.replace(/[\s\-_'’`.,;:!?()[\]{}«»"“”/\\]+/g, "");
}

export function isCleanEnglishSourceWord(w: WordTuple): boolean {
  const src = String(w[0] ?? "").trim();
  const ar = String(w[2] ?? "").trim();
  if (src.length < 2 || src.length > 28) return false;
  if (src.length === 2 && !VALID_2_LETTER_EN_SRC.has(src.toLowerCase())) return false;
  if (!/^[a-zA-Z]+(?:[-'][a-zA-Z]+)?$/.test(src)) return false;
  if (!/[aeiouyAEIOUY]/.test(src)) return false;
  if (/^([a-z])\1+$/i.test(src)) return false;
  if (!ar || ar.length < 2) return false;
  return true;
}

export function isValidTranslatedDictWord(
  lang: SupportedForeignLang,
  src: string,
  target: string,
): boolean {
  const clean = target.trim();
  if (!clean || clean.length > 48) return false;
  if (/[\r\n.!?。！？]/.test(clean)) return false;
  if (!SINGLE_CHAR_OK_LANGS.has(lang) && clean.replace(/[\s\-_'’`.,;:!?()]/g, "").length < 2) {
    return false;
  }
  if (!/\p{L}/u.test(clean)) return false;
  if (/[~_{}[\]<>0-9&#@%^*=+|\\]|99099|\[BLANK\]|http|www\./i.test(clean)) return false;
  if (clean.split(/\s+/).length > 4) return false;
  if (/^([a-zA-Z])\1+$/.test(clean)) return false;

  const isNonLatin =
    lang === "ko" ||
    lang === "ja" ||
    lang === "zh" ||
    lang === "ru" ||
    lang === "fa" ||
    EXTRA_NON_LATIN_SCRIPT_LANGS.has(lang);

  if (isNonLatin) {
    // Must contain actual native non-ASCII script and not be a raw ASCII English word
    if (/^[A-Za-z\s'-]+$/.test(clean)) return false;
    if (/[A-Za-z]/.test(clean) && clean.replace(/[^A-Za-z]/g, "").length >= clean.length / 2) {
      return false;
    }
    return true;
  }

  const lowerSrc = src.trim().toLowerCase();
  const lowerClean = clean.toLowerCase();
  if (lowerClean === lowerSrc) {
    const allowed = GENUINE_SHORT_COLLISIONS[lang];
    if (allowed?.has(lowerSrc)) return true;
    if (INTERNATIONAL_LOANWORDS.has(lowerSrc)) return true;
    if (EN_STOPWORD_ECHO_BLOCK.has(lowerSrc)) return false;
    // Romance languages genuinely share many >=5 char Latin-root words (important, animal, hospital, etc.)
    if (ROMANCE_LANGS.has(lang) && lowerSrc.length >= 5) return true;
    // For Pidgin, many English content words are shared in Nigerian Pidgin lexicon
    if (lang === "pcm" && lowerSrc.length >= 4 && !EN_STOPWORD_ECHO_BLOCK.has(lowerSrc)) return true;
    return false;
  }

  return true;
}

function cleanTranslatedDictToken(s: string): string {
  return s
    .trim()
    .replace(/^["""'«»]+|["""'«»]+$/g, "")
    .replace(/[។။。]+$/g, "")
    .trim();
}

export async function translateWordListBatchGtx(
  words: string[],
  lang: SupportedForeignLang,
): Promise<string[]> {
  if (words.length === 0) return [];
  if (lang === "pcm") {
    const ai = getFallbackGenAi();
    if (ai) {
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          const res = await ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: `Translate each English word to natural Nigerian Pidgin (Naija). Return a JSON array of the exact same length (${words.length}) with short natural Pidgin equivalents (1-3 words).\n${JSON.stringify(words)}`,
            config: {
              temperature: 0.1,
              maxOutputTokens: 32768,
              responseMimeType: "application/json",
              responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          });
          const arr = JSON.parse(res.text || "[]") as unknown;
          if (Array.isArray(arr) && arr.length === words.length) {
            return arr.map((item) => cleanTranslatedDictToken(String(item ?? "")));
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          const isRateLimit = msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED");
          const waitMs = isRateLimit ? 16_000 : 1200 * (attempt + 1);
          await new Promise((r) => setTimeout(r, waitMs));
        }
      }
      if (words.length > 100) {
        const mid = Math.ceil(words.length / 2);
        const left = await translateWordListBatchGtx(words.slice(0, mid), lang);
        const right = await translateWordListBatchGtx(words.slice(mid), lang);
        return [...left, ...right];
      }
    }
    return words.map((w) => translateEnglishToPidginText(w));
  }

  const gtxTarget = lang === "zh" ? "zh-CN" : lang;

  // Primary: clients5 multi-q form endpoint returns exact 1:1 JSON array (no delimiter splitting needed)
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const params = new URLSearchParams();
      for (const w of words) params.append("q", w);
      const res = await fetch(
        `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=${gtxTarget}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: params,
          signal: AbortSignal.timeout(7000),
        },
      );
      if (res.status === 429 || res.status === 503) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      if (!res.ok) break;
      const data = (await res.json()) as unknown;
      if (Array.isArray(data) && data.length === words.length) {
        return data.map((item) => {
          if (typeof item === "string") return cleanTranslatedDictToken(item);
          if (Array.isArray(item) && typeof item[0] === "string") {
            return cleanTranslatedDictToken(item[0]);
          }
          return "";
        });
      }
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }

  // Secondary fallback: gtx single newline batch (only if >10m past any rate limit)
  if (Date.now() > gtxBlockedUntil) {
    try {
      const res = await fetch(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${gtxTarget}&dt=t`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: new URLSearchParams({ q: words.join("\n") }),
          signal: AbortSignal.timeout(15000),
        },
      );
      if (res.status === 429) {
        gtxBlockedUntil = Date.now() + 5 * 60_000;
      } else if (res.ok) {
        const data = (await res.json()) as [unknown[]] | undefined;
        const rows = Array.isArray(data?.[0]) ? data[0] : [];
        let fullText = "";
        for (const seg of rows) {
          if (Array.isArray(seg) && typeof seg[0] === "string") fullText += seg[0];
        }
        const lines = fullText.split("\n").map((s) => cleanTranslatedDictToken(s));
        if (lines.length === words.length) {
          return lines;
        }
      }
    } catch {
      // fall through
    }
  }

  // Final fallback: split only when batch > 40 (never 1-by-1 explosion)
  if (words.length > 40) {
    const mid = Math.ceil(words.length / 2);
    const left = await translateWordListBatchGtx(words.slice(0, mid), lang);
    const right = await translateWordListBatchGtx(words.slice(mid), lang);
    return [...left, ...right];
  }

  // Last resort Gemini translation for small failed batch
  const aiPairs = await callGeminiTranslateBatch(words, lang);
  return aiPairs.map((p) => (p.failed ? "" : cleanTranslatedDictToken(p.text)));
}

const wordsMemCache = new Map<SupportedForeignLang, WordTuple[]>();
const wordsInFlight = new Map<SupportedForeignLang, Promise<WordTuple[]>>();
const wordsFirstWaveMap = new Map<SupportedForeignLang, Promise<WordTuple[]>>();
const wordsBuildDone = new Set<SupportedForeignLang>();

export function isWordsBuildInProgress(lang: SupportedForeignLang): boolean {
  if (wordsBuildDone.has(lang)) return false;
  if (wordsInFlight.has(lang)) return true;
  const mem = wordsMemCache.get(lang);
  return Boolean(mem && mem.length > 0 && mem.length < TARGET_DICT_WORD_COUNT);
}

export async function getLocalizedWords(
  rawWords: WordTuple[],
  lang: SupportedForeignLang,
): Promise<WordTuple[]> {
  const mem = wordsMemCache.get(lang);
  if (mem && (mem.length >= TARGET_DICT_WORD_COUNT || wordsBuildDone.has(lang))) {
    return mem;
  }

  const file = cachePath(lang, "words.json");
  if (!mem) {
    const disk = readJsonFile<WordTuple[]>(file);
    if (Array.isArray(disk) && disk.length > 0) {
      wordsMemCache.set(lang, disk);
      if (disk.length >= 48_000) {
        wordsBuildDone.add(lang);
        return disk;
      }
    }
  }

  const startBackgroundFullBuild = (): {
    fullJob: Promise<WordTuple[]>;
    firstWaveReady: Promise<WordTuple[]>;
  } => {
    const existingJob = wordsInFlight.get(lang);
    const existingFirst = wordsFirstWaveMap.get(lang);
    if (existingJob && existingFirst) {
      return { fullJob: existingJob, firstWaveReady: existingFirst };
    }

    let resolveFirstWave!: (w: WordTuple[]) => void;
    const firstWaveReady = new Promise<WordTuple[]>((resolve) => {
      resolveFirstWave = resolve;
    });
    let firstWaveSettled = false;
    const settleFirst = (snapshot: WordTuple[]) => {
      if (!firstWaveSettled) {
        firstWaveSettled = true;
        resolveFirstWave(snapshot);
      }
    };

    const job = (async () => {
      try {
        const existingMem = wordsMemCache.get(lang) ?? [];
        const seenSrcKeys = new Set<string>();
        const cleanPool: WordTuple[] = [];
        for (const w of rawWords) {
          if (!isCleanEnglishSourceWord(w)) continue;
          const sk = String(w[0]).trim().toLowerCase();
          if (seenSrcKeys.has(sk)) continue;
          seenSrcKeys.add(sk);
          cleanPool.push(w);
        }

        const transCache = readJsonFile<Record<string, { text?: string; pron?: string }>>(
          cachePath(lang, "translations.json"),
        );

        const seenTargets = new Set<string>();
        const out: WordTuple[] = [];

        // Seed with any already-cached partial dictionary entries so progress is preserved
        for (const prev of existingMem) {
          const target = String(prev[0] ?? "").trim();
          const key = normalizeDictDedupKey(lang, target);
          if (!target || !key || seenTargets.has(key)) continue;
          seenTargets.add(key);
          out.push(prev);
        }

        const chunkSize = lang === "pcm" ? 900 : 250;
        const concurrency = lang === "pcm" ? 1 : 10;

        if (lang === "ja") {
          void getKuroshiro().catch(() => null);
        }

        const processSlice = async (slice: WordTuple[]) => {
          const toTranslateIndices: number[] = [];
          const overrideMap = new Map<number, { target: string; gloss: string }>();
          const cachedMap = new Map<number, { target: string; pron: string }>();

          for (let i = 0; i < slice.length; i++) {
            const src = String(slice[i][0]);
            const ov = getMultilingualWordOverride(src, lang);
            if (ov) {
              overrideMap.set(i, ov);
              continue;
            }
            const tHit = transCache?.[src] ?? transCache?.[src.toLowerCase()];
            if (tHit?.text && isValidTranslatedDictWord(lang, src, tHit.text)) {
              cachedMap.set(i, { target: tHit.text.trim(), pron: tHit.pron || "" });
              continue;
            }
            toTranslateIndices.push(i);
          }

          const chunks: number[][] = [];
          for (let i = 0; i < toTranslateIndices.length; i += chunkSize) {
            chunks.push(toTranslateIndices.slice(i, i + chunkSize));
          }

          const translatedResults = new Array<string>(slice.length).fill("");
          let cursor = 0;
          const worker = async () => {
            while (cursor < chunks.length) {
              const myIdx = cursor++;
              const idxList = chunks[myIdx];
              const batchWords = idxList.map((i) => String(slice[i][0]));
              const translated = await translateWordListBatchGtx(batchWords, lang);
              for (let j = 0; j < idxList.length; j++) {
                translatedResults[idxList[j]] = translated[j] ?? "";
              }
            }
          };

          await Promise.all(
            Array.from(
              { length: Math.min(concurrency, Math.max(1, chunks.length)) },
              () => worker(),
            ),
          );

          const startOutIdx = out.length;
          for (let i = 0; i < slice.length; i++) {
            const w = slice[i];
            const src = String(w[0]);
            const lvl = Number(w[3]);
            const ov = overrideMap.get(i);
            if (ov) {
              const target = ov.target.trim();
              const key = normalizeDictDedupKey(lang, target);
              if (
                target &&
                key &&
                !seenTargets.has(key) &&
                (SINGLE_CHAR_OK_LANGS.has(lang) || target.length >= 2)
              ) {
                seenTargets.add(key);
                const pron =
                  lang === "ja"
                    ? await computePhoneticForText(lang, target)
                    : formatPhonetic(lang, target, "");
                out.push([target, pron || target, ov.gloss, lvl] as WordTuple);
              }
              continue;
            }

            const cachedHit = cachedMap.get(i);
            const target = cachedHit ? cachedHit.target : (translatedResults[i] || "").trim();
            if (!isValidTranslatedDictWord(lang, src, target)) continue;
            const key = normalizeDictDedupKey(lang, target);
            if (!key || seenTargets.has(key)) continue;
            seenTargets.add(key);
            const pron =
              cachedHit?.pron || formatPhonetic(lang, target, "");
            out.push([target, pron || target, String(w[2]), lvl] as WordTuple);
          }

          if (lang === "ja" && out.length > startOutIdx) {
            await getKuroshiro().catch(() => null);
            const kanjiIndices: number[] = [];
            for (let i = startOutIdx; i < out.length; i++) {
              const target = String(out[i][0]);
              if (
                /[\u4e00-\u9faf]/.test(target) &&
                /[\u3040-\u30ff\u4e00-\u9faf]/.test(String(out[i][1]))
              ) {
                kanjiIndices.push(i);
              }
            }
            for (let start = 0; start < kanjiIndices.length; start += 250) {
              const batch = kanjiIndices.slice(start, start + 250);
              await Promise.all(
                batch.map(async (idx) => {
                  const target = String(out[idx][0]);
                  out[idx][1] =
                    (await computePhoneticForText("ja", target)) || String(out[idx][1]);
                }),
              );
            }
          }
        };

        // Process in progressive waves: Wave 1 (~2,500 source words -> ~2,000+ clean words in ~1.8s),
        // then Waves of 4,500 source words until >= 52,000 clean unique words or full pool exhausted.
        let poolOffset = 0;
        let lastSavedLen = out.length;
        const firstWaveEnd = Math.min(cleanPool.length, 2500);
        if (firstWaveEnd > 0) {
          await processSlice(cleanPool.slice(0, firstWaveEnd));
          poolOffset = firstWaveEnd;
          if (out.length > 0) {
            const snap = [...out];
            wordsMemCache.set(lang, snap);
            settleFirst(snap);
          }
        }

        const WAVE_SIZE = 4500;
        while (poolOffset < cleanPool.length && out.length < TARGET_DICT_WORD_COUNT) {
          const nextEnd = Math.min(cleanPool.length, poolOffset + WAVE_SIZE);
          await processSlice(cleanPool.slice(poolOffset, nextEnd));
          poolOffset = nextEnd;
          if (out.length > 0) {
            const snap = [...out];
            wordsMemCache.set(lang, snap);
            settleFirst(snap);
            if (out.length - lastSavedLen >= 12_000) {
              lastSavedLen = out.length;
              writeJsonFile(file, snap);
            }
          }
        }

        if (out.length < TARGET_DICT_WORD_COUNT) {
          const extFile = path.join(process.cwd(), "data", "extended-en-words.json");
          const extPool = readJsonFile<WordTuple[]>(extFile);
          if (Array.isArray(extPool) && extPool.length > 0) {
            const cleanExt = extPool.filter(isCleanEnglishSourceWord);
            for (
              let i = 0;
              i < cleanExt.length && out.length < TARGET_DICT_WORD_COUNT + 1500;
              i += 4000
            ) {
              await processSlice(cleanExt.slice(i, i + 4000));
              if (out.length > 0) {
                wordsMemCache.set(lang, [...out]);
              }
            }
          }
        }

        writeJsonFile(file, out);
        wordsMemCache.set(lang, out);
        wordsBuildDone.add(lang);
        settleFirst(out);
        return out;
      } catch {
        const fallback = wordsMemCache.get(lang) ?? [];
        settleFirst(fallback);
        return fallback;
      }
    })();

    wordsInFlight.set(lang, job);
    wordsFirstWaveMap.set(lang, firstWaveReady);
    void job.finally(() => {
      wordsInFlight.delete(lang);
      wordsFirstWaveMap.delete(lang);
    });
    return { fullJob: job, firstWaveReady };
  };

  const latestMem = wordsMemCache.get(lang);
  if (latestMem && latestMem.length >= 1000) {
    void startBackgroundFullBuild();
    return latestMem;
  }

  const { fullJob, firstWaveReady } = startBackgroundFullBuild();
  const initial = await Promise.race([
    fullJob,
    firstWaveReady,
  ]);
  if (initial.length > 0) return initial;
  return await fullJob;
}

// ---------- Sentences ----------
export interface SentenceRecord {
  id: number;
  text: string;
  meaning: string;
  pron: string;
  level: number;
}

const foreignSentenceFieldCache = new Map<string, PrecomputedSearchFields>();

export async function localizeSentencesResponse(
  rawSentences: SentenceRecord[],
  opts: {
    level: number;
    search: string;
    page: number;
    pageSize: number;
    levels: number[];
    sort?: "relevance" | "default" | "shortest";
    mode?: "smart" | "exact";
  },
  lang: SupportedForeignLang,
) {
  const phraseMap = getPhraseMap(lang);
  let pool = rawSentences;
  if (opts.level >= 0 && opts.level <= 5) {
    pool = pool.filter((s) => s.level === opts.level);
  }

  const parsedQ = parseSearchQuery(opts.search ?? "");
  const exactOnly = opts.mode === "exact";
  const sortMode = opts.sort ?? (parsedQ.raw ? "relevance" : "default");

  if (parsedQ.raw) {
    const scored: Array<{ rec: SentenceRecord; score: number }> = [];
    for (const s of pool) {
      const cached = phraseMap.get(s.text.trim());
      const cacheKey = `${lang}:${s.id}:${cached?.text ? 1 : 0}`;
      let fields = foreignSentenceFieldCache.get(cacheKey);
      if (!fields) {
        fields = precomputeSearchFields({
          target: cached?.text || s.text,
          meaning: s.meaning,
          pron: cached?.pron || s.pron,
          extra: cached?.text && cached.text !== s.text ? s.text : "",
          id: s.id,
        });
        if (foreignSentenceFieldCache.size > 40000) foreignSentenceFieldCache.clear();
        foreignSentenceFieldCache.set(cacheKey, fields);
      }
      const res = scoreSearchCandidate(fields, parsedQ, {
        fuzzy: !exactOnly,
        exactOnly,
      });
      if (res.score > 0) {
        scored.push({ rec: s, score: res.score });
      }
    }
    if (sortMode === "shortest") {
      scored.sort((a, b) => a.rec.text.length - b.rec.text.length || b.score - a.score || a.rec.id - b.rec.id);
    } else if (sortMode === "relevance") {
      scored.sort((a, b) => b.score - a.score || a.rec.text.length - b.rec.text.length || a.rec.id - b.rec.id);
    }
    pool = scored.map((item) => item.rec);
  } else if (sortMode === "shortest") {
    pool = [...pool].sort((a, b) => a.text.length - b.text.length || a.id - b.id);
  }

  const total = pool.length;
  const slice = pool.slice(opts.page * opts.pageSize, (opts.page + 1) * opts.pageSize);
  const translated = await translateUniqueStrings(
    slice.map((s) => s.text),
    lang,
    { chunkSize: 15, concurrency: 2 },
  );

  const items = slice.map((s) => {
    const pair = translated.get(s.text);
    return {
      ...s,
      text: pair?.text || s.text,
      pron: pair?.pron || s.pron,
    };
  });

  return {
    items,
    total,
    count: rawSentences.length,
    levels: opts.levels,
  };
}

// ---------- Path Stages ----------
export interface StagePayload {
  stage: number;
  topic: number;
  words: Array<{ key: string; target: string; pron: string; gloss: string }>;
  sentences: Array<{
    id: number;
    key: string;
    target: string;
    pron: string;
    gloss: string;
  }>;
}

const stageMemCache = new Map<string, StagePayload>();

export async function localizeStageData(
  baseStage: StagePayload,
  lang: SupportedForeignLang,
): Promise<StagePayload> {
  const memKey = `${lang}:${baseStage.stage}`;
  const mem = stageMemCache.get(memKey);
  if (mem) return mem;

  const diskFile = cachePath(lang, "stages", `${baseStage.stage}.json`);
  const disk = readJsonFile<StagePayload>(diskFile);
  const diskHasCompleteWords =
    Boolean(disk) &&
    Array.isArray(disk?.words) &&
    disk!.words.length === baseStage.words.length &&
    disk!.words.every((dw, idx) => dw.key === baseStage.words[idx]?.key);
  const diskHasCompleteSentences =
    Boolean(disk) &&
    Array.isArray(disk?.sentences) &&
    disk!.sentences.length === baseStage.sentences.length &&
    disk!.sentences.every((ds, idx) => ds.id === baseStage.sentences[idx]?.id);
  const isWordLeak = (key: string, target: string) => {
    if (getMultilingualWordOverride(key, lang)) return false;
    const cleanKey = (key || "").trim().toLowerCase();
    const cleanTgt = (target || "").trim().toLowerCase();
    if (!cleanTgt) return true;
    if (isNonLatinTargetLang(lang)) {
      return isUntranslatedEnglishText(lang, key, target, false);
    }
    if (cleanKey.length >= 3 && cleanTgt === cleanKey && EN_STOPWORD_ECHO_BLOCK.has(cleanKey)) {
      return true;
    }
    return false;
  };
  const diskBadWordCount = (disk?.words ?? []).filter(
    (dw) =>
      !getMultilingualWordOverride(dw.key, lang) &&
      isUntranslatedEnglishText(lang, dw.key, dw.target, false),
  ).length;
  const diskHasUntranslatedEnglish =
    Boolean(disk) &&
    ((disk!.sentences ?? []).some((ds) =>
      isUntranslatedEnglishText(lang, ds.key, ds.target, true),
    ) ||
      (disk!.words ?? []).some((dw) => isWordLeak(dw.key, dw.target)) ||
      diskBadWordCount >= 3);

  if (disk && diskHasCompleteWords && diskHasCompleteSentences && !diskHasUntranslatedEnglish) {
    let adjusted = false;
    const patchedWords = await Promise.all(
      disk.words.map(async (w) => {
        const override = getMultilingualWordOverride(w.key, lang);
        if (override && (w.target !== override.target || w.gloss !== override.gloss)) {
          adjusted = true;
          const pron = await computePhoneticForText(lang, override.target);
          return { ...w, target: override.target, gloss: override.gloss, pron: pron || w.pron };
        }
        return w;
      }),
    );
    const outDisk = adjusted ? { ...disk, words: patchedWords } : disk;
    if (adjusted) writeJsonFile(diskFile, outDisk);
    stageMemCache.set(memKey, outDisk);
    return outDisk;
  }

  const allTexts = [
    ...baseStage.words
      .filter((w) => !getMultilingualWordOverride(w.key, lang))
      .map((w) => w.target),
    ...baseStage.sentences.map((s) => s.target),
  ];
  const translated = await translateUniqueStrings(allTexts, lang, {
    chunkSize: 25,
    concurrency: 3,
  });

  let hasAnyUntranslatedWord = false;
  let badWordCount = 0;
  const localizedWords = await Promise.all(
    baseStage.words.map(async (w) => {
      const override = getMultilingualWordOverride(w.key, lang);
      if (override) {
        const pron = await computePhoneticForText(lang, override.target);
        return {
          ...w,
          target: override.target,
          gloss: override.gloss,
          pron: pron || w.pron,
        };
      }
      const pair = translated.get(w.target);
      const nextTarget = pair?.text || w.target;
      if (isWordLeak(w.key, nextTarget)) {
        hasAnyUntranslatedWord = true;
      } else if (isUntranslatedEnglishText(lang, w.key, nextTarget, false)) {
        badWordCount++;
      }
      return {
        ...w,
        target: nextTarget,
        pron: pair?.pron || w.pron,
      };
    }),
  );
  if (badWordCount >= 3) hasAnyUntranslatedWord = true;

  const localizedSentencesAll = baseStage.sentences.map((s) => {
    const pair = translated.get(s.target);
    const nextTarget = pair?.text || s.target;
    return {
      ...s,
      target: nextTarget,
      pron: pair?.pron || s.pron,
      _untranslated: isUntranslatedEnglishText(lang, s.key, nextTarget, true),
    };
  });

  const cleanSentences = localizedSentencesAll
    .filter((s) => !s._untranslated)
    .map(({ _untranslated: _ignored, ...rest }) => rest);

  const isStageCompleteAndClean =
    cleanSentences.length === baseStage.sentences.length &&
    cleanSentences.length > 0 &&
    !hasAnyUntranslatedWord;

  const payload: StagePayload = {
    stage: baseStage.stage,
    topic: baseStage.topic,
    words: localizedWords,
    sentences: cleanSentences,
  };

  // Never permanently cache incomplete stages or stages containing untranslated English
  if (isStageCompleteAndClean) {
    writeJsonFile(diskFile, payload);
    stageMemCache.set(memKey, payload);
  }
  return payload;
}

// ---------- Stories ----------
export interface StorySummary {
  id: string;
  level: number;
  title: string;
  arabicTitle: string;
  wordCount: number;
  parts: number;
}

export interface StoryFull {
  id: string;
  level: number;
  version: {
    title: string;
    lines: string[];
    pron: string[];
    wordCount: number;
    author?: string;
    illustrator?: string;
    translator?: string;
    source?: string;
  };
  arabic: {
    title: string;
    lines: string[];
    translator?: string;
    source?: string;
  };
}

const storyTitlesCache = new Map<SupportedForeignLang, Record<string, string>>();
const storyFullMemCache = new Map<string, StoryFull>();

async function ensureStoryTitlesMap(
  list: StorySummary[],
  lang: SupportedForeignLang,
): Promise<Record<string, string>> {
  let map = storyTitlesCache.get(lang);
  if (!map) {
    map = readJsonFile<Record<string, string>>(cachePath(lang, "story-titles.json")) ?? {};
    storyTitlesCache.set(lang, map);
  }
  const missing = list.filter(
    (item) =>
      !map![item.id] ||
      isUntranslatedEnglishText(lang, item.title, map![item.id], true),
  );
  if (missing.length > 0) {
    const translated = await translateUniqueStrings(
      missing.map((m) => m.title),
      lang,
      { chunkSize: 60, concurrency: 6 },
    );
    let dirty = false;
    for (const m of missing) {
      const candidate = translated.get(m.title)?.text?.trim() || "";
      if (candidate && !isUntranslatedEnglishText(lang, m.title, candidate, true)) {
        map[m.id] = candidate;
        dirty = true;
      } else if (!map[m.id]) {
        map[m.id] = m.title;
      }
    }
    if (dirty) {
      writeJsonFile(cachePath(lang, "story-titles.json"), map);
    }
  }
  return map;
}

export async function localizeStoriesSummary(
  list: StorySummary[],
  lang: SupportedForeignLang,
  opts: {
    level: number;
    search: string;
    storiesById: Map<string, StoryFull>;
  },
): Promise<StorySummary[]> {
  const titles = await ensureStoryTitlesMap(list, lang);
  const q = opts.search.trim().toLowerCase();

  return list
    .map((item) => ({
      ...item,
      title: titles[item.id] || item.title,
    }))
    .filter((item, idx) => {
      if (opts.level >= 0 && item.level !== opts.level) return false;
      if (!q) return true;
      const origTitle = list[idx]?.title.toLowerCase() ?? "";
      const author = opts.storiesById.get(item.id)?.version.author?.toLowerCase() ?? "";
      return (
        item.title.toLowerCase().includes(q) ||
        origTitle.includes(q) ||
        item.arabicTitle.toLowerCase().includes(q) ||
        author.includes(q)
      );
    });
}

export function getCachedLocalizedStoryTitle(
  storyId: string,
  fallbackTitle: string,
  lang: SupportedForeignLang,
): string {
  let map = storyTitlesCache.get(lang);
  if (!map) {
    map = readJsonFile<Record<string, string>>(cachePath(lang, "story-titles.json")) ?? {};
    storyTitlesCache.set(lang, map);
  }
  return map[storyId] || fallbackTitle;
}

function splitParagraphSentencesForPron(raw: string): string[] {
  const cleaned = (raw || "").replace(/\\"/g, '"').replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  const out: string[] = [];
  let start = 0;
  const re = /[.!?…؟。！？]+(?:["”’»')\]」』】〉》-]+)?/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(cleaned)) !== null) {
    const endIdx = match.index + match[0].length;
    const after = cleaned.slice(endIdx).replace(/^\s+/, "");
    if (/[!?]/.test(match[0]) && /^[a-z]/.test(after)) continue;
    if (match[0].endsWith("」") && after.startsWith("と")) continue;
    const chunk = cleaned.slice(start, endIdx).trim();
    if (chunk) out.push(chunk);
    start = endIdx;
  }
  const rest = cleaned.slice(start).trim();
  if (rest) out.push(rest);
  return out.length ? out : [cleaned];
}

function toArabicStoryPronLine(
  lang: SupportedForeignLang,
  lineText: string,
  existingPron: string,
): string {
  const cleanLine = (lineText || "").trim();
  if (!cleanLine) return "";
  const cleanPron = (existingPron || "").trim();

  if (lang === "ja") {
    const tail = extractPureLatinTail(cleanPron);
    if (tail && !/[\u3040-\u30ff\u4e00-\u9faf\u0600-\u06FF]/.test(tail)) {
      return tail;
    }
    if (cleanPron && !/[\u3040-\u30ff\u4e00-\u9faf\u0600-\u06FF]/.test(cleanPron)) {
      return cleanPron;
    }
    return wanakana.toRomaji(cleanLine).replace(/\s+/g, " ").trim() || cleanLine;
  }

  if (lang === "zh") {
    const sents = splitParagraphSentencesForPron(cleanLine);
    return sents
      .map((sent) => pinyin(sent, { toneType: "symbol" }) || sent)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  }

  if (lang === "ko") {
    const sents = splitParagraphSentencesForPron(cleanLine);
    return sents
      .map((sent) => hangulToRomaji(sent) || sent)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  }

  if (lang === "ru") {
    return russianToArabic(cleanLine);
  }
  if (lang === "fr" || lang === "es" || lang === "de" || lang === "tr" || lang === "it") {
    if (cleanPron && /[\u0600-\u06FF]/.test(cleanPron) && !cleanPron.includes(" — ")) {
      return cleanPron;
    }
    return europeanTargetToArabicPhonetic(lang, cleanLine) || cleanLine;
  }
  if (EXTRA_FOREIGN_LANG_SET.has(lang)) {
    return toArabicStoryPronLineExtra(lang as ExtraForeignLang, cleanLine);
  }
  return persianToPron(cleanLine) || cleanLine;
}

function storyLineNeedsPronRefresh(
  lang: SupportedForeignLang,
  line: string,
  pron: string,
): boolean {
  const p = (pron || "").trim();
  const l = (line || "").trim();
  if (!l) return false;
  if (!p) return true;
  if (isLatinPhoneticLang(lang)) {
    if (/[\u0600-\u06FF]/.test(p) || p.includes(" — ")) return true;
    if (lang === "ja" && /[\u3040-\u30ff\u4e00-\u9faf]/.test(p)) return true;
    if (lang === "zh" && /[\u4e00-\u9faf]/.test(p)) return true;
    if (lang === "yue" && /[\u4e00-\u9fff]/.test(p)) return true;
    if (lang === "ko" && /[\uac00-\ud7a3]/.test(p)) return true;
    return false;
  }
  if (l.length > 18 && p.length < l.length * 0.28) return true;
  if (lang === "fa" || lang === "ur" || lang === "ps" || lang === "ar") {
    return /[\u0600-\u06FF]/.test(p) || p === l;
  }
  // Remaining non-Latin foreign languages present Arabic phonetic pronunciation cleanly without " — " splits
  if (p.includes(" — ")) return true;
  if (!/[\u0600-\u06FF]/.test(p)) return true;
  return false;
}

export async function localizeStoryFull(
  story: StoryFull,
  lang: SupportedForeignLang,
): Promise<StoryFull> {
  const memKey = `${lang}:${story.id}`;
  const mem = storyFullMemCache.get(memKey);
  if (mem) return mem;

  const diskFile = cachePath(lang, "stories", `${story.id}.json`);
  const disk = readJsonFile<StoryFull>(diskFile);
  const diskMatchesLines =
    Boolean(disk?.version) &&
    Array.isArray(disk?.version?.lines) &&
    disk!.version.lines.length === story.version.lines.length &&
    disk!.version.lines.length > 0;
  const diskHasUntranslated =
    diskMatchesLines &&
    (isUntranslatedEnglishText(lang, story.version.title, disk!.version.title, true) ||
      story.version.lines.some((srcLine, i) =>
        isUntranslatedEnglishText(lang, srcLine, disk!.version.lines[i] ?? "", true),
      ));

  if (disk && diskMatchesLines && !diskHasUntranslated) {
    const needsPronRefresh = disk.version.lines.some((line, i) =>
      storyLineNeedsPronRefresh(lang, line, disk.version.pron?.[i] ?? ""),
    );
    if (needsPronRefresh) {
      const refreshedPron = await Promise.all(
        disk.version.lines.map(async (line, i) => {
          const existing = disk.version.pron?.[i] ?? "";
          if (!storyLineNeedsPronRefresh(lang, line, existing)) {
            return existing;
          }
          if (lang === "ja" && (!existing || /[\u3040-\u30ff\u4e00-\u9faf]/.test(existing))) {
            const rm = await japaneseToRomajiAsync(line);
            return toArabicStoryPronLine(lang, line, rm);
          }
          return toArabicStoryPronLine(lang, line, existing);
        }),
      );
      const refreshed: StoryFull = {
        ...disk,
        version: {
          ...disk.version,
          pron: refreshedPron,
        },
      };
      writeJsonFile(diskFile, refreshed);
      storyFullMemCache.set(memKey, refreshed);
      return refreshed;
    }
    storyFullMemCache.set(memKey, disk);
    return disk;
  }

  const inputs = [story.version.title, ...story.version.lines];
  const translated = await translateUniqueStrings(inputs, lang, {
    chunkSize: 5,
    concurrency: 2,
  });

  const titlePair = translated.get(story.version.title);
  const nextTitle = titlePair?.text || story.version.title;
  const lines: string[] = [];
  const pron: string[] = [];
  let untranslatedCount = 0;
  if (isUntranslatedEnglishText(lang, story.version.title, nextTitle, true)) {
    untranslatedCount++;
  }
  for (let i = 0; i < story.version.lines.length; i++) {
    const srcLine = story.version.lines[i];
    const pair = translated.get(srcLine);
    const nextLine = pair?.text || srcLine;
    if (isUntranslatedEnglishText(lang, srcLine, nextLine, true)) {
      untranslatedCount++;
    }
    lines.push(nextLine);
    const rawPron = pair?.pron || story.version.pron[i] || "";
    pron.push(
      storyLineNeedsPronRefresh(lang, nextLine, rawPron) || rawPron.includes(" — ")
        ? toArabicStoryPronLine(lang, nextLine, rawPron)
        : rawPron,
    );
  }

  const localized: StoryFull = {
    ...story,
    version: {
      ...story.version,
      title: nextTitle,
      lines,
      pron,
    },
  };

  // Only persist and mem-cache when the entire story (title + every scene/line) is cleanly translated
  if (untranslatedCount === 0 && lines.length === story.version.lines.length && lines.length > 0) {
    writeJsonFile(diskFile, localized);
    storyFullMemCache.set(memKey, localized);
  }
  return localized;
}

// ---------- Specialties (80 fields) ----------
export interface SpecialtyMeta {
  id: string;
  domain: string;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  categories: string[];
  wordCount: number;
  sentenceCount: number;
  totalCount: number;
}

const specMetaTitlesCache = new Map<SupportedForeignLang, Record<string, string>>();

export async function localizeSpecialtiesMeta<T extends SpecialtyMeta>(
  list: T[],
  lang: SupportedForeignLang,
): Promise<T[]> {
  let map = specMetaTitlesCache.get(lang);
  if (!map) {
    map = readJsonFile<Record<string, string>>(cachePath(lang, "specialties-meta.json")) ?? {};
    specMetaTitlesCache.set(lang, map);
  }
  const missing = list.filter((s) => !map![s.id]);
  if (missing.length > 0) {
    const translated = await translateUniqueStrings(
      missing.map((m) => m.nameEn),
      lang,
      { chunkSize: 45, concurrency: 4 },
    );
    for (const m of missing) {
      map[m.id] = translated.get(m.nameEn)?.text || m.nameEn;
    }
    writeJsonFile(cachePath(lang, "specialties-meta.json"), map);
  }
  return list.map((s) => ({
    ...s,
    nameEn: map![s.id] || s.nameEn,
  }));
}

export async function localizeSpecialtyItemsList(
  items: Array<{
    id: number;
    text: string;
    pron: string;
    meaning: string;
    level: number;
    category: number;
  }>,
  lang: SupportedForeignLang,
) {
  const translated = await translateUniqueStrings(
    items.map((item) => item.text),
    lang,
    { chunkSize: 40, concurrency: 4 },
  );
  return items.map((item) => {
    const pair = translated.get(item.text);
    return {
      ...item,
      text: pair?.text || item.text,
      pron: pair?.pron || item.pron,
    };
  });
}

export async function localizeSpecialtyStagePayload(
  specialtyId: string,
  unit: number,
  basePayload: StagePayload,
  lang: SupportedForeignLang,
): Promise<StagePayload> {
  const diskFile = cachePath(lang, "spec-stages", `${specialtyId}_u${unit}.json`);
  const disk = readJsonFile<StagePayload>(diskFile);
  const diskValid =
    Boolean(disk) &&
    Array.isArray(disk?.words) &&
    disk!.words.length === basePayload.words.length &&
    Array.isArray(disk?.sentences) &&
    disk!.sentences.length === basePayload.sentences.length &&
    !basePayload.sentences.some((bs, i) =>
      isUntranslatedEnglishText(lang, bs.target, disk!.sentences[i]?.target ?? "", true),
    );
  if (disk && diskValid) return disk;

  const allTexts = [
    ...basePayload.words.map((w) => w.target),
    ...basePayload.sentences.map((s) => s.target),
  ];
  const translated = await translateUniqueStrings(allTexts, lang, {
    chunkSize: 40,
    concurrency: 4,
  });

  const out: StagePayload = {
    ...basePayload,
    words: basePayload.words.map((w) => {
      const pair = translated.get(w.target);
      return {
        ...w,
        target: pair?.text || w.target,
        pron: pair?.pron || w.pron,
      };
    }),
    sentences: basePayload.sentences.map((s) => {
      const pair = translated.get(s.target);
      return {
        ...s,
        target: pair?.text || s.target,
        pron: pair?.pron || s.pron,
      };
    }),
  };

  const hasUntranslatedSentence = basePayload.sentences.some((bs, i) =>
    isUntranslatedEnglishText(lang, bs.target, out.sentences[i]?.target ?? "", true),
  );
  if (!hasUntranslatedSentence && out.sentences.length === basePayload.sentences.length) {
    writeJsonFile(diskFile, out);
  }
  return out;
}

// ---------- Real Cartoons ----------
export async function localizeRealCartoonList<
  T extends { items: Array<{ title: string }> },
>(res: T, lang: SupportedForeignLang): Promise<T> {
  const translated = await translateUniqueStrings(
    res.items.map((i) => i.title),
    lang,
    { chunkSize: 24, concurrency: 2 },
  );
  return {
    ...res,
    items: res.items.map((item) => ({
      ...item,
      title: translated.get(item.title)?.text || item.title,
    })),
  };
}

export async function localizeRealCartoonEpisode<
  T extends {
    id: string;
    title: string;
    nativeAudioMatchesLang?: boolean;
    parts: Array<{
      partTitleEn: string;
      hasSynthesizedLines?: boolean;
      lines: Array<{ en: string; pron: string; ar: string; speaker?: "a" | "b"; action?: string }>;
    }>;
  },
>(ep: T, lang: SupportedForeignLang): Promise<T> {
  const diskFile = cachePath(lang, "real-cartoons", `${ep.id}.json`);
  const disk = readJsonFile<T>(diskFile);
  if (disk && Array.isArray(disk.parts)) {
    return {
      ...disk,
      nativeAudioMatchesLang: false,
      parts: disk.parts.map((part) => ({
        ...part,
        hasSynthesizedLines: true,
        lines: part.lines.map((line, i) => ({
          ...line,
          speaker: line.speaker ?? (i % 2 === 0 ? "a" : "b"),
        })),
      })),
    };
  }

  const inputs: string[] = [ep.title];
  for (const part of ep.parts) {
    inputs.push(part.partTitleEn);
    for (const line of part.lines) {
      inputs.push(line.en);
    }
  }

  const translated = await translateUniqueStrings(inputs, lang, {
    chunkSize: 30,
    concurrency: 4,
  });

  const out: T = {
    ...ep,
    nativeAudioMatchesLang: false,
    title: translated.get(ep.title)?.text || ep.title,
    parts: ep.parts.map((part) => ({
      ...part,
      hasSynthesizedLines: true,
      partTitleEn: translated.get(part.partTitleEn)?.text || part.partTitleEn,
      lines: part.lines.map((line, i) => {
        const pair = translated.get(line.en);
        return {
          ...line,
          speaker: line.speaker ?? (i % 2 === 0 ? "a" : "b"),
          en: pair?.text || line.en,
          pron: pair?.pron || line.pron,
        };
      }),
    })),
  };

  writeJsonFile(diskFile, out);
  return out;
}

// ---------- School Curriculum ----------
const PRESERVE_SCHOOL_KEYS = new Set([
  "id",
  "lessonId",
  "prevLessonId",
  "nextLessonId",
  "gradeId",
  "stage",
  "type",
  "kind",
  "lessonRef",
  "pageRef",
  "teacherCredit",
  "nameAr",
  "titleAr",
  "ar",
  "taglineAr",
  "qAr",
  "aAr",
  "noteAr",
  "explanation",
  "tipsAr",
  "summary",
  "tips",
  "note",
]);

function extractMixedGrammarTargets(grammar: string, sink: Set<string>) {
  for (const line of grammar.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (!/[\u0600-\u06FF]/.test(trimmed) && /[A-Za-z]/.test(trimmed)) {
      sink.add(trimmed);
    }
  }
}

function collectSchoolStrings(val: unknown, key: string, sink: Set<string>) {
  if (PRESERVE_SCHOOL_KEYS.has(key)) return;
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (key === "grammar") {
      extractMixedGrammarTargets(val, sink);
      return;
    }
    if (/[A-Za-z]/.test(trimmed) && !/^[\u0600-\u06FF\s.,!?؟،؛:0-9-]+$/.test(trimmed)) {
      sink.add(trimmed);
    }
    return;
  }
  if (Array.isArray(val)) {
    for (const item of val) {
      collectSchoolStrings(item, key === "options" ? "options" : key, sink);
    }
    return;
  }
  if (val && typeof val === "object") {
    for (const [k, v] of Object.entries(val)) {
      collectSchoolStrings(v, k, sink);
    }
  }
}

function applySchoolTranslations<T>(
  val: T,
  key: string,
  translated: Map<string, TranslatedPair>,
): T {
  if (PRESERVE_SCHOOL_KEYS.has(key)) return val;
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return val;
    if (key === "grammar") {
      return val
        .split("\n")
        .map((line) => {
          const lt = line.trim();
          if (lt && !/[\u0600-\u06FF]/.test(lt) && /[A-Za-z]/.test(lt)) {
            const pair = translated.get(lt);
            if (pair?.text) {
              const indent = line.slice(0, line.indexOf(lt));
              return `${indent}${pair.text}`;
            }
          }
          return line;
        })
        .join("\n") as unknown as T;
    }
    const pair = translated.get(trimmed);
    if (pair?.text) return pair.text as unknown as T;
    return val;
  }

  if (Array.isArray(val)) {
    return val.map((item) => applySchoolTranslations(item, key, translated)) as unknown as T;
  }

  if (val && typeof val === "object") {
    const obj = val as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = applySchoolTranslations(v, k, translated);
    }
    // Special fix for Vocab objects { en, ar, pron }
    if (typeof obj.en === "string" && typeof obj.ar === "string" && "pron" in obj) {
      const pair = translated.get(obj.en.trim());
      if (pair?.pron) out.pron = pair.pron;
    }
    // Keep MCQ options unique if translations collide
    if (Array.isArray(obj.options) && Array.isArray(out.options) && typeof out.answer === "string") {
      const origOpts = obj.options.map((x) => String(x));
      const newOpts = out.options.map((x) => String(x));
      if (new Set(newOpts).size < newOpts.length) {
        const seen = new Set<string>();
        const origAns = String(obj.answer);
        const deduped = newOpts.map((opt, idx) => {
          if (!seen.has(opt)) {
            seen.add(opt);
            return opt;
          }
          const labeled = `${opt} (${origOpts[idx]})`;
          if (origOpts[idx] === origAns) {
            out.answer = labeled;
          }
          return labeled;
        });
        out.options = deduped;
      }
    }
    return out as T;
  }

  return val;
}

const schoolMemCache = new Map<string, unknown>();

export async function localizeSchoolPayload<T>(
  payload: T,
  cacheKey: string,
  lang: SupportedForeignLang,
): Promise<T> {
  const memKey = `${lang}:${cacheKey}`;
  const mem = schoolMemCache.get(memKey);
  if (mem) return mem as T;

  const safeKey = cacheKey.replace(/[^a-z0-9_-]/gi, "_");
  const diskFile = cachePath(lang, "school", `${safeKey}.json`);
  const disk = readJsonFile<T>(diskFile);
  if (disk) {
    schoolMemCache.set(memKey, disk);
    return disk;
  }

  const sink = new Set<string>();
  collectSchoolStrings(payload, "", sink);
  const translated = await translateUniqueStrings(Array.from(sink), lang, {
    chunkSize: 30,
    concurrency: 3,
  });

  const localized = applySchoolTranslations(payload, "", translated);
  writeJsonFile(diskFile, localized);
  schoolMemCache.set(memKey, localized);
  return localized;
}
