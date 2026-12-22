import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { pinyin } from "pinyin-pro";
import { toRomaji } from "wanakana";
import { isLatinPhoneticLang, localizeClientPhonetic } from "./latinPhoneticRules";
import {
  FA_ALPHABET_BOARD,
  FA_BEGINNER_WORD_BANK,
  FA_LEVEL_ZERO_LESSONS,
  JA_ALPHABET_BOARD,
  JA_BEGINNER_WORD_BANK,
  JA_LEVEL_ZERO_LESSONS,
  getWordCategoriesForLang,
} from "./levelZeroFaJa";
import {
  FR_ALPHABET_BOARD,
  FR_BEGINNER_WORD_BANK,
  FR_LEVEL_ZERO_LESSONS,
  KO_ALPHABET_BOARD,
  KO_BEGINNER_WORD_BANK,
  KO_LEVEL_ZERO_LESSONS,
  ZH_ALPHABET_BOARD,
  ZH_BEGINNER_WORD_BANK,
  ZH_LEVEL_ZERO_LESSONS,
  getZhKoFrWordCategories,
} from "./levelZeroZhKoFr";
import {
  DE_ALPHABET_BOARD,
  DE_BEGINNER_WORD_BANK,
  DE_LEVEL_ZERO_LESSONS,
  ES_ALPHABET_BOARD,
  ES_BEGINNER_WORD_BANK,
  ES_LEVEL_ZERO_LESSONS,
  IT_ALPHABET_BOARD,
  IT_BEGINNER_WORD_BANK,
  IT_LEVEL_ZERO_LESSONS,
  RU_ALPHABET_BOARD,
  RU_BEGINNER_WORD_BANK,
  RU_LEVEL_ZERO_LESSONS,
  TR_ALPHABET_BOARD,
  TR_BEGINNER_WORD_BANK,
  TR_LEVEL_ZERO_LESSONS,
  getEsRuDeTrItWordCategories,
} from "./levelZeroEsRuDeTrIt";
import {
  ID_ALPHABET_BOARD,
  ID_BEGINNER_WORD_BANK,
  ID_LEVEL_ZERO_LESSONS,
  PT_ALPHABET_BOARD,
  PT_BEGINNER_WORD_BANK,
  PT_LEVEL_ZERO_LESSONS,
  SW_ALPHABET_BOARD,
  SW_BEGINNER_WORD_BANK,
  SW_LEVEL_ZERO_LESSONS,
  TL_ALPHABET_BOARD,
  TL_BEGINNER_WORD_BANK,
  TL_LEVEL_ZERO_LESSONS,
  VI_ALPHABET_BOARD,
  VI_BEGINNER_WORD_BANK,
  VI_LEVEL_ZERO_LESSONS,
  EXTRA_WORD_CATEGORY_INFO,
  getExtraWordCategories,
} from "./levelZeroExtra1";
import {
  EL_ALPHABET_BOARD,
  EL_BEGINNER_WORD_BANK,
  EL_LEVEL_ZERO_LESSONS,
  NL_ALPHABET_BOARD,
  NL_BEGINNER_WORD_BANK,
  NL_LEVEL_ZERO_LESSONS,
  PL_ALPHABET_BOARD,
  PL_BEGINNER_WORD_BANK,
  PL_LEVEL_ZERO_LESSONS,
  RO_ALPHABET_BOARD,
  RO_BEGINNER_WORD_BANK,
  RO_LEVEL_ZERO_LESSONS,
  SV_ALPHABET_BOARD,
  SV_BEGINNER_WORD_BANK,
  SV_LEVEL_ZERO_LESSONS,
} from "./levelZeroExtra2";
import {
  BN_ALPHABET_BOARD,
  BN_BEGINNER_WORD_BANK,
  BN_LEVEL_ZERO_LESSONS,
  HI_ALPHABET_BOARD,
  HI_BEGINNER_WORD_BANK,
  HI_LEVEL_ZERO_LESSONS,
  TH_ALPHABET_BOARD,
  TH_BEGINNER_WORD_BANK,
  TH_LEVEL_ZERO_LESSONS,
  UK_ALPHABET_BOARD,
  UK_BEGINNER_WORD_BANK,
  UK_LEVEL_ZERO_LESSONS,
  UR_ALPHABET_BOARD,
  UR_BEGINNER_WORD_BANK,
  UR_LEVEL_ZERO_LESSONS,
} from "./levelZeroExtra3";
import {
  CS_ALPHABET_BOARD,
  CS_BEGINNER_WORD_BANK,
  CS_LEVEL_ZERO_LESSONS,
  DA_ALPHABET_BOARD,
  DA_BEGINNER_WORD_BANK,
  DA_LEVEL_ZERO_LESSONS,
  FI_ALPHABET_BOARD,
  FI_BEGINNER_WORD_BANK,
  FI_LEVEL_ZERO_LESSONS,
  MS_ALPHABET_BOARD,
  MS_BEGINNER_WORD_BANK,
  MS_LEVEL_ZERO_LESSONS,
  NO_ALPHABET_BOARD,
  NO_BEGINNER_WORD_BANK,
  NO_LEVEL_ZERO_LESSONS,
} from "./levelZeroExtra4";
import {
  AZ_ALPHABET_BOARD,
  AZ_BEGINNER_WORD_BANK,
  AZ_LEVEL_ZERO_LESSONS,
  HU_ALPHABET_BOARD,
  HU_BEGINNER_WORD_BANK,
  HU_LEVEL_ZERO_LESSONS,
  KK_ALPHABET_BOARD,
  KK_BEGINNER_WORD_BANK,
  KK_LEVEL_ZERO_LESSONS,
  UZ_ALPHABET_BOARD,
  UZ_BEGINNER_WORD_BANK,
  UZ_LEVEL_ZERO_LESSONS,
} from "./levelZeroExtra5";
import {
  AM_ALPHABET_BOARD,
  AM_BEGINNER_WORD_BANK,
  AM_LEVEL_ZERO_LESSONS,
  MR_ALPHABET_BOARD,
  MR_BEGINNER_WORD_BANK,
  MR_LEVEL_ZERO_LESSONS,
  PS_ALPHABET_BOARD,
  PS_BEGINNER_WORD_BANK,
  PS_LEVEL_ZERO_LESSONS,
  TA_ALPHABET_BOARD,
  TA_BEGINNER_WORD_BANK,
  TA_LEVEL_ZERO_LESSONS,
} from "./levelZeroExtra6";
import {
  AF_ALPHABET_BOARD,
  AF_BEGINNER_WORD_BANK,
  AF_LEVEL_ZERO_LESSONS,
  NE_ALPHABET_BOARD,
  NE_BEGINNER_WORD_BANK,
  NE_LEVEL_ZERO_LESSONS,
  SO_ALPHABET_BOARD,
  SO_BEGINNER_WORD_BANK,
  SO_LEVEL_ZERO_LESSONS,
  TE_ALPHABET_BOARD,
  TE_BEGINNER_WORD_BANK,
  TE_LEVEL_ZERO_LESSONS,
  ZU_ALPHABET_BOARD,
  ZU_BEGINNER_WORD_BANK,
  ZU_LEVEL_ZERO_LESSONS,
} from "./levelZeroExtra7";
import {
  BG_ALPHABET_BOARD,
  BG_BEGINNER_WORD_BANK,
  BG_LEVEL_ZERO_LESSONS,
  KA_ALPHABET_BOARD,
  KA_BEGINNER_WORD_BANK,
  KA_LEVEL_ZERO_LESSONS,
  SK_ALPHABET_BOARD,
  SK_BEGINNER_WORD_BANK,
  SK_LEVEL_ZERO_LESSONS,
  SQ_ALPHABET_BOARD,
  SQ_BEGINNER_WORD_BANK,
  SQ_LEVEL_ZERO_LESSONS,
  SR_ALPHABET_BOARD,
  SR_BEGINNER_WORD_BANK,
  SR_LEVEL_ZERO_LESSONS,
} from "./levelZeroExtra8";
import {
  AR_ALPHABET_BOARD,
  AR_BEGINNER_WORD_BANK,
  AR_LEVEL_ZERO_LESSONS,
  GU_ALPHABET_BOARD,
  GU_BEGINNER_WORD_BANK,
  GU_LEVEL_ZERO_LESSONS,
  KN_ALPHABET_BOARD,
  KN_BEGINNER_WORD_BANK,
  KN_LEVEL_ZERO_LESSONS,
  PCM_ALPHABET_BOARD,
  PCM_BEGINNER_WORD_BANK,
  PCM_LEVEL_ZERO_LESSONS,
  YUE_ALPHABET_BOARD,
  YUE_BEGINNER_WORD_BANK,
  YUE_LEVEL_ZERO_LESSONS,
} from "./levelZeroExtra9";
import {
  HR_ALPHABET_BOARD,
  HR_BEGINNER_WORD_BANK,
  HR_LEVEL_ZERO_LESSONS,
  KM_ALPHABET_BOARD,
  KM_BEGINNER_WORD_BANK,
  KM_LEVEL_ZERO_LESSONS,
  ML_ALPHABET_BOARD,
  ML_BEGINNER_WORD_BANK,
  ML_LEVEL_ZERO_LESSONS,
  MY_ALPHABET_BOARD,
  MY_BEGINNER_WORD_BANK,
  MY_LEVEL_ZERO_LESSONS,
  SI_ALPHABET_BOARD,
  SI_BEGINNER_WORD_BANK,
  SI_LEVEL_ZERO_LESSONS,
} from "./levelZeroExtra10";
import {
  localizeAlphabetBoard as localizeAlphabetBritish,
  localizeBeginnerWordBank as localizeBeginnerWordBankBritish,
  localizeLevelZeroLessons as localizeLevelZeroLessonsBritish,
} from "./britishClient";
import {
  ALPHABET_BOARD,
  BEGINNER_WORD_BANK,
  BEGINNER_WORD_CATEGORIES,
  LEVEL_ZERO_LESSONS,
  type AlphabetEntry,
  type BeginnerWord,
  type LevelZeroLesson,
  type WordCategoryMeta,
} from "./levelZeroData";

export { getWordCategoriesForLang };

const EXTRA_BOARDS: Record<string, AlphabetEntry[]> = {
  fa: FA_ALPHABET_BOARD,
  ja: JA_ALPHABET_BOARD,
  zh: ZH_ALPHABET_BOARD,
  ko: KO_ALPHABET_BOARD,
  fr: FR_ALPHABET_BOARD,
  es: ES_ALPHABET_BOARD,
  ru: RU_ALPHABET_BOARD,
  de: DE_ALPHABET_BOARD,
  tr: TR_ALPHABET_BOARD,
  it: IT_ALPHABET_BOARD,
  pt: PT_ALPHABET_BOARD,
  id: ID_ALPHABET_BOARD,
  vi: VI_ALPHABET_BOARD,
  sw: SW_ALPHABET_BOARD,
  tl: TL_ALPHABET_BOARD,
  nl: NL_ALPHABET_BOARD,
  sv: SV_ALPHABET_BOARD,
  pl: PL_ALPHABET_BOARD,
  ro: RO_ALPHABET_BOARD,
  el: EL_ALPHABET_BOARD,
  uk: UK_ALPHABET_BOARD,
  ur: UR_ALPHABET_BOARD,
  hi: HI_ALPHABET_BOARD,
  bn: BN_ALPHABET_BOARD,
  th: TH_ALPHABET_BOARD,
  ms: MS_ALPHABET_BOARD,
  no: NO_ALPHABET_BOARD,
  da: DA_ALPHABET_BOARD,
  fi: FI_ALPHABET_BOARD,
  cs: CS_ALPHABET_BOARD,
  hu: HU_ALPHABET_BOARD,
  az: AZ_ALPHABET_BOARD,
  uz: UZ_ALPHABET_BOARD,
  kk: KK_ALPHABET_BOARD,
  ps: PS_ALPHABET_BOARD,
  am: AM_ALPHABET_BOARD,
  ta: TA_ALPHABET_BOARD,
  mr: MR_ALPHABET_BOARD,
  te: TE_ALPHABET_BOARD,
  ne: NE_ALPHABET_BOARD,
  zu: ZU_ALPHABET_BOARD,
  so: SO_ALPHABET_BOARD,
  af: AF_ALPHABET_BOARD,
  sr: SR_ALPHABET_BOARD,
  bg: BG_ALPHABET_BOARD,
  sq: SQ_ALPHABET_BOARD,
  sk: SK_ALPHABET_BOARD,
  ka: KA_ALPHABET_BOARD,
  ar: AR_ALPHABET_BOARD,
  pcm: PCM_ALPHABET_BOARD,
  yue: YUE_ALPHABET_BOARD,
  gu: GU_ALPHABET_BOARD,
  kn: KN_ALPHABET_BOARD,
  my: MY_ALPHABET_BOARD,
  ml: ML_ALPHABET_BOARD,
  km: KM_ALPHABET_BOARD,
  si: SI_ALPHABET_BOARD,
  hr: HR_ALPHABET_BOARD,
};

const EXTRA_WORD_BANKS: Record<string, BeginnerWord[]> = {
  fa: FA_BEGINNER_WORD_BANK,
  ja: JA_BEGINNER_WORD_BANK,
  zh: ZH_BEGINNER_WORD_BANK,
  ko: KO_BEGINNER_WORD_BANK,
  fr: FR_BEGINNER_WORD_BANK,
  es: ES_BEGINNER_WORD_BANK,
  ru: RU_BEGINNER_WORD_BANK,
  de: DE_BEGINNER_WORD_BANK,
  tr: TR_BEGINNER_WORD_BANK,
  it: IT_BEGINNER_WORD_BANK,
  pt: PT_BEGINNER_WORD_BANK,
  id: ID_BEGINNER_WORD_BANK,
  vi: VI_BEGINNER_WORD_BANK,
  sw: SW_BEGINNER_WORD_BANK,
  tl: TL_BEGINNER_WORD_BANK,
  nl: NL_BEGINNER_WORD_BANK,
  sv: SV_BEGINNER_WORD_BANK,
  pl: PL_BEGINNER_WORD_BANK,
  ro: RO_BEGINNER_WORD_BANK,
  el: EL_BEGINNER_WORD_BANK,
  uk: UK_BEGINNER_WORD_BANK,
  ur: UR_BEGINNER_WORD_BANK,
  hi: HI_BEGINNER_WORD_BANK,
  bn: BN_BEGINNER_WORD_BANK,
  th: TH_BEGINNER_WORD_BANK,
  ms: MS_BEGINNER_WORD_BANK,
  no: NO_BEGINNER_WORD_BANK,
  da: DA_BEGINNER_WORD_BANK,
  fi: FI_BEGINNER_WORD_BANK,
  cs: CS_BEGINNER_WORD_BANK,
  hu: HU_BEGINNER_WORD_BANK,
  az: AZ_BEGINNER_WORD_BANK,
  uz: UZ_BEGINNER_WORD_BANK,
  kk: KK_BEGINNER_WORD_BANK,
  ps: PS_BEGINNER_WORD_BANK,
  am: AM_BEGINNER_WORD_BANK,
  ta: TA_BEGINNER_WORD_BANK,
  mr: MR_BEGINNER_WORD_BANK,
  te: TE_BEGINNER_WORD_BANK,
  ne: NE_BEGINNER_WORD_BANK,
  zu: ZU_BEGINNER_WORD_BANK,
  so: SO_BEGINNER_WORD_BANK,
  af: AF_BEGINNER_WORD_BANK,
  sr: SR_BEGINNER_WORD_BANK,
  bg: BG_BEGINNER_WORD_BANK,
  sq: SQ_BEGINNER_WORD_BANK,
  sk: SK_BEGINNER_WORD_BANK,
  ka: KA_BEGINNER_WORD_BANK,
  ar: AR_BEGINNER_WORD_BANK,
  pcm: PCM_BEGINNER_WORD_BANK,
  yue: YUE_BEGINNER_WORD_BANK,
  gu: GU_BEGINNER_WORD_BANK,
  kn: KN_BEGINNER_WORD_BANK,
  my: MY_BEGINNER_WORD_BANK,
  ml: ML_BEGINNER_WORD_BANK,
  km: KM_BEGINNER_WORD_BANK,
  si: SI_BEGINNER_WORD_BANK,
  hr: HR_BEGINNER_WORD_BANK,
};

const EXTRA_LESSONS: Record<string, LevelZeroLesson[]> = {
  fa: FA_LEVEL_ZERO_LESSONS,
  ja: JA_LEVEL_ZERO_LESSONS,
  zh: ZH_LEVEL_ZERO_LESSONS,
  ko: KO_LEVEL_ZERO_LESSONS,
  fr: FR_LEVEL_ZERO_LESSONS,
  es: ES_LEVEL_ZERO_LESSONS,
  ru: RU_LEVEL_ZERO_LESSONS,
  de: DE_LEVEL_ZERO_LESSONS,
  tr: TR_LEVEL_ZERO_LESSONS,
  it: IT_LEVEL_ZERO_LESSONS,
  pt: PT_LEVEL_ZERO_LESSONS,
  id: ID_LEVEL_ZERO_LESSONS,
  vi: VI_LEVEL_ZERO_LESSONS,
  sw: SW_LEVEL_ZERO_LESSONS,
  tl: TL_LEVEL_ZERO_LESSONS,
  nl: NL_LEVEL_ZERO_LESSONS,
  sv: SV_LEVEL_ZERO_LESSONS,
  pl: PL_LEVEL_ZERO_LESSONS,
  ro: RO_LEVEL_ZERO_LESSONS,
  el: EL_LEVEL_ZERO_LESSONS,
  uk: UK_LEVEL_ZERO_LESSONS,
  ur: UR_LEVEL_ZERO_LESSONS,
  hi: HI_LEVEL_ZERO_LESSONS,
  bn: BN_LEVEL_ZERO_LESSONS,
  th: TH_LEVEL_ZERO_LESSONS,
  ms: MS_LEVEL_ZERO_LESSONS,
  no: NO_LEVEL_ZERO_LESSONS,
  da: DA_LEVEL_ZERO_LESSONS,
  fi: FI_LEVEL_ZERO_LESSONS,
  cs: CS_LEVEL_ZERO_LESSONS,
  hu: HU_LEVEL_ZERO_LESSONS,
  az: AZ_LEVEL_ZERO_LESSONS,
  uz: UZ_LEVEL_ZERO_LESSONS,
  kk: KK_LEVEL_ZERO_LESSONS,
  ps: PS_LEVEL_ZERO_LESSONS,
  am: AM_LEVEL_ZERO_LESSONS,
  ta: TA_LEVEL_ZERO_LESSONS,
  mr: MR_LEVEL_ZERO_LESSONS,
  te: TE_LEVEL_ZERO_LESSONS,
  ne: NE_LEVEL_ZERO_LESSONS,
  zu: ZU_LEVEL_ZERO_LESSONS,
  so: SO_LEVEL_ZERO_LESSONS,
  af: AF_LEVEL_ZERO_LESSONS,
  sr: SR_LEVEL_ZERO_LESSONS,
  bg: BG_LEVEL_ZERO_LESSONS,
  sq: SQ_LEVEL_ZERO_LESSONS,
  sk: SK_LEVEL_ZERO_LESSONS,
  ka: KA_LEVEL_ZERO_LESSONS,
  ar: AR_LEVEL_ZERO_LESSONS,
  pcm: PCM_LEVEL_ZERO_LESSONS,
  yue: YUE_LEVEL_ZERO_LESSONS,
  gu: GU_LEVEL_ZERO_LESSONS,
  kn: KN_LEVEL_ZERO_LESSONS,
  my: MY_LEVEL_ZERO_LESSONS,
  ml: ML_LEVEL_ZERO_LESSONS,
  km: KM_LEVEL_ZERO_LESSONS,
  si: SI_LEVEL_ZERO_LESSONS,
  hr: HR_LEVEL_ZERO_LESSONS,
};

const CLIENT_PHON_OPTS = {
  zhPinyin: (t: string) => pinyin(t, { toneType: "symbol" }),
  jaRomaji: (t: string) => toRomaji(t),
};

function enforceLatinBoard(board: AlphabetEntry[], lang: string): AlphabetEntry[] {
  if (!isLatinPhoneticLang(lang)) return board;
  return board.map((entry) => ({
    ...entry,
    soundAr: localizeClientPhonetic(
      entry.soundAr,
      entry.words?.[0]?.en ? entry.upper : entry.lower || entry.upper,
      lang,
      CLIENT_PHON_OPTS,
    ),
    words: entry.words.map((w) => ({
      ...w,
      phonetic: localizeClientPhonetic(w.phonetic, w.en, lang, CLIENT_PHON_OPTS),
    })),
  }));
}

export function localizeAlphabetBoard(
  board: AlphabetEntry[],
  lang: string,
): AlphabetEntry[] {
  const base = lang === "en-gb" ? localizeAlphabetBritish(board, lang) : EXTRA_BOARDS[lang] ?? board;
  return enforceLatinBoard(base, lang);
}

export function localizeBeginnerWordBank(
  bank: BeginnerWord[],
  lang: string,
): BeginnerWord[] {
  const base =
    lang === "en-gb"
      ? localizeBeginnerWordBankBritish(bank, lang)
      : EXTRA_WORD_BANKS[lang] ?? bank;
  if (!isLatinPhoneticLang(lang)) return base;
  return base.map((w) => ({
    ...w,
    phonetic: localizeClientPhonetic(w.phonetic, w.en, lang, CLIENT_PHON_OPTS),
  }));
}

export function localizeLevelZeroLessons(
  lessons: LevelZeroLesson[],
  lang: string,
): LevelZeroLesson[] {
  const base =
    lang === "en-gb"
      ? localizeLevelZeroLessonsBritish(lessons, lang)
      : EXTRA_LESSONS[lang] ?? lessons;
  if (!isLatinPhoneticLang(lang)) return base;
  return base.map((lesson) => ({
    ...lesson,
    items: lesson.items.map((item) => ({
      ...item,
      arabicPhonetic: localizeClientPhonetic(
        item.arabicPhonetic,
        item.kind === "letter" ? item.letterSpeech || item.speechText : item.speechText,
        lang,
        CLIENT_PHON_OPTS,
      ),
      extraWords: item.extraWords?.map((ew) => ({
        ...ew,
        phonetic: localizeClientPhonetic(ew.phonetic, ew.en, lang, CLIENT_PHON_OPTS),
      })),
    })),
  }));
}

export function getLocalizedWordCategories(
  baseCategories: WordCategoryMeta[],
  lang: string,
): WordCategoryMeta[] {
  if (lang === "zh" || lang === "ko" || lang === "fr") {
    return getZhKoFrWordCategories(lang, baseCategories);
  }
  if (lang === "es" || lang === "ru" || lang === "de" || lang === "tr" || lang === "it") {
    return getEsRuDeTrItWordCategories(lang, baseCategories);
  }
  if (lang in EXTRA_WORD_CATEGORY_INFO) {
    return getExtraWordCategories(lang, baseCategories);
  }
  return getWordCategoriesForLang(lang, baseCategories);
}

interface LocalizedLevelZeroPayload {
  categories?: WordCategoryMeta[];
  alphabet?: AlphabetEntry[];
  words?: BeginnerWord[];
  lessons?: LevelZeroLesson[];
}

async function fetchLocalizedLevelZero(
  lang: string,
  uiLang: string,
  cacheTag: string,
  data: LocalizedLevelZeroPayload,
): Promise<LocalizedLevelZeroPayload> {
  const res = await fetch("/api/level-zero/localize", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-UI-Lang": uiLang },
    body: JSON.stringify({ lang, uiLang, cacheTag, data }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = (await res.json()) as { data?: LocalizedLevelZeroPayload };
  return json.data ?? data;
}

export function useLocalizedLevelZeroData(lang: string, uiLang: string) {
  const cleanUi = (uiLang || "ar").trim().toLowerCase() || "ar";
  const baseAlphabet = useMemo(() => localizeAlphabetBoard(ALPHABET_BOARD, lang), [lang]);
  const baseWords = useMemo(() => localizeBeginnerWordBank(BEGINNER_WORD_BANK, lang), [lang]);
  const baseLessons = useMemo(() => localizeLevelZeroLessons(LEVEL_ZERO_LESSONS, lang), [lang]);
  const baseCategories = useMemo(
    () => getLocalizedWordCategories(BEGINNER_WORD_CATEGORIES, lang),
    [lang],
  );

  const needsUiTranslation =
    cleanUi !== "ar" || lang === "ar" || lang === "az" || lang === "pcm";
  const query = useQuery({
    queryKey: ["level-zero-localized", lang, cleanUi, "full"],
    queryFn: () =>
      fetchLocalizedLevelZero(lang, cleanUi, "full", {
        categories: baseCategories,
        alphabet: baseAlphabet,
        words: baseWords,
        lessons: baseLessons,
      }),
    enabled: needsUiTranslation,
    staleTime: Infinity,
    gcTime: 3600000,
  });

  if (!needsUiTranslation) {
    return {
      alphabet: baseAlphabet,
      words: baseWords,
      lessons: baseLessons,
      categories: baseCategories,
      isLocalizing: false,
    };
  }

  return {
    alphabet: query.data?.alphabet ?? baseAlphabet,
    words: query.data?.words ?? baseWords,
    lessons: query.data?.lessons ?? baseLessons,
    categories: query.data?.categories ?? baseCategories,
    isLocalizing: query.isPending && !query.data,
  };
}

export function useLocalizedLevelZeroLesson(
  lang: string,
  lessonId: string,
  uiLang: string,
) {
  const cleanUi = (uiLang || "ar").trim().toLowerCase() || "ar";
  const baseLessons = useMemo(() => localizeLevelZeroLessons(LEVEL_ZERO_LESSONS, lang), [lang]);
  const baseLesson = useMemo(
    () => baseLessons.find((l) => l.id === lessonId),
    [baseLessons, lessonId],
  );
  const baseNextLesson = useMemo(
    () => (baseLesson ? baseLessons.find((l) => l.number === baseLesson.number + 1) : undefined),
    [baseLesson, baseLessons],
  );

  const needsUiTranslation =
    (cleanUi !== "ar" || lang === "ar" || lang === "az" || lang === "pcm") &&
    Boolean(baseLesson);
  const query = useQuery({
    queryKey: ["level-zero-localized-lesson", lang, cleanUi, lessonId],
    queryFn: () => {
      const subset: LevelZeroLesson[] = [];
      if (baseLesson) subset.push(baseLesson);
      if (baseNextLesson) subset.push(baseNextLesson);
      return fetchLocalizedLevelZero(lang, cleanUi, `lesson-${lessonId}`, {
        lessons: subset,
      });
    },
    enabled: needsUiTranslation,
    staleTime: Infinity,
    gcTime: 3600000,
  });

  if (!needsUiTranslation || !baseLesson) {
    return {
      lesson: baseLesson,
      nextLesson: baseNextLesson,
      totalLessons: baseLessons.length,
      isLocalizing: false,
    };
  }

  const localizedList = query.data?.lessons ?? [];
  const locLesson = localizedList.find((l) => l.id === lessonId) ?? baseLesson;
  const locNext = baseNextLesson
    ? localizedList.find((l) => l.id === baseNextLesson.id) ?? baseNextLesson
    : undefined;

  return {
    lesson: locLesson,
    nextLesson: locNext,
    totalLessons: baseLessons.length,
    isLocalizing: query.isPending && !query.data,
  };
}
