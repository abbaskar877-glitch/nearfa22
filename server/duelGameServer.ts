import crypto from "node:crypto";
import type http from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import type {
  BotDifficulty,
  DuelClientMessage,
  DuelClientQuestion,
  DuelDifficulty,
  DuelHintPayload,
  DuelMatchPairLeftItem,
  DuelMatchPairRightItem,
  DuelMatchPhase,
  DuelMode,
  DuelPace,
  DuelPlayerSummary,
  DuelRoundHistoryItem,
  DuelRoundPlayerResult,
  DuelRoundReveal,
  DuelRoundType,
  DuelServerMessage,
} from "../src/lib/duelTypes.ts";
import { isBritishLang } from "./britishEnglish.ts";
import { getClientIpAddress, isAllowedWsOrigin } from "./security.ts";
import {
  getLocalizedWords,
  isTargetForeignLang,
  normalizeTargetLang,
  translateUniqueStrings,
} from "./targetLangService.ts";

export interface WordTuple extends Array<string | number> {
  0: string;
  1: string;
  2: string;
  3: number;
}

export interface SentenceRecord {
  id: number;
  text: string;
  meaning: string;
  pron: string;
  level: number;
}

export interface DuelDataSource {
  rawWords: WordTuple[];
  britishWordsCache: WordTuple[];
  rawSentences: SentenceRecord[];
  britishSentencesCache: SentenceRecord[];
}

interface InternalQuestion {
  roundIndex: number;
  type: DuelRoundType;
  clientQuestion: DuelClientQuestion;
  targetText: string;
  meaningAr: string;
  pron?: string;
  speechText: string;
  correctDisplay: string;
  correctIndex?: number;
  expectedLetters?: string[];
  expectedTokens?: string[];
  spacelessTokens?: boolean;
  options?: string[];
  pairSolution?: Map<string, string>;
}

interface PlayerAnswerRecord {
  answered: boolean;
  isCorrect: boolean;
  isPartial?: boolean;
  usedDouble?: boolean;
  submittedDisplay: string;
  pointsEarned: number;
  speedBonus: number;
  streakBonus: number;
  elapsedMs: number | null;
}

interface RoomPlayer {
  playerId: string;
  name: string;
  avatarUrl?: string;
  isBot: boolean;
  ws: WebSocket | null;
  connected: boolean;
  score: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  hintsRemaining: number;
  doublesRemaining: number;
  answeredThisRound: boolean;
  disconnectTimer: ReturnType<typeof setTimeout> | null;
}

interface DuelRoom {
  roomId: string;
  roomCode?: string;
  mode: DuelMode;
  lang: string;
  difficulty: DuelDifficulty;
  pace: DuelPace;
  botDifficulty?: BotDifficulty;
  phase: DuelMatchPhase;
  players: [RoomPlayer] | [RoomPlayer, RoomPlayer];
  deck: InternalQuestion[];
  roundIndex: number;
  roundStartedAt: number;
  roundEndsAt: number;
  roundDurationMs: number;
  roundAnswers: Map<string, PlayerAnswerRecord>;
  rematchVotes: Set<string>;
  roundTimer: ReturnType<typeof setTimeout> | null;
  revealTimer: ReturnType<typeof setTimeout> | null;
  countdownTimer: ReturnType<typeof setInterval> | null;
  botTimer: ReturnType<typeof setTimeout> | null;
  createdAt: number;
  closed: boolean;
}

interface QueueTicket {
  playerId: string;
  name: string;
  avatarUrl?: string;
  lang: string;
  difficulty: DuelDifficulty;
  pace: DuelPace;
  ws: WebSocket;
  joinedAt: number;
}

const TOTAL_ROUNDS = 8;
const REVEAL_PAUSE_MS = 2_900;
const RECONNECT_GRACE_MS = 18_000;

const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const BOT_PROFILES: Record<
  BotDifficulty,
  { name: string; accuracy: number; minMs: number; maxMs: number }
> = {
  easy: { name: "رفيق هادئ · ني", accuracy: 0.62, minMs: 6500, maxMs: 13500 },
  medium: { name: "خصم متوازن · نا", accuracy: 0.78, minMs: 4200, maxMs: 9200 },
  hard: { name: "متحدي محترف · طارق", accuracy: 0.9, minMs: 2500, maxMs: 6000 },
};

const roomsById = new Map<string, DuelRoom>();
const roomsByCode = new Map<string, DuelRoom>();
const roomRoundResults = new WeakMap<DuelRoom, DuelRoundReveal[]>();
const socketSession = new WeakMap<
  WebSocket,
  { roomId?: string; playerId?: string; queueLang?: string }
>();
const randomQueues = new Map<string, QueueTicket[]>();

function getRoundDurationMs(type: DuelRoundType, pace: DuelPace): number {
  if (pace === "fast") {
    return type === "word_choice" || type === "context_blank" ? 16_000 : 21_000;
  }
  return type === "word_choice" || type === "context_blank" ? 30_000 : 38_000;
}

function sendToWs(ws: WebSocket | null, payload: DuelServerMessage): void {
  if (!ws || ws.readyState !== ws.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // ignore transient send errors
  }
}

function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
    }
    if (!roomsByCode.has(code)) return code;
  }
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}

function levelMatchesDifficulty(level: number, difficulty: DuelDifficulty): boolean {
  if (difficulty === "beginner") return level <= 1;
  if (difficulty === "intermediate") return level === 2 || level === 3;
  if (difficulty === "advanced") return level >= 4;
  return true;
}

function normalizeAnswerText(text: string): string {
  return text
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:"'«»()\[\]{}؟،。！？、]+/g, "")
    .replace(/\s+/g, " ");
}

function isUnicodeLetter(ch: string): boolean {
  return /\p{L}/u.test(ch);
}

function stripOuterPunctuation(token: string): string {
  return token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

function tokenizeSentence(sentence: string, lang: string): {
  tokens: string[];
  spaceless: boolean;
} {
  const clean = sentence.trim().replace(/[.!?؟。！？]+$/g, "").trim();
  const spaceParts = clean
    .split(/\s+/)
    .map(stripOuterPunctuation)
    .filter((t) => t.length > 0);

  if (spaceParts.length >= 3) {
    return { tokens: spaceParts, spaceless: false };
  }

  if (lang === "zh" || lang === "ja" || lang === "yue" || lang === "th" || lang === "my" || lang === "km") {
    if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
      const Seg = Intl.Segmenter as unknown as new (
        locale: string,
        opts: { granularity: string },
      ) => { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> };
      const locale = lang === "zh" ? "zh-CN" : lang === "yue" ? "zh-HK" : lang;
      const segs = [...new Seg(locale, { granularity: "word" }).segment(clean)]
        .filter((s) => s.isWordLike)
        .map((s) => s.segment.trim())
        .filter(Boolean);
      if (segs.length >= 3 && segs.length <= 7) {
        return { tokens: segs, spaceless: true };
      }
    }
    const chars = [...clean].filter((c) => /\p{L}|\p{N}/u.test(c));
    if (chars.length >= 3 && chars.length <= 7) {
      return { tokens: chars, spaceless: true };
    }
    if (chars.length > 7) {
      const chunks: string[] = [];
      for (let i = 0; i < chars.length; i += 2) {
        chunks.push(chars.slice(i, i + 2).join(""));
      }
      if (chunks.length >= 3 && chunks.length <= 7) {
        return { tokens: chunks, spaceless: true };
      }
    }
  }

  return { tokens: spaceParts, spaceless: false };
}

function collectAlphabetPool(words: WordTuple[], lang: string): string[] {
  const chars = new Set<string>();
  for (const w of words.slice(0, 400)) {
    for (const ch of [...String(w[0])]) {
      if (isUnicodeLetter(ch)) {
        chars.add(ch.toLowerCase());
      }
    }
    if (chars.size >= 36) break;
  }
  if (chars.size >= 8) return Array.from(chars);
  if (lang === "fa" || lang === "ur" || lang === "ps" || lang === "ar") {
    return ["ا", "ب", "پ", "ت", "د", "ر", "س", "ش", "ک", "گ", "ل", "م", "ن", "و", "ه", "ی"];
  }
  if (lang === "uk" || lang === "ru" || lang === "kk" || lang === "sr" || lang === "bg") {
    return ["а", "е", "и", "о", "у", "к", "л", "м", "н", "п", "р", "с", "т", "в", "д", "з"];
  }
  if (lang === "el") {
    return ["α", "ε", "ι", "ο", "υ", "η", "ω", "κ", "λ", "μ", "ν", "π", "ρ", "σ", "τ", "φ"];
  }
  if (lang === "hi" || lang === "mr" || lang === "ne") {
    return ["अ", "आ", "इ", "उ", "क", "ख", "ग", "च", "ज", "त", "द", "न", "प", "ब", "म", "र", "ल", "स", "ह"];
  }
  if (lang === "bn") {
    return ["অ", "আ", "ই", "উ", "ক", "গ", "চ", "জ", "ত", "দ", "ন", "প", "ব", "ম", "র", "ল", "স", "হ"];
  }
  if (lang === "gu") {
    return ["અ", "આ", "ઇ", "ઉ", "ક", "ખ", "ગ", "ચ", "જ", "ત", "દ", "ન", "પ", "બ", "મ", "ર", "લ", "વ", "સ"];
  }
  if (lang === "kn") {
    return ["ಅ", "ಆ", "ಇ", "ಉ", "ಕ", "ಗ", "ಚ", "ಜ", "ತ", "ದ", "ನ", "ಪ", "ಬ", "ಮ", "ಯ", "ರ", "ಲ", "ವ", "ಸ"];
  }
  if (lang === "ml") {
    return ["അ", "ആ", "ഇ", "ഉ", "ക", "ഗ", "ച", "ജ", "ത", "ദ", "ന", "പ", "ബ", "മ", "യ", "ര", "ല", "വ", "സ"];
  }
  if (lang === "si") {
    return ["අ", "ආ", "ඉ", "උ", "ක", "ග", "ච", "ජ", "ත", "ද", "න", "ප", "බ", "ම", "ය", "ර", "ල", "ව", "ස"];
  }
  if (lang === "my") {
    return ["က", "ခ", "ဂ", "င", "စ", "ဆ", "ည", "တ", "ထ", "ဒ", "န", "ပ", "ဖ", "ဗ", "မ", "ယ", "ရ", "လ", "ဝ", "သ"];
  }
  if (lang === "km") {
    return ["ក", "ខ", "គ", "ង", "ច", "ឆ", "ជ", "ញ", "ដ", "ត", "ថ", "ទ", "ន", "ប", "ផ", "ព", "ម", "យ", "រ", "ល", "ស"];
  }
  if (lang === "th") {
    return ["ก", "ข", "ค", "ง", "จ", "ช", "ด", "ต", "น", "บ", "ป", "พ", "ม", "ย", "ร", "ล", "ว", "ส", "ห", "อ"];
  }
  if (lang === "ta") {
    return ["அ", "ஆ", "இ", "உ", "க", "ச", "ட", "த", "ந", "ப", "ம", "ய", "ர", "ல", "வ", "ழ"];
  }
  if (lang === "te") {
    return ["అ", "ఆ", "ఇ", "ఉ", "క", "గ", "చ", "జ", "త", "ద", "న", "ప", "బ", "మ", "య", "ర", "ల", "వ", "స"];
  }
  if (lang === "ka") {
    return ["ა", "ბ", "გ", "დ", "ე", "ვ", "ზ", "თ", "ი", "კ", "ლ", "მ", "ნ", "ო", "რ", "ს", "ტ", "შ", "ხ"];
  }
  if (lang === "am") {
    return ["ሀ", "ለ", "መ", "ሰ", "ረ", "ቀ", "በ", "ተ", "ነ", "አ", "ከ", "ወ", "ዘ", "ደ", "ገ", "ፈ"];
  }
  if (lang === "yue") {
    return ["你", "好", "多", "謝", "唔", "係", "我", "佢", "哋", "飲", "食", "去", "睇", "講", "做", "水"];
  }
  return ["a", "e", "i", "o", "u", "r", "s", "t", "l", "n", "m", "d", "c", "p", "b"];
}

function pickDistinct<T>(pool: T[], count: number, exclude: (item: T) => boolean): T[] {
  const out: T[] = [];
  for (const item of shuffleArray(pool)) {
    if (exclude(item)) continue;
    out.push(item);
    if (out.length >= count) break;
  }
  return out;
}

async function loadLanguagePools(
  dataSource: DuelDataSource,
  rawLang: string,
  difficulty: DuelDifficulty,
): Promise<{ lang: string; words: WordTuple[]; sentences: SentenceRecord[] }> {
  const lang = normalizeTargetLang(rawLang);

  if (isTargetForeignLang(lang)) {
    const localizedWords = await getLocalizedWords(dataSource.rawWords, lang);
    let filteredWords = localizedWords.filter(
      (w) =>
        levelMatchesDifficulty(Number(w[3]), difficulty) &&
        String(w[0]).trim().length >= 2 &&
        String(w[2]).trim().length >= 2,
    );
    if (filteredWords.length < 40) {
      filteredWords = localizedWords.filter(
        (w) => String(w[0]).trim().length >= 2 && String(w[2]).trim().length >= 2,
      );
    }

    let baseSentPool = dataSource.rawSentences.filter(
      (s) =>
        levelMatchesDifficulty(s.level, difficulty) &&
        s.text.length >= 10 &&
        s.text.length <= 60 &&
        s.meaning.trim().length >= 3,
    );
    if (baseSentPool.length < 20) {
      baseSentPool = dataSource.rawSentences.filter(
        (s) => s.text.length >= 10 && s.text.length <= 60 && s.meaning.trim().length >= 3,
      );
    }

    const sampleSentences = shuffleArray(baseSentPool).slice(0, 18);
    const translated = await translateUniqueStrings(
      sampleSentences.map((s) => s.text),
      lang,
      { chunkSize: 18, concurrency: 2 },
    );
    const localizedSentences: SentenceRecord[] = sampleSentences.map((s) => {
      const pair = translated.get(s.text);
      return {
        ...s,
        text: pair?.text?.trim() || s.text,
        pron: pair?.pron?.trim() || s.pron,
      };
    });

    return { lang, words: filteredWords, sentences: localizedSentences };
  }

  const allWords = isBritishLang(lang)
    ? dataSource.britishWordsCache
    : dataSource.rawWords;
  const allSentences = isBritishLang(lang)
    ? dataSource.britishSentencesCache
    : dataSource.rawSentences;

  let words = allWords.filter(
    (w) =>
      levelMatchesDifficulty(Number(w[3]), difficulty) &&
      String(w[0]).trim().length >= 3 &&
      String(w[0]).trim().length <= 14 &&
      String(w[2]).trim().length >= 2,
  );
  if (words.length < 60) {
    words = allWords.filter(
      (w) => String(w[0]).trim().length >= 3 && String(w[2]).trim().length >= 2,
    );
  }

  let sentences = allSentences.filter(
    (s) =>
      levelMatchesDifficulty(s.level, difficulty) &&
      s.text.length >= 12 &&
      s.text.length <= 62 &&
      s.meaning.trim().length >= 3,
  );
  if (sentences.length < 25) {
    sentences = allSentences.filter(
      (s) => s.text.length >= 12 && s.text.length <= 62 && s.meaning.trim().length >= 3,
    );
  }

  return {
    lang,
    words: shuffleArray(words).slice(0, 320),
    sentences: shuffleArray(sentences).slice(0, 60),
  };
}

function buildMatchPairsRound(
  roundIndex: number,
  pickedWords: WordTuple[],
): InternalQuestion | null {
  if (pickedWords.length < 4) return null;
  const four = pickedWords.slice(0, 4);

  const leftItems: DuelMatchPairLeftItem[] = four.map((w, idx) => ({
    id: `L${idx}`,
    text: String(w[0]).trim(),
    pron: String(w[1] ?? "").trim() || undefined,
  }));

  const rawRight = four.map((w, idx) => ({
    id: `R${idx}`,
    leftId: `L${idx}`,
    text: String(w[2]).trim(),
  }));

  let shuffledRight = shuffleArray(rawRight);
  // Ensure right column isn't identically aligned to left column
  if (shuffledRight.every((item, idx) => item.leftId === `L${idx}`)) {
    [shuffledRight[0], shuffledRight[1]] = [shuffledRight[1], shuffledRight[0]];
  }

  const pairSolution = new Map<string, string>();
  for (const r of shuffledRight) {
    pairSolution.set(r.leftId, r.id);
  }

  const rightItems: DuelMatchPairRightItem[] = shuffledRight.map((r) => ({
    id: r.id,
    text: r.text,
  }));

  const leadTarget = leftItems[0].text;
  const summaryLines = four.map((w) => `${String(w[0]).trim()} (${String(w[2]).trim()})`);

  return {
    roundIndex,
    type: "match_pairs",
    targetText: summaryLines.slice(0, 2).join(" · "),
    meaningAr: four.map((w) => String(w[2]).trim()).join(" · "),
    speechText: leadTarget,
    correctDisplay: summaryLines.join(" | "),
    pairSolution,
    clientQuestion: {
      type: "match_pairs",
      roundIndex,
      totalRounds: TOTAL_ROUNDS,
      leftItems,
      rightItems,
      speechText: leadTarget,
    },
  };
}

function buildWordChoiceRound(
  roundIndex: number,
  word: WordTuple,
  wordPool: WordTuple[],
  reverse: boolean,
): InternalQuestion {
  const target = String(word[0]).trim();
  const pron = String(word[1] ?? "").trim();
  const meaningAr = String(word[2]).trim();

  if (!reverse) {
    const distractors = pickDistinct(
      wordPool,
      3,
      (cand) =>
        normalizeAnswerText(String(cand[2])) === normalizeAnswerText(meaningAr) ||
        normalizeAnswerText(String(cand[0])) === normalizeAnswerText(target),
    ).map((d) => String(d[2]).trim());

    const options = shuffleArray([meaningAr, ...distractors]);
    const correctIndex = options.indexOf(meaningAr);
    return {
      roundIndex,
      type: "word_choice",
      targetText: target,
      meaningAr,
      pron,
      speechText: target,
      correctDisplay: meaningAr,
      correctIndex,
      options,
      clientQuestion: {
        type: "word_choice",
        roundIndex,
        totalRounds: TOTAL_ROUNDS,
        direction: "target_to_ar",
        promptText: target,
        promptSub: pron && pron !== target ? pron : undefined,
        options,
        speechText: target,
      },
    };
  }

  const distractors = pickDistinct(
    wordPool,
    3,
    (cand) =>
      normalizeAnswerText(String(cand[0])) === normalizeAnswerText(target) ||
      normalizeAnswerText(String(cand[2])) === normalizeAnswerText(meaningAr),
  ).map((d) => String(d[0]).trim());

  const options = shuffleArray([target, ...distractors]);
  const correctIndex = options.indexOf(target);
  return {
    roundIndex,
    type: "word_choice",
    targetText: target,
    meaningAr,
    pron,
    speechText: target,
    correctDisplay: target,
    correctIndex,
    options,
    clientQuestion: {
      type: "word_choice",
      roundIndex,
      totalRounds: TOTAL_ROUNDS,
      direction: "ar_to_target",
      promptText: meaningAr,
      options,
      speechText: target,
    },
  };
}

function buildMissingLettersRound(
  roundIndex: number,
  word: WordTuple,
  alphabet: string[],
): InternalQuestion | null {
  const rawTarget = String(word[0]).trim();
  const pron = String(word[1] ?? "").trim();
  const meaningAr = String(word[2]).trim();
  const chars = [...rawTarget];

  const letterPositions: number[] = [];
  for (let i = 0; i < chars.length; i++) {
    if (isUnicodeLetter(chars[i])) letterPositions.push(i);
  }
  if (letterPositions.length < 3 || letterPositions.length > 11) {
    return null;
  }

  const hideCount = Math.min(4, Math.max(2, Math.floor(letterPositions.length * 0.4)));
  const candidatePositions =
    letterPositions.length > 3 ? letterPositions.slice(1) : letterPositions;
  const blankIndices = shuffleArray(candidatePositions)
    .slice(0, hideCount)
    .sort((a, b) => a - b);

  const blankSet = new Set(blankIndices);
  const pattern: (string | null)[] = chars.map((ch, idx) => (blankSet.has(idx) ? null : ch));
  const expectedLetters = blankIndices.map((idx) => chars[idx]);
  const expectedLower = new Set(expectedLetters.map((c) => c.toLowerCase()));

  const distractorCount = Math.min(4, Math.max(2, 6 - expectedLetters.length));
  const distractors = pickDistinct(
    alphabet,
    distractorCount,
    (ch) => expectedLower.has(ch.toLowerCase()),
  );

  const firstExpected = expectedLetters[0] || "a";
  const isUpper =
    firstExpected !== firstExpected.toLowerCase() &&
    firstExpected === firstExpected.toUpperCase();
  const normalizedExpected = expectedLetters.map((c) =>
    isUpper ? c.toUpperCase() : c.toLowerCase(),
  );
  const normalizedDistractors = distractors.map((c) =>
    isUpper ? c.toUpperCase() : c.toLowerCase(),
  );
  const letterBank = shuffleArray([...normalizedExpected, ...normalizedDistractors]);

  return {
    roundIndex,
    type: "missing_letters",
    targetText: rawTarget,
    meaningAr,
    pron,
    speechText: rawTarget,
    correctDisplay: rawTarget,
    expectedLetters,
    clientQuestion: {
      type: "missing_letters",
      roundIndex,
      totalRounds: TOTAL_ROUNDS,
      promptMeaningAr: meaningAr,
      promptPron: pron && pron !== rawTarget ? pron : undefined,
      pattern,
      blankIndices,
      letterBank,
      speechText: rawTarget,
    },
  };
}

function buildWordOrderRound(
  roundIndex: number,
  sentence: SentenceRecord,
  lang: string,
): InternalQuestion | null {
  const { tokens, spaceless } = tokenizeSentence(sentence.text, lang);
  if (tokens.length < 3 || tokens.length > 7) {
    return null;
  }

  let scrambled = shuffleArray(tokens);
  for (let attempt = 0; attempt < 8; attempt++) {
    if (scrambled.join("|") !== tokens.join("|")) break;
    scrambled = shuffleArray(tokens);
  }
  if (scrambled.join("|") === tokens.join("|") && scrambled.length >= 2) {
    [scrambled[0], scrambled[scrambled.length - 1]] = [
      scrambled[scrambled.length - 1],
      scrambled[0],
    ];
  }

  return {
    roundIndex,
    type: "word_order",
    targetText: sentence.text,
    meaningAr: sentence.meaning,
    pron: sentence.pron,
    speechText: sentence.text,
    correctDisplay: tokens.join(spaceless ? "" : " "),
    expectedTokens: tokens,
    spacelessTokens: spaceless,
    clientQuestion: {
      type: "word_order",
      roundIndex,
      totalRounds: TOTAL_ROUNDS,
      promptMeaningAr: sentence.meaning,
      promptPron: sentence.pron && sentence.pron !== sentence.text ? sentence.pron : undefined,
      scrambledTokens: scrambled,
      tokenCount: tokens.length,
      speechText: sentence.text,
    },
  };
}

function buildContextBlankRound(
  roundIndex: number,
  sentence: SentenceRecord,
  wordPool: WordTuple[],
  lang: string,
): InternalQuestion | null {
  const { tokens, spaceless } = tokenizeSentence(sentence.text, lang);
  if (spaceless || tokens.length < 4 || tokens.length > 9) {
    return null;
  }

  const eligible = tokens
    .map((tok, idx) => ({ tok, idx }))
    .filter(
      ({ tok }) =>
        tok.length >= 3 &&
        /^[\p{L}']+$/u.test(tok) &&
        tokens.filter((t) => t.toLowerCase() === tok.toLowerCase()).length === 1,
    );
  if (!eligible.length) return null;

  const chosen = eligible[Math.floor(Math.random() * eligible.length)];
  const answerToken = chosen.tok;
  const blanked = [...tokens];
  blanked[chosen.idx] = "_____";
  const sentenceWithBlank = blanked.join(" ");

  const distractors = pickDistinct(
    wordPool,
    3,
    (w) => {
      const candidate = String(w[0]).trim();
      return (
        candidate.includes(" ") ||
        candidate.length < 2 ||
        normalizeAnswerText(candidate) === normalizeAnswerText(answerToken)
      );
    },
  ).map((w) => String(w[0]).trim());

  if (distractors.length < 3) return null;

  const options = shuffleArray([answerToken, ...distractors]);
  const correctIndex = options.indexOf(answerToken);

  return {
    roundIndex,
    type: "context_blank",
    targetText: sentence.text,
    meaningAr: sentence.meaning,
    pron: sentence.pron,
    speechText: sentence.text,
    correctDisplay: answerToken,
    correctIndex,
    options,
    clientQuestion: {
      type: "context_blank",
      roundIndex,
      totalRounds: TOTAL_ROUNDS,
      sentenceWithBlank,
      promptMeaningAr: sentence.meaning,
      options,
      speechText: sentence.text,
    },
  };
}

async function buildDuelDeck(
  dataSource: DuelDataSource,
  rawLang: string,
  difficulty: DuelDifficulty,
): Promise<{ lang: string; deck: InternalQuestion[] }> {
  const { lang, words, sentences } = await loadLanguagePools(
    dataSource,
    rawLang,
    difficulty,
  );
  const alphabet = collectAlphabetPool(words, lang);
  const shuffledWords = shuffleArray(words);
  const shuffledSentences = shuffleArray(sentences);

  const usedWords = new Set<string>();
  const usedMeanings = new Set<string>();
  const usedSentences = new Set<string>();
  let wordCursor = 0;
  let sentenceCursor = 0;

  const nextWord = (minChars = 2, maxChars = 14): WordTuple => {
    for (let pass = 0; pass < shuffledWords.length; pass++) {
      const w = shuffledWords[(wordCursor + pass) % shuffledWords.length];
      const t = String(w[0]).trim();
      const m = String(w[2]).trim();
      const key = normalizeAnswerText(t);
      const mKey = normalizeAnswerText(m);
      const len = [...t].length;
      if (!usedWords.has(key) && !usedMeanings.has(mKey) && len >= minChars && len <= maxChars) {
        usedWords.add(key);
        usedMeanings.add(mKey);
        wordCursor = (wordCursor + pass + 1) % shuffledWords.length;
        return w;
      }
    }
    const fallback = shuffledWords[wordCursor % shuffledWords.length] || ["hello", "", "مرحباً", 0];
    wordCursor++;
    return fallback;
  };

  const nextSentenceCandidates = (): SentenceRecord[] => {
    const list: SentenceRecord[] = [];
    for (let i = 0; i < shuffledSentences.length; i++) {
      const s = shuffledSentences[(sentenceCursor + i) % shuffledSentences.length];
      if (!usedSentences.has(s.text)) list.push(s);
    }
    return list;
  };

  const schedule: DuelRoundType[] = [
    "match_pairs",
    "missing_letters",
    "word_order",
    "context_blank",
    "match_pairs",
    "word_choice",
    "missing_letters",
    "word_order",
  ];

  const deck: InternalQuestion[] = [];

  for (let idx = 0; idx < TOTAL_ROUNDS; idx++) {
    const desired = schedule[idx];
    let q: InternalQuestion | null = null;

    if (desired === "match_pairs") {
      const four: WordTuple[] = [];
      for (let k = 0; k < 4; k++) {
        four.push(nextWord(2, 13));
      }
      q = buildMatchPairsRound(idx, four);
    } else if (desired === "missing_letters") {
      for (let attempt = 0; attempt < 15; attempt++) {
        const w = nextWord(3, 10);
        q = buildMissingLettersRound(idx, w, alphabet);
        if (q) break;
      }
    } else if (desired === "word_order") {
      for (const s of nextSentenceCandidates()) {
        q = buildWordOrderRound(idx, s, lang);
        if (q) {
          usedSentences.add(s.text);
          sentenceCursor++;
          break;
        }
      }
    } else if (desired === "context_blank") {
      for (const s of nextSentenceCandidates()) {
        q = buildContextBlankRound(idx, s, shuffledWords, lang);
        if (q) {
          usedSentences.add(s.text);
          sentenceCursor++;
          break;
        }
      }
    }

    if (!q) {
      const w = nextWord(2, 14);
      q = buildWordChoiceRound(idx, w, shuffledWords, idx % 2 === 1);
    }

    deck.push(q);
  }

  return { lang, deck };
}

function toPlayerSummaries(room: DuelRoom): DuelPlayerSummary[] {
  return room.players.map((p) => ({
    playerId: p.playerId,
    name: p.name,
    avatarUrl: p.avatarUrl,
    isBot: p.isBot,
    score: p.score,
    streak: p.streak,
    bestStreak: p.bestStreak,
    correctCount: p.correctCount,
    hintsRemaining: p.hintsRemaining,
    doublesRemaining: p.doublesRemaining,
    connected: p.connected,
    answeredThisRound: p.answeredThisRound,
  }));
}

function broadcastRoom(room: DuelRoom, payload: DuelServerMessage): void {
  for (const p of room.players) {
    if (!p.isBot && p.ws) {
      sendToWs(p.ws, payload);
    }
  }
}

function clearRoomTimers(room: DuelRoom): void {
  if (room.roundTimer) {
    clearTimeout(room.roundTimer);
    room.roundTimer = null;
  }
  if (room.revealTimer) {
    clearTimeout(room.revealTimer);
    room.revealTimer = null;
  }
  if (room.countdownTimer) {
    clearInterval(room.countdownTimer);
    room.countdownTimer = null;
  }
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  for (const p of room.players) {
    if (p.disconnectTimer) {
      clearTimeout(p.disconnectTimer);
      p.disconnectTimer = null;
    }
  }
}

function cleanupRoom(room: DuelRoom): void {
  if (room.closed) return;
  room.closed = true;
  clearRoomTimers(room);
  roomsById.delete(room.roomId);
  if (room.roomCode) {
    roomsByCode.delete(room.roomCode);
  }
}

function computeWinner(room: DuelRoom, forfeitBy?: string): string | "draw" {
  if (forfeitBy && room.players.length === 2) {
    const other = room.players.find((p) => p.playerId !== forfeitBy);
    if (other) return other.playerId;
  }
  const p1 = room.players[0];
  const p2 = room.players[1];
  if (!p2) return p1.playerId;
  if (p1.score > p2.score) return p1.playerId;
  if (p2.score > p1.score) return p2.playerId;
  if (p1.correctCount > p2.correctCount) return p1.playerId;
  if (p2.correctCount > p1.correctCount) return p2.playerId;
  return "draw";
}

function emitPersonalizedGameOver(room: DuelRoom, forfeitBy?: string): void {
  if (room.closed || room.phase === "game_over") return;
  clearRoomTimers(room);
  room.phase = "game_over";
  room.rematchVotes.clear();

  const winnerId = computeWinner(room, forfeitBy);
  const summaryPlayers = toPlayerSummaries(room);
  const reveals = roomRoundResults.get(room) ?? [];

  for (const viewer of room.players) {
    if (viewer.isBot || !viewer.ws) continue;
    const opponent = room.players.find((p) => p.playerId !== viewer.playerId);
    const history: DuelRoundHistoryItem[] = reveals.map((rev) => {
      const mine = rev.results.find((r) => r.playerId === viewer.playerId);
      const opp = opponent ? rev.results.find((r) => r.playerId === opponent.playerId) : undefined;
      return {
        roundIndex: rev.roundIndex,
        type: rev.type,
        targetText: rev.targetText,
        meaningAr: rev.meaningAr,
        pron: rev.pron,
        speechText: rev.speechText,
        myCorrect: Boolean(mine?.isCorrect),
        opponentCorrect: Boolean(opp?.isCorrect),
        myPoints: mine?.pointsEarned ?? 0,
        opponentPoints: opp?.pointsEarned ?? 0,
      };
    });
    sendToWs(viewer.ws, {
      type: "game_over",
      roomId: room.roomId,
      winnerId,
      forfeitBy,
      players: summaryPlayers,
      history,
    });
  }
}

function revealRound(room: DuelRoom): void {
  if (room.closed || room.phase !== "playing") return;
  if (room.roundTimer) {
    clearTimeout(room.roundTimer);
    room.roundTimer = null;
  }
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }

  room.phase = "round_reveal";
  const q = room.deck[room.roundIndex];

  const results: DuelRoundPlayerResult[] = room.players.map((p) => {
    const ans = room.roundAnswers.get(p.playerId);
    if (!ans || !ans.answered) {
      p.streak = 0;
      return {
        playerId: p.playerId,
        answered: false,
        isCorrect: false,
        submittedDisplay: "انتهى الوقت",
        pointsEarned: 0,
        speedBonus: 0,
        streakBonus: 0,
        elapsedMs: null,
        totalScore: p.score,
        streak: p.streak,
      };
    }
    return {
      playerId: p.playerId,
      answered: true,
      isCorrect: ans.isCorrect,
      isPartial: ans.isPartial,
      usedDouble: ans.usedDouble,
      submittedDisplay: ans.submittedDisplay,
      pointsEarned: ans.pointsEarned,
      speedBonus: ans.speedBonus,
      streakBonus: ans.streakBonus,
      elapsedMs: ans.elapsedMs,
      totalScore: p.score,
      streak: p.streak,
    };
  });

  const reveal: DuelRoundReveal = {
    roundIndex: q.roundIndex,
    type: q.type,
    targetText: q.targetText,
    meaningAr: q.meaningAr,
    pron: q.pron,
    speechText: q.speechText,
    correctDisplay: q.correctDisplay,
    results,
  };

  const list = roomRoundResults.get(room) ?? [];
  list.push(reveal);
  roomRoundResults.set(room, list);

  broadcastRoom(room, {
    type: "round_reveal",
    roomId: room.roomId,
    reveal,
    players: toPlayerSummaries(room),
  });

  room.revealTimer = setTimeout(() => {
    room.revealTimer = null;
    if (room.closed) return;
    if (room.roundIndex + 1 >= room.deck.length) {
      emitPersonalizedGameOver(room);
    } else {
      startRound(room, room.roundIndex + 1);
    }
  }, REVEAL_PAUSE_MS);
}

function applyPlayerAnswer(
  room: DuelRoom,
  player: RoomPlayer,
  roundIndex: number,
  submission: {
    useDouble?: boolean;
    answerIndex?: number;
    letters?: string[];
    tokens?: string[];
    pairMistakes?: number;
    completedPairs?: boolean;
  },
): void {
  if (room.closed || room.phase !== "playing") return;
  if (roundIndex !== room.roundIndex) return;
  if (player.answeredThisRound) return;

  const q = room.deck[roundIndex];
  const now = Date.now();
  const elapsedMs = Math.max(0, Math.min(room.roundDurationMs, now - room.roundStartedAt));

  let isCorrect = false;
  let isPartial = false;
  let baseEarned = 0;
  let submittedDisplay = "—";

  if (q.type === "match_pairs") {
    const completed = Boolean(submission.completedPairs);
    const mistakes = Math.max(0, Number(submission.pairMistakes) || 0);
    isCorrect = completed;
    submittedDisplay = completed ? "تم ربط جميع الأزواج" : "غير مكتمل";
    if (completed) {
      baseEarned = Math.max(70, 115 - mistakes * 8);
    }
  } else if (q.type === "word_choice" || q.type === "context_blank") {
    const idx = typeof submission.answerIndex === "number" ? submission.answerIndex : -1;
    const chosen = q.options?.[idx];
    submittedDisplay = chosen ?? "—";
    isCorrect = idx === q.correctIndex;
    if (isCorrect) baseEarned = 100;
  } else if (q.type === "missing_letters") {
    const rawLetters = Array.isArray(submission.letters) ? submission.letters : [];
    const expected = q.expectedLetters ?? [];
    let matchedSlots = 0;
    if (expected.length > 0 && rawLetters.length === expected.length) {
      for (let i = 0; i < expected.length; i++) {
        if (normalizeAnswerText(String(rawLetters[i] ?? "")) === normalizeAnswerText(expected[i])) {
          matchedSlots += 1;
        }
      }
      isCorrect = matchedSlots === expected.length;
      if (!isCorrect && matchedSlots >= Math.ceil(expected.length / 2)) {
        isPartial = true;
        baseEarned = 45;
      } else if (isCorrect) {
        baseEarned = 110;
      }
    }
    const chars = [...q.targetText];
    const blankIndices =
      q.clientQuestion.type === "missing_letters" ? q.clientQuestion.blankIndices : [];
    blankIndices.forEach((charIdx, pos) => {
      chars[charIdx] = rawLetters[pos] ? String(rawLetters[pos]) : "_";
    });
    submittedDisplay = chars.join("");
  } else if (q.type === "word_order") {
    const rawTokens = Array.isArray(submission.tokens) ? submission.tokens : [];
    const joined = rawTokens.join(q.spacelessTokens ? "" : " ");
    submittedDisplay = joined || "—";
    if (q.spacelessTokens) {
      const normSub = normalizeAnswerText(joined).replace(/\s+/g, "");
      const normExp = normalizeAnswerText((q.expectedTokens ?? []).join("")).replace(/\s+/g, "");
      isCorrect = normSub.length > 0 && normSub === normExp;
    } else {
      const normSub = normalizeAnswerText(rawTokens.join(" "));
      const normExp = normalizeAnswerText((q.expectedTokens ?? []).join(" "));
      isCorrect = normSub.length > 0 && normSub === normExp;
    }
    if (isCorrect) baseEarned = 115;
  }

  let speedBonus = 0;
  let streakBonus = 0;
  let pointsEarned = 0;
  let usedDouble = false;

  if (submission.useDouble && player.doublesRemaining > 0) {
    player.doublesRemaining -= 1;
    usedDouble = true;
  }

  if (isCorrect) {
    player.streak += 1;
    player.bestStreak = Math.max(player.bestStreak, player.streak);
    player.correctCount += 1;
    speedBonus = Math.round(
      Math.max(0, (room.roundDurationMs - elapsedMs) / room.roundDurationMs) * 45,
    );
    streakBonus = player.streak >= 2 ? Math.min(40, (player.streak - 1) * 15) : 0;
    pointsEarned = (baseEarned + speedBonus + streakBonus) * (usedDouble ? 2 : 1);
    player.score += pointsEarned;
  } else if (isPartial) {
    pointsEarned = baseEarned * (usedDouble ? 2 : 1);
    player.score += pointsEarned;
  } else {
    player.streak = 0;
  }

  player.answeredThisRound = true;
  room.roundAnswers.set(player.playerId, {
    answered: true,
    isCorrect,
    isPartial,
    usedDouble,
    submittedDisplay,
    pointsEarned,
    speedBonus,
    streakBonus,
    elapsedMs,
  });

  if (!player.isBot && player.ws) {
    sendToWs(player.ws, {
      type: "answer_ack",
      roomId: room.roomId,
      roundIndex,
      accepted: true,
    });
  }

  const other = room.players.find((p) => p.playerId !== player.playerId);
  if (other && !other.isBot && other.ws) {
    sendToWs(other.ws, {
      type: "opponent_answered",
      roomId: room.roomId,
      roundIndex,
      playerId: player.playerId,
    });
  }

  const allAnswered = room.players.every((p) => p.answeredThisRound);
  if (allAnswered) {
    revealRound(room);
  }
}

function scheduleBotTurn(room: DuelRoom, roundIndex: number): void {
  const bot = room.players.find((p) => p.isBot);
  if (!bot) return;
  const profile = BOT_PROFILES[room.botDifficulty ?? "medium"];
  const paceFactor = room.pace === "relaxed" ? 1.35 : 0.85;
  const delay = Math.round(
    (profile.minMs + Math.floor(Math.random() * (profile.maxMs - profile.minMs))) * paceFactor,
  );

  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    if (room.closed || room.phase !== "playing" || room.roundIndex !== roundIndex) return;
    const q = room.deck[roundIndex];
    const willSucceed = Math.random() < profile.accuracy;

    if (q.type === "match_pairs") {
      applyPlayerAnswer(room, bot, roundIndex, {
        completedPairs: true,
        pairMistakes: willSucceed ? 0 : 2,
      });
    } else if (q.type === "word_choice" || q.type === "context_blank") {
      const optCount = q.options?.length ?? 4;
      let answerIndex = q.correctIndex ?? 0;
      if (!willSucceed) {
        const wrongIndices = Array.from({ length: optCount }, (_, i) => i).filter(
          (i) => i !== answerIndex,
        );
        answerIndex = wrongIndices[Math.floor(Math.random() * wrongIndices.length)] ?? 0;
      }
      applyPlayerAnswer(room, bot, roundIndex, { answerIndex });
    } else if (q.type === "missing_letters") {
      const expected = q.expectedLetters ?? [];
      const letters = [...expected];
      if (!willSucceed && letters.length > 0) {
        const bank =
          q.clientQuestion.type === "missing_letters" ? q.clientQuestion.letterBank : [];
        const wrongChar = bank.find((c) => c.toLowerCase() !== letters[0].toLowerCase()) || "x";
        letters[0] = wrongChar;
      }
      applyPlayerAnswer(room, bot, roundIndex, { letters });
    } else if (q.type === "word_order") {
      const expected = q.expectedTokens ?? [];
      const tokens = [...expected];
      if (!willSucceed && tokens.length >= 2) {
        [tokens[0], tokens[tokens.length - 1]] = [tokens[tokens.length - 1], tokens[0]];
      }
      applyPlayerAnswer(room, bot, roundIndex, { tokens });
    }
  }, delay);
}

function startRound(room: DuelRoom, roundIndex: number): void {
  if (room.closed) return;
  room.phase = "playing";
  room.roundIndex = roundIndex;
  room.roundAnswers.clear();

  for (const p of room.players) {
    p.answeredThisRound = false;
  }

  const q = room.deck[roundIndex];
  const durationMs = getRoundDurationMs(q.type, room.pace);
  const now = Date.now();
  room.roundStartedAt = now;
  room.roundEndsAt = now + durationMs;
  room.roundDurationMs = durationMs;

  broadcastRoom(room, {
    type: "round_start",
    roomId: room.roomId,
    roundIndex,
    totalRounds: room.deck.length,
    durationMs,
    serverTime: now,
    endsAt: room.roundEndsAt,
    question: q.clientQuestion,
    players: toPlayerSummaries(room),
  });

  room.roundTimer = setTimeout(() => {
    room.roundTimer = null;
    revealRound(room);
  }, durationMs);

  if (room.mode === "bot") {
    scheduleBotTurn(room, roundIndex);
  }
}

function beginCountdown(room: DuelRoom): void {
  if (room.closed) return;
  clearRoomTimers(room);
  room.phase = "countdown";
  let left = 3;

  broadcastRoom(room, {
    type: "players_update",
    roomId: room.roomId,
    phase: "countdown",
    players: toPlayerSummaries(room),
  });
  broadcastRoom(room, { type: "countdown", roomId: room.roomId, seconds: left });

  room.countdownTimer = setInterval(() => {
    if (room.closed) {
      clearRoomTimers(room);
      return;
    }
    left -= 1;
    if (left > 0) {
      broadcastRoom(room, { type: "countdown", roomId: room.roomId, seconds: left });
    } else {
      if (room.countdownTimer) {
        clearInterval(room.countdownTimer);
        room.countdownTimer = null;
      }
      startRound(room, 0);
    }
  }, 750);
}

function removeFromQueues(ws: WebSocket): void {
  for (const [lang, list] of randomQueues.entries()) {
    const next = list.filter((t) => t.ws !== ws);
    if (next.length === 0) {
      randomQueues.delete(lang);
    } else if (next.length !== list.length) {
      randomQueues.set(lang, next);
    }
  }
}

export function getDuelLobbyStats(rawLang?: string) {
  const lang = normalizeTargetLang(rawLang || "en");
  let activeMatches = 0;
  let activePlayers = 0;
  for (const room of roomsById.values()) {
    if (room.closed) continue;
    if (room.lang === lang) {
      activeMatches += 1;
    }
    activePlayers += room.players.filter((p) => !p.isBot && p.connected).length;
  }
  const waitingInQueue = (randomQueues.get(lang) ?? []).length;
  return {
    lang,
    activeMatches,
    activePlayers,
    waitingInQueue,
  };
}

export function attachDuelGameWebSocket(
  httpServer: http.Server,
  dataSource: DuelDataSource,
): void {
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 32 * 1024,
  });
  const activeConnsByIp = new Map<string, number>();
  const MAX_DUEL_CONNS_PER_IP = 12;

  httpServer.on("upgrade", (req, socket, head) => {
    const pathname = (req.url || "").split("?")[0];
    if (pathname === "/api/duel-ws") {
      if (!isAllowedWsOrigin(req)) {
        socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
        socket.destroy();
        return;
      }
      const ip = getClientIpAddress(req);
      const count = activeConnsByIp.get(ip) ?? 0;
      if (count >= MAX_DUEL_CONNS_PER_IP) {
        socket.write("HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n");
        socket.destroy();
        return;
      }
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    }
  });

  const queueHeartbeat = setInterval(() => {
    const now = Date.now();
    for (const [lang, tickets] of randomQueues.entries()) {
      const alive = tickets.filter((t) => t.ws.readyState === t.ws.OPEN);
      if (alive.length !== tickets.length) {
        if (alive.length === 0) randomQueues.delete(lang);
        else randomQueues.set(lang, alive);
      }
      for (const t of alive) {
        sendToWs(t.ws, {
          type: "queue_waiting",
          lang,
          waitingCount: alive.length,
          elapsedSec: Math.max(0, Math.floor((now - t.joinedAt) / 1000)),
        });
      }
    }

    for (const room of roomsById.values()) {
      if (now - room.createdAt > 20 * 60_000) {
        cleanupRoom(room);
      }
    }
  }, 1500);
  queueHeartbeat.unref?.();

  const handleLeaveOrDisconnect = (ws: WebSocket, intentional: boolean) => {
    removeFromQueues(ws);
    const meta = socketSession.get(ws);
    if (!meta?.roomId || !meta?.playerId) return;
    const room = roomsById.get(meta.roomId);
    socketSession.delete(ws);
    if (!room || room.closed) return;

    const player = room.players.find((p) => p.playerId === meta.playerId);
    if (!player) return;

    if (player.ws === ws) {
      player.ws = null;
      player.connected = false;
    }

    if (room.mode === "bot") {
      cleanupRoom(room);
      return;
    }

    if (room.phase === "waiting_friend") {
      if (intentional) {
        broadcastRoom(room, {
          type: "room_closed",
          roomId: room.roomId,
          reason: "غادر المضيف الغرفة",
        });
        cleanupRoom(room);
      } else {
        player.disconnectTimer = setTimeout(() => {
          if (!player.connected && room.phase === "waiting_friend") {
            cleanupRoom(room);
          }
        }, RECONNECT_GRACE_MS);
      }
      return;
    }

    if (room.phase === "game_over") {
      broadcastRoom(room, {
        type: "players_update",
        roomId: room.roomId,
        phase: room.phase,
        players: toPlayerSummaries(room),
      });
      const anyConnected = room.players.some((p) => !p.isBot && p.connected);
      if (!anyConnected) cleanupRoom(room);
      return;
    }

    broadcastRoom(room, {
      type: "players_update",
      roomId: room.roomId,
      phase: room.phase,
      players: toPlayerSummaries(room),
    });

    if (intentional) {
      emitPersonalizedGameOver(room, player.playerId);
      return;
    }

    if (player.disconnectTimer) clearTimeout(player.disconnectTimer);
    player.disconnectTimer = setTimeout(() => {
      if (!player.connected && !room.closed && room.phase !== "game_over") {
        emitPersonalizedGameOver(room, player.playerId);
      }
    }, RECONNECT_GRACE_MS);
  };

  wss.on("connection", (ws: WebSocket, req: http.IncomingMessage) => {
    const ip = getClientIpAddress(req);
    activeConnsByIp.set(ip, (activeConnsByIp.get(ip) ?? 0) + 1);
    let ipReleased = false;
    const releaseIpSlot = () => {
      if (ipReleased) return;
      ipReleased = true;
      const cur = activeConnsByIp.get(ip) ?? 1;
      if (cur <= 1) activeConnsByIp.delete(ip);
      else activeConnsByIp.set(ip, cur - 1);
    };

    const msgWindow: number[] = [];
    ws.on("message", async (raw) => {
      const now = Date.now();
      while (msgWindow.length > 0 && now - msgWindow[0] > 10_000) {
        msgWindow.shift();
      }
      if (msgWindow.length >= 120) {
        sendToWs(ws, { type: "error", message: "تم إرسال رسائل كثيرة بسرعة، انتظر لحظة." });
        return;
      }
      msgWindow.push(now);

      let msg: DuelClientMessage;
      try {
        msg = JSON.parse(raw.toString()) as DuelClientMessage;
      } catch {
        return;
      }

      try {
        if (msg.type === "cancel_queue") {
          removeFromQueues(ws);
          sendToWs(ws, { type: "queue_cancelled" });
          return;
        }

        if (msg.type === "leave_room") {
          handleLeaveOrDisconnect(ws, true);
          return;
        }

        if (msg.type === "start_bot") {
          handleLeaveOrDisconnect(ws, true);
          const pace: DuelPace = msg.pace === "fast" ? "fast" : "relaxed";
          const { lang, deck } = await buildDuelDeck(
            dataSource,
            msg.lang,
            msg.difficulty,
          );
          const botProfile = BOT_PROFILES[msg.botDifficulty ?? "medium"];
          const roomId = crypto.randomUUID();
          const human: RoomPlayer = {
            playerId: msg.playerId,
            name: msg.playerName.trim() || "أنت",
            avatarUrl: msg.avatarUrl,
            isBot: false,
            ws,
            connected: true,
            score: 0,
            streak: 0,
            bestStreak: 0,
            correctCount: 0,
            hintsRemaining: 2,
            doublesRemaining: 1,
            answeredThisRound: false,
            disconnectTimer: null,
          };
          const bot: RoomPlayer = {
            playerId: `bot-${roomId.slice(0, 6)}`,
            name: botProfile.name,
            isBot: true,
            ws: null,
            connected: true,
            score: 0,
            streak: 0,
            bestStreak: 0,
            correctCount: 0,
            hintsRemaining: 0,
            doublesRemaining: 0,
            answeredThisRound: false,
            disconnectTimer: null,
          };

          const room: DuelRoom = {
            roomId,
            mode: "bot",
            lang,
            difficulty: msg.difficulty,
            pace,
            botDifficulty: msg.botDifficulty,
            phase: "countdown",
            players: [human, bot],
            deck,
            roundIndex: 0,
            roundStartedAt: 0,
            roundEndsAt: 0,
            roundDurationMs: getRoundDurationMs(deck[0].type, pace),
            roundAnswers: new Map(),
            rematchVotes: new Set(),
            roundTimer: null,
            revealTimer: null,
            countdownTimer: null,
            botTimer: null,
            createdAt: Date.now(),
            closed: false,
          };
          roomRoundResults.set(room, []);
          roomsById.set(roomId, room);
          socketSession.set(ws, { roomId, playerId: human.playerId });

          sendToWs(ws, {
            type: "room_joined",
            roomId,
            mode: "bot",
            lang,
            difficulty: msg.difficulty,
            pace,
            phase: "countdown",
            yourPlayerId: human.playerId,
            players: toPlayerSummaries(room),
          });
          beginCountdown(room);
          return;
        }

        if (msg.type === "create_friend") {
          handleLeaveOrDisconnect(ws, true);
          const pace: DuelPace = msg.pace === "fast" ? "fast" : "relaxed";
          const { lang, deck } = await buildDuelDeck(
            dataSource,
            msg.lang,
            msg.difficulty,
          );
          const roomId = crypto.randomUUID();
          const roomCode = generateRoomCode();
          const host: RoomPlayer = {
            playerId: msg.playerId,
            name: msg.playerName.trim() || "لاعب 1",
            avatarUrl: msg.avatarUrl,
            isBot: false,
            ws,
            connected: true,
            score: 0,
            streak: 0,
            bestStreak: 0,
            correctCount: 0,
            hintsRemaining: 2,
            doublesRemaining: 1,
            answeredThisRound: false,
            disconnectTimer: null,
          };

          const room: DuelRoom = {
            roomId,
            roomCode,
            mode: "friend",
            lang,
            difficulty: msg.difficulty,
            pace,
            phase: "waiting_friend",
            players: [host],
            deck,
            roundIndex: 0,
            roundStartedAt: 0,
            roundEndsAt: 0,
            roundDurationMs: getRoundDurationMs(deck[0].type, pace),
            roundAnswers: new Map(),
            rematchVotes: new Set(),
            roundTimer: null,
            revealTimer: null,
            countdownTimer: null,
            botTimer: null,
            createdAt: Date.now(),
            closed: false,
          };
          roomRoundResults.set(room, []);
          roomsById.set(roomId, room);
          roomsByCode.set(roomCode, room);
          socketSession.set(ws, { roomId, playerId: host.playerId });

          sendToWs(ws, {
            type: "room_joined",
            roomId,
            roomCode,
            mode: "friend",
            lang,
            difficulty: msg.difficulty,
            pace,
            phase: "waiting_friend",
            yourPlayerId: host.playerId,
            players: toPlayerSummaries(room),
          });
          return;
        }

        if (msg.type === "join_friend") {
          const code = msg.roomCode.trim().toUpperCase();
          const room = roomsByCode.get(code);
          if (!room || room.closed) {
            sendToWs(ws, {
              type: "error",
              message: "الغرفة غير موجودة أو انتهت صلاحيتها. تأكد من الكود.",
            });
            return;
          }
          if (room.players.length >= 2) {
            const existing = room.players.find((p) => p.playerId === msg.playerId);
            if (!existing) {
              sendToWs(ws, {
                type: "error",
                message: "هذه الغرفة ممتلئة بالفعل (لاعبان).",
              });
              return;
            }
          }
          if (room.players[0].playerId === msg.playerId) {
            sendToWs(ws, {
              type: "error",
              message: "أرسل الكود لصديقك أو افتح نافذة أخرى للدخول كلاعب ثانٍ.",
            });
            return;
          }

          handleLeaveOrDisconnect(ws, true);

          const guest: RoomPlayer = {
            playerId: msg.playerId,
            name: msg.playerName.trim() || "لاعب 2",
            avatarUrl: msg.avatarUrl,
            isBot: false,
            ws,
            connected: true,
            score: 0,
            streak: 0,
            bestStreak: 0,
            correctCount: 0,
            hintsRemaining: 2,
            doublesRemaining: 1,
            answeredThisRound: false,
            disconnectTimer: null,
          };
          room.players = [room.players[0], guest];
          socketSession.set(ws, { roomId: room.roomId, playerId: guest.playerId });

          sendToWs(ws, {
            type: "room_joined",
            roomId: room.roomId,
            roomCode: room.roomCode,
            mode: "friend",
            lang: room.lang,
            difficulty: room.difficulty,
            pace: room.pace,
            phase: "countdown",
            yourPlayerId: guest.playerId,
            players: toPlayerSummaries(room),
          });

          beginCountdown(room);
          return;
        }

        if (msg.type === "join_random") {
          handleLeaveOrDisconnect(ws, true);
          const pace: DuelPace = msg.pace === "fast" ? "fast" : "relaxed";
          const lang = normalizeTargetLang(msg.lang);
          const queue = randomQueues.get(lang) ?? [];
          const peerIdx = queue.findIndex(
            (t) =>
              t.ws.readyState === t.ws.OPEN &&
              t.playerId !== msg.playerId &&
              t.ws !== ws,
          );

          if (peerIdx === -1) {
            const ticket: QueueTicket = {
              playerId: msg.playerId,
              name: msg.playerName.trim() || "لاعب",
              avatarUrl: msg.avatarUrl,
              lang,
              difficulty: msg.difficulty,
              pace,
              ws,
              joinedAt: Date.now(),
            };
            const nextQueue = [...queue.filter((t) => t.ws !== ws), ticket];
            randomQueues.set(lang, nextQueue);
            socketSession.set(ws, { queueLang: lang, playerId: msg.playerId });
            sendToWs(ws, {
              type: "queue_waiting",
              lang,
              waitingCount: nextQueue.length,
              elapsedSec: 0,
            });
            return;
          }

          const [peer] = queue.splice(peerIdx, 1);
          if (queue.length === 0) randomQueues.delete(lang);
          else randomQueues.set(lang, queue);

          const sharedDifficulty: DuelDifficulty =
            peer.difficulty === msg.difficulty ? msg.difficulty : "mixed";
          const sharedPace: DuelPace =
            peer.pace === "fast" && pace === "fast" ? "fast" : "relaxed";
          const { deck } = await buildDuelDeck(dataSource, lang, sharedDifficulty);
          const roomId = crypto.randomUUID();

          const p1: RoomPlayer = {
            playerId: peer.playerId,
            name: peer.name,
            avatarUrl: peer.avatarUrl,
            isBot: false,
            ws: peer.ws,
            connected: true,
            score: 0,
            streak: 0,
            bestStreak: 0,
            correctCount: 0,
            hintsRemaining: 2,
            doublesRemaining: 1,
            answeredThisRound: false,
            disconnectTimer: null,
          };
          const p2: RoomPlayer = {
            playerId: msg.playerId,
            name: msg.playerName.trim() || "لاعب",
            avatarUrl: msg.avatarUrl,
            isBot: false,
            ws,
            connected: true,
            score: 0,
            streak: 0,
            bestStreak: 0,
            correctCount: 0,
            hintsRemaining: 2,
            doublesRemaining: 1,
            answeredThisRound: false,
            disconnectTimer: null,
          };

          const room: DuelRoom = {
            roomId,
            mode: "random",
            lang,
            difficulty: sharedDifficulty,
            pace: sharedPace,
            phase: "countdown",
            players: [p1, p2],
            deck,
            roundIndex: 0,
            roundStartedAt: 0,
            roundEndsAt: 0,
            roundDurationMs: getRoundDurationMs(deck[0].type, sharedPace),
            roundAnswers: new Map(),
            rematchVotes: new Set(),
            roundTimer: null,
            revealTimer: null,
            countdownTimer: null,
            botTimer: null,
            createdAt: Date.now(),
            closed: false,
          };
          roomRoundResults.set(room, []);
          roomsById.set(roomId, room);
          socketSession.set(peer.ws, { roomId, playerId: p1.playerId });
          socketSession.set(ws, { roomId, playerId: p2.playerId });

          const summaries = toPlayerSummaries(room);
          sendToWs(peer.ws, {
            type: "room_joined",
            roomId,
            mode: "random",
            lang,
            difficulty: sharedDifficulty,
            pace: sharedPace,
            phase: "countdown",
            yourPlayerId: p1.playerId,
            players: summaries,
          });
          sendToWs(ws, {
            type: "room_joined",
            roomId,
            mode: "random",
            lang,
            difficulty: sharedDifficulty,
            pace: sharedPace,
            phase: "countdown",
            yourPlayerId: p2.playerId,
            players: summaries,
          });

          beginCountdown(room);
          return;
        }

        if (msg.type === "reconnect_room") {
          const room = roomsById.get(msg.roomId);
          if (!room || room.closed) {
            sendToWs(ws, { type: "room_closed", roomId: msg.roomId, reason: "انتهت المباراة" });
            return;
          }
          const player = room.players.find((p) => p.playerId === msg.playerId);
          if (!player) {
            sendToWs(ws, { type: "error", message: "تعذر استعادة جلسة اللاعب." });
            return;
          }
          if (player.disconnectTimer) {
            clearTimeout(player.disconnectTimer);
            player.disconnectTimer = null;
          }
          player.ws = ws;
          player.connected = true;
          socketSession.set(ws, { roomId: room.roomId, playerId: player.playerId });

          sendToWs(ws, {
            type: "room_joined",
            roomId: room.roomId,
            roomCode: room.roomCode,
            mode: room.mode,
            lang: room.lang,
            difficulty: room.difficulty,
            pace: room.pace,
            phase: room.phase,
            yourPlayerId: player.playerId,
            players: toPlayerSummaries(room),
          });
          if (room.phase === "playing") {
            const q = room.deck[room.roundIndex];
            sendToWs(ws, {
              type: "round_start",
              roomId: room.roomId,
              roundIndex: room.roundIndex,
              totalRounds: room.deck.length,
              durationMs: room.roundDurationMs,
              serverTime: Date.now(),
              endsAt: room.roundEndsAt,
              question: q.clientQuestion,
              players: toPlayerSummaries(room),
            });
          } else {
            broadcastRoom(room, {
              type: "players_update",
              roomId: room.roomId,
              phase: room.phase,
              players: toPlayerSummaries(room),
            });
          }
          return;
        }

        if (msg.type === "check_pair") {
          const meta = socketSession.get(ws);
          if (!meta?.roomId || !meta?.playerId) return;
          const room = roomsById.get(meta.roomId);
          if (!room || room.closed || room.phase !== "playing") return;
          if (msg.roundIndex !== room.roundIndex) return;
          const q = room.deck[msg.roundIndex];
          if (q.type !== "match_pairs" || !q.pairSolution) return;
          const matched = q.pairSolution.get(msg.leftId) === msg.rightId;
          sendToWs(ws, {
            type: "pair_check_result",
            roomId: room.roomId,
            roundIndex: msg.roundIndex,
            leftId: msg.leftId,
            rightId: msg.rightId,
            matched,
          });
          return;
        }

        if (msg.type === "use_hint") {
          const meta = socketSession.get(ws);
          if (!meta?.roomId || !meta?.playerId) return;
          const room = roomsById.get(meta.roomId);
          if (!room || room.closed || room.phase !== "playing") return;
          if (msg.roundIndex !== room.roundIndex) return;
          const player = room.players.find((p) => p.playerId === meta.playerId);
          if (!player || player.answeredThisRound || player.hintsRemaining <= 0) return;

          const q = room.deck[msg.roundIndex];
          let hint: DuelHintPayload | null = null;

          if (q.type === "match_pairs" && q.pairSolution) {
            const already = new Set(msg.matchedPairIds ?? []);
            for (const [leftId, rightId] of q.pairSolution.entries()) {
              if (!already.has(leftId)) {
                hint = { type: "match_pairs", leftId, rightId };
                break;
              }
            }
          } else if (q.type === "missing_letters" && q.expectedLetters) {
            const current = msg.currentSlots ?? [];
            let targetSlot = current.findIndex((s) => s === null);
            if (targetSlot === -1) {
              targetSlot = current.findIndex(
                (s, i) =>
                  normalizeAnswerText(String(s ?? "")) !==
                  normalizeAnswerText(q.expectedLetters?.[i] ?? ""),
              );
            }
            if (targetSlot >= 0 && targetSlot < q.expectedLetters.length) {
              hint = {
                type: "missing_letters",
                slotIndex: targetSlot,
                letter: q.expectedLetters[targetSlot],
              };
            }
          } else if (q.type === "word_order" && q.expectedTokens) {
            const nextIndex = Math.min(
              q.expectedTokens.length - 1,
              (msg.currentTokens ?? []).length,
            );
            hint = {
              type: "word_order",
              nextIndex,
              token: q.expectedTokens[nextIndex],
            };
          } else if (
            (q.type === "word_choice" || q.type === "context_blank") &&
            q.options &&
            typeof q.correctIndex === "number"
          ) {
            const wrongIndices = q.options
              .map((_, i) => i)
              .filter((i) => i !== q.correctIndex);
            hint = {
              type: "eliminate_options",
              eliminateIndices: shuffleArray(wrongIndices).slice(0, 2),
            };
          }

          if (!hint) return;
          player.hintsRemaining -= 1;
          sendToWs(ws, {
            type: "hint_granted",
            roomId: room.roomId,
            roundIndex: msg.roundIndex,
            hintsRemaining: player.hintsRemaining,
            hint,
          });
          broadcastRoom(room, {
            type: "players_update",
            roomId: room.roomId,
            phase: room.phase,
            players: toPlayerSummaries(room),
          });
          return;
        }

        if (msg.type === "submit_answer") {
          const meta = socketSession.get(ws);
          if (!meta?.roomId || !meta?.playerId) return;
          const room = roomsById.get(meta.roomId);
          if (!room) return;
          const player = room.players.find((p) => p.playerId === meta.playerId);
          if (!player) return;
          applyPlayerAnswer(room, player, msg.roundIndex, {
            useDouble: msg.useDouble,
            answerIndex: msg.answerIndex,
            letters: msg.letters,
            tokens: msg.tokens,
            pairMistakes: msg.pairMistakes,
            completedPairs: msg.completedPairs,
          });
          return;
        }

        if (msg.type === "send_reaction") {
          const meta = socketSession.get(ws);
          if (!meta?.roomId || !meta?.playerId) return;
          const room = roomsById.get(meta.roomId);
          if (!room || room.closed) return;
          const emoji = String(msg.emoji || "").slice(0, 8);
          if (!emoji) return;
          broadcastRoom(room, {
            type: "reaction",
            roomId: room.roomId,
            fromPlayerId: meta.playerId,
            emoji,
          });
          return;
        }

        if (msg.type === "request_rematch") {
          const meta = socketSession.get(ws);
          if (!meta?.roomId || !meta?.playerId) return;
          const room = roomsById.get(meta.roomId);
          if (!room || room.closed || room.phase !== "game_over") return;

          room.rematchVotes.add(meta.playerId);
          if (room.mode === "bot") {
            const bot = room.players.find((p) => p.isBot);
            if (bot) room.rematchVotes.add(bot.playerId);
          }

          broadcastRoom(room, {
            type: "rematch_status",
            roomId: room.roomId,
            requestedBy: Array.from(room.rematchVotes),
          });

          const allHumanVoted = room.players
            .filter((p) => !p.isBot)
            .every((p) => room.rematchVotes.has(p.playerId));
          if (allHumanVoted && room.players.length === 2) {
            const { deck } = await buildDuelDeck(
              dataSource,
              room.lang,
              room.difficulty,
            );
            room.deck = deck;
            room.roundIndex = 0;
            room.roundAnswers.clear();
            room.rematchVotes.clear();
            roomRoundResults.set(room, []);
            for (const p of room.players) {
              p.score = 0;
              p.streak = 0;
              p.bestStreak = 0;
              p.correctCount = 0;
              p.hintsRemaining = p.isBot ? 0 : 2;
              p.doublesRemaining = p.isBot ? 0 : 1;
              p.answeredThisRound = false;
            }
            beginCountdown(room);
          }
          return;
        }
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : "حدث خطأ غير متوقع في غرفة اللعب.";
        sendToWs(ws, { type: "error", message });
      }
    });

    ws.on("close", () => {
      releaseIpSlot();
      handleLeaveOrDisconnect(ws, false);
    });

    ws.on("error", () => {
      releaseIpSlot();
      handleLeaveOrDisconnect(ws, false);
    });
  });
}
