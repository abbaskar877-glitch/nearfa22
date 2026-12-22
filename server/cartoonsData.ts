import type {
  CartoonAction,
  CartoonEpisodeFull,
  CartoonEpisodeSummary,
  CartoonFranchiseMeta,
  CartoonLine,
  CartoonVideoPart,
  CartoonsListResponse,
} from "../src/lib/cartoons.ts";

export interface SourceSentence {
  id: number;
  text: string;
  meaning: string;
  pron: string;
  level: number;
}

interface FranchiseSeed extends CartoonFranchiseMeta {
  scenesAr: string[];
  scenesEn: string[];
  openers: Array<{
    speaker: "a" | "b";
    action: CartoonAction;
    en: string;
    pron: string;
    ar: string;
  }>;
  closers: Array<{
    speaker: "a" | "b";
    action: CartoonAction;
    en: string;
    pron: string;
    ar: string;
  }>;
}

const FRANCHISE_SEEDS: FranchiseSeed[] = [
  {
    id: "tom-and-jerry",
    nameAr: "توم وجيري",
    nameEn: "Tom & Jerry",
    taglineAr: "مطاردات ذكية ومواقف طريفة بين القط والفأر",
    scene: "kitchen-chase",
    palette: ["#fde68a", "#d97706", "#451a03"],
    characters: {
      a: { nameEn: "Tom", nameAr: "توم", shirt: "#64748b", hair: "#475569", skin: "#94a3b8", pitch: 0.9, kind: "cat", accessory: "none" },
      b: { nameEn: "Jerry", nameAr: "جيري", shirt: "#b45309", hair: "#78350f", skin: "#d97706", pitch: 1.24, kind: "mouse", accessory: "none" },
    },
    scenesAr: ["مطاردة الجبن في المطبخ", "خدعة الفخ الصباحي", "حفلة البيانو في الصالة", "سر الكعكة الذهبية", "سباق الحديقة الخلفية", "مغامرة الثلاجة المفتوحة", "حراسة علبة الحليب", "الضيف الصغير في الغرفة", "هدنة العاصفة الشتوية", "خطة المظلة الطائرة"],
    scenesEn: ["The Kitchen Cheese Chase", "The Morning Trap Trick", "Living Room Piano Duel", "Secret of the Golden Cake", "Backyard Dash", "The Open Fridge Adventure", "Guarding the Milk Carton", "A Tiny Guest in the Room", "Winter Storm Truce", "The Flying Umbrella Plan"],
    openers: [
      { speaker: "b", action: "wave", en: "Look! There is a fresh piece of yellow cheese on the kitchen table.", pron: "لُك! ذير إز أ فريش بيس أوف يلو تشيز أون ذَ كِتشِن تيبل.", ar: "انظر! هناك قطعة جبن صفراء طازجة على طاولة المطبخ." },
      { speaker: "a", action: "point", en: "Stop right there, little mouse! This kitchen is under my watch today.", pron: "ستوب رايت ذير، لِتِل ماوس! ذِس كِتشِن إز أندَر ماي واتش توداي.", ar: "توقف عندك أيها الفأر الصغير! هذا المطبخ تحت مراقبتي اليوم." },
      { speaker: "b", action: "happy", en: "You will never catch me if I run behind the sofa!", pron: "يو وِل نيفَر كاتش مي إف آي رَن بيهايند ذَ سوفا!", ar: "لن تمسك بي أبداً إذا ركضت خلف الأريكة!" },
    ],
    closers: [
      { speaker: "a", action: "think", en: "Next time I will build a much smarter plan before breakfast.", pron: "نِكست تايم آي وِل بيلد أ مَتش سمارتَر بلان بيفور بريكفَست.", ar: "في المرة القادمة سأضع خطة أذكى بكثير قبل الإفطار." },
      { speaker: "b", action: "wave", en: "See you tomorrow, Tom! Thanks for sharing the snacks!", pron: "سي يو تومورو، توم! ثانكس فور شيرينغ ذَ سناكس!", ar: "أراك غداً يا توم! شكراً لمشاركتي الوجبات الخفيفة!" },
    ],
  },
  {
    id: "spongebob",
    nameAr: "سبونج بوب",
    nameEn: "SpongeBob SquarePants",
    taglineAr: "مغامرات قاع الهامور والعمل في مطعم مقرمشات سلطع",
    scene: "underwater-pineapple",
    palette: ["#bae6fd", "#0284c7", "#0c4a6e"],
    characters: {
      a: { nameEn: "SpongeBob", nameAr: "سبونج بوب", shirt: "#facc15", hair: "#eab308", skin: "#fde047", pitch: 1.22, kind: "sponge", accessory: "tie" },
      b: { nameEn: "Patrick", nameAr: "بسيط", shirt: "#4ade80", hair: "#f472b6", skin: "#fb7185", pitch: 0.86, kind: "star", accessory: "none" },
    },
    scenesAr: ["وصفة مقرمشات سلطع", "اصطياد قناديل البحر", "صباح بيت الأناناس", "اختبار القيادة البحرية", "الكنز المدفون في الرمال", "فرقة الفقاعات الموسيقية", "نوبة العمل الليلية", "يوم الصداقة في قاع الهامور", "تحدي الطاهي الأفضل", "رسالة في زجاجة بحرية"],
    scenesEn: ["The Secret Burger Recipe", "Jellyfish Fields Catch", "Morning at the Pineapple House", "Boating School Test", "Sandcastle Treasure Hunt", "The Bubble Band Show", "The Night Shift Adventure", "Friendship Day Under the Sea", "Best Chef Challenge", "Message in a Bottle"],
    openers: [
      { speaker: "a", action: "happy", en: "I am ready! Today is the best day in Bikini Bottom!", pron: "آي آم ريدي! توداي إز ذَ بيست داي إن بيكيني بوتوم!", ar: "أنا مستعد! اليوم هو أفضل يوم في قاع الهامور!" },
      { speaker: "b", action: "talk", en: "Hey SpongeBob, did you bring your jellyfishing net with you?", pron: "هاي سبونج بوب، دِد يو برينغ يور جيليفيشينغ نِت وِذ يو؟", ar: "مرحباً سبونج بوب، هل أحضرت شبكة صيد القناديل معك؟" },
      { speaker: "a", action: "wave", en: "Let us blow the biggest soap bubble the ocean has ever seen!", pron: "لِت أس بلو ذَ بيغِست سوب بَبل ذَ أوشَن هاز إيفَر سين!", ar: "هيا ننفخ أكبر فقاعة صابون رآها المحيط على الإطلاق!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Working together always makes every adventure twice as fun!", pron: "ويركينغ توغيذَر أولويز ميكس إيفري أدفينتشَر توايس أز فَن!", ar: "العمل معاً يجعل كل مغامرة ممتعة مضاعفة دائماً!" },
      { speaker: "b", action: "wave", en: "That was awesome! Can we grab a snack after this?", pron: "ذات ووز أوسَم! كان وي غراب أ سناك آفتَر ذِس؟", ar: "كان ذلك رائعاً! هل يمكننا تناول وجبة خفيفة بعد هذا؟" },
    ],
  },
  {
    id: "lion-king",
    nameAr: "الأسد الملك",
    nameEn: "The Lion King",
    taglineAr: "دروس الشجاعة والحكمة في أرض العزة",
    scene: "savannah-rock",
    palette: ["#fed7aa", "#ea580c", "#431407"],
    characters: {
      a: { nameEn: "Simba", nameAr: "سيمبا", shirt: "#d97706", hair: "#9a3412", skin: "#fbbf24", pitch: 1.04, kind: "lion", accessory: "crown" },
      b: { nameEn: "Timon", nameAr: "تيمون", shirt: "#b45309", hair: "#78350f", skin: "#f59e0b", pitch: 1.18, kind: "cub", accessory: "none" },
    },
    scenesAr: ["على قمة صخرة العزة", "درس الشجاعة والحكمة", "نشيد هاكونا ماتاتا", "النجوم في سماء السافانا", "العودة إلى المملكة", "السباق عند شروق الشمس", "مغامرة الغابة الخضراء", "وعد الملك الصغير", "صوت الزئير الأول", "حماية أرض الأجداد"],
    scenesEn: ["Atop Pride Rock", "Lesson of Courage", "No Worries Philosophy", "Stars Over the Savannah", "Return to the Kingdom", "Race at Sunrise", "Jungle Waterfall Walk", "The Young King Promise", "The First Mighty Roar", "Protecting the Pride Lands"],
    openers: [
      { speaker: "a", action: "point", en: "Everything the golden sun touches belongs to our peaceful kingdom.", pron: "إيفريثينغ ذَ غولدِن صَن تَتشِز بيلونغز تو آور بيسفُل كينغدوم.", ar: "كل ما تلمسه الشمس الذهبية ينتمي إلى مملكتنا المسالمة." },
      { speaker: "b", action: "happy", en: "Remember to stay calm and leave all your worries behind today!", pron: "ريميمبَر تو ستاي كالم أند ليف أول يور وُريز بيهايند توداي!", ar: "تذكر أن تبقى هادئاً وتترك كل همومك وراءك اليوم!" },
      { speaker: "a", action: "talk", en: "A true leader listens carefully and protects every friend.", pron: "أ ترو ليدَر لِسِنز كيرفُلي أند بروتِكتس إيفري فريند.", ar: "القائد الحقيقي يستمع بعناية ويحمي كل صديق." },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Courage lives inside you whenever you stand up for what is right.", pron: "كَرِج لِفز إنسايد يو وِنيفَر يو ستاند أب فور وات إز رايت.", ar: "الشجاعة تعيش داخلك كلما وقفت مع الحق." },
      { speaker: "b", action: "wave", en: "The sun is setting over the valley. What a peaceful evening!", pron: "ذَ صَن إز سِتينغ أوفَر ذَ فالي. وات أ بيسفُل إيفنينغ!", ar: "الشمس تغرب فوق الوادي. يا له من مساء هادئ!" },
    ],
  },
  {
    id: "frozen",
    nameAr: "ملكة الثلج",
    nameEn: "Frozen",
    taglineAr: "سحر الجليد وقوة الأخوة في قصر الشتاء",
    scene: "ice-palace",
    palette: ["#e0f2fe", "#38bdf8", "#1e3a8a"],
    characters: {
      a: { nameEn: "Elsa", nameAr: "إلسا", shirt: "#0284c7", hair: "#fef08a", skin: "#fde8d7", pitch: 1.14, kind: "princess", accessory: "crown" },
      b: { nameEn: "Olaf", nameAr: "أولاف", shirt: "#f8fafc", hair: "#78350f", skin: "#ffffff", pitch: 1.2, kind: "snowman", accessory: "none" },
    },
    scenesAr: ["قصر الجليد المتلألئ", "أولاف يحلم بالصيف", "بوابة مملكة أرينديل", "عاصفة الثلج السحرية", "حوار الأخوة الصادق", "جسر البلورات اللامعة", "دفء الصداقة في الشتاء", "رقصة رقائق الثلج", "البحث عن الطريق الجبلي", "عودة الربيع إلى القصر"],
    scenesEn: ["The Sparkling Ice Palace", "Olaf Dreams of Summer", "Gates of Arendelle", "The Magic Snowstorm", "Heartfelt Sister Talk", "Crystal Bridge Crossing", "Warmth of Friendship", "Dance of Snowflakes", "Mountain Trail Quest", "Spring Returns to the Kingdom"],
    openers: [
      { speaker: "a", action: "wave", en: "Look at how the snowflakes shine like tiny diamonds in the sky.", pron: "لُك أت هاو ذَ سنوفليكس شاين لايك تايني دايموندز إن ذَ سكاي.", ar: "انظر كيف تلمع رقائق الثلج مثل الألماس الصغير في السماء." },
      { speaker: "b", action: "happy", en: "Hi everyone! I am Olaf and I really love warm hugs!", pron: "هاي إيفريوَن! آي آم أولاف أند آي ريلي لَف وورم هَغز!", ar: "مرحباً بالجميع! أنا أولاف وأحب الأحضان الدافئة كثيراً!" },
      { speaker: "a", action: "talk", en: "Love is stronger than fear and can melt even the coldest ice.", pron: "لَف إز سترونغَر ذان فير أند كان مِلت إيفِن ذَ كولدِست آيس.", ar: "الحب أقوى من الخوف ويمكنه إذابة حتى أبرد جليد." },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "Some people are always worth melting for, no matter the weather!", pron: "سَم بيبُل آر أولويز ويرث مِلتينغ فور، نو ماتَر ذَ وِذَر!", ar: "بعض الأشخاص يستحقون العناء دائماً، مهما كان الطقس!" },
      { speaker: "a", action: "wave", en: "The gates stay open now. Welcome back to our snowy kingdom!", pron: "ذَ غيتس ستاي أوبِن ناو. ويلكَم باك تو آور سنوي كينغدوم!", ar: "تبقى البوابات مفتوحة الآن. أهلاً بعودتكم إلى مملكتنا الثلجية!" },
    ],
  },
  {
    id: "toy-story",
    nameAr: "حكاية لعبة",
    nameEn: "Toy Story",
    taglineAr: "مهمات الشجاعة والولاء في غرفة الألعاب",
    scene: "toy-room",
    palette: ["#fef3c7", "#2563eb", "#1e1b4b"],
    characters: {
      a: { nameEn: "Woody", nameAr: "وودي", shirt: "#eab308", hair: "#451a03", skin: "#f3cba6", pitch: 0.94, kind: "cowboy", accessory: "hat" },
      b: { nameEn: "Buzz", nameAr: "باز يطير", shirt: "#16a34a", hair: "#312e81", skin: "#f1c7a1", pitch: 0.88, kind: "astronaut", accessory: "visor" },
    },
    scenesAr: ["اجتماع غرفة الألعاب", "رحلة إلى اللانهاية", "مهمة إنقاذ الصديق", "وصول لعبة جديدة", "الاختباء عند فتح الباب", "خريطة الحديقة السرية", "الصندوق المفقود", "شراكة الشريف والفضائي", "مفاجأة عيد الميلاد", "العودة الآمنة إلى المنزل"],
    scenesEn: ["Playroom Team Briefing", "To Infinity and Beyond", "Friend Rescue Mission", "Arrival of a New Toy", "Freeze When the Door Opens", "Secret Backyard Map", "The Missing Toy Box", "Sheriff and Ranger Alliance", "Birthday Surprise Watch", "Safe Return Home"],
    openers: [
      { speaker: "b", action: "point", en: "To infinity and beyond! Let us check the coordinates on the map.", pron: "تو إنفِنيتي أند بيوند! لِت أس تشيك ذَ كوأوردينيتس أون ذَ ماب.", ar: "إلى اللانهاية وما بعدها! دعنا نتحقق من الإحداثيات على الخريطة." },
      { speaker: "a", action: "talk", en: "Hold on, partner! Nobody gets left behind on my watch.", pron: "هولد أون، بارتنَر! نوبَدي غِتس لِفت بيهايند أون ماي واتش.", ar: "تمهل يا شريك! لا أحد يُترك خلفنا ما دمت مسؤولاً." },
      { speaker: "a", action: "wave", en: "Quick, everyone stay still! Footsteps are coming up the stairs!", pron: "كويك، إيفريوَن ستاي ستِل! فوتستِبس آر كَمينغ أب ذَ ستيرز!", ar: "بسرعة، ليثبت الجميع! هناك خطوات تصعد الدرج!" },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "Mission accomplished, Sheriff! You have a true friend in me.", pron: "مِشَن أكومبلِشت، شيرِف! يو هاف أ ترو فريند إن مي.", ar: "تمت المهمة بنجاح يا شريف! لديك صديق حقيقي بي." },
      { speaker: "a", action: "wave", en: "We make a great team. Ready for tomorrow's adventure?", pron: "وي ميك أ غريت تيم. ريدي فور توموروز أدفينتشَر؟", ar: "نحن نشكل فريقاً رائعاً. هل أنت مستعد لمغامرة الغد؟" },
    ],
  },
  {
    id: "finding-nemo",
    nameAr: "البحث عن نيمو",
    nameEn: "Finding Nemo",
    taglineAr: "رحلة عبر المحيط والشعاب المرجانية مع الأب والشبل",
    scene: "coral-reef",
    palette: ["#cffafe", "#0891b2", "#164e63"],
    characters: {
      a: { nameEn: "Marlin", nameAr: "مارلين", shirt: "#f97316", hair: "#ffffff", skin: "#fb923c", pitch: 0.96, kind: "fish", accessory: "none" },
      b: { nameEn: "Dory", nameAr: "دوري", shirt: "#2563eb", hair: "#facc15", skin: "#3b82f6", pitch: 1.18, kind: "fish", accessory: "none" },
    },
    scenesAr: ["أول يوم في مدرسة المحيط", "الشعاب المرجانية الملونة", "تيار شرق أستراليا", "البوصلة الضائعة في القاع", "استمر في السباحة", "مقابلة السلاحف البحرية", "الرسالة المضيئة في الأعماق", "التغلب على الخوف", "إشارة الأمل في الميناء", "لقاء العائلة السعيد"],
    scenesEn: ["First Day at Reef School", "Colorful Coral Garden", "East Australian Current", "Lost Compass on the Floor", "Just Keep Swimming", "Meeting the Sea Turtles", "Glowing Deep Sea Trail", "Overcoming Ocean Fear", "Harbor Signal of Hope", "Happy Family Reunion"],
    openers: [
      { speaker: "b", action: "happy", en: "Just keep swimming, just keep swimming! We will find the way!", pron: "جَست كيب سويمينغ، جَست كيب سويمينغ! وي وِل فايند ذَ واي!", ar: "فقط استمر في السباحة! سنجد الطريق بالتأكيد!" },
      { speaker: "a", action: "think", en: "Please stay close to the reef where the water is bright and safe.", pron: "بليز ستاي كلوس تو ذَ ريف وير ذَ ووتَر إز برايت أند سيف.", ar: "من فضلك ابقَ قريباً من الشعاب حيث الماء مضيء وآمن." },
      { speaker: "b", action: "point", en: "Look at those shiny fish swimming together in a silver circle!", pron: "لُك أت ذوز شايني فِش سويمينغ توغيذَر إن أ سيلفَر سيركِل!", ar: "انظر إلى تلك الأسماك اللامعة تسبح معاً في دائرة فضية!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Thank you for never giving up on me across the wide ocean.", pron: "ثانك يو فور نيفَر غيفينغ أب أون مي أكروس ذَ وايد أوشَن.", ar: "شكراً لك لأنك لم تتخلَّ عني أبداً عبر المحيط الواسع." },
      { speaker: "b", action: "wave", en: "What an unforgettable swim! Wait, what were we talking about?", pron: "وات أن أنفورغيتابُل سوِم! ويت، وات وير وي توكينغ أباوت؟", ar: "يا لها من سباحة لا تُنسى! انتظر، عمَّ كنا نتحدث؟" },
    ],
  },
  {
    id: "kung-fu-panda",
    nameAr: "كونغ فو باندا",
    nameEn: "Kung Fu Panda",
    taglineAr: "تدريب الصبر والإيمان بالنفس في قصر اليشم",
    scene: "bamboo-dojo",
    palette: ["#dcfce7", "#15803d", "#14532d"],
    characters: {
      a: { nameEn: "Po", nameAr: "بو", shirt: "#f8fafc", hair: "#0f172a", skin: "#ffffff", pitch: 0.95, kind: "panda", accessory: "bandana" },
      b: { nameEn: "Shifu", nameAr: "شيفو", shirt: "#b45309", hair: "#9a3412", skin: "#e5b288", pitch: 0.88, kind: "bear", accessory: "none" },
    },
    scenesAr: ["سلالم قصر اليشم", "سر لفافة التنين", "حساء المعكرونة الشهير", "تدريب التوازن على الخيزران", "قوة الهدوء الداخلي", "اختبار الفطائر الطائرة", "حماية الوادي الهادئ", "حكمة المعلم والانضباط", "أول حركة كونغ فو متقنة", "الاحتفال في مطعم الوادي"],
    scenesEn: ["Steps of the Jade Palace", "Secret of the Dragon Scroll", "Famous Noodle Soup", "Bamboo Balance Training", "Power of Inner Peace", "Flying Dumpling Test", "Guarding the Peaceful Valley", "Master Discipline Lesson", "First Perfect Move", "Valley Feast Celebration"],
    openers: [
      { speaker: "b", action: "talk", en: "Inner peace begins the moment you focus on a single calm breath.", pron: "إنَر بيس بيغينز ذَ مومَنت يو فوكَس أون أ سينغِل كالم بريث.", ar: "السلام الداخلي يبدأ في اللحظة التي تركز فيها على نفس هادئ واحد." },
      { speaker: "a", action: "happy", en: "There is no secret ingredient! It was inside us all along!", pron: "ذير إز نو سيكرِت إنغريديَنت! إت ووز إنسايد أس أول ألونغ!", ar: "لا يوجد مكوّن سري! لقد كان بداخلنا طوال الوقت!" },
      { speaker: "a", action: "point", en: "Watch this balance stance! Wait, are those fresh dumplings?", pron: "واتش ذِس بالَنس ستانس! ويت، آر ذوز فريش دَمبلينغز؟", ar: "شاهد وقفة التوازن هذه! لحظة، هل تلك فطائر طازجة؟" },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "You have grown wiser and stronger today, Dragon Warrior.", pron: "يو هاف غرون وايزَر أند سترونغَر توداي، دراغون واريور.", ar: "لقد أصبحت أكثر حكمة وقوة اليوم يا محارب التنين." },
      { speaker: "a", action: "wave", en: "Thank you, Master! Now let us celebrate with warm noodle soup!", pron: "ثانك يو، ماستَر! ناو لِت أس سيلبريت وِذ وورم نودِل سوب!", ar: "شكراً لك يا معلمي! والآن لنحتفل بحساء المعكرونة الدافئ!" },
    ],
  },
  {
    id: "aladdin",
    nameAr: "علاء الدين",
    nameEn: "Aladdin",
    taglineAr: "رحلة البساط السحري وأسواق الشرق الساحرة",
    scene: "magic-bazaar",
    palette: ["#ede9fe", "#7c3aed", "#2e1065"],
    characters: {
      a: { nameEn: "Aladdin", nameAr: "علاء الدين", shirt: "#7c3aed", hair: "#1e1b18", skin: "#e9b990", pitch: 0.96, kind: "human", accessory: "hat" },
      b: { nameEn: "Jasmine", nameAr: "ياسمين", shirt: "#06b6d4", hair: "#1c1917", skin: "#f1c7a1", pitch: 1.16, kind: "princess", accessory: "crown" },
    },
    scenesAr: ["فوق السحاب على البساط", "السوق القديم المزدحم", "أمنية المصباح الذهبي", "عالم جديد رائع", "حديقة القصر المسائية", "نجمة الصباح فوق الصحراء", "درس الصدق والأمانة", "مطاردة الحراس في الأزقة", "اكتشاف الكنز الحقيقي", "عودة الحرية للمارد"],
    scenesEn: ["Carpet Ride Above the Clouds", "Bustling Old Bazaar", "Wish of the Golden Lamp", "A Whole New World", "Evening Palace Garden", "Morning Star Over the Desert", "Lesson of Honesty", "Alleyway Chase", "Discovering the True Treasure", "Setting the Genie Free"],
    openers: [
      { speaker: "a", action: "wave", en: "Do you trust me? Step onto the flying carpet and see the stars!", pron: "دو يو ترَست مي؟ ستِب أونتو ذَ فلاينغ كاربِت أند سي ذَ ستارز!", ar: "هل تثقين بي؟ اصعدي على البساط الطائر وشاهدي النجوم!" },
      { speaker: "b", action: "happy", en: "A whole new world shines beneath the moonlight tonight!", pron: "أ هول نيو ويرلد شاينز بينيث ذَ مونلايت تونايت!", ar: "عالم جديد بالكامل يلمع تحت ضوء القمر الليلة!" },
      { speaker: "a", action: "talk", en: "True worth comes from a kind heart, not from fancy royal clothes.", pron: "ترو ويرث كَمز فروم أ كايند هارت، نوت فروم فانسي رويال كلوذز.", ar: "القيمة الحقيقية تأتي من القلب الطيب، لا من الملابس الملكية الفاخرة." },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "Always be yourself; honesty is the brightest magic of all.", pron: "أولويز بي يورسِلف؛ أونِستي إز ذَ برايتِست ماجِك أوف أول.", ar: "كن على طبيعتك دائماً؛ فالصدق هو ألمع سحر على الإطلاق." },
      { speaker: "a", action: "wave", en: "What a breathtaking flight! Let us explore the market tomorrow.", pron: "وات أ بريثتيكينغ فلايت! لِت أس إكسبلور ذَ ماركِت تومورو.", ar: "يا لها من رحلة تخطف الأنفاس! دعنا نستكشف السوق غداً." },
    ],
  },
  {
    id: "shrek",
    nameAr: "شريك",
    nameEn: "Shrek",
    taglineAr: "كوميديا المستنقع ورسالة تقبّل الاختلاف",
    scene: "swamp-castle",
    palette: ["#d9f99d", "#65a30d", "#1a2e05"],
    characters: {
      a: { nameEn: "Shrek", nameAr: "شريك", shirt: "#a3e635", hair: "#4d7c0f", skin: "#84cc16", pitch: 0.84, kind: "ogre", accessory: "none" },
      b: { nameEn: "Donkey", nameAr: "دونكي", shirt: "#78716c", hair: "#44403c", skin: "#a8a29e", pitch: 1.15, kind: "donkey", accessory: "none" },
    },
    scenesAr: ["صباح هادئ في المستنقع", "الطريق إلى القلعة البعيدة", "فطائر الصباح اللذيذة", "تشبيه البصل ذو الطبقات", "عبور الجسر المعلق", "حوار النار تحت النجوم", "بوابة مملكة بعيدة جداً", "صداقة غير متوقعة", "رسالة الجمال الداخلي", "حفلة المستنقع الكبرى"],
    scenesEn: ["Quiet Morning in the Swamp", "Road to Far Far Away", "Making Morning Waffles", "Ogres Are Like Onions", "Crossing the Rope Bridge", "Campfire Under the Stars", "Castle Gates Arrival", "Unexpected Friendship", "Inner Beauty Lesson", "Grand Swamp Party"],
    openers: [
      { speaker: "b", action: "happy", en: "Good morning! In the morning, I am making delicious waffles!", pron: "غود مورنِنغ! إن ذَ مورنِنغ، آي آم ميكينغ دِليشَس وافِلز!", ar: "صباح الخير! في الصباح، سأحضر فطائر الوافل اللذيذة!" },
      { speaker: "a", action: "talk", en: "Listen closely: ogres have layers, just like onions have layers.", pron: "لِسِن كلوسلي: أوغَرز هاف ليرز، جَست لايك أنيونز هاف ليرز.", ar: "استمع جيداً: الغيلان لديهم طبقات، تماماً مثل البصل." },
      { speaker: "b", action: "point", en: "Look at that tall castle tower across the green valley!", pron: "لُك أت ذات تول كاسِل تاوَر أكروس ذَ غرين فالي!", ar: "انظر إلى برج القلعة العالي عبر الوادي الأخضر!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Never judge anyone by their cover before hearing their story.", pron: "نيفَر جَدج إنيوَن باي ذير كَفَر بيفور هيرينغ ذير ستوري.", ar: "لا تحكم على أي شخص من مظهره قبل أن تسمع قصته." },
      { speaker: "b", action: "wave", en: "Best road trip ever! Can I sing one more song on the way back?", pron: "بيست رود ترِب إيفَر! كان آي سينغ وَن مور سونغ أون ذَ واي باك؟", ar: "أفضل رحلة برية على الإطلاق! هل يمكنني غناء أغنية أخرى في طريق العودة؟" },
    ],
  },
  {
    id: "beauty-beast",
    nameAr: "الجميلة والوحش",
    nameEn: "Beauty and the Beast",
    taglineAr: "مكتبة القصر المسحورة وقيمة اللطف والكتب",
    scene: "enchanted-library",
    palette: ["#fef08a", "#a16207", "#422006"],
    characters: {
      a: { nameEn: "Belle", nameAr: "بيل", shirt: "#eab308", hair: "#451a03", skin: "#f5cfa8", pitch: 1.15, kind: "princess", accessory: "bow" },
      b: { nameEn: "Lumiere", nameAr: "لوميير", shirt: "#ca8a04", hair: "#fef08a", skin: "#fde047", pitch: 1.0, kind: "human", accessory: "tie" },
    },
    scenesAr: ["اكتشاف المكتبة الكبرى", "مأدبة الضيافة الملكية", "الوردة المسحورة", "قاعة الرقص الذهبية", "شاي المساء في القصر", "سحر القراءة الهادئة", "التحول باللطف والصبر", "حديقة الثلج الشتوية", "مرآة الحقيقة", "إشراقة القصر من جديد"],
    scenesEn: ["Discovering the Grand Library", "Be Our Guest Banquet", "The Enchanted Rose", "Golden Ballroom Evening", "Afternoon Tea Talk", "Magic of Quiet Reading", "Kindness Changes Everything", "Winter Snow Garden", "The Magic Mirror", "Castle Bright Again"],
    openers: [
      { speaker: "b", action: "wave", en: "Be our guest! Tonight our kitchen prepares a wonderful dinner for you.", pron: "بي آور غِست! تونايت آور كِتشِن بريبيرز أ وَندَرفُل دِنَر فور يو.", ar: "كن ضيفنا! الليلة يعدّ مطبخنا عشاءً رائعاً لك." },
      { speaker: "a", action: "happy", en: "Oh my goodness! I have never seen so many books in one library!", pron: "أو ماي غودنِس! آي هاف نيفَر سين سو مِني بوكس إن وَن لايبراري!", ar: "يا إلهي! لم أرَ هذا العدد الكبير من الكتب في مكتبة واحدة من قبل!" },
      { speaker: "a", action: "talk", en: "True beauty is found within a gentle and generous heart.", pron: "ترو بيوتي إز فاوند وِذِن أ جِنتِل أند جينَرَس هارت.", ar: "الجمال الحقيقي يوجد داخل القلب اللطيف والكريم." },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Reading opens a doorway to a thousand adventures every day.", pron: "ريدينغ أوبِنز أ دورواي تو أ ثاوزَند أدفينتشَرز إيفري داي.", ar: "القراءة تفتح باباً لألف مغامرة كل يوم." },
      { speaker: "b", action: "wave", en: "May your evening be filled with warm tea and good stories!", pron: "ماي يور إيفنينغ بي فِلد وِذ وورم تي أند غود ستوريز!", ar: "ليكن مساؤك مليئاً بالشاي الدافئ والقصص الجميلة!" },
    ],
  },
  {
    id: "mickey-mouse",
    nameAr: "ميكي ماوس",
    nameEn: "Mickey Mouse",
    taglineAr: "نادي ميكي والأدوات المساعدة لحل الألغاز اليومية",
    scene: "clubhouse",
    palette: ["#fee2e2", "#dc2626", "#450a0a"],
    characters: {
      a: { nameEn: "Mickey", nameAr: "ميكي", shirt: "#dc2626", hair: "#0f172a", skin: "#f5cfa8", pitch: 1.18, kind: "mouse", accessory: "bow" },
      b: { nameEn: "Donald", nameAr: "بطوط", shirt: "#2563eb", hair: "#ffffff", skin: "#f8fafc", pitch: 1.06, kind: "duck", accessory: "hat" },
    },
    scenesAr: ["أهلاً بكم في النادي", "اختيار الأداة السحرية", "حفلة البالونات الملونة", "البحث عن قبعة بطوط", "رحلة القطار السعيد", "عدّ النجوم في السماء", "حديقة الورود والألوان", "مفاجأة صندوق الأدوات", "نزهة البحيرة الهادئة", "أغنية الوداع السعيدة"],
    scenesEn: ["Welcome to the Clubhouse", "Picking the Helpful Tool", "Colorful Balloon Party", "Finding Donald's Hat", "Happy Train Ride", "Counting Stars in the Sky", "Garden of Colors", "Toolbox Surprise", "Calm Lake Picnic", "Happy Goodbye Song"],
    openers: [
      { speaker: "a", action: "wave", en: "Oh boy! Welcome to our clubhouse! Are you ready to solve a puzzle?", pron: "أو بوي! ويلكَم تو آور كلَبهاوس! آر يو ريدي تو سولف أ بَزِل؟", ar: "يا سلام! أهلاً بكم في نادينا! هل أنتم مستعدون لحل لغز؟" },
      { speaker: "b", action: "talk", en: "Good morning Mickey! Which tool should we pick from the box today?", pron: "غود مورنِنغ ميكي! وِتش تول شُد وي بيك فروم ذَ بوكس توداي؟", ar: "صباح الخير ميكي! أي أداة يجب أن نختار من الصندوق اليوم؟" },
      { speaker: "a", action: "happy", en: "Everything goes smoothly when good friends help each other out!", pron: "إيفريثينغ غوز سموذلي وِن غود فريندز هيلب إيتش أذَر آوت!", ar: "كل شيء يسير بسلاسة عندما يساعد الأصدقاء الجيدون بعضهم بعضاً!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Hot dog! We solved the mystery together. See you real soon!", pron: "هوت دوغ! وي سولفد ذَ مِستَري توغيذَر. سي يو ريل سون!", ar: "رائع! لقد حللنا اللغز معاً. أراكم قريباً جداً!" },
      { speaker: "b", action: "happy", en: "That was fun! Let us meet back here tomorrow morning!", pron: "ذات ووز فَن! لِت أس ميت باك هير تومورو مورنِنغ!", ar: "كان ذلك ممتعاً! لنجتمع هنا مجدداً صباح الغد!" },
    ],
  },
  {
    id: "cinderella",
    nameAr: "سندريلا",
    nameEn: "Cinderella",
    taglineAr: "حلم القصر الملكي ودقات منتصف الليل",
    scene: "royal-clock",
    palette: ["#dbeafe", "#3b82f6", "#1e3a8a"],
    characters: {
      a: { nameEn: "Cinderella", nameAr: "سندريلا", shirt: "#60a5fa", hair: "#facc15", skin: "#f6d3b2", pitch: 1.15, kind: "princess", accessory: "crown" },
      b: { nameEn: "Fairy", nameAr: "الجنية الطيبة", shirt: "#a855f7", hair: "#e2e8f0", skin: "#f3cba6", pitch: 1.12, kind: "human", accessory: "hat" },
    },
    scenesAr: ["أمل الصباح الجميل", "سحر العربة الذهبية", "الحفل الملكي الكبير", "الحذاء الزجاجي اللامع", "دقات الساعة الثانية عشرة", "حديقة القصر الهادئة", "لطف القلوب النقية", "دعوة الأمير الخاصة", "الأصدقاء الصغار في الغرفة", "تحقق الحلم الجميل"],
    scenesEn: ["Morning Hope Song", "Golden Carriage Magic", "The Grand Royal Ball", "The Glass Slipper", "Midnight Clock Chimes", "Quiet Palace Garden", "Kindness of Pure Hearts", "The Royal Invitation", "Little Helpers in the Room", "A Dream Comes True"],
    openers: [
      { speaker: "b", action: "wave", en: "A dream is a wish your heart makes when you never lose hope.", pron: "أ دريم إز أ وِش يور هارت ميكس وِن يو نيفَر لوز هوب.", ar: "الحلم هو أمنية يصنعها قلبك عندما لا تفقد الأمل أبداً." },
      { speaker: "a", action: "happy", en: "Look! The pumpkin turned into a sparkling carriage for the ball!", pron: "لُك! ذَ بَمبكِن تيرند إنتو أ سباركلينغ كارِج فور ذَ بول!", ar: "انظري! تحول اليقطين إلى عربة متلألئة من أجل الحفل!" },
      { speaker: "b", action: "point", en: "Remember to leave the palace before the clock strikes midnight.", pron: "ريميمبَر تو ليف ذَ بالَس بيفور ذَ كلوك سترايكس مِدنايت.", ar: "تذكري أن تغادري القصر قبل أن تدق الساعة منتصف الليل." },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Kindness and patience always bring bright light into our lives.", pron: "كايندنِس أند بيشَنس أولويز برينغ برايت لايت إنتو آور لايفز.", ar: "اللطف والصبر يجلبان دائماً نوراً ساطعاً إلى حياتنا." },
      { speaker: "b", action: "wave", en: "Every good wish takes time, and tonight your story shines!", pron: "إيفري غود وِش تيكس تايم، أند تونايت يور ستوري شاينز!", ar: "كل أمنية جميلة تحتاج وقتاً، والليلة تشرق قصتك!" },
    ],
  },
  {
    id: "pinocchio",
    nameAr: "بينوكيو",
    nameEn: "Pinocchio",
    taglineAr: "ورشة النجارة ودروس الصدق والضمير الحي",
    scene: "woodshop",
    palette: ["#fef3c7", "#b45309", "#451a03"],
    characters: {
      a: { nameEn: "Pinocchio", nameAr: "بينوكيو", shirt: "#dc2626", hair: "#1e1b18", skin: "#f5cfa8", pitch: 1.18, kind: "human", accessory: "hat" },
      b: { nameEn: "Jiminy", nameAr: "جيميني", shirt: "#15803d", hair: "#1e293b", skin: "#84cc16", pitch: 1.06, kind: "human", accessory: "hat" },
    },
    scenesAr: ["ورشة العم جيبيتو", "أمنية النجمة الزرقاء", "أول يوم في المدرسة", "درس الصدق الكامل", "صوت الضمير الهادئ", "مسرح الدمى المضيء", "مغامرة البحر الواسع", "إنقاذ الأب الطيب", "اختيار الطريق الصحيح", "التحول إلى طفل حقيقي"],
    scenesEn: ["Geppetto's Woodshop", "Wish Upon a Star", "First Day to School", "Lesson of Telling the Truth", "Voice of Conscience", "The Puppet Theater", "Wide Ocean Adventure", "Saving the Kind Father", "Choosing the Right Path", "Becoming a Real Boy"],
    openers: [
      { speaker: "b", action: "talk", en: "Always let your conscience be your guide whenever you make a choice.", pron: "أولويز لِت يور كونشَنس بي يور غايد وِنيفَر يو ميك أ تشويس.", ar: "اجعل ضميرك دليلك دائماً كلما اتخذت قراراً." },
      { speaker: "a", action: "happy", en: "Good morning! Look at all the wooden clocks ticking in our workshop!", pron: "غود مورنِنغ! لُك أت أول ذَ وودِن كلوكس تِكينغ إن آور ويركشوب!", ar: "صباح الخير! انظر إلى كل الساعات الخشبية التي تدق في ورشتنا!" },
      { speaker: "b", action: "point", en: "Telling the truth makes you brave, honest, and truly proud.", pron: "تيلينغ ذَ تروث ميكس يو بريف، أونِست، أند ترولي براود.", ar: "قول الحقيقة يجعلك شجاعاً وصادقاً وفخوراً حقاً." },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "I promise to study hard and always speak the honest truth!", pron: "آي برومِس تو ستَدي هارد أند أولويز سبيك ذَ أونِست تروث!", ar: "أعدك أن أدرس بجد وأن أقول الحقيقة الصادقة دائماً!" },
      { speaker: "b", action: "wave", en: "When you wish upon a star, good deeds light up the night.", pron: "وِن يو وِش أبون أ ستار، غود ديدز لايت أب ذَ نايت.", ar: "عندما تتمنى على نجمة، تضيء الأعمال الصالحة الليل." },
    ],
  },
  {
    id: "winnie-pooh",
    nameAr: "ويني الدبدوب",
    nameEn: "Winnie the Pooh",
    taglineAr: "أحاديث بسيطة ولطيفة عن الصداقة في الغابة الهادئة",
    scene: "honey-woods",
    palette: ["#fef9c3", "#eab308", "#713f12"],
    characters: {
      a: { nameEn: "Pooh", nameAr: "ويني", shirt: "#dc2626", hair: "#eab308", skin: "#facc15", pitch: 0.94, kind: "bear", accessory: "none" },
      b: { nameEn: "Piglet", nameAr: "فجلة", shirt: "#db2777", hair: "#f472b6", skin: "#fbcfe8", pitch: 1.24, kind: "pig", accessory: "none" },
    },
    scenesAr: ["جرة العسل الصباحية", "نزهة الغابة الهادئة", "يوم عاصف عند الشجرة", "عيد ميلاد الصديق", "البحث عن الآثار في الثلج", "رسالة في زجاجة النهر", "المشاركة بالحب والابتسامة", "ساعة الشاي مع الأصدقاء", "مفاجأة الحديقة الذهبية", "غروب هادئ في الغابة"],
    scenesEn: ["Morning Honey Jar", "Walk in Hundred Acre Wood", "Blustery Tree Day", "Friend's Birthday Party", "Tracks in the Snow", "River Bottle Note", "Sharing with a Smile", "Afternoon Tea Time", "Golden Meadow Surprise", "Peaceful Forest Sunset"],
    openers: [
      { speaker: "a", action: "happy", en: "Today is my favorite day because I am spending it with you!", pron: "توداي إز ماي فيفَرِت داي بيكوز آي آم سبيندينغ إت وِذ يو!", ar: "اليوم هو يومي المفضل لأنني أقضيه معك!" },
      { speaker: "b", action: "talk", en: "How do you spell love, Pooh? You do not spell it, you feel it!", pron: "هاو دو يو سبيل لَف، بو؟ يو دو نوت سبيل إت، يو فيل إت!", ar: "كيف نتهجى الحب يا بو؟ نحن لا نتهجاه، بل نشعر به!" },
      { speaker: "a", action: "drink", en: "Nothing beats a small jar of sweet honey under a shady tree.", pron: "نَثينغ بيتس أ سمول جار أوف سويت هَني أندَر أ شيدي تري.", ar: "لا شيء يضاهي جرة صغيرة من العسل الحلو تحت شجرة ظليلة." },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "You are braver than you believe and stronger than you seem.", pron: "يو آر بريفَر ذان يو بليف أند سترونغَر ذان يو سيم.", ar: "أنت أشجع مما تعتقد وأقوى مما تبدو." },
      { speaker: "b", action: "wave", en: "Let us walk home slowly and watch the golden leaves fall.", pron: "لِت أس ووك هوم سلولي أند واتش ذَ غولدِن ليفز فول.", ar: "لنمشِ إلى البيت ببطء ونشاهد الأوراق الذهبية تتساقط." },
    ],
  },
  {
    id: "looney-tunes",
    nameAr: "لوني تونز",
    nameEn: "Looney Tunes",
    taglineAr: "مغامرات الأرنب الذكي والبطة المشاكسة",
    scene: "desert-canyon",
    palette: ["#ffedd5", "#f97316", "#7c2d12"],
    characters: {
      a: { nameEn: "Bugs", nameAr: "باغز باني", shirt: "#94a3b8", hair: "#cbd5e1", skin: "#e2e8f0", pitch: 1.05, kind: "rabbit", accessory: "none" },
      b: { nameEn: "Daffy", nameAr: "دافي داك", shirt: "#1e293b", hair: "#0f172a", skin: "#334155", pitch: 1.14, kind: "duck", accessory: "none" },
    },
    scenesAr: ["مزرعة الجزر السرية", "سؤال: ماذا يجري يا دكتور؟", "سباق الوادي السريع", "حفلة المسرح المضحكة", "خطة التحايل الذكية", "مسابقة الصيد الودية", "المفاجأة داخل القبعة", "طريق الصحراء المتعرج", "البطل الكرتوني الأسرع", "ختام العرض الكوميدي"],
    scenesEn: ["Secret Carrot Patch", "What's Up Doc?", "Canyon Speed Race", "Funny Stage Show", "Clever Switch Plan", "Friendly Hunt Contest", "Surprise in the Hat", "Winding Desert Road", "Fastest Cartoon Hero", "Show Finale Bow"],
    openers: [
      { speaker: "a", action: "wave", en: "What is up, Doc? Did you lose your map in the desert again?", pron: "وات إز أب، دوك؟ دِد يو لوز يور ماب إن ذَ ديزَرت أغين؟", ar: "ما الأخبار يا دكتور؟ هل أضعت خريطتك في الصحراء مجدداً؟" },
      { speaker: "b", action: "point", en: "Hold everything! I was the star of this cartoon episode first!", pron: "هولد إيفريثينغ! آي ووز ذَ ستار أوف ذِس كارتون إبيسود فِيرست!", ar: "أوقفوا كل شيء! أنا كنت نجم هذه الحلقة الكرتونية أولاً!" },
      { speaker: "a", action: "happy", en: "Stay sharp and keep smiling, because a clever idea always wins!", pron: "ستاي شارب أند كيب سمايلينغ، بيكوز أ كليفَر آيديا أولويز وِنز!", ar: "ابقَ متيقظاً وابتسم دائماً، لأن الفكرة الذكية تفوز دوماً!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "That is all, folks! Catch you in the next cartoon scene!", pron: "ذات إز أول، فوكس! كاتش يو إن ذَ نِكست كارتون سين!", ar: "هذا كل شيء يا أصدقاء! نلتقي في المشهد الكرتوني القادم!" },
      { speaker: "b", action: "happy", en: "Wait for me! Next time I am bringing my umbrella!", pron: "ويت فور مي! نِكست تايم آي آم برينغينغ ماي أمبريلا!", ar: "انتظرني! في المرة القادمة سأحضر مظلتي!" },
    ],
  },
  {
    id: "scooby-doo",
    nameAr: "سكوبي دو",
    nameEn: "Scooby-Doo",
    taglineAr: "حل الألغاز الغامضة في القصور والرحلات الليلية",
    scene: "mystery-mansion",
    palette: ["#ddd6fe", "#6d28d9", "#1e1b4b"],
    characters: {
      a: { nameEn: "Shaggy", nameAr: "شاغي", shirt: "#16a34a", hair: "#92400e", skin: "#f5cfa8", pitch: 1.06, kind: "human", accessory: "none" },
      b: { nameEn: "Scooby", nameAr: "سكوبي", shirt: "#92400e", hair: "#78350f", skin: "#b45309", pitch: 0.85, kind: "dog", accessory: "none" },
    },
    scenesAr: ["قصر الغموض القديم", "شاحنة الألغاز السريعة", "البحث عن الأدلة الخفية", "السندويتش العملاق في المطبخ", "صوت خطوات في الممر", "كشف القناع الحقيقي", "مغامرة المتحف الليلي", "بصمات على الأرض الخشبية", "المفتاح السري خلف اللوحة", "لغز الجزيرة الضبابية"],
    scenesEn: ["Old Mystery Mansion", "The Mystery Machine Van", "Searching for Hidden Clues", "Giant Kitchen Sandwich", "Footsteps in the Hallway", "Unmasking the Mystery", "Night Museum Adventure", "Footprints on Wood Floor", "Secret Key Behind Painting", "Misty Island Mystery"],
    openers: [
      { speaker: "a", action: "think", en: "Zoinks! Did you hear that creaking door behind the bookshelf?", pron: "زوينكس! دِد يو هير ذات كريكينغ دور بيهايند ذَ بوكشِلف؟", ar: "يا للهول! هل سمعت صوت الباب يصرّ خلف خزانة الكتب؟" },
      { speaker: "b", action: "happy", en: "Ruh-roh! Let us look for clues together, and grab a snack first!", pron: "را-رو! لِت أس لُك فور كلوز توغيذَر، أند غراب أ سناك فِيرست!", ar: "أوه! دعنا نبحث عن الأدلة معاً، ولنأخذ وجبة خفيفة أولاً!" },
      { speaker: "a", action: "point", en: "Look at those glowing footprints leading straight to the secret attic!", pron: "لُك أت ذوز غلوينغ فوتبرينتس ليدينغ ستريت تو ذَ سيكرِت أتِك!", ar: "انظر إلى آثار الأقدام المضيئة التي تقود مباشرة إلى العلية السرية!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Another mystery solved! Every puzzle has a logical answer.", pron: "أنَذَر مِستَري سولفد! إيفري بَزِل هاز أ لوجيكال أنسَر.", ar: "لغز آخر تم حله! كل لغز له إجابة منطقية." },
      { speaker: "b", action: "wave", en: "Scooby-Dooby-Doo! Let us celebrate with a giant sandwich!", pron: "سكوبي دوبي دو! لِت أس سيلبريت وِذ أ جايَنت ساندوِتش!", ar: "سكوبي دوبي دو! لنحتفل بشطيرة عملاقة!" },
    ],
  },
  {
    id: "smurfs",
    nameAr: "السنافر",
    nameEn: "The Smurfs",
    taglineAr: "قرية الفطر الزرقاء والتعاون في الغابة",
    scene: "mushroom-village",
    palette: ["#dbeafe", "#2563eb", "#172554"],
    characters: {
      a: { nameEn: "Papa Smurf", nameAr: "بابا سنفور", shirt: "#dc2626", hair: "#ffffff", skin: "#38bdf8", pitch: 0.88, kind: "smurf", accessory: "hat" },
      b: { nameEn: "Smurfette", nameAr: "سنفورة", shirt: "#ffffff", hair: "#facc15", skin: "#38bdf8", pitch: 1.18, kind: "smurf", accessory: "hat" },
    },
    scenesAr: ["صباح قرية الفطر", "توت السنافر اللذيذ", "حكمة بابا سنفور", "جسر النهر الخشبي", "حديقة الأزهار الزرقاء", "يوم المهرجان في الغابة", "مختبر الوصفات المفيدة", "إنقاذ الأصدقاء في الضباب", "عمل الفريق الواحد", "أغنية القرية السعيدة"],
    scenesEn: ["Mushroom Village Morning", "Picking Sweet Berries", "Papa Smurf's Wisdom", "Wooden River Bridge", "Blue Flower Garden", "Forest Festival Day", "Helpful Potion Lab", "Saving Friends in the Fog", "Teamwork as One", "Happy Village Song"],
    openers: [
      { speaker: "a", action: "wave", en: "Good morning, little Smurfs! Today we build the bridge together.", pron: "غود مورنِنغ، لِتِل سميرفس! توداي وي بيلد ذَ برِدج توغيذَر.", ar: "صباح الخير أيها السنافر الصغار! اليوم نبني الجسر معاً." },
      { speaker: "b", action: "happy", en: "Look how bright the mushroom houses look in the morning sun!", pron: "لُك هاو برايت ذَ مَشروم هاوزِز لُك إن ذَ مورنِنغ صَن!", ar: "انظر كم تبدو بيوت الفطر مشرقة في شمس الصباح!" },
      { speaker: "a", action: "talk", en: "When everyone shares their talent, no task is too big for our village.", pron: "وِن إيفريوَن شيرز ذير تالَنت، نو تاسك إز تو بيغ فور آور فِلِج.", ar: "عندما يشارك الجميع موهبتهم، لا توجد مهمة كبيرة على قريتنا." },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "Thank you for helping! Our village is happier because of you.", pron: "ثانك يو فور هيلبينغ! آور فِلِج إز هابيَر بيكوز أوف يو.", ar: "شكراً لمساعدتك! قريتنا أسعد بفضلك." },
      { speaker: "a", action: "wave", en: "Rest well tonight, my friends. Tomorrow brings new joy!", pron: "رِست ويل تونايت، ماي فريندز. تومورو برينغز نيو جوي!", ar: "استريحوا جيداً الليلة يا أصدقائي. غداً يحمل فرحاً جديداً!" },
    ],
  },
  {
    id: "cars",
    nameAr: "سيارات",
    nameEn: "Cars",
    taglineAr: "سباقات السرعة وقيمة الصداقة على الطريق السريع",
    scene: "racetrack",
    palette: ["#fee2e2", "#ef4444", "#7f1d1d"],
    characters: {
      a: { nameEn: "McQueen", nameAr: "ماكوين", shirt: "#dc2626", hair: "#facc15", skin: "#ef4444", pitch: 0.96, kind: "car", accessory: "none" },
      b: { nameEn: "Mater", nameAr: "مايتر", shirt: "#b45309", hair: "#78350f", skin: "#92400e", pitch: 0.9, kind: "car", accessory: "none" },
    },
    scenesAr: ["خط البداية السريع", "الطريق التاريخي ٦٦", "تبديل الإطارات في ٣ ثوانٍ", "درس الانعطاف على الرمل", "أضواء السباق الليلي", "كأس البطولة الذهبي", "مساعدة الصديق المتعطل", "غروب الصحراء الحمراء", "سرعة البرق اللامع", "احتفال مدينة السكون"],
    scenesEn: ["The Starting Line", "Historic Route 66", "Three-Second Pit Stop", "Turning Right to Go Left", "Night Race Lights", "Golden Piston Cup", "Helping a Friend on the Road", "Red Desert Sunset", "Speed of Lightning", "Radiator Springs Celebration"],
    openers: [
      { speaker: "a", action: "happy", en: "Speed! I am speed! Ready for the biggest race of the season!", pron: "سبيد! آي آم سبيد! ريدي فور ذَ بيغِست ريس أوف ذَ سيزون!", ar: "السرعة! أنا السرعة! مستعد لأكبر سباق في الموسم!" },
      { speaker: "b", action: "wave", en: "Howdy partner! Slow down and enjoy the view along Route Sixty-Six!", pron: "هاودي بارتنَر! سلو داون أند إنجوي ذَ فيو ألونغ روت سِكستي سِكس!", ar: "مرحباً يا شريك! خفف السرعة واستمتع بالمنظر على طول الطريق ٦٦!" },
      { speaker: "a", action: "talk", en: "Winning a trophy is nice, but helping a true friend means way more.", pron: "وِنينغ أ تروفي إز نايس، بَت هيلبينغ أ ترو فريند مينز واي مور.", ar: "الفوز بكأس أمر جميل، لكن مساعدة صديق حقيقي تعني أكثر بكثير." },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "Ka-chow! You drove like a real champion out there today!", pron: "كا-تشاو! يو دروف لايك أ ريل تشامبيون آوت ذير توداي!", ar: "كاتشاو! لقد قدت كبطل حقيقي اليوم!" },
      { speaker: "a", action: "wave", en: "See you at the pit stop! Best friendship on four wheels!", pron: "سي يو أت ذَ بِت ستوب! بيست فريندشِب أون فور ويلز!", ar: "أراك في محطة التوقف! أفضل صداقة على أربع عجلات!" },
    ],
  },
  {
    id: "up",
    nameAr: "فوق",
    nameEn: "Up",
    taglineAr: "البيت الطائر بالبالونات ومغامرة شلالات الفردوس",
    scene: "balloon-sky",
    palette: ["#e0f2fe", "#0ea5e9", "#0369a1"],
    characters: {
      a: { nameEn: "Carl", nameAr: "كارل", shirt: "#78716c", hair: "#e2e8f0", skin: "#f1c7a1", pitch: 0.85, kind: "human", accessory: "glasses" },
      b: { nameEn: "Russell", nameAr: "راسل", shirt: "#eab308", hair: "#1e1b18", skin: "#f3cba6", pitch: 1.2, kind: "human", accessory: "hat" },
    },
    scenesAr: ["إطلاق آلاف البالونات", "كشافة البرية على الباب", "التحليق فوق الغيوم", "الطائر الملون كيفن", "كتاب المغامرات القديم", "الرسوم في دفتر الذكريات", "العبور فوق الوادي الضبابي", "نصب الخيمة تحت النجوم", "الوصول إلى شلالات الفردوس", "وسام الصداقة الذهبي"],
    scenesEn: ["Thousands of Balloons Lift Off", "Wilderness Explorer at the Door", "Floating Above the Clouds", "Colorful Bird Kevin", "The Old Adventure Book", "Pages of Memories", "Crossing the Misty Canyon", "Pitching a Tent Under Stars", "Reaching Paradise Falls", "The Golden Badge of Friendship"],
    openers: [
      { speaker: "b", action: "wave", en: "Good afternoon! Are you in need of any assistance today, sir?", pron: "غود آفتَرنون! آر يو إن نيد أوف إني أسِستَنس توداي، سير؟", ar: "مساء الخير! هل تحتاج إلى أي مساعدة اليوم يا سيدي؟" },
      { speaker: "a", action: "point", en: "Look out the window! Our house is floating high above the white clouds!", pron: "لُك آوت ذَ وِندو! آور هاوس إز فلوتينغ هاي أبَف ذَ وايت كلاودز!", ar: "انظر من النافذة! بيتنا يطفو عالياً فوق السحب البيضاء!" },
      { speaker: "b", action: "happy", en: "Adventure is out there! Let us earn our next explorer badge!", pron: "أدفينتشَر إز آوت ذير! لِت أس إيرن آور نِكست إكسبلورَر بادج!", ar: "المغامرة تنتظرنا هناك! هيا نكسب شارة الاستكشاف القادمة!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Thank you for reminding me that every day brings a new adventure.", pron: "ثانك يو فور ريمايندينغ مي ذات إيفري داي برينغز أ نيو أدفينتشَر.", ar: "شكراً لتذكيري بأن كل يوم يجلب مغامرة جديدة." },
      { speaker: "b", action: "wave", en: "That was the best trip ever! Look at that view from the cliff!", pron: "ذات ووز ذَ بيست ترِب إيفَر! لُك أت ذات فيو فروم ذَ كلِف!", ar: "كانت أفضل رحلة على الإطلاق! انظر إلى هذا المنظر من الجرف!" },
    ],
  },
  {
    id: "ratatouille",
    nameAr: "خلطة بيطة بالصلصة",
    nameEn: "Ratatouille",
    taglineAr: "فن الطبخ في مطاعم باريس وشعار: الجميع يستطيع الطبخ",
    scene: "paris-bistro",
    palette: ["#fef3c7", "#d97706", "#451a03"],
    characters: {
      a: { nameEn: "Remy", nameAr: "ريمي", shirt: "#94a3b8", hair: "#cbd5e1", skin: "#94a3b8", pitch: 1.22, kind: "mouse", accessory: "chefhat" },
      b: { nameEn: "Linguini", nameAr: "لينغويني", shirt: "#f8fafc", hair: "#ea580c", skin: "#f5cfa8", pitch: 0.96, kind: "chef", accessory: "chefhat" },
    },
    scenesAr: ["أضواء مطبخ باريس", "الجميع يستطيع الطبخ", "تحضير طبق الحساء السحري", "موسيقى النكهات والأعشاب", "اختبار تذوق الناقد", "ترتيب الطبق الملكي", "التعاون تحت قبعة الطاهي", "سر التوابل الطازجة", "ليلة الافتتاح الكبرى", "مطعم الأحلام الدافئ"],
    scenesEn: ["Lights of the Paris Kitchen", "Anyone Can Cook", "Fixing the Magic Soup", "Symphony of Flavors", "The Food Critic's Taste", "Plating the Royal Dish", "Teamwork Under the Chef Hat", "Secret of Fresh Herbs", "Grand Opening Night", "The Warm Dream Bistro"],
    openers: [
      { speaker: "a", action: "point", en: "Anyone can cook, as long as you care deeply about every ingredient!", pron: "إنيوَن كان كُك، أز لونغ أز يو كير ديبلي أباوت إيفري إنغريديَنت!", ar: "الجميع يستطيع الطبخ، ما دمت تهتم بصدق بكل مكوّن!" },
      { speaker: "b", action: "talk", en: "Quick, add a pinch of fresh basil and stir the soup gently!", pron: "كويك، آد أ بِنتش أوف فريش بازِل أند ستير ذَ سوب جِنتلي!", ar: "بسرعة، أضف رشة من الريحان الطازج وحرّك الحساء بلطف!" },
      { speaker: "a", action: "happy", en: "Taste this aroma! Sweet tomatoes and herbs dance together!", pron: "تيست ذِس أروما! سويت توماتوز أند هيربز دانس توغيذَر!", ar: "تذوق هذه الرائحة! الطماطم الحلوة والأعشاب تتناغم معاً!" },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "Bravo, little chef! The guests loved every single bite tonight!", pron: "برافو، لِتِل شيف! ذَ غِستس لَفد إيفري سينغِل بايت تونايت!", ar: "أحسنت أيها الطاهي الصغير! أحب الضيوف كل لقمة الليلة!" },
      { speaker: "a", action: "wave", en: "Cooking with passion turns simple food into pure art.", pron: "كوكينغ وِذ باشَن تيرنز سِمبُل فود إنتو بيور آرت.", ar: "الطبخ بشغف يحوّل الطعام البسيط إلى فن خالص." },
    ],
  },
  {
    id: "coco",
    nameAr: "كوكو",
    nameEn: "Coco",
    taglineAr: "موسيقى الغيتار ودفء العائلة والذكريات",
    scene: "lantern-plaza",
    palette: ["#ffedd5", "#ea580c", "#431407"],
    characters: {
      a: { nameEn: "Miguel", nameAr: "ميغيل", shirt: "#dc2626", hair: "#1e1b18", skin: "#e5b288", pitch: 1.14, kind: "human", accessory: "none" },
      b: { nameEn: "Hector", nameAr: "هيكتور", shirt: "#a16207", hair: "#292524", skin: "#e2e8f0", pitch: 0.94, kind: "human", accessory: "hat" },
    },
    scenesAr: ["أغنية تذكرني", "جسر بتلات القطيفة", "غيتار الساحة الذهبي", "مهرجان الموسيقى والأنوار", "قصة العائلة القديمة", "كتابة اللحن الأول", "الأغنية التي تجمع القلوب", "العودة قبل شروق الشمس", "تراث الجدة الحنون", "عزف المساء تحت الفوانيس"],
    scenesEn: ["Remember Me Song", "Bridge of Golden Petals", "Golden Plaza Guitar", "Festival of Music and Lights", "Old Family Story", "Writing the First Melody", "Song That Unites Hearts", "Return Before Sunrise", "Grandma's Loving Memory", "Evening Strum Under Lanterns"],
    openers: [
      { speaker: "a", action: "happy", en: "Music is in my heart! Listen to this melody on my wooden guitar!", pron: "ميوزِك إز إن ماي هارت! لِسِن تو ذِس ميلودي أون ماي وودِن غيتار!", ar: "الموسيقى في قلبي! استمع إلى هذا اللحن على غيتاري الخشبي!" },
      { speaker: "b", action: "talk", en: "Never forget your family, because love keeps every memory alive.", pron: "نيفَر فورغِت يور فامِلي، بيكوز لَف كيبس إيفري ميموري ألايف.", ar: "لا تنسَ عائلتك أبداً، لأن الحب يُبقي كل ذكرى حية." },
      { speaker: "a", action: "point", en: "Look at the golden bridge glowing softly under the evening sky!", pron: "لُك أت ذَ غولدِن برِدج غلوينغ سوفتلي أندَر ذَ إيفنينغ سكاي!", ar: "انظر إلى الجسر الذهبي يتوهج بلطف تحت سماء المساء!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Remember me whenever you hear a gentle song at sunset.", pron: "ريميمبَر مي وِنيفَر يو هير أ جِنتِل سونغ أت صَنسِت.", ar: "تذكرني كلما سمعت أغنية هادئة عند الغروب." },
      { speaker: "b", action: "wave", en: "Play that chord one more time for the whole plaza!", pron: "بلاي ذات كورد وَن مور تايم فور ذَ هول بلازا!", ar: "اعزف تلك النغمة مرة أخرى للساحة كلها!" },
    ],
  },
  {
    id: "moana",
    nameAr: "موانا",
    nameEn: "Moana",
    taglineAr: "إبحار الشجاعة عبر أمواج المحيط نحو الأفق",
    scene: "island-boat",
    palette: ["#ccfbf1", "#0d9488", "#134e4a"],
    characters: {
      a: { nameEn: "Moana", nameAr: "موانا", shirt: "#dc2626", hair: "#1e1b18", skin: "#d9a074", pitch: 1.14, kind: "human", accessory: "none" },
      b: { nameEn: "Maui", nameAr: "ماوي", shirt: "#15803d", hair: "#1c1917", skin: "#c98b5b", pitch: 0.88, kind: "human", accessory: "none" },
    },
    scenesAr: ["نداء المحيط الأزرق", "تعلم الإبحار بالنجوم", "أغنية: إلى أي مدى سأذهب", "جزيرة أشجار جوز الهند", "عبور الحاجز المرجاني", "القلب المضيء للطبيعة", "مواجهة الأمواج العالية", "خريطة السماء الليلية", "العودة لإنقاذ الجزيرة", "احتفال القوارب الجديدة"],
    scenesEn: ["Call of the Blue Ocean", "Wayfinding by the Stars", "How Far I Will Go", "Coconut Island Shore", "Crossing the Coral Reef", "Glowing Heart of Nature", "Sailing High Waves", "Night Sky Navigation", "Saving the Home Island", "New Voyagers Celebration"],
    openers: [
      { speaker: "a", action: "point", en: "See the line where the sky meets the sea? It calls me every day!", pron: "سي ذَ لاين وير ذَ سكاي ميتس ذَ سي؟ إت كولز مي إيفري داي!", ar: "هل ترى الخط حيث تلتقي السماء بالبحر؟ إنه يناديني كل يوم!" },
      { speaker: "b", action: "talk", en: "Keep your eyes on the stars and hold the sail steady with both hands!", pron: "كيب يور آيز أون ذَ ستارز أند هولد ذَ سيل ستِدي وِذ بوث هاندز!", ar: "أبقِ عينيك على النجوم وأمسك الشراع بثبات بكلتا يديك!" },
      { speaker: "a", action: "happy", en: "I know who I am, and I am ready to sail across the deep ocean!", pron: "آي نو هو آي آم، أند آي آم ريدي تو سيل أكروس ذَ ديب أوشَن!", ar: "أنا أعرف من أكون، ومستعدة للإبحار عبر المحيط العميق!" },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "You are a true wayfinder now! The ocean itself smiles at you.", pron: "يو آر أ ترو وايفايندَر ناو! ذَ أوشَن إتسِلف سمايلز أت يو.", ar: "لقد أصبحتِ ملاحِة حقيقية الآن! المحيط نفسه يبتسم لك." },
      { speaker: "a", action: "wave", en: "Thank you for teaching me to trust the wind and the stars!", pron: "ثانك يو فور تيتشينغ مي تو ترَست ذَ وِند أند ذَ ستارز!", ar: "شكراً لتعليمي كيف أثق بالرياح والنجوم!" },
    ],
  },
  {
    id: "inside-out",
    nameAr: "قلباً وقالباً",
    nameEn: "Inside Out",
    taglineAr: "فهم المشاعر والذكريات السعيدة في مركز القيادة",
    scene: "mind-hq",
    palette: ["#fef08a", "#6366f1", "#312e81"],
    characters: {
      a: { nameEn: "Joy", nameAr: "سعادة", shirt: "#eab308", hair: "#2563eb", skin: "#fef08a", pitch: 1.2, kind: "human", accessory: "none" },
      b: { nameEn: "Sadness", nameAr: "حزن", shirt: "#f8fafc", hair: "#1d4ed8", skin: "#60a5fa", pitch: 0.96, kind: "human", accessory: "glasses" },
    },
    scenesAr: ["لوحة التحكم في المشاعر", "مكتبة الذكريات الذهبية", "اليوم الأول في المدرسة الجديدة", "جزر الشخصية الخمس", "العمل معاً بفهم ولطف", "كرة الذكرى المتوهجة", "قطار الأفكار السريع", "قوة التعبير عن المشاعر", "بناء جزيرة الصداقة", "توازن القلب والعقل"],
    scenesEn: ["Emotion Control Console", "Golden Memory Library", "First Day at New School", "Five Personality Islands", "Working Together Gently", "Glowing Core Memory", "Train of Thought Ride", "Power of Sharing Feelings", "Building Friendship Island", "Balance of Heart and Mind"],
    openers: [
      { speaker: "a", action: "happy", en: "Welcome to Headquarters! Look how brightly today's memory is glowing!", pron: "ويلكَم تو هيدكوارتَرز! لُك هاو برايتلي تودايز ميموري إز غلوينغ!", ar: "أهلاً بكم في مركز القيادة! انظر كيف تتوهج ذكرى اليوم ببريق!" },
      { speaker: "b", action: "think", en: "Sometimes talking honestly about how we feel helps everyone understand.", pron: "صَمتايمز توكينغ أونِستلي أباوت هاو وي فيل هيلبس إيفريوَن أندَرستاند.", ar: "أحياناً يساعدنا التحدث بصدق عن مشاعرنا على الفهم المتبادل." },
      { speaker: "a", action: "talk", en: "Every emotion has an important role when we listen with empathy.", pron: "إيفري إيموشَن هاز أن إمبورتَنت رول وِن وي لِسِن وِذ إمباثي.", ar: "لكل شعور دور مهم عندما نستمع بتعاطف." },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Working side by side created our brightest core memory yet!", pron: "ويركينغ سايد باي سايد كرييتِد آور برايتِست كور ميموري يِت!", ar: "العمل جنباً إلى جنب صنع ألمع ذكرى أساسية لنا حتى الآن!" },
      { speaker: "b", action: "wave", en: "Thank you for listening. Tomorrow will feel even better!", pron: "ثانك يو فور لِسِنينغ. تومورو وِل فيل إيفِن بيتَر!", ar: "شكراً لاستماعك. غداً سيكون أفضل بكثير!" },
    ],
  },
  {
    id: "minions",
    nameAr: "المينيونز",
    nameEn: "Minions",
    taglineAr: "مغامرات مرحة في المختبر السري وبستان الموز",
    scene: "minion-lab",
    palette: ["#fef08a", "#eab308", "#1e293b"],
    characters: {
      a: { nameEn: "Kevin", nameAr: "كيفن", shirt: "#2563eb", hair: "#1e1b18", skin: "#fde047", pitch: 1.24, kind: "minion", accessory: "goggles" },
      b: { nameEn: "Bob", nameAr: "بوب", shirt: "#1d4ed8", hair: "#1e1b18", skin: "#facc15", pitch: 1.28, kind: "minion", accessory: "goggles" },
    },
    scenesAr: ["صباح المختبر السري", "البحث عن الموز الذهبي", "تجربة الفقاعات المضحكة", "مهمة التنظيف السريع", "تحضير الآيس كريم العملاق", "آلة الزمن الصغيرة", "سباق الدراجات في الممر", "هدية الدبدوب تيم", "عرض الألعاب النارية", "الحفلة المسائية المرحة"],
    scenesEn: ["Secret Lab Morning", "Quest for Golden Bananas", "Funny Bubble Experiment", "Quick Cleanup Mission", "Giant Ice Cream Machine", "Mini Time Machine", "Hallway Scooter Race", "Gift for Teddy Tim", "Sparkling Light Show", "Funny Evening Party"],
    openers: [
      { speaker: "b", action: "happy", en: "Banana! Look! I found a whole basket of sweet yellow bananas!", pron: "بانانا! لُك! آي فاوند أ هول باسكِت أوف سويت يلو باناناز!", ar: "موز! انظر! لقد وجدت سلة كاملة من الموز الأصفر الحلو!" },
      { speaker: "a", action: "point", en: "Careful! Do not press that big red button on the control desk!", pron: "كيرفُل! دو نوت برِس ذات بيغ ريد بَتِن أون ذَ كونترول دِسك!", ar: "احذر! لا تضغط على ذلك الزر الأحمر الكبير على طاولة التحكم!" },
      { speaker: "b", action: "wave", en: "Oops! Now the whole room is full of floating rainbow bubbles!", pron: "أوبس! ناو ذَ هول روم إز فُل أوف فلوتينغ رينبو بَبِلز!", ar: "عفواً! الآن الغرفة كلها مليئة بفقاعات قوس قزح الطائرة!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Everything turned out great! High five, buddy!", pron: "إيفريثينغ تيرند آوت غريت! هاي فايف، بَدي!", ar: "انتهى كل شيء على خير ما يرام! أحسنت يا صديقي!" },
      { speaker: "b", action: "wave", en: "Bello! Let us share these tasty snacks with the whole crew!", pron: "بيلو! لِت أس شير ذيز تيستي سناكس وِذ ذَ هول كرو!", ar: "مرحباً! لنشارك هذه الوجبات اللذيذة مع الفريق كله!" },
    ],
  },
  {
    id: "adventure-time",
    nameAr: "وقت المغامرة",
    nameEn: "Adventure Time",
    taglineAr: "أرض أوو السحرية وصداقة فين وجيك",
    scene: "candy-kingdom",
    palette: ["#fce7f3", "#ec4899", "#500724"],
    characters: {
      a: { nameEn: "Finn", nameAr: "فين", shirt: "#0284c7", hair: "#f8fafc", skin: "#f5cfa8", pitch: 1.12, kind: "human", accessory: "hat" },
      b: { nameEn: "Jake", nameAr: "جيك", shirt: "#eab308", hair: "#ca8a04", skin: "#facc15", pitch: 0.9, kind: "dog", accessory: "none" },
    },
    scenesAr: ["بيت الشجرة الكبير", "مملكة الحلوى الملونة", "صنع فطائر البيكون", "استكشاف الكهف المضيء", "مهمة حماية القلعة", "أغنية الغيتار على السطح", "سوق المخلوقات اللطيفة", "لغز الغابة الجليدية", "تحدي الأبطال اليومي", "شاي الغروب في بيت الشجرة"],
    scenesEn: ["The Giant Treehouse", "Colorful Candy Kingdom", "Making Morning Pancakes", "Glowing Cave Exploration", "Castle Defense Mission", "Rooftop Song Session", "Friendly Creature Market", "Ice Forest Puzzle", "Daily Hero Challenge", "Sunset Tea at Treehouse"],
    openers: [
      { speaker: "a", action: "happy", en: "It is adventure time! Grab your backpack and let us explore!", pron: "إت إز أدفينتشَر تايم! غراب يور باكباك أند لِت أس إكسبلور!", ar: "إنه وقت المغامرة! احمل حقيبتك وهيا نستكشف!" },
      { speaker: "b", action: "talk", en: "Sucking at something is just the first step to being awesome at it!", pron: "سَكِنغ أت صَمثينغ إز جَست ذَ فِيرست ستِب تو بينغ أوسَم أت إت!", ar: "التعثر في البداية هو مجرد الخطوة الأولى لتصبح رائعاً فيه!" },
      { speaker: "a", action: "point", en: "Look! The Candy Kingdom needs our help across the river!", pron: "لُك! ذَ كاندي كينغدوم نيدز آور هيلب أكروس ذَ رِفَر!", ar: "انظر! مملكة الحلوى تحتاج إلى مساعدتنا عبر النهر!" },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "Algebraic! That was one smooth rescue mission, little bro!", pron: "ألجيبرايك! ذات ووز وَن سموذ ريسكيو مِشَن، لِتِل برو!", ar: "مذهل! كانت مهمة إنقاذ سلسة جداً يا أخي الصغير!" },
      { speaker: "a", action: "wave", en: "Back to the treehouse for warm pancakes and video games!", pron: "باك تو ذَ تريهاوس فور وورم بانكيكس أند فِديو غيمز!", ar: "العودة إلى بيت الشجرة لفطائر دافئة وألعاب الفيديو!" },
    ],
  },
  {
    id: "gravity-falls",
    nameAr: "غرافيتي فولز",
    nameEn: "Gravity Falls",
    taglineAr: "أسرار كوخ الغموض ومذكرات الغابة الصنوبرية",
    scene: "pine-shack",
    palette: ["#dcfce7", "#166534", "#052e16"],
    characters: {
      a: { nameEn: "Dipper", nameAr: "ديبر", shirt: "#dc2626", hair: "#451a03", skin: "#f5cfa8", pitch: 1.12, kind: "human", accessory: "hat" },
      b: { nameEn: "Mabel", nameAr: "مايبل", shirt: "#db2777", hair: "#3b2316", skin: "#f6d3b2", pitch: 1.2, kind: "human", accessory: "bow" },
    },
    scenesAr: ["اكتشاف المذكرة الثالثة", "صيف في كوخ الغموض", "آثار أقدام بين الصنوبر", "تصميم سترة جديدة", "الكود السري على الخريطة", "مغامرة البحيرة الهادئة", "صندوق الأدلة المفقود", "رسالة العم الغامض", "الكهف المضيء ليلاً", "نهاية صيف لا يُنسى"],
    scenesEn: ["Finding Journal Three", "Summer at Mystery Shack", "Tracks Among the Pines", "Designing a New Sweater", "Secret Map Code", "Quiet Lake Mystery", "Missing Clue Box", "Grunkle's Hidden Note", "Glowing Forest Cave", "Unforgettable Summer End"],
    openers: [
      { speaker: "a", action: "examine", en: "Check out this mysterious old journal I found deep inside the pine woods!", pron: "تشيك آوت ذِس مِستيريَس أولد جيرنال آي فاوند ديب إنسايد ذَ باين وودز!", ar: "تفقد هذه المذكرة القديمة الغامضة التي وجدتها في أعماق غابة الصنوبر!" },
      { speaker: "b", action: "happy", en: "Wait until you see the sparkly new sweater I knitted for our adventure!", pron: "ويت أنتل يو سي ذَ سباركلي نيو سويتَر آي نِتِد فور آور أدفينتشَر!", ar: "انتظر حتى ترى السترة اللامعة الجديدة التي حكتها لمغامرتنا!" },
      { speaker: "a", action: "point", en: "Every strange symbol in this town tells part of a hidden story.", pron: "إيفري سترينج سِمبُل إن ذِس تاون تيلز بارت أوف أ هِدِن ستوري.", ar: "كل رمز غريب في هذه البلدة يروي جزءاً من قصة مخفية." },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "Twin powers unite! Nothing can stop us when we work together!", pron: "توِن باوَرز يونايت! نَثينغ كان ستوب أس وِن وي ويرك توغيذَر!", ar: "قوة التوأم تتحد! لا شيء يوقفنا عندما نعمل معاً!" },
      { speaker: "a", action: "wave", en: "Let us write this discovery into the journal before dinner!", pron: "لِت أس رايت ذِس دِسكَفَري إنتو ذَ جيرنال بيفور دِنَر!", ar: "دعنا ندوّن هذا الاكتشاف في المذكرة قبل العشاء!" },
    ],
  },
  {
    id: "gumball",
    nameAr: "عالم غامبول",
    nameEn: "The Amazing World of Gumball",
    taglineAr: "مواقف المدرسة والبيت المضحكة في مدينة إلمور",
    scene: "elmore-school",
    palette: ["#cffafe", "#0284c7", "#1e293b"],
    characters: {
      a: { nameEn: "Gumball", nameAr: "غامبول", shirt: "#38bdf8", hair: "#0284c7", skin: "#38bdf8", pitch: 1.15, kind: "cat", accessory: "none" },
      b: { nameEn: "Darwin", nameAr: "داروين", shirt: "#f97316", hair: "#ea580c", skin: "#fb923c", pitch: 1.2, kind: "fish", accessory: "none" },
    },
    scenesAr: ["حافلة مدرسة إلمور", "المشروع المدرسي المتأخر", "خطة استعادة الدفتر", "عطلة نهاية الأسبوع المضحكة", "سباق السوبرماركت", "نصيحة داروين الحكيمة", "إصلاح الحديقة قبل العودة", "فريق الأصدقاء في الساحة", "اختراع اليوم العجيب", "عشاء العائلة السعيد"],
    scenesEn: ["Elmore School Bus", "Late Science Project", "Notebook Rescue Plan", "Funny Weekend Morning", "Supermarket Dash", "Darwin's Wise Advice", "Fixing the Yard in Time", "Courtyard Friends Team", "Wacky Invention Day", "Happy Family Dinner"],
    openers: [
      { speaker: "a", action: "talk", en: "Okay Darwin, we have ten minutes to finish our science project!", pron: "أوكاي داروين، وي هاف تِن مِينِتس تو فِنِش آور سايَنس بروجِكت!", ar: "حسناً داروين، لدينا عشر دقائق لإنهاء مشروع العلوم!" },
      { speaker: "b", action: "happy", en: "Do not panic! If we stay calm and cooperate, we can finish in time!", pron: "دو نوت بانِك! إف وي ستاي كالم أند كوأوبَريت، وي كان فِنِش إن تايم!", ar: "لا تقلق! إذا بقينا هادئين وتعاونّا، يمكننا إنهاؤه في الوقت المناسب!" },
      { speaker: "a", action: "point", en: "Wait, why is the school bus driving down the wrong street?", pron: "ويت، واي إز ذَ سكول بَس درايفينغ داون ذَ رونغ ستريت؟", ar: "لحظة، لماذا تسير الحافلة المدرسية في الشارع الخطأ؟" },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "See? Honesty and teamwork always save the day in Elmore!", pron: "سي؟ أونِستي أند تيمويرك أولويز سيف ذَ داي إن إلمور!", ar: "أرأيت؟ الصدق والعمل الجماعي ينقذان الموقف دائماً في إلمور!" },
      { speaker: "a", action: "wave", en: "Best brothers ever! Ready for a bowl of cereal now?", pron: "بيست برَذَرز إيفَر! ريدي فور أ بول أوف سيريال ناو؟", ar: "أفضل أخوين على الإطلاق! هل أنت مستعد لطبق من الحبوب الآن؟" },
    ],
  },
  {
    id: "ben-10",
    nameAr: "بن تن",
    nameEn: "Ben 10",
    taglineAr: "مغامرة الساعة الفضائية وحماية الأرض",
    scene: "desert-highway",
    palette: ["#dcfce7", "#22c55e", "#052e16"],
    characters: {
      a: { nameEn: "Ben", nameAr: "بن", shirt: "#16a34a", hair: "#451a03", skin: "#f5cfa8", pitch: 1.08, kind: "hero", accessory: "none" },
      b: { nameEn: "Gwen", nameAr: "غوين", shirt: "#0284c7", hair: "#ea580c", skin: "#f6d3b2", pitch: 1.15, kind: "human", accessory: "none" },
    },
    scenesAr: ["اكتشاف ساعة الأومنيتريكس", "رحلة الصيف في المقطورة", "تدريب البطل في الصحراء", "حماية المدينة المضيئة", "خطة غوين الذكية", "إيقاف الروبوت العملاق", "الطاقة الخضراء المتوهجة", "شراكة الأبطال", "لغز المختبر الفضائي", "وقت البطل في النهاية"],
    scenesEn: ["Finding the Watch", "Summer Road Trip RV", "Desert Hero Training", "Protecting the Bright City", "Gwen's Smart Plan", "Stopping the Giant Robot", "Glowing Green Energy", "Teamwork of Heroes", "Space Lab Mystery", "It Is Hero Time"],
    openers: [
      { speaker: "a", action: "point", en: "It is hero time! Look at the green light glowing on my wrist watch!", pron: "إت إز هيرو تايم! لُك أت ذَ غرين لايت غلوينغ أون ماي رِست واتش!", ar: "إنه وقت البطل! انظر إلى الضوء الأخضر المتوهج على ساعتي!" },
      { speaker: "b", action: "talk", en: "Use your head before jumping in, Ben! Power needs smart strategy!", pron: "يوز يور هيد بيفور جَمبينغ إن، بن! باوَر نيدز سمارت ستراتِجي!", ar: "استخدم عقلك قبل الاندفاع يا بن! القوة تحتاج إلى خطة ذكية!" },
      { speaker: "a", action: "happy", en: "Let us protect the town and keep everyone safe today!", pron: "لِت أس بروتِكت ذَ تاون أند كيب إيفريوَن سيف توداي!", ar: "لنحمِ البلدة ونحافظ على سلامة الجميع اليوم!" },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "Great teamwork! Grandpa Max will be proud of how we handled that.", pron: "غريت تيمويرك! غراندبا ماكس وِل بي براود أوف هاو وي هاندِلد ذات.", ar: "عمل جماعي رائع! سيكون الجد ماكس فخوراً بطريقة تعاملنا مع الأمر." },
      { speaker: "a", action: "wave", en: "Back to the road trip! Where are we heading next?", pron: "باك تو ذَ رود ترِب! وير آر وي هيدينغ نِكست؟", ar: "العودة إلى رحلة الطريق! إلى أين نتجه بعد ذلك؟" },
    ],
  },
  {
    id: "pokemon",
    nameAr: "بوكيمون",
    nameEn: "Pokémon",
    taglineAr: "رحلة التدريب والصداقة بين المدرب وبيكاتشو",
    scene: "pokemon-arena",
    palette: ["#fef08a", "#eab308", "#713f12"],
    characters: {
      a: { nameEn: "Ash", nameAr: "آش", shirt: "#2563eb", hair: "#0f172a", skin: "#f3cba6", pitch: 1.08, kind: "human", accessory: "hat" },
      b: { nameEn: "Pikachu", nameAr: "بيكاتشو", shirt: "#facc15", hair: "#eab308", skin: "#fde047", pitch: 1.32, kind: "rabbit", accessory: "none" },
    },
    scenesAr: ["انطلاق الرحلة من بلدة باليت", "بطولة الساحة الودية", "التدريب على سرعة البرق", "كسب الوسام الذهبي", "الاستراحة في مركز الرعاية", "صداقة لا تنكسر", "تحدي الجبل الصخري", "تعلم حركات جديدة", "قوة الثقة المتبادلة", "حلم البطولة الكبرى"],
    scenesEn: ["Journey from Pallet Town", "Friendly Stadium Match", "Training Lightning Speed", "Earning the Golden Badge", "Rest at the Care Center", "Unbreakable Friendship", "Rocky Mountain Trial", "Learning New Moves", "Power of Mutual Trust", "Dream of the League Cup"],
    openers: [
      { speaker: "a", action: "point", en: "I choose you, Pikachu! Let us give our very best in this friendly match!", pron: "آي تشوز يو، بيكاتشو! لِت أس غِف آور فيري بيست إن ذِس فريندلي ماتش!", ar: "أختارك يا بيكاتشو! لنبذل قصارى جهدنا في هذه المباراة الودية!" },
      { speaker: "b", action: "happy", en: "Pika-pi! Ready to sprint faster than a bright bolt of lightning!", pron: "بيكا-بي! ريدي تو سبرِنت فاستَر ذان أ برايت بولت أوف لايتنينغ!", ar: "بيكا-بي! مستعد للانطلاق أسرع من وميض برق ساطع!" },
      { speaker: "a", action: "talk", en: "Winning is great, but caring for your partner always comes first.", pron: "وِنينغ إز غريت، بَت كيرينغ فور يور بارتنَر أولويز كَمز فِيرست.", ar: "الفوز رائع، لكن الاهتمام بشريكك يأتي دائماً في المقام الأول." },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "We earned another badge together! Thank you, my best buddy!", pron: "وي إيرند أنَذَر بادج توغيذَر! ثانك يو، ماي بيست بَدي!", ar: "لقد كسبنا وساماً آخر معاً! شكراً يا أعز صديق!" },
      { speaker: "b", action: "wave", en: "Pikachu! Onto the next town for new adventures and friends!", pron: "بيكاتشو! أونتو ذَ نِكست تاون فور نيو أدفينتشَرز أند فريندز!", ar: "بيكاتشو! إلى البلدة التالية لمغامرات وأصدقاء جدد!" },
    ],
  },
  {
    id: "peppa-pig",
    nameAr: "بيبا بيغ",
    nameEn: "Peppa Pig",
    taglineAr: "مفردات يومية سهلة وبسيطة للعائلة والأصدقاء",
    scene: "muddy-hill",
    palette: ["#fce7f3", "#f472b6", "#831843"],
    characters: {
      a: { nameEn: "Peppa", nameAr: "بيبا", shirt: "#ef4444", hair: "#f472b6", skin: "#fbcfe8", pitch: 1.24, kind: "pig", accessory: "none" },
      b: { nameEn: "George", nameAr: "جورج", shirt: "#2563eb", hair: "#f472b6", skin: "#fbcfe8", pitch: 1.28, kind: "pig", accessory: "none" },
    },
    scenesAr: ["القفز في برك المطر", "البيت فوق التلة الخضراء", "رحلة الحافلة المدرسية", "نزهة الجد في الحديقة", "لعبة الديناصور المفضلة", "خبز الكعك في المطبخ", "زيارة شاطئ البحر", "ركوب الدراجات في المساء", "مطر الصيف المنعش", "قصة قبل النوم"],
    scenesEn: ["Jumping in Muddy Puddles", "House on the Green Hill", "School Bus Ride", "Grandpa's Garden Picnic", "Favorite Dinosaur Toy", "Baking Cakes in Kitchen", "Trip to the Sunny Beach", "Evening Bike Ride", "Fresh Summer Rain", "Bedtime Story Time"],
    openers: [
      { speaker: "a", action: "happy", en: "Look, it stopped raining! Let us put on our yellow boots and jump outside!", pron: "لُك، إت ستوبت رينينغ! لِت أس بُت أون آور يلو بوتس أند جَمب آوتسايد!", ar: "انظر، توقف المطر! هيا نرتدي أحذيتنا الصفراء ونقفز في الخارج!" },
      { speaker: "b", action: "wave", en: "Dinosaur! Look at my green toy dinosaur on the green grass!", pron: "داينوسور! لُك أت ماي غرين توي داينوسور أون ذَ غرين غراس!", ar: "ديناصور! انظري إلى لعبتي الديناصور الأخضر على العشب الأخضر!" },
      { speaker: "a", action: "talk", en: "Mommy says we should always wash our hands before eating lunch.", pron: "مامي سيز وي شُد أولويز واش آور هاندز بيفور إيتينغ لَنتش.", ar: "تقول أمي إنه يجب علينا غسل أيدينا دائماً قبل تناول الغداء." },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "What a lovely sunny afternoon with the whole family!", pron: "وات أ لَفلي صَني آفتَرنون وِذ ذَ هول فامِلي!", ar: "يا له من عصر مشمس جميل مع العائلة كلها!" },
      { speaker: "b", action: "wave", en: "Time to go home and read a colorful bedtime storybook!", pron: "تايم تو غو هوم أند ريد أ كَلَرفُل بِدتايم ستوريبوك!", ar: "حان وقت العودة إلى المنزل وقراءة كتاب قصص ملون قبل النوم!" },
    ],
  },
  {
    id: "dragon",
    nameAr: "كيف تروض تنينك",
    nameEn: "How to Train Your Dragon",
    taglineAr: "التحليق فوق السحب وثقة الصداقة بين حازوقة وأبو سن",
    scene: "dragon-cliffs",
    palette: ["#cbd5e1", "#0f766e", "#042f2e"],
    characters: {
      a: { nameEn: "Hiccup", nameAr: "حازوقة", shirt: "#78350f", hair: "#9a3412", skin: "#f3cba6", pitch: 1.0, kind: "human", accessory: "none" },
      b: { nameEn: "Toothless", nameAr: "أبو سن", shirt: "#0f172a", hair: "#1e293b", skin: "#1e293b", pitch: 0.85, kind: "dragon", accessory: "none" },
    },
    scenesAr: ["أول لقاء في الغابة", "اختبار الثقة باللمس", "أول رحلة طيران فوق البحر", "جزيرة بيرك الصخرية", "الرسوم في دفتر التنانين", "التحليق بين السحب الذهبية", "حماية الجزيرة بالسلام", "صناعة الجناح الجديد", "المناورة الهوائية المذهلة", "موطن التنانين السري"],
    scenesEn: ["First Forest Encounter", "Test of Gentle Trust", "First Flight Over the Sea", "Rocky Cliffs of Berk", "Dragon Sketch Notebook", "Soaring Through Golden Clouds", "Protecting Berk in Peace", "Crafting the New Tail Fin", "Amazing Sky Maneuver", "Hidden Dragon Sanctuary"],
    openers: [
      { speaker: "a", action: "talk", en: "Easy now, buddy. I am not going to hurt you; look, I brought fish.", pron: "إيزي ناو، بَدي. آي آم نوت غوينغ تو هيرت يو؛ لُك، آي بروت فِش.", ar: "اهدأ يا صديقي. لن أؤذيك؛ انظر، لقد أحضرت سمكاً." },
      { speaker: "b", action: "happy", en: "Spread the wings wide and ride the ocean breeze high above the cliffs!", pron: "سبريد ذَ وِينغز وايد أند رايد ذَ أوشَن بريز هاي أبَف ذَ كلِفس!", ar: "افرد الجناحين عالياً وحلّق مع نسيم المحيط فوق المنحدرات!" },
      { speaker: "a", action: "point", en: "Together we can fly anywhere the northern wind carries us!", pron: "توغيذَر وي كان فلاي إنيوير ذَ نورذَرن وِند كاريز أس!", ar: "معاً نستطيع الطيران إلى أي مكان تحملنا إليه رياح الشمال!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Trust turned fear into the greatest friendship in the sky.", pron: "ترَست تيرند فير إنتو ذَ غريتِست فريندشِب إن ذَ سكاي.", ar: "الثقة حوّلت الخوف إلى أعظم صداقة في السماء." },
      { speaker: "b", action: "wave", en: "Smooth landing! Ready for another sunrise flight tomorrow?", pron: "سموذ لاندينغ! ريدي فور أنَذَر صَنرايز فلايت تومورو؟", ar: "هبوط سلس! هل أنت مستعد لرحلة شروق أخرى غداً؟" },
    ],
  },
  {
    id: "incredibles",
    nameAr: "الخارقون",
    nameEn: "The Incredibles",
    taglineAr: "عائلة الأبطال الخارقين والتوازن بين الحياة والبطولة",
    scene: "hero-rooftop",
    palette: ["#fee2e2", "#dc2626", "#1e1b4b"],
    characters: {
      a: { nameEn: "Mr. Incredible", nameAr: "السيد خارق", shirt: "#dc2626", hair: "#facc15", skin: "#f3cba6", pitch: 0.85, kind: "hero", accessory: "cape" },
      b: { nameEn: "Elastigirl", nameAr: "المرأة المطاطية", shirt: "#b91c1c", hair: "#78350f", skin: "#f5cfa8", pitch: 1.12, kind: "hero", accessory: "none" },
    },
    scenesAr: ["البدلة الحمراء الجديدة", "مهمة فوق أسطح المدينة", "عشاء العائلة الخارقة", "تدريب السرعة الخارقة", "إنقاذ القطار المعلق", "غرفة تصميم الأزياء", "العمل كفريق عائلي", "الإشارة الضوئية في السماء", "مساعدة الجيران في الحي", "يوم راحة الأبطال"],
    scenesEn: ["The New Red Suit", "Rooftop City Patrol", "Super Family Dinner", "Super Speed Practice", "Monorail Rescue Mission", "Edna's Suit Studio", "Working as a Family Team", "Sky Beacon Signal", "Helping the Neighborhood", "Heroes' Day Off"],
    openers: [
      { speaker: "a", action: "point", en: "Wait! Everyone stay together—our family is strongest as a team!", pron: "ويت! إيفريوَن ستاي توغيذَر—آور فامِلي إز سترونغِست أز أ تيم!", ar: "انتظروا! ليبقَ الجميع معاً—عائلتنا أقوى عندما تكون فريقاً!" },
      { speaker: "b", action: "talk", en: "Remember: no capes! Safety and smart teamwork always win.", pron: "ريميمبَر: نو كيبس! سيفتي أند سمارت تيمويرك أولويز وِن.", ar: "تذكر: بلا أردية! السلامة والعمل الجماعي الذكي يفوزان دائماً." },
      { speaker: "a", action: "happy", en: "No matter how tough the mission gets, we never give up on each other.", pron: "نو ماتَر هاو تَف ذَ مِشَن غِتس، وي نيفَر غِف أب أون إيتش أذَر.", ar: "مهما كانت المهمة صعبة، لا نتخلى عن بعضنا أبداً." },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "Incredible work tonight! Now let us head home before dessert melts.", pron: "إنكريدِبُل ويرك تونايت! ناو لِت أس هيد هوم بيفور دِزيرت مِلتس.", ar: "عمل مذهل الليلة! الآن لنعد إلى المنزل قبل أن تذوب الحلوى." },
      { speaker: "a", action: "wave", en: "See you at breakfast, heroes! Great job today!", pron: "سي يو أت بريكفَست، هيروز! غريت جوب توداي!", ar: "أراكم على الإفطار أيها الأبطال! عمل رائع اليوم!" },
    ],
  },
  {
    id: "monsters-inc",
    nameAr: "شركة المرعبين المحدودة",
    nameEn: "Monsters, Inc.",
    taglineAr: "قوة الضحك والبهجة بين سوليفان ومايك",
    scene: "scare-floor",
    palette: ["#cffafe", "#0284c7", "#1e1b4b"],
    characters: {
      a: { nameEn: "Sulley", nameAr: "شلبى سلوفان", shirt: "#0ea5e9", hair: "#a855f7", skin: "#38bdf8", pitch: 0.84, kind: "bear", accessory: "none" },
      b: { nameEn: "Mike", nameAr: "مارد وشوشني", shirt: "#22c55e", hair: "#16a34a", skin: "#84cc16", pitch: 1.18, kind: "minion", accessory: "none" },
    },
    scenesAr: ["قاعة الأبواب الملونة", "اكتشاف طاقة الضحك", "الصباح في شركة مونستروبوليس", "تحضير القهوة الصباحية", "الطفلة الصغيرة بو", "مطاردة الأبواب المعلقة", "أفضل عرض كوميدي", "تحطيم الرقم القياسي بالضحك", "بطاقة الموظف المثالي", "وداعاً يا صديقتي الصغيرة"],
    scenesEn: ["Hall of Colorful Doors", "Discovering Laugh Power", "Monstropolis Morning", "Morning Coffee Prep", "Little Boo's Visit", "Hanging Doors Chase", "Best Comedy Routine", "Breaking the Laugh Record", "Top Employee Badge", "Sweet Goodbye at the Door"],
    openers: [
      { speaker: "b", action: "happy", en: "Good morning Monstropolis! Laughter creates ten times more energy!", pron: "غود مورنِنغ مونستروبولِس! لافتَر كرييتس تِن تايمز مور إنَرجي!", ar: "صباح الخير مونستروبوليس! الضحك يولّد طاقة أكثر بعشر مرات!" },
      { speaker: "a", action: "talk", en: "Put that smiling face on, Mike! It is time to make kids laugh!", pron: "بُت ذات سمايلينغ فيس أون، مايك! إت إز تايم تو ميك كِدز لاف!", ar: "ارسم تلك الابتسامة يا مايك! حان الوقت لإضحاك الأطفال!" },
      { speaker: "b", action: "point", en: "Look at the bright red energy meter climbing all the way to the top!", pron: "لُك أت ذَ برايت ريد إنَرجي ميتَر كلايمبينغ أول ذَ واي تو ذَ توب!", ar: "انظر إلى عداد الطاقة الأحمر الساطع يرتفع حتى القمة!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "One genuine laugh brightens up the entire city.", pron: "وَن جِنيوِن لاف برايتِنز أب ذَ إنتاير سِتي.", ar: "ضحكة صادقة واحدة تضيء المدينة بأكملها." },
      { speaker: "b", action: "wave", en: "I am on the magazine cover! Wait, the logo covered my face again!", pron: "آي آم أون ذَ ماغازين كَفَر! ويت، ذَ لوغو كَفَرد ماي فيس أغين!", ar: "أنا على غلاف المجلة! انتظر، الشعار غطى وجهي مجدداً!" },
    ],
  },
  {
    id: "walle",
    nameAr: "وول-إي",
    nameEn: "WALL-E",
    taglineAr: "أمل النبتة الخضراء في الفضاء وحب الكوكب",
    scene: "starship",
    palette: ["#fef3c7", "#0284c7", "#0f172a"],
    characters: {
      a: { nameEn: "WALL-E", nameAr: "وول-إي", shirt: "#eab308", hair: "#78716c", skin: "#facc15", pitch: 1.05, kind: "robot", accessory: "none" },
      b: { nameEn: "EVE", nameAr: "إيفا", shirt: "#f8fafc", hair: "#e2e8f0", skin: "#ffffff", pitch: 1.24, kind: "robot", accessory: "visor" },
    },
    scenesAr: ["تنظيف الكوكب الهادئ", "اكتشاف النبتة الخضراء", "وصول المركبة البيضاء إيفا", "المظلة والأضواء الملونة", "الرقص بين النجوم", "جولة على سفينة أكسيوم", "حديقة القائد الجديدة", "حماية الأمل الأخضر", "العودة لزراعة الأرض", "بداية حياة خضراء جديدة"],
    scenesEn: ["Cleaning the Quiet Planet", "Finding the Green Plant", "Arrival of White Probe EVE", "Umbrella and Fairy Lights", "Dancing Among the Stars", "Tour of the Axiom Ship", "Captain's New Garden", "Protecting Green Hope", "Returning to Plant Earth", "A New Green Beginning"],
    openers: [
      { speaker: "a", action: "point", en: "Look closely inside this old boot—a tiny green plant is growing!", pron: "لُك كلوسلي إنسايد ذِس أولد بوت—أ تايني غرين بلانت إز غروينغ!", ar: "انظر عن قرب داخل هذا الحذاء القديم—نبتة خضراء صغيرة تنمو!" },
      { speaker: "b", action: "happy", en: "Directive confirmed! Life has returned to planet Earth!", pron: "ديرِكتِف كونفيرمد! لايف هاز ريتيرند تو بلانِت إيرث!", ar: "تم تأكيد التوجيه! لقد عادت الحياة إلى كوكب الأرض!" },
      { speaker: "a", action: "wave", en: "Taking care of our small planet starts with one simple seed.", pron: "تيكينغ كير أوف آور سمول بلانِت ستارتس وِذ وَن سِمبُل سيد.", ar: "العناية بكوكبنا الصغير تبدأ ببذرة بسيطة واحدة." },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "Look at the bright green trees growing across the valley!", pron: "لُك أت ذَ برايت غرين تريز غروينغ أكروس ذَ فالي!", ar: "انظر إلى الأشجار الخضراء الزاهية تنمو عبر الوادي!" },
      { speaker: "a", action: "wave", en: "Home sweet home! Let us plant another garden tomorrow!", pron: "هوم سويت هوم! لِت أس بلانت أنَذَر غاردِن تومورو!", ar: "يا له من بيت دافئ! لنزرع حديقة أخرى غداً!" },
    ],
  },
  {
    id: "tangled",
    nameAr: "رابونزل",
    nameEn: "Tangled",
    taglineAr: "الفوانيس الطائرة وشجاعة تحقيق الأحلام",
    scene: "lantern-tower",
    palette: ["#fae8ff", "#a855f7", "#3b0764"],
    characters: {
      a: { nameEn: "Rapunzel", nameAr: "رابونزل", shirt: "#9333ea", hair: "#facc15", skin: "#f6d3b2", pitch: 1.16, kind: "princess", accessory: "crown" },
      b: { nameEn: "Flynn", nameAr: "فلين", shirt: "#0369a1", hair: "#451a03", skin: "#efc29c", pitch: 0.94, kind: "human", accessory: "none" },
    },
    scenesAr: ["الرسم على جدران البرج", "النزول إلى العشب للمرة الأولى", "مصباح الأمل الطائر", "رقصة الساحة الملكية", "القارب فوق البحيرة المضيئة", "مكتبة القرية الصغيرة", "البحث عن حلم جديد", "بائعو الفطائر في السوق", "شمس المملكة الذهبية", "بداية حياة حرة سعيدة"],
    scenesEn: ["Painting the Tower Walls", "Stepping on Grass First Time", "Floating Lanterns Night", "Royal Square Dance", "Boat on the Glowing Lake", "Little Village Library", "Finding a New Dream", "Market Bakery Stalls", "Golden Kingdom Sun", "Happy New Beginning"],
    openers: [
      { speaker: "a", action: "happy", en: "Look at those thousands of floating lanterns rising into the night sky!", pron: "لُك أت ذوز ثاوزَندز أوف فلوتينغ لانتَرنز رايزينغ إنتو ذَ نايت سكاي!", ar: "انظر إلى آلاف الفوانيس الطائرة تصعد نحو سماء الليل!" },
      { speaker: "b", action: "talk", en: "And the best part is, once you reach one dream, you find a new one!", pron: "أند ذَ بيست بارت إز، وَنس يو ريتش وَن دريم، يو فايند أ نيو وَن!", ar: "وأفضل ما في الأمر، ما إن تحقق حلماً حتى تجد حلماً جديداً!" },
      { speaker: "a", action: "wave", en: "Today I am stepping outside to see the real world for myself!", pron: "توداي آي آم ستيبينغ آوتسايد تو سي ذَ ريل ويرلد فور مايسِلف!", ar: "اليوم أخطو إلى الخارج لأرى العالم الحقيقي بنفسي!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Best day ever! Every step outside was worth the courage.", pron: "بيست داي إيفَر! إيفري ستِب آوتسايد ووز ويرث ذَ كَرِج.", ar: "أفضل يوم على الإطلاق! كل خطوة في الخارج استحقت الشجاعة." },
      { speaker: "b", action: "wave", en: "Now let us grab some fresh pastries from the village bakery!", pron: "ناو لِت أس غراب سَم فريش بيستريز فروم ذَ فِلِج بيكَري!", ar: "والآن لنأخذ بعض المعجنات الطازجة من مخبز القرية!" },
    ],
  },
  {
    id: "hercules",
    nameAr: "هرقل",
    nameEn: "Hercules",
    taglineAr: "رحلة البطل الحقيقي: القوة الحقيقية في القلب",
    scene: "olympus",
    palette: ["#fef3c7", "#ca8a04", "#451a03"],
    characters: {
      a: { nameEn: "Hercules", nameAr: "هرقل", shirt: "#b45309", hair: "#ea580c", skin: "#f1c7a1", pitch: 0.94, kind: "hero", accessory: "cape" },
      b: { nameEn: "Phil", nameAr: "فيل", shirt: "#78350f", hair: "#451a03", skin: "#d9a074", pitch: 0.88, kind: "human", accessory: "none" },
    },
    scenesAr: ["جزيرة التدريب الصباحي", "دروس المدرب فيل", "السوق اليوناني القديم", "رحلة الحصان المجنح بيغاسوس", "معنى البطل الحقيقي", "عبور الساحة الذهبية", "مساعدة أهالي المدينة", "اختبار القوة والحكمة", "أعمدة جبل أوليمبوس", "النجوم ترسم اسم البطل"],
    scenesEn: ["Morning Training Island", "Coach Phil's Rules", "Ancient Marketplace", "Flight with Pegasus", "Meaning of a True Hero", "Crossing the Golden Arena", "Helping the Citizens", "Test of Strength and Wisdom", "Pillars of Mount Olympus", "Stars Draw the Hero's Name"],
    openers: [
      { speaker: "b", action: "point", en: "Listen up, kid! A true hero is measured by the size of his heart!", pron: "لِسِن أب، كِد! أ ترو هيرو إز ميجَرد باي ذَ سايز أوف هِز هارت!", ar: "استمع جيداً يا فتى! البطل الحقيقي يُقاس بحجم قلبه!" },
      { speaker: "a", action: "happy", en: "I will train every morning until I can go the distance!", pron: "آي وِل ترين إيفري مورنِنغ أنتل آي كان غو ذَ دِستَنس!", ar: "سأتدرب كل صباح حتى أتمكن من قطع المسافة كاملة!" },
      { speaker: "b", action: "talk", en: "Rule number one: keep your eyes focused and stay humble!", pron: "رول نَمبَر وَن: كيب يور آيز فوكَست أند ستاي هَمبُل!", ar: "القاعدة رقم واحد: أبقِ عينيك مركزتين وابقَ متواضعاً!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Helping others is the greatest victory any hero can achieve.", pron: "هيلبينغ أذَرز إز ذَ غريتِست فِكتَري إني هيرو كان أتشيف.", ar: "مساعدة الآخرين هي أعظم نصر يمكن لأي بطل تحقيقه." },
      { speaker: "b", action: "wave", en: "Now that is my boy! Look at the crowd cheering in the plaza!", pron: "ناو ذات إز ماي بوي! لُك أت ذَ كراود تشيرينغ إن ذَ بلازا!", ar: "هذا هو فتاي! انظر إلى الحشود تهتف في الساحة!" },
    ],
  },
  {
    id: "mulan",
    nameAr: "مولان",
    nameEn: "Mulan",
    taglineAr: "أزهار الكرز والشرف والشجاعة في الجبال",
    scene: "blossom-camp",
    palette: ["#fce7f3", "#be123c", "#4c0519"],
    characters: {
      a: { nameEn: "Mulan", nameAr: "مولان", shirt: "#15803d", hair: "#0f172a", skin: "#f5cfa8", pitch: 1.13, kind: "human", accessory: "none" },
      b: { nameEn: "Mushu", nameAr: "موشو", shirt: "#dc2626", hair: "#facc15", skin: "#ef4444", pitch: 1.18, kind: "dragon", accessory: "none" },
    },
    scenesAr: ["تحت شجرة أزهار الكرز", "تحدي تسلق العمود العالي", "رسالة الشرف للعائلة", "معسكر الجبال الثلجية", "الذكاء قبل القوة", "حماية القصر الإمبراطوري", "تنين الحظ الصغير موشو", "ضوء الفجر فوق الوادي", "الإبداع في حل الأزمة", "العودة بالفخر للبيت"],
    scenesEn: ["Under the Blossom Tree", "Climbing the Tall Pole", "Family Honor Letter", "Snowy Mountain Camp", "Wisdom Over Strength", "Guarding the Imperial Palace", "Little Dragon Mushu", "Dawn Light Over the Valley", "Clever Problem Solving", "Proud Return Home"],
    openers: [
      { speaker: "a", action: "think", en: "The flower that blooms in adversity is the rarest and most beautiful of all.", pron: "ذَ فلاوَر ذات بلومز إن أدفيرسِتي إز ذَ ريرِست أند موست بيوتِفُل أوف أول.", ar: "الزهرة التي تتفتح في الشدائد هي الأندر والأجمل على الإطلاق." },
      { speaker: "b", action: "happy", en: "Wait for me! I am your tiny guardian dragon and best advisor!", pron: "ويت فور مي! آي آم يور تايني غارديان دراغون أند بيست أدفايزَر!", ar: "انتظريني! أنا تنينك الحارس الصغير وأفضل مستشار!" },
      { speaker: "a", action: "point", en: "Watch how using clever strategy solves what brute force cannot!", pron: "واتش هاو يوزينغ كليفَر ستراتِجي سولفز وات بروت فورس كانوت!", ar: "شاهد كيف تحل الخطة الذكية ما لا تستطيع القوة الغاشمة حله!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Being true to yourself brings the deepest pride to your family.", pron: "بينغ ترو تو يورسِلف برينغز ذَ ديبِست برايد تو يور فامِلي.", ar: "الوفاء لنفسك يجلب أعمق فخر لعائلتك." },
      { speaker: "b", action: "wave", en: "Did you see that? Even the blossoms are dancing in the wind!", pron: "دِد يو سي ذات؟ إيفِن ذَ بلوسومز آر دانسينغ إن ذَ وِند!", ar: "هل رأيت ذلك؟ حتى الأزهار ترقص في النسيم!" },
    ],
  },
  {
    id: "tarzan",
    nameAr: "طرزان",
    nameEn: "Tarzan",
    taglineAr: "مغامرات الغابة الخضراء واحترام الطبيعة",
    scene: "jungle-falls",
    palette: ["#dcfce7", "#15803d", "#052e16"],
    characters: {
      a: { nameEn: "Tarzan", nameAr: "طرزان", shirt: "#78350f", hair: "#451a03", skin: "#e5b288", pitch: 0.94, kind: "human", accessory: "none" },
      b: { nameEn: "Jane", nameAr: "جين", shirt: "#eab308", hair: "#451a03", skin: "#f6d3b2", pitch: 1.15, kind: "human", accessory: "hat" },
    },
    scenesAr: ["التأرجح بين أغصان الغابة", "دفتر رسوم الحيوانات", "اللقاء الأول قرب الشلال", "مخيم الباحثين الهادئ", "تعلم كلمات جديدة", "حماية غوريلا الجبل", "قوس قزح فوق الأشجار", "صوت الغابة في الصباح", "احترام كل كائن حي", "عالم واحد يجمعنا"],
    scenesEn: ["Swinging Through Canopy", "Wildlife Sketchbook", "First Meeting by the Falls", "Quiet Explorer Camp", "Learning New Words", "Protecting Mountain Gorillas", "Rainbow Over the Trees", "Morning Jungle Sounds", "Respecting Every Creature", "Two Worlds, One Family"],
    openers: [
      { speaker: "b", action: "happy", en: "Look at my sketchbook! Every tree and bird in this forest is amazing!", pron: "لُك أت ماي سكِتشبوك! إيفري تري أند بيرد إن ذِس فورِست إز أميزينغ!", ar: "انظر إلى دفتر رسومي! كل شجرة وطائر في هذه الغابة مدهش!" },
      { speaker: "a", action: "point", en: "Listen closely to the river and the wind; the jungle speaks to us!", pron: "لِسِن كلوسلي تو ذَ رِفَر أند ذَ وِند؛ ذَ جَنغِل سبيكس تو أس!", ar: "استمع جيداً إلى النهر والرياح؛ فالغابة تتحدث إلينا!" },
      { speaker: "b", action: "talk", en: "Can you teach me the name of that tall tree beside the waterfall?", pron: "كان يو تيتش مي ذَ نيم أوف ذات تول تري بيسايد ذَ ووتَرفول؟", ar: "هل يمكنك تعليمي اسم تلك الشجرة الطويلة بجانب الشلال؟" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Two different worlds can always live together in harmony and care.", pron: "تو دِفرَنت ويرلدز كان أولويز لِف توغيذَر إن هارموني أند كير.", ar: "عالمين مختلفين يمكنهما دائماً العيش معاً في تناغم واهتمام." },
      { speaker: "b", action: "wave", en: "Thank you for showing me the hidden beauty of the rainforest!", pron: "ثانك يو فور شوينغ مي ذَ هِدِن بيوتي أوف ذَ رينفورِست!", ar: "شكراً لإظهارك لي الجمال الخفي للغابة المطيرة!" },
    ],
  },
  {
    id: "dora",
    nameAr: "دورا المستكشفة",
    nameEn: "Dora the Explorer",
    taglineAr: "تعلّم الاتجاهات والكلمات الأساسية في كل مغامرة",
    scene: "map-trail",
    palette: ["#fef08a", "#16a34a", "#14532d"],
    characters: {
      a: { nameEn: "Dora", nameAr: "دورا", shirt: "#ec4899", hair: "#451a03", skin: "#e5b288", pitch: 1.2, kind: "human", accessory: "none" },
      b: { nameEn: "Boots", nameAr: "موزو", shirt: "#ef4444", hair: "#3b82f6", skin: "#93c5fd", pitch: 1.26, kind: "bear", accessory: "none" },
    },
    scenesAr: ["قراءة خريطة الطريق", "عبور الجسر المتأرجح", "تلة الفراشات الملونة", "حقيبة الظهر المفيدة", "العد من واحد إلى عشرة", "البحث عن النجم الذهبي", "حديقة القصر العالية", "استراحة العصير البارد", "الوصول إلى الوجهة", "أغنية: لقد فعلناها!"],
    scenesEn: ["Reading the Trail Map", "Crossing the Swinging Bridge", "Butterfly Hill", "Helpful Backpack", "Counting One to Ten", "Finding the Golden Star", "Tall Palace Garden", "Cool Juice Break", "Reaching the Destination", "We Did It Song!"],
    openers: [
      { speaker: "a", action: "wave", en: "Hi! I am Dora, and this is Boots! Will you help us read the map?", pron: "هاي! آي آم دورا، أند ذِس إز بوتس! وِل يو هيلب أس ريد ذَ ماب؟", ar: "مرحباً! أنا دورا، وهذا موزو! هل ستساعدنا في قراءة الخريطة؟" },
      { speaker: "b", action: "happy", en: "First we cross the river, then climb the hill, and reach the castle!", pron: "فِيرست وي كروس ذَ رِفَر، ذِن كلايمب ذَ هِل، أند ريتش ذَ كاسِل!", ar: "أولاً نعبر النهر، ثم نصعد التلة، ونصل إلى القلعة!" },
      { speaker: "a", action: "point", en: "Can you check Backpack for a shiny flashlight or a compass?", pron: "كان يو تشيك باكباك فور أ شايني فلاشلايت أور أ كومبَس؟", ar: "هل يمكنك التحقق من حقيبة الظهر بحثاً عن مصباح أو بوصلة؟" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "We did it! We did it! Thank you for helping us all the way!", pron: "وي دِد إت! وي دِد إت! ثانك يو فور هيلبينغ أس أول ذَ واي!", ar: "لقد فعلناها! شكراً لمساعدتك لنا طوال الطريق!" },
      { speaker: "b", action: "wave", en: "Yay! Let us wave goodbye and get ready for the next map!", pron: "ياي! لِت أس ويف غودباي أند غِت ريدي فور ذَ نِكست ماب!", ar: "رائع! لنلوّح مودعين ونستعد للخريطة القادمة!" },
    ],
  },
  {
    id: "detective-conan",
    nameAr: "المحقق كونان",
    nameEn: "Detective Conan",
    taglineAr: "ذكاء الاستنتاج وكشف الحقائق بالأدلة العلمية",
    scene: "detective-express",
    palette: ["#dbeafe", "#1d4ed8", "#0f172a"],
    characters: {
      a: { nameEn: "Conan", nameAr: "كونان", shirt: "#1d4ed8", hair: "#0f172a", skin: "#f5cfa8", pitch: 1.15, kind: "detective", accessory: "glasses" },
      b: { nameEn: "Ran", nameAr: "ران", shirt: "#0f766e", hair: "#1e1b18", skin: "#f6d3b2", pitch: 1.14, kind: "human", accessory: "none" },
    },
    scenesAr: ["لغز القطار السريع", "حقيقة واحدة دائماً", "النظارة اللاسلكية الذكية", "قضية الساعة المفقودة", "رسالة الشيفرة الرقمية", "مكتب التحريات الهادئ", "ترتيب الأدلة الزمنية", "مفاجأة المتحف الذهبي", "الاستنتاج العلمي الدقيق", "إغلاق الملف بنجاح"],
    scenesEn: ["Express Train Mystery", "Always One Truth", "Smart Tracking Glasses", "Missing Watch Case", "Digital Cipher Note", "Quiet Detective Office", "Sorting Timeline Clues", "Golden Museum Surprise", "Scientific Deduction", "Case Closed Successfully"],
    openers: [
      { speaker: "a", action: "examine", en: "There is always only one truth! Let us examine the timeline carefully.", pron: "ذير إز أولويز أونلي وَن تروث! لِت أس إغزامِن ذَ تايملاين كيرفُلي.", ar: "الحقيقة دائماً واحدة فقط! دعنا نفحص التسلسل الزمني بعناية." },
      { speaker: "b", action: "talk", en: "Look at the ticket stub on the floor—it has today's exact time!", pron: "لُك أت ذَ تِكِت ستَب أون ذَ فلور—إت هاز تودايز إغزاكت تايم!", ar: "انظر إلى كعب التذكرة على الأرض—إنه يحمل وقت اليوم الدقيق!" },
      { speaker: "a", action: "point", en: "Every small detail leaves a clue when you observe with calm focus.", pron: "إيفري سمول ديتيل ليفز أ كلو وِن يو أوبزيرف وِذ كالم فوكَس.", ar: "كل تفصيل صغير يترك دليلاً عندما تراقب بتركيز هادئ." },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Case closed! Sharp observation and logic solved the puzzle.", pron: "كيس كلوزد! شارب أوبزيرفيشَن أند لوجِك سولفد ذَ بَزِل.", ar: "أُغلقت القضية! الملاحظة الدقيقة والمنطق حلا اللغز." },
      { speaker: "b", action: "wave", en: "Amazing deduction again! Let us walk home before sunset.", pron: "أميزينغ ديدَكشَن أغين! لِت أس ووك هوم بيفور صَنسِت.", ar: "استنتاج مذهل مجدداً! لنمشِ إلى البيت قبل الغروب." },
    ],
  },
  // 13 more famous cartoon worlds to make 40 iconic worlds × 250 = 10,000 episodes!
  {
    id: "spider-verse",
    nameAr: "سبايدرمان",
    nameEn: "Spider-Man",
    taglineAr: "قفزات الأبطال فوق ناطحات السحاب ومعنى المسؤولية",
    scene: "hero-rooftop",
    palette: ["#fee2e2", "#b91c1c", "#0f172a"],
    characters: {
      a: { nameEn: "Miles", nameAr: "مايلز", shirt: "#1e293b", hair: "#0f172a", skin: "#8d5524", pitch: 1.04, kind: "hero", accessory: "none" },
      b: { nameEn: "Peter", nameAr: "بيتر", shirt: "#dc2626", hair: "#451a03", skin: "#f5cfa8", pitch: 0.94, kind: "hero", accessory: "none" },
    },
    scenesAr: ["قفزة الثقة فوق المدينة", "تدريب خيوط العنكبوت", "أضواء بروكلين الليلية", "الرسوم على الحائط", "مسؤولية القوة العظيمة", "القطار المسرع في النفق", "شراكة الأبطال الجدد", "الاجتماع فوق السطح", "حماية الجسر الكبير", "تحليق غروب الشمس"],
    scenesEn: ["Leap of Faith", "Web-Swinging Practice", "Brooklyn Night Lights", "Street Art Sketch", "Great Responsibility", "Subway Tunnel Rescue", "New Hero Partnership", "Rooftop Briefing", "Guarding the Big Bridge", "Sunset Swing Home"],
    openers: [
      { speaker: "b", action: "talk", en: "Remember: with great power there must also come great responsibility.", pron: "ريميمبَر: وِذ غريت باوَر ذير مَست أولسو كَم غريت رِسبونسِبِلِتي.", ar: "تذكر: مع القوة العظيمة يجب أن تأتي مسؤولية عظيمة أيضاً." },
      { speaker: "a", action: "happy", en: "Anyone can wear the mask—what matters is helping people every day!", pron: "إنيوَن كان وير ذَ ماسك—وات ماتَرز إز هيلبينغ بيبُل إيفري داي!", ar: "الجميع يمكنه ارتداء القناع—ما يهم هو مساعدة الناس كل يوم!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "What a jump! See you swinging over the skyline tomorrow!", pron: "وات أ جَمب! سي يو سوينغينغ أوفَر ذَ سكايلاين تومورو!", ar: "يا لها من قفزة! أراك تحلّق فوق الأفق غداً!" },
    ],
  },
  {
    id: "avatar-airbender",
    nameAr: "أفاتار أسطورة آنغ",
    nameEn: "Avatar: The Last Airbender",
    taglineAr: "حكمة العناصر الأربعة والسلام بين الأمم",
    scene: "bamboo-dojo",
    palette: ["#fef3c7", "#0284c7", "#1e3a8a"],
    characters: {
      a: { nameEn: "Aang", nameAr: "آنغ", shirt: "#f97316", hair: "#fef08a", skin: "#f5cfa8", pitch: 1.14, kind: "human", accessory: "none" },
      b: { nameEn: "Katara", nameAr: "كاتارا", shirt: "#0284c7", hair: "#451a03", skin: "#d9a074", pitch: 1.12, kind: "human", accessory: "none" },
    },
    scenesAr: ["تدريب تسخير الهواء", "درس الماء الهادئ", "رحلة البيسون الطائر أبا", "شاي العم آيرو الحكيم", "بوابة المعبد الجنوبي", "التوازن بين العناصر", "أضواء القمر فوق المحيط", "رسالة السلام للقرية", "اختبار الصبر والهدوء", "إشراقة أمل جديدة"],
    scenesEn: ["Airbending Practice", "Calm Water Lesson", "Flying Bison Journey", "Uncle Iroh's Tea Talk", "Southern Temple Gate", "Balance of Elements", "Moonlight Over Water", "Village Peace Message", "Patience and Calm Test", "New Dawn of Hope"],
    openers: [
      { speaker: "a", action: "happy", en: "Feel the gentle wind around you and move smoothly like a drifting leaf!", pron: "فيل ذَ جِنتِل وِند أراوند يو أند موف سموذلي لايك أ درِفتينغ ليف!", ar: "اشعر بالنسيم اللطيف حولك وتحرك بسلاسة مثل ورقة شجر طافية!" },
      { speaker: "b", action: "talk", en: "Hope is something you give yourself during difficult moments.", pron: "هوب إز صَمثينغ يو غِف يورسِلف ديورينغ دِفِكَلت مومَنتس.", ar: "الأمل هو شيء تمنحه لنفسك في الأوقات الصعبة." },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Yip yip! Let us fly onward and share kindness everywhere!", pron: "يِب يِب! لِت أس فلاي أونوَرد أند شير كايندنِس إيفريوير!", ar: "هيا ننطلق! لنحلق قدماً وننشر اللطف في كل مكان!" },
    ],
  },
  {
    id: "tom-sawyer",
    nameAr: "مغامرات توم سوير",
    nameEn: "Tom Sawyer",
    taglineAr: "مغامرات النهر والطفولة في القرية الكلاسيكية",
    scene: "map-trail",
    palette: ["#fef9c3", "#65a30d", "#365314"],
    characters: {
      a: { nameEn: "Tom", nameAr: "توم سوير", shirt: "#0284c7", hair: "#92400e", skin: "#f5cfa8", pitch: 1.08, kind: "human", accessory: "hat" },
      b: { nameEn: "Huck", nameAr: "هاك", shirt: "#b45309", hair: "#78350f", skin: "#efc29c", pitch: 1.02, kind: "human", accessory: "hat" },
    },
    scenesAr: ["طلاء السياج الخشبي", "القارب على نهر المسيسيبي", "خيمة الجزيرة الصيفية", "البحث عن الكنز القديم", "يوم الصيد في البحيرة", "أغنية الصباح في القرية", "مغامرة الكهف الصخري", "كتاب المدرسة القديم", "ضحكات الساحة الهادئة", "مساء هادئ عند الرصيف"],
    scenesEn: ["Painting the Fence", "River Raft Adventure", "Summer Island Camp", "Old Treasure Map", "Fishing by the Lake", "Village Morning Walk", "Rocky Cave Discovery", "Old Schoolhouse Tale", "Quiet Square Laughter", "Calm Evening at the Pier"],
    openers: [
      { speaker: "a", action: "happy", en: "Look Huck, the river is sparkling bright blue under the summer sun!", pron: "لُك هاك، ذَ رِفَر إز سباركلينغ برايت بلو أندَر ذَ صَمَر صَن!", ar: "انظر يا هاك، النهر يتلألأ باللون الأزرق الساطع تحت شمس الصيف!" },
      { speaker: "b", action: "wave", en: "Let us build a wooden raft and explore the island downstream!", pron: "لِت أس بيلد أ وودِن رافت أند إكسبلور ذَ آيلَند داونستريم!", ar: "لنبني طوفاً خشبياً ونستكشف الجزيرة باتجاه المصب!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Nothing beats a summer adventure with your best friend!", pron: "نَثينغ بيتس أ صَمَر أدفينتشَر وِذ يور بيست فريند!", ar: "لا شيء يضاهي مغامرة صيفية مع أعز صديق!" },
    ],
  },
  {
    id: "alice-wonderland",
    nameAr: "أليس في بلاد العجائب",
    nameEn: "Alice in Wonderland",
    taglineAr: "حفل الشاي الغريب والأسئلة الفضولية في بلاد العجائب",
    scene: "honey-woods",
    palette: ["#e0e7ff", "#7c3aed", "#312e81"],
    characters: {
      a: { nameEn: "Alice", nameAr: "أليس", shirt: "#38bdf8", hair: "#facc15", skin: "#f6d3b2", pitch: 1.18, kind: "princess", accessory: "bow" },
      b: { nameEn: "Rabbit", nameAr: "الأرنب الأبيض", shirt: "#dc2626", hair: "#ffffff", skin: "#f8fafc", pitch: 1.1, kind: "rabbit", accessory: "glasses" },
    },
    scenesAr: ["ملاحقة الأرنب الأبيض", "حفل شاي منتصف النهار", "الحديقة ذات الورود الحمراء", "الباب الصغير والذهبي", "الابتسامة العجيبة في الغابة", "الساعة المتأخرة دائماً", "الأسئلة الذكية الستة", "طاولة الفناجين الملونة", "متاهة الأشجار الخضراء", "الاستيقاظ بابتسامة"],
    scenesEn: ["Following the White Rabbit", "Afternoon Tea Party", "Garden of Red Roses", "The Tiny Golden Door", "Cheshire Smile in Woods", "Always Late Watch", "Six Impossible Things", "Colorful Teacup Table", "Green Hedge Maze", "Waking Up with a Smile"],
    openers: [
      { speaker: "b", action: "point", en: "Oh dear, oh dear! I am going to be late for the royal tea party!", pron: "أو دير، أو دير! آي آم غوينغ تو بي ليت فور ذَ رويال تي بارتي!", ar: "يا إلهي! سأتأخر عن حفل الشاي الملكي!" },
      { speaker: "a", action: "happy", en: "Curiouser and curiouser! Everything here is full of wonderful surprises!", pron: "كيوريَسَر أند كيوريَسَر! إيفريثينغ هير إز فُل أوف وَندَرفُل سَربرايزِز!", ar: "أكثر غرابة وتشويقاً! كل شيء هنا مليء بالمفاجآت الرائعة!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Imagination lets us visit a whole new world every single day!", pron: "إماجينيشَن لِتس أس فِزِت أ هول نيو ويرلد إيفري سينغِل داي!", ar: "الخيال يتيح لنا زيارة عالم جديد تماماً كل يوم!" },
    ],
  },
  {
    id: "peter-pan",
    nameAr: "بيتر بان",
    nameEn: "Peter Pan",
    taglineAr: "التحليق فوق لندن نحو جزيرة الأحلام نيفرلاند",
    scene: "balloon-sky",
    palette: ["#bae6fd", "#0284c7", "#0f172a"],
    characters: {
      a: { nameEn: "Peter Pan", nameAr: "بيتر بان", shirt: "#16a34a", hair: "#b45309", skin: "#f5cfa8", pitch: 1.12, kind: "human", accessory: "hat" },
      b: { nameEn: "Wendy", nameAr: "ويندي", shirt: "#38bdf8", hair: "#78350f", skin: "#f6d3b2", pitch: 1.16, kind: "human", accessory: "bow" },
    },
    scenesAr: ["التحليق فوق ساعة بيغ بن", "النجمة الثانية إلى اليمين", "مخيم الأطفال الضائعين", "غبار الجنيات المضيء", "خليج حوريات البحر", "سفينة الكابتن في الخليج", "قصة ما قبل النوم", "غابة نيفرلاند الساحرة", "العودة عبر النافذة المفتوحة", "تذكر أن تفكر بأفكار سعيدة"],
    scenesEn: ["Flying Over Big Ben", "Second Star to the Right", "Lost Boys Camp", "Glowing Pixie Dust", "Mermaid Lagoon Sunset", "Pirate Ship in the Bay", "Bedtime Story Circle", "Magical Neverland Woods", "Return Through the Window", "Think Happy Thoughts"],
    openers: [
      { speaker: "a", action: "happy", en: "Think of the happiest things—it is the same as having wings!", pron: "ثينك أوف ذَ هابيِست ثينغز—إت إز ذَ سيم أز هافينغ وِينغز!", ar: "فكر في أسعد الأشياء—فهو تماماً مثل امتلاك أجنحة!" },
      { speaker: "b", action: "wave", en: "Second star to the right and straight on until morning!", pron: "سِكَند ستار تو ذَ رايت أند ستريت أون أنتل مورنِنغ!", ar: "النجمة الثانية إلى اليمين ومباشرة حتى الصباح!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Never stop dreaming, and keep your sense of wonder alive!", pron: "نيفَر ستوب دريمينغ، أند كيب يور سِنس أوف وَندَر ألايف!", ar: "لا تتوقف عن الحلم أبداً، وأبقِ شغفك بالدهشة حياً!" },
    ],
  },
  {
    id: "jungle-book",
    nameAr: "كتاب الأدغال",
    nameEn: "The Jungle Book",
    taglineAr: "حكايات ماوكلي والدب بالو في قلب الغابة",
    scene: "jungle-falls",
    palette: ["#d9f99d", "#15803d", "#14532d"],
    characters: {
      a: { nameEn: "Mowgli", nameAr: "ماوكلي", shirt: "#dc2626", hair: "#0f172a", skin: "#d9a074", pitch: 1.14, kind: "human", accessory: "none" },
      b: { nameEn: "Baloo", nameAr: "بالو", shirt: "#64748b", hair: "#475569", skin: "#94a3b8", pitch: 0.85, kind: "bear", accessory: "none" },
    },
    scenesAr: ["أغنية الضروريات البسيطة", "الطوف في النهر الهادئ", "نصائح باغيرا الحكيمة", "قطف الفواكه الاستوائية", "تعلم قوانين الغابة", "السير تحت النجوم", "رقصة الدب المرح", "مأوى الأصدقاء في الليل", "حماية الوادي الأخضر", "صباح الغابة المشرق"],
    scenesEn: ["The Bare Necessities", "Floating on the River", "Bagheera's Wise Advice", "Picking Jungle Fruit", "Laws of the Jungle", "Walking Under the Stars", "Jolly Bear Dance", "Night Shelter with Friends", "Guarding Green Valley", "Bright Jungle Morning"],
    openers: [
      { speaker: "b", action: "happy", en: "Look for the bare necessities—forget about your worries and your strife!", pron: "لُك فور ذَ بير نِسِسِتيز—فورغِت أباوت يور وُريز أند يور سترايف!", ar: "ابحث عن الضروريات البسيطة—انسَ همومك ومتاعبك!" },
      { speaker: "a", action: "wave", en: "Floating down the cool river with a good friend is the best feeling!", pron: "فلوتينغ داون ذَ كول رِفَر وِذ أ غود فريند إز ذَ بيست فيلينغ!", ar: "الطفو في النهر البارد مع صديق جيد هو أفضل شعور!" },
    ],
    closers: [
      { speaker: "b", action: "wave", en: "Keep smiling, little buddy! Nature always shares what we need!", pron: "كيب سمايلينغ، لِتِل بَدي! نيتشَر أولويز شيرز وات وي نيد!", ar: "ابتسم دائماً يا صديقي الصغير! الطبيعة تمنحنا دائماً ما نحتاج!" },
    ],
  },
  {
    id: "zootopia",
    nameAr: "زوتوبيا",
    nameEn: "Zootopia",
    taglineAr: "مدينة الأحلام حيث يستطيع الجميع أن يكونوا أي شيء",
    scene: "detective-express",
    palette: ["#dbeafe", "#0284c7", "#1e3a8a"],
    characters: {
      a: { nameEn: "Judy", nameAr: "جودي", shirt: "#1d4ed8", hair: "#94a3b8", skin: "#cbd5e1", pitch: 1.18, kind: "rabbit", accessory: "none" },
      b: { nameEn: "Nick", nameAr: "نيك", shirt: "#16a34a", hair: "#ea580c", skin: "#f97316", pitch: 0.94, kind: "cat", accessory: "tie" },
    },
    scenesAr: ["الوصول إلى محطة زوتوبيا", "أول مهمة تحري في المدينة", "حوار الدونات والسجل", "الحي المطري الضبابي", "كشف خيوط القضية", "حافلة المدينة المزدحمة", "رسالة: جرب كل شيء", "التعاون بين الشريكين", "إنقاذ الحي الصغير", "الاحتفال في مركز المدينة"],
    scenesEn: ["Arriving at Zootopia Station", "First City Investigation", "Clue Logbook Talk", "Rainforest District Trail", "Solving the Missing Case", "Busy Downtown Tram", "Try Everything Spirit", "Partner Teamwork", "Saving Little Rodentia", "City Center Celebration"],
    openers: [
      { speaker: "a", action: "happy", en: "Welcome to Zootopia, where anyone can be anything if they never give up!", pron: "ويلكَم تو زوتوبيا، وير إنيوَن كان بي إنيثينغ إف ذي نيفَر غِف أب!", ar: "أهلاً بكم في زوتوبيا، حيث يمكن للجميع أن يصبحوا أي شيء إذا لم يستسلموا!" },
      { speaker: "b", action: "talk", en: "Alright carrots, let us follow the trail and solve this case before noon!", pron: "أولرايت كاروتس، لِت أس فولو ذَ تريل أند سولف ذِس كيس بيفور نون!", ar: "حسناً يا جزرة، لنتبع الأثر ونحل هذه القضية قبل الظهر!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Change starts with each of us trying our best every single day!", pron: "تشينج ستارتس وِذ إيتش أوف أس ترايينغ آور بيست إيفري سينغِل داي!", ar: "التغيير يبدأ بكل واحد منا يبذل قصارى جهده كل يوم!" },
    ],
  },
  {
    id: "nemo-shark",
    nameAr: "لوقا",
    nameEn: "Luca",
    taglineAr: "صيف إيطالي مشمس ودراجات الهضاب والصداقة",
    scene: "island-boat",
    palette: ["#fef3c7", "#0284c7", "#0c4a6e"],
    characters: {
      a: { nameEn: "Luca", nameAr: "لوقا", shirt: "#eab308", hair: "#451a03", skin: "#f5cfa8", pitch: 1.12, kind: "human", accessory: "none" },
      b: { nameEn: "Alberto", nameAr: "ألبرتو", shirt: "#dc2626", hair: "#78350f", skin: "#e5b288", pitch: 1.04, kind: "human", accessory: "none" },
    },
    scenesAr: ["سباق الدراجات في القرية", "طبق الباستا بالريحان", "النجوم فوق البحر الإيطالي", "بناء دراجة الأحلام", "التغلب على الخوف: سيلينزيو برونو!", "سوق السمك الملون", "رحلة القطار إلى المدرسة", "صداقة الصيف الدافئة", "كأس السباق الثلاثي", "رسالة من المدينة البعيدة"],
    scenesEn: ["Village Bike Race", "Basil Pasta Lunch", "Stars Over the Italian Sea", "Building Dream Scooter", "Quiet Your Doubts!", "Colorful Harbor Market", "Train Ride to School", "Warm Summer Friendship", "Triathlon Race Trophy", "Postcard from Far Away"],
    openers: [
      { speaker: "b", action: "happy", en: "Whenever fear whispers in your ear, tell it to be quiet and pedal forward!", pron: "وِنيفَر فير وِسبَرز إن يور إير، تِل إت تو بي كوايَت أند بيدَل فوروَرد!", ar: "كلما همس الخوف في أذنك، قل له أن يصمت وانطلق للأمام!" },
      { speaker: "a", action: "point", en: "Look at the sparkling blue sea and the colorful houses along the coast!", pron: "لُك أت ذَ سباركلينغ بلو سي أند ذَ كَلَرفُل هاوزِز ألونغ ذَ كوست!", ar: "انظر إلى البحر الأزرق المتلألئ والبيوت الملونة على طول الساحل!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Thank you for the best summer! Write to me every single week!", pron: "ثانك يو فور ذَ بيست صَمَر! رايت تو مي إيفري سينغِل ويك!", ar: "شكراً على أفضل صيف! راسلني كل أسبوع!" },
    ],
  },
  {
    id: "encanto",
    nameAr: "إنكانتو",
    nameEn: "Encanto",
    taglineAr: "البيت المسحور وموهبة كل فرد في العائلة",
    scene: "lantern-plaza",
    palette: ["#fce7f3", "#db2777", "#500724"],
    characters: {
      a: { nameEn: "Mirabel", nameAr: "ميرابل", shirt: "#0d9488", hair: "#1c1917", skin: "#d9a074", pitch: 1.15, kind: "human", accessory: "glasses" },
      b: { nameEn: "Antonio", nameAr: "أنطونيو", shirt: "#ea580c", hair: "#1e1b18", skin: "#c98b5b", pitch: 1.24, kind: "human", accessory: "none" },
    },
    scenesAr: ["مرحبًا في بيت مادريغال", "غرفة الغابة السحرية", "اكتشاف قيمة كل شخص", "الفطور العائلي الموسيقي", "فراشات الضوء الذهبية", "الاستماع لصوت العائلة", "الباب الجديد المضيء", "زهور الحديقة الملونة", "ترميم البيت بالمحبة", "أنتِ المعجزة الحقيقية"],
    scenesEn: ["Welcome to Casa Madrigal", "Magical Jungle Room", "Seeing Everyone's Gift", "Musical Family Breakfast", "Golden Light Butterflies", "Listening to the Family", "The New Glowing Door", "Colorful Courtyard Blooms", "Rebuilding with Love", "You Are the Real Miracle"],
    openers: [
      { speaker: "a", action: "wave", en: "Welcome to our magical house! Every room here is full of wonder!", pron: "ويلكَم تو آور ماجيكال هاوس! إيفري روم هير إز فُل أوف وَندَر!", ar: "أهلاً بكم في بيتنا السحري! كل غرفة هنا مليئة بالدهشة!" },
      { speaker: "b", action: "happy", en: "You do not need a special superpower to care for the people you love!", pron: "يو دو نوت نيد أ سبيشال سوبَرباوَر تو كير فور ذَ بيبُل يو لَف!", ar: "لا تحتاج إلى قوة خارقة لتهتم بالأشخاص الذين تحبهم!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Our family itself is the greatest gift we will ever have!", pron: "آور فامِلي إتسِلف إز ذَ غريتِست غِفت وي وِل إيفَر هاف!", ar: "عائلتنا نفسها هي أعظم هدية سنملكها على الإطلاق!" },
    ],
  },
  {
    id: "big-hero-6",
    nameAr: "الأبطال الستة",
    nameEn: "Big Hero 6",
    taglineAr: "الروبوت الطبي اللطيف بايماكس وروح الابتكار",
    scene: "starship",
    palette: ["#fee2e2", "#ef4444", "#1e293b"],
    characters: {
      a: { nameEn: "Hiro", nameAr: "هيرو", shirt: "#dc2626", hair: "#0f172a", skin: "#f3cba6", pitch: 1.06, kind: "human", accessory: "none" },
      b: { nameEn: "Baymax", nameAr: "بايماكس", shirt: "#f8fafc", hair: "#ffffff", skin: "#ffffff", pitch: 0.9, kind: "robot", accessory: "none" },
    },
    scenesAr: ["مرحبًا، أنا بايماكس", "تقييم صحتك اليوم", "رحلة الطيران فوق الجسر", "ورشة الروبوتات في الجامعة", "تحية القبضة المضحكة: بالالالا", "تصميم الأجنحة الحمراء", "حماية مختبر العلوم", "درس الإبداع العلمي", "رعاية الأصدقاء بلطف", "أنا راضٍ عن رعايتي لك"],
    scenesEn: ["Hello, I Am Baymax", "Daily Health Scan", "Flight Over the Bridge", "Robotics Lab Workshop", "Funny Fist Bump", "Red Armor Wings", "Protecting the Science Lab", "Creative Engineering Lesson", "Caring for Friends Gently", "Satisfied With My Care"],
    openers: [
      { speaker: "b", action: "wave", en: "Hello! I am Baymax, your personal healthcare companion!", pron: "هيلو! آي آم بايماكس، يور بيرسونال هيلثكير كومبانيون!", ar: "مرحباً! أنا بايماكس، رفيقك الشخصي للرعاية الصحية!" },
      { speaker: "a", action: "happy", en: "Awesome! Look how smoothly the new wings work above the bay!", pron: "أوسَم! لُك هاو سموذلي ذَ نيو وِينغز ويرك أبَف ذَ باي!", ar: "رائع! انظر كم تعمل الأجنحة الجديدة بسلاسة فوق الخليج!" },
    ],
    closers: [
      { speaker: "b", action: "happy", en: "On a scale of one to ten, how would you rate your happiness today?", pron: "أون أ سكيل أوف وَن تو تِن، هاو وُد يو ريت يور هابينِس توداي؟", ar: "على مقياس من واحد إلى عشرة، كيف تقيّم سعادتك اليوم؟" },
    ],
  },
  {
    id: "ice-age",
    nameAr: "العصر الجليدي",
    nameEn: "Ice Age",
    taglineAr: "رحلة الأصدقاء عبر الجبال الجليدية في الشتاء القديم",
    scene: "ice-palace",
    palette: ["#e0f2fe", "#0284c7", "#0f172a"],
    characters: {
      a: { nameEn: "Manny", nameAr: "ماني", shirt: "#78350f", hair: "#451a03", skin: "#92400e", pitch: 0.82, kind: "bear", accessory: "none" },
      b: { nameEn: "Sid", nameAr: "سيد", shirt: "#a3e635", hair: "#65a30d", skin: "#bef264", pitch: 1.2, kind: "donkey", accessory: "none" },
    },
    scenesAr: ["الرحلة نحو الوادي الدافئ", "السنجاب سكرات والبندقة", "التزلج على النهر المتجمد", "نار المخيم في العاصفة", "العناية بالطفل الصغير", "اكتشاف حديقة الديناصورات", "عبور الجسر الجليدي", "مساعدة القطيع في الثلج", "غروب القطب المضيء", "عائلة واحدة في الثلج"],
    scenesEn: ["Walk to the Warm Valley", "Scrat and the Acorn", "Sliding on Frozen River", "Campfire in the Blizzard", "Caring for the Baby", "Hidden Green Valley", "Crossing the Ice Bridge", "Helping the Herd", "Northern Lights Sunset", "One Herd Together"],
    openers: [
      { speaker: "b", action: "wave", en: "Wait up, guys! My toes are freezing—let us walk a little faster!", pron: "ويت أب، غايز! ماي توز آر فريزينغ—لِت أس ووك أ لِتِل فاستَر!", ar: "انتظروني يا رفاق! أصابعي متجمدة—لنسر أسرع قليلاً!" },
      { speaker: "a", action: "talk", en: "Stay close to the herd and look out for one another in the snow.", pron: "ستاي كلوس تو ذَ هيرد أند لُك آوت فور وَن أنَذَر إن ذَ سنو.", ar: "ابقَ قريباً من القطيع واعتنِ بالآخرين وسط الثلج." },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Family is not just where you come from; it is who walks beside you.", pron: "فامِلي إز نوت جَست وير يو كَم فروم؛ إت إز هو ووكس بيسايد يو.", ar: "العائلة ليست فقط من أين أتيت؛ بل من يسير بجانبك." },
    ],
  },
  {
    id: "madagascar",
    nameAr: "مدغشقر",
    nameEn: "Madagascar",
    taglineAr: "رحلة حيوانات الحديقة إلى الجزيرة الاستوائية",
    scene: "island-boat",
    palette: ["#dcfce7", "#16a34a", "#064e3b"],
    characters: {
      a: { nameEn: "Alex", nameAr: "أليكس", shirt: "#f59e0b", hair: "#9a3412", skin: "#fbbf24", pitch: 0.94, kind: "lion", accessory: "none" },
      b: { nameEn: "Marty", nameAr: "مارتي", shirt: "#f8fafc", hair: "#0f172a", skin: "#e2e8f0", pitch: 1.06, kind: "donkey", accessory: "none" },
    },
    scenesAr: ["الصباح في حديقة سنترال بارك", "الحنين إلى البرية الواسعة", "شاطئ مدغشقر الذهبي", "البطاريق الذكية والبوصلة", "الابتسامة والوقوف بأناقة", "حفلة الرقص في الغابة", "السير على الشاطئ الرملي", "العثور على شجرة الموز", "فريق البطاريق المضحك", "الحرية مع الأصدقاء"],
    scenesEn: ["Central Park Morning", "Dreaming of the Wild", "Golden Madagascar Beach", "Penguins and the Compass", "Smile and Wave Boys", "Jungle Dance Party", "Walking on Sandy Shores", "Finding Fresh Fruit", "Funny Penguin Crew", "Freedom with Friends"],
    openers: [
      { speaker: "b", action: "happy", en: "Look at all this space! Wide open beaches and fresh ocean breeze!", pron: "لُك أت أول ذِس سبيس! وايد أوبِن بيتشِز أند فريش أوشَن بريز!", ar: "انظر إلى كل هذه المساحة! شواطئ مفتوحة واسعة ونسيم بحر منعش!" },
      { speaker: "a", action: "wave", en: "Smile and wave, boys! Welcome to the sunniest island in the world!", pron: "سمايل أند ويف، بويز! ويلكَم تو ذَ صَنيِست آيلَند إن ذَ ويرلد!", ar: "ابتسموا ولوّحوا يا رفاق! أهلاً بكم في أكثر جزيرة مشمسة في العالم!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "Anywhere feels like home as long as my best friends are with me!", pron: "إنيوير فيلز لايك هوم أز لونغ أز ماي بيست فريندز آر وِذ مي!", ar: "أي مكان يبدو كالوطن ما دام أعز أصدقائي معي!" },
    ],
  },
  {
    id: "steven-universe",
    nameAr: "ستيفن يونيفرس",
    nameEn: "Steven Universe",
    taglineAr: "أغاني الشاطئ واللطف في مدينة الشاطئ",
    scene: "island-boat",
    palette: ["#fce7f3", "#ec4899", "#3b0764"],
    characters: {
      a: { nameEn: "Steven", nameAr: "ستيفن", shirt: "#ef4444", hair: "#1e1b18", skin: "#f5cfa8", pitch: 1.12, kind: "human", accessory: "none" },
      b: { nameEn: "Garnet", nameAr: "غارنيت", shirt: "#9333ea", hair: "#0f172a", skin: "#9a3412", pitch: 0.9, kind: "hero", accessory: "glasses" },
    },
    scenesAr: ["بيت الشاطئ عند الغروب", "متجر الدونات الكبير", "الغناء على الرمال", "قوة الدرع الوردي", "تعلّم اللطف والصبر", "الرسالة في النجمة اللامعة", "نزهة منارة الشاطئ", "دعم الأصدقاء", "مفاجأة العيد", "النجوم فوق الأمواج"],
    scenesEn: ["Beach House at Sunset", "Big Donut Shop", "Singing on the Sand", "Pink Shield Power", "Learning Kindness", "Shining Star Message", "Lighthouse Picnic", "Supporting Friends", "Birthday Surprise", "Stars Over the Waves"],
    openers: [
      { speaker: "a", action: "happy", en: "Believe in yourself! Every small act of kindness changes the world.", pron: "بليف إن يورسِلف! إيفري سمول أكت أوف كايندنِس تشينجِز ذَ ويرلد.", ar: "آمن بنفسك! كل عمل لطيف صغير يغيّر العالم." },
      { speaker: "b", action: "talk", en: "Stay calm, take a deep breath, and trust the people who care about you.", pron: "ستاي كالم، تيك أ ديب بريث، أند ترَست ذَ بيبُل هو كير أباوت يو.", ar: "ابقَ هادئاً، خذ نفساً عميقاً، وثق بمن يهتمون بك." },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Let us play a cheerful ukulele song by the campfire tonight!", pron: "لِت أس بلاي أ تشيرفُل يوكيليلي سونغ باي ذَ كامبفاير تونايت!", ar: "لنعزف أغنية مبهجة بجانب نار المخيم الليلة!" },
    ],
  },
  {
    id: "phineas-ferb",
    nameAr: "فينياس وفيرب",
    nameEn: "Phineas and Ferb",
    taglineAr: "ابتكارات الصيف المذهلة في الفناء الخلفي",
    scene: "toy-room",
    palette: ["#fef9c3", "#16a34a", "#14532d"],
    characters: {
      a: { nameEn: "Phineas", nameAr: "فينياس", shirt: "#f97316", hair: "#dc2626", skin: "#f5cfa8", pitch: 1.15, kind: "human", accessory: "none" },
      b: { nameEn: "Ferb", nameAr: "فيرب", shirt: "#16a34a", hair: "#22c55e", skin: "#f5cfa8", pitch: 0.9, kind: "human", accessory: "none" },
    },
    scenesAr: ["أعرف ما سنفعله اليوم!", "أفعوانية الحديقة الصيفية", "شاطئ الحديقة الخلفية", "اختراع آلة الآيس كريم", "بناء الصاروخ الورقي", "العميل السري بيري", "سباق العربات السريعة", "عرض الموسيقى المسائي", "خطة الإجازة المثالية", "غروب اليوم الصيفي"],
    scenesEn: ["I Know What We'll Do Today", "Backyard Rollercoaster", "Backyard Beach Party", "Ice Cream Maker Invention", "Building a Paper Rocket", "Secret Agent Perry", "Soapbox Car Race", "Evening Music Concert", "Perfect Vacation Plan", "Summer Day Sunset"],
    openers: [
      { speaker: "a", action: "happy", en: "Ferb, I know what we are going to build in our backyard today!", pron: "فيرب، آي نو وات وي آر غوينغ تو بيلد إن آور باكيارد توداي!", ar: "فيرب، أعرف ما سنبنيه في حديقتنا الخلفية اليوم!" },
      { speaker: "b", action: "point", en: "Make sure we check every safety bolt before testing our invention.", pron: "ميك شور وي تشيك إيفري سيفتي بولت بيفور تِستينغ آور إنفِنشَن.", ar: "لنتأكد من فحص كل مسمار أمان قبل تجربة اختراعنا." },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "What a creative day! Let us grab cold lemonade before dinner!", pron: "وات أ كرييتِف داي! لِت أس غراب كولد ليمونيد بيفور دِنَر!", ar: "يا له من يوم إبداعي! لنتناول عصير الليمون البارد قبل العشاء!" },
    ],
  },
  {
    id: "teen-titans",
    nameAr: "أبطال التايتنز",
    nameEn: "Teen Titans",
    taglineAr: "برج التايتنز وتدريب الفريق الشبابي",
    scene: "hero-rooftop",
    palette: ["#dbeafe", "#2563eb", "#0f172a"],
    characters: {
      a: { nameEn: "Robin", nameAr: "روبن", shirt: "#dc2626", hair: "#0f172a", skin: "#f5cfa8", pitch: 1.0, kind: "hero", accessory: "cape" },
      b: { nameEn: "Starfire", nameAr: "ستارفاير", shirt: "#9333ea", hair: "#ec4899", skin: "#f5cfa8", pitch: 1.18, kind: "hero", accessory: "none" },
    },
    scenesAr: ["الصباح في برج التايتنز", "ليلة البيتزا والألعاب", "نداء إنذار المدينة", "تدريب غرفة المحاكاة", "تحية الصداقة من الفضاء", "التعاون في مواجهة التحدي", "شاطئ الجزيرة الهادئ", "تعلّم كلمات جديدة", "حماية البرج", "احتفال النصر معاً"],
    scenesEn: ["Morning at Titans Tower", "Pizza and Game Night", "City Alarm Signal", "Training Room Drill", "Space Greeting Lesson", "Teamwork Under Pressure", "Calm Island Shore", "Learning New Words", "Defending the Tower", "Victory Celebration"],
    openers: [
      { speaker: "a", action: "point", en: "Titans, go! Let us coordinate our moves and stay in communication!", pron: "تايتَنز، غو! لِت أس كوأوردينيت آور موفز أند ستاي إن كوميونيكيشَن!", ar: "انطلقوا يا تايتنز! لننسق تحركاتنا ونبقَ على تواصل!" },
      { speaker: "b", action: "happy", en: "Oh joy! Working with my dearest friends makes every day glorious!", pron: "أو جوي! ويركينغ وِذ ماي ديرِست فريندز ميكس إيفري داي غلوريَس!", ar: "يا للفرح! العمل مع أعز أصدقائي يجعل كل يوم رائعاً!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Great job, team! Tonight we celebrate with a giant cheese pizza!", pron: "غريت جوب، تيم! تونايت وي سيلبريت وِذ أ جايَنت تشيز بيتزا!", ar: "عمل رائع أيها الفريق! الليلة نحتفل ببيتزا جبن عملاقة!" },
    ],
  },
  {
    id: "miraculous",
    nameAr: "ميراكيولوس",
    nameEn: "Miraculous Ladybug",
    taglineAr: "أبطال باريس وحماية المدينة بروح التعاون",
    scene: "paris-bistro",
    palette: ["#fee2e2", "#e11d48", "#1e293b"],
    characters: {
      a: { nameEn: "Ladybug", nameAr: "الدعسوقة", shirt: "#dc2626", hair: "#1e3a8a", skin: "#f6d3b2", pitch: 1.15, kind: "hero", accessory: "none" },
      b: { nameEn: "Cat Noir", nameAr: "القط الأسود", shirt: "#1e293b", hair: "#facc15", skin: "#f5cfa8", pitch: 0.98, kind: "cat", accessory: "none" },
    },
    scenesAr: ["فوق أسطح باريس", "مخبز العائلة الدافئ", "استخدام تعويذة الحظ", "إنقاذ البرج المضيء", "شراكة الأبطال: نجحنا!", "المدرسة ومشروع التصميم", "لغز القمر فوق النهر", "عمل الخير في الخفاء", "الثقة المتبادلة", "شمس الصباح فوق باريس"],
    scenesEn: ["Over Paris Rooftops", "Warm Family Bakery", "Using Lucky Charm", "Saving the Tower Lights", "Pound It Partners!", "School Design Project", "Moonlight Over the River", "Quiet Good Deeds", "Trusting Your Partner", "Morning Sun Over Paris"],
    openers: [
      { speaker: "a", action: "point", en: "Lucky Charm! Let us look closely around the square to see how it works!", pron: "لَكي تشارم! لِت أس لُك كلوسلي أراوند ذَ سكوير تو سي هاو إت ويركس!", ar: "تعويذة الحظ! لننظر حول الساحة لنرى كيف تعمل!" },
      { speaker: "b", action: "happy", en: "We make an unbeatable team across the rooftops of Paris!", pron: "وي ميك أن أنبيتابُل تيم أكروس ذَ روفتوبس أوف باريس!", ar: "نحن نشكل فريقاً لا يُقهر فوق أسطح باريس!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Pound it! Miraculous victory for the whole city today!", pron: "باوند إت! مِراكيولَس فِكتَري فور ذَ هول سِتي توداي!", ar: "نجحنا! انتصار رائع للمدينة بأكملها اليوم!" },
    ],
  },
  {
    id: "sonic",
    nameAr: "سونيك القنفذ",
    nameEn: "Sonic",
    taglineAr: "سباق السرعة الفائقة وجمع الحلقات الذهبية",
    scene: "racetrack",
    palette: ["#dbeafe", "#2563eb", "#172554"],
    characters: {
      a: { nameEn: "Sonic", nameAr: "سونيك", shirt: "#2563eb", hair: "#1d4ed8", skin: "#f5cfa8", pitch: 1.06, kind: "hero", accessory: "none" },
      b: { nameEn: "Tails", nameAr: "تيلز", shirt: "#f59e0b", hair: "#d97706", skin: "#fbbf24", pitch: 1.2, kind: "cat", accessory: "goggles" },
    },
    scenesAr: ["هضبة الحلقات الذهبية", "ورشة تيلز للطيران", "الجري أسرع من الصوت", "إنقاذ الروبوتات اللطيفة", "جزيرة التلال الخضراء", "الطائرة الحمراء المسرعة", "التركيز عند المنعطف", "فريق السرعة والذكاء", "التحدي عبر الجسر", "الراحة مع شطيرة سريعة"],
    scenesEn: ["Golden Ring Hill", "Tails' Flying Workshop", "Faster Than Sound", "Freeing Friendly Critters", "Green Hill Island", "Red Biplane Flight", "Focus on the Curve", "Speed and Brains Team", "Bridge Sprint Challenge", "Snack Time Break"],
    openers: [
      { speaker: "a", action: "happy", en: "Gotta go fast! Race you to the top of Green Hill!", pron: "غوتا غو فاست! ريس يو تو ذَ توب أوف غرين هِل!", ar: "يجب أن ننطلق بسرعة! أسابقك إلى قمة التلة الخضراء!" },
      { speaker: "b", action: "point", en: "Hold on! My radar shows fifty golden rings just ahead on the trail!", pron: "هولد أون! ماي ريدار شوز فِفتي غولدِن رينغز جَست أهيد أون ذَ تريل!", ar: "انتظر! يظهر الرادار خمسين حلقة ذهبية أمامنا مباشرة على المسار!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Way past cool! Thanks for keeping up with me, buddy!", pron: "واي باست كول! ثانكس فور كيبينغ أب وِذ مي، بَدي!", ar: "أروع من الرائع! شكراً لمواكبتي يا صديقي!" },
    ],
  },
  {
    id: "paddington",
    nameAr: "الدب بادينغتون",
    nameEn: "Paddington",
    taglineAr: "أدب الحديث واللطف في محطات ومقاهي لندن",
    scene: "paris-bistro",
    palette: ["#fef3c7", "#b45309", "#1e3a8a"],
    characters: {
      a: { nameEn: "Paddington", nameAr: "بادينغتون", shirt: "#1d4ed8", hair: "#78350f", skin: "#92400e", pitch: 1.06, kind: "bear", accessory: "hat" },
      b: { nameEn: "Mr. Brown", nameAr: "السيد براون", shirt: "#475569", hair: "#451a03", skin: "#f5cfa8", pitch: 0.9, kind: "human", accessory: "tie" },
    },
    scenesAr: ["الوصول إلى محطة بادينغتون", "سندويتش مربى البرتقال", "أدب الترحيب في لندن", "جولة الحافلة الحمراء", "مساعدة الجيران في الحي", "متجر التحف القديم", "غسيل النوافذ المرح", "يوم المطر في الحديقة", "كعكة الشاي الدافئة", "الجميع مرحب بهم هنا"],
    scenesEn: ["Arriving at Paddington Station", "Orange Marmalade Sandwich", "Polite London Greetings", "Red Double-Decker Bus", "Helping Neighbors", "Old Antique Shop", "Funny Window Cleaning", "Rainy Park Walk", "Warm Tea and Cake", "Everyone Is Welcome"],
    openers: [
      { speaker: "a", action: "wave", en: "Good morning! Please look after this bear—would you like a marmalade sandwich?", pron: "غود مورنِنغ! بليز لُك آفتَر ذِس بير—وُد يو لايك أ مارماليد ساندوِتش؟", ar: "صباح الخير! يرجى الاعتناء بهذا الدب—هل تود شطيرة مربى البرتقال؟" },
      { speaker: "b", action: "happy", en: "If you are kind and polite, the world will always be right!", pron: "إف يو آر كايند أند بولايت، ذَ ويرلد وِل أولويز بي رايت!", ar: "إذا كنت لطيفاً ومهذباً، فسيكون العالم دائماً بخير!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Thank you so very much! Have a simply splendid day!", pron: "ثانك يو سو فيري مَتش! هاف أ سِمبلي سبلِندِد داي!", ar: "شكراً جزيلاً لك! أتمنى لك يوماً رائعاً بكل بساطة!" },
    ],
  },
  {
    id: "tintin",
    nameAr: "مغامرات تان تان",
    nameEn: "Tintin Adventures",
    taglineAr: "مغامرات الصحفي الشجاع وحل الألغاز حول العالم",
    scene: "detective-express",
    palette: ["#fef3c7", "#0369a1", "#1e293b"],
    characters: {
      a: { nameEn: "Tintin", nameAr: "تان تان", shirt: "#0284c7", hair: "#ea580c", skin: "#f6d3b2", pitch: 1.0, kind: "detective", accessory: "none" },
      b: { nameEn: "Snowy", nameAr: "ميلو", shirt: "#f8fafc", hair: "#ffffff", skin: "#f8fafc", pitch: 1.24, kind: "dog", accessory: "none" },
    },
    scenesAr: ["سر السفينة القديمة", "الرسالة داخل الزجاجة", "الرحلة بالقطار الليلي", "البحث في المكتبة", "صندوق الخريطة المفقود", "مغامرة الميناء البحري", "الطائرة الصفراء الصغيرة", "فك رموز اليوميات", "كشف الكنز التاريخي", "الكتابة للجريدة"],
    scenesEn: ["Secret of the Old Ship", "Message in the Bottle", "Night Express Train", "Library Research Clue", "Missing Map Chest", "Harbor Mystery", "Little Yellow Plane", "Decoding the Diary", "Historic Treasure Found", "Writing the News Story"],
    openers: [
      { speaker: "a", action: "examine", en: "Look Snowy! There is a folded map hidden inside this model ship!", pron: "لُك سنوي! ذير إز أ فولدِد ماب هِدِن إنسايد ذِس مودِل شِب!", ar: "انظر يا ميلو! هناك خريطة مطوية مخبأة داخل نموذج السفينة هذا!" },
      { speaker: "b", action: "happy", en: "Woof! Let us follow the trail before the train leaves the station!", pron: "ووف! لِت أس فولو ذَ تريل بيفور ذَ ترين ليفز ذَ ستيشَن!", ar: "هوهو! لنتبع الأثر قبل أن يغادر القطار المحطة!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Great reporting work today! Tomorrow's headline is ready!", pron: "غريت ريبورتينغ ويرك توداي! توموروز هيدلاين إز ريدي!", ar: "عمل صحفي رائع اليوم! عنوان الغد جاهز!" },
    ],
  },
  {
    id: "spirited-sky",
    nameAr: "قلعة في السماء",
    nameEn: "Castle in the Sky",
    taglineAr: "التحليق فوق الغيوم واكتشاف حدائق السماء",
    scene: "balloon-sky",
    palette: ["#bae6fd", "#0ea5e9", "#0c4a6e"],
    characters: {
      a: { nameEn: "Pazu", nameAr: "بازو", shirt: "#78350f", hair: "#451a03", skin: "#f5cfa8", pitch: 1.06, kind: "human", accessory: "hat" },
      b: { nameEn: "Sheeta", nameAr: "شيتا", shirt: "#2563eb", hair: "#1e1b18", skin: "#f6d3b2", pitch: 1.16, kind: "princess", accessory: "none" },
    },
    scenesAr: ["الحجر الأزرق المضيء", "الطيران فوق السحب البيضاء", "الحديقة المعلقة بالزهور", "الروبوت اللطيف حارس الزهور", "البوق في فجر القرية", "مراقبة النجوم بالمنظار", "عبور العاصفة السحابية", "أغنية الرياح اللطيفة", "حماية الحديقة الخضراء", "البداية السعيدة في السماء"],
    scenesEn: ["Glowing Blue Stone", "Flying Over White Clouds", "Floating Flower Garden", "Gentle Garden Robot", "Morning Trumpet on Roof", "Stargazing with Telescope", "Crossing Cloud Storm", "Song of Gentle Winds", "Protecting Green Garden", "Happy Sky Departure"],
    openers: [
      { speaker: "a", action: "point", en: "Look through the clouds! There really is a floating garden up there!", pron: "لُك ثرو ذَ كلاودز! ذير ريلي إز أ فلوتينغ غاردِن أب ذير!", ar: "انظر عبر الغيوم! هناك حقاً حديقة طافية في الأعلى!" },
      { speaker: "b", action: "happy", en: "No matter how high you fly, never forget to stay rooted to the earth.", pron: "نو ماتَر هاو هاي يو فلاي، نيفَر فورغِت تو ستاي روتِد تو ذَ إيرث.", ar: "مهما حلّقت عالياً، لا تنسَ أبداً أن تبقى متصلاً بالأرض." },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "What an unforgettable sky voyage! Let us explore the horizon!", pron: "وات أن أنفورغيتابُل سكاي فويِج! لِت أس إكسبلور ذَ هورايزون!", ar: "يا لها من رحلة سماوية لا تُنسى! هيا نستكشف الأفق!" },
    ],
  },
  {
    id: "totoro-woods",
    nameAr: "جاري توتورو",
    nameEn: "My Neighbor Totoro",
    taglineAr: "سحر الطبيعة والغابة الدافئة مع توتورو",
    scene: "honey-woods",
    palette: ["#dcfce7", "#16a34a", "#14532d"],
    characters: {
      a: { nameEn: "Satsuki", nameAr: "ساتسوكي", shirt: "#eab308", hair: "#1e1b18", skin: "#f6d3b2", pitch: 1.15, kind: "human", accessory: "none" },
      b: { nameEn: "Totoro", nameAr: "توتورو", shirt: "#94a3b8", hair: "#64748b", skin: "#cbd5e1", pitch: 0.82, kind: "bear", accessory: "none" },
    },
    scenesAr: ["البيت الريفي الجديد", "الانتظار تحت المطر مع المظلة", "نمو الأشجار العملاقة ليلاً", "حافلة القط السريعة", "حديقة الجدة الخضراء", "جمع البلوط في الغابة", "نسيم الحقول الصيفية", "الأغنية تحت ضوء القمر", "هدية البذور الملفوفة", "ضحكة في الحديقة"],
    scenesEn: ["New Countryside House", "Rainy Bus Stop Umbrella", "Growing Giant Trees at Night", "Catbus Express Ride", "Grandma's Green Garden", "Collecting Acorns", "Summer Field Breeze", "Moonlight Tree Song", "Wrapped Seed Gift", "Laughter in the Garden"],
    openers: [
      { speaker: "a", action: "wave", en: "Here, take this red umbrella while we wait for the rain to stop!", pron: "هير، تيك ذِس ريد أمبريلا وايل وي ويت فور ذَ رين تو ستوب!", ar: "تفضل، خذ هذه المظلة الحمراء بينما ننتظر توقف المطر!" },
      { speaker: "b", action: "happy", en: "Look how tall the green sprouts grow when we care for them gently!", pron: "لُك هاو تول ذَ غرين سبراوتس غرو وِن وي كير فور ذِم جِنتلي!", ar: "انظر كيف تنمو البراعم الخضراء طويلة عندما نعتني بها بلطف!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Thank you, Totoro! The forest always feels safe with you nearby.", pron: "ثانك يو، توتورو! ذَ فورِست أولويز فيلز سيف وِذ يو نيرباي.", ar: "شكراً لك يا توتورو! تبدو الغابة آمنة دائماً بوجودك قريباً." },
    ],
  },
  {
    id: "shaun-sheep",
    nameAr: "شون ذا شيب",
    nameEn: "Shaun the Sheep",
    taglineAr: "مغامرات ذكية ومضحكة في المزرعة الخضراء",
    scene: "muddy-hill",
    palette: ["#dcfce7", "#65a30d", "#1a2e05"],
    characters: {
      a: { nameEn: "Shaun", nameAr: "شون", shirt: "#f8fafc", hair: "#f8fafc", skin: "#1e293b", pitch: 1.1, kind: "bear", accessory: "none" },
      b: { nameEn: "Bitzer", nameAr: "بيتزر", shirt: "#eab308", hair: "#ca8a04", skin: "#facc15", pitch: 0.94, kind: "dog", accessory: "hat" },
    },
    scenesAr: ["صباح المزرعة الهادئة", "مهمة البيتزا في المدينة", "تنظيم القطيع قبل العد", "آلة جز الصوف السريعة", "نزهة الحقل الأخضر", "لغز المظلة الطائرة", "تنظيف الحظيرة بالفرقة", "كرة القدم في المرج", "مفاجأة عيد ميلاد بيتزر", "ليلة النجوم في المزرعة"],
    scenesEn: ["Quiet Farm Morning", "City Pizza Mission", "Lining Up the Flock", "Speedy Shearing Machine", "Green Meadow Picnic", "Flying Umbrella Puzzle", "Barn Cleanup Band", "Meadow Football Match", "Bitzer's Birthday Cake", "Starry Farm Night"],
    openers: [
      { speaker: "b", action: "point", en: "Okay everyone, line up neatly for the morning count in the yard!", pron: "أوكاي إيفريوَن، لاين أب نيتلي فور ذَ مورنِنغ كاونت إن ذَ يارد!", ar: "حسناً يا رفاق، اصطفوا بانتظام للعدّ الصباحي في الفناء!" },
      { speaker: "a", action: "happy", en: "Wait! I have a clever idea to finish all the farm chores in ten minutes!", pron: "ويت! آي هاف أ كليفَر آيديا تو فِنِش أول ذَ فارم تشورز إن تِن مِينِتس!", ar: "انتظر! لدي فكرة ذكية لإنهاء كل أعمال المزرعة في عشر دقائق!" },
    ],
    closers: [
      { speaker: "b", action: "wave", en: "Everything is spotless! Time for a warm cup of tea!", pron: "إيفريثينغ إز سبوتلِس! تايم فور أ وورم كَب أوف تي!", ar: "كل شيء نظيف تماماً! حان وقت كوب دافئ من الشاي!" },
    ],
  },
  {
    id: "avatar-korra",
    nameAr: "أسطورة كورا",
    nameEn: "Legend of Korra",
    taglineAr: "مدينة الجمهورية وتحديات القوة والحكمة",
    scene: "bamboo-dojo",
    palette: ["#cffafe", "#0369a1", "#0f172a"],
    characters: {
      a: { nameEn: "Korra", nameAr: "كورا", shirt: "#0284c7", hair: "#451a03", skin: "#d9a074", pitch: 1.08, kind: "human", accessory: "none" },
      b: { nameEn: "Tenzin", nameAr: "تنزين", shirt: "#ea580c", hair: "#e2e8f0", skin: "#f3cba6", pitch: 0.88, kind: "human", accessory: "none" },
    },
    scenesAr: ["جزيرة معبد الهواء", "التدريب على الحركة الدائرية", "أضواء مدينة الجمهورية", "دروس التأمل الصباحي", "حماية الميناء الهادئ", "التوازن في مواجهة العقبات", "حكمة القادة القدماء", "مباراة الساحة الودية", "المساء فوق الخليج", "انطلاقة نحو السلام"],
    scenesEn: ["Air Temple Island", "Circle Movement Training", "Republic City Lights", "Morning Meditation Lesson", "Guarding the Quiet Harbor", "Balance Through Challenges", "Wisdom of Old Masters", "Friendly Arena Match", "Evening Over the Bay", "Stepping Toward Peace"],
    openers: [
      { speaker: "b", action: "talk", en: "Be the leaf! Flow smoothly around every obstacle instead of fighting it.", pron: "بي ذَ ليف! فلو سموذلي أراوند إيفري أوبستَكِل إنستِد أوف فايتينغ إت.", ar: "كن كالورقة! تحرك بسلاسة حول كل عقبة بدلاً من مصادمتها." },
      { speaker: "a", action: "happy", en: "Now I understand! Patience and balance make you truly strong.", pron: "ناو آي أندَرستاند! بيشَنس أند بالَنس ميك يو ترولي سترونغ.", ar: "الآن فهمت! الصبر والتوازن يجعلانك قوياً حقاً." },
    ],
    closers: [
      { speaker: "b", action: "wave", en: "Well done today! The city shines brighter with peace and wisdom.", pron: "ويل دَن توداي! ذَ سِتي شاينز برايتَر وِذ بيس أند وِزدوم.", ar: "أحسنتِ اليوم! المدينة تشرق أكثر بالسلام والحكمة." },
    ],
  },
  {
    id: "flintstones",
    nameAr: "فلينستون",
    nameEn: "The Flintstones",
    taglineAr: "الحياة العائلية الطريفة في العصر الحجري",
    scene: "desert-canyon",
    palette: ["#fed7aa", "#ea580c", "#7c2d12"],
    characters: {
      a: { nameEn: "Fred", nameAr: "فريد", shirt: "#f97316", hair: "#0f172a", skin: "#f5cfa8", pitch: 0.9, kind: "human", accessory: "tie" },
      b: { nameEn: "Barney", nameAr: "بارني", shirt: "#a16207", hair: "#eab308", skin: "#f3cba6", pitch: 1.04, kind: "human", accessory: "none" },
    },
    scenesAr: ["يابا دابا دو! صباح بيدروك", "سيارة العصر الحجري", "بطولة البولينغ المسائية", "نزهة العائلتين", "الديناصور اللطيف دينو", "طلب أضلاع الديناصور العملاقة", "بناء سطح جديد للمنزل", "نادي الأصدقاء في الحي", "مفاجأة ويلما الذكية", "عشاء تحت سماء الوادي"],
    scenesEn: ["Yabba Dabba Doo Morning", "Stone Age Foot Car", "Evening Bowling League", "Two Families Picnic", "Friendly Pet Dino", "Drive-In Diner Order", "Fixing the Stone Roof", "Neighborhood Club", "Wilma's Smart Surprise", "Dinner Under Canyon Sky"],
    openers: [
      { speaker: "a", action: "happy", en: "Yabba Dabba Doo! It is Friday evening and bowling night has arrived!", pron: "يابا دابا دو! إت إز فرايداي إيفنينغ أند بولينغ نايت هاز أرايفد!", ar: "يابا دابا دو! لقد حلّ مساء الجمعة وليلة البولينغ!" },
      { speaker: "b", action: "wave", en: "Hey Fred, wait for me! Let us drive down to the diner together!", pron: "هاي فريد، ويت فور مي! لِت أس درايف داون تو ذَ داينَر توغيذَر!", ar: "مرحباً فريد، انتظرني! لنذهب بالسيارة إلى المطعم معاً!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Best neighbors in Bedrock! See you tomorrow morning, Barney!", pron: "بيست نيبَرز إن بيدروك! سي يو تومورو مورنِنغ، بارني!", ar: "أفضل جيران في بيدروك! أراك صباح الغد يا بارني!" },
    ],
  },
  {
    id: "garfield",
    nameAr: "غارفيلد",
    nameEn: "Garfield & Odie",
    taglineAr: "كوميديا القط المحب لللازانيا وصديقه المرح",
    scene: "kitchen-chase",
    palette: ["#ffedd5", "#f97316", "#7c2d12"],
    characters: {
      a: { nameEn: "Garfield", nameAr: "غارفيلد", shirt: "#f97316", hair: "#ea580c", skin: "#fb923c", pitch: 0.92, kind: "cat", accessory: "none" },
      b: { nameEn: "Odie", nameAr: "أودي", shirt: "#facc15", hair: "#78350f", skin: "#fde047", pitch: 1.18, kind: "dog", accessory: "none" },
    },
    scenesAr: ["صباح الاثنين الكسول", "صينية اللازانيا الساخنة", "القيلولة فوق الأريكة", "نزهة الحديقة المشمسة", "مطاردة الكرة الحمراء", "حوار القهوة الصباحية", "سر المطبخ الهادئ", "مفاجأة الدب بووكي", "مشاركة الوجبة الأخيرة", "المساء المريح في المنزل"],
    scenesEn: ["Sleepy Monday Morning", "Hot Lasagna Tray", "Sofa Afternoon Nap", "Sunny Garden Walk", "Red Ball Chase", "Morning Coffee Chat", "Quiet Kitchen Secret", "Teddy Pooky Surprise", "Sharing the Last Bite", "Cozy Evening at Home"],
    openers: [
      { speaker: "a", action: "think", en: "I really do not like Mondays, unless there is warm lasagna for lunch!", pron: "آي ريلي دو نوت لايك مَندايز، أنلِس ذير إز وورم لازانيا فور لَنتش!", ar: "لا أحب أيام الاثنين حقاً، إلا إذا كان هناك لازانيا دافئة على الغداء!" },
      { speaker: "b", action: "happy", en: "Woof! Come outside and play catch in the bright sunshine!", pron: "ووف! كَم آوتسايد أند بلاي كاتش إن ذَ برايت صَنشاين!", ar: "هوهو! تعال إلى الخارج والعب التقاط الكرة تحت الشمس المشرقة!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Okay, you win—maybe Mondays are pretty good with a friend around!", pron: "أوكاي، يو وِن—ميبي مَندايز آر برِتي غود وِذ أ فريند أراوند!", ar: "حسناً، لقد فزت—ربما تكون أيام الاثنين جميلة بوجود صديق!" },
    ],
  },
  {
    id: "dexter-lab",
    nameAr: "مختبر دكستر",
    nameEn: "Dexter's Laboratory",
    taglineAr: "مغامرات العلوم والاختراعات في المختبر السري",
    scene: "minion-lab",
    palette: ["#e0e7ff", "#4f46e5", "#1e1b4b"],
    characters: {
      a: { nameEn: "Dexter", nameAr: "دكستر", shirt: "#f8fafc", hair: "#ea580c", skin: "#f5cfa8", pitch: 1.06, kind: "human", accessory: "glasses" },
      b: { nameEn: "Dee Dee", nameAr: "ديدي", shirt: "#f472b6", hair: "#facc15", skin: "#f6d3b2", pitch: 1.24, kind: "human", accessory: "bow" },
    },
    scenesAr: ["الباب السري خلف المكتبة", "ما الذي يفعله هذا الزر؟", "تجربة المصباح المضيء", "تنظيم أدوات المختبر", "المسابقة العلمية بالمدرسة", "ابتكار الروبوت المساعد", "الرقص بين الأنابيب الملونة", "اكتشاف الطاقة النظيفة", "تعلم نطق كلمة: أومليت", "نهاية التجربة بنجاح"],
    scenesEn: ["Secret Door Behind Bookshelf", "What Does This Button Do?", "Glowing Lamp Experiment", "Sorting Lab Tools", "School Science Fair", "Helper Robot Invention", "Dancing in the Lab", "Clean Energy Discovery", "French Phrase Lesson", "Successful Lab Test"],
    openers: [
      { speaker: "a", action: "examine", en: "Welcome to my secret science laboratory! Please do not touch the red button!", pron: "ويلكَم تو ماي سيكرِت سايَنس لابوراتوري! بليز دو نوت تَتش ذَ ريد بَتِن!", ar: "أهلاً بك في مختبري العلمي السري! من فضلك لا تلمس الزر الأحمر!" },
      { speaker: "b", action: "happy", en: "Ooh, what does this shiny blue button do? Look at the sparks!", pron: "أوه، وات دَز ذِس شايني بلو بَتِن دو؟ لُك أت ذَ سباركس!", ar: "أوه، ماذا يفعل هذا الزر الأزرق اللامع؟ انظر إلى الشرارات!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Amazing! Your curiosity actually helped fix my science project!", pron: "أميزينغ! يور كيوريوسِتي أكتشوالي هيلبد فِكس ماي سايَنس بروجِكت!", ar: "مذهل! فضولك ساعد فعلاً في إصلاح مشروعي العلمي!" },
    ],
  },
  {
    id: "powerpuff",
    nameAr: "فتيات القوة",
    nameEn: "The Powerpuff Girls",
    taglineAr: "القوة والذكاء واللطف في حماية تاونسفيل",
    scene: "hero-rooftop",
    palette: ["#fce7f3", "#ec4899", "#831843"],
    characters: {
      a: { nameEn: "Blossom", nameAr: "بلوسوم", shirt: "#ec4899", hair: "#ea580c", skin: "#f6d3b2", pitch: 1.18, kind: "hero", accessory: "bow" },
      b: { nameEn: "Bubbles", nameAr: "بابلز", shirt: "#38bdf8", hair: "#facc15", skin: "#f6d3b2", pitch: 1.28, kind: "hero", accessory: "none" },
    },
    scenesAr: ["نداء الهاتف الساخن", "السكر والتوابل وكل شيء لطيف", "إنقاذ مدينة تاونسفيل", "الرسومات الملونة في الروضة", "التعاون الثلاثي السريع", "المختبر المشرق للأستاذ", "التحدي ضد الروبوت", "قوة اللطف والابتسامة", "سماء المدينة الوردية", "ومرة أخرى تم إنقاذ اليوم!"],
    scenesEn: ["Townsville Hotline Call", "Sugar, Spice, Everything Nice", "Saving Townsville City", "Kindergarten Art Class", "Fast Trio Teamwork", "Professor's Bright Lab", "Robot Rescue Mission", "Power of Kindness", "Pink City Sunset", "The Day Is Saved Again!"],
    openers: [
      { speaker: "a", action: "point", en: "The hotline is ringing! Townsville needs our help right now!", pron: "ذَ هوتلاين إز رينغينغ! تاونسفِل نيدز آور هيلب رايت ناو!", ar: "الخط الساخن يرن! مدينة تاونسفيل تحتاج لمساعدتنا حالاً!" },
      { speaker: "b", action: "happy", en: "Let us fly up together and solve the problem with kindness and speed!", pron: "لِت أس فلاي أب توغيذَر أند سولف ذَ بروبلم وِذ كايندنِس أند سبيد!", ar: "هيا نحلق معاً ونحل المشكلة باللطف والسرعة!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "And so once again, the day is saved thanks to teamwork!", pron: "أند سو وَنس أغين، ذَ داي إز سيفد ثانكس تو تيمويرك!", ar: "وهكذا مرة أخرى، تم إنقاذ اليوم بفضل العمل الجماعي!" },
    ],
  },
  {
    id: "ducktales",
    nameAr: "قصص بطوطية",
    nameEn: "DuckTales",
    taglineAr: "البحث عن الكنوز حول العالم مع العم دهب",
    scene: "magic-bazaar",
    palette: ["#fef08a", "#ca8a04", "#451a03"],
    characters: {
      a: { nameEn: "Scrooge", nameAr: "العم دهب", shirt: "#dc2626", hair: "#ffffff", skin: "#f8fafc", pitch: 0.88, kind: "duck", accessory: "hat" },
      b: { nameEn: "Huey", nameAr: "زيزو", shirt: "#ef4444", hair: "#ffffff", skin: "#f8fafc", pitch: 1.22, kind: "duck", accessory: "hat" },
    },
    scenesAr: ["حل لغز الهرم القديم", "خزنة العملات الذهبية", "قراءة كتاب الكشافة", "رحلة الطائرة المائية", "تحدي الجزيرة المفقودة", "العمل بذكاء لا بمشقة", "الكنز الحقيقي هو العائلة", "المساء في القصر", "خريطة الكنز السرية", "العودة إلى داكبيرغ"],
    scenesEn: ["Old Pyramid Puzzle", "The Golden Money Bin", "Junior Woodchuck Guidebook", "Seaplane Expedition", "Lost Island Adventure", "Work Smarter Not Harder", "Family Is the Real Treasure", "Evening at the Manor", "Secret Treasure Map", "Return to Duckburg"],
    openers: [
      { speaker: "a", action: "talk", en: "Work smarter, not harder! Check the clues in your guidebook first!", pron: "ويرك سمارتَر، نوت هاردَر! تشيك ذَ كلوز إن يور غايدبوك فِيرست!", ar: "اعمل بذكاء لا بمشقة! تحقق من الأدلة في دليلك أولاً!" },
      { speaker: "b", action: "happy", en: "Look! The guidebook shows a secret door behind the golden statue!", pron: "لُك! ذَ غايدبوك شوز أ سيكرِت دور بيهايند ذَ غولدِن ستاتشو!", ar: "انظر! يوضح الدليل وجود باب سري خلف التمثال الذهبي!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Good job, lads! Family is the greatest fortune in the world!", pron: "غود جوب، لادز! فامِلي إز ذَ غريتِست فورتشَن إن ذَ ويرلد!", ar: "عمل رائع يا أولاد! العائلة هي أعظم ثروة في العالم!" },
    ],
  },
  {
    id: "wizard-oz",
    nameAr: "ساحر أوز",
    nameEn: "Wizard of Oz",
    taglineAr: "طريق الطوب الأصفر والبحث عن القلب والشجاعة والحكمة",
    scene: "candy-kingdom",
    palette: ["#fef08a", "#16a34a", "#14532d"],
    characters: {
      a: { nameEn: "Dorothy", nameAr: "دوروثي", shirt: "#0284c7", hair: "#78350f", skin: "#f6d3b2", pitch: 1.15, kind: "human", accessory: "bow" },
      b: { nameEn: "Lion", nameAr: "الأسد", shirt: "#d97706", hair: "#b45309", skin: "#fbbf24", pitch: 0.9, kind: "lion", accessory: "none" },
    },
    scenesAr: ["طريق الطوب الأصفر", "مدينة الزمرد الخضراء", "الكلب الصغير توتو", "اكتشاف الشجاعة الداخلية", "حقول الخشخاش الهادئة", "درس القلب الطيب", "صندوق الحكمة العتيق", "قوس قزح فوق المزرعة", "رحلة المنطاد العالي", "لا مكان أجمل من البيت"],
    scenesEn: ["Yellow Brick Road", "Green Emerald City", "Little Dog Toto", "Finding Inner Courage", "Quiet Flower Meadows", "Lesson of a Kind Heart", "Old Box of Wisdom", "Rainbow Over the Farm", "High Balloon Flight", "No Place Like Home"],
    openers: [
      { speaker: "a", action: "point", en: "Follow the yellow brick road! It leads straight to the Emerald City!", pron: "فولو ذَ يلو برِك رود! إت ليدز ستريت تو ذَ إميرالد سِتي!", ar: "اتبع طريق الطوب الأصفر! إنه يقود مباشرة إلى مدينة الزمرد!" },
      { speaker: "b", action: "talk", en: "Every step we take together shows we already had courage inside!", pron: "إيفري ستِب وي تيك توغيذَر شوز وي أولريدي هاد كَرِج إنسايد!", ar: "كل خطوة نخطوها معاً تُظهر أننا كنا نملك الشجاعة في داخلنا!" },
    ],
    closers: [
      { speaker: "a", action: "happy", en: "There really is no place like home with the people you love!", pron: "ذير ريلي إز نو بليس لايك هوم وِذ ذَ بيبُل يو لَف!", ar: "لا يوجد حقاً مكان مثل البيت مع الأشخاص الذين تحبهم!" },
    ],
  },
  {
    id: "wander",
    nameAr: "وندر أوفر يوندر",
    nameEn: "Wander Over Yonder",
    taglineAr: "مغامرات الكواكب ونشر الصداقة عبر المجرة",
    scene: "starship",
    palette: ["#ede9fe", "#7c3aed", "#1e1b4b"],
    characters: {
      a: { nameEn: "Wander", nameAr: "واندر", shirt: "#f97316", hair: "#ea580c", skin: "#fb923c", pitch: 1.15, kind: "human", accessory: "hat" },
      b: { nameEn: "Sylvia", nameAr: "سيلفيا", shirt: "#2563eb", hair: "#1d4ed8", skin: "#60a5fa", pitch: 0.94, kind: "dragon", accessory: "none" },
    },
    scenesAr: ["النزول على كوكب جديد", "القبعة المليئة بالهدايا", "العزف تحت السماء البنفسجية", "مساعدة المسافرين في المحطة", "السباق بين النجوم", "قهوة الفضاء الساخنة", "رسالة الابتسامة الصادقة", "العبور عبر حزام الكويكبات", "حفل الكواكب السعيد", "رحلة غدٍ الجديدة"],
    scenesEn: ["Landing on a New Planet", "Hat Full of Helpful Gifts", "Music Under Purple Sky", "Helping Space Travelers", "Starlight Race", "Hot Space Cocoa", "Genuine Smile Message", "Asteroid Belt Glide", "Happy Planet Party", "Tomorrow's New Orbit"],
    openers: [
      { speaker: "a", action: "wave", en: "Howdy friend! It never hurts to help someone smile across the galaxy!", pron: "هاودي فريند! إت نيفَر هيرتس تو هيلب صَموَن سمايل أكروس ذَ غالَكسي!", ar: "مرحباً يا صديق! لا يضر أبداً أن تساعد شخصاً على الابتسام عبر المجرة!" },
      { speaker: "b", action: "happy", en: "Hop on, buddy! Let us visit the next bright star before sundown!", pron: "هوب أون، بَدي! لِت أس فِزِت ذَ نِكست برايت ستار بيفور صَنداون!", ar: "اصعد يا صديقي! لنزر النجم الساطع القادم قبل الغروب!" },
    ],
    closers: [
      { speaker: "a", action: "wave", en: "Every planet has a new friend waiting to meet us!", pron: "إيفري بلانِت هاز أ نيو فريند ويتينغ تو ميت أس!", ar: "كل كوكب لديه صديق جديد ينتظر لقاءنا!" },
    ],
  },
];

const PART_ARCS_AR = [
  "بداية المشهد",
  "التعارف والانطلاق",
  "تطور الموقف",
  "الحوار الرئيسي",
  "فكرة ذكية",
  "المحاولة الأولى",
  "التعاون المشترك",
  "المفاجأة اللطيفة",
  "الحل السعيد",
  "خاتمة المشهد",
];

const PART_ARCS_EN = [
  "Scene Opening",
  "Setting Off",
  "Rising Action",
  "Main Dialogue",
  "Clever Idea",
  "First Attempt",
  "Teamwork Moment",
  "Sweet Surprise",
  "Happy Solution",
  "Scene Finale",
];

const SCENE_MODIFIERS_AR = [
  "الجزء الصباحي",
  "في وقت الظهيرة",
  "عند الغروب",
  "الإصدار الكلاسيكي",
  "المهمة السريعة",
  "نسخة المغامرة",
  "حوار الصداقة",
  "تحدي الذكاء",
  "رحلة الاستكشاف",
  "الفصل الذهبي",
  "نسخة العائلة",
  "رحلة التعلم",
  "مشهد المهارة",
  "نادي الأبطال",
  "قصة اليوم",
  "محطة المفاجآت",
  "النسخة المضيئة",
  "تحدي الفريق",
  "الطريق الجديد",
  "نسخة الإبداع",
  "دروس الحياة",
  "اللقاء الأول",
  "المساء الدافئ",
  "حكاية الشجاعة",
  "الختام السعيد",
];

const SCENE_MODIFIERS_EN = [
  "Morning Cut",
  "Midday Scene",
  "Sunset Edition",
  "Classic Cut",
  "Quick Mission",
  "Adventure Cut",
  "Friendship Cut",
  "Smart Challenge",
  "Explorer Cut",
  "Golden Chapter",
  "Family Edition",
  "Learning Cut",
  "Skill Scene",
  "Heroes Club",
  "Today's Tale",
  "Surprise Stop",
  "Bright Edition",
  "Team Challenge",
  "New Path",
  "Creative Cut",
  "Life Lesson",
  "First Meeting",
  "Warm Evening",
  "Courage Tale",
  "Happy Ending",
];

const ACTIONS: CartoonAction[] = ["wave", "talk", "point", "happy", "think", "examine", "drink", "type"];

export const TOTAL_EPISODES = 10000;
export const PARTS_PER_EPISODE = 10;
export const TOTAL_VIDEOS = TOTAL_EPISODES * PARTS_PER_EPISODE; // 100,000

function getFranchiseIndex(episodeIdx: number): { fIdx: number; localIdx: number } {
  const count = FRANCHISE_SEEDS.length;
  const fIdx = episodeIdx % count;
  const localIdx = Math.floor(episodeIdx / count);
  return { fIdx, localIdx };
}

const FRANCHISE_META_LIST: CartoonFranchiseMeta[] = FRANCHISE_SEEDS.map((f) => ({
  id: f.id,
  nameAr: f.nameAr,
  nameEn: f.nameEn,
  taglineAr: f.taglineAr,
  scene: f.scene,
  palette: f.palette,
  characters: f.characters,
}));

const LEGACY_MAP: Record<string, string> = {
  "morning-coffee": "ep-00001",
  "airport-checkin": "ep-00002",
  "shopping-market": "ep-00003",
  "taxi-ride": "ep-00004",
  "rainy-park": "ep-00005",
  "clinic-visit": "ep-00006",
  "restaurant-dinner": "ep-00007",
  "hotel-reception": "ep-00008",
  "pharmacy-advice": "ep-00009",
  "tech-standup": "ep-00010",
  "job-interview": "ep-00011",
  "project-pitch": "ep-00012",
};

function formatEpisodeId(idx: number): string {
  return `ep-${String(idx + 1).padStart(5, "0")}`;
}

function buildSummary(idx: number): CartoonEpisodeSummary {
  const { fIdx, localIdx } = getFranchiseIndex(idx);
  const f = FRANCHISE_SEEDS[fIdx];

  const baseSceneIdx = localIdx % f.scenesAr.length;
  const modIdx = Math.floor(localIdx / f.scenesAr.length);

  const sceneAr = f.scenesAr[baseSceneIdx];
  const sceneEn = f.scenesEn[baseSceneIdx];
  const modAr = SCENE_MODIFIERS_AR[modIdx % SCENE_MODIFIERS_AR.length];
  const modEn = SCENE_MODIFIERS_EN[modIdx % SCENE_MODIFIERS_EN.length];

  const level = Math.min(3, Math.floor((idx * 4) / TOTAL_EPISODES)) as 0 | 1 | 2 | 3;
  // Deterministic realistic total duration across 10 clips (each clip 21-29s -> ~240s total)
  const totalDurationSec = 220 + ((idx * 17 + localIdx * 7) % 65);

  return {
    id: formatEpisodeId(idx),
    index: idx + 1,
    franchiseId: f.id,
    franchiseAr: f.nameAr,
    franchiseEn: f.nameEn,
    level,
    title: `${f.nameEn}: ${sceneEn} — ${modEn}`,
    arabicTitle: `${f.nameAr}: ${sceneAr} (${modAr})`,
    descriptionAr: `${f.taglineAr} · ١٠ مقاطع فيديو متتالية بمدة ٢٠–٣٠ ثانية لكل مقطع مع الترجمة والنطق.`,
    scene: f.scene,
    palette: f.palette,
    characters: f.characters,
    partCount: PARTS_PER_EPISODE,
    totalDurationSec,
  };
}

// Prebuild 10,000 lightweight summaries in memory (<3MB, <15ms startup)
const ALL_SUMMARIES: CartoonEpisodeSummary[] = Array.from(
  { length: TOTAL_EPISODES },
  (_, idx) => buildSummary(idx),
);

const SUMMARY_BY_ID = new Map<string, { idx: number; summary: CartoonEpisodeSummary }>(
  ALL_SUMMARIES.map((s, idx) => [s.id, { idx, summary: s }]),
);

const BANNED_WORD_RE = /\b(kill|killed|shoot|shot|gun|die|died|dead|death|hell|drunk|gay|smoke|wine|beer|alcohol|war|hate|murder|blood|suicide|prison|bomb|knife|stab|drug|drugs|sex|naked)\b/i;

export function buildCleanCartoonSentencePool(rawSentences: SourceSentence[]): SourceSentence[][] {
  const buckets: SourceSentence[][] = [[], [], [], []];
  for (const s of rawSentences) {
    if (!s.text || !s.meaning || !s.pron) continue;
    if (s.text.length < 8 || s.text.length > 95) continue;
    if (BANNED_WORD_RE.test(s.text)) continue;
    const lvl = Math.min(3, Math.max(0, s.level));
    buckets[lvl].push(s);
  }
  return buckets;
}

function estimateSpeechSeconds(text: string): number {
  const words = text.trim().split(/\s+/).length;
  return Math.max(3.5, Math.min(7.5, 2.2 + words * 0.42));
}

function buildPartLines(
  franchise: FranchiseSeed,
  episodeIdx: number,
  partIdx: number,
  level: 0 | 1 | 2 | 3,
  sentenceBuckets: SourceSentence[][],
): { lines: CartoonLine[]; durationSec: number } {
  const pool = sentenceBuckets[level].length > 50 ? sentenceBuckets[level] : sentenceBuckets[0];
  const altPool = sentenceBuckets[(level + 1) % 4].length > 50 ? sentenceBuckets[(level + 1) % 4] : pool;

  // Pick 4 or 5 lines for a natural 20-30s cartoon clip
  const rawEntries: Array<{
    speaker: "a" | "b";
    action: CartoonAction;
    en: string;
    pron: string;
    ar: string;
  }> = [];

  if (partIdx === 0) {
    const opener = franchise.openers[(episodeIdx + partIdx) % franchise.openers.length];
    rawEntries.push(opener);
  } else if (partIdx === 9) {
    const opener = franchise.openers[(episodeIdx + 1) % franchise.openers.length];
    rawEntries.push(opener);
  }

  const neededFromPool = partIdx === 0 || partIdx === 9 ? 3 : 4;
  const baseSeed = episodeIdx * 101 + partIdx * 37 + 13;

  for (let k = 0; k < neededFromPool; k++) {
    const targetPool = k % 2 === 0 ? pool : altPool;
    const pickIdx = (baseSeed + k * 7919 + episodeIdx * 17) % targetPool.length;
    const sent = targetPool[pickIdx];
    const prevSpeaker = rawEntries.length > 0 ? rawEntries[rawEntries.length - 1].speaker : "b";
    const speaker: "a" | "b" = prevSpeaker === "a" ? "b" : "a";
    const action = ACTIONS[(episodeIdx + partIdx + k) % ACTIONS.length];
    rawEntries.push({
      speaker,
      action,
      en: sent.text,
      pron: sent.pron,
      ar: sent.meaning,
    });
  }

  if (partIdx === 9) {
    const closer = franchise.closers[episodeIdx % franchise.closers.length];
    rawEntries.push(closer);
  } else if (rawEntries.length < 5) {
    // Add a 5th conversational beat from openers/closers or pool for rich 20-30s pacing
    const extraSent = pool[(baseSeed + 5 * 3571) % pool.length];
    const prevSpeaker = rawEntries[rawEntries.length - 1].speaker;
    rawEntries.push({
      speaker: prevSpeaker === "a" ? "b" : "a",
      action: ACTIONS[(episodeIdx + partIdx + 5) % ACTIONS.length],
      en: extraSent.text,
      pron: extraSent.pron,
      ar: extraSent.meaning,
    });
  }

  // Scale line durations smoothly so every clip is strictly between 20 and 30 seconds
  const weights = rawEntries.map((r) => estimateSpeechSeconds(r.en));
  const rawTotal = weights.reduce((a, b) => a + b, 0);
  const targetDuration = 21 + ((episodeIdx * 7 + partIdx * 3) % 9); // 21s to 29s

  let cursor = 0;
  const lines: CartoonLine[] = rawEntries.map((entry, idx) => {
    const seg = Number(((weights[idx] / rawTotal) * targetDuration).toFixed(1));
    const startSec = Number(cursor.toFixed(1));
    const endSec =
      idx === rawEntries.length - 1
        ? targetDuration
        : Number((cursor + seg).toFixed(1));
    cursor = endSec;
    return {
      startSec,
      endSec,
      speaker: entry.speaker,
      action: entry.action,
      en: entry.en,
      pron: entry.pron,
      ar: entry.ar,
    };
  });

  return { lines, durationSec: targetDuration };
}

export function getCartoonsList(opts: {
  franchise?: string;
  level?: number;
  search?: string;
  page?: number;
  pageSize?: number;
}): CartoonsListResponse {
  const franchise = opts.franchise ?? "all";
  const level = typeof opts.level === "number" ? opts.level : -1;
  const search = (opts.search ?? "").trim().toLowerCase();
  const pageSize = Math.min(40, Math.max(6, opts.pageSize ?? 20));
  const page = Math.max(0, opts.page ?? 0);

  let pool = ALL_SUMMARIES;
  if (franchise && franchise !== "all") {
    pool = pool.filter((item) => item.franchiseId === franchise);
  }
  if (level >= 0 && level <= 3) {
    pool = pool.filter((item) => item.level === level);
  }
  if (search) {
    const numMatch = /^\d+$/.test(search) ? Number(search) : -1;
    pool = pool.filter(
      (item) =>
        item.index === numMatch ||
        item.arabicTitle.toLowerCase().includes(search) ||
        item.title.toLowerCase().includes(search) ||
        item.franchiseAr.toLowerCase().includes(search) ||
        item.franchiseEn.toLowerCase().includes(search),
    );
  }

  const total = pool.length;
  const items = pool.slice(page * pageSize, (page + 1) * pageSize);

  return {
    items,
    total,
    totalEpisodes: TOTAL_EPISODES,
    totalVideos: TOTAL_VIDEOS,
    page,
    pageSize,
    franchises: FRANCHISE_META_LIST,
    levelCounts: [2500, 2500, 2500, 2500],
  };
}

export function getCartoonEpisodeById(
  rawId: string,
  sentenceBuckets: SourceSentence[][],
): CartoonEpisodeFull | null {
  const resolvedId = LEGACY_MAP[rawId] ?? rawId;
  const found = SUMMARY_BY_ID.get(resolvedId);
  if (!found) return null;

  const { idx, summary } = found;
  const { fIdx } = getFranchiseIndex(idx);
  const franchise = FRANCHISE_SEEDS[fIdx];

  let totalDur = 0;
  const parts: CartoonVideoPart[] = Array.from({ length: PARTS_PER_EPISODE }, (_, partIdx) => {
    const { lines, durationSec } = buildPartLines(
      franchise,
      idx,
      partIdx,
      summary.level,
      sentenceBuckets,
    );
    totalDur += durationSec;
    return {
      partNumber: partIdx + 1,
      partTitleAr: `الفيديو ${partIdx + 1}: ${PART_ARCS_AR[partIdx]}`,
      partTitleEn: `Video ${partIdx + 1}: ${PART_ARCS_EN[partIdx]}`,
      durationSec,
      lines,
    };
  });

  return {
    ...summary,
    totalDurationSec: totalDur,
    parts,
  };
}
