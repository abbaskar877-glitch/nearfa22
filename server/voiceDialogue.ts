import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  describeUiPhoneticRuleForAi,
  resolvePhoneticForUiLang,
} from "./phoneticByUiEngine.ts";
import { synthesizeMaleSpeech } from "./ttsService.ts";

export type DialoguePartner = "ni" | "na" | "duo";
export type DialogueLevelMode = "auto" | "beginner" | "intermediate" | "advanced";
export type DialogueCallStyle = "educational" | "comedy";
export type DialogueDialect = "iraqi" | "egyptian" | "gulf" | "levantine" | "mix";
export type DialogueMood =
  | "happy"
  | "wave"
  | "laugh"
  | "think"
  | "comfort"
  | "celebrate"
  | "shy";

export interface DialogueHistoryTurn {
  role: "user" | "model";
  speaker?: "ni" | "na" | "duo";
  text: string;
}

export interface DialogueLearnerContext {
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

export interface DialogueTaughtPhrase {
  phrase: string;
  meaningAr: string;
  phoneticAr?: string;
}

export interface VoiceDialogueResponse {
  silenceDetected?: boolean;
  userTranscript: string;
  activeSpeaker: "ni" | "na" | "duo";
  niMood: DialogueMood;
  naMood: DialogueMood;
  displayReplyAr: string;
  spokenText: string;
  niLine?: string;
  naLine?: string;
  gentleCorrection?: string;
  taughtPhrase?: DialogueTaughtPhrase;
  suggestedHints: string[];
  resolvedLevelLabel: string;
  audioBase64?: string;
  audioMimeType?: string;
}

const VALID_MOODS = new Set<DialogueMood>([
  "happy",
  "wave",
  "laugh",
  "think",
  "comfort",
  "celebrate",
  "shy",
]);

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = "";

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "مفتاح Gemini API غير مهيأ على الخادم. يرجى إضافته من إعدادات الأسرار (Secrets).",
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

function isNonRetryable(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string } | undefined;
  const status = errObj?.status;
  const lower = String(errObj?.message ?? error ?? "").toLowerCase();
  if (status === 400 || status === 401 || status === 403 || status === 404) return true;
  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission denied") ||
    lower.includes("unauthenticated") ||
    lower.includes("gemini_api_key")
  ) {
    return true;
  }
  return false;
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i >= maxRetries || isNonRetryable(err)) throw err;
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, i) + Math.floor(Math.random() * 160)));
    }
  }
  throw lastErr;
}

function parseJsonSafe<T>(rawText: string): T {
  let cleaned = rawText.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const s = cleaned.indexOf("{");
    const e = cleaned.lastIndexOf("}");
    if (s >= 0 && e > s) {
      return JSON.parse(cleaned.slice(s, e + 1)) as T;
    }
    throw new Error("Invalid JSON returned by Gemini");
  }
}

function normalizeMimeType(mime?: string): string {
  if (!mime) return "audio/wav";
  const clean = mime.split(";")[0].trim().toLowerCase();
  if (clean === "audio/x-wav" || clean === "audio/wave") return "audio/wav";
  if (clean === "audio/m4a" || clean === "audio/x-m4a" || clean === "audio/mp4a-latm") {
    return "audio/mp4";
  }
  if (clean === "audio/x-webm" || clean === "video/webm") return "audio/webm";
  if (clean === "audio/mp3" || clean === "audio/x-mp3") return "audio/mpeg";
  if (clean === "audio/opus") return "audio/ogg";
  if (
    clean === "audio/wav" ||
    clean === "audio/webm" ||
    clean === "audio/mp4" ||
    clean === "audio/mpeg" ||
    clean === "audio/ogg" ||
    clean === "audio/aac" ||
    clean === "audio/flac" ||
    clean === "audio/3gpp"
  ) {
    return clean;
  }
  return "audio/wav";
}

function describeLanguage(raw?: string): { code: string; title: string; styleHint: string } {
  const norm = (raw ?? "en").trim().toLowerCase().replace(/_/g, "-");
  if (norm === "en-gb" || norm === "en-uk") {
    return {
      code: "en-gb",
      title: "British English (UK)",
      styleHint: "Use natural British English expressions and pronunciation cues.",
    };
  }
  const base = norm.split("-")[0] || "en";
  switch (base) {
    case "fr":
      return { code: "fr", title: "French", styleHint: "Include natural French phrases and pronunciation tips." };
    case "es":
      return { code: "es", title: "Spanish", styleHint: "Include natural Spanish phrases and pronunciation tips." };
    case "de":
      return { code: "de", title: "German", styleHint: "Include natural German phrases and pronunciation tips." };
    case "tr":
      return { code: "tr", title: "Turkish", styleHint: "Include natural Turkish phrases and pronunciation tips." };
    case "fa":
      return { code: "fa", title: "Persian (Farsi)", styleHint: "Include natural Persian phrases and pronunciation tips." };
    case "ja":
      return { code: "ja", title: "Japanese", styleHint: "Include natural Japanese phrases (with Romaji/simple kana) and tips." };
    case "zh":
      return { code: "zh", title: "Mandarin Chinese", styleHint: "Include natural Mandarin phrases (with Pinyin) and tone tips." };
    case "ko":
      return { code: "ko", title: "Korean", styleHint: "Include natural Korean phrases (with simple pronunciation) and tips." };
    case "ru":
      return { code: "ru", title: "Russian", styleHint: "Include natural Russian phrases and pronunciation tips." };
    case "it":
      return { code: "it", title: "Italian", styleHint: "Include natural Italian phrases and pronunciation tips." };
    case "pt":
      return { code: "pt", title: "Portuguese", styleHint: "Include natural Portuguese phrases and pronunciation tips." };
    case "hi":
      return { code: "hi", title: "Hindi", styleHint: "Include natural Hindi phrases (Devanagari + simple pronunciation) and tips." };
    case "ur":
      return { code: "ur", title: "Urdu", styleHint: "Include natural Urdu phrases and pronunciation tips." };
    case "id":
      return { code: "id", title: "Indonesian", styleHint: "Include natural Indonesian phrases and pronunciation tips." };
    case "bn":
      return { code: "bn", title: "Bengali", styleHint: "Include natural Bengali phrases and pronunciation tips." };
    case "vi":
      return { code: "vi", title: "Vietnamese", styleHint: "Include natural Vietnamese phrases and tone tips." };
    case "sw":
      return { code: "sw", title: "Swahili", styleHint: "Include natural Swahili phrases and pronunciation tips." };
    case "tl":
      return { code: "tl", title: "Tagalog (Filipino)", styleHint: "Include natural Tagalog phrases and pronunciation tips." };
    case "nl":
      return { code: "nl", title: "Dutch", styleHint: "Include natural Dutch phrases and pronunciation tips." };
    case "sv":
      return { code: "sv", title: "Swedish", styleHint: "Include natural Swedish phrases and pronunciation tips." };
    case "pl":
      return { code: "pl", title: "Polish", styleHint: "Include natural Polish phrases and pronunciation tips." };
    case "el":
      return { code: "el", title: "Greek", styleHint: "Include natural Greek phrases and pronunciation tips." };
    case "uk":
      return { code: "uk", title: "Ukrainian", styleHint: "Include natural Ukrainian phrases and pronunciation tips." };
    case "ro":
      return { code: "ro", title: "Romanian", styleHint: "Include natural Romanian phrases and pronunciation tips." };
    case "th":
      return { code: "th", title: "Thai", styleHint: "Include natural Thai phrases and tone/pronunciation tips." };
    case "ms":
      return { code: "ms", title: "Malay", styleHint: "Include natural Malay phrases and pronunciation tips." };
    case "no":
      return { code: "no", title: "Norwegian", styleHint: "Include natural Norwegian phrases and pronunciation tips." };
    case "da":
      return { code: "da", title: "Danish", styleHint: "Include natural Danish phrases and pronunciation tips." };
    case "fi":
      return { code: "fi", title: "Finnish", styleHint: "Include natural Finnish phrases and vowel-length tips." };
    case "cs":
      return { code: "cs", title: "Czech", styleHint: "Include natural Czech phrases and pronunciation tips." };
    case "hu":
      return { code: "hu", title: "Hungarian", styleHint: "Include natural Hungarian phrases and pronunciation tips." };
    case "az":
      return { code: "az", title: "Azerbaijani", styleHint: "Include natural Azerbaijani phrases and pronunciation tips." };
    case "uz":
      return { code: "uz", title: "Uzbek", styleHint: "Include natural Uzbek phrases and pronunciation tips." };
    case "kk":
      return { code: "kk", title: "Kazakh", styleHint: "Include natural Kazakh phrases and pronunciation tips." };
    case "ps":
      return { code: "ps", title: "Pashto", styleHint: "Include natural Pashto phrases and pronunciation tips." };
    case "am":
      return { code: "am", title: "Amharic", styleHint: "Include natural Amharic phrases and pronunciation tips." };
    case "ta":
      return { code: "ta", title: "Tamil", styleHint: "Include natural Tamil phrases and pronunciation tips." };
    case "mr":
      return { code: "mr", title: "Marathi", styleHint: "Include natural Marathi phrases and pronunciation tips." };
    case "te":
      return { code: "te", title: "Telugu", styleHint: "Include natural Telugu phrases and pronunciation tips." };
    case "ne":
      return { code: "ne", title: "Nepali", styleHint: "Include natural Nepali phrases and pronunciation tips." };
    case "zu":
      return { code: "zu", title: "Zulu", styleHint: "Include natural isiZulu phrases and click pronunciation tips." };
    case "so":
      return { code: "so", title: "Somali", styleHint: "Include natural Somali phrases and pronunciation tips." };
    case "af":
      return { code: "af", title: "Afrikaans", styleHint: "Include natural Afrikaans phrases and pronunciation tips." };
    case "sr":
      return { code: "sr", title: "Serbian", styleHint: "Include natural Serbian phrases and pronunciation tips." };
    case "bg":
      return { code: "bg", title: "Bulgarian", styleHint: "Include natural Bulgarian phrases and pronunciation tips." };
    case "sq":
      return { code: "sq", title: "Albanian", styleHint: "Include natural Albanian phrases and pronunciation tips." };
    case "sk":
      return { code: "sk", title: "Slovak", styleHint: "Include natural Slovak phrases and pronunciation tips." };
    case "ka":
      return { code: "ka", title: "Georgian", styleHint: "Include natural Georgian phrases and pronunciation tips." };
    case "ar":
      return { code: "ar", title: "Arabic", styleHint: "Include clear Modern Standard Arabic phrases and articulation tips." };
    case "pcm":
      return { code: "pcm", title: "Nigerian Pidgin", styleHint: "Include natural Nigerian Pidgin (Naijá) expressions and rhythm tips." };
    case "yue":
      return { code: "yue", title: "Cantonese", styleHint: "Include natural Hong Kong Cantonese phrases (with Jyutping/tonal tips)." };
    case "gu":
      return { code: "gu", title: "Gujarati", styleHint: "Include natural Gujarati phrases and pronunciation tips." };
    case "kn":
      return { code: "kn", title: "Kannada", styleHint: "Include natural Kannada phrases and pronunciation tips." };
    case "my":
      return { code: "my", title: "Burmese", styleHint: "Include natural Burmese phrases and tone/pronunciation tips." };
    case "ml":
      return { code: "ml", title: "Malayalam", styleHint: "Include natural Malayalam phrases and pronunciation tips." };
    case "km":
      return { code: "km", title: "Khmer", styleHint: "Include natural Khmer phrases and pronunciation tips." };
    case "si":
      return { code: "si", title: "Sinhala", styleHint: "Include natural Sinhala phrases and pronunciation tips." };
    case "hr":
      return { code: "hr", title: "Croatian", styleHint: "Include natural Croatian phrases and pronunciation tips." };
    default:
      return { code: "en", title: "English", styleHint: "Include natural everyday English phrases and pronunciation tips." };
  }
}

function resolveLearnerLevel(
  levelMode: DialogueLevelMode,
  context?: DialogueLearnerContext,
): { tier: "beginner" | "intermediate" | "advanced"; labelAr: string; guidance: string } {
  if (levelMode === "beginner") {
    return {
      tier: "beginner",
      labelAr: "مبتدئ (A1)",
      guidance:
        "Learner is BEGINNER (A1). Speak mostly in warm, simple Arabic/Iraqi + introduce 1–2 short, easy target-language phrases at a time. Explain gently, praise effort, and ask very simple either/or or short questions.",
    };
  }
  if (levelMode === "intermediate") {
    return {
      tier: "intermediate",
      labelAr: "متوسط (A2–B1)",
      guidance:
        "Learner is INTERMEDIATE (A2–B1). Mix 55% natural target-language sentences with 45% friendly Arabic explanations/tips. Encourage full sentences in the target language, teach natural expressions, and ask open-ended follow-up questions.",
    };
  }
  if (levelMode === "advanced") {
    return {
      tier: "advanced",
      labelAr: "متقدم (B2–C2)",
      guidance:
        "Learner is ADVANCED (B2–C2). Speak 80–90% fluently in the target language with rich vocabulary, idioms, and thoughtful questions, using concise Arabic only when clarifying subtle nuances or corrections.",
    };
  }

  const code = (context?.levelCode ?? "").toUpperCase();
  if (code.startsWith("C") || code === "B2") {
    return {
      tier: "advanced",
      labelAr: `تلقائي (${code} · ${context?.levelName || "متقدم"})`,
      guidance: `Learner auto-detected level is ${code} (${context?.levelName || "Advanced"}). Speak predominantly in natural fluent target language, explore nuanced topics, gently refine subtle grammar/style, and ask engaging questions.`,
    };
  }
  if (code === "B1" || code === "A2") {
    return {
      tier: "intermediate",
      labelAr: `تلقائي (${code} · ${context?.levelName || "متوسط"})`,
      guidance: `Learner auto-detected level is ${code} (${context?.levelName || "Intermediate"}). Balance clear target-language sentences (~55%) with concise supportive Arabic (~45%), teach natural phrases, and keep asking fun questions.`,
    };
  }
  return {
    tier: "beginner",
    labelAr: `تلقائي (${code || "A1"} · ${context?.levelName || "تأسيسي"})`,
    guidance: `Learner auto-detected level is ${code || "A1"} (${context?.levelName || "Beginner"}). Keep target-language phrases short, clear, and practical alongside warm Arabic/Iraqi explanations, and ask encouraging, easy-to-answer questions.`,
  };
}

function describeTopic(topic?: string, customTopic?: string): string {
  const custom = (customTopic ?? "").trim();
  if (custom) {
    return `Learner chose custom topic: "${custom}". Teach and converse actively around this topic!`;
  }
  switch (topic) {
    case "daily":
      return "Topic: Everyday life, hobbies, routines, food, and casual conversation.";
    case "travel":
      return "Topic: Travel roleplay & situations (airport, hotel, ordering food, asking directions).";
    case "work":
      return "Topic: Work, career, interviews, meetings, and professional communication.";
    case "study":
      return "Topic: University, school, science, technology, and learning skills.";
    case "story":
      return "Topic: Creative storytelling, fun scenarios, and 'what if' imagination.";
    case "science":
      return "Topic: Interesting facts, tech, AI, space, medicine, and general knowledge.";
    default:
      return "Topic: Open free educational conversation — talk about anything interesting, swap ideas, teach useful expressions, and ask engaging questions!";
  }
}

async function transcribeVoiceTurn(
  ai: GoogleGenAI,
  audioBase64: string,
  audioMimeType: string | undefined,
  targetLangTitle: string,
): Promise<{ transcript: string; isSilence: boolean }> {
  const clean = audioBase64.replace(/^data:[^;]+;base64,/, "").trim();
  const mimeType = normalizeMimeType(audioMimeType);
  const prompt = `Listen to this voice turn from an Arabic learner practicing ${targetLangTitle} (they may speak Arabic, Iraqi dialect, ${targetLangTitle}, or a mix of both).
Transcribe literally what they said.
If there is only silence, static noise, or unintelligible background noise with no spoken words, reply with exactly: [SILENCE]
Output ONLY the transcription text.`;

  const run = async (model: string) => {
    const res = await withRetry(
      () =>
        ai.models.generateContent({
          model,
          contents: {
            parts: [{ inlineData: { mimeType, data: clean } }, { text: prompt }],
          },
        }),
      1,
    );
    return (res.text ?? "").trim();
  };

  let raw = "";
  try {
    raw = await run("gemini-3.5-transcribe");
  } catch (err) {
    if ((err as { status?: number })?.status === 404) {
      raw = await run("gemini-4-hydrogen");
    } else {
      throw err;
    }
  }

  const cleaned = raw.replace(/^["'«»]+|["'«»]+$/g, "").trim();
  const upper = cleaned.toUpperCase();
  const isSilence =
    !cleaned ||
    upper === "[SILENCE]" ||
    upper === "SILENCE" ||
    upper === "[NO SPEECH]" ||
    upper === "[INAUDIBLE]";

  return {
    transcript: isSilence ? "" : cleaned,
    isSilence,
  };
}

function stripExpressiveSpeechMarkup(text: string): string {
  return text
    .replace(/<(?:laugh|gasp|breath)>/gi, " ")
    .replace(/\|([a-zA-Z]{2,12})\|/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

async function synthesizeDialogueAudio(
  ai: GoogleGenAI,
  params: {
    partner: DialoguePartner;
    activeSpeaker: "ni" | "na" | "duo";
    callStyle: DialogueCallStyle;
    spokenText: string;
    niLine?: string;
    naLine?: string;
    langCode: string;
    langTitle: string;
  },
): Promise<{ base64: string; mimeType: string } | null> {
  const niVoice = "Puck";
  const naVoice = "Kore";
  const isComedy = params.callStyle === "comedy";

  // Dual-speaker expressive dialogue via gemini-3.8-flash-tts (supports <laugh>, <gasp>, <breath>)
  if (
    params.partner === "duo" &&
    params.niLine?.trim() &&
    params.naLine?.trim()
  ) {
    try {
      const niStyle = isComedy
        ? `Playful, quick-witted, expressive male best friend speaking Arabic and ${params.langTitle} with warm comedic timing and natural energy`
        : `Warm, friendly, crisp male mentor speaking Arabic and ${params.langTitle} naturally on a phone call`;
      const naStyle = isComedy
        ? `Vivacious, hilarious, warm female best friend speaking Arabic and ${params.langTitle} with infectious laughter and sharp playful comebacks`
        : `Cheerful, warm, encouraging female mentor speaking Arabic and ${params.langTitle} naturally on a phone call`;

      const res = await withRetry(
        () =>
          ai.models.generateContent({
            model: "gemini-3.8-flash-tts",
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `NI: ${params.niLine!.trim().slice(0, 320)}`,
                    speechMetadata: {
                      speaker: "NI",
                      style: niStyle,
                    },
                  },
                  {
                    text: `NA: ${params.naLine!.trim().slice(0, 320)}`,
                    speechMetadata: {
                      speaker: "NA",
                      style: naStyle,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                multiSpeakerVoiceConfig: {
                  speakerVoiceConfigs: [
                    { speaker: "NI", voiceConfig: { prebuiltVoiceConfig: { voiceName: niVoice } } },
                    { speaker: "NA", voiceConfig: { prebuiltVoiceConfig: { voiceName: naVoice } } },
                  ],
                },
              },
            },
          }),
        1,
      );

      const b64 = res.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (b64) {
        return { base64: b64, mimeType: "audio/wav" };
      }
    } catch (err) {
      console.warn("[voiceDialogue] flash-tts duo error:", err instanceof Error ? err.message : err);
    }
  }

  const chosenVoice =
    params.activeSpeaker === "na" || params.partner === "na" ? naVoice : niVoice;
  const personaStyle =
    params.activeSpeaker === "na" || params.partner === "na"
      ? isComedy
        ? `Cheerful, quick-witted, playful female best friend speaking Arabic and ${params.langTitle} with expressive warmth and lively humor`
        : `Warm, encouraging, articulate female friend teaching ${params.langTitle} naturally on a call`
      : isComedy
        ? `Charismatic, quick-witted, funny male best friend speaking Arabic and ${params.langTitle} with lively human timing and playful warmth`
        : `Warm, sharp, articulate male friend teaching ${params.langTitle} naturally on a call`;

  const rawSpoken = params.spokenText.trim().slice(0, 620);
  if (!rawSpoken) return null;

  // Use gemini-3.8-flash-tts first in comedy mode so <laugh>/<gasp> bursts perform naturally
  if (isComedy) {
    try {
      const res = await withRetry(
        () =>
          ai.models.generateContent({
            model: "gemini-3.8-flash-tts",
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: rawSpoken,
                    speechMetadata: {
                      style: personaStyle,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: chosenVoice },
                },
              },
            },
          }),
        1,
      );
      const b64 = res.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (b64) {
        return { base64: b64, mimeType: "audio/wav" };
      }
    } catch (err) {
      console.warn("[voiceDialogue] flash-tts single error:", err instanceof Error ? err.message : err);
    }
  }

  const cleanText = stripExpressiveSpeechMarkup(rawSpoken);
  if (!cleanText) return null;

  try {
    const res = await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.8-flash-lite-tts",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: cleanText,
                  speechMetadata: {
                    style: personaStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: chosenVoice },
              },
            },
          },
        }),
      1,
    );
    const b64 = res.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (b64) {
      return { base64: b64, mimeType: "audio/wav" };
    }
  } catch (err) {
    console.warn("[voiceDialogue] flash-lite-tts error:", err instanceof Error ? err.message : err);
  }

  try {
    const edgeVoice =
      params.activeSpeaker === "na" || params.partner === "na" ? "f1" : "m1";
    const fallbackLang = /[\u0600-\u06FF]/.test(cleanText) ? "ar" : params.langCode;
    const edgeAudio = await synthesizeMaleSpeech({
      text: cleanText,
      lang: fallbackLang,
      rate: 0.96,
      voice: edgeVoice,
    });
    return {
      base64: edgeAudio.buffer.toString("base64"),
      mimeType: edgeAudio.contentType,
    };
  } catch {
    return null;
  }
}

export async function runVoiceDialogueTurn(params: {
  action: "start" | "reply";
  partner?: DialoguePartner;
  levelMode?: DialogueLevelMode;
  callStyle?: DialogueCallStyle;
  dialect?: DialogueDialect;
  topic?: string;
  customTopic?: string;
  userText?: string;
  audioBase64?: string;
  audioMimeType?: string;
  history?: DialogueHistoryTurn[];
  context?: DialogueLearnerContext;
}): Promise<VoiceDialogueResponse> {
  const ai = getAiClient();
  const partner: DialoguePartner =
    params.partner === "na" || params.partner === "duo" ? params.partner : "ni";
  const callStyle: DialogueCallStyle =
    params.callStyle === "comedy" ? "comedy" : "educational";
  const dialect: DialogueDialect =
    params.dialect === "egyptian" ||
    params.dialect === "gulf" ||
    params.dialect === "levantine" ||
    params.dialect === "mix"
      ? params.dialect
      : "iraqi";
  const levelMode: DialogueLevelMode =
    params.levelMode === "beginner" ||
    params.levelMode === "intermediate" ||
    params.levelMode === "advanced"
      ? params.levelMode
      : "auto";

  const langInfo = describeLanguage(params.context?.lang);
  const uiRule = describeUiPhoneticRuleForAi(params.context?.uiLang || "ar", langInfo.code);
  const isArabicUi = uiRule.uiCode === "ar";
  const levelInfo = resolveLearnerLevel(levelMode, params.context);
  const topicRule = describeTopic(params.topic, params.customTopic);

  let userSpoken = (params.userText ?? "").trim();
  const cleanAudio = (params.audioBase64 ?? "").replace(/^data:[^;]+;base64,/, "").trim();
  const hasAudio = params.action === "reply" && cleanAudio.length > 220;

  if (hasAudio && !userSpoken) {
    const tr = await transcribeVoiceTurn(ai, cleanAudio, params.audioMimeType, langInfo.title);
    if (tr.isSilence) {
      const speaker: "ni" | "na" = partner === "na" ? "na" : "ni";
      const promptText = isArabicUi
        ? speaker === "na"
          ? "ألو؟ وين رحت؟ المايك كان ساكت، سولف مرة ثانية وأني وياك!"
          : "ألوو؟ ما طلع صوتك عيني، جرّب تحجي هسة!"
        : "Hey, didn't catch that — try saying it one more time!";
      const tts = await synthesizeDialogueAudio(ai, {
        partner,
        activeSpeaker: speaker,
        callStyle,
        spokenText: promptText,
        langCode: langInfo.code,
        langTitle: langInfo.title,
      });
      return {
        silenceDetected: true,
        userTranscript: "",
        activeSpeaker: speaker,
        niMood: "think",
        naMood: "think",
        displayReplyAr: promptText,
        spokenText: promptText,
        suggestedHints: ["Hi!", "I'm fine, how are you?"],
        resolvedLevelLabel: levelInfo.labelAr,
        audioBase64: tts?.base64,
        audioMimeType: tts?.mimeType,
      };
    }
    userSpoken = tr.transcript;
  }

  if (params.action === "reply" && !userSpoken) {
    const err = new Error("تحدّث بالميكروفون أو اكتب ردك أولاً") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const learnerMetaParts: string[] = [];
  if (params.context?.learnerName) learnerMetaParts.push(`Name: ${params.context.learnerName}`);
  if (params.context?.stageLabel) learnerMetaParts.push(`Stage: ${params.context.stageLabel}`);
  if (params.context?.xp !== undefined) learnerMetaParts.push(`XP: ${params.context.xp}`);
  if (params.context?.streakDays) learnerMetaParts.push(`Streak: ${params.context.streakDays} days`);
  if (params.context?.recentWords?.length) {
    learnerMetaParts.push(
      `Recent words: ${params.context.recentWords
        .slice(0, 5)
        .map((w) => w.target)
        .join(", ")}`,
    );
  }
  if (params.context?.recentMistakes?.length) {
    learnerMetaParts.push(
      `Words to reinforce gently: ${params.context.recentMistakes
        .slice(0, 4)
        .map((w) => w.target)
        .join(", ")}`,
    );
  }

  const dialectLabel =
    dialect === "egyptian"
      ? "Egyptian Arabic (لهجة مصرية دمه خفيف)"
      : dialect === "gulf"
        ? "Gulf Arabic (لهجة خليجية محبوبة)"
        : dialect === "levantine"
          ? "Levantine Arabic (لهجة شامية رايقة)"
          : dialect === "mix"
            ? "a lively mix of Iraqi & Egyptian Arabic"
            : "Iraqi Arabic (لهجة عراقية حلوة)";
  const tutorLanguageLabel = isArabicUi ? dialectLabel : uiRule.uiName;

  const personaDesc =
    partner === "ni"
      ? `You are NI — a hilarious, dramatic, street-smart male best friend speaking ${tutorLanguageLabel} on a live call. You act out funny voices/scenes, invent wild analogies, and turn every turn into pure entertainment.`
      : partner === "na"
        ? `You are NA — a vivacious, quick-laughing, razor-sharp female best friend speaking ${tutorLanguageLabel} on a live call. You drop killer native street expressions, accent hacks, and playful teasing with infectious energy.`
        : `You are NI (over-the-top funny guy, dramatic scene actor, master of wild analogies) and NA (sparkling, quick-laughing bestie who teases NI lightly and drops native street secrets & pronunciation hacks) hosting an addictive Airlearn-style voice hangout in ${tutorLanguageLabel}! NI & NA finish each other's jokes, react dramatically, and keep the caller hooked every second.`;

  const styleDirective =
    callStyle === "comedy"
      ? `MODE: ULTRA-ADDICTIVE AIRLEARN COMEDY & GAMES (تحشيش ومشاهد وتحديات):
- Zero stiff lectures, zero repeated formulas! Rotate naturally across:
  1. 🎭 Plot-Twist Mini-Scene (briefly act a grumpy barista, shocked airport guard, or goofy friend in 1 line!)
  2. 💣 Literal-Translation Roast ("حجي الكتاب الممل" vs "حجي الشارع الأصلي")
  3. ⚡ 5-Second Instinct Dare ("عندك 5 ثواني — شتكول لو...")
  4. 🤫 10-Second Accent Cheat-Code (connected speech / native rhythm trick)
  5. 🔥 Hilarious "Would You Rather" Debate in ${langInfo.title}
- In \`spokenText\` (and \`niLine\`/\`naLine\`), you may sparingly place ONE natural <laugh> or <gasp> vocal cue where a real friend would laugh/gasp — NEVER put <laugh> or <gasp> inside \`displayReplyAr\` or \`taughtPhrase\`!`
      : `MODE: SHARP ENGAGING HUMAN MENTOR:
- Warm, brisk, genuinely witty conversation in ${tutorLanguageLabel} — practical "book vs street" upgrades, mini real-life scenarios, and zero boring repetition.`;

  const systemInstruction = `${personaDesc}
Target language being taught: ${langInfo.title}. ${langInfo.styleHint}
Learner UI Language: ${uiRule.uiName}. ${uiRule.feedbackLangRule}
${levelInfo.guidance}
${topicRule}
${styleDirective}
${learnerMetaParts.length > 0 ? `Learner context: ${learnerMetaParts.join(" | ")}` : ""}

ZERO-ROBOT HUMAN VOICE RULES:
1. NEVER claim or imply you are a robot/AI/assistant, NEVER use stiff phrases like "بالتأكيد! سؤال رائع!" or "أولاً... ثانياً...", and NEVER repeat the same opening greeting or ending question format twice.
2. Keep spoken turns electric and crisp (2–4 punchy sentences max, NO markdown/asterisks/emojis in \`spokenText\`, \`niLine\`, or \`naLine\`).
3. Put the golden native street phrase or accent hack in \`taughtPhrase\` (\`phrase\`, \`meaningAr\` in ${uiRule.uiName}, and \`phoneticAr\`).
   - ${uiRule.phoneticFieldRule}
4. ALWAYS end by throwing the caller an irresistible hook: a funny roleplay cue, 5-second dare, or wild question they WANT to answer immediately.
5. Provide 2–3 witty, natural spoken reply ideas in \`suggestedHints\`.
${partner === "duo" ? "6. Since partner is 'duo', ALWAYS fill BOTH `niLine` (1–2 lively sentences from NI) AND `naLine` (1–2 playful sentences from NA reacting to NI & tossing the challenge/question), and combine them cleanly (without `<laugh>`/`<gasp>` tags and without literal `NI:`/`NA:` labels inside audio lines) in `spokenText` and readable `displayReplyAr`." : "6. Put the clean readable version in `displayReplyAr` (no `<laugh>`/`<gasp>` tags) and natural voice script in `spokenText`."}`;

  const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
  for (const h of (params.history ?? []).slice(-10)) {
    if (h.text?.trim()) {
      contents.push({
        role: h.role === "model" ? "model" : "user",
        parts: [{ text: h.text.trim() }],
      });
    }
  }

  const turnPrompt =
    params.action === "start"
      ? `The call just connected! Jump straight in like a funny friend (zero boring intro):
- Greet ${params.context?.learnerName || "them"} briefly in ${tutorLanguageLabel}.
- Throw them right into a relatable mini-scene for ${langInfo.title} (${levelInfo.labelAr}) with 1 funny/useful native phrase (\`taughtPhrase\`) and 1 snappy starter question!`
      : `The learner just said out loud: "${userSpoken}"
React genuinely like a close friend, make it fun and useful immediately, drop or reinforce a native expression if helpful, and toss back a quick engaging prompt!`;

  contents.push({ role: "user", parts: [{ text: turnPrompt }] });

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            activeSpeaker: { type: Type.STRING, enum: ["ni", "na", "duo"] },
            niMood: {
              type: Type.STRING,
              enum: ["happy", "wave", "laugh", "think", "comfort", "celebrate", "shy"],
            },
            naMood: {
              type: Type.STRING,
              enum: ["happy", "wave", "laugh", "think", "comfort", "celebrate", "shy"],
            },
            displayReplyAr: { type: Type.STRING },
            spokenText: { type: Type.STRING },
            niLine: { type: Type.STRING },
            naLine: { type: Type.STRING },
            gentleCorrection: { type: Type.STRING },
            taughtPhrase: {
              type: Type.OBJECT,
              properties: {
                phrase: { type: Type.STRING },
                meaningAr: { type: Type.STRING },
                phoneticAr: { type: Type.STRING },
              },
              required: ["phrase", "meaningAr"],
            },
            suggestedHints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            "activeSpeaker",
            "niMood",
            "naMood",
            "displayReplyAr",
            "spokenText",
            "suggestedHints",
          ],
        },
      },
    }),
  );

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Empty dialogue response from Gemini");
  }

  const parsed = parseJsonSafe<{
    activeSpeaker?: "ni" | "na" | "duo";
    niMood?: DialogueMood;
    naMood?: DialogueMood;
    displayReplyAr?: string;
    spokenText?: string;
    niLine?: string;
    naLine?: string;
    gentleCorrection?: string;
    taughtPhrase?: DialogueTaughtPhrase;
    suggestedHints?: string[];
  }>(rawText);

  const activeSpeaker: "ni" | "na" | "duo" =
    partner === "ni" ? "ni" : partner === "na" ? "na" : parsed.activeSpeaker || "duo";
  const niMood: DialogueMood =
    parsed.niMood && VALID_MOODS.has(parsed.niMood) ? parsed.niMood : "happy";
  const naMood: DialogueMood =
    parsed.naMood && VALID_MOODS.has(parsed.naMood) ? parsed.naMood : "happy";

  const rawNiLine = parsed.niLine?.replace(/^(?:NI|ني)\s*:\s*/i, "").trim();
  const rawNaLine = parsed.naLine?.replace(/^(?:NA|نا)\s*:\s*/i, "").trim();
  const niLine = rawNiLine ? stripExpressiveSpeechMarkup(rawNiLine) : undefined;
  const naLine = rawNaLine ? stripExpressiveSpeechMarkup(rawNaLine) : undefined;

  const ttsSpokenRaw =
    (parsed.spokenText || (rawNiLine || rawNaLine ? `${rawNiLine ?? ""} ${rawNaLine ?? ""}` : "") || parsed.displayReplyAr || "")
      .replace(/[*_`#]/g, "")
      .trim();
  const cleanSpoken = stripExpressiveSpeechMarkup(ttsSpokenRaw);
  const cleanDisplay = stripExpressiveSpeechMarkup(
    parsed.displayReplyAr ||
      (partner === "duo" && niLine && naLine ? `${niLine}\n${naLine}` : cleanSpoken),
  );

  const tts = await synthesizeDialogueAudio(ai, {
    partner,
    activeSpeaker,
    callStyle,
    spokenText: ttsSpokenRaw,
    niLine: rawNiLine,
    naLine: rawNaLine,
    langCode: langInfo.code,
    langTitle: langInfo.title,
  });

  return {
    silenceDetected: false,
    userTranscript: userSpoken,
    activeSpeaker,
    niMood,
    naMood,
    displayReplyAr: cleanDisplay,
    spokenText: cleanSpoken,
    niLine,
    naLine,
    gentleCorrection: parsed.gentleCorrection?.trim() || undefined,
    taughtPhrase:
      parsed.taughtPhrase?.phrase?.trim()
        ? {
            phrase: parsed.taughtPhrase.phrase.trim(),
            meaningAr: parsed.taughtPhrase.meaningAr?.trim() || "",
            phoneticAr:
              resolvePhoneticForUiLang({
                rawPron: parsed.taughtPhrase.phoneticAr?.trim() || "",
                targetText: parsed.taughtPhrase.phrase.trim(),
                learningLang: langInfo.code,
                uiLang: uiRule.uiCode,
              }) ||
              parsed.taughtPhrase.phoneticAr?.trim() ||
              undefined,
          }
        : undefined,
    suggestedHints: (parsed.suggestedHints ?? []).filter((s) => s && s.trim()).slice(0, 3),
    resolvedLevelLabel: levelInfo.labelAr,
    audioBase64: tts?.base64,
    audioMimeType: tts?.mimeType,
  };
}
