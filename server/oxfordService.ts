import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJsonCompressed } from "./compressedFs.ts";
import { isBritishLang, toBritishEnglishText, toBritishPronAr } from "./britishEnglish.ts";
import { CORE_STAGE_WORD_GUIDES } from "./coreStageExamples.ts";
import {
  getMultilingualWordGuide,
  getMultilingualWordOverride,
} from "./coreStageMultilingual.ts";
import {
  cachePath,
  computePhoneticForText,
  isTargetForeignLang,
  isUntranslatedEnglishText,
  LANG_NAME_AR,
  readJsonFile,
  translateUniqueStrings,
  writeJsonFile,
  type SupportedForeignLang,
} from "./targetLangService.ts";
import {
  parseSearchQuery,
  precomputeSearchFields,
  scoreSearchCandidate,
  type PrecomputedSearchFields,
} from "./smartSearch.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, "../data/oxford-5000.json");

export interface OxfordCollocation {
  en: string;
  ar: string;
  pron?: string;
}

export interface OxfordWord {
  id: string;
  target: string;
  pos: string;
  posAr: string;
  ipa: string;
  pronAr: string;
  meaningAr: string;
  explanationAr: string;
  usageNoteAr: string;
  collocations: OxfordCollocation[];
  exampleEn: string;
  exampleAr: string;
  examplePron?: string;
  example2En?: string;
  example2Ar?: string;
  example2Pron?: string;
  domain: string;
}

export interface OxfordUnit {
  unitId: string;
  unitNumber: number;
  titleAr: string;
  subtitleAr: string;
  domain: string;
  words: OxfordWord[];
}

export interface OxfordLevelFull {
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

interface OxfordDataset {
  version: number;
  totalWords: number;
  totalUnits: number;
  levels: OxfordLevelFull[];
}

export interface OxfordUnitSummaryWord {
  id: string;
  target: string;
  meaningAr: string;
  posAr: string;
  pronAr?: string;
  ipa?: string;
  domain: string;
}

export interface OxfordUnitSummaryItem {
  unitId: string;
  unitNumber: number;
  levelId: string;
  levelCode: string;
  titleAr: string;
  subtitleAr: string;
  domain: string;
  words: OxfordUnitSummaryWord[];
}

let cachedDataset: OxfordDataset | null = null;
const unitIndex = new Map<string, { levelIdx: number; unitIdx: number }>();

const localizedLevelMemCache = new Map<string, OxfordUnitSummaryItem[]>();
const localizedLevelInFlight = new Map<string, Promise<OxfordUnitSummaryItem[]>>();
const localizedUnitMemCache = new Map<string, OxfordUnit>();
const localizedUnitInFlight = new Map<string, Promise<OxfordUnit>>();

function redistributeOxfordToA1B2(raw: OxfordDataset): OxfordDataset {
  const targetLevels = raw.levels.slice(0, 4);
  if (targetLevels.length < 4) return raw;

  const allUnits = raw.levels.flatMap((lvl) => lvl.units);
  const perLevel = Math.ceil(allUnits.length / 4);

  const redistributedLevels: OxfordLevelFull[] = targetLevels.map((lvl, idx) => {
    const slice = allUnits.slice(idx * perLevel, (idx + 1) * perLevel);
    const renumberedUnits: OxfordUnit[] = slice.map((u, uIdx) => ({
      ...u,
      unitNumber: uIdx + 1,
    }));
    const wordCount = renumberedUnits.reduce((sum, u) => sum + u.words.length, 0);
    const levelMeta: Array<{ tagAr: string; descriptionAr: string }> = [
      {
        tagAr: "1,250 كلمة تأسيسية ويومية",
        descriptionAr: "أساسيات اللغة والحياة اليومية، الأسرة، البيت، الطعام، والأفعال الأكثر استخداماً.",
      },
      {
        tagAr: "1,250 كلمة للتواصل العملي",
        descriptionAr: "التسوق، السفر، الروتين اليومي، الصحة، والمواقف الواقعية للتحدث بثقة.",
      },
      {
        tagAr: "1,250 كلمة للعمل والدراسة",
        descriptionAr: "مفردات العمل، الدراسة، وصف التجارب، والتعبير عن الرأي بوضوح.",
      },
      {
        tagAr: "1,250 كلمة فوق متوسطة ومتقدمة",
        descriptionAr: "يشمل مستوى B2 جميع المفردات فوق المتوسطة والمتقدمة المدمجة من C1 وC2.",
      },
    ];
    return {
      ...lvl,
      unitCount: renumberedUnits.length,
      wordCount,
      units: renumberedUnits,
      tagAr: levelMeta[idx]?.tagAr ?? lvl.tagAr,
      descriptionAr: levelMeta[idx]?.descriptionAr ?? lvl.descriptionAr,
    };
  });

  return {
    ...raw,
    totalUnits: redistributedLevels.reduce((sum, l) => sum + l.unitCount, 0),
    totalWords: redistributedLevels.reduce((sum, l) => sum + l.wordCount, 0),
    levels: redistributedLevels,
  };
}

function normalizeOxfordLevelId(levelId?: string): string {
  const clean = (levelId || "").trim().toLowerCase();
  if (clean === "ox-c1" || clean === "ox-c2") return "ox-b2";
  return clean || "ox-a1";
}

let missingDatasetWarned = false;
const EMPTY_OXFORD_DATASET: OxfordDataset = {
  version: 1,
  totalWords: 0,
  totalUnits: 0,
  levels: [],
};

function loadDataset(): OxfordDataset {
  if (cachedDataset) return cachedDataset;
  const raw = readJsonCompressed<OxfordDataset>(DATA_PATH);
  if (!raw) {
    if (!missingDatasetWarned) {
      missingDatasetWarned = true;
      console.warn(`[oxford] Missing dataset: ${DATA_PATH} — serving empty fallback.`);
    }
    return EMPTY_OXFORD_DATASET;
  }
  const dataset = redistributeOxfordToA1B2(raw);
  cachedDataset = dataset;
  unitIndex.clear();
  dataset.levels.forEach((lvl, levelIdx) => {
    lvl.units.forEach((u, unitIdx) => {
      unitIndex.set(u.unitId, { levelIdx, unitIdx });
    });
  });
  return dataset;
}

function adaptWordForBritish(w: OxfordWord, lang: string): OxfordWord {
  if (!isBritishLang(lang)) return w;
  const target = toBritishEnglishText(w.target);
  return {
    ...w,
    target,
    pronAr: toBritishPronAr(w.pronAr, w.target, target),
    exampleEn: toBritishEnglishText(w.exampleEn),
    example2En: w.example2En ? toBritishEnglishText(w.example2En) : undefined,
    collocations: w.collocations.map((c) => ({
      ...c,
      en: toBritishEnglishText(c.en),
    })),
  };
}

function cleanArabicNoteForTargetLang(
  text: string,
  lang: SupportedForeignLang,
  fallbackIfEnglishGrammar: string,
): string {
  const clean = (text || "").trim();
  if (!clean) return fallbackIfEnglishGrammar;
  const isEnglishSpecificGrammar =
    /(حذف y|إضافة ies|ساكن|يُنطق|لا يُنطق|صامت|صامتان|حرفا\s+[a-z]|بحرف [a-z]|تُجمع بـ|والجمع\s+[a-z]|غير قياسي|غير معدودة|ماضيه|التصريف الثالث|صيغة التفضيل من|بداية السؤال بمعنى «هل»|[A-Za-z]{2,})/i.test(
      clean,
    );
  if (isEnglishSpecificGrammar) {
    return fallbackIfEnglishGrammar;
  }
  const langNameAr = LANG_NAME_AR[lang];
  return clean
    .replace(/في اللغة الإنجليزية/g, `في ${langNameAr}`)
    .replace(/في الإنجليزية/g, `في ${langNameAr}`)
    .replace(/الإنجليزية/g, langNameAr)
    .replace(/\([^)]*[A-Za-z][^)]*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

async function ensureLocalizedLevelUnits(
  level: OxfordLevelFull,
  lang: SupportedForeignLang,
): Promise<OxfordUnitSummaryItem[]> {
  const memKey = `${lang}:${level.levelId}`;
  const mem = localizedLevelMemCache.get(memKey);
  if (mem) return mem;

  const diskFile = cachePath(lang, "oxford", `level_${level.levelId}_a1b2.json`);
  const disk = readJsonFile<OxfordUnitSummaryItem[]>(diskFile);
  if (Array.isArray(disk) && disk.length === level.units.length) {
    localizedLevelMemCache.set(memKey, disk);
    return disk;
  }

  const inflight = localizedLevelInFlight.get(memKey);
  if (inflight) return inflight;

  const job = (async () => {
    const uniqueWordTexts: string[] = [];
    for (const unit of level.units) {
      for (const w of unit.words) {
        if (!getMultilingualWordOverride(w.target, lang)) {
          uniqueWordTexts.push(w.target);
        }
      }
    }

    const translated = await translateUniqueStrings(uniqueWordTexts, lang, {
      chunkSize: 40,
      concurrency: 5,
    });

    let translatedCount = 0;
    const out: OxfordUnitSummaryItem[] = await Promise.all(
      level.units.map(async (unit) => {
        const words: OxfordUnitSummaryWord[] = await Promise.all(
          unit.words.map(async (w) => {
            const override = getMultilingualWordOverride(w.target, lang);
            if (override) {
              translatedCount++;
              const pron = await computePhoneticForText(lang, override.target);
              return {
                id: w.id,
                target: override.target,
                meaningAr: override.gloss || w.meaningAr,
                posAr: w.posAr,
                pronAr: pron || w.pronAr,
                ipa: "",
                domain: w.domain,
              };
            }
            const pair = translated.get(w.target);
            const nextTarget = pair?.text?.trim() || w.target;
            if (nextTarget !== w.target) translatedCount++;
            return {
              id: w.id,
              target: nextTarget,
              meaningAr: w.meaningAr,
              posAr: w.posAr,
              pronAr: pair?.pron || w.pronAr,
              ipa: "",
              domain: w.domain,
            };
          }),
        );
        return {
          unitId: unit.unitId,
          unitNumber: unit.unitNumber,
          levelId: level.levelId,
          levelCode: level.code,
          titleAr: unit.titleAr,
          subtitleAr: words.map((w) => w.target).join(" · "),
          domain: unit.domain,
          words,
        };
      }),
    );

    if (translatedCount > 0) {
      writeJsonFile(diskFile, out);
      localizedLevelMemCache.set(memKey, out);
    }
    return out;
  })();

  localizedLevelInFlight.set(memKey, job);
  try {
    return await job;
  } finally {
    localizedLevelInFlight.delete(memKey);
  }
}

async function ensureLocalizedUnitFull(
  unit: OxfordUnit,
  lang: SupportedForeignLang,
): Promise<OxfordUnit> {
  const memKey = `${lang}:${unit.unitId}`;
  const mem = localizedUnitMemCache.get(memKey);
  if (mem) return mem;

  const diskFile = cachePath(lang, "oxford", `unit_${unit.unitId}.json`);
  const disk = readJsonFile<OxfordUnit>(diskFile);
  if (disk && Array.isArray(disk.words) && disk.words.length === unit.words.length) {
    const needsPronHydration = disk.words.some(
      (w) =>
        (w.exampleEn && !w.examplePron) ||
        (w.example2En && !w.example2Pron) ||
        w.collocations.some((c) => c.en && !c.pron),
    );
    if (!needsPronHydration) {
      localizedUnitMemCache.set(memKey, disk);
      return disk;
    }
    const hydrated: OxfordUnit = {
      ...disk,
      words: await Promise.all(
        disk.words.map(async (w) => {
          const [ex1Pron, ex2Pron, cols] = await Promise.all([
            w.exampleEn
              ? w.examplePron || (await computePhoneticForText(lang, w.exampleEn))
              : Promise.resolve(""),
            w.example2En
              ? w.example2Pron || (await computePhoneticForText(lang, w.example2En))
              : Promise.resolve(""),
            Promise.all(
              w.collocations.map(async (c) => ({
                ...c,
                pron: c.en ? c.pron || (await computePhoneticForText(lang, c.en)) : "",
              })),
            ),
          ]);
          return {
            ...w,
            collocations: cols,
            examplePron: ex1Pron,
            ...(w.example2En ? { example2Pron: ex2Pron } : {}),
          };
        }),
      ),
    };
    localizedUnitMemCache.set(memKey, hydrated);
    return hydrated;
  }

  const inflight = localizedUnitInFlight.get(memKey);
  if (inflight) return inflight;

  const job = (async () => {
    const inputs: string[] = [];
    for (const w of unit.words) {
      const multiGuide = getMultilingualWordGuide(w.target, lang);
      if (!multiGuide) {
        if (!getMultilingualWordOverride(w.target, lang)) inputs.push(w.target);
        if (w.exampleEn) inputs.push(w.exampleEn);
        if (w.example2En) inputs.push(w.example2En);
      }
      for (const c of w.collocations) {
        if (c.en) inputs.push(c.en);
      }
    }

    const translated = await translateUniqueStrings(inputs, lang, {
      chunkSize: 30,
      concurrency: 3,
    });

    let translatedCount = 0;
    const localizedWords: OxfordWord[] = await Promise.all(
      unit.words.map(async (w) => {
        const multiGuide = getMultilingualWordGuide(w.target, lang);
        const override = getMultilingualWordOverride(w.target, lang);
        const targetPair = override ? undefined : translated.get(w.target);
        const nextTarget = multiGuide?.target || override?.target || targetPair?.text?.trim() || w.target;
        const nextMeaningAr = multiGuide?.gloss || override?.gloss || w.meaningAr;
        const nextPosAr = multiGuide?.posAr || w.posAr;
        if (nextTarget !== w.target) translatedCount++;
        const nextPron =
          multiGuide || override
            ? (await computePhoneticForText(lang, nextTarget)) || w.pronAr
            : targetPair?.pron || w.pronAr;

        const ex1Pair = w.exampleEn ? translated.get(w.exampleEn) : undefined;
        const ex2Pair = w.example2En ? translated.get(w.example2En) : undefined;

        const langNameAr = LANG_NAME_AR[lang];
        const nextExplanation =
          multiGuide?.explanation ||
          cleanArabicNoteForTargetLang(
            w.explanationAr,
            lang,
            `كلمة أساسية في ${langNameAr} تعني «${nextMeaningAr}» (${nextPosAr}).`,
          );
        const nextUsageNote = cleanArabicNoteForTargetLang(
          w.usageNoteAr,
          lang,
          `استمع للنطق الصوتي ولاحظ استخدام «${nextTarget}» في الجمل والتراكيب الشائعة.`,
        );

        const nextEx1 = multiGuide?.examples[0]?.target || ex1Pair?.text?.trim() || w.exampleEn;
        const nextEx2 =
          multiGuide?.examples[1]?.target ||
          (w.example2En ? ex2Pair?.text?.trim() || w.example2En : undefined);
        const nextEx1Pron = nextEx1
          ? (!multiGuide && ex1Pair?.pron) || (await computePhoneticForText(lang, nextEx1))
          : "";
        const nextEx2Pron = nextEx2
          ? (!multiGuide && ex2Pair?.pron) || (await computePhoneticForText(lang, nextEx2))
          : undefined;
        const nextCols = await Promise.all(
          w.collocations.map(async (c) => {
            const colPair = c.en ? translated.get(c.en) : undefined;
            const colText = colPair?.text?.trim() || c.en;
            const colPron = colText
              ? colPair?.pron || (await computePhoneticForText(lang, colText))
              : "";
            return {
              en: colText,
              ar: c.ar,
              pron: colPron,
            };
          }),
        );

        return {
          ...w,
          target: nextTarget,
          meaningAr: nextMeaningAr,
          posAr: nextPosAr,
          ipa: "",
          pronAr: nextPron,
          explanationAr: nextExplanation,
          usageNoteAr: nextUsageNote,
          collocations: nextCols,
          exampleEn: nextEx1,
          exampleAr: multiGuide?.examples[0]?.gloss || w.exampleAr,
          examplePron: nextEx1Pron,
          example2En: nextEx2,
          example2Ar: multiGuide?.examples[1]?.gloss || w.example2Ar,
          ...(nextEx2 ? { example2Pron: nextEx2Pron } : {}),
        };
      }),
    );

    const localized: OxfordUnit = {
      ...unit,
      subtitleAr: localizedWords.map((w) => w.target).join(" · "),
      words: localizedWords,
    };

    if (translatedCount > 0) {
      writeJsonFile(diskFile, localized);
      localizedUnitMemCache.set(memKey, localized);
    }
    return localized;
  })();

  localizedUnitInFlight.set(memKey, job);
  try {
    return await job;
  } finally {
    localizedUnitInFlight.delete(memKey);
  }
}

export function getOxfordLevelsOverview() {
  const data = loadDataset();
  return {
    totalWords: data.totalWords,
    totalUnits: data.totalUnits,
    levels: data.levels.map((l) => ({
      levelId: l.levelId,
      code: l.code,
      nameAr: l.nameAr,
      tagAr: l.tagAr,
      descriptionAr: l.descriptionAr,
      color: l.color,
      image: l.image,
      wordCount: l.wordCount,
      unitCount: l.unitCount,
      firstUnitId: l.units[0]?.unitId ?? "",
    })),
  };
}

export async function getOxfordLevelUnits(opts: {
  levelId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  globalSearch?: boolean;
  lang?: string;
}) {
  const data = loadDataset();
  const lang = opts.lang ?? "en";
  const page = Math.max(0, opts.page ?? 0);
  const pageSize = Math.min(300, Math.max(6, opts.pageSize ?? 24));
  const q = (opts.search ?? "").trim().toLowerCase();
  const safeLevelId = normalizeOxfordLevelId(opts.levelId);

  const targetLevel = data.levels.find((l) => l.levelId === safeLevelId) ?? data.levels[0];
  if (!targetLevel) {
    return {
      level: {
        levelId: safeLevelId,
        code: safeLevelId.replace(/^ox-/, "").toUpperCase() || "A1",
        nameAr: "",
        tagAr: "",
        descriptionAr: "",
        color: "",
        image: "",
        wordCount: 0,
        unitCount: 0,
      },
      page: 0,
      pageSize,
      totalUnits: 0,
      totalPages: 1,
      units: [],
    };
  }

  let sourcePool: OxfordUnitSummaryItem[];

  if (isTargetForeignLang(lang)) {
    if (q && opts.globalSearch) {
      const allLevelsLocalized = await Promise.all(
        data.levels.map((lvl) => ensureLocalizedLevelUnits(lvl, lang)),
      );
      sourcePool = allLevelsLocalized.flat();
    } else {
      sourcePool = await ensureLocalizedLevelUnits(targetLevel, lang);
    }
  } else {
    const rawPool =
      q && opts.globalSearch
        ? data.levels.flatMap((lvl) =>
            lvl.units.map((u) => ({ unit: u, levelCode: lvl.code, levelId: lvl.levelId })),
          )
        : targetLevel.units.map((u) => ({
            unit: u,
            levelCode: targetLevel.code,
            levelId: targetLevel.levelId,
          }));

    sourcePool = rawPool.map(({ unit, levelCode, levelId }) => ({
      unitId: unit.unitId,
      unitNumber: unit.unitNumber,
      levelId,
      levelCode,
      titleAr: unit.titleAr,
      subtitleAr: isBritishLang(lang) ? toBritishEnglishText(unit.subtitleAr) : unit.subtitleAr,
      domain: unit.domain,
      words: unit.words.map((w) => {
        const adapted = adaptWordForBritish(w, lang);
        return {
          id: adapted.id,
          target: adapted.target,
          meaningAr: adapted.meaningAr,
          posAr: adapted.posAr,
          pronAr: adapted.pronAr,
          ipa: adapted.ipa,
          domain: adapted.domain,
        };
      }),
    }));
  }

  const parsedQ = parseSearchQuery(opts.search ?? "");
  const matched = parsedQ.raw
    ? sourcePool
        .map((unit) => {
          const titleScore = scoreSearchCandidate(
            precomputeSearchFields({
              target: unit.titleAr,
              meaning: unit.subtitleAr,
              extra: unit.domain,
              id: unit.unitNumber,
              levelCode: unit.levelCode,
            }),
            parsedQ,
            { fuzzy: false },
          ).score;
          let bestWordScore = 0;
          for (const w of unit.words) {
            const ws = scoreSearchCandidate(
              precomputeSearchFields({
                target: w.target,
                meaning: w.meaningAr,
                pron: [w.pronAr, w.ipa].filter(Boolean).join(" "),
                pos: w.posAr,
              }),
              parsedQ,
              { fuzzy: true },
            ).score;
            if (ws > bestWordScore) bestWordScore = ws;
          }
          const score = Math.max(titleScore, bestWordScore);
          return { unit, score };
        })
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score || a.unit.unitNumber - b.unit.unitNumber)
        .map((entry) => entry.unit)
    : sourcePool;

  const totalUnits = matched.length;
  const totalPages = Math.max(1, Math.ceil(totalUnits / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const units = matched.slice(safePage * pageSize, (safePage + 1) * pageSize);

  return {
    level: {
      levelId: targetLevel.levelId,
      code: targetLevel.code,
      nameAr: targetLevel.nameAr,
      tagAr: targetLevel.tagAr,
      descriptionAr: targetLevel.descriptionAr,
      color: targetLevel.color,
      image: "",
      wordCount: targetLevel.wordCount,
      unitCount: targetLevel.unitCount,
    },
    page: safePage,
    pageSize,
    totalUnits,
    totalPages,
    units,
  };
}

const oxfordSearchFieldCache = new Map<string, PrecomputedSearchFields>();

function getOxfordWordSearchFields(cacheKey: string, fields: {
  target: string;
  meaningAr: string;
  pronAr: string;
  ipa: string;
  posAr: string;
  exampleEn: string;
  exampleAr: string;
  origTarget: string;
  rank: number;
  levelCode: string;
}): PrecomputedSearchFields {
  const existing = oxfordSearchFieldCache.get(cacheKey);
  if (existing) return existing;
  const computed = precomputeSearchFields({
    target: fields.target,
    meaning: fields.meaningAr,
    pron: [fields.pronAr, fields.ipa].filter(Boolean).join(" "),
    extra: [fields.exampleEn, fields.exampleAr, fields.origTarget !== fields.target ? fields.origTarget : ""]
      .filter(Boolean)
      .join(" "),
    rank: fields.rank,
    levelCode: fields.levelCode,
    pos: fields.posAr,
  });
  if (oxfordSearchFieldCache.size > 40000) {
    oxfordSearchFieldCache.clear();
  }
  oxfordSearchFieldCache.set(cacheKey, computed);
  return computed;
}

export async function getOxfordWordsCatalog(opts: {
  level?: number;
  search?: string;
  page?: number;
  pageSize?: number;
  lang?: string;
  sort?: "relevance" | "rank" | "shortest";
  mode?: "smart" | "exact";
  pos?: string;
}) {
  const data = loadDataset();
  const lang = opts.lang ?? "en";
  const levelFilter =
    typeof opts.level === "number" && opts.level >= 0
      ? Math.min(opts.level, data.levels.length - 1)
      : -1;
  const parsedQ = parseSearchQuery(opts.search ?? "");
  const exactOnly = opts.mode === "exact";
  const sortMode = opts.sort ?? (parsedQ.raw ? "relevance" : "rank");
  const posFilter = (opts.pos ?? "").trim().toLowerCase();
  const page = Math.max(0, opts.page ?? 0);
  const pageSize = Math.min(120, Math.max(20, opts.pageSize ?? 60));

  const foreignLang = isTargetForeignLang(lang) ? lang : null;
  const localizedWordsByLevel = foreignLang
    ? await Promise.all(
        data.levels.map((lvl, lvlIdx) =>
          levelFilter >= 0 && lvlIdx !== levelFilter
            ? Promise.resolve([] as OxfordUnitSummaryItem[])
            : ensureLocalizedLevelUnits(lvl, foreignLang),
        ),
      )
    : null;

  const matched: Array<{
    rank: number;
    id: string;
    target: string;
    pos: string;
    posAr: string;
    ipa: string;
    pronAr: string;
    meaningAr: string;
    exampleEn: string;
    exampleAr: string;
    levelIdx: number;
    levelId: string;
    levelCode: string;
    unitId: string;
    unitNumber: number;
    _score: number;
  }> = [];

  let rankCounter = 0;
  for (let lvlIdx = 0; lvlIdx < data.levels.length; lvlIdx++) {
    const lvl = data.levels[lvlIdx];
    const locUnits = localizedWordsByLevel?.[lvlIdx];
    for (let uIdx = 0; uIdx < lvl.units.length; uIdx++) {
      const unit = lvl.units[uIdx];
      const locUnit = locUnits?.[uIdx];
      for (let wIdx = 0; wIdx < unit.words.length; wIdx++) {
        const w = unit.words[wIdx];
        rankCounter += 1;
        if (levelFilter >= 0 && lvlIdx !== levelFilter) continue;
        if (posFilter && w.pos.toLowerCase() !== posFilter && !w.posAr.includes(posFilter)) {
          continue;
        }

        const adapted = foreignLang
          ? {
              ...w,
              target: locUnit?.words[wIdx]?.target ?? w.target,
              meaningAr: locUnit?.words[wIdx]?.meaningAr ?? w.meaningAr,
              pronAr: locUnit?.words[wIdx]?.pronAr ?? w.pronAr,
              ipa: "",
            }
          : adaptWordForBritish(w, lang);

        let score = 1;
        if (parsedQ.raw) {
          const cacheKey = `${lang}:${adapted.id}`;
          const searchFields = getOxfordWordSearchFields(cacheKey, {
            target: adapted.target,
            meaningAr: adapted.meaningAr,
            pronAr: adapted.pronAr,
            ipa: adapted.ipa,
            posAr: adapted.posAr,
            exampleEn: adapted.exampleEn,
            exampleAr: adapted.exampleAr,
            origTarget: w.target,
            rank: rankCounter,
            levelCode: lvl.code,
          });
          const res = scoreSearchCandidate(searchFields, parsedQ, {
            fuzzy: !exactOnly,
            exactOnly,
          });
          if (res.score <= 0) continue;
          score = res.score;
        }

        matched.push({
          rank: rankCounter,
          id: adapted.id,
          target: adapted.target,
          pos: w.pos,
          posAr: adapted.posAr,
          ipa: adapted.ipa,
          pronAr: adapted.pronAr,
          meaningAr: adapted.meaningAr,
          exampleEn: adapted.exampleEn,
          exampleAr: adapted.exampleAr,
          levelIdx: lvlIdx,
          levelId: lvl.levelId,
          levelCode: lvl.code,
          unitId: unit.unitId,
          unitNumber: unit.unitNumber,
          _score: score,
        });
      }
    }
  }

  if (sortMode === "shortest") {
    matched.sort((a, b) => a.target.length - b.target.length || b._score - a._score || a.rank - b.rank);
  } else if (sortMode === "relevance" && parsedQ.raw) {
    matched.sort((a, b) => b._score - a._score || a.rank - b.rank);
  }

  const total = matched.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const items = matched.slice(safePage * pageSize, (safePage + 1) * pageSize).map(({ _score: _, ...rest }) => rest);

  if (foreignLang && items.length > 0) {
    const exInputs = items.map((it) => it.exampleEn).filter(Boolean);
    const exTranslated = await translateUniqueStrings(exInputs, foreignLang, {
      chunkSize: 30,
      concurrency: 3,
    });
    for (const it of items) {
      if (it.exampleEn) {
        it.exampleEn = exTranslated.get(it.exampleEn)?.text?.trim() || it.exampleEn;
      }
    }
  }

  return {
    total,
    totalAll: data.totalWords,
    page: safePage,
    pageSize,
    totalPages,
    items,
  };
}

export async function getOxfordUnitDetail(unitId: string, lang = "en") {
  const data = loadDataset();
  const loc = unitIndex.get(unitId);
  if (!loc) return null;

  const level = data.levels[loc.levelIdx];
  const baseUnit = level.units[loc.unitIdx];

  let prevUnitId: string | null = null;
  let nextUnitId: string | null = null;

  if (loc.unitIdx > 0) {
    prevUnitId = level.units[loc.unitIdx - 1].unitId;
  } else if (loc.levelIdx > 0) {
    const prevLvl = data.levels[loc.levelIdx - 1];
    prevUnitId = prevLvl.units[prevLvl.units.length - 1]?.unitId ?? null;
  }

  if (loc.unitIdx + 1 < level.units.length) {
    nextUnitId = level.units[loc.unitIdx + 1].unitId;
  } else if (loc.levelIdx + 1 < data.levels.length) {
    const nextLvl = data.levels[loc.levelIdx + 1];
    nextUnitId = nextLvl.units[0]?.unitId ?? null;
  }

  const unitPayload = isTargetForeignLang(lang)
    ? await ensureLocalizedUnitFull(baseUnit, lang)
    : {
        ...baseUnit,
        subtitleAr: isBritishLang(lang)
          ? toBritishEnglishText(baseUnit.subtitleAr)
          : baseUnit.subtitleAr,
        words: baseUnit.words.map((w) => adaptWordForBritish(w, lang)),
      };

  // Pick 8 extra distractor words from neighboring units in the same level for rich quizzes
  const rawDistractors: OxfordWord[] = [];
  const usedIds = new Set(baseUnit.words.map((w) => w.id));
  for (let offset = 1; offset <= 12 && rawDistractors.length < 8; offset++) {
    const neighbor =
      level.units[(loc.unitIdx + offset) % level.units.length] ??
      level.units[Math.max(0, loc.unitIdx - offset)];
    if (!neighbor) continue;
    for (const nw of neighbor.words) {
      if (!usedIds.has(nw.id)) {
        usedIds.add(nw.id);
        rawDistractors.push(nw);
      }
      if (rawDistractors.length >= 8) break;
    }
  }

  let distractors: Array<{ id: string; target: string; meaningAr: string; posAr: string }>;
  if (isTargetForeignLang(lang)) {
    const distTrans = await translateUniqueStrings(
      rawDistractors.filter((d) => !getMultilingualWordOverride(d.target, lang)).map((d) => d.target),
      lang,
      { chunkSize: 16, concurrency: 2 },
    );
    distractors = rawDistractors.map((d) => {
      const override = getMultilingualWordOverride(d.target, lang);
      return {
        id: d.id,
        target: override?.target || distTrans.get(d.target)?.text?.trim() || d.target,
        meaningAr: override?.gloss || d.meaningAr,
        posAr: d.posAr,
      };
    });
  } else {
    distractors = rawDistractors.map((nw) => {
      const adapted = adaptWordForBritish(nw, lang);
      return {
        id: adapted.id,
        target: adapted.target,
        meaningAr: adapted.meaningAr,
        posAr: adapted.posAr,
      };
    });
  }

  return {
    level: {
      levelId: level.levelId,
      code: level.code,
      nameAr: level.nameAr,
      tagAr: level.tagAr,
      color: level.color,
      image: "",
      unitCount: level.unitCount,
    },
    unit: unitPayload,
    prevUnitId,
    nextUnitId,
    distractors,
  };
}

export async function getOxfordGroupReviewDetail(
  levelId: string,
  groupIdx: number,
  lang = "en",
) {
  const data = loadDataset();
  const safeLevelId = normalizeOxfordLevelId(levelId);
  const level = data.levels.find((l) => l.levelId === safeLevelId) ?? data.levels[0];
  if (!level) return null;
  const safeGroupIdx = Math.max(1, Math.min(Math.ceil(level.units.length / 4), groupIdx));
  const startIdx = (safeGroupIdx - 1) * 4;
  const groupUnits = level.units.slice(startIdx, startIdx + 4);
  if (groupUnits.length === 0) return null;

  const localizedUnits = isTargetForeignLang(lang)
    ? await Promise.all(groupUnits.map((u) => ensureLocalizedUnitFull(u, lang)))
    : groupUnits.map((u) => ({
        ...u,
        subtitleAr: isBritishLang(lang) ? toBritishEnglishText(u.subtitleAr) : u.subtitleAr,
        words: u.words.map((w) => adaptWordForBritish(w, lang)),
      }));

  // Pick up to 12 representative words across the 4 stages for review (3 words per stage = 12 words)
  const allWords = localizedUnits.flatMap((u) => u.words);
  const startNum = groupUnits[0].unitNumber;
  const endNum = groupUnits[groupUnits.length - 1].unitNumber;

  return {
    reviewId: `${level.levelId}-r${safeGroupIdx}`,
    groupIdx: safeGroupIdx,
    startUnitNumber: startNum,
    endUnitNumber: endNum,
    level: {
      levelId: level.levelId,
      code: level.code,
      nameAr: level.nameAr,
      tagAr: level.tagAr,
      color: level.color,
      image: "",
      unitCount: level.unitCount,
    },
    words: allWords,
    nextUnitId: level.units[startIdx + 4]?.unitId ?? null,
  };
}

export function getOxfordRawLevels(): OxfordLevelFull[] {
  return loadDataset().levels;
}

export function getOxfordPassiveLocalizedLevelUnits(
  levelId: string,
  lang: string,
): OxfordUnitSummaryItem[] | null {
  if (!isTargetForeignLang(lang)) return null;
  const memKey = `${lang}:${levelId}`;
  const mem = localizedLevelMemCache.get(memKey);
  if (mem) return mem;
  const diskFile = cachePath(lang, "oxford", `level_${normalizeOxfordLevelId(levelId)}_a1b2.json`);
  const disk = readJsonFile<OxfordUnitSummaryItem[]>(diskFile);
  if (Array.isArray(disk) && disk.length > 0) {
    localizedLevelMemCache.set(memKey, disk);
    return disk;
  }
  return null;
}

export async function getOxfordLocalizedLevelUnitsSafe(
  levelIdx: number,
  lang: SupportedForeignLang,
): Promise<OxfordUnitSummaryItem[]> {
  const levels = loadDataset().levels;
  if (levels.length === 0) return [];
  const lvl = levels[Math.max(0, Math.min(levels.length - 1, levelIdx))];
  return ensureLocalizedLevelUnits(lvl, lang);
}

interface WordMetaEntry {
  posAr: string;
  explanationAr: string;
  examples: Array<{ target: string; gloss: string }>;
}

let wordMetaIndex: Map<string, WordMetaEntry> | null = null;

function isCleanEasyExample(text: string, gloss = ""): boolean {
  const clean = text.trim();
  const cleanGloss = gloss.trim();
  if (!clean || clean.length < 10 || clean.length > 68) return false;
  if (cleanGloss.length > 90) return false;
  if (
    /\b(Tatoeba|Ziri|Skura|Salas|Timmy|Oleg|Mennad|Baya|Amastan|rude|stupid|idiot|dumb|ugly|kill|killed|die|dead|shoot|shot|gun|blood|hell|damn|shut up|ghost|ghosts|fired|shock|traumatized|silencer|murder|suicide|drunk|wine|beer|kiss|kissed|iftar|facebook|agencies|confidential|seminary)\b/i.test(
      clean,
    )
  ) {
    return false;
  }
  if (
    /(وقاح|وقح|يا لوقاحت|غبي|أحمق|بشع|قتل|اقتل|يموت|موت|شبح|أشباح|طرد|صدمة|أفريل|جوان|جويلية|جانفي|فيفري|أوت|المغسل|قبلها|تاتوبا|سحور|إفطار|مخابرات|انتحار|جريمة|جهنم|كولونيا|يخنق|خنق|[یپچژکگ])/.test(
      cleanGloss,
    )
  ) {
    return false;
  }
  return true;
}

function getWordMetaIndex() {
  if (wordMetaIndex) return wordMetaIndex;
  const map = new Map<string, WordMetaEntry>();
  const data = loadDataset();
  for (const lvl of data.levels) {
    for (const unit of lvl.units) {
      for (const w of unit.words) {
        const key = w.target.trim().toLowerCase();
        if (key && !map.has(key)) {
          const examples: Array<{ target: string; gloss: string }> = [];
          if (w.exampleEn && w.exampleAr && isCleanEasyExample(w.exampleEn, w.exampleAr)) {
            examples.push({ target: w.exampleEn.trim(), gloss: w.exampleAr.trim() });
          }
          if (
            w.example2En &&
            w.example2Ar &&
            isCleanEasyExample(w.example2En, w.example2Ar) &&
            w.example2En.trim().toLowerCase() !== w.exampleEn?.trim().toLowerCase()
          ) {
            examples.push({ target: w.example2En.trim(), gloss: w.example2Ar.trim() });
          }
          map.set(key, {
            posAr: w.posAr,
            explanationAr: w.explanationAr,
            examples,
          });
        }
      }
    }
  }
  wordMetaIndex = map;
  return map;
}

function conciseSentence(text: string, maxLen = 145): string {
  const clean = text.trim();
  if (!clean) return "";
  if (
    /(تأمل موقعها في المثال أدناه|يشير إلى هذا الشيء أو المعنى|صفة تصف الاسم بمعنى|يتبدّل شكله مع الزمن|محدّد كمية أو إشارة يعني)/.test(
      clean,
    )
  ) {
    return "";
  }
  const dotIdx = clean.search(/[.!؟]\s+/);
  const first = dotIdx > 12 ? clean.slice(0, dotIdx + 1).trim() : clean;
  if (first.length <= maxLen) return first;
  const cut = first.slice(0, maxLen).replace(/\s+\S*$/, "");
  return `${cut}…`;
}

export interface StageWordExample {
  target: string;
  gloss: string;
}

type EnrichedStageWord<T> = T & {
  posAr?: string;
  explanation?: string;
  examples: StageWordExample[];
  _preLocalizedExamples?: boolean;
  _candidateExamples?: StageWordExample[];
};

export function enrichPathStageWords<
  T extends { key: string; target: string; pron: string; gloss: string },
>(
  words: T[],
  lang: string,
  getExtraExamples?: (wordKey: string) => StageWordExample[],
): Array<EnrichedStageWord<T>> {
  const index = getWordMetaIndex();
  const isForeign = isTargetForeignLang(lang);
  const langLabel = isForeign ? LANG_NAME_AR[lang] : "";
  const usedInStage = new Set<string>();

  return words.map((w) => {
    const lookupKey = (w.key || w.target).trim().toLowerCase();

    // Highest priority for foreign languages: curated native-language guides where every example
    // explicitly includes and teaches the exact target word.
    if (isForeign) {
      const multiGuide = getMultilingualWordGuide(lookupKey, lang);
      if (multiGuide) {
        return {
          ...w,
          target: multiGuide.target,
          gloss: multiGuide.gloss,
          posAr: multiGuide.posAr,
          explanation: multiGuide.explanation,
          examples: multiGuide.examples.slice(0, 3),
          _preLocalizedExamples: true,
        };
      }
    }

    const multiOverride = isForeign ? getMultilingualWordOverride(lookupKey, lang) : null;
    const coreGuide = CORE_STAGE_WORD_GUIDES[lookupKey];
    const resolvedGloss = multiOverride?.gloss || coreGuide?.betterGloss || w.gloss;
    const hit = index.get(lookupKey);
    const defaultNote = isForeign
      ? `كلمة أساسية في ${langLabel} تعني «${resolvedGloss}».`
      : `تُستخدم بمعنى «${resolvedGloss}» في المحادثات والجمل اليومية.`;

    const pickedExamples: StageWordExample[] = [];
    const wordSpecificSeen = new Set<string>();
    const targetLimit = isForeign && !coreGuide ? 5 : 3;

    const pushCandidate = (ex: StageWordExample) => {
      if (!isCleanEasyExample(ex.target, ex.gloss)) return false;
      const norm = ex.target
        .trim()
        .toLowerCase()
        .replace(/[.!?؟]+$/g, "");
      if (!norm || wordSpecificSeen.has(norm) || usedInStage.has(norm)) return false;
      wordSpecificSeen.add(norm);
      usedInStage.add(norm);
      pickedExamples.push({
        target: ex.target.trim(),
        gloss: ex.gloss.trim(),
      });
      return true;
    };

    if (coreGuide) {
      for (const ex of coreGuide.examples) {
        pushCandidate(ex);
        if (pickedExamples.length >= 3) break;
      }
      if (pickedExamples.length < 2) {
        for (const ex of coreGuide.examples) {
          const norm = ex.target
            .trim()
            .toLowerCase()
            .replace(/[.!?؟]+$/g, "");
          if (!norm || wordSpecificSeen.has(norm)) continue;
          wordSpecificSeen.add(norm);
          pickedExamples.push({
            target: ex.target.trim(),
            gloss: ex.gloss.trim(),
          });
          if (pickedExamples.length >= 3) break;
        }
      }
    }

    if (pickedExamples.length < targetLimit) {
      const extraCandidates = (getExtraExamples ? getExtraExamples(lookupKey) : []).filter((ex) =>
        isCleanEasyExample(ex.target, ex.gloss),
      );
      const oxfordCandidates = (hit?.examples ?? []).filter((ex) =>
        isCleanEasyExample(ex.target, ex.gloss),
      );
      const mergedCandidates = [...extraCandidates, ...oxfordCandidates].sort(
        (a, b) => a.target.length - b.target.length,
      );
      for (const ex of mergedCandidates) {
        pushCandidate(ex);
        if (pickedExamples.length >= targetLimit) break;
      }
    }

    if (coreGuide) {
      const explanation = isForeign
        ? cleanArabicNoteForTargetLang(coreGuide.explanation, lang, defaultNote)
        : coreGuide.explanation || defaultNote;
      return {
        ...w,
        target: multiOverride?.target || w.target,
        gloss: resolvedGloss,
        posAr: coreGuide.posAr || hit?.posAr || undefined,
        explanation,
        examples: pickedExamples.slice(0, 3),
        ...(isForeign && pickedExamples.length > 3 ? { _candidateExamples: pickedExamples } : {}),
      };
    }

    if (!hit) {
      return {
        ...w,
        target: multiOverride?.target || w.target,
        gloss: resolvedGloss,
        explanation: defaultNote,
        examples: pickedExamples.slice(0, 3),
        ...(isForeign && pickedExamples.length > 3 ? { _candidateExamples: pickedExamples } : {}),
      };
    }

    const shortRaw = conciseSentence(hit.explanationAr);
    const explanation = isForeign
      ? cleanArabicNoteForTargetLang(shortRaw, lang, defaultNote)
      : shortRaw || defaultNote;

    return {
      ...w,
      target: multiOverride?.target || w.target,
      gloss: resolvedGloss,
      posAr: hit.posAr || undefined,
      explanation,
      examples: pickedExamples.slice(0, 3),
      ...(isForeign && pickedExamples.length > 3 ? { _candidateExamples: pickedExamples } : {}),
    };
  });
}

function scoreLocalizedExampleMatch(sentenceText: string, taughtWord: string): number {
  const sent = (sentenceText || "").toLowerCase();
  const word = (taughtWord || "").trim().toLowerCase();
  if (!sent || !word) return 0;
  if (sent.includes(word)) return 10;
  // Stem check for conjugated verbs / declined adjectives/nouns across scripts
  const cleanWord = word.replace(/[.!?،,()]/g, "").split(/\s+/)[0] || "";
  if (cleanWord.length >= 3) {
    const stem = cleanWord.slice(0, Math.max(2, cleanWord.length - 1));
    if (sent.includes(stem)) return 6;
  } else if (cleanWord.length === 2 && sent.includes(cleanWord)) {
    return 6;
  }
  return 0;
}

export async function localizeStageWordExamples<
  T extends { target?: string; examples: StageWordExample[] },
>(words: Array<T & { _preLocalizedExamples?: boolean; _candidateExamples?: StageWordExample[] }>, lang: string): Promise<T[]> {
  const stripInternal = (word: T & { _preLocalizedExamples?: boolean; _candidateExamples?: StageWordExample[] }, nextExamples: StageWordExample[]): T => {
    const clone = { ...word };
    delete clone._preLocalizedExamples;
    delete clone._candidateExamples;
    return {
      ...clone,
      examples: nextExamples,
    };
  };

  if (!isTargetForeignLang(lang)) {
    if (!isBritishLang(lang)) {
      return words.map((w) => stripInternal(w, w.examples));
    }
    return words.map((w) =>
      stripInternal(
        w,
        w.examples.map((ex) => ({
          ...ex,
          target: toBritishEnglishText(ex.target),
        })),
      ),
    );
  }

  const allTargets: string[] = [];
  for (const w of words) {
    if (w._preLocalizedExamples) continue;
    const pool = w._candidateExamples?.length ? w._candidateExamples : w.examples;
    for (const ex of pool) {
      if (ex.target) allTargets.push(ex.target);
    }
  }

  const translated =
    allTargets.length > 0
      ? await translateUniqueStrings(allTargets, lang, {
          chunkSize: 30,
          concurrency: 4,
        })
      : new Map<string, { text: string; pron: string }>();

  return words.map((w) => {
    if (w._preLocalizedExamples) {
      return stripInternal(w, w.examples);
    }
    const pool = w._candidateExamples?.length ? w._candidateExamples : w.examples;
    const localizedPool = pool
      .map((ex, idx) => {
        const nextTarget = translated.get(ex.target)?.text?.trim() || "";
        return {
          src: ex.target,
          target: nextTarget,
          gloss: ex.gloss,
          origIdx: idx,
        };
      })
      .filter((item) => item.target && !isUntranslatedEnglishText(lang, item.src, item.target, true));
    const taught = typeof w.target === "string" ? w.target : "";
    if (taught && localizedPool.length > 3) {
      localizedPool.sort(
        (a, b) =>
          scoreLocalizedExampleMatch(b.target, taught) -
            scoreLocalizedExampleMatch(a.target, taught) || a.origIdx - b.origIdx,
      );
    }
    return stripInternal(
      w,
      localizedPool.slice(0, 3).map(({ target, gloss }) => ({ target, gloss })),
    );
  });
}


