/**
 * Advanced multilingual & Arabic-aware smart search engine.
 * Supports:
 * - Deep Arabic normalization (tashkeel, tatweel, alef variants, teh marbuta, alef maqsura, Persian yeh/kaf, optional "ال" prefix)
 * - Latin / European diacritic folding (NFD combining mark removal) + NFKC normalization (CJK/Kana/Cyrillic safe)
 * - Multi-token AND/OR matching across target word, Arabic meaning, pronunciation, IPA, and examples
 * - Ranked relevance scoring (exact > prefix > word boundary > all tokens > substring > pron/example > fuzzy)
 * - Bounded Damerau-Levenshtein typo tolerance & token highlighting ranges
 */

const ARABIC_DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const LATIN_COMBINING_RE = /[\u0300-\u036f]/g;
const PUNCT_TO_SPACE_RE = /[^\p{L}\p{N}]+/gu;

export function normalizeSearchText(input: string): string {
  if (!input) return "";
  return input
    .normalize("NFKC")
    .replace(ARABIC_DIACRITICS_RE, "")
    .replace(/\u0640/g, "") // tatweel
    .replace(/[أإآٱٲٳ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ی/g, "ي")
    .replace(/ک/g, "ك")
    .replace(/گ/g, "ك")
    .replace(/پ/g, "ب")
    .replace(/چ/g, "ج")
    .replace(/ژ/g, "ز")
    .normalize("NFD")
    .replace(LATIN_COMBINING_RE, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(PUNCT_TO_SPACE_RE, " ")
    .trim();
}

export function stripArabicAl(normalized: string): string {
  if (!normalized) return "";
  return normalized
    .split(" ")
    .map((tok) => (tok.length > 3 && tok.startsWith("ال") ? tok.slice(2) : tok))
    .join(" ");
}

export function tokenizeNormalized(normalized: string): string[] {
  if (!normalized) return [];
  return normalized.split(/\s+/).filter(Boolean);
}

/**
 * Bounded Optimal String Alignment (Damerau-Levenshtein) distance with early exit.
 * Returns maxDist + 1 if distance exceeds maxDist.
 */
export function boundedEditDistance(a: string, b: string, maxDist: number): number {
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (a === b) return 0;
  if (lenA === 0) return lenB <= maxDist ? lenB : maxDist + 1;
  if (lenB === 0) return lenA <= maxDist ? lenA : maxDist + 1;

  const d: number[][] = Array.from({ length: lenA + 1 }, () => new Array(lenB + 1).fill(0));
  for (let i = 0; i <= lenA; i++) d[i][0] = i;
  for (let j = 0; j <= lenB; j++) d[0][j] = j;

  for (let i = 1; i <= lenA; i++) {
    let rowMin = maxDist + 1;
    const chA = a[i - 1];
    for (let j = 1; j <= lenB; j++) {
      const chB = b[j - 1];
      const cost = chA === chB ? 0 : 1;
      let val = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && chA === b[j - 2] && a[i - 2] === chB) {
        val = Math.min(val, d[i - 2][j - 2] + 1);
      }
      d[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return d[lenA][lenB];
}

export interface ParsedSearchQuery {
  raw: string;
  rawLower: string;
  norm: string;
  normNoAl: string;
  tokens: string[];
  tokensNoAl: string[];
  numericId: string | null;
}

export function parseSearchQuery(rawQuery: string): ParsedSearchQuery {
  const raw = rawQuery.trim();
  const rawLower = raw.toLowerCase();
  const norm = normalizeSearchText(raw);
  const normNoAl = stripArabicAl(norm);
  const tokens = tokenizeNormalized(norm);
  const tokensNoAl = tokenizeNormalized(normNoAl);
  const idMatch = raw.match(/^#?(\d+)$/);
  return {
    raw,
    rawLower,
    norm,
    normNoAl,
    tokens,
    tokensNoAl,
    numericId: idMatch ? idMatch[1] : null,
  };
}

export interface SearchCandidateFields {
  target: string;
  meaning: string;
  pron?: string;
  extra?: string;
  id?: string | number;
  rank?: number;
  levelCode?: string;
  pos?: string;
}

export interface PrecomputedSearchFields {
  rawTargetLower: string;
  normTarget: string;
  normTargetNoAl: string;
  targetTokens: string[];
  targetTokensNoAl: string[];
  normMeaning: string;
  normMeaningNoAl: string;
  meaningTokens: string[];
  meaningTokensNoAl: string[];
  normPron: string;
  normExtra: string;
  normCombined: string;
  normCombinedNoAl: string;
  idStr: string;
  rankStr: string;
  normLevel: string;
  normPos: string;
}

export function precomputeSearchFields(fields: SearchCandidateFields): PrecomputedSearchFields {
  const rawTargetLower = (fields.target || "").trim().toLowerCase();
  const normTarget = normalizeSearchText(fields.target || "");
  const normTargetNoAl = stripArabicAl(normTarget);
  const normMeaning = normalizeSearchText(fields.meaning || "");
  const normMeaningNoAl = stripArabicAl(normMeaning);
  const normPron = normalizeSearchText(fields.pron || "");
  const normExtra = normalizeSearchText(fields.extra || "");
  const normPos = normalizeSearchText(fields.pos || "");
  const normLevel = normalizeSearchText(fields.levelCode || "");
  const normCombined = [normTarget, normMeaning, normPron, normExtra, normPos]
    .filter(Boolean)
    .join(" ");
  const normCombinedNoAl = [normTargetNoAl, normMeaningNoAl, normPron, normExtra, normPos]
    .filter(Boolean)
    .join(" ");

  return {
    rawTargetLower,
    normTarget,
    normTargetNoAl,
    targetTokens: tokenizeNormalized(normTarget),
    targetTokensNoAl: tokenizeNormalized(normTargetNoAl),
    normMeaning,
    normMeaningNoAl,
    meaningTokens: tokenizeNormalized(normMeaning),
    meaningTokensNoAl: tokenizeNormalized(normMeaningNoAl),
    normPron,
    normExtra,
    normCombined,
    normCombinedNoAl,
    idStr: fields.id !== undefined ? String(fields.id) : "",
    rankStr: fields.rank !== undefined ? String(fields.rank) : "",
    normLevel,
    normPos,
  };
}

export type MatchKind = "exact" | "prefix" | "word" | "tokens" | "substring" | "fuzzy" | "none";

export interface SearchScoreResult {
  score: number;
  kind: MatchKind;
}

function hasWordBoundaryToken(tokens: string[], token: string): boolean {
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === token) return true;
  }
  return false;
}

function hasPrefixToken(tokens: string[], token: string): boolean {
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].startsWith(token)) return true;
  }
  return false;
}

export function scoreSearchCandidate(
  entry: PrecomputedSearchFields,
  query: ParsedSearchQuery,
  options: { fuzzy?: boolean; exactOnly?: boolean } = {},
): SearchScoreResult {
  if (!query.raw) return { score: 1, kind: "exact" };

  // 1. Exact ID or Rank match (#120 or 120)
  if (query.numericId) {
    if (entry.idStr === query.numericId || entry.rankStr === query.numericId) {
      return { score: 1200, kind: "exact" };
    }
  }

  const qNorm = query.norm;
  const qNoAl = query.normNoAl;
  if (!qNorm) return { score: 0, kind: "none" };

  // Level code exact match (A1..C2)
  if (query.rawLower.length === 2 && entry.normLevel && entry.normLevel === qNorm) {
    return { score: 450, kind: "word" };
  }

  // Strict Exact mode check (if requested)
  if (options.exactOnly) {
    if (
      entry.rawTargetLower === query.rawLower ||
      entry.normTarget === qNorm ||
      entry.normMeaning === qNorm ||
      entry.normTargetNoAl === qNoAl ||
      entry.normMeaningNoAl === qNoAl
    ) {
      return { score: 1100, kind: "exact" };
    }
    if (
      hasWordBoundaryToken(entry.targetTokens, qNorm) ||
      hasWordBoundaryToken(entry.meaningTokens, qNorm) ||
      hasWordBoundaryToken(entry.targetTokensNoAl, qNoAl) ||
      hasWordBoundaryToken(entry.meaningTokensNoAl, qNoAl)
    ) {
      return { score: 820, kind: "word" };
    }
    return { score: 0, kind: "none" };
  }

  // 2. Exact whole-field match
  if (entry.rawTargetLower === query.rawLower || entry.normTarget === qNorm) {
    return { score: 1150, kind: "exact" };
  }
  if (entry.normMeaning === qNorm) {
    return { score: 1080, kind: "exact" };
  }
  if (
    (qNoAl && entry.normTargetNoAl === qNoAl) ||
    (qNoAl && entry.normMeaningNoAl === qNoAl)
  ) {
    return { score: 1020, kind: "exact" };
  }

  // 3. Starts with / prefix match on primary fields
  if (entry.normTarget.startsWith(qNorm)) {
    const lenBonus = Math.max(0, 40 - Math.min(40, entry.normTarget.length - qNorm.length));
    return { score: 880 + lenBonus, kind: "prefix" };
  }
  if (entry.normMeaning.startsWith(qNorm)) {
    const lenBonus = Math.max(0, 35 - Math.min(35, entry.normMeaning.length - qNorm.length));
    return { score: 840 + lenBonus, kind: "prefix" };
  }
  if (
    (qNoAl && entry.normTargetNoAl.startsWith(qNoAl)) ||
    (qNoAl && entry.normMeaningNoAl.startsWith(qNoAl))
  ) {
    return { score: 810, kind: "prefix" };
  }

  // 4. Single-word boundary or word-prefix match
  if (query.tokens.length === 1) {
    const tok = query.tokens[0];
    const tokNoAl = query.tokensNoAl[0] || tok;
    if (hasWordBoundaryToken(entry.targetTokens, tok)) {
      return { score: 760 - Math.min(40, entry.targetTokens.length * 4), kind: "word" };
    }
    if (
      hasWordBoundaryToken(entry.meaningTokens, tok) ||
      hasWordBoundaryToken(entry.meaningTokensNoAl, tokNoAl)
    ) {
      return { score: 730 - Math.min(40, entry.meaningTokens.length * 4), kind: "word" };
    }
    if (hasPrefixToken(entry.targetTokens, tok)) {
      return { score: 660, kind: "prefix" };
    }
    if (hasPrefixToken(entry.meaningTokensNoAl, tokNoAl)) {
      return { score: 630, kind: "prefix" };
    }
  }

  // 5. Phrase substring match in target / meaning
  if (entry.normTarget.includes(qNorm) || (qNoAl && entry.normTargetNoAl.includes(qNoAl))) {
    return { score: 560, kind: "substring" };
  }
  if (entry.normMeaning.includes(qNorm) || (qNoAl && entry.normMeaningNoAl.includes(qNoAl))) {
    return { score: 530, kind: "substring" };
  }

  // 6. Multi-token ALL-tokens match (across combined fields!)
  if (query.tokens.length > 1) {
    const allInTarget = query.tokensNoAl.every((t) => entry.normTargetNoAl.includes(t));
    if (allInTarget) return { score: 600, kind: "tokens" };

    const allInMeaning = query.tokensNoAl.every((t) => entry.normMeaningNoAl.includes(t));
    if (allInMeaning) return { score: 570, kind: "tokens" };

    const allInCombined = query.tokensNoAl.every((t) => entry.normCombinedNoAl.includes(t));
    if (allInCombined) return { score: 480, kind: "tokens" };
  }

  // 7. Pronunciation / Example / POS substring match
  if (entry.normPron && entry.normPron.includes(qNorm)) {
    return { score: 420, kind: "substring" };
  }
  if (entry.normExtra && (entry.normExtra.includes(qNorm) || (qNoAl && entry.normExtra.includes(qNoAl)))) {
    return { score: 360, kind: "substring" };
  }
  if (entry.normPos && entry.normPos.includes(qNorm)) {
    return { score: 320, kind: "substring" };
  }

  // 8. Typo-tolerant Fuzzy Search (bounded Damerau-Levenshtein)
  if (options.fuzzy !== false && qNoAl.length >= 3) {
    const maxDist = qNoAl.length >= 7 ? 2 : 1;
    let bestDist = maxDist + 1;

    // Check whole target or individual tokens in target & meaning
    if (query.tokens.length === 1) {
      const tok = qNoAl;
      for (const word of entry.targetTokensNoAl) {
        if (Math.abs(word.length - tok.length) > maxDist) continue;
        const dist = boundedEditDistance(tok, word, maxDist);
        if (dist < bestDist) bestDist = dist;
        if (bestDist === 1) break;
      }
      if (bestDist > 1) {
        for (const word of entry.meaningTokensNoAl) {
          if (Math.abs(word.length - tok.length) > maxDist) continue;
          const dist = boundedEditDistance(tok, word, maxDist);
          if (dist < bestDist) bestDist = dist;
          if (bestDist === 1) break;
        }
      }
      if (bestDist <= maxDist) {
        return { score: 250 - bestDist * 60, kind: "fuzzy" };
      }
    } else if (query.tokensNoAl.length <= 4) {
      // Multi-token fuzzy: allow 1 typo per token across combined tokens
      let matchedTokens = 0;
      let totalDist = 0;
      const candidateTokens = [...entry.targetTokensNoAl, ...entry.meaningTokensNoAl];
      for (const qt of query.tokensNoAl) {
        if (entry.normCombinedNoAl.includes(qt)) {
          matchedTokens++;
          continue;
        }
        if (qt.length < 3) continue;
        const tokMax = qt.length >= 7 ? 2 : 1;
        let tokBest = tokMax + 1;
        for (const ct of candidateTokens) {
          if (Math.abs(ct.length - qt.length) > tokMax) continue;
          const dist = boundedEditDistance(qt, ct, tokMax);
          if (dist < tokBest) tokBest = dist;
          if (tokBest === 1) break;
        }
        if (tokBest <= tokMax) {
          matchedTokens++;
          totalDist += tokBest;
        }
      }
      if (matchedTokens === query.tokensNoAl.length) {
        return { score: 240 - totalDist * 35, kind: "fuzzy" };
      }
    }
  }

  return { score: 0, kind: "none" };
}

/**
 * Splits `text` into plain / highlighted segments matching any token of `rawQuery`,
 * accounting for Arabic tashkeel / alef / teh marbuta and Latin diacritics!
 */
export interface HighlightSegment {
  text: string;
  match: boolean;
}

function normalizeCharWithOriginalSpan(ch: string): string {
  const n = ch
    .normalize("NFKC")
    .replace(ARABIC_DIACRITICS_RE, "")
    .replace(/\u0640/g, "")
    .replace(/[أإآٱٲٳ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ی/g, "ي")
    .replace(/ک/g, "ك")
    .normalize("NFD")
    .replace(LATIN_COMBINING_RE, "")
    .normalize("NFC")
    .toLowerCase();
  return n;
}

export function buildHighlightSegments(text: string, rawQuery: string): HighlightSegment[] {
  if (!text) return [];
  const qNorm = normalizeSearchText(rawQuery);
  if (!qNorm) return [{ text, match: false }];

  const terms = Array.from(
    new Set(
      [qNorm, ...tokenizeNormalized(qNorm), ...tokenizeNormalized(stripArabicAl(qNorm))].filter(
        (t) => t.length >= 2 || qNorm.length === 1,
      ),
    ),
  ).sort((a, b) => b.length - a.length);

  if (terms.length === 0) return [{ text, match: false }];

  // Build normalized string with char -> original index mapping
  let normStr = "";
  const indexMap: number[] = [];
  const chars = Array.from(text);
  let offset = 0;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const chLen = ch.length;
    const mapped = normalizeCharWithOriginalSpan(ch);
    if (mapped) {
      for (const mCh of mapped) {
        normStr += mCh;
        indexMap.push(offset);
      }
    }
    offset += chLen;
  }

  if (!normStr) return [{ text, match: false }];

  const ranges: Array<[number, number]> = [];
  for (const term of terms) {
    let from = 0;
    while (from < normStr.length) {
      const idx = normStr.indexOf(term, from);
      if (idx === -1) break;
      const startOrig = indexMap[idx];
      const endNormIdx = Math.min(normStr.length - 1, idx + term.length - 1);
      // Extend past any trailing diacritics attached to the last matched character
      let endOrig = indexMap[endNormIdx] + 1;
      while (
        endOrig < text.length &&
        (ARABIC_DIACRITICS_RE.test(text[endOrig]) || LATIN_COMBINING_RE.test(text[endOrig]))
      ) {
        ARABIC_DIACRITICS_RE.lastIndex = 0;
        LATIN_COMBINING_RE.lastIndex = 0;
        endOrig++;
      }
      ranges.push([startOrig, endOrig]);
      from = idx + Math.max(1, term.length);
    }
  }

  if (ranges.length === 0) return [{ text, match: false }];

  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged: Array<[number, number]> = [];
  for (const [s, e] of ranges) {
    if (merged.length === 0 || s > merged[merged.length - 1][1]) {
      merged.push([s, e]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], e);
    }
  }

  const out: HighlightSegment[] = [];
  let cursor = 0;
  for (const [s, e] of merged) {
    if (s > cursor) out.push({ text: text.slice(cursor, s), match: false });
    if (e > s) out.push({ text: text.slice(s, e), match: true });
    cursor = e;
  }
  if (cursor < text.length) out.push({ text: text.slice(cursor), match: false });
  return out;
}
