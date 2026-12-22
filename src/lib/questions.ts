export interface VocabItem {
  key: string;
  target: string;
  pron: string;
  gloss: string;
  id?: number;
  posAr?: string;
  explanation?: string;
  examples?: Array<{ target: string; gloss: string }>;
}

export interface StagePayload {
  stage: number;
  topic: number;
  words: VocabItem[];
  sentences: VocabItem[];
}

export type Question =
  | {
      kind: "intro" | "meaning" | "reverse" | "listen";
      item: VocabItem;
      sentence: boolean;
      answer: string;
      options: string[];
    }
  | {
      kind: "fill";
      item: VocabItem;
      word: VocabItem;
      before: string;
      after: string;
      answer: string;
      options: string[];
    }
  | {
      kind: "build";
      item: VocabItem;
      tiles: string[];
      answer: string[];
    }
  | {
      kind: "match";
      pairs: VocabItem[];
    };

let audioCtx: AudioContext | null = null;

function playTone(freqs: number[], duration: number, type: OscillatorType) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    audioCtx ??= new AudioCtor();
    const now = audioCtx.currentTime;
    freqs.forEach((freq, idx) => {
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      const start = now + idx * duration * 0.8;
      gain.gain.setValueAtTime(1e-4, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(1e-4, start + duration);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    });
  } catch {
    // ignore audio errors
  }
}

export const sfx = {
  correct: (sound: boolean, haptics: boolean) => {
    if (sound) playTone([660, 990], 0.14, "sine");
    if (haptics) navigator.vibrate?.(15);
  },
  wrong: (sound: boolean, haptics: boolean) => {
    if (sound) playTone([220, 160], 0.18, "triangle");
    if (haptics) navigator.vibrate?.([30, 40, 30]);
  },
  finish: (sound: boolean) => {
    if (sound) playTone([523, 659, 784, 1046], 0.16, "sine");
  },
};

export const RTL_LANGS = new Set(["ar", "fa", "ur"]);

export const PRAISES = [
  "ممتاز!",
  "عاشت إيدك!",
  "أحسنت!",
  "رائع!",
  "كفو!",
  "مضبوط!",
  "تمام!",
  "خرافي!",
];

export function createSeededRng(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let state = h >>> 0;
  return () => {
    state |= 0;
    state = (state + 1831565813) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildOptions(
  answer: string,
  pool: string[],
  rng: () => number,
  count = 4,
): string[] {
  const distractors = shuffleWithRng(
    [...new Set(pool.filter((v) => v && v !== answer))],
    rng,
  ).slice(0, count - 1);
  return shuffleWithRng([answer, ...distractors], rng);
}

const CHAR_SEGMENT_LANGS = new Set(["zh", "ja", "yue", "th", "my", "km"]);
const NON_BOUNDARY_LANGS = new Set([
  "ko", "tr", "ta", "te", "mr", "hi", "bn", "ur", "sw", "ja", "zh", "yue", "fa", "ar", "th",
  "ps", "kk", "am", "az", "uz", "hu", "fi", "cs", "ne", "zu", "sr", "bg", "sk", "ka",
  "gu", "kn", "ml", "si", "my", "km", "hr",
]);

function tokenizeWords(text: string, lang: string): string[] {
  if (CHAR_SEGMENT_LANGS.has(lang) && typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const Seg = Intl.Segmenter as unknown as new (
      locale: string,
      opts: { granularity: string },
    ) => { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> };
    const segLocale = lang === "yue" ? "zh-HK" : lang === "zh" ? "zh-CN" : lang;
    return [...new Seg(segLocale, { granularity: "word" }).segment(text)]
      .filter((s) => s.isWordLike)
      .map((s) => s.segment);
  }
  return text
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter(Boolean);
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function findWordInSentence(sentence: string, word: string, lang: string) {
  const trimmed = word.trim();
  if (trimmed.length < 2 && !CHAR_SEGMENT_LANGS.has(lang)) return null;
  if (CHAR_SEGMENT_LANGS.has(lang)) {
    const idx = sentence.indexOf(trimmed);
    return idx < 0
      ? null
      : { before: sentence.slice(0, idx), after: sentence.slice(idx + trimmed.length) };
  }
  const suffix = NON_BOUNDARY_LANGS.has(lang) ? "" : "(?=$|[^\\p{L}\\p{M}\\p{N}])";
  const match = new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])(${escapeRegex(trimmed)})${suffix}`, "iu").exec(
    sentence,
  );
  if (!match) return null;
  const start = match.index + match[1].length;
  return {
    before: sentence.slice(0, start),
    after: sentence.slice(start + match[2].length),
  };
}

function makeSentenceQuestion(
  kind: "meaning" | "fill" | "listen" | "build" | "reverse",
  sent: VocabItem,
  ctx: { rng: () => number; lang: string; words: VocabItem[]; sentences: VocabItem[] },
): Question {
  const { rng, lang, words, sentences } = ctx;
  if (kind === "fill") {
    const sortedWords = words
      .filter((w) => w.target.length >= 2)
      .sort((a, b) => b.target.length - a.target.length);
    for (const w of sortedWords) {
      const span = findWordInSentence(sent.target, w.target, lang);
      if (span) {
        return {
          kind: "fill",
          item: sent,
          word: w,
          before: span.before,
          after: span.after,
          answer: w.target,
          options: buildOptions(
            w.target,
            words.map((x) => x.target),
            rng,
          ),
        };
      }
    }
    kind = "meaning";
  }

  if (kind === "build") {
    const tokens = tokenizeWords(sent.target, lang);
    if (tokens.length >= 3 && tokens.length <= 9) {
      const extra = shuffleWithRng(
        sentences
          .filter((s) => s !== sent)
          .flatMap((s) => tokenizeWords(s.target, lang))
          .filter((t) => !tokens.includes(t)),
        rng,
      ).slice(0, 2);
      let tiles = shuffleWithRng([...tokens, ...extra], rng);
      if (tiles.join(" ") === tokens.join(" ")) tiles = tiles.reverse();
      return { kind: "build", item: sent, tiles, answer: tokens };
    }
    kind = "meaning";
  }

  if (kind === "reverse") {
    return {
      kind: "reverse",
      item: sent,
      sentence: true,
      answer: sent.target,
      options: buildOptions(
        sent.target,
        sentences.map((s) => s.target),
        rng,
      ),
    };
  }

  if (kind === "listen") {
    return {
      kind: "listen",
      item: sent,
      sentence: true,
      answer: sent.target,
      options: buildOptions(
        sent.target,
        sentences.map((s) => s.target),
        rng,
        3,
      ),
    };
  }

  return {
    kind: "meaning",
    item: sent,
    sentence: true,
    answer: sent.gloss,
    options: buildOptions(
      sent.gloss,
      sentences.map((s) => s.gloss),
      rng,
    ),
  };
}

function makeWordQuestion(
  kind: "intro" | "meaning" | "reverse" | "listen",
  word: VocabItem,
  ctx: { rng: () => number; words: VocabItem[] },
): Question {
  const { rng, words } = ctx;
  if (kind === "intro" || kind === "meaning") {
    return {
      kind,
      item: word,
      sentence: false,
      answer: word.gloss,
      options: buildOptions(
        word.gloss,
        words.map((w) => w.gloss),
        rng,
      ),
    };
  }
  return {
    kind,
    item: word,
    sentence: false,
    answer: word.target,
    options: buildOptions(
      word.target,
      words.map((w) => w.target),
      rng,
    ),
  };
}

function chunkInto<T>(arr: T[], count: number): T[][] {
  return Array.from({ length: count }, (_, idx) =>
    arr.slice(Math.floor((idx * arr.length) / count), Math.floor(((idx + 1) * arr.length) / count)),
  );
}

function dedupeVocab(items: VocabItem[]): VocabItem[] {
  const seenTargets = new Set<string>();
  const seenGlosses = new Set<string>();
  return items.filter((item) => {
    if (seenTargets.has(item.target) || seenGlosses.has(item.gloss)) return false;
    seenTargets.add(item.target);
    seenGlosses.add(item.gloss);
    return true;
  });
}

const SENTENCE_KINDS: Array<"meaning" | "fill" | "listen" | "build" | "reverse"> = [
  "meaning",
  "fill",
  "listen",
  "build",
  "reverse",
];

export function generateStageQuestions(
  stage: StagePayload,
  lang: string,
  seed: string,
): Question[] {
  const rng = createSeededRng(seed);
  const ctx = { rng, lang, words: stage.words, sentences: stage.sentences };
  const wordChunks = chunkInto(stage.words, 4);
  const sentChunks = chunkInto(stage.sentences, 4);
  const out: Question[] = [];

  wordChunks.forEach((chunk, chunkIdx) => {
    const sents = sentChunks[chunkIdx] ?? [];
    const pickKind = (i: number) => SENTENCE_KINDS[(i + chunkIdx) % SENTENCE_KINDS.length];
    const sentQ = (i: number) =>
      sents[i]
        ? makeSentenceQuestion(pickKind(i), sents[i], ctx)
        : makeWordQuestion("listen", chunk[i % chunk.length], ctx);
    const prevChunk = chunkIdx > 0 ? wordChunks[chunkIdx - 1] : chunk;
    const introOrMeaning = (i: number) =>
      chunk[i]
        ? makeWordQuestion("intro", chunk[i], ctx)
        : makeWordQuestion("meaning", prevChunk[i % prevChunk.length], ctx);
    const matchPool = dedupeVocab(chunk);
    const matchQ: Question =
      matchPool.length >= 3
        ? { kind: "match", pairs: shuffleWithRng(matchPool, rng) }
        : makeWordQuestion("reverse", chunk[0], ctx);

    out.push(
      introOrMeaning(0),
      introOrMeaning(1),
      sentQ(0),
      introOrMeaning(2),
      introOrMeaning(3),
      sentQ(1),
      introOrMeaning(4),
      matchQ,
      sentQ(2),
      makeWordQuestion("reverse", prevChunk[Math.floor(rng() * prevChunk.length)], ctx),
      sentQ(3),
      sentQ(4),
    );
  });

  const finalMatchPool = dedupeVocab(shuffleWithRng(stage.words, rng)).slice(0, 5);
  out.push(
    finalMatchPool.length >= 3
      ? { kind: "match", pairs: finalMatchPool }
      : makeWordQuestion("reverse", stage.words[0], ctx),
  );
  out.push(
    makeWordQuestion(
      "listen",
      wordChunks[0][Math.floor(rng() * wordChunks[0].length)],
      ctx,
    ),
  );
  return out.slice(0, 50);
}

export function generateReviewQuestions(
  stages: StagePayload[],
  lang: string,
  seed: string,
  perStage = 50,
): Question[] {
  const rng = createSeededRng(seed);
  const allWords = stages.flatMap((s) => s.words);
  const allSents = stages.flatMap((s) => s.sentences);
  const perStageQuestions = stages.map((stage) => {
    const ctx = {
      rng,
      lang,
      words: stage.words.length >= 4 ? stage.words : allWords,
      sentences: stage.sentences.length >= 4 ? stage.sentences : allSents,
    };
    const qs: Question[] = [];
    const wordKinds: Array<"reverse" | "listen" | "meaning"> = [
      "reverse",
      "listen",
      "meaning",
    ];
    stage.words.forEach((w, idx) =>
      qs.push(makeWordQuestion(wordKinds[idx % 3], w, ctx)),
    );
    chunkInto(shuffleWithRng(stage.words, rng), 4).forEach((chunk) => {
      const pairs = dedupeVocab(chunk);
      if (pairs.length >= 3) qs.push({ kind: "match", pairs });
    });
    stage.sentences.forEach((s, idx) =>
      qs.push(makeSentenceQuestion(SENTENCE_KINDS[idx % 5], s, ctx)),
    );
    let extraIdx = 0;
    while (qs.length < perStage && stage.words.length > 0) {
      qs.push(
        makeWordQuestion(
          extraIdx % 2 ? "listen" : "reverse",
          stage.words[(extraIdx * 7) % stage.words.length],
          ctx,
        ),
      );
      extraIdx++;
    }
    return shuffleWithRng(qs.slice(0, perStage), rng);
  });

  const interleaved: Question[] = [];
  const totalTarget = perStageQuestions.reduce((acc, list) => acc + list.length, 0);
  for (let i = 0; interleaved.length < totalTarget; i++) {
    perStageQuestions.forEach((list) => {
      const q1 = list[i * 2];
      const q2 = list[i * 2 + 1];
      if (q1) interleaved.push(q1);
      if (q2) interleaved.push(q2);
    });
  }
  return interleaved;
}

export function getCorrectAnswerText(q: Question): string {
  if (q.kind === "match") return "";
  if (q.kind === "build") return q.answer.join(" ");
  return q.answer;
}
