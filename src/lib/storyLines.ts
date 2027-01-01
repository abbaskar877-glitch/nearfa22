import type { StoryFull } from "./queries";

export interface StoryLineItem {
  index: number;
  paragraphIndex: number;
  text: string;
  arabic: string;
  pron: string;
}

const HAS_LETTER_OR_DIGIT_RE = /[\p{L}\p{N}]/u;
const CJK_KANA_HAN_RE = /[\u3040-\u30FF\u4E00-\u9FFF]/;
const HANGUL_RE = /[\uAC00-\uD7AF]/;

function cleanEscapedText(raw: string): string {
  return (raw || "").replace(/\\"/g, '"').replace(/\s+/g, " ").trim();
}

export function splitStorySentences(raw: string): string[] {
  const cleaned = cleanEscapedText(raw);
  if (!cleaned) return [];

  const protectedText = cleaned
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e)\./gi, "$1\u0000")
    .replace(/\b([A-Z])\.(\s*)([A-Z])\./g, "$1\u0000$2$3\u0000")
    .replace(/(^|[\s"'“‘«(])([A-HJ-Z])\.(?=\s+[A-Z]\.|\s+[A-Z][a-z]|\s*['"”’»),;:])/g, "$1$2\u0000")
    .replace(/(^|[\s"'“‘«(])([أابتثجحخدذرزسشصضطظعغفقكلمنهوي])\.(?=\s*[أابتثجحخدذرزسشصضطظعغفقكلمنهوي]|\s*['"”’»)،,;:])/g, "$1$2\u0000")
    .replace(/(^|\s)(د|أ|م|ص|ت)\./g, "$1$2\u0000")
    .replace(/(\d)\.(\d)/g, "$1\u0000$2");

  const out: string[] = [];
  let start = 0;
  const re = /[.!?…؟。！？]+(?:["”’»')\]」』】〉》-]+)?/g;
  let match: RegExpExecArray | null;

  while ((match = re.exec(protectedText)) !== null) {
    const endIdx = match.index + match[0].length;
    const after = protectedText.slice(endIdx);
    const trimmedAfter = after.replace(/^\s+/, "");

    // Avoid splitting inside dialogue tag like: "Where are you?" he called.
    if (/[!?]/.test(match[0]) && /^[a-z]/.test(trimmedAfter)) continue;
    // Keep Japanese quote + speaker tag together: 「...？」と彼は...
    if ((match[0].endsWith("」") || match[0].endsWith("』")) && /^と/.test(trimmedAfter)) {
      continue;
    }
    if (
      match[0].startsWith("...") &&
      trimmedAfter &&
      !/^[A-Z“"«「『\u0600-\u06FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(trimmedAfter)
    ) {
      continue;
    }

    const chunk = protectedText.slice(start, endIdx).replace(/\u0000/g, ".").trim();
    if (chunk) {
      if (!HAS_LETTER_OR_DIGIT_RE.test(chunk) && out.length > 0) {
        out[out.length - 1] = `${out[out.length - 1]}${chunk}`;
      } else if (HAS_LETTER_OR_DIGIT_RE.test(chunk)) {
        out.push(chunk);
      }
    }
    start = endIdx;
  }

  const rest = protectedText.slice(start).replace(/\u0000/g, ".").trim();
  if (rest) {
    if (!HAS_LETTER_OR_DIGIT_RE.test(rest) && out.length > 0) {
      out[out.length - 1] = `${out[out.length - 1]}${rest}`;
    } else if (HAS_LETTER_OR_DIGIT_RE.test(rest)) {
      out.push(rest);
    }
  }

  return out;
}

/**
 * Aligns two sentence arrays of lengths M and N into K = min(M, N) paired groups
 * using dynamic programming over cumulative character-length ratios.
 * Whole sentences are NEVER cut mid-sentence.
 */
function alignSentencesDP(longer: string[], shorter: string[]): Array<{ longText: string; shortText: string }> {
  const M = longer.length;
  const N = shorter.length;
  if (M === 0 || N === 0) return [];
  if (M === N) {
    return longer.map((l, i) => ({ longText: l, shortText: shorter[i] }));
  }

  const cumLong = [0];
  for (const s of longer) cumLong.push(cumLong[cumLong.length - 1] + Math.max(1, s.length));
  const totalLong = cumLong[M] || 1;

  const cumShort = [0];
  for (const s of shorter) cumShort.push(cumShort[cumShort.length - 1] + Math.max(1, s.length));
  const totalShort = cumShort[N] || 1;

  const INF = 1e9;
  const dp: number[][] = Array.from({ length: M + 1 }, () => Array(N + 1).fill(INF));
  const back: number[][] = Array.from({ length: M + 1 }, () => Array(N + 1).fill(0));
  dp[0][0] = 0;

  for (let j = 1; j <= N; j++) {
    const targetRatio = cumShort[j] / totalShort;
    for (let i = j; i <= M - (N - j); i++) {
      const longRatio = cumLong[i] / totalLong;
      const err = Math.abs(longRatio - targetRatio);
      for (let prev = j - 1; prev < i; prev++) {
        const cost = dp[prev][j - 1] + err;
        if (cost < dp[i][j]) {
          dp[i][j] = cost;
          back[i][j] = prev;
        }
      }
    }
  }

  const bounds: number[] = Array(N + 1).fill(0);
  bounds[N] = M;
  let cur = M;
  for (let j = N; j >= 1; j--) {
    cur = back[cur][j];
    bounds[j - 1] = cur;
  }

  const result: Array<{ longText: string; shortText: string }> = [];
  for (let j = 0; j < N; j++) {
    result.push({
      longText: longer.slice(bounds[j], bounds[j + 1]).join(" "),
      shortText: shorter[j],
    });
  }
  return result;
}

function splitPronByRatios(
  pron: string,
  weights: number[],
  targetChunks?: string[],
): string[] {
  const cleanPron = (pron || "").trim();
  if (!cleanPron) return weights.map(() => "");
  if (weights.length <= 1) return [cleanPron];

  const words = cleanPron.split(/\s+/).filter(Boolean);
  if (words.length <= weights.length) {
    return weights.map((_, i) => words[i] ?? "");
  }

  // Exact word-count alignment for space-separated languages (EN, ES, FR, DE, IT, RU, TR, FA, KO)
  if (targetChunks && targetChunks.length === weights.length && targetChunks.every((c) => /\s/.test(c.trim()))) {
    const tWordCounts = targetChunks.map((c) => c.trim().split(/\s+/).filter(Boolean).length);
    const totalTargetWords = tWordCounts.reduce((a, b) => a + b, 0);
    if (totalTargetWords === words.length) {
      const exact: string[] = [];
      let idx = 0;
      for (const wc of tWordCounts) {
        exact.push(words.slice(idx, idx + wc).join(" "));
        idx += wc;
      }
      return exact;
    }
  }

  const totalW = weights.reduce((a, b) => a + Math.max(1, b), 0) || 1;
  const out: string[] = [];
  let cursor = 0;
  let accW = 0;
  for (let i = 0; i < weights.length; i++) {
    accW += Math.max(1, weights[i]);
    const targetWordIdx =
      i === weights.length - 1
        ? words.length
        : Math.max(
            cursor + 1,
            Math.min(words.length - (weights.length - 1 - i), Math.round((accW / totalW) * words.length)),
          );
    out.push(words.slice(cursor, targetWordIdx).join(" "));
    cursor = targetWordIdx;
  }
  return out;
}

export function splitStoryIntoLines(story: StoryFull): StoryLineItem[] {
  const lines = story.version?.lines ?? [];
  const prons = story.version?.pron ?? [];
  const arabics = story.arabic?.lines ?? [];
  const out: StoryLineItem[] = [];

  for (let pIdx = 0; pIdx < lines.length; pIdx++) {
    const rawTarget = lines[pIdx] ?? "";
    const rawArabic = arabics[pIdx] ?? "";
    const rawPron = prons[pIdx] ?? "";

    const targetSents = splitStorySentences(rawTarget);
    if (targetSents.length === 0) continue;

    const arabicSents = splitStorySentences(rawArabic);
    const pronSents = splitStorySentences(rawPron);

    let paired: Array<{ text: string; arabic: string }>;
    if (arabicSents.length === 0) {
      paired = targetSents.map((t) => ({ text: t, arabic: cleanEscapedText(rawArabic) }));
    } else if (targetSents.length === arabicSents.length) {
      paired = targetSents.map((t, i) => ({ text: t, arabic: arabicSents[i] }));
    } else if (targetSents.length > arabicSents.length) {
      paired = alignSentencesDP(targetSents, arabicSents).map((p) => ({
        text: p.longText,
        arabic: p.shortText,
      }));
    } else {
      paired = alignSentencesDP(arabicSents, targetSents).map((p) => ({
        text: p.shortText,
        arabic: p.longText,
      }));
    }

    let pronForPaired: string[];
    if (pronSents.length === 0) {
      pronForPaired = paired.map(() => cleanEscapedText(rawPron));
    } else if (pronSents.length === paired.length) {
      pronForPaired = pronSents;
    } else if (pronSents.length > paired.length) {
      pronForPaired = alignSentencesDP(
        pronSents,
        paired.map((p) => p.text),
      ).map((p) => p.longText);
    } else {
      pronForPaired = splitPronByRatios(
        cleanEscapedText(rawPron),
        paired.map((p) => p.text.length),
        paired.map((p) => p.text),
      );
    }

    for (let i = 0; i < paired.length; i++) {
      if (!paired[i].text) continue;
      out.push({
        index: out.length,
        paragraphIndex: pIdx,
        text: paired[i].text,
        arabic: paired[i].arabic,
        pron: pronForPaired[i] ?? "",
      });
    }
  }

  return out;
}
