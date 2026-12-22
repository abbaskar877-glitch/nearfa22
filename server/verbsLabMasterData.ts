export interface VerbEntry {
  v1: string;
  v2: string;
  v3: string;
  ar: string;
  example: string;
  exampleAr?: string;
  pron?: string;
  core?: boolean;
  pattern?: string;
}

export interface PatternFilterOption {
  id: string;
  label: string;
}

export type TimelineKind =
  | "repeat"
  | "now-span"
  | "past-to-now"
  | "past-point"
  | "past-span"
  | "before-past"
  | "future-point"
  | "future-span"
  | "before-future";

export interface TenseCard {
  id: string;
  group: "present" | "past" | "future" | "mood";
  nameTarget: string;
  nameAr: string;
  whenAr: string;
  signals: string;
  affirmative: string;
  negative: string;
  question: string;
  timeline?: TimelineKind;
}

export interface ConfusingPairCard {
  id: string;
  titleAr: string;
  leftTitle: string;
  leftEx: string;
  leftAr: string;
  rightTitle: string;
  rightEx: string;
  rightAr: string;
  ruleAr: string;
}

export interface TenseQuizItem {
  sentence: string;
  options: string[];
  correct: string;
  whyAr: string;
}

export interface PhrasalOrExpressionItem {
  id: string;
  verb: string;
  root: string;
  ar: string;
  cat: string;
  example: string;
  exampleAr: string;
  quizBlank: string;
}

export interface LanguageVerbsLabPayload {
  lang: string;
  langNameAr: string;
  systemTitleAr: string;
  systemSubtitleAr: string;
  tabLabels: {
    verbs: string;
    tenses: string;
    expressions: string;
  };
  columns: [string, string, string];
  drillConfig: {
    col1Label: string;
    col2Label: string;
    col3Label: string;
    col2Placeholder: string;
    col3Placeholder: string;
  };
  patternFilters: PatternFilterOption[];
  verbs: VerbEntry[];
  supportsEnglishInteractive12Tenses?: boolean;
  tenseGroups: Array<{ id: string; label: string }>;
  tenses: TenseCard[];
  confusingPairs: ConfusingPairCard[];
  tenseQuiz: TenseQuizItem[];
  expressions: PhrasalOrExpressionItem[];
  expressionRoots: Array<{ id: string; label: string }>;
}

export const ENGLISH_PATTERN_FILTERS: PatternFilterOption[] = [
  { id: "all", label: "الكل" },
  { id: "core", label: "الأهم يومياً" },
  { id: "aaa", label: "متطابقة (cut-cut-cut)" },
  { id: "ought", label: "-ought / -aught" },
  { id: "iau", label: "i → a → u" },
  { id: "ewown", label: "-ew / -own" },
  { id: "en_participle", label: "تنتهي بـ -en" },
  { id: "d_to_t", label: "d → t / -t" },
  { id: "vowel_shift", label: "تغيّر الجذر" },
  { id: "todo", label: "قيد التدريب" },
  { id: "done", label: "متقَنة ✓" },
];

/**
 * Complete standard English irregular verbs bank (~200 verbs from A to Z).
 * Covers every irregular verb learners encounter in speech, reading, exams, and work.
 */
export const ENGLISH_IRREGULAR_VERBS: VerbEntry[] = [
  { v1: "arise", v2: "arose", v3: "arisen", ar: "ينشأ / يظهر", example: "A serious problem arose during the launch.", pattern: "en_participle" },
  { v1: "awake", v2: "awoke", v3: "awoken", ar: "يستيقظ", example: "She awoke early before sunrise.", pattern: "en_participle" },
  { v1: "be", v2: "was / were", v3: "been", ar: "يكون", example: "She has been very helpful all week.", core: true, pattern: "en_participle" },
  { v1: "bear", v2: "bore", v3: "borne", ar: "يتحمّل / يلد", example: "He bore the responsibility calmly.", pattern: "vowel_shift" },
  { v1: "beat", v2: "beat", v3: "beaten", ar: "يهزم / يضرب", example: "Our team beat the defending champions.", core: true, pattern: "en_participle" },
  { v1: "become", v2: "became", v3: "become", ar: "يصبح", example: "He became fluent in less than a year.", core: true, pattern: "vowel_shift" },
  { v1: "befall", v2: "befell", v3: "befallen", ar: "يحلّ بـ / يصيب", example: "Unexpected luck befell the small village.", pattern: "en_participle" },
  { v1: "beget", v2: "begot", v3: "begotten", ar: "ينتج / يولّد", example: "Success often begets greater confidence.", pattern: "en_participle" },
  { v1: "begin", v2: "began", v3: "begun", ar: "يبدأ", example: "The meeting began right on time.", core: true, pattern: "iau" },
  { v1: "behold", v2: "beheld", v3: "beheld", ar: "يشاهد / يتأمل", example: "They beheld a breathtaking mountain view.", pattern: "vowel_shift" },
  { v1: "bend", v2: "bent", v3: "bent", ar: "يثني / ينحني", example: "He bent the wire into a hook.", pattern: "d_to_t" },
  { v1: "bereave", v2: "bereft / bereaved", v3: "bereft / bereaved", ar: "يحرم / يفقد عزيزاً", example: "The family was bereft after the loss.", pattern: "d_to_t" },
  { v1: "beseech", v2: "besought / beseeched", v3: "besought / beseeched", ar: "يتوسّل", example: "She besought him to reconsider his decision.", pattern: "ought" },
  { v1: "beset", v2: "beset", v3: "beset", ar: "يحاصر / يطوّق", example: "The project was beset by technical delays.", pattern: "aaa" },
  { v1: "bet", v2: "bet", v3: "bet", ar: "يراهن", example: "I bet she finishes the book tonight.", core: true, pattern: "aaa" },
  { v1: "bid", v2: "bid / bade", v3: "bid / bidden", ar: "يزايد / يأمر / يودّع", example: "They bid a generous amount for the painting.", pattern: "aaa" },
  { v1: "bind", v2: "bound", v3: "bound", ar: "يربط / يجلّد", example: "The agreement bound both partners equally.", pattern: "vowel_shift" },
  { v1: "bite", v2: "bit", v3: "bitten", ar: "يعضّ", example: "A mosquito bit me on the arm.", core: true, pattern: "en_participle" },
  { v1: "bleed", v2: "bled", v3: "bled", ar: "ينزف", example: "His knee bled slightly after the fall.", pattern: "vowel_shift" },
  { v1: "blow", v2: "blew", v3: "blown", ar: "يهبّ / ينفخ", example: "The wind blew hard all night.", core: true, pattern: "ewown" },
  { v1: "break", v2: "broke", v3: "broken", ar: "يكسر / يتعطل", example: "I accidentally broke my phone screen.", core: true, pattern: "en_participle" },
  { v1: "breed", v2: "bred", v3: "bred", ar: "يربّي / يتكاثر", example: "They bred Arabian horses on their farm.", pattern: "vowel_shift" },
  { v1: "bring", v2: "brought", v3: "brought", ar: "يجلب / يُحضر", example: "She brought fresh coffee for everyone.", core: true, pattern: "ought" },
  { v1: "broadcast", v2: "broadcast", v3: "broadcast", ar: "يبثّ / يذيع", example: "The channel broadcast the final match live.", pattern: "aaa" },
  { v1: "build", v2: "built", v3: "built", ar: "يبني", example: "They built a strong habit together.", core: true, pattern: "d_to_t" },
  { v1: "burn", v2: "burned / burnt", v3: "burned / burnt", ar: "يحرق / يحترق", example: "I forgot the toast and burned it.", core: true, pattern: "d_to_t" },
  { v1: "burst", v2: "burst", v3: "burst", ar: "ينفجر", example: "Everyone burst out laughing at the joke.", pattern: "aaa" },
  { v1: "buy", v2: "bought", v3: "bought", ar: "يشتري", example: "We bought the tickets last night.", core: true, pattern: "ought" },
  { v1: "cast", v2: "cast", v3: "cast", ar: "يلقي / يصبّ / يوزّع أدواراً", example: "The director cast a young actor for the lead role.", pattern: "aaa" },
  { v1: "catch", v2: "caught", v3: "caught", ar: "يمسك / يلحق بـ", example: "I barely caught the morning train.", core: true, pattern: "ought" },
  { v1: "chide", v2: "chid / chided", v3: "chidden / chided", ar: "يوبّخ بلطف", example: "She chided him for arriving late again.", pattern: "en_participle" },
  { v1: "choose", v2: "chose", v3: "chosen", ar: "يختار", example: "She chose the most practical option.", core: true, pattern: "en_participle" },
  { v1: "cleave", v2: "cleft / clove", v3: "cleft / cloven", ar: "يشقّ / يفلق", example: "The axe clove the log cleanly in two.", pattern: "vowel_shift" },
  { v1: "cling", v2: "clung", v3: "clung", ar: "يتشبّث بـ", example: "The child clung tightly to her mother's hand.", pattern: "vowel_shift" },
  { v1: "clothe", v2: "clad / clothed", v3: "clad / clothed", ar: "يكسو / يلبس", example: "The climbers were clad in thermal gear.", pattern: "vowel_shift" },
  { v1: "come", v2: "came", v3: "come", ar: "يأتي", example: "They came back earlier than expected.", core: true, pattern: "vowel_shift" },
  { v1: "cost", v2: "cost", v3: "cost", ar: "يكلّف", example: "The repair cost less than I thought.", core: true, pattern: "aaa" },
  { v1: "creep", v2: "crept", v3: "crept", ar: "يزحف / يتسلّل", example: "Fog slowly crept across the valley.", pattern: "d_to_t" },
  { v1: "cut", v2: "cut", v3: "cut", ar: "يقطع / يقص", example: "We cut our monthly expenses in half.", core: true, pattern: "aaa" },
  { v1: "deal", v2: "dealt", v3: "dealt", ar: "يتعامل مع / يوزّع", example: "She dealt with the complaint professionally.", core: true, pattern: "d_to_t" },
  { v1: "dig", v2: "dug", v3: "dug", ar: "يحفر", example: "Workers dug a trench along the road.", pattern: "vowel_shift" },
  { v1: "dive", v2: "dove / dived", v3: "dived", ar: "يغوص", example: "He dove straight into the cool pool.", pattern: "vowel_shift" },
  { v1: "do", v2: "did", v3: "done", ar: "يفعل", example: "Have you done today's practice yet?", core: true, pattern: "vowel_shift" },
  { v1: "draw", v2: "drew", v3: "drawn", ar: "يرسم / يسحب", example: "He drew a quick map on a napkin.", core: true, pattern: "ewown" },
  { v1: "dream", v2: "dreamed / dreamt", v3: "dreamed / dreamt", ar: "يحلم", example: "I dreamed about traveling to Japan.", core: true, pattern: "d_to_t" },
  { v1: "drink", v2: "drank", v3: "drunk", ar: "يشرب", example: "I drank two glasses of water after running.", core: true, pattern: "iau" },
  { v1: "drive", v2: "drove", v3: "driven", ar: "يقود", example: "She drove all the way to the coast.", core: true, pattern: "en_participle" },
  { v1: "dwell", v2: "dwelt / dwelled", v3: "dwelt / dwelled", ar: "يسكن / يقيم / يطيل التفكير", example: "Don't dwell on past mistakes.", pattern: "d_to_t" },
  { v1: "eat", v2: "ate", v3: "eaten", ar: "يأكل", example: "We ate at a quiet local restaurant.", core: true, pattern: "en_participle" },
  { v1: "fall", v2: "fell", v3: "fallen", ar: "يسقط", example: "Temperatures fell sharply overnight.", core: true, pattern: "en_participle" },
  { v1: "feed", v2: "fed", v3: "fed", ar: "يُطعم", example: "Did you feed the cat this morning?", core: true, pattern: "vowel_shift" },
  { v1: "feel", v2: "felt", v3: "felt", ar: "يشعر", example: "I felt much calmer after talking to him.", core: true, pattern: "d_to_t" },
  { v1: "fight", v2: "fought", v3: "fought", ar: "يقاتل / يكافح", example: "They fought hard to finish the project.", core: true, pattern: "ought" },
  { v1: "find", v2: "found", v3: "found", ar: "يجد", example: "Finally, I found my car keys!", core: true, pattern: "vowel_shift" },
  { v1: "flee", v2: "fled", v3: "fled", ar: "يهرب / يفرّ", example: "Birds fled the storm before sunset.", pattern: "vowel_shift" },
  { v1: "fling", v2: "flung", v3: "flung", ar: "يقذف بعنف", example: "He flung his coat onto the chair.", pattern: "vowel_shift" },
  { v1: "fly", v2: "flew", v3: "flown", ar: "يطير / يسافر جواً", example: "She has flown to London three times.", core: true, pattern: "ewown" },
  { v1: "forbid", v2: "forbade", v3: "forbidden", ar: "يمنع / يحرّم", example: "Smoking is strictly forbidden inside.", pattern: "en_participle" },
  { v1: "forecast", v2: "forecast", v3: "forecast", ar: "يتنبأ بـ (الطقس/الاقتصاد)", example: "Experts forecast steady growth this year.", pattern: "aaa" },
  { v1: "foresee", v2: "foresaw", v3: "foreseen", ar: "يتوقّع مسبقاً", example: "Nobody foresaw such rapid demand.", pattern: "en_participle" },
  { v1: "foretell", v2: "foretold", v3: "foretold", ar: "يتنبأ بالمستقبل", example: "The report foretold major shifts in the market.", pattern: "vowel_shift" },
  { v1: "forget", v2: "forgot", v3: "forgotten", ar: "ينسى", example: "I completely forgot to lock the back door.", core: true, pattern: "en_participle" },
  { v1: "forgive", v2: "forgave", v3: "forgiven", ar: "يسامح", example: "He forgave the mistake right away.", core: true, pattern: "en_participle" },
  { v1: "forsake", v2: "forsook", v3: "forsaken", ar: "يتخلى عن / يهجر", example: "He never forsook his closest friends.", pattern: "en_participle" },
  { v1: "freeze", v2: "froze", v3: "frozen", ar: "يتجمّد / يجمّد", example: "The lake froze completely in January.", core: true, pattern: "en_participle" },
  { v1: "get", v2: "got", v3: "gotten / got", ar: "يحصل / يصبح", example: "We got stuck in heavy traffic.", core: true, pattern: "en_participle" },
  { v1: "gild", v2: "gilt / gilded", v3: "gilt / gilded", ar: "يُذهّب / يطلي بالذهب", example: "Artisans gilded the dome by hand.", pattern: "d_to_t" },
  { v1: "give", v2: "gave", v3: "given", ar: "يعطي", example: "She gave a brilliant presentation.", core: true, pattern: "en_participle" },
  { v1: "go", v2: "went", v3: "gone", ar: "يذهب", example: "They went home before midnight.", core: true, pattern: "vowel_shift" },
  { v1: "grind", v2: "ground", v3: "ground", ar: "يطحن", example: "We ground fresh coffee beans every morning.", pattern: "vowel_shift" },
  { v1: "grow", v2: "grew", v3: "grown", ar: "ينمو / يكبر", example: "Our team has grown rapidly this year.", core: true, pattern: "ewown" },
  { v1: "hang", v2: "hung", v3: "hung", ar: "يعلّق", example: "She hung the painting above the sofa.", core: true, pattern: "vowel_shift" },
  { v1: "have", v2: "had", v3: "had", ar: "يملك / يتناول", example: "We had a great conversation over lunch.", core: true, pattern: "vowel_shift" },
  { v1: "hear", v2: "heard", v3: "heard", ar: "يسمع", example: "Have you heard the good news yet?", core: true, pattern: "vowel_shift" },
  { v1: "heave", v2: "hove / heaved", v3: "hove / heaved", ar: "يرفع بصعوبة / يتنهّد", example: "He heaved a sigh of relief.", pattern: "vowel_shift" },
  { v1: "hew", v2: "hewed", v3: "hewn / hewed", ar: "ينحت / يقطع الخشب", example: "The statue was hewn from solid marble.", pattern: "ewown" },
  { v1: "hide", v2: "hid", v3: "hidden", ar: "يختبئ / يخفي", example: "He hid the spare key under the mat.", core: true, pattern: "en_participle" },
  { v1: "hit", v2: "hit", v3: "hit", ar: "يضرب / يصيب", example: "The app hit one million downloads.", core: true, pattern: "aaa" },
  { v1: "hold", v2: "held", v3: "held", ar: "يمسك / يُقيم", example: "They held the conference downtown.", core: true, pattern: "vowel_shift" },
  { v1: "hurt", v2: "hurt", v3: "hurt", ar: "يؤلم / يجرح", example: "My knee hurt after the long hike.", core: true, pattern: "aaa" },
  { v1: "inlay", v2: "inlaid", v3: "inlaid", ar: "يرصّع / يطعّم", example: "The wooden box was inlaid with silver.", pattern: "vowel_shift" },
  { v1: "input", v2: "input / inputted", v3: "input / inputted", ar: "يُدخل بيانات", example: "She input the numbers into the sheet.", pattern: "aaa" },
  { v1: "inset", v2: "inset", v3: "inset", ar: "يُدرج / يرصّع", example: "A map was inset into the top corner.", pattern: "aaa" },
  { v1: "interweave", v2: "interwove", v3: "interwoven", ar: "ينسج معاً / يتشابك", example: "History and culture are closely interwoven.", pattern: "en_participle" },
  { v1: "keep", v2: "kept", v3: "kept", ar: "يحتفظ / يستمر", example: "She kept practicing every single morning.", core: true, pattern: "d_to_t" },
  { v1: "kneel", v2: "knelt / kneeled", v3: "knelt / kneeled", ar: "يركع / يجثو", example: "He knelt down to tie his shoes.", pattern: "d_to_t" },
  { v1: "knit", v2: "knit / knitted", v3: "knit / knitted", ar: "يحيك الصوف", example: "My grandmother knit a warm scarf for winter.", pattern: "aaa" },
  { v1: "know", v2: "knew", v3: "known", ar: "يعرف", example: "I knew this method would work.", core: true, pattern: "ewown" },
  { v1: "lay", v2: "laid", v3: "laid", ar: "يضع / يفرش", example: "She laid the files neatly on the desk.", pattern: "vowel_shift" },
  { v1: "lead", v2: "led", v3: "led", ar: "يقود / يؤدي إلى", example: "She led the engineering team for five years.", core: true, pattern: "vowel_shift" },
  { v1: "lean", v2: "leaned / leant", v3: "leaned / leant", ar: "يميل / يتكئ", example: "He leaned against the balcony rail.", pattern: "d_to_t" },
  { v1: "leap", v2: "leaped / leapt", v3: "leaped / leapt", ar: "يقفز", example: "The deer leaped effortlessly over the fence.", pattern: "d_to_t" },
  { v1: "learn", v2: "learned / learnt", v3: "learned / learnt", ar: "يتعلّم", example: "I learned a lot from that mistake.", core: true, pattern: "d_to_t" },
  { v1: "leave", v2: "left", v3: "left", ar: "يغادر / يترك", example: "The bus left five minutes ago.", core: true, pattern: "d_to_t" },
  { v1: "lend", v2: "lent", v3: "lent", ar: "يُقرض / يُعير", example: "Could you lend me your charger?", core: true, pattern: "d_to_t" },
  { v1: "let", v2: "let", v3: "let", ar: "يسمح / يدع", example: "She let me borrow her laptop.", core: true, pattern: "aaa" },
  { v1: "lie", v2: "lay", v3: "lain", ar: "يستلقي / يقع", example: "He lay down for a quick nap.", pattern: "vowel_shift" },
  { v1: "light", v2: "lit / lighted", v3: "lit / lighted", ar: "يُضيء / يُشعل", example: "Candles lit the entire dining room.", pattern: "vowel_shift" },
  { v1: "lose", v2: "lost", v3: "lost", ar: "يفقد / يخسر", example: "I lost track of time while reading.", core: true, pattern: "d_to_t" },
  { v1: "make", v2: "made", v3: "made", ar: "يصنع / يجعل", example: "She made a huge improvement this month.", core: true, pattern: "vowel_shift" },
  { v1: "mean", v2: "meant", v3: "meant", ar: "يعني / يقصد", example: "I never meant to offend anyone.", core: true, pattern: "d_to_t" },
  { v1: "meet", v2: "met", v3: "met", ar: "يقابل / يلتقي", example: "We met at a conference two years ago.", core: true, pattern: "vowel_shift" },
  { v1: "mislay", v2: "mislaid", v3: "mislaid", ar: "يضيع شيئاً بنسيان مكانه", example: "I've mislaid my reading glasses again.", pattern: "vowel_shift" },
  { v1: "mislead", v2: "misled", v3: "misled", ar: "يُضلّل", example: "The headline misled many readers.", pattern: "vowel_shift" },
  { v1: "misread", v2: "misread", v3: "misread", ar: "يسيء قراءة / يفهم خطأً", example: "I misread the departure time on my ticket.", pattern: "aaa" },
  { v1: "misspell", v2: "misspelled / misspelt", v3: "misspelled / misspelt", ar: "يُخطئ في التهجئة", example: "Many people misspell the word 'definitely'.", pattern: "d_to_t" },
  { v1: "mistake", v2: "mistook", v3: "mistaken", ar: "يُخطئ / يخلط بين", example: "I mistook him for his twin brother.", pattern: "en_participle" },
  { v1: "misunderstand", v2: "misunderstood", v3: "misunderstood", ar: "يسيء الفهم", example: "They misunderstood my intention completely.", pattern: "vowel_shift" },
  { v1: "mow", v2: "mowed", v3: "mown / mowed", ar: "يجزّ العشب", example: "He mowed the front lawn on Saturday.", pattern: "ewown" },
  { v1: "offset", v2: "offset", v3: "offset", ar: "يعوّض / يوازن", example: "Solar panels offset our electricity bill.", pattern: "aaa" },
  { v1: "outdo", v2: "outdid", v3: "outdone", ar: "يتفوّق على", example: "You really outdid yourself with this meal!", pattern: "vowel_shift" },
  { v1: "outgrow", v2: "outgrew", v3: "outgrown", ar: "ينمو ليفوق حجماً", example: "The kids outgrew their winter jackets.", pattern: "ewown" },
  { v1: "output", v2: "output", v3: "output", ar: "يُنتج / يُخرج", example: "The factory output thousands of units daily.", pattern: "aaa" },
  { v1: "outrun", v2: "outran", v3: "outrun", ar: "يسبق في الجري", example: "Demand far outran supply last month.", pattern: "vowel_shift" },
  { v1: "overcome", v2: "overcame", v3: "overcome", ar: "يتغلّب على", example: "She overcame her fear of public speaking.", core: true, pattern: "vowel_shift" },
  { v1: "overdo", v2: "overdid", v3: "overdone", ar: "يبالغ في", example: "Don't overdo the workout on your first day.", pattern: "vowel_shift" },
  { v1: "overhang", v2: "overhung", v3: "overhung", ar: "يُظلّ / يتدلى فوق", example: "Tall trees overhung the narrow path.", pattern: "vowel_shift" },
  { v1: "overhear", v2: "overheard", v3: "overheard", ar: "يسمع مصادفة", example: "I overheard them talking about the new product.", pattern: "vowel_shift" },
  { v1: "override", v2: "overrode", v3: "overridden", ar: "يتجاوز / يلغي قراراً", example: "Manual mode overrides the automatic timer.", pattern: "en_participle" },
  { v1: "overrun", v2: "overran", v3: "overrun", ar: "يتجاوز الوقت / يجتاح", example: "The meeting overran by twenty minutes.", pattern: "vowel_shift" },
  { v1: "oversee", v2: "oversaw", v3: "overseen", ar: "يشرف على", example: "She oversaw the entire migration smoothly.", pattern: "en_participle" },
  { v1: "oversleep", v2: "overslept", v3: "overslept", ar: "يستغرق في النوم ويفوته الموعد", example: "I overslept because my alarm didn't ring.", pattern: "d_to_t" },
  { v1: "overtake", v2: "overtook", v3: "overtaken", ar: "يتجاوز (سيارة / منافساً)", example: "Electric cars quickly overtook older models.", pattern: "en_participle" },
  { v1: "overthrow", v2: "overthrew", v3: "overthrown", ar: "يسقط / يطيح بـ", example: "History recorded how the regime was overthrown.", pattern: "ewown" },
  { v1: "partake", v2: "partook", v3: "partaken", ar: "يشارك في", example: "Guests partook in a traditional feast.", pattern: "en_participle" },
  { v1: "pay", v2: "paid", v3: "paid", ar: "يدفع", example: "I paid the bill online this morning.", core: true, pattern: "vowel_shift" },
  { v1: "plead", v2: "pleaded / pled", v3: "pleaded / pled", ar: "يترافع / يتضرّع", example: "He pleaded for one more chance.", pattern: "vowel_shift" },
  { v1: "preset", v2: "preset", v3: "preset", ar: "يضبط مسبقاً", example: "The oven was preset to 180 degrees.", pattern: "aaa" },
  { v1: "prove", v2: "proved", v3: "proven / proved", ar: "يثبت / يبرهن", example: "The test results have proven our theory.", core: true, pattern: "en_participle" },
  { v1: "put", v2: "put", v3: "put", ar: "يضع", example: "She put the report on your desk.", core: true, pattern: "aaa" },
  { v1: "quit", v2: "quit", v3: "quit", ar: "يستقيل / يتوقف عن", example: "He quit smoking three years ago.", core: true, pattern: "aaa" },
  { v1: "read", v2: "read", v3: "read", ar: "يقرأ (تُنطق رِد بالماضي)", example: "I read that entire book over the weekend.", core: true, pattern: "aaa" },
  { v1: "rebuild", v2: "rebuilt", v3: "rebuilt", ar: "يعيد بناء", example: "They rebuilt the historic bridge after the flood.", pattern: "d_to_t" },
  { v1: "redo", v2: "redid", v3: "redone", ar: "يعيد عمل شيء", example: "We had to redo the kitchen layout.", pattern: "vowel_shift" },
  { v1: "remake", v2: "remade", v3: "remade", ar: "يعيد صنع", example: "The studio remade the classic film in 4K.", pattern: "vowel_shift" },
  { v1: "rend", v2: "rent", v3: "rent", ar: "يمزّق بعنف", example: "Thunder rent the silent night sky.", pattern: "d_to_t" },
  { v1: "repay", v2: "repaid", v3: "repaid", ar: "يسدّد / يردّ الجميل", example: "She repaid the loan ahead of schedule.", pattern: "vowel_shift" },
  { v1: "reread", v2: "reread", v3: "reread", ar: "يعيد قراءة", example: "I reread the contract carefully before signing.", pattern: "aaa" },
  { v1: "reset", v2: "reset", v3: "reset", ar: "يعيد ضبط", example: "Restarting reset the router settings.", pattern: "aaa" },
  { v1: "rethink", v2: "rethought", v3: "rethought", ar: "يعيد التفكير في", example: "We rethought our pricing strategy.", pattern: "ought" },
  { v1: "rewind", v2: "rewound", v3: "rewound", ar: "يعيد ترجيع (شريط/فيديو)", example: "Can you rewind the video by ten seconds?", pattern: "vowel_shift" },
  { v1: "rewrite", v2: "rewrote", v3: "rewritten", ar: "يعيد كتابة", example: "The editor rewrote the opening paragraph.", pattern: "en_participle" },
  { v1: "rid", v2: "rid", v3: "rid", ar: "يخلّص من", example: "They rid the garden of dry weeds.", pattern: "aaa" },
  { v1: "ride", v2: "rode", v3: "ridden", ar: "يركب (دراجة/حصاناً)", example: "Have you ever ridden an electric scooter?", core: true, pattern: "en_participle" },
  { v1: "ring", v2: "rang", v3: "rung", ar: "يرنّ", example: "The phone rang right as I stepped out.", core: true, pattern: "iau" },
  { v1: "rise", v2: "rose", v3: "risen", ar: "يرتفع / يشرق", example: "Prices rose slightly this quarter.", core: true, pattern: "en_participle" },
  { v1: "run", v2: "ran", v3: "run", ar: "يركض / يُدير", example: "She ran a small café for five years.", core: true, pattern: "vowel_shift" },
  { v1: "saw", v2: "sawed", v3: "sawn / sawed", ar: "ينشر الخشب بالمنشار", example: "The carpenter sawed the plank cleanly.", pattern: "ewown" },
  { v1: "say", v2: "said", v3: "said", ar: "يقول", example: "He said he would call us back soon.", core: true, pattern: "vowel_shift" },
  { v1: "see", v2: "saw", v3: "seen", ar: "يرى", example: "Have you seen the new schedule?", core: true, pattern: "en_participle" },
  { v1: "seek", v2: "sought", v3: "sought", ar: "يسعى / يبحث عن", example: "They sought advice from a legal expert.", pattern: "ought" },
  { v1: "sell", v2: "sold", v3: "sold", ar: "يبيع", example: "He sold his old laptop online.", core: true, pattern: "vowel_shift" },
  { v1: "send", v2: "sent", v3: "sent", ar: "يرسل", example: "I sent the confirmation email just now.", core: true, pattern: "d_to_t" },
  { v1: "set", v2: "set", v3: "set", ar: "يضبط / يضع", example: "We set clear goals for the quarter.", core: true, pattern: "aaa" },
  { v1: "sew", v2: "sewed", v3: "sewn / sewed", ar: "يخيط", example: "She sewed the missing button back on.", pattern: "ewown" },
  { v1: "shake", v2: "shook", v3: "shaken", ar: "يهزّ / يصافح", example: "We shook hands after agreeing on the deal.", core: true, pattern: "en_participle" },
  { v1: "shear", v2: "sheared", v3: "shorn / sheared", ar: "يجزّ الصوف", example: "Farmers sheared the sheep in spring.", pattern: "vowel_shift" },
  { v1: "shed", v2: "shed", v3: "shed", ar: "يذرف / يُسقط (أوراقاً/ضوءاً)", example: "New evidence shed light on the mystery.", pattern: "aaa" },
  { v1: "shine", v2: "shone", v3: "shone", ar: "يلمع / يشرق", example: "The sun shone brightly all afternoon.", pattern: "vowel_shift" },
  { v1: "shoe", v2: "shod", v3: "shod", ar: "ينعل الحصان / يلبس", example: "The blacksmith shod the horse.", pattern: "vowel_shift" },
  { v1: "shoot", v2: "shot", v3: "shot", ar: "يُطلق / يصوّر", example: "They shot the documentary in three cities.", core: true, pattern: "vowel_shift" },
  { v1: "show", v2: "showed", v3: "shown", ar: "يعرض / يُري", example: "She showed us how the tool works.", core: true, pattern: "ewown" },
  { v1: "shrink", v2: "shrank", v3: "shrunk", ar: "ينكمش / يتقلّص", example: "My wool sweater shrank in hot water.", pattern: "iau" },
  { v1: "shut", v2: "shut", v3: "shut", ar: "يُغلق", example: "Please make sure the window is shut.", core: true, pattern: "aaa" },
  { v1: "sing", v2: "sang", v3: "sung", ar: "يغني", example: "Everyone sang along at the concert.", core: true, pattern: "iau" },
  { v1: "sink", v2: "sank", v3: "sunk", ar: "يغرق / يغوص", example: "The boat sank near the shallow reef.", pattern: "iau" },
  { v1: "sit", v2: "sat", v3: "sat", ar: "يجلس", example: "We sat near the window to enjoy the view.", core: true, pattern: "vowel_shift" },
  { v1: "slay", v2: "slew", v3: "slain", ar: "يقتل (أدبي)", example: "The hero slew the dragon in the legend.", pattern: "en_participle" },
  { v1: "sleep", v2: "slept", v3: "slept", ar: "ينام", example: "I slept like a rock last night.", core: true, pattern: "d_to_t" },
  { v1: "slide", v2: "slid", v3: "slid", ar: "ينزلق", example: "He slid the envelope under the door.", pattern: "vowel_shift" },
  { v1: "sling", v2: "slung", v3: "slung", ar: "يرمي / يعلّق بحزام", example: "She slung her backpack over one shoulder.", pattern: "vowel_shift" },
  { v1: "slink", v2: "slunk", v3: "slunk", ar: "يتسلّل خفية", example: "The cat slunk quietly into the kitchen.", pattern: "vowel_shift" },
  { v1: "slit", v2: "slit", v3: "slit", ar: "يشقّ طولياً", example: "He slit open the sealed letter.", pattern: "aaa" },
  { v1: "smell", v2: "smelled / smelt", v3: "smelled / smelt", ar: "يشمّ / تفوح رائحته", example: "Fresh bread smelled wonderful from the bakery.", pattern: "d_to_t" },
  { v1: "smite", v2: "smote", v3: "smitten", ar: "يضرب بشدة / يفتن", example: "He was smitten by the city's architecture.", pattern: "en_participle" },
  { v1: "sow", v2: "sowed", v3: "sown / sowed", ar: "يزرع البذور", example: "Farmers sowed wheat before the winter rains.", pattern: "ewown" },
  { v1: "speak", v2: "spoke", v3: "spoken", ar: "يتحدث", example: "She spoke clearly and confidently.", core: true, pattern: "en_participle" },
  { v1: "speed", v2: "sped", v3: "sped", ar: "يُسرع", example: "The train sped through the countryside.", pattern: "vowel_shift" },
  { v1: "spell", v2: "spelled / spelt", v3: "spelled / spelt", ar: "يتهجّى", example: "Could you spell your last name please?", pattern: "d_to_t" },
  { v1: "spend", v2: "spent", v3: "spent", ar: "يقضي / ينفق", example: "We spent the whole afternoon exploring.", core: true, pattern: "d_to_t" },
  { v1: "spill", v2: "spilled / spilt", v3: "spilled / spilt", ar: "يسكب", example: "Oops, I spilled coffee on the table.", pattern: "d_to_t" },
  { v1: "spin", v2: "spun", v3: "spun", ar: "يدور / يغزل", example: "The wheel spun rapidly in the wind.", pattern: "vowel_shift" },
  { v1: "spit", v2: "spat / spit", v3: "spat / spit", ar: "يبصق", example: "The baby spat out the sour lemon.", pattern: "vowel_shift" },
  { v1: "split", v2: "split", v3: "split", ar: "يقسم / يتشقق", example: "Let's split the bill evenly.", core: true, pattern: "aaa" },
  { v1: "spoil", v2: "spoiled / spoilt", v3: "spoiled / spoilt", ar: "يُفسد / يدلّل", example: "The rain spoiled our picnic plans.", pattern: "d_to_t" },
  { v1: "spread", v2: "spread", v3: "spread", ar: "ينتشر / ينشر", example: "The good news spread quickly across town.", core: true, pattern: "aaa" },
  { v1: "spring", v2: "sprang", v3: "sprung", ar: "يقفز فجأة / ينبع", example: "He sprang out of bed when the phone rang.", pattern: "iau" },
  { v1: "stand", v2: "stood", v3: "stood", ar: "يقف / يتحمّل", example: "Everyone stood up to applaud.", core: true, pattern: "vowel_shift" },
  { v1: "steal", v2: "stole", v3: "stolen", ar: "يسرق", example: "Someone stole his bicycle from the yard.", core: true, pattern: "en_participle" },
  { v1: "stick", v2: "stuck", v3: "stuck", ar: "يلصق / يلتزم بـ", example: "Stick to the plan and you'll succeed.", core: true, pattern: "vowel_shift" },
  { v1: "sting", v2: "stung", v3: "stung", ar: "يلدغ / يلسع", example: "A bee stung him near the garden.", pattern: "vowel_shift" },
  { v1: "stink", v2: "stank", v3: "stunk", ar: "تنتن رائحته", example: "The spoiled milk stank terribly.", pattern: "iau" },
  { v1: "strew", v2: "strewed", v3: "strewn / strewed", ar: "ينثر / يبعثر", example: "Autumn leaves were strewn across the lawn.", pattern: "ewown" },
  { v1: "stride", v2: "strode", v3: "stridden", ar: "يخطو بخطوات واسعة", example: "She strode confidently onto the stage.", pattern: "en_participle" },
  { v1: "strike", v2: "struck", v3: "struck", ar: "يضرب / يضرب عن العمل", example: "A sudden idea struck me this morning.", pattern: "vowel_shift" },
  { v1: "string", v2: "strung", v3: "strung", ar: "يشدّ وتراً / ينظم خرزاً", example: "They strung colorful lights across the patio.", pattern: "vowel_shift" },
  { v1: "strive", v2: "strove", v3: "striven", ar: "يسعى جاهداً / يكافح", example: "We always strive for clarity and speed.", pattern: "en_participle" },
  { v1: "swear", v2: "swore", v3: "sworn", ar: "يقسم / يشتم", example: "He swore he had locked the front gate.", pattern: "vowel_shift" },
  { v1: "sweep", v2: "swept", v3: "swept", ar: "يكنس / يجتاح", example: "She swept the porch before guests arrived.", pattern: "d_to_t" },
  { v1: "swell", v2: "swelled", v3: "swollen / swelled", ar: "يتورّم / ينتفخ", example: "His ankle had swollen after the twist.", pattern: "en_participle" },
  { v1: "swim", v2: "swam", v3: "swum", ar: "يسبح", example: "We swam in the warm sea every morning.", core: true, pattern: "iau" },
  { v1: "swing", v2: "swung", v3: "swung", ar: "يتأرجح / يلوّح", example: "The gate swung open in the breeze.", pattern: "vowel_shift" },
  { v1: "take", v2: "took", v3: "taken", ar: "يأخذ / يستغرق", example: "It took me ten minutes to finish.", core: true, pattern: "en_participle" },
  { v1: "teach", v2: "taught", v3: "taught", ar: "يُعلّم", example: "My father taught me how to drive.", core: true, pattern: "ought" },
  { v1: "tear", v2: "tore", v3: "torn", ar: "يمزّق", example: "She accidentally tore the paper receipt.", pattern: "vowel_shift" },
  { v1: "tell", v2: "told", v3: "told", ar: "يُخبر", example: "She told me the truth immediately.", core: true, pattern: "vowel_shift" },
  { v1: "think", v2: "thought", v3: "thought", ar: "يفكّر / يعتقد", example: "I thought the exam would be harder.", core: true, pattern: "ought" },
  { v1: "thrive", v2: "throve / thrived", v3: "thriven / thrived", ar: "يزدهر / ينمو بقوة", example: "These plants thrive in bright sunlight.", pattern: "en_participle" },
  { v1: "throw", v2: "threw", v3: "thrown", ar: "يرمي", example: "He threw the ball across the yard.", core: true, pattern: "ewown" },
  { v1: "thrust", v2: "thrust", v3: "thrust", ar: "يدفع بقوة", example: "He thrust his hands into his pockets.", pattern: "aaa" },
  { v1: "tread", v2: "trod", v3: "trodden", ar: "يدوس / يخطو", example: "Careful where you tread on the wet tiles.", pattern: "en_participle" },
  { v1: "undergo", v2: "underwent", v3: "undergone", ar: "يخضع لـ / يمرّ بتجربة", example: "The system underwent major upgrades.", pattern: "vowel_shift" },
  { v1: "underlie", v2: "underlay", v3: "underlain", ar: "يكمن تحت / يشكّل أساساً", example: "Simple rules underlie complex languages.", pattern: "vowel_shift" },
  { v1: "understand", v2: "understood", v3: "understood", ar: "يفهم", example: "Once he explained it, I understood right away.", core: true, pattern: "vowel_shift" },
  { v1: "undertake", v2: "undertook", v3: "undertaken", ar: "يتعهد / يباشر مشروعاً", example: "They undertook a thorough research study.", pattern: "en_participle" },
  { v1: "undo", v2: "undid", v3: "undone", ar: "يلغي / يفكّ", example: "Click here to undo the last change.", pattern: "vowel_shift" },
  { v1: "unwind", v2: "unwound", v3: "unwound", ar: "يسترخي / يفكّ اللفّ", example: "Music helps me unwind after a long day.", pattern: "vowel_shift" },
  { v1: "uphold", v2: "upheld", v3: "upheld", ar: "يؤيّد / يصون", example: "The court upheld the original ruling.", pattern: "vowel_shift" },
  { v1: "upset", v2: "upset", v3: "upset", ar: "يزعج / يقلب", example: "The unexpected delay upset everyone.", pattern: "aaa" },
  { v1: "wake", v2: "woke", v3: "woken", ar: "يستيقظ / يوقظ", example: "I woke up feeling refreshed today.", core: true, pattern: "en_participle" },
  { v1: "waylay", v2: "waylaid", v3: "waylaid", ar: "يكمن لـ / يعترض طريق", example: "Reporters waylaid the coach outside the stadium.", pattern: "vowel_shift" },
  { v1: "wear", v2: "wore", v3: "worn", ar: "يرتدي / يَبلى", example: "She wore a dark blue jacket.", core: true, pattern: "vowel_shift" },
  { v1: "weave", v2: "wove", v3: "woven", ar: "ينسج / يحوك", example: "The artisans wove intricate patterns by hand.", pattern: "en_participle" },
  { v1: "wed", v2: "wed / wedded", v3: "wed / wedded", ar: "يتزوج", example: "The couple wed in a small ceremony.", pattern: "aaa" },
  { v1: "weep", v2: "wept", v3: "wept", ar: "يبكي", example: "They wept tears of joy at the reunion.", pattern: "d_to_t" },
  { v1: "wet", v2: "wet / wetted", v3: "wet / wetted", ar: "يبلّل", example: "The heavy rain wet our jackets instantly.", pattern: "aaa" },
  { v1: "win", v2: "won", v3: "won", ar: "يفوز", example: "Our team won the championship!", core: true, pattern: "vowel_shift" },
  { v1: "wind", v2: "wound", v3: "wound", ar: "يلفّ / يلتفّ", example: "The mountain road wound through the pines.", pattern: "vowel_shift" },
  { v1: "withdraw", v2: "withdrew", v3: "withdrawn", ar: "يسحب / ينسحب", example: "I withdrew some cash from the ATM.", pattern: "ewown" },
  { v1: "withhold", v2: "withheld", v3: "withheld", ar: "يحجب / يمتنع عن إعطاء", example: "Wait until all facts are verified before withholding judgment.", pattern: "vowel_shift" },
  { v1: "withstand", v2: "withstood", v3: "withstood", ar: "يصمد أمام / يقاوم", example: "The bridge withstood strong winter storms.", pattern: "vowel_shift" },
  { v1: "wring", v2: "wrung", v3: "wrung", ar: "يعصر (ملابس) / يلوي", example: "She wrung the wet towel dry.", pattern: "vowel_shift" },
  { v1: "write", v2: "wrote", v3: "written", ar: "يكتب", example: "She wrote a clear summary of the plan.", core: true, pattern: "en_participle" },
];

export const ENGLISH_EXPRESSION_ROOTS = [
  { id: "all", label: "الكل" },
  { id: "get", label: "GET" },
  { id: "take", label: "TAKE" },
  { id: "look", label: "LOOK" },
  { id: "put", label: "PUT" },
  { id: "make", label: "MAKE" },
  { id: "come", label: "COME" },
  { id: "other", label: "أخرى" },
];

export const ENGLISH_PHRASAL_VERBS: PhrasalOrExpressionItem[] = [
  { id: "pv-1", verb: "figure out", root: "other", ar: "يفهم / يكتشف الحل", cat: "work", example: "We finally figured out why the app was slow.", exampleAr: "اكتشفنا أخيراً سبب بطء التطبيق.", quizBlank: "I need a few minutes to ___ how this machine works." },
  { id: "pv-2", verb: "give up", root: "other", ar: "يستسلم / يُقلع عن", cat: "daily", example: "Never give up when you are close to fluency.", exampleAr: "لا تستسلم أبداً عندما تقترب من الطلاقة.", quizBlank: "Don't ___ just because the first week feels hard." },
  { id: "pv-3", verb: "put off", root: "put", ar: "يؤجّل", cat: "work", example: "Stop putting off important tasks until the last minute.", exampleAr: "توقّف عن تأجيل المهام المهمة حتى اللحظة الأخيرة.", quizBlank: "We had to ___ the meeting until next Tuesday." },
  { id: "pv-4", verb: "put up with", root: "put", ar: "يتحمّل / يصبر على إزعاج", cat: "daily", example: "I can't put up with this loud noise anymore.", exampleAr: "لم أعد أستطيع تحمّل هذا الضجيج العالي.", quizBlank: "How do you ___ the traffic every morning?" },
  { id: "pv-5", verb: "put forward", root: "put", ar: "يقترح فكرة / يرشّح", cat: "work", example: "She put forward a brilliant cost-saving plan.", exampleAr: "اقترحت خطة رائعة لتوفير التكاليف.", quizBlank: "I'd like to ___ a new idea for Friday's launch." },
  { id: "pv-6", verb: "put aside", root: "put", ar: "يدّخر / يترك جانباً", cat: "daily", example: "Try to put aside some money every month.", exampleAr: "حاول أن تدّخر بعض المال كل شهر.", quizBlank: "Let's ___ our differences and solve this together." },
  { id: "pv-7", verb: "run out of", root: "other", ar: "ينفد منه شيء", cat: "daily", example: "We ran out of coffee, so I went to the store.", exampleAr: "نفدت القهوة لدينا، فذهبت إلى المتجر.", quizBlank: "Hurry up, we're going to ___ time!" },
  { id: "pv-8", verb: "look forward to", root: "look", ar: "يتطلّع بشوق إلى", cat: "social", example: "I'm really looking forward to meeting your team.", exampleAr: "أتطلع بشوق حقاً للقاء فريقك.", quizBlank: "I'm really ___ seeing you next weekend." },
  { id: "pv-9", verb: "look into", root: "look", ar: "يتحقّق من / يبحث في مشكلة", cat: "work", example: "I'll look into this issue and get back to you today.", exampleAr: "سأتحقّق من هذه المشكلة وأعود إليك اليوم.", quizBlank: "Customer support promised to ___ the missing refund." },
  { id: "pv-10", verb: "look up to", root: "look", ar: "يحترم / يتّخذ قدوة", cat: "social", example: "I've always looked up to my older sister.", exampleAr: "لطالما احترمت أختي الكبرى واعتبرتها قدوة.", quizBlank: "Young players really ___ experienced captains." },
  { id: "pv-11", verb: "look after", root: "look", ar: "يعتني بـ", cat: "daily", example: "Can you look after my plants while I travel?", exampleAr: "هل يمكنك الاعتناء بنباتاتي أثناء سفري؟", quizBlank: "Nurses ___ patients around the clock." },
  { id: "pv-12", verb: "get along with", root: "get", ar: "ينسجم مع", cat: "social", example: "She gets along really well with all her coworkers.", exampleAr: "إنها تنسجم جيداً جداً مع كل زملائها في العمل.", quizBlank: "Do you ___ your new neighbors?" },
  { id: "pv-13", verb: "get over", root: "get", ar: "يتعافى من / يتجاوز صدمة", cat: "daily", example: "It took him two weeks to get over the flu.", exampleAr: "استغرق الأمر أسبوعين ليتعافى من الإنفلونزا.", quizBlank: "Don't worry, you'll ___ this disappointment quickly." },
  { id: "pv-14", verb: "get back to", root: "get", ar: "يعود بالرد إلى شخص", cat: "work", example: "Let me check the numbers and get back to you.", exampleAr: "دعني أراجع الأرقام وأعود إليك بالرد.", quizBlank: "I'll ___ you as soon as the manager approves." },
  { id: "pv-15", verb: "get away with", root: "get", ar: "يفلت من العقاب", cat: "daily", example: "He thought he could get away with skipping practice.", exampleAr: "ظنّ أنه يستطيع الإفلات من تخطّي التدريب.", quizBlank: "You can't ___ breaking the traffic rules forever." },
  { id: "pv-16", verb: "get across", root: "get", ar: "يُوصل فكرة بوضوح", cat: "work", example: "Her visual slides really got the message across.", exampleAr: "شرائحها المرئية أوصلت الرسالة بوضوح.", quizBlank: "Keep sentences short to ___ your point effectively." },
  { id: "pv-17", verb: "take off", root: "take", ar: "تُقلع الطائرة / يخلع / ينطلق بنجاح", cat: "travel", example: "The flight took off right on schedule.", exampleAr: "أقلعت الرحلة في موعدها تماماً.", quizBlank: "Please fasten your seatbelt before we ___." },
  { id: "pv-18", verb: "take over", root: "take", ar: "يتولّى المسؤولية / يسيطر", cat: "work", example: "She took over the design team last January.", exampleAr: "تولّت قيادة فريق التصميم في يناير الماضي.", quizBlank: "You look tired; let me ___ driving for a while." },
  { id: "pv-19", verb: "take care of", root: "take", ar: "يعتني بـ / يتكفّل بأمر", cat: "daily", example: "Don't worry about the booking, I'll take care of it.", exampleAr: "لا تقلق بشأن الحجز، سأتكفّل به.", quizBlank: "Can you ___ the kids while I run to the pharmacy?" },
  { id: "pv-20", verb: "take up", root: "take", ar: "يبدأ هواية / يشغل حيزاً", cat: "daily", example: "He took up photography last summer.", exampleAr: "بدأ ممارسة التصوير الصيف الماضي.", quizBlank: "This large desk will ___ half the room." },
  { id: "pv-21", verb: "make up", root: "make", ar: "يختلق / يتصالح / يعوّض", cat: "social", example: "They argued briefly but quickly made up.", exampleAr: "تجادلا قليلاً لكنهما تصالحا بسرعة.", quizBlank: "Don't ___ excuses; just explain what happened." },
  { id: "pv-22", verb: "make out", root: "make", ar: "يميّز بصعوبة (رؤية/سماعاً)", cat: "daily", example: "I could barely make out the street sign in the fog.", exampleAr: "بالكاد استطعت تمييز لوحة الشارع في الضباب.", quizBlank: "Can you ___ what this handwriting says?" },
  { id: "pv-23", verb: "make up for", root: "make", ar: "يعوّض عن", cat: "work", example: "We'll work extra hours to make up for the delay.", exampleAr: "سنعمل ساعات إضافية للتعويض عن التأخير.", quizBlank: "Nothing can ___ lost time." },
  { id: "pv-24", verb: "come across", root: "come", ar: "يصادف (شيئاً أو شخصاً)", cat: "daily", example: "I came across an amazing podcast yesterday.", exampleAr: "صادفت بودكاست رائعاً أمس.", quizBlank: "While cleaning, I ___ my old passport." },
  { id: "pv-25", verb: "come up with", root: "come", ar: "يبتكر فكرة / يجد حلاً", cat: "work", example: "She came up with a clever solution in five minutes.", exampleAr: "ابتكرت حلاً ذكياً في خمس دقائق.", quizBlank: "We need to ___ a catchy name for the store." },
  { id: "pv-26", verb: "come down with", root: "come", ar: "يُصاب بمرض خفيف", cat: "daily", example: "I think I'm coming down with a cold.", exampleAr: "أظن أنني بدأت أُصاب بنزلة برد.", quizBlank: "Half the office has ___ the seasonal flu." },
  { id: "pv-27", verb: "break down", root: "other", ar: "يتعطّل (سيارة/آلة) أو يحلّل لخطوات", cat: "travel", example: "Our car broke down halfway to the airport.", exampleAr: "تعطّلت سيارتنا في منتصف الطريق إلى المطار.", quizBlank: "Let's ___ the problem into smaller parts." },
  { id: "pv-28", verb: "bring up", root: "other", ar: "يطرح موضوعاً للنقاش / يربّي", cat: "work", example: "Thanks for bringing up that important detail.", exampleAr: "شكراً لطرحك تلك النقطة المهمة.", quizBlank: "I didn't want to ___ money during dinner." },
  { id: "pv-29", verb: "carry on", root: "other", ar: "يواصل / يستمر", cat: "work", example: "Please carry on with your presentation.", exampleAr: "من فضلك واصل عرضك التقديمي.", quizBlank: "Despite the noise, she managed to ___ working." },
  { id: "pv-30", verb: "check in", root: "other", ar: "يسجّل الدخول (فندق/مطار)", cat: "travel", example: "We checked in online to avoid the long queue.", exampleAr: "سجّلنا الدخول عبر الإنترنت لتجنّب الطابور الطويل.", quizBlank: "What time can we ___ at the hotel?" },
  { id: "pv-31", verb: "check out", root: "other", ar: "يسجّل المغادرة / يتفحّص", cat: "travel", example: "Check out this awesome new library downtown.", exampleAr: "ألقِ نظرة على هذه المكتبة الجديدة الرائعة.", quizBlank: "Guests must ___ before noon." },
  { id: "pv-32", verb: "turn down", root: "other", ar: "يرفض عرضاً / يخفض الصوت", cat: "work", example: "He turned down the job offer because of the commute.", exampleAr: "رفض عرض العمل بسبب طول طريق المواصلات.", quizBlank: "Could you ___ the music a little bit?" },
  { id: "pv-33", verb: "turn up", root: "other", ar: "يظهر فجأة / يرفع الصوت", cat: "daily", example: "My missing keys finally turned up under the couch.", exampleAr: "ظهرت مفاتيحي المفقودة أخيراً تحت الأريكة.", quizBlank: "Dozens of guests didn't ___ until eight o'clock." },
  { id: "pv-34", verb: "pick up", root: "other", ar: "يُقلّ شخصاً بالسيارة / يتعلّم بسرعة", cat: "travel", example: "I'll pick you up from the station at seven.", exampleAr: "سآخذك من المحطة الساعة السابعة.", quizBlank: "Kids ___ new accents effortlessly." },
  { id: "pv-35", verb: "catch up", root: "other", ar: "يلحق بما فاته / يتبادل الأخبار", cat: "social", example: "Let's grab coffee soon and catch up!", exampleAr: "دعنا نشرب قهوة قريباً ونتبادل الأخبار!", quizBlank: "I stayed late to ___ on my emails." },
  { id: "pv-36", verb: "set up", root: "other", ar: "يُنشئ / يُجهّز / يرتّب", cat: "work", example: "Let's set up a quick call for tomorrow morning.", exampleAr: "دعنا نرتّب مكالمة سريعة لصباح الغد.", quizBlank: "It only takes five minutes to ___ your account." },
  { id: "pv-37", verb: "work out", root: "other", ar: "يتمرّن رياضياً / ينجح الحل", cat: "daily", example: "Don't worry, everything will work out in the end.", exampleAr: "لا تقلق، كل شيء سينجح في النهاية.", quizBlank: "I try to ___ three times a week." },
  { id: "pv-38", verb: "drop off", root: "other", ar: "يُوصل شخصاً أو يُسلّم شيئاً", cat: "travel", example: "Can you drop me off near the main entrance?", exampleAr: "هل يمكنك توصيلي قرب المدخل الرئيسي؟", quizBlank: "I need to ___ this package at the post office." },
  { id: "pv-39", verb: "find out", root: "other", ar: "يكتشف حقيقة / يعرف معلومة", cat: "daily", example: "Let me find out what time the museum closes.", exampleAr: "دعني أعرف متى يغلق المتحف.", quizBlank: "How did you ___ about this opportunity?" },
  { id: "pv-40", verb: "call off", root: "other", ar: "يلغي (حدثاً أو اجتماعاً)", cat: "work", example: "They called off the outdoor match due to rain.", exampleAr: "ألغوا المباراة الخارجية بسبب المطر.", quizBlank: "The manager decided to ___ Friday's meeting." },
  { id: "pv-41", verb: "carry out", root: "other", ar: "ينفّذ (خطة / تجربة)", cat: "work", example: "Researchers carried out a detailed survey.", exampleAr: "نفّذ الباحثون استطلاعاً مفصلاً.", quizBlank: "The team will ___ the safety inspection tomorrow." },
  { id: "pv-42", verb: "hang out", root: "other", ar: "يقضي وقتاً ممتعاً مع أصدقاء", cat: "social", example: "We usually hang out at a quiet café on Fridays.", exampleAr: "عادةً نقضي الوقت في مقهى هادئ أيام الجمعة.", quizBlank: "Do you want to ___ after class?" },
  { id: "pv-43", verb: "hold on", root: "other", ar: "ينتظر لحظة / يتمسّك", cat: "daily", example: "Hold on a second, I'll check the calendar.", exampleAr: "انتظر ثانية، سأتحقق من التقويم.", quizBlank: "Please ___ while I transfer your call." },
  { id: "pv-44", verb: "point out", root: "other", ar: "يشير إلى / يلفت الانتباه", cat: "work", example: "Thank you for pointing out that typo.", exampleAr: "شكراً للفت الانتباه إلى ذلك الخطأ الإملائي.", quizBlank: "She was quick to ___ the missing clause." },
];

export const ENGLISH_CONFUSING_PAIRS: ConfusingPairCard[] = [
  {
    id: "ps-pp",
    titleAr: "الماضي البسيط مقابل المضارع التام (الأكثر إرباكاً للعرب!)",
    leftTitle: "Past Simple (وقت محدد انتهى)",
    leftEx: "I visited Istanbul in 2023.",
    leftAr: "زرتُ إسطنبول في 2023 (الوقت محدد وانتهى).",
    rightTitle: "Present Perfect (خبرة أو أثر حتى الآن)",
    rightEx: "I have visited Istanbul twice.",
    rightAr: "لقد زرتُ إسطنبول مرتين (التركيز على الخبرة حتى اليوم).",
    ruleAr: "القاعدة الذهبية: إذا ذكرت وقتاً ماضياً محدداً مثل yesterday / last year / in 2023 استخدم Past Simple دائماً، وإلا استخدم Present Perfect.",
  },
  {
    id: "prs-prc",
    titleAr: "المضارع البسيط مقابل المضارع المستمر",
    leftTitle: "Present Simple (عادة أو حقيقة دائمة)",
    leftEx: "She speaks Arabic and English.",
    leftAr: "إنها تتحدث العربية والإنجليزية (مهارة دائمة).",
    rightTitle: "Present Continuous (يحدث الآن فقط)",
    rightEx: "She is speaking on the phone right now.",
    rightAr: "إنها تتحدث على الهاتف في هذه اللحظة.",
    ruleAr: "القاعدة الذهبية: البسيط للروتين والمهارات الثابتة، والمستمر (am/is/are + ing) لما يجري أمام عينيك الآن.",
  },
  {
    id: "will-going",
    titleAr: "متى تستخدم will ومتى going to؟",
    leftTitle: "Will (قرار لحظي فوري / وعد)",
    leftEx: "Wait, I'll carry that bag for you!",
    leftAr: "انتظر، سأحمل تلك الحقيبة عنك! (قررت للتو الآن).",
    rightTitle: "Going to (خطة مُسبقة قبل الحديث)",
    rightEx: "I'm going to start a business next month.",
    rightAr: "سأبدأ عملاً تجارياً الشهر القادم (خططت لذلك مسبقاً).",
    ruleAr: "القاعدة الذهبية: إذا اتخذت القرار في نفس لحظة الكلام استخدم will؛ وإذا كانت نية وخطة جاهزة مسبقاً استخدم going to.",
  },
  {
    id: "past-perf",
    titleAr: "الماضي البسيط مقابل الماضي التام (أيهما حدث أولاً؟)",
    leftTitle: "Past Simple (حدثان متتاليان بالترتيب)",
    leftEx: "I arrived, and the train left.",
    leftAr: "وصلتُ ثم غادر القطار.",
    rightTitle: "Past Perfect (حدث اكتمل قبل الآخر)",
    rightEx: "When I arrived, the train had already left.",
    rightAr: "عندما وصلتُ، كان القطار قد غادر بالفعل (فاتني القطار).",
    ruleAr: "القاعدة الذهبية: الفعل الأقدم في الماضي يأخذ had + V3 لإظهار أنه انتهى قبل وصول الحدث الثاني.",
  },
];

export const ENGLISH_TENSE_QUIZ: TenseQuizItem[] = [
  {
    sentence: "I ___ my keys! Can you help me look for them?",
    options: ["lost", "have lost", "am losing", "will lose"],
    correct: "have lost",
    whyAr: "نستخدم Present Perfect (have lost) لأن النتيجة ما زالت قائمة الآن (ما زلت أبحث عن المفاتيح).",
  },
  {
    sentence: "We ___ to London three years ago.",
    options: ["have moved", "moved", "were moving", "move"],
    correct: "moved",
    whyAr: "وجود كلمة زمنية منتهية (three years ago) يفرض استخدام الماضي البسيط (moved) حتماً.",
  },
  {
    sentence: "While I ___ dinner, my friend knocked on the door.",
    options: ["cooked", "have cooked", "was cooking", "am cooking"],
    correct: "was cooking",
    whyAr: "فعل كان مستمراً بالماضي (was cooking) ثم قطعه فعل قصير (knocked).",
  },
  {
    sentence: "By next Friday, she ___ the entire course.",
    options: ["will finish", "will have finished", "finished", "finishes"],
    correct: "will have finished",
    whyAr: "وجود (By + وقت مستقبلي) يعني أن الفعل سيكون قد اكتمل قبله → Future Perfect (will have finished).",
  },
  {
    sentence: "Look at those dark clouds! It ___ rain soon.",
    options: ["will", "is going to", "rains", "rained"],
    correct: "is going to",
    whyAr: "توقّع مبني على دليل واضح أمامك الآن (الغيوم السوداء) → نستخدم (is going to).",
  },
  {
    sentence: "By the time we reached the airport, the plane ___.",
    options: ["took off", "has taken off", "had taken off", "was taking off"],
    correct: "had taken off",
    whyAr: "إقلاع الطائرة وقع قبل وصولنا (الأسبق زمنياً في الماضي) → Past Perfect (had taken off).",
  },
  {
    sentence: "She ___ in Dubai since 2021.",
    options: ["lived", "lives", "has been living", "is living"],
    correct: "has been living",
    whyAr: "الحدث بدأ في 2021 وما زال مستمراً حتى اللحظة → Present Perfect Continuous (has been living).",
  },
  {
    sentence: "Wait a second, I ___ open the door for you!",
    options: ["will", "am going to", "did", "have"],
    correct: "will",
    whyAr: "عرض مساعدة وقرار لحظي فوري أثناء الكلام → نستخدم (will).",
  },
];

export const UNIVERSAL_CORE_VERBS: Array<{
  en: string;
  enPast: string;
  enPart: string;
  ar: string;
  ex: string;
  core?: boolean;
}> = [
  { en: "be", enPast: "was", enPart: "been", ar: "يكون", ex: "I am ready today.", core: true },
  { en: "have", enPast: "had", enPart: "had", ar: "يملك / لديه", ex: "We have enough time.", core: true },
  { en: "do", enPast: "did", enPart: "done", ar: "يفعل / يعمل", ex: "I do my best every day.", core: true },
  { en: "say", enPast: "said", enPart: "said", ar: "يقول", ex: "She said hello warmly.", core: true },
  { en: "go", enPast: "went", enPart: "gone", ar: "يذهب", ex: "They go to work early.", core: true },
  { en: "come", enPast: "came", enPart: "come", ar: "يأتي", ex: "Please come on time.", core: true },
  { en: "see", enPast: "saw", enPart: "seen", ar: "يرى", ex: "I saw my friend yesterday.", core: true },
  { en: "know", enPast: "knew", enPart: "known", ar: "يعرف", ex: "We know the way home.", core: true },
  { en: "take", enPast: "took", enPart: "taken", ar: "يأخذ", ex: "Take this book with you.", core: true },
  { en: "give", enPast: "gave", enPart: "given", ar: "يعطي", ex: "She gave me a clear answer.", core: true },
  { en: "make", enPast: "made", enPart: "made", ar: "يصنع / يجعل", ex: "We made coffee this morning.", core: true },
  { en: "find", enPast: "found", enPart: "found", ar: "يجد", ex: "I found the missing keys.", core: true },
  { en: "think", enPast: "thought", enPart: "thought", ar: "يفكّر / يعتقد", ex: "I think this is a good plan.", core: true },
  { en: "tell", enPast: "told", enPart: "told", ar: "يُخبر", ex: "He told us the full story.", core: true },
  { en: "want", enPast: "wanted", enPart: "wanted", ar: "يريد", ex: "I want to learn quickly.", core: true },
  { en: "need", enPast: "needed", enPart: "needed", ar: "يحتاج", ex: "You need a short break.", core: true },
  { en: "speak", enPast: "spoke", enPart: "spoken", ar: "يتحدث", ex: "She speaks three languages.", core: true },
  { en: "listen", enPast: "listened", enPart: "listened", ar: "يستمع", ex: "Listen carefully to the audio.", core: true },
  { en: "read", enPast: "read", enPart: "read", ar: "يقرأ", ex: "I read one chapter every night.", core: true },
  { en: "write", enPast: "wrote", enPart: "written", ar: "يكتب", ex: "He wrote a short message.", core: true },
  { en: "eat", enPast: "ate", enPart: "eaten", ar: "يأكل", ex: "We ate dinner together.", core: true },
  { en: "drink", enPast: "drank", enPart: "drunk", ar: "يشرب", ex: "I drink water every morning.", core: true },
  { en: "sleep", enPast: "slept", enPart: "slept", ar: "ينام", ex: "She slept eight hours last night.", core: true },
  { en: "walk", enPast: "walked", enPart: "walked", ar: "يمشي", ex: "We walked along the river." },
  { en: "run", enPast: "ran", enPart: "run", ar: "يركض", ex: "He runs every morning." },
  { en: "buy", enPast: "bought", enPart: "bought", ar: "يشتري", ex: "She bought fresh fruit." },
  { en: "sell", enPast: "sold", enPart: "sold", ar: "يبيع", ex: "They sell handmade bread." },
  { en: "pay", enPast: "paid", enPart: "paid", ar: "يدفع", ex: "I paid by card." },
  { en: "open", enPast: "opened", enPart: "opened", ar: "يفتح", ex: "The shop opens at nine." },
  { en: "close", enPast: "closed", enPart: "closed", ar: "يغلق", ex: "Please close the door gently." },
  { en: "start", enPast: "started", enPart: "started", ar: "يبدأ", ex: "Let's start the lesson now." },
  { en: "finish", enPast: "finished", enPart: "finished", ar: "ينهي", ex: "I finished the task on time." },
  { en: "work", enPast: "worked", enPart: "worked", ar: "يعمل", ex: "She works at a hospital." },
  { en: "learn", enPast: "learned", enPart: "learned", ar: "يتعلّم", ex: "We learn new words daily." },
  { en: "teach", enPast: "taught", enPart: "taught", ar: "يُعلّم", ex: "He teaches history well." },
  { en: "understand", enPast: "understood", enPart: "understood", ar: "يفهم", ex: "Do you understand the rule?" },
  { en: "remember", enPast: "remembered", enPart: "remembered", ar: "يتذكر", ex: "I remember your name clearly." },
  { en: "forget", enPast: "forgot", enPart: "forgotten", ar: "ينسى", ex: "Don't forget your passport." },
  { en: "help", enPast: "helped", enPart: "helped", ar: "يساعد", ex: "Can you help me please?" },
  { en: "wait", enPast: "waited", enPart: "waited", ar: "ينتظر", ex: "We waited ten minutes." },
  { en: "leave", enPast: "left", enPart: "left", ar: "يغادر", ex: "The train leaves at noon." },
  { en: "arrive", enPast: "arrived", enPart: "arrived", ar: "يصل", ex: "They arrived safely." },
  { en: "send", enPast: "sent", enPart: "sent", ar: "يرسل", ex: "I sent the file earlier." },
  { en: "ask", enPast: "asked", enPart: "asked", ar: "يسأل / يطلب", ex: "Feel free to ask a question." },
  { en: "answer", enPast: "answered", enPart: "answered", ar: "يجيب", ex: "She answered immediately." },
];
