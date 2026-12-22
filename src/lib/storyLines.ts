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

function splitAtMinorPunct(raw: string, minChunkLen: number): string[] {
  const s = (raw || "").trim();
  if (!s) return [];
  const rawParts: string[] = [];
  let start = 0;
  const re = /[,،、;؛:—–]+(?:\s+)?/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(s)) !== null) {
    const endIdx = match.index + match[0].length;
    const chunk = s.slice(start, endIdx).trim();
    if (chunk) rawParts.push(chunk);
    start = endIdx;
  }
  const rest = s.slice(start).trim();
  if (rest) rawParts.push(rest);
  if (rawParts.length <= 1) return [s];

  const merged: string[] = [];
  for (const part of rawParts) {
    if (merged.length > 0 && part.length < minChunkLen) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${part}`.replace(/\s+/g, " ").trim();
    } else if (merged.length > 0 && merged[merged.length - 1].length < minChunkLen) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${part}`.replace(/\s+/g, " ").trim();
    } else {
      merged.push(part);
    }
  }
  return merged.length ? merged : [s];
}

function expandArabicSentencesIfNeeded(arabicSents: string[], targetCount: number): string[] {
  if (arabicSents.length === 0 || arabicSents.length >= targetCount) return arabicSents;
  const out = [...arabicSents];
  while (out.length < targetCount) {
    let bestIdx = -1;
    let bestLen = 0;
    for (let i = 0; i < out.length; i++) {
      if (out[i].length > 52 && out[i].length > bestLen) {
        const parts = splitAtMinorPunct(out[i], 16);
        if (parts.length > 1) {
          bestIdx = i;
          bestLen = out[i].length;
        }
      }
    }
    if (bestIdx === -1) break;
    const parts = splitAtMinorPunct(out[bestIdx], 16);
    out.splice(bestIdx, 1, ...parts);
  }
  return out;
}

function splitPronByRatios(
  pron: string,
  weights: number[],
  targetChunks?: string[],
  allowCommaSplit = true,
): string[] {
  const cleanPron = (pron || "").trim();
  if (!cleanPron) return weights.map(() => "");
  if (weights.length <= 1) return [cleanPron];

  if (allowCommaSplit) {
    const clauses = splitAtMinorPunct(cleanPron, 8);
    if (clauses.length === weights.length) {
      return clauses;
    }
  }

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

function splitTargetNearMidpoint(text: string): [string, string] | null {
  const s = text.trim();
  const isCjkNoSpace = CJK_KANA_HAN_RE.test(s) && !/\s/.test(s);

  if (isCjkNoSpace) {
    if (s.length <= 28) return null;
    const mid = Math.floor(s.length / 2);
    const minPos = Math.max(8, Math.floor(s.length * 0.34));
    const maxPos = Math.min(s.length - 8, Math.ceil(s.length * 0.66));
    const breakChars = new Set(["、", "，", "は", "が", "を", "に", "で", "と", "も", "の", "て", "的", "了", "在", "和", "而"]);
    let bestPos = -1;
    let bestDist = Infinity;
    for (let i = minPos; i <= maxPos; i++) {
      if (breakChars.has(s[i])) {
        const d = Math.abs(i + 1 - mid);
        if (d < bestDist) {
          bestDist = d;
          bestPos = i + 1;
        }
      }
    }
    if (bestPos === -1) bestPos = mid;
    const a = s.slice(0, bestPos).trim();
    const b = s.slice(bestPos).trim();
    if (a.length >= 7 && b.length >= 7) return [a, b];
    return null;
  }

  const maxLen = HANGUL_RE.test(s) ? 30 : 48;
  if (s.length <= maxLen) return null;
  const words = s.split(/\s+/).filter(Boolean);
  if (words.length < 4) return null;

  const connectors = new Set([
    "and", "but", "so", "or", "yet", "that", "which", "who", "when", "while", "because", "although", "if",
    "to", "for", "with", "without", "from", "into", "after", "before", "until",
    "y", "pero", "que", "cuando", "porque", "para", "con", "sin",
    "et", "mais", "que", "quand", "pour", "avec", "sans",
    "und", "aber", "dass", "wenn", "weil", "mit", "für",
    "e", "ma", "che", "quando", "per", "con",
    "ve", "ama", "için", "ile",
    "и", "но", "что", "когда", "чтобы", "для",
  ]);

  let bestWordIdx = -1;
  let bestScore = Infinity;
  const totalLen = s.length;
  let running = 0;
  for (let i = 0; i < words.length - 1; i++) {
    running += words[i].length + (i > 0 ? 1 : 0);
    const ratio = running / totalLen;
    if (ratio < 0.3 || ratio > 0.72) continue;
    const nextClean = words[i + 1].toLowerCase().replace(/[^\p{L}]/gu, "");
    const bonus = connectors.has(nextClean) ? -0.14 : 0;
    const score = Math.abs(ratio - 0.5) + bonus;
    if (score < bestScore) {
      bestScore = score;
      bestWordIdx = i + 1;
    }
  }
  if (bestWordIdx === -1) return null;
  const a = words.slice(0, bestWordIdx).join(" ").trim();
  const b = words.slice(bestWordIdx).join(" ").trim();
  if (a.length >= 10 && b.length >= 10) return [a, b];
  return null;
}

function splitArabicNearMidpoint(arabic: string): [string, string] | null {
  const s = (arabic || "").trim();
  if (s.length < 24) return null;

  const punctClauses = splitAtMinorPunct(s, 10);
  if (punctClauses.length === 2) return [punctClauses[0], punctClauses[1]];
  if (punctClauses.length > 2) {
    const mid = Math.ceil(punctClauses.length / 2);
    return [punctClauses.slice(0, mid).join(" "), punctClauses.slice(mid).join(" ")];
  }

  const words = s.split(/\s+/).filter(Boolean);
  if (words.length < 4) return null;

  const arConnectors = new Set(["ثم", "لكن", "لأن", "عندما", "بينما", "حتى", "التي", "الذي", "إذ", "حيث", "قبل", "بعد", "مع", "بدون"]);
  let bestWordIdx = -1;
  let bestScore = Infinity;
  let running = 0;
  for (let i = 0; i < words.length - 1; i++) {
    running += words[i].length + (i > 0 ? 1 : 0);
    const ratio = running / s.length;
    if (ratio < 0.32 || ratio > 0.7) continue;
    const w = words[i + 1];
    const startsWithWaOrFa = (w.startsWith("و") || w.startsWith("ف")) && w.length >= 3;
    const bonus = arConnectors.has(w) ? -0.18 : startsWithWaOrFa ? -0.1 : 0;
    const score = Math.abs(ratio - 0.5) + bonus;
    if (score < bestScore) {
      bestScore = score;
      bestWordIdx = i + 1;
    }
  }
  if (bestWordIdx === -1) return null;
  const a = words.slice(0, bestWordIdx).join(" ").trim();
  const b = words.slice(bestWordIdx).join(" ").trim();
  if (a.length >= 8 && b.length >= 8) return [a, b];
  return null;
}

function refineClauseChunks(
  text: string,
  pron: string,
  arabic: string,
  depth = 0,
): Array<{ text: string; pron: string; arabic: string }> {
  const t = text.trim();
  const p = pron.trim();
  const a = arabic.trim();

  const isCjk = CJK_KANA_HAN_RE.test(t);
  const isHangul = HANGUL_RE.test(t);
  const limit = isCjk ? 22 : isHangul ? 28 : 44;

  if (t.length <= limit || depth >= 2) {
    return [{ text: t, pron: p, arabic: a }];
  }

  // First try splitting along minor punctuation clauses when Arabic also breaks into clauses
  if (depth === 0) {
    const minT = isCjk ? 7 : 12;
    const tClauses = splitAtMinorPunct(t, minT);
    const aClauses = splitAtMinorPunct(a, 12);
    if (tClauses.length >= 2 && aClauses.length >= 2) {
      const paired =
        tClauses.length === aClauses.length
          ? tClauses.map((tc, i) => ({ text: tc, arabic: aClauses[i] }))
          : tClauses.length > aClauses.length
            ? alignSentencesDP(tClauses, aClauses).map((pair) => ({
                text: pair.longText,
                arabic: pair.shortText,
              }))
            : alignSentencesDP(aClauses, tClauses).map((pair) => ({
                text: pair.shortText,
                arabic: pair.longText,
              }));
      const pAligned = splitPronByRatios(
        p,
        paired.map((x) => x.text.length),
        paired.map((x) => x.text),
        true,
      );
      const out: Array<{ text: string; pron: string; arabic: string }> = [];
      for (let i = 0; i < paired.length; i++) {
        out.push(...refineClauseChunks(paired[i].text, pAligned[i] ?? "", paired[i].arabic, depth + 1));
      }
      return out;
    }
  }

  // If sentence/clause is still long and both target & Arabic split cleanly near midpoint, split once more
  const hardLimit = isCjk ? 28 : isHangul ? 34 : 56;
  if (t.length > hardLimit) {
    const tSplit = splitTargetNearMidpoint(t);
    const aSplit = splitArabicNearMidpoint(a);
    if (tSplit && aSplit) {
      const pSplit = splitPronByRatios(
        p,
        [tSplit[0].length, tSplit[1].length],
        [tSplit[0], tSplit[1]],
        false,
      );
      return [
        ...refineClauseChunks(tSplit[0], pSplit[0] ?? "", aSplit[0], depth + 1),
        ...refineClauseChunks(tSplit[1], pSplit[1] ?? "", aSplit[1], depth + 1),
      ];
    }
  }

  return [{ text: t, pron: p, arabic: a }];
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

    const baseArabicSents = splitStorySentences(rawArabic);
    const arabicSents = expandArabicSentencesIfNeeded(baseArabicSents, targetSents.length);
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
      );
    }

    for (let i = 0; i < paired.length; i++) {
      const refined = refineClauseChunks(
        paired[i].text,
        pronForPaired[i] ?? "",
        paired[i].arabic,
      );
      for (const chunk of refined) {
        if (!chunk.text) continue;
        out.push({
          index: out.length,
          paragraphIndex: pIdx,
          text: chunk.text,
          arabic: chunk.arabic,
          pron: chunk.pron,
        });
      }
    }
  }

  return out;
}
