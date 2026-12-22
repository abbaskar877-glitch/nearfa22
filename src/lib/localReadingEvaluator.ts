export type LocalPhoneticErrorType =
  | "none"
  | "consonant"
  | "vowel"
  | "silent_letter"
  | "ending_dropped"
  | "skipped"
  | "substituted";

export interface LocalWordEvaluation {
  index: number;
  targetWord: string;
  cleanWord: string;
  status: "ok" | "wrong";
  errorType: LocalPhoneticErrorType;
  ipa: string;
  spokenAs: string;
  phoneticArabic: string;
  correctionTip: string;
}

export interface LocalReadingEvaluation {
  overallOk: boolean;
  accuracyPct: number;
  heardText: string;
  words: LocalWordEvaluation[];
  tutorFeedback: string;
  speakSummary: string;
  wpm?: number;
  matchedCount?: number;
  engine?: "instant-local";
}

const CJK_NO_SPACE_LANGS = new Set(["ja", "zh", "zh-tw", "yue", "th", "my", "km"]);

const ENGLISH_CONTRACTIONS: Record<string, string[]> = {
  "i'm": ["i", "am"],
  "i've": ["i", "have"],
  "i'll": ["i", "will"],
  "i'd": ["i", "would"],
  "you're": ["you", "are"],
  "you've": ["you", "have"],
  "you'll": ["you", "will"],
  "you'd": ["you", "would"],
  "he's": ["he", "is"],
  "she's": ["she", "is"],
  "it's": ["it", "is"],
  "we're": ["we", "are"],
  "we've": ["we", "have"],
  "we'll": ["we", "will"],
  "they're": ["they", "are"],
  "they've": ["they", "have"],
  "they'll": ["they", "will"],
  "that's": ["that", "is"],
  "there's": ["there", "is"],
  "here's": ["here", "is"],
  "what's": ["what", "is"],
  "who's": ["who", "is"],
  "don't": ["do", "not"],
  "doesn't": ["does", "not"],
  "didn't": ["did", "not"],
  "can't": ["can", "not"],
  cannot: ["can", "not"],
  "won't": ["will", "not"],
  "wouldn't": ["would", "not"],
  "couldn't": ["could", "not"],
  "shouldn't": ["should", "not"],
  "isn't": ["is", "not"],
  "aren't": ["are", "not"],
  "wasn't": ["was", "not"],
  "weren't": ["were", "not"],
  "haven't": ["have", "not"],
  "hasn't": ["has", "not"],
  "hadn't": ["had", "not"],
  "let's": ["let", "us"],
  gonna: ["going", "to"],
  wanna: ["want", "to"],
  gotta: ["got", "to"],
};

const ENGLISH_HOMOPHONE_GROUPS: string[][] = [
  ["to", "too", "two", "2"],
  ["for", "four", "4", "fore"],
  ["one", "won", "1"],
  ["three", "3"],
  ["five", "5"],
  ["six", "6"],
  ["seven", "7"],
  ["eight", "ate", "8"],
  ["nine", "9"],
  ["ten", "10"],
  ["their", "there", "they're", "theyre"],
  ["your", "you're", "youre"],
  ["its", "it's"],
  ["know", "no"],
  ["knew", "new"],
  ["write", "right", "rite"],
  ["wrote", "rote"],
  ["see", "sea"],
  ["hear", "here"],
  ["sun", "son"],
  ["hour", "our"],
  ["read", "red", "reed"],
  ["by", "buy", "bye"],
  ["wear", "where", "ware"],
  ["peace", "piece"],
  ["break", "brake"],
  ["week", "weak"],
  ["meet", "meat"],
  ["wait", "weight"],
  ["way", "weigh"],
  ["night", "knight"],
  ["flower", "flour"],
  ["pair", "pear", "pare"],
  ["plain", "plane"],
  ["wood", "would"],
  ["weather", "whether"],
  ["whole", "hole"],
  ["be", "bee"],
  ["eye", "i"],
  ["bare", "bear"],
  ["dear", "deer"],
  ["fair", "fare"],
  ["hair", "hare"],
  ["mail", "male"],
  ["main", "mane"],
  ["made", "maid"],
  ["tale", "tail"],
  ["sail", "sale"],
  ["steal", "steel"],
  ["sent", "cent", "scent"],
  ["sum", "some"],
  ["through", "threw", "thru"],
  ["board", "bored"],
  ["blue", "blew"],
  ["allowed", "aloud"],
  ["passed", "past"],
  ["principal", "principle"],
  ["stationary", "stationery"],
  ["brake", "break"],
  ["die", "dye"],
  ["hi", "high"],
  ["in", "inn"],
  ["made", "maid"],
  ["morning", "mourning"],
  ["none", "nun"],
  ["or", "oar", "ore"],
  ["road", "rode"],
  ["role", "roll"],
  ["scene", "seen"],
  ["sight", "site", "cite"],
  ["so", "sew", "sow"],
  ["stair", "stare"],
  ["waist", "waste"],
  ["which", "witch"],
];

const HOMOPHONE_INDEX = new Map<string, number>();
ENGLISH_HOMOPHONE_GROUPS.forEach((group, groupId) => {
  for (const w of group) HOMOPHONE_INDEX.set(w, groupId);
});

const SILENT_LETTER_WORDS: Record<string, { letter: string; guide: string }> = {
  know: { letter: "k", guide: "no" },
  knew: { letter: "k", guide: "nyoo" },
  known: { letter: "k", guide: "nohn" },
  knife: { letter: "k", guide: "nyf" },
  knight: { letter: "k و gh", guide: "nyt" },
  knock: { letter: "k", guide: "nok" },
  knee: { letter: "k", guide: "nee" },
  write: { letter: "w", guide: "ryt" },
  wrote: { letter: "w", guide: "roht" },
  written: { letter: "w", guide: "rit-en" },
  wrong: { letter: "w", guide: "rong" },
  wrap: { letter: "w", guide: "rap" },
  answer: { letter: "w", guide: "an-ser" },
  sword: { letter: "w", guide: "sord" },
  hour: { letter: "h", guide: "ow-er" },
  honest: { letter: "h", guide: "on-ist" },
  honor: { letter: "h", guide: "on-er" },
  honour: { letter: "h", guide: "on-er" },
  ghost: { letter: "h", guide: "gohst" },
  island: { letter: "s", guide: "eye-land" },
  listen: { letter: "t", guide: "lis-en" },
  castle: { letter: "t", guide: "kas-el" },
  often: { letter: "t", guide: "of-en" },
  christmas: { letter: "t", guide: "kris-mas" },
  whistle: { letter: "t", guide: "wis-el" },
  debt: { letter: "b", guide: "det" },
  doubt: { letter: "b", guide: "dowt" },
  climb: { letter: "b", guide: "klym" },
  comb: { letter: "b", guide: "kohm" },
  thumb: { letter: "b", guide: "thum" },
  lamb: { letter: "b", guide: "lam" },
  walk: { letter: "l", guide: "wawk" },
  talk: { letter: "l", guide: "tawk" },
  half: { letter: "l", guide: "haf" },
  calm: { letter: "l", guide: "kahm" },
  palm: { letter: "l", guide: "pahm" },
  could: { letter: "l", guide: "kud" },
  would: { letter: "l", guide: "wud" },
  should: { letter: "l", guide: "shud" },
  light: { letter: "gh", guide: "lyt" },
  night: { letter: "gh", guide: "nyt" },
  right: { letter: "gh", guide: "ryt" },
  sight: { letter: "gh", guide: "syt" },
  might: { letter: "gh", guide: "myt" },
  thought: { letter: "gh", guide: "thawt" },
  through: { letter: "gh", guide: "throo" },
  though: { letter: "gh", guide: "thoh" },
  daughter: { letter: "gh", guide: "daw-ter" },
  wednesday: { letter: "d", guide: "wenz-day" },
  psychology: { letter: "p", guide: "sy-kol-o-jee" },
  receipt: { letter: "p", guide: "ri-seet" },
  autumn: { letter: "n", guide: "aw-tum" },
  column: { letter: "n", guide: "kol-um" },
  foreign: { letter: "g", guide: "for-in" },
  sign: { letter: "g", guide: "syn" },
  design: { letter: "g", guide: "di-zyn" },
};

export function normalizeWordForComparison(raw: string, lang = "en"): string {
  let s = raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "");

  if (!s) return "";

  if (lang === "ar" || lang === "fa" || lang === "ur" || lang === "ckb") {
    s = s
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/ئ/g, "ي")
      .replace(/ؤ/g, "و");
    return s;
  }

  // Strip Latin combining accents for fair acoustic match (café === cafe)
  s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return s;
}

export function tokenizeReadingLine(
  line: string,
  lang = "en",
): Array<{ targetWord: string; cleanWord: string }> {
  const trimmed = line.trim();
  if (!trimmed) return [];

  if (CJK_NO_SPACE_LANGS.has(lang) && !/\s/.test(trimmed)) {
    const chars = Array.from(trimmed).filter((c) => /[\p{L}\p{N}]/u.test(c));
    return chars.map((ch) => ({ targetWord: ch, cleanWord: ch }));
  }

  return trimmed
    .split(/\s+/)
    .map((tok) => {
      const clean =
        tok.replace(/^[^\p{L}\p{N}'-]+|[^\p{L}\p{N}'-]+$/gu, "") || tok;
      return { targetWord: tok, cleanWord: clean };
    })
    .filter((t) => t.cleanWord.length > 0);
}

function expandSpokenWords(transcript: string, lang: string): string[] {
  const base = tokenizeReadingLine(transcript, lang).map((t) =>
    normalizeWordForComparison(t.cleanWord, lang),
  );
  if (lang !== "en" && lang !== "en-gb") return base.filter(Boolean);

  const out: string[] = [];
  for (const w of base) {
    if (!w) continue;
    out.push(w);
  }
  return out;
}

function phoneticSkeletonEn(word: string): string {
  let s = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!s) return "";
  s = s
    .replace(/^kn/, "n")
    .replace(/^wr/, "r")
    .replace(/^ps/, "s")
    .replace(/^wh/, "w")
    .replace(/ph/g, "f")
    .replace(/igh/g, "i")
    .replace(/ough/g, "o")
    .replace(/tion/g, "shn")
    .replace(/sion/g, "shn")
    .replace(/ck/g, "k")
    .replace(/qu/g, "kw")
    .replace(/ce|ci|cy/g, "s")
    .replace(/ge|gi|gy/g, "j")
    .replace(/c/g, "k")
    .replace(/q/g, "k")
    .replace(/x/g, "ks")
    .replace(/y/g, "i")
    .replace(/ee|ea|ie/g, "i")
    .replace(/oo|ou/g, "u")
    .replace(/(.)\1+/g, "$1");
  return s;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = new Int32Array(n + 1);
  const curr = new Int32Array(n + 1);
  for (let j = 0; j <= n; j += 1) prev[j] = j;
  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j += 1) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    prev.set(curr);
  }
  return prev[n];
}

function wordSimilarity(targetRaw: string, spokenRaw: string, lang: string): number {
  const t = normalizeWordForComparison(targetRaw, lang);
  const s = normalizeWordForComparison(spokenRaw, lang);
  if (!t || !s) return 0;
  if (t === s) return 1;

  // Strip apostrophes check (dont === don't)
  const tFlat = t.replace(/'/g, "");
  const sFlat = s.replace(/'/g, "");
  if (tFlat === sFlat) return 1;

  // English homophone equivalence
  if (lang === "en" || lang === "en-gb") {
    const gt = HOMOPHONE_INDEX.get(t) ?? HOMOPHONE_INDEX.get(tFlat);
    const gs = HOMOPHONE_INDEX.get(s) ?? HOMOPHONE_INDEX.get(sFlat);
    if (gt !== undefined && gt === gs) return 1;
  }

  const maxLen = Math.max(tFlat.length, sFlat.length);
  const charSim = 1 - levenshtein(tFlat, sFlat) / Math.max(1, maxLen);

  if (lang === "en" || lang === "en-gb") {
    const pt = phoneticSkeletonEn(tFlat);
    const ps = phoneticSkeletonEn(sFlat);
    if (pt && ps && pt === ps) return 0.96;
    if (pt && ps) {
      const pSim = 1 - levenshtein(pt, ps) / Math.max(1, Math.max(pt.length, ps.length));
      return Math.max(charSim, pSim * 0.92);
    }
  }

  return charSim;
}

function buildSyllableGuide(word: string, lang: string): string {
  const clean = word.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
  if (!clean) return "";
  const lower = clean.toLowerCase();
  if ((lang === "en" || lang === "en-gb") && SILENT_LETTER_WORDS[lower]) {
    return SILENT_LETTER_WORDS[lower].guide;
  }
  if (lang !== "en" && lang !== "en-gb") return clean;
  if (clean.length <= 4) return clean.toLowerCase();
  // Clean visual syllable split for longer English words
  const parts = clean
    .toLowerCase()
    .replace(/([aeiouy]+)([^aeiouy\s]+)([aeiouy])/g, "$1-$2$3")
    .replace(/([aeiouy])([^aeiouy]{2,})([aeiouy])/g, (_, a, c, b) => `${a}${c[0]}-${c.slice(1)}${b}`);
  return parts;
}

function diagnoseMistake(
  targetWord: string,
  spokenWord: string,
  lang: string,
): { errorType: LocalPhoneticErrorType; tip: string; guide: string } {
  const t = normalizeWordForComparison(targetWord, lang);
  const s = normalizeWordForComparison(spokenWord, lang);
  const guide = buildSyllableGuide(targetWord, lang);
  const isEn = lang === "en" || lang === "en-gb";

  if (!s) {
    return {
      errorType: "skipped",
      guide,
      tip: `فاتتك كلمة «${targetWord}». اضغط عليها للاستماع لنطقها ثم أعد قراءة الجملة بهدوء.`,
    };
  }

  // 1. Silent letter check (English)
  if (isEn && SILENT_LETTER_WORDS[t]) {
    const info = SILENT_LETTER_WORDS[t];
    return {
      errorType: "silent_letter",
      guide: info.guide,
      tip: `في كلمة «${targetWord}» حرف (${info.letter}) صامت لا يُنطق — تُقرأ تقريباً (${info.guide}).`,
    };
  }

  // 2. Dropped word ending (-ed, -s, -es, -ing, final consonant)
  if (
    t.length >= 4 &&
    s.length >= 3 &&
    t.startsWith(s) &&
    t.length - s.length <= 3
  ) {
    const dropped = t.slice(s.length);
    return {
      errorType: "ending_dropped",
      guide,
      tip: `نطقت بداية الكلمة بشكل صحيح لكن سقطت النهاية (-${dropped}). أظهر صوت النهاية بوضوح.`,
    };
  }

  // 3. Classic English consonant articulation confusions for Arabic speakers
  if (isEn) {
    if ((t.includes("p") && s.includes("b")) || (t.includes("b") && s.includes("p"))) {
      return {
        errorType: "consonant",
        guide,
        tip: `انتبه للفرق بين P و B في «${targetWord}»: حرف P يخرج معه نفخة هواء خفيفة من الشفتين.`,
      };
    }
    if ((t.includes("v") && s.includes("f")) || (t.includes("f") && s.includes("v"))) {
      return {
        errorType: "consonant",
        guide,
        tip: `انتبه للفرق بين V و F في «${targetWord}»: ضع الأسنان العليا على الشفة السفلى مع اهتزاز صوتي لحرف V.`,
      };
    }
    if (t.includes("th") && !s.includes("th")) {
      return {
        errorType: "consonant",
        guide,
        tip: `في «${targetWord}» أخرج طرف اللسان قليلاً بين الأسنان لنطق (th) كالثاء أو الذال بدل S/Z.`,
      };
    }
    if ((t.includes("ch") && s.includes("sh")) || (t.includes("sh") && s.includes("ch"))) {
      return {
        errorType: "consonant",
        guide,
        tip: `فرّق بين (ch = تش) و (sh = ش) في كلمة «${targetWord}».`,
      };
    }
  }

  // 4. Vowel difference (same consonant skeleton, different vowels)
  const tCons = t.replace(/[aeiouy]/g, "");
  const sCons = s.replace(/[aeiouy]/g, "");
  if (tCons.length >= 2 && tCons === sCons) {
    return {
      errorType: "vowel",
      guide,
      tip: `الحروف الساكنة صحيحة في «${targetWord}»، لكن صوت المد/العلة اختلف قليلاً. استمع للكلمة وكررها ببطء.`,
    };
  }

  // 5. Partial similarity -> consonant or substituted
  const sim = wordSimilarity(targetWord, spokenWord, lang);
  if (sim >= 0.5) {
    return {
      errorType: "consonant",
      guide,
      tip: `اقتربت كثيراً من «${targetWord}» لكنها التُقطت كـ «${spokenWord}». استمع لنطقها ببطء وكرّرها.`,
    };
  }

  return {
    errorType: "substituted",
    guide,
    tip: `سُمعت «${spokenWord}» بدلاً من «${targetWord}». اضغط على الكلمة للاستماع لنطقها الدقيق.`,
  };
}

/**
 * Optimal Needleman-Wunsch alignment between target tokens and spoken tokens.
 * Handles contractions ("don't" <-> "do not") cleanly without shifting later words.
 */
function alignTargetToSpoken(
  targetTokens: Array<{ targetWord: string; cleanWord: string }>,
  spokenTokens: string[],
  lang: string,
): Array<{ matchedSpoken: string; score: number }> {
  const m = targetTokens.length;
  const n = spokenTokens.length;

  // Expand contractions into a helper matching view while keeping original target indices
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(-1e9));
  const trace: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  // trace codes: 1 = diag (1-to-1), 2 = skip target (up), 3 = extra spoken (left), 4 = 1 target <-> 2 spoken (contraction)

  dp[0][0] = 0;
  for (let i = 1; i <= m; i += 1) {
    dp[i][0] = dp[i - 1][0] - 0.55;
    trace[i][0] = 2;
  }
  for (let j = 1; j <= n; j += 1) {
    dp[0][j] = dp[0][j - 1] - 0.22;
    trace[0][j] = 3;
  }

  for (let i = 1; i <= m; i += 1) {
    const tWord = targetTokens[i - 1].cleanWord;
    const tNorm = normalizeWordForComparison(tWord, lang);
    const contractionParts =
      lang === "en" || lang === "en-gb" ? ENGLISH_CONTRACTIONS[tNorm] : undefined;

    for (let j = 1; j <= n; j += 1) {
      const sWord = spokenTokens[j - 1];
      const sim = wordSimilarity(tWord, sWord, lang);
      const matchGain = sim >= 0.72 ? sim * 2.0 : sim * 1.1 - 0.45;

      let best = dp[i - 1][j - 1] + matchGain;
      let move = 1;

      const skipTarget = dp[i - 1][j] - 0.55;
      if (skipTarget > best) {
        best = skipTarget;
        move = 2;
      }

      const skipSpoken = dp[i][j - 1] - 0.22;
      if (skipSpoken > best) {
        best = skipSpoken;
        move = 3;
      }

      // Check contraction match: e.g. target "don't" <-> spoken ["do", "not"]
      if (contractionParts && contractionParts.length === 2 && j >= 2) {
        const s1 = wordSimilarity(contractionParts[0], spokenTokens[j - 2], lang);
        const s2 = wordSimilarity(contractionParts[1], spokenTokens[j - 1], lang);
        const avg = (s1 + s2) / 2;
        if (avg >= 0.78) {
          const cand = dp[i - 1][j - 2] + avg * 2.1;
          if (cand > best) {
            best = cand;
            move = 4;
          }
        }
      }

      dp[i][j] = best;
      trace[i][j] = move;
    }
  }

  const aligned: Array<{ matchedSpoken: string; score: number }> = new Array(m);
  let i = m;
  let j = n;
  while (i > 0) {
    const move = trace[i][j];
    if (move === 4 && j >= 2) {
      aligned[i - 1] = {
        matchedSpoken: `${spokenTokens[j - 2]} ${spokenTokens[j - 1]}`,
        score: 1,
      };
      i -= 1;
      j -= 2;
    } else if (move === 1 && j > 0) {
      const sw = spokenTokens[j - 1];
      aligned[i - 1] = {
        matchedSpoken: sw,
        score: wordSimilarity(targetTokens[i - 1].cleanWord, sw, lang),
      };
      i -= 1;
      j -= 1;
    } else if (move === 3 && j > 0) {
      j -= 1;
    } else {
      aligned[i - 1] = { matchedSpoken: "", score: 0 };
      i -= 1;
    }
  }

  return aligned;
}

/**
 * Live karaoke matcher: returns Set of target word indices already matched while reading.
 */
export function computeLiveMatchedIndices(
  targetLine: string,
  liveTranscript: string,
  lang = "en",
): Set<number> {
  const matched = new Set<number>();
  const targetTokens = tokenizeReadingLine(targetLine, lang);
  const spokenTokens = expandSpokenWords(liveTranscript, lang);
  if (targetTokens.length === 0 || spokenTokens.length === 0) return matched;

  const aligned = alignTargetToSpoken(targetTokens, spokenTokens, lang);
  aligned.forEach((a, idx) => {
    if (a.score >= 0.74) matched.add(idx);
  });
  return matched;
}

/**
 * Zero-quota, ultra-fast (<5ms) phonetic pronunciation evaluator.
 * Evaluates multiple SpeechRecognition alternatives and picks the highest-accuracy fair alignment.
 */
export function evaluateReadingLocally(params: {
  targetLine: string;
  transcript: string;
  alternatives?: string[];
  lang?: string;
  durationMs?: number;
}): LocalReadingEvaluation {
  const lang = (params.lang || "en").trim().toLowerCase();
  const targetTokens = tokenizeReadingLine(params.targetLine, lang);
  const candidates = Array.from(
    new Set(
      [params.transcript, ...(params.alternatives ?? [])]
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );

  if (targetTokens.length === 0) {
    return {
      overallOk: true,
      accuracyPct: 100,
      heardText: candidates[0] ?? "",
      words: [],
      tutorFeedback: "السطر فارغ.",
      speakSummary: "",
      engine: "instant-local",
    };
  }

  if (candidates.length === 0) {
    return {
      overallOk: false,
      accuracyPct: 0,
      heardText: "لم يُلتقط كلام واضح",
      words: targetTokens.map((tok, i) => ({
        index: i,
        targetWord: tok.targetWord,
        cleanWord: tok.cleanWord,
        status: "wrong",
        errorType: "skipped",
        ipa: "",
        spokenAs: "لم تُقرأ",
        phoneticArabic: buildSyllableGuide(tok.cleanWord, lang),
        correctionTip: "اقترب قليلاً من الميكروفون واقرأ الكلمة بصوت واضح.",
      })),
      tutorFeedback: "لم نلتقط كلمات واضحة. قرّب الميكروفون قليلاً وتكلّم بهدوء ووضوح.",
      speakSummary: "لم نلتقط صوتاً واضحاً، حاول مرة أخرى.",
      matchedCount: 0,
      engine: "instant-local",
    };
  }

  // Evaluate each candidate alternative and pick the highest fair score (prevents STT homophone glitches)
  let bestTranscript = candidates[0];
  let bestAligned = alignTargetToSpoken(
    targetTokens,
    expandSpokenWords(candidates[0], lang),
    lang,
  );
  let bestSum = bestAligned.reduce((acc, item) => acc + item.score, 0);

  for (let c = 1; c < candidates.length; c += 1) {
    const altAligned = alignTargetToSpoken(
      targetTokens,
      expandSpokenWords(candidates[c], lang),
      lang,
    );
    const altSum = altAligned.reduce((acc, item) => acc + item.score, 0);
    if (altSum > bestSum) {
      bestSum = altSum;
      bestAligned = altAligned;
      bestTranscript = candidates[c];
    }
  }

  // Also allow individual word-level rescue if another STT alternative heard that exact word clearly
  if (candidates.length > 1) {
    const altWordSets = candidates.slice(1).map((c) => expandSpokenWords(c, lang));
    for (let i = 0; i < targetTokens.length; i += 1) {
      if (bestAligned[i].score >= 0.78) continue;
      for (const altWords of altWordSets) {
        const altMatch = altWords.find(
          (w) => wordSimilarity(targetTokens[i].cleanWord, w, lang) >= 0.9,
        );
        if (altMatch) {
          bestAligned[i] = { matchedSpoken: altMatch, score: 0.95 };
          break;
        }
      }
    }
  }

  let matchedCount = 0;
  const words: LocalWordEvaluation[] = targetTokens.map((tok, i) => {
    const item = bestAligned[i] ?? { matchedSpoken: "", score: 0 };
    // Fair threshold: short 1-3 letter words need >=0.85, longer words >=0.75
    const threshold = tok.cleanWord.length <= 3 ? 0.85 : 0.75;
    const isOk = item.score >= threshold;
    if (isOk) {
      matchedCount += 1;
      return {
        index: i,
        targetWord: tok.targetWord,
        cleanWord: tok.cleanWord,
        status: "ok",
        errorType: "none",
        ipa: "",
        spokenAs: item.matchedSpoken || tok.cleanWord,
        phoneticArabic: "",
        correctionTip: "",
      };
    }

    const diag = diagnoseMistake(tok.cleanWord, item.matchedSpoken, lang);
    return {
      index: i,
      targetWord: tok.targetWord,
      cleanWord: tok.cleanWord,
      status: "wrong",
      errorType: diag.errorType,
      ipa: "",
      spokenAs: item.matchedSpoken || "لم تُقرأ",
      phoneticArabic: diag.guide,
      correctionTip: diag.tip,
    };
  });

  const accuracyPct = Math.round((matchedCount / targetTokens.length) * 100);
  const wrongWords = words.filter((w) => w.status === "wrong");
  const overallOk = wrongWords.length === 0 || (accuracyPct >= 90 && wrongWords.length <= 1);

  const spokenWordCount = expandSpokenWords(bestTranscript, lang).length;
  const wpm =
    params.durationMs && params.durationMs >= 1000 && spokenWordCount > 0
      ? Math.min(260, Math.round((spokenWordCount / (params.durationMs / 1000)) * 60))
      : undefined;

  let tutorFeedback = "";
  let speakSummary = "";

  if (wrongWords.length === 0) {
    tutorFeedback =
      wpm && wpm >= 95
        ? `قراءة ممتازة وطلاقة رائعة (${wpm} كلمة/دقيقة)! نطقت جميع الكلمات بدقة كاملة.`
        : "قراءة ممتازة! نطقت كل كلمات السطر بوضوح ودقة عالية. يمكنك الانتقال للسطر التالي.";
    speakSummary = "أحسنت! قراءتك ممتازة وواضحة جداً.";
  } else if (accuracyPct >= 80) {
    const focusList = wrongWords
      .slice(0, 2)
      .map((w) => `«${w.cleanWord}»`)
      .join(" و ");
    tutorFeedback = `أداء قوي جداً (${accuracyPct}%)! ركّز فقط على تحسين نطق ${focusList} بالضغط عليها للاستماع ثم كرّر السطر.`;
    speakSummary = `قراءة جميلة، انتبه فقط لكلمة ${wrongWords[0].cleanWord}.`;
  } else if (accuracyPct >= 50) {
    const focusList = wrongWords
      .slice(0, 3)
      .map((w) => `«${w.cleanWord}»`)
      .join("، ");
    tutorFeedback = `بداية جيدة (${accuracyPct}%). استمع للسطر بسرعة بطيئة (0.7×) ثم تدرّب على: ${focusList}.`;
    speakSummary = "بداية جيدة، استمع للسطر ببطء ثم أعد المحاولة.";
  } else {
    tutorFeedback =
      "يبدو أن الجملة كانت سريعة أو الصوت كان منخفضاً. استمع للنطق الصحيح أولاً ثم اقرأ كلمة بكلمة بهدوء.";
    speakSummary = "استمع للسطر أولاً ثم اقرأه ببطء ووضوح.";
  }

  return {
    overallOk,
    accuracyPct,
    heardText: bestTranscript,
    words,
    tutorFeedback,
    speakSummary,
    wpm,
    matchedCount,
    engine: "instant-local",
  };
}
