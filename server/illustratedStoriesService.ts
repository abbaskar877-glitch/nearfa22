import { ILLUSTRATED_STORIES_A1 } from "./illustratedStoriesA1.ts";
import { ILLUSTRATED_STORIES_A1_PART_2 } from "./illustratedStoriesA1Part2.ts";
import { ILLUSTRATED_STORIES_A2 } from "./illustratedStoriesA2.ts";
import { ILLUSTRATED_STORIES_A2_PART_2 } from "./illustratedStoriesA2Part2.ts";
import { ILLUSTRATED_STORIES_LEVEL_0 } from "./illustratedStoriesLevel0.ts";
import { ILLUSTRATED_STORIES_LEVEL_0_PART_2 } from "./illustratedStoriesLevel0Part2.ts";
import type {
  AiIllustrationId,
  IllustratedLevelCode,
  IllustratedMood,
  IllustratedSceneRaw,
  IllustratedStoryFull,
  IllustratedStoryRaw,
  IllustratedStorySummary,
  IllustratedSubject,
} from "./illustratedStoriesTypes.ts";
import {
  convertStoryFullToBritish,
  convertStorySummaryToBritish,
  isBritishLang,
  toBritishEnglishText,
} from "./britishEnglish.ts";
import {
  isTargetForeignLang,
  isUntranslatedEnglishText,
  localizeStoriesSummary,
  localizeStoryFull,
  translateUniqueStrings,
  type SupportedForeignLang,
} from "./targetLangService.ts";
import {
  localizeMeaningListAsync,
  localizeStoriesSummaryForUiLang,
  localizeStoryFullForUiLang,
} from "./uiContentLocalizer.ts";
import { resolvePhoneticForUiLang } from "./phoneticByUiEngine.ts";

const LEVEL_0_ALL = [...ILLUSTRATED_STORIES_LEVEL_0, ...ILLUSTRATED_STORIES_LEVEL_0_PART_2];
const LEVEL_A1_ALL = [...ILLUSTRATED_STORIES_A1, ...ILLUSTRATED_STORIES_A1_PART_2];
const LEVEL_A2_ALL = [...ILLUSTRATED_STORIES_A2, ...ILLUSTRATED_STORIES_A2_PART_2];

const ALL_ILLUSTRATED_STORIES: IllustratedStoryRaw[] = [
  ...LEVEL_0_ALL,
  ...LEVEL_A1_ALL,
  ...LEVEL_A2_ALL,
];

const STORIES_BY_ID = new Map<string, IllustratedStoryRaw>(
  ALL_ILLUSTRATED_STORIES.map((s) => [s.id, s]),
);

const BASE_COUNTS = {
  all: ALL_ILLUSTRATED_STORIES.length,
  "0": LEVEL_0_ALL.length,
  A1: LEVEL_A1_ALL.length,
  A2: LEVEL_A2_ALL.length,
};

const SUBJECT_TO_ART: Record<IllustratedSubject, AiIllustrationId[]> = {
  cat: ["zero_morning_cat", "cozy_tea_book", "morning_sun_cottage"],
  rabbit: ["zero_garden_rabbit", "sunny_green_tree", "blooming_flower_pot"],
  bird: ["park_bench_bird", "zero_garden_rabbit", "quiet_music_piano"],
  dog: ["sunny_dog_meadow", "a1_rainy_umbrella", "park_bench_bird"],
  fox: ["a2_lantern_fox", "starry_lantern_street", "evening_sunset_hill"],
  fish: ["calm_fish_pond", "calm_sailboat_sea", "soft_rain_puddle"],
  cup: ["cozy_tea_book", "birthday_cake_table", "zero_morning_cat"],
  bread: ["warm_kitchen_bread", "a1_bakery_bicycle", "morning_sun_cottage"],
  apple: ["autumn_apple_basket", "sunny_green_tree", "warm_kitchen_bread"],
  cake: ["birthday_cake_table", "cozy_tea_book", "warm_kitchen_bread"],
  flower: ["blooming_flower_pot", "zero_garden_rabbit", "sunny_dog_meadow"],
  tree: ["sunny_green_tree", "park_bench_bird", "morning_sun_cottage"],
  sun: ["morning_sun_cottage", "sunny_dog_meadow", "evening_sunset_hill"],
  moon: ["night_moon_window", "starry_lantern_street", "a2_lantern_fox"],
  rain: ["soft_rain_puddle", "a1_rainy_umbrella", "handwritten_letter_desk"],
  umbrella: ["a1_rainy_umbrella", "soft_rain_puddle", "hallway_bag_shoes"],
  house: ["morning_sun_cottage", "a1_bakery_bicycle", "starry_lantern_street"],
  window: ["open_book_window", "zero_morning_cat", "night_moon_window"],
  book: ["open_book_window", "cozy_tea_book", "handwritten_letter_desk"],
  bicycle: ["a1_bakery_bicycle", "sunny_green_tree", "morning_sun_cottage"],
  train: ["a2_seaside_train", "evening_sunset_hill", "yellow_bus_road"],
  boat: ["calm_sailboat_sea", "a2_seaside_train", "calm_fish_pond"],
  bus: ["yellow_bus_road", "a2_seaside_train", "sunny_green_tree"],
  lantern: ["starry_lantern_street", "a2_lantern_fox", "night_moon_window"],
  bench: ["park_bench_bird", "soft_rain_puddle", "hallway_bag_shoes"],
  bag: ["hallway_bag_shoes", "a1_bakery_bicycle", "autumn_apple_basket"],
  clock: ["hallway_bag_shoes", "open_book_window", "night_moon_window"],
  music: ["quiet_music_piano", "park_bench_bird", "evening_sunset_hill"],
  letter: ["handwritten_letter_desk", "open_book_window", "cozy_tea_book"],
  star: ["night_moon_window", "starry_lantern_street", "a2_lantern_fox"],
  pot: ["blooming_flower_pot", "warm_kitchen_bread", "zero_morning_cat"],
  shoe: ["hallway_bag_shoes", "a1_rainy_umbrella", "soft_rain_puddle"],
};

const MOOD_TO_ART: Record<IllustratedMood, AiIllustrationId[]> = {
  morning: ["morning_sun_cottage", "zero_morning_cat", "sunny_green_tree"],
  meadow: ["sunny_green_tree", "zero_garden_rabbit", "sunny_dog_meadow"],
  sunset: ["evening_sunset_hill", "a2_seaside_train", "quiet_music_piano"],
  rain: ["soft_rain_puddle", "a1_rainy_umbrella", "handwritten_letter_desk"],
  night: ["night_moon_window", "starry_lantern_street", "a2_lantern_fox"],
  cozy: ["cozy_tea_book", "open_book_window", "warm_kitchen_bread"],
  sea: ["calm_sailboat_sea", "calm_fish_pond", "a2_seaside_train"],
  autumn: ["autumn_apple_basket", "evening_sunset_hill", "sunny_green_tree"],
};

function resolveArtPool(
  subject: IllustratedSubject,
  mood: IllustratedMood,
  accent?: IllustratedSubject,
): AiIllustrationId[] {
  const pool: AiIllustrationId[] = [];
  for (const id of SUBJECT_TO_ART[subject] ?? []) {
    if (!pool.includes(id)) pool.push(id);
  }
  if (accent) {
    for (const id of SUBJECT_TO_ART[accent] ?? []) {
      if (!pool.includes(id)) pool.push(id);
    }
  }
  for (const id of MOOD_TO_ART[mood] ?? []) {
    if (!pool.includes(id)) pool.push(id);
  }
  return pool.length > 0 ? pool : ["morning_sun_cottage"];
}

function resolveCoverArtId(raw: IllustratedStoryRaw): AiIllustrationId {
  if (raw.aiArtId) return raw.aiArtId;
  const pool = resolveArtPool(raw.coverSubject, raw.coverMood);
  return pool[raw.number % pool.length] ?? pool[0];
}

function resolveScenesArtIds(raw: IllustratedStoryRaw, coverArtId: AiIllustrationId): AiIllustrationId[] {
  const result: AiIllustrationId[] = [];
  const usedInStory = new Set<AiIllustrationId>();

  raw.scenes.forEach((sc: IllustratedSceneRaw, idx: number) => {
    const prev = idx > 0 ? result[idx - 1] : undefined;
    if (sc.aiArtId && sc.aiArtId !== prev) {
      result.push(sc.aiArtId);
      usedInStory.add(sc.aiArtId);
      return;
    }
    if (idx === 0 && raw.aiArtId) {
      result.push(raw.aiArtId);
      usedInStory.add(raw.aiArtId);
      return;
    }

    const pool = resolveArtPool(sc.subject, sc.mood, sc.accent);
    // First prefer artwork in this scene's pool not yet used in this story
    const fresh = pool.find((id) => id !== prev && !usedInStory.has(id));
    if (fresh) {
      result.push(fresh);
      usedInStory.add(fresh);
      return;
    }
    // Otherwise avoid consecutive duplicate while still matching scene mood/subject
    const nonPrev = pool.find((id) => id !== prev);
    const chosen = nonPrev ?? (idx === 0 ? coverArtId : pool[0]);
    result.push(chosen);
    usedInStory.add(chosen);
  });

  return result;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function levelToNumber(level: IllustratedLevelCode): number {
  if (level === "0") return 0;
  if (level === "A1") return 1;
  return 2;
}

function toSummary(raw: IllustratedStoryRaw): IllustratedStorySummary {
  const totalWords = raw.scenes.reduce((sum, s) => sum + countWords(s.en), 0);
  return {
    id: raw.id,
    number: raw.number,
    level: raw.level,
    title: raw.titleEn,
    arabicTitle: raw.titleAr,
    themeAr: raw.themeAr,
    wordCount: totalWords,
    scenesCount: raw.scenes.length,
    coverMood: raw.coverMood,
    coverSubject: raw.coverSubject,
    aiArtId: resolveCoverArtId(raw),
  };
}

interface IndexedIllustratedEntry {
  raw: IllustratedStoryRaw;
  summary: IllustratedStorySummary;
  searchBlob: string;
}

const INDEXED_ENTRIES: IndexedIllustratedEntry[] = ALL_ILLUSTRATED_STORIES.map((raw) => ({
  raw,
  summary: toSummary(raw),
  searchBlob: [
    raw.titleEn,
    raw.titleAr,
    raw.themeAr,
    ...raw.vocab.map((v) => `${v.word} ${v.ar}`),
  ]
    .join(" ")
    .toLowerCase(),
}));

const BASE_LIST_CACHE = new Map<string, IllustratedStorySummary[]>();
const STORY_DETAIL_CACHE = new Map<string, IllustratedStoryFull>();
const MAX_DETAIL_CACHE = 400;

export interface EnglishPronHelper {
  pronounceWord(word: string): string;
  pronounceText(text: string): string;
}

export async function listIllustratedStories(opts: {
  level?: string;
  search?: string;
  lang?: string;
  uiLang?: string;
}): Promise<{
  stories: IllustratedStorySummary[];
  counts: { all: number; "0": number; A1: number; A2: number };
}> {
  const levelFilter = (opts.level ?? "all").trim().toUpperCase();
  const normLevel =
    levelFilter === "0" || levelFilter === "A1" || levelFilter === "A2" ? levelFilter : "ALL";
  const search = (opts.search ?? "").trim().toLowerCase();
  const lang = opts.lang ?? "en";
  const uiLang = opts.uiLang ?? "ar";

  const cacheKey = `${normLevel}:${lang}:${uiLang}`;
  let baseSummaries = BASE_LIST_CACHE.get(cacheKey);

  if (!baseSummaries) {
    const matched = INDEXED_ENTRIES.filter((entry) => {
      if (normLevel === "0" && entry.raw.level !== "0") return false;
      if (normLevel === "A1" && entry.raw.level !== "A1") return false;
      if (normLevel === "A2" && entry.raw.level !== "A2") return false;
      return true;
    });

    let summaries = matched.map((m) => m.summary);

    if (isTargetForeignLang(lang)) {
      const adapterList = summaries.map((s) => ({
        id: s.id,
        level: levelToNumber(s.level),
        title: s.title,
        arabicTitle: s.arabicTitle,
        wordCount: s.wordCount,
        parts: s.scenesCount,
      }));
      const adapterMap = new Map(
        matched.map(({ raw, summary }) => [
          raw.id,
          {
            id: raw.id,
            level: levelToNumber(raw.level),
            version: {
              title: raw.titleEn,
              lines: raw.scenes.map((sc) => sc.en),
              pron: raw.scenes.map(() => ""),
              wordCount: summary.wordCount,
            },
            arabic: {
              title: raw.titleAr,
              lines: raw.scenes.map((sc) => sc.ar),
            },
          },
        ]),
      );
      const localized = await localizeStoriesSummary(
        adapterList,
        lang as SupportedForeignLang,
        {
          level: -1,
          search: "",
          storiesById: adapterMap,
        },
      );
      const titleById = new Map(localized.map((l) => [l.id, l.title]));
      summaries = summaries.map((s) => ({
        ...s,
        title: titleById.get(s.id) ?? s.title,
      }));
    } else if (isBritishLang(lang)) {
      summaries = summaries.map((s) => ({
        ...s,
        title: convertStorySummaryToBritish({ title: s.title }).title,
      }));
    }

    if (uiLang !== "ar") {
      const titleById = new Map(matched.map(({ raw }) => [raw.id, raw.titleEn]));
      const adapted = summaries.map((s) => ({
        id: s.id,
        level: levelToNumber(s.level),
        title: s.title,
        arabicTitle: s.arabicTitle,
        wordCount: s.wordCount,
        parts: s.scenesCount,
      }));
      const localizedUi = await localizeStoriesSummaryForUiLang(adapted, titleById, uiLang);
      const uiMap = new Map(localizedUi.map((l) => [l.id, l.arabicTitle]));
      summaries = summaries.map((s) => ({
        ...s,
        arabicTitle: uiMap.get(s.id) ?? s.arabicTitle,
      }));
    }

    BASE_LIST_CACHE.set(cacheKey, summaries);
    baseSummaries = summaries;
  }

  if (!search) {
    return { stories: baseSummaries, counts: BASE_COUNTS };
  }

  const matchingIds = new Set(
    INDEXED_ENTRIES.filter((entry) => entry.searchBlob.includes(search)).map((e) => e.raw.id),
  );
  const filtered = baseSummaries.filter(
    (s) =>
      matchingIds.has(s.id) ||
      s.title.toLowerCase().includes(search) ||
      s.arabicTitle.toLowerCase().includes(search),
  );
  return { stories: filtered, counts: BASE_COUNTS };
}

export async function getIllustratedStoryDetail(opts: {
  id: string;
  lang?: string;
  uiLang?: string;
  englishDictHelper: EnglishPronHelper;
}): Promise<IllustratedStoryFull | null> {
  const raw = STORIES_BY_ID.get(opts.id);
  if (!raw) return null;

  const lang = opts.lang ?? "en";
  const uiLang = opts.uiLang ?? "ar";
  const detailKey = `${raw.id}:${lang}:${uiLang}`;
  const cached = STORY_DETAIL_CACHE.get(detailKey);
  if (cached) return cached;

  const baseAdapter = {
    id: raw.id,
    level: levelToNumber(raw.level),
    version: {
      title: raw.titleEn,
      lines: raw.scenes.map((s) => s.en),
      pron: raw.scenes.map((s) => opts.englishDictHelper.pronounceText(s.en)),
      wordCount: raw.scenes.reduce((sum, s) => sum + countWords(s.en), 0),
    },
    arabic: {
      title: raw.titleAr,
      lines: raw.scenes.map((s) => s.ar),
    },
  };

  let processed = baseAdapter;
  if (isTargetForeignLang(lang)) {
    processed = await localizeStoryFull(baseAdapter, lang as SupportedForeignLang);
  } else if (isBritishLang(lang)) {
    processed = convertStoryFullToBritish(baseAdapter);
    processed = {
      ...processed,
      version: {
        ...processed.version,
        pron: processed.version.lines.map((l) => opts.englishDictHelper.pronounceText(l)),
      },
    };
  }

  if (uiLang !== "ar") {
    processed = await localizeStoryFullForUiLang(processed, baseAdapter, lang, uiLang);
  }

  const vocabTargets = isTargetForeignLang(lang)
    ? await translateUniqueStrings(
        raw.vocab.map((v) => v.word),
        lang as SupportedForeignLang,
        { chunkSize: 16, concurrency: 2 },
      )
    : null;

  const vocabMeanings =
    uiLang !== "ar"
      ? await localizeMeaningListAsync(
          raw.vocab.map((v) => ({
            enKey: v.word,
            arabic: v.ar,
            targetFallback: v.word,
          })),
          uiLang,
        )
      : raw.vocab.map((v) => v.ar);

  let hasUntranslatedContent = false;
  if (isTargetForeignLang(lang)) {
    if (
      isUntranslatedEnglishText(lang as SupportedForeignLang, raw.titleEn, processed.version.title, true) ||
      raw.scenes.some((sc, idx) =>
        isUntranslatedEnglishText(
          lang as SupportedForeignLang,
          sc.en,
          processed.version.lines[idx] ?? "",
          true,
        ),
      )
    ) {
      hasUntranslatedContent = true;
    }
  }

  const vocab = raw.vocab.map((v, idx) => {
    let targetWord = v.word;
    let rawPron = "";
    if (isTargetForeignLang(lang) && vocabTargets) {
      const hit = vocabTargets.get(v.word);
      targetWord = hit?.text?.trim() || v.word;
      rawPron = hit?.pron || "";
      if (isUntranslatedEnglishText(lang as SupportedForeignLang, v.word, targetWord, false)) {
        hasUntranslatedContent = true;
      }
    } else if (isBritishLang(lang)) {
      targetWord = toBritishEnglishText(v.word);
      rawPron = opts.englishDictHelper.pronounceWord(targetWord);
    } else {
      rawPron = opts.englishDictHelper.pronounceWord(v.word);
    }
    return {
      word: targetWord,
      ar: vocabMeanings[idx] || v.ar,
      pron:
        uiLang !== "ar"
          ? resolvePhoneticForUiLang({
              rawPron,
              targetText: targetWord,
              learningLang: lang,
              uiLang,
            })
          : rawPron,
    };
  });

  const coverArtId = resolveCoverArtId(raw);
  const sceneArtIds = resolveScenesArtIds(raw, coverArtId);

  const detail: IllustratedStoryFull = {
    id: raw.id,
    number: raw.number,
    level: raw.level,
    title: processed.version.title,
    arabicTitle: processed.arabic.title,
    themeAr: raw.themeAr,
    wordCount: processed.version.wordCount,
    coverMood: raw.coverMood,
    coverSubject: raw.coverSubject,
    aiArtId: coverArtId,
    vocab,
    scenes: raw.scenes.map((sc, idx) => ({
      index: idx,
      text: processed.version.lines[idx] ?? sc.en,
      arabic: processed.arabic.lines[idx] ?? sc.ar,
      pron: processed.version.pron[idx] ?? "",
      mood: sc.mood,
      subject: sc.subject,
      accent: sc.accent,
      aiArtId: sceneArtIds[idx] ?? coverArtId,
    })),
  };

  if (!hasUntranslatedContent) {
    if (STORY_DETAIL_CACHE.size >= MAX_DETAIL_CACHE) {
      STORY_DETAIL_CACHE.clear();
    }
    STORY_DETAIL_CACHE.set(detailKey, detail);
  }
  return detail;
}
