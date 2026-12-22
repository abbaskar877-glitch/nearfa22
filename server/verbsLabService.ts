import { isBritishLang } from "./britishEnglish.ts";
import { LANG_NAME_AR, isTargetForeignLang, normalizeTargetLang, translateUniqueStrings, type SupportedForeignLang } from "./targetLangService.ts";
import { getNativeForeignVerbsLab } from "./verbsLabForeignData.ts";
import {
  ENGLISH_CONFUSING_PAIRS,
  ENGLISH_EXPRESSION_ROOTS,
  ENGLISH_IRREGULAR_VERBS,
  ENGLISH_PATTERN_FILTERS,
  ENGLISH_PHRASAL_VERBS,
  ENGLISH_TENSE_QUIZ,
  UNIVERSAL_CORE_VERBS,
  type LanguageVerbsLabPayload,
  type PhrasalOrExpressionItem,
  type TenseCard,
  type VerbEntry,
} from "./verbsLabMasterData.ts";

const verbsLabCache = new Map<string, LanguageVerbsLabPayload>();

function toBritishIrregularForms(verbs: VerbEntry[]): VerbEntry[] {
  const ukPreferred: Record<string, { v2: string; v3: string }> = {
    burn: { v2: "burnt / burned", v3: "burnt / burned" },
    dream: { v2: "dreamt / dreamed", v3: "dreamt / dreamed" },
    dwell: { v2: "dwelt / dwelled", v3: "dwelt / dwelled" },
    get: { v2: "got", v3: "got" },
    kneel: { v2: "knelt / kneeled", v3: "knelt / kneeled" },
    lean: { v2: "leant / leaned", v3: "leant / leaned" },
    leap: { v2: "leapt / leaped", v3: "leapt / leaped" },
    learn: { v2: "learnt / learned", v3: "learnt / learned" },
    misspell: { v2: "misspelt / misspelled", v3: "misspelt / misspelled" },
    smell: { v2: "smelt / smelled", v3: "smelt / smelled" },
    spell: { v2: "spelt / spelled", v3: "spelt / spelled" },
    spill: { v2: "spilt / spilled", v3: "spilt / spilled" },
    spoil: { v2: "spoilt / spoiled", v3: "spoilt / spoiled" },
  };
  return verbs.map((v) => {
    const uk = ukPreferred[v.v1];
    return uk ? { ...v, v2: uk.v2, v3: uk.v3 } : v;
  });
}

function buildEnglishPayload(british: boolean): LanguageVerbsLabPayload {
  const verbs = british ? toBritishIrregularForms(ENGLISH_IRREGULAR_VERBS) : ENGLISH_IRREGULAR_VERBS;
  return {
    lang: british ? "en-gb" : "en",
    langNameAr: british ? "الإنجليزية (البريطانية)" : "الإنجليزية",
    systemTitleAr: british
      ? "جميع الأفعال الشاذة والأزمنة (الصيغة البريطانية)"
      : "جميع الأفعال الشاذة والأزمنة الإنجليزية",
    systemSubtitleAr: british
      ? "القائمة الكاملة للأفعال الشاذة (195+ فعلاً) مع تفضيل النهايات البريطانية مثل learnt و burnt و got."
      : "القائمة الكاملة للأفعال الشاذة في الإنجليزية (195+ فعلاً) مرتّبة بأنماط الحفظ الصوتي والأزمنة الـ 12 والأفعال المركّبة.",
    tabLabels: {
      verbs: `الأفعال الشاذة (${verbs.length})`,
      tenses: "الأزمنة الـ 12",
      expressions: `الأفعال المركّبة (${ENGLISH_PHRASAL_VERBS.length})`,
    },
    columns: ["المصدر (V1)", "الماضي (V2)", "التصريف الثالث (V3)"],
    drillConfig: {
      col1Label: "الفعل الأساسي (V1)",
      col2Label: "الماضي البسيط (V2)",
      col3Label: "التصريف الثالث (V3)",
      col2Placeholder: "مثلاً: went",
      col3Placeholder: "مثلاً: gone",
    },
    patternFilters: ENGLISH_PATTERN_FILTERS,
    verbs,
    supportsEnglishInteractive12Tenses: true,
    tenseGroups: [
      { id: "all", label: "الكل (12)" },
      { id: "present", label: "المضارع" },
      { id: "past", label: "الماضي" },
      { id: "future", label: "المستقبل" },
    ],
    tenses: [],
    confusingPairs: ENGLISH_CONFUSING_PAIRS,
    tenseQuiz: ENGLISH_TENSE_QUIZ,
    expressions: ENGLISH_PHRASAL_VERBS,
    expressionRoots: ENGLISH_EXPRESSION_ROOTS,
  };
}

const UNIVERSAL_TENSE_SEEDS = [
  {
    id: "u-pres-habit",
    group: "present" as const,
    nameTarget: "Present Simple",
    nameAr: "المضارع البسيط (العادات والحقائق)",
    whenAr: "للعادات اليومية، الروتين، والحقائق العامة.",
    signals: "always · every day",
    affEn: "I study every day.",
    negEn: "I do not work today.",
    qEn: "Do you speak this language?",
    timeline: "repeat" as const,
  },
  {
    id: "u-pres-now",
    group: "present" as const,
    nameTarget: "Present Continuous",
    nameAr: "المضارع المستمر (يحدث الآن)",
    whenAr: "لوصف فعل يحدث الآن في هذه اللحظة.",
    signals: "now · right now",
    affEn: "I am reading a book right now.",
    negEn: "I am not sleeping now.",
    qEn: "What are you doing right now?",
    timeline: "now-span" as const,
  },
  {
    id: "u-past",
    group: "past" as const,
    nameTarget: "Past Tense",
    nameAr: "الماضي المكتمل",
    whenAr: "لحدث وقع وانتهى في وقت ماضٍ محدد.",
    signals: "yesterday · last week",
    affEn: "Yesterday I went to the market.",
    negEn: "I did not see him yesterday.",
    qEn: "Did you finish your work yesterday?",
    timeline: "past-point" as const,
  },
  {
    id: "u-past-exp",
    group: "past" as const,
    nameTarget: "Experience / Completed",
    nameAr: "الخبرة السابقة / ما تمّ إنجازه",
    whenAr: "لبيان ما سبق أن جرّبته أو أنجزته حتى الآن.",
    signals: "already · before",
    affEn: "I have already finished the lesson.",
    negEn: "I have not eaten yet.",
    qEn: "Have you ever visited here before?",
    timeline: "past-to-now" as const,
  },
  {
    id: "u-future",
    group: "future" as const,
    nameTarget: "Future Plan",
    nameAr: "المستقبل والنية",
    whenAr: "للحديث عن خطط الغد والوعود والتوقعات.",
    signals: "tomorrow · next week",
    affEn: "Tomorrow I will call my friend.",
    negEn: "I will not be late tomorrow.",
    qEn: "Will you come tomorrow?",
    timeline: "future-point" as const,
  },
  {
    id: "u-polite",
    group: "mood" as const,
    nameTarget: "Polite Request & Ability",
    nameAr: "الطلب المهذّب والاستطاعة",
    whenAr: "لطلب المساعدة بلطف أو التعبير عن القدرة والضرورة.",
    signals: "please · can · must",
    affEn: "I can help you with this.",
    negEn: "I cannot stay longer today.",
    qEn: "Could you please speak more slowly?",
    timeline: "future-span" as const,
  },
];

const UNIVERSAL_EXPRESSION_SEEDS = [
  { id: "ux-1", root: "modal", en: "have to", ar: "يجب أن / مضطر إلى", exEn: "I have to leave early today.", exAr: "يجب أن أغادر مبكراً اليوم." },
  { id: "ux-2", root: "modal", en: "want to", ar: "يريد أن", exEn: "I want to learn new words every day.", exAr: "أريد أن أتعلّم كلمات جديدة كل يوم." },
  { id: "ux-3", root: "modal", en: "need to", ar: "يحتاج إلى", exEn: "We need to practice speaking more.", exAr: "نحتاج إلى ممارسة التحدّث أكثر." },
  { id: "ux-4", root: "modal", en: "be able to", ar: "يستطيع أن", exEn: "Soon you will be able to speak fluently.", exAr: "قريباً ستستطيع التحدّث بطلاقة." },
  { id: "ux-5", root: "action", en: "look for", ar: "يبحث عن", exEn: "I am looking for the train station.", exAr: "أنا أبحث عن محطة القطار." },
  { id: "ux-6", root: "action", en: "wait for", ar: "ينتظر", exEn: "Please wait for me five minutes.", exAr: "من فضلك انتظرني خمس دقائق." },
  { id: "ux-7", root: "action", en: "ask for", ar: "يطلب", exEn: "I would like to ask for the menu.", exAr: "أودّ أن أطلب قائمة الطعام." },
  { id: "ux-8", root: "action", en: "pay attention", ar: "ينتبه", exEn: "Please pay attention to the pronunciation.", exAr: "من فضلك انتبه إلى النطق." },
  { id: "ux-9", root: "daily", en: "wake up", ar: "يستيقظ", exEn: "I wake up at seven every morning.", exAr: "أستيقظ الساعة السابعة كل صباح." },
  { id: "ux-10", root: "daily", en: "come back", ar: "يعود / يرجع", exEn: "When will you come back home?", exAr: "متى ستعود إلى المنزل؟" },
  { id: "ux-11", root: "daily", en: "find out", ar: "يكتشف / يعرف", exEn: "Let us find out the exact time.", exAr: "دعنا نعرف الوقت الدقيق." },
  { id: "ux-12", root: "daily", en: "give up", ar: "يستسلم", exEn: "Never give up when learning a language.", exAr: "لا تستسلم أبداً عند تعلّم لغة." },
];

async function buildDynamicForeignVerbsLab(lang: SupportedForeignLang): Promise<LanguageVerbsLabPayload> {
  const langNameAr = LANG_NAME_AR[lang] ?? lang.toUpperCase();

  const inputs: string[] = [];
  for (const v of UNIVERSAL_CORE_VERBS) {
    inputs.push(`to ${v.en}`, `I ${v.en}`, `I ${v.enPast}`, v.ex);
  }
  for (const t of UNIVERSAL_TENSE_SEEDS) {
    inputs.push(t.affEn, t.negEn, t.qEn);
  }
  for (const ex of UNIVERSAL_EXPRESSION_SEEDS) {
    inputs.push(ex.en, ex.exEn);
  }

  const translatedMap = await translateUniqueStrings(inputs, lang, {
    chunkSize: 40,
    concurrency: 6,
  });

  const getTxt = (key: string) => translatedMap.get(key)?.text?.trim() || key;
  const getPron = (key: string) => translatedMap.get(key)?.pron?.trim() || "";

  const verbs: VerbEntry[] = UNIVERSAL_CORE_VERBS.map((v) => {
    const infKey = `to ${v.en}`;
    const presKey = `I ${v.en}`;
    const pastKey = `I ${v.enPast}`;
    const v1 = getTxt(infKey);
    const v2 = getTxt(presKey);
    const v3 = getTxt(pastKey);
    const example = getTxt(v.ex);
    const pron = [getPron(infKey), getPron(presKey), getPron(pastKey)].filter(Boolean).join(" · ");
    return {
      v1,
      v2,
      v3,
      ar: v.ar,
      example,
      pron: pron || undefined,
      core: Boolean(v.core),
      pattern: v.core ? "core" : "daily",
    };
  });

  const tenses: TenseCard[] = UNIVERSAL_TENSE_SEEDS.map((t) => ({
    id: `${lang}-${t.id}`,
    group: t.group,
    nameTarget: t.nameTarget,
    nameAr: t.nameAr,
    whenAr: t.whenAr,
    signals: t.signals,
    affirmative: getTxt(t.affEn),
    negative: getTxt(t.negEn),
    question: getTxt(t.qEn),
    timeline: t.timeline,
  }));

  const expressions: PhrasalOrExpressionItem[] = UNIVERSAL_EXPRESSION_SEEDS.map((ex) => {
    const targetVerb = getTxt(ex.en);
    const targetEx = getTxt(ex.exEn);
    return {
      id: `${lang}-${ex.id}`,
      verb: targetVerb,
      root: ex.root,
      ar: ex.ar,
      cat: ex.root,
      example: targetEx,
      exampleAr: ex.exAr,
      quizBlank: `${ex.exAr} → ___`,
    };
  });

  const tenseQuiz = [
    {
      sentence: `(${tenses[0].nameAr}): ___`,
      options: [tenses[0].affirmative, tenses[2].affirmative, tenses[4].affirmative].filter(Boolean),
      correct: tenses[0].affirmative,
      whyAr: `الجملة الأولى تعبّر عن العادة والحاضر في ${langNameAr}.`,
    },
    {
      sentence: `(${tenses[2].nameAr}): ___`,
      options: [tenses[2].affirmative, tenses[0].affirmative, tenses[4].affirmative].filter(Boolean),
      correct: tenses[2].affirmative,
      whyAr: `هذه الصيغة تُستخدم للحدث الماضي المنتهي في ${langNameAr}.`,
    },
    {
      sentence: `(${tenses[4].nameAr}): ___`,
      options: [tenses[4].affirmative, tenses[2].affirmative, tenses[1].affirmative].filter(Boolean),
      correct: tenses[4].affirmative,
      whyAr: `هذه الصيغة تعبّر عن المستقبل والنية للغد في ${langNameAr}.`,
    },
  ];

  return {
    lang,
    langNameAr,
    systemTitleAr: `مختبر الأفعال والتصريفات في ${langNameAr}`,
    systemSubtitleAr: `أهم ${verbs.length} فعلاً يومياً في ${langNameAr} بصيغ المصدر والحاضر والماضي مع أمثلة منطوقة وتدريب تفاعلي.`,
    tabLabels: {
      verbs: `الأفعال الأساسية (${verbs.length})`,
      tenses: "الأزمنة والصيغ",
      expressions: "التراكيب الفعلية",
    },
    columns: ["المصدر", "الحاضر (أنا)", "الماضي (أنا)"],
    drillConfig: {
      col1Label: "الفعل الأساسي / المصدر",
      col2Label: "الحاضر (أنا ...)",
      col3Label: "الماضي (أنا ...)",
      col2Placeholder: "اكتب صيغة الحاضر...",
      col3Placeholder: "اكتب صيغة الماضي...",
    },
    patternFilters: [
      { id: "all", label: "الكل" },
      { id: "core", label: "الأهم يومياً" },
      { id: "daily", label: "أفعال حياتية" },
      { id: "todo", label: "قيد التدريب" },
      { id: "done", label: "متقَنة ✓" },
    ],
    verbs,
    tenseGroups: [
      { id: "all", label: `الكل (${tenses.length})` },
      { id: "present", label: "الحاضر" },
      { id: "past", label: "الماضي" },
      { id: "future", label: "المستقبل والطلب" },
    ],
    tenses,
    confusingPairs: [],
    tenseQuiz,
    expressions,
    expressionRoots: [
      { id: "all", label: "الكل" },
      { id: "modal", label: "الرغبة والضرورة" },
      { id: "action", label: "أفعال بحروف" },
      { id: "daily", label: "يومي" },
    ],
  };
}

export async function getVerbsLabPayload(rawLang: string): Promise<LanguageVerbsLabPayload> {
  const clean = rawLang.trim().toLowerCase() || "en";
  const norm = normalizeTargetLang(clean);
  const cacheKey = norm === "en-gb" ? "en-gb" : norm;

  const cached = verbsLabCache.get(cacheKey);
  if (cached) return cached;

  let payload: LanguageVerbsLabPayload;
  if (cacheKey === "en" || cacheKey === "en-gb") {
    payload = buildEnglishPayload(isBritishLang(clean));
  } else {
    const native = getNativeForeignVerbsLab(clean) ?? getNativeForeignVerbsLab(norm);
    if (native) {
      payload = native;
    } else if (isTargetForeignLang(norm)) {
      payload = await buildDynamicForeignVerbsLab(norm);
    } else {
      payload = buildEnglishPayload(false);
    }
  }

  if (verbsLabCache.size > 36) verbsLabCache.clear();
  verbsLabCache.set(cacheKey, payload);
  return payload;
}
