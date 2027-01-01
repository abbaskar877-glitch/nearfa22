import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJsonCompressed } from "./compressedFs.ts";
import { pinyin } from "pinyin-pro";
import * as wanakana from "wanakana";
import {
  formatPhonetic,
  hangulToRomaji,
  persianToPron,
  type SupportedForeignLang,
} from "./targetLangService.ts";
import {
  EXTRA_FOREIGN_LANG_SET,
  toArabicStoryPronLineExtra,
  toLatinPhoneticExtra,
  type ExtraForeignLang,
} from "./extraLangPhonetics.ts";
import {
  europeanTargetToArabicPhonetic,
  europeanTargetToLatinPhonetic,
  extractPureLatinTail,
  isLatinPhoneticLang,
  stripArabicCharsClean,
} from "../src/lib/latinPhoneticRules.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
const OXFORD_JSON_PATH = path.join(DATA_DIR, "oxford-5000.json");

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;
const ARABIC_DIACRITIC_RE = /[\u064B-\u065F\u0670]/g;
const IPA_CHAR_RE = /[əɛæɪʊɔʌɑɜʃʒθðŋɾɲʎːˈˌ]/;

const ARABIC_SCRIPT_UIS = new Set(["ar", "fa", "ur", "ckb", "ps", "sd", "ug"]);
const PERSO_ARABIC_UIS = new Set(["fa", "ur", "ckb", "ps"]);
const CHINESE_UIS = new Set(["zh", "zh-tw", "zh-hant", "yue"]);
const CYRILLIC_UIS = new Set(["ru", "uk", "bg", "sr", "kk"]);
const DEVANAGARI_UIS = new Set(["hi", "mr", "ne"]);

function lookupOwn(dict: Record<string, string>, key: string): string | undefined {
  return Object.hasOwn(dict, key) ? dict[key] : undefined;
}

export function getUiBaseCode(uiLang: string): string {
  const clean = (uiLang || "ar").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!clean) return "ar";
  if (clean === "zh-tw" || clean === "zh-hant") return "zh";
  if (clean === "en-gb" || clean === "en-uk") return "en";
  return clean.split("-")[0] || "ar";
}

export function isArabicUiScript(uiLang: string): boolean {
  const base = getUiBaseCode(uiLang);
  return ARABIC_SCRIPT_UIS.has(base);
}

// ---------- Oxford 5000 Real IPA Index (Lazy Cached) ----------
let oxfordIpaByWord: Map<string, string> | null = null;
let oxfordPronArByWord: Map<string, string> | null = null;

function ensureOxfordIndex() {
  if (oxfordIpaByWord) return;
  oxfordIpaByWord = new Map<string, string>();
  oxfordPronArByWord = new Map<string, string>();
  try {
    const raw = readJsonCompressed<{
      levels?: Array<{
        units?: Array<{
          words?: Array<{ target?: string; ipa?: string; pronAr?: string }>;
        }>;
      }>;
    }>(OXFORD_JSON_PATH);
    if (!raw) return;
    for (const lvl of raw.levels ?? []) {
      for (const unit of lvl.units ?? []) {
        for (const w of unit.words ?? []) {
          const key = (w.target || "").trim().toLowerCase();
          if (!key) continue;
          const ipa = (w.ipa || "").trim();
          const pronAr = (w.pronAr || "").trim();
          if (ipa && !oxfordIpaByWord.has(key)) oxfordIpaByWord.set(key, ipa);
          if (pronAr && !oxfordPronArByWord.has(key)) oxfordPronArByWord.set(key, pronAr);
        }
      }
    }
  } catch {
    // non-fatal
  }
}

// High-frequency core English IPA dictionary (fills gaps where Oxford A1/phrases omit IPA)
const CORE_EN_IPA: Record<string, string> = {
  a: "/ə/",
  an: "/æn/",
  the: "/ðə/",
  and: "/ænd/",
  or: "/ɔːr/",
  but: "/bʌt/",
  if: "/ɪf/",
  in: "/ɪn/",
  on: "/ɒn/",
  at: "/æt/",
  to: "/tuː/",
  for: "/fɔːr/",
  of: "/ʌv/",
  with: "/wɪð/",
  from: "/frɒm/",
  into: "/ˈɪntuː/",
  about: "/əˈbaʊt/",
  after: "/ˈɑːftər/",
  before: "/bɪˈfɔːr/",
  over: "/ˈoʊvər/",
  under: "/ˈʌndər/",
  here: "/hɪər/",
  there: "/ðeər/",
  where: "/weər/",
  when: "/wen/",
  why: "/waɪ/",
  what: "/wʌt/",
  which: "/wɪtʃ/",
  who: "/huː/",
  how: "/haʊ/",
  i: "/aɪ/",
  you: "/juː/",
  he: "/hiː/",
  she: "/ʃiː/",
  it: "/ɪt/",
  we: "/wiː/",
  they: "/ðeɪ/",
  me: "/miː/",
  him: "/hɪm/",
  her: "/hɜːr/",
  us: "/ʌs/",
  them: "/ðem/",
  my: "/maɪ/",
  your: "/jʊər/",
  his: "/hɪz/",
  our: "/aʊər/",
  their: "/ðeər/",
  this: "/ðɪs/",
  that: "/ðæt/",
  these: "/ðiːz/",
  those: "/ðoʊz/",
  is: "/ɪz/",
  am: "/æm/",
  are: "/ɑːr/",
  was: "/wʌz/",
  were: "/wɜːr/",
  be: "/biː/",
  been: "/bɪn/",
  have: "/hæv/",
  has: "/hæz/",
  had: "/hæd/",
  do: "/duː/",
  does: "/dʌz/",
  did: "/dɪd/",
  can: "/kæn/",
  could: "/kʊd/",
  will: "/wɪl/",
  would: "/wʊd/",
  should: "/ʃʊd/",
  may: "/meɪ/",
  might: "/maɪt/",
  must: "/mʌst/",
  hello: "/həˈloʊ/",
  hi: "/haɪ/",
  goodbye: "/ɡʊdˈbaɪ/",
  bye: "/baɪ/",
  please: "/pliːz/",
  thank: "/θæŋk/",
  thanks: "/θæŋks/",
  sorry: "/ˈsɒri/",
  yes: "/jes/",
  no: "/noʊ/",
  ok: "/oʊˈkeɪ/",
  okay: "/oʊˈkeɪ/",
  good: "/ɡʊd/",
  morning: "/ˈmɔːrnɪŋ/",
  afternoon: "/ˌɑːftərˈnuːn/",
  evening: "/ˈiːvnɪŋ/",
  night: "/naɪt/",
  day: "/deɪ/",
  today: "/təˈdeɪ/",
  tomorrow: "/təˈmɒroʊ/",
  yesterday: "/ˈjestərdeɪ/",
  time: "/taɪm/",
  year: "/jɪər/",
  water: "/ˈwɔːtər/",
  bread: "/bred/",
  food: "/fuːd/",
  coffee: "/ˈkɒfi/",
  tea: "/tiː/",
  milk: "/mɪlk/",
  house: "/haʊs/",
  home: "/hoʊm/",
  family: "/ˈfæməli/",
  friend: "/frend/",
  people: "/ˈpiːpəl/",
  person: "/ˈpɜːrsən/",
  man: "/mæn/",
  woman: "/ˈwʊmən/",
  child: "/tʃaɪld/",
  children: "/ˈtʃɪldrən/",
  name: "/neɪm/",
  work: "/wɜːrk/",
  job: "/dʒɒb/",
  school: "/skuːl/",
  book: "/bʊk/",
  city: "/ˈsɪti/",
  world: "/wɜːrld/",
  health: "/helθ/",
  music: "/ˈmjuːzɪk/",
  business: "/ˈbɪznəs/",
  information: "/ˌɪnfərˈmeɪʃən/",
  question: "/ˈkwestʃən/",
  answer: "/ˈɑːnsər/",
  number: "/ˈnʌmbər/",
  message: "/ˈmesɪdʒ/",
  date: "/deɪt/",
  list: "/lɪst/",
  top: "/tɒp/",
  back: "/bæk/",
  more: "/mɔːr/",
  most: "/moʊst/",
  some: "/sʌm/",
  many: "/ˈmeni/",
  much: "/mʌtʃ/",
  new: "/njuː/",
  old: "/oʊld/",
  big: "/bɪɡ/",
  small: "/smɔːl/",
  great: "/ɡreɪt/",
  happy: "/ˈhæpi/",
  smile: "/smaɪl/",
  help: "/help/",
  love: "/lʌv/",
  like: "/laɪk/",
  want: "/wɒnt/",
  need: "/niːd/",
  know: "/noʊ/",
  think: "/θɪŋk/",
  see: "/siː/",
  look: "/lʊk/",
  listen: "/ˈlɪsən/",
  speak: "/spiːk/",
  talk: "/tɔːk/",
  say: "/seɪ/",
  tell: "/tel/",
  read: "/riːd/",
  write: "/raɪt/",
  learn: "/lɜːrn/",
  study: "/ˈstʌdi/",
  go: "/ɡoʊ/",
  come: "/kʌm/",
  get: "/ɡet/",
  make: "/meɪk/",
  take: "/teɪk/",
  give: "/ɡɪv/",
  find: "/faɪnd/",
  buy: "/baɪ/",
  sleep: "/sliːp/",
  eat: "/iːt/",
  drink: "/drɪŋk/",
  walk: "/wɔːk/",
  run: "/rʌn/",
  open: "/ˈoʊpən/",
  close: "/kloʊz/",
  start: "/stɑːrt/",
  stop: "/stɒp/",
  first: "/fɜːrst/",
  just: "/dʒʌst/",
  now: "/naʊ/",
  also: "/ˈɔːlsoʊ/",
  than: "/ðæn/",
  then: "/ðen/",
  other: "/ˈʌðər/",
  free: "/friː/",
  one: "/wʌn/",
  two: "/tuː/",
  three: "/θriː/",
  four: "/fɔːr/",
  five: "/faɪv/",
  six: "/sɪks/",
  seven: "/ˈsevən/",
  eight: "/eɪt/",
  nine: "/naɪn/",
  ten: "/ten/",
  right: "/raɪt/",
  light: "/laɪt/",
  thought: "/θɔːt/",
  through: "/θruː/",
  though: "/ðoʊ/",
  enough: "/ɪˈnʌf/",
  because: "/bɪˈkɒz/",
  heart: "/hɑːrt/",
  blood: "/blʌd/",
  eye: "/aɪ/",
  add: "/æd/",
  post: "/poʊst/",
  mayo: "/ˈmeɪoʊ/",
  "i'm": "/aɪm/",
  "you're": "/jʊər/",
  "he's": "/hiːz/",
  "she's": "/ʃiːz/",
  "it's": "/ɪts/",
  "we're": "/wɪər/",
  "they're": "/ðeər/",
  "don't": "/doʊnt/",
  "doesn't": "/ˈdʌzənt/",
  "didn't": "/ˈdɪdənt/",
  "can't": "/kænt/",
  "won't": "/woʊnt/",
  "isn't": "/ˈɪzənt/",
  "aren't": "/ɑːrnt/",
  "let's": "/lets/",
  "that's": "/ðæts/",
  "what's": "/wʌts/",
};

export function lookupEnglishWordIpa(rawWord: string): string | null {
  ensureOxfordIndex();
  const clean = rawWord
    .trim()
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/^[^a-z']+|[^a-z']+$/g, "");
  if (!clean) return null;

  const direct = lookupOwn(CORE_EN_IPA, clean) || oxfordIpaByWord?.get(clean);
  if (direct) return direct;

  // Morphological stem inflection fallback using Oxford IPA
  if (clean.endsWith("'s") && clean.length > 3) {
    const stem = clean.slice(0, -2);
    const base = lookupOwn(CORE_EN_IPA, stem) || oxfordIpaByWord?.get(stem);
    if (base) return `${base.replace(/^\/|\/$/g, "")}z`;
  }
  if (clean.endsWith("ies") && clean.length > 4) {
    const stem = `${clean.slice(0, -3)}y`;
    const base = lookupOwn(CORE_EN_IPA, stem) || oxfordIpaByWord?.get(stem);
    if (base) return `${base.replace(/^\/|\/$/g, "")}z`;
  }
  if (clean.endsWith("ing") && clean.length > 5) {
    const stem = clean.slice(0, -3);
    const base =
      lookupOwn(CORE_EN_IPA, stem) ||
      lookupOwn(CORE_EN_IPA, `${stem}e`) ||
      oxfordIpaByWord?.get(stem) ||
      oxfordIpaByWord?.get(`${stem}e`);
    if (base) return `${base.replace(/^\/|\/$/g, "")}ɪŋ`;
  }
  if (clean.endsWith("ed") && clean.length > 4) {
    const stem = clean.slice(0, -2);
    const base =
      lookupOwn(CORE_EN_IPA, stem) ||
      lookupOwn(CORE_EN_IPA, `${stem}e`) ||
      oxfordIpaByWord?.get(stem) ||
      oxfordIpaByWord?.get(`${stem}e`);
    if (base) return `${base.replace(/^\/|\/$/g, "")}d`;
  }
  if (clean.endsWith("ly") && clean.length > 4) {
    const stem = clean.slice(0, -2);
    const base = lookupOwn(CORE_EN_IPA, stem) || oxfordIpaByWord?.get(stem);
    if (base) return `${base.replace(/^\/|\/$/g, "")}li`;
  }
  if (clean.endsWith("s") && clean.length > 3 && !clean.endsWith("ss")) {
    const stem = clean.slice(0, -1);
    const base = lookupOwn(CORE_EN_IPA, stem) || oxfordIpaByWord?.get(stem);
    if (base) return `${base.replace(/^\/|\/$/g, "")}z`;
  }

  return null;
}

// ---------- Fallback English Orthography -> Pseudo-IPA (for OOV words) ----------
function englishWordToPseudoIpa(rawWord: string): string {
  const clean = rawWord
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z]/g, "");
  if (!clean) return "";

  let s = clean;
  // Common multi-letter English phonics rules
  s = s
    .replace(/tion$/g, "ʃən")
    .replace(/sion$/g, "ʒən")
    .replace(/tious$/g, "ʃəs")
    .replace(/cious$/g, "ʃəs")
    .replace(/ture$/g, "tʃər")
    .replace(/sure$/g, "ʒər")
    .replace(/ous$/g, "əs")
    .replace(/ment$/g, "mənt")
    .replace(/ness$/g, "nəs")
    .replace(/able$/g, "əbəl")
    .replace(/ible$/g, "əbəl")
    .replace(/ing$/g, "ɪŋ")
    .replace(/ight/g, "aɪt")
    .replace(/eigh/g, "eɪ")
    .replace(/ough/g, "oʊ")
    .replace(/augh/g, "ɔː")
    .replace(/^kn(?=[aeiouy])/g, "n")
    .replace(/^wr(?=[aeiouy])/g, "r")
    .replace(/^wh/g, "w")
    .replace(/mb$/g, "m")
    .replace(/^gn(?=[aeiouy])/g, "n")
    .replace(/dge/g, "dʒ")
    .replace(/tch/g, "tʃ")
    .replace(/ph/g, "f")
    .replace(/sh/g, "ʃ")
    .replace(/ch/g, "tʃ")
    .replace(/th/g, "θ")
    .replace(/qu/g, "kw")
    .replace(/ck/g, "k")
    .replace(/ng/g, "ŋ")
    .replace(/oo/g, "uː")
    .replace(/ee/g, "iː")
    .replace(/ea/g, "iː")
    .replace(/ai|ay/g, "eɪ")
    .replace(/oi|oy/g, "ɔɪ")
    .replace(/au|aw/g, "ɔː")
    .replace(/ou|ow/g, "aʊ")
    .replace(/air|are$/g, "eər")
    .replace(/ear/g, "ɪər")
    .replace(/er|ir|ur/g, "ɜːr")
    .replace(/ar/g, "ɑːr")
    .replace(/or/g, "ɔːr")
    // Soft c/g before front vowels (including final silent -ce/-ge) before stripping silent e
    .replace(/c(?=[eiy])/g, "s")
    .replace(/g(?=[eiy])/g, "dʒ")
    // Split magic-e / open syllable before dropping silent e
    .replace(/a([bcdfghjklmnpqrstvwxzʃʒθðŋ])e$/g, "eɪ$1")
    .replace(/i([bcdfghjklmnpqrstvwxzʃʒθðŋ])e$/g, "aɪ$1")
    .replace(/o([bcdfghjklmnpqrstvwxzʃʒθðŋ])e$/g, "oʊ$1")
    .replace(/u([bcdfghjklmnpqrstvwxzʃʒθðŋ])e$/g, "juː$1")
    .replace(/([bcdfghjklmnpqrstvwxzʃʒθðŋ])e$/g, "$1")
    .replace(/c/g, "k")
    .replace(/g/g, "ɡ")
    .replace(/j/g, "dʒ")
    .replace(/x/g, "ks")
    .replace(/q/g, "k")
    .replace(/y(?=[aeiou])/g, "j")
    .replace(/y$/g, "i")
    .replace(/y/g, "ɪ")
    .replace(/a/g, "æ")
    .replace(/e/g, "e")
    .replace(/i/g, "ɪ")
    .replace(/o/g, "ɒ")
    .replace(/u/g, "ʌ")
    .replace(/([bdfgklmnprstvz])\1+/g, "$1");

  return s;
}

// ---------- Tokenizer for IPA strings ----------
const IPA_CONSONANTS = new Set([
  "p", "b", "t", "d", "k", "ɡ", "g", "f", "v", "θ", "ð", "s", "z", "ʃ", "ʒ", "h",
  "m", "n", "ŋ", "l", "r", "ɹ", "w", "j", "tʃ", "dʒ", "ʔ",
]);

function tokenizeIpa(rawIpa: string): string[] {
  const cleaned = (rawIpa || "")
    .replace(/^[/([]+|[)/\].,!?]+$/g, "")
    .replace(/[ˈˌ.ːˑ()]/g, (m) => (m === "ː" ? "ː" : ""))
    .replace(/g/g, "ɡ")
    .replace(/ɹ/g, "r")
    .trim();
  const tokens: string[] = [];
  const multi = [
    "tʃ", "dʒ",
    "eɪ", "aɪ", "ɔɪ", "aʊ", "əʊ", "oʊ", "ɪə", "eə", "ʊə",
    "iː", "ɑː", "ɔː", "uː", "ɜː", "ɝ", "ɚ",
    "juː",
  ];
  let i = 0;
  while (i < cleaned.length) {
    let matched = false;
    for (const seq of multi) {
      if (cleaned.startsWith(seq, i)) {
        tokens.push(seq);
        i += seq.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;
    const ch = cleaned[i];
    if (ch !== "ː" && ch !== " " && ch !== "-") {
      tokens.push(ch);
    } else if (ch === " " || ch === "-") {
      tokens.push(" ");
    }
    i++;
  }
  return tokens;
}

// ---------- High-Precision IPA -> Arabic with Full Harakat ----------
const IPA_CONS_AR: Record<string, string> = {
  p: "پ",
  b: "ب",
  t: "ت",
  d: "د",
  k: "ك",
  ɡ: "گ",
  f: "ف",
  v: "ڤ",
  θ: "ث",
  ð: "ذ",
  s: "س",
  z: "ز",
  ʃ: "ش",
  ʒ: "ژ",
  h: "هـ",
  m: "م",
  n: "ن",
  ŋ: "نگ",
  l: "ل",
  r: "ر",
  w: "و",
  j: "ي",
  tʃ: "تش",
  dʒ: "ج",
  ʔ: "أ",
};

function ipaWordToArabicWithHarakat(ipaWord: string): string {
  const toks = tokenizeIpa(ipaWord).filter((t) => t !== " ");
  if (!toks.length) return "";
  let out = "";

  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const isFirst = i === 0;
    const next = toks[i + 1];
    const prev = toks[i - 1];
    const isLast = i === toks.length - 1;

    const consAr = lookupOwn(IPA_CONS_AR, t);
    if (consAr) {
      let c = consAr;
      if (t === "h" && !isLast) c = "ه";
      out += c;
      // Add sukoon on consonant clusters or coda consonants before another consonant
      if (next && lookupOwn(IPA_CONS_AR, next) && t !== "ŋ" && t !== "tʃ" && t !== "dʒ") {
        out += "ْ";
      }
      continue;
    }

    // Vowels & diphthongs
    switch (t) {
      case "æ":
      case "a":
        out += isFirst ? "أَ" : "ا";
        break;
      case "ɑː":
      case "ɑ":
        out += isFirst ? "آ" : "ا";
        break;
      case "ʌ":
        out += isFirst ? "أَ" : isLast ? "ا" : "َ";
        break;
      case "ə":
        if (isFirst) out += "أَ";
        else if (isLast) out += "ا";
        else if (prev === "ɪ" || prev === "e") out += "ا";
        else out += "َ";
        break;
      case "e":
      case "ɛ":
        out += isFirst ? "إِ" : "ِ";
        break;
      case "ɪ":
        out += isFirst ? "إِ" : isLast ? "ي" : "ِ";
        break;
      case "iː":
      case "i":
        out += isFirst ? "إِي" : "ِي";
        break;
      case "ɒ":
      case "ɔ":
        out += isFirst ? "أُو" : "و";
        break;
      case "ɔː":
        out += isFirst ? "أُو" : "و";
        break;
      case "ʊ":
        out += isFirst ? "أُ" : "ُ";
        break;
      case "uː":
      case "u":
        out += isFirst ? "أُو" : "ُو";
        break;
      case "juː":
        out += "يُو";
        break;
      case "ɜː":
      case "ɝ":
        out += isFirst ? "إِرْ" : "ِرْ";
        break;
      case "ɚ":
        out += "َر";
        break;
      case "eɪ":
        out += isFirst ? "إِيْ" : "يْ";
        break;
      case "aɪ":
        out += isFirst ? "آيْ" : "ايْ";
        break;
      case "ɔɪ":
        out += isFirst ? "أُويْ" : "وْيْ";
        break;
      case "aʊ":
        out += isFirst ? "آوْ" : "اوْ";
        break;
      case "əʊ":
      case "oʊ":
        out += isFirst ? "أُو" : "ُو";
        break;
      case "ɪə":
        out += isFirst ? "إِير" : "ِير";
        break;
      case "eə":
        out += isFirst ? "إِير" : "ِير";
        break;
      case "ʊə":
        out += isFirst ? "أُور" : "ور";
        break;
      default:
        break;
    }
  }

  return out
    .replace(/هـ([َُِْايو])/g, "ه$1")
    .replace(/([^أإآ])\u064Eا/g, "$1ا")
    .replace(/\u0650ِي/g, "ي")
    .replace(/\u064Fُو/g, "و");
}

// ---------- High-Precision IPA -> Any UI Script ----------
function ipaWordToAzerbaijani(ipaWord: string): string {
  const toks = tokenizeIpa(ipaWord).filter((t) => t !== " ");
  let out = "";
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    switch (t) {
      case "p": out += "p"; break;
      case "b": out += "b"; break;
      case "t": out += "t"; break;
      case "d": out += "d"; break;
      case "k": out += "k"; break;
      case "ɡ": out += "q"; break;
      case "f": out += "f"; break;
      case "v": out += "v"; break;
      case "θ": out += "s"; break;
      case "ð": out += "z"; break;
      case "s": out += "s"; break;
      case "z": out += "z"; break;
      case "ʃ": out += "ş"; break;
      case "ʒ": out += "j"; break;
      case "h": out += "h"; break;
      case "m": out += "m"; break;
      case "n": out += "n"; break;
      case "ŋ": out += "nq"; break;
      case "l": out += "l"; break;
      case "r": out += "r"; break;
      case "w": out += "u"; break;
      case "j": out += "y"; break;
      case "tʃ": out += "ç"; break;
      case "dʒ": out += "c"; break;
      case "æ": out += "ə"; break;
      case "ɑː":
      case "ɑ":
      case "ʌ":
        out += "a"; break;
      case "ə": out += "ə"; break;
      case "e":
      case "ɛ":
        out += "e"; break;
      case "ɪ":
      case "iː":
      case "i":
        out += "i"; break;
      case "ɒ":
      case "ɔː":
      case "ɔ":
        out += "o"; break;
      case "ʊ":
      case "uː":
      case "u":
        out += "u"; break;
      case "juː": out += "yu"; break;
      case "ɜː":
      case "ɝ":
        out += "ör"; break;
      case "ɚ": out += "ər"; break;
      case "eɪ": out += "ey"; break;
      case "aɪ": out += "ay"; break;
      case "ɔɪ": out += "oy"; break;
      case "aʊ": out += "au"; break;
      case "əʊ":
      case "oʊ":
        out += "o"; break;
      case "ɪə": out += "ir"; break;
      case "eə": out += "er"; break;
      case "ʊə": out += "ur"; break;
      default: break;
    }
  }
  return out.replace(/(.)\1+/g, "$1");
}

function ipaWordToTurkish(ipaWord: string): string {
  const toks = tokenizeIpa(ipaWord).filter((t) => t !== " ");
  let out = "";
  for (const t of toks) {
    switch (t) {
      case "p": out += "p"; break;
      case "b": out += "b"; break;
      case "t": out += "t"; break;
      case "d": out += "d"; break;
      case "k": out += "k"; break;
      case "ɡ": out += "g"; break;
      case "f": out += "f"; break;
      case "v": out += "v"; break;
      case "θ": out += "s"; break;
      case "ð": out += "z"; break;
      case "s": out += "s"; break;
      case "z": out += "z"; break;
      case "ʃ": out += "ş"; break;
      case "ʒ": out += "j"; break;
      case "h": out += "h"; break;
      case "m": out += "m"; break;
      case "n": out += "n"; break;
      case "ŋ": out += "ng"; break;
      case "l": out += "l"; break;
      case "r": out += "r"; break;
      case "w": out += "v"; break;
      case "j": out += "y"; break;
      case "tʃ": out += "ç"; break;
      case "dʒ": out += "c"; break;
      case "æ":
      case "e":
      case "ɛ":
        out += "e"; break;
      case "ɑː":
      case "ɑ":
      case "ʌ":
        out += "a"; break;
      case "ə": out += "ı"; break;
      case "ɪ":
      case "iː":
      case "i":
        out += "i"; break;
      case "ɒ":
      case "ɔː":
      case "ɔ":
        out += "o"; break;
      case "ʊ":
      case "uː":
      case "u":
        out += "u"; break;
      case "juː": out += "yu"; break;
      case "ɜː":
      case "ɝ":
        out += "ör"; break;
      case "ɚ": out += "ır"; break;
      case "eɪ": out += "ey"; break;
      case "aɪ": out += "ay"; break;
      case "ɔɪ": out += "oy"; break;
      case "aʊ": out += "av"; break;
      case "əʊ":
      case "oʊ":
        out += "ov"; break;
      case "ɪə": out += "iyr"; break;
      case "eə": out += "eyr"; break;
      case "ʊə": out += "ur"; break;
      default: break;
    }
  }
  return out;
}

function ipaWordToLatinReadable(ipaWord: string, style: "zh_latin" | "en" | "fr" | "es" | "de" | "it" | "pt" = "en"): string {
  const toks = tokenizeIpa(ipaWord).filter((t) => t !== " ");
  let out = "";
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const isLast = i === toks.length - 1;
    switch (t) {
      case "p": out += "p"; break;
      case "b": out += "b"; break;
      case "t": out += "t"; break;
      case "d": out += "d"; break;
      case "k": out += "k"; break;
      case "ɡ": out += "g"; break;
      case "f": out += "f"; break;
      case "v": out += style === "de" ? "w" : "v"; break;
      case "θ": out += "th"; break;
      case "ð": out += style === "fr" ? "z" : style === "de" ? "s" : "dh"; break;
      case "s": out += "s"; break;
      case "z": out += style === "de" ? "s" : "z"; break;
      case "ʃ": out += style === "fr" || style === "pt" ? "ch" : style === "de" ? "sch" : style === "it" ? "sc" : "sh"; break;
      case "ʒ": out += style === "fr" || style === "pt" ? "j" : style === "de" ? "sch" : "zh"; break;
      case "h": out += "h"; break;
      case "m": out += "m"; break;
      case "n": out += "n"; break;
      case "ŋ": out += "ng"; break;
      case "l": out += "l"; break;
      case "r": out += "r"; break;
      case "w": out += style === "de" ? "u" : style === "fr" ? "ou" : "w"; break;
      case "j": out += style === "de" ? "j" : style === "it" ? "i" : "y"; break;
      case "tʃ": out += style === "fr" || style === "pt" ? "tch" : style === "de" ? "tsch" : "ch"; break;
      case "dʒ": out += style === "fr" ? "dj" : style === "de" ? "dsch" : "j"; break;
      case "æ": out += style === "de" ? "ä" : style === "fr" ? "è" : "a"; break;
      case "ɑː":
      case "ɑ":
        out += style === "es" || style === "it" || style === "fr" || style === "pt" ? "a" : "ah"; break;
      case "ʌ":
      case "ə":
        out += style === "de" ? "a" : style === "fr" ? "eu" : style === "es" || style === "it" ? "a" : "uh";
        break;
      case "e":
      case "ɛ":
        out += style === "de" || style === "es" || style === "it" ? "e" : style === "fr" ? "è" : "eh"; break;
      case "ɪ": out += isLast && style === "en" ? "ee" : "i"; break;
      case "iː":
      case "i":
        out += style === "de" ? "ih" : style === "fr" || style === "es" || style === "it" || style === "pt" ? "i" : "ee"; break;
      case "ɒ": out += "o"; break;
      case "ɔː":
      case "ɔ":
        out += style === "de" ? "oh" : style === "es" || style === "it" || style === "fr" || style === "pt" ? "o" : "aw"; break;
      case "ʊ": out += "u"; break;
      case "uː":
      case "u":
        out += style === "fr" ? "ou" : style === "es" || style === "it" || style === "pt" ? "u" : style === "de" ? "uh" : "oo"; break;
      case "juː": out += style === "de" ? "juh" : style === "fr" ? "iou" : "yoo"; break;
      case "ɜː":
      case "ɝ":
        out += style === "de" ? "ör" : "er"; break;
      case "ɚ": out += style === "de" ? "ör" : "er"; break;
      case "eɪ": out += style === "de" ? "ey" : style === "fr" ? "eï" : style === "es" || style === "pt" ? "ei" : "ay"; break;
      case "aɪ": out += style === "de" ? "ei" : style === "fr" ? "aï" : "ai"; break;
      case "ɔɪ": out += style === "de" ? "eu" : "oy"; break;
      case "aʊ": out += style === "de" || style === "es" || style === "pt" ? "au" : style === "fr" ? "aou" : "ow"; break;
      case "əʊ":
      case "oʊ":
        out += style === "de" ? "oh" : style === "fr" ? "o" : style === "es" || style === "pt" ? "ou" : "oh"; break;
      case "ɪə": out += style === "de" ? "ihr" : "eer"; break;
      case "eə": out += style === "de" ? "ehr" : "air"; break;
      case "ʊə": out += style === "de" ? "uhr" : "oor"; break;
      default: break;
    }
  }
  return out;
}

function ipaWordToCyrillic(ipaWord: string): string {
  const toks = tokenizeIpa(ipaWord).filter((t) => t !== " ");
  let out = "";
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const isLast = i === toks.length - 1;
    switch (t) {
      case "p": out += "п"; break;
      case "b": out += "б"; break;
      case "t": out += "т"; break;
      case "d": out += "д"; break;
      case "k": out += "к"; break;
      case "ɡ": out += "г"; break;
      case "f": out += "ф"; break;
      case "v": out += "в"; break;
      case "θ": out += "с"; break;
      case "ð": out += "з"; break;
      case "s": out += "с"; break;
      case "z": out += "з"; break;
      case "ʃ": out += "ш"; break;
      case "ʒ": out += "ж"; break;
      case "h": out += "х"; break;
      case "m": out += "м"; break;
      case "n": out += "н"; break;
      case "ŋ": out += "нг"; break;
      case "l": out += "л"; break;
      case "r": out += "р"; break;
      case "w": out += "у"; break;
      case "j": out += "й"; break;
      case "tʃ": out += "ч"; break;
      case "dʒ": out += "дж"; break;
      case "æ": out += "э"; break;
      case "ɑː":
      case "ɑ":
      case "ʌ":
        out += "а"; break;
      case "ə": out += isLast ? "а" : "э"; break;
      case "e":
      case "ɛ":
        out += "е"; break;
      case "ɪ":
      case "iː":
      case "i":
        out += "и"; break;
      case "ɒ":
      case "ɔː":
      case "ɔ":
        out += "о"; break;
      case "ʊ":
      case "uː":
      case "u":
        out += "у"; break;
      case "juː": out += "ю"; break;
      case "ɜː":
      case "ɝ":
        out += "ёр"; break;
      case "ɚ": out += "эр"; break;
      case "eɪ": out += "эй"; break;
      case "aɪ": out += "ай"; break;
      case "ɔɪ": out += "ой"; break;
      case "aʊ": out += "ау"; break;
      case "əʊ":
      case "oʊ":
        out += "оу"; break;
      case "ɪə": out += "иа"; break;
      case "eə": out += "эа"; break;
      case "ʊə": out += "уа"; break;
      default: break;
    }
  }
  return out;
}

function ipaWordToKatakana(ipaWord: string): string {
  const toks = tokenizeIpa(ipaWord).filter((t) => t !== " ");
  if (!toks.length) return "";
  const vowMap: Record<string, string[]> = {
    a: ["ア", "カ", "ガ", "サ", "ザ", "タ", "ダ", "ナ", "ハ", "バ", "パ", "マ", "ヤ", "ラ", "ワ", "シャ", "ジャ", "チャ", "ファ", "ヴァ", "サ", "ザ", "ンガ"],
    i: ["イ", "キ", "ギ", "シ", "ジ", "チ", "ディ", "ニ", "ヒ", "ビ", "ピ", "ミ", "イ", "リ", "ウィ", "シ", "ジ", "チ", "フィ", "ヴィ", "シ", "ジ", "ンギ"],
    u: ["ウ", "ク", "グ", "ス", "ズ", "トゥ", "ドゥ", "ヌ", "フ", "ブ", "プ", "ム", "ユ", "ル", "ウ", "シュ", "ジュ", "チュ", "フ", "ヴ", "ス", "ズ", "ング"],
    e: ["エ", "ケ", "ゲ", "セ", "ゼ", "テ", "デ", "ネ", "ヘ", "ベ", "ペ", "メ", "イェ", "レ", "ウェ", "シェ", "ジェ", "チェ", "フェ", "ヴェ", "セ", "ゼ", "ンゲ"],
    o: ["オ", "コ", "ゴ", "ソ", "ゾ", "ト", "ド", "ノ", "ホ", "ボ", "ポ", "モ", "ヨ", "ロ", "ウォ", "ショ", "ジョ", "チョ", "フォ", "ヴォ", "ソ", "ゾ", "ンゴ"],
  };
  const consIdx: Record<string, number> = {
    k: 1, ɡ: 2, s: 3, z: 4, t: 5, d: 6, n: 7, h: 8, b: 9, p: 10, m: 11, j: 12, r: 13, w: 14,
    ʃ: 15, ʒ: 16, dʒ: 16, tʃ: 17, f: 18, v: 19, θ: 20, ð: 21, ŋ: 22, l: 13,
  };
  const codaMap: Record<string, string> = {
    k: "ク", ɡ: "グ", s: "ス", z: "ズ", t: "ト", d: "ド", n: "ン", h: "ハ", b: "ブ", p: "プ", m: "ム",
    r: "ー", l: "ル", ʃ: "シュ", ʒ: "ジュ", dʒ: "ジ", tʃ: "チ", f: "フ", v: "ヴ", θ: "ス", ð: "ズ", ŋ: "ング",
  };
  const vowelToBase = (v: string): string | null => {
    switch (v) {
      case "æ": case "a": case "ɑː": case "ɑ": case "ʌ": case "ə": return "a";
      case "ɪ": case "iː": case "i": return "i";
      case "ʊ": case "uː": case "u": return "u";
      case "e": case "ɛ": return "e";
      case "ɒ": case "ɔː": case "ɔ": return "o";
      default: return null;
    }
  };
  const diphToKata = (v: string): string | null => {
    switch (v) {
      case "eɪ": return "ei";
      case "aɪ": return "ai";
      case "ɔɪ": return "oi";
      case "aʊ": return "au";
      case "əʊ": case "oʊ": return "oo";
      case "ɪə": return "ia";
      case "eə": return "ea";
      case "ʊə": return "ua";
      case "juː": return "yuu";
      case "ɜː": case "ɝ": return "aa";
      case "ɚ": return "aa";
      default: return null;
    }
  };

  let out = "";
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const next = toks[i + 1];
    if (consIdx[t] !== undefined) {
      const ci = consIdx[t];
      if (t === "n" && (!next || consIdx[next] !== undefined)) {
        out += "ン";
        continue;
      }
      if (next === "juː") {
        const yMap: Record<string, string> = {
          k: "キュ", ɡ: "ギュ", n: "ニュ", h: "ヒュ", b: "ビュ", p: "ピュ", m: "ミュ", r: "リュ", l: "リュ", f: "フュ", v: "ヴュ", t: "チュ", d: "デュ", s: "シュ", z: "ジュ",
        };
        out += (yMap[t] || `${codaMap[t] ?? ""}ユ`) + "ー";
        i++;
        continue;
      }
      if (next && vowelToBase(next)) {
        const vb = vowelToBase(next)!;
        const isLong = next === "iː" || next === "uː" || next === "ɑː" || next === "ɔː";
        out += vowMap[vb][ci] + (isLong ? "ー" : "");
        i++;
        continue;
      }
      if (next && diphToKata(next)) {
        const d = diphToKata(next)!;
        if (d === "ei") out += vowMap.e[ci] + "イ";
        else if (d === "ai") out += vowMap.a[ci] + "イ";
        else if (d === "oi") out += vowMap.o[ci] + "イ";
        else if (d === "au") out += vowMap.a[ci] + "ウ";
        else if (d === "oo") out += vowMap.o[ci] + "ー";
        else if (d === "ia") out += vowMap.i[ci] + "ア";
        else if (d === "ea") out += vowMap.e[ci] + "ア";
        else if (d === "ua") out += vowMap.u[ci] + "ア";
        else if (d === "aa") out += vowMap.a[ci] + "ー";
        i++;
        continue;
      }
      out += codaMap[t] ?? "";
      continue;
    }
    const vb = vowelToBase(t);
    if (vb) {
      const isLong = t === "iː" || t === "uː" || t === "ɑː" || t === "ɔː";
      out += vowMap[vb][0] + (isLong ? "ー" : "");
      continue;
    }
    const d = diphToKata(t);
    if (d) {
      if (d === "ei") out += "エイ";
      else if (d === "ai") out += "アイ";
      else if (d === "oi") out += "オイ";
      else if (d === "au") out += "アウ";
      else if (d === "oo") out += "オー";
      else if (d === "ia") out += "イア";
      else if (d === "ea") out += "エア";
      else if (d === "ua") out += "ウア";
      else if (d === "yuu") out += "ユー";
      else if (d === "aa") out += "アー";
    }
  }
  return out.replace(/ーー+/g, "ー");
}

function latinSimpleToKatakana(raw: string): string {
  const s = (raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/sh/g, "S")
    .replace(/ch/g, "C")
    .replace(/zh/g, "Z")
    .replace(/ng/g, "N")
    .replace(/tt/g, "t")
    .replace(/pp/g, "p")
    .replace(/kk/g, "k")
    .replace(/ss/g, "s")
    .replace(/yeo/g, "yo")
    .replace(/yae/g, "ye")
    .replace(/eo/g, "o")
    .replace(/eu/g, "u")
    .replace(/oo/g, "u")
    .replace(/ee/g, "i")
    .replace(/ou/g, "o")
    .replace(/ah/g, "a")
    .replace(/oh/g, "o")
    .replace(/eh/g, "e")
    .replace(/ey|ay/g, "ei")
    .replace(/ai/g, "ai")
    .replace(/aw/g, "o")
    .replace(/oy/g, "oi")
    .replace(/th/g, "s")
    .replace(/dh/g, "z")
    .replace(/ph/g, "f")
    .replace(/kh/g, "h");
  const rows: Record<string, Record<string, string>> = {
    "": { a: "ア", i: "イ", u: "ウ", e: "エ", o: "オ" },
    k: { a: "カ", i: "キ", u: "ク", e: "ケ", o: "コ" },
    g: { a: "ガ", i: "ギ", u: "グ", e: "ゲ", o: "ゴ" },
    s: { a: "サ", i: "シ", u: "ス", e: "セ", o: "ソ" },
    z: { a: "ザ", i: "ジ", u: "ズ", e: "ゼ", o: "ゾ" },
    t: { a: "タ", i: "ティ", u: "トゥ", e: "テ", o: "ト" },
    d: { a: "ダ", i: "ディ", u: "ドゥ", e: "デ", o: "ド" },
    n: { a: "ナ", i: "ニ", u: "ヌ", e: "ネ", o: "ノ" },
    h: { a: "ハ", i: "ヒ", u: "フ", e: "ヘ", o: "ホ" },
    b: { a: "バ", i: "ビ", u: "ブ", e: "ベ", o: "ボ" },
    p: { a: "パ", i: "ピ", u: "プ", e: "ペ", o: "ポ" },
    m: { a: "マ", i: "ミ", u: "ム", e: "メ", o: "モ" },
    y: { a: "ヤ", i: "イ", u: "ユ", e: "イェ", o: "ヨ" },
    r: { a: "ラ", i: "リ", u: "ル", e: "レ", o: "ロ" },
    l: { a: "ラ", i: "リ", u: "ル", e: "レ", o: "ロ" },
    w: { a: "ワ", i: "ウィ", u: "ウ", e: "ウェ", o: "ウォ" },
    f: { a: "ファ", i: "フィ", u: "フ", e: "フェ", o: "フォ" },
    v: { a: "ヴァ", i: "ヴィ", u: "ヴ", e: "ヴェ", o: "ヴォ" },
    j: { a: "ジャ", i: "ジ", u: "ジュ", e: "ジェ", o: "ジョ" },
    S: { a: "シャ", i: "シ", u: "シュ", e: "シェ", o: "ショ" },
    C: { a: "チャ", i: "チ", u: "チュ", e: "チェ", o: "チョ" },
    Z: { a: "ジャ", i: "ジ", u: "ジュ", e: "ジェ", o: "ジョ" },
  };
  const tailMap: Record<string, string> = {
    k: "ク", g: "グ", s: "ス", z: "ズ", t: "ト", d: "ド", n: "ン", N: "ン", h: "フ", b: "ブ", p: "プ",
    m: "ム", r: "ル", l: "ル", w: "ウ", f: "フ", v: "ヴ", j: "ジ", y: "イ", S: "シュ", C: "チ", Z: "ジュ", q: "ク", x: "クス", c: "ク",
  };
  let out = "";
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === "-" || ch === " " || /[.,!?'"()¡¿؟،؛]/.test(ch)) {
      if (ch === " " || /[.,!?؟]/.test(ch)) out += ch;
      i++;
      continue;
    }
    const row = rows[ch] || (ch === "c" ? rows.k : ch === "q" ? rows.k : undefined);
    const next = s[i + 1];
    if (row && next && "aeiou".includes(next)) {
      out += row[next];
      i += 2;
      continue;
    }
    if ("aeiou".includes(ch)) {
      out += rows[""][ch];
      i++;
      continue;
    }
    out += tailMap[ch] ?? ch;
    i++;
  }
  return out.replace(/\s+/g, " ").trim();
}

export function ipaToPhoneticForUi(rawIpa: string, uiLang: string): string {
  const cleanIpa = (typeof rawIpa === "string" ? rawIpa : "").trim();
  if (!cleanIpa) return "";
  const base = getUiBaseCode(uiLang);

  // Preserve word boundaries across multi-word IPA phrases
  const parts = cleanIpa
    .replace(/^[/([]+|[)/\]]+$/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "";

  const mapped = parts.map((part) => {
    if (ARABIC_SCRIPT_UIS.has(base)) {
      return ipaWordToArabicWithHarakat(part);
    }
    if (base === "ja") {
      return ipaWordToKatakana(part);
    }
    if (base === "az") {
      return ipaWordToAzerbaijani(part);
    }
    if (base === "tr") {
      return ipaWordToTurkish(part);
    }
    if (CYRILLIC_UIS.has(base)) {
      return ipaWordToCyrillic(part);
    }
    const style =
      base === "zh" || base === "yue"
        ? "zh_latin"
        : base === "fr" || base === "es" || base === "de" || base === "it" || base === "pt"
          ? base
          : "en";
    return ipaWordToLatinReadable(part, style);
  });

  return mapped.filter(Boolean).join(" ").trim();
}

// ---------- Vocalized Arabic Guide & Cross-Script Transliteration ----------
const VOCALIZED_ARABIC_DICT: Record<string, string> = {
  مرحبا: "مَرْحَبًا",
  مرحباً: "مَرْحَبًا",
  اهلا: "أَهْلًا",
  أهلا: "أَهْلًا",
  أهلاً: "أَهْلًا",
  شكرا: "شُكْرًا",
  شكراً: "شُكْرًا",
  عفوا: "عَفْوًا",
  عفواً: "عَفْوًا",
  نعم: "نَعَمْ",
  لا: "لَا",
  من: "مِنْ",
  فضلك: "فَضْلِكَ",
  ماء: "مَاءٌ",
  خبز: "خُبْزٌ",
  كتاب: "كِتَابٌ",
  بيت: "بَيْتٌ",
  منزل: "مَنْزِلٌ",
  عائلة: "عَائِلَةٌ",
  صديق: "صَدِيقٌ",
  صباح: "صَبَاحُ",
  الخير: "الْخَيْرِ",
  مساء: "مَسَاءُ",
  النور: "النُّورِ",
  سعيد: "سَعِيدٌ",
  جيد: "جَيِّدٌ",
  كبير: "كَبِيرٌ",
  صغير: "صَغِيرٌ",
  جديد: "جَدِيدٌ",
  قديم: "قَدِيمٌ",
  عمل: "عَمَلٌ",
  مدرسة: "مَدْرَسَةٌ",
  مدينة: "مَدِينَةٌ",
  يوم: "يَوْمٌ",
  سنة: "سَنَةٌ",
  وقت: "وَقْتٌ",
  اسم: "اسْمٌ",
  كيف: "كَيْفَ",
  حالك: "حَالُكَ",
  بخير: "بِخَيْرٍ",
  السلام: "السَّلَامُ",
  عليكم: "عَلَيْكُمْ",
  أنا: "أَنَا",
  انا: "أَنَا",
  أنت: "أَنْتَ",
  انت: "أَنْتَ",
  هو: "هُوَ",
  هي: "هِيَ",
  نحن: "نَحْنُ",
  هذا: "هَذَا",
  هذه: "هَذِهِ",
};

const AR_LATIN_OVERRIDES: Record<string, { latin: string; az: string; cyr: string }> = {
  مرحبا: { latin: "marhaban", az: "mərhəbən", cyr: "мархабан" },
  مرحباً: { latin: "marhaban", az: "mərhəbən", cyr: "мархабан" },
  اهلا: { latin: "ahlan", az: "əhlən", cyr: "ахлан" },
  أهلا: { latin: "ahlan", az: "əhlən", cyr: "ахлан" },
  أهلاً: { latin: "ahlan", az: "əhlən", cyr: "ахлан" },
  شكرا: { latin: "shukran", az: "şükrən", cyr: "шукран" },
  شكراً: { latin: "shukran", az: "şükrən", cyr: "шукран" },
  عفوا: { latin: "afwan", az: "əfvən", cyr: "афуан" },
  عفواً: { latin: "afwan", az: "əfvən", cyr: "афуан" },
  نعم: { latin: "na'am", az: "nəəm", cyr: "наам" },
  لا: { latin: "la", az: "la", cyr: "ля" },
  كتاب: { latin: "kitab", az: "kitab", cyr: "китаб" },
  ماء: { latin: "ma'", az: "ma", cyr: "ма" },
  بيت: { latin: "bayt", az: "beyt", cyr: "байт" },
  منزل: { latin: "manzil", az: "mənzil", cyr: "манзиль" },
  صديق: { latin: "sadiq", az: "sədiq", cyr: "садик" },
  عائلة: { latin: "a'ila", az: "ailə", cyr: "аиля" },
  صباح: { latin: "sabah", az: "səbah", cyr: "сабах" },
  الخير: { latin: "al-khayr", az: "əl-xeyr", cyr: "аль-хайр" },
  مساء: { latin: "masa'", az: "məsa", cyr: "маса" },
  كيف: { latin: "kayfa", az: "keyfə", cyr: "кайфа" },
  حالك: { latin: "haluka", az: "halukə", cyr: "халюка" },
  بخير: { latin: "bi-khayr", az: "bi-xeyr", cyr: "би-хайр" },
  السلام: { latin: "as-salam", az: "əs-səlam", cyr: "ас-салям" },
  عليكم: { latin: "alaykum", az: "əleykum", cyr: "алейкум" },
  انا: { latin: "ana", az: "əna", cyr: "ана" },
  أنا: { latin: "ana", az: "əna", cyr: "ана" },
  انت: { latin: "anta", az: "əntə", cyr: "анта" },
  أنت: { latin: "anta", az: "əntə", cyr: "анта" },
  هو: { latin: "huwa", az: "huvə", cyr: "хува" },
  هي: { latin: "hiya", az: "hiyə", cyr: "хия" },
  نحن: { latin: "nahnu", az: "nəhnu", cyr: "нахну" },
  هذا: { latin: "hadha", az: "həza", cyr: "хаза" },
  هذه: { latin: "hadhihi", az: "həzihi", cyr: "хазихи" },
  سعيد: { latin: "sa'id", az: "səid", cyr: "саид" },
  جيد: { latin: "jayyid", az: "ceyyid", cyr: "джайид" },
  مدينة: { latin: "madina", az: "mədinə", cyr: "мадина" },
  مدرسة: { latin: "madrasa", az: "mədrəsə", cyr: "мадраса" },
  اليوم: { latin: "alyawm", az: "əlyəum", cyr: "аль-йаум" },
  يوم: { latin: "yawm", az: "yəum", cyr: "йаум" },
};

function vocalizeArabicText(raw: string): string {
  const words = (raw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  return words
    .map((tok) => {
      const m = tok.match(/^([^\u0600-\u06FF]*)([\u0600-\u06FF]+)([^\u0600-\u06FF]*)$/);
      if (!m) return tok;
      const [, pre, core, post] = m;
      // If caller already supplied diacritics on core, trust & preserve it
      if (ARABIC_DIACRITIC_RE.test(core)) return tok;
      const stripped = core.replace(ARABIC_DIACRITIC_RE, "");
      const voc = lookupOwn(VOCALIZED_ARABIC_DICT, stripped);
      if (voc) {
        return `${pre}${voc}${post}`;
      }
      // Subtle readable vocalization for common prefixes/suffixes (الـ, ة)
      let v = stripped;
      if (v.startsWith("ال") && v.length > 3) {
        v = `الْ${v.slice(2)}`;
      }
      if (v.endsWith("ة") && v.length > 2) {
        v = `${v.slice(0, -1)}َة`;
      }
      return `${pre}${v}${post}`;
    })
    .join(" ");
}

function transliterateArabicForUi(rawArabic: string, uiLang: string): string {
  const base = getUiBaseCode(uiLang);
  if (ARABIC_SCRIPT_UIS.has(base)) {
    return vocalizeArabicText(rawArabic);
  }

  const words = (rawArabic || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";

  const charToLat: Record<string, string> = {
    ا: "a", أ: "a", إ: "i", آ: "aa", ٱ: "a",
    ب: "b", ت: "t", ث: "th", ج: "j", ح: "h", خ: "kh",
    د: "d", ذ: "dh", ر: "r", ز: "z", س: "s", ش: "sh",
    ص: "s", ض: "d", ط: "t", ظ: "z", ع: "a", غ: "gh",
    ف: "f", ق: "q", ك: "k", ل: "l", م: "m", ن: "n",
    ه: "h", ة: "a", و: "u", ي: "i", ى: "a", ء: "'",
    ئ: "y", ؤ: "w",
    "\u064E": "a", "\u064F": "u", "\u0650": "i",
    "\u064B": "an", "\u064C": "un", "\u064D": "in",
    "\u0652": "",
  };

  const charToAz: Record<string, string> = {
    ...charToLat,
    ث: "s",
    ج: "c",
    خ: "x",
    ذ: "z",
    ش: "ş",
    غ: "ğ",
    ع: "ə",
    "\u064E": "ə",
    "\u064B": "ən",
  };

  return words
    .map((tok) => {
      const m = tok.match(/^([^\u0621-\u064A\u064B-\u065F\u0671-\u06D3]*)([\u0621-\u064A\u064B-\u065F\u0671-\u06D3]+)([^\u0621-\u064A\u064B-\u065F\u0671-\u06D3]*)$/);
      if (!m) return tok;
      const [, pre, core, post] = m;
      const bare = core.replace(ARABIC_DIACRITIC_RE, "");
      const ov = AR_LATIN_OVERRIDES[core] || AR_LATIN_OVERRIDES[bare];
      if (ov) {
        if (base === "az") return `${pre}${ov.az}${post}`;
        if (CYRILLIC_UIS.has(base)) return `${pre}${ov.cyr}${post}`;
        return `${pre}${ov.latin}${post}`;
      }
      const sourceText = VOCALIZED_ARABIC_DICT[bare] || core;
      const tbl = base === "az" ? charToAz : charToLat;
      let out = "";
      const chars = [...sourceText];
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        if (ch === "\u0651") {
          const prev = out[out.length - 1];
          if (prev && !/[aeiouə]/i.test(prev)) out += prev;
          continue;
        }
        const mapped = tbl[ch] ?? ch;
        out += mapped;
        // If bare Arabic consonant has no explicit haraka and next char is also a consonant, insert short neutral vowel
        const next = chars[i + 1];
        const isCurCons = Boolean(tbl[ch] && !/[\u064B-\u065Fاأإآوىي]/.test(ch));
        const hasHaraka = Boolean(next && /[\u064B-\u065Fاأإآوىي]/.test(next));
        if (isCurCons && next && !hasHaraka && i < chars.length - 2) {
          out += base === "az" ? "ə" : "a";
        }
      }
      out = out.replace(/(a|e|i|u|ə)\1+/g, "$1");
      if (CYRILLIC_UIS.has(base)) {
        return `${pre}${latinSimpleToCyrillic(out)}${post}`;
      }
      return `${pre}${out}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- Simple Latin/Pinyin -> Target UI Script Converters ----------
function latinSimpleToCyrillic(raw: string): string {
  return (raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/shch/g, "щ")
    .replace(/zh/g, "ж")
    .replace(/ch/g, "ч")
    .replace(/sh/g, "ш")
    .replace(/kh/g, "х")
    .replace(/th/g, "с")
    .replace(/dh/g, "з")
    .replace(/ah(?![aeiouy])/g, "а")
    .replace(/eh(?![aeiouy])/g, "е")
    .replace(/oh(?![aeiouy])/g, "о")
    .replace(/uh(?![aeiouy])/g, "а")
    .replace(/ng/g, "нг")
    .replace(/ts/g, "ц")
    .replace(/yu/g, "ю")
    .replace(/ya/g, "я")
    .replace(/yeo/g, "ё")
    .replace(/yae/g, "е")
    .replace(/ye/g, "е")
    .replace(/yo/g, "ё")
    .replace(/eo/g, "о")
    .replace(/eu/g, "ы")
    .replace(/oo/g, "у")
    .replace(/ee/g, "и")
    .replace(/ş/g, "ш")
    .replace(/ç/g, "ч")
    .replace(/ğ/g, "г")
    .replace(/ə/g, "э")
    .replace(/ö/g, "ё")
    .replace(/ü/g, "ю")
    .replace(/a/g, "а")
    .replace(/b/g, "б")
    .replace(/c/g, "дж")
    .replace(/d/g, "д")
    .replace(/e/g, "е")
    .replace(/f/g, "ф")
    .replace(/g/g, "г")
    .replace(/h/g, "х")
    .replace(/i/g, "и")
    .replace(/j/g, "ж")
    .replace(/k/g, "к")
    .replace(/l/g, "л")
    .replace(/m/g, "м")
    .replace(/n/g, "н")
    .replace(/o/g, "о")
    .replace(/p/g, "п")
    .replace(/q/g, "к")
    .replace(/r/g, "р")
    .replace(/s/g, "с")
    .replace(/t/g, "т")
    .replace(/u/g, "у")
    .replace(/v/g, "в")
    .replace(/w/g, "у")
    .replace(/x/g, "кс")
    .replace(/y/g, "й")
    .replace(/z/g, "з");
}

function latinPhoneticToAzerbaijani(rawLatin: string): string {
  const s = (rawLatin || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return s
    .replace(/sh/g, "ş")
    .replace(/ch/g, "ç")
    .replace(/zh/g, "j")
    .replace(/kh/g, "x")
    .replace(/gh/g, "ğ")
    .replace(/th/g, "s")
    .replace(/dh/g, "z")
    .replace(/ng/g, "nq")
    .replace(/oo/g, "u")
    .replace(/ee/g, "i")
    .replace(/uh/g, "ə")
    .replace(/ah/g, "a")
    .replace(/oh/g, "o")
    .replace(/ae/g, "ə")
    .replace(/j/g, "c")
    .replace(/w/g, "u")
    .replace(/g/g, "q")
    .replace(/q/g, "q")
    .replace(/x/g, "ş");
}

function pinyinToAzerbaijani(rawPinyin: string): string {
  const base = (rawPinyin || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return base
    .replace(/\bzh/g, "c")
    .replace(/\bch/g, "ç")
    .replace(/\bsh/g, "ş")
    .replace(/\bj/g, "c")
    .replace(/\bq/g, "ç")
    .replace(/\bx/g, "ş")
    .replace(/ng\b/g, "nq")
    .replace(/h/g, "x")
    .replace(/v/g, "ü");
}

// ---------- Fallback Rule-Based English -> Arabic with Full Harakat ----------
export function englishWordToAccurateArabic(rawWord: string): string {
  const clean = rawWord
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z]/g, "");
  if (!clean) return "";

  const ipa = lookupEnglishWordIpa(clean);
  if (ipa) {
    const ar = ipaWordToArabicWithHarakat(ipa);
    if (ar) return ar;
  }

  const pseudoIpa = englishWordToPseudoIpa(clean);
  const ar = ipaWordToArabicWithHarakat(pseudoIpa);
  return ar || clean;
}

export function englishTextToAccurateArabic(text: string): string {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  return words
    .map((tok) => {
      const m = tok.match(/^([^A-Za-z']*)([A-Za-z']+)([^A-Za-z']*)$/);
      if (!m) return tok;
      const [, pre, core, post] = m;
      const ar = englishWordToAccurateArabic(core);
      return `${pre}${ar || core}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function englishTextToPhoneticForUi(
  text: string,
  uiLang: string,
  ipaHint?: string,
): string {
  const cleanText = (text || "").trim();
  const base = getUiBaseCode(uiLang);

  // If explicit IPA hint is supplied and valid, convert directly!
  if (ipaHint && IPA_CHAR_RE.test(ipaHint)) {
    const fromHint = ipaToPhoneticForUi(ipaHint, uiLang);
    if (fromHint) return fromHint;
  }

  if (!cleanText) return "";

  const words = cleanText.split(/\s+/).filter(Boolean);
  const result = words.map((tok) => {
    const m = tok.match(/^([^A-Za-z']*)([A-Za-z']+)([^A-Za-z']*)$/);
    if (!m) return tok;
    const [, pre, core, post] = m;
    const ipa = lookupEnglishWordIpa(core) || `/${englishWordToPseudoIpa(core)}/`;
    const conv = ipaToPhoneticForUi(ipa, base);
    return `${pre}${conv || core}${post}`;
  });

  return result.join(" ").replace(/\s+/g, " ").trim();
}

// ---------- Non-Arabic Azerbaijani -> Accurate Arabic with Harakat ----------
export function azerbaijaniTextToAccurateArabic(azRaw: string): string {
  const overrides: Record<string, string> = {
    mən: "مَنْ",
    sən: "سَنْ",
    o: "أُو",
    biz: "بِيزْ",
    siz: "سِيزْ",
    onlar: "أُونْلَارْ",
    və: "ڤَ",
    bəli: "بَلِي",
    xeyr: "خَيْرْ",
    salam: "سَلَامْ",
    sağ: "سَاغْ",
    olun: "أُولُونْ",
    su: "سُو",
    yaxşı: "يَاخْشِى",
    gözəl: "گُوزَلْ",
    təşəkkür: "تَشَكُّرْ",
    təşəkkürlər: "تَشَكُّرْلَرْ",
    sabahınız: "سَبَاحِنِيزْ",
    xeyir: "خَيْرْ",
    necəsiniz: "نِجَسِينِيزْ",
  };
  const words = (azRaw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  return words
    .map((tok) => {
      const m = tok.match(/^([^A-Za-zƏəŞşÇçĞğÖöÜüIı']*)([A-Za-zƏəŞşÇçĞğÖöÜüIı']+)([^A-Za-zƏəŞşÇçĞğÖöÜüIı']*)$/);
      if (!m) return tok;
      const [, pre, core, post] = m;
      const lower = core
        .replace(/İ/g, "i")
        .replace(/I/g, "ı")
        .toLowerCase();
      const azOver = lookupOwn(overrides, lower);
      if (azOver) return `${pre}${azOver}${post}`;

      let out = "";
      for (let i = 0; i < lower.length; i++) {
        const ch = lower[i];
        const isFirst = i === 0;
        switch (ch) {
          case "ə": out += isFirst ? "أَ" : "َ"; break;
          case "a": out += isFirst ? "آ" : "ا"; break;
          case "e": out += isFirst ? "إِ" : "ِ"; break;
          case "i": out += isFirst ? "إِي" : "ي"; break;
          case "ı": out += isFirst ? "إِ" : "ِ"; break;
          case "o": out += isFirst ? "أُو" : "و"; break;
          case "ö": out += isFirst ? "أُو" : "و"; break;
          case "u": out += isFirst ? "أُو" : "و"; break;
          case "ü": out += isFirst ? "أُو" : "و"; break;
          case "b": out += "ب"; break;
          case "c": out += "ج"; break;
          case "ç": out += "تش"; break;
          case "d": out += "د"; break;
          case "f": out += "ف"; break;
          case "g": out += "گ"; break;
          case "ğ": out += "غ"; break;
          case "h": out += "هـ"; break;
          case "x": out += "خ"; break;
          case "j": out += "ژ"; break;
          case "k": out += "ك"; break;
          case "q": out += "گ"; break;
          case "l": out += "ل"; break;
          case "m": out += "م"; break;
          case "n": out += "ن"; break;
          case "p": out += "پ"; break;
          case "r": out += "ر"; break;
          case "s": out += "س"; break;
          case "ş": out += "ش"; break;
          case "t": out += "ت"; break;
          case "v": out += "ڤ"; break;
          case "y": out += "ي"; break;
          case "z": out += "ز"; break;
          default: out += ch; break;
        }
      }
      return `${pre}${out}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- Japanese / Korean / Chinese Helpers ----------
function hangulToRomajiLocal(text: string): string {
  return hangulToRomaji(text);
}

// ---------- Unified Public Resolver ----------
export interface ResolvePhoneticOptions {
  rawPron: string;
  targetText: string;
  learningLang: string;
  uiLang: string;
  ipaHint?: string;
}

function adaptNeutralLatinPhoneticToUi(rawLat: string, uiBase: string): string {
  const clean = (rawLat || "").trim();
  if (!clean) return "";
  if (uiBase === "ja") return latinSimpleToKatakana(clean);
  if (uiBase === "az") return latinPhoneticToAzerbaijani(clean);
  if (CYRILLIC_UIS.has(uiBase)) return latinSimpleToCyrillic(clean);
  switch (uiBase) {
    case "de":
      return clean
        .replace(/sh/gi, "\uE001")
        .replace(/zh/gi, "\uE002")
        .replace(/ch/gi, "\uE003")
        .replace(/\uE001/g, "sch")
        .replace(/\uE002/g, "dsch")
        .replace(/\uE003/g, "tsch")
        .replace(/oo/gi, "u")
        .replace(/ee/gi, "ih")
        .replace(/eye/gi, "ei")
        .replace(/oy/gi, "eu");
    case "fr":
      return clean
        .replace(/ch/gi, "\uE001")
        .replace(/sh/gi, "\uE002")
        .replace(/zh/gi, "j")
        .replace(/\uE001/g, "tch")
        .replace(/\uE002/g, "ch")
        .replace(/oo/gi, "ou")
        .replace(/ee/gi, "i")
        .replace(/eye/gi, "aï");
    case "es":
      return clean
        .replace(/oo/gi, "u")
        .replace(/ee/gi, "i")
        .replace(/kh/gi, "j")
        .replace(/zh/gi, "y")
        .replace(/eye/gi, "ai");
    case "it":
      return clean
        .replace(/oo/gi, "u")
        .replace(/ee/gi, "i")
        .replace(/sh/gi, "sc")
        .replace(/zh/gi, "g")
        .replace(/eye/gi, "ai");
    case "pt":
      return clean
        .replace(/ch/gi, "tch")
        .replace(/sh/gi, "ch")
        .replace(/zh/gi, "j")
        .replace(/oo/gi, "u")
        .replace(/ee/gi, "i");
    case "tr":
      return clean
        .replace(/sh/gi, "ş")
        .replace(/ch/gi, "ç")
        .replace(/zh/gi, "j")
        .replace(/kh/gi, "h")
        .replace(/oo/gi, "u")
        .replace(/ee/gi, "i")
        .replace(/uh/gi, "ı")
        .replace(/oe/gi, "ö")
        .replace(/ue/gi, "ü");
    default:
      return clean;
  }
}

export function resolvePhoneticForUiLang(opts: ResolvePhoneticOptions): string {
  const uiBase = getUiBaseCode(opts.uiLang);
  const lBase = (opts.learningLang || "en").trim().toLowerCase().split("-")[0];
  const rawClean = (opts.rawPron || "").trim();
  const targetClean = (opts.targetText || "").trim();
  const ipaHint = (opts.ipaHint || "").trim();
  const arabicUi = isArabicUiScript(uiBase);
  const forceLatinOnly = isLatinPhoneticLang(opts.learningLang || lBase); // zh, yue, ja, ko only
  const effectiveUi = arabicUi && forceLatinOnly ? "en" : uiBase;

  const finalizeLatin = (val: string): string => {
    const clean = (val || "").trim();
    if (!forceLatinOnly) return clean;
    if (!clean) return "";
    if (!ARABIC_CHAR_RE.test(clean)) return clean;
    const tail = extractPureLatinTail(clean);
    if (tail) return tail;
    return stripArabicCharsClean(clean);
  };

  // Case A: User selected Arabic (or Perso-Arabic) UI — ALL languages EXCEPT CJK (zh/yue/ja/ko) use Arabic script
  if (arabicUi && !forceLatinOnly) {
    // 1. Learning Arabic -> vocalized Arabic
    if (lBase === "ar" && targetClean && ARABIC_CHAR_RE.test(targetClean)) {
      return vocalizeArabicText(targetClean);
    }

    // 2. Learning Persian / Urdu / Pashto
    if ((lBase === "fa" || lBase === "ur" || lBase === "ps") && targetClean) {
      if (rawClean && rawClean !== targetClean && !IPA_CHAR_RE.test(rawClean)) {
        return rawClean;
      }
      const computed = formatPhonetic(lBase as SupportedForeignLang, targetClean, "");
      if (computed) return computed;
    }

    // 3. Preserve valid Arabic pronunciation already present in rawPron (e.g., words.json, sentences.json, oxford-5000.json)
    if (
      rawClean &&
      ARABIC_CHAR_RE.test(rawClean) &&
      !IPA_CHAR_RE.test(rawClean) &&
      rawClean !== targetClean
    ) {
      let cleanAr = rawClean;
      if (cleanAr.includes(" — ")) {
        const head = cleanAr.split(" — ")[0]?.trim();
        if (head && ARABIC_CHAR_RE.test(head)) cleanAr = head;
      }
      const parenEnd = /\s*\(([^()]+)\)\s*$/.exec(cleanAr);
      if (parenEnd?.[1] && !ARABIC_CHAR_RE.test(parenEnd[1]) && /[a-zA-Z]/.test(parenEnd[1])) {
        const without = cleanAr.slice(0, parenEnd.index).trim();
        if (without && ARABIC_CHAR_RE.test(without)) cleanAr = without;
      }
      return cleanAr;
    }

    // 4. Learning English (US/UK) or Nigerian Pidgin when rawPron is missing or non-Arabic
    if (lBase === "en" || lBase === "pcm") {
      if (ipaHint) {
        const fromIpa = ipaToPhoneticForUi(ipaHint, uiBase);
        if (fromIpa && ARABIC_CHAR_RE.test(fromIpa)) return fromIpa;
      }
      if (lBase === "pcm" && targetClean) {
        const pcmAr = toArabicStoryPronLineExtra("pcm", targetClean);
        if (pcmAr && ARABIC_CHAR_RE.test(pcmAr)) return pcmAr;
      }
      if (targetClean) {
        const enAr = englishTextToAccurateArabic(targetClean);
        if (enAr && ARABIC_CHAR_RE.test(enAr)) return enAr;
      }
    }

    // 5. Extra languages (pt, id, vi, sw, tl, nl, sv, pl, ro, ms, no, da, fi, cs, hu, az, uz, zu, so, af, sq, sk, hr, hi, uk, ru, el, etc.)
    if (targetClean) {
      const latinHint = rawClean && !ARABIC_CHAR_RE.test(rawClean) ? rawClean : "";
      if (lBase === "ru" || EXTRA_FOREIGN_LANG_SET.has(lBase)) {
        if (EXTRA_FOREIGN_LANG_SET.has(lBase)) {
          const extraAr = toArabicStoryPronLineExtra(lBase as ExtraForeignLang, targetClean);
          if (extraAr && ARABIC_CHAR_RE.test(extraAr)) return extraAr;
        }
        const computedAr = formatPhonetic(lBase as SupportedForeignLang, targetClean, latinHint);
        if (computedAr && ARABIC_CHAR_RE.test(computedAr)) return computedAr;
      }

      // 6. Core European Latin-script targets (fr, es, de, it, tr) -> crisp Arabic script
      const euroAr = europeanTargetToArabicPhonetic(lBase, targetClean);
      if (euroAr && ARABIC_CHAR_RE.test(euroAr)) return euroAr;
    }

    if (ipaHint) {
      const fromIpa = ipaToPhoneticForUi(ipaHint, uiBase);
      if (fromIpa) return fromIpa;
    }
    if (rawClean && /[a-zA-Z]/.test(rawClean) && !ARABIC_CHAR_RE.test(rawClean)) {
      return europeanTargetToArabicPhonetic(lBase, rawClean) || englishTextToAccurateArabic(rawClean);
    }
    return rawClean || targetClean;
  }

  // Case B: Non-Arabic UI OR CJK (zh, yue, ja, ko) — adapt phonetics to the selected UI language script/rules

  // 1. Learning Mandarin Chinese -> Tone-marked Latin Pinyin (or Az / Cyrillic if non-Arabic UI is az/ru)
  if (lBase === "zh" && targetClean) {
    try {
      const py = pinyin(targetClean, { toneType: "symbol" }).replace(/\s+/g, " ").trim();
      if (py && !ARABIC_CHAR_RE.test(py)) {
        if (effectiveUi === "az") return pinyinToAzerbaijani(py);
        if (CYRILLIC_UIS.has(effectiveUi)) return latinSimpleToCyrillic(py.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
        return finalizeLatin(py);
      }
    } catch {
      // fall through
    }
  }

  // 2. Learning Cantonese -> Pure Latin Jyutping
  if (lBase === "yue" && (targetClean || rawClean)) {
    const tail = extractPureLatinTail(rawClean);
    const cleanExisting =
      tail ||
      (rawClean &&
      !ARABIC_CHAR_RE.test(rawClean) &&
      !/[\u4e00-\u9fff]/.test(rawClean)
        ? rawClean
        : "");
    const jyut = cleanExisting || (targetClean ? toLatinPhoneticExtra("yue", targetClean) : "");
    if (jyut && !ARABIC_CHAR_RE.test(jyut)) {
      if (effectiveUi === "az") return latinPhoneticToAzerbaijani(jyut);
      if (CYRILLIC_UIS.has(effectiveUi)) return latinSimpleToCyrillic(jyut);
      return finalizeLatin(jyut);
    }
  }

  // 3. Learning English (US/UK/Pidgin)
  if (lBase === "en" || lBase === "pcm") {
    const cleanSource = targetClean || rawClean;
    const effectiveIpa =
      ipaHint ||
      (IPA_CHAR_RE.test(rawClean) ? rawClean : "") ||
      lookupEnglishWordIpa(cleanSource);

    const adapted = englishTextToPhoneticForUi(cleanSource, effectiveUi, effectiveIpa || undefined);
    if (adapted) return finalizeLatin(adapted);
  }

  // 4. Learning Arabic -> transliterate Arabic accurately into target UI script (Az: "mərhəbən", En/De/Fr: "marhaban", Ru: "мархабан", Ja: Katakana)
  if (lBase === "ar" && targetClean && ARABIC_CHAR_RE.test(targetClean)) {
    const tr = transliterateArabicForUi(targetClean, effectiveUi);
    return effectiveUi === "ja" ? latinSimpleToKatakana(tr) : tr;
  }

  // 5. Learning Persian -> Latin / Az / Cyrillic
  if (lBase === "fa" && targetClean) {
    const faLat = persianToPron(targetClean).replace(/[\u0600-\u06FF]/g, "").replace(/\s+/g, " ").trim();
    if (faLat) {
      return adaptNeutralLatinPhoneticToUi(faLat, effectiveUi);
    }
  }

  // 6. Learning Japanese -> Pure Romaji
  if (lBase === "ja" && (targetClean || rawClean)) {
    if (effectiveUi === "ja") return "";
    const tail = extractPureLatinTail(rawClean);
    const rawRomaji =
      tail ||
      (rawClean &&
      !ARABIC_CHAR_RE.test(rawClean) &&
      !/[\u3040-\u30ff\u4e00-\u9faf]/.test(rawClean)
        ? rawClean
        : "");
    try {
      const converted = targetClean && !/[\u4e00-\u9faf]/.test(targetClean)
        ? wanakana.toRomaji(targetClean).replace(/\s+/g, " ").trim()
        : "";
      const rm = rawRomaji || converted;
      if (rm && !/[\u4e00-\u9faf\u0600-\u06FF]/.test(rm)) {
        if (effectiveUi === "az") return latinPhoneticToAzerbaijani(rm);
        if (CYRILLIC_UIS.has(effectiveUi)) return latinSimpleToCyrillic(rm);
        return finalizeLatin(rm);
      }
    } catch {
      if (rawRomaji) return finalizeLatin(rawRomaji);
    }
  }

  // 7. Learning Korean -> Pure Romaji
  if (lBase === "ko" && targetClean) {
    if (effectiveUi === "ko") return "";
    const rm = hangulToRomajiLocal(targetClean);
    if (rm && !ARABIC_CHAR_RE.test(rm)) {
      if (effectiveUi === "ja") return latinSimpleToKatakana(rm);
      if (effectiveUi === "az") return latinPhoneticToAzerbaijani(rm);
      if (CYRILLIC_UIS.has(effectiveUi)) return latinSimpleToCyrillic(rm);
      return finalizeLatin(rm);
    }
  }

  // 8. Learning Cyrillic/Greek/Indic/SE-Asian languages
  if (lBase === "ru" || lBase === "uk" || lBase === "kk" || lBase === "sr" || lBase === "bg") {
    if (CYRILLIC_UIS.has(effectiveUi) && targetClean) return targetClean;
    const ext = toLatinPhoneticExtra(lBase, targetClean);
    const lat = ext || cyrillicToLatinSimple(targetClean);
    if (lat && !ARABIC_CHAR_RE.test(lat)) {
      return adaptNeutralLatinPhoneticToUi(lat, effectiveUi);
    }
  }

  const extraLat = toLatinPhoneticExtra(lBase, targetClean);
  if (extraLat && !ARABIC_CHAR_RE.test(extraLat)) {
    return finalizeLatin(adaptNeutralLatinPhoneticToUi(extraLat, effectiveUi));
  }

  // 9. European / Latin-script targets (fr, es, de, it, tr, pt, nl, pl, sv, no, da, fi, cs, sk, hr, hu, ro, sq, af, id, ms, vi, tl, sw, zu, so, uz, az)
  if (targetClean) {
    const euroLat = europeanTargetToLatinPhonetic(lBase, targetClean);
    if (euroLat) {
      return finalizeLatin(adaptNeutralLatinPhoneticToUi(euroLat, effectiveUi));
    }
  }

  // 10. Extract romanized tail if rawPron has "عربي (latin)"
  if (rawClean && ARABIC_CHAR_RE.test(rawClean)) {
    const tail = extractPureLatinTail(rawClean);
    if (tail) {
      return finalizeLatin(adaptNeutralLatinPhoneticToUi(tail, effectiveUi));
    }
  }

  // Fallback for other Latin targets when rawPron was Latin or IPA
  if (rawClean && !ARABIC_CHAR_RE.test(rawClean)) {
    if (IPA_CHAR_RE.test(rawClean)) {
      const converted = ipaToPhoneticForUi(rawClean, effectiveUi);
      if (converted) return finalizeLatin(converted);
    }
    return finalizeLatin(adaptNeutralLatinPhoneticToUi(rawClean, effectiveUi));
  }

  if (targetClean && /[a-zA-ZÀ-ÿ]/.test(targetClean)) {
    const lat = targetClean
      .replace(/ç/gi, "ch")
      .replace(/ş/gi, "sh")
      .replace(/ğ/gi, "")
      .replace(/ñ/gi, "ny")
      .replace(/ß/g, "ss");
    return finalizeLatin(adaptNeutralLatinPhoneticToUi(lat, effectiveUi));
  }

  return "";
}

function cyrillicToLatinSimple(raw: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "ye", ё: "yo", ж: "zh",
    з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
    п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts",
    ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  let out = "";
  for (const ch of raw || "") {
    const low = ch.toLowerCase();
    const rep = map[low];
    out += rep !== undefined ? (ch !== low && rep ? rep[0].toUpperCase() + rep.slice(1) : rep) : ch;
  }
  return out.replace(/\s+/g, " ").trim();
}

export function isChineseUi(uiLang: string): boolean {
  return CHINESE_UIS.has(getUiBaseCode(uiLang));
}

export function isAzerbaijaniUi(uiLang: string): boolean {
  return getUiBaseCode(uiLang) === "az";
}

export function describeUiPhoneticRuleForAi(
  uiLang: string,
  learningLang?: string,
): {
  uiCode: string;
  uiName: string;
  feedbackLangRule: string;
  phoneticFieldRule: string;
} {
  const base = getUiBaseCode(uiLang);
  const forceLatinTarget = Boolean(learningLang && isLatinPhoneticLang(learningLang));
  const NAMES: Record<string, string> = {
    ar: "Arabic",
    en: "English",
    zh: "Chinese (Simplified/Traditional)",
    yue: "Cantonese / Chinese",
    az: "Azerbaijani",
    tr: "Turkish",
    ru: "Russian",
    uk: "Ukrainian",
    bg: "Bulgarian",
    sr: "Serbian",
    kk: "Kazakh",
    fr: "French",
    es: "Spanish",
    de: "German",
    it: "Italian",
    pt: "Portuguese",
    fa: "Persian",
    ur: "Urdu",
    ckb: "Central Kurdish (Sorani)",
    ps: "Pashto",
    ja: "Japanese",
    ko: "Korean",
    hi: "Hindi",
    mr: "Marathi",
    ne: "Nepali",
    id: "Indonesian",
    ms: "Malay",
    vi: "Vietnamese",
    uz: "Uzbek",
    pl: "Polish",
    nl: "Dutch",
    sv: "Swedish",
    el: "Greek",
    ro: "Romanian",
    th: "Thai",
  };
  const uiName =
    lookupOwn(NAMES, base) ||
    (PERSO_ARABIC_UIS.has(base) ? "Persian/Urdu" : DEVANAGARI_UIS.has(base) ? "Hindi" : base.toUpperCase());

  if (base === "ar") {
    if (forceLatinTarget) {
      return {
        uiCode: base,
        uiName: "Arabic",
        feedbackLangRule: "Write all explanations, feedback, meanings, and tips in clear, natural Arabic.",
        phoneticFieldRule:
          "CRITICAL PHONETIC FORMAT: NEVER write Arabic script characters in `phoneticArabic` / `phoneticAr`! Since the target language uses Latin or Romanized phonetics, ALWAYS write phonetic guides in 100% pure Latin script (tone-marked Pinyin like 'nǐ hǎo' for Mandarin, Jyutping like 'nei5 hou2' for Cantonese, Romaji like 'arigatou' for Japanese/Korean, or clean readable Latin respelling like 'huh-loh / boh-koo / thawt' for English/European/Latin-script languages). ZERO Arabic letters in phonetic fields.",
      };
    }
    return {
      uiCode: base,
      uiName: "Arabic",
      feedbackLangRule: "Write all explanations, feedback, and tips in clear, natural Arabic.",
      phoneticFieldRule:
        "Write `phoneticArabic` / `phoneticAr` as 100% accurate Arabic phonetic spelling WITH full vowel diacritics/harakat (ـَ ـُ ـِ ـْ ـّ) and accurate non-Arabic sounds (پ for /p/, ڤ for /v/, گ for /g/, ژ for /ʒ/, تش for /tʃ/, ث for /θ/, ذ for /ð/, ش for /ʃ/). Example: Hello -> هَلُو / Family -> فَامَلِي / Morning -> مُورْنِنگ.",
    };
  }
  if (CHINESE_UIS.has(base)) {
    return {
      uiCode: base,
      uiName: "Chinese",
      feedbackLangRule: "Write all explanations, tutor feedback, meanings, and tips in natural Simplified Chinese (简体中文).",
      phoneticFieldRule:
        "CRITICAL PHONETIC FORMAT: Write `phoneticArabic` / `phoneticAr` ONLY in clean, reader-friendly LATIN script (tone-marked Pinyin for Mandarin, Jyutping for Cantonese, clean Latin phonetic respelling like 'heh-loh / fa-muh-lee' for English/other languages). NEVER put Arabic script characters in phonetic fields.",
    };
  }
  if (base === "az") {
    return {
      uiCode: base,
      uiName: "Azerbaijani",
      feedbackLangRule: "Write all explanations, tutor feedback, meanings, and tips in natural, friendly Azerbaijani (Azərbaycan dili).",
      phoneticFieldRule:
        "CRITICAL PHONETIC FORMAT: Write `phoneticArabic` / `phoneticAr` in authentic Azerbaijani phonetic orthography using Azerbaijani letters (ə, ş, ç, ğ, x, j, ö, ü, ı, q, c). Examples: 'Hello' -> 'həlo', 'Thank you' -> 'sənk yu', 'Family' -> 'fəməli', 'Good morning' -> 'qud morninq'. NEVER put Arabic script in phonetic fields.",
    };
  }
  if (base === "tr") {
    return {
      uiCode: base,
      uiName: "Turkish",
      feedbackLangRule: "Write all explanations, tutor feedback, meanings, and tips in natural Turkish.",
      phoneticFieldRule:
        "CRITICAL PHONETIC FORMAT: Write `phoneticArabic` / `phoneticAr` in authentic Turkish phonetic spelling (using ş, ç, ö, ü, ı, c, j). Example: 'Hello' -> 'helo', 'Thank you' -> 'senk yu'. NEVER put Arabic script in phonetic fields.",
    };
  }
  if (CYRILLIC_UIS.has(base)) {
    return {
      uiCode: base,
      uiName,
      feedbackLangRule: `Write all explanations, tutor feedback, meanings, and tips in natural ${uiName}.`,
      phoneticFieldRule: `CRITICAL PHONETIC FORMAT: Write phonetic fields in clean, natural ${uiName} Cyrillic phonetic respelling (e.g., Hello -> хэллоу). NEVER use Arabic script.`,
    };
  }
  if (PERSO_ARABIC_UIS.has(base)) {
    if (forceLatinTarget) {
      return {
        uiCode: base,
        uiName,
        feedbackLangRule: `Write all explanations, tutor feedback, meanings, and tips in natural ${uiName}.`,
        phoneticFieldRule:
          "CRITICAL PHONETIC FORMAT: ALWAYS write phonetic guides in 100% pure Latin script (Pinyin/Jyutping/Romaji or clean Latin phonetic respelling). NEVER use Arabic/Perso-Arabic characters in phonetic fields.",
      };
    }
    return {
      uiCode: base,
      uiName,
      feedbackLangRule: `Write all explanations, tutor feedback, meanings, and tips in natural ${uiName}.`,
      phoneticFieldRule: `Write phonetic fields in clear ${uiName} script using پ، چ، ژ، گ and full vowel cues.`,
    };
  }
  return {
    uiCode: base,
    uiName,
    feedbackLangRule: `Write all explanations, tutor feedback, meanings, and tips in clear, natural ${uiName}.`,
    phoneticFieldRule: `CRITICAL PHONETIC FORMAT: Write \`phoneticArabic\` / \`phoneticAr\` as clean, readable phonetic spelling suited for ${uiName} speakers (using ${uiName} Latin/native phonetics, never Arabic script unless ${uiName} uses Arabic script).`,
  };
}
