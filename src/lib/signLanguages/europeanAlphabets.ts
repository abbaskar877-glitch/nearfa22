import type { HandPose, SignAlphabetSystem, SignEntry } from "./types";

// Canonical Francosign / LSF 26 base handshapes (accurate ancestor of ASL/European one-handed alphabets)
const BASE_LATIN_POSES: Record<string, { shapeAr: string; stepsAr: string[]; tipAr?: string; pose: HandPose }> = {
  A: {
    shapeAr: "قبضة مغلقة مع إبقاء الإبهام مفروداً بجانب السبابة",
    stepsAr: ["ضمّ الأصابع الأربعة نحو راحة اليد.", "ثبّت الإبهام مفروداً بجانب السبابة والراحة للأمام."],
    pose: { facing: "palm", thumb: "up", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  B: {
    shapeAr: "الأصابع الأربعة ممدودة ومضمومة معاً والإبهام مثني أمام الراحة",
    stepsAr: ["افرد الأصابع الأربعة متلاصقة للأعلى.", "اثنِ الإبهام أمام راحة اليد."],
    pose: { facing: "palm", thumb: "across", index: { ext: 1, spread: -2 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 2 }, pinky: { ext: 1, spread: 4 } },
  },
  C: {
    shapeAr: "اليد مقوّسة على شكل نصف دائرة تشبه حرف C",
    stepsAr: ["قوّس الأصابع الأربعة والإبهام مع ترك فتحة هلالية واضحة."],
    pose: { facing: "side", thumb: "curled", index: { ext: 0.65, spread: -3 }, middle: { ext: 0.65, spread: 0 }, ring: { ext: 0.65, spread: 2 }, pinky: { ext: 0.65, spread: 4 } },
  },
  D: {
    shapeAr: "السبابة مرفوعة للأعلى وبقية الأصابع تلامس الإبهام لتكوين دائرة",
    stepsAr: ["ارفع السبابة مستقيمة، وألصق أطراف الوسطى والبنصر والخنصر بالإبهام."],
    pose: { facing: "palm", thumb: "pinch", index: { ext: 1, spread: -3 }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true } },
  },
  E: {
    shapeAr: "الأصابع الأربعة مثنية من المفاصل لتستند على الإبهام المثني أسفلها",
    stepsAr: ["اثنِ مفاصل الأصابع الأربعة نحو الراحة وأسنِدها فوق الإبهام."],
    pose: { facing: "palm", thumb: "across", index: { ext: 0.35 }, middle: { ext: 0.35 }, ring: { ext: 0.35 }, pinky: { ext: 0.35 } },
  },
  F: {
    shapeAr: "طرف الإبهام يلامس طرف السبابة في حلقة وبقية الأصابع الثلاثة ممدودة للأعلى",
    stepsAr: ["ألصق طرف السبابة بالإبهام لتشكيل دائرة صغيرة.", "افرد الوسطى والبنصر والخنصر للأعلى."],
    pose: { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 1, spread: -3 }, ring: { ext: 1, spread: 5 }, pinky: { ext: 1, spread: 13 } },
  },
  G: {
    shapeAr: "السبابة والإبهام ممدودان أفقياً متوازيين باتجاه الجانب",
    stepsAr: ["مدّ السبابة أفقياً للجانب واجعل الإبهام موازياً لها دون إغلاق."],
    pose: { facing: "side", rotation: 82, thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  H: {
    shapeAr: "السبابة والوسطى ممدودتان متلاصقتين أفقياً نحو الجانب",
    stepsAr: ["افرد السبابة والوسطى متلاصقتين ثم وجّههما أفقياً."],
    pose: { facing: "side", rotation: 85, thumb: "across", index: { ext: 1, spread: -1 }, middle: { ext: 1, spread: 1 }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  I: {
    shapeAr: "إصبع الخنصر مرفوع وحده للأعلى والقبضة مغلقة",
    stepsAr: ["أغلق الأصابع مع ثني الإبهام أمامها، وارفع الخنصر مستقيماً."],
    pose: { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1 } },
  },
  J: {
    shapeAr: "رفع الخنصر ورسم مسار حرف J من الأعلى إلى الأسفل مع انعطاف",
    stepsAr: ["شكّل حرف I بالخنصر ثم ارسم به خطاف J نزولاً."],
    pose: { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1 }, motion: "arc-j", motionHintAr: "حرّك الخنصر لرسم حرف J" },
  },
  K: {
    shapeAr: "السبابة للأعلى والوسطى مائلة للأمام والإبهام بينهما",
    stepsAr: ["ارفع السبابة والوسطى مع تقديم الوسطى للأمام قليلاً ووضع الإبهام عند قاعدتها."],
    pose: { facing: "palm", thumb: "up", index: { ext: 1, spread: -6 }, middle: { ext: 1, bentBase: true }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  L: {
    shapeAr: "السبابة للأعلى والإبهام مفرود جانبياً لتشكيل زاوية قائمة L",
    stepsAr: ["ارفع السبابة للأعلى ومدّ الإبهام جانبياً بزاوية 90 درجة."],
    pose: { facing: "palm", thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  M: {
    shapeAr: "ثلاثة أصابع (السبابة والوسطى والبنصر) مطبقة لأسفل فوق الإبهام",
    stepsAr: ["ضع الإبهام تحت البنصر وغطِّه بثلاثة أصابع مثنية لأسفل."],
    pose: { facing: "palm", thumb: "tuck", index: { ext: 0.35, bentBase: true }, middle: { ext: 0.35, bentBase: true }, ring: { ext: 0.35, bentBase: true }, pinky: { ext: 0 } },
  },
  N: {
    shapeAr: "إصبعان (السبابة والوسطى) مطبقان لأسفل فوق الإبهام",
    stepsAr: ["ضع الإبهام بين الوسطى والبنصر وغطِّه بالسبابة والوسطى لأسفل."],
    pose: { facing: "palm", thumb: "tuck", index: { ext: 0.35, bentBase: true }, middle: { ext: 0.35, bentBase: true }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  O: {
    shapeAr: "أطراف الأصابع الأربعة تلتقي بطرف الإبهام في شكل بيضوي O",
    stepsAr: ["قوّس جميع الأصابع حتى يلامس طرفها طرف الإبهام على شكل حلقة O."],
    pose: { facing: "side", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true } },
  },
  P: {
    shapeAr: "شكل حرف K موجَّهاً نحو الأسفل",
    stepsAr: ["شكّل وضع K ثم أمِل المعصم للأمام والأسفل."],
    pose: { facing: "side", rotation: 145, pitch: 40, thumb: "up", index: { ext: 1 }, middle: { ext: 1, bentBase: true }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  Q: {
    shapeAr: "السبابة والإبهام متوازيان متجهان نحو الأسفل",
    stepsAr: ["اتخذ وضع حرف G ووجّهه مباشرة نحو الأسفل."],
    pose: { facing: "side", rotation: 165, pitch: 25, thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  R: {
    shapeAr: "السبابة والوسطى مرفوعتان مع التفاف الوسطى فوق السبابة",
    stepsAr: ["ارفع السبابة والوسطى واجمع الوسطى فوق السبابة بتقاطع خفيف."],
    pose: { facing: "palm", thumb: "across", index: { ext: 1, spread: 4 }, middle: { ext: 1, spread: -6, cross: true }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  S: {
    shapeAr: "قبضة مغلقة مع عبور الإبهام أفقياً فوق الأصابع",
    stepsAr: ["أغلق الأصابع الأربعة ثم لفّ الإبهام من الأمام فوقها."],
    pose: { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  T: {
    shapeAr: "السبابة مثنية ومغلقة فوق الإبهام البارز بينها وبين الوسطى",
    stepsAr: ["ضع طرف الإبهام بين السبابة والوسطى وأغلق القبضة."],
    pose: { facing: "palm", thumb: "tuck", index: { ext: 0.35 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  U: {
    shapeAr: "السبابة والوسطى مرفوعتان معاً متلاصقتين للأعلى",
    stepsAr: ["ارفع السبابة والوسطى مضمومتين للأعلى دون فراغ بينهما."],
    pose: { facing: "palm", thumb: "across", index: { ext: 1, spread: -1 }, middle: { ext: 1, spread: 1 }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  V: {
    shapeAr: "السبابة والوسطى مفرودتان ومتباعدتان على شكل رقم 7 أو V",
    stepsAr: ["ارفع السبابة والوسطى مع تباعد واضح بينهما."],
    pose: { facing: "palm", thumb: "across", index: { ext: 1, spread: -14 }, middle: { ext: 1, spread: 14 }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  W: {
    shapeAr: "السبابة والوسطى والبنصر مرفوعة ومتباعدة على شكل W",
    stepsAr: ["افرد السبابة والوسطى والبنصر مع تباعد متساوٍ وثنِ الخنصر تحت الإبهام."],
    pose: { facing: "palm", thumb: "pinch", index: { ext: 1, spread: -15 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 15 }, pinky: { ext: 0 } },
  },
  X: {
    shapeAr: "السبابة مثنية كالخطّاف للأمام وبقية الأصابع مغلقة",
    stepsAr: ["ارفع السبابة ثم اعقف مفاصلها الوسطى كالخطاف."],
    pose: { facing: "side", thumb: "across", index: { ext: 0.35 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } },
  },
  Y: {
    shapeAr: "الإبهام والخنصر مفرودان للخارج وبقية الأصابع الوسطى مغلقة",
    stepsAr: ["مدّ الإبهام والخنصر للخارج مع ضم الأصابع الثلاثة الوسطى."],
    pose: { facing: "palm", thumb: "out", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1, spread: 14 } },
  },
  Z: {
    shapeAr: "السبابة مرفوعة وترسم مسار حرف Z في الهواء",
    stepsAr: ["مدّ السبابة وحدها وارسم حرف Z: يمين ثم مائل لأسفل ثم يمين."],
    pose: { facing: "palm", thumb: "across", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "zig-z", motionHintAr: "ارسم مسار حرف Z بالسبابة" },
  },
};

function buildLatinVariant(
  langId: string,
  langTagAr: string,
  order: string[],
  overrides: Record<
    string,
    { shapeAr: string; stepsAr: string[]; tipAr?: string; pose: HandPose }
  >,
): SignEntry[] {
  return order.map((symbol) => {
    const def = overrides[symbol] ?? BASE_LATIN_POSES[symbol];
    const slug = symbol.toLowerCase().replace(/[^a-z0-9]/g, (c) => `u${c.charCodeAt(0)}`);
    return {
      id: `${langId}-${slug}`,
      category: "world-alphabet",
      languageId: langId,
      symbol,
      labelAr: `حرف ${symbol} (${langTagAr})`,
      labelEn: `${langId.toUpperCase()} Letter ${symbol}`,
      shapeAr: def.shapeAr,
      stepsAr: def.stepsAr,
      tipAr: def.tipAr,
      pose: def.pose,
    };
  });
}

const STANDARD_AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

// 1. LSF — French Sign Language (A–Z + É, È, Ê, Ç)
export const LSF_ALPHABET: SignEntry[] = buildLatinVariant(
  "lsf",
  "الفرنسية LSF",
  [...STANDARD_AZ, "É", "È", "Ê", "Ç"],
  {
    É: {
      shapeAr: "حرف E مع تحريك اليد للأعلى واليمين لتمثيل علامة النبرة الحادة (É)",
      stepsAr: ["شكّل حرف E ثم حرّك اليد بخفة للأعلى نحو اليمين."],
      pose: { ...BASE_LATIN_POSES.E.pose, motion: "flick-up", motionHintAr: "حركة صاعدة خفيفة للنبرة الحادة" },
    },
    È: {
      shapeAr: "حرف E مع تحريك اليد للأسفل واليسار لتمثيل علامة (È)",
      stepsAr: ["شكّل حرف E ثم أمِل اليد نحو اليسار بحركة هابطة قصيرة."],
      pose: { ...BASE_LATIN_POSES.E.pose, rotation: -12, motion: "nod", motionHintAr: "إمالة هابطة قصيرة لعلامة È" },
    },
    Ê: {
      shapeAr: "حرف E مع حركة مقوّسة للأعلى والأسفل كالقبعة (Ê)",
      stepsAr: ["شكّل حرف E وارسم به قوساً صغيراً في الهواء فوق موضعه."],
      pose: { ...BASE_LATIN_POSES.E.pose, motion: "arc-j", motionHintAr: "قوس علوي قصير يمثل علامة Ê" },
    },
    Ç: {
      shapeAr: "حرف C مع حركة سريعة للأسفل (Cedilla) لتمثيل Ç",
      stepsAr: ["شكّل حرف C ثم أتبعه بنقرة خفيفة للأسفل."],
      pose: { ...BASE_LATIN_POSES.C.pose, motion: "nod", motionHintAr: "نزول خفيف لعلامة الـ Cedilla" },
    },
  },
);

// 2. DGS — German Sign Language (A–Z + Ä, Ö, Ü, ß, SCH)
export const DGS_ALPHABET: SignEntry[] = buildLatinVariant(
  "dgs",
  "الألمانية DGS",
  [...STANDARD_AZ, "Ä", "Ö", "Ü", "ß", "SCH"],
  {
    T: {
      shapeAr: "قبضة مغلقة مع إخراج الإبهام بين السبابة والوسطى أو ثني السبابة فوقه (DGS T)",
      stepsAr: ["أدخل الإبهام بين السبابة والوسطى واثنِ السبابة للأمام بوضوح."],
      pose: { facing: "palm", thumb: "tuck", index: { ext: 0.35, bentBase: true }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } },
    },
    Ä: {
      shapeAr: "حرف A مع نقرة سريعة للأسفل لتمثيل نقطتَي الإمالة (Ä)",
      stepsAr: ["شكّل قبضة حرف A.", "حرّكها للأسفل بخفة مرتين لتمثيل علامة Umlaut."],
      pose: { ...BASE_LATIN_POSES.A.pose, motion: "nod", motionHintAr: "حركة هابطة لتمثيل نقطتَي Ä" },
    },
    Ö: {
      shapeAr: "حرف O مع حركة خفيفة للأسفل لتمثيل علامة (Ö)",
      stepsAr: ["شكّل حلقة حرف O.", "أتبِعها بنزول قصير للأسفل لتمثيل النقطتين."],
      pose: { ...BASE_LATIN_POSES.O.pose, motion: "nod", motionHintAr: "حركة هابطة لتمثيل نقطتَي Ö" },
    },
    Ü: {
      shapeAr: "حرف U مع حركة قصيرة للأسفل لتمثيل علامة (Ü)",
      stepsAr: ["ارفع السبابة والوسطى معاً (U).", "حرّك اليد بخفة للأسفل للدلالة على Ü."],
      pose: { ...BASE_LATIN_POSES.U.pose, motion: "nod", motionHintAr: "حركة هابطة لتمثيل نقطتَي Ü" },
    },
    ß: {
      shapeAr: "حرف S يمتد بخط متعرج أو نزول سريع للأمام (Eszett ß)",
      stepsAr: ["ابدأ بقبضة S ثم حرّكها بخفة للأسفل كذيل حرف ß."],
      pose: { ...BASE_LATIN_POSES.S.pose, motion: "arc-j", motionHintAr: "مسار نازل يمثل حرف ß" },
    },
    SCH: {
      shapeAr: "ثلاثة أصابع مفرودة (أو يد مفتوحة مقوّسة) تُمسح جانبياً لتمثيل صوت SCH",
      stepsAr: ["افرد السبابة والوسطى والبنصر متقاربة وحرّكها للخارج بسلاسة."],
      pose: { facing: "palm", thumb: "out", index: { ext: 1, spread: -10 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 10 }, pinky: { ext: 0 }, motion: "wave", motionHintAr: "مسحة جانبية لصوت SCH" },
    },
  },
);

// 3. LSE — Spanish Sign Language (CNSE standard: A–Z + Ñ, CH, LL, RR)
export const LSE_ALPHABET: SignEntry[] = buildLatinVariant(
  "lse",
  "الإسبانية LSE",
  ["A", "B", "C", "CH", "D", "E", "F", "G", "H", "I", "J", "K", "L", "LL", "M", "N", "Ñ", "O", "P", "Q", "R", "RR", "S", "T", "U", "V", "W", "X", "Y", "Z"],
  {
    U: {
      shapeAr: "في الإسبانية LSE: تُرفع السبابة والخنصر معاً للأعلى لتمثيل U!",
      stepsAr: [
        "ارفع السبابة والخنصر للأعلى مع ثني الوسطى والبنصر في الراحة.",
        "هذا أهم ما يميّز أبجدية LSE الإسبانية عن ASL الأمريكية.",
      ],
      tipAr: "تنبيه حقيقي: حرف U في LSE يُؤدّى بالسبابة والخنصر وليس السبابة والوسطى.",
      pose: { facing: "palm", thumb: "across", index: { ext: 1, spread: -8 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1, spread: 10 } },
    },
    CH: {
      shapeAr: "حرف C يتبعه تحريك سريع للجانب (حرف CH المركب)",
      stepsAr: ["شكّل حرف C ثم حرّكه جانبياً حركة قصيرة متتابعة."],
      pose: { ...BASE_LATIN_POSES.C.pose, motion: "push-out", motionHintAr: "تحريك حرف C جانبياً" },
    },
    LL: {
      shapeAr: "حرف L يتحرك جانبياً مرتين متتاليتين لتمثيل LL",
      stepsAr: ["شكّل حرف L بالإبهام والسبابة.", "حرّك اليد للجانب بمقدار قصير للدلالة على التضعيف LL."],
      pose: { ...BASE_LATIN_POSES.L.pose, motion: "wave", motionHintAr: "ترديد حرف L جانبياً" },
    },
    Ñ: {
      shapeAr: "حرف N مع اهتزاز خفيف للمعصم يميناً ويساراً لتمثيل علامة (~)",
      stepsAr: ["شكّل حرف N (إصبعان فوق الإبهام).", "حرّك المعصم بهزّة خفيفة لتمثيل المدّة في Ñ."],
      pose: { ...BASE_LATIN_POSES.N.pose, motion: "shake", motionHintAr: "اهتزاز خفيف لتمثيل المدّة ~" },
    },
    RR: {
      shapeAr: "حرف R (السبابة والوسطى متقاطعتان) مع تحريك قصير للتشديد RR",
      stepsAr: ["شبّك الوسطى فوق السبابة (R) وحرّك اليد أفقياً بخفة."],
      pose: { ...BASE_LATIN_POSES.R.pose, motion: "shake", motionHintAr: "تحريك قصير للتشديد RR" },
    },
    K: {
      shapeAr: "السبابة مرفوعة والإصبع الأوسط مثني للأمام مع حركة قصيرة",
      stepsAr: ["شكّل وضع K مع توجيه الراحة للأمام والجانب قليلاً."],
      pose: BASE_LATIN_POSES.K.pose,
    },
  },
);

// 4. Libras — Brazilian Sign Language (Authentic "F fora, T dentro", dynamic H, K, X + Ç)
export const LIBRAS_ALPHABET: SignEntry[] = buildLatinVariant(
  "libras",
  "البرازيلية Libras",
  [...STANDARD_AZ, "Ç"],
  {
    F: {
      shapeAr: "في البرازيلية Libras: الإبهام يستند من الخارج على جانب السبابة المثنية (F fora)",
      stepsAr: [
        "اثنِ السبابة للأمام وأسنِد الإبهام على جانبها الخارجي.",
        "ابقِ الوسطى والبنصر والخنصر مفرودة تماماً للأعلى.",
      ],
      tipAr: "القاعدة البرازيلية الشهيرة: في F يكون الإبهام من الخارج (fora)، وفي T يكون من الداخل (dentro).",
      pose: { facing: "palm", thumb: "up", index: { ext: 0.35 }, middle: { ext: 1, spread: -3 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 1, spread: 12 } },
    },
    T: {
      shapeAr: "في البرازيلية Libras: الإبهام يدخل داخل السبابة المثنية (T dentro)",
      stepsAr: [
        "اثنِ السبابة فوق الإبهام بحيث يظهر الإبهام من الداخل بينما تظل بقية الأصابع مرفوعة.",
      ],
      tipAr: "لاحظ أن الوسطى والبنصر والخنصر تبقى مفرودة في T البرازيلية عكس ASL.",
      pose: { facing: "palm", thumb: "tuck", index: { ext: 0.35 }, middle: { ext: 1, spread: -2 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 1, spread: 11 } },
    },
    H: {
      shapeAr: "شكل K مع دوران المعصم من الجانب للأمام (حركة التدوير في Libras)",
      stepsAr: ["ارفع السبابة والوسطى مع وضع الإبهام بينهما.", "أدِر المعصم نصف دورة للأمام."],
      pose: { ...BASE_LATIN_POSES.K.pose, motion: "twist", motionHintAr: "تدوير المعصم للأمام يميّز H البرازيلية" },
    },
    K: {
      shapeAr: "شكل K مع رفعة حاسمة للأعلى",
      stepsAr: ["شكّل وضع H/K ثم ارفع اليد للأعلى حركةً قصيرة."],
      pose: { ...BASE_LATIN_POSES.K.pose, motion: "flick-up", motionHintAr: "حركة صاعدة تميّز K عن H" },
    },
    X: {
      shapeAr: "السبابة معقوفة مع سحبها للخلف قليلاً باتجاه المتحدث",
      stepsAr: ["اعقف السبابة كالخطاف واسحب اليد قليلاً للخلف."],
      pose: { ...BASE_LATIN_POSES.X.pose, motion: "pull-in", motionHintAr: "سحب الخطاف قليلاً للخلف" },
    },
    Ç: {
      shapeAr: "حرف C مع اهتزاز خفيف للمعصم لتمثيل علامة Ç",
      stepsAr: ["شكّل حرف C باليد.", "اهزز المعصم بخفة لتمثيل علامة الـ Cedilha."],
      pose: { ...BASE_LATIN_POSES.C.pose, motion: "shake", motionHintAr: "اهتزاز خفيف لحرف Ç" },
    },
  },
);

// 5. LIS — Italian Sign Language
export const LIS_ALPHABET: SignEntry[] = buildLatinVariant(
  "lis",
  "الإيطالية LIS",
  STANDARD_AZ,
  {
    G: {
      shapeAr: "الإبهام والسبابة متجهان للأمام والخنصر/البقية مضمومة (LIS G)",
      stepsAr: ["وجّه السبابة للأمام مع بروز الإبهام بزاوية خفيفة."],
      pose: { facing: "side", rotation: 48, thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } },
    },
    T: {
      shapeAr: "السبابة مرفوعة وتنحني قليلاً أو تستند على الإبهام بوضوح (LIS T)",
      stepsAr: ["أدخل الإبهام عند قاعدة السبابة المثنية للأمام."],
      pose: BASE_LATIN_POSES.T.pose,
    },
  },
);

// 6. IrSL — Irish Sign Language (Distinctive One-Handed Historic Alphabet)
export const IRSL_ALPHABET: SignEntry[] = buildLatinVariant(
  "irsl",
  "الأيرلندية IrSL",
  STANDARD_AZ,
  {
    F: {
      shapeAr: "الأيرلندية IrSL: الوسطى والسبابة مثنيتان ملامستان للإبهام بوضوح",
      stepsAr: ["أغلق حلقة بالإبهام والسبابة مع بسط الأصابع الثلاثة الباقية مائلة للأمام."],
      pose: { facing: "side", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 1, spread: -3 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 1, spread: 12 } },
    },
    T: {
      shapeAr: "السبابة مائلة أفقياً تلامس طرف الإبهام المرفوع لتشكيل شكل T",
      stepsAr: ["ارفع الإبهام عمودياً واضغط بالسبابة المائلة فوق رأسه كعمود T."],
      pose: { facing: "side", thumb: "up", index: { ext: 0.65, bentBase: true }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } },
    },
  },
);

// 7. SSL — Swedish & Nordic Sign Languages (A–Z + Å, Ä, Ö)
export const SSL_ALPHABET: SignEntry[] = buildLatinVariant(
  "ssl",
  "السويدية والإسكندنافية SSL",
  [...STANDARD_AZ, "Å", "Ä", "Ö"],
  {
    A: {
      shapeAr: "السويدية SSL: قبضة مغلقة مع رفع الإبهام مستقيماً للأعلى",
      stepsAr: ["أغلق الأصابع الأربعة وارفع الإبهام للأعلى بجانب السبابة."],
      pose: { facing: "palm", thumb: "up", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } },
    },
    E: {
      shapeAr: "ثني الأصابع للأمام بشكل مشط أفقي يلتقي أطرافه مع الإبهام",
      stepsAr: ["اثنِ المفاصل للأمام باتجاه الإبهام المثني أسفلها."],
      pose: BASE_LATIN_POSES.E.pose,
    },
    Å: {
      shapeAr: "حرف A مع تدوير دائرة صغيرة للأعلى تمثل الحلقة فوق Å",
      stepsAr: ["شكّل حرف A.", "حرّك اليد حركة دائرية صغيرة تمثيلًا للحلقة فوق الحرف."],
      pose: { ...BASE_LATIN_POSES.A.pose, motion: "circle-flat", motionHintAr: "حركة دائرية تمثل الحلقة فوق Å" },
    },
    Ä: {
      shapeAr: "حرف A مع نقرة سريعة لتمثيل النقطتين (Ä)",
      stepsAr: ["شكّل حرف A ثم أنزل اليد بخفة خطوة قصيرة."],
      pose: { ...BASE_LATIN_POSES.A.pose, motion: "nod", motionHintAr: "نقرة خفيفة لنقطتَي Ä" },
    },
    Ö: {
      shapeAr: "حرف O مع نقرة سريعة لتمثيل النقطتين (Ö)",
      stepsAr: ["شكّل حلقة حرف O ثم أنزل اليد حركة قصيرة."],
      pose: { ...BASE_LATIN_POSES.O.pose, motion: "nod", motionHintAr: "نقرة خفيفة لنقطتَي Ö" },
    },
  },
);

// 8. PJM — Polish Sign Language (A–Z + Ą, Ć, Ę, Ł, Ń, Ó, Ś, Ź, Ż)
export const PJM_ALPHABET: SignEntry[] = buildLatinVariant(
  "pjm",
  "البولندية PJM",
  ["A", "Ą", "B", "C", "Ć", "D", "E", "Ę", "F", "G", "H", "I", "J", "K", "L", "Ł", "M", "N", "Ń", "O", "Ó", "P", "R", "S", "Ś", "T", "U", "W", "Y", "Z", "Ź", "Ż"],
  {
    Ą: {
      shapeAr: "حرف A مع حركة خطافية قصيرة للأسفل لتمثيل ذيل Ą (Ogonek)",
      stepsAr: ["شكّل حرف A ثم حرّك المعصم بخفة على شكل ذيل قصير للأسفل."],
      pose: { ...BASE_LATIN_POSES.A.pose, motion: "arc-j", motionHintAr: "ذيل قصير لحرف Ą" },
    },
    Ć: {
      shapeAr: "حرف C مع حركة سريعة صاعدة للنبرة (Ć)",
      stepsAr: ["شكّل حرف C وارفعه بخفة لليمين."],
      pose: { ...BASE_LATIN_POSES.C.pose, motion: "flick-up", motionHintAr: "حركة صاعدة لحرف Ć" },
    },
    Ę: {
      shapeAr: "حرف E مع حركة خطافية لأسفل لتمثيل ذيل Ę",
      stepsAr: ["شكّل حرف E ثم حرّكه بخفة للأسفل كخطاف قصير."],
      pose: { ...BASE_LATIN_POSES.E.pose, motion: "arc-j", motionHintAr: "ذيل قصير لحرف Ę" },
    },
    Ł: {
      shapeAr: "حرف L مع إمالة سريعة للمعصم لتمثيل الشرطة المائلة (Ł)",
      stepsAr: ["شكّل حرف L بالإبهام والسبابة ثم أمِل اليد حركة مائلة سريعة."],
      pose: { ...BASE_LATIN_POSES.L.pose, motion: "twist", motionHintAr: "شرطة مائلة لحرف Ł" },
    },
    Ń: {
      shapeAr: "حرف N مع حركة صاعدة قصيرة لتمثيل النبرة (Ń)",
      stepsAr: ["شكّل حرف N ثم ارفع اليد بحركة خاطفة قصيرة."],
      pose: { ...BASE_LATIN_POSES.N.pose, motion: "flick-up", motionHintAr: "نبرة صاعدة لحرف Ń" },
    },
    Ó: {
      shapeAr: "حرف O مع حركة صاعدة قصيرة (Ó)",
      stepsAr: ["شكّل حلقة O وحرّكها للأعلى بخفة."],
      pose: { ...BASE_LATIN_POSES.O.pose, motion: "flick-up", motionHintAr: "نبرة صاعدة لحرف Ó" },
    },
    Ś: {
      shapeAr: "حرف S مع حركة صاعدة خفيفة (Ś)",
      stepsAr: ["شكّل قبضة S ثم ارفعها حركة قصيرة للأعلى."],
      pose: { ...BASE_LATIN_POSES.S.pose, motion: "flick-up", motionHintAr: "نبرة صاعدة لحرف Ś" },
    },
    Ź: {
      shapeAr: "حرف Z مع حركة إضافية صاعدة للنبرة (Ź)",
      stepsAr: ["ارسم Z ثم أتبِعها برفعة قصيرة للأعلى."],
      pose: { ...BASE_LATIN_POSES.Z.pose, motion: "flick-up", motionHintAr: "رسم Z ثم نبرة صاعدة" },
    },
    Ż: {
      shapeAr: "حرف Z مع نقرة نقطة سريعة في النهاية (Ż)",
      stepsAr: ["ارسم Z ثم انقر بخفة بالسبابة للدلالة على النقطة العلوية."],
      pose: { ...BASE_LATIN_POSES.Z.pose, motion: "nod", motionHintAr: "تحديد النقطة فوق Ż" },
    },
  },
);

// 9. GSL — Greek Sign Language (Ελληνική Νοηματική Γλώσσα Α–Ω, 24 Letters)
const GREEK_LETTERS: Array<{ sym: string; nameAr: string; descAr: string; pose: HandPose }> = [
  { sym: "Α", nameAr: "ألفا (Α)", descAr: "قبضة مغلقة مع إبهام جانبي مفرود (ألفا)", pose: BASE_LATIN_POSES.A.pose },
  { sym: "Β", nameAr: "بيتا (Β)", descAr: "أربعة أصابع مضمومة للأعلى والإبهام أمام الراحة", pose: BASE_LATIN_POSES.B.pose },
  { sym: "Γ", nameAr: "غاما (Γ)", descAr: "السبابة مرفوعة والإبهام ممدود كزاوية Γ (أو معقوف قليلاً)", pose: BASE_LATIN_POSES.G.pose },
  { sym: "Δ", nameAr: "ديلتا (Δ)", descAr: "السبابة مرفوعة وبقية الأصابع تلامس الإبهام أو ترسم مثلث ديلتا", pose: BASE_LATIN_POSES.D.pose },
  { sym: "Ε", nameAr: "إبسيلون (Ε)", descAr: "الأصابع الأربعة مثنية فوق الإبهام الأفقي", pose: BASE_LATIN_POSES.E.pose },
  { sym: "Ζ", nameAr: "زيتا (Ζ)", descAr: "السبابة ترسم مسار Z واضحاً في الهواء", pose: BASE_LATIN_POSES.Z.pose },
  { sym: "Η", nameAr: "إيتا (Η)", descAr: "السبابة والوسطى متباعدتان للأعلى أو أفقياً", pose: BASE_LATIN_POSES.H.pose },
  { sym: "Θ", nameAr: "ثيتا (Θ)", descAr: "دائرة الإبهام والأصابع مع بروز الإبهام بالمنتصف كخط ثيتا", pose: { facing: "side", thumb: "across", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true } } },
  { sym: "Ι", nameAr: "يوتا (Ι)", descAr: "إصبع الخنصر مرفوع عمودياً للأعلى", pose: BASE_LATIN_POSES.I.pose },
  { sym: "Κ", nameAr: "كابا (Κ)", descAr: "السبابة للأعلى والوسطى للأمام والإبهام بينهما", pose: BASE_LATIN_POSES.K.pose },
  { sym: "Λ", nameAr: "لامدا (Λ)", descAr: "السبابة والوسطى متجهتان للأسفل ومفتوحتان على شكل Λ", pose: { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1, spread: -14 }, middle: { ext: 1, spread: 14 }, ring: { ext: 0 }, pinky: { ext: 0 } } },
  { sym: "Μ", nameAr: "مو (Μ)", descAr: "ثلاثة أصابع مثنية لأسفل فوق الإبهام", pose: BASE_LATIN_POSES.M.pose },
  { sym: "Ν", nameAr: "نو (Ν)", descAr: "إصبعان مثنيان لأسفل فوق الإبهام", pose: BASE_LATIN_POSES.N.pose },
  { sym: "Ξ", nameAr: "كسي (Ξ)", descAr: "ثلاثة أصابع مثنية أفقياً كالخطوط المتوازية في Ξ", pose: { facing: "palm", rotation: 85, thumb: "across", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0.65 }, pinky: { ext: 0 }, motion: "shake", motionHintAr: "تأكيد الأشرطة الثلاثة لحرف Ξ" } },
  { sym: "Ο", nameAr: "أوميكرون (Ο)", descAr: "الأصابع تلتقي بالإبهام في دائرة O", pose: BASE_LATIN_POSES.O.pose },
  { sym: "Π", nameAr: "بي (Π)", descAr: "السبابة والوسطى متلاصقتان ومقلوبتان للأسفل كساقَي Π", pose: { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1, spread: -1 }, middle: { ext: 1, spread: 1 }, ring: { ext: 0 }, pinky: { ext: 0 } } },
  { sym: "Ρ", nameAr: "رو (Ρ)", descAr: "حلقة دائرية عند السبابة والإبهام مع استقامة الرأس (أو R)", pose: BASE_LATIN_POSES.R.pose },
  { sym: "Σ", nameAr: "سيغما (Σ)", descAr: "الأصابع مقوّسة كالخطاف أو قوس Σ الجانبي", pose: { facing: "side", thumb: "curled", index: { ext: 0.35 }, middle: { ext: 0.35 }, ring: { ext: 0.35 }, pinky: { ext: 0.35 } } },
  { sym: "Τ", nameAr: "تاو (Τ)", descAr: "الإبهام بين السبابة والوسطى مع ثني السبابة", pose: BASE_LATIN_POSES.T.pose },
  { sym: "Υ", nameAr: "إبسيلون (Υ)", descAr: "السبابة والوسطى مرفوعتان متلاصقتين (أو الإبهام والخنصر)", pose: BASE_LATIN_POSES.U.pose },
  { sym: "Φ", nameAr: "في (Φ)", descAr: "حلقة دائرية بالإبهام والسبابة وبقية الأصابع مرفوعة أو مع خط عمودي", pose: BASE_LATIN_POSES.F.pose },
  { sym: "Χ", nameAr: "خي (Χ)", descAr: "السبابة معقوفة أو السبابة والوسطى متقاطعتين على شكل Χ", pose: BASE_LATIN_POSES.X.pose },
  { sym: "Ψ", nameAr: "بسي (Ψ)", descAr: "ثلاثة أصابع مفرودة للأعلى مع الإبهام على شكل شوكة Ψ", pose: BASE_LATIN_POSES.W.pose },
  { sym: "Ω", nameAr: "أوميغا (Ω)", descAr: "كفّ مقوّسة واسعة على شكل حدوة حصان Ω مقلوبة", pose: { facing: "side", rotation: 90, thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0.65 }, pinky: { ext: 0.65 } } },
];

export const GSL_GR_ALPHABET: SignEntry[] = GREEK_LETTERS.map((item) => ({
  id: `gsl-gr-${item.sym}`,
  category: "world-alphabet",
  languageId: "gsl-gr",
  symbol: item.sym,
  labelAr: `${item.nameAr} — اليونانية`,
  labelEn: `Greek Sign Letter ${item.sym}`,
  shapeAr: item.descAr,
  stepsAr: [item.descAr, "وجّه الكف بوضوح أمام الجسم بحيث يظهر شكل الحرف اليوناني."],
  pose: item.pose,
}));

export const EUROPEAN_SYSTEMS: SignAlphabetSystem[] = [
  {
    id: "lsf",
    nameAr: "لغة الإشارة الفرنسية (LSF)",
    nativeName: "Langue des signes française",
    shortCode: "LSF",
    iso639_3: "fsl",
    region: "europe",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "الفرنسية + النبرات (30)",
    familyAr: "عائلة الإشارة الفرنسية (الأم التاريخية لـ ASL و LSF)",
    authenticityNoteAr:
      "تُعد LSF الأساس التاريخي لأغلب لغات الإشارة بيد واحدة حول العالم، وتضم إشارات خاصة بالنبرات الفرنسية É و È و Ê و Ç.",
    sampleWords: ["BONJOUR", "PARIS", "MERCI", "CAFÉ"],
    entries: LSF_ALPHABET,
  },
  {
    id: "dgs",
    nameAr: "لغة الإشارة الألمانية (DGS)",
    nativeName: "Deutsche Gebärdensprache",
    shortCode: "DGS",
    iso639_3: "gsg",
    region: "europe",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "الألمانية + Ä Ö Ü ß SCH (31)",
    familyAr: "عائلة الإشارة الألمانية",
    authenticityNoteAr:
      "تضيف الألمانية DGS إشارات الإمالة الهابطة لـ Ä و Ö و Ü وحرف ß والمقطع SCH وتستخدم في ألمانيا (وتقارب النمساوية ÖGS والسويسرية DSGS).",
    sampleWords: ["HALLO", "DANKE", "BERLIN", "STRAßE"],
    entries: DGS_ALPHABET,
  },
  {
    id: "lse",
    nameAr: "لغة الإشارة الإسبانية (LSE)",
    nativeName: "Lengua de signos española",
    shortCode: "LSE",
    iso639_3: "ssp",
    region: "europe",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "الإسبانية + Ñ CH LL RR (30)",
    familyAr: "عائلة الإشارة الإسبانية (CNSE)",
    authenticityNoteAr:
      "تتميز الإسبانية LSE بوضوح عن الأمريكية في حرف U (السبابة والخنصر) وتضم حروف Ñ و CH و LL و RR المعتمدة رسمياً.",
    sampleWords: ["HOLA", "ESPAÑA", "GRACIAS", "LLUVIA"],
    entries: LSE_ALPHABET,
  },
  {
    id: "libras",
    nameAr: "لغة الإشارة البرازيلية (Libras)",
    nativeName: "Língua Brasileira de Sinais",
    shortCode: "LIBRAS",
    iso639_3: "bzs",
    region: "americas",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "البرتغالية البرازيلية + Ç (27)",
    familyAr: "عائلة اللغات اللاتينية-الأمريكية",
    authenticityNoteAr:
      "تتميز البرازيلية Libras بالفرق الصارم في F (إبهام خارجي) مقابل T (إبهام داخلي)، ودوران المعصم في H وارتفاع K وسحب X وحرف Ç.",
    sampleWords: ["OLÁ", "BRASIL", "OBRIGADO", "CORAÇÃO"],
    entries: LIBRAS_ALPHABET,
  },
  {
    id: "lis",
    nameAr: "لغة الإشارة الإيطالية (LIS)",
    nativeName: "Lingua dei segni italiana",
    shortCode: "LIS",
    iso639_3: "ise",
    region: "europe",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "الإيطالية LIS (26)",
    familyAr: "عائلة الإشارة الأوروبية",
    authenticityNoteAr:
      "المعيار الوطني الإيطالي بيد واحدة (LIS) المعترف به رسمياً في إيطاليا وتيسينو السويسرية.",
    sampleWords: ["CIAO", "ROMA", "GRAZIE", "AMORE"],
    entries: LIS_ALPHABET,
  },
  {
    id: "irsl",
    nameAr: "لغة الإشارة الأيرلندية (ISL / IrSL)",
    nativeName: "Irish Sign Language",
    shortCode: "IrSL",
    iso639_3: "isg",
    region: "europe",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "الأيرلندية بيد واحدة (26)",
    familyAr: "عائلة الإشارة الأيرلندية التاريخية",
    authenticityNoteAr:
      "على عكس البريطانية BSL ثنائية اليدين، تعتمد الأيرلندية IrSL أبجدية تاريخية فريدة بيد واحدة متأثرة بالمدرسة الفرنسية.",
    sampleWords: ["DUBLIN", "IRELAND", "SLÁN", "PEACE"],
    entries: IRSL_ALPHABET,
  },
  {
    id: "ssl",
    nameAr: "الإشارة السويدية والإسكندنافية (SSL / NTS / DTS)",
    nativeName: "Svenskt teckenspråk",
    shortCode: "SSL",
    iso639_3: "swl",
    region: "europe",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "الشمالية + Å Ä Ö (29)",
    familyAr: "عائلة الإشارة السويدية-الفنلندية",
    authenticityNoteAr:
      "تضم أبجدية دول الشمال الأوروبي حروف Å (حركة دائرية علوية) و Ä و Ö بإشارات يدوية مستقلة بيد واحدة.",
    sampleWords: ["HEJ", "TACK", "STOCKHOLM", "SKÅL"],
    entries: SSL_ALPHABET,
  },
  {
    id: "pjm",
    nameAr: "لغة الإشارة البولندية (PJM)",
    nativeName: "Polski Język Migowy",
    shortCode: "PJM",
    iso639_3: "pso",
    region: "europe",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "البولندية الكاملة (32)",
    familyAr: "عائلة أوروبا الوسطى",
    authenticityNoteAr:
      "تشمل البولندية PJM علامات التشكيل الـ 9 الأصيلة: Ą و Ć و Ę و Ł و Ń و Ó و Ś و Ź و Ż.",
    sampleWords: ["CZEŚĆ", "POLSKA", "DZIĘKI", "ŁÓDŹ"],
    entries: PJM_ALPHABET,
  },
  {
    id: "gsl-gr",
    nameAr: "لغة الإشارة اليونانية (GSL)",
    nativeName: "Ελληνική Νοηματική Γλώσσα",
    shortCode: "GSL",
    iso639_3: "gss",
    region: "europe",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "الأبجدية اليونانية Α–Ω (24)",
    familyAr: "الأبجدية اليونانية الإشارية",
    authenticityNoteAr:
      "تطابق الحروف الـ 24 للأبجدية اليونانية من ألفا (Α) إلى أوميغا (Ω) مع تمييز حروف مثل Λ و Π و Ψ و Ω بصرياً.",
    sampleWords: ["ΑΘΗΝΑ", "ΕΛΛΑΔΑ", "ΝΕΡΟ", "ΦΙΛΟΣ"],
    entries: GSL_GR_ALPHABET,
  },
];
