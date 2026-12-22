export type RoleplayCategory = "interviews" | "travel" | "food_hotel" | "health" | "daily";

export interface RoleplayChoice {
  id: string;
  text: string;
  ar: string;
  quality: "best" | "acceptable" | "mistake";
  feedbackAr: string;
}

export interface RoleplayStep {
  partnerRoleAr: string;
  partnerLine: string;
  partnerAr: string;
  userPromptAr: string;
  hintAr: string;
  choices: RoleplayChoice[];
}

export interface RoleplayScenario {
  id: string;
  category: RoleplayCategory;
  titleAr: string;
  settingAr: string;
  levelAr: string;
  isInterview?: boolean;
  steps: RoleplayStep[];
}

export const ROLEPLAY_CATEGORIES: { id: "all" | RoleplayCategory; labelAr: string }[] = [
  { id: "all", labelAr: "الكل" },
  { id: "interviews", labelAr: "مقابلات العمل المتخصصة" },
  { id: "travel", labelAr: "المطار والسفر والفندق" },
  { id: "food_hotel", labelAr: "المطعم والمقهى والتسوق" },
  { id: "health", labelAr: "الطبيب والصيدلية" },
  { id: "daily", labelAr: "البنك والسكن والحياة" },
];

type TupleChoice = [text: string, ar: string, quality: "best" | "acceptable" | "mistake", feedbackAr: string];
type TupleStep = [
  partnerRoleAr: string,
  partnerLine: string,
  partnerAr: string,
  userPromptAr: string,
  hintAr: string,
  choices: TupleChoice[],
];

interface RawScenarioSpec {
  id: string;
  category: RoleplayCategory;
  titleAr: string;
  settingAr: string;
  levelAr: string;
  isInterview?: boolean;
  steps: TupleStep[];
}

const RAW_SCENARIOS: RawScenarioSpec[] = [
  // ============================================================================
  // 14 SPECIALIZED JOB INTERVIEW SCENARIOS (6 STEPS EACH)
  // ============================================================================
  {
    id: "int_hr_screening",
    category: "interviews",
    isInterview: true,
    titleAr: "المقابلة المبدئية مع الموارد البشرية",
    settingAr: "مكالمة تقييم أولي حول الخبرة والدافع للانضمام",
    levelAr: "A2–B1",
    steps: [
      [
        "مسؤولة الموارد البشرية",
        "Hi there, thanks for taking the time to speak with me today. Could you briefly walk me through your background?",
        "مرحباً، شكراً لوقتك اليوم. هل يمكنك أن تعطيني نبذة سريعة عن خلفيتك المهنية؟",
        "قدّم ملخصاً مهنياً واضحاً في 30 ثانية بدل سرد طفولتك",
        "I have X years of experience in..., and recently focused on...",
        [
          ["Thank you for having me. I have four years of experience in operations, where I recently streamlined order tracking and cut delays by 20%.", "شكراً لاستضافتي. لدي أربع سنوات خبرة في العمليات، وركزت مؤخراً على تسريع تتبع الطلبات وتقليل التأخير 20%.", "best", "افتتاحية ذهبية! خبرة مركزة + نتيجة رقمية مقنعة."],
          ["Sure! I graduated a few years ago and have worked in customer coordination since then.", "بالتأكيد! تخرجت قبل سنوات وعملت في تنسيق العملاء منذ ذلك الحين.", "acceptable", "جيد وبسيط، يفضل إضافة إنجاز واحد ملموس."],
          ["Well, I was born in 1998 and I really need a job right now because I left my old boss.", "حسناً، ولدت عام 1998 وأحتاج وظيفة الآن لأنني تركت مديري القديم.", "mistake", "معلومات شخصية غير مهنية ونبرة سلبية عن المدير السابق."],
        ],
      ],
      [
        "مسؤولة الموارد البشرية",
        "That's helpful context. What specifically attracted you to our company?",
        "هذا واضح. ما الذي جذبك تحديداً للعمل في شركتنا؟",
        "اربط معرفتك بالشركة بقيمتك التي ستضيفها",
        "I've been following your growth in... and I'd love to contribute...",
        [
          ["I've followed your expansion in regional logistics, and your focus on fast delivery matches my background in process optimization.", "تابعت توسعكم في اللوجستيات الإقليمية، وتركيزكم على سرعة التسليم يطابق خبرتي في تحسين العمليات.", "best", "يثبت أنك بحثت عن الشركة ولديك هدف واضح."],
          ["You have a great reputation in the market and I want to grow with a strong team.", "لديكم سمعة قوية في السوق وأريد النمو مع فريق قوي.", "acceptable", "مقبول لكنه عام قليلاً؛ خصص اسم ميزة أو منتج للشركة."],
          ["Honestly, your office is ten minutes from my house and the salary looked high.", "بصراحة، مكتبكم يبعد عشر دقائق عن بيتي والراتب بدا عالياً.", "mistake", "يُظهر أنك لا تهتم برسالة الشركة أو دورك."],
        ],
      ],
      [
        "مسؤولة الموارد البشرية",
        "Why are you looking to leave your current role at this stage?",
        "لماذا تفكر في ترك وظيفتك الحالية في هذه المرحلة؟",
        "تحدث بإيجابية عن رغبتك في التطور دون ذمّ جهتك الحالية",
        "I've learned a lot in my current role, and now I'm looking for...",
        [
          ["I've learned a great deal with my current team, and now I'm ready for broader ownership and larger-scale projects.", "تعلمت الكثير مع فريقي الحالي، وأنا مستعد الآن لمسؤوليات أوسع ومشاريع أكبر.", "best", "رد دبلوماسي احترافي يركّز على الطموح لا الشكوى."],
          ["My current contract is wrapping up, so I'm exploring long-term opportunities.", "عقدي الحالي يشارف على الانتهاء، لذلك أبحث عن فرصة طويلة الأمد.", "acceptable", "واضح ومباشر وآمن جداً."],
          ["Because my manager doesn't appreciate anyone and our team is chaotic.", "لأن مديري لا يقدّر أحداً وفريقنا فوضوي جداً.", "mistake", "نقد بيئة العمل السابقة يعطي انطباعاً خطيراً للمُحاور."],
        ],
      ],
      [
        "مسؤولة الموارد البشرية",
        "What would you say is your biggest professional strength?",
        "ما هي أبرز نقطة قوة مهنية لديك برأيك؟",
        "اختر ميزة مرتبطة بالوظيفة وأثبتها بمثال قصير",
        "My strongest asset is..., for example...",
        [
          ["Staying calm under tight deadlines—last quarter I reorganized a delayed launch and still delivered on schedule.", "الهدوء تحت ضغط المواعيد — في الربع الماضي أعدت تنظيم إطلاق متأخر وسلمناه في موعده.", "best", "نقطة قوة + دليل عملي = إقناع كامل."],
          ["I'm very organized and good at communicating across departments.", "أنا منظم جداً وجيد في التواصل بين الأقسام.", "acceptable", "جميل، أضف مثالاً من سطر واحد ليصبح أقوى."],
          ["I don't really know, I'm just good at everything I try.", "لا أعرف حقاً، أنا ببساطة بارع في كل ما أجربه.", "mistake", "جواب مبالغ فيه ويفتقر للتواضع المهني."],
        ],
      ],
      [
        "مسؤولة الموارد البشرية",
        "Are you comfortable with our hybrid schedule—three days on-site and two remote?",
        "هل يناسبك نظامنا الهجين: ثلاثة أيام بالمكتب ويومان عن بُعد؟",
        "أكد مرونتك وجاهزيتك العملية للعمل ضمن النظام المطلوب",
        "Yes, that hybrid balance works very well for me because...",
        [
          ["Yes, that works really well for me. I enjoy collaborating in person and using remote days for deep focus.", "نعم، يناسبني تماماً. أستمتع بالتعاون الحضوري وأستثمر أيام العمل عن بُعد للتركيز العميق.", "best", "يُظهر نضجاً وإدارة ممتازة لوقتك."],
          ["Yes, three days in the office is completely fine with me.", "نعم، ثلاثة أيام في المكتب مناسبة لي تماماً.", "acceptable", "رد مباشر وواضح."],
          ["Wait, can I just work from home every day instead? Commuting is tiring.", "مهلاً، هل يمكنني العمل من البيت كل يوم بدلاً من ذلك؟ المواصلات متعبة.", "mistake", "رفض صريح لشرط واضح في بداية المقابلة المبدئية."],
        ],
      ],
      [
        "مسؤولة الموارد البشرية",
        "Everything looks solid. What's your notice period if we move forward?",
        "كل شيء يبدو ممتازاً. ما هي فترة الإشعار لديك إذا تابعنا الإجراءات؟",
        "أعطِ إطاراً زمنياً واضحاً والتزاماً مهنياً تجاه جهتك الحالية",
        "My standard notice period is..., and I can ensure a smooth handover.",
        [
          ["My standard notice period is thirty days, though I can discuss an earlier transition after a clean handover.", "فترة إشعاري القياسية ثلاثون يوماً، ويمكنني مناقشة انتقال أبكر بعد تسليم مهامي بنظام.", "best", "احترافية عالية تُطمئن الشركتين معاً."],
          ["I'm available to start in two weeks.", "أنا متاح للبدء خلال أسبوعين.", "acceptable", "مباشر وواضح جداً."],
          ["I can quit tomorrow morning without telling them if you pay me today.", "أستطيع ترك العمل غداً صباحاً دون إبلاغهم إن وظفتموني اليوم.", "mistake", "عدم احترام الالتزامات السابقة يثير الشك تجاه التزامك معهم أيضاً."],
        ],
      ],
    ],
  },
  {
    id: "int_software",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة مطوّر برمجيات وتقنية",
    settingAr: "مناقشة البنية التقنية، حل الأعطال، وجودة الكود",
    levelAr: "B1–C1",
    steps: [
      [
        "قائد الفريق التقني",
        "Thanks for joining. Tell me about a complex technical challenge you solved recently.",
        "شكراً لانضمامك. حدّثني عن تحدٍّ تقني معقد حللته مؤخراً.",
        "اشرح المشكلة التقنية + قرارك الهندسي + الأثر القابل للقياس",
        "We faced a bottleneck in..., so I redesigned...",
        [
          ["Our API response time spiked to 4 seconds under peak load. I added Redis caching and query indexes, cutting p95 latency to 180ms.", "ارتفع زمن استجابة الخادم إلى 4 ثوانٍ عند الذروة. أضفت تخزين Redis وفهارس قاعدة البيانات، فخفضت التأخير إلى 180 مللي ثانية.", "best", "شرح تقني دقيق مدعوم بأرقام قبل وبعد."],
          ["I fixed several slow database queries in our dashboard last month.", "أصلحت عدة استعلامات بطيئة في لوحة التحكم الشهر الماضي.", "acceptable", "صحيح، لكن اذكر كيف قيّمت المشكلة وما الأداة المستخدمة."],
          ["We had a bug, so I copied a solution from a forum and restarted the server.", "كان لدينا خطأ، فنسخت حلاً من منتدى وأعدت تشغيل الخادم.", "mistake", "يوحي بعشوائية هندسية وعدم فهم للسبب الجذري."],
        ],
      ],
      [
        "قائد الفريق التقني",
        "How do you balance shipping features quickly against writing maintainable tests and clean code?",
        "كيف توازن بين سرعة إطلاق الميزات وكتابة اختبارات وكود قابل للصيانة؟",
        "بيّن وعيك بأهمية الجودة العملية دون تعطيل العمل",
        "I prioritize automated tests around critical paths...",
        [
          ["I avoid over-engineering early, but I always write integration tests around critical flows like auth and billing so we move fast safely.", "أتجنب التعقيد المبكر، لكنني أكتب دائماً اختبارات للمسارات الحساسة كالدخول والفواتير كي نتحرك بسرعة وأمان.", "best", "توازن هندسي ناضج يفهم أولويات المنتج."],
          ["I try to write clean functions and add unit tests whenever there's time.", "أحاول كتابة دوال نظيفة وإضافة اختبارات كلما توفر وقت.", "acceptable", "مقبول لكنه يبدو كأن الاختبار أمر ثانوي."],
          ["Tests slow everything down, so I test manually once and push straight to production.", "الاختبارات تبطئ كل شيء، لذا أختبر يدوياً مرة واحدة وأرفع للإنتاج.", "mistake", "إشارة خطيرة لأي قائد فريق تقني."],
        ],
      ],
      [
        "قائد الفريق التقني",
        "Imagine production alerts go off at 2 PM because a deploy slowed checkout down. What are your first steps?",
        "تخيّل أن تنبيهات الإنتاج انطلقت الساعة الثانية لأن تحديثاً أبطأ صفحة الدفع. ما أول خطواتك؟",
        "أعطِ أولوية لاستقرار الخدمة والمستخدمين قبل التشخيص المطوّل",
        "First I'd mitigate user impact by checking metrics or rolling back...",
        [
          ["First I'd protect users by rolling back the recent deploy or toggling the feature flag, then inspect logs and reproduce locally.", "أولاً أحمي المستخدمين بالتراجع عن التحديث الأخير أو إطفاء الميزة، ثم أفحص السجلات وأعيد إنتاج الخلل محلياً.", "best", "منهجية استجابة حوادث احترافية 100%."],
          ["I'd immediately open the code editor and check all recent pull requests.", "سأفتح محرر الكود فوراً وأفحص جميع طلبات الدمج الأخيرة.", "acceptable", "خطوة جيدة للتحقيق، لكن استعادة الخدمة بالتراجع أولوية أسرع."],
          ["I would blame the QA tester for approving it and wait for them to fix it.", "سألوم مختبر الجودة لاعتماد التحديث وأنتظره ليصلحه.", "mistake", "تهرّب من المسؤولية أثناء الأزمة."],
        ],
      ],
      [
        "قائد الفريق التقني",
        "What's your approach during code reviews, both giving and receiving feedback?",
        "ما أسلوبك في مراجعة الكود، سواء عند تقديم الملاحظات أو استقبالها؟",
        "أظهر احتراماً وتعاوناً وتركيزاً على الكود لا الشخص",
        "I treat code reviews as collaborative learning focused on clarity...",
        [
          ["I separate critical bugs from style suggestions, explain the 'why', and welcome feedback on my own PRs without ego.", "أفصل بين الأخطاء الجوهرية ومقترحات الأسلوب، أشرح السبب، وأرحب بالنقد على كودي بلا حساسية.", "best", "عقليّة مهندس فريق ممتاز."],
          ["I leave short comments on bugs and approve once it runs.", "أترك تعليقات مختصرة على الأخطاء وأوافق بمجرد عمله.", "acceptable", "عملي ومختصر."],
          ["If someone critiques my code style, I argue until they accept my way.", "إذا انتقد أحد أسلوب كودي، أجادل حتى يقبل طريقتي.", "mistake", "يكشف عن عناد وضعف في روح الفريق."],
        ],
      ],
      [
        "قائد الفريق التقني",
        "Have you ever disagreed with a product manager on a technical trade-off? How did you handle it?",
        "هل اختلفت يوماً مع مدير المنتج حول حل تقني؟ كيف تصرفت؟",
        "اشرح النقاش القائم على البيانات والأثر التجاري",
        "I presented concrete trade-offs in time and risk...",
        [
          ["Yes—instead of just saying 'no', I mapped out a lightweight MVP option in two days alongside the full architecture with timelines.", "نعم — بدل قول لا فقط، عرضت خياراً أولياً سريعاً بيومين مقارنة بالحل الكامل مع جدول زمني واضح.", "best", "يحول الخلاف إلى خيارات قرار ذكية لمدير المنتج."],
          ["I explained why it was hard and we reached a compromise.", "شرحت لماذا الأمر صعب وتوصلنا لحل وسط.", "acceptable", "مقبول ولكن ينقصه إبراز البديل العملي."],
          ["I silently ignored their request and built what I thought was cooler.", "تجاهلت طلبهم بصمت وبنيت ما ظننته أروع.", "mistake", "انقطاع في التواصل وضرب لأهداف الفريق."],
        ],
      ],
      [
        "قائد الفريق التقني",
        "Do you have any questions for me about our engineering stack or team workflow?",
        "هل لديك أي أسئلة لي حول التقنيات لدينا أو طريقة عمل الفريق؟",
        "اسأل سؤالاً ذكياً يُظهر تفكيرك كمهندس فاعل في الفريق",
        "What does success look like in the first 90 days?",
        [
          ["What would a successful first 90 days look like for someone stepping into this role, and what's your biggest tech debt focus right now?", "كيف يبدو النجاح في أول 90 يوماً في هذا الدور، وما أبرز دين تقني تركزون على معالجته الآن؟", "best", "سؤال قوي جداً يكشف عن تفكير استراتيجي."],
          ["How many people are currently on the engineering team?", "كم عدد الأشخاص حالياً في الفريق التقني؟", "acceptable", "جيد وبسيط للتعرف على حجم الفريق."],
          ["No questions, I just want to know when I get my first bonus.", "لا أسئلة، فقط أريد معرفة متى أحصل على أول مكافأة.", "mistake", "تضييع فرصة عظيمة لترك أثر إيجابي أخير."],
        ],
      ],
    ],
  },
  {
    id: "int_support",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة خدمة العملاء والدعم",
    settingAr: "التعامل مع العملاء الغاضبين، التعاطف، وسرعة الحل",
    levelAr: "A2–B1",
    steps: [
      [
        "مديرة خدمة العملاء",
        "In this role, customers often reach out frustrated. What does great customer service mean to you?",
        "في هذا الدور يتواصل العملاء غالباً وهم منزعجون. ماذا تعني خدمة العملاء الممتازة لك؟",
        "ركّز على الاستماع، التعاطف الحقيقي، وإغلاق المشكلة من أول تواصل",
        "To me, great support combines genuine empathy with clear resolution...",
        [
          ["It means making the customer feel genuinely heard, owning the problem without shifting blame, and resolving it clearly in one interaction.", "تعني إشعار العميل أننا نسمعه بصدق، وتحمّل حل المشكلة بلا إلقاء لوم، وإنهائها بوضوح من أول تواصل.", "best", "تعريف احترافي مثالي لخدمة العملاء."],
          ["Being polite, fast, and answering tickets accurately.", "أن أكون مهذباً وسريعاً وأجيب بدقة.", "acceptable", "نقاط صحيحة لكن ينقصها جانب التعاطف وملكية الحل."],
          ["Just sending canned template replies as fast as possible to close more tickets.", "إرسال ردود جاهزة بأسرع وقت فقط لإغلاق أكبر عدد من التذاكر.", "mistake", "السرعة على حساب رضا العميل غير مقبولة."],
        ],
      ],
      [
        "مديرة خدمة العملاء",
        "Roleplay moment: I'm a customer who received a damaged package before a birthday tonight. Go ahead!",
        "تحدّي عملي: أنا عميلة وصلها طرد تالف قبل حفلة عيد ميلاد الليلة. تفضل، كيف ترد عليّ؟",
        "تعاطف فوراً وقدّم حلاً عملياً سريعاً يراعي ضيق الوقت",
        "I completely understand how frustrating that is before tonight's event...",
        [
          ["I'm truly sorry that arrived damaged right before tonight's party. Let me check express local pickup or an instant refund plus priority courier right now.", "أنا آسف حقاً لوصوله تالفاً قبل حفلة الليلة. سأتحقق الآن من استلام فوري محلي أو استرداد فوري مع توصيل مستعجل.", "best", "تعاطف + سرعة استجابة + خيارات واقعية تنقذ مناسبة العميل."],
          ["I'm sorry about that. Please send a photo and we will refund you in 5 business days.", "آسف لذلك. أرسلي صورة وسنعيد المبلغ خلال 5 أيام عمل.", "acceptable", "مقبول إجرائياً لكنه جامد أمام ظرف مستعجل."],
          ["Well, shipping carriers drop boxes sometimes—that's not really our fault.", "حسناً شركات الشحن تسقط الصناديق أحياناً — هذا ليس خطأنا حقاً.", "mistake", "التبرير وإلقاء اللوم يضاعفان غضب العميل فوراً."],
        ],
      ],
      [
        "مديرة خدمة العملاء",
        "What do you do if a customer asks for something strictly against company policy?",
        "ماذا تفعل إذا طلب عميل أمراً مخالفاً لسياسة الشركة بشكل صريح؟",
        "ارفض بلباقة مع تقديم البديل الأقرب الممكن دون قسوة",
        "I explain what we can do instead rather than leading with a flat 'no'...",
        [
          ["I acknowledge their need, explain the limitation calmly without hiding behind 'policy', and offer the closest alternative like store credit.", "أقدّر حاجتهم، أشرح القيد بهدوء دون ترديد كلمة سياسة بجفاف، وأقدم أقرب بديل كرصيد شراء.", "best", "أسلوب إيجابي يحوّل الرفض إلى تعاون."],
          ["I politely tell them company policy doesn't allow it.", "أخبرهم بأدب أن سياسة الشركة لا تسمح بذلك.", "acceptable", "مهذب لكنه يفتقد البدائل المرنة."],
          ["I argue back and tell them they should have read the fine print.", "أجادلهم وأقول كان يجب أن يقرؤوا الشروط الدقيقة.", "mistake", "عدائي تماماً ضد العميل."],
        ],
      ],
      [
        "مديرة خدمة العملاء",
        "How do you handle a high-volume shift when 40 chats come in at once?",
        "كيف تدير يوم عمل مزدحم حين تتدفق 40 محادثة في نفس الوقت؟",
        "بيّن قدرتك على فرز الأولويات والحفاظ على الجودة والهدوء",
        "I triage urgent cases first while keeping calm communication...",
        [
          ["I triage urgent issues like failed payments first, use personalized snippets for common questions, and set realistic response expectations.", "أفرز الحالات الطارئة كفشل الدفع أولاً، أستخدم قوالب مخصصة للأسئلة المتكررة، وأوضح زمن الرد بواقعية.", "best", "تنظيم عملي ذكي يحافظ على الجودة."],
          ["I just take one ticket at a time and try to type faster.", "آخذ تذكرة واحدة تلو الأخرى وأحاول الكتابة أسرع.", "acceptable", "طبيعي، لكن الفرز المنهجي أفضل."],
          ["I copy the same generic apology to everyone so the queue clears.", "أنسخ نفس الاعتذار العام للجميع لتفريغ القائمة.", "mistake", "يضاعف التذاكر المتكررة لاحقاً."],
        ],
      ],
      [
        "مديرة خدمة العملاء",
        "Tell me how you turn repeated support tickets into value for the whole company.",
        "أخبرني كيف تحوّل شكاوى العملاء المتكررة إلى فائدة لكل الشركة.",
        "أظهر نظرة استباقية تبحث عن سبب الشكاوى لمنع تكرارها",
        "I tag recurring trends and share clear summaries with product...",
        [
          ["When I notice the same confusion three times, I tag the trend, draft a clearer help-center article, and flag it to the product team.", "عندما ألاحظ تكرار نفس الالتباس ثلاث مرات، أوثق النمط، أكتب مقال مساعدة أوضح، وأبلغ فريق المنتج.", "best", "دعم عملاء استراتيجي يرفع قيمة الموظف."],
          ["I mention common questions to my supervisor on Friday.", "أذكر الأسئلة الشائعة لمشرفي يوم الجمعة.", "acceptable", "خطوة إيجابية جيدة."],
          ["That's the engineering team's job; I just answer chats.", "هذه مهمة المهندسين؛ أنا أجيب على المحادثات فقط.", "mistake", "تفكير محدود يغفل دورك في تحسين المنتج."],
        ],
      ],
      [
        "مديرة خدمة العملاء",
        "What metrics do you care about most in support?",
        "ما المؤشرات التي تهتم بها أكثر في الدعم الفني وخدمة العملاء؟",
        "وازن بين سرعة الاستجابة ورضا العميل الفعلي",
        "CSAT paired with first-contact resolution shows true quality...",
        [
          ["I track CSAT alongside First-Contact Resolution—fast replies only matter if the customer doesn't have to write back twice.", "أتابع رضا العميل مع نسبة الحل من أول تواصل — الرد السريع لا يكفي إن اضطر العميل لمراسلتنا مرتين.", "best", "وعي عميق بجودة الدعم الحقيقية."],
          ["Customer satisfaction score and average response time.", "نسبة رضا العملاء ومتوسط زمن الرد.", "acceptable", "مؤشرات صحيحة ومهمة."],
          ["Only closing as many tickets per hour as possible.", "فقط إغلاق أكبر عدد من التذاكر في الساعة.", "mistake", "تركيز أحادي يدمر تجربة العميل."],
        ],
      ],
    ],
  },
  {
    id: "int_sales",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة المبيعات وتطوير الأعمال",
    settingAr: "الإقناع، معالجة اعتراض السعر، وتحقيق الأهداف الشهرية",
    levelAr: "B1–B2",
    steps: [
      [
        "مدير المبيعات",
        "Walk me through how you prepare for a discovery call with a new prospect.",
        "اشرح لي كيف تستعد لمكالمة استكشافية مع عميل محتمل جديد.",
        "ركز على بحثك عن العميل وأسئلة تشخيص احتياجاته لا عرض المنتج فوراً",
        "I research their industry pain points and prepare open discovery questions...",
        [
          ["I spend 10 minutes reviewing their website and recent news, then prepare open questions to uncover their bottleneck before pitching.", "أراجع موقعهم وأخبارهم 10 دقائق، ثم أحضر أسئلة مفتوحة لكشف مشكلتهم قبل بدء العرض.", "best", "منهجية استشارية احترافية في المبيعات."],
          ["I prepare a full slide deck showing all of our product features.", "أحضر عرضاً كاملاً يوضح كل مزايا منتجنا.", "acceptable", "مقبول لكنه تقليدي؛ الاستماع للعميل أولاً أقوى."],
          ["I wing it on the call and talk about our discounts right away.", "أرتجل في المكالمة وأتحدث عن خصوماتنا فوراً.", "mistake", "حرق القيمة مبكراً وفوضى بيعية."],
        ],
      ],
      [
        "مدير المبيعات",
        "A prospect says, 'Your product looks great, but it's way over our budget.' How do you respond?",
        "عميل يقول: منتجكم رائع لكنه أعلى بكثير من ميزانيتنا. كيف ترد؟",
        "اسأل عن الأولوية واحسب العائد على الاستثمار بدل خفض السعر فوراً",
        "I explore what budget gaps exist and link price back to ROI...",
        [
          ["I'd ask what feels tight—cash flow or expected return—and quantify how many hours or lost deals our tool saves them monthly.", "أسأل أين التحدي: التدفق أم العائد؟ وأوضح بالأرقام كم ساعة أو صفقة يوفرها لهم النظام شهرياً.", "best", "معالجة اعتراض ذكية تحوّل السعر إلى استثمار."],
          ["I'd offer a smaller starter tier that fits closer to their budget.", "أعرض عليهم باقة أصغر تناسب ميزانيتهم أكثر.", "acceptable", "حل مرن جيد للحفاظ على الصفقة."],
          ["I'd cut the price by 40% immediately just so I don't lose them.", "أخفض السعر 40% فوراً حتى لا أخسرهم.", "mistake", "تدمير هامش الربح وإظهار ضعف الثقة بالمنتج."],
        ],
      ],
      [
        "مدير المبيعات",
        "Tell me about a time you missed your monthly sales target. What happened?",
        "حدثني عن مرة لم تحقق فيها هدفك الشهري. ماذا حدث وكيف تعاملت معها؟",
        "تحمل المسؤولية بوضوح واشرح التعديل العملي في الشهر التالي",
        "I reviewed my pipeline conversion rates and adjusted...",
        [
          ["Early in my career I relied on two big deals that stalled. Since then, I keep my pipeline 3x quota and hit target four quarters straight.", "في بدايتي اعتمدت على صفقتين كبيرتين وتأجلتا. منذ ذلك الحين أبقي فرصي 3 أضعاف الهدف وحققت النجاح 4 فصول متتالية.", "best", "صدق + درس تكتيكي + نتيجة لاحقة."],
          ["Last summer market demand dropped, so I worked harder the next month.", "الصيف الماضي هبط السوق فعملت بجهد أكبر الشهر التالي.", "acceptable", "صادق لكنه يفتقر للتحليل الشخصي."],
          ["Our marketing leads were terrible, so honestly nobody could hit that target.", "العملاء من التسويق كانوا سيئين، بصراحة لا أحد يستطيع تحقيق ذلك الرقم.", "mistake", "إلقاء اللوم على التسويق صفة مرفوضة في المبيعات."],
        ],
      ],
      [
        "مدير المبيعات",
        "How do you follow up with a lead who went silent after a strong demo without sounding pushy?",
        "كيف تتابع مع عميل اختفى بعد عرض تجريبي ممتاز دون أن تبدو مزعجاً؟",
        "أرسل قيمة جديدة مفيدة مرتبطة بمحادثتكم لا مجرد عبارة (هل فكرتم؟)",
        "I send a concise insight or case study tied to their goal...",
        [
          ["I send a short note sharing a relevant case study or quick ROI summary for their boss, ending with a simple yes/no timeline check.", "أرسل رسالة قصيرة بدراسة حالة مشابهة أو ملخص عائد يفيد مديره، وأختم بسؤال زمني واضح.", "best", "متابعة ذكية تضيف قيمة وتحترم وقت العميل."],
          ["I call them every morning until they pick up.", "أتصل بهم كل صباح حتى يردوا.", "acceptable", "إصرار جيد لكنه قد يصبح مزعجاً جداً."],
          ["I write 'Just checking in again!' five times.", "أكتب 'فقط أتفقد الأخبار مجدداً!' خمس مرات.", "mistake", "رسالة تقليدية مملة لا تقدم أي قيمة."],
        ],
      ],
      [
        "مدير المبيعات",
        "Sell me this reusable coffee cup in 20 seconds.",
        "بعني هذا الكوب القابل لإعادة الاستخدام في 20 ثانية.",
        "ابدأ بسؤال سريع أو فائدة ملموسة للمشتري بدل وصف البلاستيك",
        "How often do you grab coffee on the go? Notice how...",
        [
          ["Quick question—do you buy coffee daily? This keeps drinks hot 6 hours, never leaks in a laptop bag, and pays for itself via cafe cup discounts in two weeks.", "سؤال سريع — هل تشتري قهوة يومياً؟ هذا يحفظ الحرارة 6 ساعات، لا يسرب في حقيبة اللابتوب، ويعيد ثمنه بخصومات المقاهي خلال أسبوعين.", "best", "بيع بالاحتياج والفائدة والمال في جملتين."],
          ["It's a very sturdy cup made of stainless steel and it looks stylish.", "إنه كوب متين من الفولاذ المقاوم للصدأ وشكله أنيق.", "acceptable", "يصف الميزات لكنه نسي حاجة العميل."],
          ["It's ten dollars. Want it?", "سعره عشر دولارات. تريده؟", "mistake", "لا يوجد أي إقناع أو قيمة."],
        ],
      ],
      [
        "مدير المبيعات",
        "What keeps you motivated in sales even after hearing ten rejections in a row?",
        "ما الذي يبقي حماسك في المبيعات حتى بعد سماع عشر مرات رفض متتالية؟",
        "أظهر ثباتاً نفسياً ورؤية إحصائية للتعلم من كل مكالمة",
        "Every 'no' narrows the pipeline and sharpens my next pitch...",
        [
          ["Rejection isn't personal—it's data. I review recordings to tweak my opener, celebrate small wins, and trust the daily outreach math.", "الرفض ليس شخصياً بل بيانات. أراجع مكالماتي لأطور البداية، وألتزم بأرقام التواصل اليومي.", "best", "عقلية احترافية صلبة ومقنعة جداً."],
          ["I stay focused on earning commission and reaching my monthly goals.", "أبقى مركزاً على العمولات وتحقيق أهدافي الشهرية.", "acceptable", "صريح ومفهوم في المبيعات."],
          ["Actually, rejections make me feel depressed for the rest of the day.", "في الحقيقة، الرفض يشعرني بالإحباط لبقية اليوم.", "mistake", "يثير القلق بشأن قدرتك على الاستمرار بالضغط البيعي."],
        ],
      ],
    ],
  },
  {
    id: "int_medical",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة التمريض والرعاية الصحية",
    settingAr: "سلامة المرضى، الطوارئ، والعمل الجماعي الطبي",
    levelAr: "B1–B2",
    steps: [
      [
        "رئيسة التمريض",
        "Why did you choose nursing and patient care as your career path?",
        "لماذا اخترت التمريض والرعاية الصحية كمسار مهني؟",
        "امزج بين الشغف الإنساني والدقة السريرية",
        "I'm drawn to combining clinical precision with human reassurance...",
        [
          ["I love combining clinical precision with calm reassurance—helping patients and families feel safe during scary moments gives my work deep meaning.", "أحب الجمع بين الدقة السريرية والطمأنة الإنسانية — مساعدة المرضى وعائلاتهم على الأمان تمنح عملي معنى عميقاً.", "best", "إجابة متوازنة بين العلم والرحمة."],
          ["I enjoy working in hospitals and helping sick people recover.", "أستمتع بالعمل في المستشفيات ومساعدة المرضى على التعافي.", "acceptable", "إنساني وجميل، ويمكن تعميقه أكثر."],
          ["Because hospital jobs always pay steady salaries.", "لأن وظائف المستشفيات رواتبها ثابتة دائماً.", "mistake", "دافع مادي بحت غير كافٍ في المهن الطبية."],
        ],
      ],
      [
        "رئيسة التمريض",
        "Three patients call for assistance at the same moment. How do you prioritize?",
        "ثلاثة مرضى طلبوا المساعدة في اللحظة نفسها. كيف ترتب الأولويات؟",
        "طبّق أولوية السلامة التنفسية والحيوية (ABC) قبل الحالات المستقرة",
        "I assess acuity immediately—airway, breathing, acute distress first...",
        [
          ["I prioritize by clinical acuity—checking anyone with breathing distress, chest pain, or fall risk first, while delegating routine requests to aides.", "أرتب حسب الخطورة السريرية — أفحص ضيق التنفس أو ألم الصدر أولاً، وأفوّض الطلبات الروتينية للمساعدين.", "best", "تطبيق سليم جداً لفرز الطوارئ السريري."],
          ["I walk room by room starting with the closest patient.", "أمر غرفة بغرفة بدءاً من أقرب مريض.", "acceptable", "خطر إذا كان المريض الأبعد في حالة حرجة."],
          ["I answer whichever patient is shouting the loudest first.", "أستجيب للمريض الأعلى صوتاً أولاً.", "mistake", "خطأ سريري جسيم؛ الصامت قد يكون في خطر أكبر."],
        ],
      ],
      [
        "رئيسة التمريض",
        "What do you do if you notice a medication dose looks unusually high before administering it?",
        "ماذا تفعل إذا لاحظت أن جرعة دواء تبدو مرتفعة بشكل غير معتاد قبل إعطائها؟",
        "أوقف الإعطاء فوراً وتحقق من الطبيب الواصف والصيدلي",
        "Patient safety comes first, so I hold the dose and verify immediately...",
        [
          ["I hold the dose immediately, cross-check the chart and allergies, and politely verify directly with the prescribing physician before giving anything.", "أوقف الجرعة فوراً، أراجع الملف والحساسية، وأتحقق بأدب مباشرة من الطبيب قبل إعطاء أي شيء.", "best", "التزام كامل ببروتوكول سلامة المريض."],
          ["I ask another nurse nearby if she thinks the dose is fine.", "أسأل ممرضة قريبة إن كانت تظن الجرعة سليمة.", "acceptable", "لا يكفي؛ التحقق يجب أن يكون من المصدر الطبي الرسمي."],
          ["If the doctor typed it, I just give it—I shouldn't question doctors.", "إن كتبها الطبيب أعطيها كما هي — لا ينبغي مناقشة الأطباء.", "mistake", "قد يسبب خطأً طبياً قاتلاً؛ التحقق المزدوج واجبك."],
        ],
      ],
      [
        "رئيسة التمريض",
        "How do you comfort a worried family member who demands immediate updates?",
        "كيف تهدئ أحد أفراد عائلة قلقاً يطلب تحديثات فورية متكررة؟",
        "تواصل بهدوء وشفافية ضمن حدود المعلومات المصرح بها",
        "I validate their anxiety and set clear check-in expectations...",
        [
          ["I speak calmly at eye level, acknowledge their fear, share approved status updates clearly, and promise an exact time for the next update.", "أتحدث بهدوء ووضوح، أتفهم خوفهم، أشارك الوضع المصرح به بدقة، وأعدهم بموعد محدد للتحديث القادم.", "best", "احتواء إنساني رائع يقلل التوتر في القسم."],
          ["I tell them the doctor will talk to them later and ask them to wait outside.", "أقول لهم سيتحدث الطبيب معهم لاحقاً وأطلب منهم الانتظار بالخارج.", "acceptable", "مختصر جداً وقد يزيد قلق الأسرة."],
          ["I tell them they are blocking the hallway and need to calm down.", "أخبرهم أنهم يسدون الممر ويجب أن يهدؤوا.", "mistake", "أسلوب جاف يزيد الصدام."],
        ],
      ],
      [
        "رئيسة التمريض",
        "How do you prevent burnout during back-to-back 12-hour shifts?",
        "كيف تحمي نفسك من الإرهاق خلال مناوبات 12 ساعة المتتالية؟",
        "اذكر عادات واقعية للعناية الذاتية وفصل الضغط بعد الدوام",
        "Clear shift handovers, hydration, and decompressing off-duty...",
        [
          ["During shifts I rely on structured checklists so fatigue doesn't cause errors; off-duty I sleep well, exercise, and leave work stress at the door.", "أثناء المناوبة أعتمد على قوائم التحقق لمنع أخطاء التعب، وخارجها أنام جيداً وأمارس الرياضة.", "best", "يربط بين سلامة المرضى والعناية الذاتية."],
          ["I drink lots of coffee and push through.", "أشرب الكثير من القهوة وأكمل العمل.", "acceptable", "حل مؤقت لا يمنع الاحتراق الوظيفي."],
          ["I usually get irritable near hour ten, honestly.", "بصراحة عادة أصبح عصبياً قرب الساعة العاشرة.", "mistake", "انطباع مقلق عن الثبات تحت ضغط المناوبات."],
        ],
      ],
      [
        "رئيسة التمريض",
        "Tell me how you handle handovers at shift change.",
        "حدّثني كيف تدير تسليم المرضى عند تبديل المناوبة.",
        "استخدم منهجية واضحة مثل SBAR لتفادي ضياع أي تفصيل حيوي",
        "I use structured bedside SBAR handovers with vitals and pending labs...",
        [
          ["I use SBAR bedside handovers covering vitals, pending labs, pain levels, and high-risk alerts so the incoming nurse starts with zero blind spots.", "أستخدم تسليم SBAR بجانب السرير شاملاً العلامات الحيوية والتحاليل المعلقة وتنبيهات الخطر دون ثغرات.", "best", "احترافية سريرية معيارية عالمياً."],
          ["I give a quick verbal summary at the nurses' station.", "أعطي ملخصاً شفهياً سريعاً عند مكتب التمريض.", "acceptable", "مقبول لكن التسليم المنظم أأمن."],
          ["I tell them to read the notes themselves because I'm rushing home.", "أقول لهم اقرؤوا الملاحظات بأنفسكم لأنني مستعجل للبيت.", "mistake", "خطر كبير على استمرارية رعاية المريض."],
        ],
      ],
    ],
  },
  {
    id: "int_finance",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة المحاسبة والمالية",
    settingAr: "الدقة الرقمية، التقارير الشهرية، والالتزام بالمعايير",
    levelAr: "B1–C1",
    steps: [
      [
        "المدير المالي",
        "How do you ensure 100% accuracy when preparing monthly financial closes under tight deadlines?",
        "كيف تضمن دقة 100% عند إعداد الإغلاق المالي الشهري تحت ضغط المواعيد؟",
        "اشرح نظام المطابقات المزدوجة وأتمتة الفحص",
        "I follow a phased close checklist with automated reconciliations...",
        [
          ["I use a standardized T-minus close checklist, automate variance checks in Excel, and reconcile bank feeds weekly instead of waiting until month-end.", "أستخدم قائمة إغلاق مرحلية، وأؤتمت فحص الفروقات، وأطابق البنوك أسبوعياً بدل انتظار نهاية الشهر.", "best", "انضباط مالي ممتاز يمنع أخطاء اللحظة الأخيرة."],
          ["I double-check the final spreadsheets manually before sending them.", "أراجع الجداول النهائية يدوياً مرتين قبل إرسالها.", "acceptable", "حريص لكنه أبطأ في المؤسسات الكبيرة."],
          ["If the balance is off by a few hundred dollars, I just adjust miscellaneous expenses.", "إذا اختلف الرصيد بمئات دولارات أعدّل بند النثريات فقط.", "mistake", "مخالفة محاسبية جسيمة تفقدك الثقة فوراً."],
        ],
      ],
      [
        "المدير المالي",
        "Walk me through how you explain complex financial numbers to a non-finance manager.",
        "اشرح لي كيف تبسّط أرقاماً مالية معقدة لمدير غير مالي.",
        "اربط الأرقام بالقرارات التشغيلية بلغة واضحة دون تعقيد محاسبي",
        "I translate ratios into plain operational actions and visual trends...",
        [
          ["I drop accounting jargon, show a simple one-page trend visual, and frame what the numbers mean for their hiring or marketing budget.", "أتجنب المصطلحات المعقدة، أعرض رسماً واضحاً بصفحة واحدة، وأترجم الأرقام إلى أثر عملي على ميزانية التوظيف أو التسويق.", "best", "مهارة نادرة تميز المحلل المالي القوي."],
          ["I send them the full balance sheet and highlight the totals.", "أرسل لهم الميزانية العمومية الكاملة وأظلل المجاميع.", "acceptable", "واضح نسبياً لكنه يحتاج تفسيراً."],
          ["If they don't understand GAAP terms, that's not really my problem.", "إن لم يفهموا المصطلحات المحاسبية فتلك ليست مشكلتي.", "mistake", "انعدام مهارات التواصل مع الإدارة."],
        ],
      ],
      [
        "المدير المالي",
        "Suppose you discover an unapproved invoice paid twice by mistake. What's your action plan?",
        "افترض أنك اكتشفت فاتورة غير معتمدة دُفعت مرتين بالخطأ. ما خطة عملك؟",
        "وثّق الحادثة، ارفع تنبيهاً فورياً، استرجع المبلغ وأغلق الثغرة",
        "I freeze further payouts, document the audit trail, contact the vendor...",
        [
          ["I log the exact audit trail, notify the controller immediately, request a refund or credit memo from the vendor, and add a duplicate-invoice rule.", "أوثق سجل التدقيق فوراً، أبلغ المراقب المالي، أطلب استرداداً من المورد، وأضيف قاعدة تمنع تكرار الفاتورة.", "best", "استجابة كاملة: معالجة + استرداد + وقاية."],
          ["I email the vendor quietly to send the money back.", "أراسل المورد بهدوء لإرجاع المبلغ.", "acceptable", "ناقص؛ يجب إبلاغ الإدارة وتحديث الضوابط الداخلية."],
          ["I ignore it since it's already paid and hope nobody audits that account.", "أتجاهلها لأنها دُفعت بالفعل وآمل ألا يدققها أحد.", "mistake", "خرق واضح للنزاهة المالية."],
        ],
      ],
      [
        "المدير المالي",
        "Which Excel or BI tools do you rely on daily, and what's a workflow you automated?",
        "ما أدوات إكسل أو ذكاء الأعمال التي تعتمد عليها يومياً، وما المهمة التي أتمتّها؟",
        "اذكر أدوات حقيقية (Pivot, XLOOKUP, Power Query) بنتيجة واضحة",
        "Using Power Query and XLOOKUP, I reduced weekly reporting from...",
        [
          ["I rely heavily on Power Query, Pivot Tables, and XLOOKUP; automating our weekly cash-flow merge saved four hours every Monday.", "أعتمد على Power Query والجداول المحورية وXLOOKUP؛ أتمتة دمج التدفق النقدي الأسبوعي وفّرت 4 ساعات كل اثنين.", "best", "خبرة عملية ملموسة ومطلوبة جداً."],
          ["I use SUM and VLOOKUP in Excel regularly.", "أستخدم SUM وVLOOKUP في إكسل بانتظام.", "acceptable", "أساسيات جيدة لكن يُفضل إظهار مهارات أحدث."],
          ["I just type numbers manually into calculators and copy results.", "أكتب الأرقام يدوياً في الآلة الحاسبة وأنسخ النتائج.", "mistake", "أسلوب يدوي معرض للأخطاء وغير كفؤ."],
        ],
      ],
      [
        "المدير المالي",
        "How do you handle a department head pushing you to bend budget rules for an urgent purchase?",
        "كيف تتعامل مع رئيس قسم يضغط عليك لتجاوز قواعد الميزانية لشراء عاجل؟",
        "حافظ على الالتزام مع البحث عن مسار اعتماد رسمي سريع",
        "I uphold compliance while offering a clean escalation path...",
        [
          ["I stay firm on compliance, clarify the remaining budget options, and help prepare a fast variance approval request for CFO sign-off.", "أتمسك بالامتثال، أوضح الخيارات المتاحة في الميزانية، وأساعده في رفع طلب استثناء رسمي للمدير المالي.", "best", "صلابة نزيهة مع روح تعاون بناءة."],
          ["I tell them no because rules are rules.", "أقول لهم لا لأن القوانين قوانين.", "acceptable", "صحيح أمنياً لكنه قد يكون صدامياً بلا بديل."],
          ["I backdate the expense into last quarter so it passes.", "أُسجّل تاريخ المصروف بالربع الماضي لكي يمر.", "mistake", "تزوير محاسبي غير مقبول مطلقاً."],
        ],
      ],
      [
        "المدير المالي",
        "Cash flow looks tight next quarter despite strong booked sales. Why could that happen?",
        "التدفق النقدي يبدو ضيقاً للربع القادم رغم قوة المبيعات المسجلة. لماذا قد يحدث ذلك؟",
        "وضّح الفرق الجوهري بين الربح الدفتري وتحصيل النقد الفعلي",
        "Revenue recognition differs from cash collection timing—receivables or inventory...",
        [
          ["Profit isn't cash—slow customer collections (high DSO), upfront inventory spending, or heavy CapEx can squeeze cash even during high sales.", "الربح ليس نقداً — بطء تحصيل الذمم، شراء المخزون مقدماً، أو النفقات الرأسمالية يضغطون على السيولة رغم ارتفاع المبيعات.", "best", "فهم مالي عميق ودقيق جداً."],
          ["Maybe customers haven't paid their invoices yet.", "ربما لم يدفع العملاء فواتيرهم بعد.", "acceptable", "صحيح جزئياً ومباشر."],
          ["That's impossible—if sales are high, cash must be high too.", "مستحيل — إذا ارتفعت المبيعات فلا بد أن يرتفع النقد.", "mistake", "خلط أساسي في مبادئ المحاسبة."],
        ],
      ],
    ],
  },
  {
    id: "int_leadership",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة القيادة وإدارة الفرق",
    settingAr: "التفويض، حل النزاعات، وتطوير أداء الموظفين",
    levelAr: "B2–C1",
    steps: [
      [
        "نائب الرئيس التنفيذي",
        "How would you describe your leadership style when managing a diverse team?",
        "كيف تصف أسلوبك القيادي عند إدارة فريق متنوع المهارات؟",
        "ركّز على التمكين والوضوح والمساءلة بدل التحكم الدقيق",
        "I lead with clear outcomes, psychological safety, and tailored coaching...",
        [
          ["I set clear goals and ownership, support juniors closely while giving seniors autonomy, and run regular 1-on-1s focused on blockers and growth.", "أضع أهدافاً واضحة وملكية للعمل، أدعم المبتدئين عن قرب وأمنح الخبراء حرية التصرف مع اجتماعات فردية منتظمة.", "best", "قيادة مرنة متكاملة ومحترفة."],
          ["I try to be friendly and supportive so everyone gets along.", "أحاول أن أكون ودوداً وداعماً ليتفق الجميع.", "acceptable", "إيجابي لكنه يغفل جانب الأهداف والمحاسبة."],
          ["I check every email my team sends so nothing goes wrong.", "أفحص كل رسالة يرسلها فريقي حتى لا يحدث خطأ.", "mistake", "إدارة دقيقة مفرطة تقتل إبداع الفريق وتستنزف القائد."],
        ],
      ],
      [
        "نائب الرئيس التنفيذي",
        "Two top performers on your team are clashing constantly over project ownership. How do you step in?",
        "اثنان من أميز موظفيك يتصادمان باستمرار حول ملكية المشروع. كيف تتدخل؟",
        "اجمع الطرفين، ركّز على الهدف المشترك، وافصل المسؤوليات بوضوح",
        "I meet privately first, then align them around clear RACI boundaries...",
        [
          ["I hear each perspective privately first, then bring them together to define clear RACI ownership boundaries tied to shared KPIs.", "أسمع كل طرف على انفراد أولاً، ثم أجمعهما لتحديد صلاحيات واضحة مرتبطة بأهدافنا المشتركة.", "best", "حل نزاع قيادي هادئ وهيكلي."],
          ["I tell them to stop arguing and split the project down the middle.", "أقول لهما توقفا عن الجدال واقسما المشروع نصفين.", "acceptable", "حل سريع لكنه قد لا يعالج سبب الاحتكاك."],
          ["I let them fight it out—conflict builds toughness.", "أتركهما يتصارعان — الخلاف يصنع القوة.", "mistake", "تسميم بيئة العمل وتأخير المشاريع."],
        ],
      ],
      [
        "نائب الرئيس التنفيذي",
        "Tell me how you handle delivering tough performance feedback to a struggling employee.",
        "أخبرني كيف تقدم تقييم أداء صعب لموظف متراجع المستوى.",
        "كن صريحاً ومحدداً بالوقائع، وبنّاءً بخطة دعم زمنية",
        "With specific behavioral examples, clear expectations, and a coaching plan...",
        [
          ["I deliver feedback promptly in private using concrete examples—never vague labels—and partner on a 30-day support plan with clear milestones.", "أقدمه مبكراً على انفراد بأمثلة واقعية محددة، ونضع معاً خطة دعم لـ30 يوماً بمؤشرات واضحة.", "best", "وضوح + رحمة + التزام بالتحسن."],
          ["I soften it carefully so I don't hurt their feelings.", "ألطّف الكلام جداً حتى لا أجرح مشاعرهم.", "acceptable", "المجاملة المفرطة تظلم الموظف وتمنعه من التطور."],
          ["I wait until annual review day and surprise them with a low score.", "أنتظر التقييم السنوي وأفاجئهم بدرجة منخفضة.", "mistake", "مفاجأة قاسية غير عادلة في القيادة."],
        ],
      ],
      [
        "نائب الرئيس التنفيذي",
        "Executive leadership suddenly changes quarterly priorities mid-sprint. How do you align your team?",
        "الإدارة العليا غيّرت أولويات الربع فجأة في منتصف التنفيذ. كيف توحّد فريقك؟",
        "امنع الإحباط بشرح السبب، احمِ الفريق بإلغاء المهام القديمة مقابل الجديدة",
        "I explain the business 'why', re-scope old tasks transparently...",
        [
          ["I transparently explain the business 'why', formally pause lower-priority tasks so burnout doesn't spike, and break the new goal into calm steps.", "أشرح السبب التجاري بشفافية، أوقف المهام الأقل أهمية رسمياً لحماية الفريق من الضغط، وأقسّم الهدف الجديد بهدوء.", "best", "قيادة تمتص الصدمة وتصنع الوضوح."],
          ["I just pass the email forward and ask everyone to work weekends.", "أعيد توجيه البريد فقط وأطلب من الجميع العمل نهاية الأسبوع.", "acceptable", "يولد سخطاً وإرهاقاً سريعاً."],
          ["I complain with my team about how clueless management is.", "أشتكي مع فريقي من تخبط الإدارة.", "mistake", "يفقدك المصداقية أمام الإدارة والفريق معاً."],
        ],
      ],
      [
        "نائب الرئيس التنفيذي",
        "How do you decide what to delegate versus what to keep on your own plate?",
        "كيف تقرر ما تفوّضه لفريقك مقابل ما تحتفظ به لنفسك؟",
        "احتفظ بالاستراتيجية والتطوير وبعض القرارات الحساسة وفوّض مهام التنفيذ للتطوير",
        "I keep strategy and people decisions, and delegate growth opportunities...",
        [
          ["I keep hiring, strategy, and sensitive escalations, while delegating well-scoped execution tasks that stretch team members' skills with clear guardrails.", "أحتفظ بالتوظيف والاستراتيجية، وأفوض مهام التنفيذ التي تنمي مهارات الفريق مع ضوابط واضحة.", "best", "تفويض يبني صفاً ثانياً من القادة."],
          ["I delegate the boring tasks nobody likes doing.", "أفوض المهام المملة التي لا يحبها أحد.", "acceptable", "خطأ شائع؛ التفويض الحقيقي فرصة نمو للفريق."],
          ["It's faster if I just do all the important work myself.", "الأسرع أن أنفذ كل الأعمال المهمة بنفسي.", "mistake", "عقلية الفرد الواحد لا تصلح للقيادة."],
        ],
      ],
      [
        "نائب الرئيس التنفيذي",
        "How do you measure your own success as a manager?",
        "كيف تقيس نجاحك الشخصي كمدير؟",
        "نجاحك يُقاس بنمو فريقك وتحقيق الأهداف المستدامة",
        "My success is reflected in team retention, promotions, and consistent delivery...",
        [
          ["Through consistent team delivery without burnout, strong retention, and seeing team members grow into promotions or bigger roles.", "بتحقيق الأهداف باستمرار دون احتراق، واستقرار الفريق، وترقية أعضائه لأدوار أكبر.", "best", "رؤية قيادية ناضجة ومقنعة للغاية."],
          ["By hitting all our department targets every quarter.", "بتحقيق كل أهداف قسمنا كل ربع سنة.", "acceptable", "مهم لكنه يغفل بناء الأفراد."],
          ["Whether everyone likes me personally.", "بمدى محبة الجميع لي شخصياً.", "mistake", "السعي للشعبية يضعف اتخاذ القرارات الصعبة."],
        ],
      ],
    ],
  },
  {
    id: "int_remote",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة العمل عن بُعد والعمل الحر",
    settingAr: "التواصل غير المتزامن، الانضباط الذاتي، والعمل عبر المناطق الزمنية",
    levelAr: "B1–B2",
    steps: [
      [
        "مدير العمليات عن بُعد",
        "Remote work requires strong self-direction. How do you structure your workday from home?",
        "العمل عن بُعد يتطلب انضباطاً ذاتياً قوياً. كيف تنظم يوم عملك من المنزل؟",
        "أثبت روتيناً ثابتاً، مساحة عمل مخصصة، وتوقعات تواصل واضحة",
        "I keep dedicated office hours, deep-work blocks, and a quiet workspace...",
        [
          ["I work from a quiet dedicated desk, time-block my mornings for deep tasks, share daily Slack check-ins, and maintain a reliable backup internet hotspot.", "أعمل من مكتب هادئ مخصص، أخصص الصباح للتركيز العميق، أرسل تحديثات يومية واضحة، ولدي إنترنت احتياطي.", "best", "يُزيل تماماً أي خوف لدى الشركة بشأن الموثوقية عن بُعد."],
          ["I wake up early and check emails until everything is done.", "أستيقظ باكراً وأتابع البريد حتى ينتهي العمل.", "acceptable", "جيد، وتوضيح التخطيط اليومي يجعله أقوى."],
          ["I work from bed whenever I wake up—as long as tasks finish eventually.", "أعمل من السرير وقتما أستيقظ — المهم أن تنتهي المهام في النهاية.", "mistake", "يعطي انطباعاً بالفوضى وضعف الموثوقية."],
        ],
      ],
      [
        "مدير العمليات عن بُعد",
        "Our team spans three time zones. How do you avoid getting blocked waiting for replies?",
        "فريقنا موزع على ثلاث مناطق زمنية. كيف تتجنب التوقف بانتظار الردود؟",
        "اعتمد على التوثيق المسبق، الرسائل المتكاملة، وتخطيط المهام الموازية",
        "I write complete async updates with context, screenshots, and proposed options...",
        [
          ["Instead of writing 'Quick question?', I send full context, Loom videos or screenshots, and propose Option A/B so teammates can unblock me in one reply.", "بدل كتابة 'سؤال سريع؟'، أرسل السياق كاملاً بالصور وخيارين مقترحين ليتمكن الزميل من حسم الأمر برد واحد.", "best", "قمة احترافية التواصل غير المتزامن (Async)."],
          ["I send a message and then wait until they come online.", "أرسل رسالة وأنتظر حتى يتصلوا.", "acceptable", "مضيع للوقت؛ خطط مهاماً بديلة مع توضيح الخيارات."],
          ["I call them at midnight their time if it feels important.", "أتصل بهم منتصف ليلهم إذا بدا الأمر مهماً.", "mistake", "عدم احترام حدود وقت الزملاء."],
        ],
      ],
      [
        "مدير العمليات عن بُعد",
        "How do you make sure teammates feel connected to you when you never meet in person?",
        "كيف تجعل زملاءك يشعرون بتواصلك وروح الفريق رغم عدم اللقاء حضورياً؟",
        "أظهر مبادرة في التفاعل البشري الودود والاحترافي",
        "Through proactive video check-ins, clear praise, and responsive warmth...",
        [
          ["I turn my camera on in small team calls, celebrate others' wins publicly in channels, and follow up proactively on shared milestones.", "أفتح الكاميرا في الاجتماعات الصغيرة، أحتفي بنجاحات الزملاء في القنوات، وأتابع المشاريع بمبادرة.", "best", "حضور دافئ وإيجابي عن بُعد."],
          ["I always reply fast to messages with polite emojis.", "أرد دائماً بسرعة مع رموز لطيفة.", "acceptable", "مبادرة جميلة ومبسطة."],
          ["I prefer keeping my camera off and never talking outside strict tasks.", "أفضل إبقاء الكاميرا مغلقة وعدم الحديث خارج المهام أبداً.", "mistake", "انطوائية مبالغ فيها قد تصنع عزلة عن الفريق."],
        ],
      ],
      [
        "مدير العمليات عن بُعد",
        "What do you do if a written message on Slack sounds blunt or tense?",
        "ماذا تفعل إذا بدت رسالة مكتوبة على Slack جافة أو متوترة؟",
        "افترض حسن النية وحوّلها لمكالمة صوتية قصيرة للتوضيح",
        "I assume positive intent and suggest a quick 5-minute huddle...",
        [
          ["Text lacks tone, so I assume positive intent and invite them to a quick 5-minute call to align warmly instead of escalating via text.", "النص يفتقر للنبرة، لذا أفترض حسن النية وأدعوهم لمكالمة 5 دقائق للاتفاق بهدوء بدل التصعيد كتابياً.", "best", "حكمة عالية تمنع سوء الفهم النصي."],
          ["I ignore it and move on.", "أتجاهلها وأكمل عملي.", "acceptable", "آمن، لكن التوضيح السريع يمنع التراكم."],
          ["I fire back an equally sharp paragraph so they respect me.", "أرد بفقرة حادة مماثلة ليحترمني.", "mistake", "يفاقم الخلاف فوراً."],
        ],
      ],
      [
        "مدير العمليات عن بُعد",
        "Suppose you realize on Thursday that a Friday deadline is at risk. What do you do?",
        "افترض أنك أدركت يوم الخميس أن موعد تسليم الجمعة في خطر. ماذا تفعل؟",
        "أنذر الفريق مبكراً جداً مع خطة بديلة أو تقليص النطاق",
        "I raise an early red flag with revised options before Friday hits...",
        [
          ["I raise an immediate heads-up on Thursday morning with what's already done, why it slipped, and two options—revised ETA or trimmed v1 scope.", "أرسل تنبيهاً فورياً صباح الخميس بما أنجزتُه، سبب التأخير، وخيارين: موعد معدل أو نسخة أولى أساسية.", "best", "مسؤولية وشفافية كاملة تبني ثقة قصوى عن بُعد."],
          ["I warn my manager Thursday evening that it might be late.", "أنبه مديري مساء الخميس أنها قد تتأخر.", "acceptable", "متأخر قليلاً لكن أفضل من الصمت."],
          ["I stay quiet until Friday afternoon and say my Wi-Fi went down.", "أصمت حتى عصر الجمعة وأدعي انقطاع الإنترنت.", "mistake", "عدم أمانة يهدم الموثوقية عن بُعد."],
        ],
      ],
      [
        "مدير العمليات عن بُعد",
        "Have you managed your own tools, billing, or contracts before?",
        "هل أدرت أدواتك وفواتيرك أو عقودك مسبقاً؟",
        "أكّد التزامك بالاحترافية وتنظيم الفواتير وأمن البيانات",
        "Yes, I track hours clearly, invoice cleanly, and follow security practices...",
        [
          ["Yes—I use time-tracking cleanly, submit itemized monthly invoices on time, and secure all client files with 2FA and encrypted drives.", "نعم — أسجل الوقت بدقة، أرفع فواتير واضحة في موعدها، وأحمي ملفات العملاء بالتحقق الثنائي والتشفير.", "best", "أمان وموثوقية عالية للعمل عن بُعد."],
          ["Yes, I've done freelance work and sent invoices before.", "نعم عملت بشكل مستقل وأرسلت فواتير من قبل.", "acceptable", "مباشر وجيد."],
          ["No, I hate paperwork—hopefully someone handles all that for me.", "لا أكره الأوراق — آمل أن يتولى شخص آخر ذلك.", "mistake", "ضعف الاستقلالية."],
        ],
      ],
    ],
  },
  {
    id: "int_star",
    category: "interviews",
    isInterview: true,
    titleAr: "الأسئلة السلوكية بطريقة STAR الاحترافية",
    settingAr: "الموقف، المهمة، الفعل، والنتيجة في قصص إنجازك",
    levelAr: "B1–C1",
    steps: [
      [
        "عضو لجنة التقييم",
        "Tell me about a time you solved a problem before anyone asked you to.",
        "حدّثني عن مرة حللت فيها مشكلة قبل أن يطلب منك أحد ذلك.",
        "طبق تسلسل STAR: الموقف باختصار، فعلك أنت (أنا لا نحن)، والنتيجة بالأرقام",
        "Situation -> Action I took -> Measurable Result...",
        [
          ["New hires kept asking the same setup questions (S). I built a 5-minute video checklist over lunch (A), cutting onboarding questions by 60% (R).", "كان الموظفون الجدد يكررون نفس الأسئلة. أعددت دليلاً مصوراً من 5 دقائق، مما خفض استفسارات التهيئة 60%.", "best", "قصة STAR مدمجة مثالية في 3 جمل واضحة."],
          ["I always try to help colleagues whenever I see them struggling.", "أحاول دائماً مساعدة الزملاء حين أراهم يواجهون صعوبة.", "acceptable", "جيد كوصف عام، لكن الأسئلة السلوكية تطلب قصة واحدة محددة."],
          ["Normally I wait for my manager to assign tasks so I don't step on toes.", "عادة أنتظر مديري ليكلفني بالمهام حتى لا أتدخل.", "mistake", "يُظهر غياب روح المبادرة."],
        ],
      ],
      [
        "عضو لجنة التقييم",
        "Describe a major mistake you made at work and what changed afterward.",
        "صف خطأً كبيراً ارتكبته في العمل وما الذي تغير بعده.",
        "اختر خطأً حقيقياً غير مدمر، اعترف به بلا أعذار، وأظهر النظام الوقائي الذي وضعته",
        "I owned the mistake early, corrected it, and built a safeguard...",
        [
          ["I once sent a client newsletter with a broken link. I caught it within 5 minutes, sent a clear correction, and instituted a pre-send test checklist—zero errors since.", "أرسلت مرة نشرة برابط معطل. لاحظت خلال 5 دقائق، أرسلت تصحيحاً واضحاً، ووضعت قائمة فحص مسبقة — ولم يتكرر الخطأ منذها.", "best", "مسؤولية + تصحيح سريع + منع مستقبلي."],
          ["Sometimes I try to do too many things and get overly tired.", "أحياناً أحاول إنجاز أشياء كثيرة فأُرهق نفسي.", "acceptable", "تهرّب مبطّن كأنه نقطة قوة؛ الأفضل قصة حقيقية."],
          ["Honestly, I never make big mistakes because I'm super careful.", "بصراحة لا أرتكب أخطاء كبيرة أبداً لأنني حذر جداً.", "mistake", "لا أحد يصدقه ويدل على قلة الوعي الذاتي."],
        ],
      ],
      [
        "عضو لجنة التقييم",
        "Tell me about a time you had to learn a completely new skill under urgent pressure.",
        "أخبرني عن مرة اضطررت فيها لتعلّم مهارة جديدة كلياً تحت ضغط الوقت.",
        "ركّز على خطواتك الذكية لتقليص منحنى التعلّم وتنفيذ المطلوب",
        "When assigned X without prior experience, I broke it down into...",
        [
          ["When our analyst left suddenly, I spent the weekend doing targeted tutorials and shadowed finance, delivering Monday's dashboard accurately on time.", "حين غادر المحلل فجأة، تدربت مكثفاً خلال العطلة واستعنت بالمالية، وسلمت تقرير الاثنين بدقة في موعده.", "best", "يثبت سرعة التعلّم والمرونة الفائقة."],
          ["I watched some videos and eventually figured it out.", "شاهدت بعض المقاطع وفهمت الأمر في النهاية.", "acceptable", "مختصر جداً؛ أضف النتيجة لتكون القصة مقنعة."],
          ["I told my boss it wasn't fair to expect me to learn it so fast.", "قلت لمديري ليس عادلاً توقع تعلّمي بهذه السرعة.", "mistake", "مقاومة التغيير وضعف الطموح."],
        ],
      ],
      [
        "عضو لجنة التقييم",
        "Share an example of persuading a skeptical teammate or stakeholder to try your idea.",
        "شارك مثالاً لإقناع زميل أو مسؤول متشكك بتجربة فكرتك.",
        "أظهر استخدام الأدلة أو تجربة مصغّرة (Pilot) بدل الجدل النظري",
        "Instead of arguing, I proposed a small low-risk pilot test...",
        [
          ["Marketing doubted switching email timing. I proposed a 10% A/B test for one week—it lifted open rates 14%, so the team adopted it across the board.", "تشكك الفريق في تغيير توقيت الرسائل، فاقترحت تجربة 10% لأسبوع — ارتفع الفتح 14% فاعتمده الجميع.", "best", "إقناع عملي قائم على التجربة والبيانات."],
          ["I kept explaining my idea in three meetings until they agreed.", "واصلت شرح فكرتي في 3 اجتماعات حتى وافقوا.", "acceptable", "مقبول لكنه يبدو كإصرار نظري أكثر من كونه إقناعاً."],
          ["I escalated to their director to force them to use my idea.", "رفعت الأمر لمديرهم لإجبارهم على تنفيذ فكرتي.", "mistake", "إحراق للجسور والعلاقات."],
        ],
      ],
      [
        "عضو لجنة التقييم",
        "Describe a project where resources were tight and you had to deliver anyway.",
        "صف مشروعاً كانت الموارد فيه شحيحة واضطررت لإنجازه رغم ذلك.",
        "وضح كيف أبدعت في ترتيب الأولويات والاستفادة مما هو متاح",
        "With limited budget/time, I focused on the vital 20% that delivered...",
        [
          ["With zero ad budget, I partnered with three micro-creators for product swaps and reused customer testimonials, hitting 130% of our signup goal.", "بميزانية إعلانات صفرية، عقدت شراكات مقايضة مع 3 مبدعين وأعدت توظيف آراء العملاء وحققنا 130% من الهدف.", "best", "إبداع عملي يحقق نتائج بموارد محدودة."],
          ["We cut corners wherever we could and finished right on time.", "اختصرنا الخطوات قدر الإمكان وأنهيناه بالوقت.", "acceptable", "عبارة 'cut corners' تعني تقليص الجودة أحياناً، استبدلها بـ 'prioritized essentials'."],
          ["It failed because management wouldn't approve extra budget.", "فشل لأن الإدارة رفضت اعتماد ميزانية إضافية.", "mistake", "نقطة ضعف واضحة؛ ركّز على ما فعلته أنت."],
        ],
      ],
      [
        "عضو لجنة التقييم",
        "What accomplishment in the last two years are you proudest of, and why?",
        "ما أكثر إنجاز تفخر به خلال العامين الأخيرين، ولماذا؟",
        "اربط فخرك بالأثر على الآخرين وبما تعلمته منه",
        "What makes me proudest isn't just the metric, it's how our team...",
        [
          ["Leading our accessibility redesign—beyond boosting retention 18%, seeing visually impaired users navigate smoothly gave me lasting pride.", "قيادة تحديث سهولة الوصول — بجانب رفع الاحتفاظ 18%، رؤية المستخدمين يتنقلون بسلاسة منحتني فخراً حقيقياً.", "best", "يجمع بين الأثر التجاري والقيم الإنسانية."],
          ["Winning employee of the month twice last year.", "فوزي بموظف الشهر مرتين العام الماضي.", "acceptable", "جيد؛ اشرح السبب الذي أهّلك للفوز."],
          ["Getting a higher salary at my old company.", "الحصول على راتب أعلى في شركتي القديمة.", "mistake", "إنجاز شخصي مالي لا يعكس أثرك الوظيفي."],
        ],
      ],
    ],
  },
  {
    id: "int_salary",
    category: "interviews",
    isInterview: true,
    titleAr: "التفاوض الاحترافي على الراتب والعرض",
    settingAr: "التعامل مع سؤال الراتب المتوقع، طلب زيادة العرض، والمزايا",
    levelAr: "B1–C1",
    steps: [
      [
        "مدير التوظيف",
        "Before we go further, what are your salary expectations for this position?",
        "قبل أن نتابع، ما توقعاتك للراتب في هذا المنصب؟",
        "أعطِ نطاقاً مدروساً بالسوق بعد تأكيد الاهتمام بالدور لا رقماً عشوائياً",
        "Based on market benchmarks for this scope, I'm targeting a range of...",
        [
          ["I'm very excited about the role. Based on market data for this level and my experience, I'm targeting $75k–$85k, though I'm open to discussing total compensation.", "أنا متحمس جداً للدور. بناءً على أبحاث السوق وخبرتي، أستهدف 75–85 ألفاً مع مرونة لمناقشة الحزمة الكاملة.", "best", "ثقة + مرونة + لغة سوق احترافية."],
          ["I was earning $60k before, so anything slightly above that works.", "كنت أتقاضى 60 ألفاً، فأي رقم أعلى قليلاً يناسبني.", "acceptable", "يفضّل التفاوض بناءً على قيمة الدور الجديد لا راتبك القديم فقط."],
          ["Whatever you normally pay is fine, I don't really negotiate.", "أي شيء تدفعونه عادة مناسب، لا أفاوض حقاً.", "mistake", "تفقد كثيراً من قيمتك التفاوضية مبكراً."],
        ],
      ],
      [
        "مدير التوظيف",
        "We're thrilled to extend an offer at $72,000 base. How does that feel to you?",
        "يسعدنا تقديم عرض عمل براتب أساسي 72,000. ما شعورك تجاه ذلك؟",
        "رحب بالعرض بحماس أولاً، ثم افتح التفاوض بأدب وتبرير مهني",
        "Thank you so much—I'm genuinely excited. Looking at the scope...",
        [
          ["Thank you so much—I'm truly excited to join the team! Given my track record in leading full-cycle launches, could we explore getting closer to $78,000?", "شكراً جزيلاً — أنا متحمس جداً للانضمام! نظراً لخبرتي في قيادة الإطلاقات الكاملة، هل يمكننا الاقتراب من 78,000؟", "best", "أدب + حماس + طلب مدعوم بقيمتك = تفاوض مثالي."],
          ["Yes, I accept it right now!", "نعم أقبله الآن فوراً!", "acceptable", "مقبول إن كان العرض مناسباً لك، لكن 70% من الشركات تتوقع تفاوضاً بسيطاً."],
          ["$72,000 is insulting for someone with my talent. Give me $90,000 or I walk.", "72,000 إهانة لشخص بمهارتي. أعطني 90,000 وإلا أنسحب.", "mistake", "نبرة عدائية قد تؤدي لسحب العرض فوراً."],
        ],
      ],
      [
        "مدير التوظيف",
        "Our base salary band is capped at $74,000 right now. Is there anything else that would bridge the gap?",
        "سقف الراتب الأساسي لدينا حالياً 74,000. هل هناك شيء آخر يردم الفجوة؟",
        "فاوض على الحزمة الكاملة: مكافأة توقيع، مراجعة 6 أشهر، إجازة، أو بدل تدريب",
        "If base is capped, perhaps a signing bonus or a 6-month performance review...",
        [
          ["I understand budget bands completely. Would it be possible to include a $4,000 sign-on bonus or a written performance salary review at 6 months?", "أتفهم سقوف الميزانية تماماً. هل يمكن إضافة مكافأة توقيع 4,000 أو مراجعة أداء وراتب مكتوبة بعد 6 أشهر؟", "best", "ذكاء تفاوضي يحول السقف الثابت إلى مكاسب مرنة."],
          ["Okay, $74,000 works for me if you cover my parking.", "حسناً، 74,000 مناسب لي إن غطيتم رسوم الموقف.", "acceptable", "لطيف وبسيط لكنه يترك قيمة كبيرة على الطاولة."],
          ["Then double my vacation days and give me Fridays off permanently.", "إذن ضاعفوا إجازاتي وأعطوني الجمعة إجازة دائمة.", "mistake", "طلبات غير واقعية تتجاوز أنظمة الموارد البشرية."],
        ],
      ],
      [
        "مدير التوظيف",
        "Do you have any other offers on the table right now?",
        "هل لديك عروض عمل أخرى مطروحة حالياً؟",
        "كن صادقاً ومحترفاً دون غرور أو تلفيق",
        "I am in final conversations elsewhere, though your team is my top choice...",
        [
          ["I am in late-stage conversations with another company, though honestly your mission and team make you my top choice if we finalize the terms.", "أنا في مراحل أخيرة مع شركة أخرى، لكن بصراحة رسالتكم وفريقكم هم خياري الأول إذا حسمنا التفاصيل.", "best", "توازن ذكي بين إظهار الطلب عليك وتفضيلك لهم."],
          ["Not yet, I'm still interviewing around.", "ليس بعد، ما زلت أجري مقابلات.", "acceptable", "صادق وواضح جداً."],
          ["Yeah, three companies offered me double, so hurry up!", "نعم، ثلاث شركات عرضت الضعف، فأسرعوا!", "mistake", "تهديد غير لائق يضيع الثقة."],
        ],
      ],
      [
        "مدير التوظيف",
        "Can you review the written offer by tomorrow morning?",
        "هل يمكنك مراجعة العرض المكتوب بحلول صباح الغد؟",
        "اطلب وقتاً محترماً لقراءة العقد بتمعن وطرح أي أسئلة",
        "Thank you—I'd appreciate 48 hours to review the full benefits package...",
        [
          ["Thank you for getting this over quickly. Would Thursday morning give me enough time to review the full benefits details carefully?", "شكراً لسرعة إرسال العرض. هل يناسبكم صباح الخميس لأراجع تفاصيل المزايا والتأمين بعناية؟", "best", "مهني، هادئ، ويحمي حقك في قراءة البنود."],
          ["Yes, I'll look at it tonight and reply tomorrow.", "نعم، سأطالعه الليلة وأرد غداً.", "acceptable", "واضح وسريع."],
          ["Just tell me where to sign, I never read contracts.", "أخبرني فقط أين أوقع، أنا لا أقرأ العقود أبداً.", "mistake", "إهمال خطير لحقوقك والتزاماتك."],
        ],
      ],
      [
        "مدير التوظيف",
        "We've approved the $74,000 base plus the $3,500 sign-on bonus. Welcome aboard!",
        "اعتمدنا الراتب الأساسي 74,000 مع مكافأة توقيع 3,500. أهلاً بك في الفريق!",
        "اختم بامتنان وحماس وتأكيد الخطوات القادمة للتعيين",
        "Thank you so much—I'm thrilled to accept and start contributing...",
        [
          ["Thank you so much—I'm delighted to accept! Please send the updated offer letter and let me know what onboarding paperwork you need first.", "شكراً جزيلاً — يسعدني القبول بكل حماس! يرجى إرسال الخطاب المحدّث وإخباري بأول مستندات التعيين المطلوبة.", "best", "ختام أنيق يفتح باب العمل بأعلى طاقة."],
          ["Great, thanks! See you on my start date.", "عظيم، شكراً! أراكم في يوم البداية.", "acceptable", "قصير وجيد."],
          ["Awesome, can I take my first week off since I booked a trip?", "رائع، هل يمكنني أخذ أول أسبوع إجازة لأنني حجزت رحلة؟", "mistake", "يُفضل طرح الإجازات المجدولة قبل التوقيع بهدوء."],
        ],
      ],
    ],
  },
  {
    id: "int_engineering",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة الهندسة وإدارة المشاريع",
    settingAr: "المخاطر الميدانية، الجداول الزمنية، والجودة الهندسية",
    levelAr: "B1–C1",
    steps: [
      [
        "مدير المشاريع الهندسية",
        "How do you handle a key supplier delaying critical materials by two weeks?",
        "كيف تتصرف إذا أخّر مورد رئيسي مواد أساسية لمدة أسبوعين؟",
        "أبلغ أصحاب المصلحة مبكراً وأعد ترتيب المسار الحرج (Critical Path)",
        "I re-sequence non-dependent workstreams and source backup quotes...",
        [
          ["I immediately assess the critical path impact, split orders with a qualified backup vendor if possible, and pull forward parallel tasks that don't need those materials.", "أقيّم أثر المسار الحرج فوراً، وأبحث عن مورد بديل معتمد للجزء العاجل، وأقدّم المهام الموازية التي لا تعتمد على المواد.", "best", "تفكير هندسي وميداني رفيع يقلص الضرر."],
          ["I call the supplier daily until the truck arrives.", "أتصل بالمورد يومياً حتى تصل الشاحنة.", "acceptable", "المتابعة مهمة لكنها وحدها لا تحمي الجدول."],
          ["Nothing I can do—we just pause the whole site for two weeks.", "لا بيدي شيء — نوقف الموقع كله أسبوعين.", "mistake", "إهدار ضخم للتكلفة والوقت."],
        ],
      ],
      [
        "مدير المشاريع الهندسية",
        "What steps do you follow to enforce safety standards on a rushed job site?",
        "ما الخطوات التي تتبعها لفرض معايير السلامة في موقع عمل مستعجل؟",
        "اجعل السلامة غير قابلة للتفاوض أبداً وادعمها بفحوص يومية",
        "Safety is never traded for speed—daily toolbox talks and...",
        [
          ["Schedule pressure never compromises safety. I run 5-minute morning toolbox talks, verify PPE compliance personally, and reward workers who report hazards early.", "ضغط الوقت لا يمس السلامة أبداً. أعقد توعية صباحية 5 دقائق، أتأكد من معدات الوقاية، وأكافئ المبلغين عن المخاطر.", "best", "قيادة سلامة نموذجية."],
          ["I put safety signs up and tell supervisors to watch out.", "أضع لافتات السلامة وأطلب من المشرفين الانتباه.", "acceptable", "محدود الأثر من دون متابعة فعلية."],
          ["If the deadline is tomorrow, let workers skip helmets just this afternoon.", "إذا التسليم غداً نسمح للعمال بتجاهل الخوذ هذا المساء فقط.", "mistake", "مخالفة مميتة لا تُغتفر هندسياً."],
        ],
      ],
      [
        "مدير المشاريع الهندسية",
        "A client asks for a design change mid-construction that isn't in the original contract. How do you proceed?",
        "طلب العميل تعديلاً تصميماً وسط التنفيذ غير موجود بالعقد. كيف تتصرف؟",
        "تقبّل التعديل بترحيب عبر أمر تغيير رسمي (Change Order) يوضح التكلفة والوقت",
        "I document a formal Change Order detailing cost and schedule impact...",
        [
          ["I thank them for the clarity, evaluate the cost and timeline impact with engineering, and issue a formal Change Order for written sign-off before execution.", "أرحب بالطلب، أقيّم أثر التكلفة والوقت هندسياً، وأصدر أمر تغيير رسمياً للتوقيع قبل التنفيذ.", "best", "يحمي حقوق الشركة وعلاقتها بالعميل معاً."],
          ["I build it right away so the client stays happy.", "أنفذه فوراً حتى يبقى العميل سعيداً.", "acceptable", "يحرق هامش الربح ويخلق نزاعات عند المحاسبة."],
          ["I tell the client contracts can't be changed—too bad.", "أقول للعميل العقد لا يتغير — حظ أوفر.", "mistake", "يفتقد المرونة التجارية."],
        ],
      ],
      [
        "مدير المشاريع الهندسية",
        "Tell me how you run weekly project status meetings so they actually stay useful.",
        "كيف تدير اجتماعات المشروع الأسبوعية لتظل مفيدة ولا تضيع الوقت؟",
        "أجندة واضحة، ركّز على العوائق والقرارات، واختم بمسؤوليات محددة",
        "I share progress ahead of time so the meeting focuses solely on blockers...",
        [
          ["I circulate status updates beforehand so the 25-minute call focuses only on red-flag blockers, owner assignments, and exact next-step dates.", "أرسل التحديثات مسبقاً كي تركز المكالمة ذات الـ25 دقيقة على العوائق الحرجة وتوزيع المسؤوليات والمواعيد.", "best", "إدارة اجتماعات فعالة يحبها الجميع."],
          ["Everyone takes turns reading what they did this week.", "كل شخص يقرأ بدوره ما فعله هذا الأسبوع.", "acceptable", "تقليدي لكنه يطول كثيراً."],
          ["We rarely do meetings; people just text whenever.", "نادراً ما نجتمع؛ الناس يراسلون وقتما شاؤوا.", "mistake", "فقدان التنسيق في المشاريع المعقدة."],
        ],
      ],
      [
        "مدير المشاريع الهندسية",
        "How do you handle a mistake discovered during final quality inspection?",
        "كيف تتعامل مع خطأ اكتُشف خلال الفحص النهائي للجودة؟",
        "وثّقه فوراً في قائمة المعالجات (Punch List) وعالج الجذر لا التغطية",
        "I log it on the punch list, isolate root cause, and schedule rework...",
        [
          ["I log it openly on the punch list, fix the root flaw properly—not cosmetically—and verify with a second sign-off check before handover.", "أوثقه بشفافية، أعالج السبب الجذري بصدق لا شكلياً، وأتحقق بفحص ثانٍ قبل التسليم.", "best", "نزاهة وجودة هندسية رفيعة."],
          ["I fix it quickly and don't mention it in the report.", "أصلحه بسرعة ولا أذكره في التقرير.", "acceptable", "من الجيد إصلاحه، لكن التوثيق ضروري لتجنب تكراره."],
          ["Leave it—maybe the client won't notice that wall crack.", "اتركه — ربما لن يلاحظ العميل ذلك الشق.", "mistake", "غش مهني يضر السمعة."],
        ],
      ],
      [
        "مدير المشاريع الهندسية",
        "Which project tracking software are you most comfortable using?",
        "ما برامج متابعة المشاريع التي تجيد استخدامها أكثر؟",
        "اذكر أدوات معروفة مثل MS Project / Primavera / Jira / Asana",
        "I'm fluent in MS Project / Primavera P6 and dashboards in...",
        [
          ["I use Primavera P6 and MS Project for scheduling, alongside Jira or Asana for daily field follow-ups and budget dashboards.", "أجيد Primavera P6 وMS Project للجدولة، ومعهما Jira أو Asana للمتابعة اليومية ولوحات التكاليف.", "best", "جمع ممتاز بين التخطيط الهندسي والأدوات الحديثة."],
          ["I mostly track everything in Excel.", "أتابع كل شيء غالباً في إكسل.", "acceptable", "أساسي لكنه يكفي للمشاريع الصغيرة فقط."],
          ["I keep timelines in my head and notebooks.", "أحتفظ بالجداول في رأسي والدفاتر.", "mistake", "غير قابل للمشاركة مع فرق العمل."],
        ],
      ],
    ],
  },
  {
    id: "int_graduate",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة الخريج الجديد بلا خبرة طويلة",
    settingAr: "إبراز مشاريع التخرج، التطوع، والشغف بالتعلم السريع",
    levelAr: "A2–B1",
    steps: [
      [
        "مسؤول برامج الخريجين",
        "Welcome! Since you graduated recently, why should we hire you without full-time experience yet?",
        "مرحباً! بما أنك تخرجت حديثاً، لماذا نوظفك قبل امتلاك خبرة عمل كاملة؟",
        "حوّل قلة الخبرة إلى ميزة: طاقة عالية، أساس أكاديمي حديث، ومشاريع عملية",
        "While new to full-time roles, my capstone project and internship prove...",
        [
          ["While I'm early in my career, I bring modern training, two hands-on projects where I built real solutions, and huge hunger to learn fast without bad habits.", "رغم حداثتي، أحمل تدريباً حديثاً ومشروعين عمليين بنيت فيهما حلولاً حقيقية، وحماساً كبيراً للتعلم السريع.", "best", "ثقة متواضعة تحوّل وضع الخريج لنقطة قوة."],
          ["Everyone has to start somewhere—I just need someone to give me a chance.", "الجميع لا بد أن يبدأ من مكان ما — أحتاج فقط من يمنحني فرصة.", "acceptable", "لطيف لكنه عاطفي أكثر من كونه مهنياً."],
          ["Because graduates are cheaper to hire than seniors!", "لأن الخريجين أرخص في التوظيف من ذوي الخبرة!", "mistake", "تقلل من قيمتك وتفوّت إثبات إمكانياتك."],
        ],
      ],
      [
        "مسؤول برامج الخريجين",
        "Tell me about a university or volunteer project you led or contributed to.",
        "حدثني عن مشروع جامعي أو تطوعي قدته أو ساهمت فيه.",
        "تعامل مع المشروع كخبرة عمل فعلية: دورك، التحدي، والنتيجة",
        "In my final-year capstone, I took ownership of...",
        [
          ["For my final capstone, I coordinated a 4-person team to design a campus waste tracker; we surveyed 120 students and won second place at the faculty expo.", "في مشروع التخرج نسقت فريقاً من 4 طلاب لتطبيق تتبع التدوير، استطلعنا رأي 120 طالباً وفزنا بالمركز الثاني بالمعرض.", "best", "مشروع أكاديمي معروض باحترافية عملية مبهرة."],
          ["I helped my group make the PowerPoint slides for our final exam.", "ساعدت مجموعتي في إعداد شرائح العرض للامتحان النهائي.", "acceptable", "دور بسيط جداً؛ أبرز مساهمة أعمق."],
          ["My group members were lazy so I didn't really enjoy it.", "زملائي كانوا كسالى لذا لم أستمتع حقاً.", "mistake", "ذمّ الفريق يترك انطباعاً سلبياً."],
        ],
      ],
      [
        "مسؤول برامج الخريجين",
        "What do you do when you get stuck on a new assignment during your first month?",
        "ماذا تفعل إذا علقت في مهمة جديدة خلال شهرك الأول؟",
        "حاول البحث بذكاء أولاً ثم اسأل أسئلة مركزة منظمة",
        "I try researching for 20 minutes first, then ask a focused question...",
        [
          ["I check existing docs and try two approaches for 20–30 minutes first; if still blocked, I bring what I tried and ask targeted questions so I respect my mentor's time.", "أراجع الملفات وأجرب حلين لـ20–30 دقيقة أولاً؛ إن تعثرت أعرض محاولاتي وأسأل بدقة احتراماً لوقت المشرف.", "best", "السلوك المثالي لأي خريج جديد!"],
          ["I immediately ask my supervisor how to do every single step.", "أسأل مشرفي فوراً كيف أنفذ كل خطوة.", "acceptable", "كثرة الأسئلة بلا محاولة أولية ترهق المشرف."],
          ["I stay stuck silently for three days hoping it resolves itself.", "أبقى عالقاً بصمت 3 أيام آملاً أن تنحل لوحدها.", "mistake", "يؤخر العمل ويضاعف المشكلة."],
        ],
      ],
      [
        "مسؤول برامج الخريجين",
        "Where do you see your skills developing over the next two years here?",
        "أين ترى مهاراتك تتطور خلال العامين القادمين هنا؟",
        "أظهر التزاماً بالنمو داخل المسار الوظيفي للشركة",
        "First mastering core fundamentals, then taking ownership of...",
        [
          ["In year one I aim to master the core workflows and earn team trust; by year two I'd love to mentor new interns and own full client deliverables.", "في السنة الأولى أتقن الأساسيات وأكسب ثقة الفريق، وبالثانية أطمح لإرشاد المتدربين الجدد وتولي مشاريع كاملة.", "best", "طموح واقعي ومتدرج ومحفز جداً."],
          ["Hopefully making good money and maybe traveling.", "آمل أن أجني مالاً جيداً وربما أسافر.", "acceptable", "شخصي جداً، اربطه بالتخصص."],
          ["Probably switching to a totally different career.", "ربما أنتقل لمهنة مختلفة تماماً.", "mistake", "لماذا نوظفك وندربك إذن؟"],
        ],
      ],
      [
        "مسؤول برامج الخريجين",
        "How have you kept learning since finishing your classes?",
        "كيف واصلت التعلّم منذ انتهاء دراستك الجامعية؟",
        "اذكر دورات عملية، كتباً، أو تدريب لغات ومهارات تطبيقي",
        "I completed practical online workshops and built small practice projects...",
        [
          ["I finished an applied Excel & SQL certificate, built two portfolio demos, and practice industry English daily.", "أنهيت شهادة تطبيقية في إكسل وSQL، وبنيت نموذجين عمليين، وأتمرن على الإنجليزية المهنية يومياً.", "best", "يثبت شغف التعلم المستمر دون انتظار."],
          ["Mostly just resting and sending out my resume.", "غالباً أرتاح وأرسل سيرتي الذاتية.", "acceptable", "يفضّل استثمار الوقت بمشاريع أو مهارات."],
          ["School taught me everything I need already.", "الجامعة علمتني كل ما أحتاجه بالفعل.", "mistake", "تفكير منغلق بعيد عن سوق العمل الحديث."],
        ],
      ],
      [
        "مسؤول برامج الخريجين",
        "What question would you like to ask us about our graduate program?",
        "ما السؤال الذي تود طرحه علينا حول برنامج الخريجين لدينا؟",
        "اسأل عن التدريب والإرشاد والمسار المتاح",
        "How are mentors paired with graduates during the first quarter?",
        [
          ["How do mentors work with new graduates in the first 90 days, and what skills set past graduates up for fast growth here?", "كيف يتابع المرشدون الخريجين الجدد في أول 90 يوماً، وما المهارات التي ميّزت من نما بسرعة هنا؟", "best", "سؤال ناضج يُظهر رغبتك الجادة بالتعلم."],
          ["Do we get free coffee in the office?", "هل نحصل على قهوة مجانية في المكتب؟", "acceptable", "سؤال خفيف جداً لأول انطباع."],
          ["No questions at all, thanks.", "لا أسئلة إطلاقاً، شكراً.", "mistake", "يقلل الحماس في نهاية المقابلة."],
        ],
      ],
    ],
  },
  {
    id: "int_hospitality",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة الضيافة والطيران والفنادق",
    settingAr: "اللباقة الدولية، تعدد الثقافات، وإدارة الأزمات السفرية",
    levelAr: "A2–B1",
    steps: [
      [
        "مديرة التوظيف بالضيافة",
        "What does true five-star hospitality mean to you in daily moments?",
        "ماذا تعني الضيافة الحقيقية ذات الخمس نجوم لك في اللحظات اليومية؟",
        "استباق احتياج الضيف والترحيب الدافئ بالتفاصيل الصغيرة",
        "Anticipating guests' unspoken needs with warmth and attention to detail...",
        [
          ["It means noticing unspoken comfort needs—like offering a quiet table or warm welcome by name—before a guest even has to ask.", "تعني ملاحظة احتياجات الراحة غير المنطوقة — كعرض طاولة هادئة أو ترحيب دافئ بالاسم — قبل أن يطلب الضيف.", "best", "جوهر الضيافة الراقية في جملة واحدة."],
          ["Smiling, keeping things clean, and serving food fast.", "الابتسام والحفاظ على النظافة وتقديم الطعام بسرعة.", "acceptable", "أساس صحيح ولكن الخمس نجوم تتعلق بالاستباق واللباقة."],
          ["Only treating VIP suite guests nicely because they tip more.", "معاملة ضيوف الأجنحة الفاخرة فقط بلطف لأنهم يدفعون أكثر.", "mistake", "تمييز غير مقبول مطلقاً في قطاع الضيافة."],
        ],
      ],
      [
        "مديرة التوظيف بالضيافة",
        "A tired passenger misses a connecting flight due to weather and yells at the desk. Your response?",
        "مسافر متعب فاتته رحلة الربط بسبب الطقس ويصرخ عند المكتب. كيف ترد؟",
        "حافظ على نبرة منخفضة دافئة، امتص التوتر، وابدأ بإعادة الحجز فوراً",
        "Stay composed, validate their exhaustion, and move swiftly into rebooking options...",
        [
          ["I stay calm with a warm lowered tone: 'I understand how exhausting missing that connection is—let's get you on the very next flight and arrange meal vouchers right now.'", "أبقى هادئاً بنبرة دافئة: 'أتفهم كم هو مرهق فوات الرحلة — لنحجز لك فوراً على أقرب رحلة ونرتب قسائم الوجبة الآن.'", "best", "احتواء مثالي وتحويل الغضب لحل فوري."],
          ["Sir, please stop shouting or I cannot help you.", "سيدي توقف عن الصراخ وإلا لن أستطيع مساعدتك.", "acceptable", "قد يشعل الموقف أكثر؛ جرّب التهدئة أولاً."],
          ["Weather isn't our fault, check the airline app yourself.", "الطقس ليس خطأنا، تفقد تطبيق الشركة بنفسك.", "mistake", "يُنهي فرصة القبول في قطاع الضيافة."],
        ],
      ],
      [
        "مديرة التوظيف بالضيافة",
        "How do you handle communication when a guest barely speaks your language?",
        "كيف تتعامل في التواصل إذا كان الضيف بالكاد يتحدث لغتك؟",
        "استخدم لغة جسد ودودة، جملاً بطيئة بسيطة، وأدوات ترجمة فورية",
        "Slow clear words, warm gestures, and respectful translation apps...",
        [
          ["I smile, speak slowly using simple keywords, point politely to visual maps or menus, and use a translation tool when details matter.", "أبتسم، أتحدث ببطء بكلمات واضحة، أشير بأدب للقوائم المصورة، وأستخدم الترجمة عند التفاصيل المهمة.", "best", "لباقة دولية مرنة وعملية جداً."],
          ["I call over another staff member if one is free.", "أنادي موظفاً آخر إن كان متفرغاً.", "acceptable", "مفيد إذا كان متاحاً فوراً."],
          ["I repeat the same sentence louder and faster.", "أكرر نفس الجملة بصوت أعلى وأسرع.", "mistake", "رفع الصوت لا يترجم اللغة!"],
        ],
      ],
      [
        "مديرة التوظيف بالضيافة",
        "How do you feel about rotating shifts, weekends, and holidays?",
        "ما رأيك في العمل بنظام الورديات المتغيرة وعطل نهاية الأسبوع والأعياد؟",
        "أكد وعيك الكامل بطبيعة القطاع واستعدادك العملي لذلك",
        "Hospitality shines brightest on holidays, and I'm fully comfortable with...",
        [
          ["I understand hospitality comes alive when guests are traveling and celebrating, so rotating shifts and holiday coverage work completely fine for me.", "أدرك أن الضيافة تنشط أوقات سفر الناس وأعيادهم، لذا فالورديات المتغيرة والأعياد تناسبني تماماً.", "best", "استعداد إيجابي ينسجم مع روح المهنة."],
          ["I'm okay with rotating shifts.", "لا بأس عندي بالورديات المتغيرة.", "acceptable", "مختصر ومقبول."],
          ["Wait, I thought everyone gets Fridays and Saturdays off!", "مهلاً، ظننت الجميع يحصل على الجمعة والسبت إجازة!", "mistake", "جهل واضح بأساسيات الفنادق والطيران."],
        ],
      ],
      [
        "مديرة التوظيف بالضيافة",
        "A guest asks for a local dining recommendation you aren't sure about. What do you do?",
        "طلب ضيف توصية بمطعم محلي لست متأكداً منه. ماذا تفعل؟",
        "استفسر عن ذوقه وتأكد سريعاً مع الزملاء لتقدم توصية دقيقة لا تخمينية",
        "Ask about their cuisine preferences and verify hours before recommending...",
        [
          ["I ask what cuisine and vibe they enjoy, double-check opening hours with concierge, and suggest two vetted spots—never guessing blindly.", "أسألهم عن المطبخ والجو المفضل، أتحقق من أوقات العمل مع الاستعلامات، وأقترح مكانين موثوقين دون تخمين.", "best", "احترافية تمنع إحراج الضيف أمام مطعم مغلق."],
          ["Tell them to search Google Maps because reviews change.", "أقول لهم ابحثوا في الخرائط لأن التقييمات تتغير.", "acceptable", "بارد ولا يليق بضيف يطلب استشارة شخصية."],
          ["Send them to any place down the street just to finish quickly.", "أرسلهم لأي مكان في الشارع للانتهاء سريعاً.", "mistake", "قد يسبب تجربة سيئة تعود باللوم على الفندق."],
        ],
      ],
      [
        "مديرة التوظيف بالضيافة",
        "Why is teamwork behind the scenes so critical during peak check-in hours?",
        "لماذا العمل الجماعي خلف الكواليس حاسم جداً وقت ذروة تسجيل الدخول؟",
        "اربط التنسيق بين الاستقبال والتدبير المنزلي بتجربة الضيف النهائية",
        "Front desk, housekeeping, and bell teams move as one chain...",
        [
          ["Guests see one seamless smile, which only happens when front desk, housekeeping, and bellhops communicate room-ready alerts smoothly.", "الضيف يرى ابتسامة واحدة سلسة، ولا يتحقق ذلك إلا بتناغم الاستقبال وتجهيز الغرف وحمل الحقائب بلا تأخير.", "best", "وعي كامل بترابط كل أقسام الفندق."],
          ["Because otherwise lines get long at reception.", "لأن الطوابير تطول عند الاستقبال.", "acceptable", "نقطة صحيحة ومباشرة."],
          ["I mainly focus on my own desk and let housekeeping handle their part.", "أركز أساساً على مكتبي وأترك التدبير المنزلي يدبر أمره.", "mistake", "عقلية جزر معزولة تفشل في الضيافة."],
        ],
      ],
    ],
  },
  {
    id: "int_teaching",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة التدريس والتدريب الأكاديمي",
    settingAr: "تبسيط المفاهيم، إدارة الصف، ومراعاة الفروق الفردية",
    levelAr: "B1–C1",
    steps: [
      [
        "مدير المدرسة / المركز",
        "How do you keep a mixed-level classroom engaged without losing beginners or boring advanced students?",
        "كيف تحافظ على تفاعل صف متعدد المستويات دون ضياع المبتدئين أو ملل المتفوقين؟",
        "استخدم التعليم المتمايز والمهام المتدرجة والمجموعات الثنائية",
        "Through tiered tasks, peer pairing, and core + stretch prompts...",
        [
          ["I design core objectives for everyone plus optional stretch challenges for fast finishers, and use mixed-pair activities that build confidence on both sides.", "أصمم هدفاً أساسياً للجميع مع تحديات إضافية للمتقدمين، وأنشطة ثنائية ترفع ثقة الطرفين معاً.", "best", "استراتيجية تربوية عملية رائعة."],
          ["I teach right to the middle level and hope everyone keeps up.", "أشرح للمستوى المتوسط وآمل أن يلحق الجميع.", "acceptable", "أسلوب تقليدي يترك طرفي الصف دون استفادة كاملة."],
          ["I tell weak students to hire a private tutor after school.", "أخبر الطلاب الضعفاء أن يستأجروا مدرساً خصوصياً.", "mistake", "تخلٍّ عن دور المعلم."],
        ],
      ],
      [
        "مدير المدرسة / المركز",
        "Two students keep interrupting your lesson by chatting loudly. How do you address it?",
        "طالبان يقاطعان درسك باستمرار بالحديث بصوت عالٍ. كيف تعالج الموقف؟",
        "تدخّل هادئ متدرج يحفظ هيبة الصف دون إهانة أو صراخ",
        "Proximity, calm eye contact, then a brief private check-in...",
        [
          ["I start with silent proximity and calm redirection without stopping the class flow, then have a respectful 1-minute chat after class to learn what's going on.", "أبدأ بالاقتراب الصامت وإعادة التوجيه الهادئ دون قطع الحصة، ثم أتحدث معهما باحترام دقيقة بعد الدرس.", "best", "إدارة صف احترافية تحفظ كرامة الطالب والدرس."],
          ["I call their names firmly and tell them to be quiet.", "أنادي اسميهما بحزم وأطلب منهما الصمت.", "acceptable", "فعال أحياناً لكن التدرج والحديث الفردي أعمق أثراً."],
          ["I shout at the whole class and cancel their break time.", "أصرخ في الفصل كله وألغي استراحتهم.", "mistake", "عقاب جماعي يفقدك احترام الطلاب."],
        ],
      ],
      [
        "مدير المدرسة / المركز",
        "Explain a difficult concept in your subject in one simple everyday analogy.",
        "اشرح مفهوماً صعباً في تخصصك بتشبيه يومي بسيط واحد.",
        "بسّط فكرة مجردة بمثال ملموس من الحياة",
        "Think of it like...",
        [
          ["Think of computer RAM versus a hard drive like a kitchen counter versus a pantry: you chop on the counter for speed, and store groceries in the pantry.", "ذاكرة RAM مقارنة بالقرص الصلب تشبه طاولة المطبخ مقارنة بالمخزن: تقطع على الطاولة للسرعة وتخزن في المخزن.", "best", "تشبيه عبقري يثبت الفهم من أول ثانية!"],
          ["You just have to memorize the definition from chapter three.", "عليكم فقط حفظ التعريف من الفصل الثالث.", "acceptable", "تلقين جامد بعيد عن التدريس الحديث."],
          ["Actually, my subject is just naturally hard to simplify.", "بصراحة، مادتي صعبة بطبيعتها ولا تتبسط.", "mistake", "علامة ضعف في التوصيل التربوي."],
        ],
      ],
      [
        "مدير المدرسة / المركز",
        "A parent complains angrily that their child got a lower grade than expected. What's your approach?",
        "ولي أمر يشتكي بغضب أن ابنه نال درجة أقل مما توقع. كيف تتصرف؟",
        "استمع بتقدير واعرض معايير التقييم بوضوح مع خطة دعم للطالب",
        "I welcome their concern, share transparent rubric evidence, and build...",
        [
          ["I thank them for caring, walk calmly through specific rubric samples with them, highlight strengths, and co-create two actionable study steps before the next quiz.", "أشكرهم على اهتمامهم، أراجع معهم نماذج الإجابة وفق المعيار، أبرز نقاط القوة، ونضع خطوتين لتحسين الاختبار القادم.", "best", "شراكة تربوية حكيمة تمتص الغضب وتحفز الطالب."],
          ["I tell them the grade is final and show them the mark sheet.", "أخبرهم أن الدرجة نهائية وأريهم ورقة العلامات.", "acceptable", "جاف ولا يبني ثقة مع الأسرة."],
          ["I bump the grade up a bit so the parent leaves happy.", "أرفع الدرجة قليلاً حتى يغادر ولي الأمر سعيداً.", "mistake", "فقدان النزاهة الأكاديمية."],
        ],
      ],
      [
        "مدير المدرسة / المركز",
        "How do you check whether students genuinely understood, not just nodded politely?",
        "كيف تتأكد أن الطلاب فهموا حقاً لا أنهم أومؤوا برؤوسهم مجاملة فقط؟",
        "استخدم أسئلة تقويم تكويني سريعة كبطاقات الخروج أو التفسير الثنائي",
        "Quick exit tickets, think-pair-share, or micro checks...",
        [
          ["Never ask 'Do you understand?'—instead I use quick 1-minute exit tickets, mini whiteboards, or ask students to explain the step to a partner.", "لا أسأل أبداً 'هل فهمتم؟' — بل أستخدم بطاقات خروج لدقيقة أو أطلب منهم شرح الخطوة لزميلهم.", "best", "تقويم تكويني ذكي ودقيق 100%."],
          ["I look at their faces and ask if anyone has questions.", "أنظر في وجوههم وأسأل إن كان لأحد سؤال.", "acceptable", "الطلاب الخجولون نادراً ما يسألون."],
          ["I find out next month when they take the midterm.", "أكتشف ذلك الشهر القادم في امتحان منتصف الفصل.", "mistake", "متأخر جداً بعد فوات الأوان."],
        ],
      ],
      [
        "مدير المدرسة / المركز",
        "How do you integrate modern tools responsibly without letting screens distract students?",
        "كيف تدمج التقنية الحديثة بمسؤولية دون أن تشتت الشاشات طلابك؟",
        "اجعل التقنية وسيلة تفاعل وإنتاج موجهة بزمن واضح",
        "Purpose-driven interactive checks with clear screen-off moments...",
        [
          ["I use short interactive polls or audio labs for active practice, then intentionally switch to screens-down discussion and hands-on group tasks.", "أستخدم تصويتات تفاعلية ومختبرات صوت قصيرة للتطبيق، ثم أغلق الشاشات للنقاش والأنشطة اليدوية.", "best", "توازن تربوي ممتاز يناسب العصر الرقمي."],
          ["I just email slides after class.", "فقط أرسل الشرائح بالبريد بعد الحصة.", "acceptable", "تقليدي ومحدود الأثر."],
          ["I let them browse freely on laptops during my lecture.", "أتركهم يتصفحون بحرية على أجهزتهم أثناء شرحي.", "mistake", "يضمن تشتت الانتباه."],
        ],
      ],
    ],
  },

  // ============================================================================
  // REMAINING INTERVIEWS + RICH EVERYDAY SCENARIOS (18 MORE = 28+ TOTAL)
  // ============================================================================
  {
    id: "int_marketing",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة التسويق الرقمي والمحتوى",
    settingAr: "الحملات الإعلانية، تحليل التحويلات، وهوية العلامة",
    levelAr: "B1–B2",
    steps: [
      [
        "مديرة التسويق",
        "If our ad spend drops by 30% next quarter, where would you protect budget and where would you trim?",
        "إذا انخفضت ميزانية الإعلانات 30% الربع القادم، أين تحمي الإنفاق وأين تقلصه؟",
        "أثبت تركيزك على القنوات الأعلى عائداً (CAC / LTV) وإيقاف التجارب الضعيفة",
        "Protect high-intent search & retention loops while pausing low-ROAS...",
        [
          ["I'd pause low-ROAS awareness experiments first while protecting high-intent search, top-converting creatives, and email retention flows.", "أوقف تجارب الوعي ضعيفة العائد أولاً، وأحمي إعلانات البحث عالية النية والمحتوى الأعلى تحويلاً والاحتفاظ بالبريد.", "best", "تفكير تسويقي تحليلي ممتاز."],
          ["I would reduce every channel equally by 30%.", "سأخفض كل قناة بالتساوي 30%.", "acceptable", "حل حسابي جامد لا يميز بين القناة الرابحة والخاسرة."],
          ["I'd spend everything on one celebrity influencer and hope it goes viral.", "سأنفق الكل على مشهور واحد وآمل أن ينتشر.", "mistake", "مقامرة خطيرة بميزانية مقلصة."],
        ],
      ],
      [
        "مديرة التسويق",
        "Tell me about a campaign you ran that flopped—and what you learned.",
        "حدثني عن حملة أطلقتها وفشلت — وماذا تعلمت منها؟",
        "أظهر تحليل السبب (الرسالة، الجمهور، أو صفحة الهبوط) وتصحيحه",
        "Click rates looked good, but conversion stalled because...",
        [
          ["Our ads got strong clicks, but signups stalled—user testing revealed our landing page headline didn't match the ad promise. Aligning them tripled conversions.", "حصلنا على نقرات قوية لكن التسجيل توقف — اتضح أن عنوان الصفحة لم يطابق وعد الإعلان، وبتوحيدهما تضاعف التحويل 3 مرات.", "best", "قصة تعلم حقيقية تبرهن فهماً عميقاً لقمع المبيعات."],
          ["Sometimes the algorithm just changes and ads stop working.", "أحياناً تتغير الخوارزمية وتتوقف الإعلانات.", "acceptable", "عذر سطحي يغفل مسؤولية التسويق."],
          ["All my campaigns have performed well so far.", "كل حملاتي نجحت حتى الآن.", "mistake", "يدل على قلة الاختبار الحقيقي."],
        ],
      ],
      [
        "مديرة التسويق",
        "How do you write a hook that earns attention in the first three seconds?",
        "كيف تكتب جملة افتتاحية تجذب الانتباه في أول ثلاث ثوانٍ؟",
        "ابدأ بمشكلة العميل المباشرة أو مفاجأة رقمية لا بالترحيب التقليدي",
        "Lead with a relatable pain point or surprising stat, not a logo intro...",
        [
          ["Skip the slow logo intro—lead immediately with a specific pain point, unexpected question, or clear benefit the viewer feels right away.", "تجاوز مقدمات الشعار البطيئة — ابدأ فوراً بمشكلة حقيقية أو سؤال مفاجئ أو فائدة يلمسها المشاهد فوراً.", "best", "فهم دقيق لسيكولوجية المحتوى القصير."],
          ["Use bright colors and loud music at the start.", "استخدام ألوان زاهية وموسيقى عالية في البداية.", "acceptable", "عامل مساعد شكلي لا يغني عن قوة الرسالة."],
          ["Start with 'Hi guys, welcome to our company channel!'", "ابدأ بـ 'أهلاً بكم في قناة شركتنا!'", "mistake", "كلاسيكي ممل يفقد 80% من المشاهدين."],
        ],
      ],
      [
        "مديرة التسويق",
        "Which metric matters more to you: clicks, impressions, or qualified conversions?",
        "أي مؤشر أهم بالنسبة لك: النقرات أم المشاهدات أم التحويلات المؤهلة؟",
        "ركّز على ارتباط التسويق بالنتائج التجارية الحقيقية",
        "Qualified conversions & retention tie directly to revenue...",
        [
          ["Qualified conversions and customer acquisition cost—impressions and clicks are diagnostic signals, not the end goal.", "التحويلات المؤهلة وتكلفة الاستحواذ — المشاهدات والنقرات مؤشرات تشخيصية لا الهدف النهائي.", "best", "تمييز حاسم بين مقاييس التباهي والنتائج الحقيقية."],
          ["Clicks and viral shares are what grow a brand fastest.", "النقرات والمشاركات الفيروسية هي ما ينمي العلامة أسرع.", "acceptable", "صحيح جزئياً للتعريف، لكن وحده لا يدفع الرواتب."],
          ["Total follower count on Instagram.", "عدد المتابعين الكلي على إنستغرام.", "mistake", "نظرة سطحية لوظيفة التسويق."],
        ],
      ],
    ],
  },
  {
    id: "int_accounting_tax",
    category: "interviews",
    isInterview: true,
    titleAr: "مقابلة الموارد البشرية (إدارة الأزمات والعقود)",
    settingAr: "التوظيف الكثيف، النزاعات العمالية، وقوانين العمل",
    levelAr: "B2–C1",
    steps: [
      [
        "مدير الموارد البشرية الإقليمي",
        "How do you handle a sensitive employee grievance against their direct manager confidentially?",
        "كيف تتعامل بسرية مع شكوى حساسة من موظف ضد مديره المباشر؟",
        "احمِ السرية، استمع بحياد، واجمع الحقائق دون تحيّز",
        "I maintain strict confidentiality, document facts objectively...",
        [
          ["I listen objectively in private without rushing to judgment, document exact dates and evidence, prevent retaliation, and follow impartial investigation protocol.", "أستمع بموضوعية وسرية دون أحكام مسبقة، أوثق التواريخ والأدلة، أمنع أي انتقام وظيفي، وأتبع بروتوكول تحقيق محايد.", "best", "أعلى معايير النزاهة والاحتراف في الموارد البشرية."],
          ["I ask the manager directly why the employee is upset.", "أسأل المدير مباشرة لماذا الموظف منزعج.", "acceptable", "خطر قبل توثيق السرية وتحديد خطة التحقيق."],
          ["Tell the employee to just transfer teams so we avoid drama.", "أخبر الموظف أن ينتقل لقسم آخر لنتفادى المشاكل.", "mistake", "طمس للحقيقة ويضع الشركة بمأزق قانوني."],
        ],
      ],
      [
        "مدير الموارد البشرية الإقليمي",
        "We need to hire 15 specialists in 45 days. How do you structure the pipeline?",
        "نحتاج توظيف 15 مختصاً خلال 45 يوماً. كيف تبني مسار الاستقطاب؟",
        "وضّح التوقعات مع المديرين، استغل الإحالات، وأتمت الفرز الأولي",
        "Calibrate scorecards upfront, run structured group loops, and tap referrals...",
        [
          ["First I align hiring managers on scorecards to avoid late restarts, launch targeted referrals alongside outbound sourcing, and batch-schedule interview panels.", "أولاً أوحّد معايير التقييم مع المديرين، أطلق برنامج إحالات وبحثاً مباشراً، وأجمع المقابلات في جداول مركزة.", "best", "خطة توظيف منظمة وسريعة."],
          ["Post the job on a website and wait for CVs to come in.", "أنشر الوظيفة على موقع وأنتظر السير الذاتية.", "acceptable", "بطيء جداً لمستهدف 15 موظفاً في 45 يوماً."],
          ["Hire the first 15 people who apply so we hit the deadline.", "نوظف أول 15 متقدماً لنلحق الموعد.", "mistake", "يدمر جودة التوظيف ومعدل الاستبقاء."],
        ],
      ],
      [
        "مدير الموارد البشرية الإقليمي",
        "How do you use exit interviews to genuinely reduce turnover?",
        "كيف تستثمر مقابلات إنهاء الخدمة لخفض تسرب الموظفين فعلياً؟",
        "حلل الأنماط المجهولة وقدم توصيات ملموسة للإدارة",
        "Aggregated root-cause trends presented quarterly to leadership...",
        [
          ["I look for aggregated patterns across three or more departures—like onboarding gaps or manager bottlenecks—and present actionable fixes to leadership.", "أبحث عن أنماط متكررة عبر 3 استقالات فأكثر — كفجوات التهيئة أو الضغط — وأرفع حلولاً عملية للقيادة.", "best", "يحول المغادرة إلى بيانات تحسين حقيقية."],
          ["I file the form in their HR folder when they leave.", "أحفظ النموذج في ملفهم الوظيفي عند المغادرة.", "acceptable", "إجراء ورقي بلا قيمة تطويرية."],
          ["Employees just leave for money anyway, so surveys don't help.", "الموظفون يرحلون للمال فقط على كل حال.", "mistake", "نظرة غير دقيقة؛ الإدارة والبيئة أسباب رئيسية."],
        ],
      ],
    ],
  },

  // ============================================================================
  // TRAVEL, AIRPORT & HOTEL SCENARIOS (6 SCENARIOS)
  // ============================================================================
  {
    id: "airport_checkin",
    category: "travel",
    titleAr: "في المطار: تسجيل الوصول والأمتعة",
    settingAr: "مكتب الخطوط الجوية — تسليم الحقيبة وطلب المقعد",
    levelAr: "A2–B1",
    steps: [
      [
        "موظفة المطار",
        "Good morning! May I see your passport and booking reference, please?",
        "صباح الخير! هل لي برؤية جواز سفرك ورقم الحجز من فضلك؟",
        "سلّم الجواز واذكر وجهتك بأدب",
        "Sure, here you go. I'm flying to...",
        [
          ["Good morning! Here's my passport and booking code. I'm flying to London.", "صباح الخير! تفضلي جوازي ورقم حجزي. أنا مسافر إلى لندن.", "best", "ممتاز وواضح."],
          ["Passport here. London.", "الجواز هنا. لندن.", "acceptable", "مفهوم لكن أسلوبه مقتضب جداً."],
          ["Why do you need my passport again? I booked online!", "لماذا تحتاجين جوازي مجدداً؟ حجزت أونلاين!", "mistake", "تحقق الهوية إلزامي في كل المطارات."],
        ],
      ],
      [
        "موظفة المطار",
        "Thank you. Are you checking any bags today, or traveling with carry-on only?",
        "شكراً. هل ستشحن حقائب اليوم أم تسافر بحقيبة يد فقط؟",
        "وضح أن لديك حقيبة للشحن وحقيبة ظهر للمقصورة",
        "I have one suitcase to check and this backpack...",
        [
          ["Just one suitcase to check, plus this small backpack as my carry-on.", "حقيبة سفر واحدة للشحن فقط، وهذه الحقيبة الصغيرة معي في المقصورة.", "best", "إجابة دقيقة وطبيعية 100%."],
          ["One big bag and one small bag.", "حقيبة كبيرة واحدة وصغيرة واحدة.", "acceptable", "واضح رغم بساطته."],
          ["I don't know, pick whichever one looks heavy.", "لا أعرف، اختاري أي واحدة تبدو ثقيلة.", "mistake", "لا يساعد موظفة الشحن."],
        ],
      ],
      [
        "موظفة المطار",
        "Your suitcase is 24 kilos—1 kilo over the 23-kilo limit. What would you like to do?",
        "حقيبتك وزنها 24 كيلو — كيلو إضافي عن الحد المسموح 23 كيلو. ماذا تفضل؟",
        "اطلب نقل غرض لحقيبة اليد أو السؤال عن الرسوم بهدوء",
        "Give me one second, I can move a jacket into my backpack...",
        [
          ["No problem—let me step aside for 30 seconds and move my heavy jacket into my backpack.", "لا مشكلة — سأتاح جانباً 30 ثانية وأنقل سترتي الثقيلة لحقيبة الظهر.", "best", "حل ذكي وسريع يوفر رسوم الوزن الإضافي!"],
          ["How much is the fee for one extra kilo?", "كم رسوم الكيلو الإضافي الواحد؟", "acceptable", "سؤال منطقي ومهذب."],
          ["That's ridiculous, your scale must be broken!", "هذا سخيف، لا بد أن ميزانكم معطل!", "mistake", "جدال غير مجدٍ يعطّل المسافرين."],
        ],
      ],
      [
        "موظفة المطار",
        "Perfect, now it's 22.5 kilos. Would you prefer a window or an aisle seat?",
        "ممتاز، الآن 22.5 كيلو. هل تفضل مقعداً بجانب النافذة أم الممر؟",
        "اختر مقعدك المفضل بلباقة",
        "An aisle seat near the front if available, please.",
        [
          ["An aisle seat if one is available, please—it makes it easier to stretch.", "مقعد بجانب الممر إن كان متاحاً من فضلك — يسهل عليّ الحركة.", "best", "طلب مهذب مع سبب لطيف."],
          ["Window seat, please.", "بجانب النافذة من فضلك.", "acceptable", "مباشر وجيد."],
          ["Give me first class for free.", "أعطيني الدرجة الأولى مجاناً.", "mistake", "طلب غير واقعي هنا."],
        ],
      ],
      [
        "موظفة المطار",
        "You're all set in 14C. Boarding begins at 10:15 from Gate B7.",
        "تم تثبيت مقعدك 14C. يبدأ الصعود الساعة 10:15 من البوابة B7.",
        "تأكد من وقت البوابة واشكرها",
        "Thank you! Could you point me toward security?",
        [
          ["Thank you so much! Just to double-check, is Gate B7 past security on the left?", "شكراً جزيلاً! للتأكد فقط، هل البوابة B7 بعد التفتيش على اليسار؟", "best", "وداع مهذب مع تأكيد الاتجاه."],
          ["Thanks, have a nice day!", "شكراً، يومك سعيد!", "acceptable", "لطيف ومباشر."],
          ["Gate B7? Let me wait here until noon then.", "بوابة B7؟ سأنتظر هنا حتى الظهر إذن.", "mistake", "قد تفوتك الرحلة!"],
        ],
      ],
    ],
  },
  {
    id: "airport_immigration",
    category: "travel",
    titleAr: "جوازات المطار ومراقبة الحدود",
    settingAr: "الرد بوضوح وثقة على أسئلة ضابط الجوازات",
    levelAr: "A2–B1",
    steps: [
      [
        "ضابط الجوازات",
        "Good afternoon. What is the purpose of your visit today?",
        "مساء الخير. ما الغرض من زيارتك اليوم؟",
        "أجب بوضوح ومباشرة (سياحة، مؤتمر عمل، زيارة عائلية)",
        "I'm here on vacation for ten days...",
        [
          ["Good afternoon. I'm visiting for tourism and attending a three-day tech conference.", "مساء الخير. أزور للسياحة وحضور مؤتمر تقني لثلاثة أيام.", "best", "إجابة واضحة ودقيقة تماماً."],
          ["Vacation for one week.", "عطلة لمدة أسبوع واحد.", "acceptable", "مختصر ومباشر."],
          ["Just looking around—maybe I'll find a job later.", "أتجول فقط — ربما أبحث عن عمل لاحقاً.", "mistake", "التلميح بالعمل بتأشيرة سياحية يسبب رفض الدخول!"],
        ],
      ],
      [
        "ضابط الجوازات",
        "How long do you plan to stay, and where will you be staying?",
        "كم مدة إقامتك المخطط لها، وأين ستقيم؟",
        "اذكر عدد الأيام واسم الفندق بدقة",
        "I'm staying seven nights at...",
        [
          ["I'm staying eight nights at the Riverside Hotel downtown—I have the booking confirmation printed right here.", "سأقيم ثماني ليالٍ في فندق ريفرسايد وسط المدينة — ولدي تأكيد الحجز مطبوعاً هنا.", "best", "جاهزية كاملة تسرّع الإجراء فوراً."],
          ["About a week at a hotel near the center.", "حوالي أسبوع في فندق قرب المركز.", "acceptable", "مقبول لكن يُفضل تحديد الاسم الدقيق."],
          ["I'm not sure yet, I'll figure it out tonight.", "لست متأكداً بعد، سأرتب الأمر الليلة.", "mistake", "يثير التساؤلات عند مراقبة الحدود."],
        ],
      ],
      [
        "ضابط الجوازات",
        "Do you have a return ticket booked?",
        "هل لديك تذكرة عودة محجوزة؟",
        "أكد تاريخ العودة واعرض التذكرة",
        "Yes, my return flight leaves on...",
        [
          ["Yes, I fly back next Sunday afternoon on Flight 408. Here is my itinerary.", "نعم، رحلة عودتي ظهر الأحد القادم برقم 408. تفضل خط سير الرحلة.", "best", "إثبات واضح للعودة في الموعد."],
          ["Yes, next Sunday.", "نعم، الأحد القادم.", "acceptable", "صحيح ومباشر."],
          ["No, I'll buy one whenever I feel like leaving.", "لا، سأشتريها وقتما أرغب بالمغادرة.", "mistake", "مشكلة شائعة تمنع الدخول في كثير من الدول."],
        ],
      ],
      [
        "ضابط الجوازات",
        "Are you carrying any restricted food items or over $10,000 in cash?",
        "هل تحمل أي أطعمة محظورة أو أكثر من 10,000 دولار نقداً؟",
        "أجب بصدق ووضوح",
        "No restricted items at all, just personal clothes and...",
        [
          ["No, nothing restricted—just personal belongings and sealed packaged snacks.", "لا، لا شيء محظور — مجرد أغراض شخصية ووجبات خفيفة مغلفة.", "best", "دقيق وصادق جداً."],
          ["No, nothing.", "لا، لا شيء.", "acceptable", "بسيط ومباشر."],
          ["Maybe some homemade cheese in my checked bag, why?", "ربما بعض الجبن المنزلي في حقيبة الشحن، لماذا؟", "mistake", "المنتجات الحيوانية غير المغلفة تصادر أو تغرّم غالباً."],
        ],
      ],
      [
        "ضابط الجوازات",
        "Alright, everything looks good. Welcome—enjoy your stay!",
        "حسناً، كل شيء سليم. أهلاً بك — استمتع بإقامتك!",
        "اشكره واستعد للتوجه لاستلام الحقائب",
        "Thank you very much! Have a great shift.",
        [
          ["Thank you very much! Appreciate your help.", "شكراً جزيلاً! أقدر مساعدتك.", "best", "خاتمة مهذبة ومريحة."],
          ["Thanks!", "شكراً!", "acceptable", "لطيف."],
          ["Finally, that took forever.", "أخيراً، استغرق ذلك وقتاً طويلاً جداً.", "mistake", "تعليق غير مناسب."],
        ],
      ],
    ],
  },
  {
    id: "hotel_checkin",
    category: "travel",
    titleAr: "الفندق: تسجيل الدخول والترقية",
    settingAr: "الاستقبال — تأكيد الحجز وطلب غرفة هادئة",
    levelAr: "A2",
    steps: [
      [
        "موظف الاستقبال",
        "Welcome to Grand Plaza Hotel! How may I assist you?",
        "أهلاً بكم في فندق غراند بلازا! كيف يمكنني مساعدتك؟",
        "اذكر أن لديك حجزاً باسمك مع بطاقة الهوية",
        "Hi, I have a reservation under the name...",
        [
          ["Hi! I have a reservation for three nights under Tariq Mansour.", "مرحباً! لدي حجز لثلاث ليالٍ باسم طارق منصور.", "best", "واضح وكامل."],
          ["I booked a room online.", "حجزت غرفة أونلاين.", "acceptable", "يحتاج ذكر اسمك."],
          ["Give me my keys right now, I'm tired.", "أعطني مفاتيحي حالاً، أنا متعب.", "mistake", "خشونة في التعامل."],
        ],
      ],
      [
        "موظف الاستقبال",
        "Found it! We have you in a standard queen room. Do you have any room preferences?",
        "وجدته! لديك غرفة قياسية بسرير كبير. هل لديك تفضيلات للغرفة؟",
        "اطلب طابقاً عالياً هادئاً أو بعيداً عن المصعد بلطف",
        "If possible, could I get a quiet room away from the elevator?",
        [
          ["If possible, could I have a quiet room on a higher floor away from the elevators?", "إن أمكن، هل لي بغرفة هادئة في طابق مرتفع بعيدة عن المصاعد؟", "best", "طلب راقٍ يحقق لك أقصى راحة."],
          ["Just any clean room is fine.", "أي غرفة نظيفة مناسبة.", "acceptable", "لطيف جداً."],
          ["I demand the presidential suite at the same price!", "أطالب بالجناح الرئاسي بنفس السعر!", "mistake", "طلب مبالغ فيه غير مهذب."],
        ],
      ],
      [
        "موظف الاستقبال",
        "We actually have a free upgrade available on the 8th floor overlooking the park! Would you like it?",
        "لدينا ترقية مجانية في الطابق الثامن مطلة على الحديقة! هل تود ذلك؟",
        "تقبّل الترقية بحماس وامتنان واسأل عن الإفطار والواي فاي",
        "That sounds wonderful, thank you! What time is breakfast served?",
        [
          ["That sounds amazing—thank you so much! Could you also confirm breakfast hours and the Wi-Fi password?", "هذا رائع جداً — شكراً جزيلاً! هل تؤكد لي مواعيد الإفطار وكلمة مرور الواي فاي؟", "best", "استثمار ذكي للحظة لسؤال التفاصيل الضرورية."],
          ["Yes please!", "نعم من فضلك!", "acceptable", "مباشر ولطيف."],
          ["Is there a catch? Why is it free?", "هل هناك خدعة؟ لماذا هي مجانية؟", "mistake", "شك غير مبرر."],
        ],
      ],
      [
        "موظف الاستقبال",
        "Breakfast is 6:30 to 10:30 AM downstairs, and the Wi-Fi code is printed inside your key sleeve. Enjoy!",
        "الإفطار من 6:30 إلى 10:30 صباحاً بالطابق الأرضي، وكود الواي فاي مطبوع داخل غلاف البطاقة.",
        "اشكره واستأذن بالصعود",
        "Thank you for all your help—have a lovely evening!",
        [
          ["Everything is crystal clear. Thanks again for the lovely upgrade!", "كل شيء واضح تماماً. شكراً مجدداً على الترقية الجميلة!", "best", "ختام دافئ ومهذب."],
          ["Okay, thanks.", "حسناً، شكراً.", "acceptable", "مختصر."],
          ["Don't bother me before noon tomorrow.", "لا تزعجوني قبل الظهر غداً.", "mistake", "نبرة جافة بلا داعي."],
        ],
      ],
    ],
  },
  {
    id: "hotel_issue",
    category: "travel",
    titleAr: "الفندق: حل مشكلة بالغرفة (التكييف / الضوضاء)",
    settingAr: "التواصل الراقي مع الاستقبال لحل عطل أو استبدال الغرفة",
    levelAr: "A2–B1",
    steps: [
      [
        "الاستقبال الليلي",
        "Front desk speaking, this is Omar. How can I help you?",
        "الاستقبال معك عمر. كيف يمكنني خدمتك؟",
        "اشرح المشكلة بهدوء مع رقم غرفتك",
        "Hi Omar, I'm in Room 412 and noticed the AC isn't cooling...",
        [
          ["Hi Omar, I'm in Room 412. The air conditioning seems stuck and won't cool down—could someone check it or move me if needed?", "مرحباً عمر، أنا في غرفة 412. المكيف عالق ولا يبرد — هل يمكن لأحد فحصه أو نقلي لغرفة أخرى عند اللزوم؟", "best", "بلاغ واضح وهادئ مع عرض البديل."],
          ["Room 412 is too hot!", "غرفة 412 حارة جداً!", "acceptable", "مباشر لكن تنقصه اللباقة وطلب الحل."],
          ["This hotel is awful! Fix this junk immediately or I'm posting a 1-star review!", "هذا الفندق مريع! أصلحوا هذه الخردة فوراً وإلا سأنشر تقييم نجمة واحدة!", "mistake", "التهديد يقلل رغبة الموظف في تقديم أفضل ما لديه."],
        ],
      ],
      [
        "الاستقبال الليلي",
        "I apologize for the discomfort. Maintenance has gone for the night—would you like to move to Room 506 right away?",
        "أعتذر عن الإزعاج. الصيانة غادرت لليوم — هل تفضل الانتقال إلى غرفة 506 فوراً؟",
        "وافق بامتنان وتأكد من مطابقة الغرفة الجديدة",
        "Yes, that would be great—does Room 506 have the same bed setup?",
        [
          ["That would be wonderful, thank you. Just to check, does Room 506 have a quiet view as well?", "سيكون ذلك رائعاً، شكراً. للتأكد فقط، هل غرفة 506 هادئة أيضاً؟", "best", "عملي ومهذب جداً."],
          ["Yes, I'll pack and switch now.", "نعم، سأجمع أغراضي وأنتقل الآن.", "acceptable", "سريع ومباشر."],
          ["No, keep me here and bring a giant fan.", "لا، أبقني هنا وأحضر مروحة عملاقة.", "mistake", "ترفض الحل الأسهل والأريح لك."],
        ],
      ],
      [
        "الاستقبال الليلي",
        "Yes, it's even quieter on the garden side. I'll send a bellhop with your new keys in two minutes.",
        "نعم، إنها أهدأ ومطلة على الحديقة. سأرسل الحامل بالمفاتيح الجديدة خلال دقيقتين.",
        "اشكره على سرعة الاستجابة",
        "I really appreciate your quick help tonight!",
        [
          ["I really appreciate how fast you sorted this out—thank you!", "أقدر حقاً سرعة معالجتك للأمر — شكراً لك!", "best", "تقدير نبيل يترك أثراً طيباً."],
          ["Okay, waiting.", "حسناً، بانتظاركم.", "acceptable", "مختصر."],
          ["You guys should give me breakfast free forever for this.", "يجب أن تعطوني إفطاراً مجانياً للأبد بسبب هذا.", "mistake", "مبالغة غير لطيفة."],
        ],
      ],
    ],
  },
  {
    id: "car_rental",
    category: "travel",
    titleAr: "استئجار سيارة والتأمين",
    settingAr: "مكتب التأجير — التحقق من الرخصة والتأمين والوقود",
    levelAr: "B1",
    steps: [
      [
        "موظف التأجير",
        "Welcome! May I see your driver's license and a credit card for the security deposit?",
        "أهلاً بك! هل أرى رخصة القيادة وبطاقة الائتمان لمبلغ التأمين؟",
        "قدّم الرخصة واستفسر عن قيمة التأمين المحجوز",
        "Here they are. How much is the refundable deposit?",
        [
          ["Sure, here's my license and card. Could you let me know how much the refundable security hold is?", "بالتأكيد، تفضل رخصتي وبطاقتي. هل تخبرني كم مبلغ التأمين المسترد؟", "best", "استفسار مالي ذكي قبل التوقيع."],
          ["Here you go.", "تفضل.", "acceptable", "مباشر وجيد."],
          ["I only have cash—take it or leave it.", "لا أملك سوى نقد — اقبل به أو اتركني.", "mistake", "أغلب مكاتب التأجير تشترط بطاقة ضمان."],
        ],
      ],
      [
        "موظف التأجير",
        "It's a $250 hold, released when you return the car. Would you like full zero-deductible collision coverage?",
        "مبلغ محجوز 250 دولاراً يُفك عند إرجاع السيارة. هل تود تغطية تصادم شاملة بصفر تحمل؟",
        "اطلب معرفة التكلفة اليومية أو أشر لتأمين بطاقتك",
        "How much does the full coverage add per day?",
        [
          ["How much is that daily, and what exactly does basic insurance leave uncovered?", "كم تكلف يومياً، وما الذي لا يغطيه التأمين الأساسي تحديداً؟", "best", "سؤال دقيق يحميك من مفاجآت الإرجاع."],
          ["Yes, add full protection just to be safe.", "نعم، أضف الحماية الشاملة للأمان.", "acceptable", "آمن ومباشر."],
          ["No, I never drive carelessly anyway.", "لا، أنا لا أقود بإهمال أبداً على أي حال.", "mistake", "الحوادث قد تأتي من الغير."],
        ],
      ],
      [
        "موظف التأجير",
        "The fuel policy is full-to-full. Don't forget to take quick walk-around photos before driving off.",
        "سياسة الوقود ممتلئ لممتلئ. لا تنسَ التقاط صور سريعة حول السيارة قبل الانطلاق.",
        "أكد التزامك بالتصوير وأعد السيارة بنفس مستوى الوقود",
        "Great tip, I'll take photos of any existing scratches right now!",
        [
          ["Smart advice—I'll snap walk-around photos right now so we're both protected.", "نصيحة ممتازة — سأصور السيارة حولها الآن لنكون في أمان معاً.", "best", "يحفظ حقوقك عند الإرجاع."],
          ["Got it, thanks!", "فهمت، شكراً!", "acceptable", "لطيف."],
          ["Too lazy to take photos—if there's a scratch I'll argue later.", "كسول عن التصوير — إن وجد خدش سأجادل لاحقاً.", "mistake", "سيكلّفك غرامة دون إثبات."],
        ],
      ],
    ],
  },

  // ============================================================================
  // RESTAURANT, CAFE & SHOPPING (4 SCENARIOS)
  // ============================================================================
  {
    id: "restaurant_order",
    category: "food_hotel",
    titleAr: "المطعم: الطلب والسؤال عن المكونات",
    settingAr: "الترحيب، التحقق من الحساسية، وطلب الفاتورة",
    levelAr: "A1–A2",
    steps: [
      [
        "النادل",
        "Good evening! Welcome in. Table for two?",
        "مساء الخير! أهلاً بكم. طاولة لشخصين؟",
        "أجب عن العدد واطلب طاولة هادئة إن أمكن",
        "Yes, a table for two—preferably near the window if free.",
        [
          ["Yes, table for two, please—by the window if one is open!", "نعم، طاولة لشخصين من فضلك — قرب النافذة إن كانت شاغرة!", "best", "لطيف وواضح."],
          ["Two people, please.", "شخصان من فضلك.", "acceptable", "مباشر."],
          ["Obviously it's two of us, can't you count?", "واضح أننا اثنان، ألا تجيد العد؟", "mistake", "فظاظة تسيء للأجواء."],
        ],
      ],
      [
        "النادل",
        "Right this way. Would you like to start with drinks while you check the menu?",
        "تفضلا من هنا. هل تودان البدء بالمشروبات ريثما تطالعان القائمة؟",
        "اطلب الماء ومشروباً لطيفاً واسأل عن وقت إضافي",
        "Could we have sparkling water and a few minutes to decide?",
        [
          ["Still water with lemon for both of us, please, and could we have five minutes with the menu?", "ماء عادي بالليمون لنا معاً من فضلك، وهل تعطينا خمس دقائق مع القائمة؟", "best", "طلب راقٍ ومعتاد في المطاعم."],
          ["Two waters, please.", "ماءان من فضلك.", "acceptable", "بسيط."],
          ["Bring me whatever is fastest.", "أحضر لي أي شيء أسرع.", "mistake", "غير محدد."],
        ],
      ],
      [
        "النادل",
        "Are you ready to order your mains now?",
        "هل أنتما جاهزان لطلب الأطباق الرئيسية الآن؟",
        "اطلب طبقك مع التحقق بلطف من المكونات أو الحساسية",
        "I'd love the grilled salmon—does it contain any nuts or dairy?",
        [
          ["I'll have the grilled salmon, please—could you confirm it's cooked without butter or nuts?", "سأطلب السلمون المشوي من فضلك — هل تؤكد لي أنه مطهو بدون زبدة أو مكسرات؟", "best", "سؤال حساس ومصوغ بأدب ممتاز."],
          ["The grilled salmon and rice, please.", "السلمون المشوي والأرز من فضلك.", "acceptable", "واضح."],
          ["No carbs, no oil, no flavor—just figure it out.", "بلا نشويات وبلا زيت وبلا نكهة — دبر أمورك.", "mistake", "غامض وفظ."],
        ],
      ],
      [
        "النادل",
        "Everything was freshly prepared without butter or nuts. How was your meal?",
        "تم تحضير كل شيء طازجاً بلا زبدة أو مكسرات. كيف كانت وجبتكما؟",
        "أثنِ على الطعام واطلب الفاتورة",
        "Delicious! Whenever you're ready, could we get the check?",
        [
          ["Everything was delicious, thank you! Whenever you're ready, could we have the bill, please?", "كان كل شيء لذيذاً، شكراً لك! متى ما استطعت، هل تحضر الفاتورة من فضلك؟", "best", "أسلوب مثالي لإنهاء الوجبة وطلب الحساب."],
          ["Very good. Check, please.", "جيد جداً. الفاتورة من فضلك.", "acceptable", "صحيح ومباشر."],
          ["Hey! Bring the paper now!", "هيي! أحضر الورقة الآن!", "mistake", "أسلوب سوقي."],
        ],
      ],
    ],
  },
  {
    id: "restaurant_complaint",
    category: "food_hotel",
    titleAr: "المطعم: معالجة طلب خاطئ بأدب",
    settingAr: "تصحيح وجبة غير مطابقة أو باردة بدون شجار",
    levelAr: "A2–B1",
    steps: [
      [
        "النادل",
        "How is everything tasting so far?",
        "كيف طعم كل شيء حتى الآن؟",
        "أخبره بلباقة أن الطبق وصل مختلفاً أو غير ناضج كما طلبت",
        "Excuse me, I hate to bother you, but I actually ordered...",
        [
          ["Everything looks lovely, though I think there was a small mix-up—I ordered the pasta without shrimp due to an allergy.", "كل شيء يبدو جميلاً، لكن يبدو أن هناك خطأً بسيطاً — طلبت المعكرونة بدون روبيان بسبب الحساسية.", "best", "توضيح راقٍ يشرح خطورة السبب بلا عدائية."],
          ["My food is cold, can you warm it up?", "طعامي بارد، هل تسخنه؟", "acceptable", "مباشر ولطيف."],
          ["Are your cooks asleep?! This isn't what I ordered!", "هل طهاتكم نائمون؟! ليس هذا ما طلبته!", "mistake", "انفعال مبالغ فيه."],
        ],
      ],
      [
        "النادل",
        "Oh, I'm so sorry about that! I'll have the kitchen remake it fresh immediately. Would you like an appetizer while waiting?",
        "أوه، أنا آسف جداً لذلك! سأجعل المطبخ يعيده طازجاً فوراً. هل تود مقبلات أثناء الانتظار؟",
        "اقبل الاعتذار بلطف واسأل عن الوقت التقريبي",
        "Thank you for taking care of it—how long will it take?",
        [
          ["No appetizer needed, thank you—just glad we caught it! Roughly how many minutes for the fresh plate?", "لا داعي لمقبلات شكراً — سعيد أننا لاحظناه! كم دقيقة تقريباً يحتاج الطبق الطازج؟", "best", "هادئ ومتعاون ويسأل عن الوقت بأدب."],
          ["Okay, please make it fast.", "حسناً، أسرعوا من فضلك.", "acceptable", "مختصر."],
          ["Remake it AND cancel my whole bill!", "أعيدوه وألغوا فاتورتي كلها!", "mistake", "مبالغ فيه ما دام المطعم صحح خطأه فوراً."],
        ],
      ],
      [
        "النادل",
        "Just eight minutes. Again, really sorry for the mix-up—we've taken that dish off your bill.",
        "ثماني دقائق فقط. أعتذر مجدداً على الخطأ — لقد شطبنا ذلك الطبق من فاتورتك.",
        "قدّر اللفتة الكريمة واحفظ الود",
        "That's very generous of you, thank you so much.",
        [
          ["That's very thoughtful of you—thank you so much for handling it so nicely!", "هذا لطف كبير منكم — شكراً جزيلاً لتعاملكم الراقي!", "best", "يُنهي الموقف بود واحترام متبادل."],
          ["Thanks, I appreciate it.", "شكراً، أقدر ذلك.", "acceptable", "جيد."],
          ["Well, you obviously had to do that anyway.", "حسناً، كان واجباً عليكم فعل ذلك على كل حال.", "mistake", "قلة تقدير للفتة الطيبة."],
        ],
      ],
    ],
  },
  {
    id: "cafe_order",
    category: "food_hotel",
    titleAr: "المقهى: تخصيص طلب القهوة",
    settingAr: "الحجم، نوع الحليب، الدفع، والواي فاي",
    levelAr: "A1–A2",
    steps: [
      [
        "الباريستا",
        "Hey! What can I get started for you this morning?",
        "أهلاً! بماذا نبدأ لك هذا الصباح؟",
        "اطلب قهوتك بالحجم والنوع وتفضيل الحليب",
        "Could I get a medium iced latte with oat milk, please?",
        [
          ["Hi! Could I get a medium iced latte with oat milk and less ice, please?", "مرحباً! هل لي بلاتيه مثلج وسط بحليب الشوفان وثلج أقل من فضلك؟", "best", "لغة مقاهي حقيقية يومية."],
          ["One medium coffee, please.", "قهوة وسط واحدة من فضلك.", "acceptable", "صحيح وبسيط."],
          ["Make coffee. Fast.", "اصنع قهوة. بسرعة.", "mistake", "فظ جداً."],
        ],
      ],
      [
        "الباريستا",
        "Sure thing! For here or to go?",
        "بكل سرور! للجلوس هنا أم سفري؟",
        "وضّح طلبك وأضف قطعة حلوى إن رغبت",
        "For here, please—and I'll add a plain croissant.",
        [
          ["For here, please! Could I also grab a warm almond croissant?", "هنا من فضلك! وهل آخذ كرواسون باللوز دافئاً أيضاً؟", "best", "صياغة سلسة ومؤدبة."],
          ["To go, please.", "سفري من فضلك.", "acceptable", "مباشر."],
          ["Just put it in a cup.", "فقط ضعه في كوب.", "mistake", "لا يجيب عن السؤال."],
        ],
      ],
      [
        "الباريستا",
        "That's $8.75. You can tap your card whenever you're ready.",
        "الحساب 8.75 دولار. يمكنك تمرير بطاقتك متى ما كنت جاهزاً.",
        "ادفع واسأل بلطف عن مكان الاستلام أو الواي فاي",
        "Tapped! By the way, is there Wi-Fi here?",
        [
          ["All paid! By the way, do you have a Wi-Fi password for guests?", "تم الدفع! بالمناسبة، هل يوجد كلمة مرور واي فاي للضيوف؟", "best", "انتقال طبيعي جداً."],
          ["Done, thank you!", "تم، شكراً!", "acceptable", "جيد."],
          ["8.75 for coffee? Robbery!", "8.75 للقهوة؟ سرقة!", "mistake", "محرج أمام الزبائن."],
        ],
      ],
    ],
  },
  {
    id: "shopping_exchange",
    category: "food_hotel",
    titleAr: "المتجر: استبدال مقاس أو إرجاع منتج",
    settingAr: "التواصل مع البائع، تقديم الفاتورة، واختيار الحل",
    levelAr: "A2–B1",
    steps: [
      [
        "موظفة المبيعات",
        "Hi there! How can I help you today?",
        "مرحباً! كيف أساعدك اليوم؟",
        "وضّح أنك اشتريت القطعة وتريد استبدال مقاسها بالفاتورة",
        "Hi, I bought this jacket yesterday and it's a bit tight...",
        [
          ["Hi! I bought this jacket yesterday—the tags are still on and I have the receipt. Could I exchange it for one size larger?", "مرحباً! اشتريت هذا الجاكيت أمس — البطاقات لا تزال عليه ومعي الفاتورة. هل أستبدله بمقاس أكبر؟", "best", "واضح، منظم، ويختصر كل الأسئلة."],
          ["I want to exchange this jacket, it doesn't fit.", "أريد تبديل هذا الجاكيت، لا يناسبني.", "acceptable", "مباشر ومفهوم."],
          ["Your sizes are crazy, take this back and give me cash!", "مقاساتكم غريبة، خذوه وأعيدوا لي الكاش!", "mistake", "هجوم غير مبرر."],
        ],
      ],
      [
        "موظفة المبيعات",
        "Let me check—we're out of Large in navy, though we have it in charcoal or olive. Want to try one on?",
        "دعني أتأكد — نفد المقاس الكبير من الكحلي، لكن لدينا الفحمي والزيتوني. تود قياس أحدهما؟",
        "اختر تجربة اللون البديل أو اطلب التحقق من فرع قريب",
        "Sure, let me try the charcoal—or could you check another branch?",
        [
          ["Sure, I'd love to try the charcoal! Could you also check if another nearby branch still has navy in Large?", "بالتأكيد، سأجرب الفحمي! وهل تفحصين إذا كان فرع قريب يملك الكحلي بمقاس كبير؟", "best", "خيارات ذكية في التسوق."],
          ["Let me try the olive one, thanks.", "دعيني أجرب الزيتوني، شكراً.", "acceptable", "سريع."],
          ["No, print a new navy one from the back room!", "لا، أحضروا كحلياً جديداً من المستودع!", "mistake", "أسلوب غير لائق."],
        ],
      ],
      [
        "موظفة المبيعات",
        "Charcoal looks great on you—no price difference at all. Here is your new exchange receipt!",
        "الفحمي رائع عليك — لا يوجد أي فرق سعر. تفضل فاتورة الاستبدال الجديدة!",
        "اشكرها بأسلوب دافئ",
        "Thank you so much for checking everything—have a great day!",
        [
          ["Thanks so much for your patience and help—have a wonderful day!", "شكراً جزيلاً لصبرك ومساعدتك — أتمنى لك يوماً رائعاً!", "best", "ختام لطيف."],
          ["Thanks, bye.", "شكراً، وداعاً.", "acceptable", "عادي."],
          ["Took long enough!", "أخذ وقتاً طويلاً!", "mistake", "نكران للجهد."],
        ],
      ],
    ],
  },

  // ============================================================================
  // HEALTH: DOCTOR, PHARMACY & URGENT (3 SCENARIOS)
  // ============================================================================
  {
    id: "doctor_clinic",
    category: "health",
    titleAr: "العيادة: وصف الأعراض للطبيب بدقة",
    settingAr: "ذكر مكان الألم، مدته، الحساسية، وفهم التعليمات",
    levelAr: "A2–B1",
    steps: [
      [
        "الطبيبة",
        "Hello! Come on in and take a seat. What brings you to the clinic today?",
        "مرحباً! تفضل بالجلوس. ما الذي أتى بك للعيادة اليوم؟",
        "صف العرض الأساسي ومدته بوضوح",
        "I've had a sharp sore throat and mild fever since...",
        [
          ["Hello Doctor. I've had a sore throat, dry cough, and mild fever for the past three days.", "مرحباً دكتورة. لدي احتقان حلق وسعال جاف وحمى خفيفة منذ ثلاثة أيام.", "best", "وصف طبي واضح يختصر التشخيص."],
          ["I feel really sick in my throat.", "أشعر بتعب شديد في حلقي.", "acceptable", "يحتاج تحديد المدة والأعراض المصاحبة."],
          ["Fix me quick, I need antibiotics right now.", "عالجيني بسرعة، أحتاج مضاداً حيوياً حالاً.", "mistake", "الطبيب هو من يحدد إن كانت الحالة بكتيرية أم فيروسية."],
        ],
      ],
      [
        "الطبيبة",
        "Thanks for explaining clearly. Are you allergic to any medications, or taking anything currently?",
        "شكراً للتوضيح. هل لديك حساسية تجاه أي دواء، أو تتناول أدوية حالياً؟",
        "اذكر الحساسية بوضوح وأدويتك اليومية",
        "No known drug allergies, and I only took...",
        [
          ["Yes—I'm allergic to penicillin. So far I've only taken ibuprofen for the fever.", "نعم — لدي حساسية من البنسلين. وحتى الآن تناولت إيبوبروفين فقط للحمى.", "best", "معلومة سلامة بالغة الأهمية!"],
          ["No allergies that I know of.", "لا أعرف عن أي حساسية لدي.", "acceptable", "مباشر."],
          ["I don't know, just check my brain.", "لا أعرف، افحصي رأسي فقط.", "mistake", "لا يخدم سلامتك."],
        ],
      ],
      [
        "الطبيبة",
        "Good catch on penicillin! It looks like a viral infection, so rest, fluids, and throat lozenges will help—antibiotics won't treat a virus.",
        "حسناً أخبرتني عن البنسلين! تبدو عدوى فيروسية، فالراحة والسوائل وأقراص الحلق ستساعد — المضاد الحيوي لا يعالج الفيروس.",
        "تأكد من الجرعة ومتى يجب مراجعة الطبيب إن ساءت الأعراض",
        "Got it—what warning signs mean I should come back?",
        [
          ["That makes total sense, thank you. What warning signs mean I should come back for a follow-up?", "مفهوم تماماً، شكراً لك. ما علامات الخطر التي تستدعي عودتي للمراجعة؟", "best", "وعي صحي ممتاز بالمتابعة."],
          ["Okay, how many days should I rest?", "حسناً، كم يوماً أرتاح؟", "acceptable", "سؤال عملي جيد."],
          ["I still think antibiotics cure everything—give me them anyway.", "ما زلت أظن المضاد يعالج كل شيء — أعطنيه على كل حال.", "mistake", "إساءة استخدام المضادات مضرة صحياً."],
        ],
      ],
    ],
  },
  {
    id: "pharmacy_visit",
    category: "health",
    titleAr: "الصيدلية: استلام الوصفة والجرعات",
    settingAr: "التحقق من وقت الدواء مع الطعام والتعارضات",
    levelAr: "A2–B1",
    steps: [
      [
        "الصيدلي",
        "Hi! Picking up a prescription or looking for something over the counter?",
        "مرحباً! لاستلام وصفة طبية أم تبحث عن دواء دون وصفة؟",
        "قدّم الوصفة أو اسأل عن دواء آمن لأعراضك",
        "I have this prescription, and could you recommend...",
        [
          ["Hi! I'm dropping off this prescription from the clinic, and could you suggest non-drowsy allergy relief too?", "مرحباً! أحضرت هذه الوصفة من العيادة، وهل ترشح لي دواء حساسية لا يسبب النعاس أيضاً؟", "best", "واضح ومحدد تماماً."],
          ["I need medicine for sneezing.", "أحتاج دواءً للعطاس.", "acceptable", "بسيط."],
          ["Give me your strongest pill in the store.", "أعطني أقوى حبة في الصيدلية.", "mistake", "خطر دون تحديد السبب."],
        ],
      ],
      [
        "الصيدلي",
        "Here you go! Take one tablet twice a day for five days. Any questions on how to take it?",
        "تفضل! خذ حبة واحدة مرتين يومياً لمدة خمسة أيام. هل لديك أسئلة حول طريقة تناوله؟",
        "اسأل عن علاقته بالطعام، القيادة، وماذا تفعل إذا نسيت جرعة",
        "Should I take it with food, and does it cause drowsiness?",
        [
          ["Should I take it after meals so it doesn't upset my stomach, and is it safe to drive on it?", "هل آخذه بعد الأكل حتى لا يتعب المعدة، وهل القيادة آمنة معه؟", "best", "أسئلة صيدلانية ذكية تحمي صحتك."],
          ["Morning and night, right?", "صباحاً ومساءً، صحيح؟", "acceptable", "مختصر ومفيد."],
          ["I'll probably stop taking it tomorrow if I feel okay.", "غالباً سأتوقف عن أخذه غداً لو تحسنت.", "mistake", "إيقاف بعض الأدوية مبكراً يسبب انتكاسة."],
        ],
      ],
    ],
  },

  // ============================================================================
  // DAILY LIFE: BANK, APARTMENT, TELECOM & NETWORKING (4 SCENARIOS)
  // ============================================================================
  {
    id: "bank_card",
    category: "daily",
    titleAr: "البنك: إيقاف بطاقة مفقودة ومعاملة مريبة",
    settingAr: "حماية الحساب، تأكيد الهوية، وطلب بطاقة بديلة",
    levelAr: "B1",
    steps: [
      [
        "موظفة أمان البنك",
        "Fraud Protection Center, speaking with Nadia. How can I assist you?",
        "مركز حماية الاحتيال، معك نادية. كيف أساعدك؟",
        "بلّغ عن فقدان البطاقة أو وجود سحب غريب فوراً",
        "Hi Nadia, I misplaced my debit card and need to freeze it right away...",
        [
          ["Hi Nadia, I misplaced my debit card an hour ago and spotted an unfamiliar $45 charge—please freeze it immediately!", "مرحباً نادية، أضعت بطاقتي منذ ساعة ولاحظت سحباً غريباً بـ45 دولاراً — يرجى تجميدها فوراً!", "best", "بلاغ طارئ دقيق وواضح."],
          ["I lost my bank card today.", "أضعت بطاقتي البنكية اليوم.", "acceptable", "ينقصه طلب التجميد وتحديد المعاملات."],
          ["Someone stole my money, fix your terrible security!", "سرق أحدهم مالي، أصلحوا أمنكم السيئ!", "mistake", "انفعال يبطئ توثيق الإجراء."],
        ],
      ],
      [
        "موظفة أمان البنك",
        "I've frozen the card right now so nothing else can go through. Let me verify your last legitimate purchase.",
        "جمّدت البطاقة الآن فلن يمر أي سحب آخر. دعني أتحقق من آخر عملية شراء حقيقية لك.",
        "تعاون في تأكيد هويتك وآخر عملية معروفة",
        "My last genuine purchase was groceries for $28 this morning.",
        [
          ["My last legitimate transaction was $28 at Fresh Market this morning—anything after that isn't mine.", "آخر عملية حقيقية لي كانت 28 دولاراً في السوق صباح اليوم — أي شيء بعدها ليس لي.", "best", "معلومات دقيقة تساعد في استرداد المبلغ."],
          ["I bought groceries earlier today.", "اشتريت بقالة في وقت سابق اليوم.", "acceptable", "صحيح، ولو ذكرت القيمة لكان أسرع."],
          ["Why are you asking me? You're the bank, look at your screen!", "لماذا تسأليني؟ أنتم البنك، انظري لشاشتك!", "mistake", "التحقق من العميل ضروري لفتح نزاع الاسترداد."],
        ],
      ],
      [
        "موظفة أمان البنك",
        "Dispute filed! Your replacement card arrives in 3 business days. Need temporary access?",
        "تم رفع الاعتراض! تصل بطاقتك البديلة خلال 3 أيام عمل. هل تحتاج وصولاً مؤقتاً؟",
        "اسأل عن البطاقة الرقمية بالهاتف وتحديث الاشتراكات",
        "Can I add the virtual replacement to my phone wallet right now?",
        [
          ["Yes please—can I activate the digital card in my phone wallet today while the physical card ships?", "نعم من فضلك — هل يمكنني تفعيل البطاقة الرقمية بمحفظة الهاتف اليوم ريثما تصل البطاقة؟", "best", "حل عملي ذكي جداً."],
          ["Yes, send the replacement to my home address.", "نعم أرسلوها لعنوان بيتي.", "acceptable", "مباشر وجيد."],
          ["No, just mail me cash instead.", "لا، أرسلوا لي نقداً بالبريد بدلاً منها.", "mistake", "غير ممكن طبعاً."],
        ],
      ],
    ],
  },
  {
    id: "apartment_rent",
    category: "daily",
    titleAr: "السكن: معاينة شقة وشروط الإيجار",
    settingAr: "الاستفسار عن الفواتير، الصيانة، والضمان",
    levelAr: "B1",
    steps: [
      [
        "الوسيط العقاري",
        "Welcome! Feel free to look around the apartment. What are your initial thoughts?",
        "أهلاً! خذ راحتك في معاينة الشقة. ما انطباعك الأول؟",
        "أثنِ على الإيجابيات واسأل سؤالاً جوهرياً عن الإيجار والفواتير",
        "The natural light is great—are water and heating included in rent?",
        [
          ["The natural light and layout are lovely! Could you clarify which utilities are included in the monthly rent?", "الإضاءة الطبيعية والتوزيع جميلان! هل توضح لي أي فواتير خدمات مشمولة في الإيجار الشهري؟", "best", "أسلوب راقٍ وسؤال ذكي لتقدير التكلفة الكاملة."],
          ["Nice place. How much is the rent?", "مكان لطيف. كم الإيجار؟", "acceptable", "مباشر."],
          ["The kitchen looks tiny—you need to drop the price by 30%.", "المطبخ صغير جداً — عليك خفض السعر 30%.", "mistake", "بدء التفاوض بانتقاد حاد ينفر المالك."],
        ],
      ],
      [
        "الوسيط العقاري",
        "Water is included; electricity and internet are separate. Lease is 12 months with one month deposit.",
        "الماء مشمول؛ الكهرباء والإنترنت منفصلان. العقد 12 شهراً مع تأمين شهر واحد.",
        "اسأل عن نظام الصيانة وشروط استرداد التأمين",
        "How are urgent repairs handled, and when is the deposit returned?",
        [
          ["Fair enough. If a pipe leaks or the heater stops, how fast does building maintenance respond, and is the deposit held in escrow?", "معقول جداً. إذا تسربت أنبوبة أو تعطل السخان، ما سرعة استجابة الصيانة، وهل التأمين محفوظ بنظام موثق؟", "best", "أسئلة تحمي حقك طوال فترة الإقامة."],
          ["Okay, when could I move in?", "حسناً، متى يمكنني الانتقال؟", "acceptable", "سريع ومباشر."],
          ["I never pay security deposits—just trust me.", "أنا لا أدفع تأمينات أبداً — ثق بي فقط.", "mistake", "مرفوض في كل العقود النظامية."],
        ],
      ],
    ],
  },
  {
    id: "networking_social",
    category: "daily",
    titleAr: "التعارف المهني والاجتماعي",
    settingAr: "كسر الجليد في مؤتمر أو مقهى حي وتبادل التواصل",
    levelAr: "A2–B1",
    steps: [
      [
        "زميل جديد في الفعالية",
        "Hi! Is this seat taken? Great turnout at the workshop today, isn't it?",
        "مرحباً! هل هذا المقعد محجوز؟ حضور رائع في الورشة اليوم، أليس كذلك؟",
        "رحب به وافتح حديثاً سلساً بأسئلة مفتوحة",
        "Not at all, please join! What brought you to today's session?",
        [
          ["Not at all, go right ahead! Yes, huge energy in the room. What brings you to today's workshop?", "أبداً، تفضل بالجلوس! فعلاً طاقة رائعة في القاعة. ما الذي جاء بك لورشة اليوم؟", "best", "ترحيب دافئ وسؤال مفتوح يسهّل الحوار."],
          ["No, sit down.", "لا، اجلس.", "acceptable", "جاف قليلاً ولا يبني حواراً."],
          ["I'm saving all three seats next to me for nobody, sorry.", "أحجز كل المقاعد الثلاثة بجانبي، آسف.", "mistake", "يغلق باب التعارف تماماً."],
        ],
      ],
      [
        "زميل جديد في الفعالية",
        "I work in logistics software—curious about the AI automation panel. What about you?",
        "أعمل في برمجيات اللوجستيات — فضولي حول جلسة الأتمتة. وماذا عنك؟",
        "شارك مجال عملك بجملة بسيطة وداعمة للنقاش",
        "I'm in..., and I'd love to stay connected after the talk!",
        [
          ["Nice! I'm in supply-chain analytics, so we actually overlap a lot. Let's grab coffee at the break or connect on LinkedIn!", "جميل! أعمل في تحليلات سلاسل الإمداد، فنحن نتقاطع كثيراً. لنشرب قهوة بالاستراحة أو نتواصل على لينكدإن!", "best", "ربط ذكي للاهتمام المشترك ودعوة سلسة للتواصل."],
          ["I work in marketing.", "أعمل في التسويق.", "acceptable", "مقتضب جداً؛ زد سؤالاً أو جملة لتطويل الحوار."],
          ["I don't talk about work at events.", "لا أتحدث عن العمل في الفعاليات.", "mistake", "مناقض لهدف الفعالية المهنية!"],
        ],
      ],
    ],
  },
];

export const ROLEPLAY_SCENARIOS: RoleplayScenario[] = RAW_SCENARIOS.map((sc) => ({
  id: sc.id,
  category: sc.category,
  titleAr: sc.titleAr,
  settingAr: sc.settingAr,
  levelAr: sc.levelAr,
  isInterview: sc.isInterview,
  steps: sc.steps.map((st, sIdx) => ({
    partnerRoleAr: st[0],
    partnerLine: st[1],
    partnerAr: st[2],
    userPromptAr: st[3],
    hintAr: st[4],
    choices: st[5].map((c, cIdx) => ({
      id: `${sc.id}_s${sIdx}_c${cIdx}`,
      text: c[0],
      ar: c[1],
      quality: c[2],
      feedbackAr: c[3],
    })),
  })),
}));

export function getRoleplayScenarioById(id: string): RoleplayScenario | null {
  return ROLEPLAY_SCENARIOS.find((s) => s.id === id) ?? null;
}
