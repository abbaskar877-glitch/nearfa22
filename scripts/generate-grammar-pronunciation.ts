import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GRAMMAR_LANGUAGES, type GrammarLanguageMeta } from "../src/lib/grammar/registry.ts";
import type {
  GrammarExample,
  GrammarLevelCode,
  GrammarMistake,
  GrammarQuizItem,
  GrammarRule,
  GrammarTable,
  LanguageGrammarCurriculum,
} from "../src/lib/grammar/types.ts";
import type {
  LanguagePronunciationCurriculum,
  PronunciationRule,
  SoundCardItem,
} from "../src/lib/pronunciation/types.ts";
import {
  isTargetForeignLang,
  normalizeTargetLang,
  translateUniqueStrings,
  type SupportedForeignLang,
} from "../server/targetLangService.ts";
import { NATIVE_FOREIGN_VERBS_LABS } from "../server/verbsLabForeignData.ts";
import { convertSentenceToBritish } from "../server/britishEnglish.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const GRAMMAR_OUT_DIR = path.join(ROOT, "public", "grammar");
const PRON_OUT_DIR = path.join(ROOT, "public", "pronunciation");

interface LangLinguisticProfile {
  familyAr: string;
  wordOrder: string;
  wordOrderAr: string;
  scriptAr: string;
  articlesAr: string;
  genderPluralAr: string;
  presentPastAr: string;
  negationAr: string;
  questionAr: string;
  casePrepAr: string;
  modalityAr: string;
  advancedNoteAr: string;
  pronOverviewAr: string;
  pronKeySounds: Array<{
    grapheme: string;
    ipa: string;
    arabicApprox: string;
    noteAr: string;
  }>;
  scriptCharsSample: string[];
  wrongOrderHintAr: string;
}

const PROFILES: Record<string, Partial<LangLinguisticProfile>> = {
  en: {
    familyAr: "الجرمانية الغربية",
    wordOrder: "SVO",
    wordOrderAr: "فاعل + فعل + مفعول (SVO) بترتيب ثابت، والصفة تسبق الاسم دائماً.",
    scriptAr: "الأبجدية اللاتينية (26 حرفاً) مع تباين كبير بين الإملاء والنطق مثل th / sh / ch / gh.",
    articlesAr: "أدوات التنكير (a / an حسب الصوت لا الحرف) وأداة التعريف (the).",
    genderPluralAr: "لا تذكير وتأنيث نحوي في الأسماء والصفات؛ والجمع غالباً بـ -s / -es مع جموع شاذة.",
    presentPastAr: "المضارع البسيط (-s مع he/she/it) و12 زمناً تعتمد على الأفعال المساعدة (do / be / have).",
    negationAr: "النفي بالأفعال المساعدة (do/does/did + not) وإرجاع الفعل الرئيسي للمصدر.",
    questionAr: "تقديم الفعل المساعد قبل الفاعل (Do you...? / Have you...? / Is she...?).",
    casePrepAr: "حروف الجر (in, on, at, by, for, with) قبل الاسم ولا توجد حالات إعراب للاسماء.",
    modalityAr: "الأفعال الناقصة (can, could, must, should, might, would) يتبعها فعل مجرد بلا to.",
  },
  "en-gb": {
    familyAr: "الجرمانية الغربية (اللهجة البريطانية القياسية)",
    wordOrder: "SVO",
    wordOrderAr: "فاعل + فعل + مفعول (SVO) مع استخدام شائع لصيغ التأدب البريطانية و have got.",
    scriptAr: "الأبجدية اللاتينية بالإملاء البريطاني (colour, centre, organise, travelled) ونطق غير رائي Non-rhotic (سقوط r الساكنة آخر الكلمة).",
    articlesAr: "أدوات التنكير (a / an) والتعريف (the)، مع بقاء الأسماء الجماعية مثل government أو team صالحة للمفرد والجمع.",
    pronOverviewAr: "اللهجة البريطانية القياسية (RP) تتميز بعدم نطق r في آخر الكلمة (car = كا) وبصوت a المفتوح الطويل في (bath, chance) ووضوح صوت t.",
  },
  es: {
    familyAr: "الرومانسية (اللاتينية)",
    wordOrder: "SVO (مرن)",
    wordOrderAr: "فاعل + فعل مصرّف + مفعول، وغالباً ما يُحذف ضمير الفاعل لأن نهاية الفعل تدل عليه.",
    scriptAr: "الأبجدية اللاتينية مع حرف ñ وعلامات النبر الحادة (á, é, í, ó, ú) وعلامتي استفهام/تعجب معكوستين (¿ ¡).",
    articlesAr: "أدوات تعريف وتنكير مطابقة للجنس والعدد: el / la / los / las و un / una / unos / unas.",
    genderPluralAr: "الأسماء مذكرة (-o غالباً) أو مؤنثة (-a غالباً)، وتطابقها الصفة في الجنس والعدد بعد الاسم.",
    presentPastAr: "الأفعال تنتهي بـ -ar / -er / -ir ولها ماضيان رئيسيان: تام محدد (Pretérito) وناقص متكرر (Imperfecto) وفعلان للكينونة (ser vs estar).",
    negationAr: "نضع no قبل الفعل المصرّف مباشرة: No hablo español.",
    questionAr: "لا يتطلب فعل مساعد؛ فقط تنغيم السؤال وعلامتا ¿ ؟ أو تقديم الفعل.",
    pronKeySounds: [
      { grapheme: "j / g(+e,i)", ipa: "/x/", arabicApprox: "خ عربية واضحة", noteAr: "تُنطق خاء في palabras مثل jardín و gente" },
      { grapheme: "ll / y", ipa: "/ʝ/", arabicApprox: "ي مشددة", noteAr: "اللام المزدوجة ll تنطق كالياء في calle" },
      { grapheme: "ñ", ipa: "/ɲ/", arabicApprox: "نْيَ", noteAr: "مثل الصوت في mañana (غداً)" },
      { grapheme: "rr", ipa: "/r/", arabicApprox: "راء مكررة قوية", noteAr: "تشديد الراء يميز perro (كلب) عن pero (لكن)" },
    ],
  },
  fr: {
    familyAr: "الرومانسية",
    wordOrder: "SVO",
    wordOrderAr: "فاعل + فعل + مفعول، ولكن ضمائر المفعول القصيرة (le, la, me, te) تسبق الفعل المصرّف.",
    scriptAr: "الأبجدية اللاتينية مع 5 حركات (é, è, ê, ç, à) وحروف آخر الكلمة التي غالباً لا تُنطق.",
    articlesAr: "أدوات تعريف (le, la, l', les) وتنكير (un, une, des) وأدوات تجزئة (du, de la).",
    genderPluralAr: "مذكر ومؤنث لكل الأسماء، وتُجمع غالباً بإضافة -s صامتة مع مطابقة الصفة والمحددات.",
    presentPastAr: "تصريف حسب الفاعل والزمن؛ الماضي المركّب (Passé composé) بمساعدة avoir أو être.",
    negationAr: "شطيرة النفي ثنائية تحيط بالفعل المصرّف: ne + فعل + pas / jamais / rien.",
    questionAr: "استخدام Est-ce que قبل الجملة، أو قلب الفعل والفاعل، أو التنغيم الصاعد.",
    pronKeySounds: [
      { grapheme: "r", ipa: "/ʁ/", arabicApprox: "غين لهوية ناعمة", noteAr: "تخرج من الحلق الخلفي مثل الغين اللطيفة" },
      { grapheme: "u", ipa: "/y/", arabicApprox: "ضم الشفتين مع كسرة i", noteAr: "يختلف عن ou (/u/) ويغير المعنى تماماً" },
      { grapheme: "an / en / on / in", ipa: "/ɑ̃ ɔ̃ ɛ̃/", arabicApprox: "صوائت أنفية", noteAr: "لا تنطق حرف n بل أخرج الصوت من الأنف" },
      { grapheme: "ch / gn", ipa: "/ʃ/ · /ɲ/", arabicApprox: "ش / نْيَ", noteAr: "ch مثل شين عربية و gn مثل ñ" },
    ],
  },
  de: {
    familyAr: "الجرمانية",
    wordOrder: "V2 / SOV",
    wordOrderAr: "في الجملة الرئيسية الفعل المصرّف يكون دائماً في الموقع الثاني (V2)، وفي الجملة التابعة يذهب إلى النهاية (SOV).",
    scriptAr: "الأبجدية اللاتينية مع حروف الإمالة (ä, ö, ü) وحرف (ß = ss) وكتابة كل الأسماء بحرف كبير.",
    articlesAr: "أدوات التعريف حسب الجنس والإعراب: der (مذكر) / die (مؤنث) / das (محايد) / ein / eine.",
    genderPluralAr: "ثلاثة أجناس نحوية (مذكر، مؤنث، محايد) وأربع حالات إعراب (Nominativ, Akkusativ, Dativ, Genitiv).",
    presentPastAr: "الأفعال القوية تغيّر جذرها، والأفعال المنفصلة تنقسم بادئتها إلى آخر الجملة؛ الماضي في المحادثة يعتمد غالباً على Perfekt (haben/sein + Partizip II).",
    negationAr: "نفي الاسم النكرة بـ kein/keine ونفي الفعل أو الجملة بـ nicht.",
    questionAr: "تقديم الفعل المصرّف للموقع الأول (Verstehen Sie...?).",
    pronKeySounds: [
      { grapheme: "ch (ich / ach)", ipa: "/ç/ · /x/", arabicApprox: "ش خفيفة / خ عميقة", noteAr: "خ بعد a/o/u/au، وصوت همس رقيق بعد i/e" },
      { grapheme: "ü / ö / ä", ipa: "/yː øː ɛː/", arabicApprox: "حركات إمالة ممالة", noteAr: "تغيّر معنى الكلمة كلياً في المفرد والجمع" },
      { grapheme: "ei / ie", ipa: "/aɪ/ · /iː/", arabicApprox: "آي / إي طويلة", noteAr: "ei تُنطق آي (mein)، وie تُنطق إي طويلة (wie)" },
      { grapheme: "st / sp", ipa: "/ʃt ʃp/", arabicApprox: "شت / شب", noteAr: "أول الكلمة والمقطع تُلفظ شت/شب مثل Stadt" },
    ],
  },
  it: {
    familyAr: "الرومانسية",
    wordOrder: "SVO",
    wordOrderAr: "فاعل + فعل + مفعول مع مرونة عالية وإسقاط الضمير الشخصي لأن النهاية تصرّف الفعل.",
    scriptAr: "اللاتينية بنظام إملائي صوتي دقيق جداً؛ كل ما يُكتب يُنطق بوضوح.",
    articlesAr: "أدوات متنوعة بحسب الحرف الأول للاسم: il / lo / l' / la / i / gli / le.",
    genderPluralAr: "المفرد المذكر غالباً -o والجمع -i؛ والمؤنث -a والجمع -e.",
    pronKeySounds: [
      { grapheme: "c / g (+e,i)", ipa: "/tʃ dʒ/", arabicApprox: "تش / ج معطشة", noteAr: "c تبقى كافاً قبل a/o/u وتصبح تش قبل e/i" },
      { grapheme: "ch / gh", ipa: "/k g/", arabicApprox: "ك / گ صلبة", noteAr: "حرف h بعد c أو g يحمي الصوت الصلب قبل e/i" },
      { grapheme: "gli / gn", ipa: "/ʎ ɲ/", arabicApprox: "لْيَ / نْيَ", noteAr: "أصوات لينة مميزة مثل famiglia و bagno" },
      { grapheme: "الحرف المزدوج", ipa: "Gemination", arabicApprox: "شدة حقيقية", noteAr: "إطالة الساكن المكرر ضروري مثل casa و cassa" },
    ],
  },
  pt: {
    familyAr: "الرومانسية",
    wordOrder: "SVO",
    wordOrderAr: "فاعل + فعل + مفعول مع دمج حروف الجر بأدوات التعريف (do, da, no, na).",
    scriptAr: "اللاتينية مع علامات أنفية مميزة (~ فوق ã, õ مثل pão و não) وعلامة ç.",
    articlesAr: "أدوات التعريف o / a / os / as والتنكير um / uma / uns / umas.",
    pronKeySounds: [
      { grapheme: "ão / õe", ipa: "/ɐ̃w̃ õj̃/", arabicApprox: "صوت أنفي ممتد", noteAr: "لا تلفظ الواو صافية بل غُنّة أنفية" },
      { grapheme: "lh / nh", ipa: "/ʎ ɲ/", arabicApprox: "لْيَ / نْيَ", noteAr: "أصوات مركبة سلسة مثل trabalho و manhã" },
      { grapheme: "r أول الكلمة / rr", ipa: "/ʁ/", arabicApprox: "خ/هـ حلقية", noteAr: "تختلف عن الراء المفردة الخفيفة بين صائتين" },
      { grapheme: "x", ipa: "/ʃ ks z/", arabicApprox: "ش غالباً", noteAr: "تُنطق ش غالباً في بداية الكلمة مثل xícara" },
    ],
  },
  tr: {
    familyAr: "التركية الألطية (الإلصاقية)",
    wordOrder: "SOV",
    wordOrderAr: "فاعل + مفعول + فعل في آخر الجملة دائماً؛ وتُبنى المعاني بإضافة لواحق متسلسلة لنهاية الجذر.",
    scriptAr: "أبجدية لاتينية معدلة من 29 حرفاً صوتية دقيقة (ç, ğ, ı, İ, ö, ş, ü) — كل حرف يُقرأ كما يُكتب.",
    articlesAr: "لا توجد أداة تعريف؛ يُستخدم bir للتنكير والموقع أو لاحقة المفعول به -(y)ı للتمييز.",
    genderPluralAr: "لا يوجد تذكير أو تأنيث نحوي في اللغة التركية (o تعني هو/هي/غير العاقل)؛ والجمع بإضافة -ler / -lar.",
    presentPastAr: "يتبع قانون التناغم الصوتي (Ünlü Uyumu): الحاضر بـ -iyor والماضي المشهود بـ -dı/-di والماضي المنقول بـ -mış.",
    negationAr: "إضافة -me / -ma أو -m قبل لاحقة الزمن مباشرة، أو kelime değil للنفي الاسمي.",
    questionAr: "إضافة أداة السؤال المستقلة mı / mi / mu / mü في آخر الكلمة المسؤولة عن السؤال.",
    pronKeySounds: [
      { grapheme: "ı / i", ipa: "/ɯ/ · /i/", arabicApprox: "كسرة مفخمة خلفية / كسرة رقيقة", noteAr: "تركّز اللسان للخلف مع ı دون نقطة مقابل i بنقطة" },
      { grapheme: "ğ (Yumuşak G)", ipa: "/ː/", arabicApprox: "يمد الحركة السابقة بصمت", noteAr: "لا يُلفظ غيناً بل يطيل الحرف الصوتي قبله" },
      { grapheme: "ç / ş / c", ipa: "/tʃ ʃ dʒ/", arabicApprox: "تش / ش / ج", noteAr: "c في التركية تُلفظ دائماً جيم عربية (مثل cami)" },
      { grapheme: "ö / ü", ipa: "/ø y/", arabicApprox: "حركات أمامية مدورة", noteAr: "مفتاح التناغم الصوتي الرباعي" },
    ],
  },
  ru: {
    familyAr: "السلافية الشرقية",
    wordOrder: "SVO (مرن حسب الإعراب)",
    wordOrderAr: "ترتيب مرن لأن حالات الإعراب الـ6 تحدد الفاعل والمفعول عبر نهاية الكلمة.",
    scriptAr: "الأبجدية السيريلية (33 حرفاً) مع التمييز بين السواكن الصلبة والمرقّقة (ь / ъ).",
    articlesAr: "لا توجد أدوات تعريف أو تنكير في الروسية إطلاقاً.",
    genderPluralAr: "ثلاثة أجناس (مذكر ساكن، مؤنث -а/-я، محايد -о/-е) و6 حالات إعراب تتغير فيها نهايات الاسم والصفة.",
    presentPastAr: "الأفعال تأتي في أزواج: غير تام (للاستمرار والتكرار) وتام (للنتيجة المكتملة)؛ وفعل الكينونة يُحذف في الحاضر.",
    negationAr: "نضع не قبل الفعل أو الصفة أو الصيغة المنفية.",
    pronKeySounds: [
      { grapheme: "ы", ipa: "/ɨ/", arabicApprox: "صوت عميق بين الضم والكسر", noteAr: "مهم جداً في الجمع والضمائر مثل мы و вы" },
      { grapheme: "ж / ш / щ", ipa: "/ʐ ʂ ɕː/", arabicApprox: "ج مشبعة / ش / شين مرققة طويلة", noteAr: "الحروف الصافرة الروسية" },
      { grapheme: "o غير المنبورة (Аканье)", ipa: "/ɐ ~ ə/", arabicApprox: "أ / أ خفيفة", noteAr: "حرف o بلا نبر ينطق قريباً من a مثل молоко (مالاكو)" },
      { grapheme: "ь (علامة الترقيق)", ipa: "ʲ", arabicApprox: "ترقيق الحرف السابق", noteAr: "تغيّر معنى الكلمة كلياً مثل брат / брать" },
    ],
  },
  ja: {
    familyAr: "اليابانية (SOV إلصاقية)",
    wordOrder: "SOV + لاحقات",
    wordOrderAr: "المبتدأ/الفاعل + المكمّلات مع أدواتها + الفعل دائماً في نهاية الجملة.",
    scriptAr: "ثلاثة أنظمة كتابة معاً: هيراغانا (قواعد ونهايات)، كاتاكانا (كلمات دخيلة)، وكانجي (المعاني والجذور).",
    articlesAr: "لا توجد أدوات تعريف أو جمع إلزامي؛ الأدوات は (موضوع)، が (فاعل)، を (مفعول به)، に/で/へ (اتجاه ومكان) تحكم المعنى.",
    genderPluralAr: "لا تذكير وتأنيث ولا جمع إلزامي في الأسماء؛ لكن توجد أدوات عدّ خاصة (枚 للأشياء المسطحة، 本 للأسطوانية).",
    presentPastAr: "تصريف رسمي بـ ～ます (حاضر/مستقبل) و ～ました (ماضٍ) وصيغ مهذبة بـ です / でした.",
    negationAr: "تنتهي الأفعال المنفية بـ ～ません (مهذب) أو ～ない (عادي).",
    questionAr: "إضافة الأداة か في آخر الجملة دون تغيير الترتيب: わかりますか？",
    pronKeySounds: [
      { grapheme: "ら り る れ ろ", ipa: "/ɾ/", arabicApprox: "نقرة خفيفة بين الراء واللام", noteAr: "ليست r الإنجليزية ولا l الثقيلة" },
      { grapheme: "っ (Sokuon)", ipa: "Cː", arabicApprox: "سكتة خفيفة تشد الحرف التالي", noteAr: "صمت موسيقي قصير يغير المعنى مثل きって vs きて" },
      { grapheme: "ん", ipa: "/ɴ m n ŋ/", arabicApprox: "نون أنفية مرنة", noteAr: "يتغير مخرجها بحسب الحرف الذي يليها" },
      { grapheme: "す / く الصامتة (Devocalization)", ipa: "/sɯ̥/", arabicApprox: "تقريباً سْ / كْ خفيفة", noteAr: "حرف u بعد s/k في آخر الكلمة مثل です يخفت نطقه" },
    ],
  },
  ko: {
    familyAr: "الكورية (SOV + مستويات احترام)",
    wordOrder: "SOV",
    wordOrderAr: "الفاعل + المفعول + الصفات/الظروف + الفعل في النهاية مع إمكانية حذف الفاعل من السياق.",
    scriptAr: "الهانغول (한글): مقاطع صوتية تُكتب داخل مربعات من الحروف (ساكن + صائت + ساكن سفلي باتشيم).",
    articlesAr: "تعتمد على أدوات التمييز بعد الاسم: 은/는 (موضوع)، 이/가 (فاعل)، 을/를 (مفعول).",
    presentPastAr: "مستويات الاحترام (رسمي ~ㅂ니다، مهذب يومي ~아/어요، صميمي) والماضي بإضافة ~았/었.",
    negationAr: "وضع 안 قبل الفعل، أو استخدام ~지 않아요 في آخر جذر الفعل.",
    pronKeySounds: [
      { grapheme: "ㄱ / ㅋ / ㄲ", ipa: "/k kʰ k͈/", arabicApprox: "ك ناعمة / ك بهواء / ك مشددة", noteAr: "ثلاثية السواكن (بسيط، منفوث بهواء، متوتر)" },
      { grapheme: "어 / 오", ipa: "/ʌ o/", arabicApprox: "أ مفتوحة للخلف / أو مضمومة", noteAr: "التمييز بين ㅓ و ㅗ أساسي في الكورية" },
      { grapheme: "받침 (الباتشيم)", ipa: "Final Coda", arabicApprox: "إغلاق المقطع بلطف", noteAr: "الساكن الأخير يربط مع الصائت التالي بالوصل الصوتي" },
      { grapheme: "ㄹ", ipa: "/ɾ ~ l/", arabicApprox: "ر خفيفة أولاً / ل آخر المقطع", noteAr: "تصبح لاماً واضحة إذا تكررت (몰라요)" },
    ],
  },
  zh: {
    familyAr: "الصينية الصينية-التبتية (التحليلية)",
    wordOrder: "SVO",
    wordOrderAr: "فاعل + زمان/مكان + فعل + مفعول؛ الجملة خالية من تصريف الأفعال، والزمن يُفهم من السياق وأدوات الهيئة.",
    scriptAr: "مقاطع الهانزي (汉字) ونظام بينيين الصوتي مع 4 نغمات رئيسية + النغمة الخفيفة.",
    articlesAr: "لا أدوات تعريف ولا جمع إلزامي، بل تُستخدم أسماء التصنيف/الكميات (量词 مثل 个 و 本 و 张) بين العدد والاسم.",
    presentPastAr: "أدوات الهيئة تحدد الزمن والاكتمال: 了 (اكتمال)، 过 (تجربة سابقة)، 在 / 着 (استمرار).",
    negationAr: "نستخدم 不 للنفي العام والمستقبلي، و 没(有) لنفي الماضي والامتلاك.",
    questionAr: "إضافة 吗 في آخر الجملة، أو تكرار الفعل بصيغة (فعل + 不 + فعل).",
    pronKeySounds: [
      { grapheme: "4 Nغمات (mā má mǎ mà)", ipa: "Tones 1-4", arabicApprox: "علوّ، صعود، تموّج، هبوط", noteAr: "تغيّر النغمة يغيّر المعنى كلياً (مثال mā أم vs mà يشتم)" },
      { grapheme: "zh / ch / sh / r", ipa: "/ʈʂ ʈʂʰ ʂ ʐ/", arabicApprox: "سواكن ارتدادية اللسان", noteAr: "يُرفع طرف اللسان نحو سقف الحنك الخلفي" },
      { grapheme: "j / q / x + ü", ipa: "/tɕ tɕʰ ɕ/", arabicApprox: "أصوات لينة مع كسر مضموم", noteAr: "لا يلتقي j/q/x إلا مع u المنطوقة ü" },
      { grapheme: "b / p — d / t", ipa: "/p pʰ — t tʰ/", arabicApprox: "بدون هواء / بهواء قوي", noteAr: "b غير مهموسة لكنها بلا نفس، بينما p يخرج معها هواء واضح" },
    ],
  },
  yue: {
    familyAr: "الصينية الكانتونية",
    wordOrder: "SVO",
    wordOrderAr: "فاعل + فعل + مفعول مع أدوات نهائية للجملة (呀، 囉، 咩، 喎) تحدد الشعور والسؤال.",
    scriptAr: "رموز الهانزي التقليدية الكانتونية والتهجئة الصوتية Jyutping بـ 6 نغمات.",
    articlesAr: "أداة الكينونة 係، الامتلاك 有، والوجود 喺 مع مصنفات أسماء غنية (隻، 張، 條، 個).",
    negationAr: "النفي بـ 唔 (m4) قبل الفعل، و 冇 (mou5) لنفي الامتلاك والماضي.",
  },
  fa: {
    familyAr: "الهندو-إيرانية",
    wordOrder: "SOV",
    wordOrderAr: "الفاعل + الظروف + المفعول (+ را للمعرفة) + الفعل دائماً في آخر الجملة، وتُربط الصفة بالاسم بـ كسرة الإضافة (-e).",
    scriptAr: "الخط الفارسي العربي المعدّل (32 حرفاً منها پ چ ژ گ) يُكتب من اليمين لليسار.",
    articlesAr: "لا أداة تعريف مثل الـ؛ للتنكير يُستخدم یک قبل الاسم أو -ی آخره، والمفعول المعرّف يتبعه را.",
    genderPluralAr: "لا تذكير وتأنيث نحوي في الفارسية (او = هو/هي)؛ الجمع غالباً بـ -ها أو -ان.",
    presentPastAr: "كل فعل له جذران: جذر ماضٍ وجذر مضارع، وتبدأ الأفعال الحاضرة بـ می + جذر مضارع + نهاية الفاعل.",
    negationAr: "إضافة نَـ / نِـ أول الفعل مباشرة (می‌دانم ← نمی‌دانم).",
    pronKeySounds: [
      { grapheme: "پ چ ژ گ", ipa: "/p tʃ ʒ ɡ/", arabicApprox: "ب تقيلة، تش، ج شامية، ج مصرية", noteAr: "أربعة حروف إضافية تميّز الصوت الفارسي" },
      { grapheme: "ا / آ", ipa: "/ɒː/", arabicApprox: "ألف مفخمة مائلة للضمة قليلاً", noteAr: "مثل آب (آوب) وليست ألفاً ممدودة مرققة" },
      { grapheme: "کسره اضافه (-e/-ye)", ipa: "/e/", arabicApprox: "كسرة غير مكتوبة بين الاسم وصفته", noteAr: "تظهر في النطق لربط المضاف بالمضاف إليه (کتابِ خوب)" },
      { grapheme: "و", ipa: "/v uː o/", arabicApprox: "ڤ / أو طويلة / أو قصيرة", noteAr: "تُنطق ڤ في اول الكلمة غالباً مثل ورزش" },
    ],
  },
  ur: {
    familyAr: "الهندو-آرية",
    wordOrder: "SOV",
    wordOrderAr: "الفاعل + المكمّلات + الفعل المساعد في النهاية، مع حروف جر تأتي بعد الاسم (Postpositions: میں، پر، سے، کو، کا).",
    scriptAr: "رسم النستعليق العربي المعدّل مع حروف إضافية (پ، ٹ، چ، ڈ، ڑ، ژ، گ، ں، ی، ے) يُكتب من اليمين لليسار.",
    articlesAr: "لا أداة تعريف؛ التحديد بالمعنى أو بـ یہ / وہ والملكية تتغير حسب جنس المعني (کا / کی / کے).",
    genderPluralAr: "الأسماء والصفات والأفعال تطابق المذكر والمؤنث؛ ومستويات الاحترام الثلاثة (آپ / تم / تو).",
    pronKeySounds: [
      { grapheme: "ٹ ڈ ڑ", ipa: "/ʈ ɖ ɽ/", arabicApprox: "تاء ودال وراء ارتدادية", noteAr: "يلف طرف اللسان للخلف قليلاً نحو سقف الحنك" },
      { grapheme: "ھ (دو چشمی ه)", ipa: "/pʰ tʰ kʰ/", arabicApprox: "نفثة هواء مرافقة للحرف", noteAr: "تميّز کھانا (أكل) عن کانا (كلمة أخرى)" },
      { grapheme: "ں (نون غنّہ)", ipa: "Nasalization", arabicApprox: "غنة أنفية بدون صوت النون", noteAr: "تظهر كثيراً في صيغ الجمع والأفعال (ہیں)" },
      { grapheme: "ے (بڑی یے)", ipa: "/eː ɛː/", arabicApprox: "إي مائلة للفتحة", noteAr: "تميز الجمع المذكر وصفاته (لڑکے)" },
    ],
  },
  hi: {
    familyAr: "الهندو-آرية",
    wordOrder: "SOV",
    wordOrderAr: "الفاعل + المفعول + الجار والمجرور الخلفي + الفعل في النهاية، مع تطابق تام في الجنس والعدد.",
    scriptAr: "الديفاناغاري (देवनागरी) بخط علوي أفقي موحّد مع التمييز الصارم بين الحروف المنفوثة والارتدادية.",
    articlesAr: "لا توجد أداة تعريف إلزامية؛ ويُستخدم एक للتنكير عند الحاجة.",
    genderPluralAr: "مذكر ومؤنث لكل الأسماء والصفات والأفعال؛ وتأتي حروف الإضافة بعد الاسم (का/की/के، में، पर، से).",
    pronKeySounds: [
      { grapheme: "ट ठ ड ढ", ipa: "/ʈ ʈʰ ɖ ɖʰ/", arabicApprox: "سواكن ارتدادية اللسان", noteAr: "تختلف تماماً عن السواكن الأسنانية ت د" },
      { grapheme: "क / ख — ग / घ", ipa: "/k kʰ — ɡ ɡʱ/", arabicApprox: "نقي / منفوث بهواء", noteAr: "إخراج الهواء بقوة مع ख و घ يغيّر المعنى" },
      { grapheme: "ं / ँ (أنوسوارا)", ipa: "Nasal", arabicApprox: "غنة أنفية", noteAr: "تُميّز صيغ الجمع مثل हैं و मैं" },
      { grapheme: "क + ़ (Nuqta)", ipa: "/q x ɣ z f/", arabicApprox: "ق خ غ ز ف", noteAr: "النقطة أسفل الحرف تُقرّبه من الأصوات العربية" },
    ],
  },
  ar: {
    familyAr: "السامية",
    wordOrder: "VSO / SVO",
    wordOrderAr: "جملة اسمية (مبتدأ + خبر) أو جملة فعلية (فعل + فاعل + مفعول به) مع نظام الإعراب الدقيق بالحركات والحروف.",
    scriptAr: "الأبجدية العربية (28 حرفاً) من اليمين لليسار مع الحركات الثلاث والتنوين والشدة وهمزتي الوصل والقطع.",
    articlesAr: "أداة التعريف (الـ) المتصلة أول الاسم، والتنوين الدال على التنكير.",
    genderPluralAr: "مذكر ومؤنث، ومفرد ومثنى (-ان/-ين) وجمع مذكر (-ون/-ين) وجمع مؤنث (-ات) وجمع تكسير.",
  },
};

function getProfile(meta: GrammarLanguageMeta): LangLinguisticProfile {
  const custom = PROFILES[meta.code] ?? {};
  const familyFallback =
    meta.code === "pl" || meta.code === "uk" || meta.code === "cs" || meta.code === "sk" || meta.code === "bg" || meta.code === "sr" || meta.code === "hr"
      ? "السلافية"
      : meta.code === "nl" || meta.code === "sv" || meta.code === "da" || meta.code === "no" || meta.code === "af"
        ? "الجرمانية"
        : meta.code === "ro"
          ? "الرومانسية البلقانية"
          : meta.code === "uz" || meta.code === "az" || meta.code === "kk"
            ? "التركية الألطية"
            : meta.code === "bn" || meta.code === "mr" || meta.code === "gu" || meta.code === "ne" || meta.code === "si" || meta.code === "ps"
              ? "الهندو-إيرانية / الآرية"
              : meta.code === "ta" || meta.code === "te" || meta.code === "kn" || meta.code === "ml"
                ? "الدرافيدية"
                : meta.code === "sw" || meta.code === "zu"
                  ? "البانتو النيجرية"
                  : meta.code === "id" || meta.code === "ms" || meta.code === "tl"
                    ? "الأسترونيزية"
                    : meta.code === "vi" || meta.code === "km"
                      ? "الأسترو-آسيوية"
                      : meta.code === "fi" || meta.code === "hu"
                        ? "الأورالية"
                        : meta.code === "am" || meta.code === "so"
                          ? "الأفروآسيوية"
                          : "الأوروبية/العالمية";

  const isSOV = ["ja", "ko", "tr", "fa", "ur", "hi", "bn", "mr", "te", "ta", "gu", "kn", "ml", "ne", "si", "ps", "az", "uz", "kk", "am", "my", "so"].includes(meta.code);
  const isV2 = ["de", "nl", "sv", "da", "no", "af"].includes(meta.code);
  const defaultOrder = isSOV ? "SOV" : isV2 ? "SVO / V2" : "SVO";

  return {
    familyAr: custom.familyAr || familyFallback,
    wordOrder: custom.wordOrder || defaultOrder,
    wordOrderAr:
      custom.wordOrderAr ||
      (isSOV
        ? `تتبع ${meta.nameAr} نظام (الفاعل + المكمّلات/المفعول + الفعل في آخر الجملة) مع اعتماد أساسي على اللواحق أو حروف الربط المؤخرة.`
        : isV2
          ? `تتبع ${meta.nameAr} قاعدة (الفعل في الموقع الثاني V2) في الجمل الرئيسية مع تطابق واضح بين الفاعل والفعل.`
          : `تتبع ${meta.nameAr} ترتيب (الفاعل + الفعل + المفعول والتكملة)، وتأتي أدوات الربط والظروف قبل أو بعد العبارة بحسب السياق.`),
    scriptAr:
      custom.scriptAr ||
      `تُكتب ${meta.nameAr} (${meta.nativeName}) بنظام كتابتها القياسي الخاص، والانتباه إلى علامات النطق والحركات والروابط أساسي للقراءة الصحيحة.`,
    articlesAr:
      custom.articlesAr ||
      (["ru", "uk", "pl", "cs", "sk", "tr", "az", "uz", "kk", "fi", "ja", "ko", "zh", "yue", "hi", "ur", "ta", "te", "kn", "ml", "mr", "sw", "zu", "id", "ms", "vi", "th"].includes(meta.code)
        ? `لا تستخدم ${meta.nameAr} أدوات تعريف/تنكير منفصلة مثل الإنجليزية؛ بل يظهر التحديد والتنكير عبر السياق، أسماء الإشارة، أو لواحق الكلمة.`
        : `تستخدم ${meta.nameAr} أدوات تعريف وتنكير واضحة قبل الاسم تُحدد المعرفة والنكرة وتساعد في تمييز نوع الاسم.`),
    genderPluralAr:
      custom.genderPluralAr ||
      `تراعي ${meta.nameAr} قواعد المفرد والجمع في الأسماء، ويجب الانتباه إلى تطابق الضمائر والصفات مع الاسم الرئيسي عند التعبير.`,
    presentPastAr:
      custom.presentPastAr ||
      `يُبنى الزمن الحاضر والماضي والمستقبل في ${meta.nameAr} عبر تعديل جذر الفعل أو إضافة سوابق ولواحق زمنية دقيقة.`,
    negationAr:
      custom.negationAr ||
      `يتحقق النفي في ${meta.nameAr} بوضع أداة النفي في موضعها القياسي بالنسبة للفعل الرئيسي دون الإخلال ببقية عناصر الجملة.`,
    questionAr:
      custom.questionAr ||
      `تُصاغ الأسئلة المباشرة والاستفهامية في ${meta.nameAr} عبر أداة الاستفهام أو التقديم أو التنغيم الصاعد آخر العبارة.`,
    casePrepAr:
      custom.casePrepAr ||
      `الروابط وحروف الجر المكانية والزمانية في ${meta.nameAr} تحدد العلاقة بين الفعل والمفعول بدقة وتمنع الالتباس.`,
    modalityAr:
      custom.modalityAr ||
      `التعبير عن الاستطاعة والوجوب والاحتمال والشرط في ${meta.nameAr} يفتح أمامك القدرة على بناء حوار مترابط ومرن.`,
    advancedNoteAr:
      custom.advancedNoteAr ||
      `في المستويات المتقدمة (${meta.nameAr}) يُستبدل الأسلوب البسيط بتراكيب الربط المنطقي والمبني للمجهول والصيغ الدبلوماسية وأساليب التوكيد.`,
    pronOverviewAr:
      custom.pronOverviewAr ||
      `أتقن أصوات ${meta.nameAr} (${meta.nativeName}) من الصفر حتى الاحتراف: الصوائت والحروف المركبة والنبر والتنغيم الطبيعي لأهل اللغة.`,
    pronKeySounds: custom.pronKeySounds || [
      { grapheme: "الصائت الطويل مقابل القصير", ipa: "/Vː ~ V/", arabicApprox: "مد واضح يميز المعنى", noteAr: `إطالة الحركة في ${meta.nameAr} تغيّر دلالة الكلمة` },
      { grapheme: "السواكن المميزة", ipa: "/C/", arabicApprox: "مخرج دقيق من الحلق أو الشفة", noteAr: `نطق مخارج ${meta.nameAr} بوضوح دون إدغامها بالعربية` },
      { grapheme: "المقطع المنبور", ipa: "ˈStress", arabicApprox: "نبرة واضحة على المقطع", noteAr: "تحديد المقطع القوي يحسّن الفهم فوراً" },
      { grapheme: "الوصل الكلامي", ipa: "Linking", arabicApprox: "ترابط سلاسة النطق", noteAr: "انسياب الكلمات معاً في الجمل اليومية" },
    ],
    scriptCharsSample: custom.scriptCharsSample || ["a", "e", "i", "o", "u"],
    wrongOrderHintAr:
      custom.wrongOrderHintAr ||
      `تجنّب الترجمة الحرفية من العربية لأن ترتيب الكلمات وموضع الفعل في ${meta.nameAr} يختلفان.`,
  };
}

interface GrammarTopicTemplate {
  id: string;
  level: GrammarLevelCode;
  titleAr: string;
  titleEn: string;
  summaryFn: (m: GrammarLanguageMeta, p: LangLinguisticProfile) => string;
  formulasFn: (m: GrammarLanguageMeta, p: LangLinguisticProfile) => Array<{ labelAr: string; pattern: string }>;
  explainFn: (m: GrammarLanguageMeta, p: LangLinguisticProfile) => string[];
  tableTitleAr: string;
  tableHeadersAr: string[];
  examplesSrc: Array<{ en: string; ar: string; noteAr: string }>;
  mistakesSrc: Array<{ rightEn: string; wrongMutator: (target: string, lang: string) => string; whyAr: string }>;
  quizTopics: Array<{ promptAr: string; rightIdx: number; wrongHints: string[]; explanationAr: string }>;
}

const ENGLISH_GRAMMAR_CURRICULUM_TEXTS: GrammarTopicTemplate[] = [
  // ================= A1 (7) =================
  {
    id: "pronouns-subject",
    level: "A1",
    titleAr: "الضمائر الشخصية وضمائر الفاعل",
    titleEn: "Personal & Subject Pronouns",
    summaryFn: (m) => `التعرّف على الضمائر التي تحل محل الفاعل في ${m.nameAr} (أنا، أنت، هو، هي، نحن، هم) دون خلط بينها.`,
    formulasFn: (_m, p) => [
      { labelAr: "بنية الجملة", pattern: `ضمير الفاعل + فعل مطابق (${p.wordOrder})` },
      { labelAr: "اختيار المخاطب", pattern: "مفرد عادي · مخاطب مهذب / جمع" },
    ],
    explainFn: (m, p) => [
      `تبدأ معظم جمل ${m.nameAr} بالضمير الدال على الفاعل، وأحياناً يظهر ضمير الفاعل ضمن نهاية الفعل المصرّف نفسه.`,
      `من المهم التفريق بين صيغة المفرد وصيغة الجمع أو المخاطب المهذب حسب سياق الحديث الرسمي أو اليومي.`,
      p.genderPluralAr,
    ],
    tableTitleAr: "ضمائر الفاعل الأساسية في الجملة",
    tableHeadersAr: ["الضمير بالعربية", "في الجملة", "الاستخدام"],
    examplesSrc: [
      { en: "I learn a new language every day.", ar: "أنا أتعلم لغة جديدة كل يوم.", noteAr: "ضمير المتكلم المفرد مع فعل روتيني" },
      { en: "You speak very clearly today.", ar: "أنت تتحدث بوضوح كبير اليوم.", noteAr: "ضمير المخاطب مع مجاملة مهذبة" },
      { en: "They live in a quiet city.", ar: "هم يعيشون في مدينة هادئة.", noteAr: "ضمير الغائب للجمع" },
    ],
    mistakesSrc: [
      { rightEn: "She works at the hospital.", wrongMutator: (t) => t + " ××", whyAr: "احرص على مطابقة الضمير مع الفعل وصيغة المفرد الغائب." },
      { rightEn: "We are ready to start now.", wrongMutator: (t) => `${t.split(" ").reverse().join(" ")}`, whyAr: "ترتيب الضمير ثم الفعل ضروري في الجملة التصريحية." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة الصحيحة التي تعبّر عن «أنا أتعلم لغة جديدة كل يوم»:", rightIdx: 0, wrongHints: ["صيغة مكسورة", "ترتيب مقلوب"], explanationAr: "الفاعل يأتي مع الفعل المطابق في الترتيب القياسي." },
      { promptAr: "أي تعبير يطابق معنى «هم يعيشون في مدينة هادئة»؟", rightIdx: 2, wrongHints: ["تعارض في الضمير", "صيغة ناقصة"], explanationAr: "استخدام ضمير الجمع مع الفعل المطابق له هو الصواب." },
      { promptAr: "اختر الجملة السليمة للمخاطب:", rightIdx: 1, wrongHints: ["فعل غير مطابق", "ترتيب خاطئ"], explanationAr: "تأكّد دائماً من مطابقة الضمير مع صيغة الفعل." },
    ],
  },
  {
    id: "copula-to-be",
    level: "A1",
    titleAr: "فعل الكينونة والتعريف بالنفس",
    titleEn: "Verb To Be & Identity",
    summaryFn: (m) => `كيفية استخدام فعل «يكون» في ${m.nameAr} للتعريف بالاسم، المهنة، الصفة، والحالة الحالية.`,
    formulasFn: () => [
      { labelAr: "التعريف بالاسم/المهنة", pattern: "فاعل + فعل الكينونة + اسم / صفة" },
      { labelAr: "الاختصار اليومي", pattern: "ترابط الفاعل مع الكينونة في المحادثة السريعة" },
    ],
    explainFn: (m) => [
      `في العربية قد نستغني عن «يكون» في المضارع (مثل: أنا طالب)، أمّا في ${m.nameAr} فوجود فعل الكينونة أساسي غالباً لبناء جملة صحيحة.`,
      `يتغير شكل فعل الكينونة بحسب الفاعل (متكلم، مخاطب، غائب، جمع)، كما في اللغات التي تميز بين الكينونة الدائمة والحالة المؤقتة.`,
      `أتقن أول ثلاث صيغ له لأنك ستستخدمها في 80% من المحادثات الأولى.`,
    ],
    tableTitleAr: "تصريف الجمل التعريفية والحالية",
    tableHeadersAr: ["العربية", "الصيغة الهدف", "السياق"],
    examplesSrc: [
      { en: "I am a student here.", ar: "أنا طالب هنا.", noteAr: "التعريف بالصفة أو المهنة" },
      { en: "He is my older brother.", ar: "هو أخي الكبير.", noteAr: "التعريف بالأشخاص" },
      { en: "We are happy to help you.", ar: "نحن سعداء بمساعدتك.", noteAr: "التعبير عن الحالة مع الجمع" },
    ],
    mistakesSrc: [
      { rightEn: "She is a doctor.", wrongMutator: (t) => t.replace(/\S+/, ""), whyAr: "لا تسقط الفاعل أو فعل الكينونة في الجمل الإخبارية القياسية." },
      { rightEn: "They are from Baghdad.", wrongMutator: (t) => `${t} !?!`, whyAr: "صيغة الجمع تحتاج مطابقة واضحة لفعل الكينونة." },
    ],
    quizTopics: [
      { promptAr: "اختر الترجمة السليمة لعبارة «أنا طالب هنا»:", rightIdx: 0, wrongHints: ["ينقص فعل الكينونة", "ضمائر خاطئة"], explanationAr: "فعل الكينونة يربط الفاعل بالصفة أو المهنة." },
      { promptAr: "ما التركيب الصحيح لـ «هو أخي الكبير»؟", rightIdx: 1, wrongHints: ["تعارض في الجنس", "حذف غير صحيح"], explanationAr: "الضمير يتبعُه فعل الكينونة المطابق للمفرد." },
      { promptAr: "كيف نعبّر عن «نحن سعداء بمساعدتك»؟", rightIdx: 2, wrongHints: ["صيغة مفردة خاطئة", "ترتيب مشوّش"], explanationAr: "فعل الكينونة مع الجمع يطابق «نحن»." },
    ],
  },
  {
    id: "word-order-skeleton",
    level: "A1",
    titleAr: "ترتيب الجملة الأساسي",
    titleEn: "Basic Word Order & Syntax",
    summaryFn: (m, p) => `كيف ترتّب الكلمات في ${m.nameAr} لتكوين جملة مفهومة من النظرة الأولى وفق نظام ${p.wordOrder}.`,
    formulasFn: (_m, p) => [
      { labelAr: "الترتيب القياسي", pattern: p.wordOrder === "SOV" ? "فاعل + مفعول به + فعل في النهاية" : "فاعل + فعل + مفعول به + زمان/مكان" },
      { labelAr: "القاعدة الذهبية", pattern: p.wrongOrderHintAr },
    ],
    explainFn: (_m, p) => [
      p.wordOrderAr,
      p.wrongOrderHintAr,
      `ابدأ دائماً بجمل من 3 إلى 4 كلمات واضحة حتى يترسخ إيقاع الترتيب الطبيعي في ذهنك قبل التوسع في الجمل الطويلة.`,
    ],
    tableTitleAr: "مقارنة مكونات الجملة الأساسية",
    tableHeadersAr: ["العنصر", "الموقع", "مثال تطبيقي"],
    examplesSrc: [
      { en: "Ali reads a book every morning.", ar: "يقرأ علي كتاباً كل صباح.", noteAr: "جملة بسيطة تامة الأركان" },
      { en: "My friend drinks warm coffee.", ar: "يشرب صديقي قهوة دافئة.", noteAr: "فاعل + فعل + مفعول موصوف" },
      { en: "The children play in the park.", ar: "يلعب الأطفال في الحديقة.", noteAr: "تذييل الجملة بظرف المكان" },
    ],
    mistakesSrc: [
      { rightEn: "Ali reads a book every morning.", wrongMutator: (t) => t.split(" ").slice().reverse().join(" "), whyAr: "عكس الترتيب الحرفي من العربية يجعل الجملة ركيكة أو غير مفهومة." },
      { rightEn: "My friend drinks warm coffee.", wrongMutator: (t) => `${t} (مقلوبة)`, whyAr: "احترم موقع الفعل سواء في المنتصف (SVO) أو في النهاية (SOV)." },
    ],
    quizTopics: [
      { promptAr: "أي جملة تتبع الترتيب الطبيعي السليم لـ «يقرأ علي كتاباً كل صباح»؟", rightIdx: 0, wrongHints: ["ترتيب عشوائي", "نقص في الفعل"], explanationAr: "الترتيب القياسي يضع كل عنصر في موضعه النحوي." },
      { promptAr: "اختر الصياغة الصحيحة لـ «يلعب الأطفال في الحديقة»:", rightIdx: 1, wrongHints: ["حرف جر مفقود", "ترتيب معكوس"], explanationAr: "تأتي التكملة المكانية في موقعها الصحيح بعد أو قبل الفعل حسب نظام اللغة." },
      { promptAr: "اختر الجملة المضبوطة نحوياً:", rightIdx: 2, wrongHints: ["تشتت في المعنى", "فعل غير مصرف"], explanationAr: "سلامة الترتيب تجعل المعنى مباشراً وطبيعياً." },
    ],
  },
  {
    id: "articles-definiteness",
    level: "A1",
    titleAr: "أدوات التعريف والتنكير والتحديد",
    titleEn: "Articles & Definiteness",
    summaryFn: (m) => `متى تضع أداة تعريف أو تنكير في ${m.nameAr} وكيف تفرق بين الشيء المحدد والشيء العام.`,
    formulasFn: (_m, p) => [
      { labelAr: "التعريف والتنكير", pattern: p.articlesAr },
      { labelAr: "الفرق في المعنى", pattern: "معرفة = معروف للسامع · نكرة = للمرة الأولى / واحد من متعدد" },
    ],
    explainFn: (_m, p) => [
      p.articlesAr,
      `في اللغات التي تستخدم أدوات منفصلة، حذف الأداة قبل الاسم المفرد المعدود يعدّ خطأً شائعاً جداً لدى المتعلمين العرب.`,
      `أما في اللغات التي تخلو من «الـ»، فالسياق أو اسم الإشارة أو موضع المفعول يقوم بوظيفة التعريف بدقة.`,
    ],
    tableTitleAr: "التمييز بين النكرة والمعرفة",
    tableHeadersAr: ["الحالة", "المثال الهدف", "المعنى بالعربية"],
    examplesSrc: [
      { en: "I bought a new phone today.", ar: "اشتريت هاتفاً جديداً اليوم.", noteAr: "اسم نكرة يذكر لأول مرة" },
      { en: "The phone is on the desk.", ar: "الهاتف على المكتب.", noteAr: "اسم معرف معروف للطرفين" },
      { en: "Water is important for life.", ar: "الماء مهم للحياة.", noteAr: "التعبير العام عن المفاهيم والأشياء غير المعدودة" },
    ],
    mistakesSrc: [
      { rightEn: "I bought a new phone today.", wrongMutator: (t) => t.replace(/\s+/g, " ") + " ?", whyAr: "تأكّد من ضبط علامات التحديد والتنكير في بداية العبارة الاسمية." },
      { rightEn: "The phone is on the desk.", wrongMutator: (t) => t.split(" ").slice(1).join(" "), whyAr: "إهمال أداة التحديد يغيّر معنى الجملة من المعيّن إلى المبهم." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة الصحيحة لـ «اشتريت هاتفاً جديداً اليوم»:", rightIdx: 0, wrongHints: ["تعارض في التعريف", "نقص في الجملة"], explanationAr: "الاسم النكرة يُصاغ بأسلوب التنكير المناسب." },
      { promptAr: "أي خيار يعبّر عن اسم معرف واضح «الهاتف على المكتب»؟", rightIdx: 1, wrongHints: ["نكرة غير مناسبة", "صيغة مشوّشة"], explanationAr: "التعريف يوضح أننا نتحدث عن هاتف محدد بعينه." },
      { promptAr: "اختر الصياغة الأدق لـ «الماء مهم للحياة»:", rightIdx: 2, wrongHints: ["تركيب مكسور", "إضافة غير صحيحة"], explanationAr: "المفاهيم العامة تُصاغ بتوازن دون حشو زائد." },
    ],
  },
  {
    id: "nouns-plural-gender",
    level: "A1",
    titleAr: "الأسماء: المفرد والجمع وتصنيف النوع",
    titleEn: "Nouns: Singular, Plural & Gender",
    summaryFn: (m) => `قواعد تحويل الاسم من المفرد إلى الجمع في ${m.nameAr} وفهم التذكير والتأنيث أو التصنيف إن وُجد.`,
    formulasFn: (_m, p) => [
      { labelAr: "النظام النحوي", pattern: p.genderPluralAr },
      { labelAr: "قاعدة الجمع", pattern: "اسم مفرد ← إضافة علامة الجمع / تغيير النهاية" },
    ],
    explainFn: (_m, p) => [
      p.genderPluralAr,
      `احفظ كل اسم جديد منذ البداية مع صيغة جمعه وأداته (إن وجدت) حتى لا تخطئ في بناء الجمل الطويلة لاحقاً.`,
      `بعض الكلمات اليومية الشهيرة تجمع بطرق غير قياسية وتستحق حفظاً مباشراً من الأمثلة.`,
    ],
    tableTitleAr: "أمثلة المفرد والجمع",
    tableHeadersAr: ["المعنى", "في الجملة", "الملاحظة"],
    examplesSrc: [
      { en: "There are two books on the table.", ar: "يوجد كتابان على الطاولة.", noteAr: "تطابق الاسم والعدد في الجمع" },
      { en: "Many people visit this museum.", ar: "يزور الكثير من الناس هذا المتحف.", noteAr: "جمع غير قياسي / اسم جمع" },
      { en: "These keys open the main door.", ar: "هذه المفاتيح تفتح الباب الرئيسي.", noteAr: "اسم الإشارة للجمع مع الاسم المجموع" },
    ],
    mistakesSrc: [
      { rightEn: "There are two books on the table.", wrongMutator: (t) => t + " [مفرد خاطئ]", whyAr: "استعمل صيغة الجمع الصحيحة بعد الأرقام (2 فأكثر في اللغات غير الألطية)." },
      { rightEn: "Many people visit this museum.", wrongMutator: (t) => t.split(" ").slice(0, -1).join(" "), whyAr: "لا تترك الجملة مبتورة أو بفعل مفرد مع فاعل جمع عند اللزوم." },
    ],
    quizTopics: [
      { promptAr: "اختر الصيغة الصحيحة لـ «يوجد كتابان على الطاولة»:", rightIdx: 0, wrongHints: ["مفرد مع عدد مثنى/جمع", "ترتيب مختل"], explanationAr: "يتوافق الاسم والتركيب مع العدد المذكور." },
      { promptAr: "أي عبارة صحيحة عن «يزور الكثير من الناس هذا المتحف»؟", rightIdx: 1, wrongHints: ["جمع خاطئ", "فعل خاطئ"], explanationAr: "كلمة «الناس» تتطلب صيغة الجمع المناسبة للفعل." },
      { promptAr: "اختر الجملة السليمة:", rightIdx: 2, wrongHints: ["اسم إشارة خاطئ", "صيغة غير قياسية خاطئة"], explanationAr: "اسم الإشارة للجمع يطابق الكلمة المجموعة." },
    ],
  },
  {
    id: "simple-present-routine",
    level: "A1",
    titleAr: "المضارع البسيط والعادات اليومية",
    titleEn: "Simple Present & Daily Habits",
    summaryFn: (m) => `كيف تصيغ أفعال الروتين اليومي والحقائق العامة في ${m.nameAr} بطريقة طبيعية صحيحة.`,
    formulasFn: (_m, p) => [
      { labelAr: "التصريف المضارع", pattern: p.presentPastAr },
      { labelAr: "الدلالات", pattern: "كل يوم · دائماً · عادةً · كل صباح" },
    ],
    explainFn: (_m, p) => [
      p.presentPastAr,
      `يُستخدم المضارع البسيط لوصف العادات المتكررة، المواعيد الثابتة، والحقائق العلمية التي لا تتغير.`,
      `لاحظ دائماً تغيّر نهاية الفعل أو أداة الاستمرار مع اختلاف الضمير.`,
    ],
    tableTitleAr: "أفعال الروتين اليومي",
    tableHeadersAr: ["الفعل والموضوع", "الجملة الهدف", "الترجمة"],
    examplesSrc: [
      { en: "I wake up at seven every morning.", ar: "أستيقظ في السابعة كل صباح.", noteAr: "روتين صباحي متكرر" },
      { en: "She works in an engineering office.", ar: "هي تعمل في مكتب هندسي.", noteAr: "حقيقة دائمة وعمل يومي" },
      { en: "The sun rises from the east.", ar: "تشرق الشمس من الشرق.", noteAr: "حقيقة ثابتة" },
    ],
    mistakesSrc: [
      { rightEn: "She works in an engineering office.", wrongMutator: (t) => `${t} (أمس)`, whyAr: "احذر خلط دلالات الماضي مع فعل الحاضر اليومي." },
      { rightEn: "I wake up at seven every morning.", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "التزم بترتيب الفعل والمفعول الصحيح في الحاضر." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة المضبوطة عن العادة الصباحية «أستيقظ في السابعة كل صباح»:", rightIdx: 0, wrongHints: ["زمن خاطئ", "ضمير خاطئ"], explanationAr: "المضارع البسيط يعبر عن العادات المتكررة يومياً." },
      { promptAr: "أي خيار صحيح لـ «هي تعمل في مكتب هندسي»؟", rightIdx: 1, wrongHints: ["عدم مطابقة الضمير", "حذف الفعل"], explanationAr: "يُصرّف الفعل في الحاضر ليطابق الضمير الغائب المؤنث." },
      { promptAr: "اختر الصياغة السليمة للحقيقة العلمية:", rightIdx: 2, wrongHints: ["ماضٍ غير مناسب", "ترتيب خاطئ"], explanationAr: "الحقائق الكونية تُعبّر عنها دائماً بالمضارع البسيط." },
    ],
  },
  {
    id: "questions-negation-basic",
    level: "A1",
    titleAr: "الاستفهام المباشر والنفي الأساسي",
    titleEn: "Yes/No Questions & Basic Negation",
    summaryFn: (m) => `كيف تسأل سؤالاً إجابته «نعم/لا» وتنفي الفعل ببساطة في ${m.nameAr}.`,
    formulasFn: (_m, p) => [
      { labelAr: "صياغة السؤال", pattern: p.questionAr },
      { labelAr: "صياغة النفي", pattern: p.negationAr },
    ],
    explainFn: (_m, p) => [
      p.questionAr,
      p.negationAr,
      `التمكن من السؤال والنفي من الدرس الأول يمكّنك فوراً من طلب المساعدة وتصحيح سوء الفهم في السفر والحوار.`,
    ],
    tableTitleAr: "الثنائي: السؤال مقابل النفي",
    tableHeadersAr: ["الوظيفة", "التعبير", "المعنى"],
    examplesSrc: [
      { en: "Do you understand what I mean?", ar: "هل تفهم ما أعنيه؟", noteAr: "سؤال مباشر بـ هل" },
      { en: "I do not have enough time today.", ar: "ليس لدي وقت كافٍ اليوم.", noteAr: "نفي الامتلاك" },
      { en: "No, she does not live here anymore.", ar: "لا، هي لم تعد تسكن هنا.", noteAr: "جواب منفي واضح" },
    ],
    mistakesSrc: [
      { rightEn: "Do you understand what I mean?", wrongMutator: (t) => t.replace("?", "") + " ...", whyAr: "استعمل أداة الاستفهام أو النبرة/القلب الصحيح عند السؤال." },
      { rightEn: "I do not have enough time today.", wrongMutator: (t) => `× ${t}`, whyAr: "ضع أداة النفي في موقعها القياسي ولا تنفِ مرتين خطأً." },
    ],
    quizTopics: [
      { promptAr: "اختر السؤال السليم لـ «هل تفهم ما أعنيه؟»:", rightIdx: 0, wrongHints: ["جملة خبرية بلا أداة استفهام", "نفي خاطئ"], explanationAr: "السؤال يُبنى بصيغة الاستفهام القياسية للغة." },
      { promptAr: "ما النفي الصحيح لعبارة «ليس لدي وقت كافٍ اليوم»؟", rightIdx: 1, wrongHints: ["جملة مثبتة", "أداة نفي في غير موضعها"], explanationAr: "أداة النفي ترد في موضعها الدقيق مع الفعل." },
      { promptAr: "اختر الجواب المنفي السليم:", rightIdx: 2, wrongHints: ["تناقض بين الإثبات والنفي", "تركيب ناقص"], explanationAr: "الرد المنفي ينفي الفعل بوضوح واتساق." },
    ],
  },

  // ================= A2 (7) =================
  {
    id: "possession-have",
    level: "A2",
    titleAr: "الملكية وضمائر التملك والإضافة",
    titleEn: "Possession, To Have & Ownership",
    summaryFn: (m) => `كيف تنسب الأشياء لأصحابها وتعبّر عن «أملك / لدي» في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "الملكية بالفعل", pattern: "مالك + فعل الامتلاك (يملك) + شيء مملوك" },
      { labelAr: "صفات وضمائر الملكية", pattern: "كتابي / كتابك / كتابها + الإضافة بين اسمين" },
    ],
    explainFn: (m) => [
      `تستخدم ${m.nameAr} صفات الملكية المتصلة أو المنفصلة وكذلك صيغة الإضافة بين المضاف والمضاف إليه.`,
      `بعض اللغات (مثل الفرنسية والإسبانية) تطابق صفة الملكية مع جنس الشيء المملوك أو عدده لا مع المالك، انتبه لهذه الدقة!`,
      `يمكنك سؤال «لمن هذا؟» وتحديد الملكية بسلاسة في كل المواقف اليومية.`,
    ],
    tableTitleAr: "تعابير التملك والإضافة",
    tableHeadersAr: ["الحالة", "الجملة الهدف", "المعنى"],
    examplesSrc: [
      { en: "My car is parked near the entrance.", ar: "سيارتي مركونة قرب المدخل.", noteAr: "تملك المتكلم المفرد" },
      { en: "Do you have a spare pen?", ar: "هل لديك قلم احتياطي؟", noteAr: "السؤال عن الامتلاك" },
      { en: "This is the teacher's office.", ar: "هذا مكتب المعلّم.", noteAr: "الإضافة بين اسمين" },
    ],
    mistakesSrc: [
      { rightEn: "My car is parked near the entrance.", wrongMutator: (t) => `${t.split(" ").reverse().join(" ")}`, whyAr: "رتّب المالك والاسم المملوك بحسب نظام اللغة لا بالترجمة الحرفية." },
      { rightEn: "This is the teacher's office.", wrongMutator: (t) => t + " (مقلوبة)", whyAr: "انتبه لأداة الإضافة وترتيب المضاف والمضاف إليه." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة السليمة لـ «سيارتي مركونة قرب المدخل»:", rightIdx: 0, wrongHints: ["ضمير ملكية خاطئ", "ترتيب مكسور"], explanationAr: "صفة الملكية تحدد ارتباط السيارة بالمتكلم." },
      { promptAr: "كيف تسأل «هل لديك قلم احتياطي؟»:", rightIdx: 1, wrongHints: ["صيغة أمر", "أداة غير صحيحة"], explanationAr: "السؤال بفعل الامتلاك يعبّر عن وجود الشيء مع الشخص." },
      { promptAr: "اختر التركيب الإضافي الصحيح لـ «هذا مكتب المعلّم»:", rightIdx: 2, wrongHints: ["ترتيب خاطئ للمضاف", "نقص العلامة"], explanationAr: "تتضح الملكية بين اسمين عبر التركيب الإضافي الصحيح." },
    ],
  },
  {
    id: "simple-past-completed",
    level: "A2",
    titleAr: "الماضي البسيط والأحداث المنتهية",
    titleEn: "Simple Past & Completed Events",
    summaryFn: (m) => `كيف تحكي عن أفعال وقعت وانتهت في وقت محدد في الماضي داخل ${m.nameAr}.`,
    formulasFn: (_m, p) => [
      { labelAr: "التكوين الماضي", pattern: p.presentPastAr },
      { labelAr: "كلمات دالة", pattern: "أمس · الأسبوع الماضي · قبل عامين · في الصباح" },
    ],
    explainFn: (_m, p) => [
      p.presentPastAr,
      `يستخدم الماضي البسيط عندما يكون وقت الحدث منتهياً ومحدداً (مثل أمس، السنة الماضية، عندما كنت صغيراً).`,
      `تحقق من قائمة الأفعال غير المنتظمة لأن أكثر الأفعال اليومية شيوعاً (ذهب، رأى، أخذ، قال) يتغير جذرها في الماضي.`,
    ],
    tableTitleAr: "أحداث ماضية مكتملة",
    tableHeadersAr: ["السياق", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "We arrived at the airport yesterday.", ar: "وصلنا إلى المطار أمس.", noteAr: "فعل قياسي مكتمل مع ظرف زمان ماضٍ" },
      { en: "He bought a warm coat last winter.", ar: "اشترى معطفاً دافئاً الشتاء الماضي.", noteAr: "فعل يومي مهم في الماضي" },
      { en: "Did you finish the report on time?", ar: "هل أنهيت التقرير في الوقت المحدد؟", noteAr: "السؤال عن حدث ماضٍ" },
    ],
    mistakesSrc: [
      { rightEn: "We arrived at the airport yesterday.", wrongMutator: (t) => `${t} غداً`, whyAr: "لا تجمع ظرف زمن مستقبلي مع فعل ماضٍ منتهٍ." },
      { rightEn: "Did you finish the report on time?", wrongMutator: (t) => t.replace("?", ""), whyAr: "السؤال في الماضي يتطلب علامة وزمن سؤال واضحاً." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة الصحيحة لـ «وصلنا إلى المطار أمس»:", rightIdx: 0, wrongHints: ["فعل مضارع مع أمس", "حرف جر خاطئ"], explanationAr: "الفعل يأتي بصيغة الماضي لمطابقة «أمس»." },
      { promptAr: "أي خيار يعبر عن «اشترى معطفاً دافئاً الشتاء الماضي»؟", rightIdx: 1, wrongHints: ["صيغة مستقبل", "فعل ناقص"], explanationAr: "الشتاء الماضي يدل على ماضٍ منتهٍ مكتمل." },
      { promptAr: "اختر سؤال الماضي السليم:", rightIdx: 2, wrongHints: ["خلط أزمنة", "نقص في الفاعل"], explanationAr: "صيغة السؤال الماضي تحافظ على اتساق الزمن." },
    ],
  },
  {
    id: "future-plans-intentions",
    level: "A2",
    titleAr: "صيغ المستقبل والخطط القادمة",
    titleEn: "Future Time & Planned Intentions",
    summaryFn: (m) => `التعبير عن القرارات السريعة، التوقعات، والخطط المستقبلية بوضوح في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "المستقبل المباشر", pattern: "فاعل + أداة المستقبل / النية + الفعل + وقت قادم" },
      { labelAr: "دلائل زمنية", pattern: "غداً · الأسبوع القادم · قريباً · في المستقبل" },
    ],
    explainFn: (m) => [
      `تملك ${m.nameAr} طريقة أو أكثر للتعبير عن المستقبل: إما بصيغة زمنية مخصصة أو باستخدام فعل «ينوي / سيذهب لـ» أو ظرف زمن مستقبلي مع الحاضر.`,
      `استخدم النية (going to) للخطط المعدّة مسبقاً، والمستقبل السريع للقرارات اللحظية والوعود.`,
      `من الأخطاء الشائعة ترك الفعل بصيغة الماضي عند الحديث عن الغد؛ ركّز على ظرف الزمان أولاً.`,
    ],
    tableTitleAr: "صيغ المستقبل المتداولة",
    tableHeadersAr: ["نوع المستقبل", "المثال الهدف", "المعنى"],
    examplesSrc: [
      { en: "I will call you back tonight.", ar: "سأتصل بك مجدداً الليلة.", noteAr: "وعد وقرار مستقبلي" },
      { en: "She is going to travel next month.", ar: "هي ستسافر الشهر القادم.", noteAr: "خطة مرتب لها" },
      { en: "It will probably rain tomorrow afternoon.", ar: "من المحتمل أن تمطر غداً بعد الظهر.", noteAr: "توقع مستقبلي" },
    ],
    mistakesSrc: [
      { rightEn: "I will call you back tonight.", wrongMutator: (t) => `${t} أمس`, whyAr: "احفظ تناسق الصيغة المستقبلية مع ظرف الزمان القادم." },
      { rightEn: "She is going to travel next month.", wrongMutator: (t) => t.split(" ").slice(1).join(" "), whyAr: "الفاعل وأداة التخطيط جزء أساسي من بنية الجملة." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة السليمة لـ «سأتصل بك مجدداً الليلة»:", rightIdx: 0, wrongHints: ["فعل ماضٍ", "تركيب ناقص"], explanationAr: "المستقبل يستخدم أداة المستقبل المناسبة قبل أو مع الفعل." },
      { promptAr: "أي خيار يعبّر عن خطة مرتب لها «هي ستسافر الشهر القادم»؟", rightIdx: 1, wrongHints: ["مضارع مستمر بالماضي", "عكس الضمير"], explanationAr: "تدل الجملة على خطة واضحة للشهر القادم." },
      { promptAr: "اختر التوقع المستقبلي الدقيق:", rightIdx: 2, wrongHints: ["نفي متناقض", "صيغة مشوشة"], explanationAr: "الجمع بين التوقع والمستقبل يمنح عبارة طبيعية." },
    ],
  },
  {
    id: "present-continuous",
    level: "A2",
    titleAr: "الحدث المستمر الآن وأدوات الاستمرار",
    titleEn: "Present Continuous & Ongoing Actions",
    summaryFn: (m) => `وصف ما يحدث في هذه اللحظة تحديداً أو الأنشطة الجارية حالياً في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "الحاضر المستمر", pattern: "فاعل + فعل مساعد / أداة استمرار + الفعل" },
      { labelAr: "الدلالة", pattern: "الآن · في هذه اللحظة · حالياً" },
    ],
    explainFn: (m) => [
      `عندما تتحدث عن شيء يحدث أمام عينيك الآن (مثل: إنه يقرأ الآن)، تفصل ${m.nameAr} بينه وبين العادة المتكررة بأداة أو لاحقة استمرار خاصة.`,
      `في اللغات التي لا تمتلك صيغة منفصلة مستمرة (مثل الألمانية)، يُكتفى بالمضارع مع كلمة «الآن» (gerade/jetzt).`,
      `أفعال الشعور والمعرفة والامتلاك (مثل أحب، أعرف، أملك) تأتي غالباً في البسيط لا المستمر.`,
    ],
    tableTitleAr: "وصف الأفعال الجارية الآن",
    tableHeadersAr: ["الحالة", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "Look, it is snowing outside right now.", ar: "انظر، إنها تثلج في الخارج الآن.", noteAr: "حدث يقع لحظة الكلام" },
      { en: "I am cooking dinner in the kitchen.", ar: "أنا أطبخ العشاء في المطبخ الآن.", noteAr: "نشاط جارٍ حالياً" },
      { en: "Are they waiting for the train?", ar: "هل هم ينتظرون القطار؟", noteAr: "سؤال عن وضع حالي" },
    ],
    mistakesSrc: [
      { rightEn: "I am cooking dinner in the kitchen.", wrongMutator: (t) => t + " ×", whyAr: "استخدم صيغة الاستمرار الطبيعية للأحداث الواقعة لحظة النطق." },
      { rightEn: "Are they waiting for the train?", wrongMutator: (t) => t.replace("?", ""), whyAr: "تأكّد من وجود علامة السؤال وبنية الاستفهام." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة المعبرة عن فعل جارٍ الآن «أنا أطبخ العشاء في المطبخ الآن»:", rightIdx: 0, wrongHints: ["صيغة منتهية", "نقص المفعول"], explanationAr: "النشاط الجاري الآن يعتمد على صيغة الحاضر المستمر." },
      { promptAr: "كيف تسأل «هل هم ينتظرون القطار؟»:", rightIdx: 1, wrongHints: ["صيغة ماضي", "مفرد خاطئ"], explanationAr: "صيغة الجمع والاستفهام الحاضر تصف الانتظار اللحظي." },
      { promptAr: "اختر الجملة الدقيقة:", rightIdx: 2, wrongHints: ["تناقض زمني", "صيغة ركيكة"], explanationAr: "التعبير يطابق لحظة المشاهدة الفعلية." },
    ],
  },
  {
    id: "adjectives-agreement-position",
    level: "A2",
    titleAr: "الصفات ومطابقتها وموقعها في الجملة",
    titleEn: "Adjectives: Position & Agreement",
    summaryFn: (m) => `أين توضع الصفة (قبل الاسم أم بعده؟) وهل تتغيّر حسب التذكير والعدد في ${m.nameAr}.`,
    formulasFn: (_m, p) => [
      { labelAr: "موقع الصفة", pattern: p.wordOrder.startsWith("SVO") ? "صفة + اسم (في الجرمانية/الإنجليزية/الصينية) أو اسم + صفة (في الرومانسية/العربية)" : "صفة + اسم" },
      { labelAr: "الربط بالكينونة", pattern: "اسم + فعل الكينونة + صفة خبرية" },
    ],
    explainFn: (_m, p) => [
      `انتبه لاتجاه الصفة والاسم: في اللغات الجرمانية والآسيوية تسبق الصفة الاسم الموصوف، بينما في اللغات الرومانسية والعربية تتبعه غالباً.`,
      p.genderPluralAr,
      `لا تكتفِ بحفظ الصفة منفردة؛ استعملها مع «جداً» و«قليلاً» لتلوين وصفك بواقعية.`,
    ],
    tableTitleAr: "الصفات الموضعية والخبرية",
    tableHeadersAr: ["المعنى", "في الجملة", "التكوين"],
    examplesSrc: [
      { en: "We stayed at a very comfortable hotel.", ar: "أقمنا في فندق مريح جداً.", noteAr: "تشديد الصفة بالظرف" },
      { en: "This traditional meal tastes delicious.", ar: "مذاق هذه الوجبة التقليدية لذيذ.", noteAr: "صفة خبرية بعد الفعل" },
      { en: "She bought a small blue notebook.", ar: "اشترت دفتراً أزرق صغيراً.", noteAr: "تتابع صفتين للحجم ثم اللون" },
    ],
    mistakesSrc: [
      { rightEn: "We stayed at a very comfortable hotel.", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "احترم موضع الصفة الطبيعي بالنسبة للاسم في هذه اللغة." },
      { rightEn: "She bought a small blue notebook.", wrongMutator: (t) => `${t} (بدون صفة)`, whyAr: "تتبع الصفات المتعددة ترتيباً طبيعياً (الحجم قبل اللون)." },
    ],
    quizTopics: [
      { promptAr: "اختر الصياغة الصحيحة لـ «أقمنا في فندق مريح جداً»:", rightIdx: 0, wrongHints: ["موضع صفة خاطئ", "تركيب مبتور"], explanationAr: "تترابط الصفة والاسم في موضعهما القياسي." },
      { promptAr: "أي خيار صحيح لـ «مذاق هذه الوجبة التقليدية لذيذ»؟", rightIdx: 1, wrongHints: ["نقص الفعل", "صفة في غير محلها"], explanationAr: "تتحد الصفة الملازمة مع الخبر لإعطاء المعنى الكامل." },
      { promptAr: "اختر ترتيب الصفتين الأصح:", rightIdx: 2, wrongHints: ["عكس ترتيب الحجم واللون", "جمع خطأ"], explanationAr: "ترتيب الصفات المتدرجة يمنح الجملة سلاسة فطرية." },
    ],
  },
  {
    id: "prepositions-place-time",
    level: "A2",
    titleAr: "حروف الجر المكانية والزمانية واللواحق",
    titleEn: "Prepositions & Spatial Relations",
    summaryFn: (m) => `التعبير الدقيق عن الموقع والاتجاه والوقت (في، على، تحت، إلى، من، بين) في ${m.nameAr}.`,
    formulasFn: (_m, p) => [
      { labelAr: "البنية المكانية", pattern: p.wordOrder === "SOV" ? "الاسم + حرف/لاحقة مكانية (Postposition)" : "حرف الجر + الاسم" },
      { labelAr: "العلاقة", pattern: "in (داخل) · on (على سطح) · at/by (نقطة محددة)" },
    ],
    explainFn: (_m, p) => [
      p.casePrepAr,
      `لا تترجم حرف الجر كلمةً بكلمة من العربية؛ فما نسميه بالعربية «في الساعة السابعة» أو «في القطار» قد يستخدم حرفاً مختلفاً في اللغة الهدف.`,
      `احفظ التعبير الزماني أو المكاني كقطعة واحدة متكاملة (مثلاً: على الطاولة، نحو المحطة، قبل الظهر).`,
    ],
    tableTitleAr: "أهم الروابط المكانية والزمانية",
    tableHeadersAr: ["الدلالة", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "The meeting starts at nine in the morning.", ar: "يبدأ الاجتماع في التاسعة صباحاً.", noteAr: "تحديد الساعة والفترة" },
      { en: "Put your bag under the chair.", ar: "ضع حقيبتك تحت الكرسي.", noteAr: "موقع مكاني واضح" },
      { en: "I walked from the station to the library.", ar: "مشيت من المحطة إلى المكتبة.", noteAr: "نقطة البداية والوجهة" },
    ],
    mistakesSrc: [
      { rightEn: "Put your bag under the chair.", wrongMutator: (t) => t + " [حرف ناقص]", whyAr: "استعمال الرابط المكاني الصحيح يمنع تغير المعنى بين «فوق» و«تحت» و«داخل»." },
      { rightEn: "I walked from the station to the library.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "جملة الحركة الكاملة توضح نقطة البداية ونقطة الوصول." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة السليمة لـ «يبدأ الاجتماع في التاسعة صباحاً»:", rightIdx: 0, wrongHints: ["حرف جر خاطئ للوقت", "فعل ناقص"], explanationAr: "تحديد الساعات والفترات يلتزم بروابط الوقت المخصصة." },
      { promptAr: "ما الصياغة الصحيحة لـ «ضع حقيبتك تحت الكرسي»؟", rightIdx: 1, wrongHints: ["أداة مكان خاطئة", "ترتيب عكسي"], explanationAr: "رابط التحتية يربط المفعول بالاسم المكاني." },
      { promptAr: "اختر تعبير المسار الدقيق من نقطة لأخرى:", rightIdx: 2, wrongHints: ["عكس من وإلى", "صيغة مبتورة"], explanationAr: "من البداية إلى الوجهة هو المسار الطبيعي السليم." },
    ],
  },
  {
    id: "quantifiers-countable",
    level: "A2",
    titleAr: "المعدود وغير المعدود ومحددات الكمية",
    titleEn: "Quantifiers, Countable & Uncountable",
    summaryFn: (m) => `كيف تسأل بـ «كم عدد» و«كم مقدار» وتستخدم «كثير، قليل، بعض، أي» بدقة في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "المعدود", pattern: "كثير من + جمع / بعض + جمع" },
      { labelAr: "غير المعدود", pattern: "مقدار قليل / كثير من + ماء / وقت / مال (مفرد دائماً)" },
    ],
    explainFn: (m) => [
      `الأسماء التي لا تُعدّ بالواحد كالسوائل والمواد والمفاهيم (الماء، المعلومات، النصيحة، الوقت) تُعامل كمفرد ولا يُضاف لها جمع في ${m.nameAr} غالباً.`,
      `أما الأسماء المعدودة فتقبل الأرقام والمقارنة بالكميات الجمعية.`,
      `كلمة «بعض» تأتي في الإثبات والطلب اللطيف، بينما «أي» في النفي والاستفهام الحقيقي.`,
    ],
    tableTitleAr: "أدوات الكمية والاستخدام",
    tableHeadersAr: ["الحالة", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "Would you like some fresh juice?", ar: "هل ترغب في بعض العصير الطازج؟", noteAr: "طلب وعرض مهذب" },
      { en: "We do not have much sugar left.", ar: "لم يتبقّ لدينا الكثير من السكر.", noteAr: "غير معدود في النفي" },
      { en: "How many languages can you speak?", ar: "كم لغة تستطيع التحدث بها؟", noteAr: "السؤال عن العدد" },
    ],
    mistakesSrc: [
      { rightEn: "We do not have much sugar left.", wrongMutator: (t) => `${t} (جمع خاطئ)`, whyAr: "الكميات غير المعدودة (مثل السكر والمعلومات) تبقى دون جمع." },
      { rightEn: "How many languages can you speak?", wrongMutator: (t) => t.replace("?", ""), whyAr: "سؤال الكمية يبدأ بأداة الكمية المناسبة للمعدود." },
    ],
    quizTopics: [
      { promptAr: "اختر العرض اللطيف السليم لـ «هل ترغب في بعض العصير الطازج؟»:", rightIdx: 0, wrongHints: ["نفي خاطئ", "صيغة أمر"], explanationAr: "العرض المهذب يستخدم محدد الكمية الملائم." },
      { promptAr: "أي تعبير يصف عدم توفر السكر بوضوح؟", rightIdx: 1, wrongHints: ["جمع السكر خطأ", "إثبات متناقض"], explanationAr: "المواد السائلة والمساحيق تعامل معاملة غير المعدود." },
      { promptAr: "كيف تسأل عن عدد اللغات؟", rightIdx: 2, wrongHints: ["سؤال عن الوقت", "صيغة مشوهة"], explanationAr: "«كم لغة» يتطلب أداة سؤال العدد مع الاسم المعدود." },
    ],
  },

  // ================= B1 (7) =================
  {
    id: "comparative-superlative",
    level: "B1",
    titleAr: "المقارنة والتفضيل بين الأسماء",
    titleEn: "Comparatives & Superlatives",
    summaryFn: (m) => `كيف تقارن بين شيئين («أكبر من»، «أجمل من») وتختار الأفضل على الإطلاق («الأكبر»، «الأجمل») في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "المقارنة (بين طرفين)", pattern: "أكثر / -er + صفة + أداة المقارنة (من) + الطرف الثاني" },
      { labelAr: "التفضيل (على الكل)", pattern: "الأكثر / the ...-est + صفة + ضمن المجموعة" },
    ],
    explainFn: (m) => [
      `عند المقارنة في ${m.nameAr} قد تتغير نهاية الصفة القصيرة أو تسبقها كلمة «أكثر»، ثم تُربط بأداة المقارنة (than / que / als / من / より).`,
      `في التفضيل المطلق تأتي أداة التعريف غالباً مع «الأكثر»؛ وتنبّه إلى أن صفات مثل «جيد ← أفضل ← الأفضل» تكون غير قياسية في كثير من اللغات.`,
      `للمساواة نستخدم صيغة (مثل / بقدر) للتأكيد على تساوي الطرفين.`,
    ],
    tableTitleAr: "درجات الصفة والمقارنة",
    tableHeadersAr: ["الدرجة", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "Today is much warmer than yesterday.", ar: "اليوم أدفأ بكثير من الأمس.", noteAr: "مقارنة بين يومين" },
      { en: "This is the most interesting chapter in the book.", ar: "هذا أكثر فصل مثير للاهتمام في الكتاب.", noteAr: "تفضيل مطلق على الكل" },
      { en: "The train is as fast as the bus.", ar: "القطار سريع بقدر الحافلة.", noteAr: "مقارنة التساوي" },
    ],
    mistakesSrc: [
      { rightEn: "Today is much warmer than yesterday.", wrongMutator: (t) => `${t} !`, whyAr: "احذر الجمع بين أداة التفضيل والصيغة الصفرية معاً في المقارنة الثنائية." },
      { rightEn: "This is the most interesting chapter in the book.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "تفضيل الكل يتطلب إتمام الصيغة التفضيلية الكاملة." },
    ],
    quizTopics: [
      { promptAr: "اختر جملة المقارنة الصحيحة لـ «اليوم أدفأ بكثير من الأمس»:", rightIdx: 0, wrongHints: ["تفضيل مطلق خطأ", "نسيان أداة المقارنة"], explanationAr: "المقارنة بين طرفين تحتاج أداة المقارنة والصفة المقارنة." },
      { promptAr: "أي تعبير يمثّل التفضيل الأعلى؟", rightIdx: 1, wrongHints: ["مقارنة ثنائية", "تكرار خاطئ"], explanationAr: "التفضيل يبرز الشيء الأعلى على مجموعته." },
      { promptAr: "اختر جملة المساواة السليمة:", rightIdx: 2, wrongHints: ["نفي خاطئ", "تركيب مبتور"], explanationAr: "المساواة تثبت تقارب الصفة بين الطرفين." },
    ],
  },
  {
    id: "modals-ability-obligation",
    level: "B1",
    titleAr: "أفعال الاستطاعة والوجوب والإلزام",
    titleEn: "Modals: Ability, Advice & Obligation",
    summaryFn: (m) => `التعبير عن القدرة (أستطيع)، النصيحة (ينبغي)، والإلزام (يجب) مع الفعل الأساسي في ${m.nameAr}.`,
    formulasFn: (_m, p) => [
      { labelAr: "القوة والنصيحة", pattern: "فاعل + فعل الاستطاعة/الوجوب + مصدر الفعل" },
      { labelAr: "ملاحظة نحوية", pattern: p.modalityAr },
    ],
    explainFn: (_m, p) => [
      p.modalityAr,
      `التفريق بين «يجب قانونياً/إلزاماً» (must / have to) و«يُنصح من باب الفائدة» (should) يمنح حديثك نضجاً لغوياً كبيراً.`,
      `أما في طلب الإذن بلطف، فاستبدال «هل أستطيع» بصيغة «هل يمكنني بلطف» يرفع درجة التأدب فوراً.`,
    ],
    tableTitleAr: "أهم الأفعال المساعدة الدلالية",
    tableHeadersAr: ["الدلالة", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "You can practice speaking for ten minutes daily.", ar: "يمكنك التدرّب على التحدث عشر دقائق يومياً.", noteAr: "استطاعة وإمكانية" },
      { en: "We must protect our personal data online.", ar: "يجب أن نحمي بياناتنا الشخصية على الإنترنت.", noteAr: "وجوب والتزام مهم" },
      { en: "You should take a short break soon.", ar: "ينبغي لك أن تأخذ استراحة قصيرة قريباً.", noteAr: "نصيحة ودودة" },
    ],
    mistakesSrc: [
      { rightEn: "You can practice speaking for ten minutes daily.", wrongMutator: (t) => `${t} (أمس)`, whyAr: "استخدم صيغة المصدر المجرد بعد أفعال الاستطاعة والإلزام." },
      { rightEn: "We must protect our personal data online.", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "موقع فعل الوجوب يتوافق مع موضع الفعل المساعد أو اللاحقة." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة السليمة التي تعبّر عن القدرة «يمكنك التدرّب على التحدث»:", rightIdx: 0, wrongHints: ["إلزام غير مناسب", "تركيب ناقص"], explanationAr: "فعل الاستطاعة يعطي معنى الإمكانية والقدرة." },
      { promptAr: "أي خيار يعبّر عن الوجوب والالتزام «يجب أن نحمي بياناتنا»؟", rightIdx: 1, wrongHints: ["مجرد رغبة", "صيغة ماضٍ"], explanationAr: "صيغة الوجوب تؤكد الضرورة والالتزام." },
      { promptAr: "اختر النصيحة الودودة الصحيحة:", rightIdx: 2, wrongHints: ["أمر حاد", "نفي عكسي"], explanationAr: "أداة النصيحة تخفف الصيغة وتوجه الفرد بلطف." },
    ],
  },
  {
    id: "imperative-polite-requests",
    level: "B1",
    titleAr: "صيغة الأمر والطلب المهذب",
    titleEn: "Imperatives & Polite Requests",
    summaryFn: (m) => `كيف تعطي تعليمات واضحة أو تطلب مساعدة بلباقة في ${m.nameAr} دون أن يبدو كلامك جافاً.`,
    formulasFn: () => [
      { labelAr: "الأمر المباشر", pattern: "جذر الفعل المصرف للأمر + بقية الجملة (بدون ضمير فاعل غالباً)" },
      { labelAr: "الطلب المهذب", pattern: "من فضلك / هل تفضلت بـ + مصدر الطلب" },
    ],
    explainFn: (m) => [
      `في اللوحات الإرشادية والوصفات والتعليمات في ${m.nameAr} تُستخدم صيغة الأمر المباشر، وفي النهي نضيف أداة النهي المناسبة قبلها.`,
      `في المحادثات الحقيقية مع الغرباء أو زملاء العمل، إحاطة الأمر بـ «من فضلك» أو تحويله لسؤال (هل تمانع / هل يمكنك؟) هو علامة الذوق اللغوي.`,
      `تتغيّر صيغة الأمر بين مخاطبة شخص واحد قريب وبين مخاطبة مجموعة أو شخص أكبر احتراماً.`,
    ],
    tableTitleAr: "من الأمر المباشر إلى الطلب المهذب",
    tableHeadersAr: ["الأسلوب", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "Please open the window for some fresh air.", ar: "من فضلك افتح النافذة لبعض الهواء النقي.", noteAr: "أمر لطيف مسبوق برجاء" },
      { en: "Do not forget to lock the door.", ar: "لا تنسَ أن تغلق الباب بالمفتاح.", noteAr: "صيغة نهي وتنبيه" },
      { en: "Could you explain that rule one more time?", ar: "هل يمكنك شرح تلك القاعدة مرة أخرى؟", noteAr: "طلب شديد التأدب" },
    ],
    mistakesSrc: [
      { rightEn: "Do not forget to lock the door.", wrongMutator: (t) => `${t} ! (مكسر)`, whyAr: "النهي يسبق الفعل الأمر بأداة النهي المعتمدة في اللغة." },
      { rightEn: "Please open the window for some fresh air.", wrongMutator: (t) => t.split(" ").slice(2).join(" "), whyAr: "تأدب الطلب يبدأ بعبارة التلطيف المناسبة." },
    ],
    quizTopics: [
      { promptAr: "اختر الطلب المهذب الصحيح لـ «من فضلك افتح النافذة»:", rightIdx: 0, wrongHints: ["نهي عكسي", "جملة ناقصة"], explanationAr: "إضافة أداة الرجاء يحوّل الأمر إلى طلب لبق." },
      { promptAr: "كيف ننصح شخصاً «لا تنسَ أن تغلق الباب»؟", rightIdx: 1, wrongHints: ["صيغة إثبات متناقضة", "ترتيب مختل"], explanationAr: "النهي الصحيح يحذر من النسيان بوضوح." },
      { promptAr: "اختر السؤال الأكثر تهذيباً لطلب الشرح:", rightIdx: 2, wrongHints: ["أمر جاف", "جملة غير استفهامية"], explanationAr: "السؤال التخييري بصيغة «هل يمكنك» قمة التأدب في الطلب." },
    ],
  },
  {
    id: "wh-questions-inquiry",
    level: "B1",
    titleAr: "أسئلة الاستفهام المفصلة (من، ماذا، أين، كيف، لماذا)",
    titleEn: "Wh-Questions & Detailed Inquiry",
    summaryFn: (m) => `بناء الأسئلة التي تتطلب معلومات محددة (الزمان، المكان، السبب، الطريقة، الشخص) في ${m.nameAr}.`,
    formulasFn: (_m, p) => [
      { labelAr: "الترتيب الاستفهامي", pattern: p.wordOrder === "SOV" ? "عناصر الجملة + أداة الاستفهام قبل الفعل" : "أداة الاستفهام + فعل مساعد / فعل + فاعل" },
      { labelAr: "أدوات أساسية", pattern: "Who (مَن) · What (ماذا) · Where (أين) · When (متى) · Why (لماذا) · How (كيف)" },
    ],
    explainFn: (m) => [
      `في معظم لغات العالم تتصدر كلمة الاستفهام بداية السؤال ثم يليها الفعل؛ وفي لغات شرق آسيا كاليابانية والصينية تبقى أداة الاستفهام في مكان العنصر المسؤول عنه داخل الجملة!`,
      `تعرّف على الفرق بين «ماذا» (للأشياء) و«أيّ» (للاختيار من مجموعة محددة) و«كم المدة/كم الثمن».`,
      `سؤال «لماذا؟» يُجاب عنه دائماً بروابط السبب مثل «لأن» أو «بسبب» في ${m.nameAr}.`,
    ],
    tableTitleAr: "أدوات الاستفهام الأساسية في الجملة",
    tableHeadersAr: ["السؤال عن", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "Where can I catch the nearest bus?", ar: "أين يمكنني ركوب أقرب حافلة؟", noteAr: "السؤال عن المكان" },
      { en: "Why did you decide to learn this language?", ar: "لماذا قررت تعلّم هذه اللغة؟", noteAr: "السؤال عن السبب في الماضي" },
      { en: "How long does the flight usually take?", ar: "كم تستغرق الرحلة الجوية عادةً؟", noteAr: "السؤال عن المدة الزمنية" },
    ],
    mistakesSrc: [
      { rightEn: "Where can I catch the nearest bus?", wrongMutator: (t) => t.replace("?", ""), whyAr: "استعمل أداة الاستفهام الخاصة بالمكان ولا تحذف علامتها." },
      { rightEn: "Why did you decide to learn this language?", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "الترتيب الاستفهامي يحفظ موقع الأداة وزمن الفعل." },
    ],
    quizTopics: [
      { promptAr: "اختر سؤال المكان الدقيق لـ «أين يمكنني ركوب أقرب حافلة؟»:", rightIdx: 0, wrongHints: ["أداة استفهام للوقت", "صيغة خبرية"], explanationAr: "أداة «أين» تتصدر السؤال عن الموقع." },
      { promptAr: "أي خيار يسأل عن السبب «لماذا قررت تعلّم هذه اللغة؟»؟", rightIdx: 1, wrongHints: ["السؤال عن الثمن", "ترتيب مقلوب"], explanationAr: "أداة التعليل تستفهم عن الدافع والسبب." },
      { promptAr: "اختر سؤال المدة الزمنية السليم:", rightIdx: 2, wrongHints: ["السؤال عن المسافة أو العدد خطأً", "جملة ناقصة"], explanationAr: "«كم المدة» تحدد الزمن المستغرق للحدث." },
    ],
  },
  {
    id: "irregular-verbs-core",
    level: "B1",
    titleAr: "الأفعال غير المنتظمة وتغيّر الجذور",
    titleEn: "Irregular Verbs & Stem Changes",
    summaryFn: (m) => `الأفعال الحيوية الأكثر دوراناً على الألسنة في ${m.nameAr} وكيف تتغير جذورها عبر الأزمنة.`,
    formulasFn: () => [
      { labelAr: "حفظ الثلاثية", pattern: "المصدر الأساسي ← تصريف الحاضر الشاذ ← صيغة الماضي / اسم المفعول" },
      { labelAr: "الاستراتيجية", pattern: "رتّبها في مجموعات متشابهة الصوت لتثبيتها بسهولة" },
    ],
    explainFn: (m) => [
      `أشهر 30 فعلاً في ${m.nameAr} (يكون، يملك، يذهب، يفعل، يقول، يعطي، يأخذ، يرى، يعرف) هي نفسها التي تخالف القاعدة القياسية غالباً بسبب كثرة استعمالها عبر التاريخ.`,
      `حاول دائماً حفظ الفعل غير المنتظم في جملة قصيرة كاملة بدلاً من حفظ القائمة الصماء وحدها.`,
      `الإتقان التدريجي لهذه الجذور يزيل فوراً 70% من التردد أثناء المحادثة الفورية.`,
    ],
    tableTitleAr: "أمثلة أفعال شاذة عالية التكرار",
    tableHeadersAr: ["العربية", "في جملة واقعية", "ملاحظة"],
    examplesSrc: [
      { en: "She gave me a helpful book yesterday.", ar: "أعطتني كتاباً مفيداً أمس.", noteAr: "فعل العطاء الشائع في الماضي" },
      { en: "We saw a bright star in the sky.", ar: "رأينا نجماً ساطعاً في السماء.", noteAr: "فعل الرؤية وتغيّر جذره" },
      { en: "He wrote a long letter to his family.", ar: "كتب رسالة طويلة إلى عائلته.", noteAr: "فعل الكتابة وتبدّل الصائت" },
    ],
    mistakesSrc: [
      { rightEn: "She gave me a helpful book yesterday.", wrongMutator: (t) => `${t} !`, whyAr: "استعمل صيغة الماضي الصحيحة لا القياس الحرفي الخاطئ." },
      { rightEn: "We saw a bright star in the sky.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "فعل الرؤية الشاذ يتطلب المفعول والتصريف الصحيح." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة السليمة لـ «أعطتني كتاباً مفيداً أمس»:", rightIdx: 0, wrongHints: ["فعل غير مصرف", "ترتيب مكسور"], explanationAr: "الفعل الماضي المصرف يصف العطاء المكتمل أمس." },
      { promptAr: "أي خيار يعبّر بدقة عن «رأينا نجماً ساطعاً في السماء»؟", rightIdx: 1, wrongHints: ["زمن مضارع", "صيغة مشوشة"], explanationAr: "التصريف الشاذ للرؤية يأتي مطابقاً للماضي." },
      { promptAr: "اختر التعبير السليم عن الكتابة في الماضي:", rightIdx: 2, wrongHints: ["أداة نفي زائدة", "فعل خاطئ"], explanationAr: "تغيّر جذر الفعل يعبّر بوضوح عن إتمام الكتابة." },
    ],
  },
  {
    id: "present-perfect-experience",
    level: "B1",
    titleAr: "الماضي القريب والتجارب الحياتية",
    titleEn: "Present Perfect & Life Experiences",
    summaryFn: (m) => `التعبير عن الإنجازات والتجارب («سبق لي أن...»، «لم أفعل ذلك بعد») ونتائج الماضي الممتدة للحاضر في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "التجربة والنتيجة", pattern: "فاعل + فعل مساعد (have/avoir/過/...) + اسم المفعول / أداة التجربة" },
      { labelAr: "دلالات مميزة", pattern: "من قبل (ever) · أبداً (never) · بالفعل (already) · حتى الآن (yet)" },
    ],
    explainFn: (m) => [
      `عندما يكون التركيز على «هل مررت بهذه التجربة في حياتك؟» أو «النتيجة ما زالت ظاهرة الآن» نستخدم في ${m.nameAr} هذا التركيب لا الماضي البعيد المحدد بساعة.`,
      `أما إن ذكرت وقتاً منتهياً محدداً (مثل: عام 2020 أو أمس) فارجع إلى الماضي البسيط فوراً.`,
      `عبارة «حتى الآن / بعد» تأتي في النفي والسؤال لتشير إلى حدث متوقّع لم يحصل حتى اللحظة.`,
    ],
    tableTitleAr: "الخبرات والتجارب المرتبطة بالحاضر",
    tableHeadersAr: ["الدلالة", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "Have you ever visited Istanbul before?", ar: "هل سبق لك أن زرت إسطنبول من قبل؟", noteAr: "السؤال عن تجربة حياتية" },
      { en: "I have already finished all the exercises.", ar: "لقد أنهيت كل التمارين بالفعل.", noteAr: "حدث منجز أثره حاضر الآن" },
      { en: "She has not arrived at the office yet.", ar: "لم تصل إلى المكتب بعد.", noteAr: "حدث متوقع في النفي" },
    ],
    mistakesSrc: [
      { rightEn: "I have already finished all the exercises.", wrongMutator: (t) => `${t} (أمس الساعة 5)`, whyAr: "لا تخلط بين التجربة المفتوحة والوقت الماضي المحدد بالساعة." },
      { rightEn: "She has not arrived at the office yet.", wrongMutator: (t) => t.split(" ").slice(0, 2).join(" "), whyAr: "الربط بين النفي وظرف «حتى الآن» يكتمل بالتركيب التام." },
    ],
    quizTopics: [
      { promptAr: "اختر السؤال الصحيح عن التجربة «هل سبق لك أن زرت إسطنبول من قبل؟»:", rightIdx: 0, wrongHints: ["صيغة مستقبل", "فعل أمر"], explanationAr: "السؤال عن الخبرة السابقة يستعمل صيغة التجربة المفتوحة." },
      { promptAr: "أي خيار يعبر عن الإنجاز السريع «لقد أنهيت كل التمارين بالفعل»؟", rightIdx: 1, wrongHints: ["أداة نفي خاطئة", "ترتيب عكسي"], explanationAr: "دلالة الإنجاز المسبق توضح تمام العمل ونتيجته." },
      { promptAr: "اختر الجملة المنفية الصحيحة عن عدم الوصول بعد:", rightIdx: 2, wrongHints: ["إثبات متناقض", "جملة ناقصة"], explanationAr: "النفي مع «بعد» يصف حالة الانتظار الحالية." },
    ],
  },
  {
    id: "adverbs-frequency-manner",
    level: "B1",
    titleAr: "الظروف والأحوال وترتيبها في الجملة",
    titleEn: "Adverbs of Frequency & Manner",
    summaryFn: (m) => `وصف كيفية وقوع الفعل («بسرعة، بعناية، غالباً، أحياناً») ومعرفة الموقع الدقيق للظرف في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "ظروف التكرار", pattern: "دائماً · غالباً · أحياناً · نادراً · أبداً" },
      { labelAr: "ظروف الكيفية", pattern: "اشتقاق الحال من الصفة (مثل -ly / -ment / بـ ...)" },
    ],
    explainFn: (m) => [
      `الصفة تصف الاسم («سائق ماهر»)، بينما الحال/الظرف يصف الفعل أو الصفة («يقود بمهارة»)! هذا الفرق الدقيق من أهم قواعد الدقة في ${m.nameAr}.`,
      `ظروف التكرار تأتي غالباً قبل الفعل الرئيسي مباشرة وبعد فعل الكينونة.`,
      `أما ظروف الكيفية (بهدوء، بسرعة، بوضوح) فغالباً ما تختتم عبارة الفعل أو تتمركز أمامه في اللغات الشرقية.`,
    ],
    tableTitleAr: "التمييز بين الصفة والحال",
    tableHeadersAr: ["النوع", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "She always checks her notes carefully.", ar: "هي تراجع ملاحظاتها بعناية دائماً.", noteAr: "ظرف تكرار + ظرف كيفية" },
      { en: "Please speak slowly so everyone understands.", ar: "من فضلك تحدث ببطء كي يفهم الجميع.", noteAr: "وصف طريقة التحدث" },
      { en: "I rarely drink coffee late at night.", ar: "نادراً ما أشرب القهوة في وقت متأخر من الليل.", noteAr: "ظرف تكرار قليل" },
    ],
    mistakesSrc: [
      { rightEn: "She always checks her notes carefully.", wrongMutator: (t) => `${t} (صفة خاطئة)`, whyAr: "استعمل ظرف الكيفية لوصف الفعل لا الصفة المجردة." },
      { rightEn: "Please speak slowly so everyone understands.", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "موضع الظرف الطبيعي يوضح طريقة أداء الفعل." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة المضبوطة لـ «هي تراجع ملاحظاتها بعناية دائماً»:", rightIdx: 0, wrongHints: ["استبدال الظرف باسم", "حذف الفعل"], explanationAr: "ظرف التكرار والكيفية ينسقان وقوع الفعل ووصفه." },
      { promptAr: "أي خيار يصف طريقة الكلام السليمة؟", rightIdx: 1, wrongHints: ["استعمال صفة غير متصلة", "صيغة مشوشة"], explanationAr: "تأتي «ببطء» كحال يصف فعل التحدث." },
      { promptAr: "اختر التعبير السليم عن التكرار القليل:", rightIdx: 2, wrongHints: ["عكس المعنى", "نفي مزدوج خاطئ"], explanationAr: "«نادراً» تؤدي معنى القلة دون الحاجة لنفي إضافي." },
    ],
  },

  // ================= B2 (7) =================
  {
    id: "relative-clauses",
    level: "B2",
    titleAr: "الأسماء الموصولة ووصل الجمل",
    titleEn: "Relative Clauses & Linking Clauses",
    summaryFn: (m) => `ربط جملتين لوصف شخص أو مكان أو شيء بكفاءة في ${m.nameAr} دون تكرار الاسم.`,
    formulasFn: () => [
      { labelAr: "الربط الموصول", pattern: "اسم عاقل + الذي (للعاقل) / غير عاقل + الذي (للأشياء) / مكان + حيث" },
      { labelAr: "الوظيفة", pattern: "تحويل جملتين قصيرتين متقطعتين إلى جملة واحدة انسيابية" },
    ],
    explainFn: (m) => [
      `بدل أن تقول: «قابلت طبيباً. الطبيب يتكلم ثلاث لغات»، تدمجهما في ${m.nameAr} بالاسم الموصول المناسب ليكون الحديث متماسكاً.`,
      `في اللغات الأوروبية يُفرق بين الموصول للعاقل (who/qui) وللأشياء (which/that/que) وللمكان (where/où) وللملكية (whose/dont).`,
      `في اللغات الشرقية كاليابانية والتركية والكورية، توضع الجملة الوصفية بأكملها مباشرة أمام الاسم الموصوف بلا أداة موصول مستقلة!`,
    ],
    tableTitleAr: "استخدام الموصولات الوصفية",
    tableHeadersAr: ["الموصول", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "The teacher who explained this lesson is very patient.", ar: "المعلّم الذي شرح هذا الدرس صبور جداً.", noteAr: "اسم موصول للعاقل" },
      { en: "This is the city where I spent my childhood.", ar: "هذه هي المدينة التي قضيت فيها طفولتي.", noteAr: "ربط مكاني" },
      { en: "I read the article that you sent me.", ar: "قرأت المقال الذي أرسلتَه لي.", noteAr: "اسم موصول للشيء" },
    ],
    mistakesSrc: [
      { rightEn: "The teacher who explained this lesson is very patient.", wrongMutator: (t) => `${t} (هو صبور)`, whyAr: "لا تُعدْ تكرار ضمير العائد بعد الاسم الموصول في غير العربية!" },
      { rightEn: "I read the article that you sent me.", wrongMutator: (t) => `${t} إياه`, whyAr: "اسم الموصول يغني عن إعادة ذكر المفعول داخل الصلة." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة الموصولة الصحيحة لـ «المعلّم الذي شرح هذا الدرس صبور جداً»:", rightIdx: 0, wrongHints: ["إعادة الضمير العائد خطأ", "حذف الخبر"], explanationAr: "الصلة تدمج الجملتين بانسيابية دون تكرار الضمير." },
      { promptAr: "أي خيار يربط المكان بدقة؟", rightIdx: 1, wrongHints: ["أداة موصول للعاقل خطأ", "صيغة مبتورة"], explanationAr: "استعمال الرابط المكاني يوضح موقع قضاء الطفولة." },
      { promptAr: "اختر جملة الصلة الصحيحة للكتاب/المقال:", rightIdx: 2, wrongHints: ["تكرار المفعول", "تناقض زمني"], explanationAr: "الموصول يربط الفعل بالاسم المشار إليه بسلاسة." },
    ],
  },
  {
    id: "passive-voice",
    level: "B2",
    titleAr: "المبني للمجهول والصيغ غير الشخصية",
    titleEn: "Passive Voice & Impersonal Style",
    summaryFn: (m) => `متى تركّز على الحدث نفسه أو المفعول بدلاً من ذكر الفاعل، وكيف تصوغ المجهول في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "بنية المجهول", pattern: "المفعول به (أصبح نائباً للفاعل) + صيغة الكينونة/المساعد + اسم المفعول" },
      { labelAr: "الاستعمال", pattern: "الأخبار · التقارير العلمية · القوانين والتعليمات العامة" },
    ],
    explainFn: (m) => [
      `تستخدم ${m.nameAr} المبني للمجهول عندما يكون الفاعل مجهولاً، بديهياً، أو أقل أهمية من النتيجة نفسها (مثل: بُني الجسر عام 1990).`,
      `يتبع الفعل المساعد في المجهول زمن الجملة الأصلية (مضارع، ماضٍ، مستقبل)، بينما يبقى الفعل الأساسي في صورته التصريفية الثالثة غالباً.`,
      `يمكن ذكر الفاعل آخر الجملة عند الضرورة مسبوقاً بـ «من قِبل / بواسطة».`,
    ],
    tableTitleAr: "المبني للمعلوم مقابل المبني للمجهول",
    tableHeadersAr: ["الصيغة", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "This museum is visited by thousands of tourists.", ar: "يُزار هذا المتحف من قِبل آلاف السياح.", noteAr: "مبني للمجهول في المضارع" },
      { en: "The bridge was built over a hundred years ago.", ar: "بُني هذا الجسر قبل أكثر من مئة عام.", noteAr: "مجهول في الماضي" },
      { en: "Your application will be reviewed next week.", ar: "سيُراجع طلبك في الأسبوع القادم.", noteAr: "مجهول رسمي في المستقبل" },
    ],
    mistakesSrc: [
      { rightEn: "The bridge was built over a hundred years ago.", wrongMutator: (t) => t + " (معلوم خطأ)", whyAr: "الجسر لم يبنِ نفسه! احتجنا صيغة المجهول الزمنية." },
      { rightEn: "Your application will be reviewed next week.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "تأكد من إتمام تركيب الكينونة واسم المفعول." },
    ],
    quizTopics: [
      { promptAr: "اختر صيغة المجهول السليمة لـ «بُني هذا الجسر قبل أكثر من مئة عام»:", rightIdx: 0, wrongHints: ["صيغة معلوم للجسر", "زمن مستقبل"], explanationAr: "الجمع بين المساعد الماضي والتصريف التام ينشئ المبني للمجهول." },
      { promptAr: "أي تعبير يصف المجهول الرسمي في المستقبل؟", rightIdx: 1, wrongHints: ["حذف الفعل", "ترتيب مشوش"], explanationAr: "المستقبل المجهول يصف إجراءً مؤسسياً مرتقباً." },
      { promptAr: "اختر جملة المجهول الحاضر الصحيحة:", rightIdx: 2, wrongHints: ["خطأ في المفعول", "نقص الفاعل"], explanationAr: "المجهول يسلط الضوء على المتحف بوصفه محور الحديث." },
    ],
  },
  {
    id: "conditionals-real-unreal",
    level: "B2",
    titleAr: "جمل الشرط الواقعية والافتراضية",
    titleEn: "Conditionals: Real & Hypothetical",
    summaryFn: (m) => `ربط السبب بالنتيجة الممكنة («إذا درست ستنجح») وتخيّل المواقف الافتراضية («لو كنت مكانك») في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "الشرط الأول (واقعي)", pattern: "إذا + مضارع ← نتيجة في المستقبل" },
      { labelAr: "الشرط الثاني (افتراضي)", pattern: "لو + صيغة الماضي الافتراضية ← would / بودّي + المصدر" },
    ],
    explainFn: (m) => [
      `الشرط الواقعي يصف مواقف ممكنة الحدوث حقاً في الحاضر أو المستقبل القريب.`,
      `أما الشرط الثاني الافتراضي فينقلك لعالم التخيل الآن («لو كان معي مال كافٍ الآن لسافرت»)، ولذلك تتراجع فيه صيغة الفعل خطوة زمنية للوراء.`,
      `تذكر في ${m.nameAr} فصل جملتي الشرط والجواب بفاصلة واضحة عندما تبدأ بأداة الشرط.`,
    ],
    tableTitleAr: "أنواع الجمل الشرطية",
    tableHeadersAr: ["نوع الشرط", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "If you practice daily, your pronunciation will improve.", ar: "إذا تدربت يومياً، فسيتحسن نطقك.", noteAr: "شرط واقعي متوقع النتيجة" },
      { en: "If I had more free time, I would learn painting.", ar: "لو كان لدي وقت فراغ أكثر، لتعلمت الرسم.", noteAr: "تمنٍ وافتراض حالي" },
      { en: "Unless you leave early, you will miss the train.", ar: "ما لم تغادر باكراً، فسيفوتك القطار.", noteAr: "شرط منفي بمعنى إذا لم" },
    ],
    mistakesSrc: [
      { rightEn: "If you practice daily, your pronunciation will improve.", wrongMutator: (t) => `${t} (أمس)`, whyAr: "الشرط الأول لا يتوافق مع دلالة الماضي المنتهي." },
      { rightEn: "If I had more free time, I would learn painting.", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "تأكّد من ربط جملة الشرط بجواب الشرط المتناسق." },
    ],
    quizTopics: [
      { promptAr: "اختر جملة الشرط الواقعية السليمة:", rightIdx: 0, wrongHints: ["جواب شرط ناقص", "زمن متناقض"], explanationAr: "الشرط الممكن يربط الفعل الحاضر بنتيجة مستقبلية." },
      { promptAr: "أي خيار يمثّل الافتراض والتخيل الحالي؟", rightIdx: 1, wrongHints: ["حقيقة مطلقة", "أمر مباشر"], explanationAr: "الشرط الافتراضي يصف موقفاً متخيلاً في الوقت الراهن." },
      { promptAr: "اختر التعبير السليم عن التحذير بـ «ما لم»:", rightIdx: 2, wrongHints: ["نفي مزدوج خاطئ", "ترتيب ركيك"], explanationAr: "أداة «ما لم» تختصر «إذا لم» بأسلوب احترافي." },
    ],
  },
  {
    id: "reported-speech",
    level: "B2",
    titleAr: "الكلام المنقول ونقل الأقوال",
    titleEn: "Reported & Indirect Speech",
    summaryFn: (m) => `كيف تنقل ما قاله شخص آخر («قال لي إنه سيصل غداً») مع تعديل الضمائر والأزمنة في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "التحويل الأساسي", pattern: "قال / أخبرني + أن + تغيير الضمير والزمن والظروف" },
      { labelAr: "النقل", pattern: "«أنا متعب» ← قال إنه كان متعباً" },
    ],
    explainFn: (m) => [
      `عند نقل كلام قيل في الماضي في ${m.nameAr}، يتحوّل ضمير المتكلم «أنا» إلى الغائب «هو/هي» حسب القائل.`,
      `كما تتراجع الأزمنة والظروف خطوة للخلف غالباً في اللغات الأوروبية (اليوم ← ذلك اليوم، هنا ← هناك، غداً ← اليوم التالي).`,
      `ونقل الأسئلة يُلغي علامة الاستفهام ويعيد الترتيب إلى صيغة الجملة الخبرية المعتادة.`,
    ],
    tableTitleAr: "قواعد نقل الكلام المباشر",
    tableHeadersAr: ["الحالة", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "He told me that he was busy then.", ar: "أخبرني أنه كان مشغولاً حينها.", noteAr: "نقل جملة خبرية" },
      { en: "She asked me where I had bought the book.", ar: "سألتني أين اشتريت الكتاب.", noteAr: "نقل سؤال بدون علامة استفهام" },
      { en: "They promised that they would help us soon.", ar: "وعدوا بأنهم سيساعدوننا قريباً.", noteAr: "نقل وعد مستقبلي" },
    ],
    mistakesSrc: [
      { rightEn: "She asked me where I had bought the book.", wrongMutator: (t) => `${t} ؟`, whyAr: "السؤال المنقول غير المباشر جملة خبرية لا تتطلب علامة استفهام وترتيب سؤال مقلوب." },
      { rightEn: "He told me that he was busy then.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "تعديل الضمير والزمان جزء لازم من نقل الخبر بدقة." },
    ],
    quizTopics: [
      { promptAr: "اختر النقل الخبري السليم لـ «أخبرني أنه كان مشغولاً حينها»:", rightIdx: 0, wrongHints: ["إبقاء ضمير أنا خطأ", "نقص المفعول"], explanationAr: "يتحول الضمير للغائب ويتسق الزمن مع فعل النقل." },
      { promptAr: "أي خيار ينقل السؤال بغير مباشرة سليمة؟", rightIdx: 1, wrongHints: ["ترتيب استفهام مباشر مقلوب", "حذف أداة الربط"], explanationAr: "السؤال غير المباشر يستعيد ترتيب الجملة الخبرية." },
      { promptAr: "اختر نقل الوعد الصحيح:", rightIdx: 2, wrongHints: ["خلط في الضمائر", "زمن متعارض"], explanationAr: "تنعكس الضمائر والأزمنة لتطابق المتكلم والمنقول عنه." },
    ],
  },
  {
    id: "past-continuous-narrative",
    level: "B2",
    titleAr: "الماضي المستمر وسرد القصة المتداخلة",
    titleEn: "Past Continuous & Interrupted Narrative",
    summaryFn: (m) => `كيف تصوّر مشهداً خلفياً مستمراً قطعه حدث مفاجئ («بينما كنت أمشي، رنّ الهاتف») في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "التداخل القصصي", pattern: "بينما + حدث طويل مستمر ← حدث قصير مفاجئ" },
      { labelAr: "التزامن", pattern: "بينما (حدث أول مستمر) و (حدث ثانٍ مستمر في نفس الوقت)" },
    ],
    explainFn: (m) => [
      `الماضي المستمر يعطي لقارئ قصتك في ${m.nameAr} خلفية حيّة للمشهد (كانت الشمس تغرب، كنت أقرأ) قبل أن يدخل الحدث السريع الذي يدفع القصة للأمام.`,
      `ربط الجملتين بـ «بينما» (while) يسبق الحدث الطويل، بينما «عندما» (when) تسبق الحدث القاطع المفاجئ غالباً.`,
      `هذه المهارة هي سر سرد الحكايات والتجارب الشخصية بسلاسة وحيوية.`,
    ],
    tableTitleAr: "تداخل الأحداث في السرد الماضي",
    tableHeadersAr: ["السياق السردي", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "I was walking home when it suddenly started to rain.", ar: "كنت أمشي إلى البيت عندما بدأ المطر فجأة.", noteAr: "حدث قاطع أثناء المشي" },
      { en: "While she was cooking, he was setting the table.", ar: "بينما كانت تطبخ، كان هو يرتب المائدة.", noteAr: "حدثان متزامنان" },
      { en: "Everyone was listening quietly during the speech.", ar: "كان الجميع يستمعون بهدوء أثناء الخطاب.", noteAr: "خلفية مشهد كامل" },
    ],
    mistakesSrc: [
      { rightEn: "I was walking home when it suddenly started to rain.", wrongMutator: (t) => `${t} (الآن)`, whyAr: "الحدثان وقعا في الماضي وانتهيا، فلا تضع أفعال الحاضر فيهما." },
      { rightEn: "While she was cooking, he was setting the table.", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "ترتيب أدوات التزامن (بينما) يوضح استمرار الفعلين معاً." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة السردية السليمة عن المطر المفاجئ أثناء المشي:", rightIdx: 0, wrongHints: ["مضارع مستمر خاطئ", "حذف أداة الربط"], explanationAr: "الماضي المستمر للخلفية يتكامل مع الماضي البسيط للحدث المفاجئ." },
      { promptAr: "أي خيار يعبّر عن فعلين متزامنين في الماضي؟", rightIdx: 1, wrongHints: ["تعارض في الأزمنة", "فعل أمر"], explanationAr: "استعمال «بينما» يجمع الاستمرارين في وقت واحد." },
      { promptAr: "اختر وصف المشهد الهادئ بدقة:", rightIdx: 2, wrongHints: ["نقص الفعل المساعد", "خلط الضمائر"], explanationAr: "سرد الخلفية يتطلب استمراراً ماضياً واضحاً." },
    ],
  },
  {
    id: "connectors-cause-contrast",
    level: "B2",
    titleAr: "أدوات التعليل والاستدراك والربط المنطقي",
    titleEn: "Connectors: Cause, Contrast & Result",
    summaryFn: (m) => `الربط الاحترافي بين الأفكار المتعارضة والسببية («بالرغم من، مع ذلك، بسبب، لذلك») في ${m.nameAr}.`,
    formulasFn: (_m, p) => [
      { labelAr: "التعارض", pattern: "رغم أن + جملة كاملة · بالرغم من + اسم / مصدر · مع ذلك" },
      { labelAr: "السببية", pattern: p.wordOrder ? "لأن + جملة سبب · بسبب + اسم · ولذلك + نتيجة" : "ربط السبب بالنتيجة" },
    ],
    explainFn: (m) => [
      `من علامات إتقان ${m.nameAr} تجاوز الربط المكرر بـ «و / لكن» إلى استخدام أدوات دقيقة تميّز بين ما يتبعه جملة فعلية كاملة (because / although) وما يتبعه اسم مفرد (because of / despite).`,
      `مراعاة علامات الترقيم (الفاصلة أو النقطة) حول أدوات الاستدراك يحسّن جودة الكتابة الرسمية.`,
      `لا تجمع أبداً «رغم أن» و«لكن» معاً في الجملة الواحدة كما يحدث أحياناً في الترجمة الحرفية.`,
    ],
    tableTitleAr: "شبكة أدوات الربط المتقدمة",
    tableHeadersAr: ["العلاقة", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "Although the test was challenging, all students passed.", ar: "رغم أن الاختبار كان صعباً، نجح جميع الطلاب.", noteAr: "استدراك بجملتين" },
      { en: "We stayed indoors because of the heavy storm.", ar: "بقينا في الداخل بسبب العاصفة الشديدة.", noteAr: "تعليل يتبعه اسم" },
      { en: "He worked hard; therefore, he earned the promotion.", ar: "عمل بجد؛ ولذلك استحق الترقية.", noteAr: "نتيجة منطقية" },
    ],
    mistakesSrc: [
      { rightEn: "Although the test was challenging, all students passed.", wrongMutator: (t) => `${t} (ولكن!)`, whyAr: "وجود «رغم أن» يمنع إضافة «لكن» في جواب العبارة." },
      { rightEn: "We stayed indoors because of the heavy storm.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "تتبّع قاعدة هل الأداة تحتاج اسماً أم فعلاً كاملاً." },
    ],
    quizTopics: [
      { promptAr: "اختر جملة الاستدراك السليمة «رغم أن الاختبار كان صعباً، نجح جميع الطلاب»:", rightIdx: 0, wrongHints: ["الجمع الخطأ بين رغم ولكن", "نقص الجملة الثانية"], explanationAr: "تبدأ العبارة بـ رغم أن وتتبعها النتيجة بلا تكرار لأداة تعارض ثانية." },
      { promptAr: "أي خيار يربط السبب كاسم «بسبب العاصفة»؟", rightIdx: 1, wrongHints: ["استعمال أداة تتطلب فعلاً دون فعل", "ترتيب عكسي"], explanationAr: "أداة التعليل الاسمية تربط العاصفة بالبقاء في الداخل." },
      { promptAr: "اختر رابط النتيجة السليم:", rightIdx: 2, wrongHints: ["تعارض في المعنى", "حذف الفاعل"], explanationAr: "أداة الاستنتاج «لذلك» تبيّن الثمرة المنطقية للجهد." },
    ],
  },
  {
    id: "gerunds-infinitives",
    level: "B2",
    titleAr: "المصادر وأسماء الفعل وتتابع الأفعال",
    titleEn: "Gerunds, Infinitives & Verb Patterns",
    summaryFn: (m) => `كيف تصيغ الفعل الثاني بعد فعل أول (مثل: أحب القراءة، أريد أن أسافر، توقفت عن التدخين) في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "التتابع الفعلي", pattern: "فعل أول مصرف + مصدر (أن تفعل) / اسم فعل" },
      { labelAr: "بعد حروف الجر", pattern: "حرف جر + اسم أو صيغة اسمية للفعل دائماً" },
    ],
    explainFn: (m) => [
      `عند التقاء فعلين متتاليين في ${m.nameAr}، يتصرف الأول مع الفاعل والزمن فقط، بينما يبقى الثاني إما في صيغة المصدر أو صيغة اسم الفعل حسب طبيعة الفعل الأول.`,
      `أفعال الرغبة والتخطيط (أريد، أخطط، أوافق) تتطلب المصدر غالباً؛ بينما أفعال الهواية والانتهاء (أستمتع، أنهيت، أتجنب) تميل لاسم الفعل أو الصيغة الاسمية.`,
      `بعد كل حروف الجر (مثل قبل الأكل، بالاستماع، في التعلم) تتحول الأفعال إلى أسماء أو مصادر اسمية.`,
    ],
    tableTitleAr: "أنماط تتابع الأفعال والمصادر",
    tableHeadersAr: ["النمط", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "I enjoy reading historical novels at night.", ar: "أستمتع بقراءة الروايات التاريخية ليلاً.", noteAr: "فعل استمتاع يتبعه اسم فعل" },
      { en: "We decided to visit our relatives this weekend.", ar: "قررنا أن نزور أقاربنا نهاية هذا الأسبوع.", noteAr: "فعل قرار يتبعه مصدر" },
      { en: "Thank you for helping me solve this problem.", ar: "شكراً لمساعدتك لي في حل هذه المشكلة.", noteAr: "فعل اسمي بعد حرف الجر" },
    ],
    mistakesSrc: [
      { rightEn: "Thank you for helping me solve this problem.", wrongMutator: (t) => `${t} (أمر خطأ)`, whyAr: "بعد حرف الجر يستعمل المصدر الاسمي لا الفعل المجرد." },
      { rightEn: "We decided to visit our relatives this weekend.", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "احترم الصيغة المصدرية للفعل الثاني بعد فعل القرار." },
    ],
    quizTopics: [
      { promptAr: "اختر الصياغة السليمة لـ «أستمتع بقراءة الروايات التاريخية»:", rightIdx: 0, wrongHints: ["صيغة أمر منفصلة", "نقص المفعول"], explanationAr: "الفعل الأول يتصرف ويحول الثاني لصيغته الاسمية." },
      { promptAr: "أي خيار يربط فعل القرار بالمصدر الصحيح؟", rightIdx: 1, wrongHints: ["نسيان رابط المصدر", "زمن مستقبل متكرر"], explanationAr: "أفعال القرار تتبعها الصيغة المصدرية للتعبير عن النية." },
      { promptAr: "اختر جملة الشكر السليمة:", rightIdx: 2, wrongHints: ["حذف حرف الجر", "خلط الضمائر"], explanationAr: "فعل الشكر يتطلب ربطاً صحيحاً بالمصدر الاسمي للمساعدة." },
    ],
  },

  // ================= C1 (7) =================
  {
    id: "third-conditional-regrets",
    level: "C1",
    titleAr: "الشرط الثالث والندم والفرضيات الماضية",
    titleEn: "Third Conditional & Past Hypotheticals",
    summaryFn: (m) => `التحليل النظري والندم على أحداث منتهية في الماضي («لو كنتُ قد درست أكثر، لكنت نجحت») في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "الفرضية الماضية", pattern: "لو + ماضٍ تام/أبعد ← لكان قد + اسم المفعول" },
      { labelAr: "الدلالة", pattern: "تقييم مواقف ماضية يستحيل تغييرها الآن" },
    ],
    explainFn: (m) => [
      `هذا التركيب المتقدّم في ${m.nameAr} يُعبّر عن حقيقة عكسية لما وقع في الماضي (الواقع أنك تأخرت ولم تلحق بالطائرة).`,
      `في التعبير عن الندم المباشر («ليتني فعلت كذا») يُستخدم نفس التراجع الزمني نحو الماضي التام.`,
      `إتقان هذه البنية علامة بارزة للمتحدث المتقدّم القادر على مناقشة التاريخ والتحليل والاستنتاج.`,
    ],
    tableTitleAr: "جمل الندم والشرط المستحيل",
    tableHeadersAr: ["السياق", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "If they had left earlier, they would have caught the flight.", ar: "لو كانوا قد غادروا أبكر، للحقوا بالرحلة.", noteAr: "شرط ماضٍ غير متحقق" },
      { en: "I wish I had practiced speaking much earlier.", ar: "ليتني كنت قد تدرّبت على التحدث أبكر بكثير.", noteAr: "تمنٍ وندم على الماضي" },
      { en: "She would not have made that error if she had checked twice.", ar: "ما كانت لتقع في ذلك الخطأ لو تحققت مرتين.", noteAr: "شرط منفي ماضٍ" },
    ],
    mistakesSrc: [
      { rightEn: "If they had left earlier, they would have caught the flight.", wrongMutator: (t) => `${t} (سيلحقون غداً!)`, whyAr: "الفرضية الماضية تحتاج جواب شرط ماضٍ مركّب لا مضارعاً أو مستقبلاً." },
      { rightEn: "I wish I had practiced speaking much earlier.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "صيغة التمني الماضي تفقد معناها دون الفعل التام." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة الصحيحة للندم على فوات الرحلة:", rightIdx: 0, wrongHints: ["شرط مستقبلي", "نقص الجواب"], explanationAr: "الفرضية الماضية تضع كلا الشطرين في الإطار الزمني الماضي." },
      { promptAr: "أي خيار يعبّر عن الندم بـ «ليتني» عن شيء فات؟", rightIdx: 1, wrongHints: ["تمنٍ مستقبلي", "أمر مباشر"], explanationAr: "التمني في الماضي يربط الرغبة بالفعل المكتمل." },
      { promptAr: "اختر النتيجة المنفية الصحيحة للشرط الماضي:", rightIdx: 2, wrongHints: ["خلط الضمائر", "ترتيب مشوّه"], explanationAr: "النفي في جواب الشرط يوضح تفادي الخطأ." },
    ],
  },
  {
    id: "subjunctive-wishes-mood",
    level: "C1",
    titleAr: "صيغة التمني والالتزام والشك (Subjunctive / Mood)",
    titleEn: "Subjunctive Mood, Wishes & Necessity",
    summaryFn: (m) => `الصياغات الدلالية للشك والرجاء والاقتراح والأمنية غير المؤكدة في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "التعبير الرسمي", pattern: "من الضروري أن / أقترح أن / أتمنى أن + صيغة الالتزام أو المصدر" },
      { labelAr: "الوظيفة", pattern: "نقل التوصيات والمشاعر الذاتية لا الحقائق المجردة" },
    ],
    explainFn: (m) => [
      `تُعدّ صيغة المنصوب أو الالتزامي (Subjunctive / Konjunktiv / التمني) من أدق أبواب النحو في ${m.nameAr} وخصوصاً في الفرنسية والإسبانية والإيطالية والألمانية.`,
      `تظهر تلقائياً بعد أفعال الرغبة، الشك، الضرورة، والخوف مثل: «أتمنى أن، من الضروري أن، أخشى ألا».`,
      `في الإنجليزية الرسمية تأتي ببقاء الفعل مصدراً مجرداً بعد عبارات مثل It is essential that he attend.`,
    ],
    tableTitleAr: "الالتزام والتوصية والتمني",
    tableHeadersAr: ["السياق", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "It is essential that every member arrive on time.", ar: "من الضروري أن يحضر كل عضو في الموعد.", noteAr: "تعبير ضرورة والتزام رسمي" },
      { en: "I recommend that you review this chapter carefully.", ar: "أوصي بأن تراجع هذا الفصل بعناية.", noteAr: "توصية مهنية" },
      { en: "May your journey bring you peace and success.", ar: "أتمنى أن تجلب لك رحلتك السلام والنجاح.", noteAr: "صيغة رجاء وتمنٍ" },
    ],
    mistakesSrc: [
      { rightEn: "It is essential that every member arrive on time.", wrongMutator: (t) => `${t} ! (ماضي)`, whyAr: "عبارات الضرورة تتبعها صيغة الالتزام أو المصدر لا الماضي المنتهي." },
      { rightEn: "I recommend that you review this chapter carefully.", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "احفظ رابط الجملة الفرعية وموقع فعل التوصية." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة الرسمية السليمة لـ «من الضروري أن يحضر كل عضو في الموعد»:", rightIdx: 0, wrongHints: ["تركيب ماضٍ", "حذف الفاعل"], explanationAr: "أفعال وأوصاف الضرورة تصوغ ما بعدها بالتزام رسمي دقيق." },
      { promptAr: "أي خيار يقدّم توصية مهنية سليمة؟", rightIdx: 1, wrongHints: ["أمر حاد", "نفي عكسي"], explanationAr: "التوصية تمنح الحوار طابعاً عملياً محترماً." },
      { promptAr: "اختر جملة الرجاء والتمني الطيبة:", rightIdx: 2, wrongHints: ["تساؤل غير مترابط", "صيغة ناقصة"], explanationAr: "صيغة التمني الراقية تستهل الدعاء أو الرجاء بانسيابية." },
    ],
  },
  {
    id: "deduction-possibility",
    level: "C1",
    titleAr: "الاستنتاج المنطقي والتعبير عن الاحتمال القوي",
    titleEn: "Logical Deduction & Degrees of Certainty",
    summaryFn: (m) => `كيف تصدر استنتاجات ذكية بدرجات اليقين المختلفة («لا بد أنه»، «ربما»، «مستحيل أن يكون») في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "درجات اليقين", pattern: "لا بد أن (95% يقين) · قد/ربما (50% احتمال) · يستحيل أن (استبعاد تام)" },
      { labelAr: "الاستنتاج في الماضي", pattern: "أداة الاستنتاج + قد + فعل ماضٍ/اسم مفعول" },
    ],
    explainFn: (m) => [
      `عندما ترى ضوء الغرفة مضاءً وتستنتج وجود شخص بالداخل، فانت تستخدم في ${m.nameAr} الاستنتاج المنطقي لا الوجوب الإلزامي!`,
      `الانتقال السلس بين اليقين والاحتمال والاستحالة يجعل آراءك ومناقشاتك أكثر إقناعاً وموضوعية.`,
      `لاحظ عدم الخلط بين نفي الاستنتاج («مستحيل أن يكون نائماً») وبين نفي الإلزام.`,
    ],
    tableTitleAr: "سلّم الاستنتاج المنطقي",
    tableHeadersAr: ["درجة اليقين", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "Look at the wet streets; it must have rained heavily.", ar: "انظر للشوارع المبتلة؛ لا بد أنها أمطرت بغزارة.", noteAr: "استنتاج قوي مبني على دليل" },
      { en: "He might be stuck in traffic right now.", ar: "ربما يكون عالقاً في الزحام الآن.", noteAr: "احتمال مفتوح" },
      { en: "That story cannot be true; the dates do not match.", ar: "تلك القصة يستحيل أن تكون صحيحة؛ التواريخ لا تتطابق.", noteAr: "استحالة منطقية" },
    ],
    mistakesSrc: [
      { rightEn: "Look at the wet streets; it must have rained heavily.", wrongMutator: (t) => `${t} (أبداً)`, whyAr: "الاستنتاج الموثق بدليل يتطلب عبارة الترجيح لا النفي المطلق." },
      { rightEn: "That story cannot be true; the dates do not match.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "بيان السبب يعزّز جملة الاستبعاد المنطقي." },
    ],
    quizTopics: [
      { promptAr: "اختر الاستنتاج القوي المبني على دليل الشوارع المبتلة:", rightIdx: 0, wrongHints: ["أمر غير منطقي", "استحالة معاكسة للدليل"], explanationAr: "«لا بد أنها أمطرت» تربط النتيجة الواضحة بالاستنتاج الماضي." },
      { promptAr: "أي خيار يعبّر عن احتمال عارض غير مؤكد؟", rightIdx: 1, wrongHints: ["يقين مطلق", "نفي قاطع"], explanationAr: "أداة «ربما» تترك الباب مفتوحاً لأكثر من تفسير." },
      { promptAr: "اختر جملة الاستبعاد المنطقي الصحيحة:", rightIdx: 2, wrongHints: ["تأكيد متناقض", "نقص الجملة"], explanationAr: "استبعاد الحقيقة يجمع بين «يستحيل» وتوضيح السبب." },
    ],
  },
  {
    id: "tense-aspect-nuance",
    level: "C1",
    titleAr: "دقائق التمييز بين الأزمنة والهيئات الفعلية",
    titleEn: "Nuanced Tense & Aspect Contrast",
    summaryFn: (m) => `التمييز الدقيق بين الفعل المنجز والمستمر والمعتاد في السرد المتقدم داخل ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "التمييز الزمني", pattern: "حدث منجز مرة واحدة ≠ فعل ماضٍ مستمر أو متكرر ≠ نتيجة ممتدة للحاضر" },
      { labelAr: "الدقة", pattern: "اختيار الزمن الصحيح يغير هل انتهى الحدث أم ما زال مستمراً" },
    ],
    explainFn: (m) => [
      `في المستوى C1 لم تعد الأزمنة مجرد حكاية وقت؛ بل صارت أداة فنية تحدّد منظور المتكلم في ${m.nameAr}: هل انتهى الحدث تماماً أم يتكرر أم ما زال مستمراً منذ سنوات؟`,
      `الفرق بين «عملتُ هناك لخمس سنوات» (انتهى الآن) و«أعمل هناك منذ خمس سنوات» (ما زلت مستمراً) حاسم في السير الذاتية والمقابلات.`,
      `قارن دائماً بين سياق الجمل المجاورة قبل اختيار صيغة الزمن.`,
    ],
    tableTitleAr: "مقارنة المنظور الزمني الدقيق",
    tableHeadersAr: ["المنظور", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "I have been learning this language for two years.", ar: "أنا أتعلم هذه اللغة منذ سنتين وما زلت مستمراً.", noteAr: "حدث بدأ في الماضي ومستمر الآن" },
      { en: "By the time we arrived, the lecture had already begun.", ar: "بحلول وقت وصولنا، كانت المحاضرة قد بدأت بالفعل.", noteAr: "سبق زمني بين حدثين ماضيين" },
      { en: "She used to live near the coast before moving here.", ar: "اعتادت أن تسكن قرب الساحل قبل انتقالها إلى هنا.", noteAr: "عادة ماضية منقطعة" },
    ],
    mistakesSrc: [
      { rightEn: "I have been learning this language for two years.", wrongMutator: (t) => `${t} (أمس فقط)`, whyAr: "الاستمرار الممتد من الماضي للحاضر يحتاج مدة متواصلة لا وقتاً مقطوعاً." },
      { rightEn: "By the time we arrived, the lecture had already begun.", wrongMutator: (t) => t.split(" ").slice(0, 4).join(" "), whyAr: "ترتيب الأسبقية بين حدثين في الماضي يحفظ تسلسل القصة." },
    ],
    quizTopics: [
      { promptAr: "اختر التعبير السليم عن نشاط مستمر بدأ منذ سنتين ولا يزال قائماً:", rightIdx: 0, wrongHints: ["عادة منقطعة", "فعل مستقبلي"], explanationAr: "الاستمرار الممتد يربط نقطة البداية بالحاضر." },
      { promptAr: "أي جملة توضح وقوع حدث قبل حدث ماضٍ آخر؟", rightIdx: 1, wrongHints: ["مضارع بسيط", "حذف أحد الحدثين"], explanationAr: "الأسبقية الماضية توضح أن المحاضرة سبقت الوصول." },
      { promptAr: "اختر التعبير الصحيح عن عادة ماضية انتهت الآن:", rightIdx: 2, wrongHints: ["استمرار حالي", "صيغة أمر"], explanationAr: "«اعتاد أن» تصف روتيناً قديماً توقف في الحاضر." },
    ],
  },
  {
    id: "inversion-emphasis",
    level: "C1",
    titleAr: "التقديم والتأخير وأساليب التوكيد البليغ",
    titleEn: "Inversion, Fronting & Emphasis",
    summaryFn: (m) => `كيف تبرز كلمة أو ظرفاً في بداية الجملة لزيادة القوة البلاغية والتأكيد في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "التقديم المؤكد", pattern: "ظرف نفي / قلة (نادراً / أبداً) ← تقديم الفعل أو إبراز الفاعل" },
      { labelAr: "أدوات التوكيد", pattern: "فعلاً / حقاً / لَـ... / ما ... إلا" },
    ],
    explainFn: (m) => [
      `عندما تريد في الخطابات والمقالات القوية في ${m.nameAr} لفتَ انتباه القارئ، تقدّم الظرف الدال على الندرة أو القوة أول الجملة.`,
      `كما يُستخدم الفعل المساعد أحياناً في الإنجليزية للتوكيد الإيجابي المباشر (I do appreciate your effort!).`,
      `الإفراط في التوكيد يفقد قيمته، لذا احتفظ به للنقاط المحورية فقط.`,
    ],
    tableTitleAr: "تراكيب التوكيد والإبراز",
    tableHeadersAr: ["الأسلوب", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "Seldom have I seen such remarkable dedication.", ar: "نادراً ما رأيت تفانياً لافتاً كهذا.", noteAr: "تقديم للتوكيد الأدبي" },
      { en: "Not only is it fast, but it is also reliable.", ar: "ليس سريعاً فحسب، بل هو موثوق أيضاً.", noteAr: "ربط متوازن للتوكيد" },
      { en: "I truly appreciate every moment you spent helping us.", ar: "إني حقاً أقدّر كل لحظة قضيتها في مساعدتنا.", noteAr: "تأكيد المشاعر والامتنان" },
    ],
    mistakesSrc: [
      { rightEn: "Not only is it fast, but it is also reliable.", wrongMutator: (t) => `${t} (بدون ثانية)`, whyAr: "تركيب «ليس فقط ... بل أيضاً» يكتمل بتوازن شطريه." },
      { rightEn: "Seldom have I seen such remarkable dedication.", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "التقديم البليغ يلتزم بتسلسل محكم لا فوضى عشوائية." },
    ],
    quizTopics: [
      { promptAr: "اختر التوكيد المتوازن الصحيح لـ «ليس سريعاً فحسب، بل هو موثوق أيضاً»:", rightIdx: 0, wrongHints: ["شطر ناقص", "نفي متعارض"], explanationAr: "ربط الصفات الإيجابية بـ «ليس فقط... بل أيضاً» يؤكد الميزتين معاً." },
      { promptAr: "أي تعبير يبرز الدهشة والإعجاب بأسلوب رفيع؟", rightIdx: 1, wrongHints: ["لهجة ناقصة", "فعل أمر"], explanationAr: "تصدير دلالة الندرة يرفع من وقع الجملة الأدبي." },
      { promptAr: "اختر جملة الشكر المؤكد السليمة:", rightIdx: 2, wrongHints: ["جملة سلبية", "تعارض ضمائر"], explanationAr: "تأكيد التقدير بظرف صريح يضفي صدقاً ووضوحاً." },
    ],
  },
  {
    id: "formal-academic-nominal",
    level: "C1",
    titleAr: "الأسلوب الأكاديمي وصياغة المصادر الرسمية",
    titleEn: "Academic Register & Nominalization",
    summaryFn: (m) => `الانتقال من لغة الشارع إلى كتابة التقارير والأبحاث والرسائل الرسمية الرصينة في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "التحويل الأكاديمي", pattern: "أسلوب شخصي («أظن أننا فعلنا») ← أسلوب موضوعي («تشير النتائج إلى...»)" },
      { labelAr: "التسمية", pattern: "تحويل الفعل والصفة إلى مصدر رسمي واسم مجرد" },
    ],
    explainFn: (m) => [
      `تتجنب الكتابة الأكاديمية والتقارير المهنية في ${m.nameAr} الاختصارات الشفهية وكثرة ضمائر المتكلم «أنا وأنت»، وتفضّل صيغاً موضوعية رصينة.`,
      `استبدال العبارات العامية بأفعال ومصادر دقيقة (مثل «يُعزى إلى، بناءً على ذلك، علاوة على») يرفع مستوى رسالتك ومقالتك فوراً.`,
      `حافظ على وضوح الفكرة دون تعقيد مصطنع يغلق المعنى.`,
    ],
    tableTitleAr: "أسلوب الرسائل والأبحاث الرسمية",
    tableHeadersAr: ["السياق الرسمي", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "According to recent findings, consistent practice improves retention.", ar: "وفقاً للنتائج الحديثة، يحسّن التدرّب المستمر القدرة على التذكّر.", noteAr: "استشهاد موضوعي رصين" },
      { en: "Furthermore, clear communication reduces costly misunderstandings.", ar: "علاوة على ذلك، يقلل التواصل الواضح من سوء الفهم المكلف.", noteAr: "ربط أفكار أكاديمي" },
      { en: "Please do not hesitate to contact me for further details.", ar: "لا تتردد في التواصل معي لمزيد من التفاصيل.", noteAr: "خاتمة بريد رسمي محترمة" },
    ],
    mistakesSrc: [
      { rightEn: "According to recent findings, consistent practice improves retention.", wrongMutator: (t) => `${t} ! lol`, whyAr: "احذر إدخال تعابير الدردشة غير الرسمية في النصوص الأكاديمية." },
      { rightEn: "Please do not hesitate to contact me for further details.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "الرسالة الرسمية تحتاج تحية وخاتمة مهنية مكتملة." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة الأكاديمية الموضوعية السليمة:", rightIdx: 0, wrongHints: ["أسلوب عامي ساخر", "حذف الفاعل"], explanationAr: "الاستشهاد بالنتائج يبتعد عن التعميم الشخصي غير الدقيق." },
      { promptAr: "أي خيار يضيف فكرة داعمة بأسلوب رسمي؟", rightIdx: 1, wrongHints: ["كلمة ربط عامية", "جملة مقطوعة"], explanationAr: "«علاوة على ذلك» رابط رسمي متين لإضافة حجة جديدة." },
      { promptAr: "اختر خاتمة البريد الإلكتروني الرسمية الدقيقة:", rightIdx: 2, wrongHints: ["أمر فظ", "نقص التفاصيل"], explanationAr: "عبارة الترحيب بالتواصل تمنح البريد طابعاً مهنياً راقياً." },
    ],
  },
  {
    id: "participle-compact-clauses",
    level: "C1",
    titleAr: "اختصار الجمل بأسماء الفاعل والمفعول",
    titleEn: "Participle Clauses & Compact Syntax",
    summaryFn: (m) => `دمج الأحداث المتتابعة أو الأسباب في جملة رشيقة مختصرة دون حشو وتكرار في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "اختصار المعلوم", pattern: "صيغة اسم الفاعل (بعد أن رأى / إذ نظر) + الجملة الرئيسية" },
      { labelAr: "اختصار المجهول", pattern: "صيغة اسم المفعول (المبني حديثاً / المصنوع من) + الاسم" },
    ],
    explainFn: (m) => [
      `يتقن الكتّاب المحترفون في ${m.nameAr} اختصار عبارات مثل «لأنه شعر بالتعب، ذهب للنوم» في قالب موجز أنيق.`,
      `يشترط هذا التركيب في كثير من اللغات أن يكون فاعل العبارة المختصرة هو نفسه فاعل الجملة الرئيسية لئلا يحدث لبس لغوي (Dangling Modifier)!`,
      `إن استخدام هذا الأسلوب يضفي إيقاعاً أدبياً وسردياً سلساً على كتابتك.`,
    ],
    tableTitleAr: "الدمج الموجز للجمل",
    tableHeadersAr: ["الصيغة", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "Having finished his work early, he went out for a walk.", ar: "بعد أن أنهى عمله باكراً، خرج للمشي.", noteAr: "تتابع حدثين لفاعل واحد" },
      { en: "Built with stone and timber, the house stays cool inside.", ar: "بني بالحجر والخشب، فيبقى البيت بارداً من الداخل.", noteAr: "وصف مختصر بمبني للمجهول" },
      { en: "Looking through the old album, she smiled warmly.", ar: "أثناء تصفحها الألبوم القديم، ابتسمت بدفء.", noteAr: "تزامن فعلان مختصران" },
    ],
    mistakesSrc: [
      { rightEn: "Having finished his work early, he went out for a walk.", wrongMutator: (t) => `${t} (هي خرجت)`, whyAr: "يجب تطابق الفاعل بين العبارة المختصرة والجملة الرئيسية." },
      { rightEn: "Looking through the old album, she smiled warmly.", wrongMutator: (t) => t.split(" ").slice(0, 2).join(" "), whyAr: "جملة الدمج تحتاج لنتيجتها الرئيسية لإتمام المعنى." },
    ],
    quizTopics: [
      { promptAr: "اختر جملة التتابع المختصرة السليمة:", rightIdx: 0, wrongHints: ["تعارض الفاعل", "حذف النتيجة"], explanationAr: "الفاعل واحد في الإنجاز والخروج للمشي." },
      { promptAr: "أي خيار يصف البيت باختصار بليغ؟", rightIdx: 1, wrongHints: ["فعل أمر", "نفي غير مرتبط"], explanationAr: "البدء بالوصف الإنشائي للبيت يدمج السبب بالنتيجة برشاقة." },
      { promptAr: "اختر جملة التزامن الوصفية الأدق:", rightIdx: 2, wrongHints: ["ترتيب مشوّش", "زمن متناقض"], explanationAr: "الربط بين التصفح والابتسام ينتج صورة سردية متماسكة." },
    ],
  },

  // ================= C2 (7) =================
  {
    id: "cleft-rhetorical-focus",
    level: "C2",
    titleAr: "الجمل الانشقاقية وإبراز المعلومة بلاغياً",
    titleEn: "Cleft Sentences & Rhetorical Focus",
    summaryFn: (m) => `توجيه عدسة التركيز نحو الشخص أو السبب أو العنصر الأهم في الجملة («الشيء الذي يهم حقاً هو...») في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "التركيز الانشقاقي", pattern: "ما أثار إعجابي حقاً هو... · إنه + العنصر المبرز + الذي..." },
      { labelAr: "الأثر البلاغي", pattern: "حصر المعلومة والرد الحاسم على سوء فهم أو مقارنة" },
    ],
    explainFn: (m) => [
      `تمنحك الجمل الانشقاقية في ${m.nameAr} قدرة خطيب محترف يضع ثقلاً صوتياً ونحوياً على كلمة واحدة بعينها من وسط العبارة.`,
      `تعمل بكفاءة في المناقشات الفكرية والمرافعات والتوضيح حين تريد تصحيح معلومة: «ليس الثمن ما يقلقني، بل الجودة هي الأساس».`,
      `تحقق دائماً من توازن طرفي التركيب حول فعل الكينونة في المنتصف.`,
    ],
    tableTitleAr: "صيغ تسليط الضوء البلاغي",
    tableHeadersAr: ["نوع الإبراز", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "What truly matters is consistent effort every day.", ar: "ما يهم حقاً هو الجهد المستمر كل يوم.", noteAr: "تركيز على جوهر الفكرة" },
      { en: "It was her calm voice that reassured the entire team.", ar: "صوتها الهادئ هو ما طمأن الفريق بأكمله.", noteAr: "تخصيص الفاعل والسبب" },
      { en: "The reason we succeeded is that everyone cooperated.", ar: "السبب في نجاحنا هو أن الجميع تعاونوا.", noteAr: "تركيز على سبب النجاح" },
    ],
    mistakesSrc: [
      { rightEn: "What truly matters is consistent effort every day.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "الجملة الانشقاقية لا تكتمل إلا بالخبر الذي يوضح الشيء المبرز." },
      { rightEn: "It was her calm voice that reassured the entire team.", wrongMutator: (t) => `${t} ! (مبتور)`, whyAr: "حافظ على الترابط بين شق التركيز وشق التوضيح." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة البلاغية التي تركز على «ما يهم حقاً»:", rightIdx: 0, wrongHints: ["جملة مبتورة", "نفي عكسي"], explanationAr: "أسلوب «ما... هو...» يحصر الانتباه على النقطة الجوهرية." },
      { promptAr: "أي خيار يخصّ «صوتها الهادئ» بوضوح؟", rightIdx: 1, wrongHints: ["تشتت الفاعل", "ترتيب ركيك"], explanationAr: "تخصيص الفاعل يبرز الأثر المباشر لصوتها في الفريق." },
      { promptAr: "اختر جملة التركيز السببية الصحيحة:", rightIdx: 2, wrongHints: ["حذف الخبر", "زمن خاطئ"], explanationAr: "السبب الموضح يتكامل مع نتيجته في صياغة رصينة." },
    ],
  },
  {
    id: "hedging-diplomacy",
    level: "C2",
    titleAr: "التدرّج في التأدب والخطاب الدبلوماسي",
    titleEn: "Hedging, Tact & Diplomatic Register",
    summaryFn: (m) => `كيف تخالف أحداً الرأي أو ترفض طلباً بلباقة فائقة وتجنّب الحدة المباشرة في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "التخفيف اللغوي", pattern: "يميل إلى أن / يبدو لي / مع كل التقدير لوجهة نظرك / قد يكون من الأنسب..." },
      { labelAr: "الهدف", pattern: "الحفاظ على الحزم المهني دون إثارة الحساسية الشخصية" },
    ],
    explainFn: (m) => [
      `الفارق بين متحدث B1 وصاحب لغة بمستوى C2 في ${m.nameAr} هو كيف يقول «أنت مخطئ» أو «هذا مستحيل» بأسلوب دبلوماسي لا يغلق باب النقاش.`,
      `نستخدم أفعالاً وصيغاً ملطفة مثل (يبدو، أميل إلى، قد يكون، لا يسعني للأسف) بدلاً من القطع الحاد في الاجتماعات والرسائل الحساسة.`,
      `في الثقافات الشرقية (كاليابانية والكورية) وكذلك الإنجليزية البريطانية، يرتبط التخفيف اللغوي بمكانة المتكلم واحترامه.`,
    ],
    tableTitleAr: "البديل الدبلوماسي للعبارات الحادة",
    tableHeadersAr: ["الموقف", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "I see your point, yet another approach might prove more effective.", ar: "أتفهم وجهة نظرك، غير أن نهجاً آخر قد يكون أكثر فاعلية.", noteAr: "اختلاف مهني مهذب" },
      { en: "It would appear that several details require further clarification.", ar: "يبدو أن عدة تفاصيل تتطلب مزيداً من التوضيح.", noteAr: "تخفيف الإشارة إلى النقص" },
      { en: "I am afraid we may need to postpone our scheduled meeting.", ar: "أخشى أننا قد نضطر إلى تأجيل اجتماعنا المجدول.", noteAr: "إبلاغ اعتذار مهذب" },
    ],
    mistakesSrc: [
      { rightEn: "I see your point, yet another approach might prove more effective.", wrongMutator: (t) => `${t} (أنت مخطئ!)`, whyAr: "الأسلوب الدبلوماسي يعرض البديل بلباقة بعيداً عن الهجوم المباشر." },
      { rightEn: "I am afraid we may need to postpone our scheduled meeting.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "صياغة الاعتذار الكاملة تبرز التقدير والاحترافية." },
    ],
    quizTopics: [
      { promptAr: "اختر صيغة الاختلاف المهذب السليمة:", rightIdx: 0, wrongHints: ["رفض جاف", "جملة ناقصة"], explanationAr: "الاعتراف برأي الآخر ثم اقتراح البديل أرقى أساليب الحوار." },
      { promptAr: "أي خيار يشير لنقص في التفاصيل بلطف؟", rightIdx: 1, wrongHints: ["اتهام مباشر", "ترتيب عكسي"], explanationAr: "استعمال «يبدو أن» يخفف النقد ويبقيه مهنياً." },
      { promptAr: "اختر الاعتذار اللبق لتأجيل موعد:", rightIdx: 2, wrongHints: ["أمر فج", "نقص الجملة"], explanationAr: "مقدمة «أخشى أننا قد» تهيئ السامع للتأجيل بلطف." },
    ],
  },
  {
    id: "mixed-conditionals-nuance",
    level: "C2",
    titleAr: "الشرط المختلط ودلالات الاحتمال الدقيقة",
    titleEn: "Mixed Conditionals & Subtle Modality",
    summaryFn: (m) => `ربط قرار وقع في الماضي بنتيجة مستمرة في الحاضر الآن («لو تعلمتَ التخطيط قديماً، لكنتَ اليوم أكثر راحة») في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "ماضٍ ← حاضر", pattern: "لو + فرضية ماضية ← لكان وضعنا الآن + صفة/حالة حاضرة" },
      { labelAr: "حاضر دائم ← ماضٍ", pattern: "لو كان طبعُه/حاله الآن مختلفاً ← لما تصرف بتلك الطريقة أمس" },
    ],
    explainFn: (m) => [
      `الحياة لا تتقيد دائماً بشرط زمن واحد؛ كثيراً ما يؤثر خيار قديم في حاضرنا اليوم، وفي المستوى C2 في ${m.nameAr} تمتزج الصيغتان بمرونة كاملة.`,
      `لاحظ الفرق في الزمن بين شطر السبب وشطر النتيجة: «لو قبلتَ الوظيفة عام 2020، لكنت تعيش الآن في روما».`,
      `التركيز على ظروف الزمان مثل «الآن / اليوم» في جواب الشرط يكشف طبيعة الشرط المختلط فوراً.`,
    ],
    tableTitleAr: "جمل الشرط المختلط عبر الأزمنة",
    tableHeadersAr: ["العلاقة الزمنية", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "If you had saved earlier, you would feel much calmer today.", ar: "لو ادخرت أبكر، لشعرت الآن باطمئنان أكبر.", noteAr: "سبب ماضٍ ونتيجة حاضرة" },
      { en: "If she were not so dedicated, she would have quit long ago.", ar: "لولا تفانيها الدائم، لكانت قد استقالت منذ زمن طويل.", noteAr: "صفة حاضرة أثرت في حدث ماضٍ" },
      { en: "Were we to adopt this policy, costs would fall considerably.", ar: "لو تبنّينا هذه السياسة، لانخفضت التكاليف بشكل ملحوظ.", noteAr: "شرط رسمي موجز رفيع" },
    ],
    mistakesSrc: [
      { rightEn: "If you had saved earlier, you would feel much calmer today.", wrongMutator: (t) => `${t} (أمس فقط)`, whyAr: "وجود النتيجة الحالية (اليوم) يتطلب الإشارة الزمنية الحاضرة لا الماضية." },
      { rightEn: "Were we to adopt this policy, costs would fall considerably.", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "التكثيف الشرطي يتطلب اتساق شطريه." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة التي تربط فعلاً ماضياً بشعور حاضر اليوم:", rightIdx: 0, wrongHints: ["شرط مستقبلي بسيط", "حذف النتيجة"], explanationAr: "السبب ماضٍ غير متحقق والنتيجة منعكسة على الحالة اليوم." },
      { promptAr: "أي خيار يربط طبعاً دائماً بقرار ماضٍ لم يحدث؟", rightIdx: 1, wrongHints: ["أمر حالي", "صيغة مشوشة"], explanationAr: "التفاني صفة مستمرة منعت الاستقالة في الماضي." },
      { promptAr: "اختر الصياغة الشرطية الرسمية الرصينة:", rightIdx: 2, wrongHints: ["لغة عامية", "نقص الجواب"], explanationAr: "الصيغة الموجزة للسياسات تعبّر عن الافتراض بمستوى مؤسسي رفيع." },
    ],
  },
  {
    id: "ellipsis-cohesion",
    level: "C2",
    titleAr: "الحذف البلاغي وتماسك الفقرة (Ellipsis & Cohesion)",
    titleEn: "Ellipsis, Substitution & Discourse Cohesion",
    summaryFn: (m) => `كيف تحذف الكلمات المفهومة من السياق وتعوّض عنها ببدائل موجزة («نعم أفعل»، «آمل ذلك») لتبدو طلقاً كأهل ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "التعويض والحذف", pattern: "اختصار العبارة المكررة بإبقاء الفعل المساعد أو «ذلك / كذلك»" },
      { labelAr: "التماسك", pattern: "ربط الفقرات عبر إحالات ضميرية وروابط منطقية خفية" },
    ],
    explainFn: (m) => [
      `أهل ${m.nameAr} لا يعيدون نطق الجملة الطويلة كلها في الرد! بل يقولون ما يماثل: «أستطيع» أو «أعتقد ذلك» أو «الأولى والأخرى».`,
      `الإيجاز عبر الحذف البلاغي والاستبدال الضميري يمنع الملل والتكرار الميكانيكي في الفقرات الأدبية والحوارات الذكية.`,
      `احذر فقط أن يؤدي الحذف إلى لبس في المرجع الذي يعود إليه الضمير.`,
    ],
    tableTitleAr: "أمثلة الإيجاز والحذف الذكي",
    tableHeadersAr: ["الأسلوب", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "Will the project be ready on Friday? — I certainly hope so.", ar: "هل سيكون المشروع جاهزاً يوم الجمعة؟ — آمل ذلك بكل تأكيد.", noteAr: "تعويض جملة كاملة بـ «ذلك»" },
      { en: "Some prefer working in silence, while others enjoy light music.", ar: "يفضل البعض العمل في صمت، بينما يستمتع آخرون بالموسيقى الهادئة.", noteAr: "إحالة توازنية بين طرفين" },
      { en: "She promised to return early, and indeed she did.", ar: "وعدت بأن تعود باكراً، وقد فعلت بالفعل.", noteAr: "حذف الفعل المكرر" },
    ],
    mistakesSrc: [
      { rightEn: "Will the project be ready on Friday? — I certainly hope so.", wrongMutator: (t) => `${t} (أكرر كلها)`, whyAr: "استعمال كلمة التعويض الموجزة يغني عن إعادة العبارة حرفياً." },
      { rightEn: "She promised to return early, and indeed she did.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "التأكيد الموجز يعوض الشطر السابق بدقة." },
    ],
    quizTopics: [
      { promptAr: "اختر الرد الموجز الصحيح بالتعويض «آمل ذلك بكل تأكيد»:", rightIdx: 0, wrongHints: ["إعادة آلية مملة", "نفي عكسي"], explanationAr: "أداة الإحالة «ذلك» تختصر كامل الجملة المتوقعة بأناقة." },
      { promptAr: "أي خيار يوازن بين «البعض» و«الآخرين» دون تكرار مخل؟", rightIdx: 1, wrongHints: ["حذف الفعل", "ترتيب عشوائي"], explanationAr: "الإحالة المقابلة تحفظ تماسك الفكرتين في جملة واحدة." },
      { promptAr: "اختر الرد الحذفي السليم في الماضي:", rightIdx: 2, wrongHints: ["تعارض في الضمير", "صيغة مشوهة"], explanationAr: "التأكيد بالفعل المساعد أو فعل الفعل يثبت تحقق الوعد بإيجاز." },
    ],
  },
  {
    id: "idiomatic-proverbial-syntax",
    level: "C2",
    titleAr: "التراكيب الاصطلاحية والأمثال الثابتة",
    titleEn: "Idiomatic & Proverbial Constructions",
    summaryFn: (m) => `قوالب تعبيرية ومجازية محفوظة يفوق معناها الكلي مجرد جمع كلمات مفرداتها في ${m.nameAr}.`,
    formulasFn: () => [
      { labelAr: "القالب الثابت", pattern: "لا تُبدّل مكونات التعبير الاصطلاحي ولا تترجمه حرفياً" },
      { labelAr: "الأثر", pattern: "يعكس ألفة حقيقية بثقافة أهل اللغة وروح تعبيرهم" },
    ],
    explainFn: (m) => [
      `كل لغة حيّة تملك تعابير مجازية يومية مثل «كسر الجليد» أو «في اللحظة الأخيرة»؛ وتغيير كلمة واحدة داخلها قد يُفسد التعبير في ${m.nameAr}.`,
      `افهم الدلالة الكلية للمثل أو التعبير ثم استعمله في سياقه العاطفي والاجتماعي الصحيح.`,
      `لا تحفظ التعابير النادرة، بل ركز على التعابير الـ 30 التي تتكرر في الأفلام والكتب والحوار اليومي.`,
    ],
    tableTitleAr: "أمثلة تراكيب مجازية أصيلة",
    tableHeadersAr: ["السياق", "الجملة الهدف", "المعنى المقصود"],
    examplesSrc: [
      { en: "Practice makes progress every single day.", ar: "الممارسة المتواصلة تصنع تقدماً حقيقياً كل يوم.", noteAr: "حكمة عملية متداولة" },
      { en: "Let us break the ice with a friendly introduction.", ar: "لنكسر حاجز الصمت بتعارف لطيف.", noteAr: "تعبير مجازي لبدء الحديث" },
      { en: "Better late than never when learning a new skill.", ar: "أن تصل متأخراً خير من ألا تبدأ أبداً في تعلّم مهارة جديدة.", noteAr: "مثل تشجيعي عالمي" },
    ],
    mistakesSrc: [
      { rightEn: "Let us break the ice with a friendly introduction.", wrongMutator: (t) => `${t} (ترجمة حرفية جافة)`, whyAr: "المعنى هنا مجازي (إزالة التوتر الأولي) لا تكسير ثلج حقيقي." },
      { rightEn: "Better late than never when learning a new skill.", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "الأمثال الثابتة تحتفظ بصياغتها الموروثة." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة التي تعبّر عن «كسر حاجز التوتر في التعارف»:", rightIdx: 0, wrongHints: ["حرفية مكسورة", "نفي غير مرتبط"], explanationAr: "التعبير المجازي يصف تلطيف الأجواء عند اللقاء الأول." },
      { promptAr: "أي مثل يشجّع على البداية ولو متأخراً؟", rightIdx: 1, wrongHints: ["تشاؤم معكوس", "تركيب مبتور"], explanationAr: "الحكمة تحث على الإقدام وعدم الاستسلام لتأخر الوقت." },
      { promptAr: "اختر الحكمة العملية السليمة حول الممارسة:", rightIdx: 2, wrongHints: ["تناقض بالمعنى", "نقص المفعول"], explanationAr: "الاستمرار اليومي هو جوهر التقدّم الفعلي." },
    ],
  },
  {
    id: "pragmatic-discourse-markers",
    level: "C2",
    titleAr: "علامات الخطاب وإدارة الحوار الطبيعي",
    titleEn: "Pragmatic Discourse Markers",
    summaryFn: (m) => `العبارات الاستهلالية والانتقالية التي تنظم إيقاع النقاش في ${m.nameAr} («بالمناسبة، في الواقع، باختصار، على أية حال»).`,
    formulasFn: () => [
      { labelAr: "تنظيم الكلام", pattern: "بصراحة / في الواقع (للتوضيح) · بالمناسبة (لانتقال الموضوع) · باختصار (للخلاصة)" },
      { labelAr: "الفائدة", pattern: "منح السامع إشارة واضحة لوجهة حديثك" },
    ],
    explainFn: (m) => [
      `عندما تتحدث لأكثر من دقيقة في ${m.nameAr} يحتاج المستمع إلى «لافتات مرورية» لفظية تُعلمه أنك تغيّر الموضوع أو تستدرك أو تلخص.`,
      `إتقان هذه العلامات يمنحك وقتاً طبيعياً للتفكير أثناء النطق بدلاً من الصمت المحرج أو التمتمة.`,
      `استعمل علامات رسمية في العروض المهنية، وعلامات ودودة في الجلسات اليومية.`,
    ],
    tableTitleAr: "إشارات توجيه الحوار الشفهي",
    tableHeadersAr: ["الوظيفة", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "By the way, did you receive the updated schedule?", ar: "بالمناسبة، هل استلمت الجدول المحدّث؟", noteAr: "انتقال سلس لموضوع جانبي" },
      { en: "As a matter of fact, the results exceeded our expectations.", ar: "في حقيقة الأمر، تجاوزت النتائج توقعاتنا.", noteAr: "تأكيد ومفاجأة لطيفة" },
      { en: "To put it briefly, teamwork remains our strongest advantage.", ar: "وباختصار شديد، يظل العمل الجماعي أقوى ميزاتنا.", noteAr: "تلخيص حاسم في الخاتمة" },
    ],
    mistakesSrc: [
      { rightEn: "By the way, did you receive the updated schedule?", wrongMutator: (t) => t.replace("?", ""), whyAr: "إشارة الانتقال لا تُلغي بنية السؤال الصحيحة." },
      { rightEn: "To put it briefly, teamwork remains our strongest advantage.", wrongMutator: (t) => t.split(" ").slice(0, 3).join(" "), whyAr: "بعد إشارة التلخيص لا بد من صياغة الخلاصة كاملة." },
    ],
    quizTopics: [
      { promptAr: "اختر إشارة الانتقال لموضوع جانبي بسؤال لطيف:", rightIdx: 0, wrongHints: ["تعارض في البداية", "فعل أمر جاف"], explanationAr: "عبارة «بالمناسبة» تمهّد بسلاسة لإدخال نقطة جديدة." },
      { promptAr: "أي خيار يقدم حقيقة مؤكدة تفوق التوقعات؟", rightIdx: 1, wrongHints: ["شك متردد", "نفي كامل"], explanationAr: "«في حقيقة الأمر» تقوّي الإثبات وتنفي الظن السابق." },
      { promptAr: "اختر عبارة الخاتمة والتلخيص السليمة:", rightIdx: 2, wrongHints: ["بداية كلام مفتوحة", "صيغة مشوشة"], explanationAr: "علامة الاختصار تضع النقاط النهائية بوضوح." },
    ],
  },
  {
    id: "native-nuance-mastery",
    level: "C2",
    titleAr: "الفروق الدقيقة وتجنّب أخطاء الترجمة الحرفية",
    titleEn: "Native Nuance & Avoiding Interference",
    summaryFn: (m) => `الصقل الأخير للنطق والتعبير في ${m.nameAr}: التخلص من التراكيب المستوردة من العربية واكتساب الذوق الفطري.`,
    formulasFn: () => [
      { labelAr: "المعيار الذهبي", pattern: "اختيار اللفظة المناسبة للسياق (Collocations) + إيقاع الجملة الطبيعي" },
      { labelAr: "التدقيق", pattern: "اسأل دائماً: كيف يقولها ابن اللغة في هذا الموقف تماماً؟" },
    ],
    explainFn: (m) => [
      `في آخر مراحل إتقان ${m.nameAr}، لا يعود الخلل في نسيان فعل أو أداة، بل في التلازم اللفظي: فمثلاً نقول «يرتكب خطأ» لا «يصنع خطأ»، و«يتخذ قراراً» لا «يفعل قراراً».`,
      `التركيز على حفظ الأزواج المتلازمة (فعل + اسم / صفة + اسم) هو أسرع طريق لتبدو طبيعياً بنسبة 100%.`,
      `اقرأ بصوت مسموع يومياً لترسيخ الإيقاع التلقائي لهذه التلازمات في ذاكرتك.`,
    ],
    tableTitleAr: "أمثلة التلازمات اللفظية الطبيعية",
    tableHeadersAr: ["التلازم السليم", "الجملة الهدف", "العربية"],
    examplesSrc: [
      { en: "You made a thoughtful decision under pressure.", ar: "لقد اتخذت قراراً مدروساً تحت الضغط.", noteAr: "تلازم الفعل مع «قرار»" },
      { en: "Paying close attention to detail saves valuable time.", ar: "الاهتمام الدقيق بالتفاصيل يوفر وقتاً ثميناً.", noteAr: "تلازم الاهتمام والتوفير" },
      { en: "Nothing compares to genuine dialogue with native speakers.", ar: "لا شيء يضاهي الحوار الأصيل مع المتحدثين الأصليين.", noteAr: "ختام بليغ" },
    ],
    mistakesSrc: [
      { rightEn: "You made a thoughtful decision under pressure.", wrongMutator: (t) => `${t} (أمر منفي)`, whyAr: "احرص على التلازم اللفظي الصحيح مع كلمة «قرار» في اللغة الهدف." },
      { rightEn: "Paying close attention to detail saves valuable time.", wrongMutator: (t) => t.split(" ").reverse().join(" "), whyAr: "ترتيب التلازم يحافظ على رصانة الفكرة." },
    ],
    quizTopics: [
      { promptAr: "اختر الجملة التي تحترم التلازم اللفظي مع كلمة «قرار»:", rightIdx: 0, wrongHints: ["تلازم حرفي خاطئ", "تركيب مبتور"], explanationAr: "الفعل الصحيح مع القرار ينساب بطبيعية لدى أهل اللغة." },
      { promptAr: "أي خيار يجمع الاهتمام بالتفاصيل وتوفير الوقت بسلاسة؟", rightIdx: 1, wrongHints: ["نقص الفعل", "حرف جر خاطئ"], explanationAr: "التلازم اللفظي بين الانتباه والتوفير دقيق ومنطقي." },
      { promptAr: "اختر العبارة الختامية البليغة السليمة:", rightIdx: 2, wrongHints: ["تشبيه ناقص", "نفي مضطرب"], explanationAr: "أسلوب المفاضلة والمقارنة يعزّز قيمة التفاعل الحقيقي." },
    ],
  },
];

// 22 Pronunciation & Phonology Rule Templates (A1..C2)
interface PronTopicTemplate {
  id: string;
  level: GrammarLevelCode;
  categoryTagAr: string;
  titleAr: string;
  titleEn: string;
  summaryFn: (m: GrammarLanguageMeta, p: LangLinguisticProfile) => string;
  explainFn: (m: GrammarLanguageMeta, p: LangLinguisticProfile) => string[];
  wordsSrc: Array<{ en: string; ar: string; contrastEn?: string; contrastAr?: string; noteAr: string }>;
}

const PRON_TOPICS: PronTopicTemplate[] = [
  // A1 (4)
  {
    id: "script-alphabet-basics",
    level: "A1",
    categoryTagAr: "أساسيات الخط والصوت",
    titleAr: "النظام الكتابي ومخارج الحروف الأولى",
    titleEn: "Writing System & Core Letter Sounds",
    summaryFn: (m, p) => `كيف تربط الحرف المكتوب في ${m.nameAr} بصوته الصحيح منذ الكلمة الأولى (${p.scriptAr}).`,
    explainFn: (_m, p) => [
      p.scriptAr,
      `لا تعتمد على نطق الحروف الإنجليزية عند قراءة حروف ${p.scriptAr.split("(")[0]}؛ كل لغة لها طريقتها الخاصة في إخراج الصائت والساكن.`,
      `استمع لكل مثال ببطء (زر السلحفاة) وكرّره بصوت مسموع لتعويد عضلات الفك واللسان.`,
    ],
    wordsSrc: [
      { en: "book", ar: "كتاب", contrastEn: "look", contrastAr: "ينظر", noteAr: "وضوح الصائت والساكن الابتدائي" },
      { en: "water", ar: "ماء", contrastEn: "warm", contrastAr: "دافئ", noteAr: "نطق المقطع الأول بوضوح" },
    ],
  },
  {
    id: "pure-short-vowels",
    level: "A1",
    categoryTagAr: "الصوائت القصيرة",
    titleAr: "الحركات الأساسية والصوائت القصيرة",
    titleEn: "Pure & Short Vowels",
    summaryFn: (m) => `ضبط الفتحة والكسرة والضمة وما يقابلها في نظام الحركات داخل ${m.nameAr}.`,
    explainFn: (m) => [
      `أكثر أخطاء النطق لدى متعلمي ${m.nameAr} شيوعاً تبدأ من إشباع حركة قصيرة أو خلط الكسرة بفتحة مائلة.`,
      `احفظ شكل كل حركة أو حرف صائت منفرداً ثم قارن بين كلمتين تختلفان في حركة الوسط فقط.`,
      `مخارج الحركات النظيفة تمنع الخلط بين الكلمات المتقاربة سماعياً.`,
    ],
    wordsSrc: [
      { en: "pen", ar: "قلم", contrastEn: "pin", contrastAr: "دبوس", noteAr: "تمييز الفتحة القصيرة عن الكسرة" },
      { en: "sun", ar: "شمس", contrastEn: "son", contrastAr: "ابن", noteAr: "وضوح الصائت الأوسط القصير" },
    ],
  },
  {
    id: "long-vowels-diphthongs",
    level: "A1",
    categoryTagAr: "الصوائت الطويلة",
    titleAr: "المد الصوتي والحروف المركبة المتحركة",
    titleEn: "Long Vowels & Diphthongs",
    summaryFn: (m) => `التمييز بين الصائت القصير والمد الطويل والانزلاق الصوتي بين حركتين في ${m.nameAr}.`,
    explainFn: (m) => [
      `إطالة الحركة أو تقصيرها تغيّر معنى الكلمة تماماً في عدد كبير من اللغات ومنها ${m.nameAr}.`,
      `في الصائت المركب (Diphthong)، يبدأ اللسان عند حركة أولى ثم ينزلق بسلاسة إلى حركة ثانية دون تقطيع.`,
      `مرّن أذنك عبر سماع الزوجين المتقابلين واحداً تلو الآخر.`,
    ],
    wordsSrc: [
      { en: "house", ar: "بيت", contrastEn: "horse", contrastAr: "حصان", noteAr: "فرق الصوت المركب والطويل" },
      { en: "day", ar: "يوم", contrastEn: "night", contrastAr: "ليل", noteAr: "إشباع الحركة في آخر المقطع" },
    ],
  },
  {
    id: "common-consonants-voiced",
    level: "A1",
    categoryTagAr: "السواكن المتقابلة",
    titleAr: "السواكن المهموسة والمجهورة (p/b · f/v · k/g)",
    titleEn: "Voiced vs Voiceless Consonants",
    summaryFn: (m) => `كيف تفرق في ${m.nameAr} بين الساكن الضعيف والمنفوث بهواء أو المهتز في الحنجرة.`,
    explainFn: (m) => [
      `ضع يدك برفق على حنجرتك: مع حروف مثل b, v, d, g, z تهتز الأحبال الصوتية، أما مع p, f, t, k, s فيخرج نفس أو همس بلا اهتزاز!`,
      `الفصل بين الصوتين المتجاورين ضروري جداً في ${m.nameAr} لتجنّب تبدّل المعنى عند المتلقي.`,
      `لا تحول حرف p أو v إلى باء وفاء خالصة إذا كانت اللغة تفرّق بينهما.`,
    ],
    wordsSrc: [
      { en: "friend", ar: "صديق", contrastEn: "brother", contrastAr: "أخ", noteAr: "خروج الهواء برفق في الصوت الأول" },
      { en: "time", ar: "وقت", contrastEn: "door", contrastAr: "باب", noteAr: "همس t مقابل جهر d" },
    ],
  },

  // A2 (4)
  {
    id: "signature-language-sounds",
    level: "A2",
    categoryTagAr: "بصمة اللغة",
    titleAr: "الأصوات الفريدة التي تميّز هذه اللغة",
    titleEn: "Signature Sounds & Articulation",
    summaryFn: (m) => `إتقان الأصوات الخاصة بـ ${m.nameAr} والتي لا تطابق الأصوات العربية الاعتيادية حرفياً.`,
    explainFn: (m, p) => [
      `لكل لغة مجموعة من المخارج الفريدة؛ في ${m.nameAr} تبرز هذه الحروف والمقاطع في التحيات والكلمات اليومية الأولى.`,
      p.pronKeySounds[0]?.noteAr || `ركّز على موضع طرف اللسان واستدارة الشفتين في هذه الكلمات.`,
      `استمع للنطق البطيء وحاول تقليد موضع اللسان أمام المرآة مرتين.`,
    ],
    wordsSrc: [
      { en: "morning", ar: "صباح", contrastEn: "evening", contrastAr: "مساء", noteAr: "إخراج الساكن والمد بنعومة" },
      { en: "thank you", ar: "شكراً لك", contrastEn: "please", contrastAr: "من فضلك", noteAr: "ترابط أصوات المجاملة اليومية" },
    ],
  },
  {
    id: "silent-or-assimilated",
    level: "A2",
    categoryTagAr: "الحروف الصامتة والمتبدلة",
    titleAr: "الحروف التي تُكتب ولا تُنطق (أو يتغيّر لفظها)",
    titleEn: "Silent & Contextual Letters",
    summaryFn: (m) => `فهم القواعد الخفية للحروف الصامتة أو المتأثرة بما جاورها في إملاء ${m.nameAr}.`,
    explainFn: (m) => [
      `في العديد من اللغات ومنها ${m.nameAr} تتغير قيمة الحرف تبعاً لموضعه (بداية الكلمة، وسطها، نهايتها، أو بعد حرف معين).`,
      `معرفة القاعدة الصوتية تغنيك عن تخمين قراءة مئات الكلمات الجديدة.`,
      `تدرّب على قراءة الأمثلة دون نطق الحرف الساكت أو مع تطبيق الترقق/الإطالة المرافقة له.`,
    ],
    wordsSrc: [
      { en: "school", ar: "مدرسة", contrastEn: "city", contrastAr: "مدينة", noteAr: "التآلف الإملائي داخل الكلمة" },
      { en: "knife", ar: "سكين", contrastEn: "light", contrastAr: "ضوء", noteAr: "ملاحظة العناصر المكتوبة الصامتة" },
    ],
  },
  {
    id: "digraphs-clusters",
    level: "A2",
    categoryTagAr: "الحروف المركبة",
    titleAr: "دمج حرفين لصناعة صوت واحد جديد",
    titleEn: "Digraphs & Letter Combinations",
    summaryFn: (m) => `قراءة الأزواج الحرفية المركبة بطلاقة في ${m.nameAr} بدل تهجئتها حرفاً حرفاً.`,
    explainFn: (m) => [
      `حين يجتمع حرفان مثل ch أو sh أو th أو gn أو nh تتحد قراءتهما لإنتاج صوت جديد مفرد.`,
      `العين المدربة تلتقط الحرفين كوحدة بصرية وصوتية واحدة فوراً دون تردد.`,
      `التركيز على هذه المركبات يضاعف سرعة قراءتك في النصوص والقصص.`,
    ],
    wordsSrc: [
      { en: "chair", ar: "كرسي", contrastEn: "table", contrastAr: "طاولة", noteAr: "مركبات السواكن الشائعة" },
      { en: "bread", ar: "خبز", contrastEn: "milk", contrastAr: "حليب", noteAr: "الانتقال السلس بين ساكنين متجاورين" },
    ],
  },
  {
    id: "consonant-clusters-onset",
    level: "A2",
    categoryTagAr: "تتابع السواكن",
    titleAr: "نطق ساكنين متتاليين دون حشر حركة زائدة",
    titleEn: "Consonant Clusters Without Extra Vowels",
    summaryFn: (m) => `تفادي كسر أو فتح الساكن الأول بحركة عابرة عند التقاء ساكنين في بداية كلمات ${m.nameAr}.`,
    explainFn: (m) => [
      `العربية لا تبدأ بساكن، ولذلك يضيف بعض المتعلمين همزة أو كسرة قبل كلمات مثل street أو spring («إستريت»)!`,
      `في ${m.nameAr} انتقل مباشرة من الساكن الأول إلى الثاني على نفس النَفَس دون إدخال حرف أ أو إ بينهما.`,
      `تمرّن بنطق الساكن الثاني أولاً ثم ضف الأول قبله بهدوء.`,
    ],
    wordsSrc: [
      { en: "street", ar: "شارع", contrastEn: "train", contrastAr: "قطار", noteAr: "بداية سريعة دون همزة إضافية" },
      { en: "green", ar: "أخضر", contrastEn: "blue", contrastAr: "أزرق", noteAr: "ترابط الساكنين المتجاورين" },
    ],
  },

  // B1 (4)
  {
    id: "word-stress-syllables",
    level: "B1",
    categoryTagAr: "النبر المقطعي",
    titleAr: "النبر المقطعي وتقوية المقطع الرئيسي",
    titleEn: "Word Stress & Syllable Weight",
    summaryFn: (m) => `معرفة أي مقطع في الكلمة الطويلة يأخذ النبرة الأقوى وأين تخف بقية المقاطع في ${m.nameAr}.`,
    explainFn: (m) => [
      `في ${m.nameAr} لكل كلمة متعددة المقاطع ذروة صوتية واضحة (مقطع منبور). الخطأ في موضع النبر قد يربك المستمع أكثر من خطأ حرف مفرد!`,
      `المقطع المنبور يُنطق أعلى قليلاً وأوضح وأطول من جيرانه.`,
      `في بعض اللغات يميّز النبر المقطعي بين الاسم والفعل أو يغيّر الزمن كلياً.`,
    ],
    wordsSrc: [
      { en: "mother", ar: "أم", contrastEn: "father", contrastAr: "أب", noteAr: "نبر المقطع الأول بوضوح" },
      { en: "hospital", ar: "مستشفى", contrastEn: "university", contrastAr: "جامعة", noteAr: "تدرّج المقاطع في الكلمة الطويلة" },
    ],
  },
  {
    id: "tone-pitch-vowel-harmony",
    level: "B1",
    categoryTagAr: "الإيقاع والنغمة",
    titleAr: "التناغم الصوتي أو النغمة والميزان الإيقاعي",
    titleEn: "Tone, Pitch & Rhythm System",
    summaryFn: (m) => `ضبط النغمة أو التناغم الحركي أو ارتفاع الصوت وهبوطه داخل الكلمة الواحدة في ${m.nameAr}.`,
    explainFn: (m) => [
      `تعتمد لغات شرق آسيا على النغمات أو ارتفاع الطبقة الصوتية، بينما تعتمد اللغات الألطية على تناغم الصوائت، والأوروبية على التباين بين المقاطع القوية والضعيفة.`,
      `تقليد الجرس الموسيقي الإيقاعي للغة ${m.nameAr} أهم من نطق الكلمة بسرعة فائقة.`,
      `استمع لكل كلمة كأنها لحن موسيقي من مقطع أو مقطعين.`,
    ],
    wordsSrc: [
      { en: "tomorrow", ar: "غداً", contrastEn: "today", contrastAr: "اليوم", noteAr: "الانتقال النغمي الصاعد والهابط" },
      { en: "music", ar: "موسيقى", contrastEn: "voice", contrastAr: "صوت", noteAr: "موسيقى الكلمة وانسياب حروفها" },
    ],
  },
  {
    id: "suffix-endings-pronunciation",
    level: "B1",
    categoryTagAr: "نهايات الكلمات",
    titleAr: "نطق نهايات الجمع والأزمنة واللواحق بدقة",
    titleEn: "Inflectional & Suffix Endings",
    summaryFn: (m) => `كيف لا تبلع نهايات الكلمات (علامات الجمع والتصريف والإعراب الصوتي) أثناء حديثك بـ ${m.nameAr}.`,
    explainFn: (m) => [
      `تحتوي نهاية الكلمة في ${m.nameAr} غالباً على المعلومة النحوية الحاسمة: هل الاسم مفرد أم جمع؟ وهل الفعل ماضٍ أم مضارع؟`,
      `إن خفض الصوت أو ابتلاع الحرف الأخير يربك المعنى حتى لو نطقت بقية الكلمة بنطق سليم.`,
      `تعلّم كيف تتأقلم النهاية الصوتية مع آخر حرف في الجذر لسهولة النطق.`,
    ],
    wordsSrc: [
      { en: "friends", ar: "أصدقاء", contrastEn: "friend", contrastAr: "صديق", noteAr: "إبراز النهاية الصوتية الدالة على الجمع" },
      { en: "worked", ar: "عمل (ماضٍ)", contrastEn: "work", contrastAr: "يعمل", noteAr: "وضوح اللاحقة النهائية" },
    ],
  },
  {
    id: "nasal-guttural-specials",
    level: "B1",
    categoryTagAr: "مخارج متوسطة",
    titleAr: "الأصوات الحلقية والأنفية والارتدادية",
    titleEn: "Nasal, Guttural & Retroflex Resonance",
    summaryFn: (m) => `التدريب المتقن على استخدام الرنين الأنفي أو العمق الحلقي أو ارتداد اللسان وفق طبيعة ${m.nameAr}.`,
    explainFn: (m) => [
      `تتنوّع المخارج الصوتية في لغات العالم بين رنين الخيشوم (الفرنسية والبرتغالية والهندية)، وعمق الحلق (الألمانية والروسية والعربية)، وارتداد اللسان (لغات جنوب آسيا).`,
      `الاسترخاء أثناء التمرين يمنع تشنّج الصوت ويخرج الرنين بوضوح طبيعي.`,
      `قارن دائماً بين الصوت الأنفي أو الارتدادي ونظيره العادي الساكن.`,
    ],
    wordsSrc: [
      { en: "garden", ar: "حديقة", contrastEn: "mountain", contrastAr: "جبل", noteAr: "ضبط الرنين والساكن الوسطي" },
      { en: "heart", ar: "قلب", contrastEn: "hand", contrastAr: "يد", noteAr: "التنفس والمخرج العميق بوضوح" },
    ],
  },

  // B2 (4)
  {
    id: "connected-speech-linking",
    level: "B2",
    categoryTagAr: "الوصل الصوتي",
    titleAr: "الوصل بين الكلمات في الجملة المتصلة",
    titleEn: "Connected Speech & Word Linking",
    summaryFn: (m) => `لماذا تبدو جملة المتحدث الأصلي في ${m.nameAr} وكأنها نهر واحد متدفق بلا فواصل حادة بين الكلمات؟`,
    explainFn: (m) => [
      `أهل اللغة في ${m.nameAr} لا يتوقفون بعد كل كلمة كما تفعل بعض المناهج المدرسية؛ بل يصلون آخر ساكن بأول صائت يليها (Liaison / Linking).`,
      `عندما تفهم ظاهرة الوصل يسهل عليك فهم المقاطع الكرتونية والبودكاست وسرعة الكلام العادية فوراً.`,
      `جرّب ربط الكلمتين معاً على نَفَس واحد لتتذوق السلاسة الحقيقية.`,
    ],
    wordsSrc: [
      { en: "good morning", ar: "صباح الخير", contrastEn: "good night", contrastAr: "تصبح على خير", noteAr: "انسياب نهاية الكلمة الأولى نحو الثانية" },
      { en: "thank you very much", ar: "شكراً جزيلاً لك", contrastEn: "you are welcome", contrastAr: "على الرحب والسعة", noteAr: "ربط عبارة الشكر كوحدة واحدة" },
    ],
  },
  {
    id: "vowel-reduction-schwa",
    level: "B2",
    categoryTagAr: "تخفيف المقاطع",
    titleAr: "تخفيف الصوائت غير المنبورة والإسراع الطبيعي",
    titleEn: "Vowel Reduction & Weak Forms",
    summaryFn: (m) => `تحوّل حروف الجر والضمائر والكلمات الوظيفية غير المنبورة إلى نطق خفيف سريع في ${m.nameAr}.`,
    explainFn: (m) => [
      `إعطاء كل كلمة قصيرة (مثل في، إلى، و، من، أن) نفس القوة والمد يجعل الكلام يبدو آلياً ومتقطعاً في ${m.nameAr}.`,
      `الكلمات الوظيفية تُخفّف في وسط الجملة لكي تلمع الكلمات الأساسية الحاملة للمعنى (الاسم، الفعل، الصفة).`,
      `هذا التباين بين القوي والخفيف هو سر فهم سرعة أهل اللغة.`,
    ],
    wordsSrc: [
      { en: "cup of coffee", ar: "فنجان قهوة", contrastEn: "glass of water", contrastAr: "كوب ماء", noteAr: "انسياب الأداة الرابطة بخفة في الوسط" },
      { en: "go to work", ar: "يذهب إلى العمل", contrastEn: "come back home", contrastAr: "يعود للبيت", noteAr: "تخفيف الرابط الوسطي بين الفعل والاسم" },
    ],
  },
  {
    id: "intonation-statements-questions",
    level: "B2",
    categoryTagAr: "التنغيم المعنوي",
    titleAr: "تنغيم الجملة الخبرية مقابل الاستفهام والتعجب",
    titleEn: "Intonation: Rising vs Falling Pitch",
    summaryFn: (m) => `كيف يعبّر انحدار الصوت أو ارتفاعه آخر الجملة في ${m.nameAr} عن الثقة أو السؤال أو الدهشة.`,
    explainFn: (m) => [
      `ترتفع طبقة الصوت آخر سؤال «هل...؟» لتطلب رداً من السامع، بينما تهبط هبوطاً واثقاً آخر الجملة الخبرية المكتملة في ${m.nameAr}.`,
      `أما في الاستفهام بكلمة استفهام مفتوحة (أين، لماذا) فيستقر الصوت هابطاً غالباً كالخبر الجاد.`,
      `استمع لفارق النبرة بين الخبر والسؤال ولو تشابهت الكلمات.`,
    ],
    wordsSrc: [
      { en: "Are you ready?", ar: "هل أنت مستعد؟", contrastEn: "I am ready.", contrastAr: "أنا مستعد.", noteAr: "نبرة السؤال الصاعدة مقابل الجزم الهابط" },
      { en: "Really?", ar: "حقاً؟", contrastEn: "Really!", contrastAr: "حقاً!", noteAr: "تغيّر الشعور والدهشة بالتنغيم فقط" },
    ],
  },
  {
    id: "contrastive-stress-meaning",
    level: "B2",
    categoryTagAr: "النبر المعنوي",
    titleAr: "تغيير المعنى المقصود بتحريك النبر داخل الجملة",
    titleEn: "Contrastive Sentence Stress",
    summaryFn: (m) => `تسليط النبرة على كلمة واحدة بعينها لتصحيح معلومة أو إبراز المعنى المقصود بدقة في ${m.nameAr}.`,
    explainFn: (m) => [
      `لو ركزتَ صوتياً على «أنا» فالمعنى «أنا لا غيري»؛ ولو ركزت على «غداً» فالمعنى «غداً لا اليوم»!`,
      `تستثمر ${m.nameAr} هذه المرونة الصوتية في التوضيح الفوري داخل الحوارات والنقاشات دون تغيير كلمة واحدة.`,
      `تدرب على إبراز الكلمة المفتاحية دون رفع الصوت بشكل مبالغ فيه.`,
    ],
    wordsSrc: [
      { en: "only today", ar: "اليوم فقط", contrastEn: "every day", contrastAr: "كل يوم", noteAr: "الضغط الصوتي على قيد الزمن" },
      { en: "this book", ar: "هذا الكتاب", contrastEn: "that book", contrastAr: "ذلك الكتاب", noteAr: "التمييز بالإشارة والنبر" },
    ],
  },

  // C1 (3)
  {
    id: "minimal-pairs-precision",
    level: "C1",
    categoryTagAr: "الثنائيات الدقيقة",
    titleAr: "الثنائيات الصوتية الحرجة التي تقلب المعنى",
    titleEn: "Critical Minimal Pairs",
    summaryFn: (m) => `تصفية الأذن والتدقيق في أزواج الكلمات شديدة التشابه التي يفرق بينها حرف أو حركة دقيقة في ${m.nameAr}.`,
    explainFn: (m) => [
      `في المستوى المتقدم تصبح الدقة في التمييز بين كلمتين متشابهتين مقياساً حقيقياً للاتقان في ${m.nameAr}.`,
      `قارن الكلمتين جنباً إلى جنب باستخدام أزرار السماع البطئ والعادي حتى تميّز أذنك الفرق قبل لسانك.`,
      `لا تمر سريعاً عن أي زوج متقارب؛ كرره بصوت واضح ثلاث مرات.`,
    ],
    wordsSrc: [
      { en: "heart", ar: "قلب", contrastEn: "hard", contrastAr: "صعب / صلب", noteAr: "تمييز المقطع الختامي الدقيق" },
      { en: "write", ar: "يكتب", contrastEn: "right", contrastAr: "صحيح / يمين", noteAr: "ملاحظة التطابق أو الفارق الصوتي الدقيق" },
    ],
  },
  {
    id: "register-fast-vs-careful",
    level: "C1",
    categoryTagAr: "المستويات الصوتية",
    titleAr: "النطق المتأني الرسمي مقابل النطق اليومي السريع",
    titleEn: "Formal Enunciation vs Casual Speech",
    summaryFn: (m) => `فهم الإدغام والاختصار الصوتي الطبيعي بين الأصدقاء مقارنة بنطق نشرات الأخبار في ${m.nameAr}.`,
    explainFn: (m) => [
      `الخطاب الرسمي والإعلامي يحرص على إظهار كامل الحروف والمخارج بوضوح، بينما الكلام السريع اليومي يميل لإدغام الحروف المتجاورة.`,
      `التعرف على الفارق يساعدك في فهم المسلسلات والمحادثات الحقيقية دون استغراب، مع اختيار المستوى اللائق لموقفك.`,
      `في المقابلات والعروض حافظ على الوضوح التام دون تكلف.`,
    ],
    wordsSrc: [
      { en: "I do not know", ar: "لا أعرف", contrastEn: "I understand", contrastAr: "أنا أفهم", noteAr: "مقارنة الكلام التام بالسريع" },
      { en: "see you soon", ar: "أراك قريباً", contrastEn: "excuse me", contrastAr: "عذراً / لو سمحت", noteAr: "الاختزال التلقائي في التحايا" },
    ],
  },
  {
    id: "homophones-polyphony",
    level: "C1",
    categoryTagAr: "التشابه الصوتي",
    titleAr: "المتجانسات الصوتية وتعدد القراءات",
    titleEn: "Homophones & Multiple Readings",
    summaryFn: (m) => `كلمات تتطابق لفظياً وتختلف كتابياً، أو كلمات تتبدل قراءتها تبعاً للمعنى والسياق في ${m.nameAr}.`,
    explainFn: (m) => [
      `كثيراً ما تسمع صوتاً واحداً ويحدد السياق أي الكلمتين يقصدها المتحدث، وخصوصاً في الإنجليزية والفرنسية والصينية واليابانية!`,
      `كما قد يتغير نبر كلمة واحدة فتتحول من اسم إلى فعل في النطق نفسه.`,
      `ربط الصوت بسياق جملة قصيرة هو أضمن طريق لعدم الخلط إملائياً ولفظياً.`,
    ],
    wordsSrc: [
      { en: "new", ar: "جديد", contrastEn: "old", contrastAr: "قديم", noteAr: "التمييز الدقيق في المتجانسات" },
      { en: "read", ar: "يقرأ", contrastEn: "write", contrastAr: "يكتب", noteAr: "دور السياق في تحديد القراءة" },
    ],
  },

  // C2 (3)
  {
    id: "regional-dialect-awareness",
    level: "C2",
    categoryTagAr: "تنوع اللهجات",
    titleAr: "الفروق الصوتية الدقيقة بين اللهجات المعيارية والإقليمية",
    titleEn: "Standard vs Regional Accent Variations",
    summaryFn: (m) => `إدراك كيفية تغيّر نطق بعض الأصوات بين المناطق الجغرافية واللكنات الكبرى في ${m.nameAr}.`,
    explainFn: (m) => [
      `لا يتكلم جميع أهل اللغة الواحدة بلكنة مطابقة؛ فالاختلاف في نطق الراء أو بعض الصوائت بين العواصم والأقاليم ظاهرة طبيعية في ${m.nameAr}.`,
      `التعرف الواعي على هذه الفروق يجعلك مرناً تفهم كل المحاورين بلا ارتباك، مع الحفاظ على ثبات لهجتك المعيارية المختارة.`,
      `لاحظ تغيّر نبرة السؤال وطول الصائت عند السماع للكنة جديدة.`,
    ],
    wordsSrc: [
      { en: "hello", ar: "مرحباً", contrastEn: "goodbye", contrastAr: "وداعاً", noteAr: "الاختلاف اللحني بين المناطق" },
      { en: "beautiful", ar: "جميل", contrastEn: "wonderful", contrastAr: "رائع", noteAr: "دقة إشباع الحروف المركبة" },
    ],
  },
  {
    id: "rhetorical-pauses-cadence",
    level: "C2",
    categoryTagAr: "الإلقاء الخطابي",
    titleAr: "الوقفات التكتيكية وإيقاع الإلقاء الواثق",
    titleEn: "Rhetorical Pausing & Cadence",
    summaryFn: (m) => `متى تقف وقفة نصف ثانية قبل الكلمة الحاسمة وكيف توزّع تنفّسك في الخطاب الاحترافي بـ ${m.nameAr}.`,
    explainFn: (m) => [
      `السرعة المفرطة علامة توتر لا طلاقة! الخطيب الواثق في ${m.nameAr} يقسّم الجملة الطويلة لوحدات معنى واضحة بينها وقفات هوائية قصيرة.`,
      `الوقفة قبل الفكرة الأهم تعطي السامع فرصة لالتقاط المعنى وتؤكد حضورك اللغوي.`,
      `اقرأ كل مثال بنغمة هادئة متزنة وحافظ على تمام وضوح الكلمة الختامية.`,
    ],
    wordsSrc: [
      { en: "knowledge", ar: "معرفة", contrastEn: "wisdom", contrastAr: "حكمة", noteAr: "إلقاء المفاهيم المجردة بهيبة ووضوح" },
      { en: "success", ar: "نجاح", contrastEn: "patience", contrastAr: "صبر", noteAr: "إبراز الكلمة الختامية دون عجلة" },
    ],
  },
  {
    id: "native-prosody-polish",
    level: "C2",
    categoryTagAr: "الصقل النهائي",
    titleAr: "إزالة أثر اللغة الأم والوصول لإيقاع أهل اللغة",
    titleEn: "Native-Like Prosody & Flow Mastery",
    summaryFn: (m) => `التحكم الواعي في مرونة اللسان، حدة النبرة، ونعومة الانتقالات للوصول لأعلى درجة إتقان في ${m.nameAr}.`,
    explainFn: (m) => [
      `في المرحلة الأخيرة C2 لم تعد مشكلة النطق في الحروف بل في «الموسيقى الكلية»: نبرة البداية، انخفاض النهاية، ورقة السواكن المتجاورة في ${m.nameAr}.`,
      `ممارسة التظليل الصوتي (Shadowing) عبر تكرار جمل المقاطع الكرتونية والبودكاست مباشرة مع المتحدث تصقل هذه التفاصيل تلقائياً.`,
      `استمر بمراجعة الثنائيات الدقيقة في كل لغة لتظل أذنك ولسانك في أعلى جاهزية.`,
    ],
    wordsSrc: [
      { en: "language", ar: "لغة", contrastEn: "culture", contrastAr: "ثقافة", noteAr: "تتويج الدقة اللفظية في الكلمات المركبة" },
      { en: "experience", ar: "خبرة / تجربة", contrastEn: "future", contrastAr: "مستقبل", noteAr: "سلاسة المقاطع المتعددة" },
    ],
  },
];

function dedupeOptions(correct: string, distractors: string[]): { options: string[]; answerIndex: number } {
  const seen = new Set<string>();
  const cleanCorrect = correct.trim();
  seen.add(cleanCorrect.toLowerCase());
  const pool: string[] = [];
  for (const d of distractors) {
    const cd = d.trim();
    if (!cd || seen.has(cd.toLowerCase())) continue;
    seen.add(cd.toLowerCase());
    pool.push(cd);
    if (pool.length >= 2) break;
  }
  while (pool.length < 2) {
    pool.push(pool.length === 0 ? `${cleanCorrect} (صيغة غير مكتملة)` : `${cleanCorrect} (ترتيب غير قياسي)`);
  }
  // Deterministically place based on string hash
  let h = 0;
  for (let i = 0; i < cleanCorrect.length; i++) h = (h * 31 + cleanCorrect.charCodeAt(i)) | 0;
  const targetIdx = Math.abs(h) % 3;
  const out = [...pool];
  out.splice(targetIdx, 0, cleanCorrect);
  return { options: out.slice(0, 3), answerIndex: targetIdx };
}

function approximateIpa(word: string, meta: GrammarLanguageMeta): string {
  const clean = word.trim();
  if (!clean) return "/.../";
  if (meta.code === "en" || meta.code === "en-gb") {
    const map: Record<string, string> = {
      book: "/bʊk/",
      look: "/lʊk/",
      water: meta.code === "en-gb" ? "/ˈwɔːtə/" : "/ˈwɔːtər/",
      warm: "/wɔːrm/",
      pen: "/pen/",
      pin: "/pɪn/",
      sun: "/sʌn/",
      son: "/sʌn/",
      house: "/haʊs/",
      horse: "/hɔːrs/",
      day: "/deɪ/",
      night: "/naɪt/",
      friend: "/frend/",
      brother: "/ˈbrʌðər/",
      time: "/taɪm/",
      door: "/dɔːr/",
      morning: "/ˈmɔːrnɪŋ/",
      evening: "/ˈiːvnɪŋ/",
      "thank you": "/θæŋk juː/",
      please: "/pliːz/",
      school: "/skuːl/",
      city: "/ˈsɪti/",
      knife: "/naɪf/",
      light: "/laɪt/",
      chair: "/tʃer/",
      table: "/ˈteɪbəl/",
      bread: "/bred/",
      milk: "/mɪlk/",
      street: "/striːt/",
      train: "/treɪn/",
      green: "/ɡriːn/",
      blue: "/bluː/",
      mother: "/ˈmʌðər/",
      father: "/ˈfɑːðər/",
      hospital: "/ˈhɒspɪtəl/",
      university: "/ˌjuːnɪˈvɜːrsəti/",
      tomorrow: "/təˈmɒroʊ/",
      today: "/təˈdeɪ/",
      music: "/ˈmjuːzɪk/",
      voice: "/vɔɪs/",
      friends: "/frendz/",
      worked: "/wɜːrkt/",
      work: "/wɜːrk/",
      garden: "/ˈɡɑːrdən/",
      mountain: "/ˈmaʊntən/",
      heart: "/hɑːrt/",
      hand: "/hænd/",
      "good morning": "/ɡʊd ˈmɔːrnɪŋ/",
      "good night": "/ɡʊd naɪt/",
      "thank you very much": "/θæŋk juː ˈveri mʌtʃ/",
      "you are welcome": "/jʊr ˈwelkəm/",
      "cup of coffee": "/kʌp əv ˈkɒfi/",
      "glass of water": "/ɡlɑːs əv ˈwɔːtər/",
      "go to work": "/ɡoʊ tə wɜːrk/",
      "come back home": "/kʌm bæk hoʊm/",
      "Are you ready?": "/ɑːr juː ˈredi/",
      "I am ready.": "/aɪ æm ˈredi/",
      "Really?": "/ˈriːəli/",
      "only today": "/ˈoʊnli təˈdeɪ/",
      "every day": "/ˈevri deɪ/",
      "this book": "/ðɪs bʊk/",
      "that book": "/ðæt bʊk/",
      hard: "/hɑːrd/",
      write: "/raɪt/",
      right: "/raɪt/",
      "I do not know": "/aɪ duː nɒt noʊ/",
      "I understand": "/aɪ ˌʌndərˈstænd/",
      "see you soon": "/siː juː suːn/",
      "excuse me": "/ɪkˈskjuːz miː/",
      new: "/njuː/",
      old: "/oʊld/",
      read: "/riːd/",
      hello: "/həˈloʊ/",
      goodbye: "/ˌɡʊdˈbaɪ/",
      beautiful: "/ˈbjuːtɪfəl/",
      wonderful: "/ˈwʌndərfəl/",
      knowledge: "/ˈnɒlɪdʒ/",
      wisdom: "/ˈwɪzdəm/",
      success: "/səkˈses/",
      patience: "/ˈpeɪʃəns/",
      language: "/ˈlæŋɡwɪdʒ/",
      culture: "/ˈkʌltʃər/",
      experience: "/ɪkˈspɪriəns/",
      future: "/ˈfjuːtʃər/",
    };
    if (map[clean] || map[clean.toLowerCase()]) return map[clean] || map[clean.toLowerCase()];
  }
  return `/${clean.replace(/[?.!,]/g, "").slice(0, 26)}/`;
}

async function buildForLanguage(meta: GrammarLanguageMeta): Promise<{
  grammar: LanguageGrammarCurriculum;
  pronunciation: LanguagePronunciationCurriculum;
}> {
  const norm = normalizeTargetLang(meta.code);
  const profile = getProfile(meta);
  const verbsLab = NATIVE_FOREIGN_VERBS_LABS[norm] ?? NATIVE_FOREIGN_VERBS_LABS[meta.code];

  // Collect all unique English source sentences/words to translate
  const uniqueStrings: string[] = [];
  const pushStr = (s: string | undefined) => {
    if (!s) return;
    const t = s.trim();
    if (t && !uniqueStrings.includes(t)) uniqueStrings.push(t);
  };

  for (const t of ENGLISH_GRAMMAR_CURRICULUM_TEXTS) {
    pushStr(t.titleEn);
    for (const ex of t.examplesSrc) pushStr(ex.en);
  }
  for (const p of PRON_TOPICS) {
    pushStr(p.titleEn);
    for (const w of p.wordsSrc) {
      pushStr(w.en);
      pushStr(w.contrastEn);
    }
  }

  let trMap = new Map<string, { text: string; pron?: string }>();
  if (meta.code === "ar") {
    // Arabic target: map every English string directly to its authentic Arabic equivalent
    for (const t of ENGLISH_GRAMMAR_CURRICULUM_TEXTS) {
      trMap.set(t.titleEn, { text: t.titleAr, pron: t.titleAr });
      for (const ex of t.examplesSrc) trMap.set(ex.en, { text: ex.ar, pron: ex.ar });
    }
    for (const p of PRON_TOPICS) {
      trMap.set(p.titleEn, { text: p.titleAr, pron: p.titleAr });
      for (const w of p.wordsSrc) {
        trMap.set(w.en, { text: w.ar, pron: w.ar });
        if (w.contrastEn && w.contrastAr) trMap.set(w.contrastEn, { text: w.contrastAr, pron: w.contrastAr });
      }
    }
  } else if (meta.code === "en") {
    for (const s of uniqueStrings) trMap.set(s, { text: s, pron: "" });
  } else if (meta.code === "en-gb") {
    for (const s of uniqueStrings) {
      const converted = convertSentenceToBritish({ id: 0, text: s, meaning: "", pron: "", level: 0 }).text;
      trMap.set(s, { text: converted, pron: "" });
    }
  } else if (isTargetForeignLang(norm)) {
    trMap = await translateUniqueStrings(uniqueStrings, norm as SupportedForeignLang, {
      chunkSize: 35,
      concurrency: 4,
    });
  }

  const getT = (enSrc: string, arFallback?: string): { text: string; pron: string } => {
    const hit = trMap.get(enSrc.trim());
    const text = (hit?.text && hit.text.trim()) || (meta.code === "ar" && arFallback) || enSrc;
    const pron = hit?.pron?.trim() || "";
    return { text, pron };
  };

  // Build 42 complete Grammar rules
  const grammarRules: GrammarRule[] = ENGLISH_GRAMMAR_CURRICULUM_TEXTS.map((tpl, idx) => {
    const titleT = getT(tpl.titleEn, tpl.titleAr).text;

    const examples: GrammarExample[] = tpl.examplesSrc.map((ex) => {
      const tr = getT(ex.en, ex.ar);
      return {
        target: tr.text,
        ...(tr.pron && tr.pron !== tr.text ? { phonetic: tr.pron } : {}),
        ar: ex.ar,
        noteAr: ex.noteAr,
      };
    });

    // Enrich irregular verbs & tenses rules with authentic verbsLab data when available!
    if (tpl.id === "irregular-verbs-core" && verbsLab?.verbs?.length) {
      const extraVerbs = verbsLab.verbs.slice(0, 3);
      for (const vb of extraVerbs) {
        if (vb.example) {
          examples.push({
            target: vb.example,
            ar: `${vb.ar} (${vb.v1} ← ${vb.v2})`,
            noteAr: `تصريف فعل عالي التردد في ${meta.nameAr}`,
          });
        }
      }
    }

    const mistakes: GrammarMistake[] = tpl.mistakesSrc.map((mk, mIdx) => {
      const rightText = getT(mk.rightEn).text;
      let wrongText = mk.wrongMutator(rightText, meta.code);
      if (!wrongText || wrongText.trim() === rightText.trim()) {
        wrongText = `${rightText} (تركيبة خاطئة ${mIdx + 1})`;
      }
      return {
        wrong: wrongText,
        right: rightText,
        whyAr: mk.whyAr,
      };
    });

    // Construct clean table rows from authentic translated examples + lab verbs if applicable
    const tableRows: string[][] =
      tpl.id === "irregular-verbs-core" && verbsLab?.verbs?.length
        ? verbsLab.verbs.slice(0, 5).map((v) => [v.ar, `${v.v1} · ${v.v2} · ${v.v3}`, v.example])
        : examples.slice(0, 3).map((ex) => [ex.ar, ex.target, ex.noteAr || tpl.level]);

    const table: GrammarTable = {
      titleAr: tpl.tableTitleAr,
      headers: tpl.tableHeadersAr,
      rows: tableRows,
    };

    const quiz: GrammarQuizItem[] = tpl.quizTopics.map((qt, qIdx) => {
      const targetEx = examples[qIdx % examples.length];
      const otherExamples = examples.filter((_, ei) => ei !== (qIdx % examples.length)).map((e) => e.target);
      const mutDistractor = mistakes[qIdx % mistakes.length]?.wrong || `${targetEx.target} (خطأ)`;
      const { options, answerIndex } = dedupeOptions(targetEx.target, [
        mutDistractor,
        ...otherExamples,
        ...qt.wrongHints.map((h) => `${targetEx.target.split(" ")[0] || ""} [${h}]`.trim()),
      ]);
      return {
        promptAr: qt.promptAr,
        promptTarget: targetEx.ar,
        options,
        answerIndex,
        explanationAr: qt.explanationAr,
      };
    });

    return {
      id: `${meta.code}-${tpl.id}-${idx + 1}`,
      level: tpl.level,
      titleAr: tpl.titleAr,
      titleTarget: titleT,
      summaryAr: tpl.summaryFn(meta, profile),
      formulas: tpl.formulasFn(meta, profile),
      explanationAr: tpl.explainFn(meta, profile),
      table,
      examples,
      mistakes,
      quiz,
    };
  });

  // Build 22 complete Pronunciation & Phonology rules
  const pronRules: PronunciationRule[] = PRON_TOPICS.map((pt, idx) => {
    const titleT = getT(pt.titleEn, pt.titleAr).text;

    const soundCards: SoundCardItem[] = pt.wordsSrc.map((w, wIdx) => {
      const prim = getT(w.en, w.ar);
      const contr = w.contrastEn ? getT(w.contrastEn, w.contrastAr) : null;
      const sigSound = profile.pronKeySounds[(idx + wIdx) % profile.pronKeySounds.length];
      const ipaVal =
        meta.code === "en" || meta.code === "en-gb"
          ? approximateIpa(w.en, meta)
          : sigSound?.ipa || approximateIpa(prim.text, meta);
      const arabicApprox =
        prim.pron && prim.pron !== prim.text
          ? `${prim.pron}${sigSound?.arabicApprox ? ` · (${sigSound.arabicApprox})` : ""}`
          : sigSound?.arabicApprox || prim.text;

      return {
        grapheme: pt.id === "signature-language-sounds" && sigSound ? sigSound.grapheme : prim.text,
        ipa: ipaVal,
        arabicApprox,
        sampleWord: prim.text,
        sampleMeaningAr: w.ar,
        ...(contr ? { contrastWord: contr.text, contrastMeaningAr: w.contrastAr } : {}),
        noteAr: pt.id === "signature-language-sounds" && sigSound ? sigSound.noteAr : w.noteAr,
      };
    });

    const examples: GrammarExample[] = soundCards.map((sc) => ({
      target: sc.contrastWord ? `${sc.sampleWord} · ${sc.contrastWord}` : sc.sampleWord,
      phonetic: sc.arabicApprox,
      ar: sc.contrastMeaningAr ? `${sc.sampleMeaningAr} ↔ ${sc.contrastMeaningAr}` : sc.sampleMeaningAr,
      noteAr: sc.noteAr,
    }));

    const mistakes: GrammarMistake[] = [
      {
        wrong: `نطق «${soundCards[0]?.sampleWord}» بحركات زائدة أو خلط المخرج`,
        right: `${soundCards[0]?.sampleWord} (${soundCards[0]?.arabicApprox})`,
        whyAr: soundCards[0]?.noteAr || "ضبط الصائت ومخرج الساكن يزيل اللبس.",
      },
      ...(soundCards[1]
        ? [
            {
              wrong: `تساوي نطق «${soundCards[1].sampleWord}» مع «${soundCards[1].contrastWord || soundCards[0].sampleWord}»`,
              right: `${soundCards[1].sampleWord} ≠ ${soundCards[1].contrastWord || soundCards[0].sampleWord}`,
              whyAr: soundCards[1].noteAr || "الفرق الصوتي الدقيق ضروري للتمييز السمعي.",
            },
          ]
        : []),
    ];

    const quiz: GrammarQuizItem[] = soundCards.map((sc, sIdx) => {
      const promptWord = sc.sampleWord;
      const distractors = soundCards
        .filter((_, di) => di !== sIdx)
        .map((c) => c.sampleMeaningAr)
        .concat(sc.contrastMeaningAr ? [sc.contrastMeaningAr] : []);
      const { options, answerIndex } = dedupeOptions(sc.sampleMeaningAr, [
        ...distractors,
        "معنى مختلف غير مطابق للنطق",
      ]);
      return {
        promptAr: `استمع أو انظر إلى الكلمة «${promptWord}» وحدد معناها ونطقها الصحيح (${sc.arabicApprox}):`,
        promptTarget: promptWord,
        options,
        answerIndex,
        explanationAr: `الكلمة «${promptWord}» تعني «${sc.sampleMeaningAr}» ونطقها المقرّب (${sc.arabicApprox}).`,
      };
    });

    return {
      id: `${meta.code}-pron-${pt.id}-${idx + 1}`,
      level: pt.level,
      categoryTagAr: pt.categoryTagAr,
      titleAr: pt.titleAr,
      titleTarget: titleT,
      summaryAr: pt.summaryFn(meta, profile),
      formulas: [
        {
          labelAr: "التركيز الصوتي",
          pattern: `${pt.categoryTagAr} · ${soundCards.map((s) => s.sampleWord).join(" | ")}`,
        },
      ],
      explanationAr: pt.explainFn(meta, profile),
      soundCards,
      examples,
      mistakes,
      quiz,
    };
  });

  return {
    grammar: {
      lang: meta.code,
      nameAr: meta.nameAr,
      nativeName: meta.nativeName,
      flag: meta.flag,
      dir: meta.dir,
      overviewAr: `منهج متكامل من 42 قاعدة نحوية متدرجة (A1 إلى C2) لـ ${meta.nameAr} (${profile.familyAr}) تشمل الترتيب، التصريف، الأزمنة، وأساليب الطلاقة المتقدمة.`,
      rules: grammarRules,
    },
    pronunciation: {
      lang: meta.code,
      nameAr: meta.nameAr,
      nativeName: meta.nativeName,
      flag: meta.flag,
      dir: meta.dir,
      overviewAr: profile.pronOverviewAr,
      rules: pronRules,
    },
  };
}

async function main() {
  fs.mkdirSync(GRAMMAR_OUT_DIR, { recursive: true });
  fs.mkdirSync(PRON_OUT_DIR, { recursive: true });

  const onlyArg = process.argv.find((a) => a.startsWith("--only="));
  const onlySet = onlyArg
    ? new Set(onlyArg.slice("--only=".length).split(",").map((s) => s.trim()).filter(Boolean))
    : null;
  const targets = onlySet
    ? GRAMMAR_LANGUAGES.filter((m) => onlySet.has(m.code))
    : GRAMMAR_LANGUAGES;

  console.log(`Generating complete Grammar (42 rules) & Pronunciation (22 rules) curricula for ${targets.length} languages...`);

  const concurrency = onlySet ? 1 : 4;
  let cursor = 0;
  let okCount = 0;

  const worker = async () => {
    while (cursor < targets.length) {
      const idx = cursor++;
      const meta = targets[idx];
      const { grammar, pronunciation } = await buildForLanguage(meta);
      fs.writeFileSync(
        path.join(GRAMMAR_OUT_DIR, `${meta.code}.json`),
        JSON.stringify(grammar),
        "utf8",
      );
      fs.writeFileSync(
        path.join(PRON_OUT_DIR, `${meta.code}.json`),
        JSON.stringify(pronunciation),
        "utf8",
      );
      okCount += 1;
      console.log(`[${okCount}/${targets.length}] ${meta.code} (${meta.nameAr}) -> grammar:${grammar.rules.length}, pron:${pronunciation.rules.length}`);
    }
  };

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  console.log("All target languages generated successfully!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
