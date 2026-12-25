import { getLangInfo } from "./prefs";

export type ExplainLangMode = "app" | "ar" | "en" | "both";

const RTL_LANG_CODES = new Set(["ar", "fa", "ur", "ps"]);

export function resolveEffectiveTargetLang(
  mode: ExplainLangMode,
  appActiveLang: string,
): "ar" | "en" | "both" | string {
  if (mode === "ar") return "ar";
  if (mode === "en") return "en";
  if (mode === "both") return "both";
  // "app" follows user's active language from usePrefs()
  const clean = (appActiveLang || "en").trim().toLowerCase();
  if (clean === "en-gb" || clean === "en-uk") return "en";
  return clean || "en";
}

export function isRtlLang(langCode: string): boolean {
  if (langCode === "both") return true;
  const base = langCode.split("-")[0];
  return RTL_LANG_CODES.has(base);
}

export function getLangDisplayBadge(appActiveLang: string): string {
  const info = getLangInfo(appActiveLang);
  return info.native;
}

export interface AnatomyUiLabels {
  easyTab: string;
  uniTab: string;
  quickSummary: string;
  keyFacts: string;
  clinicalNote: string;
  showUniBtn: string;
  backToEasyBtn: string;
  focusCameraBone: string;
  focusCameraMuscle: string;
  focusCameraNerve: string;
  focusCameraVisceral: string;
  translatingNote: string;
  translationRetry: string;
  sideRight: string;
  sideLeft: string;
  sideMidline: string;
  divAxial: string;
  divAppendicular: string;
  divMuscular: string;
  // Fact labels
  typeAndCount: string;
  landmarks: string;
  articulations: string;
  origin: string;
  insertion: string;
  innervation: string;
  action: string;
  rootsOrigin: string;
  courseForamina: string;
  branchesTargets: string;
  bloodSupply: string;
  anatLevel: string;
  primaryFunction: string;
  keyRelations: string;
  physiology: string;
  clinicalSyndromes: string;
  // University accordion titles
  uniSecArch: string;
  uniSecDetail: string;
  uniSecAttach: string;
  uniSecVascular: string;
  uniSecClinical: string;
  examPearls: string;
  references: string;
  langFollow: string;
  langAr: string;
  langEn: string;
  langBoth: string;
  rightLeftGuide: string;
  originsList: string;
  insertionsList: string;
  ligamentsList: string;
  arteriesList: string;
  nervesList: string;
  ossification: string;
  synergists: string;
  bedsideTest: string;
  myotomeReflex: string;
  venousDrainage: string;
  modalitiesReflexes: string;
  biomechanics: string;
  embryology: string;
  fullPageBtn: string;
  backTo3DBtn: string;
  cutawayPlateTitle: string;
  tapPartHint: string;
  clinicalAtlasTitle: string;
}

const LABELS_AR: AnatomyUiLabels = {
  easyTab: "الشرح المبسط",
  uniTab: "الشرح الجامعي الكامل",
  quickSummary: "الملخص السريع",
  keyFacts: "أهم المعلومات الأساسية",
  clinicalNote: "الأهمية السريرية باختصار",
  showUniBtn: "قراءة الشرح الجامعي المفصّل",
  backToEasyBtn: "العودة للشرح المبسط",
  focusCameraBone: "تقريب الكاميرا على العظم",
  focusCameraMuscle: "تقريب الكاميرا على العضلة",
  focusCameraNerve: "تقريب الكاميرا على البنية العصبية",
  focusCameraVisceral: "تقريب الكاميرا على العضو / البنية",
  translatingNote: "جارِ تجهيز الشرح بلغتك…",
  translationRetry: "إعادة المحاولة",
  sideRight: "الجانب الأيمن",
  sideLeft: "الجانب الأيسر",
  sideMidline: "ناصف (Midline)",
  divAxial: "الهيكل المحوري",
  divAppendicular: "الهيكل الطرفي",
  divMuscular: "الجهاز العضلي",
  typeAndCount: "التصنيف والعدد",
  landmarks: "أبرز المعالم",
  articulations: "المفاصل المرتبطة",
  origin: "المنشأ (Origin)",
  insertion: "المرتكز (Insertion)",
  innervation: "التعصيب (Innervation)",
  action: "الوظيفة والحركة (Action)",
  rootsOrigin: "الأصل والجذور",
  courseForamina: "المسار والأنفاق",
  branchesTargets: "الفروع والوظيفة",
  bloodSupply: "التروية الدموية",
  anatLevel: "الموقع التشريحي الدقيق",
  primaryFunction: "الوظيفة الفسيولوجية الرئيسة",
  keyRelations: "المجاورات والتروية",
  physiology: "الفسيولوجيا والتنظيم الهرموني/المناعي",
  clinicalSyndromes: "المتلازمات والحالات السريرية",
  uniSecArch: "01 · البنية والميكانيكا والمنشأ الجنيني",
  uniSecDetail: "02 · التشريح الدقيق والأقسام",
  uniSecAttach: "03 · المرتكزات والحركة والفحص السريري",
  uniSecVascular: "04 · التروية الدموية والتعصيب",
  uniSecClinical: "05 · السريريات ونقاط الامتحانات والمراجع",
  examPearls: "نقاط امتحانات الطب (Oxford · USMLE · MRCS)",
  references: "المراجع الجامعية المعتمدة",
  langFollow: "حسب لغتك",
  langAr: "عربي",
  langEn: "English",
  langBoth: "ثنائي",
  rightLeftGuide: "الوضعية التشريحية وتمييز اليمين/اليسار",
  originsList: "العضلات الناشئة (Origins)",
  insertionsList: "العضلات المرتكزة (Insertions)",
  ligamentsList: "الأربطة والأغشية المثبتة",
  arteriesList: "التروية الشريانية",
  nervesList: "الأعصاب والمجاورات",
  ossification: "التعظم ومراكز النمو",
  synergists: "التآزر والتضاد العضلي",
  bedsideTest: "الفحص السريري بجانب السرير",
  myotomeReflex: "المقطع النخاعي والمنعكس",
  venousDrainage: "التصريف الوريدي واللمفي / CSF",
  modalitiesReflexes: "أنواع الألياف والمنعكسات",
  biomechanics: "الميكانيك الحيوي",
  embryology: "المنشأ الجنيني",
  fullPageBtn: "الشرح الكامل (صفحة + رسم تشريحي)",
  backTo3DBtn: "العودة للمجسم 3D",
  cutawayPlateTitle: "لوحة التشريح المقطعي والبنية المجهرية",
  tapPartHint: "اضغط على أي جزء في الرسم لعرض وظيفته وتفاصيله",
  clinicalAtlasTitle: "المحاضرة الجامعية الكاملة والسريريات",
};

const LABELS_EN: AnatomyUiLabels = {
  easyTab: "Easy Summary",
  uniTab: "Full University Lecture",
  quickSummary: "Quick Overview",
  keyFacts: "Essential Facts",
  clinicalNote: "Key Clinical Takeaway",
  showUniBtn: "Open Full University Lecture",
  backToEasyBtn: "Back to Easy Summary",
  focusCameraBone: "Focus Camera on Bone",
  focusCameraMuscle: "Focus Camera on Muscle",
  focusCameraNerve: "Focus Camera on Nerve",
  focusCameraVisceral: "Focus Camera on Structure",
  translatingNote: "Preparing explanation in your language…",
  translationRetry: "Retry",
  sideRight: "Right Side",
  sideLeft: "Left Side",
  sideMidline: "Midline",
  divAxial: "Axial Skeleton",
  divAppendicular: "Appendicular Skeleton",
  divMuscular: "Muscular System",
  typeAndCount: "Type & Count",
  landmarks: "Key Landmarks",
  articulations: "Articulations",
  origin: "Origin",
  insertion: "Insertion",
  innervation: "Innervation",
  action: "Primary Action",
  rootsOrigin: "Origin & Roots",
  courseForamina: "Course & Foramina",
  branchesTargets: "Branches & Function",
  bloodSupply: "Blood Supply",
  anatLevel: "Anatomical Level & Position",
  primaryFunction: "Primary Physiological Function",
  keyRelations: "Key Relations & Vascularity",
  physiology: "Physiology & Regulation",
  clinicalSyndromes: "Clinical Syndromes & Pathology",
  uniSecArch: "01 · Microarchitecture, Biomechanics & Embryology",
  uniSecDetail: "02 · Detailed Anatomy & Pathways",
  uniSecAttach: "03 · Attachments, Mechanics & Bedside Exam",
  uniSecVascular: "04 · Vascular Supply, Nerves & Drainage",
  uniSecClinical: "05 · Clinical Syndromes, Exam Pearls & References",
  examPearls: "High-Yield Exam Pearls (Oxford · USMLE · MRCS)",
  references: "Academic References",
  langFollow: "Your Lang",
  langAr: "عربي",
  langEn: "English",
  langBoth: "Bilingual",
  rightLeftGuide: "Anatomical Position & Side Identification",
  originsList: "Muscle Origins",
  insertionsList: "Muscle Insertions",
  ligamentsList: "Ligaments & Fascia",
  arteriesList: "Arterial Supply",
  nervesList: "Nerves & Relations",
  ossification: "Ossification & Fusion",
  synergists: "Synergists & Antagonists",
  bedsideTest: "Bedside Clinical Examination",
  myotomeReflex: "Myotome & Reflex Arc",
  venousDrainage: "Venous / Lymphatic / CSF Drainage",
  modalitiesReflexes: "Fiber Modalities & Reflexes",
  biomechanics: "Biomechanics",
  embryology: "Embryology",
  fullPageBtn: "Full Explanation (Poster + Complete Plate)",
  backTo3DBtn: "Back to 3D Model",
  cutawayPlateTitle: "Anatomical Cutaway & Microscopic Structure Plate",
  tapPartHint: "Tap any labeled layer on the diagram to inspect its structure",
  clinicalAtlasTitle: "Complete University Lecture & Clinical Atlas",
};

const LABELS_BOTH: AnatomyUiLabels = {
  easyTab: "مبسط · Easy",
  uniTab: "جامعي · University",
  quickSummary: "الملخص السريع · Quick Overview",
  keyFacts: "المعلومات الأساسية · Key Facts",
  clinicalNote: "الأهمية السريرية · Clinical Core",
  showUniBtn: "الشرح الجامعي الكامل · Full University Lecture",
  backToEasyBtn: "الشرح المبسط · Easy Summary",
  focusCameraBone: "تقريب على العظم · Focus Bone",
  focusCameraMuscle: "تقريب على العضلة · Focus Muscle",
  focusCameraNerve: "تقريب على البنية · Focus Nerve",
  focusCameraVisceral: "تقريب على العضو · Focus Organ",
  translatingNote: "جارِ تجهيز الترجمة · Translating…",
  translationRetry: "إعادة المحاولة · Retry",
  sideRight: "الأيمن · Right",
  sideLeft: "الأيسر · Left",
  sideMidline: "ناصف · Midline",
  divAxial: "محوري · Axial",
  divAppendicular: "طرفي · Appendicular",
  divMuscular: "العضلات · Muscular",
  typeAndCount: "التصنيف والعدد · Type & Count",
  landmarks: "المعالم · Landmarks",
  articulations: "المفاصل · Articulations",
  origin: "المنشأ · Origin",
  insertion: "المرتكز · Insertion",
  innervation: "التعصيب · Innervation",
  action: "الحركة · Action",
  rootsOrigin: "الأصل والجذور · Origin & Roots",
  courseForamina: "المسار · Course & Foramina",
  branchesTargets: "الفروع · Branches & Targets",
  bloodSupply: "التروية · Blood Supply",
  anatLevel: "الموقع التشريحي · Anatomical Level",
  primaryFunction: "الوظيفة · Primary Function",
  keyRelations: "المجاورات · Relations & Supply",
  physiology: "الفسيولوجيا · Physiology & Control",
  clinicalSyndromes: "المتلازمات السريرية · Clinical Syndromes",
  uniSecArch: "01 · البنية والميكانيكا · Architecture & Embryology",
  uniSecDetail: "02 · التشريح التفصيلي · Detailed Anatomy",
  uniSecAttach: "03 · الارتكازات والفحص · Attachments & Exam",
  uniSecVascular: "04 · الأوعية والأعصاب · Neurovascular",
  uniSecClinical: "05 · السريريات والامتحانات · Clinical & Pearls",
  examPearls: "نقاط الامتحانات · High-Yield Exam Pearls",
  references: "المراجع · References",
  langFollow: "حسب لغتك",
  langAr: "عربي",
  langEn: "English",
  langBoth: "ثنائي",
  rightLeftGuide: "الوضعية وتمييز الجانب · Side Guide",
  originsList: "العضلات الناشئة · Origins",
  insertionsList: "العضلات المرتكزة · Insertions",
  ligamentsList: "الأربطة · Ligaments",
  arteriesList: "الشرايين · Arteries",
  nervesList: "الأعصاب · Nerves",
  ossification: "التعظم · Ossification",
  synergists: "التآزر والتضاد · Synergists & Antagonists",
  bedsideTest: "الفحص السريري · Bedside Exam",
  myotomeReflex: "المقطع النخاعي · Myotome & Reflex",
  venousDrainage: "التصريف الوريدي / CSF · Venous & CSF",
  modalitiesReflexes: "الألياف والمنعكسات · Modalities & Reflexes",
  biomechanics: "الميكانيك الحيوي · Biomechanics",
  embryology: "المنشأ الجنيني · Embryology",
  fullPageBtn: "الشرح الكامل · Full Poster & Plate",
  backTo3DBtn: "العودة للمجسم · Back to 3D",
  cutawayPlateTitle: "لوحة التشريح المقطعي · Cutaway & Microscopic Plate",
  tapPartHint: "اضغط على أي طبقة · Tap any labeled part",
  clinicalAtlasTitle: "المحاضرة الجامعية والسريريات · Full Lecture & Clinical",
};

const DYNAMIC_LABELS_CACHE = new Map<string, AnatomyUiLabels>();
const DYNAMIC_LABELS_PREFIX = "nearfa-anat-labels-v1:";

function normalizeClients5Lang(code: string): string {
  const clean = (code || "en").trim().toLowerCase().replace(/_/g, "-");
  if (clean === "zh" || clean === "zh-cn" || clean === "zh-hans") return "zh-CN";
  if (clean === "zh-tw" || clean === "zh-hant") return "zh-TW";
  return clean || "en";
}

async function fetchClients5SingleOrBatch(
  texts: string[],
  sourceLang: string,
  targetLang: string,
): Promise<string[]> {
  if (!texts.length) return [];
  const tl = normalizeClients5Lang(targetLang);
  const sl = normalizeClients5Lang(sourceLang);
  const results = texts.slice();
  const batches: Array<{ idxs: number[]; items: string[] }> = [];
  let curIdxs: number[] = [];
  let curItems: string[] = [];
  let curEnc = 0;

  texts.forEach((raw, idx) => {
    const t = raw.trim();
    if (!t) return;
    const enc = encodeURIComponent(t).length + 3;
    if (curItems.length > 0 && (curItems.length >= 8 || curEnc + enc > 1250)) {
      batches.push({ idxs: curIdxs, items: curItems });
      curIdxs = [];
      curItems = [];
      curEnc = 0;
    }
    curIdxs.push(idx);
    curItems.push(t);
    curEnc += enc;
  });
  if (curItems.length > 0) batches.push({ idxs: curIdxs, items: curItems });

  const runBatch = async (b: { idxs: number[]; items: string[] }) => {
    const params = new URLSearchParams({ client: "dict-chrome-ex", sl, tl });
    for (const item of b.items) params.append("q", item);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch(`https://clients5.google.com/translate_a/t?${params.toString()}`, {
        method: "GET",
        referrerPolicy: "no-referrer",
        signal: controller.signal,
      });
      if (!res.ok) return;
      const json = (await res.json()) as unknown;
      let arr: string[] | null = null;
      if (typeof json === "string" && b.items.length === 1) {
        arr = [json];
      } else if (Array.isArray(json) && json.every((x) => typeof x === "string")) {
        arr = json as string[];
      } else if (
        Array.isArray(json) &&
        json.length === b.items.length &&
        json.every((x) => Array.isArray(x) && typeof x[0] === "string")
      ) {
        arr = (json as Array<unknown[]>).map((x) => String(x[0] ?? ""));
      }
      if (!arr) return;
      arr.forEach((tr, i) => {
        if (tr && tr.trim() && b.idxs[i] !== undefined) {
          results[b.idxs[i]] = tr.trim();
        }
      });
    } catch {
      // ignore offline error
    } finally {
      window.clearTimeout(timer);
    }
  };

  const concurrency = 3;
  for (let i = 0; i < batches.length; i += concurrency) {
    await Promise.all(batches.slice(i, i + concurrency).map(runBatch));
  }
  return results;
}

export function getAnatomyUiLabels(effectiveLang: string): AnatomyUiLabels {
  const clean = (effectiveLang || "ar").trim().toLowerCase();
  if (clean === "ar") return LABELS_AR;
  if (clean === "both") return LABELS_BOTH;
  if (clean === "en" || clean.startsWith("en-")) return LABELS_EN;
  const mem = DYNAMIC_LABELS_CACHE.get(clean);
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(DYNAMIC_LABELS_PREFIX + clean);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AnatomyUiLabels>;
      if (parsed && typeof parsed === "object" && parsed.easyTab) {
        const merged = { ...LABELS_EN, ...parsed };
        DYNAMIC_LABELS_CACHE.set(clean, merged);
        return merged;
      }
    }
  } catch {
    // ignore storage errors
  }
  return LABELS_EN;
}

export async function loadLocalizedAnatomyLabels(effectiveLang: string): Promise<AnatomyUiLabels> {
  const clean = (effectiveLang || "ar").trim().toLowerCase();
  if (clean === "ar") return LABELS_AR;
  if (clean === "both") return LABELS_BOTH;
  if (clean === "en" || clean.startsWith("en-")) return LABELS_EN;
  if (DYNAMIC_LABELS_CACHE.has(clean)) return DYNAMIC_LABELS_CACHE.get(clean)!;
  try {
    const raw = localStorage.getItem(DYNAMIC_LABELS_PREFIX + clean);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AnatomyUiLabels>;
      if (parsed && typeof parsed === "object" && parsed.easyTab) {
        const merged = { ...LABELS_EN, ...parsed };
        DYNAMIC_LABELS_CACHE.set(clean, merged);
        return merged;
      }
    }
  } catch {
    // ignore
  }
  const keys = Object.keys(LABELS_EN) as Array<keyof AnatomyUiLabels>;
  const skipKeys = new Set<keyof AnatomyUiLabels>(["langAr", "langEn"]);
  const toTranslateKeys = keys.filter((k) => !skipKeys.has(k));
  const srcTexts = toTranslateKeys.map((k) => LABELS_EN[k]);
  const translated = await fetchClients5SingleOrBatch(srcTexts, "en", clean);
  const next: AnatomyUiLabels = { ...LABELS_EN };
  let changed = false;
  toTranslateKeys.forEach((k, i) => {
    const val = translated[i]?.trim();
    if (val && val !== LABELS_EN[k]) {
      next[k] = val;
      changed = true;
    }
  });
  if (changed) {
    DYNAMIC_LABELS_CACHE.set(clean, next);
    try {
      localStorage.setItem(DYNAMIC_LABELS_PREFIX + clean, JSON.stringify(next));
    } catch {
      // ignore quota
    }
  }
  return next;
}

// ---------- Batch Cached Medical Field Translator (Any Language via /api/translate-media/text) ----------

const MEMORY_CACHE = new Map<string, Record<string, string>>();
const INFLIGHT_CACHE = new Map<string, Promise<Record<string, string>>>();
const STORAGE_PREFIX = "nearfa-anat-tr-v1:";

function readCachedDict(cacheKey: string): Record<string, string> | null {
  const mem = MEMORY_CACHE.get(cacheKey);
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (parsed && typeof parsed === "object") {
      MEMORY_CACHE.set(cacheKey, parsed);
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeCachedDict(cacheKey: string, dict: Record<string, string>) {
  MEMORY_CACHE.set(cacheKey, dict);
  try {
    // Evict older entries gently if localStorage grows big
    if (localStorage.length > 180) {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) {
          localStorage.removeItem(k);
          break;
        }
      }
    }
    localStorage.setItem(STORAGE_PREFIX + cacheKey, JSON.stringify(dict));
  } catch {
    // ignore storage errors
  }
}

export function getCachedAnatomyTranslation(
  cacheKey: string,
): Record<string, string> | null {
  return readCachedDict(cacheKey);
}

/**
 * Translates a small keyed dictionary of anatomical fields in one batched request
 * via POST /api/translate-media/text, preserving exact keys with delimiter tags.
 */
export async function translateAnatomyFieldsBatch(
  cacheKey: string,
  fields: Record<string, string>,
  targetLang: string,
): Promise<Record<string, string>> {
  const cleanTarget = (targetLang || "en").trim().toLowerCase();
  if (cleanTarget === "ar") return fields;

  const existing = readCachedDict(cacheKey);
  const missingEntries = Object.entries(fields).filter(
    ([k, val]) => val.trim().length > 0 && !existing?.[k],
  );
  if (missingEntries.length === 0) {
    return existing ?? fields;
  }

  const inflight = INFLIGHT_CACHE.get(cacheKey);
  if (inflight) return inflight;

  const job = (async () => {
    const merged: Record<string, string> = { ...(existing ?? {}) };

    // Chunk entries into batches <= 2800 chars so /api/translate-media/text takes fast single pass
    const batches: Array<Array<[string, string]>> = [];
    let currentBatch: Array<[string, string]> = [];
    let currentChars = 0;

    for (const [k, v] of missingEntries) {
      const pieceLen = v.length + 20;
      if (currentBatch.length > 0 && currentChars + pieceLen > 2800) {
        batches.push(currentBatch);
        currentBatch = [];
        currentChars = 0;
      }
      currentBatch.push([k, v]);
      currentChars += pieceLen;
    }
    if (currentBatch.length > 0) batches.push(currentBatch);

    const isStaticHost =
      typeof window !== "undefined" && /(^|\.)github\.io$/i.test(window.location.hostname);

    for (const batch of batches) {
      const parsedFromBatch: Record<string, string> = {};

      if (!isStaticHost) {
        try {
          const packed = batch
            .map(([, v], idx) => `[[#${idx + 1}]]\n${v}`)
            .join("\n\n");

          const res = await fetch("/api/translate-media/text", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: packed,
              sourceLang: "ar",
              targetLang: cleanTarget,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              translatedText?: string;
              segments?: Array<{ label?: string; translation?: string }>;
            };

            if (Array.isArray(data.segments)) {
              for (const seg of data.segments) {
                const lbl = (seg.label || "").trim();
                const tr = (seg.translation || "").trim();
                if (!tr) continue;
                const m = lbl.match(/^(?:\[\[)?\s*#?\s*(\d+)\s*(?:\]\])?$/);
                if (m) {
                  const idx = Number(m[1]) - 1;
                  const keyName = batch[idx]?.[0];
                  if (keyName) parsedFromBatch[keyName] = tr;
                }
              }
            }

            const outText =
              data.translatedText ||
              data.segments?.map((s) => s.translation || "").join("\n") ||
              "";

            const regex = /\[\[\s*#\s*(\d+)\s*\]\]/g;
            const matches = Array.from(outText.matchAll(regex));
            if (matches.length > 0) {
              for (let i = 0; i < matches.length; i++) {
                const idx = Number(matches[i][1]) - 1;
                const keyName = batch[idx]?.[0];
                const startIdx = (matches[i].index ?? 0) + matches[i][0].length;
                const endIdx =
                  i + 1 < matches.length
                    ? (matches[i + 1].index ?? outText.length)
                    : outText.length;
                const val = outText.slice(startIdx, endIdx).trim();
                if (keyName && val && !parsedFromBatch[keyName]) {
                  parsedFromBatch[keyName] = val;
                }
              }
            }

            if (
              Object.keys(parsedFromBatch).length === 0 &&
              Array.isArray(data.segments) &&
              data.segments.length === batch.length
            ) {
              for (let i = 0; i < batch.length; i++) {
                const tr = (data.segments[i]?.translation || "").trim();
                if (tr) parsedFromBatch[batch[i][0]] = tr;
              }
            }

            if (
              Object.keys(parsedFromBatch).length === 0 &&
              batch.length === 1 &&
              outText.trim()
            ) {
              parsedFromBatch[batch[0][0]] = outText.trim();
            }
          }
        } catch {
          // fall through to direct CORS-enabled client translator
        }
      }

      // Direct client-side fallback for any fields missing or when backend is unavailable (e.g. GitHub Pages)
      const stillMissing = batch.filter(([k]) => !parsedFromBatch[k]);
      if (stillMissing.length > 0) {
        const directOut = await fetchClients5SingleOrBatch(
          stillMissing.map(([, v]) => v),
          "ar",
          cleanTarget,
        );
        stillMissing.forEach(([k, orig], i) => {
          const val = directOut[i]?.trim();
          if (val && val !== orig.trim()) {
            parsedFromBatch[k] = val;
          }
        });
      }

      Object.assign(merged, parsedFromBatch);
    }

    if (Object.keys(merged).length > 0) {
      writeCachedDict(cacheKey, merged);
    }
    return merged;
  })();

  INFLIGHT_CACHE.set(cacheKey, job);
  try {
    return await job;
  } finally {
    INFLIGHT_CACHE.delete(cacheKey);
  }
}
