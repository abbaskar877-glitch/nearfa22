import type {
  AlphabetEntry,
  BeginnerWord,
  LevelZeroLesson,
  WordCategoryId,
  WordCategoryMeta,
} from "./levelZeroData";
import { buildLevelZeroCurriculum } from "./levelZeroFaJa";

type AlphaTuple = [
  string,
  string,
  string,
  string,
  string,
  Array<[string, string, string]>,
];

// ============================================================
// CHINESE (zh) — Pinyin Initials & Core Hanzi Building Blocks
// ============================================================
const ZH_ALPHA_SPECS: AlphaTuple[] = [
  ["b", "ب", "بو (b)", "ب غير مهموسة", "صوت الباء الخفيفة بدون نفخ هواء، مثل بداية «بابا».", [["爸爸", "أب", "بابا (Bàba)"], ["杯子", "كوب", "بيه دز (Bēizi)"], ["白", "أبيض", "باي (Bái)"], ["不", "لا", "بو (Bù)"]]],
  ["p", "پ", "پو (p)", "پ منفوخة (P)", "مثل حرف P الإنجليزي مع دفعة هواء قوية من الشفاه.", [["朋友", "صديق", "پنغ يو (Péngyou)"], ["苹果", "تفاحة", "پينغ غو (Píngguǒ)"], ["跑", "يركض", "پاو (Pǎo)"], ["便宜", "رخيص", "پيان يي (Piányi)"]]],
  ["m", "م", "مو (m)", "م واضحة", "يُلفظ تماماً مثل حرف الميم في العربية.", [["妈妈", "أم", "ماما (Māma)"], ["米饭", "أرز", "مي فان (Mǐfàn)"], ["门", "باب", "مِن (Mén)"], ["猫", "قطة", "ماو (Māo)"]]],
  ["f", "ف", "فو (f)", "ف واضحة", "يُلفظ مثل حرف الفاء العربية تماماً.", [["飞机", "طائرة", "فيه جي (Fēijī)"], ["房间", "غرفة", "فانغ جيان (Fángjiān)"], ["风", "رياح", "فنغ (Fēng)"], ["饭", "طعام / وجبة", "فان (Fàn)"]]],
  ["d", "د", "دو (d)", "د ناعمة", "دال خفيفة بدون نفخ هواء قوية.", [["大", "كبير", "دا (Dà)"], ["弟弟", "أخ أصغر", "دي دي (Dìdi)"], ["电话", "هاتف", "ديان هوا (Diànhuà)"], ["对不起", "أنا آسف", "دوي بو تشي (Duìbuqǐ)"]]],
  ["t", "ت", "تو (t)", "ت منفوخة", "تاء واضحة مع نفحة هواء خفيفة مثل T في Tea.", [["他", "هو", "تا (Tā)"], ["天气", "طقس", "تيان تشي (Tiānqì)"], ["头", "رأس", "تو (Tóu)"], ["听", "يستمع", "تينغ (Tīng)"]]],
  ["n", "ن", "نو (n)", "ن واضحة", "يُلفظ مثل النون العربية.", [["你好", "مرحباً", "ني هاو (Nǐ hǎo)"], ["牛奶", "حليب", "نيو ناي (Niúnǎi)"], ["女", "أنثى / بنت", "نيو (Nǚ)"], ["年", "سنة", "نيان (Nián)"]]],
  ["l", "ل", "لو (l)", "ل واضحة", "يُلفظ مثل اللام العربية تماماً.", [["老师", "معلم", "لاو شي (Lǎoshī)"], ["蓝", "أزرق", "لان (Lán)"], ["路", "طريق", "لو (Lù)"], ["冷", "بارد", "لنغ (Lěng)"]]],
  ["g", "غ/گ", "غو (g)", "غ / ج مصرية", "صوت قريب من الجيم المصرية غير المنفوخة.", [["哥哥", "أخ أكبر", "غو غو (Gēge)"], ["狗", "كلب", "غو (Gǒu)"], ["高", "عالٍ / طويل", "غاو (Gāo)"], ["工作", "عمل", "غونغ دزو (Gōngzuò)"]]],
  ["k", "ك", "كو (k)", "ك منفوخة", "كاف واضحة مع دفعة هواء خفيفة.", [["咖啡", "قهوة", "كا فيه (Kāfēi)"], ["看", "ينظر / يشاهد", "كان (Kàn)"], ["口", "فم", "كو (Kǒu)"], ["快乐", "سعيد", "كواي لو (Kuàilè)"]]],
  ["h", "هـ", "هو (h)", "هـ / خ خفيفة", "هاء تخرج من الحلق بأثر خفيف يشبه الخاء اللينة.", [["好", "جيد", "هاو (Hǎo)"], ["喝", "يشرب", "هو (Hē)"], ["红", "أحمر", "هونغ (Hóng)"], ["火车", "قطار", "هوو تشو (Huǒchē)"]]],
  ["j", "ج", "جي (j)", "ج ناعمة", "جيم ناعمة مرققة تلتصق بحرف i أو ü.", [["家", "بيت / عائلة", "جيا (Jiā)"], ["姐姐", "أخت كبرى", "جيه جيه (Jiějie)"], ["今天", "اليوم", "جين تيان (Jīntiān)"], ["见", "يرى / يقابل", "جيان (Jiàn)"]]],
  ["q", "تش", "تشي (q)", "تش مرققة", "ملاحظة هامة: الحرف q في البينين يُلفظ «تش» خفيفة وليس كاف!", [["请", "من فضلك", "تشينغ (Qǐng)"], ["去", "يذهب", "تشو (Qù)"], ["钱", "مال / نقود", "تشيان (Qián)"], ["七", "سبعة (7)", "تشي (Qī)"]]],
  ["x", "ش", "شي (x)", "ش ناعمة", "شين رقيقة بمقدمة اللسان مع كسرة خفيفة.", [["谢谢", "شكراً", "شيه شيه (Xièxie)"], ["小", "صغير", "شياو (Xiǎo)"], ["喜欢", "يحب / يفضل", "شي هوان (Xǐhuan)"], ["学校", "مدرسة", "شويه شياو (Xuéxiào)"]]],
  ["zh", "ج مفخمة", "جِه (zh)", "ج بلف اللسان", "جيم تخرج بطرف اللسان مرفوعاً للأعلى قليلاً.", [["中国", "الصين", "جونغ غوو (Zhōngguó)"], ["这", "هذا", "جو (Zhè)"], ["知道", "يعرف", "جي داو (Zhīdào)"], ["桌子", "طاولة", "جوو دز (Zhuōzi)"]]],
  ["ch", "تش", "تشِه (ch)", "تش مفخمة", "مثل Ch في Chair مع نفحة هواء ورفع طرف اللسان.", [["茶", "شاي", "تشا (Chá)"], ["吃", "يأكل", "تشي (Chī)"], ["车", "سيارة", "تشو (Chē)"], ["窗户", "نافذة", "تشوانغ هو (Chuānghù)"]]],
  ["sh", "ش", "شِه (sh)", "ش مفخمة", "شين مفخمة مع رفع طرف اللسان قليلاً.", [["水", "ماء", "شوي (Shuǐ)"], ["书", "كتاب", "شو (Shū)"], ["手", "يد", "شو (Shǒu)"], ["谁", "مَن؟", "شوي (Shéi)"]]],
  ["r", "ر/ژ", "رِه (r)", "ر ناعمة", "صوت بين الراء الإنجليزية والـ ژ، بدون تكرير اللسان.", [["人", "إنسان / شخص", "رن (Rén)"], ["热", "حار", "رو (Rè)"], ["日", "شمس / يوم", "ري (Rì)"], ["认识", "يتعرّف على", "رن شي (Rènshi)"]]],
  ["z", "دز", "دزِه (z)", "د+ز سريعة", "تجمع دالاً خفيفة مع زاي في ضربة واحدة.", [["再见", "وداعاً", "دزاي جيان (Zàijiàn)"], ["早", "صباح / مبكراً", "دزاو (Zǎo)"], ["在", "في / يوجد", "دزاي (Zài)"], ["走", "يمشي", "دزو (Zǒu)"]]],
  ["c", "تس", "تسِه (c)", "ت+س منفوخة", "ملاحظة: c في البينين تُلفظ دائماً «تس» وليس «س» أو «ك»!", [["菜", "طعام / خضار", "تساي (Cài)"], ["草", "عشب", "تساو (Cǎo)"], ["从", "مِن", "تسونغ (Cóng)"], ["次", "مرة", "تسي (Cì)"]]],
  ["s", "س", "سِه (s)", "س واضحة", "سين عربية صافية.", [["三", "ثلاثة (3)", "سان (Sān)"], ["四", "أربعة (4)", "سي (Sì)"], ["色", "لون", "سو (Sè)"], ["送", "يُهدي / يوصل", "سونغ (Sòng)"]]],
  ["y", "ي", "يي (y)", "ي واضحة", "شبه حركة الياء، مثل Y في Yes.", [["医生", "طبيب", "يي شنغ (Yīshēng)"], ["一", "واحد (1)", "يي (Yī)"], ["眼睛", "عين", "يان جينغ (Yǎnjing)"], ["右", "يمين", "يو (Yòu)"]]],
  ["w", "و", "وو (w)", "و واضحة", "شبه حركة الواو، مثل W في Water.", [["我", "أنا", "وو (Wǒ)"], ["为什么", "لماذا؟", "ويه شن مو (Wèishénme)"], ["问", "يسأل", "ون (Wèn)"], ["晚上", "مساء", "وان شانغ (Wǎnshang)"]]],
  ["ā á ǎ à", "النغمات", "الأربع نغمات", "تغيير المعنى", "الصينية تعتمد على 4 نغمات صوتية: عالية مستوية (ā)، صاعدة (á)، هابطة صاعدة (ǎ)، هابطة حادة (à).", [["妈", "أم (نغمة 1)", "ما (Mā)"], ["麻", "قنّب / خدر (نغمة 2)", "ما (Má)"], ["马", "حصان (نغمة 3)", "ما (Mǎ)"], ["骂", "يوبّخ (نغمة 4)", "ما (Mà)"]]],
];

export const ZH_ALPHABET_BOARD: AlphabetEntry[] = ZH_ALPHA_SPECS.map(
  ([upper, lower, nameAr, soundAr, tipAr, words]) => ({
    upper,
    lower,
    nameAr,
    soundAr,
    tipAr,
    words: words.map(([en, ar, phonetic]) => ({ en, ar, phonetic })),
  }),
);

// ============================================================
// KOREAN (ko) — Complete Hangul Consonants & Basic Vowels
// ============================================================
const KO_ALPHA_SPECS: AlphaTuple[] = [
  ["ㄱ", "가", "غِيوك (Giyeok)", "غ / ك", "أول حرف ساكن؛ يُلفظ غالباً كالجيم المصرية (G) أو كافاً خفيفة في نهاية المقطع.", [["가족", "عائلة", "غاجوك (Gajok)"], ["가다", "يذهب", "غادا (Gada)"], ["고양이", "قطة", "غويانغ إي (Goyangi)"], ["감사합니다", "شكراً", "كامساهمنيدا (Gamsahamnida)"]]],
  ["ㄴ", "나", "نِيون (Nieun)", "ن", "يُلفظ مثل حرف النون العربية بوضوح.", [["나", "أنا", "نا (Na)"], ["나무", "شجرة", "نامو (Namu)"], ["누나", "أخت كبرى (للذكر)", "نونا (Nuna)"], ["내일", "غداً", "نِيل (Naeil)"]]],
  ["ㄷ", "다", "دِيغوت (Digeut)", "د / ت", "يُلفظ دالاً ناعمة في البداية وتاء خفيفة عند التوقف.", [["다리", "ساق / جسر", "داري (Dari)"], ["도시", "مدينة", "دوشي (Doshi)"], ["돈", "مال / نقود", "دون (Don)"], ["듣다", "يستمع", "دوتّا (Deutda)"]]],
  ["ㄹ", "라", "رِيول (Rieul)", "ر / ل", "بين حرفَي الراء واللام بين الحروف الصوتية، ومثل اللام في آخر المقطع.", [["라면", "نودلز راميون", "راميون (Ramyeon)"], ["러시아", "روسيا", "روشيا (Reosia)"], ["리본", "شريط", "ريبون (Ribon)"], ["사랑", "حب", "سارانغ (Sarang)"]]],
  ["ㅁ", "마", "مِيوم (Mieum)", "م", "مربع بسيط يُلفظ مثل الميم العربية تماماً.", [["마음", "قلب / خاطر", "ماؤوم (Maeum)"], ["물", "ماء", "مول (Mul)"], ["머리", "رأس / شعر", "موري (Meori)"], ["문", "باب", "مون (Mun)"]]],
  ["ㅂ", "바", "بِيوب (Bieup)", "ب / پ", "يُلفظ باءً ناعمة قريبة من B/P.", [["바다", "بحر", "بادا (Bada)"], ["밥", "أرز / وجبة", "باب (Bap)"], ["병원", "مستشفى", "بيونغ وون (Byeongwon)"], ["빵", "خبز", "پانغ (Ppang)"]]],
  ["ㅅ", "사", "شِيوت (Siot)", "س / ش", "يُلفظ «س» مع معظم الحروف و«ش» قبل حرف إِي (ㅣ).", [["사람", "شخص", "سارام (Saram)"], ["사과", "تفاحة", "ساغوا (Sagwa)"], ["시간", "وقت / ساعة", "شيغان (Sigan)"], ["손", "يد", "سون (Son)"]]],
  ["ㅇ", "아", "إِيونغ (Ieung)", "صامت / نغ", "في بداية المقطع يكون صامتاً لحمل حرف العلة، وفي آخر المقطع يُلفظ «نغ».", [["아침", "صباح", "آتشيم (Achim)"], ["어머니", "أم", "أوموني (Eomeoni)"], ["이름", "اسم", "إيروم (Ireum)"], ["안녕하세요", "مرحباً", "أنيونغهاسيو (Annyeonghaseyo)"]]],
  ["ㅈ", "자", "جِيوت (Jieut)", "ج", "يُلفظ مثل الجيم العربية المعطشة.", [["집", "بيت / منزل", "جيب (Jip)"], ["자동차", "سيارة", "جادونغتشا (Jadongcha)"], ["자다", "ينام", "جادا (Jada)"], ["지금", "الآن", "جيغوم (Jigeum)"]]],
  ["ㅊ", "차", "تشِيوت (Chieut)", "تش (Ch)", "جيم مع نفحة هواء واضحة تشبه Ch في Chair.", [["차", "شاي / سيارة", "تشا (Cha)"], ["친구", "صديق", "تشينغو (Chingu)"], ["책", "كتاب", "تشيك (Chaek)"], ["창문", "نافذة", "تشانغ مون (Changmun)"]]],
  ["ㅋ", "카", "كِيوك (Kieuk)", "ك منفوخة", "حرف كاف قوي مصحوب بنفس واضح.", [["커피", "قهوة", "كوپي (Keopi)"], ["코", "أنف", "كو (Ko)"], ["카메라", "كاميرا", "كاميرا (Kamera)"], ["크다", "كبير", "كودا (Keuda)"]]],
  ["ㅌ", "타", "تِيغوت (Tieut)", "ت منفوخة", "حرف تاء قوي مع نفحة هواء.", [["토마토", "طماطم", "توماتو (Tomato)"], ["타다", "يركب", "تادا (Tada)"], ["태양", "شمس", "تيه يانغ (Taeyang)"], ["테이블", "طاولة", "تيه إيبول (Teibeul)"]]],
  ["ㅍ", "파", "پِيوب (Pieup)", "پ (P)", "يُلفظ مثل حرف P الإنجليزي بقوة واضحة.", [["파란색", "أزرق", "پاران سيك (Paransaek)"], ["편지", "رسالة", "پيونجي (Pyeonji)"], ["포도", "عنب", "پودو (Podo)"], ["피곤하다", "متعب", "پيغونهادا (Pigonhada)"]]],
  ["ㅎ", "하", "هِيوت (Hieut)", "هـ", "يُلفظ مثل الهاء العربية الخالصة.", [["하늘", "سماء", "هانول (Haneul)"], ["학교", "مدرسة", "هاكّيو (Hakgyo)"], ["한국", "كوريا", "هانغوك (Hanguk)"], ["행복", "سعادة", "هينغبوك (Haengbok)"]]],
  ["ㅏ", "아", "آ (A)", "آ صافية", "خط عمودي مع شرطة لليمين؛ يُلفظ «آ» مفتوحة.", [["아기", "طفل رضيع", "آغي (Agi)"], ["아버지", "أب", "آبوجي (Abeoji)"], ["아니요", "لا", "آنيو (Aniyo)"], ["아이스크림", "آيس كريم", "آيسوكوريم"]]],
  ["ㅑ", "야", "يا (Ya)", "يا", "شرطتان لليمين تضيفان صوت «ي» قبل «آ».", [["야채", "خضروات", "ياتشيه (Yachae)"], ["약속", "وعد / موعد", "ياكسوك (Yaksok)"], ["야구", "بيسبول", "ياغو (Yagu)"], ["이야기", "قصة / حديث", "إياغي (Iyagi)"]]],
  ["ㅓ", "어", "أو مفتوحة (Eo)", "أو خفيفة", "شرطة لليسار؛ يُنطق بفم مفتوح قليلاً بين الألف والواو.", [["어제", "أمس", "أوجيه (Eoje)"], ["어디", "أين؟", "أودي (Eodi)"], ["언니", "أخت كبرى (للأنثى)", "أوني (Eonni)"], ["어렵다", "صعب", "أوريوبتا (Eoryeopda)"]]],
  ["ㅕ", "여", "يو (Yeo)", "ي+أو", "يضيف صوت ي قبل «أو» المفتوحة.", [["여름", "صيف", "يوروم (Yeoreum)"], ["여기", "هنا", "يوغي (Yeogi)"], ["여자", "امرأة / بنت", "يوجا (Yeoja)"], ["여행", "سفر", "يوهينغ (Yeohaeng)"]]],
  ["ㅗ", "오", "أو مضمومة (O)", "أو", "شرطة قصيرة للأعلى؛ تُنطق بشفاه مستديرة مثل Oh.", [["오늘", "اليوم", "أونول (Oneul)"], ["오전", "صباحاً", "أوجون (Ojeon)"], ["오른쪽", "يمين", "أورونجّوك (Oreunjjok)"], ["오다", "يأتي", "أودا (Oda)"]]],
  ["ㅛ", "요", "يو (Yo)", "يو مضمومة", "يُلفظ «يو» بشفاه مستديرة، ويكثر في نهايات الاحترام (요).", [["요리", "طبخ", "يوري (Yori)"], ["요일", "يوم في الأسبوع", "يويل (Yoil)"], ["교실", "فصل دراسي", "غيوشيل (Gyosil)"], ["표", "تذكرة", "پيو (Pyo)"]]],
  ["ㅜ", "우", "أو طويلة (U)", "أو مثل Too", "شرطة قصيرة للأسفل؛ يُلفظ كمد الواو في «توت».", [["우유", "حليب", "أويو (Uyu)"], ["우산", "مظلة", "أوسان (Usan)"], ["우리", "نحن", "أوري (Uri)"], ["운동", "رياضة", "أوندونغ (Undong)"]]],
  ["ㅠ", "유", "يو (Yu)", "يو مثل You", "شرطتان للأسفل؛ يُلفظ «يو» مثل كلمة You.", [["유리", "زجاج", "يوري (Yuri)"], ["뉴스", "أخبار", "نيوسو (Nyuseu)"], ["휴가", "إجازة", "هيوغا (Hyuga)"], ["우유", "حليب", "أويو (Uyu)"]]],
  ["ㅡ", "으", "أو مستوية (Eu)", "أو بابتسامة", "خط أفقي بسيط؛ يُنطق بشد الشفتين أفقياً كالابتسامة الخفيفة.", [["음식", "طعام", "أومشيك (Eumsik)"], ["음악", "موسيقى", "أوماك (Eumak)"], ["이름", "اسم", "إيروم (Ireum)"], ["크다", "كبير", "كودا (Keuda)"]]],
  ["ㅣ", "이", "إي (I)", "إي صافية", "خط عمودي بسيط؛ يُلفظ مثل الياء في «في».", [["이", "هذا / اثنان", "إي (I)"], ["일", "عمل / يوم / واحد", "إيل (Il)"], ["이름", "اسم", "إيروم (Ireum)"], ["미소", "ابتسامة", "ميسو (Miso)"]]],
];

export const KO_ALPHABET_BOARD: AlphabetEntry[] = KO_ALPHA_SPECS.map(
  ([upper, lower, nameAr, soundAr, tipAr, words]) => ({
    upper,
    lower,
    nameAr,
    soundAr,
    tipAr,
    words: words.map(([en, ar, phonetic]) => ({ en, ar, phonetic })),
  }),
);

// ============================================================
// FRENCH (fr) — Full 26-Letter French Alphabet A–Z
// ============================================================
const FR_ALPHA_SPECS: AlphaTuple[] = [
  ["A", "a", "آ (A)", "آ واضحة", "الحرف الأول في الفرنسية؛ يُلفظ «آ» صافية منفتحة.", [["Ami", "صديق", "آمي"], ["Arbre", "شجرة", "آغبغ"], ["Avion", "طائرة", "آڤيون"], ["Avec", "مَع", "آڤِك"]]],
  ["B", "b", "بيه (Bé)", "ب", "يُلفظ مثل الباء العربية تماماً.", [["Bonjour", "مرحباً", "بونجور"], ["Beau", "جميل", "بو"], ["Blanc", "أبيض", "بلون"], ["Boire", "يشرب", "بواغ"]]],
  ["C", "c", "سيه (Cé)", "س / ك", "يُلفظ «س» قبل e و i و y، و«ك» مع باقي الحروف؛ وإذا تحته علامة (ç) يُلفظ دائماً «س».", [["Café", "قهوة", "كافيه"], ["Ciel", "سماء", "سييل"], ["Chat", "قطة", "شا"], ["Ça va", "الحال بخير", "سا ڤا"]]],
  ["D", "d", "ديه (Dé)", "د", "دال رقيقة، وغالباً لا تُلفظ في نهاية الكلمة إلا عند الوصل.", [["Demain", "غداً", "دومان"], ["Dire", "يقول", "ديغ"], ["Doux", "لطيف / حلو", "دو"], ["Deux", "اثنان (2)", "دو"]]],
  ["E", "e", "أو خفيفة (E)", "إي / إيه / صامتة", "في آخر الكلمة يكون صامتاً، ومع علامة (é) يُلفظ «إيه» ومع (è) يُلفظ «إه» مفتوحة.", [["École", "مدرسة", "إيكول"], ["Eau", "ماء", "أو"], ["Enfant", "طفل", "آنفون"], ["Écrire", "يكتب", "إيكغيغ"]]],
  ["F", "f", "إف (Ef)", "ف", "يُلفظ مثل الفاء العربية تماماً.", [["Famille", "عائلة", "فاميي"], ["Fleur", "زهرة", "فلور"], ["Frère", "أخ", "فغيغ"], ["Froid", "بارد", "فغوا"]]],
  ["G", "g", "جيه (Gé)", "ج / غ", "يُلفظ مثل «ج» شامي ناعمة قبل e و i و y، ومثل «غ / گ» مع باقي الحروف.", [["Grand", "كبير", "غغون"], ["Garçon", "ولد", "غاغسون"], ["Gare", "محطة قطار", "غاغ"], ["Gens", "ناس", "جون"]]],
  ["H", "h", "آش (Hache)", "صامت دائماً", "قاعدة ذهبية في الفرنسية: حرف H صامت لا يُنطق أبداً في أي كلمة!", [["Heure", "ساعة / وقت", "أور"], ["Homme", "رجل", "أوم"], ["Hôpital", "مستشفى", "أوبيتال"], ["Histoire", "قصة / تاريخ", "إيستواغ"]]],
  ["I", "i", "إي (I)", "إي", "يُلفظ ككسرة صافية واضحة.", [["Ici", "هنا", "إيسي"], ["Idée", "فكرة", "إيديه"], ["Île", "جزيرة", "إيل"], ["Image", "صورة", "إيماج"]]],
  ["J", "j", "جي (Ji)", "ج ناعمة (ژ)", "يُلفظ كالجيم الشامية الناعمة (ژ) دائماً.", [["Jour", "يوم", "جور"], ["Jardin", "حديقة", "جاغدان"], ["Je", "أنا", "جو"], ["Jouer", "يلعب", "جويه"]]],
  ["K", "k", "كا (Ka)", "ك", "يُلفظ مثل الكاف العربية في الكلمات الدخيلة.", [["Kilo", "كيلو", "كيلو"], ["Kilomètre", "كيلومتر", "كيلوميتغ"], ["Kiwi", "كيوي", "كيوي"], ["Kayak", "زورق", "كاياك"]]],
  ["L", "l", "إل (El)", "ل", "لام مرققة واضحة.", [["Livre", "كتاب", "ليڤغ"], ["Lune", "قمر", "لون"], ["Lumière", "ضوء", "لوميير"], ["Lire", "يقرأ", "ليغ"]]],
  ["M", "m", "إم (Em)", "م", "ميم واضحة، وتنغّم الحرف الصوتي الذي قبلها أحياناً.", [["Maison", "بيت / منزل", "ميزون"], ["Mère", "أم", "ميغ"], ["Merci", "شكراً", "ميغسي"], ["Matin", "صباح", "ماتان"]]],
  ["N", "n", "إن (En)", "ن", "نون واضحة، وتصنع الصوت الأنفي مع حروف العلة (on / an / in).", [["Nuit", "ليل", "نوي"], ["Nom", "اسم", "نون"], ["Neige", "ثلج", "نيج"], ["Non", "لا", "نون"]]],
  ["O", "o", "أو (O)", "أو", "حرف علة مستدير؛ ومع u (ou) يُلفظ «أو» طويلة ممدودة.", [["Oui", "نعم", "وي"], ["Oiseau", "طائر", "وازو"], ["Ouvrir", "يفتح", "أوڤغيغ"], ["Orange", "برتقالي", "أوغانج"]]],
  ["P", "p", "پيه (Pé)", "پ (P)", "باء ثقيلة منفوخة؛ ومع h (ph) يُلفظ «ف».", [["Pain", "خبز", "پان"], ["Père", "أب", "پيغ"], ["Petit", "صغير", "پوتي"], ["Parler", "يتكلم", "پاغليه"]]],
  ["Q", "q", "كيو (Ku)", "ك", "يأتي دائماً متبوعاً بـ u (qu) ويُلفظ «ك» خالصة بدون واو.", [["Quoi", "ماذا؟", "كوا"], ["Qui", "مَن؟", "كي"], ["Quand", "متى؟", "كون"], ["Quatre", "أربعة (4)", "كاتغ"]]],
  ["R", "r", "إيغ (Er)", "غ خفيفة", "الراء الفرنسية المميزة تخرج من الحلق قريبة جداً من «غ» الخفيفة.", [["Rouge", "أحمر", "غوج"], ["Rue", "شارع", "غو"], ["Rêve", "حلم", "غيف"], ["Rire", "يضحك", "غيغ"]]],
  ["S", "s", "إس (Es)", "س / ز", "يُلفظ «س»، وإذا وقع بين حرفي علة يصبح «ز»؛ وفي نهاية الكلمة غالباً صامت.", [["Salut", "أهلاً", "سالو"], ["Soleil", "شمس", "سوليّ"], ["Sœur", "أخت", "سور"], ["Soir", "مساء", "سواغ"]]],
  ["T", "t", "تيه (Té)", "ت", "تاء واضحة، وغالباً لا تُنطق في آخر الكلمة.", [["Table", "طاولة", "تابل"], ["Temps", "وقت / طقس", "تون"], ["Thé", "شاي", "تيه"], ["Train", "قطار", "تغان"]]],
  ["U", "u", "أُو مضمومة (U)", "يو مزمومة", "صوت فرنسي مميز: قل «إي» وأنت تضم شفتيك كأنك تقول «أو»!", [["Un", "واحد (1)", "أن"], ["Université", "جامعة", "أونيڤيغسيتيه"], ["Usine", "مصنع", "أوزين"], ["Utile", "مفيد", "أوتيل"]]],
  ["V", "v", "ڤيه (Vé)", "ڤ (V)", "يُلفظ «ڤ» بالشفة السفلى مع الأسنان العليا.", [["Vie", "حياة", "ڤي"], ["Ville", "مدينة", "ڤيل"], ["Vert", "أخضر", "ڤيغ"], ["Venir", "يأتي", "ڤونيغ"]]],
  ["W", "w", "دوبل ڤيه", "و / ڤ", "حرف قليل الاستخدام؛ يُنطق «و» أو «ڤ» حسب أصل الكلمة.", [["Week-end", "عطلة نهاية الأسبوع", "ويكند"], ["Wagon", "عربة قطار", "ڤاغون"], ["Web", "الويب", "ويب"], ["Wi-Fi", "واي فاي", "واي فاي"]]],
  ["X", "x", "إكس (Ixe)", "كس / غز", "يُلفظ «كس» أو «غز»، ويصمت في نهاية الجمع.", [["Exemple", "مثال", "إكزومبل"], ["Taxi", "تاكسي", "تاكسي"], ["Six", "ستة (6)", "سيس"], ["Dix", "عشرة (10)", "ديس"]]],
  ["Y", "y", "إيغغيك (I grec)", "ي / إي", "يُلفظ مثل «إي» أو الياء الخفيفة.", [["Yeux", "عيون", "يو"], ["Yaourt", "زبادي", "ياؤوغت"], ["Voyage", "سفر / رحلة", "ڤواياج"], ["Stylos", "أقلام", "ستيلو"]]],
  ["Z", "z", "زيد (Zède)", "ز", "زاي صافية واضحة في البداية، وصامتة في نهاية الأفعال مثل avez.", [["Zéro", "صفر (0)", "زيرو"], ["Zoo", "حديقة حيوان", "زو"], ["Zone", "منطقة", "زون"], ["Douze", "اثنا عشر (12)", "دوز"]]],
];

export const FR_ALPHABET_BOARD: AlphabetEntry[] = FR_ALPHA_SPECS.map(
  ([upper, lower, nameAr, soundAr, tipAr, words]) => ({
    upper,
    lower,
    nameAr,
    soundAr,
    tipAr,
    words: words.map(([en, ar, phonetic]) => ({ en, ar, phonetic })),
  }),
);

type BankEntrySpec = {
  id: string;
  category: WordCategoryId;
  groupAr: string;
  digit?: string;
  spelling?: string;
  en: string;
  ar: string;
  phonetic: string;
  replyEn?: string;
  replyAr?: string;
  exampleEn?: string;
  exampleAr?: string;
};

const bw = (s: BankEntrySpec): BeginnerWord => s;

// ============================================================
// CHINESE BEGINNER WORD BANK
// ============================================================
export const ZH_BEGINNER_WORD_BANK: BeginnerWord[] = [
  bw({ id: "zh-gr-1", category: "greetings", groupAr: "الترحيب اليومي", en: "你好", ar: "مرحباً / أهلاً", phonetic: "ني هاو (Nǐ hǎo)", replyEn: "你好！你好吗？", replyAr: "مرحباً! كيف حالك؟" }),
  bw({ id: "zh-gr-2", category: "greetings", groupAr: "الترحيب اليومي", en: "早上好", ar: "صباح الخير", phonetic: "دزاو شانغ هاو (Zǎoshang hǎo)" }),
  bw({ id: "zh-gr-3", category: "greetings", groupAr: "الترحيب اليومي", en: "晚上好", ar: "مساء الخير", phonetic: "وان شانغ هاو (Wǎnshang hǎo)" }),
  bw({ id: "zh-gr-4", category: "greetings", groupAr: "الترحيب اليومي", en: "晚安", ar: "تصبح على خير", phonetic: "وان آن (Wǎn'ān)" }),
  bw({ id: "zh-gr-5", category: "greetings", groupAr: "السؤال عن الحال", en: "你好吗？", ar: "كيف حالك؟", phonetic: "ني هاو ما؟ (Nǐ hǎo ma?)", replyEn: "我很好，谢谢。", replyAr: "أنا بخير، شكراً." }),
  bw({ id: "zh-gr-6", category: "greetings", groupAr: "السؤال عن الحال", en: "我很好", ar: "أنا بخير", phonetic: "وو هن هاو (Wǒ hěn hǎo)" }),
  bw({ id: "zh-gr-7", category: "greetings", groupAr: "الشكر والاعتذار", en: "谢谢", ar: "شكراً", phonetic: "شيه شيه (Xièxie)", replyEn: "不客气", replyAr: "عفواً" }),
  bw({ id: "zh-gr-8", category: "greetings", groupAr: "الشكر والاعتذار", en: "不客气", ar: "عفواً / على الرحب", phonetic: "بو كو تشي (Bú kèqi)" }),
  bw({ id: "zh-gr-9", category: "greetings", groupAr: "الشكر والاعتذار", en: "对不起", ar: "أنا آسف", phonetic: "دوي بو تشي (Duìbuqǐ)" }),
  bw({ id: "zh-gr-10", category: "greetings", groupAr: "الشكر والاعتذار", en: "请", ar: "من فضلك", phonetic: "تشينغ (Qǐng)" }),
  bw({ id: "zh-gr-11", category: "greetings", groupAr: "أساسيات", en: "是", ar: "نعم / صحيح", phonetic: "شي (Shì)" }),
  bw({ id: "zh-gr-12", category: "greetings", groupAr: "أساسيات", en: "不是", ar: "لا / ليس", phonetic: "بو شي (Bú shì)" }),
  bw({ id: "zh-gr-13", category: "greetings", groupAr: "الوداع", en: "再见", ar: "وداعاً / مع السلامة", phonetic: "دزاي جيان (Zàijiàn)" }),

  bw({ id: "zh-ph-1", category: "phrases", groupAr: "جمل يومية", en: "我在学中文", ar: "أنا أتعلم اللغة الصينية", phonetic: "وو دزاي شويه جونغ ون (Wǒ zài xué Zhōngwén)" }),
  bw({ id: "zh-ph-2", category: "phrases", groupAr: "جمل يومية", en: "我不明白", ar: "لا أفهم", phonetic: "وو بو مينغ باي (Wǒ bù míngbai)" }),
  bw({ id: "zh-ph-3", category: "phrases", groupAr: "جمل يومية", en: "请再说一遍", ar: "من فضلك أعد القول", phonetic: "تشينغ دزاي شوو يي بيان" }),
  bw({ id: "zh-ph-4", category: "phrases", groupAr: "المساعدة", en: "你可以帮我吗？", ar: "هل يمكنك مساعدتي؟", phonetic: "ني كو يي بانغ وو ما؟" }),
  bw({ id: "zh-ph-5", category: "phrases", groupAr: "السوق والمطعم", en: "这个多少钱？", ar: "بكم هذا؟", phonetic: "جو غو دوو شاو تشيان؟" }),
  bw({ id: "zh-ph-6", category: "phrases", groupAr: "السوق والمطعم", en: "请给我一杯水", ar: "كوب ماء من فضلك", phonetic: "تشينغ غيه وو يي بيه شوي" }),
  bw({ id: "zh-ph-7", category: "phrases", groupAr: "الاتجاهات", en: "火车站在哪里？", ar: "أين محطة القطار؟", phonetic: "هوو تشو جان دزاي نا لي؟" }),

  bw({ id: "zh-q-1", category: "questions", groupAr: "الاستفهام", en: "什么？", ar: "ماذا؟", phonetic: "شن مو؟ (Shénme)" }),
  bw({ id: "zh-q-2", category: "questions", groupAr: "الاستفهام", en: "哪里？", ar: "أين؟", phonetic: "نا لي؟ (Nǎlǐ)" }),
  bw({ id: "zh-q-3", category: "questions", groupAr: "الاستفهام", en: "什么时候？", ar: "متى؟", phonetic: "شن مو شي هو؟ (Shénme shíhou)" }),
  bw({ id: "zh-q-4", category: "questions", groupAr: "الاستفهام", en: "谁？", ar: "مَن؟", phonetic: "شوي؟ (Shéi)" }),
  bw({ id: "zh-q-5", category: "questions", groupAr: "الاستفهام", en: "为什么？", ar: "لماذا؟", phonetic: "ويه شن مو؟ (Wèishénme)" }),
  bw({ id: "zh-q-6", category: "questions", groupAr: "الاستفهام", en: "多少？", ar: "كم؟", phonetic: "دوو شاو؟ (Duōshao)" }),

  bw({ id: "zh-v-1", category: "verbs", groupAr: "أفعال أساسية", en: "去", ar: "يذهب", phonetic: "تشو (Qù)" }),
  bw({ id: "zh-v-2", category: "verbs", groupAr: "أفعال أساسية", en: "来", ar: "يأتي", phonetic: "لاي (Lái)" }),
  bw({ id: "zh-v-3", category: "verbs", groupAr: "أفعال أساسية", en: "吃", ar: "يأكل", phonetic: "تشي (Chī)" }),
  bw({ id: "zh-v-4", category: "verbs", groupAr: "أفعال أساسية", en: "喝", ar: "يشرب", phonetic: "هو (Hē)" }),
  bw({ id: "zh-v-5", category: "verbs", groupAr: "أفعال أساسية", en: "看 / 读", ar: "يقرأ / يشاهد", phonetic: "كان / دو (Kàn / Dú)" }),
  bw({ id: "zh-v-6", category: "verbs", groupAr: "أفعال أساسية", en: "写", ar: "يكتب", phonetic: "شيه (Xiě)" }),
  bw({ id: "zh-v-7", category: "verbs", groupAr: "أفعال أساسية", en: "说", ar: "يتحدث", phonetic: "شوو (Shuō)" }),
  bw({ id: "zh-v-8", category: "verbs", groupAr: "أفعال أساسية", en: "知道", ar: "يعرف", phonetic: "جي داو (Zhīdào)" }),

  bw({ id: "zh-n-0", category: "numbers", groupAr: "الأرقام 0–10", digit: "0", spelling: "零", en: "零", ar: "صفر", phonetic: "لينغ (Líng)" }),
  bw({ id: "zh-n-1", category: "numbers", groupAr: "الأرقام 0–10", digit: "1", spelling: "一", en: "一", ar: "واحد", phonetic: "يي (Yī)" }),
  bw({ id: "zh-n-2", category: "numbers", groupAr: "الأرقام 0–10", digit: "2", spelling: "二", en: "二", ar: "اثنان", phonetic: "أر (Èr)" }),
  bw({ id: "zh-n-3", category: "numbers", groupAr: "الأرقام 0–10", digit: "3", spelling: "三", en: "三", ar: "ثلاثة", phonetic: "سان (Sān)" }),
  bw({ id: "zh-n-4", category: "numbers", groupAr: "الأرقام 0–10", digit: "4", spelling: "四", en: "四", ar: "أربعة", phonetic: "سي (Sì)" }),
  bw({ id: "zh-n-5", category: "numbers", groupAr: "الأرقام 0–10", digit: "5", spelling: "五", en: "五", ar: "خمسة", phonetic: "وو (Wǔ)" }),
  bw({ id: "zh-n-6", category: "numbers", groupAr: "الأرقام 0–10", digit: "6", spelling: "六", en: "六", ar: "ستة", phonetic: "ليو (Liù)" }),
  bw({ id: "zh-n-7", category: "numbers", groupAr: "الأرقام 0–10", digit: "7", spelling: "七", en: "七", ar: "سبعة", phonetic: "تشي (Qī)" }),
  bw({ id: "zh-n-8", category: "numbers", groupAr: "الأرقام 0–10", digit: "8", spelling: "八", en: "八", ar: "ثمانية", phonetic: "با (Bā)" }),
  bw({ id: "zh-n-9", category: "numbers", groupAr: "الأرقام 0–10", digit: "9", spelling: "九", en: "九", ar: "تسعة", phonetic: "جيو (Jiǔ)" }),
  bw({ id: "zh-n-10", category: "numbers", groupAr: "الأرقام 0–10", digit: "10", spelling: "十", en: "十", ar: "عشرة", phonetic: "شي (Shí)" }),
  bw({ id: "zh-n-11", category: "numbers", groupAr: "العشرات والمئات", digit: "100", spelling: "一百", en: "一百", ar: "مئة", phonetic: "يي باي (Yìbǎi)" }),
  bw({ id: "zh-n-12", category: "numbers", groupAr: "العشرات والمئات", digit: "1000", spelling: "一千", en: "一千", ar: "ألف", phonetic: "يي تشيان (Yìqiān)" }),
  bw({ id: "zh-n-13", category: "numbers", groupAr: "الأيام والوقت", en: "今天", ar: "اليوم", phonetic: "جين تيان (Jīntiān)" }),
  bw({ id: "zh-n-14", category: "numbers", groupAr: "الأيام والوقت", en: "明天", ar: "غداً", phonetic: "مينغ تيان (Míngtiān)" }),
  bw({ id: "zh-n-15", category: "numbers", groupAr: "الأيام والوقت", en: "昨天", ar: "أمس", phonetic: "دزوو تيان (Zuótiān)" }),

  bw({ id: "zh-c-1", category: "colors", groupAr: "الألوان", en: "红色", ar: "أحمر", phonetic: "هونغ سو (Hóngsè)" }),
  bw({ id: "zh-c-2", category: "colors", groupAr: "الألوان", en: "蓝色", ar: "أزرق", phonetic: "لان سو (Lánsè)" }),
  bw({ id: "zh-c-3", category: "colors", groupAr: "الألوان", en: "绿色", ar: "أخضر", phonetic: "ليو سو (Lǜsè)" }),
  bw({ id: "zh-c-4", category: "colors", groupAr: "الألوان", en: "白色", ar: "أبيض", phonetic: "باي سو (Báisè)" }),
  bw({ id: "zh-c-5", category: "colors", groupAr: "الألوان", en: "黑色", ar: "أسود", phonetic: "هيه سو (Hēisè)" }),
  bw({ id: "zh-c-6", category: "colors", groupAr: "الصفات", en: "大", ar: "كبير", phonetic: "دا (Dà)" }),
  bw({ id: "zh-c-7", category: "colors", groupAr: "الصفات", en: "小", ar: "صغير", phonetic: "شياو (Xiǎo)" }),
  bw({ id: "zh-c-8", category: "colors", groupAr: "الصفات", en: "热", ar: "حار", phonetic: "رو (Rè)" }),
  bw({ id: "zh-c-9", category: "colors", groupAr: "الصفات", en: "冷", ar: "بارد", phonetic: "لنغ (Lěng)" }),

  bw({ id: "zh-fm-1", category: "family", groupAr: "العائلة", en: "妈妈", ar: "أم", phonetic: "ماما (Māma)" }),
  bw({ id: "zh-fm-2", category: "family", groupAr: "العائلة", en: "爸爸", ar: "أب", phonetic: "بابا (Bàba)" }),
  bw({ id: "zh-fm-3", category: "family", groupAr: "العائلة", en: "朋友", ar: "صديق", phonetic: "پنغ يو (Péngyou)" }),
  bw({ id: "zh-fm-4", category: "family", groupAr: "المهن", en: "老师", ar: "معلم", phonetic: "لاو شي (Lǎoshī)" }),
  bw({ id: "zh-fm-5", category: "family", groupAr: "المهن", en: "医生", ar: "طبيب", phonetic: "يي شنغ (Yīshēng)" }),

  bw({ id: "zh-hm-1", category: "home", groupAr: "البيت", en: "家", ar: "بيت / منزل", phonetic: "جيا (Jiā)" }),
  bw({ id: "zh-hm-2", category: "home", groupAr: "البيت", en: "房间", ar: "غرفة", phonetic: "فانغ جيان (Fángjiān)" }),
  bw({ id: "zh-hm-3", category: "home", groupAr: "الأغراض", en: "书", ar: "كتاب", phonetic: "شو (Shū)" }),
  bw({ id: "zh-hm-4", category: "home", groupAr: "الأغراض", en: "钥匙", ar: "مفتاح", phonetic: "ياو شي (Yàoshi)" }),
  bw({ id: "zh-hm-5", category: "home", groupAr: "الأغراض", en: "手机", ar: "هاتف نقال", phonetic: "شو جي (Shǒujī)" }),

  bw({ id: "zh-fd-1", category: "food", groupAr: "الشراب", en: "水", ar: "ماء", phonetic: "شوي (Shuǐ)" }),
  bw({ id: "zh-fd-2", category: "food", groupAr: "الشراب", en: "茶", ar: "شاي", phonetic: "تشا (Chá)" }),
  bw({ id: "zh-fd-3", category: "food", groupAr: "الشراب", en: "咖啡", ar: "قهوة", phonetic: "كا فيه (Kāfēi)" }),
  bw({ id: "zh-fd-4", category: "food", groupAr: "الطعام", en: "米饭", ar: "أرز", phonetic: "مي فان (Mǐfàn)" }),
  bw({ id: "zh-fd-5", category: "food", groupAr: "الطعام", en: "面包", ar: "خبز", phonetic: "ميان باو (Miànbāo)" }),
  bw({ id: "zh-fd-6", category: "food", groupAr: "الطعام", en: "苹果", ar: "تفاحة", phonetic: "پينغ غو (Píngguǒ)" }),

  bw({ id: "zh-pl-1", category: "places", groupAr: "الأماكن", en: "学校", ar: "مدرسة", phonetic: "شويه شياو (Xuéxiào)" }),
  bw({ id: "zh-pl-2", category: "places", groupAr: "الأماكن", en: "医院", ar: "مستشفى", phonetic: "يي يوان (Yīyuàn)" }),
  bw({ id: "zh-pl-3", category: "places", groupAr: "الأماكن", en: "机场", ar: "مطار", phonetic: "جي تشانغ (Jīchǎng)" }),
  bw({ id: "zh-pl-4", category: "places", groupAr: "الاتجاهات", en: "右边", ar: "يمين", phonetic: "يو بيان (Yòubiān)" }),
  bw({ id: "zh-pl-5", category: "places", groupAr: "الاتجاهات", en: "左边", ar: "يسار", phonetic: "دزوو بيان (Zuǒbiān)" }),

  bw({ id: "zh-bf-1", category: "body_feelings", groupAr: "الجسم", en: "头", ar: "رأس", phonetic: "تو (Tóu)" }),
  bw({ id: "zh-bf-2", category: "body_feelings", groupAr: "الجسم", en: "眼睛", ar: "عين", phonetic: "يان جينغ (Yǎnjing)" }),
  bw({ id: "zh-bf-3", category: "body_feelings", groupAr: "الجسم", en: "手", ar: "يد", phonetic: "شو (Shǒu)" }),
  bw({ id: "zh-bf-4", category: "body_feelings", groupAr: "المشاعر", en: "高兴", ar: "سعيد", phonetic: "غاو شينغ (Gāoxìng)" }),
  bw({ id: "zh-bf-5", category: "body_feelings", groupAr: "المشاعر", en: "累", ar: "متعب", phonetic: "ليه (Lèi)" }),

  ...ZH_ALPHABET_BOARD.slice(0, 8).map((entry, idx) =>
    bw({
      id: `zh-al-${idx + 1}`,
      category: "alphabet",
      groupAr: `حرف البينين ${entry.upper}`,
      en: entry.words[0].en,
      ar: entry.words[0].ar,
      phonetic: entry.words[0].phonetic,
    }),
  ),
  bw({ id: "zh-px-1", category: "phonics", groupAr: "نغمات الصينية", en: "妈 mā · 麻 má · 马 mǎ · 骂 mà", ar: "النغمات الأربع تغيّر المعنى كلياً", phonetic: "مستوية · صاعدة · متموجة · حادة" }),
  bw({ id: "zh-px-2", category: "phonics", groupAr: "أصوات خاصّة", en: "zh · ch · sh · q · x", ar: "أحرف البينين الفريدة", phonetic: "ج · تش · ش · تشي · شي" }),
];

// ============================================================
// KOREAN BEGINNER WORD BANK
// ============================================================
export const KO_BEGINNER_WORD_BANK: BeginnerWord[] = [
  bw({ id: "ko-gr-1", category: "greetings", groupAr: "الترحيب اليومي", en: "안녕하세요", ar: "مرحباً (باحترام)", phonetic: "أنيونغهاسيو (Annyeonghaseyo)", replyEn: "안녕하세요! 잘 지냈어요?", replyAr: "مرحباً! هل أنت بخير؟" }),
  bw({ id: "ko-gr-2", category: "greetings", groupAr: "الترحيب اليومي", en: "좋은 아침이에요", ar: "صباح الخير", phonetic: "جوؤن آتشيم إي إيو" }),
  bw({ id: "ko-gr-3", category: "greetings", groupAr: "الترحيب اليومي", en: "안녕히 주무세요", ar: "تصبح على خير", phonetic: "أنيونغهي جوموسيو" }),
  bw({ id: "ko-gr-4", category: "greetings", groupAr: "السؤال عن الحال", en: "잘 지내요?", ar: "كيف حالك؟", phonetic: "جال جينيو؟ (Jal jinaeyo?)", replyEn: "네, 잘 지내요.", replyAr: "نعم، أنا بخير." }),
  bw({ id: "ko-gr-5", category: "greetings", groupAr: "التعارف", en: "만나서 반가워요", ar: "تشرفت بلقائك", phonetic: "مانّاسو بانغاوويو" }),
  bw({ id: "ko-gr-6", category: "greetings", groupAr: "الشكر والاعتذار", en: "감사합니다", ar: "شكراً جزيلاً", phonetic: "كامساهمنيدا (Gamsahamnida)", replyEn: "천만에요", replyAr: "عفواً / على الرحب" }),
  bw({ id: "ko-gr-7", category: "greetings", groupAr: "الشكر والاعتذار", en: "죄송합니다", ar: "أنا آسف (رسمي)", phonetic: "جيسونغهامنيدا" }),
  bw({ id: "ko-gr-8", category: "greetings", groupAr: "الشكر والاعتذار", en: "실례합니다", ar: "عذراً / لو سمحت", phonetic: "شيلّيهامنيدا" }),
  bw({ id: "ko-gr-9", category: "greetings", groupAr: "أساسيات", en: "네", ar: "نعم", phonetic: "نيه (Ne)" }),
  bw({ id: "ko-gr-10", category: "greetings", groupAr: "أساسيات", en: "아니요", ar: "لا", phonetic: "آنيو (Aniyo)" }),
  bw({ id: "ko-gr-11", category: "greetings", groupAr: "الوداع", en: "안녕히 가세요", ar: "مع السلامة (للمغادر)", phonetic: "أنيونغهي غاسيو" }),

  bw({ id: "ko-ph-1", category: "phrases", groupAr: "جمل يومية", en: "한국어를 공부해요", ar: "أنا أدرس اللغة الكورية", phonetic: "هانغوغو رول غونغبوهيو" }),
  bw({ id: "ko-ph-2", category: "phrases", groupAr: "جمل يومية", en: "모르겠어요", ar: "لا أعرف / لم أفهم", phonetic: "موروغيسّويو" }),
  bw({ id: "ko-ph-3", category: "phrases", groupAr: "جمل يومية", en: "천천히 말해 주세요", ar: "تحدث ببطء من فضلك", phonetic: "تشونتتشونهي مارهيه جوسيو" }),
  bw({ id: "ko-ph-4", category: "phrases", groupAr: "المساعدة", en: "도와주세요", ar: "ساعدني من فضلك", phonetic: "دووا جوسيو (Dowajuseyo)" }),
  bw({ id: "ko-ph-5", category: "phrases", groupAr: "السوق والمطعم", en: "이거 얼마예요?", ar: "بكم هذا؟", phonetic: "إيغو أولما يي يو؟" }),
  bw({ id: "ko-ph-6", category: "phrases", groupAr: "السوق والمطعم", en: "물 주세요", ar: "ماءً من فضلك", phonetic: "مول جوسيو (Mul juseyo)" }),
  bw({ id: "ko-ph-7", category: "phrases", groupAr: "الاتجاهات", en: "역이 어디예요?", ar: "أين المحطة؟", phonetic: "يوغي أودي يي يو؟" }),

  bw({ id: "ko-q-1", category: "questions", groupAr: "الاستفهام", en: "뭐예요?", ar: "ما هذا؟ / ماذا؟", phonetic: "مو يي يو؟ (Mwoyeyo?)" }),
  bw({ id: "ko-q-2", category: "questions", groupAr: "الاستفهام", en: "어디", ar: "أين", phonetic: "أودي (Eodi)" }),
  bw({ id: "ko-q-3", category: "questions", groupAr: "الاستفهام", en: "언제", ar: "متى", phonetic: "أونجيه (Eonje)" }),
  bw({ id: "ko-q-4", category: "questions", groupAr: "الاستفهام", en: "누구", ar: "مَن", phonetic: "نوغو (Nugu)" }),
  bw({ id: "ko-q-5", category: "questions", groupAr: "الاستفهام", en: "왜", ar: "لماذا", phonetic: "وِه (Wae)" }),
  bw({ id: "ko-q-6", category: "questions", groupAr: "الاستفهام", en: "얼마", ar: "كم السعر", phonetic: "أولما (Eolma)" }),

  bw({ id: "ko-v-1", category: "verbs", groupAr: "أفعال أساسية", en: "가다", ar: "يذهب", phonetic: "غادا (Gada)" }),
  bw({ id: "ko-v-2", category: "verbs", groupAr: "أفعال أساسية", en: "오다", ar: "يأتي", phonetic: "أودا (Oda)" }),
  bw({ id: "ko-v-3", category: "verbs", groupAr: "أفعال أساسية", en: "먹다", ar: "يأكل", phonetic: "موكتا (Meokda)" }),
  bw({ id: "ko-v-4", category: "verbs", groupAr: "أفعال أساسية", en: "마시다", ar: "يشرب", phonetic: "ماشيدا (Masida)" }),
  bw({ id: "ko-v-5", category: "verbs", groupAr: "أفعال أساسية", en: "읽다", ar: "يقرأ", phonetic: "إيكتا (Ikda)" }),
  bw({ id: "ko-v-6", category: "verbs", groupAr: "أفعال أساسية", en: "쓰다", ar: "يكتب", phonetic: "سودا (Sseuda)" }),
  bw({ id: "ko-v-7", category: "verbs", groupAr: "أفعال أساسية", en: "말하다", ar: "يتحدث", phonetic: "مارهادا (Malhada)" }),
  bw({ id: "ko-v-8", category: "verbs", groupAr: "أفعال أساسية", en: "알다", ar: "يعرف", phonetic: "ألدا (Alda)" }),

  bw({ id: "ko-n-0", category: "numbers", groupAr: "الأرقام 0–10", digit: "0", spelling: "영 / 공", en: "영", ar: "صفر", phonetic: "يونغ (Yeong)" }),
  bw({ id: "ko-n-1", category: "numbers", groupAr: "الأرقام 0–10", digit: "1", spelling: "일", en: "일", ar: "واحد", phonetic: "إيل (Il)" }),
  bw({ id: "ko-n-2", category: "numbers", groupAr: "الأرقام 0–10", digit: "2", spelling: "이", en: "이", ar: "اثنان", phonetic: "إي (I)" }),
  bw({ id: "ko-n-3", category: "numbers", groupAr: "الأرقام 0–10", digit: "3", spelling: "삼", en: "삼", ar: "ثلاثة", phonetic: "سام (Sam)" }),
  bw({ id: "ko-n-4", category: "numbers", groupAr: "الأرقام 0–10", digit: "4", spelling: "사", en: "사", ar: "أربعة", phonetic: "سا (Sa)" }),
  bw({ id: "ko-n-5", category: "numbers", groupAr: "الأرقام 0–10", digit: "5", spelling: "오", en: "오", ar: "خمسة", phonetic: "أو (O)" }),
  bw({ id: "ko-n-6", category: "numbers", groupAr: "الأرقام 0–10", digit: "6", spelling: "육", en: "육", ar: "ستة", phonetic: "يوك (Yuk)" }),
  bw({ id: "ko-n-7", category: "numbers", groupAr: "الأرقام 0–10", digit: "7", spelling: "칠", en: "칠", ar: "سبعة", phonetic: "تشيل (Chil)" }),
  bw({ id: "ko-n-8", category: "numbers", groupAr: "الأرقام 0–10", digit: "8", spelling: "팔", en: "팔", ar: "ثمانية", phonetic: "پال (Pal)" }),
  bw({ id: "ko-n-9", category: "numbers", groupAr: "الأرقام 0–10", digit: "9", spelling: "구", en: "구", ar: "تسعة", phonetic: "غو (Gu)" }),
  bw({ id: "ko-n-10", category: "numbers", groupAr: "الأرقام 0–10", digit: "10", spelling: "십", en: "십", ar: "عشرة", phonetic: "شيب (Sip)" }),
  bw({ id: "ko-n-11", category: "numbers", groupAr: "العشرات والمئات", digit: "100", spelling: "백", en: "백", ar: "مئة", phonetic: "بيك (Baek)" }),
  bw({ id: "ko-n-12", category: "numbers", groupAr: "العشرات والمئات", digit: "1000", spelling: "천", en: "천", ar: "ألف", phonetic: "تشون (Cheon)" }),
  bw({ id: "ko-n-13", category: "numbers", groupAr: "الأيام والوقت", en: "오늘", ar: "اليوم", phonetic: "أونول (Oneul)" }),
  bw({ id: "ko-n-14", category: "numbers", groupAr: "الأيام والوقت", en: "내일", ar: "غداً", phonetic: "نِيل (Naeil)" }),
  bw({ id: "ko-n-15", category: "numbers", groupAr: "الأيام والوقت", en: "어제", ar: "أمس", phonetic: "أوجيه (Eoje)" }),

  bw({ id: "ko-c-1", category: "colors", groupAr: "الألوان", en: "빨간색", ar: "أحمر", phonetic: "پالغان سيك (Ppalgansaek)" }),
  bw({ id: "ko-c-2", category: "colors", groupAr: "الألوان", en: "파란색", ar: "أزرق", phonetic: "پاران سيك (Paransaek)" }),
  bw({ id: "ko-c-3", category: "colors", groupAr: "الألوان", en: "초록색", ar: "أخضر", phonetic: "تشوروك سيك (Choroksaek)" }),
  bw({ id: "ko-c-4", category: "colors", groupAr: "الألوان", en: "하얀색", ar: "أبيض", phonetic: "هايان سيك (Hayansaek)" }),
  bw({ id: "ko-c-5", category: "colors", groupAr: "الألوان", en: "검은색", ar: "أسود", phonetic: "غومون سيك (Geomeunsaek)" }),
  bw({ id: "ko-c-6", category: "colors", groupAr: "الصفات", en: "크다", ar: "كبير", phonetic: "كودا (Keuda)" }),
  bw({ id: "ko-c-7", category: "colors", groupAr: "الصفات", en: "작다", ar: "صغير", phonetic: "جاكتا (Jakda)" }),
  bw({ id: "ko-c-8", category: "colors", groupAr: "الصفات", en: "덥다", ar: "حار", phonetic: "دوبتا (Deopda)" }),
  bw({ id: "ko-c-9", category: "colors", groupAr: "الصفات", en: "춥다", ar: "بارد", phonetic: "تشوبتا (Chupda)" }),

  bw({ id: "ko-fm-1", category: "family", groupAr: "العائلة", en: "어머니", ar: "أم", phonetic: "أوموني (Eomeoni)" }),
  bw({ id: "ko-fm-2", category: "family", groupAr: "العائلة", en: "아버지", ar: "أب", phonetic: "آبوجي (Abeoji)" }),
  bw({ id: "ko-fm-3", category: "family", groupAr: "العائلة", en: "친구", ar: "صديق", phonetic: "تشينغو (Chingu)" }),
  bw({ id: "ko-fm-4", category: "family", groupAr: "المهن", en: "선생님", ar: "معلم", phonetic: "سونسينغنيم (Seonsaengnim)" }),
  bw({ id: "ko-fm-5", category: "family", groupAr: "المهن", en: "의사", ar: "طبيب", phonetic: "أويسا (Uisa)" }),

  bw({ id: "ko-hm-1", category: "home", groupAr: "البيت", en: "집", ar: "بيت / منزل", phonetic: "جيب (Jip)" }),
  bw({ id: "ko-hm-2", category: "home", groupAr: "البيت", en: "방", ar: "غرفة", phonetic: "بانغ (Bang)" }),
  bw({ id: "ko-hm-3", category: "home", groupAr: "الأغراض", en: "책", ar: "كتاب", phonetic: "تشيك (Chaek)" }),
  bw({ id: "ko-hm-4", category: "home", groupAr: "الأغراض", en: "열쇠", ar: "مفتاح", phonetic: "يولسويه (Yeolsoe)" }),
  bw({ id: "ko-hm-5", category: "home", groupAr: "الأغراض", en: "전화", ar: "هاتف", phonetic: "جونهوا (Jeonhwa)" }),

  bw({ id: "ko-fd-1", category: "food", groupAr: "الشراب", en: "물", ar: "ماء", phonetic: "مول (Mul)" }),
  bw({ id: "ko-fd-2", category: "food", groupAr: "الشراب", en: "차", ar: "شاي", phonetic: "تشا (Cha)" }),
  bw({ id: "ko-fd-3", category: "food", groupAr: "الشراب", en: "커피", ar: "قهوة", phonetic: "كوپي (Keopi)" }),
  bw({ id: "ko-fd-4", category: "food", groupAr: "الطعام", en: "밥", ar: "أرز / وجبة", phonetic: "باب (Bap)" }),
  bw({ id: "ko-fd-5", category: "food", groupAr: "الطعام", en: "빵", ar: "خبز", phonetic: "پانغ (Ppang)" }),
  bw({ id: "ko-fd-6", category: "food", groupAr: "الطعام", en: "사과", ar: "تفاحة", phonetic: "ساغوا (Sagwa)" }),

  bw({ id: "ko-pl-1", category: "places", groupAr: "الأماكن", en: "학교", ar: "مدرسة", phonetic: "هاكّيو (Hakgyo)" }),
  bw({ id: "ko-pl-2", category: "places", groupAr: "الأماكن", en: "병원", ar: "مستشفى", phonetic: "بيونغ وون (Byeongwon)" }),
  bw({ id: "ko-pl-3", category: "places", groupAr: "الأماكن", en: "공항", ar: "مطار", phonetic: "غونغ هانغ (Gonghang)" }),
  bw({ id: "ko-pl-4", category: "places", groupAr: "الاتجاهات", en: "오른쪽", ar: "يمين", phonetic: "أورونجّوك (Oreunjjok)" }),
  bw({ id: "ko-pl-5", category: "places", groupAr: "الاتجاهات", en: "왼쪽", ar: "يسار", phonetic: "وينجّوك (Oenjjok)" }),

  bw({ id: "ko-bf-1", category: "body_feelings", groupAr: "الجسم", en: "머리", ar: "رأس", phonetic: "موري (Meori)" }),
  bw({ id: "ko-bf-2", category: "body_feelings", groupAr: "الجسم", en: "눈", ar: "عين", phonetic: "نون (Nun)" }),
  bw({ id: "ko-bf-3", category: "body_feelings", groupAr: "الجسم", en: "손", ar: "يد", phonetic: "سون (Son)" }),
  bw({ id: "ko-bf-4", category: "body_feelings", groupAr: "المشاعر", en: "기뻐요", ar: "سعيد", phonetic: "غيبّويو (Gippeoyo)" }),
  bw({ id: "ko-bf-5", category: "body_feelings", groupAr: "المشاعر", en: "피곤해요", ar: "متعب", phonetic: "پيغونهيو (Pigonhaeyo)" }),

  ...KO_ALPHABET_BOARD.slice(0, 8).map((entry, idx) =>
    bw({
      id: `ko-al-${idx + 1}`,
      category: "alphabet",
      groupAr: `حرف ${entry.upper} (${entry.lower})`,
      en: entry.words[0].en,
      ar: entry.words[0].ar,
      phonetic: entry.words[0].phonetic,
    }),
  ),
  bw({ id: "ko-px-1", category: "phonics", groupAr: "الحروف المشددة", en: "ㄲ · ㄸ · ㅃ · ㅆ · ㅉ", ar: "الأصوات الساكنة المشددة في الكورية", phonetic: "كّ · تّ · پّ · سّ · جّ" }),
  bw({ id: "ko-px-2", category: "phonics", groupAr: "تركيب المقطع (باتشيم)", en: "한글 · 사랑 · 집", ar: "وضع الساكن الأخير أسفل المقطع", phonetic: "هانغُل · سارانغ · جيب" }),
];

// ============================================================
// FRENCH BEGINNER WORD BANK
// ============================================================
export const FR_BEGINNER_WORD_BANK: BeginnerWord[] = [
  bw({ id: "fr-gr-1", category: "greetings", groupAr: "الترحيب اليومي", en: "Bonjour", ar: "مرحباً / صباح الخير", phonetic: "بونجور", replyEn: "Bonjour ! Comment ça va ?", replyAr: "مرحباً! كيف الحال؟" }),
  bw({ id: "fr-gr-2", category: "greetings", groupAr: "الترحيب اليومي", en: "Bonsoir", ar: "مساء الخير", phonetic: "بونسواغ" }),
  bw({ id: "fr-gr-3", category: "greetings", groupAr: "الترحيب اليومي", en: "Bonne nuit", ar: "تصبح على خير", phonetic: "بون نوي" }),
  bw({ id: "fr-gr-4", category: "greetings", groupAr: "السؤال عن الحال", en: "Comment allez-vous ?", ar: "كيف حالكم؟ (باحترام)", phonetic: "كومون تاليه ڤو؟", replyEn: "Très bien, merci !", replyAr: "بخير جداً، شكراً!" }),
  bw({ id: "fr-gr-5", category: "greetings", groupAr: "السؤال عن الحال", en: "Ça va bien", ar: "الحال بخير", phonetic: "سا ڤا بيان" }),
  bw({ id: "fr-gr-6", category: "greetings", groupAr: "التعارف", en: "Enchanté", ar: "تشرفت بلقائك", phonetic: "آنشونتيه" }),
  bw({ id: "fr-gr-7", category: "greetings", groupAr: "الشكر والاعتذار", en: "Merci beaucoup", ar: "شكراً جزيلاً", phonetic: "ميغسي بوكو", replyEn: "De rien", replyAr: "عفواً" }),
  bw({ id: "fr-gr-8", category: "greetings", groupAr: "الشكر والاعتذار", en: "De rien", ar: "عفواً / لا شكر على واجب", phonetic: "دو غيان" }),
  bw({ id: "fr-gr-9", category: "greetings", groupAr: "الشكر والاعتذار", en: "S'il vous plaît", ar: "من فضلك", phonetic: "سيل ڤو پليه" }),
  bw({ id: "fr-gr-10", category: "greetings", groupAr: "الشكر والاعتذار", en: "Excusez-moi", ar: "عذراً / لو سمحت", phonetic: "إكسكوزيه موا" }),
  bw({ id: "fr-gr-11", category: "greetings", groupAr: "أساسيات", en: "Oui", ar: "نعم", phonetic: "وي" }),
  bw({ id: "fr-gr-12", category: "greetings", groupAr: "أساسيات", en: "Non", ar: "لا", phonetic: "نون" }),
  bw({ id: "fr-gr-13", category: "greetings", groupAr: "الوداع", en: "Au revoir", ar: "وداعاً / مع السلامة", phonetic: "أو غوفواغ" }),

  bw({ id: "fr-ph-1", category: "phrases", groupAr: "جمل يومية", en: "J'apprends le français", ar: "أنا أتعلم اللغة الفرنسية", phonetic: "جاپغون لو فغونسيه" }),
  bw({ id: "fr-ph-2", category: "phrases", groupAr: "جمل يومية", en: "Je ne comprends pas", ar: "لا أفهم", phonetic: "جو نو كومپغون پا" }),
  bw({ id: "fr-ph-3", category: "phrases", groupAr: "جمل يومية", en: "Parlez plus lentement, s'il vous plaît", ar: "تحدث ببطء من فضلك", phonetic: "پاغليه پلو لونتمون، سيل ڤو پليه" }),
  bw({ id: "fr-ph-4", category: "phrases", groupAr: "المساعدة", en: "Pouvez-vous m'aider ?", ar: "هل يمكنك مساعدتي؟", phonetic: "پوڤيه ڤو ميديه؟" }),
  bw({ id: "fr-ph-5", category: "phrases", groupAr: "السوق والمطعم", en: "Combien ça coûte ?", ar: "بكم هذا؟", phonetic: "كومبيان سا كوت؟" }),
  bw({ id: "fr-ph-6", category: "phrases", groupAr: "السوق والمطعم", en: "Un verre d'eau, s'il vous plaît", ar: "كوب ماء من فضلك", phonetic: "أن ڤيغ دو، سيل ڤو پليه" }),
  bw({ id: "fr-ph-7", category: "phrases", groupAr: "الاتجاهات", en: "Où est la gare ?", ar: "أين محطة القطار؟", phonetic: "أو إيه لا غاغ؟" }),

  bw({ id: "fr-q-1", category: "questions", groupAr: "الاستفهام", en: "Quoi ?", ar: "ماذا؟", phonetic: "كوا؟" }),
  bw({ id: "fr-q-2", category: "questions", groupAr: "الاستفهام", en: "Où ?", ar: "أين؟", phonetic: "أو؟" }),
  bw({ id: "fr-q-3", category: "questions", groupAr: "الاستفهام", en: "Quand ?", ar: "متى؟", phonetic: "كون؟" }),
  bw({ id: "fr-q-4", category: "questions", groupAr: "الاستفهام", en: "Qui ?", ar: "مَن؟", phonetic: "كي؟" }),
  bw({ id: "fr-q-5", category: "questions", groupAr: "الاستفهام", en: "Pourquoi ?", ar: "لماذا؟", phonetic: "پوغكوا؟" }),
  bw({ id: "fr-q-6", category: "questions", groupAr: "الاستفهام", en: "Comment ?", ar: "كيف؟", phonetic: "كومون؟" }),
  bw({ id: "fr-q-7", category: "questions", groupAr: "الاستفهام", en: "Combien ?", ar: "كم؟", phonetic: "كومبيان؟" }),

  bw({ id: "fr-v-1", category: "verbs", groupAr: "أفعال أساسية", en: "Aller", ar: "يذهب", phonetic: "آليه" }),
  bw({ id: "fr-v-2", category: "verbs", groupAr: "أفعال أساسية", en: "Venir", ar: "يأتي", phonetic: "ڤونيغ" }),
  bw({ id: "fr-v-3", category: "verbs", groupAr: "أفعال أساسية", en: "Manger", ar: "يأكل", phonetic: "مونجيه" }),
  bw({ id: "fr-v-4", category: "verbs", groupAr: "أفعال أساسية", en: "Boire", ar: "يشرب", phonetic: "بواغ" }),
  bw({ id: "fr-v-5", category: "verbs", groupAr: "أفعال أساسية", en: "Lire", ar: "يقرأ", phonetic: "ليغ" }),
  bw({ id: "fr-v-6", category: "verbs", groupAr: "أفعال أساسية", en: "Écrire", ar: "يكتب", phonetic: "إيكغيغ" }),
  bw({ id: "fr-v-7", category: "verbs", groupAr: "أفعال أساسية", en: "Parler", ar: "يتكلم", phonetic: "پاغليه" }),
  bw({ id: "fr-v-8", category: "verbs", groupAr: "أفعال أساسية", en: "Comprendre", ar: "يفهم", phonetic: "كومپغوندغ" }),

  bw({ id: "fr-n-0", category: "numbers", groupAr: "الأرقام 0–10", digit: "0", spelling: "zéro", en: "Zéro", ar: "صفر", phonetic: "زيرو" }),
  bw({ id: "fr-n-1", category: "numbers", groupAr: "الأرقام 0–10", digit: "1", spelling: "un", en: "Un", ar: "واحد", phonetic: "أن" }),
  bw({ id: "fr-n-2", category: "numbers", groupAr: "الأرقام 0–10", digit: "2", spelling: "deux", en: "Deux", ar: "اثنان", phonetic: "دو" }),
  bw({ id: "fr-n-3", category: "numbers", groupAr: "الأرقام 0–10", digit: "3", spelling: "trois", en: "Trois", ar: "ثلاثة", phonetic: "تغوا" }),
  bw({ id: "fr-n-4", category: "numbers", groupAr: "الأرقام 0–10", digit: "4", spelling: "quatre", en: "Quatre", ar: "أربعة", phonetic: "كاتغ" }),
  bw({ id: "fr-n-5", category: "numbers", groupAr: "الأرقام 0–10", digit: "5", spelling: "cinq", en: "Cinq", ar: "خمسة", phonetic: "سانك" }),
  bw({ id: "fr-n-6", category: "numbers", groupAr: "الأرقام 0–10", digit: "6", spelling: "six", en: "Six", ar: "ستة", phonetic: "سيس" }),
  bw({ id: "fr-n-7", category: "numbers", groupAr: "الأرقام 0–10", digit: "7", spelling: "sept", en: "Sept", ar: "سبعة", phonetic: "سيت" }),
  bw({ id: "fr-n-8", category: "numbers", groupAr: "الأرقام 0–10", digit: "8", spelling: "huit", en: "Huit", ar: "ثمانية", phonetic: "ويت" }),
  bw({ id: "fr-n-9", category: "numbers", groupAr: "الأرقام 0–10", digit: "9", spelling: "neuf", en: "Neuf", ar: "تسعة", phonetic: "نوف" }),
  bw({ id: "fr-n-10", category: "numbers", groupAr: "الأرقام 0–10", digit: "10", spelling: "dix", en: "Dix", ar: "عشرة", phonetic: "ديس" }),
  bw({ id: "fr-n-11", category: "numbers", groupAr: "العشرات والمئات", digit: "100", spelling: "cent", en: "Cent", ar: "مئة", phonetic: "سون" }),
  bw({ id: "fr-n-12", category: "numbers", groupAr: "العشرات والمئات", digit: "1000", spelling: "mille", en: "Mille", ar: "ألف", phonetic: "ميل" }),
  bw({ id: "fr-n-13", category: "numbers", groupAr: "الأيام والوقت", en: "Aujourd'hui", ar: "اليوم", phonetic: "أوجوغدوي" }),
  bw({ id: "fr-n-14", category: "numbers", groupAr: "الأيام والوقت", en: "Demain", ar: "غداً", phonetic: "دومان" }),
  bw({ id: "fr-n-15", category: "numbers", groupAr: "الأيام والوقت", en: "Hier", ar: "أمس", phonetic: "إييغ" }),

  bw({ id: "fr-c-1", category: "colors", groupAr: "الألوان", en: "Rouge", ar: "أحمر", phonetic: "غوج" }),
  bw({ id: "fr-c-2", category: "colors", groupAr: "الألوان", en: "Bleu", ar: "أزرق", phonetic: "بلو" }),
  bw({ id: "fr-c-3", category: "colors", groupAr: "الألوان", en: "Vert", ar: "أخضر", phonetic: "ڤيغ" }),
  bw({ id: "fr-c-4", category: "colors", groupAr: "الألوان", en: "Blanc", ar: "أبيض", phonetic: "بلون" }),
  bw({ id: "fr-c-5", category: "colors", groupAr: "الألوان", en: "Noir", ar: "أسود", phonetic: "نواغ" }),
  bw({ id: "fr-c-6", category: "colors", groupAr: "الصفات", en: "Grand", ar: "كبير", phonetic: "غغون" }),
  bw({ id: "fr-c-7", category: "colors", groupAr: "الصفات", en: "Petit", ar: "صغير", phonetic: "پوتي" }),
  bw({ id: "fr-c-8", category: "colors", groupAr: "الصفات", en: "Chaud", ar: "حار / دافئ", phonetic: "شو" }),
  bw({ id: "fr-c-9", category: "colors", groupAr: "الصفات", en: "Froid", ar: "بارد", phonetic: "فغوا" }),

  bw({ id: "fr-fm-1", category: "family", groupAr: "العائلة", en: "Mère", ar: "أم", phonetic: "ميغ" }),
  bw({ id: "fr-fm-2", category: "family", groupAr: "العائلة", en: "Père", ar: "أب", phonetic: "پيغ" }),
  bw({ id: "fr-fm-3", category: "family", groupAr: "العائلة", en: "Ami", ar: "صديق", phonetic: "آمي" }),
  bw({ id: "fr-fm-4", category: "family", groupAr: "المهن", en: "Professeur", ar: "معلم", phonetic: "پغوفيسور" }),
  bw({ id: "fr-fm-5", category: "family", groupAr: "المهن", en: "Médecin", ar: "طبيب", phonetic: "ميدسان" }),

  bw({ id: "fr-hm-1", category: "home", groupAr: "البيت", en: "Maison", ar: "بيت / منزل", phonetic: "ميزون" }),
  bw({ id: "fr-hm-2", category: "home", groupAr: "البيت", en: "Chambre", ar: "غرفة", phonetic: "شومبغ" }),
  bw({ id: "fr-hm-3", category: "home", groupAr: "الأغراض", en: "Livre", ar: "كتاب", phonetic: "ليڤغ" }),
  bw({ id: "fr-hm-4", category: "home", groupAr: "الأغراض", en: "Clé", ar: "مفتاح", phonetic: "كليه" }),
  bw({ id: "fr-hm-5", category: "home", groupAr: "الأغراض", en: "Téléphone", ar: "هاتف", phonetic: "تيليفون" }),

  bw({ id: "fr-fd-1", category: "food", groupAr: "الشراب", en: "Eau", ar: "ماء", phonetic: "أو" }),
  bw({ id: "fr-fd-2", category: "food", groupAr: "الشراب", en: "Thé", ar: "شاي", phonetic: "تيه" }),
  bw({ id: "fr-fd-3", category: "food", groupAr: "الشراب", en: "Café", ar: "قهوة", phonetic: "كافيه" }),
  bw({ id: "fr-fd-4", category: "food", groupAr: "الطعام", en: "Pain", ar: "خبز", phonetic: "پان" }),
  bw({ id: "fr-fd-5", category: "food", groupAr: "الطعام", en: "Riz", ar: "أرز", phonetic: "غي" }),
  bw({ id: "fr-fd-6", category: "food", groupAr: "الطعام", en: "Pomme", ar: "تفاحة", phonetic: "پوم" }),

  bw({ id: "fr-pl-1", category: "places", groupAr: "الأماكن", en: "École", ar: "مدرسة", phonetic: "إيكول" }),
  bw({ id: "fr-pl-2", category: "places", groupAr: "الأماكن", en: "Hôpital", ar: "مستشفى", phonetic: "أوبيتال" }),
  bw({ id: "fr-pl-3", category: "places", groupAr: "الأماكن", en: "Aéroport", ar: "مطار", phonetic: "آإيغوپوغ" }),
  bw({ id: "fr-pl-4", category: "places", groupAr: "الاتجاهات", en: "Droite", ar: "يمين", phonetic: "دغوات" }),
  bw({ id: "fr-pl-5", category: "places", groupAr: "الاتجاهات", en: "Gauche", ar: "يسار", phonetic: "غوش" }),

  bw({ id: "fr-bf-1", category: "body_feelings", groupAr: "الجسم", en: "Tête", ar: "رأس", phonetic: "تيت" }),
  bw({ id: "fr-bf-2", category: "body_feelings", groupAr: "الجسم", en: "Œil", ar: "عين", phonetic: "أوي" }),
  bw({ id: "fr-bf-3", category: "body_feelings", groupAr: "الجسم", en: "Main", ar: "يد", phonetic: "مان" }),
  bw({ id: "fr-bf-4", category: "body_feelings", groupAr: "المشاعر", en: "Heureux", ar: "سعيد", phonetic: "أورو" }),
  bw({ id: "fr-bf-5", category: "body_feelings", groupAr: "المشاعر", en: "Fatigué", ar: "متعب", phonetic: "فاتيغيه" }),

  ...FR_ALPHABET_BOARD.slice(0, 8).map((entry, idx) =>
    bw({
      id: `fr-al-${idx + 1}`,
      category: "alphabet",
      groupAr: `حرف ${entry.upper}`,
      en: entry.words[0].en,
      ar: entry.words[0].ar,
      phonetic: entry.words[0].phonetic,
    }),
  ),
  bw({ id: "fr-px-1", category: "phonics", groupAr: "التركيبات الفرنسية", en: "ou (أو) · oi (وا) · eau (أو)", ar: "أهم تركيبات العلة الفرنسية", phonetic: "bonjour · soir · eau" }),
  bw({ id: "fr-px-2", category: "phonics", groupAr: "العلامات الصوتية", en: "é · è · ç · on · an", ar: "النبرات والغنة الفرنسية", phonetic: "café · frère · garçon · bon" }),
];

export const ZH_LEVEL_ZERO_LESSONS: LevelZeroLesson[] = buildLevelZeroCurriculum(
  ZH_ALPHABET_BOARD,
  ZH_BEGINNER_WORD_BANK,
  "الصينية",
);

export const KO_LEVEL_ZERO_LESSONS: LevelZeroLesson[] = buildLevelZeroCurriculum(
  KO_ALPHABET_BOARD,
  KO_BEGINNER_WORD_BANK,
  "الكورية",
);

export const FR_LEVEL_ZERO_LESSONS: LevelZeroLesson[] = buildLevelZeroCurriculum(
  FR_ALPHABET_BOARD,
  FR_BEGINNER_WORD_BANK,
  "الفرنسية",
);

export function getZhKoFrWordCategories(
  lang: string,
  baseCategories: WordCategoryMeta[],
): WordCategoryMeta[] {
  if (lang === "zh") {
    return baseCategories.map((c) => {
      if (c.id === "alphabet") {
        return { ...c, labelAr: "حروف البينين والمقاطع", previewAr: "كلمات أساسية لرموز البينين والهانزي" };
      }
      if (c.id === "phonics") {
        return { ...c, labelAr: "النغمات الأربع والأصوات", previewAr: "mā má mǎ mà وأحرف zh ch sh q x" };
      }
      return c;
    });
  }
  if (lang === "ko") {
    return baseCategories.map((c) => {
      if (c.id === "alphabet") {
        return { ...c, labelAr: "كلمات الهانغول الكورية", previewAr: "كلمات أساسية لحروف الهانغول الساكنة والمتحركة" };
      }
      if (c.id === "phonics") {
        return { ...c, labelAr: "المقاطع المشددة والباتشيم", previewAr: "ㄲ ㄸ ㅃ ㅆ ㅉ وطريقة بناء المقطع الكوري" };
      }
      return c;
    });
  }
  if (lang === "fr") {
    return baseCategories.map((c) => {
      if (c.id === "alphabet") {
        return { ...c, labelAr: "كلمات الحروف A–Z", previewAr: "كلمات لكل حرف من الأبجدية الفرنسية" };
      }
      if (c.id === "phonics") {
        return { ...c, labelAr: "التركيبات والنبرات الفرنسية", previewAr: "ou / oi / eau / é / è / ç والغنة الأنفية" };
      }
      return c;
    });
  }
  return baseCategories;
}
