import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  describeUiPhoneticRuleForAi,
  getUiBaseCode,
  resolvePhoneticForUiLang,
} from "./phoneticByUiEngine.ts";
import { isLatinPhoneticLang } from "../src/lib/latinPhoneticRules.ts";
import { evaluateReadingLocally } from "../src/lib/localReadingEvaluator.ts";

export type PhoneticErrorType =
  | "none"
  | "consonant"
  | "vowel"
  | "silent_letter"
  | "ending_dropped"
  | "skipped"
  | "substituted";

export interface WordEvaluation {
  index: number;
  targetWord: string;
  cleanWord: string;
  status: "ok" | "wrong";
  errorType: PhoneticErrorType;
  ipa: string;
  spokenAs: string;
  phoneticArabic: string;
  correctionTip: string;
}

export interface ReadingEvaluationResponse {
  overallOk: boolean;
  accuracyPct: number;
  heardText: string;
  words: WordEvaluation[];
  tutorFeedback: string;
  speakSummary: string;
}

export interface CoachChatHistoryItem {
  role: "user" | "model";
  text: string;
}

export interface CoachChatResponse {
  userTranscript: string;
  reply: string;
  speakText: string;
}

const TTS_CACHE_LIMIT = 120;
const coachTtsCache = new Map<string, Buffer>();

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = "";

function setCoachTtsCache(key: string, buf: Buffer) {
  if (coachTtsCache.size >= TTS_CACHE_LIMIT) {
    const oldest = coachTtsCache.keys().next().value;
    if (oldest !== undefined) coachTtsCache.delete(oldest);
  }
  coachTtsCache.set(key, buf);
}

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

function normalizeMimeType(mime?: string): string {
  if (!mime) return "audio/wav";
  const clean = mime.split(";")[0].trim().toLowerCase();
  if (clean === "audio/x-wav" || clean === "audio/wave") return "audio/wav";
  if (
    clean === "audio/m4a" ||
    clean === "audio/x-m4a" ||
    clean === "audio/mp4a-latm" ||
    clean === "audio/aac-adts"
  ) {
    return "audio/mp4";
  }
  if (clean === "audio/x-aac") return "audio/aac";
  if (clean === "audio/mp3" || clean === "audio/x-mp3") return "audio/mpeg";
  if (clean === "audio/x-webm" || clean === "video/webm") return "audio/webm";
  if (clean === "audio/3gp" || clean === "video/3gpp" || clean === "audio/3gpp2") {
    return "audio/3gpp";
  }
  if (clean === "audio/amr-wb") return "audio/amr";
  if (clean === "audio/opus") return "audio/ogg";
  if (
    clean === "audio/wav" ||
    clean === "audio/webm" ||
    clean === "audio/mp4" ||
    clean === "audio/mpeg" ||
    clean === "audio/ogg" ||
    clean === "audio/aac" ||
    clean === "audio/flac" ||
    clean === "audio/3gpp" ||
    clean === "audio/amr"
  ) {
    return clean;
  }
  return "audio/wav";
}

function normalizeCoachLang(raw?: string): string {
  const norm = (raw ?? "en").trim().toLowerCase().replace(/_/g, "-");
  if (norm === "en-gb" || norm === "en-uk") return "en-gb";
  return norm.split("-")[0] || "en";
}

export function tokenizeTargetWords(
  line: string,
  lang = "en",
): Array<{ targetWord: string; cleanWord: string }> {
  const norm = normalizeCoachLang(lang);
  if ((norm === "ja" || norm === "zh" || norm === "yue" || norm === "th" || norm === "my" || norm === "km") && typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const Seg = Intl.Segmenter as unknown as new (
      locale: string,
      opts: { granularity: string },
    ) => { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> };
    const locale = norm === "zh" ? "zh-CN" : norm === "yue" ? "zh-HK" : norm;
    const segs = [...new Seg(locale, { granularity: "word" }).segment(line)]
      .filter((s) => s.isWordLike)
      .map((s) => s.segment.trim())
      .filter(Boolean);
    if (segs.length > 0) {
      return segs.map((token) => ({
        targetWord: token,
        cleanWord: token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "") || token,
      }));
    }
  }
  return line
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => ({
      targetWord: token,
      cleanWord: token.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "") || token,
    }));
}

function isNonRetryableGeminiError(error: unknown): boolean {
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

async function withGeminiRetry<T>(task: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await task();
    } catch (err) {
      lastErr = err;
      if (attempt >= maxRetries || isNonRetryableGeminiError(err)) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 200);
      const delayMs = 420 * Math.pow(2, attempt) + jitter;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastErr;
}

function parseGeminiJson<T>(rawText: string): T {
  let cleaned = rawText.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const startObj = cleaned.indexOf("{");
    const endObj = cleaned.lastIndexOf("}");
    if (startObj >= 0 && endObj > startObj) {
      return JSON.parse(cleaned.slice(startObj, endObj + 1)) as T;
    }
    throw new Error("Invalid JSON returned by Gemini");
  }
}

function normalizeComparableWord(word: string, langNorm = "en"): string {
  let w = word;
  if (langNorm === "tr" || langNorm === "az") {
    w = w.replace(/İ/g, "i").replace(/I/g, "ı");
  }
  w = w
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    // Strip Arabic diacritics & normalize alef/ta-marbuta for clean spoken alignment
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "");
  return w;
}

function splitContractionsForMatch(words: string[], langNorm = "en"): string[] {
  const out: string[] = [];
  for (const raw of words) {
    const w = normalizeComparableWord(raw, langNorm);
    if (!w) continue;
    if (w === "i'm") {
      out.push("i", "am");
    } else if (w === "you're") {
      out.push("you", "are");
    } else if (w === "we're") {
      out.push("we", "are");
    } else if (w === "they're") {
      out.push("they", "are");
    } else if (w === "it's") {
      out.push("it", "is");
    } else if (w === "he's") {
      out.push("he", "is");
    } else if (w === "she's") {
      out.push("she", "is");
    } else if (w === "that's") {
      out.push("that", "is");
    } else if (w === "don't") {
      out.push("do", "not");
    } else if (w === "doesn't") {
      out.push("does", "not");
    } else if (w === "didn't") {
      out.push("did", "not");
    } else if (w === "can't") {
      out.push("can", "not");
    } else if (w === "won't") {
      out.push("will", "not");
    } else if (w === "isn't") {
      out.push("is", "not");
    } else if (w === "aren't") {
      out.push("are", "not");
    } else {
      out.push(w);
    }
  }
  return out;
}

function computeOrderedMatchIndices(
  targetTokens: Array<{ targetWord: string; cleanWord: string }>,
  heardText: string,
  langNorm: string,
): Set<number> {
  const matched = new Set<number>();
  const cleanHeard = heardText.trim();
  if (!cleanHeard || cleanHeard.startsWith("[")) return matched;

  if (
    langNorm === "ja" ||
    langNorm === "zh" ||
    langNorm === "yue" ||
    langNorm === "th" ||
    langNorm === "my" ||
    langNorm === "km"
  ) {
    const compactHeard = cleanHeard.replace(/[\s\p{P}]+/gu, "");
    let cursor = 0;
    for (let i = 0; i < targetTokens.length; i++) {
      const tok = targetTokens[i].cleanWord.replace(/[\s\p{P}]+/gu, "");
      if (!tok) continue;
      const foundIdx = compactHeard.indexOf(tok, cursor);
      if (foundIdx >= 0) {
        matched.add(i);
        cursor = foundIdx + tok.length;
      }
    }
    return matched;
  }

  const heardWords = splitContractionsForMatch(
    cleanHeard.split(/\s+/).filter(Boolean),
    langNorm,
  );
  if (heardWords.length === 0) return matched;

  // LCS DP between target words and heard words (handles contractions cleanly)
  const targetNorms = targetTokens.map((t) =>
    splitContractionsForMatch([t.cleanWord], langNorm),
  );
  const flatTarget: Array<{ tokenIdx: number; word: string }> = [];
  targetNorms.forEach((parts, tokenIdx) => {
    for (const w of parts) flatTarget.push({ tokenIdx, word: w });
  });

  const m = flatTarget.length;
  const n = heardWords.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (flatTarget[i].word === heardWords[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (flatTarget[i].word === heardWords[j]) {
      matched.add(flatTarget[i].tokenIdx);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return matched;
}

async function transcribeAudioBlindly(
  ai: GoogleGenAI,
  audioPart: { inlineData: { mimeType: string; data: string } },
  targetLangTitle: string,
): Promise<{ transcript: string; isSilence: boolean }> {
  const prompt = `Listen to this short audio clip of a language learner practicing ${targetLangTitle}.
Transcribe VERBATIM ONLY the exact words actually spoken in the audio.
Rules:
- Do NOT invent, auto-complete, or guess words that were not spoken.
- Keep mispronounced, incomplete, or Arabic words as heard.
- If the audio contains ONLY silence, mic clicks, breathing, or background noise with no clear spoken words, reply with exactly: [SILENCE]
- Output ONLY the literal transcription text (no quotes, no explanations).`;

  const runTranscribe = async (modelName: string) => {
    const res = await withGeminiRetry(
      () =>
        ai.models.generateContent({
          model: modelName,
          contents: { parts: [audioPart, { text: prompt }] },
        }),
      1,
    );
    return (res.text ?? "").trim();
  };

  let raw = "";
  try {
    raw = await runTranscribe("gemini-3.5-transcribe");
  } catch (err) {
    const status = (err as { status?: number })?.status;
    if (status === 404) {
      raw = await runTranscribe("gemini-4-hydrogen");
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

export function mapGeminiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string; code?: string } | undefined;
  const rawMessage = String(errObj?.message ?? error ?? "");
  const lower = rawMessage.toLowerCase();

  console.error("[AI Coach Gemini Error]", errObj?.status ?? "unknown", rawMessage);

  const isMissingKey =
    errObj?.code === "MISSING_GEMINI_API_KEY" ||
    lower.includes("gemini_api_key") ||
    lower.includes("غير مضبوط") ||
    lower.includes("غير مهيأ");

  if (isMissingKey) {
    return {
      status: 503,
      message: "مفتاح Gemini API غير مضبوط. أضف GEMINI_API_KEY في Secrets باللوحة.",
    };
  }
  if (
    errObj?.status === 401 ||
    errObj?.status === 403 ||
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission denied") ||
    lower.includes("unauthenticated")
  ) {
    return {
      status: 403,
      message: "تعذر المصادقة مع Gemini API. تحقق من صلاحية المفتاح في Settings > Secrets.",
    };
  }
  if (
    errObj?.status === 503 ||
    errObj?.status === 429 ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("unavailable") ||
    lower.includes("quota") ||
    lower.includes("rate limit")
  ) {
    return {
      status: 503,
      message: "الخدمة تشهد ضغطاً مؤقتاً لثوانٍ معدودة. اضغط «إعادة المحاولة» الآن.",
    };
  }
  if (errObj?.status === 400) {
    return {
      status: 400,
      message: "تعذر قراءة البيانات المرسلة. جرّب مرة أخرى بصورة أو تسجيل أوضح.",
    };
  }
  return {
    status: 502,
    message: "تعذر إكمال التحليل مؤقتاً. اضغط «إعادة المحاولة» بعد لحظة.",
  };
}

export async function evaluateStoryLineReading(params: {
  targetLine: string;
  arabicLine?: string;
  storyTitle?: string;
  liveTranscript?: string;
  audioBase64?: string;
  audioMimeType?: string;
  lang?: string;
  uiLang?: string;
}): Promise<ReadingEvaluationResponse> {
  const langNorm = normalizeCoachLang(params.lang);
  const uiRule = describeUiPhoneticRuleForAi(params.uiLang || "ar", langNorm);
  const uiBase = uiRule.uiCode;
  const targetLine = params.targetLine.trim();
  if (!targetLine) {
    const err = new Error("النص المطلوب قراءته فارغ") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const tokens = tokenizeTargetWords(targetLine, langNorm);
  if (tokens.length === 0) {
    const err = new Error("لا توجد كلمات في هذا السطر") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const cleanBase64 = (params.audioBase64 ?? "")
    .replace(/^data:[^;]+;base64,/, "")
    .trim();
  const hasAudio = cleanBase64.length > 200;
  const liveTranscript = (params.liveTranscript ?? "").trim();

  if (!hasAudio && !liveTranscript) {
    const err = new Error("لم يتم التقاط صوت أو كلام. تأكد من فتح الميكروفون وتكلّم بوضوح.") as Error & {
      status?: number;
    };
    err.status = 400;
    throw err;
  }

  // Zero-quota fast path: when speech transcript is captured, evaluate with high-precision
  // deterministic phonetic alignment — zero Gemini API quota consumed!
  if (liveTranscript) {
    return evaluateReadingLocally({
      targetLine,
      transcript: liveTranscript,
      lang: langNorm,
    });
  }

  const normalizedMime = normalizeMimeType(params.audioMimeType);
  if (hasAudio && normalizedMime === "audio/wav") {
    const rawBuf = Buffer.from(cleanBase64, "base64");
    if (rawBuf.length > 48 && rawBuf.toString("ascii", 0, 4) === "RIFF") {
      let peakAbs = 0;
      for (let i = 44; i + 1 < rawBuf.length; i += 2) {
        const sample = Math.abs(rawBuf.readInt16LE(i));
        if (sample > peakAbs) peakAbs = sample;
      }
      if (peakAbs < 2 && !liveTranscript) {
        return {
          overallOk: false,
          accuracyPct: 0,
          heardText: "لم يُسمع صوت في التسجيل (صمت تام)",
          words: tokens.map((tok, i) => ({
            index: i,
            targetWord: tok.targetWord,
            cleanWord: tok.cleanWord,
            status: "wrong",
            errorType: "skipped",
            ipa: "",
            spokenAs: "لم تُقرأ",
            phoneticArabic: "",
            correctionTip: "اقترب من الميكروفون وتأكد أنه غير مكتوم ثم اقرأ بصوت مسموع.",
          })),
          tutorFeedback: "التسجيل صامت تماماً. تأكد من الميكروفون وتكلّم بصوت واضح ثم أعد القراءة.",
          speakSummary: "التسجيل صامت، يرجى القراءة بصوت أوضح.",
        };
      }
    }
  }

  const ai = getAiClient();

  const COACH_LANG_INFO: Record<string, { title: string; accent: string }> = {
    "en-gb": {
      title: "British English (RP)",
      accent: "Accent target: British English (Received Pronunciation / RP) — expect UK IPA, non-rhotic /r/ at syllable endings, broad /ɑː/, rounded /ɒ/, and pure Latin-script phonetic cues.",
    },
    fa: {
      title: "Persian (Farsi)",
      accent: "Accent target: Standard Persian (Iranian Farsi) — check clear Persian vowels (e/o/a), /p/, /tʃ/ (چ), /ʒ/ (ژ), /g/ (گ), and ezafe connections.",
    },
    ja: {
      title: "Japanese",
      accent: "Accent target: Standard Japanese (Tokyo pitch/mora) — check clean Japanese morae, double consonants (っ), long vowels, and accurate kana/kanji word reading.",
    },
    zh: {
      title: "Mandarin Chinese",
      accent: "Accent target: Standard Mandarin Chinese (Putonghua) — check accurate Pinyin tones (1st/2nd/3rd/4th), retroflex initials (zh/ch/sh/r), and clean character reading.",
    },
    ko: {
      title: "Korean",
      accent: "Accent target: Standard Seoul Korean — check clear Hangul syllable blocks, batchim final consonants, aspirated vs tense consonants (ㅋ/ㄲ), and natural rhythm.",
    },
    fr: {
      title: "French",
      accent: "Accent target: Standard Parisian French — check nasal vowels (on/an/in/un), silent final consonants, uvular /R/, rounded /u/ vs /y/, and natural liaisons.",
    },
    es: {
      title: "Spanish",
      accent: "Accent target: Standard Spanish — check crisp 5 vowels (a/e/i/o/u), rolled /r/ vs tapped /ɾ/, ñ (/ɲ/), silent h, j (/x/), and clear syllable stress.",
    },
    ru: {
      title: "Russian",
      accent: "Accent target: Standard Russian — check vowel reduction (unstressed о -> а), palatalized (soft) vs hard consonants, Cyrillic reading, and voiced/voiceless endings.",
    },
    de: {
      title: "German",
      accent: "Accent target: Standard German (Hochdeutsch) — check umlauts (ä/ö/ü), ch (/ç/ vs /x/), initial sp/st (/ʃp/, /ʃt/), z (/ts/), and clear consonant endings.",
    },
    tr: {
      title: "Turkish",
      accent: "Accent target: Standard Istanbul Turkish — check dotless ı vs dotted i, ö/ü, ş (/ʃ/), ç (/tʃ/), c (/dʒ/), soft ğ lengthening, and vowel harmony.",
    },
    it: {
      title: "Italian",
      accent: "Accent target: Standard Italian — check pure vowels, geminate (double) consonants, c/g before e/i vs a/o/u, gn (/ɲ/), gl (/ʎ/), and clear rhythmic stress.",
    },
    pt: {
      title: "Portuguese",
      accent: "Accent target: Standard Brazilian Portuguese — check nasal vowels (ão/ã/õ), palatalized d/t before i/e, nh (/ɲ/), lh (/ʎ/), and final unstressed vowels.",
    },
    hi: {
      title: "Hindi",
      accent: "Accent target: Standard Hindi — check aspirated vs unaspirated stops, retroflex consonants, nasalized vowels, and Devanagari schwa syncope.",
    },
    ur: {
      title: "Urdu",
      accent: "Accent target: Standard Urdu — check retroflex stops, aspirated consonants (پھ/تھ/کھ), nasal noon ghunna (ں), and clean Nastaliq word pronunciation.",
    },
    id: {
      title: "Indonesian",
      accent: "Accent target: Standard Indonesian — check clear syllable-timed vowels, c (/tʃ/), ng (/ŋ/), ny (/ɲ/), and crisp final consonants.",
    },
    bn: {
      title: "Bengali",
      accent: "Accent target: Standard Bengali — check rounded o/ô vowels, aspirated consonants, retroflex sounds, and Bengali consonant conjuncts.",
    },
    vi: {
      title: "Vietnamese",
      accent: "Accent target: Standard Vietnamese — check the 6 lexical tones, vowel length/quality (ă/â/ê/ô/ơ/ư), and clean final stops (p/t/c/ch).",
    },
    sw: {
      title: "Swahili",
      accent: "Accent target: Standard Swahili — check pure 5 vowels, penultimate stress, ng'/ny/dh/th digraphs, and Bantu noun-class prefixes.",
    },
    tl: {
      title: "Tagalog (Filipino)",
      accent: "Accent target: Standard Filipino/Tagalog — check pure 5 vowels, ng (/ŋ/), glottal stops at word endings, and clear syllable stress.",
    },
    nl: {
      title: "Dutch",
      accent: "Accent target: Standard Dutch — check guttural g/ch, diphthongs (ij/ei/ui/ou/au), eu/uu rounded vowels, and final devoicing.",
    },
    sv: {
      title: "Swedish",
      accent: "Accent target: Standard Swedish — check pitch accent rhythm, long vs short vowels, å/ä/ö, and sj/tj/sk fricative sounds.",
    },
    pl: {
      title: "Polish",
      accent: "Accent target: Standard Polish — check nasal ą/ę, sz/cz/rz/ż/ź/ć/ś distinctions, ł (/w/), and penultimate word stress.",
    },
    el: {
      title: "Greek",
      accent: "Accent target: Modern Greek — check stress placement, δ/θ/γ/χ fricatives, vowel digraphs (αι/ει/οι/ου), and consonant pairs (μπ/ντ/γκ).",
    },
    uk: {
      title: "Ukrainian",
      accent: "Accent target: Standard Ukrainian — check unreduced unstressed o, г (/ɦ/) vs ґ (/ɡ/), и vs і, and soft palatalized consonants.",
    },
    ro: {
      title: "Romanian",
      accent: "Accent target: Standard Romanian — check ă/â/î central vowels, ș (/ʃ/), ț (/ts/), ce/ci/ge/gi palatalization, and crisp rolled r.",
    },
    th: {
      title: "Thai",
      accent: "Accent target: Standard Central Thai — check the 5 Thai tones, long vs short vowel distinction, aspirated vs unaspirated stops, and unreleased final stops.",
    },
    ms: {
      title: "Malay",
      accent: "Accent target: Standard Malay (Bahasa Melayu) — check pure vowels, clear schwa vs open a, ng/ny digraphs, and crisp final consonants.",
    },
    no: {
      title: "Norwegian",
      accent: "Accent target: Standard Urban East Norwegian (Bokmål) — check å/ø/æ vowels, retroflex flaps, skj/kj sounds, and melodic pitch accent.",
    },
    da: {
      title: "Danish",
      accent: "Accent target: Standard Danish — check å/ø/æ vowels, soft d (/ð/), stød glottalization, and natural connected rhythm.",
    },
    fi: {
      title: "Finnish",
      accent: "Accent target: Standard Finnish — check first-syllable primary stress, single vs double vowel/consonant length, and ä/ö/y front rounded vowels.",
    },
    cs: {
      title: "Czech",
      accent: "Accent target: Standard Czech — check first-syllable stress, long vs short vowels, ř (/r̝/), č/š/ž, and palatalized ě/ď/ť/ň.",
    },
    hu: {
      title: "Hungarian",
      accent: "Accent target: Standard Hungarian — check first-syllable stress, short vs long vowels (á/é/í/ó/ő/ú/ű), sz vs s, and gy/ny/ty palatal stops.",
    },
    az: {
      title: "Azerbaijani",
      accent: "Accent target: Standard Azerbaijani — check ə (/æ/), ö/ü/ı vowels, x (/x/), ğ, ş/ç/c, and vowel harmony.",
    },
    uz: {
      title: "Uzbek",
      accent: "Accent target: Standard Uzbek — check oʻ/gʻ sounds, q vs k, x vs h, and clear syllable-timed stress.",
    },
    kk: {
      title: "Kazakh",
      accent: "Accent target: Standard Kazakh — check ə/ө/ү/ұ vowels, қ (/q/), ғ (/ʁ/), ң (/ŋ/), and Cyrillic reading.",
    },
    ps: {
      title: "Pashto",
      accent: "Accent target: Standard Pashto — check retroflex ټ/ډ/ړ/ڼ, ښ/ږ fricatives, ځ/څ affricates, and clean vowel rhythm.",
    },
    am: {
      title: "Amharic",
      accent: "Accent target: Standard Amharic — check ejective consonants (ቀ/ጠ/ጨ/ጰ/ጸ), geminated consonants, and accurate Ge'ez fidäl reading.",
    },
    ta: {
      title: "Tamil",
      accent: "Accent target: Standard Tamil — check retroflex ண/ட/ள/ழ sounds, dental vs alveolar distinction, and long vs short vowels.",
    },
    mr: {
      title: "Marathi",
      accent: "Accent target: Standard Marathi — check retroflex ळ/ण/ट/ड, aspirated consonants, and clean Devanagari reading.",
    },
    te: {
      title: "Telugu",
      accent: "Accent target: Standard Telugu — check short vs long vowels, retroflex consonants, and crisp Telugu script reading.",
    },
    ne: {
      title: "Nepali",
      accent: "Accent target: Standard Nepali — check aspirated vs unaspirated stops, dental vs retroflex consonants, and Devanagari reading.",
    },
    zu: {
      title: "Zulu",
      accent: "Accent target: Standard isiZulu — check click consonants (c/q/x), hl/dl fricatives, and penultimate syllable stress.",
    },
    so: {
      title: "Somali",
      accent: "Accent target: Standard Somali — check pharyngeal c/x sounds, retroflex dh, long vs short vowels, and uvular q.",
    },
    af: {
      title: "Afrikaans",
      accent: "Accent target: Standard Afrikaans — check guttural g/ch, v vs w, oe/ui diphthongs, and natural sentence rhythm.",
    },
    sr: {
      title: "Serbian",
      accent: "Accent target: Standard Serbian — check ć/č and đ/dž distinctions, lj/nj palatals, and clean Serbian Cyrillic reading.",
    },
    bg: {
      title: "Bulgarian",
      accent: "Accent target: Standard Bulgarian — check ъ vowel reduction, щ (/ʃt/), ž/š/č sibilants, and clear Cyrillic reading.",
    },
    sq: {
      title: "Albanian",
      accent: "Accent target: Standard Albanian — check ë vowel, q/gj palatal stops, th/dh/ll/rr distinctions, and clear stress.",
    },
    sk: {
      title: "Slovak",
      accent: "Accent target: Standard Slovak — check first-syllable stress, long vowels (á/é/í/ó/ú/ô), č/š/ž, and ľ/ň/ď/ť palatals.",
    },
    ka: {
      title: "Georgian",
      accent: "Accent target: Standard Georgian — check ejective consonants (კ/პ/ტ/ჭ/წ/ყ), consonant clusters, and clean Mkhedruli reading.",
    },
    ar: {
      title: "Arabic",
      accent: "Accent target: Modern Standard Arabic — check emphatic letters (ص/ض/ط/ظ), gutturals (ح/خ/ع/غ/ق), and short vs long vowels.",
    },
    pcm: {
      title: "Nigerian Pidgin",
      accent: "Accent target: Nigerian Pidgin (Naijá) — check natural stress timing, crisp open vowels, and idiomatic rhythm (dey/fit/sabi/abeg).",
    },
    yue: {
      title: "Cantonese",
      accent: "Accent target: Hong Kong Cantonese — check the 6 lexical tones, unreleased final stops (-p/-t/-k), and clear Jyutping articulation.",
    },
    gu: {
      title: "Gujarati",
      accent: "Accent target: Standard Gujarati — check aspirated stops, retroflex sounds, murmured vowels, and clean Gujarati script reading.",
    },
    kn: {
      title: "Kannada",
      accent: "Accent target: Standard Kannada — check retroflex vs dental stops, aspirated consonants, geminates, and Kannada script reading.",
    },
    my: {
      title: "Burmese",
      accent: "Accent target: Standard Burmese — check tone register (low/high/creaky/checked), aspirated consonants, and Myanmar script reading.",
    },
    ml: {
      title: "Malayalam",
      accent: "Accent target: Standard Malayalam — check retroflex ള/ഴ sounds, geminated consonants, nasal endings, and Malayalam reading.",
    },
    km: {
      title: "Khmer",
      accent: "Accent target: Standard Khmer — check register vowel contrasts, initial clusters, final unreleased stops, and Khmer script reading.",
    },
    si: {
      title: "Sinhala",
      accent: "Accent target: Standard Sinhala — check prenasalized stops, dental vs retroflex consonants, vowel length, and Sinhala script reading.",
    },
    hr: {
      title: "Croatian",
      accent: "Accent target: Standard Croatian — check č/ć and dž/đ distinctions, rolled r, š/ž/lj/nj, and natural syllable rhythm.",
    },
  };
  const coachMeta = COACH_LANG_INFO[langNorm];
  const targetLangTitle = coachMeta?.title ?? "English";
  const accentRule = coachMeta?.accent ?? "Accent target: Standard American English.";

  const audioPart = hasAudio
    ? {
        inlineData: {
          mimeType: normalizedMime,
          data: cleanBase64,
        },
      }
    : null;

  // Stage 1: Blind verbatim transcription (no target bias) using gemini-3.5-transcribe
  let blindTranscript = "";
  let blindSilence = false;
  if (audioPart) {
    const stage1 = await transcribeAudioBlindly(ai, audioPart, targetLangTitle);
    blindTranscript = stage1.transcript;
    blindSilence = stage1.isSilence;
  }

  const indexedTokens = tokens.map((t, i) => `${i}:${t.cleanWord}`).join(" ");
  const systemInstruction = `You are a strict, accurate ${targetLangTitle} phonetics examiner for ${uiRule.uiName} speakers.
${accentRule}

MANDATORY RULES:
1. Never hallucinate words! An independent blind acoustic transcriber produced: ${hasAudio ? (blindTranscript ? `"${blindTranscript}"` : "[SILENCE / NO CLEAR WORDS]") : `"${liveTranscript}"`}.
2. Listen to the audio directly too (if attached) and verify \`speechDetected\`:
   - Set \`speechDetected = false\` if there is ONLY silence, breathing, static noise, or unintelligible noise with no real spoken words.
   - Set \`speechDetected = true\` ONLY if a human voice actually speaks words.
3. Put the exact words actually spoken in \`heardText\` (stay faithful to the blind transcript and audio; NEVER copy Target into \`heardText\` unless those words were genuinely spoken!).
4. Align spoken words against Target Tokens [0..${tokens.length - 1}] carefully without shifting indices:
   - If the learner skipped word 2 and read word 3 correctly, mark ONLY index 2 as "skipped", NOT index 3!
   - Consonant articulation errors -> "consonant"
   - Silent letters or omitted sounds -> "silent_letter"
   - Vowel swaps or length mistakes -> "vowel"
   - Dropped word endings or suffixes -> "ending_dropped"
   - Skipped/missing words -> "skipped"
   - Different/replaced words -> "substituted"
5. Put ONLY genuinely wrong or skipped token indices in \`mistakes\` (empty [] if every target word was spoken cleanly).
6. ${uiRule.feedbackLangRule}
7. ${uiRule.phoneticFieldRule}
8. Keep \`tutorFeedback\` and every \`correctionTip\` in clear ${uiRule.uiName} (1–2 crisp sentences), and keep \`speakSummary\` under 20 ${uiRule.uiName} words.`;

  const promptText = hasAudio
    ? `Blind acoustic transcript: ${blindTranscript ? `"${blindTranscript}"` : "[SILENCE]"}${liveTranscript ? `\nSecondary device hint: "${liveTranscript}"` : ""}
Target Tokens [0..${tokens.length - 1}]: ${indexedTokens}
Target Sentence: "${targetLine}"`
    : `Evaluate this typed reading against Target Tokens [0..${tokens.length - 1}]:
Tokens: ${indexedTokens}
Target: "${targetLine}"
Learner typed: "${liveTranscript}"`;

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (audioPart) {
    parts.push(audioPart);
  }
  parts.push({ text: promptText });

  const response = await withGeminiRetry(() =>
    ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: { parts },
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          propertyOrdering: [
            "speechDetected",
            "heardText",
            "mistakes",
            "accuracyPct",
            "tutorFeedback",
            "speakSummary",
          ],
          properties: {
            speechDetected: { type: Type.BOOLEAN },
            heardText: { type: Type.STRING },
            mistakes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  index: { type: Type.NUMBER },
                  errorType: {
                    type: Type.STRING,
                    enum: [
                      "consonant",
                      "vowel",
                      "silent_letter",
                      "ending_dropped",
                      "skipped",
                      "substituted",
                    ],
                  },
                  ipa: { type: Type.STRING },
                  spokenAs: { type: Type.STRING },
                  phoneticArabic: { type: Type.STRING },
                  correctionTip: { type: Type.STRING },
                },
                required: [
                  "index",
                  "errorType",
                  "ipa",
                  "spokenAs",
                  "phoneticArabic",
                  "correctionTip",
                ],
              },
            },
            accuracyPct: { type: Type.NUMBER },
            tutorFeedback: { type: Type.STRING },
            speakSummary: { type: Type.STRING },
          },
          required: [
            "speechDetected",
            "heardText",
            "mistakes",
            "accuracyPct",
            "tutorFeedback",
            "speakSummary",
          ],
        },
      },
    }),
  );

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Empty response from Gemini");
  }

  const parsed = parseGeminiJson<{
    speechDetected?: boolean;
    accuracyPct: number;
    heardText: string;
    tutorFeedback: string;
    speakSummary: string;
    mistakes: Array<{
      index: number;
      errorType: PhoneticErrorType;
      ipa: string;
      spokenAs: string;
      phoneticArabic: string;
      correctionTip: string;
    }>;
  }>(rawText);

  const noSpeechDetected =
    hasAudio && (parsed.speechDetected === false || (blindSilence && !parsed.heardText?.trim()));

  if (noSpeechDetected) {
    return {
      overallOk: false,
      accuracyPct: 0,
      heardText: "لم يُسمع كلام واضح في التسجيل",
      words: tokens.map((tok, i) => ({
        index: i,
        targetWord: tok.targetWord,
        cleanWord: tok.cleanWord,
        status: "wrong",
        errorType: "skipped",
        ipa: "",
        spokenAs: "لم تُقرأ",
        phoneticArabic: "",
        correctionTip: "اقترب من الميكروفون واقرأ الكلمة بصوت واضح.",
      })),
      tutorFeedback: "لم يُسمع صوت قراءة واضح في التسجيل. تأكد من قربك للميكروفون وأعد القراءة.",
      speakSummary: "لم أسمع صوت القراءة بوضوح، أعد المحاولة من فضلك.",
    };
  }

  const effectiveHeardText =
    parsed.heardText?.trim() || blindTranscript || (hasAudio ? "" : liveTranscript);

  // Stage 3: Deterministic alignment consistency check
  const matchedOrder = computeOrderedMatchIndices(tokens, effectiveHeardText, langNorm);
  const mistakeMap = new Map<number, (typeof parsed.mistakes)[number]>();

  for (const m of parsed.mistakes ?? []) {
    if (typeof m.index !== "number" || m.index < 0 || m.index >= tokens.length) continue;
    // Prevent hallucinated "skipped" contradiction when the word literally appears in ordered transcript
    if (m.errorType === "skipped" && matchedOrder.has(m.index)) {
      continue;
    }
    mistakeMap.set(m.index, m);
  }

  // If transcript exists and clearly skipped > 40% of target tokens, ensure absent words aren't falsely marked ok
  if (effectiveHeardText && !effectiveHeardText.startsWith("[")) {
    const missingFromOrder: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      if (!matchedOrder.has(i) && !mistakeMap.has(i)) {
        missingFromOrder.push(i);
      }
    }
    if (missingFromOrder.length > 0 && matchedOrder.size < tokens.length * 0.6) {
      for (const idx of missingFromOrder) {
        mistakeMap.set(idx, {
          index: idx,
          errorType: "skipped",
          ipa: "",
          spokenAs: "لم تُقرأ",
          phoneticArabic: "",
          correctionTip: `لم يتم سماع كلمة "${tokens[idx].cleanWord}" بوضوح ضمن قراءتك.`,
        });
      }
    }
  }

  const alignedWords: WordEvaluation[] = tokens.map((tok, i) => {
    const errItem = mistakeMap.get(i);
    if (!errItem) {
      return {
        index: i,
        targetWord: tok.targetWord,
        cleanWord: tok.cleanWord,
        status: "ok",
        errorType: "none",
        ipa: "",
        spokenAs: tok.cleanWord,
        phoneticArabic: "",
        correctionTip: "",
      };
    }
    const normalizedPhonetic = resolvePhoneticForUiLang({
      rawPron: errItem.phoneticArabic?.trim() || "",
      targetText: tok.cleanWord,
      learningLang: langNorm,
      uiLang: uiBase,
      ipaHint: errItem.ipa?.trim() || undefined,
    });
    return {
      index: i,
      targetWord: tok.targetWord,
      cleanWord: tok.cleanWord,
      status: "wrong",
      errorType: errItem.errorType || "consonant",
      ipa: errItem.ipa?.trim() || "",
      spokenAs: errItem.spokenAs?.trim() || "—",
      phoneticArabic: normalizedPhonetic || errItem.phoneticArabic?.trim() || "",
      correctionTip:
        errItem.correctionTip?.trim() ||
        `Review "${tok.cleanWord}" and listen carefully to the slow pronunciation.`,
    };
  });

  const wrongCount = mistakeMap.size;
  const computedPct = Math.round(((tokens.length - wrongCount) / tokens.length) * 100);
  const rawAiPct =
    typeof parsed.accuracyPct === "number" && Number.isFinite(parsed.accuracyPct)
      ? Math.max(0, Math.min(100, Math.round(parsed.accuracyPct)))
      : computedPct;

  const finalAccuracyPct =
    wrongCount === 0
      ? Math.max(92, rawAiPct)
      : Math.max(0, Math.min(94, Math.min(rawAiPct, computedPct + 5)));

  return {
    overallOk: wrongCount === 0 && finalAccuracyPct >= 90,
    accuracyPct: finalAccuracyPct,
    heardText: effectiveHeardText || "—",
    words: alignedWords,
    tutorFeedback:
      parsed.tutorFeedback?.trim() ||
      (wrongCount === 0
        ? "قراءة ممتازة وواضحة! أحسنت."
        : `قراءة جيدة بنسبة ${finalAccuracyPct}%، راجع الكلمات المحددة باللون الأحمر.`),
    speakSummary:
      parsed.speakSummary?.trim() ||
      parsed.tutorFeedback?.trim() ||
      (wrongCount === 0 ? "قراءة ممتازة، أحسنت!" : "راجع الكلمات المحددة باللون الأحمر."),
  };
}

export async function chatWithCoach(params: {
  message?: string;
  audioBase64?: string;
  audioMimeType?: string;
  storyTitle?: string;
  currentLine?: string;
  currentArabic?: string;
  lastMistakes?: Array<{ word: string; spokenAs?: string; tip?: string }>;
  history?: CoachChatHistoryItem[];
  lang?: string;
  uiLang?: string;
}): Promise<CoachChatResponse> {
  const message = (params.message ?? "").trim();
  const cleanAudio = (params.audioBase64 ?? "")
    .replace(/^data:[^;]+;base64,/, "")
    .trim();
  const hasAudio = cleanAudio.length > 200;

  if (!message && !hasAudio) {
    const err = new Error("اكتب سؤالك أو تكلّم بالميكروفون أولاً") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const ai = getAiClient();
  const langNorm = normalizeCoachLang(params.lang);
  const uiRule = describeUiPhoneticRuleForAi(params.uiLang || "ar", langNorm);
  const uiBase = getUiBaseCode(params.uiLang || "ar");
  const COACH_CHAT_LANG: Record<string, { title: string; hint: string }> = {
    "en-gb": { title: "British English (RP)", hint: " using British Received Pronunciation guidance and UK vocabulary" },
    fa: { title: "Persian (Farsi)", hint: " using standard Tehran Persian pronunciation and vocabulary" },
    ja: { title: "Japanese", hint: " using standard Japanese mora/Romaji pronunciation guidance and polite usage" },
    zh: { title: "Mandarin Chinese", hint: " using Mandarin Pinyin tone guidance and everyday Chinese usage" },
    ko: { title: "Korean", hint: " using Seoul Korean Hangul/Romaji pronunciation guidance and polite usage" },
    fr: { title: "French", hint: " using standard French pronunciation guidance (silent endings, nasal vowels, liaisons)" },
    es: { title: "Spanish", hint: " using standard Spanish pronunciation guidance (clear vowels, rolled r, ñ, j)" },
    ru: { title: "Russian", hint: " using standard Russian Cyrillic pronunciation guidance (vowel reduction and soft consonants)" },
    de: { title: "German", hint: " using standard German pronunciation guidance (umlauts, ch/sch/sp/st, z)" },
    tr: { title: "Turkish", hint: " using standard Turkish pronunciation guidance (ı/ö/ü/ş/ç/ğ and vowel harmony)" },
    it: { title: "Italian", hint: " using standard Italian pronunciation guidance (double consonants, gn/gli/c/g)" },
    pt: { title: "Portuguese", hint: " using Brazilian Portuguese pronunciation guidance (nasal vowels, nh/lh, r/s)" },
    hi: { title: "Hindi", hint: " using standard Hindi Devanagari pronunciation guidance (aspirated and retroflex sounds)" },
    ur: { title: "Urdu", hint: " using standard Urdu pronunciation guidance (Nastaliq reading, nasalization, aspirated stops)" },
    id: { title: "Indonesian", hint: " using standard Indonesian pronunciation guidance (clear syllables, c/ng/ny)" },
    bn: { title: "Bengali", hint: " using standard Bengali pronunciation guidance (vowels, aspiration, conjuncts)" },
    vi: { title: "Vietnamese", hint: " using standard Vietnamese tone and vowel pronunciation guidance" },
    sw: { title: "Swahili", hint: " using standard Swahili pronunciation guidance (penultimate stress and digraphs)" },
    tl: { title: "Tagalog", hint: " using standard Tagalog/Filipino pronunciation guidance (ng, stress, glottal stops)" },
    nl: { title: "Dutch", hint: " using standard Dutch pronunciation guidance (g/ch, ij/ui/eu diphthongs)" },
    sv: { title: "Swedish", hint: " using standard Swedish pronunciation guidance (å/ä/ö, sj/tj, pitch rhythm)" },
    pl: { title: "Polish", hint: " using standard Polish pronunciation guidance (nasal ą/ę, sz/cz/rz/ł)" },
    el: { title: "Greek", hint: " using Modern Greek pronunciation guidance (stress, θ/δ/γ/χ, digraphs)" },
    uk: { title: "Ukrainian", hint: " using standard Ukrainian Cyrillic pronunciation guidance (г/ґ, и/і, soft signs)" },
    ro: { title: "Romanian", hint: " using standard Romanian pronunciation guidance (ă/â/î, ș/ț, ce/ci)" },
    th: { title: "Thai", hint: " using standard Central Thai tone and vowel-length guidance" },
    ms: { title: "Malay", hint: " using standard Malay pronunciation guidance (pure vowels, schwa, ng/ny)" },
    no: { title: "Norwegian", hint: " using Urban East Norwegian pronunciation guidance (å/ø/æ, skj/kj, pitch accent)" },
    da: { title: "Danish", hint: " using standard Danish pronunciation guidance (å/ø/æ, soft d, stød)" },
    fi: { title: "Finnish", hint: " using standard Finnish pronunciation guidance (vowel/consonant length, ä/ö/y)" },
    cs: { title: "Czech", hint: " using standard Czech pronunciation guidance (ř, č/š/ž, vowel length)" },
    hu: { title: "Hungarian", hint: " using standard Hungarian pronunciation guidance (sz vs s, gy/ny/ty, vowel length)" },
    az: { title: "Azerbaijani", hint: " using standard Azerbaijani pronunciation guidance (ə/ö/ü/ı/ğ/x/ş/ç/q)" },
    uz: { title: "Uzbek", hint: " using standard Uzbek pronunciation guidance (oʻ/gʻ, q vs k, x vs h)" },
    kk: { title: "Kazakh", hint: " using standard Kazakh Cyrillic pronunciation guidance (ə/ө/ү/ұ/қ/ғ/ң)" },
    ps: { title: "Pashto", hint: " using standard Pashto pronunciation guidance (retroflex stops and ښ/ږ)" },
    am: { title: "Amharic", hint: " using standard Amharic pronunciation guidance (ejectives and Ge'ez fidäl)" },
    ta: { title: "Tamil", hint: " using standard Tamil pronunciation guidance (retroflex ண/ட/ள/ழ and vowel length)" },
    mr: { title: "Marathi", hint: " using standard Marathi Devanagari and retroflex ळ pronunciation guidance" },
    te: { title: "Telugu", hint: " using standard Telugu script and vowel-length pronunciation guidance" },
    ne: { title: "Nepali", hint: " using standard Nepali Devanagari pronunciation guidance" },
    zu: { title: "Zulu", hint: " using standard isiZulu click consonants (c/q/x) and hl/dl guidance" },
    so: { title: "Somali", hint: " using standard Somali pharyngeal c/x, retroflex dh, and vowel-length guidance" },
    af: { title: "Afrikaans", hint: " using standard Afrikaans pronunciation guidance (g/ch, oe/ui diphthongs)" },
    sr: { title: "Serbian", hint: " using standard Serbian Cyrillic pronunciation guidance (ć/č/đ/dž/lj/nj)" },
    bg: { title: "Bulgarian", hint: " using standard Bulgarian Cyrillic pronunciation guidance (ъ/щ/ж/ш/ч)" },
    sq: { title: "Albanian", hint: " using standard Albanian pronunciation guidance (ë/q/gj/th/dh/ll/rr)" },
    sk: { title: "Slovak", hint: " using standard Slovak pronunciation guidance (long vowels and palatalized consonants)" },
    ka: { title: "Georgian", hint: " using standard Georgian ejective consonants and Mkhedruli script guidance" },
    ar: { title: "Arabic", hint: " using Modern Standard Arabic pronunciation and articulation guidance" },
    pcm: { title: "Nigerian Pidgin", hint: " using natural Nigerian Pidgin (Naijá) phrasing and rhythm guidance" },
    yue: { title: "Cantonese", hint: " using Hong Kong Cantonese Jyutping tone and final-stop guidance" },
    gu: { title: "Gujarati", hint: " using standard Gujarati aspiration and retroflex pronunciation guidance" },
    kn: { title: "Kannada", hint: " using standard Kannada script and retroflex pronunciation guidance" },
    my: { title: "Burmese", hint: " using standard Burmese tone and Myanmar script pronunciation guidance" },
    ml: { title: "Malayalam", hint: " using standard Malayalam retroflex and geminate pronunciation guidance" },
    km: { title: "Khmer", hint: " using standard Khmer register and cluster pronunciation guidance" },
    si: { title: "Sinhala", hint: " using standard Sinhala vowel-length and retroflex pronunciation guidance" },
    hr: { title: "Croatian", hint: " using standard Croatian diacritics (č/ć/š/ž/đ) and rhythm guidance" },
  };
  const chatMeta = COACH_CHAT_LANG[langNorm];
  const langTitle = chatMeta?.title ?? "English";
  const langHint = chatMeta?.hint ?? "";

  const systemInstruction = `Concise, attentive ${langTitle} phonetics tutor for ${uiRule.uiName}-speaking learners.
${uiRule.feedbackLangRule}
${uiRule.phoneticFieldRule}
Listen literally to any voice message, transcribe exact words in \`userTranscript\`, and answer directly in natural ${uiRule.uiName} (1–3 crisp sentences)${langHint}.
${isLatinPhoneticLang(langNorm)
    ? "Whenever you show how a word or phrase sounds, write the phonetic guide strictly in pure Latin script (Pinyin/Jyutping/Romaji or clean Latin phonetic respelling — NEVER write Arabic transliteration for pronunciation)."
    : `Whenever you show how a word or phrase sounds, write the phonetic guide strictly using ${uiRule.uiName} script conventions.`}
Put clean spoken ${uiRule.uiName} in \`speakText\`.
Story: ${params.storyTitle || "Story"}
Line: ${params.currentLine || "N/A"}
Translation: ${params.currentArabic || "N/A"}
Mistakes: ${params.lastMistakes?.length ? JSON.stringify(params.lastMistakes) : "None"}`;

  const contents: Array<{
    role: "user" | "model";
    parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>;
  }> = [];

  for (const h of (params.history ?? []).slice(-6)) {
    if (h.text?.trim()) {
      contents.push({
        role: h.role === "model" ? "model" : "user",
        parts: [{ text: h.text.trim() }],
      });
    }
  }

  const currentParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> =
    [];
  let voiceChatTranscript = "";
  if (hasAudio) {
    const chatAudioPart = {
      inlineData: {
        mimeType: normalizeMimeType(params.audioMimeType),
        data: cleanAudio,
      },
    };
    currentParts.push(chatAudioPart);
    if (!message) {
      const tr = await transcribeAudioBlindly(ai, chatAudioPart, `${uiRule.uiName} and ${langTitle}`);
      if (!tr.isSilence && tr.transcript) {
        voiceChatTranscript = tr.transcript;
      }
    }
  }
  currentParts.push({
    text: message
      ? message
      : voiceChatTranscript
        ? `The learner asked via voice (transcribed as: "${voiceChatTranscript}"). Verify against the audio, keep the exact question in userTranscript, and reply concisely in ${uiRule.uiName}.`
        : `Listen to this audio carefully, put the exact literal transcript in userTranscript, and reply concisely in ${uiRule.uiName}.`,
  });

  contents.push({ role: "user", parts: currentParts });

  const response = await withGeminiRetry(() =>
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
            userTranscript: { type: Type.STRING },
            reply: { type: Type.STRING },
            speakText: { type: Type.STRING },
          },
          required: ["userTranscript", "reply", "speakText"],
        },
      },
    }),
  );

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Empty chat response from Gemini");
  }

  const parsed = parseGeminiJson<CoachChatResponse>(rawText);
  return {
    userTranscript:
      parsed.userTranscript?.trim() ||
      voiceChatTranscript ||
      message ||
      (uiBase === "ar" ? "رسالة صوتية" : "Voice message"),
    reply: parsed.reply?.trim() || "",
    speakText: parsed.speakText?.trim() || parsed.reply?.trim() || "",
  };
}

export async function synthesizeCoachSpeech(params: {
  text: string;
  lang?: string;
  uiLang?: string;
}): Promise<{ buffer: Buffer; contentType: string }> {
  const clean = params.text.trim().slice(0, 500);
  if (!clean) {
    const err = new Error("النص فارغ") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const langNorm = normalizeCoachLang(params.lang);
  const uiRule = describeUiPhoneticRuleForAi(params.uiLang || params.lang || "ar", langNorm);
  const uiBase = getUiBaseCode(params.uiLang || params.lang || "ar");
  const cacheKey = `${uiBase}|${langNorm}|${clean}`;
  const cached = coachTtsCache.get(cacheKey);
  if (cached) {
    return { buffer: cached, contentType: "audio/wav" };
  }

  const ai = getAiClient();
  const isBritish = langNorm === "en-gb";
  const TTS_LANG_TITLES: Record<string, string> = {
    "en-gb": "British Received Pronunciation (RP)",
    fa: "Persian (Farsi)",
    ja: "Japanese",
    zh: "Mandarin Chinese",
    ko: "Korean",
    fr: "French",
    es: "Spanish",
    ru: "Russian",
    de: "German",
    tr: "Turkish",
    it: "Italian",
    pt: "Portuguese",
    hi: "Hindi",
    ur: "Urdu",
    id: "Indonesian",
    bn: "Bengali",
    vi: "Vietnamese",
    sw: "Swahili",
    tl: "Tagalog",
    nl: "Dutch",
    sv: "Swedish",
    pl: "Polish",
    el: "Greek",
    uk: "Ukrainian",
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
    kk: "Kazakh",
    ps: "Pashto",
    am: "Amharic",
    ta: "Tamil",
    mr: "Marathi",
    te: "Telugu",
    ne: "Nepali",
    zu: "Zulu",
    so: "Somali",
    af: "Afrikaans",
    sr: "Serbian",
    bg: "Bulgarian",
    sq: "Albanian",
    sk: "Slovak",
    ka: "Georgian",
    ar: "Arabic",
    pcm: "Nigerian Pidgin",
    yue: "Cantonese",
    gu: "Gujarati",
    kn: "Kannada",
    my: "Burmese",
    ml: "Malayalam",
    km: "Khmer",
    si: "Sinhala",
    hr: "Croatian",
  };
  const langTitle = TTS_LANG_TITLES[langNorm] ?? "English";

  const response = await withGeminiRetry(() =>
    ai.models.generateContent({
      model: "gemini-3.8-flash-lite-tts",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: clean,
              speechMetadata: {
                style: `Clear, articulate, brisk-paced ${uiRule.uiName} and ${langTitle} pronunciation tutor with studio clarity`,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: isBritish ? "Puck" : "Charon" },
          },
        },
      },
    }),
  );

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error("No audio generated by Gemini TTS");
  }

  const buffer = Buffer.from(base64Audio, "base64");
  setCoachTtsCache(cacheKey, buffer);
  return {
    buffer,
    contentType: "audio/wav",
  };
}
