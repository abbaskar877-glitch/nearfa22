import type { IeltsVocabItem } from "./types";

/**
 * Extended IELTS Band 7.0–9.0 Lexis, Writing Task 1/2 Grammar & Cohesion,
 * Band 9 Sentence Architecture, and Authentic Section 1–4 Listening Trap Scenarios
 * sourced from Cambridge IELTS exam patterns, British Council Academic Word Lists,
 * and examiner-approved Band 9 Speaking & Writing benchmarks.
 */

export const IELTS_EXTRA_VOCAB_POOL: Omit<IeltsVocabItem, "id">[] = [
  {
    term: "plummet precipitously",
    partOfSpeech: "collocation",
    ipa: "/ˈplʌm.ɪt prɪˈsɪp.ɪ.təs.li/",
    arabic: "يهوي بحدّة وبشكل مفاجئ",
    basicWord: "drop very fast",
    band9Upgrade: "plummet precipitously / nose-dive sharply",
    collocation: "subscriptions plummeted precipitously",
    contextSentence: "Print newspaper circulation plummeted precipitously between 2008 and 2020 across industrialised markets.",
    examTip: "Essential Writing Task 1 dynamic trend collocation—never use 'plummet' for slow declines.",
  },
  {
    term: "plateau",
    partOfSpeech: "verb / noun",
    ipa: "/ˈplæt.əʊ/",
    arabic: "يستقر عند مستوى ثابت بعد ارتفاع أو هبوط",
    basicWord: "stay the same",
    band9Upgrade: "plateau / level off / stabilise",
    collocation: "plateaued at roughly 42%",
    contextSentence: "Following rapid early adoption, electric-scooter ridership plateaued during winter months.",
    examTip: "Always specify the approximate figure or timeframe after 'plateaued at'.",
  },
  {
    term: "notwithstanding",
    partOfSpeech: "preposition / adverb",
    ipa: "/ˌnɒt.wɪðˈstæn.dɪŋ/",
    arabic: "على الرغم من / بغضّ النظر عن",
    basicWord: "despite / even with",
    band9Upgrade: "notwithstanding / albeit / in spite of",
    collocation: "notwithstanding formidable fiscal hurdles",
    contextSentence: "Notwithstanding substantial upfront subsidies, rural broadband adoption lagged urban averages.",
    examTip: "Band 9 cohesive device for formal concession in Task 2 body paragraphs.",
  },
  {
    term: "due diligence",
    partOfSpeech: "collocation",
    ipa: "/ˌdjuː ˈdɪl.ɪ.dʒəns/",
    arabic: "الفحص التدقيقي النافي للجهالة قبل التعاقد",
    basicWord: "careful background checking",
    band9Upgrade: "thorough commercial due diligence",
    collocation: "conduct supplier due diligence",
    contextSentence: "Procurement boards must complete thorough due diligence before awarding multi-year utility contracts.",
    examTip: "Executive and legal phrase prized in IELTS Workplace, Economics, and GT contexts.",
  },
  {
    term: "nominalisation",
    partOfSpeech: "noun",
    ipa: "/ˌnɒm.ɪ.nəl.aɪˈzeɪ.ʃən/",
    arabic: "الاسميّة الأكاديمية (تحويل الأفعال لأسماء مجردة)",
    basicWord: "noun phrasing",
    band9Upgrade: "concise academic nominalisation",
    collocation: "achieve higher lexical density via nominalisation",
    contextSentence: "Transforming 'companies polluted rivers' into 'industrial effluent contamination' raises Writing Task 2 register immediately.",
    examTip: "Band 8+ essays condense whole clauses into compact noun phrases.",
  },
  {
    term: "redeployment",
    partOfSpeech: "noun",
    ipa: "/ˌriː.dɪˈplɔɪ.mənt/",
    arabic: "إعادة توزيع الموظفين داخلياً بدل الاستغناء",
    basicWord: "moving staff to new jobs",
    band9Upgrade: "structured internal redeployment",
    collocation: "facilitate timely workforce redeployment",
    contextSentence: "AI transition charters encourage internal redeployment rather than sudden structural layoffs.",
    examTip: "Crucial term for workplace automation and labour-adaptation essays.",
  },
  {
    term: "inextricably linked",
    partOfSpeech: "collocation",
    ipa: "/ˌɪn.ɪkˈstrɪk.ə.bli lɪŋkt/",
    arabic: "مرتبط ارتباطاً وثيقاً لا ينفصم",
    basicWord: "closely connected",
    band9Upgrade: "inextricably linked / intertwined",
    collocation: "inextricably linked to macroeconomic stability",
    contextSentence: "Household energy security is inextricably linked to regional grid modernisation.",
    examTip: "Strong opener for Writing Task 2 introductions showing complex causality.",
  },
  {
    term: "double-edged sword",
    partOfSpeech: "idiom",
    ipa: "/ˌdʌb.əl.edʒd ˈsɔːd/",
    arabic: "سلاح ذو حدّين",
    basicWord: "good and bad",
    band9Upgrade: "a classic double-edged sword",
    collocation: "prove to be a double-edged sword",
    contextSentence: "Automation acts as a double-edged sword, elevating output while displacing mid-tier clerical work.",
    examTip: "Natural for Speaking Part 3 balance—avoid overusing in strictly formal Task 2.",
  },
  {
    term: "caveat",
    partOfSpeech: "noun",
    ipa: "/ˈkæv.i.æt/",
    arabic: "تحفّظ / شرط احترازي",
    basicWord: "warning / limit",
    band9Upgrade: "an essential caveat / qualification",
    collocation: "with one crucial caveat",
    contextSentence: "Cross-national literacy comparisons yield valuable insights, albeit with one methodological caveat.",
    examTip: "Signals critical thinking in Reading comprehension and balanced conclusions.",
  },
  {
    term: "deliverable",
    partOfSpeech: "noun",
    ipa: "/dɪˈlɪv.ər.ə.bəl/",
    arabic: "مُخرج عمل تعاقدي قابل للتسليم والقياس",
    basicWord: "finished task",
    band9Upgrade: "verifiable contractual deliverable",
    collocation: "meet phased quarterly deliverables",
    contextSentence: "Remote consultancy contracts anchor milestone payments strictly in verifiable deliverables.",
    examTip: "Authentic project-management noun valued across career IELTS discussions.",
  },
  {
    term: "bottleneck",
    partOfSpeech: "noun",
    ipa: "/ˈbɒt.əl.nek/",
    arabic: "اختناق تشغيلي يبطئ سلسلة العمل",
    basicWord: "slow part of a process",
    band9Upgrade: "acute administrative bottleneck",
    collocation: "eliminate customs clearance bottlenecks",
    contextSentence: "Outdated port verification created an acute trade bottleneck throughout third-quarter shipping.",
    examTip: "Graphic yet wholly formal metaphor in economics and operational reports.",
  },
  {
    term: "regulatory compliance",
    partOfSpeech: "collocation",
    ipa: "/ˈreɡ.jʊ.lə.tər.i kəmˈplaɪ.əns/",
    arabic: "الامتثال التنظيمي والقانوني للمعايير",
    basicWord: "following official rules",
    band9Upgrade: "stringent regulatory compliance",
    collocation: "audit supplier regulatory compliance",
    contextSentence: "Automated safety ledgers lower regulatory compliance overheads for small manufacturers.",
    examTip: "Pair naturally with audits, disclosures, standards, or enforcement.",
  },
  {
    term: "anecdotal",
    partOfSpeech: "adjective",
    ipa: "/ˌæn.ɪkˈdəʊ.təl/",
    arabic: "قصصي / غير مبني على إحصاء علمي",
    basicWord: "based on stories",
    band9Upgrade: "merely anecdotal rather than empirical",
    collocation: "dismiss purely anecdotal claims",
    contextSentence: "Policy design should rely on longitudinal metrics rather than anecdotal media coverage.",
    examTip: "IELTS Reading & Listening love contrasting 'anecdotal' against 'empirical'.",
  },
  {
    term: "grievance",
    partOfSpeech: "noun",
    ipa: "/ˈɡriː.vəns/",
    arabic: "تظلّم رسمي أو شكوى عمل موثّقة",
    basicWord: "formal work complaint",
    band9Upgrade: "impartial workplace grievance mechanism",
    collocation: "adjudicate a formal staff grievance",
    contextSentence: "Transparent grievance channels resolve overtime disputes early before eroding team morale.",
    examTip: "Exact HR term distinguishing internal staff complaints from customer feedback.",
  },
  {
    term: "predicated on",
    partOfSpeech: "adjective phrase",
    ipa: "/ˈpred.ɪ.keɪ.tɪd ɒn/",
    arabic: "مبنيّ على / قائم على افتراض",
    basicWord: "based on",
    band9Upgrade: "predicated on the premise that",
    collocation: "predicated on flawed behavioural assumptions",
    contextSentence: "Early smart-city blueprints were predicated on unrealistic assumptions about commuter preferences.",
    examTip: "Band 9 alternative to 'based on' in Task 2 critical analysis.",
  },
  {
    term: "whistleblower",
    partOfSpeech: "noun",
    ipa: "/ˈwɪs.əlˌbləʊ.ər/",
    arabic: "مُبلّغ محميّ قانوناً عن المخالفات المؤسسية",
    basicWord: "worker reporting wrongdoing",
    band9Upgrade: "statutory whistleblower safeguards",
    collocation: "shield internal whistleblowers from retaliation",
    contextSentence: "Independent whistleblower hotlines deter accounting malpractice inside public contractors.",
    examTip: "High-yield term in corporate ethics, journalism, and governance texts.",
  },
  {
    term: "panacea",
    partOfSpeech: "noun",
    ipa: "/ˌpæn.əˈsiː.ə/",
    arabic: "حل سحري لكل المشاكل",
    basicWord: "perfect solution",
    band9Upgrade: "hardly a silver-bullet panacea",
    collocation: "no single policy serves as a panacea",
    contextSentence: "While tuition-free access widens entry, it is no panacea for structural labour mismatches.",
    examTip: "Always used critically in negative/hedged form ('is no panacea').",
  },
  {
    term: "probationary",
    partOfSpeech: "adjective",
    ipa: "/prəˈbeɪ.ʃən.ər.i/",
    arabic: "تجريبي (فترة اختبار كفاءة الموظف)",
    basicWord: "trial period at work",
    band9Upgrade: "structured probationary evaluation",
    collocation: "conclude a six-month probationary review",
    contextSentence: "Mentored probationary periods give graduates clear milestones before permanent tenure confirmation.",
    examTip: "Essential for understanding employment contracts in both General and Academic IELTS.",
  },
  {
    term: "non-disclosure",
    partOfSpeech: "noun / adjective",
    ipa: "/ˌnɒn.dɪsˈkləʊ.ʒər/",
    arabic: "حفظ السرية وعدم إفشاء الأسرار المهنية",
    basicWord: "keeping work secrets",
    band9Upgrade: "balanced non-disclosure covenant",
    collocation: "enforce targeted non-disclosure provisions",
    contextSentence: "Legislators warn that sweeping non-disclosure agreements should never mask unlawful workplace conduct.",
    examTip: "Sharpen discussions on corporate transparency and R&D protection.",
  },
  {
    term: "catalyst",
    partOfSpeech: "noun",
    ipa: "/ˈkæt.əl.ɪst/",
    arabic: "محفّز / عامل مسرّع للتغيير",
    basicWord: "cause of fast change",
    band9Upgrade: "act as a transformative catalyst",
    collocation: "serve as a catalyst for urban renewal",
    contextSentence: "High-speed rail interconnectivity often acts as a catalyst for regional investment.",
    examTip: "Common Listening paraphrase for 'accelerated major transformation'.",
  },
  {
    term: "marginalise",
    partOfSpeech: "verb",
    ipa: "/ˈmɑː.dʒɪ.nəl.aɪz/",
    arabic: "يُهمّش / يُقصي عن الهامش",
    basicWord: "push aside / ignore",
    band9Upgrade: "inadvertently marginalise vulnerable groups",
    collocation: "avoid marginalising minority dialects",
    contextSentence: "Cashless transit gates risk marginalising unbanked residents unless voucher kiosks remain open.",
    examTip: "Strong sociological verb for Task 2 fairness essays.",
  },
  {
    term: "prohibitive",
    partOfSpeech: "adjective",
    ipa: "/prəˈhɪb.ɪ.tɪv/",
    arabic: "باهظ ومُعجِز (يمنع الاقتناء أو التنفيذ)",
    basicWord: "too expensive",
    band9Upgrade: "fiscally prohibitive",
    collocation: "prohibitive upfront capital expenditure",
    contextSentence: "Prohibitive battery replacement fees initially deterred municipal bus operators.",
    examTip: "Almost always collocates with costs, prices, barriers, or tariffs.",
  },
  {
    term: "subcontractor",
    partOfSpeech: "noun",
    ipa: "/ˌsʌb.kənˈtræk.tər/",
    arabic: "مقاول فرعي من الباطن",
    basicWord: "hired helper company",
    band9Upgrade: "vetted specialist subcontractor",
    collocation: "audit downstream subcontractors",
    contextSentence: "Complex infrastructure tenders hold primary builders liable for subcontractor safety compliance.",
    examTip: "Frequent in construction, logistics, and labour-standards reading sections.",
  },
  {
    term: "requisition",
    partOfSpeech: "noun",
    ipa: "/ˌrek.wɪˈzɪʃ.ən/",
    arabic: "طلب شراء أو اعتماد ميزانية رسمي",
    basicWord: "official order form",
    band9Upgrade: "authorised capital requisition",
    collocation: "approve departmental equipment requisitions",
    contextSentence: "Digital purchasing platforms prevent unauthorised departmental requisitions from bypassing budget ceilings.",
    examTip: "Genuine corporate administration term replacing 'buying form'.",
  },
  {
    term: "retainer",
    partOfSpeech: "noun",
    ipa: "/rɪˈteɪ.nər/",
    arabic: "أتعاب استشارية ثابتة لضمان التفرغ",
    basicWord: "regular ongoing fee",
    band9Upgrade: "annual legal retainer arrangement",
    collocation: "maintain external counsel on a retainer",
    contextSentence: "Mid-sized exporters keep trade compliance specialists on a quarterly retainer to vet tariffs.",
    examTip: "Distinguish fixed retainer agreements from one-off hourly billing.",
  },
  {
    term: "escalation",
    partOfSpeech: "noun",
    ipa: "/ˌes.kəˈleɪ.ʃən/",
    arabic: "تصعيد إداري منضبط لحل المشكلات الحرجة",
    basicWord: "passing issue to boss",
    band9Upgrade: "tiered operational escalation",
    collocation: "follow a structured escalation matrix",
    contextSentence: "Clear escalation thresholds ensure unresolved billing disputes reach senior arbiters within days.",
    examTip: "Useful across corporate operations, cybersecurity, and customer recovery.",
  },
  {
    term: "liaise",
    partOfSpeech: "verb",
    ipa: "/liˈeɪz/",
    arabic: "ينسّق ويتواصل مهنياً بين الأطراف",
    basicWord: "work and talk together",
    band9Upgrade: "liaise seamlessly across departments",
    collocation: "liaise directly with customs officials",
    contextSentence: "Dedicated coordinators liaise between laboratory analysts and municipal health inspectors weekly.",
    examTip: "Always takes 'with' (or 'between A and B')—never 'liaise someone'.",
  },
  {
    term: "reimburse",
    partOfSpeech: "verb",
    ipa: "/ˌriː.ɪmˈbɜːs/",
    arabic: "يعوّض موظفاً أو عميلاً عن نفقات موثّقة",
    basicWord: "pay money back",
    band9Upgrade: "reimburse verified relocation expenditure",
    collocation: "reimburse accredited training fees",
    contextSentence: "Employers who reimburse continuous vocational tuition consistently report stronger retention.",
    examTip: "Pattern: reimburse [person] for [expense] OR reimburse [approved cost].",
  },
  {
    term: "stifle",
    partOfSpeech: "verb",
    ipa: "/ˈstaɪ.fəl/",
    arabic: "يخنق / يكبح التطوّر",
    basicWord: "stop / hold back",
    band9Upgrade: "stifle grass-roots innovation",
    collocation: "stifle entrepreneurial experimentation",
    contextSentence: "Overlapping licensing hurdles frequently stifle small clean-tech entrants.",
    examTip: "Classic collocation: 'stifle innovation / creativity / dissent'.",
  },
  {
    term: "fluctuate erratically",
    partOfSpeech: "collocation",
    ipa: "/ˈflʌk.tʃu.eɪt ɪˈræt.ɪk.li/",
    arabic: "يتذبذب بشكل متقلّب غير منتظم",
    basicWord: "go up and down wildly",
    band9Upgrade: "fluctuate erratically / oscillate sharply",
    collocation: "wholesale spot prices fluctuated erratically",
    contextSentence: "Between April and October, shipping container rates fluctuated erratically due to port delays.",
    examTip: "Task 1 gold standard for jagged line-graph patterns.",
  },
  {
    term: "surpass",
    partOfSpeech: "verb",
    ipa: "/səˈpɑːs/",
    arabic: "يتجاوز / يتفوّق على",
    basicWord: "go above / beat",
    band9Upgrade: "comfortably surpass / eclipse",
    collocation: "surpass projected benchmarks",
    contextSentence: "By 2023, solar installations comfortably surpassed coal capacity across three grids.",
    examTip: "Sharper Task 1 comparison verb than 'became bigger than'.",
  },
  {
    term: "headcount",
    partOfSpeech: "noun",
    ipa: "/ˈhed.kaʊnt/",
    arabic: "إجمالي عدد العاملين الفعلي",
    basicWord: "number of staff",
    band9Upgrade: "sustainable permanent headcount",
    collocation: "stabilise operational headcount",
    contextSentence: "Rather than expanding fixed headcount rashly, clinics cross-trained existing administrative staff.",
    examTip: "Compact corporate noun ideal for labour-economics Reading and Task 1 tables.",
  },
  {
    term: "appraisal",
    partOfSpeech: "noun",
    ipa: "/əˈpreɪ.zəl/",
    arabic: "تقييم أداء مهني أو تثمين مؤسسي",
    basicWord: "work check / review",
    band9Upgrade: "objective competency appraisal",
    collocation: "conduct bi-annual staff appraisals",
    contextSentence: "Transparent appraisal metrics reduce perceptions of managerial favouritism during promotions.",
    examTip: "Broader and higher-register than 'job review'.",
  },
  {
    term: "marginal",
    partOfSpeech: "adjective",
    ipa: "/ˈmɑː.dʒɪ.nəl/",
    arabic: "طفيف / هامشي",
    basicWord: "very small",
    band9Upgrade: "only marginal improvement",
    collocation: "yield a marginal 2% uptick",
    contextSentence: "Consumer satisfaction saw only marginal growth despite substantial promotional discounts.",
    examTip: "Task 1 precision contrast: 'marginal' (~1–3%) vs 'pronounced' (>20%).",
  },
  {
    term: "pronounced",
    partOfSpeech: "adjective",
    ipa: "/prəˈnaʊnst/",
    arabic: "ملحوظ بشدة / واضح البروز",
    basicWord: "very noticeable",
    band9Upgrade: "a pronounced disparity",
    collocation: "exhibit a pronounced seasonal contrast",
    contextSentence: "The table reveals a pronounced disparity between rural and metropolitan clinic funding.",
    examTip: "Elevated academic adjective for clear Task 1 contrasts.",
  },
  {
    term: "disparity",
    partOfSpeech: "noun",
    ipa: "/dɪˈspær.ə.ti/",
    arabic: "تفاوت صارخ / عدم تكافؤ",
    basicWord: "unfair difference",
    band9Upgrade: "widening structural disparity",
    collocation: "narrow the socioeconomic disparity",
    contextSentence: "Targeted early-childhood grants help narrow the reading disparity before secondary school.",
    examTip: "Pair with 'wide', 'stark', 'glaring', or 'narrow the ~'.",
  },
  {
    term: "culminate in",
    partOfSpeech: "phrasal verb",
    ipa: "/ˈkʌl.mɪ.neɪt ɪn/",
    arabic: "يتوَّج بـ / ينتهي بذروة",
    basicWord: "end with",
    band9Upgrade: "culminate in a binding accord",
    collocation: "culminate in systemic reform",
    contextSentence: "Years of grassroots campaigning culminated in comprehensive municipal bike-lane legislation.",
    examTip: "Useful for Reading chronological summaries & Speaking Part 2 storytelling.",
  },
  {
    term: "stem from",
    partOfSpeech: "phrasal verb",
    ipa: "/stem frɒm/",
    arabic: "ينبع من / يرجع أصله إلى",
    basicWord: "come from",
    band9Upgrade: "stem fundamentally from",
    collocation: "stem from fragmented oversight",
    contextSentence: "Repeated budget overruns frequently stem from ambiguous initial procurement contracts.",
    examTip: "Clean causal verb that adds natural Band 8 fluency.",
  },
  {
    term: "hinge upon",
    partOfSpeech: "phrasal verb",
    ipa: "/hɪndʒ əˈpɒn/",
    arabic: "يتوقّف كلياً على",
    basicWord: "depend on",
    band9Upgrade: "hinge squarely upon",
    collocation: "success hinges upon verifiable data",
    contextSentence: "Long-term antibiotic stewardship hinges upon disciplined veterinary regulation worldwide.",
    examTip: "Replacing 'depends on' with 'hinges upon' boosts lexical resource immediately.",
  },
  {
    term: "exorbitant",
    partOfSpeech: "adjective",
    ipa: "/ɪɡˈzɔː.bɪ.tənt/",
    arabic: "فاحش / مبالغ فيه سعراً",
    basicWord: "way too high",
    band9Upgrade: "exorbitant compliance overheads",
    collocation: "offset exorbitant urban rents",
    contextSentence: "Exorbitant childcare fees deter many qualified parents from re-entering full-time roles.",
    examTip: "Specifically describes prices, fees, demands, or charges.",
  },
  {
    term: "scarcity",
    partOfSpeech: "noun",
    ipa: "/ˈskeə.sə.ti/",
    arabic: "نُدرة / قلّة الموارد",
    basicWord: "not enough",
    band9Upgrade: "acute freshwater scarcity",
    collocation: "alleviate seasonal resource scarcity",
    contextSentence: "Prolonged aquifer depletion has turned local water scarcity into a diplomatic priority.",
    examTip: "Key concept across agriculture, demography, and climate themes.",
  },
  {
    term: "tangible",
    partOfSpeech: "adjective",
    ipa: "/ˈtæn.dʒə.bəl/",
    arabic: "ملموس / واقعي قابل للقياس",
    basicWord: "real / clear",
    band9Upgrade: "tangible civic benefits",
    collocation: "deliver tangible measurable gains",
    contextSentence: "Sceptics rarely shift stance until pilot projects deliver tangible neighbourhood improvements.",
    examTip: "Pair naturally against 'abstract' or 'theoretical'.",
  },
  {
    term: "incentivise",
    partOfSpeech: "verb",
    ipa: "/ɪnˈsen.tɪ.vaɪz/",
    arabic: "يحفّز مادياً أو معنوياً",
    basicWord: "encourage with rewards",
    band9Upgrade: "fiscally incentivise conservation",
    collocation: "incentivise preventative care",
    contextSentence: "Graduated tax credits incentivise landlords to install high-efficiency heat pumps.",
    examTip: "Top verb for policy-solution paragraphs in Writing Task 2.",
  },
  {
    term: "disseminate",
    partOfSpeech: "verb",
    ipa: "/dɪˈsem.ɪ.neɪt/",
    arabic: "ينشر (المعرفة أو المعلومات) على نطاق واسع",
    basicWord: "spread information",
    band9Upgrade: "disseminate verified guidance",
    collocation: "disseminate peer-reviewed findings",
    contextSentence: "Open-access journals accelerate how rapidly clinical findings are disseminated globally.",
    examTip: "Applies strictly to ideas, data, research, or news—not diseases.",
  },
  {
    term: "undermine",
    partOfSpeech: "verb",
    ipa: "/ˌʌn.dəˈmaɪn/",
    arabic: "يقوّض / يُضعف تدريجياً",
    basicWord: "weaken",
    band9Upgrade: "systematically undermine",
    collocation: "undermine public confidence",
    contextSentence: "Unverified sensationalism threatens to undermine trust in investigative journalism.",
    examTip: "Crucial verb for Reading cause-and-effect and argument flaws.",
  },
  {
    term: "viable",
    partOfSpeech: "adjective",
    ipa: "/ˈvaɪ.ə.bəl/",
    arabic: "قابل للتطبيق والنجاح عملياً",
    basicWord: "workable / possible",
    band9Upgrade: "commercially viable alternative",
    collocation: "remain economically viable",
    contextSentence: "Green hydrogen only becomes commercially viable once surplus solar curtailment drops electricity prices.",
    examTip: "Frequent Listening & Reading synonym for 'workable / sustainable'.",
  },
  {
    term: "detrimental",
    partOfSpeech: "adjective",
    ipa: "/ˌdet.rɪˈmen.təl/",
    arabic: "مُضِرّ / مُلحِق بالأذى",
    basicWord: "harmful",
    band9Upgrade: "profoundly detrimental to",
    collocation: "have a detrimental bearing on",
    contextSentence: "Chronic sleep deprivation is demonstrably detrimental to prefrontal executive function.",
    examTip: "Always pairs with preposition 'to'.",
  },
  {
    term: "curb",
    partOfSpeech: "verb",
    ipa: "/kɜːb/",
    arabic: "يكبح / يحدّ من",
    basicWord: "stop / limit",
    band9Upgrade: "curb speculative excess",
    collocation: "curb particulate emissions",
    contextSentence: "Low-emission traffic zones helped curb respiratory hospital admissions within eighteen months.",
    examTip: "Short, crisp Band 8.5 verb—avoid spelling confusion with 'kerb' (pavement edge).",
  },
  {
    term: "secondment",
    partOfSpeech: "noun",
    ipa: "/sɪˈkɒnd.mənt/",
    arabic: "إعارة وظيفية مؤقتة لتبادل الخبرات",
    basicWord: "temporary job move",
    band9Upgrade: "cross-functional executive secondment",
    collocation: "undertake an international secondment",
    contextSentence: "Twelve-month departmental secondments curb bureaucratic silos across multinational civil agencies.",
    examTip: "Strong career-mobility noun for Speaking Part 2 & workplace essays.",
  },
  {
    term: "remit",
    partOfSpeech: "noun",
    ipa: "/ˈriː.mɪt/",
    arabic: "نطاق الصلاحيات والمسؤوليات الرسمية",
    basicWord: "job responsibility area",
    band9Upgrade: "statutory oversight remit",
    collocation: "fall squarely within the committee's remit",
    contextSentence: "Independent regulators require an unambiguous statutory remit to audit algorithmic hiring tools.",
    examTip: "Authentic British/Australian governance term.",
  },
  {
    term: "stakeholder alignment",
    partOfSpeech: "collocation",
    ipa: "/ˈsteɪk.həʊl.dər əˈlaɪn.mənt/",
    arabic: "توافق أصحاب المصلحة على الأولويات",
    basicWord: "all groups agreeing",
    band9Upgrade: "durable cross-sector stakeholder alignment",
    collocation: "cultivate genuine stakeholder alignment",
    contextSentence: "City transit blueprints frequently stall less from funding limits than weak stakeholder alignment.",
    examTip: "High-register policy & corporate synthesis phrase.",
  },
  {
    term: "precedent",
    partOfSpeech: "noun",
    ipa: "/ˈpres.ɪ.dənt/",
    arabic: "سابقة (قانونية أو تاريخية) يُحتذى بها",
    basicWord: "past example",
    band9Upgrade: "set an alarming legal precedent",
    collocation: "establish a binding international precedent",
    contextSentence: "Permitting unconsented biometric scraping would establish a dangerous legal precedent.",
    examTip: "Do not confuse 'precedent' (past example) with 'president'.",
  },
  {
    term: "speculative",
    partOfSpeech: "adjective",
    ipa: "/ˈspek.jə.lə.tɪv/",
    arabic: "مبني على التخمين أو المضاربة",
    basicWord: "guessing / risky",
    band9Upgrade: "purely speculative forecasts",
    collocation: "curb speculative property hoarding",
    contextSentence: "Vacancy taxes aim to deter speculative residential hoarding in tight urban markets.",
    examTip: "Used in Reading to classify author stance as cautious vs factual.",
  },
  {
    term: "compelling",
    partOfSpeech: "adjective",
    ipa: "/kəmˈpel.ɪŋ/",
    arabic: "مقنع للغاية / آسر",
    basicWord: "very strong",
    band9Upgrade: "compelling empirical grounds",
    collocation: "present a compelling case",
    contextSentence: "Clinicians presented compelling longitudinal evidence supporting early screening.",
    examTip: "Natural in both Writing and Speaking Part 2 film/book/argument reviews.",
  },
  {
    term: "workforce retention",
    partOfSpeech: "collocation",
    ipa: "/ˈwɜːk.fɔːs rɪˈten.ʃən/",
    arabic: "الاحتفاظ بالكوادر وتقليل الدوران الوظيفي",
    basicWord: "keeping workers",
    band9Upgrade: "sustainable skilled workforce retention",
    collocation: "bolster long-term workforce retention",
    contextSentence: "Mentored apprenticeships dramatically improve early-career workforce retention across engineering trades.",
    examTip: "Ideal phrasing for labour-policy essays replacing 'keeping employees'.",
  },
  {
    term: "cost containment",
    partOfSpeech: "collocation",
    ipa: "/kɒst kənˈteɪn.mənt/",
    arabic: "ضبط النفقات واحتواء تضخم التكاليف",
    basicWord: "keeping costs low",
    band9Upgrade: "disciplined structural cost containment",
    collocation: "balance quality against cost containment",
    contextSentence: "Preventive primary triage drives far stronger healthcare cost containment than emergency billing caps.",
    examTip: "Precision economics/healthcare collocation.",
  },
  {
    term: "fiduciary duty",
    partOfSpeech: "collocation",
    ipa: "/fɪˈdjuː.ʃər.i ˈdjuː.ti/",
    arabic: "الواجب الائتماني لصون أمانة المساهمين أو العملاء",
    basicWord: "money trust duty",
    band9Upgrade: "enforceable fiduciary duty",
    collocation: "breach statutory fiduciary duty",
    contextSentence: "Asset stewards owe an enforceable fiduciary duty to price long-horizon climate insolvency risks.",
    examTip: "Standout Band 9 governance & finance collocation.",
  },
  {
    term: "unanimous",
    partOfSpeech: "adjective",
    ipa: "/juːˈnæn.ɪ.məs/",
    arabic: "بالإجماع التام دون معارض",
    basicWord: "everyone agrees",
    band9Upgrade: "hardly unanimous among specialists",
    collocation: "secure unanimous ratification",
    contextSentence: "Expert opinion is rarely unanimous when forecasting thirty-year energy mixes.",
    examTip: "Watch T/F/NG traps claiming 'all experts agree' when passage says 'far from unanimous'.",
  },
  {
    term: "resonate with",
    partOfSpeech: "phrasal verb",
    ipa: "/ˈrez.ə.neɪt wɪð/",
    arabic: "يلامس قناعة / يجد صدىً لدى",
    basicWord: "feel meaningful to",
    band9Upgrade: "resonate deeply with voters",
    collocation: "resonate strongly with younger cohorts",
    contextSentence: "Pragmatic cost-of-living measures resonate far more than abstract ideological rhetoric.",
    examTip: "High-scoring Speaking Part 2 & 3 verb for films, speeches, and ideas.",
  },
  {
    term: "overhaul",
    partOfSpeech: "noun / verb",
    ipa: "/ˈəʊ.və.hɔːl/",
    arabic: "إصلاح جذري شامل وإعادة هيكلة",
    basicWord: "big fix / big change",
    band9Upgrade: "a comprehensive regulatory overhaul",
    collocation: "undertake an ambitious curriculum overhaul",
    contextSentence: "Vocational training requires a structural overhaul rather than superficial syllabus tweaks.",
    examTip: "Stronger and more specific than 'big improvement'.",
  },
];

export interface GrammarWritingDrill {
  category: "Writing Task 1" | "Writing Task 2" | "Band 9 Grammar" | "Cohesion & Hedging";
  prompt: string;
  snippet?: string;
  options: string[];
  answer: string;
  explanation: string;
}

export const IELTS_GRAMMAR_WRITING_BANK: GrammarWritingDrill[] = [
  {
    category: "Band 9 Grammar",
    prompt: "Choose the grammatically accurate Band 9 negative-inversion opener:",
    snippet: "____ did congestion drop, ____ air quality also improved markedly.",
    options: [
      "Not only / but",
      "Only not / and",
      "Never only / but",
      "Scarcely / therefore",
    ],
    answer: "Not only / but",
    explanation: "'Not only + auxiliary (did) + subject + base verb ... but (also)...' demonstrates Band 9 Grammatical Range.",
  },
  {
    category: "Writing Task 1",
    prompt: "Which phrase best describes a line graph rising from 20% to 78% before remaining flat at 78%?",
    options: [
      "Soared nearly fourfold before plateauing at just under four-fifths",
      "Went up very big and stayed straight at the same number",
      "Dropped marginally and fluctuated wildly until 78%",
      "Peaked briefly and plummeted straight to zero",
    ],
    answer: "Soared nearly fourfold before plateauing at just under four-fifths",
    explanation: "Band 9 Task 1 combines proportional comparison ('fourfold / four-fifths') with precise trend verbs ('soared', 'plateaued').",
  },
  {
    category: "Cohesion & Hedging",
    prompt: "Select the sentence that uses academic hedging appropriately for Band 8.5+ Task 2:",
    options: [
      "Remote work inevitably destroys all workplace collaboration forever.",
      "Extended remote arrangements may inadvertently erode spontaneous mentorship unless countered deliberately.",
      "Remote work is 100% bad and everybody hates working at home.",
      "Maybe working from home is sort of not good sometimes.",
    ],
    answer: "Extended remote arrangements may inadvertently erode spontaneous mentorship unless countered deliberately.",
    explanation: "Examiners penalise sweeping absolutes ('inevitably', 'all', 'everybody') and reward measured hedging ('may inadvertently ... unless').",
  },
  {
    category: "Band 9 Grammar",
    prompt: "Complete the formal conditional inversion (Band 9 structure):",
    snippet: "____ earlier, coastal flood losses would have been markedly lower.",
    options: [
      "Had municipal planners intervened",
      "If municipal planners would intervene",
      "Were municipal planners intervened",
      "Did municipal planners have intervened",
    ],
    answer: "Had municipal planners intervened",
    explanation: "'Had + subject + past participle' replaces 'If they had intervened'—a classic Band 8.5–9.0 conditional inversion.",
  },
  {
    category: "Writing Task 2",
    prompt: "Which topic sentence demonstrates nominalisation and high academic register?",
    options: [
      "First of all, people throw away too much plastic food packaging every day.",
      "A primary driver of municipal landfill saturation is excessive single-use packaging consumption.",
      "Let me tell you why throwing plastic is very bad for the earth.",
      "Everyone knows plastic waste makes cities dirty nowadays.",
    ],
    answer: "A primary driver of municipal landfill saturation is excessive single-use packaging consumption.",
    explanation: "Converting actions into noun phrases ('landfill saturation', 'packaging consumption') creates authoritative academic tone.",
  },
  {
    category: "Cohesion & Hedging",
    prompt: "Spot the punctuation/grammar rule for 'albeit' in IELTS Writing:",
    options: [
      "Urban cycling grew steadily, albeit at a modest pace.",
      "Urban cycling grew steadily, albeit it remained quite slow.",
      "Albeit urban cycling grew steadily, cars dominated.",
      "Urban cycling grew albeitly every winter.",
    ],
    answer: "Urban cycling grew steadily, albeit at a modest pace.",
    explanation: "'Albeit' introduces a non-clausal modifier (prepositional/adjectival phrase), not a full subject+verb clause.",
  },
  {
    category: "Writing Task 1",
    prompt: "In Task 1, which overview sentence avoids quoting excessive granular numbers while capturing main trends?",
    options: [
      "Overall, nuclear and solar output rose noticeably over the period, whereas coal reliance contracted steadily.",
      "In 1990 coal was 45.2%, in 1995 it was 42.1%, in 2000 it was 39.4%, and solar was 2.1%.",
      "This graph shows electricity numbers for five years in different colours.",
      "Solar grew more and coal was less in the picture.",
    ],
    answer: "Overall, nuclear and solar output rose noticeably over the period, whereas coal reliance contracted steadily.",
    explanation: "The Task 1 Overview must summarise broad directions and contrasts cleanly without listing every data point.",
  },
  {
    category: "Band 9 Grammar",
    prompt: "Select the accurate cleft-sentence structure for emphasising a root cause:",
    options: [
      "It is precisely regulatory opacity that undermines consumer confidence.",
      "What undermines consumer confidence is regulatory opacity that it is.",
      "It undermines consumer confidence is precisely regulatory opacity.",
      "That regulatory opacity undermines consumer confidence it is clear.",
    ],
    answer: "It is precisely regulatory opacity that undermines consumer confidence.",
    explanation: "'It is [focused noun phrase] that [relative clause]' spotlights key arguments cleanly.",
  },
  {
    category: "Writing Task 2",
    prompt: "Which concluding move synthesises rather than mechanically repeating the introduction?",
    options: [
      "In conclusion, although targeted taxation mitigates congestion, durable shifts ultimately depend on reliable public transit.",
      "In a nutshell, as I said before, there are pros and cons to cars and buses in modern society.",
      "All in all, traffic is bad and we must solve it right now with money.",
      "To conclude, every coin has two sides and time will tell.",
    ],
    answer: "In conclusion, although targeted taxation mitigates congestion, durable shifts ultimately depend on reliable public transit.",
    explanation: "Avoid clichés like 'in a nutshell' or 'every coin has two sides'; synthesise your thesis via concession.",
  },
  {
    category: "Band 9 Grammar",
    prompt: "Choose the sentence using a participle clause accurately (avoiding dangling modifiers):",
    options: [
      "Faced with escalating deficits, municipal councils curtailed non-essential subsidies.",
      "Faced with escalating deficits, subsidies were cut by nothing.",
      "Facing escalating deficits, the bridges quickly collapsed themselves.",
      "Having faced deficits, the tax policy decided to retire.",
    ],
    answer: "Faced with escalating deficits, municipal councils curtailed non-essential subsidies.",
    explanation: "The implied subject of 'Faced with...' MUST match the main clause subject ('municipal councils').",
  },
  {
    category: "Writing Task 1",
    prompt: "How do you compare a future projection chart (e.g., 2035–2050) accurately in Writing Task 1?",
    options: [
      "Renewable adoption is projected to overtake fossil generation by 2040.",
      "Renewable adoption already overtook fossil generation in 2040.",
      "Renewable adoption always definitely wins by 2040.",
      "Renewable adoption might maybe probably grow in 2040.",
    ],
    answer: "Renewable adoption is projected to overtake fossil generation by 2040.",
    explanation: "Use objective projection language ('is projected to', 'is forecast to', 'is anticipated to')—never past tense for future data.",
  },
  {
    category: "Cohesion & Hedging",
    prompt: "Choose the most accurate formal replacement for 'On the other hand' when introducing a counter-view inside the same paragraph:",
    options: [
      "Conversely / That said, proponents contend that...",
      "By the way / Besides that...",
      "At the same moment in time...",
      "Opposite to this thing...",
    ],
    answer: "Conversely / That said, proponents contend that...",
    explanation: "'Conversely' or 'That said' handles nuanced counter-arguments smoothly without mechanical 'On the one hand... On the other hand' rigidity.",
  },
];

export interface BuildSentenceSpec {
  arabicMeaning: string;
  grammarPoint: string;
  tokens: string[];
}

export const IELTS_BUILD_SENTENCES: BuildSentenceSpec[] = [
  {
    arabicMeaning: "نادراً ما حققت العقوبات الأحادية الامتثال الدائم دون مراقبة مستقلة.",
    grammarPoint: "Negative Inversion (Seldom + auxiliary + subject)",
    tokens: ["Seldom", "have", "unilateral", "sanctions", "secured", "lasting", "compliance", "without", "independent", "verification."],
  },
  {
    arabicMeaning: "على الرغم من التكاليف الأولية، يعزز النقل النظيف المرونة الاقتصادية.",
    grammarPoint: "Formal Concession (Notwithstanding + noun phrase)",
    tokens: ["Notwithstanding", "prohibitive", "upfront", "costs,", "clean", "transit", "bolsters", "long-term", "urban", "resilience."],
  },
  {
    arabicMeaning: "لم يقتصر أثر الدعم على خفض الانبعاثات بل شجّع الابتكار أيضاً.",
    grammarPoint: "Correlative Inversion (Not only + did...)",
    tokens: ["Not", "only", "did", "subsidies", "curb", "emissions,", "but", "they", "also", "catalysed", "innovation."],
  },
  {
    arabicMeaning: "بشكل عام، ارتفعت مصادر الطاقة المتجددة بينما تراجع الاعتماد على الفحم.",
    grammarPoint: "Task 1 Overview Contrast (Whereas)",
    tokens: ["Overall,", "renewable", "output", "surged", "markedly,", "whereas", "coal", "reliance", "declined", "steadily."],
  },
  {
    arabicMeaning: "إن الغموض التنظيمي تحديداً هو ما يضعف ثقة المستثمرين على المدى الطويل.",
    grammarPoint: "It-Cleft Sentence for Emphasis",
    tokens: ["It", "is", "precisely", "regulatory", "opacity", "that", "erodes", "long-term", "investor", "confidence."],
  },
  {
    arabicMeaning: "لو تدخل المخططون مبكراً، لأمكن تجنب الاختناقات المرورية الحادة.",
    grammarPoint: "Third Conditional Inversion (Had + subject + V3)",
    tokens: ["Had", "planners", "intervened", "earlier,", "severe", "traffic", "bottlenecks", "could", "have", "been", "averted."],
  },
  {
    arabicMeaning: "الأمر الجوهري هو أن النجاح يعتمد كلياً على التعاون العابر للحدود.",
    grammarPoint: "Academic Nominalisation + Phrasal Verb (hinges upon)",
    tokens: ["Crucially,", "durable", "mitigation", "hinges", "squarely", "upon", "transparent", "cross-border", "data", "sharing."],
  },
  {
    arabicMeaning: "بينما توسعت الشهادات الجامعية، تباينت جاهزية الخريجين لسوق العمل.",
    grammarPoint: "Concessive Subordinator (While...)",
    tokens: ["While", "enrolment", "expanded", "sharply,", "graduate", "workplace", "readiness", "varied", "considerably", "across", "sectors."],
  },
  {
    arabicMeaning: "بمواجهة شُح المياه، تبنى المزارعون أنظمة الري الدقيق الموفّرة.",
    grammarPoint: "Past Participle Opener (Confronted with...)",
    tokens: ["Confronted", "with", "acute", "scarcity,", "agronomists", "adopted", "sensor-guided", "precision", "irrigation", "networks."],
  },
  {
    arabicMeaning: "رغم تحسن الكفاءة تدريجياً، ظلت الفجوة بين الريف والمدينة واضحة.",
    grammarPoint: "Concessive Clause with Pronoun Reference",
    tokens: ["Although", "grid", "efficiency", "improved,", "a", "pronounced", "rural-urban", "disparity", "persisted", "throughout."],
  },
  {
    arabicMeaning: "لا يُعد التوسع الرقمي حلاً سحرياً لتفاوت فرص التعليم الأساسي.",
    grammarPoint: "Critical Thesis Qualification (is no panacea)",
    tokens: ["Digital", "expansion", "alone", "serves", "as", "no", "panacea", "for", "entrenched", "educational", "inequality."],
  },
  {
    arabicMeaning: "ارتفعت التكاليف الإدارية إلى الذروة ثم استقرت لاحقاً عند ربع الميزانية.",
    grammarPoint: "Task 1 Sequence (peaked ... before plateauing)",
    tokens: ["Administrative", "overheads", "peaked", "in", "2018", "before", "plateauing", "at", "roughly", "one", "quarter."],
  },
];

export interface ListeningTrapScenario {
  title: string;
  sectionTag: string;
  script: string;
  paraphrases: Array<{ spoken: string; questionEquivalent: string }>;
  questions: Array<{
    subKind: "mcq" | "fill" | "tfng" | "paraphrase";
    prompt: string;
    options?: string[];
    answer: string;
    acceptedAnswers?: string[];
    keywordHint: string;
    trapAnalysis: string;
    paraphraseNote: string;
  }>;
}

export const IELTS_LISTENING_TRAP_SCENARIOS: ListeningTrapScenario[] = [
  {
    title: "Campus Research Archive Registration & Room Relocation",
    sectionTag: "Section 1 · Self-Correction & Numbers Trap",
    script:
      "Coordinator: Hello, Postgraduate Archive Desk, how can I help?\nStudent: Hi, I'd like to register for Friday's empirical methodology workshop. My student card shows I'm studying Urban Economics, and I heard the fee is forty-five pounds.\nCoordinator: Ah, forty-five pounds is for external corporate guests. Full-time postgraduates normally pay thirty-two pounds, though because your department co-sponsors the lab, your discounted fee is actually twenty-four pounds.\nStudent: Oh, brilliant! And is it still in Seminar Room 4B?\nCoordinator: Wait—let me check the updated timetable. Room 4B had a heating leak this morning, so we've moved all afternoon workshops to the North Annexe, Hall C. Also, don't arrive at nine thirty; registration opens at ten fifteen sharp, and you must submit your badge reference code, EX-709, before noon tomorrow.",
    paraphrases: [
      { spoken: "your discounted fee is actually twenty-four pounds", questionEquivalent: "payable cost for eligible department students" },
      { spoken: "moved all afternoon workshops to the North Annexe, Hall C", questionEquivalent: "revised venue location" },
    ],
    questions: [
      {
        subKind: "mcq",
        prompt: "How much will the student actually pay for the workshop?",
        options: ["£45", "£32", "£24", "£15"],
        answer: "£24",
        keywordHint: "discounted fee is actually twenty-four pounds",
        trapAnalysis: "Classic IELTS triple-number distractor: £45 (external), £32 (standard postgrad), corrected finally to £24 (department co-sponsored).",
        paraphraseNote: "Always wait until the speaker finishes qualifying numbers before locking your choice.",
      },
      {
        subKind: "fill",
        prompt: "The relocated workshop will take place in the North Annexe, Hall ____.",
        answer: "C",
        acceptedAnswers: ["C", "Hall C"],
        keywordHint: "heating leak / moved ... to the North Annexe, Hall",
        trapAnalysis: "Room 4B is the original (cancelled) venue trap—listen for 'Wait—let me check' correction markers.",
        paraphraseNote: "Self-correction cue: 'moved all afternoon workshops to...'",
      },
      {
        subKind: "tfng",
        prompt: "Participants should arrive at 9:30 to complete registration on time.",
        options: ["TRUE", "FALSE", "NOT GIVEN"],
        answer: "FALSE",
        keywordHint: "don't arrive at nine thirty; registration opens at ten fifteen",
        trapAnalysis: "Speaker explicitly negates 9:30 and replaces it with 10:15.",
        paraphraseNote: "Direct negation trap.",
      },
      {
        subKind: "fill",
        prompt: "Quote the required badge reference code before noon tomorrow: ____.",
        answer: "EX-709",
        acceptedAnswers: ["EX-709", "EX709", "ex-709"],
        keywordHint: "badge reference code",
        trapAnalysis: "Alphanumeric codes require exact letter+digit transcription without guessing.",
        paraphraseNote: "Verbatim alphanumeric detail.",
      },
    ],
  },
  {
    title: "Coastal Wetland Restoration — Guided Volunteer Briefing",
    sectionTag: "Section 2 · Map Orientation & Condition Traps",
    script:
      "Guide: Welcome everyone to the Saltmarsh Reserve briefing. Before we walk out toward the viewing boardwalk, let's clarify today's sequence. Opposite the main visitor reception—where we're standing right now—you'll notice two pathways. The western gravel trail used to lead directly to the bird sanctuary, yet heavy tides eroded its timber bridge last Tuesday. Therefore, keep right along the eastern boardwalk instead; it skirts past the salinity monitoring station and finishes at the mangrove nursery.\n\nA quick reminder on equipment: waterproof boots are provided free at the shed, though binoculars carry a refundable ten-pound deposit. Finally, please refrain from recording acoustic wildlife sensors near Zone Three—they aren't off-limits for safety reasons, as some visitors assume, but because radio interference skews our telemetry data.",
    paraphrases: [
      { spoken: "eroded its timber bridge last Tuesday ... keep right along the eastern boardwalk", questionEquivalent: "the currently accessible route" },
      { spoken: "not for safety reasons ... but because radio interference skews our telemetry", questionEquivalent: "actual reason recording is restricted" },
    ],
    questions: [
      {
        subKind: "mcq",
        prompt: "Which route should volunteers take today to reach the mangrove nursery?",
        options: [
          "The western gravel trail",
          "The eastern boardwalk past the salinity station",
          "The closed timber footbridge",
          "Behind the main visitor reception car park",
        ],
        answer: "The eastern boardwalk past the salinity station",
        keywordHint: "keep right along the eastern boardwalk instead",
        trapAnalysis: "The western gravel trail is mentioned first as a past route before being ruled out by bridge erosion.",
        paraphraseNote: "'Instead' pivots the listener from distractor to real instruction.",
      },
      {
        subKind: "mcq",
        prompt: "Why are electronic recording devices prohibited near Zone Three?",
        options: [
          "To protect volunteers from deep-water hazards",
          "To prevent signal interference with acoustic telemetry",
          "Because visitors must pay an extra fee first",
          "To save battery reserves inside the visitor shed",
        ],
        answer: "To prevent signal interference with acoustic telemetry",
        keywordHint: "aren't off-limits for safety reasons ... radio interference skews telemetry",
        trapAnalysis: "Safety hazard is explicitly raised and rejected ('not because X, but because Y').",
        paraphraseNote: "Contrastive negation structure.",
      },
      {
        subKind: "fill",
        prompt: "Borrowing binoculars requires a refundable ____-pound deposit.",
        answer: "10",
        acceptedAnswers: ["10", "ten"],
        keywordHint: "waterproof boots free / binoculars ... deposit",
        trapAnalysis: "Do not answer 'free'—that applies to waterproof boots, not binoculars.",
        paraphraseNote: "Item-attribute pairing trap.",
      },
      {
        subKind: "tfng",
        prompt: "Waterproof boots must be purchased by each volunteer prior to arrival.",
        options: ["TRUE", "FALSE", "NOT GIVEN"],
        answer: "FALSE",
        keywordHint: "waterproof boots are provided free at the shed",
        trapAnalysis: "Directly contradicts 'provided free at the shed'.",
        paraphraseNote: "Cost polarity flip.",
      },
    ],
  },
  {
    title: "University Research Tutorial: Two-Student Agreement & Shift of Opinion",
    sectionTag: "Section 3 · Multi-Speaker Attitude & Agreement",
    script:
      "Tutor: So Maya and Tariq, how is your pilot survey on urban noise distraction progressing?\nMaya: Well, initially I assumed traffic hum would prove the sharpest culprit behind reading errors. Yet once we cleaned the dataset, intermittent notification alerts disrupted recall nearly twice as much!\nTariq: Actually, I was sceptical of Maya's hypothesis at first—I thought office chatter would outrank digital alerts. Seeing the clean error curves, though, I have to concede she's spot-on.\nTutor: Good discipline letting the numbers overrule intuition. What about your sample size—are sixty participants sufficient before the symposium?\nMaya: Tariq wanted to expand immediately to two hundred, didn't you?\nTariq: I did, yes, though after estimating transcription hours, running eighty carefully matched participants is far more realistic before the April deadline.",
    paraphrases: [
      { spoken: "I have to concede she's spot-on", questionEquivalent: "both students eventually agree" },
      { spoken: "running eighty carefully matched participants is far more realistic", questionEquivalent: "agreed revised sample target" },
    ],
    questions: [
      {
        subKind: "mcq",
        prompt: "Which factor do both Maya and Tariq now agree caused the greatest recall disruption?",
        options: [
          "Steady background traffic hum",
          "Intermittent digital notification alerts",
          "Quiet library ventilation noise",
          "Casual hallway laughter only",
        ],
        answer: "Intermittent digital notification alerts",
        keywordHint: "concede she's spot-on / intermittent alerts disrupted recall twice as much",
        trapAnalysis: "Traffic hum (Maya's initial guess) and office chatter (Tariq's initial guess) are classic outdated-opinion distractors.",
        paraphraseNote: "In Section 3, track FINAL agreement after concessions ('concede', 'spot-on').",
      },
      {
        subKind: "fill",
        prompt: "The students agree to aim for a realistic sample of ____ matched participants.",
        answer: "80",
        acceptedAnswers: ["80", "eighty"],
        keywordHint: "60 sufficient / 200 expand / 80 realistic",
        trapAnalysis: "Reject 60 (tutor's prompt) and 200 (Tariq's abandoned wish); choose the final compromise (80).",
        paraphraseNote: "Negotiated compromise figure.",
      },
      {
        subKind: "tfng",
        prompt: "Tariq immediately agreed with Maya's findings before looking at any data curves.",
        options: ["TRUE", "FALSE", "NOT GIVEN"],
        answer: "FALSE",
        keywordHint: "I was sceptical of Maya's hypothesis at first",
        trapAnalysis: "'immediately' contradicts 'sceptical at first'.",
        paraphraseNote: "Temporal/attitude contrast.",
      },
      {
        subKind: "paraphrase",
        prompt: "What does the tutor mean by 'letting the numbers overrule intuition'?",
        options: [
          "Allowing empirical metrics to correct initial personal guesses",
          "Deleting surprising outliers without checking",
          "Ignoring participant complaints during testing",
          "Postponing the symposium indefinitely",
        ],
        answer: "Allowing empirical metrics to correct initial personal guesses",
        keywordHint: "cleaned dataset / overrule intuition",
        trapAnalysis: "Tests idiomatic academic paraphrasing common in Section 3 Band 8.5–9.0.",
        paraphraseNote: "Intuition = initial personal guess; numbers = empirical metrics.",
      },
    ],
  },
];

export interface Task1VisualDrillSpec {
  id: string;
  visualKind: "line" | "bar" | "process" | "map";
  visualTitle: string;
  visualSubtitle: string;
  chartSeries?: Array<{ label: string; a: number; b?: number; aName?: string; bName?: string }>;
  steps?: string[];
  mapCompare?: { before: string[]; after: string[] };
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

export const IELTS_TASK1_VISUAL_DRILLS: Task1VisualDrillSpec[] = [
  {
    id: "t1-line-energy",
    visualKind: "line",
    visualTitle: "Electricity Generation Share (%) — Northland Grid",
    visualSubtitle: "Solar vs Coal share (2005–2025)",
    chartSeries: [
      { label: "2005", a: 6, b: 68, aName: "Solar %", bName: "Coal %" },
      { label: "2010", a: 14, b: 58, aName: "Solar %", bName: "Coal %" },
      { label: "2015", a: 27, b: 44, aName: "Solar %", bName: "Coal %" },
      { label: "2020", a: 41, b: 29, aName: "Solar %", bName: "Coal %" },
      { label: "2025", a: 54, b: 16, aName: "Solar %", bName: "Coal %" },
    ],
    prompt: "Which Band 9 Overview sentence accurately synthesises the 2005–2025 trend without listing every number?",
    options: [
      "Overall, solar generation expanded roughly ninefold to surpass coal decisively, whereas coal reliance declined steadily throughout.",
      "In 2005 solar was 6% and coal was 68%, in 2010 solar was 14% and coal was 58%, and in 2025 solar reached 54%.",
      "Coal remained higher than solar across every single year until 2025.",
      "Both coal and solar output fluctuated wildly with no visible intersection.",
    ],
    answer:
      "Overall, solar generation expanded roughly ninefold to surpass coal decisively, whereas coal reliance declined steadily throughout.",
    explanation:
      "Band 9 Task 1 Overviews highlight direction, crossover point, and magnitude ('ninefold' from 6% to 54%) without mechanical data dumping.",
  },
  {
    id: "t1-bar-transit",
    visualKind: "bar",
    visualTitle: "Commuter Mode Share (%) — Metro Core vs Suburbs",
    visualSubtitle: "Rail Transit vs Private Car Trips",
    chartSeries: [
      { label: "Metro Core", a: 64, b: 18, aName: "Rail", bName: "Car" },
      { label: "Inner Ring", a: 48, b: 36, aName: "Rail", bName: "Car" },
      { label: "Outer Suburb", a: 22, b: 67, aName: "Rail", bName: "Car" },
    ],
    prompt: "Select the sharpest Band 9 comparative data sentence linking Metro Core and Outer Suburbs:",
    options: [
      "While rail accounted for nearly two-thirds of Metro Core journeys, private cars dominated the Outer Suburbs at slightly over two-thirds.",
      "In Metro Core rail is 64 and car is 18 and in Inner Ring rail is 48 and in Outer Suburb car is 67.",
      "Suburban commuters preferred walking to using private automobiles.",
      "Rail and private vehicle shares were broadly identical across all three zones.",
    ],
    answer:
      "While rail accounted for nearly two-thirds of Metro Core journeys, private cars dominated the Outer Suburbs at slightly over two-thirds.",
    explanation:
      "Turning percentages (64%, 67%) into proportional fractions ('nearly two-thirds', 'slightly over two-thirds') inside a 'While' contrast lifts Lexical Resource to Band 9.",
  },
  {
    id: "t1-process-glass",
    visualKind: "process",
    visualTitle: "Closed-Loop Glass Bottle Recycling Cycle",
    visualSubtitle: "Five-stage industrial process diagram",
    steps: [
      "1. Kerbside collection & colour sorting",
      "2. High-pressure washing & crushing into cullet",
      "3. Furnace melting at 1,500 °C",
      "4. Compressed-air moulding into new bottles",
      "5. Quality laser inspection & retail dispatch",
    ],
    prompt: "Which Band 9 passive sequence sentence accurately introduces Stages 2–4?",
    options: [
      "Once the sorted glass has been sterilised and crushed into cullet, it is fed into a 1,500 °C furnace before being moulded under compressed air.",
      "First workers wash glass and put it in fire and then they blow air to make new bottles very fast.",
      "Sorting happens last after retailers finish inspecting the glass bottles.",
      "A furnace cools the bottles down before they are washed with cold water.",
    ],
    answer:
      "Once the sorted glass has been sterilised and crushed into cullet, it is fed into a 1,500 °C furnace before being moulded under compressed air.",
    explanation:
      "Process diagrams demand varied passive forms ('has been sterilised', 'is fed', 'before being moulded') and precise sequencing linkers ('Once...', 'before + -ing').",
  },
  {
    id: "t1-map-harbour",
    visualKind: "map",
    visualTitle: "Harbourfront Precinct Redevelopment (2000 vs 2025)",
    visualSubtitle: "Spatial transformation map comparison",
    mapCompare: {
      before: ["Abandoned cargo warehouses (North)", "Diesel ferry terminal (East)", "Unpaved parking lot (South)"],
      after: ["Pedestrian waterfront promenade (North)", "Solar tram hub & footbridge (East)", "Urban botanical plaza (South)"],
    },
    prompt: "Choose the most natural Band 9 spatial sentence describing the northern and eastern changes:",
    options: [
      "By 2025, the former northern cargo warehouses had been demolished to make way for a pedestrian promenade, while the eastern diesel terminal was converted into a solar tram hub.",
      "In 2000 the harbour was ugly and in 2025 people made it really nice with parks and trams.",
      "All warehouses in the south remained unchanged despite the botanical plaza.",
      "The solar tram hub was torn down in order to build old diesel ferry docks.",
    ],
    answer:
      "By 2025, the former northern cargo warehouses had been demolished to make way for a pedestrian promenade, while the eastern diesel terminal was converted into a solar tram hub.",
    explanation:
      "Band 9 map descriptions combine cardinal directions, past perfect passive ('had been demolished to make way for'), and transformation verbs ('was converted into').",
  },
  {
    id: "t1-line-literacy",
    visualKind: "line",
    visualTitle: "Digital vs Print Library Loans (Thousands/Month)",
    visualSubtitle: "Municipal Library Network (2012–2024)",
    chartSeries: [
      { label: "2012", a: 18, b: 92, aName: "E-Book Loans", bName: "Print Loans" },
      { label: "2016", a: 45, b: 74, aName: "E-Book Loans", bName: "Print Loans" },
      { label: "2020", a: 88, b: 41, aName: "E-Book Loans", bName: "Print Loans" },
      { label: "2024", a: 96, b: 38, aName: "E-Book Loans", bName: "Print Loans" },
    ],
    prompt: "Which statement accurately captures what happened to print loans after 2020?",
    options: [
      "After contracting sharply until 2020, print borrowing levelled off at roughly two-fifths of e-book volume by 2024.",
      "Print loans skyrocketed back above ninety thousand between 2020 and 2024.",
      "E-book downloads collapsed completely in 2024 to match 2012 levels.",
      "Both e-book and print loans fell to zero during 2020.",
    ],
    answer:
      "After contracting sharply until 2020, print borrowing levelled off at roughly two-fifths of e-book volume by 2024.",
    explanation:
      "Noticing deceleration ('levelled off' from 41 to 38) alongside ratio comparison ('roughly two-fifths of 96') demonstrates Band 9 data interpretation.",
  },
  {
    id: "t1-bar-r-and-d",
    visualKind: "bar",
    visualTitle: "University Funding Allocation ($ Millions)",
    visualSubtitle: "Sciences vs Humanities (2015 & 2025)",
    chartSeries: [
      { label: "Clean Tech", a: 32, b: 84, aName: "2015", bName: "2025" },
      { label: "Biomedicine", a: 55, b: 92, aName: "2015", bName: "2025" },
      { label: "Humanities", a: 28, b: 24, aName: "2015", bName: "2025" },
    ],
    prompt: "Which Band 9 summary captures the clearest contrast across the three faculties?",
    options: [
      "Clean Tech witnessed the steepest proportional surge—more than doubling—whereas Humanities was the sole discipline to experience a modest contraction.",
      "All three faculties tripled their budgets evenly between 2015 and 2025.",
      "Humanities received the largest funding grant in 2025 at ninety-two million.",
      "Clean Tech dropped slightly from 84 to 32 million dollars over the decade.",
    ],
    answer:
      "Clean Tech witnessed the steepest proportional surge—more than doubling—whereas Humanities was the sole discipline to experience a modest contraction.",
    explanation:
      "Pinpointing extremes ('steepest proportional surge', 'the sole discipline to experience a modest contraction') guarantees Task Achievement 9.",
  },
];

export interface ErrorSpottingDrillSpec {
  flawCategory: string;
  flawedDraft: string;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

export const IELTS_ERROR_SPOTTING_DRILLS: ErrorSpottingDrillSpec[] = [
  {
    flawCategory: "Comma Splice + Register",
    flawedDraft: "Public transport is very cheap, however many rich citizens still drive big cars every day.",
    prompt: "Select the Band 9 surgical fix eliminating the comma splice and elevating register:",
    options: [
      "Public transit remains heavily subsidised; nevertheless, affluent commuters disproportionately favour private vehicles.",
      "Public transport is cheap, therefore many rich citizens drive big cars anyway.",
      "However public transport is very cheap, yet rich people still drive cars.",
      "Public transport being cheap, however rich citizens drive cars every single day.",
    ],
    answer:
      "Public transit remains heavily subsidised; nevertheless, affluent commuters disproportionately favour private vehicles.",
    explanation:
      "Conjunctive adverbs ('however', 'nevertheless') cannot join two independent clauses with only a comma—use a semicolon (;) before them.",
  },
  {
    flawCategory: "Dangling Participle Modifier",
    flawedDraft: "Looking closely at the pie chart, renewable electricity increased dramatically over twenty years.",
    prompt: "Fix the dangling modifier so grammatical accuracy stays at Band 9:",
    options: [
      "Inspection of the pie chart reveals that renewable electricity rose markedly over the twenty-year period.",
      "Looking closely at the pie chart, electricity decided to double its output.",
      "When looking the chart carefully, renewable power was dramatically grown.",
      "Seeing the chart, coal and solar went up and down forever.",
    ],
    answer:
      "Inspection of the pie chart reveals that renewable electricity rose markedly over the twenty-year period.",
    explanation:
      "In the draft, 'renewable electricity' appears to be doing the 'looking'. Switching to an inanimate subject ('Inspection of the chart reveals...') eliminates the error cleanly.",
  },
  {
    flawCategory: "Unhedged Absolute Claim",
    flawedDraft: "Social media completely ruins every teenager's concentration and always causes depression.",
    prompt: "Upgrade this sweeping Band 5.5 overgeneralisation into measured Band 9 academic hedging:",
    options: [
      "Unregulated algorithmic feeds may erode adolescents' sustained attention and elevate anxiety risks among vulnerable cohorts.",
      "Social media 100% destroys every young mind across the entire planet.",
      "Sometimes phones are kind of bad for teenagers and everyone knows why.",
      "Youth concentration has vanished totally because of smartphone screens.",
    ],
    answer:
      "Unregulated algorithmic feeds may erode adolescents' sustained attention and elevate anxiety risks among vulnerable cohorts.",
    explanation:
      "Academic writing qualifies scope ('may erode', 'among vulnerable cohorts') instead of using indefensible absolutes ('completely', 'every', 'always').",
  },
  {
    flawCategory: "Preposition & Clause with 'Despite'",
    flawedDraft: "Despite the government invested billions in rural rails, ticket prices still remained too high.",
    prompt: "Correct the grammatical error after 'Despite':",
    options: [
      "Despite multibillion-dollar state investment in rural rail, fares remained comparatively steep.",
      "Despite of the government invested billions, ticket prices were expensive.",
      "In spite the government spent billions, rural fares remained very high.",
      "Although of heavy state spending, rail tickets did not decrease.",
    ],
    answer:
      "Despite multibillion-dollar state investment in rural rail, fares remained comparatively steep.",
    explanation:
      "'Despite' and 'In spite of' take a NOUN PHRASE (nominalisation) or -ing form—never a full finite clause with subject+verb.",
  },
  {
    flawCategory: "Subject-Verb Agreement + Countability",
    flawedDraft: "The number of research on marine microplastics have shown surprising informations recently.",
    prompt: "Select the Band 9 version with flawless countability and agreement:",
    options: [
      "Recent empirical research on marine microplastics has yielded striking findings.",
      "The number of researches have showed surprising informations lately.",
      "A number of research has been shown very surprising information.",
      "Many researches about sea plastic proves unexpected datas.",
    ],
    answer: "Recent empirical research on marine microplastics has yielded striking findings.",
    explanation:
      "'Research' and 'information' are uncountable nouns in English (take singular verbs, no plural '-s'); 'findings' is the natural countable noun.",
  },
  {
    flawCategory: "Cohesion Cliché & Active-Passive Precision",
    flawedDraft: "Every coin has two sides. Firstly, technology helps students, secondly it is addicted for them.",
    prompt: "Replace clichés and faulty adjective usage with Band 9 cohesion:",
    options: [
      "While adaptive software personalises feedback for learners, unchecked screen exposure risks fostering cognitive dependency.",
      "In a nutshell, every coin has two sides and technology is addicted to students.",
      "First of all technology is good, last but not least it is bad.",
      "On one hand students learn; on the other hand screens addict to students.",
    ],
    answer:
      "While adaptive software personalises feedback for learners, unchecked screen exposure risks fostering cognitive dependency.",
    explanation:
      "Examiners penalise memorised clichés ('every coin has two sides') and 'addicted for'. Subordinating via 'While...' integrates both sides smoothly.",
  },
];

export interface WritingLabTaskSpec {
  id: string;
  taskType: "Task 1 Academic" | "Task 1 General" | "Task 2 Essay";
  targetWords: number;
  timeMinutes: number;
  title: string;
  arabicHint: string;
  prompt: string;
  visual?: Task1VisualDrillSpec;
  keyChecklist: string[];
  band9Model: string;
}

export const IELTS_WRITING_LAB_TASKS: WritingLabTaskSpec[] = [
  {
    id: "w-t1-energy",
    taskType: "Task 1 Academic",
    targetWords: 150,
    timeMinutes: 20,
    title: "Northland Electricity Shift (2005–2025)",
    arabicHint: "تقرير بيانات رسم بياني: ركّز على المقدمة (Paraphrase) + النظرة الشاملة (Overview) + مقارنة الأرقام بدقة.",
    prompt:
      "The chart compares the percentage share of electricity generated from solar power and coal in Northland between 2005 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
    visual: IELTS_TASK1_VISUAL_DRILLS[0],
    keyChecklist: [
      "إعادة صياغة السؤال في المقدمة دون نسخ حرفي",
      "كتابة فقرة Overview تبدأ بعبارة مثل Overall وتذكر الاتجاهين ونقطة التقاطع",
      "توظيف أفعال التغير الدقيقة (surged, surpassed, contracted, plateaued)",
      "تحويل النسب لنسب مقارنة (roughly ninefold, just over half)",
    ],
    band9Model:
      "The line chart illustrates shifts in the proportion of electricity produced by solar energy and coal across Northland over a twenty-year span from 2005 to 2025.\n\nOverall, solar power experienced a pronounced upward trajectory, expanding roughly ninefold to overtake coal comfortably by 2020, whereas coal reliance witnessed a mirror-image steady contraction throughout the period.\n\nIn 2005, coal dominated Northland's grid, generating over two-thirds of total electricity (68%), while solar accounted for a negligible 6%. Over the ensuing decade, solar share quadrupled to 27% in 2015, coinciding with coal's retreat to 44%. The pivotal crossover occurred shortly after 2015: by 2020, solar supplied 41% compared with coal's 29%. By 2025, solar exceeded half of national generation at 54%, leaving coal at merely 16%—less than one-third of its starting share.",
  },
  {
    id: "w-t1-harbour",
    taskType: "Task 1 Academic",
    targetWords: 150,
    timeMinutes: 20,
    title: "Harbourfront Precinct Redevelopment (2000 vs 2025)",
    arabicHint: "تقرير خرائط (Maps): استخدم المبني للمجهول في الماضي التام والاتجاهات الأربعة ووصف التحولات المكانية.",
    prompt:
      "The maps illustrate the transformation of the Harbourfront Precinct between 2000 and 2025. Summarise the main spatial changes and compare key features.",
    visual: IELTS_TASK1_VISUAL_DRILLS[3],
    keyChecklist: [
      "ذكر النظرة العامة (تحول صناعي لبيئة مشاة خضراء)",
      "استخدام الاتجاهات بدقة (northern edge, eastern shoreline, southern sector)",
      "تنويع أفعال التحول بالمبني للمجهول (was converted into, had been demolished)",
    ],
    band9Model:
      "The two plans depict structural transformations implemented at Harbourfront Precinct over a twenty-five-year period ending in 2025.\n\nOverall, the precinct transitioned decisively from a heavy industrial cargo hub into an eco-friendly civic and transit waterfront prioritising pedestrians over private vehicles.\n\nIn the northern sector, derelict cargo warehouses present in 2000 had been cleared by 2025 to make way for an open pedestrian promenade overlooking the water. Along the eastern edge, the ageing diesel ferry terminal was dismantled and replaced by a solar-powered tram hub linked via a dedicated footbridge. Simultaneously, in the south, the former unpaved parking lot was converted into an urban botanical plaza, eliminating surface vehicle congestion.",
  },
  {
    id: "w-t2-cities",
    taskType: "Task 2 Essay",
    targetWords: 250,
    timeMinutes: 40,
    title: "Congestion Pricing vs Public Transit Investment",
    arabicHint: "مقال جدلي متوازن (Discuss Both Views + Opinion): قسّم المقال لأربع فقرات متماسكة، وتجنب الكليشيهات، مع استنتاج محايد ورصين.",
    prompt:
      "Some urban planners argue that raising fuel taxes and congestion charges is the most effective way to curb city traffic, whereas others believe expanding affordable public transit achieves better long-term results. Discuss both views and give your own opinion.",
    keyChecklist: [
      "أطروحة واضحة في المقدمة دون نسخ السؤال",
      "استخدام Nominalisation والتحفّظ العلمي (hedging)",
      "جملة شرطية مقلوبة أو نفي مقلوب (Not only / Had planners...)",
      "استنتاج تركيبي يخلو من العبارات المبتذلة",
    ],
    band9Model:
      "Urban gridlock poses acute economic and respiratory costs across rapidly expanding metropolises. While some policymakers advocate steep congestion levies to deter private car use, others contend that reliable public transit offers a fairer, more durable remedy. I maintain that punitive charges yield lasting modal shifts only when paired with accessible mass transit alternatives.\n\nProponents of fiscal deterrents emphasise immediate behavioural responsiveness. Faced with rising marginal driving costs, discretionary commuters often consolidate errands or shift to off-peak hours, generating swift reductions in arterial bottlenecks. Furthermore, ring-fenced congestion revenue can finance road maintenance and cleaner bus fleets. Nevertheless, without viable substitutes, flat driving levies fall disproportionately upon lower-income shift workers who lack flexible schedules or central housing.\n\nConversely, expanding rail corridors and electric tram coverage addresses the structural root of car dependency rather than merely penalising symptoms. High-frequency networks attract suburban residents voluntarily by offering predictable travel times, albeit demanding substantial upfront capital outlay and multi-year political continuity. Crucially, international evidence suggests transit upgrades amplify the effectiveness of road pricing by preventing regressive commuter hardship.\n\nIn conclusion, although congestion charges curb peak traffic rapidly, sustainable urban mobility hinges squarely upon pairing modest road fees with robust, affordable mass transit.",
  },
  {
    id: "w-t2-ai-education",
    taskType: "Task 2 Essay",
    targetWords: 250,
    timeMinutes: 40,
    title: "Automated Tutoring & Critical Thinking in Universities",
    arabicHint: "مقال رأي (To what extent do you agree or disagree): اعرض موقفاً دقيقاً متدرجاً مدعوماً بأدلة منطقية ولغة Band 9.",
    prompt:
      "As adaptive digital tools increasingly grade essays and personalise university study plans, some fear students' independent critical thinking will deteriorate. To what extent do you agree or disagree?",
    keyChecklist: [
      "تحديد درجة الموافقة بدقة في المقدمة (partially agree / nuanced stance)",
      "ترابط الفقرات عبر عبارات مثل Notwithstanding, Conversely, Crucially",
      "تجنب الكلمات العامة مثل things, good, very, always",
    ],
    band9Model:
      "Higher education is undergoing rapid pedagogical restructuring as automated diagnostic systems assume routine grading and personalised tutoring functions. While sceptics caution that algorithmic convenience erodes analytical depth, I contend that technology undermines critical reasoning only when institutions neglect inquiry-driven assessment design.\n\nUndeniably, over-reliance on automated synthesis carries cognitive risks. When undergraduates delegate literature scanning or outline drafting to predictive tools without independent verification, they may bypass the productive intellectual struggle through which evaluative judgement matures. Moreover, formulaic automated feedback can inadvertently reward surface fluency over original thesis construction, entrenching superficial compliance.\n\nNotwithstanding these hazards, properly integrated digital tools liberate precious seminar hours for deeper Socratic dialogue. Freed from repetitive mechanical marking, lecturers can conduct live oral defences, peer-critique workshops, and ill-structured real-world problem labs that cannot be outsourced to templates. Adaptive diagnostics also help non-native learners pinpoint grammatical blind spots early, elevating participation equity across diverse cohorts.\n\nIn conclusion, automated academic tools act as a classic double-edged sword: though passive dependency dulls critical habits, thoughtful curriculum oversight transforms automation into an effective catalyst for higher-order inquiry.",
  },
  {
    id: "w-t1-gt-letter",
    taskType: "Task 1 General",
    targetWords: 150,
    timeMinutes: 20,
    title: "Formal Complaint to Municipal Noise & Transit Board",
    arabicHint: "رسالة رسمية (IELTS General Training Task 1): غطِّ النقاط الثلاث المطلوبة بأسلوب رسمي مهذب وحازم مع خاتمة دقيقة (Yours faithfully).",
    prompt:
      "Night-time road resurfacing outside your apartment building has exceeded permitted hours without prior notice. Write a formal letter to the Municipal Infrastructure Office describing the disruption, explaining how it affects residents, and requesting specific corrective action.",
    keyChecklist: [
      "تحية وخاتمة رسمية متطابقة (Dear Sir or Madam / Yours faithfully)",
      "تغطية المحاور الثلاثة بوضوح: وصف الخلل + الأثر + الإجراء المطلوب",
      "نبرة رسمية منضبطة خالية من الاختصارات غير الرسمية",
    ],
    band9Model:
      "Dear Sir or Madam,\n\nI am writing to lodge a formal complaint regarding unscheduled overnight resurfacing works currently underway along Elmwood Avenue, directly adjacent to my residence.\n\nAlthough the municipal notice posted earlier this month restricted heavy machinery to daytime hours between 08:00 and 18:00, pneumatic drilling crews have operated continuously past midnight over the past four consecutive nights without prior resident notification. Consequently, severe acoustic vibration has disrupted sleep for elderly neighbours, shift workers, and young children preparing for school examinations.\n\nWhile I recognise the necessity of upgrading arterial road surfaces, adherence to published curfew windows is essential. I kindly request that your department enforce an immediate halt to heavy drilling after 20:00, instruct contractors to deploy acoustic barriers during essential daytime shifts, and issue written confirmation of the revised schedule.\n\nI look forward to your prompt intervention.\n\nYours faithfully,\nKarim Al-Mansoor",
  },
];

