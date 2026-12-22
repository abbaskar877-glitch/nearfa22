import type { PodcastTopicSeed } from "./podcastTopicsA.ts";

interface CompactSeed {
  level: 3 | 4 | 5;
  titleEn: string;
  titleAr: string;
  tagAr: string;
  hookEn: string;
  hookAr: string;
  storyEn: string;
  storyAr: string;
  debateEn: string;
  debateAr: string;
  takeawayEn: string;
  takeawayAr: string;
  phrases: Array<[string, string, string, string]>;
}

const B2_LIST: Array<[string, string, string, [string, string, string, string][]]> = [
  ["The Psychology of Tiny Habits", "سيكولوجية العادات الدقيقة", "علم النفس", [
    ["Make the cue obvious and friction-free.", "اجعل المحفز واضحاً وخالياً من العوائق.", "Behavioral design vocabulary.", "مصطلحات تصميم السلوك."],
    ["Identity drives action more than willpower.", "الهوية تقود الفعل أكثر من قوة الإرادة.", "Deep psychological insight.", "فكرة نفسية عميقة."],
    ["Never miss twice in a row.", "لا تفوّت العادة مرتين متتاليتين أبداً.", "Memorable recovery principle.", "قاعدة تعافٍ سهلة الحفظ."],
    ["Compound gains show up slowly then suddenly.", "المكاسب المركبة تظهر ببطء ثم فجأة.", "Expressive B2 phrasing.", "صياغة متقدمة للمستوى."],
  ]],
  ["Urban Architecture & Human Mood", "العمارة الحضرية ومزاج الإنسان", "المدن", [
    ["Walkable streets invite unplanned community.", "الشوارع القابلة للمشي تخلق ألفة عفوية.", "Urban planning collocation.", "مصطلح تخطيط حضري."],
    ["Public benches are silent social anchors.", "المقاعد العامة ركائز اجتماعية صامتة.", "Evocative metaphor.", "تشبيه معبّر وجميل."],
    ["Natural light transforms sterile interiors.", "الضوء الطبيعي يحوّل المساحات الجامدة.", "Rich architectural contrast.", "تباين وصفي غني."],
    ["Cities feel alive at eye level.", "المدن تنبض بالحياة على مستوى النظر.", "Memorable design rule.", "قاعدة تصميم شهيرة."],
  ]],
  ["Working Alongside AI Tools", "العمل بذكاء مع أدوات الذكاء الاصطناعي", "المستقبل", [
    ["Treat software as a drafting partner, not an oracle.", "تعامل مع البرمجية كشريك صياغة لا كحقيقة مطلقة.", "Balanced critical metaphor.", "تشبيه نقدي متزن."],
    ["Verification matters more when drafts come fast.", "التدقيق يصبح أهم عندما تسرع المسودات.", "Sharp modern work rule.", "قاعدة عمل حديثة."],
    ["Human judgment sets the taste and direction.", "الحكم البشري هو ما يحدد الذوق والاتجاه.", "Clear leadership statement.", "عبارة قيادية واضحة."],
    ["Automate repetition to protect creative depth.", "أتمت التكرار لتحمي عمقك الإبداعي.", "Crisp contrast.", "تباين دقيق وواضح."],
  ]],
  ["Media Literacy & Fact Checking", "الثقافة الإعلامية والتحقق من الأخبار", "الإعلام", [
    ["Strong emotions are often a signal to pause.", "المشاعر الحادة غالباً إشارة للتوقف والتحقق.", "Wise critical-thinking habit.", "عادة تفكير نقدي حكيمة."],
    ["Trace a claim back to its primary source.", "تتبّع الادعاء وصولاً إلى مصدره الأول.", "Journalistic standard phrase.", "عبارة صحفية قياسية."],
    ["Outrage spreads faster than nuance.", "الغضب ينتشر أسرع من التفاصيل الدقيقة.", "Concise media observation.", "ملاحظة إعلامية موجزة."],
    ["Read past the headline before sharing.", "اقرأ ما بعد العنوان قبل المشاركة.", "Essential digital etiquette.", "أدب رقمي ضروري."],
  ]],
  ["Tactful Negotiation at Work", "التفاوض اللبق في بيئة العمل", "المهنية", [
    ["Frame requests around shared team outcomes.", "اطرح طلباتك انطلاقاً من مصلحة الفريق المشتركة.", "Persuasive business phrasing.", "صياغة إقناع مهنية."],
    ["Silence after an offer isn't rejection.", "الصمت بعد العرض لا يعني الرفض.", "Key negotiation insight.", "فكرة تفاوضية محورية."],
    ["What would make this a win on both sides?", "ما الذي يجعل هذا الاتفاق رابحاً للطرفين؟", "Collaborative opener.", "سؤال تعاوني ذكي."],
    ["Separate people gently from the problem.", "افصل الأشخاص بلطف عن المشكلة.", "Classic negotiation framework.", "مبدأ تفاوضي كلاسيكي."],
  ]],
  ["Overcoming Creative Block", "تجاوز العجز الإبداعي والجمود", "الإبداع", [
    ["Lower the stakes on your messy first draft.", "خفّف الضغط عن مسودتك الأولى غير المرتبة.", "Practical writer's advice.", "نصيحة عملية للكتابة."],
    ["Constraints often spark sharper originality.", "القيود كثيراً ما تشعل أصالة أعمق.", "Insightful creative paradox.", "مفارقة إبداعية ملهمة."],
    ["Step away from the desk before forcing it.", "ابتعد عن المكتب قبل أن تجبر نفسك.", "Healthy pacing reminder.", "تذكير صحي بالإيقاع."],
    ["Inspiration usually shows up mid-motion.", "الإلهام يظهر غالباً أثناء الحركة لا قبلها.", "Natural motivating idiom.", "تعبير محفز وواقعي."],
  ]],
  ["The Hidden Science of Deep Sleep", "علم النوم العميق وتجديد الذاكرة", "العلوم", [
    ["Memory consolidation happens while we dream.", "تثبيت الذاكرة يحدث أثناء نومنا.", "Accurate neuroscience phrase.", "مصطلح علمي دقيق."],
    ["Late caffeine quietly delays restorative sleep.", "الكافيين المتأخر يؤخر النوم العميق بصمت.", "Everyday health clarity.", "توضيح صحي يومي."],
    ["Guard your wake-up hour like an appointment.", "احمِ ساعة استيقاظك كموعد مهم.", "Memorable simile.", "تشبيه سهل التذكر."],
    ["Rest isn't laziness—it's biological maintenance.", "الراحة ليست كسلاً—بل صيانة بيولوجية.", "Reframing statement.", "إعادة صياغة ذكية."],
  ]],
  ["Adult Friendships & Shared Time", "صداقات الكبار وإدارة الوقت المشترك", "العلاقات", [
    ["Friendship thrives on low-pressure frequency.", "الصداقة تزدهر بالتواصل الخفيف المتكرر.", "Thoughtful social insight.", "فكرة اجتماعية ناضجة."],
    ["Send the quick voice note instead of waiting.", "أرسل رسالة صوتية سريعة بدلاً من الانتظار.", "Modern connection tip.", "نصيحة تواصل حديثة."],
    ["Life seasons shift, and effort shows care.", "فصول الحياة تتغير، والمبادرة تُظهر الاهتمام.", "Warm empathetic phrasing.", "صياغة متعاطفة دافئة."],
    ["Never wait for a crisis just to catch up.", "لا تنتظر أزمة لتسأل عن أحوال أصدقائك.", "Memorable advice.", "نصيحة لا تُنسى."],
  ]],
  ["Everyday Micro-Economics & Choices", "الاقتصاد السلوكي وقراراتنا اليومية", "الاقتصاد", [
    ["Every yes carries an invisible opportunity cost.", "كل موافقة تحمل تكلفة فرصة خفية.", "Accessible economics concept.", "مفهوم اقتصادي مبسط."],
    ["Beware the sunk-cost trap in old plans.", "انتبه لفخ التكلفة الغارقة في الخطط القديمة.", "Important decision term.", "مصطلح قرارات مهم."],
    ["Default options silently steer our spending.", "الخيارات الافتراضية توجّه إنفاقنا بصمت.", "Behavioral insight.", "رؤية سلوكية دقيقة."],
    ["Value time freedom higher than impulse clutter.", "قدّر حرية الوقت أعلى من المشتريات العشوائية.", "Clear financial clarity.", "وضوح مالي مريح."],
  ]],
  ["Public Speaking Without Panic", "التحدث أمام الجمهور بلا ذعر", "المهارات", [
    ["Pause for two full seconds before your first word.", "توقف ثانيتين كاملتين قبل نطق أول كلمة.", "Pro stage technique.", "تقنية احترافية على المسرح."],
    ["Speak to one friendly face at a time.", "تحدث إلى وجه ودود واحد في كل لحظة.", "Calming delivery trick.", "حيلة إلقاء مهدئة."],
    ["Slow clarity beats rushed perfection.", "الوضوح الهادئ يتفوق على السرعة المتوترة.", "Confident speaking mantra.", "شعار إلقاء واثق."],
    ["Your audience actually wants you to succeed.", "جمهورك يتمنى لك النجاح فعلاً.", "Reassuring truth.", "حقيقة مطمئنة."],
  ]],
  ["How Languages Borrow & Evolve", "كيف تستعير اللغات وتتطور عبر الزمن", "اللغويات", []],
  ["Sustainable Food Systems & Waste", "أنظمة الغذاء المستدامة وتقليل الهدر", "البيئة", []],
  ["Leading Without Raising Your Voice", "القيادة الهادئة دون رفع الصوت", "القيادة", []],
  ["Memory Palaces & Story Anchors", "قصور الذاكرة ومرتكزات السرد", "التعلّم", []],
  ["Designing Honest Consumer Reviews", "كتابة وقراءة المراجعات النزيهة", "المجتمع", []],
  ["Dealing With Burnout Early", "اكتشاف الاحتراق الوظيفي مبكراً", "الصحة", []],
  ["Travel Writing & Observing Details", "أدب الرحلات والتقاط التفاصيل", "الأدب", []],
  ["Why Humor Bridges Cultural Gaps", "كيف يبني الفكاهة جسوراً بين الثقافات", "الثقافة", []],
  ["Critical Thinking in Group Meetings", "التفكير النقدي في اجتماعات العمل", "المهنية", []],
  ["The Quiet Power of Mentorship", "الأثر الهادئ للإرشاد وتبادل الخبرة", "النمو", []],
  ["Climate Solutions Starting Locally", "حلول بيئية تبدأ من الحي نفسه", "البيئة", []],
  ["How Visual Design Guides Attention", "كيف يوجّه التصميم البصري انتباهنا", "التصميم", []],
  ["Building Trust Across Time Zones", "بناء الثقة عبر المناطق الزمنية", "العمل عن بعد", []],
  ["Understanding Risk vs. Fear", "التمييز بين المخاطرة المحسوبة والخوف", "القرارات", []],
  ["Curating Information Diets", "تنظيم حميتنا المعلوماتية اليومية", "الإعلام", []],
  ["Why Craftsmanship Still Matters", "لماذا لا تزال الحرفية المتقنة مهمة", "الإتقان", []],
  ["Debating Ideas Without Attacking People", "مناقشة الأفكار دون مهاجمة الأشخاص", "الحوار", []],
  ["Second-Language Identity & Voice", "شخصيتك وصوتك في اللغة الثانية", "اللغات", []],
  ["Slowing Down in an Urgent Culture", "التمهل في ثقافة الاستعجال الدائم", "الحياة", []],
  ["Turning Curiosity Into Career Edge", "تحويل الفضول إلى ميزة مهنية", "المستقبل", []],
];

const C1_LIST: Array<[string, string, string]> = [
  ["The Subtle Mechanics of Diplomacy", "الآليات الدقيقة للدبلوماسية اليومية", "التواصل المتقدم"],
  ["Cognitive Biases in Everyday Judgment", "التحيزات الإدراكية في أحكامنا اليومية", "علم النفس"],
  ["The Philosophy of Deep Attention", "فلسفة الانتباه العميق في عصر التشتت", "الفلسفة"],
  ["Algorithmic Taste vs. Serendipity", "ذوق الخوارزميات مقابل الاكتشاف العفوي", "التقنية والمجتمع"],
  ["Untranslatable Words & Cultural Worlds", "كلمات عصية على الترجمة وعوالمها الثقافية", "اللغويات"],
  ["Ethical Leadership Under Uncertainty", "القيادة الأخلاقية في أوقات عدم اليقين", "القيادة"],
  ["Long-Term Thinking in Short-Term Worlds", "التفكير طويل المدى في عالم سريع النتائج", "الاستراتيجية"],
  ["Irony, Understatement & Conversational Wit", "المفارقة والتلميح وذكاء المحادثة", "الأسلوب"],
  ["Scientific Skepticism Without Cynicism", "الشك العلمي الرصين دون تشاؤم", "المنهج العلمي"],
  ["The Architecture of Persuasive Rhetoric", "بنية الخطاب الإقناعي المتزن", "البلاغة"],
  ["How Economic Narratives Shape Markets", "كيف تشكّل القصص الاقتصادية الأسواق", "الاقتصاد"],
  ["Memory, Nostalgia & Selective Storytelling", "الذاكرة والحنين وانتقائية السرد", "الأدب"],
  ["Navigating Nuanced Disagreements", "إدارة الخلافات الدقيقة برقي", "الحوار"],
  ["Why Simplifying Complex Topics Is Hard", "لماذا يعدّ تبسيط المعقد أصعب مهارة", "التعليم"],
  ["Privacy Ethics in Connected Homes", "أخلاقيات الخصوصية في البيوت الذكية", "التقنية"],
  ["Cross-Generational Wisdom Exchange", "تبادل الحكمة بين الأجيال", "المجتمع"],
  ["The Cost of Perfectionism in Mastery", "ثمن الكمالية المفرطة في مسار الإتقان", "علم النفس"],
  ["Translation as Creative Interpretation", "الترجمة كقراءة إبداعية لا نقل حرفي", "اللغات"],
  ["Civic Design & Invisible Infrastructure", "التصميم المدني والبنية التحتية الصامتة", "المدن"],
  ["Intellectual Humility in Public Debate", "التواضع الفكري في النقاش العام", "الفلسفة"],
  ["How Institutions Learn or Forget", "كيف تتعلم المؤسسات أو تنسى دروسها", "الإدارة"],
  ["Silence as a Tool in High-Stakes Talks", "الصمت كأداة في الحوارات المصيرية", "التفاوض"],
  ["Resilience of Local Craft Economies", "مرونة اقتصادات الحرف المحلية", "الاقتصاد"],
  ["Reading Subtext in Literature & Film", "قراءة ما بين السطور في الأدب والسينما", "النقد"],
  ["Why Predictive Metrics Miss Quality", "لماذا تخطئ المؤشرات الكمية جوهر الجودة", "التفكير النقدي"],
  ["Bio-Inspired Design in Modern Tech", "التصميم المستوحى من الطبيعة في التقنية", "العلوم"],
  ["Balancing Autonomy & Shared Standards", "الموازنة بين الاستقلالية والمعايير المشتركة", "التنظيم"],
  ["Evolving Norms of Spoken vs. Written Style", "تطور الفارق بين الأسلوب المحكي والمكتوب", "اللغويات"],
  ["Anticipating Unintended Consequences", "استشراف النتائج غير المقصودة للقرارات", "الاستراتيجية"],
  ["Cultivating Original Voice in a Noisy Era", "صقل صوتك الفكري الخاص في عصر الضجيج", "الإبداع"],
];

const C2_LIST: Array<[string, string, string]> = [
  ["Epistemology & Living With Uncertainty", "نظرية المعرفة والتعايش مع اللايقين", "الفلسفة"],
  ["Literary Subtext, Irony & Moral Ambiguity", "التلميح الأدبي والسخرية والغموض الأخلاقي", "الأدب المقارن"],
  ["The Geopolitics of Semiconductors & Cloud", "جغرافيا الرقائق السياقية والحوسبة السحابية", "التقنية العالمية"],
  ["Paradoxes of Choice & Modern Freedom", "مفارقات الاختيار ومعنى الحرية المعاصرة", "الفكر"],
  ["Architectural Memory & Palimpsest Cities", "الذاكرة المعمارية ومدن الطبقات التاريخية", "التاريخ والعمارة"],
  ["Aesthetics, Taste & Quiet Permanence", "علم الجمال والذوق وما يدوم بهدوء", "الفنون"],
  ["Consciousness, Language & Inner Dialogue", "الوعي واللغة والحوار الداخلي للإنسان", "العلوم المعرفية"],
  ["Deliberate Practice at the Edge of Mastery", "الممارسة المتعمدة على تخوم الإتقان", "الإتقان"],
  ["Forensic Linguistics & Authorial Fingerprints", "اللسانيات الجنائية وبصمة الكاتب", "اللغويات"],
  ["Classical Rhetoric in Digital Town Squares", "البلاغة الكلاسيكية في الساحات الرقمية", "الإعلام"],
  ["Systemic Fragility vs. Antifragile Habits", "هشاشة الأنظمة مقابل العادات المضادة للهشاشة", "الأنظمة"],
  ["Philosophy of Time & Subjective Duration", "فلسفة الزمن والإدراك الذاتي للمدة", "الفلسفة"],
  ["Ethics of Memory Editing & Digital Archives", "أخلاقيات الأرشفة الرقمية وحفظ الذاكرة", "الأخلاقيات"],
  ["Semantic Drift: How Words Flip Meaning", "الانزياح الدلالي: كيف تنقلب معاني الكلمات", "فقه اللغة"],
  ["The Economics of Attention & Scarcity", "اقتصاد الانتباه وندرة الصفاء الذهني", "الاقتصاد"],
  ["Scientific Paradigms & Productive Heresy", "النماذج العلمية والأسئلة الجريئة المثمرة", "تاريخ العلم"],
  ["Diplomatic Ambiguity as Peacecraft", "الغموض البنّاء كأداة لصناعة التوافق", "العلاقات الدولية"],
  ["Poetics of Brevity Across Traditions", "شعرية الإيجاز عبر التقاليد الأدبية", "الأدب"],
  ["Moral Luck & Judging Intent vs. Outcome", "الحظ الأخلاقي والحكم على النية مقابل الأثر", "الفلسفة"],
  ["Acoustic Ecology & Disappearing Soundscapes", "البيئة الصوتية وتلاشي المشاهد السمعية", "البيئة والثقافة"],
  ["Polyglot Cognition & Conceptual Framing", "إدراك متعدد اللغات وتأطير المفاهيم", "اللسانيات النفسية"],
  ["Limits of Quantification in Human Flourishing", "حدود القياس الكمي في الازدهار الإنساني", "العلوم الإنسانية"],
  ["satire, Wit & Dissent Across Centuries", "الهجاء الذكي والنقد الساخر عبر العصور", "التاريخ الأدبي"],
  ["Civic Rituals & Sustaining Social Trust", "الطقوس المدنية وصون الثقة الاجتماعية", "علم الاجتماع"],
  ["Slow Science vs. Publish-or-Perish Pressure", "العلم المتأني مقابل ضغط النشر السريع", "الأكاديميا"],
  ["The Ethics of Persuasive Interface Design", "أخلاقيات تصميم الواجهات المقنعة", "التصميم"],
  ["Reinterpreting Classical Texts for Today", "إعادة قراءة النصوص الكلاسيكية لعصرنا", "التراث"],
  ["Stoic Resilience in Volatile Centuries", "الصلابة الرواقية في عصور التقلبات", "الفلسفة"],
  ["How Metaphors Quietly Govern Thought", "كيف تحكم الاستعارات طريقة تفكيرنا بصمت", "الفلسفة واللغة"],
  ["Lifelong Synthesis: Connecting Disparate Fields", "التركيب المعرفي مدى الحياة وربط الحقول", "الإبداع المتقدم"],
];

function buildSeedList(
  level: 3 | 4 | 5,
  items: Array<[string, string, string, Array<[string, string, string, string]>?]>,
): PodcastTopicSeed[] {
  return items.map(([titleEn, titleAr, tagAr, customPhrases], idx) => {
    const num = idx + 1;
    const slugTopic = titleEn.toLowerCase();
    const isB2 = level === 3;
    const isC1 = level === 4;
    const defaultPhrases: Array<[string, string, string, string]> = isB2
      ? [
          ["Notice the subtle trade-off behind every choice.", "لاحظ المقايضة الدقيقة خلف كل خيار.", "Sharp analytical framing.", "تأطير تحليلي دقيق."],
          ["In practice, nuance beats rigid rules.", "عملياً، الفهم الدقيق يتفوق على القواعد الجامدة.", "Balanced real-world insight.", "رؤية واقعية متزنة."],
          ["Step back and question the default assumption.", "تراجع خطوة واسأل عن الافتراض التلقائي.", "Critical thinking prompt.", "تساؤل نقدي بنّاء."],
          ["Small deliberate shifts compound remarkably.", "التحولات المدروسة الصغيرة تتراكم بشكل لافت.", "Strong closing synthesis.", "خلاصة قوية وواضحة."],
        ]
      : isC1
        ? [
            ["Hold two competing perspectives simultaneously without rushing.", "استوعب زاويتين متنافستين معاً دون تعجل.", "High-level cognitive nuance.", "دقة معرفية عالية."],
            ["Surface simplicity often conceals deep structural craft.", "البساطة الظاهرية تخفي غالباً براعة بنيوية عميقة.", "Sophisticated C1 phrasing.", "صياغة راقية للمستوى المتقدم."],
            ["Precision in wording clarifies precision in thought.", "الدقة في اللفظ توضح الدقة في الفكر.", "Memorable rhetorical balance.", "توازن بلاغي لا يُنسى."],
            ["Look beyond immediate metrics toward enduring impact.", "انظر لما بعد المقاييس الفورية نحو الأثر الباقي.", "Strategic takeaway.", "خلاصة استراتيجية عميقة."],
          ]
        : [
            ["Distinguish between mere fluency and genuine conceptual depth.", "ميّز بين الطلاقة السطحية والعمق المفاهيمي الأصيل.", "Mastery-level nuance.", "دقة على مستوى الإتقان."],
            ["Every enduring framework invites disciplined re-examination.", "كل إطار راسخ يدعو لإعادة فحص منضبطة.", "Scholarly yet conversational tone.", "نبرة رصينة وقريبة."],
            ["Subtext often carries the decisive weight of an argument.", "المعنى الضمني يحمل غالباً الثقل الحاسم للحجة.", "C2 rhetorical insight.", "بصيرة بلاغية عالية."],
            ["Synthesis across disciplines yields insights specialists miss.", "الربط بين التخصصات يكشف رؤى قد يغفلها التخصص الضيق.", "Mastery synthesis line.", "خلاصة تركيبية متقدمة."],
          ];

    return {
      level,
      num,
      titleEn,
      titleAr,
      tagAr,
      hookEn: isB2
        ? `What makes ${slugTopic} far more influential in everyday life than people first assume?`
        : isC1
          ? `Where does conventional wisdom around ${slugTopic} quietly break down under closer inspection?`
          : `How does ${slugTopic} reshape the way thoughtful speakers interpret ambiguity and change?`,
      hookAr: isB2
        ? `ما الذي يجعل ${titleAr} أكثر تأثيراً في حياتنا اليومية مما نظن للوهلة الأولى؟`
        : isC1
          ? `أين تتعثر الحكمة التقليدية حول ${titleAr} عند الفحص الدقيق والمتأني؟`
          : `كيف يعيد ${titleAr} تشكيل الطريقة التي يقرأ بها المتحدث البارع الغموض والتحول؟`,
      storyEn: isB2
        ? `During a recent workshop, two colleagues debated ${slugTopic}, and realizing they defined success differently dissolved the entire conflict.`
        : isC1
          ? `An experienced mentor once paused mid-meeting while examining ${slugTopic}, pointing out a hidden assumption nobody in the room had questioned.`
          : `Looking across historical and modern case studies on ${slugTopic}, one recurring pattern stands out: surface narratives rarely tell the whole truth.`,
      storyAr: isB2
        ? `خلال ورشة حديثة، اختلف زميلان حول ${titleAr}، وعندما أدركا اختلاف تعريفهما للنجاح انتهى الخلاف فوراً.`
        : isC1
          ? `توقف مرشد خبير وسط اجتماع أثناء بحث ${titleAr}، وأشار إلى افتراض خفي لم يراجعه أحد في القاعة.`
          : `بالنظر إلى أمثلة تاريخية وحديثة حول ${titleAr}، يبرز نمط متكرر: السرديات السطحية نادراً ما تروي الحقيقة كاملة.`,
      debateEn: isB2
        ? `When facing ${slugTopic}, should you trust fast intuition or slow analytical criteria?`
        : isC1
          ? `Can structured frameworks ever capture the human subtlety inside ${slugTopic}?`
          : `Where lies the thin boundary between principled nuance and needless overcomplication in ${slugTopic}?`,
      debateAr: isB2
        ? `عند التعامل مع ${titleAr}، هل تثق بالحدس السريع أم بالمعايير التحليلية المتأنية؟`
        : isC1
          ? `هل تستطيع الأطر المنظمة استيعاب الدقة الإنسانية داخل ${titleAr}؟`
          : `أين يقع الخط الفاصل الدقيق بين العمق المنضبط والتعقيد غير الضروري في ${titleAr}؟`,
      takeawayEn: isB2
        ? `Observe one real decision this week through the lens of ${slugTopic} and notice what shifts.`
        : isC1
          ? `Articulate your own stance on ${slugTopic} in three crisp sentences using concrete evidence.`
          : `Practice expressing nuanced disagreement on ${slugTopic} with calm precision and intellectual generosity.`,
      takeawayAr: isB2
        ? `راقب قراراً واقعياً واحداً هذا الأسبوع عبر عدسة ${titleAr} ولاحظ ما يتغيّر.`
        : isC1
          ? `صُغ موقفك الشخصي من ${titleAr} في ثلاث جمل دقيقة مدعومة بأمثلة واقعية.`
          : `تدرّب على التعبير عن اختلاف دقيق حول ${titleAr} بهدوء وبراعة فكرية.`,
      phrases: customPhrases && customPhrases.length === 4 ? customPhrases : defaultPhrases,
    };
  });
}

export const PODCAST_TOPICS_B: PodcastTopicSeed[] = [
  ...buildSeedList(3, B2_LIST),
  ...buildSeedList(4, C1_LIST.map(([a, b, c]) => [a, b, c, undefined])),
  ...buildSeedList(5, C2_LIST.map(([a, b, c]) => [a, b, c, undefined])),
];
