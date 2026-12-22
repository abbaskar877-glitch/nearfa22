import type http from "node:http";
import {
  EndSensitivity,
  GoogleGenAI,
  InteractionStatus,
  Modality,
  StartSensitivity,
  ThinkingLevel,
  Type,
  type LiveServerMessage,
  type Session,
} from "@google/genai";
import { WebSocketServer, type WebSocket } from "ws";
import {
  describeUiPhoneticRuleForAi,
  resolvePhoneticForUiLang,
} from "./phoneticByUiEngine.ts";
import { getClientIpAddress, isAllowedWsOrigin } from "./security.ts";

export type LivePartner = "ni" | "na" | "duo";
export type LiveLevelMode = "auto" | "beginner" | "intermediate" | "advanced";
export type LiveCallStyle = "educational" | "comedy";
export type LiveDialect = "iraqi" | "egyptian" | "gulf" | "levantine" | "mix";
export type LiveCardCategory =
  | "phrase"
  | "correction"
  | "grammar_tip"
  | "slang_joke"
  | "pronunciation";

interface LiveLearnerContext {
  lang?: string;
  uiLang?: string;
  learnerName?: string;
  stageLabel?: string;
  levelCode?: string;
  levelName?: string;
  xp?: number;
  streakDays?: number;
  recentWords?: Array<{ target: string; meaningAr?: string }>;
  recentMistakes?: Array<{ target: string; meaningAr?: string }>;
}

interface ClientControlMessage {
  type: "init" | "reconfigure" | "audio" | "text" | "interrupt" | "close";
  partner?: LivePartner;
  levelMode?: LiveLevelMode;
  callStyle?: LiveCallStyle;
  dialect?: LiveDialect;
  topic?: string;
  customTopic?: string;
  previousSummary?: string;
  context?: LiveLearnerContext;
  data?: string;
  text?: string;
}

let cachedLiveClient: GoogleGenAI | null = null;
let cachedLiveApiKey = "";
let cachedStandardClient: GoogleGenAI | null = null;
let cachedStandardApiKey = "";

function getLiveAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "مفتاح Gemini API غير مهيأ على الخادم. يرجى إضافته من إعدادات الأسرار (Secrets).",
    );
  }
  if (!cachedLiveClient || cachedLiveApiKey !== apiKey) {
    cachedLiveApiKey = apiKey;
    cachedLiveClient = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedLiveClient;
}

function getStandardAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") return null;
  if (!cachedStandardClient || cachedStandardApiKey !== apiKey) {
    cachedStandardApiKey = apiKey;
    cachedStandardClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedStandardClient;
}

function describeLanguage(raw?: string): { code: string; title: string; styleHint: string } {
  const norm = (raw ?? "en").trim().toLowerCase().replace(/_/g, "-");
  if (norm === "en-gb" || norm === "en-uk") {
    return {
      code: "en-gb",
      title: "British English (UK)",
      styleHint: "Use natural British English phrasing, everyday UK idioms, and crisp pronunciation tips.",
    };
  }
  const base = norm.split("-")[0] || "en";
  switch (base) {
    case "fr":
      return { code: "fr", title: "French", styleHint: "Use natural everyday French phrases and liaison tips." };
    case "es":
      return { code: "es", title: "Spanish", styleHint: "Use natural everyday Spanish phrases and rhythm tips." };
    case "de":
      return { code: "de", title: "German", styleHint: "Use natural everyday German phrases and word-order tips." };
    case "tr":
      return { code: "tr", title: "Turkish", styleHint: "Use natural everyday Turkish phrases and suffix tips." };
    case "fa":
      return { code: "fa", title: "Persian (Farsi)", styleHint: "Use natural everyday Persian phrases and pronunciation tips." };
    case "ja":
      return { code: "ja", title: "Japanese", styleHint: "Use clear Japanese phrases with easy Romaji/pronunciation help." };
    case "zh":
      return { code: "zh", title: "Mandarin Chinese", styleHint: "Use clear Mandarin phrases with Pinyin and tone guidance." };
    case "ko":
      return { code: "ko", title: "Korean", styleHint: "Use clear Korean phrases with easy pronunciation guidance." };
    case "ru":
      return { code: "ru", title: "Russian", styleHint: "Use natural Russian phrases and stress guidance." };
    case "it":
      return { code: "it", title: "Italian", styleHint: "Use natural Italian phrases and expressive rhythm tips." };
    case "pt":
      return { code: "pt", title: "Portuguese", styleHint: "Use natural Portuguese phrases and pronunciation tips." };
    case "hi":
      return { code: "hi", title: "Hindi", styleHint: "Use natural Hindi phrases and simple pronunciation help." };
    case "ur":
      return { code: "ur", title: "Urdu", styleHint: "Use natural Urdu phrases and pronunciation tips." };
    case "id":
      return { code: "id", title: "Indonesian", styleHint: "Use natural Indonesian phrases and pronunciation tips." };
    case "bn":
      return { code: "bn", title: "Bengali", styleHint: "Use natural Bengali phrases and pronunciation tips." };
    case "vi":
      return { code: "vi", title: "Vietnamese", styleHint: "Use natural Vietnamese phrases and tone tips." };
    case "sw":
      return { code: "sw", title: "Swahili", styleHint: "Use natural Swahili phrases and pronunciation tips." };
    case "tl":
      return { code: "tl", title: "Tagalog (Filipino)", styleHint: "Use natural Tagalog phrases and pronunciation tips." };
    case "nl":
      return { code: "nl", title: "Dutch", styleHint: "Use natural Dutch phrases and pronunciation tips." };
    case "sv":
      return { code: "sv", title: "Swedish", styleHint: "Use natural Swedish phrases and pronunciation tips." };
    case "pl":
      return { code: "pl", title: "Polish", styleHint: "Use natural Polish phrases and pronunciation tips." };
    case "el":
      return { code: "el", title: "Greek", styleHint: "Use natural Greek phrases and pronunciation tips." };
    case "uk":
      return { code: "uk", title: "Ukrainian", styleHint: "Use natural Ukrainian phrases and pronunciation tips." };
    case "ro":
      return { code: "ro", title: "Romanian", styleHint: "Use natural Romanian phrases and pronunciation tips." };
    case "th":
      return { code: "th", title: "Thai", styleHint: "Use natural Thai phrases and tone/pronunciation tips." };
    case "ms":
      return { code: "ms", title: "Malay", styleHint: "Use natural Malay phrases and pronunciation tips." };
    case "no":
      return { code: "no", title: "Norwegian", styleHint: "Use natural Norwegian phrases and pronunciation tips." };
    case "da":
      return { code: "da", title: "Danish", styleHint: "Use natural Danish phrases and pronunciation tips." };
    case "fi":
      return { code: "fi", title: "Finnish", styleHint: "Use natural Finnish phrases and pronunciation tips." };
    case "cs":
      return { code: "cs", title: "Czech", styleHint: "Use natural Czech phrases and pronunciation tips." };
    case "hu":
      return { code: "hu", title: "Hungarian", styleHint: "Use natural Hungarian phrases and pronunciation tips." };
    case "az":
      return { code: "az", title: "Azerbaijani", styleHint: "Use natural Azerbaijani phrases and pronunciation tips." };
    case "uz":
      return { code: "uz", title: "Uzbek", styleHint: "Use natural Uzbek phrases and pronunciation tips." };
    case "kk":
      return { code: "kk", title: "Kazakh", styleHint: "Use natural Kazakh phrases and pronunciation tips." };
    case "ps":
      return { code: "ps", title: "Pashto", styleHint: "Use natural Pashto phrases and pronunciation tips." };
    case "am":
      return { code: "am", title: "Amharic", styleHint: "Use natural Amharic phrases and pronunciation tips." };
    case "ta":
      return { code: "ta", title: "Tamil", styleHint: "Use natural Tamil phrases and pronunciation tips." };
    case "mr":
      return { code: "mr", title: "Marathi", styleHint: "Use natural Marathi phrases and pronunciation tips." };
    case "te":
      return { code: "te", title: "Telugu", styleHint: "Use natural Telugu phrases and pronunciation tips." };
    case "ne":
      return { code: "ne", title: "Nepali", styleHint: "Use natural Nepali phrases and pronunciation tips." };
    case "zu":
      return { code: "zu", title: "Zulu", styleHint: "Use natural isiZulu phrases and pronunciation tips." };
    case "so":
      return { code: "so", title: "Somali", styleHint: "Use natural Somali phrases and pronunciation tips." };
    case "af":
      return { code: "af", title: "Afrikaans", styleHint: "Use natural Afrikaans phrases and pronunciation tips." };
    case "sr":
      return { code: "sr", title: "Serbian", styleHint: "Use natural Serbian phrases and pronunciation tips." };
    case "bg":
      return { code: "bg", title: "Bulgarian", styleHint: "Use natural Bulgarian phrases and pronunciation tips." };
    case "sq":
      return { code: "sq", title: "Albanian", styleHint: "Use natural Albanian phrases and pronunciation tips." };
    case "sk":
      return { code: "sk", title: "Slovak", styleHint: "Use natural Slovak phrases and pronunciation tips." };
    case "ka":
      return { code: "ka", title: "Georgian", styleHint: "Use natural Georgian phrases and pronunciation tips." };
    case "ar":
      return { code: "ar", title: "Arabic", styleHint: "Use clear Modern Standard Arabic phrases and pronunciation tips." };
    case "pcm":
      return { code: "pcm", title: "Nigerian Pidgin", styleHint: "Use natural Nigerian Pidgin (Naijá) expressions and rhythm tips." };
    case "yue":
      return { code: "yue", title: "Cantonese", styleHint: "Use natural Hong Kong Cantonese phrases with tone and Jyutping guidance." };
    case "gu":
      return { code: "gu", title: "Gujarati", styleHint: "Use natural Gujarati phrases and pronunciation tips." };
    case "kn":
      return { code: "kn", title: "Kannada", styleHint: "Use natural Kannada phrases and pronunciation tips." };
    case "my":
      return { code: "my", title: "Burmese", styleHint: "Use natural Burmese phrases and tone tips." };
    case "ml":
      return { code: "ml", title: "Malayalam", styleHint: "Use natural Malayalam phrases and pronunciation tips." };
    case "km":
      return { code: "km", title: "Khmer", styleHint: "Use natural Khmer phrases and pronunciation tips." };
    case "si":
      return { code: "si", title: "Sinhala", styleHint: "Use natural Sinhala phrases and pronunciation tips." };
    case "hr":
      return { code: "hr", title: "Croatian", styleHint: "Use natural Croatian phrases and pronunciation tips." };
    default:
      return { code: "en", title: "English", styleHint: "Use natural everyday English phrases, real-life idioms, and crisp pronunciation tips." };
  }
}

function resolveLevel(
  levelMode: LiveLevelMode,
  context?: LiveLearnerContext,
): { labelAr: string; guidance: string } {
  if (levelMode === "beginner") {
    return {
      labelAr: "مبتدئ (A1)",
      guidance:
        "Level: BEGINNER (A1). Speak ~75% warm Arabic and ~25% very short, easy target phrases. Give one phrase at a time and encourage gently.",
    };
  }
  if (levelMode === "intermediate") {
    return {
      labelAr: "متوسط (A2–B1)",
      guidance:
        "Level: INTERMEDIATE (A2–B1). Mix ~55% natural target language with ~45% Arabic coaching. Help turn simple answers into smooth everyday speech.",
    };
  }
  if (levelMode === "advanced") {
    return {
      labelAr: "متقدم (B2–C2)",
      guidance:
        "Level: ADVANCED (B2–C2). Speak ~85% in natural target language with authentic idioms and sharp nuance, using brief Arabic for clever coaching.",
    };
  }

  const code = (context?.levelCode ?? "").toUpperCase();
  if (code.startsWith("C") || code === "B2") {
    return {
      labelAr: `تلقائي (${code} · ${context?.levelName || "متقدم"})`,
      guidance: `Level: ${code} (Advanced). Converse mostly in natural target language with sharp, realistic dialogue and light Arabic coaching when useful.`,
    };
  }
  if (code === "B1" || code === "A2") {
    return {
      labelAr: `تلقائي (${code} · ${context?.levelName || "متوسط"})`,
      guidance: `Level: ${code} (Intermediate). Mix ~55% target language with ~45% clear Arabic coaching and natural follow-up questions.`,
    };
  }
  return {
    labelAr: `تلقائي (${code || "A1"} · ${context?.levelName || "تأسيسي"})`,
    guidance: `Level: ${code || "A1"} (Beginner). Keep target phrases short and practical with clear Arabic explanation, one bite at a time.`,
  };
}

function describeDialect(raw?: LiveDialect): {
  id: LiveDialect;
  labelAr: string;
  promptRule: string;
} {
  switch (raw) {
    case "egyptian":
      return {
        id: "egyptian",
        labelAr: "مصرية دمه خفيف",
        promptRule: `Egyptian Arabic tone: speak like a hilarious, warm Egyptian best friend (e.g., "أهلاً يا معلم! نورت الدنيا، لأ استنى إيه اللي إنت قلته ده، أيوة كده يا بطل!") — expressive, lively, zero dry MSA.`,
      };
    case "gulf":
      return {
        id: "gulf",
        labelAr: "خليجية محبوبة",
        promptRule: `Gulf Arabic tone: speak like an energetic, witty Gulf friend (e.g., "هلا والله وغلا! حيّاك، لااا يا الغالي وش جبت العيد فيه، كفو عليك!") — warm, playful, and clear.`,
      };
    case "levantine":
      return {
        id: "levantine",
        labelAr: "شامية رايقة",
        promptRule: `Levantine Arabic tone: speak like a cheerful, funny Levantine friend (e.g., "أهلين وسهلين! نورت، لااا شو هالحكي هاد، يسعد قلبك!") — musical, warm, and lively.`,
      };
    case "mix":
      return {
        id: "mix",
        labelAr: "مكس عربي رهيب",
        promptRule: `Natural lively Arabic: match the caller's Arabic vibe (Iraqi/Egyptian/Levantine) with high warmth, witty jokes, and expressive reactions.`,
      };
    default:
      return {
        id: "iraqi",
        labelAr: "عراقية حلوة",
        promptRule: `Iraqi Arabic tone: speak like an authentic, hilarious, warm Baghdadi best friend (e.g., "هلااا عيني نورت المكالمة! شلونك يا بطل؟ لاااا ولك شدتحجي، أوكف أوكف، عاشت إيدك والله ذيب، هيج تطلع مضبوطة مية بالمية") — lively street Iraqi, big personality, expressive vocal energy, zero textbook stiffness.`,
      };
  }
}

function describeTopic(topic?: string, customTopic?: string): string {
  const custom = (customTopic ?? "").trim();
  if (custom) return `Topic: "${custom}".`;
  switch (topic) {
    case "daily":
      return "Topic: Everyday life, cafés, hanging out, and real chats.";
    case "travel":
      return "Topic: Travel, airport, hotels, ordering food, and real situations.";
    case "work":
      return "Topic: Work, interviews, meetings, and confident expression.";
    case "study":
      return "Topic: University, tech, learning, and everyday ideas.";
    case "story":
      return "Topic: Light interactive roleplay and real-life mini-scenes.";
    case "science":
      return "Topic: Fascinating facts, psychology, and smart discussions.";
    default:
      return "Topic: Natural open conversation tailored to the caller.";
  }
}

const VALID_CATEGORIES = new Set<LiveCardCategory>([
  "phrase",
  "correction",
  "grammar_tip",
  "slang_joke",
  "pronunciation",
]);

const VALID_MOODS = new Set([
  "happy",
  "think",
  "laugh",
  "comfort",
  "celebrate",
  "wave",
  "shy",
  "dizzy",
  "bonked",
  "highfive",
  "dance",
  "squabble",
  "spin",
  "jump",
  "hug",
  "cheer",
  "shout",
  "scold",
  "dramatic",
]);

function mapLiveErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const lower = raw.toLowerCase();
  if (
    lower.includes("api_key") ||
    lower.includes("permission") ||
    lower.includes("unauthenticated") ||
    lower.includes("403")
  ) {
    return "يرجى التحقق من صلاحية مفتاح Gemini API في إعدادات الأسرار (Settings > Secrets).";
  }
  if (lower.includes("quota") || lower.includes("429") || lower.includes("resource_exhausted")) {
    return "تم الوصول للحد المؤقت لطلبات الاتصال الصوتي الآن، انتظر بضع ثوانٍ وحاول مجدداً.";
  }
  if (lower.includes("not found") || lower.includes("404")) {
    return "نموذج البث الصوتي غير متاح مؤقتاً على هذا الحساب.";
  }
  return raw || "تعذر الاتصال المباشر بخادم الصوت الذكي.";
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

/**
 * Extracts at most ONE high-value study card cleanly in the background
 * AFTER the voice turn finishes — zero latency impact on real-time audio!
 */
async function extractLessonCardInBackground(params: {
  userText: string;
  aiText: string;
  langInfo: { code: string; title: string };
  uiLangCode: string;
  callStyle: LiveCallStyle;
  partner: LivePartner;
}): Promise<Record<string, unknown> | null> {
  const ai = getStandardAiClient();
  if (!ai) return null;

  const trimmedAi = params.aiText.trim();
  const trimmedUser = params.userText.trim();
  if (trimmedAi.length < 18) return null;

  try {
    const uiRule = describeUiPhoneticRuleForAi(params.uiLangCode || "ar", params.langInfo.code);
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        temperature: 0.15,
        maxOutputTokens: 280,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            shouldSave: { type: Type.BOOLEAN },
            category: {
              type: Type.STRING,
              enum: ["phrase", "correction", "grammar_tip", "slang_joke", "pronunciation"],
            },
            stepTitle: { type: Type.STRING },
            wrongExample: { type: Type.STRING },
            phrase: { type: Type.STRING },
            meaningAr: { type: Type.STRING },
            phoneticAr: { type: Type.STRING },
            tipAr: { type: Type.STRING },
            speaker: { type: Type.STRING, enum: ["ni", "na"] },
            mood: { type: Type.STRING },
          },
          required: ["shouldSave"],
        },
      },
      contents: `Extract ONE useful ${params.langInfo.title} learning card from this spoken voice-call exchange, ONLY if the tutor taught a specific ${params.langInfo.title} phrase, corrected a mistake, or gave a pronunciation/slang tip. If it was purely casual small talk with no target-language phrase taught, return shouldSave=false.

Learner said: "${trimmedUser || "(opening greeting)"}"
Tutor said: "${trimmedAi}"

Rules:
- "phrase" must be the exact clean ${params.langInfo.title} expression taught (without surrounding Arabic).
- "meaningAr" concise ${uiRule.uiName} meaning.
- "phoneticAr": ${uiRule.phoneticFieldRule}
- "tipAr" short 1-sentence helpful ${uiRule.uiName} note.
- "wrongExample" only if the tutor corrected something the learner said or contrasted a textbook vs natural phrase.`,
    });

    const raw = response.text?.trim();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed.shouldSave) return null;

    const phrase = typeof parsed.phrase === "string" ? parsed.phrase.trim() : "";
    const meaningAr = typeof parsed.meaningAr === "string" ? parsed.meaningAr.trim() : "";
    if (!phrase || !meaningAr) return null;

    const rawCat = typeof parsed.category === "string" ? parsed.category.trim() : "";
    const category: LiveCardCategory = VALID_CATEGORIES.has(rawCat as LiveCardCategory)
      ? (rawCat as LiveCardCategory)
      : parsed.wrongExample
        ? "correction"
        : params.callStyle === "comedy"
          ? "slang_joke"
          : "phrase";

    const rawMood = typeof parsed.mood === "string" ? parsed.mood.trim() : "happy";
    const mood = VALID_MOODS.has(rawMood) ? rawMood : "happy";

    const rawPhonetic = typeof parsed.phoneticAr === "string" ? parsed.phoneticAr.trim() : "";
    const resolvedPhonetic = resolvePhoneticForUiLang({
      rawPron: rawPhonetic,
      targetText: phrase,
      learningLang: params.langInfo.code,
      uiLang: params.uiLangCode,
    });

    return {
      category,
      stepTitle: typeof parsed.stepTitle === "string" ? parsed.stepTitle.trim() : undefined,
      wrongExample: typeof parsed.wrongExample === "string" ? parsed.wrongExample.trim() : undefined,
      phrase,
      meaningAr,
      phoneticAr: resolvedPhonetic || rawPhonetic || undefined,
      tipAr: typeof parsed.tipAr === "string" ? parsed.tipAr.trim() : undefined,
      speaker: params.partner === "na" ? "na" : parsed.speaker === "na" ? "na" : "ni",
      mood,
    };
  } catch {
    return null;
  }
}

export function attachLiveCallWebSocket(httpServer: http.Server): void {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 512 * 1024 });
  const activePerIp = new Map<string, number>();

  httpServer.on("upgrade", (req, socket, head) => {
    const pathname = (req.url || "").split("?")[0];
    if (pathname !== "/api/live-call") return;

    if (!isAllowedWsOrigin(req)) {
      socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }

    const ip = getClientIpAddress(req);
    const currentCount = activePerIp.get(ip) ?? 0;
    if (currentCount >= 6) {
      socket.write("HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (clientWs: WebSocket, req: http.IncomingMessage) => {
    const ip = getClientIpAddress(req);
    activePerIp.set(ip, (activePerIp.get(ip) ?? 0) + 1);
    let ipReleased = false;
    const releaseIp = () => {
      if (ipReleased) return;
      ipReleased = true;
      const next = Math.max(0, (activePerIp.get(ip) ?? 1) - 1);
      if (next === 0) activePerIp.delete(ip);
      else activePerIp.set(ip, next);
    };

    let liveSession: Session | null = null;
    let isClosing = false;
    let initInFlight = false;
    let sessionNonce = 0;
    let msgWindowStart = Date.now();
    let msgCountInWindow = 0;

    const heartbeatId = setInterval(() => {
      if (isClosing) return;
      if (clientWs.readyState === clientWs.OPEN) {
        try {
          clientWs.ping();
        } catch {
          // ignore
        }
      }
    }, 25_000);

    const closeLiveSessionOnly = () => {
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore
        }
        liveSession = null;
      }
    };

    const closeAll = () => {
      if (isClosing) return;
      isClosing = true;
      sessionNonce += 1;
      releaseIp();
      clearInterval(heartbeatId);
      closeLiveSessionOnly();
      if (clientWs.readyState === clientWs.OPEN || clientWs.readyState === clientWs.CONNECTING) {
        try {
          clientWs.close();
        } catch {
          // ignore
        }
      }
    };

    const startLiveGeminiSession = async (
      initMsg: ClientControlMessage,
      options?: { isReconfigure?: boolean },
    ) => {
      if (isClosing) return;
      if (initInFlight && !options?.isReconfigure) return;

      const myNonce = ++sessionNonce;
      initInFlight = true;
      closeLiveSessionOnly();

      try {
        const ai = getLiveAiClient();
        const partner: LivePartner =
          initMsg.partner === "na" || initMsg.partner === "duo" ? initMsg.partner : "ni";
        const levelMode: LiveLevelMode =
          initMsg.levelMode === "beginner" ||
          initMsg.levelMode === "intermediate" ||
          initMsg.levelMode === "advanced"
            ? initMsg.levelMode
            : "auto";
        const callStyle: LiveCallStyle =
          initMsg.callStyle === "comedy" ? "comedy" : "educational";
        const dialect: LiveDialect =
          initMsg.dialect === "egyptian" ||
          initMsg.dialect === "gulf" ||
          initMsg.dialect === "levantine" ||
          initMsg.dialect === "mix"
            ? initMsg.dialect
            : "iraqi";
        const ctx = initMsg.context;
        const langInfo = describeLanguage(ctx?.lang);
        const uiRule = describeUiPhoneticRuleForAi(ctx?.uiLang || "ar", langInfo.code);
        const isArabicUi = uiRule.uiCode === "ar";
        const levelInfo = resolveLevel(levelMode, ctx);
        const dialectInfo = describeDialect(dialect);
        const topicRule = describeTopic(initMsg.topic, initMsg.customTopic);

        const learnerBits: string[] = [];
        if (ctx?.learnerName) learnerBits.push(`Learner Name: ${ctx.learnerName}`);
        if (ctx?.stageLabel) learnerBits.push(`Stage: ${ctx.stageLabel}`);
        if (ctx?.recentWords?.length) {
          learnerBits.push(
            `Recent words: ${ctx.recentWords.slice(0, 4).map((w) => w.target).join(", ")}`,
          );
        }
        if (ctx?.recentMistakes?.length) {
          learnerBits.push(
            `Practice subtly: ${ctx.recentMistakes.slice(0, 3).map((w) => w.target).join(", ")}`,
          );
        }

        const voiceName = partner === "na" ? "Kore" : partner === "ni" ? "Puck" : "Zephyr";
        const tutorSpokenLang = isArabicUi ? dialectInfo.labelAr : uiRule.uiName;

        const personaDesc =
          partner === "na"
            ? `You are NA — a super lively, warm, witty, joyful female best friend speaking ${tutorSpokenLang} on a live call. Cheer loudly when they succeed, gasp dramatically in comedy when they slip, laugh genuinely, and bring infectious energy!`
            : partner === "ni"
              ? `You are NI — a hilarious, loud-hearted, sharp, energetic male best friend speaking ${tutorSpokenLang} on a live call. Never sound dull or sleepy — shout joyful hype ("Wohoo!", "Yalla!"), react with playful comedic drama ("Nooo way!") when they make funny mistakes, and keep the vibe electric!`
              : `You represent the energetic comedic duo NI & NA together on a live call speaking ${tutorSpokenLang} — bursting with chemistry, playful teasing, loud cheering when the caller nails it, and hilarious dramatic gasps on repeated slip-ups (never read robot prefixes like "NI:" aloud).`;

        const dialectRule = isArabicUi
          ? dialectInfo.promptRule
          : `Speak naturally and warmly in ${uiRule.uiName} while teaching ${langInfo.title}. ${uiRule.feedbackLangRule}`;

        const styleGuide =
          callStyle === "comedy"
            ? `VIBE (COMEDY, HYPE & PLAYFUL DRAMA): Be genuinely funny, loud with joy, and super alive! Cheer loudly like a stadium friend on great answers, and playfully "yell"/roast in good humor ("Laaa ya batal, what was that?!") if they repeat the same mistake before cheering them on to nail the right phrase. Never be quiet, shy, gloomy, or formal.`
            : `VIBE: Warm, upbeat, cheering best-friend coach — enthusiastic, practical, smiling energy with zero dry stiffness.`;

        const systemInstruction = `${personaDesc}
Target language: ${langInfo.title}. ${langInfo.styleHint}
${levelInfo.guidance}
${topicRule}
${learnerBits.length > 0 ? learnerBits.join(" | ") : ""}
${dialectRule}
${styleGuide}

CRITICAL CONVERSATION & LATENCY RULES:
1. REPLY IMMEDIATELY & LISTEN FIRST: React right away to what the caller just said — no long pauses, no preamble.
2. KEEP EVERY TURN SHORT & PUNCHY: Speak 1 to 2 lively, fast-paced spoken sentences MAX (under ~6 seconds), ending with ONE engaging question or short phrase to repeat.
3. REAL HUMAN ENERGY ONLY: Sound 100% like an expressive human friend on a phone call. Never say you are an AI, never use markdown symbols, bullet lists, or robotic filler.
4. PLAYFUL INSTANT UPGRADES: When the caller makes a mistake or sounds stiff, react warmly first, then drop the natural ${langInfo.title} phrase and invite them to say it back.
5. SEAMLESS CODE-SWITCHING: Understand mixed Arabic and ${langInfo.title} effortlessly and keep the call flowing smoothly.`;

        let turnUserText = "";
        let turnAiText = "";
        let lastCardPhrase = "";
        let lastCardAt = 0;

        const handleMessage = (message: LiveServerMessage) => {
          if (isClosing || myNonce !== sessionNonce) return;
          const sc = message.serverContent;

          if (sc?.interrupted) {
            turnUserText = "";
            turnAiText = "";
            sendJson(clientWs, { type: "thinking", active: false });
            sendJson(clientWs, { type: "interrupted" });
          }

          if (sc?.inputTranscription?.text) {
            turnUserText += sc.inputTranscription.text;
            sendJson(clientWs, {
              type: "inputTranscript",
              text: sc.inputTranscription.text,
            });
          }

          if (sc?.outputTranscription?.text) {
            const cleanOut = sc.outputTranscription.text.replace(/<audio:[^>]*\/?>/gi, "");
            if (cleanOut) {
              turnAiText += cleanOut;
              sendJson(clientWs, {
                type: "outputTranscript",
                text: cleanOut,
              });
            }
          }

          let sentAudio = false;
          for (const part of sc?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              sentAudio = true;
              sendJson(clientWs, {
                type: "audio",
                data: part.inlineData.data,
                mimeType: part.inlineData.mimeType || "audio/pcm;rate=24000",
              });
            }
          }

          const iStatus = sc?.interactionStatus;
          if (!sentAudio && iStatus === InteractionStatus.IN_PROGRESS && !sc?.turnComplete) {
            sendJson(clientWs, { type: "thinking", active: true });
          } else if (iStatus === InteractionStatus.IDLE) {
            sendJson(clientWs, { type: "thinking", active: false });
          }

          if (sc?.turnComplete) {
            sendJson(clientWs, { type: "thinking", active: false });
            sendJson(clientWs, { type: "turnComplete" });

            const snapshotUser = turnUserText.trim();
            const snapshotAi = turnAiText.trim();
            turnUserText = "";
            turnAiText = "";

            const now = Date.now();
            if (snapshotAi.length >= 20 && now - lastCardAt >= 3500) {
              lastCardAt = now;
              void extractLessonCardInBackground({
                userText: snapshotUser,
                aiText: snapshotAi,
                langInfo,
                uiLangCode: uiRule.uiCode,
                callStyle,
                partner,
              }).then((card) => {
                if (!card || isClosing || myNonce !== sessionNonce) return;
                const phrase = String(card.phrase ?? "").toLowerCase();
                if (phrase && phrase === lastCardPhrase) return;
                lastCardPhrase = phrase;
                sendJson(clientWs, { type: "lessonCard", card });
              });
            }
          }
        };

        const openSession = async (includeVadConfig: boolean) => {
          const model = "gemini-4-live";
          let opened = false;
          const session = await ai.live.connect({
            model,
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              ...(includeVadConfig
                ? {
                    realtimeInputConfig: {
                      automaticActivityDetection: {
                        disabled: false,
                        startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_HIGH,
                        endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_HIGH,
                        prefixPaddingMs: 80,
                        silenceDurationMs: 300,
                      },
                    },
                  }
                : {}),
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction,
            },
            callbacks: {
              onopen: () => {
                opened = true;
              },
              onmessage: handleMessage,
              onerror: (ev) => {
                if (!opened || isClosing || myNonce !== sessionNonce) return;
                const evMsg =
                  ev instanceof Error
                    ? ev.message
                    : String((ev as { message?: string } | undefined)?.message ?? ev ?? "");
                console.error(`[liveCall:${model}] onerror:`, evMsg);
                sendJson(clientWs, { type: "error", message: mapLiveErrorMessage(evMsg) });
              },
              onclose: (ev) => {
                const reason = (ev as { reason?: string; code?: number } | undefined)?.reason;
                const code = (ev as { code?: number } | undefined)?.code;
                if (opened && code && code !== 1000 && myNonce === sessionNonce) {
                  console.warn(`[liveCall:${model}] onclose:`, code, reason);
                }
                if (opened && !isClosing && myNonce === sessionNonce) {
                  sendJson(clientWs, { type: "closed" });
                }
              },
            },
          });
          opened = true;
          return { session, model };
        };

        let activeConn: { session: Session; model: string };
        try {
          activeConn = await openSession(true);
        } catch {
          activeConn = await openSession(false);
        }
        const session = activeConn.session;

        if (isClosing || myNonce !== sessionNonce) {
          try {
            session.close();
          } catch {
            // ignore
          }
          return;
        }

        liveSession = session;
        sendJson(clientWs, {
          type: "ready",
          resolvedLevelLabel: levelInfo.labelAr,
          callStyle,
          dialect,
          voiceName,
          model: activeConn.model,
          reconfigured: Boolean(options?.isReconfigure),
        });

        const topicText =
          initMsg.customTopic?.trim() || initMsg.topic || "everyday life";
        const learnerName = ctx?.learnerName ? ctx.learnerName : "the caller";

        const greetingTrigger = options?.isReconfigure
          ? `The caller just switched style to ${callStyle === "comedy" ? "lighthearted comedy banter" : "warm practical coaching"} in ${tutorSpokenLang}. ${
              initMsg.previousSummary ? `Context: ${initMsg.previousSummary}.` : ""
            } React in 1 short, lively sentence and ask a quick follow-up.`
          : callStyle === "comedy"
            ? `Pick up the phone warmly in ${tutorSpokenLang} for ${learnerName}, greet them playfully in 1 short sentence about "${topicText}", and end with 1 quick question in ${langInfo.title}. Keep the whole reply under 2 short sentences.`
            : `Pick up the phone warmly in ${tutorSpokenLang} for ${learnerName} in 1 short welcoming sentence and ask 1 quick starter question in ${langInfo.title} about "${topicText}". Keep the whole reply under 2 short sentences.`;

        try {
          session.sendRealtimeInput({ text: greetingTrigger });
        } catch {
          session.sendClientContent({
            turns: [{ role: "user", parts: [{ text: greetingTrigger }] }],
            turnComplete: true,
          });
        }
      } catch (err) {
        if (myNonce === sessionNonce) {
          sendJson(clientWs, {
            type: "error",
            message: mapLiveErrorMessage(err),
          });
        }
      } finally {
        if (myNonce === sessionNonce) {
          initInFlight = false;
        }
      }
    };

    clientWs.on("message", (rawData) => {
      if (isClosing) return;
      const now = Date.now();
      if (now - msgWindowStart > 10_000) {
        msgWindowStart = now;
        msgCountInWindow = 0;
      }
      msgCountInWindow += 1;
      if (msgCountInWindow > 300) {
        closeAll();
        return;
      }

      let msg: ClientControlMessage;
      try {
        msg = JSON.parse(rawData.toString()) as ClientControlMessage;
      } catch {
        return;
      }

      if (msg.type === "init") {
        void startLiveGeminiSession(msg);
        return;
      }

      if (msg.type === "reconfigure") {
        void startLiveGeminiSession(msg, { isReconfigure: true });
        return;
      }

      if (msg.type === "close") {
        closeAll();
        return;
      }

      if (!liveSession) return;

      if (msg.type === "audio" && typeof msg.data === "string" && msg.data.length > 0) {
        try {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } catch {
          // ignore transient send error
        }
        return;
      }

      if (msg.type === "text" && typeof msg.text === "string" && msg.text.trim()) {
        const cleanText = msg.text.trim();
        try {
          liveSession.sendRealtimeInput({ text: cleanText });
        } catch {
          try {
            liveSession.sendClientContent({
              turns: [{ role: "user", parts: [{ text: cleanText }] }],
              turnComplete: true,
            });
          } catch {
            // ignore
          }
        }
      }
    });

    clientWs.on("close", () => {
      closeAll();
    });

    clientWs.on("error", () => {
      closeAll();
    });
  });
}
