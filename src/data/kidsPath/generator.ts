import { getFlagshipExamForLanguage } from "../exams/catalog";
import { KIDS_LEXICON, NUMBER_WORDS_AR, pickWordForLang, type KidsLexiconEntry } from "./lexicon";
import { getKidsThemeById, getKidsThemeForStage } from "./themes";
import type {
  KidsItemCard,
  KidsOption,
  KidsQuestion,
  KidsQuestionKind,
  KidsStageBundle,
  KidsStageSummary,
  KidsWorldId,
  KidsWorldSpec,
} from "./types";

export const KIDS_PATH_TOTAL_STAGES = 300;
export const KIDS_STAGES_PER_WORLD = 50;
export const KIDS_QUESTIONS_PER_STAGE = 25;

export const KIDS_WORLDS: KidsWorldSpec[] = [
  {
    id: "animals",
    index: 0,
    titleAr: "مملكة الحيوانات اللطيفة",
    subtitleAr: "حيوانات الغابة والمزرعة والبحر",
    imageSrc: "",
    startStage: 1,
    endStage: 50,
    bgTint: "#FEF3C7",
    accentHex: "#D97706",
  },
  {
    id: "food",
    index: 1,
    titleAr: "حديقة الطعام والفواكه",
    subtitleAr: "الفواكه اللذيذة والحلوى والمشروبات",
    imageSrc: "",
    startStage: 51,
    endStage: 100,
    bgTint: "#FFE4E6",
    accentHex: "#E11D48",
  },
  {
    id: "family",
    index: 2,
    titleAr: "بيتي ومدرستي الجميلة",
    subtitleAr: "العائلة والمدرسة والألعاب والهدايا",
    imageSrc: "",
    startStage: 101,
    endStage: 150,
    bgTint: "#FCE7F3",
    accentHex: "#DB2777",
  },
  {
    id: "nature",
    index: 3,
    titleAr: "عالم الطبيعة والسماء",
    subtitleAr: "الطقس والجبال والزهور والبحر",
    imageSrc: "",
    startStage: 151,
    endStage: 200,
    bgTint: "#DCFCE7",
    accentHex: "#16A34A",
  },
  {
    id: "vehicles",
    index: 4,
    titleAr: "مدينة المركبات والمغامرة",
    subtitleAr: "السيارة والقطار والقارب والصاروخ",
    imageSrc: "",
    startStage: 201,
    endStage: 250,
    bgTint: "#DBEAFE",
    accentHex: "#2563EB",
  },
  {
    id: "colors",
    index: 5,
    titleAr: "قصر الألوان والأشكال والأسرار",
    subtitleAr: "الألوان الزاهية والأشكال ومراجعة كبرى",
    imageSrc: "",
    startStage: 251,
    endStage: 300,
    bgTint: "#F3E8FF",
    accentHex: "#9333EA",
  },
];

const WORLD_CATEGORY_AR: Record<KidsWorldId, string> = {
  animals: "الحيوانات",
  food: "الطعام",
  family: "البيت والمدرسة",
  nature: "الطبيعة",
  vehicles: "المركبات",
  colors: "الألوان والأشكال",
};

interface MissionProfile {
  labelAr: string;
  titlePrefixAr: string;
  signatureKinds: KidsQuestionKind[];
}

const MISSION_PROFILES: MissionProfile[] = [
  { labelAr: "مغامرة الظلال", titlePrefixAr: "لغز ظل", signatureKinds: ["shadow_match", "shadow_match", "memory_flash"] },
  { labelAr: "سباق السمع", titlePrefixAr: "اسمع واكتشف", signatureKinds: ["listen_pick_pic", "listen_pick_pic", "pic_pick_word"] },
  { labelAr: "رحلة العدّ", titlePrefixAr: "احسب مع", signatureKinds: ["count_pics", "count_pics", "big_small"] },
  { labelAr: "لغز الأنماط", titlePrefixAr: "نمط", signatureKinds: ["pattern_next", "pattern_next", "match_pair"] },
  { labelAr: "بطل الاختلاف", titlePrefixAr: "اكتشف المختلف مع", signatureKinds: ["odd_one_out", "odd_one_out", "shadow_match"] },
  { labelAr: "مكتشف الحروف", titlePrefixAr: "حروف", signatureKinds: ["missing_letter", "missing_letter", "pic_pick_word"] },
  { labelAr: "تحدي الذاكرة", titlePrefixAr: "ذاكرة", signatureKinds: ["memory_flash", "memory_flash", "match_pair"] },
  { labelAr: "مقارنة الأحجام", titlePrefixAr: "الأكبر والأصغر:", signatureKinds: ["big_small", "big_small", "count_pics"] },
  { labelAr: "حفلة الصور", titlePrefixAr: "عالم", signatureKinds: ["learn_card", "match_pair", "pattern_next"] },
  { labelAr: "سفارة النجوم", titlePrefixAr: "تحدي النجوم:", signatureKinds: ["odd_one_out", "memory_flash", "missing_letter"] },
];

// Deterministic fast PRNG (Mulberry32)
function createRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const ITEMS_BY_WORLD: Record<KidsWorldId, KidsLexiconEntry[]> = {
  animals: KIDS_LEXICON.filter((e) => e.world === "animals"),
  food: KIDS_LEXICON.filter((e) => e.world === "food"),
  family: KIDS_LEXICON.filter((e) => e.world === "family"),
  nature: KIDS_LEXICON.filter((e) => e.world === "nature"),
  vehicles: KIDS_LEXICON.filter((e) => e.world === "vehicles"),
  colors: KIDS_LEXICON.filter((e) => e.world === "colors"),
};

function toItemCard(entry: KidsLexiconEntry, langCode: string): KidsItemCard {
  return {
    artId: entry.artId,
    world: entry.world,
    labelAr: entry.ar,
    word: pickWordForLang(entry, langCode),
    accentHex: entry.accentHex,
  };
}

function toOption(entry: KidsLexiconEntry, langCode: string, scale?: number): KidsOption {
  return {
    id: entry.artId,
    artId: entry.artId,
    word: pickWordForLang(entry, langCode),
    labelAr: entry.ar,
    accentHex: entry.accentHex,
    scale,
  };
}

function pickDistractors(
  target: KidsLexiconEntry,
  preferredWorld: KidsWorldId,
  count: number,
  rng: () => number,
  crossWorld = false,
): KidsLexiconEntry[] {
  const sameWorld = ITEMS_BY_WORLD[preferredWorld].filter((e) => e.artId !== target.artId);
  const otherWorld = KIDS_LEXICON.filter(
    (e) => e.world !== preferredWorld && e.artId !== target.artId,
  );
  const ordered = crossWorld
    ? [...shuffle(otherWorld, rng), ...shuffle(sameWorld, rng)]
    : [...shuffle(sameWorld, rng), ...shuffle(otherWorld, rng)];
  const picked: KidsLexiconEntry[] = [];
  const seen = new Set<string>([target.artId]);
  for (const candidate of ordered) {
    if (seen.has(candidate.artId)) continue;
    seen.add(candidate.artId);
    picked.push(candidate);
    if (picked.length >= count) break;
  }
  return picked;
}

function buildStageQuestionPlan(stageNumber: number, rng: () => number): KidsQuestionKind[] {
  const profile = MISSION_PROFILES[(stageNumber - 1) % MISSION_PROFILES.length];

  // Always start gently with a learn_card introducing today's hero picture!
  // Then weave a rich 24-question mix spanning ALL 11 interactive modes uniquely per stage.
  const coreMix: KidsQuestionKind[] = [
    "listen_pick_pic",
    "listen_pick_pic",
    "listen_pick_pic",
    "pic_pick_word",
    "pic_pick_word",
    "pic_pick_word",
    "learn_card",
    "learn_card",
    "count_pics",
    "count_pics",
    "match_pair",
    "match_pair",
    "shadow_match",
    "shadow_match",
    "odd_one_out",
    "odd_one_out",
    "big_small",
    "pattern_next",
    "pattern_next",
    "missing_letter",
    "memory_flash",
    ...profile.signatureKinds,
  ]; // 21 + 3 = 24

  // Lightly avoid 2 identical question kinds right next to each other
  const shuffled = shuffle(coreMix, rng);
  for (let i = 1; i < shuffled.length; i++) {
    if (shuffled[i] === shuffled[i - 1]) {
      const swapIdx = shuffled.findIndex((k, idx) => idx > i && k !== shuffled[i - 1]);
      if (swapIdx !== -1) {
        [shuffled[i], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[i]];
      }
    }
  }

  return ["learn_card", ...shuffled.slice(0, KIDS_QUESTIONS_PER_STAGE - 1)];
}

function buildMissingLetterQuestion(
  entry: KidsLexiconEntry,
  langCode: string,
  questionId: string,
  qNumber: number,
  worldId: KidsWorldId,
  rng: () => number,
): KidsQuestion | null {
  const word = pickWordForLang(entry, langCode).trim();
  const chars = Array.from(word);
  // Find valid letter positions (skip spaces, punctuation, hyphens)
  const letterIndices = chars
    .map((ch, idx) => ({ ch, idx }))
    .filter(({ ch }) => /[\p{L}]/u.test(ch));

  if (letterIndices.length < 2) {
    return null; // Gracefully fall back for single-glyph words (e.g. 猫)
  }

  const chosen = letterIndices[Math.floor(rng() * letterIndices.length)];
  const targetChar = chosen.ch;
  const maskedChars = [...chars];
  maskedChars[chosen.idx] = "_";
  const maskedWord = maskedChars.join("");

  // Gather distinct distractor characters from the SAME language alphabet!
  const alphabetChars = Array.from(
    new Set(
      KIDS_LEXICON.flatMap((item) => Array.from(pickWordForLang(item, langCode)))
        .filter((ch) => /[\p{L}]/u.test(ch) && ch.toLowerCase() !== targetChar.toLowerCase()),
    ),
  );
  const distractors = shuffle(alphabetChars, rng).slice(0, 3);
  if (distractors.length < 3) return null;

  const isUpper = targetChar === targetChar.toUpperCase() && targetChar !== targetChar.toLowerCase();
  const normalizedTarget = isUpper ? targetChar.toUpperCase() : targetChar.toLowerCase();

  const optionChars = shuffle(
    [
      normalizedTarget,
      ...distractors.map((d) => (isUpper ? d.toUpperCase() : d.toLowerCase())),
    ],
    rng,
  );

  // Deduplicate if upper/lower collapsed two options
  if (new Set(optionChars).size < 4) return null;

  const options: KidsOption[] = optionChars.map((ch, i) => ({
    id: `ch-${i}-${ch}`,
    artId: entry.artId,
    word: ch,
    labelAr: ch,
    accentHex: entry.accentHex,
  }));
  const correctOpt = options.find((o) => o.word === normalizedTarget);
  if (!correctOpt) return null;

  // Give world-colored gentle hint
  void worldId;

  return {
    id: questionId,
    number: qNumber,
    kind: "missing_letter",
    promptAr: "أكمل الحرف الناقص!",
    target: toItemCard(entry, langCode),
    options,
    maskedWord,
    missingIndex: chosen.idx,
    correctId: correctOpt.id,
  };
}

export function getKidsWorldById(worldId: KidsWorldId): KidsWorldSpec {
  return KIDS_WORLDS.find((w) => w.id === worldId) ?? KIDS_WORLDS[0];
}

export function getKidsWorldForStage(stageNumber: number): KidsWorldSpec {
  const safe = Math.max(1, Math.min(KIDS_PATH_TOTAL_STAGES, Math.floor(stageNumber)));
  return (
    KIDS_WORLDS.find((w) => safe >= w.startStage && safe <= w.endStage) ??
    KIDS_WORLDS[0]
  );
}

let cachedSummaries: KidsStageSummary[] | null = null;

export function getKidsStageSummaries(): KidsStageSummary[] {
  if (cachedSummaries) return cachedSummaries;
  const list: KidsStageSummary[] = [];

  for (let stageNumber = 1; stageNumber <= KIDS_PATH_TOTAL_STAGES; stageNumber++) {
    const world = getKidsWorldForStage(stageNumber);
    const localStage = stageNumber - world.startStage + 1;
    const worldItems = ITEMS_BY_WORLD[world.id];
    const theme = getKidsThemeForStage(stageNumber);
    const profile = MISSION_PROFILES[(stageNumber - 1) % MISSION_PROFILES.length];

    // Use coprime strides so hero + secondary pair never repeat identically!
    const hero = worldItems[((localStage - 1) * 3) % worldItems.length];
    const secondaryPool = KIDS_LEXICON.filter((e) => e.artId !== hero.artId);
    const secondary = secondaryPool[(stageNumber * 11) % secondaryPool.length];

    const titleAr =
      localStage === 50
        ? `مهرجان التخرج · ${hero.ar}`
        : localStage % 10 === 0
          ? `تاج الأبطال · ${hero.ar}`
          : `${profile.titlePrefixAr} ${hero.ar}`;

    list.push({
      stageNumber,
      worldId: world.id,
      worldIndex: world.index,
      titleAr,
      missionLabelAr: profile.labelAr,
      heroArtId: hero.artId,
      heroWordAr: hero.ar,
      secondaryArtId: secondary.artId,
      themeId: theme.id,
    });
  }
  cachedSummaries = list;
  return list;
}

export function buildKidsStage(langCode: string, stageNumber: number): KidsStageBundle {
  const safeStage = Math.max(1, Math.min(KIDS_PATH_TOTAL_STAGES, Math.floor(stageNumber)));
  const summaries = getKidsStageSummaries();
  const summary = summaries[safeStage - 1];
  const world = getKidsWorldForStage(safeStage);
  const theme = getKidsThemeById(summary.themeId);
  const safeLang = (langCode || "en").trim().toLowerCase() || "en";
  const flagship = getFlagshipExamForLanguage(safeLang);
  const ttsLang = flagship?.ttsLang || safeLang;

  const rng = createRng(hashString(`kids-v2:${safeLang}:${safeStage}`));
  const worldItems = ITEMS_BY_WORLD[world.id];
  const otherItems = KIDS_LEXICON.filter((e) => e.world !== world.id);

  // Rich blended pool: prioritizes this world's pictures + sprinkles fresh items from ALL 107 pictures!
  const heroEntry =
    KIDS_LEXICON.find((e) => e.artId === summary.heroArtId) ?? worldItems[0];
  const secondaryEntry =
    KIDS_LEXICON.find((e) => e.artId === summary.secondaryArtId) ??
    worldItems[(worldItems.length > 1 ? 1 : 0)];

  const blendedPool = [
    heroEntry,
    secondaryEntry,
    ...shuffle(
      worldItems.filter((e) => e.artId !== heroEntry.artId && e.artId !== secondaryEntry.artId),
      rng,
    ),
    ...shuffle(
      otherItems.filter((e) => e.artId !== heroEntry.artId && e.artId !== secondaryEntry.artId),
      rng,
    ),
  ];

  // Track recent items so NO two consecutive questions repeat the exact same picture!
  let poolCursor = 0;
  let lastArtId = "";
  const takeNextItem = (): KidsLexiconEntry => {
    for (let tries = 0; tries < 20; tries++) {
      const candidate = blendedPool[poolCursor % blendedPool.length];
      poolCursor += 1;
      if (candidate.artId !== lastArtId) {
        lastArtId = candidate.artId;
        return candidate;
      }
    }
    const fallback = blendedPool[poolCursor % blendedPool.length];
    poolCursor += 1;
    lastArtId = fallback.artId;
    return fallback;
  };

  const makeChoiceOptions = (
    target: KidsLexiconEntry,
    crossWorld = false,
  ): KidsOption[] => {
    const distractors = pickDistractors(target, target.world, 3, rng, crossWorld);
    return shuffle(
      [toOption(target, safeLang), ...distractors.map((d) => toOption(d, safeLang))],
      rng,
    );
  };

  const plan = buildStageQuestionPlan(safeStage, rng);
  const questions: KidsQuestion[] = [];

  for (let i = 0; i < plan.length; i++) {
    const qNumber = i + 1;
    const qId = `k2-${safeStage}-q${qNumber}`;
    let kind = plan[i];
    const target = i === 0 ? heroEntry : takeNextItem();
    if (i === 0) lastArtId = heroEntry.artId;

    if (kind === "missing_letter") {
      const ml = buildMissingLetterQuestion(target, safeLang, qId, qNumber, world.id, rng);
      if (ml) {
        questions.push(ml);
        continue;
      }
      kind = "pic_pick_word";
    }

    switch (kind) {
      case "learn_card":
        questions.push({
          id: qId,
          number: qNumber,
          kind: "learn_card",
          promptAr:
            qNumber === 1
              ? "أهلاً بك! تعرّف على بطل المرحلة"
              : "كلمة جديدة! اضغط على الصورة لسماعها",
          target: toItemCard(target, safeLang),
          options: [],
          correctId: target.artId,
        });
        break;

      case "listen_pick_pic":
        questions.push({
          id: qId,
          number: qNumber,
          kind: "listen_pick_pic",
          promptAr:
            rng() > 0.5
              ? "اسمع الصوت واختر الصورة الصحيحة"
              : "أين الصورة التي نطقنا اسمها؟",
          target: toItemCard(target, safeLang),
          options: makeChoiceOptions(target, rng() > 0.65),
          correctId: target.artId,
        });
        break;

      case "pic_pick_word":
        questions.push({
          id: qId,
          number: qNumber,
          kind: "pic_pick_word",
          promptAr:
            rng() > 0.5 ? "ما اسم هذه الصورة؟" : "اختر الكلمة المناسبة للصورة",
          target: toItemCard(target, safeLang),
          options: makeChoiceOptions(target, rng() > 0.55),
          correctId: target.artId,
        });
        break;

      case "count_pics": {
        const countTarget = 1 + Math.floor(rng() * 8); // 1..8!
        const distractors = shuffle(
          [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => n !== countTarget),
          rng,
        ).slice(0, 3);
        const options: KidsOption[] = shuffle([countTarget, ...distractors], rng).map((num) => ({
          id: `num-${num}`,
          artId: target.artId,
          word: String(num),
          labelAr: NUMBER_WORDS_AR[num] || String(num),
          accentHex: target.accentHex,
        }));
        questions.push({
          id: qId,
          number: qNumber,
          kind: "count_pics",
          promptAr: `كم ${target.ar} ترى في الصورة؟`,
          target: toItemCard(target, safeLang),
          options,
          countTarget,
          correctId: `num-${countTarget}`,
        });
        break;
      }

      case "match_pair":
        questions.push({
          id: qId,
          number: qNumber,
          kind: "match_pair",
          promptAr: "ابحث عن التوأم المطابق للصورة!",
          target: toItemCard(target, safeLang),
          options: makeChoiceOptions(target, rng() > 0.4),
          correctId: target.artId,
        });
        break;

      case "shadow_match":
        questions.push({
          id: qId,
          number: qNumber,
          kind: "shadow_match",
          promptAr: "من صاحب هذا الظل الغامض؟",
          target: toItemCard(target, safeLang),
          options: makeChoiceOptions(target, rng() > 0.5),
          correctId: target.artId,
        });
        break;

      case "odd_one_out": {
        // Pick 3 items from one world (majority) + 1 intruder from a different world!
        const majorityWorld = target.world;
        const majorityItems = shuffle(
          ITEMS_BY_WORLD[majorityWorld].filter((e) => e.artId !== target.artId),
          rng,
        ).slice(0, 2);
        const group = [target, ...majorityItems];
        const intruderPool = KIDS_LEXICON.filter((e) => e.world !== majorityWorld);
        const intruder = intruderPool[Math.floor(rng() * intruderPool.length)];
        const options = shuffle([...group, intruder], rng).map((e) => toOption(e, safeLang));
        questions.push({
          id: qId,
          number: qNumber,
          kind: "odd_one_out",
          promptAr: `أي صورة مختلفة عن مجموعة ${WORLD_CATEGORY_AR[majorityWorld]}؟`,
          target: toItemCard(intruder, safeLang),
          options,
          oddCategoryLabelAr: WORLD_CATEGORY_AR[majorityWorld],
          correctId: intruder.artId,
        });
        break;
      }

      case "big_small": {
        const mode: "bigger" | "smaller" = rng() > 0.5 ? "bigger" : "smaller";
        const other = pickDistractors(target, target.world, 1, rng, true)[0];
        const targetScale = mode === "bigger" ? 1.24 : 0.62;
        const otherScale = mode === "bigger" ? 0.62 : 1.24;
        const options = shuffle(
          [toOption(target, safeLang, targetScale), toOption(other, safeLang, otherScale)],
          rng,
        );
        questions.push({
          id: qId,
          number: qNumber,
          kind: "big_small",
          promptAr: mode === "bigger" ? "اضغط على الصورة الأكبر!" : "اضغط على الصورة الأصغر!",
          target: toItemCard(target, safeLang),
          options,
          comparisonMode: mode,
          correctId: target.artId,
        });
        break;
      }

      case "pattern_next": {
        const second = pickDistractors(target, target.world, 1, rng, true)[0];
        const style = Math.floor(rng() * 3);
        let patternEntries: KidsLexiconEntry[];
        let answerEntry: KidsLexiconEntry;
        if (style === 0) {
          // A B A B -> A
          patternEntries = [target, second, target, second];
          answerEntry = target;
        } else if (style === 1) {
          // A A B A A -> B
          patternEntries = [target, target, second, target, target];
          answerEntry = second;
        } else {
          // A B B A -> B
          patternEntries = [target, second, second, target];
          answerEntry = second;
        }
        questions.push({
          id: qId,
          number: qNumber,
          kind: "pattern_next",
          promptAr: "أكمل النمط! أي صورة تأتي بعد ذلك؟",
          target: toItemCard(answerEntry, safeLang),
          patternItems: patternEntries.map((e) => toItemCard(e, safeLang)),
          options: makeChoiceOptions(answerEntry, true),
          correctId: answerEntry.artId,
        });
        break;
      }

      case "memory_flash":
        questions.push({
          id: qId,
          number: qNumber,
          kind: "memory_flash",
          promptAr: "احفظ الصورة جيداً ثم اعثر عليها!",
          target: toItemCard(target, safeLang),
          options: makeChoiceOptions(target, rng() > 0.4),
          correctId: target.artId,
        });
        break;
    }
  }

  return {
    ...summary,
    lang: safeLang,
    ttsLang,
    world,
    theme,
    questions,
  };
}

export function getKidsStagesForWorld(worldId: KidsWorldId): KidsStageSummary[] {
  return getKidsStageSummaries().filter((s) => s.worldId === worldId);
}
