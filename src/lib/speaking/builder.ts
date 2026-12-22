import type {
  GrammarExample,
  GrammarFormulaRow,
  GrammarLevelCode,
  GrammarMistake,
  GrammarQuizItem,
} from "../grammar/types";
import type { SoundCardItem } from "../pronunciation/types";
import type { LanguageSpeakingCurriculum, SpeakingRule } from "./types";

export interface PhraseEntry {
  target: string;
  phonetic: string;
  ar: string;
  register?: string;
}

export interface SpeakingLangPack {
  lang: string;
  nameAr: string;
  nativeName: string;
  flag: string;
  dir: "ltr" | "rtl";
  overviewAr?: string;
  // A1: Greetings, introductions & farewells
  greetings: {
    formal: PhraseEntry;
    casual: PhraseEntry;
    intro: PhraseEntry;
    farewell: PhraseEntry;
    wrongExample: { wrong: string; right: string; whyAr: string };
  };
  // A1: Polite requests, gratitude & apologies
  politeness: {
    please: PhraseEntry;
    thanks: PhraseEntry;
    welcome: PhraseEntry;
    sorry: PhraseEntry;
    wrongExample: { wrong: string; right: string; whyAr: string };
  };
  // A2: Asking for clarification & repetition
  clarification: {
    repeat: PhraseEntry;
    slower: PhraseEntry;
    meaning: PhraseEntry;
    checkUnderstanding: PhraseEntry;
    wrongExample: { wrong: string; right: string; whyAr: string };
  };
  // A2: Suggestions, preferences & tactful refusal
  suggestions: {
    suggest: PhraseEntry;
    prefer: PhraseEntry;
    accept: PhraseEntry;
    softRefuse: PhraseEntry;
    wrongExample: { wrong: string; right: string; whyAr: string };
  };
  // B1: Fillers, hesitation & turn-taking
  fillers: {
    thinkPause: PhraseEntry;
    wellStarter: PhraseEntry;
    turnYield: PhraseEntry;
    holdTurn: PhraseEntry;
    wrongExample: { wrong: string; right: string; whyAr: string };
  };
  // B1: Agreement, partial agreement & polite disagreement
  agreement: {
    strongAgree: PhraseEntry;
    partialAgree: PhraseEntry;
    politeDisagree: PhraseEntry;
    concede: PhraseEntry;
    wrongExample: { wrong: string; right: string; whyAr: string };
  };
  // B2: Formal vs casual spoken register & reductions
  register: {
    formalLine: PhraseEntry;
    casualLine: PhraseEntry;
    spokenReduction: PhraseEntry;
    colloquialGreeting: PhraseEntry;
    wrongExample: { wrong: string; right: string; whyAr: string };
  };
  // B2: Storytelling transitions & active listening
  storytelling: {
    topicShift: PhraseEntry;
    opener: PhraseEntry;
    reactionSurprise: PhraseEntry;
    empathy: PhraseEntry;
    wrongExample: { wrong: string; right: string; whyAr: string };
  };
  // C1: Diplomatic hedging & softening feedback
  hedging: {
    hedge: PhraseEntry;
    softCriticism: PhraseEntry;
    tactfulAdvice: PhraseEntry;
    persuasion: PhraseEntry;
    wrongExample: { wrong: string; right: string; whyAr: string };
  };
  // C1: Polite interruption & paraphrasing
  interruption: {
    interrupt: PhraseEntry;
    paraphrase: PhraseEntry;
    returnTopic: PhraseEntry;
    clarifyIntent: PhraseEntry;
    wrongExample: { wrong: string; right: string; whyAr: string };
  };
  // C2: Everyday idioms & native pragmatic particles
  idioms: {
    idiom1: PhraseEntry;
    idiom2: PhraseEntry;
    particle1: PhraseEntry;
    particle2: PhraseEntry;
    wrongExample: { wrong: string; right: string; whyAr: string };
  };
  // C2: Conversational emphasis, warmth & native fluency
  fluency: {
    emphasis: PhraseEntry;
    warmClosing: PhraseEntry;
    understatement: PhraseEntry;
    culturalTact: PhraseEntry;
    wrongExample: { wrong: string; right: string; whyAr: string };
  };
}

function toCard(
  p: PhraseEntry,
  label: string,
  contrast?: PhraseEntry,
): SoundCardItem {
  return {
    grapheme: p.target,
    ipa: p.phonetic,
    arabicApprox: `${label} — ${p.ar}`,
    sampleWord: p.target,
    sampleMeaningAr: p.ar,
    contrastWord: contrast?.target,
    contrastMeaningAr: contrast ? `${contrast.register ?? "صيغة مقابلة"}: ${contrast.ar}` : undefined,
    noteAr: p.register,
  };
}

function toEx(p: PhraseEntry, noteAr?: string): GrammarExample {
  return {
    target: p.target,
    phonetic: p.phonetic,
    ar: p.ar,
    noteAr: noteAr ?? p.register,
  };
}

function makeRule(
  lang: string,
  level: GrammarLevelCode,
  slug: string,
  categoryTagAr: string,
  titleAr: string,
  titleTarget: string,
  summaryAr: string,
  formulas: GrammarFormulaRow[],
  explanationAr: string[],
  soundCards: SoundCardItem[],
  examples: GrammarExample[],
  mistakes: GrammarMistake[],
  quiz: GrammarQuizItem[],
): SpeakingRule {
  return {
    id: `${lang}-spk-${level.toLowerCase()}-${slug}`,
    level,
    categoryTagAr,
    titleAr,
    titleTarget,
    summaryAr,
    formulas,
    explanationAr,
    soundCards,
    examples,
    mistakes,
    quiz,
  };
}

export function buildSpeakingCurriculum(
  pack: SpeakingLangPack,
): LanguageSpeakingCurriculum {
  const { lang, nameAr, nativeName, flag, dir } = pack;
  const g = pack.greetings;
  const p = pack.politeness;
  const cl = pack.clarification;
  const sg = pack.suggestions;
  const fl = pack.fillers;
  const ag = pack.agreement;
  const rg = pack.register;
  const st = pack.storytelling;
  const hd = pack.hedging;
  const it = pack.interruption;
  const idm = pack.idioms;
  const flu = pack.fluency;

  const rules: SpeakingRule[] = [
    // ==================== A1 ====================
    makeRule(
      lang,
      "A1",
      "greetings-openings",
      "التحية والتعارف",
      `قواعد التحية والتعارف وافتتاح الكلام في ${nameAr}`,
      "Greetings, Introductions & Farewells",
      `التمييز الصوتي والاجتماعي بين التحية الرسمية والودية وصيغ التقديم والوداع الطبيعية في ${nameAr}.`,
      [
        { labelAr: "التحية الرسمية", pattern: g.formal.target },
        { labelAr: "التحية الودية اليومية", pattern: g.casual.target },
        { labelAr: "التعريف بالنفس", pattern: g.intro.target },
        { labelAr: "الوداع اللبق", pattern: g.farewell.target },
      ],
      [
        `في ${nameAr} يتغير اختيار التحية بحسب علاقة المتحدث بالمخاطب ووقت اليوم؛ استخدام الصيغة الرسمية مع الغرباء وكبار السن يعكس احتراماً فورياً.`,
        "ابدأ بنبرة دافئة واضحة على المقطع الأول من التحية، ثم ألحقها مباشرة باسمك أو سؤالك عن الحال لتستمر المحادثة بسلاسة.",
        "الترجمة الحرفية للتحيات العربية قد تبدو غريبة لأهل اللغة؛ التزم بالصيغ الاصطلاحية الجاهزة التي يستعملها المتحدثون يومياً.",
      ],
      [
        toCard(g.formal, "تحية رسمية", g.casual),
        toCard(g.intro, "التعريف بالنفس"),
        toCard(g.farewell, "وداع يومي"),
      ],
      [toEx(g.formal), toEx(g.casual), toEx(g.intro), toEx(g.farewell)],
      [g.wrongExample],
      [
        {
          promptAr: `أي عبارة تناسب افتتاح حديث رسمي أو محترم باللغة ${nameAr}؟`,
          options: [g.formal.target, g.farewell.target, cl.slower.target, sg.softRefuse.target],
          answerIndex: 0,
          explanationAr: `"${g.formal.target}" تعني "${g.formal.ar}" وهي التحية المناسبة للمواقف الرسمية.`,
        },
        {
          promptAr: `ماذا تعني عبارة "${g.intro.target}"؟`,
          options: [g.farewell.ar, g.intro.ar, p.sorry.ar, cl.repeat.ar],
          answerIndex: 1,
          explanationAr: `تُستعمل لتقديم النفس ومعناها "${g.intro.ar}".`,
        },
      ],
    ),
    makeRule(
      lang,
      "A1",
      "polite-requests-thanks",
      "الأدب والطلب",
      `قواعد الطلب المهذب والشكر والاعتذار في ${nameAr}`,
      "Polite Requests, Gratitude & Apologies",
      "تحويل الأمر المباشر الجاف إلى طلب لبق مقبول اجتماعياً، مع الرد الطبيعي على الشكر والاعتذار.",
      [
        { labelAr: "صيغة الطلب اللبق", pattern: p.please.target },
        { labelAr: "الشكر الطبيعي", pattern: p.thanks.target },
        { labelAr: "الرد على الشكر", pattern: p.welcome.target },
        { labelAr: "الاعتذار ولفت الانتباه", pattern: p.sorry.target },
      ],
      [
        `طلب شيء بفعل الأمر وحده في ${nameAr} قد يُفهم كفوقية؛ إضافة كلمة التلطيف ترفع نبرة التهذيب وتضمن تعاون المستمع.`,
        "فرّق بين الاعتذار الخفيف للفت الانتباه في الطريق أو السؤال وبين الاعتذار عن خطأ حقيقي وقع فعلاً.",
        "الرد على الشكر جزء أساسي من آداب الحوار؛ تجنّب الصمت بعد أن يشكرك أحدهم واستعمل الرد الطبيعي المعتاد.",
      ],
      [
        toCard(p.please, "طلب مهذب", p.sorry),
        toCard(p.thanks, "تعبير الشكر", p.welcome),
      ],
      [toEx(p.please), toEx(p.thanks), toEx(p.welcome), toEx(p.sorry)],
      [p.wrongExample],
      [
        {
          promptAr: `كيف ترد بلطف عندما يشكرك شخص قائلاً "${p.thanks.target}"؟`,
          options: [p.sorry.target, p.welcome.target, g.farewell.target, cl.meaning.target],
          answerIndex: 1,
          explanationAr: `"${p.welcome.target}" هي الرد المعتاد ومعناها "${p.welcome.ar}".`,
        },
        {
          promptAr: `أي صيغة تستعملها للاعتذار أو لفت الانتباه بلطف؟`,
          options: [p.sorry.target, ag.strongAgree.target, st.opener.target, p.thanks.target],
          answerIndex: 0,
          explanationAr: `"${p.sorry.target}" تُستعمل للاعتذار أو التماس الإذن (${p.sorry.ar}).`,
        },
      ],
    ),

    // ==================== A2 ====================
    makeRule(
      lang,
      "A2",
      "clarification-repair",
      "إدارة الفهم",
      "قواعد طلب التوضيح والإعادة وإبطاء الكلام دون إحراج",
      "Clarification, Repetition & Repair Strategies",
      "كيف توقف المتحدث بلطف لتطلب إعادة الجملة أو شرح كلمة جديدة أو إبطاء الإيقاع بدل التظاهر بالفهم.",
      [
        { labelAr: "طلب الإعادة", pattern: cl.repeat.target },
        { labelAr: "طلب التمهل", pattern: cl.slower.target },
        { labelAr: "السؤال عن المعنى", pattern: cl.meaning.target },
        { labelAr: "التأكد من وضوح كلامك", pattern: cl.checkUnderstanding.target },
      ],
      [
        "عدم فهم كلمة أثناء المحادثة أمر طبيعي جداً؛ المحاور الذكي يطلب التوضيح بجملة لبقة فورية بدلاً من الابتسام الصامت.",
        "طلب إبطاء السرعة مع الشكر يجعل أهل اللغة يبسطون مفرداتهم ويوضحون مخارج حروفهم تلقائياً.",
        "أعِد صياغة ما سمعته بكلمات بسيطة أو اسأل عن معنى الكلمة المحددة لتثبيت الفهم في الذاكرة.",
      ],
      [
        toCard(cl.repeat, "طلب إعادة الكلام", cl.slower),
        toCard(cl.meaning, "استفسار عن كلمة", cl.checkUnderstanding),
      ],
      [
        toEx(cl.repeat),
        toEx(cl.slower),
        toEx(cl.meaning),
        toEx(cl.checkUnderstanding),
      ],
      [cl.wrongExample],
      [
        {
          promptAr: "تكلّم الشخص بسرعة كبيرة، ماذا تقول له بأسلوب مهذب؟",
          options: [cl.slower.target, sg.accept.target, g.casual.target, ag.concede.target],
          answerIndex: 0,
          explanationAr: `"${cl.slower.target}" تعني "${cl.slower.ar}" وهي الأنسب لتهدئة سرعة المحاور.`,
        },
      ],
    ),
    makeRule(
      lang,
      "A2",
      "suggestions-soft-refusal",
      "الاقتراح والرفض اللبق",
      "قواعد إبداء التفضيل والاقتراح والقبول والرفض بأسلوب لبق",
      "Preferences, Suggestions & Tactful Refusal",
      "تقديم فكرة أو دعوة والاعتذار عن عدم قبولها بأسلوب دافئ يحافظ على الود دون رفض صدامي جاف.",
      [
        { labelAr: "الاقتراح", pattern: sg.suggest.target },
        { labelAr: "التعبير عن التفضيل", pattern: sg.prefer.target },
        { labelAr: "القبول الحماسي", pattern: sg.accept.target },
        { labelAr: "الرفض اللبق", pattern: sg.softRefuse.target },
      ],
      [
        "الرفض في الكلام الطبيعي لا يقتصر على كلمة (لا) المباشرة؛ غالباً ما يسبقه شكر أو تلطيف ثم اعتذار مقتضب.",
        "عند الاقتراح بصيغة السؤال التشاركي يشعر الطرف الآخر بحرية الاختيار دون ضغط.",
        "إبداء التفضيل بعبارات التقدير أرقى في التعامل اليومي من انتقاد الخيار الآخر.",
      ],
      [
        toCard(sg.suggest, "صيغة اقتراح", sg.accept),
        toCard(sg.prefer, "إبداء تفضيل", sg.softRefuse),
      ],
      [toEx(sg.suggest), toEx(sg.prefer), toEx(sg.accept), toEx(sg.softRefuse)],
      [sg.wrongExample],
      [
        {
          promptAr: "كيف تعتذر بلطف عن اقتراح أو دعوة دون جرح مشاعر المتحدث؟",
          options: [sg.accept.target, sg.softRefuse.target, g.intro.target, p.welcome.target],
          answerIndex: 1,
          explanationAr: `"${sg.softRefuse.target}" تقدّم رفضاً مهذباً ومعناها "${sg.softRefuse.ar}".`,
        },
      ],
    ),

    // ==================== B1 ====================
    makeRule(
      lang,
      "B1",
      "fillers-turn-taking",
      "إدارة الحوار",
      `حشو الكلام الطبيعي وإدارة الدور في الحديث (${nameAr})`,
      "Conversational Fillers, Hesitation & Turn-Taking",
      "الربط الصوتي أثناء التفكير كي لا يظن المستمع أنك أنهيت كلامك، وتسليم الدور أو الاحتفاظ به بسلاسة.",
      [
        { labelAr: "ملء وقفة التفكير", pattern: fl.thinkPause.target },
        { labelAr: "تمهيد الكلام", pattern: fl.wellStarter.target },
        { labelAr: "تسليم الدور للمخاطب", pattern: fl.turnYield.target },
        { labelAr: "الاحتفاظ بالدور مؤقتاً", pattern: fl.holdTurn.target },
      ],
      [
        "الصمت المفاجئ الطويل أثناء البحث عن كلمة قد يقطع الإيقاع؛ يستعمل أهل اللغة كلمات حشو قصيرة لشراء ثانيتين للتفكير.",
        "استعمال كلمة افتتاح تمهيدية يهيئ المستمع أنك ستشرح أو تبدي رأياً متأنياً.",
        "إدارة الدور تعني معرفة متى تفتح المجال للطرف الآخر بالسؤال العائد، ومتى تطلب إتمام فكرتك بلباقة.",
      ],
      [
        toCard(fl.thinkPause, "وقفة تفكير طبيعية", fl.holdTurn),
        toCard(fl.wellStarter, "تمهيد الجواب", fl.turnYield),
      ],
      [
        toEx(fl.thinkPause),
        toEx(fl.wellStarter),
        toEx(fl.turnYield),
        toEx(fl.holdTurn),
      ],
      [fl.wrongExample],
      [
        {
          promptAr: "تحتاج لحظة لتتذكر معلومة أثناء حديثك وتريد الإبقاء على انتباه المستمع، ماذا تقول؟",
          options: [fl.thinkPause.target, g.farewell.target, p.welcome.target, cl.slower.target],
          answerIndex: 0,
          explanationAr: `"${fl.thinkPause.target}" تُظهر أنك تفكر وتواصل الحديث (${fl.thinkPause.ar}).`,
        },
      ],
    ),
    makeRule(
      lang,
      "B1",
      "agreement-disagreement",
      "الرأي والنقاش",
      "قواعد الموافقة والاختلاف اللبق والاستدراك في النقاش",
      "Agreeing, Conceding & Disagreeing Tactfully",
      "التعبير عن التأييد الكامل أو الجزئي، ومعارضة فكرة دون الدخول في خصومة لفظية.",
      [
        { labelAr: "موافقة قوية", pattern: ag.strongAgree.target },
        { labelAr: "موافقة جزئية / تحفظ", pattern: ag.partialAgree.target },
        { labelAr: "اختلاف لبق", pattern: ag.politeDisagree.target },
        { labelAr: "الاعتراف بنقطة الآخر", pattern: ag.concede.target },
      ],
      [
        "القاعدة الذهبية في اللباقة الحوارية: اعترف بوجاهة جزء من كلام محدثك أولاً، ثم اطرح وجهة نظرك المخالفة بأسلوب هادئ.",
        "تجنب إلقاء كلمة (أنت مخطئ) مباشرة في النقاشات المهنية والاجتماعية؛ فالنفي المباشر يغلق باب الإصغاء.",
        "الموافقة الجزئية تمنحك مرونة كبيرة لتوجيه النقاش نحو الحل الوسط.",
      ],
      [
        toCard(ag.strongAgree, "موافقة تامة", ag.politeDisagree),
        toCard(ag.partialAgree, "موافقة جزئية", ag.concede),
      ],
      [
        toEx(ag.strongAgree),
        toEx(ag.partialAgree),
        toEx(ag.politeDisagree),
        toEx(ag.concede),
      ],
      [ag.wrongExample],
      [
        {
          promptAr: "أي عبارة تناسب الاختلاف اللبق مع رأي زميلك في العمل؟",
          options: [ag.politeDisagree.target, g.casual.target, sg.accept.target, st.reactionSurprise.target],
          answerIndex: 0,
          explanationAr: `"${ag.politeDisagree.target}" تطرح الخلاف بأسلوب مهذب ومتزن (${ag.politeDisagree.ar}).`,
        },
      ],
    ),

    // ==================== B2 ====================
    makeRule(
      lang,
      "B2",
      "register-spoken-reductions",
      "السجل اللغوي",
      `الكلام الرسمي مقابل كلام الشارع والاختصارات المحكية في ${nameAr}`,
      "Formal vs Casual Register & Spoken Contractions",
      "فهم الفارق بين لغة المكاتب والمقابلات الرسمية وبين الكلام السريع المختصر مع الأصدقاء.",
      [
        { labelAr: "الأسلوب الرسمي", pattern: rg.formalLine.target },
        { labelAr: "المقابل اليومي الودي", pattern: rg.casualLine.target },
        { labelAr: "اختصار الكلام السريع", pattern: rg.spokenReduction.target },
        { labelAr: "تحية ودية محكية", pattern: rg.colloquialGreeting.target },
      ],
      [
        `في ${nameAr} تتباين المفردات والضمائر والاختصارات الصوتية بين الموقف الرسمي وبين الحديث العفوي مع الأصدقاء.`,
        "المتعلم المتمكن يفهم الاختصارات المحكية السريعة عند الاستماع إليها في الشارع والأفلام، ويختار السجل المناسب لكل مقام.",
        "خلط العبارات العامية المفرطة داخل مقابلة عمل أو خطاب رسمي يُعد خطأً أسلوبياً حتى لو كانت الجملة سليمة نحوياً.",
      ],
      [
        toCard(rg.formalLine, "صيغة رسمية", rg.casualLine),
        toCard(rg.spokenReduction, "اختصار شفهي دارج"),
      ],
      [
        toEx(rg.formalLine),
        toEx(rg.casualLine),
        toEx(rg.spokenReduction),
        toEx(rg.colloquialGreeting),
      ],
      [rg.wrongExample],
      [
        {
          promptAr: "أي عبارة تعكس الأسلوب الرسمي المحترم لا الدردشة السريعة؟",
          options: [rg.formalLine.target, rg.colloquialGreeting.target, st.reactionSurprise.target, rg.spokenReduction.target],
          answerIndex: 0,
          explanationAr: `"${rg.formalLine.target}" تنتمي للسجل الرسمي المحترم (${rg.formalLine.ar}).`,
        },
      ],
    ),
    makeRule(
      lang,
      "B2",
      "storytelling-active-listening",
      "السرد والتفاعل",
      "قواعد الانتقال في السرد والتفاعل السمعي والتعاطف",
      "Storytelling Transitions & Active Listening",
      "تغيير مسار الحديث بلطف وجذب المستمع لقصة، وإظهار التفاعل الصادق أثناء كلام الآخر.",
      [
        { labelAr: "تغيير الموضوع بلطف", pattern: st.topicShift.target },
        { labelAr: "بداية قصة / موقف", pattern: st.opener.target },
        { labelAr: "تفاعل الدهشة", pattern: st.reactionSurprise.target },
        { labelAr: "تعبير التعاطف", pattern: st.empathy.target },
      ],
      [
        "المستمع البارع لا ينتظر بصمت صخري؛ كلمات التفاعل القصيرة تؤكد للمتحدث أنك تتابع القصة باهتمام.",
        "استعمل عبارات الربط الزمني والانتقال لإدخال ملاحظة جانبية دون إرباك المستمع.",
        "إبداء التعاطف اللفظي عند سماع خبر محزن أو متعب يبني جسور ثقة حقيقية مع أهل اللغة.",
      ],
      [
        toCard(st.topicShift, "انتقال موضوعي", st.opener),
        toCard(st.reactionSurprise, "تفاعل دهشة", st.empathy),
      ],
      [
        toEx(st.topicShift),
        toEx(st.opener),
        toEx(st.reactionSurprise),
        toEx(st.empathy),
      ],
      [st.wrongExample],
      [
        {
          promptAr: "كيف تنتقل بالحديث إلى فكرة جانبية ذات صلة بسلاسة؟",
          options: [st.topicShift.target, p.sorry.target, g.farewell.target, fl.holdTurn.target],
          answerIndex: 0,
          explanationAr: `"${st.topicShift.target}" تفتح موضوعاً جديداً بسلاسة (${st.topicShift.ar}).`,
        },
      ],
    ),

    // ==================== C1 ====================
    makeRule(
      lang,
      "C1",
      "hedging-diplomatic-softening",
      "الدبلوماسية اللغوية",
      "قواعد التحوط اللغوي وتلطيف النقد والإقناع المهني",
      "Diplomatic Hedging, Softening Criticism & Persuasion",
      "استخدام المُلطفات الكلامية لتخفيف حدة الأحكام القاطعة وتوجيه الملاحظات بأسلوب راقٍ مقنع.",
      [
        { labelAr: "التحوط والحياد", pattern: hd.hedge.target },
        { labelAr: "تلطيف الملاحظة النقدية", pattern: hd.softCriticism.target },
        { labelAr: "النصيحة اللطيفة", pattern: hd.tactfulAdvice.target },
        { labelAr: "الإقناع المتزن", pattern: hd.persuasion.target },
      ],
      [
        "في المستويات المتقدمة، قسوة التعبير المباشر كثيراً ما تُستبدل بعبارات الترجيح والتحوط مثل (يبدو لي، إلى حد ما، أخشى أن).",
        "عند إبداء ملاحظة على عمل شخص آخر، اربطها بالتحسين المشترك لا بتوجيه اللوم الشخصي.",
        "الإقناع الهادئ يطرح الاحتمالات والفوائد بموضوعية تترك الباب مفتوحاً للمراجعة.",
      ],
      [
        toCard(hd.hedge, "أسلوب تحوط دبلوماسي", hd.softCriticism),
        toCard(hd.tactfulAdvice, "نصيحة لبقة", hd.persuasion),
      ],
      [
        toEx(hd.hedge),
        toEx(hd.softCriticism),
        toEx(hd.tactfulAdvice),
        toEx(hd.persuasion),
      ],
      [hd.wrongExample],
      [
        {
          promptAr: "ما الغاية من استخدام عبارات التحوط مثل \"" + hd.hedge.target + "\" في النقاش المهني؟",
          options: [
            "إنهاء الحديث فوراً",
            "تلطيف الحدة وإضفاء موضوعية ودبلوماسية على الرأي",
            "التعبير عن الغضب",
            "الاعتذار عن التأخر",
          ],
          answerIndex: 1,
          explanationAr: "التحوط يمنح الرأي مرونة ومهنية دون فرضه فرضاً قاطعاً.",
        },
      ],
    ),
    makeRule(
      lang,
      "C1",
      "interruption-paraphrasing",
      "المداخلة والصياغة",
      "قواعد المقاطعة المهذبة واسترجاع الحديث وإعادة الصياغة",
      "Polite Interruption, Floor Recovery & Paraphrasing",
      "الدخول في نقاش ساخن بأدب دون فظاظة، وتلخيص فكرة الآخر لضمان دقة التفاهم.",
      [
        { labelAr: "مقاطعة لبقة", pattern: it.interrupt.target },
        { labelAr: "إعادة الصياغة للتثبت", pattern: it.paraphrase.target },
        { labelAr: "العودة لصلب الموضوع", pattern: it.returnTopic.target },
        { labelAr: "توضيح القصد", pattern: it.clarifyIntent.target },
      ],
      [
        "في الاجتماعات والمناقشات السريعة، التمهيد بعبارة اعتذار سريعة قبل المداخلة يزيل أثر المقاطعة المزعج.",
        "إعادة صياغة كلام الطرف الآخر بصيغة سؤال مختصر يمنع سوء الفهم بنسبة عالية.",
        "إذا تشعّب النقاش، تساعدك صيغ الاسترجاع المهذبة على إعادة الدفة للنقطة الجوهرية.",
      ],
      [
        toCard(it.interrupt, "مداخلة مهذبة", it.paraphrase),
        toCard(it.returnTopic, "استرجاع مسار الحوار", it.clarifyIntent),
      ],
      [
        toEx(it.interrupt),
        toEx(it.paraphrase),
        toEx(it.returnTopic),
        toEx(it.clarifyIntent),
      ],
      [it.wrongExample],
      [
        {
          promptAr: "أردت التأكد من فهمك لموقف محدثك بدقة عبر تلخيص كلامه؛ أي صيغة تختار؟",
          options: [it.paraphrase.target, g.casual.target, st.reactionSurprise.target, fl.holdTurn.target],
          answerIndex: 0,
          explanationAr: `"${it.paraphrase.target}" تفتح باب إعادة الصياغة والتأكيد (${it.paraphrase.ar}).`,
        },
      ],
    ),

    // ==================== C2 ====================
    makeRule(
      lang,
      "C2",
      "spoken-idioms-particles",
      "الذوق والاصطلاح",
      `التعابير الاصطلاحية اليومية وأدوات التخاطب لأهل ${nameAr}`,
      "Everyday Spoken Idioms & Pragmatic Particles",
      "مفاتيح الذوق الشفهي التي يكثر أهل اللغة من دسّها في الحديث اليومي للتلخيص والتلوين والتقارب.",
      [
        { labelAr: "تعبير اصطلاحي شائع ١", pattern: idm.idiom1.target },
        { labelAr: "تعبير اصطلاحي شائع ٢", pattern: idm.idiom2.target },
        { labelAr: "أداة تخاطب شعورية ١", pattern: idm.particle1.target },
        { labelAr: "أداة تخاطب شعورية ٢", pattern: idm.particle2.target },
      ],
      [
        "الطلاقة العليا لا تقاس بصعوبة الكلمات الأكاديمية فقط، بل بإجادة التعابير الاصطلاحية القصيرة في موضعها الطبيعي.",
        "أدوات التخاطب الدقيقة تغير ظل المعنى من جملة خبرية باردة إلى حديث دافئ مترابط.",
        "احرص على استيعاب السياق الثقافي لكل تعبير كي تستعمله في المقام الملائم تماماً.",
      ],
      [
        toCard(idm.idiom1, "اصطلاح حيوي", idm.idiom2),
        toCard(idm.particle1, "تعبير تخاطبي دقيق", idm.particle2),
      ],
      [
        toEx(idm.idiom1),
        toEx(idm.idiom2),
        toEx(idm.particle1),
        toEx(idm.particle2),
      ],
      [idm.wrongExample],
      [
        {
          promptAr: `ما معنى التعبير المتداول "${idm.idiom1.target}"؟`,
          options: [idm.idiom1.ar, p.thanks.ar, g.farewell.ar, cl.repeat.ar],
          answerIndex: 0,
          explanationAr: `التعبير "${idm.idiom1.target}" يعني في التخاطب الطبيعي "${idm.idiom1.ar}".`,
        },
      ],
    ),
    makeRule(
      lang,
      "C2",
      "native-emphasis-tact-flow",
      "الإتقان البلاغي",
      "التوكيد الصوتي واللباقة الثقافية وختام الكلام بأسلوب أهل اللغة",
      "Conversational Emphasis, Cultural Tact & Native Cadence",
      "التحكم في النبرة العاطفية والتلطف غير المباشر والختام الدافئ الذي يشعر السامع بالألفة والإتقان التام.",
      [
        { labelAr: "توكيد المعنى في الكلام", pattern: flu.emphasis.target },
        { labelAr: "التهوين والتلطيف البليغ", pattern: flu.understatement.target },
        { labelAr: "لباقة ثقافية رفيعة", pattern: flu.culturalTact.target },
        { labelAr: "ختام دافئ طبيعي", pattern: flu.warmClosing.target },
      ],
      [
        "أهل اللغة يعتمدون على تغيير الإيقاع والتوكيد لإبراز القصد الحقيقي وراء الكلمات دون رفع الصوت.",
        "إتقان الختام الودي يترك انطباعاً ممتازاً في نهاية أي حوار مهني أو اجتماعي.",
        "الجمع بين وضوح المخرج الصوتي ومرونة التعبير الثقافي هو ذروة الفصاحة التخاطبية.",
      ],
      [
        toCard(flu.emphasis, "أسلوب توكيد محكي", flu.understatement),
        toCard(flu.culturalTact, "لباقة اجتماعية", flu.warmClosing),
      ],
      [
        toEx(flu.emphasis),
        toEx(flu.understatement),
        toEx(flu.culturalTact),
        toEx(flu.warmClosing),
      ],
      [flu.wrongExample],
      [
        {
          promptAr: "أي عبارة تناسب توديع محاورك بدفء ومودة في ختام لقاء مثمر؟",
          options: [flu.warmClosing.target, cl.meaning.target, ag.politeDisagree.target, fl.thinkPause.target],
          answerIndex: 0,
          explanationAr: `"${flu.warmClosing.target}" تمنح الختام دفئاً ولباقة (${flu.warmClosing.ar}).`,
        },
      ],
    ),
  ];

  return {
    lang,
    nameAr,
    nativeName,
    flag,
    dir,
    overviewAr:
      pack.overviewAr ??
      `منهج قواعد الكلام والمحادثة الكامل في ${nameAr} (${nativeName}) من A1 إلى C2: التحية، التهذيب، طلب التوضيح، إدارة الدور، الموافقة والاختلاف اللبق، الفرق بين الرسمي والشارع، التحوط الدبلوماسي، والتعابير الاصطلاحية الحيّة.`,
    rules,
  };
}
