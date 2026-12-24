import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { isBritishLang, toBritishEnglishText } from "./britishEnglish.ts";
import { getMultilingualWordOverride } from "./coreStageMultilingual.ts";
import {
  getOxfordPassiveLocalizedLevelUnits,
  getOxfordRawLevels,
  type OxfordWord,
} from "./oxfordService.ts";
import { countStoryWords, PATH_STORY_WORD_TARGETS } from "./pathStoriesService.ts";
import { resolvePhoneticForUiLang } from "./phoneticByUiEngine.ts";
import {
  cachePath,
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
const OXFORD_STORIES_CACHE_DIR = path.join(__dirname, "..", "data", "oxford-stories");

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

const NON_SPACE_LANGS = new Set(["ja", "zh", "yue", "th", "km", "my"]);

const STOP_WORDS = new Set([
  "the", "a", "an", "in", "on", "at", "to", "of", "for", "and", "or", "but",
  "is", "are", "was", "were", "be", "am", "it", "he", "she", "we", "they",
  "you", "i", "my", "your", "his", "her", "this", "that", "these", "those",
  "with", "from", "by", "as", "so", "not", "no", "yes",
]);

const LEVEL_DIFFICULTY_AR = [
  "قصة أوكسفورد مبسّطة جداً بكلمات الوحدة",
  "قصة أوكسفورد يومية سهلة بمفردات الوحدة",
  "قصة أوكسفورد متوسطة متماسكة بمفردات الوحدة",
  "قصة أوكسفورد غنية بالتفاصيل من كلمات الوحدة",
  "قصة أوكسفورد متقدمة بأسلوب تعبيري رصين",
  "قصة أوكسفورد احترافية شاملة بمفردات الوحدة",
] as const;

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
    sentenceGuide:
      "12 to 15 very short, crystal-clear beginner sentences (5 to 9 words each). Total MUST be close to 95-115 words.",
    styleGuide:
      "Ultra-simple, warm, encouraging absolute-beginner story with friendly dialogue, present simple tense, and natural repetition of the Oxford unit words so the learner feels thrilled reading effortlessly.",
  },
  1: {
    cefr: "A2",
    targetWords: 250,
    sentenceGuide:
      "20 to 25 clear everyday sentences (8 to 14 words each). Total MUST be close to 235-270 words.",
    styleGuide:
      "Cheerful elementary story about everyday errands, travel, café visits, or friendship with simple past and present tenses and easy connectors.",
  },
  2: {
    cefr: "B1",
    targetWords: 450,
    sentenceGuide:
      "28 to 34 engaging sentences (11 to 18 words each). Total MUST be close to 430-480 words.",
    styleGuide:
      "Engaging intermediate story with a clear setting, small turning point, authentic natural dialogue, character motivation, and rewarding resolution.",
  },
  3: {
    cefr: "B2",
    targetWords: 650,
    sentenceGuide:
      "36 to 44 expressive sentences. Total MUST be close to 620-690 words.",
    styleGuide:
      "Rich upper-intermediate narrative featuring vivid atmosphere, idioms, nuanced dialogue, and cohesive storytelling.",
  },
  4: {
    cefr: "C1",
    targetWords: 850,
    sentenceGuide:
      "44 to 54 sophisticated sentences. Total MUST be close to 810-890 words.",
    styleGuide:
      "Advanced literary short story with nuanced vocabulary, refined transitions, depth of character, and expressive detail.",
  },
  5: {
    cefr: "C2",
    targetWords: 1000,
    sentenceGuide:
      "50 to 62 masterful sentences. Total MUST be close to 960-1080 words.",
    styleGuide:
      "Mastery-level narrative with native literary cadence, evocative imagery, thoughtful reflection, and seamless integration of advanced Oxford C2 lexicon.",
  },
};

const STORY_TEMPLATES: Array<{
  titleArFn: (w1: string, w2: string, gNum: number) => string;
  titleEnFn: (w1: string, w2: string, gNum: number) => string;
}> = [
  { titleArFn: (w1) => `حكاية «${w1}» عند الساحة`, titleEnFn: (w1) => `At the Square with "${w1}"` },
  { titleArFn: (w1, w2) => `لقاء «${w1}» و«${w2}»`, titleEnFn: (w1, w2) => `Where ${w1} Met ${w2}` },
  { titleArFn: (w1) => `طريقٌ عبر «${w1}»`, titleEnFn: (w1) => `A Road Through ${w1}` },
  { titleArFn: (w1, w2) => `مفكرة «${w1}» و«${w2}»`, titleEnFn: (w1, w2) => `Field Notes on ${w1} & ${w2}` },
  { titleArFn: (w1) => `مصباح «${w1}»`, titleEnFn: (w1) => `The Lantern of ${w1}` },
  { titleArFn: (w1, w2) => `مساء «${w1}» و«${w2}»`, titleEnFn: (w1, w2) => `Evening Over ${w1} and ${w2}` },
  { titleArFn: (w1) => `صوتٌ من «${w1}»`, titleEnFn: (w1) => `A Voice from ${w1}` },
  { titleArFn: (w1, w2) => `وعد «${w1}» و«${w2}»`, titleEnFn: (w1, w2) => `The Promise of ${w1} & ${w2}` },
  { titleArFn: (w1) => `غرفة «${w1}» المضيئة`, titleEnFn: (w1) => `The Bright Room of ${w1}` },
  { titleArFn: (w1, w2) => `خيط «${w1}» وإبرة «${w2}»`, titleEnFn: (w1, w2) => `${w1} and ${w2}: A Close Look` },
];

const OXFORD_STORY_ARCS: Array<Array<{ en: string; ar: string }>> = [
  [
    { en: "Early tram bells echoed along the stone boulevard as two colleagues swapped brief morning plans.", ar: "رنّت أجراس الترام المبكرة على طول الجادة الحجرية بينما تبادل زميلان خطط الصباح السريعة." },
    { en: "Midway across the square, a sudden shop-window clue shifted their whole itinerary.", ar: "وفي منتصف الساحة، غيّر دليل مفاجئ في واجهة متجر مسار رحلتهما بالكامل." },
    { en: "Checking small notebooks beside a shaded fountain narrowed down the best choice.", ar: "وضيّقت مراجعة الدفاتر الصغيرة بجانب النافورة المظللة أفضل خيار ممكن." },
    { en: "By late dusk, every puzzle piece clicked effortlessly into place.", ar: "وبحلول الغسق المتأخر، استقرت كل قطعة من الأحجية بسلاسة في مكانها." },
    { en: "Walking home beneath warm lamps felt calmer than either expected.", ar: "وبدا المشي إلى البيت تحت المصابيح الدافئة أهدأ مما توقع أي منهما." },
  ],
  [
    { en: "Fog draped softly around timber boathouses while rowers checked oars beside the dock.", ar: "انسدل الضباب بنعومة حول بيوت القوارب الخشبية بينما تفقد المجدفون المجاديف قرب الرصيف." },
    { en: "Farther along the marsh reed bed, a faint radio call asked for quick directions.", ar: "وعلى امتداد القصب الأبعد، طلب نداء لاسلكي خافت اتجاهات سريعة." },
    { en: "Clear calm instructions guided the small craft cleanly around hidden sandbanks.", ar: "وأرشدت التعليمات الواضحة الهادئة القارب الصغير بأمان حول الضفاف الرملية الخفية." },
    { en: "Once safely moored, warm tea mugs clinked gratefully against wooden benches.", ar: "وما إن رسا بأمان، حتى رنت أكواب الشاي الدافئة بامتنان فوق المقاعد الخشبية." },
    { en: "Clearing skies revealed silver reflections dancing gently across quiet water.", ar: "وكشفت السماء الصافية انعكاسات فضية ترقص بلطف فوق الماء الساكن." },
  ],
  [
    { en: "Chalk outlines crossed the studio floor as young designers measured every wooden corner twice.", ar: "تقاطعت خطوط الطباشير على أرضية المرسم بينما قاس المصممون الشبان كل زاوية خشبية مرتين." },
    { en: "Testing prototypes uncovered a clever hinge adjustment nobody had sketched initially.", ar: "وكشف اختبار النماذج الأولية عن تعديل ذكي للمفصلة لم يرسمه أحد في البداية." },
    { en: "Steady patience turned awkward scraps into a sturdy folding table.", ar: "وحوّل الصبر الثابت القطع المهملة إلى طاولة قابلة للطي متينة." },
    { en: "Visitors testing the latch smiled immediately at how quietly it closed.", ar: "وابتسم الزوار الذين اختبروا المزلاج فوراً لهدوء إغلاقه." },
    { en: "Sweeping away fine cedar dust rounded off a deeply satisfying shift.", ar: "وأتم كنس غبار الأرز الناعم وردية عمل مُرضية للغاية." },
  ],
  [
    { en: "Raindrops drummed softly onto botanical greenhouse panes as volunteers labeled autumn seed trays.", ar: "نقرت قطرات المطر بنعومة على ألواح الدفيئة النباتية بينما دوّن المتطوعون ملصقات صواني البذور." },
    { en: "A misplaced envelope near the watering can held heirloom pepper seeds from 1998.", ar: "واحتوى مظروف تائه قرب إبريق الري على بذور فلفل تراثية من عام ١٩٩٨." },
    { en: "Careful warmth and moist cedar compost gave fragile embryos a fresh start.", ar: "ومنح الدفء المدروس وسماد الأرز الرطب الأجنة الهشة بداية جديدة." },
    { en: "Days later, crisp green cotyledons lifted proudly beneath misted roof glass.", ar: "وبعد أيام، ارتفعت الفلقات الخضراء النضرة بفخر تحت زجاج السقف الندي." },
    { en: "Each small seedling felt like a quiet message sent straight to spring.", ar: "وبدت كل شتلة صغيرة كرسالة هادئة مُرسلة مباشرة نحو الربيع." },
  ],
  [
    { en: "Desert stars still lingered above basalt ridges when field astronomers folded brass tripods.", ar: "ما زالت نجوم الصحراء تتلألأ فوق التلال البازلتية عندما طوى الفلكيون الحوامل النحاسية." },
    { en: "Comparing horizon notes over cardamom coffee confirmed an unusual atmospheric shimmer.", ar: "وأكدت مقارنة ملاحظات الأفق على قهوة الهيل وميضاً جوياً غير معتاد." },
    { en: "Sketching exact elevation angles preserved clean evidence for the winter archive.", ar: "وحفظ رسم زوايا الارتفاع الدقيقة دليلاً نقياً لأرشيف الشتاء." },
    { en: "First sunrise warmth painted distant canyon walls in copper and rose.", ar: "ولون دفء الشروق الأول جدران الوادي البعيدة بالنحاسي والوردي." },
    { en: "Packing notebooks neatly into canvas satchels felt like closing a rewarding chapter.", ar: "وبدا توضيب الدفاتر بأناقة داخل حقائب القماش كإغلاق فصل مجزٍ." },
  ],
];

export interface OxfordStoryUnitWord {
  key: string;
  target: string;
  gloss: string;
  pron: string;
  usedInStory: boolean;
}

export interface OxfordStorySummary {
  id: string;
  levelId: string;
  level: number;
  cefrCode: string;
  groupIdx: number;
  totalGroups: number;
  unitNumber: number;
  unitStart: number;
  unitEnd: number;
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

export interface OxfordStoryFull {
  id: string;
  levelId: string;
  level: number;
  cefrCode: string;
  groupIdx: number;
  totalGroups: number;
  nextGroupIdx: number | null;
  unitNumber: number;
  unitStart: number;
  unitEnd: number;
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
  unitWords: OxfordStoryUnitWord[];
  usedWordsCount: number;
}

interface PersistedOxfordStory {
  schemaVersion: number;
  levelId: string;
  groupIdx: number;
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
      description: "Ordered list of story sentences/lines matching the CEFR level and word length.",
      items: {
        type: Type.OBJECT,
        properties: {
          target: {
            type: Type.STRING,
            description: "One clear sentence in the target language.",
          },
          arabic: {
            type: Type.STRING,
            description: "Accurate natural Arabic translation of that sentence.",
          },
        },
        required: ["target", "arabic"],
      },
    },
  },
  required: ["title", "arabicTitle", "synopsisArabic", "lines"],
};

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

function getGroupCoverPreset(levelIdx: number, groupIdx: number): string {
  return COVER_PRESET_IDS[(levelIdx * 7 + groupIdx) % COVER_PRESET_IDS.length];
}

function getStoryDiskPath(lang: string, levelId: string, groupIdx: number): string {
  const cleanLang = normalizeTargetLang(lang).replace(/[^a-z0-9-]/g, "") || "en";
  const cleanLvl = levelId.replace(/[^a-z0-9-]/gi, "") || "ox-a1";
  return path.join(OXFORD_STORIES_CACHE_DIR, cleanLang, `${cleanLvl}-g${groupIdx}.json`);
}

function pickSpotlight<T extends { target: string }>(words: T[], limit = 6): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const w of words) {
    const t = (w.target || "").trim();
    const low = t.toLowerCase();
    if (!t || t.length < 2 || seen.has(low) || STOP_WORDS.has(low)) continue;
    seen.add(low);
    out.push(w);
    if (out.length >= limit) break;
  }
  if (out.length < limit) {
    for (const w of words) {
      const t = (w.target || "").trim();
      const low = t.toLowerCase();
      if (!t || seen.has(low)) continue;
      seen.add(low);
      out.push(w);
      if (out.length >= limit) break;
    }
  }
  return out;
}

function markUsedWords(
  words: Array<{ key: string; target: string; gloss: string; pron: string }>,
  storyLines: string[],
  lang: string,
): OxfordStoryUnitWord[] {
  const baseLang = normalizeTargetLang(lang).split("-")[0];
  const fullText = storyLines.join(" ");
  const fullLower = fullText.toLowerCase();
  const isNoSpace = NON_SPACE_LANGS.has(baseLang);
  const tokenSet = new Set(
    fullLower
      .split(/[\s.,!?;:"'“”‘’«»()[\]{}…؟。！？،؛、\-–—/]+/)
      .filter(Boolean),
  );

  const mapped = words.map((w) => {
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

  return [...mapped.filter((w) => w.usedInStory), ...mapped.filter((w) => !w.usedInStory)];
}

async function generateOxfordStoryWithGemini(opts: {
  levelIdx: number;
  cefrCode: string;
  groupIdx: number;
  startUnitNumber: number;
  endUnitNumber: number;
  lang: string;
  words: OxfordWord[];
}): Promise<{
  title: string;
  arabicTitle: string;
  synopsisArabic: string;
  lines: string[];
  arabicLines: string[];
} | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  const spec = LEVEL_PROMPTS[opts.levelIdx] ?? LEVEL_PROMPTS[0];
  const langNameEn = getLangDisplayNameEn(opts.lang);
  const langNameAr = isTargetForeignLang(opts.lang)
    ? LANG_NAME_AR[opts.lang as SupportedForeignLang]
    : opts.lang === "en-gb"
      ? "البريطانية"
      : "الإنجليزية";

  const vocabList = opts.words
    .map((w, i) => `${i + 1}. "${w.target}" [${w.posAr}] (${w.meaningAr})`)
    .join("\n");

  const sampleContext = opts.words
    .filter((w) => w.exampleEn && w.exampleAr)
    .slice(0, 6)
    .map((w) => `- ${w.exampleEn} -> ${w.exampleAr}`)
    .join("\n");

  const variantNote = isBritishLang(opts.lang)
    ? "Use strictly natural British English spelling and phrasing (colour, favourite, lift, flat, pavement, autumn)."
    : "";

  const prompt = [
    `Compose a memorable, engaging short story in ${langNameEn} (${langNameAr}) for Oxford Path Unit ${opts.groupIdx} (Stages ${opts.startUnitNumber}–${opts.endUnitNumber}) at CEFR level ${spec.cefr}.`,
    variantNote,
    "",
    `LENGTH & CEFR CALIBRATION:`,
    `- Target word count: ~${spec.targetWords} words.`,
    `- Sentence structure: ${spec.sentenceGuide}`,
    `- Style: ${spec.styleGuide}`,
    "",
    `OXFORD UNIT VOCABULARY (20 target words — weave as many as fit naturally in exact or simple conjugated form):`,
    vocabList,
    "",
    sampleContext ? `OXFORD SAMPLE EXAMPLES FOR CONTEXT:\n${sampleContext}\n` : "",
    `RULES:`,
    `1. Pair every sentence in "lines[i].target" 1-to-1 with its accurate Arabic translation in "lines[i].arabic".`,
    `2. Make sure beginners at A1 genuinely enjoy and understand every single line.`,
    `3. No markdown, bullet numbers, or stray meta notes.`,
    `4. Return valid JSON matching the schema.`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const call = ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction:
          "You are a master graded-reader author specializing in Oxford 5000 CEFR curriculum stories. Craft joyful, natural, coherent stories graded to the exact CEFR level and target word count.",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: STORY_RESPONSE_SCHEMA,
      },
    });
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 22_000));
    const response = await Promise.race([call, timeout]);
    if (!response) return null;

    const rawText = (response.text ?? "").trim();
    if (!rawText) return null;
    const parsed = JSON.parse(rawText) as {
      title?: string;
      arabicTitle?: string;
      synopsisArabic?: string;
      lines?: Array<{ target?: unknown; arabic?: unknown }>;
    };

    const lines: string[] = [];
    const arabicLines: string[] = [];
    for (const item of parsed.lines ?? []) {
      const t = typeof item?.target === "string" ? item.target.replace(/\s+/g, " ").trim() : "";
      const a = typeof item?.arabic === "string" ? item.arabic.replace(/\s+/g, " ").trim() : "";
      if (!t || !a) continue;
      lines.push(t);
      arabicLines.push(a);
    }
    if (lines.length < 4) return null;

    const firstWord = opts.words[0];
    return {
      title: (parsed.title || "").trim() || `Oxford ${opts.cefrCode} · Unit ${opts.groupIdx}`,
      arabicTitle:
        (parsed.arabicTitle || "").trim() ||
        `قصة وحدة أوكسفورد ${opts.groupIdx}: ${firstWord?.meaningAr || opts.cefrCode}`,
      synopsisArabic:
        (parsed.synopsisArabic || "").trim() ||
        `${LEVEL_DIFFICULTY_AR[opts.levelIdx] ?? LEVEL_DIFFICULTY_AR[0]} — مراحل ${opts.startUnitNumber} إلى ${opts.endUnitNumber}.`,
      lines,
      arabicLines,
    };
  } catch {
    return null;
  }
}

async function buildDeterministicOxfordStory(opts: {
  levelIdx: number;
  cefrCode: string;
  groupIdx: number;
  startUnitNumber: number;
  endUnitNumber: number;
  lang: string;
  words: OxfordWord[];
}): Promise<{
  title: string;
  arabicTitle: string;
  synopsisArabic: string;
  lines: string[];
  arabicLines: string[];
}> {
  const targetWords = PATH_STORY_WORD_TARGETS[opts.levelIdx] ?? 100;
  const spotlight = pickSpotlight(opts.words, 6);
  const w1 = spotlight[0] ?? opts.words[0];
  const w2 = spotlight[1] ?? spotlight[0] ?? opts.words[1];
  const tpl = STORY_TEMPLATES[(opts.levelIdx * 5 + opts.groupIdx) % STORY_TEMPLATES.length];
  const baseEnTitle = tpl.titleEnFn(w1?.target || "Story", w2?.target || "Words", opts.groupIdx);
  const arabicTitle = tpl.titleArFn(
    w1?.meaningAr || `الوحدة ${opts.groupIdx}`,
    w2?.meaningAr || "",
    opts.groupIdx,
  );

  // Collect all unique example sentences across all 20 Oxford words (up to 40 sentences!)
  const candidateSents: Array<{ target: string; arabic: string; wc: number }> = [];
  const seenNorm = new Set<string>();

  const pushExample = (t?: string, a?: string) => {
    if (!t || !a) return;
    const cleanT = t.replace(/\s+/g, " ").trim();
    const cleanA = a.replace(/\s+/g, " ").trim();
    const norm = cleanT.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    if (!norm || seenNorm.has(norm)) return;
    seenNorm.add(norm);
    candidateSents.push({
      target: cleanT,
      arabic: cleanA,
      wc: cleanT.split(/\s+/).filter(Boolean).length,
    });
  };

  for (const w of opts.words) {
    pushExample(w.exampleEn, w.exampleAr);
  }
  for (const w of opts.words) {
    pushExample(w.example2En, w.example2Ar);
  }

  // Sort for gentle readability at A1/A2
  const idealWc = opts.levelIdx === 0 ? 6 : opts.levelIdx === 1 ? 9 : 12 + opts.levelIdx * 2;
  candidateSents.sort((a, b) => Math.abs(a.wc - idealWc) - Math.abs(b.wc - idealWc));

  const arcBeats = OXFORD_STORY_ARCS[(opts.levelIdx * 7 + opts.groupIdx) % OXFORD_STORY_ARCS.length];
  const frameTexts = [...arcBeats.map((b) => b.en), baseEnTitle];
  const translatedFrames = isTargetForeignLang(opts.lang)
    ? await translateUniqueStrings(frameTexts, opts.lang as SupportedForeignLang, {
        chunkSize: 10,
        concurrency: 2,
      })
    : null;

  const getBeat = (idx: number) => {
    const base = arcBeats[idx % arcBeats.length];
    const targetText = isBritishLang(opts.lang)
      ? toBritishEnglishText(base.en)
      : translatedFrames?.get(base.en)?.text || base.en;
    return { target: targetText, arabic: base.ar };
  };

  const lines: string[] = [];
  const arabicLines: string[] = [];

  const open = getBeat(0);
  lines.push(open.target);
  arabicLines.push(open.arabic);

  let beatIdx = 1;
  let sentIdx = 0;
  let added = 0;
  while (countStoryWords(lines, opts.lang) < targetWords - 12 && sentIdx < candidateSents.length) {
    const s = candidateSents[sentIdx++];
    if (opts.levelIdx === 0 && s.wc > 12 && candidateSents.length > 8) continue;
    lines.push(s.target);
    arabicLines.push(s.arabic);
    added++;
    if (added % 5 === 0 && beatIdx < arcBeats.length - 1) {
      const beat = getBeat(beatIdx++);
      lines.push(beat.target);
      arabicLines.push(beat.arabic);
    }
  }

  // Top-up if remaining unused examples needed to hit higher CEFR word targets (B2/C1/C2)
  if (countStoryWords(lines, opts.lang) < targetWords - 15) {
    for (const s of candidateSents) {
      if (lines.includes(s.target)) continue;
      lines.push(s.target);
      arabicLines.push(s.arabic);
      if (countStoryWords(lines, opts.lang) >= targetWords - 12) break;
    }
  }

  const close = getBeat(arcBeats.length - 1);
  lines.push(close.target);
  arabicLines.push(close.arabic);

  const finalTitle = isBritishLang(opts.lang)
    ? toBritishEnglishText(baseEnTitle)
    : translatedFrames?.get(baseEnTitle)?.text || baseEnTitle;

  return {
    title: finalTitle,
    arabicTitle,
    synopsisArabic: `${LEVEL_DIFFICULTY_AR[opts.levelIdx] ?? LEVEL_DIFFICULTY_AR[0]} — مراحل ${opts.startUnitNumber} إلى ${opts.endUnitNumber}.`,
    lines,
    arabicLines,
  };
}

async function computeLinePronsBase(lines: string[], lang: string): Promise<string[]> {
  const norm = normalizeTargetLang(lang);
  if (isTargetForeignLang(norm)) {
    return Promise.all(
      lines.map(async (line) => {
        try {
          const basePron = await computePhoneticForText(norm as SupportedForeignLang, line);
          return (
            basePron ||
            resolvePhoneticForUiLang({ learningLang: norm, uiLang: "ar", targetText: line, rawPron: "" })
          );
        } catch {
          return resolvePhoneticForUiLang({ learningLang: norm, uiLang: "ar", targetText: line, rawPron: "" });
        }
      }),
    );
  }
  return lines.map((line) =>
    resolvePhoneticForUiLang({ learningLang: norm, uiLang: "ar", targetText: line, rawPron: "" }),
  );
}

const OX_STORY_MEM_CACHE = new Map<string, PersistedOxfordStory>();
const OX_STORY_IN_FLIGHT = new Map<string, Promise<PersistedOxfordStory | null>>();

function resolveLevelIdxFromId(levelId: string): number {
  const levels = getOxfordRawLevels();
  const clean = (levelId || "").trim().toLowerCase();
  const normalized = clean === "ox-c1" || clean === "ox-c2" ? "ox-b2" : clean;
  const idx = levels.findIndex((l) => l.levelId === normalized);
  return idx >= 0 ? idx : 0;
}

function isCachedOxfordStoryUntranslated(
  story: PersistedOxfordStory,
  lang: string,
  rawEnglishSet?: Set<string>,
): boolean {
  if (!isTargetForeignLang(lang)) return false;
  if (!Array.isArray(story.lines) || story.lines.length === 0) return true;
  if (!story.title || isUntranslatedEnglishText(lang, story.title, story.title, true)) {
    const words = (story.title || "").trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2 && /^[A-Za-z0-9\s'".,!?:-]+$/.test(story.title)) return true;
  }
  let bad = 0;
  for (const line of story.lines) {
    const clean = (line || "").trim();
    if (!clean) {
      bad++;
      continue;
    }
    if (rawEnglishSet && rawEnglishSet.has(clean.toLowerCase()) && clean.split(/\s+/).length >= 3) {
      bad++;
      continue;
    }
    if (isUntranslatedEnglishText(lang, clean, clean, true)) bad++;
  }
  return bad >= Math.max(1, Math.floor(story.lines.length * 0.25));
}

async function ensurePersistedOxfordStory(
  levelId: string,
  groupIdx: number,
  rawLang: string,
): Promise<PersistedOxfordStory | null> {
  const levels = getOxfordRawLevels();
  const levelIdx = levels.findIndex((l) => l.levelId === levelId);
  if (levelIdx < 0) return null;
  const levelMeta = levels[levelIdx];
  const totalGroups = Math.max(1, Math.ceil(levelMeta.units.length / 4));
  const safeGroupIdx = Math.max(1, Math.min(totalGroups, Math.floor(groupIdx)));

  const startIdx = (safeGroupIdx - 1) * 4;
  const rawGroupUnits = levelMeta.units.slice(startIdx, startIdx + 4);
  if (rawGroupUnits.length === 0) return null;
  const rawWords = rawGroupUnits.flatMap((u) => u.words);
  const startUnitNumber = rawGroupUnits[0].unitNumber;
  const endUnitNumber = rawGroupUnits[rawGroupUnits.length - 1].unitNumber;
  const rawEnglishSet = new Set<string>();
  for (const w of rawWords) {
    if (w.exampleEn) rawEnglishSet.add(w.exampleEn.trim().toLowerCase());
    if (w.example2En) rawEnglishSet.add(w.example2En.trim().toLowerCase());
  }

  const lang = normalizeTargetLang(rawLang) || "en";
  const memKey = `${lang}:${levelMeta.levelId}:${safeGroupIdx}`;
  const memHit = OX_STORY_MEM_CACHE.get(memKey);
  if (memHit && memHit.schemaVersion === 2 && !isCachedOxfordStoryUntranslated(memHit, lang, rawEnglishSet)) {
    return memHit;
  }

  const diskPath = getStoryDiskPath(lang, levelMeta.levelId, safeGroupIdx);
  const diskHit = readJsonFile<PersistedOxfordStory>(diskPath);
  if (
    diskHit &&
    diskHit.schemaVersion === 2 &&
    Array.isArray(diskHit.lines) &&
    diskHit.lines.length > 0 &&
    !isCachedOxfordStoryUntranslated(diskHit, lang, rawEnglishSet)
  ) {
    OX_STORY_MEM_CACHE.set(memKey, diskHit);
    return diskHit;
  }

  const pending = OX_STORY_IN_FLIGHT.get(memKey);
  if (pending) return pending;

  const job = (async (): Promise<PersistedOxfordStory | null> => {
    // Build the deterministic Oxford story from the RAW group units (0ms) so we only
    // translate the exact story title, lines, and unit word targets instead of all 4 units' examples.
    const rawStory = await buildDeterministicOxfordStory({
      levelIdx,
      cefrCode: levelMeta.code,
      groupIdx: safeGroupIdx,
      startUnitNumber,
      endUnitNumber,
      lang: "en",
      words: rawWords,
    });

    let finalTitle = rawStory.title;
    let finalLines = rawStory.lines;
    let finalWordTargets = rawWords.map((w) => w.target);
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
      finalWordTargets = rawWords.map((w) => resolveText(w.target));

      // One targeted retry pass for any untranslated title or sentence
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

      const badLines = rawStory.lines.filter((src, i) =>
        isUntranslatedEnglishText(lang, src, finalLines[i], true),
      ).length;
      canPersist =
        badLines === 0 && !isUntranslatedEnglishText(lang, rawStory.title, finalTitle, true);
    } else if (isBritishLang(lang)) {
      finalTitle = toBritishEnglishText(rawStory.title);
      finalLines = rawStory.lines.map((line) => toBritishEnglishText(line));
      finalWordTargets = rawWords.map((w) => toBritishEnglishText(w.target));
    }

    const baseProns = await computeLinePronsBase(finalLines, lang);
    const wordCount = countStoryWords(finalLines, lang);

    const persisted: PersistedOxfordStory = {
      schemaVersion: 2,
      levelId: levelMeta.levelId,
      groupIdx: safeGroupIdx,
      level: levelIdx,
      lang,
      source: "curated",
      title: finalTitle,
      arabicTitle: rawStory.arabicTitle,
      synopsisArabic: rawStory.synopsisArabic,
      lines: finalLines,
      arabicLines: rawStory.arabicLines,
      baseProns,
      wordCount,
      unitWordsRaw: rawWords.map((w, i) => ({
        key: w.id,
        target: finalWordTargets[i] || w.target,
        glossAr: w.meaningAr,
        basePron: isTargetForeignLang(lang) ? "" : w.pronAr,
      })),
      createdAt: Date.now(),
    };

    if (canPersist) {
      OX_STORY_MEM_CACHE.set(memKey, persisted);
      writeJsonFile(diskPath, persisted);
    }

    if (process.env.GEMINI_API_KEY && canPersist) {
      const geminiWords = rawWords.map((w, i) => ({
        ...w,
        target: finalWordTargets[i] || w.target,
      }));
      void Promise.race([
        generateOxfordStoryWithGemini({
          levelIdx,
          cefrCode: levelMeta.code,
          groupIdx: safeGroupIdx,
          startUnitNumber,
          endUnitNumber,
          lang,
          words: geminiWords,
        }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 12_000)),
      ])
        .then(async (geminiOut) => {
          if (!geminiOut) return;
          if (
            isCachedOxfordStoryUntranslated(
              { ...persisted, title: geminiOut.title, lines: geminiOut.lines },
              lang,
              rawEnglishSet,
            )
          ) {
            return;
          }
          const aiProns = await computeLinePronsBase(geminiOut.lines, lang);
          const upgraded: PersistedOxfordStory = {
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
          OX_STORY_MEM_CACHE.set(memKey, upgraded);
          writeJsonFile(diskPath, upgraded);
        })
        .catch(() => {});
    }

    return persisted;
  })().finally(() => {
    OX_STORY_IN_FLIGHT.delete(memKey);
  });

  OX_STORY_IN_FLIGHT.set(memKey, job);
  return job;
}

const LOCALIZED_OX_STORY_CACHE = new Map<
  string,
  {
    uiTitle: string;
    uiSynopsis: string;
    uiLines: string[];
    uiWordGlosses: string[];
  }
>();

export async function getOxfordStoryDetail(
  levelId: string,
  groupIdx: number,
  rawLang: string,
  rawUiLang: string,
): Promise<OxfordStoryFull | null> {
  const levels = getOxfordRawLevels();
  const levelIdx = levels.findIndex((l) => l.levelId === levelId);
  if (levelIdx < 0) return null;
  const levelMeta = levels[levelIdx];
  const totalGroups = Math.max(1, Math.ceil(levelMeta.units.length / 4));
  if (!Number.isInteger(groupIdx) || groupIdx < 1 || groupIdx > totalGroups) return null;

  const lang = normalizeTargetLang(rawLang) || "en";
  const uiLang = normalizeUiLang(rawUiLang);
  const persisted = await ensurePersistedOxfordStory(levelMeta.levelId, groupIdx, lang);
  if (!persisted) return null;

  const unitStart = (groupIdx - 1) * 4 + 1;
  const unitEnd = Math.min(levelMeta.unitCount, groupIdx * 4);
  const targetWordCount = PATH_STORY_WORD_TARGETS[levelIdx] ?? 100;

  let uiTitle = persisted.arabicTitle;
  let uiSynopsis = persisted.synopsisArabic;
  let uiLines = persisted.arabicLines;
  let uiWordGlosses = persisted.unitWordsRaw.map((w) => w.glossAr);

  if (uiLang !== "ar") {
    const trKey = `${lang}:${levelMeta.levelId}:${groupIdx}:${uiLang}:${persisted.createdAt}`;
    const cachedTr = LOCALIZED_OX_STORY_CACHE.get(trKey);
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
          enKey: w.target,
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
      LOCALIZED_OX_STORY_CACHE.set(trKey, {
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

  const wordsWithProns = persisted.unitWordsRaw.map((w, i) => ({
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

  const unitWords = markUsedWords(wordsWithProns, persisted.lines, lang);
  const usedWordsCount = unitWords.filter((w) => w.usedInStory).length;

  return {
    id: `${levelMeta.levelId}-g${groupIdx}`,
    levelId: levelMeta.levelId,
    level: levelIdx,
    cefrCode: levelMeta.code,
    groupIdx,
    totalGroups,
    nextGroupIdx: groupIdx < totalGroups ? groupIdx + 1 : null,
    unitNumber: groupIdx,
    unitStart,
    unitEnd,
    targetWordCount,
    synopsis: uiSynopsis,
    coverPreset: getGroupCoverPreset(levelIdx, groupIdx),
    source: persisted.source,
    version: {
      title: persisted.title,
      lines: persisted.lines,
      pron: localizedProns,
      wordCount: persisted.wordCount,
      author: "Oxford 5000",
    },
    arabic: {
      title: uiTitle,
      lines: uiLines,
    },
    unitWords,
    usedWordsCount,
  };
}

export async function getOxfordStoriesCatalog(opts: {
  lang: string;
  uiLang: string;
  level?: number;
  search?: string;
}): Promise<OxfordStorySummary[]> {
  const levels = getOxfordRawLevels();
  const lang = normalizeTargetLang(opts.lang) || "en";
  const uiLang = normalizeUiLang(opts.uiLang);
  const levelFilter = typeof opts.level === "number" ? opts.level : -1;
  const search = (opts.search || "").trim().toLowerCase();
  const isForeign = isTargetForeignLang(lang);
  const phraseDiskMap = isForeign
    ? readJsonFile<Record<string, { text?: string }>>(cachePath(lang, "phrases.json"))
    : null;

  const items: OxfordStorySummary[] = [];
  const metaRows: Array<{
    levelId: string;
    lvlIdx: number;
    code: string;
    gIdx: number;
    totalGroups: number;
    unitStart: number;
    unitEnd: number;
    targetWordCount: number;
    coverPreset: string;
    cachedStory: PersistedOxfordStory | null;
    spotlightWords: Array<{ target: string; gloss: string; enSrc: string }>;
    baseEnTitle: string;
    arabicTitle: string;
    synopsis: string;
  }> = [];
  const toTranslateSet = new Set<string>();

  for (let lvlIdx = 0; lvlIdx < levels.length; lvlIdx++) {
    if (levelFilter >= 0 && lvlIdx !== levelFilter) continue;
    const lvl = levels[lvlIdx];
    const totalGroups = Math.max(1, Math.ceil(lvl.units.length / 4));
    const passiveLocUnits = getOxfordPassiveLocalizedLevelUnits(lvl.levelId, lang);
    const targetWordCount = PATH_STORY_WORD_TARGETS[lvlIdx] ?? 100;

    for (let gIdx = 1; gIdx <= totalGroups; gIdx++) {
      const startIdx = (gIdx - 1) * 4;
      const groupRawUnits = lvl.units.slice(startIdx, startIdx + 4);
      if (groupRawUnits.length === 0) continue;

      const unitStart = groupRawUnits[0].unitNumber;
      const unitEnd = groupRawUnits[groupRawUnits.length - 1].unitNumber;
      const coverPreset = getGroupCoverPreset(lvlIdx, gIdx);

      const rawEnglishSet = new Set<string>();
      for (const u of groupRawUnits) {
        for (const w of u.words) {
          if (w.exampleEn) rawEnglishSet.add(w.exampleEn.trim().toLowerCase());
          if (w.example2En) rawEnglishSet.add(w.example2En.trim().toLowerCase());
        }
      }

      const diskPath = getStoryDiskPath(lang, lvl.levelId, gIdx);
      const rawCached =
        OX_STORY_MEM_CACHE.get(`${lang}:${lvl.levelId}:${gIdx}`) ??
        readJsonFile<PersistedOxfordStory>(diskPath);
      const cachedStory =
        rawCached &&
        rawCached.schemaVersion === 2 &&
        !isCachedOxfordStoryUntranslated(rawCached, lang, rawEnglishSet)
          ? rawCached
          : null;

      const rawEntries = groupRawUnits.flatMap((u, uOffset) => {
        const locU = passiveLocUnits?.[startIdx + uOffset];
        return u.words.map((w, wOffset) => {
          const ov = isForeign
            ? getMultilingualWordOverride(w.target, lang as SupportedForeignLang)
            : null;
          const locWord = locU?.words[wOffset];
          const phraseTarget = isForeign ? phraseDiskMap?.[w.target]?.text : undefined;
          const candidateTarget = (
            ov?.target ||
            locWord?.target ||
            phraseTarget ||
            ""
          ).trim();
          const hasValidLoc =
            isForeign &&
            candidateTarget &&
            !isUntranslatedEnglishText(lang, w.target, candidateTarget, false);
          return {
            enSrc: w.target,
            target: hasValidLoc
              ? candidateTarget
              : isBritishLang(lang)
                ? toBritishEnglishText(w.target)
                : w.target,
            gloss: ov?.gloss || locWord?.meaningAr || w.meaningAr,
          };
        });
      });

      const spotlightEntries = pickSpotlight(rawEntries, 5);
      if (isForeign) {
        for (const sw of spotlightEntries) {
          if (isUntranslatedEnglishText(lang, sw.enSrc, sw.target, false)) {
            toTranslateSet.add(sw.enSrc.trim());
          }
        }
      }

      const w1 = spotlightEntries[0] ?? rawEntries[0];
      const w2 = spotlightEntries[1] ?? spotlightEntries[0] ?? rawEntries[1];
      const tpl = STORY_TEMPLATES[(lvlIdx * 5 + gIdx) % STORY_TEMPLATES.length];

      const baseEnTitle = tpl.titleEnFn(w1?.enSrc || `Unit ${gIdx}`, w2?.enSrc || "", gIdx);
      if (isForeign && !cachedStory?.title) {
        toTranslateSet.add(baseEnTitle);
      }

      const arabicTitle =
        cachedStory?.arabicTitle ||
        tpl.titleArFn(w1?.gloss || `الوحدة ${gIdx}`, w2?.gloss || "", gIdx);

      const synopsis =
        cachedStory?.synopsisArabic ||
        `${LEVEL_DIFFICULTY_AR[lvlIdx] ?? LEVEL_DIFFICULTY_AR[0]} · المراحل ${unitStart}–${unitEnd}`;

      metaRows.push({
        levelId: lvl.levelId,
        lvlIdx,
        code: lvl.code,
        gIdx,
        totalGroups,
        unitStart,
        unitEnd,
        targetWordCount,
        coverPreset,
        cachedStory,
        spotlightWords: spotlightEntries,
        baseEnTitle,
        arabicTitle,
        synopsis,
      });
    }
  }

  let trMap: Map<string, { text: string; pron: string }> | null = null;
  if (isForeign && toTranslateSet.size > 0) {
    trMap = await translateUniqueStrings(Array.from(toTranslateSet), lang, {
      chunkSize: 35,
      concurrency: 4,
    });
  }

  const isBadOxfordTitle = (src: string, tgt: string): boolean => {
    if (!tgt) return true;
    if (isTargetForeignLang(lang) && isUntranslatedEnglishText(lang, src, tgt, true)) return true;
    return /\b(At the Square with|Where .+ Met |A Road Through|Field Notes on|The Lantern of|Evening Over|A Voice from|The Promise of|The Bright Room of|A Close Look)\b/i.test(
      tgt,
    );
  };

  let retryMap: Map<string, { text: string; pron: string }> | null = null;
  if (isForeign) {
    const retryInputs: string[] = [];
    for (const row of metaRows) {
      if (row.cachedStory?.title) continue;
      const first = trMap?.get(row.baseEnTitle)?.text?.trim() || row.baseEnTitle;
      if (isBadOxfordTitle(row.baseEnTitle, first)) {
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
    const title = row.cachedStory?.title
      ? row.cachedStory.title
      : isForeign
        ? (retryHit && !isBadOxfordTitle(row.baseEnTitle, retryHit)
            ? retryHit
            : !isBadOxfordTitle(row.baseEnTitle, rawFirst)
              ? rawFirst
              : retryHit || rawFirst)
        : isBritishLang(lang)
          ? toBritishEnglishText(row.baseEnTitle)
          : row.baseEnTitle;

    const spotlightWords = row.spotlightWords.map((sw) => {
      if (isForeign && isUntranslatedEnglishText(lang, sw.enSrc, sw.target, false)) {
        const hit = trMap?.get(sw.enSrc.trim())?.text?.trim();
        if (hit) return { target: hit, gloss: sw.gloss };
      }
      return { target: sw.target, gloss: sw.gloss };
    });

    items.push({
      id: `${row.levelId}-g${row.gIdx}`,
      levelId: row.levelId,
      level: row.lvlIdx,
      cefrCode: row.code,
      groupIdx: row.gIdx,
      totalGroups: row.totalGroups,
      unitNumber: row.gIdx,
      unitStart: row.unitStart,
      unitEnd: row.unitEnd,
      title,
      arabicTitle: row.arabicTitle,
      wordCount: row.cachedStory?.wordCount || row.targetWordCount,
      targetWordCount: row.targetWordCount,
      parts: row.cachedStory?.lines.length || Math.max(10, Math.round(row.targetWordCount / 11)),
      coverPreset: row.coverPreset,
      spotlightWords,
      synopsis: row.synopsis,
      isAiGenerated: row.cachedStory?.source === "gemini",
    });
  }

  // Filter first before translating UI labels if search was entered for fast UX
  const filtered = !search
    ? items
    : items.filter(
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

  if (uiLang !== "ar" && filtered.length > 0) {
    // Localize visible batch cleanly
    const entries: Array<{ enKey?: string; arabic?: string }> = [];
    for (const item of filtered) {
      entries.push({ enKey: item.title, arabic: item.arabicTitle });
      entries.push({ arabic: item.synopsis });
      for (const sw of item.spotlightWords) {
        entries.push({ enKey: sw.target, arabic: sw.gloss });
      }
    }
    const translated = await localizeMeaningListAsync(entries, uiLang);
    let cursor = 0;
    for (const item of filtered) {
      item.arabicTitle = translated[cursor++] || item.arabicTitle;
      item.synopsis = translated[cursor++] || item.synopsis;
      item.spotlightWords = item.spotlightWords.map((sw) => ({
        target: sw.target,
        gloss: translated[cursor++] || sw.gloss,
      }));
    }
  }

  return filtered;
}

export function getOxfordLevelMetaForStory(levelId: string) {
  return getOxfordRawLevels()[resolveLevelIdxFromId(levelId)];
}
