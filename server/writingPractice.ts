import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { mapGeminiError } from "./aiCoach.ts";

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = "";

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "مفتاح Gemini API غير مهيأ على الخادم. يرجى إضافته من إعدادات الأسرار (Secrets) لتفعيل التعرف على الكتابة اليدوية.",
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedClient;
}

const LANG_TITLES: Record<string, string> = {
  en: "English",
  "en-gb": "British English",
  ar: "Arabic",
  fa: "Persian (Farsi)",
  ja: "Japanese (Hiragana, Katakana, or Kanji)",
  zh: "Simplified Chinese",
  ko: "Korean (Hangul)",
  fr: "French",
  es: "Spanish",
  ru: "Russian (Cyrillic)",
  de: "German",
  tr: "Turkish",
  it: "Italian",
  pt: "Portuguese",
  hi: "Hindi (Devanagari)",
  ur: "Urdu (Perso-Arabic script)",
  id: "Indonesian",
  bn: "Bengali script",
  vi: "Vietnamese",
  sw: "Swahili",
  tl: "Tagalog",
  nl: "Dutch",
  sv: "Swedish",
  pl: "Polish",
  el: "Greek",
  uk: "Ukrainian (Cyrillic)",
  ro: "Romanian",
  th: "Thai",
  ms: "Malay",
  no: "Norwegian",
  da: "Danish",
  fi: "Finnish",
  cs: "Czech",
  hu: "Hungarian",
  az: "Azerbaijani",
  uz: "Uzbek",
  kk: "Kazakh (Cyrillic)",
  ps: "Pashto (Perso-Arabic script)",
  am: "Amharic (Ethiopic Fidäl)",
  ta: "Tamil script",
  mr: "Marathi (Devanagari)",
  te: "Telugu script",
  ne: "Nepali (Devanagari)",
  zu: "Zulu",
  so: "Somali",
  af: "Afrikaans",
  sr: "Serbian (Cyrillic)",
  bg: "Bulgarian (Cyrillic)",
  sq: "Albanian",
  sk: "Slovak",
  ka: "Georgian (Mkhedruli)",
  pcm: "Nigerian Pidgin",
  yue: "Cantonese (Traditional Chinese)",
  gu: "Gujarati script",
  kn: "Kannada script",
  my: "Burmese (Myanmar script)",
  ml: "Malayalam script",
  km: "Khmer script",
  si: "Sinhala script",
  hr: "Croatian",
};

export interface HandwritingRecognitionResult {
  recognizedText: string;
  confidence: "high" | "medium" | "low";
  noteAr: string;
}

export async function recognizeHandwritingImage(params: {
  imageBase64: string;
  lang?: string;
}): Promise<HandwritingRecognitionResult> {
  const cleanBase64 = params.imageBase64
    .replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "")
    .trim();

  if (!cleanBase64 || cleanBase64.length < 100) {
    const err = new Error("لوحة الكتابة فارغة. اكتب الكلمة أولاً.") as Error & {
      status?: number;
    };
    err.status = 400;
    throw err;
  }

  const langKey = (params.lang ?? "en").trim().toLowerCase();
  const langName = LANG_TITLES[langKey] ?? "English";

  const ai = getAiClient();

  try {
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/png",
              data: cleanBase64,
            },
          },
          {
            text: `Transcribe the handwritten word or characters visible in this image.
Target script/language: ${langName}.
Rules:
1. Transcribe ONLY what is clearly handwritten in the image, preserving spelling and characters accurately. Do not auto-correct misspellings.
2. Ignore faint horizontal guide lines; focus only on the dark handwritten strokes.
3. If the image is blank, unreadable, or contains only random scribbles with no recognizable characters, return an empty string "" for recognizedText and confidence "low".
4. Return a short helpful note in Arabic in noteAr (max 10 words).`,
          },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recognizedText: {
              type: Type.STRING,
              description: "Exact transcribed handwritten word or characters without auto-correction.",
            },
            confidence: {
              type: Type.STRING,
              enum: ["high", "medium", "low"],
              description: "Confidence of handwriting recognition.",
            },
            noteAr: {
              type: Type.STRING,
              description: "Brief Arabic note about legibility.",
            },
          },
          required: ["recognizedText", "confidence", "noteAr"],
        },
      },
    });

    const rawText = (response.text ?? "").trim();
    const parsed = JSON.parse(rawText) as Partial<HandwritingRecognitionResult>;
    const recognizedText = (parsed.recognizedText ?? "").trim();
    const confidence =
      parsed.confidence === "high" ||
      parsed.confidence === "medium" ||
      parsed.confidence === "low"
        ? parsed.confidence
        : recognizedText
          ? "medium"
          : "low";

    return {
      recognizedText,
      confidence,
      noteAr: (parsed.noteAr ?? "").trim() || (recognizedText ? "تمت قراءة الخط بنجاح" : "لم يتم التعرف على حروف واضحة"),
    };
  } catch (error) {
    const mapped = mapGeminiError(error);
    const err = new Error(mapped.message) as Error & { status?: number };
    err.status = mapped.status;
    throw err;
  }
}
