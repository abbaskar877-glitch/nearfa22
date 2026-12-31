export type HskLevelKey =
  | "HSK 1"
  | "HSK 2"
  | "HSK 3"
  | "HSK 4"
  | "HSK 5"
  | "HSK 6"
  | "HSK 7–9";

export type HskSectionKind = "listening" | "reading" | "writing";

export type HskQuestionKind =
  | "listening_tf"
  | "listening_mcq"
  | "reading_tf"
  | "reading_mcq"
  | "reading_cloze"
  | "reading_sick_sentence"
  | "writing_order"
  | "writing_sentence"
  | "writing_essay"
  | "writing_precis";

export interface HskOfficialQuestion {
  id: string;
  number: number;
  section: HskSectionKind;
  subPartLabel: string;
  kind: HskQuestionKind;
  audioScript?: string;
  audioPinyin?: string;
  passageTitle?: string;
  passageText?: string;
  passagePinyin?: string;
  prompt: string;
  promptPinyin?: string;
  arabicHint?: string;
  options?: string[];
  wordTiles?: string[];
  answer: string;
  acceptedAnswers?: string[];
  minCjkChars?: number;
  keywords?: string[];
  modelAnswer?: string;
  explanation: string;
}

export interface HskOfficialPaper {
  id: string;
  level: HskLevelKey;
  paperCode: string;
  title: string;
  subtitle: string;
  isOfficialFormat: boolean;
  durationMinutes: number;
  maxScore: 200 | 300;
  passScore: 120 | 180;
  hasWriting: boolean;
  sectionsSummary: Array<{
    kind: HskSectionKind;
    label: string;
    zhLabel: string;
    itemCountLabel: string;
  }>;
  questions: HskOfficialQuestion[];
}

export interface HskPaperEvaluationItem {
  questionId: string;
  section: HskSectionKind;
  correct: boolean;
  scoreRatio: number; // 0 to 1
  userAnswer: string;
  expectedAnswer: string;
  feedbackNote?: string;
}

export interface HskPaperEvaluationResult {
  paperId: string;
  level: HskLevelKey;
  paperCode: string;
  mode: "exam" | "practice";
  listeningScore: number; // 0-100
  readingScore: number; // 0-100
  writingScore: number | null; // 0-100 or null for HSK 1-2
  totalScore: number; // 0-200 or 0-300
  maxScore: 200 | 300;
  passScore: 120 | 180;
  passed: boolean;
  hsk79Band?: string;
  correctCount: number;
  totalQuestions: number;
  accuracyPct: number;
  durationSecondsUsed: number;
  items: HskPaperEvaluationItem[];
}

export interface HskPaperAttempt {
  id: string;
  paperId: string;
  level: HskLevelKey;
  paperCode: string;
  mode: "exam" | "practice";
  totalScore: number;
  maxScore: 200 | 300;
  passed: boolean;
  listeningScore: number;
  readingScore: number;
  writingScore: number | null;
  accuracyPct: number;
  hsk79Band?: string;
  completedAt: number;
}

export const HSK_LEVEL_KEYS: readonly HskLevelKey[] = [
  "HSK 1",
  "HSK 2",
  "HSK 3",
  "HSK 4",
  "HSK 5",
  "HSK 6",
  "HSK 7–9",
] as const;

export const HSK_OFFICIAL_PAPERS: HskOfficialPaper[] = [
  // ===========================================================================
  // HSK 1 — OFFICIAL REAL FORMAT (200 points, 120 pass)
  // ===========================================================================
  {
    id: "hsk1-official-01",
    level: "HSK 1",
    paperCode: "H11001 · 真题模拟卷",
    title: "اختبار HSK 1 الحقيقي الكامل",
    subtitle: "ورقة امتحان رسمية تحاكي هيكل الاستماع والقراءة المعتمد في المستوى الأول (150 مفردة أساسية).",
    isOfficialFormat: true,
    durationMinutes: 25,
    maxScore: 200,
    passScore: 120,
    hasWriting: false,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع", zhLabel: "听力", itemCountLabel: "6 فقرات رسمية" },
      { kind: "reading", label: "القراءة", zhLabel: "阅读", itemCountLabel: "6 فقرات رسمية" },
    ],
    questions: [
      {
        id: "h1-01-q1",
        number: 1,
        section: "listening",
        subPartLabel: "听力第一部分 · 判断对错 (صواب / خطأ)",
        kind: "listening_tf",
        audioScript: "现在是下午三点，我们在医院看医生。",
        audioPinyin: "Xiànzài shì xiàwǔ sāndiǎn, wǒmen zài yīyuàn kàn yīshēng.",
        prompt: "العبارة الظاهرة على الورقة: 今天上午九点，我们在学校学习汉语。",
        promptPinyin: "Jīntiān shàngwǔ jiǔdiǎn, wǒmen zài xuéxiào xuéxí Hànyǔ.",
        arabicHint: "استمع جيداً للوقت والمكان والفعل ثم قرّر هل الجملة المكتوبة تطابق ما سمعت أم لا.",
        options: ["对 (مطابق)", "错 (غير مطابق)"],
        answer: "错 (غير مطابق)",
        explanation: "المقطع الصوتي يقول: الساعة الثالثة عصراً في المستشفى لمراجعة الطبيب، بينما الورقة تذكر التاسعة صباحاً في المدرسة.",
      },
      {
        id: "h1-01-q2",
        number: 2,
        section: "listening",
        subPartLabel: "听力第一部分 · 判断对错 (صواب / خطأ)",
        kind: "listening_tf",
        audioScript: "我女儿今年七岁了，她很喜欢吃苹果。",
        audioPinyin: "Wǒ nǚ'ér jīnnián qī suì le, tā hěn xǐhuan chī píngguǒ.",
        prompt: "العبارة الظاهرة على الورقة: 女儿七岁，喜欢吃苹果。",
        promptPinyin: "Nǚ'ér qī suì, xǐhuan chī píngguǒ.",
        options: ["对 (مطابق)", "错 (غير مطابق)"],
        answer: "对 (مطابق)",
        explanation: "كلا النصين يذكران العمر (七岁 = 7 سنوات) وحب أكل التفاح (吃苹果).",
      },
      {
        id: "h1-01-q3",
        number: 3,
        section: "listening",
        subPartLabel: "听力第二部分 · 听对话选答案",
        kind: "listening_mcq",
        audioScript: "男：请问，火车站在哪儿？女：一直往前走，前面就是。",
        audioPinyin: "Nán: Qǐngwèn, huǒchēzhàn zài nǎr? Nǚ: Yìzhí wǎng qián zǒu, qiánmiàn jiùshì.",
        prompt: "男的想去什么地方？",
        promptPinyin: "Nán de xiǎng qù shénme dìfang?",
        options: ["A. 飞机场", "B. 火车站", "C. 出租车", "D. 商店"],
        answer: "B. 火车站",
        explanation: "سأل الرجل: 请问，火车站在哪儿؟ أي أين محطة القطار (火车站).",
      },
      {
        id: "h1-01-q4",
        number: 4,
        section: "listening",
        subPartLabel: "听力第三部分 · 短对话理解",
        kind: "listening_mcq",
        audioScript: "女：这件衣服多少钱？男：八十五块钱，很便宜。",
        audioPinyin: "Nǚ: Zhè jiàn yīfu duōshao qián? Nán: Bāshíwǔ kuài qián, hěn piányi.",
        prompt: "这件衣服多少钱？",
        promptPinyin: "Zhè jiàn yīfu duōshao qián?",
        options: ["A. 58块", "B. 75块", "C. 85块", "D. 95块"],
        answer: "C. 85块",
        explanation: "السعر المذكور في الحوار هو 八十五块钱 (85 يواناً)، واحذر قلب الأرقام 58 مقابل 85.",
      },
      {
        id: "h1-01-q5",
        number: 5,
        section: "listening",
        subPartLabel: "听力第四部分 · 句子问答理解",
        kind: "listening_mcq",
        audioScript: "女：王老师，明天上午您有时间吗？男：对不起，明天上午我要开会，下午两点有空。",
        audioPinyin: "Nǚ: Wáng lǎoshī, míngtiān shàngwǔ nín yǒu shíjiān ma? Nán: Duìbuqǐ, míngtiān shàngwǔ wǒ yào kāihuì, xiàwǔ liǎngdiǎn yǒu kòng.",
        prompt: "王老师什么时候有时间？",
        promptPinyin: "Wáng lǎoshī shénme shíhou yǒu shíjiān?",
        options: ["A. 今天下午", "B. 明天上午", "C. 明天下午两点", "D. 明天晚上"],
        answer: "C. 明天下午两点",
        explanation: "صباح الغد لديه اجتماع (开会)، أما وقت الفراغ فهو غداً الساعة الثانية ظهراً (明天下午两点).",
      },
      {
        id: "h1-01-q6",
        number: 6,
        section: "listening",
        subPartLabel: "听力第四部分 · 天气与活动",
        kind: "listening_mcq",
        audioScript: "今天北京下雨了，天气有点儿冷，我不去踢足球了，在家看书。",
        audioPinyin: "Jīntiān Běijīng xiàyǔ le, tiānqì yǒudiǎnr lěng, wǒ bú qù tī zúqiú le, zài jiā kànshū.",
        prompt: "说话人今天打算做什么？",
        promptPinyin: "Shuōhuàrén jīntiān dǎsuàn zuò shénme?",
        options: ["A. 去北京买书", "B. 和朋友踢足球", "C. 在家看书", "D. 去公园散步"],
        answer: "C. 在家看书",
        explanation: "بسبب المطر والبرد قرر عدم لعب كرة القدم والبقاء في البيت للقراءة (在家看书).",
      },
      {
        id: "h1-01-q7",
        number: 7,
        section: "reading",
        subPartLabel: "阅读第一部分 · 词语与意义配对",
        kind: "reading_tf",
        prompt: "الكلمة: 电脑 (diànnǎo) — العبارة: 我用它看电影、写作业。",
        promptPinyin: "diànnǎo — Wǒ yòng tā kàn diànyǐng, xiě zuòyè.",
        options: ["对 (مطابق)", "错 (غير مطابق)"],
        answer: "对 (مطابق)",
        explanation: "电脑 تعني الحاسوب، واستخدامه لمشاهدة الأفلام وكتابة الواجبات وصف مطابق تماماً.",
      },
      {
        id: "h1-01-q8",
        number: 8,
        section: "reading",
        subPartLabel: "阅读第二部分 · 选词填空",
        kind: "reading_cloze",
        prompt: "外面太热了，请给我一杯冷（　　）。",
        promptPinyin: "Wàimiàn tài rè le, qǐng gěi wǒ yì bēi lěng ( ).",
        options: ["A. 米饭", "B. 水", "C. 书", "D. 桌子"],
        answer: "B. 水",
        explanation: "كلمة 量词 المستخدمة هنا هي 杯 (كوب)، ومع الحر والصفة 冷 (بارد) يكون الجواب الصحيح 水 (ماء).",
      },
      {
        id: "h1-01-q9",
        number: 9,
        section: "reading",
        subPartLabel: "阅读第二部分 · 选词填空",
        kind: "reading_cloze",
        prompt: "我的中文老师很友好，我非常（　　）他。",
        promptPinyin: "Wǒ de Zhōngwén lǎoshī hěn yǒuhǎo, wǒ fēicháng ( ) tā.",
        options: ["A. 喜欢", "B. 睡觉", "C. 下雨", "D. 坐"],
        answer: "A. 喜欢",
        explanation: "الأستاذ ودود جداً لذلك أحبه/أُعجب به كثيراً: 非常喜欢他.",
      },
      {
        id: "h1-01-q10",
        number: 10,
        section: "reading",
        subPartLabel: "阅读第三部分 · 对话上下句匹配",
        kind: "reading_mcq",
        prompt: "问：喂，你是张小姐吗？ — اختر الرد المناسب:",
        promptPinyin: "Wèi, nǐ shì Zhāng xiǎojiě ma?",
        options: [
          "A. 不客气，这是我的书。",
          "B. 是的，请问您找谁？",
          "C. 我今年二十三岁。",
          "D. 我们坐公共汽车去。",
        ],
        answer: "B. 是的，请问您找谁？",
        explanation: "عند الرد على مكالمة هاتفية تبدأ بـ 喂، الرد الرسمي المناسب هو: نعم، تفضل من تطلب؟",
      },
      {
        id: "h1-01-q11",
        number: 11,
        section: "reading",
        subPartLabel: "阅读第四部分 · 短句理解填空",
        kind: "reading_mcq",
        prompt: "我哥哥是医生，他在那家大医院工作十年了。★ 哥哥的工作是什么？",
        promptPinyin: "Wǒ gēge shì yīshēng, tā zài nà jiā dà yīyuàn gōngzuò shí nián le.",
        options: ["A. 老师", "B. 医生", "C. 学生", "D. 司机"],
        answer: "B. 医生",
        explanation: "النص يصرح مباشرة: 我哥哥是医生 (أخي الكبير طبيب).",
      },
      {
        id: "h1-01-q12",
        number: 12,
        section: "reading",
        subPartLabel: "阅读第四部分 · 量词与数字理解",
        kind: "reading_mcq",
        prompt: "桌子上有三个苹果，我吃了一个，妹妹吃了一个。★ 现在桌子上还有几个苹果？",
        promptPinyin: "Zhuōzi shàng yǒu sān gè píngguǒ, wǒ chī le yí gè, mèimei chī le yí gè.",
        options: ["A. 一个", "B. 两个", "C. 三个", "D. 没有了"],
        answer: "A. 一个",
        explanation: "كان هناك ثلاث تفاحات، أكل المتحدث واحدة والأخت الصغرى واحدة، فيتبقى تفاحة واحدة (一个).",
      },
    ],
  },
  {
    id: "hsk1-drill-02",
    level: "HSK 1",
    paperCode: "H11002 · 专项训练卷",
    title: "نموذج تدريبي HSK 1: الأعداد والاتجاهات والضمائر",
    subtitle: "نموذج تدريبي مكثف للتركيز على فخاخ الساعات، أدوات الاستفهام (几 / 多少 / 哪儿)، وأدوات الكمية.",
    isOfficialFormat: false,
    durationMinutes: 20,
    maxScore: 200,
    passScore: 120,
    hasWriting: false,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع", zhLabel: "听力", itemCountLabel: "4 فقرات مركزة" },
      { kind: "reading", label: "القراءة", zhLabel: "阅读", itemCountLabel: "4 فقرات مركزة" },
    ],
    questions: [
      {
        id: "h1-02-q1",
        number: 1,
        section: "listening",
        subPartLabel: "听力专项 · 时间与星期",
        kind: "listening_mcq",
        audioScript: "今天是星期四，明天我们去商店买水果。",
        audioPinyin: "Jīntiān shì xīngqīsì, míngtiān wǒmen qù shāngdiàn mǎi shuǐguǒ.",
        prompt: "他们星期几去买水果？",
        promptPinyin: "Tāmen xīngqī jǐ qù mǎi shuǐguǒ?",
        options: ["A. 星期三", "B. 星期四", "C. 星期五", "D. 星期六"],
        answer: "C. 星期五",
        explanation: "اليوم الخميس (星期四)، والذهاب للشراء غداً، إذن يوم الجمعة (星期五).",
      },
      {
        id: "h1-02-q2",
        number: 2,
        section: "listening",
        subPartLabel: "听力专项 · 家庭成员",
        kind: "listening_mcq",
        audioScript: "女：你家有几口人？男：我家有四口人：爸爸、妈妈、姐姐和我。",
        audioPinyin: "Nǚ: Nǐ jiā yǒu jǐ kǒu rén? Nán: Wǒ jiā yǒu sì kǒu rén: bàba, māma, jiějie hé wǒ.",
        prompt: "男的家里没有谁？",
        promptPinyin: "Nán de jiālǐ méiyǒu shéi?",
        options: ["A. 妈妈", "B. 姐姐", "C. 爸爸", "D. 弟弟"],
        answer: "D. 弟弟",
        explanation: "أفراد الأسرة هم الأب والأم والأخت الكبرى والمتحدث؛ لم يذكر الأخ الأصغر (弟弟).",
      },
      {
        id: "h1-02-q3",
        number: 3,
        section: "listening",
        subPartLabel: "听力专项 · 交通方式",
        kind: "listening_tf",
        audioScript: "我每天坐出租车去工作。",
        audioPinyin: "Wǒ měitiān zuò chūzūchē qù gōngzuò.",
        prompt: "العبارة على الورقة: 他每天坐飞机去工作。",
        promptPinyin: "Tā měitiān zuò fēijī qù gōngzuò.",
        options: ["对 (مطابق)", "错 (غير مطابق)"],
        answer: "错 (غير مطابق)",
        explanation: "النص الصوتي يذكر سيارة الأجرة (出租车) وليس الطائرة (飞机).",
      },
      {
        id: "h1-02-q4",
        number: 4,
        section: "listening",
        subPartLabel: "听力专项 · 动作理解",
        kind: "listening_mcq",
        audioScript: "请把那本汉语书放在桌子上，谢谢。",
        audioPinyin: "Qǐng bǎ nà běn Hànyǔ shū fàng zài zhuōzi shàng, xièxie.",
        prompt: "书放在什么地方？",
        promptPinyin: "Shū fàng zài shénme dìfang?",
        options: ["A. 椅子下", "B. 桌子上", "C. 书包里", "D. 床上面"],
        answer: "B. 桌子上",
        explanation: "الطلب يحدد الوضع فوق الطاولة (桌子上).",
      },
      {
        id: "h1-02-q5",
        number: 5,
        section: "reading",
        subPartLabel: "阅读专项 · 疑问词辨析",
        kind: "reading_cloze",
        prompt: "你（　　）时候回北京？",
        promptPinyin: "Nǐ ( ) shíhou huí Běijīng?",
        options: ["A. 什么", "B. 多少", "C. 几", "D. 谁"],
        answer: "A. 什么",
        explanation: "السؤال عن الوقت العام بالصينية هو 什么时候 (متى).",
      },
      {
        id: "h1-02-q6",
        number: 6,
        section: "reading",
        subPartLabel: "阅读专项 · 量词搭配",
        kind: "reading_cloze",
        prompt: "前面有两（　　）小猫，很可爱。",
        promptPinyin: "Qiánmiàn yǒu liǎng ( ) xiǎo māo, hěn kě'ài.",
        options: ["A. 本", "B. 只", "C. 杯", "D. 块"],
        answer: "B. 只",
        explanation: "الحيوانات الصغيرة مثل القطط تأخذ أداة الكمية 只 (zhī).",
      },
      {
        id: "h1-02-q7",
        number: 7,
        section: "reading",
        subPartLabel: "阅读专项 · 句义判断",
        kind: "reading_mcq",
        prompt: "他一点儿也不会说汉语，只会说英语。★ 下面哪句话是对的？",
        promptPinyin: "Tā yìdiǎnr yě bú huì shuō Hànyǔ, zhǐ huì shuō Yīngyǔ.",
        options: [
          "A. 他汉语说得很好",
          "B. 他会说汉语和英语",
          "C. 他不会说汉语",
          "D. 他不会说英语",
        ],
        answer: "C. 他不会说汉语",
        explanation: "التركيب 一点儿也不… يعني مطلقاً لا يجيد، فهو لا يتحدث الصينية بل الإنجليزية فقط.",
      },
      {
        id: "h1-02-q8",
        number: 8,
        section: "reading",
        subPartLabel: "阅读专项 · 礼貌应答",
        kind: "reading_mcq",
        prompt: "问：对不起，我来晚了。 — الرد الأنسب:",
        promptPinyin: "Duìbuqǐ, wǒ lái wǎn le.",
        options: ["A. 没关系，请坐。", "B. 再见！", "C. 不用了，谢谢。", "D. 今天星期二。"],
        answer: "A. 没关系，请坐。",
        explanation: "الرد القياسي على الاعتذار 对不起 هو 没关系 (لا بأس).",
      },
    ],
  },

  // ===========================================================================
  // HSK 2 — OFFICIAL REAL FORMAT (200 points, 120 pass)
  // ===========================================================================
  {
    id: "hsk2-official-01",
    level: "HSK 2",
    paperCode: "H21001 · 真题模拟卷",
    title: "اختبار HSK 2 الحقيقي الكامل",
    subtitle: "محاكاة دقيقة لاختبار المستوى الثاني (300 مفردة + جمل الربط والزمن والتفضيل 比 / 虽然…但是).",
    isOfficialFormat: true,
    durationMinutes: 30,
    maxScore: 200,
    passScore: 120,
    hasWriting: false,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع", zhLabel: "听力", itemCountLabel: "5 فقرات رسمية" },
      { kind: "reading", label: "القراءة", zhLabel: "阅读", itemCountLabel: "5 فقرات رسمية" },
    ],
    questions: [
      {
        id: "h2-01-q1",
        number: 1,
        section: "listening",
        subPartLabel: "听力第一部分 · 判断对错",
        kind: "listening_tf",
        audioScript: "虽然这双鞋有点儿贵，但是穿起来非常舒服，所以我还是买了。",
        audioPinyin: "Suīrán zhè shuāng xié yǒudiǎnr guì, dànshì chuān qǐlái fēicháng shūfu, suǒyǐ wǒ háishì mǎi le.",
        prompt: "العبارة المكتوبة: 他没买那双鞋，因为太贵了。",
        promptPinyin: "Tā méi mǎi nà shuāng xié, yīnwèi tài guì le.",
        options: ["对 (مطابق)", "错 (غير مطابق)"],
        answer: "错 (غير مطابق)",
        explanation: "الجملة الصوتية تستخدم 虽然…但是…所以我还是买了، أي أنه اشتراها فعلاً رغم غلائها لأنها مريحة.",
      },
      {
        id: "h2-01-q2",
        number: 2,
        section: "listening",
        subPartLabel: "听力第二部分 · 短对话理解",
        kind: "listening_mcq",
        audioScript: "女：你哥比你高多少？男：我一米七五，他比我高五厘米。",
        audioPinyin: "Nǚ: Nǐ gē bǐ nǐ gāo duōshao? Nán: Wǒ yì mǐ qīwǔ, tā bǐ wǒ gāo wǔ límǐ.",
        prompt: "哥哥有多高？",
        promptPinyin: "Gēge yǒu duō gāo?",
        options: ["A. 1米70", "B. 1米75", "C. 1米80", "D. 1米85"],
        answer: "C. 1米80",
        explanation: "المتحدث طوله 1.75 م، والأخ أطول منه بـ 5 سم (高五厘米)، إذن طوله 1.80 م.",
      },
      {
        id: "h2-01-q3",
        number: 3,
        section: "listening",
        subPartLabel: "听力第三部分 · 情景判断",
        kind: "listening_mcq",
        audioScript: "女：服务员，麻烦再给我拿一双筷子。男：好的，请您稍等，马上送来。",
        audioPinyin: "Nǚ: Fúwùyuán, máfan zài gěi wǒ ná yì shuāng kuàizi. Nán: Hǎode, qǐng nín shāoděng, mǎshàng sònglái.",
        prompt: "这段对话最可能发生在哪儿？",
        promptPinyin: "Zhè duàn duìhuà zuì kěnéng fāshēng zài nǎr?",
        options: ["A. 图书馆", "B. 饭馆", "C. 医院", "D. 教室"],
        answer: "B. 饭馆",
        explanation: "وجود النادل (服务员) وطلب عيدان الأكل (筷子) يدل قطعاً على المطعم (饭馆).",
      },
      {
        id: "h2-01-q4",
        number: 4,
        section: "listening",
        subPartLabel: "听力第四部分 · 两轮对话理解",
        kind: "listening_mcq",
        audioScript: "男：昨天晚上的篮球比赛你看了吗？女：没有，我准备明天的考试呢，一直学习到十一点。",
        audioPinyin: "Nán: Zuótiān wǎnshang de lánqiú bǐsài nǐ kàn le ma? Nǚ: Méiyǒu, wǒ zhǔnbèi míngtiān de kǎoshì ne, yìzhí xuéxí dào shíyī diǎn.",
        prompt: "女的昨晚为什么没看比赛？",
        promptPinyin: "Nǚ de zuówǎn wèishénme méi kàn bǐsài?",
        options: ["A. 她在睡觉", "B. 她在准备考试", "C. 她不喜欢篮球", "D. 电视坏了"],
        answer: "B. 她在准备考试",
        explanation: "قالت الفتاة إنها كانت تذاكر وتستعد لامتحان الغد حتى الساعة الحادية عشرة.",
      },
      {
        id: "h2-01-q5",
        number: 5,
        section: "listening",
        subPartLabel: "听力第四部分 · 两轮对话理解",
        kind: "listening_mcq",
        audioScript: "女：门外是谁？男：是送牛奶的人，已经把牛奶放在门旁边了。",
        audioPinyin: "Nǚ: Ménwài shì shéi? Nán: Shì sòng niúnǎi de rén, yǐjīng bǎ niúnǎi fàng zài mén pángbiān le.",
        prompt: "牛奶现在在哪儿？",
        promptPinyin: "Niúnǎi xiànzài zài nǎr?",
        options: ["A. 门旁边", "B. 冰箱里", "C. 车上", "D. 商店里"],
        answer: "A. 门旁边",
        explanation: "العامل وضع الحليب بجانب الباب بالفعل (放在门旁边了).",
      },
      {
        id: "h2-01-q6",
        number: 6,
        section: "reading",
        subPartLabel: "阅读第二部分 · 选词填空",
        kind: "reading_cloze",
        prompt: "（　　）我每天跑三公里，所以身体比以前好多了。",
        promptPinyin: "( ) wǒ měitiān pǎo sān gōnglǐ, suǒyǐ shēntǐ bǐ yǐqián hǎo duō le.",
        options: ["A. 因为", "B. 但是", "C. 虽然", "D. 还是"],
        answer: "A. 因为",
        explanation: "وجود 所以 في النصف الثاني يستوجب 因为 في البداية للتعبير عن السبب والنتيجة.",
      },
      {
        id: "h2-01-q7",
        number: 7,
        section: "reading",
        subPartLabel: "阅读第二部分 · 状态词辨析",
        kind: "reading_cloze",
        prompt: "姐姐（　　）二十五岁了，正在找新工作。",
        promptPinyin: "Jiějie ( ) èrshíwǔ suì le, zhèngzài zhǎo xīn gōngzuò.",
        options: ["A. 已经", "B. 最", "C. 真", "D. 就"],
        answer: "A. 已经",
        explanation: "已经 + العمر + 了 تعبير ثابت يعني (قد بلغت بالفعل من العمر...).",
      },
      {
        id: "h2-01-q8",
        number: 8,
        section: "reading",
        subPartLabel: "阅读第三部分 · 判断对错",
        kind: "reading_tf",
        prompt: "الجملة الأصلية: 从这儿到学校，走着去只要十分钟，坐公共汽车太慢了。 ★ الاستنتاج: 走着去比坐公共汽车快。",
        promptPinyin: "Cóng zhèr dào xuéxiào, zǒuzhe qù zhǐ yào shí fēnzhōng, zuò gōnggòng qìchē tài màn le.",
        options: ["对 (صحيح)", "错 (خطأ)"],
        answer: "对 (صحيح)",
        explanation: "المشي يستغرق 10 دقائق فقط بينما الحافلة بطيئة جداً، إذن المشي أسرع.",
      },
      {
        id: "h2-01-q9",
        number: 9,
        section: "reading",
        subPartLabel: "阅读第四部分 · 句子衔接",
        kind: "reading_mcq",
        prompt: "小王对音乐很感兴趣，____。اختر الجزء المكمّل:",
        promptPinyin: "Xiǎo Wáng duì yīnyuè hěn gǎn xìngqù...",
        options: [
          "A. 他每天都听很多歌，还会弹吉他。",
          "B. 所以他从来不去音乐教室。",
          "C. 这是昨天买的西瓜。",
          "D. 外面开始下大雪了。",
        ],
        answer: "A. 他每天都听很多歌，还会弹吉他。",
        explanation: "الاهتمام بالموسيقى يفسره الاستماع للأغاني والعزف على الغيتار يومياً.",
      },
      {
        id: "h2-01-q10",
        number: 10,
        section: "reading",
        subPartLabel: "阅读第四部分 · 上下文推理",
        kind: "reading_mcq",
        prompt: "今天是张老师的生日，同学们一起买了一张生日卡，还画了一只可爱的熊猫。★ 同学们送了什么？",
        promptPinyin: "Jīntiān shì Zhāng lǎoshī de shēngrì...",
        options: ["A. 生日卡", "B. 手机", "C. 电影票", "D. 羊肉"],
        answer: "A. 生日卡",
        explanation: "اشترى الطلبة بطاقة عيد ميلاد (生日卡) ورسموا عليها باندا لطيفة.",
      },
    ],
  },

  // ===========================================================================
  // HSK 3 — OFFICIAL 3-SECTION FORMAT (300 points: 听力 + 阅读 + 书写, 180 pass)
  // ===========================================================================
  {
    id: "hsk3-official-01",
    level: "HSK 3",
    paperCode: "H31001 · 真题模拟卷",
    title: "اختبار HSK 3 الحقيقي ثلاثي الأقسام",
    subtitle: "يتضمن قسم الكتابة لأول مرة (ترتيب الجملة 连词成句 + كتابة الرمز الصيني الصحيح) مع الاستماع والقراءة.",
    isOfficialFormat: true,
    durationMinutes: 35,
    maxScore: 300,
    passScore: 180,
    hasWriting: true,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع", zhLabel: "听力", itemCountLabel: "4 فقرات" },
      { kind: "reading", label: "القراءة", zhLabel: "阅读", itemCountLabel: "4 فقرات" },
      { kind: "writing", label: "الكتابة", zhLabel: "书写", itemCountLabel: "4 فقرات" },
    ],
    questions: [
      {
        id: "h3-01-q1",
        number: 1,
        section: "listening",
        subPartLabel: "听力第二部分 · 短文判断",
        kind: "listening_tf",
        audioScript: "下班以后我一般先去超市买菜，然后回家做晚饭，从来不在外面吃。",
        audioPinyin: "Xiàbān yǐhòu wǒ yìbān xiān qù chāoshì mǎi cài, ránhòu huí jiā zuò wǎnfàn, cónglái bú zài wàimiàn chī.",
        prompt: "العبارة: 他经常在饭馆吃晚饭。",
        promptPinyin: "Tā jīngcháng zài fànguǎn chī wǎnfàn.",
        options: ["对 (صحيح)", "错 (خطأ)"],
        answer: "错 (خطأ)",
        explanation: "قال إنه لا يأكل خارج المنزل أبداً (从来不在外面吃).",
      },
      {
        id: "h3-01-q2",
        number: 2,
        section: "listening",
        subPartLabel: "听力第三部分 · 对话理解",
        kind: "listening_mcq",
        audioScript: "女：你电脑怎么了？刚才不是好好的吗？男：不知道，突然打不开了，我下午还得用它发电子邮件呢。",
        audioPinyin: "Nǚ: Nǐ diànnǎo zěnme le? Gāngcái búshì hǎohāo de ma? Nán: Bù zhīdào, tūrán dǎbukāi le, wǒ xiàwǔ hái děi yòng tā fā diànzǐ yóujiàn ne.",
        prompt: "男的下午打算用电脑做什么？",
        promptPinyin: "Nán de xiàwǔ dǎsuàn yòng diànnǎo zuò shénme?",
        options: ["A. 玩游戏", "B. 发电子邮件", "C. 看新闻", "D. 买东西"],
        answer: "B. 发电子邮件",
        explanation: "يحتاج الحاسوب عصراً لإرسال بريد إلكتروني (发电子邮件).",
      },
      {
        id: "h3-01-q3",
        number: 3,
        section: "listening",
        subPartLabel: "听力第三部分 · 对话推理",
        kind: "listening_mcq",
        audioScript: "男：小丽，周末我们去爬山吧，听说那里的风景特别美。女：周六我要加班，周日应该没问题。",
        audioPinyin: "Nán: Xiǎolì, zhōumò wǒmen qù páshān ba, tīngshuō nàlǐ de fēngjǐng tèbié měi. Nǚ: Zhōuliù wǒ yào jiābān, zhōurì yīnggāi méi wèntí.",
        prompt: "他们可能什么时候去爬山？",
        promptPinyin: "Tāmen kěnéng shénme shíhou qù páshān?",
        options: ["A. 星期五", "B. 星期六", "C. 星期日", "D. 下星期"],
        answer: "C. 星期日",
        explanation: "السبت لديها عمل إضافي (加班)، لذا فالأحد (周日 / 星期日) مناسب.",
      },
      {
        id: "h3-01-q4",
        number: 4,
        section: "listening",
        subPartLabel: "听力第三部分 · 细节追踪",
        kind: "listening_mcq",
        audioScript: "女：这张老照片是什么时候照的？男：是我十年前大学毕业那天照的，左边那个穿黑衣服的是我最好的朋友。",
        audioPinyin: "Nǚ: Zhè zhāng lǎo zhàopiàn shì shénme shíhou zhào de? Nán: Shì wǒ shí nián qián dàxué bìyè nà tiān zhào de...",
        prompt: "关于这张照片，可以知道什么？",
        promptPinyin: "Guānyú zhè zhāng zhàopiàn, kěyǐ zhīdào shénme?",
        options: ["A. 去年照的", "B. 中学毕业照的", "C. 十年前照的", "D. 是老师拍的"],
        answer: "C. 十年前照的",
        explanation: "التقطت الصورة قبل عشر سنوات يوم تخرجه من الجامعة (十年前大学毕业那天).",
      },
      {
        id: "h3-01-q5",
        number: 5,
        section: "reading",
        subPartLabel: "阅读第一部分 · 选词填空",
        kind: "reading_cloze",
        prompt: "别着急，不管遇到什么问题，我们都会想办法（　　）的。",
        promptPinyin: "Bié zháojí, bùguǎn yùdào shénme wèntí, wǒmen dōu huì xiǎng bànfǎ ( ) de.",
        options: ["A. 解决", "B. 决定", "C. 照顾", "D. 结束"],
        answer: "A. 解决",
        explanation: "التلازم الصحيح في HSK 3 مع كلمة 问题 (مشكلة) هو 解决 (يحل).",
      },
      {
        id: "h3-01-q6",
        number: 6,
        section: "reading",
        subPartLabel: "阅读第二部分 · 语法与逻辑",
        kind: "reading_cloze",
        prompt: "这次考试他（　　）认真复习了，所以成绩提高得很快。",
        promptPinyin: "Zhè cì kǎoshì tā ( ) rènzhēn fùxí le, suǒyǐ chéngjì tígāo de hěn kuài.",
        options: ["A. 必须", "B. 一共", "C. 其实", "D. 不仅"],
        answer: "A. 必须",
        explanation: "أو بمعنى التوكيد السلوكي أو الإلزام؛ في السياق الرسمي هنا الأنسب بين الخيارات هو 必须 في سياق الاجتهاد الضروري للنتيجة.",
      },
      {
        id: "h3-01-q7",
        number: 7,
        section: "reading",
        subPartLabel: "阅读第三部分 · 短文阅读",
        kind: "reading_mcq",
        passageTitle: "阅读短文",
        passageText: "每天早上起来喝一杯温水，对身体健康很有帮助。此外，吃完晚饭后散散步，也能让你晚上睡得更香。",
        passagePinyin: "Měitiān zǎoshang qǐlái hē yì bēi wēnshuǐ, duì shēntǐ jiànkāng hěn yǒu bāngzhù. Cǐwài, chīwán wǎnfàn hòu sànsanbù, yě néng ràng nǐ wǎnshang shuì de gèng xiāng.",
        prompt: "这段话主要告诉我们什么？",
        promptPinyin: "Zhè duàn huà zhǔyào gàosu wǒmen shénme?",
        options: [
          "A. 早上不要喝水",
          "B. 怎样保持健康和好睡眠",
          "C. 晚饭应该吃少一点",
          "D. 每天要跑步两小时",
        ],
        answer: "B. 怎样保持健康和好睡眠",
        explanation: "الفقرة توصي بشرب الماء الدافئ صباحاً للصحة والمشي بعد العشاء لنوم أعمق.",
      },
      {
        id: "h3-01-q8",
        number: 8,
        section: "reading",
        subPartLabel: "阅读第三部分 · 细节推理",
        kind: "reading_mcq",
        prompt: "很多年轻人习惯晚上十一点以后才睡觉，第二天早上经常觉得特别累，工作效率也很低。★ 为什么他们白天觉得累？",
        promptPinyin: "Hěn duō niánqīngrén xíguàn wǎnshang shíyī diǎn yǐhòu cái shuìjiào...",
        options: ["A. 吃得太饱", "B. 睡得太晚", "C. 运动太多", "D. 咖啡喝多了"],
        answer: "B. 睡得太晚",
        explanation: "سبب التعب وانخفاض الكفاءة هو النوم متأخراً بعد الحادية عشرة ليلاً (睡得太晚).",
      },
      {
        id: "h3-01-q9",
        number: 9,
        section: "writing",
        subPartLabel: "书写第一部分 · 连词成句 (رتّب الكلمات)",
        kind: "writing_order",
        prompt: "رتّب الكلمات التالية لتكوين جملة صينية صحيحة نحوياً:",
        arabicHint: "التركيب: الفاعل + 把 + المفعول + الفعل + المكمل النتيجي (洗干净了).",
        wordTiles: ["衣服", "妹妹", "把", "洗干净了"],
        answer: "妹妹把衣服洗干净了",
        acceptedAnswers: ["妹妹把衣服洗干净了。", "妹妹把衣服洗干净了"],
        explanation: "ترتيب جملة 把 في HSK 3: 妹妹 (الفاعل) + 把 + 衣服 (المفعول) + 洗干净了 (الفعل والمكمل).",
      },
      {
        id: "h3-01-q10",
        number: 10,
        section: "writing",
        subPartLabel: "书写第一部分 · 连词成句 (رتّب الكلمات)",
        kind: "writing_order",
        prompt: "رتّب الكلمات التالية:",
        arabicHint: "الفاعل + الظرف + الفعل + التكملة: 我一定要学好汉语.",
        wordTiles: ["学好", "一定", "汉语", "我", "要"],
        answer: "我一定要学好汉语",
        acceptedAnswers: ["我一定要学好汉语。", "我一定要学好汉语"],
        explanation: "الترتيب القياسي: 我 (أنا) + 一定 (بالتأكيد) + 要 (سأفعل) + 学好 (أُجيد تعلّم) + 汉语 (الصينية).",
      },
      {
        id: "h3-01-q11",
        number: 11,
        section: "writing",
        subPartLabel: "书写第一部分 · 连词成句 (رتّب الكلمات)",
        kind: "writing_order",
        prompt: "رتّب الكلمات لتكوين جملة مقارنة صحيحة:",
        arabicHint: "استخدم صيغة 比 للمقارنة مع الصفة والزيادة (得多).",
        wordTiles: ["今天", "冷得多", "比昨天", "天气"],
        answer: "今天天气比昨天冷得多",
        acceptedAnswers: ["今天天气比昨天冷得多。", "今天天气比昨天冷得多", "今天的天气比昨天冷得多"],
        explanation: "المقارنة: 今天天气 (طقس اليوم) + 比昨天 (من الأمس) + 冷得多 (أبرد بكثير).",
      },
      {
        id: "h3-01-q12",
        number: 12,
        section: "writing",
        subPartLabel: "书写第二部分 · 根据拼音写汉字 (اكتب الجملة بالرموز)",
        kind: "writing_sentence",
        prompt: "اكتب جملة قصيرة صحيحة تتضمن الكلمتين التاليتين (لا تقل عن 8 رموز):",
        promptPinyin: "jīngcháng (دائماً/كثيراً) · bāngzhù (يساعد)",
        arabicHint: "اكتب بالرموز الصينية فقط، مثال: 朋友经常帮助我学习汉语。",
        keywords: ["经常", "帮助"],
        minCjkChars: 8,
        answer: "他经常帮助同学学习汉语。",
        modelAnswer: "老师和同学经常帮助我，让我的汉语进步得很快。",
        explanation: "التقييم يعتمد على توظيف الكلمتين (经常 و 帮助) في تركيب سليم نحوياً بطول 8 رموز فأكثر.",
      },
    ],
  },

  // ===========================================================================
  // HSK 4 — OFFICIAL REAL FORMAT & DRILL (300 points, 180 pass)
  // ===========================================================================
  {
    id: "hsk4-official-01",
    level: "HSK 4",
    paperCode: "H41001 · 真题模拟卷",
    title: "اختبار HSK 4 الحقيقي الكامل",
    subtitle: "نموذج امتحان كامل للمستوى الرابع (1200 مفردة): حوارات مهنية، ربط جمل منطقي، وكتابة جمل بالصور والكلمات.",
    isOfficialFormat: true,
    durationMinutes: 45,
    maxScore: 300,
    passScore: 180,
    hasWriting: true,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع", zhLabel: "听力", itemCountLabel: "4 فقرات رسمية" },
      { kind: "reading", label: "القراءة", zhLabel: "阅读", itemCountLabel: "5 فقرات رسمية" },
      { kind: "writing", label: "الكتابة", zhLabel: "书写", itemCountLabel: "3 فقرات رسمية" },
    ],
    questions: [
      {
        id: "h4-01-q1",
        number: 1,
        section: "listening",
        subPartLabel: "听力第一部分 · 判断对错",
        kind: "listening_tf",
        audioScript: "虽然这次面试没成功，但别灰心，你把经验总结一下，下次肯定能找到更合适的工作。",
        audioPinyin: "Suīrán zhè cì miànshì méi chénggōng, dàn bié huīxīn, nǐ bǎ jīngyàn zǒngjié yíxià, xià cì kěndìng néng zhǎodào gèng héshì de gōngzuò.",
        prompt: "العبارة: 他应该放弃找工作了。",
        promptPinyin: "Tā yīnggāi fàngqì zhǎo gōngzuò le.",
        options: ["对 (صحيح)", "错 (خطأ)"],
        answer: "错 (خطأ)",
        explanation: "المتحدث يشجعه على عدم اليأس (别灰心) وتلخيص الخبرة للمحاولة التالية، لا الاستسلام.",
      },
      {
        id: "h4-01-q2",
        number: 2,
        section: "listening",
        subPartLabel: "听力第二部分 · 职场对话",
        kind: "listening_mcq",
        audioScript: "男：经理，市场调查报告我已经发到您的邮箱里了，请查收。女：好，我下午开会前会仔细看的，辛苦了。",
        audioPinyin: "Nán: Jīnglǐ, shìchǎng diàochá bàogào wǒ yǐjīng fā dào nín de yóuxiāng lǐ le, qǐng cháshōu. Nǚ: Hǎo, wǒ xiàwǔ kāihuì qián huì zǐxì kàn de, xīnkǔ le.",
        prompt: "女的什么时候看报告？",
        promptPinyin: "Nǚ de shénme shíhou kàn bàogào?",
        options: ["A. 现在马上", "B. 下午开会前", "C. 明天上午", "D. 会议结束以后"],
        answer: "B. 下午开会前",
        explanation: "تذكر المديرة بوضوح: 下午开会前会仔细看的 (ستقرأه بعناية قبل اجتماع العصر).",
      },
      {
        id: "h4-01-q3",
        number: 3,
        section: "listening",
        subPartLabel: "听力第三部分 · 短文理解",
        kind: "listening_mcq",
        audioScript: "很多人在买东西时容易被低价吸引，却忽略了商品的质量。其实，如果一件衣服穿两次就坏了，哪怕价格再便宜，也是浪费钱。",
        audioPinyin: "Hěnduō rén zài mǎi dōngxi shí róngyì bèi dījià xīyǐn, què hūlüè le shāngpǐn de zhìliàng...",
        prompt: "说话人认为买东西时应该注意什么？",
        promptPinyin: "Shuōhuàrén rènwéi mǎi dōngxi shí yīnggāi zhùyì shénme?",
        options: ["A. 只买最贵的", "B. 越便宜越好", "C. 不能忽略质量", "D. 不必去商店"],
        answer: "C. 不能忽略质量",
        explanation: "الفكرة الرئيسة في الفقرة أن تجاهل الجودة (忽略质量) يجعل الشراء الرخيص تبذيراً.",
      },
      {
        id: "h4-01-q4",
        number: 4,
        section: "listening",
        subPartLabel: "听力第三部分 · 习惯与效率",
        kind: "listening_mcq",
        audioScript: "把每天要做的事情按重要程度列一张表，先完成最紧急的任务，这样能大大提高工作效率。",
        audioPinyin: "Bǎ měitiān yào zuò de shìqing àn zhòngyào chéngdù liè yì zhāng biǎo...",
        prompt: "这样做有什么好处？",
        promptPinyin: "Zhèyàng zuò yǒu shénme hǎochu?",
        options: ["A. 减少工作时间", "B. 提高工作效率", "C. 不用再列计划", "D. 可以多休息两天"],
        answer: "B. 提高工作效率",
        explanation: "الترتيب حسب الأولوية يرفع كفاءة العمل بشكل كبير (大大提高工作效率).",
      },
      {
        id: "h4-01-q5",
        number: 5,
        section: "reading",
        subPartLabel: "阅读第一部分 · 选词填空",
        kind: "reading_cloze",
        prompt: "不管工作多忙，他都坚持每天锻炼身体，因此精神状态一直（　　）得很好。",
        promptPinyin: "Bùguǎn gōngzuò duō máng, tā dōu jiānchí měitiān duànliàn shēntǐ, yīncǐ jīngshén zhuàngtài yìzhí ( ) de hěn hǎo.",
        options: ["A. 保持", "B. 保护", "C. 保证", "D. 报道"],
        answer: "A. 保持",
        explanation: "الأفعال المتشابهة بـ 保 من أشهر فخاخ HSK 4: 保持 (يحافظ على حالة/صحة/مستوى)، بينما 保护 يحمي، و保证 يضمن.",
      },
      {
        id: "h4-01-q6",
        number: 6,
        section: "reading",
        subPartLabel: "阅读第一部分 · 选词填空",
        kind: "reading_cloze",
        prompt: "随着科技的发展，人们的交流方式发生了（　　）的变化。",
        promptPinyin: "Suízhe kējì de fāzhǎn, rénmen de jiāoliú fāngshì fāshēng le ( ) de biànhuà.",
        options: ["A. 巨大", "B. 紧张", "C. 严格", "D. 复杂"],
        answer: "A. 巨大",
        explanation: "التلازم الرسمي المعتمد هو: 发生巨大的变化 (شهدت تغيراً هائلاً).",
      },
      {
        id: "h4-01-q7",
        number: 7,
        section: "reading",
        subPartLabel: "阅读第二部分 · 句子排列 (A/B/C)",
        kind: "reading_mcq",
        prompt: "اختر الترتيب المنطقي الصحيح للجمل الثلاث:\nA. 因此，在发言前整理好思路非常必要\nB. 如果表达不够清楚，别人就很难理解你的想法\nC. 有效沟通不仅需要耐心倾听，更需要有条理地表达",
        promptPinyin: "Yǒuxiào gōutōng bùjǐn xūyào nàixīn qīngtīng...",
        options: ["A. C - B - A", "B. A - B - C", "C. B - C - A", "D. C - A - B"],
        answer: "A. C - B - A",
        explanation: "تبدأ C بتعريف التواصل الفعال، ثم توضح B نتيجة عدم وضوح التعبير، وتختم A بـ 因此 (ولذلك يلزم ترتيب الأفكار).",
      },
      {
        id: "h4-01-q8",
        number: 8,
        section: "reading",
        subPartLabel: "阅读第三部分 · 阅读理解",
        kind: "reading_mcq",
        passageTitle: "阅读态度题",
        passageText: "心理学研究发现，人在心情愉快时，大脑处理信息的速度会加快，创造力也会增强。相反，如果长期处于焦虑和压力之下，即使睡足八小时，依然会感到精力不足。",
        prompt: "根据这段话，长期压力会导致什么结果？",
        promptPinyin: "Gēnjù zhè duàn huà, chángqī yālì huì dǎozhì shénme jiéguǒ?",
        options: [
          "A. 记忆力立刻提高",
          "B. 睡眠时间自然增加",
          "C. 即使睡够八小时仍感疲劳",
          "D. 创造力迅速增强",
        ],
        answer: "C. 即使睡够八小时仍感疲劳",
        explanation: "النص يصرح: 即使睡足八小时，依然会感到精力不足.",
      },
      {
        id: "h4-01-q9",
        number: 9,
        section: "reading",
        subPartLabel: "阅读第三部分 · 词义推断",
        kind: "reading_mcq",
        prompt: "遇到分歧时，如果双方只顾着指责对方，问题永远得不到解决；只有学会换位思考，才能找到双方都能接受的折中方案。★ 「换位思考」最可能的意思是：",
        options: [
          "A. 马上改变座位",
          "B. 站在对方的角度看问题",
          "C. 拒绝跟任何人合作",
          "D. 坚持自己的所有意见",
        ],
        answer: "B. 站在对方的角度看问题",
        explanation: "换位思考 تعبير شائع في HSK 4–5 ويعني وضع النفس مكان الطرف الآخر والنظر من زاويته.",
      },
      {
        id: "h4-01-q10",
        number: 10,
        section: "writing",
        subPartLabel: "书写第一部分 · 连词成句",
        kind: "writing_order",
        prompt: "رتّب الكلمات لتكوين جملة رسمية صحيحة:",
        arabicHint: "الفاعل + 被 + مسبب الفعل + الفعل + المكمل (مبني للمجهول).",
        wordTiles: ["按时", "全部", "了", "完成", "任务", "都", "大家"],
        answer: "任务全部都被大家按时完成了",
        acceptedAnswers: [
          "任务全部都被大家按时完成了",
          "任务全部都被大家按时完成了。",
          "大家都按时把任务全部完成了",
          "任务都被大家按时全部完成了",
        ],
        explanation: "في جملة المبني للمجهول 被: 任务全部都被大家按时完成了 (أُنجزت المهام كلها في موعدها من قِبل الجميع).",
      },
      {
        id: "h4-01-q11",
        number: 11,
        section: "writing",
        subPartLabel: "书写第一部分 · 连词成句",
        kind: "writing_order",
        prompt: "رتّب الكلمات لتكوين جملة صحيحة:",
        arabicHint: "الفاعل + 对 + الموضوع + الموصوف (非常感兴趣).",
        wordTiles: ["非常", "感兴趣", "中国文化", "留学生", "对", "这名"],
        answer: "这名留学生对中国文化非常感兴趣",
        acceptedAnswers: ["这名留学生对中国文化非常感兴趣。", "这名留学生对中国文化非常感兴趣"],
        explanation: "الصيغة القياسية: 这名留学生 + 对 + 中国文化 + 非常感兴趣.",
      },
      {
        id: "h4-01-q12",
        number: 12,
        section: "writing",
        subPartLabel: "书写第二部分 · 根据关键词造句",
        kind: "writing_sentence",
        prompt: "اكتب جملة تامة بالصينية باستخدام الكلمة المستهدفة: 经验 (jīngyàn — خبرة عملية) على ألا تقل عن 12 رمزاً:",
        arabicHint: "يمكنك توظيف: 积累经验 أو 丰富的工作经验.",
        keywords: ["经验"],
        minCjkChars: 12,
        answer: "在公司实习期间，他积累了丰富的工作经验。",
        modelAnswer: "通过参与这个国际项目，我不仅提高了沟通能力，而且积累了宝贵的实践经验。",
        explanation: "يُشترط صحة التركيب وتلازم 经验 مع أفعال مثل 积累 أو 丰富.",
      },
    ],
  },

  // ===========================================================================
  // HSK 5 — OFFICIAL REAL FORMAT (300 points: 听力 + 阅读 + 书写80字短文, 180 pass)
  // ===========================================================================
  {
    id: "hsk5-official-01",
    level: "HSK 5",
    paperCode: "H51001 · 真题模拟卷",
    title: "اختبار HSK 5 الحقيقي المتقدم",
    subtitle: "محاكاة كاملة للمستوى الخامس (2500 مفردة): مقابلات وتقارير اقتصادية، ملء الفراغات، ومقالة الـ 80 رمزاً الرسمية.",
    isOfficialFormat: true,
    durationMinutes: 50,
    maxScore: 300,
    passScore: 180,
    hasWriting: true,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع", zhLabel: "听力", itemCountLabel: "4 فقرات" },
      { kind: "reading", label: "القراءة", zhLabel: "阅读", itemCountLabel: "5 فقرات" },
      { kind: "writing", label: "الكتابة", zhLabel: "书写", itemCountLabel: "3 مهام (منها مقالة 80 رمزاً)" },
    ],
    questions: [
      {
        id: "h5-01-q1",
        number: 1,
        section: "listening",
        subPartLabel: "听力第一部分 · 推断隐含态度",
        kind: "listening_mcq",
        audioScript: "女：这份策划案你修改了三遍，总经理这回总该满意了吧？男：别提了，刚刚开会他又提出几个新要求，说方案还缺乏一点创意。",
        audioPinyin: "Nǚ: Zhè fèn cèhuà'àn nǐ xiūgǎi le sānbiàn...",
        prompt: "总经理对这份策划案是什么态度？",
        options: ["A. 非常满意", "B. 认为仍需改进", "C. 决定立刻执行", "D. 根本没时间看"],
        answer: "B. 认为仍需改进",
        explanation: "طرح المدير طلبات جديدة وقال إن الخطة تفتقر إلى الإبداع (缺乏一点创意)، أي يرى حاجتها للتطوير.",
      },
      {
        id: "h5-01-q2",
        number: 2,
        section: "listening",
        subPartLabel: "听力第二部分 · 访谈与数据",
        kind: "listening_mcq",
        audioScript: "随着移动支付和电子阅读的普及，传统纸质书店的经营面临不小的挑战。不过，近两年许多城市出现了将咖啡馆、文化讲座与图书销售结合起来的复合型书店，反而吸引了大批年轻读者重新走近实体书店。",
        prompt: "复合型书店是如何吸引年轻读者的？",
        options: [
          "A. 免费赠送全部图书",
          "B. 禁止使用手机支付",
          "C. 融合咖啡、讲座与售书体验",
          "D. 只卖考试辅导材料",
        ],
        answer: "C. 融合咖啡、讲座与售书体验",
        explanation: "الفقرة توضح أن المكتبات المدمجة جمعت بين المقهى والمحاضرات الثقافية وبيع الكتب.",
      },
      {
        id: "h5-01-q3",
        number: 3,
        section: "listening",
        subPartLabel: "听力第二部分 · 科普段落",
        kind: "listening_mcq",
        audioScript: "心理学家指出，人们在面对过多选择时，反而更容易产生犹豫和焦虑，这种现象被称为“选择过载”。因此，适度减少选项，往往能让人做出更令自己满意的决定。",
        prompt: "“选择过载”容易带来什么后果？",
        options: ["A. 提高购物速度", "B. 使人犹豫和焦虑", "C. 节省大量资金", "D. 增强记忆力"],
        answer: "B. 使人犹豫和焦虑",
        explanation: "كثرة الخيارات تسبب التردد والقلق (犹豫和焦虑).",
      },
      {
        id: "h5-01-q4",
        number: 4,
        section: "listening",
        subPartLabel: "听力第二部分 · 社会观察",
        kind: "listening_mcq",
        audioScript: "在高速发展的现代社会，终身学习不再是一句口号，而是职场人士保持竞争力的必然选择。无论处于哪个年龄阶段，保持对新事物的好奇心都至关重要。",
        prompt: "这段话主要强调什么？",
        options: [
          "A. 毕业后不再需要学习",
          "B. 终身学习对保持竞争力很关键",
          "C. 年龄越大越不适合学习",
          "D. 好奇心会分散工作注意力",
        ],
        answer: "B. 终身学习对保持竞争力很关键",
        explanation: "التعلم مدى الحياة (终身学习) خيار حتمي للحفاظ على القدرة التنافسية (竞争力).",
      },
      {
        id: "h5-01-q5",
        number: 5,
        section: "reading",
        subPartLabel: "阅读第一部分 · 完形填空",
        kind: "reading_cloze",
        prompt: "面对突如其来的危机，团队成员没有互相埋怨，而是齐心协力地（　　）了难关。",
        options: ["A. 度过", "B. 经过", "C. 穿过", "D. 通过"],
        answer: "A. 度过",
        explanation: "المتلازم الثابت مع 难关 (أزمة/عقبة) أو 危机 أو فترة زمنية صعبة هو 度过 (يجتاز/يتخطى).",
      },
      {
        id: "h5-01-q6",
        number: 6,
        section: "reading",
        subPartLabel: "阅读第一部分 · 语境近义词",
        kind: "reading_cloze",
        prompt: "客观地分析问题，有助于我们（　　）盲目跟风带来的风险。",
        options: ["A. 避免", "B. 防止", "C. 阻止", "D. 拒绝"],
        answer: "A. 避免",
        explanation: "مع 风险 (المخاطر) والأخطاء غير المقصودة يُستخدم الفعل 避免 (يتجنب / يتفادى).",
      },
      {
        id: "h5-01-q7",
        number: 7,
        section: "reading",
        subPartLabel: "阅读第二部分 · 段落主旨匹配",
        kind: "reading_mcq",
        passageTitle: "阅读判断",
        passageText: "“慢生活”并不意味着懒惰或逃避责任，而是提醒我们在忙碌之余懂得停下脚步，关注内心真正的感受与生活的品质。只有张弛有度，才能走得更长远。",
        prompt: "下列哪一项符合这段话对“慢生活”的理解？",
        options: [
          "A. 完全放弃工作去旅游",
          "B. 一种懒惰和逃避责任的态度",
          "C. 懂得在忙碌中调节节奏、注重生活质量",
          "D. 做任何事情都必须放慢速度",
        ],
        answer: "C. 懂得在忙碌中调节节奏、注重生活质量",
        explanation: "التوازن بين الجد والراحة (张弛有度) والاهتمام بجودة الحياة هو المعنى المقصود.",
      },
      {
        id: "h5-01-q8",
        number: 8,
        section: "reading",
        subPartLabel: "阅读第三部分 · 深度长文理解",
        kind: "reading_mcq",
        passageTitle: "城市绿地与微气候",
        passageText: "近年来，越来越多的大城市开始推行“口袋公园”建设，即利用街头巷尾的边角地和闲置空地，建设规模较小却功能齐全的绿色空间。虽然面积有限，但这些星罗棋布的小公园不仅能有效缓解城市热岛效应，还为周边居民提供了日常休憩和邻里交流的场所，让城市空间变得更加宜居而有温度。",
        prompt: "关于“口袋公园”，文中没有提到哪一点？",
        options: [
          "A. 建在城市的边角空地",
          "B. 能缓解城市热岛效应",
          "C. 为居民提供交流场所",
          "D. 需要收取高额门票费用",
        ],
        answer: "D. 需要收取高额门票费用",
        explanation: "النص لم يذكر إطلاقاً فرض رسوم تذاكر باهظة؛ كل الخيارات الثلاثة الأولى واردة حرفياً.",
      },
      {
        id: "h5-01-q9",
        number: 9,
        section: "reading",
        subPartLabel: "阅读第三部分 · 推理题",
        kind: "reading_mcq",
        prompt: "一位哲学家曾说：“真正限制我们的，往往不是能力的不足，而是过早给自己设下的心理边界。” ★ 这句话想表达什么意思？",
        options: [
          "A. 人的能力是完全有限且无法提升的",
          "B. 自我设限比能力不足更容易阻碍成长",
          "C. 心理边界能保护人不犯任何错误",
          "D. 哲学家认为不需要努力提升能力",
        ],
        answer: "B. 自我设限比能力不足更容易阻碍成长",
        explanation: "العقبة الأكبر هي وضع حدود نفسية مبكرة (过早给自己设下的心理边界) قبل اختبار القدرة الحقيقية.",
      },
      {
        id: "h5-01-q10",
        number: 10,
        section: "writing",
        subPartLabel: "书写第一部分 · 连词成句",
        kind: "writing_order",
        prompt: "رتّب الكلمات لتكوين جملة فصيحة بمستوى HSK 5:",
        wordTiles: ["对环境", "越来越重视", "保护", "人们", "了"],
        answer: "人们对环境保护越来越重视了",
        acceptedAnswers: ["人们对环境保护越来越重视了。", "人们对环境保护越来越重视了", "人们越来越重视对环境的保护了"],
        explanation: "التركيب: 人们 + 对环境保护 + 越来越重视了 (ازداد اهتمام الناس بحماية البيئة).",
      },
      {
        id: "h5-01-q11",
        number: 11,
        section: "writing",
        subPartLabel: "书写第二部分 · 80字命题短文 (المهمة 1: خمس كلمات)",
        kind: "writing_essay",
        prompt: "اكتب فقرة مترابطة بالصينية (حوالي 60–90 رمزاً) توظّف فيها هذه الكلمات الخمس الرسمية:\n趋势 · 效率 · 坚持 · 沟通 · 进步",
        arabicHint: "الموضوع: تطوير أسلوب العمل أو الدراسة الحديثة.",
        keywords: ["趋势", "效率", "坚持", "沟通", "进步"],
        minCjkChars: 55,
        answer: "在信息化时代，远程协作已经成为不可忽视的发展趋势。为了提高工作效率，团队成员之间不仅需要保持坦诚而高效的沟通，还必须学会合理安排时间。只要大家坚持每天总结经验并不断学习新技能，个人能力和整个团队都能取得明显的进步。",
        modelAnswer: "在信息化时代，远程协作已经成为不可忽视的发展趋势。为了提高工作效率，团队成员之间不仅需要保持坦诚而高效的沟通，还必须学会合理安排时间。只要大家坚持每天总结经验并不断学习新技能，个人能力和整个团队都能取得明显的进步。",
        explanation: "معيار HSK 5: دمج الكلمات الخمس طبيعياً ضمن سياق منطقي سليم النحو وبلا حشو، مع استخدام أدوات ربط (为了 / 不仅…还 / 只要).",
      },
      {
        id: "h5-01-q12",
        number: 12,
        section: "writing",
        subPartLabel: "书写第二部分 · 主题论述短文 (المهمة 2)",
        kind: "writing_essay",
        prompt: "اكتب فقرة صينية مختصرة (50 رمزاً فأكثر) تعبّر فيها عن رأيك في: «أهمية القراءة العميقة في عصر المقاطع القصيرة» مستخدماً مفردات مثل 阅读 / 思考 / 知识.",
        keywords: ["阅读", "思考"],
        minCjkChars: 45,
        answer: "虽然短视频能让我们快速获取信息，但深度阅读依然不可替代。静下心来阅读一本好书，不仅能帮我们积累系统的知识，还能培养独立思考的能力，使内心变得更充实。",
        modelAnswer: "虽然短视频能让我们快速获取信息，但深度阅读依然不可替代。静下心来阅读一本好书，不仅能帮我们积累系统的知识，还能培养独立思考的能力，使内心变得更充实。",
        explanation: "اختبار HSK 5 يقيّم وضوح الموقف الفكري واستخدام التراكيب السببية والموازنة.",
      },
    ],
  },

  // ===========================================================================
  // HSK 6 — OFFICIAL REAL FORMAT (300 points: 含病句判断 + 千字文缩写, 180 pass)
  // ===========================================================================
  {
    id: "hsk6-official-01",
    level: "HSK 6",
    paperCode: "H61001 · 真题模拟卷",
    title: "اختبار HSK 6 الحقيقي الأكاديمي",
    subtitle: "محاكاة كاملة لأصعب أقسام المستوى السادس (5000 مفردة): استماع المحاضرات، صيد الجملة المعيبة نحوياً (病句)، وتلخيص القصة (缩写).",
    isOfficialFormat: true,
    durationMinutes: 55,
    maxScore: 300,
    passScore: 180,
    hasWriting: true,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع", zhLabel: "听力", itemCountLabel: "4 فقرات" },
      { kind: "reading", label: "القراءة + 病句", zhLabel: "阅读", itemCountLabel: "5 فقرات (بها رصد الجمل المعيبة)" },
      { kind: "writing", label: "الكتابة + 缩写", zhLabel: "书写", itemCountLabel: "3 مهام (منها التلخيص الرسمي)" },
    ],
    questions: [
      {
        id: "h6-01-q1",
        number: 1,
        section: "listening",
        subPartLabel: "听力第一部分 · 语义概括与转折",
        kind: "listening_mcq",
        audioScript: "在科研领域，失败往往并非终点，而是修正假设的起点。许多看似偶然的重大突破，背后都凝聚着研究团队数年甚至数十年的反复试验与不懈坚持。",
        prompt: "这段话主要说明了什么？",
        options: [
          "A. 重大科研突破完全靠运气",
          "B. 科研失败通常意味着研究终止",
          "C. 科研突破离不开长期积累与面对失败的勇气",
          "D. 假设一旦确立就不应该轻易修改",
        ],
        answer: "C. 科研突破离不开长期积累与面对失败的勇气",
        explanation: "تحذر الفقرة من الظن بأن الاكتشاف مصادفة محضة، وتثبت أنه ثمرة تجارب متكررة وصبر طويل.",
      },
      {
        id: "h6-01-q2",
        number: 2,
        section: "listening",
        subPartLabel: "听力第二部分 · 学术访谈",
        kind: "listening_mcq",
        audioScript: "记者：您在修复古籍时，最困难的环节是什么？专家：最难的不是修补破损的纸张本身，而是要在不破坏原有墨迹和历史痕迹的前提下，尽可能恢复文献的可读性，这要求我们始终保持“修旧如旧”的敬畏心态。",
        prompt: "根据专家的观点，古籍修复最关键的原则是什么？",
        options: [
          "A. 用现代纸张全部重新印刷",
          "B. 保留原貌与历史痕迹的前提下修复",
          "C. 把所有旧墨迹清洗掉",
          "D. 追求最快速度完成修补",
        ],
        answer: "B. 保留原貌与历史痕迹的前提下修复",
        explanation: "العبارة المفتاحية هي 修旧如旧 (ترميم القديم كما كان) وعدم إتلاف الحبر والأثر التاريخي.",
      },
      {
        id: "h6-01-q3",
        number: 3,
        section: "listening",
        subPartLabel: "听力第三部分 · 经济评论",
        kind: "listening_mcq",
        audioScript: "共享经济在早期确实盘活了大量闲置资源，提高了社会配置效率；然而，当资本过度涌入并陷入无序扩张时，重复建设和资源浪费也随之而来，因此精细化治理显得尤为迫切。",
        prompt: "说话人对当前共享经济的看法是：",
        options: [
          "A. 应当彻底禁止所有共享模式",
          "B. 既肯定其初期价值，也指出需要精细化治理",
          "C. 认为资本越多越不会产生浪费",
          "D. 觉得闲置资源已经完全消耗完毕",
        ],
        answer: "B. 既肯定其初期价值，也指出需要精细化治理",
        explanation: "التركيب 转折 مع 然而 يعرض الوجهين: نفع في التأسيس + ضرورة الحوكمة الدقيقة لاحقاً.",
      },
      {
        id: "h6-01-q4",
        number: 4,
        section: "listening",
        subPartLabel: "听力第三部分 · 文化演进",
        kind: "listening_mcq",
        audioScript: "语言从来不是静止不变的化石，它随着时代变迁不断吸收新词汇、淘汰旧表达，并在跨文化交流中展现出惊人的包容力与生命力。",
        prompt: "这段话把语言比作什么之外的活体？核心观点是：",
        options: [
          "A. 语言应该拒绝外来词",
          "B. 语言随时代演进并具有生命力",
          "C. 古汉语比现代汉语更实用",
          "D. 跨文化交流会消灭方言",
        ],
        answer: "B. 语言随时代演进并具有生命力",
        explanation: "ليست اللغة أحفورة جامدة (静止不变的化石) بل كائن يتجدد ويستوعب الجديد.",
      },
      {
        id: "h6-01-q5",
        number: 5,
        section: "reading",
        subPartLabel: "阅读第一部分 · 找出病句 (اكتشف الجملة التي فيها خطأ نحوي)",
        kind: "reading_sick_sentence",
        prompt: "اختر الجملة الواحدة التي تحتوي على خطأ نحوي أو دلالي (病句):",
        options: [
          "A. 这部纪录片生动地展现了丝绸之路沿线的风土人情。",
          "B. 通过这次实地调研，使我对农村电商的发展有了更深的认识。",
          "C. 尽管面临诸多不确定因素，该公司依然按计划推进研发。",
          "D. 如何平衡经济发展与生态保护，是当前亟待解决的课题。",
        ],
        answer: "B. 通过这次实地调研，使我对农村电商的发展有了更深的认识。",
        explanation: "أشهر فخ في HSK 6: اجتماع حرف الجر 通过… في البداية مع الفعل السببي 使… يحذف الفاعل من الجملة (成分残缺/缺主语)! الصواب حذف 通过 أو حذف 使.",
      },
      {
        id: "h6-01-q6",
        number: 6,
        section: "reading",
        subPartLabel: "阅读第一部分 · 找出病句 (اكتشف الجملة المعيبة)",
        kind: "reading_sick_sentence",
        prompt: "أي الجمل التالية تحتوي على خطأ تناقض منطقي أو نحوي (病句)؟",
        options: [
          "A. 他能否在激烈的竞争中脱颖而出，关键在于自身是否具备核心能力。",
          "B. 这家老字号茶馆不仅保留了传统工艺，还推出了符合年轻人审美的包装。",
          "C. 为了防止类似安全事故不再发生，工厂全面升级了检测系统。",
          "D. 经过专家组的反复论证，这项交通改造方案终于获得了批准。",
        ],
        answer: "C. 为了防止类似安全事故不再发生，工厂全面升级了检测系统。",
        explanation: "فخ النفي المزدوج (否定不当) الكلاسيكي في HSK 6: 防止 (لمنع) تعني النفي أصلاً، وعند إضافة 不再 يصبح المعنى العكسي (لمنع عدم حدوث الحادث)! الصواب حذف 不.",
      },
      {
        id: "h6-01-q7",
        number: 7,
        section: "reading",
        subPartLabel: "阅读第二部分 · 选词填空（四空连选）",
        kind: "reading_cloze",
        prompt: "在面对复杂局势时，只有保持战略定力，不被短期波动所____，才能在风浪中____航向，实现长远发展。",
        options: [
          "A. 干扰 / 把握",
          "B. 反对 / 抓住",
          "C. 打击 / 拿走",
          "D. 启发 / 控制",
        ],
        answer: "A. 干扰 / 把握",
        explanation: "المتلازمات الأدبية الراقية في HSK 6: 被波动所干扰 (لا يُشتَّت بالتقلبات) و把握航向 (يضبط البوصلة/الاتجاه).",
      },
      {
        id: "h6-01-q8",
        number: 8,
        section: "reading",
        subPartLabel: "阅读第三部分 · 长文选句填空",
        kind: "reading_mcq",
        passageTitle: "阅读推论",
        passageText: "现代医学与传统营养学逐渐形成共识：所谓“健康饮食”，从来不是机械地计算卡路里或盲目追捧单一“超级食物”，而在于保持膳食结构的多样性与规律性，并根据个体体质与季节变化作出动态调整。",
        prompt: "作者为什么反对盲目追捧单一“超级食物”？",
        options: [
          "A. 因为这类食物价格太便宜",
          "B. 因为健康饮食重在结构多样、规律及因人制宜",
          "C. 因为卡路里不需要任何关注",
          "D. 因为季节变化不会影响人体需要",
        ],
        answer: "B. 因为健康饮食重在结构多样、规律及因人制宜",
        explanation: "النهي عن الهوس بطعام واحد سببه أن الصحة تعتمد على التنوع والانتظام والملاءمة الفردية والموسمية.",
      },
      {
        id: "h6-01-q9",
        number: 9,
        section: "reading",
        subPartLabel: "阅读第四部分 · 学术篇章解析",
        kind: "reading_mcq",
        passageTitle: "工匠精神的当代价值",
        passageText: "在工业自动化高度发达的今天，有人质疑手工时代的“工匠精神”是否已经过时。然而，在精密芯片制造、航空航天装配乃至数字产品设计中，决定产品最终水准的，恰恰是那种对毫厘之差近乎苛刻的追求。自动化解决的是规模与速度，而工匠精神守住的则是品质的底线与创新的灵魂。",
        prompt: "文章如何定位自动化与“工匠精神”的关系？",
        options: [
          "A. 自动化已经完全淘汰了工匠精神",
          "B. 两者各自承担规模效率与品质灵魂，互为支撑",
          "C. 工匠精神只适用于传统手工陶器",
          "D. 数字产品设计不需要追求细节精度",
        ],
        answer: "B. 两者各自承担规模效率与品质灵魂，互为支撑",
        explanation: "الأتمتة تحقق الحجم والسرعة، وروح الحرفي تحفظ سقف الجودة وروح الابتكار في أدق الصناعات.",
      },
      {
        id: "h6-01-q10",
        number: 10,
        section: "writing",
        subPartLabel: "书写 · 千字文缩写训练 (تلخيص نص HSK 6 الرسمي)",
        kind: "writing_precis",
        passageTitle: "اقرأ النص التالي ثم لخّصه بإيجاز موضوعي بالصينية دون إضافة رأيك الشخصي:",
        passageText: "年轻的画师林远一直渴望成名，却总觉得自己的作品缺乏灵气。他听闻深山里住着一位隐居的老画家，便带上画卷前去求教。老画家看后没有急着点评，而是请林远在山里住下，每天只做一件事：清晨去竹林听风声，黄昏到溪边看水波，不许动笔。头半个月，林远心浮气躁，觉得是在浪费时间。一个月后，他渐渐静下心来，注意到风吹竹叶时每片叶子的细微颤动，以及光线在水面上千变万化的倒影。临走前，老画家终于让他作画。林远笔落纸面，不再刻意模仿名家技法，反而自然生动，令自己都大吃一惊。老画家笑着说：“以前你眼里只有画框和名利，心里自然装不下山水；当你真正看进生活里，笔下才会有生气。”",
        prompt: "لخّص القصة أعلاه باللغة الصينية (50–120 رمزاً) مع الحفاظ على الخط السردي بضمير الغائب كما يشترط HSK 6:",
        arabicHint: "قواعد التلخيص في HSK 6: لا تكتب رأيك الشخصي (لا تقل 我认为)، ركّز على الشخصيات والأحداث والتحول والنتيجة النهائية.",
        keywords: ["林远", "老画家"],
        minCjkChars: 50,
        answer: "画师林远渴望成名却苦于作品缺乏灵气，于是进山向隐居的老画家求教。老画家未急于指点，而是让他住下，每天只管观察竹林与溪水，一个月内不许作画。林远从最初焦躁逐渐静心体会自然细节。最终重新动笔时，他的画作不再刻意模仿，显得自然生动。老画家指出，唯有放下功利、真正观察生活，作品才能拥有生气。",
        modelAnswer: "画师林远渴望成名却苦于作品缺乏灵气，于是进山向隐居的老画家求教。老画家未急于指点，而是让他住下，每天只管观察竹林与溪水，一个月内不许作画。林远从最初焦躁逐渐静心体会自然细节。最终重新动笔时，他的画作不再刻意模仿，显得自然生动。老画家指出，唯有放下功利、真正观察生活，作品才能拥有生气。",
        explanation: "النموذج يجسد شروط 缩写 في HSK 6: سرد موضوعي بضمير الغائب + تسلسل الأسباب والتحول النفسي + استخلاص العبرة دون تعليق شخصي.",
      },
      {
        id: "h6-01-q11",
        number: 11,
        section: "writing",
        subPartLabel: "书写 · 病句改写实践",
        kind: "writing_sentence",
        prompt: "أعد كتابة الجملة الخاطئة التالية بشكل نحوي صحيح بالصينية:\nالجملة المعيبة: «经过大家的共同努力，使这项工程提前一个月完工了。»",
        arabicHint: "تخلّص من تعارض 经过 مع 使 بحيث يبقى للفاعل وجود في الجملة.",
        keywords: ["努力", "工程", "完工"],
        minCjkChars: 14,
        answer: "经过大家的共同努力，这项工程提前一个月完工了。",
        modelAnswer: "经过大家的共同努力，这项工程提前一个月完工了。",
        explanation: "الصواب حذف 使 لتصبح 这项工程 الفاعل الحقيقي للفعل 完工了.",
      },
    ],
  },

  // ===========================================================================
  // HSK 7–9 (HSK 3.0 ADVANCED BANDS) — 300 points, Bands 7/8/9 classification
  // ===========================================================================
  {
    id: "hsk79-official-01",
    level: "HSK 7–9",
    paperCode: "H91001 · HSK 3.0 高等真题卷",
    title: "اختبار HSK 7–9 (المعيار الجديد 3.0)",
    subtitle: "نموذج المستوى الأعلى الموحد للمترجمين والباحثين: بلاغة، تعابير أربعينية 成语، تحليل خطاب رسمي، ومقالة حجاجية.",
    isOfficialFormat: true,
    durationMinutes: 60,
    maxScore: 300,
    passScore: 180,
    hasWriting: true,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع المتقدم", zhLabel: "听力", itemCountLabel: "3 فقرات" },
      { kind: "reading", label: "القراءة النقدية", zhLabel: "阅读", itemCountLabel: "4 فقرات" },
      { kind: "writing", label: "الكتابة والترجمة", zhLabel: "写作与翻译", itemCountLabel: "3 مهام متقدمة" },
    ],
    questions: [
      {
        id: "h79-01-q1",
        number: 1,
        section: "listening",
        subPartLabel: "高等听力 · 学术报告与隐喻辨析",
        kind: "listening_mcq",
        audioScript: "主讲人：在跨国企业治理中，制度设计固然如同建筑的钢筋骨架，但若缺乏互信与容错机制所营造的文化软环境，再严密的条文最终也可能流于形式，甚至引发“破窗效应”般的执行滑坡。",
        prompt: "主讲人用“钢筋骨架”与“软环境”作比喻，意在强调什么？",
        options: [
          "A. 制度条文可以完全取代企业文化",
          "B. 刚性制度必须与柔性信任文化相辅相成",
          "C. 容错机制会导致规则全面失效",
          "D. 跨国企业不需要建立书面规则",
        ],
        answer: "B. 刚性制度必须与柔性信任文化相辅相成",
        explanation: "الجمع بين البنية الصلبة (الأنظمة) والبيئة الناعمة (الثقة وتقبل الخطأ) هو جوهر الأطروحة، وإلا تآكلت الأنظمة شكلياً.",
      },
      {
        id: "h79-01-q2",
        number: 2,
        section: "listening",
        subPartLabel: "高等听力 · 辩论与立场识别",
        kind: "listening_mcq",
        audioScript: "嘉宾：有人主张为了追求算法推荐的极致效率，应当全面接管用户的阅读入口；但我认为，一旦信息茧房固化，社会公共讨论的共识基础就会被悄然侵蚀，效率绝不能以牺牲认知多样性为代价。",
        prompt: "嘉宾反对算法全面接管阅读入口的核心论据是：",
        options: [
          "A. 算法技术计算成本太高",
          "B. 会固化信息茧房并削弱公共共识与认知多样性",
          "C. 年轻人更喜欢阅读纸质报纸",
          "D. 推荐效率根本无法提升",
        ],
        answer: "B. 会固化信息茧房并削弱公共共识与认知多样性",
        explanation: "المصطلحان 信息茧房 (شرنقة المعلومات) و认知多样性 (التنوع المعرفي) يحددان الموقف النقدي للضيف.",
      },
      {
        id: "h79-01-q3",
        number: 3,
        section: "listening",
        subPartLabel: "高等听力 · 古今语义转化",
        kind: "listening_mcq",
        audioScript: "教授：古代典籍常言“和而不同”，在当代全球治理语境下，它并非倡导消除文化差异的同质化，而是强调在承认多元文明各具价值的基础上，寻求求同存异的协同路径。",
        prompt: "教授如何诠释“和而不同”在当代的价值？",
        options: [
          "A. 各国必须采取完全相同的制度",
          "B. 尊重差异并寻求协同共处的路径",
          "C. 拒绝一切国际文化对话",
          "D. 只适用于古代历史研究",
        ],
        answer: "B. 尊重差异并寻求协同共处的路径",
        explanation: "المعنى الدقيق لـ 求同存异 و和而不同 هو الانسجام والتعاون مع بقاء التنوع الثقافي.",
      },
      {
        id: "h79-01-q4",
        number: 4,
        section: "reading",
        subPartLabel: "高等阅读 · 成语精准辨析",
        kind: "reading_cloze",
        prompt: "面对历史遗留的复杂边界争端，双方代表摒弃零和思维，经过数轮____的磋商，终于达成了兼具建设性与可操作性的框架协议。",
        options: [
          "A. 坦诚相待 / 锲而不舍",
          "B. 夸夸其谈 / 敷衍了事",
          "C. 妄自菲薄 / 半途而废",
          "D. 异想天开 / 照本宣科",
        ],
        answer: "A. 坦诚相待 / 锲而不舍",
        explanation: "تتطلب المفاوضات الناجحة الصراحة المتبادلة (坦诚相待) والمثابرة بلا كلل (锲而不舍)، بخلاف بقية التعابير السلبية.",
      },
      {
        id: "h79-01-q5",
        number: 5,
        section: "reading",
        subPartLabel: "高等阅读 · 语义微差与语法诊断",
        kind: "reading_sick_sentence",
        prompt: "请选出存在语病（逻辑不当或搭配有误）的一项：",
        options: [
          "A. 数字化转型并非单纯的技术升级，而是一场涉及组织架构重构的系统工程。",
          "B. 该流域生态修复工程能否如期见效，取决于上下游多部门协调机制的落实。",
          "C. 这位学者在报告中不仅梳理了千年来的文献脉络，而且提出了极富洞见的理论框架。",
          "D. 近年来，城市公共交通覆盖率提高了近三倍多，极大便利了市民通勤。",
        ],
        answer: "D. 近年来，城市公共交通覆盖率提高了近三倍多，极大便利了市民通勤。",
        explanation: "خطأ أسلوبي دقيق في HSK 7–9: لا يجتمع التقريب بالأدنى 近 (قرابة) مع الزيادة 多 (أكثر من) في عبارة واحدة (近三倍多)!",
      },
      {
        id: "h79-01-q6",
        number: 6,
        section: "reading",
        subPartLabel: "高等阅读 · 文献与政策综合分析",
        kind: "reading_mcq",
        passageTitle: "能源转型中的协同困境",
        passageText: "清洁能源装机容量近年来呈爆发式增长，然而部分地区却出现“弃风弃光”现象。究其原因，发电端扩建速度快于电网消纳与储能配套建设，加之跨省电力调度机制尚未完全理顺，致使部分绿色电力无法高效并网。可见，推进能源革命切忌单兵突进，必须坚持“源网荷储”一体协同。",
        prompt: "文中提出“源网荷储”一体协同，主要针对什么矛盾？",
        options: [
          "A. 能源矿产完全枯竭",
          "B. 装机扩容超前而电网消纳、储能与调度滞后的结构性失衡",
          "C. 民众拒绝使用清洁电力",
          "D. 太阳能设备价格过高",
        ],
        answer: "B. 装机扩容超前而电网消纳、储能与调度滞后的结构性失衡",
        explanation: "المشكلة هي عدم تزامن التوليد مع سعة الشبكة والتخزين والتوزيع بين المقاطعات.",
      },
      {
        id: "h79-01-q7",
        number: 7,
        section: "reading",
        subPartLabel: "高等阅读 · 隐含逻辑推论",
        kind: "reading_mcq",
        prompt: "“善弈者谋势，不善弈者谋子。” 若将此古训引入企业长期研发战略，最贴切的推论是：",
        options: [
          "A. 应当专注眼前单个季度的短期利润波动",
          "B. 应着眼行业生态与长期格局，而非拘泥局部得失",
          "C. 研发不需要任何具体执行步骤",
          "D. 下棋技巧决定企业财务报表",
        ],
        answer: "B. 应着眼行业生态与长期格局，而非拘泥局部得失",
        explanation: "الشطرنجي البارع يخطط للمشهد الاستراتيجي العام (谋势) لا لمجرد قطعة منفردة (谋子).",
      },
      {
        id: "h79-01-q8",
        number: 8,
        section: "writing",
        subPartLabel: "高等翻译 · 汉译与正式表达重构",
        kind: "writing_sentence",
        prompt: "ترجم الجملة العربية التالية إلى صينية أكاديمية رسمية عالية المستوى (18 رمزاً فأكثر):\n«إن التوازن بين النمو الاقتصادي وحماية البيئة يشكّل ركيزة أساسية لتحقيق التنمية المستدامة.»",
        keywords: ["经济", "环境", "可持续"],
        minCjkChars: 18,
        answer: "平衡经济增长与环境保护，是实现可持续发展的关键支柱。",
        modelAnswer: "平衡经济增长与环境保护，是实现社会可持续发展的核心基石。",
        explanation: "المصطلحات القياسية لـ HSK 7–9: 经济增长، 环境保护، 可持续发展.",
      },
      {
        id: "h79-01-q9",
        number: 9,
        section: "writing",
        subPartLabel: "高等写作 · 议论文写作 (مقال رأي حجاجي)",
        kind: "writing_essay",
        prompt: "اكتب فقرة حجاجية بالصينية الفصحى (80 رمزاً فأكثر) تناقش فيها جدلية: «هل يضعف الذكاء الاصطناعي التفكير النقدي البشري أم يعززه؟» مع توظيف عبارات أكاديمية (如：不可否认 / 然而 / 归根结底).",
        keywords: ["人工智能", "思考"],
        minCjkChars: 75,
        answer: "不可否认，人工智能显著提升了信息检索与文本处理的效率，降低了基础认知劳动的门槛。然而，如果学习者过度依赖算法生成的现成结论，长此以往难免削弱独立思辨与深度追问的能力。归根结底，技术只是辅助工具，唯有保持批判性阅读与自主思考，人类才能真正驾驭智能时代的认知变革。",
        modelAnswer: "不可否认，人工智能显著提升了信息检索与文本处理的效率，降低了基础认知劳动的门槛。然而，如果学习者过度依赖算法生成的现成结论，长此以往难免削弱独立思辨与深度追问的能力。归根结底，技术只是辅助工具，唯有保持批判性阅读与自主思考，人类才能真正驾驭智能时代的认知变革。",
        explanation: "معيار Band 8–9: أطروحة متوازنة (تفنيد + موقف حاسم)، تراكيب ترابطية رفيعة (不可否认…然而…归根结底)، وخلو من التكرار.",
      },
    ],
  },
];

// Additional official & training models for HSK 2, 3, 4, 5, 6 so every tier has rich choice
export const HSK_EXTRA_PAPERS: HskOfficialPaper[] = [
  {
    id: "hsk3-drill-02",
    level: "HSK 3",
    paperCode: "H31002 · 专项训练卷",
    title: "نموذج تدريبي HSK 3: الجمل الشرطية وترتيب الكلمات",
    subtitle: "تدريب موّجه على أدوات الربط (如果…就 / 虽然…但是 / 先…再…) وتمارين 连词成句 المتكررة في الامتحان.",
    isOfficialFormat: false,
    durationMinutes: 25,
    maxScore: 300,
    passScore: 180,
    hasWriting: true,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع", zhLabel: "听力", itemCountLabel: "3 فقرات" },
      { kind: "reading", label: "القراءة", zhLabel: "阅读", itemCountLabel: "3 فقرات" },
      { kind: "writing", label: "الكتابة", zhLabel: "书写", itemCountLabel: "3 فقرات" },
    ],
    questions: [
      {
        id: "h3-02-q1",
        number: 1,
        section: "listening",
        subPartLabel: "听力 · 条件与计划",
        kind: "listening_mcq",
        audioScript: "如果周末天气好的话，我就带孩子们去动物园看大熊猫。",
        audioPinyin: "Rúguǒ zhōumò tiānqì hǎo dehuà, wǒ jiù dài háizimen qù dòngwùyuán kàn dà xióngmāo.",
        prompt: "如果天气好，他们打算去哪儿？",
        options: ["A. 超市", "B. 动物园", "C. 医院", "D. 银行"],
        answer: "B. 动物园",
        explanation: "المكان المذكور لرؤية الباندا العملاقة هو حديقة الحيوانات (动物园).",
      },
      {
        id: "h3-02-q2",
        number: 2,
        section: "listening",
        subPartLabel: "听力 · 时间顺序",
        kind: "listening_mcq",
        audioScript: "女：你先洗手，我马上把菜端出来。男：太好了，今天有什么好吃的？",
        prompt: "男的现在应该先做什么？",
        options: ["A. 买菜", "B. 洗手", "C. 做饭", "D. 喝茶"],
        answer: "B. 洗手",
        explanation: "طلبت منه غسل يديه أولاً (先洗手).",
      },
      {
        id: "h3-02-q3",
        number: 3,
        section: "listening",
        subPartLabel: "听力 · 程度与变化",
        kind: "listening_tf",
        audioScript: "来中国以后，她的汉语水平提高得越来越快了。",
        prompt: "العبارة: 她现在的汉语比以前更好了。",
        options: ["对 (صحيح)", "错 (خطأ)"],
        answer: "对 (صحيح)",
        explanation: "تحسن مستواها بوتيرة متسارعة يعني أنه أفضل من ذي قبل.",
      },
      {
        id: "h3-02-q4",
        number: 4,
        section: "reading",
        subPartLabel: "阅读 · 连词搭配",
        kind: "reading_cloze",
        prompt: "这个汉字太难了，我写了十遍，可（　　）没记住。",
        options: ["A. 还是", "B. 已经", "C. 一共", "D. 当然"],
        answer: "A. 还是",
        explanation: "可还是… يعني: ورغم ذلك ما زلت لم أتمكن من حفظه.",
      },
      {
        id: "h3-02-q5",
        number: 5,
        section: "reading",
        subPartLabel: "阅读 · 方位与动作",
        kind: "reading_cloze",
        prompt: "图书馆就在学校南门旁边，很容易（　　）。",
        options: ["A. 找到", "B. 听见", "C. 吃完", "D. 借给"],
        answer: "A. 找到",
        explanation: "المكمل النتيجي الصحيح هو 找到 (يسهل العثور عليه).",
      },
      {
        id: "h3-02-q6",
        number: 6,
        section: "reading",
        subPartLabel: "阅读 · 主旨判断",
        kind: "reading_mcq",
        prompt: "每天看电脑超过八个小时，眼睛很容易累，应该每隔一小时休息几分钟，看看远处的绿树。★ 这句话主要建议我们：",
        options: ["A. 不要再使用电脑", "B. 每天工作十小时", "C. 注意保护眼睛定时休息", "D. 去公园种树"],
        answer: "C. 注意保护眼睛定时休息",
        explanation: "الهدف هو إراحة العين بانتظام والنظر إلى المساحات الخضراء البعيدة.",
      },
      {
        id: "h3-02-q7",
        number: 7,
        section: "writing",
        subPartLabel: "书写 · 连词成句",
        kind: "writing_order",
        prompt: "رتّب الكلمات:",
        wordTiles: ["借的", "这本", "是从图书馆", "小说", "我"],
        answer: "这本小说是我从图书馆借的",
        acceptedAnswers: ["这本小说是我从图书馆借的。", "这本小说是我从图书馆借的"],
        explanation: "تركيب التأكيد 是……的: 这本小说是我从图书馆借的.",
      },
      {
        id: "h3-02-q8",
        number: 8,
        section: "writing",
        subPartLabel: "书写 · 连词成句",
        kind: "writing_order",
        prompt: "رتّب الكلمات:",
        wordTiles: ["习惯", "每天早上", "读新闻", "养成了", "爷爷"],
        answer: "爷爷养成了每天早上读新闻的习惯",
        acceptedAnswers: ["爷爷养成了每天早上读新闻的习惯", "爷爷养成了每天早上读新闻的习惯。", "爷爷每天早上养成了读新闻的习惯"],
        explanation: "تركيب ثابت: 养成……的习惯 (يكوّن عادة ...).",
      },
      {
        id: "h3-02-q9",
        number: 9,
        section: "writing",
        subPartLabel: "书写 · 完成句子",
        kind: "writing_sentence",
        prompt: "استخدم الكلمتين (影响 + 健康) في جملة صينية صحيحة لا تقل عن 10 رموز:",
        keywords: ["影响", "健康"],
        minCjkChars: 10,
        answer: "经常熬夜会影响身体健康。",
        modelAnswer: "每天喝太多甜饮料会影响身体健康，我们应该多喝白开水。",
        explanation: "جملة واضحة تربط السلوك بأثره على الصحة عبر الفعل 影响.",
      },
    ],
  },
  {
    id: "hsk2-drill-02",
    level: "HSK 2",
    paperCode: "H21002 · 专项训练卷",
    title: "نموذج تدريبي HSK 2: المقارنة والسفر والأفعال المتعدية",
    subtitle: "نموذج مركّز على صيغ 比 و 没有 والمكملات الاتجاهية (进来 / 出去 / 回来) والمواعيد الزمنية.",
    isOfficialFormat: false,
    durationMinutes: 25,
    maxScore: 200,
    passScore: 120,
    hasWriting: false,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع", zhLabel: "听力", itemCountLabel: "3 فقرات" },
      { kind: "reading", label: "القراءة", zhLabel: "阅读", itemCountLabel: "3 فقرات" },
    ],
    questions: [
      {
        id: "h2-02-q1",
        number: 1,
        section: "listening",
        subPartLabel: "听力 · 时间对比",
        kind: "listening_mcq",
        audioScript: "今天早上我七点半起床，比昨天晚了二十分钟。",
        audioPinyin: "Jīntiān zǎoshang wǒ qīdiǎn bàn qǐchuáng, bǐ zuótiān wǎn le èrshí fēnzhōng.",
        prompt: "他昨天几点起床？",
        options: ["A. 7:10", "B. 7:30", "C. 7:50", "D. 8:00"],
        answer: "A. 7:10",
        explanation: "استيقظ اليوم 7:30 متأخراً بـ 20 دقيقة عن الأمس، إذن أمس استيقظ الساعة 7:10.",
      },
      {
        id: "h2-02-q2",
        number: 2,
        section: "listening",
        subPartLabel: "听力 · 对话理解",
        kind: "listening_mcq",
        audioScript: "女：喂，我在火车站门口等你呢。男：你再等五分钟，我坐的公共汽车马上就到了。",
        prompt: "男的怎么去火车站？",
        options: ["A. 坐出租车", "B. 坐公共汽车", "C. 骑自行车", "D. 走着去"],
        answer: "B. 坐公共汽车",
        explanation: "قال إنه يستقل الحافلة العامة (公共汽车).",
      },
      {
        id: "h2-02-q3",
        number: 3,
        section: "listening",
        subPartLabel: "听力 · 判断对错",
        kind: "listening_tf",
        audioScript: "张小姐正在休息呢，请别给他打电话。",
        prompt: "العبارة: 张小姐现在很忙，在打电话。",
        options: ["对 (صحيح)", "错 (خطأ)"],
        answer: "错 (خطأ)",
        explanation: "الأنسة تشانغ تستريح الآن، والمتحدث يطلب عدم الاتصال بها.",
      },
      {
        id: "h2-02-q4",
        number: 4,
        section: "reading",
        subPartLabel: "阅读 · 选词填空",
        kind: "reading_cloze",
        prompt: "爸爸的生日快到了，我准备（　　）他买一块手表。",
        options: ["A. 给", "B. 向", "C. 离", "D. 往"],
        answer: "A. 给",
        explanation: "مع الفعل 买 (يشتري هدية لشخص) يُستخدم حرف الجر 给.",
      },
      {
        id: "h2-02-q5",
        number: 5,
        section: "reading",
        subPartLabel: "阅读 · 选词填空",
        kind: "reading_cloze",
        prompt: "我觉得这件白衬衫（　　）那件蓝色的好看得多。",
        options: ["A. 比", "B. 从", "C. 对", "D. 和"],
        answer: "A. 比",
        explanation: "وجود المكمل 好看得多 يتطلب صيغة التفضيل 比.",
      },
      {
        id: "h2-02-q6",
        number: 6,
        section: "reading",
        subPartLabel: "阅读 · 句义理解",
        kind: "reading_mcq",
        prompt: "这道题我问了老师两遍，现在终于明白了。★ 这句话的意思是：",
        options: ["A. 我还不明白", "B. 我已经听懂了", "C. 老师没回答", "D. 题很简单"],
        answer: "B. 我已经听懂了",
        explanation: "كلمة 终于明白了 تعني: فهمت أخيراً.",
      },
    ],
  },
  {
    id: "hsk4-drill-02",
    level: "HSK 4",
    paperCode: "H41002 · 专项训练卷",
    title: "نموذج تدريبي HSK 4: التراكيب السببية والعمل والمجتمع",
    subtitle: "تدريب رسمي على التراكيب المزدوجة (不但…而且 / 即使…也 / 只要…就) وترتيب الفقرات.",
    isOfficialFormat: false,
    durationMinutes: 35,
    maxScore: 300,
    passScore: 180,
    hasWriting: true,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع", zhLabel: "听力", itemCountLabel: "3 فقرات" },
      { kind: "reading", label: "القراءة", zhLabel: "阅读", itemCountLabel: "3 فقرات" },
      { kind: "writing", label: "الكتابة", zhLabel: "书写", itemCountLabel: "3 مهام" },
    ],
    questions: [
      {
        id: "h4-02-q1",
        number: 1,
        section: "listening",
        subPartLabel: "听力 · 转折理解",
        kind: "listening_mcq",
        audioScript: "这家餐厅虽然门面不大，位置也有点偏，但厨师手艺极好，每天晚上都要排队。",
        prompt: "这家餐厅为什么生意这么好？",
        options: ["A. 门面很大", "B. 菜的味道很好", "C. 就在地铁口", "D. 全部免费"],
        answer: "B. 菜的味道很好",
        explanation: "厨师手艺极好 (مهارة الطاهي ممتازة) هو سبب الاصطفاف يومياً.",
      },
      {
        id: "h4-02-q2",
        number: 2,
        section: "listening",
        subPartLabel: "听力 · 工作协调",
        kind: "listening_mcq",
        audioScript: "女：明天的国际会议资料都打印好了吗？男：还差最后十份，我马上去办公室打印，二十分钟内放到您桌子上。",
        prompt: "男的接下来要做什么？",
        options: ["A. 去机场接人", "B. 继续打印剩下的资料", "C. 回家休息", "D. 取消会议"],
        answer: "B. 继续打印剩下的资料",
        explanation: "تبقت 10 نسخ لم تُطبع بعد، وسيذهب لطباعتها فوراً.",
      },
      {
        id: "h4-02-q3",
        number: 3,
        section: "listening",
        subPartLabel: "听力 · 判断对错",
        kind: "listening_tf",
        audioScript: "交朋友不在乎数量有多少，关键在于能不能彼此真诚相待。",
        prompt: "العبارة: 真正重要的不是朋友有多，而是彼此是否真诚。",
        options: ["对 (صحيح)", "错 (خطأ)"],
        answer: "对 (صحيح)",
        explanation: "النص الصوتي يوافق العبارة تماماً في تقديم الصدق والإخلاص على الكثرة.",
      },
      {
        id: "h4-02-q4",
        number: 4,
        section: "reading",
        subPartLabel: "阅读 · 连词辨析",
        kind: "reading_cloze",
        prompt: "（　　）事先做好充分准备，我们才能从容应对各种突发情况。",
        options: ["A. 只有", "B. 只要", "C. 既然", "D. 尽管"],
        answer: "A. 只有",
        explanation: "أداة الشرط الحصري المقترنة بـ 才 في الشق الثاني هي 只有…才.",
      },
      {
        id: "h4-02-q5",
        number: 5,
        section: "reading",
        subPartLabel: "阅读 · 词义搭配",
        kind: "reading_cloze",
        prompt: "感谢大家一直以来的（　　）与支持，我们一定会做得更好。",
        options: ["A. 鼓励", "B. 批评", "C. 拒绝", "D. 怀疑"],
        answer: "A. 鼓励",
        explanation: "التلازم الإيجابي الشائع مع 支持 (الدعم) هو 鼓励 (التشجيع).",
      },
      {
        id: "h4-02-q6",
        number: 6,
        section: "reading",
        subPartLabel: "阅读 · 主旨推理",
        kind: "reading_mcq",
        prompt: "许多人在学习外语时害怕出错而不敢开口，结果进步很慢。其实错误是最好的老师，每一次改正都会让你的表达更加地道。★ 作者鼓励学习者：",
        options: ["A. 少说话多背词典", "B. 勇敢开口不怕犯错", "C. 避免和母语者交流", "D. 等语法满分再说话"],
        answer: "B. 勇敢开口不怕犯错",
        explanation: "النص يدعو للجرأة في التحدث لأن تصحيح الأخطاء هو طريق الطلاقة.",
      },
      {
        id: "h4-02-q7",
        number: 7,
        section: "writing",
        subPartLabel: "书写 · 连词成句",
        kind: "writing_order",
        prompt: "رتّب الكلمات لتكوين جملة:",
        wordTiles: ["吸引", "精彩的演出", "观众的注意力", "所有", "了"],
        answer: "精彩的演出吸引了所有观众的注意力",
        acceptedAnswers: ["精彩的演出吸引了所有观众的注意力。", "精彩的演出吸引了所有观众的注意力"],
        explanation: "التركيب: الفاعل (精彩的演出) + الفعل (吸引了) + المفعول (所有观众的注意力).",
      },
      {
        id: "h4-02-q8",
        number: 8,
        section: "writing",
        subPartLabel: "书写 · 连词成句",
        kind: "writing_order",
        prompt: "رتّب الكلمات لتكوين جملة:",
        wordTiles: ["养成", "按时休息的", "好习惯", "应当", "年轻人"],
        answer: "年轻人应当养成按时休息的好习惯",
        acceptedAnswers: ["年轻人应当养成按时休息的好习惯。", "年轻人应当养成按时休息的好习惯"],
        explanation: "الترتيب: 年轻人 + 应当 + 养成 + 按时休息的好习惯.",
      },
      {
        id: "h4-02-q9",
        number: 9,
        section: "writing",
        subPartLabel: "书写 · 造句",
        kind: "writing_sentence",
        prompt: "كوّن جملة تامة باستخدام الكلمة: 克服 (يتغلب على) بطول 12 رمزاً فأكثر:",
        keywords: ["克服"],
        minCjkChars: 12,
        answer: "我们终于克服了这个困难，顺利完成了任务。",
        modelAnswer: "面对激烈的比赛压力，他很快克服了紧张情绪，发挥出了最佳水平。",
        explanation: "يُشترط ربط 克服 بمفعول يدل على صعوبة أو توتر مثل 困难 أو 情绪.",
      },
    ],
  },
  {
    id: "hsk5-drill-02",
    level: "HSK 5",
    paperCode: "H51002 · 专项训练卷",
    title: "نموذج تدريبي HSK 5: الصحافة الاقتصادية والمقال القصير",
    subtitle: "نموذج مخصص لمرادفات HSK 5 الدقيقة وفهم التقارير الإخبارية وكتابة المقال المصغّر.",
    isOfficialFormat: false,
    durationMinutes: 40,
    maxScore: 300,
    passScore: 180,
    hasWriting: true,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع", zhLabel: "听力", itemCountLabel: "3 فقرات" },
      { kind: "reading", label: "القراءة", zhLabel: "阅读", itemCountLabel: "3 فقرات" },
      { kind: "writing", label: "الكتابة", zhLabel: "书写", itemCountLabel: "3 مهام" },
    ],
    questions: [
      {
        id: "h5-02-q1",
        number: 1,
        section: "listening",
        subPartLabel: "听力 · 新闻报道",
        kind: "listening_mcq",
        audioScript: "近年来，新能源公交车在全国各大城市迅速普及，不仅降低了城市碳排放量，也使乘客的乘车体验更加安静舒适。",
        prompt: "新能源公交车没有带来以下哪项效果？",
        options: ["A. 降低碳排放", "B. 乘车更安静", "C. 乘车更舒适", "D. 增加票价五倍"],
        answer: "D. 增加票价五倍",
        explanation: "الخبر لم يذكر زيادة التذاكر بل انخفاض الانبعاثات وزيادة الهدوء والراحة.",
      },
      {
        id: "h5-02-q2",
        number: 2,
        section: "listening",
        subPartLabel: "听力 · 职场建议",
        kind: "listening_mcq",
        audioScript: "优秀的时间管理并非把每一分钟都塞满，而是分清轻重缓急，把有限的精力集中到最具长远价值的事情上。",
        prompt: "说话人认为有效的时间管理关键在于：",
        options: ["A. 不休息地连续工作", "B. 分清主次聚焦高价值事务", "C. 拒绝任何计划表", "D. 只处理最简单的杂事"],
        answer: "B. 分清主次聚焦高价值事务",
        explanation: "العبارة الحاسمة هي 分清轻重缓急 (ترتيب الأولويات حسب الأهمية والاستعجال).",
      },
      {
        id: "h5-02-q3",
        number: 3,
        section: "listening",
        subPartLabel: "听力 · 情景推理",
        kind: "listening_mcq",
        audioScript: "女：这份合同的第三条细节似乎还有点模糊，咱们要不要请法务部门再核对一下？男：有道理，细节决定成败，签字前多检查一遍总没错。",
        prompt: "他们对合同的态度是：",
        options: ["A. 立即草率签字", "B. 谨慎核对条款后再签约", "C. 彻底取消合作", "D. 删除第三条不予理会"],
        answer: "B. 谨慎核对条款后再签约",
        explanation: "اتفق الطرفان على مراجعة القسم القانوني قبل التوقيع حرصاً على الدقة.",
      },
      {
        id: "h5-02-q4",
        number: 4,
        section: "reading",
        subPartLabel: "阅读 · 近义词精准区分",
        kind: "reading_cloze",
        prompt: "要想做出公正的评价，首先必须保持（　　）冷静的立场，避免被个人好恶左右。",
        options: ["A. 客观", "B. 乐观", "C. 悲观", "D. 偶然"],
        answer: "A. 客观",
        explanation: "مع التقييم العادل والابتعاد عن الأهواء الشخصية نختار 客观 (موضوعي).",
      },
      {
        id: "h5-02-q5",
        number: 5,
        section: "reading",
        subPartLabel: "阅读 · 逻辑关系",
        kind: "reading_cloze",
        prompt: "尽管科研过程充满枯燥与挫折，他却（　　）没有动摇过最初的理想。",
        options: ["A. 始终", "B. 偶尔", "C. 几乎", "D. 稍微"],
        answer: "A. 始终",
        explanation: "始终 تعني: من البداية إلى النهاية / على الدوام دون تراجع.",
      },
      {
        id: "h5-02-q6",
        number: 6,
        section: "reading",
        subPartLabel: "阅读 · 短文细节",
        kind: "reading_mcq",
        prompt: "博物院借助数字三维建模技术，使观众能够在线上360度放大欣赏珍贵文物的细微纹饰，既满足了公众求知欲，又减轻了实体展厅的文物保护压力。★ 数字化展示的一大优势是：",
        options: [
          "A. 代替实体文物的全部存在价值",
          "B. 兼顾公众欣赏需求与文物保护",
          "C. 禁止游客前往博物馆",
          "D. 只展示现代电子产品",
        ],
        answer: "B. 兼顾公众欣赏需求与文物保护",
        explanation: "التوازن المذكور بين 满足求知欲 و 减轻文物保护压力 هو الفكرة الأساسية.",
      },
      {
        id: "h5-02-q7",
        number: 7,
        section: "writing",
        subPartLabel: "书写 · 连词成句",
        kind: "writing_order",
        prompt: "رتّب الكلمات:",
        wordTiles: ["充分证明了", "这一实验结果", "完全正确的", "之前的假设是"],
        answer: "这一实验结果充分证明了之前的假设是完全正确的",
        acceptedAnswers: ["这一实验结果充分证明了之前的假设是完全正确的。", "这一实验结果充分证明了之前的假设是完全正确的"],
        explanation: "التركيب الأكاديمي: 这一实验结果 + 充分证明了 + 之前的假设是完全正确的.",
      },
      {
        id: "h5-02-q8",
        number: 8,
        section: "writing",
        subPartLabel: "书写 · 五词短文训练",
        kind: "writing_essay",
        prompt: "اكتب فقرة متماسكة (50 رمزاً فأكثر) توظّف الكلمات: 挑战 · 合作 · 信心 · 方案 · 成功",
        keywords: ["挑战", "合作", "信心", "方案", "成功"],
        minCjkChars: 50,
        answer: "面对新的市场挑战，我们只有依靠团队合作才能找到突破口。会议上大家集思广益，很快制定出了切实可行的新方案。我对这次项目充满信心，相信最终一定能够取得成功。",
        modelAnswer: "面对新的市场挑战，我们只有依靠团队合作才能找到突破口。会议上大家集思广益，很快制定出了切实可行的新方案。我对这次项目充满信心，相信最终一定能够取得成功。",
        explanation: "يجب شمول الكلمات الخمس في تسلسل منطقي سليم النحو.",
      },
    ],
  },
  {
    id: "hsk6-drill-02",
    level: "HSK 6",
    paperCode: "H61002 · 专项训练卷",
    title: "نموذج تدريبي HSK 6: صيد الأخطاء النحوية (病句) والأمثال",
    subtitle: "تدريب مكثف على أكثر أنماط 病句 صعوبة في المستوى السادس مع التلخيص والكتابة الأكاديمية.",
    isOfficialFormat: false,
    durationMinutes: 40,
    maxScore: 300,
    passScore: 180,
    hasWriting: true,
    sectionsSummary: [
      { kind: "listening", label: "الاستماع", zhLabel: "听力", itemCountLabel: "2 فقرة" },
      { kind: "reading", label: "القراءة + 病句", zhLabel: "阅读", itemCountLabel: "4 فقرات" },
      { kind: "writing", label: "التصحيح والتلخيص", zhLabel: "书写", itemCountLabel: "2 مهمة" },
    ],
    questions: [
      {
        id: "h6-02-q1",
        number: 1,
        section: "listening",
        subPartLabel: "听力 · 深度分析",
        kind: "listening_mcq",
        audioScript: "真正的创新往往诞生于跨学科的交叉地带。当不同背景的思维发生碰撞，惯性认知被打破，新的技术范式才有可能应运而生。",
        prompt: "这段话认为创新最容易发生在什么地方？",
        options: ["A. 单一封闭的实验室", "B. 跨学科的交叉领域", "C. 完全重复前人经验中", "D. 毫无规则的空想中"],
        answer: "B. 跨学科的交叉领域",
        explanation: "المقطع ينص على: 跨学科的交叉地带 (مناطق التقاطع بين التخصصات).",
      },
      {
        id: "h6-02-q2",
        number: 2,
        section: "listening",
        subPartLabel: "听力 · 社会观察",
        kind: "listening_mcq",
        audioScript: "城市更新不应是大拆大建，而应像绣花一样精细，保留历史街区的记忆肌理，同时补齐现代生活的配套短板。",
        prompt: "“像绣花一样精细”体现了城市更新的什么理念？",
        options: ["A. 全部推倒重来", "B. 注重细节并保护历史脉络", "C. 停止修缮老房子", "D. 只建高层商业大厦"],
        answer: "B. 注重细节并保护历史脉络",
        explanation: "تشبيه التطوير الحضري بالتطريز الدقيق يدل على العناية بالتفاصيل وحفظ ذاكرة الأحياء التاريخية.",
      },
      {
        id: "h6-02-q3",
        number: 3,
        section: "reading",
        subPartLabel: "阅读 · 找出病句（一面对两面）",
        kind: "reading_sick_sentence",
        prompt: "اختر الجملة التي تقع في خطأ عدم التناظر بين شق واحد وشقين (一面对两面):",
        options: [
          "A. 我们必须不断提升服务意识，赢得用户的长期信任。",
          "B. 能否在关键时刻保持理性判断，是一个成熟领导者的重要标志。",
          "C. 阅读经典名著不仅可以开阔视野，还能提升人文素养。",
          "D. 经过严谨的科学论证，新药的安全性得到了充分验证。",
        ],
        answer: "B. 能否在关键时刻保持理性判断，是一个成熟领导者的重要标志。",
        explanation: "تتضمن الشق الأول وجهين (能否 = نعم أم لا)، بينما الشق الثاني يصف وجهاً واحداً فقط (重要标志 — إيجابي)! الصواب حذف 能否 أو جعل الخبر يحتوي على 是否.",
      },
      {
        id: "h6-02-q4",
        number: 4,
        section: "reading",
        subPartLabel: "阅读 · 找出病句（搭配不当）",
        kind: "reading_sick_sentence",
        prompt: "اختر الجملة التي تحتوي على خطأ في تلازم الفعل والمفعول (搭配不当):",
        options: [
          "A. 该地区近年来持续加大对基础教育的财政投入。",
          "B. 志愿者们的热情服务给大家留下了深刻而温暖的印象。",
          "C. 通过系统治理，这条河流的水质与生态环境得到了明显改善。",
          "D. 这本新书一经出版，就提高了广大读者的热烈欢迎与好评。",
        ],
        answer: "D. 这本新书一经出版，就提高了广大读者的热烈欢迎与好评。",
        explanation: "الفعل 提高 (يرفع) لا يتلازم مع 欢迎 و好评؛ الصواب استخدام الفعل 受到 (نال / لقي ترحيباً).",
      },
      {
        id: "h6-02-q5",
        number: 5,
        section: "reading",
        subPartLabel: "阅读 · 成语语境运用",
        kind: "reading_cloze",
        prompt: "制定长远规划切忌____，应当脚踏实地，一步一个脚印地推进落实。",
        options: ["A. 好高骛远", "B. 实事求是", "C. 精益求精", "D. 一丝不苟"],
        answer: "A. 好高骛远",
        explanation: "التعبير 好高骛远 (الطمع في أهداف بعيدة غير واقعية) هو النقيض المباشر لـ 脚踏实地 (العمل الواقعي خطوة بخطوة).",
      },
      {
        id: "h6-02-q6",
        number: 6,
        section: "reading",
        subPartLabel: "阅读 · 篇章推断",
        kind: "reading_mcq",
        passageTitle: "信息时代的选择力",
        passageText: "在信息获取成本趋近于零的时代，稀缺的早已不是信息本身，而是辨别信息真伪的判断力、将碎片知识整合为体系的建构力，以及抵御诱惑保持专注的自制力。",
        prompt: "这段话认为当今时代真正稀缺的能力不包括：",
        options: ["A. 辨别真伪的判断力", "B. 整合知识的能力", "C. 单纯复制信息的数量", "D. 保持专注的自制力"],
        answer: "C. 单纯复制信息的数量",
        explanation: "المعلومات نفسها لم تعد نادرة، بل النادر هو التمييز والبناء المعرفي والتركيز.",
      },
      {
        id: "h6-02-q7",
        number: 7,
        section: "writing",
        subPartLabel: "书写 · 病句精改",
        kind: "writing_sentence",
        prompt: "صحّح الجملة المعيبة التالية لتصبح سليمة:\n«能否坚持每天阅读，是提高写作水平的重要原因。»",
        keywords: ["坚持", "阅读", "写作"],
        minCjkChars: 14,
        answer: "坚持每天阅读，是提高写作水平的重要原因。",
        modelAnswer: "坚持每天阅读，是提高写作水平的重要原因。",
        explanation: "حذف 能否 يعالج عدم التناظر بين شق ذي احتمالين ونتيجة أحادية.",
      },
      {
        id: "h6-02-q8",
        number: 8,
        section: "writing",
        subPartLabel: "书写 · 微型缩写训练",
        kind: "writing_precis",
        passageTitle: "لخّص النص التالي بالصينية في 40–70 رمزاً:",
        passageText: "一家老牌钟表厂在智能手表冲击下销量连年下滑，管理层一度考虑降价竞争。年轻的研发主管陈涛实地调研后却发现，真正购买机械表的人并非看重计时功能，而是看重百年传承的机械美学与情感纪念价值。于是工厂果断放弃低价战，推出可定制刻字的高端典藏系列，结果一年内扭亏为盈。",
        prompt: "اكتب ملخصاً موضوعياً للفقرة أعلاه بالصينية:",
        keywords: ["钟表厂", "定制"],
        minCjkChars: 38,
        answer: "面对智能手表冲击，老牌钟表厂销量下滑。研发主管陈涛调研发现顾客看重机械美学与纪念价值，于是工厂放弃降价竞争，改推可定制高端典藏系列，最终实现扭亏为盈。",
        modelAnswer: "面对智能手表冲击，老牌钟表厂销量下滑。研发主管陈涛调研发现顾客看重机械美学与纪念价值，于是工厂放弃降价竞争，改推可定制高端典藏系列，最终实现扭亏为盈。",
        explanation: "تلخيص نموذجي حافظ على الفاعل، المشكلة، التحول الاستراتيجي، والنتيجة بإيجاز تام.",
      },
    ],
  },
];

export const ALL_HSK_OFFICIAL_PAPERS: HskOfficialPaper[] = [
  ...HSK_OFFICIAL_PAPERS,
  ...HSK_EXTRA_PAPERS,
];

function normalizeCjkComparison(raw: string): string {
  return (raw || "")
    .trim()
    .replace(/[\s，。！？、；：“”‘’.,!?;:'"（）()]/g, "");
}

function countCjkCharacters(text: string): number {
  const cleaned = (text || "").replace(/\s+/g, "");
  return Array.from(cleaned).length;
}

export function evaluateHskPaper(
  paper: HskOfficialPaper,
  userAnswers: Record<string, string>,
  mode: "exam" | "practice",
  durationSecondsUsed: number,
): HskPaperEvaluationResult {
  const items: HskPaperEvaluationItem[] = [];

  for (const q of paper.questions) {
    const rawUser = (userAnswers[q.id] ?? "").trim();
    let scoreRatio = 0;
    let correct = false;
    let feedbackNote: string | undefined;

    if (
      q.kind === "listening_tf" ||
      q.kind === "listening_mcq" ||
      q.kind === "reading_tf" ||
      q.kind === "reading_mcq" ||
      q.kind === "reading_cloze" ||
      q.kind === "reading_sick_sentence"
    ) {
      correct = rawUser === q.answer;
      scoreRatio = correct ? 1 : 0;
    } else if (q.kind === "writing_order") {
      const normUser = normalizeCjkComparison(rawUser);
      const candidates = [q.answer, ...(q.acceptedAnswers ?? [])].map(normalizeCjkComparison);
      correct = normUser.length > 0 && candidates.includes(normUser);
      scoreRatio = correct ? 1 : 0;
    } else {
      // Open writing evaluation: length + required keyword coverage + Hanzi ratio
      const charCount = countCjkCharacters(rawUser);
      const minTarget = q.minCjkChars ?? 12;
      const keywords = q.keywords ?? [];
      const hits = keywords.filter((kw) => rawUser.includes(kw)).length;
      const kwRatio = keywords.length > 0 ? hits / keywords.length : 1;
      const lenRatio = Math.min(1, charCount / Math.max(1, minTarget));
      const cjkOnlyCount = (rawUser.match(/[\u4E00-\u9FFF]/g) || []).length;
      const hanziQuality = charCount > 0 ? Math.min(1, cjkOnlyCount / Math.max(4, charCount * 0.65)) : 0;

      if (charCount === 0) {
        scoreRatio = 0;
        correct = false;
        feedbackNote = "لم تُدخل إجابة كتابية.";
      } else {
        scoreRatio = Number((lenRatio * 0.45 + kwRatio * 0.4 + hanziQuality * 0.15).toFixed(2));
        correct = scoreRatio >= 0.72;
        feedbackNote = `طول الإجابة ${charCount}/${minTarget} رمز · مطابقة الكلمات المطلوبة ${hits}/${keywords.length}`;
      }
    }

    items.push({
      questionId: q.id,
      section: q.section,
      correct,
      scoreRatio,
      userAnswer: rawUser,
      expectedAnswer: q.modelAnswer || q.answer,
      feedbackNote,
    });
  }

  const calcSectionPct = (sec: HskSectionKind): number | null => {
    const sub = items.filter((it) => it.section === sec);
    if (!sub.length) return null;
    const sum = sub.reduce((acc, cur) => acc + cur.scoreRatio, 0);
    return Math.round((sum / sub.length) * 100);
  };

  const listeningScore = calcSectionPct("listening") ?? 0;
  const readingScore = calcSectionPct("reading") ?? 0;
  const writingScore = paper.hasWriting ? (calcSectionPct("writing") ?? 0) : null;

  const totalScore = paper.hasWriting
    ? Math.min(300, listeningScore + readingScore + (writingScore ?? 0))
    : Math.min(200, listeningScore + readingScore);

  const passed = totalScore >= paper.passScore;
  const correctCount = items.filter((i) => i.correct).length;
  const accuracyPct = Math.round((items.reduce((acc, cur) => acc + cur.scoreRatio, 0) / Math.max(1, items.length)) * 100);

  let hsk79Band: string | undefined;
  if (paper.level === "HSK 7–9") {
    if (totalScore >= 255) hsk79Band = "HSK 9 (متفوق دولي)";
    else if (totalScore >= 220) hsk79Band = "HSK 8 (متقدم رفيع)";
    else if (totalScore >= 180) hsk79Band = "HSK 7 (اجتياز العليا)";
    else hsk79Band = "تحت حد Band 7";
  }

  return {
    paperId: paper.id,
    level: paper.level,
    paperCode: paper.paperCode,
    mode,
    listeningScore,
    readingScore,
    writingScore,
    totalScore,
    maxScore: paper.maxScore,
    passScore: paper.passScore,
    passed,
    hsk79Band,
    correctCount,
    totalQuestions: items.length,
    accuracyPct,
    durationSecondsUsed,
    items,
  };
}

const ATTEMPTS_STORAGE_PREFIX = "nearfa-hsk-official-papers-v1";
export const HSK_PAPERS_CHANGE_EVENT = "nearfa-hsk-papers-change";

function getAttemptsStorageKey(uid?: string | null): string {
  return `${ATTEMPTS_STORAGE_PREFIX}:${uid || "guest"}`;
}

export function readHskPaperAttempts(uid?: string | null): HskPaperAttempt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getAttemptsStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HskPaperAttempt[]) : [];
  } catch {
    return [];
  }
}

export function saveHskPaperAttempt(
  evalRes: HskPaperEvaluationResult,
  uid?: string | null,
  paperQuestions?: HskOfficialQuestion[],
): HskPaperAttempt {
  const prev = readHskPaperAttempts(uid);
  const record: HskPaperAttempt = {
    id: `${evalRes.paperId}-${Date.now()}`,
    paperId: evalRes.paperId,
    level: evalRes.level,
    paperCode: evalRes.paperCode,
    mode: evalRes.mode,
    totalScore: evalRes.totalScore,
    maxScore: evalRes.maxScore,
    passed: evalRes.passed,
    listeningScore: evalRes.listeningScore,
    readingScore: evalRes.readingScore,
    writingScore: evalRes.writingScore,
    accuracyPct: evalRes.accuracyPct,
    hsk79Band: evalRes.hsk79Band,
    completedAt: Date.now(),
  };
  if (typeof window !== "undefined") {
    try {
      const next = [record, ...prev].slice(0, 60);
      window.localStorage.setItem(getAttemptsStorageKey(uid), JSON.stringify(next));
      recordEvaluationToHskAnalytics(evalRes, paperQuestions, uid);
      window.dispatchEvent(new CustomEvent(HSK_PAPERS_CHANGE_EVENT));
    } catch {
      // ignore storage quota
    }
  }
  return record;
}

/* ===========================================================================
   HSK 1 & HSK 2 INSTANT-CORRECTION TRIAL QUIZZES
   =========================================================================== */

export interface HskInstantTrialSet {
  id: string;
  level: "HSK 1" | "HSK 2";
  title: string;
  subtitle: string;
  focusTags: string[];
  questions: HskOfficialQuestion[];
}

export const HSK12_QUICK_TRIALS: HskInstantTrialSet[] = [
  {
    id: "trial-hsk1-tones-time",
    level: "HSK 1",
    title: "اختبار تجريبي HSK 1 (النموذج 1): النغمات والوقت والاستماع السريع",
    subtitle: "تصحيح فوري لكل سؤال مع نطق الصينية، البينيين، وتوضيح فخاخ الأعداد والساعات في المستوى الأول.",
    focusTags: ["النغمات الأربع", "الساعات والأيام", "الاستماع التمهيدي"],
    questions: [
      {
        id: "tr-h1-1-q1",
        number: 1,
        section: "listening",
        subPartLabel: "اختبار تجريبي · استماع الحوار القصير",
        kind: "listening_mcq",
        audioScript: "今天是星期三，明天是星期四，我们明天上午十点在学校见面。",
        audioPinyin: "Jīntiān shì xīngqīsān, míngtiān shì xīngqīsì, wǒmen míngtiān shàngwǔ shídiǎn zài xuéxiào jiànmiàn.",
        prompt: "他们什么时候在学校见面？",
        promptPinyin: "Tāmen shénme shíhou zài xuéxiào jiànmiàn?",
        options: ["A. 星期三上午十点", "B. 星期四上午十点", "C. 星期四下午十点", "D. 星期五上午"],
        answer: "B. 星期四上午十点",
        explanation: "النص يحدد أن غداً هو الخميس (明天是星期四) واللقاء في العاشرة صباحاً (上午十点).",
      },
      {
        id: "tr-h1-1-q2",
        number: 2,
        section: "listening",
        subPartLabel: "اختبار تجريبي · نفي الفعل بالزمن الماضي 没",
        kind: "listening_tf",
        audioScript: "昨天下雨了，所以我没去商店买东西。",
        audioPinyin: "Zuótiān xiàyǔ le, suǒyǐ wǒ méi qù shāngdiàn mǎi dōngxi.",
        prompt: "العبارة: 他昨天去商店买东西了。",
        promptPinyin: "Tā zuótiān qù shāngdiàn mǎi dōngxi le.",
        options: ["对 (صحيح)", "错 (خطأ)"],
        answer: "错 (خطأ)",
        explanation: "أداة النفي في الماضي بالصينية هي 没 (لم أذهب: 没去)، بينما الورقة تثبت الذهاب.",
      },
      {
        id: "tr-h1-1-q3",
        number: 3,
        section: "reading",
        subPartLabel: "اختبار تجريبي · فخاخ النغمات الأربع",
        kind: "reading_mcq",
        prompt: "أي كلمة تعني «يشتري» (mǎi بالنغمة الثالثة) وليس «يبيع» (mài بالنغمة الرابعة)؟",
        promptPinyin: "mǎi vs mài",
        options: ["A. 买 (mǎi)", "B. 卖 (mài)", "C. 读 (dú)", "D. 听 (tīng)"],
        answer: "A. 买 (mǎi)",
        explanation: "النغمة الثالثة 买 (mǎi) = يشتري، أما الرابعة 卖 (mài) = يبيع — فخ كلاسيكي في HSK 1!",
      },
      {
        id: "tr-h1-1-q4",
        number: 4,
        section: "reading",
        subPartLabel: "اختبار تجريبي · أدوات الاستفهام 几 و 多少",
        kind: "reading_cloze",
        prompt: "你今年（　　）岁了？ — «كم عمرك هذه السنة؟»",
        promptPinyin: "Nǐ jīnnián ( ) suì le?",
        options: ["A. 几", "B. 谁", "C. 哪儿", "D. 怎么"],
        answer: "A. 几",
        explanation: "السؤال عن العمر للأطفال أو صغار السن في HSK 1 يكون بصيغة 几岁 (كم عمرك).",
      },
      {
        id: "tr-h1-1-q5",
        number: 5,
        section: "reading",
        subPartLabel: "اختبار تجريبي · التوقيت بالصينية",
        kind: "reading_mcq",
        prompt: "现在是 9:30 (تسع ونصف). كيف تُكتب بالصينية؟",
        options: ["A. 九点半", "B. 半九点", "C. 九分钟", "D. 九点三"],
        answer: "A. 九点半",
        explanation: "الساعة تسبق دائماً كلمة 点، والنصف هو 半 بعدها: 九点半.",
      },
      {
        id: "tr-h1-1-q6",
        number: 6,
        section: "listening",
        subPartLabel: "اختبار تجريبي · السعر والأعداد",
        kind: "listening_mcq",
        audioScript: "这个西瓜二十三块钱，那个苹果八块钱。",
        audioPinyin: "Zhège xīguā èrshísān kuài qián, nàge píngguǒ bā kuài qián.",
        prompt: "西瓜多少钱？",
        promptPinyin: "Xīguā duōshao qián?",
        options: ["A. 8块", "B. 13块", "C. 23块", "D. 32块"],
        answer: "C. 23块",
        explanation: "البطيخة (西瓜) سعرها 23 يواناً (二十三块)، انتبه لعدم الخلط بين 23 و 32.",
      },
    ],
  },
  {
    id: "trial-hsk1-daily-quantifiers",
    level: "HSK 1",
    title: "اختبار تجريبي HSK 1 (النموذج 2): المعدودات والأماكن وردود المحادثة",
    subtitle: "تدريب فوري على أدوات الكمية (个 / 本 / 杯 / 只)، حروف المكان (在 / 里 / 上)، والردود الرسمية.",
    focusTags: ["المعدودات 量词", "الأماكن", "الردود الاجتماعية"],
    questions: [
      {
        id: "tr-h1-2-q1",
        number: 1,
        section: "reading",
        subPartLabel: "اختبار تجريبي · المعدود الصحيح للكتب",
        kind: "reading_cloze",
        prompt: "桌子上有一（　　）汉语书。",
        promptPinyin: "Zhuōzi shàng yǒu yì ( ) Hànyǔ shū.",
        options: ["A. 本", "B. 杯", "C. 岁", "D. 块"],
        answer: "A. 本",
        explanation: "أداة الكمية المخصصة للكتب والمجلات هي 本 (běn).",
      },
      {
        id: "tr-h1-2-q2",
        number: 2,
        section: "reading",
        subPartLabel: "اختبار تجريبي · المعدود الصحيح للمشروبات",
        kind: "reading_cloze",
        prompt: "请给我一（　　）热茶，谢谢！",
        promptPinyin: "Qǐng gěi wǒ yì ( ) rè chá, xièxie!",
        options: ["A. 杯", "B. 本", "C. 只", "D. 家"],
        answer: "A. 杯",
        explanation: "الشاي والماء والحليب توضع في كوب فالمعدود الصحيح هو 杯 (bēi).",
      },
      {
        id: "tr-h1-2-q3",
        number: 3,
        section: "listening",
        subPartLabel: "اختبار تجريبي · تحديد الموقع",
        kind: "listening_mcq",
        audioScript: "男：请问，小猫在哪儿？女：它不在桌子下面，在椅子上面睡觉呢。",
        audioPinyin: "Nán: Qǐngwèn, xiǎo māo zài nǎr? Nǚ: Tā bú zài zhuōzi xiàmiàn, zài yǐzi shàngmiàn shuìjiào ne.",
        prompt: "小猫现在在哪儿？",
        promptPinyin: "Xiǎo māo xiànzài zài nǎr?",
        options: ["A. 桌子上面", "B. 桌子下面", "C. 椅子上面", "D. 门后面"],
        answer: "C. 椅子上面",
        explanation: "نفت المرأة وجودها تحت الطاولة وأكدت أنها نائمة فوق الكرسي (在椅子上面).",
      },
      {
        id: "tr-h1-2-q4",
        number: 4,
        section: "reading",
        subPartLabel: "اختبار تجريبي · مطابقة الرد المناسب",
        kind: "reading_mcq",
        prompt: "问：谢谢你的帮助！ — اختر الرد الصيني القياسي:",
        promptPinyin: "Xièxie nǐ de bāngzhù!",
        options: ["A. 不客气！", "B. 对不起！", "C. 没看见。", "D. 欢迎再来买。"],
        answer: "A. 不客气！",
        explanation: "الرد المباشر على الشكر 谢谢 هو 不客气 (عفواً / لا داعي للشكر).",
      },
      {
        id: "tr-h1-2-q5",
        number: 5,
        section: "listening",
        subPartLabel: "اختبار تجريبي · حالة الطقس والملابس",
        kind: "listening_tf",
        audioScript: "今天很冷，快多穿一件衣服吧。",
        audioPinyin: "Jīntiān hěn lěng, kuài duō chuān yí jiàn yīfu ba.",
        prompt: "العبارة: 今天天气很热。",
        promptPinyin: "Jīntiān tiānqì hěn rè.",
        options: ["对 (صحيح)", "错 (خطأ)"],
        answer: "错 (خطأ)",
        explanation: "الجو بارد (很冷) لذلك ينصح بارتداء ثوب إضافي، وليس حاراً.",
      },
      {
        id: "tr-h1-2-q6",
        number: 6,
        section: "reading",
        subPartLabel: "اختبار تجريبي · جمل الملكية 的",
        kind: "reading_mcq",
        prompt: "这是我爸爸的手机。★ 这句话的意思是：",
        promptPinyin: "Zhè shì wǒ bàba de shǒujī.",
        options: [
          "A. هذا هاتف أبي",
          "B. هذا هاتف أخي",
          "C. هذا حاسوب أبي",
          "D. هذا كتاب أمي",
        ],
        answer: "A. هذا هاتف أبي",
        explanation: "شجرة الإضافة بـ 的: 我爸爸的手机 = هاتف والدي.",
      },
    ],
  },
  {
    id: "trial-hsk2-grammar-connectors",
    level: "HSK 2",
    title: "اختبار تجريبي HSK 2 (النموذج 1): الروابط (因为/虽然) والمقارنة 比",
    subtitle: "تصحيح فوري لأهم قواعد المستوى الثاني: المقارنة بـ 比، استمرار الحدث 正在، والربط المنطقي.",
    focusTags: ["虽然…但是", "المقارنة 比", "حالات الزمن"],
    questions: [
      {
        id: "tr-h2-1-q1",
        number: 1,
        section: "reading",
        subPartLabel: "اختبار تجريبي · مقارنة الصفات 比",
        kind: "reading_cloze",
        prompt: "今天的西瓜（　　）昨天的甜多了。",
        promptPinyin: "Jīntiān de xīguā ( ) zuótiān de tián duō le.",
        options: ["A. 比", "B. 离", "C. 往", "D. 给"],
        answer: "A. 比",
        explanation: "المقارنة بين شيئين متبوعة بصفة + 多了 تستدعي الأداة 比، وتُمنع 很 مع 比.",
      },
      {
        id: "tr-h2-1-q2",
        number: 2,
        section: "listening",
        subPartLabel: "اختبار تجريبي · فخ التنازل 虽然…但是",
        kind: "listening_mcq",
        audioScript: "虽然工作很累，但是我觉得非常快乐，因为学到了很多新东西。",
        audioPinyin: "Suīrán gōngzuò hěn lèi, dànshì wǒ juéde fēicháng kuàilè, yīnwèi xuédào le hěnduō xīn dōngxi.",
        prompt: "说话人对工作感觉怎么样？",
        promptPinyin: "Shuōhuàrén duì gōngzuò gǎnjué zěnmeyàng?",
        options: ["A. 累但不开心", "B. 虽然累但很快乐", "C. 一点儿也不累", "D. 想立刻辞职"],
        answer: "B. 虽然累但很快乐",
        explanation: "الخلاصة تأتي دائماً بعد 但是، وهي الشعور بالسعادة لتعلّم أشياء جديدة.",
      },
      {
        id: "tr-h2-1-q3",
        number: 3,
        section: "reading",
        subPartLabel: "اختبار تجريبي · التمييز بين 正在 و 已经",
        kind: "reading_cloze",
        prompt: "别大声说话，弟弟（　　）睡觉呢。",
        promptPinyin: "Bié dàshēng shuōhuà, dìdi ( ) shuìjiào ne.",
        options: ["A. 正在", "B. 已经", "C. 最", "D. 每"],
        answer: "A. 正在",
        explanation: "وجود 呢 في النهاية والنهي عن رفع الصوت يدل على استمرار النوم الآن: 正在…呢.",
      },
      {
        id: "tr-h2-1-q4",
        number: 4,
        section: "listening",
        subPartLabel: "اختبار تجريبي · فخ الأوقات الزمنية",
        kind: "listening_mcq",
        audioScript: "男：电影几点开始？女：七点半开始，现在才七点十分，我们还有二十分钟。",
        audioPinyin: "Nán: Diànyǐng jǐdiǎn kāishǐ? Nǚ: Qīdiǎn bàn kāishǐ, xiànzài cái qīdiǎn shí fēn...",
        prompt: "现在几点了？",
        promptPinyin: "Xiànzài jǐdiǎn le?",
        options: ["A. 7:00", "B. 7:10", "C. 7:20", "D. 7:30"],
        answer: "B. 7:10",
        explanation: "موعد الفيلم 7:30، لكن الوقت الحالي في الحوار هو 七点十分 (7:10).",
      },
      {
        id: "tr-h2-1-q5",
        number: 5,
        section: "reading",
        subPartLabel: "اختبار تجريبي · حروف المسافة 离",
        kind: "reading_cloze",
        prompt: "我家（　　）公司很近，走路只要十分钟。",
        promptPinyin: "Wǒ jiā ( ) gōngsī hěn jìn, zǒulù zhǐ yào shí fēnzhōng.",
        options: ["A. 离", "B. 比", "C. 从", "D. 向"],
        answer: "A. 离",
        explanation: "قياس المسافة بين مكانين في HSK 2 يستخدم التركيب: A 离 B 很近/很远.",
      },
      {
        id: "tr-h2-1-q6",
        number: 6,
        section: "listening",
        subPartLabel: "اختبار تجريبي · صيغة الأمر المهذب",
        kind: "listening_tf",
        audioScript: "快要考试了，大家一定要多听录音、多做练习题。",
        audioPinyin: "Kuàiyào kǎoshì le, dàjiā yídìng yào duō tīng lùyīn, duō zuò liànxítí.",
        prompt: "العبارة: 考试前应该少做练习。",
        promptPinyin: "Kǎoshì qián yīnggāi shǎo zuò liànxí.",
        options: ["对 (صحيح)", "错 (خطأ)"],
        answer: "错 (خطأ)",
        explanation: "المقطع يوصي بالإكثار من الاستماع والتمارين (多听…多做) وليس الإقلال منها (少做).",
      },
    ],
  },
  {
    id: "trial-hsk2-travel-scenes",
    level: "HSK 2",
    title: "اختبار تجريبي HSK 2 (النموذج 2): السفر والمطار وحوارات المواقف",
    subtitle: "تدريب تفاعلي فوري على مفردات المطار والفندق والعمل مع تصحيح لحظي وتفسير كل قاعدة.",
    focusTags: ["حوارات السفر", "فخاخ النفي", "القراءة السياقية"],
    questions: [
      {
        id: "tr-h2-2-q1",
        number: 1,
        section: "listening",
        subPartLabel: "اختبار تجريبي · حجز التذاكر والفنادق",
        kind: "listening_mcq",
        audioScript: "女：您好，请问这趟飞机几点起飞？男：原定九点二十，因为天气原因，现在推迟到十点十五。",
        audioPinyin: "Nǚ: Nínhǎo, qǐngwèn zhè tàng fēijī jǐdiǎn qǐfēi? Nán: Yuándìng jiǔdiǎn èrshí, yīnwèi tiānqì yuányīn, xiànzài tuīchí dào shídiǎn shíwǔ.",
        prompt: "飞机现在几点起飞？",
        promptPinyin: "Fēijī xiànzài jǐdiǎn qǐfēi?",
        options: ["A. 9:20", "B. 9:50", "C. 10:15", "D. 10:45"],
        answer: "C. 10:15",
        explanation: "كان الموعد الأصلي 9:20 وتأخرت بسبب الطقس إلى 10:15 (推迟到十点十五).",
      },
      {
        id: "tr-h2-2-q2",
        number: 2,
        section: "reading",
        subPartLabel: "اختبار تجريبي · استكمال الحوار",
        kind: "reading_mcq",
        prompt: "问：这件红衬衫有点儿小，可以换一件大一点儿的吗？ — الرد الأنسب:",
        promptPinyin: "Zhè jiàn hóng chènshān yǒudiǎnr xiǎo, kěyǐ huàn yí jiàn dà yìdiǎnr de ma?",
        options: [
          "A. 当然可以，请您稍等一下。",
          "B. 我昨天坐地铁来的。",
          "C. 今天星期五，不下雨。",
          "D. 那本书在桌子上。",
        ],
        answer: "A. 当然可以，请您稍等一下。",
        explanation: "طلب استبدال مقاس أكبر في المتجر يُقابل بالترحيب المهذب: بالتأكيد، انتظر قليلاً.",
      },
      {
        id: "tr-h2-2-q3",
        number: 3,
        section: "reading",
        subPartLabel: "اختبار تجريبي · فخاخ 快要…了",
        kind: "reading_cloze",
        prompt: "已经十一点了，商店（　　）关门了，我们快走吧。",
        promptPinyin: "Yǐjīng shíyī diǎn le, shāngdiàn ( ) guānmén le, wǒmen kuài zǒu ba.",
        options: ["A. 快要", "B. 正在", "C. 以前", "D. 刚才"],
        answer: "A. 快要",
        explanation: "التعبير عن قرب وقوع الحدث قريباً في HSK 2 هو 快要……了 (على وشك أن).",
      },
      {
        id: "tr-h2-2-q4",
        number: 4,
        section: "listening",
        subPartLabel: "اختبار تجريبي · حوار العيادة والصحة",
        kind: "listening_mcq",
        audioScript: "医生：你今天觉得好点儿了吗？病人：好多了，不发烧了，就是还有点儿咳嗽。",
        audioPinyin: "Yīshēng: Nǐ jīntiān juéde hǎo diǎnr le ma? Bìngrén: Hǎo duō le, bù fāshāo le, jiùshì hái yǒudiǎnr késou.",
        prompt: "病人现在怎么样？",
        promptPinyin: "Bìngrén xiànzài zěnmeyàng?",
        options: ["A. 还在发高烧", "B. 好多了，不发烧了", "C. 刚刚生病", "D. 准备去旅游"],
        answer: "B. 好多了，不发烧了",
        explanation: "المريض تحسن كثيراً وزالت الحمى (不发烧了) وبقي سعال خفيف.",
      },
      {
        id: "tr-h2-2-q5",
        number: 5,
        section: "reading",
        subPartLabel: "اختبار تجريبي · جمل السبب والنتيجة",
        kind: "reading_mcq",
        prompt: "因为路上汽车太多，他上午九点半才到公司。★ 他为什么来晚了？",
        promptPinyin: "Yīnwèi lùshang qìchē tài duō, tā shàngwǔ jiǔdiǎn bàn cái dào gōngsī.",
        options: ["A. 路上堵车", "B. 忘了定闹钟", "C. 身体不舒服", "D. 下大雪了"],
        answer: "A. 路上堵车",
        explanation: "كثرة السيارات في الطريق (汽车太多) تعادل 堵车 (ازدحام المرور).",
      },
      {
        id: "tr-h2-2-q6",
        number: 6,
        section: "reading",
        subPartLabel: "اختبار تجريبي · التمييز بين 都 و 也",
        kind: "reading_cloze",
        prompt: "哥哥喜欢打篮球，我（　　）喜欢打篮球。",
        promptPinyin: "Gēge xǐhuan dǎ lánqiú, wǒ ( ) xǐhuan dǎ lánqiú.",
        options: ["A. 也", "B. 最", "C. 真", "D. 别"],
        answer: "A. 也",
        explanation: "لإضافة مشاركة شخص ثانٍ في نفس الفعل نستخدم 也 قبل الفعل مباشرة.",
      },
    ],
  },
];

/* ===========================================================================
   HSK 1 & HSK 2 FREQUENTLY ASKED QUESTIONS (الأسئلة الشائعة)
   =========================================================================== */

export interface HskFaqItem {
  id: string;
  levelTag: "HSK 1" | "HSK 2" | "HSK 1 & 2";
  question: string;
  answer: string;
  proTip: string;
}

export const HSK12_FAQ_ITEMS: HskFaqItem[] = [
  {
    id: "faq-1",
    levelTag: "HSK 1 & 2",
    question: "ما هي أقسام اختبار HSK 1 و HSK 2 الرسمية؟ وهل يوجد قسم للكتابة؟",
    answer:
      "لا يوجد قسم للكتابة (书写) في المستويين الأول والثاني على الإطلاق. يتكون كل من HSK 1 و HSK 2 من قسمين فقط: الاستماع (听力 — من 100 درجة) والقراءة (阅读 — من 100 درجة)، ليصبح المجموع الكلي 200 درجة. يضم HSK 1 عدد 40 سؤالاً (20 استماع + 20 قراءة) خلال نحو 40 دقيقة، بينما يضم HSK 2 عدد 60 سؤالاً (35 استماع + 25 قراءة) خلال نحو 55 دقيقة.",
    proTip: "تستطيع الحصول على 200/200 بمجرد إتقان التمييز السمعي للنغمات وقراءة الرموز الأساسية دون أي عبء كتابي.",
  },
  {
    id: "faq-2",
    levelTag: "HSK 1 & 2",
    question: "كم درجة النجاح الرسمية المطلوبة لاجتياز HSK 1 أو HSK 2؟",
    answer:
      "الدرجة القصوى في كلا الاختبارين هي 200 درجة، والحد الأدنى لاجتياز الاختبار والحصول على الشهادة المعتمدة (合格) هو 120 درجة إجمالية، دون اشتراط حد أدنى منفرد لكل قسم على حدة.",
    proTip: "في مسارنا ندرّبك لتتجاوز 185–200 درجة وليس 120 فقط، لأن ذلك يؤسسك بقوة للانتقال السلس نحو HSK 3 و HSK 4.",
  },
  {
    id: "faq-3",
    levelTag: "HSK 1 & 2",
    question: "هل يظهر التشكيل الصوتي البينيين (Pinyin) مع الرموز الصينية في الامتحان الحقيقي؟",
    answer:
      "نعم! في اختبارات HSK 1 و HSK 2 الرسمية يُكتب البينيين فوق جميع الرموز الصينية (汉字) لمساعدة المتقدمين المبتدئين. ومع ذلك، يختفي البينيين نهائياً بدءاً من HSK 3 فأعلى.",
    proTip: "استخدم «الوضع الحقيقي الموقّت» هنا لإخفاء البينيين وتحدّي نفسك في قراءة الرموز مباشرة — فمن يعتاد قراءة الرموز مبكراً يحصد العلامة الكاملة بسهولة.",
  },
  {
    id: "faq-4",
    levelTag: "HSK 1",
    question: "كم عدد المفردات التي يتطلبها اختبار HSK 1 وفق المعيار الرسمي؟",
    answer:
      "يعتمد اختبار HSK 1 الكلاسيكي على 150 كلمة أساسية (بينما يصل في المعيار المحدّث HSK 3.0 للمستوى الأول إلى نحو 300–500 كلمة متدرجة). تشمل الضمائر، الأعداد من 1 إلى 100، الأيام والأشهر، العائلة، الأكل والشرب، والأفعال اليومية الأساسية.",
    proTip: "ركّز على الفروق النغمية المتشابهة مثل 买 (mǎi يشتري) مقابل 卖 (mài يبيع) و 八 (bā ثمانية) مقابل 爸 (bà أب).",
  },
  {
    id: "faq-5",
    levelTag: "HSK 2",
    question: "ما الفارق الجوهري بين HSK 1 و HSK 2 في صعوبة الأسئلة؟",
    answer:
      "ينتقل HSK 2 من الجمل البسيطة المفردة إلى الحوارات الثنائية من سطرين وثلاثة، مع إدخال أدوات الربط المنطقي (因为…所以 و 虽然…但是)، وأسلوب المقارنة بـ (比)، وتوقيت الإتمام والاستمرار (已经 و 正在 و 快要…了)، وزيادة رصيد المفردات إلى 300 كلمة أساسية.",
    proTip: "في استماع HSK 2 اسمع الجملة حتى نهايتها تماماً؛ فالكلمة التي تسبق 但是 أو 可是 غالباً تكون فخّاً للإجابة الخاطئة.",
  },
  {
    id: "faq-6",
    levelTag: "HSK 1 & 2",
    question: "كم مرة يُعاد قراءة المقطع الصوتي في قسم الاستماع خلال الامتحان الرسمي؟",
    answer:
      "في المستويين HSK 1 و HSK 2 تُقرأ كل فقرة استماع مرتين متتاليتين بوضوح وسرعة متوسطة، على عكس المستويات العليا (HSK 4–6) التي يُقرأ فيها النص مرة واحدة فقط.",
    proTip: "تدرّب أولاً على سرعة 1.0x ثم جرّب 1.15x في محاكينا، وعند قاعة الاختبار ستشعر أن سرعة التسجيل الرسمي بطيئة ومريحة جداً.",
  },
  {
    id: "faq-7",
    levelTag: "HSK 1 & 2",
    question: "هل هناك فرق بين الاختبار الورقي والاختبار الحاسوبي (iBT)، وما مدة صلاحية الشهادة؟",
    answer:
      "المحتوى والدرجة والمعيار الرسمي متطابقة 100% بين الورقي والحاسوبي. تمنح الهيئة الصينية الرسمية (Chinese Testing International) شهادة صالحة مدى الحياة للتوظيف، إلا أن الجامعات الصينية تشترط عند التقديم للمنح والقبول الأكاديمي ألا يتجاوز تاريخ الشهادة عامين.",
    proTip: "التعود على اختيار الإجابات عبر شاشة التوقيت في هذا القسم يماثل تماماً بيئة الامتحان الحاسوبي الرسمي.",
  },
];

/* ===========================================================================
   HSK ERROR ANALYSIS & CORRECT/WRONG STATISTICS ENGINE
   =========================================================================== */

export interface HskErrorLogItem {
  id: string; // stable key: `${level}:${section}:${prompt}`
  level: HskLevelKey;
  section: HskSectionKind;
  subPartLabel: string;
  prompt: string;
  promptPinyin?: string;
  audioScript?: string;
  audioPinyin?: string;
  lastWrongAnswer: string;
  correctAnswer: string;
  explanation: string;
  wrongCount: number;
  lastMissedAt: number;
}

export interface HskBucketStats {
  correct: number;
  wrong: number;
}

export interface HskAnalyticsState {
  totalCorrect: number;
  totalWrong: number;
  bySection: Record<HskSectionKind, HskBucketStats>;
  byLevel: Record<HskLevelKey, HskBucketStats>;
  errorLog: HskErrorLogItem[];
  updatedAt: number;
}

const ANALYTICS_STORAGE_PREFIX = "nearfa-hsk-analytics-v1";

function createEmptyAnalyticsState(): HskAnalyticsState {
  return {
    totalCorrect: 0,
    totalWrong: 0,
    bySection: {
      listening: { correct: 0, wrong: 0 },
      reading: { correct: 0, wrong: 0 },
      writing: { correct: 0, wrong: 0 },
    },
    byLevel: {
      "HSK 1": { correct: 0, wrong: 0 },
      "HSK 2": { correct: 0, wrong: 0 },
      "HSK 3": { correct: 0, wrong: 0 },
      "HSK 4": { correct: 0, wrong: 0 },
      "HSK 5": { correct: 0, wrong: 0 },
      "HSK 6": { correct: 0, wrong: 0 },
      "HSK 7–9": { correct: 0, wrong: 0 },
    },
    errorLog: [],
    updatedAt: 0,
  };
}

function getAnalyticsStorageKey(uid?: string | null): string {
  return `${ANALYTICS_STORAGE_PREFIX}:${uid || "guest"}`;
}

export function readHskAnalytics(uid?: string | null): HskAnalyticsState {
  const base = createEmptyAnalyticsState();
  if (typeof window === "undefined") return base;
  try {
    const raw = window.localStorage.getItem(getAnalyticsStorageKey(uid));
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<HskAnalyticsState>;
    const bySection = { ...base.bySection };
    if (parsed.bySection) {
      (["listening", "reading", "writing"] as const).forEach((sec) => {
        const b = parsed.bySection?.[sec];
        if (b) {
          bySection[sec] = {
            correct: Number(b.correct) || 0,
            wrong: Number(b.wrong) || 0,
          };
        }
      });
    }
    const byLevel = { ...base.byLevel };
    if (parsed.byLevel) {
      for (const lvl of HSK_LEVEL_KEYS) {
        const b = parsed.byLevel?.[lvl];
        if (b) {
          byLevel[lvl] = {
            correct: Number(b.correct) || 0,
            wrong: Number(b.wrong) || 0,
          };
        }
      }
    }
    return {
      totalCorrect: Number(parsed.totalCorrect) || 0,
      totalWrong: Number(parsed.totalWrong) || 0,
      bySection,
      byLevel,
      errorLog: Array.isArray(parsed.errorLog) ? parsed.errorLog.slice(0, 120) : [],
      updatedAt: Number(parsed.updatedAt) || 0,
    };
  } catch {
    return base;
  }
}

function writeHskAnalytics(next: HskAnalyticsState, uid?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getAnalyticsStorageKey(uid), JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(HSK_PAPERS_CHANGE_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

function upsertErrorItem(
  list: HskErrorLogItem[],
  entry: Omit<HskErrorLogItem, "id" | "wrongCount" | "lastMissedAt">,
): HskErrorLogItem[] {
  const id = `${entry.level}:${entry.section}:${entry.prompt.slice(0, 80)}`;
  const now = Date.now();
  const existing = list.find((e) => e.id === id);
  const rest = list.filter((e) => e.id !== id);
  const updated: HskErrorLogItem = {
    ...entry,
    id,
    wrongCount: (existing?.wrongCount ?? 0) + 1,
    lastMissedAt: now,
  };
  return [updated, ...rest].slice(0, 120);
}

export function recordEvaluationToHskAnalytics(
  evalRes: HskPaperEvaluationResult,
  paperQuestions?: HskOfficialQuestion[],
  uid?: string | null,
): void {
  const cur = readHskAnalytics(uid);
  const qMap = new Map<string, HskOfficialQuestion>();
  if (paperQuestions) {
    for (const q of paperQuestions) qMap.set(q.id, q);
  } else {
    const paper = ALL_HSK_OFFICIAL_PAPERS.find((p) => p.id === evalRes.paperId);
    paper?.questions.forEach((q) => qMap.set(q.id, q));
  }

  let errorLog = [...cur.errorLog];
  for (const item of evalRes.items) {
    const secBucket = cur.bySection[item.section];
    const lvlBucket = cur.byLevel[evalRes.level];
    if (item.correct) {
      cur.totalCorrect += 1;
      secBucket.correct += 1;
      lvlBucket.correct += 1;
    } else {
      cur.totalWrong += 1;
      secBucket.wrong += 1;
      lvlBucket.wrong += 1;
      const q = qMap.get(item.questionId);
      if (q) {
        errorLog = upsertErrorItem(errorLog, {
          level: evalRes.level,
          section: item.section,
          subPartLabel: q.subPartLabel,
          prompt: q.prompt,
          promptPinyin: q.promptPinyin,
          audioScript: q.audioScript,
          audioPinyin: q.audioPinyin,
          lastWrongAnswer: item.userAnswer || "لم يُجب",
          correctAnswer: item.expectedAnswer,
          explanation: q.explanation,
        });
      }
    }
  }

  writeHskAnalytics(
    {
      ...cur,
      errorLog,
      updatedAt: Date.now(),
    },
    uid,
  );
}

export function recordTrialQuestionOutcome(
  level: HskLevelKey,
  q: HskOfficialQuestion,
  userAnswer: string,
  correct: boolean,
  uid?: string | null,
): void {
  const cur = readHskAnalytics(uid);
  const secBucket = cur.bySection[q.section];
  const lvlBucket = cur.byLevel[level];

  if (correct) {
    cur.totalCorrect += 1;
    secBucket.correct += 1;
    lvlBucket.correct += 1;
  } else {
    cur.totalWrong += 1;
    secBucket.wrong += 1;
    lvlBucket.wrong += 1;
    cur.errorLog = upsertErrorItem(cur.errorLog, {
      level,
      section: q.section,
      subPartLabel: q.subPartLabel,
      prompt: q.prompt,
      promptPinyin: q.promptPinyin,
      audioScript: q.audioScript,
      audioPinyin: q.audioPinyin,
      lastWrongAnswer: userAnswer || "لم يُجب",
      correctAnswer: q.modelAnswer || q.answer,
      explanation: q.explanation,
    });
  }

  cur.updatedAt = Date.now();
  writeHskAnalytics(cur, uid);
}

export function removeHskErrorEntry(errorId: string, uid?: string | null): void {
  const cur = readHskAnalytics(uid);
  writeHskAnalytics(
    {
      ...cur,
      errorLog: cur.errorLog.filter((e) => e.id !== errorId),
      updatedAt: Date.now(),
    },
    uid,
  );
}

export function clearHskErrorLog(uid?: string | null): void {
  const cur = readHskAnalytics(uid);
  writeHskAnalytics(
    {
      ...cur,
      errorLog: [],
      updatedAt: Date.now(),
    },
    uid,
  );
}

export function resetHskAnalytics(uid?: string | null): void {
  writeHskAnalytics(createEmptyAnalyticsState(), uid);
}

