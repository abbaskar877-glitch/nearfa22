import type {
  ExamGrammarDrill,
  ExamListeningBlock,
  ExamReadingPassage,
  ExamSentenceBuildSpec,
  ExamSpeakingCue,
  ExamVocabItem,
  ExamWritingPrompt,
} from "../types";

export const HSK_DOMAINS: Array<{ title: string; arabic: string; hskRange: string }> = [
  { title: "Everyday Mandarin & Tones", arabic: "الحياة اليومية والنغمات الأربع", hskRange: "HSK 1–2" },
  { title: "Campus, Transit & Workplaces", arabic: "الجامعة والمواصلات وبيئة العمل", hskRange: "HSK 3" },
  { title: "Society, Tech & Commerce", arabic: "المجتمع والتقنية والتجارة الحديثة", hskRange: "HSK 4" },
  { title: "Media, Culture & Economics", arabic: "الصحافة والثقافة والاقتصاد الصيني", hskRange: "HSK 5" },
  { title: "Academic Research & Idioms", arabic: "الأبحاث الأكاديمية والأمثال الكلاسيكية", hskRange: "HSK 6" },
  { title: "Policy, Law & Global Affairs", arabic: "السياسات العامة والقانون والشؤون الدولية", hskRange: "HSK 7–8" },
  { title: "Classical Rhetoric & HSK 9 Synthesis", arabic: "البلاغة الصينية المتقدمة ومعيار HSK 9", hskRange: "HSK 9" },
];

type TaggedHskVocab = Omit<ExamVocabItem, "id"> & { minHsk: number };

const HSK_TAGGED_POOL: TaggedHskVocab[] = [
  // HSK 1–2 Foundation
  {
    minHsk: 1,
    term: "准备",
    reading: "zhǔnbèi",
    toneOrTag: "HSK 1–2 · Verb",
    arabic: "يستعدّ / يُحضّر لـ",
    collocation: "做好准备 (zuò hǎo zhǔnbèi)",
    contextSentence: "明天上午九点有汉语考试，我今天晚上要好好准备。",
    contextArabic: "غداً الساعة التاسعة صباحاً لدينا امتحان صيني، لذا سأستعد جيداً الليلة.",
    examTip: "النبرة الثالثة zhǔn + الرابعة bèi؛ كلمة أساسية في HSK 1–3.",
  },
  {
    minHsk: 1,
    term: "虽然",
    reading: "suīrán",
    toneOrTag: "HSK 2 · Conjunction",
    arabic: "على الرغم من أن (تتبعها 但是)",
    collocation: "虽然……，但是……",
    contextSentence: "虽然今天的雨很大，但是大家还是准时来上课了。",
    contextArabic: "على الرغم من شدة المطر اليوم، حضر الجميع إلى الدرس في الموعد المحدد.",
    examTip: "في الصينية لا تأتي 但 بعد 因为؛ الصواب ربط 虽然 مع 但是.",
  },
  {
    minHsk: 1,
    term: "因为",
    reading: "yīnwèi",
    toneOrTag: "HSK 2 · Conjunction",
    arabic: "لأن / بسبب (تتبعها 所以)",
    collocation: "因为……，所以……",
    contextSentence: "因为路上有交通拥堵，所以我坐地铁去机场。",
    contextArabic: "بسبب وجود ازدحام مروري في الطريق، استقللت المترو إلى المطار.",
    examTip: "يُمنع جمع 因为…所以 في أسلوب HSK 6 الرسمي إلا في التعليم الأساسي HSK 2–3.",
  },
  {
    minHsk: 1,
    term: "已经",
    reading: "yǐjīng",
    toneOrTag: "HSK 2 · Adverb",
    arabic: "بالفعل / قد حدث مسبقاً",
    collocation: "已经完成了",
    contextSentence: "火车十分钟以前就已经开了，我们坐下一班吧。",
    contextArabic: "انطلق القطار بالفعل قبل عشر دقائق، فلنستقل الرحلة التالية.",
    examTip: "تأتي 已经 دائماً قبل الفعل وتنتهي الجملة بـ 了 في زمن الإتمام.",
  },
  {
    minHsk: 2,
    term: "决定",
    reading: "juédìng",
    toneOrTag: "HSK 3 · Verb / Noun",
    arabic: "يقرّر / قرار حاسم",
    collocation: "做出决定 (zuòchū juédìng)",
    contextSentence: "经过反复考虑，他决定明年去上海大学读研究生。",
    contextArabic: "بعد تفكير مطوّل، قرر الالتحاق بجامعة شنغهاي للدراسات العليا العام المقبل.",
    examTip: "تأتي فعلاً (يقرر) واسماً (قرار: 一个重要决定).",
  },
  {
    minHsk: 2,
    term: "必须",
    reading: "bìxū",
    toneOrTag: "HSK 3 · Modal Adverb",
    arabic: "لا بدّ / يجب إلزاماً",
    collocation: "必须遵守规定",
    contextSentence: "进入图书馆之前，所有人都必须出示有效证件。",
    contextArabic: "قبل دخول المكتبة، يجب على الجميع إبراز بطاقة هوية سارية.",
    examTip: "انتبه للفارق: 必须 (لا بد أن + فعل) مقابل 必需 (ضروري اسمي: 必需品).",
  },
  {
    minHsk: 3,
    term: "解决",
    reading: "jiějué",
    toneOrTag: "HSK 3 · Verb",
    arabic: "يحلّ (مشكلة / خلافاً)",
    collocation: "解决问题 (jiějué wèntí)",
    contextSentence: "只要双方坦诚沟通，这个问题其实不难解决。",
    contextArabic: "ما دام الطرفان يتواصلان بصراحة، فهذه المشكلة ليست صعبة الحل في الواقع.",
    examTip: "تتلازم حصراً مع 问题 (مشكلة)، 困难 (صعوبة)، 矛盾 (خلاف).",
  },
  {
    minHsk: 3,
    term: "影响",
    reading: "yǐngxiǎng",
    toneOrTag: "HSK 3 · Verb / Noun",
    arabic: "يؤثّر في / تأثير",
    collocation: "产生深远影响 (chǎnshēng shēnyuǎn yǐngxiǎng)",
    contextSentence: "人工智能的普及正在对全球就业市场产生深远的影响。",
    contextArabic: "يُحدث انتشار الذكاء الاصطناعي تأثيراً عميق المدى في سوق العمل العالمي.",
    examTip: "التركيب الذهبي في HSK 5+: 对……产生深远影响.",
  },
  {
    minHsk: 3,
    term: "变化",
    reading: "biànhuà",
    toneOrTag: "HSK 3 · Noun / Verb",
    arabic: "تغيّر / تحوّل ملحوظ",
    collocation: "发生巨大变化",
    contextSentence: "这几年，这座城市的交通条件发生了很大的变化。",
    contextArabic: "خلال هذه السنوات، شهدت أوضاع المرور في هذه المدينة تغيراً كبيراً.",
    examTip: "الفعل الملازم لـ 变化 هو 发生 (يطرأ تغير)، وليس 做.",
  },
  {
    minHsk: 3,
    term: "习惯",
    reading: "xíguàn",
    toneOrTag: "HSK 3 · Noun / Verb",
    arabic: "عادة مكتسبة / يعتاد على",
    collocation: "养成良好习惯",
    contextSentence: "每天早睡早起，逐渐养成健康的生活习惯。",
    contextArabic: "النوم والاستيقاظ باكراً كل يوم يرسّخ تدريجياً عادات صحية في الحياة.",
    examTip: "الفعل الصحيح مع العادة هو 养成 (يرسخ عادة).",
  },
  // HSK 4–5 Core Academic & Workplace
  {
    minHsk: 4,
    term: "效率",
    reading: "xiàolǜ",
    toneOrTag: "HSK 4 · Noun",
    arabic: "الكفاءة / الفاعلية الإنتاجية",
    collocation: "提高工作效率 (tígāo gōngzuò xiàolǜ)",
    contextSentence: "改进工作方法以后，整个团队的工作效率明显提高了。",
    contextArabic: "بعد تطوير أساليب العمل، ارتفعت كفاءة الفريق بأكمله بشكل ملحوظ.",
    examTip: "المصطلح الأكثر تكراراً في نصوص العمل والاقتصاد في HSK 4–6; انتبه للنبرة الرابعة xiào + lǜ.",
  },
  {
    minHsk: 4,
    term: "逐渐",
    reading: "zhújiàn",
    toneOrTag: "HSK 4 · Adverb",
    arabic: "تدريجياً / شيئاً فشيئاً",
    collocation: "逐渐适应 (zhújiàn shìyìng)",
    contextSentence: "随着时间的推移，他逐渐适应了北京快节奏的生活。",
    contextArabic: "مع مرور الوقت، تأقلم تدريجياً مع نمط الحياة السريع في بكين.",
    examTip: "يشير إلى التغير التدريجي مع الزمن ويظهر كثيراً مع 随着 (suízhe).",
  },
  {
    minHsk: 4,
    term: "克服",
    reading: "kèfú",
    toneOrTag: "HSK 5 · Verb",
    arabic: "يتغلب على (صعوبة / عائق)",
    collocation: "克服困难 (kèfú kùnnan)",
    contextSentence: "只有冷静分析原因，我们才能彻底克服眼前的困难。",
    contextArabic: "فقط عبر التحليل الهادئ للأسباب يمكننا التغلب تماماً على الصعوبات الحالية.",
    examTip: "يُستخدم دائماً مع الصعوبات أو الخوف أو العقبات، وليس مع الخصوم البشر.",
  },
  {
    minHsk: 4,
    term: "鼓励",
    reading: "gǔlì",
    toneOrTag: "HSK 4 · Verb / Noun",
    arabic: "يشجع / تحفيز",
    collocation: "大力鼓励创新 (dàlì gǔlì chuàngxīn)",
    contextSentence: "学校应该鼓励学生多提问题，而不是只背标准答案。",
    contextArabic: "ينبغي للمدارس تشجيع الطلبة على طرح الأسئلة بدلاً من الاكتفاء بحفظ الإجابات الجاهزة.",
    examTip: "قارن بينه وبين 支持 (يدعم) و 表扬 (يمدح) في أسئلة الاختيار المتعدد.",
  },
  {
    minHsk: 4,
    term: "明显",
    reading: "míngxiǎn",
    toneOrTag: "HSK 4 · Adjective",
    arabic: "واضح / ملحوظ بشدة",
    collocation: "取得明显成效 (qǔdé míngxiǎn chéngxiào)",
    contextSentence: "经过半年的系统训练，他的汉语听力水平有了明显的进步。",
    contextArabic: "بعد نصف عام من التدريب المنهجي، حقق مستواه في الاستماع الصيني تقدماً ملحوظاً.",
    examTip: "الفرق بينه وبين 显然: تأتي 明显 صفة توصف الاسم مباشرة (明显的进步).",
  },
  {
    minHsk: 4,
    term: "保持",
    reading: "bǎochí",
    toneOrTag: "HSK 4 · Verb",
    arabic: "يحافظ على (الهدوء / التواصل / المستوى)",
    collocation: "保持平衡 (bǎochí pínghéng)",
    contextSentence: "在紧张的考试过程中，保持冷静的头脑尤为关键。",
    contextArabic: "أثناء ضغط الامتحان الشديد، يُعد الحفاظ على هدوء الذهن أمراً بالغ الأهمية.",
    examTip: "يتلازم مع 冷静 (هدوء)، 联系 (تواصل)، 平衡 (توازن).",
  },
  {
    minHsk: 4,
    term: "经验",
    reading: "jīngyàn",
    toneOrTag: "HSK 4 · Noun",
    arabic: "خبرة عملية مكتسبة",
    collocation: "积累丰富经验 (jīlěi fēngfù jīngyàn)",
    contextSentence: "他结合多年的实践经验，提出了一套切实可行的方案。",
    contextArabic: "جمع بين خبرته العملية الممتدة لسنوات وطرح خطة عملية قابلة للتطبيق.",
    examTip: "فخ شائع: 经验 (خبرة عمل) مقابل 经历 (تجربة حياتية يمر بها الشخص).",
  },
  {
    minHsk: 4,
    term: "尽管",
    reading: "jǐnguǎn",
    toneOrTag: "HSK 4 · Conjunction",
    arabic: "على الرغم من أن (تتبعها 但是 غالباً)",
    collocation: "尽管……，但是……",
    contextSentence: "尽管前期投入资金较大，但从长远来看这项工程非常划算。",
    contextArabic: "رغم كبر التمويل الأولي، فإن هذا المشروع مجدٍ اقتصادياً للغاية على المدى البعيد.",
    examTip: "احذر وضع 因为 مع 尽管 في جملة واحدة؛ تتقارن 尽管 حصراً مع 但是 أو 还是.",
  },
  {
    minHsk: 4,
    term: "因此",
    reading: "yīncǐ",
    toneOrTag: "HSK 4 · Conjunction",
    arabic: "ولذلك / بناءً عليه",
    collocation: "由于……，因此……",
    contextSentence: "这座城市地铁网络十分发达，因此很少出现严重堵车。",
    contextArabic: "شبكة المترو في هذه المدينة متطورة جداً، ولذلك نادراً ما يحدث ازدحام مروري خانق.",
    examTip: "أرفع أسلوباً من 所以 في الكتابة الأكاديمية HSK 5–9.",
  },
  // HSK 5–6 Idioms, Press & Academic
  {
    minHsk: 5,
    term: "趋势",
    reading: "qūshì",
    toneOrTag: "HSK 5 · Noun",
    arabic: "اتجاه عام / مسار تطوّر",
    collocation: "不可逆转的趋势 (bùkě nìzhuǎn de qūshì)",
    contextSentence: "绿色能源替代传统化石燃料已成为全球必然的发展趋势。",
    contextArabic: "أصبح إحلال الطاقة الخضراء محل الوقود الأحفوري اتجاهاً عالمياً حتمياً.",
    examTip: "مفتاح رئيسي في مقالات الرسم البياني وتحليل المستقبل في HSK 5–9.",
  },
  {
    minHsk: 5,
    term: "客观",
    reading: "kèguān",
    toneOrTag: "HSK 5 · Adjective",
    arabic: "موضوعي / محايد بعيداً عن التحيز",
    collocation: "客观评价 (kèguān píngjià)",
    contextSentence: "我们在分析任何社会现象时，都应当保持客观公正的态度。",
    contextArabic: "عند تحليلنا لأي ظاهرة اجتماعية، ينبغي أن نلتزم بموقف موضوعي وعادل.",
    examTip: "مضادها الأساسي 主观 (zhǔguān = ذاتي/شخصي).",
  },
  {
    minHsk: 5,
    term: "措施",
    reading: "cuòshī",
    toneOrTag: "HSK 5 · Noun",
    arabic: "إجراء / تدبير عملي",
    collocation: "采取有效措施 (cǎiqǔ yǒuxiào cuòshī)",
    contextSentence: "有关部门必须尽快采取有效措施，防止环境继续恶化。",
    contextArabic: "يجب على الجهات المعنية اتخاذ تدابير فعالة بأسرع وقت لمنع استمرار تدهور البيئة.",
    examTip: "الفعل الصحيح مع 措施 هو 采取 (يتخذ) — خطأ شائع في الاختبار استخدام 做.",
  },
  {
    minHsk: 5,
    term: "缓解",
    reading: "huǎnjiě",
    toneOrTag: "HSK 5 · Verb",
    arabic: "يُخفف من حدة (الازدحام / التوتر / الضغط)",
    collocation: "缓解交通压力",
    contextSentence: "增设快速公交专线有效地缓解了早高峰的拥堵压力。",
    contextArabic: "أسهمت إضافة خطوط الحافلات السريعة بفاعلية في تخفيف ضغط ازدحام ذروة الصباح.",
    examTip: "المرادف الرسمي الأول لكلمة mitigate في HSK 5–9.",
  },
  {
    minHsk: 5,
    term: "一举两得",
    reading: "yī jǔ liǎng dé",
    toneOrTag: "HSK 5 · Chengyu",
    arabic: "ضرب عصفورين بحجر واحد (مكسبان بفعل واحد)",
    collocation: "可谓一举两得",
    contextSentence: "骑自行车上班既锻炼了身体，又减少了碳排放，可谓一举两得。",
    contextArabic: "الذهاب للعمل بالدراجة يقوي الجسم ويقلل الانبعاثات معاً؛ إنها فائدة مزدوجة بخطوة واحدة.",
    examTip: "مثالي لأسئلة القراءة المقارنة والكتابة التعبيرية في HSK 5–9.",
  },
  {
    minHsk: 6,
    term: "事半功倍",
    reading: "shì bàn gōng bèi",
    toneOrTag: "HSK 6 · Chengyu",
    arabic: "نتائج مضاعفة بنصف الجهد (ذكاء المنهج)",
    collocation: "达到事半功倍的效果",
    contextSentence: "只要掌握了科学的学习规律，就能达到事半功倍的效果。",
    contextArabic: "ما دمت أتقنت القواعد العلمية للتعلّم، فستحقق نتائج مضاعفة بنصف الجهد.",
    examTip: "مثل Chengyu ذهبي للمرحلة HSK 5–9؛ عكسه 事倍功半 (جهد مضاعف بنتيجة هزيلة).",
  },
  {
    minHsk: 6,
    term: "循序渐进",
    reading: "xún xù jiàn jìn",
    toneOrTag: "HSK 6 · Chengyu",
    arabic: "التدرّج المنطقي خطوة بخطوة",
    collocation: "坚持循序渐进的原则",
    contextSentence: "语言学习需要循序渐进，切忌急于求成。",
    contextArabic: "يتطلب تعلم اللغات التدرج خطوة بخطوة، وتجنب الاستعجال في قطف الثمار.",
    examTip: "يظهر باستمرار في نصوص التربية والتطوير المهني في HSK 6–9.",
  },
  {
    minHsk: 6,
    term: "显著",
    reading: "xiǎnzhù",
    toneOrTag: "HSK 6 · Adjective",
    arabic: "بارز / جليّ (أعلى رسمية من 明显)",
    collocation: "取得显著进展",
    contextSentence: "近年来，清洁能源发电占比取得了十分显著的提升。",
    contextArabic: "شهدت حصة توليد الطاقة النظيفة في السنوات الأخيرة ارتفاعاً بارزاً للغاية.",
    examTip: "مكافئ Band 9 الرسمي لـ 'marked / significant' في أبحاث HSK 7–9.",
  },
  {
    minHsk: 6,
    term: "严谨",
    reading: "yánjǐn",
    toneOrTag: "HSK 6 · Adjective",
    arabic: "صارم منهجياً / دقيق للغاية",
    collocation: "治学态度严谨",
    contextSentence: "这份研究报告数据翔实，逻辑严谨，极具说服力。",
    contextArabic: "يتميز هذا التقرير البحثي ببيانات وافية ومنطق صارم دقيق، مما يجعله شديد الإقناع.",
    examTip: "توصف بها الأبحاث والمنطق والعقود القانونية.",
  },
  {
    minHsk: 6,
    term: "潜移默化",
    reading: "qián yí mò huà",
    toneOrTag: "HSK 6 · Chengyu",
    arabic: "تأثير خفيّ عميق يتراكم بصمت",
    collocation: "受到潜移默化的影响",
    contextSentence: "家庭阅读氛围对孩子思维方式的培养起着潜移默化的作用。",
    contextArabic: "تؤدي أجواء القراءة العائلية دوراً عميقاً يتراكم بهدوء في صياغة تفكير الطفل.",
    examTip: "مثل أدبي بارز يختبر الفهم السياقي في المستوى الخامس فما فوق.",
  },
  {
    minHsk: 6,
    term: "切实",
    reading: "qièshí",
    toneOrTag: "HSK 6 · Adverb / Adjective",
    arabic: "عمليّ وواقعيّ قابل للتنفيذ",
    collocation: "切实可行的方案",
    contextSentence: "我们需要的不是空洞的口号，而是切实可行的具体行动。",
    contextArabic: "ما نحتاج إليه ليس شعارات جوفاء، بل خطوات عملية ملموسة قابلة للتنفيذ.",
    examTip: "نطق qièshí بالنبرة الرابعة ثم الثانية؛ يتلازم بقوة مع 可行 و 保障.",
  },
  // HSK 7–9 Elite Policy & Classical Rhetoric
  {
    minHsk: 7,
    term: "统筹",
    reading: "tǒngchóu",
    toneOrTag: "HSK 7–9 · Verb",
    arabic: "ينسّق شمولياً / يوازن بين الأولويات",
    collocation: "统筹规划与发展",
    contextSentence: "政府需要统筹经济发展与生态保护之间的长期关系。",
    contextArabic: "تحتاج الحكومة إلى التنسيق الشمولي بين التنمية الاقتصادية وحماية البيئة على المدى الطويل.",
    examTip: "كلمة محورية في نصوص السياسات العامة HSK 7–9.",
  },
  {
    minHsk: 7,
    term: "权衡",
    reading: "quánhéng",
    toneOrTag: "HSK 7–9 · Verb",
    arabic: "يوازن ويقارن بين المزايا والتكاليف",
    collocation: "权衡利弊 (quánhéng lìbì)",
    contextSentence: "在做出重大战略决策前，领导者必须仔细权衡利弊。",
    contextArabic: "قبل اتخاذ أي قرار استراتيجي مصيري، ينبغي للقادة الموازنة الدقيقة بين المنافع والمخاطر.",
    examTip: "عبارة 权衡利弊 تُستخدم في المناقشات الأكاديمية الرفيعة HSK 7–9.",
  },
  {
    minHsk: 7,
    term: "凸显",
    reading: "tūxiǎn",
    toneOrTag: "HSK 7–9 · Verb",
    arabic: "يُبرز بوضوح لافت / يسلط الضوء على",
    collocation: "进一步凸显了矛盾",
    contextSentence: "最新调查数据进一步凸显了区域教育资源均衡配置的重要性。",
    contextArabic: "سلطت بيانات المسح الحديثة الضوء بوضوح أكبر على أهمية التوزيع المتوازن للموارد التعليمية.",
    examTip: "أدق من 显示 عند وصف تناقض أو أهمية متزايدة.",
  },
  {
    minHsk: 7,
    term: "毋庸置疑",
    reading: "wú yōng zhì yí",
    toneOrTag: "HSK 8–9 · Chengyu",
    arabic: "مما لا يرقى إليه الشك / بلا أدنى ريب",
    collocation: "这是毋庸置疑的事实",
    contextSentence: "毋庸置疑，跨文化交流能力的培养已成为高等教育的核心议题。",
    contextArabic: "مما لا شك فيه أن تنمية مهارات التواصل بين الثقافات أصبحت محوراً أساسياً للتعليم العالي.",
    examTip: "افتتاحية قوية جداً لمقالات HSK 7–9 الأكاديمية.",
  },
  {
    minHsk: 8,
    term: "契机",
    reading: "qìjī",
    toneOrTag: "HSK 8–9 · Noun",
    arabic: "منعطف تاريخي / فرصة سانحة للتحول",
    collocation: "以此为契机",
    contextSentence: "此次国际会议为各国深化绿色技术合作提供了重要契机。",
    contextArabic: "وفّر هذا المؤتمر الدولي منعطفاً مهماً لتعميق تعاون الدول في التقنيات الخضراء.",
    examTip: "أعلى من 机会 بمراحل في الكتابة الدبلوماسية والعلمية.",
  },
  {
    minHsk: 9,
    term: "革故鼎新",
    reading: "gé gù dǐng xīn",
    toneOrTag: "HSK 9 · Classical Chengyu",
    arabic: "نبذ البالي وبناء الجديد / الإصلاح الجذري",
    collocation: "秉持革故鼎新的魄力",
    contextSentence: "在数字变革浪潮下，传统制造业唯有革故鼎新才能赢得竞争优势。",
    contextArabic: "في موجة التحول الرقمي، لا تظفر الصناعات التقليدية بالتفوق إلا بالإصلاح والتجديد الجذري.",
    examTip: "من أعلى تعابير HSK 9 في القراءة والبلاغة الرسمية.",
  },
];

export const HSK_VOCAB_POOL: Omit<ExamVocabItem, "id">[] = HSK_TAGGED_POOL.map(
  ({ minHsk: _omit, ...rest }) => rest,
);

/**
 * Selects HSK vocabulary tailored to the learner's stage tier (HSK 1 -> HSK 9)
 * so early stages anchor tones and core grammar while later stages drill 病句/成语/HSK 3.0.
 */
export function getHskVocabForStage(stageNumber: number): Omit<ExamVocabItem, "id">[] {
  const tierLevel = Math.min(9, Math.max(1, Math.ceil(stageNumber / 30)));
  const matched = HSK_TAGGED_POOL.filter(
    (w) => w.minHsk <= Math.min(9, tierLevel + 1) && w.minHsk >= Math.max(1, tierLevel - 3),
  );
  const pool = matched.length >= 10 ? matched : HSK_TAGGED_POOL;
  return pool.map(({ minHsk: _omit, ...rest }) => rest);
}

export const HSK_GRAMMAR_DRILLS: ExamGrammarDrill[] = [
  {
    category: "的 vs 得 vs 地 (Three 'de' Particles)",
    prompt: "اختر أداة الوصف الصحيحة التي تسبق الفعل وتصف طريقة أدائه (الظرف):",
    snippet: "她非常认真____记下了老师的每一句话。",
    options: ["地 (de)", "的 (de)", "得 (de)", "了 (le)"],
    answer: "地 (de)",
    explanation: "تُستخدم 地 لربط الصفة بالفعل الواقع بعدها (ظرف الطريقة: 认真地记)، بينما 的 للاسم و 得 بعد الفعل للنتيجة.",
  },
  {
    category: "Complement of Degree (得)",
    prompt: "أكمل الجملة لتعبير «يتحدث الصينية بطلاقة بالغة»:",
    snippet: "他的汉语说____非常流利。",
    options: ["得", "地", "的", "着"],
    answer: "得",
    explanation: "لتقييم درجة أداء الفعل بعده نستخدم الفعل + 得 + الصفة: 说得非常流利.",
  },
  {
    category: "把 vs 被 Sentence Order",
    prompt: "اختر الجملة الصينية الصحيحة قواعدياً لتعبير «لقد أصلح المهندس النظام بالكامل»:",
    options: [
      "工程师已经把系统彻底修好了。",
      "工程师已经把彻底修好了系统。",
      "工程师把系统没有修好了。",
      "系统已经把工程师修好了。",
    ],
    answer: "工程师已经把系统彻底修好了。",
    explanation: "في بنية 把 يسبق الظرفُ الفعلَ بعد المفعول به، ولا بد أن ينتهي الفعل بنتيجة مكتملة مثل 好/完 + 了.",
  },
  {
    category: "被 Passive Structure",
    prompt: "أي صيغة صحيحة للمبني للمجهول بمعنى «لقد تأجلت الرحلة بسبب سوء الطقس»؟",
    options: [
      "由于天气原因，航班被推迟了。",
      "由于天气原因，被航班推迟了。",
      "由于天气原因，航班把推迟了。",
      "由于天气原因，航班被推迟没有。",
    ],
    answer: "由于天气原因，航班被推迟了。",
    explanation: "في بنية 被 يتصدر المتأثر (الرحلة 航班) ثم 被 ثم الفعل ونتيجته 推迟了.",
  },
  {
    category: "HSK 6 病句 (Error Spotting #1)",
    prompt: "حدّد الجملة السليمة الخالية من تكرار أو تضارب السبب والنتيجة (病句):",
    options: [
      "由于准备十分充分，他在答辩中表现得非常从容。",
      "由于准备十分充分的原因，所以他在答辩中表现从容。",
      "虽然准备十分充分，因此他在答辩中表现从容。",
      "通过这次辩论，使我深刻认识到了严谨逻辑的价值。",
    ],
    answer: "由于准备十分充分，他在答辩中表现得非常从容。",
    explanation: "الاختبار الصيني يحذف درجات على دمج 由于…的原因 أو 虽然…因此 أو حذف الفاعل عبر دمج 通过…使.",
  },
  {
    category: "HSK 6 病句 (Error Spotting #2 — Subjectless Trap)",
    prompt: "اختر الجملة الوحيدة الخالية من خطأ حذف الفاعل أو خلط الفعل بالمفعول:",
    options: [
      "这次实地调研让我深刻体会到了基层工作的艰辛。",
      "通过这次实地调研，使我深刻体会到了基层工作的艰辛。",
      "是否保持严谨的态度，是决定实验成功的关键。",
      "大家应当防止不要再犯类似的低级错误。",
    ],
    answer: "这次实地调研让我深刻体会到了基层工作的艰辛。",
    explanation: "تجنب النفي المزدوج الخاطئ (防止不要)، وتجنب عدم التطابق في وجهين مقابل وجه واحد (是否 مقابل 成功)، وجمع 通过…使.",
  },
  {
    category: "Measure Words (量词)",
    prompt: "أي أداة عدّ (Measure Word) تسبق كلمة 方案 (خطة) وكلمة 建议 (اقتراح) بدقة في HSK 5–9؟",
    snippet: "公司采纳了一____切实可行的改革方案。",
    options: ["项 (xiàng)", "张 (zhāng)", "件 (jiàn)", "条 (tiáo)"],
    answer: "项 (xiàng)",
    explanation: "تُستخدم 项 مع الخطط والمشاريع واللوائح والسياسات (一项方案 / 一项政策 / 一项规定).",
  },
  {
    category: "Formal Conjunction Pair",
    prompt: "أكمل الربط الأكاديمي الصحيح للتنازل والاستدراك:",
    snippet: "____这项技术成本较高，____它能大幅降低长期能耗。",
    options: ["尽管 / 但是", "因为 / 但是", "哪怕 / 因此", "不仅 / 相反"],
    answer: "尽管 / 但是",
    explanation: "尽管 (رغم أن) تتطابق حصراً مع 但是 أو 然而 في جملة الجواب.",
  },
  {
    category: "Result Complement vs Potential Complement",
    prompt: "اختر التركيب الصحيح للمعنى «لن يتمكن أحد من إنهاء القراءة خلال ساعة»:",
    options: [
      "一个小时之内肯定看不完。",
      "一个小时之内肯定没看完。",
      "一个小时之内肯定不看完。",
      "一个小时之内肯定看完了得。",
    ],
    answer: "一个小时之内肯定看不完。",
    explanation: "صيغة الاستطاعة السلبية المستقبلية تُصاغ بـ Verb + 不 + Complement (看不完 = لا يستطيع إتمام قراءته).",
  },
  {
    category: "HSK 7–9 Register Precision",
    prompt: "أي تعبير يرتقي بأسلوب الكتابة الصينية الرسمية مكان «很多地方都有问题»؟",
    options: [
      "多个环节暴露出不容忽视的结构性短板。",
      "好多地方出了挺多不大不小的麻烦事儿。",
      "非常多地方有太多太多不好东西。",
      "几乎每天全都有非常巨大的坏问题。",
    ],
    answer: "多个环节暴露出不容忽视的结构性短板。",
    explanation: "تستبدل كتابة HSK 7–9 اللغة العامية بتراكيب اسمية رصينة مثل 结构性短板 (نقاط ضعف هيكلية).",
  },
];

export const HSK_SENTENCE_BUILDS: ExamSentenceBuildSpec[] = [
  {
    arabicMeaning: "على الرغم من أن المطر غزير اليوم، حضر الجميع في الموعد.",
    grammarPoint: "虽然……，但是…… (HSK 2–3)",
    tokens: ["虽然", "今天", "雨很大，", "但是", "大家", "还是", "准时", "到了。"],
  },
  {
    arabicMeaning: "لقد أنهيت قراءة هذا الكتاب بالفعل قبل ثلاثة أيام.",
    grammarPoint: "把 + 已经 + 完 + 了 (HSK 3)",
    tokens: ["我", "三天前", "就已经", "把", "这本书", "全部", "看完了。"],
  },
  {
    arabicMeaning: "على الرغم من كبر التحديات، واصل الفريق المضي قدماً بثبات.",
    grammarPoint: "尽管……，但是…… (HSK 4–6)",
    tokens: ["尽管", "困难重重，", "但是", "团队", "依然", "稳步", "向前", "推进。"],
  },
  {
    arabicMeaning: "لقد أسهم هذا الإجراء بفاعلية في تخفيف الازدحام المروري.",
    grammarPoint: "结果状语 + 缓解 (HSK 5)",
    tokens: ["这项", "措施", "有效地", "缓解了", "城市的", "交通", "拥堵", "压力。"],
  },
  {
    arabicMeaning: "ينبغي للمدارس أن تضع الخطط وفق خصائص كل طالب.",
    grammarPoint: "应当 + 因材施教 (HSK 6)",
    tokens: ["学校", "应当", "因材施教，", "激发", "每位", "学生的", "内在", "潜能。"],
  },
  {
    arabicMeaning: "ما إن وصلنا إلى المحطة حتى انطلقت الحافلة مباشرة.",
    grammarPoint: "一……就…… (HSK 3–4)",
    tokens: ["我们", "刚一", "到车站，", "最后一班", "班车", "就", "刚好", "发车了。"],
  },
  {
    arabicMeaning: "فقط عبر الممارسة المستمرة تتراكم الخبرة العملية الحقيقية.",
    grammarPoint: "只有……才…… (HSK 4–5)",
    tokens: ["只有", "通过", "持续", "实践，", "才能", "积累", "宝贵的", "经验。"],
  },
  {
    arabicMeaning: "أثارت هذه السياسة نقاشاً واسعاً بين الخبراء والمواطنين.",
    grammarPoint: "引发 + 广泛讨论 (HSK 6–9)",
    tokens: ["该", "政策", "迅速", "引发了", "社会", "各界的", "广泛", "讨论。"],
  },
];

const RAPID_DIALOGUES: ExamListeningBlock[] = [
  {
    title: "HSK 1–2 日常出行对话 · حوار المواعيد والمواصلات",
    durationLabel: "1:10 Mandarin Audio",
    keywords: ["准备", "已经", "地铁", "九点半"],
    script:
      "男：王明，明天的汉语口语考试在图书馆三楼，你准备好了吗？\n" +
      "女：我已经把课本复习完了，不过听说上午八点半路上容易堵车。\n" +
      "男：没错，通知上写着九点正式开始，所以我们八点就坐地铁出发，这样八点半就能到教室。",
    questions: [
      {
        id: "hsk-r1-q1",
        subKind: "mcq",
        prompt: "明天上午两人打算怎么去考试地点？",
        options: ["坐地铁去", "坐公共汽车去", "骑自行车去", "走路去"],
        answer: "坐地铁去",
        hint: "انتبه لوسيلة النقل المذكورة لتفادي الازدحام",
        explanation: "اتفقا على ركوب المترو (坐地铁出发) لتجنب ازدحام الساعة الثامنة والنصف.",
      },
      {
        id: "hsk-r1-q2",
        subKind: "fill",
        prompt: "汉语口语考试将在明天上午 ____ 点正式开始。（أدخل الرقم）",
        answer: "9",
        acceptedAnswers: ["9", "九", "九点"],
        hint: "فرق بين وقت الانطلاق ووقت بدء الامتحان الرسمي",
        explanation: "يبدأ الاختبار الساعة التاسعة (九点) بينما يخرجان الساعة الثامنة.",
      },
    ],
  },
  {
    title: "HSK 3–4 职场与校园调整 · حوار تغيير الموعد والتدريب",
    durationLabel: "1:35 Mandarin Audio",
    keywords: ["效率", "措施", "尽管", "缓解", "趋势"],
    script:
      "男：李经理，关于下个季度城市绿色出行的调研报告，你已经看过修改稿了吗？\n" +
      "女：我看过了。初稿原本预计补贴方案在下周一正式公布，但是财务部门刚刚核实完预算，决定推迟到下个月十五号，并把充电站数量从三十座扩大到四十五座。\n" +
      "男：原来如此。虽然前期资金投入比较大，但增设快充站确实能有效缓解早晚高峰的排队压力，整体工作效率也会明显提高。\n" +
      "女：没错，不过有一点必须注意：尽管数据趋势很乐观，我们千万不能忽略郊区老年居民的实际需求。请你在本周五中午十二点前，把补充调研表发到我的工作邮箱。",
    questions: [
      {
        id: "hsk-r2-q1",
        subKind: "mcq",
        prompt: "根据对话内容，新的补贴方案什么时候正式公布？",
        options: ["下个月十五号", "下周一上午", "本周五中午十二点", "明年第一季度"],
        answer: "下个月十五号",
        hint: "انتبه لتصحيح المتحدثة بعد كلمة 但是",
        explanation: "الاثنين القادم كان الموعد الأولي (初稿)، ثم تقرر التأجيل إلى 15 من الشهر المقبل.",
      },
      {
        id: "hsk-r2-q2",
        subKind: "fill",
        prompt: "调整后，最终计划建设的充电站数量是 ____ 座。",
        answer: "45",
        acceptedAnswers: ["45", "四十五"],
        hint: "من ثلاثين محطة ارتفع العدد إلى...",
        explanation: "تمت زيادة المحطات من 30 إلى 45 محطة شحن سريع (四十五座).",
      },
      {
        id: "hsk-r2-q3",
        subKind: "dictation",
        prompt: "听音写出关键名词（اكتب الكلمة الصينية التي تعني الكفاءة — نبرة 4+4）:",
        dictationText: "效率",
        answer: "效率",
        acceptedAnswers: ["效率", "xiaolv", "xiàolǜ"],
        hint: "المقطعان: 效 + 率",
        explanation: "效率 (xiàolǜ) تعني الكفاءة الإنتاجية.",
      },
    ],
  },
  {
    title: "HSK 5–6 文化展览与科技应用 · حوار المعرض والمتحف الرقمي",
    durationLabel: "1:40 Mandarin Audio",
    keywords: ["明显", "保持", "经验", "鼓励"],
    script:
      "女：张馆长，今年博物馆引进了全息投影导览系统以后，观众的参观体验有什么明显变化吗？\n" +
      "男：变化非常大。过去年轻游客平均只停留半个小时，现在大家在文物展区往往会仔细观看一个多小时。但我们也遇到一个新难题：周末人流量太大时，部分展厅网络信号会变慢。\n" +
      "女：那你们采取了什么措施来解决？\n" +
      "男：我们决定先实行分时段预约，每小时只放行两百名观众，这样既能保持安静优雅的观展氛围，也能让每台设备流畅运行。",
    questions: [
      {
        id: "hsk-r3-q1",
        subKind: "mcq",
        prompt: "引入全息导览系统后，博物馆周末遇到了什么新问题？",
        options: [
          "人多时部分展厅网络信号变慢",
          "年轻游客根本不愿意来参观",
          "导览设备的电池经常没电",
          "门票价格提高得太快",
        ],
        answer: "人多时部分展厅网络信号变慢",
        hint: "انتبه لكلمة 新难题",
        explanation: "يوضح المدير أن الازدحام في عطلة نهاية الأسبوع أضعف إشارة الشبكة.",
      },
      {
        id: "hsk-r3-q2",
        subKind: "fill",
        prompt: "为了保证体验，博物馆决定每小时最多只允许 ____ 名观众入场。",
        answer: "200",
        acceptedAnswers: ["200", "两百"],
        hint: "每小时只放行...",
        explanation: "تم تحديد الحد بـ مئتي زائر كل ساعة (两百名).",
      },
    ],
  },
  {
    title: "HSK 7–9 高端访谈 · مقابلة السياسات والتحوّل الاقتصادي",
    durationLabel: "1:50 Mandarin Audio",
    keywords: ["统筹", "权衡", "凸显", "契机"],
    script:
      "记者：周教授，近年来许多传统制造业城市都在大力推进数字化转型，您认为最大的挑战在哪里？\n" +
      "教授：很多人以为瓶颈在于买不起先进机器，其实真正凸显的短板是既懂工艺又懂数据分析的复合型人才严重不足。因此，地方政府需要以此为契机，统筹高校培养与企业实践，权衡短期补贴和长期研发投入之间的比重，切忌盲目跟风上马同质化项目。",
    questions: [
      {
        id: "hsk-r4-q1",
        subKind: "mcq",
        prompt: "周教授认为传统制造业数字化转型面临的最大瓶颈是什么？",
        options: [
          "缺少既懂工艺又懂数据分析的复合型人才",
          "根本买不到先进的生产设备",
          "城市电力供应长期不足",
          "产品在国际市场上完全没有需求",
        ],
        answer: "缺少既懂工艺又懂数据分析的复合型人才",
        hint: "انتبه لعبارة 真正凸显的短板",
        explanation: "يشير الأستاذ إلى أن النقص الحقيقي هو ندرة الكوادر المزدوجة الخبرة.",
      },
      {
        id: "hsk-r4-q2",
        subKind: "tf",
        prompt: "判断对错：教授建议各地政府尽量模仿邻近城市的相同项目以节省时间。",
        options: ["对 (TRUE)", "错 (FALSE)"],
        answer: "错 (FALSE)",
        hint: "切忌盲目跟风",
        explanation: "يحذر الأستاذ تحديداً من تقليد المشاريع المتشابهة (同质化项目) دون تخطيط.",
      },
    ],
  },
];

const EXTENDED_LECTURES: ExamListeningBlock[] = [
  {
    title: "HSK 高级学术讲座 (1) · محاضرة كفاءة التعلّم بالذكاء الاصطناعي",
    durationLabel: "2:15 Mandarin Lecture",
    keywords: ["客观", "权衡", "统筹", "循序渐进", "事半功倍"],
    script:
      "各位同学，今天我们讨论的是「数字化时代的学习效率与思维深度」。很多人常常误以为，只要借助最新的人工智能软件，就能立刻取代传统的阅读与思考。然而，大量的教育实验证明，脱离了循序渐进的基础训练，盲目追求捷径往往会适得其反。\n" +
      "首先，我们在评价一项新工具时，必须保持客观理性的态度，仔细权衡它的长期利弊。如果教师能够统筹课堂讨论与线上辅助练习，不仅能减轻学生的机械记忆负担，更能取得事半功倍的理想效果。\n" +
      "其次，真正的学术成长不在于背诵多少标准答案，而在于面对复杂问题时，能否拿出严谨的数据支撑，并提出切实可行的改进措施。",
    questions: [
      {
        id: "hsk-e1-q1",
        subKind: "mcq",
        prompt: "主讲人认为，脱离循序渐进的训练而盲目追求捷径会产生什么结果？",
        options: [
          "往往会适得其反，影响思维深度",
          "可以立刻提高两倍以上的阅读速度",
          "不再需要教师参与课堂引导",
          "能自动生成完美的科研数据",
        ],
        answer: "往往会适得其反，影响思维深度",
        hint: "适得其反 تعني نتائج عكسية",
        explanation: "يحذر المحاضر من أن القفز فوق التدرج المنهجي يؤدي إلى نتائج معاكسة تماماً للمأمول.",
      },
      {
        id: "hsk-e1-q2",
        subKind: "paraphrase",
        prompt: "讲座中提到「事半功倍」最接近下列哪项学术含义？",
        options: [
          "以更合理的方法获得成倍提升的学习效果",
          "把原本半天的作业拖延成两倍时间",
          "放弃所有课堂互动而只靠软件练习",
          "只关注表面分数而忽略实践应用",
        ],
        answer: "以更合理的方法获得成倍提升的学习效果",
        hint: "事半 (نصف الجهد) + 功倍 (ضعف الإنجاز)",
        explanation: "事半功倍 يصف مضاعفة الأثر بفضل التخطيط السليم.",
      },
      {
        id: "hsk-e1-q3",
        subKind: "dictation",
        prompt: "听写四个字的成语（اكتب المثل الصيني الذي يعني التدرج خطوة بخطوة）:",
        dictationText: "循序渐进",
        answer: "循序渐进",
        acceptedAnswers: ["循序渐进", "xunxujianjin"],
        hint: "4 مقاطع: 循 + 序 + 渐 + 进",
        explanation: "循序渐进 (xún xù jiàn jìn) من أهم تعابير HSK 6–9.",
      },
    ],
  },
  {
    title: "HSK 高级学术讲座 (2) · محاضرة المدن الذكية والمجتمعات العمرانية",
    durationLabel: "2:20 Mandarin Lecture",
    keywords: ["显著", "缓解", "切实", "潜移默化"],
    script:
      "近年来，智慧城市建设在全国各地取得了显著进展，但我们也要清醒地认识到，技术本身并不是目的。例如，在社区服务中引入智能终端后，虽然年轻居民办理业务的时间大幅缩短，但不少老年人却因为界面复杂而感到无所适从。\n" +
      "好的城市治理应当兼顾速度与温度：在保留人工服务窗口的同时，安排志愿者在社区开展循序渐进的指导，这种细致入微的关怀会在潜移默化中提升整座城市的幸福感。",
    questions: [
      {
        id: "hsk-e2-q1",
        subKind: "mcq",
        prompt: "主讲人为什么强调智慧城市建设必须兼顾“温度”？",
        options: [
          "避免老年人因界面复杂而难以享受数字便利",
          "因为年轻人不喜欢使用手机应用",
          "为了完全取消社区里的所有自助终端",
          "技术研发成本在十年内无法收回",
        ],
        answer: "避免老年人因界面复杂而难以享受数字便利",
        hint: "无所适从 تعني الحيرة والعجز عن التصرف",
        explanation: "يرى المحاضر أن التطور الرقمي لا ينبغي أن يهمّش كبار السن غير المعتادين على الواجهات المعقدة.",
      },
      {
        id: "hsk-e2-q2",
        subKind: "tf",
        prompt: "判断对错：演讲者主张立刻关闭所有人工服务窗口，全面实现无人化办公。",
        options: ["对 (TRUE)", "错 (FALSE)"],
        answer: "错 (FALSE)",
        hint: "انتبه لعبارة 保留人工服务窗口",
        explanation: "يدعو المحاضر صراحة إلى الإبقاء على الشبابيك البشرية إلى جانب الخدمة الرقمية.",
      },
    ],
  },
  {
    title: "HSK 7–9 专题报告 (3) · تقرير الطاقة النظيفة والاقتصاد الدائري",
    durationLabel: "2:25 Mandarin Lecture",
    keywords: ["趋势", "统筹", "革故鼎新", "毋庸置疑"],
    script:
      "毋庸置疑，发展循环经济已成为不可逆转的全球趋势。过去工业生产往往遵循“开采、制造、废弃”的线性模式，不仅造成资源枯竭，还带来高昂的生态治理成本。如今，越来越多领军企业开始革故鼎新，在产品设计之初便统筹考虑回收拆解的便利性。尽管早期研发投入较高，但从全生命周期来权衡，这种模式能显著降低原材料损耗，可谓一举两得。",
    questions: [
      {
        id: "hsk-e3-q1",
        subKind: "mcq",
        prompt: "循环经济模式与传统线性生产模式最核心的区别是什么？",
        options: [
          "在设计阶段就统筹考虑回收拆解，降低全周期损耗",
          "不再生产任何工业产品",
          "把所有废弃物运往其他城市填埋",
          "只关注短期利润而忽视材料耐用性",
        ],
        answer: "在设计阶段就统筹考虑回收拆解，降低全周期损耗",
        hint: "在产品设计之初便统筹考虑...",
        explanation: "الابتكار هنا يبدأ منذ التصميم لتيسير التدوير وتقليص الفاقد.",
      },
      {
        id: "hsk-e3-q2",
        subKind: "dictation",
        prompt: "听写成语（بمعنى تحقيق مكسبين بخطوة واحدة — أربعة أحرف صينية）:",
        dictationText: "一举两得",
        answer: "一举两得",
        acceptedAnswers: ["一举两得", "yijuliangde"],
        hint: "一 + 举 + 两 + 得",
        explanation: "一举两得 (yī jǔ liǎng dé) من أشهر أمثال HSK 5–9.",
      },
    ],
  },
];

const READING_PASSAGES: ExamReadingPassage[] = [
  {
    title: "HSK 1–3 生活与学习规律 · القراءة الاستيعابية الأولى",
    subtitle: "HSK 1–3 Structured Reading & Comprehension",
    paragraphs: [
      {
        label: "A",
        text: "很多初学者觉得记汉字非常困难，于是每天一次背一百个生词，结果到了第二天就忘了一大半。其实，大脑记忆需要一定的休息时间，一次学习太多反而容易混淆。",
      },
      {
        label: "B",
        text: "经验丰富的汉语老师建议：每天只重点掌握十五个新词，把它们放进完整的句子里反复朗读，并在三天后重新复习。只要坚持一个月，你的阅读速度就会有明显提高。",
      },
    ],
    questions: [
      {
        id: "hsk-rd1-q1",
        subKind: "mcq",
        prompt: "为什么一次背一百个生词往往效果不好？",
        options: [
          "超过大脑负荷，容易混淆和遗忘",
          "因为汉字总数只有一百个",
          "老师不允许学生背诵课本",
          "朗读会浪费太多睡眠时间",
        ],
        answer: "超过大脑负荷，容易混淆和遗忘",
        paragraphLabel: "A",
        evidenceSentence: "其实，大脑记忆需要一定的休息时间，一次学习太多反而容易混淆。",
        explanation: "الفقرة A توضح أن الإكثار المفاجئ يسبب التباس الذاكرة.",
      },
      {
        id: "hsk-rd1-q2",
        subKind: "fill",
        prompt: "老师建议每天重点掌握 ____ 个新词并放进句子中朗读。（أدخل الرقم）",
        answer: "15",
        acceptedAnswers: ["15", "十五"],
        paragraphLabel: "B",
        evidenceSentence: "每天只重点掌握十五个新词，把它们放进完整的句子里反复朗读",
        explanation: "العدد الموصى به في النص هو خمس عشرة كلمة جديدة يومياً (十五).",
      },
    ],
  },
  {
    title: "深度阅读与语篇分析 · الحوكمة الحضرية والنقل المستدام",
    subtitle: "HSK 4–6 Academic Reading & Evidence Extraction",
    paragraphs: [
      {
        label: "A",
        text: "近年来，随着城市化进程不断加快，许多特大城市在享受经济增长红利的同时，也面临着交通拥堵与空气质量下降的双重挑战。过去单一依靠拓宽马路的做法，实践证明已难以从根本上破解难题。",
      },
      {
        label: "B",
        text: "对此，部分都市开始统筹规划公共交通网络，通过延长地铁运营时间、优化公交接驳以及建设慢行步道等综合措施，逐渐引导市民减少对私家车的依赖。数据显示，实施三年后，核心区高峰期车流明显下降。",
      },
      {
        label: "C",
        text: "当然，任何公共政策在推广初期都难免遇到阻力。倘若缺乏配套过渡措施，骤然提高停车收费可能给偏远地区的上班族带来额外负担。因此，决策者在出台新规前必须反复权衡利弊，广泛听取各方声音。",
      },
    ],
    questions: [
      {
        id: "hsk-rd2-q1",
        subKind: "mcq",
        prompt: "根据 A 段，过去单纯依靠“拓宽马路”的做法效果如何？",
        options: [
          "难以从根本上解决交通和环境难题",
          "彻底消除了所有大城市的堵车现象",
          "降低了地铁建设的必要性和财政成本",
          "使居民不再需要购买私家车",
        ],
        answer: "难以从根本上解决交通和环境难题",
        paragraphLabel: "A",
        evidenceSentence: "过去单一依靠拓宽马路的做法，实践证明已难以从根本上破解难题。",
        explanation: "تثبت الفقرة A أن توسيع الطرق وحده غير كافٍ لحل الأزمة جذرياً.",
      },
      {
        id: "hsk-rd2-q2",
        subKind: "tf",
        prompt: "判断对错：文中 B 段提到新政策实施三年后，核心区高峰车流并未发生变化。",
        options: ["对 (TRUE)", "错 (FALSE)", "未提及 (NOT GIVEN)"],
        answer: "错 (FALSE)",
        paragraphLabel: "B",
        evidenceSentence: "数据显示，实施三年后，核心区高峰期车流明显下降。",
        explanation: "تتناقض الجملة مع النص الصريح الذي يؤكد انخفاض الزحام بشكل واضح (明显下降).",
      },
      {
        id: "hsk-rd2-q3",
        subKind: "vocab_in_context",
        prompt: "C 段中的「权衡利弊」最准确的意思是：",
        options: [
          "全面对比政策带来的正面收益与潜在不利影响",
          "完全放弃推出任何新的交通管理条例",
          "只考虑市中心商业区的短期利润",
          "把所有公共交通费用提高到最高水平",
        ],
        answer: "全面对比政策带来的正面收益与潜在不利影响",
        paragraphLabel: "C",
        evidenceSentence: "决策者在出台新规前必须反复权衡利弊，广泛听取各方声音。",
        explanation: "利 = المزايا، 弊 = المساوئ؛ الفعل 权衡 يعني الوزن والمقارنة المنهجية.",
      },
      {
        id: "hsk-rd2-q4",
        subKind: "fill",
        prompt: "选词填空：B 段指出该市采取了包括优化公交接驳在内的____措施，成功引导市民改变出行方式。",
        answer: "综合",
        acceptedAnswers: ["综合", "zonghe"],
        paragraphLabel: "B",
        evidenceSentence: "通过延长地铁运营时间、优化公交接驳以及建设慢行步道等综合措施，逐渐引导市民减少对私家车的依赖。",
        explanation: "الكلمة المأخوذة نصاً من الفقرة B هي 综合 (شاملة/متكاملة).",
      },
    ],
  },
  {
    title: "HSK 6–9 科研与社会心理 · القراءة النقدية وأثر القراءة الورقية",
    subtitle: "HSK 6–9 Critical Reading & Lexical Nuance",
    paragraphs: [
      {
        label: "A",
        text: "在屏幕阅读占据主流的今天，一份跨国认知心理实验对比了纸质书阅读与电子屏快速浏览的区别。研究发现，尽管电子文本在检索关键词方面具有压倒性优势，但在深层逻辑串联与细节回忆测试中，纸质阅读组的准确率显著高出近两成。",
      },
      {
        label: "B",
        text: "研究人员解释说，翻动书页所带来的空间位置记忆，会在潜移默化中帮助大脑建立清晰的知识地图。相比之下，无止境的上下滑动往往诱导人养成浅尝辄止的浏览习惯，削弱耐心推理的能力。",
      },
    ],
    questions: [
      {
        id: "hsk-rd3-q1",
        subKind: "mcq",
        prompt: "与电子屏阅读相比，纸质书阅读在实验中表现出什么优势？",
        options: [
          "深层逻辑串联与细节回忆准确率显著更高",
          "在检索单一关键词方面速度更快",
          "完全不需要依靠任何空间记忆",
          "更容易让人养成快速跳读的习惯",
        ],
        answer: "深层逻辑串联与细节回忆准确率显著更高",
        paragraphLabel: "A",
        evidenceSentence: "在深层逻辑串联与细节回忆测试中，纸质阅读组的准确率显著高出近两成。",
        explanation: "النص يؤكد تفوق الورق في استيعاب السياق المنطقي وتذكر التفاصيل بنحو عشرين بالمئة.",
      },
      {
        id: "hsk-rd3-q2",
        subKind: "vocab_in_context",
        prompt: "B 段中的成语「浅尝辄止」在语境中最准确的意思是：",
        options: [
          "停留于表面浏览，不愿深入钻研到底",
          "每次读书必须完整背诵全书",
          "只阅读印刷质量最好的经典名著",
          "把纸质书全部捐赠给公共图书馆",
        ],
        answer: "停留于表面浏览，不愿深入钻研到底",
        paragraphLabel: "B",
        evidenceSentence: "无止境的上下滑动往往诱导人养成浅尝辄止的浏览习惯，削弱耐心推理的能力。",
        explanation: "浅尝辄止 مثل HSK 7–9 يعني التوقف عند القشور دون التعمق.",
      },
    ],
  },
];

export function buildHskListeningBlocks(domainArabic: string, stageNumber: number): ExamListeningBlock[] {
  const tierIdx = Math.floor((Math.max(1, stageNumber) - 1) / 30); // 0..8
  const rapidBias = tierIdx <= 1 ? 0 : tierIdx <= 3 ? 1 : tierIdx <= 5 ? 2 : 3;
  const rapid = RAPID_DIALOGUES[(rapidBias + stageNumber) % RAPID_DIALOGUES.length];
  const extBias = tierIdx <= 3 ? 0 : tierIdx <= 6 ? 1 : 2;
  const extended = EXTENDED_LECTURES[(extBias + stageNumber) % EXTENDED_LECTURES.length];
  return [
    { ...rapid, title: `${rapid.title} · مرحلة ${stageNumber} (${domainArabic})` },
    { ...extended, title: `${extended.title} · مرحلة ${stageNumber}` },
  ];
}

export function buildHskReadingPassage(domainArabic: string, stageNumber: number): ExamReadingPassage {
  const tierIdx = Math.floor((Math.max(1, stageNumber) - 1) / 30);
  const idx = tierIdx <= 2 ? (stageNumber % 2 === 0 ? 1 : 0) : tierIdx <= 5 ? 1 + (stageNumber % 2) : (stageNumber % 3);
  const chosen = READING_PASSAGES[idx % READING_PASSAGES.length];
  return {
    ...chosen,
    title: `${chosen.title} · مرحلة ${stageNumber} (${domainArabic})`,
  };
}

export const HSK_SPEAKING_CUES: ExamSpeakingCue[] = [
  {
    partLabel: "HSKK 初级·中级 · التحدث المنظم",
    question: "请谈谈在学习或工作中，如何做到“事半功倍”并保持良好的效率？",
    bullets: ["确定明确阶段目标", "避免盲目熬夜与低效重复", "及时总结错误并复盘"],
    modelAnswer:
      "我认为提高效率的关键在于循序渐进并善于复盘。首先，我们要把宏观目标拆解成每日可衡量的小任务；其次，每次遇到错误都应当冷静分析原因，而不是机械重复。这样才能真正做到事半功倍。",
    keyExpressions: ["循序渐进", "事半功倍", "复盘", "把……拆解成……"],
  },
  {
    partLabel: "HSK 7–9 口头答辩 · التحليل الجدلي",
    question: "人工智能工具越来越普及，你认为它会削弱还是增强学生的独立思考能力？",
    bullets: ["肯定技术辅助效率优势", "警示过度依赖的风险", "提出平衡使用方案"],
    modelAnswer:
      "客观而言，技术本身是一把双刃剑。一方面，智能工具能帮助学生快速检索资料，缓解基础工作的压力；另一方面，如果缺乏严谨的独立验证，便容易产生依赖心理。因此，关键在于统筹工具辅助与批判性思维训练。",
    keyExpressions: ["客观而言", "双刃剑", "统筹", "批判性思维"],
  },
  {
    partLabel: "HSKK 高级 · قضايا البيئة والمدن",
    question: "为了缓解大城市的交通拥堵，你支持限号还是大力发展公共交通？",
    bullets: ["比较两种措施的利弊", "提出综合统筹方案"],
    modelAnswer:
      "相较于单纯限制私家车出行，优先优化地铁和公交接驳更具可持续性。只有让公共交通在准点率和覆盖面上具备明显优势，市民才会主动减少开车，从而真正缓解交通压力。",
    keyExpressions: ["相较于", "缓解交通压力", "可持续性", "明显优势"],
  },
];

export const HSK_WRITING_PROMPTS: ExamWritingPrompt[] = [
  {
    id: "hsk-w-1",
    taskLabel: "HSK 5–6 缩写与议论文 · الكتابة الصينية الرسمية",
    targetLengthLabel: "120 – 400 Hanzi",
    prompt: "请以「慢下来，才能走得更远」为主题，结合“循序渐进”与“效率”写一篇短文。",
    arabicGuide: "اكتب فقرة قصيرة أو مقالاً صينياً مترابطاً يستخدم 尽管…但是… وأحد أمثال Chengyu مع خاتمة واضحة.",
    modelAnswer:
      "在快节奏的现代社会里，许多人习惯一味追求速度，却忽略了根基的重要性。尽管短期冲刺有时能看到成果，但是缺乏系统积累往往难以持久。正如古语所言，欲速则不达。唯有秉持循序渐进的态度，在实践中不断总结与调整，我们才能真正提高长远效率，达到事半功倍的境界。",
    rubricChecklist: [
      "توظيف روابط دقيقة (尽管…但是، 唯有…才)",
      "إدراج مثل صيني Chengyu مناسب للسياق (欲速则不达 / 循序渐进)",
      "خلوّ الجمل من الأخطاء النحوية الشائعة 病句",
    ],
  },
  {
    id: "hsk-w-2",
    taskLabel: "HSK 7–9 政策论证 · مقال التحليل الاستراتيجي",
    targetLengthLabel: "250 – 600 Hanzi",
    prompt: "请从「权衡利弊」与「统筹发展」的角度，简述城市如何在经济增长与生态保护之间取得平衡。",
    arabicGuide: "استخدم لغة أكاديمية رسمية (毋庸置疑، 凸显، 切实可行) وتفادَ الأسلوب المحكي تماماً.",
    modelAnswer:
      "毋庸置疑，经济增长与生态保护并非绝对对立。城市在制定长远战略时，必须权衡短期财政收益与长期环境成本，统筹推进绿色能源转型与产业升级。唯有出台切实可行的制度保障，方能实现人与自然的和谐共生。",
    rubricChecklist: [
      "توظيف متلازمات HSK 7–9 (权衡利弊، 统筹推进، 切实可行)",
      "بناء حجة متزنة بين النقيضين دون تعميم",
      "خاتمة قوية بأسلوب 唯有…方能",
    ],
  },
];
