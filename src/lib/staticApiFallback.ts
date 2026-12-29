/**
 * Static API fallback for backend-less hosts (e.g. GitHub Pages).
 * Serves real pre-built data from `${BASE_URL}static-api/` whenever
 * `/api/*` is absent (404 / HTML fallback / static github.io host).
 * On AI Studio / Express servers, live `/api/*` remains 100% primary.
 */

import { localizeClientPhonetic } from './latinPhoneticRules';
import { buildDefaultSpecialtyLabPayload } from './specialtyLabsData';
import { buildFallbackSceneSeeds, buildTimedFallbackCues } from './cartoonDialogueFallback';

type WordTuple = [string, string, string, number];
interface SentenceItem {
  id: number;
  text: string;
  meaning: string;
  pron: string;
  level: number;
}
interface SentencesSnapshot {
  count: number;
  levels: number[];
  items: SentenceItem[];
}
interface StorySummary {
  id: string;
  level: number;
  title: string;
  arabicTitle: string;
  wordCount: number;
  parts: number;
}
interface StoryFull {
  id: string;
  level: number;
  version: {
    title: string;
    lines: string[];
    pron: string[];
    wordCount: number;
    author?: string;
    illustrator?: string;
    translator?: string;
    source?: string;
  };
  arabic: {
    title: string;
    lines: string[];
    translator?: string;
    source?: string;
  };
}
interface StoriesSnapshot {
  list: StorySummary[];
  stories: StoryFull[];
}
interface OxfordWord {
  id: string;
  target: string;
  pos?: string;
  posAr?: string;
  ipa?: string;
  pronAr?: string;
  meaningAr: string;
  explanationAr?: string;
  level?: number;
  levelId?: string;
  rank?: number;
  [k: string]: unknown;
}
interface OxfordUnit {
  unitId: string;
  unitNumber: number;
  levelId: string;
  words: OxfordWord[];
  [k: string]: unknown;
}
interface OxfordLevelFull {
  levelId: string;
  code: string;
  nameAr: string;
  tagAr: string;
  descriptionAr: string;
  color: string;
  image: string;
  wordCount: number;
  unitCount: number;
  units: OxfordUnit[];
}
interface OxfordSnapshot {
  overview: {
    totalWords: number;
    totalUnits: number;
    levels: Array<Omit<OxfordLevelFull, 'units'> & { firstUnitId: string }>;
  };
  levels: OxfordLevelFull[];
}
interface PlaceZoneMeta {
  id: string;
  labelAr: string;
  wordCount: number;
  sentenceCount: number;
}
interface PlaceRecord {
  id: string;
  nameAr: string;
  shortAr: string;
  icon: string;
  wordCount: number;
  sentenceCount: number;
  zones: PlaceZoneMeta[];
  words: Array<{ id?: string; word?: string; text?: string; pron?: string; pronAr?: string; meaning?: string; meaningAr?: string; zone?: string; level?: number; [k: string]: unknown }>;
  sentences: Array<{ id?: string; text?: string; pron?: string; pronAr?: string; meaning?: string; meaningAr?: string; zone?: string; level?: number; [k: string]: unknown }>;
}
interface PlacesSnapshot {
  version?: string;
  totalWords: number;
  totalSentences: number;
  places: PlaceRecord[];
}
interface SpecialtyMeta {
  id: string;
  domain?: string;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  categories: string[];
  wordCount: number;
  sentenceCount: number;
  totalCount: number;
}
interface SpecialtyBucket {
  meta: SpecialtyMeta;
  words: Array<Array<string | number>>;
  sentences: Array<Array<string | number>>;
}
interface SchoolSnapshot {
  countries: unknown[];
  gradesByCountry: Record<string, unknown[]>;
  resourcesSummaryByCountry: Record<string, Record<string, unknown>>;
  gradesById: Record<string, {
    id: string;
    units?: Array<{
      id?: string;
      lessons?: Array<{ id: string; [k: string]: unknown }>;
      [k: string]: unknown;
    }>;
    [k: string]: unknown;
  }>;
  resourcesByGradeId: Record<string, {
    essays?: Array<{ unitNumber?: number; [k: string]: unknown }>;
    passagesAndStories?: Array<{ unitNumber?: number; [k: string]: unknown }>;
    activityUnits?: Array<{ unitNumber?: number; [k: string]: unknown }>;
    [k: string]: unknown;
  }>;
}

const RAW_BASE = (import.meta.env.BASE_URL || './').replace(/\/$/, '');
const STATIC_API_BASE = RAW_BASE ? `${RAW_BASE}/static-api` : './static-api';

const dataCache = new Map<string, Promise<unknown>>();
let sentenceIndexCache: {
  sorted: SentenceItem[];
  byLevel: SentenceItem[][];
  wordToIdx: Map<string, number[]>;
} | null = null;

function isKnownStaticHost(): boolean {
  if (typeof window === 'undefined') return false;
  return /(^|\.)github\.io$/i.test(window.location.hostname) || window.location.protocol === 'file:';
}

export function isStaticStoryCoverRewriteNeeded(): boolean {
  return isKnownStaticHost();
}

export function rewriteStaticStoryCoverUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    const match = parsed.pathname.match(/^\/api\/story-cover\/([^/?#]+)/i);
    if (!match) return rawUrl;
    const cleanId = decodeURIComponent(match[1]).replace(/\.svg$/i, '');
    return `${STATIC_API_BASE}/story-covers/${encodeURIComponent(cleanId)}.svg`;
  } catch {
    return rawUrl;
  }
}

export const LIVE_API_ORIGIN =
  'https://ais-pre-ax3ywggljgrispzvkt7if6-328205364334.europe-west1.run.app';

const LIVE_ONLY_API_RE =
  /^\/api\/(admin|support|auth|progress|analytics|leaderboard\/me|translate-media|story-reports|community-stories|subscriptions|gifts|broadcasts|dev-mod-chat|live-users|app-config|user|ai|vision-vocab|sign-language)(\/|$)/i;

const LIVE_FIRST_EXCLUDED_RE =
  /^\/api\/(download-app-zip|story-cover)(\/|$)/i;

export function shouldForwardLiveOnlyApi(pathname: string, method: string): boolean {
  if (!isKnownStaticHost()) return false;
  if (!pathname.startsWith('/api/')) return false;
  const upper = method.toUpperCase();
  if (upper !== 'GET' && upper !== 'HEAD') return true;
  return LIVE_ONLY_API_RE.test(pathname);
}

export function shouldTryLiveBackendFirst(pathname: string, method: string): boolean {
  if (!isKnownStaticHost()) return false;
  const upper = method.toUpperCase();
  if (upper !== 'GET' && upper !== 'HEAD') return false;
  if (!pathname.startsWith('/api/')) return false;
  if (LIVE_ONLY_API_RE.test(pathname)) return false;
  if (LIVE_FIRST_EXCLUDED_RE.test(pathname)) return false;
  return true;
}

export function shouldBypassBackendOnStaticHost(pathname: string, method: string): boolean {
  if (!isKnownStaticHost()) return false;
  const upper = method.toUpperCase();
  if (upper !== 'GET' && upper !== 'HEAD') return false;
  if (shouldForwardLiveOnlyApi(pathname, upper)) return false;
  if (shouldTryLiveBackendFirst(pathname, upper)) return false;
  return pathname.startsWith('/api/');
}

function loadJson<T>(nativeFetch: typeof window.fetch, relPath: string, cacheMode: RequestCache = 'default'): Promise<T> {
  const existing = dataCache.get(relPath);
  if (existing) return existing as Promise<T>;
  const promise = (async () => {
    const res = await nativeFetch(`${STATIC_API_BASE}/${relPath}`, { cache: cacheMode });
    if (!res.ok) throw new Error(`Static snapshot missing: ${relPath} (${res.status})`);
    return (await res.json()) as T;
  })();
  promise.catch(() => dataCache.delete(relPath));
  dataCache.set(relPath, promise);
  return promise;
}

async function loadGzJson<T>(nativeFetch: typeof window.fetch, relPath: string): Promise<T> {
  const existing = dataCache.get(relPath);
  if (existing) return existing as Promise<T>;
  const promise = (async () => {
    const res = await nativeFetch(`${STATIC_API_BASE}/${relPath}`, { cache: 'force-cache' });
    if (!res.ok) throw new Error(`Static snapshot missing: ${relPath} (${res.status})`);
    if (res.body && typeof DecompressionStream === 'function') {
      const ds = new DecompressionStream('gzip');
      const stream = res.body.pipeThrough(ds);
      const text = await new Response(stream).text();
      return JSON.parse(text) as T;
    }
    throw new Error('DecompressionStream unavailable');
  })();
  promise.catch(() => dataCache.delete(relPath));
  dataCache.set(relPath, promise);
  return promise;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function buildSentenceIndex(sentences: SentenceItem[]) {
  if (sentenceIndexCache) return sentenceIndexCache;
  const sorted = [...sentences].sort((a, b) => a.level - b.level || a.id - b.id);
  const byLevel: SentenceItem[][] = [[], [], [], [], [], []];
  const wordToIdx = new Map<string, number[]>();
  sorted.forEach((s, idx) => {
    byLevel[Math.min(5, Math.max(0, s.level))].push(s);
    const tokens = new Set(
      s.text
        .toLowerCase()
        .split(/[^a-z']+/)
        .filter((t) => t.length >= 2),
    );
    for (const tok of tokens) {
      let arr = wordToIdx.get(tok);
      if (!arr) {
        arr = [];
        wordToIdx.set(tok, arr);
      }
      if (arr.length < 180) arr.push(idx);
    }
  });
  sentenceIndexCache = { sorted, byLevel, wordToIdx };
  return sentenceIndexCache;
}

interface LangManifestEntry {
  words?: boolean;
  translations?: boolean;
  storyTitles?: boolean;
  stories?: string[];
  illustratedStories?: string[];
  pathStories?: string[];
  oxfordStories?: string[];
}
type LangManifest = Record<string, LangManifestEntry>;
type CompactTransMap = Record<string, [string, string]>;
type StoryTitlesMap = Record<string, string | { text?: string; title?: string }>;
interface PreTranslatedUnitStory {
  title?: string;
  arabicTitle?: string;
  lines?: string[];
  arabicLines?: string[];
  baseProns?: string[];
  wordCount?: number;
  source?: string;
  unitWordsRaw?: Array<{ key?: string; target?: string; glossAr?: string; basePron?: string }>;
}

function normalizeStaticLang(raw: string | null): string {
  const clean = (raw || 'en').trim().toLowerCase().replace(/_/g, '-');
  if (!clean || clean === 'en' || clean === 'en-us' || clean === 'en-gb' || clean === 'en-uk') {
    return 'en';
  }
  return clean.split('-')[0] || 'en';
}

function getActiveUiLangParam(q: URLSearchParams): string {
  const fromQ = (q.get('uiLang') || '').trim().toLowerCase();
  if (fromQ) return fromQ.split('-')[0] || 'ar';
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem('lugha-prefs');
      if (raw) {
        const parsed = JSON.parse(raw) as { uiLang?: string };
        if (typeof parsed?.uiLang === 'string' && parsed.uiLang.trim()) {
          return parsed.uiLang.trim().toLowerCase().split('-')[0] || 'ar';
        }
      }
    } catch {
      // ignore
    }
  }
  return 'ar';
}

async function loadLangManifest(nativeFetch: typeof window.fetch): Promise<LangManifest> {
  try {
    return await loadJson<LangManifest>(nativeFetch, 'langs/manifest.json', 'no-cache');
  } catch {
    return {};
  }
}

const STATIC_SINGLE_CHAR_OK = new Set(['zh', 'yue', 'ja', 'ko', 'th', 'km', 'lo', 'my', 'ar', 'fa', 'ur']);

function isValidStaticSingleWord(src: string, translated: string, lang: string): boolean {
  const s = src.trim();
  const t = translated.trim();
  if (!t) return false;
  if (/[\r\n]/.test(t)) return false;
  const srcHasSentencePunct = /[.!?。！？]/.test(s);
  if (!srcHasSentencePunct && /[.!?。！？]/.test(t)) return false;
  const srcTokens = s.split(/\s+/).filter(Boolean).length;
  const trTokens = t.split(/\s+/).filter(Boolean).length;
  if (srcTokens <= 2 && trTokens > 4) return false;
  const baseLang = lang.split('-')[0].toLowerCase();
  if (t.length < 2 && !STATIC_SINGLE_CHAR_OK.has(baseLang)) return false;
  const maxLen = STATIC_SINGLE_CHAR_OK.has(baseLang) ? 20 : 42;
  if (srcTokens <= 1 && s.length <= 18 && t.length > maxLen) return false;
  if (baseLang !== 'en' && s.toLowerCase() === t.toLowerCase() && /^[A-Za-z\s'-]+$/.test(t) && t.length <= 3) {
    return false;
  }
  return true;
}

const STATIC_WORDS_WORKERS = new Map<string, Promise<void>>();
const STATIC_WORDS_DONE = new Set<string>();
const STATIC_WORDS_TARGET = 52_000;

async function loadLangWords(
  nativeFetch: typeof window.fetch,
  lang: string,
): Promise<{ words: WordTuple[]; building: boolean }> {
  if (lang === 'en' || lang === 'en-gb') {
    return { words: await loadJson<WordTuple[]>(nativeFetch, 'words.json'), building: false };
  }
  const manifest = await loadLangManifest(nativeFetch);
  if (manifest[lang]?.words) {
    try {
      const packed = await loadGzJson<WordTuple[]>(nativeFetch, `langs/${lang}/words.gzbin`);
      if (Array.isArray(packed) && packed.length > 0) {
        const seen = new Set<string>();
        const cleaned: WordTuple[] = [];
        for (const w of packed) {
          const t = String(w[0] ?? '').trim();
          if (!t || !isValidStaticSingleWord('', t, lang)) continue;
          const k = t.toLowerCase();
          if (seen.has(k)) continue;
          seen.add(k);
          cleaned.push([t, String(w[1] ?? ''), String(w[2] ?? ''), Number(w[3] ?? 0)]);
        }
        if (cleaned.length > 0) return { words: cleaned, building: false };
      }
    } catch {
      // fall through to synthesized foreign dictionary below
    }
  }

  // Never serve raw English `words.json` (the, of, and, to) for a foreign language!
  // Build target-language vocabulary from pre-cached translations.gzbin + progressive batches up to 52,000 words.
  const [rawEnWords, targetTrans] = await Promise.all([
    loadJson<WordTuple[]>(nativeFetch, 'words.json'),
    loadLangTranslations(nativeFetch, lang),
  ]);
  const cachedMap = getStaticTrMap(lang);
  const seenSrc = new Set<string>();
  const cleanEnPool: WordTuple[] = [];
  for (const w of rawEnWords) {
    const en = String(w[0] ?? '').trim();
    if (!en || !/^[A-Za-z][A-Za-z'-]{1,22}$/.test(en)) continue;
    const low = en.toLowerCase();
    if (seenSrc.has(low)) continue;
    seenSrc.add(low);
    cleanEnPool.push(w);
  }

  const collectWords = (): WordTuple[] => {
    const out: WordTuple[] = [];
    const seenTargets = new Set<string>();
    for (const w of cleanEnPool) {
      const en = String(w[0]).trim();
      const dictHit = lookupDictPair(en, targetTrans);
      const tr = dictHit?.[0] || cachedMap.get(en) || '';
      if (!tr || tr.toLowerCase() === en.toLowerCase() || !isValidStaticSingleWord(en, tr, lang)) continue;
      const dedupKey = tr.trim().toLowerCase();
      if (seenTargets.has(dedupKey)) continue;
      seenTargets.add(dedupKey);
      out.push([tr.trim(), dictHit?.[1] ?? '', String(w[2] ?? ''), Number(w[3] ?? 0)]);
    }
    return out;
  };

  let current = collectWords();

  // If fewer than 900 words exist right now, translate an immediate starter wave (~1,000 words)
  if (current.length < 900 && !STATIC_WORDS_WORKERS.has(lang)) {
    const missingInitial: string[] = [];
    for (let i = 0; i < cleanEnPool.length && missingInitial.length < 1100; i++) {
      const en = String(cleanEnPool[i][0]).trim();
      const hit = lookupDictPair(en, targetTrans)?.[0] || cachedMap.get(en);
      if (!hit) missingInitial.push(en);
    }
    if (missingInitial.length > 0) {
      await translateMapClientSide(nativeFetch, missingInitial, lang, 1100);
      current = collectWords();
    }
  }

  // Launch background progressive waves up to 52,000+ clean words
  if (
    current.length < STATIC_WORDS_TARGET &&
    !STATIC_WORDS_DONE.has(lang) &&
    !STATIC_WORDS_WORKERS.has(lang)
  ) {
    const worker = (async () => {
      try {
        let validCount = current.length;
        const BATCH = 1500;
        let cursor = 0;
        while (cursor < cleanEnPool.length && validCount < STATIC_WORDS_TARGET) {
          const wave: string[] = [];
          while (cursor < cleanEnPool.length && wave.length < BATCH) {
            const en = String(cleanEnPool[cursor++][0]).trim();
            const hit = lookupDictPair(en, targetTrans)?.[0] || cachedMap.get(en);
            if (!hit) wave.push(en);
          }
          if (wave.length === 0) break;
          await translateMapClientSide(nativeFetch, wave, lang, wave.length);
          validCount = collectWords().length;
        }
        STATIC_WORDS_DONE.add(lang);
      } finally {
        STATIC_WORDS_WORKERS.delete(lang);
      }
    })();
    STATIC_WORDS_WORKERS.set(lang, worker);
  }

  return {
    words: current,
    building: current.length < STATIC_WORDS_TARGET && STATIC_WORDS_WORKERS.has(lang),
  };
}

async function loadLangTranslations(
  nativeFetch: typeof window.fetch,
  lang: string,
): Promise<CompactTransMap | null> {
  if (lang === 'en') return null;
  const manifest = await loadLangManifest(nativeFetch);
  if (!manifest[lang]?.translations) return null;
  try {
    return await loadGzJson<CompactTransMap>(nativeFetch, `langs/${lang}/translations.gzbin`);
  } catch {
    return null;
  }
}

async function loadLangStoryTitles(
  nativeFetch: typeof window.fetch,
  lang: string,
): Promise<StoryTitlesMap | null> {
  if (lang === 'en') return null;
  const manifest = await loadLangManifest(nativeFetch);
  if (!manifest[lang]?.storyTitles) return null;
  try {
    return await loadJson<StoryTitlesMap>(nativeFetch, `langs/${lang}/story-titles.json`);
  } catch {
    return null;
  }
}

async function loadLangStoriesMap(
  nativeFetch: typeof window.fetch,
  lang: string,
): Promise<Record<string, StoryFull> | null> {
  if (lang === 'en') return null;
  const manifest = await loadLangManifest(nativeFetch);
  if (!manifest[lang]?.stories?.length) return null;
  try {
    return await loadGzJson<Record<string, StoryFull>>(nativeFetch, `langs/${lang}/stories.gzbin`);
  } catch {
    return null;
  }
}

async function loadLangIllustratedStoriesMap(
  nativeFetch: typeof window.fetch,
  lang: string,
): Promise<Record<string, Record<string, unknown>> | null> {
  if (lang === 'en') return null;
  const manifest = await loadLangManifest(nativeFetch);
  if (!manifest[lang]?.illustratedStories?.length) return null;
  try {
    return await loadGzJson<Record<string, Record<string, unknown>>>(
      nativeFetch,
      `langs/${lang}/illustrated-stories.gzbin`,
    );
  } catch {
    return null;
  }
}

async function loadLangPathStoriesMap(
  nativeFetch: typeof window.fetch,
  lang: string,
): Promise<Record<string, PreTranslatedUnitStory> | null> {
  if (lang === 'en') return null;
  const manifest = await loadLangManifest(nativeFetch);
  if (!manifest[lang]?.pathStories?.length) return null;
  try {
    return await loadGzJson<Record<string, PreTranslatedUnitStory>>(
      nativeFetch,
      `langs/${lang}/path-stories.gzbin`,
    );
  } catch {
    return null;
  }
}

async function loadLangOxfordStoriesMap(
  nativeFetch: typeof window.fetch,
  lang: string,
): Promise<Record<string, PreTranslatedUnitStory> | null> {
  if (lang === 'en') return null;
  const manifest = await loadLangManifest(nativeFetch);
  if (!manifest[lang]?.oxfordStories?.length) return null;
  try {
    return await loadGzJson<Record<string, PreTranslatedUnitStory>>(
      nativeFetch,
      `langs/${lang}/oxford-stories.gzbin`,
    );
  } catch {
    return null;
  }
}

const STATIC_TR_MEM = new Map<string, Map<string, string>>();
const STATIC_TR_STORAGE_PREFIX = 'nearfa-static-tr-v1:';
const STATIC_TR_STORAGE_PERSIST_MAX = 3200;

function getClientTranslateTargetCode(lang: string): string {
  const clean = lang.trim().toLowerCase().replace(/_/g, '-');
  if (clean === 'zh' || clean === 'zh-cn' || clean === 'zh-hans') return 'zh-CN';
  if (clean === 'zh-tw' || clean === 'zh-hant') return 'zh-TW';
  return clean || 'en';
}

function getStaticTrMap(lang: string): Map<string, string> {
  const key = getClientTranslateTargetCode(lang);
  let map = STATIC_TR_MEM.get(key);
  if (map) return map;
  map = new Map<string, string>();
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(`${STATIC_TR_STORAGE_PREFIX}${key}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        for (const [k, v] of Object.entries(parsed || {})) {
          if (typeof v === 'string' && v.trim()) map.set(k, v);
        }
      }
    } catch {
      // ignore corrupt storage
    }
  }
  STATIC_TR_MEM.set(key, map);
  return map;
}

function saveStaticTrMap(lang: string, map: Map<string, string>): void {
  if (typeof window === 'undefined') return;
  const key = getClientTranslateTargetCode(lang);
  try {
    // Keep full dictionary in RAM, persist up to STATIC_TR_STORAGE_PERSIST_MAX entries cleanly in localStorage
    const obj: Record<string, string> = {};
    let count = 0;
    for (const [k, v] of map.entries()) {
      if (count >= STATIC_TR_STORAGE_PERSIST_MAX) break;
      obj[k] = v;
      count++;
    }
    window.localStorage.setItem(`${STATIC_TR_STORAGE_PREFIX}${key}`, JSON.stringify(obj));
  } catch {
    // ignore quota errors
  }
}

function parseClients5TranslationResponse(payload: unknown, expectedLen: number): string[] | null {
  if (!Array.isArray(payload)) {
    if (typeof payload === 'string' && expectedLen === 1) return [payload];
    return null;
  }
  if (payload.every((x) => typeof x === 'string')) {
    return (payload as string[]).slice(0, expectedLen);
  }
  if (payload.length === expectedLen && payload.every((x) => Array.isArray(x) && typeof x[0] === 'string')) {
    return (payload as Array<unknown[]>).map((x) => String(x[0] ?? ''));
  }
  return null;
}

async function fetchGtxBatchFallback(
  nativeFetch: typeof window.fetch,
  batch: string[],
  tl: string,
): Promise<string[] | null> {
  if (!batch.length) return [];
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 9000);
  try {
    const res = await nativeFetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(tl)}&dt=t`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: new URLSearchParams({ q: batch.map((s) => s.replace(/\r?\n/g, ' ')).join('\n') }),
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as [unknown[]] | undefined;
    const rows = Array.isArray(data?.[0]) ? data[0] : [];
    const fullText = rows
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('');
    const split = fullText.split(/\r?\n/);
    if (split.length !== batch.length) return null;
    return split.map((out, i) => (out && out.trim() ? out.trim() : batch[i]));
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchClients5Batch(
  nativeFetch: typeof window.fetch,
  batch: string[],
  tl: string,
): Promise<string[]> {
  if (!batch.length) return [];
  const params = new URLSearchParams();
  for (const item of batch) params.append('q', item);
  const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=${encodeURIComponent(tl)}`;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8500);
  try {
    const res = await nativeFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: params,
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    });
    if (res.ok) {
      const json = (await res.json()) as unknown;
      const parsed = parseClients5TranslationResponse(json, batch.length);
      if (parsed && parsed.length === batch.length) {
        return parsed.map((out, i) => (out && out.trim() ? out.trim() : batch[i]));
      }
    }
  } catch {
    // fall through to gtx batch fallback
  } finally {
    window.clearTimeout(timer);
  }
  const gtx = await fetchGtxBatchFallback(nativeFetch, batch, tl);
  return gtx ?? batch;
}

async function translateMapClientSide(
  nativeFetch: typeof window.fetch,
  texts: string[],
  lang: string,
  maxNewItems = 240,
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  if (!texts.length || !lang || lang === 'en' || lang === 'en-gb') return result;
  const tl = getClientTranslateTargetCode(lang);
  const cache = getStaticTrMap(tl);

  const uniqueMissing: string[] = [];
  const seenMissing = new Set<string>();
  for (const raw of texts) {
    const t = raw.trim();
    if (!t || !/[A-Za-z]/.test(t)) continue;
    const hit = cache.get(t);
    if (hit) {
      result.set(t, hit);
      continue;
    }
    if (seenMissing.has(t)) continue;
    seenMissing.add(t);
    if (uniqueMissing.length < maxNewItems) uniqueMissing.push(t);
  }

  if (uniqueMissing.length > 0) {
    const batches: string[][] = [];
    let current: string[] = [];
    let currentEncodedLen = 0;
    for (const item of uniqueMissing) {
      const encLen = encodeURIComponent(item).length + 3;
      if (current.length > 0 && (current.length >= 25 || currentEncodedLen + encLen > 3200)) {
        batches.push(current);
        current = [];
        currentEncodedLen = 0;
      }
      current.push(item);
      currentEncodedLen += encLen;
    }
    if (current.length > 0) batches.push(current);

    let changed = false;
    const concurrency = 4;
    for (let i = 0; i < batches.length; i += concurrency) {
      const chunk = batches.slice(i, i + concurrency);
      const results = await Promise.all(
        chunk.map((b) => fetchClients5Batch(nativeFetch, b, tl)),
      );
      chunk.forEach((b, ci) => {
        const out = results[ci];
        b.forEach((src, si) => {
          const translated = out[si];
          if (translated && translated.trim() && translated.trim() !== src) {
            const clean = translated.trim();
            cache.set(src, clean);
            result.set(src, clean);
            changed = true;
          }
        });
      });
    }
    if (changed) saveStaticTrMap(tl, cache);
  }

  for (const raw of texts) {
    const t = raw.trim();
    if (t && !result.has(t)) {
      const hit = cache.get(t);
      if (hit) result.set(t, hit);
    }
  }
  return result;
}

async function translateBatchClientSide(
  nativeFetch: typeof window.fetch,
  texts: string[],
  lang: string,
  maxNewItems = 240,
): Promise<string[]> {
  if (!texts.length || !lang || lang === 'en' || lang === 'en-gb') return texts;
  const map = await translateMapClientSide(nativeFetch, texts, lang, maxNewItems);
  return texts.map((raw) => {
    const t = raw.trim();
    if (!t) return raw;
    return map.get(t) ?? raw;
  });
}

function resolvePreUnitWords(
  baseWords: Array<Record<string, unknown>>,
  preWordsRaw: PreTranslatedUnitStory['unitWordsRaw'],
  lang: string,
  uiBase: string,
  targetTrans: CompactTransMap | null,
  uiTrans: CompactTransMap | null,
): Array<Record<string, unknown>> {
  const byKey = new Map<string, { target?: string; glossAr?: string; basePron?: string }>();
  if (Array.isArray(preWordsRaw)) {
    for (const pw of preWordsRaw) {
      if (pw && typeof pw.key === 'string') byKey.set(pw.key, pw);
    }
  }
  return baseWords.map((uw, idx) => {
    const wEn = String(uw.target ?? '');
    const key = String(uw.key ?? '');
    const preHit = (key ? byKey.get(key) : undefined) ?? (Array.isArray(preWordsRaw) ? preWordsRaw[idx] : undefined);
    const dictHit = !preHit?.target && lang !== 'en' ? translateLineWithDict(wEn, targetTrans) : null;
    const wTarget = (preHit?.target && preHit.target.trim()) || dictHit?.text || wEn;
    const rawP = (preHit?.basePron && preHit.basePron.trim()) || dictHit?.pron || String(uw.pron ?? '');
    const uiHit = uiBase !== 'ar' && uiBase !== 'en' ? translateLineWithDict(wEn, uiTrans) : null;
    return {
      ...uw,
      target: wTarget,
      gloss:
        uiBase === 'ar'
          ? String(uw.gloss ?? preHit?.glossAr ?? '')
          : uiBase === 'en'
            ? wEn
            : uiHit?.text ?? wEn,
      pron: localizeClientPhonetic(rawP, wTarget, lang, { uiLang: uiBase }),
    };
  });
}

function readStoryTitleEntry(map: StoryTitlesMap | null, id: string, fallbackKey?: string): string {
  if (!map) return '';
  const hit = map[id] ?? (fallbackKey ? map[fallbackKey] : undefined);
  if (typeof hit === 'string') return hit.trim();
  if (hit && typeof hit === 'object') {
    return String(hit.text ?? hit.title ?? '').trim();
  }
  return '';
}

function lookupDictPair(
  text: string,
  dict: CompactTransMap | null,
): [string, string] | null {
  if (!dict) return null;
  const trimmed = text.trim();
  if (!trimmed) return null;
  return dict[trimmed] ?? dict[trimmed.toLowerCase()] ?? null;
}

function translateLineWithDict(
  text: string,
  dict: CompactTransMap | null,
): { text: string; pron: string } | null {
  if (!dict) return null;
  const exact = lookupDictPair(text, dict);
  if (exact) return { text: exact[0], pron: exact[1] };

  // Never perform partial word-by-word replacement (which produces half-target / half-English text).
  // Only allow short phrases (<= 3 words) where 100% of words exist in the dictionary.
  const tokens = text.split(/(\s+)/);
  let matchedWords = 0;
  let totalWords = 0;
  const outText: string[] = [];
  const outPron: string[] = [];
  for (const tok of tokens) {
    if (!tok || /^\s+$/.test(tok)) {
      outText.push(tok);
      outPron.push(tok);
      continue;
    }
    const m = /^([^A-Za-z0-9']*)([A-Za-z0-9']+)([^A-Za-z0-9']*)$/.exec(tok);
    if (!m) {
      outText.push(tok);
      outPron.push(tok);
      continue;
    }
    totalWords++;
    if (totalWords > 3) return null;
    const [, pre, core, post] = m;
    const hit = dict[core] ?? dict[core.toLowerCase()];
    if (!hit) return null;
    matchedWords++;
    outText.push(`${pre}${hit[0]}${post}`);
    outPron.push(`${pre}${hit[1]}${post}`);
  }
  if (totalWords > 0 && matchedWords === totalWords) {
    return { text: outText.join('').trim(), pron: outPron.join('').trim() };
  }
  return null;
}

export async function resolveStaticApiFallback(
  nativeFetch: typeof window.fetch,
  parsed: URL,
): Promise<Response | null> {
  const path = parsed.pathname;
  const q = parsed.searchParams;

  try {
    // ── Core Words ────────────────────────────────────────────────────────────
    if (path === '/api/words') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const { words, building } = await loadLangWords(nativeFetch, lang);
      return new Response(
        JSON.stringify(
          words.map((w) => [
            w[0],
            localizeClientPhonetic(String(w[1] ?? ''), String(w[0] ?? ''), lang, { uiLang: uiBase }),
            w[2],
            w[3],
          ]),
        ),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': building ? 'no-store' : 'public, max-age=3600',
            'X-Words-Building': building ? '1' : '0',
          },
        },
      );
    }

    // ── Stories ───────────────────────────────────────────────────────────────
    if (path === '/api/stories') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [data, targetTitles, targetTrans, uiTitles] = await Promise.all([
        loadJson<StoriesSnapshot>(nativeFetch, 'stories.json'),
        loadLangStoryTitles(nativeFetch, lang),
        loadLangTranslations(nativeFetch, lang),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangStoryTitles(nativeFetch, uiBase)
          : Promise.resolve(null),
      ]);
      const localizedList = data.list.map((item) => {
        const nextTitle =
          lang === 'en'
            ? item.title
            : readStoryTitleEntry(targetTitles, item.id, item.title) ||
              lookupDictPair(item.title, targetTrans)?.[0] ||
              item.title;
        const nextAlt =
          uiBase === 'ar'
            ? item.arabicTitle
            : uiBase === 'en'
              ? item.title
              : readStoryTitleEntry(uiTitles, item.id, item.title) || item.title;
        return { ...item, title: nextTitle, arabicTitle: nextAlt };
      });
      const level = Number(q.get('level') ?? -1);
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const filtered = localizedList.filter((item) => {
        if (level >= 0 && item.level !== level) return false;
        if (!search) return true;
        return (
          item.title.toLowerCase().includes(search) ||
          item.arabicTitle.toLowerCase().includes(search)
        );
      });
      if (lang !== 'en' && filtered.length > 0) {
        const missingIdx: number[] = [];
        const missingSrc: string[] = [];
        filtered.forEach((item, idx) => {
          const orig = data.list.find((d) => d.id === item.id);
          if (orig && item.title === orig.title && /[A-Za-z]/.test(item.title)) {
            missingIdx.push(idx);
            missingSrc.push(item.title);
          }
        });
        if (missingSrc.length > 0) {
          const translated = await translateBatchClientSide(nativeFetch, missingSrc, lang, 40);
          missingIdx.forEach((fi, ti) => {
            if (translated[ti]) filtered[fi] = { ...filtered[fi], title: translated[ti] };
          });
        }
      }
      return jsonResponse(filtered);
    }

    const storyMatch = path.match(/^\/api\/story\/([^/]+)$/);
    if (storyMatch) {
      const id = decodeURIComponent(storyMatch[1]);
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [data, preStories, targetTitles, targetTrans, uiTitles] = await Promise.all([
        loadJson<StoriesSnapshot>(nativeFetch, 'stories.json'),
        loadLangStoriesMap(nativeFetch, lang),
        loadLangStoryTitles(nativeFetch, lang),
        loadLangTranslations(nativeFetch, lang),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangStoryTitles(nativeFetch, uiBase)
          : Promise.resolve(null),
      ]);
      const baseFound = data.stories.find((s) => s.id === id);
      const preFound = preStories?.[id];
      const found = preFound ?? baseFound;
      if (!found) return jsonResponse({ error: 'القصة غير موجودة' }, 404);
      const enTitle = baseFound?.version.title ?? found.version.title;
      const enLines = baseFound?.version.lines ?? found.version.lines;
      let nextTitle =
        lang === 'en' || preFound
          ? found.version.title
          : readStoryTitleEntry(targetTitles, id, enTitle) ||
            lookupDictPair(enTitle, targetTrans)?.[0] ||
            found.version.title;
      let nextLines =
        lang === 'en' || preFound
          ? found.version.lines
          : found.version.lines.map((line) => translateLineWithDict(line, targetTrans)?.text ?? line);
      let rawProns =
        lang === 'en' || preFound
          ? found.version.pron
          : found.version.lines.map(
              (line, i) => translateLineWithDict(line, targetTrans)?.pron ?? found.version.pron[i] ?? '',
            );
      if (lang !== 'en' && !preFound) {
        const needsTitle = !nextTitle || nextTitle === enTitle;
        const untranslatedIdx: number[] = [];
        const batchSrc: string[] = [];
        if (needsTitle) batchSrc.push(enTitle);
        nextLines.forEach((line, i) => {
          if (line === enLines[i] && /[A-Za-z]/.test(line)) {
            untranslatedIdx.push(i);
            batchSrc.push(line);
          }
        });
        if (batchSrc.length > 0) {
          const trMap = await translateMapClientSide(nativeFetch, batchSrc, lang, 180);
          if (needsTitle) nextTitle = trMap.get(enTitle.trim()) || nextTitle;
          if (untranslatedIdx.length > 0) {
            nextLines = [...nextLines];
            rawProns = [...rawProns];
            for (const li of untranslatedIdx) {
              const tLine = trMap.get(enLines[li].trim());
              if (tLine && tLine !== enLines[li]) {
                nextLines[li] = tLine;
                rawProns[li] = '';
              }
            }
          }
        }
      }
      const nextPron = rawProns.map((p, i) =>
        localizeClientPhonetic(p ?? '', nextLines[i] ?? '', lang, { uiLang: uiBase }),
      );
      const nextArabicTitle =
        uiBase === 'ar'
          ? found.arabic.title
          : uiBase === 'en'
            ? enTitle
            : readStoryTitleEntry(uiTitles, id, enTitle) || enTitle;
      return jsonResponse({
        ...found,
        version: {
          ...found.version,
          title: nextTitle,
          lines: nextLines,
          pron: nextPron,
        },
        arabic: {
          ...found.arabic,
          title: nextArabicTitle,
        },
      });
    }

    if (path === '/api/word-lookup') {
      const word = (q.get('word') ?? '').trim().toLowerCase();
      if (!word) return jsonResponse({ error: 'الكلمة مطلوبة' }, 400);
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const { words } = await loadLangWords(nativeFetch, lang);
      const clean = word.replace(/[^a-zÀ-ÿ'-]/gi, '');
      const candidates = [clean, word];
      if (lang === 'en' || lang === 'en-gb') {
        if (clean.endsWith("'s") || clean.endsWith("’s")) candidates.push(clean.slice(0, -2));
        if (clean.endsWith('ies') && clean.length > 4) candidates.push(clean.slice(0, -3) + 'y');
        if (clean.endsWith('ing') && clean.length > 5) {
          candidates.push(clean.slice(0, -3));
          candidates.push(clean.slice(0, -3) + 'e');
        }
        if (clean.endsWith('ed') && clean.length > 4) {
          candidates.push(clean.slice(0, -2));
          candidates.push(clean.slice(0, -1));
        }
        if (clean.endsWith('es') && clean.length > 4) candidates.push(clean.slice(0, -2));
        if (clean.endsWith('s') && clean.length > 3) candidates.push(clean.slice(0, -1));
      }
      let hit: (typeof words)[number] | undefined;
      for (const cand of candidates) {
        if (!cand) continue;
        const found = words.find((w) => String(w[0]).toLowerCase() === cand);
        if (found) {
          hit = found;
          break;
        }
      }
      return jsonResponse({
        word: hit?.[0] ?? word,
        pron: hit
          ? localizeClientPhonetic(String(hit[1] ?? ''), String(hit[0] ?? word), lang, {
              uiLang: uiBase,
            })
          : '',
        meaning: hit?.[2] ?? 'معنى غير متوفر حالياً',
      });
    }

    // ── Illustrated Stories ───────────────────────────────────────────────────
    if (path === '/api/illustrated-stories') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [data, targetTitles, targetTrans, uiTitles, uiTrans] = await Promise.all([
        loadJson<{
          catalog: { stories: Array<Record<string, unknown>>; counts: Record<string, number> };
          detailsById: Record<string, unknown>;
        }>(nativeFetch, 'illustrated-stories.json'),
        loadLangStoryTitles(nativeFetch, lang),
        loadLangTranslations(nativeFetch, lang),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangStoryTitles(nativeFetch, uiBase)
          : Promise.resolve(null),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangTranslations(nativeFetch, uiBase)
          : Promise.resolve(null),
      ]);
      const localized: Array<Record<string, unknown>> = data.catalog.stories.map((s) => {
        const id = String(s.id ?? '');
        const enTitle = String(s.title ?? '');
        const nextTitle =
          lang === 'en'
            ? enTitle
            : readStoryTitleEntry(targetTitles, id, enTitle) ||
              translateLineWithDict(enTitle, targetTrans)?.text ||
              enTitle;
        const nextAlt =
          uiBase === 'ar'
            ? String(s.arabicTitle ?? '')
            : uiBase === 'en'
              ? enTitle
              : readStoryTitleEntry(uiTitles, id, enTitle) ||
                translateLineWithDict(enTitle, uiTrans)?.text ||
                enTitle;
        return { ...s, title: nextTitle, arabicTitle: nextAlt };
      });
      const level = (q.get('level') ?? 'all').trim().toUpperCase();
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const stories = localized.filter((s) => {
        if (level !== 'ALL' && String(s.level ?? '').toUpperCase() !== level) return false;
        if (!search) return true;
        return (
          String(s.title ?? '').toLowerCase().includes(search) ||
          String(s.arabicTitle ?? '').toLowerCase().includes(search) ||
          String(s.themeAr ?? '').toLowerCase().includes(search)
        );
      });
      if (lang !== 'en' && stories.length > 0) {
        const missingIdx: number[] = [];
        const missingSrc: string[] = [];
        stories.forEach((s, idx) => {
          const orig = data.catalog.stories.find((d) => String(d.id ?? '') === String(s.id ?? ''));
          const origTitle = String(orig?.title ?? '');
          if (origTitle && s.title === origTitle && /[A-Za-z]/.test(origTitle)) {
            missingIdx.push(idx);
            missingSrc.push(origTitle);
          }
        });
        if (missingSrc.length > 0) {
          const translated = await translateBatchClientSide(nativeFetch, missingSrc, lang, 40);
          missingIdx.forEach((si, ti) => {
            if (translated[ti]) stories[si] = { ...stories[si], title: translated[ti] };
          });
        }
      }
      return jsonResponse({ stories, counts: data.catalog.counts });
    }

    const illMatch = path.match(/^\/api\/illustrated-stories\/([^/]+)$/);
    if (illMatch) {
      const id = decodeURIComponent(illMatch[1]);
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [data, preIllMap, targetTitles, targetTrans, uiTitles, uiTrans] = await Promise.all([
        loadJson<{ detailsById: Record<string, Record<string, unknown>> }>(
          nativeFetch,
          'illustrated-stories.json',
        ),
        loadLangIllustratedStoriesMap(nativeFetch, lang),
        loadLangStoryTitles(nativeFetch, lang),
        loadLangTranslations(nativeFetch, lang),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangStoryTitles(nativeFetch, uiBase)
          : Promise.resolve(null),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangTranslations(nativeFetch, uiBase)
          : Promise.resolve(null),
      ]);
      const baseFound = data.detailsById[id];
      const preFound = preIllMap?.[id];
      const found = preFound ?? baseFound;
      if (!found) return jsonResponse({ error: 'القصة المصورة غير موجودة' }, 404);
      const enTitle = String(baseFound?.title ?? found.title ?? '');
      let nextTitle =
        lang === 'en' || preFound
          ? String(found.title ?? enTitle)
          : readStoryTitleEntry(targetTitles, id, enTitle) ||
            translateLineWithDict(enTitle, targetTrans)?.text ||
            enTitle;
      const nextArabicTitle =
        uiBase === 'ar'
          ? String(found.arabicTitle ?? '')
          : uiBase === 'en'
            ? enTitle
            : readStoryTitleEntry(uiTitles, id, enTitle) ||
              translateLineWithDict(enTitle, uiTrans)?.text ||
              enTitle;
      const baseScenes = Array.isArray(baseFound?.scenes)
        ? (baseFound.scenes as Array<Record<string, unknown>>)
        : [];
      const rawScenes = Array.isArray(found.scenes)
        ? (found.scenes as Array<Record<string, unknown>>)
        : [];
      const scenesDraft = rawScenes.map((sc, idx) => {
        const scText = String(sc.text ?? '');
        const baseEnText = String(baseScenes[idx]?.text ?? scText);
        const hit = lang !== 'en' && !preFound ? translateLineWithDict(baseEnText, targetTrans) : null;
        const nextText = preFound ? scText : (hit?.text ?? scText);
        const rawPron = preFound ? String(sc.pron ?? '') : (hit?.pron ?? String(sc.pron ?? ''));
        const uiHit = uiBase !== 'ar' && uiBase !== 'en' ? translateLineWithDict(baseEnText, uiTrans) : null;
        const nextArabic =
          uiBase === 'ar'
            ? String(sc.arabic ?? baseScenes[idx]?.arabic ?? '')
            : uiBase === 'en'
              ? baseEnText
              : uiHit?.text ?? baseEnText;
        return { sc, baseEnText, nextText, rawPron, nextArabic };
      });
      const rawVocab = Array.isArray(found.vocab)
        ? (found.vocab as Array<Record<string, unknown>>)
        : [];
      const vocabDraft = rawVocab.map((v) => {
        const enWord = String(v.word ?? '');
        const hit = lang !== 'en' ? translateLineWithDict(enWord, targetTrans) : null;
        const nextWord = hit?.text ?? enWord;
        const rawPron = hit?.pron ?? String(v.pron ?? '');
        const uiHit = uiBase !== 'ar' && uiBase !== 'en' ? translateLineWithDict(enWord, uiTrans) : null;
        return {
          v,
          enWord,
          nextWord,
          rawPron,
          ar: uiBase === 'ar' ? String(v.ar ?? '') : uiBase === 'en' ? enWord : uiHit?.text ?? enWord,
        };
      });
      if (lang !== 'en') {
        const batchSrc: string[] = [];
        const needsTitle = !preFound && (!nextTitle || nextTitle === enTitle) && /[A-Za-z]/.test(enTitle);
        if (needsTitle) batchSrc.push(enTitle);
        const sceneIdx: number[] = [];
        if (!preFound) {
          scenesDraft.forEach((sd, idx) => {
            if (sd.nextText === sd.baseEnText && /[A-Za-z]/.test(sd.baseEnText)) {
              sceneIdx.push(idx);
              batchSrc.push(sd.baseEnText);
            }
          });
        }
        const vocabIdx: number[] = [];
        vocabDraft.forEach((vd, idx) => {
          if (vd.nextWord === vd.enWord && /[A-Za-z]/.test(vd.enWord)) {
            vocabIdx.push(idx);
            batchSrc.push(vd.enWord);
          }
        });
        if (batchSrc.length > 0) {
          const trMap = await translateMapClientSide(nativeFetch, batchSrc, lang, 180);
          if (needsTitle) nextTitle = trMap.get(enTitle.trim()) || nextTitle;
          for (const si of sceneIdx) {
            const orig = scenesDraft[si].baseEnText.trim();
            const tText = trMap.get(orig);
            if (tText && tText !== scenesDraft[si].baseEnText) {
              scenesDraft[si].nextText = tText;
              scenesDraft[si].rawPron = '';
            }
          }
          for (const vi of vocabIdx) {
            const origW = vocabDraft[vi].enWord.trim();
            const tWord = trMap.get(origW);
            if (tWord && tWord !== vocabDraft[vi].enWord && isValidStaticSingleWord(origW, tWord, lang)) {
              vocabDraft[vi].nextWord = tWord;
              vocabDraft[vi].rawPron = '';
            }
          }
        }
      }
      const scenes = scenesDraft.map((sd) => ({
        ...sd.sc,
        text: sd.nextText,
        arabic: sd.nextArabic,
        pron: localizeClientPhonetic(sd.rawPron, sd.nextText, lang, { uiLang: uiBase }),
      }));
      const vocab = vocabDraft.map((vd) => ({
        ...vd.v,
        word: vd.nextWord,
        ar: vd.ar,
        pron: localizeClientPhonetic(vd.rawPron, vd.nextWord, lang, { uiLang: uiBase }),
      }));
      return jsonResponse({
        ...found,
        title: nextTitle,
        arabicTitle: nextArabicTitle,
        scenes,
        vocab,
      });
    }

    // ── Sentences ─────────────────────────────────────────────────────────────
    if (path === '/api/sentences') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [data, targetTrans] = await Promise.all([
        loadJson<SentencesSnapshot>(nativeFetch, 'sentences.json'),
        loadLangTranslations(nativeFetch, lang),
      ]);
      const level = Number(q.get('level') ?? -1);
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const sort = q.get('sort') || 'default';
      const page = Math.max(0, Number(q.get('page') ?? 0) || 0);
      const pageSize = 12;

      let pool = data.items.map((s) => ({ ...s, _origEn: s.text, _dictHit: false }));
      if (level >= 0 && level <= 5) {
        pool = pool.filter((s) => s.level === level);
      }
      if (lang !== 'en' && targetTrans) {
        pool = pool.map((s) => {
          const hit = translateLineWithDict(s._origEn, targetTrans);
          return hit ? { ...s, text: hit.text, pron: hit.pron, _dictHit: true } : s;
        });
      }
      if (search) {
        pool = pool.filter(
          (s) =>
            s.text.toLowerCase().includes(search) ||
            s.meaning.toLowerCase().includes(search) ||
            s.pron.toLowerCase().includes(search),
        );
      }
      if (sort === 'shortest') {
        pool = [...pool].sort((a, b) => a.text.length - b.text.length || a.id - b.id);
      }
      const total = pool.length;
      const pageSlice = pool.slice(page * pageSize, (page + 1) * pageSize);
      let items: Array<typeof pageSlice[number]> = pageSlice;
      if (lang !== 'en' && lang !== 'en-gb') {
        const missingTexts: string[] = [];
        for (const s of pageSlice) {
          if (!s._dictHit && /[A-Za-z]/.test(s._origEn)) {
            missingTexts.push(s._origEn);
          }
        }
        if (missingTexts.length > 0) {
          const trMap = await translateMapClientSide(nativeFetch, missingTexts, lang, 60);
          items = pageSlice.map((s) => {
            if (s._dictHit) return s;
            const tr = trMap.get(s._origEn.trim());
            if (tr && tr.trim() && tr.trim() !== s._origEn) {
              return { ...s, text: tr.trim(), pron: '' };
            }
            return s;
          });
        }
      }
      return jsonResponse({
        items: items.map(({ _origEn: _oe, _dictHit: _dh, ...s }) => ({
          ...s,
          pron: localizeClientPhonetic(s.pron, s.text, lang, { uiLang: uiBase }),
        })),
        total,
        count: data.count,
        levels: data.levels,
      });
    }

    // ── Path Stage (all 780 stages) ───────────────────────────────────────────
    if (path === '/api/path-stage') {
      const stage = Number(q.get('stage') ?? 0);
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      if (!Number.isInteger(stage) || stage < 0 || stage >= 780) {
        return jsonResponse({ error: 'رقم المرحلة غير صالح' }, 400);
      }
      if (lang === 'en' && stage < 26) {
        const starter = await loadJson<
          Record<
            string,
            {
              words?: Array<{ key: string; target: string; pron: string; gloss: string }>;
              sentences?: Array<{ id: number; key: string; target: string; pron: string; gloss: string }>;
              [k: string]: unknown;
            }
          >
        >(nativeFetch, 'path-stages-starter.json');
        const hitStarter = starter[String(stage)];
        if (hitStarter) {
          return jsonResponse({
            ...hitStarter,
            words: (hitStarter.words ?? []).map((w) => ({
              ...w,
              pron: localizeClientPhonetic(w.pron, w.target, 'en', { uiLang: uiBase }),
            })),
            sentences: (hitStarter.sentences ?? []).map((s) => ({
              ...s,
              pron: localizeClientPhonetic(s.pron, s.target, 'en', { uiLang: uiBase }),
            })),
          });
        }
      }
      const [enPathWords, manifest, sentData, targetTrans] = await Promise.all([
        loadJson<WordTuple[]>(nativeFetch, 'path-words.json'),
        lang === 'en' ? Promise.resolve({} as LangManifest) : loadLangManifest(nativeFetch),
        loadJson<SentencesSnapshot>(nativeFetch, 'sentences.json'),
        loadLangTranslations(nativeFetch, lang),
      ]);
      const hasLangPathPack = lang !== 'en' && Boolean(manifest[lang]?.words);
      const targetPathWords = hasLangPathPack
        ? await loadGzJson<WordTuple[]>(nativeFetch, `langs/${lang}/words.gzbin`).catch(
            () => null as WordTuple[] | null,
          )
        : null;
      const idx = buildSentenceIndex(sentData.items);
      const start = stage * 20;
      const enSlice = enPathWords.slice(start, start + 20);
      const hasAlignedTargetSlice = Boolean(
        targetPathWords && targetPathWords.length >= start + enSlice.length && enSlice.length > 0,
      );
      const wordsDraft = enSlice.map((enW, i) => {
        if (lang !== 'en' && hasAlignedTargetSlice && targetPathWords) {
          const tw = targetPathWords[start + i];
          if (tw && String(tw[0] ?? '').trim()) {
            return {
              key: enW[0],
              target: String(tw[0]),
              pron: String(tw[1] ?? ''),
              gloss: String(tw[2] ?? enW[2]),
              needsLiveTr: false,
            };
          }
        }
        if (lang !== 'en' && targetTrans) {
          const hit = translateLineWithDict(String(enW[0]), targetTrans);
          if (hit?.text) {
            return {
              key: enW[0],
              target: hit.text,
              pron: hit.pron || '',
              gloss: String(enW[2]),
              needsLiveTr: false,
            };
          }
        }
        return {
          key: enW[0],
          target: String(enW[0]),
          pron: lang === 'en' ? String(enW[1] ?? '') : '',
          gloss: String(enW[2]),
          needsLiveTr: lang !== 'en',
        };
      });
      const cefrLevel = Math.min(5, Math.floor(stage / 130));
      const targetCount = stage % 2 === 0 ? 19 : 20;
      const seenIds = new Set<number>();
      const picked: SentenceItem[] = [];
      const minLen = cefrLevel >= 3 ? 28 : cefrLevel === 2 ? 20 : 8;
      const hasSentPack = lang === 'en' || Boolean(targetTrans);
      const canUseSentence = (sent: SentenceItem) => {
        if (!hasSentPack) return true;
        if (lang === 'en') return true;
        return Boolean(lookupDictPair(sent.text, targetTrans));
      };
      for (const maxDelta of [1, 2]) {
        if (picked.length >= targetCount) break;
        for (const w of enSlice) {
          const matches = idx.wordToIdx.get(String(w[0]).toLowerCase());
          if (!matches) continue;
          for (const sIdx of matches) {
            const sent = idx.sorted[sIdx];
            if (seenIds.has(sent.id) || !canUseSentence(sent)) continue;
            if (Math.abs(sent.level - cefrLevel) <= maxDelta && sent.text.length >= minLen) {
              seenIds.add(sent.id);
              picked.push(sent);
              break;
            }
          }
          if (picked.length >= targetCount) break;
        }
      }
      const pref = [
        cefrLevel,
        Math.max(0, cefrLevel - 1),
        Math.min(5, cefrLevel + 1),
        Math.max(0, cefrLevel - 2),
      ];
      for (const lvl of pref) {
        if (picked.length >= targetCount) break;
        const pool = idx.byLevel[lvl];
        if (!pool.length) continue;
        const offset = ((stage % 130) * 11) % pool.length;
        for (let i = 0; i < pool.length && picked.length < targetCount; i++) {
          const sent = pool[(offset + i) % pool.length];
          if (
            !seenIds.has(sent.id) &&
            canUseSentence(sent) &&
            (cefrLevel < 3 || sent.text.length >= 24)
          ) {
            seenIds.add(sent.id);
            picked.push(sent);
          }
        }
      }
      const sentencesDraft = picked.map((s) => {
        if (lang === 'en') {
          return {
            id: s.id,
            key: s.text,
            target: s.text,
            pron: s.pron,
            gloss: s.meaning,
            needsLiveTr: false,
          };
        }
        const exact = lookupDictPair(s.text, targetTrans);
        if (exact && exact[0]?.trim()) {
          return {
            id: s.id,
            key: s.text,
            target: exact[0].trim(),
            pron: exact[1] ?? '',
            gloss: s.meaning,
            needsLiveTr: false,
          };
        }
        return {
          id: s.id,
          key: s.text,
          target: s.text,
          pron: '',
          gloss: s.meaning,
          needsLiveTr: true,
        };
      });
      if (lang !== 'en') {
        const batchSrc: string[] = [];
        wordsDraft.forEach((w) => {
          if (w.needsLiveTr && /[A-Za-z]/.test(w.key)) batchSrc.push(w.key);
        });
        sentencesDraft.forEach((s) => {
          if (s.needsLiveTr && /[A-Za-z]/.test(s.key)) batchSrc.push(s.key);
        });
        if (batchSrc.length > 0) {
          const trMap = await translateMapClientSide(nativeFetch, batchSrc, lang, 160);
          for (const w of wordsDraft) {
            if (!w.needsLiveTr) continue;
            const tr = trMap.get(w.key.trim());
            if (tr && tr !== w.key && isValidStaticSingleWord(w.key, tr, lang)) {
              w.target = tr;
              w.pron = '';
            }
          }
          for (const s of sentencesDraft) {
            if (!s.needsLiveTr) continue;
            const tr = trMap.get(s.key.trim());
            if (tr && tr !== s.key) {
              s.target = tr;
              s.pron = '';
            }
          }
        }
      }
      const words = wordsDraft.map((w) => ({
        key: w.key,
        target: w.target,
        pron: localizeClientPhonetic(w.pron, w.target, lang, { uiLang: uiBase }),
        gloss: w.gloss,
      }));
      const sentences = sentencesDraft.map((s) => ({
        id: s.id,
        key: s.key,
        target: s.target,
        pron: localizeClientPhonetic(s.pron, s.target, lang, { uiLang: uiBase }),
        gloss: s.gloss,
      }));
      return jsonResponse({
        stage,
        topic: Math.floor(stage / 10),
        words,
        sentences,
      });
    }

    // ── Path Stories ──────────────────────────────────────────────────────────
    if (path === '/api/path-stories') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [data, targetTrans, uiTrans] = await Promise.all([
        loadJson<{
          catalog: Array<Record<string, unknown>>;
          detailsByUnit: Record<string, unknown>;
        }>(nativeFetch, 'path-stories.json'),
        loadLangTranslations(nativeFetch, lang),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangTranslations(nativeFetch, uiBase)
          : Promise.resolve(null),
      ]);
      const localizedCatalog: Array<Record<string, unknown>> = data.catalog.map((s) => {
        const enTitle = String(s.title ?? '');
        const nextTitle =
          lang === 'en' ? enTitle : translateLineWithDict(enTitle, targetTrans)?.text ?? enTitle;
        const nextAlt =
          uiBase === 'ar'
            ? String(s.arabicTitle ?? '')
            : uiBase === 'en'
              ? enTitle
              : translateLineWithDict(enTitle, uiTrans)?.text ?? enTitle;
        return { ...s, title: nextTitle, arabicTitle: nextAlt };
      });
      const level = Number(q.get('level') ?? -1);
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const filtered = localizedCatalog.filter((s) => {
        if (level >= 0 && Number(s.level) !== level) return false;
        if (!search) return true;
        return (
          String(s.title ?? '').toLowerCase().includes(search) ||
          String(s.arabicTitle ?? '').toLowerCase().includes(search) ||
          String(s.synopsis ?? '').toLowerCase().includes(search)
        );
      });
      if (lang !== 'en' && filtered.length > 0) {
        const missingIdx: number[] = [];
        const missingSrc: string[] = [];
        filtered.forEach((s, idx) => {
          const orig = data.catalog.find((d) => String(d.unitId ?? d.id ?? '') === String(s.unitId ?? s.id ?? ''));
          const origTitle = String(orig?.title ?? '');
          if (origTitle && s.title === origTitle && /[A-Za-z]/.test(origTitle)) {
            missingIdx.push(idx);
            missingSrc.push(origTitle);
          }
        });
        if (missingSrc.length > 0) {
          const translated = await translateBatchClientSide(nativeFetch, missingSrc, lang, 40);
          missingIdx.forEach((fi, ti) => {
            if (translated[ti]) filtered[fi] = { ...filtered[fi], title: translated[ti] };
          });
        }
      }
      return jsonResponse(filtered);
    }

    const pathStoryMatch = path.match(/^\/api\/path-stories\/(\d+)$/);
    if (pathStoryMatch) {
      const unitIdKey = pathStoryMatch[1];
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [data, prePathMap, targetTrans, uiTrans] = await Promise.all([
        loadJson<{ detailsByUnit: Record<string, Record<string, unknown>> }>(
          nativeFetch,
          'path-stories.json',
        ),
        loadLangPathStoriesMap(nativeFetch, lang),
        loadLangTranslations(nativeFetch, lang),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangTranslations(nativeFetch, uiBase)
          : Promise.resolve(null),
      ]);
      const found = data.detailsByUnit[unitIdKey];
      if (!found) return jsonResponse({ error: 'قصة الوحدة غير موجودة' }, 404);
      const preFound = prePathMap?.[unitIdKey];
      const ver = (found.version || {}) as Record<string, unknown>;
      const ar = (found.arabic || {}) as Record<string, unknown>;
      const enTitle = String(ver.title ?? '');
      const enLines = Array.isArray(ver.lines) ? (ver.lines as string[]) : [];
      const baseProns = Array.isArray(ver.pron) ? (ver.pron as string[]) : [];
      let nextTitle =
        lang === 'en'
          ? enTitle
          : preFound?.title?.trim() || translateLineWithDict(enTitle, targetTrans)?.text || enTitle;
      let nextLines =
        lang === 'en'
          ? enLines
          : preFound?.lines?.length
            ? preFound.lines
            : enLines.map((line) => translateLineWithDict(line, targetTrans)?.text ?? line);
      let rawProns =
        lang === 'en'
          ? baseProns
          : preFound?.baseProns?.length
            ? preFound.baseProns
            : enLines.map((line, i) => translateLineWithDict(line, targetTrans)?.pron ?? baseProns[i] ?? '');
      const rawUnitWords = Array.isArray(found.unitWords)
        ? (found.unitWords as Array<Record<string, unknown>>)
        : [];
      const unitWords = resolvePreUnitWords(
        rawUnitWords,
        preFound?.unitWordsRaw,
        lang,
        uiBase,
        targetTrans,
        uiTrans,
      );
      if (lang !== 'en' && !preFound) {
        const batchSrc: string[] = [];
        const needsTitle = (!nextTitle || nextTitle === enTitle) && /[A-Za-z]/.test(enTitle);
        if (needsTitle) batchSrc.push(enTitle);
        const lineIdx: number[] = [];
        nextLines.forEach((line, i) => {
          if (line === enLines[i] && /[A-Za-z]/.test(line)) {
            lineIdx.push(i);
            batchSrc.push(line);
          }
        });
        const wordIdx: number[] = [];
        unitWords.forEach((uw, i) => {
          const origW = String(rawUnitWords[i]?.target ?? '');
          if (origW && String(uw.target ?? '') === origW && /[A-Za-z]/.test(origW)) {
            wordIdx.push(i);
            batchSrc.push(origW);
          }
        });
        if (batchSrc.length > 0) {
          const trMap = await translateMapClientSide(nativeFetch, batchSrc, lang, 180);
          if (needsTitle) nextTitle = trMap.get(enTitle.trim()) || nextTitle;
          if (lineIdx.length > 0) {
            nextLines = [...nextLines];
            rawProns = [...rawProns];
            for (const li of lineIdx) {
              const tLine = trMap.get(enLines[li].trim());
              if (tLine && tLine !== enLines[li]) {
                nextLines[li] = tLine;
                rawProns[li] = '';
              }
            }
          }
          for (const wi of wordIdx) {
            const origW = String(rawUnitWords[wi]?.target ?? '').trim();
            const tWord = trMap.get(origW);
            if (tWord && tWord !== origW && isValidStaticSingleWord(origW, tWord, lang)) {
              unitWords[wi] = {
                ...unitWords[wi],
                target: tWord,
                pron: localizeClientPhonetic('', tWord, lang, { uiLang: uiBase }),
              };
            }
          }
        }
      }
      const nextPron = rawProns.map((p, i) =>
        localizeClientPhonetic(p ?? '', nextLines[i] ?? '', lang, { uiLang: uiBase }),
      );
      const nextArabicTitle =
        uiBase === 'ar'
          ? String(ar.title ?? preFound?.arabicTitle ?? '')
          : uiBase === 'en'
            ? enTitle
            : translateLineWithDict(enTitle, uiTrans)?.text ?? enTitle;
      const nextArabicLines =
        uiBase === 'ar'
          ? (Array.isArray(ar.lines) ? (ar.lines as string[]) : preFound?.arabicLines ?? enLines)
          : uiBase === 'en'
            ? enLines
            : enLines.map((line) => translateLineWithDict(line, uiTrans)?.text ?? line);
      return jsonResponse({
        ...found,
        version: {
          ...ver,
          title: nextTitle,
          lines: nextLines,
          pron: nextPron,
          ...(preFound?.wordCount ? { wordCount: preFound.wordCount } : {}),
        },
        arabic: { ...ar, title: nextArabicTitle, lines: nextArabicLines },
        unitWords,
      });
    }

    // ── Oxford 5000 ───────────────────────────────────────────────────────────
    if (path === '/api/oxford/levels') {
      const data = await loadJson<OxfordSnapshot>(nativeFetch, 'oxford.json');
      return jsonResponse(data.overview);
    }

    const oxLevelMatch = path.match(/^\/api\/oxford\/level\/([^/]+)$/);
    if (oxLevelMatch) {
      const levelId = decodeURIComponent(oxLevelMatch[1]);
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const page = Math.max(0, Number(q.get('page') ?? 0) || 0);
      const pageSize = Math.max(1, Number(q.get('pageSize') ?? 24) || 24);
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const globalSearch = q.get('global') === '1';
      const [data, targetTrans, uiTrans] = await Promise.all([
        loadJson<OxfordSnapshot>(nativeFetch, 'oxford.json'),
        lang !== 'en' && lang !== 'en-gb' ? loadLangTranslations(nativeFetch, lang) : Promise.resolve(null),
        uiBase !== 'ar' && uiBase !== 'en' ? loadLangTranslations(nativeFetch, uiBase) : Promise.resolve(null),
      ]);
      const lvl = data.levels.find((l) => l.levelId === levelId) ?? data.levels[0];
      if (!lvl) return jsonResponse({ error: 'المستوى غير موجود' }, 404);
      const sourceUnits = globalSearch && search ? data.levels.flatMap((l) => l.units) : lvl.units;
      const filtered = search
        ? sourceUnits.filter((u) =>
            u.words.some(
              (w) =>
                String(w.target ?? '').toLowerCase().includes(search) ||
                String(w.meaningAr ?? '').toLowerCase().includes(search),
            ),
          )
        : sourceUnits;
      const totalUnits = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalUnits / pageSize));
      const safePage = Math.min(page, totalPages - 1);
      const { units: _unused, ...levelMeta } = lvl;
      const pageUnits = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);
      const localizedUnits =
        lang === 'en' && uiBase === 'ar'
          ? pageUnits
          : pageUnits.map((u) => ({
              ...u,
              words: u.words.map((w) => {
                const lw = localizeStaticOxfordWord(w, lang, uiBase, targetTrans, uiTrans);
                const origT = String(w.target ?? '').trim();
                const safeTarget =
                  lang === 'en' || isValidStaticSingleWord(origT, lw.target, lang) ? lw.target : origT;
                return { ...lw, target: safeTarget };
              }),
            }));
      return jsonResponse({
        level: { ...levelMeta, firstUnitId: lvl.units[0]?.unitId ?? '' },
        page: safePage,
        pageSize,
        totalUnits,
        totalPages,
        units: localizedUnits,
      });
    }

    const localizeStaticOxfordWord = (
      w: OxfordWord,
      lang: string,
      uiBase: string,
      targetTrans: CompactTransMap | null,
      uiTrans: CompactTransMap | null,
    ): OxfordWord => {
      const baseTarget = String(w.target ?? '');
      const baseEx1 = String(w.exampleEn ?? '');
      const baseEx2 = typeof w.example2En === 'string' ? w.example2En : '';
      const baseCols = Array.isArray(w.collocations)
        ? (w.collocations as Array<{ en?: string; ar?: string; pron?: string }>)
        : [];

      const tWord = lang !== 'en' ? translateLineWithDict(baseTarget, targetTrans) : null;
      const tEx1 = lang !== 'en' && baseEx1 ? translateLineWithDict(baseEx1, targetTrans) : null;
      const tEx2 = lang !== 'en' && baseEx2 ? translateLineWithDict(baseEx2, targetTrans) : null;

      const nextTarget = tWord?.text || baseTarget;
      const nextEx1 = tEx1?.text || baseEx1;
      const nextEx2 = tEx2?.text || baseEx2;

      const nextPronAr = localizeClientPhonetic(
        tWord?.pron || (lang === 'en' ? String(w.pronAr ?? '') : ''),
        nextTarget,
        lang,
        { uiLang: uiBase },
      );
      const nextEx1Pron = nextEx1
        ? localizeClientPhonetic(tEx1?.pron || '', nextEx1, lang, { uiLang: uiBase })
        : '';
      const nextEx2Pron = nextEx2
        ? localizeClientPhonetic(tEx2?.pron || '', nextEx2, lang, { uiLang: uiBase })
        : '';

      const nextCols = baseCols.map((c) => {
        const colEn = String(c.en ?? '');
        const tCol = lang !== 'en' && colEn ? translateLineWithDict(colEn, targetTrans) : null;
        const nextColEn = tCol?.text || colEn;
        const uiColHit =
          uiBase !== 'ar' && uiBase !== 'en' && colEn ? translateLineWithDict(colEn, uiTrans) : null;
        const nextColAr =
          uiBase === 'ar'
            ? String(c.ar ?? '')
            : uiBase === 'en'
              ? colEn
              : uiColHit?.text || String(c.ar ?? colEn);
        return {
          ...c,
          en: nextColEn,
          ar: nextColAr,
          pron: nextColEn
            ? localizeClientPhonetic(tCol?.pron || String(c.pron ?? ''), nextColEn, lang, {
                uiLang: uiBase,
              })
            : '',
        };
      });

      const uiWordHit =
        uiBase !== 'ar' && uiBase !== 'en' ? translateLineWithDict(baseTarget, uiTrans) : null;
      const uiEx1Hit =
        uiBase !== 'ar' && uiBase !== 'en' && baseEx1
          ? translateLineWithDict(baseEx1, uiTrans)
          : null;
      const uiEx2Hit =
        uiBase !== 'ar' && uiBase !== 'en' && baseEx2
          ? translateLineWithDict(baseEx2, uiTrans)
          : null;

      return {
        ...w,
        target: nextTarget,
        pronAr: nextPronAr,
        meaningAr:
          uiBase === 'ar'
            ? w.meaningAr
            : uiBase === 'en'
              ? baseTarget
              : uiWordHit?.text || w.meaningAr,
        collocations: nextCols,
        exampleEn: nextEx1,
        exampleAr:
          uiBase === 'ar'
            ? String(w.exampleAr ?? '')
            : uiBase === 'en'
              ? baseEx1
              : uiEx1Hit?.text || String(w.exampleAr ?? baseEx1),
        examplePron: nextEx1Pron,
        ...(baseEx2
          ? {
              example2En: nextEx2,
              example2Ar:
                uiBase === 'ar'
                  ? String(w.example2Ar ?? '')
                  : uiBase === 'en'
                    ? baseEx2
                    : uiEx2Hit?.text || String(w.example2Ar ?? baseEx2),
              example2Pron: nextEx2Pron,
            }
          : {}),
      };
    };

    const localizeStaticOxfordWordsLive = async (
      words: OxfordWord[],
      lang: string,
      uiBase: string,
      targetTrans: CompactTransMap | null,
      uiTrans: CompactTransMap | null,
    ): Promise<OxfordWord[]> => {
      const baseLocalized = words.map((w) => {
        const lw = localizeStaticOxfordWord(w, lang, uiBase, targetTrans, uiTrans);
        const origT = String(w.target ?? '').trim();
        if (lang !== 'en' && !isValidStaticSingleWord(origT, lw.target, lang)) {
          return { ...lw, target: origT, pronAr: '' };
        }
        return lw;
      });
      if (lang === 'en' || lang === 'en-gb') return baseLocalized;
      const batchSrc: string[] = [];
      const wordIdx: number[] = [];
      const ex1Idx: number[] = [];
      baseLocalized.forEach((lw, i) => {
        const origTarget = String(words[i].target ?? '').trim();
        const origEx1 = String(words[i].exampleEn ?? '').trim();
        if (origTarget && lw.target === origTarget && /[A-Za-z]/.test(origTarget)) {
          wordIdx.push(i);
          batchSrc.push(origTarget);
        }
        if (origEx1 && lw.exampleEn === origEx1 && /[A-Za-z]/.test(origEx1)) {
          ex1Idx.push(i);
          batchSrc.push(origEx1);
        }
      });
      if (!batchSrc.length) return baseLocalized;
      const trMap = await translateMapClientSide(nativeFetch, batchSrc, lang, 220);
      const out = baseLocalized.map((w) => ({ ...w }));
      for (const i of wordIdx) {
        const origTarget = String(words[i].target ?? '').trim();
        const tr = trMap.get(origTarget);
        if (tr && tr !== origTarget && isValidStaticSingleWord(origTarget, tr, lang)) {
          out[i].target = tr;
          out[i].pronAr = localizeClientPhonetic('', tr, lang, { uiLang: uiBase });
        }
      }
      for (const i of ex1Idx) {
        const origEx1 = String(words[i].exampleEn ?? '').trim();
        const tr = trMap.get(origEx1);
        if (tr && tr !== origEx1) {
          out[i].exampleEn = tr;
          out[i].examplePron = localizeClientPhonetic('', tr, lang, { uiLang: uiBase });
        }
      }
      return out;
    };

    const oxUnitMatch = path.match(/^\/api\/oxford\/unit\/([^/]+)$/);
    if (oxUnitMatch) {
      const unitId = decodeURIComponent(oxUnitMatch[1]);
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [data, targetTrans, uiTrans] = await Promise.all([
        loadJson<OxfordSnapshot>(nativeFetch, 'oxford.json'),
        lang !== 'en' ? loadLangTranslations(nativeFetch, lang) : Promise.resolve(null),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangTranslations(nativeFetch, uiBase)
          : Promise.resolve(null),
      ]);
      const allUnits = data.levels.flatMap((l) =>
        l.units.map((u) => ({ level: l, unit: u })),
      );
      const idx = allUnits.findIndex((x) => x.unit.unitId === unitId);
      if (idx < 0) return jsonResponse({ error: 'الوحدة غير موجودة' }, 404);
      const { level, unit } = allUnits[idx];
      const { units: _unused, ...levelMeta } = level;
      const prevUnitId = idx > 0 ? allUnits[idx - 1].unit.unitId : null;
      const nextUnitId = idx + 1 < allUnits.length ? allUnits[idx + 1].unit.unitId : null;
      const rawDistractors = allUnits
        .slice(Math.max(0, idx - 3), Math.min(allUnits.length, idx + 4))
        .flatMap((x) => x.unit.words)
        .filter((w) => !unit.words.some((uw) => uw.id === w.id))
        .slice(0, 16);
      const [locWords, locDist] = await Promise.all([
        localizeStaticOxfordWordsLive(unit.words, lang, uiBase, targetTrans, uiTrans),
        localizeStaticOxfordWordsLive(rawDistractors, lang, uiBase, targetTrans, uiTrans),
      ]);
      const distractors = locDist.map((lw) => ({
        id: lw.id,
        target: lw.target,
        meaningAr: lw.meaningAr,
        pronAr: lw.pronAr ?? '',
      }));
      return jsonResponse({
        level: { ...levelMeta, firstUnitId: level.units[0]?.unitId ?? '' },
        unit: { ...unit, words: locWords },
        prevUnitId,
        nextUnitId,
        distractors,
      });
    }

    const oxReviewMatch = path.match(/^\/api\/oxford\/review\/([^/]+)\/(\d+)$/);
    if (oxReviewMatch) {
      const levelId = decodeURIComponent(oxReviewMatch[1]);
      const groupIdx = Math.max(1, Number(oxReviewMatch[2]) || 1);
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [data, targetTrans, uiTrans] = await Promise.all([
        loadJson<OxfordSnapshot>(nativeFetch, 'oxford.json'),
        lang !== 'en' ? loadLangTranslations(nativeFetch, lang) : Promise.resolve(null),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangTranslations(nativeFetch, uiBase)
          : Promise.resolve(null),
      ]);
      const level = data.levels.find((l) => l.levelId === levelId);
      if (!level) return jsonResponse({ error: 'المراجعة غير موجودة' }, 404);
      const start = (groupIdx - 1) * 4;
      const groupUnits = level.units.slice(start, start + 4);
      if (!groupUnits.length) return jsonResponse({ error: 'المراجعة غير موجودة' }, 404);
      const { units: _unused, ...levelMeta } = level;
      const flatWords = groupUnits.flatMap((u) => u.words);
      const locWords = await localizeStaticOxfordWordsLive(
        flatWords,
        lang,
        uiBase,
        targetTrans,
        uiTrans,
      );
      return jsonResponse({
        reviewId: `${levelId}-r${groupIdx}`,
        groupIdx,
        startUnitNumber: groupUnits[0].unitNumber,
        endUnitNumber: groupUnits[groupUnits.length - 1].unitNumber,
        level: levelMeta,
        words: locWords,
      });
    }

    if (path === '/api/oxford/words') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [data, targetTrans, uiTrans] = await Promise.all([
        loadJson<OxfordSnapshot>(nativeFetch, 'oxford.json'),
        lang !== 'en' ? loadLangTranslations(nativeFetch, lang) : Promise.resolve(null),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangTranslations(nativeFetch, uiBase)
          : Promise.resolve(null),
      ]);
      const levelNum = q.has('level') ? Number(q.get('level')) : -1;
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const pos = (q.get('pos') ?? '').trim().toLowerCase();
      const sort = q.get('sort') || 'rank';
      const page = Math.max(0, Number(q.get('page') ?? 0) || 0);
      const pageSize = Math.max(1, Number(q.get('pageSize') ?? 60) || 60);
      const allWords = data.levels.flatMap((l, lIdx) =>
        l.units.flatMap((u) => u.words.map((w) => ({ ...w, level: w.level ?? lIdx, levelId: l.levelId }))),
      );
      let pool = allWords;
      if (levelNum >= 0 && levelNum <= 5) pool = pool.filter((w) => w.level === levelNum);
      if (pos && pos !== 'all') pool = pool.filter((w) => String(w.pos ?? '').toLowerCase() === pos);
      if (search) {
        pool = pool.filter(
          (w) =>
            String(w.target ?? '').toLowerCase().includes(search) ||
            String(w.meaningAr ?? '').toLowerCase().includes(search),
        );
      }
      if (sort === 'shortest') {
        pool = [...pool].sort((a, b) => String(a.target).length - String(b.target).length);
      }
      const total = pool.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages - 1);
      const pageItems = pool.slice(safePage * pageSize, (safePage + 1) * pageSize);
      const locItems = await localizeStaticOxfordWordsLive(
        pageItems,
        lang,
        uiBase,
        targetTrans,
        uiTrans,
      );
      return jsonResponse({
        total,
        totalAll: allWords.length,
        page: safePage,
        pageSize,
        totalPages,
        items: locItems,
      });
    }

    if (path === '/api/oxford/stories') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [data, targetTrans, uiTrans] = await Promise.all([
        loadJson<{ catalog: Array<Record<string, unknown>> }>(nativeFetch, 'oxford-stories.json'),
        loadLangTranslations(nativeFetch, lang),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangTranslations(nativeFetch, uiBase)
          : Promise.resolve(null),
      ]);
      const localized: Array<Record<string, unknown>> = data.catalog.map((s) => {
        const enTitle = String(s.title ?? '');
        const nextTitle =
          lang === 'en' ? enTitle : translateLineWithDict(enTitle, targetTrans)?.text ?? enTitle;
        const nextAlt =
          uiBase === 'ar'
            ? String(s.arabicTitle ?? '')
            : uiBase === 'en'
              ? enTitle
              : translateLineWithDict(enTitle, uiTrans)?.text ?? enTitle;
        return { ...s, title: nextTitle, arabicTitle: nextAlt };
      });
      const level = q.has('level') ? Number(q.get('level')) : -1;
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const filtered = localized.filter((s) => {
        if (level >= 0 && Number(s.level) !== level) return false;
        if (!search) return true;
        return (
          String(s.title ?? '').toLowerCase().includes(search) ||
          String(s.arabicTitle ?? '').toLowerCase().includes(search)
        );
      });
      if (lang !== 'en' && filtered.length > 0) {
        const missingIdx: number[] = [];
        const missingSrc: string[] = [];
        filtered.forEach((s, idx) => {
          const orig = data.catalog.find(
            (d) =>
              String(d.levelId ?? '') === String(s.levelId ?? '') &&
              String(d.groupIdx ?? '') === String(s.groupIdx ?? ''),
          );
          const origTitle = String(orig?.title ?? '');
          if (origTitle && s.title === origTitle && /[A-Za-z]/.test(origTitle)) {
            missingIdx.push(idx);
            missingSrc.push(origTitle);
          }
        });
        if (missingSrc.length > 0) {
          const translated = await translateBatchClientSide(nativeFetch, missingSrc, lang, 40);
          missingIdx.forEach((fi, ti) => {
            if (translated[ti]) filtered[fi] = { ...filtered[fi], title: translated[ti] };
          });
        }
      }
      return jsonResponse(filtered);
    }

    const oxStoryMatch = path.match(/^\/api\/oxford\/stories\/([^/]+)\/(\d+)$/);
    if (oxStoryMatch) {
      const key = `${decodeURIComponent(oxStoryMatch[1])}:${oxStoryMatch[2]}`;
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [data, preOxMap, targetTrans, uiTrans] = await Promise.all([
        loadJson<{ detailsByKey: Record<string, Record<string, unknown>> }>(
          nativeFetch,
          'oxford-stories.json',
        ),
        loadLangOxfordStoriesMap(nativeFetch, lang),
        loadLangTranslations(nativeFetch, lang),
        uiBase !== 'ar' && uiBase !== 'en'
          ? loadLangTranslations(nativeFetch, uiBase)
          : Promise.resolve(null),
      ]);
      const found = data.detailsByKey[key];
      if (!found) return jsonResponse({ error: 'قصة هذه الوحدة غير موجودة' }, 404);
      const preFound = preOxMap?.[key];
      const ver = (found.version || {}) as Record<string, unknown>;
      const ar = (found.arabic || {}) as Record<string, unknown>;
      const enTitle = String(ver.title ?? '');
      const enLines = Array.isArray(ver.lines) ? (ver.lines as string[]) : [];
      const baseProns = Array.isArray(ver.pron) ? (ver.pron as string[]) : [];
      let nextTitle =
        lang === 'en'
          ? enTitle
          : preFound?.title?.trim() || translateLineWithDict(enTitle, targetTrans)?.text || enTitle;
      let nextLines =
        lang === 'en'
          ? enLines
          : preFound?.lines?.length
            ? preFound.lines
            : enLines.map((line) => translateLineWithDict(line, targetTrans)?.text ?? line);
      let rawProns =
        lang === 'en'
          ? baseProns
          : preFound?.baseProns?.length
            ? preFound.baseProns
            : enLines.map((line, i) => translateLineWithDict(line, targetTrans)?.pron ?? baseProns[i] ?? '');
      const rawUnitWords = Array.isArray(found.unitWords)
        ? (found.unitWords as Array<Record<string, unknown>>)
        : [];
      const unitWords = resolvePreUnitWords(
        rawUnitWords,
        preFound?.unitWordsRaw,
        lang,
        uiBase,
        targetTrans,
        uiTrans,
      );
      if (lang !== 'en' && !preFound) {
        const batchSrc: string[] = [];
        const needsTitle = (!nextTitle || nextTitle === enTitle) && /[A-Za-z]/.test(enTitle);
        if (needsTitle) batchSrc.push(enTitle);
        const lineIdx: number[] = [];
        nextLines.forEach((line, i) => {
          if (line === enLines[i] && /[A-Za-z]/.test(line)) {
            lineIdx.push(i);
            batchSrc.push(line);
          }
        });
        const wordIdx: number[] = [];
        unitWords.forEach((uw, i) => {
          const origW = String(rawUnitWords[i]?.target ?? '');
          if (origW && String(uw.target ?? '') === origW && /[A-Za-z]/.test(origW)) {
            wordIdx.push(i);
            batchSrc.push(origW);
          }
        });
        if (batchSrc.length > 0) {
          const trMap = await translateMapClientSide(nativeFetch, batchSrc, lang, 180);
          if (needsTitle) nextTitle = trMap.get(enTitle.trim()) || nextTitle;
          if (lineIdx.length > 0) {
            nextLines = [...nextLines];
            rawProns = [...rawProns];
            for (const li of lineIdx) {
              const tLine = trMap.get(enLines[li].trim());
              if (tLine && tLine !== enLines[li]) {
                nextLines[li] = tLine;
                rawProns[li] = '';
              }
            }
          }
          for (const wi of wordIdx) {
            const origW = String(rawUnitWords[wi]?.target ?? '').trim();
            const tWord = trMap.get(origW);
            if (tWord && tWord !== origW && isValidStaticSingleWord(origW, tWord, lang)) {
              unitWords[wi] = {
                ...unitWords[wi],
                target: tWord,
                pron: localizeClientPhonetic('', tWord, lang, { uiLang: uiBase }),
              };
            }
          }
        }
      }
      const nextPron = rawProns.map((p, i) =>
        localizeClientPhonetic(p ?? '', nextLines[i] ?? '', lang, { uiLang: uiBase }),
      );
      const nextArabicTitle =
        uiBase === 'ar'
          ? String(ar.title ?? preFound?.arabicTitle ?? '')
          : uiBase === 'en'
            ? enTitle
            : translateLineWithDict(enTitle, uiTrans)?.text ?? enTitle;
      const nextArabicLines =
        uiBase === 'ar'
          ? (Array.isArray(ar.lines) ? (ar.lines as string[]) : preFound?.arabicLines ?? enLines)
          : uiBase === 'en'
            ? enLines
            : enLines.map((line) => translateLineWithDict(line, uiTrans)?.text ?? line);
      return jsonResponse({
        ...found,
        version: {
          ...ver,
          title: nextTitle,
          lines: nextLines,
          pron: nextPron,
          ...(preFound?.wordCount ? { wordCount: preFound.wordCount } : {}),
        },
        arabic: { ...ar, title: nextArabicTitle, lines: nextArabicLines },
        unitWords,
      });
    }

    // ── Places ────────────────────────────────────────────────────────────────
    if (path === '/api/places') {
      const data = await loadJson<PlacesSnapshot>(nativeFetch, 'places.json');
      return jsonResponse({
        totalWords: data.totalWords,
        totalSentences: data.totalSentences,
        places: data.places.map(({ words, sentences, ...meta }) => ({
          ...meta,
          wordCount: Array.isArray(words) ? words.length : Number(meta.wordCount ?? 0),
          sentenceCount: Array.isArray(sentences) ? sentences.length : Number(meta.sentenceCount ?? 0),
        })),
      });
    }

    const extractPlaceWordTuple = (raw: unknown): { word: string; pron: string; meaningAr: string; zone: string } => {
      if (Array.isArray(raw)) {
        return {
          word: String(raw[0] ?? ''),
          pron: String(raw[1] ?? ''),
          meaningAr: String(raw[2] ?? ''),
          zone: String(raw[3] ?? ''),
        };
      }
      const o = (raw || {}) as Record<string, unknown>;
      return {
        word: String(o.word ?? o.text ?? ''),
        pron: String(o.pronAr ?? o.pron ?? ''),
        meaningAr: String(o.meaningAr ?? o.meaning ?? ''),
        zone: String(o.zone ?? ''),
      };
    };

    const extractPlaceSentenceTuple = (raw: unknown): { text: string; ar: string; zone: string } => {
      if (Array.isArray(raw)) {
        return {
          text: String(raw[0] ?? ''),
          ar: String(raw[1] ?? ''),
          zone: String(raw[2] ?? ''),
        };
      }
      const o = (raw || {}) as Record<string, unknown>;
      return {
        text: String(o.text ?? ''),
        ar: String(o.ar ?? o.meaningAr ?? o.meaning ?? ''),
        zone: String(o.zone ?? ''),
      };
    };

    const placeQuizMatch = path.match(/^\/api\/places\/([^/]+)\/quiz$/);
    if (placeQuizMatch) {
      const placeId = decodeURIComponent(placeQuizMatch[1]);
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const zone = q.get('zone') || 'all';
      const count = Math.min(20, Math.max(1, Number(q.get('count') ?? 10) || 10));
      const [data, targetTrans, uiTrans] = await Promise.all([
        loadJson<PlacesSnapshot>(nativeFetch, 'places.json'),
        lang !== 'en' && lang !== 'ar' ? loadLangTranslations(nativeFetch, lang) : Promise.resolve(null),
        uiBase !== 'ar' && uiBase !== 'en' ? loadLangTranslations(nativeFetch, uiBase) : Promise.resolve(null),
      ]);
      const place = data.places.find((p) => p.id === placeId);
      if (!place) return jsonResponse({ error: 'المكان غير موجود' }, 404);
      const allWords = place.words.map((raw, idx) => ({ idx, ...extractPlaceWordTuple(raw) }));
      const pool = zone !== 'all' ? allWords.filter((w) => w.zone === zone) : allWords;
      const sample = pool.slice(0, count);
      const enWordsToTr: string[] = [];
      const draftQuestions = sample.map((w, idx) => {
        const distractors: string[] = [];
        for (let i = 1; distractors.length < 3 && i < allWords.length; i++) {
          const candRaw = allWords[(idx * 7 + i * 13) % allWords.length];
          const cand = uiBase === 'en' ? candRaw.word : candRaw.meaningAr;
          const curCorrect = uiBase === 'en' ? w.word : w.meaningAr;
          if (cand && cand !== curCorrect && !distractors.includes(cand)) distractors.push(cand);
        }
        const correctEn = w.word;
        const correctAr = w.meaningAr;
        if (lang !== 'en' && lang !== 'ar') enWordsToTr.push(w.word);
        return { idx, w, correctEn, correctAr, distractors };
      });
      const trMap = new Map<string, string>();
      if (enWordsToTr.length > 0) {
        const missing: string[] = [];
        for (const src of enWordsToTr) {
          const hit = targetTrans ? lookupDictPair(src, targetTrans)?.[0] : '';
          if (hit) trMap.set(src, hit);
          else missing.push(src);
        }
        if (missing.length > 0) {
          const out = await translateBatchClientSide(nativeFetch, missing, lang, 40);
          missing.forEach((src, i) => {
            if (out[i]) trMap.set(src, out[i]);
          });
        }
      }
      const uiMap = new Map<string, string>();
      if (uiBase !== 'ar' && uiBase !== 'en') {
        const allMeaningEn: string[] = [];
        for (const dq of draftQuestions) allMeaningEn.push(dq.correctEn);
        const missingUi: string[] = [];
        for (const src of allMeaningEn) {
          const hit = uiTrans ? lookupDictPair(src, uiTrans)?.[0] : '';
          if (hit) uiMap.set(src, hit);
          else missingUi.push(src);
        }
        if (missingUi.length > 0) {
          const out = await translateBatchClientSide(nativeFetch, missingUi, uiBase, 40);
          missingUi.forEach((src, i) => {
            if (out[i]) uiMap.set(src, out[i]);
          });
        }
      }
      const questions = draftQuestions.map(({ idx, w, correctEn, correctAr, distractors }) => {
        const targetWord =
          lang === 'ar'
            ? correctAr
            : lang === 'en'
              ? correctEn
              : trMap.get(correctEn) || correctEn;
        const correct =
          uiBase === 'ar'
            ? lang === 'ar'
              ? correctEn
              : correctAr
            : uiBase === 'en'
              ? correctEn
              : uiMap.get(correctEn) || correctEn;
        const options = [...distractors, correct].sort();
        return {
          id: `${placeId}:q:${idx}:${correctEn}`,
          word: targetWord,
          pron:
            lang === 'en'
              ? localizeClientPhonetic(w.pron, targetWord, lang, { uiLang: uiBase })
              : lang === 'ar'
                ? ''
                : localizeClientPhonetic('', targetWord, lang, { uiLang: uiBase }),
          correct,
          options,
          zone: w.zone,
        };
      });
      return jsonResponse({ placeId, lang, zone, questions });
    }

    const placeMatch = path.match(/^\/api\/places\/([^/]+)$/);
    if (placeMatch) {
      const placeId = decodeURIComponent(placeMatch[1]);
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const tab = q.get('tab') === 'sentences' || q.get('kind') === 'sentences' ? 'sentences' : 'words';
      const zone = q.get('zone') || 'all';
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const page = Math.max(0, Number(q.get('page') ?? 0) || 0);
      const pageSize = Math.min(60, Math.max(10, Number(q.get('pageSize') ?? 30) || 30));
      const [data, targetTrans, uiTrans] = await Promise.all([
        loadJson<PlacesSnapshot>(nativeFetch, 'places.json'),
        lang !== 'en' && lang !== 'ar' ? loadLangTranslations(nativeFetch, lang) : Promise.resolve(null),
        uiBase !== 'ar' && uiBase !== 'en' ? loadLangTranslations(nativeFetch, uiBase) : Promise.resolve(null),
      ]);
      const place = data.places.find((p) => p.id === placeId);
      if (!place) return jsonResponse({ error: 'المكان غير موجود' }, 404);
      const zoneLabelMap = new Map((place.zones || []).map((z) => [z.id, z.labelAr]));
      const { words: rawWords, sentences: rawSentences, ...rawMeta } = place;
      const meta = {
        ...rawMeta,
        wordCount: Array.isArray(rawWords) ? rawWords.length : Number(rawMeta.wordCount ?? 0),
        sentenceCount: Array.isArray(rawSentences) ? rawSentences.length : Number(rawMeta.sentenceCount ?? 0),
        zones: place.zones || [],
      };

      if (tab === 'words') {
        let pool = (rawWords || []).map((raw, idx) => ({ idx, ...extractPlaceWordTuple(raw) }));
        if (zone && zone !== 'all') pool = pool.filter((item) => item.zone === zone);
        if (search) {
          pool = pool.filter(
            (item) =>
              item.word.toLowerCase().includes(search) ||
              item.meaningAr.toLowerCase().includes(search) ||
              (zoneLabelMap.get(item.zone) || '').toLowerCase().includes(search),
          );
        }
        const total = pool.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const safePage = Math.min(page, totalPages - 1);
        const slice = pool.slice(safePage * pageSize, (safePage + 1) * pageSize);

        const missingTarget: string[] = [];
        const targetMap = new Map<string, [string, string]>();
        if (lang !== 'en' && lang !== 'ar') {
          for (const w of slice) {
            const hit = targetTrans ? lookupDictPair(w.word, targetTrans) : null;
            if (hit) targetMap.set(w.word, hit);
            else if (/[A-Za-z]/.test(w.word)) missingTarget.push(w.word);
          }
          if (missingTarget.length > 0) {
            const translated = await translateBatchClientSide(nativeFetch, missingTarget, lang, 60);
            missingTarget.forEach((src, i) => {
              if (translated[i]) targetMap.set(src, [translated[i], '']);
            });
          }
        }

        const uiMap = new Map<string, string>();
        if (uiBase !== 'ar' && uiBase !== 'en') {
          const missingUi: string[] = [];
          for (const w of slice) {
            const hit = uiTrans ? lookupDictPair(w.word, uiTrans)?.[0] : '';
            if (hit) uiMap.set(w.word, hit);
            else if (/[A-Za-z]/.test(w.word)) missingUi.push(w.word);
          }
          if (missingUi.length > 0) {
            const translated = await translateBatchClientSide(nativeFetch, missingUi, uiBase, 60);
            missingUi.forEach((src, i) => {
              if (translated[i]) uiMap.set(src, translated[i]);
            });
          }
        }

        const items = slice.map((w) => {
          const tPair = targetMap.get(w.word);
          const wordText =
            lang === 'ar'
              ? w.meaningAr
              : lang === 'en'
                ? w.word
                : tPair?.[0] || w.word;
          const rawPron =
            lang === 'ar' ? '' : lang === 'en' ? w.pron : tPair?.[1] || '';
          const meaningText =
            uiBase === 'ar'
              ? lang === 'ar'
                ? w.word
                : w.meaningAr
              : uiBase === 'en'
                ? w.word
                : uiMap.get(w.word) || w.word;
          return {
            id: `${place.id}:w:${w.idx}`,
            word: wordText,
            pron: localizeClientPhonetic(rawPron, wordText, lang, { uiLang: uiBase }),
            meaningAr: meaningText,
            zone: w.zone,
            zoneLabelAr: zoneLabelMap.get(w.zone) || '',
          };
        });

        return jsonResponse({ lang, tab, zone, page: safePage, pageSize, total, totalPages, place: meta, items });
      }

      let sPool = (rawSentences || []).map((raw, idx) => ({ idx, ...extractPlaceSentenceTuple(raw) }));
      if (zone && zone !== 'all') sPool = sPool.filter((item) => item.zone === zone);
      if (search) {
        sPool = sPool.filter(
          (item) =>
            item.text.toLowerCase().includes(search) ||
            item.ar.toLowerCase().includes(search) ||
            (zoneLabelMap.get(item.zone) || '').toLowerCase().includes(search),
        );
      }
      const total = sPool.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages - 1);
      const sSlice = sPool.slice(safePage * pageSize, (safePage + 1) * pageSize);

      const sTargetMap = new Map<string, [string, string]>();
      if (lang !== 'en' && lang !== 'ar') {
        const missing: string[] = [];
        for (const s of sSlice) {
          const hit = targetTrans ? lookupDictPair(s.text, targetTrans) : null;
          if (hit) sTargetMap.set(s.text, hit);
          else if (/[A-Za-z]/.test(s.text)) missing.push(s.text);
        }
        if (missing.length > 0) {
          const translated = await translateBatchClientSide(nativeFetch, missing, lang, 60);
          missing.forEach((src, i) => {
            if (translated[i]) sTargetMap.set(src, [translated[i], '']);
          });
        }
      }

      const sUiMap = new Map<string, string>();
      if (uiBase !== 'ar' && uiBase !== 'en') {
        const missingUi: string[] = [];
        for (const s of sSlice) {
          const hit = uiTrans ? lookupDictPair(s.text, uiTrans)?.[0] : '';
          if (hit) sUiMap.set(s.text, hit);
          else if (/[A-Za-z]/.test(s.text)) missingUi.push(s.text);
        }
        if (missingUi.length > 0) {
          const translated = await translateBatchClientSide(nativeFetch, missingUi, uiBase, 60);
          missingUi.forEach((src, i) => {
            if (translated[i]) sUiMap.set(src, translated[i]);
          });
        }
      }

      const items = sSlice.map((s) => {
        const tPair = sTargetMap.get(s.text);
        const text =
          lang === 'ar'
            ? s.ar
            : lang === 'en'
              ? s.text
              : tPair?.[0] || s.text;
        const rawPron = lang === 'ar' ? '' : lang === 'en' ? '' : tPair?.[1] || '';
        const ar =
          uiBase === 'ar'
            ? lang === 'ar'
              ? s.text
              : s.ar
            : uiBase === 'en'
              ? s.text
              : sUiMap.get(s.text) || s.text;
        return {
          id: `${place.id}:s:${s.idx}`,
          text,
          pron: localizeClientPhonetic(rawPron, text, lang, { uiLang: uiBase }),
          ar,
          zone: s.zone,
          zoneLabelAr: zoneLabelMap.get(s.zone) || '',
        };
      });

      return jsonResponse({ lang, tab, zone, page: safePage, pageSize, total, totalPages, place: meta, items });
    }

    // ── School Curriculum (deduplicated .gzbin) ───────────────────────────────
    if (path.startsWith('/api/school/')) {
      const data = await loadGzJson<SchoolSnapshot>(nativeFetch, 'school.gzbin');
      if (path === '/api/school/countries') return jsonResponse(data.countries);
      if (path === '/api/school/grades') {
        const country = (q.get('country') ?? 'iq').toLowerCase().trim() || 'iq';
        return jsonResponse(data.gradesByCountry[country] ?? data.gradesByCountry.iq ?? []);
      }
      if (path === '/api/school/resources-summary') {
        const country = (q.get('country') ?? 'iq').toLowerCase().trim() || 'iq';
        return jsonResponse(
          data.resourcesSummaryByCountry[country] ?? data.resourcesSummaryByCountry.iq ?? {},
        );
      }
      const grResMatch = path.match(/^\/api\/school\/grade\/([^/]+)\/resources$/);
      if (grResMatch) {
        const id = decodeURIComponent(grResMatch[1]);
        const found = data.resourcesByGradeId[id];
        return found ? jsonResponse(found) : jsonResponse({ error: 'موارد هذا الصف غير متوفرة' }, 404);
      }
      const grMatch = path.match(/^\/api\/school\/grade\/([^/]+)$/);
      if (grMatch) {
        const id = decodeURIComponent(grMatch[1]);
        const found = data.gradesById[id];
        return found ? jsonResponse(found) : jsonResponse({ error: 'الصف الدراسي غير موجود' }, 404);
      }
      const lessonMatch = path.match(/^\/api\/school\/lesson\/([^/]+)$/);
      if (lessonMatch) {
        const lessonId = decodeURIComponent(lessonMatch[1]);
        for (const [gradeId, grade] of Object.entries(data.gradesById)) {
          const flat: Array<{
            unit: NonNullable<typeof grade.units>[number];
            lesson: NonNullable<NonNullable<typeof grade.units>[number]['lessons']>[number];
            unitIdx: number;
          }> = [];
          (grade.units ?? []).forEach((unit, unitIdx) => {
            (unit.lessons ?? []).forEach((lesson) => flat.push({ unit, lesson, unitIdx }));
          });
          const hitIdx = flat.findIndex((x) => x.lesson.id === lessonId);
          if (hitIdx >= 0) {
            const hit = flat[hitIdx];
            const res = data.resourcesByGradeId[gradeId];
            const unitNum = hit.unitIdx + 1;
            return jsonResponse({
              grade,
              unit: hit.unit,
              lesson: hit.lesson,
              prevLessonId: hitIdx > 0 ? flat[hitIdx - 1].lesson.id : null,
              nextLessonId: hitIdx + 1 < flat.length ? flat[hitIdx + 1].lesson.id : null,
              essays: (res?.essays ?? []).filter((e) => e.unitNumber === unitNum),
              passagesAndStories: (res?.passagesAndStories ?? []).filter((p) => p.unitNumber === unitNum),
              activityUnit: (res?.activityUnits ?? []).find((a) => a.unitNumber === unitNum) ?? null,
            });
          }
        }
        return jsonResponse({ error: 'الدرس غير موجود' }, 404);
      }
    }

    // ── Specialties (metadata + per-specialty .gzbin + lab) ──────────────────
    const resolveExactOrBatchMap = async (
      enTexts: string[],
      targetLang: string,
      dict: CompactTransMap | null,
    ): Promise<Map<string, [string, string]>> => {
      const map = new Map<string, [string, string]>();
      if (!enTexts.length || !targetLang || targetLang === 'en') return map;
      const missing: string[] = [];
      const seen = new Set<string>();
      for (const raw of enTexts) {
        const clean = raw.trim();
        if (!clean || seen.has(clean)) continue;
        seen.add(clean);
        const exact = dict ? lookupDictPair(clean, dict) : null;
        if (exact && exact[0] && exact[0].trim()) {
          map.set(clean, exact);
        } else if (/[A-Za-z]/.test(clean)) {
          missing.push(clean);
        }
      }
      if (missing.length > 0) {
        const translated = await translateBatchClientSide(nativeFetch, missing, targetLang, 120);
        missing.forEach((src, i) => {
          const out = translated[i]?.trim();
          if (out) map.set(src, [out, '']);
        });
      }
      return map;
    };

    if (path === '/api/specialties' || path === '/api/medical/specialties') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [all, targetTrans, uiTrans] = await Promise.all([
        loadJson<SpecialtyMeta[]>(nativeFetch, 'specialties.json'),
        lang !== 'en' && lang !== 'en-gb' ? loadLangTranslations(nativeFetch, lang) : Promise.resolve(null),
        uiBase !== 'ar' && uiBase !== 'en' ? loadLangTranslations(nativeFetch, uiBase) : Promise.resolve(null),
      ]);
      const domain = (q.get('domain') ?? 'all').trim().toLowerCase();
      const filtered =
        domain && domain !== 'all' ? all.filter((s) => (s.domain ?? 'medical') === domain) : all;
      const namesEn = filtered.map((s) => s.nameEn);
      const [tMap, uMap] = await Promise.all([
        lang !== 'en' ? resolveExactOrBatchMap(namesEn, lang, targetTrans) : Promise.resolve(new Map<string, [string, string]>()),
        uiBase !== 'ar' && uiBase !== 'en' ? resolveExactOrBatchMap(namesEn, uiBase, uiTrans) : Promise.resolve(new Map<string, [string, string]>()),
      ]);
      return jsonResponse(
        filtered.map((s) => ({
          ...s,
          nameAr:
            uiBase === 'ar'
              ? s.nameAr
              : uiBase === 'en'
                ? s.nameEn
                : uMap.get(s.nameEn.trim())?.[0] || s.nameEn,
          nameEn: lang === 'en' ? s.nameEn : tMap.get(s.nameEn.trim())?.[0] || s.nameEn,
        })),
      );
    }

    if (path === '/api/specialties/lab' || path === '/api/medical/lab') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const [targetTrans, uiTrans] = await Promise.all([
        lang !== 'en' && lang !== 'en-gb' ? loadLangTranslations(nativeFetch, lang) : Promise.resolve(null),
        uiBase !== 'ar' && uiBase !== 'en' ? loadLangTranslations(nativeFetch, uiBase) : Promise.resolve(null),
      ]);
      const base = buildDefaultSpecialtyLabPayload(lang, uiBase);
      const labEnStrings: string[] = [base.infusionBanner.targetPhrase];
      base.markers.forEach((m) => {
        labEnStrings.push(m.en, m.phraseEn);
      });
      base.cases.forEach((c) => labEnStrings.push(c.keyPhraseEn));
      base.formulas.forEach((f) => labEnStrings.push(f.en));
      const [tMap, uMap] = await Promise.all([
        lang !== 'en' ? resolveExactOrBatchMap(labEnStrings, lang, targetTrans) : Promise.resolve(new Map<string, [string, string]>()),
        uiBase !== 'ar' && uiBase !== 'en' ? resolveExactOrBatchMap(labEnStrings, uiBase, uiTrans) : Promise.resolve(new Map<string, [string, string]>()),
      ]);
      const mapTarget = (enText: string) => {
        const hit = tMap.get(enText.trim());
        const text = lang === 'en' ? enText : hit?.[0] || enText;
        const pron = localizeClientPhonetic(hit?.[1] || '', text, lang, { uiLang: uiBase });
        return { text, pron };
      };
      const mapUi = (enText: string, arText: string) => {
        if (uiBase === 'ar') return arText;
        if (uiBase === 'en') return enText;
        return uMap.get(enText.trim())?.[0] || enText;
      };
      base.markers = base.markers.map((m) => {
        const nm = mapTarget(m.en);
        const ph = mapTarget(m.phraseEn);
        return {
          ...m,
          targetName: nm.text,
          pron: nm.pron,
          targetPhrase: ph.text,
          phrasePron: ph.pron,
          meaning: mapUi(m.en, m.ar),
        };
      });
      base.cases = base.cases.map((c) => {
        const kp = mapTarget(c.keyPhraseEn);
        return {
          ...c,
          targetKeyPhrase: kp.text,
          keyPhrasePron: kp.pron,
          keyPhraseMeaning: mapUi(c.keyPhraseEn, c.keyPhraseAr),
        };
      });
      base.formulas = base.formulas.map((f) => {
        const nm = mapTarget(f.en);
        return {
          ...f,
          targetName: nm.text,
          pron: nm.pron,
          name: mapUi(f.en, f.nameAr),
        };
      });
      const bTarget = mapTarget(base.infusionBanner.targetPhrase);
      base.infusionBanner = {
        targetPhrase: bTarget.text,
        pron: bTarget.pron,
        meaning: mapUi(base.infusionBanner.targetPhrase, base.infusionBanner.meaning),
      };
      return jsonResponse(base);
    }

    if (path === '/api/specialties/items' || path === '/api/medical/items') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const specialty = q.get('specialty') || 'lab-analysis';
      const kind = q.get('kind') === 'sentences' ? 'sentences' : 'words';
      const category = Number(q.get('category') ?? -1);
      const level = Number(q.get('level') ?? -1);
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const page = Math.max(0, Number(q.get('page') ?? 0) || 0);
      const pageSize = 24;
      const [bucket, targetTrans, uiTrans] = await Promise.all([
        loadGzJson<SpecialtyBucket>(nativeFetch, `specialties/${encodeURIComponent(specialty)}.gzbin`),
        lang !== 'en' && lang !== 'en-gb' ? loadLangTranslations(nativeFetch, lang) : Promise.resolve(null),
        uiBase !== 'ar' && uiBase !== 'en' ? loadLangTranslations(nativeFetch, uiBase) : Promise.resolve(null),
      ]);
      let pool = bucket[kind];
      if (category >= 0 && category < bucket.meta.categories.length) {
        pool = pool.filter((r) => r[4] === category);
      }
      if (level >= 0 && level <= 5) pool = pool.filter((r) => r[3] === level);
      if (search) {
        pool = pool.filter(
          (r) =>
            String(r[0]).toLowerCase().includes(search) ||
            String(r[2]).toLowerCase().includes(search) ||
            String(r[1]).includes(search),
        );
      }
      const total = pool.length;
      const slice = pool.slice(page * pageSize, (page + 1) * pageSize);
      const enBatch = [bucket.meta.nameEn, ...slice.map((r) => String(r[0]))];
      const [tMap, uMap] = await Promise.all([
        lang !== 'en' ? resolveExactOrBatchMap(enBatch, lang, targetTrans) : Promise.resolve(new Map<string, [string, string]>()),
        uiBase !== 'ar' && uiBase !== 'en' ? resolveExactOrBatchMap(enBatch, uiBase, uiTrans) : Promise.resolve(new Map<string, [string, string]>()),
      ]);
      const metaNameUi =
        uiBase === 'ar'
          ? bucket.meta.nameAr
          : uiBase === 'en'
            ? bucket.meta.nameEn
            : uMap.get(bucket.meta.nameEn.trim())?.[0] || bucket.meta.nameEn;
      return jsonResponse({
        specialty: { ...bucket.meta, nameAr: metaNameUi },
        kind,
        items: slice.map((row, idx) => {
          const enText = String(row[0]);
          const arMeaning = String(row[2]);
          const tHit = lang !== 'en' ? tMap.get(enText.trim()) : undefined;
          const targetText = lang === 'en' ? enText : tHit?.[0] || enText;
          const rawPron = lang === 'en' ? String(row[1]) : tHit?.[1] || '';
          const meaning =
            uiBase === 'ar'
              ? arMeaning
              : uiBase === 'en'
                ? enText
                : uMap.get(enText.trim())?.[0] || enText;
          return {
            id: page * pageSize + idx + 1,
            text: targetText,
            pron: localizeClientPhonetic(rawPron, targetText, lang, { uiLang: uiBase }),
            meaning,
            level: Number(row[3]),
            category: Number(row[4]),
          };
        }),
        total,
        pageSize,
      });
    }

    if (path === '/api/specialties/stage' || path === '/api/medical/stage') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const specialty = q.get('specialty') || 'lab-analysis';
      const unit = Number(q.get('unit') ?? 0);
      const [bucket, targetTrans, uiTrans] = await Promise.all([
        loadGzJson<SpecialtyBucket>(nativeFetch, `specialties/${encodeURIComponent(specialty)}.gzbin`),
        lang !== 'en' && lang !== 'en-gb' ? loadLangTranslations(nativeFetch, lang) : Promise.resolve(null),
        uiBase !== 'ar' && uiBase !== 'en' ? loadLangTranslations(nativeFetch, uiBase) : Promise.resolve(null),
      ]);
      const wSlice = bucket.words.slice(unit * 20, (unit + 1) * 20);
      const sSlice = bucket.sentences.slice(unit * 20, (unit + 1) * 20);
      const allEn = [...wSlice.map((r) => String(r[0])), ...sSlice.map((r) => String(r[0]))];
      const [tMap, uMap] = await Promise.all([
        lang !== 'en' ? resolveExactOrBatchMap(allEn, lang, targetTrans) : Promise.resolve(new Map<string, [string, string]>()),
        uiBase !== 'ar' && uiBase !== 'en' ? resolveExactOrBatchMap(allEn, uiBase, uiTrans) : Promise.resolve(new Map<string, [string, string]>()),
      ]);
      const mapRow = (row: (string | number)[]) => {
        const enText = String(row[0]);
        const arGloss = String(row[2]);
        const tHit = lang !== 'en' ? tMap.get(enText.trim()) : undefined;
        const target = lang === 'en' ? enText : tHit?.[0] || enText;
        const rawPron = lang === 'en' ? String(row[1]) : tHit?.[1] || '';
        const gloss =
          uiBase === 'ar'
            ? arGloss
            : uiBase === 'en'
              ? enText
              : uMap.get(enText.trim())?.[0] || enText;
        return {
          key: enText,
          target,
          pron: localizeClientPhonetic(rawPron, target, lang, { uiLang: uiBase }),
          gloss,
        };
      };
      return jsonResponse({
        stage: unit,
        topic: 19,
        words: wSlice.map(mapRow),
        sentences: sSlice.map((s, idx) => ({
          id: unit * 20 + idx + 1,
          ...mapRow(s),
        })),
      });
    }

    // ── Daily Phrases ─────────────────────────────────────────────────────────
    if (path === '/api/daily-phrases') {
      const data = await loadJson<{
        categories: unknown[];
        numbers: unknown[];
        items: Array<{ id: string; cat: string; text: string; ar: string; pron: string; urgent?: boolean }>;
      }>(nativeFetch, 'daily-phrases.json');
      const cat = (q.get('cat') ?? 'all').trim();
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const page = Math.max(0, Number(q.get('page') ?? 0) || 0);
      const pageSize = Math.min(50, Math.max(10, Number(q.get('pageSize') ?? 24) || 24));
      const counts: Record<string, number> = { all: data.items.length };
      for (const it of data.items) counts[it.cat] = (counts[it.cat] ?? 0) + 1;
      const filtered = data.items.filter((it) => {
        if (cat && cat !== 'all' && it.cat !== cat) return false;
        if (!search) return true;
        return (
          it.text.toLowerCase().includes(search) ||
          it.ar.toLowerCase().includes(search) ||
          it.pron.includes(search)
        );
      });
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages - 1);
      return jsonResponse({
        lang: q.get('lang') ?? 'en',
        categories: data.categories,
        numbers: data.numbers,
        counts,
        page: safePage,
        pageSize,
        total,
        totalPages,
        items: filtered.slice(safePage * pageSize, (safePage + 1) * pageSize),
      });
    }

    // ── Confusables ───────────────────────────────────────────────────────────
    if (path === '/api/confusables') {
      const data = await loadJson<{
        categories: unknown[];
        en: unknown[];
        ar: unknown[];
      }>(nativeFetch, 'confusables.json');
      const rawLang = (q.get('lang') ?? 'en').toLowerCase();
      const items = rawLang === 'ar' ? data.ar : data.en;
      return jsonResponse({
        lang: rawLang,
        categories: data.categories,
        items,
        total: items.length,
        quizCount: Math.min(12, items.length),
      });
    }

    // ── Idioms & Quiz ─────────────────────────────────────────────────────────
    if (path === '/api/idioms') {
      const data = await loadJson<{
        categories: unknown[];
        items: Array<{ id: string; cat: string; phrase: string; meaningAr: string; literalAr: string; example: string; exampleAr: string; [k: string]: unknown }>;
      }>(nativeFetch, 'idioms.json');
      const cat = (q.get('cat') ?? 'all').trim().toLowerCase();
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const favs = new Set((q.get('favs') ?? '').split(',').map((s) => s.trim()).filter(Boolean));
      const page = Math.max(0, Number(q.get('page') ?? 0) || 0);
      const pageSize = Math.min(48, Math.max(8, Number(q.get('pageSize') ?? 24) || 24));
      const counts: Record<string, number> = { all: data.items.length, favorites: 0 };
      for (const it of data.items) {
        counts[it.cat] = (counts[it.cat] ?? 0) + 1;
        if (favs.has(it.id)) counts.favorites += 1;
      }
      const filtered = data.items.filter((it) => {
        if (cat === 'favorites' && !favs.has(it.id)) return false;
        if (cat !== 'all' && cat !== 'favorites' && it.cat !== cat) return false;
        if (!search) return true;
        return (
          it.phrase.toLowerCase().includes(search) ||
          it.meaningAr.toLowerCase().includes(search) ||
          it.literalAr.toLowerCase().includes(search)
        );
      });
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages - 1);
      return jsonResponse({
        lang: q.get('lang') ?? 'en',
        cat,
        page: safePage,
        pageSize,
        total,
        totalPages,
        categories: data.categories,
        counts,
        items: filtered.slice(safePage * pageSize, (safePage + 1) * pageSize),
      });
    }

    if (path === '/api/idioms/quiz') {
      const data = await loadJson<{
        items: Array<{ id: string; phrase: string; meaningAr: string; literalAr: string; pronAr?: string; example: string; exampleAr: string }>;
      }>(nativeFetch, 'idioms.json');
      const count = Math.min(15, Math.max(1, Number(q.get('count') ?? 8) || 8));
      const questions = data.items.slice(0, count).map((it, idx) => {
        const opts = [it];
        for (let i = 1; opts.length < 4 && i < data.items.length; i++) {
          const cand = data.items[(idx * 17 + i * 29) % data.items.length];
          if (cand.id !== it.id && !opts.some((o) => o.id === cand.id)) opts.push(cand);
        }
        return {
          id: it.id,
          meaningAr: it.meaningAr,
          exampleAr: it.exampleAr,
          example: it.example,
          correctId: it.id,
          options: opts.map((o) => ({
            id: o.id,
            phrase: o.phrase,
            literalAr: o.literalAr,
            pronAr: o.pronAr ?? '',
          })),
        };
      });
      return jsonResponse({ lang: q.get('lang') ?? 'en', questions });
    }

    // ── Verbs Lab, Dictation Phrases, Placement Test ──────────────────────────
    if (path === '/api/verbs-lab') {
      return jsonResponse(await loadJson(nativeFetch, 'verbs-lab.json'));
    }

    if (path === '/api/dictation-phrases') {
      const data = await loadJson<{
        lang: string;
        categories: unknown[];
        items: unknown[];
        totalAll: number;
        totalBatches: number;
      }>(nativeFetch, 'dictation-phrases.json');
      const batch = Math.max(0, Number(q.get('batch') ?? 0) || 0);
      const batchSize = 250;
      return jsonResponse({
        ...data,
        batch,
        items: data.items.slice(batch * batchSize, (batch + 1) * batchSize),
      });
    }

    if (path === '/api/placement-test') {
      return jsonResponse(await loadJson(nativeFetch, 'placement-test.json'));
    }

    // ── Roleplay ──────────────────────────────────────────────────────────────
    if (path.startsWith('/api/roleplay/')) {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      type StaticChoice = { id: string; text: string; ar: string; pron?: string; quality: string; feedbackAr: string };
      type StaticStep = {
        partnerRoleAr: string;
        partnerLine: string;
        partnerAr: string;
        partnerPron?: string;
        userPromptAr: string;
        hintAr: string;
        choices: StaticChoice[];
      };
      type StaticScenario = {
        id: string;
        category: string;
        titleAr: string;
        settingAr: string;
        levelAr: string;
        isInterview?: boolean;
        stepsCount?: number;
        steps: StaticStep[];
      };
      type StaticBankItem = {
        id: string;
        theme: string;
        roleTagAr: string;
        question: string;
        questionAr: string;
        questionPron?: string;
        weakAnswer: string;
        weakReasonAr: string;
        strongAnswer: string;
        strongWhyAr: string;
        strongPron?: string;
        tipAr: string;
      };
      const data = await loadJson<{
        categories: unknown[];
        categoryCounts: Record<string, number>;
        scenarios: StaticScenario[];
        interviewThemes: unknown[];
        interviewThemeCounts: Record<string, number>;
        interviewBank: StaticBankItem[];
      }>(nativeFetch, 'roleplay.json');

      if (path === '/api/roleplay/catalog') {
        return jsonResponse({
          lang,
          categories: data.categories,
          categoryCounts: data.categoryCounts,
          scenarios: data.scenarios.map((s) => ({
            id: s.id,
            category: s.category,
            titleAr: s.titleAr,
            settingAr: s.settingAr,
            levelAr: s.levelAr,
            isInterview: Boolean(s.isInterview),
            stepsCount: Array.isArray(s.steps) ? s.steps.length : Number(s.stepsCount || 6),
          })),
          interviewThemes: data.interviewThemes,
          interviewThemeCounts: data.interviewThemeCounts,
          interviewBankTotal: data.interviewBank.length,
        });
      }

      const scMatch = path.match(/^\/api\/roleplay\/scenario\/([^/]+)$/);
      if (scMatch) {
        const id = decodeURIComponent(scMatch[1]);
        const found = data.scenarios.find((s) => s.id === id);
        if (!found) return jsonResponse({ error: 'الموقف غير موجود' }, 404);
        if (lang === 'ar') {
          return jsonResponse({
            lang: 'ar',
            scenario: {
              ...found,
              steps: found.steps.map((st) => ({
                ...st,
                partnerLine: st.partnerAr,
                partnerAr: st.partnerLine,
                choices: st.choices.map((c) => ({
                  ...c,
                  text: c.ar,
                  ar: c.text,
                })),
              })),
            },
          });
        }
        if (lang !== 'en' && lang !== 'en-gb') {
          const strs: string[] = [];
          for (const st of found.steps) {
            strs.push(st.partnerLine);
            for (const c of st.choices) strs.push(c.text);
          }
          const trMap = await translateMapClientSide(nativeFetch, strs, lang, Math.max(80, strs.length));
          const localized: StaticScenario = {
            ...found,
            steps: found.steps.map((st) => {
              const pText = trMap.get(st.partnerLine.trim())?.trim() || st.partnerLine;
              return {
                ...st,
                partnerLine: pText,
                partnerPron: localizeClientPhonetic('', pText, lang, { uiLang: uiBase }),
                choices: st.choices.map((c) => {
                  const cText = trMap.get(c.text.trim())?.trim() || c.text;
                  return {
                    ...c,
                    text: cText,
                    pron: localizeClientPhonetic('', cText, lang, { uiLang: uiBase }),
                  };
                }),
              };
            }),
          };
          return jsonResponse({ lang, scenario: localized });
        }
        return jsonResponse({ lang, scenario: found });
      }

      if (path === '/api/roleplay/interview-bank') {
        const theme = (q.get('theme') ?? 'all').trim().toLowerCase() || 'all';
        const search = (q.get('search') ?? '').trim().toLowerCase();
        const page = Math.max(0, Number.parseInt(q.get('page') ?? '0', 10) || 0);
        const pageSize = Math.min(36, Math.max(8, Number.parseInt(q.get('pageSize') ?? '18', 10) || 18));

        const filtered = data.interviewBank.filter((item) => {
          if (theme !== 'all' && item.theme !== theme) return false;
          if (!search) return true;
          return (
            item.question.toLowerCase().includes(search) ||
            item.questionAr.toLowerCase().includes(search) ||
            item.strongAnswer.toLowerCase().includes(search) ||
            item.roleTagAr.toLowerCase().includes(search) ||
            item.tipAr.toLowerCase().includes(search)
          );
        });
        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const safePage = Math.min(page, totalPages - 1);
        const slice = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

        let items = slice;
        if (lang === 'ar') {
          items = slice.map((item) => ({
            ...item,
            question: item.questionAr,
            questionAr: item.question,
            questionPron: '',
            strongAnswer: item.strongWhyAr ? `${item.strongWhyAr} — (${item.tipAr})` : item.strongAnswer,
            strongPron: '',
            weakAnswer: item.weakReasonAr,
          }));
        } else if (lang !== 'en' && lang !== 'en-gb') {
          const strs: string[] = [];
          for (const item of slice) strs.push(item.question, item.weakAnswer, item.strongAnswer);
          const trMap = await translateMapClientSide(nativeFetch, strs, lang, Math.max(90, strs.length));
          items = slice.map((item) => {
            const qText = trMap.get(item.question.trim())?.trim() || item.question;
            const wText = trMap.get(item.weakAnswer.trim())?.trim() || item.weakAnswer;
            const sText = trMap.get(item.strongAnswer.trim())?.trim() || item.strongAnswer;
            return {
              ...item,
              question: qText,
              questionPron: localizeClientPhonetic('', qText, lang, { uiLang: uiBase }),
              weakAnswer: wText,
              strongAnswer: sText,
              strongPron: localizeClientPhonetic('', sText, lang, { uiLang: uiBase }),
            };
          });
        }

        return jsonResponse({
          lang,
          theme,
          page: safePage,
          pageSize,
          total,
          totalPages,
          themes: data.interviewThemes,
          items,
        });
      }

      if (path === '/api/roleplay/mock-interview') {
        const theme = (q.get('theme') ?? 'all').trim().toLowerCase() || 'all';
        const count = Math.min(12, Math.max(5, Number.parseInt(q.get('count') ?? '8', 10) || 8));
        const pool = theme === 'all' ? data.interviewBank : data.interviewBank.filter((x) => x.theme === theme);
        const source = pool.length >= 4 ? pool : data.interviewBank;
        const chosen = [...source].sort(() => Math.random() - 0.5).slice(0, Math.min(count, source.length));

        let questions = chosen;
        if (lang === 'ar') {
          questions = chosen.map((item) => ({
            ...item,
            question: item.questionAr,
            questionAr: item.question,
            questionPron: '',
            strongAnswer: item.strongWhyAr ? `${item.strongWhyAr} — (${item.tipAr})` : item.strongAnswer,
            strongPron: '',
            weakAnswer: item.weakReasonAr,
          }));
        } else if (lang !== 'en' && lang !== 'en-gb') {
          const strs: string[] = [];
          for (const item of chosen) strs.push(item.question, item.strongAnswer, item.weakAnswer);
          const trMap = await translateMapClientSide(nativeFetch, strs, lang, Math.max(60, strs.length));
          questions = chosen.map((item) => {
            const qText = trMap.get(item.question.trim())?.trim() || item.question;
            const wText = trMap.get(item.weakAnswer.trim())?.trim() || item.weakAnswer;
            const sText = trMap.get(item.strongAnswer.trim())?.trim() || item.strongAnswer;
            return {
              ...item,
              question: qText,
              questionPron: localizeClientPhonetic('', qText, lang, { uiLang: uiBase }),
              weakAnswer: wText,
              strongAnswer: sText,
              strongPron: localizeClientPhonetic('', sText, lang, { uiLang: uiBase }),
            };
          });
        }
        return jsonResponse({ lang, questions });
      }
    }

    // ── Sentence Builder ──────────────────────────────────────────────────────
    if (path === '/api/sentence-builder/meta') {
      const data = await loadJson<{ meta: unknown }>(nativeFetch, 'sentence-builder.json');
      return jsonResponse(data.meta);
    }

    if (path === '/api/sentence-builder/drills') {
      const data = await loadJson<{
        drillsByLevel: Record<string, Array<{ cat?: string; [k: string]: unknown }>>;
      }>(nativeFetch, 'sentence-builder.json');
      const level = (q.get('level') ?? 'A1').toUpperCase();
      const cat = (q.get('cat') ?? 'all').toLowerCase();
      const page = Math.max(0, Number(q.get('page') ?? 0) || 0);
      const pageSize = 18;
      const levelPool = data.drillsByLevel[level] ?? data.drillsByLevel.A1 ?? [];
      const catCounts: Record<string, number> = { all: levelPool.length };
      for (const d of levelPool) {
        const c = String(d.cat ?? 'statements');
        catCounts[c] = (catCounts[c] ?? 0) + 1;
      }
      const filtered = cat === 'all' ? levelPool : levelPool.filter((d) => d.cat === cat);
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages - 1);
      return jsonResponse({
        lang: q.get('lang') ?? 'en',
        level,
        cat,
        page: safePage,
        pageSize,
        total,
        totalPages,
        catCounts,
        items: filtered.slice(safePage * pageSize, (safePage + 1) * pageSize),
      });
    }

    // ── Speaking Videos & Podcasts ────────────────────────────────────────────
    if (path === '/api/speaking-videos') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const data = await loadJson<{
        catalog: {
          levels: unknown[];
          videos: Array<{ lines: Array<{ text: string; pron: string; [k: string]: unknown }>; [k: string]: unknown }>;
        };
      }>(nativeFetch, 'speaking-videos.json');
      return jsonResponse({
        ...data.catalog,
        videos: data.catalog.videos.map((v) => ({
          ...v,
          lines: v.lines.map((l) => ({
            ...l,
            pron: localizeClientPhonetic(l.pron, l.text, lang, { uiLang: uiBase }),
          })),
        })),
      });
    }
    const spMatch = path.match(/^\/api\/speaking-videos\/([^/]+)$/);
    if (spMatch) {
      const id = decodeURIComponent(spMatch[1]);
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const data = await loadJson<{
        detailsById: Record<
          string,
          { lines: Array<{ text: string; pron: string; [k: string]: unknown }>; [k: string]: unknown }
        >;
      }>(nativeFetch, 'speaking-videos.json');
      const found = data.detailsById[id];
      return found
        ? jsonResponse({
            ...found,
            lines: found.lines.map((l) => ({
              ...l,
              pron: localizeClientPhonetic(l.pron, l.text, lang, { uiLang: uiBase }),
            })),
          })
        : jsonResponse({ error: 'الفيديو غير موجود' }, 404);
    }

    if (path === '/api/podcasts') {
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const data = await loadJson<{
        catalog: {
          items: Array<{
            id?: string;
            level?: number;
            cefrCode?: string;
            title?: string;
            arabicTitle?: string;
            descriptionAr?: string;
            topicTagAr?: string;
            [k: string]: unknown;
          }>;
          totalEpisodes: number;
          levelCounts: Record<string, number>;
        };
      }>(nativeFetch, 'podcasts.json');
      const level = Number(q.get('level') ?? -1);
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const page = Math.max(0, Number(q.get('page') ?? 0) || 0);
      const pageSize = Math.max(1, Number(q.get('pageSize') ?? 15) || 15);
      const filtered = data.catalog.items.filter((it) => {
        if (level >= 0 && Number(it.level) !== level) return false;
        if (!search) return true;
        return JSON.stringify(it).toLowerCase().includes(search);
      });
      const sliced = filtered.slice(page * pageSize, (page + 1) * pageSize);
      const needTargetTr = lang !== 'en';
      const needUiTr = uiBase !== 'ar' && uiBase !== 'en';
      let items = sliced;
      if (needTargetTr || uiBase !== 'ar') {
        const [targetTrans, uiTrans] = await Promise.all([
          needTargetTr ? loadLangTranslations(nativeFetch, lang) : Promise.resolve(null),
          needUiTr ? loadLangTranslations(nativeFetch, uiBase) : Promise.resolve(null),
        ]);
        const enTitles = sliced.map((it) => String(it.title ?? ''));
        const [tMap, uMap] = await Promise.all([
          needTargetTr
            ? resolveExactOrBatchMap(enTitles, lang, targetTrans)
            : Promise.resolve(new Map<string, [string, string]>()),
          needUiTr
            ? resolveExactOrBatchMap(enTitles, uiBase, uiTrans)
            : Promise.resolve(new Map<string, [string, string]>()),
        ]);
        items = sliced.map((it) => {
          const enTitle = String(it.title ?? '');
          const cleanKey = enTitle.trim();
          const nextTitle = needTargetTr ? tMap.get(cleanKey)?.[0] || enTitle : enTitle;
          if (uiBase === 'ar') {
            return { ...it, title: nextTitle };
          }
          const cefrFallback = String(it.cefrCode ?? '');
          const nextArabicTitle =
            uiBase === 'en' ? enTitle : uMap.get(cleanKey)?.[0] || enTitle;
          const descRaw = String(it.descriptionAr ?? '');
          const tagRaw = String(it.topicTagAr ?? '');
          const isArabicUi = uiBase === 'fa' || uiBase === 'ur' || uiBase === 'ps';
          return {
            ...it,
            title: nextTitle,
            arabicTitle: !isArabicUi && /[\u0600-\u06FF]/.test(nextArabicTitle) ? enTitle : nextArabicTitle,
            descriptionAr: !isArabicUi && /[\u0600-\u06FF]/.test(descRaw) ? enTitle : descRaw,
            topicTagAr: !isArabicUi && /[\u0600-\u06FF]/.test(tagRaw) ? cefrFallback : tagRaw,
          };
        });
      }
      return jsonResponse({
        items,
        total: filtered.length,
        totalEpisodes: data.catalog.totalEpisodes,
        levelCounts: data.catalog.levelCounts,
        page,
        pageSize,
      });
    }
    const podMatch = path.match(/^\/api\/podcasts\/([^/]+)$/);
    if (podMatch) {
      const id = decodeURIComponent(podMatch[1]);
      const lang = normalizeStaticLang(q.get('lang'));
      const uiBase = getActiveUiLangParam(q);
      const data = await loadJson<{
        detailsById: Record<
          string,
          {
            title?: string;
            arabicTitle?: string;
            descriptionAr?: string;
            topicTagAr?: string;
            cefrCode?: string;
            chapters?: Array<{ titleEn?: string; titleAr?: string; [k: string]: unknown }>;
            lines?: Array<{ text?: string; pron?: string; translation?: string; [k: string]: unknown }>;
            vocabHighlights?: Array<{ term?: string; pron?: string; translation?: string; [k: string]: unknown }>;
            [k: string]: unknown;
          }
        >;
      }>(nativeFetch, 'podcasts.json');
      const found = data.detailsById[id];
      if (!found) return jsonResponse({ error: 'الحلقة غير موجودة' }, 404);
      const needTargetTr = lang !== 'en';
      const needUiTr = uiBase !== 'ar' && uiBase !== 'en';
      if (!needTargetTr && uiBase === 'ar') {
        return jsonResponse(found);
      }
      const [targetTrans, uiTrans] = await Promise.all([
        needTargetTr ? loadLangTranslations(nativeFetch, lang) : Promise.resolve(null),
        needUiTr ? loadLangTranslations(nativeFetch, uiBase) : Promise.resolve(null),
      ]);
      const enPool: string[] = [];
      if (found.title) enPool.push(found.title);
      for (const ch of found.chapters ?? []) {
        if (ch.titleEn) enPool.push(ch.titleEn);
      }
      for (const l of found.lines ?? []) {
        if (l.text) enPool.push(l.text);
      }
      for (const v of found.vocabHighlights ?? []) {
        if (v.term) enPool.push(v.term);
      }
      const [tMap, uMap] = await Promise.all([
        needTargetTr
          ? resolveExactOrBatchMap(enPool, lang, targetTrans)
          : Promise.resolve(new Map<string, [string, string]>()),
        needUiTr
          ? resolveExactOrBatchMap(enPool, uiBase, uiTrans)
          : Promise.resolve(new Map<string, [string, string]>()),
      ]);
      const isArabicUi = uiBase === 'ar' || uiBase === 'fa' || uiBase === 'ur' || uiBase === 'ps';
      const pickUi = (enSrc: string, arVal: string): string => {
        if (uiBase === 'ar') return arVal;
        if (uiBase === 'en') return enSrc;
        const mapped = uMap.get(enSrc.trim())?.[0];
        if (mapped) return mapped;
        return !isArabicUi && /[\u0600-\u06FF]/.test(arVal) ? enSrc : arVal;
      };
      const enTitle = String(found.title ?? '');
      const nextTitle = needTargetTr ? tMap.get(enTitle.trim())?.[0] || enTitle : enTitle;
      const descRaw = String(found.descriptionAr ?? '');
      const tagRaw = String(found.topicTagAr ?? '');
      const cefrFallback = String(found.cefrCode ?? '');
      return jsonResponse({
        ...found,
        title: nextTitle,
        arabicTitle: pickUi(enTitle, String(found.arabicTitle ?? '')),
        descriptionAr:
          uiBase === 'ar'
            ? descRaw
            : !isArabicUi && /[\u0600-\u06FF]/.test(descRaw)
              ? enTitle
              : descRaw,
        topicTagAr:
          uiBase === 'ar'
            ? tagRaw
            : !isArabicUi && /[\u0600-\u06FF]/.test(tagRaw)
              ? cefrFallback
              : tagRaw,
        chapters: (found.chapters ?? []).map((ch) => {
          const chEn = String(ch.titleEn ?? '');
          const nextChEn = needTargetTr ? tMap.get(chEn.trim())?.[0] || chEn : chEn;
          return {
            ...ch,
            titleEn: nextChEn,
            titleAr: pickUi(chEn, String(ch.titleAr ?? '')),
          };
        }),
        lines: (found.lines ?? []).map((l) => {
          const lineEn = String(l.text ?? '');
          const tPair = needTargetTr ? tMap.get(lineEn.trim()) : undefined;
          const nextText = tPair?.[0] || lineEn;
          const rawPron = needTargetTr
            ? nextText !== lineEn
              ? tPair?.[1] || ''
              : String(l.pron ?? '')
            : String(l.pron ?? '');
          return {
            ...l,
            text: nextText,
            pron: localizeClientPhonetic(rawPron, nextText, lang, { uiLang: uiBase }),
            translation: pickUi(lineEn, String(l.translation ?? '')),
          };
        }),
        vocabHighlights: (found.vocabHighlights ?? []).map((v) => {
          const termEn = String(v.term ?? '');
          const tPair = needTargetTr ? tMap.get(termEn.trim()) : undefined;
          const nextTerm = tPair?.[0] || termEn;
          const rawPron = needTargetTr
            ? nextTerm !== termEn
              ? tPair?.[1] || ''
              : String(v.pron ?? '')
            : String(v.pron ?? '');
          return {
            ...v,
            term: nextTerm,
            pron: localizeClientPhonetic(rawPron, nextTerm, lang, { uiLang: uiBase }),
            translation: pickUi(termEn, String(v.translation ?? '')),
          };
        }),
      });
    }

    // ── Events, Cosmetics, Real Cartoons Languages ────────────────────────────
    if (path === '/api/events') return jsonResponse(await loadJson(nativeFetch, 'events.json'));
    if (path === '/api/cosmetics') return jsonResponse(await loadJson(nativeFetch, 'cosmetics.json'));
    if (path === '/api/real-cartoons/languages') {
      return jsonResponse(await loadJson(nativeFetch, 'real-cartoons-languages.json'));
    }

    if (path === '/api/real-cartoons') {
      const lang = normalizeStaticLang(q.get('lang'));
      const isEnglish = lang === 'en' || lang === 'en-gb';
      const relFile = isEnglish ? 'real-cartoons.gzbin' : `foreign-cartoons/${lang}.gzbin`;
      let data: {
        totalEpisodes: number;
        totalClips: number;
        levelCounts: number[];
        series: unknown[];
        episodes: Array<{
          id?: string;
          index?: number;
          seriesId?: string;
          level?: number;
          title?: string;
          arabicTitle?: string;
          parts?: unknown;
          [k: string]: unknown;
        }>;
      };
      try {
        data = await loadGzJson(nativeFetch, relFile);
      } catch {
        try {
          data = await loadGzJson(nativeFetch, 'real-cartoons.gzbin');
        } catch {
          return jsonResponse({
            items: [],
            total: 0,
            totalEpisodes: 0,
            totalClips: 0,
            page: 0,
            pageSize: Math.min(40, Math.max(6, Number(q.get('pageSize') ?? 16) || 16)),
            series: [],
            levelCounts: [0, 0, 0, 0],
          });
        }
      }
      const series = (q.get('series') ?? 'all').trim();
      const level = Number(q.get('level') ?? -1);
      const search = (q.get('search') ?? '').trim().toLowerCase();
      const page = Math.max(0, Number(q.get('page') ?? 0) || 0);
      const pageSize = Math.min(40, Math.max(6, Number(q.get('pageSize') ?? 16) || 16));
      let pool = data.episodes;
      if (series && series !== 'all') pool = pool.filter((e) => e.seriesId === series);
      if (level >= 0) pool = pool.filter((e) => Number(e.level) === level);
      if (search) {
        pool = pool.filter(
          (e) =>
            String(e.title ?? '').toLowerCase().includes(search) ||
            String(e.arabicTitle ?? '').toLowerCase().includes(search) ||
            String(e.seriesEn ?? '').toLowerCase().includes(search) ||
            String(e.seriesAr ?? '').toLowerCase().includes(search),
        );
      }
      const total = pool.length;
      const items = pool.slice(page * pageSize, (page + 1) * pageSize).map(({ parts: _p, ...summary }) => summary);
      return jsonResponse({
        items,
        total,
        totalEpisodes: data.totalEpisodes,
        totalClips: data.totalClips,
        page,
        pageSize,
        series: data.series,
        levelCounts: data.levelCounts,
      });
    }

    const rcTranscribeMatch = path.match(/^\/api\/real-cartoons\/([^/]+)\/transcribe$/);
    const rcDetailMatch = path.match(/^\/api\/real-cartoons\/([^/]+)$/);
    if (rcTranscribeMatch || rcDetailMatch) {
      const id = decodeURIComponent((rcTranscribeMatch ?? rcDetailMatch)![1]);
      let lang = normalizeStaticLang(q.get('lang'));
      const prefixMatch = id.match(/^([a-z]{2,3})-\d+$/i);
      if (prefixMatch && prefixMatch[1].toLowerCase() !== 'real') {
        lang = normalizeStaticLang(prefixMatch[1]);
      }
      const uiBase = getActiveUiLangParam(q);
      const isEnglish = lang === 'en' || lang === 'en-gb';
      const relFile = isEnglish ? 'real-cartoons.gzbin' : `foreign-cartoons/${lang}.gzbin`;
      let data: {
        episodes: Array<{
          id?: string;
          index?: number;
          parts?: Array<{
            partNumber?: number;
            startSec?: number;
            endSec?: number;
            lines?: Array<{ en?: string; pron?: string; ar?: string; [k: string]: unknown }>;
            [k: string]: unknown;
          }>;
          [k: string]: unknown;
        }>;
      };
      try {
        data = await loadGzJson(nativeFetch, relFile);
      } catch {
        try {
          data = await loadGzJson(nativeFetch, 'real-cartoons.gzbin');
        } catch {
          return jsonResponse({ error: 'المقطع غير متوفر لهذه اللغة حالياً' }, 404);
        }
      }
      const idx = data.episodes.findIndex((e) => e.id === id);
      if (idx < 0) return jsonResponse({ error: 'المقطع غير موجود' }, 404);
      const ep = data.episodes[idx];
      const epIndex = Number(ep.index ?? idx + 1) || idx + 1;
      const rawParts = ep.parts ?? [];
      const hasAnyEmptyPart = rawParts.some((p) => !Array.isArray(p.lines) || p.lines.length === 0);

      let targetTrans: CompactTransMap | null = null;
      let liveTrMap = new Map<string, string>();
      if (hasAnyEmptyPart && lang !== 'en' && lang !== 'en-gb') {
        targetTrans = await loadLangTranslations(nativeFetch, lang);
        const baseLang = lang.split('-')[0].toLowerCase();
        const missingEn: string[] = [];
        for (const p of rawParts) {
          if (Array.isArray(p.lines) && p.lines.length > 0) continue;
          const seeds = buildFallbackSceneSeeds(epIndex, Number(p.partNumber ?? 1));
          for (const s of seeds) {
            if (!s.presets?.[baseLang] && !s.presets?.[lang] && !translateLineWithDict(s.en, targetTrans)) {
              missingEn.push(s.en);
            }
          }
        }
        if (missingEn.length > 0 && lang !== 'ar') {
          liveTrMap = await translateMapClientSide(nativeFetch, missingEn, lang, 40);
        }
      }

      return jsonResponse({
        ...ep,
        nativeAudioMatchesLang: true,
        parts: rawParts.map((p, pIdx) => {
          const existingLines = Array.isArray(p.lines) ? p.lines : [];
          if (existingLines.length > 0) {
            return {
              ...p,
              hasSynthesizedLines: false,
              lines: existingLines.map((l) => {
                const rawAr = String(l.ar ?? l.arabic ?? l.translation ?? '').trim();
                return {
                  ...l,
                  ar: rawAr,
                  pron: localizeClientPhonetic(String(l.pron ?? ''), String(l.en ?? ''), lang, {
                    uiLang: uiBase,
                  }),
                };
              }),
            };
          }
          const partNum = Number(p.partNumber ?? pIdx + 1) || pIdx + 1;
          const cues = buildTimedFallbackCues({
            episodeIndex: epIndex,
            partNumber: partNum,
            startSec: Number(p.startSec ?? 0),
            endSec: Number(p.endSec ?? Number(p.startSec ?? 0) + 60),
            lang,
            uiLang: uiBase,
            translateLine: (en) => {
              const dictHit = translateLineWithDict(en, targetTrans);
              if (dictHit) return dictHit;
              const tr = liveTrMap.get(en.trim());
              return tr ? { text: tr } : null;
            },
          });
          return {
            ...p,
            hasSynthesizedLines: !rcTranscribeMatch,
            lines: cues.map((c) => ({
              ...c,
              pron: localizeClientPhonetic(String(c.pron ?? ''), String(c.en ?? ''), lang, {
                uiLang: uiBase,
              }),
            })),
          };
        }),
        prevId: idx > 0 ? data.episodes[idx - 1].id ?? null : null,
        nextId: idx + 1 < data.episodes.length ? data.episodes[idx + 1].id ?? null : null,
      });
    }

    if (path === '/api/listening') {
      return jsonResponse({
        items: [],
        total: 0,
        totalEpisodes: 0,
        totalClips: 0,
        page: 0,
        pageSize: 10,
        series: [],
        levelCounts: [0, 0, 0, 0],
      });
    }

    const listenDetailMatch = path.match(/^\/api\/listening\/([^/]+)$/);
    if (listenDetailMatch) {
      return jsonResponse({ error: 'المقطع غير موجود' }, 404);
    }

    // ── Graceful empty responses for backend-only read endpoints on static hosts ──
    if (path === '/api/analytics/stats') {
      return jsonResponse({ totalVisits: 0, onlineNow: 0, dailyVisits: [] });
    }
    if (path.startsWith('/api/leaderboard/')) {
      return jsonResponse({ items: [], entries: [], me: null, dateKey: '' });
    }
    if (path === '/api/subscriptions/me') {
      return jsonResponse({ active: false, plan: 'free', expiresAt: null });
    }
    if (path === '/api/progress/load') {
      return jsonResponse({ found: false, snapshot: null });
    }
    if (path === '/api/duel/stats') {
      return jsonResponse({ online: 0, activeRooms: 0 });
    }
    if (path === '/api/community-stories') {
      return jsonResponse({ stories: [], total: 0 });
    }
    if (path === '/api/community-stories/ban-status') {
      return jsonResponse({ banned: false });
    }
    if (path === '/api/ui-translate/bundle') {
      return jsonResponse({ lang: q.get('lang') ?? 'ar', translations: {} });
    }
    if (path === '/api/app-config/nir-pass') {
      return jsonResponse({ publishedForAll: false, updatedAt: 0 });
    }
  } catch (err) {
    console.warn('[static-api-fallback] error for', path, err);
  }

  return null;
}
