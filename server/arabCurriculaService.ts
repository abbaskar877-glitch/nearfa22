import {
  ARAB_COUNTRIES,
  getArabCountryMeta,
  type ArabCountryCurriculumMeta,
  type ArabCountryGradeSpec,
} from "./arabCurriculaCatalog.ts";
import {
  getSchoolGradeById as getIraqGradeById,
  getSchoolGradeResources as getIraqGradeResources,
  getSchoolGradesSummary as getIraqGradesSummary,
  getSchoolLessonById as getIraqLessonById,
  getSchoolResourcesSummary as getIraqResourcesSummary,
  type ActivityExercise,
  type BilingualParagraph,
  type BookletQA,
  type SchoolActivityUnit,
  type SchoolEssay,
  type SchoolExample,
  type SchoolGrade,
  type SchoolGradeResources,
  type SchoolGradeResourceSummary,
  type SchoolGradeSummary,
  type SchoolLesson,
  type SchoolPassageStory,
  type SchoolQuestion,
  type SchoolUnit,
  type SchoolVocab,
} from "./schoolData.ts";

interface UnitTemplate {
  unitNumber: number;
  titleEn: string;
  titleAr: string;
  summary: string;
  lessons: Array<{
    slug: string;
    titleAr: string;
    titleEn: string;
    grammar: string;
    examples: SchoolExample[];
    tips: string[];
    vocab: SchoolVocab[];
    questions: SchoolQuestion[];
  }>;
}

export interface ArabCountrySummaryResponse {
  id: string;
  flag: string;
  nameAr: string;
  nameEn: string;
  region: string;
  regionAr: string;
  ministryAr: string;
  englishSeriesSummary: string;
  stageLabelsAr: {
    primary: string;
    intermediate: string;
    preparatory: string;
  };
  officialForeignLangs: string[];
  langSeriesNotes: Record<string, string>;
  examHighlightAr: string;
  gradeCount: number;
}

// 12 authentic level blueprints (Grades 1 to 12) covering Primary, Intermediate/Prep, and Secondary/Baccalaureate
const GRADE_BLUEPRINTS: Record<number, UnitTemplate[]> = {
  1: [
    {
      unitNumber: 1,
      titleEn: "Hello & Alphabet Sounds",
      titleAr: "الوحدة الأولى: التحية وأصوات الحروف",
      summary: "التعارف الأساسي، التحيات اليومية، وأصوات الحروف الإنجليزية الأولى.",
      lessons: [
        {
          slug: "greetings-intro",
          titleAr: "التحية والتعريف بالاسم (Hello / My name is)",
          titleEn: "Greetings & Introducing Yourself",
          grammar: "للتعريف بنفسك نستخدم: My name is + الاسم، أو I am + الاسم.\nللسؤال عن الاسم: What is your name?\nللتحية الصباحية: Good morning، وللوداع: Goodbye.",
          examples: [
            { en: "Hello! My name is Omar.", ar: "مرحباً! اسمي عمر." },
            { en: "What is your name?", ar: "ما اسمك؟" },
            { en: "Good morning, teacher!", ar: "صباح الخير يا معلم!" },
            { en: "Nice to meet you.", ar: "سعيد بلقائك." },
          ],
          tips: ["تذكّر أن تبدأ أول حرف من اسمك بحرف كبير (Capital Letter).", "استخدم Good morning صباحاً وGood afternoon بعد الظهر."],
          vocab: [
            { en: "hello", ar: "مرحباً", pron: "هيلو" },
            { en: "name", ar: "اسم", pron: "نيم" },
            { en: "teacher", ar: "معلم", pron: "تيتشر" },
            { en: "friend", ar: "صديق", pron: "فريند" },
            { en: "morning", ar: "صباح", pron: "مورنينغ" },
            { en: "goodbye", ar: "مع السلامة", pron: "غودباي" },
          ],
          questions: [
            { type: "mcq", question: "Choose the correct reply to 'What is your name?'", options: ["My name is Lina.", "Good morning.", "I am five books.", "Blue."], answer: "My name is Lina.", explanation: "نستخدم My name is للإجابة عن سؤال الاسم." },
            { type: "mcq", question: "___ morning, class!", options: ["Good", "Hello", "Name", "Red"], answer: "Good", explanation: "التحية الصباحية الصحيحة هي Good morning." },
            { type: "truefalse", question: "'Goodbye' is used when you leave someone.", answer: true, explanation: "صحيح، نستخدم Goodbye عند الوداع والمغادرة." },
            { type: "mcq", question: "I ___ Sami.", options: ["am", "is", "are", "be"], answer: "am", explanation: "الضمير I يأخذ الفعل am دائماً." },
          ],
        },
        {
          slug: "numbers-colors",
          titleAr: "الأرقام من 1 إلى 10 والألوان الأساسية",
          titleEn: "Numbers 1–10 & Basic Colors",
          grammar: "للسؤال عن العدد نستخدم: How many...? وللسؤال عن اللون: What color is it?\nتأتي الصفة (اللون) قبل الاسم: a red apple، a blue pen.",
          examples: [
            { en: "It is a red apple.", ar: "إنها تفاحة حمراء." },
            { en: "I have three blue pens.", ar: "لدي ثلاثة أقلام زرقاء." },
            { en: "How old are you? I am seven.", ar: "كم عمرك؟ عمري سبع سنوات." },
          ],
          tips: ["اللون يسبق الاسم في الإنجليزية: blue bag وليس bag blue."],
          vocab: [
            { en: "red", ar: "أحمر", pron: "ريد" },
            { en: "blue", ar: "أزرق", pron: "بلو" },
            { en: "green", ar: "أخضر", pron: "غرين" },
            { en: "yellow", ar: "أصفر", pron: "يلو" },
            { en: "five", ar: "خمسة", pron: "فايف" },
            { en: "ten", ar: "عشرة", pron: "تين" },
          ],
          questions: [
            { type: "mcq", question: "Which phrase is in the correct order?", options: ["a green book", "a book green", "green a book", "book a green"], answer: "a green book", explanation: "اللون (الصفة) يأتي قبل الاسم الموصوف." },
            { type: "mcq", question: "What comes after six?", options: ["seven", "five", "nine", "four"], answer: "seven", explanation: "الرقم سبعة (seven) يأتي بعد ستة (six)." },
            { type: "truefalse", question: "The sky is usually blue.", answer: true, explanation: "صحيح، السماء لونها أزرق (blue)." },
            { type: "mcq", question: "How ___ pencils do you have?", options: ["many", "color", "name", "is"], answer: "many", explanation: "نستخدم How many للسؤال عن العدد." },
          ],
        },
      ],
    },
    {
      unitNumber: 2,
      titleEn: "My Classroom & School Bag",
      titleAr: "الوحدة الثانية: صفي وحقيبتي المدرسية",
      summary: "أسماء أدوات الصف الدراسي واستخدام a / an و This is.",
      lessons: [
        {
          slug: "articles-this-is",
          titleAr: "أدوات النكرة (a / an) والإشارة (This is)",
          titleEn: "Using a / an & This is",
          grammar: "نستخدم a قبل الكلمات التي تبدأ بصوت ساكن: a book, a desk.\nنستخدم an قبل الكلمات التي تبدأ بصوت علة (a, e, i, o, u): an apple, an eraser.\nللإشارة لشيء قريب مفرد: This is a pencil.",
          examples: [
            { en: "This is a ruler.", ar: "هذه مسطرة." },
            { en: "This is an eraser.", ar: "هذه ممحاة." },
            { en: "Open your book, please.", ar: "افتح كتابك من فضلك." },
          ],
          tips: ["تذكّر حروف العلة الخمسة: A, E, I, O, U لوضع an قبلها."],
          vocab: [
            { en: "book", ar: "كتاب", pron: "بوك" },
            { en: "pencil", ar: "قلم رصاص", pron: "بنسل" },
            { en: "eraser", ar: "ممحاة", pron: "إيريزر" },
            { en: "bag", ar: "حقيبة", pron: "باغ" },
            { en: "desk", ar: "رحلة / مكتب", pron: "ديسك" },
            { en: "ruler", ar: "مسطرة", pron: "رولر" },
          ],
          questions: [
            { type: "mcq", question: "This is ___ orange.", options: ["an", "a", "two", "are"], answer: "an", explanation: "كلمة orange تبدأ بحرف علة o فنستخدم an." },
            { type: "mcq", question: "This ___ my school bag.", options: ["is", "are", "am", "an"], answer: "is", explanation: "This للمفرد القريب وتأخذ is." },
            { type: "truefalse", question: "We say 'an book' in English.", answer: false, explanation: "خطأ، book تبدأ بصوت ساكن b لذلك نقول a book." },
            { type: "mcq", question: "___ is a pencil.", options: ["This", "These", "Are", "An"], answer: "This", explanation: "This تُستخدم مع المفرد القريب متبوعة بـ is." },
          ],
        },
      ],
    },
    {
      unitNumber: 3,
      titleEn: "My Family & Home",
      titleAr: "الوحدة الثالثة: عائلتي ومنزلي",
      summary: "أفراد العائلة، الضمائر He / She، وصف الغرف في المنزل.",
      lessons: [
        {
          slug: "family-he-she",
          titleAr: "أفراد العائلة واستخدام He is / She is",
          titleEn: "Family Members with He & She",
          grammar: "نستخدم He للمذكر المفرد (أب، أخ، جد) مع is: He is my father.\nنستخدم She للمؤنث المفرد (أم، أخت، جدة) مع is: She is my mother.",
          examples: [
            { en: "He is my brother.", ar: "هو أخي." },
            { en: "She is my sister.", ar: "هي أختي." },
            { en: "I love my family.", ar: "أنا أحب عائلتي." },
          ],
          tips: ["He للمذكر و She للمؤنث، وكلاهما يأخذ is."],
          vocab: [
            { en: "father", ar: "أب", pron: "فاذر" },
            { en: "mother", ar: "أم", pron: "مذر" },
            { en: "brother", ar: "أخ", pron: "برذر" },
            { en: "sister", ar: "أخت", pron: "سيستر" },
            { en: "family", ar: "عائلة", pron: "فاميلي" },
            { en: "house", ar: "منزل", pron: "هاوس" },
          ],
          questions: [
            { type: "mcq", question: "___ is my mother.", options: ["She", "He", "It", "They"], answer: "She", explanation: "الأم مؤنث مفرد لذلك نستخدم She." },
            { type: "mcq", question: "___ is my grandfather.", options: ["He", "She", "We", "Am"], answer: "He", explanation: "الجد مذكر مفرد لذلك نستخدم He." },
            { type: "truefalse", question: "Both 'He' and 'She' take 'is'.", answer: true, explanation: "صحيح، كلاهما مفرد غائب ويأخذ الفعل is." },
            { type: "mcq", question: "Who is she? She ___ my sister.", options: ["is", "am", "are", "be"], answer: "is", explanation: "She تأخذ is." },
          ],
        },
      ],
    },
    {
      unitNumber: 4,
      titleEn: "Animals, Toys & Food",
      titleAr: "الوحدة الرابعة: الحيوانات والألعاب والطعام",
      summary: "التعبير عن الإعجاب باستخدام I like / I don't like وأسماء الحيوانات والطعام.",
      lessons: [
        {
          slug: "i-like-food-animals",
          titleAr: "التعبير عن الإعجاب (I like / I don't like)",
          titleEn: "Expressing Likes & Dislikes",
          grammar: "للتعبير عما تحب: I like + الاسم (I like apples).\nللنفي: I don't like + الاسم (I don't like spiders).\nللسؤال: Do you like milk? — Yes, I do. / No, I don't.",
          examples: [
            { en: "I like cats and rabbits.", ar: "أنا أحب القطط والأرانب." },
            { en: "I don't like cold milk.", ar: "أنا لا أحب الحليب البارد." },
            { en: "Do you like bananas? Yes, I do.", ar: "هل تحب الموز؟ نعم، أحبه." },
          ],
          tips: ["بعد I like نضع الاسم بصيغة الجمع غالباً عند الحديث بشكل عام (I like apples)."],
          vocab: [
            { en: "cat", ar: "قطة", pron: "كات" },
            { en: "bird", ar: "طائر", pron: "بيرد" },
            { en: "milk", ar: "حليب", pron: "ميلك" },
            { en: "apple", ar: "تفاحة", pron: "آبل" },
            { en: "ball", ar: "كرة", pron: "بول" },
            { en: "fish", ar: "سمكة", pron: "فيش" },
          ],
          questions: [
            { type: "mcq", question: "Do you like apples? — Yes, I ___.", options: ["do", "am", "is", "like not"], answer: "do", explanation: "السؤال بـ Do you يُجاب عليه بـ Yes, I do أو No, I don't." },
            { type: "mcq", question: "I ___ like snakes.", options: ["don't", "isn't", "am not", "no"], answer: "don't", explanation: "نفي الفعل المضارع مع I يكون بـ don't." },
            { type: "truefalse", question: "A bird can fly.", answer: true, explanation: "صحيح، الطائر (bird) يستطيع الطيران." },
            { type: "mcq", question: "___ you like orange juice?", options: ["Do", "Is", "Are", "Am"], answer: "Do", explanation: "نسأل عن الإعجاب بـ Do you like...?" },
          ],
        },
      ],
    },
  ],
  2: [
    {
      unitNumber: 1,
      titleEn: "Back to School & Plurals",
      titleAr: "الوحدة الأولى: العودة للمدرسة والجمع",
      summary: "صيغ الجمع المنتظمة، استخدام There is / There are، وأيام الأسبوع.",
      lessons: [
        {
          slug: "there-is-are-plurals",
          titleAr: "المفرد والجمع واستخدام There is / There are",
          titleEn: "Singular, Plurals & There is / There are",
          grammar: "للجمع المنتظم نضيف s للاسم: book → books, pen → pens.\nللمفرد نقول: There is a board in the class.\nللجمع نقول: There are twenty chairs in the class.",
          examples: [
            { en: "There is one window in my room.", ar: "توجد نافذة واحدة في غرفتي." },
            { en: "There are five notebooks on the desk.", ar: "توجد خمسة دفاتر على المكتب." },
            { en: "Are there books in your bag? Yes, there are.", ar: "هل توجد كتب في حقيبتك؟ نعم توجد." },
          ],
          tips: ["انظر للاسم بعد الفراغ: إذا كان مفرداً (a/one) اختر There is، وإذا كان جمعاً اختر There are."],
          vocab: [
            { en: "classroom", ar: "صف دراسي", pron: "كلاسروم" },
            { en: "board", ar: "سبورة", pron: "بورد" },
            { en: "chair", ar: "كرسي", pron: "تشير" },
            { en: "window", ar: "نافذة", pron: "ويندو" },
            { en: "notebook", ar: "دفتر", pron: "نوتبوك" },
            { en: "Monday", ar: "الإثنين", pron: "منداي" },
          ],
          questions: [
            { type: "mcq", question: "There ___ three maps on the wall.", options: ["are", "is", "am", "be"], answer: "are", explanation: "three maps اسم جمع لذلك نستخدم There are." },
            { type: "mcq", question: "There ___ a clock above the door.", options: ["is", "are", "were", "am"], answer: "is", explanation: "a clock اسم مفرد لذلك نستخدم There is." },
            { type: "truefalse", question: "The plural of 'desk' is 'desks'.", answer: true, explanation: "صحيح، نضيف s في نهاية الكلمة لتكوين الجمع." },
            { type: "mcq", question: "How many days are in a week?", options: ["seven", "five", "ten", "twelve"], answer: "seven", explanation: "الأسبوع يتكون من سبعة أيام (seven days)." },
          ],
        },
      ],
    },
    {
      unitNumber: 2,
      titleEn: "Can & Can't — Abilities",
      titleAr: "الوحدة الثانية: القدرات (Can / Can't)",
      summary: "التحدث عما نستطيع فعله وما لا نستطيع فعله من رياضات ومهارات.",
      lessons: [
        {
          slug: "can-cant-abilities",
          titleAr: "التعبير عن الاستطاعة (Can / Can't)",
          titleEn: "Expressing Ability with Can & Can't",
          grammar: "نستخدم can + الفعل المجرد (بدون إضافات) للتعبير عن القدرة:\nI can swim. / She can draw.\nللنفي نستخدم can't: Fish can't walk.\nللسؤال نقدم Can: Can you ride a bike?",
          examples: [
            { en: "I can ride a bicycle.", ar: "أستطيع ركوب الدراجة." },
            { en: "A penguin can swim, but it can't fly.", ar: "البطريق يستطيع السباحة لكنه لا يستطيع الطيران." },
            { en: "Can you speak English? Yes, I can.", ar: "هل تستطيع التحدث بالإنجليزية؟ نعم أستطيع." },
          ],
          tips: ["الفعل بعد can و can't يأتي دائماً مجرداً بدون s أو ing."],
          vocab: [
            { en: "swim", ar: "يسبح", pron: "سويم" },
            { en: "jump", ar: "يقفز", pron: "جمب" },
            { en: "draw", ar: "يرسم", pron: "درو" },
            { en: "ride", ar: "يركب دراجة", pron: "رايد" },
            { en: "sing", ar: "يغني", pron: "سينغ" },
            { en: "climb", ar: "يتسلق", pron: "كلايم" },
          ],
          questions: [
            { type: "mcq", question: "He can ___ very fast.", options: ["run", "runs", "running", "to run"], answer: "run", explanation: "بعد can نستخدم الفعل المجرد run." },
            { type: "mcq", question: "Can birds fly? — Yes, they ___.", options: ["can", "do", "are", "can't"], answer: "can", explanation: "الإجابة المثبتة للسؤال بـ Can هي Yes, they can." },
            { type: "truefalse", question: "After 'can', we add '-s' to the verb with 'he'.", answer: false, explanation: "خطأ، الفعل بعد can يبقى مجرداً مع جميع الضمائر." },
            { type: "mcq", question: "A turtle ___ run fast.", options: ["can't", "can", "isn't", "don't"], answer: "can't", explanation: "السلحفاة لا تستطيع الركض بسرعة لذلك نستخدم can't." },
          ],
        },
      ],
    },
    {
      unitNumber: 3,
      titleEn: "Weather, Clothes & Seasons",
      titleAr: "الوحدة الثالثة: الطقس والملابس والفصول",
      summary: "وصف حالة الجو اليومية، فصول السنة الأربعة، والملابس المناسبة لكل فصل.",
      lessons: [
        {
          slug: "weather-clothes-wearing",
          titleAr: "وصف الطقس والملابس (It's sunny / I'm wearing)",
          titleEn: "Weather & Clothes (Present Continuous Intro)",
          grammar: "لوصف الطقس نستخدم: It is + صفة الطقس (It is sunny / rainy / windy).\nلوصف ما نرتديه الآن: I am wearing / He is wearing / She is wearing.",
          examples: [
            { en: "It is cold today, so I am wearing a coat.", ar: "الجو بارد اليوم، لذلك أنا أرتدي معطفاً." },
            { en: "In summer, it is hot and sunny.", ar: "في الصيف يكون الجو حاراً ومشمساً." },
            { en: "She is wearing a blue jacket.", ar: "هي ترتدي سترة زرقاء." },
          ],
          tips: ["تذكّر: wearing تحتاج دائماً قبلها am أو is أو are."],
          vocab: [
            { en: "sunny", ar: "مشمس", pron: "صني" },
            { en: "rainy", ar: "ممطر", pron: "ريني" },
            { en: "coat", ar: "معطف", pron: "كوت" },
            { en: "hat", ar: "قبعة", pron: "هات" },
            { en: "summer", ar: "الصيف", pron: "صمر" },
            { en: "winter", ar: "الشتاء", pron: "وينتر" },
          ],
          questions: [
            { type: "mcq", question: "It is raining! Take your ___.", options: ["umbrella", "sunglasses", "shorts", "fan"], answer: "umbrella", explanation: "في الجو الممطر نأخذ المظلة (umbrella)." },
            { type: "mcq", question: "She ___ wearing a yellow hat.", options: ["is", "are", "am", "do"], answer: "is", explanation: "She تأخذ is قبل wearing." },
            { type: "truefalse", question: "Winter is usually the coldest season.", answer: true, explanation: "صحيح، فصل الشتاء (winter) هو الأبرد." },
            { type: "mcq", question: "What is the weather like? — It is ___.", options: ["windy", "coat", "wear", "Monday"], answer: "windy", explanation: "windy (عاصف) هي صفة الطقس المناسبة." },
          ],
        },
      ],
    },
    {
      unitNumber: 4,
      titleEn: "My Daily Routine & Have Got",
      titleAr: "الوحدة الرابعة: روتيني اليومي والملكية",
      summary: "استخدام have got / has got للوصف والملكية ومفردات أجزاء الجسم والوقت.",
      lessons: [
        {
          slug: "have-has-got",
          titleAr: "الملكية والوصف (have got / has got)",
          titleEn: "Possession with have got & has got",
          grammar: "مع الضمائر I / You / We / They نستخدم have got.\nمع المفرد He / She / It نستخدم has got.\nمثال: I have got two brothers. / She has got brown eyes.",
          examples: [
            { en: "I have got a new school bag.", ar: "لدي حقيبة مدرسية جديدة." },
            { en: "He has got short black hair.", ar: "لديه شعر أسود قصير." },
            { en: "Has she got a pet? Yes, she has.", ar: "هل لديها حيوان أليف؟ نعم لديها." },
          ],
          tips: ["احفظ القاعدة الذهبية: He / She / It ← has got، والباقي ← have got."],
          vocab: [
            { en: "hair", ar: "شعر", pron: "هير" },
            { en: "eyes", ar: "عينان", pron: "آيز" },
            { en: "hands", ar: "يدان", pron: "هاندز" },
            { en: "tall", ar: "طويل", pron: "تول" },
            { en: "short", ar: "قصير", pron: "شورت" },
            { en: "clock", ar: "ساعة حائط", pron: "كلوك" },
          ],
          questions: [
            { type: "mcq", question: "Sara ___ got a green bicycle.", options: ["has", "have", "is", "are"], answer: "has", explanation: "سارة مفرد مؤنث (She) فتأخذ has got." },
            { type: "mcq", question: "We ___ got math class today.", options: ["have", "has", "is", "am"], answer: "have", explanation: "الضمير We يأخذ have got." },
            { type: "truefalse", question: "'I has got a dog' is grammatically correct.", answer: false, explanation: "خطأ، الضمير I يأخذ have got وليس has got." },
            { type: "mcq", question: "___ you got a ruler?", options: ["Have", "Has", "Is", "Are"], answer: "Have", explanation: "مع you نبدأ السؤال بـ Have." },
          ],
        },
      ],
    },
  ],
  3: [
    {
      unitNumber: 1,
      titleEn: "Present Continuous — What's Happening Now?",
      titleAr: "الوحدة الأولى: المضارع المستمر (ماذا يحدث الآن؟)",
      summary: "وصف الأفعال الجارية لحظة الكلام والأنشطة اليومية في المدرسة والبيت.",
      lessons: [
        {
          slug: "present-continuous",
          titleAr: "المضارع المستمر (am / is / are + V-ing)",
          titleEn: "Present Continuous Tense",
          grammar: "يُستخدم المضارع المستمر لوصف فعل يحدث الآن (now / at the moment / look!):\nالقاعدة: الفاعل + am / is / are + الفعل + ing.\nللنفي نضع not بعد am / is / are، وللسؤال نقدمها في البداية.",
          examples: [
            { en: "Look! The students are reading quietly.", ar: "انظر! الطلاب يقرؤون بهدوء." },
            { en: "I am writing my homework now.", ar: "أنا أكتب واجبي المنزلي الآن." },
            { en: "Is she playing football? No, she isn't.", ar: "هل هي تلعب كرة القدم؟ لا، ليست كذلك." },
          ],
          tips: ["إذا انتهى الفعل بحرف e صامت مثل write نحذف الـ e قبل إضافة ing ← writing."],
          vocab: [
            { en: "reading", ar: "يقرأ", pron: "ريدينغ" },
            { en: "writing", ar: "يكتب", pron: "رايتينغ" },
            { en: "homework", ar: "واجب منزلي", pron: "هوموورك" },
            { en: "quietly", ar: "بهدوء", pron: "كوايتلي" },
            { en: "playing", ar: "يلعب", pron: "بلايينغ" },
            { en: "now", ar: "الآن", pron: "ناو" },
          ],
          questions: [
            { type: "mcq", question: "Listen! The teacher ___ speaking.", options: ["is", "are", "am", "do"], answer: "is", explanation: "The teacher مفرد لذلك نستخدم is + V-ing." },
            { type: "mcq", question: "They are ___ a story right now.", options: ["reading", "read", "reads", "to read"], answer: "reading", explanation: "بعد are في المضارع المستمر نضيف ing للفعل." },
            { type: "truefalse", question: "The correct -ing form of 'write' is 'writing'.", answer: true, explanation: "صحيح، نحذف حرف e الصامت قبل إضافة ing." },
            { type: "mcq", question: "___ you studying for the quiz?", options: ["Are", "Is", "Do", "Am"], answer: "Are", explanation: "السؤال في المضارع المستمر مع you يبدأ بـ Are." },
          ],
        },
      ],
    },
    {
      unitNumber: 2,
      titleEn: "Prepositions of Place & Town",
      titleAr: "الوحدة الثانية: حروف الجر للمكان والأماكن بالمدينة",
      summary: "وصف مواقع الأشياء والأماكن (in, on, under, next to, between, behind).",
      lessons: [
        {
          slug: "prepositions-place",
          titleAr: "حروف الجر للمكان (in / on / under / next to / between)",
          titleEn: "Prepositions of Place",
          grammar: "نستخدم حروف الجر لتحديد موقع الشيء أو المبنى:\nin (داخل) · on (فوق ملامس) · under (تحت) · next to (بجانب) · behind (خلف) · between (بين شيئين).",
          examples: [
            { en: "The library is next to the school.", ar: "المكتبة بجانب المدرسة." },
            { en: "The cat is sleeping under the chair.", ar: "القطة نائمة تحت الكرسي." },
            { en: "The park is between the bakery and the mosque.", ar: "الحديقة بين المخبز والمسجد." },
          ],
          tips: ["between تُستخدم دائماً بين مكانين أو شيئين متصلين بـ and."],
          vocab: [
            { en: "library", ar: "مكتبة", pron: "لايبراري" },
            { en: "hospital", ar: "مستشفى", pron: "هوسبيتال" },
            { en: "park", ar: "حديقة عامة", pron: "بارك" },
            { en: "between", ar: "بين", pron: "بيتوين" },
            { en: "next to", ar: "بجانب", pron: "نكست تو" },
            { en: "behind", ar: "خلف", pron: "بيهايند" },
          ],
          questions: [
            { type: "mcq", question: "The bank is ___ the café and the pharmacy.", options: ["between", "under", "on", "in"], answer: "between", explanation: "وجود مكانين مع and يعني استخدام between." },
            { type: "mcq", question: "Put your books ___ the desk.", options: ["on", "between", "behind of", "next"], answer: "on", explanation: "على سطح المكتب نستخدم on." },
            { type: "truefalse", question: "'Next to' means very close beside something.", answer: true, explanation: "صحيح، next to تعني بجانب أو ملاصق." },
            { type: "mcq", question: "Where is the ball? It is ___ the box.", options: ["in", "between", "next", "at to"], answer: "in", explanation: "داخل الصندوق نستخدم in." },
          ],
        },
      ],
    },
    {
      unitNumber: 3,
      titleEn: "Telling the Time & Daily Schedule",
      titleAr: "الوحدة الثالثة: قراءة الساعة والجدول اليومي",
      summary: "السؤال عن الوقت، المضارع البسيط للروتين، واستخدام at / in / on مع الوقت.",
      lessons: [
        {
          slug: "present-simple-routine",
          titleAr: "المضارع البسيط للروتين اليومي وقراءة الساعة",
          titleEn: "Present Simple Routines & Time",
          grammar: "للروتين اليومي نستخدم المضارع البسيط:\nمع I / You / We / They يبقى الفعل مجرداً: I wake up at 7 o'clock.\nمع He / She / It نضيف s أو es للفعل: She goes to school at 7:30.\nنستخدم at قبل الساعات (at 8:00) و on قبل الأيام (on Sunday).",
          examples: [
            { en: "I wake up at six thirty every morning.", ar: "أستيقظ الساعة السادسة والنصف كل صباح." },
            { en: "He brushes his teeth before breakfast.", ar: "هو ينظف أسنانه قبل الفطور." },
            { en: "School starts at eight o'clock.", ar: "تبدأ المدرسة الساعة الثامنة تماماً." },
          ],
          tips: ["لا تنسَ إضافة s أو es للفعل مع He / She / It في المضارع البسيط المثبت!"],
          vocab: [
            { en: "wake up", ar: "يستيقظ", pron: "ويك أب" },
            { en: "breakfast", ar: "فطور", pron: "بريكفاست" },
            { en: "o'clock", ar: "الساعة تماماً", pron: "أوكلوك" },
            { en: "half past", ar: "والنصف", pron: "هاف باست" },
            { en: "evening", ar: "مساء", pron: "إيفنينغ" },
            { en: "always", ar: "دائماً", pron: "أولويز" },
          ],
          questions: [
            { type: "mcq", question: "She ___ her homework every evening.", options: ["does", "do", "doing", "is do"], answer: "does", explanation: "مع She نضيف es للفعل do فيصبح does." },
            { type: "mcq", question: "The lesson starts ___ 8:00 a.m.", options: ["at", "on", "in", "under"], answer: "at", explanation: "الساعات المحددة تأخذ حرف الجر at." },
            { type: "truefalse", question: "We use 'on' before days of the week like 'on Friday'.", answer: true, explanation: "صحيح، أيام الأسبوع تأخذ on." },
            { type: "mcq", question: "They ___ to school by bus.", options: ["go", "goes", "going", "is go"], answer: "go", explanation: "الضمير They يأخذ الفعل المجرد go." },
          ],
        },
      ],
    },
    {
      unitNumber: 4,
      titleEn: "Jobs & Community Helpers",
      titleAr: "الوحدة الرابعة: المهن وخدمة المجتمع",
      summary: "التعرف على المهن الأساسية وأماكن عملها باستخدام Where does ... work?",
      lessons: [
        {
          slug: "jobs-where-work",
          titleAr: "المهن والسؤال عن مكان العمل (does / doesn't)",
          titleEn: "Jobs & Workplaces",
          grammar: "للسؤال عن مكان عمل شخص مفرد: Where does a doctor work?\nالإجابة: A doctor works in a hospital.\nللنفي: He doesn't work in a bank (الفعل بعد doesn't يرجع مجرداً!).",
          examples: [
            { en: "A doctor works in a hospital.", ar: "يعمل الطبيب في المستشفى." },
            { en: "A firefighter helps people stay safe.", ar: "يساعد رجل الإطفاء الناس على البقاء آمنين." },
            { en: "Does a pilot fly planes? Yes, he does.", ar: "هل يقود الطيار الطائرات؟ نعم." },
          ],
          tips: ["بعد does و doesn't نحذف الـ s من الفعل الرئيسي."],
          vocab: [
            { en: "doctor", ar: "طبيب", pron: "دكتور" },
            { en: "engineer", ar: "مهندس", pron: "إنجنير" },
            { en: "pilot", ar: "طيار", pron: "بايلوت" },
            { en: "baker", ar: "خباز", pron: "بيكر" },
            { en: "farmer", ar: "مزارع", pron: "فارمر" },
            { en: "nurse", ar: "ممرض/ة", pron: "نيرس" },
          ],
          questions: [
            { type: "mcq", question: "Where ___ a nurse work?", options: ["does", "do", "is", "are"], answer: "does", explanation: "a nurse فاعل مفرد لذلك نسأل بـ does." },
            { type: "mcq", question: "He doesn't ___ on Fridays.", options: ["work", "works", "working", "worked"], answer: "work", explanation: "بعد doesn't يأتي الفعل مجرداً." },
            { type: "truefalse", question: "A farmer grows fruits and vegetables.", answer: true, explanation: "صحيح، المزارع يزرع الفواكه والخضراوات." },
            { type: "mcq", question: "A ___ flies airplanes across countries.", options: ["pilot", "baker", "dentist", "farmer"], answer: "pilot", explanation: "الطيار (pilot) هو من يقود الطائرات." },
          ],
        },
      ],
    },
  ],
  4: [
    {
      unitNumber: 1,
      titleEn: "Countries, Nationalities & Cultures",
      titleAr: "الوحدة الأولى: الدول والجنسيات والثقافات",
      summary: "السؤال عن الموطن والجنسية واستخدام حروف الجر مع الدول والمدن.",
      lessons: [
        {
          slug: "countries-nationalities",
          titleAr: "الدول والجنسيات (Where are you from?)",
          titleEn: "Countries & Nationalities",
          grammar: "للسؤال عن البلد: Where are you from? / Where is he from?\nنستخدم from قبل اسم البلد: I am from Jordan.\nونستخدم الجنسية مباشرة بدون from: I am Jordanian.",
          examples: [
            { en: "Where are you from? I am from Egypt.", ar: "من أين أنت؟ أنا من مصر." },
            { en: "Arabic is spoken across twenty-two Arab countries.", ar: "تُتحدث العربية في اثنتين وعشرين دولة عربية." },
            { en: "She is from Morocco; she is Moroccan.", ar: "هي من المغرب؛ إنها مغربية." },
          ],
          tips: ["أسماء الدول والجنسيات واللغات تبدأ دائماً بحرف كبير (Capital Letter)."],
          vocab: [
            { en: "country", ar: "دولة", pron: "كنتري" },
            { en: "nationality", ar: "جنسية", pron: "ناشوناليتي" },
            { en: "capital", ar: "عاصمة", pron: "كابيتال" },
            { en: "flag", ar: "علم", pron: "فلاغ" },
            { en: "language", ar: "لغة", pron: "لانغويج" },
            { en: "continent", ar: "قارة", pron: "كونتيننت" },
          ],
          questions: [
            { type: "mcq", question: "Where ___ your cousins from?", options: ["are", "is", "am", "do"], answer: "are", explanation: "your cousins جمع لذلك نستخدم are." },
            { type: "mcq", question: "He comes from Oman. He is ___.", options: ["Omani", "Omanian", "Omanese", "Oman"], answer: "Omani", explanation: "الجنسية من Oman هي Omani." },
            { type: "truefalse", question: "Names of countries always begin with a capital letter.", answer: true, explanation: "صحيح، أسماء الدول والمدن تبدأ بحرف كبير دائماً." },
            { type: "mcq", question: "We live ___ a beautiful capital city.", options: ["in", "on", "at", "under"], answer: "in", explanation: "نستخدم in مع المدن والدول." },
          ],
        },
      ],
    },
    {
      unitNumber: 2,
      titleEn: "Comparatives & Superlatives",
      titleAr: "الوحدة الثانية: صفات المقارنة والتفضيل",
      summary: "مقارنة الأشياء والأماكن والحيوانات باستخدام -er than و the -est.",
      lessons: [
        {
          slug: "comparatives-superlatives",
          titleAr: "المقارنة والتفضيل (tall → taller than → the tallest)",
          titleEn: "Comparatives & Superlatives",
          grammar: "للصفات القصيرة (مقطع واحد):\nالمقارنة بين اثنين: الصفة + er + than (The desert is hotter than the coast).\nالتفضيل بين أكثر من اثنين: the + الصفة + est (The Nile is the longest river).\nصفات شاذة مهمة: good → better → the best | bad → worse → the worst.",
          examples: [
            { en: "A cheetah is faster than a horse.", ar: "الفهد أسرع من الحصان." },
            { en: "Mount Everest is the highest mountain in the world.", ar: "جبل إيفرست هو أعلى جبل في العالم." },
            { en: "Math is easier than science for me.", ar: "الرياضيات أسهل من العلوم بالنسبة لي." },
          ],
          tips: ["وجود than بعد الفراغ يعني مقارنة (-er)، ووجود the قبل الفراغ يعني تفضيل (-est)."],
          vocab: [
            { en: "faster", ar: "أسرع", pron: "فاستر" },
            { en: "longest", ar: "الأطول", pron: "لونغست" },
            { en: "mountain", ar: "جبل", pron: "ماونتن" },
            { en: "desert", ar: "صحراء", pron: "ديزرت" },
            { en: "river", ar: "نهر", pron: "ريفر" },
            { en: "better", ar: "أفضل", pron: "بيتر" },
          ],
          questions: [
            { type: "mcq", question: "Summer is ___ than winter.", options: ["hotter", "hottest", "hot", "more hot"], answer: "hotter", explanation: "وجود than يدل على المقارنة وتُضاعف الـ t في hot ← hotter." },
            { type: "mcq", question: "This is the ___ book in our library.", options: ["best", "better", "good", "goodest"], answer: "best", explanation: "صيغة التفضيل من good هي the best." },
            { type: "truefalse", question: "We say 'more tall than' instead of 'taller than'.", answer: false, explanation: "خطأ، tall صفة قصيرة فتصبح taller than." },
            { type: "mcq", question: "The whale is the ___ animal in the ocean.", options: ["biggest", "bigger", "big", "most big"], answer: "biggest", explanation: "مع the نستخدم صيغة التفضيل biggest." },
          ],
        },
      ],
    },
    {
      unitNumber: 3,
      titleEn: "Past Simple — Yesterday & Last Week",
      titleAr: "الوحدة الثالثة: الماضي البسيط (أمس والأسبوع الماضي)",
      summary: "الحديث عن الأحداث المنتهية في الماضي باستخدام الأفعال المنتظمة وغير المنتظمة.",
      lessons: [
        {
          slug: "past-simple-intro",
          titleAr: "الماضي البسيط (V-ed / did / didn't)",
          titleEn: "Past Simple Tense",
          grammar: "يُستخدم الماضي البسيط لحدث انتهى في الماضي مع كلمات مثل: yesterday, last week, ago.\nالأفعال المنتظمة نضيف لها ed: visited, played.\nالأفعال الشاذة تحفظ: go → went, see → saw, eat → ate, buy → bought.\nللنفي: didn't + فعل مجرد. للسؤال: Did + فاعل + فعل مجرد؟",
          examples: [
            { en: "We visited the museum yesterday.", ar: "زرنا المتحف يوم أمس." },
            { en: "She went to the library last Monday.", ar: "ذهبت إلى المكتبة الإثنين الماضي." },
            { en: "Did you enjoy the school trip? Yes, I did.", ar: "هل استمتعت بالرحلة المدرسية؟ نعم." },
          ],
          tips: ["تذكّر دائماً: بعد did و didn't يعود الفعل إلى أصله المجرد (didn't go وليس didn't went)."],
          vocab: [
            { en: "yesterday", ar: "أمس", pron: "يسترداي" },
            { en: "museum", ar: "متحف", pron: "ميوزيم" },
            { en: "trip", ar: "رحلة", pron: "تريب" },
            { en: "went", ar: "ذهب", pron: "وينت" },
            { en: "saw", ar: "رأى", pron: "سو" },
            { en: "bought", ar: "اشترى", pron: "بوت" },
          ],
          questions: [
            { type: "mcq", question: "Yesterday, we ___ a great documentary.", options: ["watched", "watch", "watching", "watches"], answer: "watched", explanation: "كلمة yesterday تدل على الماضي البسيط." },
            { type: "mcq", question: "He didn't ___ to the park last night.", options: ["go", "went", "going", "goes"], answer: "go", explanation: "بعد didn't نستخدم الفعل المجرد go." },
            { type: "truefalse", question: "The past tense of 'buy' is 'buyed'.", answer: false, explanation: "خطأ، الفعل buy شاذ وماضيه bought." },
            { type: "mcq", question: "___ she visit her grandparents last weekend?", options: ["Did", "Does", "Was", "Is"], answer: "Did", explanation: "للسؤال في الماضي البسيط مع فعل رئيسي نستخدم Did." },
          ],
        },
      ],
    },
    {
      unitNumber: 4,
      titleEn: "Healthy Food & Countable Nouns",
      titleAr: "الوحدة الرابعة: الغذاء الصحي والمعدود وغير المعدود",
      summary: "التمييز بين الأسماء المعدودة وغير المعدودة واستخدام some / any / much / many.",
      lessons: [
        {
          slug: "some-any-countable",
          titleAr: "المعدود وغير المعدود (some / any / How much / How many)",
          titleEn: "Countable & Uncountable Nouns",
          grammar: "الأسماء المعدودة لها جمع: apples, dates, eggs (نسأل عنها بـ How many).\nغير المعدودة لا تُجمع: water, rice, honey, milk (نسأل عنها بـ How much).\nنستخدم some في الجملة المثبتة والطلب المهذب، و any في النفي والسؤال.",
          examples: [
            { en: "There is some fresh honey on the table.", ar: "يوجد بعض العسل الطازج على الطاولة." },
            { en: "Are there any oranges in the fridge?", ar: "هل توجد أي برتقالات في الثلاجة؟" },
            { en: "How much water do you drink every day?", ar: "كم كمية الماء التي تشربها يومياً؟" },
          ],
          tips: ["في النفي (isn't / aren't) والسؤال المباشر نختار any فوراً."],
          vocab: [
            { en: "healthy", ar: "صحي", pron: "هيلثي" },
            { en: "honey", ar: "عسل", pron: "هني" },
            { en: "dates", ar: "تمر", pron: "ديتس" },
            { en: "vegetables", ar: "خضراوات", pron: "فيجتابلز" },
            { en: "bread", ar: "خبز", pron: "بريد" },
            { en: "juice", ar: "عصير", pron: "جوس" },
          ],
          questions: [
            { type: "mcq", question: "There isn't ___ sugar left in the jar.", options: ["any", "some", "many", "a"], answer: "any", explanation: "الجملة منفية (isn't) لذلك نستخدم any." },
            { type: "mcq", question: "How ___ bottles of water did you buy?", options: ["many", "much", "any", "is"], answer: "many", explanation: "bottles اسم معدود جمع فنستخدم How many." },
            { type: "truefalse", question: "'Water' and 'rice' are uncountable nouns.", answer: true, explanation: "صحيح، الماء والأرز أسماء غير معدودة." },
            { type: "mcq", question: "Would you like ___ tea?", options: ["some", "any", "many", "few"], answer: "some", explanation: "في العرض والطلب المهذب (Would you like...) نستخدم some." },
          ],
        },
      ],
    },
  ],
  5: [
    {
      unitNumber: 1,
      titleEn: "Future Plans — Going to & Will",
      titleAr: "الوحدة الأولى: الخطط المستقبلية (going to / will)",
      summary: "التفريق بين الخطط المسبقة والتوقعات والقرارات السريعة في المستقبل.",
      lessons: [
        {
          slug: "future-going-to-will",
          titleAr: "المستقبل (be going to / will)",
          titleEn: "Future with going to & will",
          grammar: "نستخدم am / is / are + going to + فعل مجرد للخطط والنوايا المسبقة: We are going to visit our grandparents.\nنستخدم will + فعل مجرد للوعود والقرارات السريعة والتوقعات: I think it will rain tomorrow.",
          examples: [
            { en: "I am going to study medicine when I grow up.", ar: "أنوي دراسة الطب عندما أكبر." },
            { en: "Don't worry, I will help you carry the books.", ar: "لا تقلق، سأساعدك في حمل الكتب." },
            { en: "They won't be late for the morning assembly.", ar: "لن يتأخروا عن الطابور الصباحي." },
          ],
          tips: ["النفي المختصر لـ will not هو won't، وبعدها دائماً فعل مجرد."],
          vocab: [
            { en: "tomorrow", ar: "غداً", pron: "تومورو" },
            { en: "plan", ar: "خطة", pron: "بلان" },
            { en: "promise", ar: "وعد", pron: "بروميس" },
            { en: "future", ar: "مستقبل", pron: "فيوتشر" },
            { en: "holiday", ar: "عطلة", pron: "هوليداي" },
            { en: "project", ar: "مشروع", pron: "بروجكت" },
          ],
          questions: [
            { type: "mcq", question: "Look at those dark clouds! It ___ to rain.", options: ["is going", "will going", "are going", "goes"], answer: "is going", explanation: "عند وجود دليل واضح الآن نستخدم is going to." },
            { type: "mcq", question: "I promise I ___ call you after school.", options: ["will", "am", "going", "did"], answer: "will", explanation: "مع الوعود (promise) نستخدم will." },
            { type: "truefalse", question: "The negative short form of 'will not' is 'won't'.", answer: true, explanation: "صحيح، won't هو الاختصار الصحيح لـ will not." },
            { type: "mcq", question: "She is going to ___ a science poster tonight.", options: ["make", "makes", "made", "making"], answer: "make", explanation: "بعد going to يأتي الفعل مجرداً." },
          ],
        },
      ],
    },
    {
      unitNumber: 2,
      titleEn: "Health, Advice & Obligations",
      titleAr: "الوحدة الثانية: الصحة والنصيحة والالتزام",
      summary: "إعطاء النصائح الطبية بـ should / shouldn't والقوانين المدرسية بـ must / mustn't.",
      lessons: [
        {
          slug: "should-must-health",
          titleAr: "النصيحة والالتزام (should / must / mustn't)",
          titleEn: "Giving Advice & Rules (Should & Must)",
          grammar: "للنصيحة نستخدم should / shouldn't + فعل مجرد: You should drink plenty of water.\nللقوانين والالتزام القوي نستخدم must / mustn't + فعل مجرد: You must wear a seatbelt. You mustn't run in the corridor.",
          examples: [
            { en: "You have a headache; you should rest.", ar: "لديك صداع؛ يجب أن ترتاح." },
            { en: "Students must keep the classroom clean.", ar: "يجب على الطلاب الحفاظ على نظافة الصف." },
            { en: "You mustn't use your phone during an exam.", ar: "يُمنع استخدام هاتفك أثناء الامتحان." },
          ],
          tips: ["تذكّر: mustn't تعني ممنوع تماماً، أما shouldn't فتعني نصيحة بعدم الفعل."],
          vocab: [
            { en: "headache", ar: "صداع", pron: "هيديك" },
            { en: "medicine", ar: "دواء", pron: "ميديسين" },
            { en: "seatbelt", ar: "حزام أمان", pron: "سيتبيلت" },
            { en: "exercise", ar: "تمرين رياضي", pron: "إكسرسايز" },
            { en: "fever", ar: "حمّى", pron: "فيفر" },
            { en: "advice", ar: "نصيحة", pron: "أدفايس" },
          ],
          questions: [
            { type: "mcq", question: "You ___ eat too many sweets before bed.", options: ["shouldn't", "must", "should", "can"], answer: "shouldn't", explanation: "للنصح بعدم الإكثار من الحلويات نستخدم shouldn't." },
            { type: "mcq", question: "Drivers ___ stop at a red traffic light.", options: ["must", "mustn't", "shouldn't", "might not"], answer: "must", explanation: "الوقوف عند الإشارة الحمراء قانون إلزامي فنستخدم must." },
            { type: "truefalse", question: "After 'should' and 'must', we use the base form of the verb.", answer: true, explanation: "صحيح، الأفعال الناقصة يتبعها دائماً فعل مجرد." },
            { type: "mcq", question: "If you have a fever, you should ___ a doctor.", options: ["see", "saw", "seeing", "sees"], answer: "see", explanation: "بعد should نستخدم الفعل المجرد see." },
          ],
        },
      ],
    },
    {
      unitNumber: 3,
      titleEn: "Past Continuous & Interrupted Actions",
      titleAr: "الوحدة الثالثة: الماضي المستمر والأحداث المتقاطعة",
      summary: "وصف ما كان يحدث في لحظة ماضية وربط الجمل باستخدام while و when.",
      lessons: [
        {
          slug: "past-continuous-while",
          titleAr: "الماضي المستمر (was / were + V-ing) مع while و when",
          titleEn: "Past Continuous with While & When",
          grammar: "الماضي المستمر: الفاعل + was (مفرد) / were (جمع) + الفعل + ing.\nالحدث الطويل يأتي ماضياً مستمراً (بعد while)، والحدث القصير الذي قطعه يأتي ماضياً بسيطاً (بعد when).",
          examples: [
            { en: "While I was studying, the power went out.", ar: "بينما كنت أدرس، انقطعت الكهرباء." },
            { en: "They were playing football when it started to rain.", ar: "كانوا يلعبون كرة القدم عندما بدأ المطر." },
            { en: "What were you doing at 6 p.m. yesterday?", ar: "ماذا كنت تفعل الساعة السادسة مساء أمس؟" },
          ],
          tips: ["غالباً يتبع while ماضٍ مستمر (was/were + ing)، ويتبع when ماضٍ بسيط."],
          vocab: [
            { en: "while", ar: "بينما", pron: "وايل" },
            { en: "suddenly", ar: "فجأة", pron: "صادنلي" },
            { en: "storm", ar: "عاصفة", pron: "ستورم" },
            { en: "quiet", ar: "هادئ", pron: "كوايت" },
            { en: "bridge", ar: "جسر", pron: "بريدج" },
            { en: "adventure", ar: "مغامرة", pron: "أدفنشر" },
          ],
          questions: [
            { type: "mcq", question: "We ___ watching TV when the phone rang.", options: ["were", "was", "are", "did"], answer: "were", explanation: "الضمير We يأخذ were في الماضي المستمر." },
            { type: "mcq", question: "While Sara ___ cooking, she heard a knock.", options: ["was", "were", "is", "did"], answer: "was", explanation: "سارة مفرد فتأخذ was + ing." },
            { type: "truefalse", question: "In 'He was walking when he saw his friend', 'saw' is the short interrupting action.", answer: true, explanation: "صحيح، الحدث القاطع القصير يكون في الماضي البسيط." },
            { type: "mcq", question: "I was ___ my bike when the chain broke.", options: ["riding", "rode", "ride", "rides"], answer: "riding", explanation: "بعد was نستخدم الفعل مضافاً له ing." },
          ],
        },
      ],
    },
    {
      unitNumber: 4,
      titleEn: "Space, Science & Inventions",
      titleAr: "الوحدة الرابعة: الفضاء والعلوم والاختراعات",
      summary: "مفردات المجموعة الشمسية والعلماء والاختراعات الحديثة واستخدام أدوات الربط.",
      lessons: [
        {
          slug: "connectors-science",
          titleAr: "أدوات الربط (and / but / because / so)",
          titleEn: "Conjunctions: and, but, because, so",
          grammar: "نربط الجمل لإنتاج فقرات متماسكة:\nand (للإضافة) · but (للتناقض) · because (لبيان السبب) · so (لبيان النتيجة).",
          examples: [
            { en: "Mars is called the Red Planet because its soil has iron.", ar: "يُسمى المريخ الكوكب الأحمر لأن تربته تحتوي الحديد." },
            { en: "She studied hard, so she won the science prize.", ar: "درست بجد، لذلك فازت بجائزة العلوم." },
            { en: "Space is exciting, but it is very cold.", ar: "الفضاء مثير، لكنه بارد جداً." },
          ],
          tips: ["تذكّر: السبب يأتي بعد because، والنتيجة تأتي بعد so."],
          vocab: [
            { en: "planet", ar: "كوكب", pron: "بلانيت" },
            { en: "invention", ar: "اختراع", pron: "إنفنشن" },
            { en: "scientist", ar: "عالم", pron: "ساينتيست" },
            { en: "telescope", ar: "تلسكوب", pron: "تليسكوب" },
            { en: "astronaut", ar: "رائد فضاء", pron: "أسترونوت" },
            { en: "energy", ar: "طاقة", pron: "إنرجي" },
          ],
          questions: [
            { type: "mcq", question: "He stayed home ___ he had a cold.", options: ["because", "so", "but", "or"], answer: "because", explanation: "الجملة الثانية تبين السبب لذلك نستخدم because." },
            { type: "mcq", question: "It was raining heavily, ___ we took a taxi.", options: ["so", "because", "although", "if"], answer: "so", explanation: "أخذ التاكسي نتيجة للمطر فنستخدم so." },
            { type: "truefalse", question: "'But' is used to show contrast between two ideas.", answer: true, explanation: "صحيح، نستخدم but للربط بين فكرتين متقابلتين." },
            { type: "mcq", question: "An ___ travels into space on a spacecraft.", options: ["astronaut", "architect", "baker", "pilot"], answer: "astronaut", explanation: "رائد الفضاء هو astronaut." },
          ],
        },
      ],
    },
  ],
  6: [
    {
      unitNumber: 1,
      titleEn: "Present Perfect — Experiences & Achievements",
      titleAr: "الوحدة الأولى: المضارع التام (التجارب والإنجازات)",
      summary: "التعبير عن الخبرات الحياتية والأحداث المرتبطة بالحاضر مع ever, never, just, already, yet.",
      lessons: [
        {
          slug: "present-perfect-core",
          titleAr: "المضارع التام (have / has + V3)",
          titleEn: "Present Perfect Tense",
          grammar: "يتكون المضارع التام من: have / has + التصريف الثالث للفعل (Past Participle).\nنستخدم ever في السؤال (Have you ever visited...?)، و never للنفي، و already / just في الإثبات، و yet في نهاية النفي والسؤال.",
          examples: [
            { en: "I have already finished my homework.", ar: "لقد أنهيت واجبي المنزلي بالفعل." },
            { en: "Have you ever seen a shooting star?", ar: "هل سبق لك أن رأيت شهاباً؟" },
            { en: "She hasn't arrived at school yet.", ar: "لم تصل إلى المدرسة بعد." },
          ],
          tips: ["احفظ التصريف الثالث للأفعال المهمة: see → seen, write → written, go → gone, do → done."],
          vocab: [
            { en: "achievement", ar: "إنجاز", pron: "أتشيفمنت" },
            { en: "experience", ar: "تجربة / خبرة", pron: "إكسبيرينس" },
            { en: "already", ar: "بالفعل", pron: "أولريدي" },
            { en: "recently", ar: "مؤخراً", pron: "ريسنتلي" },
            { en: "certificate", ar: "شهادة تقدير", pron: "سيرتيفيكيت" },
            { en: "competition", ar: "مسابقة", pron: "كومبيتيشن" },
          ],
          questions: [
            { type: "mcq", question: "Have you ___ visited a science museum?", options: ["ever", "never", "yet", "yesterday"], answer: "ever", explanation: "نستخدم ever في سؤال التجربة مع المضارع التام." },
            { type: "mcq", question: "My sister has ___ three short stories.", options: ["written", "wrote", "write", "writing"], answer: "written", explanation: "بعد has نستخدم التصريف الثالث written." },
            { type: "truefalse", question: "We place 'yet' at the end of negative sentences and questions.", answer: true, explanation: "صحيح، تأتي yet في نهاية الجملة المنفية والسؤال." },
            { type: "mcq", question: "We ___ finished our group project already.", options: ["have", "has", "are", "did"], answer: "have", explanation: "الضمير We يأخذ have مع التصريف الثالث." },
          ],
        },
      ],
    },
    {
      unitNumber: 2,
      titleEn: "Relative Pronouns & Defining People/Places",
      titleAr: "الوحدة الثانية: ضمائر الوصل (who / which / where)",
      summary: "تعريف الأشخاص والأشياء والأماكن بجمل واضحة ومترابطة.",
      lessons: [
        {
          slug: "relative-pronouns-basic",
          titleAr: "ضمائر الوصل (who / which / where)",
          titleEn: "Relative Clauses (who, which, where)",
          grammar: "نستخدم who للأشخاص العاقلين: A teacher is a person who helps students learn.\nنستخدم which أو that للأشياء والحيوانات: This is the book which won the prize.\nنستخدم where للأماكن: A library is a place where we read books.",
          examples: [
            { en: "An architect is a person who designs buildings.", ar: "المهندس المعماري هو شخص يصمم المباني." },
            { en: "That is the laptop which I use for studying.", ar: "هذا هو الحاسوب الذي أستخدمه للدراسة." },
            { en: "This is the stadium where our team plays.", ar: "هذا هو الملعب حيث يلعب فريقنا." },
          ],
          tips: ["حدد نوع الاسم الذي يسبق الفراغ مباشرة: شخص ← who، شيء ← which، مكان ← where."],
          vocab: [
            { en: "architect", ar: "مهندس معماري", pron: "آركيتكت" },
            { en: "stadium", ar: "ملعب رياضي", pron: "ستيديوم" },
            { en: "design", ar: "يصمم", pron: "ديزاين" },
            { en: "dictionary", ar: "قاموس", pron: "ديكشنري" },
            { en: "inventor", ar: "مخترع", pron: "إنفنتور" },
            { en: "laboratory", ar: "مختبر", pron: "لابوراتوري" },
          ],
          questions: [
            { type: "mcq", question: "A dentist is a doctor ___ takes care of teeth.", options: ["who", "which", "where", "whose"], answer: "who", explanation: "doctor شخص عاقل فنستخدم who." },
            { type: "mcq", question: "A school is a place ___ students learn.", options: ["where", "who", "which", "when"], answer: "where", explanation: "المكان الذي يحدث فيه الفعل يأخذ where." },
            { type: "truefalse", question: "'Which' is used for objects and animals.", answer: true, explanation: "صحيح، نستخدم which لغير العاقل." },
            { type: "mcq", question: "Here is the dictionary ___ helped me pass.", options: ["which", "who", "where", "whom"], answer: "which", explanation: "dictionary غير عاقل لذلك نختار which." },
          ],
        },
      ],
    },
    {
      unitNumber: 3,
      titleEn: "Passive Voice Introduction & Materials",
      titleAr: "الوحدة الثالثة: مقدمة المبني للمجهول والمواد",
      summary: "وصف مما تُصنع الأشياء (is made of / are made from) والمبني للمجهول البسيط.",
      lessons: [
        {
          slug: "passive-materials",
          titleAr: "المبني للمجهول في المضارع (is / are + V3)",
          titleEn: "Present Simple Passive & Materials",
          grammar: "للتركيز على الشيء المصنوع أو الحدث نستخدم المبني للمجهول:\nالمفعول به + is / are + التصريف الثالث (V3).\nمثال: Paper is made from wood. / Cotton is grown in warm climates.",
          examples: [
            { en: "Glass is made from sand.", ar: "يُصنع الزجاج من الرمل." },
            { en: "These traditional carpets are woven by hand.", ar: "تُنسج هذه السجادات التقليدية يدوياً." },
            { en: "Olive oil is produced in many Arab countries.", ar: "يُنتج زيت الزيتون في العديد من الدول العربية." },
          ],
          tips: ["إذا بقيت المادة واضحة كما هي نستخدم made of (wood table)، وإذا تغيرت كلياً نستخدم made from (paper from wood)."],
          vocab: [
            { en: "cotton", ar: "قطن", pron: "كوتون" },
            { en: "leather", ar: "جلد", pron: "ليذر" },
            { en: "metal", ar: "معدن", pron: "ميتال" },
            { en: "recycle", ar: "يعيد تدوير", pron: "ريسايكل" },
            { en: "produce", ar: "ينتج", pron: "بروديوس" },
            { en: "traditional", ar: "تقليدي", pron: "تراديشونال" },
          ],
          questions: [
            { type: "mcq", question: "Paper ___ made from trees.", options: ["is", "are", "were", "does"], answer: "is", explanation: "Paper غير معدود مفرد فيأخذ is made." },
            { type: "mcq", question: "Smartphones ___ sold all over the world.", options: ["are", "is", "has", "do"], answer: "are", explanation: "Smartphones جمع لذلك نستخدم are sold." },
            { type: "truefalse", question: "Passive voice uses a form of 'be' + past participle (V3).", answer: true, explanation: "صحيح، المبني للمجهول يتكون من فعل الكينونة + التصريف الثالث." },
            { type: "mcq", question: "This ring is made ___ gold.", options: ["of", "by", "at", "to"], answer: "of", explanation: "نستخدم made of عندما لا تتغير طبيعة المادة." },
          ],
        },
      ],
    },
    {
      unitNumber: 4,
      titleEn: "Technology Safety & Primary Exam Review",
      titleAr: "الوحدة الرابعة: أمان الإنترنت ومراجعة الشهادة الابتدائية",
      summary: "الأمان الرقمي، الضمائر الانعكاسية (myself / yourself)، وتدريب شامل للامتحان.",
      lessons: [
        {
          slug: "reflexive-pronouns-online",
          titleAr: "الضمائر الانعكاسية والأمان الرقمي (myself / themselves)",
          titleEn: "Reflexive Pronouns & Online Safety",
          grammar: "نستخدم الضمائر الانعكاسية عندما يعود الفعل على الفاعل نفسه:\nI → myself | you → yourself / yourselves | he → himself | she → herself | it → itself | we → ourselves | they → themselves.",
          examples: [
            { en: "Protect yourself by using a strong password.", ar: "احمِ نفسك باستخدام كلمة مرور قوية." },
            { en: "He fixed his bicycle by himself.", ar: "أصلح دراجته بنفسه." },
            { en: "We prepared the presentation ourselves.", ar: "جهزنا العرض التقديمي بأنفسنا." },
          ],
          tips: ["تذكّر أن صيغة الجمع تنتهي بـ -selves (ourselves, themselves) وليس -self."],
          vocab: [
            { en: "password", ar: "كلمة مرور", pron: "باسوورد" },
            { en: "website", ar: "موقع إلكتروني", pron: "ويبسايت" },
            { en: "private", ar: "خاص / سري", pron: "برايفت" },
            { en: "download", ar: "يحمّل ملفاً", pron: "داونلود" },
            { en: "safe", ar: "آمن", pron: "سيف" },
            { en: "keyboard", ar: "لوحة مفاتيح", pron: "كيبورد" },
          ],
          questions: [
            { type: "mcq", question: "She taught ___ how to code.", options: ["herself", "himself", "myself", "themselves"], answer: "herself", explanation: "الضمير الانعكاسي لـ She هو herself." },
            { type: "mcq", question: "The children organized the books by ___.", options: ["themselves", "himself", "itself", "myself"], answer: "themselves", explanation: "The children جمع (They) فالضمير هو themselves." },
            { type: "truefalse", question: "You should never share your password with strangers online.", answer: true, explanation: "صحيح، الحفاظ على سرية كلمة المرور أساس الأمان الرقمي." },
            { type: "mcq", question: "I made this sandwich ___.", options: ["myself", "yourself", "herself", "ourselves"], answer: "myself", explanation: "الضمير I يأخذ myself." },
          ],
        },
      ],
    },
  ],
  7: [
    {
      unitNumber: 1,
      titleEn: "Daily Life, Hobbies & Adverbs of Frequency",
      titleAr: "الوحدة الأولى: الحياة اليومية والهوايات وظروف التكرار",
      summary: "مراجعة شاملة للمضارع البسيط والمستمر وموقع ظروف التكرار في الجملة.",
      lessons: [
        {
          slug: "adverbs-frequency-tenses",
          titleAr: "ظروف التكرار والفرق بين المضارع البسيط والمستمر",
          titleEn: "Adverbs of Frequency & Present Tenses",
          grammar: "ظروف التكرار (always, usually, often, sometimes, rarely, never) تأتي قبل الفعل الرئيسي وبعد فعل الكينونة (am/is/are).\nالمضارع البسيط للعادات والحقائق، والمضارع المستمر لما يحدث الآن أو مؤقتاً.",
          examples: [
            { en: "He always arrives early for school.", ar: "هو يصل دائماً مبكراً للمدرسة." },
            { en: "She is never late for her English class.", ar: "هي لا تتأخر أبداً عن حصة الإنجليزية." },
            { en: "Usually I walk to school, but today I am taking the bus.", ar: "عادةً أمشي للمدرسة، لكن اليوم أستقل الحافلة." },
          ],
          tips: ["انتبه لموقع الظرف: قبل الفعل العادي (always reads) وبعد is/are (is always happy)."],
          vocab: [
            { en: "hobby", ar: "هواية", pron: "هوبي" },
            { en: "usually", ar: "عادةً", pron: "يوجوالي" },
            { en: "rarely", ar: "نادراً", pron: "ريرلي" },
            { en: "schedule", ar: "جدول زمني", pron: "سكيدجول" },
            { en: "volunteer", ar: "يتطوع", pron: "فولنتير" },
            { en: "routine", ar: "روتين يومي", pron: "روتين" },
          ],
          questions: [
            { type: "mcq", question: "Which sentence has the correct word order?", options: ["He is always polite.", "He always is polite.", "Always he is polite.", "He is polite always."], answer: "He is always polite.", explanation: "ظرف التكرار يأتي بعد فعل الكينونة is." },
            { type: "mcq", question: "Look! The students ___ an experiment in the lab.", options: ["are doing", "do", "does", "did"], answer: "are doing", explanation: "كلمة Look! تدل على حدث مستمر الآن." },
            { type: "truefalse", question: "We use Present Simple for scientific facts and habits.", answer: true, explanation: "صحيح، المضارع البسيط للحقائق العلمية والعادات." },
            { type: "mcq", question: "My brother ___ reads mystery novels on weekends.", options: ["often", "yesterday", "tomorrow", "ago"], answer: "often", explanation: "often ظرف تكرار يتوافق مع المضارع البسيط." },
          ],
        },
      ],
    },
    {
      unitNumber: 2,
      titleEn: "Storytelling & Past Narrative Tenses",
      titleAr: "الوحدة الثانية: سرد القصص وأزمنة الماضي",
      summary: "الربط المتقن بين الماضي البسيط والماضي المستمر واستخدام used to.",
      lessons: [
        {
          slug: "used-to-narrative",
          titleAr: "عادات الماضي (used to) وسرد الأحداث",
          titleEn: "Past Habits with used to",
          grammar: "للتعبير عن عادة في الماضي لم تعد موجودة الآن نستخدم:\nالإثبات: الفاعل + used to + فعل مجرد (People used to send letters by post).\nالنفي: الفاعل + didn't use to + فعل مجرد.\nالسؤال: Did + فاعل + use to + فعل مجرد؟",
          examples: [
            { en: "My grandfather used to ride horses when he was young.", ar: "اعتاد جدي ركوب الخيل عندما كان شاباً." },
            { en: "We didn't use to have smartphones twenty years ago.", ar: "لم نعتد امتلاك الهواتف الذكية قبل عشرين عاماً." },
            { en: "Did you use to live near the sea?", ar: "هل اعتدت العيش قرب البحر؟" },
          ],
          tips: ["احذف حرف d من used في النفي والسؤال بعد did / didn't لتصبح use to!"],
          vocab: [
            { en: "tradition", ar: "تقاليد", pron: "تراديشن" },
            { en: "generation", ar: "جيل", pron: "جينيريشن" },
            { en: "memory", ar: "ذكرى", pron: "ميموري" },
            { en: "century", ar: "قرن (100 عام)", pron: "سنتشري" },
            { en: "neighbor", ar: "جار", pron: "نيبر" },
            { en: "storyteller", ar: "راوي قصص", pron: "ستوريتيلر" },
          ],
          questions: [
            { type: "mcq", question: "She ___ live in a small village, but now she lives in the city.", options: ["used to", "use to", "is used", "using to"], answer: "used to", explanation: "في الجملة المثبتة نستخدم used to للعادة الماضية." },
            { type: "mcq", question: "They didn't ___ to have electricity in that old town.", options: ["use", "used", "using", "uses"], answer: "use", explanation: "بعد didn't نحذف الـ d فتصبح use to." },
            { type: "truefalse", question: "'Used to' describes habits that are still happening today.", answer: false, explanation: "خطأ، used to تصف عادات انتهت في الماضي." },
            { type: "mcq", question: "___ you use to play chess at primary school?", options: ["Did", "Do", "Were", "Have"], answer: "Did", explanation: "السؤال عن used to يكون باستخدام Did." },
          ],
        },
      ],
    },
    {
      unitNumber: 3,
      titleEn: "Environment, Wildlife & First Conditional",
      titleAr: "الوحدة الثالثة: البيئة والحياة البرية والشرط الأول",
      summary: "التعبير عن النتائج الواقعية المحتملة باستخدام If (First Conditional).",
      lessons: [
        {
          slug: "first-conditional-env",
          titleAr: "الجملة الشرطية من النوع الأول (If + Present Simple, will + V)",
          titleEn: "First Conditional for Real Possibilities",
          grammar: "تُستخدم الحالة الشرطية الأولى لمواقف حقيقية محتملة في المستقبل:\nIf + مضارع بسيط ، الفاعل + will / won't + فعل مجرد.\nيمكن وضع will في البداية بدون فاصلة: We will save water if we fix leaks.",
          examples: [
            { en: "If we plant more trees, our cities will become cooler.", ar: "إذا زرعنا مزيداً من الأشجار، ستصبح مدننا أبرد." },
            { en: "If you don't recycle plastic, it will pollute the ocean.", ar: "إذا لم تُعِد تدوير البلاستيك، فسيلوث المحيط." },
            { en: "What will happen if the temperature rises?", ar: "ماذا سيحدث إذا ارتفعت درجة الحرارة؟" },
          ],
          tips: ["لا نضع will أبداً داخل جملة If في الإنجليزية المدرسية!"],
          vocab: [
            { en: "environment", ar: "بيئة", pron: "إنفايرونمنت" },
            { en: "pollution", ar: "تلوث", pron: "بولوشن" },
            { en: "wildlife", ar: "حياة برية", pron: "وايلدلايف" },
            { en: "protect", ar: "يحمي", pron: "بروتيكت" },
            { en: "climate", ar: "مناخ", pron: "كلايمت" },
            { en: "solar", ar: "شمسي", pron: "سولار" },
          ],
          questions: [
            { type: "mcq", question: "If it ___ tomorrow, we will cancel the picnic.", options: ["rains", "will rain", "rained", "raining"], answer: "rains", explanation: "جملة If في الشرط الأول تأتي في المضارع البسيط." },
            { type: "mcq", question: "If we save electricity, we ___ reduce pollution.", options: ["will", "would", "did", "were"], answer: "will", explanation: "جواب الشرط في النوع الأول يستخدم will + فعل مجرد." },
            { type: "truefalse", question: "We can put 'will' right after 'if' in a First Conditional sentence.", answer: false, explanation: "خطأ، نستخدم المضارع البسيط بعد if وليس will." },
            { type: "mcq", question: "You will pass the test if you ___ carefully.", options: ["study", "studied", "will study", "studying"], answer: "study", explanation: "مضارع بسيط مع you هو study." },
          ],
        },
      ],
    },
    {
      unitNumber: 4,
      titleEn: "Travel, Directions & Polite Requests",
      titleAr: "الوحدة الرابعة: السفر والاتجاهات والطلب المهذب",
      summary: "استخدام Could you / Would you mind ومفردات المطارات والسياحة والاتجاهات.",
      lessons: [
        {
          slug: "polite-requests-travel",
          titleAr: "الطلب المهذب والاتجاهات (Could you / Would you mind)",
          titleEn: "Polite Requests & Giving Directions",
          grammar: "للطلب بأدب نستخدم:\nCould you + فعل مجرد؟ (Could you show me the way to the station?)\nWould you mind + الفعل + ing؟ (Would you mind opening the window?)",
          examples: [
            { en: "Could you tell me where the boarding gate is?", ar: "هل يمكنك إخباري أين بوابة الصعود للطائرة؟" },
            { en: "Go straight ahead and turn left at the traffic lights.", ar: "سر للأمام مباشرة وانعطف يساراً عند إشارة المرور." },
            { en: "Would you mind repeating that address, please?", ar: "هل تمانع تكرار ذلك العنوان من فضلك؟" },
          ],
          tips: ["تذكّر الفرق المهم: Could you + فعل مجرد، بينما Would you mind + V-ing."],
          vocab: [
            { en: "passport", ar: "جواز سفر", pron: "باسبورت" },
            { en: "boarding pass", ar: "بطاقة صعود", pron: "بوردينغ باس" },
            { en: "luggage", ar: "أمتعة سفر", pron: "لاغيج" },
            { en: "destination", ar: "وجهة سفر", pron: "دستينيشن" },
            { en: "straight ahead", ar: "للأمام مباشرة", pron: "ستريت أهيد" },
            { en: "tourist", ar: "سائح", pron: "توريست" },
          ],
          questions: [
            { type: "mcq", question: "Would you mind ___ me with this heavy suitcase?", options: ["helping", "help", "to help", "helped"], answer: "helping", explanation: "بعد Would you mind نستخدم الفعل مضافاً له ing." },
            { type: "mcq", question: "Could you ___ me the way to the museum?", options: ["show", "showing", "showed", "to show"], answer: "show", explanation: "بعد Could you يأتي الفعل مجرداً." },
            { type: "truefalse", question: "'Destination' means the place you are traveling to.", answer: true, explanation: "صحيح، الوجهة هي المكان الذي تسافر إليه." },
            { type: "mcq", question: "Go straight and ___ right at the corner.", options: ["turn", "turning", "turned", "turns"], answer: "turn", explanation: "في إعطاء الاتجاهات نستخدم فعل الأمر المجرد turn." },
          ],
        },
      ],
    },
  ],
  8: [
    {
      unitNumber: 1,
      titleEn: "Present Perfect with Since & For",
      titleAr: "الوحدة الأولى: المضارع التام مع Since و For",
      summary: "التمييز الدقيق بين بداية المدة الزمنية وطولها واستخدام How long...?",
      lessons: [
        {
          slug: "since-for-how-long",
          titleAr: "استخدام since و for مع المضارع التام",
          titleEn: "Present Perfect: Since vs. For",
          grammar: "نستخدم since قبل نقطة بداية زمنية محددة: since 2020, since Monday, since I was a child.\nنستخدم for قبل مدة زمنية كاملة: for three years, for two hours, for a long time.\nللسؤال عن المدة: How long have you studied English?",
          examples: [
            { en: "I have lived in this neighborhood for six years.", ar: "أعيش في هذا الحي منذ ست سنوات." },
            { en: "She has been on the school team since 2023.", ar: "هي في فريق المدرسة منذ عام 2023." },
            { en: "How long have you known your best friend?", ar: "منذ متى تعرف أعز أصدقائك؟" },
          ],
          tips: ["اختبار سريع: إذا كان بعد الفراغ رقم + مدة (3 days / 5 years) أو a/an اختر for فوراً."],
          vocab: [
            { en: "neighborhood", ar: "حي سكني", pron: "نيبرهود" },
            { en: "decade", ar: "عقد (10 سنوات)", pron: "ديكيد" },
            { en: "progress", ar: "تقدم", pron: "بروغريس" },
            { en: "improve", ar: "يحسّن", pron: "إمبروف" },
            { en: "fluent", ar: "طلق اللسان", pron: "فلوينت" },
            { en: "friendship", ar: "صداقة", pron: "فريندشيب" },
          ],
          questions: [
            { type: "mcq", question: "He has played the violin ___ five years.", options: ["for", "since", "ago", "at"], answer: "for", explanation: "five years مدة زمنية محسوبة فتأخذ for." },
            { type: "mcq", question: "We have been friends ___ primary school.", options: ["since", "for", "during", "from"], answer: "since", explanation: "primary school نقطة بداية محددة فتأخذ since." },
            { type: "truefalse", question: "We use 'since' before 'a long time'.", answer: false, explanation: "خطأ، نقول for a long time لأنها مدة زمنية." },
            { type: "mcq", question: "How ___ have you had this bicycle?", options: ["long", "many", "much", "far"], answer: "long", explanation: "للسؤال عن المدة نستخدم How long." },
          ],
        },
      ],
    },
    {
      unitNumber: 2,
      titleEn: "Second Conditional — Dreams & Advice",
      titleAr: "الوحدة الثانية: الشرط الثاني (الأحلام والنصائح)",
      summary: "التعبير عن المواقف التخيلية وغير المحتملة وإعطاء النصائح بـ If I were you.",
      lessons: [
        {
          slug: "second-conditional",
          titleAr: "الجملة الشرطية الثانية (If + Past Simple, would + V)",
          titleEn: "Second Conditional",
          grammar: "تُستخدم الشرطية الثانية للمواقف الخيالية أو النصيحة:\nIf + ماضٍ بسيط ، الفاعل + would / wouldn't + فعل مجرد.\nللنصيحة نستخدم صيغة ثابتة: If I were you, I would...",
          examples: [
            { en: "If I had more free time, I would learn calligraphy.", ar: "لو كان لدي وقت فراغ أكبر، لتعلمت فن الخط." },
            { en: "If I were you, I would organize a study timetable.", ar: "لو كنت مكانك، لنظمت جدولاً للمذاكرة." },
            { en: "What would you do if you won a scholarship?", ar: "ماذا ستفعل لو فزت بمنحة دراسية؟" },
          ],
          tips: ["تذكّر: في الشرط الثاني نفضل استخدام were مع جميع الضمائر (If I were you)."],
          vocab: [
            { en: "scholarship", ar: "منحة دراسية", pron: "سكولرشيب" },
            { en: "imagine", ar: "يتخيل", pron: "إيماجين" },
            { en: "timetable", ar: "جدول زمني", pron: "تايمتيبل" },
            { en: "opportunity", ar: "فرصة", pron: "أوبورتيونيتي" },
            { en: "calligraphy", ar: "فن الخط", pron: "كاليغرافي" },
            { en: "goal", ar: "هدف", pron: "غول" },
          ],
          questions: [
            { type: "mcq", question: "If I ___ you, I would revise every day.", options: ["were", "am", "will be", "have been"], answer: "were", explanation: "في الشرط الثاني للنصيحة نستخدم If I were you." },
            { type: "mcq", question: "If she spoke French, she ___ apply for that exchange program.", options: ["would", "will", "did", "has"], answer: "would", explanation: "جملة If في الماضي البسيط (spoke) فجواب الشرط would." },
            { type: "truefalse", question: "Second Conditional talks about imaginary or unlikely situations.", answer: true, explanation: "صحيح، الشرط الثاني للمواقف الخيالية أو غير المرجحة." },
            { type: "mcq", question: "We would travel more if tickets ___ cheaper.", options: ["were", "are", "will be", "be"], answer: "were", explanation: "نستخدم الماضي البسيط were في جملة If." },
          ],
        },
      ],
    },
    {
      unitNumber: 3,
      titleEn: "Passive Voice — Past & Present",
      titleAr: "الوحدة الثالثة: المبني للمجهول في المضارع والماضي",
      summary: "تحويل الجمل من المبني للمعلوم إلى المبني للمجهول في زمني المضارع والماضي.",
      lessons: [
        {
          slug: "passive-past-present",
          titleAr: "المبني للمجهول في الماضي البسيط (was / were + V3)",
          titleEn: "Past & Present Simple Passive",
          grammar: "في الماضي البسيط يتحول المبني للمجهول إلى:\nالمفعول به + was (مفرد) / were (جمع) + التصريف الثالث (V3).\nمثال: The ancient library was built over a thousand years ago.",
          examples: [
            { en: "The telescope was improved by early astronomers.", ar: "طُوّر التلسكوب على يد الفلكيين الأوائل." },
            { en: "Many manuscripts were preserved in historic libraries.", ar: "حُفظت مخطوطات كثيرة في المكتبات التاريخية." },
            { en: "When was the internet invented?", ar: "متى اختُرع الإنترنت؟" },
          ],
          tips: ["وجود تاريخ ماضٍ أو ago مع فعل مبني للمجهول يعني اختيار was / were + V3."],
          vocab: [
            { en: "manuscript", ar: "مخطوطة", pron: "مانيوسكريبت" },
            { en: "preserve", ar: "يحفظ / يصون", pron: "بريزيرف" },
            { en: "discover", ar: "يكتشف", pron: "ديسكفر" },
            { en: "architecture", ar: "عمارة", pron: "آركيتكتشر" },
            { en: "ancient", ar: "قديم جداً", pron: "إينشنت" },
            { en: "heritage", ar: "تراث", pron: "هيريتيج" },
          ],
          questions: [
            { type: "mcq", question: "The historic castle ___ built in the 12th century.", options: ["was", "were", "is", "has"], answer: "was", explanation: "القلعة مفرد والزمن ماضٍ فنستخدم was built." },
            { type: "mcq", question: "Hundreds of trees ___ planted in our city last spring.", options: ["were", "was", "are", "did"], answer: "were", explanation: "Hundreds of trees جمع في الماضي فتأخذ were." },
            { type: "truefalse", question: "In Passive Voice, we use 'by' when we want to mention who did the action.", answer: true, explanation: "صحيح، نستخدم by لذكر الفاعل الحقيقي عند الحاجة." },
            { type: "mcq", question: "Arabic coffee ___ served to guests as a sign of welcome.", options: ["is", "are", "were", "have"], answer: "is", explanation: "حقيقة عامة في المضارع مع مفرد غير معدود ← is served." },
          ],
        },
      ],
    },
    {
      unitNumber: 4,
      titleEn: "Quantifiers, Comparison & Media Literacy",
      titleAr: "الوحدة الرابعة: محددات الكمية والإعلام الرقمي",
      summary: "استخدام too / enough / a few / a little وتقييم الأخبار والمحتوى الرقمي.",
      lessons: [
        {
          slug: "too-enough-quantifiers",
          titleAr: "استخدام too و enough و a few / a little",
          titleEn: "Using too, enough, a few & a little",
          grammar: "too + صفة (أكثر من اللازم بشكل سلبي): The bag is too heavy.\nصفة + enough (كافٍ): He is old enough to lead the team.\nنستخدم a few مع الجمع المعدود، و a little مع غير المعدود.",
          examples: [
            { en: "This article is clear enough for everyone to understand.", ar: "هذا المقال واضح بما يكفي ليفهمه الجميع." },
            { en: "Don't spend too much time staring at screens.", ar: "لا تقضِ وقتاً أطول من اللازم في التحديق بالشاشات." },
            { en: "Only a few students missed the field trip.", ar: "تغيب عدد قليل فقط من الطلاب عن الرحلة." },
          ],
          tips: ["تذكّر الموقع: too تأتي قبل الصفة (too cold)، أما enough فتأتي بعد الصفة (warm enough) وقبل الاسم (enough time)."],
          vocab: [
            { en: "article", ar: "مقال", pron: "آرتيكل" },
            { en: "reliable", ar: "موثوق", pron: "ريلايابل" },
            { en: "source", ar: "مصدر", pron: "سورس" },
            { en: "headline", ar: "عنوان رئيسي", pron: "هيدلاين" },
            { en: "verify", ar: "يتحقق من", pron: "فيريفاي" },
            { en: "summary", ar: "ملخص", pron: "صمري" },
          ],
          questions: [
            { type: "mcq", question: "The coffee is ___ hot to drink right now.", options: ["too", "enough", "many", "few"], answer: "too", explanation: "قبل الصفة لإفادة الزيادة السلبية نستخدم too." },
            { type: "mcq", question: "She is brave ___ to speak in front of the whole school.", options: ["enough", "too", "much", "little"], answer: "enough", explanation: "enough تأتي بعد الصفة." },
            { type: "truefalse", question: "We use 'a few' with countable plural nouns.", answer: true, explanation: "صحيح، a few تُستخدم مع المعدود الجمع." },
            { type: "mcq", question: "We still have ___ time before the exam starts.", options: ["a little", "a few", "many", "several"], answer: "a little", explanation: "time غير معدود لذلك نستخدم a little." },
          ],
        },
      ],
    },
  ],
  9: [
    {
      unitNumber: 1,
      titleEn: "Reported Speech — Statements & Questions",
      titleAr: "الوحدة الأولى: الكلام المنقول (الجمل والأسئلة)",
      summary: "تحويل الكلام المباشر إلى غير مباشر مع تحويل الأزمنة والضمائر والظروف للشهادة المتوسطة/الإعدادية.",
      lessons: [
        {
          slug: "reported-speech-prep",
          titleAr: "الكلام المنقول (Reported Statements & Questions)",
          titleEn: "Reported Speech (Statements & Questions)",
          grammar: "عند نقل كلام في الماضي نُرجع الزمن خطوة للخلف:\nPresent Simple → Past Simple | Present Continuous → Past Continuous | will → would | can → could.\nفي السؤال المنقول نستخدم asked + if/whether (لأسئلة نعم/لا) أو أداة الاستفهام + الفاعل + الفعل (بترتيب جملة خبرية وليس سؤال!).",
          examples: [
            { en: "Direct: 'I am studying for the exam.' → He said he was studying for the exam.", ar: "قال إنه كان يدرس للامتحان." },
            { en: "Direct: 'Do you like physics?' → She asked me if I liked physics.", ar: "سألتني إن كنت أحب الفيزياء." },
            { en: "Direct: 'Where do you live?' → He asked where I lived.", ar: "سألني أين أعيش." },
          ],
          tips: ["أهم خطأ وزاري: لا تضع do/does/did في السؤال المنقول، وقدّم الفاعل على الفعل!"],
          vocab: [
            { en: "statement", ar: "جملة خبرية", pron: "ستيتمنت" },
            { en: "interview", ar: "مقابلة", pron: "إنترفيو" },
            { en: "journalist", ar: "صحفي", pron: "جورناليست" },
            { en: "announce", ar: "يعلن", pron: "أناونس" },
            { en: "reply", ar: "يرد / يجيب", pron: "ريبلاي" },
            { en: "confirm", ar: "يؤكد", pron: "كونفيرم" },
          ],
          questions: [
            { type: "mcq", question: "'I will help you,' said Ali. → Ali said he ___ help me.", options: ["would", "will", "can", "was"], answer: "would", explanation: "في الكلام المنقول تتحول will إلى would." },
            { type: "mcq", question: "'Where is the station?' → She asked me where ___.", options: ["the station was", "was the station", "is the station", "the station is"], answer: "the station was", explanation: "في السؤال المنقول نرتب الفاعل قبل الفعل ونحول للماضي." },
            { type: "truefalse", question: "We use 'if' or 'whether' when reporting Yes/No questions.", answer: true, explanation: "صحيح، أسئلة نعم ولا تُربط بـ if أو whether." },
            { type: "mcq", question: "'I can swim well.' → He told me he ___ swim well.", options: ["could", "can", "will", "did"], answer: "could", explanation: "تتحول can إلى could في الكلام المنقول." },
          ],
        },
      ],
    },
    {
      unitNumber: 2,
      titleEn: "Passive Voice — All Exam Tenses",
      titleAr: "الوحدة الثانية: المبني للمجهول في الأزمنة الامتحانية",
      summary: "المبني للمجهول مع المضارع التام (has/have been + V3) والأفعال الناقصة (can/will/must be + V3).",
      lessons: [
        {
          slug: "passive-modals-perfect",
          titleAr: "المبني للمجهول مع الأفعال الناقصة والمضارع التام",
          titleEn: "Passive with Modals & Present Perfect",
          grammar: "مع الأفعال الناقصة: المفعول + will / can / must / should + be + V3.\nمع المضارع التام: المفعول + has / have + been + V3.\nمثال: The new bridge has been opened. / Waste must be recycled.",
          examples: [
            { en: "Solar panels can be installed on school roofs.", ar: "يمكن تركيب الألواح الشمسية على أسطح المدارس." },
            { en: "The final exam schedule has been published today.", ar: "نُشر جدول الامتحانات النهائية اليوم." },
            { en: "All essays should be checked for spelling errors.", ar: "ينبغي مراجعة جميع الإنشاءات من الأخطاء الإملائية." },
          ],
          tips: ["تذكّر القاعدة السريعة: modal + be + V3، و has/have + been + V3."],
          vocab: [
            { en: "publish", ar: "ينشر", pron: "ببليش" },
            { en: "install", ar: "يركّب / يثبّت", pron: "إنستول" },
            { en: "renewable", ar: "متجدد", pron: "رينيوبل" },
            { en: "efficiency", ar: "كفاءة", pron: "إيفيشنسي" },
            { en: "project", ar: "مشروع", pron: "بروجكت" },
            { en: "inspect", ar: "يفحص / يفتش", pron: "إنسبكت" },
          ],
          questions: [
            { type: "mcq", question: "The report must ___ submitted before Friday.", options: ["be", "been", "being", "is"], answer: "be", explanation: "بعد الفعل الناقص must نضع be + V3." },
            { type: "mcq", question: "Three new schools have ___ built this year.", options: ["been", "be", "being", "was"], answer: "been", explanation: "في المضارع التام المجهول نستخدم have been + V3." },
            { type: "truefalse", question: "In 'The letter will be sent tomorrow', the verb is passive.", answer: true, explanation: "صحيح، will be + التصريف الثالث صيغة مبني للمجهول." },
            { type: "mcq", question: "Plastic bottles can be ___ into useful fabrics.", options: ["recycled", "recycle", "recycling", "recycles"], answer: "recycled", explanation: "نستخدم التصريف الثالث recycled بعد can be." },
          ],
        },
      ],
    },
    {
      unitNumber: 3,
      titleEn: "Defining & Non-Defining Relative Clauses",
      titleAr: "الوحدة الثالثة: جمل الوصل المعرِّفة وغير المعرِّفة",
      summary: "استخدام who, which, whose, where والفرق بين الجمل الوصلية بفواصل وبدون فواصل.",
      lessons: [
        {
          slug: "relative-whose-clauses",
          titleAr: "ضمائر الوصل والملكية (who / which / whose / where)",
          titleEn: "Relative Clauses & Whose",
          grammar: "نستخدم whose للدلالة على الملكية ويأتي بعدها اسم مملوك مباشرة: The student whose essay won is in Grade 9.\nفي الجملة غير المعرِّفة (بين فاصلتين) لا نستخدم that أبداً، بل who أو which فقط.",
          examples: [
            { en: "I met a scientist whose invention saves clean water.", ar: "قابلت عالماً ينقذ اختراعه المياه النظيفة." },
            { en: "My uncle, who lives in Dubai, is an engineer.", ar: "عمي، الذي يعيش في دبي، مهندس." },
            { en: "This is the museum where we saw ancient coins.", ar: "هذا هو المتحف حيث رأينا العملات القديمة." },
          ],
          tips: ["إذا وجدت اسماً بعد الفراغ يمتلكه الاسم قبل الفراغ فاختر whose فوراً."],
          vocab: [
            { en: "biography", ar: "سيرة ذاتية", pron: "بايوغرافي" },
            { en: "achievement", ar: "إنجاز", pron: "أتشيفمنت" },
            { en: "pioneer", ar: "رائد / مبدع", pron: "بايونير" },
            { en: "award", ar: "جائزة", pron: "أوورد" },
            { en: "scholar", ar: "باحث / عالم", pron: "سكولر" },
            { en: "inspire", ar: "يُلهم", pron: "إنسباير" },
          ],
          questions: [
            { type: "mcq", question: "That is the author ___ book became a bestseller.", options: ["whose", "who", "which", "where"], answer: "whose", explanation: "الكتاب ملك للمؤلف لذلك نستخدم whose." },
            { type: "mcq", question: "Cairo, ___ is the capital of Egypt, sits on the Nile.", options: ["which", "that", "who", "where"], answer: "which", explanation: "بين الفواصل في الجملة غير المعرِّفة نستخدم which ولا نستخدم that." },
            { type: "truefalse", question: "'That' can be used in non-defining relative clauses between commas.", answer: false, explanation: "خطأ، لا يجوز استخدام that بين الفواصل." },
            { type: "mcq", question: "She thanked the coach ___ trained the team.", options: ["who", "which", "whose", "where"], answer: "who", explanation: "coach شخص عاقل يتبعه فعل مباشرة فنختار who." },
          ],
        },
      ],
    },
    {
      unitNumber: 4,
      titleEn: "Careers, Formal Letters & National Exam Skills",
      titleAr: "الوحدة الرابعة: المستقبل المهني والإنشاء ومهارات الشهادة",
      summary: "كتابة الرسائل الرسمية والفقرات المتماسكة وتدريب شامل على أسئلة الشهادة المتوسطة/الإعدادية.",
      lessons: [
        {
          slug: "formal-writing-exam-prep",
          titleAr: "الكتابة الرسمية وأدوات الترابط (However / Moreover / Therefore)",
          titleEn: "Formal Connectors & Exam Writing",
          grammar: "لرفع درجة الإنشاء في الامتحان الوطني نستخدم أدوات ربط رسمية:\nللإضافة: Moreover / Furthermore / In addition.\nللتناقض: However / Although / Despite.\nللنتيجة: Therefore / As a result.",
          examples: [
            { en: "Although the exam was challenging, she scored 98%.", ar: "رغم أن الامتحان كان صعباً، حققت 98%." },
            { en: "Reading expands vocabulary. Moreover, it strengthens writing.", ar: "القراءة توسع المفردات، وعلاوة على ذلك تقوي الكتابة." },
            { en: "He practiced daily; therefore, his English improved rapidly.", ar: "تدرّب يومياً؛ ولذلك تحسنت إنجليزيته بسرعة." },
          ],
          tips: ["تذكّر: يتبع Although جملة كاملة (فاعل + فعل)، بينما يتبع Despite اسم أو فعل مضاف له ing."],
          vocab: [
            { en: "career", ar: "مسار مهني", pron: "كارير" },
            { en: "moreover", ar: "علاوة على ذلك", pron: "مور أوفر" },
            { en: "however", ar: "ومع ذلك", pron: "هاو إيفر" },
            { en: "therefore", ar: "ولذلك", pron: "ذيرفور" },
            { en: "conclusion", ar: "خاتمة", pron: "كونكلوجن" },
            { en: "qualifications", ar: "مؤهلات", pron: "كواليفيكيشنز" },
          ],
          questions: [
            { type: "mcq", question: "___ the heavy rain, the match continued.", options: ["Despite", "Although", "Because", "However"], answer: "Despite", explanation: "the heavy rain عبارة اسمية وليست جملة كاملة فتأخذ Despite." },
            { type: "mcq", question: "She wanted to study medicine; ___, she focused on biology.", options: ["therefore", "although", "despite", "but"], answer: "therefore", explanation: "therefore تعبر عن النتيجة المنطقية." },
            { type: "truefalse", question: "'Although' is followed by a subject and a verb.", answer: true, explanation: "صحيح، يتبع Although جملة كاملة بفاعل وفعل." },
            { type: "mcq", question: "In a formal email, we end with ___.", options: ["Yours sincerely,", "See ya!", "Hey buddy,", "Bye now"], answer: "Yours sincerely,", explanation: "الختام الرسمي للرسائل هو Yours sincerely أو Yours faithfully." },
          ],
        },
      ],
    },
  ],
  10: [
    {
      unitNumber: 1,
      titleEn: "Past Perfect & Sequencing Events",
      titleAr: "الوحدة الأولى: الماضي التام وترتيب الأحداث",
      summary: "التمييز بين الحدث الأقدم والحدث الأحدث في الماضي باستخدام had + V3 مع after, before, by the time.",
      lessons: [
        {
          slug: "past-perfect-sequencing",
          titleAr: "الماضي التام (had + V3) مع after / before / by the time",
          titleEn: "Past Perfect & Time Clauses",
          grammar: "يُستخدم الماضي التام (had + V3) للحدث الذي وقع أولاً قبل حدث ماضٍ آخر.\nAfter / As soon as + ماضٍ تام ، ماضٍ بسيط.\nBefore / By the time + ماضٍ بسيط ، ماضٍ تام.",
          examples: [
            { en: "After we had reviewed the notes, we took the quiz.", ar: "بعد أن راجعنا الملاحظات، أدينا الاختبار." },
            { en: "By the time we reached the airport, the plane had already taken off.", ar: "بحلول وصولنا المطار، كانت الطائرة قد أقلعت بالفعل." },
            { en: "She had never visited Petra before last summer.", ar: "لم يسبق لها زيارة البتراء قبل الصيف الماضي." },
          ],
          tips: ["احفظ القاعدة الذهبية: الحدث الأقدم (رقم 1) ← had + V3، والحدث الثاني ← ماضٍ بسيط."],
          vocab: [
            { en: "departure", ar: "مغادرة", pron: "ديبارتشر" },
            { en: "sequence", ar: "تسلسل", pron: "سيكوينس" },
            { en: "prior", ar: "سابق / قبل", pron: "برايور" },
            { en: "accomplish", ar: "يُنجز", pron: "أكومبليش" },
            { en: "deadline", ar: "موعد نهائي", pron: "ديدلاين" },
            { en: "outcome", ar: "نتيجة / مخرج", pron: "آوتكم" },
          ],
          questions: [
            { type: "mcq", question: "By the time the teacher arrived, the students ___ the lab.", options: ["had prepared", "prepared", "prepare", "have prepared"], answer: "had prepared", explanation: "بعد By the time + ماضٍ بسيط نستخدم الماضي التام had + V3." },
            { type: "mcq", question: "After she ___ her essay, she proofread every paragraph.", options: ["had finished", "finishes", "will finish", "is finishing"], answer: "had finished", explanation: "After يتبعها الحدث الأقدم في الماضي التام." },
            { type: "truefalse", question: "Past Perfect uses 'had' + past participle (V3) for all subjects.", answer: true, explanation: "صحيح، had ثابتة مع المفرد والجمع." },
            { type: "mcq", question: "Before he moved abroad, he ___ Arabic literature.", options: ["had studied", "studies", "is studying", "will study"], answer: "had studied", explanation: "الدراسة سبقت الانتقال لذلك تأخذ الماضي التام." },
          ],
        },
      ],
    },
    {
      unitNumber: 2,
      titleEn: "Modals of Deduction & Speculation",
      titleAr: "الوحدة الثانية: أفعال الاستنتاج والاحتمال",
      summary: "الاستنتاج المنطقي في الحاضر والماضي باستخدام must be, can't be, might be / must have + V3.",
      lessons: [
        {
          slug: "modals-deduction",
          titleAr: "أفعال الاستنتاج (must / can't / might)",
          titleEn: "Modals of Deduction (Present & Past)",
          grammar: "للتيقن الإيجابي: must + فعل مجرد (أو must have + V3 للماضي).\nللتيقن بالنفي (مستحيل): can't + فعل مجرد (أو can't have + V3 للماضي).\nللاحتمال: might / could + فعل مجرد.",
          examples: [
            { en: "Her lights are on; she must be studying.", ar: "أضواء غرفتها مضاءة؛ لا بد أنها تدرس." },
            { en: "That can't be Sami—he is traveling in Oman this week.", ar: "مستحيل أن يكون هذا سامي، فهو مسافر في عُمان هذا الأسبوع." },
            { en: "The streets are wet; it must have rained last night.", ar: "الشوارع مبللة؛ لا بد أنها أمطرت الليلة الماضية." },
          ],
          tips: ["تذكّر: عكس must في الاستنتاج هو can't وليس mustn't!"],
          vocab: [
            { en: "evidence", ar: "دليل", pron: "إيفيدنس" },
            { en: "deduce", ar: "يستنتج", pron: "ديديوس" },
            { en: "certain", ar: "متأكد", pron: "سيرتن" },
            { en: "hypothesis", ar: "فرضية", pron: "هايبوثيسيس" },
            { en: "clue", ar: "مفتاح / أثر", pron: "كلو" },
            { en: "logical", ar: "منطقي", pron: "لوجيكال" },
          ],
          questions: [
            { type: "mcq", question: "He has been working for twelve hours; he ___ be exhausted.", options: ["must", "can't", "shouldn't", "didn't"], answer: "must", explanation: "استنتاج منطقي شبه مؤكد نستخدم معه must." },
            { type: "mcq", question: "That ___ be the right answer—it is completely illogical.", options: ["can't", "mustn't", "might", "must"], answer: "can't", explanation: "لنفي الاستنتاج واستبعاد الأمر نستخدم can't." },
            { type: "truefalse", question: "'Must have + V3' is used for strong deductions about the past.", answer: true, explanation: "صحيح، نستنتج بها حدثاً شبه مؤكد في الماضي." },
            { type: "mcq", question: "I am not sure where Lina is; she ___ be in the library.", options: ["might", "mustn't", "can't", "has"], answer: "might", explanation: "عدم التأكد (not sure) يناسبه might." },
          ],
        },
      ],
    },
    {
      unitNumber: 3,
      titleEn: "Science, AI & Innovation",
      titleAr: "الوحدة الثالثة: العلوم والذكاء الاصطناعي والابتكار",
      summary: "مفردات التقنية الحديثة، المستقبل المستمر والتام، وكتابة المقالات العلمية.",
      lessons: [
        {
          slug: "future-continuous-perfect",
          titleAr: "المستقبل المستمر والمستقبل التام (will be V-ing / will have V3)",
          titleEn: "Future Continuous & Future Perfect",
          grammar: "المستقبل المستمر (will be + V-ing): لفعل سيكون مستمراً في وقت محدد بالمستقبل (At 9 p.m. tomorrow, I will be revising).\nالمستقبل التام (will have + V3): لفعل سيكتمل قبل موعد مستقبلي مع by (By 2030, solar cities will have expanded).",
          examples: [
            { en: "By 2030, researchers will have developed cleaner batteries.", ar: "بحلول عام 2030، سيكون الباحثون قد طوروا بطاريات أنظف." },
            { en: "This time next week, we will be presenting our robotics project.", ar: "في مثل هذا الوقت الأسبوع القادم سنكون نعرض مشروع الروبوتات." },
            { en: "Will you have finished the lab report by Friday?", ar: "هل ستكون قد أنهيت تقرير المختبر بحلول الجمعة؟" },
          ],
          tips: ["وجود By + تاريخ مستقبلي (By 2030 / By next month) إشارة ذهبية للمستقبل التام will have + V3."],
          vocab: [
            { en: "innovation", ar: "ابتكار", pron: "إنوفيشن" },
            { en: "sustainable", ar: "مستدام", pron: "سستينابل" },
            { en: "algorithm", ar: "خوارزمية", pron: "ألغوريذم" },
            { en: "breakthrough", ar: "إنجاز علمي فارق", pron: "بريكثرو" },
            { en: "robotics", ar: "علم الروبوتات", pron: "روبوتيكس" },
            { en: "researcher", ar: "باحث", pron: "ريسيرتشر" },
          ],
          questions: [
            { type: "mcq", question: "By next June, the students ___ all twelve units.", options: ["will have completed", "complete", "were completing", "had completed"], answer: "will have completed", explanation: "By + زمن مستقبلي تستدعي المستقبل التام." },
            { type: "mcq", question: "At 10 a.m. tomorrow, we ___ our final physics experiment.", options: ["will be conducting", "conducted", "have conducted", "conduct"], answer: "will be conducting", explanation: "وقت محدد في المستقبل يتطلب المستقبل المستمر." },
            { type: "truefalse", question: "Future Perfect is formed with 'will have + past participle (V3)'.", answer: true, explanation: "صحيح، هذه هي صيغة المستقبل التام." },
            { type: "mcq", question: "Clean energy helps build a ___ future.", options: ["sustainable", "polluted", "fragile", "outdated"], answer: "sustainable", explanation: "sustainable (مستدام) هي الكلمة الدقيقة." },
          ],
        },
      ],
    },
    {
      unitNumber: 4,
      titleEn: "Academic Essay Writing & Critical Reading",
      titleAr: "الوحدة الرابعة: المقال الأكاديمي والقراءة النقدية",
      summary: "بناء الفقرات الجدلية (For & Against)، جملة الأطروحة، والتلخيص الدقيق.",
      lessons: [
        {
          slug: "gerunds-infinitives-academic",
          titleAr: "المصدر والاسم الفعلي (Gerund vs. Infinitive)",
          titleEn: "Gerunds (V-ing) & Infinitives (to + V)",
          grammar: "بعض الأفعال يتبعها V-ing: enjoy, avoid, suggest, consider, finish, mind.\nوبعض الأفعال يتبعها to + فعل مجرد: decide, plan, hope, promise, refuse, manage.\nبعد حروف الجر دائماً نضع V-ing: interested in learning, good at solving.",
          examples: [
            { en: "She suggested organizing a community clean-up day.", ar: "اقترحت تنظيم يوم تطوعي لتنظيف الحي." },
            { en: "They decided to launch an online student magazine.", ar: "قرروا إطلاق مجلة طلابية إلكترونية." },
            { en: "He is passionate about designing eco-friendly homes.", ar: "هو شغوف بتصميم المنازل الصديقة للبيئة." },
          ],
          tips: ["قاعدة ثابتة في جميع الامتحانات: أي حرف جر (in, on, at, about, of, for, without) يتبعه الفعل بصيغة ing."],
          vocab: [
            { en: "argument", ar: "حجة / نقاش", pron: "آرغيومنت" },
            { en: "perspective", ar: "وجهة نظر", pron: "بيرسبكتيف" },
            { en: "critical", ar: "نقدي / دقيق", pron: "كريتيكال" },
            { en: "coherent", ar: "متماسك", pron: "كوهيرنت" },
            { en: "evaluate", ar: "يقيّم", pron: "إيفاليويت" },
            { en: "persuade", ar: "يقنع", pron: "بيرسويد" },
          ],
          questions: [
            { type: "mcq", question: "We look forward to ___ from the scholarship committee.", options: ["hearing", "hear", "heard", "hears"], answer: "hearing", explanation: "to هنا حرف جر في عبارة look forward to لذلك يتبعها V-ing." },
            { type: "mcq", question: "The team managed ___ the prototype on schedule.", options: ["to build", "building", "built", "build"], answer: "to build", explanation: "الفعل manage يتبعه to + فعل مجرد." },
            { type: "truefalse", question: "Verbs after prepositions like 'without' or 'about' take the -ing form.", answer: true, explanation: "صحيح، حروف الجر يتبعها اسم أو V-ing." },
            { type: "mcq", question: "Avoid ___ personal data on public computers.", options: ["saving", "to save", "save", "saved"], answer: "saving", explanation: "الفعل avoid يتبعه V-ing دائماً." },
          ],
        },
      ],
    },
  ],
  11: [
    {
      unitNumber: 1,
      titleEn: "Third & Mixed Conditionals",
      titleAr: "الوحدة الأولى: الشرط الثالث والشرط المختلط",
      summary: "التعبير عن الندم على الماضي وتحليل نتائج قرارات تاريخية وشخصية.",
      lessons: [
        {
          slug: "third-conditional-regret",
          titleAr: "الشرط الثالث (If + had + V3, would have + V3)",
          titleEn: "Third Conditional",
          grammar: "يُستخدم الشرط الثالث لمواقف ماضية مستحيلة التغيير (ندم أو تخيل نتيجة بديلة):\nIf + الفاعل + had + V3 ، الفاعل + would / could / might + have + V3.",
          examples: [
            { en: "If he had revised the grammar unit, he would have passed easily.", ar: "لو أنه راجع وحدة القواعد، لنجح بسهولة." },
            { en: "We wouldn't have missed the train if we had left earlier.", ar: "لما فاتنا القطار لو غادرنا أبكر." },
            { en: "If she had known about the workshop, she would have attended.", ar: "لو علمت بالورشة، لكانت قد حضرت." },
          ],
          tips: ["تأكد من وجود الطرفين الكاملين: had + V3 في جملة If، و would have + V3 في جواب الشرط."],
          vocab: [
            { en: "regret", ar: "ندم", pron: "ريغريت" },
            { en: "consequence", ar: "عاقبة / نتيجة", pron: "كونسيكوينس" },
            { en: "prevent", ar: "يمنع", pron: "بريفنت" },
            { en: "decision", ar: "قرار", pron: "ديسيجن" },
            { en: "hindsight", ar: "إدراك متأخر", pron: "هايندسايت" },
            { en: "alternative", ar: "بديل", pron: "أولتيرناتيف" },
          ],
          questions: [
            { type: "mcq", question: "If they had checked the map, they ___ lost.", options: ["wouldn't have got", "won't get", "didn't get", "wouldn't get"], answer: "wouldn't have got", explanation: "الشرط الثالث يتطلب would/wouldn't have + V3." },
            { type: "mcq", question: "She would have won the medal if she ___ harder.", options: ["had trained", "trained", "trains", "would train"], answer: "had trained", explanation: "جواب الشرط would have won يستدعي الماضي التام had trained." },
            { type: "truefalse", question: "Third Conditional describes imaginary situations in the past.", answer: true, explanation: "صحيح، يصف مواقف ماضية غير قابلة للتغيير." },
            { type: "mcq", question: "If we ___ the warning, we could have avoided the delay.", options: ["had heard", "hear", "would hear", "have heard"], answer: "had heard", explanation: "في جملة If بالشرط الثالث نستخدم had + V3." },
          ],
        },
      ],
    },
    {
      unitNumber: 2,
      titleEn: "Wishes & Regrets — I wish / If only",
      titleAr: "الوحدة الثانية: التمني والندم (I wish / If only)",
      summary: "التمييز الدقيق بين التمني في الحاضر (ماضٍ بسيط) والندم على الماضي (ماضٍ تام).",
      lessons: [
        {
          slug: "wish-if-only",
          titleAr: "قاعدة التمني والندم (I wish / If only)",
          titleEn: "Wishes & Regrets (I wish / If only)",
          grammar: "للتمني حول وضع حالي (الآن): I wish / If only + ماضٍ بسيط (I wish I spoke three languages).\nللندم على حدث انتهى في الماضي: I wish / If only + ماضٍ تام had + V3 (If only I had listened to my teacher).",
          examples: [
            { en: "I wish I had more hours in the day to read.", ar: "أتمنى لو كان لدي ساعات أكثر في اليوم للقراءة." },
            { en: "If only they had backed up their research files yesterday!", ar: "ليتهم حفظوا نسخة احتياطية لملفات بحثهم أمس!" },
            { en: "She wishes she hadn't stayed up so late before the test.", ar: "تتمنى لو أنها لم تسهر كثيراً قبل الاختبار." },
          ],
          tips: ["قاعدة الامتحان: إذا كانت الجملة الأصلية مثبته في الماضي ننفيها بـ hadn't + V3، وإذا كانت منفية نثبتها بـ had + V3."],
          vocab: [
            { en: "ambition", ar: "طموح", pron: "أمبيشن" },
            { en: "back up", ar: "يحفظ نسخة احتياطية", pron: "باك أب" },
            { en: "discipline", ar: "انضباط", pron: "ديسيبلين" },
            { en: "priority", ar: "أولوية", pron: "برايوريتي" },
            { en: "reflect", ar: "يتأمل / يراجع", pron: "ريفليكت" },
            { en: "determined", ar: "مصمّم / عازم", pron: "ديتيرميند" },
          ],
          questions: [
            { type: "mcq", question: "I failed the quiz. I wish I ___ harder last night.", options: ["had studied", "study", "studied", "will study"], answer: "had studied", explanation: "الندم على الماضي (last night) يتطلب had + V3." },
            { type: "mcq", question: "I don't know how to drive yet. I wish I ___ drive.", options: ["could", "can", "will", "had"], answer: "could", explanation: "للتمني في الحاضر نحول can إلى could." },
            { type: "truefalse", question: "'If only' expresses a stronger feeling of wish or regret than 'I wish'.", answer: true, explanation: "صحيح، If only تعطي نبرة تمنٍ أو ندم أقوى وبنفس القاعدة النحوية." },
            { type: "mcq", question: "He regrets spending all his savings. He wishes he ___ them.", options: ["hadn't spent", "didn't spend", "doesn't spend", "hasn't spent"], answer: "hadn't spent", explanation: "ندم على فعل ماضٍ مثبت فننفيه بـ hadn't + V3." },
          ],
        },
      ],
    },
    {
      unitNumber: 3,
      titleEn: "Causative Verbs — Have / Get Something Done",
      titleAr: "الوحدة الثالثة: الصيغة السببية (have / get something done)",
      summary: "التعبير عن تكليف شخص مختص بإنجاز عمل لنا، وصياغة make + مفعول + فعل مجرد.",
      lessons: [
        {
          slug: "causative-have-get",
          titleAr: "الأفعال السببية (have / get + مفعول + V3 / make)",
          titleEn: "Causative Have, Get & Make",
          grammar: "عندما نكلف شخصاً آخر بعمل خدمة لنا:\nالفاعل + have / get (بأي زمن) + الشيء (المفعول) + التصريف الثالث V3.\nمثال: I had my laptop repaired yesterday.\nمع make: السبب + made + المفعول + فعل مجرد (The noise made him look outside).",
          examples: [
            { en: "We had our house painted before Eid.", ar: "جعلنا منزلنا يُطلى قبل العيد." },
            { en: "She is getting her eyes tested tomorrow.", ar: "ستفحص عينيها لدى المختص غداً." },
            { en: "The inspiring speech made the students work harder.", ar: "جعل الخطاب الملهم الطلاب يعملون بجد أكبر." },
          ],
          tips: ["تذكّر: مع have/get يأتي التصريف الثالث V3 بعد الشيء، أما بعد made + شخص فيأتي فعل مجرد بدون to!"],
          vocab: [
            { en: "repair", ar: "يصلح", pron: "ريبير" },
            { en: "mechanic", ar: "ميكانيكي", pron: "ميكانيك" },
            { en: "optician", ar: "فاحص نظر", pron: "أوبتيشن" },
            { en: "tailor", ar: "خياط", pron: "تيلور" },
            { en: "service", ar: "خدمة صيانة", pron: "سيرفيس" },
            { en: "renovate", ar: "يجدد مبنى", pron: "رينوفيت" },
          ],
          questions: [
            { type: "mcq", question: "My father had his car ___ at the garage yesterday.", options: ["fixed", "fix", "fixing", "to fix"], answer: "fixed", explanation: "في الصيغة السببية نضع التصريف الثالث V3 بعد المفعول." },
            { type: "mcq", question: "The bright sun made us ___ our sunglasses.", options: ["wear", "to wear", "wearing", "worn"], answer: "wear", explanation: "بعد make + مفعول يأتي فعل مجرد بدون to." },
            { type: "truefalse", question: "'I cut my hair' and 'I had my hair cut' mean the exact same thing.", answer: false, explanation: "خطأ، الثانية تعني أن الحلاق قص شعري وليس أنا بنفسي." },
            { type: "mcq", question: "They are going to get the roof ___ next week.", options: ["repaired", "repair", "repairing", "repairs"], answer: "repaired", explanation: "get + المفعول + التصريف الثالث repaired." },
          ],
        },
      ],
    },
    {
      unitNumber: 4,
      titleEn: "Global Economy, Literature & Critical Analysis",
      titleAr: "الوحدة الرابعة: الاقتصاد العالمي والأدب والتحليل النقدي",
      summary: "مفردات الأعمال والبيئة المستدامة، تحليل الشخصيات الأدبية، والمقالات الإقناعية.",
      lessons: [
        {
          slug: "inversion-emphasis-lit",
          titleAr: "التوكيد والقلب النحوي (Not only... but also / It is... that)",
          titleEn: "Emphasis, Cleft Sentences & Inversion",
          grammar: "للتركيز على عنصر معين نستخدم الجمل المنقسمة (Cleft Sentences):\nIt was Ibn Sina who wrote The Canon of Medicine.\nللتأكيد القوي نستخدم Not only + فعل مساعد + فاعل + فعل... but also:\nNot only did she win first place, but she also broke the record.",
          examples: [
            { en: "It was in 1969 that humans first walked on the moon.", ar: "في عام 1969 تحديداً سار الإنسان لأول مرة على القمر." },
            { en: "Not only does reading improve focus, but it also lowers stress.", ar: "لا تحسن القراءة التركيز فحسب، بل تقلل التوتر أيضاً." },
            { en: "The thing that matters most is daily consistency.", ar: "الأمر الأهم هو الاستمرارية اليومية." },
          ],
          tips: ["تُعد الجمل المنقسمة (It is / What ... is) من أشهر أسئلة القواعد في التوجيهي والثانوية العامة!"],
          vocab: [
            { en: "economy", ar: "اقتصاد", pron: "إيكونومي" },
            { en: "entrepreneur", ar: "رائد أعمال", pron: "أونتربرينور" },
            { en: "metaphor", ar: "استعارة أدبية", pron: "ميتافور" },
            { en: "protagonist", ar: "بطل القصة", pron: "بروتاغونيست" },
            { en: "theme", ar: "فكرة رئيسية / محور", pron: "ثيم" },
            { en: "impact", ar: "أثر / تأثير", pron: "إمباكت" },
          ],
          questions: [
            { type: "mcq", question: "It was Al-Khwarizmi ___ founded algebra.", options: ["who", "which", "where", "when"], answer: "who", explanation: "للتركيز على شخص في الجملة المنقسمة نستخدم who." },
            { type: "mcq", question: "Not only ___ he speak Arabic, but he also speaks German.", options: ["does", "is", "has", "do"], answer: "does", explanation: "بعد Not only في البداية نُقدم الفعل المساعد does على الفاعل." },
            { type: "truefalse", question: "Cleft sentences are used to emphasize a specific piece of information.", answer: true, explanation: "صحيح، الجمل المنقسمة تُستخدم لإبراز معلومة محددة." },
            { type: "mcq", question: "The ___ of the novel faces a difficult moral choice.", options: ["protagonist", "equation", "receipt", "headline"], answer: "protagonist", explanation: "بطل العمل الأدبي يُسمى protagonist." },
          ],
        },
      ],
    },
  ],
  12: [
    {
      unitNumber: 1,
      titleEn: "Complete Tenses Mastery (Baccalaureate / Tawjihi)",
      titleAr: "الوحدة الأولى: إتقان الأزمنة الكاملة للبكالوريا والتوجيهي",
      summary: "مراجعة مركزة لأهم أسئلة الأزمنة المتقاطعة في الامتحانات الوطنية للشهادة الثانوية.",
      lessons: [
        {
          slug: "tenses-mastery-g12",
          titleAr: "الأزمنة المركبة والتمييز الامتحاني الدقيق",
          titleEn: "Advanced Tense Contrasts for Final Exams",
          grammar: "الفرق الامتحاني الذهبي:\n1) المضارع التام البسيط (have/has + V3) يركز على النتيجة والعدد (I have written three essays).\n2) المضارع التام المستمر (have/has been + V-ing) يركز على الاستمرار والمدة (I have been studying since 4 p.m.).\n3) الماضي التام المستمر (had been + V-ing) لحدث استمر قبل نقطة ماضية.",
          examples: [
            { en: "She has been preparing for the national exams for six months.", ar: "إنها تستعد للامتحانات الوطنية منذ ستة أشهر." },
            { en: "How many past papers have you solved so far?", ar: "كم عدد الأسئلة الوزارية السابقة التي حللتها حتى الآن؟" },
            { en: "They were tired because they had been working since dawn.", ar: "كانوا متعبين لأنهم كانوا يعملون منذ الفجر." },
          ],
          tips: ["وجود How many أو أفعال الحالة (know, believe, own) يفرض التام البسيط وليس المستمر!"],
          vocab: [
            { en: "curriculum", ar: "منهج دراسي", pron: "كوريكيولوم" },
            { en: "proficiency", ar: "إتقان / كفاءة لغوية", pron: "بروفيشنسي" },
            { en: "comprehension", ar: "استيعاب مقروء", pron: "كومبريهينشن" },
            { en: "perseverance", ar: "مثابرة", pron: "بيرسيفيرانس" },
            { en: "distinction", ar: "امتياز وتفوق", pron: "ديستينكشن" },
            { en: "milestone", ar: "محطة فارقة", pron: "مايلستون" },
          ],
          questions: [
            { type: "mcq", question: "I ___ my best friend for over ten years.", options: ["have known", "have been knowing", "am knowing", "knowed"], answer: "have known", explanation: "الفعل know فعل حالة لا يأتي مستمراً لذلك نستخدم المضارع التام البسيط." },
            { type: "mcq", question: "Her hands were covered in paint because she ___ the mural all morning.", options: ["had been painting", "has painted", "paints", "will paint"], answer: "had been painting", explanation: "أثر في الماضي (were covered) سببه نشاط مستمر ← ماضٍ تام مستمر." },
            { type: "truefalse", question: "Stative verbs like 'know' and 'believe' are not normally used in continuous tenses.", answer: true, explanation: "صحيح، أفعال الحالة والإدراك لا تُستخدم في الأزمنة المستمرة." },
            { type: "mcq", question: "How many chapters ___ you revised so far?", options: ["have", "did", "were", "are"], answer: "have", explanation: "so far من أبرز دلالات المضارع التام." },
          ],
        },
      ],
    },
    {
      unitNumber: 2,
      titleEn: "All Conditionals & Regrets Review",
      titleAr: "الوحدة الثانية: جميع الحالات الشرطية والندم (وزاري)",
      summary: "مقارنة شاملة بين الحالات الشرطية (0, 1, 2, 3) و Unless و Provided that و I wish.",
      lessons: [
        {
          slug: "all-conditionals-unless",
          titleAr: "مراجعة الشرط (0–3) واستخدام Unless و Provided that",
          titleEn: "All Conditionals, Unless & Wishes",
          grammar: "Unless = If ... not (ما لم): You won't succeed unless you practice.\nProvided that / As long as = بشرط أن.\nراجع الجدول:\nZero: If + Present, Present | First: If + Present, will + V | Second: If + Past, would + V | Third: If + had V3, would have V3.",
          examples: [
            { en: "Unless you manage your time, you will feel overwhelmed.", ar: "ما لم تنظم وقتك، ستشعر بالضغط." },
            { en: "You can join the university program provided that you pass the interview.", ar: "يمكنك الالتحاق بالبرنامج الجامعي بشرط اجتياز المقابلة." },
            { en: "If water reaches 100°C, it boils.", ar: "إذا وصل الماء إلى 100 درجة مئوية، يغلي." },
          ],
          tips: ["تذكّر: Unless تحمل معنى النفي داخلها، فلا تضع معها don't أو didn't!"],
          vocab: [
            { en: "unless", ar: "ما لم / إذا لم", pron: "أنليس" },
            { en: "provided that", ar: "بشرط أن", pron: "بروفايدد ذات" },
            { en: "overwhelmed", ar: "مرهق بالضغوط", pron: "أوفر ويلمد" },
            { en: "admission", ar: "قبول جامعي", pron: "أدميشن" },
            { en: "criteria", ar: "معايير", pron: "كرايتيريا" },
            { en: "strategy", ar: "استراتيجية", pron: "ستراتيجي" },
          ],
          questions: [
            { type: "mcq", question: "You will miss the scholarship deadline ___ you apply today.", options: ["unless", "if", "provided", "so"], answer: "unless", explanation: "المعنى (ما لم تتقدم اليوم) يتطلب unless." },
            { type: "mcq", question: "If ice is heated, it ___.", options: ["melts", "will melted", "would melt", "had melted"], answer: "melts", explanation: "حقيقة علمية ثابتة (الشرط الصفري) تأخذ مضارعاً بسيطاً." },
            { type: "truefalse", question: "'Unless you don't hurry' is grammatically correct.", answer: false, explanation: "خطأ، unless منفية أصلاً ولا يجتمع نفيان." },
            { type: "mcq", question: "Had I known the route, I ___ taken the shortcut.", options: ["would have", "will have", "had", "would"], answer: "would have", explanation: "Had I known هي صيغة قلب متقدمة لـ If I had known (شرط ثالث)." },
          ],
        },
      ],
    },
    {
      unitNumber: 3,
      titleEn: "Impersonal Passive & Advanced Reporting",
      titleAr: "الوحدة الثالثة: المبني للمجهول غير الشخصي والتقارير المتقدمة",
      summary: "صيغ It is believed that... / He is said to... وأفعال النقل الأكاديمية.",
      lessons: [
        {
          slug: "impersonal-passive-g12",
          titleAr: "المبني للمجهول غير الشخصي (It is said that / is believed to)",
          titleEn: "Impersonal Passive Structures",
          grammar: "في النصوص الصحفية والأكاديمية نستخدم صيغتين للمجهول غير الشخصي:\n1) It is said / believed / known / reported that + جملة كاملة.\n2) الفاعل + is / are said / believed + to + فعل مجرد (للحاضر) أو to have + V3 (للماضي).",
          examples: [
            { en: "It is widely believed that bilingualism strengthens memory.", ar: "يُعتقد على نطاق واسع أن إتقان لغتين يقوي الذاكرة." },
            { en: "Regular sleep is known to improve exam performance.", ar: "يُعرف أن النوم المنتظم يحسن الأداء في الامتحانات." },
            { en: "Ancient Arab scholars are said to have preserved key scientific works.", ar: "يُقال إن العلماء العرب الأوائل حفظوا أعمالاً علمية كبرى." },
          ],
          tips: ["أبرز سؤال تحويل في التوجيهي والثانوية: احذف People say that وابدأ بـ It is said that أو بالفاعل + is said to!"],
          vocab: [
            { en: "bilingualism", ar: "ثنائية اللغة", pron: "بايلينغواليزم" },
            { en: "cognitive", ar: "معرفي / ذهني", pron: "كوغنيتيف" },
            { en: "widely", ar: "على نطاق واسع", pron: "وايدلي" },
            { en: "estimate", ar: "يقدّر إحصائياً", pron: "إيستيميت" },
            { en: "claim", ar: "يدّعي / يطرح", pron: "كليم" },
            { en: "research", ar: "بحث علمي", pron: "ريسيرتش" },
          ],
          questions: [
            { type: "mcq", question: "People believe that learning languages boosts creativity. → Learning languages ___ creativity.", options: ["is believed to boost", "believes to boost", "is believing to boost", "was believe boost"], answer: "is believed to boost", explanation: "صيغة المجهول غير الشخصي: is believed + to + فعل مجرد." },
            { type: "mcq", question: "It ___ reported that solar capacity doubled this year.", options: ["is", "are", "have", "were been"], answer: "is", explanation: "الضمير الشكلي It يأخذ is reported." },
            { type: "truefalse", question: "We use 'to have + V3' after 'is said' when referring to a past event.", answer: true, explanation: "صحيح، للإشارة لحدث ماضٍ نستخدم to have + V3." },
            { type: "mcq", question: "The monument is thought ___ over 2,000 years ago.", options: ["to have been built", "to build", "building", "was built"], answer: "to have been built", explanation: "حدث ماضٍ ومجهول ← to have been + V3." },
          ],
        },
      ],
    },
    {
      unitNumber: 4,
      titleEn: "High-Scoring National Exam Essays & Reading Mastery",
      titleAr: "الوحدة الرابعة: الإنشاء النموذجي واستراتيجيات الامتحان الوطني",
      summary: "هيكلة المقال التحليلي والرأي والمقال النقاشي وإدارة وقت الورقة الامتحانية بدقة.",
      lessons: [
        {
          slug: "bac-essay-reading-mastery",
          titleAr: "كتابة المقال العالي الدرجة وفهم القطعة الخارجية",
          titleEn: "National Exam Essay & Reading Strategies",
          grammar: "بنية المقال النموذجي (150–220 كلمة) للحصول على الدرجة الكاملة:\n1) Introduction: جملة تمهيدية + Thesis Statement واضحة.\n2) Body Paragraph 1: فكرة رئيسية + مثال واقعي + تفسير.\n3) Body Paragraph 2: فكرة مساندة أو رأي مقابل وتفنيده.\n4) Conclusion: إعادة صياغة الخلاصة + توصية مستقبلية.",
          examples: [
            { en: "In conclusion, balancing modern technology with human values leads to lasting progress.", ar: "وختاماً، فإن الموازنة بين التقنية الحديثة والقيم الإنسانية تقود إلى تقدم مستدام." },
            { en: "On the one hand, digital tools save time; on the other hand, critical thinking remains essential.", ar: "من جهة، توفر الأدوات الرقمية الوقت؛ ومن جهة أخرى، يبقى التفكير النقدي أساسياً." },
            { en: "Always scan the comprehension questions before reading the passage carefully.", ar: "امسح أسئلة القطعة سريعاً دائماً قبل قراءة النص بتمعّن." },
          ],
          tips: ["خصص آخر 5 دقائق لمراجعة توافق الفاعل والفعل، علامات الترقيم، والإملاء — هذه الخطوة تنقذ 3–5 درجات في الامتحان!"],
          vocab: [
            { en: "thesis", ar: "أطروحة المقال", pron: "ثيسيس" },
            { en: "cohesion", ar: "تماسك النص", pron: "كوهيجن" },
            { en: "inference", ar: "استنتاج ضمني", pron: "إنفرنس" },
            { en: "proofread", ar: "يدقق لغوياً", pron: "بروفريد" },
            { en: "furthermore", ar: "وعلاوة على ذلك", pron: "فيرذرمور" },
            { en: "consequently", ar: "وبالتالي", pron: "كونسيكوينتلي" },
          ],
          questions: [
            { type: "mcq", question: "Where should the thesis statement normally appear?", options: ["At the end of the introduction", "In the middle of the conclusion", "As the title only", "After the references"], answer: "At the end of the introduction", explanation: "تأتي جملة الأطروحة عادةً في نهاية المقدمة لتحديد مسار المقال." },
            { type: "mcq", question: "Which transition introduces a contrasting point?", options: ["On the other hand,", "Furthermore,", "In addition,", "Similarly,"], answer: "On the other hand,", explanation: "On the other hand تُستخدم لعرض الجانب المقابل." },
            { type: "truefalse", question: "Proofreading your essay at the end helps catch grammar and spelling mistakes.", answer: true, explanation: "صحيح، المراجعة النهائية تضمن درجة أعلى." },
            { type: "mcq", question: "Reading the questions before the passage helps you ___.", options: ["locate key information faster", "skip the whole text", "ignore vocabulary", "memorize page numbers"], answer: "locate key information faster", explanation: "قراءة الأسئلة أولاً تساعدك على تحديد المعلومات المطلوبة بدقة وسرعة." },
          ],
        },
      ],
    },
  ],
};

// Cache generated country grades & resources in memory (tiny footprint, instant lookups)
const generatedGradeCache = new Map<string, SchoolGrade>();
const generatedResourcesCache = new Map<string, SchoolGradeResources>();

// Iraq already has full ministerial grades 4..12 + grammar encyclopedia in data/school-curriculum.json.br
const IRAQ_EXISTING_LEVELS = new Set([4, 5, 6, 7, 8, 9, 10, 11, 12]);

export function makeArabGradeId(countryId: string, level: number): string {
  return `${countryId}-g${level}`;
}

function buildCountryContextualLesson(
  country: ArabCountryCurriculumMeta,
  spec: ArabCountryGradeSpec,
  unit: UnitTemplate,
  lesson: UnitTemplate["lessons"][number],
): SchoolLesson {
  const lessonId = `${country.id}-g${spec.level}-u${unit.unitNumber}-${lesson.slug}`;
  const isExamGrade = Boolean(spec.isNationalExam);
  const countryExample: SchoolExample =
    spec.level <= 3
      ? {
          en: `I live in ${country.capitalEn} in ${country.nameEn}.`,
          ar: `أنا أعيش في ${country.capitalAr} في ${country.nameAr}.`,
          note: `مثال من بيئة ${country.nameAr}`,
        }
      : spec.level <= 8
        ? {
            en: `Many visitors love ${country.landmarkEn} in ${country.nameEn}.`,
            ar: `يحب الكثير من الزوار ${country.landmarkAr} في ${country.nameAr}.`,
            note: `سياق منهج ${country.nameAr} (${spec.seriesName})`,
          }
        : {
            en: `Students in ${country.nameEn} study ${country.heritageEn} to share their culture globally.`,
            ar: `يدرس طلاب ${country.nameAr} عن ${country.heritageAr} لمشاركة ثقافتهم مع العالم.`,
            note: `تطبيق امتحاني — ${spec.examLabelAr ?? spec.seriesName}`,
          };

  const extraTip = isExamGrade
    ? `تنبيه ${spec.examLabelAr ?? "الامتحان الوطني"} (${country.nameAr}): راجع الأمثلة وأسئلة الاختيار من متعدد جيداً لأنها من أكثر أنماط الامتحان تكراراً.`
    : `منهج ${country.nameAr} (${spec.seriesName}): استمع لنطق المفردات وكررها بصوت مسموع لتثبيت الحفظ.`;

  return {
    id: lessonId,
    titleAr: lesson.titleAr,
    titleEn: lesson.titleEn,
    grammar: lesson.grammar,
    examples: [...lesson.examples, countryExample],
    tips: [...lesson.tips, extraTip],
    vocab: lesson.vocab,
    questions: lesson.questions,
  };
}

function buildGeneratedGrade(country: ArabCountryCurriculumMeta, spec: ArabCountryGradeSpec): SchoolGrade {
  const gradeId = makeArabGradeId(country.id, spec.level);
  const cached = generatedGradeCache.get(gradeId);
  if (cached) return cached;

  const blueprint = GRADE_BLUEPRINTS[spec.level] ?? GRADE_BLUEPRINTS[6];
  const units: SchoolUnit[] = blueprint.map((u) => ({
    unitNumber: u.unitNumber,
    titleEn: u.titleEn,
    titleAr: u.titleAr,
    summary: u.summary,
    lessons: u.lessons.map((l) => buildCountryContextualLesson(country, spec, u, l)),
  }));

  const grade: SchoolGrade = {
    id: gradeId,
    stage: spec.stage,
    nameAr: `${spec.nameAr} — ${country.nameAr}`,
    nameEn: `${spec.nameEn} (${country.nameEn} — ${spec.seriesName})`,
    taglineAr: `${country.flag} ${country.ministryAr} · سلسلة ${spec.seriesName}${
      spec.examLabelAr ? ` · ${spec.examLabelAr}` : ""
    }`,
    units,
  };

  generatedGradeCache.set(gradeId, grade);
  return grade;
}

function buildGeneratedResources(
  country: ArabCountryCurriculumMeta,
  spec: ArabCountryGradeSpec,
  grade: SchoolGrade,
): SchoolGradeResources {
  const cached = generatedResourcesCache.get(grade.id);
  if (cached) return cached;

  const isLower = spec.level <= 4;
  const isUpper = spec.level >= 9;
  const teacherCredit = `إعداد منهجي — ${country.nameAr} (${spec.seriesName})`;

  const essay1Paragraphs: BilingualParagraph[] = isLower
    ? [
        {
          en: `Hello! I am a student in ${spec.nameEn} in ${country.nameEn}. I live in ${country.capitalEn} with my kind family.`,
          ar: `مرحباً! أنا طالب في ${spec.nameAr} في ${country.nameAr}. أعيش في ${country.capitalAr} مع عائلتي اللطيفة.`,
        },
        {
          en: `Every morning, I go to school with my friends. We read books, learn new words, and help our teachers.`,
          ar: `كل صباح أذهب إلى المدرسة مع أصدقائي. نقرأ الكتب، نتعلم كلمات جديدة، ونساعد معلمينا.`,
        },
        {
          en: `On weekends, we visit ${country.landmarkEn}. I love my country and my school very much.`,
          ar: `في عطلة نهاية الأسبوع نزور ${country.landmarkAr}. أنا أحب بلدي ومدرستي كثيراً.`,
        },
      ]
    : [
        {
          en: `${country.nameEn} is a country rich in history, culture, and hospitality. From ${country.capitalEn} to ${country.landmarkEn}, every region tells an inspiring story.`,
          ar: `تُعد ${country.nameAr} بلداً غنياً بالتاريخ والثقافة وكرم الضيافة. من ${country.capitalAr} إلى ${country.landmarkAr}، يروي كل مكان قصة ملهمة.`,
        },
        {
          en: `Young students today play a vital role in protecting ${country.heritageEn} while embracing modern science, clean energy, and foreign languages.`,
          ar: `يؤدي الطلاب الشباب اليوم دوراً محورياً في صون ${country.heritageAr} مع مواكبة العلوم الحديثة والطاقة النظيفة واللغات الأجنبية.`,
        },
        {
          en: `In conclusion, combining pride in our roots with continuous learning builds a bright future for ${country.nameEn} and the entire Arab world.`,
          ar: `وختاماً، فإن الجمع بين الاعتزاز بجذورنا والتعلم المستمر يبني مستقبلاً مشرقاً لـ${country.nameAr} وللعالم العربي بأسره.`,
        },
      ];

  const essay2Paragraphs: BilingualParagraph[] = isUpper
    ? [
        {
          en: `Modern technology has transformed education across ${country.nameEn}. Digital libraries, interactive lessons, and language apps allow students to revise anytime.`,
          ar: `أحدثت التقنية الحديثة تحولاً كبيراً في التعليم في ${country.nameAr}. فالمكتبات الرقمية والدروس التفاعلية وتطبيقات اللغات تتيح للطلاب المراجعة في أي وقت.`,
        },
        {
          en: `However, true academic excellence still depends on daily discipline, critical reading, and asking thoughtful questions in class.`,
          ar: `ومع ذلك، يبقى التفوق الدراسي الحقيقي معتمداً على الانضباط اليومي، والقراءة النقدية، وطرح الأسئلة الذكية في الصف.`,
        },
        {
          en: `Therefore, students preparing for ${spec.examLabelAr ?? "their final exams"} should use technology wisely as a partner for steady success.`,
          ar: `ولذلك، ينبغي للطلاب المستعدين لـ${spec.examLabelAr ?? "امتحاناتهم النهائية"} استخدام التقنية بحكمة كشريك للنجاح المستمر.`,
        },
      ]
    : [
        {
          en: `Learning a new language opens doors to friendship, science, and travel. I practice new vocabulary and sentences for fifteen minutes every day.`,
          ar: `يفتح تعلم لغة جديدة أبواب الصداقة والعلوم والسفر. أتدرب على المفردات والجمل الجديدة لمدة خمس عشرة دقيقة يومياً.`,
        },
        {
          en: `Listening to clear pronunciation and writing short paragraphs help me remember grammar rules easily and feel confident in class.`,
          ar: `يساعدني الاستماع للنطق الصحيح وكتابة فقرات قصيرة على تذكر القواعد بسهولة والشعور بالثقة داخل الصف.`,
        },
      ];

  const essays: SchoolEssay[] = [
    {
      id: `${grade.id}-essay-1`,
      unitNumber: 1,
      lessonId: grade.units[0]?.lessons[0]?.id,
      titleAr: isLower ? `إنشاء: مدرستي وبلدي ${country.nameAr}` : `إنشاء نموذجي: وطني ${country.nameAr} والتراث والمستقبل`,
      titleEn: isLower ? `My School and My Country (${country.nameEn})` : `My Country ${country.nameEn}: Heritage & Future`,
      teacherCredit,
      paragraphs: essay1Paragraphs,
      tipsAr: [
        "ابدأ كل جملة بحرف كبير وأنهها بنقطة واضحة.",
        `اربط أفكارك بأدوات ربط مناسبة مثل First, Moreover, In conclusion للحصول على درجة كاملة في ${spec.examLabelAr ?? "الامتحان"}.`,
      ],
    },
    {
      id: `${grade.id}-essay-2`,
      unitNumber: Math.min(4, grade.units.length),
      lessonId: grade.units[grade.units.length - 1]?.lessons[0]?.id,
      titleAr: isUpper ? "إنشاء نموذجي: التكنولوجيا والنجاح الدراسي" : "إنشاء: كيف أتعلم اللغة بنجاح",
      titleEn: isUpper ? "Technology and Academic Success" : "How I Learn Languages Successfully",
      teacherCredit,
      paragraphs: essay2Paragraphs,
      tipsAr: [
        "قسّم الإنشاء إلى مقدمة وعرض وخاتمة مترابطة.",
        "راجع الإملاء والأزمنة قبل تسليم ورقة الإجابة.",
      ],
    },
  ];

  const passageQAs: BookletQA[] = [
    {
      qEn: `Which landmark in ${country.nameEn} is mentioned in the passage?`,
      qAr: `ما المعلم البارز في ${country.nameAr} المذكور في القطعة؟`,
      aEn: `${country.landmarkEn} is mentioned in the passage.`,
      aAr: `تم ذكر ${country.landmarkAr} في القطعة.`,
    },
    {
      qEn: `What is the capital city of ${country.nameEn}?`,
      qAr: `ما هي عاصمة ${country.nameAr}؟`,
      aEn: `The capital city is ${country.capitalEn}.`,
      aAr: `العاصمة هي ${country.capitalAr}.`,
    },
    {
      qEn: "Why do students learn foreign languages according to the text?",
      qAr: "لماذا يتعلم الطلاب اللغات الأجنبية وفق النص؟",
      aEn: "To share their culture globally, read science, and communicate with the world.",
      aAr: "لمشاركة ثقافتهم عالمياً وقراءة العلوم والتواصل مع العالم.",
    },
  ];

  const passagesAndStories: SchoolPassageStory[] = [
    {
      id: `${grade.id}-passage-1`,
      kind: "passage",
      unitNumber: 1,
      lessonId: grade.units[0]?.lessons[0]?.id,
      titleAr: `قطعة استيعاب: رحلة معرفية في ${country.nameAr}`,
      titleEn: `Reading Passage: Discovering ${country.nameEn}`,
      teacherCredit,
      paragraphs: [
        {
          en: `Students from across ${country.nameEn} recently joined a national reading festival in ${country.capitalEn}. They shared stories about ${country.landmarkEn} and learned how ${country.heritageEn} inspired generations.`,
          ar: `شارك طلاب من مختلف أنحاء ${country.nameAr} مؤخراً في مهرجان قراءة وطني في ${country.capitalAr}. تبادلوا قصصاً عن ${country.landmarkAr} وتعلموا كيف ألهمت ${country.heritageAr} أجيالاً متعاقبة.`,
        },
        {
          en: `Teachers encouraged everyone to read daily in both Arabic and foreign languages so they can represent ${country.nameEn} in global science and cultural competitions.`,
          ar: `شجع المعلمون الجميع على القراءة اليومية بالعربية واللغات الأجنبية ليمثلوا ${country.nameAr} في المسابقات العلمية والثقافية العالمية.`,
        },
      ],
      bookletQAs: passageQAs,
    },
    {
      id: `${grade.id}-story-1`,
      kind: "story",
      unitNumber: Math.min(2, grade.units.length),
      lessonId: grade.units[1]?.lessons[0]?.id,
      titleAr: "قصة تعليمية: المثابرة تصنع التفوق",
      titleEn: "Story Time: Small Steps, Big Success",
      teacherCredit,
      paragraphs: [
        {
          en: `At the start of the school year, Tariq felt nervous about speaking a foreign language in front of his classmates. Instead of giving up, he wrote five new words every evening and practiced aloud.`,
          ar: `في بداية العام الدراسي، شعر طارق بالتوتر عند التحدث بلغة أجنبية أمام زملائه. وبدلاً من الاستسلام، كان يكتب خمس كلمات جديدة كل مساء ويتدرب عليها بصوت مسموع.`,
        },
        {
          en: `By the end of the term, Tariq delivered a confident presentation about ${country.landmarkEn} and earned applause from the entire school.`,
          ar: `وبحلول نهاية الفصل، قدّم طارق عرضاً واثقاً عن ${country.landmarkAr} ونال تصفيق المدرسة بأكملها.`,
        },
      ],
      bookletQAs: [
        {
          qEn: "How did Tariq overcome his nervousness?",
          qAr: "كيف تغلب طارق على توتره؟",
          aEn: "He wrote five new words every evening and practiced speaking aloud.",
          aAr: "كان يكتب خمس كلمات جديدة كل مساء ويتدرب على نطقها بصوت مسموع.",
        },
        {
          qEn: "What was the moral of the story?",
          qAr: "ما العبرة المستفادة من القصة؟",
          aEn: "Consistent daily practice turns nervousness into confidence and success.",
          aAr: "التدريب اليومي المستمر يحوّل التوتر إلى ثقة ونجاح.",
        },
      ],
    },
  ];

  const activityUnits: SchoolActivityUnit[] = grade.units.map((u) => {
    const exercises: ActivityExercise[] = u.lessons.map((l, idx) => ({
      id: `${grade.id}-act-u${u.unitNumber}-${idx + 1}`,
      lessonRef: `Unit ${u.unitNumber} · Lesson ${idx + 1}`,
      pageRef: `Activity Book · p. ${u.unitNumber * 8 + idx * 2}`,
      titleEn: `Solved Practice — ${l.titleEn ?? l.titleAr}`,
      titleAr: `تمارين محلولة: ${l.titleAr}`,
      items: l.questions.map((q) => ({
        promptEn: q.question,
        answerEn:
          typeof q.answer === "boolean" ? (q.answer ? "True" : "False") : String(q.answer),
        ar: q.explanation,
      })),
    }));
    return {
      id: `${grade.id}-act-unit-${u.unitNumber}`,
      unitNumber: u.unitNumber,
      titleAr: `نشاطات ${u.titleAr}`,
      titleEn: `${u.titleEn} — Solved Activity Exercises`,
      exercises,
    };
  });

  const resources: SchoolGradeResources = {
    gradeId: grade.id,
    essays,
    passagesAndStories,
    activityUnits,
  };
  generatedResourcesCache.set(grade.id, resources);
  return resources;
}

export function getArabCountriesList(): ArabCountrySummaryResponse[] {
  return ARAB_COUNTRIES.map((c) => ({
    id: c.id,
    flag: c.flag,
    nameAr: c.nameAr,
    nameEn: c.nameEn,
    region: c.region,
    regionAr: c.regionAr,
    ministryAr: c.ministryAr,
    englishSeriesSummary: c.englishSeriesSummary,
    stageLabelsAr: c.stageLabelsAr,
    officialForeignLangs: c.officialForeignLangs,
    langSeriesNotes: c.langSeriesNotes,
    examHighlightAr: c.examHighlightAr,
    gradeCount: c.grades.length + 1, // 12 grades + comprehensive grammar encyclopedia
  }));
}

function summarizeGrade(g: SchoolGrade): SchoolGradeSummary {
  const lessonIds: string[] = [];
  let questionCount = 0;
  for (const u of g.units) {
    for (const l of u.lessons) {
      lessonIds.push(l.id);
      questionCount += l.questions.length;
    }
  }
  return {
    id: g.id,
    stage: g.stage ?? "intermediate",
    nameAr: g.nameAr,
    nameEn: g.nameEn,
    taglineAr: g.taglineAr,
    unitCount: g.units.length,
    lessonCount: lessonIds.length,
    questionCount,
    lessonIds,
  };
}

function summarizeResources(r: SchoolGradeResources): SchoolGradeResourceSummary {
  const totalBookletQAs = r.passagesAndStories.reduce((s, p) => s + p.bookletQAs.length, 0);
  const totalActivityItems = r.activityUnits.reduce(
    (s, u) => s + u.exercises.reduce((a, ex) => a + ex.items.length, 0),
    0,
  );
  return {
    gradeId: r.gradeId,
    essayCount: r.essays.length,
    passageStoryCount: r.passagesAndStories.length,
    totalBookletQAs,
    activityUnitCount: r.activityUnits.length,
    totalActivityItems,
    essayIds: r.essays.map((e) => e.id),
    passageStoryIds: r.passagesAndStories.map((p) => p.id),
    activityUnitIds: r.activityUnits.map((a) => a.id),
  };
}

export function getGradesSummaryForCountry(countryId?: string | null): SchoolGradeSummary[] {
  const country = getArabCountryMeta(countryId);

  if (country.id === "iq") {
    // Prepend newly added Iraqi Grades 1-3 before the 10 existing ministerial Iraqi grades!
    const earlyPrimary = country.grades
      .filter((spec) => !IRAQ_EXISTING_LEVELS.has(spec.level))
      .map((spec) => summarizeGrade(buildGeneratedGrade(country, spec)));
    const existingIraq = getIraqGradesSummary();
    return [...earlyPrimary, ...existingIraq];
  }

  const countryGrades = country.grades.map((spec) =>
    summarizeGrade(buildGeneratedGrade(country, spec)),
  );
  const grammarEncyclopedia = getIraqGradesSummary().find((g) => g.id === "english-grammar-az");
  return grammarEncyclopedia ? [...countryGrades, grammarEncyclopedia] : countryGrades;
}

export function getResourcesSummaryForCountry(
  countryId?: string | null,
): Record<string, SchoolGradeResourceSummary> {
  const country = getArabCountryMeta(countryId);
  const out: Record<string, SchoolGradeResourceSummary> = {};

  if (country.id === "iq") {
    Object.assign(out, getIraqResourcesSummary());
    for (const spec of country.grades) {
      if (IRAQ_EXISTING_LEVELS.has(spec.level)) continue;
      const grade = buildGeneratedGrade(country, spec);
      const res = buildGeneratedResources(country, spec, grade);
      out[grade.id] = summarizeResources(res);
    }
    return out;
  }

  for (const spec of country.grades) {
    const grade = buildGeneratedGrade(country, spec);
    const res = buildGeneratedResources(country, spec, grade);
    out[grade.id] = summarizeResources(res);
  }
  return out;
}

function parseArabGradeId(
  gradeId: string,
): { country: ArabCountryCurriculumMeta; spec: ArabCountryGradeSpec } | null {
  const m = /^([a-z]{2})-g(1[0-2]|[1-9])$/i.exec(gradeId.trim());
  if (!m) return null;
  const countryId = m[1].toLowerCase();
  const level = Number(m[2]);
  const country = ARAB_COUNTRIES.find((c) => c.id === countryId);
  if (!country) return null;
  const spec = country.grades.find((g) => g.level === level);
  if (!spec) return null;
  return { country, spec };
}

export function getUnifiedSchoolGradeById(gradeId: string): SchoolGrade | null {
  const existing = getIraqGradeById(gradeId);
  if (existing) return existing;

  const parsed = parseArabGradeId(gradeId);
  if (!parsed) return null;
  return buildGeneratedGrade(parsed.country, parsed.spec);
}

export function getUnifiedSchoolGradeResources(gradeId: string): SchoolGradeResources | null {
  const existing = getIraqGradeResources(gradeId);
  if (existing) return existing;

  const parsed = parseArabGradeId(gradeId);
  if (!parsed) return null;
  const grade = buildGeneratedGrade(parsed.country, parsed.spec);
  return buildGeneratedResources(parsed.country, parsed.spec, grade);
}

export function getUnifiedSchoolLessonById(lessonId: string) {
  const existing = getIraqLessonById(lessonId);
  if (existing) return existing;

  // Pattern: {countryId}-g{level}-u{unit}-{slug}
  const m = /^([a-z]{2}-g(?:1[0-2]|[1-9]))-u\d+-/i.exec(lessonId.trim());
  if (!m) return null;
  const gradeId = m[1].toLowerCase();
  const grade = getUnifiedSchoolGradeById(gradeId);
  if (!grade) return null;
  const resources = getUnifiedSchoolGradeResources(gradeId);

  const flatLessons: Array<{ unit: SchoolUnit; lesson: SchoolLesson }> = [];
  for (const unit of grade.units) {
    for (const lesson of unit.lessons) {
      flatLessons.push({ unit, lesson });
    }
  }

  const idx = flatLessons.findIndex((item) => item.lesson.id === lessonId);
  if (idx === -1) return null;

  const unitNumber = flatLessons[idx].unit.unitNumber;
  const essays = resources ? resources.essays.filter((e) => e.lessonId === lessonId) : [];
  const passagesAndStories = resources
    ? resources.passagesAndStories.filter((p) => p.lessonId === lessonId)
    : [];
  const activityUnit = resources
    ? resources.activityUnits.find((a) => a.unitNumber === unitNumber) ?? null
    : null;

  return {
    grade,
    unit: flatLessons[idx].unit,
    lesson: flatLessons[idx].lesson,
    prevLessonId: idx > 0 ? flatLessons[idx - 1].lesson.id : null,
    nextLessonId: idx < flatLessons.length - 1 ? flatLessons[idx + 1].lesson.id : null,
    essays,
    passagesAndStories,
    activityUnit,
  };
}
