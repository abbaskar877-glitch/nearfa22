import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

export interface InterpretSignParams {
  imageBase64: string;
  mimeType?: string;
  captureKind?: "sequence-grid" | "single";
  signSystemCode?: string;
  signSystemName?: string;
  spokenLang?: string;
}

export interface InterpretSignResponse {
  hasClearSign: boolean;
  recognizedSignNameAr: string;
  spokenTranslationAr: string;
  spokenTranslationTarget: string;
  glossSequence: string;
  confidence: "high" | "medium" | "low";
  handCueNoteAr: string;
  suggestedRepliesAr: string[];
}

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 4 * 1024 * 1024;

let cachedClient: GoogleGenAI | null = null;
let cachedKey = "";

function getSignClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "مفتاح Gemini API غير مضبوط على الخادم. يرجى إضافته من إعدادات الأسرار (Secrets).",
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedKey = apiKey;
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

function makeClientError(msg: string, status = 400): Error & { status: number } {
  const err = new Error(msg) as Error & { status: number };
  err.status = status;
  return err;
}

function parseImageInput(rawInput: unknown, providedMime?: unknown): { data: string; mimeType: string } {
  if (typeof rawInput !== "string" || !rawInput.trim()) {
    throw makeClientError("يرجى التقاط حركة الإشارة أو اختيار صورة واضحة أولاً");
  }
  let base64 = rawInput.trim();
  let mime = typeof providedMime === "string" ? providedMime.trim().toLowerCase() : "image/jpeg";

  const match = /^data:([^;]+);base64,(.+)$/s.exec(base64);
  if (match) {
    mime = match[1].trim().toLowerCase();
    base64 = match[2].trim();
  }
  if (mime === "image/jpg") mime = "image/jpeg";
  if (!ALLOWED_MIMES.has(mime)) {
    throw makeClientError("صيغة الصورة غير مدعومة. استخدم JPEG أو PNG أو WebP");
  }

  const cleanBase64 = base64.replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
    throw makeClientError("بيانات الصورة غير صالحة");
  }
  const bytes = Math.floor((cleanBase64.length * 3) / 4);
  if (bytes <= 32 || bytes > MAX_BYTES) {
    throw makeClientError("حجم الصورة غير صالح (الحد الأقصى 4 ميغابايت)");
  }
  return { data: cleanBase64, mimeType: mime };
}

const SIGN_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    hasClearSign: { type: Type.BOOLEAN },
    recognizedSignNameAr: { type: Type.STRING },
    spokenTranslationAr: { type: Type.STRING },
    spokenTranslationTarget: { type: Type.STRING },
    glossSequence: { type: Type.STRING },
    confidence: { type: Type.STRING },
    handCueNoteAr: { type: Type.STRING },
    suggestedRepliesAr: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    "hasClearSign",
    "recognizedSignNameAr",
    "spokenTranslationAr",
    "spokenTranslationTarget",
    "glossSequence",
    "confidence",
    "handCueNoteAr",
    "suggestedRepliesAr",
  ],
};

function isNonRetryable(err: unknown): boolean {
  const obj = err as { status?: number; message?: string } | undefined;
  const st = obj?.status;
  const msg = String(obj?.message ?? "").toLowerCase();
  return (
    st === 400 ||
    st === 401 ||
    st === 403 ||
    st === 404 ||
    msg.includes("api_key_invalid") ||
    msg.includes("permission denied") ||
    msg.includes("gemini_api_key")
  );
}

export async function interpretCameraSign(params: InterpretSignParams): Promise<InterpretSignResponse> {
  const image = parseImageInput(params.imageBase64, params.mimeType);
  const captureKind = params.captureKind === "sequence-grid" ? "sequence-grid" : "single";
  const signCode = (params.signSystemCode || "ArSL").slice(0, 24);
  const signName = (params.signSystemName || "لغة الإشارة العربية أو الدولية").slice(0, 80);
  const spokenLang = (params.spokenLang || "ar").slice(0, 12);

  const sequenceNote =
    captureKind === "sequence-grid"
      ? [
          "INPUT FORMAT: A single 2x2 chronological keyframe strip capturing ~1.6 seconds of live signing.",
          "Read frames strictly in order: [Top-Left = t0 Start] -> [Top-Right = t1 Early] -> [Bottom-Left = t2 Peak Motion] -> [Bottom-Right = t3 Finish].",
          "Pay special attention to how the hands/arms MOVE across frames 1 -> 4, plus body zone (chin, forehead, chest, neutral space) and facial expression.",
        ].join("\n")
      : [
          "INPUT FORMAT: Single clear frame of a person making a handshape, fingerspelled letter, number, or static sign.",
        ].join("\n");

  const prompt = [
    "You are a highly accurate bilingual Sign Language interpreter assisting real-time conversation between a Deaf/hard-of-hearing signer and a hearing user.",
    `Preferred Sign Language context: ${signName} (${signCode}), also accept common universal/ArSL/ASL gestures.`,
    `Target spoken translation secondary language code: ${spokenLang}.`,
    "",
    sequenceNote,
    "",
    "INTERPRETATION RULES:",
    "1. Carefully inspect handshape(s), finger extension/curl, palm orientation, body location (forehead/chin/chest/neutral), motion across frames, and facial markers (raised eyebrows = question, furrowed = wh-question, nod/smile, urgency).",
    "2. If NO person or NO clear signing hand gesture/letter is visible (e.g. blank wall, resting hands at side, unrecognizable heavy blur), set `hasClearSign: false`, leave `spokenTranslationAr` empty or brief, and explain clearly in `handCueNoteAr` what the user should adjust (e.g. 'يرجى إظهار اليدين والوجه بوضوح أمام الكاميرا'). NEVER invent/hallucinate signs.",
    "3. When a sign, gesture, letter, or short phrase IS clearly visible:",
    "   - Set `hasClearSign: true`.",
    "   - `recognizedSignNameAr`: crisp short label in Arabic (e.g. 'مرحباً / تحية', 'ماء', 'أحتاج مساعدة', 'شكراً').",
    "   - `spokenTranslationAr`: clear, warm, natural Arabic sentence expressing what the signer means or wants (e.g. 'أهلاً بك، أحتاج كوب ماء من فضلك').",
    "   - `spokenTranslationTarget`: concise natural translation in target spoken language (e.g. English if 'en', or crisp Arabic).",
    "   - `glossSequence`: concise uppercase gloss tokens separated by ` · ` (e.g. 'HELLO · WATER · PLEASE').",
    "   - `confidence`: strictly `'high'`, `'medium'`, or `'low'`.",
    "   - `handCueNoteAr`: 1 short factual Arabic sentence describing the observed handshape/movement/facial cue.",
    "   - `suggestedRepliesAr`: 3 very short, practical Arabic replies (2–5 words each) the hearing user can tap to reply in sign language (e.g. ['أهلاً وسهلاً بك', 'تفضل، سأحضر ماءً فوراً', 'كيف يمكنني مساعدتك؟']).",
  ].join("\n");

  const ai = getSignClient();
  let responseText = "";
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const resp = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: [
          {
            role: "user",
            parts: [{ inlineData: { data: image.data, mimeType: image.mimeType } }, { text: prompt }],
          },
        ],
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: SIGN_RESPONSE_SCHEMA,
          temperature: 0.15,
        },
      });
      responseText = resp.text?.trim() || "";
      break;
    } catch (err) {
      lastErr = err;
      if (attempt >= 1 || isNonRetryable(err)) throw err;
      await new Promise((r) => setTimeout(r, 350));
    }
  }

  if (!responseText) {
    if (lastErr) throw lastErr;
    throw new Error("لم يرجع الذكاء الاصطناعي قراءة واضحة للإشارة");
  }

  let parsed: Partial<InterpretSignResponse>;
  try {
    parsed = JSON.parse(responseText) as Partial<InterpretSignResponse>;
  } catch {
    throw new Error("تعذّرت قراءة نتيجة تفسير لغة الإشارة");
  }

  const confRaw = String(parsed.confidence || "medium").toLowerCase();
  const confidence: "high" | "medium" | "low" =
    confRaw === "high" || confRaw === "low" ? confRaw : "medium";

  const hasClearSign = Boolean(parsed.hasClearSign);
  const replies = (Array.isArray(parsed.suggestedRepliesAr) ? parsed.suggestedRepliesAr : [])
    .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
    .slice(0, 4)
    .map((r) => r.trim());

  return {
    hasClearSign,
    recognizedSignNameAr: String(parsed.recognizedSignNameAr || (hasClearSign ? "إشارة واضحة" : "لم تظهر إشارة")).trim(),
    spokenTranslationAr: String(parsed.spokenTranslationAr || "").trim(),
    spokenTranslationTarget: String(parsed.spokenTranslationTarget || "").trim(),
    glossSequence: String(parsed.glossSequence || "").trim(),
    confidence,
    handCueNoteAr: String(parsed.handCueNoteAr || "").trim(),
    suggestedRepliesAr:
      replies.length > 0
        ? replies
        : ["أهلاً وسهلاً", "نعم، فهمت", "كيف أساعدك؟"],
  };
}
