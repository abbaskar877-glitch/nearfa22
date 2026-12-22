export interface CoreWordGuide {
  posAr: string;
  betterGloss?: string;
  explanation: string;
  examples: Array<{ target: string; gloss: string }>;
}

export const CORE_STAGE_WORD_GUIDES: Record<string, CoreWordGuide> = {
  the: {
    posAr: "أداة تعريف",
    explanation: "تُستخدم قبل الاسم لتعريفه مثل «الـ» في العربية.",
    examples: [
      { target: "Open the door.", gloss: "افتح الباب." },
      { target: "The book is on the table.", gloss: "الكتاب على الطاولة." },
      { target: "Where is the key?", gloss: "أين المفتاح؟" },
    ],
  },
  of: {
    posAr: "حرف جر",
    explanation: "تُستخدم للربط بين كلمتين بمعنى «من» أو للدلالة على الملكية.",
    examples: [
      { target: "A glass of water.", gloss: "كوب من الماء." },
      { target: "A cup of tea.", gloss: "فنجان من الشاي." },
      { target: "The name of the street.", gloss: "اسم الشارع." },
    ],
  },
  and: {
    posAr: "أداة ربط",
    explanation: "تعني «و» وتُستخدم لربط كلمتين أو جملتين معاً.",
    examples: [
      { target: "Tea and coffee.", gloss: "شاي وقهوة." },
      { target: "Bread and cheese.", gloss: "خبز وجبن." },
      { target: "You and I are friends.", gloss: "أنت وأنا أصدقاء." },
    ],
  },
  to: {
    posAr: "حرف جر",
    explanation: "تعني «إلى» للاتجاه نحو مكان أو شخص، وتأتي قبل الفعل بمعنى «أن».",
    examples: [
      { target: "I go to school.", gloss: "أذهب إلى المدرسة." },
      { target: "Walk to the door.", gloss: "امشِ إلى الباب." },
      { target: "Talk to your friend.", gloss: "تحدث إلى صديقك." },
    ],
  },
  in: {
    posAr: "حرف جر",
    explanation: "تعني «في» للدلالة على الوجود داخل مكان أو وقت معين.",
    examples: [
      { target: "I am in the room.", gloss: "أنا في الغرفة." },
      { target: "The pen is in my bag.", gloss: "القلم في حقيبتي." },
      { target: "We live in a big city.", gloss: "نحن نعيش في مدينة كبيرة." },
    ],
  },
  for: {
    posAr: "حرف جر",
    explanation: "تعني «لـ» أو «من أجل» شخص أو غرض أو مدة زمنية.",
    examples: [
      { target: "This gift is for you.", gloss: "هذه الهدية لك." },
      { target: "Thank you for your help.", gloss: "شكراً لك على مساعدتك." },
      { target: "Wait for five minutes.", gloss: "انتظر لمدة خمس دقائق." },
    ],
  },
  is: {
    posAr: "فعل مساعد",
    betterGloss: "يكون (للمفرد)",
    explanation: "تُستخدم مع المفرد (he / she / it) لوصف الحال، أو في بداية السؤال بمعنى «هل».",
    examples: [
      { target: "He is my brother.", gloss: "هو أخي." },
      { target: "The weather is nice today.", gloss: "الطقس جميل اليوم." },
      { target: "Is she at home?", gloss: "هل هي في البيت؟" },
    ],
  },
  on: {
    posAr: "حرف جر",
    explanation: "تعني «على / فوق» شيء ملامس له، أو تُستخدم مع أيام الأسبوع.",
    examples: [
      { target: "The phone is on the desk.", gloss: "الهاتف على المكتب." },
      { target: "Sit on this chair.", gloss: "اجلس على هذا الكرسي." },
      { target: "See you on Monday.", gloss: "أراك يوم الإثنين." },
    ],
  },
  that: {
    posAr: "اسم إشارة",
    explanation: "تعني «ذلك / تلك» للإشارة لشيء مفرد بعيد عنك.",
    examples: [
      { target: "That house is big.", gloss: "ذلك المنزل كبير." },
      { target: "Who is that man?", gloss: "من ذلك الرجل؟" },
      { target: "I like that color.", gloss: "أحب ذلك اللون." },
    ],
  },
  by: {
    posAr: "حرف جر",
    explanation: "تعني «بـ / بواسطة» عند ذكر وسيلة النقل أو الطريقة، أو «بجانب».",
    examples: [
      { target: "I go to work by bus.", gloss: "أذهب للعمل بالحافلة." },
      { target: "Sit by the window.", gloss: "اجلس بجانب النافذة." },
      { target: "Pay by card, please.", gloss: "ادفع بالبطاقة، من فضلك." },
    ],
  },
  this: {
    posAr: "اسم إشارة",
    explanation: "تعني «هذا / هذه» للإشارة لشيء مفرد قريب منك.",
    examples: [
      { target: "This book is easy.", gloss: "هذا الكتاب سهل." },
      { target: "This is my friend.", gloss: "هذا صديقي." },
      { target: "I want this shirt.", gloss: "أريد هذا القميص." },
    ],
  },
  with: {
    posAr: "حرف جر",
    explanation: "تعني «مع» للدلالة على الصحبة أو استخدام أداة.",
    examples: [
      { target: "I drink tea with sugar.", gloss: "أشرب الشاي مع السكر." },
      { target: "Walk with me.", gloss: "امشِ معي." },
      { target: "Write with a pen.", gloss: "اكتب بالقلم." },
    ],
  },
  you: {
    posAr: "ضمير",
    explanation: "تعني «أنت / أنتِ / أنتم» للمخاطب المفرد والجمع.",
    examples: [
      { target: "You are very kind.", gloss: "أنت لطيف جداً." },
      { target: "How are you today?", gloss: "كيف حالك اليوم؟" },
      { target: "I can help you.", gloss: "أستطيع مساعدتك." },
    ],
  },
  it: {
    posAr: "ضمير",
    betterGloss: "هو / هي (لغير العاقل)",
    explanation: "ضمير يُستخدم بدلاً من الاسم المفرد غير العاقل (شيء أو حيوان أو فكرة).",
    examples: [
      { target: "It is a new car.", gloss: "إنها سيارة جديدة." },
      { target: "It is cold outside.", gloss: "الجو بارد في الخارج." },
      { target: "Put it on the table.", gloss: "ضعه على الطاولة." },
    ],
  },
  not: {
    posAr: "أداة نفي",
    explanation: "كلمة نفي تعني «ليس / لا» وتأتي بعد الفعل المساعد لنفي الجملة.",
    examples: [
      { target: "I am not tired.", gloss: "أنا لست متعباً." },
      { target: "It is not far from here.", gloss: "المكان ليس بعيداً من هنا." },
      { target: "Do not worry.", gloss: "لا تقلق." },
    ],
  },
  or: {
    posAr: "أداة ربط",
    explanation: "تعني «أو» للتخيير بين شيئين أو أكثر.",
    examples: [
      { target: "Tea or coffee?", gloss: "شاي أم قهوة؟" },
      { target: "Black or white?", gloss: "أسود أم أبيض؟" },
      { target: "Call today or tomorrow.", gloss: "اتصل اليوم أو غداً." },
    ],
  },
  be: {
    posAr: "فعل",
    betterGloss: "يكون / كن",
    explanation: "تعني «يكون»، وتُستخدم للوصف أو في الأمر بمعنى «كن».",
    examples: [
      { target: "Be careful on the road.", gloss: "كن حذراً في الطريق." },
      { target: "Be happy every day.", gloss: "كن سعيداً كل يوم." },
      { target: "I will be ready soon.", gloss: "سأكون جاهزاً قريباً." },
    ],
  },
  are: {
    posAr: "فعل مساعد",
    betterGloss: "تكون / يكونون (للجمع)",
    explanation: "تُستخدم مع (you / we / they)، وفي بداية السؤال تعني «هل».",
    examples: [
      { target: "We are ready now.", gloss: "نحن جاهزون الآن." },
      { target: "They are good students.", gloss: "هم طلاب جيدون." },
      { target: "Are you hungry?", gloss: "هل أنت جائع؟" },
    ],
  },
  from: {
    posAr: "حرف جر",
    explanation: "تعني «من» للدلالة على مصدر الشيء أو بداية المكان أو الوقت.",
    examples: [
      { target: "I am from Iraq.", gloss: "أنا من العراق." },
      { target: "A letter from my friend.", gloss: "رسالة من صديقي." },
      { target: "We work from nine to five.", gloss: "نعمل من التاسعة إلى الخامسة." },
    ],
  },
  at: {
    posAr: "حرف جر",
    explanation: "تعني «في / عند» وتُستخدم مع الساعات والأماكن المحددة مثل البيت والعمل.",
    examples: [
      { target: "She is at home.", gloss: "هي في البيت." },
      { target: "Meet me at the door.", gloss: "قابلني عند الباب." },
      { target: "We eat dinner at seven.", gloss: "نتناول العشاء عند السابعة." },
    ],
  },
  as: {
    posAr: "حرف جر / ربط",
    betterGloss: "مثل / كـ",
    explanation: "تعني «كـ» أو «مثل» عند التشبيه أو ذكر الوظيفة.",
    examples: [
      { target: "He works as a teacher.", gloss: "هو يعمل كمعلم." },
      { target: "White as snow.", gloss: "أبيض كالثلج." },
      { target: "Do it as I showed you.", gloss: "افعلها كما أريتك." },
    ],
  },
  your: {
    posAr: "صفة ملكية",
    betterGloss: "خاصتك / لك",
    explanation: "توضع قبل الاسم للدلالة على أنه ملك للشخص المخاطَب (أنت).",
    examples: [
      { target: "What is your name?", gloss: "ما اسمك؟" },
      { target: "Wash your hands.", gloss: "اغسل يديك." },
      { target: "Here is your phone.", gloss: "هذا هاتفك." },
    ],
  },
  all: {
    posAr: "محدد كمية",
    explanation: "تعني «كل / جميع» وتُستخدم قبل الجمع أو للدلالة على الكمال.",
    examples: [
      { target: "All students are here.", gloss: "كل الطلاب هنا." },
      { target: "We stayed home all day.", gloss: "بقينا في البيت طوال اليوم." },
      { target: "All is well.", gloss: "كل شيء بخير." },
    ],
  },
  have: {
    posAr: "فعل",
    betterGloss: "يملك / لديه",
    explanation: "فعل أساسي يعني «يملك» أو «لديه»، ويُستخدم أيضاً مع الطعام والشراب بمعنى «يتناول».",
    examples: [
      { target: "I have a blue pen.", gloss: "لديّ قلم أزرق." },
      { target: "Do you have time?", gloss: "هل لديك وقت؟" },
      { target: "Let us have breakfast.", gloss: "لنتناول الفطور." },
    ],
  },
  we: {
    posAr: "ضمير",
    explanation: "تعني «نحن» للمتكلم مع مجموعة.",
    examples: [
      { target: "We live together.", gloss: "نحن نعيش معاً." },
      { target: "We study English.", gloss: "نحن ندرس الإنجليزية." },
      { target: "We love our family.", gloss: "نحن نحب عائلتنا." },
    ],
  },
  they: {
    posAr: "ضمير",
    explanation: "تعني «هم / هنّ» للجمع الغائب.",
    examples: [
      { target: "They are my neighbors.", gloss: "هم جيراني." },
      { target: "They work in the city.", gloss: "هم يعملون في المدينة." },
      { target: "They play football.", gloss: "هم يلعبون كرة القدم." },
    ],
  },
  he: {
    posAr: "ضمير",
    explanation: "تعني «هو» للمفرد المذكر الغائب.",
    examples: [
      { target: "He is my teacher.", gloss: "هو معلمي." },
      { target: "He drinks coffee daily.", gloss: "هو يشرب القهوة يومياً." },
      { target: "He speaks clearly.", gloss: "هو يتكلم بوضوح." },
    ],
  },
  she: {
    posAr: "ضمير",
    explanation: "تعني «هي» للمفرد المؤنث الغائب.",
    examples: [
      { target: "She is a good doctor.", gloss: "هي طبيبة جيدة." },
      { target: "She reads every night.", gloss: "هي تقرأ كل ليلة." },
      { target: "She likes fresh fruit.", gloss: "هي تحب الفاكهة الطازجة." },
    ],
  },
  my: {
    posAr: "صفة ملكية",
    betterGloss: "خاصتي / لي",
    explanation: "توضع قبل الاسم للدلالة على أنه ملكي أنا (مثل ياء الملكية في العربية).",
    examples: [
      { target: "This is my house.", gloss: "هذا بيتي." },
      { target: "My bag is heavy.", gloss: "حقيبتي ثقيلة." },
      { target: "My brother lives here.", gloss: "أخي يعيش هنا." },
    ],
  },
  his: {
    posAr: "صفة ملكية",
    betterGloss: "خاصته / له",
    explanation: "توضع قبل الاسم للدلالة على أنه ملك للمفرد المذكر (له).",
    examples: [
      { target: "His name is Tariq.", gloss: "اسمه طارق." },
      { target: "His car is clean.", gloss: "سيارته نظيفة." },
      { target: "Take his keys.", gloss: "خذ مفاتيحه." },
    ],
  },
  her: {
    posAr: "صفة ملكية",
    betterGloss: "خاصتها / لها",
    explanation: "توضع قبل الاسم للدلالة على أنه ملك للمفرد المؤنث (لها).",
    examples: [
      { target: "Her room is tidy.", gloss: "غرفتها مرتبة." },
      { target: "I know her sister.", gloss: "أعرف أختها." },
      { target: "Her voice is calm.", gloss: "صوتها هادئ." },
    ],
  },
  our: {
    posAr: "صفة ملكية",
    betterGloss: "خاصتنا / لنا",
    explanation: "توضع قبل الاسم للدلالة على أنه ملكنا نحن.",
    examples: [
      { target: "This is our school.", gloss: "هذه مدرستنا." },
      { target: "Our city is peaceful.", gloss: "مدينتنا هادئة." },
      { target: "We love our home.", gloss: "نحن نحب بيتنا." },
    ],
  },
  their: {
    posAr: "صفة ملكية",
    betterGloss: "خاصتهم / لهم",
    explanation: "توضع قبل الاسم للدلالة على أنه ملكهم هم.",
    examples: [
      { target: "Their house is near.", gloss: "بيتهم قريب." },
      { target: "What is their address?", gloss: "ما عنوانهم؟" },
      { target: "Their children are happy.", gloss: "أطفالهم سعداء." },
    ],
  },
  one: {
    posAr: "عدد",
    explanation: "الرقم واحد (1)، وتأتي أحياناً للإشارة لشيء واحد.",
    examples: [
      { target: "Give me one apple.", gloss: "أعطني تفاحة واحدة." },
      { target: "One ticket, please.", gloss: "تذكرة واحدة، من فضلك." },
      { target: "Wait one minute.", gloss: "انتظر دقيقة واحدة." },
    ],
  },
  two: {
    posAr: "عدد",
    explanation: "الرقم اثنان (2)، وحرف w فيه لا يُنطق.",
    examples: [
      { target: "I have two brothers.", gloss: "لديّ أخوان." },
      { target: "Two cups of tea.", gloss: "فنجانان من الشاي." },
      { target: "See you in two days.", gloss: "أراك بعد يومين." },
    ],
  },
  three: {
    posAr: "عدد",
    explanation: "الرقم ثلاثة (3).",
    examples: [
      { target: "Three books on the shelf.", gloss: "ثلاثة كتب على الرف." },
      { target: "The class starts at three.", gloss: "يبدأ الدرس الساعة الثالثة." },
      { target: "We need three chairs.", gloss: "نحتاج ثلاثة كراسٍ." },
    ],
  },
  four: {
    posAr: "عدد",
    explanation: "الرقم أربعة (4).",
    examples: [
      { target: "Four seasons in a year.", gloss: "أربعة فصول في السنة." },
      { target: "A table for four people.", gloss: "طاولة لأربعة أشخاص." },
      { target: "I woke up at four.", gloss: "استيقظت الساعة الرابعة." },
    ],
  },
  five: {
    posAr: "عدد",
    explanation: "الرقم خمسة (5).",
    examples: [
      { target: "Five fingers on one hand.", gloss: "خمسة أصابع في يد واحدة." },
      { target: "I work five days a week.", gloss: "أعمل خمسة أيام في الأسبوع." },
      { target: "Back in five minutes.", gloss: "أعود خلال خمس دقائق." },
    ],
  },
  yes: {
    posAr: "كلمة إجابة",
    explanation: "تعني «نعم» للموافقة أو التأكيد.",
    examples: [
      { target: "Yes, I agree with you.", gloss: "نعم، أتفق معك." },
      { target: "Yes, this is my bag.", gloss: "نعم، هذه حقيبتي." },
      { target: "Yes, please.", gloss: "نعم، من فضلك." },
    ],
  },
  no: {
    posAr: "كلمة نفي",
    explanation: "تعني «لا» للرفض، أو «لا يوجد» قبل الاسم.",
    examples: [
      { target: "No, thank you.", gloss: "لا، شكراً لك." },
      { target: "I have no time today.", gloss: "ليس لديّ وقت اليوم." },
      { target: "No problem at all.", gloss: "لا مشكلة على الإطلاق." },
    ],
  },
  hello: {
    posAr: "تحية",
    explanation: "تحية يومية لطيفة تعني «مرحباً / أهلاً».",
    examples: [
      { target: "Hello, how are you?", gloss: "مرحباً، كيف حالك؟" },
      { target: "Hello everyone!", gloss: "مرحباً بالجميع!" },
      { target: "Say hello to your family.", gloss: "سلّم على عائلتك." },
    ],
  },
  goodbye: {
    posAr: "تحية وداع",
    explanation: "تُقال عند المغادرة وتوديع الآخرين بمعنى «مع السلامة».",
    examples: [
      { target: "Goodbye, see you tomorrow.", gloss: "مع السلامة، أراك غداً." },
      { target: "She waved goodbye.", gloss: "لوّحت مودّعة." },
      { target: "Say goodbye before leaving.", gloss: "قل مع السلامة قبل المغادرة." },
    ],
  },
  please: {
    posAr: "عبارة طلب",
    explanation: "تُستخدم في بداية الطلب أو نهايته لتجعله مهذباً بمعنى «من فضلك».",
    examples: [
      { target: "Help me, please.", gloss: "ساعدني، من فضلك." },
      { target: "Please sit down.", gloss: "تفضّل بالجلوس." },
      { target: "Water, please.", gloss: "ماء، من فضلك." },
    ],
  },
  thank: {
    posAr: "فعل",
    betterGloss: "يشكر",
    explanation: "فعل يعني «يشكر»، وأشهر عبارة معه هي Thank you (شكراً لك).",
    examples: [
      { target: "Thank you very much.", gloss: "شكراً جزيلاً لك." },
      { target: "I want to thank you.", gloss: "أريد أن أشكرك." },
      { target: "Thank them for the meal.", gloss: "اشكرهم على الوجبة." },
    ],
  },
  sorry: {
    posAr: "صفة",
    explanation: "تُستخدم للاعتذار بأدب بمعنى «آسف / المعذرة».",
    examples: [
      { target: "I am sorry for the delay.", gloss: "أنا آسف على التأخير." },
      { target: "Sorry, I did not hear you.", gloss: "عذراً، لم أسمعك." },
      { target: "Do not feel sorry.", gloss: "لا تشعر بالأسف." },
    ],
  },
  welcome: {
    posAr: "تحية / صفة",
    explanation: "تعني «أهلاً بك» للترحيب، وتُقال في الرد على الشكر (You are welcome).",
    examples: [
      { target: "Welcome to our home.", gloss: "أهلاً بك في بيتنا." },
      { target: "You are always welcome.", gloss: "أهلاً بك دائماً." },
      { target: "A warm welcome.", gloss: "ترحيب حار." },
    ],
  },
  good: {
    posAr: "صفة",
    explanation: "صفة شائعة تعني «جيد / ممتاز» لوصف أي شيء إيجابي.",
    examples: [
      { target: "Good morning!", gloss: "صباح الخير!" },
      { target: "That is a good idea.", gloss: "هذه فكرة جيدة." },
      { target: "The food tastes good.", gloss: "طعم الطعام لذيذ." },
    ],
  },
  bad: {
    posAr: "صفة",
    explanation: "صفة تعني «سيء / غير جيد»، وهي عكس كلمة good.",
    examples: [
      { target: "Bad weather today.", gloss: "الطقس سيء اليوم." },
      { target: "Too much sugar is bad.", gloss: "الإكثار من السكر مضر." },
      { target: "That was a bad choice.", gloss: "كان ذلك خياراً سيئاً." },
    ],
  },
  big: {
    posAr: "صفة",
    explanation: "صفة تعني «كبير» في الحجم أو الأهمية.",
    examples: [
      { target: "They live in a big house.", gloss: "يعيشون في بيت كبير." },
      { target: "This box is too big.", gloss: "هذا الصندوق كبير جداً." },
      { target: "It is a big day for us.", gloss: "إنه يوم مهم بالنسبة لنا." },
    ],
  },
  small: {
    posAr: "صفة",
    explanation: "صفة تعني «صغير» في الحجم أو الكمية.",
    examples: [
      { target: "A small cup of coffee.", gloss: "فنجان قهوة صغير." },
      { target: "We have a small garden.", gloss: "لدينا حديقة صغيرة." },
      { target: "This shirt is too small.", gloss: "هذا القميص صغير جداً." },
    ],
  },
  hot: {
    posAr: "صفة",
    explanation: "تعني «حار / ساخن» للجو أو الطعام والمشروبات.",
    examples: [
      { target: "The tea is very hot.", gloss: "الشاي ساخن جداً." },
      { target: "It is hot in summer.", gloss: "الجو حار في الصيف." },
      { target: "I want a hot soup.", gloss: "أريد حساءً ساخناً." },
    ],
  },
  cold: {
    posAr: "صفة / اسم",
    betterGloss: "بارد / بَرْد",
    explanation: "تعني «بارد» للجو أو الماء، وهي عكس hot.",
    examples: [
      { target: "Drink some cold water.", gloss: "اشرب بعض الماء البارد." },
      { target: "My hands are cold.", gloss: "يداي باردتان." },
      { target: "Close the window, it is cold.", gloss: "أغلق النافذة، الجو بارد." },
    ],
  },
  new: {
    posAr: "صفة",
    explanation: "تعني «جديد» لشيء لم يُستخدم من قبل، وعكسها old.",
    examples: [
      { target: "I bought a new phone.", gloss: "اشتريت هاتفاً جديداً." },
      { target: "She started a new job.", gloss: "بدأت عملاً جديداً." },
      { target: "Happy New Year!", gloss: "سنة جديدة سعيدة!" },
    ],
  },
  old: {
    posAr: "صفة",
    explanation: "تعني «قديم» للأشياء أو «كبير في السن» للأشخاص.",
    examples: [
      { target: "This is an old building.", gloss: "هذا مبنى قديم." },
      { target: "How old are you?", gloss: "كم عمرك؟" },
      { target: "He met an old friend.", gloss: "قابل صديقاً قديماً." },
    ],
  },
  young: {
    posAr: "صفة",
    explanation: "تعني «شاب / صغير في السن» للأشخاص.",
    examples: [
      { target: "He is still young.", gloss: "هو لا يزال شاباً." },
      { target: "Young children love stories.", gloss: "الأطفال الصغار يحبون القصص." },
      { target: "She looks very young.", gloss: "تبدو صغيرة في السن." },
    ],
  },
  happy: {
    posAr: "صفة",
    explanation: "تعني «سعيد / مسرور» للتعبير عن الفرح والرضا.",
    examples: [
      { target: "I am happy to see you.", gloss: "أنا سعيد برؤيتك." },
      { target: "The kids look happy.", gloss: "الأطفال يبدون سعداء." },
      { target: "Have a happy day!", gloss: "أتمنى لك يوماً سعيداً!" },
    ],
  },
  sad: {
    posAr: "صفة",
    explanation: "تعني «حزين» وعكسها happy.",
    examples: [
      { target: "Why do you look sad?", gloss: "لماذا تبدو حزيناً؟" },
      { target: "It was a sad story.", gloss: "كانت قصة حزينة." },
      { target: "Do not be sad.", gloss: "لا تحزن." },
    ],
  },
  fast: {
    posAr: "صفة / ظرف",
    betterGloss: "سريع / بسرعة",
    explanation: "تعني «سريع» أو «بسرعة» في الحركة أو الإنجاز.",
    examples: [
      { target: "This train is very fast.", gloss: "هذا القطار سريع جداً." },
      { target: "He runs fast.", gloss: "هو يركض بسرعة." },
      { target: "Internet is fast here.", gloss: "الإنترنت سريع هنا." },
    ],
  },
  slow: {
    posAr: "صفة",
    explanation: "تعني «بطيء» وعكسها fast.",
    examples: [
      { target: "Please speak slowly.", gloss: "تكلّم ببطء من فضلك." },
      { target: "The traffic is slow today.", gloss: "المرور بطيء اليوم." },
      { target: "A slow walk in the park.", gloss: "مشي هادئ في الحديقة." },
    ],
  },
  easy: {
    posAr: "صفة",
    explanation: "تعني «سهل / بسيط» لعمل أو درس غير معقد.",
    examples: [
      { target: "This lesson is very easy.", gloss: "هذا الدرس سهل جداً." },
      { target: "The test was easy.", gloss: "الامتحان كان سهلاً." },
      { target: "It is easy to learn.", gloss: "من السهل تعلّمها." },
    ],
  },
  hard: {
    posAr: "صفة / ظرف",
    betterGloss: "صعب / بجدّ",
    explanation: "تعني «صعب / قاسٍ» أو «بجهد كبير» مثل work hard.",
    examples: [
      { target: "Work hard and you will succeed.", gloss: "اعمل بجد وستنجح." },
      { target: "This question is hard.", gloss: "هذا السؤال صعب." },
      { target: "The bread became hard.", gloss: "أصبح الخبز يابساً." },
    ],
  },
  morning: {
    posAr: "اسم",
    explanation: "تعني «الصباح»، أي أول النهار حتى الظهر.",
    examples: [
      { target: "Good morning, everyone.", gloss: "صباح الخير للجميع." },
      { target: "I walk every morning.", gloss: "أمشي كل صباح." },
      { target: "Call me in the morning.", gloss: "اتصل بي في الصباح." },
    ],
  },
  evening: {
    posAr: "اسم",
    explanation: "تعني «المساء»، أي الفترة بين العصر والليل.",
    examples: [
      { target: "Good evening!", gloss: "مساء الخير!" },
      { target: "We watch TV in the evening.", gloss: "نشاهد التلفاز في المساء." },
      { target: "See you this evening.", gloss: "أراك هذا المساء." },
    ],
  },
  night: {
    posAr: "اسم",
    explanation: "تعني «الليل»، وحرفا gh فيها صامتان لا يُنطقان.",
    examples: [
      { target: "Good night, sleep well.", gloss: "تصبح على خير، نوماً هنيئاً." },
      { target: "The stars shine at night.", gloss: "النجوم تلمع في الليل." },
      { target: "Did you sleep last night?", gloss: "هل نمت الليلة الماضية؟" },
    ],
  },
  today: {
    posAr: "ظرف زمان",
    explanation: "تعني «اليوم» الذي نحن فيه الآن.",
    examples: [
      { target: "What day is today?", gloss: "ما هو اليوم؟" },
      { target: "I am busy today.", gloss: "أنا مشغول اليوم." },
      { target: "Let us start today.", gloss: "لنبدأ اليوم." },
    ],
  },
  tomorrow: {
    posAr: "ظرف زمان",
    explanation: "تعني «غداً» أي اليوم الذي يأتي بعد اليوم.",
    examples: [
      { target: "See you tomorrow.", gloss: "أراك غداً." },
      { target: "I will travel tomorrow.", gloss: "سأسافر غداً." },
      { target: "Tomorrow is a holiday.", gloss: "غداً عطلة." },
    ],
  },
  yesterday: {
    posAr: "ظرف زمان",
    explanation: "تعني «أمس / البارحة» وتُستخدم مع الماضي.",
    examples: [
      { target: "I saw him yesterday.", gloss: "رأيته أمس." },
      { target: "It rained yesterday.", gloss: "أمطرت البارحة." },
      { target: "We arrived yesterday evening.", gloss: "وصلنا مساء أمس." },
    ],
  },
  eat: {
    posAr: "فعل",
    betterGloss: "يأكل",
    explanation: "فعل يعني «يأكل» الطعام.",
    examples: [
      { target: "I eat breakfast at eight.", gloss: "أتناول الفطور الساعة الثامنة." },
      { target: "Eat fresh vegetables.", gloss: "كل خضاراً طازجة." },
      { target: "Where shall we eat?", gloss: "أين سنأكل؟" },
    ],
  },
  drink: {
    posAr: "فعل / اسم",
    betterGloss: "يشرب / مشروب",
    explanation: "كفعل تعني «يشرب»، وكاسم تعني «مشروب».",
    examples: [
      { target: "Drink plenty of water.", gloss: "اشرب الكثير من الماء." },
      { target: "Would you like a cold drink?", gloss: "هل تريد مشروباً بارداً؟" },
      { target: "I drink coffee every morning.", gloss: "أشرب القهوة كل صباح." },
    ],
  },
  sleep: {
    posAr: "فعل / اسم",
    betterGloss: "ينام / نوم",
    explanation: "فعل يعني «ينام» أو اسم يعني «النوم».",
    examples: [
      { target: "Children need enough sleep.", gloss: "يحتاج الأطفال لنوم كافٍ." },
      { target: "I usually sleep early.", gloss: "أنام عادةً مبكراً." },
      { target: "Did you sleep well?", gloss: "هل نمت جيداً؟" },
    ],
  },
  walk: {
    posAr: "فعل / اسم",
    betterGloss: "يمشي / مشي",
    explanation: "تعني «يمشي» على قدميه أو «نزهة مشي».",
    examples: [
      { target: "I walk to work.", gloss: "أمشي إلى العمل." },
      { target: "Let us go for a walk.", gloss: "لنذهب في نزهة مشي." },
      { target: "Walk slowly on the stairs.", gloss: "امشِ ببطء على الدرج." },
    ],
  },
  run: {
    posAr: "فعل",
    betterGloss: "يركض / يدير",
    explanation: "تعني «يركض / يجري» بسرعة، أو «يدير» مشروعاً.",
    examples: [
      { target: "I run in the park.", gloss: "أركض في الحديقة." },
      { target: "Do not run in the hall.", gloss: "لا تركض في الممر." },
      { target: "Can you run fast?", gloss: "هل تستطيع الركض بسرعة؟" },
    ],
  },
  read: {
    posAr: "فعل",
    betterGloss: "يقرأ",
    explanation: "فعل يعني «يقرأ» كتاباً أو رسالة أو خبراً.",
    examples: [
      { target: "I like to read books.", gloss: "أحب قراءة الكتب." },
      { target: "Read this page carefully.", gloss: "اقرأ هذه الصفحة بانتباه." },
      { target: "Did you read my message?", gloss: "هل قرأت رسالتي؟" },
    ],
  },
  write: {
    posAr: "فعل",
    betterGloss: "يكتب",
    explanation: "فعل يعني «يكتب» بالقلم أو على لوحة المفاتيح، وحرف w فيه صامت.",
    examples: [
      { target: "Write your name here.", gloss: "اكتب اسمك هنا." },
      { target: "I write notes every day.", gloss: "أكتب ملاحظات كل يوم." },
      { target: "Please write clearly.", gloss: "اكتب بوضوح من فضلك." },
    ],
  },
  speak: {
    posAr: "فعل",
    betterGloss: "يتكلم / يتحدث",
    explanation: "فعل يعني «يتكلم»، ويُستخدم كثيراً مع اللغات.",
    examples: [
      { target: "Do you speak Arabic?", gloss: "هل تتكلم العربية؟" },
      { target: "Please speak slowly.", gloss: "تكلّم ببطء من فضلك." },
      { target: "She speaks three languages.", gloss: "هي تتكلم ثلاث لغات." },
    ],
  },
  listen: {
    posAr: "فعل",
    betterGloss: "يستمع",
    explanation: "تعني «يستمع» بانتباه، ويأتي معها حرف الجر to دائماً (listen to).",
    examples: [
      { target: "Listen to the teacher.", gloss: "استمع إلى المعلم." },
      { target: "I listen to the news.", gloss: "أستمع إلى الأخبار." },
      { target: "Listen carefully, please.", gloss: "استمع جيداً، من فضلك." },
    ],
  },
  learn: {
    posAr: "فعل",
    betterGloss: "يتعلّم",
    explanation: "فعل يعني «يتعلّم» مهارة أو لغة أو معلومة جديدة.",
    examples: [
      { target: "I want to learn English.", gloss: "أريد أن أتعلّم الإنجليزية." },
      { target: "We learn something new daily.", gloss: "نتعلّم شيئاً جديداً كل يوم." },
      { target: "It is fun to learn together.", gloss: "من الممتع أن نتعلّم معاً." },
    ],
  },
  study: {
    posAr: "فعل / اسم",
    betterGloss: "يدرس / دراسة",
    explanation: "تعني «يدرس / يذاكر» للامتحان أو الجامعة.",
    examples: [
      { target: "I study for two hours.", gloss: "أدرس لمدة ساعتين." },
      { target: "Where do you study?", gloss: "أين تدرس؟" },
      { target: "Study hard for the exam.", gloss: "ادرس بجد للامتحان." },
    ],
  },
  work: {
    posAr: "فعل / اسم",
    betterGloss: "يعمل / عمل",
    explanation: "تعني «يعمل / يشتغل» أو «العمل»، وتُقال للجهاز بمعنى «يعمل بنجاح».",
    examples: [
      { target: "I work in an office.", gloss: "أعمل في مكتب." },
      { target: "Does this phone work?", gloss: "هل هذا الهاتف يعمل؟" },
      { target: "He goes to work early.", gloss: "يذهب إلى العمل مبكراً." },
    ],
  },
  play: {
    posAr: "فعل",
    betterGloss: "يلعب / يشغّل",
    explanation: "تعني «يلعب» لعبة أو رياضة، أو «يشغّل» مقطعاً صوتياً.",
    examples: [
      { target: "Kids play in the garden.", gloss: "يلعب الأطفال في الحديقة." },
      { target: "Do you play football?", gloss: "هل تلعب كرة القدم؟" },
      { target: "Play the audio again.", gloss: "شغّل الصوت مرة أخرى." },
    ],
  },
  live: {
    posAr: "فعل",
    betterGloss: "يعيش / يسكن",
    explanation: "كفعل تعني «يعيش / يسكن» في مكان ما.",
    examples: [
      { target: "Where do you live?", gloss: "أين تسكن؟" },
      { target: "I live with my family.", gloss: "أعيش مع عائلتي." },
      { target: "They live near the school.", gloss: "يسكنون قرب المدرسة." },
    ],
  },
  love: {
    posAr: "فعل / اسم",
    betterGloss: "يحبّ / حبّ",
    explanation: "تعني «يحبّ» بدرجة قوية لشخص أو هواية أو طعام.",
    examples: [
      { target: "I love my family.", gloss: "أحب عائلتي." },
      { target: "We love reading stories.", gloss: "نحن نحب قراءة القصص." },
      { target: "She loves fresh bread.", gloss: "هي تحب الخبز الطازج." },
    ],
  },
  like: {
    posAr: "فعل / حرف جر",
    betterGloss: "يحبّ / مثل",
    explanation: "تعني «يعجبه / يحب» كفعل، أو «مثل / يشبه» كحرف جر.",
    examples: [
      { target: "I like green tea.", gloss: "أحب الشاي الأخضر." },
      { target: "Do you like this song?", gloss: "هل تعجبك هذه الأغنية؟" },
      { target: "He talks like his father.", gloss: "يتكلم مثل والده." },
    ],
  },
  want: {
    posAr: "فعل",
    betterGloss: "يريد",
    explanation: "فعل أساسي يعني «يريد» أو «يرغب في شيء».",
    examples: [
      { target: "I want some water.", gloss: "أريد بعض الماء." },
      { target: "What do you want to eat?", gloss: "ماذا تريد أن تأكل؟" },
      { target: "We want to learn fast.", gloss: "نريد أن نتعلّم بسرعة." },
    ],
  },
  need: {
    posAr: "فعل",
    betterGloss: "يحتاج",
    explanation: "فعل يعني «يحتاج إلى شيء ضروري».",
    examples: [
      { target: "I need your help.", gloss: "أحتاج مساعدتك." },
      { target: "You need more rest.", gloss: "تحتاج إلى راحة أكثر." },
      { target: "Do we need bread?", gloss: "هل نحتاج خبزاً؟" },
    ],
  },
  know: {
    posAr: "فعل",
    betterGloss: "يعرف",
    explanation: "تعني «يعرف» شخصاً أو معلومة، وحرف k في أولها صامت.",
    examples: [
      { target: "I know the answer.", gloss: "أعرف الإجابة." },
      { target: "Do you know his name?", gloss: "هل تعرف اسمه؟" },
      { target: "Let me know if you need help.", gloss: "أخبرني إذا احتجت مساعدة." },
    ],
  },
  think: {
    posAr: "فعل",
    betterGloss: "يفكّر / يعتقد",
    explanation: "تعني «يفكّر» بعقله أو «يظن / يعتقد» رأياً معيناً.",
    examples: [
      { target: "I think you are right.", gloss: "أعتقد أنك محق." },
      { target: "Think before you speak.", gloss: "فكّر قبل أن تتكلم." },
      { target: "What do you think?", gloss: "ما رأيك؟" },
    ],
  },
  feel: {
    posAr: "فعل",
    betterGloss: "يشعر",
    explanation: "فعل يعني «يشعر» بإحساس مثل السعادة أو التعب أو البرد.",
    examples: [
      { target: "I feel much better now.", gloss: "أشعر بتحسن كبير الآن." },
      { target: "How do you feel today?", gloss: "كيف تشعر اليوم؟" },
      { target: "Do you feel cold?", gloss: "هل تشعر بالبرد؟" },
    ],
  },
  see: {
    posAr: "فعل",
    betterGloss: "يرى",
    explanation: "تعني «يرى» بالعين، وتُقال بمعنى «أراك لاحقاً» (See you).",
    examples: [
      { target: "Can you see the moon?", gloss: "هل يمكنك رؤية القمر؟" },
      { target: "See you soon!", gloss: "أراك قريباً!" },
      { target: "I see what you mean.", gloss: "أفهم ما تقصده." },
    ],
  },
  look: {
    posAr: "فعل",
    betterGloss: "ينظر / يبدو",
    explanation: "تعني «ينظر إلى» (look at) أو «يبدو شكله» (You look happy).",
    examples: [
      { target: "Look at this picture.", gloss: "انظر إلى هذه الصورة." },
      { target: "You look very happy.", gloss: "تبدو سعيداً جداً." },
      { target: "Look left and right.", gloss: "انظر يساراً ويميناً." },
    ],
  },
  hear: {
    posAr: "فعل",
    betterGloss: "يسمع",
    explanation: "فعل يعني «يسمع» صوتاً بالأذن.",
    examples: [
      { target: "Can you hear me clearly?", gloss: "هل تسمعني بوضوح؟" },
      { target: "I hear birds outside.", gloss: "أسمع صوت الطيور في الخارج." },
      { target: "Happy to hear that!", gloss: "سعيد بسماع ذلك!" },
    ],
  },
  come: {
    posAr: "فعل",
    betterGloss: "يأتي / تعال",
    explanation: "فعل يعني «يأتي / يحضر» إلى مكان المتكلم.",
    examples: [
      { target: "Come inside, please.", gloss: "تفضّل بالدخول." },
      { target: "When will they come back?", gloss: "متى سيعودون؟" },
      { target: "Come here for a second.", gloss: "تعال إلى هنا لحظة." },
    ],
  },
  go: {
    posAr: "فعل",
    betterGloss: "يذهب",
    explanation: "فعل يعني «يذهب» من مكان إلى آخر.",
    examples: [
      { target: "I go to school by bus.", gloss: "أذهب إلى المدرسة بالحافلة." },
      { target: "Let us go home now.", gloss: "لنذهب إلى البيت الآن." },
      { target: "Where did she go?", gloss: "أين ذهبت؟" },
    ],
  },
  give: {
    posAr: "فعل",
    betterGloss: "يعطي",
    explanation: "فعل يعني «يعطي / يمنح» شيئاً لشخص آخر.",
    examples: [
      { target: "Give me a glass of water.", gloss: "أعطني كوب ماء." },
      { target: "Give this book to Ali.", gloss: "أعطِ هذا الكتاب لعلي." },
      { target: "Never give up.", gloss: "لا تستسلم أبداً." },
    ],
  },
  take: {
    posAr: "فعل",
    betterGloss: "يأخذ",
    explanation: "تعني «يأخذ» شيئاً بيده، أو «يستغرق» وقتاً.",
    examples: [
      { target: "Take an umbrella with you.", gloss: "خذ مظلة معك." },
      { target: "Take your time.", gloss: "خذ وقتك." },
      { target: "It takes ten minutes.", gloss: "يستغرق عشر دقائق." },
    ],
  },
  make: {
    posAr: "فعل",
    betterGloss: "يصنع / يُعدّ",
    explanation: "تعني «يصنع» أو «يحضر» شيئاً مثل القهوة أو الطعام أو قراراً.",
    examples: [
      { target: "I will make some tea.", gloss: "سأُعدّ بعض الشاي." },
      { target: "Do not make noise.", gloss: "لا تُحدث ضوضاء." },
      { target: "Make a good plan.", gloss: "ضع خطة جيدة." },
    ],
  },
  do: {
    posAr: "فعل",
    betterGloss: "يفعل / يعمل",
    explanation: "فعل يعني «يفعل / ينجز» عملاً، ويُستخدم أيضاً لتكوين السؤال (Do you...?).",
    examples: [
      { target: "What do you do?", gloss: "ماذا تعمل؟" },
      { target: "Do your homework first.", gloss: "أنجز واجبك أولاً." },
      { target: "Do you like apples?", gloss: "هل تحب التفاح؟" },
    ],
  },
  say: {
    posAr: "فعل",
    betterGloss: "يقول",
    explanation: "فعل يعني «يقول» كلمة أو عبارة.",
    examples: [
      { target: "What did he say?", gloss: "ماذا قال؟" },
      { target: "Say it again, please.", gloss: "قلها مرة أخرى من فضلك." },
      { target: "Always say the truth.", gloss: "قل الحقيقة دائماً." },
    ],
  },
  tell: {
    posAr: "فعل",
    betterGloss: "يُخبر",
    explanation: "تعني «يُخبر» شخصاً معيناً بمعلومة أو قصة (tell me = أخبرني).",
    examples: [
      { target: "Tell me your name.", gloss: "أخبرني باسمك." },
      { target: "Tell us a short story.", gloss: "احكِ لنا قصة قصيرة." },
      { target: "Can you tell the time?", gloss: "هل تستطيع قراءة الساعة؟" },
    ],
  },
  ask: {
    posAr: "فعل",
    betterGloss: "يسأل / يطلب",
    explanation: "تعني «يسأل» سؤالاً أو «يطلب» مساعدة.",
    examples: [
      { target: "Ask a clear question.", gloss: "اسأل سؤالاً واضحاً." },
      { target: "Ask for help if needed.", gloss: "اطلب المساعدة عند الحاجة." },
      { target: "May I ask you something?", gloss: "هل يمكنني سؤالك شيئاً؟" },
    ],
  },
  answer: {
    posAr: "فعل / اسم",
    betterGloss: "يجيب / إجابة",
    explanation: "تعني «يجيب» على سؤال أو «الإجابة» نفسها، وحرف w صامت.",
    examples: [
      { target: "I know the right answer.", gloss: "أعرف الإجابة الصحيحة." },
      { target: "Please answer the phone.", gloss: "أجب عن الهاتف من فضلك." },
      { target: "Wait for my answer.", gloss: "انتظر إجابتي." },
    ],
  },
  water: {
    posAr: "اسم",
    explanation: "الماء الصافي للشرب، وهو اسم غير معدود.",
    examples: [
      { target: "Drink fresh water every day.", gloss: "اشرب ماءً نقياً كل يوم." },
      { target: "Pass me the water bottle.", gloss: "ناولني زجاجة الماء." },
      { target: "Boil the water first.", gloss: "اغلِ الماء أولاً." },
    ],
  },
  food: {
    posAr: "اسم",
    explanation: "الطعام والأكل بشكل عام.",
    examples: [
      { target: "Healthy food gives energy.", gloss: "الطعام الصحي يمنح الطاقة." },
      { target: "The food is delicious.", gloss: "الطعام لذيذ." },
      { target: "We bought food for dinner.", gloss: "اشترينا طعاماً للعشاء." },
    ],
  },
  bread: {
    posAr: "اسم",
    explanation: "الخبز الطازج المصنوع من الدقيق.",
    examples: [
      { target: "Buy fresh bread from the bakery.", gloss: "اشترِ خبزاً طازجاً من المخبز." },
      { target: "I eat bread and honey.", gloss: "آكل الخبز والعسل." },
      { target: "Cut a slice of bread.", gloss: "اقطع شريحة خبز." },
    ],
  },
  milk: {
    posAr: "اسم",
    explanation: "الحليب، يُشرب بارداً أو دافئاً أو مع القهوة.",
    examples: [
      { target: "I like coffee with milk.", gloss: "أحب القهوة بالحليب." },
      { target: "Put the milk in the fridge.", gloss: "ضع الحليب في الثلاجة." },
      { target: "Drink a glass of milk.", gloss: "اشرب كوباً من الحليب." },
    ],
  },
  tea: {
    posAr: "اسم",
    explanation: "الشاي، مشروب ساخن أو مثلج.",
    examples: [
      { target: "A hot cup of tea.", gloss: "كوب شاي ساخن." },
      { target: "Do you prefer green tea?", gloss: "هل تفضل الشاي الأخضر؟" },
      { target: "Let us drink tea together.", gloss: "لنشرب الشاي معاً." },
    ],
  },
  coffee: {
    posAr: "اسم",
    explanation: "القهوة، تُشرب غالباً في الصباح.",
    examples: [
      { target: "I drink coffee in the morning.", gloss: "أشرب القهوة في الصباح." },
      { target: "Two cups of black coffee.", gloss: "فنجانان من القهوة السادة." },
      { target: "The coffee smells wonderful.", gloss: "رائحة القهوة رائعة." },
    ],
  },
  house: {
    posAr: "اسم",
    explanation: "المبنى أو المنزل الذي نسكن فيه.",
    examples: [
      { target: "Their house has a garden.", gloss: "منزلهم فيه حديقة." },
      { target: "Clean the house on Friday.", gloss: "نظّف المنزل يوم الجمعة." },
      { target: "We painted the house white.", gloss: "طَلَينا المنزل باللون الأبيض." },
    ],
  },
  home: {
    posAr: "اسم / ظرف",
    explanation: "البيت بمعنى الدفء والاستقرار، ولا يأخذ قبلها to عند الذهاب (go home).",
    examples: [
      { target: "I am going home now.", gloss: "أنا ذاهب إلى البيت الآن." },
      { target: "Stay at home if it rains.", gloss: "ابقَ في البيت إذا أمطرت." },
      { target: "Welcome home!", gloss: "أهلاً بعودتك للبيت!" },
    ],
  },
  school: {
    posAr: "اسم",
    explanation: "المدرسة التي يتعلّم فيها الطلاب.",
    examples: [
      { target: "The school is near my house.", gloss: "المدرسة قريبة من بيتي." },
      { target: "Children go to school early.", gloss: "يذهب الأطفال للمدرسة باكراً." },
      { target: "I enjoy learning at school.", gloss: "أستمتع بالتعلّم في المدرسة." },
    ],
  },
  book: {
    posAr: "اسم",
    explanation: "الكتاب، والجمع books.",
    examples: [
      { target: "Open your book to page five.", gloss: "افتح كتابك على صفحة خمسة." },
      { target: "This book is very useful.", gloss: "هذا الكتاب مفيد جداً." },
      { target: "I carry two books.", gloss: "أحمل كتابين." },
    ],
  },
  pen: {
    posAr: "اسم",
    explanation: "القلم الحبر للكتابة.",
    examples: [
      { target: "May I borrow your pen?", gloss: "هل يمكنني استعارة قلمك؟" },
      { target: "Write with a blue pen.", gloss: "اكتب بقلم أزرق." },
      { target: "My pen is on the desk.", gloss: "قلمي على المكتب." },
    ],
  },
  car: {
    posAr: "اسم",
    explanation: "السيارة الخاصة للتنقل.",
    examples: [
      { target: "He drives a white car.", gloss: "يقود سيارة بيضاء." },
      { target: "Wash the car this weekend.", gloss: "اغسل السيارة نهاية الأسبوع." },
      { target: "Park the car over there.", gloss: "اركن السيارة هناك." },
    ],
  },
  bus: {
    posAr: "اسم",
    explanation: "الحافلة أو الباص للنقل العام.",
    examples: [
      { target: "The bus arrives at eight.", gloss: "تصل الحافلة الساعة الثامنة." },
      { target: "We missed the morning bus.", gloss: "فاتنا باص الصباح." },
      { target: "The bus stop is nearby.", gloss: "موقف الحافلة قريب." },
    ],
  },
  train: {
    posAr: "اسم",
    explanation: "القطار السريع أو القطار بين المدن.",
    examples: [
      { target: "Travel by train is comfortable.", gloss: "السفر بالقطار مريح." },
      { target: "The train leaves on time.", gloss: "يغادر القطار في الموعد." },
      { target: "Where is the train station?", gloss: "أين محطة القطار؟" },
    ],
  },
  time: {
    posAr: "اسم",
    explanation: "تعني «الوقت»، وعند السؤال عن الساعة نقول: What time is it?",
    examples: [
      { target: "What time is it now?", gloss: "كم الساعة الآن؟" },
      { target: "Please arrive on time.", gloss: "يرجى الوصول في الموعد." },
      { target: "Have a great time!", gloss: "استمتع بوقتك!" },
    ],
  },
  day: {
    posAr: "اسم",
    explanation: "اليوم (24 ساعة) أو وقت النهار.",
    examples: [
      { target: "Every day is a new chance.", gloss: "كل يوم فرصة جديدة." },
      { target: "Have a nice day!", gloss: "أتمنى لك يوماً لطيفاً!" },
      { target: "I study one hour a day.", gloss: "أدرس ساعة واحدة يومياً." },
    ],
  },
  week: {
    posAr: "اسم",
    explanation: "الأسبوع (سبعة أيام).",
    examples: [
      { target: "There are seven days in a week.", gloss: "في الأسبوع سبعة أيام." },
      { target: "I travel next week.", gloss: "أسافر الأسبوع القادم." },
      { target: "See you twice a week.", gloss: "أراك مرتين في الأسبوع." },
    ],
  },
  month: {
    posAr: "اسم",
    explanation: "الشهر من أشهر السنة.",
    examples: [
      { target: "This month goes quickly.", gloss: "هذا الشهر يمر بسرعة." },
      { target: "Pay the bill every month.", gloss: "ادفع الفاتورة كل شهر." },
      { target: "Next month will be warmer.", gloss: "الشهر القادم سيكون أدفأ." },
    ],
  },
  year: {
    posAr: "اسم",
    explanation: "السنة أو العام الكامل (12 شهراً).",
    examples: [
      { target: "Twelve months make one year.", gloss: "اثنا عشر شهراً تصنع سنة." },
      { target: "I learned a lot this year.", gloss: "تعلّمت الكثير هذه السنة." },
      { target: "Every year we visit family.", gloss: "كل سنة نزور العائلة." },
    ],
  },
  if: {
    posAr: "أداة شرط",
    explanation: "تعني «إذا / لو» لربط شرط بنتيجته.",
    examples: [
      { target: "Call me if you need help.", gloss: "اتصل بي إذا احتجت مساعدة." },
      { target: "If it rains, stay home.", gloss: "إذا أمطرت، ابقَ في البيت." },
      { target: "Ask if you do not understand.", gloss: "اسأل إذا لم تفهم." },
    ],
  },
  but: {
    posAr: "أداة ربط",
    explanation: "تعني «لكن» للربط بين فكرتين متقابلتين.",
    examples: [
      { target: "The bag is small, but heavy.", gloss: "الحقيبة صغيرة، لكنها ثقيلة." },
      { target: "I tried, but I was tired.", gloss: "حاولت، لكنني كنت متعباً." },
      { target: "Cheap, but very good.", gloss: "رخيص، لكنه جيد جداً." },
    ],
  },
  so: {
    posAr: "أداة ربط / ظرف",
    explanation: "تعني «لذلك» عند ذكر النتيجة، أو «جداً» قبل الصفة.",
    examples: [
      { target: "It was cold, so I wore a coat.", gloss: "كان الجو بارداً، لذلك ارتديت معطفاً." },
      { target: "Thank you so much!", gloss: "شكراً جزيلاً لك!" },
      { target: "I am so happy today.", gloss: "أنا سعيد جداً اليوم." },
    ],
  },
  what: {
    posAr: "أداة استفهام",
    explanation: "أداة سؤال تعني «ماذا / ما» للاستفسار عن الأشياء.",
    examples: [
      { target: "What is your favorite food?", gloss: "ما هو طعامك المفضل؟" },
      { target: "What are you doing now?", gloss: "ماذا تفعل الآن؟" },
      { target: "What does this word mean?", gloss: "ماذا تعني هذه الكلمة؟" },
    ],
  },
  who: {
    posAr: "أداة استفهام",
    explanation: "أداة سؤال تعني «مَنْ» للسؤال عن الأشخاص.",
    examples: [
      { target: "Who is at the door?", gloss: "مَنْ عند الباب؟" },
      { target: "Who wrote this book?", gloss: "مَنْ كتب هذا الكتاب؟" },
      { target: "Who wants some tea?", gloss: "مَنْ يريد بعض الشاي؟" },
    ],
  },
  where: {
    posAr: "أداة استفهام",
    explanation: "أداة سؤال تعني «أين» للسؤال عن المكان.",
    examples: [
      { target: "Where is the nearest bank?", gloss: "أين أقرب مصرف؟" },
      { target: "Where did you put the keys?", gloss: "أين وضعت المفاتيح؟" },
      { target: "Where are you going?", gloss: "إلى أين أنت ذاهب؟" },
    ],
  },
  when: {
    posAr: "أداة استفهام",
    explanation: "أداة سؤال تعني «متى» للسؤال عن الوقت.",
    examples: [
      { target: "When does the lesson start?", gloss: "متى يبدأ الدرس؟" },
      { target: "When did you arrive?", gloss: "متى وصلت؟" },
      { target: "Call me when you are free.", gloss: "اتصل بي عندما تتفرغ." },
    ],
  },
  how: {
    posAr: "أداة استفهام",
    explanation: "أداة سؤال تعني «كيف» للسؤال عن الطريقة أو الحال.",
    examples: [
      { target: "How are you feeling?", gloss: "كيف تشعر؟" },
      { target: "How do I get to the station?", gloss: "كيف أصل إلى المحطة؟" },
      { target: "How much does this cost?", gloss: "كم سعر هذا؟" },
    ],
  },
  why: {
    posAr: "أداة استفهام",
    explanation: "أداة سؤال تعني «لماذا» للسؤال عن السبب.",
    examples: [
      { target: "Why are you smiling?", gloss: "لماذا تبتسم؟" },
      { target: "Why is the shop closed?", gloss: "لماذا المحل مغلق؟" },
      { target: "Tell me why you came late.", gloss: "أخبرني لماذا تأخرت." },
    ],
  },
  can: {
    posAr: "فعل مساعد",
    explanation: "تعني «يستطيع / يقدر» وتُستخدم أيضاً للطلب اللطيف.",
    examples: [
      { target: "Can you help me, please?", gloss: "هل يمكنك مساعدتي من فضلك؟" },
      { target: "I can speak some English.", gloss: "أستطيع التحدث ببعض الإنجليزية." },
      { target: "Birds can fly high.", gloss: "تستطيع الطيور الطيران عالياً." },
    ],
  },
  will: {
    posAr: "فعل مساعد",
    explanation: "تعني «سوف» للدلالة على المستقبل.",
    examples: [
      { target: "I will call you later.", gloss: "سأتصل بك لاحقاً." },
      { target: "We will finish soon.", gloss: "سننتهي قريباً." },
      { target: "It will be sunny tomorrow.", gloss: "سيكون الجو مشمساً غداً." },
    ],
  },
  about: {
    posAr: "حرف جر",
    explanation: "تعني «عن / بخصوص» موضوع، أو «تقريباً» مع الأرقام.",
    examples: [
      { target: "Tell me about your work.", gloss: "أخبرني عن عملك." },
      { target: "It takes about ten minutes.", gloss: "يستغرق حوالي عشر دقائق." },
      { target: "This book is about history.", gloss: "هذا الكتاب عن التاريخ." },
    ],
  },
  after: {
    posAr: "حرف جر",
    explanation: "تعني «بعد» في الوقت أو الترتيب، وعكسها before.",
    examples: [
      { target: "Wash your hands after eating.", gloss: "اغسل يديك بعد الأكل." },
      { target: "Let us meet after class.", gloss: "لنتقابل بعد الدرس." },
      { target: "Rest after a long day.", gloss: "استرح بعد يوم طويل." },
    ],
  },
  before: {
    posAr: "حرف جر",
    explanation: "تعني «قبل» في الوقت أو الترتيب.",
    examples: [
      { target: "Check your bag before leaving.", gloss: "تحقق من حقيبتك قبل المغادرة." },
      { target: "Arrive before nine o'clock.", gloss: "صل قبل الساعة التاسعة." },
      { target: "Think before you decide.", gloss: "فكّر قبل أن تقرر." },
    ],
  },
  under: {
    posAr: "حرف جر",
    explanation: "تعني «تحت» أسفل شيء معين.",
    examples: [
      { target: "The cat is under the chair.", gloss: "القطة تحت الكرسي." },
      { target: "Put the shoes under the bed.", gloss: "ضع الحذاء تحت السرير." },
      { target: "Sit under the shade of a tree.", gloss: "اجلس تحت ظل شجرة." },
    ],
  },
  over: {
    posAr: "حرف جر",
    explanation: "تعني «فوق» بدون ملامسة، أو «انتهى».",
    examples: [
      { target: "The plane flew over the sea.", gloss: "حلّقت الطائرة فوق البحر." },
      { target: "The game is over.", gloss: "انتهت اللعبة." },
      { target: "Jump over the small line.", gloss: "اقفز فوق الخط الصغير." },
    ],
  },
  between: {
    posAr: "حرف جر",
    explanation: "تعني «بين» شيئين أو شخصين.",
    examples: [
      { target: "The bank is between two shops.", gloss: "المصرف بين محلين." },
      { target: "Sit between your friends.", gloss: "اجلس بين أصدقائك." },
      { target: "Call between five and six.", gloss: "اتصل بين الخامسة والسادسة." },
    ],
  },
  here: {
    posAr: "ظرف مكان",
    explanation: "تعني «هنا» في المكان القريب منك.",
    examples: [
      { target: "Please sign here.", gloss: "وقّع هنا من فضلك." },
      { target: "Come here and sit down.", gloss: "تعال هنا واجلس." },
      { target: "Everything you need is here.", gloss: "كل ما تحتاجه هنا." },
    ],
  },
  there: {
    posAr: "ظرف مكان",
    explanation: "تعني «هناك» للمكان البعيد، و(There is) تعني «يوجد».",
    examples: [
      { target: "Put the box over there.", gloss: "ضع الصندوق هناك." },
      { target: "There is water on the table.", gloss: "يوجد ماء على الطاولة." },
      { target: "We arrived there at noon.", gloss: "وصلنا هناك عند الظهر." },
    ],
  },
  now: {
    posAr: "ظرف زمان",
    explanation: "تعني «الآن» في اللحظة الحاضرة.",
    examples: [
      { target: "I am ready now.", gloss: "أنا جاهز الآن." },
      { target: "Start the lesson right now.", gloss: "ابدأ الدرس حالاً." },
      { target: "It is raining now.", gloss: "إنها تمطر الآن." },
    ],
  },
  very: {
    posAr: "ظرف درجة",
    explanation: "تعني «جداً» وتُوضع قبل الصفة لتقويتها.",
    examples: [
      { target: "This lesson is very clear.", gloss: "هذا الدرس واضح جداً." },
      { target: "She is very kind.", gloss: "هي لطيفة جداً." },
      { target: "The coffee is very hot.", gloss: "القهوة ساخنة جداً." },
    ],
  },
  more: {
    posAr: "محدد كمية",
    explanation: "تعني «أكثر / المزيد»، وتُستخدم للطلب أو المقارنة.",
    examples: [
      { target: "I need more time.", gloss: "أحتاج وقتاً أكثر." },
      { target: "Read more books every month.", gloss: "اقرأ كتباً أكثر كل شهر." },
      { target: "Would you like some more tea?", gloss: "هل تريد المزيد من الشاي؟" },
    ],
  },
  some: {
    posAr: "محدد كمية",
    explanation: "تعني «بعض» أو كمية مناسبة في الجملة المثبتة أو الطلب اللطيف.",
    examples: [
      { target: "Drink some water.", gloss: "اشرب بعض الماء." },
      { target: "I bought some fresh fruit.", gloss: "اشتريت بعض الفاكهة الطازجة." },
      { target: "Can I have some bread?", gloss: "هل لي ببعض الخبز؟" },
    ],
  },
  only: {
    posAr: "ظرف",
    explanation: "تعني «فقط / وحيد».",
    examples: [
      { target: "I only have five minutes.", gloss: "لديّ خمس دقائق فقط." },
      { target: "Only two seats are left.", gloss: "تبقّى مقعدان فقط." },
      { target: "He is an only child.", gloss: "هو طفل وحيد." },
    ],
  },
  just: {
    posAr: "ظرف",
    explanation: "تعني «فقط / للتو» (حدث قبل لحظات).",
    examples: [
      { target: "Wait just a minute.", gloss: "انتظر دقيقة فقط." },
      { target: "I just arrived home.", gloss: "وصلت للبيت للتو." },
      { target: "Just try your best.", gloss: "فقط ابذل جهدك." },
    ],
  },
  man: {
    posAr: "اسم",
    explanation: "الرجل البالغ، والجمع غير قياسي هو men.",
    examples: [
      { target: "That man is my uncle.", gloss: "ذلك الرجل هو عمي." },
      { target: "A kind man helped us.", gloss: "ساعدنا رجل لطيف." },
      { target: "The tall man smiled.", gloss: "ابتسم الرجل الطويل." },
    ],
  },
  woman: {
    posAr: "اسم",
    explanation: "المرأة البالغة، والجمع women.",
    examples: [
      { target: "She is a wise woman.", gloss: "هي امرأة حكيمة." },
      { target: "A woman is waiting outside.", gloss: "تنتظر امرأة في الخارج." },
      { target: "That woman is our teacher.", gloss: "تلك المرأة هي معلمتنا." },
    ],
  },
  child: {
    posAr: "اسم",
    explanation: "الطفل أو الطفلة، والجمع children.",
    examples: [
      { target: "Every child loves to play.", gloss: "كل طفل يحب اللعب." },
      { target: "The child is sleeping.", gloss: "الطفل نائم." },
      { target: "Read a story to the child.", gloss: "اقرأ قصة للطفل." },
    ],
  },
  boy: {
    posAr: "اسم",
    explanation: "الولد أو الصبي الصغير.",
    examples: [
      { target: "The boy plays with a ball.", gloss: "الولد يلعب بالكرة." },
      { target: "My little boy goes to school.", gloss: "ولدي الصغير يذهب للمدرسة." },
      { target: "He is a polite boy.", gloss: "هو ولد مهذب." },
    ],
  },
  girl: {
    posAr: "اسم",
    explanation: "البنت أو الفتاة.",
    examples: [
      { target: "The girl is drawing a flower.", gloss: "البنت ترسم زهرة." },
      { target: "My daughter is a smart girl.", gloss: "ابنتي فتاة ذكية." },
      { target: "The little girl smiled.", gloss: "ابتسمت البنت الصغيرة." },
    ],
  },
  family: {
    posAr: "اسم",
    explanation: "العائلة أو الأسرة كلها.",
    examples: [
      { target: "I love my family very much.", gloss: "أحب عائلتي كثيراً." },
      { target: "We eat dinner as a family.", gloss: "نتناول العشاء كعائلة." },
      { target: "Our family lives in Baghdad.", gloss: "عائلتنا تعيش في بغداد." },
    ],
  },
  friend: {
    posAr: "اسم",
    explanation: "الصديق المقرّب أو الرفيق.",
    examples: [
      { target: "Ali is my best friend.", gloss: "علي هو أفضل صديق لي." },
      { target: "Meet my friend Omar.", gloss: "تعرّف على صديقي عمر." },
      { target: "A true friend helps you.", gloss: "الصديق الحقيقي يساعدك." },
    ],
  },
  name: {
    posAr: "اسم",
    explanation: "الاسم الذي يُعرف به الشخص أو الشيء.",
    examples: [
      { target: "What is your full name?", gloss: "ما اسمك الكامل؟" },
      { target: "My name is Sara.", gloss: "اسمي سارة." },
      { target: "Write your name on top.", gloss: "اكتب اسمك في الأعلى." },
    ],
  },
  city: {
    posAr: "اسم",
    explanation: "المدينة الكبيرة، والجمع cities.",
    examples: [
      { target: "This city is clean and calm.", gloss: "هذه المدينة نظيفة وهادئة." },
      { target: "We visited an old city.", gloss: "زرنا مدينة قديمة." },
      { target: "Life in the city is fast.", gloss: "الحياة في المدينة سريعة." },
    ],
  },
  country: {
    posAr: "اسم",
    explanation: "الدولة أو البلد أو الوطن.",
    examples: [
      { target: "Which country are you from?", gloss: "من أي بلد أنت؟" },
      { target: "I love my country.", gloss: "أحب بلدي." },
      { target: "Japan is a beautiful country.", gloss: "اليابان بلد جميل." },
    ],
  },
  world: {
    posAr: "اسم",
    explanation: "العالم أو الكرة الأرضية.",
    examples: [
      { target: "People around the world learn languages.", gloss: "الناس حول العالم يتعلّمون اللغات." },
      { target: "Welcome to our world.", gloss: "مرحباً بك في عالمنا." },
      { target: "It is a big world.", gloss: "إنه عالم كبير." },
    ],
  },
  smile: {
    posAr: "فعل / اسم",
    betterGloss: "يبتسم / ابتسامة",
    explanation: "تعني «يبتسم» بوجه بشوش أو «الابتسامة».",
    examples: [
      { target: "Smile for the photo!", gloss: "ابتسم للصورة!" },
      { target: "She has a warm smile.", gloss: "لديها ابتسامة دافئة." },
      { target: "A smile costs nothing.", gloss: "الابتسامة لا تكلّف شيئاً." },
    ],
  },
  help: {
    posAr: "فعل / اسم",
    betterGloss: "يساعد / مساعدة",
    explanation: "تعني «يساعد» شخصاً آخر أو «المساعدة».",
    examples: [
      { target: "Can you help me carry this?", gloss: "هل تساعدني في حمل هذا؟" },
      { target: "Thank you for your help.", gloss: "شكراً لك على مساعدتك." },
      { target: "We are here to help.", gloss: "نحن هنا للمساعدة." },
    ],
  },
  free: {
    posAr: "صفة",
    betterGloss: "مجاني / متفرغ / حر",
    explanation: "تعني «مجاني» بدون مقابل، أو «متفرغ» لديه وقت فراغ، أو «حر».",
    examples: [
      { target: "Are you free this evening?", gloss: "هل أنت متفرغ هذا المساء؟" },
      { target: "The museum is free today.", gloss: "الدخول للمتحف مجاني اليوم." },
      { target: "Drink free cold water.", gloss: "اشرب ماءً بارداً مجاناً." },
    ],
  },
  other: {
    posAr: "صفة / محدد",
    explanation: "تعني «آخر / أخرى» لشيء مختلف عن الأول.",
    examples: [
      { target: "Look at the other side.", gloss: "انظر إلى الجانب الآخر." },
      { target: "We help each other.", gloss: "نحن نساعد بعضنا البعض." },
      { target: "Try the other shoe.", gloss: "جرّب الحذاء الآخر." },
    ],
  },
  information: {
    posAr: "اسم",
    explanation: "المعلومات أو البيانات، وهي كلمة مفردة دائماً لا تُجمع.",
    examples: [
      { target: "Read this useful information.", gloss: "اقرأ هذه المعلومات المفيدة." },
      { target: "I need more information.", gloss: "أحتاج إلى معلومات أكثر." },
      { target: "Thank you for the information.", gloss: "شكراً لك على المعلومات." },
    ],
  },
  may: {
    posAr: "فعل مساعد",
    betterGloss: "قد / ربما / هل لي",
    explanation: "تُستخدم للاذن بأدب (May I...?) أو للاحتمال بمعنى «قد / ربما».",
    examples: [
      { target: "May I come in?", gloss: "هل يمكنني الدخول؟" },
      { target: "It may rain tonight.", gloss: "قد تمطر الليلة." },
      { target: "May I use your pen?", gloss: "هل لي باستخدام قلمك؟" },
    ],
  },
  business: {
    posAr: "اسم",
    betterGloss: "عمل تجاري / تجارة",
    explanation: "تعني «العمل التجاري» أو مجال الشركات والبيع والشراء.",
    examples: [
      { target: "He owns a small business.", gloss: "يمتلك عملاً تجارياً صغيراً." },
      { target: "Good service helps business.", gloss: "الخدمة الجيدة تساعد التجارة." },
      { target: "She is away on business.", gloss: "هي في رحلة عمل." },
    ],
  },
  also: {
    posAr: "ظرف",
    explanation: "تعني «أيضاً» لإضافة معلومة جديدة.",
    examples: [
      { target: "I also like orange juice.", gloss: "أنا أيضاً أحب عصير البرتقال." },
      { target: "She speaks French and also Spanish.", gloss: "تتكلم الفرنسية والإسبانية أيضاً." },
      { target: "He is smart and also kind.", gloss: "هو ذكي ولطيف أيضاً." },
    ],
  },
  get: {
    posAr: "فعل",
    betterGloss: "يحصل على / يصل",
    explanation: "فعل متعدد المعاني وأشهرها «يحصل على» أو «يصل» إلى مكان.",
    examples: [
      { target: "Get some rest tonight.", gloss: "احصل على بعض الراحة الليلة." },
      { target: "When did you get home?", gloss: "متى وصلت إلى البيت؟" },
      { target: "I want to get a new bag.", gloss: "أريد الحصول على حقيبة جديدة." },
    ],
  },
  first: {
    posAr: "عدد ترتيبي",
    betterGloss: "الأول / أولاً",
    explanation: "الترتيب رقم 1 بمعنى «الأول» أو «أولاً».",
    examples: [
      { target: "Wash your hands first.", gloss: "اغسل يديك أولاً." },
      { target: "Today is my first day.", gloss: "اليوم هو يومي الأول." },
      { target: "Take the first street on the left.", gloss: "اسلك أول شارع على اليسار." },
    ],
  },
  would: {
    posAr: "فعل مساعد",
    betterGloss: "يودّ / هل تفضل",
    explanation: "تُستخدم للطلب المهذب والترحيب مثل (Would you like... = هل تودّ...).",
    examples: [
      { target: "Would you like some tea?", gloss: "هل تود بعض الشاي؟" },
      { target: "I would love to visit.", gloss: "أود كثيراً أن أزوركم." },
      { target: "Would you open the door?", gloss: "هل يمكنك فتح الباب؟" },
    ],
  },
  these: {
    posAr: "اسم إشارة",
    explanation: "تعني «هؤلاء / هذه» للإشارة لأكثر من شيء قريب (جمع this).",
    examples: [
      { target: "These apples are sweet.", gloss: "هذه التفاحات حلوة." },
      { target: "Put these books on the desk.", gloss: "ضع هذه الكتب على المكتب." },
      { target: "Who are these people?", gloss: "من هؤلاء الأشخاص؟" },
    ],
  },
  than: {
    posAr: "أداة مقارنة",
    betterGloss: "مِن (للمقارنة)",
    explanation: "تأتي بعد صفات المقارنة بمعنى «مِن» (مثل: أكبر مِن = bigger than).",
    examples: [
      { target: "Tea is hotter than juice.", gloss: "الشاي أسخن من العصير." },
      { target: "He arrived earlier than me.", gloss: "وصل أبكر مني." },
      { target: "Reading is better than waiting.", gloss: "القراءة أفضل من الانتظار." },
    ],
  },
  find: {
    posAr: "فعل",
    betterGloss: "يجد",
    explanation: "فعل يعني «يجد» شيئاً ضائعاً أو يكتشف معلومة.",
    examples: [
      { target: "I cannot find my keys.", gloss: "لا أستطيع إيجاد مفاتيحي." },
      { target: "Did you find the book?", gloss: "هل وجدت الكتاب؟" },
      { target: "You will find it easily.", gloss: "ستجده بسهولة." },
    ],
  },
  date: {
    posAr: "اسم",
    betterGloss: "التاريخ / موعد",
    explanation: "تعني «تاريخ اليوم» في التقويم، أو «موعد».",
    examples: [
      { target: "What is the date today?", gloss: "ما تاريخ اليوم؟" },
      { target: "Write the date on the paper.", gloss: "اكتب التاريخ على الورقة." },
      { target: "Check the date on the bottle.", gloss: "تحقق من التاريخ على الزجاجة." },
    ],
  },
  back: {
    posAr: "ظرف / اسم",
    betterGloss: "يعود / خلف / ظهر",
    explanation: "تعني «عائداً إلى الخلف» (come back = يعود) أو «الظهر».",
    examples: [
      { target: "I will be back soon.", gloss: "سأعود قريباً." },
      { target: "Sit at the back of the bus.", gloss: "اجلس في مؤخرة الحافلة." },
      { target: "Please call me back.", gloss: "يرجى معاودة الاتصال بي." },
    ],
  },
  top: {
    posAr: "اسم / صفة",
    betterGloss: "أعلى / قمة",
    explanation: "الجزء الأعلى من الشيء أو القمة.",
    examples: [
      { target: "The cup is on the top shelf.", gloss: "الكوب على الرف العلوي." },
      { target: "Write your name at the top.", gloss: "اكتب اسمك في الأعلى." },
      { target: "We reached the top of the hill.", gloss: "وصلنا إلى قمة التل." },
    ],
  },
  people: {
    posAr: "اسم",
    explanation: "تعني «الناس / الأشخاص»، وتُعامل دائماً معاملة الجمع.",
    examples: [
      { target: "Many people live in this city.", gloss: "يعيش كثير من الناس في هذه المدينة." },
      { target: "The people here are friendly.", gloss: "الناس هنا ودودون." },
      { target: "Five people came to the meeting.", gloss: "حضر خمسة أشخاص إلى الاجتماع." },
    ],
  },
  list: {
    posAr: "اسم",
    explanation: "قائمة مكتوبة لأسماء أو أغراض أو مهام.",
    examples: [
      { target: "Make a shopping list first.", gloss: "اكتب قائمة تسوق أولاً." },
      { target: "Is my name on the list?", gloss: "هل اسمي في القائمة؟" },
      { target: "Check the list before leaving.", gloss: "راجع القائمة قبل المغادرة." },
    ],
  },
  into: {
    posAr: "حرف جر",
    betterGloss: "إلى داخل",
    explanation: "تعني «إلى داخل» وتدل على الحركة والدخول لشيء أو مكان.",
    examples: [
      { target: "Walk into the room.", gloss: "ادخل إلى الغرفة." },
      { target: "Pour the milk into the cup.", gloss: "اسكب الحليب في الكوب." },
      { target: "Put the phone into your bag.", gloss: "ضع الهاتف داخل حقيبتك." },
    ],
  },
  health: {
    posAr: "اسم",
    explanation: "الصحة والعافية الجسدية والنفسية.",
    examples: [
      { target: "Good food keeps your health strong.", gloss: "الطعام الجيد يحافظ على صحتك." },
      { target: "Walking is great for health.", gloss: "المشي رائع للصحة." },
      { target: "I wish you good health.", gloss: "أتمنى لك دوام الصحة." },
    ],
  },
  most: {
    posAr: "محدد كمية",
    betterGloss: "معظم / الأكثر",
    explanation: "تعني «معظم» قبل الأسماء، أو «الأكثر» للمقارنة.",
    examples: [
      { target: "Most students like this game.", gloss: "معظم الطلاب يحبون هذه اللعبة." },
      { target: "Which lesson is most useful?", gloss: "أي درس هو الأكثر فائدة؟" },
      { target: "I stay home most weekends.", gloss: "أبقى في البيت معظم العطلات." },
    ],
  },
  music: {
    posAr: "اسم",
    explanation: "الموسيقى والألحان.",
    examples: [
      { target: "Soft music helps me relax.", gloss: "الموسيقى الهادئة تساعدني على الاسترخاء." },
      { target: "Turn down the music, please.", gloss: "اخفض صوت الموسيقى من فضلك." },
      { target: "Do you listen to classical music?", gloss: "هل تستمع للموسيقى الكلاسيكية؟" },
    ],
  },
  buy: {
    posAr: "فعل",
    betterGloss: "يشتري",
    explanation: "فعل يعني «يشتري» شيئاً بالمال، وعكسه sell (يبيع).",
    examples: [
      { target: "I want to buy fresh bread.", gloss: "أريد شراء خبز طازج." },
      { target: "Where did you buy this coat?", gloss: "من أين اشتريت هذا المعطف؟" },
      { target: "Let us buy some fruit.", gloss: "لنشتري بعض الفاكهة." },
    ],
  },
  should: {
    posAr: "فعل مساعد",
    explanation: "تُستخدم للنصيحة بمعنى «ينبغي / يجب أن».",
    examples: [
      { target: "You should drink more water.", gloss: "ينبغي أن تشرب ماءً أكثر." },
      { target: "We should leave early.", gloss: "يجب أن نغادر باكراً." },
      { target: "Should I wait here?", gloss: "هل ينبغي أن أنتظر هنا؟" },
    ],
  },
  post: {
    posAr: "فعل / اسم",
    betterGloss: "ينشر / بريد",
    explanation: "تعني «ينشر» منشوراً أو «يرسل بالبريد».",
    examples: [
      { target: "Post your question here.", gloss: "انشر سؤالك هنا." },
      { target: "The post office is open.", gloss: "مكتب البريد مفتوح." },
      { target: "I read your new post.", gloss: "قرأت منشورك الجديد." },
    ],
  },
  add: {
    posAr: "فعل",
    betterGloss: "يُضيف",
    explanation: "فعل يعني «يُضيف» شيئاً أو يجمع أرقاماً.",
    examples: [
      { target: "Add a little sugar to tea.", gloss: "أضف قليلاً من السكر للشاي." },
      { target: "Add your name to the list.", gloss: "أضف اسمك إلى القائمة." },
      { target: "Do not add too much salt.", gloss: "لا تضف الكثير من الملح." },
    ],
  },
  number: {
    posAr: "اسم",
    explanation: "الرقم أو العدد (مثل رقم الهاتف أو المنزل).",
    examples: [
      { target: "What is your phone number?", gloss: "ما رقم هاتفك؟" },
      { target: "Pick a number from one to ten.", gloss: "اختر رقماً من واحد إلى عشرة." },
      { target: "Our house number is twelve.", gloss: "رقم منزلنا اثنا عشر." },
    ],
  },
  message: {
    posAr: "اسم",
    explanation: "الرسالة النصية أو الصوتية.",
    examples: [
      { target: "Send me a message later.", gloss: "أرسل لي رسالة لاحقاً." },
      { target: "Did you get my message?", gloss: "هل وصلتك رسالتي؟" },
      { target: "Leave a short message.", gloss: "اترك رسالة قصيرة." },
    ],
  },
  best: {
    posAr: "صفة",
    explanation: "صيغة التفضيل من good، وتعني «الأفضل / الأحسن».",
    examples: [
      { target: "This is the best coffee.", gloss: "هذه أفضل قهوة." },
      { target: "Try your best every day.", gloss: "ابذل قصارى جهدك كل يوم." },
      { target: "Morning is the best time to study.", gloss: "الصباح أفضل وقت للدراسة." },
    ],
  },
  then: {
    posAr: "ظرف",
    explanation: "تعني «ثمّ / بعد ذلك» لترتيب الأحداث.",
    examples: [
      { target: "Finish your work, then rest.", gloss: "أنهِ عملك، ثم استرح." },
      { target: "Turn left, then go straight.", gloss: "اتجه يساراً، ثم امشِ للأمام." },
      { target: "See you then!", gloss: "أراك حينها!" },
    ],
  },
  video: {
    posAr: "اسم",
    explanation: "مقطع الفيديو المصور.",
    examples: [
      { target: "Watch this short video.", gloss: "شاهد هذا الفيديو القصير." },
      { target: "The video is very clear.", gloss: "الفيديو واضح جداً." },
      { target: "Pause the video here.", gloss: "أوقف الفيديو مؤقتاً هنا." },
    ],
  },
  well: {
    posAr: "ظرف",
    betterGloss: "بشكل جيد / حسناً",
    explanation: "تعني «بشكل جيد» بعد الفعل (sleep well)، أو «حسناً» في بداية الكلام.",
    examples: [
      { target: "She speaks English very well.", gloss: "هي تتكلم الإنجليزية جيداً جداً." },
      { target: "Did you sleep well?", gloss: "هل نمت جيداً؟" },
      { target: "Well, let us begin.", gloss: "حسناً، لنبدأ." },
    ],
  },
  high: {
    posAr: "صفة",
    betterGloss: "عالٍ / مرتفع",
    explanation: "تعني «عالٍ / مرتفع» في الارتفاع أو الدرجة، وعكسها low.",
    examples: [
      { target: "That mountain is very high.", gloss: "ذلك الجبل عالٍ جداً." },
      { target: "Speak in a high voice.", gloss: "تكلّم بصوت مرتفع." },
      { target: "The shelf is too high.", gloss: "الرف مرتفع جداً." },
    ],
  },
  through: {
    posAr: "حرف جر",
    explanation: "تعني «عَبْر / من خلال» عند المرور وسط مكان أو ممر.",
    examples: [
      { target: "Look through the window.", gloss: "انظر من خلال النافذة." },
      { target: "Walk through this park.", gloss: "امشِ عبر هذه الحديقة." },
      { target: "The train goes through a tunnel.", gloss: "يمر القطار عبر نفق." },
    ],
  },
  each: {
    posAr: "محدد",
    explanation: "تعني «كلّ واحد على حدة».",
    examples: [
      { target: "Each student has a book.", gloss: "كل طالب لديه كتاب." },
      { target: "Read each word slowly.", gloss: "اقرأ كل كلمة ببطء." },
      { target: "Each day brings something new.", gloss: "كل يوم يحمل شيئاً جديداً." },
    ],
  },
  order: {
    posAr: "اسم / فعل",
    betterGloss: "طلب / يطلب / ترتيب",
    explanation: "تعني «يطلب» طعاماً أو منتجاً، أو «ترتيب» الأشياء.",
    examples: [
      { target: "Are you ready to order?", gloss: "هل أنت جاهز للطلب؟" },
      { target: "Put the words in order.", gloss: "ضع الكلمات بالترتيب." },
      { target: "Your order arrived early.", gloss: "وصل طلبك باكراً." },
    ],
  },
  group: {
    posAr: "اسم",
    explanation: "مجموعة من الأشخاص أو الأشياء معاً.",
    examples: [
      { target: "We study in a small group.", gloss: "ندرس في مجموعة صغيرة." },
      { target: "A group of friends met here.", gloss: "التقت مجموعة من الأصدقاء هنا." },
      { target: "Join our study group.", gloss: "انضم إلى مجموعة دراستنا." },
    ],
  },
  many: {
    posAr: "محدد كمية",
    explanation: "تعني «الكثير من» وتُستخدم مع الأسماء المعدودة الجمع.",
    examples: [
      { target: "How many books do you have?", gloss: "كم كتاباً لديك؟" },
      { target: "There are many trees here.", gloss: "توجد أشجار كثيرة هنا." },
      { target: "Many people travel in summer.", gloss: "يسافر كثير من الناس في الصيف." },
    ],
  },
  set: {
    posAr: "فعل / اسم",
    betterGloss: "يضبط / يضع / طقم",
    explanation: "تعني «يضبط» الساعة أو المنبه، أو «طقم» أدوات.",
    examples: [
      { target: "Set the alarm for six.", gloss: "اضبط المنبه على السادسة." },
      { target: "Set the plates on the table.", gloss: "ضع الأطباق على الطاولة." },
      { target: "I bought a new tea set.", gloss: "اشتريت طقم شاي جديداً." },
    ],
  },
  mail: {
    posAr: "اسم / فعل",
    explanation: "البريد الورقي أو الإلكتروني.",
    examples: [
      { target: "Check your mail today.", gloss: "تفقّد بريدك اليوم." },
      { target: "A letter came in the mail.", gloss: "وصلت رسالة في البريد." },
      { target: "Send the form by mail.", gloss: "أرسل الاستمارة بالبريد." },
    ],
  },
  full: {
    posAr: "صفة",
    explanation: "تعني «ممتلئ» على آخره، وعكسها empty (فارغ).",
    examples: [
      { target: "The glass is full of water.", gloss: "الكأس ممتلئ بالماء." },
      { target: "The bus is full today.", gloss: "الحافلة ممتلئة اليوم." },
      { target: "Write your full name.", gloss: "اكتب اسمك الكامل." },
    ],
  },
  map: {
    posAr: "اسم",
    explanation: "الخريطة التي تُظهر الطرق والمدن.",
    examples: [
      { target: "Open the map on your phone.", gloss: "افتح الخريطة على هاتفك." },
      { target: "Find the park on the map.", gloss: "ابحث عن الحديقة في الخريطة." },
      { target: "This map is easy to read.", gloss: "هذه الخريطة سهلة القراءة." },
    ],
  },
  program: {
    posAr: "اسم",
    explanation: "البرنامج التلفزيوني أو الدراسي أو الحاسوبي.",
    examples: [
      { target: "This learning program is helpful.", gloss: "هذا البرنامج التعليمي مفيد." },
      { target: "What is on the program today?", gloss: "ما الموجود في البرنامج اليوم؟" },
      { target: "Update the computer program.", gloss: "حدّث برنامج الحاسوب." },
    ],
  },
  life: {
    posAr: "اسم",
    explanation: "الحياة كلها، والجمع lives.",
    examples: [
      { target: "Life is full of good moments.", gloss: "الحياة مليئة باللحظات الجميلة." },
      { target: "Enjoy a healthy life.", gloss: "استمتع بحياة صحية." },
      { target: "Water is important for life.", gloss: "الماء مهم للحياة." },
    ],
  },
  way: {
    posAr: "اسم",
    betterGloss: "طريق / طريقة",
    explanation: "تعني «الطريق» لمكان أو «الطريقة» لفعل شيء.",
    examples: [
      { target: "Which way is the station?", gloss: "أي طريق يؤدي إلى المحطة؟" },
      { target: "This is the easiest way.", gloss: "هذه هي الطريقة الأسهل." },
      { target: "Have a safe trip on your way home.", gloss: "رحلة آمنة في طريقك للبيت." },
    ],
  },
  could: {
    posAr: "فعل مساعد",
    explanation: "تُستخدم للطلب بلباقة (Could you...) أو بمعنى «استطاع» في الماضي.",
    examples: [
      { target: "Could you repeat that, please?", gloss: "هل يمكنك إعادة ذلك من فضلك؟" },
      { target: "Could you pass the salt?", gloss: "هل يمكنك تمرير الملح؟" },
      { target: "She could read at age five.", gloss: "استطاعت القراءة في سن الخامسة." },
    ],
  },
  great: {
    posAr: "صفة",
    explanation: "تعني «رائع / عظيم / ممتاز» للتعبير عن الإعجاب.",
    examples: [
      { target: "You did a great job!", gloss: "أحسنت صنعاً!" },
      { target: "What a great idea!", gloss: "يا لها من فكرة رائعة!" },
      { target: "We had a great time.", gloss: "قضينا وقتاً رائعاً." },
    ],
  },
  hotel: {
    posAr: "اسم",
    explanation: "الفندق الذي ينزل فيه المسافرون.",
    examples: [
      { target: "Our hotel is near the beach.", gloss: "فندقنا قريب من الشاطئ." },
      { target: "Book a clean hotel room.", gloss: "احجز غرفة فندق نظيفة." },
      { target: "The hotel serves breakfast.", gloss: "يقدّم الفندق وجبة الفطور." },
    ],
  },
  real: {
    posAr: "صفة",
    explanation: "تعني «حقيقي / فعلي» وليس مزيفاً.",
    examples: [
      { target: "Are these flowers real?", gloss: "هل هذه الزهور حقيقية؟" },
      { target: "This is a real story.", gloss: "هذه قصة حقيقية." },
      { target: "Tell me the real reason.", gloss: "أخبرني بالسبب الحقيقي." },
    ],
  },
  must: {
    posAr: "فعل مساعد",
    explanation: "تدل على الإلزام الضروري بمعنى «يجب أن / لا بد أن».",
    examples: [
      { target: "You must wear a seat belt.", gloss: "يجب أن تربط حزام الأمان." },
      { target: "We must leave right now.", gloss: "يجب أن نغادر حالاً." },
      { target: "Students must arrive on time.", gloss: "يجب أن يصل الطلاب في الموعد." },
    ],
  },
  store: {
    posAr: "اسم",
    betterGloss: "متجر / محل",
    explanation: "المحل أو المتجر الذي نشتري منه البضائع.",
    examples: [
      { target: "The grocery store closes at ten.", gloss: "يغلق متجر البقالة الساعة العاشرة." },
      { target: "I went to the bookstore.", gloss: "ذهبت إلى مكتبة بيع الكتب." },
      { target: "This store sells fresh fruit.", gloss: "هذا المتجر يبيع فاكهة طازجة." },
    ],
  },
  travel: {
    posAr: "فعل / اسم",
    explanation: "تعني «يسافر» أو «السفر» بين المدن والبلدان.",
    examples: [
      { target: "I love to travel by train.", gloss: "أحب السفر بالقطار." },
      { target: "They travel every summer.", gloss: "يسافرون كل صيف." },
      { target: "Pack light when you travel.", gloss: "احزم أمتعة خفيفة عند السفر." },
    ],
  },
  off: {
    posAr: "ظرف / حرف جر",
    betterGloss: "مُطفأ / بعيداً عن",
    explanation: "تدل على الإغلاق وإطفاء الأجهزة (turn off) أو الابتعاد.",
    examples: [
      { target: "Turn off the light, please.", gloss: "أطفئ النور من فضلك." },
      { target: "Take off your coat.", gloss: "اخلع معطفك." },
      { target: "The TV is off now.", gloss: "التلفاز مُطفأ الآن." },
    ],
  },
  line: {
    posAr: "اسم",
    explanation: "الخط المرسوم أو السطر أو طابور الانتظار.",
    examples: [
      { target: "Draw a straight line.", gloss: "ارسم خطاً مستقيماً." },
      { target: "Read the first line.", gloss: "اقرأ السطر الأول." },
      { target: "Wait in line, please.", gloss: "انتظر في الطابور من فضلك." },
    ],
  },
  right: {
    posAr: "صفة / اتجاه",
    betterGloss: "يمين / صحيح",
    explanation: "تعني جهة «اليمين»، وأيضاً تعني «صحيح / محق».",
    examples: [
      { target: "Turn right at the corner.", gloss: "اتجه يميناً عند الزاوية." },
      { target: "Your answer is right!", gloss: "إجابتك صحيحة!" },
      { target: "Write with your right hand.", gloss: "اكتب بيدك اليمنى." },
    ],
  },
  type: {
    posAr: "اسم / فعل",
    betterGloss: "نوع / يكتب بلوحة المفاتيح",
    explanation: "كاسم تعني «نوع»، وكفعل تعني «يكتب على لوحة المفاتيح».",
    examples: [
      { target: "What type of tea do you like?", gloss: "أي نوع من الشاي تحب؟" },
      { target: "Type your password slowly.", gloss: "اكتب كلمة المرور ببطء." },
      { target: "This is a new type of fruit.", gloss: "هذا نوع جديد من الفاكهة." },
    ],
  },
  because: {
    posAr: "أداة ربط",
    explanation: "تعني «لأنّ» وتُستخدم لذكر السبب.",
    examples: [
      { target: "I stayed home because it rained.", gloss: "بقيت في البيت لأنها أمطرت." },
      { target: "Drink water because it is hot.", gloss: "اشرب الماء لأن الجو حار." },
      { target: "I smiled because I am happy.", gloss: "ابتسمت لأنني سعيد." },
    ],
  },
  those: {
    posAr: "اسم إشارة",
    explanation: "تعني «أولئك / تلك» للإشارة لأشياء جمع بعيدة (جمع that).",
    examples: [
      { target: "Look at those white clouds.", gloss: "انظر إلى تلك الغيوم البيضاء." },
      { target: "Those shoes look comfortable.", gloss: "تلك الأحذية تبدو مريحة." },
      { target: "Pass me those plates.", gloss: "ناولني تلك الأطباق." },
    ],
  },
  office: {
    posAr: "اسم",
    explanation: "المكتب أو مكان العمل الإداري.",
    examples: [
      { target: "She works in a bright office.", gloss: "تعمل في مكتب مضيء." },
      { target: "Come to my office at ten.", gloss: "تعال إلى مكتبي الساعة العاشرة." },
      { target: "The office is closed today.", gloss: "المكتب مغلق اليوم." },
    ],
  },
  design: {
    posAr: "اسم / فعل",
    explanation: "التصميم أو التخطيط لشيء أو مبنى أو تطبيق.",
    examples: [
      { target: "I like this simple design.", gloss: "أعجبني هذا التصميم البسيط." },
      { target: "They design modern houses.", gloss: "يصممون منازل حديثة." },
      { target: "Clean design is easy to use.", gloss: "التصميم النظيف سهل الاستخدام." },
    ],
  },
  address: {
    posAr: "اسم",
    explanation: "عنوان السكن أو البريد الإلكتروني.",
    examples: [
      { target: "What is your home address?", gloss: "ما عنوان بيتك؟" },
      { target: "Write the address on the box.", gloss: "اكتب العنوان على الصندوق." },
      { target: "Save my email address.", gloss: "احفظ عنوان بريدي الإلكتروني." },
    ],
  },
  phone: {
    posAr: "اسم",
    explanation: "الهاتف أو الجوال، اختصار telephone.",
    examples: [
      { target: "My phone battery is full.", gloss: "بطارية هاتفي ممتلئة." },
      { target: "Put your phone on silent.", gloss: "ضع هاتفك على الصامت." },
      { target: "She answered the phone.", gloss: "أجابت على الهاتف." },
    ],
  },
  long: {
    posAr: "صفة",
    betterGloss: "طويل",
    explanation: "تعني «طويل» في المسافة أو الوقت، وعكسها short (قصير).",
    examples: [
      { target: "It is a long road.", gloss: "إنه طريق طويل." },
      { target: "How long is the lesson?", gloss: "كم مدة الدرس؟" },
      { target: "She has long black hair.", gloss: "لديها شعر أسود طويل." },
    ],
  },
  code: {
    posAr: "اسم",
    explanation: "الرمز أو الرقم السري أو الشيفرة.",
    examples: [
      { target: "Enter the four-digit code.", gloss: "أدخل الرمز المكوّن من أربعة أرقام." },
      { target: "Do not share your code.", gloss: "لا تشارك رمزك مع أحد." },
      { target: "Scan this code to open.", gloss: "امسح هذا الرمز للفتح." },
    ],
  },
  show: {
    posAr: "فعل / اسم",
    betterGloss: "يُظهر / عرض",
    explanation: "تعني «يُري / يُظهر» شيئاً لشخص، أو «عرض» تلفزيوني.",
    examples: [
      { target: "Show me your new drawing.", gloss: "أرني رسمتك الجديدة." },
      { target: "Please show your ticket.", gloss: "أظهر تذكرتك من فضلك." },
      { target: "We watched a cooking show.", gloss: "شاهدنا برنامج طبخ." },
    ],
  },
  black: {
    posAr: "صفة / اسم",
    explanation: "اللون الأسود الداكن.",
    examples: [
      { target: "He wears a black jacket.", gloss: "يرتدي سترة سوداء." },
      { target: "I drink black coffee.", gloss: "أشرب قهوة سوداء." },
      { target: "The night sky is black.", gloss: "سماء الليل سوداء." },
    ],
  },
  check: {
    posAr: "فعل",
    betterGloss: "يفحص / يتحقق من",
    explanation: "تعني «يتأكد من» أو «يفحص» شيئاً للاطمئنان.",
    examples: [
      { target: "Check your answers carefully.", gloss: "راجع إجاباتك بعناية." },
      { target: "Check the weather before leaving.", gloss: "تحقق من الطقس قبل المغادرة." },
      { target: "Let me check the time.", gloss: "دعني أتحقق من الوقت." },
    ],
  },
  special: {
    posAr: "صفة",
    explanation: "تعني «خاصّ / مميز» وليس عادياً.",
    examples: [
      { target: "Today is a special day.", gloss: "اليوم يوم مميز." },
      { target: "My mother makes special soup.", gloss: "أمي تعد حساءً مميزاً." },
      { target: "Thank you for this special gift.", gloss: "شكراً على هذه الهدية المميزة." },
    ],
  },
  much: {
    posAr: "محدد كمية",
    explanation: "تعني «كثيراً» مع الأشياء غير المعدودة مثل الماء والوقت والمال.",
    examples: [
      { target: "How much does this cost?", gloss: "كم سعر هذا؟" },
      { target: "Thank you very much!", gloss: "شكراً جزيلاً لك!" },
      { target: "We do not have much time.", gloss: "ليس لدينا الكثير من الوقت." },
    ],
  },
  sign: {
    posAr: "اسم / فعل",
    betterGloss: "لافتة / يوقّع",
    explanation: "كاسم تعني «لافتة / علامة»، وكفعل تعني «يوقّع» باسمه.",
    examples: [
      { target: "Read the street sign.", gloss: "اقرأ لافتة الشارع." },
      { target: "Please sign at the bottom.", gloss: "وقّع في الأسفل من فضلك." },
      { target: "Stop at the red sign.", gloss: "توقف عند الإشارة الحمراء." },
    ],
  },
  file: {
    posAr: "اسم",
    explanation: "الملف الورقي أو الرقمي لحفظ المستندات.",
    examples: [
      { target: "Save the file on your desktop.", gloss: "احفظ الملف على سطح المكتب." },
      { target: "Open this text file.", gloss: "افتح هذا الملف النصي." },
      { target: "Put the papers in a file.", gloss: "ضع الأوراق في ملف." },
    ],
  },
  open: {
    posAr: "فعل / صفة",
    betterGloss: "يفتح / مفتوح",
    explanation: "تعني «يفتح» الباب أو الكتاب، أو «مفتوح» عكس closed.",
    examples: [
      { target: "Open the window for fresh air.", gloss: "افتح النافذة لدخول هواء نقي." },
      { target: "The shop is open until nine.", gloss: "المحل مفتوح حتى التاسعة." },
      { target: "Please open your book.", gloss: "افتح كتابك من فضلك." },
    ],
  },
  case: {
    posAr: "اسم",
    explanation: "تعني «حالة / مسألة» أو «حقيبة/غلاف»، وعبارة in case = تحسباً لـ.",
    examples: [
      { target: "Take an umbrella just in case.", gloss: "خذ مظلة تحسباً فقط." },
      { target: "Put the glasses in their case.", gloss: "ضع النظارة في علبتها." },
      { target: "In that case, let us wait.", gloss: "في هذه الحالة، لننتظر." },
    ],
  },
  same: {
    posAr: "صفة",
    explanation: "تعني «نفس الشيء / متطابق»، وتأتي مع the دائماً (the same).",
    examples: [
      { target: "We live on the same street.", gloss: "نسكن في نفس الشارع." },
      { target: "Both bags are the same color.", gloss: "كلتا الحقيبتين بنفس اللون." },
      { target: "Have the same great day!", gloss: "أتمنى لك نفس اليوم الرائع!" },
    ],
  },
  own: {
    posAr: "صفة / فعل",
    betterGloss: "خاص به / يمتلك",
    explanation: "تدل على الملكية الشخصية (my own room = غرفتي الخاصة) أو «يمتلك».",
    examples: [
      { target: "Cook your own healthy meal.", gloss: "اطبخ وجبتك الصحية بنفسك." },
      { target: "Every student has their own desk.", gloss: "لكل طالب مكتبه الخاص." },
      { target: "They own a small farm.", gloss: "يمتلكون مزرعة صغيرة." },
    ],
  },
  both: {
    posAr: "محدد",
    explanation: "تعني «كلاهما» عند الحديث عن شيئين أو شخصين معاً.",
    examples: [
      { target: "Both answers are correct.", gloss: "كلتا الإجابتين صحيحتان." },
      { target: "I like both tea and coffee.", gloss: "أحب الشاي والقهوة كليهما." },
      { target: "Both of my friends arrived.", gloss: "وصل كلا صديقيّ." },
    ],
  },
  photo: {
    posAr: "اسم",
    explanation: "الصورة الفوتوغرافية بالكاميرا أو الهاتف.",
    examples: [
      { target: "Take a photo of the sunset.", gloss: "التقط صورة لغروب الشمس." },
      { target: "This photo is very clear.", gloss: "هذه الصورة واضحة جداً." },
      { target: "Send me the family photo.", gloss: "أرسل لي صورة العائلة." },
    ],
  },
  game: {
    posAr: "اسم",
    explanation: "اللعبة الترفيهية أو المباراة الرياضية.",
    examples: [
      { target: "Let us play a word game.", gloss: "لنلعب لعبة كلمات." },
      { target: "Who won the football game?", gloss: "من فاز في مباراة كرة القدم؟" },
      { target: "This game teaches new words.", gloss: "هذه اللعبة تعلّم كلمات جديدة." },
    ],
  },
  care: {
    posAr: "فعل / اسم",
    betterGloss: "يهتم / رعاية",
    explanation: "تعني «يهتم / يعتني» بشخص أو صحة (take care = اعتنِ بنفسك).",
    examples: [
      { target: "Take care of your health.", gloss: "اعتنِ بصحتك." },
      { target: "Parents care for their children.", gloss: "يعتني الوالدان بأطفالهما." },
      { target: "Take care and drive safely.", gloss: "اعتنِ بنفسك وقد بأمان." },
    ],
  },
  down: {
    posAr: "ظرف / حرف جر",
    explanation: "تعني «إلى أسفل» عكس up (أعلى).",
    examples: [
      { target: "Please sit down.", gloss: "تفضّل بالجلوس." },
      { target: "Walk slowly down the stairs.", gloss: "انزل الدرج ببطء." },
      { target: "Write it down in your notebook.", gloss: "دوّنها في دفترك." },
    ],
  },
  computer: {
    posAr: "اسم",
    explanation: "جهاز الحاسوب المكتبي أو المحمول.",
    examples: [
      { target: "Turn on the computer.", gloss: "شغّل الحاسوب." },
      { target: "She works on her computer.", gloss: "تعمل على حاسوبها." },
      { target: "Save your work on the computer.", gloss: "احفظ عملك على الحاسوب." },
    ],
  },
  place: {
    posAr: "اسم",
    explanation: "المكان أو الموقع المحدد.",
    examples: [
      { target: "This is a quiet place to read.", gloss: "هذا مكان هادئ للقراءة." },
      { target: "Put everything in its place.", gloss: "ضع كل شيء في مكانه." },
      { target: "Let us meet at our usual place.", gloss: "لنتقابل في مكاننا المعتاد." },
    ],
  },
  end: {
    posAr: "اسم / فعل",
    explanation: "النهاية والختام، أو ينتهي.",
    examples: [
      { target: "Turn left at the end of the road.", gloss: "اتجه يساراً في نهاية الطريق." },
      { target: "Wait until the end of class.", gloss: "انتظر حتى نهاية الدرس." },
      { target: "The story has a happy end.", gloss: "للقصة نهاية سعيدة." },
    ],
  },
  per: {
    posAr: "حرف جر",
    betterGloss: "لكلّ",
    explanation: "تعني «لكل واحد» وتُستخدم مع الأسعار والوقت والسرعة.",
    examples: [
      { target: "Two apples per person.", gloss: "تفاحتان لكل شخص." },
      { target: "Sixty kilometers per hour.", gloss: "ستون كيلومتراً في الساعة." },
      { target: "One lesson per day is enough.", gloss: "درس واحد في اليوم يكفي." },
    ],
  },
  history: {
    posAr: "اسم",
    explanation: "التاريخ وأحداث الماضي.",
    examples: [
      { target: "I enjoy reading history books.", gloss: "أستمتع بقراءة كتب التاريخ." },
      { target: "This city has a rich history.", gloss: "لهذه المدينة تاريخ عريق." },
      { target: "We have history class at ten.", gloss: "لدينا درس تاريخ الساعة العاشرة." },
    ],
  },
  size: {
    posAr: "اسم",
    explanation: "الحجم أو المقاس للملابس والأحذية والأشياء.",
    examples: [
      { target: "What size shoes do you wear?", gloss: "ما مقاس حذائك؟" },
      { target: "Do you have a medium size?", gloss: "هل لديكم مقاس وسط؟" },
      { target: "This box is the right size.", gloss: "هذا الصندوق بالحجم المناسب." },
    ],
  },
  art: {
    posAr: "اسم",
    explanation: "الفن كالرسم والنحت والخط.",
    examples: [
      { target: "We visited the art museum.", gloss: "زرنا متحف الفنون." },
      { target: "Drawing is a lovely art.", gloss: "الرسم فن جميل." },
      { target: "Children love art class.", gloss: "يحب الأطفال حصة الفنون." },
    ],
  },
  shop: {
    posAr: "اسم / فعل",
    betterGloss: "محل / يتسوق",
    explanation: "الدكان أو المحل الصغير، أو يتسوق لشراء الحاجات.",
    examples: [
      { target: "The flower shop opens early.", gloss: "يفتح محل الزهور باكراً." },
      { target: "Let us shop for fresh fruit.", gloss: "لنتسوق لشراء فاكهة طازجة." },
      { target: "There is a bakery shop nearby.", gloss: "يوجد مخبز قريب من هنا." },
    ],
  },
  board: {
    posAr: "اسم",
    explanation: "السبورة في الصف أو لوح خشبي.",
    examples: [
      { target: "Look at the white board.", gloss: "انظر إلى السبورة البيضاء." },
      { target: "The teacher wrote on the board.", gloss: "كتب المعلم على السبورة." },
      { target: "Cut bread on a wooden board.", gloss: "اقطع الخبز على لوح خشبي." },
    ],
  },
  change: {
    posAr: "فعل / اسم",
    betterGloss: "يغيّر / تغيير",
    explanation: "تعني «يغيّر» أو «يتغير» إلى حال أخرى.",
    examples: [
      { target: "We can change the plan.", gloss: "يمكننا تغيير الخطة." },
      { target: "Change your wet clothes.", gloss: "بدّل ملابسك المبللة." },
      { target: "Seasons change every year.", gloss: "تتغير الفصول كل سنة." },
    ],
  },
  white: {
    posAr: "صفة / اسم",
    explanation: "اللون الأبيض الصافي.",
    examples: [
      { target: "Write on the white paper.", gloss: "اكتب على الورقة البيضاء." },
      { target: "Snow is bright white.", gloss: "الثلج أبيض ناصع." },
      { target: "He wore a clean white shirt.", gloss: "ارتدى قميصاً أبيض نظيفاً." },
    ],
  },
  form: {
    posAr: "اسم / فعل",
    betterGloss: "استمارة / شكل",
    explanation: "تعني «استمارة / نموذج» بيانات، أو «شكل» الشيء.",
    examples: [
      { target: "Please fill out this form.", gloss: "املأ هذه الاستمارة من فضلك." },
      { target: "Ice is a solid form of water.", gloss: "الجليد شكل صلب للماء." },
      { target: "Write clearly on the form.", gloss: "اكتب بوضوح في النموذج." },
    ],
  },
  call: {
    posAr: "فعل / اسم",
    betterGloss: "يتصل / ينادي / مكالمة",
    explanation: "تعني «يتصل هاتفياً» بشخص، أو «ينادي» عليه.",
    examples: [
      { target: "Call me when you arrive.", gloss: "اتصل بي عندما تصل." },
      { target: "I missed your phone call.", gloss: "فاتتني مكالمتك الهاتفية." },
      { target: "Call a taxi, please.", gloss: "اطلب سيارة أجرة من فضلك." },
    ],
  },
  another: {
    posAr: "محدد",
    explanation: "تعني «واحد آخر / إضافي» لمفرد غير محدد.",
    examples: [
      { target: "Would you like another cup?", gloss: "هل تريد فنجاناً آخر؟" },
      { target: "Wait another five minutes.", gloss: "انتظر خمس دقائق أخرى." },
      { target: "Let us try another way.", gloss: "لنجرب طريقة أخرى." },
    ],
  },
  class: {
    posAr: "اسم",
    betterGloss: "حصة دراسية / صف",
    explanation: "الدرس أو الصف الدراسي الذي يضم الطلاب.",
    examples: [
      { target: "Our English class starts at nine.", gloss: "يبدأ درس الإنجليزية الساعة التاسعة." },
      { target: "Everyone in the class smiled.", gloss: "ابتسم الجميع في الصف." },
      { target: "Do not be late for class.", gloss: "لا تتأخر عن الحصة." },
    ],
  },
};
