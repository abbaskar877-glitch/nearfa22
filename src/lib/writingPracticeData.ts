import {
  localizeAlphabetBoard,
  localizeBeginnerWordBank,
} from "./langClient";
import {
  ALPHABET_BOARD,
  BEGINNER_WORD_BANK,
  type AlphabetEntry,
  type BeginnerWord,
} from "./levelZeroData";
import { AVAILABLE_LANGS, LANGUAGES, type LanguageItem } from "./prefs";
import type { SentenceItem, WordTuple } from "./queries";
import { RTL_LANGS } from "./questions";
import { localizeClientPhonetic } from "./latinPhoneticRules";

export type TracingMode = "letter" | "word" | "sentence";

export interface PracticeItem {
  id: string;
  text: string;
  meaning: string;
  pron?: string;
  mode: TracingMode;
  visualEmoji?: string;
  visualLabel?: string;
  visualBg?: string;
}

export interface SpellingCheckResult {
  isCorrect: boolean;
  isExact: boolean;
  normalizedAttempt: string;
  normalizedTarget: string;
  target: string;
  attempt: string;
  feedbackAr: string;
}

const RTL_CHAR_RE = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;

export function isRtlText(text: string, lang?: string): boolean {
  if (RTL_CHAR_RE.test(text)) return true;
  if (lang && RTL_LANGS.has(lang)) {
    return !/[A-Za-z]/.test(text);
  }
  return false;
}

export function getPracticeLanguages(): LanguageItem[] {
  const arLang = LANGUAGES.find((l) => l.code === "ar");
  const baseLangs = AVAILABLE_LANGS.map((code) => LANGUAGES.find((l) => l.code === code)).filter(
    (l): l is LanguageItem => Boolean(l),
  );
  if (arLang && !baseLangs.some((l) => l.code === "ar")) {
    return [baseLangs[0], arLang, ...baseLangs.slice(1)];
  }
  return baseLangs;
}

export const AR_ALPHABET_BOARD: AlphabetEntry[] = [
  { upper: "أ", lower: "ا", nameAr: "ألف", soundAr: "أَ / آ", tipAr: "أول حروف الأبجدية العربية، يُكتب خطاً عمودياً من الأعلى للأسفل.", words: [{ en: "أرنب", ar: "Rabbit", phonetic: "أَرنَب" }, { en: "أسد", ar: "Lion", phonetic: "أَسَد" }] },
  { upper: "ب", lower: "ب", nameAr: "باء", soundAr: "ب", tipAr: "صحن أفقي بنقطة واحدة في الأسفل.", words: [{ en: "بيت", ar: "House", phonetic: "بَيت" }, { en: "باب", ar: "Door", phonetic: "باب" }] },
  { upper: "ت", lower: "ت", nameAr: "تاء", soundAr: "ت", tipAr: "صحن أفقي بنقطتين في الأعلى.", words: [{ en: "تفاحة", ar: "Apple", phonetic: "تُفّاحة" }, { en: "تمر", ar: "Dates", phonetic: "تَمر" }] },
  { upper: "ث", lower: "ث", nameAr: "ثاء", soundAr: "ث", tipAr: "صحن أفقي بثلاث نقاط في الأعلى.", words: [{ en: "ثعلب", ar: "Fox", phonetic: "ثَعلَب" }, { en: "ثلج", ar: "Snow", phonetic: "ثَلج" }] },
  { upper: "ج", lower: "ج", nameAr: "جيم", soundAr: "ج", tipAr: "قوس علوي يمتد لأسفل السطر مع نقطة بالداخل.", words: [{ en: "جمل", ar: "Camel", phonetic: "جَمَل" }, { en: "جبل", ar: "Mountain", phonetic: "جَبَل" }] },
  { upper: "ح", lower: "ح", nameAr: "حاء", soundAr: "ح", tipAr: "نفس رسم الجيم تماماً دون أي نقاط.", words: [{ en: "حديقة", ar: "Garden", phonetic: "حَديقة" }, { en: "حليب", ar: "Milk", phonetic: "حَليب" }] },
  { upper: "خ", lower: "خ", nameAr: "خاء", soundAr: "خ", tipAr: "نفس رسم الحاء مع نقطة واحدة في الأعلى.", words: [{ en: "خبز", ar: "Bread", phonetic: "خُبز" }, { en: "خاتم", ar: "Ring", phonetic: "خاتَم" }] },
  { upper: "د", lower: "د", nameAr: "دال", soundAr: "د", tipAr: "زاوية منفرجة لطيفة تستقر على السطر.", words: [{ en: "دفتر", ar: "Notebook", phonetic: "دَفتَر" }, { en: "ديك", ar: "Rooster", phonetic: "ديك" }] },
  { upper: "ذ", lower: "ذ", nameAr: "ذال", soundAr: "ذ", tipAr: "مثل الدال مع نقطة فوقها.", words: [{ en: "ذهب", ar: "Gold", phonetic: "ذَهَب" }, { en: "ذئب", ar: "Wolf", phonetic: "ذِئب" }] },
  { upper: "ر", lower: "ر", nameAr: "راء", soundAr: "ر", tipAr: "قوس ناعم ينزل تحت السطر.", words: [{ en: "رمان", ar: "Pomegranate", phonetic: "رُمّان" }, { en: "ريشة", ar: "Feather", phonetic: "ريشة" }] },
  { upper: "ز", lower: "ز", nameAr: "زاي", soundAr: "ز", tipAr: "مثل الراء مع نقطة في الأعلى.", words: [{ en: "زهرة", ar: "Flower", phonetic: "زَهرة" }, { en: "زيتون", ar: "Olive", phonetic: "زَيتون" }] },
  { upper: "س", lower: "س", nameAr: "سين", soundAr: "س", tipAr: "ثلاث سنون على السطر يتبعها قوس عميق.", words: [{ en: "سمكة", ar: "Fish", phonetic: "سَمَكة" }, { en: "سماء", ar: "Sky", phonetic: "سَماء" }] },
  { upper: "ش", lower: "ش", nameAr: "شين", soundAr: "ش", tipAr: "مثل السين مع ثلاث نقاط فوق السنون.", words: [{ en: "شمس", ar: "Sun", phonetic: "شَمس" }, { en: "شجرة", ar: "Tree", phonetic: "شَجَرة" }] },
  { upper: "ص", lower: "ص", nameAr: "صاد", soundAr: "ص", tipAr: "حلقة بيضاوية مع سنة صغيرة وكأس عميق.", words: [{ en: "صباح", ar: "Morning", phonetic: "صَباح" }, { en: "صديق", ar: "Friend", phonetic: "صَديق" }] },
  { upper: "ض", lower: "ض", nameAr: "ضاد", soundAr: "ض", tipAr: "مثل الصاد مع نقطة في الأعلى.", words: [{ en: "ضوء", ar: "Light", phonetic: "ضَوء" }, { en: "ضيف", ar: "Guest", phonetic: "ضَيف" }] },
  { upper: "ط", lower: "ط", nameAr: "طاء", soundAr: "ط", tipAr: "حلقة على السطر مع عمود رأسي فوقها.", words: [{ en: "طاولة", ar: "Table", phonetic: "طاوِلة" }, { en: "طائر", ar: "Bird", phonetic: "طائِر" }] },
  { upper: "ظ", lower: "ظ", nameAr: "ظاء", soundAr: "ظ", tipAr: "مثل الطاء مع نقطة بجانب العمود.", words: [{ en: "ظل", ar: "Shadow", phonetic: "ظِل" }, { en: "ظرف", ar: "Envelope", phonetic: "ظَرف" }] },
  { upper: "ع", lower: "ع", nameAr: "عين", soundAr: "ع", tipAr: "قوس علوي صغير يتبعه قوس سفلي كبير.", words: [{ en: "عين", ar: "Eye", phonetic: "عَين" }, { en: "عصفور", ar: "Sparrow", phonetic: "عُصفور" }] },
  { upper: "غ", lower: "غ", nameAr: "غين", soundAr: "غ", tipAr: "مثل العين مع نقطة فوقها.", words: [{ en: "غيمة", ar: "Cloud", phonetic: "غَيمة" }, { en: "غابة", ar: "Forest", phonetic: "غابة" }] },
  { upper: "ف", lower: "ف", nameAr: "فاء", soundAr: "ف", tipAr: "دائرة صغيرة ورقبة قصيرة تستقر على السطر بنقطة.", words: [{ en: "فراشة", ar: "Butterfly", phonetic: "فَراشة" }, { en: "فيل", ar: "Elephant", phonetic: "فيل" }] },
  { upper: "ق", lower: "ق", nameAr: "قاف", soundAr: "ق", tipAr: "دائرة بنقطتين وكأس ينزل تحت السطر.", words: [{ en: "قمر", ar: "Moon", phonetic: "قَمَر" }, { en: "قلم", ar: "Pen", phonetic: "قَلَم" }] },
  { upper: "ك", lower: "ك", nameAr: "كاف", soundAr: "ك", tipAr: "خط رأسي وأفقي على السطر مع همزة كاف صغيرة.", words: [{ en: "كتاب", ar: "Book", phonetic: "كِتاب" }, { en: "كوب", ar: "Cup", phonetic: "كوب" }] },
  { upper: "ل", lower: "ل", nameAr: "لام", soundAr: "ل", tipAr: "خط عمودي طويل ينتهي بكأس أسفل السطر.", words: [{ en: "ليمون", ar: "Lemon", phonetic: "لَيمون" }, { en: "ليل", ar: "Night", phonetic: "لَيل" }] },
  { upper: "م", lower: "م", nameAr: "ميم", soundAr: "م", tipAr: "عقدة دائرية صغيرة تنزل بخط مستقيم.", words: [{ en: "ماء", ar: "Water", phonetic: "ماء" }, { en: "مدرسة", ar: "School", phonetic: "مَدرَسة" }] },
  { upper: "ن", lower: "ن", nameAr: "نون", soundAr: "ن", tipAr: "كأس عميق بنقطة واحدة في الوسط.", words: [{ en: "نجمة", ar: "Star", phonetic: "نَجمة" }, { en: "نهر", ar: "River", phonetic: "نَهر" }] },
  { upper: "ه", lower: "هـ", nameAr: "هاء", soundAr: "هـ", tipAr: "شكل حلقي متداخل يستقر على السطر.", words: [{ en: "هلال", ar: "Crescent", phonetic: "هِلال" }, { en: "هدية", ar: "Gift", phonetic: "هَدِيّة" }] },
  { upper: "و", lower: "و", nameAr: "واو", soundAr: "و", tipAr: "رأس دائري صغير وذيل ينزل تحت السطر.", words: [{ en: "وردة", ar: "Rose", phonetic: "وَردة" }, { en: "وقت", ar: "Time", phonetic: "وَقت" }] },
  { upper: "ي", lower: "ي", nameAr: "ياء", soundAr: "ي", tipAr: "منحنى لطيف ينزل تحت السطر بنقطتين في الأسفل.", words: [{ en: "يد", ar: "Hand", phonetic: "يَد" }, { en: "يوم", ar: "Day", phonetic: "يَوم" }] },
];

export const AR_PRACTICE_WORDS: PracticeItem[] = [
  { id: "ar-w-1", text: "تفاحة", meaning: "Apple · فاكهة", pron: "تُفّاحة", mode: "word", visualEmoji: "🍎", visualLabel: "تفاحة" },
  { id: "ar-w-2", text: "كتاب", meaning: "Book · للقراءة", pron: "كِتاب", mode: "word", visualEmoji: "📖", visualLabel: "كتاب" },
  { id: "ar-w-3", text: "شمس", meaning: "Sun · في السماء", pron: "شَمس", mode: "word", visualEmoji: "☀️", visualLabel: "شمس" },
  { id: "ar-w-4", text: "قمر", meaning: "Moon · في الليل", pron: "قَمَر", mode: "word", visualEmoji: "🌙", visualLabel: "قمر" },
  { id: "ar-w-5", text: "بيت", meaning: "House · منزل", pron: "بَيت", mode: "word", visualEmoji: "🏠", visualLabel: "بيت" },
  { id: "ar-w-6", text: "قلم", meaning: "Pen · للكتابة", pron: "قَلَم", mode: "word", visualEmoji: "✏️", visualLabel: "قلم" },
  { id: "ar-w-7", text: "ماء", meaning: "Water · للشرب", pron: "ماء", mode: "word", visualEmoji: "💧", visualLabel: "ماء" },
  { id: "ar-w-8", text: "سيارة", meaning: "Car · وسيلة نقل", pron: "سَيّارة", mode: "word", visualEmoji: "🚗", visualLabel: "سيارة" },
  { id: "ar-w-9", text: "قطة", meaning: "Cat · حيوان أليف", pron: "قِطّة", mode: "word", visualEmoji: "🐱", visualLabel: "قطة" },
  { id: "ar-w-10", text: "شجرة", meaning: "Tree · نبات", pron: "شَجَرة", mode: "word", visualEmoji: "🌳", visualLabel: "شجرة" },
  { id: "ar-w-11", text: "زهرة", meaning: "Flower · وردة", pron: "زَهرة", mode: "word", visualEmoji: "🌸", visualLabel: "زهرة" },
  { id: "ar-w-12", text: "ساعة", meaning: "Clock · للوقت", pron: "ساعة", mode: "word", visualEmoji: "⏰", visualLabel: "ساعة" },
  { id: "ar-w-13", text: "مفتاح", meaning: "Key · للباب", pron: "مِفتاح", mode: "word", visualEmoji: "🔑", visualLabel: "مفتاح" },
  { id: "ar-w-14", text: "نجمة", meaning: "Star · مضيئة", pron: "نَجمة", mode: "word", visualEmoji: "⭐", visualLabel: "نجمة" },
  { id: "ar-w-15", text: "قهوة", meaning: "Coffee · مشروب", pron: "قَهوة", mode: "word", visualEmoji: "☕", visualLabel: "قهوة" },
  { id: "ar-w-16", text: "مدرسة", meaning: "School · للتعلم", pron: "مَدرَسة", mode: "word", visualEmoji: "🏫", visualLabel: "مدرسة" },
];

export const AR_PRACTICE_SENTENCES: PracticeItem[] = [
  { id: "ar-s-1", text: "السلام عليكم", meaning: "تحية الإسلام والترحيب", mode: "sentence" },
  { id: "ar-s-2", text: "صباح الخير", meaning: "تحية الصباح الجميل", mode: "sentence" },
  { id: "ar-s-3", text: "أحب القراءة كل يوم", meaning: "عادة يومية مفيدة", mode: "sentence" },
  { id: "ar-s-4", text: "الكتاب على الطاولة", meaning: "وصف مكان الشيء", mode: "sentence" },
  { id: "ar-s-5", text: "أتعلم لغة جديدة", meaning: "جملة عن التعلم", mode: "sentence" },
  { id: "ar-s-6", text: "شكراً جزيلاً لك", meaning: "تعبير عن الامتنان", mode: "sentence" },
  { id: "ar-s-7", text: "الطقس جميل اليوم", meaning: "وصف الجو", mode: "sentence" },
  { id: "ar-s-8", text: "أريد كوب ماء", meaning: "طلب بسيط مهذب", mode: "sentence" },
];

const FALLBACK_SENTENCES_BY_LANG: Record<string, Array<{ text: string; meaning: string }>> = {
  en: [
    { text: "Good morning", meaning: "صباح الخير" },
    { text: "How are you today?", meaning: "كيف حالك اليوم؟" },
    { text: "I love learning languages.", meaning: "أحب تعلّم اللغات." },
    { text: "The book is on the table.", meaning: "الكتاب على الطاولة." },
    { text: "Thank you very much.", meaning: "شكراً جزيلاً لك." },
    { text: "Can I have some water?", meaning: "هل يمكنني الحصول على بعض الماء؟" },
  ],
  "en-gb": [
    { text: "Good morning", meaning: "صباح الخير" },
    { text: "Could I have a cup of tea?", meaning: "هل يمكنني الحصول على كوب شاي؟" },
    { text: "The weather is lovely today.", meaning: "الطقس جميل جداً اليوم." },
    { text: "Thank you very much.", meaning: "شكراً جزيلاً." },
  ],
  fa: [
    { text: "سلام صبح بخیر", meaning: "مرحباً، صباح الخير" },
    { text: "حال شما چطور است؟", meaning: "كيف حالك؟" },
    { text: "من زبان جدید یاد می‌گیرم.", meaning: "أنا أتعلم لغة جديدة." },
    { text: "خیلی ممنون از شما", meaning: "شكراً جزيلاً لك" },
  ],
  fr: [
    { text: "Bonjour mon ami", meaning: "صباح الخير يا صديقي" },
    { text: "Comment allez-vous ?", meaning: "كيف حالك؟" },
    { text: "J'aime lire des livres.", meaning: "أحب قراءة الكتب." },
    { text: "Merci beaucoup.", meaning: "شكراً جزيلاً." },
  ],
  es: [
    { text: "Buenos días", meaning: "صباح الخير" },
    { text: "¿Cómo estás hoy?", meaning: "كيف حالك اليوم؟" },
    { text: "Me gusta aprender idiomas.", meaning: "أحب تعلم اللغات." },
    { text: "Muchas gracias.", meaning: "شكراً جزيلاً." },
  ],
  de: [
    { text: "Guten Morgen", meaning: "صباح الخير" },
    { text: "Wie geht es dir?", meaning: "كيف حالك؟" },
    { text: "Ich lerne gerne Sprachen.", meaning: "أحب تعلم اللغات." },
    { text: "Vielen Dank.", meaning: "شكراً جزيلاً." },
  ],
  it: [
    { text: "Buongiorno a tutti", meaning: "صباح الخير للجميع" },
    { text: "Come stai oggi?", meaning: "كيف حالك اليوم؟" },
    { text: "Mi piace leggere.", meaning: "أحب القراءة." },
    { text: "Grazie mille.", meaning: "ألف شكر." },
  ],
  tr: [
    { text: "Günaydın arkadaşım", meaning: "صباح الخير يا صديقي" },
    { text: "Bugün nasılsın?", meaning: "كيف حالك اليوم؟" },
    { text: "Kitap okumayı seviyorum.", meaning: "أحب قراءة الكتب." },
    { text: "Çok teşekkür ederim.", meaning: "شكراً جزيلاً لك." },
  ],
  ru: [
    { text: "Доброе утро", meaning: "صباح الخير" },
    { text: "Как ваши дела?", meaning: "كيف حالكم؟" },
    { text: "Я люблю читать книги.", meaning: "أحب قراءة الكتب." },
    { text: "Большое спасибо.", meaning: "شكراً جزيلاً." },
  ],
  ja: [
    { text: "おはようございます", meaning: "صباح الخير" },
    { text: "お元気ですか", meaning: "كيف حالك؟" },
    { text: "日本語を勉強します", meaning: "أدرس اللغة اليابانية" },
    { text: "ありがとうございます", meaning: "شكراً جزيلاً" },
  ],
  zh: [
    { text: "早上好", meaning: "صباح الخير" },
    { text: "你好吗？", meaning: "كيف حالك؟" },
    { text: "我喜欢学习语言。", meaning: "أحب تعلم اللغات." },
    { text: "非常感谢。", meaning: "شكراً جزيلاً." },
  ],
  ko: [
    { text: "좋은 아침이에요", meaning: "صباح الخير" },
    { text: "오늘 기분이 어때요?", meaning: "كيف حالك اليوم؟" },
    { text: "한국어를 공부해요.", meaning: "أدرس اللغة الكورية." },
    { text: "정말 감사합니다.", meaning: "شكراً جزيلاً." },
  ],
  pt: [
    { text: "Bom dia, meu amigo", meaning: "صباح الخير يا صديقي" },
    { text: "Como você está hoje?", meaning: "كيف حالك اليوم؟" },
    { text: "Eu gosto de ler livros.", meaning: "أحب قراءة الكتب." },
    { text: "Muito obrigado.", meaning: "شكراً جزيلاً." },
  ],
  hi: [
    { text: "नमस्ते, सुप्रभात", meaning: "مرحباً، صباح الخير" },
    { text: "आज आप कैसे हैं?", meaning: "كيف حالك اليوم؟" },
    { text: "मुझे नई भाषा सीखना पसंद है।", meaning: "أحب تعلم لغة جديدة." },
    { text: "बहुत धन्यवाद।", meaning: "شكراً جزيلاً." },
  ],
  ur: [
    { text: "السلام علیکم، صبح بخیر", meaning: "مرحباً، صباح الخير" },
    { text: "آج آپ کیسے ہیں؟", meaning: "كيف حالك اليوم؟" },
    { text: "مجھے کتابیں پڑھنا پسند ہے۔", meaning: "أحب قراءة الكتب." },
    { text: "بہت شکریہ۔", meaning: "شكراً جزيلاً." },
  ],
  id: [
    { text: "Selamat pagi teman", meaning: "صباح الخير يا صديقي" },
    { text: "Apa kabar hari ini?", meaning: "كيف حالك اليوم؟" },
    { text: "Saya suka belajar bahasa baru.", meaning: "أحب تعلم لغة جديدة." },
    { text: "Terima kasih banyak.", meaning: "شكراً جزيلاً." },
  ],
  bn: [
    { text: "সুপ্রভাত বন্ধু", meaning: "صباح الخير يا صديقي" },
    { text: "আজ আপনি কেমন আছেন?", meaning: "كيف حالك اليوم؟" },
    { text: "আমি নতুন ভাষা শিখতে ভালোবাসি।", meaning: "أحب تعلم لغة جديدة." },
    { text: "অনেক ধন্যবাদ।", meaning: "شكراً جزيلاً." },
  ],
  vi: [
    { text: "Chào buổi sáng bạn tôi", meaning: "صباح الخير يا صديقي" },
    { text: "Hôm nay bạn khỏe không?", meaning: "كيف حالك اليوم؟" },
    { text: "Tôi thích học ngoại ngữ.", meaning: "أحب تعلم اللغات." },
    { text: "Cảm ơn bạn rất nhiều.", meaning: "شكراً جزيلاً لك." },
  ],
  sw: [
    { text: "Habari za asubuhi rafiki", meaning: "صباح الخير يا صديقي" },
    { text: "Habari yako leo?", meaning: "كيف حالك اليوم؟" },
    { text: "Ninapenda kujifunza lugha mpya.", meaning: "أحب تعلم لغة جديدة." },
    { text: "Asante sana.", meaning: "شكراً جزيلاً." },
  ],
  tl: [
    { text: "Magandang umaga kaibigan", meaning: "صباح الخير يا صديقي" },
    { text: "Kumusta ka ngayon?", meaning: "كيف حالك اليوم؟" },
    { text: "Gusto kong mag-aral ng wika.", meaning: "أحب دراسة اللغات." },
    { text: "Maraming salamat.", meaning: "شكراً جزيلاً." },
  ],
  nl: [
    { text: "Goedemorgen mijn vriend", meaning: "صباح الخير يا صديقي" },
    { text: "Hoe gaat het vandaag?", meaning: "كيف حالك اليوم؟" },
    { text: "Ik leer graag nieuwe talen.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Hartelijk bedankt.", meaning: "شكراً جزيلاً." },
  ],
  sv: [
    { text: "God morgon min vän", meaning: "صباح الخير يا صديقي" },
    { text: "Hur mår du idag?", meaning: "كيف حالك اليوم؟" },
    { text: "Jag tycker om att läsa böcker.", meaning: "أحب قراءة الكتب." },
    { text: "Tack så mycket.", meaning: "شكراً جزيلاً." },
  ],
  pl: [
    { text: "Dzień dobry przyjacielu", meaning: "صباح الخير يا صديقي" },
    { text: "Jak się dzisiaj masz?", meaning: "كيف حالك اليوم؟" },
    { text: "Lubię uczyć się języków.", meaning: "أحب تعلم اللغات." },
    { text: "Bardzo dziękuję.", meaning: "شكراً جزيلاً." },
  ],
  el: [
    { text: "Καλημέρα φίλε μου", meaning: "صباح الخير يا صديقي" },
    { text: "Πώς είσαι σήμερα;", meaning: "كيف حالك اليوم؟" },
    { text: "Μου αρέσει να διαβάζω βιβλία.", meaning: "أحب قراءة الكتب." },
    { text: "Ευχαριστώ πολύ.", meaning: "شكراً جزيلاً." },
  ],
  uk: [
    { text: "Доброго ранку, друже", meaning: "صباح الخير يا صديقي" },
    { text: "Як ти сьогодні?", meaning: "كيف حالك اليوم؟" },
    { text: "Я люблю вивчати мови.", meaning: "أحب تعلم اللغات." },
    { text: "Дуже дякую.", meaning: "شكراً جزيلاً." },
  ],
  ro: [
    { text: "Bună dimineața, prietene", meaning: "صباح الخير يا صديقي" },
    { text: "Ce mai faci astăzi?", meaning: "كيف حالك اليوم؟" },
    { text: "Îmi place să citesc cărți.", meaning: "أحب قراءة الكتب." },
    { text: "Mulțumesc foarte mult.", meaning: "شكراً جزيلاً." },
  ],
  th: [
    { text: "สวัสดีตอนเช้าเพื่อน", meaning: "صباح الخير يا صديقي" },
    { text: "วันนี้คุณสบายดีไหม", meaning: "كيف حالك اليوم؟" },
    { text: "ฉันชอบเรียนภาษาใหม่", meaning: "أحب تعلم لغة جديدة." },
    { text: "ขอบคุณมากครับ", meaning: "شكراً جزيلاً." },
  ],
  ms: [
    { text: "Selamat pagi sahabatku", meaning: "صباح الخير يا صديقي" },
    { text: "Apa khabar hari ini?", meaning: "كيف حالك اليوم؟" },
    { text: "Saya suka belajar bahasa baharu.", meaning: "أحب تعلم لغة جديدة." },
    { text: "Terima kasih banyak.", meaning: "شكراً جزيلاً." },
  ],
  no: [
    { text: "God morgen min venn", meaning: "صباح الخير يا صديقي" },
    { text: "Hvordan har du det i dag?", meaning: "كيف حالك اليوم؟" },
    { text: "Jeg liker å lese bøker.", meaning: "أحب قراءة الكتب." },
    { text: "Tusen takk.", meaning: "شكراً جزيلاً." },
  ],
  da: [
    { text: "Godmorgen min ven", meaning: "صباح الخير يا صديقي" },
    { text: "Hvordan har du det i dag?", meaning: "كيف حالك اليوم؟" },
    { text: "Jeg elsker at lære nye sprog.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Mange tak.", meaning: "شكراً جزيلاً." },
  ],
  fi: [
    { text: "Hyvää huomenta ystäväni", meaning: "صباح الخير يا صديقي" },
    { text: "Mitä kuuluu tänään?", meaning: "كيف حالك اليوم؟" },
    { text: "Pidän uusien kielten oppimisesta.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Kiitos paljon.", meaning: "شكراً جزيلاً." },
  ],
  cs: [
    { text: "Dobré ráno příteli", meaning: "صباح الخير يا صديقي" },
    { text: "Jak se dnes máš?", meaning: "كيف حالك اليوم؟" },
    { text: "Rád se učím cizí jazyky.", meaning: "أحب تعلم اللغات الأجنبية." },
    { text: "Moc děkuji.", meaning: "شكراً جزيلاً." },
  ],
  hu: [
    { text: "Jó reggelt barátom", meaning: "صباح الخير يا صديقي" },
    { text: "Hogy vagy ma?", meaning: "كيف حالك اليوم؟" },
    { text: "Szeretek új nyelveket tanulni.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Nagyon köszönöm.", meaning: "شكراً جزيلاً." },
  ],
  az: [
    { text: "Sabahın xeyir dostum", meaning: "صباح الخير يا صديقي" },
    { text: "Bu gün necəsən?", meaning: "كيف حالك اليوم؟" },
    { text: "Mən yeni dillər öyrənməyi sevirəm.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Çox sağ olun.", meaning: "شكراً جزيلاً." },
  ],
  uz: [
    { text: "Xayrli tong doʻstim", meaning: "صباح الخير يا صديقي" },
    { text: "Bugun ahvolingiz qanday?", meaning: "كيف حالك اليوم؟" },
    { text: "Men yangi tillarni oʻrganishni yaxshi koʻraman.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Katta rahmat.", meaning: "شكراً جزيلاً." },
  ],
  kk: [
    { text: "Қайырлы таң досым", meaning: "صباح الخير يا صديقي" },
    { text: "Бүгін халіңіз қалай?", meaning: "كيف حالك اليوم؟" },
    { text: "Маған жаңа тілдер үйрену ұнайды.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Көп рақмет.", meaning: "شكراً جزيلاً." },
  ],
  ps: [
    { text: "سهار مو پخیر ملګریه", meaning: "صباح الخير يا صديقي" },
    { text: "نن څنګه یې؟", meaning: "كيف حالك اليوم؟" },
    { text: "زه د نوي ژبو زده کړه خوښوم.", meaning: "أحب تعلم لغات جديدة." },
    { text: "ډیره مننه.", meaning: "شكراً جزيلاً." },
  ],
  am: [
    { text: "እንደምን አደርክ ጓደኛዬ", meaning: "صباح الخير يا صديقي" },
    { text: "ዛሬ እንዴት ነህ?", meaning: "كيف حالك اليوم؟" },
    { text: "አዳዲስ ቋንቋዎችን መማር እወዳለሁ።", meaning: "أحب تعلم لغات جديدة." },
    { text: "በጣም አመሰግናለሁ።", meaning: "شكراً جزيلاً." },
  ],
  ta: [
    { text: "காலை வணக்கம் நண்பரே", meaning: "صباح الخير يا صديقي" },
    { text: "இன்று நீங்கள் எப்படி இருக்கிறீர்கள்?", meaning: "كيف حالك اليوم؟" },
    { text: "புதிய மொழிகளை கற்க எனக்கு பிடிக்கும்.", meaning: "أحب تعلم لغات جديدة." },
    { text: "மிக்க நன்றி.", meaning: "شكراً جزيلاً." },
  ],
  mr: [
    { text: "सुप्रभात मित्रा", meaning: "صباح الخير يا صديقي" },
    { text: "आज तुम्ही कसे आहात?", meaning: "كيف حالك اليوم؟" },
    { text: "मला नवीन भाषा शिकायला आवडते.", meaning: "أحب تعلم لغات جديدة." },
    { text: "खूप धन्यवाद.", meaning: "شكراً جزيلاً." },
  ],
  te: [
    { text: "శుభోదయం మిత్రమా", meaning: "صباح الخير يا صديقي" },
    { text: "ఈరోజు మీరు ఎలా ఉన్నారు?", meaning: "كيف حالك اليوم؟" },
    { text: "కొత్త భాషలు నేర్చుకోవడం నాకు ఇష్టం.", meaning: "أحب تعلم لغات جديدة." },
    { text: "ధన్యవాదాలు.", meaning: "شكراً جزيلاً." },
  ],
  ne: [
    { text: "शुभ प्रभात साथी", meaning: "صباح الخير يا صديقي" },
    { text: "तपाईंलाई कस्तो छ?", meaning: "كيف حالك اليوم؟" },
    { text: "मलाई नयाँ भाषा सिक्न मन पर्छ।", meaning: "أحب تعلم لغات جديدة." },
    { text: "धेरै धन्यवाद।", meaning: "شكراً جزيلاً." },
  ],
  zu: [
    { text: "Sawubona mngane wami", meaning: "صباح الخير يا صديقي" },
    { text: "Unjani namhlanje?", meaning: "كيف حالك اليوم؟" },
    { text: "Ngithanda ukufunda izilimi ezintsha.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Ngiyabonga kakhulu.", meaning: "شكراً جزيلاً." },
  ],
  so: [
    { text: "Subax wanaagsan saaxiib", meaning: "صباح الخير يا صديقي" },
    { text: "Sidee tahay maanta?", meaning: "كيف حالك اليوم؟" },
    { text: "Waxaan jeclahay barashada luqado cusub.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Aad ayaad u mahadsan tahay.", meaning: "شكراً جزيلاً." },
  ],
  af: [
    { text: "Goeiemôre my vriend", meaning: "صباح الخير يا صديقي" },
    { text: "Hoe gaan dit vandag?", meaning: "كيف حالك اليوم؟" },
    { text: "Ek hou daarvan om nuwe tale te leer.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Baie dankie.", meaning: "شكراً جزيلاً." },
  ],
  sr: [
    { text: "Добро јутро пријатељу", meaning: "صباح الخير يا صديقي" },
    { text: "Како сте данас?", meaning: "كيف حالك اليوم؟" },
    { text: "Волим да учим нове језике.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Хвала пуно.", meaning: "شكراً جزيلاً." },
  ],
  bg: [
    { text: "Добро утро приятелю", meaning: "صباح الخير يا صديقي" },
    { text: "Как си днес?", meaning: "كيف حالك اليوم؟" },
    { text: "Обичам да уча нови езици.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Благодаря много.", meaning: "شكراً جزيلاً." },
  ],
  sq: [
    { text: "Mirëmëngjes miku im", meaning: "صباح الخير يا صديقي" },
    { text: "Si jeni sot?", meaning: "كيف حالك اليوم؟" },
    { text: "Më pëlqen të mësoj gjuhë të reja.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Faleminderit shumë.", meaning: "شكراً جزيلاً." },
  ],
  sk: [
    { text: "Dobré ráno priateľu", meaning: "صباح الخير يا صديقي" },
    { text: "Ako sa dnes máte?", meaning: "كيف حالك اليوم؟" },
    { text: "Rád sa učím nové jazyky.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Veľmi pekne ďakujem.", meaning: "شكراً جزيلاً." },
  ],
  ka: [
    { text: "დილა მშვიდობისა მეგობარო", meaning: "صباح الخير يا صديقي" },
    { text: "როგორ ხარ დღეს?", meaning: "كيف حالك اليوم؟" },
    { text: "მიყვარს ახალი ენების სწავლა.", meaning: "أحب تعلم لغات جديدة." },
    { text: "დიდი მადლობა.", meaning: "شكراً جزيلاً." },
  ],
  pcm: [
    { text: "How far my padi", meaning: "أهلاً يا صديقي" },
    { text: "How you dey today?", meaning: "كيف حالك اليوم؟" },
    { text: "I dey learn new language.", meaning: "أتعلم لغة جديدة." },
    { text: "Tenkiu well-well.", meaning: "شكراً جزيلاً." },
  ],
  yue: [
    { text: "早晨，朋友", meaning: "صباح الخير يا صديقي" },
    { text: "你今日好嗎？", meaning: "كيف حالك اليوم؟" },
    { text: "我鍾意學新語言。", meaning: "أحب تعلم لغات جديدة." },
    { text: "多謝晒。", meaning: "شكراً جزيلاً." },
  ],
  gu: [
    { text: "શુભ સવાર મિત્ર", meaning: "صباح الخير يا صديقي" },
    { text: "તમે આજે કેમ છો?", meaning: "كيف حالك اليوم؟" },
    { text: "મને નવી ભાષાઓ શીખવી ગમે છે.", meaning: "أحب تعلم لغات جديدة." },
    { text: "ખૂબ ખૂબ આભાર.", meaning: "شكراً جزيلاً." },
  ],
  kn: [
    { text: "ಶುಭೋದಯ ಸ್ನೇಹಿತ", meaning: "صباح الخير يا صديقي" },
    { text: "ನೀವು ಇಂದು ಹೇಗಿದ್ದೀರಿ?", meaning: "كيف حالك اليوم؟" },
    { text: "ನನಗೆ ಹೊಸ ಭಾಷೆಗಳನ್ನು ಕಲಿಯುವುದು ಇಷ್ಟ.", meaning: "أحب تعلم لغات جديدة." },
    { text: "ತುಂಬಾ ಧನ್ಯವಾದಗಳು.", meaning: "شكراً جزيلاً." },
  ],
  my: [
    { text: "မင်္ဂလာနံနက်ခင်းပါ သူငယ်ချင်း", meaning: "صباح الخير يا صديقي" },
    { text: "ဒီနေ့ နေကောင်းလား", meaning: "كيف حالك اليوم؟" },
    { text: "ဘာသာစကားအသစ်တွေ သင်ရတာ ကြိုက်တယ်။", meaning: "أحب تعلم لغات جديدة." },
    { text: "ကျေးဇူးအများကြီးတင်ပါတယ်။", meaning: "شكراً جزيلاً." },
  ],
  ml: [
    { text: "സുപ്രഭാതം സുഹൃത്തേ", meaning: "صباح الخير يا صديقي" },
    { text: "ഇന്ന് സുഖമാണോ?", meaning: "كيف حالك اليوم؟" },
    { text: "പുതിയ ഭാഷകൾ പഠിക്കാൻ എനിക്ക് ഇഷ്ടമാണ്.", meaning: "أحب تعلم لغات جديدة." },
    { text: "വളരെ നന്ദി.", meaning: "شكراً جزيلاً." },
  ],
  km: [
    { text: "អរុណសួស្តី មិត្តភក្តិ", meaning: "صباح الخير يا صديقي" },
    { text: "តើអ្នកសុខសប្បាយជាទេថ្ងៃនេះ?", meaning: "كيف حالك اليوم؟" },
    { text: "ខ្ញុំចូលចិត្តរៀនភាសាថ្មី។", meaning: "أحب تعلم لغات جديدة." },
    { text: "អរគុណច្រើន។", meaning: "شكراً جزيلاً." },
  ],
  si: [
    { text: "සුභ උදෑසනක් මිතුර", meaning: "صباح الخير يا صديقي" },
    { text: "ඔයාට අද කොහොමද?", meaning: "كيف حالك اليوم؟" },
    { text: "මම අලුත් භාෂා ඉගෙන ගන්න කැමතියි.", meaning: "أحب تعلم لغات جديدة." },
    { text: "බොහොම ස්තූතියි.", meaning: "شكراً جزيلاً." },
  ],
  hr: [
    { text: "Dobro jutro prijatelju", meaning: "صباح الخير يا صديقي" },
    { text: "Kako ste danas?", meaning: "كيف حالك اليوم؟" },
    { text: "Volim učiti nove jezike.", meaning: "أحب تعلم لغات جديدة." },
    { text: "Hvala lijepa.", meaning: "شكراً جزيلاً." },
  ],
};

interface VisualMeta {
  emoji: string;
  label: string;
  bg: string;
}

const VISUAL_BY_AR_KEYWORD: Array<{ keywords: string[]; meta: VisualMeta }> = [
  { keywords: ["تفاح", "تفاحة"], meta: { emoji: "🍎", label: "تفاحة", bg: "from-rose-500/15 to-red-500/5" } },
  { keywords: ["ماء", "مياه"], meta: { emoji: "💧", label: "ماء", bg: "from-sky-500/15 to-blue-500/5" } },
  { keywords: ["قهوة"], meta: { emoji: "☕", label: "قهوة", bg: "from-amber-700/15 to-amber-500/5" } },
  { keywords: ["شاي"], meta: { emoji: "🍵", label: "شاي", bg: "from-emerald-500/15 to-green-500/5" } },
  { keywords: ["خبز"], meta: { emoji: "🍞", label: "خبز", bg: "from-amber-500/15 to-yellow-500/5" } },
  { keywords: ["بيت", "منزل"], meta: { emoji: "🏠", label: "بيت", bg: "from-orange-500/15 to-amber-500/5" } },
  { keywords: ["كتاب", "كتب"], meta: { emoji: "📖", label: "كتاب", bg: "from-indigo-500/15 to-blue-500/5" } },
  { keywords: ["قلم"], meta: { emoji: "✏️", label: "قلم", bg: "from-yellow-500/15 to-amber-500/5" } },
  { keywords: ["شمس"], meta: { emoji: "☀️", label: "شمس", bg: "from-amber-400/20 to-orange-400/5" } },
  { keywords: ["قمر"], meta: { emoji: "🌙", label: "قمر", bg: "from-indigo-500/15 to-slate-500/5" } },
  { keywords: ["نجم", "نجمة"], meta: { emoji: "⭐", label: "نجمة", bg: "from-yellow-400/20 to-amber-400/5" } },
  { keywords: ["سيارة"], meta: { emoji: "🚗", label: "سيارة", bg: "from-red-500/15 to-orange-500/5" } },
  { keywords: ["قطة", "قط"], meta: { emoji: "🐱", label: "قطة", bg: "from-amber-500/15 to-orange-500/5" } },
  { keywords: ["كلب"], meta: { emoji: "🐶", label: "كلب", bg: "from-amber-600/15 to-yellow-500/5" } },
  { keywords: ["طائر", "عصفور"], meta: { emoji: "🐦", label: "طائر", bg: "from-sky-500/15 to-cyan-500/5" } },
  { keywords: ["سمك", "سمكة"], meta: { emoji: "🐟", label: "سمكة", bg: "from-cyan-500/15 to-blue-500/5" } },
  { keywords: ["شجرة"], meta: { emoji: "🌳", label: "شجرة", bg: "from-emerald-500/15 to-green-500/5" } },
  { keywords: ["زهرة", "وردة"], meta: { emoji: "🌸", label: "زهرة", bg: "from-pink-500/15 to-rose-500/5" } },
  { keywords: ["مدرسة"], meta: { emoji: "🏫", label: "مدرسة", bg: "from-blue-500/15 to-indigo-500/5" } },
  { keywords: ["مستشفى"], meta: { emoji: "🏥", label: "مستشفى", bg: "from-red-500/15 to-rose-500/5" } },
  { keywords: ["مطار", "طائرة"], meta: { emoji: "✈️", label: "سفر", bg: "from-sky-500/15 to-indigo-500/5" } },
  { keywords: ["ساعة", "وقت"], meta: { emoji: "⏰", label: "وقت", bg: "from-slate-500/15 to-zinc-500/5" } },
  { keywords: ["هاتف"], meta: { emoji: "📱", label: "هاتف", bg: "from-slate-600/15 to-slate-400/5" } },
  { keywords: ["مفتاح"], meta: { emoji: "🔑", label: "مفتاح", bg: "from-yellow-500/15 to-amber-500/5" } },
  { keywords: ["باب"], meta: { emoji: "🚪", label: "باب", bg: "from-amber-700/15 to-orange-500/5" } },
  { keywords: ["نافذة"], meta: { emoji: "🪟", label: "نافذة", bg: "from-sky-500/15 to-blue-400/5" } },
  { keywords: ["طعام", "أكل", "يأكل"], meta: { emoji: "🍽️", label: "طعام", bg: "from-orange-500/15 to-amber-500/5" } },
  { keywords: ["سعيد", "فرح"], meta: { emoji: "😊", label: "سعيد", bg: "from-yellow-400/20 to-amber-400/5" } },
  { keywords: ["مطر"], meta: { emoji: "🌧️", label: "مطر", bg: "from-blue-500/15 to-slate-500/5" } },
  { keywords: ["بحر"], meta: { emoji: "🌊", label: "بحر", bg: "from-cyan-500/15 to-blue-600/5" } },
  { keywords: ["جبل"], meta: { emoji: "⛰️", label: "جبل", bg: "from-stone-500/15 to-emerald-500/5" } },
  { keywords: ["قلب", "حب"], meta: { emoji: "❤️", label: "قلب", bg: "from-rose-500/15 to-red-500/5" } },
  { keywords: ["أحمر"], meta: { emoji: "🔴", label: "أحمر", bg: "from-red-500/15 to-rose-500/5" } },
  { keywords: ["أزرق"], meta: { emoji: "🔵", label: "أزرق", bg: "from-blue-500/15 to-sky-500/5" } },
  { keywords: ["أخضر"], meta: { emoji: "🟢", label: "أخضر", bg: "from-green-500/15 to-emerald-500/5" } },
  { keywords: ["أصفر"], meta: { emoji: "🟡", label: "أصفر", bg: "from-yellow-400/20 to-amber-400/5" } },
  { keywords: ["صباح"], meta: { emoji: "🌅", label: "صباح", bg: "from-orange-400/20 to-amber-300/5" } },
  { keywords: ["ليل"], meta: { emoji: "🌃", label: "ليل", bg: "from-indigo-600/15 to-slate-700/5" } },
  { keywords: ["عائلة", "أب", "أم"], meta: { emoji: "👨‍👩‍👧", label: "عائلة", bg: "from-amber-500/15 to-rose-500/5" } },
  { keywords: ["طبيب"], meta: { emoji: "🩺", label: "طبيب", bg: "from-teal-500/15 to-emerald-500/5" } },
  { keywords: ["معلم", "أستاذ"], meta: { emoji: "👩‍🏫", label: "معلم", bg: "from-indigo-500/15 to-blue-500/5" } },
  { keywords: ["موز"], meta: { emoji: "🍌", label: "موز", bg: "from-yellow-400/20 to-amber-400/5" } },
  { keywords: ["حليب"], meta: { emoji: "🥛", label: "حليب", bg: "from-sky-400/15 to-slate-300/10" } },
  { keywords: ["يد"], meta: { emoji: "✋", label: "يد", bg: "from-amber-500/15 to-orange-400/5" } },
  { keywords: ["عين"], meta: { emoji: "👁️", label: "عين", bg: "from-sky-500/15 to-indigo-500/5" } },
  { keywords: ["نملة"], meta: { emoji: "🐜", label: "نملة", bg: "from-stone-500/15 to-amber-600/5" } },
  { keywords: ["مرحبا", "مرحباً", "سلام"], meta: { emoji: "👋", label: "ترحيب", bg: "from-emerald-500/15 to-teal-500/5" } },
  { keywords: ["شكرا", "شكراً"], meta: { emoji: "🙏", label: "شكر", bg: "from-amber-500/15 to-yellow-500/5" } },
];

export function resolveVisualMeta(meaningAr: string, targetText = ""): VisualMeta {
  const combined = `${meaningAr} ${targetText}`.toLowerCase();
  for (const entry of VISUAL_BY_AR_KEYWORD) {
    if (entry.keywords.some((kw) => combined.includes(kw))) {
      return entry.meta;
    }
  }
  return {
    emoji: "🎧",
    label: "استمع واكتب",
    bg: "from-primary/10 to-secondary/30",
  };
}

export function getTracingLetters(lang: string): PracticeItem[] {
  if (lang === "ar") {
    return AR_ALPHABET_BOARD.map((entry, idx) => ({
      id: `ar-l-${idx}`,
      text: entry.upper,
      meaning: `${entry.nameAr} · ${entry.tipAr}`,
      pron: entry.soundAr,
      mode: "letter",
    }));
  }

  const board = localizeAlphabetBoard(ALPHABET_BOARD, lang);
  return board.map((entry, idx) => {
    const cleanLetter = entry.upper.split("/")[0]?.trim() || entry.upper;
    return {
      id: `${lang}-l-${idx}`,
      text: cleanLetter,
      meaning: `${entry.nameAr} · مثال: ${entry.words[0]?.en ?? ""} (${entry.words[0]?.ar ?? ""})`,
      pron: entry.soundAr,
      mode: "letter",
    };
  });
}

export function getTracingWords(lang: string, remoteWords?: WordTuple[]): PracticeItem[] {
  if (lang === "ar") {
    return AR_PRACTICE_WORDS;
  }

  const items: PracticeItem[] = [];
  const seen = new Set<string>();

  const bank: BeginnerWord[] = localizeBeginnerWordBank(BEGINNER_WORD_BANK, lang);
  for (const w of bank) {
    const clean = w.en.split("/")[0]?.trim() || w.en;
    if (!clean || clean.length > 26 || seen.has(clean.toLowerCase())) continue;
    if (clean.split(/\s+/).length > 2) continue;
    seen.add(clean.toLowerCase());
    const visual = resolveVisualMeta(w.ar, clean);
    items.push({
      id: `lz-${w.id}`,
      text: clean,
      meaning: w.ar,
      pron: w.phonetic,
      mode: "word",
      visualEmoji: visual.emoji,
      visualLabel: visual.label,
      visualBg: visual.bg,
    });
    if (items.length >= 60) break;
  }

  if (remoteWords?.length) {
    for (let i = 0; i < remoteWords.length && items.length < 120; i++) {
      const tuple = remoteWords[i];
      const text = (tuple[0] ?? "").trim();
      if (!text || text.length > 24 || seen.has(text.toLowerCase())) continue;
      seen.add(text.toLowerCase());
      const visual = resolveVisualMeta(tuple[2] ?? "", text);
      items.push({
        id: `dict-${i}-${text}`,
        text,
        pron: localizeClientPhonetic(tuple[1], text, lang),
        meaning: tuple[2],
        mode: "word",
        visualEmoji: visual.emoji,
        visualLabel: visual.label,
        visualBg: visual.bg,
      });
    }
  }

  return items;
}

export function getTracingSentences(
  lang: string,
  remoteSentences?: SentenceItem[],
): PracticeItem[] {
  if (lang === "ar") {
    return AR_PRACTICE_SENTENCES;
  }

  const items: PracticeItem[] = [];
  const seen = new Set<string>();

  if (remoteSentences?.length) {
    for (const s of remoteSentences) {
      const text = s.text.trim();
      if (!text || text.length > 64 || seen.has(text.toLowerCase())) continue;
      seen.add(text.toLowerCase());
      items.push({
        id: `sent-${s.id}`,
        text,
        meaning: s.meaning,
        pron: localizeClientPhonetic(s.pron, text, lang),
        mode: "sentence",
      });
      if (items.length >= 30) break;
    }
  }

  if (items.length === 0) {
    const fallback = FALLBACK_SENTENCES_BY_LANG[lang] ?? FALLBACK_SENTENCES_BY_LANG.en;
    fallback.forEach((s, idx) => {
      items.push({
        id: `fb-${lang}-${idx}`,
        text: s.text,
        meaning: s.meaning,
        mode: "sentence",
      });
    });
  }

  return items;
}

export function getSpellingDeck(
  lang: string,
  remoteWords?: WordTuple[],
  source: "visual" | "dictionary" = "visual",
): PracticeItem[] {
  if (lang === "ar") {
    return AR_PRACTICE_WORDS;
  }

  const board = localizeAlphabetBoard(ALPHABET_BOARD, lang);
  const items: PracticeItem[] = [];
  const seen = new Set<string>();

  if (source === "visual") {
    // Prioritize beginner words that have strong visual pictures
    const bank = localizeBeginnerWordBank(BEGINNER_WORD_BANK, lang);
    const visualFirst: PracticeItem[] = [];
    const otherBeginner: PracticeItem[] = [];

    for (const entry of board) {
      for (const ex of entry.words) {
        const clean = ex.en.split("/")[0]?.trim() || ex.en;
        if (!clean || clean.includes(" ") || seen.has(clean.toLowerCase())) continue;
        const visual = resolveVisualMeta(ex.ar, clean);
        seen.add(clean.toLowerCase());
        const item: PracticeItem = {
          id: `ab-${clean}`,
          text: clean,
          meaning: ex.ar,
          pron: ex.phonetic,
          mode: "word",
          visualEmoji: visual.emoji,
          visualLabel: visual.label,
          visualBg: visual.bg,
        };
        if (visual.emoji !== "🎧") visualFirst.push(item);
        else otherBeginner.push(item);
      }
    }

    for (const w of bank) {
      const clean = w.en.split("/")[0]?.trim() || w.en;
      if (!clean || clean.includes(" ") || clean.length > 18 || seen.has(clean.toLowerCase())) {
        continue;
      }
      seen.add(clean.toLowerCase());
      const visual = resolveVisualMeta(w.ar, clean);
      const item: PracticeItem = {
        id: `bw-${w.id}`,
        text: clean,
        meaning: w.ar,
        pron: w.phonetic,
        mode: "word",
        visualEmoji: visual.emoji,
        visualLabel: visual.label,
        visualBg: visual.bg,
      };
      if (visual.emoji !== "🎧") visualFirst.push(item);
      else otherBeginner.push(item);
    }

    items.push(...visualFirst, ...otherBeginner);
    return items.slice(0, 80);
  }

  // Dictionary mode (A1-A2 clean single words from /api/words)
  if (remoteWords?.length) {
    for (let i = 0; i < remoteWords.length && items.length < 100; i++) {
      const tuple = remoteWords[i];
      const clean = (tuple[0] ?? "").trim();
      if (
        !clean ||
        clean.includes(" ") ||
        clean.length < 2 ||
        clean.length > 16 ||
        seen.has(clean.toLowerCase())
      ) {
        continue;
      }
      seen.add(clean.toLowerCase());
      const visual = resolveVisualMeta(tuple[2] ?? "", clean);
      items.push({
        id: `dict-sp-${i}-${clean}`,
        text: clean,
        pron: localizeClientPhonetic(tuple[1], clean, lang),
        meaning: tuple[2],
        mode: "word",
        visualEmoji: visual.emoji,
        visualLabel: visual.label,
        visualBg: visual.bg,
      });
    }
  }

  if (items.length === 0) {
    return getSpellingDeck(lang, undefined, "visual");
  }
  return items;
}

export function normalizeSpelling(value: string, lang: string): string {
  let normalized = value
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?؟،؛:"«»()[\]]+$/g, "")
    .replace(/^[.,!?؟،؛:"«»()[\]]+/g, "");

  if (lang === "ar" || lang === "fa" || lang === "ur" || lang === "ps") {
    // Strip optional Arabic diacritics (tashkeel) and tatweel for fair comparison
    normalized = normalized
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه");
  } else {
    normalized = normalized.toLowerCase();
  }

  return normalized;
}

export function evaluateSpelling(
  attempt: string,
  target: string,
  lang: string,
): SpellingCheckResult {
  const cleanAttempt = attempt.trim();
  const cleanTarget = target.trim();
  const normAttempt = normalizeSpelling(cleanAttempt, lang);
  const normTarget = normalizeSpelling(cleanTarget, lang);

  const isExact = cleanAttempt === cleanTarget;
  const isCorrect = normAttempt.length > 0 && normAttempt === normTarget;

  let feedbackAr = "";
  if (isExact) {
    feedbackAr = "ممتاز! إملاء صحيح ومطابق تماماً.";
  } else if (isCorrect) {
    feedbackAr = "إجابة صحيحة! أحسنت كتابة الكلمة.";
  } else if (!cleanAttempt) {
    feedbackAr = "اكتب الكلمة أولاً ثم اضغط تحقق.";
  } else {
    feedbackAr = `ليست مطابقة تماماً. الإملاء الصحيح هو: ${cleanTarget}`;
  }

  return {
    isCorrect,
    isExact,
    normalizedAttempt: normAttempt,
    normalizedTarget: normTarget,
    target: cleanTarget,
    attempt: cleanAttempt,
    feedbackAr,
  };
}
