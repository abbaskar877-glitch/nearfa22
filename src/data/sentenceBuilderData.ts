export type BuilderCategory =
  | "questions"
  | "negation"
  | "connectors"
  | "modals"
  | "conditionals";

export type PolarityMode = "affirmative" | "negative" | "question";

export interface SentenceSlot {
  text: string;
  roleAr: string;
  tone: "subject" | "aux" | "verb" | "connector" | "rest";
}

export interface FormulaScenario {
  id: string;
  titleAr: string;
  group: "tense" | "connector";
  noteAr: string;
  variants: {
    id: string;
    labelAr: string;
    ar: string;
    ruleHintAr: string;
    slots: SentenceSlot[];
  }[];
}

export interface BuilderDrill {
  id: string;
  cat: BuilderCategory;
  targetTagAr: string;
  promptAr: string;
  hintAr: string;
  /** Correct ordered tokens (each token can be 1-2 words for clean rhythmic chunking) */
  tokens: string[];
  /** Optional distractor traps to test common mistakes! */
  distractors?: string[];
  diagnosticAr: string;
}

export const BUILDER_CATEGORIES: { id: "all" | BuilderCategory; labelAr: string }[] = [
  { id: "all", labelAr: "كل التمارين" },
  { id: "questions", labelAr: "بناء الأسئلة" },
  { id: "negation", labelAr: "النفي السريع" },
  { id: "connectors", labelAr: "أدوات الربط (although / unless / however)" },
  { id: "modals", labelAr: "الأفعال الناقصة" },
  { id: "conditionals", labelAr: "الجمل الشرطية" },
];

export const FORMULA_SCENARIOS: FormulaScenario[] = [
  {
    id: "present-simple-transform",
    titleAr: "تحويل الحاضر البسيط: إثبات ← نفي ← سؤال",
    group: "tense",
    noteAr: "مع he / she / it يأخذ الفعل s في الإثبات، لكن بمجرد ظهور does / doesn't يرجع الفعل لأصله بدون s!",
    variants: [
      {
        id: "aff",
        labelAr: "إثبات",
        ar: "هي تعمل من المنزل كل يوم جمعة.",
        ruleHintAr: "فاعل مفرد + فعل ينتهي بـ s",
        slots: [
          { text: "She", roleAr: "فاعل", tone: "subject" },
          { text: "works", roleAr: "فعل + s", tone: "verb" },
          { text: "from home every Friday.", roleAr: "تكملة", tone: "rest" },
        ],
      },
      {
        id: "neg",
        labelAr: "نفي",
        ar: "هي لا تعمل من المنزل كل يوم جمعة.",
        ruleHintAr: "doesn't + الفعل مجرد (بدون s)",
        slots: [
          { text: "She", roleAr: "فاعل", tone: "subject" },
          { text: "doesn't", roleAr: "فعل مساعد منفي", tone: "aux" },
          { text: "work", roleAr: "فعل مجرد", tone: "verb" },
          { text: "from home every Friday.", roleAr: "تكملة", tone: "rest" },
        ],
      },
      {
        id: "q-yn",
        labelAr: "سؤال (هل)",
        ar: "هل هي تعمل من المنزل كل يوم جمعة؟",
        ruleHintAr: "نبدأ بـ Does + فاعل + فعل مجرد",
        slots: [
          { text: "Does", roleAr: "أداة سؤال", tone: "aux" },
          { text: "she", roleAr: "فاعل", tone: "subject" },
          { text: "work", roleAr: "فعل مجرد", tone: "verb" },
          { text: "from home every Friday?", roleAr: "تكملة", tone: "rest" },
        ],
      },
      {
        id: "q-wh",
        labelAr: "سؤال (أين/متى)",
        ar: "لماذا تعمل من المنزل كل يوم جمعة؟",
        ruleHintAr: "أداة الاستفهام + does + فاعل + فعل مجرد",
        slots: [
          { text: "Why", roleAr: "استفهام", tone: "connector" },
          { text: "does", roleAr: "فعل مساعد", tone: "aux" },
          { text: "she", roleAr: "فاعل", tone: "subject" },
          { text: "work", roleAr: "فعل مجرد", tone: "verb" },
          { text: "from home every Friday?", roleAr: "تكملة", tone: "rest" },
        ],
      },
    ],
  },
  {
    id: "past-simple-transform",
    titleAr: "تحويل الماضي البسيط: إثبات ← نفي ← سؤال",
    group: "tense",
    noteAr: "أغلب الأخطاء تقع عند إبقاء الفعل ماضياً بعد did! القاعدة الذهبية: did / didn't + الفعل الأصلي دائماً.",
    variants: [
      {
        id: "aff",
        labelAr: "إثبات",
        ar: "هو حجز التذاكر ليلة أمس.",
        ruleHintAr: "فعل ماضٍ (booked)",
        slots: [
          { text: "He", roleAr: "فاعل", tone: "subject" },
          { text: "booked", roleAr: "فعل ماضٍ", tone: "verb" },
          { text: "the tickets last night.", roleAr: "تكملة", tone: "rest" },
        ],
      },
      {
        id: "neg",
        labelAr: "نفي",
        ar: "هو لم يحجز التذاكر ليلة أمس.",
        ruleHintAr: "didn't + الفعل الأصلي (book)",
        slots: [
          { text: "He", roleAr: "فاعل", tone: "subject" },
          { text: "didn't", roleAr: "نفي الماضي", tone: "aux" },
          { text: "book", roleAr: "فعل مجرد", tone: "verb" },
          { text: "the tickets last night.", roleAr: "تكملة", tone: "rest" },
        ],
      },
      {
        id: "q-yn",
        labelAr: "سؤال (هل)",
        ar: "هل حجز التذاكر ليلة أمس؟",
        ruleHintAr: "Did + فاعل + فعل مجرد",
        slots: [
          { text: "Did", roleAr: "سؤال ماضٍ", tone: "aux" },
          { text: "he", roleAr: "فاعل", tone: "subject" },
          { text: "book", roleAr: "فعل مجرد", tone: "verb" },
          { text: "the tickets last night?", roleAr: "تكملة", tone: "rest" },
        ],
      },
      {
        id: "q-wh",
        labelAr: "سؤال (متى)",
        ar: "متى حجز التذاكر؟",
        ruleHintAr: "When + did + فاعل + فعل مجرد",
        slots: [
          { text: "When", roleAr: "استفهام", tone: "connector" },
          { text: "did", roleAr: "سؤال ماضٍ", tone: "aux" },
          { text: "he", roleAr: "فاعل", tone: "subject" },
          { text: "book", roleAr: "فعل مجرد", tone: "verb" },
          { text: "the tickets?", roleAr: "تكملة", tone: "rest" },
        ],
      },
    ],
  },
  {
    id: "contrast-connectors",
    titleAr: "أدوات التناقض: although vs despite vs however",
    group: "connector",
    noteAr: "الفرق الجوهري: although يتبعها جملة كاملة (فاعل+فعل)، رغم نفس المعنى لكن despite يتبعها اسم أو -ing، أما however فتفصل بين جملتين!",
    variants: [
      {
        id: "although",
        labelAr: "Although",
        ar: "رغم أنه كان متعباً، أنهى التقرير.",
        ruleHintAr: "Although + فاعل + فعل (جملة كاملة)",
        slots: [
          { text: "Although", roleAr: "أداة ربط", tone: "connector" },
          { text: "he was tired,", roleAr: "جملة السبب", tone: "subject" },
          { text: "he finished the report.", roleAr: "النتيجة", tone: "rest" },
        ],
      },
      {
        id: "despite",
        labelAr: "Despite",
        ar: "على الرغم من تعبه، أنهى التقرير.",
        ruleHintAr: "Despite + اسم أو فعل-ing (بدون فاعل وفعل)",
        slots: [
          { text: "Despite", roleAr: "أداة ربط", tone: "connector" },
          { text: "being tired,", roleAr: "اسم / ing", tone: "verb" },
          { text: "he finished the report.", roleAr: "النتيجة", tone: "rest" },
        ],
      },
      {
        id: "however",
        labelAr: "However",
        ar: "كان متعباً. ومع ذلك، أنهى التقرير.",
        ruleHintAr: "جملة أولى. However, جملة ثانية",
        slots: [
          { text: "He was tired.", roleAr: "جملة أولى", tone: "subject" },
          { text: "However,", roleAr: "رابط مستقل", tone: "connector" },
          { text: "he finished the report.", roleAr: "جملة ثانية", tone: "rest" },
        ],
      },
    ],
  },
  {
    id: "condition-connectors",
    titleAr: "الشرط والاستثناء: unless vs if ... not vs provided that",
    group: "connector",
    noteAr: "كلمة unless تعني (إذا لم / ما لم)، لذا تأتي الجملة بعدها مثبتة دائماً بدون don't/didn't!",
    variants: [
      {
        id: "unless",
        labelAr: "Unless",
        ar: "ما لم نغادر الآن، سيفوتنا القطار.",
        ruleHintAr: "Unless + جملة مثبتة (معناها منفي تلقائياً)",
        slots: [
          { text: "Unless", roleAr: "ما لم", tone: "connector" },
          { text: "we leave now,", roleAr: "شرط مثبت", tone: "verb" },
          { text: "we'll miss the train.", roleAr: "النتيجة", tone: "rest" },
        ],
      },
      {
        id: "ifnot",
        labelAr: "If ... not",
        ar: "إذا لم نغادر الآن، سيفوتنا القطار.",
        ruleHintAr: "If + فاعل + نفي (don't)",
        slots: [
          { text: "If", roleAr: "إذا", tone: "connector" },
          { text: "we don't leave now,", roleAr: "شرط منفي", tone: "aux" },
          { text: "we'll miss the train.", roleAr: "النتيجة", tone: "rest" },
        ],
      },
      {
        id: "provided",
        labelAr: "Provided that",
        ar: "بشرط أن نغادر الآن، سنلحق بالقطار.",
        ruleHintAr: "Provided that + شرط لازم للنتيجة الإيجابية",
        slots: [
          { text: "Provided that", roleAr: "بشرط أن", tone: "connector" },
          { text: "we leave now,", roleAr: "الشرط", tone: "verb" },
          { text: "we'll catch the train.", roleAr: "النتيجة", tone: "rest" },
        ],
      },
    ],
  },
  {
    id: "purpose-connectors",
    titleAr: "التعليل والغرض: so that vs in order to",
    group: "connector",
    noteAr: "استخدم in order to قبل الفعل المجرد مباشرة، واستخدم so that عندما يكون لديك فاعل + can/will.",
    variants: [
      {
        id: "inorder",
        labelAr: "In order to",
        ar: "أستيقظ مبكراً لكي أقرأ قبل العمل.",
        ruleHintAr: "in order to + فعل مجرد",
        slots: [
          { text: "I wake up early", roleAr: "الفعل", tone: "subject" },
          { text: "in order to", roleAr: "لكي", tone: "connector" },
          { text: "read before work.", roleAr: "فعل مجرد", tone: "verb" },
        ],
      },
      {
        id: "sothat",
        labelAr: "So that",
        ar: "أستيقظ مبكراً حتى أتمكن من القراءة قبل العمل.",
        ruleHintAr: "so that + فاعل + can / could",
        slots: [
          { text: "I wake up early", roleAr: "الفعل", tone: "subject" },
          { text: "so that", roleAr: "حتى", tone: "connector" },
          { text: "I can", roleAr: "فاعل + استطاعة", tone: "aux" },
          { text: "read before work.", roleAr: "التكملة", tone: "rest" },
        ],
      },
    ],
  },
];

export const BUILDER_DRILLS: BuilderDrill[] = [
  // QUESTIONS (10)
  {
    id: "q-1",
    cat: "questions",
    targetTagAr: "سؤال في الماضي",
    promptAr: "أين وجدت مفاتيح السيارة؟",
    hintAr: "ابدأ بأداة الاستفهام ثم did ثم الفاعل والفعل المجرد.",
    tokens: ["Where", "did", "you", "find", "the car keys?"],
    distractors: ["found", "do"],
    diagnosticAr: "في سؤال الماضي نستخدم did ومعها يعود الفعل لأصله (find وليس found).",
  },
  {
    id: "q-2",
    cat: "questions",
    targetTagAr: "سؤال مهذب غير مباشر",
    promptAr: "هل يمكنك إخباري أين تقع محطة الحافلات؟",
    hintAr: "في السؤال غير المباشر بعد Could you tell me لا نستخدم is قبل الفاعل!",
    tokens: ["Could you tell me", "where", "the bus station", "is?"],
    distractors: ["is the bus station?"],
    diagnosticAr: "بعد Could you tell me يرجع ترتيب الجملة طبيعياً: الفاعل أولاً ثم الفعل (where the bus station is).",
  },
  {
    id: "q-3",
    cat: "questions",
    targetTagAr: "سؤال حاضر مستمر",
    promptAr: "كم ستبقى هنا في المدينة؟",
    hintAr: "استخدم How long مع المضارع المستمر للمستقبل القريب.",
    tokens: ["How long", "are", "you", "staying", "in the city?"],
    distractors: ["do", "stay"],
    diagnosticAr: "مع staying نحتاج الفعل المساعد are: How long are you staying...?",
  },
  {
    id: "q-4",
    cat: "questions",
    targetTagAr: "سؤال بالمفرد الغائب",
    promptAr: "متى يغادر القطار القادم؟",
    hintAr: "القطار مفرد غير عاقل (it) في الحاضر البسيط.",
    tokens: ["What time", "does", "the next train", "leave?"],
    distractors: ["do", "leaves?"],
    diagnosticAr: "لأن الفاعل مفرد (the next train) نستخدم does، ويبقى الفعل leave مجرداً بدون s.",
  },
  {
    id: "q-5",
    cat: "questions",
    targetTagAr: "سؤال خبرة (Have you ever)",
    promptAr: "هل سبق لك أن عملت عن بُعد من قبل؟",
    hintAr: "استخدم Have you ever + التصريف الثالث.",
    tokens: ["Have", "you", "ever", "worked", "remotely before?"],
    distractors: ["Did", "work"],
    diagnosticAr: "للسؤال عن التجارب السابقة طوال الحياة نستخدم Have you ever + التصريف الثالث.",
  },
  {
    id: "q-6",
    cat: "questions",
    targetTagAr: "سؤال بالطلب اللطيف",
    promptAr: "هل تمانع في خفض الصوت قليلاً؟",
    hintAr: "بعد Would you mind يأتي الفعل مع -ing.",
    tokens: ["Would you mind", "turning", "the volume", "down a bit?"],
    distractors: ["to turn", "turn"],
    diagnosticAr: "عبارة Would you mind يتبعها دائماً فعل مضاف له ing (turning).",
  },
  {
    id: "q-7",
    cat: "questions",
    targetTagAr: "سؤال عن التفضيل",
    promptAr: "أي خيار تفضل للغداء اليوم؟",
    hintAr: "استخدم Which + الاسم ثم do you prefer.",
    tokens: ["Which option", "do you", "prefer", "for lunch today?"],
    distractors: ["are you", "preferring"],
    diagnosticAr: "فعل prefer من أفعال التفضيل ويُستخدم في السؤال مع do you prefer.",
  },
  {
    id: "q-8",
    cat: "questions",
    targetTagAr: "سؤال عن المدة (How long did)",
    promptAr: "كم استغرقت منك الرحلة للوصول إلى هنا؟",
    hintAr: "استخدم How long did it take.",
    tokens: ["How long", "did", "it take", "you to get here?"],
    distractors: ["took", "does"],
    diagnosticAr: "في الماضي نستخدم did ثم الفعل المجرد take وليس took.",
  },

  // NEGATION (8)
  {
    id: "n-1",
    cat: "negation",
    targetTagAr: "نفي الماضي",
    promptAr: "لم أتلقَّ أي رسالة بريد منك هذا الصباح.",
    hintAr: "نفي الماضي البسيط مع الفعل الأصلي receive.",
    tokens: ["I", "didn't", "receive", "any email", "from you this morning."],
    distractors: ["received", "don't"],
    diagnosticAr: "بعد didn't نستخدم الفعل المجرد receive مع any في النفي.",
  },
  {
    id: "n-2",
    cat: "negation",
    targetTagAr: "نفي الحاضر مع مفرد",
    promptAr: "هذا التطبيق لا يحتاج اتصالاً دائماً بالإنترنت.",
    hintAr: "التطبيق مفرد، استخدم doesn't.",
    tokens: ["This app", "doesn't", "require", "a constant", "internet connection."],
    distractors: ["don't", "requires"],
    diagnosticAr: "المفرد الغائب يأخذ doesn't + الفعل مجرداً بدون s.",
  },
  {
    id: "n-3",
    cat: "negation",
    targetTagAr: "عدم الضرورة (don't have to)",
    promptAr: "لست مضطراً لدفع أي رسوم الآن.",
    hintAr: "استخدم don't have to بمعنى لا يلزمك.",
    tokens: ["You", "don't", "have to", "pay any fees", "right now."],
    distractors: ["mustn't", "haven't"],
    diagnosticAr: "don't have to تعني لست مضطراً (خيار)، بينما mustn't تعني ممنوع!",
  },
  {
    id: "n-4",
    cat: "negation",
    targetTagAr: "نفي المضارع التام (haven't ... yet)",
    promptAr: "لم أراجع المسودة النهائية بعد.",
    hintAr: "استخدم haven't + التصريف الثالث + yet.",
    tokens: ["I", "haven't", "reviewed", "the final draft", "yet."],
    distractors: ["didn't", "already"],
    diagnosticAr: "مع كلمة yet في آخر الجملة المنفية نستخدم haven't + التصريف الثالث.",
  },
  {
    id: "n-5",
    cat: "negation",
    targetTagAr: "نفي تام (neither / nor)",
    promptAr: "لا أنا ولا أخي نشرب القهوة ليلاً.",
    hintAr: "استخدم Neither ... nor + فعل مثبت لأن النفي موجود بالرابط!",
    tokens: ["Neither", "my brother", "nor I", "drink coffee", "at night."],
    distractors: ["don't drink", "or"],
    diagnosticAr: "صيغة Neither A nor B تحمل معنى النفي بذاتها، لذا يكون الفعل بعدها مثبتاً.",
  },
  {
    id: "n-6",
    cat: "negation",
    targetTagAr: "نفي المستقبل (won't be able to)",
    promptAr: "لن أتمكن من حضور اجتماع الغد.",
    hintAr: "نفي الاستطاعة في المستقبل: won't be able to.",
    tokens: ["I", "won't", "be able to", "attend", "tomorrow's meeting."],
    distractors: ["can't to", "will not can"],
    diagnosticAr: "لا يجوز جمع will not مع can؛ الصحيح دائماً won't be able to.",
  },

  // CONNECTORS (16)
  {
    id: "c-1",
    cat: "connectors",
    targetTagAr: "أداة الربط: although",
    promptAr: "رغم أن الإيجار كان مرتفعاً، استأجرنا الشقة لموقعها.",
    hintAr: "although + جملة كاملة ثم فاصلة ثم النتيجة.",
    tokens: ["Although", "the rent was high,", "we rented the apartment", "for its location."],
    distractors: ["Despite", "however"],
    diagnosticAr: "لأن لدينا فاعل وفعل (the rent was high) نستخدم Although وليس Despite.",
  },
  {
    id: "c-2",
    cat: "connectors",
    targetTagAr: "أداة الربط: despite",
    promptAr: "على الرغم من الازدحام المروري، وصلنا إلى المطار في الموعد.",
    hintAr: "Despite + اسم مباشر (بدون فعل).",
    tokens: ["Despite", "the heavy traffic,", "we arrived", "at the airport on time."],
    distractors: ["Although", "in spite"],
    diagnosticAr: "بعد Despite يأتي اسم أو شبه جملة اسمية (the heavy traffic) دون فاعل وفعل.",
  },
  {
    id: "c-3",
    cat: "connectors",
    targetTagAr: "أداة الربط: unless",
    promptAr: "لن تتحسن لغتك ما لم تتحدث يومياً بصوت عالٍ.",
    hintAr: "unless = إذا لم، ولا يدخل معها نفي don't.",
    tokens: ["Your language", "won't improve", "unless", "you speak out loud", "every day."],
    distractors: ["don't speak", "if"],
    diagnosticAr: "تذكّر: الجملة بعد unless مثبتة دائماً لأن unless نفسها تعني (إن لم).",
  },
  {
    id: "c-4",
    cat: "connectors",
    targetTagAr: "أداة الربط: however",
    promptAr: "الخطة تبدو جيدة؛ ومع ذلك، نحتاج إلى ميزانية إضافية.",
    hintAr: "however تأتي بعد نقطة أو فاصلة منقوطة وتُتبع بفاصلة.",
    tokens: ["The plan looks good;", "however,", "we need", "an extra budget."],
    distractors: ["although,", "despite"],
    diagnosticAr: "however تربط جملتين مستقلتين وتأتي متبوعة بفاصلة.",
  },
  {
    id: "c-5",
    cat: "connectors",
    targetTagAr: "أداة الربط: as soon as",
    promptAr: "اتصل بي بمجرد أن تهبط طائرتك.",
    hintAr: "بعد as soon as للمستقبل نستخدم الحاضر البسيط لا will!",
    tokens: ["Call me", "as soon as", "your plane", "lands."],
    distractors: ["will land", "until"],
    diagnosticAr: "في الروابط الزمنية (as soon as / when) نستخدم المضارع البسيط للإشارة للمستقبل.",
  },
  {
    id: "c-6",
    cat: "connectors",
    targetTagAr: "أداة الربط: while / whereas",
    promptAr: "بينما يفضل أخي العمل الصباحي، أركز أنا بشكل أفضل ليلاً.",
    hintAr: "استخدم While للمقارنة المباشرة بين شيئين.",
    tokens: ["While", "my brother prefers mornings,", "I focus better", "at night."],
    distractors: ["Despite", "unless"],
    diagnosticAr: "While أو Whereas ممتازة للمقارنة المتوازنة بين طرفين.",
  },
  {
    id: "c-7",
    cat: "connectors",
    targetTagAr: "أداة الربط: so that",
    promptAr: "أغلقتُ هاتفي لكي أتمكن من الدراسة بدون تشتيت.",
    hintAr: "so that + فاعل + could + فعل مجرد.",
    tokens: ["I turned off my phone", "so that", "I could study", "without distractions."],
    distractors: ["in order to I", "despite"],
    diagnosticAr: "مع وجود فاعل بعد الرابط (I could study) نستخدم so that وليس in order to.",
  },
  {
    id: "c-8",
    cat: "connectors",
    targetTagAr: "أداة الربط: in case",
    promptAr: "خذ معك مظلة تحسّباً لهطول المطر لاحقاً.",
    hintAr: "in case = تحسباً لـ / احتياطاً.",
    tokens: ["Take an umbrella", "in case", "it rains", "later."],
    distractors: ["unless", "will rain"],
    diagnosticAr: "in case تُستخدم للاستعداد المسبق لحدث محتمل ولا يتبعها will.",
  },
  {
    id: "c-9",
    cat: "connectors",
    targetTagAr: "أداة الربط: even though",
    promptAr: "ذهب إلى العمل حتى رغم أنه كان يشعر بالدوار.",
    hintAr: "even though أقوى من although لتأكيد التناقض الواقعي.",
    tokens: ["He went to work", "even though", "he felt", "dizzy."],
    distractors: ["despite", "even if"],
    diagnosticAr: "even though تصف حقيقة واقعة (كان يشعر بالدوار فعلاً)، بخلاف even if الافتراضية.",
  },
  {
    id: "c-10",
    cat: "connectors",
    targetTagAr: "أداة الربط: not only ... but also",
    promptAr: "هذا المساق لا يعلّم المفردات فحسب، بل يدرّب النطق أيضاً.",
    hintAr: "التوازن: Not only + فعل ... but also + فعل.",
    tokens: ["This course", "not only", "teaches vocabulary", "but also", "trains pronunciation."],
    distractors: ["and also", "despite"],
    diagnosticAr: "التركيبة المتلازمة الثابتة هي: not only ... but also.",
  },
  {
    id: "c-11",
    cat: "connectors",
    targetTagAr: "أداة الربط: due to",
    promptAr: "تأخرت الرحلة بسبب الضباب الكثيف.",
    hintAr: "due to يتبعها اسم، وليس جملة فعلية.",
    tokens: ["The flight", "was delayed", "due to", "thick fog."],
    distractors: ["because", "since"],
    diagnosticAr: "due to + اسم (thick fog)، أما because فتحتاج جملة كاملة (because there was...).",
  },
  {
    id: "c-12",
    cat: "connectors",
    targetTagAr: "أداة الربط: therefore / as a result",
    promptAr: "البيانات غير مكتملة؛ ولذلك نحتاج أسبوعاً إضافياً.",
    hintAr: "therefore تفيد النتيجة المنطقية.",
    tokens: ["The data is incomplete;", "therefore,", "we need", "an extra week."],
    distractors: ["however,", "although"],
    diagnosticAr: "however للتناقض، بينما therefore للنتيجة المباشرة.",
  },

  // MODALS (8)
  {
    id: "m-1",
    cat: "modals",
    targetTagAr: "النصيحة بالماضي (should have)",
    promptAr: "كان ينبغي علينا أن نحجز الطاولة مبكراً.",
    hintAr: "should have + التصريف الثالث للندم أو اللوم اللطيف.",
    tokens: ["We", "should have", "booked", "the table earlier."],
    distractors: ["should", "booking"],
    diagnosticAr: "للندم على شيء لم يقع في الماضي نستخدم should have + التصريف الثالث (booked).",
  },
  {
    id: "m-2",
    cat: "modals",
    targetTagAr: "التفضيل الشخصي (would rather)",
    promptAr: "أفضل البقاء في البيت الليلة على الخروج في البرد.",
    hintAr: "would rather + فعل مجرد بدون to ثم than.",
    tokens: ["I'd rather", "stay home", "tonight", "than go out", "in the cold."],
    distractors: ["to stay", "instead"],
    diagnosticAr: "بعد I'd rather يأتي الفعل مجرداً بدون to، ومع المقارنة نستخدم than.",
  },
  {
    id: "m-3",
    cat: "modals",
    targetTagAr: "الاحتمال المنطقي (must be)",
    promptAr: "لا بد أنك مرهق بعد تلك الرحلة الطويلة.",
    hintAr: "استنتاج قوي في الحاضر: must be + صفة.",
    tokens: ["You", "must be", "exhausted", "after that long flight."],
    distractors: ["must to be", "have to"],
    diagnosticAr: "للتخمين شبه المؤكد نقول must be + صفة، ولا نضع to بعد must.",
  },
  {
    id: "m-4",
    cat: "modals",
    targetTagAr: "عادة قديمة انتهت (used to)",
    promptAr: "اعتدتُ شرب ثلاثة فناجين قهوة يومياً، لكنني توقفت.",
    hintAr: "used to + فعل مجرد.",
    tokens: ["I", "used to", "drink", "three cups of coffee", "a day."],
    distractors: ["using to", "drank"],
    diagnosticAr: "عبارة used to يتبعها دائماً الفعل المجرد drink.",
  },
  {
    id: "m-5",
    cat: "modals",
    targetTagAr: "اقتراح مهذب (might want to)",
    promptAr: "ربما يجدر بك حفظ نسخة احتياطية قبل التحديث.",
    hintAr: "You might want to + فعل مجرد.",
    tokens: ["You", "might want to", "save a backup", "before updating."],
    distractors: ["should to", "musting"],
    diagnosticAr: "صيغة You might want to أرقى وأخف طريقة لتقديم نصيحة عملية.",
  },

  // CONDITIONALS (6)
  {
    id: "cd-1",
    cat: "conditionals",
    targetTagAr: "الشرطية الثانية (تخيل الحاضر)",
    promptAr: "لو كان عندي وقت إضافي، لتعلمت الطبخ الإيطالي.",
    hintAr: "If + ماضٍ بسيط ... would + فعل مجرد.",
    tokens: ["If I", "had", "more free time,", "I would learn", "Italian cooking."],
    distractors: ["have", "will learn"],
    diagnosticAr: "للمواقف غير المتحققة الآن نستخدم الماضي في جملة if مع would في النتيجة.",
  },
  {
    id: "cd-2",
    cat: "conditionals",
    targetTagAr: "الشرطية الأولى (واقعي)",
    promptAr: "إذا أنهينا العرض مبكراً، سنحتفل في المقهى.",
    hintAr: "If + حاضر بسيط ... will + فعل مجرد.",
    tokens: ["If we", "finish the presentation", "early,", "we will celebrate", "at the cafe."],
    distractors: ["will finish", "would celebrate"],
    diagnosticAr: "لا نضع will داخل جملة if في الشرطية الأولى؛ نضعها في جملة النتيجة فقط.",
  },
  {
    id: "cd-3",
    cat: "conditionals",
    targetTagAr: "المبني للمجهول",
    promptAr: "سيتم إرسال تأكيد الحجز إلى بريدك فوراً.",
    hintAr: "will be + التصريف الثالث (sent).",
    tokens: ["The booking confirmation", "will be", "sent", "to your email", "shortly."],
    distractors: ["will send", "sending"],
    diagnosticAr: "عندما لا نركز على الفاعل (المبني للمجهول مستقبلاً) نستخدم will be + التصريف الثالث.",
  },
  {
    id: "cd-4",
    cat: "conditionals",
    targetTagAr: "الشرطية الثالثة (تخيل الماضي)",
    promptAr: "لو أننا تحققنا من الخريطة، لما تهنا في الطريق.",
    hintAr: "If + had checked ... wouldn't have + تصريف ثالث.",
    tokens: ["If we", "had checked", "the map,", "we wouldn't have", "gotten lost."],
    distractors: ["checked", "won't have"],
    diagnosticAr: "لتمني عكس ما وقع في الماضي: had + P.P مع would/wouldn't have + P.P.",
  },
];
