import path from "node:path";
import { isBritishLang, toBritishEnglishText, toBritishPronAr } from "./britishEnglish.ts";
import { resolvePhoneticForUiLang } from "./phoneticByUiEngine.ts";
import {
  cachePath,
  computePhoneticForText,
  isTargetForeignLang,
  normalizeTargetLang,
  readJsonFile,
  translateUniqueStrings,
  writeJsonFile,
  type SupportedForeignLang,
} from "./targetLangService.ts";
import {
  localizeMeaningListAsync,
  normalizeUiLang,
} from "./uiContentLocalizer.ts";
import { EXTRA_PLACEMENT_BANK, type SeedPlacementItem } from "./placementExtraBank.ts";

export type PlacementSkill =
  | "cloze"
  | "listening"
  | "reorder"
  | "typing"
  | "reading"
  | "nuance";

export type PlacementTestMode = "adaptive" | "level" | "full";

export interface PlacementQuestionPayload {
  id: string;
  level: number;
  cefrCode: string;
  skill: PlacementSkill;
  kind: "word" | "sentence";
  instructionAr: string;
  prompt: string;
  passage?: string;
  passagePron?: string;
  audioText?: string;
  pron: string;
  meaningCue?: string;
  posTag?: string;
  scrambledWords?: string[];
  helperChips?: string[];
  hintText?: string;
  answer: string;
  acceptedAnswers?: string[];
  options: string[];
  explanationAr: string;
  reviewDraft: {
    target: string;
    meaningAr: string;
    pron: string;
  };
}

const CEFR_CODES = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
const PLACEMENT_SKILLS: PlacementSkill[] = [
  "cloze",
  "listening",
  "reorder",
  "typing",
  "reading",
  "nuance",
];

/**
 * 36 authentic, CEFR-calibrated questions (6 levels A1..C2 × 6 distinct linguistic skills).
 * Every question tests real contextual grammar, listening inference, sentence construction,
 * active written recall, reading comprehension, or register/nuance mastery.
 */
const SEED_PLACEMENT_BANK: SeedPlacementItem[] = [
  // ======================= LEVEL 0 — A1 (Beginner) =======================
  {
    id: "pt-a1-cloze",
    level: 0,
    skill: "cloze",
    kind: "sentence",
    instructionAr: "أكمل الجملة بالكلمة المناسبة للسياق والزمن:",
    targetPrompt: "My brother ______ in a small bakery near our house.",
    targetAudio: "My brother works in a small bakery near our house.",
    targetClozeFilledSentence: "My brother works in a small bakery near our house.",
    basePronAr: "ماي بْرَذَر وُركْس إن أَ سْمول بَيْكَري نِير آوَر هاوس",
    answerAr: "works",
    answerEn: "works",
    optionsEn: ["works", "sleeps", "breaks", "swims"],
    optionsAr: ["works", "sleeps", "breaks", "swims"],
    optionsAreTargetLang: true,
    posTagAr: "فعل مضارع",
    explanationAr: "نستخدم الفعل «works» (يعمل) لأن السياق يصف مكان عمل الأخ في مخبز.",
    explanationEn: "We use 'works' because the sentence describes where the brother works.",
    reviewTargetEn: "My brother works in a small bakery.",
    reviewMeaningAr: "يعمل أخي في مخبز صغير.",
  },
  {
    id: "pt-a1-listening",
    level: 0,
    skill: "listening",
    kind: "sentence",
    instructionAr: "استمع للجملة دون قراءة النص، ثم اختر المعنى المطابق:",
    targetPrompt: "Excuse me, what time does the morning train leave?",
    targetAudio: "Excuse me, what time does the morning train leave?",
    basePronAr: "إكسكيوز مي، وَت تايم دَز ذَ مورنِنْغ تْرَين ليف؟",
    answerAr: "عفواً، في أي ساعة يغادر قطار الصباح؟",
    answerEn: "Excuse me, when does the morning train depart?",
    optionsAr: [
      "عفواً، في أي ساعة يغادر قطار الصباح؟",
      "من فضلك، أين تقع محطة الحافلات الجديدة؟",
      "هل تشتري تذكرة العودة في المساء؟",
      "كم سعر كوب القهوة في هذا المقهى؟",
    ],
    optionsEn: [
      "Excuse me, when does the morning train depart?",
      "Please, where is the new bus station?",
      "Are you buying a return ticket in the evening?",
      "How much is a cup of coffee at this café?",
    ],
    explanationAr: "سمعت سؤالاً عن وقت مغادرة قطار الصباح (what time ... morning train leave).",
    explanationEn: "The speaker asks for the departure time of the morning train.",
    reviewTargetEn: "What time does the morning train leave?",
    reviewMeaningAr: "في أي ساعة يغادر قطار الصباح؟",
  },
  {
    id: "pt-a1-reorder",
    level: 0,
    skill: "reorder",
    kind: "sentence",
    instructionAr: "رتّب الكلمات التالية لتكوين جملة صحيحة:",
    targetPrompt: "I always drink warm tea after breakfast.",
    targetReorderSentence: "I always drink warm tea after breakfast.",
    targetAudio: "I always drink warm tea after breakfast.",
    meaningCueAr: "أنا دائماً أشرب شاياً دافئاً بعد الفطور.",
    meaningCueEn: "I always drink warm tea after breakfast.",
    basePronAr: "آي أولْوِيز دْرِنك وورْم تي آفْتَر بْرِكْفَسْت",
    answerAr: "I always drink warm tea after breakfast.",
    answerEn: "I always drink warm tea after breakfast.",
    optionsAr: [],
    explanationAr: "ترتيب الجملة الصحيح يبدأ بالفاعل ثم ظرف التكرار والفعل فالمفعول والزمان.",
    explanationEn: "Natural word order places the subject, frequency adverb, verb, object, then time.",
    reviewTargetEn: "I always drink warm tea after breakfast.",
    reviewMeaningAr: "أنا دائماً أشرب شاياً دافئاً بعد الفطور.",
  },
  {
    id: "pt-a1-typing",
    level: 0,
    skill: "typing",
    kind: "word",
    instructionAr: "اكتب الكلمة المفقودة لإكمال الجملة بناءً على معناها:",
    targetPrompt: "Please open the ______ because the room is very hot.",
    targetAudio: "Please open the window because the room is very hot.",
    targetTypingAnswer: "window",
    targetTypingDistractors: ["door", "water", "table"],
    meaningCueAr: "النافذة",
    meaningCueEn: "window",
    posTagAr: "اسم مفرد",
    basePronAr: "وِنْدَو",
    answerAr: "window",
    answerEn: "window",
    optionsAr: [],
    explanationAr: "الكلمة المطلوبة هي «window» بمعنى نافذة.",
    explanationEn: "'window' completes the request naturally because the room is hot.",
    reviewTargetEn: "Please open the window.",
    reviewMeaningAr: "من فضلك افتح النافذة.",
  },
  {
    id: "pt-a1-reading",
    level: 0,
    skill: "reading",
    kind: "sentence",
    instructionAr: "اقرأ النص القصير ثم أجب عن سؤال الفهم:",
    targetPassage:
      "Sara wakes up at seven o'clock every Saturday. She puts on her blue shoes and walks to the green park with her little dog. On the way home, she buys fresh bread for her family.",
    targetPrompt: "لماذا تخرج سارة صباح كل سبت؟",
    promptIsArabicUi: true,
    targetAudio:
      "Sara wakes up at seven o'clock every Saturday. She walks to the green park with her little dog.",
    basePronAr: "سارة وَيْكس أَب آت سيفِن أُوكلوك إيفْري ساتَرداي...",
    answerAr: "لتتمشى في الحديقة الخضراء مع كلبها الصغير ثم تشتري خبزاً طازجاً",
    answerEn: "To walk in the green park with her little dog and buy fresh bread",
    optionsAr: [
      "لتتمشى في الحديقة الخضراء مع كلبها الصغير ثم تشتري خبزاً طازجاً",
      "لتذهب إلى محطة القطار وتلتقي بزملائها في المدرسة",
      "لتشتري حذاءً أزرق جديداً من السوق الكبير",
      "لتنظف الغرفة طوال اليوم مع أخيها الأكبر",
    ],
    optionsEn: [
      "To walk in the green park with her little dog and buy fresh bread",
      "To go to the train station and meet her school classmates",
      "To buy new blue shoes from the big market",
      "To clean her room all day with her older brother",
    ],
    explanationAr: "ذكر النص بوضوح أنها تمشي إلى الحديقة مع كلبها وتشتري خبزاً في طريق العودة.",
    explanationEn: "The passage states she walks to the park with her dog and buys bread on the way home.",
    reviewTargetEn: "She walks to the green park and buys fresh bread.",
    reviewMeaningAr: "تمشي إلى الحديقة الخضراء وتشتري خبزاً طازجاً.",
  },
  {
    id: "pt-a1-nuance",
    level: 0,
    skill: "nuance",
    kind: "sentence",
    instructionAr: "اختر التفسير الصحيح لهذا التعبير في المحادثة:",
    targetPrompt: "Wait a moment, I am not ready to leave yet.",
    targetAudio: "Wait a moment, I am not ready to leave yet.",
    basePronAr: "وَيت أَ مومِنْت، آي آم نُت ريدي تو ليف يِت",
    answerAr: "يطلب المتحدث التمهّل قليلاً لأنه ما زال يستعد للمغادرة",
    answerEn: "The speaker asks to wait a moment because they are still getting ready",
    optionsAr: [
      "يطلب المتحدث التمهّل قليلاً لأنه ما زال يستعد للمغادرة",
      "يؤكد المتحدث أنه وصل إلى وجهته قبل الموعد",
      "يعتذر المتحدث عن نسيان تذكرة السفر في المنزل",
      "يقترح المتحدث تأجيل الرحلة إلى الأسبوع القادم",
    ],
    optionsEn: [
      "The speaker asks to wait a moment because they are still getting ready",
      "The speaker confirms arriving ahead of schedule",
      "The speaker apologizes for leaving the ticket at home",
      "The speaker suggests postponing the trip until next week",
    ],
    explanationAr: "تعبير «not ready ... yet» يعني «ليس مستعداً بعد» مع طلب الانتظار لحظة.",
    explanationEn: "'Not ready yet' means still preparing and needing a little more time.",
    reviewTargetEn: "I am not ready to leave yet.",
    reviewMeaningAr: "لست مستعداً للمغادرة بعد.",
  },

  // ======================= LEVEL 1 — A2 (Elementary) =======================
  {
    id: "pt-a2-cloze",
    level: 1,
    skill: "cloze",
    kind: "sentence",
    instructionAr: "اختر أداة الربط الصحيحة التي تكمل معنى الجملة:",
    targetPrompt: "We stayed indoors yesterday evening ______ it started raining heavily.",
    targetAudio: "We stayed indoors yesterday evening because it started raining heavily.",
    targetClozeFilledSentence: "We stayed indoors yesterday evening because it started raining heavily.",
    basePronAr: "وي سْتَيْد إنْدورز يَسْتَرداي إيفْنِنْغ بيكوز إت سْتارتِد رَيْنِنْغ هيفِلي",
    answerAr: "because",
    answerEn: "because",
    optionsEn: ["because", "between", "under", "already"],
    optionsAr: ["because", "between", "under", "already"],
    optionsAreTargetLang: true,
    posTagAr: "أداة تعليل",
    explanationAr: "الجملة الثانية تفسّر سبب البقاء في المنزل، لذلك نستخدم «because» (لأن).",
    explanationEn: "'Because' introduces the reason why they stayed indoors.",
    reviewTargetEn: "We stayed indoors because it rained heavily.",
    reviewMeaningAr: "بقينا في الداخل لأن المطر هطل بغزارة.",
  },
  {
    id: "pt-a2-listening",
    level: 1,
    skill: "listening",
    kind: "sentence",
    instructionAr: "استمع جيداً للرسالة الصوتية واختر المعلومة الدقيقة:",
    targetPrompt: "I forgot my umbrella at your office, so could you bring it tomorrow?",
    targetAudio: "I forgot my umbrella at your office, so could you bring it tomorrow?",
    basePronAr: "آي فورغَت ماي أَمبْريلا آت يور أوفِس، سو كود يو بْرِنْغ إت تومورو؟",
    answerAr: "نسي مظلته في مكتبك ويطلب إحضارها غداً",
    answerEn: "Forgot their umbrella at your office and asks you to bring it tomorrow",
    optionsAr: [
      "نسي مظلته في مكتبك ويطلب إحضارها غداً",
      "اشترى مظلة جديدة من المتجر القريب من المكتب",
      "سيغادر المكتب مبكراً اليوم بسبب العاصفة",
      "يتساءل إن كان المكتب مفتوحاً صباح الجمعة",
    ],
    optionsEn: [
      "Forgot their umbrella at your office and asks you to bring it tomorrow",
      "Bought a new umbrella from the shop near the office",
      "Will leave the office early today because of the storm",
      "Wonders whether the office is open Friday morning",
    ],
    explanationAr: "المتحدث ذكر «forgot my umbrella at your office» وطلب «bring it tomorrow».",
    explanationEn: "The speaker mentions leaving the umbrella at your office and needing it tomorrow.",
    reviewTargetEn: "Could you bring it tomorrow?",
    reviewMeaningAr: "هل يمكنك إحضارها غداً؟",
  },
  {
    id: "pt-a2-reorder",
    level: 1,
    skill: "reorder",
    kind: "sentence",
    instructionAr: "رتّب الكلمات لتكوين سؤال مهذّب ومضبوط:",
    targetPrompt: "Did you remember to send the email last night?",
    targetReorderSentence: "Did you remember to send the email last night?",
    targetAudio: "Did you remember to send the email last night?",
    meaningCueAr: "هل تذكّرت أن ترسل البريد الإلكتروني الليلة الماضية؟",
    meaningCueEn: "Did you remember to send the email last night?",
    basePronAr: "دِد يو ريمِمْبَر تو سِند ذي إيمَيل لاسْت نايت؟",
    answerAr: "Did you remember to send the email last night?",
    answerEn: "Did you remember to send the email last night?",
    optionsAr: [],
    explanationAr: "في السؤال بالماضي يبدأ التركيب بالفعل المساعد يليه الفاعل ثم الفعل الأساسي.",
    explanationEn: "Past simple questions place the auxiliary before the subject and base verb.",
    reviewTargetEn: "Did you remember to send the email?",
    reviewMeaningAr: "هل تذكرت إرسال البريد الإلكتروني؟",
  },
  {
    id: "pt-a2-typing",
    level: 1,
    skill: "typing",
    kind: "word",
    instructionAr: "اكتب الفعل الماضي المناسب لإكمال الجملة:",
    targetPrompt: "Last summer we ______ to a quiet village by the sea.",
    targetAudio: "Last summer we traveled to a quiet village by the sea.",
    targetTypingAnswer: "traveled",
    targetTypingDistractors: ["cooked", "waited", "dropped"],
    meaningCueAr: "سافرنا",
    meaningCueEn: "traveled",
    posTagAr: "فعل ماضٍ",
    basePronAr: "تْرافِلْد",
    answerAr: "traveled",
    answerEn: "traveled",
    optionsAr: [],
    explanationAr: "مع «Last summer» نحتاج فعلاً في الماضي البسيط بمعنى سافر: «traveled / travelled».",
    explanationEn: "'Last summer' requires past simple: 'traveled' (or 'travelled').",
    reviewTargetEn: "We traveled to a quiet village.",
    reviewMeaningAr: "سافرنا إلى قرية هادئة.",
  },
  {
    id: "pt-a2-reading",
    level: 1,
    skill: "reading",
    kind: "sentence",
    instructionAr: "اقرأ الموقف التالي واختر الاستنتاج الصحيح:",
    targetPassage:
      "Omar usually takes the bus to work at eight. On Tuesday, the street was closed for repairs, so he rented a city bicycle instead. He arrived ten minutes earlier than usual and decided to ride twice a week.",
    targetPrompt: "ماذا تعلّم عمر من تجربة يوم الثلاثاء؟",
    promptIsArabicUi: true,
    targetAudio:
      "On Tuesday, Omar rented a city bicycle instead of taking the bus. He arrived ten minutes earlier than usual.",
    basePronAr: "أون تيوزْداي، أومَر رينْتِد أَ سيتي بايسِكِل إنسْتيد...",
    answerAr: "أن الدراجة أوصلته أسرع من الحافلة فقرر استخدامها مرتين أسبوعياً",
    answerEn: "The bicycle got him there faster than the bus, so he chose to ride twice a week",
    optionsAr: [
      "أن الدراجة أوصلته أسرع من الحافلة فقرر استخدامها مرتين أسبوعياً",
      "أن الحافلة أسرع وسيلة للنقل عندما تكون الطرق مزدحمة",
      "أنه وصل متأخراً عشر دقائق لأن الشارع كان مغلقاً",
      "أنه قرر بيع دراجته والعمل من المنزل طوال الأسبوع",
    ],
    optionsEn: [
      "The bicycle got him there faster than the bus, so he chose to ride twice a week",
      "The bus is always faster even when streets are busy",
      "He arrived ten minutes late because the street was closed",
      "He decided to sell his bicycle and work from home all week",
    ],
    explanationAr: "وصل مبكراً بعشر دقائق مقارنة بالمعتاد وقرر ركوب الدراجة مرتين كل أسبوع.",
    explanationEn: "Arriving ten minutes earlier convinced him to commute by bike twice weekly.",
    reviewTargetEn: "He arrived earlier than usual.",
    reviewMeaningAr: "وصل أبكر من المعتاد.",
  },
  {
    id: "pt-a2-nuance",
    level: 1,
    skill: "nuance",
    kind: "sentence",
    instructionAr: "أي معنى يطابق قصد المتحدث في هذه الجملة؟",
    targetPrompt: "You don't have to pay for the bag; it comes free with every book.",
    targetAudio: "You don't have to pay for the bag; it comes free with every book.",
    basePronAr: "يو دونْت هاف تو باي فور ذَ باغ؛ إت كَمْز فْري وِذ إيفْري بوك",
    answerAr: "الحقيبة مجانية مع كل كتاب ولا يلزمك دفع ثمن إضافي لها",
    answerEn: "Paying for the bag isn't required because it's included free with each book",
    optionsAr: [
      "الحقيبة مجانية مع كل كتاب ولا يلزمك دفع ثمن إضافي لها",
      "يُمنع عليك شراء الحقيبة إذا لم تأخذ الكتاب أولاً",
      "يجب أن تدفع ثمن الحقيبة منفصلاً عن سعر الكتاب",
      "نفدت الحقائب المجانية من المتجر قبل نهاية اليوم",
    ],
    optionsEn: [
      "Paying for the bag isn't required because it's included free with each book",
      "You are forbidden from buying the bag without a book",
      "You must pay separately for the bag and the book",
      "Free bags ran out before the end of the day",
    ],
    explanationAr: "صيغة «don't have to» تعني عدم الوجوب أو عدم الاضطرار، وليس المنع.",
    explanationEn: "'Don't have to' expresses lack of obligation, not prohibition.",
    reviewTargetEn: "You don't have to pay for it.",
    reviewMeaningAr: "لا يتوجب عليك دفع ثمنها.",
  },

  // ======================= LEVEL 2 — B1 (Intermediate) =======================
  {
    id: "pt-b1-cloze",
    level: 2,
    skill: "cloze",
    kind: "sentence",
    instructionAr: "اختر الرابط التنازلي الصحيح للمعنى والسياق:",
    targetPrompt: "______ the directions were brief, everyone found the museum without trouble.",
    targetAudio: "Although the directions were brief, everyone found the museum without trouble.",
    targetClozeFilledSentence: "Although the directions were brief, everyone found the museum without trouble.",
    basePronAr: "أولْذَو ذَ دايرِكْشَنز وير بْريف، إيفْري وَن فاوند ذَ ميوزِيَم وِذاوت تْرَبِل",
    answerAr: "Although",
    answerEn: "Although",
    optionsEn: ["Although", "Unless", "Otherwise", "Instead"],
    optionsAr: ["Although", "Unless", "Otherwise", "Instead"],
    optionsAreTargetLang: true,
    posTagAr: "أداة ربط",
    explanationAr: "يوجد تضاد بين قِصَر الإرشادات ونجاح الجميع في الوصول، لذا نختار «Although» (رغم أن).",
    explanationEn: "'Although' connects two contrasting clauses naturally.",
    reviewTargetEn: "Although the directions were brief",
    reviewMeaningAr: "على الرغم من أن الإرشادات كانت موجزة",
  },
  {
    id: "pt-b1-listening",
    level: 2,
    skill: "listening",
    kind: "sentence",
    instructionAr: "استمع جيداً للجملة وحدّد القيد أو الشرط المذكور فيها:",
    targetPrompt: "Unless we leave within ten minutes, we are going to miss the opening speech.",
    targetAudio: "Unless we leave within ten minutes, we are going to miss the opening speech.",
    basePronAr: "أنْلِس وي ليف وِذِن تِن مِنِتْس، وي آر غوِنْغ تو مِس ذي أوبِنِنْغ سْبيتش",
    answerAr: "إذا لم نغادر خلال عشر دقائق فستفوتنا الكلمة الافتتاحية",
    answerEn: "If we don't leave within ten minutes, we'll miss the opening speech",
    optionsAr: [
      "إذا لم نغادر خلال عشر دقائق فستفوتنا الكلمة الافتتاحية",
      "لقد تأخر الخطاب الافتتاحي لمدة عشر دقائق إضافية",
      "يمكننا المغادرة بعد عشر دقائق من نهاية الحفل",
      "سنصل مبكرين قبل بدء الكلمة الافتتاحية بعشر دقائق",
    ],
    optionsEn: [
      "If we don't leave within ten minutes, we'll miss the opening speech",
      "The opening speech has been delayed by ten more minutes",
      "We can leave ten minutes after the ceremony ends",
      "We will arrive ten minutes before the opening speech",
    ],
    explanationAr: "كلمة «Unless» تساوي «إذا لم»، أي إن تأخرهم أكثر من 10 دقائق سيفوّت الافتتاحية.",
    explanationEn: "'Unless' means 'if not' — failing to leave soon causes missing the speech.",
    reviewTargetEn: "Unless we leave within ten minutes",
    reviewMeaningAr: "ما لم نغادر خلال عشر دقائق",
  },
  {
    id: "pt-b1-reorder",
    level: 2,
    skill: "reorder",
    kind: "sentence",
    instructionAr: "رتّب الكلمات لتكوين جملة متوسطة سليمة نحوياً:",
    targetPrompt: "She has been studying medicine since she moved here.",
    targetReorderSentence: "She has been studying medicine since she moved here.",
    targetAudio: "She has been studying medicine since she moved here.",
    meaningCueAr: "هي تدرس الطب منذ أن انتقلت إلى هنا.",
    meaningCueEn: "She has been studying medicine since she moved here.",
    basePronAr: "شي هاز بين سْتادينْغ مِيدِسِن سِنْس شي موفْد هير",
    answerAr: "She has been studying medicine since she moved here.",
    answerEn: "She has been studying medicine since she moved here.",
    optionsAr: [],
    explanationAr: "يربط زمن المضارع التام المستمر حدثاً مستمراً بنقطة بداية في الماضي عبر «since».",
    explanationEn: "Present perfect continuous connects an ongoing action to a past starting point.",
    reviewTargetEn: "since she moved here",
    reviewMeaningAr: "منذ أن انتقلت إلى هنا",
  },
  {
    id: "pt-b1-typing",
    level: 2,
    skill: "typing",
    kind: "word",
    instructionAr: "اكتب الكلمة الأدق لإكمال السياق المهني التالي:",
    targetPrompt: "Before making a final ______, let us listen to everyone's opinion.",
    targetAudio: "Before making a final decision, let us listen to everyone's opinion.",
    targetTypingAnswer: "decision",
    targetTypingDistractors: ["station", "question", "holiday"],
    meaningCueAr: "قرار",
    meaningCueEn: "decision",
    posTagAr: "اسم",
    basePronAr: "دِسِجَن",
    answerAr: "decision",
    answerEn: "decision",
    optionsAr: [],
    explanationAr: "المتلازمة اللفظية الطبيعية هي «make a final decision» (اتخاذ قرار نهائي).",
    explanationEn: "'Make a decision' is the natural collocation for choosing a course of action.",
    reviewTargetEn: "Before making a final decision",
    reviewMeaningAr: "قبل اتخاذ قرار نهائي",
  },
  {
    id: "pt-b1-reading",
    level: 2,
    skill: "reading",
    kind: "sentence",
    instructionAr: "اقرأ الفقرة التالية وحدّد الفكرة الضمنية الصحيحة:",
    targetPassage:
      "When Nadia opened her neighborhood repair shop, most customers expected quick replacements for broken screens. Instead, she patiently explained how small habits—like keeping chargers away from heat—prevented half the damage. Within six months, people began visiting her just to ask for advice before buying new devices.",
    targetPrompt: "كيف كسبت نادية ثقة سكان الحي؟",
    promptIsArabicUi: true,
    targetAudio:
      "Nadia patiently explained how small habits prevented half the damage, and people began visiting her for advice.",
    basePronAr: "نادية بَيْشَنتْلي إكْسْبْلَينْد هاو سْمول هابِتْس بْرِفِنْتِد...",
    answerAr: "بتركيزها على تثقيف الزبائن والوقاية من الأعطال وليس الإصلاح السريع فقط",
    answerEn: "By educating customers on preventing damage rather than only doing quick fixes",
    optionsAr: [
      "بتركيزها على تثقيف الزبائن والوقاية من الأعطال وليس الإصلاح السريع فقط",
      "بخفض أسعار الشاشات إلى النصف مقارنة بالمتاجر الأخرى",
      "بإطلاق متجر إلكتروني لبيع الهواتف المستعملة خارج الحي",
      "بتقليص ساعات العمل حتى ينتظر الزبائن دورهم أياماً",
    ],
    optionsEn: [
      "By educating customers on preventing damage rather than only doing quick fixes",
      "By cutting screen prices in half compared to other stores",
      "By launching an online shop selling used phones outside the neighborhood",
      "By reducing opening hours so customers had to wait days",
    ],
    explanationAr: "أوضحت للناس طرق الوقاية فصاروا يأتون لطلب نصيحتها قبل الشراء، ما يدل على الثقة.",
    explanationEn: "Her patient prevention tips earned trust, turning customers into advice seekers.",
    reviewTargetEn: "prevented half the damage",
    reviewMeaningAr: "منعت نصف الأضرار",
  },
  {
    id: "pt-b1-nuance",
    level: 2,
    skill: "nuance",
    kind: "sentence",
    instructionAr: "ماذا يستنتج المستمع من درجة الاحتمال في هذه الجملة؟",
    targetPrompt: "The lights in the studio are off, so the team must have finished filming early.",
    targetAudio: "The lights in the studio are off, so the team must have finished filming early.",
    basePronAr: "ذَ لايتْس إن ذَ سْتودْيو آر أوف، سو ذَ تيم مَسْت هاف فِنِشْد...",
    answerAr: "استنتاج شبه مؤكد بناءً على دليل واضح وهو إطفاء الأضواء",
    answerEn: "A strong logical conclusion based on clear evidence (lights are off)",
    optionsAr: [
      "استنتاج شبه مؤكد بناءً على دليل واضح وهو إطفاء الأضواء",
      "إلزام قانوني يفرض على الفريق مغادرة الاستوديو قبل الموعد",
      "تمنٍّ لم يتحقق بأن ينتهي التصوير قبل حلول الظلام",
      "شك ضعيف لأن الفريق ربما لم يبدأ التصوير أصلاً",
    ],
    optionsEn: [
      "A strong logical conclusion based on clear evidence (lights are off)",
      "A strict rule forcing the team to leave the studio early",
      "An unfulfilled wish that filming had ended before dark",
      "Doubt about whether filming ever started at all",
    ],
    explanationAr: "صيغة «must have + تصريف ثالث» تُعبّر عن استنتاج منطقي قوي من شاهد حالي.",
    explanationEn: "'Must have + past participle' expresses near-certain deduction from evidence.",
    reviewTargetEn: "they must have finished early",
    reviewMeaningAr: "لا بد أنهم أنهوا مبكراً",
  },

  // ======================= LEVEL 3 — B2 (Upper-Intermediate) =======================
  {
    id: "pt-b2-cloze",
    level: 3,
    skill: "cloze",
    kind: "sentence",
    instructionAr: "اختر الفعل الأنسب سياقياً لسياسة الشركة:",
    targetPrompt: "Due to the sudden supply delay, management decided to ______ the launch until Monday.",
    targetAudio: "Due to the sudden supply delay, management decided to postpone the launch until Monday.",
    targetClozeFilledSentence: "Due to the sudden supply delay, management decided to postpone the launch until Monday.",
    basePronAr: "ديو تو ذَ سَدَن سَبْلاي دِلاي، مانِجْمَنت دِسايدِد تو بوسْتْبون ذَ لونْتش",
    answerAr: "postpone",
    answerEn: "postpone",
    optionsEn: ["postpone", "expand", "decorate", "borrow"],
    optionsAr: ["postpone", "expand", "decorate", "borrow"],
    optionsAreTargetLang: true,
    posTagAr: "فعل رسمي",
    explanationAr: "التأخير المفاجئ في الإمداد يستدعي «postpone» أي تأجيل موعد الإطلاق.",
    explanationEn: "A supply delay naturally leads to postponing an event to a later date.",
    reviewTargetEn: "postpone the launch until Monday",
    reviewMeaningAr: "تأجيل الإطلاق حتى يوم الاثنين",
  },
  {
    id: "pt-b2-listening",
    level: 3,
    skill: "listening",
    kind: "sentence",
    instructionAr: "استمع للتصريح التالي وحدّد موقف المتحدث بدقة:",
    targetPrompt: "Had we checked the weather forecast earlier, we wouldn't have booked an outdoor venue.",
    targetAudio: "Had we checked the weather forecast earlier, we wouldn't have booked an outdoor venue.",
    basePronAr: "هاد وي تشِكت ذَ وِذَر فوركاسْت إيرْلِيَر، وي وودِنت هاف بوكت...",
    answerAr: "يشعر بالندم على حجز مكان مفتوح لأنه لم يراجع النشرة الجوية مسبقاً",
    answerEn: "Regrets booking an outdoor venue after failing to check the forecast first",
    optionsAr: [
      "يشعر بالندم على حجز مكان مفتوح لأنه لم يراجع النشرة الجوية مسبقاً",
      "يؤكد أن حجز القاعة المفتوحة كان الخيار الأفضل رغم التقلبات",
      "يقترح متابعة نشرة الطقس قبل حجز رحلة الأسبوع القادم",
      "يوضح أن المنظمين ألغوا النشرة الجوية بسبب تحسن الطقس",
    ],
    optionsEn: [
      "Regrets booking an outdoor venue after failing to check the forecast first",
      "Insists the outdoor venue was the smartest choice regardless of weather",
      "Suggests checking next week's forecast before planning a trip",
      "Explains organizers canceled the weather alert after skies cleared",
    ],
    explanationAr: "الشرط الثالث المقلوب «Had we checked... we wouldn't have» يدل على ندم على فعل ماضٍ.",
    explanationEn: "Inverted third conditional expresses regret over a past mistake.",
    reviewTargetEn: "Had we checked the forecast earlier",
    reviewMeaningAr: "لو كنا راجعنا نشرة الطقس أبكر",
  },
  {
    id: "pt-b2-reorder",
    level: 3,
    skill: "reorder",
    kind: "sentence",
    instructionAr: "رتّب الكلمات لتكوين جملة مركبة عالية الدقة:",
    targetPrompt: "Despite facing several obstacles, the engineers delivered the project on time.",
    targetReorderSentence: "Despite facing several obstacles, the engineers delivered the project on time.",
    targetAudio: "Despite facing several obstacles, the engineers delivered the project on time.",
    meaningCueAr: "رغم مواجهة عدة عقبات، سلّم المهندسون المشروع في الوقت المحدد.",
    meaningCueEn: "Despite facing several obstacles, the engineers delivered the project on time.",
    basePronAr: "دِسْبايت فَيْسِنْغ سِفْرَل أوبْسْتَكِلْز، ذي إنْجِنِيرْز دِلِفَرْد ذَ بْروجِكْت",
    answerAr: "Despite facing several obstacles, the engineers delivered the project on time.",
    answerEn: "Despite facing several obstacles, the engineers delivered the project on time.",
    optionsAr: [],
    explanationAr: "يتبع حرف الجر «Despite» اسم أو مصدر (facing obstacles) قبل الجملة الرئيسية.",
    explanationEn: "'Despite' is followed by a noun/gerund phrase rather than a full finite clause.",
    reviewTargetEn: "Despite facing several obstacles",
    reviewMeaningAr: "رغم مواجهة عدة عقبات",
  },
  {
    id: "pt-b2-typing",
    level: 3,
    skill: "typing",
    kind: "word",
    instructionAr: "اكتب الكلمة المناسبة لإكمال الجملة التالية:",
    targetPrompt: "Reliable public transport helps ______ traffic congestion across major cities.",
    targetAudio: "Reliable public transport helps reduce traffic congestion across major cities.",
    targetTypingAnswer: "reduce",
    targetTypingDistractors: ["increase", "invent", "ignore"],
    meaningCueAr: "يُقلّل / يخفّض",
    meaningCueEn: "reduce",
    posTagAr: "فعل أساسي",
    basePronAr: "رِديوس",
    answerAr: "reduce",
    answerEn: "reduce",
    optionsAr: [],
    explanationAr: "المتلازمة المتداولة في النصوص الرسمية هي «reduce traffic congestion» (تقليل الازدحام).",
    explanationEn: "'Reduce traffic congestion' is the standard B2 collocation.",
    reviewTargetEn: "helps reduce traffic congestion",
    reviewMeaningAr: "يساعد في تقليل الازدحام المروري",
  },
  {
    id: "pt-b2-reading",
    level: 3,
    skill: "reading",
    kind: "sentence",
    instructionAr: "اقرأ التحليل القصير وحدّد السبب الرئيسي المذكور:",
    targetPassage:
      "In a six-month trial across three hospitals, doctors replaced paper charts with voice-assisted tablets. Surprisingly, consultation times barely shrank; what truly improved was eye contact with patients, because physicians no longer spent half the appointment typing at a desk.",
    targetPrompt: "ما النتيجة المفاجئة التي كشفتها التجربة؟",
    promptIsArabicUi: true,
    targetAudio:
      "Surprisingly, consultation times barely shrank; what truly improved was eye contact with patients.",
    basePronAr: "سَربْرايزِنْغْلي، كَنسَلْتَيشَن تايمْز بَيرْلي شْرانْك...",
    answerAr: "تواصل الأطباء المباشر مع المرضى تحسّن بوضوح حتى مع ثبات مدة الكشف",
    answerEn: "Direct eye contact with patients improved markedly even though visit length barely changed",
    optionsAr: [
      "تواصل الأطباء المباشر مع المرضى تحسّن بوضوح حتى مع ثبات مدة الكشف",
      "قلّصت الأجهزة اللوحية وقت الكشف الطبي إلى أقل من النصف",
      "فضّل الأطباء العودة إلى الملفات الورقية بسبب أخطاء الصوت",
      "توقفت المستشفيات الثلاثة عن استقبال المراجعين أثناء التجربة",
    ],
    optionsEn: [
      "Direct eye contact with patients improved markedly even though visit length barely changed",
      "Tablets cut appointment lengths by more than half",
      "Doctors preferred returning to paper charts due to voice errors",
      "All three hospitals stopped accepting patients during the trial",
    ],
    explanationAr: "أوضح النص أن مدة الجلسة لم تتقلص كثيراً، لكن الأهم هو تحسن التواصل البصري مع المرضى.",
    explanationEn: "The key gain wasn't speed, it was stronger human attention and eye contact.",
    reviewTargetEn: "eye contact with patients improved",
    reviewMeaningAr: "تحسّن التواصل البصري مع المرضى",
  },
  {
    id: "pt-b2-nuance",
    level: 3,
    skill: "nuance",
    kind: "sentence",
    instructionAr: "اختر التوصيف الأدق لما تعنيه هذه العبارة:",
    targetPrompt: "Her criticism sounded sharp, yet it was meant constructively.",
    targetAudio: "Her criticism sounded sharp, yet it was meant constructively.",
    basePronAr: "هير كْرِتِسِزَم ساونْدِد شارْب، يِت إت وَز مِنت كَنستْرَكْتِفْلي",
    answerAr: "رغم حدة أسلوبها في النقد، كان هدفها الحقيقي التحسين والمساعدة",
    answerEn: "Even though her tone felt direct, her intention was to help improve the work",
    optionsAr: [
      "رغم حدة أسلوبها في النقد، كان هدفها الحقيقي التحسين والمساعدة",
      "كانت تقصد الإساءة المتعمدة وإنهاء التعاون مع الفريق",
      "تراجعت عن انتقاداتها لأنها لم تفهم تفاصيل المشروع",
      "مدحت العمل مجاملةً دون الإشارة إلى أي نقطة ضعف",
    ],
    optionsEn: [
      "Even though her tone felt direct, her intention was to help improve the work",
      "She meant to insult the team and stop cooperating",
      "She withdrew her feedback after failing to grasp the project",
      "She politely praised everything without spotting flaws",
    ],
    explanationAr: "الربط بين «sharp» و«yet ... constructively» يفرق بين حدة النبرة وحسن النية في التطوير.",
    explanationEn: "'Yet meant constructively' contrasts a blunt tone with supportive intent.",
    reviewTargetEn: "it was meant constructively",
    reviewMeaningAr: "كان القصد منه البناء والتحسين",
  },

  // ======================= LEVEL 4 — C1 (Advanced) =======================
  {
    id: "pt-c1-cloze",
    level: 4,
    skill: "cloze",
    kind: "sentence",
    instructionAr: "اختر الصفة الأكاديمية الأدق للوفاء بالمعنى:",
    targetPrompt: "Despite intense pressure from both sides, the committee remained strictly ______ throughout the inquiry.",
    targetAudio: "Despite intense pressure from both sides, the committee remained strictly impartial throughout the inquiry.",
    targetClozeFilledSentence: "Despite intense pressure from both sides, the committee remained strictly impartial throughout the inquiry.",
    basePronAr: "ذَ كَمِتي رِمَيْنْد سْتْرِكْتْلي إمبارْشَل ثْرواوْت ذي إنْكوايَري",
    answerAr: "impartial",
    answerEn: "impartial",
    optionsEn: ["impartial", "reckless", "reluctant", "obsolete"],
    optionsAr: ["impartial", "reckless", "reluctant", "obsolete"],
    optionsAreTargetLang: true,
    posTagAr: "صفة متقدمة",
    explanationAr: "في سياق الضغط من طرفين، الصفة الدقيقة هي «impartial» (محايدة ونزيهة).",
    explanationEn: "'Impartial' means fair and neutral despite pressure from opposing sides.",
    reviewTargetEn: "remained strictly impartial",
    reviewMeaningAr: "بقيت محايدة تماماً",
  },
  {
    id: "pt-c1-listening",
    level: 4,
    skill: "listening",
    kind: "sentence",
    instructionAr: "استمع بدقة للتصريح المتقدم ثم استخلص الرسالة الجوهرية:",
    targetPrompt: "Scarcely had the bridge reopened when engineers detected subtle vibrations along its central span.",
    targetAudio: "Scarcely had the bridge reopened when engineers detected subtle vibrations along its central span.",
    basePronAr: "سْكَيرْسْلي هاد ذَ بْرِدْج ريأوبَند وِن إنْجِنِيرْز دِتِكْتِد سَتِل فايبْرَيشَنز...",
    answerAr: "بمجرد إعادة فتح الجسر لاحظ المهندسون اهتزازات خفيفة في جزئه الأوسط",
    answerEn: "Almost immediately after reopening, engineers spotted slight vibrations in the middle section",
    optionsAr: [
      "بمجرد إعادة فتح الجسر لاحظ المهندسون اهتزازات خفيفة في جزئه الأوسط",
      "رفض المهندسون إعادة فتح الجسر قبل مرور عدة سنوات من الفحص",
      "أدت الاهتزازات العنيفة إلى انهيار الجسر قبل اكتمال أعمال الصيانة",
      "أعلن المهندسون خلو الجسر من أي عيوب بعد سنوات من إغلاقه",
    ],
    optionsEn: [
      "Almost immediately after reopening, engineers spotted slight vibrations in the middle section",
      "Engineers refused to reopen the bridge until years of testing passed",
      "Severe tremors destroyed the bridge before maintenance started",
      "Engineers certified the span completely defect-free after closing",
    ],
    explanationAr: "تُفيد بنية «Scarcely had ... when» التتابع الفوري؛ لم يكد يُفتح حتى رُصدت الاهتزازات.",
    explanationEn: "'Scarcely had... when' denotes one event following immediately on the heels of another.",
    reviewTargetEn: "detected subtle vibrations",
    reviewMeaningAr: "رصدوا اهتزازات طفيفة",
  },
  {
    id: "pt-c1-reorder",
    level: 4,
    skill: "reorder",
    kind: "sentence",
    instructionAr: "رتّب الكلمات لتكوين جملة متقدمة باستخدام التركيب المتوازن:",
    targetPrompt: "Far from resolving the debate, the new policy raised further questions.",
    targetReorderSentence: "Far from resolving the debate, the new policy raised further questions.",
    targetAudio: "Far from resolving the debate, the new policy raised further questions.",
    meaningCueAr: "بدلاً من حسم الجدل، أثارت السياسة الجديدة مزيداً من التساؤلات.",
    meaningCueEn: "Far from resolving the debate, the new policy raised further questions.",
    basePronAr: "فار فْروم رِزولْفِنْغ ذَ دِبَيت، ذَ نيو بولِسي رَيْزْد فَرْذَر كْوِسْتْشَنز",
    answerAr: "Far from resolving the debate, the new policy raised further questions.",
    answerEn: "Far from resolving the debate, the new policy raised further questions.",
    optionsAr: [],
    explanationAr: "تبدأ العبارة بأسلوب التوكيد النفيي «Far from + مصدر» لإبراز عكس النتيجة المتوقعة.",
    explanationEn: "'Far from + gerund' emphasizes that the actual outcome was the opposite.",
    reviewTargetEn: "Far from resolving the debate",
    reviewMeaningAr: "على النقيض تماماً من حسم الجدل",
  },
  {
    id: "pt-c1-typing",
    level: 4,
    skill: "typing",
    kind: "word",
    instructionAr: "اكتب المفردة المتقدمة التي تناسب هذا السياق التحليلي:",
    targetPrompt: "Even minor inaccuracies can ______ public trust in long-term scientific studies.",
    targetAudio: "Even minor inaccuracies can undermine public trust in long-term scientific studies.",
    targetTypingAnswer: "undermine",
    targetTypingDistractors: ["celebrate", "guarantee", "decorate"],
    meaningCueAr: "تقوّض / تُضعف",
    meaningCueEn: "undermine",
    posTagAr: "فعل رسمي",
    basePronAr: "أندَرماين",
    answerAr: "undermine",
    answerEn: "undermine",
    optionsAr: [],
    explanationAr: "الفعل الدقيق لزعزعة الثقة تدريجياً هو «undermine».",
    explanationEn: "'Undermine trust' is a high-frequency C1 academic collocation.",
    reviewTargetEn: "undermine public trust",
    reviewMeaningAr: "تقويض ثقة الجمهور",
  },
  {
    id: "pt-c1-reading",
    level: 4,
    skill: "reading",
    kind: "sentence",
    instructionAr: "اقرأ الفقرة النقدية واستنبط حجّة الكاتب الأساسية:",
    targetPassage:
      "Modern urban planners often praise dense transit corridors for cutting emissions, yet density alone fails when streets neglect shade, benches, and small neighborhood grocers. A district can boast three subway lines and still feel uninhabitable on foot if every ground floor is sealed behind blank glass.",
    targetPrompt: "ما الشرط الضروري الذي يغفله المخططون بحسب الفقرة؟",
    promptIsArabicUi: true,
    targetAudio:
      "Density alone fails when streets neglect shade, benches, and small neighborhood grocers.",
    basePronAr: "دِنْسِتي أَلون فايلْز وِن سْتْريتْس نِغْلِكْت شَيد...",
    answerAr: "أن جودة تفاصيل المشاة والخدمات الأرضية لا تقل أهمية عن كثافة المواصلات",
    answerEn: "Street-level walkability and local amenities matter just as much as transit density",
    optionsAr: [
      "أن جودة تفاصيل المشاة والخدمات الأرضية لا تقل أهمية عن كثافة المواصلات",
      "أن مترو الأنفاق يرفع انبعاثات المدن أكثر من السيارات الخاصة",
      "أن الواجهات الزجاجية المغلقة تجعل الشوارع أكثر دفئاً وحيوية للمشاة",
      "أن تقليل محطات المترو في الأحياء هو الحل الوحيد لخفض التلوث",
    ],
    optionsEn: [
      "Street-level walkability and local amenities matter just as much as transit density",
      "Subway systems emit more carbon than private cars",
      "Blank glass ground floors make streets warmer and livelier",
      "Cutting subway lines is the best way to curb pollution",
    ],
    explanationAr: "يؤكد الكاتب أن الكثافة وحدها تفشل إذا خلت الشوارع من الظل والمقاعد والمتاجر القريبة.",
    explanationEn: "The author argues transit density must be paired with human-scale street design.",
    reviewTargetEn: "density alone fails",
    reviewMeaningAr: "الكثافة وحدها لا تكفي",
  },
  {
    id: "pt-c1-nuance",
    level: 4,
    skill: "nuance",
    kind: "sentence",
    instructionAr: "ميّز المعنى الدقيق لدرجة الاتفاق أو التحفظ في هذا الأسلوب:",
    targetPrompt: "I am by no means convinced that automating every desk role will save money.",
    targetAudio: "I am by no means convinced that automating every desk role will save money.",
    basePronAr: "آي آم باي نو مينْز كَنفِنْست ذات أوتومَيتِنْغ إيفْري رول وِل سَيف مَني",
    answerAr: "رفض تام ومؤكّد لفكرة أن أتمتة كل الوظائف المكتبية ستوفر المال",
    answerEn: "Strong skepticism — completely unconvinced that full automation cuts costs",
    optionsAr: [
      "رفض تام ومؤكّد لفكرة أن أتمتة كل الوظائف المكتبية ستوفر المال",
      "تردد بسيط مع ميل واضح لتأييد الأتمتة الشاملة حالاً",
      "قناعة راسخة بأن التوفير المالي مضمون من الشهر الأول",
      "موافقة مشروطة بتقليص عدد أجهزة الحاسوب داخل المكتب",
    ],
    optionsEn: [
      "Strong skepticism — completely unconvinced that full automation cuts costs",
      "Mild hesitation with clear enthusiasm for full automation",
      "Firm belief that financial savings begin in month one",
      "Conditional approval pending fewer computers in the office",
    ],
    explanationAr: "تعبير «by no means» يشدّد النفي ويعني «بأي حال من الأحوال / على الإطلاق».",
    explanationEn: "'By no means' acts as an emphatic negative meaning 'not at all'.",
    reviewTargetEn: "I am by no means convinced",
    reviewMeaningAr: "لست مقتنعاً على الإطلاق",
  },

  // ======================= LEVEL 5 — C2 (Mastery) =======================
  {
    id: "pt-c2-cloze",
    level: 5,
    skill: "cloze",
    kind: "sentence",
    instructionAr: "اختر المفردة الأدق أسلوباً ودلالة لإكمال الجملة الفكرية:",
    targetPrompt: "What begins as a modest compromise can, over decades, ______ into an unexamined tradition.",
    targetAudio: "What begins as a modest compromise can, over decades, calcify into an unexamined tradition.",
    targetClozeFilledSentence: "What begins as a modest compromise can, over decades, calcify into an unexamined tradition.",
    basePronAr: "وَات بِغِنْز آز أَ مودِسْت كومبْرومايز كان كالْسِفاي إنْتو أن إغْزامِند تْرادِشَن",
    answerAr: "calcify",
    answerEn: "calcify",
    optionsEn: ["calcify", "evaporate", "improvised", "postpone"],
    optionsAr: ["calcify", "evaporate", "improvised", "postpone"],
    optionsAreTargetLang: true,
    posTagAr: "فعل مجازي رفيع",
    explanationAr: "يُستخدم «calcify into» مجازياً للدلالة على تصلّب فكرة مرنة وتحولها لعادة جامدة لا تُناقش.",
    explanationEn: "'Calcify' metaphorically means hardening into something rigid and unquestioned.",
    reviewTargetEn: "calcify into an unexamined tradition",
    reviewMeaningAr: "تتصلّب لتصبح تقليداً غير مُناقش",
  },
  {
    id: "pt-c2-listening",
    level: 5,
    skill: "listening",
    kind: "sentence",
    instructionAr: "استمع للعبارة الأدبية المتقدمة وحدّد الدلالة البلاغية المقصودة:",
    targetPrompt: "His apparent candor served less to illuminate the truth than to disarm his critics.",
    targetAudio: "His apparent candor served less to illuminate the truth than to disarm his critics.",
    basePronAr: "هِز أبَيرَنت كانْدَر سَيرفْد لِس تو إلومِنَيت ذَ تْروث ذان تو دِسْآرْم هِز كْرِتِكْس",
    answerAr: "صراحته الظاهرية كانت وسيلة لنزع سلاح منتقديه أكثر من سعيها لكشف الحقيقة",
    answerEn: "His show of frankness was aimed more at neutralizing critics than revealing truth",
    optionsAr: [
      "صراحته الظاهرية كانت وسيلة لنزع سلاح منتقديه أكثر من سعيها لكشف الحقيقة",
      "كشفت صراحته المطلقة كل الحقائق الخفية دون أي غرض سياسي",
      "أشعل أسلوبه الغامض غضب المنتقدين وزاد من حدة المواجهة",
      "رفض الحديث علناً مخافة أن يستغل الخصوم اعترافاته",
    ],
    optionsEn: [
      "His show of frankness was aimed more at neutralizing critics than revealing truth",
      "His absolute frankness revealed every hidden truth without agenda",
      "His obscure tone provoked critics into a fiercer conflict",
      "He declined to speak publicly lest rivals use his words",
    ],
    explanationAr: "بنية «served less to X than to Y» تقلل من X وتبرز أن الدافع الحقيقي هو Y (نزع ذرائع الخصوم).",
    explanationEn: "'Served less to X than to Y' emphasizes Y as the real motive behind an appearance.",
    reviewTargetEn: "to disarm his critics",
    reviewMeaningAr: "لنزع حجة منتقديه",
  },
  {
    id: "pt-c2-reorder",
    level: 5,
    skill: "reorder",
    kind: "sentence",
    instructionAr: "رتّب الكلمات لتكوين عبارة رصينة بالمستوى الإتقاني:",
    targetPrompt: "Eloquent though the essay was, its core premise remained unsubstantiated.",
    targetReorderSentence: "Eloquent though the essay was, its core premise remained unsubstantiated.",
    targetAudio: "Eloquent though the essay was, its core premise remained unsubstantiated.",
    meaningCueAr: "ورغم بلاغة المقال، بقيت فرضيته الأساسية بلا برهان.",
    meaningCueEn: "Eloquent though the essay was, its core premise remained unsubstantiated.",
    basePronAr: "إلوكوَنت ذَو ذي إسَاي وَز، إتْس كور بْرِمِس رِمَيْنْد أنْسَبْستانْشِيَيتِد",
    answerAr: "Eloquent though the essay was, its core premise remained unsubstantiated.",
    answerEn: "Eloquent though the essay was, its core premise remained unsubstantiated.",
    optionsAr: [],
    explanationAr: "تُظهر الصيغة المقدمة «الصفة + though + الفاعل + الفعل» أسلوباً أدبياً رفيعاً للتنازل.",
    explanationEn: "Fronted 'Adjective + though + subject + verb' is an elegant C2 concessive structure.",
    reviewTargetEn: "its core premise remained unsubstantiated",
    reviewMeaningAr: "بقيت فرضيته الأساسية غير مدعومة بدليل",
  },
  {
    id: "pt-c2-typing",
    level: 5,
    skill: "typing",
    kind: "word",
    instructionAr: "اكتب المفردة الدقيقة التي تلخّص هذه الفكرة المجردة:",
    targetPrompt: "Critics praised the novel's quiet restraint and total lack of ______.",
    targetAudio: "Critics praised the novel's quiet restraint and total lack of pretension.",
    targetTypingAnswer: "pretension",
    targetTypingDistractors: ["punctuality", "permission", "agriculture"],
    meaningCueAr: "التصنّع / الادّعاء",
    meaningCueEn: "pretension",
    posTagAr: "اسم معنوي",
    basePronAr: "بْرِتِنْشَن",
    answerAr: "pretension",
    answerEn: "pretension",
    optionsAr: [],
    explanationAr: "مقابل الضبط الهادئ («quiet restraint») يأتي غياب «pretension» (التكلّف والادعاء).",
    explanationEn: "'Lack of pretension' matches 'quiet restraint' in C2 literary criticism.",
    reviewTargetEn: "total lack of pretension",
    reviewMeaningAr: "خلوّ تام من التصنّع والادعاء",
  },
  {
    id: "pt-c2-reading",
    level: 5,
    skill: "reading",
    kind: "sentence",
    instructionAr: "اقرأ النص الفلسفي القصير وحدّد المفارقة المقصودة فيه:",
    targetPassage:
      "Every archive pretends to neutrality, yet its very shelves confess a prior judgment: what was deemed worth binding in linen survives to testify, while the ephemeral—handbills, kitchen ledgers, marginal doubts—dissolves without an advocate. History listens hardest to whatever arrived well dressed.",
    targetPrompt: "ما الانتقاد الدقيق الذي يوجّهه الكاتب لفكرة «حياد الأرشيف»؟",
    promptIsArabicUi: true,
    targetAudio:
      "Every archive pretends to neutrality, yet its shelves confess a prior judgment of what deserved to survive.",
    basePronAr: "إيفْري أركايف بْرِتِنْدْز تو نيوترالِتي، يِت إتْس شِلْفْز كَنفِس...",
    answerAr: "أن مجرد اختيار ما يُحفظ وما يُهمل يحكم سلفاً على ما يسمعه التاريخ لاحقاً",
    answerEn: "Choosing what gets preserved already shapes history before anyone reads the archive",
    optionsAr: [
      "أن مجرد اختيار ما يُحفظ وما يُهمل يحكم سلفاً على ما يسمعه التاريخ لاحقاً",
      "أن الكتب المجلدة بالكتان تتلف أسرع من المنشورات اليومية العابرة",
      "أن أمناء المكتبات يرفضون تدوين الملاحظات على هوامش الدفاتر القديمة",
      "أن التاريخ ينحاز فقط للوثائق التي تخلو من أي أختام أو تجليد رسمي",
    ],
    optionsEn: [
      "Choosing what gets preserved already shapes history before anyone reads the archive",
      "Linen-bound volumes decay faster than loose handbills and kitchen ledgers",
      "Archivists refuse to catalog handwritten notes inside household books",
      "History listens mainly to uncataloged fragments without formal binding",
    ],
    explanationAr: "ينبه الكاتب إلى أن الانتقاء المسبق بين الوثائق يخلق انحيازاً صامتاً في الذاكرة التاريخية.",
    explanationEn: "The metaphor of arriving 'well dressed' critiques curation bias in historical records.",
    reviewTargetEn: "its shelves confess a prior judgment",
    reviewMeaningAr: "تعترف رفوفه بحكمٍ مسبق",
  },
  {
    id: "pt-c2-nuance",
    level: 5,
    skill: "nuance",
    kind: "sentence",
    instructionAr: "حدّد التفسير الأدق للنبرة البلاغية في هذه العبارة:",
    targetPrompt: "To call the merger seamless would be a generous reading of events.",
    targetAudio: "To call the merger seamless would be a generous reading of events.",
    basePronAr: "تو كول ذَ ميرْجَر سيمْلِس وود بي أَ جِنَرَس ريدِنْغ أوف إيفِنْتْس",
    answerAr: "تهذيب ساخر يدل على أن الاندماج واجه في الواقع تعثراً ومشاكل واضحة",
    answerEn: "Polite understatement implying the merger was actually rough and troubled",
    optionsAr: [
      "تهذيب ساخر يدل على أن الاندماج واجه في الواقع تعثراً ومشاكل واضحة",
      "إشادة صريحة بنجاح الاندماج وخلوه من أي عوائق إدارية",
      "مقترح لكتابة تقرير أطول يمدح كرم الجهات المنظمة",
      "اعتراف بأن المتحدث لم يطلع بعد على تفاصيل الاندماج",
    ],
    optionsEn: [
      "Polite understatement implying the merger was actually rough and troubled",
      "Direct praise confirming the merger proceeded without friction",
      "A suggestion to write a longer report praising the organizers",
      "An admission that the speaker hasn't read the merger details yet",
    ],
    explanationAr: "عبارة «a generous reading» هي تلطيف بريطاني/أدبي ساخر يعني أن الوصف الإيجابي مبالغ فيه جداً.",
    explanationEn: "'A generous reading' is classic understatement signaling the reality was much worse.",
    reviewTargetEn: "would be a generous reading of events",
    reviewMeaningAr: "سيكون قراءة متساهلة جداً لما حدث",
  },
];

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  const out = [...arr];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = out.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function splitTargetTokens(sentence: string, lang: string): string[] {
  const base = normalizeTargetLang(lang).split("-")[0];
  const clean = sentence.trim();
  if (!clean) return [];
  if (
    (base === "ja" || base === "zh" || base === "yue" || base === "th") &&
    typeof Intl !== "undefined" &&
    "Segmenter" in Intl
  ) {
    try {
      const Seg = Intl.Segmenter as unknown as new (
        locale: string,
        opts: { granularity: string },
      ) => { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> };
      const loc = base === "zh" || base === "yue" ? "zh-CN" : base === "th" ? "th" : "ja";
      const segs = [...new Seg(loc, { granularity: "word" }).segment(clean)]
        .map((s) => s.segment.trim())
        .filter(Boolean);
      if (segs.length >= 2) return segs;
    } catch {
      // fall through
    }
  }
  return clean.split(/\s+/).filter(Boolean);
}

const ALL_PLACEMENT_BANK: SeedPlacementItem[] = [
  ...SEED_PLACEMENT_BANK,
  ...EXTRA_PLACEMENT_BANK,
];

interface LocalizedPlacementItem {
  id: string;
  prompt: string;
  passage?: string;
  audioText?: string;
  pron: string;
  passagePron?: string;
  reorderSentence?: string;
  typingAnswer?: string;
  typingDistractors?: string[];
  optionsTarget?: string[];
  reviewTarget: string;
}

interface PersistedPlacementLangBankV4 {
  schemaVersion: number;
  lang: string;
  byId: Record<string, LocalizedPlacementItem>;
}

const MEM_LANG_BANK = new Map<string, PersistedPlacementLangBankV4>();
const IN_FLIGHT_LANG_BANK = new Map<string, Promise<Map<string, LocalizedPlacementItem>>>();

async function getLocalizedLangItems(
  lang: string,
  neededItems: SeedPlacementItem[],
): Promise<Map<string, LocalizedPlacementItem> | null> {
  if (!isTargetForeignLang(lang)) return null;
  const fLang = lang as SupportedForeignLang;

  let bank = MEM_LANG_BANK.get(fLang);
  const diskFile = cachePath(fLang, "placement-v4.json");
  if (!bank) {
    const disk = readJsonFile<PersistedPlacementLangBankV4>(diskFile);
    if (disk && disk.schemaVersion === 4 && disk.byId && typeof disk.byId === "object") {
      bank = disk;
      MEM_LANG_BANK.set(fLang, bank);
    } else {
      bank = { schemaVersion: 4, lang: fLang, byId: {} };
      MEM_LANG_BANK.set(fLang, bank);
    }
  }

  const missing = neededItems.filter((s) => !bank!.byId[s.id]);
  if (missing.length === 0) {
    return new Map(Object.entries(bank.byId));
  }

  const inflightKey = `${fLang}:${missing.map((m) => m.id).sort().join(",")}`;
  const inflight = IN_FLIGHT_LANG_BANK.get(inflightKey);
  if (inflight) return inflight;

  const BLANK_SENTINEL = "777";
  const encodeBlank = (t: string) => t.replace(/______/g, BLANK_SENTINEL);
  const decodeBlank = (t: string, fallbackAns?: string) => {
    let out = t.replace(/\s*777\s*/g, " ______ ").replace(/\.{4,}|_{2,}/g, "______").trim();
    if (!out.includes("______") && fallbackAns && fallbackAns.length >= 2) {
      const esc = fallbackAns.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const replaced = out.replace(new RegExp(esc, "i"), "______");
      out = replaced !== out ? replaced : `${out} ______`;
    }
    return out;
  };

  const job = (async (): Promise<Map<string, LocalizedPlacementItem>> => {
    const stringsToTranslate: string[] = [];
    for (const s of missing) {
      if (!s.promptIsArabicUi && s.targetPrompt) {
        stringsToTranslate.push(
          s.skill === "cloze" || s.skill === "typing"
            ? encodeBlank(s.targetPrompt)
            : s.targetPrompt,
        );
      }
      if (s.targetPassage) stringsToTranslate.push(s.targetPassage);
      if (s.targetAudio) stringsToTranslate.push(s.targetAudio);
      if (s.targetReorderSentence) stringsToTranslate.push(s.targetReorderSentence);
      if (s.targetTypingAnswer) stringsToTranslate.push(s.targetTypingAnswer);
      if (s.targetTypingDistractors) stringsToTranslate.push(...s.targetTypingDistractors);
      if (s.optionsAreTargetLang && s.optionsEn) stringsToTranslate.push(...s.optionsEn);
      if (s.reviewTargetEn) stringsToTranslate.push(s.reviewTargetEn);
    }

    const translated = await translateUniqueStrings(stringsToTranslate, fLang, {
      chunkSize: 32,
      concurrency: 4,
    });

    const getTr = (en?: string): string => {
      if (!en) return "";
      return translated.get(en)?.text?.trim() || en;
    };

    const newlyLocalized = await Promise.all(
      missing.map(async (s): Promise<LocalizedPlacementItem> => {
        const passage = s.targetPassage ? getTr(s.targetPassage) : undefined;
        const audioText = s.targetAudio ? getTr(s.targetAudio) : undefined;
        const reorderSentence = s.targetReorderSentence
          ? getTr(s.targetReorderSentence)
          : undefined;
        const typingAnswer = s.targetTypingAnswer ? getTr(s.targetTypingAnswer) : undefined;
        const typingDistractors = s.targetTypingDistractors?.map((d) => getTr(d));
        const optionsTarget = s.optionsAreTargetLang
          ? (s.optionsEn ?? []).map((o) => getTr(o))
          : undefined;
        const rawPromptTr = s.promptIsArabicUi
          ? s.targetPrompt
          : getTr(
              s.skill === "cloze" || s.skill === "typing"
                ? encodeBlank(s.targetPrompt)
                : s.targetPrompt,
            );
        const prompt =
          s.skill === "cloze" || s.skill === "typing"
            ? decodeBlank(rawPromptTr, typingAnswer || optionsTarget?.[0])
            : rawPromptTr;
        const reviewTarget = getTr(s.reviewTargetEn);

        const pronSource =
          s.skill === "typing"
            ? typingAnswer || prompt
            : s.skill === "reorder"
              ? reorderSentence || prompt
              : audioText || prompt;

        const [pron, passagePron] = await Promise.all([
          pronSource ? computePhoneticForText(fLang, pronSource).catch(() => "") : Promise.resolve(""),
          passage ? computePhoneticForText(fLang, passage).catch(() => "") : Promise.resolve(""),
        ]);

        return {
          id: s.id,
          prompt,
          ...(passage ? { passage } : {}),
          ...(audioText ? { audioText } : {}),
          pron: pron || "",
          ...(passagePron ? { passagePron } : {}),
          ...(reorderSentence ? { reorderSentence } : {}),
          ...(typingAnswer ? { typingAnswer } : {}),
          ...(typingDistractors ? { typingDistractors } : {}),
          ...(optionsTarget ? { optionsTarget } : {}),
          reviewTarget,
        };
      }),
    );

    const latest = MEM_LANG_BANK.get(fLang) ?? bank!;
    for (const item of newlyLocalized) {
      latest.byId[item.id] = item;
    }
    MEM_LANG_BANK.set(fLang, latest);
    writeJsonFile(diskFile, latest);
    return new Map(Object.entries(latest.byId));
  })().finally(() => {
    IN_FLIGHT_LANG_BANK.delete(inflightKey);
  });

  IN_FLIGHT_LANG_BANK.set(inflightKey, job);
  return job;
}

function selectBalancedSeedItems(
  mode: PlacementTestMode,
  targetLevel: number | undefined,
  seed: string,
): SeedPlacementItem[] {
  if (mode === "level") {
    const lvl = Math.max(0, Math.min(5, Math.floor(targetLevel ?? 0)));
    const levelItems = ALL_PLACEMENT_BANK.filter((s) => s.level === lvl);
    const bySkill = new Map<PlacementSkill, SeedPlacementItem[]>();
    for (const sk of PLACEMENT_SKILLS) {
      bySkill.set(
        sk,
        deterministicShuffle(
          levelItems.filter((s) => s.skill === sk),
          `${seed}-lvl-${lvl}-${sk}`,
        ),
      );
    }
    // Round-robin 2 rounds across all 6 skills => 12 balanced, varied questions strictly for this level
    const selected: SeedPlacementItem[] = [];
    const skillOrderRound1 = deterministicShuffle(PLACEMENT_SKILLS, `${seed}-r1-${lvl}`);
    const skillOrderRound2 = deterministicShuffle(PLACEMENT_SKILLS, `${seed}-r2-${lvl}`);
    for (const sk of skillOrderRound1) {
      const pick = bySkill.get(sk)?.[0];
      if (pick) selected.push(pick);
    }
    for (const sk of skillOrderRound2) {
      const pick = bySkill.get(sk)?.[1];
      if (pick) selected.push(pick);
    }
    return selected;
  }

  if (mode === "adaptive") {
    // Rich randomized pool: draw ALL 18 items per level (3 per skill per level) = 108 items across A1..C2
    // so the real-time adaptive engine can branch up/down smoothly with maximum variety!
    const pool: SeedPlacementItem[] = [];
    for (let lvl = 0; lvl < 6; lvl++) {
      const levelItems = ALL_PLACEMENT_BANK.filter((s) => s.level === lvl);
      for (const sk of PLACEMENT_SKILLS) {
        const shuffled = deterministicShuffle(
          levelItems.filter((s) => s.skill === sk),
          `${seed}-adp-${lvl}-${sk}`,
        );
        pool.push(...shuffled);
      }
    }
    return pool;
  }

  // "full" comprehensive mode: 100 varied real questions across all 6 CEFR levels (A1..C2)
  // balanced across all 6 skills ([17, 17, 17, 17, 16, 16] = 100) for accurate real-level placement.
  const levelQuotas = [17, 17, 17, 17, 16, 16];
  const fullList: SeedPlacementItem[] = [];
  for (let lvl = 0; lvl < 6; lvl++) {
    const quota = levelQuotas[lvl] ?? 16;
    const levelItems = ALL_PLACEMENT_BANK.filter((s) => s.level === lvl);
    const bySkill = PLACEMENT_SKILLS.map((sk) =>
      deterministicShuffle(
        levelItems.filter((s) => s.skill === sk),
        `${seed}-full-${lvl}-${sk}`,
      ),
    );
    const levelPicked: SeedPlacementItem[] = [];
    let round = 0;
    while (levelPicked.length < quota && round < 10) {
      const order = deterministicShuffle(
        bySkill.map((_, idx) => idx),
        `${seed}-full-r-${lvl}-${round}`,
      );
      let addedAny = false;
      for (const skIdx of order) {
        if (levelPicked.length >= quota) break;
        const candidate = bySkill[skIdx][round];
        if (candidate) {
          levelPicked.push(candidate);
          addedAny = true;
        }
      }
      if (!addedAny) break;
      round += 1;
    }
    fullList.push(...levelPicked);
  }
  // Interleave levels in balanced waves of 6 (A1..C2 shuffled per wave) so the 100-question test feels engaging and smooth
  const waveShuffled: SeedPlacementItem[] = [];
  const buckets: SeedPlacementItem[][] = [0, 1, 2, 3, 4, 5].map((lvl) =>
    deterministicShuffle(
      fullList.filter((item) => item.level === lvl),
      `${seed}-wave-${lvl}`,
    ),
  );
  let wave = 0;
  while (waveShuffled.length < fullList.length && wave < 20) {
    const lvlOrder = deterministicShuffle([0, 1, 2, 3, 4, 5], `${seed}-worder-${wave}`);
    for (const lvl of lvlOrder) {
      const next = buckets[lvl][wave];
      if (next) waveShuffled.push(next);
    }
    wave += 1;
  }
  return waveShuffled.slice(0, 100);
}

export interface PlacementTestPayload {
  lang: string;
  mode: PlacementTestMode;
  targetLevel?: number;
  seed: string;
  bankSize: number;
  questions: PlacementQuestionPayload[];
}

export async function generatePlacementTest(
  rawLang: string,
  rawUiLang: string,
  opts?: {
    mode?: PlacementTestMode;
    targetLevel?: number;
    seed?: string;
  },
): Promise<PlacementTestPayload> {
  const lang = normalizeTargetLang(rawLang) || "en";
  const uiLang = normalizeUiLang(rawUiLang);
  const isUk = isBritishLang(lang);
  const mode: PlacementTestMode =
    opts?.mode === "adaptive" || opts?.mode === "level" || opts?.mode === "full"
      ? opts.mode
      : "full";
  const targetLevel =
    mode === "level"
      ? Math.max(0, Math.min(5, Math.floor(Number(opts?.targetLevel ?? 0) || 0)))
      : undefined;
  const seed =
    typeof opts?.seed === "string" && opts.seed.trim()
      ? opts.seed.trim().slice(0, 48)
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  const selectedSeeds = selectBalancedSeedItems(mode, targetLevel, seed);
  const langBankMap = await getLocalizedLangItems(lang, selectedSeeds);

  // Batch localize UI strings if uiLang !== "ar"
  let localizedUiMap: Map<string, string> | null = null;
  if (uiLang !== "ar") {
    const entries: Array<{ enKey?: string; arabic?: string }> = [];
    for (const s of selectedSeeds) {
      entries.push({ arabic: s.instructionAr });
      if (s.promptIsArabicUi) {
        entries.push({ arabic: s.targetPrompt });
      }
      if (s.meaningCueAr) {
        entries.push({ enKey: s.meaningCueEn, arabic: s.meaningCueAr });
      }
      if (s.posTagAr) {
        entries.push({ arabic: s.posTagAr });
      }
      if (!s.optionsAreTargetLang) {
        entries.push({ enKey: s.answerEn, arabic: s.answerAr });
        s.optionsAr.forEach((optAr, idx) => {
          entries.push({ enKey: s.optionsEn?.[idx], arabic: optAr });
        });
      }
      entries.push({ enKey: s.explanationEn, arabic: s.explanationAr });
      entries.push({ enKey: s.reviewTargetEn, arabic: s.reviewMeaningAr });
    }
    const translatedList = await localizeMeaningListAsync(entries, uiLang);
    localizedUiMap = new Map();
    let idx = 0;
    for (const e of entries) {
      const key = e.arabic || e.enKey || "";
      const val = translatedList[idx++] || key;
      if (key) localizedUiMap.set(key, val);
    }
  }

  const getUi = (ar: string, enFallback?: string) => {
    if (uiLang === "ar") return ar;
    return localizedUiMap?.get(ar) || (uiLang === "en" && enFallback ? enFallback : ar);
  };

  const questions: PlacementQuestionPayload[] = selectedSeeds.map((s) => {
    const loc = langBankMap?.get(s.id);
    const adaptEn = (t: string) => (isUk ? toBritishEnglishText(t) : t);

    const prompt = loc
      ? loc.prompt
      : s.promptIsArabicUi
        ? getUi(s.targetPrompt)
        : adaptEn(s.targetPrompt);

    const passage = loc?.passage
      ? loc.passage
      : s.targetPassage
        ? adaptEn(s.targetPassage)
        : undefined;

    const audioText = loc?.audioText
      ? loc.audioText
      : s.targetAudio
        ? adaptEn(s.targetAudio)
        : undefined;

    const reorderSentence = loc?.reorderSentence
      ? loc.reorderSentence
      : s.targetReorderSentence
        ? adaptEn(s.targetReorderSentence)
        : undefined;

    const typingAnswer = loc?.typingAnswer
      ? loc.typingAnswer
      : s.targetTypingAnswer
        ? adaptEn(s.targetTypingAnswer)
        : undefined;

    const rawOptions = loc?.optionsTarget
      ? loc.optionsTarget
      : s.optionsAreTargetLang
        ? s.optionsAr.map((o) => adaptEn(o))
        : s.optionsAr.map((o, idx) => getUi(o, s.optionsEn?.[idx]));

    const rawAnswer =
      s.skill === "reorder"
        ? reorderSentence || prompt
        : s.skill === "typing"
          ? typingAnswer || s.answerAr
          : loc?.optionsTarget
            ? loc.optionsTarget[0]
            : s.optionsAreTargetLang
              ? adaptEn(s.answerAr)
              : getUi(s.answerAr, s.answerEn);

    const options =
      rawOptions.length > 0 ? deterministicShuffle(rawOptions, `${s.id}-${lang}-${seed}`) : [];

    const scrambledWords =
      s.skill === "reorder" && reorderSentence
        ? deterministicShuffle(splitTargetTokens(reorderSentence, lang), `${s.id}-scr-${lang}-${seed}`)
        : undefined;

    const helperChips =
      s.skill === "typing" && typingAnswer
        ? deterministicShuffle(
            [
              typingAnswer,
              ...(loc?.typingDistractors ??
                (s.targetTypingDistractors ?? []).map((d) => adaptEn(d))),
            ],
            `${s.id}-chips-${lang}-${seed}`,
          )
        : undefined;

    const acceptedAnswers =
      s.skill === "typing" && typingAnswer
        ? Array.from(
            new Set(
              [
                typingAnswer,
                typingAnswer.toLowerCase(),
                !loc && s.targetTypingAnswer === "traveled" ? "travelled" : "",
                !loc && s.targetTypingAnswer === "traveled" ? "traveled" : "",
              ].filter(Boolean),
            ),
          )
        : undefined;

    const hintText =
      s.skill === "typing" && typingAnswer
        ? (() => {
            const first = [...typingAnswer][0] || "";
            const len = [...typingAnswer].length;
            if (uiLang === "en") return `Starts with "${first}" · ${len} letters`;
            return `تبدأ بحرف «${first}» · ${len} أحرف`;
          })()
        : undefined;

    const rawPronBase = loc
      ? loc.pron
      : isUk
        ? toBritishPronAr(s.basePronAr, s.targetPrompt, prompt)
        : s.basePronAr;

    const resolvedPron = resolvePhoneticForUiLang({
      learningLang: lang,
      uiLang,
      targetText: audioText || prompt,
      rawPron: rawPronBase,
    });

    const passagePron = passage
      ? resolvePhoneticForUiLang({
          learningLang: lang,
          uiLang,
          targetText: passage,
          rawPron: loc?.passagePron || "",
        })
      : undefined;

    const reviewTarget = loc ? loc.reviewTarget : adaptEn(s.reviewTargetEn);
    const reviewMeaning = getUi(s.reviewMeaningAr, s.answerEn);

    return {
      id: s.id,
      level: s.level,
      cefrCode: CEFR_CODES[s.level] ?? "A1",
      skill: s.skill,
      kind: s.kind,
      instructionAr: getUi(s.instructionAr),
      prompt,
      ...(passage ? { passage } : {}),
      ...(passagePron ? { passagePron } : {}),
      ...(audioText ? { audioText } : {}),
      pron: resolvedPron,
      ...(s.meaningCueAr ? { meaningCue: getUi(s.meaningCueAr, s.meaningCueEn) } : {}),
      ...(s.posTagAr ? { posTag: getUi(s.posTagAr) } : {}),
      ...(scrambledWords ? { scrambledWords } : {}),
      ...(helperChips ? { helperChips } : {}),
      ...(hintText ? { hintText } : {}),
      answer: rawAnswer,
      ...(acceptedAnswers ? { acceptedAnswers } : {}),
      options,
      explanationAr: getUi(s.explanationAr, s.explanationEn),
      reviewDraft: {
        target: reviewTarget,
        meaningAr: reviewMeaning,
        pron: resolvedPron,
      },
    };
  });

  return {
    lang,
    mode,
    ...(typeof targetLevel === "number" ? { targetLevel } : {}),
    seed,
    bankSize: ALL_PLACEMENT_BANK.length,
    questions,
  };
}

export async function generateFullPlacementTest(
  rawLang: string,
  rawUiLang: string,
): Promise<{ lang: string; questions: PlacementQuestionPayload[] }> {
  const payload = await generatePlacementTest(rawLang, rawUiLang, { mode: "full" });
  return { lang: payload.lang, questions: payload.questions };
}
