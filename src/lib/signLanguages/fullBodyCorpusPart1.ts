import type { FullBodyChoreography } from "../signAvatarRig3d";
import type { HandPose } from "./types";

// ============================================================================
// TYPES FOR FULL-BODY SIGN LANGUAGE CURRICULA
// ============================================================================

export type FullBodySignCategoryId =
  | "greetings"
  | "questions"
  | "daily"
  | "places_work"
  | "health_help";

export interface FullBodySignCategoryMeta {
  id: FullBodySignCategoryId;
  labelAr: string;
}

export const FULL_BODY_SIGN_CATEGORIES: FullBodySignCategoryMeta[] = [
  { id: "greetings", labelAr: "التحيات والتعارف" },
  { id: "questions", labelAr: "الأسئلة والاستفهام" },
  { id: "daily", labelAr: "التواصل اليومي" },
  { id: "places_work", labelAr: "الأماكن والبيت" },
  { id: "health_help", labelAr: "المساعدة والصحة" },
];

export interface FullBodySignItem {
  id: string;
  languageId: string;
  category: FullBodySignCategoryId;
  gloss: string;
  labelAr: string;
  spokenText: string;
  handPose: HandPose;
  choreography: FullBodyChoreography;
  /** Exact 3-step breakdown synced to locked phases [0, 0.5, 1] */
  phaseLabelsAr: [string, string, string];
  faceNoteAr: string;
  grammarTipAr: string;
}

export interface SignedDialogueTurn {
  speaker: "A" | "B";
  speakerLabelAr: string;
  ar: string;
  glossLine: string;
  /** Ordered sign IDs from THIS SAME language played sequentially by the 3D signer */
  signIds: string[];
}

export interface SignedDialogue {
  id: string;
  titleAr: string;
  situationAr: string;
  turns: SignedDialogueTurn[];
}

export interface FullBodySignLanguageCurriculum {
  id: string;
  shortCode: string;
  nameAr: string;
  nativeName: string;
  countryTagAr: string;
  spokenLangCode: string;
  handTypeAr: string;
  grammarRuleAr: string;
  contrastNoteAr: string;
  signs: FullBodySignItem[];
  dialogues: SignedDialogue[];
}

// ============================================================================
// REUSABLE ANATOMICAL HANDSHAPES (FOR ACCURATE COMPOSING)
// ============================================================================

export const P_FLAT_PALM: HandPose = {
  facing: "palm",
  thumb: "out",
  index: { ext: 1, spread: 2 },
  middle: { ext: 1, spread: 0 },
  ring: { ext: 1, spread: -2 },
  pinky: { ext: 1, spread: -4 },
};

export const P_FLAT_SIDE: HandPose = {
  facing: "side",
  rotation: 6,
  thumb: "up",
  index: { ext: 1, spread: 1 },
  middle: { ext: 1, spread: 0 },
  ring: { ext: 1, spread: -1 },
  pinky: { ext: 1, spread: -2 },
};

export const P_OPEN_FIVE: HandPose = {
  facing: "palm",
  thumb: "out",
  index: { ext: 1, spread: 14 },
  middle: { ext: 1, spread: 4 },
  ring: { ext: 1, spread: -6 },
  pinky: { ext: 1, spread: -15 },
};

export const P_INDEX_POINT: HandPose = {
  facing: "palm",
  thumb: "across",
  index: { ext: 1, spread: 0 },
  middle: { ext: 0 },
  ring: { ext: 0 },
  pinky: { ext: 0 },
};

export const P_TWO_FINGERS_H: HandPose = {
  facing: "side",
  rotation: 18,
  thumb: "across",
  index: { ext: 1, spread: 2 },
  middle: { ext: 1, spread: -2 },
  ring: { ext: 0 },
  pinky: { ext: 0 },
};

export const P_V_SIGN: HandPose = {
  facing: "palm",
  thumb: "across",
  index: { ext: 1, spread: 14 },
  middle: { ext: 1, spread: -14 },
  ring: { ext: 0 },
  pinky: { ext: 0 },
};

export const P_W_HAND: HandPose = {
  facing: "palm",
  thumb: "across",
  index: { ext: 1, spread: 12 },
  middle: { ext: 1, spread: 0 },
  ring: { ext: 1, spread: -12 },
  pinky: { ext: 0 },
};

export const P_FIST_A: HandPose = {
  facing: "palm",
  thumb: "up",
  index: { ext: 0 },
  middle: { ext: 0 },
  ring: { ext: 0 },
  pinky: { ext: 0 },
};

export const P_FIST_S: HandPose = {
  facing: "palm",
  thumb: "across",
  index: { ext: 0 },
  middle: { ext: 0 },
  ring: { ext: 0 },
  pinky: { ext: 0 },
};

export const P_C_CUP: HandPose = {
  facing: "side",
  thumb: "out",
  index: { ext: 0.65, spread: 2 },
  middle: { ext: 0.65, spread: 0 },
  ring: { ext: 0.65, spread: -2 },
  pinky: { ext: 0.65, spread: -4 },
};

export const P_O_PINCH: HandPose = {
  facing: "side",
  thumb: "pinch",
  index: { ext: 0.65, touchThumb: true },
  middle: { ext: 0.65, touchThumb: true },
  ring: { ext: 0.65, touchThumb: true },
  pinky: { ext: 0.65, touchThumb: true },
};

export const P_ILY: HandPose = {
  facing: "palm",
  thumb: "out",
  index: { ext: 1, spread: 10 },
  middle: { ext: 0 },
  ring: { ext: 0 },
  pinky: { ext: 1, spread: -14 },
};

export const P_THUMBS_UP_ON_PALM: HandPose = {
  facing: "side",
  thumb: "up",
  index: { ext: 0 },
  middle: { ext: 0 },
  ring: { ext: 0 },
  pinky: { ext: 0 },
  bodyZone: "two-hands",
  secondaryPose: {
    facing: "palm",
    pitch: -72,
    rotation: 0,
    thumb: "out",
    index: { ext: 1, spread: 2 },
    middle: { ext: 1, spread: 0 },
    ring: { ext: 1, spread: -2 },
    pinky: { ext: 1, spread: -4 },
    handedness: "left",
  },
};

export const P_OPEN_TWO_PALMS: HandPose = {
  facing: "palm",
  pitch: -38,
  thumb: "out",
  index: { ext: 1, spread: 12 },
  middle: { ext: 1, spread: 4 },
  ring: { ext: 1, spread: -4 },
  pinky: { ext: 1, spread: -12 },
  bodyZone: "two-hands",
  secondaryPose: {
    facing: "palm",
    pitch: -38,
    thumb: "out",
    index: { ext: 1, spread: 12 },
    middle: { ext: 1, spread: 4 },
    ring: { ext: 1, spread: -4 },
    pinky: { ext: 1, spread: -12 },
    handedness: "left",
  },
};

export const P_ROOF_HANDS: HandPose = {
  facing: "side",
  rotation: 36,
  thumb: "out",
  index: { ext: 1, spread: 2 },
  middle: { ext: 1, spread: 0 },
  ring: { ext: 1, spread: -2 },
  pinky: { ext: 1, spread: -4 },
  bodyZone: "two-hands",
  secondaryPose: {
    facing: "side",
    rotation: -36,
    thumb: "out",
    index: { ext: 1, spread: 2 },
    middle: { ext: 1, spread: 0 },
    ring: { ext: 1, spread: -2 },
    pinky: { ext: 1, spread: -4 },
    handedness: "left",
  },
};

// ============================================================================
// 1. ARABIC SIGN LANGUAGE (ArSL — لغة الإشارة العربية الموحدة)
// ============================================================================

const ARSL_CURRICULUM: FullBodySignLanguageCurriculum = {
  id: "arsl",
  shortCode: "ArSL",
  nameAr: "لغة الإشارة العربية الموحدة",
  nativeName: "الإشارة العربية",
  countryTagAr: "العالم العربي",
  spokenLangCode: "ar",
  handTypeAr: "يد واحدة + يدين للجمل",
  grammarRuleAr:
    "تبدأ الجملة بالموضوع أو الزمن ثم الفعل، وتعتمد الأسئلة على حركة الحاجبين وميل الرأس وليس على أدوات صرفية فقط.",
  contrastNoteAr:
    "معتمدة على القاموس الإشاري العربي الموحد — إشاراتها مستقلة تماماً عن الأمريكية والبريطانية وتعكس الثقافة العربية (مثل السلام عليكم وأهلاً وسهلاً).",
  signs: [
    {
      id: "arsl-salam",
      languageId: "arsl",
      category: "greetings",
      gloss: "السلام-عليكم",
      labelAr: "السلام عليكم",
      spokenText: "السلام عليكم",
      handPose: { ...P_FLAT_PALM, facing: "back", pitch: -16 },
      choreography: {
        durationSec: 2.3,
        expression: "smile",
        expressionLabelAr: "ابتسامة دافئة مع إيماءة احترام خفيفة",
        frames: [
          { rAnchor: "forehead", rOffset: [-0.02, 0.02, 0.02], headTilt: [0.04, 0, 0] },
          { rAnchor: "out-forward", rOffset: [-0.04, 0.28, -0.08], rWristRot: [0.22, 0.15, 0] },
          { rAnchor: "out-forward", rOffset: [-0.08, 0.04, 0.02], rWristRot: [0.3, 0.25, 0] },
        ],
      },
      phaseLabelsAr: [
        "ارفع اليد اليمنى مفرودة قرب الجبهة بأصابع مضمومة",
        "حرّك اليد بسلاسة للأمام والأسفل بزاوية ترحيبية",
        "أنهِ الحركة ببسط الكف للأمام مع ابتسامة واضحة",
      ],
      faceNoteAr: "ابتسم وانظر مباشرة إلى عينَي المخاطب — التحية بلا ابتسامة تبدو رسمية جافة.",
      grammarTipAr: "تُستخدم في بداية كل لقاء عربي، ويُرد عليها بنفس الحركة مع إيماءة رأس.",
    },
    {
      id: "arsl-ahlan",
      languageId: "arsl",
      category: "greetings",
      gloss: "أهلاً-وسهلاً",
      labelAr: "أهلاً وسهلاً",
      spokenText: "أهلاً وسهلاً",
      handPose: P_OPEN_TWO_PALMS,
      choreography: {
        durationSec: 2.4,
        expression: "smile",
        expressionLabelAr: "ابتسامة واسعة وانفتاح بالصدر ترحيباً",
        twoHanded: true,
        frames: [
          {
            rAnchor: "out-forward",
            rOffset: [-0.14, 0.02, -0.06],
            lAnchor: "neutral-left",
            lOffset: [0.06, 0.04, 0.14],
          },
          {
            rAnchor: "chest",
            rOffset: [-0.12, 0.04, 0.12],
            lAnchor: "chest",
            lOffset: [0.16, 0.04, 0.12],
            torsoLean: 0.05,
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.06, 0.06, 0.08],
            lAnchor: "neutral-left",
            lOffset: [0.06, 0.06, 0.08],
          },
        ],
      },
      phaseLabelsAr: [
        "افتح كلتا اليدين للأمام براحتين متجهتين للأعلى",
        "اسحب اليدين بانسيابية باتجاه الصدر بحركة احتضان ترحيبي",
        "ثبّت اليدين برفق أمام الصدر مع ابتسامة مشرقة",
      ],
      faceNoteAr: "ارفع الحاجبين قليلاً مع ابتسامة ترحيبية دافئة.",
      grammarTipAr: "تُستخدم للترحيب بضيف أو صديق عند الدخول أو بعد التعارف.",
    },
    {
      id: "arsl-shukran",
      languageId: "arsl",
      category: "greetings",
      gloss: "شكراً",
      labelAr: "شكراً",
      spokenText: "شكراً جزيلاً",
      handPose: { ...P_FLAT_PALM, pitch: -24 },
      choreography: {
        durationSec: 2.1,
        expression: "nod",
        expressionLabelAr: "ابتسامة امتنان وإيماءة رأس لطيفة",
        frames: [
          { rAnchor: "chin", rOffset: [0, 0.02, 0.0] },
          { rAnchor: "out-forward", rOffset: [0.04, 0.24, -0.08], rWristRot: [0.24, 0, 0] },
          { rAnchor: "out-forward", rOffset: [0.04, 0.04, 0.02], rWristRot: [0.34, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "ضع أطراف أصابع اليد اليمنى المفرودة على الذقن",
        "حرّك الكف للأمام باتجاه الشخص الآخر بسلاسة",
        "أكمل الإشارة بإمالة خفيفة للرأس تعبيراً عن الامتنان",
      ],
      faceNoteAr: "إيماءة الرأس الخفيفة مع الابتسامة تضاعف وضوح معنى الامتنان.",
      grammarTipAr: "لتقول «شكراً جزيلاً» استخدم كلتا اليدين معاً من الذقن للأمام.",
    },
    {
      id: "arsl-minfadlak",
      languageId: "arsl",
      category: "greetings",
      gloss: "من-فضلك",
      labelAr: "من فضلك / لو سمحت",
      spokenText: "من فضلك",
      handPose: { ...P_FLAT_PALM, facing: "back" },
      choreography: {
        durationSec: 2.4,
        expression: "smile",
        expressionLabelAr: "تعبير مهذب ولطيف مع ميل خفيف للأمام",
        frames: [
          { rAnchor: "chest", rOffset: [0, 0.08, 0.02] },
          { rAnchor: "chest", rOffset: [-0.14, -0.04, 0.04], torsoLean: 0.04 },
          { rAnchor: "chest", rOffset: [0.1, -0.02, 0.03] },
        ],
      },
      phaseLabelsAr: [
        "ضع راحة اليد اليمنى المفرودة برفق على منتصف الصدر",
        "حرّك الكف بحركة دائرية ناعمة على الصدر",
        "أكمل الدائرة ببطء مع تعبير وجه مهذب وودود",
      ],
      faceNoteAr: "تعبير اللطف والهدوء يميز الطلب المؤدب عن الأمر.",
      grammarTipAr: "توضع في بداية الطلب أو نهايته مثل: «من فضلك — ماء — أريد».",
    },
    {
      id: "arsl-kaifa-haluk",
      languageId: "arsl",
      category: "questions",
      gloss: "كيف-حالك؟",
      labelAr: "كيف حالك؟",
      spokenText: "كيف حالك؟",
      handPose: P_OPEN_TWO_PALMS,
      choreography: {
        durationSec: 2.3,
        expression: "question-wh",
        expressionLabelAr: "تقطيب خفيف للحاجبين وميل الرأس للاستفهام",
        twoHanded: true,
        frames: [
          {
            rAnchor: "chest",
            rOffset: [-0.14, 0.0, 0.14],
            lAnchor: "chest",
            lOffset: [0.16, 0.0, 0.14],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.06, 0.04, 0.12],
            rWristRot: [0, 0.25, -0.18],
            lAnchor: "neutral-left",
            lOffset: [0.06, 0.04, 0.12],
            lWristRot: [0, -0.25, 0.18],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.1, 0.08, 0.14],
            lAnchor: "neutral-left",
            lOffset: [0.1, 0.08, 0.14],
            headTilt: [0.08, 0, -0.07],
          },
        ],
      },
      phaseLabelsAr: [
        "ابدأ بكلتا اليدين أمام الصدر بأصابع مفتوحة",
        "اقلب راحتي اليدين للأعلى وللخارج بحركة تساؤل واضحة",
        "ثبّت النظرة مع ميل بسيط للرأس انتظاراً للجواب",
      ],
      faceNoteAr: "السؤال في لغة الإشارة العربية يُقرأ من الحاجبين وميل الرأس قبل حركة اليدين.",
      grammarTipAr: "للإجابة «بخير الحمد لله»: ارفع الإبهام للأعلى أو ضع اليد على القلب ثم ارفعها.",
    },
    {
      id: "arsl-ma-ismuk",
      languageId: "arsl",
      category: "questions",
      gloss: "اسم — أنت — ما؟",
      labelAr: "ما اسمك؟",
      spokenText: "ما اسمك؟",
      handPose: P_TWO_FINGERS_H,
      choreography: {
        durationSec: 2.3,
        expression: "question-wh",
        expressionLabelAr: "تقطيب الحاجبين للسؤال عن معلومة (ما/من)",
        frames: [
          { rAnchor: "forehead", rOffset: [-0.04, 0.0, 0.02] },
          { rAnchor: "neutral-center", rOffset: [-0.04, 0.28, 0.08], rWristRot: [0.2, 0, 0] },
          { rAnchor: "out-forward", rOffset: [0.02, 0.14, 0.02], headTilt: [0.08, 0, -0.06] },
        ],
      },
      phaseLabelsAr: [
        "ارفع السبابة والوسطى معاً قرب الجبهة (إشارة الاسم)",
        "مدّ الإصبعين للأمام باتجاه المخاطب",
        "أكمل بحركة استفهام واضحة بالحاجبين لمعنى «ما اسمك؟»",
      ],
      faceNoteAr: "اخفض الحاجبين قليلاً ومِل الرأس للأمام — هذه علامة السؤال الاستفهامي.",
      grammarTipAr: "لتقول «اسمي ...»: المس الجبهة ثم أشِر لصدرك ثم هجّئ حروف اسمك.",
    },
    {
      id: "arsl-ayna",
      languageId: "arsl",
      category: "questions",
      gloss: "أين؟",
      labelAr: "أين؟",
      spokenText: "أين؟",
      handPose: P_INDEX_POINT,
      choreography: {
        durationSec: 2.0,
        expression: "question-wh",
        expressionLabelAr: "تقطيب الحاجبين للبحث والسؤال عن المكان",
        frames: [
          { rAnchor: "neutral-right", rOffset: [-0.12, 0.08, 0.06], rWristRot: [0, 0, -0.24] },
          { rAnchor: "neutral-right", rOffset: [0.1, 0.08, 0.06], rWristRot: [0, 0, 0.24] },
          { rAnchor: "neutral-right", rOffset: [-0.1, 0.08, 0.06], rWristRot: [0, 0, -0.2] },
        ],
      },
      phaseLabelsAr: [
        "ارفع السبابة اليمنى للأعلى أمام الكتف الأيمن",
        "حرّك السبابة يميناً ويساراً بحركة سريعة واضحة",
        "حافظ على تعبير السؤال بالحاجبين طوال الحركة",
      ],
      faceNoteAr: "لا ترفع الحاجبين؛ أسئلة «أين/متى/ماذا» تتطلب تقطيباً خفيفاً في الحاجبين.",
      grammarTipAr: "في الجملة العربية الإشارية توضع «أين» غالباً في النهاية: «مستشفى — أين؟».",
    },
    {
      id: "arsl-naam",
      languageId: "arsl",
      category: "daily",
      gloss: "نعم",
      labelAr: "نعم",
      spokenText: "نعم",
      handPose: P_FIST_S,
      choreography: {
        durationSec: 1.9,
        expression: "nod",
        expressionLabelAr: "إيماءة رأس متزامنة بالتأكيد",
        frames: [
          { rAnchor: "neutral-right", rOffset: [0, 0.14, 0.02], rWristRot: [-0.14, 0, 0] },
          { rAnchor: "neutral-right", rOffset: [0, 0.02, 0.08], rWristRot: [0.42, 0, 0] },
          { rAnchor: "neutral-right", rOffset: [0, 0.12, 0.02], rWristRot: [-0.08, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "اقبض اليد اليمنى وارفعها بمستوى الكتف",
        "أمل المعصم للأمام وللأسفل كحركة إيماءة الرأس",
        "كرّر الإيماءة مرة ثانية بالتزامن مع هز الرأس بالإيجاب",
      ],
      faceNoteAr: "تزامن إيماءة الرأس مع المعصم يجعل الإجابة طبيعية 100%.",
      grammarTipAr: "للتأكيد القوي «طبعاً / أكيد» تكون الحركة أسرع وأكثر حزماً.",
    },
    {
      id: "arsl-la",
      languageId: "arsl",
      category: "daily",
      gloss: "لا",
      labelAr: "لا",
      spokenText: "لا",
      handPose: P_INDEX_POINT,
      choreography: {
        durationSec: 1.9,
        expression: "shake",
        expressionLabelAr: "هز الرأس جانباً للنفي القاطع",
        frames: [
          { rAnchor: "neutral-right", rOffset: [-0.1, 0.14, 0.06], rWristRot: [0, 0, -0.28] },
          { rAnchor: "neutral-right", rOffset: [0.1, 0.14, 0.06], rWristRot: [0, 0, 0.28] },
          { rAnchor: "neutral-right", rOffset: [-0.08, 0.14, 0.06], rWristRot: [0, 0, -0.22] },
        ],
      },
      phaseLabelsAr: [
        "ارفع السبابة اليمنى أمام الكتف مع ضم بقية الأصابع",
        "لوّح بالسبابة يميناً ويساراً بوضوح",
        "رافق الحركة بهز الرأس جانباً لتأكيد النفي",
      ],
      faceNoteAr: "هز الرأس جانباً عنصر نحوي أساسي في النفي.",
      grammarTipAr: "يمكن نفي أي فعل في الإشارة العربية بهز الرأس أثناء أداء الفعل نفسه.",
    },
    {
      id: "arsl-afham",
      languageId: "arsl",
      category: "daily",
      gloss: "أفهم",
      labelAr: "أنا أفهم",
      spokenText: "أنا أفهم",
      handPose: P_INDEX_POINT,
      choreography: {
        durationSec: 2.0,
        expression: "nod",
        expressionLabelAr: "انفراج الوجه وإيماءة فهم واضحة",
        frames: [
          { rAnchor: "temple", rOffset: [0, -0.02, 0.04], rWristRot: [0.22, 0, 0] },
          { rAnchor: "temple", rOffset: [-0.04, 0.1, 0.06], rWristRot: [-0.12, 0, 0] },
          { rAnchor: "temple", rOffset: [-0.02, 0.12, 0.06], rWristRot: [-0.12, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "ارفع اليد اليمنى بمحاذاة الصدغ قرب الرأس",
        "افرد السبابة للأعلى بحركة سريعة كإضاءة الفكرة",
        "أومئ برأسك إيجاباً لتأكيد الفهم",
      ],
      faceNoteAr: "ابتسامة الارتياح والإيماءة تعني «فهمت»، بينما هز الرأس معها يعني «لا أفهم»!",
      grammarTipAr: "لـ «لا أفهم» أدِّ نفس موقع الصدغ مع هز الرأس وتقطيب الحاجبين.",
    },
    {
      id: "arsl-water",
      languageId: "arsl",
      category: "daily",
      gloss: "ماء",
      labelAr: "ماء / شرب",
      spokenText: "أريد ماء",
      handPose: P_C_CUP,
      choreography: {
        durationSec: 2.1,
        expression: "neutral",
        expressionLabelAr: "تعبير هادئ مع إمالة خفيفة للرأس للخلف كالشرب",
        frames: [
          { rAnchor: "neutral-center", rOffset: [-0.06, 0.18, 0.08] },
          { rAnchor: "mouth", rOffset: [-0.02, -0.02, 0.08], rWristRot: [-0.42, 0, 0], headTilt: [-0.08, 0, 0] },
          { rAnchor: "mouth", rOffset: [-0.02, -0.04, 0.06], rWristRot: [-0.55, 0, 0], headTilt: [-0.1, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "شكّل باليد اليمنى هيئة إمساك كأس ماء (حرف C)",
        "ارفع اليد نحو الفم بسلاسة",
        "أمل المعصم قليلاً كحركة الشرب بوضوح",
      ],
      faceNoteAr: "يمكن فتح الفم قليلاً مع ميل خفيف للرأس لتمثيل الشرب بوضوح.",
      grammarTipAr: "لطلب الماء بلطف: «من فضلك — ماء».",
    },
    {
      id: "arsl-bayt",
      languageId: "arsl",
      category: "places_work",
      gloss: "بيت / منزل",
      labelAr: "بيت / منزل",
      spokenText: "منزل",
      handPose: P_ROOF_HANDS,
      choreography: {
        durationSec: 2.3,
        expression: "neutral",
        expressionLabelAr: "تعبير هادئ متوازن أثناء تشكيل السقف والجدران",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-roof",
            rOffset: [0.06, 0.06, 0.04],
            lAnchor: "two-hands-roof",
            lOffset: [0.24, 0.06, 0.04],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [0.06, 0.24, 0.04],
            lAnchor: "neutral-left",
            lOffset: [-0.06, 0.24, 0.04],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [0.08, 0.0, 0.04],
            lAnchor: "neutral-left",
            lOffset: [-0.08, 0.0, 0.04],
          },
        ],
      },
      phaseLabelsAr: [
        "أوصِل أطراف أصابع اليدين للأعلى لتشكيل سقف البيت (مثلث)",
        "افصل اليدين للجانبين برسم انحدار السقف",
        "انزل باليدين عمودياً للأسفل لتمثيل جدران المنزل",
      ],
      faceNoteAr: "تعبير هادئ ونظرة مستقيمة نحو المخاطب.",
      grammarTipAr: "إشارة بصرية واضحة تشترك في بنيتها المكانية مع عدة لغات إشارة عربية.",
    },
    {
      id: "arsl-help",
      languageId: "arsl",
      category: "health_help",
      gloss: "مساعدة / ساعدني",
      labelAr: "ساعدني / مساعدة",
      spokenText: "ساعدني من فضلك",
      handPose: P_THUMBS_UP_ON_PALM,
      choreography: {
        durationSec: 2.1,
        expression: "urgent",
        expressionLabelAr: "تعبير واضح وحازم لطلب المساعدة",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.02, -0.06, 0.02],
            lAnchor: "two-hands-stack",
            lOffset: [0.06, -0.18, 0.02],
          },
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.02, 0.16, 0.08],
            lAnchor: "two-hands-stack",
            lOffset: [0.06, 0.04, 0.08],
          },
          {
            rAnchor: "chest",
            rOffset: [-0.04, 0.18, 0.14],
            lAnchor: "chest",
            lOffset: [0.06, 0.06, 0.14],
          },
        ],
      },
      phaseLabelsAr: [
        "افرد كف اليد اليسرى للأعلى وضع قبضة اليد اليمنى (الإبهام للأعلى) فوقها",
        "ارفع اليدين معاً للأعلى بحركة دعم متزامنة",
        "اتجه باليدين قليلاً نحو صدرك لتعني «ساعدني أنا»",
      ],
      faceNoteAr: "اتجاه الحركة يغيّر الفاعل: نحو صدرك = ساعدني، وللأمام = أساعدك!",
      grammarTipAr: "تسمى هذه «الأفعال الاتجاهية» وهي من أجمل قواعد لغة الإشارة.",
    },
    {
      id: "arsl-hospital",
      languageId: "arsl",
      category: "health_help",
      gloss: "مستشفى",
      labelAr: "مستشفى / طبيب",
      spokenText: "مستشفى",
      handPose: P_TWO_FINGERS_H,
      choreography: {
        durationSec: 2.2,
        expression: "urgent",
        expressionLabelAr: "تعبير جاد واضح أثناء الإشارة الطبية",
        twoHanded: true,
        frames: [
          {
            rAnchor: "shoulder-left",
            rOffset: [-0.08, -0.02, 0.12],
            lAnchor: "neutral-left",
            lOffset: [-0.02, -0.16, -0.02],
          },
          {
            rAnchor: "shoulder-left",
            rOffset: [-0.08, -0.18, 0.12],
            lAnchor: "neutral-left",
            lOffset: [-0.02, -0.16, -0.02],
          },
          {
            rAnchor: "shoulder-left",
            rOffset: [0.04, -0.1, 0.12],
            lAnchor: "neutral-left",
            lOffset: [-0.02, -0.16, -0.02],
          },
        ],
      },
      phaseLabelsAr: [
        "ضم السبابة والوسطى لليد اليمنى وقرّبهما من أعلى الذراع اليسرى",
        "ارسم خطاً عمودياً قصيراً للأسفل على أعلى الذراع اليسرى",
        "ارسم خطاً أفقياً متقاطعاً (شارة الإسعاف/الهلال الطبي)",
      ],
      faceNoteAr: "إذا كنت تسأل «أين المستشفى؟» أضف إشارة «أين» بعدها مع تقطيب الحاجبين.",
      grammarTipAr: "لجملة طوارئ سريعة: «ساعدني — مستشفى — أين؟».",
    },
  ],
  dialogues: [
    {
      id: "arsl-dlg-1",
      titleAr: "التعارف والترحيب الأول",
      situationAr: "مقابلة شخص أصم للمرة الأولى والترحيب به بلغة الإشارة العربية",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "السلام عليكم، أهلاً وسهلاً! كيف حالك؟",
          glossLine: "السلام-عليكم · أهلاً-وسهلاً · كيف-حالك؟",
          signIds: ["arsl-salam", "arsl-ahlan", "arsl-kaifa-haluk"],
        },
        {
          speaker: "B",
          speakerLabelAr: "المُحاور",
          ar: "شكراً! ما اسمك؟",
          glossLine: "شكراً · اسم — أنت — ما؟",
          signIds: ["arsl-shukran", "arsl-ma-ismuk"],
        },
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "نعم، أنا أفهم — شكراً لك!",
          glossLine: "نعم · أفهم · شكراً",
          signIds: ["arsl-naam", "arsl-afham", "arsl-shukran"],
        },
      ],
    },
    {
      id: "arsl-dlg-2",
      titleAr: "طلب المساعدة والوصول للمستشفى",
      situationAr: "موقف طارئ تحتاج فيه لطلب المساعدة والسؤال عن المستشفى",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "من فضلك ساعدني — أين المستشفى؟",
          glossLine: "من-فضلك · ساعدني · مستشفى · أين؟",
          signIds: ["arsl-minfadlak", "arsl-help", "arsl-hospital", "arsl-ayna"],
        },
        {
          speaker: "B",
          speakerLabelAr: "المُسعِف",
          ar: "نعم، أفهمك — هل تريد ماء؟",
          glossLine: "نعم · أفهم · ماء؟",
          signIds: ["arsl-naam", "arsl-afham", "arsl-water"],
        },
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "نعم من فضلك، شكراً جزيلاً.",
          glossLine: "نعم · من-فضلك · شكراً",
          signIds: ["arsl-naam", "arsl-minfadlak", "arsl-shukran"],
        },
      ],
    },
    {
      id: "arsl-dlg-3",
      titleAr: "في المنزل والضيافة",
      situationAr: "حوار يومي لطيف عند استضافة صديق في المنزل",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "المُضيف",
          ar: "أهلاً وسهلاً في البيت! هل تريد ماء؟",
          glossLine: "أهلاً-وسهلاً · بيت · ماء؟",
          signIds: ["arsl-ahlan", "arsl-bayt", "arsl-water"],
        },
        {
          speaker: "B",
          speakerLabelAr: "الضيف",
          ar: "لا شكراً، كيف حالك؟",
          glossLine: "لا · شكراً · كيف-حالك؟",
          signIds: ["arsl-la", "arsl-shukran", "arsl-kaifa-haluk"],
        },
      ],
    },
  ],
};

// ============================================================================
// 2. AMERICAN SIGN LANGUAGE (ASL — لغة الإشارة الأمريكية)
// ============================================================================

const ASL_CURRICULUM: FullBodySignLanguageCurriculum = {
  id: "asl",
  shortCode: "ASL",
  nameAr: "لغة الإشارة الأمريكية",
  nativeName: "American Sign Language",
  countryTagAr: "أمريكا وكندا",
  spokenLangCode: "en",
  handTypeAr: "يد واحدة أساساً (عائلة فرنسية)",
  grammarRuleAr:
    "تتبع بنية (الزمن — الموضوع — التعليق Topic-Comment): تُرفع الحواجب لأسئلة نعم/لا، وتُخفض وتُقطّب لأسئلة WHAT/WHERE/WHO.",
  contrastNoteAr:
    "تختلف تماماً عن البريطانية BSL! مثلاً كلمة WATER في ASL تُؤدى بحرف W يلمس الذقن، و I-LOVE-YOU بحرف واحد I+L+Y بيد واحدة.",
  signs: [
    {
      id: "asl-hello",
      languageId: "asl",
      category: "greetings",
      gloss: "HELLO",
      labelAr: "مرحباً (Hello)",
      spokenText: "Hello",
      handPose: { ...P_FLAT_PALM, facing: "side", rotation: 10 },
      choreography: {
        durationSec: 2.0,
        expression: "smile",
        expressionLabelAr: "ابتسامة ودودة وتواصل بصري مباشر",
        frames: [
          { rAnchor: "temple", rOffset: [0.02, 0.04, 0.04] },
          { rAnchor: "high-wave", rOffset: [0.08, 0.1, 0.1], rWristRot: [0, 0.2, -0.18] },
          { rAnchor: "high-wave", rOffset: [-0.04, 0.06, 0.14], rWristRot: [0, 0.25, -0.25] },
        ],
      },
      phaseLabelsAr: [
        "ضع جانب اليد اليمنى المفرودة قرب الجبهة/الصدغ (كالتحية العسكرية الخفيفة)",
        "حرّك اليد للخارج وللأمام بانسيابية باتجاه الشخص",
        "أنهِ الحركة بفتح اليد للأمام مع ابتسامة ترحيبية",
      ],
      faceNoteAr: "ابتسامة طبيعية مع رفع خفيف في الحاجبين لإظهار الود.",
      grammarTipAr: "في ASL هذه هي التحية القياسية للكبار والمواقف الرسمية وغير الرسمية.",
    },
    {
      id: "asl-thankyou",
      languageId: "asl",
      category: "greetings",
      gloss: "THANK-YOU",
      labelAr: "شكراً (Thank you)",
      spokenText: "Thank you",
      handPose: { ...P_FLAT_PALM, pitch: -24 },
      choreography: {
        durationSec: 2.0,
        expression: "nod",
        expressionLabelAr: "ابتسامة امتنان وإيماءة رأس خفيفة",
        frames: [
          { rAnchor: "chin", rOffset: [0, 0.01, 0.0] },
          { rAnchor: "out-forward", rOffset: [0.02, 0.26, -0.06], rWristRot: [0.28, 0, 0] },
          { rAnchor: "out-forward", rOffset: [0.02, 0.04, 0.02], rWristRot: [0.38, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "المس الذقن بأطراف أصابع اليد اليمنى المفرودة",
        "انزل باليد للأمام باتجاه الشخص الآخر في قوس سلس",
        "أنهِ الحركة بكف موجه للأعلى قليلاً مع إيماءة شكر",
      ],
      faceNoteAr: "احرص أن تبدأ من الذقن وليس الرقبة، مع ابتسامة صادقة.",
      grammarTipAr: "لـ «YOU'RE WELCOME» تُستخدم نفس الإشارة غالباً أو حركة مسح للأمام.",
    },
    {
      id: "asl-please",
      languageId: "asl",
      category: "greetings",
      gloss: "PLEASE",
      labelAr: "من فضلك (Please)",
      spokenText: "Please",
      handPose: { ...P_FLAT_PALM, facing: "back" },
      choreography: {
        durationSec: 2.2,
        expression: "smile",
        expressionLabelAr: "تعبير مهذب دافئ على الوجه",
        frames: [
          { rAnchor: "chest", rOffset: [0, 0.08, 0.02] },
          { rAnchor: "chest", rOffset: [-0.14, -0.04, 0.04] },
          { rAnchor: "chest", rOffset: [0.1, -0.02, 0.03] },
        ],
      },
      phaseLabelsAr: [
        "ضع الكف الأيمن المفرود (شكل B) على منتصف الصدر",
        "ارسم دائرة ناعمة باتجاه عقارب الساعة على الصدر",
        "حافظ على تعبير وجه لطيف ومهذب",
      ],
      faceNoteAr: "الفرق بين PLEASE و SORRY في ASL هو شكل اليد فقط: كف مفتوح لـ PLEASE، وقبضة A لـ SORRY!",
      grammarTipAr: "لا تقبض يدك أبداً عند قول PLEASE وإلا تحولت إلى SORRY.",
    },
    {
      id: "asl-sorry",
      languageId: "asl",
      category: "greetings",
      gloss: "SORRY",
      labelAr: "آسف (Sorry)",
      spokenText: "I am sorry",
      handPose: { ...P_FIST_A, facing: "back" },
      choreography: {
        durationSec: 2.3,
        expression: "sorry",
        expressionLabelAr: "حواجب متعاطفة مع تعبير اعتذار صادق وميل بسيط للرأس",
        frames: [
          { rAnchor: "chest", rOffset: [0, 0.08, 0.02] },
          { rAnchor: "chest", rOffset: [-0.12, -0.04, 0.04] },
          { rAnchor: "chest", rOffset: [0.1, -0.02, 0.03] },
        ],
      },
      phaseLabelsAr: [
        "شكّل قبضة حرف A (الإبهام ملاصق للجانب) وضعها على الصدر",
        "حرّك القبضة بدائرة بطيئة على منتصف الصدر",
        "أظهر تعبير الأسف بوضوح على الوجه والحاجبين",
      ],
      faceNoteAr: "تعبير الأسف على الوجه ضروري في ASL؛ الابتسامة مع إشارة SORRY تبدو ساخرة!",
      grammarTipAr: "للمقارنة: SORRY = قبضة A على الصدر، بينما PLEASE = كف مفتوح على الصدر.",
    },
    {
      id: "asl-name",
      languageId: "asl",
      category: "questions",
      gloss: "NAME",
      labelAr: "الاسم (Name)",
      spokenText: "What is your name?",
      handPose: {
        ...P_TWO_FINGERS_H,
        bodyZone: "two-hands",
        secondaryPose: {
          facing: "side",
          rotation: -18,
          thumb: "across",
          index: { ext: 1, spread: 2 },
          middle: { ext: 1, spread: -2 },
          ring: { ext: 0 },
          pinky: { ext: 0 },
          handedness: "left",
        },
      },
      choreography: {
        durationSec: 2.0,
        expression: "question-wh",
        expressionLabelAr: "تقطيب خفيف للحاجبين عند السؤال: YOUR NAME WHAT?",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.04, 0.08, 0.02],
            lAnchor: "two-hands-stack",
            lOffset: [0.06, -0.06, 0.04],
          },
          {
            rAnchor: "two-hands-stack",
            rOffset: [0.0, -0.02, 0.04],
            lAnchor: "two-hands-stack",
            lOffset: [0.04, -0.06, 0.04],
          },
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.03, 0.06, 0.02],
            lAnchor: "two-hands-stack",
            lOffset: [0.06, -0.06, 0.04],
          },
        ],
      },
      phaseLabelsAr: [
        "شكّل حرف H (السبابة والوسطى ممدودتان معاً) بكلتا اليدين",
        "انقر بأصبعي اليد اليمنى فوق أصبعي اليد اليسرى بتقاطع خفيف (مرتين)",
        "للسؤال «ما اسمك؟» أضف تقطيب الحاجبين (YOUR NAME WHAT?)",
      ],
      faceNoteAr: "قارنها مع البريطانية BSL: في ASL تنقر إصبعي H معاً أمام الصدر، أما في BSL فتبدأ من الجبهة!",
      grammarTipAr: "في ASL يكون ترتيب السؤال: YOUR NAME WHAT (وليس What is your name).",
    },
    {
      id: "asl-what",
      languageId: "asl",
      category: "questions",
      gloss: "WHAT?",
      labelAr: "ماذا؟ (What?)",
      spokenText: "What?",
      handPose: P_OPEN_TWO_PALMS,
      choreography: {
        durationSec: 2.0,
        expression: "question-wh",
        expressionLabelAr: "تقطيب واضح للحاجبين وميل خفيف للرأس للأمام",
        twoHanded: true,
        frames: [
          {
            rAnchor: "neutral-right",
            rOffset: [-0.08, 0, 0.08],
            lAnchor: "neutral-left",
            lOffset: [0.08, 0, 0.08],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [0.08, 0.02, 0.1],
            lAnchor: "neutral-left",
            lOffset: [-0.08, 0.02, 0.1],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.08, 0, 0.08],
            lAnchor: "neutral-left",
            lOffset: [0.08, 0, 0.08],
          },
        ],
      },
      phaseLabelsAr: [
        "افتح راحتي اليدين للأعلى أمام الجسم بأصابع منفرجة قليلاً",
        "هزّ اليدين معاً جانباً بحركة استفهام سريعة",
        "قطّب الحاجبين بوضوح (قاعدة WH في ASL)",
      ],
      faceNoteAr: "تقطيب الحاجبين إلزامي في كل أسئلة WH في ASL (What / Where / Who / Why).",
      grammarTipAr: "تقع كلمة الاستفهام WHAT غالباً في نهاية الجملة بـ ASL.",
    },
    {
      id: "asl-where",
      languageId: "asl",
      category: "questions",
      gloss: "WHERE?",
      labelAr: "أين؟ (Where?)",
      spokenText: "Where?",
      handPose: P_INDEX_POINT,
      choreography: {
        durationSec: 1.9,
        expression: "question-wh",
        expressionLabelAr: "تقطيب الحاجبين وإمالة الرأس للاستفسار عن المكان",
        frames: [
          { rAnchor: "neutral-right", rOffset: [-0.1, 0.12, 0.06], rWristRot: [0, 0, -0.26] },
          { rAnchor: "neutral-right", rOffset: [0.1, 0.12, 0.06], rWristRot: [0, 0, 0.26] },
          { rAnchor: "neutral-right", rOffset: [-0.08, 0.12, 0.06], rWristRot: [0, 0, -0.22] },
        ],
      },
      phaseLabelsAr: [
        "ارفع السبابة اليمنى عمودياً أمام الكتف",
        "حرّكها يميناً ويساراً بتأرجح واضح من المعصم",
        "قطّب الحاجبين لإتمام صيغة السؤال",
      ],
      faceNoteAr: "بدون تقطيب الحاجبين قد تُفهم خطأً كإشارة «لا» أو إشارة توجيهية!",
      grammarTipAr: "مثال حقيقي بـ ASL: HOSPITAL WHERE؟ (تقطيب حاجبين).",
    },
    {
      id: "asl-understand",
      languageId: "asl",
      category: "daily",
      gloss: "UNDERSTAND",
      labelAr: "أفهم (Understand)",
      spokenText: "I understand",
      handPose: P_INDEX_POINT,
      choreography: {
        durationSec: 1.9,
        expression: "nod",
        expressionLabelAr: "إيماءة رأس واثقة مع فتح العينين (فكرة أضاءت!)",
        frames: [
          { rAnchor: "temple", rOffset: [0, -0.04, 0.04], rWristRot: [0.24, 0, 0] },
          { rAnchor: "temple", rOffset: [-0.02, 0.12, 0.06], rWristRot: [-0.14, 0, 0] },
          { rAnchor: "temple", rOffset: [-0.02, 0.14, 0.06], rWristRot: [-0.14, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "ضع اليد قرب الصدغ الأيمن والسبابة مهيأة للانطلاق",
        "انقر بالسبابة للأعلى بسرعة (كالمصباح الذي يضيء)",
        "أومئ بالرأس للتأكيد، أو هز الرأس لـ DON'T-UNDERSTAND",
      ],
      faceNoteAr: "للسؤال «هل تفهم؟» (UNDERSTAND?) ارفع الحاجبين للأعلى!",
      grammarTipAr: "حركة واحدة مع تعبيرين مختلفين تعطي: أفهم (إيماءة) / لا أفهم (هز رأس) / هل تفهم؟ (رفع حاجبين).",
    },
    {
      id: "asl-water",
      languageId: "asl",
      category: "daily",
      gloss: "WATER",
      labelAr: "ماء (Water — بحرف W)",
      spokenText: "Water",
      handPose: P_W_HAND,
      choreography: {
        durationSec: 2.0,
        expression: "neutral",
        expressionLabelAr: "تعبير طبيعي مع نطق خفيف لكلمة Water",
        frames: [
          { rAnchor: "chin", rOffset: [-0.02, 0.02, 0.08] },
          { rAnchor: "chin", rOffset: [0, 0.0, -0.01] },
          { rAnchor: "chin", rOffset: [-0.02, 0.02, 0.07] },
        ],
      },
      phaseLabelsAr: [
        "شكّل حرف W (السبابة والوسطى والبنصر ممدودة ومفرّقة)",
        "انقر بجانب السبابة على الذقن مرتين برفق",
        "انتبه: هذه خاصة بـ ASL (وتختلف تماماً عن C-cup في BSL)",
      ],
      faceNoteAr: "هذا أكبر دليل على عدم الخلط بين ASL و BSL: أمريكا تستخدم حرف W على الذقن!",
      grammarTipAr: "كثير من علامات ASL «مبدوءة بحرفها» (Initialized signs) مثل W لـ WATER.",
    },
    {
      id: "asl-ily",
      languageId: "asl",
      category: "daily",
      gloss: "I-LOVE-YOU",
      labelAr: "أحبك (I Love You — ILY)",
      spokenText: "I love you",
      handPose: P_ILY,
      choreography: {
        durationSec: 2.2,
        expression: "smile",
        expressionLabelAr: "ابتسامة دافئة صادقة وتواصل بصري",
        frames: [
          { rAnchor: "neutral-right", rOffset: [0.02, 0.04, 0.0] },
          { rAnchor: "neutral-right", rOffset: [-0.04, 0.14, 0.1], rWristRot: [0, 0, -0.08] },
          { rAnchor: "neutral-right", rOffset: [-0.04, 0.12, 0.12], rWristRot: [0, 0, 0.06] },
        ],
      },
      phaseLabelsAr: [
        "افرد الإبهام والسبابة والخنصر معاً واثنِ الوسطى والبنصر (دمج حروف I+L+Y)",
        "ارفع اليد في مساحة الإشارة الأمامية وباطن الكف للأمام",
        "قدّمها بلطف للأمام مع ابتسامة دافئة",
      ],
      faceNoteAr: "تجمع هذه الإشارة الشهيرة الحروف الثلاثة I (خنصر) + L (إبهام وسبابة) + Y (إبهام وخنصر).",
      grammarTipAr: "تُستخدم للتحية والوداع والتعبير عن المحبة في ثقافة الصم الأمريكية.",
    },
    {
      id: "asl-nice-meet",
      languageId: "asl",
      category: "greetings",
      gloss: "NICE-MEET-YOU",
      labelAr: "تشرفت بلقائك (Nice to meet you)",
      spokenText: "Nice to meet you",
      handPose: {
        ...P_INDEX_POINT,
        bodyZone: "two-hands",
        secondaryPose: {
          facing: "palm",
          thumb: "across",
          index: { ext: 1, spread: 0 },
          middle: { ext: 0 },
          ring: { ext: 0 },
          pinky: { ext: 0 },
          handedness: "left",
        },
      },
      choreography: {
        durationSec: 2.3,
        expression: "smile",
        expressionLabelAr: "ابتسامة حارة للتعارف الأول",
        twoHanded: true,
        frames: [
          {
            rAnchor: "neutral-right",
            rOffset: [-0.04, 0.02, 0.06],
            lAnchor: "neutral-left",
            lOffset: [0.04, 0.02, 0.06],
          },
          {
            rAnchor: "two-hands-center",
            rOffset: [0.04, 0.04, 0.06],
            lAnchor: "two-hands-center",
            lOffset: [0.22, 0.04, 0.06],
          },
          {
            rAnchor: "two-hands-center",
            rOffset: [0.06, 0.06, 0.08],
            lAnchor: "two-hands-center",
            lOffset: [0.2, 0.06, 0.08],
          },
        ],
      },
      phaseLabelsAr: [
        "ارفع السبابة في كلتا اليدين بوضعية شخصين متقابلين",
        "قرّب السبابتين معاً حتى تلتقيا في منتصف الصدر (MEET)",
        "ابتسم بلطف لإتمام عبارة التعارف الترحيبية",
      ],
      faceNoteAr: "تمثل السبابتان شخصين يلتقيان وجهاً لوجه — حركة بصرية شهيرة في ASL!",
      grammarTipAr: "تتبع عادةً سؤال الاسم في التعارف الأول: HELLO · NICE-MEET-YOU.",
    },
    {
      id: "asl-home",
      languageId: "asl",
      category: "places_work",
      gloss: "HOME",
      labelAr: "المنزل (Home)",
      spokenText: "Home",
      handPose: P_O_PINCH,
      choreography: {
        durationSec: 2.1,
        expression: "neutral",
        expressionLabelAr: "تعبير هادئ مريح",
        frames: [
          { rAnchor: "mouth", rOffset: [-0.08, -0.02, 0.02] },
          { rAnchor: "cheek", rOffset: [-0.06, 0.02, 0.04] },
          { rAnchor: "cheek", rOffset: [-0.14, 0.06, -0.02] },
        ],
      },
      phaseLabelsAr: [
        "اجمع أطراف الأصابع الخمسة بشكل قبضة O مقفلة (Flat-O)",
        "المس جانب الفم (مكان الأكل) أولاً",
        "انتقل للمس الخد قرب الأذن (مكان النوم) — أي: بيت = مكان الأكل والنوم!",
      ],
      faceNoteAr: "لاحظ الفرق الجذري عن BSL والعربية: في ASL «HOME» هي حركة الفم إلى الخد وليست سقفاً بيدين!",
      grammarTipAr: "أما «HOUSE» (مبنى البيت) فتستخدم حركة السقف بيدين في ASL.",
    },
    {
      id: "asl-help",
      languageId: "asl",
      category: "health_help",
      gloss: "HELP",
      labelAr: "مساعدة (Help)",
      spokenText: "Please help me",
      handPose: P_THUMBS_UP_ON_PALM,
      choreography: {
        durationSec: 2.1,
        expression: "urgent",
        expressionLabelAr: "تعبير واضح لطلب المساعدة مع تواصل بصري",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.02, -0.06, 0.02],
            lAnchor: "two-hands-stack",
            lOffset: [0.06, -0.18, 0.02],
          },
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.02, 0.16, 0.08],
            lAnchor: "two-hands-stack",
            lOffset: [0.06, 0.04, 0.08],
          },
          {
            rAnchor: "chest",
            rOffset: [-0.04, 0.16, 0.14],
            lAnchor: "chest",
            lOffset: [0.06, 0.04, 0.14],
          },
        ],
      },
      phaseLabelsAr: [
        "ضع قبضة A اليمنى (الإبهام للأعلى) على راحة اليد اليسرى المفرودة",
        "ارفع اليدين معاً للأعلى بقوة واضحة",
        "وجّه الحركة نحو صدرك لتعني HELP-ME أو للأمام لـ I-HELP-YOU",
      ],
      faceNoteAr: "اتجاه الحركة في ASL يغني عن كتابة الضمائر المنفصلة.",
      grammarTipAr: "في ASL الفعل HELP اتجاهي: ME←YOU = أساعدك، YOU←ME = ساعدني.",
    },
    {
      id: "asl-hospital",
      languageId: "asl",
      category: "health_help",
      gloss: "HOSPITAL",
      labelAr: "مستشفى (Hospital)",
      spokenText: "Hospital",
      handPose: P_TWO_FINGERS_H,
      choreography: {
        durationSec: 2.2,
        expression: "urgent",
        expressionLabelAr: "تعبير جاد واضح أثناء الاستفسار الطبي",
        twoHanded: true,
        frames: [
          {
            rAnchor: "shoulder-left",
            rOffset: [-0.08, 0.0, 0.12],
            lAnchor: "neutral-left",
            lOffset: [-0.02, -0.16, -0.02],
          },
          {
            rAnchor: "shoulder-left",
            rOffset: [-0.08, -0.18, 0.12],
            lAnchor: "neutral-left",
            lOffset: [-0.02, -0.16, -0.02],
          },
          {
            rAnchor: "shoulder-left",
            rOffset: [0.04, -0.09, 0.12],
            lAnchor: "neutral-left",
            lOffset: [-0.02, -0.16, -0.02],
          },
        ],
      },
      phaseLabelsAr: [
        "شكّل حرف H باليد اليمنى قرب أعلى الذراع اليسرى",
        "اسحب حرف H عمودياً للأسفل على الكتف الأيسر",
        "ارسم الخط الأفقي المتقاطع لإكمال علامة المستشفى (H-cross)",
      ],
      faceNoteAr: "أضف WHERE مع تقطيب الحاجبين لتسأل: HOSPITAL WHERE?",
      grammarTipAr: "لاحظ استخدام حرف H (Hospital) — علامة مبدوءة بالحرف الإنجليزي في ASL.",
    },
  ],
  dialogues: [
    {
      id: "asl-dlg-1",
      titleAr: "التعارف بالأمريكية (Meeting in ASL)",
      situationAr: "محادثة تعارف أصلية بترتيب قواعد ASL الحقيقي (Topic-Comment)",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "مرحباً! ما اسمك؟",
          glossLine: "HELLO · YOUR NAME WHAT?",
          signIds: ["asl-hello", "asl-name", "asl-what"],
        },
        {
          speaker: "B",
          speakerLabelAr: "المُحاور",
          ar: "تشرفت بلقائك! شكراً لك.",
          glossLine: "NICE-MEET-YOU · THANK-YOU",
          signIds: ["asl-nice-meet", "asl-thankyou"],
        },
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "أفهم! أحبك / تحياتي الحارة.",
          glossLine: "UNDERSTAND · I-LOVE-YOU",
          signIds: ["asl-understand", "asl-ily"],
        },
      ],
    },
    {
      id: "asl-dlg-2",
      titleAr: "طوارئ ومستشفى (Hospital & Help)",
      situationAr: "طلب مساعدة عاجلة وماء والبحث عن المستشفى بـ ASL",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "آسف، من فضلك ساعدني — أين المستشفى؟",
          glossLine: "SORRY · PLEASE · HELP-ME · HOSPITAL · WHERE?",
          signIds: ["asl-sorry", "asl-please", "asl-help", "asl-hospital", "asl-where"],
        },
        {
          speaker: "B",
          speakerLabelAr: "المُساعد",
          ar: "أفهمك، تفضل ماء!",
          glossLine: "UNDERSTAND · WATER",
          signIds: ["asl-understand", "asl-water"],
        },
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "شكراً جزيلاً!",
          glossLine: "THANK-YOU",
          signIds: ["asl-thankyou"],
        },
      ],
    },
    {
      id: "asl-dlg-3",
      titleAr: "العودة للمنزل (Heading Home)",
      situationAr: "سؤال يومي بسيط حول المنزل والماء",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "صديقك",
          ar: "أين منزلك؟ هل تريد ماء؟",
          glossLine: "HOME · WHERE? · WATER?",
          signIds: ["asl-home", "asl-where", "asl-water"],
        },
        {
          speaker: "B",
          speakerLabelAr: "أنت",
          ar: "من فضلك ماء، شكراً!",
          glossLine: "PLEASE · WATER · THANK-YOU",
          signIds: ["asl-please", "asl-water", "asl-thankyou"],
        },
      ],
    },
  ],
};

// ============================================================================
// 3. BRITISH SIGN LANGUAGE (BSL — لغة الإشارة البريطانية)
// ============================================================================

const BSL_CURRICULUM: FullBodySignLanguageCurriculum = {
  id: "bsl",
  shortCode: "BSL",
  nameAr: "لغة الإشارة البريطانية",
  nativeName: "British Sign Language",
  countryTagAr: "المملكة المتحدة",
  spokenLangCode: "en-gb",
  handTypeAr: "نظام اليدين (Two-Handed — عائلة BANZSL)",
  grammarRuleAr:
    "تتبع ترتيب الموضوع ثم التعليق مع نطق شفوي خفيف طبيعي (lip pattern)، وتعتمد بقوة على اليدين معاً في الأبجدية والمفردات.",
  contrastNoteAr:
    "تنبيه مهم: BSL تختلف جذرياً عن ASL الأمريكية! لاحظ أن NAME تنطلق من الجبهة بإصبعين، و WATER بشكل كأس C، و DOCTOR بنقر نبض المعصم.",
  signs: [
    {
      id: "bsl-hello",
      languageId: "bsl",
      category: "greetings",
      gloss: "HELLO (BSL)",
      labelAr: "مرحباً (Hello — بريطانية)",
      spokenText: "Hello",
      handPose: P_OPEN_FIVE,
      choreography: {
        durationSec: 2.0,
        expression: "smile",
        expressionLabelAr: "ابتسامة ترحيبية وتلويح مفتوح أمام الكتف",
        frames: [
          { rAnchor: "high-wave", rOffset: [-0.08, -0.02, 0.04], rWristRot: [0, 0, -0.2] },
          { rAnchor: "high-wave", rOffset: [0.1, 0.04, 0.06], rWristRot: [0, 0, 0.24] },
          { rAnchor: "high-wave", rOffset: [-0.06, 0.0, 0.04], rWristRot: [0, 0, -0.16] },
        ],
      },
      phaseLabelsAr: [
        "افتح اليد اليمنى بأصابع منفرجة بمستوى الكتف",
        "لوّح برفق يميناً ويساراً (وليست تحية جبهة كالأمريكية)",
        "حافظ على ابتسامة دافئة ونطق شفوي خفيف لـ Hello",
      ],
      faceNoteAr: "في BSL يُعد التلويح المفتوح الودود أكثر شيوعاً من تحية الجبهة الأمريكية.",
      grammarTipAr: "تُستخدم في كل أرجاء بريطانيا ونيوزيلندا وأستراليا (عائلة BANZSL).",
    },
    {
      id: "bsl-thankyou",
      languageId: "bsl",
      category: "greetings",
      gloss: "THANK-YOU (BSL)",
      labelAr: "شكراً (Thank you)",
      spokenText: "Thank you",
      handPose: { ...P_FLAT_PALM, pitch: -20 },
      choreography: {
        durationSec: 2.0,
        expression: "nod",
        expressionLabelAr: "إيماءة امتنان مع نطق شفوي لطيف",
        frames: [
          { rAnchor: "chin", rOffset: [0, 0.02, 0.0] },
          { rAnchor: "out-forward", rOffset: [0.04, 0.22, -0.06], rWristRot: [0.26, 0, 0] },
          { rAnchor: "out-forward", rOffset: [0.04, 0.04, 0.02], rWristRot: [0.34, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "ضع أطراف أصابع اليد اليمنى على الذقن",
        "حرّك اليد للأمام والأسفل بوضوح نحو الشخص",
        "تُستخدم أيضاً مع نطق شفوي واضح للتمييز عن PLEASE",
      ],
      faceNoteAr: "في BSL تتشابه حركة THANK-YOU و PLEASE قرب الذقن، لذا النطق الشفوي الخفيف وتعبير الوجه يفرقان بينهما!",
      grammarTipAr: "هذا من أهم الفروق العملية في BSL: شكل الشفاه جزء رسمي من الفهم.",
    },
    {
      id: "bsl-please",
      languageId: "bsl",
      category: "greetings",
      gloss: "PLEASE (BSL)",
      labelAr: "من فضلك (Please — بريطانية)",
      spokenText: "Please",
      handPose: { ...P_FLAT_PALM, pitch: -16 },
      choreography: {
        durationSec: 2.1,
        expression: "smile",
        expressionLabelAr: "تعبير مهذب ولطيف مع خفض بسيط لليد من الذقن",
        frames: [
          { rAnchor: "chin", rOffset: [0, 0.02, 0.02] },
          { rAnchor: "neutral-center", rOffset: [0, 0.24, 0.04], rWristRot: [0.22, 0, 0] },
          { rAnchor: "neutral-center", rOffset: [0, 0.06, 0.08], rWristRot: [0.3, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "ابدأ بأطراف أصابع الكف المفرود عند الذقن (وليس الصدر كالأمريكية!)",
        "اسحب اليد بنعومة للأسفل وللأمام باتجاه الصدر",
        "رافقها بابتسامة مهذبة ونطق شفوي واضح لكلمة Please",
      ],
      faceNoteAr: "فرق جوهري عن ASL: البريطانية تؤدي PLEASE من الذقن للأسفل وليس بدائرة على الصدر!",
      grammarTipAr: "للطلب المؤدب في بريطانيا: WATER PLEASE.",
    },
    {
      id: "bsl-sorry",
      languageId: "bsl",
      category: "greetings",
      gloss: "SORRY (BSL)",
      labelAr: "آسف (Sorry)",
      spokenText: "Sorry",
      handPose: { ...P_FIST_S, facing: "back" },
      choreography: {
        durationSec: 2.2,
        expression: "sorry",
        expressionLabelAr: "حواجب متعاطفة وتعبير اعتذار واضح",
        frames: [
          { rAnchor: "chest", rOffset: [0, 0.07, 0.02] },
          { rAnchor: "chest", rOffset: [-0.12, -0.04, 0.04] },
          { rAnchor: "chest", rOffset: [0.1, -0.02, 0.03] },
        ],
      },
      phaseLabelsAr: [
        "ضع قبضة اليد اليمنى على منتصف الصدر",
        "ارسم دائرة هادئة على الصدر مع تعبير ندم واضح",
        "أمل الرأس قليلاً لإظهار صدق الاعتذار",
      ],
      faceNoteAr: "تعبير الحواجب المرتفعة من الداخل أساسي لإيصال معنى الاعتذار.",
      grammarTipAr: "تُستخدم للاعتذار الشخصي أو إبداء التعاطف مع الآخرين.",
    },
    {
      id: "bsl-name",
      languageId: "bsl",
      category: "questions",
      gloss: "NAME (BSL)",
      labelAr: "الاسم (Name — من الجبهة)",
      spokenText: "What is your name?",
      handPose: P_TWO_FINGERS_H,
      choreography: {
        durationSec: 2.1,
        expression: "question-wh",
        expressionLabelAr: "تقطيب خفيف للحاجبين عند السؤال عن الاسم",
        frames: [
          { rAnchor: "forehead", rOffset: [-0.04, 0.02, 0.0] },
          { rAnchor: "forehead", rOffset: [-0.02, 0.02, 0.16], rWristRot: [0.22, 0, 0] },
          { rAnchor: "out-forward", rOffset: [0.02, 0.3, -0.02], rWristRot: [0.32, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "ضع السبابة والوسطى معاً (شكل N) على جانب الجبهة",
        "حرّك الإصبعين بقوس قصير للأمام بعيداً عن الجبهة",
        "فرق جوهري: في BSL تبدأ NAME من الجبهة بيد واحدة (عكس ASL!)",
      ],
      faceNoteAr: "للسؤال «ما اسمك؟» في BSL: YOUR NAME WHAT مع تقطيب الحاجبين.",
      grammarTipAr: "إذا أخطأت واستخدمت إشارة ASL هنا فقد لا يفهمك شخص بريطاني!",
    },
    {
      id: "bsl-what",
      languageId: "bsl",
      category: "questions",
      gloss: "WHAT? (BSL)",
      labelAr: "ماذا؟ (What — بالسبابة)",
      spokenText: "What?",
      handPose: P_INDEX_POINT,
      choreography: {
        durationSec: 1.9,
        expression: "question-wh",
        expressionLabelAr: "تقطيب الحاجبين للاستفهام البريطاني",
        frames: [
          { rAnchor: "neutral-right", rOffset: [-0.1, 0.12, 0.06], rWristRot: [0, 0, -0.26] },
          { rAnchor: "neutral-right", rOffset: [0.1, 0.12, 0.06], rWristRot: [0, 0, 0.26] },
          { rAnchor: "neutral-right", rOffset: [-0.08, 0.12, 0.06], rWristRot: [0, 0, -0.22] },
        ],
      },
      phaseLabelsAr: [
        "ارفع السبابة اليمنى عمودياً أمام الكتف",
        "حرّكها يميناً ويساراً بوضوح (لاحظ: في BSL هذه WHAT وليست WHERE!)",
        "قطّب الحاجبين بوضوح مع نطق شفوي خفيف لكلمة What",
      ],
      faceNoteAr: "انتبه للفرق القاتل: هز السبابة في ASL = WHERE، لكن في BSL = WHAT!",
      grammarTipAr: "لذلك يجب فصل كل لغة إشارة بوضوح وعدم خلط ASL مع BSL أبداً.",
    },
    {
      id: "bsl-where",
      languageId: "bsl",
      category: "questions",
      gloss: "WHERE? (BSL)",
      labelAr: "أين؟ (Where — باليدين)",
      spokenText: "Where?",
      handPose: P_OPEN_TWO_PALMS,
      choreography: {
        durationSec: 2.1,
        expression: "question-wh",
        expressionLabelAr: "تقطيب الحاجبين مع حركة دائرية باليدين المفتوحتين",
        twoHanded: true,
        frames: [
          {
            rAnchor: "neutral-right",
            rOffset: [-0.04, 0.04, 0.08],
            lAnchor: "neutral-left",
            lOffset: [0.04, 0.04, 0.08],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.14, 0.0, 0.14],
            rWristRot: [0, 0.25, -0.22],
            lAnchor: "neutral-left",
            lOffset: [0.14, 0.0, 0.14],
            lWristRot: [0, -0.25, 0.22],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.06, 0.08, 0.1],
            lAnchor: "neutral-left",
            lOffset: [0.06, 0.08, 0.1],
          },
        ],
      },
      phaseLabelsAr: [
        "افتح راحتي اليدين للأعلى أمام الجسم",
        "أدر اليدين للخارج بحركة دائرية صغيرة متزامنة",
        "قطّب الحاجبين للسؤال عن المكان في البريطانية (BSL)",
      ],
      faceNoteAr: "تقطيب الحاجبين مع حركة الكفين المفتوحتين للخارج يعني WHERE في بريطانيا.",
      grammarTipAr: "مثال حقيقي في BSL: DOCTOR WHERE؟",
    },
    {
      id: "bsl-how-are-you",
      languageId: "bsl",
      category: "questions",
      gloss: "HOW-ARE-YOU?",
      labelAr: "كيف حالك؟ (How are you?)",
      spokenText: "How are you?",
      handPose: {
        ...P_FIST_A,
        bodyZone: "two-hands",
        secondaryPose: {
          facing: "palm",
          thumb: "up",
          index: { ext: 0 },
          middle: { ext: 0 },
          ring: { ext: 0 },
          pinky: { ext: 0 },
          handedness: "left",
        },
      },
      choreography: {
        durationSec: 2.3,
        expression: "question-yesno",
        expressionLabelAr: "رفع الحاجبين بابتسامة ودودة للاستفسار عن الحال",
        twoHanded: true,
        frames: [
          {
            rAnchor: "chest",
            rOffset: [-0.12, 0.04, 0.08],
            lAnchor: "chest",
            lOffset: [0.14, 0.04, 0.08],
          },
          {
            rAnchor: "out-forward",
            rOffset: [-0.06, 0.04, -0.02],
            rWristRot: [0.22, 0, 0],
            lAnchor: "neutral-left",
            lOffset: [-0.06, 0.12, 0.24],
            lWristRot: [0.22, 0, 0],
          },
          {
            rAnchor: "out-forward",
            rOffset: [-0.06, 0.1, 0.02],
            lAnchor: "neutral-left",
            lOffset: [-0.06, 0.18, 0.28],
          },
        ],
      },
      phaseLabelsAr: [
        "ضع اليدين على الصدر بالإبهامين مرفوعين للأعلى",
        "أدر اليدين للأمام باتجاه الشخص الآخر بحركة ودودة",
        "ارفع الحاجبين وابتسم انتظاراً لجوابه",
      ],
      faceNoteAr: "في BSL تعبير «GOOD» بالإبهامين المرفوعين نحو الأمام مع رفع الحاجبين يعني «هل أنت بخير؟».",
      grammarTipAr: "للرد «أنا بخير» تُؤدى بنفس الإبهامين المرفوعين مع إيماءة رأس!",
    },
    {
      id: "bsl-understand",
      languageId: "bsl",
      category: "daily",
      gloss: "UNDERSTAND (BSL)",
      labelAr: "أفهم (Understand)",
      spokenText: "I understand",
      handPose: P_INDEX_POINT,
      choreography: {
        durationSec: 2.0,
        expression: "nod",
        expressionLabelAr: "إيماءة فهم واضحة مع تواصل بصري",
        frames: [
          { rAnchor: "forehead", rOffset: [-0.06, 0.02, 0.02] },
          { rAnchor: "forehead", rOffset: [-0.04, 0.12, 0.1], rWristRot: [-0.18, 0, 0] },
          { rAnchor: "forehead", rOffset: [-0.04, 0.1, 0.08] },
        ],
      },
      phaseLabelsAr: [
        "قرّب السبابة من جانب الجبهة",
        "حرّك السبابة للأعلى وللأمام قليلاً بحركة واضحة",
        "أومئ بالرأس للتأكيد (أو هز الرأس للنفي)",
      ],
      faceNoteAr: "الإيماءة تحوّل الإشارة إلى إثبات، وهز الرأس يحوّلها إلى «لا أفهم».",
      grammarTipAr: "للتأكيد الشديد كرّر الإيماءة بلطف.",
    },
    {
      id: "bsl-water",
      languageId: "bsl",
      category: "daily",
      gloss: "WATER (BSL)",
      labelAr: "ماء (Water — حركة الكأس)",
      spokenText: "Water",
      handPose: P_C_CUP,
      choreography: {
        durationSec: 2.1,
        expression: "neutral",
        expressionLabelAr: "حركة الشرب بالكأس مع نطق شفوي لكلمة Water",
        frames: [
          { rAnchor: "neutral-center", rOffset: [-0.04, 0.16, 0.08] },
          { rAnchor: "mouth", rOffset: [-0.02, -0.02, 0.08], rWristRot: [-0.4, 0, 0] },
          { rAnchor: "mouth", rOffset: [-0.02, -0.04, 0.06], rWristRot: [-0.52, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "شكّل باليد اليمنى قبضة كأس C",
        "ارفع الكأس نحو الفم بحركة شرب طبيعية",
        "فرق واضح عن ASL: في بريطانيا لا يُستخدم حرف W على الذقن!",
      ],
      faceNoteAr: "انطق كلمة Water بهدوء بالشفاه للتمييز عن Drink أو Tea.",
      grammarTipAr: "في بريطانيا عبارة «WATER PLEASE» واضحة ومهذبة جداً.",
    },
    {
      id: "bsl-home",
      languageId: "bsl",
      category: "places_work",
      gloss: "HOME (BSL)",
      labelAr: "المنزل (Home — سقف بيدين)",
      spokenText: "Home",
      handPose: P_ROOF_HANDS,
      choreography: {
        durationSec: 2.2,
        expression: "neutral",
        expressionLabelAr: "تشكيل سقف المنزل بكلتا اليدين أمام الوجه والصدر",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-roof",
            rOffset: [0.06, 0.08, 0.04],
            lAnchor: "two-hands-roof",
            lOffset: [0.24, 0.08, 0.04],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [0.06, 0.22, 0.06],
            lAnchor: "neutral-left",
            lOffset: [-0.06, 0.22, 0.06],
          },
          {
            rAnchor: "two-hands-roof",
            rOffset: [0.06, 0.08, 0.04],
            lAnchor: "two-hands-roof",
            lOffset: [0.24, 0.08, 0.04],
          },
        ],
      },
      phaseLabelsAr: [
        "أوصِل أطراف أصابع الكفين المفرودين لتشكيل قمة سقف مثلث",
        "أبعد اليدين قليلاً ثم أعدهما للالتقاء برسم السقف",
        "فرق آخر عن ASL: بريطانيا تستخدم سقف اليدين لـ HOME (وليست الفم-الخد)!",
      ],
      faceNoteAr: "تعبير هادئ مع نطق شفوي واضح لكلمة Home.",
      grammarTipAr: "تُستخدم للبيت والمنزل والسكن في عموم المملكة المتحدة.",
    },
    {
      id: "bsl-help",
      languageId: "bsl",
      category: "health_help",
      gloss: "HELP (BSL)",
      labelAr: "مساعدة (Help)",
      spokenText: "Help me please",
      handPose: P_THUMBS_UP_ON_PALM,
      choreography: {
        durationSec: 2.1,
        expression: "urgent",
        expressionLabelAr: "تعبير واضح لطلب الدعم والمساعدة",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.02, -0.06, 0.02],
            lAnchor: "two-hands-stack",
            lOffset: [0.06, -0.18, 0.02],
          },
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.02, 0.14, 0.1],
            lAnchor: "two-hands-stack",
            lOffset: [0.06, 0.02, 0.1],
          },
          {
            rAnchor: "chest",
            rOffset: [-0.04, 0.16, 0.16],
            lAnchor: "chest",
            lOffset: [0.06, 0.04, 0.16],
          },
        ],
      },
      phaseLabelsAr: [
        "ضع قبضة اليد اليمنى المرفوعة الإبهام فوق راحة اليد اليسرى",
        "ارفع اليدين للأعلى ثم باتجاهك لتعني «ساعدني»",
        "أضف تعبير استعجال واضح إذا كان الموقف طارئاً",
      ],
      faceNoteAr: "النظر المباشر وفتح العينين يوضحان جدية الطلب.",
      grammarTipAr: "كذلك الفعل HELP اتجاهي في BSL: نحوك = ساعدني، وللأمام = أساعدك.",
    },
    {
      id: "bsl-doctor",
      languageId: "bsl",
      category: "health_help",
      gloss: "DOCTOR (BSL)",
      labelAr: "طبيب (Doctor — قياس النبض)",
      spokenText: "Doctor",
      handPose: {
        ...P_TWO_FINGERS_H,
        bodyZone: "two-hands",
        secondaryPose: {
          facing: "palm",
          pitch: -55,
          thumb: "out",
          index: { ext: 1, spread: 2 },
          middle: { ext: 1, spread: 0 },
          ring: { ext: 1, spread: -2 },
          pinky: { ext: 1, spread: -4 },
          handedness: "left",
        },
      },
      choreography: {
        durationSec: 2.1,
        expression: "urgent",
        expressionLabelAr: "تعبير جاد واضح أثناء النقر على نبض المعصم الأيسر",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.04, 0.06, 0.02],
            lAnchor: "two-hands-stack",
            lOffset: [0.08, -0.1, 0.02],
          },
          {
            rAnchor: "two-hands-stack",
            rOffset: [0.02, -0.06, 0.04],
            lAnchor: "two-hands-stack",
            lOffset: [0.08, -0.1, 0.02],
          },
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.02, 0.04, 0.02],
            lAnchor: "two-hands-stack",
            lOffset: [0.08, -0.1, 0.02],
          },
        ],
      },
      phaseLabelsAr: [
        "مدّ اليد اليسرى للأمام وباطن معصمها للأعلى",
        "انقر بالسبابة والوسطى لليد اليمنى على مكان نبض المعصم الأيسر مرتين",
        "إشارة بريطانية أصيلة ترمز لفحص الطبيب للنبض!",
      ],
      faceNoteAr: "تُستخدم هذه الإشارة البصرية الذكية في BSL و DGS للدلالة الفورية على الطبيب.",
      grammarTipAr: "للسؤال «أين الطبيب؟» في بريطانيا: DOCTOR WHERE (بيدين مفتوحتين).",
    },
    {
      id: "bsl-good-morning",
      languageId: "bsl",
      category: "greetings",
      gloss: "GOOD-MORNING",
      labelAr: "صباح الخير (Good morning)",
      spokenText: "Good morning",
      handPose: { ...P_FLAT_PALM, facing: "back" },
      choreography: {
        durationSec: 2.2,
        expression: "smile",
        expressionLabelAr: "ابتسامة صباحية مشرقة",
        frames: [
          { rAnchor: "shoulder-left", rOffset: [-0.12, -0.12, 0.14] },
          { rAnchor: "chest", rOffset: [-0.02, 0.0, 0.08] },
          { rAnchor: "shoulder-right", rOffset: [0.04, -0.06, 0.14] },
        ],
      },
      phaseLabelsAr: [
        "ضع أطراف أصابع اليد اليمنى المفرودة قرب الجانب الأيسر من الصدر",
        "امسح عبر الصدر بانسيابية نحو الكتف الأيمن (حركة MORNING في BSL)",
        "رافقها بابتسامة صباحية واضحة",
      ],
      faceNoteAr: "حركة مسح الصدر من اليسار لليمين هي الإشارة البريطانية الأصيلة لكلمة MORNING.",
      grammarTipAr: "تُسبق غالباً بإشارة GOOD (الإبهام للأعلى) ثم MORNING.",
    },
  ],
  dialogues: [
    {
      id: "bsl-dlg-1",
      titleAr: "تعارف بريطاني أصيل (BSL Intro)",
      situationAr: "محادثة تعارف بريطانية مع الانتباه لاختلاف NAME و WHAT عن ASL",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "صباح الخير! مرحباً، كيف حالك؟",
          glossLine: "GOOD-MORNING · HELLO · HOW-ARE-YOU?",
          signIds: ["bsl-good-morning", "bsl-hello", "bsl-how-are-you"],
        },
        {
          speaker: "B",
          speakerLabelAr: "المُحاور",
          ar: "شكراً! ما اسمك؟",
          glossLine: "THANK-YOU · NAME · WHAT? (BSL)",
          signIds: ["bsl-thankyou", "bsl-name", "bsl-what"],
        },
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "أفهم! شكراً جزيلاً.",
          glossLine: "UNDERSTAND · THANK-YOU",
          signIds: ["bsl-understand", "bsl-thankyou"],
        },
      ],
    },
    {
      id: "bsl-dlg-2",
      titleAr: "السؤال عن الطبيب والمساعدة (Doctor & Help)",
      situationAr: "موقف صحي في لندن باستخدام إشارات BSL الأصلية",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "آسف، ساعدني من فضلك — أين الطبيب؟",
          glossLine: "SORRY · HELP · PLEASE · DOCTOR · WHERE?",
          signIds: ["bsl-sorry", "bsl-help", "bsl-please", "bsl-doctor", "bsl-where"],
        },
        {
          speaker: "B",
          speakerLabelAr: "المُساعد",
          ar: "أفهمك — تفضل ماء من فضلك.",
          glossLine: "UNDERSTAND · WATER · PLEASE",
          signIds: ["bsl-understand", "bsl-water", "bsl-please"],
        },
      ],
    },
    {
      id: "bsl-dlg-3",
      titleAr: "في المنزل (At Home in BSL)",
      situationAr: "محادثة يومية قصيرة في المنزل",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "المُضيف",
          ar: "مرحباً في المنزل! هل تريد ماء؟",
          glossLine: "HELLO · HOME · WATER?",
          signIds: ["bsl-hello", "bsl-home", "bsl-water"],
        },
        {
          speaker: "B",
          speakerLabelAr: "الضيف",
          ar: "من فضلك، شكراً لك!",
          glossLine: "PLEASE · THANK-YOU",
          signIds: ["bsl-please", "bsl-thankyou"],
        },
      ],
    },
  ],
};

// ============================================================================
// 4. FRENCH SIGN LANGUAGE (LSF — لغة الإشارة الفرنسية)
// ============================================================================

const LSF_CURRICULUM: FullBodySignLanguageCurriculum = {
  id: "lsf",
  shortCode: "LSF",
  nameAr: "لغة الإشارة الفرنسية",
  nativeName: "Langue des Signes Française",
  countryTagAr: "فرنسا وسويسرا",
  spokenLangCode: "fr",
  handTypeAr: "يد واحدة + يدين (أصل العائلة الفرنسية)",
  grammarRuleAr:
    "تبدأ بتحديد الإطار المكاني والزمني ثم الموضوع ثم الفعل (Temps – Lieu – Sujet – Action) مع تعبير وجه نشط ومعبّر.",
  contrastNoteAr:
    "هي اللغة الأم التي اشتقت منها ASL تاريخياً، لكن مفرداتها الحديثة متمايزة جداً: مثل S'IL-VOUS-PLAÎT بضم الكفين معاً أمام الصدر و BONJOUR من الفم للأمام!",
  signs: [
    {
      id: "lsf-bonjour",
      languageId: "lsf",
      category: "greetings",
      gloss: "BONJOUR",
      labelAr: "مرحباً / صباح الخير (Bonjour)",
      spokenText: "Bonjour",
      handPose: { ...P_FLAT_PALM, pitch: -20 },
      choreography: {
        durationSec: 2.0,
        expression: "smile",
        expressionLabelAr: "ابتسامة فرنسية ودودة من الفم للأمام",
        frames: [
          { rAnchor: "mouth", rOffset: [0, 0.0, 0.02] },
          { rAnchor: "out-forward", rOffset: [0.02, 0.28, -0.06], rWristRot: [0.22, 0, 0] },
          { rAnchor: "out-forward", rOffset: [0.02, 0.08, 0.02], rWristRot: [0.3, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "ضع أطراف أصابع اليد اليمنى قرب الفم",
        "افتح اليد بسلاسة للأمام باتجاه الشخص الآخر",
        "ابتسم بلطف — هذه تحية BONJOUR الأصيلة في فرنسا",
      ],
      faceNoteAr: "الابتسامة والتواصل البصري جزء أساسي من آداب التحية في LSF.",
      grammarTipAr: "في المساء تُضاف إشارة SOIR (غروب اليد) لـ BONSOIR.",
    },
    {
      id: "lsf-merci",
      languageId: "lsf",
      category: "greetings",
      gloss: "MERCI",
      labelAr: "شكراً (Merci)",
      spokenText: "Merci beaucoup",
      handPose: { ...P_FLAT_PALM, pitch: -24 },
      choreography: {
        durationSec: 2.0,
        expression: "nod",
        expressionLabelAr: "ابتسامة شكر مع إيماءة رأس مهذبة",
        frames: [
          { rAnchor: "chin", rOffset: [0, 0.02, 0.0] },
          { rAnchor: "out-forward", rOffset: [0.04, 0.22, -0.06], rWristRot: [0.26, 0, 0] },
          { rAnchor: "out-forward", rOffset: [0.04, 0.02, 0.02], rWristRot: [0.36, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "ضع أطراف اليد اليمنى المفرودة على الذقن",
        "انزل بها للأمام بانسيابية مع إيماءة شكر",
        "لـ Merci beaucoup (شكراً جزيلاً) تُؤدى الحركة بمدى أوسع وابتسامة أكبر",
      ],
      faceNoteAr: "تبدأ MERCI من الذقن بينما تبدأ BONJOUR أعلى قليلاً عند الفم.",
      grammarTipAr: "للرد «De rien / عفواً» تهز اليد بلطف للأمام بابتسامة.",
    },
    {
      id: "lsf-svp",
      languageId: "lsf",
      category: "greetings",
      gloss: "S'IL-VOUS-PLAÎT",
      labelAr: "من فضلك (S'il vous plaît)",
      spokenText: "S'il vous plaît",
      handPose: {
        ...P_FLAT_SIDE,
        bodyZone: "two-hands",
        secondaryPose: {
          facing: "side",
          rotation: -6,
          thumb: "up",
          index: { ext: 1, spread: 1 },
          middle: { ext: 1, spread: 0 },
          ring: { ext: 1, spread: -1 },
          pinky: { ext: 1, spread: -2 },
          handedness: "left",
        },
      },
      choreography: {
        durationSec: 2.2,
        expression: "smile",
        expressionLabelAr: "تعبير رجاء مهذب مع ضم الكفين أمام الصدر",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-center",
            rOffset: [0.06, 0.04, 0.02],
            lAnchor: "two-hands-center",
            lOffset: [0.22, 0.04, 0.02],
          },
          {
            rAnchor: "two-hands-center",
            rOffset: [0.06, -0.04, 0.14],
            lAnchor: "two-hands-center",
            lOffset: [0.22, -0.04, 0.14],
            torsoLean: 0.05,
          },
          {
            rAnchor: "two-hands-center",
            rOffset: [0.06, 0.02, 0.06],
            lAnchor: "two-hands-center",
            lOffset: [0.22, 0.02, 0.06],
          },
        ],
      },
      phaseLabelsAr: [
        "ضم راحتي اليدين معاً أمام الصدر (حركة الطلب المهذب الفرنسية)",
        "قدّم اليدين المضمومتين قليلاً للأمام بانحناءة لطيفة",
        "لاحظ الفرق: هذه فرنسية أصيلة وتختلف عن الدائرة الأمريكية والذقن البريطانية!",
      ],
      faceNoteAr: "تعبير لطيف متفائل يُظهر الأدب في الطلب.",
      grammarTipAr: "تُستخدم قبل أو بعد أي طلب: EAU · S'IL-VOUS-PLAÎT.",
    },
    {
      id: "lsf-pardon",
      languageId: "lsf",
      category: "greetings",
      gloss: "PARDON",
      labelAr: "عفواً / آسف (Pardon)",
      spokenText: "Pardon, excusez-moi",
      handPose: { ...P_FLAT_PALM, facing: "back" },
      choreography: {
        durationSec: 2.1,
        expression: "sorry",
        expressionLabelAr: "تعبير اعتذار فرنسي لطيف وميل خفيف للرأس",
        frames: [
          { rAnchor: "chin", rOffset: [-0.04, -0.04, 0.04] },
          { rAnchor: "chest", rOffset: [-0.04, 0.14, 0.08], headTilt: [0.08, 0, 0.08] },
          { rAnchor: "chest", rOffset: [0.02, 0.08, 0.06] },
        ],
      },
      phaseLabelsAr: [
        "ارفع اليد اليمنى المفرودة قرب أسفل الذقن",
        "حرّكها بلمسة خفيفة للأسفل باتجاه الصدر مع ميل الرأس",
        "أظهر تعبير الاعتذار بوضوح على الحاجبين",
      ],
      faceNoteAr: "الميل اللطيف بالرأس يوضح الاعتذار والتهذيب في LSF.",
      grammarTipAr: "تُستخدم للاعتذار أو للفت الانتباه بلطف.",
    },
    {
      id: "lsf-cava",
      languageId: "lsf",
      category: "questions",
      gloss: "ÇA-VA?",
      labelAr: "كيف الحال؟ (Ça va ?)",
      spokenText: "Comment ça va ?",
      handPose: {
        ...P_FIST_A,
        bodyZone: "two-hands",
        secondaryPose: {
          facing: "palm",
          thumb: "up",
          index: { ext: 0 },
          middle: { ext: 0 },
          ring: { ext: 0 },
          pinky: { ext: 0 },
          handedness: "left",
        },
      },
      choreography: {
        durationSec: 2.1,
        expression: "question-yesno",
        expressionLabelAr: "رفع الحاجبين بوضوح لصيغة السؤال: Ça va ?",
        twoHanded: true,
        frames: [
          {
            rAnchor: "neutral-right",
            rOffset: [0.06, 0.06, 0.04],
            lAnchor: "neutral-left",
            lOffset: [-0.06, 0.06, 0.04],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [0.04, 0.14, 0.12],
            lAnchor: "neutral-left",
            lOffset: [-0.04, 0.14, 0.12],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [0.06, 0.08, 0.08],
            lAnchor: "neutral-left",
            lOffset: [-0.06, 0.08, 0.08],
          },
        ],
      },
      phaseLabelsAr: [
        "ارفع الإبهامين للأعلى أمام الصدر (ÇA VA)",
        "حرّكهما للأمام قليلاً مع رفع الحاجبين للسؤال",
        "نفس الحركة مع إيماءة رأس (بدون رفع حاجبين) تعني الإجابة «Ça va bien / أنا بخير»!",
      ],
      faceNoteAr: "في LSF تعبير الوجه هو الفرق الوحيد بين السؤال «Ça va?» والجواب «Ça va!».",
      grammarTipAr: "قاعدة ذهبية في LSF: رفع الحاجبين = سؤال نعم/لا.",
    },
    {
      id: "lsf-nom",
      languageId: "lsf",
      category: "questions",
      gloss: "NOM",
      labelAr: "الاسم (Nom)",
      spokenText: "Comment vous appelez-vous ?",
      handPose: P_TWO_FINGERS_H,
      choreography: {
        durationSec: 2.0,
        expression: "question-wh",
        expressionLabelAr: "تقطيب خفيف للحاجبين عند السؤال عن الاسم",
        frames: [
          { rAnchor: "chest", rOffset: [-0.08, 0.06, 0.08] },
          { rAnchor: "out-forward", rOffset: [-0.02, 0.08, -0.02], rWristRot: [0.16, 0, 0] },
          { rAnchor: "out-forward", rOffset: [-0.02, 0.06, 0.04] },
        ],
      },
      phaseLabelsAr: [
        "ضم السبابة والوسطى لليد اليمنى أمام الصدر",
        "قدّمهما للأمام بحركة قصيرة واضحة (NOM)",
        "أضف تقطيب الحاجبين لتسأل: TON NOM QUOI؟",
      ],
      faceNoteAr: "تقطيب الحاجبين يحوّل الكلمة إلى سؤال مباشر عن اسم الشخص.",
      grammarTipAr: "للتعريف بنفسك: MOI NOM + تهجئة اسمك بأبجدية LSF.",
    },
    {
      id: "lsf-quoi",
      languageId: "lsf",
      category: "questions",
      gloss: "QUOI?",
      labelAr: "ماذا؟ (Quoi ?)",
      spokenText: "Quoi ?",
      handPose: P_OPEN_TWO_PALMS,
      choreography: {
        durationSec: 2.0,
        expression: "question-wh",
        expressionLabelAr: "تقطيب الحاجبين وفتح الكفين بوضوح للاستفسار",
        twoHanded: true,
        frames: [
          {
            rAnchor: "neutral-right",
            rOffset: [-0.06, 0.0, 0.08],
            lAnchor: "neutral-left",
            lOffset: [0.06, 0.0, 0.08],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.14, 0.06, 0.14],
            rWristRot: [0, 0.25, -0.2],
            lAnchor: "neutral-left",
            lOffset: [0.14, 0.06, 0.14],
            lWristRot: [0, -0.25, 0.2],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.1, 0.04, 0.12],
            lAnchor: "neutral-left",
            lOffset: [0.1, 0.04, 0.12],
          },
        ],
      },
      phaseLabelsAr: [
        "ارفع اليدين المفتوحتين أمام الصدر",
        "افتحهما للجانبين بقلب الراحتين للأعلى",
        "قطّب الحاجبين ومِل بالرأس قليلاً للأمام",
      ],
      faceNoteAr: "في الفرنسية تقطيب الحاجبين إلزامي مع كلمات الاستفهام (Quoi / Où / Qui).",
      grammarTipAr: "توضع QUOI عادةً في آخر الجملة: TOI VOULOIR QUOI?",
    },
    {
      id: "lsf-ou",
      languageId: "lsf",
      category: "questions",
      gloss: "OÙ?",
      labelAr: "أين؟ (Où ?)",
      spokenText: "Où ?",
      handPose: P_INDEX_POINT,
      choreography: {
        durationSec: 2.0,
        expression: "question-wh",
        expressionLabelAr: "تقطيب الحاجبين مع حركة بحث أفقية بالسبابة",
        frames: [
          { rAnchor: "neutral-right", rOffset: [-0.12, 0.08, 0.06], rWristRot: [0, 0, -0.22] },
          { rAnchor: "neutral-right", rOffset: [0.12, 0.08, 0.06], rWristRot: [0, 0, 0.22] },
          { rAnchor: "neutral-right", rOffset: [-0.1, 0.08, 0.06], rWristRot: [0, 0, -0.18] },
        ],
      },
      phaseLabelsAr: [
        "ارفع السبابة اليمنى أمام الكتف",
        "حرّكها يميناً ويساراً بسلاسة",
        "أضف تقطيب الحاجبين للاستفسار عن المكان",
      ],
      faceNoteAr: "تعبير البحث بالعينين والحاجبين يعطي الجملة طبيعية فرنسية عالية.",
      grammarTipAr: "مثال في LSF: HÔPITAL OÙ?",
    },
    {
      id: "lsf-comprendre",
      languageId: "lsf",
      category: "daily",
      gloss: "COMPRENDRE",
      labelAr: "أفهم (Comprendre)",
      spokenText: "Je comprends",
      handPose: P_O_PINCH,
      choreography: {
        durationSec: 2.0,
        expression: "nod",
        expressionLabelAr: "إيماءة فهم واضحة مع تقريب الأصابع نحو الجبهة",
        frames: [
          { rAnchor: "temple", rOffset: [-0.12, 0.02, 0.14] },
          { rAnchor: "temple", rOffset: [-0.02, 0.04, 0.04] },
          { rAnchor: "temple", rOffset: [-0.02, 0.06, 0.02] },
        ],
      },
      phaseLabelsAr: [
        "ابدأ بأطراف الأصابع مفتوحة قليلاً قرب الصدغ ثم اجمعها (حركة التقاط الفكرة)",
        "اسحبها نحو الصدغ بنعومة كإدخال المعلومة للعقل",
        "أومئ بالرأس للتأكيد (وهزّ الرأس لـ Je ne comprends pas)",
      ],
      faceNoteAr: "إشارة بصرية رائعة في LSF: اليد «تلتقط» الفكرة وتدخلها إلى الرأس!",
      grammarTipAr: "لـ «لا أفهم»: نفس الحركة مع هز الرأس وتقطيب خفيف.",
    },
    {
      id: "lsf-eau",
      languageId: "lsf",
      category: "daily",
      gloss: "EAU",
      labelAr: "ماء (Eau)",
      spokenText: "De l'eau",
      handPose: P_C_CUP,
      choreography: {
        durationSec: 2.1,
        expression: "neutral",
        expressionLabelAr: "حركة الشرب من الكأس باتجاه الفم",
        frames: [
          { rAnchor: "neutral-center", rOffset: [-0.04, 0.14, 0.08] },
          { rAnchor: "mouth", rOffset: [-0.02, -0.02, 0.08], rWristRot: [-0.42, 0, 0] },
          { rAnchor: "mouth", rOffset: [-0.02, -0.04, 0.06], rWristRot: [-0.52, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "شكّل كأساً بيدك اليمنى (شكل C)",
        "ارفعها إلى الفم وأمل المعصم بحركة الشرب",
        "أضف S'IL-VOUS-PLAÎT لطلب الماء بأدب في فرنسا",
      ],
      faceNoteAr: "حركة شرب طبيعية وهادئة.",
      grammarTipAr: "مثال يومي: EAU · S'IL-VOUS-PLAÎT.",
    },
    {
      id: "lsf-maison",
      languageId: "lsf",
      category: "places_work",
      gloss: "MAISON",
      labelAr: "منزل (Maison)",
      spokenText: "Maison",
      handPose: P_ROOF_HANDS,
      choreography: {
        durationSec: 2.2,
        expression: "neutral",
        expressionLabelAr: "رسم سقف المنزل بكلتا اليدين",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-roof",
            rOffset: [0.06, 0.08, 0.04],
            lAnchor: "two-hands-roof",
            lOffset: [0.24, 0.08, 0.04],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [0.06, 0.22, 0.06],
            lAnchor: "neutral-left",
            lOffset: [-0.06, 0.22, 0.06],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [0.08, 0.0, 0.06],
            lAnchor: "neutral-left",
            lOffset: [-0.08, 0.0, 0.06],
          },
        ],
      },
      phaseLabelsAr: [
        "أوصِل أطراف أصابع الكفين في الأعلى بشكل سقف مثلث",
        "انزل باليدين جانباً لرسم السقف",
        "أكمل النزول عمودياً لرسم جدران البيت",
      ],
      faceNoteAr: "تعبير هادئ ومستقيم.",
      grammarTipAr: "تُستخدم في LSF للبيت والمنزل والسكن.",
    },
    {
      id: "lsf-aider",
      languageId: "lsf",
      category: "health_help",
      gloss: "AIDER",
      labelAr: "مساعدة (Aider)",
      spokenText: "Aidez-moi s'il vous plaît",
      handPose: P_THUMBS_UP_ON_PALM,
      choreography: {
        durationSec: 2.1,
        expression: "urgent",
        expressionLabelAr: "تعبير واضح لطلب المساعدة",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.02, -0.06, 0.02],
            lAnchor: "two-hands-stack",
            lOffset: [0.06, -0.18, 0.02],
          },
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.02, 0.14, 0.1],
            lAnchor: "two-hands-stack",
            lOffset: [0.06, 0.02, 0.1],
          },
          {
            rAnchor: "chest",
            rOffset: [-0.04, 0.16, 0.14],
            lAnchor: "chest",
            lOffset: [0.06, 0.04, 0.14],
          },
        ],
      },
      phaseLabelsAr: [
        "اسند قبضة اليد اليمنى فوق كف اليد اليسرى",
        "ارفع اليدين معاً نحو صدرك لمعنى Aidez-moi (ساعدني)",
        "حرّكهما للأمام لتعني Je vous aide (أساعدك)",
      ],
      faceNoteAr: "الفعل AIDER اتجاهي في LSF حسب من يساعد من.",
      grammarTipAr: "للطلب الطارئ: AIDER · S'IL-VOUS-PLAÎT.",
    },
    {
      id: "lsf-hopital",
      languageId: "lsf",
      category: "health_help",
      gloss: "HÔPITAL",
      labelAr: "مستشفى (Hôpital)",
      spokenText: "Hôpital",
      handPose: P_INDEX_POINT,
      choreography: {
        durationSec: 2.2,
        expression: "urgent",
        expressionLabelAr: "تعبير جاد واضح أثناء رسم الصليب الطبي",
        twoHanded: true,
        frames: [
          {
            rAnchor: "shoulder-left",
            rOffset: [-0.08, 0.0, 0.12],
            lAnchor: "neutral-left",
            lOffset: [-0.02, -0.16, -0.02],
          },
          {
            rAnchor: "shoulder-left",
            rOffset: [-0.08, -0.18, 0.12],
            lAnchor: "neutral-left",
            lOffset: [-0.02, -0.16, -0.02],
          },
          {
            rAnchor: "shoulder-left",
            rOffset: [0.04, -0.09, 0.12],
            lAnchor: "neutral-left",
            lOffset: [-0.02, -0.16, -0.02],
          },
        ],
      },
      phaseLabelsAr: [
        "استخدم السبابة اليمنى قرب أعلى الذراع اليسرى",
        "ارسم خطاً عمودياً قصيراً للأسفل",
        "أتبعه بخط أفقي متقاطع (رمز الصليب الأحمر/المستشفى)",
      ],
      faceNoteAr: "أضف OÙ? مع تقطيب الحاجبين للسؤال عن موقع المستشفى.",
      grammarTipAr: "تُستخدم هذه الإشارة بوضوح في فرنسا وبلجيكا وسويسرا الناطقة بالفرنسية.",
    },
    {
      id: "lsf-oui",
      languageId: "lsf",
      category: "daily",
      gloss: "OUI",
      labelAr: "نعم (Oui)",
      spokenText: "Oui",
      handPose: P_FIST_S,
      choreography: {
        durationSec: 1.9,
        expression: "nod",
        expressionLabelAr: "إيماءة رأس متزامنة مع إمالة القبضة",
        frames: [
          { rAnchor: "neutral-right", rOffset: [0, 0.12, 0.04], rWristRot: [-0.14, 0, 0] },
          { rAnchor: "neutral-right", rOffset: [0, 0.02, 0.08], rWristRot: [0.4, 0, 0] },
          { rAnchor: "neutral-right", rOffset: [0, 0.12, 0.04], rWristRot: [-0.08, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "اقبض اليد اليمنى أمام الكتف",
        "أمل المعصم للأسفل والأمام كحركة إيماءة الرأس",
        "أومئ بالرأس بالتزامن لتأكيد الإجابة",
      ],
      faceNoteAr: "الإيماءة المتزامنة بالرأس تعطي طبيعية فرنسية واضحة.",
      grammarTipAr: "النفي NON يُؤدى بالسبابة والوسطى تلتقيان مع الإبهام كالمقص مع هز الرأس.",
    },
  ],
  dialogues: [
    {
      id: "lsf-dlg-1",
      titleAr: "التعارف بالفرنسية (Rencontre en LSF)",
      situationAr: "محادثة تعارف أصلية بلغة الإشارة الفرنسية",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "مرحباً! كيف حالك؟ ما اسمك؟",
          glossLine: "BONJOUR · ÇA-VA? · NOM · QUOI?",
          signIds: ["lsf-bonjour", "lsf-cava", "lsf-nom", "lsf-quoi"],
        },
        {
          speaker: "B",
          speakerLabelAr: "المُحاور",
          ar: "نعم بخير، شكراً! أنا أفهمك.",
          glossLine: "OUI · MERCI · COMPRENDRE",
          signIds: ["lsf-oui", "lsf-merci", "lsf-comprendre"],
        },
      ],
    },
    {
      id: "lsf-dlg-2",
      titleAr: "طلب المساعدة في باريس (Aide et Hôpital)",
      situationAr: "موقف طارئ بالفرنسية الإشارية",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "عفواً، ساعدني من فضلك — أين المستشفى؟",
          glossLine: "PARDON · AIDER · S'IL-VOUS-PLAÎT · HÔPITAL · OÙ?",
          signIds: ["lsf-pardon", "lsf-aider", "lsf-svp", "lsf-hopital", "lsf-ou"],
        },
        {
          speaker: "B",
          speakerLabelAr: "المُساعد",
          ar: "نعم، أفهمك — هل تريد ماء؟",
          glossLine: "OUI · COMPRENDRE · EAU?",
          signIds: ["lsf-oui", "lsf-comprendre", "lsf-eau"],
        },
      ],
    },
    {
      id: "lsf-dlg-3",
      titleAr: "الضيافة اليومية (À la maison)",
      situationAr: "محادثة لطيفة في المنزل بالفرنسية",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "المُضيف",
          ar: "مرحباً في المنزل! ماء؟",
          glossLine: "BONJOUR · MAISON · EAU?",
          signIds: ["lsf-bonjour", "lsf-maison", "lsf-eau"],
        },
        {
          speaker: "B",
          speakerLabelAr: "الضيف",
          ar: "نعم من فضلك، شكراً!",
          glossLine: "OUI · S'IL-VOUS-PLAÎT · MERCI",
          signIds: ["lsf-oui", "lsf-svp", "lsf-merci"],
        },
      ],
    },
  ],
};

// ============================================================================
// 5. GERMAN SIGN LANGUAGE (DGS — لغة الإشارة الألمانية)
// ============================================================================

const DGS_CURRICULUM: FullBodySignLanguageCurriculum = {
  id: "dgs",
  shortCode: "DGS",
  nameAr: "لغة الإشارة الألمانية",
  nativeName: "Deutsche Gebärdensprache",
  countryTagAr: "ألمانيا",
  spokenLangCode: "de",
  handTypeAr: "يد واحدة + يدين (عائلة ألمانية مستقلة)",
  grammarRuleAr:
    "تتبع غالباً ترتيب (الزمن — الفاعل — المفعول — الفعل SOV) مثل: «ICH WASSER TRINKEN»، مع نطق شفوي واضح (Mundbild).",
  contrastNoteAr:
    "عائلة لغوية مستقلة عن ASL و LSF! مثلاً ARZT (الطبيب) تُؤدى بقياس النبض على المعصم، و BITTE بفتح الكف من الفم/الذقن للأمام.",
  signs: [
    {
      id: "dgs-hallo",
      languageId: "dgs",
      category: "greetings",
      gloss: "HALLO",
      labelAr: "مرحباً (Hallo)",
      spokenText: "Hallo",
      handPose: P_OPEN_FIVE,
      choreography: {
        durationSec: 2.0,
        expression: "smile",
        expressionLabelAr: "ابتسامة ترحيبية وتلويح واضح أمام الكتف",
        frames: [
          { rAnchor: "high-wave", rOffset: [-0.08, 0, 0.04], rWristRot: [0, 0, -0.2] },
          { rAnchor: "high-wave", rOffset: [0.1, 0.04, 0.06], rWristRot: [0, 0, 0.22] },
          { rAnchor: "high-wave", rOffset: [-0.06, 0, 0.04], rWristRot: [0, 0, -0.16] },
        ],
      },
      phaseLabelsAr: [
        "ارفع اليد اليمنى المفتوحة بمستوى الكتف",
        "لوّح بها بلطف يميناً ويساراً",
        "ابتسم بوضوح مع نطق شفوي خفيف لكلمة Hallo",
      ],
      faceNoteAr: "التواصل البصري المستقيم مهم جداً في ثقافة الصم الألمانية.",
      grammarTipAr: "لـ «Guten Tag» تُؤدى إشارة GUT (الإبهام للأعلى) ثم TAG.",
    },
    {
      id: "dgs-danke",
      languageId: "dgs",
      category: "greetings",
      gloss: "DANKE",
      labelAr: "شكراً (Danke)",
      spokenText: "Danke schön",
      handPose: { ...P_FLAT_PALM, pitch: -22 },
      choreography: {
        durationSec: 2.0,
        expression: "nod",
        expressionLabelAr: "ابتسامة وإيماءة امتنان ألمانية مهذبة",
        frames: [
          { rAnchor: "chin", rOffset: [0, 0.01, 0.0] },
          { rAnchor: "out-forward", rOffset: [0.02, 0.24, -0.06], rWristRot: [0.25, 0, 0] },
          { rAnchor: "out-forward", rOffset: [0.02, 0.04, 0.02], rWristRot: [0.34, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "المس الذقن بأطراف أصابع اليد اليمنى المفرودة",
        "حرّك اليد بسلاسة للأمام نحو الشخص الآخر",
        "أومئ بالرأس برفق مع نطق شفوي لـ Danke",
      ],
      faceNoteAr: "النطق الشفوي الخفيف (Mundbild) يميز بين DANKE و BITTE في DGS.",
      grammarTipAr: "لـ «Danke schön» تُؤدى الحركة بمدى أوسع وابتسامة أوضح.",
    },
    {
      id: "dgs-bitte",
      languageId: "dgs",
      category: "greetings",
      gloss: "BITTE",
      labelAr: "من فضلك / عفواً (Bitte)",
      spokenText: "Bitte",
      handPose: { ...P_FLAT_PALM, pitch: -34 },
      choreography: {
        durationSec: 2.1,
        expression: "smile",
        expressionLabelAr: "تعبير مهذب مع بسط الكف للأمام",
        frames: [
          { rAnchor: "chest", rOffset: [-0.04, 0.1, 0.08] },
          { rAnchor: "out-forward", rOffset: [-0.02, 0.1, 0.0], rWristRot: [0.22, 0, 0] },
          { rAnchor: "out-forward", rOffset: [-0.02, 0.04, 0.06], rWristRot: [0.28, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "ابدأ بالكف الأيمن المفرود أمام الصدر وباطنه للأعلى",
        "قدّم الكف للأمام بانسيابية (تفضل / من فضلك)",
        "انطق Bitte بالشفاه مع ابتسامة لطيفة",
      ],
      faceNoteAr: "تُستخدم BITTE للطلب المؤدب وكذلك للرد على DANKE بمعنى «عفواً»!",
      grammarTipAr: "أكثر كلمة مهذبة استخداماً في الحياة اليومية بألمانيا.",
    },
    {
      id: "dgs-entschuldigung",
      languageId: "dgs",
      category: "greetings",
      gloss: "ENTSCHULDIGUNG",
      labelAr: "آسف / المعذرة (Entschuldigung)",
      spokenText: "Entschuldigung",
      handPose: { ...P_FLAT_PALM, facing: "back" },
      choreography: {
        durationSec: 2.2,
        expression: "sorry",
        expressionLabelAr: "تعبير اعتذار متعاطف وحواجب مرتفعة من الداخل",
        frames: [
          { rAnchor: "chest", rOffset: [0, 0.08, 0.02] },
          { rAnchor: "chest", rOffset: [-0.12, -0.04, 0.04] },
          { rAnchor: "chest", rOffset: [0.1, -0.02, 0.03] },
        ],
      },
      phaseLabelsAr: [
        "ضع راحة اليد اليمنى على منتصف الصدر",
        "حرّكها ببطء بحركة دائرية ناعمة على الصدر",
        "أظهر تعبير الأسف والاعتذار على الوجه بوضوح",
      ],
      faceNoteAr: "بدون تعبير الاعتذار على الحاجبين لا يكتمل معنى Entschuldigung.",
      grammarTipAr: "تُستخدم للاعتذار ولبدء الحديث بلباقة مع شخص لا تعرفه.",
    },
    {
      id: "dgs-wie-gehts",
      languageId: "dgs",
      category: "questions",
      gloss: "WIE-GEHT'S?",
      labelAr: "كيف حالك؟ (Wie geht's?)",
      spokenText: "Wie geht es dir?",
      handPose: P_OPEN_TWO_PALMS,
      choreography: {
        durationSec: 2.2,
        expression: "question-wh",
        expressionLabelAr: "تقطيب خفيف للحاجبين للاستفسار عن الحال",
        twoHanded: true,
        frames: [
          {
            rAnchor: "chest",
            rOffset: [-0.12, 0.02, 0.14],
            lAnchor: "chest",
            lOffset: [0.14, 0.02, 0.14],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.08, 0.08, 0.12],
            rWristRot: [0, 0.25, -0.18],
            lAnchor: "neutral-left",
            lOffset: [0.08, 0.08, 0.12],
            lWristRot: [0, -0.25, 0.18],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.06, 0.04, 0.14],
            lAnchor: "neutral-left",
            lOffset: [0.06, 0.04, 0.14],
          },
        ],
      },
      phaseLabelsAr: [
        "ارفع كلتا اليدين أمام الصدر براحتين متقاربتين",
        "افتح اليدين للخارج للأعلى بحركة استفهام واضحة",
        "أضف تعبير السؤال بالوجه وميل خفيف للرأس",
      ],
      faceNoteAr: "تُرفق بنطق شفوي خفيف لـ Wie geht's.",
      grammarTipAr: "للإجابة «Gut, danke»: الإبهام للأعلى ثم إشارة DANKE.",
    },
    {
      id: "dgs-name",
      languageId: "dgs",
      category: "questions",
      gloss: "NAME",
      labelAr: "الاسم (Name)",
      spokenText: "Wie heißt du?",
      handPose: P_TWO_FINGERS_H,
      choreography: {
        durationSec: 2.0,
        expression: "question-wh",
        expressionLabelAr: "تقطيب خفيف للحاجبين عند السؤال عن الاسم",
        frames: [
          { rAnchor: "forehead", rOffset: [-0.04, 0.0, 0.02] },
          { rAnchor: "neutral-center", rOffset: [-0.02, 0.34, 0.08], rWristRot: [0.22, 0, 0] },
          { rAnchor: "out-forward", rOffset: [0.0, 0.18, 0.02] },
        ],
      },
      phaseLabelsAr: [
        "ارفع السبابة والوسطى لليد اليمنى قرب الجبهة",
        "حرّكهما للأمام بحركة قصيرة واضحة (NAME في DGS)",
        "قطّب الحاجبين للسؤال: DEIN NAME WAS?",
      ],
      faceNoteAr: "أسئلة W-Fragen في الألمانية (Was/Wo/Wie) تتطلب تقطيباً واضحاً للحاجبين.",
      grammarTipAr: "في DGS: DEIN NAME WAS؟ (اسمك ماذا؟).",
    },
    {
      id: "dgs-was",
      languageId: "dgs",
      category: "questions",
      gloss: "WAS?",
      labelAr: "ماذا؟ (Was?)",
      spokenText: "Was?",
      handPose: P_OPEN_TWO_PALMS,
      choreography: {
        durationSec: 2.0,
        expression: "question-wh",
        expressionLabelAr: "تقطيب الحاجبين لأسئلة W-Frage في DGS",
        twoHanded: true,
        frames: [
          {
            rAnchor: "neutral-right",
            rOffset: [-0.04, 0.02, 0.08],
            lAnchor: "neutral-left",
            lOffset: [0.04, 0.02, 0.08],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.14, 0.04, 0.14],
            lAnchor: "neutral-left",
            lOffset: [0.14, 0.04, 0.14],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.08, 0.02, 0.12],
            lAnchor: "neutral-left",
            lOffset: [0.08, 0.02, 0.12],
          },
        ],
      },
      phaseLabelsAr: [
        "افتح راحتي اليدين للأعلى أمام الجسم",
        "افتحهما جانباً بحركة استفهام واضحة",
        "قطّب الحاجبين بوضوح مع نطق شفوي لكلمة Was",
      ],
      faceNoteAr: "تقطيب الحاجبين يحدد نحوياً أنها جملة سؤال W.",
      grammarTipAr: "تأتي كلمة الاستفهام WAS في نهاية جملة DGS.",
    },
    {
      id: "dgs-wo",
      languageId: "dgs",
      category: "questions",
      gloss: "WO?",
      labelAr: "أين؟ (Wo?)",
      spokenText: "Wo?",
      handPose: P_OPEN_TWO_PALMS,
      choreography: {
        durationSec: 2.0,
        expression: "question-wh",
        expressionLabelAr: "تقطيب الحاجبين وحركة بحث جانبية باليدين",
        twoHanded: true,
        frames: [
          {
            rAnchor: "neutral-right",
            rOffset: [-0.1, 0.02, 0.1],
            lAnchor: "neutral-left",
            lOffset: [0.02, 0.02, 0.1],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [0.02, 0.04, 0.1],
            lAnchor: "neutral-left",
            lOffset: [0.12, 0.04, 0.1],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [-0.1, 0.02, 0.1],
            lAnchor: "neutral-left",
            lOffset: [0.02, 0.02, 0.1],
          },
        ],
      },
      phaseLabelsAr: [
        "افتح اليدين براحتين للأعلى أمام الجسم",
        "حرّكهما معاً بتموّج جانبي متوازي للبحث عن المكان",
        "أضف تقطيب الحاجبين ونطق Wo بالشفاه",
      ],
      faceNoteAr: "تُستخدم مع المكان قبلها: ARZT WO؟ (الطبيب أين؟).",
      grammarTipAr: "لاحظ أن WO في DGS تُؤدى بكلتا اليدين المفتوحتين.",
    },
    {
      id: "dgs-verstehen",
      languageId: "dgs",
      category: "daily",
      gloss: "VERSTEHEN",
      labelAr: "أفهم (Verstehen)",
      spokenText: "Ich verstehe",
      handPose: P_INDEX_POINT,
      choreography: {
        durationSec: 2.0,
        expression: "nod",
        expressionLabelAr: "إيماءة فهم واضحة مع تلامس الصدغ",
        frames: [
          { rAnchor: "temple", rOffset: [-0.02, 0.0, 0.04] },
          { rAnchor: "temple", rOffset: [-0.06, 0.12, 0.08], rWristRot: [-0.14, 0, 0] },
          { rAnchor: "temple", rOffset: [-0.04, 0.1, 0.06] },
        ],
      },
      phaseLabelsAr: [
        "قرّب السبابة اليمنى من الصدغ",
        "ارفعها للأعلى بحركة واضحة متزامنة مع الإيماءة",
        "لـ «لا أفهم» (Nicht verstehen) هزّ الرأس جانباً مع نفس الإشارة",
      ],
      faceNoteAr: "في DGS يمكن نفي VERSTEHEN بهز الرأس فقط دون إشارة إضافية!",
      grammarTipAr: "تسمى هذه القاعدة النفي غير اليدوي (Non-manual negation).",
    },
    {
      id: "dgs-wasser",
      languageId: "dgs",
      category: "daily",
      gloss: "WASSER",
      labelAr: "ماء (Wasser)",
      spokenText: "Wasser",
      handPose: P_C_CUP,
      choreography: {
        durationSec: 2.1,
        expression: "neutral",
        expressionLabelAr: "حركة الشرب بالكأس مع نطق شفوي لـ Wasser",
        frames: [
          { rAnchor: "neutral-center", rOffset: [-0.04, 0.16, 0.08] },
          { rAnchor: "mouth", rOffset: [-0.02, -0.02, 0.08], rWristRot: [-0.42, 0, 0] },
          { rAnchor: "mouth", rOffset: [-0.02, -0.04, 0.06], rWristRot: [-0.52, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "شكّل كأساً باليد اليمنى (حرف C)",
        "ارفع اليد نحو الفم بحركة الشرب",
        "رافقها بنطق شفوي واضح لكلمة Wasser",
      ],
      faceNoteAr: "الشفاه تميز WASSER عن KAFFEE أو TEE عند استخدام حركة الشرب.",
      grammarTipAr: "ترتيب DGS المثالي: WASSER · BITTE.",
    },
    {
      id: "dgs-haus",
      languageId: "dgs",
      category: "places_work",
      gloss: "HAUS",
      labelAr: "منزل (Haus)",
      spokenText: "Haus",
      handPose: P_ROOF_HANDS,
      choreography: {
        durationSec: 2.2,
        expression: "neutral",
        expressionLabelAr: "تشكيل سقف البيت باليدين بوضوح",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-roof",
            rOffset: [0.06, 0.08, 0.04],
            lAnchor: "two-hands-roof",
            lOffset: [0.24, 0.08, 0.04],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [0.06, 0.22, 0.06],
            lAnchor: "neutral-left",
            lOffset: [-0.06, 0.22, 0.06],
          },
          {
            rAnchor: "neutral-right",
            rOffset: [0.08, 0.0, 0.06],
            lAnchor: "neutral-left",
            lOffset: [-0.08, 0.0, 0.06],
          },
        ],
      },
      phaseLabelsAr: [
        "أوصِل أطراف أصابع الكفين في الأعلى بشكل سقف",
        "افتح اليدين بانحدار السقف",
        "انزل بهما للأسفل لرسم الجدران",
      ],
      faceNoteAr: "تعبير هادئ ومستقر.",
      grammarTipAr: "لـ «في المنزل / zu Hause» تُستخدم نفس الإشارة مع السياق.",
    },
    {
      id: "dgs-hilfe",
      languageId: "dgs",
      category: "health_help",
      gloss: "HILFE",
      labelAr: "مساعدة (Hilfe)",
      spokenText: "Hilfe, bitte",
      handPose: P_THUMBS_UP_ON_PALM,
      choreography: {
        durationSec: 2.1,
        expression: "urgent",
        expressionLabelAr: "تعبير واضح وحازم لطلب المساعدة",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.02, -0.06, 0.02],
            lAnchor: "two-hands-stack",
            lOffset: [0.06, -0.18, 0.02],
          },
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.02, 0.16, 0.08],
            lAnchor: "two-hands-stack",
            lOffset: [0.06, 0.04, 0.08],
          },
          {
            rAnchor: "chest",
            rOffset: [-0.04, 0.16, 0.14],
            lAnchor: "chest",
            lOffset: [0.06, 0.04, 0.14],
          },
        ],
      },
      phaseLabelsAr: [
        "ضع قبضة اليد اليمنى المرفوعة الإبهام فوق راحة اليسرى",
        "ارفع اليدين معاً نحو صدرك لتعني «ساعدني» (Hilf mir)",
        "وجّه الحركة للأمام لتعني «أساعدك» (Ich helfe dir)",
      ],
      faceNoteAr: "تعبير الجدية وفتح العينين يوضحان الحاجة للمساعدة.",
      grammarTipAr: "الفعل HELFEN في DGS فعل اتجاهي يتغير معناه باتجاه المسار.",
    },
    {
      id: "dgs-arzt",
      languageId: "dgs",
      category: "health_help",
      gloss: "ARZT",
      labelAr: "طبيب (Arzt — فحص النبض)",
      spokenText: "Arzt",
      handPose: {
        ...P_TWO_FINGERS_H,
        bodyZone: "two-hands",
        secondaryPose: {
          facing: "palm",
          pitch: -55,
          thumb: "out",
          index: { ext: 1, spread: 2 },
          middle: { ext: 1, spread: 0 },
          ring: { ext: 1, spread: -2 },
          pinky: { ext: 1, spread: -4 },
          handedness: "left",
        },
      },
      choreography: {
        durationSec: 2.1,
        expression: "urgent",
        expressionLabelAr: "تعبير جاد واضح أثناء النقر على نبض المعصم",
        twoHanded: true,
        frames: [
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.04, 0.06, 0.02],
            lAnchor: "two-hands-stack",
            lOffset: [0.08, -0.1, 0.02],
          },
          {
            rAnchor: "two-hands-stack",
            rOffset: [0.02, -0.06, 0.04],
            lAnchor: "two-hands-stack",
            lOffset: [0.08, -0.1, 0.02],
          },
          {
            rAnchor: "two-hands-stack",
            rOffset: [-0.02, 0.04, 0.02],
            lAnchor: "two-hands-stack",
            lOffset: [0.08, -0.1, 0.02],
          },
        ],
      },
      phaseLabelsAr: [
        "مدّ المعصم الأيسر للأمام بوضوح",
        "المس مكان النبض بإصبعين من اليد اليمنى مرتين",
        "انطق Arzt بالشفاه مع تعبير جاد",
      ],
      faceNoteAr: "للسؤال «أين الطبيب؟»: ARZT · WO؟",
      grammarTipAr: "إشارة ARZT في ألمانيا بصرية واضحة ومفهومة فوراً.",
    },
    {
      id: "dgs-ja",
      languageId: "dgs",
      category: "daily",
      gloss: "JA",
      labelAr: "نعم (Ja)",
      spokenText: "Ja",
      handPose: P_FIST_S,
      choreography: {
        durationSec: 1.9,
        expression: "nod",
        expressionLabelAr: "إيماءة رأس متزامنة بالتأكيد",
        frames: [
          { rAnchor: "neutral-right", rOffset: [0, 0.14, 0.02], rWristRot: [-0.14, 0, 0] },
          { rAnchor: "neutral-right", rOffset: [0, 0.02, 0.08], rWristRot: [0.4, 0, 0] },
          { rAnchor: "neutral-right", rOffset: [0, 0.12, 0.02], rWristRot: [-0.08, 0, 0] },
        ],
      },
      phaseLabelsAr: [
        "اقبض اليد اليمنى أمام الكتف",
        "أمل المعصم للأسفل بحركة إيماءة واضحة",
        "أومئ برأسك بالتزامن لتأكيد الموافقة",
      ],
      faceNoteAr: "حركة الرأس أساسية لوضوح الإجابة الإيجابية في DGS.",
      grammarTipAr: "لـ «NEIN / لا» يُهز الرأس مع حركة فتح/غلق الأصابع.",
    },
  ],
  dialogues: [
    {
      id: "dgs-dlg-1",
      titleAr: "التعارف بالألمانية (Kennenlernen)",
      situationAr: "محادثة تعارف أصلية بلغة الإشارة الألمانية DGS",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "مرحباً! كيف حالك؟ ما اسمك؟",
          glossLine: "HALLO · WIE-GEHT'S? · NAME · WAS?",
          signIds: ["dgs-hallo", "dgs-wie-gehts", "dgs-name", "dgs-was"],
        },
        {
          speaker: "B",
          speakerLabelAr: "المُحاور",
          ar: "نعم، أفهمك — شكراً جزيلاً!",
          glossLine: "JA · VERSTEHEN · DANKE",
          signIds: ["dgs-ja", "dgs-verstehen", "dgs-danke"],
        },
      ],
    },
    {
      id: "dgs-dlg-2",
      titleAr: "البحث عن طبيب (Beim Arzt)",
      situationAr: "موقف طارئ في ألمانيا بترتيب DGS",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "أنت",
          ar: "المعذرة، ساعدني من فضلك — أين الطبيب؟",
          glossLine: "ENTSCHULDIGUNG · HILFE · BITTE · ARZT · WO?",
          signIds: ["dgs-entschuldigung", "dgs-hilfe", "dgs-bitte", "dgs-arzt", "dgs-wo"],
        },
        {
          speaker: "B",
          speakerLabelAr: "المُساعد",
          ar: "نعم، أفهمك — تفضل ماء!",
          glossLine: "JA · VERSTEHEN · WASSER · BITTE",
          signIds: ["dgs-ja", "dgs-verstehen", "dgs-wasser", "dgs-bitte"],
        },
      ],
    },
    {
      id: "dgs-dlg-3",
      titleAr: "في المنزل (Zu Hause)",
      situationAr: "حوار يومي مهذب في المنزل",
      turns: [
        {
          speaker: "A",
          speakerLabelAr: "المُضيف",
          ar: "مرحباً في المنزل! هل تريد ماء؟",
          glossLine: "HALLO · HAUS · WASSER?",
          signIds: ["dgs-hallo", "dgs-haus", "dgs-wasser"],
        },
        {
          speaker: "B",
          speakerLabelAr: "الضيف",
          ar: "نعم من فضلك، شكراً!",
          glossLine: "JA · BITTE · DANKE",
          signIds: ["dgs-ja", "dgs-bitte", "dgs-danke"],
        },
      ],
    },
  ],
};

export const FULL_BODY_LANGUAGES_PART_1: FullBodySignLanguageCurriculum[] = [
  ARSL_CURRICULUM,
  ASL_CURRICULUM,
  BSL_CURRICULUM,
  LSF_CURRICULUM,
  DGS_CURRICULUM,
];
