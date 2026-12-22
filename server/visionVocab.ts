import { GoogleGenAI } from "@google/genai";
import { LANG_NAME_AR, normalizeTargetLang, type SupportedForeignLang } from "./targetLangService.ts";

export interface VisionRelatedWord {
  word: string;
  meaning: string;
  phonetic: string;
}

export interface VisionSentenceItem {
  text: string;
  meaning: string;
  phonetic: string;
}

export interface VisionVocabItem {
  id: string;
  word: string;
  pos: string;
  phonetic: string;
  meaning: string;
  relatedWords: VisionRelatedWord[];
  sentences: VisionSentenceItem[];
  box?: [number, number, number, number];
}

export interface VisionVocabResponse {
  focusMode: "scene" | "single";
  lang: string;
  uiLang: string;
  sceneTitleTarget: string;
  sceneTitleNative: string;
  sceneSummaryNative: string;
  items: VisionVocabItem[];
  sceneSentences: VisionSentenceItem[];
}

export interface AnalyzeVisionVocabParams {
  imageBase64: string;
  mimeType?: string;
  contextBase64?: string;
  contextMimeType?: string;
  focusMode?: "scene" | "single";
  focusBox?: [number, number, number, number];
  tapPoint?: [number, number];
  lang?: string;
  uiLang?: string;
}

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

let cachedVisionClient: GoogleGenAI | null = null;
let cachedVisionApiKey = "";

function getVisionClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "مفتاح Gemini API غير مضبوط على الخادم. يرجى إضافته من إعدادات الأسرار (Secrets).",
    ) as Error & { status?: number; code?: string };
    err.status = 503;
    err.code = "MISSING_GEMINI_API_KEY";
    throw err;
  }
  if (!cachedVisionClient || cachedVisionApiKey !== apiKey) {
    cachedVisionApiKey = apiKey;
    cachedVisionClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedVisionClient;
}

function makeClientError(message: string, status = 400): Error & { status: number } {
  const err = new Error(message) as Error & { status: number };
  err.status = status;
  return err;
}

function parseValidatedImage(
  rawInput: unknown,
  providedMime?: unknown,
): { data: string; mimeType: string } {
  if (typeof rawInput !== "string" || !rawInput.trim()) {
    throw makeClientError("يرجى التقاط صورة أو اختيار صورة من الجهاز أولاً");
  }
  let base64 = rawInput.trim();
  let mime = typeof providedMime === "string" ? providedMime.trim().toLowerCase() : "image/jpeg";

  const dataUrlMatch = /^data:([^;]+);base64,(.+)$/s.exec(base64);
  if (dataUrlMatch) {
    mime = dataUrlMatch[1].trim().toLowerCase();
    base64 = dataUrlMatch[2].trim();
  }

  if (mime === "image/jpg") mime = "image/jpeg";
  if (!ALLOWED_IMAGE_MIMES.has(mime)) {
    throw makeClientError("صيغة الصورة غير مدعومة. استخدم JPEG أو PNG أو WebP");
  }

  const cleanBase64 = base64.replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
    throw makeClientError("بيانات الصورة غير صالحة");
  }
  const estimatedBytes = Math.floor((cleanBase64.length * 3) / 4);
  if (estimatedBytes <= 32 || estimatedBytes > MAX_IMAGE_BYTES) {
    throw makeClientError("حجم الصورة غير صالح (الحد الأقصى 4 ميغابايت)");
  }

  return { data: cleanBase64, mimeType: mime };
}

function clampCoord(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1000, Math.round(n)));
}

function normalizeBox(raw: unknown): [number, number, number, number] | undefined {
  if (!Array.isArray(raw) || raw.length !== 4) return undefined;
  let ymin = clampCoord(raw[0]);
  let xmin = clampCoord(raw[1]);
  let ymax = clampCoord(raw[2]);
  let xmax = clampCoord(raw[3]);
  if (ymin > ymax) [ymin, ymax] = [ymax, ymin];
  if (xmin > xmax) [xmin, xmax] = [xmax, xmin];
  if (ymax - ymin < 15 || xmax - xmin < 15) return undefined;
  return [ymin, xmin, ymax, xmax];
}

function normalizeTapPoint(raw: unknown): [number, number] | undefined {
  if (!Array.isArray(raw) || raw.length !== 2) return undefined;
  return [clampCoord(raw[0]), clampCoord(raw[1])];
}

function resolveLangLabel(lang: string): { code: string; nameAr: string; dialectNote: string } {
  const norm = normalizeTargetLang(lang);
  if (norm === "en-gb") {
    return { code: "en-gb", nameAr: "الإنجليزية البريطانية", dialectNote: "British English spelling & vocabulary" };
  }
  if (norm === "en") {
    return { code: "en", nameAr: "الإنجليزية", dialectNote: "Natural standard English" };
  }
  const nameAr = LANG_NAME_AR[norm as SupportedForeignLang] || norm;
  return { code: norm, nameAr, dialectNote: `Target language code: ${norm}` };
}

function resolveUiLangLabel(uiLang?: string): { code: string; instruction: string } {
  const clean = (uiLang || "ar").trim().toLowerCase().split("-")[0] || "ar";
  if (clean === "ar") {
    return {
      code: "ar",
      instruction:
        "Arabic (العربية الفصحى الواضحة والسلسة). Include clear IPA or reading plus simple Arabic phonetic letters in 'phonetic', e.g. `/kʌp/ · كَپ`.",
    };
  }
  return {
    code: clean,
    instruction: `Language code '${clean}'. Write all meanings, summaries, part-of-speech labels, and 'phonetic' guides clearly for a speaker of '${clean}'.`,
  };
}

function isNonRetryable(err: unknown): boolean {
  const obj = err as { status?: number; message?: string } | undefined;
  const status = obj?.status;
  const msg = String(obj?.message ?? "").toLowerCase();
  return (
    status === 400 ||
    status === 401 ||
    status === 403 ||
    status === 404 ||
    msg.includes("api_key_invalid") ||
    msg.includes("permission denied") ||
    msg.includes("gemini_api_key")
  );
}

const VISION_MODELS = ["gemini-4-hydrogen", "gemini-3.5-flash-lite"] as const;
let primaryVisionBackoffUntil = 0;

const VISION_JSON_SCHEMA = {
  type: "object",
  properties: {
    sceneTitleTarget: { type: "string" },
    sceneTitleNative: { type: "string" },
    sceneSummaryNative: { type: "string" },
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          word: { type: "string" },
          pos: { type: "string" },
          phonetic: { type: "string" },
          meaning: { type: "string" },
          box: {
            type: "array",
            items: { type: "integer" },
          },
          relatedWords: {
            type: "array",
            items: {
              type: "object",
              properties: {
                word: { type: "string" },
                meaning: { type: "string" },
                phonetic: { type: "string" },
              },
              required: ["word", "meaning", "phonetic"],
            },
          },
          sentences: {
            type: "array",
            items: {
              type: "object",
              properties: {
                text: { type: "string" },
                meaning: { type: "string" },
                phonetic: { type: "string" },
              },
              required: ["text", "meaning", "phonetic"],
            },
          },
        },
        required: ["word", "pos", "phonetic", "meaning", "relatedWords", "sentences"],
      },
    },
    sceneSentences: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          meaning: { type: "string" },
          phonetic: { type: "string" },
        },
        required: ["text", "meaning", "phonetic"],
      },
    },
  },
  required: ["sceneTitleTarget", "sceneTitleNative", "sceneSummaryNative", "items", "sceneSentences"],
};

export async function analyzeImageVocabulary(
  params: AnalyzeVisionVocabParams,
): Promise<VisionVocabResponse> {
  const focusMode: "scene" | "single" = params.focusMode === "single" ? "single" : "scene";
  const primaryImage = parseValidatedImage(params.imageBase64, params.mimeType);
  const contextImage = params.contextBase64
    ? parseValidatedImage(params.contextBase64, params.contextMimeType || "image/jpeg")
    : null;
  const focusBox = normalizeBox(params.focusBox);
  const tapPoint = normalizeTapPoint(params.tapPoint);
  const targetLang = resolveLangLabel(params.lang || "en");
  const uiLang = resolveUiLangLabel(params.uiLang);

  const inputItems: Array<
    | { type: "image"; data: string; mime_type: string }
    | { type: "text"; text: string }
  > = [
    { type: "image", data: primaryImage.data, mime_type: primaryImage.mimeType },
  ];

  if (focusMode === "single" && contextImage) {
    inputItems.push({
      type: "image",
      data: contextImage.data,
      mime_type: contextImage.mimeType,
    });
  }

  const singleHintLines = [
    "MODE: SINGLE SELECTED OBJECT FOCUS.",
    "Image 1 is a tight zoomed crop of the EXACT single object/subject the user selected.",
    contextImage
      ? "Image 2 shows the wider scene solely as context so you never misidentify the cropped object."
      : "",
    focusBox
      ? `The selected crop came from normalized box [ymin, xmin, ymax, xmax] = [${focusBox.join(", ")}] (0..1000 scale).`
      : "",
    tapPoint
      ? `The user specifically tapped at normalized coordinates [y, x] = [${tapPoint.join(", ")}] (0..1000 scale).`
      : "",
    "RULES FOR SINGLE MODE:",
    "1. Identify ONLY the exact selected object in Image 1 as item #1 (exact specific name, not vague).",
    "2. Optionally add 1 to 2 closely attached visible sub-parts or material/action details ONLY if clearly part of that same selected item; otherwise return strictly 1 primary item.",
    "3. Do NOT list unrelated objects from the background.",
    "4. Provide 4 to 6 very useful related words/collocations/verbs for that exact object.",
    "5. Provide 3 to 4 natural, practical sentences using that exact object.",
    "6. Keep box on item #1 as [100, 100, 900, 900] (or exact location in Image 2 if context provided).",
  ]
    .filter(Boolean)
    .join("\n");

  const sceneHintLines = [
    "MODE: FULL SCENE VOCABULARY EXTRACTION.",
    "RULES FOR SCENE MODE:",
    "1. Detect 6 to 10 distinct, clearly visible objects, actions, or meaningful vocabulary items/phrases in the image (including visible text/printed English pages if the image is a book/worksheet!).",
    "2. Never duplicate or invent hidden items. Be 100% faithful to what is visually present.",
    "3. For EVERY item, return accurate normalized bounding box `box: [ymin, xmin, ymax, xmax]` in 0..1000 integers tightly framing that visible object or text region.",
    "4. Order items from most prominent/central to supporting details.",
    "5. For EVERY item, provide 3 to 4 practical related words/collocations and 2 to 3 natural sentences describing it in this scene.",
    "6. In `sceneSentences`, provide 3 to 4 complete, natural sentences describing the whole scene.",
  ].join("\n");

  const promptText = [
    `You are an ultra-accurate visual vocabulary & sentence teacher.`,
    `Target learning language: ${targetLang.nameAr} (${targetLang.code}) — ${targetLang.dialectNote}.`,
    `Learner native/UI language: ${uiLang.instruction}`,
    "",
    focusMode === "single" ? singleHintLines : sceneHintLines,
    "",
    "OUTPUT REQUIREMENTS (strict JSON matching schema):",
    "- All target vocabulary words, relatedWords[].word, sentences[].text, sceneSentences[].text, and sceneTitleTarget MUST be in the target learning language.",
    "- All meanings, pos labels (e.g. noun / اسم, verb / فعل, adjective / صفة), sceneTitleNative, and sceneSummaryNative MUST be in the learner native/UI language.",
    "- Every phonetic field must give clear pronunciation (IPA + easy phonetic reading in UI language when UI is Arabic).",
    "- Keep wording crisp, natural, practical, and zero filler.",
  ].join("\n");

  inputItems.push({ type: "text", text: promptText });

  const ai = getVisionClient();
  let rawText = "";
  let lastErr: unknown;

  const primaryBackoffActive = Date.now() < primaryVisionBackoffUntil;
  const modelsToTry = primaryBackoffActive
    ? (["gemini-3.5-flash-lite", "gemini-4-hydrogen"] as const)
    : VISION_MODELS;

  for (const modelName of modelsToTry) {
    const isPrimary = modelName === "gemini-4-hydrogen";
    try {
      const reqPromise = ai.interactions.create({
        model: modelName,
        store: false,
        input: inputItems,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: VISION_JSON_SCHEMA,
        },
        generation_config: {
          temperature: 0.2,
          ...(isPrimary ? { thinking_level: "low" as const } : {}),
        },
      });

      const interaction = isPrimary
        ? await Promise.race([
            reqPromise,
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(Object.assign(new Error("Primary vision model timed out"), { status: 503 })), 8500),
            ),
          ])
        : await reqPromise;

      rawText = (interaction.output_text || "").trim();
      if (rawText) break;
    } catch (err) {
      lastErr = err;
      if (isNonRetryable(err)) {
        throw err;
      }
      if (isPrimary) {
        primaryVisionBackoffUntil = Date.now() + 90_000;
      }
      console.warn(`[VisionVocab] ${modelName} unavailable, failing over:`, (err as Error)?.message?.slice(0, 140));
    }
  }

  if (!rawText) {
    if (lastErr) throw lastErr;
    throw new Error("لم يرجع الذكاء الاصطناعي نتيجة صالحة لهذه الصورة");
  }

  let parsed: {
    sceneTitleTarget?: string;
    sceneTitleNative?: string;
    sceneSummaryNative?: string;
    items?: Array<{
      word?: string;
      pos?: string;
      phonetic?: string;
      meaning?: string;
      box?: number[];
      relatedWords?: Array<{ word?: string; meaning?: string; phonetic?: string }>;
      sentences?: Array<{ text?: string; meaning?: string; phonetic?: string }>;
    }>;
    sceneSentences?: Array<{ text?: string; meaning?: string; phonetic?: string }>;
  };

  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("تعذّرت قراءة استجابة التحليل البصري");
  }

  const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
  const cleanItems: VisionVocabItem[] = rawItems
    .filter((it) => typeof it?.word === "string" && it.word.trim().length > 0)
    .slice(0, focusMode === "single" ? 3 : 12)
    .map((it, idx) => ({
      id: `vision-item-${idx + 1}`,
      word: String(it.word).trim(),
      pos: String(it.pos || "مفردة").trim(),
      phonetic: String(it.phonetic || "").trim(),
      meaning: String(it.meaning || "").trim(),
      box: normalizeBox(it.box),
      relatedWords: (Array.isArray(it.relatedWords) ? it.relatedWords : [])
        .filter((rw) => typeof rw?.word === "string" && rw.word.trim().length > 0)
        .slice(0, 6)
        .map((rw) => ({
          word: String(rw.word).trim(),
          meaning: String(rw.meaning || "").trim(),
          phonetic: String(rw.phonetic || "").trim(),
        })),
      sentences: (Array.isArray(it.sentences) ? it.sentences : [])
        .filter((s) => typeof s?.text === "string" && s.text.trim().length > 0)
        .slice(0, 4)
        .map((s) => ({
          text: String(s.text).trim(),
          meaning: String(s.meaning || "").trim(),
          phonetic: String(s.phonetic || "").trim(),
        })),
    }));

  if (cleanItems.length === 0) {
    throw new Error("لم يتم التعرّف على عناصر واضحة في المنطقة المحددة، جرّب تقريب الكاميرا أو توضيح التحديد");
  }

  const cleanSceneSentences: VisionSentenceItem[] = (
    Array.isArray(parsed.sceneSentences) ? parsed.sceneSentences : []
  )
    .filter((s) => typeof s?.text === "string" && s.text.trim().length > 0)
    .slice(0, 5)
    .map((s) => ({
      text: String(s.text).trim(),
      meaning: String(s.meaning || "").trim(),
      phonetic: String(s.phonetic || "").trim(),
    }));

  return {
    focusMode,
    lang: targetLang.code,
    uiLang: uiLang.code,
    sceneTitleTarget: String(parsed.sceneTitleTarget || cleanItems[0].word).trim(),
    sceneTitleNative: String(parsed.sceneTitleNative || cleanItems[0].meaning).trim(),
    sceneSummaryNative: String(parsed.sceneSummaryNative || "").trim(),
    items: cleanItems,
    sceneSentences: cleanSceneSentences,
  };
}
