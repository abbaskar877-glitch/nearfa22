export type CefrLevelId = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type BuilderCategory = "all" | "statements" | "questions" | "negation" | "connectors" | "modals";
export type SlotTone = "subject" | "aux" | "verb" | "connector" | "rest";

export interface FormulaSlot {
  text: string;
  roleAr: string;
  tone: SlotTone;
}

export interface FormulaVariant {
  id: "affirmative" | "negative" | "question" | "connector";
  labelAr: string;
  slots: FormulaSlot[];
  ar: string;
  ruleHintAr: string;
}

export interface LanguageGrammarBlueprint {
  langGroup: string;
  wordOrderTag: string;
  orderLabelAr: string;
  howToFormAr: string;
  questionRuleAr: string;
  negationRuleAr: string;
  connectorRuleAr: string;
  variants: FormulaVariant[];
  needsDynamicTranslation?: boolean;
}

export const CEFR_LEVELS: Array<{ id: CefrLevelId; labelAr: string; descAr: string }> = [
  { id: "A1", labelAr: "A1 مبتدئ", descAr: "جمل قصيرة مباشرة (٣–٥ كلمات)" },
  { id: "A2", labelAr: "A2 أساسي", descAr: "حوار يومي وسؤال ونفي بسيط" },
  { id: "B1", labelAr: "B1 متوسط", descAr: "ربط أفكار وعبارات عملية" },
  { id: "B2", labelAr: "B2 فوق المتوسط", descAr: "أدوات ربط وشرط واستدراك" },
  { id: "C1", labelAr: "C1 متقدم", descAr: "تراكيب مرنة ولغة عمل وثقافة" },
  { id: "C2", labelAr: "C2 إتقان", descAr: "صياغات بلاغية ومعقدة عالية" },
];

export const BUILDER_CATEGORIES: Array<{ id: BuilderCategory; labelAr: string }> = [
  { id: "all", labelAr: "الكل" },
  { id: "statements", labelAr: "الجملة الأساسية" },
  { id: "questions", labelAr: "صياغة السؤال" },
  { id: "negation", labelAr: "النفي الصحيح" },
  { id: "connectors", labelAr: "أدوات الربط" },
  { id: "modals", labelAr: "الاحتمال والشرط" },
];

const NATIVE_BLUEPRINTS: Record<string, LanguageGrammarBlueprint> = {
  en: {
    langGroup: "English",
    wordOrderTag: "SVO",
    orderLabelAr: "فاعل + فعل + مفعول وتكملة (SVO)",
    howToFormAr: "ابدأ دائماً بالفاعل ثم الفعل مباشرة. الصفة تسبق الاسم في الإنجليزية عكس العربية، ولا تبدأ الجملة بالفعل أبداً إلا في الأمر.",
    questionRuleAr: "في السؤال: نُقدّم الفعل المساعد (Do / Does / Did / Can / Are) قبل الفاعل، ويعود الفعل الرئيسي بعدهما للمصدر المجرد تماماً.",
    negationRuleAr: "في النفي: نضع (don't / doesn't / didn't / can't) بين الفاعل والفعل، مع إرجاع الفعل الأصلي للمصدر دون -s أو ماضي.",
    connectorRuleAr: "أدوات مثل Although / Unless / Even if تربط جملتين كاملتين؛ أمّا Despite فيتبعها اسم أو فعل+ing، وHowever تبدأ جملة مستقلة بعد نقطة أو فاصلة منقوطة.",
    variants: [
      {
        id: "affirmative",
        labelAr: "جملة مثبتة",
        slots: [
          { text: "She", roleAr: "الفاعل", tone: "subject" },
          { text: "checks", roleAr: "الفعل", tone: "verb" },
          { text: "every email", roleAr: "المفعول", tone: "rest" },
          { text: "early", roleAr: "الزمان", tone: "rest" },
        ],
        ar: "هي تتفقد كل رسالة بريد باكراً.",
        ruleHintAr: "الفاعل المفرد (She) يضيف -s للفعل في المضارع البسيط.",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "She", roleAr: "الفاعل", tone: "subject" },
          { text: "doesn't", roleAr: "مساعد النفي", tone: "aux" },
          { text: "check", roleAr: "فعل مجرد!", tone: "verb" },
          { text: "emails late", roleAr: "التكملة", tone: "rest" },
        ],
        ar: "هي لا تتفقد رسائل البريد متأخراً.",
        ruleHintAr: "بوجود doesn't يُحذف حرف -s من check فوراً.",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "Does", roleAr: "مساعد السؤال", tone: "aux" },
          { text: "she", roleAr: "الفاعل", tone: "subject" },
          { text: "check", roleAr: "فعل مجرد!", tone: "verb" },
          { text: "her emails?", roleAr: "التكملة", tone: "rest" },
        ],
        ar: "هل تتفقد رسائلها؟",
        ruleHintAr: "يتقدم Does أول الجملة ويبقى الفعل check مجرداً بلا إضافات.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "Although", roleAr: "أداة ربط", tone: "connector" },
          { text: "it rained,", roleAr: "جملة أولى", tone: "rest" },
          { text: "she", roleAr: "الفاعل", tone: "subject" },
          { text: "walked", roleAr: "الفعل", tone: "verb" },
          { text: "to work", roleAr: "النتيجة", tone: "rest" },
        ],
        ar: "رغم أنها أمطرت، مشت إلى العمل.",
        ruleHintAr: "لا نستخدم but أبداً بعد although في نفس الجملة الإنجليزية.",
      },
    ],
  },
  fr: {
    langGroup: "Français",
    wordOrderTag: "SVO",
    orderLabelAr: "فاعل + فعل مصرّف + مفعول (SVO)",
    howToFormAr: "الفرنسية تتبع (فاعل + فعل + مفعول)، لكن الضمائر المفعولة القصيرة (me, te, le, la) تسبق الفعل! والصفة تتبع الاسم غالباً.",
    questionRuleAr: "للسؤال الطبيعي اليومي أضف (Est-ce que) في البداية بدون تغيير ترتيب الكلمات، أو اقلب (الفعل-الفاعل) رسمياً مثل: Parlez-vous...؟",
    negationRuleAr: "النفي الفرنسي شطيرة ثنائية (ne ... pas) تُحيط بالفعل المصرّف مباشرة: Je ne sais pas. وفي الشارع قد تُحذف ne سماعياً.",
    connectorRuleAr: "أدوات مثل bien que (رغم أن) وà moins que (ما لم) ترفع ما بعدها للمنصوب Subjonctif، أما cependant (مع ذلك) فتُبقي الفعل عادياً.",
    variants: [
      {
        id: "affirmative",
        labelAr: "جملة مثبتة",
        slots: [
          { text: "Elle", roleAr: "الفاعل", tone: "subject" },
          { text: "lit", roleAr: "الفعل", tone: "verb" },
          { text: "un livre", roleAr: "المفعول", tone: "rest" },
          { text: "le soir", roleAr: "الزمان", tone: "rest" },
        ],
        ar: "هي تقرأ كتاباً في المساء.",
        ruleHintAr: "ترتيب مباشر بسيط: فاعل + فعل مصرف + اسم.",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "Elle", roleAr: "الفاعل", tone: "subject" },
          { text: "ne", roleAr: "بداية النفي", tone: "aux" },
          { text: "lit", roleAr: "الفعل", tone: "verb" },
          { text: "pas", roleAr: "قفل النفي", tone: "aux" },
          { text: "ce soir", roleAr: "التكملة", tone: "rest" },
        ],
        ar: "هي لا تقرأ هذا المساء.",
        ruleHintAr: "الفعل المصرّف محصور دائماً بين (ne) و(pas).",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "Est-ce que", roleAr: "أداة سؤال", tone: "aux" },
          { text: "tu", roleAr: "الفاعل", tone: "subject" },
          { text: "comprends", roleAr: "الفعل", tone: "verb" },
          { text: "la règle ?", roleAr: "المفعول", tone: "rest" },
        ],
        ar: "هل تفهم القاعدة؟",
        ruleHintAr: "إضافة Est-ce que أول الجملة تحوّل أي عبارة إلى سؤال مهذب فوراً.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "Même si", roleAr: "أداة ربط", tone: "connector" },
          { text: "il pleut,", roleAr: "شرط/استدراك", tone: "rest" },
          { text: "nous", roleAr: "الفاعل", tone: "subject" },
          { text: "sortons", roleAr: "الفعل", tone: "verb" },
          { text: "ensemble", roleAr: "التكملة", tone: "rest" },
        ],
        ar: "حتى لو أمطرت، سنخرج معاً.",
        ruleHintAr: "مع Même si يبقى الفعل في المضارع العادي بدون تعقيد.",
      },
    ],
  },
  de: {
    langGroup: "Deutsch",
    wordOrderTag: "V2 / Verb-Final",
    orderLabelAr: "الألمانية: الفعل المصرّف دائماً في المركز رقم ٢ (V2)",
    howToFormAr: "أهم قاعدة في الألمانية: الفعل المصرّف يحتل الخانة الثانية دائماً! إن بدأت بالزمان (Heute = اليوم)، ينتقل الفاعل للخانة الثالثة ليبقى الفعل ثانياً.",
    questionRuleAr: "في سؤال نعم/لا: يقفز الفعل المصرّف إلى الخانة رقم ١ في أول الجملة مباشرة (بدون كلمة هل أو Do).",
    negationRuleAr: "تُنفى الأسماء بـ kein/keine (مثل kein Geld = لا مال)، وتُنفى الأفعال والصفات بـ nicht التي توضع غالباً قرب نهاية الجملة.",
    connectorRuleAr: "الروابط التابعة (weil لأن، obwohl رغم، wenn إذا) ترمي الفعل المصرّف إلى آخر الجملة تماماً! أما aber / denn / deshalb فلا تغيّر القاعدة.",
    variants: [
      {
        id: "affirmative",
        labelAr: "قاعدة V2",
        slots: [
          { text: "Heute", roleAr: "١. الزمان", tone: "rest" },
          { text: "lernt", roleAr: "٢. الفعل حتماً!", tone: "verb" },
          { text: "er", roleAr: "٣. الفاعل", tone: "subject" },
          { text: "Deutsch", roleAr: "٤. المفعول", tone: "rest" },
        ],
        ar: "اليوم هو يتعلم الألمانية.",
        ruleHintAr: "بما أن 'Heute' أخذ الخانة ١، بقي الفعل 'lernt' في الخانة ٢ وتأخر الفاعل.",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "Ich", roleAr: "الفاعل", tone: "subject" },
          { text: "habe", roleAr: "٢. الفعل", tone: "verb" },
          { text: "heute", roleAr: "الزمان", tone: "rest" },
          { text: "keine Zeit", roleAr: "نفي الاسم", tone: "aux" },
        ],
        ar: "ليس لدي وقت اليوم.",
        ruleHintAr: "نفي الاسم النكرة (Zeit) يستخدم keine بدل nicht.",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "Hast", roleAr: "١. الفعل أولاً!", tone: "verb" },
          { text: "du", roleAr: "٢. الفاعل", tone: "subject" },
          { text: "morgen", roleAr: "الزمان", tone: "rest" },
          { text: "einen Termin?", roleAr: "التكملة", tone: "rest" },
        ],
        ar: "هل لديك موعد غداً؟",
        ruleHintAr: "سؤال نعم/لا يضع الفعل المصرف في المرتبة الأولى فوراً.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "Obwohl", roleAr: "رابط تابع", tone: "connector" },
          { text: "es kalt", roleAr: "الفاعل والصفة", tone: "rest" },
          { text: "ist,", roleAr: "الفعل للآخر!", tone: "verb" },
          { text: "gehen wir", roleAr: "الفعل ٢ ثم الفاعل", tone: "subject" },
          { text: "spazieren", roleAr: "المكمل", tone: "rest" },
        ],
        ar: "رغم أنه بارد، نخرج للتنزه.",
        ruleHintAr: "بعد obwohl انتقل الفعل (ist) لنهاية الجملة الفرعية!",
      },
    ],
  },
  tr: {
    langGroup: "Türkçe",
    wordOrderTag: "SOV",
    orderLabelAr: "التركية: الفاعل + المفعول/الزمان + الفعل في النهاية (SOV)",
    howToFormAr: "التركية لغة لواحق (Agglutinative) تقرأ الفكرة وتضع الفعل في آخر الجملة دائماً! الضمائر (بن/سن) تُفهم من لاحقة الفعل ويمكن حذفها.",
    questionRuleAr: "السؤال يتكون بإضافة اللاحقة الصوتية المنفصلة (mı / mi / mu / mü) حسب التوافق الصوتي قبل نهاية الجملة.",
    negationRuleAr: "نفي الفعل بإدخال (-ma / -me) أو (-mı / -mi) داخل الفعل مباشرة: gidiyorum (أذهب) ← gitmiyorum (لا أذهب). وللأسماء نستخدم değil.",
    connectorRuleAr: "في الجمل المركبة، تسبق جملة السبب أو الشرط النتيجة غالباً باستخدام (için = لـ / rağmen = رغم / -sa = لو) بينما يبقى الفعل في ختام الفكرة.",
    variants: [
      {
        id: "affirmative",
        labelAr: "جملة مثبتة",
        slots: [
          { text: "Ben", roleAr: "الفاعل", tone: "subject" },
          { text: "her sabah", roleAr: "الزمان", tone: "rest" },
          { text: "kahve", roleAr: "المفعول", tone: "rest" },
          { text: "içiyorum", roleAr: "الفعل في الآخر!", tone: "verb" },
        ],
        ar: "أنا أشرب القهوة كل صباح.",
        ruleHintAr: "اللاحقة (-um) في نهاية içiyorum تدل على (أنا) بالفعل.",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "Bugün", roleAr: "الزمان", tone: "rest" },
          { text: "ofise", roleAr: "المكان", tone: "rest" },
          { text: "git-mi-yorum", roleAr: "نفي داخل الفعل!", tone: "aux" },
        ],
        ar: "لا أذهب إلى المكتب اليوم.",
        ruleHintAr: "اللاحقة (mi) داخل الفعل تنفي حدوثه قبل لاحقة الزمن والشخص.",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "Sen", roleAr: "الفاعل", tone: "subject" },
          { text: "yarın", roleAr: "الزمان", tone: "rest" },
          { text: "müsait", roleAr: "الصفة", tone: "rest" },
          { text: "misin?", roleAr: "أداة السؤال!", tone: "aux" },
        ],
        ar: "هل أنت متاح غداً؟",
        ruleHintAr: "كلمة misin تتبع التوافق الصوتي لآخر حرف في müsait.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "Yağmura", roleAr: "المطر + لـ", tone: "rest" },
          { text: "rağmen", roleAr: "رغم (أداة ربط)", tone: "connector" },
          { text: "zamanında", roleAr: "في الموعد", tone: "rest" },
          { text: "geldik", roleAr: "الفعل بالآخر", tone: "verb" },
        ],
        ar: "رغم المطر، جئنا في الموعد.",
        ruleHintAr: "أداة الربط (rağmen = رغم) تأتي بعد الاسم لا قبله كما بالعربية!",
      },
    ],
  },
  es: {
    langGroup: "Español",
    wordOrderTag: "SVO",
    orderLabelAr: "فاعل (اختياري) + فعل مصرف + مفعول (SVO)",
    howToFormAr: "نهاية الفعل في الإسبانية تكشف الفاعل (hablo أنا، hablas أنت)، لذا غالباً يُحذف الضمير. وتستخدم فعلين للكينونة: ser للصفات الدائمة وestar للحالة والموقع.",
    questionRuleAr: "أبسط لغة في السؤال: لا تحتاج do أو أدوات مساعدة! فقط اكتب علامة (¿) بالبداية وارفع نغمة الصوت في النهاية: ¿Trabajas hoy?",
    negationRuleAr: "ضع كلمة واحدة (no) قبل الفعل مباشرة دائماً: No entiendo (لا أفهم). كما تُستخدم الجمل المزدوجة النفي عاديًا مثل No veo nada.",
    connectorRuleAr: "الروابط (aunque رغم أن، sin embargo مع ذلك، porque لأن) تربط الجمل بسلاسة؛ وعند الاحتمال غير المؤكد بعد aunque نستخدم صيغة Subjuntivo.",
    variants: [
      {
        id: "affirmative",
        labelAr: "جملة مثبتة",
        slots: [
          { text: "(Yo)", roleAr: "فاعل اختياري", tone: "subject" },
          { text: "estudio", roleAr: "الفعل المصرف", tone: "verb" },
          { text: "español", roleAr: "المفعول", tone: "rest" },
          { text: "cada día", roleAr: "الزمان", tone: "rest" },
        ],
        ar: "أدرس الإسبانية كل يوم.",
        ruleHintAr: "نهاية -o في estudio تدل وحدها على المتكلم المفرد.",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "No", roleAr: "النفي قبل الفعل", tone: "aux" },
          { text: "tengo", roleAr: "الفعل", tone: "verb" },
          { text: "prisa", roleAr: "المفعول", tone: "rest" },
          { text: "ahora", roleAr: "الزمان", tone: "rest" },
        ],
        ar: "لست مستعجلاً الآن.",
        ruleHintAr: "كلمة No تسبق الفعل المصرف مباشرة بلا أي فاصل.",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "¿", roleAr: "بدء السؤال", tone: "aux" },
          { text: "Puedes", roleAr: "الفعل", tone: "verb" },
          { text: "hablar", roleAr: "المصدر", tone: "rest" },
          { text: "más lento?", roleAr: "الظرف", tone: "rest" },
        ],
        ar: "هل يمكنك التحدث أبطأ؟",
        ruleHintAr: "نفس ترتيب الجملة العادية مع رفع نبرة النهاية.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "Aunque", roleAr: "رغم أن", tone: "connector" },
          { text: "llueve,", roleAr: "الحدث", tone: "rest" },
          { text: "salimos", roleAr: "الفعل", tone: "verb" },
          { text: "a caminar", roleAr: "النتيجة", tone: "rest" },
        ],
        ar: "رغم أنها تمطر، نخرج للمشي.",
        ruleHintAr: "حقيقة واقعة الآن تتبعها صيغة المضارع البسيط.",
      },
    ],
  },
  ja: {
    langGroup: "日本語",
    wordOrderTag: "SOV + Particles",
    orderLabelAr: "اليابانية: الموضوع (は) + التفاصيل + الفعل في الآخر (SOV)",
    howToFormAr: "كل كلمة تُوسَم بـ'جزيئة' تحدد وظيفتها: は للموضوع، を للمفعول، に للوجهة والوقت. الفعل دائماً في آخر الجملة ولا يتغير حسب الجمع أو الجنس!",
    questionRuleAr: "تحويل أي جملة مهذبة إلى سؤال يكفي فيه إضافة الحرف (か ka) في آخر الجملة فقط: わかります (أفهم) ← わかりますか (هل تفهم؟).",
    negationRuleAr: "النفي المهذب يغيّر نهاية الفعل من (-ます -masu) إلى (-ません -masen). وفي الماضي يصبح (-ませんでした).",
    connectorRuleAr: "أدوات الربط (けど / が = لكن، から = لأن، のに = رغم) تأتي في نهاية الجملة الأولى لربطها بالثانية عكس الإنجليزية!",
    variants: [
      {
        id: "affirmative",
        labelAr: "جملة مثبتة",
        slots: [
          { text: "私は", roleAr: "الموضوع + は", tone: "subject" },
          { text: "日本語を", roleAr: "المفعول + を", tone: "rest" },
          { text: "勉強します", roleAr: "الفعل بالآخر", tone: "verb" },
        ],
        ar: "أنا أدرس اليابانية.",
        ruleHintAr: "الجزيئة を تحدد المفعول به، والفعل يختم الجملة.",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "今日は", roleAr: "اليوم + は", tone: "rest" },
          { text: "仕事に", roleAr: "الوجهة + に", tone: "rest" },
          { text: "行きません", roleAr: "فعل منفي!", tone: "aux" },
        ],
        ar: "اليوم لن أذهب إلى العمل.",
        ruleHintAr: "استبدال -ます بـ -ません ينفي الفعل بأسلوب مهذب.",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "駅は", roleAr: "المحطة + は", tone: "subject" },
          { text: "どこ", roleAr: "أين", tone: "rest" },
          { text: "ですか", roleAr: "نهاية السؤال!", tone: "aux" },
        ],
        ar: "أين المحطة؟",
        ruleHintAr: "إضافة か نهاية الجملة تعمل تماماً مثل علامة الاستفهام.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "雨が降っている", roleAr: "يمطر", tone: "rest" },
          { text: "けれど、", roleAr: "لكن (بنهاية ١)", tone: "connector" },
          { text: "出かけます", roleAr: "سنخرج", tone: "verb" },
        ],
        ar: "رغم أنه يمطر، سنخرج.",
        ruleHintAr: "الرابط けれど يلتصق بنهاية الفكرة الأولى.",
      },
    ],
  },
  ko: {
    langGroup: "한국어",
    wordOrderTag: "SOV + Markers",
    orderLabelAr: "الكورية: الفاعل (은/는) + المفعول (을/를) + الفعل بالآخر (SOV)",
    howToFormAr: "الكورية قريبة في بنائها من اليابانية والتركية: الفعل يختتم الجملة دائماً، وتلتصق بالأسماء علامات قصيرة تحدد الفاعل والمفعول والمكان.",
    questionRuleAr: "في الكلام اليومي المهذب (-요)، فقط ارفع نبرة صوتك بنهاية الجملة لتصبح سؤالاً؛ وفي الصيغة الرسمية استبدل (-ㅂ니다) بـ (-ㅂ니까?).",
    negationRuleAr: "للنفي السهل نضع كلمة (안 = لا) قبل الفعل مباشرة، أو نُلحق بنهاية الجذر (-지 않아요).",
    connectorRuleAr: "الروابط تلتصق بجذر الفعل الأول مثل (-지만 = لكن/رغم) و (-니까 = لأن) و (-면 = إذا).",
    variants: [
      {
        id: "affirmative",
        labelAr: "جملة مثبتة",
        slots: [
          { text: "저는", roleAr: "أنا (فاعل)", tone: "subject" },
          { text: "매일", roleAr: "كل يوم", tone: "rest" },
          { text: "한국어를", roleAr: "المفعول", tone: "rest" },
          { text: "공부해요", roleAr: "الفعل بالآخر", tone: "verb" },
        ],
        ar: "أنا أدرس الكورية كل يوم.",
        ruleHintAr: "الفعل يأتي في آخر الجملة وتسبقه التكملة والمفعول.",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "오늘은", roleAr: "اليوم", tone: "rest" },
          { text: "커피를", roleAr: "القهوة", tone: "rest" },
          { text: "안", roleAr: "نفي قبل الفعل", tone: "aux" },
          { text: "마셔요", roleAr: "أشرب", tone: "verb" },
        ],
        ar: "اليوم لا أشرب قهوة.",
        ruleHintAr: "كلمة 안 توضع مباشرة قبل الفعل لنفيه ببساطة.",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "지금", roleAr: "الآن", tone: "rest" },
          { text: "시간", roleAr: "وقت", tone: "rest" },
          { text: "있어요?", roleAr: "رفع النبرة = سؤال!", tone: "verb" },
        ],
        ar: "هل لديك وقت الآن؟",
        ruleHintAr: "نفس الجملة المثبتة تماماً مع نبرة استفهام.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "비가 오", roleAr: "تمطر", tone: "rest" },
          { text: "지만,", roleAr: "لكن/رغم (ملتصق)", tone: "connector" },
          { text: "밖에 나가요", roleAr: "سنخرج", tone: "verb" },
        ],
        ar: "رغم أنها تمطر، نخرج للخارج.",
        ruleHintAr: "اللاحقة -지만 تربط التناقض مباشرة بجذر الفعل الأول.",
      },
    ],
  },
  zh: {
    langGroup: "中文",
    wordOrderTag: "SVO + Time-First",
    orderLabelAr: "الصينية: الفاعل + الزمان + المكان + الفعل + المفعول (SVO)",
    howToFormAr: "خبر سار: الصينية بلا تصريف أفعال ولا جمع ولا تذكير! الزمن يُفهم من ظرف الزمان أو جزيئة صغيرة مثل (了) للماضي، والزمان والمكان يسبقان الفعل دائماً.",
    questionRuleAr: "للسؤال هل؟ أضف (吗 ma) في آخر أي جملة. أو كرر الفعل (هل تذهب أم لا: 去不去؟).",
    negationRuleAr: "نستخدم (不 bù) لنفي الحاضر والعادة والمستقبل، ونستخدم (没 méi) حصراً لنفي الماضي أو الامتلاك (没有).",
    connectorRuleAr: "الصينية تحب أزواج الربط! مثل: 虽然 ... 但是 (رغم ... لكن)، 因为 ... 所以 (لأن ... لذا) معاً في نفس الجملة عكس الإنجليزية!",
    variants: [
      {
        id: "affirmative",
        labelAr: "جملة مثبتة",
        slots: [
          { text: "我", roleAr: "الفاعل", tone: "subject" },
          { text: "每天早上", roleAr: "الزمان قبل الفعل!", tone: "rest" },
          { text: "学", roleAr: "فعل بلا تصريف", tone: "verb" },
          { text: "中文", roleAr: "المفعول", tone: "rest" },
        ],
        ar: "أنا أدرس الصينية كل صباح.",
        ruleHintAr: "الزمان في الصينية يسبق الفعل ولا يذهب لآخر الجملة.",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "我", roleAr: "الفاعل", tone: "subject" },
          { text: "今天", roleAr: "اليوم", tone: "rest" },
          { text: "不", roleAr: "نفي الحاضر", tone: "aux" },
          { text: "去办公室", roleAr: "الذهاب للمكتب", tone: "verb" },
        ],
        ar: "اليوم لن أذهب للمكتب.",
        ruleHintAr: "أداة النفي 不 تسبق الفعل مباشرة.",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "你", roleAr: "أنت", tone: "subject" },
          { text: "明天", roleAr: "غداً", tone: "rest" },
          { text: "有空", roleAr: "متاح", tone: "verb" },
          { text: "吗？", roleAr: "هل (بنهاية الجملة)", tone: "aux" },
        ],
        ar: "هل أنت متفرغ غداً؟",
        ruleHintAr: "إضافة 吗 بالختام يحول أي عبارة لسؤال هل.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "虽然", roleAr: "رغم أن", tone: "connector" },
          { text: "下雨，", roleAr: "تمطر", tone: "rest" },
          { text: "但是", roleAr: "لكن (مطلوبة!)", tone: "connector" },
          { text: "我们还是去", roleAr: "سنذهب مع ذلك", tone: "verb" },
        ],
        ar: "رغم أنها تمطر، لكننا ذاهبون.",
        ruleHintAr: "على عكس الإنجليزية، الصينية تفضل جمع 虽然 مع 但是 معاً!",
      },
    ],
  },
  ru: {
    langGroup: "Русский",
    wordOrderTag: "Flexible SVO",
    orderLabelAr: "الروسية: ترتيب مرن (SVO أساساً) + حذف (يكون) بالحاضر",
    howToFormAr: "الروسية مرنة الترتيب لأن نهايات الأسماء (الحالات الإعرابية 6) تكشف الفاعل والمفعول. وأهم سمة: لا نستخدم كلمة (am/is/are) في المضارع أبداً!",
    questionRuleAr: "السؤال المباشر لا يضيف كلمات: نفس الجملة مع رفع النبرة على الكلمة المقصود السؤال عنها، أو أدوات (Кто من / Где أين / Почему لماذا).",
    negationRuleAr: "ضع كلمة (не) قبل الفعل أو الصفة مباشرة: Я не знаю (أنا لا أعرف). ولغياب الشيء نستخدم (нет + المضاف إليه).",
    connectorRuleAr: "الروابط (хотя رغم، однако مع ذلك، если إذا، чтобы لكي) تأتي بوضوح بين الجملتين مفصولة بفاصلة إلزامية دائماً في الروسية!",
    variants: [
      {
        id: "affirmative",
        labelAr: "جملة مثبتة",
        slots: [
          { text: "Я", roleAr: "أنا", tone: "subject" },
          { text: "(—)", roleAr: "بدون فعل يكون!", tone: "aux" },
          { text: "готов", roleAr: "الصفة", tone: "verb" },
          { text: "работать", roleAr: "التكملة", tone: "rest" },
        ],
        ar: "أنا مستعد للعمل.",
        ruleHintAr: "في المضارع تُحذف كلمة 'أكون' تماماً بين الضمير والصفة.",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "Я", roleAr: "أنا", tone: "subject" },
          { text: "не", roleAr: "لا", tone: "aux" },
          { text: "понимаю", roleAr: "أفهم", tone: "verb" },
          { text: "это правило", roleAr: "القاعدة", tone: "rest" },
        ],
        ar: "لا أفهم هذه القاعدة.",
        ruleHintAr: "كلمة не تسبق الفعل مباشرة.",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "Ты", roleAr: "أنت", tone: "subject" },
          { text: "идёшь?", roleAr: "تذهب (برفع النبرة)", tone: "verb" },
          { text: "сегодня", roleAr: "اليوم", tone: "rest" },
        ],
        ar: "هل أنت ذاهب اليوم؟",
        ruleHintAr: "رفع النبرة على الفعل هو الذي يحول الخبر إلى سؤال.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "Хотя", roleAr: "رغم أن", tone: "connector" },
          { text: "идёт дождь,", roleAr: "تمطر (فاصلة واجبة)", tone: "rest" },
          { text: "мы идём", roleAr: "نحن ذاهبون", tone: "verb" },
          { text: "гулять", roleAr: "للمشي", tone: "rest" },
        ],
        ar: "رغم أنه يمطر، سنذهب للمشي.",
        ruleHintAr: "الفاصلة قبل/بعد الجمل التابعة إلزامية دائماً في الترقيم الروسي.",
      },
    ],
  },
  fa: {
    langGroup: "فارسی",
    wordOrderTag: "SOV",
    orderLabelAr: "الفارسية: الفاعل + الزمان/المفعول + الفعل بالآخر (SOV)",
    howToFormAr: "الفارسية سهلة الجنس (لا تذكير ولا تأنيث!)، وتضع الفعل في نهاية الجملة. وعند تحديد مفعول به معيّن تُضاف له الكلمة القصيرة (را).",
    questionRuleAr: "يمكن بدء السؤال بـ (آیا = هل) في البداية أو رفع نبرة النهاية فقط في الحديث اليومي، والفعل يبقى بالآخر.",
    negationRuleAr: "نفي الفعل بإلصاق الحرف (نـ) في بدايته مباشرة: می‌روم (أذهب) ← نمی‌روم (لا أذهب). وبسيط جداً بلا استثناءات!",
    connectorRuleAr: "أدوات الربط مثل (با اینکه = رغم أن، اگرچه = ولو، اما = لكن، چون = لأن) تقود الجملة بسلاسة مع الحفاظ على الفعل بنهاية كل فقرة.",
    variants: [
      {
        id: "affirmative",
        labelAr: "جملة مثبتة",
        slots: [
          { text: "من", roleAr: "الفاعل", tone: "subject" },
          { text: "هر روز", roleAr: "الزمان", tone: "rest" },
          { text: "کتاب را", roleAr: "المفعول + را", tone: "rest" },
          { text: "می‌خوانم", roleAr: "الفعل بالآخر", tone: "verb" },
        ],
        ar: "أنا أقرأ الكتاب كل يوم.",
        ruleHintAr: "علامة (را) تحدد المفعول به المعرّف والفعل يختتم الجملة.",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "امروز", roleAr: "اليوم", tone: "rest" },
          { text: "به دفتر", roleAr: "إلى المكتب", tone: "rest" },
          { text: "نمی‌روم", roleAr: "بداية نـ = لا أذهب", tone: "aux" },
        ],
        ar: "اليوم لا أذهب إلى المكتب.",
        ruleHintAr: "البادئة نـ قبل مى تنفي الفعل فوراً.",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "آیا", roleAr: "هل (اختيارية)", tone: "aux" },
          { text: "فردا", roleAr: "غداً", tone: "rest" },
          { text: "وقت دارید؟", roleAr: "هل لديكم وقت؟", tone: "verb" },
        ],
        ar: "هل لديكم وقت غداً؟",
        ruleHintAr: "يمكن الاكتفاء بنبرة السؤال أو إضافة آیا بالبداية.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "با اینکه", roleAr: "رغم أن", tone: "connector" },
          { text: "باران می‌بارد،", roleAr: "تمطر", tone: "rest" },
          { text: "بیرون", roleAr: "للخارج", tone: "rest" },
          { text: "می‌رویم", roleAr: "نخرج", tone: "verb" },
        ],
        ar: "رغم أنه يمطر، نخرج للخارج.",
        ruleHintAr: "با اینکه تربط الجملتين مع بقاء الفعل في ختام كل منهما.",
      },
    ],
  },
  it: {
    langGroup: "Italiano",
    wordOrderTag: "SVO",
    orderLabelAr: "الإيطالية: (الفاعل محذوف غالباً) + فعل مصرف + مفعول (SVO)",
    howToFormAr: "نهايات الأفعال تعكس الفاعل بدقة مثل الإسبانية، والصفة تتبع الاسم وتطابقه في التذكير والتأنيث والجمع.",
    questionRuleAr: "نفس ترتيب الجملة العادية تماماً مع رفع النغمة الصوتية في نهاية السؤال: Parli italiano?",
    negationRuleAr: "نضع كلمة واحدة (non) قبل الفعل المصرّف مباشرة: Non capisco (لا أفهم).",
    connectorRuleAr: "الروابط (anche se رغم أن، tuttavia مع ذلك، perché لأن) تنسجم بسهولة؛ وanche se مع الحاضر تحافظ على بساطة التصريف.",
    variants: [
      {
        id: "affirmative",
        labelAr: "جملة مثبتة",
        slots: [
          { text: "Studio", roleAr: "أدرس (فاعل ضمني)", tone: "verb" },
          { text: "italiano", roleAr: "المفعول", tone: "rest" },
          { text: "ogni mattina", roleAr: "الزمان", tone: "rest" },
        ],
        ar: "أدرس الإيطالية كل صباح.",
        ruleHintAr: "حرف -o بنهاية الفعل يغني عن كتابة io (أنا).",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "Non", roleAr: "لا", tone: "aux" },
          { text: "ho", roleAr: "أملك", tone: "verb" },
          { text: "tempo oggi", roleAr: "وقتاً اليوم", tone: "rest" },
        ],
        ar: "ليس لدي وقت اليوم.",
        ruleHintAr: "كلمة Non تسبق الفعل مباشرة.",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "Puoi", roleAr: "تستطيع", tone: "verb" },
          { text: "ripetere", roleAr: "تكرار", tone: "rest" },
          { text: "per favore?", roleAr: "من فضلك؟", tone: "rest" },
        ],
        ar: "هل يمكنك التكرار من فضلك؟",
        ruleHintAr: "ترفع نغمة الصوت بالختام لصناعة السؤال.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "Anche se", roleAr: "رغم أن", tone: "connector" },
          { text: "piove,", roleAr: "تمطر", tone: "rest" },
          { text: "usciamo", roleAr: "نخرج", tone: "verb" },
          { text: "a cena", roleAr: "للعشاء", tone: "rest" },
        ],
        ar: "رغم أنها تمطر، سنخرج للعشاء.",
        ruleHintAr: "Anche se أداة ربط شائعة جداً وسلسة.",
      },
    ],
  },
  pt: {
    langGroup: "Português",
    wordOrderTag: "SVO",
    orderLabelAr: "البرتغالية: فاعل + فعل + مفعول (SVO)",
    howToFormAr: "تتشابه مع الإسبانية بالبنية العامة (فاعل + فعل + مفعول) واستخدام فعلين للكينونة (ser/estar)، لكن في البرازيلية الشائعة يُذكر الضمير (Eu/Você) كثيراً.",
    questionRuleAr: "مثل الإسبانية باللفظ مع علامة استفهام بالآخر فقط (بدون علامة معكوسة بالبداية): Você trabalha hoje?",
    negationRuleAr: "نضع كلمة (não) قبل الفعل مباشرة: Não sei (لا أعرف). وتوضع também نهاية الجملة أو الوسط للتأكيد.",
    connectorRuleAr: "الروابط (embora رغم أن، porém لكن/مع ذلك، porque لأن، caso في حال)؛ لاحظ أن embora تطلب Subjuntivo.",
    variants: [
      {
        id: "affirmative",
        labelAr: "جملة مثبتة",
        slots: [
          { text: "Eu", roleAr: "أنا", tone: "subject" },
          { text: "estudo", roleAr: "أدرس", tone: "verb" },
          { text: "português", roleAr: "المفعول", tone: "rest" },
          { text: "todos os dias", roleAr: "كل يوم", tone: "rest" },
        ],
        ar: "أنا أدرس البرتغالية كل يوم.",
        ruleHintAr: "تسلسل مباشر وسهل للغاية للمتحدثين بالإنجليزية والعربية.",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "Não", roleAr: "لا", tone: "aux" },
          { text: "tenho", roleAr: "أملك", tone: "verb" },
          { text: "dúvidas agora", roleAr: "شكوكاً الآن", tone: "rest" },
        ],
        ar: "ليس لدي شكوك الآن.",
        ruleHintAr: "كلمة Não تسبق الفعل مباشرة.",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "Você", roleAr: "أنت", tone: "subject" },
          { text: "pode", roleAr: "تستطيع", tone: "verb" },
          { text: "ajudar", roleAr: "المساعدة", tone: "rest" },
          { text: "com isso?", roleAr: "في هذا؟", tone: "rest" },
        ],
        ar: "هل يمكنك المساعدة في هذا؟",
        ruleHintAr: "علامة الاستفهام والنبرة تصنع السؤال بلا تبديل ترتيب.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "Mesmo que", roleAr: "حتى لو", tone: "connector" },
          { text: "chova,", roleAr: "تمطر", tone: "rest" },
          { text: "nós vamos", roleAr: "نحن ذاهبون", tone: "verb" },
          { text: "sair", roleAr: "للخروج", tone: "rest" },
        ],
        ar: "حتى لو أمطرت، سنخرج.",
        ruleHintAr: "أداة ربط عملية جداً في المحادثة اليومية.",
      },
    ],
  },
  ar: {
    langGroup: "العربية",
    wordOrderTag: "VSO / SVO",
    orderLabelAr: "العربية: جملة فعلية (فعل + فاعل + مفعول) أو اسمية (مبتدأ + خبر)",
    howToFormAr: "تتميز العربية ببداية الجملة غالباً بالفعل المصرّف ثم الفاعل (تقرأ سارة الكتاب)، أو بالاسم عند التركيز (سارة تقرأ الكتاب).",
    questionRuleAr: "السؤال يُبنى بإضافة أداة استفهام صريحة في أول الجملة (هل / أين / متى / لماذا / كيف) بدون حذف أو تبديل إجباري.",
    negationRuleAr: "للحاضر والعادة (لا)، للماضي (لم + مضارع أو ما)، وللمستقبل (لن + مضارع منصوب)، وللأسماء (ليس).",
    connectorRuleAr: "روابط غنية دقيقة: رغم أن، مع ذلك، بشرط أن، ما لم، لكن؛ وتتبعها جمل تامة واضحة المعنى.",
    variants: [
      {
        id: "affirmative",
        labelAr: "جملة فعلية",
        slots: [
          { text: "تراجع", roleAr: "الفعل", tone: "verb" },
          { text: "سارة", roleAr: "الفاعل", tone: "subject" },
          { text: "بريدها", roleAr: "المفعول", tone: "rest" },
          { text: "صباحاً", roleAr: "الزمان", tone: "rest" },
        ],
        ar: "تراجع سارة بريدها صباحاً.",
        ruleHintAr: "بدأت الجملة العربية القياسية بالفعل أولاً.",
      },
      {
        id: "negative",
        labelAr: "نفي",
        slots: [
          { text: "لم", roleAr: "نفي الماضي", tone: "aux" },
          { text: "تذهب", roleAr: "مضارع مجزوم", tone: "verb" },
          { text: "إلى المكتب", roleAr: "الوجهة", tone: "rest" },
          { text: "أمس", roleAr: "الزمان", tone: "rest" },
        ],
        ar: "لم تذهب إلى المكتب أمس.",
        ruleHintAr: "لم + فعل مضارع ينفيان الحدث في الماضي بدقة.",
      },
      {
        id: "question",
        labelAr: "سؤال",
        slots: [
          { text: "هل", roleAr: "أداة الاستفهام", tone: "aux" },
          { text: "أكملتَ", roleAr: "الفعل والفاعل", tone: "verb" },
          { text: "التقرير", roleAr: "المفعول", tone: "rest" },
          { text: "اليوم؟", roleAr: "الزمان", tone: "rest" },
        ],
        ar: "هل أكملتَ التقرير اليوم؟",
        ruleHintAr: "تتصدر 'هل' الجملة دون حذف الحركات أو الأفعال.",
      },
      {
        id: "connector",
        labelAr: "ربط جملتين",
        slots: [
          { text: "رغم أن", roleAr: "أداة ربط", tone: "connector" },
          { text: "المطر غزير،", roleAr: "الجملة الأولى", tone: "rest" },
          { text: "وصلنا", roleAr: "الفعل", tone: "verb" },
          { text: "في الموعد", roleAr: "التكملة", tone: "rest" },
        ],
        ar: "رغم أن المطر غزير، وصلنا في الموعد.",
        ruleHintAr: "ربط سلس يوضح التناقض بين السبب والنتيجة.",
      },
    ],
  },
};

// Family metadata fallback for ALL other ~45 languages in AVAILABLE_LANGS
const FAMILY_BLUEPRINTS: Array<{ langs: string[]; blueprint: Omit<LanguageGrammarBlueprint, "langGroup" | "variants"> }> = [
  {
    langs: ["hi", "ur", "mr", "bn", "gu", "kn", "ta", "te", "ml", "ne", "si", "ps", "az", "uz", "kk", "am", "my", "ka"],
    blueprint: {
      wordOrderTag: "SOV",
      orderLabelAr: "الفاعل + الزمان/المكان + المفعول + الفعل بالآخر (SOV)",
      howToFormAr: "تضع هذه اللغة الفعل المصرّف دائماً في ختام الجملة (مثل التركية والفارسية واليابانية)، بينما تأتي حروف الجر بعد الاسم (Postpositions) غالباً.",
      questionRuleAr: "تُبنى الأسئلة بوضع أداة الاستفهام قبل الفعل مباشرة أو في بداية الجملة، مع رفع النبرة عند أسئلة نعم/لا.",
      negationRuleAr: "توضع أداة النفي مباشرة قبل الفعل النهائي أو تُدمج في صيغته بالختام.",
      connectorRuleAr: "الربط يستخدم أزواجاً مثل (رغم أن ... مع ذلك) أو يضع الجملة السببية أولاً تليها النتيجة.",
    },
  },
  {
    langs: ["nl", "sv", "no", "da", "af"],
    blueprint: {
      wordOrderTag: "V2 Germanic",
      orderLabelAr: "قاعدة الجرمانيات: الفعل المصرف في المركز رقم ٢ (V2)",
      howToFormAr: "مثل الألمانية تماماً، الفعل المصرّف يظل في الخانة الثانية دائماً؛ فإذا بدأتَ بظرف زمان أو مكان انتقل الفاعل للخانة الثالثة.",
      questionRuleAr: "يتقدم الفعل المصرّف إلى الخانة الأولى فوراً لبدء سؤال نعم/لا.",
      negationRuleAr: "كلمة النفي توضع بعد الفعل المصرّف والضمائر لتحديد نطاق النفي.",
      connectorRuleAr: "بعض الروابط الجرمانية تغيّر ترتيب الفعل والفاعل داخل الجملة الفرعية — انتبه لموقع الفعل في ورشة التركيب.",
    },
  },
  {
    langs: ["pl", "uk", "cs", "sk", "sr", "bg", "hr"],
    blueprint: {
      wordOrderTag: "SVO (Slavic)",
      orderLabelAr: "السلافية: فاعل + فعل + مفعول (SVO) مع مرونة السياق",
      howToFormAr: "نهايات الكلمات (التصريف والحالات) توضح المفعول والفاعل؛ ويمتاز الفعل السلافي بالاختيار بين (حدث مستمر/متكرر) مقابل (حدث مكتمل).",
      questionRuleAr: "يمكن الاكتفاء برفع النبرة أو بدء الجملة بأداة سؤال واضحة مثل (هل / لماذا / كيف) باللغة الهدف.",
      negationRuleAr: "النفي السلافي يضع أداة قصيرة (nie / не / ne) مباشرة قبل الفعل، ويقبل النفي المزدوج (لم أرَ أحداً = لا أحد).",
      connectorRuleAr: "الفاصلة تسبق دائماً كل أداة ربط (لأن، رغم أن، إذا، لكن) كقاعدة إملائية صارمة.",
    },
  },
  {
    langs: ["th", "km", "vi", "id", "ms", "yue"],
    blueprint: {
      wordOrderTag: "SVO Analytic",
      orderLabelAr: "ترتيب مباشر بسيط (فاعل + فعل + مفعول) بدون تصريف زمني للفعل",
      howToFormAr: "أفعال هذه اللغة لا تتغير أبداً بتغير الفاعل أو الزمن! الزمن يُحدد بكلمة قصيرة (غداً، أمس، بالفعل، سوف) تُضاف ببساطة.",
      questionRuleAr: "السؤال في الغالب يُصاغ بإضافة جزيئة استفهام مهذبة في نهاية الجملة أو بنبرة السؤال.",
      negationRuleAr: "النفي سهل للغاية: ضع أداة النفي مباشرة قبل الفعل دون تغيير شكل الفعل نفسه.",
      connectorRuleAr: "أدوات الربط تتبع تسلسلاً منطقياً واضحاً بين السبب والنتيجة أو التناقض مع ثبات شكل الأفعال.",
    },
  },
];

export const CANONICAL_FORMULA_BASE: FormulaVariant[] = NATIVE_BLUEPRINTS.en.variants;

export function getBaseGrammarBlueprint(lang: string, displayNameAr: string): LanguageGrammarBlueprint {
  const norm = lang.trim().toLowerCase();
  if (norm === "en" || norm === "en-gb" || norm === "en-uk") {
    return {
      ...NATIVE_BLUEPRINTS.en,
      langGroup: norm === "en-gb" || norm === "en-uk" ? "British English" : "English",
    };
  }
  const base = norm.split("-")[0];
  if (NATIVE_BLUEPRINTS[base]) {
    return NATIVE_BLUEPRINTS[base];
  }

  const matchedFamily = FAMILY_BLUEPRINTS.find((f) => f.langs.includes(base));
  const bp = matchedFamily?.blueprint ?? {
    wordOrderTag: "SVO",
    orderLabelAr: `الترتيب القياسي في ${displayNameAr}: فاعل + فعل + تكملة`,
    howToFormAr: `تعتمد ${displayNameAr} في جملها اليومية على وضوح الفاعل والفعل المتفقين زمنياً مع وضع الظرف والمكان بترتيب سلس.`,
    questionRuleAr: `تُصاغ الأسئلة في ${displayNameAr} إما بتقديم أداة الاستفهام أول الجملة أو عبر جزيئة استفهامية واضحة مع نبرة السؤال.`,
    negationRuleAr: `يتحقق النفي في ${displayNameAr} بوضع أداة النفي قرب الفعل المصرّف أو الفكرة المراد نفيها.`,
    connectorRuleAr: `أدوات الربط بين الجمل (رغم أن، ما لم، لكن، لأن) تربط السبب بالنتيجة بوضوح — راقب موضع الفعل بعد أداة الربط في الورشة بالأسفل.`,
  };

  return {
    langGroup: displayNameAr,
    ...bp,
    variants: CANONICAL_FORMULA_BASE,
    needsDynamicTranslation: true,
  };
}

// ============================================================================
// SENTENCE BUILDER LEVELED DRILLS (1,800+ DRILLS ACROSS A1..C2, 300 PER LEVEL)
// ============================================================================
export interface RawSentenceItem {
  id: number;
  text: string;
  meaning: string;
  pron?: string;
  level: number;
}

export interface ServerBuilderDrill {
  id: string;
  level: CefrLevelId;
  cat: Exclude<BuilderCategory, "all">;
  targetTagAr: string;
  text: string;
  promptAr: string;
  hintAr: string;
  diagnosticAr: string;
  extraDistractors: string[];
}

// Hand-crafted high-impact drills teaching explicit traps (do/does/did, although vs despite, unless, inversion, conditionals)
const HANDCRAFTED_CORE_DRILLS: ServerBuilderDrill[] = [
  { id: "hc-a1-1", level: "A1", cat: "questions", targetTagAr: "سؤال المضارع (Do/Does)", text: "Does she speak Arabic at work?", promptAr: "هل تتحدث العربية في العمل؟", hintAr: "نبدأ بـ Does للمفرد ويعود الفعل speak مجرداً.", diagnosticAr: "تقدم Does أول الجملة وترك الفعل speak بلا -s.", extraDistractors: ["speaks", "Is"] },
  { id: "hc-a1-2", level: "A1", cat: "negation", targetTagAr: "نفي المضارع (don't)", text: "I do not drink coffee late.", promptAr: "أنا لا أشرب القهوة متأخراً.", hintAr: "أداة النفي تأتي بين الفاعل والفعل.", diagnosticAr: "النفي الصحيح بالفعل المساعد بين الفاعل والفعل الرئيسي.", extraDistractors: ["no", "never doesn't"] },
  { id: "hc-a1-3", level: "A1", cat: "statements", targetTagAr: "الصفة قبل الاسم", text: "We found a very quiet hotel.", promptAr: "وجدنا فندقاً هادئاً جداً.", hintAr: "في الإنجليزية الصفة تسبق الاسم دائماً.", diagnosticAr: "الترتيب السليم: أداة نكرة + ظرف + صفة + اسم.", extraDistractors: ["hotel quiet"] },
  { id: "hc-a2-1", level: "A2", cat: "questions", targetTagAr: "سؤال الماضي (Did + مصدر)", text: "Did you lock the front door?", promptAr: "هل أقفلت الباب الأمامي؟", hintAr: "Did تحمل الماضي، فيبقى الفعل lock بالمصدر.", diagnosticAr: "تأكيد قاعدة Did + مصدر بدون -ed.", extraDistractors: ["locked", "Were"] },
  { id: "hc-a2-2", level: "A2", cat: "negation", targetTagAr: "نفي الماضي (didn't)", text: "He did not catch the bus.", promptAr: "هو لم يلحق بالحافلة.", hintAr: "did not تعيد الفعل للمصدر catch.", diagnosticAr: "تركيب النفي في الماضي دون تصريف الفعل مرتين.", extraDistractors: ["caught"] },
  { id: "hc-a2-3", level: "A2", cat: "modals", targetTagAr: "الطلب المهذب (Could)", text: "Could you explain that rule again?", promptAr: "هل يمكنك شرح تلك القاعدة مجدداً؟", hintAr: "ابدأ بـ Could للطلب اللطيف ثم الفاعل ثم المصدر.", diagnosticAr: "طلب مهذب سليم: Could + الفاعل + فعل مجرد.", extraDistractors: ["to explain"] },
  { id: "hc-b1-1", level: "B1", cat: "connectors", targetTagAr: "أداة الربط (Although)", text: "Although it rained, we kept walking.", promptAr: "رغم أنها أمطرت، واصلنا المشي.", hintAr: "Although تربط الجملتين ولا نضع but بعدها.", diagnosticAr: "منع الخطأ الشائع بالجمع بين although و but.", extraDistractors: ["but"] },
  { id: "hc-b1-2", level: "B1", cat: "connectors", targetTagAr: "الشرط السلبي (Unless)", text: "Unless you leave now, you will miss it.", promptAr: "ما لم تغادر الآن، ستفوتها.", hintAr: "Unless تعني (إذا لم) فلا نضع نفي بعدها.", diagnosticAr: "Unless تحمل معنى النفي وتكفي وحدها.", extraDistractors: ["don't leave"] },
  { id: "hc-b1-3", level: "B1", cat: "modals", targetTagAr: "النصيحة بالماضي (Should have)", text: "You should have called me earlier.", promptAr: "كان ينبغي أن تتصل بي أبكر.", hintAr: "should have + التصريف الثالث للنقد البناء بالماضي.", diagnosticAr: "صياغة الندم/النصيحة الماضية بدقة.", extraDistractors: ["call"] },
  { id: "hc-b2-1", level: "B2", cat: "connectors", targetTagAr: "الربط بين جملتين (However)", text: "The hotel was loud; however, the staff helped.", promptAr: "كان الفندق صاخباً؛ ومع ذلك ساعدنا الطاقم.", hintAr: "however تأتي بعد فاصلة منقوطة وتليها فاصلة.", diagnosticAr: "ترقيم وتركيب however الاحترافي في الكتابة.", extraDistractors: ["despite"] },
  { id: "hc-b2-2", level: "B2", cat: "connectors", targetTagAr: "Despite + اسم", text: "Despite the heavy rain, flights departed on time.", promptAr: "رغم المطر الغزير، أقلعت الرحلات بالموعد.", hintAr: "Despite يتبعها اسم مباشرة ولا تأخذ of.", diagnosticAr: "فهم الفرق بين despite (اسم) و although (جملة).", extraDistractors: ["of", "although"] },
  { id: "hc-b2-3", level: "B2", cat: "questions", targetTagAr: "السؤال غير المباشر المهذب", text: "Could you tell me where the gate is?", promptAr: "هل تخبرني أين تقع البوابة؟", hintAr: "في السؤال غير المباشر يرجع الفاعل قبل الفعل!", diagnosticAr: "إتقان قاعدة where the gate is لا where is the gate.", extraDistractors: ["is the gate"] },
  { id: "hc-c1-1", level: "C1", cat: "connectors", targetTagAr: "البدء بالتوكيد (Not only)", text: "Not only did she finish early, she checked everything.", promptAr: "لم تكتفِ بالانتهاء باكراً، بل راجعت كل شيء.", hintAr: "بعد Not only في البداية ينقلب المساعد قبل الفاعل.", diagnosticAr: "القلب التوكيدي العالي المستوى (Inversion).", extraDistractors: ["she finished"] },
  { id: "hc-c1-2", level: "C1", cat: "modals", targetTagAr: "الشرط الثالث التخيلي", text: "Had we checked earlier, we would have saved hours.", promptAr: "لو كنا تحققنا باكراً، لوفرنا ساعات.", hintAr: "Had في أول الجملة تغني عن If في الشرط الثالث.", diagnosticAr: "صياغة شرطية متقدمة تختصر If we had.", extraDistractors: ["If did"] },
  { id: "hc-c1-3", level: "C1", cat: "connectors", targetTagAr: "النتيجة والغاية (So that)", text: "Document every decision clearly so that new hires align quickly.", promptAr: "وثّق كل قرار بوضوح لكي ينسجم الجدد بسرعة.", hintAr: "so that تربط الهدف بجملة النتيجة المكتملة.", diagnosticAr: "ربط غائي واضح في لغة الإدارة والعمل.", extraDistractors: ["for that"] },
  { id: "hc-c2-1", level: "C2", cat: "connectors", targetTagAr: "الاستدراك الرسمي (Notwithstanding)", text: "Notwithstanding earlier supply delays, the team delivered ahead of schedule.", promptAr: "بغض النظر عن تأخيرات التوريد السابقة، سلّم الفريق قبل الموعد.", hintAr: "Notwithstanding تتصدر العبارة الاسمية بأسلوب تنفيذي رفيع.", diagnosticAr: "أسلوب إداري وقانوني متقن للتناقض.", extraDistractors: ["nevertheless of"] },
  { id: "hc-c2-2", level: "C2", cat: "connectors", targetTagAr: "المقارنة الموازنة (Whereas)", text: "Legacy teams relied on guesswork, whereas modern operations prioritize measurable cohorts.", promptAr: "اعتمدت الفرق القديمة على التخمين، بينما تعطي العمليات الحديثة الأولوية للقياس.", hintAr: "whereas تبرز التباين المباشر بين جملتين متوازيتين.", diagnosticAr: "بناء جملة متقابلة بوزن بلاغي عالٍ.", extraDistractors: ["despite"] },
  { id: "hc-c2-3", level: "C2", cat: "modals", targetTagAr: "الشرط الفرضي الرسمي (Were we to)", text: "Were we to automate onboarding today, support backlogs would shrink dramatically.", promptAr: "لو أتمتنا التهيئة اليوم، لتقلص تراكم الدعم بشكل جذري.", hintAr: "Were we to صياغة افتراضية رفيعة بديلة عن If we were to.", diagnosticAr: "صياغة شرطية فصيحة من مستوى C2.", extraDistractors: ["If was"] },
];

// Additional curated C1 & C2 sentences so higher levels reach a full 300 rich sentences too!
const CURATED_ADVANCED_POOL: Array<[CefrLevelId, Exclude<BuilderCategory, "all">, string, string, string]> = [
  ["C1", "connectors", "Even though the budget narrowed considerably, our engineers preserved core product reliability.", "رغم تقلص الميزانية بشدة، حافظ مهندسونا على موثوقية المنتج الأساسية.", "Even though تربط التناقض بين جملتين كاملتين بقوة."],
  ["C1", "connectors", "Provided that stakeholders approve the draft by noon, printing starts tonight.", "بشرط أن يعتمد المعنيون المسودة بحلول الظهر، تبدأ الطباعة الليلة.", "Provided that أداة شرط رسمية تعني (شريطة أن)."],
  ["C1", "modals", "Managers ought to recognize quiet reliability just as visibly as loud wins.", "ينبغي للمديرين تقدير الموثوقية الهادئة بنفس وضوح الإنجازات الصاخبة.", "ought to تعبّر عن الواجب المهني والأخلاقي."],
  ["C1", "questions", "To what extent do weekly retros actually shorten future troubleshooting cycles?", "إلى أي مدى تقصر المراجعات الأسبوعية فعلاً دورات حل الأعطال؟", "To what extent صيغة سؤال تحليلي دقيقة جداً."],
  ["C1", "negation", "Seldom have regional teams aligned so smoothly on shared quarterly milestones.", "نادراً ما انسجمت الفرق الإقليمية بهذه السلاسة على الأهداف الفصلية.", "Seldom بالبداية تعطي معنى النفي مع قلب المساعد."],
  ["C1", "statements", "Consolidating redundant spreadsheets immediately eliminates confusion during monthly finance audits.", "توحيد الجداول المكررة يزيل الارتباك فوراً خلال التدقيق المالي الشهري.", "البداية بمصدر ينتهي بـ -ing يجعل الفكرة مركزة."],
  ["C1", "connectors", "Rather than rushing an unverified fix into production, we rolled back safely.", "بدلاً من التسرع برفع إصلاح غير مفحوص للإنتاج، تراجعنا بأمان.", "Rather than تقارن خيارين باختيار الأفضل."],
  ["C1", "connectors", "Inasmuch as customer privacy remains paramount, every export requires two-factor approval.", "بما أن خصوصية العميل أولوية قصوى، يتطلب كل تصدير تحققاً ثنائياً.", "Inasmuch as أداة تعليل رسمية رفيعة."],
  ["C2", "connectors", "Be that as it may, transparent communication during shortages consistently safeguards long-term loyalty.", "ومهما يكن من أمر، فإن التواصل الشفاف أثناء النقص يحفظ الولاء دائماً.", "Be that as it may عبارة استدراك بليغة من مستوى C2."],
  ["C2", "connectors", "Never before have cross-border collaborators coordinated complex schedules with such effortless precision.", "لم يسبق أبداً أن نسّق المتعاونون عبر الحدود جداول معقدة بهذه الدقة.", "Never before في أول الجملة توجب تقديم الفعل المساعد have."],
  ["C2", "modals", "Should an unexpected outage disrupt checkout, fallback routing activates automatically within seconds.", "إذا عطّل انقطاع مفاجئ صفحة الدفع، يتفعل المسار البديل تلقائياً.", "Should بالبداية أسلوب شرطي رسمي بديل لـ If."],
  ["C2", "negation", "Under no circumstances should sensitive patient diagnostics appear inside unencrypted spreadsheets.", "تحت أي ظرف لا يجوز ظهور تشخيصات المرضى الحساسة في جداول غير مشفرة.", "Under no circumstances في البداية توجب قلب المساعد."],
  ["C2", "statements", "Distilling ambiguous executive priorities into tangible weekly habits defines durable organizational leadership.", "تقطير الأولويات الإدارية الغامضة إلى عادات أسبوعية ملموسة يصنع القيادة المستدامة.", "بناء جملة أكاديمية ومهنية رفيعة المتانة."],
  ["C2", "questions", "By what benchmark might independent auditors distinguish genuine efficiency from temporary cost-cutting?", "بأي معيار قد يميز المدققون المستقلون الكفاءة الحقيقية عن خفض التكاليف المؤقت؟", "سؤال تحليلي متقدم مع الفعل might."],
];

// Additional 220+ cleanly crafted C1 & C2 sentences built from diverse real-world academic, business, cultural, & analytical templates
// so C1 & C2 never feel thin or repetitive and reach a true 300 sentences per level!
const EXTRA_C1_C2_TOPICS: Array<[string, string]> = [
  ["sustainable energy transition", "التحول إلى الطاقة المستدامة"],
  ["clear team accountability", "وضوح المساءلة داخل الفريق"],
  ["early architectural planning", "التخطيط المعماري المبكر"],
  ["transparent public communication", "التواصل العام الشفاف"],
  ["preventative medical screening", "الفحص الطبي الوقائي"],
  ["disciplined financial forecasting", "التنبؤ المالي المنضبط"],
  ["multilingual cultural fluency", "الطلاقة الثقافية متعددة اللغات"],
  ["ethical software design", "التصميم البرمجي الأخلاقي"],
  ["patient-centered clinic workflows", "إجراءات العيادة المتمحورة حول المريض"],
  ["resilient supply-chain routing", "توجيه سلاسل الإمداد المرن"],
  ["concise executive reporting", "التقارير التنفيذية الموجزة"],
  ["rigorous quality verification", "التحقق الصارم من الجودة"],
  ["thoughtful urban transit planning", "التخطيط الواعي للنقل الحضري"],
  ["continuous lifelong skill development", "التطوير المستمر للمهارات مدى الحياة"],
  ["impartial compliance auditing", "التدقيق المحايد للامتثال"],
  ["accessible classroom instruction", "التعليم الصفي الميسر للجميع"],
  ["data-informed product iteration", "تطوير المنتج المبني على البيانات"],
  ["long-term customer retention", "الاحتفاظ طويل الأمد بالعملاء"],
  ["proactive risk mitigation", "التخفيف الاستباقي للمخاطر"],
  ["calm diplomatic negotiation", "التفاوض الدبلوماسي الهادئ"],
  ["structured onboarding mentorship", "الإرشاد المنظم للمنضمين الجدد"],
  ["verified clinical documentation", "التوثيق السريري الموثق"],
  ["balanced remote collaboration", "التعاون المتوازن عن بُعد"],
  ["modular engineering architecture", "البنية الهندسية المعيارية"],
  ["fair workplace conflict resolution", "الحل العادل لنزاعات العمل"],
  ["constructive peer code review", "مراجعة الكود البناءة بين الأقران"],
  ["deliberate sleep hygiene habits", "عادات النوم الصحية المنتظمة"],
  ["transparent vendor pricing terms", "شروط تسعير الموردين الشفافة"],
  ["community-led environmental conservation", "الحفاظ البيئي بقيادة المجتمع"],
  ["evidence-based public policy", "السياسات العامة المبنية على الأدلة"],
  ["cross-border academic exchange", "التبادل الأكاديمي عبر الحدود"],
  ["preventative hospital hygiene", "النظافة الوقائية في المستشفيات"],
  ["transparent budget stewardship", "إدارة الميزانية بشفافية"],
  ["scalable cloud infrastructure", "البنية السحابية القابلة للتوسع"],
  ["inclusive workplace mentorship", "الإرشاد الشامل في بيئة العمل"],
  ["real-time logistical visibility", "الشفافية اللوجستية الفورية"],
  ["ethical artificial intelligence", "الذكاء الاصطناعي الأخلاقي"],
  ["calm de-escalation training", "التدريب على التهدئة الهادئة"],
  ["multidisciplinary engineering design", "التصميم الهندسي متعدد التخصصات"],
  ["accurate bilingual medical records", "السجلات الطبية الدقيقة ثنائية اللغة"],
  ["sustainable agricultural irrigation", "الري الزراعي المستدام"],
  ["measurable quarterly objectives", "الأهداف الفصلية القابلة للقياس"],
  ["independent algorithmic auditing", "التدقيق المستقل للخوارزميات"],
  ["collaborative scientific peer review", "المراجعة العلمية التعاونية"],
  ["structured emergency preparedness", "الاستعداد المنظم للطوارئ"],
  ["accessible urban public spaces", "المساحات الحضرية الميسرة للجميع"],
  ["responsive small-business lending", "تمويل المشاريع الصغيرة المرن"],
  ["transparent judicial accountability", "المساءلة القضائية الشفافة"],
  ["disciplined software refactoring", "تطوير وهيكلة البرمجيات المنضبط"],
  ["balanced journalistic verification", "التحقق الصحفي المتوازن"],
  ["durable consumer hardware engineering", "هندسة الأجهزة الاستهلاكية المعمرة"],
  ["early childhood literacy support", "دعم القراءة في الطفولة المبكرة"],
  ["equitable regional trade agreements", "اتفاقيات التجارة الإقليمية العادلة"],
  ["proactive cybersecurity resilience", "المرونة الاستباقية للأمن السيبراني"],
  ["clear contractual risk allocation", "التوزيع الواضح لمخاطر العقود"],
  ["adaptive vocational skill retraining", "إعادة التأهيل المهني المتكيف"],
];

function classifyCategory(text: string): Exclude<BuilderCategory, "all"> {
  const lower = text.toLowerCase().trim();
  if (lower.endsWith("?")) return "questions";
  if (/\b(although|though|even though|unless|however|despite|in spite of|because|while|whereas|since|until|therefore|moreover|furthermore|nevertheless|consequently|meanwhile|instead|otherwise|provided that)\b/i.test(lower)) {
    return "connectors";
  }
  if (/\b(don't|doesn't|didn't|won't|wouldn't|can't|couldn't|shouldn't|isn't|aren't|wasn't|weren't|haven't|hasn't|never|neither|nor|hardly|seldom|not)\b/i.test(lower)) {
    return "negation";
  }
  if (/\b(can|could|should|would|must|might|may|ought to|have to|has to|had to|if)\b/i.test(lower)) {
    return "modals";
  }
  return "statements";
}

function buildTagAr(cat: Exclude<BuilderCategory, "all">, level: CefrLevelId): string {
  switch (cat) {
    case "questions":
      return `صياغة سؤال (${level})`;
    case "negation":
      return `بناء النفي (${level})`;
    case "connectors":
      return `أداة ربط (${level})`;
    case "modals":
      return `احتمال وشرط (${level})`;
    default:
      return `بناء جملة (${level})`;
  }
}

let cachedPoolByLevel: Record<CefrLevelId, ServerBuilderDrill[]> | null = null;

export function getSentenceBuilderPool(rawSentences: RawSentenceItem[]): Record<CefrLevelId, ServerBuilderDrill[]> {
  if (cachedPoolByLevel) return cachedPoolByLevel;

  const buckets: Record<CefrLevelId, ServerBuilderDrill[]> = {
    A1: [],
    A2: [],
    B1: [],
    B2: [],
    C1: [],
    C2: [],
  };

  const seenText = new Set<string>();

  for (const hc of HANDCRAFTED_CORE_DRILLS) {
    const key = hc.text.toLowerCase().trim();
    if (seenText.has(key)) continue;
    seenText.add(key);
    buckets[hc.level].push(hc);
  }

  for (let i = 0; i < CURATED_ADVANCED_POOL.length; i++) {
    const [lvl, cat, text, promptAr, diag] = CURATED_ADVANCED_POOL[i];
    const key = text.toLowerCase().trim();
    if (seenText.has(key)) continue;
    seenText.add(key);
    buckets[lvl].push({
      id: `adv-${lvl}-${i + 1}`,
      level: lvl,
      cat,
      targetTagAr: buildTagAr(cat, lvl),
      text,
      promptAr,
      hintAr: `ركّز على موضع ${cat === "connectors" ? "أداة الربط والفاصلة" : cat === "questions" ? "أداة الاستفهام" : "الفعل الرئيسي"}.`,
      diagnosticAr: diag,
      extraDistractors: [],
    });
  }

  // Fill C1 & C2 synthesized high-level templates cleanly so every level has 300 distinct rich sentences
  const c1Patterns: Array<{ cat: Exclude<BuilderCategory, "all">; build: (en: string, ar: string) => [string, string, string] }> = [
    { cat: "connectors", build: (en, ar) => [`Although ${en} requires upfront effort, teams consistently outperform predictions afterward.`, `رغم أن ${ar} يتطلب جهداً مبدئياً، تتفوق الفرق على التوقعات لاحقاً.`, "Although تربط التناقض ثم تأتي جملة النتيجة بعد الفاصلة."] },
    { cat: "connectors", build: (en, ar) => [`Unless leadership safeguards ${en}, hidden bottlenecks inevitably surface under pressure.`, `ما لم تحمِ القيادة ${ar}، فستظهر الاختناقات الخفية تحت الضغط حتماً.`, "Unless تعني (إذا لم) ولا تتبعها أداة نفي."] },
    { cat: "modals", build: (en, ar) => [`Every expanding organization ought to integrate ${en} before scaling operations globally.`, `ينبغي لكل مؤسسة متوسعة دمج ${ar} قبل توسيع العمليات عالمياً.`, "ought to تسبق الفعل المجرد للتعبير عن التوصية الملحة."] },
    { cat: "questions", build: (en, ar) => [`How effectively does ${en} reduce preventable mistakes across busy departments?`, `ما مدى فعالية ${ar} في تقليص الأخطاء الممكن تجنبها عبر الأقسام؟`, "في سؤال How effectively يتقدم الفعل المساعد does قبل الموضوع."] },
    { cat: "negation", build: (en, ar) => [`Without measurable benchmarks, ${en} rarely translates into lasting day-to-day habits.`, `بدون مقاييس قابلة للقياس، نادراً ما يتحول ${ar} إلى عادات يومية دائمة.`, "كلمة rarely تؤدي معنى النفي اللطيف وتسبق الفعل مباشرة."] },
    { cat: "statements", build: (en, ar) => [`Prioritizing ${en} enables cross-functional teams to adapt calmly whenever priorities shift.`, `إعطاء الأولوية لـ${ar} يمكّن الفرق المتنوعة من التكيف بهدوء عند تغير الأولويات.`, "البداية بالمصدر (-ing) تُركّز الفاعل الفكري في الجملة."] },
  ];

  const c2Patterns: Array<{ cat: Exclude<BuilderCategory, "all">; build: (en: string, ar: string) => [string, string, string] }> = [
    { cat: "connectors", build: (en, ar) => [`Notwithstanding short-term skepticism, ${en} steadily generates compounding strategic advantages over time.`, `بغض النظر عن التشكيك قصير المدى، يولّد ${ar} مزايا استراتيجية تراكمية باستمرار.`, "Notwithstanding تتصدر العبارة الاسمية قبل فاصلة الجملة الرئيسية."] },
    { cat: "connectors", build: (en, ar) => [`Short-sighted fixes mask symptoms briefly, whereas ${en} resolves systemic causes permanently.`, `تغطي الحلول قصيرة النظر الأعراض مؤقتاً، بينما يعالج ${ar} الأسباب الجذرية نهائياً.`, "whereas تفصل بين جملتين متقابلتين للمقارنة الحاسمة."] },
    { cat: "modals", build: (en, ar) => [`Were institutions to neglect ${en}, minor friction would quickly compound into costly delays.`, `لو أهملت المؤسسات ${ar}، لتفاقم الاحتكاك البسيط سريعاً إلى تأخيرات مكلفة.`, "Were + فاعل + to صيغة شرطية متقدمة بديلة عن If."], },
    { cat: "negation", build: (en, ar) => [`Seldom has ${en} proven more indispensable than during rapid international market transitions.`, `نادراً ما برهن ${ar} أنه لا غنى عنه أكثر من فترات تحول الأسواق السريعة.`, "Seldom بالبداية تُوجب تقديم المساعد has قبل الموضوع."], },
    { cat: "questions", build: (en, ar) => [`To what extent might systematic ${en} reshape standards throughout the entire sector?`, `إلى أي مدى قد يعيد ${ar} المنهجي تشكيل المعايير في القطاع بأكمله؟`, "To what extent متبوعة بـ might تصوغ استفساراً استشرافياً رفيعاً."] },
    { cat: "statements", build: (en, ar) => [`Embedding ${en} within routine workflows converts abstract ambitions into verifiable outcomes.`, `ترسيخ ${ar} داخل الإجراءات اليومية يحول الطموحات النظرية إلى نتائج قابلة للتحقق.`, "استخدام اسم الفاعل Embedding في الصدارة يزيد البلاغة والإيجاز."] },
  ];

  const TARGET_PER_LEVEL = 300;

  // Populate from real verified 14,673 dataset cleanly stratified by difficulty & word count
  const cleanCandidates: Array<{
    item: RawSentenceItem;
    wordsCount: number;
    cat: Exclude<BuilderCategory, "all">;
  }> = [];

  for (const s of rawSentences) {
    if (!s || typeof s.text !== "string" || typeof s.meaning !== "string") continue;
    const t = s.text.trim();
    const m = s.meaning.trim();
    if (!t || !m) continue;
    // Clean natural sentences without strange symbols
    if (/[“”"()[\]/\\:;]/.test(t)) continue;
    const wc = t.split(/\s+/).filter(Boolean).length;
    if (wc < 3 || wc > 20) continue;
    cleanCandidates.push({
      item: s,
      wordsCount: wc,
      cat: classifyCategory(t),
    });
  }

  // Deterministic spread across all candidates
  for (const c of cleanCandidates) {
    const t = c.item.text.trim();
    const key = t.toLowerCase();
    if (seenText.has(key)) continue;

    let targetLvl: CefrLevelId;
    if (c.item.level === 0 && c.wordsCount >= 3 && c.wordsCount <= 5) {
      targetLvl = "A1";
    } else if ((c.item.level === 0 && c.wordsCount >= 6) || (c.item.level === 1 && c.wordsCount <= 7)) {
      targetLvl = "A2";
    } else if (c.item.level === 1 || (c.item.level === 2 && c.wordsCount <= 9)) {
      targetLvl = "B1";
    } else if (c.item.level === 2 || (c.item.level === 3 && c.wordsCount <= 12)) {
      targetLvl = "B2";
    } else if (c.item.level === 3 || c.item.level === 4) {
      targetLvl = "C1";
    } else {
      targetLvl = "C2";
    }

    // Balance categories cleanly when level is filling up
    if (buckets[targetLvl].length >= TARGET_PER_LEVEL) continue;
    seenText.add(key);

    buckets[targetLvl].push({
      id: `sb-${targetLvl}-${c.item.id}`,
      level: targetLvl,
      cat: c.cat,
      targetTagAr: buildTagAr(c.cat, targetLvl),
      text: t,
      promptAr: c.item.meaning.trim(),
      hintAr:
        c.cat === "questions"
          ? "ابدأ بأداة السؤال أو الفعل المساعد ثم الفاعل."
          : c.cat === "negation"
            ? "انتبه لموضع أداة النفي قرب الفعل."
            : c.cat === "connectors"
              ? "ضع أداة الربط في مكانها المنطقي بين الجملتين."
              : "تذكّر ترتيب الفاعل والفعل والتكملة السليم.",
      diagnosticAr: `صياغة صحيحة من المستوى ${targetLvl} — ركّز على ترتيب الكلمات والعلامات.`,
      extraDistractors: [],
    });
  }

  // Ensure C1 and C2 reach full TARGET_PER_LEVEL (300) using curated rich thematic combinations
  for (const lvl of ["C1", "C2"] as const) {
    const patterns = lvl === "C1" ? c1Patterns : c2Patterns;
    outer: for (let pIdx = 0; pIdx < patterns.length; pIdx++) {
      for (let tIdx = 0; tIdx < EXTRA_C1_C2_TOPICS.length; tIdx++) {
        if (buckets[lvl].length >= TARGET_PER_LEVEL) break outer;
        const topic = EXTRA_C1_C2_TOPICS[tIdx];
        const pat = patterns[pIdx];
        const [enText, arText, diag] = pat.build(topic[0], topic[1]);
        const key = enText.toLowerCase();
        if (seenText.has(key)) continue;
        seenText.add(key);
        buckets[lvl].push({
          id: `syn-${lvl}-${buckets[lvl].length + 1}`,
          level: lvl,
          cat: pat.cat,
          targetTagAr: buildTagAr(pat.cat, lvl),
          text: enText,
          promptAr: arText,
          hintAr: `انتبه إلى ${pat.cat === "connectors" ? "أداة الربط وبنية الجملتين" : pat.cat === "questions" ? "صيغة الاستفهام المتقدمة" : "موقع الفعل والتوكيد"}.`,
          diagnosticAr: diag,
          extraDistractors: [],
        });
      }
    }
  }

  // Also ensure A1/A2/B1/B2 fill up cleanly to TARGET_PER_LEVEL if any level fell short
  const fallbackOrder: CefrLevelId[] = ["A1", "A2", "B1", "B2"];
  for (const lvl of fallbackOrder) {
    if (buckets[lvl].length >= TARGET_PER_LEVEL) continue;
    for (const c of cleanCandidates) {
      if (buckets[lvl].length >= TARGET_PER_LEVEL) break;
      const t = c.item.text.trim();
      const key = t.toLowerCase();
      if (seenText.has(key)) continue;
      const wcOk =
        (lvl === "A1" && c.wordsCount <= 6) ||
        (lvl === "A2" && c.wordsCount >= 5 && c.wordsCount <= 8) ||
        (lvl === "B1" && c.wordsCount >= 6 && c.wordsCount <= 11) ||
        (lvl === "B2" && c.wordsCount >= 8 && c.wordsCount <= 14);
      if (!wcOk) continue;
      seenText.add(key);
      buckets[lvl].push({
        id: `sb-${lvl}-f-${c.item.id}`,
        level: lvl,
        cat: c.cat,
        targetTagAr: buildTagAr(c.cat, lvl),
        text: t,
        promptAr: c.item.meaning.trim(),
        hintAr: "رتّب القطع لتكوّن جملة سليمة طبيعية.",
        diagnosticAr: `صياغة صحيحة من المستوى ${lvl}.`,
        extraDistractors: [],
      });
    }
  }

  cachedPoolByLevel = buckets;
  return buckets;
}

// ============================================================================
// UNIVERSAL TOKENIZER FOR ALL ~60 LANGUAGES (INCLUDING JA/ZH/YUE/TH/KM)
// ============================================================================
const SEGMENTER_LANGS = new Set(["ja", "zh", "yue", "th", "km", "lo", "my"]);

export function tokenizeSentenceTiles(sentence: string, lang: string, maxChunks = 8): string[] {
  const clean = sentence.trim().replace(/\s+/g, " ");
  if (!clean) return [];

  const base = lang.trim().toLowerCase().split("-")[0] || "en";
  let rawTokens: string[] = [];

  if (SEGMENTER_LANGS.has(base) && typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const seg = new Intl.Segmenter(base === "yue" ? "zh-HK" : base, { granularity: "word" });
      const parts: string[] = [];
      for (const s of seg.segment(clean)) {
        const piece = s.segment.trim();
        if (!piece) continue;
        // Attach punctuation cleanly onto preceding chunk if exists
        if (!s.isWordLike && parts.length > 0 && /^[.,!?؟،。！？；;:"'」』)）]+$/.test(piece)) {
          parts[parts.length - 1] += piece;
        } else if (s.isWordLike || parts.length === 0) {
          parts.push(piece);
        } else {
          parts[parts.length - 1] += piece;
        }
      }
      rawTokens = parts.filter(Boolean);
    } catch {
      rawTokens = clean.split("");
    }
  } else {
    rawTokens = clean.split(/\s+/).filter(Boolean);
  }

  if (rawTokens.length <= 1 && clean.length >= 4 && !clean.includes(" ")) {
    // Fallback chunk split for unspaced script if segmenter wasn't triggered
    const size = Math.max(2, Math.ceil(clean.length / 5));
    const chunks: string[] = [];
    for (let i = 0; i < clean.length; i += size) {
      chunks.push(clean.slice(i, i + size));
    }
    rawTokens = chunks;
  }

  // Gently merge tiny neighbor pieces if token count exceeds maxChunks so tiles stay comfortable (4-8 tiles)
  const sep = SEGMENTER_LANGS.has(base) ? "" : " ";
  while (rawTokens.length > maxChunks) {
    let minPairIdx = 0;
    let minLen = Infinity;
    for (let i = 0; i < rawTokens.length - 1; i++) {
      const pairLen = rawTokens[i].length + rawTokens[i + 1].length;
      if (pairLen < minLen) {
        minLen = pairLen;
        minPairIdx = i;
      }
    }
    const merged = `${rawTokens[minPairIdx]}${sep}${rawTokens[minPairIdx + 1]}`;
    rawTokens.splice(minPairIdx, 2, merged);
  }

  return rawTokens;
}
