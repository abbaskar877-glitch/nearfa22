import type {
  ExamCertSpec,
  ExamGrammarDrill,
  ExamListeningBlock,
  ExamReadingPassage,
  ExamSentenceBuildSpec,
  ExamSpeakingCue,
  ExamVocabItem,
  ExamWritingPrompt,
} from "../types";

export interface FamilyExamBank {
  domains: Array<{ title: string; arabic: string }>;
  vocab: Omit<ExamVocabItem, "id">[];
  grammarDrills: ExamGrammarDrill[];
  sentenceBuilds: ExamSentenceBuildSpec[];
  listeningRapid: (stageNumber: number) => ExamListeningBlock;
  listeningExtended: (stageNumber: number) => ExamListeningBlock;
  reading: (stageNumber: number) => ExamReadingPassage;
  speaking: ExamSpeakingCue[];
  writingPrompts: ExamWritingPrompt[];
}

/* ============================================================================
   ENGLISH SPECIALIZED EXAMS (TOEFL iBT, Cambridge C1/C2, OET, PTE, DET, TOEIC)
   ============================================================================ */

const EN_TOEFL_BANK: FamilyExamBank = {
  domains: [
    { title: "Campus Lectures & Anthropology", arabic: "المحاضرات الجامعية والأنثروبولوجيا" },
    { title: "Biology, Ecology & Climate Science", arabic: "الأحياء والبيئة وعلوم المناخ" },
    { title: "Astrophysics & Engineering Design", arabic: "الفيزياء الفلكية والتصميم الهندسي" },
    { title: "Integrated Reading-Listening Synthesis", arabic: "التركيب المدمج في TOEFL iBT و PTE" },
    { title: "Use of English & Academic Rhetoric", arabic: "استخدام اللغة وبلاغة كامبريدج المتقدمة" },
  ],
  vocab: [
    {
      term: "ubiquitous",
      reading: "/juːˈbɪk.wɪ.təs/",
      toneOrTag: "TOEFL / C2 · Adj",
      arabic: "منتشر في كل مكان على نحو واسع",
      collocation: "become ubiquitous in modern labs",
      contextSentence: "Smartphone sensors have become ubiquitous in field ecology experiments across the globe.",
      contextArabic: "أصبحت مستشعرات الهواتف الذكية منتشرة في كل مكان ضمن تجارب البيئة الميدانية.",
      examTip: "كلمة متكررة في محاضرات التكنولوجيا والعلوم في TOEFL iBT و Cambridge CPE.",
    },
    {
      term: "corroborate",
      reading: "/kəˈrɒb.ə.reɪt/",
      toneOrTag: "TOEFL / C1 · Verb",
      arabic: "يُؤيّد / يُعزّز بدليل علمي إضافي",
      collocation: "corroborate the hypothesis",
      contextSentence: "Ice-core gas bubbles corroborate the geologists' timeline of sudden warming.",
      contextArabic: "فقاعات الغاز في لبّ الجليد تُعزّز الجدول الزمني للجيولوجيين حول الاحترار المفاجئ.",
      examTip: "تُستخدم بكثافة في مقالة Integrated Writing لربط المحاضرة بنص القراءة.",
    },
    {
      term: "mitigate",
      reading: "/ˈmɪt.ɪ.ɡeɪt/",
      toneOrTag: "Academic C1 · Verb",
      arabic: "يُخفّف من حدّة / يحدّ من الأضرار",
      collocation: "mitigate adverse effects",
      contextSentence: "Wetland restoration can substantially mitigate coastal storm damage.",
      contextArabic: "يمكن لاستعادة الأراضي الرطبة أن تخفف بشكل كبير من أضرار العواصف الساحلية.",
      examTip: "بديل رفيع لـ reduce في اختبارات ETS وكامبريدج.",
    },
    {
      term: "disparity",
      reading: "/dɪˈspær.ə.ti/",
      toneOrTag: "C1 / TOEIC · Noun",
      arabic: "تفاوت / فجوة واضحة بين مستويين",
      collocation: "glaring regional disparity",
      contextSentence: "The quarterly audit revealed a widening disparity between urban and rural clinic funding.",
      contextArabic: "كشف التدقيق الفصلي عن تفاوت متسع بين تمويل العيادات الحضرية والريفية.",
      examTip: "مهم جداً في TOEFL Academic Discussion و OET.",
    },
    {
      term: "albeit",
      reading: "/ɔːlˈbiː.ɪt/",
      toneOrTag: "C2 CAE/CPE · Conj",
      arabic: "على الرغم من / ولو كان ذلك على نحوٍ...",
      collocation: "albeit at a slower pace",
      contextSentence: "Productivity rose steadily throughout Q3, albeit at a slightly slower pace than projected.",
      contextArabic: "ارتفعت الإنتاجية بثبات خلال الربع الثالث، ولو بوتيرة أبطأ قليلاً من المتوقع.",
      examTip: "تأتي بعدها شبه جملة أو صفة مباشرة دون فعل تام.",
    },
    {
      term: "anomalous",
      reading: "/əˈnɒm.ə.ləs/",
      toneOrTag: "TOEFL Science · Adj",
      arabic: "شاذ عن القاعدة / غير اعتيادي في البيانات",
      collocation: "anomalous temperature spike",
      contextSentence: "Astronomers flagged the anomalous radio burst for immediate follow-up observation.",
      contextArabic: "أشار علماء الفلك إلى الاندفاع الراديوي غير الاعتيادي للمتابعة الفورية.",
      examTip: "كثير الظهور في فقرات الفيزياء والفلك في TOEFL Reading.",
    },
    {
      term: "prognosis",
      reading: "/prɒɡˈnəʊ.sɪs/",
      toneOrTag: "OET Medical · Noun",
      arabic: "المآل الطبي / توقّع سير المرض",
      collocation: "favorable long-term prognosis",
      contextSentence: "With early physiotherapy, the patient carries an encouraging six-month prognosis.",
      contextArabic: "مع العلاج الطبيعي المبكر، يحمل المريض مآلاً طبياً مشجعاً خلال ستة أشهر.",
      examTip: "أساسي في خطابات الإحالة الطبية OET Writing.",
    },
    {
      term: "procurement",
      reading: "/prəˈkjʊə.mənt/",
      toneOrTag: "TOEIC Business · Noun",
      arabic: "المشتريات والتوريد المؤسسي",
      collocation: "streamline procurement workflows",
      contextSentence: "The new digital ledger will streamline procurement approvals across twelve regional offices.",
      contextArabic: "سيسهّل السجل الرقمي الجديد موافقات المشتريات عبر اثني عشر مكتباً إقليمياً.",
      examTip: "متلازمة متكررة في قسم المراسلات المزدوجة في TOEIC.",
    },
    {
      term: "precipitate",
      reading: "/prɪˈsɪp.ɪ.teɪt/",
      toneOrTag: "C2 · Verb",
      arabic: "يُعجّل بحدوث أزمة أو تحوّل مفاجئ",
      collocation: "precipitate a policy shift",
      contextSentence: "Tightening credit rules unexpectedly precipitated a wave of small-bank mergers.",
      contextArabic: "عجّل تشديد قواعد الائتمان على نحو غير متوقع بموجة اندماجات في البنوك الصغيرة.",
      examTip: "يظهر في أسئلة Vocabulary-in-Context في TOEFL و PTE.",
    },
    {
      term: "triage",
      reading: "/ˈtriː.ɑːʒ/",
      toneOrTag: "OET / Clinical · Noun",
      arabic: "فرز الحالات حسب الأولوية والطوارئ",
      collocation: "rapid emergency triage",
      contextSentence: "Experienced nurses oversee rapid triage before transferring critical trauma patients.",
      contextArabic: "تشرف الممرضات ذوات الخبرة على الفرز السريع قبل نقل حالات الإصابات الحرجة.",
      examTip: "كلمة محورية في قسم القراءة السريعة OET Part A.",
    },
  ],
  grammarDrills: [
    {
      category: "Cambridge C1/C2 Inversion",
      prompt: "اختر الترتيب الصحيح للقلب البلاغي بعد Little:",
      snippet: "Little ___ that the acoustic sensor had already recorded the anomaly.",
      options: ["did the researchers realize", "the researchers realized", "were the researchers realize", "have realized the researchers"],
      answer: "did the researchers realize",
      explanation: "عند تصدّر Little / Seldom / Rarely في بداية الجملة الفصيحة، يجب تقديم الفعل المساعد على الفاعل: Little did + subject + bare infinitive.",
    },
    {
      category: "TOEFL Integrated Contrast",
      prompt: "أي رابط يناقض نص القراءة بدقة في سؤال Integrated Writing؟",
      snippet: "The reading claims urban vertical farms cut costs; ___, the lecturer argues energy bills triple in winter.",
      options: ["conversely", "moreover", "consequently", "likewise"],
      answer: "conversely",
      explanation: "المحاضرة تدحض ادعاء نص القراءة، لذا نحتاج رابط تضاد صريح مثل conversely أو in contrast.",
    },
    {
      category: "Key Word Transformation (C2)",
      prompt: "أكمل إعادة الصياغة باستخدام الكلمة المفتاحية ACCOUNT:",
      snippet: "On ___ must staff disclose confidential patient records.",
      options: ["no account", "any account", "the account", "less account"],
      answer: "no account",
      explanation: "التعبير الثابت في Cambridge C1/C2 هو: On no account + auxiliary + subject (تحت أي ظرف لا يجوز...).",
    },
    {
      category: "OET Clinical Passive",
      prompt: "اختر الصياغة الأدق لخطاب الإحالة الطبي OET:",
      snippet: "Mr. Alvarez ___ on oral antibiotics for five days prior to admission.",
      options: ["had been commenced", "was commencing to", "did commence him", "has been commence"],
      answer: "had been commenced",
      explanation: "في السجلات الطبية الرصينة قبل القبول بالمستشفى نستخدم الماضي التام المبني للمجهول: had been commenced on.",
    },
  ],
  sentenceBuilds: [
    {
      arabicMeaning: "على النقيض من نص القراءة، يشكك المحاضر في جدوى الطاقة الشمسية المدارية.",
      grammarPoint: "TOEFL Integrated Writing Opening",
      tokens: ["In", "direct", "contrast", "to", "the", "reading,", "the", "lecturer", "challenges", "orbital", "solar", "feasibility."],
    },
    {
      arabicMeaning: "لو لم تتدخل العيادة مبكراً، لكانت الأعراض قد تفاقمت بشدة.",
      grammarPoint: "Cambridge Third Conditional Inversion",
      tokens: ["Had", "the", "clinic", "not", "intervened", "early,", "the", "symptoms", "would", "have", "worsened."],
    },
  ],
  listeningRapid: (stage) => ({
    title: `ETS Campus & Workplace Audio Trap · Stage ${stage}`,
    durationLabel: "1:15",
    script:
      "Student: Excuse me, Professor Lin, I noticed the deadline for the geology fieldwork dossier is listed as Friday on the syllabus, yet the portal says Wednesday evening. Professor Lin: Ah, good catch! Because the chemistry lab reserved the spectrometers for Thursday morning, we actually brought the draft upload forward to Wednesday at 5 PM, though the final peer-reviewed report remains due next Monday. Please keep your sample logs concise—no more than four pages, excluding data tables.",
    keywords: ["Wednesday at 5 PM", "peer-reviewed", "Monday", "excluding data tables"],
    questions: [
      {
        id: `en-lr-1-${stage}`,
        subKind: "mcq",
        prompt: "متى يجب رفع المسوّدة (draft upload) على البوابة الإلكترونية فعلياً؟",
        options: ["الأربعاء الساعة 5 مساءً", "الجمعة كما في المنهج", "صباح الخميس", "الاثنين المقبل"],
        answer: "الأربعاء الساعة 5 مساءً",
        hint: "استمع لعبارة: brought the draft upload forward to...",
        explanation: "الأستاذ غيّر الموعد بسبب حجز الأجهزة يوم الخميس فقدّم المسوّدة إلى الأربعاء 5 مساءً.",
      },
      {
        id: `en-lr-2-${stage}`,
        subKind: "fill",
        prompt: "كم الحد الأقصى لعدد صفحات السجل بدون احتساب جداول البيانات؟ (اكتب رقماً أو كلمة إنجليزية)",
        answer: "four",
        acceptedAnswers: ["4", "four", "four pages"],
        hint: "استمع للجملة الأخيرة: no more than ____ pages.",
        explanation: "النص ينص على أربع صفحات كحد أقصى: no more than four pages, excluding data tables.",
      },
    ],
  }),
  listeningExtended: (stage) => ({
    title: `Academic Lecture Audio Briefing · Stage ${stage}`,
    durationLabel: "1:45",
    script:
      "Today in Marine Ecology, let's examine why kelp forests along temperate coastlines fluctuate so dramatically. Many textbooks attribute die-offs purely to rising surface water temperatures. However, a twelve-year telemetry study off Vancouver Island revealed a subtler driver: once sea otter populations dropped, purple sea urchins multiplied unchecked and grazed down entire kelp canopies within two seasons. Interestingly, when winter storms cooled the bay briefly, kelp did not rebound unless urchin density fell below three per square meter. Therefore, trophic cascades—top-down predator shifts—often outweigh slow thermal trends when ecosystems tip rapidly.",
    keywords: ["kelp forests", "sea urchins", "three per square meter", "trophic cascades"],
    questions: [
      {
        id: `en-le-1-${stage}`,
        subKind: "mcq",
        prompt: "ما السبب الرئيسي الخفي وراء تراجع غابات عشب البحر وفق دراسة فانكوفر؟",
        options: [
          "انخفاض الثعالب البحرية وتكاثر قنافذ البحر",
          "ارتفاع حرارة السطح فقط",
          "نقص الأكسجين في الشتاء",
          "تيارات المحيط الهادئ الموسمية",
        ],
        answer: "انخفاض الثعالب البحرية وتكاثر قنافذ البحر",
        hint: "قارن بين textbook claim وبين كلمة However...",
        explanation: "الدراسة بيّنت أن غياب المفترس الطبيعي سمح لقنافذ البحر بالتهام الأعشاب بسرعة.",
      },
      {
        id: `en-le-2-${stage}`,
        subKind: "paraphrase",
        prompt: "ما الشرط اللازم لتعافي عشب البحر حتى لو بردت المياه شتاءً؟",
        options: [
          "انخفاض كثافة قنافذ البحر إلى أقل من 3 في المتر المربع",
          "زيادة العواصف الشتوية",
          "انخفاض الملوحة في الخليج",
          "هجرة الأسماك الكبيرة",
        ],
        answer: "انخفاض كثافة قنافذ البحر إلى أقل من 3 في المتر المربع",
        hint: "انتبه لشرط unless...",
        explanation: "المحاضر يذكر صراحة: unless urchin density fell below three per square meter.",
      },
    ],
  }),
  reading: (stage) => ({
    title: `Urban Microclimates & Reflective Pavements · Passage ${stage}`,
    subtitle: "Academic Reading Inference & Evidence",
    paragraphs: [
      {
        label: "A",
        text: "Dense metropolitan corridors routinely record night-time temperatures three to five degrees higher than adjacent farmland because dark asphalt stores solar radiation throughout the afternoon.",
      },
      {
        label: "B",
        text: "To counter this heat-island phenomenon, several municipal engineering teams coated residential avenues with high-albedo pale sealants. Early satellite sensors confirmed a drop of nearly two degrees in street-surface readings.",
      },
      {
        label: "C",
        text: "Yet follow-up pedestrian audits uncovered an unintended trade-off: bright horizontal coatings reflected ultraviolet glare directly onto unshaded storefronts and walkers, raising perceived thermal stress at midday unless paired with street-tree canopies.",
      },
    ],
    questions: [
      {
        id: `en-rd-1-${stage}`,
        subKind: "inference",
        prompt: "لماذا لم تنجح الطلاءات العاكسة وحدها في إراحة المشاة ظهراً؟",
        options: [
          "لأنها عكست وهج الأشعة فوق البنفسجية نحو الواجهات والمارة في غياب الأشجار",
          "لأن الأسفلت الغامق استمر في الامتصاص ليلاً",
          "لأن الأقمار الصناعية أخطأت في القياس",
          "لأن الأمطار أزالت الطلاء فوراً",
        ],
        answer: "لأنها عكست وهج الأشعة فوق البنفسجية نحو الواجهات والمارة في غياب الأشجار",
        paragraphLabel: "C",
        evidenceSentence: "bright horizontal coatings reflected ultraviolet glare directly onto unshaded storefronts and walkers",
        explanation: "الفقرة C تشرح أن انعكاس الوهج على المارة زاد الإجهاد الحراري المُدرَك ما لم يقترن بظل الأشجار.",
      },
      {
        id: `en-rd-2-${stage}`,
        subKind: "tf",
        prompt: "True or False: الطلاءات الفاتحة لم تخفض حرارة سطح الشارع أبداً بحسب الأقمار الصناعية.",
        options: ["True", "False", "Not Given"],
        answer: "False",
        paragraphLabel: "B",
        evidenceSentence: "Early satellite sensors confirmed a drop of nearly two degrees in street-surface readings.",
        explanation: "الفقرة B تؤكد انخفاضاً يقارب درجتين في قراءات سطح الشارع.",
      },
    ],
  }),
  speaking: [
    {
      partLabel: "Academic Discussion / Part 3",
      question: "Should universities replace traditional final exams with continuous project-based portfolios?",
      bullets: ["Fairness under timed pressure", "AI plagiarism risks", "Real-world readiness"],
      modelAnswer:
        "While continuous portfolios undoubtedly mirror real workplace workflows, abolishing timed assessments altogether risks masking individual mastery. A hybrid model—combining supervised oral defences with applied term projects—strikes the most equitable balance.",
      keyExpressions: ["strike an equitable balance", "mirror workplace workflows", "mask individual mastery"],
    },
  ],
  writingPrompts: [
    {
      id: "en-wrt-1",
      taskLabel: "Academic Argument / Integrated Task",
      targetLengthLabel: "150–250 words",
      prompt: "Summarize the trade-off between high-albedo road coatings and urban tree canopies based on academic evidence.",
      arabicGuide: "لخّص المفاضلة بين الطلاء العاكس للحرارة والتشجير الحضري مستعملاً روابط التضاد الأكاديمية.",
      modelAnswer:
        "Although high-albedo coatings measurably lower street-surface temperatures, they inadvertently amplify midday glare for pedestrians. Consequently, municipal planners must pair reflective surfacing with dense tree canopies to achieve genuine thermal comfort.",
      rubricChecklist: ["التحفظ الأكاديمي (measurably / inadvertently)", "الربط المنطقي الدقيق", "وضوح الأطروحة والاستنتاج"],
    },
  ],
};

/* ============================================================================
   FRENCH (DELF / DALF / TCF / TEF) AUTHENTIC BANK
   ============================================================================ */

const FRENCH_BANK: FamilyExamBank = {
  domains: [
    { title: "Société, Citoyenneté & Médias", arabic: "المجتمع والمواطنة والإعلام الفرنكوفوني" },
    { title: "Écologie & Transition Énergétique", arabic: "البيئة والتحول الطاقوي" },
    { title: "Enseignement Supérieur & Recherche", arabic: "التعليم العالي والبحث في فرنسا وكندا" },
    { title: "Monde du Travail & Innovation", arabic: "عالم العمل والابتكار المهني" },
    { title: "Synthèse DALF C1/C2 & Argumentation", arabic: "التلخيص الأكاديمي والحجاج في DALF C1/C2" },
  ],
  vocab: [
    {
      term: "néanmoins",
      reading: "/ne.ɑ̃.mwɛ̃/",
      toneOrTag: "DELF B2–C2 · Adverbe",
      arabic: "ومع ذلك / غير أن (رابط تضاد رسمي)",
      collocation: "Il convient néanmoins de souligner",
      contextSentence: "Le télétravail accroît l'autonomie ; néanmoins, il fragilise parfois la cohésion d'équipe.",
      contextArabic: "يعزز العمل عن بُعد الاستقلالية؛ غير أنه يُضعف أحياناً تماسك الفريق.",
      examTip: "مفضل على mais في كتابة المقالات الحجاجية DELF B2 و DALF.",
    },
    {
      term: "enjeu",
      reading: "/ɑ̃.ʒø/",
      toneOrTag: "DELF B2 · Nom masc.",
      arabic: "رهان / تحدٍ مصيري جوهري",
      collocation: "un enjeu environnemental majeur",
      contextSentence: "La préservation des nappes phréatiques constitue un enjeu décisif pour les décennies à venir.",
      contextArabic: "يمثل الحفاظ على المياه الجوفية رهاناً حاسماً للعقود القادمة.",
      examTip: "لا غنى عنه في افتتاحية العرض الشفهي Monologue suivi.",
    },
    {
      term: "pourtant",
      reading: "/puʁ.tɑ̃/",
      toneOrTag: "DELF B1 · Conjonction",
      arabic: "مع ذلك / رغم أن المتوقع عكس ذلك",
      collocation: "et pourtant",
      contextSentence: "Le budget a doublé cette année ; pourtant, les retards ferroviaires persistent.",
      contextArabic: "تضاعفت الميزانية هذا العام؛ ومع ذلك لا تزال تأخيرات القطارات مستمرة.",
      examTip: "انتبه للتمييز بينه وبين plutôt (بالأحرى) في اختبارات TCF.",
    },
    {
      term: "pallier",
      reading: "/pa.lje/",
      toneOrTag: "DALF C1/C2 · Verbe transitif",
      arabic: "يتدارك نقصاً / يُعوّض عجزاً",
      collocation: "pallier le manque de personnel",
      contextSentence: "La formation continue permet de pallier les pénuries de compétences numériques.",
      contextArabic: "يتيح التدريب المستمر تدارك نقص الكفاءات الرقمية.",
      examTip: "فخ كلاسيكي في TEF/TCF: الفعل pallier متعدٍ مباشر (pallier quelque chose) وليس pallier à!",
    },
    {
      term: "davantage",
      reading: "/da.vɑ̃.taʒ/",
      toneOrTag: "DELF B2 · Adverbe",
      arabic: "أكثر بكثير / بشكل أكبر",
      collocation: "investir davantage dans",
      contextSentence: "Les municipalités doivent investir davantage dans les pistes cyclables sécurisées.",
      contextArabic: "يجب على البلديات الاستثمار بشكل أكبر في مسارات الدراجات الآمنة.",
      examTip: "يُكتب كلمة واحدة davantage بدون فاصلة، ولا يرتبط بـ de إلا مع اسم: davantage de temps.",
    },
    {
      term: "susceptible de",
      reading: "/sy.sɛp.tibl də/",
      toneOrTag: "DALF C1 · Locution",
      arabic: "من شأنه أن / قابل لأن",
      collocation: "une mesure susceptible de réduire",
      contextSentence: "Cette réforme est susceptible d'améliorer l'insertion professionnelle des jeunes diplômés.",
      contextArabic: "من شأن هذا الإصلاح أن يحسّن الاندماج المهني للخريجين الجدد.",
      examTip: "أسلوب أكاديمي للتحفّظ بديلاً عن peut أو va.",
    },
    {
      term: "à l'instar de",
      reading: "/a lɛ̃s.taʁ də/",
      toneOrTag: "DALF C2 · Préposition",
      arabic: "على غرار / أسوةً بـ",
      collocation: "à l'instar d'autres métropoles",
      contextSentence: "À l'instar de Lyon, plusieurs villes limitent désormais l'accès des véhicules anciens.",
      contextArabic: "على غرار مدينة ليون، تقيد عدة مدن الآن دخول المركبات القديمة.",
      examTip: "من أرقى التراكيب في تلخيص النصوص Synthèse de documents.",
    },
    {
      term: "contraindre",
      reading: "/kɔ̃.tʁɛ̃dʁ/",
      toneOrTag: "B2 · Verbe",
      arabic: "يُجبر / يُرغم على",
      collocation: "contraindre les entreprises à",
      contextSentence: "La hausse des loyers contraint de nombreux étudiants à vivre en périphérie.",
      contextArabic: "يرغم ارتفاع الإيجارات العديد من الطلبة على السكن في الضواحي.",
      examTip: "ياخذ حرف الجر à قبل المصدر: contraindre quelqu'un à + infinitif.",
    },
  ],
  grammarDrills: [
    {
      category: "Subjonctif vs Indicatif (DELF B2/TCF)",
      prompt: "اختر الصيغة الصحيحة للفعل بعد التعبير التالي:",
      snippet: "Bien que le rapport ___ encourageant, plusieurs chercheurs restent sceptiques.",
      options: ["soit", "est", "sera", "étant"],
      answer: "soit",
      explanation: "الرابط bien que (على الرغم من أن) يفرض دائماً صيغة الشرط/التمني Le Subjonctif: soit.",
    },
    {
      category: "Faute fréquente à éviter (DALF)",
      prompt: "أي جملة فرنسية خالية من الأخطاء الأسلوبية الشائعة؟",
      snippet: "تصحيح التركيب مع الفعل pallier:",
      options: [
        "Ces bourses visent à pallier le manque de financement.",
        "Ces bourses visent à pallier au manque de financement.",
        "Ces bourses visent à pallier sur le manque de financement.",
        "Ces bourses visent à pallier de financement.",
      ],
      answer: "Ces bourses visent à pallier le manque de financement.",
      explanation: "الفعل pallier متعدٍ مباشر (ohne à) في المعيار الأكاديمي الفرنسي.",
    },
    {
      category: "Accord du Participe Passé (TCF/TEF)",
      prompt: "أكمل الجملة بالموافقة الصرفية الصحيحة:",
      snippet: "Les décisions que la direction a ___ hier s'appliqueront dès lundi.",
      options: ["prises", "pris", "prise", "prendre"],
      answer: "prises",
      explanation: "المفعول به المباشر (les décisions، مؤنث جمع) سبق الفعل المساعد avoir عبر que، لذا يُطابق اسم المفعول: prises.",
    },
  ],
  sentenceBuilds: [
    {
      arabicMeaning: "على الرغم من أن النتائج واعدة، يجب توسيع نطاق التجربة.",
      grammarPoint: "Subjonctif + Concession",
      tokens: ["Bien", "que", "les", "résultats", "soient", "prometteurs,", "il", "faut", "élargir", "l'expérience."],
    },
    {
      arabicMeaning: "على غرار عدة مدن أوروبية، تشجع باريس النقل النظيف.",
      grammarPoint: "DALF C1 Locution",
      tokens: ["À", "l'instar", "de", "plusieurs", "villes", "européennes,", "Paris", "encourage", "la", "mobilité", "douce."],
    },
  ],
  listeningRapid: (stage) => ({
    title: `Radio France · Compréhension Orale (DELF B2/TCF) · ${stage}`,
    durationLabel: "1:15",
    script:
      "Journaliste : Bonjour à tous. Dès le 15 octobre, la médiathèque municipale adopte de nouveaux horaires. Contrairement à ce qui avait été annoncé en juin, l'établissement restera ouvert jusqu'à 21 heures le jeudi, et non le mardi. Par ailleurs, l'emprunt de manuels numériques devient gratuit pour les résidents titulaires de la carte jeunesse, tandis que le tarif annuel de quinze euros demeure inchangé pour les lecteurs extérieurs.",
    keywords: ["15 octobre", "jeudi", "21 heures", "gratuit"],
    questions: [
      {
        id: `fr-lr-1-${stage}`,
        subKind: "mcq",
        prompt: "في أي يوم ستبقى المكتبة مفتوحة حتى الساعة 21:00 وفق القرار النهائي؟",
        options: ["الخميس (le jeudi)", "الثلاثاء (le mardi)", "السبت", "الاثنين"],
        answer: "الخميس (le jeudi)",
        hint: "اسمع الفخ: et non le mardi!",
        explanation: "المذيعة توضح التصحيح: jusqu'à 21 heures le jeudi, et non le mardi.",
      },
      {
        id: `fr-lr-2-${stage}`,
        subKind: "tf",
        prompt: "Vrai ou Faux : يستفيد القراء من خارج البلدية من مجانية البطاقة السنوية.",
        options: ["Vrai", "Faux", "On ne sait pas"],
        answer: "Faux",
        hint: "انتبه لعبارة: quinze euros demeure inchangé pour les lecteurs extérieurs.",
        explanation: "القراء من خارج المنطقة يدفعون 15 يورو سنوياً دون تغيير.",
      },
    ],
  }),
  listeningExtended: (stage) => ({
    title: `Débat Universitaire · Transition Urbaine (DALF C1) · ${stage}`,
    durationLabel: "1:40",
    script:
      "Intervenant : On entend souvent que piétonniser les centres historiques suffit à réduire la pollution atmosphérique. Toutefois, une enquête menée à Strasbourg montre qu'en l'absence de parkings relais aux portes de la ville, le trafic se reporte simplement sur les quartiers voisins. Ce n'est qu'en combinant des tramways fréquents avec une tarification progressive du stationnement que les émissions globales chutent durablement de vingt-deux pour cent.",
    keywords: ["parkings relais", "trafic se reporte", "tramways fréquents", "vingt-deux pour cent"],
    questions: [
      {
        id: `fr-le-1-${stage}`,
        subKind: "mcq",
        prompt: "ما الخطر الذي يحدث عند جعل وسط المدينة للمشاة دون مواقف انتقالية بالخارج؟",
        options: [
          "انتقال الازدحام المروري إلى الأحياء المجاورة فقط",
          "توقف خطوط الترامواي نهائياً",
          "انخفاض التلوث بنسبة 50% فوراً",
          "إغلاق المتاجر التاريخية",
        ],
        answer: "انتقال الازدحام المروري إلى الأحياء المجاورة فقط",
        hint: "راقب الفعل: le trafic se reporte...",
        explanation: "التقرير يؤكد أن السيارات تنتقل ببساطة إلى الأحياء المحيطة في غياب parkings relais.",
      },
    ],
  }),
  reading: (stage) => ({
    title: `L'économie de l'attention à l'université · Texte ${stage}`,
    subtitle: "Compréhension Écrite DELF B2 / DALF C1",
    paragraphs: [
      {
        label: "1",
        text: "Plusieurs facultés françaises observent une baisse de la lecture approfondie de longs ouvrages au profit de résumés fragmentés consultés sur écran.",
      },
      {
        label: "2",
        text: "Néanmoins, attribuer cette évolution uniquement aux réseaux sociaux serait réducteur : la surcharge des emplois du temps étudiants favorise également la recherche d'informations immédiates.",
      },
    ],
    questions: [
      {
        id: `fr-rd-1-${stage}`,
        subKind: "inference",
        prompt: "ما رأي الكاتب في تحميل شبكات التواصل وحدها مسؤولية تراجع القراءة الطويلة؟",
        options: [
          "يرى أن ذلك تبسيط مُخلّ لأن ضغط الجداول الدراسية عامل آخر",
          "يؤكد أن شبكات التواصل هي السبب الوحيد 100%",
          "ينكر وجود أي تراجع في القراءة الجامعية",
          "يطالب بحظر الهواتف في الجامعات فوراً",
        ],
        answer: "يرى أن ذلك تبسيط مُخلّ لأن ضغط الجداول الدراسية عامل آخر",
        paragraphLabel: "2",
        evidenceSentence: "attribuer cette évolution uniquement aux réseaux sociaux serait réducteur",
        explanation: "الكلمة المفتاحية réducteur تبين أن الكاتب يرفض السبب الأحادي ويضيف عامل ضغط الأوقات.",
      },
    ],
  }),
  speaking: [
    {
      partLabel: "DELF B2 / DALF C1 · Exposé Argumenté",
      question: "Faut-il instaurer une semaine de travail de quatre jours dans les administrations publiques ?",
      bullets: ["Productivité et bien-être", "Continuité du service aux citoyens", "Exemples européens"],
      modelAnswer:
        "À mon sens, l'expérimentation de la semaine de quatre jours présente des atouts indéniables pour fidéliser les agents, à condition de maintenir une permanence par rotation afin de ne pas pénaliser les usagers.",
      keyExpressions: ["à mon sens", "des atouts indéniables", "à condition de", "ne pas pénaliser"],
    },
  ],
  writingPrompts: [
    {
      id: "fr-wrt-1",
      taskLabel: "Lettre Formelle / Essai Argumentatif",
      targetLengthLabel: "160–250 mots",
      prompt: "Rédigez un paragraphe argumentatif sur l'importance de combiner transports collectifs et zones piétonnes.",
      arabicGuide: "استعمل الروابط الفرنسية الرصينة مثل néanmoins و par conséquent و en outre.",
      modelAnswer:
        "S'il est indéniable que les zones piétonnes apaisent les centres urbains, elles restent insuffisantes à elles seules. En effet, il convient de développer parallèlement des réseaux de tramway fiables afin de garantir l'accessibilité de tous les citoyens.",
      rubricChecklist: ["أسلوب رسمي متماسك", "روابط منطقية متعددة", "صحة التطابق النحوي"],
    },
  ],
};

/* ============================================================================
   GERMAN (Goethe A1–C2 / TestDaF / telc) AUTHENTIC BANK
   ============================================================================ */

const GERMAN_BANK: FamilyExamBank = {
  domains: [
    { title: "Alltag, Studium & Hochschulkultur", arabic: "الحياة الجامعية والثقافة في ألمانيا" },
    { title: "Wissenschaft, Technik & Umwelt", arabic: "العلوم والتقنية وحماية البيئة (TestDaF)" },
    { title: "Gesellschaft, Arbeitsmarkt & Medizin", arabic: "المجتمع وسوق العمل والألمانية الطبية telc" },
    { title: "Grafikbeschreibung & Erörterung", arabic: "وصف المخططات البيانية والنقاش العلمي" },
  ],
  vocab: [
    {
      term: "allerdings",
      reading: "/ˈalɐˌdɪŋs/",
      toneOrTag: "Goethe B1–C1 · Adverb",
      arabic: "غير أن / إلا أن (قيد أو استدراك)",
      collocation: "Es gibt allerdings einen Haken",
      contextSentence: "Das neue Stipendienprogramm klingt attraktiv; allerdings setzt es fließende Deutschkenntnisse voraus.",
      contextArabic: "يبدو برنامج المنح الجديد جذاباً؛ غير أنه يشترط إتقان اللغة الألمانية بطلاقة.",
      examTip: "مفتاح أساسي في TestDaF Leseverstehen لاكتشاف التناقض والاستثناء.",
    },
    {
      term: "voraussetzen",
      reading: "/foˈʁaʊ̯sˌzɛt͡sn̩/",
      toneOrTag: "TestDaF / C1 · Verb",
      arabic: "يشترط مسبقاً / يتطلب",
      collocation: "Kenntnisse voraussetzen",
      contextSentence: "Ein Medizinstudium in Deutschland setzt mindestens das Sprachniveau C1 voraus.",
      contextArabic: "تشترط دراسة الطب في ألمانيا مستوى لغوياً C1 على الأقل.",
      examTip: "فعل منفصل (trennbares Verb): يرحل voraus إلى نهاية الجملة الرئيسية.",
    },
    {
      term: "maßgeblich",
      reading: "/ˈmaːsˌɡeːplɪç/",
      toneOrTag: "Goethe C1/C2 · Adj",
      arabic: "حاسم / جوهري / مؤثّر بفعالية",
      collocation: "maßgeblich dazu beitragen",
      contextSentence: "Praxisnahe Labore tragen maßgeblich zur Qualität der Ingenieurausbildung bei.",
      contextArabic: "تساهم المختبرات العملية بشكل حاسم في جودة تأهيل المهندسين.",
      examTip: "المتلازمة الذهبية: maßgeblich zu + Dativ beitragen.",
    },
    {
      term: "hingegen",
      reading: "/ˈhɪnˌɡeːɡn̩/",
      toneOrTag: "TestDaF · Konjunktionaladverb",
      arabic: "في المقابل / على النقيض من ذلك",
      collocation: "Im Westen ..., im Osten hingegen ...",
      contextSentence: "Während die Geburtenrate sank, stieg hingegen der Anteil älterer Berufstätiger deutlich an.",
      contextArabic: "بينما انخفض معدل المواليد، ارتفعت في المقابل نسبة العاملين الأكبر سناً بوضوح.",
      examTip: "مثالي في وصف الرسوم البيانية Grafikbeschreibung للمقارنة بين مجموعتين.",
    },
    {
      term: "verzeichnen",
      reading: "/fɛɐ̯ˈt͡saɪ̯çnən/",
      toneOrTag: "TestDaF Grafik · Verb",
      arabic: "يسجّل (ارتفاعاً / انخفاضاً في الإحصاءات)",
      collocation: "einen starken Anstieg verzeichnen",
      contextSentence: "Zwischen 2018 und 2024 verzeichnete die erneuerbare Energie einen Anstieg um 35 Prozent.",
      contextArabic: "بين عامي 2018 و2024 سجّلت الطاقة المتجددة ارتفاعاً بنسبة 35 بالمئة.",
      examTip: "أهم فعل في القسم الثالث من الكتابة لـ TestDaF لوصف الأرقام والبيانات.",
    },
    {
      term: "trotzdem",
      reading: "/ˈtʁɔt͡sdeːm/",
      toneOrTag: "Goethe B1 · Adverb",
      arabic: "بالرغم من ذلك",
      collocation: "und trotzdem",
      contextSentence: "Die Forschung ist kostenintensiv; trotzdem lohnt sich jede langfristige Investition.",
      contextArabic: "البحث مكلف مادياً؛ ومع ذلك فإن كل استثمار طويل الأمد يستحق العناء.",
      examTip: "انتبه: رغم أنه يشابه trotz بالمعنى، فـ trotzdem ظرف يتبعه الفعل في المركز الثاني (V2)، بينما trotz حرف جر!",
    },
  ],
  grammarDrills: [
    {
      category: "Präpositionen mit Genitiv (Goethe B2/C1)",
      prompt: "اختر الصيغة النحوية الصحيحة بعد بسبب (wegen):",
      snippet: "Wegen ___ starken Regens musste die Exkursion verschoben werden.",
      options: ["des", "dem", "den", "der"],
      answer: "des",
      explanation: "اسم Regens مذكر (der Regen) وبعد wegen يأخذ صيغة الإضافة Genitiv المذكر: des + اسم + s.",
    },
    {
      category: "Konjunktiv II Vergangenheit (telc C1)",
      prompt: "أكمل الشرط المستحيل في الماضي:",
      snippet: "Wenn wir die Daten früher überprüft ___, wäre der Fehler nicht passiert.",
      options: ["hätten", "haben", "würden", "sind"],
      answer: "hätten",
      explanation: "الفعل überprüfen يأخذ المساعد haben، ومع الندم في الماضي نستخدم Konjunktiv II: hätten + Partizip II.",
    },
    {
      category: "Nebensatz Verbendstellung (B1–C2)",
      prompt: "أين يقع الفعل المصرف في الجملة الثانوية بعد obwohl؟",
      snippet: "Viele Bewerber lernen Deutsch, obwohl die Grammatik am Anfang kompliziert ___.",
      options: ["erscheint", "erscheinen", "erschien zu", "ist erscheinen"],
      answer: "erscheint",
      explanation: "في الجملة الفرعية المسبوقة بـ obwohl يذهب الفعل المصرّف مع المفرد (die Grammatik) إلى نهاية الجملة: erscheint.",
    },
  ],
  sentenceBuilds: [
    {
      arabicMeaning: "بين عامي 2020 و2025 سجل العمل عن بُعد ارتفاعاً ملحوظاً.",
      grammarPoint: "TestDaF Grafikbeschreibung",
      tokens: ["Zwischen", "2020", "und", "2025", "verzeichnete", "das", "Homeoffice", "einen", "deutlichen", "Anstieg."],
    },
    {
      arabicMeaning: "رغم صعوبة القواعد، يتقدم المتعلمون بثبات.",
      grammarPoint: "Obwohl Nebensatz + Inversion",
      tokens: ["Obwohl", "die", "Grammatik", "schwierig", "ist,", "machen", "die", "Lernenden", "stetige", "Fortschritte."],
    },
  ],
  listeningRapid: (stage) => ({
    title: `Campus-Radio Hörverstehen (TestDaF / Goethe) · ${stage}`,
    durationLabel: "1:15",
    script:
      "Studentin: Entschuldigung, stimmt es, dass die Anmeldung für das Tutorium Physik erst morgen freigeschaltet wird? Mitarbeiterin: Eigentlich sollte das System heute um Mitternacht starten, aber wegen eines Server-Updates verschiebt sich die Freischaltung auf Donnerstag, genau um 10 Uhr vormittags. Vergessen Sie nicht, vorher Ihre Matrikelnummer bereitzuhalten; persönliche Vorsprachen im Büro sind dieses Semester nicht mehr möglich.",
    keywords: ["Donnerstag", "10 Uhr", "Matrikelnummer", "nicht mehr möglich"],
    questions: [
      {
        id: `de-lr-1-${stage}`,
        subKind: "mcq",
        prompt: "متى يُفتح التسجيل فعلياً بعد التحديث التقني؟",
        options: ["الخميس الساعة 10 صباحاً", "اليوم عند منتصف الليل", "غداً في المكتب شخصياً", "الاثنين مساءً"],
        answer: "الخميس الساعة 10 صباحاً",
        hint: "استمع لما بعد aber wegen eines Server-Updates...",
        explanation: "الموظفة تؤكد تأجيل الإطلاق إلى الخميس الساعة 10 صباحاً.",
      },
      {
        id: `de-lr-2-${stage}`,
        subKind: "tf",
        prompt: "Richtig oder Falsch: يمكن التسجيل بالحضور الشخصي إلى المكتب هذا الفصل.",
        options: ["Richtig", "Faux / Falsch"],
        answer: "Faux / Falsch",
        hint: "persönliche Vorsprachen ... nicht mehr möglich.",
        explanation: "المراجعة الشخصية لم تعد متاحة هذا الفصل الدراسي.",
      },
    ],
  }),
  listeningExtended: (stage) => ({
    title: `Hochschul-Interview · Energiewende (TestDaF Teil 3) · ${stage}`,
    durationLabel: "1:40",
    script:
      "Moderator: Frau Professor Weber, reichen Windräder allein für das Stromnetz der Zukunft? Prof. Weber: Keineswegs. Da Wind und Sonne schwanken, liegt die eigentliche Herausforderung in den Stromnetzen und großskaligen Speichern. Eine Pilotanlage in Norddeutschland wandelt überschüssige Windkraft in Wasserstoff um, sodass Industriebetriebe auch an windstillen Wintertagen zuverlässig versorgt bleiben.",
    keywords: ["Stromnetzen und Speichern", "Wasserstoff", "windstillen Wintertagen"],
    questions: [
      {
        id: `de-le-1-${stage}`,
        subKind: "mcq",
        prompt: "أين يكمن التحدي الحقيقي في شبكة الكهرباء المستقبلية بحسب البروفيسورة؟",
        options: [
          "في شبكات النقل وتخزين الطاقة على نطاق واسع",
          "في عدم وجود رياح كافية بالشمال نهائياً",
          "في إغلاق المصانع الكبرى شتاءً",
          "في نقص توربينات الرياح فقط",
        ],
        answer: "في شبكات النقل وتخزين الطاقة على نطاق واسع",
        hint: "استمع لعبارة: die eigentliche Herausforderung liegt in...",
        explanation: "توضح أن التقلب يتطلب شبكات نقل وتخزيناً واسع النطاق مثل تحويل الفائض لهيدروجين.",
      },
    ],
  }),
  reading: (stage) => ({
    title: `Grafik & Text: Studienwahl im Wandel · ${stage}`,
    subtitle: "Leseverstehen · Richtig / Falsch / Text sagt dazu nichts",
    paragraphs: [
      {
        label: "1",
        text: "Laut einer aktuellen Bildungsstudie wählen über 42 Prozent der Studienanfänger in Deutschland inzwischen interdisziplinäre Studiengänge, die Informatik mit Umwelt- oder Gesundheitswissenschaften verbinden.",
      },
      {
        label: "2",
        text: "Hochschulberater erklären diesen Trend nicht durch höhere Einstiegsgehälter allein, sondern vor allem durch den Wunsch vieler junger Menschen, gesellschaftliche Zukunftsfragen praktisch mitzugestalten.",
      },
    ],
    questions: [
      {
        id: `de-rd-1-${stage}`,
        subKind: "inference",
        prompt: "ما الدافع الأهم لاختيار التخصصات البينية وفق مستشاري الجامعات؟",
        options: [
          "رغبة الشباب في المشاركة العملية في حل قضايا المجتمع المستقبلية",
          "الرواتب الأعلى فقط دون أي اهتمام آخر",
          "إلغاء التخصصات التقليدية في الجامعات",
          "سهولة القبول مقارنة بالهندسة",
        ],
        answer: "رغبة الشباب في المشاركة العملية في حل قضايا المجتمع المستقبلية",
        paragraphLabel: "2",
        evidenceSentence: "vor allem durch den Wunsch vieler junger Menschen, gesellschaftliche Zukunftsfragen praktisch mitzugestalten",
        explanation: "الفقرة 2 تؤكد أن الدافع الرئيسي (vor allem) هو الإسهام العملي في قضايا المستقبل وليس الرواتب فقط.",
      },
    ],
  }),
  speaking: [
    {
      partLabel: "TestDaF / Goethe B2·C1 · Stellungnahme",
      question: "Sollten Universitäten mehr Vorlesungen dauerhaft hybrid anbieten?",
      bullets: ["Flexibilität für Berufstätige", "Sozialer Austausch am Campus", "Eigener Standpunkt"],
      modelAnswer:
        "Meiner Ansicht nach bieten hybride Vorlesungen einen großen Vorteil für Studierende mit langen Anfahrtswegen. Dennoch darf der persönliche Austausch in Seminaren nicht verloren gehen, weshalb eine sinnvolle Mischung ideal wäre.",
      keyExpressions: ["Meiner Ansicht nach", "einen großen Vorteil bieten", "Dennoch", "eine sinnvolle Mischung"],
    },
  ],
  writingPrompts: [
    {
      id: "de-wrt-1",
      taskLabel: "TestDaF Grafikbeschreibung",
      targetLengthLabel: "140–220 Wörter",
      prompt: "Beschreiben Sie den Anstieg interdisziplinärer Studiengänge und nehmen Sie kurz Stellung.",
      arabicGuide: "استعمل أفعال الإحصاء الألمانية مثل verzeichnen و betragen و deutlich ansteigen.",
      modelAnswer:
        "Die vorliegenden Daten zeigen, dass der Anteil interdisziplinärer Studiengänge deutlich zugenommen hat. Besonders stark wuchs das Interesse an Programmen, die Informatik mit Nachhaltigkeit verknüpfen.",
      rubricChecklist: ["تطابق الأدوات مع الحالات", "فعل نهاية الجملة في Nebensätze", "وضوح الربط بالرسم البياني"],
    },
  ],
};

/* ============================================================================
   SPANISH, RUSSIAN, ITALIAN, PORTUGUESE, TURKISH, ARABIC, PERSIAN BANKS
   ============================================================================ */

function makeCustomLanguageBank(config: {
  domains: Array<{ title: string; arabic: string }>;
  vocab: Omit<ExamVocabItem, "id">[];
  grammarDrills: ExamGrammarDrill[];
  sentenceBuilds: ExamSentenceBuildSpec[];
  listeningRapidTitle: string;
  listeningRapidScript: string;
  listeningRapidKeywords: string[];
  listeningRapidQ: ExamListeningBlock["questions"];
  listeningExtTitle: string;
  listeningExtScript: string;
  listeningExtKeywords: string[];
  listeningExtQ: ExamListeningBlock["questions"];
  readingTitle: string;
  readingSubtitle: string;
  readingParagraphs: Array<{ label: string; text: string }>;
  readingQ: ExamReadingPassage["questions"];
  speaking: ExamSpeakingCue[];
  writing: ExamWritingPrompt[];
}): FamilyExamBank {
  return {
    domains: config.domains,
    vocab: config.vocab,
    grammarDrills: config.grammarDrills,
    sentenceBuilds: config.sentenceBuilds,
    listeningRapid: (stage) => ({
      title: `${config.listeningRapidTitle} · ${stage}`,
      durationLabel: "1:15",
      script: config.listeningRapidScript,
      keywords: config.listeningRapidKeywords,
      questions: config.listeningRapidQ.map((q) => ({ ...q, id: `${q.id}-${stage}` })),
    }),
    listeningExtended: (stage) => ({
      title: `${config.listeningExtTitle} · ${stage}`,
      durationLabel: "1:40",
      script: config.listeningExtScript,
      keywords: config.listeningExtKeywords,
      questions: config.listeningExtQ.map((q) => ({ ...q, id: `${q.id}-${stage}` })),
    }),
    reading: (stage) => ({
      title: `${config.readingTitle} · ${stage}`,
      subtitle: config.readingSubtitle,
      paragraphs: config.readingParagraphs,
      questions: config.readingQ.map((q) => ({ ...q, id: `${q.id}-${stage}` })),
    }),
    speaking: config.speaking,
    writingPrompts: config.writing,
  };
}

const SPANISH_BANK = makeCustomLanguageBank({
  domains: [
    { title: "Cultura Hispánica & Educación", arabic: "الثقافة الإسبانية واللاتينية والتعليم" },
    { title: "Medios, Economía & Sostenibilidad", arabic: "الإعلام والاقتصاد والاستدامة (DELE/SIELE)" },
    { title: "Subjuntivo, Preposiciones & Discurso", arabic: "الشرط والربط والخطاب الرسمي C1/C2" },
  ],
  vocab: [
    {
      term: "sin embargo",
      reading: "/sin emˈbaɾ.ɣo/",
      toneOrTag: "DELE B1–C1 · Conector",
      arabic: "ومع ذلك / غير أن",
      collocation: "Sin embargo, conviene señalar",
      contextSentence: "El turismo aporta ingresos notables; sin embargo, exige regular la vivienda urbana.",
      contextArabic: "يدرّ السياحة دخلاً ملحوظاً؛ غير أنها تتطلب تنظيم السكن الحضري.",
      examTip: "أكثر روابط التضاد تكراراً في مقالات معهد ثيربانتس DELE و SIELE.",
    },
    {
      term: "imprescindible",
      reading: "/im.pɾes.θinˈdi.βle/",
      toneOrTag: "DELE B2 · Adj",
      arabic: "لا غنى عنه / أساسي جداً",
      collocation: "una herramienta imprescindible",
      contextSentence: "La cooperación científica resulta imprescindible para afrontar la sequía prolongada.",
      contextArabic: "يُعد التعاون العلمي أمراً لا غنى عنه لمواجهة الجفاف الطويل.",
      examTip: "تتطلب غالباً صيغة Subjuntivo عند استعمالها مع que: Es imprescindible que + subj.",
    },
    {
      term: "desempeñar",
      reading: "/de.sem.peˈɲaɾ/",
      toneOrTag: "DELE C1 · Verbo",
      arabic: "يؤدي دوراً / يشغل منصباً",
      collocation: "desempeñar un papel clave",
      contextSentence: "Las bibliotecas públicas desempeñan un papel fundamental en la inclusión digital.",
      contextArabic: "تؤدي المكتبات العامة دوراً محورياً في الإدماج الرقمي.",
      examTip: "بديل متقدم عن hacer عند الحديث عن الأدوار والمهام.",
    },
    {
      term: "a pesar de que",
      reading: "/a peˈsaɾ ðe ke/",
      toneOrTag: "DELE B2–C2 · Conjunción",
      arabic: "على الرغم من أن",
      collocation: "a pesar de que llovió",
      contextSentence: "A pesar de que el plazo era breve, entregaron el informe sin errores.",
      contextArabic: "على الرغم من قصر المهلة، سلّموا التقرير دون أخطاء.",
      examTip: "تقبل Indicative لحقيقة واقعة و Subjuntivo للفرضية.",
    },
    {
      term: "fomentar",
      reading: "/fo.menˈtaɾ/",
      toneOrTag: "SIELE / DELE · Verbo",
      arabic: "يشجّع / يعزّز نمو ظاهرة",
      collocation: "fomentar el debate crítico",
      contextSentence: "El ministerio lanzó becas para fomentar la investigación interdisciplinaria.",
      contextArabic: "أطلقت الوزارة منحاً لتعزيز البحث متعدد التخصصات.",
      examTip: "مثالي لفقرات التوصيات في DELE Tarea 2.",
    },
  ],
  grammarDrills: [
    {
      category: "Por vs Para (DELE Trap)",
      prompt: "اختر حرف الجر الصحيح للدلالة على الموعد النهائي:",
      snippet: "El ensayo académico debe estar listo ___ el próximo jueves.",
      options: ["para", "por", "en", "de"],
      answer: "para",
      explanation: "مع المواعيد النهائية الزمنية نستخدم دائماً para في الإسبانية (para el jueves).",
    },
    {
      category: "Presente de Subjuntivo (C1)",
      prompt: "صَرّف الفعل después من أجل التعبير الضروري:",
      snippet: "Es imprescindible que todos los candidatos ___ la documentación antes de las cinco.",
      options: ["entreguen", "entregan", "entregarán", "entregaron"],
      answer: "entreguen",
      explanation: "بعد Es imprescindible que نستخدم Subjuntivo (entregar → entreguen لحفظ نطق g).",
    },
  ],
  sentenceBuilds: [
    {
      arabicMeaning: "من الضروري أن تتعاون الجامعات لحل التحديات المناخية.",
      grammarPoint: "Subjuntivo Obligatorio",
      tokens: ["Es", "imprescindible", "que", "las", "universidades", "colaboren", "para", "afrontar", "los", "retos", "climáticos."],
    },
  ],
  listeningRapidTitle: "Instituto Cervantes · Audición",
  listeningRapidScript:
    "Locutora: Atención viajeros de cercanías. Debido a obras de mantenimiento en la estación central, el tren previsto para las ocho y cuarto saldrá excepcionalmente de la vía seis, no de la vía dos habitual. El trayecto durará diez minutos más hasta el viernes.",
  listeningRapidKeywords: ["vía seis", "ocho y cuarto", "diez minutos más"],
  listeningRapidQ: [
    {
      id: "es-lr-1",
      subKind: "mcq",
      prompt: "من أي رصيف سينطلق القطار استثنائياً هذا الأسبوع؟",
      options: ["الرصيف 6 (vía seis)", "الرصيف 2 (vía dos)", "الرصيف 8", "تُلغى الرحلة"],
      answer: "الرصيف 6 (vía seis)",
      hint: "اسمع الفخ: no de la vía dos habitual.",
      explanation: "أعمال الصيانة حوّلت القطار استثنائياً إلى الرصيف السادس.",
    },
  ],
  listeningExtTitle: "Debate Cultural DELE C1",
  listeningExtScript:
    "Ponente: Mucha gente cree que digitalizar todos los archivos históricos ahorra espacio de inmediato. Sin embargo, los archivos nacionales advierten que sin estándares comunes de conservación digital, los formatos antiguos pueden volverse ilegibles en apenas quince años.",
  listeningExtKeywords: ["estándares comunes", "formatos antiguos", "quince años"],
  listeningExtQ: [
    {
      id: "es-le-1",
      subKind: "mcq",
      prompt: "ما التحذير الذي يطلقه الأرشيف الوطني بشأن الرقمنة الكاملة؟",
      options: [
        "قد تصبح الصيغ الرقمية القديمة غير مقروءة خلال 15 عاماً دون معايير موحّدة",
        "الرقمنة مستحيلة تقنياً في الجامعات",
        "الوثائق الورقية تحترق أسرع في الخزائن",
        "التكلفة تساوي صفراً دائماً",
      ],
      answer: "قد تصبح الصيغ الرقمية القديمة غير مقروءة خلال 15 عاماً دون معايير موحّدة",
      hint: "انتبه لعبارة: pueden volverse ilegibles en apenas quince años.",
      explanation: "التقرير يحذر من تقادم الصيغ دون معايير حفظ موحّدة.",
    },
  ],
  readingTitle: "Ciudades Verdes en Hispanoamérica",
  readingSubtitle: "Lectura Analítica DELE B2–C1",
  readingParagraphs: [
    {
      label: "A",
      text: "Medellín y Madrid han transformado antiguos corredores industriales en ejes sombreados con transporte eléctrico integrado, reduciendo la temperatura del asfalto durante las olas de calor.",
    },
  ],
  readingQ: [
    {
      id: "es-rd-1",
      subKind: "inference",
      prompt: "ماذا حققت الممرات الخضراء المدمجة بالنقل الكهربائي؟",
      options: [
        "خفضت حرارة الأسفلت أثناء موجات الحر",
        "زادت ازدحام الشاحنات القديمة",
        "ألغت محطات القطار في الوسط",
        "لم تُظهر أي أثر مناخي",
      ],
      answer: "خفضت حرارة الأسفلت أثناء موجات الحر",
      paragraphLabel: "A",
      evidenceSentence: "reduciendo la temperatura del asfalto durante las olas de calor",
      explanation: "الفقرة تنص مباشرة على تقليص حرارة الأسفلت.",
    },
  ],
  speaking: [
    {
      partLabel: "DELE B2/C1 · Monólogo",
      question: "¿Deberían las ciudades limitar el alquiler turístico en los barrios históricos?",
      bullets: ["Acceso a la vivienda", "Ingresos locales", "Equilibrio urbano"],
      modelAnswer:
        "En mi opinión, aunque el turismo dinamiza la economía local, resulta imprescindible regular el alquiler vacacional para que los vecinos tradicionales no se vean desplazados de sus propios barrios.",
      keyExpressions: ["En mi opinión", "aunque", "resulta imprescindible"],
    },
  ],
  writing: [
    {
      id: "es-wrt-1",
      taskLabel: "Artículo de Opinión DELE",
      targetLengthLabel: "150–220 palabras",
      prompt: "Argumente brevemente sobre el equilibrio entre preservación urbana y turismo.",
      arabicGuide: "وظّف روابط الإسبانية الأكاديمية مثل sin embargo و por lo tanto.",
      modelAnswer:
        "El turismo impulsa numerosos empleos; sin embargo, un crecimiento desregulado encarece la vivienda y altera la vida vecinal.",
      rubricChecklist: ["توافق الفاعل والشرط", "استخدام por/para بدقة", "تنظيم الفقرة"],
    },
  ],
});

const RUSSIAN_BANK = makeCustomLanguageBank({
  domains: [
    { title: "Система падежей и глаголы движения", arabic: "الحالات الإعرابية الست وأفعال الحركة (TORFL)" },
    { title: "Вид глагола НСВ / СВ", arabic: "الفارق بين الفعل الناقص والتام (ТРКИ-1–4)" },
    { title: "Наука, культура и академическая речь", arabic: "العلوم والثقافة والخطاب الأكاديمي (ТРКИ-3/4)" },
  ],
  vocab: [
    {
      term: "несмотря на",
      reading: "nesmotrya na (+ Acc)",
      toneOrTag: "ТРКИ-1/2 · Предлог",
      arabic: "على الرغم من (يُتبع بحالة النصب)",
      collocation: "несмотря на трудности",
      contextSentence: "Несмотря на поздний час, участники конференции продолжили обсуждение результатов.",
      contextArabic: "على الرغم من تأخر الوقت، واصل المشاركون في المؤتمر مناقشة النتائج.",
      examTip: "يُكتب مع не متصلاً رغم أنه يتلوه المفعول به (الاسم)، ويأتي متبوعاً بـ то что قبل الجملة.",
    },
    {
      term: "следовательно",
      reading: "slédovatel'no",
      toneOrTag: "ТРКИ-2/3 · Вводное слово",
      arabic: "وبناءً على ذلك / إذن (نتيجة منطقية)",
      collocation: "следовательно, можно сделать вывод",
      contextSentence: "Эксперимент подтвердил гипотезу; следовательно, методика готова к публикации.",
      contextArabic: "أثبتت التجربة الفرضية؛ وبناءً على ذلك، أصبحت المنهجية جاهزة للنشر.",
      examTip: "من أهم كلمات الربط المنطقي في الامتحان الأكاديمي التورفل.",
    },
    {
      term: "достигать / достичь",
      reading: "dostigát' / dostích' (+ Gen)",
      toneOrTag: "ТРКИ-1/2 · НСВ/СВ",
      arabic: "يبلغ / يحقق (مستوى أو نتيجة — يأخذ حالة المضاف إليه)",
      collocation: "достичь высокого уровня",
      contextSentence: "Благодаря регулярной практике он сумел достичь блестящих результатов на экзамене.",
      contextArabic: "بفضل الممارسة المنتظمة تمكّن من بلوغ نتائج باهرة في الامتحان.",
      examTip: "لا يأخذ المفعول به العادي بل حالة المضاف إليه Родительный падеж!",
    },
    {
      term: "существенный",
      reading: "sushchéstvennyy",
      toneOrTag: "ТРКИ-2 · Прилаг.",
      arabic: "جوهري / ملموس ذو شأن",
      collocation: "существенное преимущество",
      contextSentence: "Модернизация лаборатории дала университету существенное преимущество в исследованиях.",
      contextArabic: "منح تحديث المختبر الجامعةَ ميزة جوهرية في الأبحاث.",
      examTip: "بديل رفيع لـ важный / большой في القراءة والكتابة.",
    },
  ],
  grammarDrills: [
    {
      category: "Родительный падеж после предлогов (ТБУ/ТРКИ-1)",
      prompt: "اختر الصيغة الصحيحة في حالة المضاف إليه بعد без (بدون):",
      snippet: "Без ___ невозможно сдать устный экзамен на высокий балл.",
      options: ["ежедневной практики", "ежедневная практика", "ежедневную практику", "ежедневной практике"],
      answer: "ежедневной практики",
      explanation: "حرف الجر без يفرض دائماً حالة المضاف إليه (Genitive): -ой للصفة و -и للاسم المؤنث.",
    },
    {
      category: "Вид глагола (НСВ vs СВ)",
      prompt: "اختر الفعل الدال على الإنجاز المكتمل مرة واحدة:",
      snippet: "Он долго решал сложную задачу и наконец ___ её правильно.",
      options: ["решил", "решал", "будет решать", "решает"],
      answer: "решил",
      explanation: "عبارة и наконец (وأخيراً) تشير لاكتمال النتيجة فتحتم الفعل التام СВ: решил.",
    },
  ],
  sentenceBuilds: [
    {
      arabicMeaning: "على الرغم من صعوبة المهمة، حقق الطالب نتيجة ممتازة.",
      grammarPoint: "TORFL Prepositional Case/Genitive",
      tokens: ["Несмотря", "на", "трудность", "задачи,", "студент", "достиг", "отличного", "результата."],
    },
  ],
  listeningRapidTitle: "Аудирование ТРКИ / TORFL",
  listeningRapidScript:
    "Деканат сообщает: консультация перед экзаменом по русскому языку состоится не в сотой аудитории, как указывалось раньше, а в конференц-зале на третьем этаже в 14:30. Просим принести зачётную книжку.",
  listeningRapidKeywords: ["конференц-зале", "третьем этаже", "14:30"],
  listeningRapidQ: [
    {
      id: "ru-lr-1",
      subKind: "mcq",
      prompt: "أين ستُعقد جلسة المراجعة الفعلية قبل الامتحان؟",
      options: ["في قاعة المؤتمرات بالطابق الثالث", "في القاعة 100", "عبر الإنترنت فقط", "في المكتبة المركزية"],
      answer: "في قاعة المؤتمرات بالطابق الثالث",
      hint: "انتبه للنفي: не в сотой аудитории ... а в...",
      explanation: "تم نقل الاستشارة إلى конференц-зал на третьем этаже الساعة 14:30.",
    },
  ],
  listeningExtTitle: "Научная лекция ТРКИ-2/3",
  listeningExtScript:
    "Профессор: Многие студенты думают, что для уровня С1 достаточно выучить редкие слова. На самом деле комиссия оценивает прежде всего точность управления глаголов, владение видами НСВ и СВ и естественную интонацию русской речи.",
  listeningExtKeywords: ["управления глаголов", "НСВ и СВ", "естественную интонацию"],
  listeningExtQ: [
    {
      id: "ru-le-1",
      subKind: "mcq",
      prompt: "ما المعيار الأهم للجنة امتحان التورفل في المستوى C1 حسب المحاضر؟",
      options: [
        "دقة حروف الجر للأفعال، أفعال НСВ/СВ، والنغمة الصوتية الطبيعية",
        "حفظ الكلمات النادرة وحدها",
        "الكتابة بسرعة دون مراجعة",
        "معرفة التاريخ فقط",
      ],
      answer: "دقة حروف الجر للأفعال، أفعال НСВ/СВ، والنغمة الصوتية الطبيعية",
      hint: "استمع لما بعد На самом деле...",
      explanation: "المحاضر يركز على التحكم النحوي بالأفعال والصيغ والتنغيم الطبيعي.",
    },
  ],
  readingTitle: "Цифровые библиотеки университетов",
  readingSubtitle: "Чтение ТРКИ-2 · Понимание деталей",
  readingParagraphs: [
    {
      label: "1",
      text: "Открытый доступ к научным архивам ускорил обмен данными между молодыми исследователями, однако также потребовал более строгой проверки источников на достоверность.",
    },
  ],
  readingQ: [
    {
      id: "ru-rd-1",
      subKind: "inference",
      prompt: "ما الشرط الذي فرضه الوصول المفتوح للأرشيفات العلمية؟",
      options: [
        "التدقيق الأكثر صرامة في موثوقية المصادر",
        "إلغاء الدوريات المحكمة",
        "إبطاء تبادل البيانات",
        "حظر طلاب البكالوريوس",
      ],
      answer: "التدقيق الأكثر صرامة في موثوقية المصادر",
      paragraphLabel: "1",
      evidenceSentence: "потребовал более строгой проверки источников на достоверность",
      explanation: "المقطع ينص على زيادة الحاجة للتحقق الصارم من الموثوقية.",
    },
  ],
  speaking: [
    {
      partLabel: "ТРКИ · Устная речь",
      question: "Какую роль играет знание иностранных языков в современной научной карьере?",
      bullets: ["Доступ к первоисточникам", "Международные гранты", "Академическая мобильность"],
      modelAnswer:
        "Безусловно, свободное владение иностранными языками открывает исследователю прямой доступ к мировым публикациям и позволяет участвовать в международных научных проектах.",
      keyExpressions: ["Безусловно", "открывает прямой доступ", "позволяет участвовать"],
    },
  ],
  writing: [
    {
      id: "ru-wrt-1",
      taskLabel: "Эссе ТРКИ-2/3",
      targetLengthLabel: "150–200 слов",
      prompt: "Сформулируйте аргумент о значении проверки научных источников.",
      arabicGuide: "استعمل однако و следовательно مع ضبط الحالات الإعرابية.",
      modelAnswer:
        "Быстрый доступ к информации приносит огромную пользу; однако без критической проверки фактов качество любого исследования существенно снижается.",
      rubricChecklist: ["التطابق الإعرابي للحالات", "دقة НСВ و СВ", "ترابط الجملة"],
    },
  ],
});

const ITALIAN_BANK = makeCustomLanguageBank({
  domains: [
    { title: "Società, Cultura & Città Italiane", arabic: "المجتمع والثقافة والمدن الإيطالية (CILS/CELI)" },
    { title: "Università, Lavoro & Congiuntivo", arabic: "الجامعات والعمل وصيغة Congiuntivo" },
  ],
  vocab: [
    {
      term: "tuttavia",
      reading: "/tut.taˈvi.a/",
      toneOrTag: "CILS B2 · Avverbio",
      arabic: "ومع ذلك / غير أن",
      collocation: "Tuttavia, occorre notare",
      contextSentence: "La proposta è valida; tuttavia, richiede un finanziamento aggiuntivo per l'avvio.",
      contextArabic: "المقترح وجيه؛ غير أنه يتطلب تمويلاً إضافياً للانطلاق.",
      examTip: "أحد أهم روابط الاستدراك الرسمية في CILS و CELI.",
    },
    {
      term: "ciononostante",
      reading: "/tʃɔ.non.oˈstan.te/",
      toneOrTag: "CILS C1/C2 · Connettivo",
      arabic: "وعلى الرغم من ذلك كله",
      collocation: "Ciononostante, il progetto prosegue",
      contextSentence: "I tempi erano ristretti; ciononostante, la squadra ha consegnato uno studio impeccabile.",
      contextArabic: "كانت المهلة ضيقة؛ ورغم ذلك قدّم الفريق دراسة لا تشوبها شائبة.",
      examTip: "مهم جداً في اختبارات الكتابة العليا في جامعتي سيينا وبيروجيا.",
    },
    {
      term: "al fine di",
      reading: "/al ˈfi.ne di/",
      toneOrTag: "CELI B2 · Locuzione",
      arabic: "من أجل / بغية أن",
      collocation: "al fine di garantire",
      contextSentence: "Il comune potenzia i trasporti serali al fine di ridurre il traffico privato.",
      contextArabic: "تعزّز البلدية النقل المسائي بغية تقليص حركة السيارات الخاصة.",
      examTip: "أسلوب رسمي متقدم بديل عن per.",
    },
    {
      term: "qualora",
      reading: "/kwaˈlo.ra/",
      toneOrTag: "CILS C1 · Congiunzione",
      arabic: "في حال أن / إذا ما (+ Congiuntivo)",
      collocation: "qualora si verificasse",
      contextSentence: "Qualora dovessero emergere dubbi, il tutor riceve su appuntamento.",
      contextArabic: "في حال ظهرت أي استفسارات، يستقبل المرشد الطلبة بموعد مسبق.",
      examTip: "يتبعها دائماً Congiuntivo Imperfetto في السياق الرسمي.",
    },
  ],
  grammarDrills: [
    {
      category: "Il Congiuntivo (CILS B2–C1)",
      prompt: "اختر تصريف Congiuntivo الصحيح بعد Sebbene:",
      snippet: "Sebbene l'esame ___ impegnativo, una preparazione costante assicura ottimi voti.",
      options: ["sia", "è", "sarà", "fosse stata"],
      answer: "sia",
      explanation: "الرابط Sebbene (على الرغم من أن) يفرض Congiuntivo الحاضر مع المفرد: sia.",
    },
  ],
  sentenceBuilds: [
    {
      arabicMeaning: "رغم أن الامتحان صعب، فإن التحضير المنتظم يضمن النجاح.",
      grammarPoint: "CILS Congiuntivo",
      tokens: ["Sebbene", "l'esame", "sia", "impegnativo,", "la", "preparazione", "costante", "garantisce", "il", "successo."],
    },
  ],
  listeningRapidTitle: "Ascolto CILS Siena",
  listeningRapidScript:
    "Avviso agli studenti: la segreteria didattica oggi chiuderà eccezionalmente alle ore 13 anziché alle 16 per aggiornamento informatico. Le domande di borsa di studio possono essere inviate online fino a venerdì.",
  listeningRapidKeywords: ["ore 13", "anziché alle 16", "fino a venerdì"],
  listeningRapidQ: [
    {
      id: "it-lr-1",
      subKind: "mcq",
      prompt: "متى ستغلق الأمانة الأكاديمية اليوم استثنائياً؟",
      options: ["الساعة 13:00", "الساعة 16:00", "مغلقة طوال الأسبوع", "يوم الجمعة فقط"],
      answer: "الساعة 13:00",
      hint: "اسمع الفخ: alle ore 13 anziché alle 16.",
      explanation: "الإعلان يذكر الإغلاق استثنائياً عند الساعة الواحدة ظهراً.",
    },
  ],
  listeningExtTitle: "Radio Cultura CELI C1",
  listeningExtScript:
    "Esperta: Preservare i piccoli borghi storici italiani non significa trasformarli in musei immobili, bensì dotarli di banda ultralarga e servizi sanitari affinché giovani famiglie possano lavorarci stabilmente.",
  listeningExtKeywords: ["banda ultralarga", "servizi sanitari", "giovani famiglie"],
  listeningExtQ: [
    {
      id: "it-le-1",
      subKind: "mcq",
      prompt: "كيف يمكن إحياء القرى التاريخية الإيطالية حسب المتحدثة؟",
      options: [
        "بتوفير الإنترنت الفائق والخدمات الصحية لجذب العائلات الشابة للعمل فيها",
        "بتحويلها إلى متاحف خالية من السكان",
        "بمنع استخدام التكنولوجيا فيها",
        "بهدم المباني القديمة",
      ],
      answer: "بتوفير الإنترنت الفائق والخدمات الصحية لجذب العائلات الشابة للعمل فيها",
      hint: "انتبه لعبارة: bensì dotarli di...",
      explanation: "تؤكد المتحدثة ضرورة البنية الرقمية والخدمات لجذب السكان الدائمين.",
    },
  ],
  readingTitle: "Mobilità Sostenibile in Italia",
  readingSubtitle: "Comprensione CILS / CELI",
  readingParagraphs: [
    {
      label: "A",
      text: "L'introduzione di biglietti integrati tra treni regionali e autobus urbani ha favorito un aumento significativo dei pendolari sostenibili nel Nord Italia.",
    },
  ],
  readingQ: [
    {
      id: "it-rd-1",
      subKind: "tf",
      prompt: "Vero o Falso: التذكرة الموحدة بين القطارات والحافلات ساعدت على زيادة مستخدمي النقل العام.",
      options: ["Vero", "Falso"],
      answer: "Vero",
      paragraphLabel: "A",
      evidenceSentence: "ha favorito un aumento significativo dei pendolari sostenibili",
      explanation: "النص يؤكد الارتفاع الملحوظ في أعداد الركاب.",
    },
  ],
  speaking: [
    {
      partLabel: "CILS Orale",
      question: "Quali sono i vantaggi di studiare e lavorare in una città universitaria italiana?",
      bullets: ["Scambio culturale", "Trasporti e storia", "Competenze linguistiche"],
      modelAnswer:
        "A mio parere, vivere in una città universitaria offre un equilibrio stimolante tra ricerca accademica, patrimonio culturale e contatti internazionali.",
      keyExpressions: ["A mio parere", "un equilibrio stimolante"],
    },
  ],
  writing: [
    {
      id: "it-wrt-1",
      taskLabel: "Produzione Scritta CILS",
      targetLengthLabel: "120–180 parole",
      prompt: "Scriva un breve testo argomentativo sul valore del trasporto integrato.",
      arabicGuide: "استخدم tuttavia و al fine di مع صيغة Congiuntivo.",
      modelAnswer: "Sebbene gli investimenti iniziali siano elevati, i biglietti integrati riducono il traffico urbano a lungo termine.",
      rubricChecklist: ["تطابق التذكير والتأنيث", "استخدام Congiuntivo", "روابط متقدمة"],
    },
  ],
});

const PORTUGUESE_BANK = makeCustomLanguageBank({
  domains: [
    { title: "Sociedade Lusófona & CELPE-Bras", arabic: "المجتمع البرازيلي والبرتغالي (CELPE-Bras / CAPLE)" },
    { title: "Economia, Meio Ambiente & Discurso", arabic: "الاقتصاد والبيئة والخطاب المتقدم" },
  ],
  vocab: [
    {
      term: "contudo",
      reading: "/kõˈtu.du/",
      toneOrTag: "CELPE-Bras · Conector",
      arabic: "ومع ذلك / غير أن",
      collocation: "Contudo, vale ressaltar",
      contextSentence: "A energia solar barateou bastante; contudo, o armazenamento em baterias ainda exige avanços.",
      contextArabic: "انخفضت كلفة الطاقة الشمسية كثيراً؛ ومع ذلك لا يزال التخزين يتطلب تطوراً.",
      examTip: "أساسي في مهام الكتابة التفاعلية في CELPE-Bras و CAPLE.",
    },
    {
      term: "embora",
      reading: "/ẽˈbɔ.ɾɐ/",
      toneOrTag: "CAPLE B2 · Conjunção",
      arabic: "على الرغم من أن (+ Subjuntivo)",
      collocation: "embora seja desafiador",
      contextSentence: "Embora o texto seja longo, sua estrutura argumentativa facilita a leitura.",
      contextArabic: "على الرغم من أن النص طويل، فإن بنيته الحجاجية تسهّل قراءته.",
      examTip: "يتبعه الفعل في صيغة Subjuntivo وجوباً.",
    },
    {
      term: "aprimorar",
      reading: "/a.pɾi.moˈɾaɾ/",
      toneOrTag: "C1 · Verbo",
      arabic: "يُحسّن / يصقل مهارة",
      collocation: "aprimorar a fluência oral",
      contextSentence: "O curso intensivo ajudou os candidatos a aprimorar a argumentação escrita.",
      contextArabic: "ساعدت الدورة المكثفة المرشحين على صقل الحجاج المكتوب.",
      examTip: "أعلى فصاحة من melhorar.",
    },
  ],
  grammarDrills: [
    {
      category: "Presente do Subjuntivo (CELPE/CAPLE)",
      prompt: "اختر تصريف Subjuntivo الصحيح بعد Embora:",
      snippet: "Embora o prazo ___ curto, entregaremos a síntese completa hoje.",
      options: ["seja", "é", "será", "era"],
      answer: "seja",
      explanation: "الرابط embora يتطلب دائماً Presente do Subjuntivo: seja.",
    },
  ],
  sentenceBuilds: [
    {
      arabicMeaning: "على الرغم من صغر الميزانية، نُفّذ المشروع بنجاح.",
      grammarPoint: "Embora + Subjuntivo",
      tokens: ["Embora", "o", "orçamento", "seja", "limitado,", "o", "projeto", "teve", "êxito."],
    },
  ],
  listeningRapidTitle: "Áudio CELPE-Bras",
  listeningRapidScript:
    "Atenção estudantes: a palestra sobre energias renováveis mudou do auditório principal para a sala 204, mantendo o horário das dezessete horas.",
  listeningRapidKeywords: ["sala 204", "dezessete horas"],
  listeningRapidQ: [
    {
      id: "pt-lr-1",
      subKind: "mcq",
      prompt: "أين ستُقام المحاضرة بعد تغيير القاعة؟",
      options: ["في القاعة 204 الساعة 17:00", "في المدرج الرئيسي", "تأجلت للغد", "في المكتبة"],
      answer: "في القاعة 204 الساعة 17:00",
      hint: "انتبه لعبارة mudou ... para a sala 204.",
      explanation: "نُقلت المحاضرة إلى القاعة 204 في نفس الموعد (17:00).",
    },
  ],
  listeningExtTitle: "Debate Lusófono C1",
  listeningExtScript:
    "Pesquisadora: Conservar florestas urbanas não serve apenas para embelezar bairros; estudos no Brasil demonstram queda de até três graus nas ruas arborizadas durante o verão.",
  listeningExtKeywords: ["três graus", "ruas arborizadas"],
  listeningExtQ: [
    {
      id: "pt-le-1",
      subKind: "mcq",
      prompt: "كم تنخفض الحرارة في الشوارع المشجرة بالصيف وفق الباحثة؟",
      options: ["حتى 3 درجات مئوية", "درجة واحدة فقط", "لا تنخفض", "عشر درجات"],
      answer: "حتى 3 درجات مئوية",
      hint: "استمع للرقم: até três graus.",
      explanation: "النص الصوتي يحدد انخفاضاً يصل إلى ثلاث درجات.",
    },
  ],
  readingTitle: "Educação Bilíngue e Tecnologia",
  readingSubtitle: "Leitura CELPE-Bras",
  readingParagraphs: [
    {
      label: "1",
      text: "Plataformas interativas ampliaram o acesso ao português acadêmico, contudo a prática oral contínua segue determinante para atingir proficiência plena.",
    },
  ],
  readingQ: [
    {
      id: "pt-rd-1",
      subKind: "inference",
      prompt: "ما العامل الحاسم لبلوغ الإتقان الكامل حسب الفقرة؟",
      options: [
        "الممارسة الشفوية المستمرة",
        "الاقتصار على القراءة الصامتة",
        "ترك المنصات الرقمية",
        "الاختصار على الترجمة الحرفية",
      ],
      answer: "الممارسة الشفوية المستمرة",
      paragraphLabel: "1",
      evidenceSentence: "a prática oral contínua segue determinante",
      explanation: "توضح الفقرة أهمية الممارسة الشفوية المستمرة بجانب المنصات.",
    },
  ],
  speaking: [
    {
      partLabel: "Interação Oral CELPE-Bras",
      question: "Como as cidades podem incentivar o uso da bicicleta no dia a dia?",
      bullets: ["Ciclovias seguras", "Integração com metrô"],
      modelAnswer:
        "Para ampliar o uso da bicicleta, é indispensável criar ciclovias protegidas e conectá-las diretamente às estações de metrô.",
      keyExpressions: ["é indispensável", "conectar diretamente"],
    },
  ],
  writing: [
    {
      id: "pt-wrt-1",
      taskLabel: "Artigo Curto CELPE-Bras",
      targetLengthLabel: "120–180 palavras",
      prompt: "Redija uma síntese sobre áreas verdes urbanas.",
      arabicGuide: "استخدم contudo و embora.",
      modelAnswer: "Embora o custo inicial exista, áreas arborizadas reduzem o calor urbano e melhoram a saúde pública.",
      rubricChecklist: ["التوافق الصرفي", "استعمال Subjuntivo", "الترابط"],
    },
  ],
});

const TURKISH_BANK = makeCustomLanguageBank({
  domains: [
    { title: "Günlük Yaşam & TÖMER Temelleri", arabic: "الحياة اليومية وتأسيس اللواحق التوافقية" },
    { title: "Akademik Türkçe, Ekler & YDS", arabic: "التركية الأكاديمية وروابط YDS/TYS" },
  ],
  vocab: [
    {
      term: "buna rağmen",
      reading: "bu-na rağ-men",
      toneOrTag: "TÖMER B2 / YDS · Bağlaç",
      arabic: "وعلى الرغم من ذلك",
      collocation: "Tüm zorluklara rağmen",
      contextSentence: "Sınav oldukça kapsamlıydı; buna rağmen düzenli çalışan adaylar yüksek puan aldı.",
      contextArabic: "كان الامتحان شاملاً للغاية؛ وعلى الرغم من ذلك حصل المرشحون المواظبون على درجات عالية.",
      examTip: "يتطلب كلمة rağmen قبله حرف الإضافة -e/-a (Datif / yönelme hali).",
    },
    {
      term: "dolayısıyla",
      reading: "do-la-yı-sıy-la",
      toneOrTag: "YDS / TYS C1 · Bağlaç",
      arabic: "وبناءً عليه / ومن ثمّ",
      collocation: "ve dolayısıyla",
      contextSentence: "Veriler eksik toplandı; dolayısıyla araştırmanın sonuçları yeniden değerlendirildi.",
      contextArabic: "جُمعت البيانات ناقصة؛ ومن ثمّ أُعيد تقييم نتائج البحث.",
      examTip: "رابط سببي رفيع يتكرر باستمرار في أسئلة إكمال الجملة YDS.",
    },
    {
      term: "geliştirmek",
      reading: "ge-liş-tir-mek",
      toneOrTag: "TÖMER B1 · Fiil",
      arabic: "يُطوّر / يُنمّي",
      collocation: "becerilerini geliştirmek",
      contextSentence: "Her gün otuz dakika dinleme pratiği yapmak anlama hızını hızla geliştirir.",
      contextArabic: "تُطوّر ممارسة الاستماع ثلاثين دقيقة يومياً سرعة الفهم بسرعة.",
      examTip: "صيغة التعدية من gelişmek (ينمو/يتطور بنفسه) بإضافة -tir.",
    },
    {
      term: "kapsamlı",
      reading: "kap-sam-lı",
      toneOrTag: "YDS / C1 · Sıfat",
      arabic: "شامل / واسع النطاق",
      collocation: "kapsamlı bir inceleme",
      contextSentence: "Bakanlık, enerji verimliliği konusunda kapsamlı bir rapor yayımladı.",
      contextArabic: "نشرت الوزارة تقريراً شاملاً بشأن كفاءة الطاقة.",
      examTip: "من أكثر الصفات وروداً في نصوص الصحف والتقارير التورمر C1.",
    },
  ],
  grammarDrills: [
    {
      category: "Ünlü Uyumu & Hal Ekleri (TÖMER)",
      prompt: "اختر اللاحقة الصحيحة المتوافقة صوتياً بعد rağmen:",
      snippet: "Yağmur___ rağmen stadyum tamamen doluydu.",
      options: ["a", "e", "da", "den"],
      answer: "a",
      explanation: "كلمة yağmur تنتهي بحرف صوتي ثقيل u، و rağmen تأخذ لاحقة التوجه -a: yağmura rağmen.",
    },
    {
      category: "YDS Bağlaç Tuzağı",
      prompt: "أي رابط يدل على التضاد المناسب في الجملة الأكاديمية التالية؟",
      snippet: "Teknoloji iletişimi hızlandırdı; ___, yüz yüze sohbetlerin yerini tam olarak tutamadı.",
      options: ["ancak", "çünkü", "üstelik", "bu yüzden"],
      answer: "ancak",
      explanation: "توجد مفارقة بين تسريع التواصل وعدم تعويض اللقاء المباشر، لذا Ancak (غير أن) هو الصحيح.",
    },
  ],
  sentenceBuilds: [
    {
      arabicMeaning: "على الرغم من هطول المطر، امتلا الملعب تماماً.",
      grammarPoint: "Yönelme + Rağmen",
      tokens: ["Şiddetli", "yağmura", "rağmen", "stadyum", "tamamen", "doluydu."],
    },
  ],
  listeningRapidTitle: "TÖMER / TYS Dinleme",
  listeningRapidScript:
    "Duyuru: Türkçe yeterlik sınavı başvuruları cuma günü saat 17.00'de değil, yoğun talep nedeniyle pazartesi akşamı saat 20.00'de sona erecektir. Belgelerinizi çevrimiçi yüklemeyi unutmayınız.",
  listeningRapidKeywords: ["pazartesi", "20.00", "çevrimiçi"],
  listeningRapidQ: [
    {
      id: "tr-lr-1",
      subKind: "mcq",
      prompt: "متى ينتهي التقديم على اختبار الكفاءة التركية بعد التمديد؟",
      options: ["الاثنين الساعة 20:00 مساءً", "الجمعة الساعة 17:00", "السبت صباحاً", "أُغلق التقديم"],
      answer: "الاثنين الساعة 20:00 مساءً",
      hint: "انتبه لعبارة değil ... pazartesi akşamı.",
      explanation: "مددت اللجنة الموعد حتى مساء الاثنين الساعة الثامنة بسبب الإقبال الكثيف.",
    },
  ],
  listeningExtTitle: "Akademik Söyleşi YDS / TYS",
  listeningExtScript:
    "Uzman: Dil öğreniminde yalnızca kelime ezberlemek yeterli değildir; aksine kelimeleri gerçek bağlam içinde dinleyip cümle kurmak kalıcılığı üç katına çıkarır.",
  listeningExtKeywords: ["gerçek bağlam", "cümle kurmak", "üç katına"],
  listeningExtQ: [
    {
      id: "tr-le-1",
      subKind: "mcq",
      prompt: "ما الذي يضاعف بقاء المفردات في الذاكرة ثلاث مرات وفق الخبير؟",
      options: [
        "الاستماع للكلمات في سياق حقيقي وبناء الجمل بها",
        "حفظ قوائم منفردة بلا جمل",
        "ترك مهارة الاستماع للمستوى الأخير",
        "الاعتماد على الترجمة الآلية فقط",
      ],
      answer: "الاستماع للكلمات في سياق حقيقي وبناء الجمل بها",
      hint: "استمع لما بعد aksine...",
      explanation: "يشدد على الاستماع السياقي وتكوين الجمل.",
    },
  ],
  readingTitle: "Kentlerde Yeşil Ulaşım",
  readingSubtitle: "Okuma Anlama TÖMER B2–C1",
  readingParagraphs: [
    {
      label: "1",
      text: "Büyük şehirlerde raylı sistemlerin genişletilmesi hava kirliliğini azaltmakta, buna karşın istasyon çevrelerindeki yaya erişiminin de güçlendirilmesi gerekmektedir.",
    },
  ],
  readingQ: [
    {
      id: "tr-rd-1",
      subKind: "inference",
      prompt: "ما الشرط المكمل لتوسيع شبكة القطارات الحضرية حسب النص؟",
      options: [
        "تعزيز ممرات المشاة حول المحطات",
        "إلغاء المحطات المركزية",
        "رفع أسعار التذاكر فوراً",
        "زيادة استخدام السيارات الخاصة",
      ],
      answer: "تعزيز ممرات المشاة حول المحطات",
      paragraphLabel: "1",
      evidenceSentence: "istasyon çevrelerindeki yaya erişiminin de güçlendirilmesi gerekmektedir",
      explanation: "النص يؤكد ضرورة دعم وصول المشاة في محيط المحطات.",
    },
  ],
  speaking: [
    {
      partLabel: "TYS Konuşma Sınavı",
      question: "Üniversite eğitiminde çevrimiçi kaynakların rolü nasıl değerlendirilmelidir?",
      bullets: ["Erişim kolaylığı", "Sınıf içi etkileşim"],
      modelAnswer:
        "Bana göre çevrimiçi kaynaklar bilgiye erişimi demokratikleştiriyor; ancak öğrencilerin tartışma becerisi için yüz yüze seminerler vazgeçilmezdir.",
      keyExpressions: ["Bana göre", "bilgiye erişim", "vazgeçilmezdir"],
    },
  ],
  writing: [
    {
      id: "tr-wrt-1",
      taskLabel: "TÖMER Kompozisyon",
      targetLengthLabel: "120–180 kelime",
      prompt: "Toplu taşımanın şehir yaşamına katkısını açıklayan kısa bir paragraf yazınız.",
      arabicGuide: "وظّف التوافق الصوتي وروابط buna rağmen و dolayısıyla.",
      modelAnswer:
        "Raylı sistemlere yapılan yatırım kısa vadede maliyetli görünebilir; buna rağmen uzun vadede trafik yoğunluğunu ve hava kirliliğini belirgin biçimde azaltır.",
      rubricChecklist: ["التوافق الصوتي التام", "توظيف اللواحق -dığı/-ecek", "دقة الروابط"],
    },
  ],
});

const ARABIC_BANK = makeCustomLanguageBank({
  domains: [
    { title: "الفصحى المعاصرة والإعلام", arabic: "العربية الفصحى المعاصرة ولغة الإعلام (ALPT)" },
    { title: "النحو والصرف والأسلوب البلاغي", arabic: "التراكيب النحوية والدلالية العليا (CIMA C1/C2)" },
  ],
  vocab: [
    {
      term: "يُعزى إلى",
      reading: "yuʿzā ilā",
      toneOrTag: "CIMA C1 · فعل مبني للمجهول",
      arabic: "يُرجَع سببُه إلى / يُنسب إلى",
      collocation: "يُعزى التحسّن إلى تضافر الجهود",
      contextSentence: "يُعزى نجاح المبادرة البحثية إلى التنسيق الوثيق بين الجامعات والمراكز التقنية.",
      contextArabic: "يُعزى نجاح المبادرة البحثية إلى التنسيق الوثيق بين الجامعات والمراكز التقنية.",
      examTip: "تعبير أكاديمي رفيع لإسناد الأسباب في مقالات ALPT و CIMA.",
    },
    {
      term: "على الرغم من",
      reading: "ʿalā r-raghmi min",
      toneOrTag: "ALPT B2 · تركيب استدراك",
      arabic: "برغم وجود عائق",
      collocation: "على الرغم من التحديات الراهنة",
      contextSentence: "على الرغم من تباطؤ الإمدادات عالمياً، حافظت المؤسسة على وتيرة الإنتاج.",
      contextArabic: "على الرغم من تباطؤ الإمدادات عالمياً، حافظت المؤسسة على وتيرة الإنتاج.",
      examTip: "تحقق أن الهمزة تُكتب في غير معرب: رغم.",
    },
    {
      term: "إذ إنّ",
      reading: "idh inna",
      toneOrTag: "فصحى معاصرة · تعليل",
      arabic: "حيث إنّ (أداة تعليل رصينة)",
      collocation: "إذ إنّ المعطيات تشير إلى",
      contextSentence: "تُعد القراءة النقدية ركيزة للبحث، إذ إنّها تكشف الفرضيات الضمنية في النص.",
      contextArabic: "تُعد القراءة النقدية ركيزة للبحث، إذ إنّها تكشف الفرضيات الضمنية في النص.",
      examTip: "تُكسر همزة «إنّ» وجوباً بعد «إذ»: إذ إنّ وليس إذ أنّ!",
    },
  ],
  grammarDrills: [
    {
      category: "قواعد كسر همزة إنّ (ALPT/CIMA)",
      prompt: "اختر الضبط الصحيح لهمزة (إنّ) بعد الظرف إذ:",
      snippet: "يجب توثيق المصادر بدقة، إذ ___ الإحالة الصحيحة تحفظ الأمانة العلمية.",
      options: ["إنّ", "أنّ", "إنْ", "لإنّ"],
      answer: "إنّ",
      explanation: "تُكسر همزة إنّ وجوباً بعد إذ التعليلية في الفصحى.",
    },
  ],
  sentenceBuilds: [
    {
      arabicMeaning: "يُعزى التقدّم المستدام إلى الاستثمار المنهجي في التعليم.",
      grammarPoint: "تركيب السببية الفصيح",
      tokens: ["يُعزى", "التقدّم", "المستدام", "إلى", "الاستثمار", "المنهجي", "في", "التعليم."],
    },
  ],
  listeningRapidTitle: "الاستماع الفصيح ALPT",
  listeningRapidScript:
    "يُعلن المركز الثقافي عن تعديل موعد الندوة الأدبية من مساء الثلاثاء إلى يوم الخميس في تمام الساعة السادسة، مع إتاحة البث المباشر للجمهور.",
  listeningRapidKeywords: ["الخميس", "السادسة", "البث المباشر"],
  listeningRapidQ: [
    {
      id: "ar-lr-1",
      subKind: "mcq",
      prompt: "متى ستُعقد الندوة الأدبية بعد التعديل؟",
      options: ["يوم الخميس الساعة السادسة", "مساء الثلاثاء", "صباح الأحد", "أُلغيت الندوة"],
      answer: "يوم الخميس الساعة السادسة",
      hint: "انتبه للعبارة: من مساء الثلاثاء إلى يوم الخميس...",
      explanation: "نُقلت الندوة إلى الخميس الساعة السادسة.",
    },
  ],
  listeningExtTitle: "حوار أكاديمي CIMA",
  listeningExtScript:
    "الباحث: لا يقتصر إتقان العربية الفصحى على حفظ المفردات التراثية، بل يرتكز أساساً على سلامة التركيب النحوي وتوظيف الروابط المنطقية بوضوح.",
  listeningExtKeywords: ["سلامة التركيب", "الروابط المنطقية"],
  listeningExtQ: [
    {
      id: "ar-le-1",
      subKind: "mcq",
      prompt: "علامَ يرتكز إتقان العربية الفصحى وفق الباحث؟",
      options: [
        "على سلامة التركيب النحوي وتوظيف الروابط المنطقية بوضوح",
        "على حفظ المفردات المهجورة فقط",
        "على تجنّب القراءة الحديثة",
        "على الكتابة بالعامية",
      ],
      answer: "على سلامة التركيب النحوي وتوظيف الروابط المنطقية بوضوح",
      hint: "انتبه لما بعد بل يرتكز أساساً على...",
      explanation: "النص يؤكد أهمية التراكيب والروابط الدقيقة.",
    },
  ],
  readingTitle: "المدن الذكية واللغة العلمية",
  readingSubtitle: "القراءة التحليلية ALPT",
  readingParagraphs: [
    {
      label: "أ",
      text: "تشهد الترجمة العلمية باللغة العربية توسعاً ملحوظاً عبر توحيد المصطلحات التقنية بين المجامع اللغوية والجامعات.",
    },
  ],
  readingQ: [
    {
      id: "ar-rd-1",
      subKind: "inference",
      prompt: "بماذا يتوسّع مجال الترجمة العلمية العربية وفق الفقرة؟",
      options: [
        "بتوحيد المصطلحات التقنية بين المجامع والجامعات",
        "بتقليص عدد الجامعات",
        "بمنع النشر العلمي",
        "بإلغاء المعاجم الحديثة",
      ],
      answer: "بتوحيد المصطلحات التقنية بين المجامع والجامعات",
      paragraphLabel: "أ",
      evidenceSentence: "عبر توحيد المصطلحات التقنية بين المجامع اللغوية والجامعات",
      explanation: "الفقرة تنص صراحة على دور توحيد المصطلح بين الجهات العلمية.",
    },
  ],
  speaking: [
    {
      partLabel: "المحادثة الفصيحة CIMA",
      question: "ما أهمية إتقان التعبير الفصيح في المؤتمرات الدولية والبحث الأكاديمي؟",
      bullets: ["دقة المصطلح", "وضوح الحجاج"],
      modelAnswer:
        "إن إتقان الفصحى المعاصرة يمكّن الباحث من صياغة أفكاره بوضوح ودقة، ويحفظ تماسك الحجاج العلمي أمام المحكّمين.",
      keyExpressions: ["إن إتقان", "صياغة بوضوح", "تماسك الحجاج"],
    },
  ],
  writing: [
    {
      id: "ar-wrt-1",
      taskLabel: "الكتابة التحليلية ALPT",
      targetLengthLabel: "100–160 كلمة",
      prompt: "اكتب فقرة رصينة عن دور التعاون الجامعي في إثراء البحث العلمي.",
      arabicGuide: "استعمل يُعزى إلى وإذ إنّ مع ضبط الهمزات.",
      modelAnswer: "يُعزى الارتقاء بالبحث العلمي إلى الشراكة بين الجامعات، إذ إنّ تبادل الخبرات يختصر الزمن ويرفع جودة النتائج.",
      rubricChecklist: ["سلامة الإملاء والهمزات", "ضبط النحو", "جودة السبك"],
    },
  ],
});

const PERSIAN_BANK = makeCustomLanguageBank({
  domains: [
    { title: "دانشگاه و جامعه ایران (سامفا SAMFA)", arabic: "الحياة الجامعية والمجتمع في الفارسية (SAMFA)" },
    { title: "دستور، اضافه و متون ادبی", arabic: "الإضافة والأفعال المركبة والنصوص الفارسية العليا" },
  ],
  vocab: [
    {
      term: "با وجود این",
      reading: "bā vojūd-e īn",
      toneOrTag: "SAMFA B2 · ربط",
      arabic: "ورغم ذلك / مع وجود هذا",
      collocation: "با وجود این چالش‌ها",
      contextSentence: "هزینه پژوهش بالا بود؛ با وجود این، دانشگاه از اجرای طرح حمایت کرد.",
      contextArabic: "كانت كلفة البحث مرتفعة؛ ومع ذلك دعمت الجامعة تنفيذ المشروع.",
      examTip: "مكافئ لـ nevertheless في نصوص اختبار SAMFA.",
    },
    {
      term: "به عبارت دیگر",
      reading: "be ebārat-e dīgar",
      toneOrTag: "SAMFA C1 · توضیح",
      arabic: "بعبارة أخرى / أي أنّ",
      collocation: "به عبارت دیگر می‌توان گفت",
      contextSentence: "خواندن متون اصیل سرعت درک را بالا می‌برد؛ به عبارت دیگر، ذهن الگوی زبان را می‌آموزد.",
      contextArabic: "ترفع قراءة النصوص الأصيلة سرعة الفهم؛ وبعبارة أخرى يتعلم الذهن أنماط اللغة.",
      examTip: "من أنسب أدوات الشرح وإعادة الصياغة في الكتابة الفارسية.",
    },
    {
      term: "نقش اساسی",
      reading: "naqsh-e asāsī",
      toneOrTag: "SAMFA · متلازمة",
      arabic: "دور جوهري وأساسي",
      collocation: "نقش اساسی ایفا کردن",
      contextSentence: "کتابخانه‌های دانشگاهی نقش اساسی در پیشرفت پژوهش‌های علمی ایفا می‌کنند.",
      contextArabic: "تؤدي المكتبات الجامعية دوراً أساسياً في تقدّم الأبحاث العلمية.",
      examTip: "انتبه لكسرة الإضافة (Ezafe) بين نقش و اساسی، والفعل المركب ایفا کردن.",
    },
  ],
  grammarDrills: [
    {
      category: "قواعد الإضافة و (را) في الفارسية SAMFA",
      prompt: "اختر الحرف الصحيح لتمييز المفعول به المعرّف:",
      snippet: "دانشجویان گزارش پژوهشی ___ با دقت تمام تکمیل کردند.",
      options: ["را", "به", "از", "در"],
      answer: "را",
      explanation: "المفعول به المعرّف (گزارش پژوهشی) يتطلب علامة المفعولية «را» بعده مباشرة.",
    },
  ],
  sentenceBuilds: [
    {
      arabicMeaning: "تؤدي الجامعات دوراً أساسياً في تطور العلوم.",
      grammarPoint: "تركيب الإضافة والفعل المركب",
      tokens: ["دانشگاه‌ها", "نقش", "اساسی", "در", "پیشرفت", "علوم", "ایفا", "می‌کنند."],
    },
  ],
  listeningRapidTitle: "شنیدار آزمون سامفا SAMFA",
  listeningRapidScript:
    "توجه دانشجویان گرامی: زمان ثبت‌نام خوابگاه تا روز چهارشنبه ساعت ۱۶ تمدید شد و نیازی به مراجعه حضوری نیست.",
  listeningRapidKeywords: ["چهارشنبه", "ساعت ۱۶", "تمدید"],
  listeningRapidQ: [
    {
      id: "fa-lr-1",
      subKind: "mcq",
      prompt: "إلى متى مُدّد التسجيل للسكن الجامعي وفق الإعلان؟",
      options: ["الأربعاء الساعة 16:00", "الاثنين صباحاً", "بالحضور الشخصي فقط", "أُغلق نهائياً"],
      answer: "الأربعاء الساعة 16:00",
      hint: "انتبه لعبارة: تا روز چهارشنبه ساعت ۱۶ تمدید شد.",
      explanation: "الإعلان يؤكد التمديد حتى الأربعاء الساعة الرابعة وإلكترونياً دون حضور.",
    },
  ],
  listeningExtTitle: "گفت‌وگوی علمی SAMFA",
  listeningExtScript:
    "استاد: برای موفقیت در بخش خواندن سامفا، تمرکز بر کلمات ربط و تشخیص نظر اصلی نویسنده از مثال‌های فرعی بسیار مهم است.",
  listeningExtKeywords: ["کلمات ربط", "نظر اصلی نویسنده"],
  listeningExtQ: [
    {
      id: "fa-le-1",
      subKind: "mcq",
      prompt: "ما النصيحة الأساسية للنجاح في قسم القراءة لـ SAMFA؟",
      options: [
        "التركيز على أدوات الربط وتمييز الفكرة الرئيسية عن الأمثلة الفرعية",
        "الترجمة الحرفية لكل كلمة",
        "تجاهل الجملة الافتتاحية",
        "الاعتماد على التخمين العشوائي",
      ],
      answer: "التركيز على أدوات الربط وتمييز الفكرة الرئيسية عن الأمثلة الفرعية",
      hint: "تمرکز بر کلمات ربط...",
      explanation: "الأستاذ يبرز فهم الروابط والتفريق بين الفكرة الرئيسية والأمثلة.",
    },
  ],
  readingTitle: "انرژی‌های پاک و محیط زیست",
  readingSubtitle: "درک مطلب آزمون SAMFA",
  readingParagraphs: [
    {
      label: "۱",
      text: "بهره‌گیری از انرژی خورشیدی در شهرهای بزرگ علاوه بر کاهش آلودگی هوا، هزینه‌های بلندمدت شبکه برق را نیز کم می‌کند.",
    },
  ],
  readingQ: [
    {
      id: "fa-rd-1",
      subKind: "inference",
      prompt: "ما الفائدة الإضافية للطاقة الشمسية بجانب تقليل التلوث؟",
      options: [
        "تقليل التكاليف طويلة الأمد لشبكة الكهرباء",
        "زيادة استهلاك الوقود",
        "تعطيل الشبكة ليلاً",
        "رفع التلوث الضوضائي",
      ],
      answer: "تقليل التكاليف طويلة الأمد لشبكة الكهرباء",
      paragraphLabel: "۱",
      evidenceSentence: "هزینه‌های بلندمدت شبکه برق را نیز کم می‌کند",
      explanation: "الفقرة تنص على خفض تكاليف شبكة الكهرباء على المدى الطويل.",
    },
  ],
  speaking: [
    {
      partLabel: "مصاحبه شفاهی SAMFA",
      question: "نقش کتابخانه‌های دیجیتال در پژوهش امروز چیست؟",
      bullets: ["دسترسی سریع", "تنوع منابع"],
      modelAnswer:
        "به نظر من کتابخانه‌های دیجیتال دسترسی پژوهشگران را به منابع معتبر بسیار سریع‌تر کرده و به پیشرفت علمی شتاب بخشیده‌اند.",
      keyExpressions: ["به نظر من", "دسترسی سریع‌تر", "شتاب بخشیدن"],
    },
  ],
  writing: [
    {
      id: "fa-wrt-1",
      taskLabel: "نگارش تحلیلی SAMFA",
      targetLengthLabel: "100–160 کلمه",
      prompt: "یک پاراگراف درباره اهمیت انرژی پاک بنویسید.",
      arabicGuide: "استخدم علاوه بر این و با وجود این.",
      modelAnswer: "توسعه انرژی خورشیدی گرچه نیازمند سرمایه‌گذاری اولیه است، با وجود این در بلندمدت بسیار مقرون‌به‌صرفه خواهد بود.",
      rubricChecklist: ["تطابق الإضافة", "الأفعال المركبة الدقيقة", "الربط المنطقي"],
    },
  ],
});

const BANK_BY_FAMILY: Record<string, FamilyExamBank> = {
  en: EN_TOEFL_BANK,
  "en-gb": EN_TOEFL_BANK,
  pcm: EN_TOEFL_BANK,
  fr: FRENCH_BANK,
  de: GERMAN_BANK,
  es: SPANISH_BANK,
  ru: RUSSIAN_BANK,
  it: ITALIAN_BANK,
  pt: PORTUGUESE_BANK,
  tr: TURKISH_BANK,
  ar: ARABIC_BANK,
  fa: PERSIAN_BANK,
};

export function getFamilyBankForCert(cert: ExamCertSpec): FamilyExamBank | null {
  return BANK_BY_FAMILY[cert.id] ?? BANK_BY_FAMILY[cert.lang] ?? null;
}

export function buildUniversalFallbackVocab(langNative: string, arabicName: string, stageNumber: number): Omit<ExamVocabItem, "id">[] {
  return [
    {
      term: `${langNative} Academic Standard (${stageNumber})`,
      reading: "Standard Articulation",
      toneOrTag: "Proficiency Core",
      arabic: `إتقان التعبير المعتمد باللغة ${arabicName}`,
      collocation: `${langNative} · Formal Register`,
      contextSentence: `Consistent daily listening and reading builds top-score ${langNative} proficiency.`,
      contextArabic: `تُنمّي الممارسة اليومية للاستماع والقراءة أعلى درجات الإتقان في ${arabicName}.`,
      examTip: `معيار الدرجة الكاملة في الشهادة الدولية للغة ${arabicName}.`,
    },
  ];
}
