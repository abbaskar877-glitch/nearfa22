import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { existsCompressed, readJsonCompressed, readJsonCompressedStrict } from './server/compressedFs.ts';
import { createEnglishDictHelper } from './server/storyWordLookup.ts';
import { renderStoryCoverSvg } from './server/storyArt.ts';
import { ORIGINAL_STORIES_EXPANSION } from './server/originalStoriesExpansion.ts';
import {
  listIllustratedStories,
  getIllustratedStoryDetail,
} from './server/illustratedStoriesService.ts';
import {
  getOxfordLevelsOverview,
  getOxfordRawLevels,
  enrichPathStageWords,
} from './server/oxfordService.ts';
import {
  getOxfordStoriesCatalog,
  getOxfordStoryDetail,
} from './server/oxfordStoriesService.ts';
import {
  DAILY_PHRASE_CATEGORIES,
  DAILY_QUICK_NUMBERS,
  DAILY_PHRASES_SEED,
} from './server/dailyPhrasesData.ts';
import { getExpandedDailyPhrases } from './server/dailyPhrasesExtra.ts';
import {
  ENGLISH_CONFUSABLES,
  NATIVE_LANG_CONFUSABLES,
} from './server/confusablesData.ts';
import {
  IDIOM_CATEGORIES,
  getEnglishIdiomsMaster,
} from './server/idiomsMasterData.ts';
import { getVerbsLabPayload } from './server/verbsLabService.ts';
import {
  ROLEPLAY_CATEGORIES,
  ROLEPLAY_SCENARIOS,
} from './server/roleplayMasterData.ts';
import {
  INTERVIEW_THEMES,
  INTERVIEW_QA_BANK,
} from './server/interviewBankData.ts';
import {
  CEFR_LEVELS,
  BUILDER_CATEGORIES,
  getBaseGrammarBlueprint,
  getSentenceBuilderPool,
} from './server/sentenceBuilderMasterData.ts';
import {
  getArabCountriesList,
  getGradesSummaryForCountry,
  getResourcesSummaryForCountry,
  getUnifiedSchoolGradeById,
  getUnifiedSchoolGradeResources,
} from './server/arabCurriculaService.ts';
import { buildExpandedSpecialtyBucket, getExpandedSpecialtyMetas } from './server/specialtyExpansion.ts';
import {
  getSpeakingVideosCatalog,
  getSpeakingVideoById,
} from './server/speakingVideosService.ts';
import {
  getPodcastsListResponse,
  getPodcastEpisodeById,
} from './server/podcastService.ts';
import {
  listEventsForCaller,
  listPublicCosmetics,
} from './server/eventsStudioService.ts';
import { generatePlacementTest } from './server/placementEngine.ts';
import {
  TOTAL_PATH_UNITS,
  getPathStoriesCatalog,
  getPathStoryDetail,
  type PathStoriesHostDeps,
} from './server/pathStoriesService.ts';
import { convertWordTupleToBritish } from './server/britishEnglish.ts';
import {
  getAvailableRealCartoonLanguages,
  getRawForeignCartoonsDataset,
} from './server/foreignCartoonsService.ts';
import {
  getListeningEpisodesForLang,
  getListeningSeriesMeta,
} from './server/multilingualCartoonsService.ts';
import { readPackedBuffer } from './server/dataPack.ts';
import {
  europeanTargetToArabicPhonetic,
  europeanTargetToLatinPhonetic,
  extractPureLatinTail,
  hangulToRomajiClient,
  isLatinPhoneticLang,
  kanaToRomajiClient,
} from './src/lib/latinPhoneticRules.ts';
import { pinyin } from 'pinyin-pro';
import {
  EXTRA_FOREIGN_LANG_SET,
  formatExtraPhonetic,
  toArabicStoryPronLineExtra,
  toLatinPhoneticExtra,
  type ExtraForeignLang,
} from './server/extraLangPhonetics.ts';
import { russianToArabic } from './server/targetLangService.ts';

type WordTuple = [string, string, string, number];
interface SentenceRecord {
  id: number;
  text: string;
  meaning: string;
  pron: string;
  level: number;
  source?: unknown[];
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
interface MedicalSpecialtyMeta {
  id: string;
  domain: string;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  categories: string[];
  wordCount: number;
  sentenceCount: number;
  totalCount: number;
}
interface SpecialtyBucket {
  meta?: MedicalSpecialtyMeta;
  words: Array<Array<string | number>>;
  sentences: Array<Array<string | number>>;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const OUT_DIR = path.join(__dirname, 'dist', 'static-api');

function writeJson(relPath: string, data: unknown): number {
  const fullPath = path.join(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  const text = JSON.stringify(data);
  fs.writeFileSync(fullPath, text, 'utf8');
  return Buffer.byteLength(text, 'utf8');
}

function writeText(relPath: string, text: string): number {
  const fullPath = path.join(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, text, 'utf8');
  return Buffer.byteLength(text, 'utf8');
}

function writeGzJson(relPath: string, data: unknown): number {
  const fullPath = path.join(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(data), 'utf8'), { level: 6 });
  fs.writeFileSync(fullPath, gz);
  return gz.byteLength;
}

async function main() {
  const t0 = Date.now();
  const distDir = path.join(__dirname, 'dist');
  if (!fs.existsSync(distDir)) {
    throw new Error('dist/ does not exist yet. Run vite build first.');
  }
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  // Preserve prebuilt animation static files shipped in public/static-api (used when gitignored data/animation-clips.json.br is absent in CI)
  const publicStaticApiDir = path.join(__dirname, 'public', 'static-api');
  if (fs.existsSync(publicStaticApiDir)) {
    for (const fileName of ['animation-index.json', 'animation-clips.gzbin']) {
      const src = path.join(publicStaticApiDir, fileName);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(OUT_DIR, fileName));
      }
    }
  }

  let totalBytes = 0;
  let fileCount = 0;
  const track = (bytes: number) => {
    totalBytes += bytes;
    fileCount += 1;
  };

  // 1. Core Words, Path Words, Sentences, Stories
  // Note: If immutable data/*.pack bundles are absent in a workspace/CI checkout,
  // gracefully fall back to empty arrays for base words/sentences while STILL
  // exporting all 528 TypeScript-bundled stories, 180 illustrated stories, SVG covers,
  // oxford stories, and all other standalone API catalogs so GitHub Pages never loses stories.
  const wordsPath = path.join(DATA_DIR, 'en-words.json');
  const corePackPath = path.join(DATA_DIR, 'core-data.pack');
  const hasCoreData =
    existsCompressed(wordsPath) ||
    fs.existsSync(corePackPath) ||
    fs.existsSync(path.join(__dirname, 'curriculum-data', 'core-data.pack'));
  if (!hasCoreData) {
    const msg =
      'Missing data/core-data.pack (en-words.json). Continuing static export with TypeScript-bundled stories, illustrated stories, and standalone catalogs.';
    if (process.env.REQUIRE_STATIC_API === '1') {
      throw new Error(msg);
    }
    console.warn(`[static-api] WARNING: ${msg}`);
  }
  const rawWords = readJsonCompressed<WordTuple[]>(wordsPath) ?? [];
  const britishWords = rawWords.map((w) => convertWordTupleToBritish(w));
  const englishDictHelper = createEnglishDictHelper(rawWords, britishWords);

  const stageWordsPool: WordTuple[] =
    readJsonCompressed<WordTuple[]>(path.join(DATA_DIR, 'regular-path-words.json')) ??
    rawWords.filter((w) => w[0].length >= 2).sort((a, b) => a[3] - b[3]);

  const rawSentences =
    readJsonCompressed<SentenceRecord[]>(path.join(DATA_DIR, 'sentences-full.json')) ?? [];
  const compactSentences = rawSentences.map((s) => ({
    id: s.id,
    text: s.text,
    meaning: s.meaning,
    pron: s.pron,
    level: s.level,
  }));
  const sentenceLevelCounts = [0, 0, 0, 0, 0, 0];
  for (const s of compactSentences) {
    if (s.level >= 0 && s.level <= 5) sentenceLevelCounts[s.level]++;
  }

  const rawStoriesBase =
    readJsonCompressed<{ list: StorySummary[]; stories: StoryFull[] }>(
      path.join(DATA_DIR, 'stories-full.json'),
    ) ?? { list: [], stories: [] };
  const seenStoryIds = new Set(rawStoriesBase.stories.map((s) => s.id));
  const rawStories = {
    list: [
      ...rawStoriesBase.list,
      ...ORIGINAL_STORIES_EXPANSION.list.filter((s) => !seenStoryIds.has(s.id)),
    ],
    stories: [
      ...rawStoriesBase.stories,
      ...ORIGINAL_STORIES_EXPANSION.stories.filter((s) => !seenStoryIds.has(s.id)),
    ],
  };
  const enrichedStories = rawStories.stories.map((story) => ({
    ...story,
    version: {
      ...story.version,
      pron:
        Array.isArray(story.version.pron) && story.version.pron.some((p) => p && p.trim())
          ? story.version.pron
          : story.version.lines.map((line) => englishDictHelper.pronounceText(line)),
    },
  }));

  track(writeJson('words.json', rawWords));
  track(writeJson('path-words.json', stageWordsPool));
  track(
    writeJson('sentences.json', {
      count: compactSentences.length,
      levels: sentenceLevelCounts,
      items: compactSentences,
    }),
  );
  track(writeJson('stories.json', { list: rawStories.list, stories: enrichedStories }));

  // Story SVG covers
  for (const s of rawStories.list) {
    const svg = renderStoryCoverSvg({
      id: s.id,
      level: s.level,
      title: s.title,
      arabicTitle: s.arabicTitle,
    });
    track(writeText(`story-covers/${s.id}.svg`, svg));
  }

  // 2. Illustrated Stories
  try {
    const illCatalog = await listIllustratedStories({ level: 'all', search: '', lang: 'en', uiLang: 'ar' });
    const illDetails: Record<string, unknown> = {};
    for (const s of illCatalog.stories) {
      const detail = await getIllustratedStoryDetail({
        id: s.id,
        lang: 'en',
        uiLang: 'ar',
        englishDictHelper,
      });
      if (detail) illDetails[s.id] = detail;
    }
    track(writeJson('illustrated-stories.json', { catalog: illCatalog, detailsById: illDetails }));
  } catch (err) {
    console.warn('[static-api] illustrated-stories skipped:', err);
  }

  // 3. Oxford 5000 (overview + full levels/units/words)
  try {
    const overview = getOxfordLevelsOverview();
    const rawLevels = getOxfordRawLevels();
    track(writeJson('oxford.json', { overview, levels: rawLevels }));
  } catch (err) {
    console.warn('[static-api] oxford skipped:', err);
  }

  // 4. Oxford Stories catalog + details
  try {
    const oxCatalog = await getOxfordStoriesCatalog({ lang: 'en', uiLang: 'ar', level: -1, search: '' });
    const oxDetails: Record<string, unknown> = {};
    for (const s of oxCatalog) {
      const det = await getOxfordStoryDetail(s.levelId, s.groupIdx, 'en', 'ar');
      if (det) oxDetails[`${s.levelId}:${s.groupIdx}`] = det;
    }
    track(writeJson('oxford-stories.json', { catalog: oxCatalog, detailsByKey: oxDetails }));
  } catch (err) {
    console.warn('[static-api] oxford-stories skipped:', err);
  }

  // 5. Path Stories catalog (156 units) + helper for stage data
  const sentencesSorted = [...compactSentences].sort((a, b) => a.level - b.level || a.id - b.id);
  const sentencesByLevel: typeof compactSentences[] = [[], [], [], [], [], []];
  for (const s of sentencesSorted) {
    sentencesByLevel[Math.min(5, Math.max(0, s.level))].push(s);
  }
  const wordToSentences = new Map<string, number[]>();
  sentencesSorted.forEach((s, idx) => {
    const tokens = new Set(
      s.text
        .toLowerCase()
        .split(/[^a-z']+/)
        .filter((t) => t.length >= 2),
    );
    for (const tok of tokens) {
      let arr = wordToSentences.get(tok);
      if (!arr) {
        arr = [];
        wordToSentences.set(tok, arr);
      }
      if (arr.length < 180) arr.push(idx);
    }
  });
  const getStageDataLocal = (stage: number) => {
    const start = stage * 20;
    const words = stageWordsPool.slice(start, start + 20).map((w) => ({
      key: w[0],
      target: w[0],
      pron: w[1],
      gloss: w[2],
    }));
    const cefrLevel = Math.min(5, Math.floor(stage / 130));
    const targetCount = stage % 2 === 0 ? 19 : 20;
    const seenIds = new Set<number>();
    const picked: typeof compactSentences = [];
    const minLen = cefrLevel >= 3 ? 28 : cefrLevel === 2 ? 20 : 8;
    for (const maxDelta of [1, 2]) {
      if (picked.length >= targetCount) break;
      for (const w of words) {
        const matches = wordToSentences.get(w.target.toLowerCase());
        if (!matches) continue;
        for (const sIdx of matches) {
          const sent = sentencesSorted[sIdx];
          if (seenIds.has(sent.id)) continue;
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
      const pool = sentencesByLevel[lvl];
      if (!pool.length) continue;
      const offset = ((stage % 130) * 11) % pool.length;
      for (let i = 0; i < pool.length && picked.length < targetCount; i++) {
        const sent = pool[(offset + i) % pool.length];
        if (!seenIds.has(sent.id) && (cefrLevel < 3 || sent.text.length >= 24)) {
          seenIds.add(sent.id);
          picked.push(sent);
        }
      }
    }
    return {
      stage,
      topic: Math.floor(stage / 10),
      words,
      sentences: picked.map((s) => ({
        id: s.id,
        key: s.text,
        target: s.text,
        pron: s.pron,
        gloss: s.meaning,
      })),
    };
  };

  // Precompute word enrichments for Path Stage (first 60 stages + lightweight lookup for all 780 on client)
  try {
    const sampleDeps: PathStoriesHostDeps = {
      getRawUnitBundle(unitId: number) {
        const safeUnit = Math.max(0, Math.min(TOTAL_PATH_UNITS - 1, Math.floor(unitId)));
        const level = Math.floor(safeUnit / 26);
        const unitInLevel = safeUnit % 26;
        const firstStage = level * 130 + unitInLevel * 5;
        const words: Array<{ key: string; target: string; pron: string; gloss: string }> = [];
        const sentences: Array<{ id: number; key: string; target: string; pron: string; gloss: string }> = [];
        for (let i = 0; i < 5; i++) {
          const st = getStageDataLocal(firstStage + i);
          words.push(...st.words);
          sentences.push(...st.sentences);
        }
        return {
          unitId: safeUnit,
          level,
          unitInLevel,
          unitNumber: unitInLevel + 1,
          stageStart: unitInLevel * 5 + 1,
          stageEnd: unitInLevel * 5 + 5,
          words,
          sentences,
        };
      },
      async getLocalizedUnitBundle(unitId: number, lang: string) {
        return { ...this.getRawUnitBundle(unitId), lang };
      },
    };
    const pathStoriesCatalog = await getPathStoriesCatalog(sampleDeps, {
      lang: 'en',
      uiLang: 'ar',
      level: -1,
      search: '',
      getLocalizedTuple: () => null,
    });
    const pathStoryDetails: Record<string, unknown> = {};
    for (let u = 0; u < TOTAL_PATH_UNITS; u++) {
      pathStoryDetails[String(u)] = await getPathStoryDetail(sampleDeps, u, 'en', 'ar');
    }
    track(writeJson('path-stories.json', { catalog: pathStoriesCatalog, detailsByUnit: pathStoryDetails }));
  } catch (err) {
    console.warn('[static-api] path-stories skipped:', err);
  }

  // Enriched stage word metadata for level 0 (first 26 stages)
  try {
    const sampleStages: Record<string, unknown> = {};
    for (let st = 0; st < 26; st++) {
      const base = getStageDataLocal(st);
      const enriched = enrichPathStageWords(base.words, 'en', () => []);
      sampleStages[String(st)] = { ...base, words: enriched };
    }
    track(writeJson('path-stages-starter.json', sampleStages));
  } catch (err) {
    console.warn('[static-api] path-stages-starter skipped:', err);
  }

  // 6. Places vocabulary
  try {
    const places = readJsonCompressedStrict<unknown>(path.join(DATA_DIR, 'places-vocab.json'));
    track(writeJson('places.json', places));
  } catch (err) {
    console.warn('[static-api] places skipped:', err);
  }

  // 7. School curriculum (deduplicated: store grades & resources once; reconstruct any lesson on the client)
  try {
    const countries = getArabCountriesList();
    const gradesByCountry: Record<string, unknown[]> = {};
    const resourcesSummaryByCountry: Record<string, unknown> = {};
    const gradesById: Record<string, unknown> = {};
    const resourcesByGradeId: Record<string, unknown> = {};

    for (const c of countries) {
      const grades = getGradesSummaryForCountry(c.id);
      gradesByCountry[c.id] = grades;
      resourcesSummaryByCountry[c.id] = getResourcesSummaryForCountry(c.id);
      for (const g of grades) {
        if (!gradesById[g.id]) {
          const fullGrade = getUnifiedSchoolGradeById(g.id);
          if (fullGrade) gradesById[g.id] = fullGrade;
        }
        if (!resourcesByGradeId[g.id]) {
          const res = getUnifiedSchoolGradeResources(g.id);
          if (res) resourcesByGradeId[g.id] = res;
        }
      }
    }
    track(
      writeGzJson('school.gzbin', {
        countries,
        gradesByCountry,
        resourcesSummaryByCountry,
        gradesById,
        resourcesByGradeId,
      }),
    );
  } catch (err) {
    console.warn('[static-api] school skipped:', err);
  }

  // 8. Specialties metadata + gzipped per-specialty buckets (all 250 specialties, ~18x smaller)
  try {
    const specDir = path.join(DATA_DIR, 'specialties');
    const baseSpecs = readJsonCompressedStrict<MedicalSpecialtyMeta[]>(path.join(specDir, 'index.json'));
    const baseSpecIds = new Set(baseSpecs.map((s) => s.id));
    const allSpecs = [
      ...baseSpecs,
      ...getExpandedSpecialtyMetas().filter((s) => !baseSpecIds.has(s.id)),
    ];
    track(writeJson('specialties.json', allSpecs));
    for (const meta of allSpecs) {
      const diskBucket = readJsonCompressed<SpecialtyBucket>(path.join(specDir, `${meta.id}.json`));
      const bucket = diskBucket ?? buildExpandedSpecialtyBucket(meta.id);
      if (bucket) {
        track(
          writeGzJson(`specialties/${meta.id}.gzbin`, {
            meta,
            words: bucket.words,
            sentences: bucket.sentences,
          }),
        );
      }
    }
  } catch (err) {
    console.warn('[static-api] specialties skipped:', err);
  }

  // 9. Daily phrases, Confusables, Idioms, Verbs Lab, Dictation Phrases
  try {
    const expanded = getExpandedDailyPhrases(rawSentences);
    track(
      writeJson('daily-phrases.json', {
        categories: DAILY_PHRASE_CATEGORIES,
        numbers: DAILY_QUICK_NUMBERS.map((n) => ({ num: n.num, text: n.en, ar: n.ar })),
        items: expanded.map((p) => ({
          id: p.id,
          cat: p.cat,
          text: p.en,
          ar: p.ar,
          pron: p.pronAr,
          ...(p.urgent ? { urgent: true } : {}),
        })),
      }),
    );
  } catch (err) {
    console.warn('[static-api] daily-phrases skipped:', err);
  }

  try {
    track(
      writeJson('confusables.json', {
        categories: [
          { id: 'all', labelAr: 'الكل' },
          { id: 'meaning', labelAr: 'فروقات المعنى' },
          { id: 'sound', labelAr: 'النطق والإملاء' },
          { id: 'traps', labelAr: 'فخاخ شائعة' },
          { id: 'grammar', labelAr: 'القواعد وحروف الجر' },
        ],
        en: ENGLISH_CONFUSABLES,
        ar: NATIVE_LANG_CONFUSABLES.ar ?? [],
      }),
    );
  } catch (err) {
    console.warn('[static-api] confusables skipped:', err);
  }

  try {
    track(
      writeJson('idioms.json', {
        categories: IDIOM_CATEGORIES,
        items: getEnglishIdiomsMaster(),
      }),
    );
  } catch (err) {
    console.warn('[static-api] idioms skipped:', err);
  }

  try {
    const verbsLab = await getVerbsLabPayload('en');
    track(writeJson('verbs-lab.json', verbsLab));
  } catch (err) {
    console.warn('[static-api] verbs-lab skipped:', err);
  }

  try {
    const seen = new Set<string>();
    const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
    const pool: Array<{ id: string; cat: string; text: string; ar: string; pron: string }> = [];
    for (const p of DAILY_PHRASES_SEED) {
      const k = norm(p.en);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      pool.push({ id: `dp-${p.id}`, cat: p.cat, text: p.en, ar: p.ar, pron: p.pronAr });
    }
    for (const s of compactSentences) {
      if (pool.length >= 1000) break;
      const t = s.text.trim();
      const k = norm(t);
      if (!k || seen.has(k) || t.length < 10 || t.length > 68) continue;
      seen.add(k);
      pool.push({
        id: `sn-${s.id}`,
        cat: t.split(/\s+/).length <= 5 ? 'everyday_short' : 'everyday_general',
        text: t,
        ar: s.meaning,
        pron: s.pron,
      });
    }
    track(
      writeJson('dictation-phrases.json', {
        lang: 'en',
        categories: [
          ...DAILY_PHRASE_CATEGORIES,
          { id: 'everyday_short', labelAr: 'جمل يومية قصيرة' },
          { id: 'everyday_general', labelAr: 'محادثات منوعة' },
        ],
        items: pool,
        totalAll: pool.length,
        batch: 0,
        totalBatches: Math.max(1, Math.ceil(pool.length / 250)),
      }),
    );
  } catch (err) {
    console.warn('[static-api] dictation-phrases skipped:', err);
  }

  // 10. Roleplay & Sentence Builder & Placement Test
  try {
    const categoryCounts: Record<string, number> = { all: ROLEPLAY_SCENARIOS.length };
    for (const sc of ROLEPLAY_SCENARIOS) {
      categoryCounts[sc.category] = (categoryCounts[sc.category] ?? 0) + 1;
    }
    const interviewThemeCounts: Record<string, number> = { all: INTERVIEW_QA_BANK.length };
    for (const qa of INTERVIEW_QA_BANK) {
      interviewThemeCounts[qa.theme] = (interviewThemeCounts[qa.theme] ?? 0) + 1;
    }
    track(
      writeJson('roleplay.json', {
        categories: ROLEPLAY_CATEGORIES,
        categoryCounts,
        scenarios: ROLEPLAY_SCENARIOS.map((sc) => ({
          ...sc,
          isInterview: Boolean(sc.isInterview),
          stepsCount: sc.steps.length,
        })),
        interviewThemes: INTERVIEW_THEMES,
        interviewThemeCounts,
        interviewBank: INTERVIEW_QA_BANK,
      }),
    );
  } catch (err) {
    console.warn('[static-api] roleplay skipped:', err);
  }

  try {
    const poolByLevel = getSentenceBuilderPool(rawSentences);
    const totalDrills = Object.values(poolByLevel).reduce((acc, arr) => acc + arr.length, 0);
    track(
      writeJson('sentence-builder.json', {
        meta: {
          lang: 'en',
          langNameAr: 'الإنجليزية',
          totalDrills,
          levels: CEFR_LEVELS,
          categories: BUILDER_CATEGORIES,
          blueprint: getBaseGrammarBlueprint('en', 'الإنجليزية'),
        },
        drillsByLevel: poolByLevel,
      }),
    );
  } catch (err) {
    console.warn('[static-api] sentence-builder skipped:', err);
  }

  try {
    const placement = await generatePlacementTest('en', 'ar', { mode: 'full', seed: '1001' });
    track(writeJson('placement-test.json', placement));
  } catch (err) {
    console.warn('[static-api] placement-test skipped:', err);
  }

  // 11. Speaking videos & Podcasts
  try {
    const spCatalog = await getSpeakingVideosCatalog('en');
    const spDetails: Record<string, unknown> = {};
    for (const v of spCatalog.videos) {
      const det = await getSpeakingVideoById(v.id, 'en');
      if (det) spDetails[v.id] = det;
    }
    track(writeJson('speaking-videos.json', { catalog: spCatalog, detailsById: spDetails }));
  } catch (err) {
    console.warn('[static-api] speaking-videos skipped:', err);
  }

  try {
    const podList = await getPodcastsListResponse({ lang: 'en', uiLang: 'ar', page: 0, pageSize: 200 });
    const podDetails: Record<string, unknown> = {};
    for (const item of podList.items) {
      const ep = await getPodcastEpisodeById(item.id, 'en', 'ar');
      if (ep) podDetails[item.id] = ep;
    }
    track(writeJson('podcasts.json', { catalog: podList, detailsById: podDetails }));
  } catch (err) {
    console.warn('[static-api] podcasts skipped:', err);
  }

  // 12. Events, Cosmetics, Real Cartoons Languages
  try {
    track(writeJson('events.json', listEventsForCaller(null, false)));
    track(writeJson('cosmetics.json', { items: listPublicCosmetics() }));
  } catch (err) {
    console.warn('[static-api] events/cosmetics skipped:', err);
  }

  try {
    track(writeJson('real-cartoons-languages.json', { languages: getAvailableRealCartoonLanguages() }));
  } catch (err) {
    console.warn('[static-api] real-cartoons-languages skipped:', err);
  }

  // 13. Real Cartoons (2,000 real Archive.org episodes) & Daily Listening
  try {
    const rc = readJsonCompressedStrict<{
      totalEpisodes?: number;
      totalClips?: number;
      levelCounts?: number[];
      series?: unknown[];
      episodes?: Array<{ id?: string; [k: string]: unknown }>;
    }>(path.join(DATA_DIR, 'real-cartoons.json'));
    const episodes = Array.isArray(rc.episodes) ? rc.episodes : [];
    track(
      writeGzJson('real-cartoons.gzbin', {
        totalEpisodes: rc.totalEpisodes ?? episodes.length,
        totalClips: rc.totalClips ?? episodes.length,
        levelCounts: rc.levelCounts ?? [],
        series: rc.series ?? [],
        episodes,
      }),
    );

    // Export all foreign cartoon datasets (ar, ja, zh, ko, fr, es, de, tr, etc.)
    const foreignLangs = getAvailableRealCartoonLanguages().filter(
      (entry) => entry.lang !== 'en' && entry.lang !== 'en-gb',
    );
    for (const entry of foreignLangs) {
      const ds = getRawForeignCartoonsDataset(entry.lang);
      if (!ds || !Array.isArray(ds.episodes) || ds.episodes.length === 0) continue;
      track(
        writeGzJson(`foreign-cartoons/${entry.lang}.gzbin`, {
          totalEpisodes: ds.totalEpisodes ?? ds.episodes.length,
          totalClips: ds.totalClips ?? ds.episodes.length,
          levelCounts: ds.levelCounts ?? [0, 0, 0, 0],
          series: ds.series ?? [],
          episodes: ds.episodes,
        }),
      );
    }
  } catch (err) {
    console.warn('[static-api] real-cartoons skipped:', err);
  }

  // 13b. Developer-Only Animation Clips (1,465 episodes, 3,577 scenes, 127,919 spoken English lines)
  try {
    const anim = readJsonCompressedStrict<{
      generatedAt?: string;
      totalEpisodes?: number;
      totalClips?: number;
      totalLines?: number;
      levelCounts?: [number, number, number, number];
      series?: unknown[];
      episodes?: Array<{ id?: string; parts?: unknown; [k: string]: unknown }>;
    }>(path.join(DATA_DIR, 'animation-clips.json'));
    const episodes = Array.isArray(anim.episodes) ? anim.episodes : [];
    const items = episodes.map(({ parts: _parts, ...summary }) => summary);
    track(
      writeJson('animation-index.json', {
        generatedAt: anim.generatedAt ?? '',
        totalEpisodes: anim.totalEpisodes ?? episodes.length,
        totalClips: anim.totalClips ?? 0,
        totalLines: anim.totalLines ?? 0,
        levelCounts: anim.levelCounts ?? [0, 0, 0, 0],
        series: anim.series ?? [],
        items,
      }),
    );
    track(
      writeGzJson('animation-clips.gzbin', {
        generatedAt: anim.generatedAt ?? '',
        totalEpisodes: anim.totalEpisodes ?? episodes.length,
        totalClips: anim.totalClips ?? 0,
        totalLines: anim.totalLines ?? 0,
        levelCounts: anim.levelCounts ?? [0, 0, 0, 0],
        series: anim.series ?? [],
        episodes,
      }),
    );
  } catch (err) {
    const hasIndex = fs.existsSync(path.join(OUT_DIR, 'animation-index.json'));
    const hasGz = fs.existsSync(path.join(OUT_DIR, 'animation-clips.gzbin'));
    if (hasIndex && hasGz) {
      console.log('[static-api] animation-clips preserved from public/static-api');
    } else {
      console.warn('[static-api] animation-clips skipped:', err);
    }
  }

  try {
    const full = await getListeningEpisodesForLang('en');
    const levelCounts: [number, number, number, number] = [0, 0, 0, 0];
    const items = full.map(({ parts: _p, prevId: _pr, nextId: _nx, ...sum }) => {
      if (sum.level >= 0 && sum.level <= 3) levelCounts[sum.level]++;
      return sum;
    });
    const detailsById: Record<string, unknown> = {};
    full.forEach((ep, idx) => {
      detailsById[ep.id] = {
        ...ep,
        prevId: idx > 0 ? full[idx - 1].id : null,
        nextId: idx + 1 < full.length ? full[idx + 1].id : null,
      };
    });
    const catalog = {
      items,
      total: items.length,
      totalEpisodes: full.length,
      totalClips: full.length,
      page: 0,
      pageSize: items.length || 10,
      series: [getListeningSeriesMeta('en')],
      levelCounts,
    };
    track(writeGzJson('listening.gzbin', { catalog, detailsById }));
  } catch (err) {
    console.warn('[static-api] listening skipped:', err);
  }

  // 14. Multi-language snapshots from data/lang-cache.pack.* (Arabic phonetics by default for non-CJK, Latin ONLY for zh/yue/ja/ko)
  try {
    const ARABIC_RE = /[\u0600-\u06FF]/;
    const NON_LATIN_RE =
      /[\u0600-\u06FF\u3040-\u30ff\u4e00-\u9faf\uac00-\ud7a3\u0400-\u04FF\u0370-\u03FF\u0900-\u0D7F\u0E00-\u0E7F\u1000-\u109F\u10A0-\u10FF\u1200-\u137F\u1780-\u17FF]/;
    const stripTrailingLatinTail = (raw: string): string => {
      let s = raw.trim();
      if (s.includes(' — ')) {
        const head = s.split(' — ')[0]?.trim();
        if (head && ARABIC_RE.test(head)) s = head;
      }
      const parenEnd = /\s*\(([^()]+)\)\s*$/.exec(s);
      if (parenEnd?.[1] && !ARABIC_RE.test(parenEnd[1]) && /[a-zA-Z]/.test(parenEnd[1])) {
        const without = s.slice(0, parenEnd.index).trim();
        if (without && ARABIC_RE.test(without)) s = without;
      }
      return s;
    };
    const ensureStaticDefaultPron = (lang: string, targetText: string, rawPron: string): string => {
      const cleanRaw = (rawPron || '').trim();
      const cleanTarget = (targetText || '').trim();
      if (isLatinPhoneticLang(lang)) {
        if (cleanRaw && !ARABIC_RE.test(cleanRaw) && !NON_LATIN_RE.test(cleanRaw)) {
          return cleanRaw;
        }
        const tail = extractPureLatinTail(cleanRaw);
        if (tail && !ARABIC_RE.test(tail) && !NON_LATIN_RE.test(tail)) return tail;
        const base = lang.split('-')[0];
        if ((base === 'zh' || base === 'yue') && /[\u4e00-\u9fff]/.test(cleanTarget)) {
          const py = pinyin(cleanTarget, { toneType: 'symbol', type: 'string' }).replace(/\s+/g, ' ').trim();
          if (py && !NON_LATIN_RE.test(py) && !ARABIC_RE.test(py)) return py;
        }
        if (base === 'ja' && cleanTarget && !/[\u4e00-\u9fff\u3400-\u4dbf]/.test(cleanTarget)) {
          const rm = kanaToRomajiClient(cleanTarget);
          if (rm && /[A-Za-z]/.test(rm) && !NON_LATIN_RE.test(rm)) return rm;
        }
        if (base === 'ko' && cleanTarget) {
          const kr = hangulToRomajiClient(cleanTarget);
          if (kr && /[A-Za-z]/.test(kr) && !NON_LATIN_RE.test(kr)) return kr;
        }
        const ext = toLatinPhoneticExtra(lang, cleanTarget);
        if (ext && !ARABIC_RE.test(ext) && !NON_LATIN_RE.test(ext)) return ext;
        const euro = europeanTargetToLatinPhonetic(lang, cleanTarget);
        if (euro && !ARABIC_RE.test(euro) && !NON_LATIN_RE.test(euro)) return euro;
        if (cleanRaw && !ARABIC_RE.test(cleanRaw) && !NON_LATIN_RE.test(cleanRaw)) return cleanRaw;
        return '';
      }
      if (lang === 'fa' || lang === 'ur' || lang === 'ps' || lang === 'ar') {
        return cleanRaw || cleanTarget;
      }
      if (cleanRaw && ARABIC_RE.test(cleanRaw)) {
        return stripTrailingLatinTail(cleanRaw);
      }
      if (lang === 'ru') {
        return russianToArabic(cleanTarget) || cleanTarget;
      }
      if (EXTRA_FOREIGN_LANG_SET.has(lang)) {
        const pureAr = toArabicStoryPronLineExtra(lang as ExtraForeignLang, cleanTarget);
        if (pureAr && ARABIC_RE.test(pureAr)) return pureAr;
        const extAr = formatExtraPhonetic(lang as ExtraForeignLang, cleanTarget, '');
        if (extAr && ARABIC_RE.test(extAr)) return stripTrailingLatinTail(extAr);
      }
      const euroAr = europeanTargetToArabicPhonetic(lang, cleanTarget);
      if (euroAr && ARABIC_RE.test(euroAr)) return euroAr;
      return cleanRaw || cleanTarget;
    };

    const packs = fs.readdirSync(DATA_DIR).filter((n) => /\.pack(\.\d+)?$/i.test(n)).sort();
    const langFiles = new Map<string, Set<string>>();
    const pathStoryFiles = new Map<string, Set<string>>();
    const oxfordStoryFiles = new Map<string, Set<string>>();
    const SKIP_LANG_DIRS = new Set(['cartoon-glosses', 'cartoon-glosses-v2', 'en']);

    for (const packName of packs) {
      const full = path.join(DATA_DIR, packName);
      const fd = fs.openSync(full, 'r');
      try {
        const head = Buffer.alloc(8);
        if (fs.readSync(fd, head, 0, 8, 0) !== 8) continue;
        if (head.subarray(0, 4).toString('ascii') !== 'NFPK') continue;
        const hlen = head.readUInt32LE(4);
        const hb = Buffer.alloc(hlen);
        fs.readSync(fd, hb, 0, hlen, 8);
        const parsed = JSON.parse(hb.toString('utf8')) as { entries?: Record<string, [number, number]> };
        for (const rawKey of Object.keys(parsed.entries || {})) {
          const k = rawKey.replace(/\\/g, '/').replace(/^\/+/, '');
          const parts = k.split('/');
          if (parts.length < 3) continue;
          const bucket = parts[0];
          const langDir = parts[1];
          if (!langDir || langDir.includes('.') || SKIP_LANG_DIRS.has(langDir)) continue;

          if (bucket === 'lang-cache') {
            const set = langFiles.get(langDir) ?? new Set<string>();
            set.add(k);
            langFiles.set(langDir, set);
          } else if (bucket === 'path-stories' && /^unit-\d+\.json(\.br)?$/i.test(parts[2])) {
            const set = pathStoryFiles.get(langDir) ?? new Set<string>();
            set.add(k);
            pathStoryFiles.set(langDir, set);
          } else if (bucket === 'oxford-stories' && /^ox-[a-z0-9]+-g\d+\.json(\.br)?$/i.test(parts[2])) {
            const set = oxfordStoryFiles.get(langDir) ?? new Set<string>();
            set.add(k);
            oxfordStoryFiles.set(langDir, set);
          }
        }
      } finally {
        fs.closeSync(fd);
      }
    }

    const manifest: Record<
      string,
      {
        words: boolean;
        translations: boolean;
        storyTitles: boolean;
        stories: string[];
        illustratedStories: string[];
        pathStories: string[];
        oxfordStories: string[];
      }
    > = {};
    const looseLangCacheDir = path.join(DATA_DIR, 'lang-cache');
    const loosePathStoriesDir = path.join(DATA_DIR, 'path-stories');
    const looseOxfordStoriesDir = path.join(DATA_DIR, 'oxford-stories');
    const allLangs = new Set<string>([
      ...langFiles.keys(),
      ...pathStoryFiles.keys(),
      ...oxfordStoryFiles.keys(),
    ]);
    const addSubdirLangs = (baseDir: string) => {
      if (!fs.existsSync(baseDir)) return;
      for (const name of fs.readdirSync(baseDir)) {
        if (!name || name.includes('.') || SKIP_LANG_DIRS.has(name)) {
          continue;
        }
        try {
          if (fs.statSync(path.join(baseDir, name)).isDirectory()) {
            allLangs.add(name);
          }
        } catch {
          // ignore
        }
      }
    };
    addSubdirLangs(looseLangCacheDir);
    addSubdirLangs(loosePathStoriesDir);
    addSubdirLangs(looseOxfordStoriesDir);

    const readJsonOrBrFile = (basePathNoExt: string): Buffer | null => {
      try {
        if (fs.existsSync(`${basePathNoExt}.br`)) {
          return zlib.brotliDecompressSync(fs.readFileSync(`${basePathNoExt}.br`));
        }
        if (fs.existsSync(basePathNoExt)) {
          return fs.readFileSync(basePathNoExt);
        }
      } catch {
        // ignore corrupt file
      }
      return null;
    };

    const readLangEntryBuffer = (relKey: string): Buffer | null => {
      const looseBase = path.join(DATA_DIR, relKey.replace(/\.br$/i, ''));
      const looseBuf = readJsonOrBrFile(looseBase);
      if (looseBuf) return looseBuf;
      const packed = readPackedBuffer(relKey) ?? (relKey.endsWith('.br') ? readPackedBuffer(relKey.slice(0, -3)) : null);
      if (packed) {
        try {
          return relKey.endsWith('.br') ? zlib.brotliDecompressSync(packed) : packed;
        } catch {
          return null;
        }
      }
      return null;
    };

    const sortedLangs = [...allLangs].sort();
    for (const lang of sortedLangs) {
      const keys = [...(langFiles.get(lang) ?? [])];
      const entry = {
        words: false,
        translations: false,
        storyTitles: false,
        stories: [] as string[],
        illustratedStories: [] as string[],
        pathStories: [] as string[],
        oxfordStories: [] as string[],
      };

      const wordsKey = `lang-cache/${lang}/words.json.br`;
      const wordsBuf = readLangEntryBuffer(wordsKey);
      if (wordsBuf) {
        const parsedWords = JSON.parse(wordsBuf.toString('utf8')) as WordTuple[];
        if (Array.isArray(parsedWords) && parsedWords.length > 0) {
          const normalizedWords: WordTuple[] = parsedWords.map((w) => [
            w[0],
            ensureStaticDefaultPron(lang, String(w[0] ?? ''), String(w[1] ?? '')),
            w[2],
            w[3],
          ]);
          track(writeGzJson(`langs/${lang}/words.gzbin`, normalizedWords));
          entry.words = true;
        }
      }

      const transKey = `lang-cache/${lang}/translations.json.br`;
      const transBuf = readLangEntryBuffer(transKey);
      if (transBuf) {
        const parsedTrans = JSON.parse(transBuf.toString('utf8')) as Record<
          string,
          { text?: string; pron?: string }
        >;
        const compact: Record<string, [string, string]> = {};
        for (const [k, v] of Object.entries(parsedTrans || {})) {
          if (v && typeof v.text === 'string' && v.text.trim()) {
            compact[k] = [v.text, ensureStaticDefaultPron(lang, v.text, typeof v.pron === 'string' ? v.pron : '')];
          }
        }
        if (Object.keys(compact).length > 0) {
          track(writeGzJson(`langs/${lang}/translations.gzbin`, compact));
          entry.translations = true;
        }
      }

      const titlesKey = `lang-cache/${lang}/story-titles.json.br`;
      const titlesBuf = readLangEntryBuffer(titlesKey);
      if (titlesBuf) {
        const parsedTitles = JSON.parse(titlesBuf.toString('utf8')) as Record<string, unknown>;
        if (parsedTitles && Object.keys(parsedTitles).length > 0) {
          track(writeJson(`langs/${lang}/story-titles.json`, parsedTitles));
          entry.storyTitles = true;
        }
      }

      const storyKeySet = new Set<string>(
        keys.filter((k) => k.startsWith(`lang-cache/${lang}/stories/`) && k.endsWith('.json.br')),
      );
      const looseStoriesDir = path.join(looseLangCacheDir, lang, 'stories');
      if (fs.existsSync(looseStoriesDir)) {
        for (const fname of fs.readdirSync(looseStoriesDir)) {
          if (fname.endsWith('.json.br')) {
            storyKeySet.add(`lang-cache/${lang}/stories/${fname}`);
          } else if (fname.endsWith('.json')) {
            storyKeySet.add(`lang-cache/${lang}/stories/${fname}.br`);
          }
        }
      }

      if (storyKeySet.size > 0) {
        const storiesMap: Record<string, StoryFull> = {};
        const illStoriesMap: Record<string, Record<string, unknown>> = {};
        for (const sk of [...storyKeySet].sort()) {
          const rawBuf = readLangEntryBuffer(sk);
          if (!rawBuf) continue;
          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(rawBuf.toString('utf8')) as Record<string, unknown>;
          } catch {
            continue;
          }
          const sf = parsed as unknown as StoryFull;
          if (sf && sf.id && sf.version && Array.isArray(sf.version.lines)) {
            storiesMap[sf.id] = {
              ...sf,
              version: {
                ...sf.version,
                pron: sf.version.lines.map((line, idx) =>
                  ensureStaticDefaultPron(lang, line, sf.version.pron?.[idx] ?? ''),
                ),
              },
            };
            entry.stories.push(sf.id);
          } else if (
            typeof parsed?.id === 'string' &&
            Array.isArray(parsed.scenes) &&
            parsed.scenes.length > 0
          ) {
            illStoriesMap[parsed.id] = parsed;
            entry.illustratedStories.push(parsed.id);
          }
        }
        if (entry.stories.length > 0) {
          track(writeGzJson(`langs/${lang}/stories.gzbin`, storiesMap));
        }
        if (entry.illustratedStories.length > 0) {
          track(writeGzJson(`langs/${lang}/illustrated-stories.gzbin`, illStoriesMap));
        }
      }

      const psKeySet = new Set<string>(pathStoryFiles.get(lang) ?? []);
      const psLangDir = path.join(loosePathStoriesDir, lang);
      if (fs.existsSync(psLangDir)) {
        for (const fname of fs.readdirSync(psLangDir).sort()) {
          if (!/^unit-\d+\.json(\.br)?$/i.test(fname)) continue;
          psKeySet.add(
            fname.endsWith('.br')
              ? `path-stories/${lang}/${fname}`
              : `path-stories/${lang}/${fname}.br`,
          );
        }
      }
      if (psKeySet.size > 0) {
        const psMap: Record<string, Record<string, unknown>> = {};
        for (const psKey of [...psKeySet].sort()) {
          const rawBuf = readLangEntryBuffer(psKey);
          if (!rawBuf) continue;
          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(rawBuf.toString('utf8')) as Record<string, unknown>;
          } catch {
            continue;
          }
          const unitId = parsed?.unitId;
          const lines = parsed?.lines;
          if ((typeof unitId === 'number' || typeof unitId === 'string') && Array.isArray(lines) && lines.length > 0) {
            const key = String(unitId);
            const rawProns = Array.isArray(parsed.baseProns) ? (parsed.baseProns as string[]) : [];
            psMap[key] = {
              ...parsed,
              baseProns: lines.map((line, idx) =>
                ensureStaticDefaultPron(lang, String(line ?? ''), String(rawProns[idx] ?? '')),
              ),
            };
            entry.pathStories.push(key);
          }
        }
        if (entry.pathStories.length > 0) {
          track(writeGzJson(`langs/${lang}/path-stories.gzbin`, psMap));
        }
      }

      const oxKeySet = new Set<string>(oxfordStoryFiles.get(lang) ?? []);
      const oxLangDir = path.join(looseOxfordStoriesDir, lang);
      if (fs.existsSync(oxLangDir)) {
        for (const fname of fs.readdirSync(oxLangDir).sort()) {
          if (!/^ox-[a-z0-9]+-g\d+\.json(\.br)?$/i.test(fname)) continue;
          oxKeySet.add(
            fname.endsWith('.br')
              ? `oxford-stories/${lang}/${fname}`
              : `oxford-stories/${lang}/${fname}.br`,
          );
        }
      }
      if (oxKeySet.size > 0) {
        const oxMap: Record<string, Record<string, unknown>> = {};
        for (const oxKey of [...oxKeySet].sort()) {
          const rawBuf = readLangEntryBuffer(oxKey);
          if (!rawBuf) continue;
          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(rawBuf.toString('utf8')) as Record<string, unknown>;
          } catch {
            continue;
          }
          const levelId = parsed?.levelId;
          const groupIdx = parsed?.groupIdx;
          const lines = parsed?.lines;
          if (
            typeof levelId === 'string' &&
            (typeof groupIdx === 'number' || typeof groupIdx === 'string') &&
            Array.isArray(lines) &&
            lines.length > 0
          ) {
            const key = `${levelId}:${groupIdx}`;
            const rawProns = Array.isArray(parsed.baseProns) ? (parsed.baseProns as string[]) : [];
            oxMap[key] = {
              ...parsed,
              baseProns: lines.map((line, idx) =>
                ensureStaticDefaultPron(lang, String(line ?? ''), String(rawProns[idx] ?? '')),
              ),
            };
            entry.oxfordStories.push(key);
          }
        }
        if (entry.oxfordStories.length > 0) {
          track(writeGzJson(`langs/${lang}/oxford-stories.gzbin`, oxMap));
        }
      }

      if (
        entry.words ||
        entry.translations ||
        entry.storyTitles ||
        entry.stories.length > 0 ||
        entry.illustratedStories.length > 0 ||
        entry.pathStories.length > 0 ||
        entry.oxfordStories.length > 0
      ) {
        manifest[lang] = entry;
      }
    }
    track(writeJson('langs/manifest.json', manifest));
    console.log(`[static-api] Exported ${Object.keys(manifest).length} non-English language packs`);
  } catch (err) {
    console.warn('[static-api] multi-language snapshots skipped:', err);
  }

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(
    `[static-api] Generated ${fileCount} files (${(totalBytes / 1024 / 1024).toFixed(1)} MB) in dist/static-api/ in ${elapsed}s`,
  );
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('[static-api] FATAL:', err);
    process.exit(1);
  });
