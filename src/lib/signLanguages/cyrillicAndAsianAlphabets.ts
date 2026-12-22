import type { HandPose, SignAlphabetSystem, SignEntry } from "./types";

function makeEntry(
  languageId: string,
  slug: string,
  symbol: string,
  labelAr: string,
  labelEn: string,
  shapeAr: string,
  stepsAr: string[],
  pose: HandPose,
  category: SignEntry["category"] = "world-alphabet",
  tipAr?: string,
): SignEntry {
  return {
    id: `${languageId}-${slug}`,
    category,
    languageId,
    symbol,
    labelAr,
    labelEn,
    shapeAr,
    stepsAr,
    tipAr,
    pose,
  };
}

// ============================================================================
// 1. RSL (Russian Sign Language / РЖЯ — Full 33 Cyrillic Letters А–Я)
// ============================================================================
const RSL_SPECS: Array<[string, string, string, HandPose]> = [
  ["А", "А (آ)", "قبضة مغلقة مع إبقاء الإبهام مفروداً بجانب السبابة", { facing: "palm", thumb: "up", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["Б", "Б (بي)", "السبابة مرفوعة والإبهام والوسطى يتقاربان من الأمام كقوس حرف б", { facing: "palm", thumb: "pinch", index: { ext: 1 }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["В", "В (في)", "الأصابع الأربعة مفرودة ومتلاصقة للأعلى والإبهام أمام الراحة", { facing: "palm", thumb: "across", index: { ext: 1, spread: -2 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 2 }, pinky: { ext: 1, spread: 4 } }],
  ["Г", "Г (غي)", "السبابة والإبهام مفرودان بزاوية قائمة تشبه حرف Г مقلوباً للأمام", { facing: "side", rotation: 78, thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["Д", "Д (دي)", "السبابة والوسطى ممدودتان متجهتين لأسفل بحركة دائرية قصيرة", { facing: "palm", rotation: 165, thumb: "across", index: { ext: 1, spread: -3 }, middle: { ext: 1, spread: 3 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "circle-flat", motionHintAr: "حركة دائرية صغيرة للأسفل لحرف Д" }],
  ["Е", "Е (ييه)", "الأصابع الأربعة مثنية كالهلال فوق الإبهام", { facing: "palm", thumb: "across", index: { ext: 0.35 }, middle: { ext: 0.35 }, ring: { ext: 0.35 }, pinky: { ext: 0.35 } }],
  ["Ё", "Ё (يو)", "نفس شكل حرف Е مع اهتزاز خفيف مرتين للدلالة على النقطتين", { facing: "palm", thumb: "across", index: { ext: 0.35 }, middle: { ext: 0.35 }, ring: { ext: 0.35 }, pinky: { ext: 0.35 }, motion: "shake", motionHintAr: "هزّة خفيفة تمثل نقطتَي Ё" }],
  ["Ж", "Ж (جي)", "الأصابع الخمسة مقوّسة ومفتوحة كالمخلب المائل للأمام", { facing: "side", thumb: "curled", index: { ext: 0.65, spread: -12 }, middle: { ext: 0.65, spread: -3 }, ring: { ext: 0.65, spread: 5 }, pinky: { ext: 0.65, spread: 14 } }],
  ["З", "З (زي)", "السبابة ممدودة وترسم منحنى الرقم ٣ / الحرف З في الهواء", { facing: "palm", thumb: "across", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "zig-z", motionHintAr: "رسم منحنى حرف З بالسبابة" }],
  ["И", "И (إي)", "إصبعا الخنصر والبنصر مرفوعان للأعلى مع ضم البقية", { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 1, spread: -6 }, pinky: { ext: 1, spread: 10 } }],
  ["Й", "Й (إي قصيرة)", "الخنصر والبنصر مرفوعان (И) مع تحريك قوسي قصير في الأعلى", { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 1, spread: -6 }, pinky: { ext: 1, spread: 10 }, motion: "arc-j", motionHintAr: "قوس قصير لعلامة ˘ في Й" }],
  ["К", "К (كا)", "السبابة والوسطى مفرودتان للأعلى مع حركة خفيفة للأمام", { facing: "palm", thumb: "up", index: { ext: 1, spread: -6 }, middle: { ext: 1, bentBase: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["Л", "Л (إل)", "السبابة والوسطى ممدودتان للأسفل ومتباعدتان على شكل ^ (Л)", { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1, spread: -15 }, middle: { ext: 1, spread: 15 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["М", "М (إم)", "ثلاثة أصابع (السبابة والوسطى والبنصر) ممدودة للأسفل لتمثيل أرجل М", { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1, spread: -10 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 10 }, pinky: { ext: 0 } }],
  ["Н", "Н (إن)", "السبابة والوسطى والخنصر مرفوعة مع تلاقي الإبهام بالبنصر", { facing: "palm", thumb: "pinch", index: { ext: 1, spread: -8 }, middle: { ext: 1, spread: 0 }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 1, spread: 14 } }],
  ["О", "О (أو)", "الأصابع تلتقي بطرف الإبهام لتشكيل حلقة О واضحة", { facing: "side", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true } }],
  ["П", "П (بي)", "السبابة والوسطى متلاصقتان ومقلوبتان للأسفل على شكل حرف П", { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1, spread: -1 }, middle: { ext: 1, spread: 1 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["Р", "Р (إر)", "الوسطى تلامس الإبهام في حلقة مع رفع السبابة جانبياً كحرف Р", { facing: "palm", thumb: "pinch", index: { ext: 1, spread: -6 }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["С", "С (إس)", "اليد مقوّسة بوضوح على شكل نصف دائرة С", { facing: "side", thumb: "curled", index: { ext: 0.65, spread: -2 }, middle: { ext: 0.65, spread: 0 }, ring: { ext: 0.65, spread: 2 }, pinky: { ext: 0.65, spread: 4 } }],
  ["Т", "Т (تي)", "السبابة والوسطى والبنصر متلاصقة ومثنية للأسفل أمام الراحة", { facing: "palm", rotation: 180, thumb: "tuck", index: { ext: 0.65, spread: -2 }, middle: { ext: 0.65, spread: 0 }, ring: { ext: 0.65, spread: 2 }, pinky: { ext: 0 } }],
  ["У", "У (أو قصيرة)", "إفراد الإبهام والخنصر للخارج مع ضم الأصابع الثلاثة الوسطى", { facing: "palm", thumb: "out", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1, spread: 15 } }],
  ["Ф", "Ф (إف)", "الأصابع مقوّسة تلتقي الإبهام في شكل بيضوي مغلق لتمثيل Ф", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true } }],
  ["Х", "Х (خا)", "السبابة معقوفة كالخطّاف للأمام وبقية الأصابع مغلقة", { facing: "side", thumb: "across", index: { ext: 0.35 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["Ц", "Ц (تسي)", "السبابة والوسطى مرفوعتان متلاصقتين مع نقرة خفيفة لأسفل للذيل", { facing: "palm", thumb: "across", index: { ext: 1, spread: -1 }, middle: { ext: 1, spread: 1 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "nod", motionHintAr: "حركة هابطة قصيرة لذيل Ц" }],
  ["Ч", "Ч (تشي)", "السبابة والإبهام والوسطى مقوّسة ككأس صغير للأعلى يمثل Ч", { facing: "palm", thumb: "curled", index: { ext: 0.65, spread: -4 }, middle: { ext: 0.65, spread: 4 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["Ш", "Ш (شا)", "ثلاثة أصابع (السبابة والوسطى والبنصر) مرفوعة مستقيمة كأعمدة Ш", { facing: "palm", thumb: "across", index: { ext: 1, spread: -12 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 12 }, pinky: { ext: 0 } }],
  ["Щ", "Щ (شتشا)", "نفس شكل Ш بثلاثة أصابع مرفوعة مع نقرة خفيفة لأسفل لذيل الحرف", { facing: "palm", thumb: "across", index: { ext: 1, spread: -12 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 12 }, pinky: { ext: 0 }, motion: "nod", motionHintAr: "نقرة خفيفة للذيل في Щ" }],
  ["Ъ", "Ъ (علامة التفخيم)", "السبابة مثنية والإبهام للخارج مع حركة التواء للداخل", { facing: "side", rotation: 40, thumb: "out", index: { ext: 0.35 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "twist", motionHintAr: "التواء خفيف للداخل (Ъ)" }],
  ["Ы", "Ы (إيري)", "حلقة بين السبابة والإبهام مع رفع الخنصر عمودياً للأعلى", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1, spread: 14 } }],
  ["Ь", "Ь (علامة الترقيق)", "إمالة الكف المقوّسة للجانب بحركة لطيفة للخارج", { facing: "side", rotation: -35, thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "twist", motionHintAr: "التواء خفيف للخارج (Ь)" }],
  ["Э", "Э (إيه)", "السبابة والإبهام مقوّسان بفتحة نحو اليمين كشكل حرف Э", { facing: "side", yaw: -52, thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0.65 }, pinky: { ext: 0.65 } }],
  ["Ю", "Ю (يو)", "الأصابع الأربعة تلتقي الإبهام في حلقة مع إبعاد الخنصر بارزاً (شكل Ю)", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 1, spread: 18 } }],
  ["Я", "Я (يا)", "تقاطع السبابة والوسطى مرفوعتين مع إغلاق بقية الأصابع", { facing: "palm", thumb: "across", index: { ext: 1, spread: 4 }, middle: { ext: 1, spread: -6, cross: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
];

export const RSL_ALPHABET: SignEntry[] = RSL_SPECS.map(([sym, label, desc, pose], idx) =>
  makeEntry(
    "rsl",
    `cyr-${idx + 1}`,
    sym,
    `حرف ${label} — الروسية РЖЯ`,
    `RSL Cyrillic ${sym}`,
    desc,
    [desc, "وجّه الكف بوضوح أمام الصدر لتسهيل قراءة الحرف السيريلي."],
    pose,
  ),
);

// ============================================================================
// 2. KSL (Korean Sign Language / 한국수어 — 지문자 Hangul Jamo)
// ============================================================================
const KSL_SPECS: Array<[string, string, string, HandPose]> = [
  // 14 Basic Consonants ㄱ–ㅎ
  ["ㄱ", "기역 (g/k)", "السبابة ممدودة للأسفل والإبهام للجانب بزاوية قائمة تشبه حرف ㄱ", { facing: "back", rotation: 90, thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㄴ", "니은 (n)", "السبابة ممدودة أفقياً والإبهام مرفوع عمودياً على شكل حرف ㄴ", { facing: "palm", rotation: -90, thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㄷ", "디귿 (d/t)", "السبابة والوسطى مفرودتان أفقياً نحو الجانب متلاصقتين كأشرطة ㄷ", { facing: "back", rotation: 90, thumb: "across", index: { ext: 1, spread: -1 }, middle: { ext: 1, spread: 1 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㄹ", "리을 (r/l)", "ثلاثة أصابع (السبابة والوسطى والبنصر) ممدودة أفقياً للجانب (خطوط ㄹ)", { facing: "back", rotation: 90, thumb: "across", index: { ext: 1, spread: -4 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 0 } }],
  ["ㅁ", "미음 (m)", "الأصابع المثنية بالمنتصف تلامس الإبهام في هيئة مربع ㅁ متجه للأسفل", { facing: "side", rotation: 120, thumb: "pinch", index: { ext: 0.65, bentBase: true }, middle: { ext: 0.65, bentBase: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅂ", "비읍 (b/p)", "الأصابع الأربعة مفرودة ومتلاصقة للأعلى والإبهام مطوي أمام الراحة (ㅂ)", { facing: "palm", thumb: "across", index: { ext: 1, spread: -2 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 2 }, pinky: { ext: 1, spread: 4 } }],
  ["ㅅ", "시옷 (s)", "السبابة والوسطى متباعدتان للأسفل على شكل الرقم الثماني / حرف ㅅ", { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1, spread: -15 }, middle: { ext: 1, spread: 15 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅇ", "이응 (ng)", "طرف السبابة يلتقي بطرف الإبهام لتشكيل دائرة ㅇ واضحة", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 1, spread: -3 }, ring: { ext: 1, spread: 5 }, pinky: { ext: 1, spread: 13 } }],
  ["ㅈ", "지읒 (j)", "السبابة والوسطى والإبهام ممدودة وموجهة للأسفل كشكل ㅈ", { facing: "palm", rotation: 180, thumb: "out", index: { ext: 1, spread: -12 }, middle: { ext: 1, spread: 12 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅊ", "치읓 (ch)", "ثلاثة أصابع (السبابة والوسطى والبنصر) ممدودة ومتباعدة للأسفل (ㅊ)", { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1, spread: -12 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 12 }, pinky: { ext: 0 } }],
  ["ㅋ", "키읔 (k)", "السبابة ممدودة للأسفل مع ثني الوسطى قليلاً لتمثيل الخط الداخلي في ㅋ", { facing: "back", rotation: 90, thumb: "out", index: { ext: 1 }, middle: { ext: 0.65 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅌ", "티읕 (t)", "ثلاثة أصابع ممدودة أفقياً مع إخراج الإبهام أفقياً ليمثل ㅌ", { facing: "back", rotation: 90, thumb: "out", index: { ext: 1, spread: -4 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 0 } }],
  ["ㅍ", "피읖 (p)", "الأصابع الأربعة مثنية بشكل زاوية عمودية للأسفل مع الإبهام فوقها كأعمدة ㅍ", { facing: "palm", rotation: 180, thumb: "across", index: { ext: 0.65, spread: -4 }, middle: { ext: 0.65, spread: 0 }, ring: { ext: 0.65, spread: 4 }, pinky: { ext: 0.65, spread: 8 } }],
  ["ㅎ", "히읗 (h)", "حلقة دائرة ㅇ مع إبقاء بقية الأصابع مثنية والسبابة بارزة فوقها لـ ㅎ", { facing: "side", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true }, motion: "nod", motionHintAr: "تأكيد العلامة العلوية لحرف ㅎ" }],
  // 10 Basic Vowels ㅏ–ㅣ
  ["ㅏ", "아 (a)", "السبابة مرفوعة عمودياً والإبهام ممدود للخارج يميناً (شكل ㅏ)", { facing: "palm", thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅑ", "야 (ya)", "السبابة والوسطى مرفوعتان مع إبراز الإبهام لليمين (شرطتان في ㅑ)", { facing: "palm", thumb: "out", index: { ext: 1, spread: -5 }, middle: { ext: 1, spread: 5 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅓ", "어 (eo)", "السبابة مرفوعة مع تدوير ظهر اليد للأمام ليتجه الإبهام نحو اليسار (ㅓ)", { facing: "back", thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅕ", "여 (yeo)", "السبابة والوسطى مرفوعتان وظهر اليد للأمام ليتجه الإبهام نحو اليسار (ㅕ)", { facing: "back", thumb: "out", index: { ext: 1, spread: -5 }, middle: { ext: 1, spread: 5 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅗ", "오 (o)", "السبابة مرفوعة عمودياً فوق ظهر اليد الأفقي لتمثيل شكل ㅗ", { facing: "palm", thumb: "across", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅛ", "요 (yo)", "السبابة والوسطى مرفوعتان عمودياً ومتقاربتان (شرطتان لأعلى ㅛ)", { facing: "palm", thumb: "across", index: { ext: 1, spread: -6 }, middle: { ext: 1, spread: 6 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅜ", "우 (u)", "السبابة تشير عمودياً للأسفل مباشرة (شكل ㅜ)", { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅠ", "유 (yu)", "السبابة والوسطى تشيران عمودياً للأسفل (شرطتان لأسفل ㅠ)", { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1, spread: -6 }, middle: { ext: 1, spread: 6 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅡ", "으 (eu)", "السبابة ممدودة أفقياً تماماً كالخط الأفقي في ㅡ", { facing: "palm", rotation: 88, thumb: "across", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ㅣ", "이 (i)", "إصبع الخنصر مرفوع عمودياً وحدَه كالعمود المستقيم في ㅣ", { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1 } }],
];

export const KSL_ALPHABET: SignEntry[] = KSL_SPECS.map(([sym, label, desc, pose], idx) =>
  makeEntry(
    "ksl",
    `jamo-${idx + 1}`,
    sym,
    `حرف ${label} — الكورية (지문자)`,
    `Korean Sign Jamo ${sym}`,
    desc,
    [desc, "تصوّر شكل الحرف الكوري (Hangul) نفسه في وضعية اليد؛ فالأصابع تحاكي خطوطه بدقة."],
    pose,
    "world-alphabet",
    idx < 14 ? "صامت كوري (자음)" : "حرف علة كوري (모음)",
  ),
);

// Pure Hangul syllable -> Jamo decomposer so live speller accepts ANY real Korean word!
const CHOSEONG = ["ㄱ", "ㄱㄱ", "ㄴ", "ㄷ", "ㄷㄷ", "ㄹ", "ㅁ", "ㅂ", "ㅂㅂ", "ㅅ", "ㅅㅅ", "ㅇ", "ㅈ", "ㅈㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
const JUNGSEONG = ["ㅏ", "ㅏㅣ", "ㅑ", "ㅑㅣ", "ㅓ", "ㅓㅣ", "ㅕ", "ㅕㅣ", "ㅗ", "ㅗㅏ", "ㅗㅏㅣ", "ㅗㅣ", "ㅛ", "ㅜ", "ㅜㅓ", "ㅜㅓㅣ", "ㅜㅣ", "ㅠ", "ㅡ", "ㅡㅣ", "ㅣ"];
const JONGSEONG = ["", "ㄱ", "ㄱㄱ", "ㄱㅅ", "ㄴ", "ㄴㅈ", "ㄴㅎ", "ㄷ", "ㄹ", "ㄹㄱ", "ㄹㅁ", "ㄹㅂ", "ㄹㅅ", "ㄹㅌ", "ㄹㅍ", "ㄹㅎ", "ㅁ", "ㅂ", "ㅂㅅ", "ㅅ", "ㅅㅅ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];

export function expandKoreanHangulToJamo(input: string): string[] {
  const out: string[] = [];
  for (const ch of Array.from(input)) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const sIndex = code - 0xac00;
      const cho = Math.floor(sIndex / (21 * 28));
      const jung = Math.floor((sIndex % (21 * 28)) / 28);
      const jong = sIndex % 28;
      for (const j of Array.from(CHOSEONG[cho])) out.push(j);
      for (const j of Array.from(JUNGSEONG[jung])) out.push(j);
      for (const j of Array.from(JONGSEONG[jong])) out.push(j);
    } else {
      out.push(ch);
    }
  }
  return out;
}

// ============================================================================
// 3. JSL (Japanese Sign Language / 日本手話 — 指文字 Yubimoji 46 Basic Kana)
// ============================================================================
const JSL_SPECS: Array<[string, string, string, HandPose]> = [
  ["あ", "あ (a)", "قبضة مغلقة مع إبقاء الإبهام مفروداً بجانب السبابة", { facing: "palm", thumb: "up", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["い", "い (i)", "الخنصر مرفوع عمودياً للأعلى وبقية الأصابع مغلقة", { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1 } }],
  ["う", "う (u)", "السبابة والوسطى مرفوعتان معاً متلاصقتين للأعلى", { facing: "palm", thumb: "across", index: { ext: 1, spread: -1 }, middle: { ext: 1, spread: 1 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["え", "え (e)", "الأصابع الأربعة معقوفة للأمام فوق الإبهام المثني أسفلها", { facing: "palm", thumb: "across", index: { ext: 0.35 }, middle: { ext: 0.35 }, ring: { ext: 0.35 }, pinky: { ext: 0.35 } }],
  ["お", "お (o)", "أطراف الأصابع تلتقي بطرف الإبهام في حلقة دائرية О", { facing: "side", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true } }],
  ["か", "か (ka)", "السبابة والوسطى مرفوعتان مع إدخال الإبهام بينهما (شكل K)", { facing: "palm", thumb: "up", index: { ext: 1, spread: -6 }, middle: { ext: 1, bentBase: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["き", "き (ki)", "رفع الإبهام والسبابة والخنصر معاً (شكل الثعلب الياباني き)", { facing: "palm", thumb: "out", index: { ext: 1, spread: -6 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1, spread: 12 } }],
  ["く", "く (ku)", "السبابة والإبهام مقوّسان أفقياً كزاوية < اليابانية", { facing: "side", rotation: 48, thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["け", "け (ke)", "الأصابع الأربعة ممدودة متلاصقة واليد موجهة جانبياً", { facing: "side", thumb: "across", index: { ext: 1, spread: -2 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 2 }, pinky: { ext: 1, spread: 4 } }],
  ["こ", "こ (ko)", "قوس لطيف بالأصابع والإبهام مفتوحاً للأمام على شكل حرف こ", { facing: "side", rotation: 15, thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0.65 }, pinky: { ext: 0.65 } }],
  ["さ", "さ (sa)", "قبضة مغلقة والإبهام يعبر أفقياً أمام الأصابع", { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["し", "し (shi)", "السبابة معقوفة بشكل خطاف لطيف يذكّر بحرف し", { facing: "side", thumb: "across", index: { ext: 0.35 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["す", "す (su)", "السبابة والوسطى مرفوعتان ومتقاطعتان أو متلاصقتان لأسفل", { facing: "palm", rotation: 160, thumb: "across", index: { ext: 1, spread: 4 }, middle: { ext: 1, spread: -6, cross: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["せ", "せ (se)", "الوسطى مرفوعة مع ثني السبابة والبنصر قليلاً باتجاه الراحة", { facing: "palm", thumb: "pinch", index: { ext: 0.35 }, middle: { ext: 1 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["そ", "そ (so)", "إصبع الوسطى أو السبابة ينحني مرتين مثل شكل そ ثم يتجه للأعلى", { facing: "side", thumb: "across", index: { ext: 0.65 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["た", "た (ta)", "قبضة مغلقة مع إدخال الإبهام بين السبابة والوسطى (شكل T)", { facing: "palm", thumb: "tuck", index: { ext: 0.35 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ち", "ち (chi)", "الأصابع الثلاثة مثنية كالحرف الدائري مع إبراز طرف السبابة", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 1, spread: -2 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 0 } }],
  ["つ", "つ (tsu)", "أطراف الأصابع مقوّسة كالخطاف الجانبي لتمثيل انحناءة つ", { facing: "side", rotation: 40, thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0.65 }, pinky: { ext: 0 } }],
  ["て", "て (te)", "كف مفتوحة ممدودة بالكامل (كلمة 手 تعني يد وتُمثل て)", { facing: "palm", thumb: "out", index: { ext: 1, spread: -4 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 1, spread: 8 } }],
  ["と", "と (to)", "السبابة والوسطى مرفوعتان مع إبراز الإبهام مائلاً للجانب", { facing: "palm", thumb: "out", index: { ext: 1, spread: -3 }, middle: { ext: 1, spread: 3 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["な", "な (na)", "السبابة والوسطى متجهتان مباشرة للأسفل متلاصقتين كساقي ナ/な", { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1, spread: -2 }, middle: { ext: 1, spread: 2 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["に", "に (ni)", "السبابة والوسطى ممدودتان أفقياً متوازيتين (كالعدد ٢: 二)", { facing: "palm", rotation: 88, thumb: "across", index: { ext: 1, spread: -3 }, middle: { ext: 1, spread: 3 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ぬ", "ぬ (nu)", "السبابة والوسطى ممدودتان للأمام بزاوية مائلة مع الإبهام", { facing: "side", rotation: 35, thumb: "out", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ね", "ね (ne)", "ثلاثة أصابع مثنية قليلاً للأسفل متفرقة (حرف ね)", { facing: "palm", rotation: 180, thumb: "tuck", index: { ext: 1, spread: -10 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 10 }, pinky: { ext: 0 } }],
  ["の", "の (no)", "السبابة ممدودة وترسم حلقة دائرية تشبه شكل の في الهواء", { facing: "palm", thumb: "across", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "circle-flat", motionHintAr: "رسم حلقة の الدائرية" }],
  ["は", "は (ha)", "السبابة والوسطى ممدودتان ومتباعدتان أفقياً نحو الجانب (شكل ハ)", { facing: "palm", rotation: 88, thumb: "across", index: { ext: 1, spread: -14 }, middle: { ext: 1, spread: 14 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ひ", "ひ (hi)", "السبابة مرفوعة للجانب والإبهام يمتد بزاوية حادة (شكل ひ)", { facing: "palm", rotation: 70, thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ふ", "ふ (fu)", "أصابع مفرودة ما عدا السبابة الملامسة للإبهام أو قوسين متجهين للأسفل", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 1, spread: -3 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 1, spread: 12 } }],
  ["へ", "へ (he)", "مفصل السبابة والوسطى مثني كسقف الجبل ^ (حرف へ)", { facing: "side", rotation: 35, thumb: "across", index: { ext: 0.65, bentBase: true }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ほ", "ほ (ho)", "أربعة أصابع مثنية من المفصل الأول كخطوط متعامدة (ほ)", { facing: "side", thumb: "tuck", index: { ext: 0.65, bentBase: true }, middle: { ext: 0.65, bentBase: true }, ring: { ext: 0.65, bentBase: true }, pinky: { ext: 0.65, bentBase: true } }],
  ["ま", "ま (ma)", "ثلاثة أصابع (السبابة والوسطى والبنصر) تشير عمودياً للأسفل", { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1, spread: -4 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 0 } }],
  ["み", "み (mi)", "ثلاثة أصابع ممدودة أفقياً للجانب (كالخطوط الثلاثة في ミ)", { facing: "palm", rotation: 88, thumb: "across", index: { ext: 1, spread: -5 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 5 }, pinky: { ext: 0 } }],
  ["む", "む (mu)", "الأصابع الأربعة مثنية فوق الإبهام بوضعية جانبية ناعمة", { facing: "side", thumb: "pinch", index: { ext: 0.35 }, middle: { ext: 0.35 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["め", "め (me)", "أربعة أصابع مقوّسة كحلقة عين مفتوحة (目 = عين / め)", { facing: "side", thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0.65 }, pinky: { ext: 0.65 } }],
  ["も", "も (mo)", "تقريب السبابة والإبهام في حركة سحب لطيفة للأعلى (も)", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "flick-up", motionHintAr: "رفع خفيف لأطراف الأصابع المضمومة" }],
  ["や", "や (ya)", "الإبهام والخنصر ممدودان للخارج مع غلق الأصابع الوسطى (شكل Y)", { facing: "palm", thumb: "out", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1, spread: 14 } }],
  ["ゆ", "ゆ (yu)", "الإبهام والخنصر والسبابة ممدودة للأعلى بحلقة مفتوحة", { facing: "palm", thumb: "out", index: { ext: 0.65 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1, spread: 12 } }],
  ["よ", "よ (yo)", "الأصابع الأربعة ممدودة أفقياً نحو الجانب (كحرف ヨ)", { facing: "palm", rotation: 88, thumb: "across", index: { ext: 1, spread: -3 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 3 }, pinky: { ext: 1, spread: 6 } }],
  ["ら", "ら (ra)", "تقاطع السبابة والوسطى مرفوعتين معاً للأعلى (R)", { facing: "palm", thumb: "across", index: { ext: 1, spread: 4 }, middle: { ext: 1, spread: -6, cross: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["り", "り (ri)", "السبابة والوسطى ترسمان خطَي حرف り العموديين نزولاً", { facing: "palm", thumb: "across", index: { ext: 1, spread: -10 }, middle: { ext: 1, spread: 10 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "nod", motionHintAr: "خط عمودي قصير لحرف り" }],
  ["る", "る (ru)", "ثلاثة أصابع مائلة للأسفل والجانب مع بروز الإبهام", { facing: "side", rotation: 130, thumb: "out", index: { ext: 1, spread: -4 }, middle: { ext: 1, spread: 4 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["れ", "れ (re)", "السبابة مرفوعة للجانب مع ثني خفيف في المفاصل", { facing: "side", rotation: 40, thumb: "across", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ろ", "ろ (ro)", "السبابة والوسطى ممدودتان أفقياً ثم تنعطفان للأسفل (ろ)", { facing: "palm", rotation: 75, thumb: "across", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["わ", "わ (wa)", "ثلاثة أصابع مرفوعة ومتباعدة على شكل W", { facing: "palm", thumb: "pinch", index: { ext: 1, spread: -14 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 14 }, pinky: { ext: 0 } }],
  ["を", "を (wo)", "حلقة お (O) تُسحب للخلف باتجاه الجسم للدلالة على を", { facing: "side", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true }, motion: "pull-in", motionHintAr: "سحب حلقة O قليلاً للخلف" }],
  ["ん", "ん (n)", "السبابة تشير للأسفل وترسم مسار انحناءة ん", { facing: "palm", rotation: 160, thumb: "across", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "arc-j", motionHintAr: "رسم انحناءة ん" }],
];

export const JSL_ALPHABET: SignEntry[] = JSL_SPECS.map(([sym, label, desc, pose], idx) =>
  makeEntry(
    "jsl",
    `kana-${idx + 1}`,
    sym,
    `مقطع ${label} — اليابانية (指文字)`,
    `JSL Kana ${sym}`,
    desc,
    [desc, "في اليابانية تُمثِّل الإشارة كل مقطع صوتي (كانا) بحركة واحدة واضحة."],
    pose,
  ),
);

// ============================================================================
// 4. CSL (Chinese Sign Language / 中国手语 — Hanyu Pinyin 1963 Manual Alphabet)
// ============================================================================
const CSL_SPECS: Array<[string, string, HandPose]> = [
  ["A", "قبضة مغلقة مع رفع الإبهام بجانبها", { facing: "palm", thumb: "up", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["B", "أربعة أصابع مفرودة للأعلى والإبهام أمام الراحة", { facing: "palm", thumb: "across", index: { ext: 1, spread: -2 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 2 }, pinky: { ext: 1, spread: 4 } }],
  ["C", "اليد مقوّسة على شكل هلال C", { facing: "side", thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0.65 }, pinky: { ext: 0.65 } }],
  ["D", "السبابة للأعلى وبقية الأصابع تلامس الإبهام في حلقة", { facing: "palm", thumb: "pinch", index: { ext: 1 }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true } }],
  ["E", "الصينية CSL: الوسطى والبنصر والخنصر مثنية أفقياً كأعمدة حرف E", { facing: "palm", rotation: 88, thumb: "across", index: { ext: 0 }, middle: { ext: 1, spread: -4 }, ring: { ext: 1, spread: 0 }, pinky: { ext: 1, spread: 4 } }],
  ["F", "السبابة والإبهام في حلقة والأصابع الثلاثة ممدودة للأعلى", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 1, spread: -3 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 1, spread: 12 } }],
  ["G", "الصينية CSL: السبابة ممدودة والإبهام مثني على الجانب كخطاف G", { facing: "side", rotation: 60, thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["H", "السبابة والوسطى ممدودتان أفقياً متوازيتين", { facing: "side", rotation: 86, thumb: "across", index: { ext: 1, spread: -2 }, middle: { ext: 1, spread: 2 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["I", "إصبع الخنصر مرفوع للأعلى", { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1 } }],
  ["J", "الخنصر يرسم منحنى J نزولاً", { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1 }, motion: "arc-j", motionHintAr: "رسم حرف J بالخنصر" }],
  ["K", "السبابة والوسطى للأعلى مع تقديم الوسطى ووضع الإبهام بينهما", { facing: "palm", thumb: "up", index: { ext: 1, spread: -6 }, middle: { ext: 1, bentBase: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["L", "السبابة للأعلى والإبهام للجانب (زاوية قائمة L)", { facing: "palm", thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["M", "ثلاثة أصابع ممدودة للأسفل لتمثيل أرجل M", { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1, spread: -8 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 8 }, pinky: { ext: 0 } }],
  ["N", "السبابة والوسطى ممدودتان للأسفل لتمثيل N", { facing: "palm", rotation: 180, thumb: "across", index: { ext: 1, spread: -8 }, middle: { ext: 1, spread: 8 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["O", "حلقة دائرية بالإبهام والأصابع", { facing: "side", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true } }],
  ["P", "شكل K مقلوباً للأمام والأسفل", { facing: "side", rotation: 145, pitch: 40, thumb: "up", index: { ext: 1 }, middle: { ext: 1, bentBase: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["Q", "السبابة والإبهام يشيران للأسفل بشكل حلقة Q", { facing: "side", rotation: 165, pitch: 25, thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["R", "تقاطع السبابة والوسطى للأعلى", { facing: "palm", thumb: "across", index: { ext: 1, spread: 4 }, middle: { ext: 1, spread: -6, cross: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["S", "قبضة مغلقة مع الإبهام أفقياً فوق الأصابع", { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["T", "الإبهام بين السبابة والوسطى المطويتين", { facing: "palm", thumb: "tuck", index: { ext: 0.35 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["U", "السبابة والوسطى مرفوعتان متلاصقتين", { facing: "palm", thumb: "across", index: { ext: 1, spread: -1 }, middle: { ext: 1, spread: 1 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["V", "السبابة والوسطى مفرودتان متباعدتين على شكل V", { facing: "palm", thumb: "across", index: { ext: 1, spread: -14 }, middle: { ext: 1, spread: 14 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["W", "ثلاثة أصابع مفرودة ومتباعدة على شكل W", { facing: "palm", thumb: "pinch", index: { ext: 1, spread: -15 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 15 }, pinky: { ext: 0 } }],
  ["X", "السبابة معقوفة للأمام كالخطاف", { facing: "side", thumb: "across", index: { ext: 0.35 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["Y", "الإبهام والخنصر ممدودان للخارج", { facing: "palm", thumb: "out", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1, spread: 14 } }],
  ["Z", "السبابة ترسم مسار Z في الهواء", { facing: "palm", thumb: "across", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "zig-z", motionHintAr: "رسم مسار Z بالسبابة" }],
  ["ZH", "صوت ZH في البينيين: شكل Z مع ثني خفيف وتحريك جانبي", { facing: "palm", thumb: "across", index: { ext: 0.35 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "zig-z", motionHintAr: "خطاف مع مسار ZH" }],
  ["CH", "صوت CH في البينيين: قوس C مع حركة للأمام وللجانب", { facing: "side", thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0.65 }, pinky: { ext: 0.65 }, motion: "push-out", motionHintAr: "تأكيد صوت CH" }],
  ["SH", "صوت SH في البينيين: قبضة S مع تموّج خفيف للجانب", { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "wave", motionHintAr: "تمويج خفيف لصوت SH" }],
];

export const CSL_ALPHABET: SignEntry[] = CSL_SPECS.map(([sym, desc, pose]) =>
  makeEntry(
    "csl",
    sym.toLowerCase(),
    sym,
    `حرف البينيين ${sym} — الصينية CSL`,
    `CSL Pinyin ${sym}`,
    desc,
    [desc, "تُستخدم هذه الإشارات في نظام الهانيو بينيين الصيني المعتمد لتهجئة الكلمات."],
    pose,
  ),
);

// ============================================================================
// 5. IrSL-FA (Iranian Sign Language / زبان اشاره ایرانی — 32 Letters)
// ============================================================================
const PERSIAN_SPECS: Array<[string, string, HandPose]> = [
  ["ا", "السبابة مرفوعة والإبهام بجانب القبضة (ألف فارسی)", { facing: "palm", thumb: "up", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ب", "إصبع السبابة مرفوع والإبهام ممدود مع نقرة خفيفة (باء نقطة واحدة)", { facing: "palm", thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["پ", "نفس شكل ب مع 3 أصابع مثنية أو نقرة سفلية لتمييز النقاط الثلاث (پ)", { facing: "palm", rotation: 135, thumb: "out", index: { ext: 1, spread: -10 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 10 }, pinky: { ext: 0 }, motion: "nod", motionHintAr: "ثلاث نقاط تحت الحرف پ" }],
  ["ت", "السبابة والوسطى مثنيتان باتجاه الإبهام (نقطتان في ت)", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ث", "ثلاثة أصابع ملامسة للإبهام (نقاط ثلاث في ث)", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0 } }],
  ["ج", "يد مقوّسة جانبياً كقوس حرف ج", { facing: "side", thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0.65 }, pinky: { ext: 0.65 } }],
  ["چ", "قوس حرف ج مع فتح 3 أصابع أو هزّة قصيرة لتمثيل النقاط الثلاث (چ)", { facing: "side", thumb: "curled", index: { ext: 0.65, spread: -6 }, middle: { ext: 0.65, spread: 0 }, ring: { ext: 0.65, spread: 6 }, pinky: { ext: 0 }, motion: "shake", motionHintAr: "تمييز النقاط الثلاث لحرف چ" }],
  ["ح", "يد مقوّسة نظيفة دون نقاط (ح)", { facing: "side", thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0.65 }, pinky: { ext: 0.65 }, rotation: -10 }],
  ["خ", "السبابة معقوفة أو مرفوعة فوق القوس للدلالة على نقطة خ العلوية", { facing: "side", thumb: "across", index: { ext: 0.35 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "nod", motionHintAr: "النقطة العلوية لحرف خ" }],
  ["د", "السبابة والإبهام في هلال مفتوح للجانب (د)", { facing: "side", rotation: 40, thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ذ", "شكل د مع تحريك خفيف للأمام لتمييز نقطة ذ", { facing: "side", rotation: 40, thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "nod", motionHintAr: "النقطة العلوية لحرف ذ" }],
  ["ر", "السبابة مائلة للأسفل مع انحناءة ناعمة تشبه ر", { facing: "side", rotation: 135, thumb: "across", index: { ext: 0.65 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ز", "شكل ر مع تحريك خفيف لتمثيل نقطة ز", { facing: "side", rotation: 135, thumb: "across", index: { ext: 0.65 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "nod", motionHintAr: "نقطة حرف ز" }],
  ["ژ", "قوس ر مع 3 أصابع مثنية أو تمويج خفيف للنقاط الثلاث (ژ)", { facing: "side", rotation: 135, thumb: "across", index: { ext: 0.65, spread: -5 }, middle: { ext: 0.65, spread: 0 }, ring: { ext: 0.65, spread: 5 }, pinky: { ext: 0 }, motion: "shake", motionHintAr: "النقاط الثلاث لحرف ژ" }],
  ["س", "كف مفتوحة ممدودة وأصابعها مفرودة للأعلى (أسنان س)", { facing: "palm", thumb: "across", index: { ext: 1, spread: -8 }, middle: { ext: 1, spread: -2 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 1, spread: 10 } }],
  ["ش", "أصابع مفرودة ومتباعدة بوضوح مع حركة للأعلى (نقاط ش)", { facing: "palm", thumb: "out", index: { ext: 1, spread: -12 }, middle: { ext: 1, spread: -4 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 1, spread: 12 }, motion: "flick-up", motionHintAr: "رفع خفيف لنقاط ش" }],
  ["ص", "قبضة مغلقة محكمة مع إبهام عبر الأصابع (ص)", { facing: "palm", thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ض", "قبضة ص مع نقرة قصيرة بالسبابة للدلالة على نقطة ض", { facing: "palm", thumb: "across", index: { ext: 0.35 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "nod", motionHintAr: "نقطة حرف ض" }],
  ["ط", "الإبهام والسبابة متلاقيان مع رفع الخنصر/البنصر كعصا ط", { facing: "palm", thumb: "pinch", index: { ext: 1 }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ظ", "شكل ط مع هزة لطيفة لنقطة ظ", { facing: "palm", thumb: "pinch", index: { ext: 1 }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "nod", motionHintAr: "نقطة حرف ظ" }],
  ["ع", "السبابة والوسطى مقوّستان للجانب كفتحة ع", { facing: "side", thumb: "across", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["غ", "قوس ع مع نقرة خفيفة لنقطة غ", { facing: "side", thumb: "across", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "nod", motionHintAr: "نقطة حرف غ" }],
  ["ف", "حلقة بالإبهام والسبابة وبقية الأصابع مرفوعة", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 1, spread: -2 }, ring: { ext: 1, spread: 4 }, pinky: { ext: 1, spread: 10 } }],
  ["ق", "الأصابع الأربعة مثنية متقاربة في حلقة متجهة للأمام", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ک", "كف مائلة للأمام عند المفاصل مع إبراز الإبهام (ک)", { facing: "side", thumb: "out", index: { ext: 1, bentBase: true }, middle: { ext: 1, bentBase: true }, ring: { ext: 1, bentBase: true }, pinky: { ext: 1, bentBase: true } }],
  ["گ", "نفس شكل ک مع فتح السبابة أو تمويج خفيف للشرطة المزدوجة في گ", { facing: "side", thumb: "out", index: { ext: 1, bentBase: true }, middle: { ext: 1, bentBase: true }, ring: { ext: 1, bentBase: true }, pinky: { ext: 1, bentBase: true }, motion: "flick-up", motionHintAr: "حركة قصيرة للشرطة المزدوجة في گ" }],
  ["ل", "السبابة مرفوعة والإبهام ممدود للجانب بزاوية 90 (ل)", { facing: "palm", thumb: "out", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["م", "الأصابع مجمعة نحو الإبهام وموجهة للأسفل (م)", { facing: "palm", rotation: 165, thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true } }],
  ["ن", "السبابة مثنية قليلاً كوعاء ن المفتوح للأعلى", { facing: "side", rotation: -35, thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["و", "الأصابع تلامس الإبهام في حلقة مستديرة تشبه رأس و", { facing: "side", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true } }],
  ["ه", "دائرة مفتوحة لطيفة للأمام تمثل هـ", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true } }],
  ["ی", "الخنصر مرفوع أو ممدود للجانب بانسيابية (ی)", { facing: "palm", thumb: "out", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1, spread: 14 } }],
];

export const IRSL_FA_ALPHABET: SignEntry[] = PERSIAN_SPECS.map(([sym, desc, pose], idx) =>
  makeEntry(
    "irsl-fa",
    `fa-${idx + 1}`,
    sym,
    `حرف ${sym} — الفارسية (زبان اشاره ایرانی)`,
    `Persian Sign ${sym}`,
    desc,
    [desc, "تشمل الأبجدية الفارسية حروف پ، چ، ژ، گ المعتمدة في إيران."],
    pose,
  ),
);

// ============================================================================
// 6. PSL (Pakistan Sign Language / اردو — Core Urdu + Extra Letters)
// ============================================================================
const URDU_EXTRA_SPECS: Array<[string, string, HandPose]> = [
  ["ٹ", "ت مع حركة مرتفعة صغيرة للطاء العلوية (ٹ)", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "flick-up", motionHintAr: "علامة الطاء الصغيرة فوق ٹ" }],
  ["ڈ", "د مقوّسة مع حركة طفيفة للأعلى لعلامة ڈ", { facing: "side", rotation: 40, thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "flick-up", motionHintAr: "علامة الطاء الصغيرة فوق ڈ" }],
  ["ڑ", "حرف ر مع نقرة خفيفة للأعلى لعلامة ڑ", { facing: "side", rotation: 135, thumb: "across", index: { ext: 0.65 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, motion: "flick-up", motionHintAr: "علامة الطاء فوق ڑ" }],
  ["ں", "ن غنّة: قوس نون مفرغ من النقطة", { facing: "side", rotation: -35, thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 } }],
  ["ہ", "حلقة هاء دائرية لطيفة للأمام", { facing: "palm", thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true } }],
  ["ے", "الخنصر ممدود أفقياً للجانب لتمثيل ياء المدّ (بڑی یے)", { facing: "palm", rotation: 75, thumb: "across", index: { ext: 0 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 1, spread: 14 } }],
];

export const PSL_URDU_ALPHABET: SignEntry[] = [
  ...IRSL_FA_ALPHABET.map((item) => ({
    ...item,
    id: item.id.replace("irsl-fa-", "psl-"),
    languageId: "psl",
    labelAr: `حرف ${item.symbol} — الأردية (PSL)`,
    labelEn: `Urdu PSL ${item.symbol}`,
  })),
  ...URDU_EXTRA_SPECS.map(([sym, desc, pose], idx) =>
    makeEntry(
      "psl",
      `ur-${idx + 1}`,
      sym,
      `حرف ${sym} — الأردية (PSL)`,
      `Urdu PSL ${sym}`,
      desc,
      [desc, "الحروف الأردية الإضافية في لغة الإشارة الباكستانية."],
      pose,
    ),
  ),
];

// ============================================================================
// 7. INTERNATIONAL SIGN (الإشارة الدولية — WFD / Global Deaf Community)
// ============================================================================
export const INTERNATIONAL_SIGNS: SignEntry[] = [
  makeEntry(
    "is",
    "international",
    "دولي",
    "دولي / عالمي (International)",
    "International Sign: International",
    "إصبعَي حرف I في اليدين يدوران معاً في دائرة متقابلة",
    ["ارفع الخنصر في كلتا اليدين وحرّكهما في دائرة مترابطة أمام الصدر."],
    {
      facing: "palm",
      thumb: "across",
      index: { ext: 0 },
      middle: { ext: 0 },
      ring: { ext: 0 },
      pinky: { ext: 1 },
      bodyZone: "two-hands",
      motion: "circle-chest",
      motionHintAr: "تدوير اليدين بدائرة متقابلة",
      secondaryPose: {
        facing: "palm",
        thumb: "across",
        index: { ext: 0 },
        middle: { ext: 0 },
        ring: { ext: 0 },
        pinky: { ext: 1 },
        handedness: "left",
        position: [-0.45, -0.05, -0.08],
        handRotation: [0, 0.3, 0],
        primaryOffset: [0.42, 0.05, 0.08],
        primaryTilt: [0, -0.3, 0],
      },
    },
    "international",
  ),
  makeEntry(
    "is",
    "welcome",
    "أهلاً",
    "أهلاً ومرحباً (Welcome)",
    "International Sign: Welcome",
    "كف مفتوحة تتحرك من الأمام نحو الصدر بحركة ترحيب واسعة",
    ["افتح الكف ممدودة ووجّهها للأمام ثم اسحبها بلطف نحو جسمك."],
    { facing: "palm", pitch: -40, thumb: "out", index: { ext: 1, spread: -3 }, middle: { ext: 1, spread: 0 }, ring: { ext: 1, spread: 3 }, pinky: { ext: 1, spread: 6 }, bodyZone: "chest", motion: "pull-in", motionHintAr: "سحب ترحيبي نحو الصدر" },
    "international",
  ),
  makeEntry(
    "is",
    "understand",
    "فهمت",
    "فهمتُ (Understand)",
    "International Sign: Understand",
    "رفع السبابة فجأة للأعلى عند الصدغ أو الجبهة",
    ["ابدأ بالسبابة مثنية قرب الجبهة ثم ارفعها عمودياً للأعلى (نور الفكرة)."],
    { facing: "side", thumb: "across", index: { ext: 1 }, middle: { ext: 0 }, ring: { ext: 0 }, pinky: { ext: 0 }, bodyZone: "forehead", motion: "flick-up", motionHintAr: "رفع السبابة للأعلى عند الجبهة" },
    "international",
  ),
  makeEntry(
    "is",
    "water",
    "ماء",
    "ماء (Water — دولية)",
    "International Sign: Water",
    "ضم أطراف الأصابع وتقريبها نحو الفم كحركة الشرب أو إشارة W عند الذقن",
    ["قوّس اليد كأنك تمسك كأساً صغيراً وأملها نحو الذقن والفم بلطف."],
    { facing: "side", thumb: "curled", index: { ext: 0.65 }, middle: { ext: 0.65 }, ring: { ext: 0.65 }, pinky: { ext: 0.65 }, bodyZone: "chin", motion: "tap-chin", motionHintAr: "إمالة الكأس نحو الفم" },
    "international",
  ),
  makeEntry(
    "is",
    "food",
    "طعام",
    "طعام / أكل (Food — دولية)",
    "International Sign: Food / Eat",
    "أطراف الأصابع مجتمعة تتحرك مرتين نحو الفم",
    ["اجمع أطراف الأصابع والإبهام معاً وقرّبها نحو الفم مرتين."],
    { facing: "palm", rotation: -15, thumb: "pinch", index: { ext: 0.65, touchThumb: true }, middle: { ext: 0.65, touchThumb: true }, ring: { ext: 0.65, touchThumb: true }, pinky: { ext: 0.65, touchThumb: true }, bodyZone: "chin", motion: "tap-chin", motionHintAr: "تقريب الأصابع المضمومة نحو الفم" },
    "international",
  ),
  makeEntry(
    "is",
    "passport",
    "جواز",
    "جواز سفر / هوية (Passport)",
    "International Sign: Passport",
    "يد مفتوحة تغلق كالكتيّب الصغير على راحة اليد الأخرى",
    ["ابسط الكف اليسرى ثم أطبق الكف اليمنى عليها كفتح وإغلاق دفتر جواز السفر."],
    {
      facing: "palm",
      pitch: -55,
      thumb: "out",
      index: { ext: 1 },
      middle: { ext: 1 },
      ring: { ext: 1 },
      pinky: { ext: 1 },
      bodyZone: "two-hands",
      motion: "two-hands-meet",
      motionHintAr: "تطابق الكفين كدفتر مفتوح",
      secondaryPose: {
        facing: "palm",
        pitch: -65,
        thumb: "out",
        index: { ext: 1 },
        middle: { ext: 1 },
        ring: { ext: 1 },
        pinky: { ext: 1 },
        handedness: "left",
        position: [-0.28, -0.14, -0.06],
        handRotation: [0, 0.25, 0],
        primaryOffset: [0.24, 0.04, 0.08],
        primaryTilt: [0, -0.25, 0],
      },
    },
    "international",
  ),
  makeEntry(
    "is",
    "peace",
    "سلام",
    "سلام (Peace — دولية)",
    "International Sign: Peace",
    "تحريك الكفين من التقاطع للأمام والانفتاح بهدوء",
    ["ابدأ بالكفين متقابلتين ثم افتحهما للأمام والخارج بسكينة."],
    {
      facing: "palm",
      thumb: "out",
      index: { ext: 1, spread: -3 },
      middle: { ext: 1, spread: 0 },
      ring: { ext: 1, spread: 3 },
      pinky: { ext: 1, spread: 6 },
      bodyZone: "two-hands",
      motion: "push-out",
      motionHintAr: "فتح الكفين للأمام بهدوء",
      secondaryPose: {
        facing: "palm",
        thumb: "out",
        index: { ext: 1, spread: -3 },
        middle: { ext: 1, spread: 0 },
        ring: { ext: 1, spread: 3 },
        pinky: { ext: 1, spread: 6 },
        handedness: "left",
        position: [-0.45, -0.04, -0.06],
        handRotation: [0, 0.22, 0],
        primaryOffset: [0.45, 0.04, 0.06],
        primaryTilt: [0, -0.22, 0],
      },
    },
    "international",
  ),
  makeEntry(
    "is",
    "friend",
    "صداقة",
    "صديق / صداقة (Friend — دولية)",
    "International Sign: Friend",
    "تشابك السبابتين المعقوفتين ثم تبديل موضعهما بالتناوب",
    ["اعقف السبابتين وعلّقهما ببعضهما ثم اعكس الوضعية (أعلى/أسفل)."],
    {
      facing: "side",
      thumb: "across",
      index: { ext: 0.35 },
      middle: { ext: 0 },
      ring: { ext: 0 },
      pinky: { ext: 0 },
      bodyZone: "two-hands",
      motion: "two-hands-meet",
      motionHintAr: "تعليق السبابتين معاً",
      secondaryPose: {
        facing: "side",
        thumb: "across",
        index: { ext: 0.35 },
        middle: { ext: 0 },
        ring: { ext: 0 },
        pinky: { ext: 0 },
        handedness: "left",
        position: [-0.26, -0.08, -0.04],
        handRotation: [0.2, 0.35, -0.2],
        primaryOffset: [0.22, 0.1, 0.08],
        primaryTilt: [-0.2, -0.35, 0.2],
      },
    },
    "international",
  ),
];

export const CYRILLIC_AND_ASIAN_SYSTEMS: SignAlphabetSystem[] = [
  {
    id: "rsl",
    nameAr: "لغة الإشارة الروسية (РЖЯ / RSL)",
    nativeName: "Русский жестовый язык",
    shortCode: "RSL",
    iso639_3: "rsl",
    region: "europe",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "السيريلية الكاملة А–Я (33)",
    familyAr: "عائلة الإشارة الروسية والسيريلية",
    authenticityNoteAr:
      "أبجدية التهجئة الروسية السيريلية الأصيلة (33 حرفاً من А إلى Я) والمعتمدة أيضاً عبر روسيا وبيلاروسيا وكازاخستان وبلدان الرابطة السيريلية.",
    sampleWords: ["ПРИВЕТ", "МОСКВА", "МИР", "СПАСИБО"],
    entries: RSL_ALPHABET,
  },
  {
    id: "ksl",
    nameAr: "لغة الإشارة الكورية (KSL / 한국수어)",
    nativeName: "한국수어 · 지문자",
    shortCode: "KSL",
    iso639_3: "kvk",
    region: "asia-pacific",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "الهانغول الكورية (24 جامو + تفكيك تلقائي)",
    familyAr: "عائلة شرق آسيا (اليابانية-الكورية)",
    authenticityNoteAr:
      "أبجدية 지문자 الكورية الأصيلة تحاكي بأصابع اليد شكل حروف الهانغول (14 صامتاً + 10 حروف علة)، وفي التهجئة الحية يتم تفكيك المقاطع الكورية مثل 안녕 تلقائياً إلى ㅇ ㅏ ㄴ ㄴ ㅕ ㅇ.",
    sampleWords: ["안녕", "사랑", "한국", "물"],
    entries: KSL_ALPHABET,
  },
  {
    id: "jsl",
    nameAr: "لغة الإشارة اليابانية (JSL / 日本手話)",
    nativeName: "日本手話 · 指文字",
    shortCode: "JSL",
    iso639_3: "jsl",
    region: "asia-pacific",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "اليابانية الهيراغانا 指文字 (46 مقطعاً)",
    familyAr: "عائلة الإشارة اليابانية",
    authenticityNoteAr:
      "تتكوّن أبجدية اليوبيموجي اليابانية (指文字) من 46 مقطعاً صوتياً (あ–ん) تجمع بين أشكال مستمدة من الأبجدية اليدوية وإيماءات يابانية أصيلة لشكل الحرف.",
    sampleWords: ["あいう", "さくら", "とうきょう", "ありがとう"],
    entries: JSL_ALPHABET,
  },
  {
    id: "csl",
    nameAr: "لغة الإشارة الصينية (CSL / 中国手语)",
    nativeName: "中国手语 · 汉语拼音",
    shortCode: "CSL",
    iso639_3: "csl",
    region: "asia-pacific",
    handType: "one-handed",
    scriptDirection: "ltr",
    scriptNameAr: "البينيين الصيني A–Z + ZH, CH, SH (29)",
    familyAr: "عائلة الإشارة الصينية الوطنية",
    authenticityNoteAr:
      "النظام الوطني الصيني الرسمي للأبجدية اليدوية بالبينيين (1963) بما يشمله من رموز E و G والأصوات المركبة ZH و CH و SH.",
    sampleWords: ["NIHAO", "BEIJING", "ZHONGGUO", "XIEXIE"],
    entries: CSL_ALPHABET,
  },
  {
    id: "irsl-fa",
    nameAr: "لغة الإشارة الإيرانية / الفارسية",
    nativeName: "زبان اشاره ایرانی",
    shortCode: "IrSL-FA",
    iso639_3: "psc",
    region: "arab-mideast",
    handType: "one-handed",
    scriptDirection: "rtl",
    scriptNameAr: "الفارسية الكاملة ا–ی (32)",
    familyAr: "عائلة الشرق الأوسط الفارسية",
    authenticityNoteAr:
      "تشمل جميع الحروف الفارسية الـ 32 مع التمييز الصوتي لحروف پ و چ و ژ و گ.",
    sampleWords: ["سلام", "ایران", "پدر", "گل"],
    entries: IRSL_FA_ALPHABET,
  },
  {
    id: "psl",
    nameAr: "لغة الإشارة الباكستانية / الأردية (PSL)",
    nativeName: "پاکستانی اشاروں کی زبان",
    shortCode: "PSL",
    iso639_3: "pks",
    region: "asia-pacific",
    handType: "one-handed",
    scriptDirection: "rtl",
    scriptNameAr: "الأردية الكاملة (38)",
    familyAr: "عائلة جنوب آسيا الأردية",
    authenticityNoteAr:
      "تضم الحروف الأردية الأصيلة مع الحروف الارتدادية ٹ و ڈ و ڑ و ں و ہ و ے المستخدمة في باكستان.",
    sampleWords: ["سلام", "پاکستان", "شکریہ", "دوست"],
    entries: PSL_URDU_ALPHABET,
  },
  {
    id: "is",
    nameAr: "لغة الإشارة الدولية (IS / WFD)",
    nativeName: "International Sign (WFD)",
    shortCode: "IS",
    iso639_3: "ils",
    region: "global",
    handType: "mixed",
    scriptDirection: "ltr",
    scriptNameAr: "مفردات تواصل دولية موحّدة",
    familyAr: "نظام التواصل الدولي للاتحاد العالمي للصم (WFD)",
    authenticityNoteAr:
      "نظام التواصل العالمي المعتمد في مؤتمرات الاتحاد العالمي للصم (WFD) والأمم المتحدة والألعاب الأولمبية للصم (Deaflympics)، ويجمع علامات بصرية عالية الوضوح مع التهجئة.",
    sampleWords: ["HELLO", "WELCOME", "PEACE", "FRIEND"],
    entries: INTERNATIONAL_SIGNS,
  },
];
