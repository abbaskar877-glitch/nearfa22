import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJsonCompressed } from "./compressedFs.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CATALOG_PATH = path.join(__dirname, "specialtiesExpansionCatalog.json");
const TARGET_COUNT = 5000;

export interface ExpandedSpecialtyMeta {
  id: string;
  domain:
    | "medical"
    | "engineering"
    | "tech"
    | "business"
    | "sciences"
    | "law"
    | "arts"
    | "hospitality"
    | "humanities"
    | "trades";
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  categories: string[];
  wordCount: number;
  sentenceCount: number;
  totalCount: number;
}

export interface ExpandedSpecialtyCatalogEntry {
  meta: ExpandedSpecialtyMeta;
  terms: Array<[string, string, number, number]>;
  directSentences: Array<[string, string, number, number]>;
}

export type ExpandedMedicalTuple = [string, string, string, number, number];

export interface ExpandedSpecialtyBucket {
  meta: ExpandedSpecialtyMeta;
  words: ExpandedMedicalTuple[];
  sentences: ExpandedMedicalTuple[];
}

const COMMON_PRON = new Map<string, string>([
  ["the", "ذَ"],
  ["a", "أَ"],
  ["an", "أن"],
  ["is", "إز"],
  ["are", "آر"],
  ["was", "ووز"],
  ["in", "إن"],
  ["on", "أون"],
  ["at", "أت"],
  ["to", "تو"],
  ["for", "فور"],
  ["of", "أوڤ"],
  ["with", "وِذ"],
  ["and", "أند"],
  ["or", "أور"],
  ["from", "فروم"],
  ["by", "باي"],
  ["must", "ماست"],
  ["be", "بي"],
  ["before", "بيفور"],
  ["during", "ديورينگ"],
  ["after", "آفتر"],
  ["hotel", "هوتيل"],
  ["guest", "گيست"],
  ["room", "روم"],
  ["math", "ماث"],
  ["matrix", "ماتريكس"],
  ["cyber", "سايبر"],
  ["security", "سكيوريتي"],
  ["network", "نتوورك"],
  ["veterinary", "ڤيتريناري"],
  ["animal", "أنيمال"],
  ["patient", "بيشنت"],
  ["system", "سيستم"],
  ["protocol", "بروتوكول"],
  ["analysis", "أناليسيس"],
  ["report", "ريبورت"],
  ["quality", "كواليتي"],
  ["standard", "ستاندرد"],
  ["clinical", "كلينيكال"],
  ["cloud", "كلاود"],
  ["server", "سيرفر"],
  ["data", "داتا"],
  ["model", "موديل"],
  ["design", "ديزاين"],
  ["audit", "أوديت"],
  ["policy", "بوليسي"],
]);

function wordToArabicPron(rawWord: string): string {
  const clean = rawWord.replace(/[^a-zA-Z0-9-]/g, "");
  if (!clean) return "";
  const lower = clean.toLowerCase();
  const known = COMMON_PRON.get(lower);
  if (known) return known;
  if (lower.includes("-")) {
    return lower
      .split("-")
      .map((p) => wordToArabicPron(p))
      .filter(Boolean)
      .join(" ");
  }
  if (lower.endsWith("s") && lower.length > 4 && !lower.endsWith("ss")) {
    const base = lower.slice(0, -1);
    const baseKnown = COMMON_PRON.get(base);
    if (baseKnown) return `${baseKnown}ز`;
  }

  const w = lower
    .replace(/^kn/, "ن")
    .replace(/^wr/, "ر")
    .replace(/tion$/, "شن")
    .replace(/sion$/, "جن")
    .replace(/ment$/, "منت")
    .replace(/ness$/, "نس")
    .replace(/able$/, "يبل")
    .replace(/ing$/, "ينگ")
    .replace(/ology$/, "ولوجي");

  const digraphs: Array<[string, string]> = [
    ["sch", "سك"],
    ["tch", "تش"],
    ["ph", "ف"],
    ["sh", "ش"],
    ["ch", "تش"],
    ["th", "ث"],
    ["wh", "و"],
    ["qu", "كو"],
    ["ck", "ك"],
    ["ng", "نگ"],
    ["oo", "و"],
    ["ee", "ي"],
    ["ea", "ي"],
    ["ai", "اي"],
    ["ay", "اي"],
    ["oa", "و"],
    ["ou", "او"],
    ["ow", "او"],
  ];

  let out = "";
  let i = 0;
  while (i < w.length) {
    const ch = w[i];
    if (/[\u0600-\u06FF]/.test(ch)) {
      out += ch;
      i++;
      continue;
    }
    let matched = false;
    for (const [dg, ar] of digraphs) {
      if (w.startsWith(dg, i)) {
        out += ar;
        i += dg.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;
    const next = w[i + 1] ?? "";
    if (ch === "c") out += /[eiy]/.test(next) ? "س" : "ك";
    else if (ch === "g") out += /[eiy]/.test(next) ? "ج" : "گ";
    else if (ch === "a") out += i === 0 ? "أ" : "ا";
    else if (ch === "e") out += i === w.length - 1 ? "" : "ي";
    else if (ch === "i") out += "ي";
    else if (ch === "o") out += "و";
    else if (ch === "u") out += "و";
    else if (ch === "y") out += "ي";
    else if (ch === "p") out += "ب";
    else if (ch === "b") out += "ب";
    else if (ch === "t") out += "ت";
    else if (ch === "d") out += "د";
    else if (ch === "f") out += "ف";
    else if (ch === "v") out += "ڤ";
    else if (ch === "k" || ch === "q") out += "ك";
    else if (ch === "l") out += "ل";
    else if (ch === "m") out += "م";
    else if (ch === "n") out += "ن";
    else if (ch === "r") out += "ر";
    else if (ch === "s") out += "س";
    else if (ch === "z") out += "ز";
    else if (ch === "h") out += "هـ";
    else if (ch === "j") out += "ج";
    else if (ch === "w") out += "و";
    else if (ch === "x") out += "كس";
    else if (/[0-9]/.test(ch)) out += ch;
    i++;
  }
  return out;
}

function toArabicPron(text: string): string {
  return text
    .split(/\s+/)
    .map((tok) => wordToArabicPron(tok))
    .filter(Boolean)
    .join(" ");
}

const MODIFIERS: Array<[string, string, number]> = [
  ["advanced", "متقدم", 2],
  ["automated", "مؤتمت", 2],
  ["digital", "رقمي", 1],
  ["standardized", "معياري", 2],
  ["integrated", "متكامل", 2],
  ["operational", "تشغيلي", 2],
  ["strategic", "استراتيجي", 2],
  ["continuous", "مستمر", 2],
  ["comprehensive", "شامل", 2],
  ["practical", "عملي", 2],
  ["real-time", "بالزمن الحقيقي", 2],
  ["predictive", "تنبؤي", 3],
  ["verified", "مُتحقَّق منه", 2],
  ["sustainable", "مستدام", 2],
  ["precision", "دقيق", 2],
  ["regulated", "مضبوط بالمعايير", 3],
  ["diagnostic", "تشخيصي", 2],
  ["preventive", "وقائي", 2],
];

const ACTIONS: Array<[string, string, number]> = [
  ["planning", "التخطيط", 1],
  ["assessment", "التقييم", 2],
  ["optimization", "التحسين", 3],
  ["monitoring", "المراقبة", 2],
  ["auditing", "التدقيق", 2],
  ["implementation", "التنفيذ", 2],
  ["verification", "التحقق", 2],
  ["documentation", "التوثيق", 1],
  ["simulation", "المحاكاة", 3],
  ["reporting", "إعداد التقارير", 1],
  ["calibration", "المعايرة", 3],
  ["risk analysis", "تحليل المخاطر", 2],
  ["quality control", "ضبط الجودة", 2],
  ["compliance review", "مراجعة الامتثال", 3],
  ["troubleshooting", "معالجة المشكلات", 2],
  ["evaluation", "الفحص والتقويم", 2],
];

const CONTEXTS: Array<[string, string, number]> = [
  ["approved according to global standards", "معتمد وفق المعايير العالمية", 2],
  ["documented in the official register", "موثق في السجل الرسمي", 2],
  ["reviewed during periodic inspection", "مراجع خلال الفحص الدوري", 2],
  ["verified before final approval", "مُتحقَّق منه قبل الاعتماد النهائي", 2],
  ["updated to maximize efficiency", "مُحدّث لرفع الكفاءة", 1],
  ["monitored continuously for anomalies", "مُراقب باستمرار لرصد أي خلل", 2],
  ["validated with empirical results", "مثبت بالنتائج العملية", 3],
  ["aligned with safety guidelines", "متوافق مع إرشادات السلامة", 2],
  ["checked for accuracy and reliability", "مفحوص لضمان الدقة والموثوقية", 2],
  ["scheduled for routine follow-up", "مجدول للمتابعة الدورية", 1],
  ["evaluated by the lead specialist", "مُقيّم من الاختصاصي المسؤول", 2],
  ["recorded with exact timestamp", "مسجل بالوقت والتفاصيل الدقيقة", 2],
];

let catalogByIdCache: Map<string, ExpandedSpecialtyCatalogEntry> | null = null;

function getCatalogMap(): Map<string, ExpandedSpecialtyCatalogEntry> {
  if (catalogByIdCache) return catalogByIdCache;
  const list = readJsonCompressed<ExpandedSpecialtyCatalogEntry[]>(CATALOG_PATH);
  if (!list) {
    catalogByIdCache = new Map();
    return catalogByIdCache;
  }
  catalogByIdCache = new Map(list.map((entry) => [entry.meta.id, entry]));
  return catalogByIdCache;
}

export function getExpandedSpecialtyMetas(): ExpandedSpecialtyMeta[] {
  return Array.from(getCatalogMap().values()).map((entry) => entry.meta);
}

export function buildExpandedSpecialtyBucket(id: string): ExpandedSpecialtyBucket | null {
  const spec = getCatalogMap().get(id);
  if (!spec) return null;

  const words: ExpandedMedicalTuple[] = [];
  const sentences: ExpandedMedicalTuple[] = [];
  const seenW = new Set<string>();
  const seenS = new Set<string>();

  const addW = (en: string, ar: string, lvl: number, cat: number): boolean => {
    const k = en.trim();
    const l = k.toLowerCase();
    if (!k || seenW.has(l)) return false;
    seenW.add(l);
    words.push([k, toArabicPron(k), ar.trim(), Math.min(5, Math.max(0, lvl)), cat]);
    return true;
  };

  const addS = (en: string, ar: string, lvl: number, cat: number): boolean => {
    const k = en.trim();
    const l = k.toLowerCase();
    if (!k || seenS.has(l)) return false;
    seenS.add(l);
    sentences.push([k, toArabicPron(k), ar.trim(), Math.min(5, Math.max(0, lvl)), cat]);
    return true;
  };

  for (const t of spec.terms) addW(t[0], t[1], t[2], t[3]);
  for (const s of spec.directSentences) addS(s[0], s[1], s[2], s[3]);

  for (const t of spec.terms) {
    if (words.length >= TARGET_COUNT) break;
    for (const m of MODIFIERS) {
      if (words.length >= TARGET_COUNT) break;
      addW(`${m[0]} ${t[0]}`, `${t[1]} (${m[1]})`, Math.max(t[2], m[2]), t[3]);
    }
  }

  for (const t of spec.terms) {
    if (words.length >= TARGET_COUNT) break;
    for (const act of ACTIONS) {
      if (words.length >= TARGET_COUNT) break;
      addW(`${t[0]} — ${act[0]}`, `${act[1]} لـ ${t[1]}`, Math.max(t[2], act[2]), t[3]);
    }
  }

  outerW: for (const t of spec.terms) {
    for (const m of MODIFIERS) {
      for (const act of ACTIONS) {
        if (words.length >= TARGET_COUNT) break outerW;
        addW(`${m[0]} ${t[0]} ${act[0]}`, `${act[1]} لـ ${t[1]} (${m[1]})`, Math.max(t[2], act[2]), t[3]);
      }
    }
  }

  for (const t of spec.terms) {
    if (sentences.length >= TARGET_COUNT) break;
    for (const ctx of CONTEXTS) {
      if (sentences.length >= TARGET_COUNT) break;
      addS(
        `The ${t[0]} must be ${ctx[0]}.`,
        `يجب أن يكون ${t[1]} ${ctx[1]}.`,
        Math.max(t[2], ctx[2]),
        t[3],
      );
    }
  }

  outerS1: for (const t of spec.terms) {
    for (const act of ACTIONS) {
      for (const m of MODIFIERS) {
        if (sentences.length >= TARGET_COUNT) break outerS1;
        addS(
          `Perform ${m[0]} ${act[0]} on the ${t[0]}.`,
          `أجرِ ${act[1]} (${m[1]}) على ${t[1]}.`,
          Math.max(t[2], act[2]),
          t[3],
        );
      }
    }
  }

  outerS2: for (const t of spec.terms) {
    for (const ctx of CONTEXTS) {
      for (const act of ACTIONS) {
        if (sentences.length >= TARGET_COUNT) break outerS2;
        addS(
          `Complete ${act[0]} for ${t[0]} until ${ctx[0]}.`,
          `أتمّ ${act[1]} لـ ${t[1]} حتى يكون ${ctx[1]}.`,
          Math.max(t[2], ctx[2]),
          t[3],
        );
      }
    }
  }

  return {
    meta: spec.meta,
    words: words.slice(0, TARGET_COUNT),
    sentences: sentences.slice(0, TARGET_COUNT),
  };
}
