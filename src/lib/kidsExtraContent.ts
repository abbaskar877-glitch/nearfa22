export type ExtraWordCategory = "all" | "feelings" | "jobs" | "clothes" | "space";

export interface ExtraKidWord {
  id: string;
  category: Exclude<ExtraWordCategory, "all">;
  emoji: string;
  ar: string;
  en: string;
  pronAr: string;
  sentenceAr: string;
  sentenceEn: string;
  bgClass: string;
}

export const EXTRA_WORD_CATEGORIES: Array<{
  id: ExtraWordCategory;
  labelAr: string;
  emoji: string;
}> = [
  { id: "all", labelAr: "الكل", emoji: "✨" },
  { id: "feelings", labelAr: "المشاعر", emoji: "😊" },
  { id: "jobs", labelAr: "المهن", emoji: "👩‍⚕️" },
  { id: "clothes", labelAr: "الملابس", emoji: "👕" },
  { id: "space", labelAr: "الطقس والفضاء", emoji: "🚀" },
];

export const EXTRA_KID_WORDS: ExtraKidWord[] = [
  // Feelings
  {
    id: "ex-happy",
    category: "feelings",
    emoji: "😊",
    ar: "سعيد",
    en: "Happy",
    pronAr: "هابي",
    sentenceAr: "أنا سعيد اليوم!",
    sentenceEn: "I am happy today!",
    bgClass: "from-amber-400/20 to-yellow-300/10",
  },
  {
    id: "ex-sad",
    category: "feelings",
    emoji: "😢",
    ar: "حزين",
    en: "Sad",
    pronAr: "ساد",
    sentenceAr: "لا تحزن يا بطل، أنا معك.",
    sentenceEn: "Do not be sad, I am with you.",
    bgClass: "from-sky-400/20 to-blue-300/10",
  },
  {
    id: "ex-excited",
    category: "feelings",
    emoji: "🤩",
    ar: "متحمّس",
    en: "Excited",
    pronAr: "إكسايتِد",
    sentenceAr: "أنا متحمّس للعب!",
    sentenceEn: "I am excited to play!",
    bgClass: "from-pink-400/20 to-rose-300/10",
  },
  {
    id: "ex-sleepy",
    category: "feelings",
    emoji: "😴",
    ar: "نعسان",
    en: "Sleepy",
    pronAr: "سليبي",
    sentenceAr: "الطفل نعسان ويريد النوم.",
    sentenceEn: "The child is sleepy and wants to rest.",
    bgClass: "from-indigo-400/20 to-violet-300/10",
  },
  {
    id: "ex-surprised",
    category: "feelings",
    emoji: "😮",
    ar: "متفاجئ",
    en: "Surprised",
    pronAr: "سَربرايزد",
    sentenceAr: "مفاجأة جميلة!",
    sentenceEn: "What a nice surprise!",
    bgClass: "from-orange-400/20 to-amber-300/10",
  },
  {
    id: "ex-proud",
    category: "feelings",
    emoji: "🥰",
    ar: "فخور",
    en: "Proud",
    pronAr: "براود",
    sentenceAr: "أنا فخور بنفسي!",
    sentenceEn: "I am proud of myself!",
    bgClass: "from-emerald-400/20 to-teal-300/10",
  },
  {
    id: "ex-hungry",
    category: "feelings",
    emoji: "😋",
    ar: "جائع",
    en: "Hungry",
    pronAr: "هَنغري",
    sentenceAr: "أنا جائع وأريد تفاحة.",
    sentenceEn: "I am hungry and want an apple.",
    bgClass: "from-lime-400/20 to-green-300/10",
  },
  {
    id: "ex-calm",
    category: "feelings",
    emoji: "😌",
    ar: "هادئ",
    en: "Calm",
    pronAr: "كام",
    sentenceAr: "أتنفّس بعمق وأشعر بالهدوء.",
    sentenceEn: "I breathe deeply and feel calm.",
    bgClass: "from-cyan-400/20 to-sky-300/10",
  },

  // Jobs
  {
    id: "ex-doctor",
    category: "jobs",
    emoji: "👩‍⚕️",
    ar: "طبيب",
    en: "Doctor",
    pronAr: "دوكتَر",
    sentenceAr: "الطبيب يساعد المرضى.",
    sentenceEn: "The doctor helps people feel better.",
    bgClass: "from-teal-400/20 to-emerald-300/10",
  },
  {
    id: "ex-teacher",
    category: "jobs",
    emoji: "👩‍🏫",
    ar: "معلّم",
    en: "Teacher",
    pronAr: "تيتشَر",
    sentenceAr: "المعلّم يعلّمنا القراءة والكتابة.",
    sentenceEn: "The teacher helps us read and write.",
    bgClass: "from-amber-400/20 to-orange-300/10",
  },
  {
    id: "ex-pilot",
    category: "jobs",
    emoji: "🧑‍✈️",
    ar: "طيّار",
    en: "Pilot",
    pronAr: "بايلَت",
    sentenceAr: "الطيّار يقود الطائرة في السماء.",
    sentenceEn: "The pilot flies the airplane in the sky.",
    bgClass: "from-sky-400/20 to-indigo-300/10",
  },
  {
    id: "ex-chef",
    category: "jobs",
    emoji: "👨‍🍳",
    ar: "طبّاخ",
    en: "Chef",
    pronAr: "شِف",
    sentenceAr: "الطبّاخ يصنع طعاماً لذيذاً.",
    sentenceEn: "The chef cooks delicious food.",
    bgClass: "from-rose-400/20 to-orange-300/10",
  },
  {
    id: "ex-firefighter",
    category: "jobs",
    emoji: "🧑‍🚒",
    ar: "إطفائي",
    en: "Firefighter",
    pronAr: "فايَر فايتَر",
    sentenceAr: "الإطفائي الشجاع يطفئ النار.",
    sentenceEn: "The brave firefighter puts out fires.",
    bgClass: "from-red-400/20 to-amber-300/10",
  },
  {
    id: "ex-farmer",
    category: "jobs",
    emoji: "🧑‍🌾",
    ar: "مزارع",
    en: "Farmer",
    pronAr: "فارمَر",
    sentenceAr: "المزارع يزرع الفواكه والخضار.",
    sentenceEn: "The farmer grows fruits and vegetables.",
    bgClass: "from-green-400/20 to-lime-300/10",
  },
  {
    id: "ex-astronaut",
    category: "jobs",
    emoji: "🧑‍🚀",
    ar: "رائد فضاء",
    en: "Astronaut",
    pronAr: "أسترونوت",
    sentenceAr: "رائد الفضاء يسافر إلى القمر.",
    sentenceEn: "The astronaut travels to the moon.",
    bgClass: "from-violet-400/20 to-indigo-300/10",
  },
  {
    id: "ex-artist",
    category: "jobs",
    emoji: "🧑‍🎨",
    ar: "رسّام",
    en: "Artist",
    pronAr: "آرتِست",
    sentenceAr: "الرسّام يرسم لوحات ملونة.",
    sentenceEn: "The artist paints colorful pictures.",
    bgClass: "from-fuchsia-400/20 to-pink-300/10",
  },

  // Clothes
  {
    id: "ex-shirt",
    category: "clothes",
    emoji: "👕",
    ar: "قميص",
    en: "Shirt",
    pronAr: "شيرت",
    sentenceAr: "هذا قميص أزرق جميل.",
    sentenceEn: "This is a nice blue shirt.",
    bgClass: "from-sky-400/20 to-cyan-300/10",
  },
  {
    id: "ex-shoes",
    category: "clothes",
    emoji: "👟",
    ar: "حذاء",
    en: "Shoes",
    pronAr: "شوز",
    sentenceAr: "ألبس حذائي قبل الخروج.",
    sentenceEn: "I put on my shoes before going out.",
    bgClass: "from-emerald-400/20 to-green-300/10",
  },
  {
    id: "ex-hat",
    category: "clothes",
    emoji: "🧢",
    ar: "قبّعة",
    en: "Hat",
    pronAr: "هات",
    sentenceAr: "القبعة تحميني من الشمس.",
    sentenceEn: "My hat protects me from the sun.",
    bgClass: "from-blue-400/20 to-sky-300/10",
  },
  {
    id: "ex-coat",
    category: "clothes",
    emoji: "🧥",
    ar: "معطف",
    en: "Coat",
    pronAr: "كوت",
    sentenceAr: "ألبس المعطف في الشتاء البارد.",
    sentenceEn: "I wear a coat in the cold winter.",
    bgClass: "from-amber-400/20 to-yellow-300/10",
  },
  {
    id: "ex-dress",
    category: "clothes",
    emoji: "👗",
    ar: "فستان",
    en: "Dress",
    pronAr: "درِس",
    sentenceAr: "فستان ملون للحفلة.",
    sentenceEn: "A colorful dress for the party.",
    bgClass: "from-pink-400/20 to-fuchsia-300/10",
  },
  {
    id: "ex-socks",
    category: "clothes",
    emoji: "🧦",
    ar: "جوارب",
    en: "Socks",
    pronAr: "سوكس",
    sentenceAr: "جواربي دافئة وناعمة.",
    sentenceEn: "My socks are warm and soft.",
    bgClass: "from-orange-400/20 to-red-300/10",
  },
  {
    id: "ex-glasses",
    category: "clothes",
    emoji: "👓",
    ar: "نظّارة",
    en: "Glasses",
    pronAr: "غلاسِز",
    sentenceAr: "النظارة تساعدني على القراءة.",
    sentenceEn: "Glasses help me read clearly.",
    bgClass: "from-indigo-400/20 to-blue-300/10",
  },
  {
    id: "ex-backpack",
    category: "clothes",
    emoji: "🎒",
    ar: "حقيبة ظهر",
    en: "Backpack",
    pronAr: "باك باك",
    sentenceAr: "كتبي داخل حقيبة المدرسة.",
    sentenceEn: "My books are inside my backpack.",
    bgClass: "from-rose-400/20 to-pink-300/10",
  },

  // Weather & Space
  {
    id: "ex-moon",
    category: "space",
    emoji: "🌙",
    ar: "قمر",
    en: "Moon",
    pronAr: "مون",
    sentenceAr: "القمر يضيء السماء ليلاً.",
    sentenceEn: "The moon shines in the night sky.",
    bgClass: "from-indigo-400/20 to-purple-300/10",
  },
  {
    id: "ex-star",
    category: "space",
    emoji: "⭐",
    ar: "نجمة",
    en: "Star",
    pronAr: "ستار",
    sentenceAr: "انظر إلى النجمة اللامعة!",
    sentenceEn: "Look at the bright star!",
    bgClass: "from-amber-400/20 to-yellow-300/10",
  },
  {
    id: "ex-rocket",
    category: "space",
    emoji: "🚀",
    ar: "صاروخ",
    en: "Rocket",
    pronAr: "روكِت",
    sentenceAr: "الصاروخ ينطلق إلى الفضاء!",
    sentenceEn: "The rocket zooms into space!",
    bgClass: "from-rose-400/20 to-orange-300/10",
  },
  {
    id: "ex-cloud",
    category: "space",
    emoji: "☁️",
    ar: "غيمة",
    en: "Cloud",
    pronAr: "كلاود",
    sentenceAr: "الغيمة البيضاء تسبح في السماء.",
    sentenceEn: "The white cloud floats in the sky.",
    bgClass: "from-sky-400/20 to-slate-300/10",
  },
  {
    id: "ex-rain",
    category: "space",
    emoji: "🌧️",
    ar: "مطر",
    en: "Rain",
    pronAr: "رَين",
    sentenceAr: "المطر يسقي الزهور والأشجار.",
    sentenceEn: "Rain waters the flowers and trees.",
    bgClass: "from-blue-400/20 to-cyan-300/10",
  },
  {
    id: "ex-snow",
    category: "space",
    emoji: "❄️",
    ar: "ثلج",
    en: "Snow",
    pronAr: "سنو",
    sentenceAr: "الثلج أبيض وبارد جداً.",
    sentenceEn: "Snow is white and very cold.",
    bgClass: "from-cyan-400/20 to-sky-300/10",
  },
  {
    id: "ex-planet",
    category: "space",
    emoji: "🪐",
    ar: "كوكب",
    en: "Planet",
    pronAr: "بلانِت",
    sentenceAr: "الأرض كوكب جميل نعيش عليه.",
    sentenceEn: "Earth is a beautiful planet we live on.",
    bgClass: "from-violet-400/20 to-fuchsia-300/10",
  },
  {
    id: "ex-rainbow",
    category: "space",
    emoji: "🌈",
    ar: "قوس قزح",
    en: "Rainbow",
    pronAr: "رَينبو",
    sentenceAr: "قوس قزح فيه سبعة ألوان رائعة.",
    sentenceEn: "A rainbow has seven bright colors.",
    bgClass: "from-emerald-400/20 to-amber-300/10",
  },
];

// ======================= Opposites =======================

export interface KidOppositePair {
  id: string;
  left: { emoji: string; ar: string; en: string; pronAr: string };
  right: { emoji: string; ar: string; en: string; pronAr: string };
}

export const KID_OPPOSITES: KidOppositePair[] = [
  {
    id: "opp-big-small",
    left: { emoji: "🐘", ar: "كبير", en: "Big", pronAr: "بِغ" },
    right: { emoji: "🐭", ar: "صغير", en: "Small", pronAr: "سمول" },
  },
  {
    id: "opp-fast-slow",
    left: { emoji: "🐇", ar: "سريع", en: "Fast", pronAr: "فاست" },
    right: { emoji: "🐢", ar: "بطيء", en: "Slow", pronAr: "سلو" },
  },
  {
    id: "opp-hot-cold",
    left: { emoji: "☀️", ar: "حار", en: "Hot", pronAr: "هوت" },
    right: { emoji: "🧊", ar: "بارد", en: "Cold", pronAr: "كولد" },
  },
  {
    id: "opp-day-night",
    left: { emoji: "🌤️", ar: "نهار", en: "Day", pronAr: "دَاي" },
    right: { emoji: "🌙", ar: "ليل", en: "Night", pronAr: "نايت" },
  },
  {
    id: "opp-tall-short",
    left: { emoji: "🦒", ar: "طويل", en: "Tall", pronAr: "تول" },
    right: { emoji: "🐧", ar: "قصير", en: "Short", pronAr: "شورت" },
  },
  {
    id: "opp-happy-sad",
    left: { emoji: "😄", ar: "سعيد", en: "Happy", pronAr: "هابي" },
    right: { emoji: "😢", ar: "حزين", en: "Sad", pronAr: "ساد" },
  },
  {
    id: "opp-open-closed",
    left: { emoji: "📖", ar: "مفتوح", en: "Open", pronAr: "أوبِن" },
    right: { emoji: "📕", ar: "مغلق", en: "Closed", pronAr: "كلوزد" },
  },
  {
    id: "opp-up-down",
    left: { emoji: "⬆️", ar: "فوق", en: "Up", pronAr: "أَب" },
    right: { emoji: "⬇️", ar: "تحت", en: "Down", pronAr: "داون" },
  },
  {
    id: "opp-full-empty",
    left: { emoji: "🧃", ar: "ممتلئ", en: "Full", pronAr: "فُل" },
    right: { emoji: "🥛", ar: "فارغ", en: "Empty", pronAr: "إمبتي" },
  },
  {
    id: "opp-heavy-light",
    left: { emoji: "🪨", ar: "ثقيل", en: "Heavy", pronAr: "هيفي" },
    right: { emoji: "🪶", ar: "خفيف", en: "Light", pronAr: "لايت" },
  },
  {
    id: "opp-clean-dirty",
    left: { emoji: "🫧", ar: "نظيف", en: "Clean", pronAr: "كلين" },
    right: { emoji: "🐾", ar: "متّسخ", en: "Dirty", pronAr: "ديرتي" },
  },
  {
    id: "opp-loud-quiet",
    left: { emoji: "🥁", ar: "صاخب", en: "Loud", pronAr: "لاود" },
    right: { emoji: "🤫", ar: "هادئ", en: "Quiet", pronAr: "كوايَت" },
  },
];

// ======================= Days, Seasons & Time =======================

export const KID_DAYS: Array<{ ar: string; en: string; pronAr: string; emoji: string }> = [
  { ar: "السبت", en: "Saturday", pronAr: "ساتَرداي", emoji: "🌈" },
  { ar: "الأحد", en: "Sunday", pronAr: "سَنداي", emoji: "☀️" },
  { ar: "الاثنين", en: "Monday", pronAr: "مَنداي", emoji: "🎒" },
  { ar: "الثلاثاء", en: "Tuesday", pronAr: "تيوزداي", emoji: "📚" },
  { ar: "الأربعاء", en: "Wednesday", pronAr: "وِنزداي", emoji: "🎨" },
  { ar: "الخميس", en: "Thursday", pronAr: "ثِرزداي", emoji: "⚽" },
  { ar: "الجمعة", en: "Friday", pronAr: "فرايداي", emoji: "🕌" },
];

export const KID_SEASONS: Array<{
  ar: string;
  en: string;
  pronAr: string;
  emoji: string;
  descAr: string;
}> = [
  { ar: "الربيع", en: "Spring", pronAr: "سبرِنغ", emoji: "🌸", descAr: "تتفتّح الأزهار وتطير الفراشات" },
  { ar: "الصيف", en: "Summer", pronAr: "سَمَر", emoji: "☀️", descAr: "جو مشمس ومثلّجات وبحر" },
  { ar: "الخريف", en: "Autumn", pronAr: "أوتَم", emoji: "🍂", descAr: "تتساقط أوراق الأشجار الذهبية" },
  { ar: "الشتاء", en: "Winter", pronAr: "وِنتَر", emoji: "❄️", descAr: "مطر وثلج ومعطف دافئ" },
];

export const KID_DAY_TIMES: Array<{
  ar: string;
  en: string;
  pronAr: string;
  emoji: string;
  greetingAr: string;
  greetingEn: string;
}> = [
  { ar: "الصباح", en: "Morning", pronAr: "مورنِنغ", emoji: "🌅", greetingAr: "صباح الخير!", greetingEn: "Good morning!" },
  { ar: "الظهر", en: "Afternoon", pronAr: "آفتَر نون", emoji: "☀️", greetingAr: "طاب يومك!", greetingEn: "Good afternoon!" },
  { ar: "المساء", en: "Evening", pronAr: "إيفنِنغ", emoji: "🌇", greetingAr: "مساء الخير!", greetingEn: "Good evening!" },
  { ar: "الليل", en: "Night", pronAr: "نايت", emoji: "🌙", greetingAr: "تصبح على خير!", greetingEn: "Good night!" },
];

// ======================= Memory Match Cards =======================

export interface KidMemoryItem {
  id: string;
  emoji: string;
  ar: string;
  en: string;
}

export const KID_MEMORY_ITEMS: KidMemoryItem[] = [
  { id: "m-lion", emoji: "🦁", ar: "أسد", en: "Lion" },
  { id: "m-rabbit", emoji: "🐰", ar: "أرنب", en: "Rabbit" },
  { id: "m-apple", emoji: "🍎", ar: "تفاحة", en: "Apple" },
  { id: "m-rocket", emoji: "🚀", ar: "صاروخ", en: "Rocket" },
  { id: "m-butterfly", emoji: "🦋", ar: "فراشة", en: "Butterfly" },
  { id: "m-sun", emoji: "☀️", ar: "شمس", en: "Sun" },
  { id: "m-whale", emoji: "🐳", ar: "حوت", en: "Whale" },
  { id: "m-strawberry", emoji: "🍓", ar: "فراولة", en: "Strawberry" },
  { id: "m-car", emoji: "🚗", ar: "سيارة", en: "Car" },
  { id: "m-elephant", emoji: "🐘", ar: "فيل", en: "Elephant" },
  { id: "m-pizza", emoji: "🍕", ar: "بيتزا", en: "Pizza" },
  { id: "m-unicorn", emoji: "🦄", ar: "حصان سحري", en: "Unicorn" },
];

// ======================= "Who Am I?" Riddles =======================

export interface KidRiddle {
  id: string;
  clueAr: string;
  clueEn: string;
  answerId: string;
  options: Array<{ id: string; emoji: string; ar: string; en: string }>;
}

export const KID_RIDDLES: KidRiddle[] = [
  {
    id: "r-bee",
    clueAr: "أطير بين الأزهار، لوني أصفر وأسود، وأصنع لكم العسل اللذيذ. من أنا؟",
    clueEn: "I fly among flowers, I am yellow and black, and I make sweet honey. Who am I?",
    answerId: "bee",
    options: [
      { id: "bee", emoji: "🐝", ar: "نحلة", en: "Bee" },
      { id: "fish", emoji: "🐟", ar: "سمكة", en: "Fish" },
      { id: "cat", emoji: "🐱", ar: "قطة", en: "Cat" },
      { id: "turtle", emoji: "🐢", ar: "سلحفاة", en: "Turtle" },
    ],
  },
  {
    id: "r-elephant",
    clueAr: "حيوان ضخم ورمادي، لدي أذنان كبيرتان وخرطوم طويل أشرب به الماء. من أنا؟",
    clueEn: "I am big and gray, with huge ears and a long trunk. Who am I?",
    answerId: "elephant",
    options: [
      { id: "elephant", emoji: "🐘", ar: "فيل", en: "Elephant" },
      { id: "mouse", emoji: "🐭", ar: "فأر", en: "Mouse" },
      { id: "duck", emoji: "🦆", ar: "بطة", en: "Duck" },
      { id: "monkey", emoji: "🐵", ar: "قرد", en: "Monkey" },
    ],
  },
  {
    id: "r-giraffe",
    clueAr: "رقبتي طويلة جداً لأصل إلى أوراق الأشجار العالية. من أنا؟",
    clueEn: "My neck is super long so I can eat high leaves from trees. Who am I?",
    answerId: "giraffe",
    options: [
      { id: "giraffe", emoji: "🦒", ar: "زرافة", en: "Giraffe" },
      { id: "frog", emoji: "🐸", ar: "ضفدع", en: "Frog" },
      { id: "rabbit", emoji: "🐰", ar: "أرنب", en: "Rabbit" },
      { id: "bear", emoji: "🐻", ar: "دب", en: "Bear" },
    ],
  },
  {
    id: "r-sun",
    clueAr: "أشرق في السماء كل صباح وأمنحكم النور والدفء. من أنا؟",
    clueEn: "I rise in the sky every morning and give you light and warmth. Who am I?",
    answerId: "sun",
    options: [
      { id: "sun", emoji: "☀️", ar: "شمس", en: "Sun" },
      { id: "moon", emoji: "🌙", ar: "قمر", en: "Moon" },
      { id: "snow", emoji: "❄️", ar: "ثلج", en: "Snow" },
      { id: "cloud", emoji: "☁️", ar: "غيمة", en: "Cloud" },
    ],
  },
  {
    id: "r-rabbit",
    clueAr: "أقفز بسرعة، لدي أذنان طويلتان وأحب أكل الجزر كثيراً. من أنا؟",
    clueEn: "I hop quickly, have long ears, and love eating carrots. Who am I?",
    answerId: "rabbit",
    options: [
      { id: "rabbit", emoji: "🐰", ar: "أرنب", en: "Rabbit" },
      { id: "lion", emoji: "🦁", ar: "أسد", en: "Lion" },
      { id: "whale", emoji: "🐳", ar: "حوت", en: "Whale" },
      { id: "owl", emoji: "🦉", ar: "بومة", en: "Owl" },
    ],
  },
  {
    id: "r-cow",
    clueAr: "أعيش في المزرعة، أقول «موو» وأعطيكم الحليب الطازج. من أنا؟",
    clueEn: "I live on a farm, I say moo, and I give you fresh milk. Who am I?",
    answerId: "cow",
    options: [
      { id: "cow", emoji: "🐄", ar: "بقرة", en: "Cow" },
      { id: "dog", emoji: "🐶", ar: "كلب", en: "Dog" },
      { id: "penguin", emoji: "🐧", ar: "بطريق", en: "Penguin" },
      { id: "butterfly", emoji: "🦋", ar: "فراشة", en: "Butterfly" },
    ],
  },
  {
    id: "r-rocket",
    clueAr: "أطير عالياً جداً فوق الغيوم لأحمل روّاد الفضاء إلى القمر. من أنا؟",
    clueEn: "I blast high above the clouds to carry astronauts to the moon. Who am I?",
    answerId: "rocket",
    options: [
      { id: "rocket", emoji: "🚀", ar: "صاروخ", en: "Rocket" },
      { id: "bike", emoji: "🚲", ar: "دراجة", en: "Bicycle" },
      { id: "boat", emoji: "⛵", ar: "قارب", en: "Boat" },
      { id: "bus", emoji: "🚌", ar: "حافلة", en: "Bus" },
    ],
  },
  {
    id: "r-watermelon",
    clueAr: "فاكهة صيفية كبيرة، قشرتي خضراء وداخلي أحمر حلو ومنعش. من أنا؟",
    clueEn: "I am a big summer fruit, green outside and sweet red inside. Who am I?",
    answerId: "watermelon",
    options: [
      { id: "watermelon", emoji: "🍉", ar: "بطيخ", en: "Watermelon" },
      { id: "banana", emoji: "🍌", ar: "موز", en: "Banana" },
      { id: "grapes", emoji: "🍇", ar: "عنب", en: "Grapes" },
      { id: "carrot", emoji: "🥕", ar: "جزر", en: "Carrot" },
    ],
  },
];

// ======================= Kid Word Builder / Spelling =======================

export interface KidSpellingChallenge {
  id: string;
  emoji: string;
  ar: string;
  en: string;
  arLetters: string[];
  enLetters: string[];
}

export const KID_SPELLING_CHALLENGES: KidSpellingChallenge[] = [
  { id: "sp-cat", emoji: "🐱", ar: "قطة", en: "CAT", arLetters: ["ق", "ط", "ة"], enLetters: ["C", "A", "T"] },
  { id: "sp-sun", emoji: "☀️", ar: "شمس", en: "SUN", arLetters: ["ش", "م", "س"], enLetters: ["S", "U", "N"] },
  { id: "sp-lion", emoji: "🦁", ar: "أسد", en: "LION", arLetters: ["أ", "س", "د"], enLetters: ["L", "I", "O", "N"] },
  { id: "sp-moon", emoji: "🌙", ar: "قمر", en: "MOON", arLetters: ["ق", "م", "ر"], enLetters: ["M", "O", "O", "N"] },
  { id: "sp-dog", emoji: "🐶", ar: "كلب", en: "DOG", arLetters: ["ك", "ل", "ب"], enLetters: ["D", "O", "G"] },
  { id: "sp-fish", emoji: "🐟", ar: "سمك", en: "FISH", arLetters: ["س", "م", "ك"], enLetters: ["F", "I", "S", "H"] },
  { id: "sp-star", emoji: "⭐", ar: "نجم", en: "STAR", arLetters: ["ن", "ج", "م"], enLetters: ["S", "T", "A", "R"] },
  { id: "sp-duck", emoji: "🦆", ar: "بطة", en: "DUCK", arLetters: ["ب", "ط", "ة"], enLetters: ["D", "U", "C", "K"] },
  { id: "sp-tree", emoji: "🌳", ar: "شجر", en: "TREE", arLetters: ["ش", "ج", "ر"], enLetters: ["T", "R", "E", "E"] },
  { id: "sp-book", emoji: "📖", ar: "كتاب", en: "BOOK", arLetters: ["ك", "ت", "ا", "ب"], enLetters: ["B", "O", "O", "K"] },
  { id: "sp-home", emoji: "🏠", ar: "بيت", en: "HOME", arLetters: ["ب", "ي", "ت"], enLetters: ["H", "O", "M", "E"] },
  { id: "sp-rose", emoji: "🌹", ar: "ورد", en: "ROSE", arLetters: ["و", "ر", "د"], enLetters: ["R", "O", "S", "E"] },
];

// ======================= Sticker Rewards =======================

export interface KidStickerBadge {
  id: string;
  emoji: string;
  titleAr: string;
  requiredStars: number;
}

export const KID_STICKER_BADGES: KidStickerBadge[] = [
  { id: "st-1", emoji: "🌱", titleAr: "بداية البطل", requiredStars: 10 },
  { id: "st-2", emoji: "🐥", titleAr: "كتكوت ذكي", requiredStars: 25 },
  { id: "st-3", emoji: "🦋", titleAr: "فراشة الحروف", requiredStars: 45 },
  { id: "st-4", emoji: "🐼", titleAr: "صديق الكلمات", requiredStars: 70 },
  { id: "st-5", emoji: "🐬", titleAr: "دولفين الذاكرة", requiredStars: 100 },
  { id: "st-6", emoji: "🦁", titleAr: "أسد الشجاعة", requiredStars: 140 },
  { id: "st-7", emoji: "🎨", titleAr: "رسّام مبدع", requiredStars: 185 },
  { id: "st-8", emoji: "🧮", titleAr: "عبقري الأرقام", requiredStars: 235 },
  { id: "st-9", emoji: "🚀", titleAr: "رائد الفضاء", requiredStars: 300 },
  { id: "st-10", emoji: "🦄", titleAr: "نجم القصص", requiredStars: 380 },
  { id: "st-11", emoji: "🏆", titleAr: "بطل الأكاديمية", requiredStars: 480 },
  { id: "st-12", emoji: "👑", titleAr: "تاج الإتقان", requiredStars: 600 },
];
