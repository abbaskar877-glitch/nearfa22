import path from "node:path";
import { fileURLToPath } from "node:url";
import type {
  CartoonAction,
  CartoonCharacter,
  CartoonSceneId,
  RealCartoonClipPart,
  RealCartoonCue,
  RealCartoonEpisodeFull,
  RealCartoonEpisodeSummary,
  RealCartoonSeriesMeta,
  RealCartoonsListResponse,
} from "../src/lib/cartoons.ts";
import { isBritishLang, toBritishEnglishText } from "./britishEnglish.ts";
import { FIVE_MIN_LISTENING_SEEDS } from "./listeningFiveMinSeeds.ts";
import {
  cachePath,
  isTargetForeignLang,
  normalizeTargetLang,
  readJsonFile,
  translateUniqueStrings,
  writeJsonFile,
  type SupportedForeignLang,
} from "./targetLangService.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data", "lang-cache");
const LISTENING_SERIES_ID = "daily-listening";

interface SeedCue {
  speaker: "a" | "b";
  action: CartoonAction;
  durSec: number;
  en: string;
  ar: string;
}

interface ListeningEpisodeSeed {
  idx: number;
  level: 0 | 1 | 2 | 3;
  titleEn: string;
  titleAr: string;
  descAr: string;
  scene: CartoonSceneId;
  palette: [string, string, string];
  characters: { a: CartoonCharacter; b: CartoonCharacter };
  lines: SeedCue[];
}

const CHAR_TRAVELER: CartoonCharacter = {
  nameEn: "Adam",
  nameAr: "آدم",
  shirt: "#14b8a6",
  hair: "#ca8a04",
  skin: "#f5cba7",
  pitch: 0.96,
  kind: "human",
  accessory: "glasses",
};

const CHAR_OFFICER: CartoonCharacter = {
  nameEn: "Nadia",
  nameAr: "نادية",
  shirt: "#1e3a8a",
  hair: "#0f172a",
  skin: "#e0ac69",
  pitch: 1.12,
  kind: "human",
  accessory: "hat",
};

const CHAR_BARISTA: CartoonCharacter = {
  nameEn: "Leo",
  nameAr: "ليو",
  shirt: "#b45309",
  hair: "#451a03",
  skin: "#fde8d7",
  pitch: 0.94,
  kind: "chef",
  accessory: "none",
};

const CHAR_FRIEND_A: CartoonCharacter = {
  nameEn: "Sara",
  nameAr: "سارة",
  shirt: "#e11d48",
  hair: "#3f1f0e",
  skin: "#f5cba7",
  pitch: 1.15,
  kind: "human",
  accessory: "bow",
};

const CHAR_FRIEND_B: CartoonCharacter = {
  nameEn: "Omar",
  nameAr: "عمر",
  shirt: "#2563eb",
  hair: "#1e293b",
  skin: "#e0ac69",
  pitch: 0.92,
  kind: "human",
  accessory: "none",
};

const LISTENING_SEEDS: ListeningEpisodeSeed[] = [
  {
    idx: 1,
    level: 0,
    titleEn: "At the Airport: Passport Control",
    titleAr: "في المطار: جواز السفر",
    descAr: "حوار واقعي عند نقطة الجوازات في المطار",
    scene: "detective-express",
    palette: ["#bfdbfe", "#1d4ed8", "#0f172a"],
    characters: { a: CHAR_OFFICER, b: CHAR_TRAVELER },
    lines: [
      { speaker: "a", action: "wave", durSec: 2.5, en: "Good afternoon.", ar: "مساء الخير." },
      { speaker: "a", action: "point", durSec: 3.2, en: "Your passport, please.", ar: "جواز سفرك، من فضلك." },
      { speaker: "b", action: "talk", durSec: 2.8, en: "Yes, here it is.", ar: "نعم، تفضلي هذا هو." },
      { speaker: "a", action: "examine", durSec: 3.0, en: "Where are you coming from?", ar: "من أين أنت قادم؟" },
      { speaker: "b", action: "happy", durSec: 3.2, en: "I am coming from Baghdad.", ar: "أنا قادم من بغداد." },
      { speaker: "a", action: "talk", durSec: 3.2, en: "How long will you stay here?", ar: "كم ستبقى هنا؟" },
      { speaker: "b", action: "talk", durSec: 2.8, en: "For five days.", ar: "لمدة خمسة أيام." },
      { speaker: "a", action: "happy", durSec: 2.8, en: "Welcome and enjoy your trip!", ar: "أهلاً بك واستمتع برحلتك!" },
    ],
  },
  {
    idx: 2,
    level: 0,
    titleEn: "At the Cafe: Ordering Coffee",
    titleAr: "في المقهى: طلب القهوة",
    descAr: "طلب القهوة والحلويات بلباقة في المقهى",
    scene: "paris-bistro",
    palette: ["#fde68a", "#b45309", "#29180c"],
    characters: { a: CHAR_BARISTA, b: CHAR_FRIEND_A },
    lines: [
      { speaker: "a", action: "wave", durSec: 2.6, en: "Hello, welcome to our cafe.", ar: "مرحباً، أهلاً بك في مقهانا." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "Hi! A black coffee, please.", ar: "مرحباً! قهوة سوداء، من فضلك." },
      { speaker: "a", action: "talk", durSec: 3.0, en: "Would you like sugar or milk?", ar: "هل تودين سكراً أو حليباً؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Just a little milk, thank you.", ar: "قليلاً من الحليب فقط، شكراً لك." },
      { speaker: "a", action: "point", durSec: 3.2, en: "Would you also like fresh cake?", ar: "هل ترغبين أيضاً بكعكة طازجة؟" },
      { speaker: "b", action: "happy", durSec: 3.0, en: "Yes, one piece of chocolate cake.", ar: "نعم، قطعة من كعكة الشوكولاتة." },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Right away. Have a seat!", ar: "حالاً. تفضلي بالجلوس!" },
    ],
  },
  {
    idx: 3,
    level: 0,
    titleEn: "Taking a City Taxi",
    titleAr: "سيارة الأجرة: إلى وسط المدينة",
    descAr: "تحديد الوجهة ومعرفة الأجرة مع سائق التاكسي",
    scene: "racetrack",
    palette: ["#fed7aa", "#ea580c", "#1e293b"],
    characters: { a: CHAR_FRIEND_B, b: CHAR_TRAVELER },
    lines: [
      { speaker: "b", action: "wave", durSec: 2.8, en: "Excuse me, are you free?", ar: "عفواً، هل أنت متاح؟" },
      { speaker: "a", action: "talk", durSec: 3.0, en: "Yes, get in. Where are we going?", ar: "نعم، تفضل بالصعود. إلى أين سنذهب؟" },
      { speaker: "b", action: "point", durSec: 3.2, en: "To the central station, please.", ar: "إلى المحطة المركزية، من فضلك." },
      { speaker: "a", action: "talk", durSec: 3.0, en: "Sure. It takes about fifteen minutes.", ar: "بالتأكيد. يستغرق الطريق خمس عشرة دقيقة." },
      { speaker: "b", action: "think", durSec: 3.0, en: "How much will the ride cost?", ar: "كم ستكون تكلفة التوصيلة؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Around ten dollars with the meter.", ar: "حوالي عشرة دولارات حسب العداد." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Great, thank you very much.", ar: "رائع، شكراً جزيلاً لك." },
    ],
  },
  {
    idx: 4,
    level: 0,
    titleEn: "Hotel Check-In",
    titleAr: "في الفندق: تسجيل الدخول",
    descAr: "تأكيد حجز الغرفة واستلام المفتاح",
    scene: "royal-clock",
    palette: ["#ddd6fe", "#6d28d9", "#1e1b4b"],
    characters: { a: CHAR_OFFICER, b: CHAR_FRIEND_A },
    lines: [
      { speaker: "a", action: "wave", durSec: 2.8, en: "Good evening. How can I help you?", ar: "مساء الخير. كيف يمكنني مساعدتك؟" },
      { speaker: "b", action: "talk", durSec: 3.2, en: "I have a reservation for two nights.", ar: "لدي حجز لليلتين." },
      { speaker: "a", action: "examine", durSec: 3.0, en: "May I have your full name?", ar: "هل يمكنني معرفة اسمك الكامل؟" },
      { speaker: "b", action: "talk", durSec: 2.8, en: "My name is Sara Karim.", ar: "اسمي سارة كريم." },
      { speaker: "a", action: "happy", durSec: 3.4, en: "Found it! Room 304 on the third floor.", ar: "وجدته! الغرفة ٣٠٤ في الطابق الثالث." },
      { speaker: "b", action: "think", durSec: 3.0, en: "What time is breakfast served?", ar: "متى يتم تقديم الإفطار؟" },
      { speaker: "a", action: "talk", durSec: 3.2, en: "From seven until ten in the morning.", ar: "من السابعة حتى العاشرة صباحاً." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Thank you, have a good night.", ar: "شكراً لك، ليلة سعيدة." },
    ],
  },
  {
    idx: 5,
    level: 0,
    titleEn: "At the Restaurant",
    titleAr: "في المطعم: طلب الطعام",
    descAr: "قراءة القائمة وطلب وجبة الغداء مع الفاتورة",
    scene: "kitchen-chase",
    palette: ["#fef08a", "#ca8a04", "#3b0764"],
    characters: { a: CHAR_BARISTA, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "b", action: "wave", durSec: 2.8, en: "May I see the menu, please?", ar: "هل يمكنني رؤية قائمة الطعام، من فضلك؟" },
      { speaker: "a", action: "point", durSec: 3.0, en: "Here is today's menu.", ar: "تفضل، هذه قائمة اليوم." },
      { speaker: "b", action: "think", durSec: 3.0, en: "What do you recommend?", ar: "بماذا تنصحني؟" },
      { speaker: "a", action: "happy", durSec: 3.2, en: "The grilled fish is very fresh.", ar: "السمك المشوي طازج جداً." },
      { speaker: "b", action: "talk", durSec: 3.2, en: "I will take that with fresh salad.", ar: "سآخذ ذلك مع سلطة طازجة." },
      { speaker: "a", action: "talk", durSec: 3.0, en: "Anything to drink with your meal?", ar: "أي مشروب مع وجبتك؟" },
      { speaker: "b", action: "drink", durSec: 2.8, en: "Just cold water, please.", ar: "ماء بارد فقط، من فضلك." },
      { speaker: "b", action: "wave", durSec: 2.8, en: "Everything was delicious! The bill, please.", ar: "كان كل شيء لذيذاً! الحساب، من فضلك." },
    ],
  },
  {
    idx: 6,
    level: 0,
    titleEn: "Shopping at the Market",
    titleAr: "في السوق: شراء الملابس",
    descAr: "السؤال عن المقاس والسعر عند التسوق",
    scene: "magic-bazaar",
    palette: ["#fbcfe8", "#be185d", "#31102f"],
    characters: { a: CHAR_FRIEND_A, b: CHAR_TRAVELER },
    lines: [
      { speaker: "a", action: "wave", durSec: 2.8, en: "Welcome! What are you looking for?", ar: "أهلاً! عمّ تبحث؟" },
      { speaker: "b", action: "point", durSec: 3.0, en: "I like this blue jacket.", ar: "أعجبني هذا الجاكيت الأزرق." },
      { speaker: "a", action: "examine", durSec: 3.0, en: "What size do you wear?", ar: "ما هو مقاسك؟" },
      { speaker: "b", action: "talk", durSec: 2.8, en: "Medium, please.", ar: "متوسط، من فضلك." },
      { speaker: "a", action: "happy", durSec: 3.0, en: "You can try it on right over there.", ar: "يمكنك تجربته هناك." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "It fits really well. How much is it?", ar: "مقاسه مناسب جداً. بكم هو؟" },
      { speaker: "a", action: "talk", durSec: 3.0, en: "It is forty dollars today.", ar: "سعره أربعون دولاراً اليوم." },
      { speaker: "b", action: "happy", durSec: 2.6, en: "I will take it. Thank you!", ar: "سآخذه. شكراً لك!" },
    ],
  },
  {
    idx: 7,
    level: 0,
    titleEn: "At the Bakery",
    titleAr: "في المخبز: الخبز والمعجنات",
    descAr: "شراء الخبز الطازج والفطائر الصباحية",
    scene: "paris-bistro",
    palette: ["#fde68a", "#d97706", "#29180c"],
    characters: { a: CHAR_BARISTA, b: CHAR_TRAVELER },
    lines: [
      { speaker: "a", action: "wave", durSec: 2.8, en: "Good morning! Everything is fresh out of the oven.", ar: "صباح الخير! كل شيء طازج من الفرن." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "It smells wonderful in here!", ar: "الرائحة رائعة جداً هنا!" },
      { speaker: "b", action: "point", durSec: 3.0, en: "Two warm baguettes, please.", ar: "رغيفين دافئين من الخبز الفرنسي، من فضلك." },
      { speaker: "a", action: "talk", durSec: 3.0, en: "Would you like butter croissants too?", ar: "هل ترغب بكرواسان بالزبدة أيضاً؟" },
      { speaker: "b", action: "happy", durSec: 3.0, en: "Yes, three croissants for breakfast.", ar: "نعم، ثلاث حبات كرواسان للإفطار." },
      { speaker: "a", action: "talk", durSec: 2.8, en: "That will be six dollars total.", ar: "المجموع ستة دولارات." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Here you go. Have a lovely morning!", ar: "تفضل. صباحاً سعيداً!" },
    ],
  },
  {
    idx: 8,
    level: 0,
    titleEn: "At the Bus Stop",
    titleAr: "عند محطة الحافلات",
    descAr: "معرفة رقم الحافلة وموعد الوصول",
    scene: "lantern-plaza",
    palette: ["#bae6fd", "#0284c7", "#0f172a"],
    characters: { a: CHAR_FRIEND_B, b: CHAR_FRIEND_A },
    lines: [
      { speaker: "b", action: "wave", durSec: 2.8, en: "Excuse me, does this bus stop at the mall?", ar: "عفواً، هل تتوقف هذه الحافلة عند المركز التجاري؟" },
      { speaker: "a", action: "talk", durSec: 3.0, en: "No, take bus number twelve instead.", ar: "لا، استقلي الحافلة رقم اثني عشر بدلاً منها." },
      { speaker: "b", action: "think", durSec: 2.8, en: "How often does bus twelve arrive?", ar: "كل كم دقيقة تصل الحافلة رقم اثني عشر؟" },
      { speaker: "a", action: "point", durSec: 3.0, en: "Every ten minutes during the day.", ar: "كل عشر دقائق خلال النهار." },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Where can I buy a bus ticket?", ar: "أين يمكنني شراء تذكرة الحافلة؟" },
      { speaker: "a", action: "happy", durSec: 3.2, en: "Right inside the bus from the driver.", ar: "داخل الحافلة مباشرة من السائق." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Thank you! Oh, there it comes now.", ar: "شكراً لك! ها قد جاءت الآن." },
    ],
  },
  {
    idx: 9,
    level: 0,
    titleEn: "Introducing Yourself in Class",
    titleAr: "التعريف بالنفس في الصف",
    descAr: "التعرف على المعلم والطلاب الجدد",
    scene: "elmore-school",
    palette: ["#fed7aa", "#ea580c", "#1e1b4b"],
    characters: { a: CHAR_OFFICER, b: CHAR_FRIEND_A },
    lines: [
      { speaker: "a", action: "wave", durSec: 2.8, en: "Welcome everyone to our morning class!", ar: "أهلاً بالجميع في درسنا الصباحي!" },
      { speaker: "a", action: "point", durSec: 3.0, en: "Let us introduce ourselves first.", ar: "دعونا نعرّف بأنفسنا أولاً." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "Hello! My name is Sara and I am twenty-two.", ar: "مرحباً! اسمي سارة وعمري اثنان وعشرون عاماً." },
      { speaker: "a", action: "talk", durSec: 3.0, en: "Nice to meet you, Sara. Where do you live?", ar: "تشرفت بك يا سارة. أين تسكنين؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "I live near the river with my family.", ar: "أسكن قرب النهر مع عائلتي." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "I am excited to learn and make new friends.", ar: "أنا متحمسة للتعلم وتكوين صداقات جديدة." },
      { speaker: "a", action: "happy", durSec: 2.8, en: "We are very happy to have you here!", ar: "نحن سعداء جداً بوجودك هنا!" },
    ],
  },
  {
    idx: 10,
    level: 0,
    titleEn: "Asking the Time and Schedule",
    titleAr: "السؤال عن الوقت والموعد",
    descAr: "معرفة الساعة ومواعيد فتح المحلات",
    scene: "royal-clock",
    palette: ["#e0e7ff", "#4338ca", "#1e1b4b"],
    characters: { a: CHAR_TRAVELER, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "a", action: "wave", durSec: 2.8, en: "Excuse me, what time is it now?", ar: "عفواً، كم الساعة الآن؟" },
      { speaker: "b", action: "examine", durSec: 3.0, en: "It is a quarter past nine.", ar: "الساعة التاسعة والربع." },
      { speaker: "a", action: "think", durSec: 3.0, en: "When does the post office open?", ar: "متى يفتح مكتب البريد؟" },
      { speaker: "b", action: "talk", durSec: 3.2, en: "It opens at half past nine every morning.", ar: "يفتح الساعة التاسعة والنصف كل صباح." },
      { speaker: "a", action: "happy", durSec: 2.8, en: "Oh great, I only need to wait fifteen minutes.", ar: "رائع، أحتاج فقط للانتظار خمس عشرة دقيقة." },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Yes, there is a small cafe right across the road.", ar: "نعم، يوجد مقهى صغير عبر الطريق مباشرة." },
      { speaker: "a", action: "happy", durSec: 2.8, en: "Perfect idea! Thanks for letting me know.", ar: "فكرة ممتازة! شكراً لإخباري." },
    ],
  },
  {
    idx: 11,
    level: 1,
    titleEn: "Asking for Directions",
    titleAr: "السؤال عن الطريق",
    descAr: "وصف الاتجاهات نحو الحديقة والمتحف",
    scene: "lantern-plaza",
    palette: ["#fde68a", "#d97706", "#1e1b4b"],
    characters: { a: CHAR_TRAVELER, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "a", action: "wave", durSec: 3.0, en: "Excuse me, where is the city museum?", ar: "عفواً، أين يقع متحف المدينة؟" },
      { speaker: "b", action: "point", durSec: 3.2, en: "Go straight along this street.", ar: "سر مباشرة على طول هذا الشارع." },
      { speaker: "b", action: "point", durSec: 3.2, en: "Then turn left at the traffic light.", ar: "ثم انعطف يساراً عند إشارة المرور." },
      { speaker: "a", action: "think", durSec: 2.8, en: "Is it far from here?", ar: "هل هو بعيد عن هنا؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "No, only five minutes on foot.", ar: "لا، خمس دقائق فقط سيراً على الأقدام." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "You will see it next to the park.", ar: "ستراه بجانب الحديقة." },
      { speaker: "a", action: "happy", durSec: 2.8, en: "Thank you so much for your help!", ar: "شكراً جزيلاً على مساعدتك!" },
    ],
  },
  {
    idx: 12,
    level: 1,
    titleEn: "At the Doctor's Clinic",
    titleAr: "عند الطبيب: الفحص الطبي",
    descAr: "وصف الأعراض الصحية وأخذ النصيحة الطبية",
    scene: "mind-hq",
    palette: ["#ccfbf1", "#0f766e", "#042f2e"],
    characters: { a: CHAR_OFFICER, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "a", action: "talk", durSec: 3.0, en: "Hello, how are you feeling today?", ar: "مرحباً، كيف تشعر اليوم؟" },
      { speaker: "b", action: "think", durSec: 3.2, en: "I have a headache and a mild fever.", ar: "لدي صداع وحمى خفيفة." },
      { speaker: "a", action: "examine", durSec: 3.0, en: "When did the symptoms start?", ar: "متى بدأت الأعراض؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Two days ago, after the rain.", ar: "قبل يومين، بعد المطر." },
      { speaker: "a", action: "talk", durSec: 3.4, en: "Drink plenty of water and rest well.", ar: "اشرب الكثير من الماء واسترح جيداً." },
      { speaker: "a", action: "point", durSec: 3.2, en: "Take this medicine twice a day.", ar: "تناول هذا الدواء مرتين يومياً." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Thank you, doctor. I feel relieved.", ar: "شكراً دكتور، أشعر بالارتياح." },
    ],
  },
  {
    idx: 13,
    level: 1,
    titleEn: "Buying a Train Ticket",
    titleAr: "في محطة القطار: شراء تذكرة",
    descAr: "الاستفسار عن مواعيد القطار وشراء التذكرة",
    scene: "desert-highway",
    palette: ["#fef3c7", "#0284c7", "#0f172a"],
    characters: { a: CHAR_OFFICER, b: CHAR_FRIEND_A },
    lines: [
      { speaker: "b", action: "wave", durSec: 2.8, en: "One return ticket to Paris, please.", ar: "تذكرة ذهاب وعودة إلى باريس، من فضلك." },
      { speaker: "a", action: "examine", durSec: 3.2, en: "The next train leaves at ten thirty.", ar: "القطار التالي يغادر الساعة العاشرة والنصف." },
      { speaker: "b", action: "think", durSec: 2.8, en: "Which platform does it leave from?", ar: "من أي رصيف ينطلق؟" },
      { speaker: "a", action: "point", durSec: 3.0, en: "Platform number four on the right.", ar: "الرصيف رقم أربعة على اليمين." },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Can I pay by credit card?", ar: "هل يمكنني الدفع بالبطاقة البنكية؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Yes, of course. Have a safe journey!", ar: "نعم بالتأكيد. أتمنى لك رحلة آمنة!" },
    ],
  },
  {
    idx: 14,
    level: 1,
    titleEn: "Meeting a New Friend",
    titleAr: "التعارف: صديق جديد",
    descAr: "حوار لطيف للتعارف والتحدث عن الهوايات",
    scene: "clubhouse",
    palette: ["#bbf7d0", "#16a34a", "#052e16"],
    characters: { a: CHAR_FRIEND_A, b: CHAR_TRAVELER },
    lines: [
      { speaker: "a", action: "wave", durSec: 2.8, en: "Hi! Are you new in this neighborhood?", ar: "مرحباً! هل أنت جديد في هذا الحي؟" },
      { speaker: "b", action: "happy", durSec: 3.0, en: "Yes, I moved here last week.", ar: "نعم، انتقلت إلى هنا الأسبوع الماضي." },
      { speaker: "a", action: "talk", durSec: 2.8, en: "Welcome! What is your name?", ar: "أهلاً بك! ما اسمك؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "I am Adam, nice to meet you.", ar: "أنا آدم، تشرفت بلقائك." },
      { speaker: "a", action: "happy", durSec: 3.0, en: "What do you like doing in your free time?", ar: "ماذا تحب أن تفعل في وقت فراغك؟" },
      { speaker: "b", action: "happy", durSec: 3.2, en: "I love reading, photography, and hiking.", ar: "أحب القراءة والتصوير والمشي في الطبيعة." },
      { speaker: "a", action: "wave", durSec: 3.0, en: "Let us grab coffee together soon!", ar: "لنحتسِ القهوة معاً قريباً!" },
    ],
  },
  {
    idx: 15,
    level: 1,
    titleEn: "At the Grocery Store",
    titleAr: "في المتجر: الخضار والفواكه",
    descAr: "شراء الفواكه الطازجة وسؤال البائع عن الأسعار",
    scene: "honey-woods",
    palette: ["#fef08a", "#65a30d", "#1a2e05"],
    characters: { a: CHAR_BARISTA, b: CHAR_FRIEND_A },
    lines: [
      { speaker: "b", action: "point", durSec: 3.0, en: "Good morning! Are these apples sweet?", ar: "صباح الخير! هل هذا التفاح حلو؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Yes, they arrived fresh this morning.", ar: "نعم، وصل طازجاً هذا الصباح." },
      { speaker: "b", action: "talk", durSec: 3.0, en: "I need two kilos of red apples.", ar: "أحتاج كيلوغرامين من التفاح الأحمر." },
      { speaker: "a", action: "talk", durSec: 2.8, en: "Do you need anything else?", ar: "هل تحتاجين أي شيء آخر؟" },
      { speaker: "b", action: "point", durSec: 3.0, en: "A bunch of bananas and fresh bread.", ar: "عنقود موز وخبزاً طازجاً." },
      { speaker: "a", action: "happy", durSec: 2.8, en: "All packed! Here is your bag.", ar: "كل شيء جاهز! تفضلي كيسك." },
    ],
  },
  {
    idx: 16,
    level: 1,
    titleEn: "At the Pharmacy",
    titleAr: "في الصيدلية",
    descAr: "وصف حالة البرد وطلب علاج سريع",
    scene: "enchanted-library",
    palette: ["#e0e7ff", "#4f46e5", "#1e1b4b"],
    characters: { a: CHAR_OFFICER, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "b", action: "wave", durSec: 2.8, en: "Hello, can you help me please?", ar: "مرحباً، هل يمكنك مساعدتي من فضلك؟" },
      { speaker: "a", action: "talk", durSec: 2.8, en: "Of course. What do you need?", ar: "بالطبع. ماذا تحتاج؟" },
      { speaker: "b", action: "think", durSec: 3.0, en: "I have a sore throat and cough.", ar: "أعاني من التهاب الحلق وسعال." },
      { speaker: "a", action: "point", durSec: 3.2, en: "These lozenges and honey syrup help quickly.", ar: "هذه الأقراص وشراب العسل تساعد بسرعة." },
      { speaker: "b", action: "talk", durSec: 2.8, en: "Should I take them after food?", ar: "هل أتناولها بعد الأكل؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Yes, every eight hours after meals.", ar: "نعم، كل ثماني ساعات بعد الوجبات." },
    ],
  },
  {
    idx: 17,
    level: 1,
    titleEn: "At the Post Office",
    titleAr: "في مكتب البريد: إرسال طرد",
    descAr: "وزن الطرد البريدي واختيار الشحن السريع",
    scene: "woodshop",
    palette: ["#fed7aa", "#b45309", "#29180c"],
    characters: { a: CHAR_OFFICER, b: CHAR_TRAVELER },
    lines: [
      { speaker: "b", action: "wave", durSec: 2.8, en: "Good morning. I want to send this parcel.", ar: "صباح الخير. أريد إرسال هذا الطرد." },
      { speaker: "a", action: "examine", durSec: 3.0, en: "Where are you sending it to?", ar: "إلى أين تريد إرساله؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "To Madrid in Spain, please.", ar: "إلى مدريد في إسبانيا، من فضلك." },
      { speaker: "a", action: "talk", durSec: 3.0, en: "Let me weigh it on the scale first.", ar: "دعني أزنه على الميزان أولاً." },
      { speaker: "a", action: "talk", durSec: 3.2, en: "Express delivery arrives in three days.", ar: "التوصيل السريع يصل خلال ثلاثة أيام." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Express is fine. Does it have a tracking number?", ar: "السريع مناسب. هل له رقم تتبع؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Yes, the tracking code is right on your receipt.", ar: "نعم، رمز التتبع موجود مباشرة على إيصالك." },
    ],
  },
  {
    idx: 18,
    level: 1,
    titleEn: "At the Hair Salon",
    titleAr: "في صالون الحلاقة",
    descAr: "طلب قصة شعر مناسبة وتحديد الطول",
    scene: "toy-room",
    palette: ["#fbcfe8", "#db2777", "#31102f"],
    characters: { a: CHAR_BARISTA, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "a", action: "wave", durSec: 2.8, en: "Welcome! Take a seat right here.", ar: "أهلاً بك! تفضل بالجلوس هنا." },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Thank you. Just a light trim today, please.", ar: "شكراً لك. تشذيب خفيف فقط اليوم، من فضلك." },
      { speaker: "a", action: "examine", durSec: 3.0, en: "How short would you like the sides?", ar: "كم قصراً تفضل الجانبين؟" },
      { speaker: "b", action: "point", durSec: 3.0, en: "Keep the top medium and shorten the sides neatly.", ar: "أبقِ الأعلى متوسطاً وقصّر الجانبين بشكل مرتب." },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Got it. Let me know if the length looks good.", ar: "تم. أخبرني إذا كان الطول مناسباً." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "It looks really sharp! Thank you.", ar: "يبدو أنيقاً جداً! شكراً لك." },
    ],
  },
  {
    idx: 19,
    level: 1,
    titleEn: "Returning an Item at the Store",
    titleAr: "إرجاع سلعة أو استبدالها",
    descAr: "استبدال مقاس أو إرجاع منتج مع الإيصال",
    scene: "magic-bazaar",
    palette: ["#ddd6fe", "#7c3aed", "#1e1b4b"],
    characters: { a: CHAR_FRIEND_A, b: CHAR_OFFICER },
    lines: [
      { speaker: "a", action: "wave", durSec: 3.0, en: "Excuse me, I bought these shoes yesterday.", ar: "عفواً، اشتريت هذا الحذاء أمس." },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Sure. Is there a problem with them?", ar: "بالتأكيد. هل هناك مشكلة فيه؟" },
      { speaker: "a", action: "think", durSec: 3.0, en: "They feel a bit tight. Can I exchange the size?", ar: "يبدو ضيقاً قليلاً. هل يمكنني تبديل المقاس؟" },
      { speaker: "b", action: "examine", durSec: 3.0, en: "Do you have the receipt with you?", ar: "هل معك الإيصال؟" },
      { speaker: "a", action: "happy", durSec: 2.8, en: "Yes, here is the receipt and the box.", ar: "نعم، تفضل الإيصال والعلبة." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "Let me bring you one size larger right now.", ar: "دعيني أحضر لك مقاساً أكبر حالاً." },
    ],
  },
  {
    idx: 20,
    level: 1,
    titleEn: "Ordering Food Delivery",
    titleAr: "طلب وجبة توصيل للمنزل",
    descAr: "طلب الطعام عبر الهاتف وإعطاء العنوان",
    scene: "kitchen-chase",
    palette: ["#fed7aa", "#dc2626", "#271005"],
    characters: { a: CHAR_BARISTA, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "a", action: "talk", durSec: 2.8, en: "Hello, Pizza House. Ready for your order!", ar: "مرحباً، بيت البيتزا. جاهزون لطلبك!" },
      { speaker: "b", action: "happy", durSec: 3.0, en: "Hi! One large vegetable pizza for delivery.", ar: "مرحباً! بيتزا خضار كبيرة للتوصيل." },
      { speaker: "a", action: "type", durSec: 3.0, en: "Would you like any drinks or garlic bread?", ar: "هل تود مشروبات أو خبزاً بالثوم؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Just two bottles of sparkling water, please.", ar: "زجاجتي ماء فوار فقط، من فضلك." },
      { speaker: "a", action: "talk", durSec: 3.0, en: "And what is your street address?", ar: "وما هو عنوان منزلك؟" },
      { speaker: "b", action: "point", durSec: 3.2, en: "Twenty-four Green Street, apartment five.", ar: "أربعة وعشرون شارع الأخضر، الشقة خمسة." },
      { speaker: "a", action: "happy", durSec: 2.8, en: "Thank you! Your driver will arrive in twenty-five minutes.", ar: "شكراً لك! سيصل السائق خلال خمس وعشرين دقيقة." },
    ],
  },
  {
    idx: 21,
    level: 2,
    titleEn: "Phone Call: Weekend Plans",
    titleAr: "مكالمة هاتفية: خطة عطلة الأسبوع",
    descAr: "تنسيق موعد للقاء مع صديق عبر الهاتف",
    scene: "balloon-sky",
    palette: ["#bae6fd", "#0284c7", "#0c4a6e"],
    characters: { a: CHAR_FRIEND_A, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "a", action: "wave", durSec: 2.6, en: "Hello Omar, can you hear me clearly?", ar: "مرحباً عمر، هل تسمعني بوضوح؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Yes, loud and clear! How are you?", ar: "نعم، بصوت واضح! كيف حالك؟" },
      { speaker: "a", action: "happy", durSec: 3.2, en: "Are you free this Saturday afternoon?", ar: "هل أنت متفرغ ظهر يوم السبت؟" },
      { speaker: "b", action: "think", durSec: 3.0, en: "I finish work at two, then I am free.", ar: "أنهي العمل الساعة الثانية، وبعدها أنا متفرغ." },
      { speaker: "a", action: "point", durSec: 3.2, en: "Let us meet near the harbor at three.", ar: "لنلتقِ قرب الميناء الساعة الثالثة." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Sounds perfect! See you on Saturday.", ar: "يبدو ممتازاً! أراك يوم السبت." },
    ],
  },
  {
    idx: 22,
    level: 2,
    titleEn: "Talking About the Weather",
    titleAr: "الطقس والفصول",
    descAr: "مناقشة حالة الجو وخطط الخروج",
    scene: "island-boat",
    palette: ["#bae6fd", "#0369a1", "#082f49"],
    characters: { a: CHAR_TRAVELER, b: CHAR_FRIEND_A },
    lines: [
      { speaker: "a", action: "happy", durSec: 3.0, en: "What a sunny and pleasant morning!", ar: "يا له من صباح مشمس ولطيف!" },
      { speaker: "b", action: "talk", durSec: 3.2, en: "Yes, yesterday it was raining all evening.", ar: "نعم، أمس كانت تمطر طوال المساء." },
      { speaker: "a", action: "think", durSec: 3.0, en: "Do you think it will stay warm today?", ar: "هل تظنين أن الجو سيبقى دافئاً اليوم؟" },
      { speaker: "b", action: "point", durSec: 3.2, en: "Maybe a light breeze near the coast.", ar: "ربما نسيم خفيف قرب الساحل." },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Let us bring sunglasses just in case.", ar: "لنحضر نظارات شمسية للاحتياط." },
    ],
  },
  {
    idx: 23,
    level: 2,
    titleEn: "Job Interview Basics",
    titleAr: "مقابلة عمل: التعريف بالنفس",
    descAr: "أسئلة احترافية في مقابلة العمل وكيفية الإجابة بثقة",
    scene: "toy-room",
    palette: ["#e2e8f0", "#334155", "#0f172a"],
    characters: { a: CHAR_OFFICER, b: CHAR_TRAVELER },
    lines: [
      { speaker: "a", action: "wave", durSec: 2.8, en: "Thank you for coming today.", ar: "شكراً لقدومك اليوم." },
      { speaker: "a", action: "talk", durSec: 3.2, en: "Could you briefly tell us about your background?", ar: "هل يمكنك إخبارنا باختصار عن خبرتك؟" },
      { speaker: "b", action: "talk", durSec: 3.4, en: "I have four years of experience in design.", ar: "لدي أربع سنوات من الخبرة في التصميم." },
      { speaker: "a", action: "examine", durSec: 3.0, en: "Why would you like to join our team?", ar: "لماذا ترغب في الانضمام إلى فريقنا؟" },
      { speaker: "b", action: "happy", durSec: 3.4, en: "I admire your projects and love solving challenges.", ar: "أعجبني عملكم وأحب حل التحديات." },
      { speaker: "a", action: "happy", durSec: 3.0, en: "We will contact you early next week.", ar: "سنتواصل معك مطلع الأسبوع القادم." },
    ],
  },
  {
    idx: 24,
    level: 2,
    titleEn: "At the Bank",
    titleAr: "في البنك: فتح حساب",
    descAr: "طلب فتح حساب بنكي والتحقق من الأوراق",
    scene: "royal-clock",
    palette: ["#cbd5e1", "#1e40af", "#0f172a"],
    characters: { a: CHAR_OFFICER, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "b", action: "wave", durSec: 3.0, en: "Good morning. I want to open a savings account.", ar: "صباح الخير. أريد فتح حساب توفير." },
      { speaker: "a", action: "examine", durSec: 3.2, en: "Certainly. Do you have your ID and address?", ar: "بالتأكيد. هل معك هويتك وعنوانك؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Yes, here are both documents.", ar: "نعم، تفضلي كلا المستندين." },
      { speaker: "a", action: "talk", durSec: 3.2, en: "Please sign on the bottom line here.", ar: "يرجى التوقيع على السطر السفلي هنا." },
      { speaker: "b", action: "think", durSec: 3.0, en: "When will my debit card arrive?", ar: "متى ستصل بطاقتي المصرفية؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Within five business days by mail.", ar: "خلال خمسة أيام عمل عبر البريد." },
    ],
  },
  {
    idx: 25,
    level: 2,
    titleEn: "In the Library",
    titleAr: "في المكتبة: استعارة كتاب",
    descAr: "البحث عن كتاب واستعارته لمدة أسبوعين",
    scene: "enchanted-library",
    palette: ["#fde68a", "#7c2d12", "#271005"],
    characters: { a: CHAR_FRIEND_A, b: CHAR_TRAVELER },
    lines: [
      { speaker: "b", action: "talk", durSec: 3.0, en: "Excuse me, where is the history section?", ar: "عفواً، أين قسم التاريخ؟" },
      { speaker: "a", action: "point", durSec: 3.2, en: "On the second floor, right near the window.", ar: "في الطابق الثاني، بجانب النافذة مباشرة." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "Can I borrow two books today?", ar: "هل يمكنني استعارة كتابين اليوم؟" },
      { speaker: "a", action: "talk", durSec: 3.0, en: "Yes, for up to fourteen days.", ar: "نعم، لمدة تصل إلى أربعة عشر يوماً." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Thank you, this is very helpful.", ar: "شكراً لكِ، هذا مفيد جداً." },
    ],
  },
  {
    idx: 26,
    level: 2,
    titleEn: "Renting a Car",
    titleAr: "استئجار سيارة للسفر",
    descAr: "اختيار سيارة والتأكد من التأمين والوقود",
    scene: "racetrack",
    palette: ["#bfdbfe", "#1d4ed8", "#0f172a"],
    characters: { a: CHAR_OFFICER, b: CHAR_TRAVELER },
    lines: [
      { speaker: "b", action: "wave", durSec: 2.8, en: "Hello, I booked a compact car online.", ar: "مرحباً، حجزت سيارة صغيرة عبر الإنترنت." },
      { speaker: "a", action: "examine", durSec: 3.0, en: "May I see your driving license and passport?", ar: "هل يمكنني رؤية رخصة القيادة وجواز السفر؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Here they are. Is full insurance included?", ar: "تفضلي. هل التأمين الشامل مشمول؟" },
      { speaker: "a", action: "talk", durSec: 3.2, en: "Yes, basic insurance is included in your plan.", ar: "نعم، التأمين الأساسي مشمول في باقتك." },
      { speaker: "b", action: "think", durSec: 3.0, en: "Should I return it with a full tank of fuel?", ar: "هل أعيدها بخزان وقود ممتلئ؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Yes please, and enjoy a smooth drive!", ar: "نعم من فضلك، ونتمنى لك قيادة مريحة!" },
    ],
  },
  {
    idx: 27,
    level: 2,
    titleEn: "Buying Movie Tickets",
    titleAr: "في السينما: حجز التذاكر",
    descAr: "اختيار الفيلم ومقاعد العرض المسائي",
    scene: "detective-express",
    palette: ["#ddd6fe", "#5b21b6", "#0f172a"],
    characters: { a: CHAR_BARISTA, b: CHAR_FRIEND_A },
    lines: [
      { speaker: "b", action: "happy", durSec: 2.8, en: "Two tickets for the adventure movie at seven, please.", ar: "تذكرتان لفيلم المغامرات الساعة السابعة، من فضلك." },
      { speaker: "a", action: "type", durSec: 3.0, en: "Would you like seats in the middle or the back row?", ar: "هل تفضلين مقاعد في المنتصف أم الصف الخلفي؟" },
      { speaker: "b", action: "point", durSec: 3.0, en: "Two seats together in the middle row.", ar: "مقعدين متجاورين في الصف الأوسط." },
      { speaker: "a", action: "talk", durSec: 3.0, en: "Row F, seats seven and eight are available.", ar: "الصف F، المقعدان سبعة وثمانية متاحان." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Those sound great! And one large popcorn, please.", ar: "ممتاز! وعلبة فشار كبيرة، من فضلك." },
      { speaker: "a", action: "happy", durSec: 2.8, en: "Screen four opens in ten minutes. Enjoy!", ar: "القاعة الرابعة تفتح خلال عشر دقائق. استمتعا!" },
    ],
  },
  {
    idx: 28,
    level: 2,
    titleEn: "At the Dentist",
    titleAr: "عند طبيب الأسنان",
    descAr: "فحص ألم الضرس وأخذ موعد للعلاج",
    scene: "mind-hq",
    palette: ["#e0f2fe", "#0369a1", "#0c4a6e"],
    characters: { a: CHAR_OFFICER, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "a", action: "talk", durSec: 2.8, en: "Good morning. What brings you to the clinic today?", ar: "صباح الخير. ما الذي أتى بك للعيادة اليوم؟" },
      { speaker: "b", action: "think", durSec: 3.2, en: "My back tooth hurts whenever I drink cold water.", ar: "ضرسي الخلفي يؤلمني كلما شربت ماءً بارداً." },
      { speaker: "a", action: "examine", durSec: 3.0, en: "Open wide please so I can check it carefully.", ar: "افتح فمك جيداً لأتمكن من فحصه بعناية." },
      { speaker: "a", action: "talk", durSec: 3.2, en: "It is just a small cavity, nothing serious.", ar: "إنه مجرد تسوس بسيط، لا شيء مقلق." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "What a relief! Can we fix it today?", ar: "يا للراحة! هل يمكننا علاجه اليوم؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Yes, it will take about twenty minutes.", ar: "نعم، سيستغرق حوالي عشرين دقيقة." },
    ],
  },
  {
    idx: 29,
    level: 2,
    titleEn: "Joining the Gym",
    titleAr: "التسجيل في النادي الرياضي",
    descAr: "السؤال عن الاشتراك الشهري والأجهزة الرياضية",
    scene: "clubhouse",
    palette: ["#bbf7d0", "#059669", "#022c22"],
    characters: { a: CHAR_FRIEND_B, b: CHAR_TRAVELER },
    lines: [
      { speaker: "b", action: "wave", durSec: 2.8, en: "Hi! I would like to sign up for a gym membership.", ar: "مرحباً! أود التسجيل في عضوية النادي." },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Awesome! We offer monthly and yearly plans.", ar: "رائع! لدينا خطط شهرية وسنوية." },
      { speaker: "b", action: "think", durSec: 3.0, en: "Are group fitness classes included in the monthly plan?", ar: "هل تشمل الخطة الشهرية حصص اللياقة الجماعية؟" },
      { speaker: "a", action: "point", durSec: 3.2, en: "Yes, all morning and evening classes are free for members.", ar: "نعم، كل الحصص الصباحية والمسائية مجانية للأعضاء." },
      { speaker: "b", action: "talk", durSec: 3.0, en: "What are your opening hours?", ar: "ما هي ساعات العمل لديكم؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Every day from six in the morning until eleven at night.", ar: "يومياً من السادسة صباحاً حتى الحادية عشرة ليلاً." },
    ],
  },
  {
    idx: 30,
    level: 2,
    titleEn: "Inviting a Friend to Dinner",
    titleAr: "دعوة صديق لتناول العشاء",
    descAr: "التنسيق لعشاء منزلي دافئ مع الأصدقاء",
    scene: "paris-bistro",
    palette: ["#fde68a", "#c2410c", "#271005"],
    characters: { a: CHAR_FRIEND_A, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "a", action: "happy", durSec: 3.0, en: "Omar, would you like to come over for dinner on Friday?", ar: "عمر، هل تود الحضور لتناول العشاء يوم الجمعة؟" },
      { speaker: "b", action: "happy", durSec: 3.0, en: "I would love to! What time should I arrive?", ar: "يسعدني ذلك جداً! متى عليّ الحضور؟" },
      { speaker: "a", action: "talk", durSec: 3.0, en: "Come around seven, we are cooking homemade pasta.", ar: "تعال حوالي السابعة، سنطبخ المعكرونة المنزلية." },
      { speaker: "b", action: "think", durSec: 3.0, en: "Should I bring dessert or cold drinks?", ar: "هل أحضر الحلوى أم المشروبات الباردة؟" },
      { speaker: "a", action: "wave", durSec: 3.0, en: "Just bring yourself! Maybe some fresh fruit if you like.", ar: "تعال فقط! ربما بعض الفاكهة الطازجة إذا أحببت." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Deal! I will bring fresh strawberries and juice.", ar: "اتفقنا! سأحضر الفراولة الطازجة والعصير." },
    ],
  },
  {
    idx: 31,
    level: 3,
    titleEn: "Renting an Apartment",
    titleAr: "استئجار شقة",
    descAr: "معاينة شقة والسؤال عن الإيجار والفواتير",
    scene: "clubhouse",
    palette: ["#fed7aa", "#0f766e", "#134e4a"],
    characters: { a: CHAR_OFFICER, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "a", action: "wave", durSec: 3.0, en: "Welcome! This living room gets plenty of sunlight.", ar: "أهلاً بك! غرفة المعيشة هذه تدخلها الشمس بكثرة." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "It looks bright and very clean.", ar: "تبدو مشرقة ونظيفة جداً." },
      { speaker: "b", action: "think", durSec: 3.2, en: "Are water and electricity included in the rent?", ar: "هل الماء والكهرباء مشمولان في الإيجار؟" },
      { speaker: "a", action: "talk", durSec: 3.2, en: "Water is included, electricity is separate.", ar: "الماء مشمول، والكهرباء منفصلة." },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Is there public transport nearby?", ar: "هل توجد مواصلات عامة قريبة؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Yes, the bus stop is right across the street.", ar: "نعم، موقف الحافلات عبر الشارع مباشرة." },
    ],
  },
  {
    idx: 32,
    level: 3,
    titleEn: "At the Museum",
    titleAr: "زيارة المتحف",
    descAr: "حوار ثقافي حول الآثار والتاريخ والمعارض",
    scene: "savannah-rock",
    palette: ["#fde68a", "#b45309", "#1c1917"],
    characters: { a: CHAR_FRIEND_A, b: CHAR_TRAVELER },
    lines: [
      { speaker: "a", action: "point", durSec: 3.2, en: "Look at the detail in those ancient sculptures.", ar: "انظر إلى التفاصيل في تلك المنحوتات القديمة." },
      { speaker: "b", action: "examine", durSec: 3.2, en: "It is amazing how well they survived.", ar: "من المذهل كيف صمدت كل هذه القرون." },
      { speaker: "a", action: "talk", durSec: 3.2, en: "Shall we take the audio guide tour next?", ar: "هل نأخذ جولة الدليل الصوتي بعد ذلك؟" },
      { speaker: "b", action: "happy", durSec: 3.0, en: "Yes, it makes the history come alive.", ar: "نعم، إنه يجعل التاريخ ينبض بالحياة." },
      { speaker: "a", action: "wave", durSec: 2.8, en: "Let us visit the painting gallery upstairs.", ar: "هيا نزور معرض اللوحات في الطابق العلوي." },
    ],
  },
  {
    idx: 33,
    level: 3,
    titleEn: "Lost Luggage Desk",
    titleAr: "مكتب المفقودات: الحقيبة الضائعة",
    descAr: "الإبلاغ عن فقدان حقيبة ومتابعة استلامها",
    scene: "detective-express",
    palette: ["#cbd5e1", "#dc2626", "#1e293b"],
    characters: { a: CHAR_OFFICER, b: CHAR_TRAVELER },
    lines: [
      { speaker: "b", action: "wave", durSec: 3.0, en: "Excuse me, my suitcase did not arrive.", ar: "عفواً، حقيبتي لم تصل بعد." },
      { speaker: "a", action: "examine", durSec: 3.2, en: "Do not worry. May I see your baggage tag?", ar: "لا تقلق. هل يمكنني رؤية بطاقة الحقيبة؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "Yes, it is a dark orange hard suitcase.", ar: "نعم، إنها حقيبة صلبة بلون برتقالي داكن." },
      { speaker: "a", action: "talk", durSec: 3.2, en: "It is arriving on the next evening flight.", ar: "ستصل على الرحلة المسائية القادمة." },
      { speaker: "a", action: "happy", durSec: 3.2, en: "We will deliver it straight to your hotel.", ar: "سنوصلها مباشرة إلى فندقك." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Thank you! What a huge relief.", ar: "شكراً لكم! يا له من ارتياح كبير." },
    ],
  },
  {
    idx: 34,
    level: 3,
    titleEn: "Tech Support Call",
    titleAr: "الدعم الفني: حل مشكلة الإنترنت",
    descAr: "شرح انقطاع الاتصال واتباع خطوات إصلاح الشبكة",
    scene: "mind-hq",
    palette: ["#cbd5e1", "#2563eb", "#0f172a"],
    characters: { a: CHAR_OFFICER, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "a", action: "talk", durSec: 3.0, en: "Technical support speaking, how can I help today?", ar: "الدعم الفني معك، كيف يمكنني مساعدتك اليوم؟" },
      { speaker: "b", action: "think", durSec: 3.2, en: "My home internet stopped working an hour ago.", ar: "انقطع الإنترنت المنزلي قبل ساعة." },
      { speaker: "a", action: "examine", durSec: 3.2, en: "Are the green lights blinking on your router?", ar: "هل الأضواء الخضراء تومض على جهاز الراوتر؟" },
      { speaker: "b", action: "talk", durSec: 3.2, en: "No, the internet light has turned solid red.", ar: "لا، ضوء الإنترنت تحوّل إلى أحمر ثابت." },
      { speaker: "a", action: "point", durSec: 3.2, en: "Please unplug it for thirty seconds and reconnect it.", ar: "يرجى فصله لمدة ثلاثين ثانية ثم إعادة توصيله." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "It is blinking green again now! Thanks so much.", ar: "عاد يومض بالأخضر الآن! شكراً جزيلاً." },
    ],
  },
  {
    idx: 35,
    level: 3,
    titleEn: "Booking and Changing a Flight",
    titleAr: "تعديل موعد رحلة الطيران",
    descAr: "تغيير الحجز لليوم التالي واختيار مقعد نافذة",
    scene: "balloon-sky",
    palette: ["#bae6fd", "#1d4ed8", "#0f172a"],
    characters: { a: CHAR_OFFICER, b: CHAR_FRIEND_A },
    lines: [
      { speaker: "b", action: "talk", durSec: 3.2, en: "Hello, I need to move my flight to tomorrow morning.", ar: "مرحباً، أحتاج لنقل رحلتي إلى صباح الغد." },
      { speaker: "a", action: "type", durSec: 3.2, en: "Let me check available seats on the nine a.m. flight.", ar: "دعيني أتحقق من المقاعد المتاحة في رحلة التاسعة صباحاً." },
      { speaker: "a", action: "talk", durSec: 3.2, en: "Good news, there are two window seats left.", ar: "أخبار سارة، بقي مقعدان بجانب النافذة." },
      { speaker: "b", action: "think", durSec: 3.0, en: "Is there any fee for changing the date?", ar: "هل توجد رسوم لتغيير الموعد؟" },
      { speaker: "a", action: "happy", durSec: 3.2, en: "Because you have a flexible ticket, there is no extra fee.", ar: "بما أن تذكرتك مرنة، لا توجد أي رسوم إضافية." },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Wonderful, please confirm the new boarding pass.", ar: "رائع، يرجى تأكيد بطاقة الصعود الجديدة." },
    ],
  },
  {
    idx: 36,
    level: 3,
    titleEn: "University Registration",
    titleAr: "التسجيل الجامعي والمحاضرات",
    descAr: "تسجيل المواد الدراسية والحصول على بطاقة الطالب",
    scene: "enchanted-library",
    palette: ["#e0e7ff", "#3730a3", "#1e1b4b"],
    characters: { a: CHAR_OFFICER, b: CHAR_TRAVELER },
    lines: [
      { speaker: "b", action: "wave", durSec: 3.0, en: "Good morning. I am here to register for fall courses.", ar: "صباح الخير. أنا هنا للتسجيل في مواد الفصل." },
      { speaker: "a", action: "examine", durSec: 3.2, en: "Welcome! Which department are you enrolled in?", ar: "أهلاً بك! في أي قسم تم قبولك؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "I am studying computer science this semester.", ar: "أدرس علوم الحاسوب هذا الفصل." },
      { speaker: "a", action: "type", durSec: 3.2, en: "Your core courses have been added to your timetable.", ar: "تمت إضافة موادك الأساسية إلى جدولك الدراسي." },
      { speaker: "b", action: "think", durSec: 3.0, en: "Where do I collect my student ID card?", ar: "أين أستلم بطاقة الطالب الخاصة بي؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Room 102 on the ground floor, right next to the library.", ar: "الغرفة ١٠٢ في الطابق الأرضي، بجانب المكتبة مباشرة." },
    ],
  },
  {
    idx: 37,
    level: 3,
    titleEn: "Talking About Family",
    titleAr: "التحدث عن العائلة والذكريات",
    descAr: "حديث ودي عن الإخوة والمهن والاجتماعات العائلية",
    scene: "honey-woods",
    palette: ["#fef3c7", "#b45309", "#29180c"],
    characters: { a: CHAR_FRIEND_A, b: CHAR_TRAVELER },
    lines: [
      { speaker: "a", action: "happy", durSec: 3.0, en: "Tell me about your family, Adam! Do you have siblings?", ar: "حدثني عن عائلتك يا آدم! هل لديك إخوة؟" },
      { speaker: "b", action: "talk", durSec: 3.2, en: "Yes, I have one older brother and one younger sister.", ar: "نعم، لدي أخ أكبر وأخت أصغر." },
      { speaker: "a", action: "talk", durSec: 3.0, en: "What do they do?", ar: "ماذا يعملون؟" },
      { speaker: "b", action: "happy", durSec: 3.2, en: "My brother is an engineer, and my sister studies medicine.", ar: "أخي مهندس، وأختي تدرس الطب." },
      { speaker: "a", action: "happy", durSec: 3.2, en: "That sounds wonderful! Do you all meet often?", ar: "يبدو رائعاً! هل تجتمعون كثيراً؟" },
      { speaker: "b", action: "happy", durSec: 3.2, en: "Every Friday at our parents' house for lunch.", ar: "كل يوم جمعة في بيت والدينا لتناول الغداء." },
    ],
  },
  {
    idx: 38,
    level: 3,
    titleEn: "Cooking Dinner Together",
    titleAr: "الطبخ معاً في المطبخ",
    descAr: "تحضير المكونات واتباع وصفة عشاء سريعة",
    scene: "kitchen-chase",
    palette: ["#fef08a", "#ea580c", "#271005"],
    characters: { a: CHAR_BARISTA, b: CHAR_FRIEND_A },
    lines: [
      { speaker: "a", action: "talk", durSec: 3.0, en: "I have washed the tomatoes and sliced the onions.", ar: "لقد غسلت الطماطم وقطّعت البصل." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "Great! Now let us heat two spoons of olive oil.", ar: "رائع! الآن لنسخّن ملعقتين من زيت الزيتون." },
      { speaker: "a", action: "think", durSec: 3.0, en: "How long should we cook the garlic before adding spices?", ar: "كم نطهو الثوم قبل إضافة البهارات؟" },
      { speaker: "b", action: "point", durSec: 3.2, en: "Only one minute until it turns lightly golden.", ar: "دقيقة واحدة فقط حتى يصبح ذهبياً فاتحاً." },
      { speaker: "a", action: "happy", durSec: 3.0, en: "It smells incredible already!", ar: "رائحته مدهشة من الآن!" },
      { speaker: "b", action: "happy", durSec: 2.8, en: "Dinner will be ready in fifteen minutes!", ar: "سيكون العشاء جاهزاً خلال خمس عشرة دقيقة!" },
    ],
  },
  {
    idx: 39,
    level: 3,
    titleEn: "Reporting a Lost Phone",
    titleAr: "الإبلاغ عن فقدان الهاتف",
    descAr: "وصف مكان فقدان الهاتف والتأكد من العثور عليه",
    scene: "detective-express",
    palette: ["#e2e8f0", "#dc2626", "#0f172a"],
    characters: { a: CHAR_OFFICER, b: CHAR_FRIEND_B },
    lines: [
      { speaker: "b", action: "wave", durSec: 3.0, en: "Excuse me, I accidentally left my phone in the lounge.", ar: "عفواً، نسيت هاتفي سهواً في صالة الانتظار." },
      { speaker: "a", action: "examine", durSec: 3.2, en: "Let me check our lost and found drawer. What color is it?", ar: "دعني أتفقد درج المفقودات. ما لونه؟" },
      { speaker: "b", action: "talk", durSec: 3.0, en: "It is dark blue with a clear silicone case.", ar: "لونه أزرق داكن مع غطاء شفاف." },
      { speaker: "a", action: "happy", durSec: 3.2, en: "Good news! Someone handed it in ten minutes ago.", ar: "خبر سعيد! سلّمه أحدهم قبل عشر دقائق." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "Thank goodness! How can I verify it is mine?", ar: "الحمد لله! كيف أثبت أنه لي؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "Simply unlock the screen and sign the pickup form.", ar: "ببساطة افتح الشاشة ووقّع نموذج الاستلام." },
    ],
  },
  {
    idx: 40,
    level: 3,
    titleEn: "Planning a Weekend Trip",
    titleAr: "التخطيط لرحلة نهاية الأسبوع",
    descAr: "ترتيب السفر وحجز الفندق والأنشطة السياحية",
    scene: "island-boat",
    palette: ["#bae6fd", "#0284c7", "#0c4a6e"],
    characters: { a: CHAR_FRIEND_A, b: CHAR_TRAVELER },
    lines: [
      { speaker: "a", action: "happy", durSec: 3.0, en: "Where should we travel this weekend, Adam?", ar: "إلى أين نسافر في عطلة نهاية الأسبوع يا آدم؟" },
      { speaker: "b", action: "point", durSec: 3.2, en: "How about the mountain town by the lake?", ar: "ما رأيك بالبلدة الجبلية المطلة على البحيرة؟" },
      { speaker: "a", action: "happy", durSec: 3.0, en: "That sounds peaceful! Should we drive or take the train?", ar: "يبدو هادئاً وجميلاً! هل نسافر بالسيارة أم القطار؟" },
      { speaker: "b", action: "talk", durSec: 3.2, en: "The morning train takes two hours and has scenic views.", ar: "قطار الصباح يستغرق ساعتين وإطلالاته خلابة." },
      { speaker: "a", action: "type", durSec: 3.2, en: "I will book the tickets and a small guesthouse tonight.", ar: "سأحجز التذاكر وبيت الضيافة الصغير الليلة." },
      { speaker: "b", action: "happy", durSec: 3.0, en: "Perfect! Remember to pack warm jackets for the evening.", ar: "ممتاز! تذكّري أخذ سترات دافئة للمساء." },
    ],
  },
];

const ALL_LISTENING_SEEDS: ListeningEpisodeSeed[] = [
  ...LISTENING_SEEDS,
  ...FIVE_MIN_LISTENING_SEEDS,
];

const listeningCatalogCache = new Map<string, RealCartoonEpisodeFull[]>();
const listeningInFlight = new Map<string, Promise<RealCartoonEpisodeFull[]>>();

export function getListeningSeriesMeta(lang: string): RealCartoonSeriesMeta {
  return {
    id: LISTENING_SERIES_ID,
    nameAr: "إستماع ومحادثة يومية",
    nameEn: "Daily Listening",
    taglineAr: `مواقف استماع ومحادثة تفاعلية (${lang})`,
    episodeCount: ALL_LISTENING_SEEDS.length,
    scene: "detective-express",
    palette: ["#bfdbfe", "#1d4ed8", "#0f172a"],
  };
}

export async function getListeningEpisodesForLang(
  rawLang: string,
): Promise<RealCartoonEpisodeFull[]> {
  const norm = normalizeTargetLang(rawLang);
  const cacheKey = isBritishLang(norm) ? "en-gb" : isTargetForeignLang(norm) ? norm : "en";

  const cached = listeningCatalogCache.get(cacheKey);
  if (cached) return cached;

  const inflight = listeningInFlight.get(cacheKey);
  if (inflight) return inflight;

  const job = (async (): Promise<RealCartoonEpisodeFull[]> => {
    const diskFile =
      cacheKey === "en" || cacheKey === "en-gb"
        ? path.join(DATA_DIR, cacheKey, "listening-v3.json")
        : cachePath(cacheKey as SupportedForeignLang, "listening-v3.json");

    const disk = readJsonFile<RealCartoonEpisodeFull[]>(diskFile);
    if (
      Array.isArray(disk) &&
      disk.length === ALL_LISTENING_SEEDS.length &&
      disk.every((e) => Array.isArray(e.parts) && e.parts[0]?.lines?.length > 0)
    ) {
      listeningCatalogCache.set(cacheKey, disk);
      return disk;
    }

    let translated: Map<string, { text: string; pron: string }> | null = null;
    if (isTargetForeignLang(cacheKey)) {
      const inputs: string[] = [];
      for (const seed of ALL_LISTENING_SEEDS) {
        inputs.push(seed.titleEn);
        for (const l of seed.lines) {
          inputs.push(l.en);
        }
      }
      translated = await translateUniqueStrings(inputs, cacheKey, {
        chunkSize: 36,
        concurrency: 4,
      });
    }

    const useBritish = cacheKey === "en-gb";

    const episodes: RealCartoonEpisodeFull[] = ALL_LISTENING_SEEDS.map((seed) => {
      const epId = `${cacheKey}-listen-${String(seed.idx).padStart(2, "0")}`;
      let tCursor = 0;
      const lines: RealCartoonCue[] = seed.lines.map((cue) => {
        const startSec = Number(tCursor.toFixed(2));
        const endSec = Number((tCursor + cue.durSec).toFixed(2));
        tCursor = endSec;
        if (translated) {
          const pair = translated.get(cue.en);
          return {
            startSec,
            endSec,
            en: pair?.text || cue.en,
            pron: pair?.pron || "",
            ar: cue.ar,
            speaker: cue.speaker,
            action: cue.action,
          };
        }
        const enText = useBritish ? toBritishEnglishText(cue.en) : cue.en;
        return {
          startSec,
          endSec,
          en: enText,
          pron: "",
          ar: cue.ar,
          speaker: cue.speaker,
          action: cue.action,
        };
      });

      const titleTarget = translated
        ? translated.get(seed.titleEn)?.text || seed.titleEn
        : useBritish
          ? toBritishEnglishText(seed.titleEn)
          : seed.titleEn;

      const totalDur = Math.max(10, Number(tCursor.toFixed(1)));
      const part: RealCartoonClipPart = {
        partNumber: 1,
        partTitleAr: seed.titleAr,
        partTitleEn: titleTarget,
        startSec: 0,
        endSec: totalDur,
        durationSec: totalDur,
        hasSynthesizedLines: false,
        lines,
      };

      return {
        id: epId,
        index: seed.idx,
        seriesId: LISTENING_SERIES_ID,
        seriesAr: "إستماع ومحادثة يومية",
        seriesEn: "Daily Listening",
        level: seed.level,
        title: titleTarget,
        arabicTitle: seed.titleAr,
        descriptionAr: seed.descAr,
        videoUrl: "",
        posterUrl: "",
        totalClipDurationSec: totalDur,
        fullEpisodeDurationSec: totalDur,
        partCount: 1,
        mode: "animated",
        scene: seed.scene,
        palette: seed.palette,
        characters: seed.characters,
        nativeAudioMatchesLang: false,
        parts: [part],
      };
    });

    writeJsonFile(diskFile, episodes);
    listeningCatalogCache.set(cacheKey, episodes);
    return episodes;
  })();

  listeningInFlight.set(cacheKey, job);
  try {
    return await job;
  } finally {
    listeningInFlight.delete(cacheKey);
  }
}

export async function getListeningListResponse(
  rawLang: string,
  opts: {
    level?: number;
    duration?: "all" | "long";
    search?: string;
    page?: number;
    pageSize?: number;
  },
): Promise<RealCartoonsListResponse> {
  const full = await getListeningEpisodesForLang(rawLang);
  const level = typeof opts.level === "number" ? opts.level : -1;
  const duration = opts.duration === "long" ? "long" : "all";
  const search = (opts.search ?? "").trim().toLowerCase();
  const page = Math.max(0, opts.page ?? 0);
  const pageSize = Math.min(60, Math.max(6, opts.pageSize ?? 10));

  let pool: RealCartoonEpisodeSummary[] = full.map(
    ({ parts: _p, prevId: _pr, nextId: _nx, ...sum }) => sum,
  );
  if (search) {
    const numQuery = search.replace(/^#/, "");
    pool = pool.filter(
      (ep) =>
        String(ep.index) === numQuery ||
        ep.id.toLowerCase() === search ||
        ep.title.toLowerCase().includes(search) ||
        ep.arabicTitle.toLowerCase().includes(search) ||
        ep.descriptionAr.toLowerCase().includes(search),
    );
  }

  if (duration === "long") {
    pool = pool.filter((ep) => ep.totalClipDurationSec >= 240);
  }

  const levelCounts: [number, number, number, number] = [0, 0, 0, 0];
  for (const ep of pool) {
    if (ep.level >= 0 && ep.level <= 3) levelCounts[ep.level]++;
  }

  if (level >= 0 && level <= 3) {
    pool = pool.filter((ep) => ep.level === level);
  }

  const total = pool.length;
  const items = pool.slice(page * pageSize, (page + 1) * pageSize);

  return {
    items,
    total,
    totalEpisodes: full.length,
    totalClips: full.length,
    page,
    pageSize,
    series: [getListeningSeriesMeta(rawLang)],
    levelCounts,
  };
}

export async function getListeningEpisodeById(
  rawLang: string,
  epId: string,
): Promise<RealCartoonEpisodeFull | null> {
  const full = await getListeningEpisodesForLang(rawLang);
  const idx = full.findIndex((e) => e.id === epId);
  if (idx === -1) return null;
  const ep = full[idx];
  return {
    ...ep,
    prevId: idx > 0 ? full[idx - 1].id : null,
    nextId: idx + 1 < full.length ? full[idx + 1].id : null,
  };
}
