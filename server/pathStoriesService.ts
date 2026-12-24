import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { isBritishLang, toBritishEnglishText } from "./britishEnglish.ts";
import { resolvePhoneticForUiLang } from "./phoneticByUiEngine.ts";
import {
  computePhoneticForText,
  isTargetForeignLang,
  isUntranslatedEnglishText,
  LANG_NAME_AR,
  normalizeTargetLang,
  readJsonFile,
  translateUniqueStrings,
  writeJsonFile,
  type SupportedForeignLang,
} from "./targetLangService.ts";
import { localizeMeaningListAsync, normalizeUiLang } from "./uiContentLocalizer.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PATH_STORIES_CACHE_DIR = path.join(__dirname, "..", "data", "path-stories");

export const TOTAL_PATH_UNITS = 156; // 6 CEFR levels * 26 units
export const UNITS_PER_LEVEL = 26;
export const CEFR_CODES = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const PATH_STORY_WORD_TARGETS = [100, 250, 450, 650, 850, 1000] as const;

const COVER_PRESET_IDS = [
  "emerald",
  "sage",
  "plum",
  "ochre",
  "navy",
  "clay",
  "burgundy",
  "midnight",
  "sand",
] as const;

export interface StageWordItem {
  key: string;
  target: string;
  pron: string;
  gloss: string;
}

export interface StageSentenceItem {
  id: number;
  key: string;
  target: string;
  pron: string;
  gloss: string;
}

export interface RawUnitData {
  unitId: number;
  level: number;
  unitInLevel: number;
  unitNumber: number;
  stageStart: number;
  stageEnd: number;
  words: StageWordItem[];
  sentences: StageSentenceItem[];
}

export interface LocalizedUnitData extends RawUnitData {
  lang: string;
}

export interface PathStoryUnitWord {
  key: string;
  target: string;
  gloss: string;
  pron: string;
  usedInStory: boolean;
}

export interface PathStorySummary {
  id: string;
  unitId: number;
  level: number;
  cefrCode: string;
  unitNumber: number;
  stageStart: number;
  stageEnd: number;
  title: string;
  arabicTitle: string;
  wordCount: number;
  targetWordCount: number;
  parts: number;
  coverPreset: string;
  spotlightWords: Array<{ target: string; gloss: string }>;
  synopsis: string;
  isAiGenerated: boolean;
}

export interface PathStoryFull {
  id: string;
  unitId: number;
  level: number;
  cefrCode: string;
  unitNumber: number;
  stageStart: number;
  stageEnd: number;
  targetWordCount: number;
  synopsis: string;
  coverPreset: string;
  source: "gemini" | "curated";
  version: {
    title: string;
    lines: string[];
    pron: string[];
    wordCount: number;
    author: string;
  };
  arabic: {
    title: string;
    lines: string[];
  };
  unitWords: PathStoryUnitWord[];
  usedWordsCount: number;
}

interface PersistedPathStory {
  schemaVersion: number;
  unitId: number;
  level: number;
  lang: string;
  source: "gemini" | "curated";
  title: string;
  arabicTitle: string;
  synopsisArabic: string;
  lines: string[];
  arabicLines: string[];
  baseProns: string[];
  wordCount: number;
  unitWordsRaw: Array<{
    key: string;
    target: string;
    glossAr: string;
    basePron: string;
  }>;
  createdAt: number;
}

export interface PathStoriesHostDeps {
  getRawUnitBundle: (unitId: number) => RawUnitData;
  getLocalizedUnitBundle: (unitId: number, lang: string) => Promise<LocalizedUnitData>;
}

const STOP_GLOSS_WORDS = new Set([
  "the",
  "a",
  "an",
  "in",
  "on",
  "at",
  "to",
  "of",
  "for",
  "and",
  "or",
  "but",
  "is",
  "are",
  "was",
  "were",
  "be",
  "am",
  "it",
  "he",
  "she",
  "we",
  "they",
  "you",
  "i",
  "my",
  "your",
  "his",
  "her",
  "this",
  "that",
  "these",
  "those",
  "with",
  "from",
  "by",
  "as",
  "so",
  "not",
  "no",
  "yes",
]);

const LEVEL_DIFFICULTY_AR = [
  "قصة مبسّطة جداً بكلمات الوحدة",
  "قصة يومية سهلة بمفردات الوحدة",
  "قصة متوسطة شيّقة بمفردات الوحدة",
  "قصة غنية بالتفاصيل من كلمات الوحدة",
  "قصة متقدمة بأسلوب تعبيري متماسك",
  "قصة احترافية متكاملة بمفردات الوحدة",
] as const;

const STORY_TEMPLATES_AR: Array<{
  titleFn: (w1: string, w2: string, unitNum: number) => string;
  titleEnFn: (w1: string, w2: string, unitNum: number) => string;
}> = [
  {
    titleFn: (w1, _w2, u) => `بصمة المطر حول «${w1}» · الوحدة ${u}`,
    titleEnFn: (w1, _w2, u) => `Rain Over "${w1}" · Unit ${u}`,
  },
  {
    titleFn: (w1, w2) => `تذكرة القطار: «${w1}» و«${w2}»`,
    titleEnFn: (w1, w2) => `The Night Train: ${w1} and ${w2}`,
  },
  {
    titleFn: (w1) => `لغز المفكرة و«${w1}»`,
    titleEnFn: (w1) => `The Locked Notebook & ${w1}`,
  },
  {
    titleFn: (w1, w2) => `في المختبر بين «${w1}» و«${w2}»`,
    titleEnFn: (w1, w2) => `Signal Between ${w1} and ${w2}`,
  },
  {
    titleFn: (w1) => `سباق الساعة مع «${w1}»`,
    titleEnFn: (w1) => `Before Midnight: ${w1}`,
  },
  {
    titleFn: (w1, w2) => `على الرصيف البحري: «${w1}» و«${w2}»`,
    titleEnFn: (w1, w2) => `At the Harbor: ${w1} & ${w2}`,
  },
  {
    titleFn: (w1, _w2, u) => `الخريطة الضائعة لـ«${w1}» · الوحدة ${u}`,
    titleEnFn: (w1, _w2, u) => `The Missing Sketch of ${w1} · Unit ${u}`,
  },
  {
    titleFn: (w1, w2) => `سوق الفجر: صفقة «${w1}» و«${w2}»`,
    titleEnFn: (w1, w2) => `Dawn Market: ${w1} & ${w2}`,
  },
  {
    titleFn: (w1) => `رسالة من المنارة عن «${w1}»`,
    titleEnFn: (w1) => `Postcard from the Lighthouse: ${w1}`,
  },
  {
    titleFn: (w1, w2) => `خلف كواليس «${w1}» و«${w2}»`,
    titleEnFn: (w1, w2) => `Backstage With ${w1} and ${w2}`,
  },
  {
    titleFn: (w1) => `عاصفة الثلج وقصة «${w1}»`,
    titleEnFn: (w1) => `Snowbound With ${w1}`,
  },
  {
    titleFn: (w1, w2) => `مفتاح الأرشيف: «${w1}» مقابل «${w2}»`,
    titleEnFn: (w1, w2) => `The Archive Key: ${w1} vs. ${w2}`,
  },
];

const NON_SPACE_LANGS = new Set(["ja", "zh", "yue", "th", "km", "my"]);

export function countStoryWords(lines: string[], lang: string): number {
  const joined = lines.join(" ").trim();
  if (!joined) return 0;
  const base = normalizeTargetLang(lang).split("-")[0];
  if (NON_SPACE_LANGS.has(base)) {
    const cleanChars = joined.replace(/[\s\p{P}\p{S}]/gu, "").length;
    if (base === "th") {
      return Math.max(1, Math.round(cleanChars / 4.2));
    }
    return Math.max(1, Math.round(cleanChars / 1.8));
  }
  return joined.split(/\s+/).filter(Boolean).length;
}

function getLangDisplayNameEn(lang: string): string {
  const norm = normalizeTargetLang(lang);
  if (norm === "en" || norm === "en-gb") return "English";
  const map: Record<string, string> = {
    ar: "Arabic",
    fr: "French",
    es: "Spanish",
    de: "German",
    it: "Italian",
    pt: "Portuguese",
    ru: "Russian",
    ja: "Japanese",
    zh: "Mandarin Chinese",
    yue: "Cantonese",
    ko: "Korean",
    tr: "Turkish",
    fa: "Persian",
    az: "Azerbaijani",
    nl: "Dutch",
    pl: "Polish",
    sv: "Swedish",
    uk: "Ukrainian",
    el: "Greek",
    hi: "Hindi",
    ur: "Urdu",
    id: "Indonesian",
    vi: "Vietnamese",
    th: "Thai",
    sw: "Swahili",
  };
  return map[norm] ?? norm.toUpperCase();
}

function getUnitCoverPreset(unitId: number): string {
  return COVER_PRESET_IDS[unitId % COVER_PRESET_IDS.length];
}

function getStoryDiskPath(lang: string, unitId: number): string {
  const cleanLang = normalizeTargetLang(lang).replace(/[^a-z0-9-]/g, "") || "en";
  return path.join(PATH_STORIES_CACHE_DIR, cleanLang, `unit-${unitId}.json`);
}

function pickSpotlightWords(words: StageWordItem[], limit = 6): StageWordItem[] {
  const seen = new Set<string>();
  const picked: StageWordItem[] = [];

  for (const w of words) {
    const clean = (w.target || "").trim();
    if (!clean) continue;
    const low = clean.toLowerCase();
    if (seen.has(low)) continue;
    if (STOP_GLOSS_WORDS.has(low) || STOP_GLOSS_WORDS.has((w.key || "").toLowerCase())) continue;
    if (clean.length < 2) continue;
    seen.add(low);
    picked.push(w);
    if (picked.length >= limit) break;
  }

  if (picked.length < limit) {
    for (const w of words) {
      const clean = (w.target || "").trim();
      if (!clean) continue;
      const low = clean.toLowerCase();
      if (seen.has(low)) continue;
      seen.add(low);
      picked.push(w);
      if (picked.length >= limit) break;
    }
  }

  return picked;
}

function deduplicateWords(words: StageWordItem[]): StageWordItem[] {
  const seen = new Set<string>();
  const out: StageWordItem[] = [];
  for (const w of words) {
    const t = (w.target || "").trim();
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(w);
  }
  return out;
}

function markUsedUnitWords(
  unitWords: Array<{ key: string; target: string; gloss: string; pron: string }>,
  storyLines: string[],
  lang: string,
): PathStoryUnitWord[] {
  const baseLang = normalizeTargetLang(lang).split("-")[0];
  const fullText = storyLines.join(" ");
  const fullLower = fullText.toLowerCase();
  const isNoSpace = NON_SPACE_LANGS.has(baseLang);

  // Build normalized token set for clean Latin/Cyrillic matching + substring stem matching
  const tokenSet = new Set(
    fullLower
      .split(/[\s.,!?;:"'“”‘’«»()[\]{}…؟。！？،؛、\-–—/]+/)
      .filter(Boolean),
  );

  const mapped = unitWords.map((w) => {
    const clean = (w.target || "").trim();
    const low = clean.toLowerCase();
    let used = false;
    if (clean) {
      if (isNoSpace) {
        used = fullText.includes(clean);
      } else if (low.includes(" ")) {
        used = fullLower.includes(low);
      } else if (tokenSet.has(low)) {
        used = true;
      } else if (low.length >= 4) {
        // Match common inflections (e.g. walk -> walked/walking, book -> books)
        const stem = low.slice(0, Math.max(3, low.length - 1));
        for (const tok of tokenSet) {
          if (tok.startsWith(stem)) {
            used = true;
            break;
          }
        }
      }
    }
    return {
      key: w.key,
      target: clean,
      gloss: w.gloss,
      pron: w.pron,
      usedInStory: used,
    };
  });

  // Sort used words first while keeping natural stage order inside each group
  return [
    ...mapped.filter((w) => w.usedInStory),
    ...mapped.filter((w) => !w.usedInStory),
  ];
}

let cachedGeminiClient: GoogleGenAI | null = null;
let cachedGeminiKey = "";

function getGeminiClient(): GoogleGenAI | null {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  if (!key) return null;
  if (!cachedGeminiClient || cachedGeminiKey !== key) {
    cachedGeminiKey = key;
    cachedGeminiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedGeminiClient;
}

const STORY_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Story title in the target learning language.",
    },
    arabicTitle: {
      type: Type.STRING,
      description: "Natural Arabic translation of the story title.",
    },
    synopsisArabic: {
      type: Type.STRING,
      description: "One short inviting Arabic sentence (10-16 words) describing what the story is about.",
    },
    lines: {
      type: Type.ARRAY,
      description: "Ordered list of story sentences/lines matching the requested CEFR level and word count.",
      items: {
        type: Type.OBJECT,
        properties: {
          target: {
            type: Type.STRING,
            description: "One clear sentence or short line in the target learning language.",
          },
          arabic: {
            type: Type.STRING,
            description: "Accurate natural Arabic translation matching this exact sentence.",
          },
        },
        required: ["target", "arabic"],
      },
    },
  },
  required: ["title", "arabicTitle", "synopsisArabic", "lines"],
};

const LEVEL_PROMPTS: Record<
  number,
  {
    cefr: string;
    targetWords: number;
    sentenceGuide: string;
    styleGuide: string;
  }
> = {
  0: {
    cefr: "A1",
    targetWords: 100,
    sentenceGuide: "12 to 15 very short, crystal-clear sentences (5 to 9 words per sentence). Total MUST be close to 95-115 words.",
    styleGuide:
      "Ultra-simple, gentle, joyful absolute-beginner story. Present simple tense, warm everyday characters (like Mina, Omar, Sami, or Maya), friendly ending, natural repetition of the unit vocabulary so the learner feels thrilled and understands every line effortlessly.",
  },
  1: {
    cefr: "A2",
    targetWords: 250,
    sentenceGuide: "20 to 25 clear everyday sentences (8 to 14 words per sentence). Total MUST be close to 235-270 words.",
    styleGuide:
      "Warm elementary story about daily life, simple travel, friendship, or a small helpful adventure. Simple past and present tenses, short cheerful dialogue lines, easy connectors (then, because, after, so).",
  },
  2: {
    cefr: "B1",
    targetWords: 450,
    sentenceGuide: "28 to 34 engaging sentences (11 to 18 words per sentence). Total MUST be close to 430-480 words.",
    styleGuide:
      "Engaging intermediate story with a clear setting, small turning point, natural dialogue, feelings, and satisfying resolution. Varied everyday phrasing.",
  },
  3: {
    cefr: "B2",
    targetWords: 650,
    sentenceGuide: "36 to 44 expressive sentences. Total MUST be close to 620-690 words.",
    styleGuide:
      "Rich upper-intermediate narrative with vivid atmosphere, nuanced motives, idioms, natural dialogue, and thoughtful character development.",
  },
  4: {
    cefr: "C1",
    targetWords: 850,
    sentenceGuide: "44 to 54 nuanced sentences. Total MUST be close to 810-890 words.",
    styleGuide:
      "Advanced, literary-quality short fiction with sophisticated transitions, subtle humor or emotion, precise vocabulary, and rich scene-setting.",
  },
  5: {
    cefr: "C2",
    targetWords: 1000,
    sentenceGuide: "50 to 62 crafted sentences. Total MUST be close to 960-1080 words.",
    styleGuide:
      "Mastery-level short story with native literary cadence, subtle reflection, evocative imagery, natural dialogue, and seamless integration of the unit's advanced vocabulary.",
  },
};

function sanitizeGeneratedLines(
  rawLines: Array<{ target?: unknown; arabic?: unknown }>,
): { lines: string[]; arabicLines: string[] } {
  const lines: string[] = [];
  const arabicLines: string[] = [];
  for (const item of rawLines) {
    const t = typeof item?.target === "string" ? item.target.replace(/\s+/g, " ").trim() : "";
    const a = typeof item?.arabic === "string" ? item.arabic.replace(/\s+/g, " ").trim() : "";
    if (!t || !a) continue;
    lines.push(t);
    arabicLines.push(a);
  }
  return { lines, arabicLines };
}

async function generateStoryWithGemini(
  unitData: LocalizedUnitData,
): Promise<{
  title: string;
  arabicTitle: string;
  synopsisArabic: string;
  lines: string[];
  arabicLines: string[];
} | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  const spec = LEVEL_PROMPTS[unitData.level] ?? LEVEL_PROMPTS[0];
  const langNameEn = getLangDisplayNameEn(unitData.lang);
  const langNameAr = isTargetForeignLang(unitData.lang)
    ? LANG_NAME_AR[unitData.lang as SupportedForeignLang]
    : unitData.lang === "en-gb"
      ? "البريطانية"
      : "الإنجليزية";

  const uniqueWords = deduplicateWords(unitData.words);
  const focusCount = Math.min(uniqueWords.length, 20 + unitData.level * 6);
  const focusWords = pickSpotlightWords(uniqueWords, focusCount);
  const extraWords = uniqueWords
    .filter((w) => !focusWords.some((f) => f.target.toLowerCase() === w.target.toLowerCase()))
    .slice(0, 14);
  const selectedVocab = [...focusWords, ...extraWords];

  const vocabListStr = selectedVocab
    .map((w, idx) => `${idx + 1}. "${w.target}" (${w.gloss})`)
    .join("\n");

  const sampleSentencesStr = unitData.sentences
    .slice(0, 5)
    .map((s) => `- ${s.target} -> ${s.gloss}`)
    .join("\n");

  const variantNote =
    unitData.lang === "en-gb"
      ? "Write strictly using natural British English spelling and phrasing (e.g., colour, favourite, flat, lift, autumn, pavement)."
      : "";

  const prompt = [
    `Compose a captivating, original short story in ${langNameEn} (Arabic label: ${langNameAr}) for Unit ${unitData.unitNumber} (Stages ${unitData.stageStart}–${unitData.stageEnd}) at CEFR level ${spec.cefr}.`,
    variantNote,
    "",
    `STORY LENGTH & DIFFICULTY REQUIREMENTS:`,
    `- Target word count: ~${spec.targetWords} words (for non-spaced languages like Japanese/Chinese, write an equivalent comfortable reading length).`,
    `- Structure: ${spec.sentenceGuide}`,
    `- Tone & Style: ${spec.styleGuide}`,
    "",
    `UNIT VOCABULARY TO WEAVE NATURALLY INTO THE STORY:`,
    `Use as many of the following words/phrases from this unit as naturally fit the plot (especially in their exact or simple conjugated forms so the learner recognizes what they just studied!):`,
    vocabListStr,
    "",
    `REFERENCE TONE FROM UNIT SENTENCES:`,
    sampleSentencesStr,
    "",
    `RULES:`,
    `1. Every sentence in "lines[i].target" MUST be paired 1-to-1 with its accurate Arabic translation in "lines[i].arabic".`,
    `2. Make sure the plot makes complete sense and feels rewarding to read after finishing the unit review.`,
    `3. Do not include markdown, numbering prefixes ("1."), or speaker labels unless naturally written inside dialogue.`,
    `4. Return valid JSON matching the schema.`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const geminiCall = ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction:
          "You are an acclaimed graded-reader children's and adult language author. You craft delightful, memorable CEFR-leveled stories built specifically from each study unit's vocabulary, always matching the target word length.",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: STORY_RESPONSE_SCHEMA,
      },
    });
    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), 22_000),
    );
    const response = await Promise.race([geminiCall, timeoutPromise]);
    if (!response) return null;

    const rawText = (response.text ?? "").trim();
    if (!rawText) return null;
    const parsed = JSON.parse(rawText) as {
      title?: string;
      arabicTitle?: string;
      synopsisArabic?: string;
      lines?: Array<{ target?: unknown; arabic?: unknown }>;
    };

    const { lines, arabicLines } = sanitizeGeneratedLines(parsed.lines ?? []);
    if (lines.length < 4) return null;

    const fallbackAnchor = focusWords[0]?.gloss || "التعلّم";
    return {
      title: (parsed.title || "").trim() || `Unit ${unitData.unitNumber}`,
      arabicTitle:
        (parsed.arabicTitle || "").trim() || `قصة الوحدة ${unitData.unitNumber}: ${fallbackAnchor}`,
      synopsisArabic:
        (parsed.synopsisArabic || "").trim() ||
        `${LEVEL_DIFFICULTY_AR[unitData.level] ?? LEVEL_DIFFICULTY_AR[0]} — مراحل ${unitData.stageStart} إلى ${unitData.stageEnd}.`,
      lines,
      arabicLines,
    };
  } catch {
    return null;
  }
}

const UNIT_STORY_ARCS: Array<Array<{ en: string; ar: string }>> = [
  [
    { en: "Steam curled above the corner bakery counter as travelers queued before the morning train.", ar: "تصاعد البخار فوق طاولة المخبز عند الزاوية بينما اصطف المسافرون قبل قطار الصباح." },
    { en: "A sudden platform announcement sent two strangers reaching for the same folded map.", ar: "دفع إعلان مفاجئ على الرصيف غريبين إلى مدّ أيديهما نحو الخريطة المطوية نفسها." },
    { en: "Comparing notes over warm cups turned confusion into clear directions.", ar: "حوّل تبادل الملاحظات فوق الأكواب الدافئة الارتباك إلى اتجاهات واضحة." },
    { en: "Before the whistle blew, they had mapped out the whole afternoon smoothly.", ar: "وقبل أن تطلق الصفارة، كانا قد خططا فترة العصر بأكملها بسلاسة." },
    { en: "Watching city spires shrink past the carriage window, the detour felt fortunate.", ar: "ومع تلاشي أبراج المدينة خلف نافذة العربة، بدا هذا الانعطاف موفقاً." },
  ],
  [
    { en: "Lanterns flickered beside the wooden dock while fishing skiffs unloaded silver crates.", ar: "تلألأت الفوانيس بجانب الرصيف الخشبي بينما أفرغت قوارب الصيد الصناديق الفضية." },
    { en: "Halfway down the pier, a sealed waterproof parcel caught the captain's curious glance.", ar: "في منتصف الرصيف، لفت طرد مختوم مقاوم للماء انتباه القبطان الفضولي." },
    { en: "Neighbors gathered calmly under the awning to trace who had left the bundle behind.", ar: "تجمع الجيران بهدوء تحت المظلة لتتبع من ترك الحزمة خلفه." },
    { en: "One unmistakable handwriting detail solved the puzzle within minutes.", ar: "وحلّ تفصيل خط يد لا تخطئه العين اللغز خلال دقائق." },
    { en: "Salt air cooled the evening breeze as the harbor quieted back into gentle waves.", ar: "أبرد هواء البحر نسيم المساء بينما هدأ الميناء عائداً إلى أمواجه اللطيفة." },
  ],
  [
    { en: "Sunlight slanted through tall library glass onto dusty encyclopedias waiting to be sorted.", ar: "انحدر ضوء الشمس عبر زجاج المكتبة العالي فوق الموسوعات المغبرة المنتظرة للفرز." },
    { en: "Tucked inside an astronomy atlas sat a yellowed photograph from forty years earlier.", ar: "داخل أطلس فلكي استقرت صورة فوتوغرافية مصفرة تعود لأربعين عاماً خلت." },
    { en: "Two curious students followed library shelf stamps down to the rooftop archive.", ar: "تتبع طالبان فضوليان أختام رفوف المكتبة صعوداً إلى أرشيف السطح." },
    { en: "Every clue aligned with crisp logic until the missing name appeared on the ledger.", ar: "تطابق كل دليل بمنطق واضح حتى ظهر الاسم المفقود في السجل." },
    { en: "Closing the heavy oak cover at dusk left the room glowing with quiet pride.", ar: "وترك إغلاق الغلاف البلوطي الثقيل عند الغسق الغرفة مشرقةً بفخر هادئ." },
  ],
  [
    { en: "Rain tapped steadily across copper gutters while musicians unpacked instruments backstage.", ar: "طرق المطر بثبات على المزاريب النحاسية بينما أخرج الموسيقيون آلاتهم خلف الكواليس." },
    { en: "Minutes before curtain call, a missing sheet-music folder sparked brisk teamwork.", ar: "وقبيل رفع الستار بدقائق، أطلق فقدان ملف نوتة موسيقية عملاً جماعياً سريعاً." },
    { en: "Each player hummed familiar bars from memory until harmonies locked cleanly together.", ar: "دندن كل عازف المقاطع المألوفة من الذاكرة حتى تلاحمت الألحان بنقاء." },
    { en: "Applause rolled warmly across the hall long after the final violin bow lifted.", ar: "تردد التصفيق بدفء عبر القاعة طويلاً بعد رفع قوس الكمان الأخير." },
    { en: "Stepping out onto wet pavement afterward felt lighter than expected.", ar: "وبالخروج نحو الرصيف المبتل بعدها، بدت الخطوات أخف مما كان متوقعاً." },
  ],
  [
    { en: "Mountain mist hovered above cedar orchards as harvest baskets filled row by row.", ar: "حام ضباب الجبل فوق بساتين الأرز بينما امتلأت سلال الحصاد صفاً تلو صف." },
    { en: "A broken wooden ladder paused work temporarily near the northern stone terrace.", ar: "أوقف سلم خشبي مكسور العمل مؤقتاً قرب المصطبة الحجرية الشمالية." },
    { en: "Quick rope knots and shared humor turned delay into an easy team break.", ar: "حوّلت عقد الحبال السريعة وروح الدعابة المشتركة التأخير إلى استراحة فريق لطيفة." },
    { en: "By late afternoon, crates stood stacked neatly beside the cooling courtyard fountain.", ar: "وبحلول آخر العصر، اصطفت الصناديق بأناقة بجانب نافورة الفناء المنعشة." },
    { en: "Sharing crisp apples at sunset tasted sweeter after steady shared effort.", ar: "وكان طعم التفاح الطازج عند الغروب أحلى بعد جهد جماعي ثابت." },
  ],
  [
    { en: "Inside the gleaming bicycle workshop, wrenches clinked rhythmically against spokes.", ar: "داخل ورشة الدراجات اللامعة، رنت المفاتيح بإيقاع منتظم على الأسلاك المعدنية." },
    { en: "A hurried courier wheeled in a flat tire ten minutes before closing time.", ar: "أدخل ساعٍ متعجل دراجةً بإطار مثقوب قبل الإغلاق بعشر دقائق." },
    { en: "Working calmly by workbench lamp light revealed a hidden splinter in the rim.", ar: "وكشف العمل الهادئ تحت مصباح الطاولة عن شظية مخفية في الإطار المعدني." },
    { en: "Patched and pumped tight, the wheel spun cleanly without a single wobble.", ar: "وبعد ترقيعها وضخ الهواء بإحكام، دارت العجلة بنقاء دون أي اهتزاز." },
    { en: "Evening headlights shimmered down the street as the courier waved back gratefully.", ar: "تلالأت مصابيح المساء على طول الشارع بينما لوّح الساعي مودعاً بامتنان." },
  ],
];

async function buildDeterministicUnitStory(
  unitData: LocalizedUnitData,
): Promise<{
  title: string;
  arabicTitle: string;
  synopsisArabic: string;
  lines: string[];
  arabicLines: string[];
}> {
  const level = unitData.level;
  const targetWords = PATH_STORY_WORD_TARGETS[level] ?? 100;
  const uniqueWords = deduplicateWords(unitData.words);
  const spotlight = pickSpotlightWords(uniqueWords, 8);

  // Deduplicate sentences across the 5 stages by normalized text
  const wordSet = new Set(uniqueWords.map((w) => w.target.toLowerCase()));
  const seenNorm = new Set<string>();
  const scoredSents: Array<{ sent: StageSentenceItem; hits: number; wc: number }> = [];

  for (const s of unitData.sentences) {
    if (!s.target || !s.gloss) continue;
    const norm = s.target
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]/gu, "");
    if (!norm || seenNorm.has(norm)) continue;
    seenNorm.add(norm);
    const tokens = s.target.toLowerCase().split(/\s+/);
    let hits = 0;
    for (const tok of tokens) {
      const clean = tok.replace(/[^\p{L}\p{N}]/gu, "");
      if (clean && wordSet.has(clean)) hits++;
    }
    scoredSents.push({ sent: s, hits, wc: tokens.length });
  }

  // Pace sentence length by CEFR level: A1 short & clear (~5-7 words), A2 (~7-9), B1+ progressively richer
  const idealWc = level === 0 ? 5 : level === 1 ? 8 : 9 + level * 2;
  scoredSents.sort((a, b) => {
    const da = Math.abs(a.wc - idealWc);
    const db = Math.abs(b.wc - idealWc);
    if (level <= 1) {
      return da - db || b.hits - a.hits;
    }
    return b.hits - a.hits || da - db || a.sent.id - b.sent.id;
  });

  const tpl = STORY_TEMPLATES_AR[(unitData.unitId * 7 + level * 3) % STORY_TEMPLATES_AR.length];
  const w1Target = spotlight[0]?.target || `Unit ${unitData.unitNumber}`;
  const w2Target = spotlight[1]?.target || spotlight[0]?.target || "Words";
  const w1Ar = spotlight[0]?.gloss || `الوحدة ${unitData.unitNumber}`;
  const w2Ar = spotlight[1]?.gloss || w1Ar;
  const baseEnTitle = tpl.titleEnFn(w1Target, w2Target, unitData.unitNumber);

  const arcBeats = UNIT_STORY_ARCS[unitData.unitId % UNIT_STORY_ARCS.length];

  // Translate framing beats + title cleanly in one fast batch when learning a non-English language
  const frameTexts = [...arcBeats.map((b) => b.en), baseEnTitle];
  const translatedFrames = isTargetForeignLang(unitData.lang)
    ? await translateUniqueStrings(frameTexts, unitData.lang as SupportedForeignLang, {
        chunkSize: 10,
        concurrency: 2,
      })
    : null;

  const lines: string[] = [];
  const arabicLines: string[] = [];

  const getFrame = (idx: number) => {
    const base = arcBeats[idx % arcBeats.length];
    const t = translatedFrames?.get(base.en)?.text || base.en;
    return { target: t, arabic: base.ar };
  };

  // Opening beat
  const open = getFrame(0);
  lines.push(open.target);
  arabicLines.push(open.arabic);

  let beatCursor = 1;
  let sentIdx = 0;
  let addedSents = 0;

  while (countStoryWords(lines, unitData.lang) < targetWords - 12 && sentIdx < scoredSents.length) {
    const item = scoredSents[sentIdx++].sent;
    const wc = item.target.trim().split(/\s+/).length;
    if (level === 0 && wc > 12 && scoredSents.length > 8) {
      continue;
    }
    lines.push(item.target.trim());
    arabicLines.push(item.gloss.trim());
    addedSents++;

    if (addedSents % 5 === 0 && beatCursor < arcBeats.length - 1) {
      const beat = getFrame(beatCursor++);
      lines.push(beat.target);
      arabicLines.push(beat.arabic);
    }
  }

  // If unit had fewer sentences than target word count, include remaining distinct unit sentences without repetition
  if (countStoryWords(lines, unitData.lang) < targetWords - 15) {
    for (const s of unitData.sentences) {
      if (!s.target || !s.gloss) continue;
      if (lines.includes(s.target.trim())) continue;
      lines.push(s.target.trim());
      arabicLines.push(s.gloss.trim());
      if (countStoryWords(lines, unitData.lang) >= targetWords - 12) break;
    }
  }

  // Closing beat
  const close = getFrame(arcBeats.length - 1);
  lines.push(close.target);
  arabicLines.push(close.arabic);

  const finalTitle = translatedFrames?.get(baseEnTitle)?.text || baseEnTitle;

  return {
    title: finalTitle,
    arabicTitle: tpl.titleFn(w1Ar, w2Ar, unitData.unitNumber),
    synopsisArabic: `قصة ممتعة مبنية على كلمات الوحدة ${unitData.unitNumber} (المراحل ${unitData.stageStart}–${unitData.stageEnd}).`,
    lines,
    arabicLines,
  };
}

async function computeLinePronsBase(
  lines: string[],
  learningLang: string,
): Promise<string[]> {
  const norm = normalizeTargetLang(learningLang);
  if (isTargetForeignLang(norm)) {
    const computed = await Promise.all(
      lines.map(async (line) => {
        try {
          const basePron = await computePhoneticForText(norm as SupportedForeignLang, line);
          return basePron || resolvePhoneticForUiLang({ learningLang: norm, uiLang: "ar", targetText: line, rawPron: "" });
        } catch {
          return resolvePhoneticForUiLang({ learningLang: norm, uiLang: "ar", targetText: line, rawPron: "" });
        }
      }),
    );
    return computed;
  }
  return lines.map((line) =>
    resolvePhoneticForUiLang({ learningLang: norm, uiLang: "ar", targetText: line, rawPron: "" }),
  );
}

const STORY_IN_FLIGHT = new Map<string, Promise<PersistedPathStory>>();
const STORY_MEM_CACHE = new Map<string, PersistedPathStory>();

function hasUntranslatedStoryLines(
  lang: string,
  srcTitle: string,
  tgtTitle: string,
  srcLines: string[],
  tgtLines: string[],
): boolean {
  if (!isTargetForeignLang(lang)) return false;
  if (isUntranslatedEnglishText(lang, srcTitle, tgtTitle, true)) return true;
  if (tgtLines.length === 0 || tgtLines.length !== srcLines.length) return true;
  let bad = 0;
  for (let i = 0; i < srcLines.length; i++) {
    if (isUntranslatedEnglishText(lang, srcLines[i], tgtLines[i], true)) {
      bad++;
    }
  }
  return bad > 0;
}

function isCachedPathStoryUntranslated(
  story: PersistedPathStory,
  lang: string,
  rawEnglishSet?: Set<string>,
): boolean {
  if (!isTargetForeignLang(lang)) return false;
  if (!Array.isArray(story.lines) || story.lines.length === 0) return true;
  const srcEnCheck = (line: string): boolean => {
    const clean = (line || "").trim();
    if (!clean) return true;
    const norm = clean.toLowerCase();
    if (rawEnglishSet && rawEnglishSet.has(norm) && clean.split(/\s+/).length >= 3) return true;
    return isUntranslatedEnglishText(lang, clean, clean, true);
  };
  if (!story.title || isUntranslatedEnglishText(lang, story.title, story.title, true)) {
    const words = (story.title || "").trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2 && /^[A-Za-z0-9\s'".,!?:-]+$/.test(story.title)) return true;
  }
  let bad = 0;
  for (const line of story.lines) {
    if (srcEnCheck(line)) bad++;
  }
  return bad >= Math.max(1, Math.floor(story.lines.length * 0.25));
}

async function ensurePersistedUnitStory(
  deps: PathStoriesHostDeps,
  unitId: number,
  rawLang: string,
): Promise<PersistedPathStory> {
  const safeUnitId = Math.max(0, Math.min(TOTAL_PATH_UNITS - 1, Math.floor(unitId)));
  const lang = normalizeTargetLang(rawLang) || "en";
  const memKey = `${lang}:${safeUnitId}`;

  const rawBundle = deps.getRawUnitBundle(safeUnitId);
  const rawEnglishSet = new Set<string>(
    rawBundle.sentences.map((s) => (s.target || "").trim().toLowerCase()).filter(Boolean),
  );

  const memHit = STORY_MEM_CACHE.get(memKey);
  if (
    memHit &&
    memHit.schemaVersion === 2 &&
    !isCachedPathStoryUntranslated(memHit, lang, rawEnglishSet)
  ) {
    return memHit;
  }

  const diskPath = getStoryDiskPath(lang, safeUnitId);
  const diskHit = readJsonFile<PersistedPathStory>(diskPath);
  if (
    diskHit &&
    diskHit.schemaVersion === 2 &&
    Array.isArray(diskHit.lines) &&
    diskHit.lines.length > 0 &&
    !isCachedPathStoryUntranslated(diskHit, lang, rawEnglishSet)
  ) {
    STORY_MEM_CACHE.set(memKey, diskHit);
    return diskHit;
  }

  const pending = STORY_IN_FLIGHT.get(memKey);
  if (pending) return pending;

  const task = (async (): Promise<PersistedPathStory> => {
    // Build the deterministic story from the RAW English/Arabic bundle (0ms) so we never
    // block for 45s translating all 200 stage items across 5 stages before opening a story.
    const rawUnitData: LocalizedUnitData = { ...rawBundle, lang: "en" };
    const rawStory = await buildDeterministicUnitStory(rawUnitData);
    const uniqueRawWords = deduplicateWords(rawBundle.words).slice(0, 60);

    let finalTitle = rawStory.title;
    let finalLines = rawStory.lines;
    let finalWordTargets = uniqueRawWords.map((w) => w.target);
    let canPersist = true;

    if (isTargetForeignLang(lang)) {
      const uniqueInputs = Array.from(
        new Set([rawStory.title, ...rawStory.lines, ...finalWordTargets].filter((s) => s.trim().length > 0)),
      );
      const trMap = await translateUniqueStrings(uniqueInputs, lang, {
        chunkSize: 16,
        concurrency: 3,
      });

      const resolveText = (src: string): string => trMap.get(src.trim())?.text?.trim() || src;

      finalTitle = resolveText(rawStory.title);
      finalLines = rawStory.lines.map(resolveText);
      finalWordTargets = uniqueRawWords.map((w) => resolveText(w.target));

      // One targeted retry pass for any title or story line that stayed untranslated
      const retryQueue: string[] = [];
      if (isUntranslatedEnglishText(lang, rawStory.title, finalTitle, true)) {
        retryQueue.push(rawStory.title);
      }
      for (let i = 0; i < rawStory.lines.length; i++) {
        if (isUntranslatedEnglishText(lang, rawStory.lines[i], finalLines[i], true)) {
          retryQueue.push(rawStory.lines[i]);
        }
      }
      if (retryQueue.length > 0) {
        const retryMap = await translateUniqueStrings(Array.from(new Set(retryQueue)), lang, {
          chunkSize: 8,
          concurrency: 2,
        });
        const retryTitle = retryMap.get(rawStory.title.trim())?.text?.trim();
        if (retryTitle && !isUntranslatedEnglishText(lang, rawStory.title, retryTitle, true)) {
          finalTitle = retryTitle;
        }
        finalLines = rawStory.lines.map((src, i) => {
          if (!isUntranslatedEnglishText(lang, src, finalLines[i], true)) return finalLines[i];
          const retryLine = retryMap.get(src.trim())?.text?.trim();
          return retryLine || finalLines[i];
        });
      }

      canPersist = !hasUntranslatedStoryLines(lang, rawStory.title, finalTitle, rawStory.lines, finalLines);
    } else if (isBritishLang(lang)) {
      finalTitle = toBritishEnglishText(rawStory.title);
      finalLines = rawStory.lines.map((line) => toBritishEnglishText(line));
      finalWordTargets = uniqueRawWords.map((w) => toBritishEnglishText(w.target));
    }

    const baseProns = await computeLinePronsBase(finalLines, lang);
    const wordCount = countStoryWords(finalLines, lang);

    const persisted: PersistedPathStory = {
      schemaVersion: 2,
      unitId: safeUnitId,
      level: rawBundle.level,
      lang,
      source: "curated",
      title: finalTitle,
      arabicTitle: rawStory.arabicTitle,
      synopsisArabic: rawStory.synopsisArabic,
      lines: finalLines,
      arabicLines: rawStory.arabicLines,
      baseProns,
      wordCount,
      unitWordsRaw: uniqueRawWords.map((w, i) => ({
        key: w.key,
        target: finalWordTargets[i] || w.target,
        glossAr: w.gloss,
        basePron: isTargetForeignLang(lang) ? "" : w.pron,
      })),
      createdAt: Date.now(),
    };

    if (canPersist) {
      STORY_MEM_CACHE.set(memKey, persisted);
      writeJsonFile(diskPath, persisted);
    }

    // Optional non-blocking background Gemini polish for future reads (never delays opening!)
    if (process.env.GEMINI_API_KEY && canPersist) {
      const geminiInput: LocalizedUnitData = {
        ...rawBundle,
        lang,
        words: uniqueRawWords.map((w, i) => ({
          ...w,
          target: finalWordTargets[i] || w.target,
        })),
      };
      void Promise.race([
        generateStoryWithGemini(geminiInput),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 12_000)),
      ])
        .then(async (geminiOut) => {
          if (!geminiOut) return;
          if (isCachedPathStoryUntranslated({ ...persisted, title: geminiOut.title, lines: geminiOut.lines }, lang, rawEnglishSet)) {
            return;
          }
          const aiProns = await computeLinePronsBase(geminiOut.lines, lang);
          const upgraded: PersistedPathStory = {
            ...persisted,
            source: "gemini",
            title: geminiOut.title,
            arabicTitle: geminiOut.arabicTitle,
            synopsisArabic: geminiOut.synopsisArabic,
            lines: geminiOut.lines,
            arabicLines: geminiOut.arabicLines,
            baseProns: aiProns,
            wordCount: countStoryWords(geminiOut.lines, lang),
            createdAt: Date.now(),
          };
          STORY_MEM_CACHE.set(memKey, upgraded);
          writeJsonFile(diskPath, upgraded);
        })
        .catch(() => {});
    }

    return persisted;
  })().finally(() => {
    STORY_IN_FLIGHT.delete(memKey);
  });

  STORY_IN_FLIGHT.set(memKey, task);
  return task;
}

const LOCALIZED_STORY_TRANSLATION_CACHE = new Map<
  string,
  {
    uiTitle: string;
    uiSynopsis: string;
    uiLines: string[];
    uiWordGlosses: string[];
  }
>();

export async function getPathStoryDetail(
  deps: PathStoriesHostDeps,
  unitId: number,
  rawLang: string,
  rawUiLang: string,
): Promise<PathStoryFull> {
  const safeUnitId = Math.max(0, Math.min(TOTAL_PATH_UNITS - 1, Math.floor(unitId)));
  const lang = normalizeTargetLang(rawLang) || "en";
  const uiLang = normalizeUiLang(rawUiLang);
  const persisted = await ensurePersistedUnitStory(deps, safeUnitId, lang);

  const level = Math.floor(safeUnitId / UNITS_PER_LEVEL);
  const unitInLevel = safeUnitId % UNITS_PER_LEVEL;
  const unitNumber = unitInLevel + 1;
  const stageStart = unitInLevel * 5 + 1;
  const stageEnd = stageStart + 4;
  const cefrCode = CEFR_CODES[level] ?? "A1";
  const targetWordCount = PATH_STORY_WORD_TARGETS[level] ?? 100;

  let uiTitle = persisted.arabicTitle;
  let uiSynopsis = persisted.synopsisArabic;
  let uiLines = persisted.arabicLines;
  let uiWordGlosses = persisted.unitWordsRaw.map((w) => w.glossAr);

  if (uiLang !== "ar") {
    const trKey = `${lang}:${safeUnitId}:${uiLang}:${persisted.createdAt}`;
    const cachedTr = LOCALIZED_STORY_TRANSLATION_CACHE.get(trKey);
    if (cachedTr) {
      uiTitle = cachedTr.uiTitle;
      uiSynopsis = cachedTr.uiSynopsis;
      uiLines = cachedTr.uiLines;
      uiWordGlosses = cachedTr.uiWordGlosses;
    } else {
      const entries = [
        { enKey: persisted.title, arabic: persisted.arabicTitle },
        { arabic: persisted.synopsisArabic },
        ...persisted.arabicLines.map((ar) => ({ arabic: ar })),
        ...persisted.unitWordsRaw.map((w) => ({
          enKey: w.key || w.target,
          arabic: w.glossAr,
        })),
      ];
      const translated = await localizeMeaningListAsync(entries, uiLang);
      uiTitle = translated[0] || persisted.arabicTitle;
      uiSynopsis = translated[1] || persisted.synopsisArabic;
      const linesOffset = 2;
      const linesEnd = linesOffset + persisted.arabicLines.length;
      uiLines = translated.slice(linesOffset, linesEnd);
      uiWordGlosses = translated.slice(linesEnd);
      LOCALIZED_STORY_TRANSLATION_CACHE.set(trKey, {
        uiTitle,
        uiSynopsis,
        uiLines,
        uiWordGlosses,
      });
    }
  }

  const localizedProns = persisted.lines.map((line, i) =>
    resolvePhoneticForUiLang({
      learningLang: lang,
      uiLang,
      targetText: line,
      rawPron: persisted.baseProns[i] || "",
    }),
  );

  const unitWordsWithProns = persisted.unitWordsRaw.map((w, i) => ({
    key: w.key,
    target: w.target,
    gloss: uiWordGlosses[i] || w.glossAr,
    pron: resolvePhoneticForUiLang({
      learningLang: lang,
      uiLang,
      targetText: w.target,
      rawPron: w.basePron || "",
    }),
  }));

  const unitWords = markUsedUnitWords(unitWordsWithProns, persisted.lines, lang);
  const usedWordsCount = unitWords.filter((w) => w.usedInStory).length;

  return {
    id: `unit-${safeUnitId}`,
    unitId: safeUnitId,
    level,
    cefrCode,
    unitNumber,
    stageStart,
    stageEnd,
    targetWordCount,
    synopsis: uiSynopsis,
    coverPreset: getUnitCoverPreset(safeUnitId),
    source: persisted.source,
    version: {
      title: persisted.title,
      lines: persisted.lines,
      pron: localizedProns,
      wordCount: persisted.wordCount,
      author: "nearfa",
    },
    arabic: {
      title: uiTitle,
      lines: uiLines,
    },
    unitWords,
    usedWordsCount,
  };
}

export async function getPathStoriesCatalog(
  deps: PathStoriesHostDeps,
  opts: {
    lang: string;
    uiLang: string;
    level?: number;
    search?: string;
    getLocalizedTuple?: (rawTarget: string, lang: string) => { target: string; gloss: string } | null;
  },
): Promise<PathStorySummary[]> {
  const lang = normalizeTargetLang(opts.lang) || "en";
  const uiLang = normalizeUiLang(opts.uiLang);
  const levelFilter = typeof opts.level === "number" ? opts.level : -1;
  const search = (opts.search || "").trim().toLowerCase();

  const items: PathStorySummary[] = [];
  const metaRows: Array<{
    unitId: number;
    level: number;
    unitNumber: number;
    stageStart: number;
    stageEnd: number;
    cefrCode: string;
    targetWordCount: number;
    coverPreset: string;
    cachedStory: PersistedPathStory | null;
    spotlightRaw: StageWordItem[];
    spotlightWords: Array<{ target: string; gloss: string }>;
    baseEnTitle: string;
    arabicTitle: string;
    synopsis: string;
  }> = [];

  const isForeign = isTargetForeignLang(lang);
  const toTranslateSet = new Set<string>();

  for (let unitId = 0; unitId < TOTAL_PATH_UNITS; unitId++) {
    const level = Math.floor(unitId / UNITS_PER_LEVEL);
    if (levelFilter >= 0 && level !== levelFilter) continue;

    const unitInLevel = unitId % UNITS_PER_LEVEL;
    const unitNumber = unitInLevel + 1;
    const stageStart = unitInLevel * 5 + 1;
    const stageEnd = stageStart + 4;
    const cefrCode = CEFR_CODES[level] ?? "A1";
    const targetWordCount = PATH_STORY_WORD_TARGETS[level] ?? 100;
    const coverPreset = getUnitCoverPreset(unitId);

    const rawBundle = deps.getRawUnitBundle(unitId);
    const rawEnglishSet = new Set<string>(
      rawBundle.sentences.map((s) => (s.target || "").trim().toLowerCase()).filter(Boolean),
    );
    const diskPath = getStoryDiskPath(lang, unitId);
    const rawCached =
      STORY_MEM_CACHE.get(`${lang}:${unitId}`) ?? readJsonFile<PersistedPathStory>(diskPath);
    const cachedStory =
      rawCached &&
      rawCached.schemaVersion === 2 &&
      !isCachedPathStoryUntranslated(rawCached, lang, rawEnglishSet)
        ? rawCached
        : null;

    const spotlightRaw = pickSpotlightWords(deduplicateWords(rawBundle.words), 5);
    const spotlightWords = spotlightRaw.map((w) => {
      const loc = opts.getLocalizedTuple?.(w.target, lang);
      const locTarget = loc?.target?.trim() || "";
      const hasValidLoc =
        isForeign && locTarget && !isUntranslatedEnglishText(lang, w.target, locTarget, false);
      if (isForeign && !hasValidLoc) {
        toTranslateSet.add(w.target.trim());
      }
      return {
        target: hasValidLoc ? locTarget : w.target,
        gloss: loc?.gloss || w.gloss,
      };
    });

    const tpl = STORY_TEMPLATES_AR[unitId % STORY_TEMPLATES_AR.length];
    const rawW1 = spotlightRaw[0]?.target || `Unit ${unitNumber}`;
    const rawW2 = spotlightRaw[1]?.target || spotlightRaw[0]?.target || "Words";
    const w1Ar = spotlightWords[0]?.gloss || `الوحدة ${unitNumber}`;
    const w2Ar = spotlightWords[1]?.gloss || w1Ar;

    const baseEnTitle = tpl.titleEnFn(rawW1, rawW2, unitNumber);
    if (isForeign && !cachedStory?.title) {
      toTranslateSet.add(baseEnTitle);
    }

    const arabicTitle = cachedStory?.arabicTitle || tpl.titleFn(w1Ar, w2Ar, unitNumber);
    const synopsis =
      cachedStory?.synopsisArabic ||
      `${LEVEL_DIFFICULTY_AR[level] ?? LEVEL_DIFFICULTY_AR[0]} · المراحل ${stageStart}–${stageEnd}`;

    metaRows.push({
      unitId,
      level,
      unitNumber,
      stageStart,
      stageEnd,
      cefrCode,
      targetWordCount,
      coverPreset,
      cachedStory,
      spotlightRaw,
      spotlightWords,
      baseEnTitle,
      arabicTitle,
      synopsis,
    });
  }

  let trMap: Map<string, { text: string; pron: string }> | null = null;
  if (isForeign && toTranslateSet.size > 0) {
    trMap = await translateUniqueStrings(Array.from(toTranslateSet), lang, {
      chunkSize: 30,
      concurrency: 4,
    });
  }

  const isBadPathTitle = (src: string, tgt: string): boolean => {
    if (!tgt) return true;
    if (isTargetForeignLang(lang) && isUntranslatedEnglishText(lang, src, tgt, true)) return true;
    return /\b(Rain Over|Before Midnight|At the Harbor|The Missing Sketch|The Night Train|The Locked Notebook|Signal Between|Dawn Market|Postcard from the Lighthouse|Backstage With|Snowbound With|The Archive Key)\b/i.test(
      tgt,
    );
  };

  let retryMap: Map<string, { text: string; pron: string }> | null = null;
  if (isForeign) {
    const retryInputs: string[] = [];
    for (const row of metaRows) {
      if (row.cachedStory?.title) continue;
      const first = trMap?.get(row.baseEnTitle)?.text?.trim() || row.baseEnTitle;
      if (isBadPathTitle(row.baseEnTitle, first)) {
        retryInputs.push(row.baseEnTitle.toLowerCase());
      }
    }
    if (retryInputs.length > 0) {
      retryMap = await translateUniqueStrings(Array.from(new Set(retryInputs)), lang, {
        chunkSize: 12,
        concurrency: 2,
      });
    }
  }

  for (const row of metaRows) {
    const rawFirst = trMap?.get(row.baseEnTitle)?.text?.trim() || row.baseEnTitle;
    const retryHit = retryMap?.get(row.baseEnTitle.toLowerCase())?.text?.trim();
    const resolvedTitle = row.cachedStory?.title
      ? row.cachedStory.title
      : isForeign
        ? (retryHit && !isBadPathTitle(row.baseEnTitle, retryHit)
            ? retryHit
            : !isBadPathTitle(row.baseEnTitle, rawFirst)
              ? rawFirst
              : retryHit || rawFirst)
        : isBritishLang(lang)
          ? toBritishEnglishText(row.baseEnTitle)
          : row.baseEnTitle;

    const resolvedSpotlight = row.spotlightWords.map((sw, idx) => {
      const enSrc = row.spotlightRaw[idx]?.target?.trim() || sw.target;
      if (isForeign && isUntranslatedEnglishText(lang, enSrc, sw.target, false)) {
        const hit = trMap?.get(enSrc)?.text?.trim();
        if (hit) return { ...sw, target: hit };
      }
      return sw;
    });

    items.push({
      id: `unit-${row.unitId}`,
      unitId: row.unitId,
      level: row.level,
      cefrCode: row.cefrCode,
      unitNumber: row.unitNumber,
      stageStart: row.stageStart,
      stageEnd: row.stageEnd,
      title: resolvedTitle,
      arabicTitle: row.arabicTitle,
      wordCount: row.cachedStory?.wordCount || row.targetWordCount,
      targetWordCount: row.targetWordCount,
      parts: row.cachedStory?.lines.length || Math.max(10, Math.round(row.targetWordCount / 11)),
      coverPreset: row.coverPreset,
      spotlightWords: resolvedSpotlight,
      synopsis: row.synopsis,
      isAiGenerated: row.cachedStory?.source === "gemini",
    });
  }

  // Localize titles & spotlight glosses if UI language is not Arabic
  if (uiLang !== "ar" && items.length > 0) {
    const entries: Array<{ enKey?: string; arabic?: string }> = [];
    for (const item of items) {
      entries.push({ enKey: item.title, arabic: item.arabicTitle });
      entries.push({ arabic: item.synopsis });
      for (const sw of item.spotlightWords) {
        entries.push({ enKey: sw.target, arabic: sw.gloss });
      }
    }
    const translated = await localizeMeaningListAsync(entries, uiLang);
    let cursor = 0;
    for (const item of items) {
      item.arabicTitle = translated[cursor++] || item.arabicTitle;
      item.synopsis = translated[cursor++] || item.synopsis;
      item.spotlightWords = item.spotlightWords.map((sw) => ({
        target: sw.target,
        gloss: translated[cursor++] || sw.gloss,
      }));
    }
  }

  if (!search) return items;

  return items.filter(
    (item) =>
      item.title.toLowerCase().includes(search) ||
      item.arabicTitle.toLowerCase().includes(search) ||
      item.cefrCode.toLowerCase().includes(search) ||
      `الوحدة ${item.unitNumber}`.includes(search) ||
      `unit ${item.unitNumber}`.includes(search) ||
      item.spotlightWords.some(
        (sw) =>
          sw.target.toLowerCase().includes(search) ||
          sw.gloss.toLowerCase().includes(search),
      ),
  );
}
