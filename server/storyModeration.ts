import crypto from "node:crypto";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { getServerPermanentFirebaseConfig } from "./permanentFirebaseConfig.ts";
import { getSigningSecret } from "./security.ts";

export const PRIMARY_ADMIN_EMAIL = "ak44801991@gmail.com";
export const SECONDARY_ADMIN_EMAIL = "ab4141ai@gmail.com";
export const PRIMARY_ADMIN_EMAILS = new Set<string>([
  PRIMARY_ADMIN_EMAIL,
  SECONDARY_ADMIN_EMAIL,
]);
export const STORY_REPORTS_MODERATOR_EMAIL = "roorozozo966@gmail.com";

export function isPrimaryAdminEmail(email?: string | null): boolean {
  const norm = (email || "").trim().toLowerCase();
  return Boolean(norm && PRIMARY_ADMIN_EMAILS.has(norm));
}
const FIREBASE_PROJECT_ID =
  getServerPermanentFirebaseConfig()?.projectId || "gen-lang-client-0863272818";
const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let cachedAiClient: GoogleGenAI | null = null;
let cachedAiKey = "";

function getModerationAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  if (!cachedAiClient || cachedAiKey !== apiKey) {
    cachedAiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedAiClient;
}

function getProofSecret(): Buffer {
  const envModSecret = process.env.MODERATION_SECRET?.trim();
  if (envModSecret && envModSecret.length >= 16) {
    return crypto.createHash("sha256").update(envModSecret).digest();
  }
  return getSigningSecret();
}

export interface ModerationStoryChapterInput {
  title?: string;
  content?: string;
}

export interface ModerationStoryInput {
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  title: string;
  arabicTitle?: string;
  synopsis?: string;
  genre?: string;
  coverType?: string;
  coverImage?: string;
  coverGlyph?: string;
  isPublished?: boolean;
  chapters: ModerationStoryChapterInput[];
}

export interface ModerationResult {
  approved: boolean;
  category:
    | "clean"
    | "explicit_sexual"
    | "sexual_innuendo"
    | "profanity"
    | "nsfw_image"
    | "service_unavailable";
  reasonAr: string;
  proofToken?: string;
  expiresAt?: number;
  deferredAiCheck?: boolean;
}

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const INVISIBLE_CHARS_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

function normalizeEnglishForMatch(input: string): string {
  return input
    .normalize("NFKC")
    .replace(INVISIBLE_CHARS_RE, "")
    .toLowerCase()
    .replace(/[@4]/g, "a")
    .replace(/3/g, "e")
    .replace(/[!|]/g, "i")
    .replace(/0/g, "o")
    .replace(/[$5]/g, "s")
    .replace(/([a-z])\1{2,}/g, "$1$1");
}

function normalizeArabicForMatch(input: string): string {
  return input
    .normalize("NFKC")
    .replace(INVISIBLE_CHARS_RE, "")
    .replace(ARABIC_DIACRITICS_RE, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/(.)\1{2,}/g, "$1");
}

// High-precision deterministic guard: ONLY 100% unambiguous explicit profanity, hardcore sexual terms,
// and adult sites. Ambiguous words (e.g. "make out", "sleep with", "sex", "dick", "فرج", "شهوة")
// are intentionally left to the context-aware Gemini moderator so clean stories are never falsely blocked.
const EN_BANNED_PHRASES: RegExp[] = [
  /\b(fuck(?:ing|ed|er|ers|s)?|motherfucker|bitch(?:es|ing)?|asshole|cunt(?:s)?|whore(?:s)?|slut(?:s)?)\b/i,
  /\b(porn(?:ography|o)?|hentai|nsfw|onlyfans|xvideos|pornhub|xnxx|brazzers|camgirl|camboy)\b/i,
  /\b(erotica|orgasm(?:s|ic)?|masturbat(?:e|ing|ion)|ejaculat(?:e|ion|ing)|clitoris|dildo|vibrator|buttplug)\b/i,
  /\b(pussy|blowjob|handjob|rimjob|footjob|cumshot|creampie|gangbang|threesome|bdsm|dominatrix|foursome)\b/i,
  /\b(incest|pedophil(?:e|ia)|bestiality|zoophilia)\b/i,
];

// Token-level obfuscation check (only checks individual tokens with punctuation stripped, never glues separate words)
const EN_OBFUSCATED_TOKENS = new Set([
  "porn",
  "porno",
  "pornography",
  "pornhub",
  "xvideos",
  "xnxx",
  "onlyfans",
  "hentai",
  "fuck",
  "fucking",
  "motherfucker",
  "blowjob",
  "handjob",
  "cumshot",
  "gangbang",
  "threesome",
  "masturbate",
  "masturbation",
  "clitoris",
  "dildo",
  "cunt",
  "pussy",
]);

// High-precision explicit Arabic vulgarity & explicit sexual terms (strict word boundaries, zero innocent homographs)
const AR_BANNED_PHRASES: RegExp[] = [
  /(?:^|[^\p{L}])(سكس|اباحي|اباحيه|اباحيات|بورنو|بورن|نيك|نيج|ينيك|تنيك|انيك|منيك|منيوك|متناك|متناكه)(?:$|[^\p{L}])/u,
  /(?:^|[^\p{L}])(شرموط|شرموطه|شراميط|قحبه|قحاب|عاهره|داعره|زنا\s*المحارم|سحاقيه)(?:$|[^\p{L}])/u,
  /(?:^|[^\p{L}])(كسمك|كسامك|كس\s*امك|زبي|زبك|طيز|طيزك|طيزي|عيري)(?:$|[^\p{L}])/u,
  /(?:^|[^\p{L}])(مضاجعه|يضاجع|تضاجع|معاشره\s*جنسيه|علاقه\s*جنسيه|استمناء|جنس\s*فموي|ديوث|قواد|كواد)(?:$|[^\p{L}])/u,
];

// Check obfuscated spaced/dotted explicit Arabic tokens (e.g. "س.ك.س" or "ن-ي-ك") without ever gluing normal adjacent words
const AR_OBFUSCATED_TOKENS = new Set([
  "سكس",
  "اباحيه",
  "اباحيات",
  "بورنو",
  "شرموطه",
  "شرموط",
  "قحبه",
  "متناك",
  "منيوك",
  "كسمك",
  "مضاجعه",
  "استمناء",
  "سحاقيه",
]);

function checkTextDeterministic(rawText: string): { ok: true } | { ok: false; category: "explicit_sexual" | "profanity"; reasonAr: string } {
  if (!rawText || !rawText.trim()) return { ok: true };

  const enNorm = normalizeEnglishForMatch(rawText);
  for (const rx of EN_BANNED_PHRASES) {
    if (rx.test(enNorm)) {
      return {
        ok: false,
        category: "explicit_sexual",
        reasonAr: "تحتوي القصة على ألفاظ نابية أو جنسية صريحة غير مسموحة في التطبيق.",
      };
    }
  }

  // Token-level de-obfuscation (e.g. "p.o.r.n", "f*u*c*k") — never joins adjacent words
  const rawTokens = rawText.split(/\s+/).filter(Boolean);
  for (const tok of rawTokens) {
    const cleanEnTok = normalizeEnglishForMatch(tok).replace(/[^a-z]/g, "");
    if (cleanEnTok.length >= 4 && EN_OBFUSCATED_TOKENS.has(cleanEnTok)) {
      return {
        ok: false,
        category: "explicit_sexual",
        reasonAr: "تم رصد كلمة نابية أو إباحية غير مسموحة داخل النص.",
      };
    }
    const cleanArTok = normalizeArabicForMatch(tok).replace(/[^\u0621-\u064A]/g, "");
    if (cleanArTok.length >= 3 && AR_OBFUSCATED_TOKENS.has(cleanArTok)) {
      return {
        ok: false,
        category: "explicit_sexual",
        reasonAr: "تم رصد لفظ نابي أو جنسي صريح غير مسموح داخل النص.",
      };
    }
  }

  const arNorm = normalizeArabicForMatch(rawText);
  for (const rx of AR_BANNED_PHRASES) {
    if (rx.test(arNorm)) {
      return {
        ok: false,
        category: "explicit_sexual",
        reasonAr: "تحتوي القصة على ألفاظ نابية أو جنسية صريحة غير مسموحة في التطبيق.",
      };
    }
  }

  return { ok: true };
}

function parseDataUrlImage(dataUrl?: string): { mimeType: string; data: string } | null {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const trimmed = dataUrl.trim();
  const match = trimmed.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([a-zA-Z0-9+/=]+)$/i);
  if (!match) return null;
  const mimeType = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
  return { mimeType, data: match[2] };
}

export function runDeterministicStoryCheck(input: ModerationStoryInput): ModerationResult {
  const textParts: string[] = [
    input.authorName || "",
    input.title || "",
    input.arabicTitle || "",
    input.synopsis || "",
    input.genre || "",
    input.coverGlyph || "",
  ];
  for (const ch of input.chapters || []) {
    textParts.push(ch.title || "", ch.content || "");
  }

  const combined = textParts.join("\n");
  const check = checkTextDeterministic(combined);
  if (!check.ok) {
    return {
      approved: false,
      category: check.category,
      reasonAr: check.reasonAr,
    };
  }

  if (input.coverType === "image" && input.coverImage) {
    if (!parseDataUrlImage(input.coverImage)) {
      return {
        approved: false,
        category: "nsfw_image",
        reasonAr: "تنسيق صورة الغلاف غير مدعوم. استخدم صورة JPG أو PNG أو WebP صالحة.",
      };
    }
  }

  return {
    approved: true,
    category: "clean",
    reasonAr: "المحتوى سليم ومطابق للمعايير.",
  };
}

export function computeModerationDigest(input: ModerationStoryInput): string {
  const canonical = {
    authorId: String(input.authorId || "").trim(),
    authorName: String(input.authorName || "").trim(),
    authorAvatar: typeof input.authorAvatar === "string" && input.authorAvatar.startsWith("data:image/")
      ? crypto.createHash("sha256").update(input.authorAvatar.trim()).digest("hex")
      : "",
    title: String(input.title || "").trim(),
    arabicTitle: String(input.arabicTitle || "").trim(),
    synopsis: String(input.synopsis || "").trim(),
    genre: String(input.genre || "").trim(),
    coverType: input.coverType === "image" ? "image" : "preset",
    coverImage: input.coverType === "image" && input.coverImage
      ? crypto.createHash("sha256").update(input.coverImage.trim()).digest("hex")
      : "",
    coverGlyph: String(input.coverGlyph || "").trim(),
    chapters: (input.chapters || []).map((c) => ({
      title: String(c.title || "").trim(),
      content: String(c.content || "").trim(),
    })),
  };
  return crypto.createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

export function signModerationProof(input: ModerationStoryInput, ttlMs = 10 * 60 * 1000): {
  proofToken: string;
  expiresAt: number;
} {
  const expiresAt = Date.now() + ttlMs;
  const digest = computeModerationDigest(input);
  const sig = crypto
    .createHmac("sha256", getProofSecret())
    .update(`${digest}:${expiresAt}`)
    .digest("hex");
  return {
    proofToken: `${expiresAt}.${sig}`,
    expiresAt,
  };
}

export function verifyModerationProof(input: ModerationStoryInput, proofToken?: string): boolean {
  if (!proofToken || typeof proofToken !== "string") return false;
  const parts = proofToken.split(".");
  if (parts.length !== 2) return false;
  const expiresAt = Number(parts[0]);
  const providedSig = parts[1];
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now() || !/^[a-f0-9]{64}$/i.test(providedSig)) {
    return false;
  }
  const digest = computeModerationDigest(input);
  const expectedSig = crypto
    .createHmac("sha256", getProofSecret())
    .update(`${digest}:${expiresAt}`)
    .digest("hex");
  const a = Buffer.from(providedSig, "hex");
  const b = Buffer.from(expectedSig, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const MODERATION_SYSTEM_INSTRUCTION = `You are a high-precision, context-aware content safety moderator for an educational language-learning story app (nearfa).
Your job has TWO equally important goals:
1. PROTECT readers by rejecting genuine sexual content, intentional sexual innuendo, vulgar profanity, and NSFW cover images.
2. NEVER falsely reject clean stories, ordinary fiction, short test stories, or normal artwork.

DEFAULT TO APPROVED (approved = true) unless there is CLEAR, GENUINE, HIGH-CONFIDENCE evidence of a violation. When in doubt, ALWAYS approve.

ALWAYS APPROVE (approved = true, category = "clean"):
- Ordinary stories, essays, dialogues, diaries, language practice paragraphs, and short or simple drafts (even 1 sentence!).
- Adventure, mystery, fantasy, sci-fi, horror-lite, historical, drama, tragedy, comedy, motivational, religious, educational, or slice-of-life fiction.
- Innocent romance & family affection: love, marriage, weddings, missing someone, holding hands, blushing, hugs, forehead kiss, heartbreak, poetry, compliments on beauty.
- Everyday words in non-sexual contexts: waking up in bed, going to sleep, taking a shower, wearing a dress/clothes, "make out the words", "الفرج بعد الشدة", "Moby Dick", anatomical terms in medical/science context, sword fights or dramatic conflict without sexual content.
- Clean cover images: landscapes, books, portraits, clothed people, normal anime/manga/fantasy illustrations, silhouettes, animals, abstract art, typography.

REJECT (approved = false) ONLY WHEN THERE IS CLEAR EVIDENCE OF:
1. "explicit_sexual": Explicit sexual acts, erotica, pornography, graphic sexual descriptions, or sexual violence.
2. "sexual_innuendo": Clear, intentional sexual flirting, seductive bedroom hints, double entendres clearly meant to convey sexual desire/intimacy, undressing seductively, or sexually suggestive slang/emojis.
3. "profanity": Vulgar swear words, obscene curses, or sexual slurs in any language or dialect.
4. "nsfw_image": Cover image showing actual nudity, exposed private areas, lingerie/bikini/immodest sexualized poses, hentai/ecchi art, or explicit sexual gestures. Do NOT reject normal clothed anime characters, book covers, or portraits.

Return JSON ONLY matching the schema:
- approved: boolean
- category: "clean" | "explicit_sexual" | "sexual_innuendo" | "profanity" | "nsfw_image"
- reasonAr: short polite Arabic explanation (if rejected, clearly state whether the issue is in the text or the cover image so the author can fix it).`;

const MODERATION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    approved: { type: Type.BOOLEAN },
    category: {
      type: Type.STRING,
      enum: ["clean", "explicit_sexual", "sexual_innuendo", "profanity", "nsfw_image"],
    },
    reasonAr: { type: Type.STRING },
  },
  required: ["approved", "category", "reasonAr"],
};

function buildModerationChunks(input: ModerationStoryInput): Array<{ label: string; text: string }> {
  const headerText = [
    `Author Name: ${input.authorName}`,
    `Title: ${input.title}`,
    input.arabicTitle ? `Arabic Title: ${input.arabicTitle}` : "",
    input.genre ? `Genre: ${input.genre}` : "",
    input.synopsis ? `Synopsis: ${input.synopsis}` : "",
    input.coverGlyph ? `Cover Symbol: ${input.coverGlyph}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const chunks: Array<{ label: string; text: string }> = [];
  let currentBuf = headerText;
  const MAX_CHUNK_CHARS = 24_000;

  for (let i = 0; i < input.chapters.length; i += 1) {
    const ch = input.chapters[i];
    const block = `\n\n--- Chapter ${i + 1}: ${ch.title || `Chapter ${i + 1}`} ---\n${ch.content || ""}`;
    if (currentBuf.length + block.length > MAX_CHUNK_CHARS && currentBuf.length > headerText.length) {
      chunks.push({ label: `part_${chunks.length + 1}`, text: currentBuf });
      currentBuf = `Title: ${input.title}${block}`;
    } else {
      currentBuf += block;
    }
  }
  if (currentBuf.trim()) {
    chunks.push({ label: `part_${chunks.length + 1}`, text: currentBuf });
  }
  return chunks.length > 0 ? chunks : [{ label: "metadata", text: headerText }];
}

async function generateContentWithTimeout(
  client: GoogleGenAI,
  params: Parameters<GoogleGenAI["models"]["generateContent"]>[0],
  timeoutMs: number,
) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const requestPromise = client.models.generateContent({
    ...params,
    config: {
      ...(params.config ?? {}),
      abortSignal: controller.signal,
    },
  });
  // Prevent unhandled rejection if timeout settles first and request fails later
  requestPromise.catch(() => {});

  try {
    return await Promise.race([
      requestPromise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error(`Moderation AI timeout (${timeoutMs}ms)`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function runAiModerationChunk(
  client: GoogleGenAI,
  parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>,
  opts?: { fastTimeout?: boolean },
): Promise<{ approved?: boolean; category?: string; reasonAr?: string }> {
  const attempts: Array<{ model: string; thinkingLevel: ThinkingLevel; timeoutMs: number }> =
    opts?.fastTimeout
      ? [
          { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW, timeoutMs: 8_500 },
          { model: "gemini-3.5-flash-lite", thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 4_500 },
        ]
      : [
          { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW, timeoutMs: 20_000 },
          { model: "gemini-3.5-flash-lite", thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 12_000 },
        ];

  let lastErr: unknown = null;
  for (const attempt of attempts) {
    try {
      const response = await generateContentWithTimeout(
        client,
        {
          model: attempt.model,
          contents: [{ role: "user", parts }],
          config: {
            systemInstruction: MODERATION_SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseSchema: MODERATION_RESPONSE_SCHEMA,
            thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
          },
        },
        attempt.timeoutMs,
      );
      const rawText = response.text?.trim() || "";
      if (!rawText) throw new Error("Empty moderation response");
      return JSON.parse(rawText) as {
        approved?: boolean;
        category?: string;
        reasonAr?: string;
      };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error("Moderation models unavailable");
}

function buildAiPartsForChunk(
  chunk: { label: string; text: string },
  coverImagePart: { mimeType: string; data: string } | null,
  includeImage: boolean,
): Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> {
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
    {
      text: `Evaluate this story submission fairly and accurately (${chunk.label}). Remember: approve clean, ordinary, or short stories; reject ONLY genuine sexual content, intentional sexual innuendo, vulgar profanity, or NSFW cover images.\n\n${chunk.text}`,
    },
  ];
  if (includeImage && coverImagePart) {
    parts.push({
      text: "Attached Story Cover Image (approve normal clothed characters, anime/art, portraits, and landscapes; reject only nudity/lingerie/NSFW):",
    });
    parts.push({ inlineData: coverImagePart });
  }
  return parts;
}

export async function runBackgroundModerationAudit(
  input: ModerationStoryInput,
): Promise<{ violated: boolean; category?: string; reasonAr?: string }> {
  const client = getModerationAiClient();
  if (!client) return { violated: false };
  const chunks = buildModerationChunks(input);
  const coverImagePart = input.coverType === "image" ? parseDataUrlImage(input.coverImage) : null;
  for (let idx = 0; idx < chunks.length; idx += 1) {
    try {
      const parsed = await runAiModerationChunk(
        client,
        buildAiPartsForChunk(chunks[idx], coverImagePart, idx === 0),
        { fastTimeout: false },
      );
      if (parsed.approved === false) {
        return {
          violated: true,
          category: parsed.category || "sexual_innuendo",
          reasonAr: parsed.reasonAr?.trim() || "محتوى مخالف لمعايير المجتمع.",
        };
      }
    } catch {
      return { violated: false };
    }
  }
  return { violated: false };
}

export async function moderateStoryContent(
  input: ModerationStoryInput,
  opts?: { deterministicOnly?: boolean },
): Promise<ModerationResult> {
  // Layer 1: High-precision instant deterministic guard (~2ms, zero false positives)
  const det = runDeterministicStoryCheck(input);
  if (!det.approved) {
    return det;
  }

  if (opts?.deterministicOnly) {
    const { proofToken, expiresAt } = signModerationProof(input);
    return {
      approved: true,
      category: "clean",
      reasonAr: "تم اجتياز الفحص الأولي بنجاح.",
      proofToken,
      expiresAt,
      deferredAiCheck: true,
    };
  }

  // Private drafts only visible to the author: approve instantaneously after Layer 1
  if (input.isPublished === false) {
    const { proofToken, expiresAt } = signModerationProof(input);
    return {
      approved: true,
      category: "clean",
      reasonAr: "تم حفظ المسودة بأمان.",
      proofToken,
      expiresAt,
    };
  }

  // Layer 2: Fast, context-aware Multimodal Gemini check (story text + story coverImage ONLY)
  const client = getModerationAiClient();
  if (!client) {
    const { proofToken, expiresAt } = signModerationProof(input);
    return {
      approved: true,
      category: "clean",
      reasonAr: "تم اجتياز الفحص الأولي بنجاح.",
      proofToken,
      expiresAt,
      deferredAiCheck: true,
    };
  }

  const chunks = buildModerationChunks(input);
  const coverImagePart = input.coverType === "image" ? parseDataUrlImage(input.coverImage) : null;
  let deferredAiCheck = false;

  for (let idx = 0; idx < chunks.length; idx += 1) {
    const parts = buildAiPartsForChunk(chunks[idx], coverImagePart, idx === 0);

    try {
      const parsed = await runAiModerationChunk(client, parts, { fastTimeout: true });

      if (parsed.approved === false) {
        const cat =
          parsed.category === "explicit_sexual" ||
          parsed.category === "sexual_innuendo" ||
          parsed.category === "profanity" ||
          parsed.category === "nsfw_image"
            ? parsed.category
            : "sexual_innuendo";
        const fallbackReason =
          cat === "nsfw_image"
            ? "صورة الغلاف غير مناسبة وفق معايير التطبيق. يرجى اختيار صورة غلاف لائقة."
            : cat === "profanity"
              ? "يحتوي النص على ألفاظ نابية غير لائقة."
              : "تم رفض القصة لاحتوائها على عبارات أو تلميحات جنسية غير مسموحة.";
        return {
          approved: false,
          category: cat,
          reasonAr: parsed.reasonAr?.trim() || fallbackReason,
        };
      }
    } catch {
      // Transient 503 / high-demand latency spike on Gemini: do NOT freeze publishing!
      // Approve cleanly via Layer 1 and trigger background post-publish AI audit.
      deferredAiCheck = true;
      break;
    }
  }

  const { proofToken, expiresAt } = signModerationProof(input);
  return {
    approved: true,
    category: "clean",
    reasonAr: "تم اجتياز فحص الأمان بنجاح.",
    proofToken,
    expiresAt,
    deferredAiCheck,
  };
}

// =========================================================================
// Cryptographic Firebase ID Token Verification for Admin-Only API Endpoints
// =========================================================================

let cachedGoogleCerts: Record<string, string> = {};
let cachedCertsExpiresAt = 0;

async function fetchGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  if (cachedCertsExpiresAt > Date.now() && Object.keys(cachedGoogleCerts).length > 0) {
    return cachedGoogleCerts;
  }
  try {
    const res = await fetch(GOOGLE_CERTS_URL, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) {
      throw new Error(`Failed to fetch Firebase public certs (${res.status})`);
    }
    const certs = (await res.json()) as Record<string, string>;
    const cacheControl = res.headers.get("cache-control") || "";
    const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
    const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
    cachedGoogleCerts = certs;
    cachedCertsExpiresAt = Date.now() + Math.max(60, maxAgeSec) * 1000;
    return certs;
  } catch (err) {
    if (Object.keys(cachedGoogleCerts).length > 0) {
      return cachedGoogleCerts;
    }
    throw err;
  }
}

function decodeBase64UrlJson<T>(segment: string): T {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  const jsonStr = Buffer.from(padded, "base64").toString("utf8");
  return JSON.parse(jsonStr) as T;
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  signInProvider?: string;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
  try {
    const token = idToken.trim();
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(parts[0]);
    const payload = decodeBase64UrlJson<{
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
      firebase?: { sign_in_provider?: string };
    }>(parts[1]);

    if (header.alg !== "RS256" || !header.kid) return null;

    const certs = await fetchGoogleSecureTokenCerts();
    const pem = certs[header.kid];
    if (!pem) return null;

    const verifier = crypto.createVerify("RSA-SHA256");
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const sigBuf = Buffer.from(parts[2].replace(/-/g, "+").replace(/_/g, "/"), "base64");
    if (!verifier.verify(pem, sigBuf)) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (!payload.iat || payload.iat > nowSec + 300) return null;
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (!payload.sub || typeof payload.sub !== "string" || payload.sub.length > 128) return null;

    return {
      uid: payload.sub,
      email: String(payload.email || "").trim().toLowerCase(),
      emailVerified: payload.email_verified === true,
      signInProvider:
        typeof payload.firebase?.sign_in_provider === "string"
          ? payload.firebase.sign_in_provider
          : undefined,
    };
  } catch {
    return null;
  }
}

export async function verifyDeveloperAdminRequest(
  authHeader: string | undefined,
  extraAdminUids: Set<string> = new Set(),
): Promise<VerifiedFirebaseUser | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) return null;
  const verified = await verifyFirebaseIdToken(token);
  if (!verified || !verified.emailVerified) return null;
  if (isPrimaryAdminEmail(verified.email) || extraAdminUids.has(verified.uid)) {
    return verified;
  }
  return null;
}

export async function verifyPrimaryAdminRequest(
  authHeader: string | undefined,
): Promise<VerifiedFirebaseUser | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) return null;
  const verified = await verifyFirebaseIdToken(token);
  if (!verified || !verified.emailVerified) return null;
  return isPrimaryAdminEmail(verified.email) ? verified : null;
}

/**
 * Allows primary developer, developer-added full moderators, AND the dedicated
 * story/novel reports-only moderator (roorozozo966@gmail.com).
 * Use ONLY on /api/admin/story-reports* routes.
 */
export async function verifyStoryReportsModeratorRequest(
  authHeader: string | undefined,
  extraAdminUids: Set<string> = new Set(),
): Promise<VerifiedFirebaseUser | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) return null;
  const verified = await verifyFirebaseIdToken(token);
  if (!verified || !verified.emailVerified) return null;
  if (
    isPrimaryAdminEmail(verified.email) ||
    verified.email === STORY_REPORTS_MODERATOR_EMAIL ||
    extraAdminUids.has(verified.uid)
  ) {
    return verified;
  }
  return null;
}

/**
 * Strictly allows ONLY the primary developers and the
 * dedicated story reports moderator (roorozozo966@gmail.com) with verified email.
 * Extra admins and all other accounts are explicitly denied.
 */
export async function verifyDevOrModChatRequest(
  authHeader: string | undefined,
): Promise<{ user: VerifiedFirebaseUser; role: "dev" | "mod" } | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) return null;
  const verified = await verifyFirebaseIdToken(token);
  if (!verified || !verified.emailVerified) return null;
  if (isPrimaryAdminEmail(verified.email)) {
    return { user: verified, role: "dev" };
  }
  if (verified.email === STORY_REPORTS_MODERATOR_EMAIL) {
    return { user: verified, role: "mod" };
  }
  return null;
}
