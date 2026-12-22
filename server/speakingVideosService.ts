import { isBritishLang, toBritishEnglishText, toBritishPronAr } from "./britishEnglish.ts";
import {
  cachePath,
  isTargetForeignLang,
  LANG_NAME_AR,
  readJsonFile,
  translateUniqueStrings,
  writeJsonFile,
  type SupportedForeignLang,
} from "./targetLangService.ts";

export type SpeakingSceneTheme =
  | "greeting"
  | "cafe"
  | "street"
  | "office"
  | "travel"
  | "studio";

export interface SpeakingVideoLine {
  id: string;
  speaker: "A" | "B";
  speakerNameAr: string;
  text: string;
  pron: string;
  ar: string;
  fastNoteAr?: string;
}

export interface SpeakingVideoQuizItem {
  id: string;
  listenLineIdx: number;
  questionAr: string;
  optionsAr: string[];
  correctIdx: number;
}

export interface SpeakingVideoLesson {
  id: string;
  levelIdx: number;
  levelCode: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  levelNameAr: string;
  speedLabelAr: string;
  recommendedRate: number;
  titleAr: string;
  subtitleAr: string;
  sceneTheme: SpeakingSceneTheme;
  durationSec: number;
  speedTipAr: string;
  lines: SpeakingVideoLine[];
  quiz: SpeakingVideoQuizItem[];
}

export interface SpeakingLevelMeta {
  levelIdx: number;
  code: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  nameAr: string;
  speedLabelAr: string;
  recommendedRate: number;
  goalAr: string;
}

export const SPEAKING_LEVELS: SpeakingLevelMeta[] = [
  {
    levelIdx: 0,
    code: "A1",
    nameAr: "مبتدئ تأسيسي",
    speedLabelAr: "بطيء وواضح (0.75x)",
    recommendedRate: 0.75,
    goalAr: "نطق الكلمات الأساسية بهدوء ووضوح تام لبناء الأذن من الصفر.",
  },
  {
    levelIdx: 1,
    code: "A2",
    nameAr: "محادثة يومية",
    speedLabelAr: "متوازن (0.85x)",
    recommendedRate: 0.85,
    goalAr: "جمل يومية مترابطة في المطعم والسوق والعمل بسرعة لطيفة.",
  },
  {
    levelIdx: 2,
    code: "B1",
    nameAr: "ربط الكلمات",
    speedLabelAr: "طبيعي (1.0x)",
    recommendedRate: 1.0,
    goalAr: "اكتشف كيف يربط المتحدثون الكلمات ببعضها دون توقف.",
  },
  {
    levelIdx: 3,
    code: "B2",
    nameAr: "السرعة الواقعية",
    speedLabelAr: "سريع (1.15x)",
    recommendedRate: 1.15,
    goalAr: "اختصارات الشارع والردود العفوية بسرعة حديث يومي حقيقي.",
  },
  {
    levelIdx: 4,
    code: "C1",
    nameAr: "تدفق عالٍ",
    speedLabelAr: "سريع جداً (1.28x)",
    recommendedRate: 1.28,
    goalAr: "نقاشات سريعة، مقابلات عمل، وتعبيرات متصلة عالية الإيقاع.",
  },
  {
    levelIdx: 5,
    code: "C2",
    nameAr: "احتراف المتحدث السريع",
    speedLabelAr: "سرعة فائقة (1.42x)",
    recommendedRate: 1.42,
    goalAr: "افهم أي متحدث سريع فوراً دون تقطيع أو ترجمة حرفية.",
  },
];

const BASE_VIDEOS: SpeakingVideoLesson[] = [
  // ======================== A1 ========================
  {
    id: "sp-a1-1",
    levelIdx: 0,
    levelCode: "A1",
    levelNameAr: "مبتدئ تأسيسي",
    speedLabelAr: "بطيء وواضح · 0.75x",
    recommendedRate: 0.75,
    titleAr: "أول تعارف: الاسم والبلد",
    subtitleAr: "جمل قصيرة جداً ومخارج واضحة للمبتدئ تماماً",
    sceneTheme: "greeting",
    durationSec: 45,
    speedTipAr: "ركز على سماع الكلمة المفتاحية في كل جملة (name، from، nice) قبل أن تسرّع الصوت.",
    lines: [
      {
        id: "a1-1-1",
        speaker: "A",
        speakerNameAr: "طارق",
        text: "Hello! My name is Tariq. What is your name?",
        pron: "هَلو! ماي نيم إز طارِق. وَت إز يور نيم؟",
        ar: "مرحباً! اسمي طارق. ما اسمك؟",
        fastNoteAr: "تسمع «name is» متصلتين بخفة كأنهما كلمة واحدة.",
      },
      {
        id: "a1-1-2",
        speaker: "B",
        speakerNameAr: "آدم",
        text: "Hi Tariq! I am Adam. Nice to meet you.",
        pron: "هاي طارِق! آي أم آدَم. نايس تو ميت يو.",
        ar: "أهلاً طارق! أنا آدم. تشرفت بمعرفتك.",
      },
      {
        id: "a1-1-3",
        speaker: "A",
        speakerNameAr: "طارق",
        text: "Nice to meet you too. Where are you from?",
        pron: "نايس تو ميت يو تو. وير آر يو فرَم؟",
        ar: "تشرفت بك أيضاً. من أين أنت؟",
      },
      {
        id: "a1-1-4",
        speaker: "B",
        speakerNameAr: "آدم",
        text: "I am from Baghdad. And how about you?",
        pron: "آي أم فرَم بَغداد. أند هاو أباوت يو؟",
        ar: "أنا من بغداد. وماذا عنك؟",
      },
      {
        id: "a1-1-5",
        speaker: "A",
        speakerNameAr: "طارق",
        text: "I live here now. I am learning every day.",
        pron: "آي لِڤ هير ناو. آي أم ليرنِنگ إيڤري دي.",
        ar: "أنا أعيش هنا الآن. وأتعلم كل يوم.",
      },
    ],
    quiz: [
      {
        id: "q-a1-1-1",
        listenLineIdx: 0,
        questionAr: "ما السؤال الذي طرحه طارق في البداية؟",
        optionsAr: ["ما اسمك؟", "كم عمرك؟", "أين تعمل؟"],
        correctIdx: 0,
      },
      {
        id: "q-a1-1-2",
        listenLineIdx: 3,
        questionAr: "من أين قال آدم إنه قادم؟",
        optionsAr: ["من لندن", "من بغداد", "من باريس"],
        correctIdx: 1,
      },
      {
        id: "q-a1-1-3",
        listenLineIdx: 4,
        questionAr: "ماذا يفعل طارق كل يوم؟",
        optionsAr: ["يسافر", "يتعلم كل يوم", "ينام مبكراً"],
        correctIdx: 1,
      },
    ],
  },
  {
    id: "sp-a1-2",
    levelIdx: 0,
    levelCode: "A1",
    levelNameAr: "مبتدئ تأسيسي",
    speedLabelAr: "بطيء وواضح · 0.75x",
    recommendedRate: 0.75,
    titleAr: "طلب القهوة في المقهى",
    subtitleAr: "كيف تطلب مشروبك بأدب وبجمل بسيطة",
    sceneTheme: "cafe",
    durationSec: 48,
    speedTipAr: "عندما يطلب الشخص في المقهى، التقط فقط اسم الشيء (coffee، water، bill).",
    lines: [
      {
        id: "a1-2-1",
        speaker: "A",
        speakerNameAr: "الزبون",
        text: "Excuse me, can I have a coffee, please?",
        pron: "إكسكيوز مي، كان آي هاڤ أ كوفي، پليز؟",
        ar: "عذراً، هل يمكنني الحصول على قهوة من فضلك؟",
        fastNoteAr: "«can I» تُلفظ متصلة بسرعة: كَناي.",
      },
      {
        id: "a1-2-2",
        speaker: "B",
        speakerNameAr: "الموظف",
        text: "Sure! Hot or iced? Small or large?",
        pron: "شور! هوت أور آيست؟ سمول أور لارج؟",
        ar: "بالتأكيد! ساخنة أم مثلجة؟ صغيرة أم كبيرة؟",
      },
      {
        id: "a1-2-3",
        speaker: "A",
        speakerNameAr: "الزبون",
        text: "One large hot coffee, and a bottle of water.",
        pron: "وَن لارج هوت كوفي، أند أ بوتِل أڤ ووتِر.",
        ar: "قهوة ساخنة كبيرة واحدة، وزجاجة ماء.",
      },
      {
        id: "a1-2-4",
        speaker: "B",
        speakerNameAr: "الموظف",
        text: "Anything else? We have fresh cake today.",
        pron: "إنيثِنگ إلس؟ وي هاڤ فرِش كيك تودي.",
        ar: "أي شيء آخر؟ لدينا كعك طازج اليوم.",
      },
      {
        id: "a1-2-5",
        speaker: "A",
        speakerNameAr: "الزبون",
        text: "No, thank you. How much is it?",
        pron: "نو، ثانك يو. هاو مَتش إز إت؟",
        ar: "لا، شكراً لك. كم الحساب؟",
      },
    ],
    quiz: [
      {
        id: "q-a1-2-1",
        listenLineIdx: 2,
        questionAr: "ما حجم القهوة الذي طلبه الزبون؟",
        optionsAr: ["صغيرة ومثلجة", "كبيرة وساخنة", "متوسطة مع حليب"],
        correctIdx: 1,
      },
      {
        id: "q-a1-2-2",
        listenLineIdx: 3,
        questionAr: "ماذا عرض الموظف مع القهوة؟",
        optionsAr: ["كعك طازج", "عصير برتقال", "شاي أخضر"],
        correctIdx: 0,
      },
      {
        id: "q-a1-2-3",
        listenLineIdx: 4,
        questionAr: "بماذا سأل الزبون في النهاية؟",
        optionsAr: ["أين الحمام؟", "كم السعر؟", "متى تغلقون؟"],
        correctIdx: 1,
      },
    ],
  },
  {
    id: "sp-a1-3",
    levelIdx: 0,
    levelCode: "A1",
    levelNameAr: "مبتدئ تأسيسي",
    speedLabelAr: "بطيء وواضح · 0.75x",
    recommendedRate: 0.75,
    titleAr: "السؤال عن الاتجاهات",
    subtitleAr: "يمين ويسار وأين تقع المحطة بوضوح",
    sceneTheme: "street",
    durationSec: 46,
    speedTipAr: "ركز على كلمات الاتجاه (left، right، straight) ولا تقلق من بقية الكلمات الصغيرة.",
    lines: [
      {
        id: "a1-3-1",
        speaker: "A",
        speakerNameAr: "المسافر",
        text: "Excuse me, where is the train station?",
        pron: "إكسكيوز مي، وير إز ذَ ترين ستيشن؟",
        ar: "لو سمحت، أين محطة القطار؟",
      },
      {
        id: "a1-3-2",
        speaker: "B",
        speakerNameAr: "المار",
        text: "Go straight ahead for two minutes.",
        pron: "غو ستريت أهيد فور تو مِنيتس.",
        ar: "امشِ للأمام مباشرة لمدة دقيقتين.",
      },
      {
        id: "a1-3-3",
        speaker: "B",
        speakerNameAr: "المار",
        text: "Then turn left at the big bank.",
        pron: "ذين تيرن لِفت أت ذَ بِيغ بانك.",
        ar: "ثم انعطف يساراً عند المصرف الكبير.",
      },
      {
        id: "a1-3-4",
        speaker: "A",
        speakerNameAr: "المسافر",
        text: "Is it far from here?",
        pron: "إز إت فار فرَم هير؟",
        ar: "هل هي بعيدة من هنا؟",
      },
      {
        id: "a1-3-5",
        speaker: "B",
        speakerNameAr: "المار",
        text: "No, it is very close. You will see it.",
        pron: "نو، إت إز ڤيري كلوز. يو وِل سي إت.",
        ar: "لا، إنها قريبة جداً. ستراها أمامك.",
      },
    ],
    quiz: [
      {
        id: "q-a1-3-1",
        listenLineIdx: 0,
        questionAr: "عمَّ يبحث المسافر؟",
        optionsAr: ["المستشفى", "محطة القطار", "الفندق"],
        correctIdx: 1,
      },
      {
        id: "q-a1-3-2",
        listenLineIdx: 2,
        questionAr: "إلى أي جهة يجب أن ينعطف عند المصرف؟",
        optionsAr: ["يساراً", "يميناً", "يعود للخلف"],
        correctIdx: 0,
      },
      {
        id: "q-a1-3-3",
        listenLineIdx: 4,
        questionAr: "هل المكان بعيد؟",
        optionsAr: ["نعم يحتاج سيارة", "لا بل قريب جداً", "يستغرق ساعة"],
        correctIdx: 1,
      },
    ],
  },
  {
    id: "sp-a1-4",
    levelIdx: 0,
    levelCode: "A1",
    levelNameAr: "مبتدئ تأسيسي",
    speedLabelAr: "بطيء وواضح · 0.75x",
    recommendedRate: 0.75,
    titleAr: "روتين الصباح البسيط",
    subtitleAr: "التحدث عن يومك وأوقاتك بجمل قصيرة",
    sceneTheme: "studio",
    durationSec: 44,
    speedTipAr: "لاحظ كيف تتكرر أفعال اليوم (wake up، drink، go) بنفس الإيقاع السهل.",
    lines: [
      {
        id: "a1-4-1",
        speaker: "A",
        speakerNameAr: "المدرب",
        text: "What time do you wake up every morning?",
        pron: "وَت تايم دو يو ويك أب إيڤري مورنِنگ؟",
        ar: "في أي ساعة تستيقظ كل صباح؟",
      },
      {
        id: "a1-4-2",
        speaker: "B",
        speakerNameAr: "المتدرب",
        text: "I usually wake up at seven o'clock.",
        pron: "آي يوژوَلي ويك أب أت سِڤِن أكلوك.",
        ar: "أستيقظ عادة في الساعة السابعة.",
      },
      {
        id: "a1-4-3",
        speaker: "A",
        speakerNameAr: "المدرب",
        text: "And what do you do after breakfast?",
        pron: "أند وَت دو يو دو آفتِر بريكفَست؟",
        ar: "وماذا تفعل بعد الفطور؟",
      },
      {
        id: "a1-4-4",
        speaker: "B",
        speakerNameAr: "المتدرب",
        text: "I go to work by bus at eight.",
        pron: "آي غو تو وِرك باي بَس أت إيت.",
        ar: "أذهب إلى العمل بالحافلة في الثامنة.",
      },
      {
        id: "a1-4-5",
        speaker: "B",
        speakerNameAr: "المتدرب",
        text: "In the evening, I read and relax.",
        pron: "إن ذَ إيڤنِنگ، آي ريد أند ريلاكس.",
        ar: "وفي المساء، أقرأ وأستريح.",
      },
    ],
    quiz: [
      {
        id: "q-a1-4-1",
        listenLineIdx: 1,
        questionAr: "متى يستيقظ المتدرب عادة؟",
        optionsAr: ["الساعة السابعة", "الساعة التاسعة", "الساعة الخامسة"],
        correctIdx: 0,
      },
      {
        id: "q-a1-4-2",
        listenLineIdx: 3,
        questionAr: "كيف يذهب إلى العمل؟",
        optionsAr: ["مشي على الأقدام", "بالحافلة", "بالدراجة"],
        correctIdx: 1,
      },
      {
        id: "q-a1-4-3",
        listenLineIdx: 4,
        questionAr: "ماذا يفعل في المساء؟",
        optionsAr: ["يطبخ العشاء", "يقرأ ويستريح", "يذهب للنادي"],
        correctIdx: 1,
      },
    ],
  },

  // ======================== A2 ========================
  {
    id: "sp-a2-1",
    levelIdx: 1,
    levelCode: "A2",
    levelNameAr: "محادثة يومية",
    speedLabelAr: "متوازن · 0.85x",
    recommendedRate: 0.85,
    titleAr: "في المتجر: المقاس واللون",
    subtitleAr: "حوار طبيعي عند شراء ملابس أو أغراض",
    sceneTheme: "street",
    durationSec: 52,
    speedTipAr: "اسمع الجملة كاملة دون ترجمة كلمة كلمة، واربط سرعة 0.85x ثم ارفعها لـ 1.0x.",
    lines: [
      {
        id: "a2-1-1",
        speaker: "A",
        speakerNameAr: "البائع",
        text: "Welcome! Are you looking for anything special today?",
        pron: "ويلكَم! آر يو لوكِنگ فور إنيثِنگ سپيشَل تودي؟",
        ar: "أهلاً بك! هل تبحث عن شيء محدد اليوم؟",
      },
      {
        id: "a2-1-2",
        speaker: "B",
        speakerNameAr: "المشتري",
        text: "Yes, I need a light jacket for the autumn weather.",
        pron: "يِس، آي نيد أ لايت جاكِت فور ذَ أوتَم ويذَر.",
        ar: "نعم، أحتاج إلى سترة خفيفة لطقس الخريف.",
      },
      {
        id: "a2-1-3",
        speaker: "A",
        speakerNameAr: "البائع",
        text: "We have this blue one. Would you like to try it on?",
        pron: "وي هاڤ ذِس بلو وَن. وُد يو لايك تو تراي إت أون؟",
        ar: "لدينا هذه الزرقاء. هل تحب أن تقيسها؟",
        fastNoteAr: "«try it on» تُلفظ كأنها كلمة متصلة: ترايِت أون.",
      },
      {
        id: "a2-1-4",
        speaker: "B",
        speakerNameAr: "المشتري",
        text: "Yes, thank you. Do you also have a medium size?",
        pron: "يِس، ثانك يو. دو يو أولسو هاڤ أ ميديَم سايز؟",
        ar: "نعم، شكراً لك. هل لديكم مقاس متوسط أيضاً؟",
      },
      {
        id: "a2-1-5",
        speaker: "A",
        speakerNameAr: "البائع",
        text: "Of course, let me check the back room for you right now.",
        pron: "أڤ كورس، لِت مي تشِك ذَ باك روم فور يو رايت ناو.",
        ar: "بالطبع، دعني أتفقد المخزن الخلفي لك حالاً.",
      },
    ],
    quiz: [
      {
        id: "q-a2-1-1",
        listenLineIdx: 1,
        questionAr: "ماذا يريد المشتري؟",
        optionsAr: ["حذاء رياضي", "سترة خفيفة للخريف", "قبعة شتوية"],
        correctIdx: 1,
      },
      {
        id: "q-a2-1-2",
        listenLineIdx: 2,
        questionAr: "ما لون السترة التي عرضها البائع؟",
        optionsAr: ["سوداء", "حمراء", "زرقاء"],
        correctIdx: 2,
      },
      {
        id: "q-a2-1-3",
        listenLineIdx: 3,
        questionAr: "ما المقاس الذي طلبه المشتري؟",
        optionsAr: ["متوسط (Medium)", "كبير جداً", "صغير"],
        correctIdx: 0,
      },
    ],
  },
  {
    id: "sp-a2-2",
    levelIdx: 1,
    levelCode: "A2",
    levelNameAr: "محادثة يومية",
    speedLabelAr: "متوازن · 0.85x",
    recommendedRate: 0.85,
    titleAr: "حجز موعد في العيادة",
    subtitleAr: "التواصل هاتفياً لوصف موعد أو حالة بسيطة",
    sceneTheme: "office",
    durationSec: 54,
    speedTipAr: "في المكالمات الصوتية، ركّز على الأيام والأرقام (Thursday، ten thirty) لتحديد المعلومة فوراً.",
    lines: [
      {
        id: "a2-2-1",
        speaker: "A",
        speakerNameAr: "الاستقبال",
        text: "Good morning, City Medical Clinic. How can I help you?",
        pron: "غود مورنِنگ، سِتي ميديكَل كلينِك. هاو كان آي هيلپ يو؟",
        ar: "صباح الخير، عيادة المدينة الطبية. كيف يمكنني مساعدتك؟",
      },
      {
        id: "a2-2-2",
        speaker: "B",
        speakerNameAr: "المريض",
        text: "Hi, I would like to book an appointment with Dr. Karim.",
        pron: "هاي، آي وُد لايك تو بُك أن أپوينتمِنت وِذ دُكتور كَريم.",
        ar: "مرحباً، أود حجز موعد مع الدكتور كريم.",
      },
      {
        id: "a2-2-3",
        speaker: "A",
        speakerNameAr: "الاستقبال",
        text: "We have an opening on Thursday at ten thirty in the morning.",
        pron: "وي هاڤ أن أوپِنِنگ أون ثيرزدي أت تِن ثيرتي إن ذَ مورنِنگ.",
        ar: "لدينا موعد متاح يوم الخميس الساعة العاشرة والنصف صباحاً.",
      },
      {
        id: "a2-2-4",
        speaker: "B",
        speakerNameAr: "المريض",
        text: "Thursday morning works great for me. What should I bring?",
        pron: "ثيرزدي مورنِنگ وِركس غريت فور مي. وَت شُد آي برِنگ؟",
        ar: "صباح الخميس مناسب جداً لي. ماذا يجب أن أحضر معي؟",
      },
      {
        id: "a2-2-5",
        speaker: "A",
        speakerNameAr: "الاستقبال",
        text: "Just your ID card, and please arrive ten minutes early.",
        pron: "جَست يور آي دي كارد، أند پليز أرايڤ تِن مِنيتس إيرلي.",
        ar: "فقط بطاقتك الشخصية، ويرجى الوصول قبل الموعد بعشر دقائق.",
      },
    ],
    quiz: [
      {
        id: "q-a2-2-1",
        listenLineIdx: 2,
        questionAr: "في أي يوم حُدّد الموعد؟",
        optionsAr: ["الاثنين", "الخميس", "السبت"],
        correctIdx: 1,
      },
      {
        id: "q-a2-2-2",
        listenLineIdx: 2,
        questionAr: "ما هو توقيت الموعد؟",
        optionsAr: ["8:00 صباحاً", "10:30 صباحاً", "3:15 عصراً"],
        correctIdx: 1,
      },
      {
        id: "q-a2-2-3",
        listenLineIdx: 4,
        questionAr: "قبل كم دقيقة يجب أن يصل المريض؟",
        optionsAr: ["عشر دقائق", "نصف ساعة", "ساعة كاملة"],
        correctIdx: 0,
      },
    ],
  },
  {
    id: "sp-a2-3",
    levelIdx: 1,
    levelCode: "A2",
    levelNameAr: "محادثة يومية",
    speedLabelAr: "متوازن · 0.85x",
    recommendedRate: 0.85,
    titleAr: "الحديث عن خطط عطلة نهاية الأسبوع",
    subtitleAr: "التعبير عن الخطط والطقس مع صديق",
    sceneTheme: "greeting",
    durationSec: 50,
    speedTipAr: "لاحظ تكرار صيغة «going to» للتخطيط للمستقبل القريب.",
    lines: [
      {
        id: "a2-3-1",
        speaker: "A",
        speakerNameAr: "سالم",
        text: "Hey, do you have any plans for the weekend?",
        pron: "هي، دو يو هاڤ إني پلانز فور ذَ ويك إند؟",
        ar: "أهلاً، هل لديك أي خطط لعطلة نهاية الأسبوع؟",
      },
      {
        id: "a2-3-2",
        speaker: "B",
        speakerNameAr: "ناصر",
        text: "If the weather stays warm, I am going to visit my cousins.",
        pron: "إف ذَ ويذَر ستيز وورم، آي أم غوئِنگ تو ڤِزِت ماي كَزِنز.",
        ar: "إذا بقي الطقس دافئاً، فسأزور أبناء عمي.",
        fastNoteAr: "بالمستويات الأعلى ستسمع «going to» تُنطق «gonna».",
      },
      {
        id: "a2-3-3",
        speaker: "A",
        speakerNameAr: "سالم",
        text: "That sounds fun! Are you taking the car or the train?",
        pron: "ذات ساوندز فَن! آر يو تيكِنگ ذَ كار أور ذَ ترين؟",
        ar: "يبدو ذلك ممتعاً! هل ستأخذ السيارة أم القطار؟",
      },
      {
        id: "a2-3-4",
        speaker: "B",
        speakerNameAr: "ناصر",
        text: "The train is much faster, and I can relax on the way.",
        pron: "ذَ ترين إز مَتش فاستَر، أند آي كان ريلاكس أون ذَ وي.",
        ar: "القطار أسرع بكثير، ويمكنني الاسترخاء في الطريق.",
      },
      {
        id: "a2-3-5",
        speaker: "A",
        speakerNameAr: "سالم",
        text: "Have a wonderful trip, and text me when you get back.",
        pron: "هاڤ أ وَندَرفُل ترِپ، أند تِكست مي وِن يو غِت باك.",
        ar: "رحلة موفقة، وأرسل لي رسالة عندما تعود.",
      },
    ],
    quiz: [
      {
        id: "q-a2-3-1",
        listenLineIdx: 1,
        questionAr: "ما خطة ناصر لعطلة نهاية الأسبوع؟",
        optionsAr: ["زيارة أبناء عمه", "العمل الإضافي", "تنظيف المنزل"],
        correctIdx: 0,
      },
      {
        id: "q-a2-3-2",
        listenLineIdx: 3,
        questionAr: "لماذا يفضّل ناصر القطار؟",
        optionsAr: ["لأنه أرخص فقط", "لأنه أسرع ويمكنه الاسترخاء", "لأن سيارته معطلة"],
        correctIdx: 1,
      },
      {
        id: "q-a2-3-3",
        listenLineIdx: 4,
        questionAr: "ماذا طلب سالم من صديقه عندما يعود؟",
        optionsAr: ["أن يتصل به ليلاً", "أن يرسل له رسالة", "أن يزوره غداً"],
        correctIdx: 1,
      },
    ],
  },
  {
    id: "sp-a2-4",
    levelIdx: 1,
    levelCode: "A2",
    levelNameAr: "محادثة يومية",
    speedLabelAr: "متوازن · 0.85x",
    recommendedRate: 0.85,
    titleAr: "دفع الحساب في المطعم",
    subtitleAr: "مراجعة الطلب وطلب الفاتورة بلباقة",
    sceneTheme: "cafe",
    durationSec: 49,
    speedTipAr: "انتبه لكلمات الموافقة والاختيارات السريعة مثل «cash or card».",
    lines: [
      {
        id: "a2-4-1",
        speaker: "A",
        speakerNameAr: "النادل",
        text: "Did you enjoy your meal? Can I bring you any dessert?",
        pron: "دِد يو إنجوي يور ميل؟ كان آي برِنگ يو إني ديزيرت؟",
        ar: "هل استمتعت بوجبتك؟ هل أحضر لك أي حلوى؟",
      },
      {
        id: "a2-4-2",
        speaker: "B",
        speakerNameAr: "الضيف",
        text: "Everything was delicious, thank you. Just the check, please.",
        pron: "إيڤريثِنگ وَز دِلِشَس، ثانك يو. جَست ذَ تشِك، پليز.",
        ar: "كان كل شيء لذيذاً، شكراً لك. فقط الحساب من فضلك.",
      },
      {
        id: "a2-4-3",
        speaker: "A",
        speakerNameAr: "النادل",
        text: "Here it is. Would you like to pay by cash or card?",
        pron: "هير إت إز. وُد يو لايك تو پي باي كاش أور كارد؟",
        ar: "تفضل. هل تود الدفع نقداً أم بالبطاقة؟",
      },
      {
        id: "a2-4-4",
        speaker: "B",
        speakerNameAr: "الضيف",
        text: "By card, please. Could you split the bill in two?",
        pron: "باي كارد، پليز. كُد يو سپلِت ذَ بِل إن تو؟",
        ar: "بالبطاقة من فضلك. هل يمكنك تقسيم الفاتورة إلى نصفين؟",
      },
      {
        id: "a2-4-5",
        speaker: "A",
        speakerNameAr: "النادل",
        text: "No problem at all. Ready whenever you are.",
        pron: "نو پروبلِم أت أول. ريدي وِنإيڤَر يو آر.",
        ar: "لا مشكلة إطلاقاً. تفضل عندما تكون مستعداً.",
      },
    ],
    quiz: [
      {
        id: "q-a2-4-1",
        listenLineIdx: 1,
        questionAr: "هل طلب الضيف حلوى إضافية؟",
        optionsAr: ["نعم طلب كعكة", "لا بل طلب الحساب فقط", "طلب قهوة فقط"],
        correctIdx: 1,
      },
      {
        id: "q-a2-4-2",
        listenLineIdx: 3,
        questionAr: "كيف سيدفع الضيف الفاتورة؟",
        optionsAr: ["نقداً", "بالبطاقة مع تقسيمها لاثنين", "عبر تحويل لاحق"],
        correctIdx: 1,
      },
      {
        id: "q-a2-4-3",
        listenLineIdx: 0,
        questionAr: "عمّ سأل النادل في البداية؟",
        optionsAr: ["هل أعجبتك الوجبة؟", "هل تريد طاولة أخرى؟", "هل أنت مستعجل؟"],
        correctIdx: 0,
      },
    ],
  },

  // ======================== B1 ========================
  {
    id: "sp-b1-1",
    levelIdx: 2,
    levelCode: "B1",
    levelNameAr: "ربط الكلمات",
    speedLabelAr: "طبيعي · 1.0x",
    recommendedRate: 1.0,
    titleAr: "سرّ ربط الكلمات: Wanna و Gonna",
    subtitleAr: "أهم خطوة لفهم المتحدث الطبيعي بسرعة متوسطة",
    sceneTheme: "studio",
    durationSec: 56,
    speedTipAr: "في الكلام الطبيعي يختصر المتحدث «want to» إلى «wanna» و«going to» إلى «gonna». درّب أذنك عليها هنا!",
    lines: [
      {
        id: "b1-1-1",
        speaker: "A",
        speakerNameAr: "المدرب",
        text: "What are you going to do when you finish the project?",
        pron: "وَت آر يو غونا دو وِن يو فِنِش ذَ پرُجِكت؟",
        ar: "ماذا ستفعل عندما تنهي المشروع؟",
        fastNoteAr: "اسمع «What are you going to» ككتلة إيقاعية واحدة: whaddaya gonna.",
      },
      {
        id: "b1-1-2",
        speaker: "B",
        speakerNameAr: "رامي",
        text: "I kind of want to take a short break and grab lunch.",
        pron: "آي كايندا وانا تيك أ شورت بريك أند غراب لَنتش.",
        ar: "أود نوعاً ما أخذ استراحة قصيرة وتناول الغداء.",
        fastNoteAr: "«kind of» تصبح «kinda» و«want to» تصبح «wanna».",
      },
      {
        id: "b1-1-3",
        speaker: "A",
        speakerNameAr: "المدرب",
        text: "Do you have to send the final report before five?",
        pron: "دو يو هافتا سِند ذَ فاينَل رِپورت بيفور فايڤ؟",
        ar: "هل يتوجب عليك إرسال التقرير النهائي قبل الخامسة؟",
        fastNoteAr: "«have to» تُسمع متصلة وسريعة كأنها «hafta».",
      },
      {
        id: "b1-1-4",
        speaker: "B",
        speakerNameAr: "رامي",
        text: "Actually, I have got to double check the numbers first.",
        pron: "أكتشولي، آي غاتا دَبَل تشِك ذَ نَمبِرز فيرست.",
        ar: "في الحقيقة، يجب أن أراجع الأرقام مرتين أولاً.",
        fastNoteAr: "«got to» تندمج في السماع إلى «gotta».",
      },
      {
        id: "b1-1-5",
        speaker: "A",
        speakerNameAr: "المدرب",
        text: "Let me know if you need an extra pair of eyes on it.",
        pron: "لِمي نو إف يو نيد أن إكسترا پير أڤ آيز أون إت.",
        ar: "أخبرني إذا احتجت لمن يراجعه معك.",
        fastNoteAr: "«Let me» تتقلص غالباً عند السرعة إلى «Lemme».",
      },
    ],
    quiz: [
      {
        id: "q-b1-1-1",
        listenLineIdx: 1,
        questionAr: "ماذا يريد رامي أن يفعل بعد إنهاء المشروع؟",
        optionsAr: ["العودة للمنزل فوراً", "أخذ استراحة قصيرة والغداء", "السفر غداً"],
        correctIdx: 1,
      },
      {
        id: "q-b1-1-2",
        listenLineIdx: 3,
        questionAr: "ما الذي يجب على رامي مراجعته أولاً؟",
        optionsAr: ["الأرقام", "الإيميلات القديمة", "حجز الفندق"],
        correctIdx: 0,
      },
      {
        id: "q-b1-1-3",
        listenLineIdx: 4,
        questionAr: "ماذا عرض المدرب على رامي؟",
        optionsAr: ["إلغاء الاجتماع", "المساعدة في المراجعة", "كتابة عقد جديد"],
        correctIdx: 1,
      },
    ],
  },
  {
    id: "sp-b1-2",
    levelIdx: 2,
    levelCode: "B1",
    levelNameAr: "ربط الكلمات",
    speedLabelAr: "طبيعي · 1.0x",
    recommendedRate: 1.0,
    titleAr: "عند بوابة المطار وتغيير الرحلة",
    subtitleAr: "فهم الإعلانات والموظفين بدون ارتباك",
    sceneTheme: "travel",
    durationSec: 55,
    speedTipAr: "في المطار يتحدث الموظف بسرعة لأنه يكرر نفس التعليمات يومياً — ركز على البوابة والوقت.",
    lines: [
      {
        id: "b1-2-1",
        speaker: "A",
        speakerNameAr: "المسافر",
        text: "Excuse me, my flight looks delayed on the screen. Is there any update?",
        pron: "إكسكيوز مي، ماي فلايت لوكس دِليد أون ذَ سكرين. إز ذير إني أپديت؟",
        ar: "عذراً، تبدو رحلتي متأخرة على الشاشة. هل هناك أي تحديث؟",
      },
      {
        id: "b1-2-2",
        speaker: "B",
        speakerNameAr: "الموظفة",
        text: "Let me check your boarding pass. Yes, boarding starts in forty minutes.",
        pron: "لِت مي تشِك يور بوردِنگ پاس. يِس، بوردِنگ ستارتس إن فورتي مِنيتس.",
        ar: "دعني أتحقق من بطاقة الصعود. نعم، يبدأ الصعود خلال أربعين دقيقة.",
      },
      {
        id: "b1-2-3",
        speaker: "A",
        speakerNameAr: "المسافر",
        text: "Got it. Did the gate number stay the same or change?",
        pron: "غات إت. دِد ذَ غيت نَمبِر ستي ذَ سيم أور تشينج؟",
        ar: "فهمت. هل بقي رقم البوابة كما هو أم تغير؟",
      },
      {
        id: "b1-2-4",
        speaker: "B",
        speakerNameAr: "الموظفة",
        text: "Good thing you asked—it moved from gate twelve down to gate eighteen.",
        pron: "غود ثِنگ يو آست—إت موڤد فرَم غيت تويلڤ داون تو غيت إيتين.",
        ar: "جيد أنك سألت—لقد انتقلت من البوابة 12 إلى البوابة 18.",
        fastNoteAr: "تسمع «Good thing you asked» موصولة وسريعة جداً في الحديث العفوي.",
      },
      {
        id: "b1-2-5",
        speaker: "A",
        speakerNameAr: "المسافر",
        text: "Thank you so much for catching that! I will head over there right away.",
        pron: "ثانك يو سو مَتش فور كاتشِنگ ذات! آي وِل هيد أوڤَر ذير رايت أوي.",
        ar: "شكراً جزيلاً لتنبيهي على ذلك! سأتجه إلى هناك حالاً.",
      },
    ],
    quiz: [
      {
        id: "q-b1-2-1",
        listenLineIdx: 1,
        questionAr: "متى سيبدأ الصعود إلى الطائرة؟",
        optionsAr: ["بعد 15 دقيقة", "خلال 40 دقيقة", "بعد ساعتين"],
        correctIdx: 1,
      },
      {
        id: "q-b1-2-2",
        listenLineIdx: 3,
        questionAr: "إلى أي بوابة انتقلت الرحلة؟",
        optionsAr: ["البوابة 12", "البوابة 8", "البوابة 18"],
        correctIdx: 2,
      },
      {
        id: "q-b1-2-3",
        listenLineIdx: 4,
        questionAr: "ماذا سيفعل المسافر الآن؟",
        optionsAr: ["سيذهب فوراً للبوابة الجديدة", "سيؤجل السفر", "سيخرج من المطار"],
        correctIdx: 0,
      },
    ],
  },
  {
    id: "sp-b1-3",
    levelIdx: 2,
    levelCode: "B1",
    levelNameAr: "ربط الكلمات",
    speedLabelAr: "طبيعي · 1.0x",
    recommendedRate: 1.0,
    titleAr: "حل مشكلة طارئة في العمل",
    subtitleAr: "تنسيق سريع مع زميل لحل عطل قبل الموعد",
    sceneTheme: "office",
    durationSec: 55,
    speedTipAr: "لاحظ كيف يتبادل الموظفان الحلول بجمل عملية متصلة: «first... then...».",
    lines: [
      {
        id: "b1-3-1",
        speaker: "A",
        speakerNameAr: "مريم",
        text: "Sam, the client says they cannot open the file we sent this morning.",
        pron: "سام، ذَ كلاينت سِز ذي كانوت أوپِن ذَ فايل وي سِنت ذِس مورنِنگ.",
        ar: "سام، العميل يقول إنه لا يستطيع فتح الملف الذي أرسلناه صباحاً.",
      },
      {
        id: "b1-3-2",
        speaker: "B",
        speakerNameAr: "سام",
        text: "Wait, really? Did we export it as a PDF or keep it in the raw format?",
        pron: "ويت، ريلي؟ دِد وي إكسپورت إت أز أ پي دي إف؟",
        ar: "انتظر، حقاً؟ هل صدّرناه كملف PDF أم أبقيناه بالصيغة الأصلية؟",
      },
      {
        id: "b1-3-3",
        speaker: "A",
        speakerNameAr: "مريم",
        text: "Oh, that explains it! It is still the heavy design file.",
        pron: "أوه، ذات إكسپلينز إت! إت إز ستِل ذَ هيڤي ديزاين فايل.",
        ar: "آه، هذا يفسر الأمر! ما زال ملف التصميم الثقيل.",
      },
      {
        id: "b1-3-4",
        speaker: "B",
        speakerNameAr: "سام",
        text: "No worries. Give me two minutes and I will convert it and resend.",
        pron: "نو وَريز. غِڤ مي تو مِنيتس أند آيل كَنڤيرت إت أند ريسِند.",
        ar: "لا تقلقي. أعطني دقيقتين وسأحوله وأعيد إرساله.",
        fastNoteAr: "اختصار «I will» تصبح سريعة جداً: آيل (I'll).",
      },
      {
        id: "b1-3-5",
        speaker: "A",
        speakerNameAr: "مريم",
        text: "Perfect, I will let them know it is on the way.",
        pron: "بيرفِكت، آيل لِت ذيم نو إت إز أون ذَ وي.",
        ar: "ممتاز، سأخبرهم أنه في الطريق.",
      },
    ],
    quiz: [
      {
        id: "q-b1-3-1",
        listenLineIdx: 0,
        questionAr: "ما المشكلة التي واجهت العميل؟",
        optionsAr: ["لم يصله الإيميل", "لا يستطيع فتح الملف المرسل", "رفض السعر"],
        correctIdx: 1,
      },
      {
        id: "q-b1-3-2",
        listenLineIdx: 2,
        questionAr: "ما سبب المشكلة؟",
        optionsAr: ["انقطاع الإنترنت", "الملف لا يزال بصيغة التصميم الثقيلة", "كلمة السر خاطئة"],
        correctIdx: 1,
      },
      {
        id: "q-b1-3-3",
        listenLineIdx: 3,
        questionAr: "كم طلب سام من الوقت لإصلاح الأمر؟",
        optionsAr: ["دقيقتين", "نصف ساعة", "يوم كامل"],
        correctIdx: 0,
      },
    ],
  },
  {
    id: "sp-b1-4",
    levelIdx: 2,
    levelCode: "B1",
    levelNameAr: "ربط الكلمات",
    speedLabelAr: "طبيعي · 1.0x",
    recommendedRate: 1.0,
    titleAr: "إبداء الرأي والاتفاق بلطف",
    subtitleAr: "عبارات يومية لبناء نقاش سلس",
    sceneTheme: "cafe",
    durationSec: 52,
    speedTipAr: "انتبه لعبارات التحول مثل «That makes sense» و«On the other hand».",
    lines: [
      {
        id: "b1-4-1",
        speaker: "A",
        speakerNameAr: "ليلى",
        text: "Honestly, working from home saves a lot of time every day.",
        pron: "أونِستلي، وِركِنگ فرَم هوم سيڤز أ لوت أڤ تايم إيڤري دي.",
        ar: "بصراحة، العمل من المنزل يوفر الكثير من الوقت كل يوم.",
      },
      {
        id: "b1-4-2",
        speaker: "B",
        speakerNameAr: "كريم",
        text: "That makes sense, especially when traffic gets crazy.",
        pron: "ذات ميكس سِنس، إسپيشَلي وِن ترافِك غِتس كريزي.",
        ar: "هذا منطقي، خصوصاً عندما يصبح الزحام جنونياً.",
      },
      {
        id: "b1-4-3",
        speaker: "B",
        speakerNameAr: "كريم",
        text: "On the other hand, I miss having quick chats with the team.",
        pron: "أون ذي أذَر هاند، آي مِس هاڤِنگ كوِك تشاتس وِذ ذَ تيم.",
        ar: "من ناحية أخرى، أفتقد الأحاديث السريعة مع الفريق.",
      },
      {
        id: "b1-4-4",
        speaker: "A",
        speakerNameAr: "ليلى",
        text: "True. Maybe a mix of two office days and three at home is ideal.",
        pron: "ترو. ميبي أ مِكس أڤ تو أوفِس ديز أند ثري أت هوم إز آيديَل.",
        ar: "صحيح. ربما المزيج بين يومين في المكتب وثلاثة في المنزل هو المثالي.",
      },
    ],
    quiz: [
      {
        id: "q-b1-4-1",
        listenLineIdx: 0,
        questionAr: "ما ميزة العمل من المنزل حسب ليلى؟",
        optionsAr: ["الراتب أعلى", "يوفر الكثير من الوقت", "إجازات أطول"],
        correctIdx: 1,
      },
      {
        id: "q-b1-4-2",
        listenLineIdx: 2,
        questionAr: "ماذا يفتقد كريم؟",
        optionsAr: ["قهوة الشركة", "الحديث السريع مع الفريق", "الطريق الصباحي"],
        correctIdx: 1,
      },
      {
        id: "q-b1-4-3",
        listenLineIdx: 3,
        questionAr: "ما الحل الوسط الذي اقترحته ليلى؟",
        optionsAr: ["العمل من المنزل دائماً", "يومان بالمكتب وثلاثة بالمنزل", "ترك العمل"],
        correctIdx: 1,
      },
    ],
  },

  // ======================== B2 ========================
  {
    id: "sp-b2-1",
    levelIdx: 3,
    levelCode: "B2",
    levelNameAr: "السرعة الواقعية",
    speedLabelAr: "سريع · 1.15x",
    recommendedRate: 1.15,
    titleAr: "الدمج السريع: Didja و Whatcha",
    subtitleAr: "كيف تسمع الأسئلة السريعة في الشارع والأفلام",
    sceneTheme: "street",
    durationSec: 56,
    speedTipAr: "اسمع الدرس بـ 0.85x مرة واحدة لتلتقط الكلمات المخفية، ثم ارفعه إلى 1.15x و1.25x حتى تصبح طبيعية تماماً.",
    lines: [
      {
        id: "b2-1-1",
        speaker: "A",
        speakerNameAr: "عمر",
        text: "Hey! What are you up to right now? Did you eat yet?",
        pron: "هي! وَتشا أپ تو رايت ناو؟ دِجا إيت يِت؟",
        ar: "أهلاً! ماذا تفعل حالياً؟ هل أكلت بعد؟",
        fastNoteAr: "تندمج «Did you» فتصبح «دِجا / Didja»، و«What are you» تصبح «وتشا / Whatcha»!",
      },
      {
        id: "b2-1-2",
        speaker: "B",
        speakerNameAr: "زيد",
        text: "Not yet, I was just about to head down to the corner place.",
        pron: "نوت يِت، آي وَز جَست أباوت تو هيد داون تو ذَ كورنَر پليس.",
        ar: "ليس بعد، كنت على وشك النزول إلى المطعم الذي عند الزاوية.",
      },
      {
        id: "b2-1-3",
        speaker: "A",
        speakerNameAr: "عمر",
        text: "Would you mind grabbing an extra sandwich if you are heading there?",
        pron: "وُجا مايند غرابِنگ أن إكسترا ساندوِتش إف يو آر هيدِنگ ذير؟",
        ar: "هل تمانع في إحضار شطيرة إضافية إذا كنت متجهاً لهناك؟",
        fastNoteAr: "«Would you» تُلفظ سريعاً كأنها «وُجا / Wouldja».",
      },
      {
        id: "b2-1-4",
        speaker: "B",
        speakerNameAr: "زيد",
        text: "Not at all! Should I get you the spicy chicken or the grilled beef?",
        pron: "نوت أت أول! شُد آي غِت يو ذَ سپايسي تشِكِن أور ذَ غرِلد بيف؟",
        ar: "أبداً! هل أحضر لك الدجاج الحار أم اللحم المشوي؟",
      },
      {
        id: "b2-1-5",
        speaker: "A",
        speakerNameAr: "عمر",
        text: "The spicy chicken sounds awesome. Let me transfer the money now.",
        pron: "ذَ سپايسي تشِكِن ساوندز أوسَم. لِمي ترانسفير ذَ مَني ناو.",
        ar: "الدجاج الحار يبدو رائعاً. دعني أحوّل لك المال الآن.",
      },
    ],
    quiz: [
      {
        id: "q-b2-1-1",
        listenLineIdx: 0,
        questionAr: "عمَّ سأل عمر في الجملة الأولى؟",
        optionsAr: ["هل تناولت الطعام بعد؟", "هل وصلت للعمل؟", "متى ستنام؟"],
        correctIdx: 0,
      },
      {
        id: "q-b2-1-2",
        listenLineIdx: 2,
        questionAr: "ماذا طلب عمر من زيد؟",
        optionsAr: ["أن يحضر شطيرة إضافية", "أن يقرضه سيارته", "أن يتصل بالمطعم"],
        correctIdx: 0,
      },
      {
        id: "q-b2-1-3",
        listenLineIdx: 4,
        questionAr: "أي نوع اختار عمر؟",
        optionsAr: ["اللحم المشوي", "الدجاج الحار", "السلطة الخضراء"],
        correctIdx: 1,
      },
    ],
  },
  {
    id: "sp-b2-2",
    levelIdx: 3,
    levelCode: "B2",
    levelNameAr: "السرعة الواقعية",
    speedLabelAr: "سريع · 1.15x",
    recommendedRate: 1.15,
    titleAr: "اجتماع سريع واتخاذ قرار",
    subtitleAr: "التقاط الخلاصة من حوار عملي سريع الإيقاع",
    sceneTheme: "office",
    durationSec: 58,
    speedTipAr: "في الاجتماعات السريعة لا تهتم بالحشو، بل استخرج: ماذا تغير؟ ولماذا؟ وما الخطوة القادمة؟",
    lines: [
      {
        id: "b2-2-1",
        speaker: "A",
        speakerNameAr: "المديرة",
        text: "Alright team, we only have five minutes before the pitch starts.",
        pron: "أولرايت تيم، وي أونلي هاڤ فايڤ مِنيتس بيفور ذَ پِتش ستارتس.",
        ar: "حسناً يا فريق، لدينا خمس دقائق فقط قبل بدء العرض التقديمي.",
      },
      {
        id: "b2-2-2",
        speaker: "B",
        speakerNameAr: "طارق",
        text: "The slides are ready, though marketing asked us to trim the budget part.",
        pron: "ذَ سلايدز آر ريدي، ذو ماركِتِنگ آسكت أس تو ترِم ذَ بَدجِت پارت.",
        ar: "الشرائح جاهزة، رغم أن قسم التسويق طلب منا تقليص جزء الميزانية.",
      },
      {
        id: "b2-2-3",
        speaker: "A",
        speakerNameAr: "المديرة",
        text: "Good call. Keep the main chart and skip the minor details for Q and A.",
        pron: "غود كول. كيپ ذَ مين تشارت أند سكِپ ذَ ماينَر ديتيلز فور كيو أند إيه.",
        ar: "قرار سليم. أبقِ الرسم البياني الرئيسي واترك التفاصيل الصغيرة لوقت الأسئلة.",
      },
      {
        id: "b2-2-4",
        speaker: "B",
        speakerNameAr: "طارق",
        text: "Makes sense. I will run the demo right after your opening.",
        pron: "ميكس سِنس. آيل رَن ذَ ديمو رايت آفتِر يور أوپِنِنگ.",
        ar: "منطقي جداً. سأشغّل العرض التجريبي مباشرة بعد افتتاحيتك.",
      },
    ],
    quiz: [
      {
        id: "q-b2-2-1",
        listenLineIdx: 0,
        questionAr: "كم تبقى من الوقت قبل بدء العرض؟",
        optionsAr: ["خمس دقائق", "عشرون دقيقة", "ساعة"],
        correctIdx: 0,
      },
      {
        id: "q-b2-2-2",
        listenLineIdx: 1,
        questionAr: "أي جزء طُلب تقليصه في الشرائح؟",
        optionsAr: ["المقدمة", "جزء الميزانية", "فريق العمل"],
        correctIdx: 1,
      },
      {
        id: "q-b2-2-3",
        listenLineIdx: 2,
        questionAr: "متى سيعرضون التفاصيل الصغيرة؟",
        optionsAr: ["في وقت الأسئلة والأجوبة", "في بداية العرض", "سيلغونها تماماً"],
        correctIdx: 0,
      },
    ],
  },
  {
    id: "sp-b2-3",
    levelIdx: 3,
    levelCode: "B2",
    levelNameAr: "السرعة الواقعية",
    speedLabelAr: "سريع · 1.15x",
    recommendedRate: 1.15,
    titleAr: "سرد موقف طريف وقع بسرعة",
    subtitleAr: "فهم السرد القصصي السريع والربط الزمني",
    sceneTheme: "greeting",
    durationSec: 56,
    speedTipAr: "كلمات مثل «all of a sudden» و«turns out» تعني تحولاً مفاجئاً في القصة — انتبه لما بعدها!",
    lines: [
      {
        id: "b2-3-1",
        speaker: "A",
        speakerNameAr: "هدى",
        text: "You will not believe what happened to me on the subway today!",
        pron: "يول نوت بِليڤ وَت هاپِند تو مي أون ذَ سَبوي تودي!",
        ar: "لن تصدقي ما حدث لي في المترو اليوم!",
      },
      {
        id: "b2-3-2",
        speaker: "B",
        speakerNameAr: "نور",
        text: "Wait, tell me! Why are you laughing?",
        pron: "ويت، تِل مي! واي آر يو لافِنگ؟",
        ar: "انتظري، أخبريني! لماذا تضحكين؟",
      },
      {
        id: "b2-3-3",
        speaker: "A",
        speakerNameAr: "هدى",
        text: "I thought I dropped my keys, so I panicked and searched my whole bag.",
        pron: "آي ثوت آي دروپت ماي كيز، سو آي پانِكت أند سيرتشت ماي هول بايغ.",
        ar: "ظننت أنني أسقطت مفاتيحي، فارتبكت وبحثت في حقيبتي كلها.",
      },
      {
        id: "b2-3-4",
        speaker: "A",
        speakerNameAr: "هدى",
        text: "Turns out, I had been holding them in my left hand the entire time!",
        pron: "تيرنز أوت، آي هاد بِن هولدِنگ ذِم إن ماي لِفت هاند ذي إنتايَر تايم!",
        ar: "واتضح في النهاية أنني كنت أمسكها بيدي اليسرى طوال الوقت!",
        fastNoteAr: "عبارة «Turns out» شائعة جداً في السرد السريع بمعنى «اتضح أن».",
      },
    ],
    quiz: [
      {
        id: "q-b2-3-1",
        listenLineIdx: 0,
        questionAr: "أين وقع هذا الموقف لهدى؟",
        optionsAr: ["في المكتب", "في قطار الأنفاق (المترو)", "في السوق"],
        correctIdx: 1,
      },
      {
        id: "q-b2-3-2",
        listenLineIdx: 2,
        questionAr: "لماذا ارتبكت هدى؟",
        optionsAr: ["ظنت أنها أضاعت مفاتيحها", "فاتها القطار", "نسيت هاتفها"],
        correctIdx: 0,
      },
      {
        id: "q-b2-3-3",
        listenLineIdx: 3,
        questionAr: "أين وجدت المفاتيح في النهاية؟",
        optionsAr: ["في البيت", "في يدها اليسرى طوال الوقت", "تحت المقعد"],
        correctIdx: 1,
      },
    ],
  },
  {
    id: "sp-b2-4",
    levelIdx: 3,
    levelCode: "B2",
    levelNameAr: "السرعة الواقعية",
    speedLabelAr: "سريع · 1.15x",
    recommendedRate: 1.15,
    titleAr: "التفاوض وشرح الشروط بسرعة",
    subtitleAr: "التعامل مع خدمة العملاء أو البائع باحتراف",
    sceneTheme: "street",
    durationSec: 54,
    speedTipAr: "ركز على شروط الاستثناء مثل «as long as» و«unless» لأنها تحدد معنى الجملة بالكامل.",
    lines: [
      {
        id: "b2-4-1",
        speaker: "A",
        speakerNameAr: "المشتري",
        text: "If I upgrade to the annual plan now, can I switch back later if needed?",
        pron: "إف آي أپغريد تو ذي أنيوَل پلان ناو، كان آي سوِتش باك ليتر؟",
        ar: "إذا قمت بالترقية للخطة السنوية الآن، هل يمكنني الرجوع لاحقاً عند الحاجة؟",
      },
      {
        id: "b2-4-2",
        speaker: "B",
        speakerNameAr: "خدمة العملاء",
        text: "Absolutely, as long as you request the change within thirty days.",
        pron: "أبسَلوتلي، أز لونغ أز يو ريكوِست ذَ تشينج وِذِن ثيرتي ديز.",
        ar: "بالتأكيد، طالما أنك تطلب التغيير خلال ثلاثين يوماً.",
      },
      {
        id: "b2-4-3",
        speaker: "A",
        speakerNameAr: "المشتري",
        text: "And does it include priority support without any hidden fees?",
        pron: "أند دَز إت إنكلود پرايورِتي سَپورت وِذاوت إني هِدِن فيز؟",
        ar: "وهل يشمل ذلك الدعم السريع بدون أي رسوم خفية؟",
      },
      {
        id: "b2-4-4",
        speaker: "B",
        speakerNameAr: "خدمة العملاء",
        text: "Yes, everything is covered upfront in the total price you see on screen.",
        pron: "يِس، إيڤريثِنگ إز كَڤَرد أپفرَنت إن ذَ توتَل پرايس.",
        ar: "نعم، كل شيء مشمول مسبقاً في السعر الإجمالي الذي تراه على الشاشة.",
      },
    ],
    quiz: [
      {
        id: "q-b2-4-1",
        listenLineIdx: 1,
        questionAr: "ما المهلة المتاحة لتغيير الخطة؟",
        optionsAr: ["7 أيام", "30 يوماً", "سنة كاملة"],
        correctIdx: 1,
      },
      {
        id: "q-b2-4-2",
        listenLineIdx: 2,
        questionAr: "عمَّ سأل المشتري في الجملة الثالثة؟",
        optionsAr: ["هل يشمل الدعم بدون رسوم خفية؟", "هل يوجد خصم للطلاب؟", "هل يعمل التطبيق بدون إنترنت؟"],
        correctIdx: 0,
      },
      {
        id: "q-b2-4-3",
        listenLineIdx: 3,
        questionAr: "هل توجد تكاليف مخفية فوق السعر الظاهر؟",
        optionsAr: ["نعم رسوم إضافية 20%", "لا، كل شيء مشمول بالسعر الظاهر", "تُحدد لاحقاً"],
        correctIdx: 1,
      },
    ],
  },

  // ======================== C1 ========================
  {
    id: "sp-c1-1",
    levelIdx: 4,
    levelCode: "C1",
    levelNameAr: "تدفق عالٍ",
    speedLabelAr: "سريع جداً · 1.28x",
    recommendedRate: 1.28,
    titleAr: "مقابلة عمل احترافية بسرعة طبيعية",
    subtitleAr: "إجابات واثقة ومترابطة دون توقف",
    sceneTheme: "office",
    durationSec: 60,
    speedTipAr: "في المستوى C1 اسمع الفكرة العامة أولاً دون التوقف عند المفردات الصعبة، ثم كرر الجملة بنفس سرعة المتحدث.",
    lines: [
      {
        id: "c1-1-1",
        speaker: "A",
        speakerNameAr: "المُحاور",
        text: "Walk me through a time when a deadline shifted and you had to adapt quickly.",
        pron: "ووك مي ثرو أ تايم وِن أ دِدلاين شِفتِد أند يو هاد تو أدابت كوِكلي.",
        ar: "اشرح لي موقفاً تغير فيه الموعد النهائي واضطررت للتكيف بسرعة.",
        fastNoteAr: "اختفاء حرف d في «had to» -> تُنطق متصلة بسرعة «hatta».",
      },
      {
        id: "c1-1-2",
        speaker: "B",
        speakerNameAr: "المرشح",
        text: "Last quarter, a key partner moved the launch forward by ten days.",
        pron: "لاست كوورتَر، أ كي پارتنَر موڤد ذَ لانتش فوروارد باي تِن ديز.",
        ar: "في الربع الماضي، قدّم شريك رئيسي موعد الإطلاق بعشرة أيام.",
      },
      {
        id: "c1-1-3",
        speaker: "B",
        speakerNameAr: "المرشح",
        text: "Instead of cutting corners, I broke the backlog down and automated daily checks.",
        pron: "إنستِد أڤ كَتِنگ كورنرز، آي بروك ذَ باكلوغ داون أند أوتوميتِد ديلي تشِكس.",
        ar: "بدلاً من التنازل عن الجودة، قسّمت المهام المتراكمة وأتمتُ الفحص اليومي.",
        fastNoteAr: "تعبير «cutting corners» يعني اختصار الطريق على حساب الجودة.",
      },
      {
        id: "c1-1-4",
        speaker: "A",
        speakerNameAr: "المُحاور",
        text: "Impressive. And how did the rest of the team respond to that pace?",
        pron: "إمپريسِڤ. أند هاو دِد ذَ رِست أڤ ذَ تيم رِسپوند تو ذات پيس؟",
        ar: "مبهر. وكيف استجاب بقية الفريق لهذا الإيقاع السريع؟",
      },
      {
        id: "c1-1-5",
        speaker: "B",
        speakerNameAr: "المرشح",
        text: "Once priorities were crystal clear, everyone stepped up and we delivered ahead of schedule.",
        pron: "وَنز پرايورِتيز وير كرِستَل كلير، إيڤريوَن ستيپت أپ أند وي دِلِڤَرد.",
        ar: "بمجرد أن أصبحت الأولويات واضحة تماماً، بادر الجميع وسلمنا قبل الموعد.",
      },
    ],
    quiz: [
      {
        id: "q-c1-1-1",
        listenLineIdx: 1,
        questionAr: "كم يوماً تم تقديم موعد الإطلاق؟",
        optionsAr: ["يومان", "عشرة أيام", "ثلاثون يوماً"],
        correctIdx: 1,
      },
      {
        id: "q-c1-1-2",
        listenLineIdx: 2,
        questionAr: "ماذا فعل المرشح للتعامل مع ضغط الوقت؟",
        optionsAr: ["تنازل عن الجودة", "قسّم المهام وأتمتَ الفحص اليومي", "أجّل المشروع"],
        correctIdx: 1,
      },
      {
        id: "q-c1-1-3",
        listenLineIdx: 4,
        questionAr: "متى تم تسليم العمل في النهاية؟",
        optionsAr: ["قبل الموعد المحدد", "بعد الموعد بأسبوع", "أُلغي المشروع"],
        correctIdx: 0,
      },
    ],
  },
  {
    id: "sp-c1-2",
    levelIdx: 4,
    levelCode: "C1",
    levelNameAr: "تدفق عالٍ",
    speedLabelAr: "سريع جداً · 1.28x",
    recommendedRate: 1.28,
    titleAr: "نقاش حار حول الذكاء الاصطناعي",
    subtitleAr: "مقارنة وجهات نظر سريعة بتراكيب متقدمة",
    sceneTheme: "studio",
    durationSec: 59,
    speedTipAr: "الكلام السريع في البودكاست والنقاشات يعتمد على كلمات الربط (however، whereas، at the end of the day).",
    lines: [
      {
        id: "c1-2-1",
        speaker: "A",
        speakerNameAr: "المذيعة",
        text: "People keep arguing about whether automation replaces jobs or mainly reshapes them.",
        pron: "پيپَل كيپ آرغيوئِنگ أباوت وِذَر أوتوميشِن رِپليسِز جوبز أور ريشيپس ذِم.",
        ar: "يتجادل الناس باستمرار حول ما إذا كانت الأتمتة تلغي الوظائف أم تعيد تشكيلها فقط.",
      },
      {
        id: "c1-2-2",
        speaker: "B",
        speakerNameAr: "الضيف",
        text: "Honestly, it is rarely black and white. Routine tasks vanish, whereas judgment gains value.",
        pron: "أونِستلي، إت إز ريرلي بلاك أند وايت. روتين تاسكس ڤانِش، ويرأز جَجمِنت غينز ڤاليو.",
        ar: "بصراحة، الأمر نادراً ما يكون أبيض أو أسود؛ المهام الروتينية تتلاشى بينما تزداد قيمة التقدير البشري.",
      },
      {
        id: "c1-2-3",
        speaker: "A",
        speakerNameAr: "المذيعة",
        text: "So the bottleneck is not the software itself, it is how fast schools and teams adapt.",
        pron: "سو ذَ بوتِلنِك إز نوت ذَ سوفتوير إتسِلف، إت إز هاو فاست تيمز أدابت.",
        ar: "إذن عنق الزجاجة ليس البرمجيات نفسها، بل سرعة تكيف المدارس والفرق.",
      },
      {
        id: "c1-2-4",
        speaker: "B",
        speakerNameAr: "الضيف",
        text: "Exactly. Those who pair domain expertise with new tools stay miles ahead.",
        pron: "إغزاكتلي. ذوز هو پير دومين إكسپيرتيز وِذ نيو تولز ستي مايلز أهيد.",
        ar: "بالضبط. من يجمع خبرة التخصص مع الأدوات الحديثة يبقى متقدماً بأميال.",
      },
    ],
    quiz: [
      {
        id: "q-c1-2-1",
        listenLineIdx: 1,
        questionAr: "ما الذي يزداد قيمته حسب الضيف؟",
        optionsAr: ["المهام الروتينية", "الحكم والتقدير البشري", "الأعمال الورقية"],
        correctIdx: 1,
      },
      {
        id: "q-c1-2-2",
        listenLineIdx: 2,
        questionAr: "أين يكمن العائق الحقيقي حسب المذيعة؟",
        optionsAr: ["في سرعة تكيف التعليم والفرق", "في سرعة الإنترنت", "في تكلفة الأجهزة"],
        correctIdx: 0,
      },
      {
        id: "q-c1-2-3",
        listenLineIdx: 3,
        questionAr: "من الذي يتقدم على غيره؟",
        optionsAr: ["من يتجنب التغيير", "من يدمج الخبرة التخصصية بالأدوات الجديدة", "من يعمل منفرداً فقط"],
        correctIdx: 1,
      },
    ],
  },
  {
    id: "sp-c1-3",
    levelIdx: 4,
    levelCode: "C1",
    levelNameAr: "تدفق عالٍ",
    speedLabelAr: "سريع جداً · 1.28x",
    recommendedRate: 1.28,
    titleAr: "متابعة نشرة أخبار سريعة",
    subtitleAr: "فهم التقارير الصحفية والبيانات الاقتصادية",
    sceneTheme: "studio",
    durationSec: 55,
    speedTipAr: "في الأخبار تأتي خلاصة الخبر في أول 5 كلمات من الجملة — التقط الفاعل والنتيجة أولاً!",
    lines: [
      {
        id: "c1-3-1",
        speaker: "A",
        speakerNameAr: "المذيع",
        text: "Energy costs edged lower this quarter as solar capacity hit a fresh record.",
        pron: "إنيرجي كوستس إدجد لووَر ذِس كوورتَر أز سولَر كَپاسِتي هِت أ فرِش ريكورد.",
        ar: "تراجعت تكاليف الطاقة هذا الربع مع تسجيل الطاقة الشمسية رقماً قياسياً جديداً.",
      },
      {
        id: "c1-3-2",
        speaker: "B",
        speakerNameAr: "المحللة",
        text: "What stands out is how sharply battery storage prices dropped compared to two years ago.",
        pron: "وَت ستاندز أوت إز هاو شارپلي باتَري ستورِج پرايسِز دروپت.",
        ar: "اللافت هو مدى الانخفاض الحاد في أسعار بطاريات التخزين مقارنة بعامين مضيا.",
      },
      {
        id: "c1-3-3",
        speaker: "A",
        speakerNameAr: "المذيع",
        text: "Does that mean smaller grids can now handle peak evening demand?",
        pron: "دَز ذات مين سمولَر غرِدز كان ناو هاندِل پيك إيڤنِنگ دِماند؟",
        ar: "هل يعني ذلك أن الشبكات الأصغر قادرة الآن على تحمل ذروة الطلب المسائي؟",
      },
      {
        id: "c1-3-4",
        speaker: "B",
        speakerNameAr: "المحللة",
        text: "Largely yes, provided grid upgrades stay on pace with new installations.",
        pron: "لارجلي يِس، پروڤايدِد غرِد أپغريدز ستي أون پيس وِذ نيو إنستوليشِنز.",
        ar: "إلى حد كبير نعم، شريطة أن تواكب تحديثات الشبكة وتيرة المنشآت الجديدة.",
      },
    ],
    quiz: [
      {
        id: "q-c1-3-1",
        listenLineIdx: 0,
        questionAr: "ماذا حدث لتكاليف الطاقة هذا الربع؟",
        optionsAr: ["ارتفعت بشدة", "انخفضت قليلاً", "بقيت ثابتة"],
        correctIdx: 1,
      },
      {
        id: "q-c1-3-2",
        listenLineIdx: 1,
        questionAr: "ما الشيء الذي انخفض سعره بشكل حاد؟",
        optionsAr: ["أسعار الشحن البحري", "بطاريات تخزين الطاقة", "السيارات التقليدية"],
        correctIdx: 1,
      },
      {
        id: "q-c1-3-3",
        listenLineIdx: 3,
        questionAr: "ما الشرط الذي ذكرته المحللة؟",
        optionsAr: ["أن تواكب تحديثات الشبكة المنشآت الجديدة", "خفض الرواتب", "زيادة الضرائب"],
        correctIdx: 0,
      },
    ],
  },
  {
    id: "sp-c1-4",
    levelIdx: 4,
    levelCode: "C1",
    levelNameAr: "تدفق عالٍ",
    speedLabelAr: "سريع جداً · 1.28x",
    recommendedRate: 1.28,
    titleAr: "ردود سريعة ومقنعة تحت الضغط",
    subtitleAr: "التعبير بدبلوماسية وسرعة بديهة",
    sceneTheme: "cafe",
    durationSec: 54,
    speedTipAr: "استعمل عبارات كسب الوقت الاحترافية مثل «Let me put it this way» لتبدو طلق اللسان.",
    lines: [
      {
        id: "c1-4-1",
        speaker: "A",
        speakerNameAr: "الزميل",
        text: "Some stakeholders think this rollout timeline is way too aggressive.",
        pron: "سَم ستيكهولدِرز ثِنك ذِس رولاوت تايملاين إز وي تو أغريسِڤ.",
        ar: "يرى بعض أصحاب المصلحة أن الجدول الزمني للإطلاق متسارع أكثر من اللازم.",
      },
      {
        id: "c1-4-2",
        speaker: "B",
        speakerNameAr: "القائد",
        text: "Fair concern. Let me put it this way: we launch core features first, then iterate weekly.",
        pron: "فير كَنسيرن. لِت مي پوت إت ذِس وي: وي لانتش كور فيتشِرز فيرست.",
        ar: "مخاوف مبررة. دعني أصغها هكذا: نطلق المزايا الأساسية أولاً ثم نطور أسبوعياً.",
      },
      {
        id: "c1-4-3",
        speaker: "A",
        speakerNameAr: "الزميل",
        text: "Wait, so phase one will not risk breaking existing workflows?",
        pron: "ويت، سو فيز وَن وِل نوت رِسك بريكِنگ إغزِستِنگ وِركفلوز؟",
        ar: "لحظة، إذن المرحلة الأولى لن تخاطر بتعطيل سير العمل الحالي؟",
      },
      {
        id: "c1-4-4",
        speaker: "B",
        speakerNameAr: "القائد",
        text: "Not at all. In fact, every current team keeps a fallback toggle throughout the transition.",
        pron: "نوت أت أول. إن فاكت، إيڤري كَرنَت تيم كيپس أ فولباك توغِل.",
        ar: "إطلاقاً. في الواقع، يحتفظ كل فريق حالياً بزر رجوع طوال فترة الانتقال.",
      },
    ],
    quiz: [
      {
        id: "q-c1-4-1",
        listenLineIdx: 0,
        questionAr: "ما الاعتراض الذي أبداه أصحاب المصلحة؟",
        optionsAr: ["الميزانية منخفضة", "الجدول الزمني متسارع جداً", "الفريق صغير"],
        correctIdx: 1,
      },
      {
        id: "q-c1-4-2",
        listenLineIdx: 1,
        questionAr: "كيف رد القائد؟",
        optionsAr: ["نطلق الأساسيات أولاً ونطور أسبوعياً", "نلغي الإطلاق", "نؤجل لسنة قادمة"],
        correctIdx: 0,
      },
      {
        id: "q-c1-4-3",
        listenLineIdx: 3,
        questionAr: "كيف ضمنوا أمان الفرق الحالية؟",
        optionsAr: ["أوقفوا العمل يومين", "أبقوا خيار رجوع احتياطي", "غيروا الموظفين"],
        correctIdx: 1,
      },
    ],
  },

  // ======================== C2 PRO FAST ========================
  {
    id: "sp-c2-1",
    levelIdx: 5,
    levelCode: "C2",
    levelNameAr: "احتراف المتحدث السريع",
    speedLabelAr: "سرعة فائقة · 1.42x",
    recommendedRate: 1.42,
    titleAr: "تحدي السرعة القصوى: فهم المتحدث الخاطف",
    subtitleAr: "حوار متدفق كأنك تعيش وسط متحدثين أصليين",
    sceneTheme: "street",
    durationSec: 58,
    speedTipAr: "جرب أولاً بدون إظهار النص عند سرعة 1.4x! إذا فاتك جزء، أعده بـ 1.0x ثم ارجع لـ 1.4x حتى تنفتح أذنك تماماً.",
    lines: [
      {
        id: "c2-1-1",
        speaker: "A",
        speakerNameAr: "متحدث سريع 1",
        text: "Wait a second, did you seriously end up catching that last express train out of downtown?",
        pron: "ويت أ سِكِند، دِجا سيريَسلي إند أپ كاتشِنگ ذات لاست إكسپريس ترين؟",
        ar: "انتظر ثانية، هل لحقت فعلاً بذلك القطار السريع الأخير الخارج من وسط المدينة؟",
        fastNoteAr: "عند سرعة 1.4x تتداخل «wait a second» و«did you seriously» في إيقاع خاطف.",
      },
      {
        id: "c2-1-2",
        speaker: "B",
        speakerNameAr: "متحدث سريع 2",
        text: "Barely! I sprinted down two flights of stairs just as the doors were starting to slide shut.",
        pron: "بيرلي! آي سپرِنتِد داون تو فلايتس أڤ ستيرز جَست أز ذَ دورز وير سلايدِنگ شَت.",
        ar: "بالكاد! ركضت نازلاً طابقين من الدرج تماماً بينما كانت الأبواب تبدأ بالانغلاق.",
      },
      {
        id: "c2-1-3",
        speaker: "A",
        speakerNameAr: "متحدث سريع 1",
        text: "No wonder you were out of breath when you called—I could barely make out half of what you said.",
        pron: "نو وَندَر يو وير أوت أڤ بريث وِن يو كولد—آي كود بيرلي ميك أوت هاف.",
        ar: "لا عجب أنك كنت تلهث حين اتصلت—بالكاد فهمت نصف ما قلته.",
        fastNoteAr: "«make out» هنا تعني يفهم أو يميّز الصوت وسط الضوضاء.",
      },
      {
        id: "c2-1-4",
        speaker: "B",
        speakerNameAr: "متحدث سريع 2",
        text: "Long story short, I made the keynote with three minutes to spare, though my coffee did not survive.",
        pron: "لونغ ستوري شورت، آي ميد ذَ كينوت وِذ ثري مِنيتس تو سپير.",
        ar: "باختصار شديد، لحقت بالمحاضرة الرئيسية قبلها بثلاث دقائق، لكن قهوتي لم تنجُ!",
      },
    ],
    quiz: [
      {
        id: "q-c2-1-1",
        listenLineIdx: 0,
        questionAr: "كيف سأل المتحدث الأول بلهجة متعجبة؟",
        optionsAr: ["هل فاتك القطار؟", "هل لحقت فعلاً بالقطار السريع الأخير؟", "هل نسيت تذكرتك؟"],
        correctIdx: 1,
      },
      {
        id: "q-c2-1-2",
        listenLineIdx: 1,
        questionAr: "كيف تمكن من اللحاق بالقطار؟",
        optionsAr: ["أوقفه الحارس", "ركض نازلاً طابقين قبل انغلاق الأبواب", "انتظر القطار التالي"],
        correctIdx: 1,
      },
      {
        id: "q-c2-1-3",
        listenLineIdx: 3,
        questionAr: "ما النتيجة النهائية التي وصل بها للمحاضرة؟",
        optionsAr: ["تأخر نصف ساعة", "وصل قبل البداية بـ 3 دقائق لكنه خسر قهوته", "ألغيت المحاضرة"],
        correctIdx: 1,
      },
    ],
  },
  {
    id: "sp-c2-2",
    levelIdx: 5,
    levelCode: "C2",
    levelNameAr: "احتراف المتحدث السريع",
    speedLabelAr: "سرعة فائقة · 1.42x",
    recommendedRate: 1.42,
    titleAr: "الاستماع المتواصل: خلاصة كتاب أو فكرة في 30 ثانية",
    subtitleAr: "تدريب الأذن على استيعاب جمل طويلة متواصلة دون توقف",
    sceneTheme: "studio",
    durationSec: 60,
    speedTipAr: "عندما يتحدث شخص بسرعة ولا يتوقف، قسّم الجملة في ذهنك عند علامات المعنى (though، which، so that).",
    lines: [
      {
        id: "c2-2-1",
        speaker: "A",
        speakerNameAr: "المحاضر",
        text: "Notice how fluency rarely comes from knowing obscure vocabulary; it hinges on retrieving everyday patterns automatically.",
        pron: "نوتِس هاو فلوئِنسي ريرلي كَمز فرَم نوئِنگ أوبسكيور ڤوكابيولَري.",
        ar: "لاحظ أن الطلاقة نادراً ما تأتي من حفظ مفردات نادرة، بل تعتمد على استرجاع الأنماط اليومية تلقائياً.",
      },
      {
        id: "c2-2-2",
        speaker: "B",
        speakerNameAr: "المحاورة",
        text: "Which explains why learners who shadow short natural clips outperform folks who only memorize isolated flashcards.",
        pron: "وِتش إكسپلينز واي ليرنرز هو شادو شورت كليپس أوتپيرفورم.",
        ar: "وهذا يفسر لماذا يتفوق من يرددون مقاطع طبيعية قصيرة على من يحفظون بطاقات معزولة فقط.",
      },
      {
        id: "c2-2-3",
        speaker: "A",
        speakerNameAr: "المحاضر",
        text: "Spot on. Once your ear stops panicking at native cadence, fast speech feels surprisingly unhurried.",
        pron: "سپوت أون. وَنز يور إير ستوپس پانِكِنگ أت نيتِڤ كيدِنس، فاست سپيتش فيلز أنهَرِيد.",
        ar: "بالضبط! بمجرد أن تتوقف أذنك عن الارتباك أمام الإيقاع الأصلي، يبدو الكلام السريع هادئاً بشكل مدهش.",
      },
    ],
    quiz: [
      {
        id: "q-c2-2-1",
        listenLineIdx: 0,
        questionAr: "علامَ تعتمد الطلاقة الحقيقية حسب المحاضر؟",
        optionsAr: ["حفظ كلمات نادرة جداً", "استرجاع الأنماط اليومية تلقائياً", "قراءة القواميس فقط"],
        correctIdx: 1,
      },
      {
        id: "q-c2-2-2",
        listenLineIdx: 1,
        questionAr: "أي أسلوب تعلم يتفوق في النتيجة؟",
        optionsAr: ["حفظ بطاقات معزولة", "ترديد وملاحقة المقاطع الصوتية الطبيعية", "ترجمة القواعد فقط"],
        correctIdx: 1,
      },
      {
        id: "q-c2-2-3",
        listenLineIdx: 2,
        questionAr: "ماذا يحدث عندما تتعود الأذن على الإيقاع الأصلي؟",
        optionsAr: ["يبدو الكلام السريع واضحاً وغير مستعجل", "تزداد صعوبة الفهم", "تحتاج سرعة أبطأ دائماً"],
        correctIdx: 0,
      },
    ],
  },
  {
    id: "sp-c2-3",
    levelIdx: 5,
    levelCode: "C2",
    levelNameAr: "احتراف المتحدث السريع",
    speedLabelAr: "سرعة فائقة · 1.42x",
    recommendedRate: 1.42,
    titleAr: "أزمة مباشرة وحوار متسارع في الشركة",
    subtitleAr: "التفريق بين الاحتمالات السريعة واتخاذ القرار الفوري",
    sceneTheme: "office",
    durationSec: 58,
    speedTipAr: "ركز على الأفعال الحاسمة وسط السرعة: rolled back، isolated، back online.",
    lines: [
      {
        id: "c2-3-1",
        speaker: "A",
        speakerNameAr: "المهندس",
        text: "Latency just spiked on the European cluster right after the noon deployment went live.",
        pron: "ليتِنسي جَست سپايكت أون ذَ يوروپيَن كلاستَر رايت آفتِر ذَ نون دِپلويمِنت.",
        ar: "ارتفع زمن الاستجابة فجأة في السيرفر الأوروبي مباشرة بعد تحديث الظهر.",
      },
      {
        id: "c2-3-2",
        speaker: "B",
        speakerNameAr: "المديرة",
        text: "Did the automated canary catch it or should we roll back the whole build immediately?",
        pron: "دِد ذي أوتوميتِد كَنيري كاتش إت أور شُد وي رول باك ذَ هول بيلد؟",
        ar: "هل اكتشفه الاختبار التلقائي أم يجب أن نتراجع عن التحديث بأكمله فوراً؟",
      },
      {
        id: "c2-3-3",
        speaker: "A",
        speakerNameAr: "المهندس",
        text: "Already rolled back. Traffic stabilized within ninety seconds and no orders dropped.",
        pron: "أولريدي رولد باك. ترافِك ستيبَلايزد وِذِن ناينتي سِكِندز أند نو أوردِرز دروپت.",
        ar: "تراجعنا بالفعل. استقرت الحركة خلال تسعين ثانية ولم يضع أي طلب.",
      },
      {
        id: "c2-3-4",
        speaker: "B",
        speakerNameAr: "المديرة",
        text: "Clean save. Tag the root cause before standup so everyone stays aligned.",
        pron: "كلين سيڤ. تاغ ذَ روت كوز بيفور ستاندأپ.",
        ar: "إنقاذ نظيف! وثّق السبب الجذري قبل الاجتماع الصباحي ليبقى الجميع على اطلاع.",
      },
    ],
    quiz: [
      {
        id: "q-c2-3-1",
        listenLineIdx: 0,
        questionAr: "متى ظهر العطل؟",
        optionsAr: ["قبل الإطلاق", "مباشرة بعد تحديث الظهر", "في منتصف الليل"],
        correctIdx: 1,
      },
      {
        id: "q-c2-3-2",
        listenLineIdx: 2,
        questionAr: "كم استغرقت الحركة لتستقر بعد التراجع؟",
        optionsAr: ["ساعتين", "90 ثانية", "خمس عشرة دقيقة"],
        correctIdx: 1,
      },
      {
        id: "q-c2-3-3",
        listenLineIdx: 3,
        questionAr: "ما المطلوب قبل الاجتماع الصباحي؟",
        optionsAr: ["إعادة التشغيل", "توثيق السبب الجذري", "الاتصال بالعملاء"],
        correctIdx: 1,
      },
    ],
  },
  {
    id: "sp-c2-4",
    levelIdx: 5,
    levelCode: "C2",
    levelNameAr: "احتراف المتحدث السريع",
    speedLabelAr: "سرعة فائقة · 1.42x",
    recommendedRate: 1.42,
    titleAr: "الاختبار النهائي: فهم حديث عفوي كامل بدون ترجمة",
    subtitleAr: "اختر سرعة 1.4x وأغلق الترجمة لتختبر احترافك الكامل",
    sceneTheme: "cafe",
    durationSec: 60,
    speedTipAr: "هذا هو التتويج: فعّل وضع «بدون نص» واضبط السرعة على 1.4x — ستفاجأ أنك تفهم المتحدث السريع بسلاسة!",
    lines: [
      {
        id: "c2-4-1",
        speaker: "A",
        speakerNameAr: "مازن",
        text: "You remember how nervous I felt the very first time I tried keeping up with native podcasts?",
        pron: "يو ريمِمبَر هاو نيرڤَس آي فِلت ذَ فيرست تايم آي ترايد كيبِنگ أپ؟",
        ar: "هل تتذكر كم كنت متوتراً أول مرة حاولت فيها مجاراة البودكاست الأصلي؟",
      },
      {
        id: "c2-4-2",
        speaker: "B",
        speakerNameAr: "سارة",
        text: "Of course! You kept pausing every four seconds thinking everyone spoke a mile a minute.",
        pron: "أڤ كورس! يو كِپت پوزِنگ إيڤري فور سِكِندز ثِنكِنگ إيڤريوَن سپوك أ مايل أ مِنيت.",
        ar: "بالتأكيد! كنت توقف المقطع كل أربع ثوانٍ وتظن أن الجميع يتكلم بسرعة صاروخية.",
        fastNoteAr: "«spoke a mile a minute» مثل رائع يعني «يتكلم بسرعة البرق».",
      },
      {
        id: "c2-4-3",
        speaker: "A",
        speakerNameAr: "مازن",
        text: "And now look—we just watched an entire rapid-fire interview without checking subtitles once.",
        pron: "أند ناو لوك—وي جَست وَتشت أن إنتايَر راپِد فايَر إنتَرڤيو وِذاوت تشيكِنگ سَبتايتِلز.",
        ar: "والآن انظر—شاهدنا للتو مقابلة سريعة كاملة دون النظر للترجمة ولا مرة.",
      },
      {
        id: "c2-4-4",
        speaker: "B",
        speakerNameAr: "سارة",
        text: "That is what stepping up speed bit by bit gets you: real fluency, zero guesswork.",
        pron: "ذات إز وَت ستيپِنگ أپ سپيد بِت باي بِت غِتس يو: ريل فلوئِنسي.",
        ar: "هذا ما يمنحك إياه التدرج في السرعة خطوة بخطوة: طلاقة حقيقية بلا تخمين.",
      },
    ],
    quiz: [
      {
        id: "q-c2-4-1",
        listenLineIdx: 1,
        questionAr: "كيف كان شعور مازن في بدايته مع المقاطع السريعة؟",
        optionsAr: ["كان متمكناً فوراً", "كان يوقف المقطع كل 4 ثوانٍ", "لم يهتم بالاستماع"],
        correctIdx: 1,
      },
      {
        id: "q-c2-4-2",
        listenLineIdx: 2,
        questionAr: "ما الإنجاز الذي حققاه الآن؟",
        optionsAr: ["حفظا قائمة أفعال فقط", "شاهدا مقابلة سريعة كاملة بلا ترجمة", "ترجما صفحة كتاب"],
        correctIdx: 1,
      },
      {
        id: "q-c2-4-3",
        listenLineIdx: 3,
        questionAr: "ما سر الوصول إلى الطلاقة الحقيقية بدون تخمين؟",
        optionsAr: ["البدء بالسرعة القصوى مباشرة", "التدرج بالسرعة خطوة بخطوة", "تجنب الحوارات"],
        correctIdx: 1,
      },
    ],
  },
];

const videoCacheMem = new Map<string, SpeakingVideoLesson[]>();
const videoCacheInFlight = new Map<string, Promise<SpeakingVideoLesson[]>>();

function adaptLineBritish(line: SpeakingVideoLine): SpeakingVideoLine {
  const nextText = toBritishEnglishText(line.text);
  return {
    ...line,
    text: nextText,
    pron: toBritishPronAr(line.pron, line.text, nextText),
  };
}

function adaptFastNoteForLang(note: string | undefined, lang: SupportedForeignLang): string | undefined {
  if (!note) return undefined;
  if (/(wanna|gonna|didja|whatcha|wouldja|hafta|gotta|lemme|name is|try it on|cutting corners|mile a minute|turns out|good thing)/i.test(note)) {
    const langNameAr = LANG_NAME_AR[lang];
    return `عند السرعة تندمج المقاطع الصوتية في ${langNameAr} معاً — استمع للإيقاع متصلاً ثم أعده ببطء.`;
  }
  return note;
}

export async function getSpeakingVideosCatalog(lang = "en"): Promise<{
  levels: SpeakingLevelMeta[];
  videos: SpeakingVideoLesson[];
}> {
  if (isTargetForeignLang(lang)) {
    const cachedMem = videoCacheMem.get(lang);
    if (cachedMem) return { levels: SPEAKING_LEVELS, videos: cachedMem };

    const diskFile = cachePath(lang, "speaking-videos.json");
    const disk = readJsonFile<SpeakingVideoLesson[]>(diskFile);
    if (Array.isArray(disk) && disk.length === BASE_VIDEOS.length) {
      videoCacheMem.set(lang, disk);
      return { levels: SPEAKING_LEVELS, videos: disk };
    }

    const inflight = videoCacheInFlight.get(lang);
    if (inflight) return { levels: SPEAKING_LEVELS, videos: await inflight };

    const job = (async () => {
      const inputs: string[] = [];
      for (const vid of BASE_VIDEOS) {
        for (const l of vid.lines) {
          inputs.push(l.text);
        }
      }
      const translated = await translateUniqueStrings(inputs, lang, {
        chunkSize: 30,
        concurrency: 4,
      });

      const out: SpeakingVideoLesson[] = BASE_VIDEOS.map((vid) => ({
        ...vid,
        lines: vid.lines.map((l) => {
          const pair = translated.get(l.text);
          return {
            ...l,
            text: pair?.text?.trim() || l.text,
            pron: pair?.pron || l.pron,
            fastNoteAr: adaptFastNoteForLang(l.fastNoteAr, lang),
          };
        }),
      }));

      writeJsonFile(diskFile, out);
      videoCacheMem.set(lang, out);
      return out;
    })();

    videoCacheInFlight.set(lang, job);
    try {
      return { levels: SPEAKING_LEVELS, videos: await job };
    } finally {
      videoCacheInFlight.delete(lang);
    }
  }

  if (isBritishLang(lang)) {
    return {
      levels: SPEAKING_LEVELS,
      videos: BASE_VIDEOS.map((v) => ({
        ...v,
        lines: v.lines.map(adaptLineBritish),
      })),
    };
  }

  return { levels: SPEAKING_LEVELS, videos: BASE_VIDEOS };
}

export async function getSpeakingVideoById(
  videoId: string,
  lang = "en",
): Promise<SpeakingVideoLesson | null> {
  const { videos } = await getSpeakingVideosCatalog(lang);
  return videos.find((v) => v.id === videoId) ?? null;
}
