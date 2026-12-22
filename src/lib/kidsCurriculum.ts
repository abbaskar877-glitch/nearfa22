import { assetUrl } from "./assetUrl";
import type { KidSoundEffectKind } from "./kidSounds";

export type SpeechMilestoneId = "babble" | "first-words" | "basics" | "sentences" | "conversation";

export type KidCategoryId =
  | "all"
  | "babble"
  | "family"
  | "animals"
  | "food"
  | "body"
  | "vehicles"
  | "nature"
  | "home";

export interface SpeechMilestone {
  id: SpeechMilestoneId;
  stageNumber: number;
  ageRange: string;
  titleAr: string;
  subtitleAr: string;
  goalAr: string;
  parentTipAr: string;
  targetTab: "worlds" | "words" | "abc" | "sentences" | "stories" | "games";
}

export interface KidWordCard {
  id: string;
  category: Exclude<KidCategoryId, "all">;
  milestone: SpeechMilestoneId;
  artId: string;
  wordAr: string;
  wordEn: string;
  soundHintAr: string;
  syllableAr: string;
  funFactAr: string;
  exampleSentenceAr: string;
  exampleSentenceEn: string;
  accentHex: string;
  soundEffect?: KidSoundEffectKind;
}

export interface ArabicLetterItem {
  letter: string;
  nameAr: string;
  exampleAr: string;
  exampleEn: string;
  artId: string;
  soundTipAr: string;
  accentHex: string;
  forms?: {
    isolated: string;
    start: string;
    middle: string;
    end: string;
  };
  vowels?: {
    fatha: string;
    damma: string;
    kasra: string;
  };
}

export interface EnglishLetterItem {
  upper: string;
  lower: string;
  phoneticAr: string;
  exampleEn: string;
  exampleAr: string;
  artId: string;
  accentHex: string;
  exampleSentenceEn?: string;
  exampleSentenceAr?: string;
}

export interface KidNumberItem {
  num: number;
  wordAr: string;
  wordEn: string;
  artId: string;
  accentHex: string;
}

export interface KidColorItem {
  id: string;
  nameAr: string;
  nameEn: string;
  hex: string;
  exampleAr: string;
  artId: string;
}

export interface KidShapeItem {
  id: "circle" | "square" | "triangle" | "star" | "heart" | "rectangle";
  nameAr: string;
  nameEn: string;
  sidesHintAr: string;
  hex: string;
}

export interface KidDailyPhrase {
  id: string;
  group: "needs" | "feelings" | "manners" | "routine";
  groupLabelAr: string;
  phraseAr: string;
  phraseEn: string;
  situationAr: string;
  artId: string;
}

export interface SentenceBuilderPart {
  id: string;
  labelAr: string;
  labelEn: string;
  artId: string;
  role: "subject" | "verb" | "object";
  compatibleWith?: string[];
}

export interface InteractiveSceneHotspot {
  id: string;
  xPct: number;
  yPct: number;
  wordAr: string;
  wordEn: string;
  soundHintAr: string;
  artId: string;
  soundEffect?: KidSoundEffectKind;
}

export interface InteractiveScene {
  id: string;
  titleAr: string;
  subtitleAr: string;
  imageSrc: string;
  imageAlt: string;
  hotspots: InteractiveSceneHotspot[];
}

export interface KidStoryPage {
  imageSrc: string;
  textAr: string;
  textEn: string;
  focusWordAr: string;
  focusWordEn: string;
  artId: string;
}

export interface KidStory {
  id: string;
  titleAr: string;
  titleEn: string;
  ageLabel: string;
  coverSrc: string;
  summaryAr: string;
  pages: KidStoryPage[];
  quizQuestionAr: string;
  quizOptions: Array<{ labelAr: string; artId: string; correct: boolean }>;
}

export interface DailyDialogueScenario {
  id: string;
  titleAr: string;
  niPromptAr: string;
  niPromptEn: string;
  artId: string;
  childReplies: Array<{
    textAr: string;
    textEn: string;
    niReactionAr: string;
  }>;
}

export const KIDS_HERO_IMAGE = assetUrl("/src/assets/images/kids_academy_hero_1796395895329.jpg");

export const SPEECH_MILESTONES: SpeechMilestone[] = [
  {
    id: "babble",
    stageNumber: 1,
    ageRange: "6 – 12 شهراً",
    titleAr: "الأصوات والمناغاة الأولى",
    subtitleAr: "مقاطع سهلة وأصوات الحيوانات والطبيعة",
    goalAr: "تقليد الأصوات البسيطة مثل: ماما، بابا، ماء، مياو، هوهو",
    parentTipAr: "انظر لعيني طفلك وانطق المقطع ببطء مع ابتسامة وكرره 3 مرات أثناء اللعب.",
    targetTab: "words",
  },
  {
    id: "first-words",
    stageNumber: 2,
    ageRange: "1 – 2 سنة",
    titleAr: "الكلمات الأولى المصوّرة",
    subtitleAr: "ربط الصورة بالاسم في البيت والحديقة والمزرعة",
    goalAr: "إتقان 50+ كلمة أساسية من العائلة والطعام والجسم والحيوانات",
    parentTipAr: "اضغطوا معاً على الصور داخل المشاهد التفاعلية واسأل الطفل: أين القطة؟",
    targetTab: "worlds",
  },
  {
    id: "basics",
    stageNumber: 3,
    ageRange: "2 – 3 سنوات",
    titleAr: "الحروف والأرقام والألوان",
    subtitleAr: "الأبجدية العربية والإنجليزية والعدّ البصري والرسم",
    goalAr: "تمييز الألوان والأشكال والأرقام من 1 إلى 20 وأصوات الحروف",
    parentTipAr: "اجعل الطفل يعدّ التفاحات بإصبعه ويرسم الحرف على السبورة الملونة.",
    targetTab: "abc",
  },
  {
    id: "sentences",
    stageNumber: 4,
    ageRange: "2.5 – 4 سنوات",
    titleAr: "تركيب الجمل والتعبير اليومي",
    subtitleAr: "من كلمتين إلى جمل طبيعية تعبر عن حاجته",
    goalAr: "تكوين جمل مثل: أنا أريد ماء، أحب ماما، أين الكرة؟",
    parentTipAr: "استخدم صانع الجمل بالصور ثم اطلب من الطفل ترديد الجملة في المايكروفون.",
    targetTab: "sentences",
  },
  {
    id: "conversation",
    stageNumber: 5,
    ageRange: "3.5 – 5+ سنوات",
    titleAr: "الكلام الطبيعي والقصص والحوار",
    subtitleAr: "سرد القصص المصورة والرد على المواقف اليومية",
    goalAr: "التحدث بثقة وربط الأحداث والإجابة عن الأسئلة بطلاقة",
    parentTipAr: "اقرأ معه قصة مصورة يومياً واسأله ماذا حدث في الصورة بطريقته الخاصة.",
    targetTab: "stories",
  },
];

export const KID_CATEGORIES: Array<{ id: KidCategoryId; labelAr: string; artId: string }> = [
  { id: "all", labelAr: "الكل", artId: "star" },
  { id: "babble", labelAr: "المناغاة الأولى", artId: "baby" },
  { id: "family", labelAr: "العائلة", artId: "mama" },
  { id: "animals", labelAr: "الحيوانات", artId: "cat" },
  { id: "food", labelAr: "الطعام والفواكه", artId: "apple" },
  { id: "body", labelAr: "أعضاء الجسم", artId: "eyes" },
  { id: "vehicles", labelAr: "المركبات", artId: "bus" },
  { id: "nature", labelAr: "الطبيعة والجو", artId: "sun" },
  { id: "home", labelAr: "البيت والألعاب", artId: "teddy" },
];

export const KID_WORD_CARDS: KidWordCard[] = [
  // Stage 1: Babble & First Sounds
  {
    id: "w-mama",
    category: "babble",
    milestone: "babble",
    artId: "mama",
    wordAr: "ماما",
    wordEn: "Mama",
    soundHintAr: "ما - ما",
    syllableAr: "مَـا مَـا",
    funFactAr: "أول كلمة دافئة ينطقها الطفل لتنادي أحن قلب.",
    exampleSentenceAr: "أنا أحب ماما",
    exampleSentenceEn: "I love Mama",
    accentHex: "#EC4899",
    soundEffect: "bell",
  },
  {
    id: "w-papa",
    category: "babble",
    milestone: "babble",
    artId: "papa",
    wordAr: "بابا",
    wordEn: "Papa",
    soundHintAr: "با - با",
    syllableAr: "بَـا بَـا",
    funFactAr: "مقطع الباء المكرر سهل جداً على شفتي الطفل الصغير.",
    exampleSentenceAr: "بابا يلعب معي",
    exampleSentenceEn: "Papa plays with me",
    accentHex: "#2563EB",
    soundEffect: "bell",
  },
  {
    id: "w-water-babble",
    category: "babble",
    milestone: "babble",
    artId: "water",
    wordAr: "ماء",
    wordEn: "Water",
    soundHintAr: "ماااء",
    syllableAr: "مَـاء",
    funFactAr: "نشرب الماء الصافي عندما نعطش لنبقى نشيطين.",
    exampleSentenceAr: "أريد ماء",
    exampleSentenceEn: "I want water",
    accentHex: "#0284C7",
    soundEffect: "water",
  },
  {
    id: "w-bye",
    category: "babble",
    milestone: "babble",
    artId: "hand",
    wordAr: "باي باي",
    wordEn: "Bye bye",
    soundHintAr: "باي - باي",
    syllableAr: "بَـاي بَـاي",
    funFactAr: "نلوّح باليد ونقول باي باي بلطف عند الوداع.",
    exampleSentenceAr: "مع السلامة، باي باي!",
    exampleSentenceEn: "Goodbye, bye bye!",
    accentHex: "#0D9488",
    soundEffect: "pop",
  },
  {
    id: "w-hello",
    category: "babble",
    milestone: "babble",
    artId: "smile",
    wordAr: "أهلاً",
    wordEn: "Hello",
    soundHintAr: "هَـلُـو",
    syllableAr: "أَهْـلاً",
    funFactAr: "نبتسم ونقول أهلاً عندما نرى أصدقاءنا.",
    exampleSentenceAr: "أهلاً يا صديقي!",
    exampleSentenceEn: "Hello, my friend!",
    accentHex: "#F59E0B",
    soundEffect: "bell",
  },

  // Family
  {
    id: "w-baby",
    category: "family",
    milestone: "first-words",
    artId: "baby",
    wordAr: "طفل",
    wordEn: "Baby",
    soundHintAr: "بـيـبـي",
    syllableAr: "طِـفْـل",
    funFactAr: "الطفل الصغير يبتسم ويتعلم كل يوم كلمة جديدة.",
    exampleSentenceAr: "الطفل يضحك",
    exampleSentenceEn: "The baby laughs",
    accentHex: "#8B5CF6",
    soundEffect: "pop",
  },
  {
    id: "w-boy",
    category: "family",
    milestone: "first-words",
    artId: "boy",
    wordAr: "ولد",
    wordEn: "Boy",
    soundHintAr: "وَ لَـد",
    syllableAr: "وَ لَـد",
    funFactAr: "الولد الشجاع يرتب ألعابه ويقول شكراً.",
    exampleSentenceAr: "الولد يقرأ كتاباً",
    exampleSentenceEn: "The boy reads a book",
    accentHex: "#3B82F6",
    soundEffect: "pop",
  },
  {
    id: "w-girl",
    category: "family",
    milestone: "first-words",
    artId: "girl",
    wordAr: "بنت",
    wordEn: "Girl",
    soundHintAr: "بِـنْـت",
    syllableAr: "بِـنْـت",
    funFactAr: "البنت اللطيفة ترسم أزهاراً وتحب القراءة.",
    exampleSentenceAr: "البنت ترسم زهرة",
    exampleSentenceEn: "The girl draws a flower",
    accentHex: "#EC4899",
    soundEffect: "pop",
  },
  {
    id: "w-grandma",
    category: "family",
    milestone: "first-words",
    artId: "grandma",
    wordAr: "جدة",
    wordEn: "Grandma",
    soundHintAr: "تـيـتـا / جَـدّة",
    syllableAr: "جَـدَّة",
    funFactAr: "الجدة تحكي لنا أجمل القصص الدافئة قبل النوم.",
    exampleSentenceAr: "أحب حكايات جدتي",
    exampleSentenceEn: "I love Grandma's stories",
    accentHex: "#D97706",
    soundEffect: "bell",
  },
  {
    id: "w-grandpa",
    category: "family",
    milestone: "first-words",
    artId: "grandpa",
    wordAr: "جد",
    wordEn: "Grandpa",
    soundHintAr: "جَـدّو",
    syllableAr: "جَـدّ",
    funFactAr: "الجد الحكيم يمشي معنا في الحديقة ويعلمنا أسماء الأشجار.",
    exampleSentenceAr: "جدي يبتسم لي",
    exampleSentenceEn: "Grandpa smiles at me",
    accentHex: "#0F766E",
    soundEffect: "bell",
  },

  // Animals
  {
    id: "w-cat",
    category: "animals",
    milestone: "babble",
    artId: "cat",
    wordAr: "قطة",
    wordEn: "Cat",
    soundHintAr: "مياو مياو",
    syllableAr: "قِـطَّـة",
    funFactAr: "القطة ناعمة جداً وتقول مياو عندما تريد اللعب.",
    exampleSentenceAr: "القطة تشرب الحليب",
    exampleSentenceEn: "The cat drinks milk",
    accentHex: "#F59E0B",
    soundEffect: "cat",
  },
  {
    id: "w-dog",
    category: "animals",
    milestone: "babble",
    artId: "dog",
    wordAr: "كلب",
    wordEn: "Dog",
    soundHintAr: "هوهو هوهو",
    syllableAr: "كَـلْـب",
    funFactAr: "الكلب يهز ذيله فرحاً ويجري خلف الكرة.",
    exampleSentenceAr: "الكلب يجري في الحديقة",
    exampleSentenceEn: "The dog runs in the park",
    accentHex: "#EA580C",
    soundEffect: "dog",
  },
  {
    id: "w-cow",
    category: "animals",
    milestone: "babble",
    artId: "cow",
    wordAr: "بقرة",
    wordEn: "Cow",
    soundHintAr: "مـووو",
    syllableAr: "بَـقَـرَة",
    funFactAr: "البقرة تعيش في المزرعة وتعطينا الحليب الطازج.",
    exampleSentenceAr: "البقرة تأكل العشب",
    exampleSentenceEn: "The cow eats grass",
    accentHex: "#16A34A",
    soundEffect: "cow",
  },
  {
    id: "w-duck",
    category: "animals",
    milestone: "babble",
    artId: "duck",
    wordAr: "بطة",
    wordEn: "Duck",
    soundHintAr: "واك واك",
    syllableAr: "بَـطَّـة",
    funFactAr: "البطة الصفراء تسبح بمرح في البحيرة.",
    exampleSentenceAr: "البطة تسبح في الماء",
    exampleSentenceEn: "The duck swims in the water",
    accentHex: "#0284C7",
    soundEffect: "duck",
  },
  {
    id: "w-lion",
    category: "animals",
    milestone: "first-words",
    artId: "lion",
    wordAr: "أسد",
    wordEn: "Lion",
    soundHintAr: "رورر",
    syllableAr: "أَ سَـد",
    funFactAr: "الأسد له عرف ذهبي جميل ويزأر بصوت قوي.",
    exampleSentenceAr: "الأسد قوي وشجاع",
    exampleSentenceEn: "The lion is strong",
    accentHex: "#D97706",
    soundEffect: "lion",
  },
  {
    id: "w-sheep",
    category: "animals",
    milestone: "first-words",
    artId: "sheep",
    wordAr: "خروف",
    wordEn: "Sheep",
    soundHintAr: "مَـاع مَـاع",
    syllableAr: "خَـرُوف",
    funFactAr: "صوف الخروف أبيض وناعم مثل الغيمة.",
    exampleSentenceAr: "الخروف الأبيض لطيف",
    exampleSentenceEn: "The white sheep is gentle",
    accentHex: "#059669",
    soundEffect: "sheep",
  },
  {
    id: "w-rabbit",
    category: "animals",
    milestone: "first-words",
    artId: "rabbit",
    wordAr: "أرنب",
    wordEn: "Rabbit",
    soundHintAr: "قفزة سريعة",
    syllableAr: "أَرْ نَـب",
    funFactAr: "الأرنب يقفز عالياً بأذنيه الطويلتين ويحب الجزر.",
    exampleSentenceAr: "الأرنب يقفز على العشب",
    exampleSentenceEn: "The rabbit hops on the grass",
    accentHex: "#EC4899",
    soundEffect: "pop",
  },
  {
    id: "w-bird",
    category: "animals",
    milestone: "first-words",
    artId: "bird",
    wordAr: "عصفور",
    wordEn: "Bird",
    soundHintAr: "سقسق تويت",
    syllableAr: "عُـصْـفُـور",
    funFactAr: "العصفور يغرد في الصباح ويطير فوق الشجرة.",
    exampleSentenceAr: "العصفور يطير في السماء",
    exampleSentenceEn: "The bird flies in the sky",
    accentHex: "#0EA5E9",
    soundEffect: "bird",
  },
  {
    id: "w-elephant",
    category: "animals",
    milestone: "first-words",
    artId: "elephant",
    wordAr: "فيل",
    wordEn: "Elephant",
    soundHintAr: "بوووم",
    syllableAr: "فِـيـل",
    funFactAr: "الفيل له خرطوم طويل يرش به الماء ويبتسم.",
    exampleSentenceAr: "الفيل كبير ولطيف",
    exampleSentenceEn: "The elephant is big and kind",
    accentHex: "#6366F1",
    soundEffect: "pop",
  },
  {
    id: "w-fish",
    category: "animals",
    milestone: "first-words",
    artId: "fish",
    wordAr: "سمكة",
    wordEn: "Fish",
    soundHintAr: "بلوب بلوب",
    syllableAr: "سَـمَـكَـة",
    funFactAr: "السمكة تتنفس تحت الماء وتسبح بزعانفها الملونة.",
    exampleSentenceAr: "السمكة تسبح بسرعة",
    exampleSentenceEn: "The fish swims fast",
    accentHex: "#0891B2",
    soundEffect: "water",
  },
  {
    id: "w-butterfly",
    category: "animals",
    milestone: "first-words",
    artId: "butterfly",
    wordAr: "فراشة",
    wordEn: "Butterfly",
    soundHintAr: "رفرفة هادئة",
    syllableAr: "فَـرَا شَـة",
    funFactAr: "الفراشة تحب الأزهار الملونة وتطير بخفة.",
    exampleSentenceAr: "الفراشة على الزهرة",
    exampleSentenceEn: "The butterfly is on the flower",
    accentHex: "#A855F7",
    soundEffect: "pop",
  },
  {
    id: "w-frog",
    category: "animals",
    milestone: "first-words",
    artId: "frog",
    wordAr: "ضفدع",
    wordEn: "Frog",
    soundHintAr: "ريبيت نق",
    syllableAr: "ضِـفْـدَع",
    funFactAr: "الضفدع الأخضر يقفز من ورقة لأخرى بجانب الماء.",
    exampleSentenceAr: "الضفدع يقفز عالياً",
    exampleSentenceEn: "The frog jumps high",
    accentHex: "#22C55E",
    soundEffect: "frog",
  },

  // Food & Fruits
  {
    id: "w-apple",
    category: "food",
    milestone: "first-words",
    artId: "apple",
    wordAr: "تفاحة",
    wordEn: "Apple",
    soundHintAr: "قرش طيبة",
    syllableAr: "تُـفَّـا حَـة",
    funFactAr: "التفاحة الحمراء مليئة بالفيتامينات وتقوّي جسمنا.",
    exampleSentenceAr: "أكلت تفاحة حمراء",
    exampleSentenceEn: "I ate a red apple",
    accentHex: "#DC2626",
    soundEffect: "pop",
  },
  {
    id: "w-banana",
    category: "food",
    milestone: "first-words",
    artId: "banana",
    wordAr: "موزة",
    wordEn: "Banana",
    soundHintAr: "مَـو زَة",
    syllableAr: "مَـوْ زَة",
    funFactAr: "الموزة الصفراء تمنحنا طاقة للركض واللعب.",
    exampleSentenceAr: "الموزة لونها أصفر",
    exampleSentenceEn: "The banana is yellow",
    accentHex: "#EAB308",
    soundEffect: "pop",
  },
  {
    id: "w-milk",
    category: "food",
    milestone: "first-words",
    artId: "milk",
    wordAr: "حليب",
    wordEn: "Milk",
    soundHintAr: "حَـلـيـب",
    syllableAr: "حَـلِـيـب",
    funFactAr: "الحليب الدافئ يساعد عظامنا وأسناننا على النمو.",
    exampleSentenceAr: "أشرب كوب حليب",
    exampleSentenceEn: "I drink a cup of milk",
    accentHex: "#0284C7",
    soundEffect: "water",
  },
  {
    id: "w-strawberry",
    category: "food",
    milestone: "first-words",
    artId: "strawberry",
    wordAr: "فراولة",
    wordEn: "Strawberry",
    soundHintAr: "فَـرا و لة",
    syllableAr: "فَـرَا وِلَـة",
    funFactAr: "الفراولة فاكهة حلوة مزينة بنقاط صغيرة.",
    exampleSentenceAr: "الفراولة لذيذة جداً",
    exampleSentenceEn: "The strawberry is delicious",
    accentHex: "#E11D48",
    soundEffect: "pop",
  },
  {
    id: "w-bread",
    category: "food",
    milestone: "first-words",
    artId: "bread",
    wordAr: "خبز",
    wordEn: "Bread",
    soundHintAr: "خُـبْـز",
    syllableAr: "خُـبْـز",
    funFactAr: "الخبز الطازج رائحته جميلة على مائدة الفطور.",
    exampleSentenceAr: "نأكل الخبز في الفطور",
    exampleSentenceEn: "We eat bread for breakfast",
    accentHex: "#B45309",
    soundEffect: "pop",
  },
  {
    id: "w-orange",
    category: "food",
    milestone: "first-words",
    artId: "orange",
    wordAr: "برتقالة",
    wordEn: "Orange",
    soundHintAr: "بُـر تُـقـا لة",
    syllableAr: "بُـرْ تُـقَـا لَـة",
    funFactAr: "البرتقالة غنية بفيتامين سي وتنعشنا كل صباح.",
    exampleSentenceAr: "أشرب عصير برتقال",
    exampleSentenceEn: "I drink orange juice",
    accentHex: "#EA580C",
    soundEffect: "pop",
  },

  // Body parts
  {
    id: "w-eyes",
    category: "body",
    milestone: "first-words",
    artId: "eyes",
    wordAr: "عيون",
    wordEn: "Eyes",
    soundHintAr: "عُـيُـون",
    syllableAr: "عُـيُـون",
    funFactAr: "بعيوننا نرى الألوان والقصص ووجوه من نحب.",
    exampleSentenceAr: "عندي عينان جميلتان",
    exampleSentenceEn: "I have two eyes",
    accentHex: "#4F46E5",
    soundEffect: "pop",
  },
  {
    id: "w-nose",
    category: "body",
    milestone: "first-words",
    artId: "nose",
    wordAr: "أنف",
    wordEn: "Nose",
    soundHintAr: "أَنْـف",
    syllableAr: "أَنْـف",
    funFactAr: "بأنفنا نشم رائحة الزهور والطعام اللذيذ.",
    exampleSentenceAr: "أشم الزهرة بأنفي",
    exampleSentenceEn: "I smell the flower with my nose",
    accentHex: "#E11D48",
    soundEffect: "pop",
  },
  {
    id: "w-ear",
    category: "body",
    milestone: "first-words",
    artId: "ear",
    wordAr: "أذن",
    wordEn: "Ear",
    soundHintAr: "أُذُن",
    syllableAr: "أُ ذُ ن",
    funFactAr: "بأذننا نسمع صوت ماما والموسيقى والعصافير.",
    exampleSentenceAr: "أسمع الصوت بأذني",
    exampleSentenceEn: "I listen with my ear",
    accentHex: "#D97706",
    soundEffect: "bell",
  },
  {
    id: "w-mouth",
    category: "body",
    milestone: "first-words",
    artId: "smile",
    wordAr: "فم",
    wordEn: "Mouth",
    soundHintAr: "فَـم",
    syllableAr: "فَـم",
    funFactAr: "بفمنا نبتسم وننطق الكلمات ونأكل الطعام.",
    exampleSentenceAr: "أبتسم وأتحدث بفمي",
    exampleSentenceEn: "I smile and speak with my mouth",
    accentHex: "#EC4899",
    soundEffect: "pop",
  },
  {
    id: "w-hand",
    category: "body",
    milestone: "first-words",
    artId: "hand",
    wordAr: "يد",
    wordEn: "Hand",
    soundHintAr: "يَـد",
    syllableAr: "يَـد",
    funFactAr: "في كل يد خمسة أصابع نعدها ونرسم بها.",
    exampleSentenceAr: "أغسل يدي بالماء",
    exampleSentenceEn: "I wash my hand",
    accentHex: "#0D9488",
    soundEffect: "pop",
  },

  // Vehicles
  {
    id: "w-car",
    category: "vehicles",
    milestone: "first-words",
    artId: "car",
    wordAr: "سيارة",
    wordEn: "Car",
    soundHintAr: "بيب بيب",
    syllableAr: "سَـيَّـا رَة",
    funFactAr: "السيارة الحمراء تسير على أربع عجلات.",
    exampleSentenceAr: "السيارة تمشي في الشارع",
    exampleSentenceEn: "The car drives on the road",
    accentHex: "#DC2626",
    soundEffect: "car",
  },
  {
    id: "w-bus",
    category: "vehicles",
    milestone: "first-words",
    artId: "bus",
    wordAr: "حافلة",
    wordEn: "Bus",
    soundHintAr: "بـيـب بـيـب",
    syllableAr: "حَـا فِـلَـة",
    funFactAr: "الحافلة الصفراء الكبيرة تأخذ الأطفال في رحلة جميلة.",
    exampleSentenceAr: "أركب الحافلة الصفراء",
    exampleSentenceEn: "I ride the yellow bus",
    accentHex: "#EAB308",
    soundEffect: "bus",
  },
  {
    id: "w-train",
    category: "vehicles",
    milestone: "first-words",
    artId: "train",
    wordAr: "قطار",
    wordEn: "Train",
    soundHintAr: "توت توت",
    syllableAr: "قِـطَـار",
    funFactAr: "القطار الطويل يسير على السكة ويقول توت توت!",
    exampleSentenceAr: "القطار سريع وطويل",
    exampleSentenceEn: "The train is fast and long",
    accentHex: "#2563EB",
    soundEffect: "train",
  },
  {
    id: "w-airplane",
    category: "vehicles",
    milestone: "first-words",
    artId: "airplane",
    wordAr: "طائرة",
    wordEn: "Airplane",
    soundHintAr: "زووووم",
    syllableAr: "طَـا ئِـرَة",
    funFactAr: "الطائرة تحلق فوق الغيوم مثل الطائر الكبير.",
    exampleSentenceAr: "الطائرة تطير فوق الغيوم",
    exampleSentenceEn: "The airplane flies above the clouds",
    accentHex: "#0284C7",
    soundEffect: "pop",
  },

  // Nature & Sky
  {
    id: "w-sun",
    category: "nature",
    milestone: "first-words",
    artId: "sun",
    wordAr: "شمس",
    wordEn: "Sun",
    soundHintAr: "شَـمْـس",
    syllableAr: "شَـمْـس",
    funFactAr: "الشمس تشرق كل صباح لتعطينا الضوء والدفء.",
    exampleSentenceAr: "الشمس مشرقة وجميلة",
    exampleSentenceEn: "The sun is bright",
    accentHex: "#F59E0B",
    soundEffect: "bell",
  },
  {
    id: "w-moon",
    category: "nature",
    milestone: "first-words",
    artId: "moon",
    wordAr: "قمر",
    wordEn: "Moon",
    soundHintAr: "قَـمَـر",
    syllableAr: "قَـمَـر",
    funFactAr: "القمر يضيء السماء ليلاً مع النجوم قبل النوم.",
    exampleSentenceAr: "القمر يبتسم في الليل",
    exampleSentenceEn: "The moon smiles at night",
    accentHex: "#6366F1",
    soundEffect: "bell",
  },
  {
    id: "w-star",
    category: "nature",
    milestone: "first-words",
    artId: "star",
    wordAr: "نجمة",
    wordEn: "Star",
    soundHintAr: "نَـجْـمَـة",
    syllableAr: "نَـجْـمَـة",
    funFactAr: "النجوم تتلألأ في السماء وكلما تعلمت تحصل على نجمة!",
    exampleSentenceAr: "أرى نجمة لامعة",
    exampleSentenceEn: "I see a shining star",
    accentHex: "#EAB308",
    soundEffect: "bell",
  },
  {
    id: "w-flower",
    category: "nature",
    milestone: "first-words",
    artId: "flower",
    wordAr: "زهرة",
    wordEn: "Flower",
    soundHintAr: "زَهْـرَة",
    syllableAr: "زَهْـرَة",
    funFactAr: "الزهرة تتفتح في الحديقة وتفوح منها رائحة عطرة.",
    exampleSentenceAr: "الزهرة لونها وردي",
    exampleSentenceEn: "The flower is pink",
    accentHex: "#EC4899",
    soundEffect: "pop",
  },
  {
    id: "w-tree",
    category: "nature",
    milestone: "first-words",
    artId: "tree",
    wordAr: "شجرة",
    wordEn: "Tree",
    soundHintAr: "شَـجَـرَة",
    syllableAr: "شَـجَـرَة",
    funFactAr: "الشجرة الخضراء تعطينا الظل والهواء النقي والتفاح.",
    exampleSentenceAr: "الشجرة عالية وخضراء",
    exampleSentenceEn: "The tree is tall and green",
    accentHex: "#16A34A",
    soundEffect: "pop",
  },
  {
    id: "w-rainbow",
    category: "nature",
    milestone: "first-words",
    artId: "rainbow",
    wordAr: "قوس المطر",
    wordEn: "Rainbow",
    soundHintAr: "أَلْـوَان السَّـمَاء",
    syllableAr: "قَـوْسُ المَـطَـر",
    funFactAr: "يظهر قوس المطر بسبعة ألوان رائعة بعد المطر والشمس.",
    exampleSentenceAr: "قوس المطر فيه سبعة ألوان",
    exampleSentenceEn: "The rainbow has seven colors",
    accentHex: "#8B5CF6",
    soundEffect: "bell",
  },

  // Home & Toys
  {
    id: "w-house",
    category: "home",
    milestone: "first-words",
    artId: "house",
    wordAr: "بيت",
    wordEn: "House",
    soundHintAr: "بَـيْـت",
    syllableAr: "بَـيْـت",
    funFactAr: "البيت مكان دافئ نعيش فيه بأمان مع العائلة.",
    exampleSentenceAr: "بيتنا جميل ودافئ",
    exampleSentenceEn: "Our house is warm",
    accentHex: "#D97706",
    soundEffect: "pop",
  },
  {
    id: "w-book",
    category: "home",
    milestone: "first-words",
    artId: "book",
    wordAr: "كتاب",
    wordEn: "Book",
    soundHintAr: "كِـتَـاب",
    syllableAr: "كِـتَـاب",
    funFactAr: "في الكتاب صور وقصص وحروف نكتشفها كل يوم.",
    exampleSentenceAr: "أفتح كتاب القصص",
    exampleSentenceEn: "I open the storybook",
    accentHex: "#2563EB",
    soundEffect: "pop",
  },
  {
    id: "w-ball",
    category: "home",
    milestone: "first-words",
    artId: "ball",
    wordAr: "كرة",
    wordEn: "Ball",
    soundHintAr: "كُـرَة",
    syllableAr: "كُـرَة",
    funFactAr: "الكرة ترتد وتتدحرج ونلعب بها مع بابا والأصدقاء.",
    exampleSentenceAr: "أركل الكرة الحمراء",
    exampleSentenceEn: "I kick the red ball",
    accentHex: "#EF4444",
    soundEffect: "pop",
  },
  {
    id: "w-teddy",
    category: "home",
    milestone: "first-words",
    artId: "teddy",
    wordAr: "دبدوب",
    wordEn: "Teddy bear",
    soundHintAr: "دَبْـدُوب",
    syllableAr: "دَبْـدُوب",
    funFactAr: "الدبدوب الناعم صديقنا وقت اللعب وقبل النوم.",
    exampleSentenceAr: "أحضن الدبدوب اللطيف",
    exampleSentenceEn: "I hug my teddy bear",
    accentHex: "#B45309",
    soundEffect: "pop",
  },
  {
    id: "w-bed",
    category: "home",
    milestone: "first-words",
    artId: "bed",
    wordAr: "سرير",
    wordEn: "Bed",
    soundHintAr: "سَـرِيـر",
    syllableAr: "سَـرِيـر",
    funFactAr: "ننام في السرير المريح لنستيقظ نشيطين في الصباح.",
    exampleSentenceAr: "أنام في سريري",
    exampleSentenceEn: "I sleep in my bed",
    accentHex: "#6366F1",
    soundEffect: "bell",
  },
  // === Expanded Essential Everyday Word Cards (48 -> 55 unique cards) ===
  {
    id: "w-fox",
    category: "animals",
    milestone: "basics",
    artId: "fox",
    wordAr: "ثعلب",
    wordEn: "Fox",
    soundHintAr: "ثَعْ - لَب",
    syllableAr: "ثَعْلَبٌ",
    funFactAr: "الثعلب حيوان ذكي له ذيل كثيف وجميل!",
    exampleSentenceAr: "الثعلب يركض سريعاً في الغابة",
    exampleSentenceEn: "The fox runs fast in the forest",
    accentHex: "#EA580C",
  },
  {
    id: "w-corn",
    category: "food",
    milestone: "basics",
    artId: "corn",
    wordAr: "ذرة",
    wordEn: "Corn",
    soundHintAr: "ذُ - رَة",
    syllableAr: "ذُرَةٌ",
    funFactAr: "الذرة صفراء لذيذة ونصنع منها الفشار!",
    exampleSentenceAr: "أحب أكل الذرة الصفراء",
    exampleSentenceEn: "I like eating yellow corn",
    accentHex: "#EAB308",
  },
  {
    id: "w-lemon",
    category: "food",
    milestone: "basics",
    artId: "lemon",
    wordAr: "ليمون",
    wordEn: "Lemon",
    soundHintAr: "لَيْ - مون",
    syllableAr: "لَيْمُونٌ",
    funFactAr: "الليمون حامض ومنعش وغني بفيتامين C!",
    exampleSentenceAr: "عصير الليمون بارد ومنعش",
    exampleSentenceEn: "Lemon juice is cold and fresh",
    accentHex: "#CA8A04",
  },
  {
    id: "w-carrot",
    category: "food",
    milestone: "first-words",
    artId: "carrot",
    wordAr: "جزرة",
    wordEn: "Carrot",
    soundHintAr: "جَ - زَ - رَة",
    syllableAr: "جَزَرَةٌ",
    funFactAr: "الأرانب تحب الجزر وهو مفيد لعيوننا!",
    exampleSentenceAr: "الأرنب يأكل جزرة برتقالية",
    exampleSentenceEn: "The rabbit eats an orange carrot",
    accentHex: "#F97316",
  },
  {
    id: "w-smile",
    category: "body",
    milestone: "babble",
    artId: "smile",
    wordAr: "ابتسامة",
    wordEn: "Smile",
    soundHintAr: "ابْ - تِ - سا - مَة",
    syllableAr: "اِبْتِسامَةٌ",
    funFactAr: "الابتسامة الجميلة تُسعد كل من حولك!",
    exampleSentenceAr: "ابتسامتك جميلة جداً",
    exampleSentenceEn: "Your smile is very pretty",
    accentHex: "#D97706",
  },
  {
    id: "w-rocket",
    category: "vehicles",
    milestone: "basics",
    artId: "rocket",
    wordAr: "صاروخ",
    wordEn: "Rocket",
    soundHintAr: "صا - روخ",
    syllableAr: "صارُوخٌ",
    funFactAr: "الصاروخ يطير عالياً جداً نحو القمر والنجوم!",
    exampleSentenceAr: "الصاروخ يسافر إلى الفضاء",
    exampleSentenceEn: "The rocket travels to space",
    accentHex: "#4F46E5",
  },
  {
    id: "w-cloud",
    category: "nature",
    milestone: "basics",
    artId: "cloud",
    wordAr: "غيمة",
    wordEn: "Cloud",
    soundHintAr: "غَيْ - مَة",
    syllableAr: "غَيْمَةٌ",
    funFactAr: "الغيوم البيضاء تحمل لنا قطرات المطر اللطيف!",
    exampleSentenceAr: "الغيمة تسبح في السماء",
    exampleSentenceEn: "The cloud floats in the sky",
    accentHex: "#64748B",
  },
];

export const ARABIC_ALPHABET: ArabicLetterItem[] = [
  { letter: "أ", nameAr: "ألف", exampleAr: "أسد", exampleEn: "Lion", artId: "lion", soundTipAr: "افتح فمك بلطف: أَ — أسد", accentHex: "#D97706", forms: { isolated: "أ", start: "أ", middle: "ـأ", end: "ـأ" }, vowels: { fatha: "أَ", damma: "أُ", kasra: "إِ" } },
  { letter: "ب", nameAr: "باء", exampleAr: "بطة", exampleEn: "Duck", artId: "duck", soundTipAr: "اضغط الشفتين معاً: بَ — بطة", accentHex: "#0284C7", forms: { isolated: "ب", start: "بـ", middle: "ـبـ", end: "ـب" }, vowels: { fatha: "بَ", damma: "بُ", kasra: "بِ" } },
  { letter: "ت", nameAr: "تاء", exampleAr: "تفاحة", exampleEn: "Apple", artId: "apple", soundTipAr: "طرف اللسان خلف الأسنان: تَ — تفاحة", accentHex: "#DC2626", forms: { isolated: "ت", start: "تـ", middle: "ـتـ", end: "ـت" }, vowels: { fatha: "تَ", damma: "تُ", kasra: "تِ" } },
  { letter: "ث", nameAr: "ثاء", exampleAr: "ثعلب", exampleEn: "Fox", artId: "fox", soundTipAr: "أخرج طرف اللسان قليلاً: ثَ — ثعلب", accentHex: "#EA580C", forms: { isolated: "ث", start: "ثـ", middle: "ـثـ", end: "ـث" }, vowels: { fatha: "ثَ", damma: "ثُ", kasra: "ثِ" } },
  { letter: "ج", nameAr: "جيم", exampleAr: "جزر", exampleEn: "Carrot", artId: "carrot", soundTipAr: "صوت دافئ من وسط اللسان: جَ", accentHex: "#F97316", forms: { isolated: "ج", start: "جـ", middle: "ـجـ", end: "ـج" }, vowels: { fatha: "جَ", damma: "جُ", kasra: "جِ" } },
  { letter: "ح", nameAr: "حاء", exampleAr: "حليب", exampleEn: "Milk", artId: "milk", soundTipAr: "نفس ناعم من الحلق: حَ — حليب", accentHex: "#0EA5E9", forms: { isolated: "ح", start: "حـ", middle: "ـحـ", end: "ـح" }, vowels: { fatha: "حَ", damma: "حُ", kasra: "حِ" } },
  { letter: "خ", nameAr: "خاء", exampleAr: "خروف", exampleEn: "Sheep", artId: "sheep", soundTipAr: "خَ — خروف ناعم", accentHex: "#16A34A", forms: { isolated: "خ", start: "خـ", middle: "ـخـ", end: "ـخ" }, vowels: { fatha: "خَ", damma: "خُ", kasra: "خِ" } },
  { letter: "د", nameAr: "دال", exampleAr: "دبدوب", exampleEn: "Teddy", artId: "teddy", soundTipAr: "دَ — دبدوب لطيف", accentHex: "#B45309", forms: { isolated: "د", start: "د", middle: "ـد", end: "ـد" }, vowels: { fatha: "دَ", damma: "دُ", kasra: "دِ" } },
  { letter: "ذ", nameAr: "ذال", exampleAr: "ذرة", exampleEn: "Corn", artId: "corn", soundTipAr: "أخرج طرف اللسان برقة: ذَ", accentHex: "#EAB308", forms: { isolated: "ذ", start: "ذ", middle: "ـذ", end: "ـذ" }, vowels: { fatha: "ذَ", damma: "ذُ", kasra: "ذِ" } },
  { letter: "ر", nameAr: "راء", exampleAr: "رمان", exampleEn: "Pomegranate", artId: "apple", soundTipAr: "رَ — رمان أحمر", accentHex: "#E11D48", forms: { isolated: "ر", start: "ر", middle: "ـر", end: "ـر" }, vowels: { fatha: "رَ", damma: "رُ", kasra: "رِ" } },
  { letter: "ز", nameAr: "زاي", exampleAr: "زهرة", exampleEn: "Flower", artId: "flower", soundTipAr: "طنّة لطيفة مثل النحلة: زَ", accentHex: "#EC4899", forms: { isolated: "ز", start: "ز", middle: "ـز", end: "ـز" }, vowels: { fatha: "زَ", damma: "زُ", kasra: "زِ" } },
  { letter: "س", nameAr: "سين", exampleAr: "سمكة", exampleEn: "Fish", artId: "fish", soundTipAr: "سَ — سمكة تسبح", accentHex: "#0891B2", forms: { isolated: "س", start: "سـ", middle: "ـسـ", end: "ـس" }, vowels: { fatha: "سَ", damma: "سُ", kasra: "سِ" } },
  { letter: "ش", nameAr: "شين", exampleAr: "شمس", exampleEn: "Sun", artId: "sun", soundTipAr: "شَ — شمس مشرقة", accentHex: "#F59E0B", forms: { isolated: "ش", start: "شـ", middle: "ـشـ", end: "ـش" }, vowels: { fatha: "شَ", damma: "شُ", kasra: "شِ" } },
  { letter: "ص", nameAr: "صاد", exampleAr: "صاروخ", exampleEn: "Rocket", artId: "rocket", soundTipAr: "صَ — صاروخ ينطلق", accentHex: "#4F46E5", forms: { isolated: "ص", start: "صـ", middle: "ـصـ", end: "ـص" }, vowels: { fatha: "صَ", damma: "صُ", kasra: "صِ" } },
  { letter: "ض", nameAr: "ضاد", exampleAr: "ضفدع", exampleEn: "Frog", artId: "frog", soundTipAr: "ضِ — ضفدع يقفز", accentHex: "#22C55E", forms: { isolated: "ض", start: "ضـ", middle: "ـضـ", end: "ـض" }, vowels: { fatha: "ضَ", damma: "ضُ", kasra: "ضِ" } },
  { letter: "ط", nameAr: "طاء", exampleAr: "طائرة", exampleEn: "Airplane", artId: "airplane", soundTipAr: "طَ — طائرة في السماء", accentHex: "#0284C7", forms: { isolated: "ط", start: "طـ", middle: "ـطـ", end: "ـط" }, vowels: { fatha: "طَ", damma: "طُ", kasra: "طِ" } },
  { letter: "ظ", nameAr: "ظاء", exampleAr: "ظرف", exampleEn: "Envelope", artId: "book", soundTipAr: "ظَ — طرف اللسان برقة", accentHex: "#7C3AED", forms: { isolated: "ظ", start: "ظـ", middle: "ـظـ", end: "ـظ" }, vowels: { fatha: "ظَ", damma: "ظُ", kasra: "ظِ" } },
  { letter: "ع", nameAr: "عين", exampleAr: "عصفور", exampleEn: "Bird", artId: "bird", soundTipAr: "عُ — عصفور يغرد", accentHex: "#0EA5E9", forms: { isolated: "ع", start: "عـ", middle: "ـعـ", end: "ـع" }, vowels: { fatha: "عَ", damma: "عُ", kasra: "عِ" } },
  { letter: "غ", nameAr: "غين", exampleAr: "غيمة", exampleEn: "Cloud", artId: "cloud", soundTipAr: "غَ — غيمة بيضاء", accentHex: "#64748B", forms: { isolated: "غ", start: "غـ", middle: "ـغـ", end: "ـغ" }, vowels: { fatha: "غَ", damma: "غُ", kasra: "غِ" } },
  { letter: "ف", nameAr: "فاء", exampleAr: "فيل", exampleEn: "Elephant", artId: "elephant", soundTipAr: "فِ — فيل كبير", accentHex: "#6366F1", forms: { isolated: "ف", start: "فـ", middle: "ـفـ", end: "ـف" }, vowels: { fatha: "فَ", damma: "فُ", kasra: "فِ" } },
  { letter: "ق", nameAr: "قاف", exampleAr: "قطة", exampleEn: "Cat", artId: "cat", soundTipAr: "قِ — قطة مياو", accentHex: "#F59E0B", forms: { isolated: "ق", start: "قـ", middle: "ـقـ", end: "ـق" }, vowels: { fatha: "قَ", damma: "قُ", kasra: "قِ" } },
  { letter: "ك", nameAr: "كاف", exampleAr: "كرة", exampleEn: "Ball", artId: "ball", soundTipAr: "كُ — كرة حمراء", accentHex: "#EF4444", forms: { isolated: "ك", start: "كـ", middle: "ـكـ", end: "ـك" }, vowels: { fatha: "كَ", damma: "كُ", kasra: "كِ" } },
  { letter: "ل", nameAr: "لام", exampleAr: "ليمون", exampleEn: "Lemon", artId: "lemon", soundTipAr: "لَ — ليمون أصفر", accentHex: "#CA8A04", forms: { isolated: "ل", start: "لـ", middle: "ـلـ", end: "ـل" }, vowels: { fatha: "لَ", damma: "لُ", kasra: "لِ" } },
  { letter: "م", nameAr: "ميم", exampleAr: "موزة", exampleEn: "Banana", artId: "banana", soundTipAr: "مَ — ماما وموزة", accentHex: "#EAB308", forms: { isolated: "م", start: "مـ", middle: "ـمـ", end: "ـم" }, vowels: { fatha: "مَ", damma: "مُ", kasra: "مِ" } },
  { letter: "ن", nameAr: "نون", exampleAr: "نجمة", exampleEn: "Star", artId: "star", soundTipAr: "نَ — نجمة لامعة", accentHex: "#F59E0B", forms: { isolated: "ن", start: "نـ", middle: "ـنـ", end: "ـن" }, vowels: { fatha: "نَ", damma: "نُ", kasra: "نِ" } },
  { letter: "هـ", nameAr: "هاء", exampleAr: "هلال", exampleEn: "Moon", artId: "moon", soundTipAr: "هَـ — هلال جميل", accentHex: "#6366F1", forms: { isolated: "ه", start: "هـ", middle: "ـهـ", end: "ـه" }, vowels: { fatha: "هَ", damma: "هُ", kasra: "هِ" } },
  { letter: "و", nameAr: "واو", exampleAr: "وردة", exampleEn: "Rose", artId: "flower", soundTipAr: "وَ — وردة ملونة", accentHex: "#EC4899", forms: { isolated: "و", start: "و", middle: "ـو", end: "ـو" }, vowels: { fatha: "وَ", damma: "وُ", kasra: "وِ" } },
  { letter: "ي", nameAr: "ياء", exampleAr: "يد", exampleEn: "Hand", artId: "hand", soundTipAr: "يَ — يد نظيفة", accentHex: "#0D9488", forms: { isolated: "ي", start: "يـ", middle: "ـيـ", end: "ـي" }, vowels: { fatha: "يَ", damma: "يُ", kasra: "يِ" } },
];

export const ENGLISH_ALPHABET: EnglishLetterItem[] = [
  { upper: "A", lower: "a", phoneticAr: "/eɪ/ · ah", exampleEn: "Apple", exampleAr: "تفاحة", artId: "apple", accentHex: "#DC2626", exampleSentenceEn: "A is for red apple.", exampleSentenceAr: "حرف A لتفاحة حمراء." },
  { upper: "B", lower: "b", phoneticAr: "/b/", exampleEn: "Ball", exampleAr: "كرة", artId: "ball", accentHex: "#EF4444", exampleSentenceEn: "B is for big ball.", exampleSentenceAr: "حرف B لكرة كبيرة." },
  { upper: "C", lower: "c", phoneticAr: "/k/ · /s/", exampleEn: "Cat", exampleAr: "قطة", artId: "cat", accentHex: "#F59E0B", exampleSentenceEn: "C is for cute cat.", exampleSentenceAr: "حرف C لقطة لطيفة." },
  { upper: "D", lower: "d", phoneticAr: "/d/", exampleEn: "Dog", exampleAr: "كلب", artId: "dog", accentHex: "#EA580C", exampleSentenceEn: "D is for happy dog.", exampleSentenceAr: "حرف D لكلب سعيد." },
  { upper: "E", lower: "e", phoneticAr: "/iː/ · eh", exampleEn: "Elephant", exampleAr: "فيل", artId: "elephant", accentHex: "#6366F1", exampleSentenceEn: "E is for big elephant.", exampleSentenceAr: "حرف E لفيل كبير." },
  { upper: "F", lower: "f", phoneticAr: "/f/", exampleEn: "Fish", exampleAr: "سمكة", artId: "fish", accentHex: "#0891B2", exampleSentenceEn: "F is for fast fish.", exampleSentenceAr: "حرف F لسمكة سريعة." },
  { upper: "G", lower: "g", phoneticAr: "/ɡ/ · /dʒ/", exampleEn: "Girl", exampleAr: "بنت", artId: "girl", accentHex: "#EC4899", exampleSentenceEn: "G is for good girl.", exampleSentenceAr: "حرف G لبنت لطيفة." },
  { upper: "H", lower: "h", phoneticAr: "/h/", exampleEn: "House", exampleAr: "بيت", artId: "house", accentHex: "#D97706", exampleSentenceEn: "H is for warm house.", exampleSentenceAr: "حرف H لبيت دافئ." },
  { upper: "I", lower: "i", phoneticAr: "/aɪ/ · ih", exampleEn: "Igloo", exampleAr: "بيت ثلجي", artId: "cloud", accentHex: "#0284C7", exampleSentenceEn: "I is for icy igloo.", exampleSentenceAr: "حرف I لبيت ثلجي." },
  { upper: "J", lower: "j", phoneticAr: "/dʒ/", exampleEn: "Juice", exampleAr: "عصير", artId: "orange", accentHex: "#EA580C", exampleSentenceEn: "J is for sweet juice.", exampleSentenceAr: "حرف J لعصير حلو." },
  { upper: "K", lower: "k", phoneticAr: "/k/", exampleEn: "Kite", exampleAr: "طائرة ورقية", artId: "rainbow", accentHex: "#8B5CF6", exampleSentenceEn: "K is for flying kite.", exampleSentenceAr: "حرف K لطائرة ورقية." },
  { upper: "L", lower: "l", phoneticAr: "/l/", exampleEn: "Lion", exampleAr: "أسد", artId: "lion", accentHex: "#D97706", exampleSentenceEn: "L is for brave lion.", exampleSentenceAr: "حرف L لأسد شجاع." },
  { upper: "M", lower: "m", phoneticAr: "/m/", exampleEn: "Moon", exampleAr: "قمر", artId: "moon", accentHex: "#4F46E5", exampleSentenceEn: "M is for bright moon.", exampleSentenceAr: "حرف M لقمر مضيء." },
  { upper: "N", lower: "n", phoneticAr: "/n/", exampleEn: "Nose", exampleAr: "أنف", artId: "nose", accentHex: "#E11D48", exampleSentenceEn: "N is for little nose.", exampleSentenceAr: "حرف N لأنف صغير." },
  { upper: "O", lower: "o", phoneticAr: "/oʊ/ · aw", exampleEn: "Orange", exampleAr: "برتقالة", artId: "orange", accentHex: "#F97316", exampleSentenceEn: "O is for round orange.", exampleSentenceAr: "حرف O لبرتقالة." },
  { upper: "P", lower: "p", phoneticAr: "/p/", exampleEn: "Papa", exampleAr: "بابا", artId: "papa", accentHex: "#2563EB", exampleSentenceEn: "P is for kind Papa.", exampleSentenceAr: "حرف P لبابا الحنون." },
  { upper: "Q", lower: "q", phoneticAr: "/kw/", exampleEn: "Queen", exampleAr: "ملكة", artId: "star", accentHex: "#CA8A04", exampleSentenceEn: "Q is for wise queen.", exampleSentenceAr: "حرف Q لملكة حكيمة." },
  { upper: "R", lower: "r", phoneticAr: "/r/", exampleEn: "Rabbit", exampleAr: "أرنب", artId: "rabbit", accentHex: "#EC4899", exampleSentenceEn: "R is for soft rabbit.", exampleSentenceAr: "حرف R لأرنب ناعم." },
  { upper: "S", lower: "s", phoneticAr: "/s/", exampleEn: "Sun", exampleAr: "شمس", artId: "sun", accentHex: "#F59E0B", exampleSentenceEn: "S is for sunny sky.", exampleSentenceAr: "حرف S لشمس مشرقة." },
  { upper: "T", lower: "t", phoneticAr: "/t/", exampleEn: "Train", exampleAr: "قطار", artId: "train", accentHex: "#2563EB", exampleSentenceEn: "T is for long train.", exampleSentenceAr: "حرف T لقطار طويل." },
  { upper: "U", lower: "u", phoneticAr: "/juː/ · uh", exampleEn: "Umbrella", exampleAr: "مظلة", artId: "rainbow", accentHex: "#0EA5E9", exampleSentenceEn: "U is for rain umbrella.", exampleSentenceAr: "حرف U لمظلة المطر." },
  { upper: "V", lower: "v", phoneticAr: "/v/", exampleEn: "Van", exampleAr: "حافلة صغيرة", artId: "bus", accentHex: "#EAB308", exampleSentenceEn: "V is for blue van.", exampleSentenceAr: "حرف V لحافلة صغيرة." },
  { upper: "W", lower: "w", phoneticAr: "/w/", exampleEn: "Water", exampleAr: "ماء", artId: "water", accentHex: "#0284C7", exampleSentenceEn: "W is for clean water.", exampleSentenceAr: "حرف W لماء نقي." },
  { upper: "X", lower: "x", phoneticAr: "/ks/", exampleEn: "Xylophone", exampleAr: "إكسيليفون", artId: "star", accentHex: "#8B5CF6", exampleSentenceEn: "X is for fun xylophone.", exampleSentenceAr: "حرف X لآلة الإكسيليفون." },
  { upper: "Y", lower: "y", phoneticAr: "/j/", exampleEn: "Yellow", exampleAr: "أصفر", artId: "banana", accentHex: "#EAB308", exampleSentenceEn: "Y is for yellow banana.", exampleSentenceAr: "حرف Y لموزة صفراء." },
  { upper: "Z", lower: "z", phoneticAr: "/z/", exampleEn: "Zebra", exampleAr: "حمار وحشي", artId: "sheep", accentHex: "#059669", exampleSentenceEn: "Z is for striped zebra.", exampleSentenceAr: "حرف Z لحمار وحشي." },
];

export const KID_NUMBERS: KidNumberItem[] = [
  { num: 1, wordAr: "واحد", wordEn: "One", artId: "apple", accentHex: "#DC2626" },
  { num: 2, wordAr: "اثنان", wordEn: "Two", artId: "duck", accentHex: "#0284C7" },
  { num: 3, wordAr: "ثلاثة", wordEn: "Three", artId: "star", accentHex: "#EAB308" },
  { num: 4, wordAr: "أربعة", wordEn: "Four", artId: "flower", accentHex: "#EC4899" },
  { num: 5, wordAr: "خمسة", wordEn: "Five", artId: "hand", accentHex: "#0D9488" },
  { num: 6, wordAr: "ستة", wordEn: "Six", artId: "strawberry", accentHex: "#E11D48" },
  { num: 7, wordAr: "سبعة", wordEn: "Seven", artId: "rainbow", accentHex: "#8B5CF6" },
  { num: 8, wordAr: "ثمانية", wordEn: "Eight", artId: "fish", accentHex: "#0891B2" },
  { num: 9, wordAr: "تسعة", wordEn: "Nine", artId: "butterfly", accentHex: "#A855F7" },
  { num: 10, wordAr: "عشرة", wordEn: "Ten", artId: "ball", accentHex: "#EF4444" },
  { num: 11, wordAr: "أحد عشر", wordEn: "Eleven", artId: "banana", accentHex: "#CA8A04" },
  { num: 12, wordAr: "اثنا عشر", wordEn: "Twelve", artId: "car", accentHex: "#2563EB" },
  { num: 13, wordAr: "ثلاثة عشر", wordEn: "Thirteen", artId: "bird", accentHex: "#0EA5E9" },
  { num: 14, wordAr: "أربعة عشر", wordEn: "Fourteen", artId: "tree", accentHex: "#16A34A" },
  { num: 15, wordAr: "خمسة عشر", wordEn: "Fifteen", artId: "orange", accentHex: "#EA580C" },
  { num: 16, wordAr: "ستة عشر", wordEn: "Sixteen", artId: "cat", accentHex: "#F59E0B" },
  { num: 17, wordAr: "سبعة عشر", wordEn: "Seventeen", artId: "rabbit", accentHex: "#EC4899" },
  { num: 18, wordAr: "ثمانية عشر", wordEn: "Eighteen", artId: "moon", accentHex: "#4F46E5" },
  { num: 19, wordAr: "تسعة عشر", wordEn: "Nineteen", artId: "sun", accentHex: "#D97706" },
  { num: 20, wordAr: "عشرون", wordEn: "Twenty", artId: "star", accentHex: "#059669" },
  { num: 21, wordAr: "واحد وعشرون", wordEn: "Twenty-one", artId: "apple", accentHex: "#DC2626" },
  { num: 22, wordAr: "اثنان وعشرون", wordEn: "Twenty-two", artId: "duck", accentHex: "#0284C7" },
  { num: 23, wordAr: "ثلاثة وعشرون", wordEn: "Twenty-three", artId: "flower", accentHex: "#EC4899" },
  { num: 24, wordAr: "أربعة وعشرون", wordEn: "Twenty-four", artId: "butterfly", accentHex: "#A855F7" },
  { num: 25, wordAr: "خمسة وعشرون", wordEn: "Twenty-five", artId: "ball", accentHex: "#EF4444" },
  { num: 26, wordAr: "ستة وعشرون", wordEn: "Twenty-six", artId: "fish", accentHex: "#0891B2" },
  { num: 27, wordAr: "سبعة وعشرون", wordEn: "Twenty-seven", artId: "bird", accentHex: "#0EA5E9" },
  { num: 28, wordAr: "ثمانية وعشرون", wordEn: "Twenty-eight", artId: "carrot", accentHex: "#F97316" },
  { num: 29, wordAr: "تسعة وعشرون", wordEn: "Twenty-nine", artId: "lemon", accentHex: "#CA8A04" },
  { num: 30, wordAr: "ثلاثون", wordEn: "Thirty", artId: "star", accentHex: "#9E6E46" },
  { num: 40, wordAr: "أربعون", wordEn: "Forty", artId: "sun", accentHex: "#D97706" },
  { num: 50, wordAr: "خمسون", wordEn: "Fifty", artId: "tree", accentHex: "#16A34A" },
  { num: 60, wordAr: "ستون", wordEn: "Sixty", artId: "rocket", accentHex: "#4F46E5" },
  { num: 70, wordAr: "سبعون", wordEn: "Seventy", artId: "rainbow", accentHex: "#8B5CF6" },
  { num: 80, wordAr: "ثمانون", wordEn: "Eighty", artId: "cloud", accentHex: "#64748B" },
  { num: 90, wordAr: "تسعون", wordEn: "Ninety", artId: "moon", accentHex: "#4A3222" },
  { num: 100, wordAr: "مئة", wordEn: "One hundred", artId: "heart", accentHex: "#3B2518" },
];

export const KID_COLORS: KidColorItem[] = [
  { id: "red", nameAr: "أحمر", nameEn: "Red", hex: "#EF4444", exampleAr: "مثل التفاحة", artId: "apple" },
  { id: "blue", nameAr: "أزرق", nameEn: "Blue", hex: "#2563EB", exampleAr: "مثل الماء والسماء", artId: "water" },
  { id: "yellow", nameAr: "أصفر", nameEn: "Yellow", hex: "#EAB308", exampleAr: "مثل الشمس والموزة", artId: "sun" },
  { id: "green", nameAr: "أخضر", nameEn: "Green", hex: "#16A34A", exampleAr: "مثل الشجرة والضفدع", artId: "tree" },
  { id: "orange", nameAr: "برتقالي", nameEn: "Orange", hex: "#F97316", exampleAr: "مثل البرتقالة", artId: "orange" },
  { id: "pink", nameAr: "وردي", nameEn: "Pink", hex: "#EC4899", exampleAr: "مثل الزهرة", artId: "flower" },
  { id: "purple", nameAr: "بنفسجي", nameEn: "Purple", hex: "#8B5CF6", exampleAr: "مثل الفراشة", artId: "butterfly" },
  { id: "brown", nameAr: "بني", nameEn: "Brown", hex: "#7A4F2E", exampleAr: "مثل الدبدوب والقهوة", artId: "teddy" },
  { id: "sky", nameAr: "سماوي", nameEn: "Sky Blue", hex: "#38BDF8", exampleAr: "مثل العصفور والسماء", artId: "bird" },
  { id: "black", nameAr: "أسود", nameEn: "Black", hex: "#1F2937", exampleAr: "مثل ليل السماء الهادئ", artId: "moon" },
  { id: "white", nameAr: "أبيض", nameEn: "White", hex: "#FAF6EE", exampleAr: "مثل الغيمة والحليب", artId: "milk" },
  { id: "gray", nameAr: "رمادي", nameEn: "Gray", hex: "#94A3B8", exampleAr: "مثل الفيل الكبير", artId: "elephant" },
];

export const KID_SHAPES: KidShapeItem[] = [
  { id: "circle", nameAr: "دائرة", nameEn: "Circle", sidesHintAr: "مستديرة بدون زوايا مثل الكرة والشمس", hex: "#EF4444" },
  { id: "square", nameAr: "مربع", nameEn: "Square", sidesHintAr: "أربعة أضلاع متساوية مثل المكعب", hex: "#2563EB" },
  { id: "triangle", nameAr: "مثلث", nameEn: "Triangle", sidesHintAr: "ثلاثة أضلاع مثل سقف البيت", hex: "#16A34A" },
  { id: "star", nameAr: "نجمة", nameEn: "Star", sidesHintAr: "خمسة رؤوس لامعة في السماء", hex: "#EAB308" },
  { id: "heart", nameAr: "قلب", nameEn: "Heart", sidesHintAr: "شكل الحب لماما وبابا", hex: "#EC4899" },
  { id: "rectangle", nameAr: "مستطيل", nameEn: "Rectangle", sidesHintAr: "ضلعان طويلان وضلعان قصيران مثل الكتاب", hex: "#8B5CF6" },
];

export const KID_DAILY_PHRASES: KidDailyPhrase[] = [
  { id: "p-want-water", group: "needs", groupLabelAr: "الاحتياجات", phraseAr: "أريد أن أشرب ماء", phraseEn: "I want to drink water", situationAr: "عندما أشعر بالعطش", artId: "water" },
  { id: "p-hungry", group: "needs", groupLabelAr: "الاحتياجات", phraseAr: "أنا جائع، أريد أن آكل", phraseEn: "I am hungry, I want to eat", situationAr: "وقت الغداء أو الفطور", artId: "apple" },
  { id: "p-sleepy", group: "needs", groupLabelAr: "الاحتياجات", phraseAr: "أنا نعسان، أريد أن أنام", phraseEn: "I am sleepy, I want to sleep", situationAr: "قبل النوم ليلاً", artId: "bed" },
  { id: "p-play", group: "needs", groupLabelAr: "الاحتياجات", phraseAr: "هيا نلعب معاً بالكرة", phraseEn: "Let's play ball together", situationAr: "عندما أريد اللعب", artId: "ball" },
  { id: "p-help", group: "needs", groupLabelAr: "الاحتياجات", phraseAr: "هل يمكنك مساعدتي؟", phraseEn: "Can you help me?", situationAr: "عندما أحتاج مساعدة", artId: "hand" },
  { id: "p-bathroom", group: "needs", groupLabelAr: "الاحتياجات", phraseAr: "أريد الذهاب إلى الحمام", phraseEn: "I need to go to the bathroom", situationAr: "عندما أحتاج الحمام", artId: "house" },
  { id: "p-happy", group: "feelings", groupLabelAr: "المشاعر", phraseAr: "أنا سعيد جداً اليوم", phraseEn: "I am very happy today", situationAr: "عندما أفرح وأبتسم", artId: "smile" },
  { id: "p-love-mama", group: "feelings", groupLabelAr: "المشاعر", phraseAr: "أحبك كثيراً يا ماما", phraseEn: "I love you so much, Mama", situationAr: "عندما أحضن ماما", artId: "mama" },
  { id: "p-love-papa", group: "feelings", groupLabelAr: "المشاعر", phraseAr: "أحبك يا بابا البطل", phraseEn: "I love you, Papa", situationAr: "عندما ألعب مع بابا", artId: "papa" },
  { id: "p-proud", group: "feelings", groupLabelAr: "المشاعر", phraseAr: "أنا فخور بنفسي", phraseEn: "I am proud of myself", situationAr: "عندما أنجح في التعلّم", artId: "star" },
  { id: "p-please", group: "manners", groupLabelAr: "الكلمات اللطيفة", phraseAr: "من فضلك أعطني الكتاب", phraseEn: "Please give me the book", situationAr: "عندما أطلب شيئاً بأدب", artId: "book" },
  { id: "p-thankyou", group: "manners", groupLabelAr: "الكلمات اللطيفة", phraseAr: "شكراً لك جزيلاً", phraseEn: "Thank you very much", situationAr: "عندما يساعدني أحد", artId: "star" },
  { id: "p-sorry", group: "manners", groupLabelAr: "الكلمات اللطيفة", phraseAr: "أنا آسف، لم أقصد", phraseEn: "I am sorry", situationAr: "إذا أخطأت أعتذر بلطف", artId: "heart" },
  { id: "p-excuseme", group: "manners", groupLabelAr: "الكلمات اللطيفة", phraseAr: "لو سمحت، هل أستطيع المرور؟", phraseEn: "Excuse me, may I pass?", situationAr: "عند المرور بأدب", artId: "smile" },
  { id: "p-share", group: "manners", groupLabelAr: "الكلمات اللطيفة", phraseAr: "دعنا نتشارك اللعب", phraseEn: "Let's share the toys", situationAr: "مع أخي أو صديقي", artId: "teddy" },
  { id: "p-goodmorning", group: "routine", groupLabelAr: "الروتين اليومي", phraseAr: "صباح الخير جميعاً", phraseEn: "Good morning everyone", situationAr: "عند الاستيقاظ صباحاً", artId: "sun" },
  { id: "p-washhands", group: "routine", groupLabelAr: "الروتين اليومي", phraseAr: "أغسل يديّ بالماء والصابون", phraseEn: "I wash my hands with water", situationAr: "قبل الأكل وبعد اللعب", artId: "water" },
  { id: "p-readbook", group: "routine", groupLabelAr: "الروتين اليومي", phraseAr: "حان وقت قراءة القصة", phraseEn: "It is story time", situationAr: "في المساء مع ماما وبابا", artId: "book" },
  { id: "p-goodbye", group: "routine", groupLabelAr: "الروتين اليومي", phraseAr: "إلى اللقاء يا صديقي", phraseEn: "Goodbye my friend", situationAr: "عند الوداع", artId: "hand" },
  { id: "p-goodnight", group: "routine", groupLabelAr: "الروتين اليومي", phraseAr: "تصبحون على خير", phraseEn: "Good night", situationAr: "عند النوم تحت الغطاء", artId: "moon" },
];

export const SENTENCE_SUBJECTS: SentenceBuilderPart[] = [
  { id: "s-i", labelAr: "أنا", labelEn: "I", artId: "baby", role: "subject" },
  { id: "s-mama", labelAr: "ماما", labelEn: "Mama", artId: "mama", role: "subject" },
  { id: "s-papa", labelAr: "بابا", labelEn: "Papa", artId: "papa", role: "subject" },
  { id: "s-cat", labelAr: "القطة", labelEn: "The cat", artId: "cat", role: "subject" },
  { id: "s-boy", labelAr: "الولد", labelEn: "The boy", artId: "boy", role: "subject" },
  { id: "s-girl", labelAr: "البنت", labelEn: "The girl", artId: "girl", role: "subject" },
];

export const SENTENCE_VERBS: SentenceBuilderPart[] = [
  { id: "v-want", labelAr: "أريد", labelEn: "want", artId: "hand", role: "verb" },
  { id: "v-love", labelAr: "أحب", labelEn: "love", artId: "heart", role: "verb" },
  { id: "v-see", labelAr: "أرى", labelEn: "see", artId: "eyes", role: "verb" },
  { id: "v-drink", labelAr: "أشرب", labelEn: "drink", artId: "water", role: "verb" },
  { id: "v-eat", labelAr: "آكل", labelEn: "eat", artId: "apple", role: "verb" },
  { id: "v-read", labelAr: "أقرأ", labelEn: "read", artId: "book", role: "verb" },
];

export const SENTENCE_OBJECTS: SentenceBuilderPart[] = [
  { id: "o-apple", labelAr: "تفاحة", labelEn: "an apple", artId: "apple", role: "object" },
  { id: "o-banana", labelAr: "موزة", labelEn: "a banana", artId: "banana", role: "object" },
  { id: "o-milk", labelAr: "الحليب", labelEn: "milk", artId: "milk", role: "object" },
  { id: "o-water", labelAr: "الماء", labelEn: "water", artId: "water", role: "object" },
  { id: "o-bread", labelAr: "الخبز", labelEn: "bread", artId: "bread", role: "object" },
  { id: "o-ball", labelAr: "الكرة", labelEn: "the ball", artId: "ball", role: "object" },
  { id: "o-book", labelAr: "الكتاب", labelEn: "the book", artId: "book", role: "object" },
  { id: "o-sun", labelAr: "الشمس", labelEn: "the sun", artId: "sun", role: "object" },
  { id: "o-moon", labelAr: "القمر", labelEn: "the moon", artId: "moon", role: "object" },
  { id: "o-flower", labelAr: "الزهرة", labelEn: "the flower", artId: "flower", role: "object" },
  { id: "o-rabbit", labelAr: "الأرنب", labelEn: "the rabbit", artId: "rabbit", role: "object" },
  { id: "o-star", labelAr: "النجمة", labelEn: "the star", artId: "star", role: "object" },
];

export const EXPLORE_SCENES: InteractiveScene[] = [
  {
    id: "farm",
    titleAr: "المزرعة السعيدة",
    subtitleAr: "المس أي حيوان أو شجرة داخل الرسمة لتسمع صوته واسمه",
    imageSrc: assetUrl("/src/assets/images/kids_scene_farm_1796395895682.jpg"),
    imageAlt: "رسمة المزرعة السعيدة مع بقرة وخروف وبطة وشجرة تفاح وشمس",
    hotspots: [
      { id: "f-sun", xPct: 24, yPct: 14, wordAr: "شمس", wordEn: "Sun", soundHintAr: "شمس مشرقة", artId: "sun", soundEffect: "bell" },
      { id: "f-cow", xPct: 21, yPct: 58, wordAr: "بقرة", wordEn: "Cow", soundHintAr: "مـووو", artId: "cow", soundEffect: "cow" },
      { id: "f-sheep", xPct: 50, yPct: 54, wordAr: "خروف", wordEn: "Sheep", soundHintAr: "ماع ماع", artId: "sheep", soundEffect: "sheep" },
      { id: "f-duck", xPct: 79, yPct: 75, wordAr: "بطة", wordEn: "Duck", soundHintAr: "واك واك", artId: "duck", soundEffect: "duck" },
      { id: "f-apple", xPct: 82, yPct: 26, wordAr: "شجرة تفاح", wordEn: "Apple Tree", soundHintAr: "تفاحة حمراء", artId: "apple", soundEffect: "pop" },
      { id: "f-barn", xPct: 52, yPct: 27, wordAr: "حظيرة", wordEn: "Barn", soundHintAr: "بيت الحيوانات", artId: "house", soundEffect: "pop" },
    ],
  },
  {
    id: "home",
    titleAr: "غرفة اللعب والبيت",
    subtitleAr: "اضغط على القطار أو الدبدوب أو الفواكه داخل الغرفة",
    imageSrc: assetUrl("/src/assets/images/kids_scene_home_1796395896444.jpg"),
    imageAlt: "غرفة لعب دافئة فيها طفلة وقطار خشبي ودبدوب وتفاحة وموزة",
    hotspots: [
      { id: "h-girl", xPct: 28, yPct: 56, wordAr: "بنت", wordEn: "Girl", soundHintAr: "تلعب بمرح", artId: "girl", soundEffect: "pop" },
      { id: "h-train", xPct: 33, yPct: 79, wordAr: "قطار", wordEn: "Train", soundHintAr: "توت توت", artId: "train", soundEffect: "train" },
      { id: "h-teddy", xPct: 62, yPct: 74, wordAr: "دبدوب", wordEn: "Teddy Bear", soundHintAr: "دبدوب ناعم", artId: "teddy", soundEffect: "pop" },
      { id: "h-apple", xPct: 85, yPct: 75, wordAr: "تفاحة وموزة", wordEn: "Apple & Banana", soundHintAr: "فواكه لذيذة", artId: "apple", soundEffect: "pop" },
      { id: "h-books", xPct: 91, yPct: 31, wordAr: "كتب", wordEn: "Books", soundHintAr: "قصص وحروف", artId: "book", soundEffect: "bell" },
    ],
  },
  {
    id: "park",
    titleAr: "الحديقة والشارع",
    subtitleAr: "اكتشف الحافلة الصفراء والسيارة والكلب والبالونات",
    imageSrc: assetUrl("/src/assets/images/kids_scene_park_1796395895982.jpg"),
    imageAlt: "حديقة مشمسة فيها حافلة مدرسية صفراء وسيارة حمراء وكلب وبالونات ملونة",
    hotspots: [
      { id: "p-bus", xPct: 35, yPct: 51, wordAr: "حافلة", wordEn: "School Bus", soundHintAr: "بيب بيب", artId: "bus", soundEffect: "bus" },
      { id: "p-car", xPct: 61, yPct: 47, wordAr: "سيارة", wordEn: "Car", soundHintAr: "بيب بيب", artId: "car", soundEffect: "car" },
      { id: "p-dog", xPct: 30, yPct: 80, wordAr: "كلب", wordEn: "Dog", soundHintAr: "هوهو هوهو", artId: "dog", soundEffect: "dog" },
      { id: "p-ball", xPct: 47, yPct: 88, wordAr: "كرة", wordEn: "Ball", soundHintAr: "كرة حمراء", artId: "ball", soundEffect: "pop" },
      { id: "p-sun", xPct: 70, yPct: 19, wordAr: "شمس", wordEn: "Sun", soundHintAr: "شمس دافئة", artId: "sun", soundEffect: "bell" },
      { id: "p-balloons", xPct: 72, yPct: 48, wordAr: "بالونات", wordEn: "Balloons", soundHintAr: "ألوان جميلة", artId: "rainbow", soundEffect: "pop" },
    ],
  },
];

export const KID_STORIES: KidStory[] = [
  {
    id: "story-moon",
    titleAr: "الأرنب والقمر المبتسم",
    titleEn: "The Bunny & The Smiling Moon",
    ageLabel: "١.٥ – ٥ سنوات",
    coverSrc: assetUrl("/src/assets/images/kids_story_moon_1796395896418.jpg"),
    summaryAr: "قصة دافئة قبل النوم لتعلّم كلمات الليل والقمر والهدوء.",
    pages: [
      {
        imageSrc: assetUrl("/src/assets/images/kids_story_moon_1796395896418.jpg"),
        textAr: "حلّ الليل وارتدى الأرنب الصغير بيجامة النجوم الزرقاء ونام في سريره الدافئ.",
        textEn: "Night came, and the little bunny put on starry pajamas in his warm bed.",
        focusWordAr: "سرير",
        focusWordEn: "Bed",
        artId: "bed",
      },
      {
        imageSrc: assetUrl("/src/assets/images/kids_story_moon_1796395896418.jpg"),
        textAr: "نظر الأرنب من النافذة فرأى القمر الذهبي يبتسم له وسط النجوم اللامعة.",
        textEn: "The bunny looked out the window and saw the golden moon smiling among the stars.",
        focusWordAr: "قمر",
        focusWordEn: "Moon",
        artId: "moon",
      },
      {
        imageSrc: assetUrl("/src/assets/images/kids_story_moon_1796395896418.jpg"),
        textAr: "رفع الأرنب يده ولوّح بلطف وقال: تصبح على خير يا قمر، وتصبحون على خير يا نجوم!",
        textEn: "The bunny waved gently and said: Good night Moon, and good night Stars!",
        focusWordAr: "تصبح على خير",
        focusWordEn: "Good night",
        artId: "star",
      },
    ],
    quizQuestionAr: "ماذا رأى الأرنب يبتسم من النافذة؟",
    quizOptions: [
      { labelAr: "القمر والنجوم", artId: "moon", correct: true },
      { labelAr: "حافلة صفراء", artId: "bus", correct: false },
      { labelAr: "سمكة", artId: "fish", correct: false },
    ],
  },
  {
    id: "story-picnic",
    titleAr: "نزهة الثعلب والعصفور",
    titleEn: "The Fox & Bird Picnic",
    ageLabel: "٢ – ٥ سنوات",
    coverSrc: assetUrl("/src/assets/images/kids_story_sharing_1796395896107.jpg"),
    summaryAr: "قصة لطيفة عن المشاركة والطعام الصحي وألوان قوس المطر.",
    pages: [
      {
        imageSrc: assetUrl("/src/assets/images/kids_story_sharing_1796395896107.jpg"),
        textAr: "في يوم مشمس جميل، خرج الثعلب الصغير مع صديقه العصفور الأزرق في نزهة إلى المرج.",
        textEn: "On a sunny day, the little fox and the blue bird went on a picnic.",
        focusWordAr: "عصفور",
        focusWordEn: "Bird",
        artId: "bird",
      },
      {
        imageSrc: assetUrl("/src/assets/images/kids_story_sharing_1796395896107.jpg"),
        textAr: "أحضر الصديقان سلة فيها تفاح أحمر وموز أصفر وزجاجة حليب طازج.",
        textEn: "They brought a basket with red apples, yellow bananas, and fresh milk.",
        focusWordAr: "تفاحة",
        focusWordEn: "Apple",
        artId: "apple",
      },
      {
        imageSrc: assetUrl("/src/assets/images/kids_story_sharing_1796395896107.jpg"),
        textAr: "نظر الثعلب إلى السماء فرأى قوس المطر الملوّن، وقال للعصفور: شكراً على هذه النزهة الرائعة!",
        textEn: "They looked up at the colorful rainbow and said: Thank you for a wonderful picnic!",
        focusWordAr: "قوس المطر",
        focusWordEn: "Rainbow",
        artId: "rainbow",
      },
    ],
    quizQuestionAr: "ماذا كان في سلة النزهة مع الثعلب والعصفور؟",
    quizOptions: [
      { labelAr: "تفاح وموز وحليب", artId: "banana", correct: true },
      { labelAr: "قطار ودمية", artId: "train", correct: false },
      { labelAr: "سرير ووسادة", artId: "bed", correct: false },
    ],
  },
  {
    id: "story-farm",
    titleAr: "صباح الخير في المزرعة",
    titleEn: "Good Morning on the Farm",
    ageLabel: "١ – ٤ سنوات",
    coverSrc: assetUrl("/src/assets/images/kids_scene_farm_1796395895682.jpg"),
    summaryAr: "نتعرف فيها على أصوات الحيوانات والتحية الصباحية.",
    pages: [
      {
        imageSrc: assetUrl("/src/assets/images/kids_scene_farm_1796395895682.jpg"),
        textAr: "أشرقت الشمس الدافئة في الصباح، وقالت البقرة بصوت سعيد: مووو! صباح الخير!",
        textEn: "The warm sun came up, and the happy cow said: Moo! Good morning!",
        focusWordAr: "بقرة",
        focusWordEn: "Cow",
        artId: "cow",
      },
      {
        imageSrc: assetUrl("/src/assets/images/kids_scene_farm_1796395895682.jpg"),
        textAr: "وفي البحيرة الصغيرة سبحت البطة الصفراء وقالت: واك واك! الماء بارد ومنعش!",
        textEn: "In the pond, the yellow duck swam and said: Quack quack! The water is fresh!",
        focusWordAr: "بطة",
        focusWordEn: "Duck",
        artId: "duck",
      },
      {
        imageSrc: assetUrl("/src/assets/images/kids_scene_farm_1796395895682.jpg"),
        textAr: "ركض الخروف الأبيض نحو شجرة التفاح وقال: أريد تفاحة حمراء لذيذة، من فضلك!",
        textEn: "The white sheep ran to the apple tree and said: A red apple, please!",
        focusWordAr: "خروف",
        focusWordEn: "Sheep",
        artId: "sheep",
      },
    ],
    quizQuestionAr: "أين كانت البطة الصفراء تسبح؟",
    quizOptions: [
      { labelAr: "في الماء", artId: "duck", correct: true },
      { labelAr: "فوق الطائرة", artId: "airplane", correct: false },
      { labelAr: "تحت السرير", artId: "bed", correct: false },
    ],
  },
  {
    id: "story-park",
    titleAr: "رحلة إلى الحديقة",
    titleEn: "A Trip to the Park",
    ageLabel: "٢.٥ – ٥ سنوات",
    coverSrc: assetUrl("/src/assets/images/kids_scene_park_1796395895982.jpg"),
    summaryAr: "تعلّم المحادثة واللعب الجماعي ومشاركة الكرة.",
    pages: [
      {
        imageSrc: assetUrl("/src/assets/images/kids_scene_park_1796395895982.jpg"),
        textAr: "وصلت الحافلة الصفراء إلى الحديقة، ونزل الأطفال وهم يبتسمون ويقولون: أهلاً!",
        textEn: "The yellow bus arrived at the park, and the children smiled and said: Hello!",
        focusWordAr: "حافلة",
        focusWordEn: "Bus",
        artId: "bus",
      },
      {
        imageSrc: assetUrl("/src/assets/images/kids_scene_park_1796395895982.jpg"),
        textAr: "جاء الكلب الذهبي يركض نحو الكرة الحمراء ويقول: هوهو! هيا نلعب معاً!",
        textEn: "The golden dog ran to the red ball: Woof! Let's play together!",
        focusWordAr: "كلب",
        focusWordEn: "Dog",
        artId: "dog",
      },
      {
        imageSrc: assetUrl("/src/assets/images/kids_scene_park_1796395895982.jpg"),
        textAr: "حملت البنات البالونات الملونة، وقلن للجميع: ما أجمل اللعب والمشاركة!",
        textEn: "The girls held colorful balloons and said: Sharing and playing together is fun!",
        focusWordAr: "كرة",
        focusWordEn: "Ball",
        artId: "ball",
      },
    ],
    quizQuestionAr: "ما لون الحافلة التي وصلت إلى الحديقة؟",
    quizOptions: [
      { labelAr: "صفراء", artId: "bus", correct: true },
      { labelAr: "سوداء", artId: "moon", correct: false },
      { labelAr: "خضراء", artId: "frog", correct: false },
    ],
  },
];

export const DAILY_DIALOGUE_SCENARIOS: DailyDialogueScenario[] = [
  {
    id: "dlg-morning",
    titleAr: "الصباح والاستيقاظ",
    niPromptAr: "صباح الخير يا بطل! الشمس أشرقت الآن. ماذا نقول لماما وبابا عندما نستيقظ؟",
    niPromptEn: "Good morning! The sun is up. What do we say when we wake up?",
    artId: "sun",
    childReplies: [
      { textAr: "صباح الخير ماما وبابا!", textEn: "Good morning Mama and Papa!", niReactionAr: "رائع! نطق جميل ومهذب جداً!" },
      { textAr: "أريد أن أشرب حليب من فضلك", textEn: "I want milk, please", niReactionAr: "أحسنت! استخدمت كلمة من فضلك اللطيفة!" },
      { textAr: "أنا سعيد اليوم!", textEn: "I am happy today!", niReactionAr: "ما أجمل ابتسامتك! يوم سعيد ومليء باللعب!" },
    ],
  },
  {
    id: "dlg-snack",
    titleAr: "طلب الطعام بأدب",
    niPromptAr: "أرى أنك جائع أو عطشان! كيف تطلب التفاحة أو الماء بطريقة طبيعية وجميلة؟",
    niPromptEn: "Are you hungry or thirsty? How do you ask nicely?",
    artId: "apple",
    childReplies: [
      { textAr: "أريد تفاحة حمراء، من فضلك", textEn: "A red apple, please", niReactionAr: "بطل الأبطال! طلب واضح ومؤدب!" },
      { textAr: "أريد ماء بارداً، شكراً", textEn: "I want water, thank you", niReactionAr: "ممتاز! قلت شكراً وهذا يدل على ذكائك!" },
      { textAr: "هذه الموزة لذيذة جداً!", textEn: "This banana is delicious!", niReactionAr: "صحة وعافية يا بطل!" },
    ],
  },
  {
    id: "dlg-play",
    titleAr: "اللعب مع الأصدقاء",
    niPromptAr: "صديقك يحمل الكرة في الحديقة. كيف تتحدث معه لتلعبا معاً؟",
    niPromptEn: "Your friend has a ball in the park. What do you say?",
    artId: "ball",
    childReplies: [
      { textAr: "أهلاً! هيا نلعب بالكرة معاً", textEn: "Hello! Let's play ball together", niReactionAr: "يا سلام! هذه محادثة طبيعية ١٠٠٪!" },
      { textAr: "هذا دوري، شكراً لك", textEn: "It's my turn, thank you", niReactionAr: "رائع! تتكلم بثقة ولطف!" },
      { textAr: "انظر، قوس المطر في السماء!", textEn: "Look, a rainbow in the sky!", niReactionAr: "ملاحظة ذكية وجملة كاملة رائعة!" },
    ],
  },
  {
    id: "dlg-bed",
    titleAr: "وقت النوم",
    niPromptAr: "ظهر القمر والنجوم الآن وحان وقت النوم. ماذا نقول قبل أن نغمض أعيننا؟",
    niPromptEn: "The moon and stars are out. What do we say at bedtime?",
    artId: "moon",
    childReplies: [
      { textAr: "تصبحين على خير يا ماما", textEn: "Good night Mama", niReactionAr: "أحلام سعيدة يا بطل!" },
      { textAr: "أحبكم كثيراً، باي باي", textEn: "I love you, bye bye", niReactionAr: "أجمل كلمات قبل النوم!" },
      { textAr: "أين دبدوبي الصغير؟", textEn: "Where is my teddy bear?", niReactionAr: "دبدوبك بجانبك في السرير!" },
    ],
  },
];

export const SENTENCE_QUIZ_ITEMS = [
  {
    id: "sq-1",
    promptAr: "الطفل يشعر بالعطش الشديد، ماذا يقول؟",
    artId: "water",
    options: [
      { textAr: "أريد ماء من فضلك", textEn: "Water please", correct: true },
      { textAr: "تصبح على خير", textEn: "Good night", correct: false },
      { textAr: "القطار أزرق", textEn: "Blue train", correct: false },
    ],
  },
  {
    id: "sq-2",
    promptAr: "بابا أعطاك تفاحة حمراء لذيذة، ماذا تقول له؟",
    artId: "apple",
    options: [
      { textAr: "شكراً لك يا بابا", textEn: "Thank you Papa", correct: true },
      { textAr: "مياو مياو", textEn: "Meow", correct: false },
      { textAr: "أنا نعسان", textEn: "I am sleepy", correct: false },
    ],
  },
  {
    id: "sq-3",
    promptAr: "الآن وقت الصباح والشمس مشرقة، ماذا نقول؟",
    artId: "sun",
    options: [
      { textAr: "صباح الخير", textEn: "Good morning", correct: true },
      { textAr: "تصبح على خير", textEn: "Good night", correct: false },
      { textAr: "أين الحافلة؟", textEn: "Where is the bus?", correct: false },
    ],
  },
  {
    id: "sq-4",
    promptAr: "تريد أن تلعب بالكرة مع صديقك، ماذا تقول؟",
    artId: "ball",
    options: [
      { textAr: "هيا نلعب بالكرة معاً", textEn: "Let's play ball", correct: true },
      { textAr: "أشرب الحليب", textEn: "I drink milk", correct: false },
      { textAr: "أشم الزهرة", textEn: "I smell the flower", correct: false },
    ],
  },
  {
    id: "sq-5",
    promptAr: "جاء وقت النوم وظهر القمر في السماء، ماذا نقول لماما؟",
    artId: "moon",
    options: [
      { textAr: "تصبحين على خير يا ماما", textEn: "Good night Mama", correct: true },
      { textAr: "صباح الخير", textEn: "Good morning", correct: false },
      { textAr: "هوهو هوهو", textEn: "Woof woof", correct: false },
    ],
  },
];

export const XYLOPHONE_KEYS = [
  { note: "Do", labelAr: "دو", freq: 261.63, color: "#EF4444" },
  { note: "Re", labelAr: "ري", freq: 293.66, color: "#F97316" },
  { note: "Mi", labelAr: "مي", freq: 329.63, color: "#EAB308" },
  { note: "Fa", labelAr: "فا", freq: 349.23, color: "#22C55E" },
  { note: "Sol", labelAr: "صول", freq: 392.0, color: "#06B6D4" },
  { note: "La", labelAr: "لا", freq: 440.0, color: "#3B82F6" },
  { note: "Si", labelAr: "سي", freq: 493.88, color: "#8B5CF6" },
  { note: "Do+", labelAr: "دو+", freq: 523.25, color: "#EC4899" },
];
